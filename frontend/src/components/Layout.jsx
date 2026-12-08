import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Compass, LogOut, MapPin, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sysHealth, setSysHealth] = useState(null);

  useEffect(() => {
    let mounted = true;
    apiClient
      .get('/health')
      .then((res) => {
        if (mounted) setSysHealth(res.data);
      })
      .catch(() => {
        if (mounted) setSysHealth({ status: 'offline' });
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm group-hover:shadow transition">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                TripSync <span className="text-indigo-600">AI</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                India Edition
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className={`inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg transition ${
                location.pathname === '/dashboard'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <MapPin className="h-4 w-4" />
              My Trips
            </Link>

            <div className="h-5 w-px bg-slate-200" />

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 text-sm">
                <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold">
                  {user?.full_name?.charAt(0)?.toUpperCase() || <UserIcon className="h-4 w-4" />}
                </div>
                <div className="leading-tight">
                  <p className="font-medium text-slate-800">{user?.full_name}</p>
                  <p className="text-xs text-slate-500">{user?.email}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-rose-600 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden md:inline">Logout</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer with Live Backend/ML Status */}
      <footer className="border-t border-slate-200 bg-white py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>TripSync AI — Collaborative Group Travel Intelligence (India Edition)</span>
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-slate-400" />
            {sysHealth?.status === 'healthy' ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                API &amp; ML Ready ({sysHealth.ml_engine?.catalog_destinations || 323} places)
              </span>
            ) : sysHealth?.status === 'offline' ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                API Connecting...
              </span>
            ) : (
              <span>Checking system status...</span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
