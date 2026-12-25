const mongoose = require('mongoose');

const ARRAY_COLLECTIONS = [
  'users',
  'nodes',
  'edges',
  'facilities',
  'warehouses',
  'vehicles',
  'shipments',
  'stockMovements',
  'roadReports',
  'emergencies',
  'notifications',
  'auditLogs',
  'organizations',
  'failedLogins',
  'advisories',
  'projects',
  'advisorySubscriptions',
];

const COLLECTION_NAME_MAP = {
  users: 'users',
  nodes: 'gis_nodes',
  edges: 'gis_edges',
  facilities: 'facilities',
  warehouses: 'warehouses',
  vehicles: 'vehicles',
  shipments: 'shipments',
  stockMovements: 'stock_movements',
  roadReports: 'road_reports',
  emergencies: 'emergencies',
  notifications: 'notifications',
  auditLogs: 'audit_logs',
  organizations: 'organizations',
  failedLogins: 'failed_logins',
  advisories: 'advisories',
  projects: 'infrastructure_projects',
  advisorySubscriptions: 'advisory_subscriptions',
};

const dbState = {
  provider: 'json-fallback',
  connected: false,
  dbName: process.env.MONGODB_DB_NAME || 'ner_logistics',
  host: null,
  lastSyncAt: null,
  lastError: null,
  collectionCounts: {},
};

const models = {};

function getCollectionModel(key) {
  if (models[key]) return models[key];
  const colName = COLLECTION_NAME_MAP[key] || key;
  const schema = new mongoose.Schema({}, { strict: false, versionKey: false, collection: colName });
  models[key] = mongoose.models[colName] || mongoose.model(colName, schema, colName);
  return models[key];
}

function getSettingsModel() {
  if (models.__settings) return models.__settings;
  const schema = new mongoose.Schema({}, { strict: false, versionKey: false, collection: 'platform_settings' });
  models.__settings = mongoose.models.platform_settings || mongoose.model('platform_settings', schema, 'platform_settings');
  return models.__settings;
}

async function connectMongo() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'ner_logistics';
  dbState.dbName = dbName;

  if (!uri) {
    dbState.provider = 'json-fallback';
    dbState.connected = false;
    dbState.lastError = 'MONGODB_URI not configured';
    return false;
  }

  try {
    await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 10000,
    });
    dbState.provider = 'mongodb-atlas';
    dbState.connected = true;
    dbState.host = mongoose.connection.host;
    dbState.lastError = null;
    console.log(`[MongoDB] Connected to Atlas cluster (${dbState.host}) / db: ${dbName}`);
    return true;
  } catch (err) {
    dbState.provider = 'json-fallback';
    dbState.connected = false;
    dbState.lastError = err.message;
    console.warn(`[MongoDB] Connection failed, falling back to local store.json: ${err.message}`);
    return false;
  }
}

async function readStoreFromMongo() {
  if (!dbState.connected) return null;
  const counts = {};
  const loaded = {};
  let hasAnyData = false;

  for (const key of ARRAY_COLLECTIONS) {
    const Model = getCollectionModel(key);
    const docs = await Model.find({}, { _id: 0 }).lean();
    loaded[key] = docs;
    counts[key] = docs.length;
    if (docs.length > 0) hasAnyData = true;
  }

  const SettingsModel = getSettingsModel();
  const settingsDoc = await SettingsModel.findOne({ _key: 'singleton' }, { _id: 0, _key: 0 }).lean();
  if (settingsDoc) {
    loaded.platformSettings = settingsDoc;
    counts.platformSettings = 1;
    hasAnyData = true;
  }

  dbState.collectionCounts = counts;
  return hasAnyData ? loaded : null;
}

async function syncStoreToMongo(store) {
  if (!dbState.connected || !store) return false;
  try {
    const counts = {};
    for (const key of ARRAY_COLLECTIONS) {
      const items = Array.isArray(store[key]) ? store[key] : [];
      const Model = getCollectionModel(key);
      await Model.deleteMany({});
      if (items.length > 0) {
        const cleanDocs = items.map((doc) => {
          const { _id, ...rest } = doc || {};
          return rest;
        });
        await Model.insertMany(cleanDocs, { ordered: false });
      }
      counts[key] = items.length;
    }

    if (store.platformSettings) {
      const SettingsModel = getSettingsModel();
      const { _id, ...cleanSettings } = store.platformSettings;
      await SettingsModel.updateOne(
        { _key: 'singleton' },
        { $set: { _key: 'singleton', ...cleanSettings } },
        { upsert: true }
      );
      counts.platformSettings = 1;
    }

    dbState.collectionCounts = counts;
    dbState.lastSyncAt = new Date().toISOString();
    dbState.lastError = null;
    return true;
  } catch (err) {
    dbState.lastError = err.message;
    console.warn('[MongoDB] Sync warning:', err.message);
    return false;
  }
}

function getDbStatus() {
  return {
    ...dbState,
    readyState: mongoose.connection.readyState,
  };
}

module.exports = {
  connectMongo,
  readStoreFromMongo,
  syncStoreToMongo,
  getDbStatus,
};
