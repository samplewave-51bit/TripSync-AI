import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, IndianRupee, Clock, Star, Sparkles, Calendar } from 'lucide-react';
import apiClient from '../../api/client';

// Fix default Leaflet marker icon paths under Vite bundler
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const INDIA_CENTER = [22.5937, 78.9629];

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 0) {
      const bounds = L.latLngBounds(points.map((p) => [p.latitude, p.longitude]));
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 12 });
    } else {
      map.setView(INDIA_CENTER, 5);
    }
  }, [points, map]);
  return null;
}

export default function MapTab({ tripId }) {
  const [recs, setRecs] = useState([]);
  const [itineraryDays, setItineraryDays] = useState([]);
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'recommendations' | 'itinerary'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMapData() {
      try {
        const [recRes, itRes] = await Promise.all([
          apiClient.get(`/trips/${tripId}/recommendations`),
          apiClient.get(`/trips/${tripId}/itinerary`),
        ]);
        setRecs(recRes.data || []);
        setItineraryDays(itRes.data || []);
      } finally {
        setLoading(false);
      }
    }
    loadMapData();
  }, [tripId]);

  const scheduledPoints = [];
  itineraryDays.forEach((day) => {
    day.items?.forEach((item) => {
      if (item.attraction) {
        scheduledPoints.push({
          ...item.attraction,
          source: 'itinerary',
          dayNumber: day.day_number,
        });
      }
    });
  });

  const recPoints = recs.map((r) => ({
    ...r,
    source: 'recommendation',
  }));

  const displayedPoints =
    viewMode === 'recommendations'
      ? recPoints
      : viewMode === 'itinerary'
      ? scheduledPoints
      : [...recPoints, ...scheduledPoints];

  return (
    <div className="space-y-4">
      {/* Map Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <MapPin className="h-4 w-4 text-indigo-600" />
          <span>Interactive India GIS Map (OpenStreetMap)</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All Pins (${recPoints.length + scheduledPoints.length})` },
            { id: 'recommendations', label: `AI Picks (${recPoints.length})` },
            { id: 'itinerary', label: `Scheduled (${scheduledPoints.length})` },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setViewMode(btn.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                viewMode === btn.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map Container */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="h-[520px] bg-slate-100 animate-pulse flex items-center justify-center text-sm text-slate-500">
            Loading OpenStreetMap tiles...
          </div>
        ) : (
          <div className="h-[520px] w-full relative z-0">
            <MapContainer
              center={INDIA_CENTER}
              zoom={5}
              scrollWheelZoom={true}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitBounds points={displayedPoints} />

              {displayedPoints.map((pt, idx) => (
                <Marker key={`${pt.source}-${pt.place_id}-${idx}`} position={[pt.latitude, pt.longitude]}>
                  <Popup>
                    <div className="min-w-[200px] space-y-1.5 p-0.5">
                      <div className="flex items-center gap-1.5">
                        {pt.source === 'recommendation' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                            <Sparkles className="h-3 w-3" /> AI Rank #{pt.rank}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            <Calendar className="h-3 w-3" /> Day {pt.dayNumber}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm">{pt.name}</h4>
                      <p className="text-xs text-slate-500">
                        {pt.city}, {pt.state} • {pt.type}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-slate-700 pt-1 border-t border-slate-100">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {pt.rating}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <IndianRupee className="h-3 w-3" />
                          {pt.entrance_fee_inr === 0 ? 'Free' : pt.entrance_fee_inr}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="h-3 w-3" /> {pt.time_needed_hrs}h
                        </span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )}
      </div>
    </div>
  );
}
