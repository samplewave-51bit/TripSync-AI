import React, { useEffect, useState } from 'react';
import { IndianRupee, Plus, Trash2, Users, Wallet } from 'lucide-react';
import apiClient from '../../api/client';

const CATEGORIES = ['Accommodation', 'Transport', 'Activities', 'Food & Dining', 'Shopping', 'Other'];

export default function BudgetTab({ tripId, isViewer = false }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState('Activities');
  const [title, setTitle] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [actualCost, setActualCost] = useState('');
  const [saving, setSaving] = useState(false);

  const loadBudget = async () => {
    try {
      const res = await apiClient.get(`/trips/${tripId}/budget`);
      setSummary(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBudget();
  }, [tripId]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post(`/trips/${tripId}/budget`, {
        category,
        title,
        estimated_cost: Number(estimatedCost || 0),
        actual_cost: Number(actualCost || 0),
        split_method: 'EQUAL',
      });
      setTitle('');
      setEstimatedCost('');
      setActualCost('');
      await loadBudget();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (itemId) => {
    await apiClient.delete(`/trips/${tripId}/budget/${itemId}`);
    await loadBudget();
  };

  // Category breakdown
  const catTotals = {};
  summary?.items?.forEach((it) => {
    catTotals[it.category] = (catTotals[it.category] || 0) + (it.estimated_cost || 0);
  });

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase">Total Estimated</p>
            <p className="text-2xl font-extrabold text-stone-900 mt-1">
              ₹{summary.total_estimated.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase">Actual Spent</p>
            <p className="text-2xl font-extrabold text-teal-700 mt-1">
              ₹{summary.total_actual.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> Per Person (Est.)
            </p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
              ₹{summary.per_person_estimated.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5" /> Per Person (Actual)
            </p>
            <p className="text-2xl font-extrabold text-amber-700 mt-1">
              ₹{summary.per_person_actual.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Expense Form */}
        <div className="space-y-6">
          {!isViewer && (
          <form
            onSubmit={handleAddExpense}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 h-fit"
          >
            <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-teal-700" />
              Add Shared Expense (₹)
            </h3>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Description *</label>
              <input
                type="text"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Jaipur Heritage Haveli"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Estimated (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  required
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                  placeholder="5000"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Actual (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={actualCost}
                  onChange={(e) => setActualCost(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
            >
              {saving ? 'Adding...' : 'Add Expense'}
            </button>
          </form>
          )}

          {/* Category Breakdown */}
          {summary && summary.total_estimated > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
              <h4 className="text-sm font-bold text-stone-900">Spending Breakdown</h4>
              {Object.entries(catTotals).map(([cat, amt]) => {
                const pct = Math.round((amt / summary.total_estimated) * 100);
                return (
                  <div key={cat} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium text-stone-700">{cat}</span>
                      <span className="text-stone-500">
                        ₹{amt.toLocaleString('en-IN')} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-700 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Expense Ledger */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-stone-200 p-6 h-fit">
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2 mb-4">
            <IndianRupee className="h-4 w-4 text-teal-700" />
            Shared Expense Ledger ({summary?.member_count || 1}{' '}
            {summary?.member_count === 1 ? 'traveler' : 'travelers'})
          </h3>

          {loading ? (
            <div className="h-40 bg-stone-100 rounded-xl animate-pulse" />
          ) : !summary?.items?.length ? (
            <div className="text-center py-10 text-sm text-stone-500 border border-dashed border-stone-200 rounded-xl">
              No shared expenses logged yet. Add hotels, cabs, or use &ldquo;Sync Entry Fees to
              Budget&rdquo; from your Itinerary tab.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {summary.items.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-stone-100 text-stone-600">
                      {item.category}
                    </span>
                    <p className="font-semibold text-stone-900 text-sm mt-1">{item.title}</p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-bold text-stone-900">
                        Est: ₹{item.estimated_cost.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-teal-700 font-medium">
                        Actual: ₹{item.actual_cost.toLocaleString('en-IN')}
                      </p>
                    </div>
                    {!isViewer && (
                    <button
                      onClick={() => handleDeleteExpense(item.id)}
                      title="Delete expense"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
