import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Copy, Check, Users } from 'lucide-react';
import apiClient from '../api/client';
import Layout from '../components/Layout';

export default function TripWorkspacePage() {
  const { tripId } = useParams();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadTrip() {
      try {
        const res = await apiClient.get(`/trips/${tripId}`);
        setTrip(res.data);
      } finally {
        setLoading(false);
      }
    }
    loadTrip();
  }, [tripId]);

  const copyInvite = () => {
    if (!trip) return;
    navigator.clipboard.writeText(trip.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Layout>
      <div className="mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Trips
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 animate-pulse">
          <div className="h-7 w-1/3 bg-slate-200 rounded mb-4" />
          <div className="h-4 w-2/3 bg-slate-100 rounded" />
        </div>
      ) : !trip ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-600">
          Trip workspace not found or you do not have access.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {trip.status}
                </span>
                {trip.start_date && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {trip.start_date} {trip.end_date ? `→ ${trip.end_date}` : ''}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-slate-900">{trip.title}</h1>
              {trip.description && <p className="text-sm text-slate-500 mt-1">{trip.description}</p>}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={copyInvite}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-mono font-semibold transition cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {trip.invite_code}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Users className="h-4 w-4 text-indigo-600" />
              Group Members ({trip.members?.length || 0})
            </h2>
            <div className="flex flex-wrap gap-3">
              {trip.members?.map((m) => (
                <div
                  key={m.id}
                  className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm flex items-center gap-2"
                >
                  <span className="font-medium text-slate-800">{m.user_full_name || m.user_email}</span>
                  <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
