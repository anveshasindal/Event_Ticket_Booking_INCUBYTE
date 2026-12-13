import { useEffect, useState } from 'react';
import { api } from '../api.js';

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];
const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function EventsDashboard({ token, onBooked }) {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Booking modal state
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [ticketCount, setTicketCount] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const fetchEvents = async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const hasFilters = Object.values(activeFilters).some((v) => v !== '');
      const data = hasFilters
        ? await api.searchEvents(token, activeFilters)
        : await api.listEvents(token);
      setEvents(data.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(EMPTY_FILTERS);
  }, [token]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    fetchEvents(EMPTY_FILTERS);
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingLoading(true);
    try {
      const res = await api.bookEvent(token, selectedEvent.id, ticketCount);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === selectedEvent.id ? { ...ev, seats_available: res.seats_available } : ev
        )
      );
      setNotice(
        `Booked ${ticketCount} ticket(s) for "${selectedEvent.name}" — Total ₹${res.booking.total_price.toFixed(2)}`
      );
      setSelectedEvent(null);
      if (onBooked) onBooked();
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <form
        onSubmit={handleSearch}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Search & Filter Events</h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Event name..."
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Venue..."
            value={filters.venue}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c || 'all'} value={c}>
                {c ? c[0].toUpperCase() + c.slice(1) : 'All Categories'}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min ₹"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
              className="w-1/2 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Max ₹"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
              className="w-1/2 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-1/2 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
            <span className="text-slate-400 text-xs">to</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-1/2 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-2 py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
          >
            Apply Search & Filters
          </button>
        </div>
      </form>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex justify-between items-center">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-emerald-600 font-bold ml-4">×</button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Event Cards */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-200">
          <p className="text-slate-600 font-medium">No events found</p>
          <p className="text-sm text-slate-400 mt-1">
            Try clearing filters or ask an admin to publish an upcoming event.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => {
            const hasStarted = new Date(ev.date_time) <= new Date();
            const isSoldOut = ev.seats_available <= 0;
            const disabled = hasStarted || isSoldOut;

            return (
              <div
                key={ev.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase bg-indigo-50 text-indigo-700">
                      {ev.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{ev.event_code}</span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{ev.name}</h3>
                  <p className="text-sm text-slate-600 mt-1">{ev.venue}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(ev.date_time).toLocaleString()}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      ₹{Number(ev.ticket_price).toFixed(2)}
                    </div>
                    <div
                      className={`text-xs font-medium ${
                        isSoldOut ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    >
                      {hasStarted
                        ? 'Event started'
                        : isSoldOut
                        ? 'Sold Out'
                        : `${ev.seats_available} seats left`}
                    </div>
                  </div>

                  <button
                    disabled={disabled}
                    onClick={() => {
                      setSelectedEvent(ev);
                      setTicketCount(1);
                      setBookingError('');
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                      disabled
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    {hasStarted ? 'Ended' : isSoldOut ? 'Sold Out' : 'Book'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Book Tickets</h3>
            <p className="text-sm text-slate-600 mt-1">
              {selectedEvent.name} • {selectedEvent.venue}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedEvent.seats_available} seats available at ₹
              {Number(selectedEvent.ticket_price).toFixed(2)} each
            </p>

            {bookingError && (
              <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleBookSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Number of Tickets
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedEvent.seats_available}
                  step={1}
                  required
                  value={ticketCount}
                  onChange={(e) => setTicketCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-sm">
                <span className="text-slate-600">Total Price</span>
                <span className="text-lg font-bold text-indigo-700">
                  ₹{((Number(ticketCount) || 0) * selectedEvent.ticket_price).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {bookingLoading ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}