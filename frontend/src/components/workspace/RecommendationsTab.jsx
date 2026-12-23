import React, { useEffect, useState } from 'react';
import {
  ThumbsUp,
  ThumbsDown,
  MapPin,
  Clock,
  IndianRupee,
  Star,
  CalendarPlus,
  Check,
  Filter,
  Compass,
} from 'lucide-react';
import apiClient from '../../api/client';
import PlaceDetailModal from './PlaceDetailModal';

const STRATEGIES = [
  { value: 'consensus', label: 'Fair Group Mix (Recommended)' },
  { value: 'nash', label: 'Balanced Compromise' },
  { value: 'borda', label: 'Best Group Average' },
  { value: 'least_misery', label: 'Keep Everyone Happy' },
];

export default function RecommendationsTab({ tripId, isViewer = false }) {
  const [recs, setRecs] = useState([]);
  const [tallies, setTallies] = useState({});
  const [statesList, setStatesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [addedIds, setAddedIds] = useState({});
  const [selectedDay, setSelectedDay] = useState(1);
  const [activePlaceId, setActivePlaceId] = useState(null);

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
      day_number: Number(selectedDay),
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
      <div className="bg-white rounded-2xl border border-stone-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Group Priority
              </label>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {STRATEGIES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1 flex items-center gap-1">
                <Filter className="h-3 w-3" /> State
              </label>
              <select
                value={targetState}
                onChange={(e) => setTargetState(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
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
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Max Entry Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Any fee"
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Open On Day
              </label>
              <select
                value={excludeDay}
                onChange={(e) => setExcludeDay(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Any Day</option>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(
                  (d) => (
                    <option key={d} value={d}>
                      Open on {d}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {!isViewer && (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-xs disabled:opacity-60 transition cursor-pointer shrink-0"
          >
            <Compass className="h-4 w-4" />
            {generating ? 'Finding Places...' : 'Find Top Places'}
          </button>
          )}
        </div>

        {recs.length > 0 && (
          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-end gap-2 text-xs text-stone-600">
            <span>Quick-add stops to:</span>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white font-semibold text-stone-800"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  Day {d}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Recommendations List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-white rounded-2xl border border-stone-200 animate-pulse" />
          ))}
        </div>
      ) : recs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center">
          <Compass className="h-8 w-8 text-teal-700 mx-auto mb-3" />
          <h3 className="text-base font-bold text-stone-900">Ready to find your group&apos;s top picks</h3>
          <p className="text-sm text-stone-500 max-w-md mx-auto mt-1">
            Choose an Indian state or click &ldquo;Find Top Places&rdquo; above so your group can
            vote on the best stops.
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
                className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:border-teal-300 transition"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center justify-center h-6 px-2.5 rounded-full bg-teal-700 text-white text-xs font-bold">
                      #{rec.rank}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {Math.round(rec.agreement_index * 100)}% Group Match
                    </span>
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
                      {rec.type}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rec.rating}
                    </span>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setActivePlaceId(rec.place_id)}
                      className="text-lg font-bold text-stone-900 hover:text-teal-700 hover:underline text-left cursor-pointer"
                    >
                      {rec.name}
                    </button>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-stone-400" />
                        {rec.city}, {rec.state}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IndianRupee className="h-3.5 w-3.5 text-stone-400" />
                        {rec.entrance_fee_inr === 0 ? 'Free Entry' : `₹${rec.entrance_fee_inr}`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-stone-400" />
                        {rec.time_needed_hrs} hrs
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-stone-600 bg-[#FAF8F5] p-2.5 rounded-xl border border-stone-200">
                    {rec.explanation_breakdown?.summary}
                  </p>

                  {/* Individual Member Scores */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-stone-400 uppercase">
                      Traveler Fit:
                    </span>
                    {Object.entries(indiv).map(([name, sc]) => (
                      <span
                        key={name}
                        className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-medium"
                      >
                        {name}: {Number(sc).toFixed(1)}/5
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right: Score + Vote + Itinerary Actions */}
                <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-stone-100 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-[11px] font-semibold uppercase text-stone-400">Overall Fit</p>
                    <p className="text-2xl font-extrabold text-teal-700">
                      {rec.group_score.toFixed(1)}
                      <span className="text-xs font-medium text-stone-400"> / 5.0</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => !isViewer && handleVote(rec.attraction_id, 1)}
                      disabled={isViewer}
                      title={isViewer ? 'Read-only viewer' : 'Upvote'}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                        tally.user_vote === 1
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-emerald-50'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {tally.upvotes}
                    </button>

                    <button
                      onClick={() => !isViewer && handleVote(rec.attraction_id, -1)}
                      disabled={isViewer}
                      title={isViewer ? 'Read-only viewer' : 'Veto'}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                        tally.user_vote === -1
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-rose-50'
                      }`}
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
                      {tally.downvotes}
                    </button>

                    {!isViewer && (
                    <button
                      onClick={() => handleAddToItinerary(rec.attraction_id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      {addedIds[rec.attraction_id] ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Added Day {selectedDay}
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="h-3.5 w-3.5" />
                          + Day {selectedDay}
                        </>
                      )}
                    </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PlaceDetailModal
        placeId={activePlaceId}
        onClose={() => setActivePlaceId(null)}
        defaultDay={selectedDay}
        onAddToDay={async (attrId, dayNum) => {
          await apiClient.post(`/trips/${tripId}/itinerary/items`, {
            day_number: Number(dayNum),
            attraction_id: attrId,
            sort_order: 0,
          });
        }}
      />
    </div>
  );
}
