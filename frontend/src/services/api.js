const BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const token = localStorage.getItem('nexus_token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Request failed');
  }
  return res.json();
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  // Auth
  login: (data) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  // Topology
  getTopology: () => request('/api/topology'),
  generateTopology: (data) => request('/api/topology/generate', { method: 'POST', body: JSON.stringify(data) }),
  failNode: (id) => request(`/api/nodes/${id}/fail`, { method: 'POST' }),
  recoverNode: (id) => request(`/api/nodes/${id}/recover`, { method: 'POST' }),
  // Routing
  computeRoute: (data) => request('/api/routing/compute', { method: 'POST', body: JSON.stringify(data) }),
  benchmarkRoute: (data) => request('/api/routing/benchmark', { method: 'POST', body: JSON.stringify(data) }),
  // Security
  launchAttack: (data) => request('/api/security/attack', { method: 'POST', body: JSON.stringify(data) }),
  mitigateAttack: (id) => request(`/api/security/mitigate/${id}`, { method: 'POST' }),
  getAttacks: () => request('/api/security/attacks'),
  getAlerts: () => request('/api/security/alerts'),
  encrypt: (data) => request('/api/security/encrypt', { method: 'POST', body: JSON.stringify(data) }),
  // AI
  getAnomalies: () => request('/api/ai/anomalies'),
  getFailures: () => request('/api/ai/failures'),
  getTraffic: () => request('/api/ai/traffic'),
  // OS
  runScheduler: (data) => request('/api/os/schedule', { method: 'POST', body: JSON.stringify(data) }),
  getMemory: () => request('/api/os/memory'),
  getDeadlock: () => request('/api/os/deadlock'),
  // Blockchain
  getChain: () => request('/api/blockchain/chain'),
  addTransaction: (data) => request('/api/blockchain/transaction', { method: 'POST', body: JSON.stringify(data) }),
  mineBlock: () => request('/api/blockchain/mine', { method: 'POST' }),
  verifyChain: () => request('/api/blockchain/verify'),
  // Network
  sendPacket: (data) => request('/api/network/send-packet', { method: 'POST', body: JSON.stringify(data) }),
  getRoutingTable: (id) => request(`/api/network/routing-table/${id}`),
  tcpHandshake: (c, s) => request(`/api/network/tcp-handshake?client=${c}&server=${s}`, { method: 'POST' }),
  simulateCongestion: () => request('/api/network/congestion', { method: 'POST' }),
  getPackets: () => request('/api/network/packets'),
  // Analytics
  getMetrics: () => request('/api/analytics/metrics'),
  getTimeseries: () => request('/api/analytics/timeseries'),
  getHeatmap: () => request('/api/analytics/heatmap'),
  getAttackAnalytics: () => request('/api/analytics/attacks'),
  // Health
  health: () => request('/api/health'),
};
