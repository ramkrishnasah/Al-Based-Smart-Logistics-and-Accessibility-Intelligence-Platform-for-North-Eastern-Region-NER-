const TOKEN_KEY = 'ner_logiai_token';
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(path) {
  return `${API_BASE}/api${path.startsWith('/') ? path : `/${path}`}`;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code || '';
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getDemoAccounts: () => request('/auth/demo-accounts'),
  login: (email, password, selectedRole) =>
    request('/auth/login', {
      method: 'POST',
      body: { email, password, ...(selectedRole ? { selectedRole } : {}) },
    }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  me: () => request('/auth/me'),

  getOverview: (rainfallMultiplier = 1) => request(`/overview?rainfallMultiplier=${rainfallMultiplier}`),
  getRbac: () => request('/rbac'),
  getGisNetwork: (rainfallMultiplier = 1) => request(`/gis/network?rainfallMultiplier=${rainfallMultiplier}`),
  updateEdge: (id, payload) => request(`/gis/edges/${id}`, { method: 'PATCH', body: payload }),

  optimizeRoute: (payload) => request('/routes/optimize', { method: 'POST', body: payload }),

  getRiskReports: (rainfallMultiplier = 1) => request(`/ai/risk-reports?rainfallMultiplier=${rainfallMultiplier}`),
  getAnomalies: () => request('/ai/anomalies'),
  getDemandForecast: (state = 'All') => request(`/ai/demand-forecast?state=${encodeURIComponent(state)}`),
  chat: (message) => request('/ai/chat', { method: 'POST', body: { message } }),

  getShipments: (params = '') => request(`/shipments${params}`),
  trackShipment: (code) => request(`/shipments/track/${encodeURIComponent(code)}`),
  createShipment: (payload) => request('/shipments', { method: 'POST', body: payload }),
  updateShipment: (id, payload) => request(`/shipments/${id}`, { method: 'PATCH', body: payload }),

  getFleet: () => request('/fleet'),
  registerVehicle: (payload) => request('/fleet', { method: 'POST', body: payload }),
  capturePod: (id, payload) => request(`/shipments/${id}/pod`, { method: 'POST', body: payload }),
  updateVehicleGps: (id, payload) => request(`/fleet/${id}/gps`, { method: 'POST', body: payload }),
  simulateFleetTick: () => request('/fleet/simulate-tick', { method: 'POST' }),

  getReports: () => request('/reports'),
  createReport: (payload) => request('/reports', { method: 'POST', body: payload }),
  updateReport: (id, payload) => request(`/reports/${id}`, { method: 'PATCH', body: payload }),

  getWarehouses: () => request('/warehouses'),
  registerWarehouse: (payload) => request('/warehouses', { method: 'POST', body: payload }),
  recordStock: (warehouseId, payload) => request(`/warehouses/${warehouseId}/stock`, { method: 'POST', body: payload }),
  getHubSuitability: () => request('/analyst/hub-suitability'),
  getWhatIf: (nodeId = 'TAW') => request(`/analyst/what-if?nodeId=${encodeURIComponent(nodeId)}`),

  getEmergencies: () => request('/emergencies'),
  createEmergency: (payload) => request('/emergencies', { method: 'POST', body: payload }),
  updateEmergency: (id, payload) => request(`/emergencies/${id}`, { method: 'PATCH', body: payload }),

  getAccessibility: (state = 'All') => request(`/accessibility?state=${encodeURIComponent(state)}`),

  getUsers: () => request('/admin/users'),
  createUser: (payload) => request('/admin/users', { method: 'POST', body: payload }),
  updateUser: (id, payload) => request(`/admin/users/${id}`, { method: 'PATCH', body: payload }),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  getAdminDashboard: () => request('/admin/dashboard'),
  getHealth: () => request('/health'),
  syncDb: () => request('/admin/sync-db', { method: 'POST' }),
  subscribeAdvisory: (email) => request('/subscriptions', { method: 'POST', body: { email } }),
  getSubscriptions: () => request('/admin/subscriptions'),
  updateOrganization: (id, status) => request(`/admin/organizations/${id}`, { method: 'PATCH', body: { status } }),
  updateSettings: (payload) => request('/admin/settings', { method: 'PATCH', body: payload }),
  announce: (payload) => request('/admin/announce', { method: 'POST', body: payload }),
  getAudit: () => request('/admin/audit'),
  readAllNotifications: () => request('/admin/notifications/read-all', { method: 'POST' }),
  resetDemo: () => request('/admin/reset-demo', { method: 'POST' }),

  getGovCentral: () => request('/gov/central'),
  getGovState: (state = 'Assam') => request(`/gov/state?state=${encodeURIComponent(state)}`),
  publishAdvisory: (payload) => request('/gov/advisories', { method: 'POST', body: payload }),
  getGovDistrict: (nodeId = 'HAF') => request(`/gov/district?nodeId=${encodeURIComponent(nodeId)}`),

  getCitizenSummary: () => request('/citizen/summary'),
  createDeliveryRequest: (payload) => request('/citizen/delivery-request', { method: 'POST', body: payload }),
  payShipment: (id, method = 'upi') => request(`/citizen/payments/${encodeURIComponent(id)}/pay`, { method: 'POST', body: { method } }),
  createComplaint: (payload) => request('/citizen/complaints', { method: 'POST', body: payload }),
  submitFeedback: (payload) => request('/citizen/feedback', { method: 'POST', body: payload }),
  reportCitizenEmergency: (payload) => request('/citizen/emergency', { method: 'POST', body: payload }),
  updateCitizenProfile: (payload) => request('/citizen/profile', { method: 'PATCH', body: payload }),

  submitContact: (payload) => request('/contact', { method: 'POST', body: payload }),
  applyCareer: (payload) => request('/careers/apply', { method: 'POST', body: payload }),
  getPublicContent: () => request('/public/content'),
  getCareerRoles: () => request('/careers/roles'),
  createCareerRole: (payload) => request('/admin/careers/roles', { method: 'POST', body: payload }),
  deleteCareerRole: (id) => request(`/admin/careers/roles/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getOffices: () => request('/offices'),
  getFaqs: () => request('/faqs'),
  getContactMessages: () => request('/admin/contact-messages'),
  updateContactMessage: (id, status) => request(`/admin/contact-messages/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
  getCareerApplications: () => request('/admin/career-applications'),
};
