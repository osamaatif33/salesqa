const base = '/api';
async function get(path) {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export const api = {
  conversations: () => get('/conversations'),
  conversation: (id) => get(`/conversations/${id}`),
  employees: () => get('/employees'),
  reports: () => get('/reports'),
  report: (id) => get(`/reports/${id}`),
  alerts: () => get('/alerts'),
};
