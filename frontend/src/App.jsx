import { useEffect, useState } from 'react';
import { api } from './api.js';
import AuthView from './components/AuthView.jsx';
import EventsDashboard from './components/EventsDashboard.jsx';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('events');
  const [booting, setBooting] = useState(Boolean(localStorage.getItem('token')));

  useEffect(() => {
    if (!token) return;
    api
      .me(token)
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem('token');
        setToken('');
        setUser(null);
      })
      .finally(() => setBooting(false));
  }, [token]);

  const handleAuthSuccess = (newToken, newUser) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
    setTab('events');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
  };

  if (booting) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  }

  if (!token || !user) {
    return <AuthView onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <span className="text-xl font-bold text-indigo-600 tracking-tight">EventPass</span>
            <nav className="flex items-center gap-2">
              <button
                onClick={() => setTab('events')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                  tab === 'events' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Events
              </button>
              <button
                onClick={() => setTab('bookings')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                  tab === 'bookings' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                My Bookings
              </button>
              {user.role === 'admin' && (
                <button
                  onClick={() => setTab('admin')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                    tab === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Admin Panel
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600">
              {user.name}{' '}
              <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-700 uppercase font-semibold">
                {user.role}
              </span>
            </span>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {tab === 'events' && <EventsDashboard token={token} />}
        {tab === 'bookings' && <div className="text-slate-500">My Bookings coming in next step...</div>}
        {tab === 'admin' && user.role === 'admin' && (
          <div className="text-slate-500">Admin Panel coming in next step...</div>
        )}
      </main>
    </div>
  );
}