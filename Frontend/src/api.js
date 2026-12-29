const configuredApiUrl = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");
const API_BASE = /\/api$/i.test(configuredApiUrl) ? configuredApiUrl : `${configuredApiUrl}/api`;

async function request(path, options = {}) {
  const { token, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers);
  if (fetchOptions.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...fetchOptions, headers });
  } catch {
    throw new Error("Can’t reach the API. Check that the backend is running on port 5000.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

export const api = {
  search: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value && query.set(key, value));
    return request(`/institutions?${query}`);
  },
  locations: () => request("/institutions/locations"),
  institution: (id) => request(`/institutions/${id}`),
  detail: (id, tab) => request(`/institutions/${id}/${tab}`),
  review: (id, body, token) => request(`/institutions/${id}/reviews`, { method: "POST", token, body: JSON.stringify(body) }),
  apply: (id, body, token) => request(`/institutions/${id}/apply`, { method: "POST", token, body: JSON.stringify(body) }),
  feeCheckout: (id, feeId, token) => request(`/institutions/${id}/fees/${feeId}/checkout`, { method: "POST", token, body: JSON.stringify({}) }),
  paymentStatus: (sessionId, token) => request(`/payments/${encodeURIComponent(sessionId)}`, { token }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  createInstitution: (body, token) => request("/institutions", { method: "POST", token, body: JSON.stringify(body) }),
  updateInstitution: (id, body, token) => request(`/institutions/${id}`, { method: "PUT", token, body: JSON.stringify(body) }),
  deleteInstitution: (id, token) => request(`/institutions/${id}`, { method: "DELETE", token }),
};

export const fallbackCampus = "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=85";