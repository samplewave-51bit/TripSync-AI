import React, { useEffect, useState } from 'react';
import { Search, MapPin, Star, IndianRupee, Clock, CalendarPlus, Check, Info } from 'lucide-react';
import apiClient from '../../api/client';
import PlaceDetailModal from './PlaceDetailModal';

export default function AttractionsExplorerTab({ tripId }) {
  const [attractions, setAttractions] = useState([]);
  const [filters, setFilters] = useState({ states: [], zones: [], types: [] });
  const [loading, setLoading] = useState(true);
  const [addedIds, setAddedIds] = useState({});
  const [selectedDay, setSelectedDay] = useState(1);
  const [detailPlaceId, setDetailPlaceId] = useState(null);
  const [citiesFilter, setCitiesFilter] = useState('');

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
        if (citiesFilter) params.city = citiesFilter;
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
  }, [query, stateFilter, citiesFilter, zoneFilter, typeFilter, freeOnly]);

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
            value={citiesFilter}
            onChange={(e) => setCitiesFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">All Cities</option>
            {(filters.cities || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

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
                <button
                  type="button"
                  onClick={() => setDetailPlaceId(attr.place_id)}
                  className="font-bold text-stone-900 hover:text-teal-700 hover:underline line-clamp-1 text-left cursor-pointer"
                >
                  {attr.name}
                </button>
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
                    onClick={() => setDetailPlaceId(attr.place_id)}
                    title="View details, photos & tips"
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

      <PlaceDetailModal
        placeId={detailPlaceId}
        onClose={() => setDetailPlaceId(null)}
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
