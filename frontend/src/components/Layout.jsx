import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Compass, LogOut, MapPin, User as UserIcon, X, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient, { extractApiError } from '../api/client';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [showProfile, setShowProfile] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      const payload = { full_name: fullName };
      if (newPassword.trim().length >= 8) {
        payload.password = newPassword.trim();
      }
      await apiClient.put('/auth/me', payload);
      setProfileMsg('Profile updated! Refreshing...');
      setTimeout(() => {
        window.location.reload();
      }, 700);
    } catch (err) {
      setProfileMsg(extractApiError(err, 'Could not update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-teal-700 flex items-center justify-center text-white shadow-xs group-hover:bg-teal-800 transition">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-stone-900">
              TripSync
            </span>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-4">
            <Link
              to="/dashboard"
              className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg transition ${
                location.pathname === '/dashboard'
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
              }`}
            >
              <MapPin className="h-4 w-4" />
              My Trips
            </Link>

            <Link
              to="/status"
              title="System health & observability"
              className={`inline-flex items-center gap-1.5 text-sm font-semibold px-2.5 py-1.5 rounded-lg transition ${
                location.pathname === '/status'
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
              }`}
            >
              <Activity className="h-4 w-4" />
              <span className="hidden sm:inline">Status</span>
            </Link>

            <div className="h-5 w-px bg-stone-200" />

            <button
              onClick={() => {
                setFullName(user?.full_name || '');
                setNewPassword('');
                setProfileMsg('');
                setShowProfile(true);
              }}
              title="Account settings"
              className="flex items-center gap-2 text-sm px-2 py-1 rounded-lg hover:bg-stone-100 transition cursor-pointer"
            >
              <div className="h-8 w-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                {user?.full_name?.charAt(0)?.toUpperCase() || <UserIcon className="h-4 w-4" />}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="font-semibold text-stone-800">{user?.full_name}</p>
                <p className="text-xs text-stone-500">{user?.email}</p>
              </div>
            </button>

            <button
              onClick={handleLogout}
              title="Sign out"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-rose-700 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Sign out</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Clean Travel Brand Footer */}
      <footer className="border-t border-stone-200 bg-white py-5 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>TripSync — Collaborative Travel Planning Across India</span>
          <span>323 Curated Places • OpenStreetMap • INR (₹) Expense Splitting</span>
        </div>
      </footer>

      {/* Profile Settings Modal */}
      {showProfile && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-stone-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-stone-900">Account Settings</h3>
              <button
                onClick={() => setShowProfile(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {profileMsg && (
              <div className="mb-4 p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-800 flex items-center gap-2">
                <Check className="h-4 w-4" />
                {profileMsg}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  New Password (leave blank to keep current)
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfile(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
