/**
 * Real-coordinate GIS reference dataset for India's North Eastern Region (8 states).
 * Coordinates use [latitude, longitude] (WGS84).
 */

const STATES = [
  'Assam',
  'Arunachal Pradesh',
  'Meghalaya',
  'Nagaland',
  'Manipur',
  'Mizoram',
  'Tripura',
  'Sikkim',
];

const STATE_POLYGONS = [
  {
    name: 'Sikkim',
    color: '#dbeafe',
    coords: [
      [28.12, 88.12], [28.08, 88.88], [27.55, 88.95], [27.10, 88.82],
      [27.08, 88.08], [27.52, 88.02],
    ],
  },
  {
    name: 'Arunachal Pradesh',
    color: '#dcfce7',
    coords: [
      [27.60, 91.60], [27.95, 92.20], [28.35, 93.40], [29.25, 94.80],
      [29.18, 96.35], [28.05, 97.35], [27.05, 96.75], [26.75, 95.30],
      [27.20, 94.50], [26.95, 93.20], [26.88, 92.05], [27.20, 91.62],
    ],
  },
  {
    name: 'Assam',
    color: '#fef9c3',
    coords: [
      [26.75, 89.75], [26.88, 92.05], [26.95, 93.20], [27.20, 94.50],
      [27.65, 95.95], [27.25, 96.05], [26.68, 94.85], [26.15, 93.90],
      [25.60, 93.45], [25.05, 93.35], [24.25, 92.65], [24.55, 92.15],
      [25.10, 92.30], [25.85, 92.40], [26.05, 90.00], [26.25, 89.75],
    ],
  },
  {
    name: 'Meghalaya',
    color: '#e0e7ff',
    coords: [
      [25.95, 89.85], [26.08, 91.65], [25.85, 92.65], [25.12, 92.48],
      [25.15, 90.95], [25.35, 89.88],
    ],
  },
  {
    name: 'Nagaland',
    color: '#fce7f3',
    coords: [
      [26.68, 94.85], [27.05, 95.25], [26.40, 95.15], [25.55, 94.78],
      [25.25, 93.85], [25.78, 93.58], [26.15, 93.90],
    ],
  },
  {
    name: 'Manipur',
    color: '#ffedd5',
    coords: [
      [25.60, 93.85], [25.55, 94.75], [24.30, 94.55], [23.82, 93.75],
      [24.25, 93.08], [25.05, 93.30],
    ],
  },
  {
    name: 'Mizoram',
    color: '#ccfbf1',
    coords: [
      [24.25, 92.45], [24.35, 93.15], [23.60, 93.45], [22.10, 93.25],
      [21.95, 92.75], [22.85, 92.32], [23.85, 92.25],
    ],
  },
  {
    name: 'Tripura',
    color: '#ede9fe',
    coords: [
      [24.48, 92.28], [24.10, 92.25], [23.05, 91.85], [22.95, 91.22],
      [23.75, 91.15], [24.18, 91.42],
    ],
  },
];

const RIVERS = [
  {
    name: 'Brahmaputra River',
    coords: [
      [27.82, 95.40], [27.45, 94.95], [26.98, 94.15], [26.68, 93.25],
      [26.55, 92.60], [26.22, 91.75], [26.16, 90.62], [25.95, 89.92],
    ],
  },
  {
    name: 'Barak River',
    coords: [
      [24.90, 93.15], [24.83, 92.80], [24.88, 92.35],
    ],
  },
  {
    name: 'Teesta River',
    coords: [
      [27.95, 88.65], [27.50, 88.55], [27.15, 88.45], [26.85, 88.50],
    ],
  },
];

const NODES = [
  { id: 'GHY', name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362, type: 'major_hub', population: 1120000, elevation: 55, terrain: 'plain', hospitals: 14, schools: 85, markets: 24, isRemote: false },
  { id: 'SHL', name: 'Shillong', state: 'Meghalaya', lat: 25.5788, lng: 91.8933, type: 'capital', population: 355000, elevation: 1496, terrain: 'hill', hospitals: 7, schools: 46, markets: 12, isRemote: false },
  { id: 'CHR', name: 'Cherrapunji', state: 'Meghalaya', lat: 25.2702, lng: 91.7323, type: 'town', population: 15000, elevation: 1430, terrain: 'hill', hospitals: 1, schools: 6, markets: 2, isRemote: true },
  { id: 'TUR', name: 'Tura', state: 'Meghalaya', lat: 25.5141, lng: 90.2023, type: 'district', population: 75000, elevation: 349, terrain: 'hill', hospitals: 3, schools: 18, markets: 5, isRemote: false },
  { id: 'TEZ', name: 'Tezpur', state: 'Assam', lat: 26.6528, lng: 92.7926, type: 'district', population: 105000, elevation: 73, terrain: 'plain', hospitals: 4, schools: 26, markets: 8, isRemote: false },
  { id: 'JOR', name: 'Jorhat', state: 'Assam', lat: 26.7509, lng: 94.2037, type: 'district', population: 153000, elevation: 116, terrain: 'plain', hospitals: 5, schools: 34, markets: 10, isRemote: false },
  { id: 'DIB', name: 'Dibrugarh', state: 'Assam', lat: 27.4728, lng: 94.9120, type: 'major_hub', population: 155000, elevation: 108, terrain: 'plain', hospitals: 6, schools: 32, markets: 11, isRemote: false },
  { id: 'SIL', name: 'Silchar', state: 'Assam', lat: 24.8333, lng: 92.7789, type: 'major_hub', population: 229000, elevation: 22, terrain: 'plain', hospitals: 6, schools: 38, markets: 12, isRemote: false },
  { id: 'HAF', name: 'Haflong', state: 'Assam', lat: 25.1645, lng: 93.0169, type: 'village_cluster', population: 43000, elevation: 680, terrain: 'hill', hospitals: 1, schools: 8, markets: 3, isRemote: true },
  { id: 'ITA', name: 'Itanagar', state: 'Arunachal Pradesh', lat: 27.0844, lng: 93.6053, type: 'capital', population: 95000, elevation: 440, terrain: 'hill', hospitals: 4, schools: 22, markets: 6, isRemote: false },
  { id: 'ZIR', name: 'Ziro', state: 'Arunachal Pradesh', lat: 27.5880, lng: 93.8380, type: 'village_cluster', population: 13000, elevation: 1688, terrain: 'mountain', hospitals: 1, schools: 5, markets: 2, isRemote: true },
  { id: 'BOM', name: 'Bomdila', state: 'Arunachal Pradesh', lat: 27.2645, lng: 92.4159, type: 'district', population: 9000, elevation: 2415, terrain: 'mountain', hospitals: 1, schools: 4, markets: 2, isRemote: true },
  { id: 'TAW', name: 'Tawang', state: 'Arunachal Pradesh', lat: 27.5861, lng: 91.8594, type: 'village_cluster', population: 11200, elevation: 3048, terrain: 'mountain', hospitals: 1, schools: 3, markets: 1, isRemote: true },
  { id: 'PAS', name: 'Pasighat', state: 'Arunachal Pradesh', lat: 28.0619, lng: 95.3260, type: 'district', population: 25000, elevation: 155, terrain: 'hill', hospitals: 2, schools: 10, markets: 3, isRemote: false },
  { id: 'DMP', name: 'Dimapur', state: 'Nagaland', lat: 25.9091, lng: 93.7266, type: 'major_hub', population: 123000, elevation: 145, terrain: 'plain', hospitals: 5, schools: 28, markets: 11, isRemote: false },
  { id: 'KOH', name: 'Kohima', state: 'Nagaland', lat: 25.6751, lng: 94.1086, type: 'capital', population: 100000, elevation: 1444, terrain: 'hill', hospitals: 4, schools: 24, markets: 7, isRemote: false },
  { id: 'MOK', name: 'Mokokchung', state: 'Nagaland', lat: 26.3220, lng: 94.5135, type: 'village_cluster', population: 36000, elevation: 1325, terrain: 'hill', hospitals: 1, schools: 9, markets: 3, isRemote: true },
  { id: 'IMP', name: 'Imphal', state: 'Manipur', lat: 24.8170, lng: 93.9368, type: 'capital', population: 420000, elevation: 786, terrain: 'hill', hospitals: 8, schools: 52, markets: 15, isRemote: false },
  { id: 'UKH', name: 'Ukhrul', state: 'Manipur', lat: 25.0968, lng: 94.3617, type: 'village_cluster', population: 27000, elevation: 1662, terrain: 'mountain', hospitals: 1, schools: 7, markets: 2, isRemote: true },
  { id: 'CCP', name: 'Churachandpur', state: 'Manipur', lat: 24.3334, lng: 93.6796, type: 'district', population: 58000, elevation: 914, terrain: 'hill', hospitals: 2, schools: 14, markets: 4, isRemote: false },
  { id: 'AIZ', name: 'Aizawl', state: 'Mizoram', lat: 23.7271, lng: 92.7176, type: 'capital', population: 295000, elevation: 1132, terrain: 'hill', hospitals: 6, schools: 35, markets: 10, isRemote: false },
  { id: 'LUN', name: 'Lunglei', state: 'Mizoram', lat: 22.8886, lng: 92.7351, type: 'village_cluster', population: 57000, elevation: 722, terrain: 'mountain', hospitals: 2, schools: 10, markets: 3, isRemote: true },
  { id: 'AGT', name: 'Agartala', state: 'Tripura', lat: 23.8315, lng: 91.2868, type: 'capital', population: 440000, elevation: 13, terrain: 'plain', hospitals: 9, schools: 58, markets: 16, isRemote: false },
  { id: 'DMN', name: 'Dharmanagar', state: 'Tripura', lat: 24.3770, lng: 92.1670, type: 'district', population: 46000, elevation: 25, terrain: 'plain', hospitals: 2, schools: 12, markets: 4, isRemote: false },
  { id: 'GTK', name: 'Gangtok', state: 'Sikkim', lat: 27.3389, lng: 88.6065, type: 'capital', population: 101000, elevation: 1650, terrain: 'mountain', hospitals: 4, schools: 25, markets: 8, isRemote: false },
  { id: 'MGN', name: 'Mangan', state: 'Sikkim', lat: 27.5096, lng: 88.5326, type: 'village_cluster', population: 6500, elevation: 1310, terrain: 'mountain', hospitals: 1, schools: 3, markets: 1, isRemote: true },
  { id: 'SLG', name: 'Siliguri Corridor', state: 'Assam', lat: 26.7271, lng: 89.0500, type: 'gateway', population: 520000, elevation: 122, terrain: 'plain', hospitals: 8, schools: 40, markets: 14, isRemote: false },
];

const EDGES = [
  { id: 'E01', from: 'SLG', to: 'GHY', highway: 'NH-27', distanceKm: 390, baseMinutes: 460, roadType: '4-lane', quality: 0.90, terrain: 'plain', slopeDeg: 4, riverProximityKm: 3.5, soilRisk: 0.25, historicalIncidents: 6, rainfallMm: 62, bridgeStatus: 'good', status: 'clear' },
  { id: 'E02', from: 'SLG', to: 'GTK', highway: 'NH-10', distanceKm: 114, baseMinutes: 230, roadType: '2-lane-hill', quality: 0.62, terrain: 'mountain', slopeDeg: 31, riverProximityKm: 0.4, soilRisk: 0.78, historicalIncidents: 29, rainfallMm: 148, bridgeStatus: 'caution', status: 'high_risk' },
  { id: 'E03', from: 'GTK', to: 'MGN', highway: 'SH-310', distanceKm: 67, baseMinutes: 175, roadType: 'single-hill', quality: 0.45, terrain: 'mountain', slopeDeg: 38, riverProximityKm: 0.3, soilRisk: 0.88, historicalIncidents: 34, rainfallMm: 185, bridgeStatus: 'damaged', status: 'blocked' },
  { id: 'E04', from: 'GHY', to: 'SHL', highway: 'NH-6', distanceKm: 99, baseMinutes: 170, roadType: '4-lane-hill', quality: 0.86, terrain: 'hill', slopeDeg: 18, riverProximityKm: 2.2, soilRisk: 0.38, historicalIncidents: 9, rainfallMm: 88, bridgeStatus: 'good', status: 'clear' },
  { id: 'E05', from: 'SHL', to: 'CHR', highway: 'SH-5', distanceKm: 54, baseMinutes: 110, roadType: '2-lane-hill', quality: 0.66, terrain: 'hill', slopeDeg: 24, riverProximityKm: 1.5, soilRisk: 0.56, historicalIncidents: 15, rainfallMm: 210, bridgeStatus: 'good', status: 'high_risk' },
  { id: 'E06', from: 'GHY', to: 'TUR', highway: 'NH-17', distanceKm: 212, baseMinutes: 340, roadType: '2-lane', quality: 0.74, terrain: 'hill', slopeDeg: 11, riverProximityKm: 1.8, soilRisk: 0.34, historicalIncidents: 7, rainfallMm: 95, bridgeStatus: 'good', status: 'clear' },
  { id: 'E07', from: 'GHY', to: 'TEZ', highway: 'NH-15', distanceKm: 180, baseMinutes: 235, roadType: '2-lane', quality: 0.82, terrain: 'plain', slopeDeg: 5, riverProximityKm: 1.2, soilRisk: 0.32, historicalIncidents: 11, rainfallMm: 110, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E08', from: 'GHY', to: 'DMP', highway: 'NH-27', distanceKm: 288, baseMinutes: 360, roadType: '4-lane', quality: 0.85, terrain: 'plain', slopeDeg: 6, riverProximityKm: 2.4, soilRisk: 0.28, historicalIncidents: 8, rainfallMm: 78, bridgeStatus: 'good', status: 'clear' },
  { id: 'E09', from: 'GHY', to: 'HAF', highway: 'NH-27', distanceKm: 335, baseMinutes: 495, roadType: '2-lane-hill', quality: 0.58, terrain: 'hill', slopeDeg: 27, riverProximityKm: 1.4, soilRisk: 0.72, historicalIncidents: 26, rainfallMm: 152, bridgeStatus: 'caution', status: 'high_risk' },
  { id: 'E10', from: 'SHL', to: 'SIL', highway: 'NH-6', distanceKm: 212, baseMinutes: 390, roadType: '2-lane-hill', quality: 0.64, terrain: 'hill', slopeDeg: 23, riverProximityKm: 1.6, soilRisk: 0.60, historicalIncidents: 19, rainfallMm: 138, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E11', from: 'HAF', to: 'SIL', highway: 'NH-27', distanceKm: 105, baseMinutes: 205, roadType: '2-lane-hill', quality: 0.52, terrain: 'hill', slopeDeg: 29, riverProximityKm: 0.9, soilRisk: 0.76, historicalIncidents: 24, rainfallMm: 162, bridgeStatus: 'caution', status: 'blocked' },
  { id: 'E12', from: 'TEZ', to: 'JOR', highway: 'NH-715', distanceKm: 155, baseMinutes: 210, roadType: '2-lane', quality: 0.79, terrain: 'plain', slopeDeg: 3, riverProximityKm: 0.8, soilRisk: 0.42, historicalIncidents: 14, rainfallMm: 128, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E13', from: 'TEZ', to: 'ITA', highway: 'NH-415', distanceKm: 168, baseMinutes: 240, roadType: '2-lane', quality: 0.76, terrain: 'hill', slopeDeg: 14, riverProximityKm: 2.0, soilRisk: 0.40, historicalIncidents: 10, rainfallMm: 104, bridgeStatus: 'good', status: 'clear' },
  { id: 'E14', from: 'TEZ', to: 'BOM', highway: 'NH-13', distanceKm: 156, baseMinutes: 315, roadType: '2-lane-hill', quality: 0.60, terrain: 'mountain', slopeDeg: 32, riverProximityKm: 1.5, soilRisk: 0.68, historicalIncidents: 22, rainfallMm: 125, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E15', from: 'BOM', to: 'TAW', highway: 'NH-13', distanceKm: 175, baseMinutes: 390, roadType: 'single-hill', quality: 0.50, terrain: 'mountain', slopeDeg: 41, riverProximityKm: 1.2, soilRisk: 0.80, historicalIncidents: 28, rainfallMm: 142, bridgeStatus: 'caution', status: 'high_risk' },
  { id: 'E16', from: 'ITA', to: 'ZIR', highway: 'NH-13', distanceKm: 112, baseMinutes: 240, roadType: '2-lane-hill', quality: 0.58, terrain: 'mountain', slopeDeg: 28, riverProximityKm: 1.4, soilRisk: 0.64, historicalIncidents: 17, rainfallMm: 118, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E17', from: 'ITA', to: 'PAS', highway: 'NH-15', distanceKm: 265, baseMinutes: 390, roadType: '2-lane', quality: 0.70, terrain: 'hill', slopeDeg: 16, riverProximityKm: 0.9, soilRisk: 0.52, historicalIncidents: 15, rainfallMm: 132, bridgeStatus: 'good', status: 'clear' },
  { id: 'E18', from: 'PAS', to: 'DIB', highway: 'NH-515', distanceKm: 125, baseMinutes: 175, roadType: '2-lane', quality: 0.83, terrain: 'plain', slopeDeg: 4, riverProximityKm: 0.7, soilRisk: 0.44, historicalIncidents: 12, rainfallMm: 120, bridgeStatus: 'good', status: 'clear' },
  { id: 'E19', from: 'JOR', to: 'DIB', highway: 'NH-37', distanceKm: 138, baseMinutes: 185, roadType: '4-lane', quality: 0.88, terrain: 'plain', slopeDeg: 3, riverProximityKm: 1.6, soilRisk: 0.28, historicalIncidents: 6, rainfallMm: 92, bridgeStatus: 'good', status: 'clear' },
  { id: 'E20', from: 'JOR', to: 'MOK', highway: 'SH-1', distanceKm: 105, baseMinutes: 215, roadType: '2-lane-hill', quality: 0.56, terrain: 'hill', slopeDeg: 26, riverProximityKm: 2.0, soilRisk: 0.61, historicalIncidents: 16, rainfallMm: 115, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E21', from: 'DMP', to: 'KOH', highway: 'NH-29', distanceKm: 74, baseMinutes: 155, roadType: '4-lane-hill', quality: 0.72, terrain: 'hill', slopeDeg: 25, riverProximityKm: 1.3, soilRisk: 0.66, historicalIncidents: 21, rainfallMm: 118, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E22', from: 'KOH', to: 'MOK', highway: 'NH-2', distanceKm: 150, baseMinutes: 300, roadType: '2-lane-hill', quality: 0.55, terrain: 'hill', slopeDeg: 29, riverProximityKm: 2.1, soilRisk: 0.65, historicalIncidents: 19, rainfallMm: 108, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E23', from: 'KOH', to: 'IMP', highway: 'NH-2', distanceKm: 135, baseMinutes: 250, roadType: '2-lane-hill', quality: 0.68, terrain: 'hill', slopeDeg: 22, riverProximityKm: 1.7, soilRisk: 0.54, historicalIncidents: 14, rainfallMm: 98, bridgeStatus: 'good', status: 'clear' },
  { id: 'E24', from: 'IMP', to: 'UKH', highway: 'NH-202', distanceKm: 82, baseMinutes: 190, roadType: '2-lane-hill', quality: 0.52, terrain: 'mountain', slopeDeg: 30, riverProximityKm: 1.8, soilRisk: 0.69, historicalIncidents: 18, rainfallMm: 114, bridgeStatus: 'caution', status: 'high_risk' },
  { id: 'E25', from: 'IMP', to: 'CCP', highway: 'NH-102', distanceKm: 64, baseMinutes: 115, roadType: '2-lane', quality: 0.75, terrain: 'hill', slopeDeg: 13, riverProximityKm: 2.2, soilRisk: 0.36, historicalIncidents: 7, rainfallMm: 86, bridgeStatus: 'good', status: 'clear' },
  { id: 'E26', from: 'SIL', to: 'IMP', highway: 'NH-37', distanceKm: 264, baseMinutes: 465, roadType: '2-lane-hill', quality: 0.60, terrain: 'hill', slopeDeg: 24, riverProximityKm: 1.1, soilRisk: 0.62, historicalIncidents: 20, rainfallMm: 132, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E27', from: 'SIL', to: 'AIZ', highway: 'NH-306', distanceKm: 172, baseMinutes: 330, roadType: '2-lane-hill', quality: 0.62, terrain: 'hill', slopeDeg: 26, riverProximityKm: 1.5, soilRisk: 0.65, historicalIncidents: 21, rainfallMm: 144, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E28', from: 'AIZ', to: 'LUN', highway: 'NH-54', distanceKm: 165, baseMinutes: 345, roadType: '2-lane-hill', quality: 0.54, terrain: 'mountain', slopeDeg: 32, riverProximityKm: 1.9, soilRisk: 0.71, historicalIncidents: 23, rainfallMm: 156, bridgeStatus: 'caution', status: 'high_risk' },
  { id: 'E29', from: 'SIL', to: 'DMN', highway: 'NH-8', distanceKm: 108, baseMinutes: 155, roadType: '2-lane', quality: 0.80, terrain: 'plain', slopeDeg: 5, riverProximityKm: 2.1, soilRisk: 0.30, historicalIncidents: 8, rainfallMm: 96, bridgeStatus: 'good', status: 'clear' },
  { id: 'E30', from: 'DMN', to: 'AGT', highway: 'NH-8', distanceKm: 178, baseMinutes: 255, roadType: '2-lane', quality: 0.82, terrain: 'plain', slopeDeg: 6, riverProximityKm: 2.5, soilRisk: 0.27, historicalIncidents: 7, rainfallMm: 88, bridgeStatus: 'good', status: 'clear' },
  { id: 'E31', from: 'DMN', to: 'AIZ', highway: 'NH-108', distanceKm: 195, baseMinutes: 365, roadType: '2-lane-hill', quality: 0.58, terrain: 'hill', slopeDeg: 23, riverProximityKm: 1.8, soilRisk: 0.55, historicalIncidents: 14, rainfallMm: 118, bridgeStatus: 'good', status: 'clear' },
  { id: 'E32', from: 'DMP', to: 'JOR', highway: 'NH-39', distanceKm: 132, baseMinutes: 185, roadType: '2-lane', quality: 0.81, terrain: 'plain', slopeDeg: 5, riverProximityKm: 2.4, soilRisk: 0.31, historicalIncidents: 8, rainfallMm: 82, bridgeStatus: 'good', status: 'clear' },
  { id: 'E33', from: 'DMP', to: 'HAF', highway: 'SH-38', distanceKm: 120, baseMinutes: 235, roadType: '2-lane-hill', quality: 0.59, terrain: 'hill', slopeDeg: 24, riverProximityKm: 1.7, soilRisk: 0.58, historicalIncidents: 15, rainfallMm: 112, bridgeStatus: 'good', status: 'moderate' },
  { id: 'E34', from: 'TUR', to: 'SHL', highway: 'SH-2', distanceKm: 248, baseMinutes: 420, roadType: '2-lane-hill', quality: 0.62, terrain: 'hill', slopeDeg: 20, riverProximityKm: 2.2, soilRisk: 0.48, historicalIncidents: 12, rainfallMm: 118, bridgeStatus: 'good', status: 'clear' },
  { id: 'E35', from: 'DIB', to: 'MOK', highway: 'SH-12', distanceKm: 192, baseMinutes: 345, roadType: '2-lane-hill', quality: 0.54, terrain: 'hill', slopeDeg: 26, riverProximityKm: 1.9, soilRisk: 0.62, historicalIncidents: 17, rainfallMm: 126, bridgeStatus: 'good', status: 'moderate' },
];

const ESSENTIAL_FACILITIES = [
  { id: 'FAC-01', name: 'GMCH Guwahati', type: 'hospital', state: 'Assam', nodeId: 'GHY', lat: 26.1542, lng: 91.7712, capacity: '1500 beds' },
  { id: 'FAC-02', name: 'NEIGRIHMS Shillong', type: 'hospital', state: 'Meghalaya', nodeId: 'SHL', lat: 25.5900, lng: 91.9300, capacity: '650 beds' },
  { id: 'FAC-03', name: 'AMCH Dibrugarh', type: 'hospital', state: 'Assam', nodeId: 'DIB', lat: 27.4920, lng: 94.9080, capacity: '1100 beds' },
  { id: 'FAC-04', name: 'RIMS Imphal', type: 'hospital', state: 'Manipur', nodeId: 'IMP', lat: 24.8120, lng: 93.9240, capacity: '1074 beds' },
  { id: 'FAC-05', name: 'GBP Hospital Agartala', type: 'hospital', state: 'Tripura', nodeId: 'AGT', lat: 23.8410, lng: 91.2980, capacity: '820 beds' },
  { id: 'FAC-06', name: 'STNM Hospital Gangtok', type: 'hospital', state: 'Sikkim', nodeId: 'GTK', lat: 27.3450, lng: 88.6150, capacity: '575 beds' },
  { id: 'FAC-07', name: 'Civil Hospital Aizawl', type: 'hospital', state: 'Mizoram', nodeId: 'AIZ', lat: 23.7330, lng: 92.7240, capacity: '420 beds' },
  { id: 'FAC-08', name: 'Naga Hospital Kohima', type: 'hospital', state: 'Nagaland', nodeId: 'KOH', lat: 25.6710, lng: 94.0980, capacity: '350 beds' },
  { id: 'FAC-09', name: 'TRIHMS Itanagar', type: 'hospital', state: 'Arunachal Pradesh', nodeId: 'ITA', lat: 27.1010, lng: 93.6700, capacity: '500 beds' },
  { id: 'FAC-10', name: 'Tawang Relief Shelter', type: 'shelter', state: 'Arunachal Pradesh', nodeId: 'TAW', lat: 27.5890, lng: 91.8720, capacity: '800 people' },
  { id: 'FAC-11', name: 'Mangan Emergency Hub', type: 'shelter', state: 'Sikkim', nodeId: 'MGN', lat: 27.5150, lng: 88.5450, capacity: '500 people' },
  { id: 'FAC-12', name: 'Haflong District School', type: 'school', state: 'Assam', nodeId: 'HAF', lat: 25.1710, lng: 93.0250, capacity: '920 students' },
  { id: 'FAC-13', name: 'IIT Guwahati Hub', type: 'school', state: 'Assam', nodeId: 'GHY', lat: 26.1878, lng: 91.6916, capacity: '7000 students' },
  { id: 'FAC-14', name: 'Silchar Medical College', type: 'hospital', state: 'Assam', nodeId: 'SIL', lat: 24.8125, lng: 92.7650, capacity: '880 beds' },
];

module.exports = {
  STATES,
  STATE_POLYGONS,
  RIVERS,
  NODES,
  EDGES,
  ESSENTIAL_FACILITIES,
};
