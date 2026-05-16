import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiPlus, FiSave, FiTrendingDown, FiCalendar, FiTag } from "react-icons/fi";
import api from "../api/api";
import { formatCurrency, formatDate, todayISO } from "../utils/format";

const initial = {
  date: todayISO(),
  category: "",
  description: "",
  amount: "",
  paidTo: "",
  paymentMethod: "Cash",
};

export default function Expenses() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await api.getExpenses();
    if (res?.success) setItems(res.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const total = items.reduce((s, x) => s + Number(x.amount || 0), 0);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || !form.description) {
      toast.error("Description and amount are required");
      return;
    }
    setSaving(true);
    const res = await api.addExpense(form);
    setSaving(false);
    if (res?.success) {
      toast.success("Expense recorded");
      setForm(initial);
      setShowForm(false);
      load();
    } else {
      toast.error(res?.message || "Failed to add expense");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Expenses</h1>
          <p className="text-sm text-gray-500">
            Track all welfare fund expenditure
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="btn-primary text-sm"
        >
          <FiPlus /> {showForm ? "Close" : "Add Expense"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500 font-semibold">
              Total Expenses
            </p>
            <p className="text-xl font-bold text-rose-600 mt-1">
              {formatCurrency(total)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <FiTrendingDown size={18} />
          </div>
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500 font-semibold">
              Records
            </p>
            <p className="text-xl font-bold text-gray-800 mt-1">{items.length}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <FiTag size={18} />
          </div>
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500 font-semibold">
              Latest Date
            </p>
            <p className="text-xl font-bold text-gray-800 mt-1">
              {items[0]?.date ? formatDate(items[0].date) : "—"}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-ocean-50 text-ocean-600 flex items-center justify-center">
            <FiCalendar size={18} />
          </div>
        </div>
      </div>

      {showForm && (
        <form onSubmit={onSubmit} className="card border border-brand-100">
          <div className="mb-4 pb-3 border-b border-gray-100">
            <h3 className="text-sm font-bold text-gray-800">Add Expense Entry</h3>
            <p className="text-xs text-gray-500">
              Fill details to keep expense records updated.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={onChange}
                className="input"
              />
            </div>
            <div>
              <label className="label">Category</label>
              <input
                name="category"
                value={form.category}
                onChange={onChange}
                className="input"
                placeholder="Donation, Medical..."
              />
            </div>
            <div>
              <label className="label">Amount</label>
              <input
                type="number"
                name="amount"
                value={form.amount}
                onChange={onChange}
                className="input"
              />
            </div>
            <div>
              <label className="label">Paid To</label>
              <input
                name="paidTo"
                value={form.paidTo}
                onChange={onChange}
                className="input"
              />
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select
                name="paymentMethod"
                value={form.paymentMethod}
                onChange={onChange}
                className="input"
              >
                <option>Cash</option>
                <option>Bank Transfer</option>
                <option>UPI</option>
                <option>Cheque</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="label">Description</label>
              <input
                name="description"
                value={form.description}
                onChange={onChange}
                className="input"
                placeholder="What was the expense for?"
              />
            </div>
          </div>
          <div className="flex justify-end mt-5">
            <button type="submit" className="btn-primary" disabled={saving}>
              <FiSave /> {saving ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-gray-100 bg-white shadow-card overflow-hidden">
        <div className="px-5 py-3 bg-slate-600 text-white font-bold tracking-widest text-center uppercase text-sm">
          Expense Records
        </div>
        <div className="table-wrap !rounded-none !border-0">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Description</th>
              <th>Paid To</th>
              <th>Method</th>
              <th className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-gray-400">
                  No expenses yet
                </td>
              </tr>
            ) : (
              items.map((x, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td>{formatDate(x.date)}</td>
                  <td>{x.category}</td>
                  <td>{x.description}</td>
                  <td>{x.paidTo}</td>
                  <td>{x.paymentMethod}</td>
                  <td className="text-right font-semibold text-rose-600">
                    {formatCurrency(x.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
