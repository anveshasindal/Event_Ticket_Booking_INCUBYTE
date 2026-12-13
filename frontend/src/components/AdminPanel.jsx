import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EMPTY_FORM = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  date_time: '',
  ticket_price: '',
  seats_available: '',
};

function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function AdminPanel({ token }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [seatInputs, setSeatInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await api.listEvents(token, true);
      setEvents(data.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        date_time: new Date(form.date_time).toISOString(),
        ticket_price: Number(form.ticket_price),
        seats_available: Number(form.seats_available),
      };

      if (editingId) {
        await api.updateEvent(token, editingId, payload);
        setNotice('Event updated successfully.');
      } else {
        await api.createEvent(token, payload);
        setNotice('Event created successfully.');
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ev) => {
    setEditingId(ev.id);
    setForm({
      event_code: ev.event_code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      date_time: toLocalDateTimeInput(ev.date_time),
      ticket_price: String(ev.ticket_price),
      seats_available: String(ev.seats_available),
    });
    setError('');
    setNotice('');
  };

  const handleDelete = async (id) => {
    setError('');
    setNotice('');
    try {
      await api.deleteEvent(token, id);
      setEvents((prev) => prev.filter((e) => e.id !== id));
      setNotice('Event deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddSeats = async (id) => {
    const seats = Number(seatInputs[id] || 0);
    setError('');
    setNotice('');
    try {
      const res = await api.addSeats(token, id, seats);
      setEvents((prev) => prev.map((e) => (e.id === id ? res.event : e)));
      setSeatInputs((prev) => ({ ...prev, [id]: '' }));
      setNotice(`Added ${seats} seats to "${res.event.name}".`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId ? 'Update Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
              className="text-sm text-slate-500 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {notice && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {notice}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input
            type="text"
            required
            placeholder="Event Code (e.g. ROCK-2026)"
            value={form.event_code}
            onChange={(e) => setForm({ ...form, event_code: e.target.value })}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Event Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Venue"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
          <input
            type="datetime-local"
            required
            value={form.date_time}
            onChange={(e) => setForm({ ...form, date_time: e.target.value })}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="Price (₹)"
              value={form.ticket_price}
              onChange={(e) => setForm({ ...form, ticket_price: e.target.value })}
              className="w-1/2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="number"
              min="0"
              step="1"
              required
              placeholder="Seats"
              value={form.seats_available}
              onChange={(e) => setForm({ ...form, seats_available: e.target.value })}
              className="w-1/2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="sm:col-span-2 lg:col-span-3 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition disabled:opacity-50"
          >
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Event'}
          </button>
        </form>
      </div>

      {/* Manage Existing Events */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-slate-900">Manage Events ({events.length})</h3>
        {loading ? (
          <div className="text-slate-500 text-sm">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            No events created yet. Add your first event above.
          </div>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{ev.name}</span>
                  <span className="text-xs font-mono text-slate-400">{ev.event_code}</span>
                  <span className="text-xs uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                    {ev.category}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {ev.venue} • {new Date(ev.date_time).toLocaleString()} • ₹
                  {Number(ev.ticket_price).toFixed(2)} •{' '}
                  <strong className="text-slate-700">{ev.seats_available} seats</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="+ Seats"
                  value={seatInputs[ev.id] || ''}
                  onChange={(e) =>
                    setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                  }
                  className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleAddSeats(ev.id)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  Add Seats
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(ev)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(ev.id)}
                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 text-xs font-semibold"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}