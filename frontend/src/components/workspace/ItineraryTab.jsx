import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  IndianRupee,
  MapPin,
  Plus,
  Trash2,
  Star,
} from 'lucide-react';
import apiClient from '../../api/client';

export default function ItineraryTab({ tripId }) {
  const [days, setDays] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Stop Form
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
        apiClient.get('/attractions', { params: { limit: 100 } }),
      ]);
      setDays(itRes.data || []);
      setAttractions(attrRes.data || []);
      if (attrRes.data?.length > 0 && !selectedAttrId) {
        setSelectedAttrId(attrRes.data[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItinerary();
  }, [tripId]);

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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Schedule Form */}
      <form
        onSubmit={handleAddItem}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
      >
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Plus className="h-4 w-4 text-indigo-600" />
          Schedule Attraction Stop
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
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
        >
          {adding ? 'Adding...' : 'Add to Itinerary'}
        </button>
      </form>

      {/* Right: Day-by-Day Timeline */}
      <div className="lg:col-span-2 space-y-5">
        {loading ? (
          <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        ) : days.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <Calendar className="h-8 w-8 text-indigo-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">Your Itinerary Is Empty</h3>
            <p className="text-sm text-slate-500 mt-1">
              Add stops from AI Recommendations, Explore India, or use the form on the left.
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
  );
}
