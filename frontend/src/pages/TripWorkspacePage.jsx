import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Copy,
  Check,
  Users,
  Sliders,
  Sparkles,
  Compass,
  Map as MapIcon,
  ListChecks,
  Wallet,
  Trash2,
} from 'lucide-react';
import apiClient from '../api/client';
import Layout from '../components/Layout';
import PreferenceSurveyTab from '../components/workspace/PreferenceSurveyTab';
import RecommendationsTab from '../components/workspace/RecommendationsTab';
import AttractionsExplorerTab from '../components/workspace/AttractionsExplorerTab';
import MapTab from '../components/workspace/MapTab';
import ItineraryTab from '../components/workspace/ItineraryTab';
import BudgetTab from '../components/workspace/BudgetTab';

const TABS = [
  { id: 'preferences', label: 'Preference Survey', icon: Sliders },
  { id: 'recommendations', label: 'AI Recommendations', icon: Sparkles },
  { id: 'map', label: 'India Map', icon: MapIcon },
  { id: 'itinerary', label: 'Itinerary', icon: ListChecks },
  { id: 'budget', label: 'Budget (₹)', icon: Wallet },
  { id: 'explore', label: 'Explore 323 Places', icon: Compass },
];

export default function TripWorkspacePage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState('preferences');

  useEffect(() => {
    async function loadTrip() {
      try {
        const res = await apiClient.get(`/trips/${tripId}`);
        setTrip(res.data);
      } finally {
        setLoading(false);
      }
    }
    loadTrip();
  }, [tripId]);

  const copyInvite = () => {
    if (!trip) return;
    navigator.clipboard.writeText(trip.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Trips
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 animate-pulse">
          <div className="h-7 w-1/3 bg-slate-200 rounded mb-4" />
          <div className="h-4 w-2/3 bg-slate-100 rounded" />
        </div>
      ) : !trip ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-600">
          Trip workspace not found or you do not have access.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Workspace Header */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {trip.status}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  {trip.members?.length || 0} members
                </span>
                {trip.start_date && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {trip.start_date} {trip.end_date ? `→ ${trip.end_date}` : ''}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-slate-900">{trip.title}</h1>
              {trip.description && <p className="text-sm text-slate-500 mt-1">{trip.description}</p>}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={copyInvite}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-mono font-semibold transition cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {trip.invite_code}
              </button>

              {trip.user_role === 'OWNER' && (
                <button
                  onClick={handleDeleteTrip}
                  disabled={deleting}
                  title="Delete trip"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Content */}
          {activeTab === 'preferences' && <PreferenceSurveyTab tripId={tripId} />}
          {activeTab === 'recommendations' && <RecommendationsTab tripId={tripId} />}
          {activeTab === 'map' && <MapTab tripId={tripId} />}
          {activeTab === 'itinerary' && <ItineraryTab tripId={tripId} />}
          {activeTab === 'budget' && <BudgetTab tripId={tripId} />}
          {activeTab === 'explore' && <AttractionsExplorerTab tripId={tripId} />}
        </div>
      )}
    </Layout>
  );
}
