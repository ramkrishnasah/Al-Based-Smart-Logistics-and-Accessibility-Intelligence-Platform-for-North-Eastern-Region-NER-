const bcrypt = require('bcryptjs');
const { NODES, EDGES, ESSENTIAL_FACILITIES } = require('./nerGeo');

function hashPw(pw) {
  return bcrypt.hashSync(pw, 8);
}

const ROLE_META = {
  admin: { tier: 'Tier 0', tierLabel: 'System', label: 'System Administrator', short: 'Admin', color: '#6366f1', homeRoute: '/admin', desc: 'Manage users, roles, system performance & data' },
  gov_authority: { tier: 'Tier 1', tierLabel: 'Governance', label: 'Government Authority', short: 'Gov Authority', color: '#0284c7', homeRoute: '/map', desc: 'Monitor roads, AI risk reports & infrastructure' },
  accessibility_officer: { tier: 'Tier 1', tierLabel: 'Planning', label: 'Accessibility Officer / Planner', short: 'Accessibility', color: '#059669', homeRoute: '/accessibility', desc: 'Accessibility scores, remote villages & facilities' },
  emergency_team: { tier: 'Tier 1', tierLabel: 'Response', label: 'Emergency Response Team', short: 'Emergency', color: '#dc2626', homeRoute: '/emergencies', desc: 'Disaster alerts, safe routes & rescue logistics' },
  logistics_manager: { tier: 'Tier 2', tierLabel: 'Operations', label: 'Logistics Manager', short: 'Logistics Mgr', color: '#0f766e', homeRoute: '/shipments', desc: 'Shipments, vehicle dispatch & route optimization' },
  warehouse_manager: { tier: 'Tier 2', tierLabel: 'Operations', label: 'Warehouse Manager', short: 'Warehouse', color: '#7c3aed', homeRoute: '/warehouse', desc: 'Inventory, incoming/outgoing goods & stock reports' },
  driver: { tier: 'Tier 3', tierLabel: 'Field', label: 'Transporter / Driver', short: 'Driver', color: '#d97706', homeRoute: '/driver', desc: 'Assigned deliveries, GPS share & blockage reports' },
  citizen: { tier: 'Tier 3', tierLabel: 'Public', label: 'Citizen / Customer', short: 'Citizen', color: '#2563eb', homeRoute: '/citizen', desc: 'Track parcels, check roads, services & AI chatbot' },
};

function buildSeedData() {
  const now = new Date();
  const minsAgo = (m) => new Date(now.getTime() - m * 60000).toISOString();
  const hoursAhead = (h) => new Date(now.getTime() + h * 3600000).toISOString();

  const users = [
    { id: 'USR-001', name: 'Arjun Baruah', email: 'admin@ner.gov.in', passwordHash: hashPw('ner123'), role: 'admin', state: 'Assam', phone: '+91-94350-10001', active: true, lastLogin: minsAgo(12) },
    { id: 'USR-002', name: 'Dr. Meera Sangma', email: 'gov@ner.gov.in', passwordHash: hashPw('ner123'), role: 'gov_authority', state: 'Meghalaya', phone: '+91-94361-10002', active: true, lastLogin: minsAgo(28) },
    { id: 'USR-003', name: 'Rohan Das', email: 'logistics@ner.gov.in', passwordHash: hashPw('ner123'), role: 'logistics_manager', state: 'Assam', phone: '+91-98640-10003', active: true, lastLogin: minsAgo(8) },
    { id: 'USR-004', name: 'Bikash Chetri', email: 'driver@ner.gov.in', passwordHash: hashPw('ner123'), role: 'driver', state: 'Sikkim', phone: '+91-97330-10004', active: true, lastLogin: minsAgo(4) },
    { id: 'USR-005', name: 'Ananya Roy', email: 'citizen@ner.gov.in', passwordHash: hashPw('ner123'), role: 'citizen', state: 'Tripura', phone: '+91-94364-10005', active: true, lastLogin: minsAgo(45) },
    { id: 'USR-006', name: 'Karan Ao', email: 'warehouse@ner.gov.in', passwordHash: hashPw('ner123'), role: 'warehouse_manager', state: 'Nagaland', phone: '+91-94360-10006', active: true, lastLogin: minsAgo(19) },
    { id: 'USR-007', name: 'Capt. Tashi Dorjee', email: 'emergency@ner.gov.in', passwordHash: hashPw('ner123'), role: 'emergency_team', state: 'Arunachal Pradesh', phone: '+91-94362-10007', active: true, lastLogin: minsAgo(6) },
    { id: 'USR-008', name: 'Lalrindiki Sailo', email: 'access@ner.gov.in', passwordHash: hashPw('ner123'), role: 'accessibility_officer', state: 'Mizoram', phone: '+91-94361-10008', active: true, lastLogin: minsAgo(33) },
    { id: 'USR-009', name: 'Dipak Kalita', email: 'dipak.driver@ner.gov.in', passwordHash: hashPw('ner123'), role: 'driver', state: 'Assam', phone: '+91-98641-10009', active: true, lastLogin: minsAgo(15) },
    { id: 'USR-010', name: 'Thoiba Singh', email: 'thoiba.driver@ner.gov.in', passwordHash: hashPw('ner123'), role: 'driver', state: 'Manipur', phone: '+91-94360-10010', active: true, lastLogin: minsAgo(55) },
  ];

  const vehicles = [
    { id: 'VEH-01', regNo: 'AS-01-LC-4421', type: 'Heavy Truck (12T)', driverId: 'USR-009', driverName: 'Dipak Kalita', status: 'in_transit', lat: 25.88, lng: 91.81, speedKmh: 46, fuelPct: 74, currentEdgeId: 'E04', routePath: ['GHY', 'SHL', 'SIL'], shipmentId: 'SHP-101', gpsUpdatedAt: minsAgo(1), deviationKm: 0.4, idleMins: 0 },
    { id: 'VEH-02', regNo: 'SK-01-TR-1108', type: 'All-Terrain Van (4T)', driverId: 'USR-004', driverName: 'Bikash Chetri', status: 'in_transit', lat: 27.08, lng: 88.78, speedKmh: 28, fuelPct: 62, currentEdgeId: 'E02', routePath: ['SLG', 'GTK'], shipmentId: 'SHP-102', gpsUpdatedAt: minsAgo(2), deviationKm: 0.8, idleMins: 6 },
    { id: 'VEH-03', regNo: 'NL-07-CG-8820', type: 'Refrigerated Carrier', driverId: 'USR-010', driverName: 'Thoiba Singh', status: 'in_transit', lat: 25.79, lng: 93.90, speedKmh: 38, fuelPct: 58, currentEdgeId: 'E21', routePath: ['DMP', 'KOH', 'IMP'], shipmentId: 'SHP-103', gpsUpdatedAt: minsAgo(3), deviationKm: 1.1, idleMins: 2 },
    { id: 'VEH-04', regNo: 'AR-01-EM-0091', type: 'Rescue Supply Truck', driverId: 'USR-007', driverName: 'Capt. Tashi Dorjee', status: 'in_transit', lat: 27.14, lng: 92.62, speedKmh: 22, fuelPct: 81, currentEdgeId: 'E14', routePath: ['TEZ', 'BOM', 'TAW'], shipmentId: 'SHP-104', gpsUpdatedAt: minsAgo(1), deviationKm: 0.2, idleMins: 0 },
    { id: 'VEH-05', regNo: 'AS-04-HG-2209', type: 'Medium Carrier (8T)', driverId: 'USR-009', driverName: 'Dipak Kalita', status: 'stopped', lat: 26.68, lng: 93.45, speedKmh: 0, fuelPct: 41, currentEdgeId: 'E12', routePath: ['TEZ', 'JOR', 'DIB'], shipmentId: 'SHP-105', gpsUpdatedAt: minsAgo(26), deviationKm: 6.4, idleMins: 52 },
    { id: 'VEH-06', regNo: 'TR-01-DL-5534', type: 'Express Cargo Van', driverId: 'USR-010', driverName: 'Thoiba Singh', status: 'in_transit', lat: 24.55, lng: 92.42, speedKmh: 58, fuelPct: 88, currentEdgeId: 'E29', routePath: ['SIL', 'DMN', 'AGT'], shipmentId: 'SHP-106', gpsUpdatedAt: minsAgo(1), deviationKm: 0.1, idleMins: 0 },
    { id: 'VEH-07', regNo: 'MZ-01-MD-3312', type: 'Medical Rapid Van', driverId: 'USR-004', driverName: 'Bikash Chetri', status: 'available', lat: 23.73, lng: 92.72, speedKmh: 0, fuelPct: 92, currentEdgeId: null, routePath: [], shipmentId: null, gpsUpdatedAt: minsAgo(5), deviationKm: 0, idleMins: 0 },
    { id: 'VEH-08', regNo: 'AS-01-EM-7710', type: 'Heavy Relief Carrier', driverId: 'USR-009', driverName: 'Dipak Kalita', status: 'in_transit', lat: 26.32, lng: 92.85, speedKmh: 78, fuelPct: 65, currentEdgeId: 'E08', routePath: ['GHY', 'DMP'], shipmentId: 'SHP-107', gpsUpdatedAt: minsAgo(2), deviationKm: 3.9, idleMins: 0 },
  ];

  const shipments = [
    { id: 'SHP-101', title: 'Essential Medicines & Vaccines', category: 'medical', priority: 'critical', origin: 'GHY', destination: 'SIL', weightKg: 3200, status: 'in_transit', vehicleId: 'VEH-01', driverId: 'USR-009', routeMode: 'safest', routePath: ['GHY', 'SHL', 'SIL'], eta: hoursAhead(5.5), createdAt: minsAgo(190), customerName: 'Silchar Medical College', trackingCode: 'NER-MED-101', progressPct: 48 },
    { id: 'SHP-102', title: 'Emergency Ration Kits (North Sikkim)', category: 'food', priority: 'critical', origin: 'SLG', destination: 'GTK', weightKg: 2600, status: 'delayed', vehicleId: 'VEH-02', driverId: 'USR-004', routeMode: 'safest', routePath: ['SLG', 'GTK'], eta: hoursAhead(3.8), createdAt: minsAgo(240), customerName: 'Sikkim Disaster Mgmt Cell', trackingCode: 'NER-REL-102', progressPct: 61 },
    { id: 'SHP-103', title: 'Cold-Chain Polio & Tetanus Stock', category: 'medical', priority: 'high', origin: 'DMP', destination: 'IMP', weightKg: 1450, status: 'in_transit', vehicleId: 'VEH-03', driverId: 'USR-010', routeMode: 'balanced', routePath: ['DMP', 'KOH', 'IMP'], eta: hoursAhead(4.6), createdAt: minsAgo(155), customerName: 'RIMS Imphal', trackingCode: 'NER-MED-103', progressPct: 42 },
    { id: 'SHP-104', title: 'Solar Microgrid Batteries', category: 'infrastructure', priority: 'high', origin: 'TEZ', destination: 'TAW', weightKg: 2100, status: 'in_transit', vehicleId: 'VEH-04', driverId: 'USR-007', routeMode: 'safest', routePath: ['TEZ', 'BOM', 'TAW'], eta: hoursAhead(9.2), createdAt: minsAgo(310), customerName: 'Tawang District Admin', trackingCode: 'NER-INF-104', progressPct: 35 },
    { id: 'SHP-105', title: 'PDS Rice & Pulses (500 Bags)', category: 'food', priority: 'normal', origin: 'TEZ', destination: 'DIB', weightKg: 7500, status: 'delayed', vehicleId: 'VEH-05', driverId: 'USR-009', routeMode: 'fastest', routePath: ['TEZ', 'JOR', 'DIB'], eta: hoursAhead(6.4), createdAt: minsAgo(410), customerName: 'Dibrugarh Civil Supply', trackingCode: 'NER-FOD-105', progressPct: 54 },
    { id: 'SHP-106', title: 'Agri Seeds & Fertilizer Lot', category: 'agriculture', priority: 'normal', origin: 'SIL', destination: 'AGT', weightKg: 4200, status: 'in_transit', vehicleId: 'VEH-06', driverId: 'USR-010', routeMode: 'shortest', routePath: ['SIL', 'DMN', 'AGT'], eta: hoursAhead(4.1), createdAt: minsAgo(130), customerName: 'Tripura Agri Coop', trackingCode: 'NER-AGR-106', progressPct: 52 },
    { id: 'SHP-107', title: 'Bridge Repair Steel Components', category: 'infrastructure', priority: 'high', origin: 'GHY', destination: 'DMP', weightKg: 8900, status: 'in_transit', vehicleId: 'VEH-08', driverId: 'USR-009', routeMode: 'fastest', routePath: ['GHY', 'DMP'], eta: hoursAhead(3.1), createdAt: minsAgo(110), customerName: 'NHIDCL Nagaland', trackingCode: 'NER-INF-107', progressPct: 68 },
    { id: 'SHP-108', title: 'Water Purification Tablets', category: 'emergency', priority: 'critical', origin: 'AIZ', destination: 'LUN', weightKg: 980, status: 'pending', vehicleId: null, driverId: null, routeMode: 'safest', routePath: ['AIZ', 'LUN'], eta: hoursAhead(7.5), createdAt: minsAgo(40), customerName: 'Lunglei Relief Camp', trackingCode: 'NER-EMG-108', progressPct: 0 },
    { id: 'SHP-109', title: 'Primary School Textbooks', category: 'general', priority: 'normal', origin: 'GHY', destination: 'SHL', weightKg: 1800, status: 'delivered', vehicleId: 'VEH-01', driverId: 'USR-009', routeMode: 'balanced', routePath: ['GHY', 'SHL'], eta: minsAgo(120), createdAt: minsAgo(420), customerName: 'Meghalaya Education Dept', trackingCode: 'NER-GEN-109', progressPct: 100 },
  ];

  const warehouses = [
    {
      id: 'WH-01', name: 'Guwahati Central Logistics Hub', nodeId: 'GHY', state: 'Assam', capacityUnits: 50000, manager: 'Rohan Das',
      items: [
        { sku: 'MED-01', name: 'Essential Medicines Pack', category: 'medical', quantity: 4200, reorderLevel: 1000, unit: 'boxes' },
        { sku: 'FOD-01', name: 'Fortified Rice (25kg)', category: 'food', quantity: 8400, reorderLevel: 2000, unit: 'bags' },
        { sku: 'REL-01', name: 'Disaster Shelter Tarpaulins', category: 'emergency', quantity: 1650, reorderLevel: 500, unit: 'kits' },
        { sku: 'INF-01', name: 'Bailey Bridge Hardware', category: 'infrastructure', quantity: 320, reorderLevel: 100, unit: 'sets' },
      ],
    },
    {
      id: 'WH-02', name: 'Dimapur Rail-Road Depot', nodeId: 'DMP', state: 'Nagaland', capacityUnits: 28000, manager: 'Karan Ao',
      items: [
        { sku: 'MED-02', name: 'Cold-Chain Vaccine Carriers', category: 'medical', quantity: 860, reorderLevel: 300, unit: 'units' },
        { sku: 'FOD-02', name: 'Pulses & Edible Oil Kits', category: 'food', quantity: 5100, reorderLevel: 1500, unit: 'kits' },
        { sku: 'REL-02', name: 'Water Purification Tablets', category: 'emergency', quantity: 240, reorderLevel: 400, unit: 'packs' },
      ],
    },
    {
      id: 'WH-03', name: 'Silchar Barak Valley Hub', nodeId: 'SIL', state: 'Assam', capacityUnits: 24000, manager: 'Pranab Nath',
      items: [
        { sku: 'AGR-01', name: 'Flood-Resistant Rice Seeds', category: 'agriculture', quantity: 3100, reorderLevel: 800, unit: 'bags' },
        { sku: 'FOD-03', name: 'Dry Ration Family Packs', category: 'food', quantity: 2950, reorderLevel: 1000, unit: 'kits' },
        { sku: 'MED-03', name: 'First-Aid Trauma Kits', category: 'medical', quantity: 620, reorderLevel: 250, unit: 'kits' },
      ],
    },
    {
      id: 'WH-04', name: 'Gangtok Himalayan Depot', nodeId: 'GTK', state: 'Sikkim', capacityUnits: 12000, manager: 'Pema Lepcha',
      items: [
        { sku: 'REL-03', name: 'High-Altitude Thermal Blankets', category: 'emergency', quantity: 780, reorderLevel: 400, unit: 'units' },
        { sku: 'FOD-04', name: 'Ready-to-Eat Ration Packs', category: 'food', quantity: 1450, reorderLevel: 900, unit: 'kits' },
        { sku: 'MED-04', name: 'Oxygen Cylinders (Portable)', category: 'medical', quantity: 95, reorderLevel: 150, unit: 'cylinders' },
      ],
    },
    {
      id: 'WH-05', name: 'Agartala Southern Depot', nodeId: 'AGT', state: 'Tripura', capacityUnits: 18000, manager: 'Suman Deb',
      items: [
        { sku: 'AGR-02', name: 'NPK Fertilizer Bags', category: 'agriculture', quantity: 2800, reorderLevel: 700, unit: 'bags' },
        { sku: 'FOD-05', name: 'Rice & Sugar Stock', category: 'food', quantity: 4200, reorderLevel: 1200, unit: 'bags' },
      ],
    },
    {
      id: 'WH-06', name: 'Shillong Hill Supply Point', nodeId: 'SHL', state: 'Meghalaya', capacityUnits: 15000, manager: 'Wansuk Lyngdoh',
      items: [
        { sku: 'MED-05', name: 'Antibiotics & ORS Lots', category: 'medical', quantity: 1380, reorderLevel: 500, unit: 'boxes' },
        { sku: 'REL-04', name: 'Portable Solar Lamps', category: 'emergency', quantity: 540, reorderLevel: 250, unit: 'units' },
      ],
    },
  ];

  const stockMovements = [
    { id: 'MOV-01', warehouseId: 'WH-01', type: 'outgoing', sku: 'MED-01', quantity: 450, note: 'Dispatched to Silchar (SHP-101)', by: 'Rohan Das', timestamp: minsAgo(190) },
    { id: 'MOV-02', warehouseId: 'WH-02', type: 'outgoing', sku: 'MED-02', quantity: 180, note: 'Dispatched to Imphal (SHP-103)', by: 'Karan Ao', timestamp: minsAgo(155) },
    { id: 'MOV-03', warehouseId: 'WH-04', type: 'incoming', sku: 'REL-03', quantity: 300, note: 'Replenishment via NH-10 convoy', by: 'Pema Lepcha', timestamp: minsAgo(360) },
    { id: 'MOV-04', warehouseId: 'WH-03', type: 'outgoing', sku: 'AGR-01', quantity: 620, note: 'Dispatched to Agartala (SHP-106)', by: 'Pranab Nath', timestamp: minsAgo(130) },
  ];

  const roadReports = [
    { id: 'RPT-01', edgeId: 'E03', location: 'SH-310 near Mangan (KM 42)', state: 'Sikkim', type: 'landslide', severity: 'critical', status: 'verified', description: 'Heavy monsoon landslide blocked both lanes; BRO clearing equipment deployed.', reportedBy: 'Bikash Chetri (Driver)', timestamp: minsAgo(85), verified: true },
    { id: 'RPT-02', edgeId: 'E11', location: 'NH-27 Haflong–Silchar Sector', state: 'Assam', type: 'road_damage', severity: 'critical', status: 'verified', description: 'Slope washout and culvert damage; heavy trucks rerouted via Shillong (NH-6).', reportedBy: 'NHIDCL Field Unit', timestamp: minsAgo(140), verified: true },
    { id: 'RPT-03', edgeId: 'E02', location: 'NH-10 Teesta Bank (KM 28)', state: 'Sikkim', type: 'landslide', severity: 'high', status: 'active', description: 'Recurring mudslide risk due to 148mm rainfall; single-lane regulated traffic.', reportedBy: 'Ananya Roy (Citizen)', timestamp: minsAgo(52), verified: false },
    { id: 'RPT-04', edgeId: 'E15', location: 'NH-13 Sela Pass Approach', state: 'Arunachal Pradesh', type: 'boulders', severity: 'high', status: 'active', description: 'Loose boulders reported after rain; advise daylight convoy movement only.', reportedBy: 'Capt. Tashi Dorjee', timestamp: minsAgo(110), verified: true },
    { id: 'RPT-05', edgeId: 'E05', location: 'SH-5 Sohra (Cherrapunji)', state: 'Meghalaya', type: 'flooding', severity: 'medium', status: 'active', description: 'Low visibility and surface runoff across hill curves after 210mm rainfall.', reportedBy: 'Local Police Checkpost', timestamp: minsAgo(36), verified: true },
    { id: 'RPT-06', edgeId: 'E28', location: 'NH-54 Aizawl–Lunglei', state: 'Mizoram', type: 'mudslide', severity: 'high', status: 'active', description: 'Partial embankment slip; light vehicles passable with caution.', reportedBy: 'Lalrindiki Sailo', timestamp: minsAgo(68), verified: true },
  ];

  const emergencies = [
    { id: 'EMG-01', title: 'North Sikkim Landslide Isolation — Mangan', state: 'Sikkim', nodeId: 'MGN', edgeId: 'E03', severity: 'critical', status: 'responding', affectedPopulation: 6500, prioritySupplies: ['Medicines', 'Dry Rations', 'Portable Oxygen'], safeCorridor: ['SLG', 'GTK'], assignedTeam: 'SDRF Sikkim + Capt. Tashi Dorjee', updatedAt: minsAgo(18), notes: 'Air-drop contingency standby; Gangtok depot pre-positioned.' },
    { id: 'EMG-02', title: 'Dima Hasao Highway Washout — Haflong–Silchar', state: 'Assam', nodeId: 'HAF', edgeId: 'E11', severity: 'critical', status: 'active', affectedPopulation: 43000, prioritySupplies: ['Water Purification', 'Food Grains', 'Medical Kits'], safeCorridor: ['GHY', 'SHL', 'SIL'], assignedTeam: 'NDRF Bn-1 Guwahati', updatedAt: minsAgo(32), notes: 'Rerouting all Silchar-bound freight via NH-6 Shillong corridor.' },
    { id: 'EMG-03', title: 'High Rainfall Landslide Watch — Tawang Axis', state: 'Arunachal Pradesh', nodeId: 'TAW', edgeId: 'E15', severity: 'high', status: 'monitoring', affectedPopulation: 11200, prioritySupplies: ['Fuel Reserves', 'Solar Lamps', 'Medicines'], safeCorridor: ['TEZ', 'BOM', 'TAW'], assignedTeam: 'West Kameng Response Unit', updatedAt: minsAgo(55), notes: 'AI risk indicator elevated (78/100); pre-clearing advisories issued.' },
  ];

  const notifications = [
    { id: 'NTF-01', type: 'danger', title: 'SH-310 (Gangtok–Mangan) Blocked', message: 'Verified landslide has cut off road access to Mangan. Emergency team responding.', targetRoles: ['all'], read: false, timestamp: minsAgo(85) },
    { id: 'NTF-02', type: 'warning', title: 'NH-27 (Haflong–Silchar) Reroute Active', message: 'AI Route Optimizer automatically diverting shipments via NH-6 (Guwahati → Shillong → Silchar).', targetRoles: ['logistics_manager', 'driver', 'gov_authority', 'emergency_team'], read: false, timestamp: minsAgo(125) },
    { id: 'NTF-03', type: 'info', title: 'Low Stock Alert: Portable Oxygen', message: 'Gangtok Himalayan Depot is below reorder threshold (95 / 150 cylinders).', targetRoles: ['warehouse_manager', 'logistics_manager', 'admin'], read: false, timestamp: minsAgo(40) },
    { id: 'NTF-04', type: 'warning', title: 'Vehicle Anomaly: VEH-05', message: 'Stopped for 52 mins near Kaziranga corridor with 6.4 km deviation from planned route.', targetRoles: ['logistics_manager', 'admin'], read: false, timestamp: minsAgo(26) },
  ];

  const auditLogs = [
    { id: 'AUD-01', actor: 'AI Prediction Engine', action: 'RISK_SCAN', detail: 'Completed regional landslide & flood scan across 35 highway corridors.', timestamp: minsAgo(5) },
    { id: 'AUD-02', actor: 'Rohan Das', action: 'ROUTE_OPTIMIZE', detail: 'Generated safest detour for SHP-101 via NH-6 (GHY → SHL → SIL).', timestamp: minsAgo(18) },
    { id: 'AUD-03', actor: 'Capt. Tashi Dorjee', action: 'EMERGENCY_UPDATE', detail: 'Updated status of EMG-01 to responding; air-drop standby confirmed.', timestamp: minsAgo(22) },
    { id: 'AUD-04', actor: 'Bikash Chetri', action: 'ROAD_REPORT', detail: 'Submitted landslide report RPT-01 on SH-310 Mangan sector.', timestamp: minsAgo(85) },
  ];

  const organizations = [
    { id: 'ORG-01', name: 'Brahmaputra Freight Lines', type: 'Logistics Company', state: 'Assam', fleetSize: 48, status: 'approved', contact: 'ops@brahmaputrafreight.in', requestedAt: minsAgo(1800) },
    { id: 'ORG-02', name: 'North East ColdChain Pvt Ltd', type: 'Cold-Chain Carrier', state: 'Assam', fleetSize: 22, status: 'approved', contact: 'dispatch@necoldchain.in', requestedAt: minsAgo(1500) },
    { id: 'ORG-03', name: 'Himalayan Express Cargo', type: 'Hill Transport Operator', state: 'Sikkim', fleetSize: 16, status: 'pending', contact: 'admin@himalayanexpress.in', requestedAt: minsAgo(180) },
    { id: 'ORG-04', name: 'Barak Valley Relief Haulers', type: 'Emergency Carrier', state: 'Assam', fleetSize: 19, status: 'pending', contact: 'coord@barakhaulers.org', requestedAt: minsAgo(95) },
    { id: 'ORG-05', name: 'Hornbill Regional Movers', type: 'Logistics Company', state: 'Nagaland', fleetSize: 14, status: 'pending', contact: 'hello@hornbillmovers.in', requestedAt: minsAgo(45) },
    { id: 'ORG-06', name: 'Tripura Agro Logistics', type: 'Agri Transport Co-op', state: 'Tripura', fleetSize: 27, status: 'approved', contact: 'supply@tripuraagro.org', requestedAt: minsAgo(2100) },
  ];

  const projects = [
    { id: 'PRJ-01', name: 'NH-27 Haflong Slope Stabilization & Viaduct', state: 'Assam', category: 'Highway', budgetCr: 420, progressPct: 62, status: 'on_track', agency: 'NHIDCL' },
    { id: 'PRJ-02', name: 'Sela Tunnel Approach All-Weather Upgrade', state: 'Arunachal Pradesh', category: 'Tunnel / Road', budgetCr: 680, progressPct: 78, status: 'on_track', agency: 'BRO' },
    { id: 'PRJ-03', name: 'SH-310 Mangan Alternate Bypass', state: 'Sikkim', category: 'Bridge / Road', budgetCr: 295, progressPct: 38, status: 'delayed', agency: 'BRO / PWD Sikkim' },
    { id: 'PRJ-04', name: 'Shillong–Dawki 4-Lane Freight Corridor', state: 'Meghalaya', category: 'Highway', budgetCr: 510, progressPct: 71, status: 'on_track', agency: 'NHIDCL' },
    { id: 'PRJ-05', name: 'Dimapur Multimodal Logistics Hub Phase 2', state: 'Nagaland', category: 'Logistics Hub', budgetCr: 185, progressPct: 54, status: 'on_track', agency: 'MoDoNER' },
    { id: 'PRJ-06', name: 'Imphal–Ukhrul Hill Paving & Drainage', state: 'Manipur', category: 'Road Upgrade', budgetCr: 210, progressPct: 45, status: 'delayed', agency: 'PWD Manipur' },
    { id: 'PRJ-07', name: 'Aizawl–Lunglei Monsoon Culvert Reinforcement', state: 'Mizoram', category: 'Bridge / Road', budgetCr: 164, progressPct: 66, status: 'on_track', agency: 'PWD Mizoram' },
    { id: 'PRJ-08', name: 'Agartala Integrated Cold-Chain Depot', state: 'Tripura', category: 'Warehouse', budgetCr: 132, progressPct: 84, status: 'ahead', agency: 'MoDoNER' },
  ];

  const advisories = [
    { id: 'ADV-01', state: 'Assam', title: 'Heavy Trucks Rerouted via NH-6 Shillong', severity: 'high', message: 'Due to slope washout between Haflong and Silchar on NH-27, all 8T+ freight carriers must use NH-6 until clearance.', publishedBy: 'Assam State Admin', timestamp: minsAgo(110) },
    { id: 'ADV-02', state: 'Sikkim', title: 'North Sikkim Night Travel Restricted', severity: 'critical', message: 'SH-310 closed near KM 42. Only authorized emergency and SDRF vehicles allowed under daylight escort.', publishedBy: 'Sikkim State Admin', timestamp: minsAgo(70) },
    { id: 'ADV-03', state: 'Arunachal Pradesh', title: 'Daylight Convoy Advisory — Sela Pass', severity: 'medium', message: 'Loose boulders reported after rain; commercial trucks advised to depart Bomdila between 06:00–13:00 IST.', publishedBy: 'Arunachal PWD Control', timestamp: minsAgo(160) },
  ];

  const failedLogins = [
    { id: 'SEC-01', email: 'unknown@proxy-net.org', ip: '103.214.12.88', reason: 'Invalid credentials (3 attempts)', risk: 'high', timestamp: minsAgo(22) },
    { id: 'SEC-02', email: 'operator@test.in', ip: '49.36.118.42', reason: 'Account not registered', risk: 'low', timestamp: minsAgo(94) },
  ];

  const platformSettings = {
    aiRiskThreshold: 70,
    anomalyDeviationKm: 4.5,
    autoRerouteEnabled: true,
    modules: {
      routeOptimization: true,
      disasterRiskAi: true,
      accessibilityIntel: true,
      warehouseInventory: true,
      emergencyOps: true,
      aiChatbot: true,
    },
  };

  return {
    meta: { region: 'North Eastern Region (NER)', version: '1.1.0', lastSeeded: now.toISOString(), roleMeta: ROLE_META },
    users,
    nodes: NODES,
    edges: EDGES,
    facilities: ESSENTIAL_FACILITIES,
    vehicles,
    shipments,
    warehouses,
    stockMovements,
    roadReports,
    emergencies,
    notifications,
    auditLogs,
    organizations,
    projects,
    advisories,
    failedLogins,
    platformSettings,
  };
}

if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const out = path.join(__dirname, 'store.json');
  fs.writeFileSync(out, JSON.stringify(buildSeedData(), null, 2), 'utf8');
  console.log('Seeded NER logistics store at', out);
}

module.exports = { buildSeedData, ROLE_META };
