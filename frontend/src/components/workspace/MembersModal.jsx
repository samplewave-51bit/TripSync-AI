import React, { useEffect, useState } from 'react';
import { Users, X, Trash2, LogOut, ShieldCheck } from 'lucide-react';
import apiClient, { extractApiError } from '../../api/client';

const ROLE_OPTIONS = [
  { value: 'OWNER', label: 'Owner' },
  { value: 'EDITOR', label: 'Editor' },
  { value: 'MEMBER', label: 'Member' },
  { value: 'VIEWER', label: 'Viewer (Read-only)' },
];

export default function MembersModal({ trip, currentUserId, onClose, onUpdated, onLeftTrip }) {
  const [busyUserId, setBusyUserId] = useState(null);
  const [error, setError] = useState('');

  const isOwner = trip.user_role === 'OWNER';

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleRoleChange = async (memberUserId, newRole) => {
    setError('');
    setBusyUserId(memberUserId);
    try {
      await apiClient.put(`/trips/${trip.id}/members/${memberUserId}`, { role: newRole });
      await onUpdated();
    } catch (err) {
      setError(extractApiError(err, 'Could not update member role.'));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRemoveMember = async (member) => {
    const isSelf = member.user_id === currentUserId;
    const msg = isSelf
      ? `Leave "${trip.title}"? You will need an invite code to rejoin.`
      : `Remove ${member.user_full_name || member.user_email || 'this traveler'} from "${trip.title}"?`;
    if (!window.confirm(msg)) return;

    setError('');
    setBusyUserId(member.user_id);
    try {
      await apiClient.delete(`/trips/${trip.id}/members/${member.user_id}`);
      if (isSelf) {
        onLeftTrip();
      } else {
        await onUpdated();
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not remove member.'));
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trip travelers"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-stone-200 max-h-[85vh] flex flex-col"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-teal-700" />
            <h3 className="text-lg font-bold text-stone-900">
              Trip Travelers ({trip.members?.length || 0})
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="space-y-2.5 overflow-y-auto pr-1">
          {(trip.members || []).map((m) => {
            const isSelf = m.user_id === currentUserId;
            const isBusy = busyUserId === m.user_id;
            return (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 bg-[#FAF8F5]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-stone-900 truncate">
                      {m.user_full_name || 'Traveler'}
                    </span>
                    {isSelf && (
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                        You
                      </span>
                    )}
                    {m.role === 'OWNER' && (
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-700 shrink-0" title="Trip Owner" />
                    )}
                  </div>
                  {m.user_email && (
                    <p className="text-xs text-stone-500 truncate">{m.user_email}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOwner ? (
                    <select
                      value={m.role}
                      disabled={isBusy}
                      onChange={(e) => handleRoleChange(m.user_id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-medium text-stone-700 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-xs font-semibold uppercase tracking-wide px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-600">
                      {m.role}
                    </span>
                  )}

                  {((isOwner && m.role !== 'OWNER') || (!isOwner && isSelf)) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveMember(m)}
                      title={isSelf ? 'Leave trip' : 'Remove traveler'}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      {isSelf ? <LogOut className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                      {isSelf ? 'Leave' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <span>Invite code: <strong className="text-stone-700">{trip.invite_code}</strong></span>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
