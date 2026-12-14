import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  IndianRupee,
  MapPin,
  Plus,
  Trash2,
  Star,
  Sparkles,
  CheckCircle2,
  Navigation,
} from 'lucide-react';
import apiClient from '../../api/client';

export default function ItineraryTab({ tripId }) {
  const [days, setDays] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Auto-Plan Generator State
  const [anchorPlaceId, setAnchorPlaceId] = useState('');
  const [placeSearch, setPlaceSearch] = useState('');
  const [numDays, setNumDays] = useState(3);
  const [radiusKm, setRadiusKm] = useState(120);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [previewPlan, setPreviewPlan] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  // Manual Add Stop Form
  const [dayNumber, setDayNumber] = useState(1);
  const [selectedAttrId, setSelectedAttrId] = useState('');
  const [startTime, setStartTime] = useState('09:30');
  const [endTime, setEndTime] = useState('11:30');
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);

  const loadItinerary = async () => {
    try {
      const [itRes, attrRes] = await Promise.all([
        apiClient.get(`/trips/${tripId}/itinerary`),
        apiClient.get('/attractions', { params: { limit: 350 } }),
      ]);
      setDays(itRes.data || []);
      const allAttrs = attrRes.data || [];
      setAttractions(allAttrs);
      if (allAttrs.length > 0) {
        if (!selectedAttrId) setSelectedAttrId(allAttrs[0].id);
        if (!anchorPlaceId) setAnchorPlaceId(String(allAttrs[0].place_id));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItinerary();
  }, [tripId]);

  const filteredPlaces = placeSearch.trim()
    ? attractions.filter(
        (a) =>
          a.name.toLowerCase().includes(placeSearch.toLowerCase()) ||
          a.city.toLowerCase().includes(placeSearch.toLowerCase()) ||
          a.state.toLowerCase().includes(placeSearch.toLowerCase())
      )
    : attractions;

  const handleAutoPlan = async (saveToItinerary = false) => {
    setGeneratingPlan(true);
    setSavedNotice(false);
    try {
      const res = await apiClient.post(`/trips/${tripId}/itinerary/auto-plan`, {
        anchor_place_id: anchorPlaceId ? Number(anchorPlaceId) : null,
        num_days: Number(numDays),
        radius_km: Number(radiusKm),
        strategy: 'consensus',
        save_to_itinerary: saveToItinerary,
      });
      setPreviewPlan(res.data);
      if (saveToItinerary) {
        setSavedNotice(true);
        await loadItinerary();
        setTimeout(() => setSavedNotice(false), 3500);
      }
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!selectedAttrId) return;
    setAdding(true);
    try {
      await apiClient.post(`/trips/${tripId}/itinerary/items`, {
        day_number: Number(dayNumber),
        attraction_id: selectedAttrId,
        start_time: startTime || null,
        end_time: endTime || null,
        sort_order: 0,
        notes: notes || null,
      });
      setNotes('');
      await loadItinerary();
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    await apiClient.delete(`/trips/${tripId}/itinerary/items/${itemId}`);
    await loadItinerary();
  };

  return (
    <div className="space-y-6">
      {/* Smart Multi-Day Trip Plan Generator */}
      <div className="bg-gradient-to-br from-indigo-50 via-white to-violet-50 rounded-2xl border border-indigo-200 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              Auto-Generate Multi-Day Trip Plan
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Pick any of the 323 Indian locations and your trip duration — AI builds a complete
              day-by-day schedule with nearby attractions, timings, and ₹ INR entry fees.
            </p>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Plan saved to Trip Itinerary!
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              1. Filter &amp; Choose Destination (323 Indian Places)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={placeSearch}
                onChange={(e) => {
                  const q = e.target.value;
                  setPlaceSearch(q);
                  const firstMatch = attractions.find(
                    (a) =>
                      a.name.toLowerCase().includes(q.toLowerCase()) ||
                      a.city.toLowerCase().includes(q.toLowerCase()) ||
                      a.state.toLowerCase().includes(q.toLowerCase())
                  );
                  if (firstMatch) setAnchorPlaceId(String(firstMatch.place_id));
                }}
                placeholder="Type city or place (e.g. Jaipur, Goa)..."
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <select
                value={anchorPlaceId}
                onChange={(e) => setAnchorPlaceId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {filteredPlaces.map((a) => (
                  <option key={a.place_id} value={a.place_id}>
                    {a.name} — {a.city}, {a.state}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              2. Number of Days
            </label>
            <select
              value={numDays}
              onChange={(e) => setNumDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {[1, 2, 3, 4, 5, 6, 7, 10, 14].map((d) => (
                <option key={d} value={d}>
                  {d} {d === 1 ? 'Day' : 'Days'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              3. Radius
            </label>
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value={50}>Within 50 km</option>
              <option value={120}>Within 120 km</option>
              <option value={250}>Within 250 km</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => handleAutoPlan(false)}
            disabled={generatingPlan || !anchorPlaceId}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs disabled:opacity-60 transition cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {generatingPlan ? 'Generating Plan...' : `Generate ${numDays}-Day Plan Preview`}
          </button>

          {previewPlan && (
            <button
              type="button"
              onClick={() => handleAutoPlan(true)}
              disabled={generatingPlan}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs disabled:opacity-60 transition cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save This Plan to My Trip
            </button>
          )}
        </div>

        {/* Preview Plan Output */}
        {previewPlan && (
          <div className="mt-4 pt-4 border-t border-indigo-200/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
              <span>
                <strong>Plan Anchor:</strong> {previewPlan.anchor_name} ({previewPlan.anchor_city},{' '}
                {previewPlan.anchor_state})
              </span>
              <span className="font-semibold text-indigo-700">
                {previewPlan.num_days} Days • {previewPlan.total_stops} Stops • Est. Entry Fees: ₹
                {previewPlan.total_estimated_fee_inr.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {previewPlan.days.map((day) => (
                <div
                  key={day.day_number}
                  className="bg-white rounded-xl border border-indigo-100 p-4 space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-sm text-indigo-700">Day {day.day_number}</span>
                    <span className="text-[11px] text-slate-500">
                      {day.total_hours}h • ₹{day.total_fee_inr}
                    </span>
                  </div>

                  {day.stops.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">Free / leisure day</p>
                  ) : (
                    <div className="space-y-2">
                      {day.stops.map((s) => (
                        <div key={s.place_id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-semibold text-indigo-600">
                              {s.start_time}–{s.end_time}
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Fit {s.ai_score}/5
                            </span>
                          </div>
                          <p className="font-bold text-slate-900">{s.name}</p>
                          <p className="text-slate-500 flex items-center justify-between">
                            <span>
                              {s.city} • {s.type}
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <Navigation className="h-3 w-3" /> {s.distance_from_anchor_km} km
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Saved Trip Itinerary & Manual Stop Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Manual Schedule Form */}
        <form
          onSubmit={handleAddItem}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-600" />
            Add Individual Stop
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Day Number</label>
            <input
              type="number"
              min="1"
              max="30"
              required
              value={dayNumber}
              onChange={(e) => setDayNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Destination / Attraction
            </label>
            <select
              value={selectedAttrId}
              onChange={(e) => setSelectedAttrId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {attractions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.city}, {a.state})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Group Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Book sunrise entry online"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={adding}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
          >
            {adding ? 'Adding...' : 'Add to Saved Itinerary'}
          </button>
        </form>

        {/* Right: Saved Day-by-Day Timeline */}
        <div className="lg:col-span-2 space-y-5">
          {loading ? (
            <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ) : days.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <Calendar className="h-8 w-8 text-indigo-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">No Saved Itinerary Yet</h3>
              <p className="text-sm text-slate-500 mt-1">
                Use the Auto-Generate Multi-Day Trip Plan above and click &ldquo;Save This Plan to
                My Trip&rdquo;, or add stops individually.
              </p>
            </div>
          ) : (
            days.map((day) => (
              <div key={day.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <span className="h-7 w-7 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                      D{day.day_number}
                    </span>
                    Day {day.day_number}
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    {day.items?.length || 0} stops
                  </span>
                </div>

                {day.items?.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">No stops scheduled for this day.</p>
                ) : (
                  <div className="space-y-3">
                    {day.items.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {(item.start_time || item.end_time) && (
                              <span className="text-xs font-mono font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                                {item.start_time || '--:--'} – {item.end_time || '--:--'}
                              </span>
                            )}
                            <h4 className="font-bold text-slate-900 text-sm">
                              {item.attraction?.name || 'Attraction'}
                            </h4>
                          </div>

                          {item.attraction && (
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                {item.attraction.city}, {item.attraction.state}
                              </span>
                              <span className="inline-flex items-center gap-0.5">
                                <IndianRupee className="h-3 w-3 text-slate-400" />
                                {item.attraction.entrance_fee_inr === 0
                                  ? 'Free'
                                  : `₹${item.attraction.entrance_fee_inr}`}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                {item.attraction.time_needed_hrs}h
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {item.attraction.rating}
                              </span>
                            </div>
                          )}

                          {item.notes && (
                            <p className="text-xs text-slate-600 italic mt-1">Note: {item.notes}</p>
                          )}
                        </div>

                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          title="Remove from itinerary"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
