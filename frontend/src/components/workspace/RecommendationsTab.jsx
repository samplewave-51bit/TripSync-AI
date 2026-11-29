import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  MapPin,
  Clock,
  IndianRupee,
  Star,
  CalendarPlus,
  Check,
  Filter,
} from 'lucide-react';
import apiClient from '../../api/client';

const STRATEGIES = [
  { value: 'consensus', label: 'Consensus Blend (Recommended)', desc: '70% Borda + 30% Least Misery' },
  { value: 'nash', label: 'Nash Bargaining Product', desc: 'Geometric mean balancing fairness' },
  { value: 'borda', label: 'Borda Utilitarian Mean', desc: 'Maximizes total group average' },
  { value: 'least_misery', label: 'Least Misery (Egalitarian)', desc: 'Protects most dissatisfied member' },
];

export default function RecommendationsTab({ tripId }) {
  const [recs, setRecs] = useState([]);
  const [tallies, setTallies] = useState({});
  const [statesList, setStatesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [addedIds, setAddedIds] = useState({});

  // Generation Controls
  const [strategy, setStrategy] = useState('consensus');
  const [targetState, setTargetState] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [excludeDay, setExcludeDay] = useState('');

  const loadData = async () => {
    try {
      const [recRes, voteRes, filterRes] = await Promise.all([
        apiClient.get(`/trips/${tripId}/recommendations`),
        apiClient.get(`/trips/${tripId}/votes`),
        apiClient.get('/attractions/filters'),
      ]);
      setRecs(recRes.data);
      const tallyMap = {};
      voteRes.data.forEach((v) => {
        tallyMap[v.target_id] = v;
      });
      setTallies(tallyMap);
      setStatesList(filterRes.data.states || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tripId]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const payload = {
        strategy,
        top_k: 10,
        target_states: targetState ? [targetState] : null,
        max_entrance_fee_inr: maxFee !== '' ? Number(maxFee) : null,
        exclude_weekly_off: excludeDay || null,
      };
      const res = await apiClient.post(`/trips/${tripId}/recommendations/generate`, payload);
      setRecs(res.data);
    } finally {
      setGenerating(false);
    }
  };

  const handleVote = async (attractionId, value) => {
    const current = tallies[attractionId]?.user_vote;
    const nextVote = current === value ? 0 : value;
    const res = await apiClient.post(`/trips/${tripId}/votes`, {
      target_type: 'ATTRACTION',
      target_id: attractionId,
      vote_value: nextVote,
    });
    setTallies((prev) => ({ ...prev, [attractionId]: res.data }));
  };

  const handleAddToItinerary = async (attractionId) => {
    await apiClient.post(`/trips/${tripId}/itinerary/items`, {
      day_number: 1,
      attraction_id: attractionId,
      sort_order: 0,
    });
    setAddedIds((prev) => ({ ...prev, [attractionId]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [attractionId]: false }));
    }, 2500);
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Social Choice Strategy
              </label>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {STRATEGIES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                <Filter className="h-3 w-3" /> State Filter
              </label>
              <select
                value={targetState}
                onChange={(e) => setTargetState(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Indian States</option>
                {statesList.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Max Entry Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Any fee"
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Open On Day
              </label>
              <select
                value={excludeDay}
                onChange={(e) => setExcludeDay(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Any Day</option>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(
                  (d) => (
                    <option key={d} value={d}>
                      Exclude {d} Off
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition cursor-pointer shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            {generating ? 'Running AI Engine...' : 'Generate AI Picks'}
          </button>
        </div>
      </div>

      {/* Recommendations List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : recs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Sparkles className="h-8 w-8 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No AI Recommendations Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-5">
            Click &ldquo;Generate AI Picks&rdquo; above to run our Social Choice ML engine across
            your group&apos;s preferences and 323 Indian destinations.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {recs.map((rec) => {
            const tally = tallies[rec.attraction_id] || {
              upvotes: 0,
              downvotes: 0,
              net_score: 0,
              user_vote: 0,
            };
            const indiv = rec.explanation_breakdown?.individual_scores || {};

            return (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:border-indigo-200 transition"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center justify-center h-6 px-2.5 rounded-full bg-indigo-600 text-white text-xs font-bold">
                      #{rec.rank}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {Math.round(rec.agreement_index * 100)}% Consensus
                    </span>
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {rec.type}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rec.rating}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{rec.name}</h3>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {rec.city}, {rec.state}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                        {rec.entrance_fee_inr === 0 ? 'Free Entry' : `₹${rec.entrance_fee_inr}`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {rec.time_needed_hrs} hrs
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {rec.explanation_breakdown?.summary}
                  </p>

                  {/* Individual Member Scores */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase">
                      Member Fit:
                    </span>
                    {Object.entries(indiv).map(([name, sc]) => (
                      <span
                        key={name}
                        className="text-[11px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium"
                      >
                        {name}: {Number(sc).toFixed(2)}/5
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right: Score + Vote + Itinerary Actions */}
                <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-[11px] font-semibold uppercase text-slate-400">Group Score</p>
                    <p className="text-2xl font-extrabold text-indigo-600">
                      {rec.group_score.toFixed(2)}
                      <span className="text-xs font-medium text-slate-400"> / 5.0</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleVote(rec.attraction_id, 1)}
                      title="Upvote"
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        tally.user_vote === 1
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {tally.upvotes}
                    </button>

                    <button
                      onClick={() => handleVote(rec.attraction_id, -1)}
                      title="Veto"
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        tally.user_vote === -1
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-rose-50'
                      }`}
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
                      {tally.downvotes}
                    </button>

                    <button
                      onClick={() => handleAddToItinerary(rec.attraction_id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      {addedIds[rec.attraction_id] ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Added Day 1
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="h-3.5 w-3.5" />
                          + Day 1
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
