import React, { useEffect, useState } from 'react';
import { IndianRupee, Plus, Trash2, Users, Wallet } from 'lucide-react';
import apiClient from '../../api/client';

const CATEGORIES = ['Accommodation', 'Transport', 'Activities', 'Food & Dining', 'Shopping', 'Other'];

export default function BudgetTab({ tripId }) {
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

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Estimated</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              ₹{summary.total_estimated.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Actual Spent</p>
            <p className="text-2xl font-extrabold text-indigo-600 mt-1">
              ₹{summary.total_actual.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> Per Person (Est.)
            </p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              ₹{summary.per_person_estimated.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5" /> Per Person (Actual)
            </p>
            <p className="text-2xl font-extrabold text-violet-600 mt-1">
              ₹{summary.per_person_actual.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Expense Form */}
        <form
          onSubmit={handleAddExpense}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
        >
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-600" />
            Add Shared Expense (₹ INR)
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Expense Title *</label>
            <input
              type="text"
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Jaipur Heritage Haveli Stay"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Actual (₹)
              </label>
              <input
                type="number"
                min="0"
                step="50"
                value={actualCost}
                onChange={(e) => setActualCost(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
          >
            {saving ? 'Adding...' : 'Add Expense'}
          </button>
        </form>

        {/* Expense Ledger */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <IndianRupee className="h-4 w-4 text-indigo-600" />
            Shared Expense Ledger ({summary?.member_count || 1} members)
          </h3>

          {loading ? (
            <div className="h-40 bg-slate-100 rounded-xl animate-pulse" />
          ) : !summary?.items?.length ? (
            <div className="text-center py-10 text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No shared expenses logged yet. Add hotels, cabs, or entry tickets on the left.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {summary.items.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {item.category}
                    </span>
                    <p className="font-semibold text-slate-900 text-sm mt-1">{item.title}</p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">
                        Est: ₹{item.estimated_cost.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-indigo-600 font-medium">
                        Actual: ₹{item.actual_cost.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteExpense(item.id)}
                      title="Delete expense"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
