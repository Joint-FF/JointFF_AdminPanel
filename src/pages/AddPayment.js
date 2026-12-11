import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FiSave,
  FiArrowLeft,
  FiHash,
  FiCalendar,
  FiUser,
  FiDollarSign,
  FiCreditCard,
  FiUserCheck,
  FiCheckCircle,
  FiFileText,
  FiTrendingUp,
  FiAlertCircle,
  FiPrinter,
  FiX,
  FiSearch,
  FiChevronDown,
} from "react-icons/fi";
import api from "../api/api";
import { todayISO, generateReceiptNo, formatCurrency } from "../utils/format";
import { isNative } from "../utils/native";
import SavePaymentDialog from "../components/SavePaymentDialog";

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const WEB_PAYMENT_METHODS = ["Cash", "Bank Transfer", "UPI", "Cheque", "Other"];
const APP_PAYMENT_METHODS = ["Cash", "Easypaisa", "JazzCash", "Bank Transfer", "Cheque", "Other"];

const STATUS_OPTIONS = [
  { value: "Paid", color: "emerald" },
  { value: "Partial", color: "amber" },
  { value: "Pending", color: "rose" },
];

// A function, so every new payment gets its own receipt number and today's date.
const newPayment = () => ({
  receiptNo: generateReceiptNo(),
  date: todayISO(),
  month: months[new Date().getMonth()],
  memberId: "",
  memberName: "",
  monthlyContribution: "",
  dueAmount: "",
  receivedAmount: 0,
  paymentMethod: "Cash",
  receivedBy: "Admin",
  status: "Paid",
  notes: "",
});

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="card">
      <div className="flex items-start gap-3 mb-4 pb-3 border-b border-gray-100">
        <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
          {Icon && <Icon size={18} />}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-gray-800">{title}</h3>
          {subtitle && (
            <p className="text-xs text-gray-500">{subtitle}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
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

function MemberSearchSelect({ members, value, onSelect }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selected = useMemo(
    () => members.find((m) => String(m.memberId) === String(value)),
    [members, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      [m.memberId, m.name, m.mobile, m.familyGroup]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [members, query]);

  const displayLabel = selected
    ? `${selected.memberId} — ${selected.name}`
    : "";

  return (
    <div ref={wrapRef} className="relative">
      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
      <FiChevronDown
        className={`absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none transition-transform ${
          open ? "rotate-180" : ""
        }`}
      />
      <input
        value={open ? query : displayLabel}
        onChange={(e) => {
          setQuery(e.target.value);
          if (!open) setOpen(true);
        }}
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        placeholder="Search by name, ID or mobile…"
        className="input pl-10 pr-9"
        autoComplete="off"
      />
      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-3 py-3 text-sm text-gray-400">No members found</p>
          ) : (
            filtered.map((m) => {
              const isActive = String(m.memberId) === String(value);
              return (
                <button
                  key={m.memberId}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onSelect(m.memberId);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`w-full text-left px-3 py-2 border-b border-gray-50 last:border-b-0 hover:bg-brand-50 ${
                    isActive ? "bg-brand-50/70" : ""
                  }`}
                >
                  <p className="text-sm font-semibold text-gray-800 leading-tight">
                    {m.name}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {m.memberId}
                    {m.mobile ? ` • ${m.mobile}` : ""}
                    {m.familyGroup ? ` • ${m.familyGroup}` : ""}
                  </p>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default function AddPayment() {
  const [form, setForm] = useState(newPayment);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [askSave, setAskSave] = useState(false);
  const dueInputRef = useRef(null);
  const native = isNative();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { receiptNo: routeReceiptNo } = useParams();
  const queryReceiptNo = searchParams.get("receiptNo") || "";
  const editingReceiptNo = decodeURIComponent(queryReceiptNo || routeReceiptNo || "");
  const isEditMode = Boolean(queryReceiptNo || routeReceiptNo);
  const prefillMemberId = decodeURIComponent(searchParams.get("memberId") || "");

  useEffect(() => {
    (async () => {
      const [mRes, pRes] = await Promise.all([api.getMembers(), api.getPayments()]);
      const list = mRes?.success ? mRes.data || [] : [];
      setMembers(list);

      if (isEditMode) {
        const payments = pRes?.success ? pRes.data || [] : [];
        const existing = payments.find(
          (p) => String(p.receiptNo).toLowerCase() === editingReceiptNo.toLowerCase()
        );
        if (!existing) {
          toast.error("Payment not found");
          navigate("/reports");
          return;
        }
        const memberMonthly =
          list.find((mm) => String(mm.memberId) === String(existing.memberId))
            ?.monthlyAmount ?? "";
        setForm((f) => ({
          ...f,
          ...existing,
          monthlyContribution:
            existing.monthlyContribution ?? memberMonthly,
          dueAmount: existing.dueAmount ?? "",
          receivedAmount: existing.receivedAmount ?? "",
          pendingAmount: existing.pendingAmount ?? "",
          paymentMethod: existing.paymentMethod || "Cash",
          receivedBy: existing.receivedBy || "Admin",
          status: existing.status || "Paid",
          notes: existing.notes || "",
        }));
      } else if (prefillMemberId) {
        const mem = list.find(
          (mm) => String(mm.memberId) === String(prefillMemberId)
        );
        if (mem) {
          setForm((f) => ({
            ...f,
            memberId: mem.memberId,
            memberName: mem.name || "",
            monthlyContribution: mem.monthlyAmount ?? "",
            dueAmount: mem.monthlyAmount ?? "",
          }));
        }
      }
    })();
  }, [editingReceiptNo, isEditMode, navigate, prefillMemberId]);

  const dueNum = Number(form.dueAmount || 0);
  const recNum = Number(form.receivedAmount || 0);
  const pendingAmount = useMemo(
    () => Math.max(dueNum - recNum, 0),
    [dueNum, recNum]
  );
  const advanceAmount = useMemo(
    () => Math.max(recNum - dueNum, 0),
    [dueNum, recNum]
  );

  const dueMode =
    dueNum === 300
      ? "300"
      : dueNum === 500
      ? "500"
      : dueNum === 1000
      ? "1000"
      : "other";

  const selectedMember = useMemo(
    () => members.find((m) => String(m.memberId) === String(form.memberId)),
    [members, form.memberId]
  );

  const onChange = (e) => {
    const { name, value } = e.target;
    if (name === "memberId") {
      const mem = members.find((m) => String(m.memberId) === String(value));
      setForm((f) => ({
        ...f,
        memberId: value,
        memberName: mem?.name || "",
        monthlyContribution: mem?.monthlyAmount ?? "",
        dueAmount: mem?.monthlyAmount ?? "",
      }));
      return;
    }
    if (name === "date") {
      const d = value ? new Date(value) : null;
      const monthName =
        d && !isNaN(d.getTime()) ? months[d.getMonth()] : undefined;
      setForm((f) => ({
        ...f,
        date: value,
        ...(monthName ? { month: monthName } : {}),
      }));
      return;
    }
    if (name === "monthlyContribution") {
      setForm((f) => ({ ...f, monthlyContribution: value, dueAmount: value }));
      return;
    }
    if (name === "dueAmount") {
      setForm((f) => ({ ...f, dueAmount: value, monthlyContribution: value }));
      return;
    }
    setForm((f) => ({ ...f, [name]: value }));
  };

  const setDue = (v) =>
    setForm((f) => ({ ...f, dueAmount: v, monthlyContribution: v }));
  const focusDueInput = () => {
    const el = dueInputRef.current;
    if (el) {
      el.focus();
      el.select?.();
    }
  };
  // Keep showing the stored method when editing a payment whose method is not in the list.
  const baseMethods = native ? APP_PAYMENT_METHODS : WEB_PAYMENT_METHODS;
  const paymentMethods =
    !form.paymentMethod || baseMethods.includes(form.paymentMethod)
      ? baseMethods
      : [...baseMethods, form.paymentMethod];
  const setMethod = (v) => setForm((f) => ({ ...f, paymentMethod: v }));
  const setStatus = (v) => setForm((f) => ({ ...f, status: v }));

  const autoStatus = () => {
    if (recNum <= 0) return "Pending";
    if (recNum >= dueNum) return "Paid";
    return "Partial";
  };

  useEffect(() => {
    setForm((f) => {
      const next = autoStatus();
      return f.status !== next ? { ...f, status: next } : f;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dueNum, recNum]);

  const isComplete = () => {
    if (form.memberId && form.receivedAmount) return true;
    toast.error("Member and received amount are required");
    return false;
  };

  const savePayment = async ({ printReceipt, share = false }) => {
    if (!isComplete()) return;
    setLoading(true);
    const payload = { ...form, pendingAmount };
    const res = isEditMode
      ? await api.updatePayment(payload)
      : await api.addPayment(payload);
    setLoading(false);
    if (res?.success) {
      toast.success(isEditMode ? "Payment updated" : "Payment saved");
      if (printReceipt) {
        navigate("/receipt", {
          state: { payment: payload, mobile: selectedMember?.mobile || "", share },
          replace: native, // Back should not return to a form that is already saved
        });
      } else {
        navigate("/reports", { replace: native });
      }
    } else {
      toast.error(
        res?.message ||
          (isEditMode ? "Failed to update payment" : "Failed to save payment")
      );
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (native) {
      if (isComplete()) setAskSave(true);
      return;
    }
    savePayment({ printReceipt: false });
  };

  const presetCls = (active) =>
    `flex-1 min-w-[80px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition ${
      active
        ? "bg-brand-600 text-white border-brand-600 shadow-sm"
        : "bg-white border-gray-200 text-gray-700 hover:border-brand-300 hover:text-brand-700"
    }`;

  const summaryStatusStyle = {
    Paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
    Partial: "bg-amber-100 text-amber-800 border-amber-200",
    Pending: "bg-rose-100 text-rose-800 border-rose-200",
  };

  return (
    <div className="space-y-5">
      <div className="page-head">
        <button
          onClick={() => navigate(-1)}
          className="text-sm text-gray-500 hover:text-gray-800 inline-flex items-center gap-1.5"
        >
          <FiArrowLeft /> Back
        </button>
        <h1 className="text-2xl font-bold text-gray-800 mt-1">
          {isEditMode ? "Edit Payment" : "Record Payment"}
        </h1>
        <p className="text-sm text-gray-500">
          {isEditMode
            ? "Update payment details and re-generate receipt"
            : "Enter payment details to generate a receipt"}
        </p>
      </div>

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Section
              icon={FiHash}
              title="Receipt Information"
              subtitle="Auto-generated; you can override if needed"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="label">Receipt No</label>
                  <FieldIcon icon={FiHash}>
                    <input
                      name="receiptNo"
                      value={form.receiptNo}
                      onChange={onChange}
                      disabled={isEditMode}
                      className="input pl-10"
                    />
                  </FieldIcon>
                </div>
                <div>
                  <label className="label">Date</label>
                  <FieldIcon icon={FiCalendar}>
                    <input
                      name="date"
                      type="date"
                      value={form.date}
                      onChange={onChange}
                      onClick={(e) => e.currentTarget.showPicker?.()}
                      onFocus={(e) => e.currentTarget.showPicker?.()}
                      className="input pl-10"
                    />
                  </FieldIcon>
                </div>
                <div>
                  <label className="label">Month</label>
                  <select
                    name="month"
                    value={form.month}
                    onChange={onChange}
                    className="input"
                  >
                    {months.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
            </Section>

            <Section
              icon={FiUser}
              title="Member"
              subtitle="Pick the member receiving this payment"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="label">Select Member</label>
                  <MemberSearchSelect
                    members={members}
                    value={form.memberId}
                    onSelect={(id) =>
                      onChange({ target: { name: "memberId", value: id } })
                    }
                  />
                </div>
                <div>
                  <label className="label">Member Name</label>
                  <FieldIcon icon={FiUser}>
                    <input
                      name="memberName"
                      value={form.memberName}
                      onChange={onChange}
                      className="input pl-10"
                      placeholder="Full name"
                    />
                  </FieldIcon>
                </div>
              </div>
              {selectedMember && (
                <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-ocean-500 text-white flex items-center justify-center font-bold">
                    {(selectedMember.name || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-800 truncate">
                      {selectedMember.name}
                    </p>
                    <p className="text-xs text-gray-600 truncate">
                      {selectedMember.memberId}
                      {selectedMember.familyGroup
                        ? ` • ${selectedMember.familyGroup}`
                        : ""}
                      {selectedMember.mobile
                        ? ` • ${selectedMember.mobile}`
                        : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">
                      Monthly
                    </p>
                    <p className="text-sm font-bold text-brand-700">
                      {formatCurrency(selectedMember.monthlyAmount)}
                    </p>
                  </div>
                </div>
              )}
            </Section>

            <Section
              icon={FiDollarSign}
              title="Amount"
              subtitle="Due is the expected amount; pending is auto-calculated"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-3">
                  <label className="label">Monthly Selected Amount</label>
                  <FieldIcon icon={FiDollarSign}>
                    <input
                      name="monthlyContribution"
                      type="number"
                      value={form.monthlyContribution ?? ""}
                      onChange={onChange}
                      className="input pl-10"
                      placeholder="Select a member to auto-fill"
                      min="0"
                    />
                  </FieldIcon>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Pre-filled from the member's profile — edit if this payment uses a different rate.
                  </p>
                </div>
                <div className="md:col-span-3">
                  <label className="label">Due Amount</label>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setDue(300)}
                      className={presetCls(dueMode === "300")}
                    >
                      Rs. 300
                    </button>
                    <button
                      type="button"
                      onClick={() => setDue(500)}
                      className={presetCls(dueMode === "500")}
                    >
                      Rs. 500
                    </button>
                    <button
                      type="button"
                      onClick={() => setDue(1000)}
                      className={presetCls(dueMode === "1000")}
                    >
                      Rs. 1000
                    </button>
                    <button
                      type="button"
                      onClick={focusDueInput}
                      className={presetCls(dueMode === "other")}
                    >
                      Other
                    </button>
                  </div>
                  <FieldIcon icon={FiDollarSign}>
                    <input
                      ref={dueInputRef}
                      name="dueAmount"
                      type="number"
                      value={form.dueAmount}
                      onChange={onChange}
                      className="input pl-10 mt-2"
                      placeholder="Enter amount"
                      min="0"
                    />
                  </FieldIcon>
                </div>
                <div>
                  <label className="label">Received Amount</label>
                  <FieldIcon icon={FiTrendingUp}>
                    <input
                      name="receivedAmount"
                      type="number"
                      value={form.receivedAmount}
                      onChange={onChange}
                      className="input pl-10"
                      placeholder="0"
                      min="0"
                    />
                  </FieldIcon>
                </div>
                <div>
                  <label className="label">Pending</label>
                  <FieldIcon icon={FiAlertCircle}>
                    <input
                      value={pendingAmount}
                      readOnly
                      className={`input pl-10 ${
                        pendingAmount > 0
                          ? "bg-rose-50 text-rose-700 font-semibold"
                          : "bg-gray-50 text-gray-700"
                      }`}
                    />
                  </FieldIcon>
                </div>
                <div>
                  <label className="label">Advance</label>
                  <FieldIcon icon={FiCheckCircle}>
                    <input
                      value={advanceAmount}
                      readOnly
                      className={`input pl-10 ${
                        advanceAmount > 0
                          ? "bg-emerald-50 text-emerald-700 font-semibold"
                          : "bg-gray-50 text-gray-700"
                      }`}
                    />
                  </FieldIcon>
                </div>
              </div>
            </Section>

            <Section
              icon={FiCreditCard}
              title="Payment Details"
              subtitle="How and by whom the payment was received"
            >
              <div className="space-y-3">
                <div>
                  <label className="label">Payment Method</label>
                  <div className="flex gap-2 flex-wrap">
                    {paymentMethods.map((m) => (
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="label">Received By</label>
                    <FieldIcon icon={FiUserCheck}>
                      <input
                        name="receivedBy"
                        value={form.receivedBy}
                        onChange={onChange}
                        className="input pl-10"
                        placeholder="Collector name"
                      />
                    </FieldIcon>
                  </div>
                  <div>
                    <label className="label">Status</label>
                    <div className="flex gap-2">
                      {STATUS_OPTIONS.map((s) => {
                        const active = form.status === s.value;
                        const palette = {
                          emerald: active
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50",
                          amber: active
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-white text-amber-700 border-amber-200 hover:bg-amber-50",
                          rose: active
                            ? "bg-rose-600 text-white border-rose-600"
                            : "bg-white text-rose-700 border-rose-200 hover:bg-rose-50",
                        }[s.color];
                        return (
                          <button
                            key={s.value}
                            type="button"
                            onClick={() => setStatus(s.value)}
                            className={`flex-1 px-3 py-2 rounded-xl border text-sm font-semibold transition ${palette}`}
                          >
                            {s.value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </Section>

            <Section
              icon={FiFileText}
              title="Notes"
              subtitle="Optional — anything to remember about this payment"
            >
              <textarea
                name="notes"
                value={form.notes}
                onChange={onChange}
                className="input min-h-[90px]"
                placeholder="Any extra notes…"
              />
            </Section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <div className="card overflow-hidden p-0">
              <div className="bg-gradient-to-br from-brand-600 to-ocean-700 text-white px-5 py-4">
                <p className="text-[11px] uppercase tracking-widest opacity-80">
                  Payment Summary
                </p>
                <p className="text-xs opacity-90 mt-1">
                  {form.memberName || "No member selected"}
                </p>
                <p className="text-[11px] opacity-70">
                  Receipt {form.receiptNo} • {form.month}
                </p>
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
                    Due
                  </span>
                  <span className="text-sm font-bold text-gray-800">
                    {formatCurrency(dueNum)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
                    Received
                  </span>
                  <span className="text-base font-bold text-brand-700">
                    {formatCurrency(recNum)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
                    Pending
                  </span>
                  <span
                    className={`text-sm font-bold ${
                      pendingAmount > 0 ? "text-rose-700" : "text-gray-400"
                    }`}
                  >
                    {formatCurrency(pendingAmount)}
                  </span>
                </div>
                {advanceAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
                      Advance
                    </span>
                    <span className="text-sm font-bold text-emerald-700">
                      {formatCurrency(advanceAmount)}
                    </span>
                  </div>
                )}
                <div className="pt-3 border-t border-gray-100">
                  <p className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold mb-2">
                    Status
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-bold ${
                      summaryStatusStyle[form.status] ||
                      "bg-gray-100 text-gray-700 border-gray-200"
                    }`}
                  >
                    {form.status === "Paid" && <FiCheckCircle size={14} />}
                    {form.status === "Pending" && <FiAlertCircle size={14} />}
                    {form.status === "Partial" && <FiAlertCircle size={14} />}
                    {form.status}
                  </span>
                </div>
                {dueNum > 0 && (
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                      <span>Collection</span>
                      <span className="font-semibold">
                        {Math.min(
                          100,
                          Math.round((recNum / dueNum) * 100)
                        )}
                        %
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          recNum >= dueNum
                            ? "bg-emerald-500"
                            : recNum > 0
                            ? "bg-amber-500"
                            : "bg-rose-500"
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            (recNum / dueNum) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className={`grid gap-2 ${native ? "grid-cols-2" : "grid-cols-3"}`}>
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="btn-outline !px-2 text-sm"
                disabled={loading}
                title="Cancel"
              >
                <FiX /> Cancel
              </button>
              <button
                type="submit"
                className="btn-primary !px-2 text-sm"
                disabled={loading}
                title="Save payment"
              >
                {loading ? (
                  <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                ) : (
                  <FiSave />
                )}
                {loading ? "Saving…" : "Save"}
              </button>
              {/* The phone app offers this as "Save & share" in the save dialog. */}
              {!native && <button
                type="button"
                onClick={() => savePayment({ printReceipt: true })}
                className="btn-secondary !px-2 text-sm"
                disabled={loading}
                title="Save and open printable receipt"
              >
                <FiPrinter /> Receipt
              </button>}
            </div>
          </aside>
        </div>
      </form>

      <SavePaymentDialog
        open={askSave}
        payment={form}
        pending={pendingAmount}
        loading={loading}
        onSave={() => savePayment({ printReceipt: false })}
        onShare={() => savePayment({ printReceipt: true, share: true })}
        onCancel={() => setAskSave(false)}
      />
    </div>
  );
}
