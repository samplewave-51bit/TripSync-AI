import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, IndianRupee, Clock, Star, Calendar } from 'lucide-react';
import apiClient from '../../api/client';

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
  const [viewMode, setViewMode] = useState('all');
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

  const routeLatLngs = scheduledPoints.map((p) => [p.latitude, p.longitude]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
          <MapPin className="h-4 w-4 text-teal-700" />
          <span>India Route Map</span>
          {scheduledPoints.length > 1 && (
            <span className="text-xs font-normal text-stone-500">
              • Dashed line connects your scheduled stops in order
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All Pins (${recPoints.length + scheduledPoints.length})` },
            { id: 'itinerary', label: `Scheduled Route (${scheduledPoints.length})` },
            { id: 'recommendations', label: `Top Picks (${recPoints.length})` },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setViewMode(btn.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                viewMode === btn.id
                  ? 'bg-teal-700 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="h-[520px] bg-stone-100 animate-pulse flex items-center justify-center text-sm text-stone-500">
            Loading map...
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

              {viewMode !== 'recommendations' && routeLatLngs.length > 1 && (
                <Polyline
                  positions={routeLatLngs}
                  pathOptions={{ color: '#0F766E', weight: 3, dashArray: '6, 8', opacity: 0.85 }}
                />
              )}

              {displayedPoints.map((pt, idx) => (
                <Marker key={`${pt.source}-${pt.place_id}-${idx}`} position={[pt.latitude, pt.longitude]}>
                  <Popup>
                    <div className="min-w-[200px] space-y-1.5 p-0.5">
                      <div className="flex items-center gap-1.5">
                        {pt.source === 'recommendation' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                            Top Pick #{pt.rank}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-teal-50 text-teal-800">
                            <Calendar className="h-3 w-3" /> Day {pt.dayNumber}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-stone-900 text-sm">{pt.name}</h4>
                      <p className="text-xs text-stone-500">
                        {pt.city}, {pt.state} • {pt.type}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-stone-700 pt-1 border-t border-stone-100">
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
