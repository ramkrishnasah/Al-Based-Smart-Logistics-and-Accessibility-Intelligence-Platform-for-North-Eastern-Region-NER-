const fs = require('fs');
const path = require('path');
const { buildSeedData } = require('./seed');
const { connectMongo, readStoreFromMongo, syncStoreToMongo, getDbStatus } = require('../config/db');

const STORE_PATH = path.join(__dirname, 'store.json');

let memoryStore = null;
let syncTimer = null;

function scheduleMongoSync(data) {
  if (!getDbStatus().connected) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncStoreToMongo(data).catch(() => {});
  }, 250);
}

function readLocalFallback() {
  if (fs.existsSync(STORE_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    } catch (err) {
      console.warn('Failed to read store.json, reseeding:', err.message);
    }
  }
  const seeded = buildSeedData();
  fs.writeFileSync(STORE_PATH, JSON.stringify(seeded, null, 2), 'utf8');
  return seeded;
}

async function initStore() {
  const connected = await connectMongo();
  if (connected) {
    try {
      const mongoData = await readStoreFromMongo();
      if (mongoData && Array.isArray(mongoData.users) && mongoData.users.length > 0) {
        // Hydrate memory store directly from live MongoDB Atlas collections
        const local = readLocalFallback();
        const merged = { ...local };
        let backfilled = false;
        for (const [k, v] of Object.entries(mongoData)) {
          if (Array.isArray(v) && v.length === 0 && Array.isArray(local[k]) && local[k].length > 0) {
            backfilled = true;
            continue;
          }
          merged[k] = v;
        }
        memoryStore = merged;
        fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf8');
        if (backfilled) {
          await syncStoreToMongo(memoryStore);
        }
        console.log(`[MongoDB] Hydrated ${memoryStore.users.length} users, ${memoryStore.shipments.length} shipments, ${memoryStore.nodes.length} GIS nodes from Atlas.`);
        return memoryStore;
      }

      // First run: seed Atlas from existing local store.json (or fresh buildSeedData)
      memoryStore = readLocalFallback();
      const ok = await syncStoreToMongo(memoryStore);
      if (ok) {
        console.log(`[MongoDB] Seeded initial NER Logistics collections into Atlas db "${getDbStatus().dbName}".`);
      }
      return memoryStore;
    } catch (err) {
      console.warn('[MongoDB] Initial hydration error, using local fallback:', err.message);
    }
  }

  memoryStore = readLocalFallback();
  return memoryStore;
}

function loadStore() {
  if (memoryStore) return memoryStore;
  memoryStore = readLocalFallback();
  return memoryStore;
}

function saveStore(data = memoryStore) {
  memoryStore = data;
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
  scheduleMongoSync(memoryStore);
  return memoryStore;
}

function resetStore() {
  memoryStore = buildSeedData();
  fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf8');
  scheduleMongoSync(memoryStore);
  return memoryStore;
}

function nextId(prefix, items) {
  const num = items.length + 1 + Math.floor(Math.random() * 10);
  const candidate = `${prefix}-${String(num).padStart(3, '0')}`;
  if (items.some((x) => x.id === candidate)) {
    return `${prefix}-${Date.now().toString().slice(-4)}`;
  }
  return candidate;
}

module.exports = {
  initStore,
  loadStore,
  saveStore,
  resetStore,
  nextId,
  getDbStatus,
  STORE_PATH,
};
