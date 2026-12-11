import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FiSave,
  FiArrowLeft,
  FiHash,
  FiUser,
  FiUsers,
  FiPhone,
  FiMapPin,
  FiCalendar,
  FiDollarSign,
  FiRefreshCw,
  FiCheckCircle,
  FiXCircle,
  FiHome,
  FiChevronRight,
  FiRotateCcw,
} from "react-icons/fi";
import api from "../api/api";
import { todayISO, formatCurrency, formatDate } from "../utils/format";

const generateMemberId = (existing = []) => {
  const nums = existing
    .map((m) => {
      const match = String(m.memberId || "").match(/(\d+)/);
      return match ? Number(match[1]) : 0;
    })
    .filter(Boolean);
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `MBR-${String(next).padStart(3, "0")}`;
};

const initial = {
  memberId: "",
  name: "",
  fatherName: "",
  mobile: "",
  familyGroup: "",
  address: "",
  monthlyAmount: "",
  joiningDate: todayISO(),
  status: "Active",
};

function Section({ icon: Icon, title, subtitle, step, children }) {
  return (
    <section className="card !p-0 overflow-hidden">
      <div className="flex items-start gap-3 px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50/60 to-transparent">
        <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0 ring-1 ring-brand-100">
          {Icon && <Icon size={18} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-gray-800">{title}</h3>
            {step && (
              <span className="text-[10px] uppercase tracking-wider font-bold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded">
                {step}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="p-5">{children}</div>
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

// <input type="date"> only accepts yyyy-mm-dd. Stored joining dates can be other
// formats, so read them the same way formatDate does and write them back as yyyy-mm-dd.
function toDateInput(raw) {
  if (!raw) return "";
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (isNaN(d)) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

// Members whose record has no monthly amount: use the amount on their latest payment,
// the same fallback the Members and Reports pages use.
function monthlyFromPayments(member, payments) {
  const onRecord = Number(member.monthlyAmount || 0);
  if (onRecord > 0) return onRecord;
  let best = null;
  payments.forEach((p) => {
    const sameMember =
      (member.memberId && String(p.memberId || "") === String(member.memberId)) ||
      (member.name && p.memberName === member.name);
    const amt = Number(p.monthlyContribution ?? p.dueAmount ?? 0);
    if (!sameMember || !amt) return;
    const t = new Date(p.date).getTime() || 0;
    if (!best || t > best.t) best = { t, amt };
  });
  return best ? best.amt : "";
}

export default function AddMember() {
  const [form, setForm] = useState(initial);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { memberId: routeMemberId } = useParams();
  const editingId = decodeURIComponent(routeMemberId || "");
  const isEditMode = Boolean(routeMemberId);

  useEffect(() => {
    (async () => {
      const [res, pay] = await Promise.all([api.getMembers(), api.getPayments()]);
      const list = res?.success && Array.isArray(res.data) ? res.data : [];
      setMembers(list);
      if (isEditMode) {
        const existing = list.find(
          (m) => String(m.memberId).toLowerCase() === editingId.toLowerCase()
        );
        if (existing) {
          const payments = pay?.success && Array.isArray(pay.data) ? pay.data : [];
          setForm({
            ...initial,
            ...existing,
            monthlyAmount: monthlyFromPayments(existing, payments),
            joiningDate: toDateInput(existing.joiningDate) || todayISO(),
          });
        } else {
          toast.error("Member not found");
          navigate("/members");
        }
      } else {
        setForm((f) =>
          f.memberId ? f : { ...f, memberId: generateMemberId(list) }
        );
      }
    })();
  }, [editingId, isEditMode, navigate]);

  const onChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const monthlyInputRef = useRef(null);
  const setMonthly = (v) => setForm((f) => ({ ...f, monthlyAmount: v }));
  const focusMonthlyInput = () => {
    const el = monthlyInputRef.current;
    if (el) {
      el.focus();
      el.select?.();
    }
  };
  const setStatus = (v) => setForm((f) => ({ ...f, status: v }));

  const monthlyNum = Number(form.monthlyAmount || 0);
  const monthlyMode =
    monthlyNum === 300
      ? "300"
      : monthlyNum === 500
      ? "500"
      : monthlyNum === 1000
      ? "1000"
      : "other";

  const initials = useMemo(() => {
    if (!form.name) return "?";
    return form.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join("");
  }, [form.name]);

  const idTaken = useMemo(
    () =>
      form.memberId &&
      members.some(
        (m) =>
          String(m.memberId).toLowerCase() === form.memberId.toLowerCase() &&
          String(m.memberId).toLowerCase() !== editingId.toLowerCase()
      ),
    [members, form.memberId, editingId]
  );

  const completion = useMemo(() => {
    const checks = [
      form.memberId,
      form.name,
      form.mobile,
      form.fatherName,
      form.familyGroup,
      form.address,
      monthlyNum > 0,
      form.joiningDate,
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [form, monthlyNum]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.memberId || !form.name || !form.mobile) {
      toast.error("Member ID, Name, and Mobile are required");
      return;
    }
    if (idTaken) {
      toast.error("This Member ID is already used");
      return;
    }
    setLoading(true);
    const res = isEditMode
      ? await api.updateMember(form)
      : await api.addMember(form);
    setLoading(false);
    if (res?.success) {
      toast.success(
        isEditMode ? "Member updated successfully" : "Member added successfully"
      );
      navigate("/members");
    } else {
      toast.error(
        res?.message ||
          (isEditMode ? "Failed to update member" : "Failed to add member")
      );
    }
  };

  const onReset = () => {
    if (isEditMode) return;
    setForm({ ...initial, memberId: generateMemberId(members) });
    toast.success("Form reset");
  };

  const presetCls = (active) =>
    `flex-1 min-w-[80px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition ${
      active
        ? "bg-brand-600 text-white border-brand-600 shadow-sm"
        : "bg-white border-gray-200 text-gray-700 hover:border-brand-300 hover:text-brand-700"
    }`;

  return (
    <div className="space-y-5">
      {/* Header. In the phone app the top bar shows it, so edit mode has nothing left here. */}
      <div className={isEditMode ? "page-head" : undefined}>
        <nav className="page-head flex items-center gap-1.5 text-xs text-gray-500 mb-2">
          <Link to="/dashboard" className="hover:text-brand-700">
            Dashboard
          </Link>
          <FiChevronRight size={12} />
          <Link to="/members" className="hover:text-brand-700">
            Members
          </Link>
          <FiChevronRight size={12} />
          <span className="text-gray-700 font-semibold">
            {isEditMode ? "Edit" : "Add"}
          </span>
        </nav>

        <div className="flex items-end justify-between flex-wrap gap-3">
          <div className="page-head">
            <button
              onClick={() => navigate(-1)}
              className="text-sm text-gray-500 hover:text-gray-800 inline-flex items-center gap-1.5 mb-1"
            >
              <FiArrowLeft /> Back
            </button>
            <h1 className="text-2xl font-bold text-gray-800">
              {isEditMode ? "Edit Member" : "Add New Member"}
            </h1>
            <p className="text-sm text-gray-500">
              {isEditMode
                ? "Update member profile and membership details."
                : "Register a new member into the Joint Family Fund."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-32 h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-500 to-ocean-500 transition-all"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-gray-600">
                {completion}%
              </span>
            </div>
            {!isEditMode && (
              <button
                type="button"
                onClick={onReset}
                className="btn-outline text-sm"
                disabled={loading}
              >
                <FiRotateCcw /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Section
              icon={FiUser}
              title="Identity"
              subtitle="Basic identification details"
              step="Step 1"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">
                    Member ID <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <FieldIcon icon={FiHash}>
                      <input
                        name="memberId"
                        value={form.memberId}
                        onChange={onChange}
                        disabled={isEditMode}
                        className={`input pl-10 ${
                          idTaken ? "border-rose-400" : ""
                        }`}
                        placeholder="MBR-001"
                      />
                    </FieldIcon>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          memberId: generateMemberId(members),
                        }))
                      }
                      className="btn-outline shrink-0"
                      title="Auto-generate next ID"
                      disabled={isEditMode}
                    >
                      <FiRefreshCw />
                    </button>
                  </div>
                  {idTaken ? (
                    <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1">
                      <FiXCircle size={12} /> This ID is already in use
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 mt-1.5">
                      Unique identifier for this member
                    </p>
                  )}
                </div>
                <div>
                  <label className="label">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <FieldIcon icon={FiUser}>
                    <input
                      name="name"
                      value={form.name}
                      onChange={onChange}
                      className="input pl-10"
                      placeholder="e.g. Asad Ali"
                    />
                  </FieldIcon>
                </div>
                <div className="md:col-span-2">
                  <label className="label">Father's Name</label>
                  <FieldIcon icon={FiUser}>
                    <input
                      name="fatherName"
                      value={form.fatherName}
                      onChange={onChange}
                      className="input pl-10"
                      placeholder="Father's name"
                    />
                  </FieldIcon>
                </div>
              </div>
            </Section>

            <Section
              icon={FiPhone}
              title="Contact"
              subtitle="How to reach this member"
              step="Step 2"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <FieldIcon icon={FiPhone}>
                    <input
                      name="mobile"
                      value={form.mobile}
                      onChange={onChange}
                      className="input pl-10"
                      placeholder="+92 300 1234567"
                    />
                  </FieldIcon>
                </div>
                <div>
                  <label className="label">Family Group</label>
                  <FieldIcon icon={FiUsers}>
                    <input
                      name="familyGroup"
                      value={form.familyGroup}
                      onChange={onChange}
                      className="input pl-10"
                      placeholder="e.g. Group A"
                    />
                  </FieldIcon>
                </div>
                <div className="md:col-span-2">
                  <label className="label">Address</label>
                  <FieldIcon icon={FiMapPin}>
                    <textarea
                      name="address"
                      value={form.address}
                      onChange={onChange}
                      className="input pl-10 min-h-[90px] pt-2.5"
                      placeholder="House, street, city…"
                    />
                  </FieldIcon>
                </div>
              </div>
            </Section>

            <Section
              icon={FiDollarSign}
              title="Membership"
              subtitle="Monthly contribution and joining info"
              step="Step 3"
            >
              <div className="space-y-4">
                <div>
                  <label className="label">Monthly Contribution</label>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setMonthly(300)}
                      className={presetCls(monthlyMode === "300")}
                    >
                      Rs. 300
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthly(500)}
                      className={presetCls(monthlyMode === "500")}
                    >
                      Rs. 500
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthly(1000)}
                      className={presetCls(monthlyMode === "1000")}
                    >
                      Rs. 1000
                    </button>
                    <button
                      type="button"
                      onClick={focusMonthlyInput}
                      className={presetCls(monthlyMode === "other")}
                    >
                      Custom
                    </button>
                  </div>
                  <FieldIcon icon={FiDollarSign}>
                    <input
                      ref={monthlyInputRef}
                      name="monthlyAmount"
                      type="number"
                      value={form.monthlyAmount}
                      onChange={onChange}
                      className="input pl-10 mt-2"
                      placeholder="Enter amount"
                      min="0"
                    />
                  </FieldIcon>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Joining Date</label>
                    <FieldIcon icon={FiCalendar}>
                      <input
                        name="joiningDate"
                        type="date"
                        value={form.joiningDate}
                        onChange={onChange}
                        className="input pl-10"
                      />
                    </FieldIcon>
                  </div>
                  <div>
                    <label className="label">Status</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStatus("Active")}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-sm font-semibold transition ${
                          form.status === "Active"
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                            : "bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                        }`}
                      >
                        <FiCheckCircle size={14} /> Active
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus("Inactive")}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-sm font-semibold transition ${
                          form.status === "Inactive"
                            ? "bg-gray-700 text-white border-gray-700 shadow-sm"
                            : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <FiXCircle size={14} /> Inactive
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Section>
          </div>

          {/* Sticky preview sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <div className="card !p-0 overflow-hidden">
              <div className="relative bg-gradient-to-br from-brand-700 via-brand-600 to-ocean-700 text-white px-5 py-7 text-center overflow-hidden">
                <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_top_left,white,transparent_45%),radial-gradient(circle_at_bottom_right,white,transparent_45%)] pointer-events-none" />
                <div className="relative">
                  <div className="w-20 h-20 mx-auto rounded-2xl bg-white/15 backdrop-blur ring-2 ring-white/20 flex items-center justify-center text-2xl font-bold">
                    {initials}
                  </div>
                  <p className="text-lg font-bold mt-3 truncate">
                    {form.name || "New Member"}
                  </p>
                  <p className="text-xs opacity-90 truncate font-mono">
                    {form.memberId || "—"}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-3 ring-1 ring-white/30 ${
                      form.status === "Active"
                        ? "bg-emerald-500/30 text-white"
                        : "bg-gray-500/30 text-white"
                    }`}
                  >
                    {form.status === "Active" ? (
                      <FiCheckCircle size={11} />
                    ) : (
                      <FiXCircle size={11} />
                    )}
                    {form.status}
                  </span>
                </div>
              </div>
              <div className="p-5 space-y-3 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <FiUser className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-20 shrink-0 text-xs uppercase tracking-wider font-semibold">
                    Father
                  </span>
                  <span className="truncate font-medium">
                    {form.fatherName || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FiPhone className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-20 shrink-0 text-xs uppercase tracking-wider font-semibold">
                    Mobile
                  </span>
                  <span className="truncate font-medium">
                    {form.mobile || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FiUsers className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-20 shrink-0 text-xs uppercase tracking-wider font-semibold">
                    Family
                  </span>
                  <span className="truncate font-medium">
                    {form.familyGroup || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700 border-t border-gray-100 pt-3">
                  <FiDollarSign className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-20 shrink-0 text-xs uppercase tracking-wider font-semibold">
                    Monthly
                  </span>
                  <span className="font-bold text-brand-700 text-base">
                    {monthlyNum > 0 ? formatCurrency(monthlyNum) : "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FiCalendar className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-20 shrink-0 text-xs uppercase tracking-wider font-semibold">
                    Joined
                  </span>
                  <span className="font-medium">
                    {form.joiningDate ? formatDate(form.joiningDate) : "—"}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-gray-700">
                  <FiHome className="text-gray-400 shrink-0 mt-0.5" />
                  <span className="text-gray-500 w-20 shrink-0 text-xs uppercase tracking-wider font-semibold mt-0.5">
                    Address
                  </span>
                  <span className="font-medium break-words">
                    {form.address || "—"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-row gap-2">
              <button
                type="button"
                onClick={() => navigate("/members")}
                className="btn-outline flex-1"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary flex-1"
                disabled={loading || idTaken}
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <FiSave />
                    {isEditMode ? "Update" : "Save Member"}
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-center text-gray-400">
              Fields marked <span className="text-rose-500">*</span> are required.
            </p>
          </aside>
        </div>
      </form>
    </div>
  );
}
