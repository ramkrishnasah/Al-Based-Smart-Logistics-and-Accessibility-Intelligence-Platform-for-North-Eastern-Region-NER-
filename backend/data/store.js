const fs = require('fs');
const path = require('path');
const os = require('os');
const { buildSeedData } = require('./seed');
const { DEFAULT_CAREER_ROLES, DEFAULT_REGIONAL_OFFICES, DEFAULT_FAQS } = require('./publicSeed');
const { connectMongo, readStoreFromMongo, syncStoreToMongo, getDbStatus } = require('../config/db');

const STORE_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), 'ner_store.json')
  : path.join(__dirname, 'store.json');

let memoryStore = null;
let syncTimer = null;
let initPromise = null;
let activeSyncPromise = null;

function writeFallbackFile(data) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Store] Local fallback write skipped:', err.message);
  }
}

function scheduleMongoSync(data) {
  if (!getDbStatus().connected) return;
  if (process.env.VERCEL) {
    activeSyncPromise = syncStoreToMongo(data).catch((err) => {
      console.warn('[MongoDB] Sync error:', err.message);
    });
    return;
  }
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    activeSyncPromise = syncStoreToMongo(data).catch(() => {});
  }, 250);
}

async function flushPendingSync() {
  if (activeSyncPromise) {
    await activeSyncPromise;
    activeSyncPromise = null;
  }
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
  ensurePublicCollections(seeded);
  writeFallbackFile(seeded);
  return seeded;
}

function ensurePublicCollections(target) {
  let changed = false;
  if (!Array.isArray(target.careerRoles) || target.careerRoles.length === 0) {
    target.careerRoles = DEFAULT_CAREER_ROLES.map((r) => ({ ...r }));
    changed = true;
  }
  if (!Array.isArray(target.regionalOffices) || target.regionalOffices.length === 0) {
    target.regionalOffices = DEFAULT_REGIONAL_OFFICES.map((o) => ({ ...o }));
    changed = true;
  }
  if (!Array.isArray(target.faqs) || target.faqs.length === 0) {
    target.faqs = DEFAULT_FAQS.map((f) => ({ ...f }));
    changed = true;
  }
  if (!Array.isArray(target.contactMessages)) {
    target.contactMessages = [];
  }
  if (!Array.isArray(target.careerApplications)) {
    target.careerApplications = [];
  }
  return changed;
}

function repairMissingIds(merged) {
  const seed = buildSeedData();
  let repaired = false;

  const restoreBySeedKey = (arrKey, matchFn, idPrefix) => {
    const list = merged[arrKey];
    const seedList = seed[arrKey] || [];
    if (!Array.isArray(list)) return;
    list.forEach((doc, idx) => {
      if (doc && !doc.id) {
        const match = seedList.find((sd) => matchFn(doc, sd));
        doc.id = match?.id || `${idPrefix}-${String(idx + 1).padStart(3, '0')}`;
        repaired = true;
      }
    });
  };

  restoreBySeedKey('users', (d, s) => d.email && s.email && d.email.toLowerCase() === s.email.toLowerCase(), 'USR');
  restoreBySeedKey('nodes', (d, s) => d.name && s.name && d.name === s.name, 'NOD');
  restoreBySeedKey('edges', (d, s) => d.from === s.from && d.to === s.to && d.highway === s.highway, 'EDG');
  restoreBySeedKey('facilities', (d, s) => d.name === s.name && d.nodeId === s.nodeId, 'FAC');
  restoreBySeedKey('warehouses', (d, s) => d.name === s.name, 'WH');
  restoreBySeedKey('vehicles', (d, s) => d.regNo && s.regNo && d.regNo === s.regNo, 'VEH');
  restoreBySeedKey('shipments', (d, s) => d.trackingCode && s.trackingCode && d.trackingCode === s.trackingCode, 'SHP');
  restoreBySeedKey('stockMovements', (d, s) => d.sku === s.sku && d.warehouseId === s.warehouseId && d.timestamp === s.timestamp, 'STK');
  restoreBySeedKey('roadReports', (d, s) => d.edgeId === s.edgeId && d.timestamp === s.timestamp, 'RPT');
  restoreBySeedKey('emergencies', (d, s) => d.title === s.title, 'EMG');
  restoreBySeedKey('notifications', (d, s) => d.title === s.title && d.timestamp === s.timestamp, 'NTF');
  restoreBySeedKey('auditLogs', (d, s) => d.action === s.action && d.detail === s.detail && d.timestamp === s.timestamp, 'AUD');
  restoreBySeedKey('organizations', (d, s) => d.name === s.name, 'ORG');
  restoreBySeedKey('advisories', (d, s) => d.title === s.title, 'ADV');
  restoreBySeedKey('projects', (d, s) => d.name === s.name, 'PRJ');
  restoreBySeedKey('advisorySubscriptions', (d, s) => d.email === s.email, 'SUB');
  restoreBySeedKey('citizenComplaints', (d, s) => d.description === s.description, 'CMP');
  restoreBySeedKey('citizenFeedback', (d, s) => d.comment === s.comment, 'FDB');
  restoreBySeedKey('careerRoles', (d, s) => d.title === s.title, 'JOB');
  restoreBySeedKey('regionalOffices', (d, s) => d.city === s.city, 'OFF');
  restoreBySeedKey('faqs', (d, s) => d.q === s.q, 'FAQ');

  return repaired;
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
        const repairedIds = repairMissingIds(merged);
        const seededPublic = ensurePublicCollections(merged);
        const missingMeta = !mongoData.meta && Boolean(merged.meta);
        memoryStore = merged;
        writeFallbackFile(memoryStore);
        if (backfilled || repairedIds || seededPublic || missingMeta) {
          await syncStoreToMongo(memoryStore);
          if (repairedIds) {
            console.log('[MongoDB] Restored missing document `id` fields and re-synced cleanly to Atlas.');
          }
        }
        console.log(`[MongoDB] Hydrated ${memoryStore.users.length} users, ${memoryStore.shipments.length} shipments, ${memoryStore.nodes.length} GIS nodes from Atlas.`);
        return memoryStore;
      }

      // First run: seed Atlas from existing local store.json (or fresh buildSeedData)
      memoryStore = readLocalFallback();
      ensurePublicCollections(memoryStore);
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
  writeFallbackFile(data);
  scheduleMongoSync(memoryStore);
  return memoryStore;
}

function resetStore() {
  memoryStore = buildSeedData();
  ensurePublicCollections(memoryStore);
  writeFallbackFile(memoryStore);
  scheduleMongoSync(memoryStore);
  return memoryStore;
}

async function ensureStoreReady() {
  if (memoryStore && getDbStatus().connected) return memoryStore;
  if (!initPromise) {
    initPromise = initStore().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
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
  ensureStoreReady,
  flushPendingSync,
  loadStore,
  saveStore,
  resetStore,
  nextId,
  getDbStatus,
  STORE_PATH,
};
