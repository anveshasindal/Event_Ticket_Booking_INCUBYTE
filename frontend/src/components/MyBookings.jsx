import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function MyBookings({ token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.myBookings(token);
      setBookings(data.bookings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [token]);

  const handleCancel = async (bookingId) => {
    setError('');
    setNotice('');
    setCancellingId(bookingId);
    try {
      await api.cancelBooking(token, bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
      );
      setNotice('Booking cancelled and seats returned to availability.');
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading your bookings...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">My Bookings</h2>
        <button
          onClick={loadBookings}
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          Refresh
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {notice}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-200">
          <p className="text-slate-600 font-medium">You haven't booked any tickets yet.</p>
          <p className="text-sm text-slate-400 mt-1">Head over to the Events tab to book your first show.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const eventStarted = new Date(b.event_date_time) <= new Date();
            const canCancel = b.status === 'confirmed' && !eventStarted;

            return (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-slate-900">{b.event_name}</h3>
                    <span className="text-xs font-mono text-slate-400">{b.event_code}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                        b.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">
                    {b.venue} • Event: {new Date(b.event_date_time).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.tickets} ticket(s) • Total paid:{' '}
                    <span className="font-semibold text-slate-800">
                      ₹{Number(b.total_price).toFixed(2)}
                    </span>{' '}
                    • Booked on {new Date(b.booked_at).toLocaleString()}
                  </p>
                </div>

                <button
                  disabled={!canCancel || cancellingId === b.id}
                  onClick={() => handleCancel(b.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition shrink-0 ${
                    canCancel
                      ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {cancellingId === b.id
                    ? 'Cancelling...'
                    : b.status === 'cancelled'
                    ? 'Cancelled'
                    : eventStarted
                    ? 'Event Started'
                    : 'Cancel'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}