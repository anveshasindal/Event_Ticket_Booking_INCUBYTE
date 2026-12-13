const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  me: (token) => request('/api/auth/me', { token }),

  listEvents: (token, includePast = false) =>
    request(`/api/events${includePast ? '?includePast=true' : ''}`, { token }),

  searchEvents: (token, filters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) params.set(k, v);
    });
    const qs = params.toString();
    return request(qs ? `/api/events/search?${qs}` : '/api/events', { token });
  },

  createEvent: (token, payload) => request('/api/events', { method: 'POST', body: payload, token }),
  updateEvent: (token, id, payload) => request(`/api/events/${id}`, { method: 'PUT', body: payload, token }),
  deleteEvent: (token, id) => request(`/api/events/${id}`, { method: 'DELETE', token }),

  bookEvent: (token, id, tickets) =>
    request(`/api/events/${id}/book`, { method: 'POST', body: { tickets: Number(tickets) }, token }),

  addSeats: (token, id, seats) =>
    request(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats: Number(seats) }, token }),

  myBookings: (token) => request('/api/bookings/me', { token }),
  cancelBooking: (token, id) => request(`/api/bookings/${id}/cancel`, { method: 'POST', token }),
};