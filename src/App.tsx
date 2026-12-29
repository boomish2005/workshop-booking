import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Users,
  ShieldCheck,
  LogOut,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';
import {
  getWorkshops,
  seedWorkshopsIfEmpty,
  bookWorkshopSeat,
  getBookings,
} from './services/bookingService';
import type { Workshop, Booking } from './types';

export default function App() {
  const [view, setView] = useState<'public' | 'admin'>('public');
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking modal state
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [childAge, setChildAge] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Admin state
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const loadWorkshops = async () => {
    setLoading(true);
    setError('');
    try {
      await seedWorkshopsIfEmpty();
      const data = await getWorkshops();
      setWorkshops(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workshops.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkshops();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchBookings();
      } else {
        setBookings([]);
      }
    });
    return () => unsub();
  }, []);

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const data = await getBookings();
      setBookings(data);
    } catch {
      // Ignored if logged out
    } finally {
      setLoadingBookings(false);
    }
  };

  const handleOpenBooking = (ws: Workshop) => {
    setSelectedWorkshop(ws);
    setParentName('');
    setPhone('');
    setChildAge(String(ws.minAge));
    setBookingMsg(null);
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkshop) return;

    setSubmitting(true);
    setBookingMsg(null);
    try {
      await bookWorkshopSeat({
        workshopId: selectedWorkshop.id,
        parentName,
        phone,
        childAge: Number(childAge),
      });
      setBookingMsg({
        type: 'success',
        text: `Seat confirmed for "${selectedWorkshop.title}"!`,
      });
      await loadWorkshops();
      if (user) await fetchBookings();
    } catch (err) {
      setBookingMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Booking failed. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, adminEmail.trim(), adminPassword);
      setAdminPassword('');
    } catch {
      setAuthError('Invalid email or password.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-indigo-600 sm:text-xl">
              Kids Workshop Hub
            </h1>
            <p className="text-xs text-slate-500">Live seat booking with race-condition safety</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setView('public')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                view === 'public'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Workshops
            </button>
            <button
              onClick={() => setView('admin')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                view === 'admin'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        {view === 'public' ? (
          <>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold sm:text-2xl">Upcoming Workshops</h2>
                <p className="text-sm text-slate-600">
                  Instant confirmation. Duplicate phone numbers per workshop are blocked.
                </p>
              </div>
              <button
                onClick={loadWorkshops}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-52 animate-pulse rounded-xl bg-slate-200" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {workshops.map((ws) => {
                  const isFull = ws.seatsLeft <= 0;
                  const isLastSeat = ws.seatsLeft === 1;
                  return (
                    <div
                      key={ws.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                    >
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                            {ws.ageGroup}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isFull
                                ? 'bg-red-100 text-red-700'
                                : isLastSeat
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {isFull ? 'Full' : isLastSeat ? 'Last 1 seat!' : `${ws.seatsLeft} seats left`}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{ws.title}</h3>
                        <p className="mt-1.5 text-sm text-slate-600">{ws.description}</p>
                        <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{ws.date}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" />
                            <span>
                              Capacity: {ws.totalSeats} total ({ws.seatsLeft} available)
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        disabled={isFull}
                        onClick={() => handleOpenBooking(ws)}
                        className={`mt-5 w-full rounded-lg py-2.5 text-sm font-semibold transition ${
                          isFull
                            ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.99]'
                        }`}
                      >
                        {isFull ? 'Sold Out' : 'Book Seat'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* Admin View */
          <div>
            {!user ? (
              <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold">Admin Login</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Sign in with your Firebase Auth admin account to view bookings.
                </p>
                <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@workshops.demo"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  {authError && (
                    <p className="text-sm text-red-600">{authError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Sign In
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">Bookings Dashboard</h2>
                    <p className="text-sm text-slate-500">Signed in as {user.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={fetchBookings}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCw className={`h-4 w-4 ${loadingBookings ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-900"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Workshop</th>
                        <th className="px-4 py-3">Parent Name</th>
                        <th className="px-4 py-3">Phone</th>
                        <th className="px-4 py-3">Child Age</th>
                        <th className="px-4 py-3">Booked At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                            No bookings yet.
                          </td>
                        </tr>
                      ) : (
                        bookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium text-slate-900">{b.workshopTitle}</td>
                            <td className="px-4 py-3 text-slate-700">{b.parentName}</td>
                            <td className="px-4 py-3 font-mono text-slate-700">{b.phone}</td>
                            <td className="px-4 py-3 text-slate-700">{b.childAge} yrs</td>
                            <td className="px-4 py-3 text-xs text-slate-500">
                              {new Date(b.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Booking Modal */}
      {selectedWorkshop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Book Seat</h3>
                <p className="text-sm text-indigo-600">{selectedWorkshop.title}</p>
              </div>
              <button
                onClick={() => setSelectedWorkshop(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {bookingMsg?.type === 'success' ? (
              <div className="mt-5 space-y-4 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <p className="font-medium text-slate-800">{bookingMsg.text}</p>
                <button
                  onClick={() => setSelectedWorkshop(null)}
                  className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Parent / Guardian Name
                  </label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="e.g., Priya Kumar"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Mobile Number (10 digits)
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Child Age ({selectedWorkshop.minAge}–{selectedWorkshop.maxAge} yrs)
                  </label>
                  <input
                    type="number"
                    required
                    min={selectedWorkshop.minAge}
                    max={selectedWorkshop.maxAge}
                    value={childAge}
                    onChange={(e) => setChildAge(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>

                {bookingMsg?.type === 'error' && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{bookingMsg.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:bg-indigo-400"
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}