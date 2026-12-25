import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Check,
  Copy,
  KeyRound,
  Plus,
  Users,
  ArrowRight,
  Compass,
  X,
  AlertCircle,
  Trash2,
  MapPin,
  Search,
} from 'lucide-react';
import apiClient, { extractApiError } from '../api/client';
import Layout from '../components/Layout';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Create Trip Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [autoCity, setAutoCity] = useState('');
  const [autoDays, setAutoDays] = useState(3);
  const [creating, setCreating] = useState(false);

  // Join Trip Modal
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchTrips = async () => {
    try {
      const [tripsRes, filterRes] = await Promise.all([
        apiClient.get('/trips'),
        apiClient.get('/attractions/filters'),
      ]);
      setTrips(tripsRes.data);
      setCities(filterRes.data?.cities || []);
    } catch {
      setError('Failed to load your trips. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const addDaysToDateStr = (dateStr, days) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + Number(days)));
    return dt.toISOString().split('T')[0];
  };

  const todayLocalStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const syncDatesForQuickStart = (cityVal, daysVal, baseStart = startDate) => {
    if (!cityVal) return;
    const startStr = baseStart || todayLocalStr();
    setStartDate(startStr);
    setEndDate(addDaysToDateStr(startStr, Number(daysVal)));
  };

  const handleCopyCode = (e, code) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleDeleteTrip = async (e, trip) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      !window.confirm(
        `Delete "${trip.title}"? This will permanently remove all preferences, votes, itinerary, and budget items.`
      )
    ) {
      return;
    }
    try {
      await apiClient.delete(`/trips/${trip.id}`);
      await fetchTrips();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete trip.'));
    }
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    setModalError('');
    const todayStr = todayLocalStr();
    if (startDate && startDate < todayStr) {
      setModalError('Start date cannot be in the past.');
      return;
    }
    if (endDate && endDate < todayStr) {
      setModalError('End date cannot be in the past.');
      return;
    }
    if (startDate && endDate && endDate < startDate) {
      setModalError('End date must be on or after start date.');
      return;
    }
    setCreating(true);
    try {
      const res = await apiClient.post('/trips', {
        title,
        description: description || null,
        start_date: startDate || null,
        end_date: endDate || null,
      });
      const newTripId = res.data.id;

      // Seamless flow: if user selected an Indian city, auto-generate & save itinerary immediately
      if (autoCity) {
        await apiClient.post(`/trips/${newTripId}/itinerary/auto-plan`, {
          target_city: autoCity,
          num_days: Number(autoDays),
          radius_km: 120,
          strategy: 'consensus',
          save_to_itinerary: true,
        });
      }

      setShowCreateModal(false);
      setTitle('');
      setDescription('');
      setStartDate('');
      setEndDate('');
      setAutoCity('');
      navigate(`/trips/${newTripId}`);
    } catch (err) {
      setModalError(extractApiError(err, 'Could not create trip.'));
    } finally {
      setCreating(false);
    }
  };

  const handleJoinTrip = async (e) => {
    e.preventDefault();
    setModalError('');
    setJoining(true);
    try {
      const res = await apiClient.post('/trips/join', { invite_code: inviteCode.trim() });
      setShowJoinModal(false);
      setInviteCode('');
      navigate(`/trips/${res.data.id}`);
    } catch (err) {
      setModalError(extractApiError(err, 'Invalid invite code or already a member.'));
    } finally {
      setJoining(false);
    }
  };

  return (
    <Layout>
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">Your Group Trips</h1>
          <p className="text-sm text-stone-500 mt-1">
            Plan a new itinerary across India or join friends with an invite code.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setModalError('');
              setShowJoinModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-sm transition cursor-pointer"
          >
            <KeyRound className="h-4 w-4 text-teal-700" />
            Join with Code
          </button>

          <button
            onClick={() => {
              setModalError('');
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm shadow-xs transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Plan a Trip
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Trips Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-white border border-stone-200 p-6 animate-pulse">
              <div className="h-5 w-2/3 bg-stone-200 rounded mb-3" />
              <div className="h-4 w-full bg-stone-100 rounded mb-2" />
              <div className="h-4 w-1/2 bg-stone-100 rounded" />
            </div>
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-teal-50 text-teal-700 items-center justify-center mb-4">
            <Compass className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-semibold text-stone-900">No trips planned yet</h3>
          <p className="text-sm text-stone-500 max-w-md mx-auto mt-1 mb-6">
            Pick any Indian destination and number of days to get an instant route, or join an
            existing group trip.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Plan Your First Trip
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your trips..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'PLANNING', 'CONFIRMED', 'COMPLETED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-teal-700 text-white'
                      : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const q = searchQuery.trim().toLowerCase();
            const filteredTrips = trips.filter((t) => {
              const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
              const matchesQuery =
                !q ||
                t.title?.toLowerCase().includes(q) ||
                t.description?.toLowerCase().includes(q);
              return matchesStatus && matchesQuery;
            });

            if (filteredTrips.length === 0) {
              return (
                <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">
                  No trips match your current filter.
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTrips.map((trip) => (
            <Link
              key={trip.id}
              to={`/trips/${trip.id}`}
              className="group bg-white rounded-2xl border border-stone-200 hover:border-teal-400 hover:shadow-md p-6 flex flex-col justify-between transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      trip.status === 'CONFIRMED'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {trip.status}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-stone-500">{trip.user_role}</span>
                    {trip.user_role === 'OWNER' && (
                      <button
                        onClick={(e) => handleDeleteTrip(e, trip)}
                        title="Delete trip"
                        className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-stone-900 group-hover:text-teal-700 transition line-clamp-1">
                  {trip.title}
                </h3>
                <p className="text-sm text-stone-500 mt-1 line-clamp-2 min-h-[40px]">
                  {trip.description || 'Collaborative group travel workspace.'}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Users className="h-3.5 w-3.5 text-stone-400" />
                    {trip.member_count}
                  </span>
                  {trip.start_date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-stone-400" />
                      {trip.start_date}
                    </span>
                  )}
                </div>

                <button
                  onClick={(e) => handleCopyCode(e, trip.invite_code)}
                  title="Copy invite code"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-stone-100 hover:bg-stone-200 font-mono text-[11px] font-semibold text-stone-700 transition cursor-pointer"
                >
                  {copiedCode === trip.invite_code ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      {trip.invite_code}
                    </>
                  )}
                </button>
              </div>
            </Link>
                ))}
              </div>
            );
          })()}
        </>
      )}

      {/* Create Trip Modal with Optional Instant Itinerary */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-stone-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-stone-900">Plan a New Trip</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateTrip} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Trip Name *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Jaipur Winter Getaway"
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-3">
                <p className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" />
                  Quick Start: Auto-build a day-by-day plan (Optional)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={autoCity}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAutoCity(val);
                      syncDatesForQuickStart(val, autoDays);
                    }}
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value="">Choose a city (optional)</option>
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={autoDays}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      setAutoDays(d);
                      syncDatesForQuickStart(autoCity, d);
                    }}
                    disabled={!autoCity}
                    className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 10].map((d) => (
                      <option key={d} value={d}>
                        {d} {d === 1 ? 'Day' : 'Days'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional notes for your travel group..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    min={todayLocalStr()}
                    value={startDate}
                    onChange={(e) => {
                      const newStart = e.target.value;
                      setStartDate(newStart);
                      if (autoCity && newStart) {
                        syncDatesForQuickStart(autoCity, autoDays, newStart);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">End Date</label>
                  <input
                    type="date"
                    min={startDate || todayLocalStr()}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {creating ? 'Building Trip...' : autoCity ? 'Create & Build Plan' : 'Create Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Trip Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-stone-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-stone-900">Join a Group Trip</h3>
              <button
                onClick={() => setShowJoinModal(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {modalError}
              </div>
            )}

            <form onSubmit={handleJoinTrip} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Invite Code</label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="e.g., TS-7X9K2M"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <button
                type="submit"
                disabled={joining}
                className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {joining ? 'Joining...' : 'Join Trip'}
                {!joining && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
