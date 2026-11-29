import React, { useEffect, useState } from 'react';
import { Search, MapPin, Star, IndianRupee, Clock, CalendarPlus, Check } from 'lucide-react';
import apiClient from '../../api/client';

export default function AttractionsExplorerTab({ tripId }) {
  const [attractions, setAttractions] = useState([]);
  const [filters, setFilters] = useState({ states: [], zones: [], types: [] });
  const [loading, setLoading] = useState(true);
  const [addedIds, setAddedIds] = useState({});

  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    apiClient.get('/attractions/filters').then((res) => setFilters(res.data));
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = { limit: 30 };
        if (query) params.query = query;
        if (stateFilter) params.state = stateFilter;
        if (zoneFilter) params.zone = zoneFilter;
        if (typeFilter) params.type = typeFilter;
        const res = await apiClient.get('/attractions', { params });
        setAttractions(res.data);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, stateFilter, zoneFilter, typeFilter]);

  const handleAddDay1 = async (attractionId) => {
    await apiClient.post(`/trips/${tripId}/itinerary/items`, {
      day_number: 1,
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
      <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places or cities..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Zones</option>
          {filters.zones.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Categories</option>
          {filters.types.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : attractions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No Indian destinations match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {attractions.map((attr) => (
            <div
              key={attr.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:border-indigo-200 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    {attr.type}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {attr.rating}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 line-clamp-1">{attr.name}</h4>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {attr.city}, {attr.state}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-0.5 font-medium">
                    <IndianRupee className="h-3 w-3 text-slate-400" />
                    {attr.entrance_fee_inr === 0 ? 'Free' : attr.entrance_fee_inr}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-400" />
                    {attr.time_needed_hrs}h
                  </span>
                </div>

                <button
                  onClick={() => handleAddDay1(attr.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 font-semibold transition cursor-pointer"
                >
                  {addedIds[attr.id] ? (
                    <>
                      <Check className="h-3 w-3" /> Added
                    </>
                  ) : (
                    <>
                      <CalendarPlus className="h-3 w-3" /> + Day 1
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
