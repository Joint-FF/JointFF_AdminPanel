import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="card">
      <div className="flex items-start gap-3 mb-4 pb-3 border-b border-gray-100">
        <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
          {Icon && <Icon size={18} />}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-gray-800">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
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
      const res = await api.getMembers();
      const list = res?.success && Array.isArray(res.data) ? res.data : [];
      setMembers(list);
      if (isEditMode) {
        const existing = list.find(
          (m) => String(m.memberId).toLowerCase() === editingId.toLowerCase()
        );
        if (existing) {
          setForm({
            ...initial,
            ...existing,
            monthlyAmount: existing.monthlyAmount ?? "",
            joiningDate: existing.joiningDate || todayISO(),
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

  const setMonthly = (v) => setForm((f) => ({ ...f, monthlyAmount: v }));
  const setStatus = (v) => setForm((f) => ({ ...f, status: v }));

  const monthlyNum = Number(form.monthlyAmount || 0);
  const monthlyMode =
    monthlyNum === 500 ? "500" : monthlyNum === 300 ? "300" : "other";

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
        res?.message || (isEditMode ? "Failed to update member" : "Failed to add member")
      );
    }
  };

  const presetCls = (active) =>
    `flex-1 min-w-[80px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition ${
      active
        ? "bg-brand-600 text-white border-brand-600 shadow-sm"
        : "bg-white border-gray-200 text-gray-700 hover:border-brand-300 hover:text-brand-700"
    }`;

  return (
    <div className="space-y-5">
      <div>
        <button
          onClick={() => navigate(-1)}
          className="text-sm text-gray-500 hover:text-gray-800 inline-flex items-center gap-1.5"
        >
          <FiArrowLeft /> Back
        </button>
        <h1 className="text-2xl font-bold text-gray-800 mt-1">
          {isEditMode ? "Edit Member" : "Add Member"}
        </h1>
        <p className="text-sm text-gray-500">
          {isEditMode
            ? "Update member profile and membership details"
            : "Register a new member into the welfare fund"}
        </p>
      </div>

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Section
              icon={FiUser}
              title="Identity"
              subtitle="Basic identification details"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                  {idTaken && (
                    <p className="text-xs text-rose-600 mt-1">
                      This ID is already used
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
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
            >
              <div className="space-y-3">
                <div>
                  <label className="label">Monthly Amount</label>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setMonthly(500)}
                      className={presetCls(monthlyMode === "500")}
                    >
                      Rs. 500
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthly(300)}
                      className={presetCls(monthlyMode === "300")}
                    >
                      Rs. 300
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthly("")}
                      className={presetCls(monthlyMode === "other")}
                    >
                      Other
                    </button>
                  </div>
                  {monthlyMode === "other" && (
                    <FieldIcon icon={FiDollarSign}>
                      <input
                        name="monthlyAmount"
                        type="number"
                        value={form.monthlyAmount}
                        onChange={onChange}
                        className="input pl-10 mt-2"
                        placeholder="Enter custom amount"
                        min="0"
                      />
                    </FieldIcon>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold transition ${
                          form.status === "Active"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                        }`}
                      >
                        <FiCheckCircle size={14} /> Active
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus("Inactive")}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold transition ${
                          form.status === "Inactive"
                            ? "bg-gray-700 text-white border-gray-700"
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

          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <div className="card overflow-hidden p-0">
              <div className="bg-gradient-to-br from-brand-600 to-ocean-700 text-white px-5 py-6 text-center">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-2xl font-bold">
                  {initials}
                </div>
                <p className="text-base font-bold mt-3 truncate">
                  {form.name || "New Member"}
                </p>
                <p className="text-xs opacity-90 truncate">
                  {form.memberId || "—"}
                </p>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-2 ${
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
              <div className="p-5 space-y-3 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <FiUser className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-24 shrink-0">Father</span>
                  <span className="truncate font-medium">
                    {form.fatherName || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FiPhone className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-24 shrink-0">Mobile</span>
                  <span className="truncate font-medium">
                    {form.mobile || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FiUsers className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-24 shrink-0">Family</span>
                  <span className="truncate font-medium">
                    {form.familyGroup || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FiDollarSign className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-24 shrink-0">Monthly</span>
                  <span className="font-bold text-brand-700">
                    {monthlyNum > 0 ? formatCurrency(monthlyNum) : "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FiCalendar className="text-gray-400 shrink-0" />
                  <span className="text-gray-500 w-24 shrink-0">Joined</span>
                  <span className="font-medium">
                    {form.joiningDate ? formatDate(form.joiningDate) : "—"}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-gray-700">
                  <FiHome className="text-gray-400 shrink-0 mt-0.5" />
                  <span className="text-gray-500 w-24 shrink-0">Address</span>
                  <span className="font-medium break-words">
                    {form.address || "—"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={loading || idTaken}
              >
                <FiSave />{" "}
                {loading
                  ? "Saving…"
                  : isEditMode
                  ? "Update Member"
                  : "Save Member"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/members")}
                className="btn-outline w-full"
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}
