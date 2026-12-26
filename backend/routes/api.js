const express = require('express');
const bcrypt = require('bcryptjs');
const { STATES, STATE_POLYGONS, RIVERS } = require('../data/nerGeo');
const { loadStore, saveStore, resetStore, nextId, getDbStatus } = require('../data/store');
const {
  haversineKm,
  predictSegmentRisk,
  optimizeRoute,
  predictDeliveryTime,
  computeAccessibilityScores,
  detectAnomalies,
  forecastDemand,
  chatAssistant,
} = require('../engines/aiEngine');
const { signToken, authRequired, optionalAuth, requireRoles } = require('../middleware/auth');

const router = express.Router();

function sanitizeUser(u) {
  if (!u) return null;
  const { passwordHash, ...safe } = u;
  return safe;
}

function logAudit(store, actor, action, detail) {
  store.auditLogs.unshift({
    id: nextId('AUD', store.auditLogs),
    actor,
    action,
    detail,
    timestamp: new Date().toISOString(),
  });
  store.auditLogs = store.auditLogs.slice(0, 60);
}

// ---------- Health ----------
router.get('/health', (_req, res) => {
  const db = getDbStatus();
  const totalRecords = Object.values(db.collectionCounts || {}).reduce((sum, n) => sum + Number(n || 0), 0);
  res.json({
    status: 'ok',
    service: 'NER Logistics Network API',
    timestamp: new Date().toISOString(),
    database: {
      provider: db.provider,
      connected: db.connected,
      dbName: db.dbName,
      host: db.host,
      lastSyncAt: db.lastSyncAt,
      totalCollections: Object.keys(db.collectionCounts || {}).length,
      totalRecords,
      collections: db.collectionCounts,
      error: db.connected ? null : db.lastError,
    },
  });
});

router.post('/admin/sync-db', authRequired, requireRoles('admin'), async (_req, res) => {
  const { syncStoreToMongo } = require('../config/db');
  const store = loadStore();
  const ok = await syncStoreToMongo(store);
  const db = getDbStatus();
  res.json({
    ok,
    database: db,
    totalCollections: Object.keys(db.collectionCounts || {}).length,
    totalRecords: Object.values(db.collectionCounts || {}).reduce((sum, n) => sum + Number(n || 0), 0),
  });
});

// ---------- Role Hierarchy & RBAC Matrix ----------
router.get('/rbac', (_req, res) => {
  const store = loadStore();
  const roleKeys = [
    'admin',
    'gov_authority',
    'accessibility_officer',
    'emergency_team',
    'logistics_manager',
    'warehouse_manager',
    'driver',
    'citizen',
  ];
  const permissionMatrix = [
    { module: 'Users & Roles', route: '/admin', perms: { admin: 'CRUD', gov_authority: 'R', accessibility_officer: '—', emergency_team: '—', logistics_manager: '—', warehouse_manager: '—', driver: '—', citizen: '—' } },
    { module: 'System Health & Audit', route: '/admin', perms: { admin: 'RE', gov_authority: 'R', accessibility_officer: '—', emergency_team: '—', logistics_manager: '—', warehouse_manager: '—', driver: '—', citizen: '—' } },
    { module: 'GIS Map & Road Network', route: '/map', perms: { admin: 'CRUD', gov_authority: 'RUE', accessibility_officer: 'RE', emergency_team: 'RU', logistics_manager: 'R', warehouse_manager: 'R', driver: 'R', citizen: 'R' } },
    { module: 'AI Route Optimization', route: '/map', perms: { admin: 'RE', gov_authority: 'RE', accessibility_officer: 'R', emergency_team: 'R', logistics_manager: 'CRE', warehouse_manager: 'R', driver: 'R', citizen: 'R' } },
    { module: 'Shipments & Orders', route: '/shipments', perms: { admin: 'CRUDE', gov_authority: 'RE', accessibility_officer: 'R', emergency_team: 'CRU', logistics_manager: 'CRUDE', warehouse_manager: 'RU', driver: 'RU*', citizen: 'R*' } },
    { module: 'Fleet & Live GPS', route: '/shipments', perms: { admin: 'RUE', gov_authority: 'R', accessibility_officer: '—', emergency_team: 'R', logistics_manager: 'CRUE', warehouse_manager: 'R', driver: 'U*', citizen: '—' } },
    { module: 'Disaster Risk AI', route: '/risk-ai', perms: { admin: 'RE', gov_authority: 'RE', accessibility_officer: 'RE', emergency_team: 'RE', logistics_manager: 'R', warehouse_manager: 'R', driver: 'R', citizen: 'R' } },
    { module: 'Road Blockage Reports', route: '/reports', perms: { admin: 'CRUDV', gov_authority: 'RUVE', accessibility_officer: 'R', emergency_team: 'CRUV', logistics_manager: 'CR', warehouse_manager: 'R', driver: 'CR', citizen: 'CR' } },
    { module: 'Warehouses & Inventory', route: '/warehouse', perms: { admin: 'CRUDE', gov_authority: 'RE', accessibility_officer: 'R', emergency_team: 'R', logistics_manager: 'R', warehouse_manager: 'CRUDE', driver: '—', citizen: '—' } },
    { module: 'Emergency Operations', route: '/emergencies', perms: { admin: 'CRUDV', gov_authority: 'CRUVE', accessibility_officer: 'R', emergency_team: 'CRUVE', logistics_manager: 'RU', warehouse_manager: 'R', driver: 'R', citizen: 'R' } },
    { module: 'Accessibility Scoring', route: '/accessibility', perms: { admin: 'RE', gov_authority: 'RE', accessibility_officer: 'CRUE', emergency_team: 'R', logistics_manager: 'R', warehouse_manager: '—', driver: '—', citizen: 'R' } },
    { module: 'Citizen Services & AI Chat', route: '/citizen', perms: { admin: 'R', gov_authority: 'R', accessibility_officer: 'R', emergency_team: 'R', logistics_manager: 'R', warehouse_manager: 'R', driver: 'R', citizen: 'R' } },
  ];
  const objectives = [
    { objective: 'Smart logistics', functionality: 'Shipment and fleet management', route: '/shipments' },
    { objective: 'Route intelligence', functionality: 'AI-based optimal route recommendations', route: '/map' },
    { objective: 'Accessibility intelligence', functionality: 'Connectivity and accessibility scoring', route: '/accessibility' },
    { objective: 'Infrastructure monitoring', functionality: 'Roads, bridges, warehouses and transport hubs', route: '/map' },
    { objective: 'Real-time monitoring', functionality: 'Vehicle and shipment tracking', route: '/shipments' },
    { objective: 'Disaster management', functionality: 'Emergency route and supply planning', route: '/emergencies' },
    { objective: 'Predictive analytics', functionality: 'Travel-time and demand forecasting', route: '/risk-ai' },
    { objective: 'Government planning', functionality: 'Regional development insights', route: '/accessibility' },
    { objective: 'Citizen accessibility', functionality: 'Public transport and essential-service information', route: '/citizen' },
  ];
  const keyQuestions = [
    { q: 'Which routes are currently accessible and suitable for transportation?', route: '/map', action: 'Open Live Road Map' },
    { q: 'What is the best route for a shipment by distance, time, cost, and road conditions?', route: '/map', action: 'Optimize Route' },
    { q: 'Which regions have poor transportation and logistics accessibility?', route: '/accessibility', action: 'View Accessibility Scores' },
    { q: 'Where should new warehouses, roads, and logistics hubs be developed?', route: '/accessibility', action: 'Inspect Planning Gaps' },
    { q: 'How can essential goods reach remote or disaster-affected areas efficiently?', route: '/emergencies', action: 'Emergency Ops' },
  ];
  const serviceActors = [
    { id: 'SVC-AI', name: 'AI Prediction Engine', status: 'online', desc: 'Landslide/flood risk, XGBoost-style ETA, demand forecast, fleet anomaly & accessibility scoring' },
    { id: 'SVC-GIS', name: 'GIS / Map Service', status: 'online', desc: '8-state polygons, 27 hubs, 35 highways, elevation/slope, GPS tracking & essential facilities' },
  ];
  res.json({
    platformName: 'NER SmartLogistics & Accessibility Intelligence Platform',
    roleKeys,
    roleMeta: store.meta.roleMeta,
    permissionMatrix,
    objectives,
    keyQuestions,
    serviceActors,
    userCounts: roleKeys.reduce((acc, k) => {
      acc[k] = store.users.filter((u) => u.role === k).length;
      return acc;
    }, {}),
  });
});

// ---------- Auth (UC-01, UC-22, UC-29, UC-37) ----------
router.get('/auth/demo-accounts', (_req, res) => {
  const store = loadStore();
  const seenRoles = new Set();
  const accounts = [];
  for (const u of store.users) {
    if (!seenRoles.has(u.role) && u.active) {
      seenRoles.add(u.role);
      accounts.push({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        state: u.state,
        meta: store.meta.roleMeta[u.role],
      });
    }
  }
  res.json({ accounts, roleMeta: store.meta.roleMeta });
});

router.post('/auth/login', (req, res) => {
  const { email, password, selectedRole, role } = req.body || {};
  const chosenRole = String(selectedRole || role || '').trim();
  const store = loadStore();
  const user = store.users.find((u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (!user.active) {
    return res.status(403).json({ message: 'Account is suspended. Contact System Administrator.' });
  }
  if (chosenRole && chosenRole !== user.role) {
    const selectedRoleLabel = store.meta.roleMeta[chosenRole]?.label || chosenRole;
    const actualRoleLabel = store.meta.roleMeta[user.role]?.label || user.role;
    logAudit(store, user.name, 'LOGIN_ROLE_MISMATCH', `Wrong role chosen: selected ${chosenRole}, actual role is ${user.role}`);
    saveStore(store);
    return res.status(403).json({
      code: 'ROLE_MISMATCH',
      message: `Wrong role selected! You selected "${selectedRoleLabel}", but this account is registered as "${actualRoleLabel}".`,
      selectedRole: chosenRole,
      actualRole: user.role,
      selectedRoleLabel,
      actualRoleLabel,
    });
  }
  user.lastLogin = new Date().toISOString();
  logAudit(store, user.name, 'LOGIN', `Logged in as ${user.role}`);
  saveStore(store);

  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user), roleMeta: store.meta.roleMeta[user.role] });
});

router.post('/auth/register', (req, res) => {
  const { name, email, password, state, phone, role, customRole } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  const store = loadStore();
  if (store.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ message: 'Email is already registered' });
  }
  const allowedSelfRoles = ['citizen', 'driver'];
  const requestableRoles = [
    'logistics_manager',
    'warehouse_manager',
    'emergency_team',
    'accessibility_officer',
    'gov_authority',
  ];
  const assignedRole = allowedSelfRoles.includes(role) ? role : 'citizen';
  const requestedRole = requestableRoles.includes(role) ? role : '';
  const cleanCustomRole = role === 'other' && typeof customRole === 'string' ? customRole.trim().slice(0, 60) : '';

  const user = {
    id: nextId('USR', store.users),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 8),
    role: assignedRole,
    requestedRole,
    approvalStatus: requestedRole ? 'pending' : 'approved',
    customRole: cleanCustomRole,
    state: typeof state === 'string' && state.trim() ? state.trim().slice(0, 60) : 'Assam',
    phone: phone || '',
    active: true,
    lastLogin: new Date().toISOString(),
  };
  store.users.push(user);
  logAudit(
    store,
    user.name,
    'REGISTER',
    cleanCustomRole
      ? `New Other (${cleanCustomRole}) account registered with ${assignedRole} access`
      : requestedRole
        ? `New account registered requesting ${requestedRole} (pending admin approval; assigned ${assignedRole})`
        : `New ${assignedRole} account registered`
  );
  saveStore(store);

  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user), roleMeta: store.meta.roleMeta[user.role] });
});

router.get('/auth/me', authRequired, (req, res) => {
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: sanitizeUser(user), roleMeta: store.meta.roleMeta[user.role] });
});

// ---------- Overview Dashboard ----------
router.get('/overview', optionalAuth, (req, res) => {
  const store = loadStore();
  const rainfallMultiplier = Number(req.query.rainfallMultiplier || 1);
  const risks = store.edges.map((e) => predictSegmentRisk(e, rainfallMultiplier));
  const blockedRoads = store.edges.filter((e) => e.status === 'blocked').length;
  const highRiskRoads = risks.filter((r) => r.level === 'high').length;
  const accessibility = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  const avgAccessScore = Math.round(accessibility.reduce((s, a) => s + a.overallScore, 0) / accessibility.length);
  const anomalies = detectAnomalies(store.vehicles).filter((a) => a.isAnomaly);
  const lowStockItems = store.warehouses.flatMap((w) =>
    w.items.filter((i) => i.quantity <= i.reorderLevel).map((i) => ({ ...i, warehouseName: w.name, warehouseId: w.id }))
  );

  const activeRole = req.user?.role || 'guest';
  const roleNotifications = store.notifications.filter(
    (n) => n.targetRoles.includes('all') || n.targetRoles.includes(activeRole) || activeRole === 'admin' || activeRole === 'guest'
  );

  const topRisks = risks.sort((a, b) => b.compositeRisk - a.compositeRisk).slice(0, 6);
  const scenarioPalette = [
    { accent: '#0f766e', soft: '#f0fdfa' },
    { accent: '#be123c', soft: '#fff1f2' },
    { accent: '#b45309', soft: '#fffbeb' },
  ];
  const nodeById = new Map(store.nodes.map((n) => [n.id, n]));
  const corridorScenarios = topRisks.slice(0, 3).map((r, idx) => {
    const edge = store.edges.find((e) => e.id === r.edgeId);
    const fromNode = edge ? nodeById.get(edge.from) : null;
    const toNode = edge ? nodeById.get(edge.to) : null;
    const palette = scenarioPalette[idx % scenarioPalette.length];
    const isBlocked = edge?.status === 'blocked';
    return {
      id: r.edgeId,
      tag: `${fromNode?.state || 'NER'} · ${isBlocked ? 'Corridor Blocked' : 'Elevated Risk Watch'}`,
      title: `${edge?.highway || 'Corridor'} ${fromNode?.name || ''}–${toNode?.name || ''} ${isBlocked ? 'Detour' : 'Risk Watch'}`,
      desc: isBlocked
        ? `Live road status reports ${edge?.highway || 'this route'} blocked. Preview the safest alternate detour from ${fromNode?.name || r.edgeId} to ${toNode?.name || ''}.`
        : `Predicted composite risk is ${r.compositeRisk}/100 under current weather and terrain inputs. Check safest routing before dispatch.`,
      accent: palette.accent,
      soft: palette.soft,
      from: edge?.from || 'GHY',
      to: edge?.to || 'SIL',
      mode: 'safest',
      rain: rainfallMultiplier > 1 ? rainfallMultiplier : isBlocked ? 1.4 : 1.2,
      beforeLabel: `${edge?.highway || 'Segment'} ${fromNode?.name || ''}–${toNode?.name || ''}`,
      beforeStatus: isBlocked ? 'BLOCKED' : String(r.level || 'HIGH').toUpperCase(),
      beforeRisk: `${r.compositeRisk}/100`,
    };
  });

  res.json({
    lastUpdated: new Date().toISOString(),
    kpis: {
      activeShipments: store.shipments.filter((s) => s.status === 'in_transit' || s.status === 'delayed').length,
      delayedShipments: store.shipments.filter((s) => s.status === 'delayed').length,
      deliveredShipments: store.shipments.filter((s) => s.status === 'delivered').length,
      blockedRoads,
      highRiskRoads,
      totalRoads: store.edges.length,
      totalNodes: store.nodes.length,
      totalWarehouses: store.warehouses.length,
      totalStates: STATES.length,
      activeVehicles: store.vehicles.filter((v) => v.status === 'in_transit').length,
      totalVehicles: store.vehicles.length,
      avgAccessScore,
      remoteIsolatedCount: accessibility.filter((a) => a.overallScore < 55).length,
      activeEmergencies: store.emergencies.filter((e) => e.status !== 'resolved').length,
      anomalyCount: anomalies.length,
      lowStockCount: lowStockItems.length,
      totalUsers: store.users.length,
      openRolesCount: (store.careerRoles || []).filter((j) => j.status !== 'closed').length,
      regionalOfficesCount: (store.regionalOffices || []).length,
    },
    stateSummary: STATES.map((st) => {
      const stNodes = accessibility.filter((a) => a.state === st);
      const stNodeIds = new Set(stNodes.map((n) => n.nodeId));
      const stEdges = store.edges.filter((e) => stNodeIds.has(e.from) || stNodeIds.has(e.to));
      const stBlocked = stEdges.filter((e) => e.status === 'blocked').length;
      const stRisks = risks.filter((r) => stEdges.some((e) => e.id === r.edgeId));
      return {
        state: st,
        locations: stNodes.length,
        avgAccessibility: stNodes.length ? Math.round(stNodes.reduce((s, n) => s + n.overallScore, 0) / stNodes.length) : 0,
        avgRisk: stRisks.length ? Math.round(stRisks.reduce((s, r) => s + r.compositeRisk, 0) / stRisks.length) : 0,
        blockedRoads: stBlocked,
        shipments: store.shipments.filter((s) => stNodeIds.has(s.destination)).length,
      };
    }),
    topRisks,
    corridorScenarios,
    isolatedLocations: accessibility.slice(0, 5),
    anomalies,
    lowStockItems,
    notifications: roleNotifications.slice(0, 8),
    recentReports: store.roadReports.slice(0, 5),
    recentAudit: store.auditLogs.slice(0, 8),
    activeEmergencies: store.emergencies,
  });
});

// ---------- GIS / Map Service (UC-07, UC-62..67) ----------
router.get('/gis/network', (req, res) => {
  const store = loadStore();
  const rainfallMultiplier = Number(req.query.rainfallMultiplier || 1);
  const enrichedEdges = store.edges.map((edge) => ({
    ...edge,
    risk: predictSegmentRisk(edge, rainfallMultiplier),
  }));
  const accessibility = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  const accessMap = Object.fromEntries(accessibility.map((a) => [a.nodeId, a]));

  res.json({
    states: STATES,
    statePolygons: STATE_POLYGONS,
    rivers: RIVERS,
    nodes: store.nodes.map((n) => ({
      ...n,
      accessibilityScore: accessMap[n.id]?.overallScore ?? 60,
      accessibilityTier: accessMap[n.id]?.tier ?? 'Moderate Access',
    })),
    edges: enrichedEdges,
    facilities: store.facilities,
    warehouses: store.warehouses.map((w) => {
      const node = store.nodes.find((n) => n.id === w.nodeId);
      return { id: w.id, name: w.name, nodeId: w.nodeId, state: w.state, lat: node?.lat, lng: node?.lng, itemCount: w.items.length };
    }),
    vehicles: store.vehicles,
    emergencies: store.emergencies,
    disclaimer: 'AI predictions are risk indicators, not confirmed disaster reports.',
  });
});

router.get('/gis/distance', (req, res) => {
  const { from, to } = req.query;
  const store = loadStore();
  const a = store.nodes.find((n) => n.id === from);
  const b = store.nodes.find((n) => n.id === to);
  if (!a || !b) return res.status(404).json({ message: 'Valid origin and destination node IDs required' });
  res.json({ from: a.name, to: b.name, airDistanceKm: Math.round(haversineKm(a, b) * 10) / 10 });
});

// ---------- Route Optimization & ETA (UC-17, UC-19, UC-30, UC-44, UC-57, UC-58) ----------
router.post('/routes/optimize', (req, res) => {
  const { from, to, mode = 'balanced', algorithm = 'astar', rainfallMultiplier = 1, vehicleType } = req.body || {};
  const store = loadStore();
  if (!from || !to || from === to) {
    return res.status(400).json({ message: 'Please choose two distinct NER locations.' });
  }
  const result = optimizeRoute(store.nodes, store.edges, from, to, {
    mode,
    algorithm,
    rainfallMultiplier: Number(rainfallMultiplier) || 1,
    vehicleType,
  });
  res.json(result);
});

// ---------- AI Prediction Engine (UC-10, UC-36, UC-54..61) ----------
router.get('/ai/risk-reports', (req, res) => {
  const store = loadStore();
  const rainfallMultiplier = Number(req.query.rainfallMultiplier || 1);
  const nodeName = (id) => store.nodes.find((n) => n.id === id)?.name || id;
  const nodeState = (id) => store.nodes.find((n) => n.id === id)?.state || '';

  const reports = store.edges
    .map((e) => ({
      ...predictSegmentRisk(e, rainfallMultiplier),
      fromName: nodeName(e.from),
      toName: nodeName(e.to),
      state: nodeState(e.from),
      distanceKm: e.distanceKm,
      terrain: e.terrain,
      slopeDeg: e.slopeDeg,
      riverProximityKm: e.riverProximityKm,
      historicalIncidents: e.historicalIncidents,
      bridgeStatus: e.bridgeStatus,
    }))
    .sort((a, b) => b.compositeRisk - a.compositeRisk);

  res.json({
    model: 'Random-Forest-Style Multi-Factor Landslide & Flood Classifier',
    rainfallMultiplier,
    summary: {
      blocked: reports.filter((r) => r.level === 'blocked').length,
      high: reports.filter((r) => r.level === 'high').length,
      moderate: reports.filter((r) => r.level === 'moderate').length,
      low: reports.filter((r) => r.level === 'low').length,
      avgComposite: Math.round(reports.reduce((s, r) => s + r.compositeRisk, 0) / reports.length),
    },
    reports,
    disclaimer: 'AI predictions are risk indicators, not confirmed disaster reports. Actual road closures must be verified through authorized agencies or field reports.',
  });
});

router.get('/ai/anomalies', (_req, res) => {
  const store = loadStore();
  res.json({
    model: 'Isolation-Forest-Style Fleet Anomaly Detector',
    anomalies: detectAnomalies(store.vehicles),
  });
});

router.get('/ai/demand-forecast', (req, res) => {
  const store = loadStore();
  const blockedCount = store.edges.filter((e) => e.status === 'blocked').length;
  res.json(forecastDemand(req.query.state || 'All', blockedCount));
});

router.post('/ai/chat', (req, res) => {
  const { message } = req.body || {};
  const store = loadStore();
  res.json(chatAssistant(message || '', store));
});

// ---------- Shipments & Orders (UC-14..21, UC-23, UC-27, UC-28, UC-32) ----------
router.get('/shipments', (req, res) => {
  const store = loadStore();
  const { status, search } = req.query;
  const nodeName = (id) => store.nodes.find((n) => n.id === id)?.name || id;
  let items = store.shipments.map((s) => ({
    ...s,
    originName: nodeName(s.origin),
    destinationName: nodeName(s.destination),
    routePathNames: (s.routePath || []).map(nodeName),
    vehicle: store.vehicles.find((v) => v.id === s.vehicleId) || null,
    driver: sanitizeUser(store.users.find((u) => u.id === s.driverId)),
  }));

  if (status && status !== 'all') items = items.filter((s) => s.status === status);
  if (search) {
    const q = String(search).toLowerCase();
    items = items.filter(
      (s) =>
        String(s.id || '').toLowerCase().includes(q) ||
        String(s.trackingCode || '').toLowerCase().includes(q) ||
        String(s.title || '').toLowerCase().includes(q) ||
        String(s.customerName || '').toLowerCase().includes(q)
    );
  }
  res.json({ shipments: items });
});

router.get('/shipments/track/:code', (req, res) => {
  const store = loadStore();
  const code = String(req.params.code || '').toLowerCase();
  const s = store.shipments.find(
    (x) =>
      String(x?.id || '').toLowerCase() === code ||
      String(x?.trackingCode || '').toLowerCase() === code
  );
  if (!s) return res.status(404).json({ message: 'No shipment found with that ID or tracking code' });
  const nodeName = (id) => store.nodes.find((n) => n.id === id)?.name || id;
  res.json({
    shipment: {
      ...s,
      originName: nodeName(s.origin),
      destinationName: nodeName(s.destination),
      routePathNames: (s.routePath || []).map(nodeName),
      vehicle: store.vehicles.find((v) => v.id === s.vehicleId) || null,
      driverName: store.users.find((u) => u.id === s.driverId)?.name || 'Unassigned',
    },
  });
});

router.post('/shipments', authRequired, requireRoles('logistics_manager', 'emergency_team', 'warehouse_manager'), (req, res) => {
  const { title, category = 'general', priority = 'normal', origin, destination, weightKg = 1000, customerName, vehicleId, driverId, routeMode = 'safest' } = req.body || {};
  if (!title || !origin || !destination || origin === destination) {
    return res.status(400).json({ message: 'Title, origin, and a distinct destination are required.' });
  }
  const store = loadStore();
  const opt = optimizeRoute(store.nodes, store.edges, origin, destination, { mode: routeMode });
  const routePath = opt.primary ? opt.primary.path : [origin, destination];
  const etaMinutes = opt.etaPrediction ? opt.etaPrediction.predictedMinutes : 360;

  const shipment = {
    id: nextId('SHP', store.shipments),
    title: title.trim(),
    category,
    priority,
    origin,
    destination,
    weightKg: Number(weightKg) || 1000,
    status: vehicleId ? 'in_transit' : 'pending',
    vehicleId: vehicleId || null,
    driverId: driverId || null,
    routeMode,
    routePath,
    eta: new Date(Date.now() + etaMinutes * 60000).toISOString(),
    createdAt: new Date().toISOString(),
    customerName: customerName || 'Regional Depot',
    trackingCode: `NER-${category.slice(0, 3).toUpperCase()}-${Math.floor(200 + Math.random() * 799)}`,
    progressPct: vehicleId ? 8 : 0,
  };

  if (vehicleId) {
    const v = store.vehicles.find((x) => x.id === vehicleId);
    if (v) {
      v.status = 'in_transit';
      v.shipmentId = shipment.id;
      v.routePath = routePath;
      if (driverId) v.driverId = driverId;
    }
  }

  store.shipments.unshift(shipment);
  logAudit(store, req.user.name, 'CREATE_SHIPMENT', `Created ${shipment.id}: ${origin} → ${destination} (${routeMode})`);
  saveStore(store);

  res.status(201).json({ shipment, routeOptimization: opt });
});

router.patch('/shipments/:id', authRequired, (req, res) => {
  const store = loadStore();
  const s = store.shipments.find((x) => x.id === req.params.id);
  if (!s) return res.status(404).json({ message: 'Shipment not found' });

  const { status, vehicleId, driverId, progressPct } = req.body || {};
  if (status) {
    s.status = status;
    if (status === 'delivered') {
      s.progressPct = 100;
      const v = store.vehicles.find((x) => x.id === s.vehicleId);
      if (v && v.shipmentId === s.id) {
        v.status = 'available';
        v.speedKmh = 0;
        v.shipmentId = null;
      }
    }
  }
  if (vehicleId !== undefined) {
    s.vehicleId = vehicleId || null;
    if (vehicleId) {
      const v = store.vehicles.find((x) => x.id === vehicleId);
      if (v) {
        v.status = 'in_transit';
        v.shipmentId = s.id;
        v.routePath = s.routePath;
        if (s.status === 'pending') s.status = 'in_transit';
      }
    }
  }
  if (driverId !== undefined) s.driverId = driverId || null;
  if (progressPct !== undefined) s.progressPct = Math.max(0, Math.min(100, Number(progressPct)));

  logAudit(store, req.user.name, 'UPDATE_SHIPMENT', `Updated ${s.id} status=${s.status} progress=${s.progressPct}%`);
  saveStore(store);
  res.json({ shipment: s });
});

// ---------- Fleet & Live GPS Tracking (UC-15, UC-16, UC-18, UC-25, UC-63) ----------
router.get('/fleet', (_req, res) => {
  const store = loadStore();
  const anomalies = detectAnomalies(store.vehicles);
  const anomMap = Object.fromEntries(anomalies.map((a) => [a.vehicleId, a]));
  const drivers = store.users.filter((u) => u.role === 'driver').map(sanitizeUser);
  res.json({
    vehicles: store.vehicles.map((v) => ({ ...v, anomaly: anomMap[v.id] })),
    drivers,
  });
});

router.post('/fleet', authRequired, requireRoles('logistics_manager', 'admin'), (req, res) => {
  const { regNo, type = 'Medium Carrier (8T)', driverId, state = 'Assam', nextService = '2027-02-15', insuranceValid = true } = req.body || {};
  if (!regNo) return res.status(400).json({ message: 'Vehicle registration number is required.' });
  const store = loadStore();
  const drv = store.users.find((u) => u.id === driverId);
  const node = store.nodes.find((n) => n.state === state) || store.nodes[0];
  const vehicle = {
    id: nextId('VEH', store.vehicles),
    regNo: regNo.trim().toUpperCase(),
    type,
    driverId: drv?.id || null,
    driverName: drv?.name || 'Unassigned',
    status: 'available',
    lat: node.lat,
    lng: node.lng,
    speedKmh: 0,
    fuelPct: 95,
    currentEdgeId: null,
    routePath: [],
    shipmentId: null,
    gpsUpdatedAt: new Date().toISOString(),
    deviationKm: 0,
    idleMins: 0,
    nextService,
    insuranceValid: Boolean(insuranceValid),
  };
  store.vehicles.unshift(vehicle);
  logAudit(store, req.user.name, 'REGISTER_VEHICLE', `Registered ${vehicle.regNo} (${vehicle.type})`);
  saveStore(store);
  res.status(201).json({ vehicle });
});

router.post('/shipments/:id/pod', authRequired, (req, res) => {
  const store = loadStore();
  const s = store.shipments.find((x) => x.id === req.params.id);
  if (!s) return res.status(404).json({ message: 'Shipment not found' });
  const { receiverName = 'Authorized Receiver', notes = 'Received in good condition', proofRef = `POD-${Date.now().toString().slice(-5)}`, outcome = 'delivered' } = req.body || {};
  s.pod = { receiverName, notes, proofRef, outcome, capturedBy: req.user.name, capturedAt: new Date().toISOString() };
  if (outcome === 'delivered') {
    s.status = 'delivered';
    s.progressPct = 100;
    const v = store.vehicles.find((x) => x.id === s.vehicleId);
    if (v && v.shipmentId === s.id) {
      v.status = 'available';
      v.speedKmh = 0;
      v.shipmentId = null;
    }
  } else {
    s.status = 'delayed';
  }
  logAudit(store, req.user.name, 'CAPTURE_POD', `${s.id} ${outcome} — POD ${proofRef}`);
  saveStore(store);
  res.json({ shipment: s });
});

router.post('/fleet/:id/gps', authRequired, (req, res) => {
  const store = loadStore();
  const v = store.vehicles.find((x) => x.id === req.params.id);
  if (!v) return res.status(404).json({ message: 'Vehicle not found' });

  const { lat, lng, speedKmh } = req.body || {};
  if (lat !== undefined) v.lat = Number(lat);
  if (lng !== undefined) v.lng = Number(lng);
  if (speedKmh !== undefined) v.speedKmh = Number(speedKmh);
  v.gpsUpdatedAt = new Date().toISOString();
  v.idleMins = v.speedKmh > 0 ? 0 : v.idleMins + 5;

  logAudit(store, req.user.name, 'GPS_PING', `${v.id} reported (${v.lat.toFixed(3)}, ${v.lng.toFixed(3)}) @ ${v.speedKmh} km/h`);
  saveStore(store);
  res.json({ vehicle: v });
});

router.post('/fleet/simulate-tick', authRequired, (_req, res) => {
  const store = loadStore();
  store.vehicles.forEach((v) => {
    if (v.status === 'in_transit' && v.routePath && v.routePath.length >= 2) {
      const destNode = store.nodes.find((n) => n.id === v.routePath[v.routePath.length - 1]);
      if (destNode) {
        const dLat = destNode.lat - v.lat;
        const dLng = destNode.lng - v.lng;
        const dist = Math.hypot(dLat, dLng);
        if (dist > 0.04) {
          v.lat += (dLat / dist) * 0.06;
          v.lng += (dLng / dist) * 0.06;
          v.speedKmh = Math.max(20, Math.min(62, v.speedKmh + Math.round((Math.random() - 0.5) * 8)));
          v.fuelPct = Math.max(12, v.fuelPct - 1);
          v.gpsUpdatedAt = new Date().toISOString();
          const shp = store.shipments.find((s) => s.id === v.shipmentId);
          if (shp && shp.progressPct < 96) shp.progressPct = Math.min(96, shp.progressPct + 4);
        }
      }
    }
  });
  saveStore(store);
  res.json({ vehicles: store.vehicles, timestamp: new Date().toISOString() });
});

// ---------- Road Reports & Blockage Updates (UC-08, UC-09, UC-26, UC-34) ----------
router.get('/reports', (_req, res) => {
  const store = loadStore();
  res.json({ reports: store.roadReports });
});

router.post('/reports', authRequired, (req, res) => {
  const { edgeId, location, state, type = 'landslide', severity = 'high', description, markBlocked } = req.body || {};
  if (!location || !description) {
    return res.status(400).json({ message: 'Location and description are required.' });
  }
  const store = loadStore();
  const report = {
    id: nextId('RPT', store.roadReports),
    edgeId: edgeId || null,
    location: location.trim(),
    state: state || 'Assam',
    type,
    severity,
    status: 'active',
    description: description.trim(),
    reportedBy: `${req.user.name} (${store.meta.roleMeta[req.user.role]?.short || req.user.role})`,
    timestamp: new Date().toISOString(),
    verified: req.user.role === 'gov_authority' || req.user.role === 'emergency_team' || req.user.role === 'admin',
  };
  store.roadReports.unshift(report);

  if (edgeId) {
    const edge = store.edges.find((e) => e.id === edgeId);
    if (edge && (markBlocked || (report.verified && severity === 'critical'))) {
      edge.status = 'blocked';
    } else if (edge && severity === 'high' && edge.status === 'clear') {
      edge.status = 'high_risk';
    }
  }

  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: severity === 'critical' ? 'danger' : 'warning',
    title: `New ${type.replace('_', ' ')} report: ${location}`,
    message: description.slice(0, 110),
    targetRoles: ['all'],
    read: false,
    timestamp: new Date().toISOString(),
  });

  logAudit(store, req.user.name, 'ROAD_REPORT', `Reported ${severity} ${type} at ${location}`);
  saveStore(store);
  res.status(201).json({ report });
});

router.patch('/reports/:id', authRequired, requireRoles('gov_authority', 'emergency_team', 'admin'), (req, res) => {
  const store = loadStore();
  const rpt = store.roadReports.find((r) => r.id === req.params.id);
  if (!rpt) return res.status(404).json({ message: 'Report not found' });

  const { status, verified, updateEdgeStatus } = req.body || {};
  if (status) rpt.status = status;
  if (verified !== undefined) rpt.verified = Boolean(verified);

  if (rpt.edgeId) {
    const edge = store.edges.find((e) => e.id === rpt.edgeId);
    if (edge) {
      if (updateEdgeStatus) {
        edge.status = updateEdgeStatus;
      } else if (status === 'resolved') {
        edge.status = 'clear';
      } else if (verified && rpt.severity === 'critical') {
        edge.status = 'blocked';
      }
    }
  }

  logAudit(store, req.user.name, 'VERIFY_REPORT', `Updated ${rpt.id} status=${rpt.status} verified=${rpt.verified}`);
  saveStore(store);
  res.json({ report: rpt });
});

// ---------- Warehouses & Inventory (UC-38..42) ----------
router.get('/warehouses', (_req, res) => {
  const store = loadStore();
  res.json({ warehouses: store.warehouses, movements: store.stockMovements.slice(0, 30) });
});

router.post('/warehouses', authRequired, requireRoles('warehouse_manager', 'logistics_manager', 'admin'), (req, res) => {
  const { name, nodeId = 'GHY', capacityUnits = 15000, manager = req.user.name, zone = 'Zone A — General & Cold' } = req.body || {};
  if (!name) return res.status(400).json({ message: 'Warehouse name is required' });
  const store = loadStore();
  const node = store.nodes.find((n) => n.id === nodeId) || store.nodes[0];
  const wh = {
    id: nextId('WH', store.warehouses),
    name: name.trim(),
    nodeId: node.id,
    state: node.state,
    capacityUnits: Number(capacityUnits) || 15000,
    manager: manager.trim(),
    zone,
    items: [
      { sku: `REL-${Date.now().toString().slice(-3)}`, name: 'Emergency Ration Starter', category: 'emergency', quantity: 250, reorderLevel: 150, unit: 'kits', perishable: false },
    ],
  };
  store.warehouses.push(wh);
  logAudit(store, req.user.name, 'REGISTER_WAREHOUSE', `Registered ${wh.name} (${wh.state}, cap ${wh.capacityUnits})`);
  saveStore(store);
  res.status(201).json({ warehouse: wh });
});

// ---------- Analyst: What-If Hub Simulator & AI Suitability (Role 9) ----------
router.get('/analyst/hub-suitability', (_req, res) => {
  const store = loadStore();
  const access = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  const ranked = access
    .map((a) => {
      const distFactor = Math.min(100, Math.round(((a.nearestWarehouse?.distanceKm || 0) / 180) * 100));
      const gapFactor = 100 - a.overallScore;
      const popFactor = Math.min(100, Math.round((a.population / 220000) * 100));
      const roadFactor = a.breakdown.connectivity;
      const suitabilityScore = Math.round(distFactor * 0.34 + gapFactor * 0.30 + popFactor * 0.20 + roadFactor * 0.16);
      return {
        nodeId: a.nodeId,
        name: a.name,
        state: a.state,
        population: a.population,
        currentScore: a.overallScore,
        nearestDepotKm: a.nearestWarehouse?.distanceKm || 0,
        suitabilityScore,
        recommendation: suitabilityScore >= 60 ? 'Prime Hub Candidate' : suitabilityScore >= 45 ? 'Secondary Micro-Depot' : 'Adequately Served',
        factors: { distanceGap: distFactor, accessGap: gapFactor, demandPop: popFactor, connectivity: roadFactor },
      };
    })
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore);
  res.json({ ranked });
});

router.get('/analyst/what-if', (req, res) => {
  const store = loadStore();
  const nodeId = req.query.nodeId || 'TAW';
  const target = store.nodes.find((n) => n.id === nodeId) || store.nodes[0];
  const beforeScores = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  const beforeNode = beforeScores.find((a) => a.nodeId === target.id);
  const currentDistKm = beforeNode?.nearestWarehouse?.distanceKm || 120;
  const projectedDistKm = Math.max(8, Math.round(currentDistKm * 0.12));
  const travelHoursSaved = Math.round(((currentDistKm - projectedDistKm) / 28) * 10) / 10;
  const gainPts = Math.min(24, Math.max(8, Math.round(currentDistKm / 9)));
  const afterScore = Math.min(96, (beforeNode?.overallScore || 45) + gainPts);
  const regionalBefore = Math.round(beforeScores.reduce((s, a) => s + a.overallScore, 0) / beforeScores.length);
  const regionalAfter = Math.min(98, regionalBefore + Math.max(1, Math.round(gainPts / 6)));

  const impactedNeighbors = store.edges
    .filter((e) => e.from === target.id || e.to === target.id)
    .map((e) => {
      const otherId = e.from === target.id ? e.to : e.from;
      const other = beforeScores.find((a) => a.nodeId === otherId);
      return other ? { name: other.name, state: other.state, before: other.overallScore, after: Math.min(95, other.overallScore + Math.round(gainPts * 0.55)) } : null;
    })
    .filter(Boolean);

  res.json({
    target: { id: target.id, name: target.name, state: target.state, population: target.population },
    before: { nodeScore: beforeNode?.overallScore || 0, nearestDepotKm: currentDistKm, regionalAvg: regionalBefore },
    after: { nodeScore: afterScore, nearestDepotKm: projectedDistKm, regionalAvg: regionalAfter },
    delta: { scoreGain: gainPts, travelHoursSaved, populationServed: target.population + impactedNeighbors.length * 18000 },
    impactedNeighbors,
  });
});

router.post('/warehouses/:id/stock', authRequired, requireRoles('warehouse_manager', 'logistics_manager', 'emergency_team'), (req, res) => {
  const store = loadStore();
  const wh = store.warehouses.find((w) => w.id === req.params.id);
  if (!wh) return res.status(404).json({ message: 'Warehouse not found' });

  const { sku, name, category = 'food', type = 'incoming', quantity, reorderLevel = 200, unit = 'units', note = '' } = req.body || {};
  const qty = Number(quantity);
  if (!sku || !Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ message: 'Valid SKU and positive quantity required' });
  }

  let item = wh.items.find((i) => i.sku.toLowerCase() === sku.trim().toLowerCase());
  if (!item) {
    if (type === 'outgoing') return res.status(404).json({ message: 'SKU not found for outgoing dispatch' });
    item = { sku: sku.trim().toUpperCase(), name: name || sku, category, quantity: 0, reorderLevel: Number(reorderLevel) || 200, unit };
    wh.items.push(item);
  }

  if (type === 'outgoing') {
    if (item.quantity < qty) return res.status(400).json({ message: `Insufficient stock (${item.quantity} available)` });
    item.quantity -= qty;
  } else {
    item.quantity += qty;
  }

  const movement = {
    id: nextId('MOV', store.stockMovements),
    warehouseId: wh.id,
    type,
    sku: item.sku,
    quantity: qty,
    note: note || `${type === 'incoming' ? 'Received' : 'Dispatched'} via dashboard`,
    by: req.user.name,
    timestamp: new Date().toISOString(),
  };
  store.stockMovements.unshift(movement);
  logAudit(store, req.user.name, 'STOCK_MOVEMENT', `${wh.name}: ${type} ${qty} ${item.sku}`);
  saveStore(store);
  res.json({ warehouse: wh, movement });
});

// ---------- Emergency Response (UC-43..48) ----------
router.get('/emergencies', (_req, res) => {
  const store = loadStore();
  res.json({ emergencies: store.emergencies });
});

router.post('/emergencies', authRequired, requireRoles('emergency_team', 'gov_authority', 'admin'), (req, res) => {
  const { title, state, nodeId, edgeId, severity = 'critical', affectedPopulation = 5000, prioritySupplies = ['Medicines', 'Dry Rations'], notes = '' } = req.body || {};
  if (!title || !nodeId) return res.status(400).json({ message: 'Title and affected location are required.' });
  const store = loadStore();
  const safeOpt = optimizeRoute(store.nodes, store.edges, 'GHY', nodeId, { mode: 'safest' });

  const emg = {
    id: nextId('EMG', store.emergencies),
    title: title.trim(),
    state: state || store.nodes.find((n) => n.id === nodeId)?.state || 'Assam',
    nodeId,
    edgeId: edgeId || null,
    severity,
    status: 'active',
    affectedPopulation: Number(affectedPopulation) || 0,
    prioritySupplies: Array.isArray(prioritySupplies) ? prioritySupplies : String(prioritySupplies).split(',').map((s) => s.trim()).filter(Boolean),
    safeCorridor: safeOpt.primary ? safeOpt.primary.path : [],
    assignedTeam: req.user.name,
    updatedAt: new Date().toISOString(),
    notes,
  };
  store.emergencies.unshift(emg);
  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: 'danger',
    title: `EMERGENCY ALERT: ${emg.title}`,
    message: `Priority supplies: ${emg.prioritySupplies.join(', ')}. Status: active.`,
    targetRoles: ['all'],
    read: false,
    timestamp: new Date().toISOString(),
  });
  logAudit(store, req.user.name, 'CREATE_EMERGENCY', `Declared ${emg.id}: ${emg.title}`);
  saveStore(store);
  res.status(201).json({ emergency: emg });
});

router.patch('/emergencies/:id', authRequired, requireRoles('emergency_team', 'gov_authority', 'admin'), (req, res) => {
  const store = loadStore();
  const emg = store.emergencies.find((e) => e.id === req.params.id);
  if (!emg) return res.status(404).json({ message: 'Emergency not found' });
  const { status, notes, assignedTeam } = req.body || {};
  if (status) emg.status = status;
  if (notes !== undefined) emg.notes = notes;
  if (assignedTeam) emg.assignedTeam = assignedTeam;
  emg.updatedAt = new Date().toISOString();
  logAudit(store, req.user.name, 'UPDATE_EMERGENCY', `Updated ${emg.id} to ${emg.status}`);
  saveStore(store);
  res.json({ emergency: emg });
});

// ---------- Accessibility Intelligence (UC-49..53, UC-59) ----------
router.get('/accessibility', (req, res) => {
  const store = loadStore();
  const stateFilter = req.query.state;
  let scores = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  if (stateFilter && stateFilter !== 'All') {
    scores = scores.filter((s) => s.state === stateFilter);
  }
  const avg = scores.length ? Math.round(scores.reduce((s, x) => s + x.overallScore, 0) / scores.length) : 0;
  res.json({
    summary: {
      totalLocations: scores.length,
      avgScore: avg,
      criticallyIsolated: scores.filter((s) => s.overallScore < 40).length,
      underserved: scores.filter((s) => s.overallScore >= 40 && s.overallScore < 55).length,
      moderate: scores.filter((s) => s.overallScore >= 55 && s.overallScore < 75).length,
      wellConnected: scores.filter((s) => s.overallScore >= 75).length,
    },
    locations: scores,
    facilities: store.facilities,
  });
});

// ---------- Edge status manual toggle (Gov/Admin/Emergency) ----------
router.patch('/gis/edges/:id', authRequired, requireRoles('gov_authority', 'emergency_team', 'admin'), (req, res) => {
  const store = loadStore();
  const edge = store.edges.find((e) => e.id === req.params.id);
  if (!edge) return res.status(404).json({ message: 'Road corridor not found' });
  const { status, rainfallMm } = req.body || {};
  if (status) edge.status = status;
  if (rainfallMm !== undefined) edge.rainfallMm = Number(rainfallMm);
  logAudit(store, req.user.name, 'UPDATE_ROAD', `Updated ${edge.highway} (${edge.id}) status=${edge.status}`);
  saveStore(store);
  res.json({ edge: { ...edge, risk: predictSegmentRisk(edge) } });
});

// ---------- Admin & System Management (UC-02..06) ----------
router.get('/admin/users', authRequired, requireRoles('admin', 'gov_authority'), (_req, res) => {
  const store = loadStore();
  res.json({ users: store.users.map(sanitizeUser), roleMeta: store.meta.roleMeta });
});

router.post('/admin/users', authRequired, requireRoles('admin'), (req, res) => {
  const { name, email, password = 'ner123', role = 'citizen', state = 'Assam', phone = '' } = req.body || {};
  if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });
  const store = loadStore();
  if (store.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ message: 'Email already exists' });
  }
  const user = {
    id: nextId('USR', store.users),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 8),
    role,
    state,
    phone,
    active: true,
    lastLogin: null,
  };
  store.users.push(user);
  logAudit(store, req.user.name, 'ADD_USER', `Created ${user.email} with role ${role}`);
  saveStore(store);
  res.status(201).json({ user: sanitizeUser(user) });
});

router.patch('/admin/users/:id', authRequired, requireRoles('admin'), (req, res) => {
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const { role, active, state, name } = req.body || {};
  if (role) user.role = role;
  if (active !== undefined) user.active = Boolean(active);
  if (state) user.state = state;
  if (name) user.name = name;
  logAudit(store, req.user.name, 'UPDATE_USER', `Updated ${user.email} role=${user.role} active=${user.active}`);
  saveStore(store);
  res.json({ user: sanitizeUser(user) });
});

router.get('/admin/audit', authRequired, requireRoles('admin', 'gov_authority'), (_req, res) => {
  const store = loadStore();
  res.json({
    auditLogs: store.auditLogs,
    system: {
      uptimeSec: Math.round(process.uptime()),
      nodeVersion: process.version,
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      nodesCount: store.nodes.length,
      edgesCount: store.edges.length,
      shipmentsCount: store.shipments.length,
      usersCount: store.users.length,
    },
  });
});

router.post('/admin/notifications/read-all', authRequired, (_req, res) => {
  const store = loadStore();
  store.notifications.forEach((n) => { n.read = true; });
  saveStore(store);
  res.json({ ok: true });
});

router.post('/admin/reset-demo', authRequired, requireRoles('admin'), (_req, res) => {
  resetStore();
  res.json({ ok: true, message: 'Demo database reset to default NER seed state.' });
});

// ---------- Super Admin Dashboard (Role 1 — STRICT ADMIN ONLY) ----------
router.get('/admin/dashboard', authRequired, requireRoles('admin'), (_req, res) => {
  const store = loadStore();
  const risks = store.edges.map((e) => predictSegmentRisk(e, 1));
  const access = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  const clearRoads = store.edges.filter((e) => e.status === 'clear').length;
  const blockedRoads = store.edges.filter((e) => e.status === 'blocked').length;
  const orgs = store.organizations || [];

  res.json({
    widgets: {
      totalUsers: store.users.length,
      activeStates: STATES.length,
      totalDistricts: store.nodes.length,
      totalCompanies: orgs.length,
      approvedCompanies: orgs.filter((o) => o.status === 'approved').length,
      totalVehicles: store.vehicles.length,
      totalWarehouses: store.warehouses.length,
      activeShipments: store.shipments.filter((s) => s.status === 'in_transit' || s.status === 'delayed').length,
      routeAccessPct: Math.round((clearRoads / store.edges.length) * 100),
      clearRoads,
      blockedRoads,
      totalRoads: store.edges.length,
      aiHighRiskCount: risks.filter((r) => r.level === 'high' || r.level === 'blocked').length,
      aiAvgRisk: Math.round(risks.reduce((s, r) => s + r.compositeRisk, 0) / risks.length),
      pendingApprovals: orgs.filter((o) => o.status === 'pending').length,
      avgAccessScore: Math.round(access.reduce((s, a) => s + a.overallScore, 0) / access.length),
      apiHealth: 'healthy',
      uptimeSec: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      nodeVersion: process.version,
    },
    database: getDbStatus(),
    subscriptions: store.advisorySubscriptions || [],
    contactMessages: store.contactMessages || [],
    careerApplications: store.careerApplications || [],
    users: store.users.map(sanitizeUser),
    roleMeta: store.meta.roleMeta,
    organizations: orgs,
    failedLogins: store.failedLogins || [],
    platformSettings: store.platformSettings || { aiRiskThreshold: 70, anomalyDeviationKm: 4.5, autoRerouteEnabled: true, modules: {} },
    auditLogs: store.auditLogs.slice(0, 30),
  });
});

// ---------- Public Road Advisory Subscriptions (Persisted in MongoDB Atlas) ----------
router.post('/subscriptions', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }
  const store = loadStore();
  if (!Array.isArray(store.advisorySubscriptions)) store.advisorySubscriptions = [];
  const existing = store.advisorySubscriptions.find((s) => s.email === email);
  if (existing) {
    return res.json({ subscription: existing, message: 'Already subscribed to road advisories.' });
  }
  const entry = {
    id: nextId('SUB', store.advisorySubscriptions),
    email,
    createdAt: new Date().toISOString(),
    source: 'website-footer',
  };
  store.advisorySubscriptions.unshift(entry);
  logAudit(store, 'Public Portal', 'ADVISORY_SUBSCRIBE', `New subscriber: ${email}`);
  saveStore(store);
  return res.status(201).json({ subscription: entry, message: 'Subscribed to regional road advisories.' });
});

router.get('/admin/subscriptions', authRequired, requireRoles('admin'), (_req, res) => {
  const store = loadStore();
  res.json({ subscriptions: store.advisorySubscriptions || [] });
});

router.patch('/admin/organizations/:id', authRequired, requireRoles('admin', 'gov_authority'), (req, res) => {
  const store = loadStore();
  const org = (store.organizations || []).find((o) => o.id === req.params.id);
  if (!org) return res.status(404).json({ message: 'Organization not found' });
  const { status } = req.body || {};
  if (status) org.status = status;
  logAudit(store, req.user.name, 'ORG_APPROVAL', `Set ${org.name} status=${org.status}`);
  saveStore(store);
  res.json({ organization: org });
});

router.patch('/admin/settings', authRequired, requireRoles('admin'), (req, res) => {
  const store = loadStore();
  store.platformSettings = {
    ...(store.platformSettings || {}),
    ...(req.body || {}),
    modules: {
      ...(store.platformSettings?.modules || {}),
      ...(req.body?.modules || {}),
    },
  };
  logAudit(store, req.user.name, 'UPDATE_SETTINGS', `Updated AI threshold=${store.platformSettings.aiRiskThreshold}`);
  saveStore(store);
  res.json({ platformSettings: store.platformSettings });
});

router.delete('/admin/users/:id', authRequired, requireRoles('admin'), (req, res) => {
  const store = loadStore();
  const idx = store.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'User not found' });
  if (store.users[idx].id === req.user.id) return res.status(400).json({ message: 'Cannot delete your own admin account' });
  const [removed] = store.users.splice(idx, 1);
  logAudit(store, req.user.name, 'DELETE_USER', `Deleted user ${removed.email}`);
  saveStore(store);
  res.json({ ok: true });
});

router.post('/admin/announce', authRequired, requireRoles('admin', 'gov_authority'), (req, res) => {
  const { title, message, type = 'info' } = req.body || {};
  if (!title || !message) return res.status(400).json({ message: 'Title and message are required' });
  const store = loadStore();
  const ntf = {
    id: nextId('NTF', store.notifications),
    type,
    title: title.trim(),
    message: message.trim(),
    targetRoles: ['all'],
    read: false,
    timestamp: new Date().toISOString(),
  };
  store.notifications.unshift(ntf);
  logAudit(store, req.user.name, 'ANNOUNCEMENT', `Broadcast: ${ntf.title}`);
  saveStore(store);
  res.status(201).json({ notification: ntf });
});

router.get('/admin/export/:type', (req, res) => {
  const store = loadStore();
  const type = req.params.type;
  if (type !== 'geojson' && type !== 'states-csv') {
    return authRequired(req, res, () => requireRoles('admin')(req, res, () => {
      const header = 'ID,Name,Email,Role,State,Active\n';
      const rows = store.users.map((u) => `"${u.id}","${u.name}","${u.email}","${u.role}","${u.state}",${u.active}`).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="ner-users.csv"');
      return res.send(header + rows);
    }));
  }
  if (type === 'geojson') {
    const features = store.nodes.map((n) => ({
      type: 'Feature',
      properties: { id: n.id, name: n.name, state: n.state, population: n.population, terrain: n.terrain, elevation: n.elevation },
      geometry: { type: 'Point', coordinates: [n.lng, n.lat] },
    }));
    res.setHeader('Content-Type', 'application/geo+json');
    res.setHeader('Content-Disposition', 'attachment; filename="ner-network.geojson"');
    return res.send(JSON.stringify({ type: 'FeatureCollection', features }, null, 2));
  }
  if (type === 'states-csv') {
    const access = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
    const header = 'State,Hubs,AvgAccessibility,Shipments,Warehouses,Projects\n';
    const rows = STATES.map((st) => {
      const stNodes = access.filter((a) => a.state === st);
      const ids = new Set(stNodes.map((n) => n.nodeId));
      const avg = stNodes.length ? Math.round(stNodes.reduce((s, n) => s + n.overallScore, 0) / stNodes.length) : 0;
      const shps = store.shipments.filter((s) => ids.has(s.destination)).length;
      const whs = store.warehouses.filter((w) => w.state === st).length;
      const prj = (store.projects || []).filter((p) => p.state === st).length;
      return `"${st}",${stNodes.length},${avg},${shps},${whs},${prj}`;
    }).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="ner-state-comparison.csv"');
    return res.send(header + rows);
  }
  return res.status(404).json({ message: 'Unknown export type' });
});

// ---------- Central / State / District Government Portals (Roles 2, 3, 4) ----------
router.get('/gov/central', optionalAuth, (_req, res) => {
  const store = loadStore();
  const access = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  const risks = store.edges.map((e) => predictSegmentRisk(e, 1));
  const nodeName = (id) => store.nodes.find((n) => n.id === id)?.name || id;

  const stateComparison = STATES.map((st) => {
    const stNodes = access.filter((a) => a.state === st);
    const ids = new Set(stNodes.map((n) => n.nodeId));
    const stEdges = store.edges.filter((e) => ids.has(e.from) || ids.has(e.to));
    const stRisks = risks.filter((r) => stEdges.some((e) => e.id === r.edgeId));
    const stProjects = (store.projects || []).filter((p) => p.state === st);
    return {
      state: st,
      districts: stNodes.length,
      connectivityIndex: stNodes.length ? Math.round(stNodes.reduce((s, n) => s + n.overallScore, 0) / stNodes.length) : 0,
      avgRisk: stRisks.length ? Math.round(stRisks.reduce((s, r) => s + r.compositeRisk, 0) / stRisks.length) : 0,
      blockedRoads: stEdges.filter((e) => e.status === 'blocked').length,
      warehouses: store.warehouses.filter((w) => w.state === st).length,
      freightVolume: store.shipments.filter((s) => ids.has(s.destination)).length * 2400 + stNodes.length * 800,
      projectProgress: stProjects.length ? Math.round(stProjects.reduce((s, p) => s + p.progressPct, 0) / stProjects.length) : 0,
      population: stNodes.reduce((s, n) => s + n.population, 0),
    };
  });

  const bottlenecks = store.edges
    .map((e) => ({ ...e, risk: predictSegmentRisk(e, 1), fromName: nodeName(e.from), toName: nodeName(e.to) }))
    .filter((e) => e.status === 'blocked' || e.risk.compositeRisk >= 68)
    .sort((a, b) => b.risk.compositeRisk - a.risk.compositeRisk);

  const hubRecommendations = access
    .filter((a) => a.overallScore < 58 && a.nearestWarehouse?.distanceKm > 80)
    .slice(0, 5)
    .map((a) => ({
      nodeId: a.nodeId,
      name: a.name,
      state: a.state,
      score: a.overallScore,
      nearestHubKm: a.nearestWarehouse?.distanceKm || 0,
      priority: a.overallScore < 40 ? 'Critical' : 'High',
      recommendation: `Establish micro-warehouse / cold-chain depot near ${a.name} (${a.state})`,
    }));

  res.json({
    stateComparison,
    underservedDistricts: access.filter((a) => a.overallScore < 55),
    bottlenecks,
    hubRecommendations,
    projects: store.projects || [],
    demandForecast: forecastDemand('All', store.edges.filter((e) => e.status === 'blocked').length),
    disasterPreparedness: {
      activeAlerts: store.emergencies.length,
      sheltersMapped: store.facilities.filter((f) => f.type === 'shelter').length,
      readinessPct: 78,
    },
  });
});

router.get('/gov/state', optionalAuth, (req, res) => {
  const store = loadStore();
  const state = req.query.state || 'Assam';
  const access = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses).filter((a) => a.state === state);
  const ids = new Set(access.map((a) => a.nodeId));
  const nodeName = (id) => store.nodes.find((n) => n.id === id)?.name || id;
  const routes = store.edges
    .filter((e) => ids.has(e.from) || ids.has(e.to))
    .map((e) => ({ ...e, fromName: nodeName(e.from), toName: nodeName(e.to), risk: predictSegmentRisk(e, 1) }));

  res.json({
    state,
    states: STATES,
    summary: {
      totalDistricts: access.length,
      connectivityScore: access.length ? Math.round(access.reduce((s, a) => s + a.overallScore, 0) / access.length) : 0,
      activeRoutes: routes.filter((r) => r.status !== 'blocked').length,
      blockedRoutes: routes.filter((r) => r.status === 'blocked').length,
      warehouses: store.warehouses.filter((w) => w.state === state).length,
      vehiclesAvailable: store.vehicles.filter((v) => v.status === 'available').length,
      remoteVillages: access.filter((a) => a.isRemote).length,
      ongoingProjects: (store.projects || []).filter((p) => p.state === state).length,
    },
    districts: access,
    routes,
    projects: (store.projects || []).filter((p) => p.state === state),
    advisories: (store.advisories || []).filter((a) => a.state === state || req.query.allAdvisories === 'true'),
    allAdvisories: store.advisories || [],
  });
});

router.post('/gov/advisories', authRequired, requireRoles('gov_authority', 'admin', 'emergency_team'), (req, res) => {
  const { state = 'Assam', title, severity = 'high', message } = req.body || {};
  if (!title || !message) return res.status(400).json({ message: 'Title and message are required' });
  const store = loadStore();
  if (!store.advisories) store.advisories = [];
  const adv = {
    id: nextId('ADV', store.advisories),
    state,
    title: title.trim(),
    severity,
    message: message.trim(),
    publishedBy: req.user.name,
    timestamp: new Date().toISOString(),
  };
  store.advisories.unshift(adv);
  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: severity === 'critical' ? 'danger' : 'warning',
    title: `${state} Advisory: ${adv.title}`,
    message: adv.message.slice(0, 120),
    targetRoles: ['all'],
    read: false,
    timestamp: new Date().toISOString(),
  });
  logAudit(store, req.user.name, 'PUBLISH_ADVISORY', `Published ${state} advisory: ${adv.title}`);
  saveStore(store);
  res.status(201).json({ advisory: adv });
});

router.get('/gov/district', optionalAuth, (req, res) => {
  const store = loadStore();
  const nodeId = req.query.nodeId || 'HAF';
  const accessAll = computeAccessibilityScores(store.nodes, store.edges, store.facilities, store.warehouses);
  const district = accessAll.find((a) => a.nodeId === nodeId) || accessAll[0];
  const nodeName = (id) => store.nodes.find((n) => n.id === id)?.name || id;
  const localRoads = store.edges
    .filter((e) => e.from === district.nodeId || e.to === district.nodeId)
    .map((e) => ({ ...e, fromName: nodeName(e.from), toName: nodeName(e.to), risk: predictSegmentRisk(e, 1) }));
  const localReports = store.roadReports.filter((r) => localRoads.some((lr) => lr.id === r.edgeId) || r.state === district.state);
  const nearbyWh = store.warehouses.find((w) => w.id === district.nearestWarehouse?.id) || store.warehouses[0];

  res.json({
    district,
    allDistricts: store.nodes.map((n) => ({ id: n.id, name: n.name, state: n.state })),
    localRoads,
    localReports,
    nearbyWarehouse: nearbyWh,
    localShipments: store.shipments.filter((s) => s.destination === district.nodeId || s.origin === district.nodeId),
  });
});

// ---------- Citizen / Customer Dashboard (CUS-01 to CUS-17) ----------
function computeShipmentCharge(distanceKm = 180, weightKg = 50, accessibilitySupport = false) {
  const distFee = Math.round(Math.max(40, distanceKm) * 4.5);
  const weightFee = Math.round(Math.max(1, weightKg) * 2.2);
  const accessFee = accessibilitySupport ? 0 : 0; // Priority accessibility support offered free of charge
  return 120 + distFee + weightFee + accessFee;
}

router.get('/citizen/summary', optionalAuth, (req, res) => {
  const store = loadStore();
  if (!Array.isArray(store.citizenComplaints)) store.citizenComplaints = [];
  if (!Array.isArray(store.citizenFeedback)) store.citizenFeedback = [];

  const nodeName = (id) => store.nodes.find((n) => n.id === id)?.name || id;
  const allShipments = store.shipments
    .filter((s) => s && s.id)
    .map((s) => {
      const distKm = s.distanceKm || (s.routePath?.length ? s.routePath.length * 145 : 220);
      const amount = s.paymentAmount || computeShipmentCharge(distKm, s.weightKg || 50, Boolean(s.accessibilitySupport));
      const paymentStatus = s.paymentStatus || (s.status === 'delivered' ? 'paid' : 'pending');
      return {
        ...s,
        originName: nodeName(s.origin),
        destinationName: nodeName(s.destination),
        routePathNames: (s.routePath || []).map(nodeName),
        driverName: store.users.find((u) => u.id === s.driverId)?.name || 'Assigned soon',
        vehicle: store.vehicles.find((v) => v.id === s.vehicleId) || null,
        paymentAmount: amount,
        paymentStatus,
      };
    });

  const notifications = (store.notifications || [])
    .filter((n) => !n.targetRoles || n.targetRoles.includes('all') || n.targetRoles.includes('citizen'))
    .slice(0, 12);

  res.json({
    shipments: allShipments,
    complaints: store.citizenComplaints.slice(0, 30),
    feedback: store.citizenFeedback.slice(0, 30),
    notifications,
    emergenciesCount: (store.emergencies || []).filter((e) => e.status !== 'resolved').length,
  });
});

router.post('/citizen/delivery-request', optionalAuth, (req, res) => {
  const {
    title,
    origin,
    destination,
    deliveryAddress = '',
    pickupCoords = null,
    weightKg = 10,
    category = 'parcel',
    customerName = '',
    phone = '',
    accessibilitySupport = false,
    accessibilityNotes = '',
    paymentMethod = 'upi',
  } = req.body || {};

  if (!title || !origin || !destination || origin === destination) {
    return res.status(400).json({ message: 'Parcel description, pickup hub, and a distinct destination hub are required.' });
  }

  const store = loadStore();
  const opt = optimizeRoute(store.nodes, store.edges, origin, destination, { mode: 'safest' });
  const routePath = opt.primary ? opt.primary.path : [origin, destination];
  const distanceKm = opt.primary ? opt.primary.totalDistanceKm : 240;
  const etaMinutes = opt.etaPrediction ? opt.etaPrediction.predictedMinutes : 360;
  const amount = computeShipmentCharge(distanceKm, Number(weightKg) || 10, Boolean(accessibilitySupport));
  const now = new Date().toISOString();

  const shipment = {
    id: nextId('SHP', store.shipments),
    title: String(title).trim().slice(0, 90),
    category,
    priority: accessibilitySupport ? 'high' : 'normal',
    origin,
    destination,
    deliveryAddress: String(deliveryAddress || '').trim().slice(0, 180),
    pickupCoords: pickupCoords && typeof pickupCoords.lat === 'number' ? pickupCoords : null,
    weightKg: Math.max(1, Number(weightKg) || 10),
    distanceKm,
    status: 'pending',
    vehicleId: null,
    driverId: null,
    routeMode: 'safest',
    routePath,
    eta: new Date(Date.now() + etaMinutes * 60000).toISOString(),
    createdAt: now,
    customerName: String(req.user?.name || customerName || 'Citizen User').trim(),
    customerPhone: String(req.user?.phone || phone || '').trim(),
    accessibilitySupport: Boolean(accessibilitySupport),
    accessibilityNotes: String(accessibilityNotes || '').trim().slice(0, 180),
    paymentAmount: amount,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
    trackingCode: `NER-CUS-${Math.floor(200 + Math.random() * 799)}`,
    progressPct: 5,
  };

  store.shipments.unshift(shipment);
  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: 'info',
    title: `Pickup booked: ${shipment.id}`,
    message: `${shipment.title} scheduled (${shipment.origin} → ${shipment.destination})${accessibilitySupport ? ' with accessibility support.' : '.'}`,
    targetRoles: ['all', 'citizen', 'logistics_manager'],
    read: false,
    timestamp: now,
  });
  logAudit(store, shipment.customerName, 'DELIVERY_REQUEST', `Booked ${shipment.id} (${shipment.origin}→${shipment.destination}, ₹${amount})`);
  saveStore(store);
  res.status(201).json({ shipment });
});

router.post('/citizen/payments/:id/pay', optionalAuth, (req, res) => {
  const store = loadStore();
  const target = store.shipments.find((s) => s.id === req.params.id || s.trackingCode === req.params.id);
  if (!target) return res.status(404).json({ message: 'Shipment not found.' });
  target.paymentStatus = 'paid';
  target.paymentRef = `TXN-${Date.now().toString().slice(-6)}`;
  target.paidAt = new Date().toISOString();
  target.paymentMethod = req.body?.method || target.paymentMethod || 'upi';
  logAudit(store, req.user?.name || target.customerName || 'Citizen', 'PAYMENT_PAID', `Payment marked paid for ${target.id} (${target.paymentRef})`);
  saveStore(store);
  res.json({ shipment: target });
});

router.post('/citizen/complaints', optionalAuth, (req, res) => {
  const { shipmentId = '', category = 'delayed', description = '', contact = '' } = req.body || {};
  if (!description || String(description).trim().length < 5) {
    return res.status(400).json({ message: 'Please describe the issue (at least 5 characters).' });
  }
  const store = loadStore();
  if (!Array.isArray(store.citizenComplaints)) store.citizenComplaints = [];
  const complaint = {
    id: nextId('CMP', store.citizenComplaints),
    shipmentId: String(shipmentId || 'General').trim(),
    category,
    description: String(description).trim().slice(0, 300),
    contact: String(contact || req.user?.email || '').trim(),
    reportedBy: req.user?.name || 'Citizen User',
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  store.citizenComplaints.unshift(complaint);
  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: 'warning',
    title: `Complaint logged: ${complaint.id}`,
    message: `${complaint.category} issue on ${complaint.shipmentId} — ${complaint.description.slice(0, 80)}`,
    targetRoles: ['all', 'citizen', 'logistics_manager'],
    read: false,
    timestamp: complaint.createdAt,
  });
  logAudit(store, complaint.reportedBy, 'COMPLAINT', `Registered ${complaint.id} (${complaint.category}) for ${complaint.shipmentId}`);
  saveStore(store);
  res.status(201).json({ complaint });
});

router.post('/citizen/feedback', optionalAuth, (req, res) => {
  const { shipmentId = '', rating = 5, driverName = '', comment = '' } = req.body || {};
  const stars = Math.min(5, Math.max(1, Number(rating) || 5));
  const store = loadStore();
  if (!Array.isArray(store.citizenFeedback)) store.citizenFeedback = [];
  const entry = {
    id: nextId('FDB', store.citizenFeedback),
    shipmentId: String(shipmentId || 'General').trim(),
    driverName: String(driverName || 'Assigned Driver').trim(),
    rating: stars,
    comment: String(comment || '').trim().slice(0, 260),
    submittedBy: req.user?.name || 'Citizen User',
    createdAt: new Date().toISOString(),
  };
  store.citizenFeedback.unshift(entry);
  logAudit(store, entry.submittedBy, 'FEEDBACK', `Rated ${entry.driverName} ${stars}/5 on ${entry.shipmentId}`);
  saveStore(store);
  res.status(201).json({ feedback: entry });
});

router.post('/citizen/emergency', optionalAuth, (req, res) => {
  const { title = '', state = 'Assam', type = 'road_blockage', location = '', details = '' } = req.body || {};
  if (!title.trim() && !details.trim()) {
    return res.status(400).json({ message: 'Please provide an emergency title or location details.' });
  }
  const store = loadStore();
  const now = new Date().toISOString();
  const emergency = {
    id: nextId('EMG', store.emergencies || []),
    title: String(title.trim() || `${type.replace('_', ' ')} near ${location || state}`).slice(0, 90),
    state,
    severity: 'high',
    status: 'active',
    affectedPopulation: 0,
    prioritySupplies: ['Rescue Assessment', 'Road Clearance'],
    location: String(location || state).trim(),
    notes: String(details || 'Reported via Citizen / Customer Portal').trim().slice(0, 260),
    reportedBy: req.user?.name || 'Citizen User',
    createdAt: now,
  };
  store.emergencies.unshift(emergency);
  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: 'danger',
    title: `Emergency Report: ${emergency.title}`,
    message: `${state} — ${emergency.notes.slice(0, 100)}`,
    targetRoles: ['all', 'emergency_team', 'gov_authority'],
    read: false,
    timestamp: now,
  });
  logAudit(store, emergency.reportedBy, 'EMERGENCY_REPORT', `Citizen reported ${emergency.id}: ${emergency.title}`);
  saveStore(store);
  res.status(201).json({ emergency });
});

router.patch('/citizen/profile', authRequired, (req, res) => {
  const { name, phone, address, state, preferredLanguage } = req.body || {};
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  if (typeof name === 'string' && name.trim()) user.name = name.trim().slice(0, 80);
  if (typeof phone === 'string') user.phone = phone.trim().slice(0, 24);
  if (typeof address === 'string') user.address = address.trim().slice(0, 180);
  if (typeof state === 'string' && state.trim()) user.state = state.trim().slice(0, 60);
  if (typeof preferredLanguage === 'string' && preferredLanguage.trim()) user.preferredLanguage = preferredLanguage.trim().slice(0, 24);
  logAudit(store, user.name, 'PROFILE_UPDATE', `Updated profile & language (${user.preferredLanguage || 'English'})`);
  saveStore(store);
  res.json({ user: sanitizeUser(user) });
});

// ---------- Public Contact & Career Endpoints (MongoDB Atlas Persisted) ----------
router.post('/contact', (req, res) => {
  const { name = '', email = '', phone = '', state = 'Assam', topic = 'General Support', message = '' } = req.body || {};
  const cleanName = String(name).trim();
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanMsg = String(message).trim();
  if (cleanName.length < 2) {
    return res.status(400).json({ message: 'Please enter your full name.' });
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }
  if (cleanMsg.length < 10) {
    return res.status(400).json({ message: 'Please enter a message (at least 10 characters).' });
  }
  const store = loadStore();
  if (!Array.isArray(store.contactMessages)) store.contactMessages = [];
  const entry = {
    id: nextId('MSG', store.contactMessages),
    name: cleanName.slice(0, 80),
    email: cleanEmail.slice(0, 120),
    phone: String(phone || '').trim().slice(0, 24),
    state: String(state || 'Assam').trim().slice(0, 60),
    topic: String(topic || 'General Support').trim().slice(0, 60),
    message: cleanMsg.slice(0, 1200),
    status: 'received',
    createdAt: new Date().toISOString(),
  };
  store.contactMessages.unshift(entry);
  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: 'info',
    title: `Contact Desk: ${entry.topic} (${entry.state})`,
    message: `${entry.name} (${entry.email}) — ${entry.message.slice(0, 100)}`,
    targetRoles: ['admin', 'gov_authority'],
    read: false,
    timestamp: entry.createdAt,
  });
  logAudit(store, entry.name, 'CONTACT_INQUIRY', `Submitted ${entry.id}: ${entry.topic} (${entry.state})`);
  saveStore(store);
  return res.status(201).json({
    inquiry: entry,
    message: 'Your message has been received by the Regional Operations Desk.',
  });
});

router.get('/admin/contact-messages', authRequired, requireRoles('admin', 'gov_authority'), (_req, res) => {
  const store = loadStore();
  res.json({ messages: store.contactMessages || [] });
});

router.patch('/admin/contact-messages/:id', authRequired, requireRoles('admin', 'gov_authority'), (req, res) => {
  const allowed = ['received', 'in_review', 'resolved'];
  const status = String(req.body?.status || '').trim();
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Invalid status. Use received, in_review, or resolved.' });
  }
  const store = loadStore();
  const msg = (store.contactMessages || []).find((m) => m.id === req.params.id);
  if (!msg) return res.status(404).json({ message: 'Contact message not found.' });
  msg.status = status;
  msg.updatedAt = new Date().toISOString();
  logAudit(store, req.user.name, 'UPDATE_CONTACT_MSG', `Marked ${msg.id} as ${status}`);
  saveStore(store);
  res.json({ inquiry: msg });
});

router.post('/careers/apply', (req, res) => {
  const {
    roleId = '',
    roleTitle = '',
    name = '',
    email = '',
    phone = '',
    state = 'Assam',
    experience = '',
    portfolioUrl = '',
    coverNote = '',
  } = req.body || {};
  const cleanName = String(name).trim();
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanRole = String(roleTitle).trim();
  if (!cleanRole) {
    return res.status(400).json({ message: 'Please select a role to apply for.' });
  }
  if (cleanName.length < 2) {
    return res.status(400).json({ message: 'Please enter your full name.' });
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }
  const store = loadStore();
  if (!Array.isArray(store.careerApplications)) store.careerApplications = [];
  const application = {
    id: nextId('APP', store.careerApplications),
    roleId: String(roleId || 'OPEN').trim().slice(0, 32),
    roleTitle: cleanRole.slice(0, 100),
    name: cleanName.slice(0, 80),
    email: cleanEmail.slice(0, 120),
    phone: String(phone || '').trim().slice(0, 24),
    state: String(state || 'Assam').trim().slice(0, 60),
    experience: String(experience || '0-2 years').trim().slice(0, 40),
    portfolioUrl: String(portfolioUrl || '').trim().slice(0, 240),
    coverNote: String(coverNote || '').trim().slice(0, 1200),
    status: 'submitted',
    createdAt: new Date().toISOString(),
  };
  store.careerApplications.unshift(application);
  store.notifications.unshift({
    id: nextId('NTF', store.notifications),
    type: 'info',
    title: `Career Application: ${application.roleTitle}`,
    message: `${application.name} (${application.state}, ${application.experience}) applied via Careers portal.`,
    targetRoles: ['admin'],
    read: false,
    timestamp: application.createdAt,
  });
  logAudit(store, application.name, 'CAREER_APPLY', `Applied for ${application.roleTitle} (${application.id})`);
  saveStore(store);
  return res.status(201).json({
    application,
    message: `Application received for ${application.roleTitle}. Our team will follow up shortly.`,
  });
});

router.get('/admin/career-applications', authRequired, requireRoles('admin'), (_req, res) => {
  const store = loadStore();
  res.json({ applications: store.careerApplications || [] });
});

// ---------- Live MongoDB Public Directory Endpoints (Zero Hardcoded Data) ----------
router.get('/careers/roles', (_req, res) => {
  const store = loadStore();
  const roles = (store.careerRoles || []).filter((r) => r.status !== 'closed');
  res.json({ roles, lastUpdated: new Date().toISOString() });
});

router.post('/admin/careers/roles', authRequired, requireRoles('admin'), (req, res) => {
  const { title, department = 'Operations', location = 'Guwahati, Assam', workMode = 'Hybrid', type = 'Full-Time', experience = '1–3 years', salary = 'Competitive', summary = '', skills = [] } = req.body || {};
  if (!title || String(title).trim().length < 3) {
    return res.status(400).json({ message: 'Role title is required.' });
  }
  const store = loadStore();
  if (!Array.isArray(store.careerRoles)) store.careerRoles = [];
  const role = {
    id: nextId('NER-JOB', store.careerRoles),
    title: String(title).trim().slice(0, 100),
    department: String(department).trim().slice(0, 50),
    location: String(location).trim().slice(0, 80),
    workMode: String(workMode).trim().slice(0, 30),
    type: String(type).trim().slice(0, 30),
    experience: String(experience).trim().slice(0, 40),
    salary: String(salary).trim().slice(0, 40),
    summary: String(summary).trim().slice(0, 500),
    skills: Array.isArray(skills) ? skills : String(skills).split(',').map((s) => s.trim()).filter(Boolean),
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  store.careerRoles.unshift(role);
  logAudit(store, req.user.name, 'CREATE_CAREER_ROLE', `Published role ${role.id}: ${role.title}`);
  saveStore(store);
  res.status(201).json({ role });
});

router.delete('/admin/careers/roles/:id', authRequired, requireRoles('admin'), (req, res) => {
  const store = loadStore();
  const idx = (store.careerRoles || []).findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Role not found.' });
  const [removed] = store.careerRoles.splice(idx, 1);
  logAudit(store, req.user.name, 'DELETE_CAREER_ROLE', `Removed role ${removed.id}: ${removed.title}`);
  saveStore(store);
  res.json({ deleted: removed.id });
});

router.get('/offices', (_req, res) => {
  const store = loadStore();
  res.json({ offices: store.regionalOffices || [], lastUpdated: new Date().toISOString() });
});

router.get('/faqs', (_req, res) => {
  const store = loadStore();
  const faqs = [...(store.faqs || [])].sort((a, b) => (a.order || 99) - (b.order || 99));
  res.json({ faqs, lastUpdated: new Date().toISOString() });
});

router.get('/public/content', (_req, res) => {
  const store = loadStore();
  const roles = (store.careerRoles || []).filter((r) => r.status !== 'closed');
  const offices = store.regionalOffices || [];
  const faqs = [...(store.faqs || [])].sort((a, b) => (a.order || 99) - (b.order || 99));
  res.json({
    roles,
    offices,
    faqs,
    counts: {
      states: STATES.length,
      nodes: store.nodes.length,
      roads: store.edges.length,
      warehouses: store.warehouses.length,
      openRoles: roles.length,
      offices: offices.length,
    },
    lastUpdated: new Date().toISOString(),
  });
});

module.exports = router;
