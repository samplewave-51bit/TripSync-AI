import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  IndianRupee,
  MapPin,
  Plus,
  Trash2,
  Star,
  Compass,
  CheckCircle2,
  Navigation,
  Share2,
  Printer,
  Wallet,
  Check,
  Edit3,
  X,
} from 'lucide-react';
import apiClient from '../../api/client';
import PlaceDetailModal from './PlaceDetailModal';

export default function ItineraryTab({ tripId, trip, isViewer = false }) {
  const [days, setDays] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const initializedTripRef = useRef(null);

  // City-First Multi-Day Trip Plan Generator State
  const [selectedCity, setSelectedCity] = useState('');
  const [anchorPlaceId, setAnchorPlaceId] = useState('');
  const [numDays, setNumDays] = useState(3);
  const [radiusKm, setRadiusKm] = useState(120);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [previewPlan, setPreviewPlan] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  // Share / Sync Feedback
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [syncedBudget, setSyncedBudget] = useState(false);

  // Inline Add Stop inside a specific Day card
  const [addingDayNum, setAddingDayNum] = useState(null);
  const [inlineCityFilter, setInlineCityFilter] = useState('');
  const [inlineAttrId, setInlineAttrId] = useState('');
  const [inlineStart, setInlineStart] = useState('09:30');
  const [inlineEnd, setInlineEnd] = useState('11:30');
  const [inlineNotes, setInlineNotes] = useState('');
  const [savingInline, setSavingInline] = useState(false);

  // Inline Edit Stop inside a Day card
  const [editingItem, setEditingItem] = useState(null);
  const [editDayNum, setEditDayNum] = useState(1);
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Rich Place Details Modal
  const [activePlaceId, setActivePlaceId] = useState(null);

  const loadItinerary = async () => {
    try {
      const [itRes, attrRes, filterRes] = await Promise.all([
        apiClient.get(`/trips/${tripId}/itinerary`),
        apiClient.get('/attractions', { params: { limit: 350 } }),
        apiClient.get('/attractions/filters'),
      ]);
      const loadedDays = itRes.data || [];
      setDays(loadedDays);
      const allAttrs = attrRes.data || [];
      setAttractions(allAttrs);
      const cityList = filterRes.data?.cities || [];
      setCities(cityList);

      if (initializedTripRef.current !== tripId) {
        // 1. Prefer the dominant city from existing itinerary stops
        const cityCounts = {};
        for (const day of loadedDays) {
          for (const item of day.items || []) {
            const c = item.attraction?.city;
            if (c) cityCounts[c] = (cityCounts[c] || 0) + 1;
          }
        }
        let inferredCity = Object.entries(cityCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
        if (inferredCity && !cityList.includes(inferredCity)) {
          inferredCity = cityList.find((c) => c.toLowerCase() === inferredCity.toLowerCase()) || '';
        }

        // 2. Otherwise match trip title/description against known cities
        if (!inferredCity && trip) {
          const haystack = `${trip.title || ''} ${trip.description || ''}`.toLowerCase();
          inferredCity =
            cityList.find((c) => new RegExp(`\\b${c.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(haystack)) ||
            '';
        }

        // 3. Fallback to Jaipur or first available city
        const defaultCity = inferredCity || (cityList.includes('Jaipur') ? 'Jaipur' : cityList[0] || '');
        if (defaultCity) setSelectedCity(defaultCity);

        if (loadedDays.length > 0) {
          setNumDays(loadedDays.length);
        }
        initializedTripRef.current = tripId;
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItinerary();
  }, [tripId]);

  // Attractions matching selectedCity in generator
  const cityAttractions = selectedCity
    ? attractions.filter((a) => a.city.toLowerCase() === selectedCity.toLowerCase())
    : attractions;

  useEffect(() => {
    if (cityAttractions.length > 0) {
      const stillValid = cityAttractions.some((a) => String(a.place_id) === String(anchorPlaceId));
      if (!stillValid) {
        setAnchorPlaceId(String(cityAttractions[0].place_id));
      }
    } else {
      setAnchorPlaceId('');
    }
  }, [selectedCity, attractions]);

  const handleAutoPlan = async (saveToItinerary = false) => {
    setGeneratingPlan(true);
    setSavedNotice(false);
    try {
      const res = await apiClient.post(`/trips/${tripId}/itinerary/auto-plan`, {
        anchor_place_id: anchorPlaceId ? Number(anchorPlaceId) : null,
        target_city: selectedCity || null,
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

  const openInlineAdd = (dayNum) => {
    setAddingDayNum(dayNum);
    const defaultFilter = selectedCity || '';
    setInlineCityFilter(defaultFilter);
    const pool = defaultFilter
      ? attractions.filter((a) => a.city.toLowerCase() === defaultFilter.toLowerCase())
      : attractions;
    setInlineAttrId(pool[0]?.id || attractions[0]?.id || '');
    setInlineStart('10:00');
    setInlineEnd('12:00');
    setInlineNotes('');
  };

  const inlinePool = inlineCityFilter
    ? attractions.filter((a) => a.city.toLowerCase() === inlineCityFilter.toLowerCase())
    : attractions;

  const handleInlineAddSubmit = async (e, dayNum) => {
    e.preventDefault();
    if (!inlineAttrId) return;
    setSavingInline(true);
    try {
      await apiClient.post(`/trips/${tripId}/itinerary/items`, {
        day_number: dayNum,
        attraction_id: inlineAttrId,
        start_time: inlineStart || null,
        end_time: inlineEnd || null,
        sort_order: 0,
        notes: inlineNotes || null,
      });
      setAddingDayNum(null);
      await loadItinerary();
    } finally {
      setSavingInline(false);
    }
  };

  const startEditItem = (item, currentDayNum) => {
    setEditingItem(item);
    setEditDayNum(currentDayNum);
    setEditStart(item.start_time || '');
    setEditEnd(item.end_time || '');
    setEditNotes(item.notes || '');
  };

  const handleSaveEditItem = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    await apiClient.put(`/trips/${tripId}/itinerary/items/${editingItem.id}`, {
      day_number: Number(editDayNum),
      start_time: editStart || null,
      end_time: editEnd || null,
      notes: editNotes,
    });
    setEditingItem(null);
    await loadItinerary();
  };

  const handleDeleteItem = async (itemId) => {
    await apiClient.delete(`/trips/${tripId}/itinerary/items/${itemId}`);
    await loadItinerary();
  };

  const handleAddStopDirect = async (attractionId, dayNum) => {
    await apiClient.post(`/trips/${tripId}/itinerary/items`, {
      day_number: Number(dayNum),
      attraction_id: attractionId,
      sort_order: 0,
    });
    await loadItinerary();
  };

  const handleCopyWhatsApp = () => {
    if (!days.length) return;
    const lines = ['*TripSync Itinerary* 🇮🇳', ''];
    days.forEach((d) => {
      lines.push(`*Day ${d.day_number}*`);
      d.items?.forEach((item) => {
        const time = item.start_time ? `${item.start_time} ` : '';
        const fee = item.attraction?.entrance_fee_inr
          ? ` (₹${item.attraction.entrance_fee_inr})`
          : ' (Free)';
        lines.push(`• ${time}${item.attraction?.name || 'Stop'} — ${item.attraction?.city || ''}${fee}`);
      });
      lines.push('');
    });
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedWhatsapp(true);
    setTimeout(() => setCopiedWhatsapp(false), 2500);
  };

  const handleSyncFeesToBudget = async () => {
    let totalEntryFees = 0;
    let stopCount = 0;
    days.forEach((d) => {
      d.items?.forEach((item) => {
        if (item.attraction?.entrance_fee_inr) {
          totalEntryFees += Number(item.attraction.entrance_fee_inr);
        }
        stopCount += 1;
      });
    });
    if (stopCount === 0) return;
    await apiClient.post(`/trips/${tripId}/budget`, {
      category: 'Activities',
      title: `Sightseeing Entry Tickets (${stopCount} stops)`,
      estimated_cost: totalEntryFees,
      actual_cost: 0,
      split_method: 'EQUAL',
    });
    setSyncedBudget(true);
    setTimeout(() => setSyncedBudget(false), 3000);
  };

  const nextDayNumber = days.length > 0 ? Math.max(...days.map((d) => d.day_number)) + 1 : 1;

  return (
    <div className="space-y-6">
      {/* City-First Multi-Day Trip Plan Generator */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <Compass className="h-5 w-5 text-teal-700" />
              Plan Your Trip by City
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Start by picking a city in India and how many days you&apos;re staying. Click any
              landmark name to see photos and visitor tips.
            </p>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Saved to your trip planner!
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              1. Choose City
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              2. Starting Landmark
            </label>
            <select
              value={anchorPlaceId}
              onChange={(e) => setAnchorPlaceId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {cityAttractions.map((a) => (
                <option key={a.place_id} value={a.place_id}>
                  {a.name} ({a.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              3. Number of Days
            </label>
            <select
              value={numDays}
              onChange={(e) => setNumDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {Array.from(new Set([1, 2, 3, 4, 5, 6, 7, 10, 14, numDays]))
                .sort((a, b) => a - b)
                .map((d) => (
                  <option key={d} value={d}>
                    {d} {d === 1 ? 'Day' : 'Days'}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              4. Nearby Radius
            </label>
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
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
            disabled={generatingPlan || (!anchorPlaceId && !selectedCity)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-xs disabled:opacity-60 transition cursor-pointer"
          >
            <Compass className="h-4 w-4" />
            {generatingPlan ? 'Building Plan...' : `Build ${numDays}-Day ${selectedCity || 'India'} Plan`}
          </button>

          {previewPlan && !isViewer && (
            <button
              type="button"
              onClick={() => handleAutoPlan(true)}
              disabled={generatingPlan}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-xs disabled:opacity-60 transition cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save Plan to Editable Itinerary
            </button>
          )}
        </div>

        {/* Preview Plan Output */}
        {previewPlan && (
          <div className="mt-4 pt-4 border-t border-stone-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-700">
              <span>
                <strong>Starting at:</strong> {previewPlan.anchor_name} ({previewPlan.anchor_city},{' '}
                {previewPlan.anchor_state})
              </span>
              <span className="font-semibold text-teal-800">
                {previewPlan.num_days} Days • {previewPlan.total_stops} Stops • Est. Tickets: ₹
                {previewPlan.total_estimated_fee_inr.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {previewPlan.days.map((day) => (
                <div
                  key={day.day_number}
                  className="bg-[#FAF8F5] rounded-xl border border-stone-200 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                    <span className="font-bold text-sm text-teal-800">Day {day.day_number}</span>
                    <span className="text-[11px] text-stone-500">
                      {day.total_hours}h • ₹{day.total_fee_inr}
                    </span>
                  </div>

                  {day.stops.length === 0 ? (
                    <p className="text-xs text-stone-400 italic">Free / leisure day</p>
                  ) : (
                    <div className="space-y-2">
                      {day.stops.map((s) => (
                        <div key={s.place_id} className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-semibold text-teal-700">
                              {s.start_time}–{s.end_time}
                            </span>
                            <span className="text-[11px] font-semibold text-amber-700">
                              ★ {s.rating}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActivePlaceId(s.place_id)}
                            className="font-bold text-stone-900 hover:text-teal-700 hover:underline text-left cursor-pointer"
                          >
                            {s.name}
                          </button>
                          <p className="text-stone-500 flex items-center justify-between">
                            <span>
                              {s.city} • {s.entrance_fee_inr === 0 ? 'Free' : `₹${s.entrance_fee_inr}`}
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

      {/* Saved Editable Daily Planner */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-stone-900">Your Daily Planner</h3>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {!isViewer && (
            <button
              onClick={() => openInlineAdd(nextDayNumber)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Day {nextDayNumber}
            </button>
            )}

            {days.length > 0 && (
              <>
                {!isViewer && (
                <button
                  onClick={handleSyncFeesToBudget}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-xs font-semibold text-stone-700 transition cursor-pointer"
                >
                  {syncedBudget ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Wallet className="h-3.5 w-3.5 text-teal-700" />}
                  {syncedBudget ? 'Entry Fees Added!' : 'Sync Fees to Budget'}
                </button>
                )}
                <button
                  onClick={handleCopyWhatsApp}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-xs font-semibold text-stone-700 transition cursor-pointer"
                >
                  {copiedWhatsapp ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5 text-teal-700" />}
                  {copiedWhatsapp ? 'Copied!' : 'Copy for WhatsApp'}
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-xs font-semibold text-stone-700 transition cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-stone-600" />
                  Print / PDF
                </button>
              </>
            )}
          </div>
        </div>

        {/* Inline form when adding a brand new Day */}
        {addingDayNum === nextDayNumber && (
          <div className="bg-white rounded-2xl border-2 border-teal-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-teal-800">Add First Stop to Day {nextDayNumber}</h4>
              <button onClick={() => setAddingDayNum(null)} className="text-stone-400 hover:text-stone-600 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => handleInlineAddSubmit(e, nextDayNumber)} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">City Filter</label>
                <select
                  value={inlineCityFilter}
                  onChange={(e) => {
                    const c = e.target.value;
                    setInlineCityFilter(c);
                    const p = c ? attractions.filter((a) => a.city.toLowerCase() === c.toLowerCase()) : attractions;
                    if (p[0]) setInlineAttrId(p[0].id);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-xs bg-white"
                >
                  <option value="">All Cities</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">Place</label>
                <select
                  value={inlineAttrId}
                  onChange={(e) => setInlineAttrId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-xs bg-white"
                >
                  {inlinePool.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.city})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">Start</label>
                  <input type="time" value={inlineStart} onChange={(e) => setInlineStart(e.target.value)} className="w-full px-2 py-2 rounded-xl border border-stone-300 text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">End</label>
                  <input type="time" value={inlineEnd} onChange={(e) => setInlineEnd(e.target.value)} className="w-full px-2 py-2 rounded-xl border border-stone-300 text-xs" />
                </div>
              </div>
              <button type="submit" disabled={savingInline} className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold cursor-pointer">
                {savingInline ? 'Adding...' : 'Add Stop'}
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <div className="h-48 bg-white rounded-2xl border border-stone-200 animate-pulse" />
        ) : days.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center">
            <Calendar className="h-8 w-8 text-teal-700 mx-auto mb-3" />
            <h3 className="text-base font-bold text-stone-900">Your daily planner is empty</h3>
            <p className="text-sm text-stone-500 mt-1">
              Choose a city above (like Jaipur) and click &ldquo;Build Plan&rdquo; → &ldquo;Save
              Plan to Editable Itinerary&rdquo;, or click &ldquo;Add Day 1&rdquo; to start manually.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {days.map((day) => {
              const dayHours = day.items?.reduce((acc, it) => acc + (it.attraction?.time_needed_hrs || 0), 0) || 0;
              const dayFees = day.items?.reduce((acc, it) => acc + (it.attraction?.entrance_fee_inr || 0), 0) || 0;

              return (
                <div key={day.id} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 print:break-inside-avoid print:shadow-none">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                      <span className="h-7 w-7 rounded-lg bg-teal-700 text-white text-xs font-bold flex items-center justify-center">
                        D{day.day_number}
                      </span>
                      Day {day.day_number}
                      <span className="text-xs font-normal text-stone-500 ml-1">
                        ({day.items?.length || 0} stops • {dayHours.toFixed(1)}h • ₹{dayFees.toLocaleString('en-IN')})
                      </span>
                    </h3>

                    {!isViewer && (
                    <button
                      onClick={() => openInlineAdd(day.day_number)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold transition cursor-pointer print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Stop to Day {day.day_number}
                    </button>
                    )}
                  </div>

                  {/* Inline Add Form INSIDE this Day's card */}
                  {addingDayNum === day.day_number && (
                    <form
                      onSubmit={(e) => handleInlineAddSubmit(e, day.day_number)}
                      className="p-4 rounded-xl bg-teal-50/60 border border-teal-200 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-teal-900">
                          Add a stop to Day {day.day_number}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAddingDayNum(null)}
                          className="text-stone-400 hover:text-stone-700 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <select
                          value={inlineCityFilter}
                          onChange={(e) => {
                            const c = e.target.value;
                            setInlineCityFilter(c);
                            const p = c
                              ? attractions.filter((a) => a.city.toLowerCase() === c.toLowerCase())
                              : attractions;
                            if (p[0]) setInlineAttrId(p[0].id);
                          }}
                          className="px-2.5 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                        >
                          <option value="">All Cities</option>
                          {cities.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>

                        <select
                          value={inlineAttrId}
                          onChange={(e) => setInlineAttrId(e.target.value)}
                          className="sm:col-span-2 px-2.5 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                        >
                          {inlinePool.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.city})
                            </option>
                          ))}
                        </select>

                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="time"
                            value={inlineStart}
                            onChange={(e) => setInlineStart(e.target.value)}
                            className="px-2 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                          />
                          <input
                            type="time"
                            value={inlineEnd}
                            onChange={(e) => setInlineEnd(e.target.value)}
                            className="px-2 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={inlineNotes}
                          onChange={(e) => setInlineNotes(e.target.value)}
                          placeholder="Optional notes (e.g., Carry ID for tickets)..."
                          className="flex-1 px-3 py-1.5 rounded-xl border border-stone-300 bg-white text-xs"
                        />
                        <button
                          type="submit"
                          disabled={savingInline}
                          className="px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          {savingInline ? 'Saving...' : 'Add'}
                        </button>
                      </div>
                    </form>
                  )}

                  {day.items?.length === 0 ? (
                    <p className="text-xs text-stone-400 italic py-2">
                      No stops scheduled for Day {day.day_number} yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {day.items.map((item) =>
                        editingItem?.id === item.id ? (
                          <form
                            key={item.id}
                            onSubmit={handleSaveEditItem}
                            className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-stone-900">
                                Editing: {item.attraction?.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingItem(null)}
                                className="text-stone-400 hover:text-stone-700 cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <div>
                                <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">Day</label>
                                <input
                                  type="number"
                                  min="1"
                                  max="30"
                                  value={editDayNum}
                                  onChange={(e) => setEditDayNum(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">Start Time</label>
                                <input
                                  type="time"
                                  value={editStart}
                                  onChange={(e) => setEditStart(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">End Time</label>
                                <input
                                  type="time"
                                  value={editEnd}
                                  onChange={(e) => setEditEnd(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">Notes</label>
                                <input
                                  type="text"
                                  value={editNotes}
                                  onChange={(e) => setEditNotes(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingItem(null)}
                                className="px-3 py-1 rounded-lg border border-stone-300 bg-white text-xs font-medium cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="px-3 py-1 rounded-lg bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div
                            key={item.id}
                            className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 flex items-start justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 print:hidden">
                                {(item.start_time || item.end_time) && (
                                  <span className="text-xs font-mono font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                                    {item.start_time || '--:--'} – {item.end_time || '--:--'}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    item.attraction && setActivePlaceId(item.attraction.place_id)
                                  }
                                  className="font-bold text-stone-900 hover:text-teal-700 hover:underline text-sm text-left cursor-pointer"
                                >
                                  {item.attraction?.name || 'Attraction'}
                                </button>
                              </div>

                              {item.attraction && (
                                <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5 text-stone-400" />
                                    {item.attraction.city}, {item.attraction.state}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5">
                                    <IndianRupee className="h-3 w-3 text-stone-400" />
                                    {item.attraction.entrance_fee_inr === 0
                                      ? 'Free'
                                      : `₹${item.attraction.entrance_fee_inr}`}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5 text-stone-400" />
                                    {item.attraction.time_needed_hrs}h
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                    {item.attraction.rating}
                                  </span>
                                </div>
                              )}

                              {item.notes && (
                                <p className="text-xs text-stone-600 italic mt-1">{item.notes}</p>
                              )}
                            </div>

                            {!isViewer && (
                            <div className="flex items-center gap-1 shrink-0 print:hidden">
                              <button
                                onClick={() => startEditItem(item, day.day_number)}
                                title="Edit time, day, or notes"
                                className="p-1.5 rounded-lg text-stone-400 hover:text-teal-700 hover:bg-teal-50 transition cursor-pointer"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteItem(item.id)}
                                title="Remove from itinerary"
                                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rich Site Details Modal (Wikipedia summary, photos, visitor heuristics) */}
      <PlaceDetailModal
        placeId={activePlaceId}
        onClose={() => setActivePlaceId(null)}
        onAddToDay={handleAddStopDirect}
      />
    </div>
  );
}
