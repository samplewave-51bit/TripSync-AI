import React, { useEffect, useState } from 'react';
import { Search, MapPin, Star, IndianRupee, Clock, CalendarPlus, Check, Info, X, Camera } from 'lucide-react';
import apiClient from '../../api/client';

export default function AttractionsExplorerTab({ tripId }) {
  const [attractions, setAttractions] = useState([]);
  const [filters, setFilters] = useState({ states: [], zones: [], types: [] });
  const [loading, setLoading] = useState(true);
  const [addedIds, setAddedIds] = useState({});
  const [selectedDay, setSelectedDay] = useState(1);
  const [detailAttr, setDetailAttr] = useState(null);

  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);

  useEffect(() => {
    apiClient.get('/attractions/filters').then((res) => setFilters(res.data));
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = { limit: 45 };
        if (query) params.query = query;
        if (stateFilter) params.state = stateFilter;
        if (zoneFilter) params.zone = zoneFilter;
        if (typeFilter) params.type = typeFilter;
        if (freeOnly) params.max_fee = 0;
        const res = await apiClient.get('/attractions', { params });
        setAttractions(res.data);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, stateFilter, zoneFilter, typeFilter, freeOnly]);

  const handleAddDay = async (attractionId) => {
    await apiClient.post(`/trips/${tripId}/itinerary/items`, {
      day_number: Number(selectedDay),
      attraction_id: attractionId,
      sort_order: 0,
    });
    setAddedIds((prev) => ({ ...prev, [attractionId]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [attractionId]: false }));
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search places or cities..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">All States</option>
            {filters.states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">All Regions</option>
            {filters.zones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">All Categories</option>
            {filters.types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 text-xs text-stone-600">
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="accent-teal-700 rounded"
            />
            Free entry places only
          </label>

          <div className="flex items-center gap-2">
            <span>Add places to:</span>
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
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 bg-white rounded-2xl border border-stone-200 animate-pulse" />
          ))}
        </div>
      ) : attractions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-sm text-stone-500">
          No Indian destinations match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {attractions.map((attr) => (
            <div
              key={attr.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between hover:border-teal-300 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800">
                    {attr.type}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {attr.rating}
                  </span>
                </div>
                <h4 className="font-bold text-stone-900 line-clamp-1">{attr.name}</h4>
                <p className="text-xs text-stone-500 flex items-center gap-1 mt-1">
                  <MapPin className="h-3.5 w-3.5 text-stone-400" />
                  {attr.city}, {attr.state}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-0.5 font-medium">
                    <IndianRupee className="h-3 w-3 text-stone-400" />
                    {attr.entrance_fee_inr === 0 ? 'Free' : attr.entrance_fee_inr}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-stone-400" />
                    {attr.time_needed_hrs}h
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setDetailAttr(attr)}
                    title="View details"
                    className="p-1.5 rounded-lg text-stone-500 hover:text-teal-700 hover:bg-stone-100 transition cursor-pointer"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleAddDay(attr.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-teal-700 hover:text-white text-stone-700 font-semibold transition cursor-pointer"
                  >
                    {addedIds[attr.id] ? (
                      <>
                        <Check className="h-3 w-3" /> Day {selectedDay}
                      </>
                    ) : (
                      <>
                        <CalendarPlus className="h-3 w-3" /> + Day {selectedDay}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Place Detail Modal */}
      {detailAttr && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-stone-200 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800">
                  {detailAttr.type} • {detailAttr.zone} India
                </span>
                <h3 className="text-lg font-bold text-stone-900 mt-1.5">{detailAttr.name}</h3>
                <p className="text-xs text-stone-500">
                  {detailAttr.city}, {detailAttr.state}
                </p>
              </div>
              <button
                onClick={() => setDetailAttr(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-stone-500">Rating</p>
                <p className="font-bold text-stone-900">{detailAttr.rating} / 5 ({detailAttr.reviews_lakhs}L reviews)</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-stone-500">Entry Fee</p>
                <p className="font-bold text-stone-900">
                  {detailAttr.entrance_fee_inr === 0 ? 'Free Entry' : `₹${detailAttr.entrance_fee_inr}`}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-stone-500">Best Time</p>
                <p className="font-bold text-stone-900">{detailAttr.best_time_to_visit}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-stone-500">Weekly Off</p>
                <p className="font-bold text-stone-900">{detailAttr.weekly_off}</p>
              </div>
            </div>

            <div className="text-xs text-stone-600 flex items-center gap-4">
              <span><strong>Significance:</strong> {detailAttr.significance || 'Cultural Landmark'}</span>
              <span className="inline-flex items-center gap-1">
                <Camera className="h-3.5 w-3.5 text-stone-400" />
                {detailAttr.dslr_allowed ? 'DSLR Allowed' : 'No DSLR'}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDetailAttr(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleAddDay(detailAttr.id);
                  setDetailAttr(null);
                }}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
              >
                Add to Day {selectedDay}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
