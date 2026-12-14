import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../api/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#FAF8F5]">
      {/* Left Editorial Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-teal-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <Link to="/" className="relative z-10 flex items-center gap-3 w-fit">
          <div className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Compass className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">TripSync</span>
        </Link>

        <div className="relative z-10 max-w-lg">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 text-xs font-semibold tracking-wider uppercase mb-4">
            323 Destinations Across India
          </span>
          <h1 className="text-4xl font-extrabold leading-tight mb-4">
            Every friend&apos;s wish list, one clean itinerary.
          </h1>
          <p className="text-teal-100 text-lg leading-relaxed">
            From sunrise at Taj Mahal to houseboats in Alleppey — build a day-by-day route,
            vote together, and split costs in ₹ INR without the group chat chaos.
          </p>
        </div>

        <div className="relative z-10 text-sm text-teal-200">
          Jaipur • Goa • Kerala • Ladakh • Varanasi • Hampi
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xs border border-stone-200 p-8">
          <div className="mb-8">
            <Link to="/" className="lg:hidden flex items-center gap-2 mb-4 w-fit">
              <Compass className="h-6 w-6 text-teal-700" />
              <span className="text-xl font-bold text-stone-900">TripSync</span>
            </Link>
            <h2 className="text-2xl font-bold text-stone-900">Welcome back</h2>
            <p className="text-sm text-stone-500 mt-1">
              Sign in to view your trips and group itineraries.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            New here?{' '}
            <Link to="/register" className="font-semibold text-teal-700 hover:text-teal-800">
              Create a free account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
