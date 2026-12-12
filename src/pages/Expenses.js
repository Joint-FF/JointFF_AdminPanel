import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  FiPlus,
  FiSave,
  FiTrendingDown,
  FiCalendar,
  FiTag,
  FiSearch,
  FiX,
  FiDollarSign,
  FiFileText,
  FiUser,
  FiCreditCard,
  FiBarChart2,
  FiFilter,
} from "react-icons/fi";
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

const CATEGORY_PRESETS = [
  "Medical",
  "Donation",
  "Funeral",
  "Education",
  "Utilities",
  "Maintenance",
  "Other",
];

// Same list on the website and in the app. An older entry's method (e.g. UPI) is still shown.
const PAYMENT_METHODS = ["Cash", "Easypaisa", "JazzCash", "Bank Transfer", "Cheque"];

const CATEGORY_STYLES = {
  Medical: "bg-rose-50 text-rose-700 ring-rose-200",
  Donation: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Funeral: "bg-slate-50 text-slate-700 ring-slate-200",
  Education: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  Utilities: "bg-amber-50 text-amber-700 ring-amber-200",
  Maintenance: "bg-sky-50 text-sky-700 ring-sky-200",
  Other: "bg-gray-50 text-gray-700 ring-gray-200",
};

const METHOD_STYLES = {
  Cash: "bg-emerald-50 text-emerald-700",
  "Bank Transfer": "bg-indigo-50 text-indigo-700",
  UPI: "bg-purple-50 text-purple-700",
  Easypaisa: "bg-green-50 text-green-700",
  JazzCash: "bg-red-50 text-red-700",
  Cheque: "bg-amber-50 text-amber-700",
};

function monthKey(d) {
  if (!d) return "";
  const x = new Date(d);
  if (isNaN(x)) return "";
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}

function FieldIcon({ icon: Icon, children }) {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      )}
      {children}
    </div>
  );
}

export default function Expenses() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [range, setRange] = useState({ from: "", to: "" });

  const load = async () => {
    setLoading(true);
    const res = await api.getExpenses();
    if (res?.success) setItems(res.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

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

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setRange({ from: "", to: "" });
  };

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => {
        const da = new Date(a.date || 0).getTime();
        const db = new Date(b.date || 0).getTime();
        return db - da;
      }),
    [items]
  );

  const allCategories = useMemo(() => {
    const set = new Set(CATEGORY_PRESETS);
    items.forEach((x) => {
      if (x.category) set.add(x.category);
    });
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sorted.filter((x) => {
      if (categoryFilter !== "all" && x.category !== categoryFilter) return false;
      if (range.from && new Date(x.date) < new Date(range.from)) return false;
      if (range.to && new Date(x.date) > new Date(range.to)) return false;
      if (!term) return true;
      return [x.category, x.description, x.paidTo, x.paymentMethod]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [sorted, search, categoryFilter, range]);

  const filteredTotal = filtered.reduce(
    (s, x) => s + Number(x.amount || 0),
    0
  );

  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(
    lastMonthDate.getMonth() + 1
  ).padStart(2, "0")}`;

  const totals = useMemo(() => {
    let all = 0;
    let thisMonth = 0;
    let lastMonth = 0;
    const byCat = {};
    items.forEach((x) => {
      const amt = Number(x.amount || 0);
      all += amt;
      const k = monthKey(x.date);
      if (k === thisMonthKey) thisMonth += amt;
      if (k === lastMonthKey) lastMonth += amt;
      const cat = x.category || "Other";
      byCat[cat] = (byCat[cat] || 0) + amt;
    });
    const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
    return {
      all,
      thisMonth,
      lastMonth,
      topCategory: topCat ? { name: topCat[0], amount: topCat[1] } : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const monthDelta =
    totals.lastMonth > 0
      ? ((totals.thisMonth - totals.lastMonth) / totals.lastMonth) * 100
      : null;

  const setCategory = (v) => setForm((f) => ({ ...f, category: v }));
  const setMethod = (v) => setForm((f) => ({ ...f, paymentMethod: v }));

  const categoryBadge = (cat) =>
    `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${
      CATEGORY_STYLES[cat] || CATEGORY_STYLES.Other
    }`;

  const methodBadge = (m) =>
    `inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
      METHOD_STYLES[m] || "bg-gray-50 text-gray-700"
    }`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div className="page-head">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gray-400 font-semibold">
            Welfare Fund / Expenses
          </p>
          <h1 className="text-3xl font-semibold text-gray-800 leading-tight">
            Expense Ledger.
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Record and review every outgoing payment from the welfare fund.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className={showForm ? "btn-outline text-sm" : "btn-primary text-sm"}
        >
          {showForm ? (
            <>
              <FiX /> Close
            </>
          ) : (
            <>
              <FiPlus /> Add Expense
            </>
          )}
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative rounded-2xl border border-white/60 shadow-card p-4 overflow-hidden bg-gradient-to-br from-rose-100 via-rose-50 to-white">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-rose-700/80">
                Total Expenses
              </p>
              <p className="text-xl font-extrabold text-gray-900 mt-1.5 leading-tight truncate">
                {formatCurrency(totals.all)}
              </p>
              <p className="text-[11px] text-gray-500 mt-1.5 truncate">
                {items.length} record{items.length === 1 ? "" : "s"} all-time
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-rose-200/70 text-rose-700 flex items-center justify-center shrink-0">
              <FiTrendingDown size={16} />
            </div>
          </div>
        </div>

        <div className="relative rounded-2xl border border-white/60 shadow-card p-4 overflow-hidden bg-gradient-to-br from-indigo-100 via-indigo-50 to-white">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-indigo-700/80">
                This Month
              </p>
              <p className="text-xl font-extrabold text-gray-900 mt-1.5 leading-tight truncate">
                {formatCurrency(totals.thisMonth)}
              </p>
              <p className="text-[11px] text-gray-500 mt-1.5 truncate">
                {monthDelta == null ? (
                  "No prior month data"
                ) : (
                  <span
                    className={
                      monthDelta > 0
                        ? "text-rose-600 font-semibold"
                        : monthDelta < 0
                        ? "text-emerald-600 font-semibold"
                        : "text-gray-500"
                    }
                  >
                    {monthDelta > 0 ? "▲" : monthDelta < 0 ? "▼" : "•"}{" "}
                    {Math.abs(monthDelta).toFixed(1)}% vs last
                  </span>
                )}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-200/70 text-indigo-700 flex items-center justify-center shrink-0">
              <FiCalendar size={16} />
            </div>
          </div>
        </div>

        <div className="relative rounded-2xl border border-white/60 shadow-card p-4 overflow-hidden bg-gradient-to-br from-amber-100 via-amber-50 to-white">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-amber-700/80">
                Last Month
              </p>
              <p className="text-xl font-extrabold text-gray-900 mt-1.5 leading-tight truncate">
                {formatCurrency(totals.lastMonth)}
              </p>
              <p className="text-[11px] text-gray-500 mt-1.5 truncate">
                Closed period reference
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
              <FiBarChart2 size={16} />
            </div>
          </div>
        </div>

        <div className="relative rounded-2xl border border-white/60 shadow-card p-4 overflow-hidden bg-gradient-to-br from-emerald-100 via-emerald-50 to-white">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-emerald-700/80">
                Top Category
              </p>
              <p className="text-xl font-extrabold text-gray-900 mt-1.5 leading-tight truncate">
                {totals.topCategory ? totals.topCategory.name : "—"}
              </p>
              <p className="text-[11px] text-gray-500 mt-1.5 truncate">
                {totals.topCategory
                  ? formatCurrency(totals.topCategory.amount)
                  : "No expenses yet"}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
              <FiTag size={16} />
            </div>
          </div>
        </div>
      </div>

      {/* Add Expense form */}
      {showForm && (
        <form
          onSubmit={onSubmit}
          className="card !p-0 overflow-hidden border-brand-100"
        >
          <div className="flex items-start gap-3 px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-brand-50/60 to-transparent">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0 ring-1 ring-brand-100">
              <FiPlus size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-gray-800">
                Record New Expense
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Capture every disbursement against the fund.
              </p>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div>
              <label className="label">Category</label>
              <div className="flex gap-2 flex-wrap">
                {CATEGORY_PRESETS.map((c) => {
                  const active = form.category === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                        active
                          ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                          : "bg-white border-gray-200 text-gray-700 hover:border-brand-300 hover:text-brand-700"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
              <FieldIcon icon={FiTag}>
                <input
                  name="category"
                  value={form.category}
                  onChange={onChange}
                  className="input pl-10 mt-2"
                  placeholder="Or type a custom category"
                />
              </FieldIcon>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="label">Date</label>
                <FieldIcon icon={FiCalendar}>
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={onChange}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    onFocus={(e) => e.currentTarget.showPicker?.()}
                    className="input pl-10"
                  />
                </FieldIcon>
              </div>
              <div>
                <label className="label">Amount (PKR)</label>
                <FieldIcon icon={FiDollarSign}>
                  <input
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={onChange}
                    className="input pl-10"
                    placeholder="0"
                    min="0"
                  />
                </FieldIcon>
              </div>
              <div>
                <label className="label">Paid To</label>
                <FieldIcon icon={FiUser}>
                  <input
                    name="paidTo"
                    value={form.paidTo}
                    onChange={onChange}
                    className="input pl-10"
                    placeholder="Recipient or vendor"
                  />
                </FieldIcon>
              </div>
            </div>
            <div>
              <label className="label">Payment Method</label>
              <div className="flex gap-2 flex-wrap">
                {(!form.paymentMethod || PAYMENT_METHODS.includes(form.paymentMethod)
                  ? PAYMENT_METHODS
                  : [...PAYMENT_METHODS, form.paymentMethod]
                ).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`px-3.5 py-2 rounded-xl border text-sm font-medium transition ${
                      form.paymentMethod === m
                        ? "bg-ocean-600 text-white border-ocean-600 shadow-sm"
                        : "bg-white border-gray-200 text-gray-700 hover:border-ocean-300 hover:text-ocean-700"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Description</label>
              <FieldIcon icon={FiFileText}>
                <input
                  name="description"
                  value={form.description}
                  onChange={onChange}
                  className="input pl-10"
                  placeholder="What was this expense for?"
                />
              </FieldIcon>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setForm(initial);
                  setShowForm(false);
                }}
                className="btn-outline text-sm"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary text-sm"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <FiSave /> Save Expense
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter bar */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="label">Search</label>
            <FieldIcon icon={FiSearch}>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
                placeholder="Search by description, paid-to or category…"
              />
            </FieldIcon>
          </div>
          <div className="md:col-span-3">
            <label className="label">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input"
            >
              <option value="all">All categories</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="label">From</label>
            <input
              type="date"
              value={range.from}
              onChange={(e) => setRange({ ...range, from: e.target.value })}
              onClick={(e) => e.currentTarget.showPicker?.()}
              onFocus={(e) => e.currentTarget.showPicker?.()}
              className="input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="label">To</label>
            <input
              type="date"
              value={range.to}
              onChange={(e) => setRange({ ...range, to: e.target.value })}
              onClick={(e) => e.currentTarget.showPicker?.()}
              onFocus={(e) => e.currentTarget.showPicker?.()}
              className="input"
            />
          </div>
          <div className="md:col-span-1">
            <button
              type="button"
              onClick={resetFilters}
              className="btn-outline w-full text-xs"
              title="Reset filters"
            >
              <FiFilter /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-gray-100 bg-white shadow-card overflow-hidden">
        <div className="px-5 py-3 bg-gradient-to-r from-[#111827] via-[#17223b] to-[#111827] text-white text-sm flex items-center justify-between">
          <p className="font-semibold">
            Expense Records{" "}
            <span className="text-amber-300 italic">({filtered.length})</span>
          </p>
          <div className="hidden md:flex items-center gap-5 text-[12px] text-slate-200">
            <span>
              Filtered Total{" "}
              <b className="text-amber-300">{formatCurrency(filteredTotal)}</b>
            </span>
            <span>
              All-time{" "}
              <b className="text-white">{formatCurrency(totals.all)}</b>
            </span>
          </div>
        </div>
        <div className="overflow-auto max-h-[640px]">
          <table className="min-w-full text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-[#f6f3ed] text-black">
              <tr>
                <th className="px-3 py-3 text-left font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">
                  Date
                </th>
                <th className="px-3 py-3 text-left font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">
                  Category
                </th>
                <th className="px-3 py-3 text-left font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">
                  Description
                </th>
                <th className="px-3 py-3 text-left font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">
                  Paid To
                </th>
                <th className="px-3 py-3 text-left font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">
                  Method
                </th>
                <th className="px-3 py-3 text-right font-semibold text-[13px] whitespace-nowrap">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    Loading…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-300 flex items-center justify-center">
                        <FiTrendingDown size={20} />
                      </div>
                      <p className="text-sm text-gray-500 font-medium">
                        {items.length === 0
                          ? "No expenses recorded yet"
                          : "No expenses match the current filter"}
                      </p>
                      {items.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setShowForm(true)}
                          className="btn-primary text-xs mt-2"
                        >
                          <FiPlus /> Add your first expense
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((x, i) => (
                  <tr
                    key={i}
                    className={`border-t border-slate-100 ${
                      i % 2 === 1 ? "bg-slate-50/60" : ""
                    } hover:bg-amber-50/40 transition-colors`}
                  >
                    <td className="px-3 py-2.5 text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {formatDate(x.date)}
                    </td>
                    <td className="px-3 py-2.5 border-r border-slate-100 whitespace-nowrap">
                      <span className={categoryBadge(x.category)}>
                        {x.category || "Other"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-800 border-r border-slate-100">
                      {x.description || (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 border-r border-slate-100">
                      {x.paidTo || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-2.5 border-r border-slate-100 whitespace-nowrap">
                      <span className={methodBadge(x.paymentMethod)}>
                        <FiCreditCard size={11} />
                        {x.paymentMethod || "Cash"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-rose-600 whitespace-nowrap">
                      {formatCurrency(x.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot className="sticky bottom-0 bg-gradient-to-r from-[#3f4650] via-[#0f172a] to-[#0f172a] text-white border-t-2 border-[#0b1220]">
                <tr className="font-bold">
                  <td
                    className="px-3 py-3 text-left uppercase tracking-widest text-xs"
                    colSpan={5}
                  >
                    Filtered Total
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-amber-300">
                    {formatCurrency(filteredTotal)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
