import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Compass,
  MapPin,
  Users,
  Wallet,
  Calendar,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SAMPLE_TRIPS = [
  {
    city: 'Jaipur & Udaipur',
    state: 'Rajasthan',
    days: '4 Days',
    budget: '₹1,200 entry fees',
    highlights: ['Amber Fort', 'Hawa Mahal', 'City Palace', 'Lake Pichola'],
    accent: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    city: 'North & South Goa',
    state: 'Goa',
    days: '3 Days',
    budget: '₹350 entry fees',
    highlights: ['Fort Aguada', 'Baga Beach', 'Basilica of Bom Jesus', 'Dudhsagar Falls'],
    accent: 'bg-teal-50 border-teal-200 text-teal-800',
  },
  {
    city: 'Munnar & Alleppey',
    state: 'Kerala',
    days: '5 Days',
    budget: '₹600 entry fees',
    highlights: ['Eravikulam National Park', 'Tea Museum', 'Alleppey Backwaters', 'Fort Kochi'],
    accent: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
];

export default function LandingPage() {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 flex flex-col">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur border-b border-stone-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-700 flex items-center justify-center text-white">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-stone-900">TripSync</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-semibold text-stone-700 hover:text-stone-900 px-3 py-2 rounded-lg hover:bg-stone-100 transition"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-sm font-semibold bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-xl transition shadow-xs"
            >
              Start Planning
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full mb-5">
            <MapPin className="h-3.5 w-3.5" />
            323 Places Across 33 Indian States &amp; UTs
          </p>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900 leading-[1.12]">
            Plan group trips across India without the messy spreadsheets.
          </h1>
          <p className="mt-5 text-lg text-stone-600 leading-relaxed max-w-2xl">
            Pick a destination and how many days you have. TripSync builds a day-by-day route,
            balances everyone&apos;s travel style and budget in ₹ INR, lets friends vote on stops,
            and splits shared expenses automatically.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-base shadow-sm transition"
            >
              Create a Free Trip
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-stone-800 font-semibold text-base transition"
            >
              I Have an Invite Code
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-700" /> Free forever
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-700" /> Real INR ticket &amp; timing info
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-700" /> Shareable WhatsApp itineraries
            </span>
          </div>
        </div>

        {/* Sample Trip Cards */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_TRIPS.map((t) => (
            <div
              key={t.city}
              className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${t.accent}`}>
                    {t.state}
                  </span>
                  <span className="text-xs font-semibold text-stone-500">{t.days}</span>
                </div>
                <h3 className="text-lg font-bold text-stone-900">{t.city}</h3>
                <p className="text-xs text-stone-500 mt-1">{t.budget}</p>

                <ul className="mt-4 space-y-1.5 text-sm text-stone-700">
                  {t.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to="/register"
                className="mt-5 pt-4 border-t border-stone-100 text-sm font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
              >
                Build this itinerary <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white border-t border-stone-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-stone-900 mb-8">Everything your group needs in one place</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Calendar,
                title: 'Instant Day-by-Day Plans',
                desc: 'Choose any Indian landmark or city and your number of days to get a timed schedule.',
              },
              {
                icon: Users,
                title: 'Group Voting & Consensus',
                desc: 'Share an invite code, collect travel styles, and vote on stops so nobody feels left out.',
              },
              {
                icon: MapPin,
                title: 'Interactive Route Map',
                desc: 'See all scheduled stops and nearby recommendations plotted cleanly on an India map.',
              },
              {
                icon: Wallet,
                title: 'INR (₹) Expense Splitter',
                desc: 'Track hotels, cabs, and entry fees and see exact per-person splits in real time.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-5 rounded-2xl bg-[#FAF8F5] border border-stone-200">
                  <div className="h-10 w-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center mb-3">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-stone-900 text-base">{item.title}</h3>
                  <p className="text-sm text-stone-600 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500">
        TripSync — Built for Indian Group Travel
      </footer>
    </div>
  );
}
