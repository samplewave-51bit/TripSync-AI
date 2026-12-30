import React, { useEffect, useState } from 'react';
import {
  Camera,
  Clock,
  ExternalLink,
  IndianRupee,
  MapPin,
  Star,
  Sun,
  CalendarOff,
  X,
  CalendarPlus,
} from 'lucide-react';
import apiClient from '../../api/client';

export default function PlaceDetailModal({ placeId, onClose, onAddToDay, defaultDay = 1 }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(defaultDay);

  useEffect(() => {
    if (!placeId) return;
    let active = true;
    setLoading(true);
    apiClient
      .get(`/attractions/${placeId}/details`)
      .then((res) => {
        if (active) setDetails(res.data);
      })
      .catch(() => {
        if (active) setDetails(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [placeId]);

  useEffect(() => {
    if (!placeId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [placeId, onClose]);

  if (!placeId) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Location details"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-stone-200"
      >
        {loading ? (
          <div className="p-8 space-y-4 animate-pulse">
            <div className="h-52 bg-stone-200 rounded-xl" />
            <div className="h-6 w-1/2 bg-stone-200 rounded" />
            <div className="h-4 w-full bg-stone-100 rounded" />
            <div className="h-4 w-5/6 bg-stone-100 rounded" />
          </div>
        ) : !details ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-stone-600">Could not load details for this location.</p>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <div>
            {/* Header & Close */}
            <div className="p-6 pb-4 border-b border-stone-100 flex items-start justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur z-10">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                    {details.type}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {details.rating} ({details.reviews_lakhs}L reviews)
                  </span>
                </div>
                <h2 className="text-xl font-bold text-stone-900">{details.name}</h2>
                <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-stone-400" />
                  {details.city}, {details.state} • {details.zone} India
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Photos Gallery */}
              {details.images && details.images.length > 0 && (
                <div
                  className={`grid gap-2.5 ${
                    details.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                  }`}
                >
                  {details.images.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className={`overflow-hidden rounded-xl bg-stone-100 border border-stone-200 ${
                        idx === 0 && details.images.length === 3 ? 'col-span-2 h-56' : 'h-44'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${details.name} photo ${idx + 1}`}
                        loading="lazy"
                        className="w-full h-full object-cover hover:scale-105 transition duration-300"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* About / What It Is */}
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-stone-900">About this place</h3>
                <p className="text-sm text-stone-600 leading-relaxed">{details.summary}</p>
              </div>

              {/* When People Visit & Heuristics */}
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                  <Sun className="h-4 w-4 text-amber-600" />
                  When People Visit &amp; Visitor Tips
                </h4>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {details.crowd_and_timing_tip}
                </p>
              </div>

              {/* Practical Visitor Heuristics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <p className="text-stone-500 flex items-center gap-1">
                    <Sun className="h-3.5 w-3.5 text-amber-500" /> Best Time
                  </p>
                  <p className="font-bold text-stone-900 mt-1">{details.best_time_to_visit}</p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <p className="text-stone-500 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-teal-700" /> Typical Duration
                  </p>
                  <p className="font-bold text-stone-900 mt-1">{details.time_needed_hrs} hrs</p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <p className="text-stone-500 flex items-center gap-1">
                    <IndianRupee className="h-3.5 w-3.5 text-emerald-700" /> Entry Fee
                  </p>
                  <p className="font-bold text-stone-900 mt-1">
                    {details.entrance_fee_inr === 0 ? 'Free Entry' : `₹${details.entrance_fee_inr}`}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <p className="text-stone-500 flex items-center gap-1">
                    <CalendarOff className="h-3.5 w-3.5 text-rose-500" /> Weekly Off
                  </p>
                  <p className="font-bold text-stone-900 mt-1">{details.weekly_off}</p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <p className="text-stone-500 flex items-center gap-1">
                    <Camera className="h-3.5 w-3.5 text-stone-500" /> Photography
                  </p>
                  <p className="font-bold text-stone-900 mt-1">
                    {details.dslr_allowed ? 'DSLR Allowed' : 'Restricted'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <p className="text-stone-500">Significance</p>
                  <p className="font-bold text-stone-900 mt-1">{details.significance || 'Landmark'}</p>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={details.map_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View on OpenStreetMap
                </a>

                <div className="flex items-center gap-2">
                  {onAddToDay && (
                    <>
                      <select
                        value={selectedDay}
                        onChange={(e) => setSelectedDay(Number(e.target.value))}
                        className="px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-semibold bg-white"
                      >
                        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                          <option key={d} value={d}>
                            Day {d}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          onAddToDay(details.id, selectedDay);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Add to Day {selectedDay}
                      </button>
                    </>
                  )}
                  <button
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
