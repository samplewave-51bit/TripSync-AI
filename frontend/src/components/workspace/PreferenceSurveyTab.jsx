import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save, Sliders, Users, IndianRupee, Gauge } from 'lucide-react';
import apiClient from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const THEME_LABELS = [
  { key: 'culture', label: 'Culture & Heritage', desc: 'Forts, palaces, museums, UNESCO sites' },
  { key: 'nature', label: 'Nature & Wildlife', desc: 'National parks, lakes, waterfalls, hills' },
  { key: 'spiritual', label: 'Spiritual & Religious', desc: 'Temples, monasteries, ghats, shrines' },
  { key: 'adventure', label: 'Adventure & Outdoor', desc: 'Trekking, beaches, caves, rafting' },
  { key: 'urban', label: 'Urban & Entertainment', desc: 'Markets, gardens, amusement, food hubs' },
];

export default function PreferenceSurveyTab({ tripId }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState('');

  const [budgetMin, setBudgetMin] = useState(1000);
  const [budgetMax, setBudgetMax] = useState(15000);
  const [pace, setPace] = useState('MODERATE');
  const [dietary, setDietary] = useState('');
  const [weights, setWeights] = useState({
    culture: 0.6,
    nature: 0.6,
    spiritual: 0.3,
    adventure: 0.4,
    urban: 0.4,
  });

  const fetchSummary = async () => {
    try {
      const res = await apiClient.get(`/trips/${tripId}/preferences`);
      setSummary(res.data);

      const mine = res.data.member_preferences?.find((p) => p.user_id === user?.id);
      if (mine) {
        setBudgetMin(mine.budget_min);
        setBudgetMax(mine.budget_max);
        setPace(mine.pace_preference);
        setDietary(mine.dietary_restrictions || '');
        if (mine.category_weights) {
          setWeights((prev) => ({ ...prev, ...mine.category_weights }));
        }
      }
    } catch {
      setError('Could not load group preferences.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [tripId]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSavedBanner(false);
    if (Number(budgetMax) < Number(budgetMin)) {
      setError('Maximum budget must be greater than or equal to minimum budget.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.put(`/trips/${tripId}/preferences`, {
        budget_min: Number(budgetMin),
        budget_max: Number(budgetMax),
        pace_preference: pace,
        category_weights: weights,
        dietary_restrictions: dietary || null,
      });
      setSavedBanner(true);
      await fetchSummary();
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="bg-white rounded-2xl border border-slate-200 p-8 animate-pulse h-64" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Personal Preference Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="h-5 w-5 text-indigo-600" />
              Your Travel Preferences
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust your interest weights so the AI can balance everyone&apos;s wishes fairly.
            </p>
          </div>
          {savedBanner && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              Saved!
            </span>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* 5D Thematic Sliders */}
        <div className="space-y-4">
          {THEME_LABELS.map(({ key, label, desc }) => (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-slate-800">{label}</span>
                  <span className="hidden sm:inline text-xs text-slate-400 ml-2">— {desc}</span>
                </div>
                <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                  {Math.round((weights[key] ?? 0.2) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={weights[key] ?? 0.2}
                onChange={(e) =>
                  setWeights((prev) => ({ ...prev, [key]: parseFloat(e.target.value) }))
                }
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>
          ))}
        </div>

        {/* Budget & Pacing */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
              Min Budget (₹)
            </label>
            <input
              type="number"
              min="0"
              step="500"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
              Max Budget (₹)
            </label>
            <input
              type="number"
              min="0"
              step="500"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Gauge className="h-3.5 w-3.5 text-slate-400" />
              Travel Pace
            </label>
            <select
              value={pace}
              onChange={(e) => setPace(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="FAST">Fast (Quick Stops)</option>
              <option value="MODERATE">Moderate (Balanced)</option>
              <option value="SLOW">Slow (Deep Exploration)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Dietary / Accessibility Notes (Optional)
          </label>
          <input
            type="text"
            value={dietary}
            onChange={(e) => setDietary(e.target.value)}
            placeholder="e.g., Vegetarian, Jain food preferred, Wheelchair accessible"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Right: Live Group Consensus Pulse */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 h-fit">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Users className="h-5 w-5 text-indigo-600" />
          Group Survey Pulse
        </h3>

        {summary && (
          <>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
                <span>Survey Completion</span>
                <span>
                  {summary.submitted_count} / {summary.total_members} members (
                  {summary.completion_rate_pct}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all"
                  style={{ width: `${summary.completion_rate_pct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-slate-500">Avg Budget Range</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  ₹{Math.round(summary.avg_budget_min).toLocaleString('en-IN')} – ₹
                  {Math.round(summary.avg_budget_max).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-slate-500">Dominant Pace</p>
                <p className="font-bold text-slate-900 mt-0.5">{summary.dominant_pace}</p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Group Mean Thematic Profile
              </p>
              {THEME_LABELS.map(({ key, label }) => {
                const val = summary.avg_category_weights?.[key] ?? 0.2;
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">{label}</span>
                      <span className="font-mono text-slate-500">{Math.round(val * 100)}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-violet-500 rounded-full"
                        style={{ width: `${Math.min(100, val * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
