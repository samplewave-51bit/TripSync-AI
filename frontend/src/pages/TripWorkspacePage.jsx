import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Copy,
  Check,
  Users,
  Sliders,
  Compass,
  Map as MapIcon,
  ListChecks,
  Wallet,
  Trash2,
  Edit3,
  Eye,
  Download,
  Star,
  X,
  Share2,
} from 'lucide-react';
import apiClient, { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import MembersModal from '../components/workspace/MembersModal';
const PreferenceSurveyTab = lazy(() => import('../components/workspace/PreferenceSurveyTab'));
const RecommendationsTab = lazy(() => import('../components/workspace/RecommendationsTab'));
const AttractionsExplorerTab = lazy(() => import('../components/workspace/AttractionsExplorerTab'));
const MapTab = lazy(() => import('../components/workspace/MapTab'));
const ItineraryTab = lazy(() => import('../components/workspace/ItineraryTab'));
const BudgetTab = lazy(() => import('../components/workspace/BudgetTab'));

const TABS = [
  { id: 'itinerary', label: 'Itinerary & Plan', icon: ListChecks },
  { id: 'recommendations', label: 'Top Picks & Voting', icon: Star },
  { id: 'map', label: 'Route Map', icon: MapIcon },
  { id: 'preferences', label: 'Group Preferences', icon: Sliders },
  { id: 'budget', label: 'Budget (₹)', icon: Wallet },
  { id: 'explore', label: 'Explore India', icon: Compass },
];

export default function TripWorkspacePage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState('itinerary');
  const [showMembers, setShowMembers] = useState(false);

  // Edit Trip Modal
  const [showEdit, setShowEdit] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editDays, setEditDays] = useState(3);
  const [editStatus, setEditStatus] = useState('PLANNING');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadTrip = async () => {
    try {
      const res = await apiClient.get(`/trips/${tripId}`);
      setTrip(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrip();
  }, [tripId]);

  const copyInvite = () => {
    if (!trip) return;
    const msg = `Join my trip "${trip.title}" on TripSync! Use invite code: ${trip.invite_code}`;
    navigator.clipboard.writeText(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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

  const diffDaysUTC = (startStr, endStr) => {
    const [sy, sm, sd] = startStr.split('-').map(Number);
    const [ey, em, ed] = endStr.split('-').map(Number);
    return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / (1000 * 60 * 60 * 24));
  };

  const syncEditDates = (daysVal, baseStart = editStart) => {
    const startStr = baseStart || todayLocalStr();
    setEditStart(startStr);
    setEditEnd(addDaysToDateStr(startStr, Number(daysVal)));
  };

  const openEditModal = () => {
    if (!trip) return;
    setEditTitle(trip.title);
    setEditDesc(trip.description || '');
    setEditStart(trip.start_date || '');
    setEditEnd(trip.end_date || '');
    if (trip.start_date && trip.end_date) {
      const diff = diffDaysUTC(trip.start_date, trip.end_date);
      setEditDays(diff >= 1 && diff <= 14 ? diff : 3);
    } else {
      setEditDays(3);
    }
    setEditStatus(trip.status);
    setEditError('');
    setShowEdit(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError('');
    const todayStr = todayLocalStr();
    const startChanged = editStart !== (trip.start_date || '');
    const endChanged = editEnd !== (trip.end_date || '');
    if (startChanged && editStart && editStart < todayStr) {
      setEditError('Start date cannot be in the past.');
      return;
    }
    if (endChanged && editEnd && editEnd < todayStr) {
      setEditError('End date cannot be in the past.');
      return;
    }
    if (editStart && editEnd && editEnd < editStart) {
      setEditError('End date must be on or after start date.');
      return;
    }
    setSavingEdit(true);
    try {
      await apiClient.put(`/trips/${trip.id}`, {
        title: editTitle,
        description: editDesc || null,
        start_date: editStart || null,
        end_date: editEnd || null,
        status: editStatus,
      });
      setShowEdit(false);
      await loadTrip();
    } catch (err) {
      setEditError(extractApiError(err, 'Could not save trip changes.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExportTrip = async () => {
    if (!trip) return;
    try {
      const res = await apiClient.get(`/trips/${trip.id}/export`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trip';
      a.href = url;
      a.download = `tripsync-${slug}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // ignore download cancellation
    }
  };

  const handleDeleteTrip = async () => {
    if (!trip) return;
    if (!window.confirm(`Delete "${trip.title}" permanently? This cannot be undone.`)) {
      return;
    }
    setDeleting(true);
    try {
      await apiClient.delete(`/trips/${trip.id}`);
      navigate('/dashboard');
    } catch {
      setDeleting(false);
    }
  };

  return (
    <Layout>
      <div className="mb-5">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Trips
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 animate-pulse">
          <div className="h-7 w-1/3 bg-stone-200 rounded mb-4" />
          <div className="h-4 w-2/3 bg-stone-100 rounded" />
        </div>
      ) : !trip ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-stone-600">
          Trip workspace not found or you do not have access.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Workspace Header */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <span
                  className={`text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    trip.status === 'CONFIRMED'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {trip.status}
                </span>
                <button
                  type="button"
                  onClick={() => setShowMembers(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-0.5 rounded-full transition cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5" />
                  {trip.members?.length || 0} {trip.members?.length === 1 ? 'traveler' : 'travelers'}
                </button>
                {trip.user_role === 'VIEWER' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-300">
                    <Eye className="h-3.5 w-3.5" />
                    Read-Only Viewer
                  </span>
                )}
                {trip.start_date && (
                  <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {trip.start_date} {trip.end_date ? `→ ${trip.end_date}` : ''}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-stone-900">{trip.title}</h1>
              {trip.description && <p className="text-sm text-stone-500 mt-1">{trip.description}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 print:hidden">
              <button
                onClick={copyInvite}
                title="Copy WhatsApp invite message"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-sm font-semibold transition cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
                {copied ? 'Invite Copied!' : `Invite: ${trip.invite_code}`}
              </button>

              <button
                onClick={handleExportTrip}
                title="Download full trip plan (JSON)"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-sm font-semibold transition cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Export
              </button>

              {(trip.user_role === 'OWNER' || trip.user_role === 'EDITOR') && (
                <button
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-sm font-semibold transition cursor-pointer"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit
                </button>
              )}

              {trip.user_role === 'OWNER' && (
                <button
                  onClick={handleDeleteTrip}
                  disabled={deleting}
                  title="Delete trip"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3 print:hidden">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Content */}
          <Suspense
            fallback={
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
                Loading workspace tab...
              </div>
            }
          >
            {activeTab === 'itinerary' && (
              <ItineraryTab tripId={tripId} trip={trip} isViewer={trip.user_role === 'VIEWER'} onSwitchTab={setActiveTab} />
            )}
            {activeTab === 'recommendations' && (
              <RecommendationsTab tripId={tripId} isViewer={trip.user_role === 'VIEWER'} />
            )}
            {activeTab === 'map' && <MapTab tripId={tripId} />}
            {activeTab === 'preferences' && <PreferenceSurveyTab tripId={tripId} />}
            {activeTab === 'budget' && <BudgetTab tripId={tripId} isViewer={trip.user_role === 'VIEWER'} />}
            {activeTab === 'explore' && <AttractionsExplorerTab tripId={tripId} />}
          </Suspense>
        </div>
      )}

      {/* Members & Roles Modal */}
      {showMembers && trip && (
        <MembersModal
          trip={trip}
          currentUserId={user?.id}
          onClose={() => setShowMembers(false)}
          onUpdated={loadTrip}
          onLeftTrip={() => navigate('/dashboard')}
        />
      )}

      {/* Edit Trip Modal */}
      {showEdit && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-stone-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-stone-900">Edit Trip Details</h3>
              <button
                onClick={() => setShowEdit(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {editError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {editError}
              </div>
            )}
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Trip Name</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">Days</label>
                  <select
                    value={editDays}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      setEditDays(d);
                      syncEditDates(d);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 10, 14].map((d) => (
                      <option key={d} value={d}>
                        {d} {d === 1 ? 'Day' : 'Days'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">Start Date</label>
                  <input
                    type="date"
                    min={todayLocalStr()}
                    value={editStart}
                    onChange={(e) => {
                      const newStart = e.target.value;
                      setEditStart(newStart);
                      if (newStart) {
                        syncEditDates(editDays, newStart);
                      }
                    }}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">End Date</label>
                  <input
                    type="date"
                    min={editStart || todayLocalStr()}
                    value={editEnd}
                    onChange={(e) => {
                      const newEnd = e.target.value;
                      setEditEnd(newEnd);
                      if (editStart && newEnd && newEnd >= editStart) {
                        const diff = diffDaysUTC(editStart, newEnd);
                        if (diff >= 1 && diff <= 14) setEditDays(diff);
                      }
                    }}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="PLANNING">Planning</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEdit(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
