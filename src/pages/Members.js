import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiSearch,
  FiUserPlus,
  FiPhone,
  FiEdit2,
  FiTrash2,
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiDollarSign,
  FiDownload,
  FiX,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import toast from "react-hot-toast";
import api from "../api/api";
import { isNative } from "../utils/native";
import { formatCurrency, formatDate } from "../utils/format";
import ConfirmDialog from "../components/ConfirmDialog";

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("") || "?";

const avatarColors = [
  "from-brand-500 to-ocean-500",
  "from-ocean-500 to-brand-600",
  "from-brand-600 to-ocean-700",
  "from-ocean-600 to-brand-700",
  "from-brand-500 to-ocean-700",
];
const colorFor = (key = "") => {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash + key.charCodeAt(i)) % 97;
  return avatarColors[hash % avatarColors.length];
};

function StatTile({ icon: Icon, label, value, tone = "brand" }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    gold: "bg-amber-50 text-amber-700",
  };
  // Phone app: a short card, with the title beside the icon and the figure below.
  if (isNative()) {
    return (
      <div className="card !px-3 !py-2">
        <div className="flex items-center gap-2">
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
            <Icon size={14} />
          </span>
          <p className="min-w-0 truncate text-xs font-medium text-gray-500">{label}</p>
        </div>
        <div className="mt-1 truncate text-base font-bold leading-6 text-gray-800">{value}</div>
      </div>
    );
  }
  return (
    <div className="card flex items-center gap-3 !p-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${tones[tone]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">
          {label}
        </p>
        <p className="text-lg font-bold text-gray-800 truncate">{value}</p>
      </div>
    </div>
  );
}

const LOADING_BAR = (
  <span role="status" aria-label="Loading" className="my-1 block h-4 w-14 animate-pulse rounded bg-gray-200" />
);

export default function Members() {
  const native = isNative();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const waiting = native && loading;
  const [deletingId, setDeletingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [payments, setPayments] = useState([]);
  const [deleteProgress, setDeleteProgress] = useState("");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [openKey, setOpenKey] = useState(null); // which phone card has its details open

  const loadData = async () => {
      const [res, pay] = await Promise.all([api.getMembers(), api.getPayments()]);
      if (pay?.success) setPayments(pay.data || []);
      if (res?.success) {
        // Many member records have no monthlyAmount. Fall back to the amount on
        // each member's most recent payment (the same source the Reports page uses).
        const latestById = {};
        const latestByName = {};
        if (pay?.success) {
          (pay.data || []).forEach((p) => {
            const amt = Number(p.monthlyContribution ?? p.dueAmount ?? 0);
            if (!amt) return;
            const t = new Date(p.date).getTime() || 0;
            const idKey = String(p.memberId || "");
            const nameKey = String(p.memberName || "");
            if (idKey && (!latestById[idKey] || t > latestById[idKey].t)) {
              latestById[idKey] = { t, amt };
            }
            if (nameKey && (!latestByName[nameKey] || t > latestByName[nameKey].t)) {
              latestByName[nameKey] = { t, amt };
            }
          });
        }
        const withAmounts = (res.data || []).map((m) => {
          const onRecord = Number(m.monthlyAmount || 0);
          if (onRecord > 0) return m;
          const fallback =
            latestById[String(m.memberId || "")] || latestByName[String(m.name || "")];
          return { ...m, monthlyAmount: fallback ? fallback.amt : 0 };
        });
        setMembers(withAmounts);
      }
      setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sameId = (a, b) =>
    String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  const targetPayments = deleteTarget
    ? payments.filter((p) => sameId(p.memberId, deleteTarget.memberId))
    : [];

  const groups = useMemo(() => {
    const set = new Set();
    members.forEach((m) => m.familyGroup && set.add(m.familyGroup));
    return Array.from(set).sort();
  }, [members]);

  const stats = useMemo(() => {
    const total = members.length;
    const active = members.filter(
      (m) => (m.status || "").toLowerCase() === "active"
    ).length;
    const inactive = total - active;
    const monthly = members.reduce(
      (sum, m) =>
        (m.status || "").toLowerCase() === "active"
          ? sum + Number(m.monthlyAmount || 0)
          : sum,
      0
    );
    return { total, active, inactive, monthly };
  }, [members]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== "all") {
        const s = (m.status || "").toLowerCase();
        if (statusFilter === "active" && s !== "active") return false;
        if (statusFilter === "inactive" && s === "active") return false;
      }
      if (groupFilter !== "all" && m.familyGroup !== groupFilter) return false;
      if (!t) return true;
      return [m.memberId, m.name, m.fatherName, m.mobile, m.familyGroup]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(t));
    });
  }, [members, q, statusFilter, groupFilter]);

  // Deletes the member's payment records first, one at a time (the backend deletes
  // one row per call, and parallel deletes could shift rows), then the member.
  // If a payment can't be deleted, the member is kept so the delete can be retried.
  const onDelete = async () => {
    const target = deleteTarget;
    if (!target?.memberId || deletingId) return;
    setDeletingId(target.memberId);

    // Work from fresh data, so nothing added since the page opened is missed.
    const fresh = await api.getPayments();
    const all = fresh?.success ? fresh.data || [] : payments;
    const mine = all.filter((p) => sameId(p.memberId, target.memberId));
    // A receipt number shared with another member could delete their row instead.
    const sharedNos = new Set(
      all
        .filter((p) => !sameId(p.memberId, target.memberId))
        .map((p) => String(p.receiptNo || "").trim())
        .filter(Boolean)
    );
    const deletable = mine.filter((p) => {
      const no = String(p.receiptNo || "").trim();
      return no && !sharedNos.has(no);
    });
    const skipped = mine.length - deletable.length;

    // Stop before deleting anything if some of their payments can't be deleted safely.
    let failed = 0;
    for (let i = 0; !skipped && i < deletable.length; i++) {
      setDeleteProgress(`Deleting payment records ${i + 1} of ${deletable.length}…`);
      const r = await api.deletePayment(String(deletable[i].receiptNo).trim());
      if (!r?.success) failed++;
    }

    let res = null;
    if (!failed && !skipped) {
      setDeleteProgress("Deleting member…");
      res = await api.deleteMember(target.memberId);
    }

    // Everything changed: drop the Dashboard's saved copy and reload this list.
    localStorage.removeItem("dashboard:cache:v1");
    setDeleteProgress("Refreshing…");
    await loadData();
    setDeleteProgress("");
    setDeletingId("");
    setDeleteTarget(null);

    if (failed || skipped) {
      toast.error(
        skipped
          ? `${target.name || target.memberId} was not deleted, and none of their payments were: ${skipped} payment record(s) have a missing or shared receipt number. Please fix these in the Sheet and try again.`
          : `${target.name || target.memberId} was not deleted: ${failed} payment record(s) could not be deleted. Please try again.`,
        { duration: 8000 }
      );
    } else if (res?.success) {
      toast.success(
        deletable.length
          ? `Member and ${deletable.length} payment record(s) deleted`
          : "Member deleted successfully"
      );
    } else {
      toast.error(
        (res?.message || "Failed to delete member") +
          (deletable.length ? ` (their ${deletable.length} payment record(s) were deleted)` : "")
      );
    }
  };

  const onExport = () => {
    if (!filtered.length) {
      toast.error("Nothing to export");
      return;
    }
    const cols = [
      "memberId",
      "name",
      "fatherName",
      "mobile",
      "familyGroup",
      "monthlyAmount",
      "joiningDate",
      "status",
    ];
    const rows = [cols.join(",")].concat(
      filtered.map((m) =>
        cols
          .map((k) => `"${String(m[k] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
    );
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `members-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported as CSV");
  };

  const statusPill = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "active") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Active
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
        {status || "Inactive"}
      </span>
    );
  };

  const filterChip = (key, label, count) => {
    const active = statusFilter === key;
    return (
      <button
        type="button"
        onClick={() => setStatusFilter(key)}
        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-semibold transition ${
          active
            ? "bg-brand-600 text-white shadow-sm"
            : "bg-white text-gray-600 border border-gray-200 hover:border-brand-300 hover:text-brand-700"
        }`}
      >
        {label}
        <span
          className={`px-1.5 rounded-full text-[11px] ${
            active ? "bg-white/20" : "bg-gray-100 text-gray-500"
          }`}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div className="page-head">
          <p className="text-xs uppercase tracking-[0.18em] text-brand-600 font-bold">
            Member Directory
          </p>
          <h1 className="text-2xl font-bold text-gray-800 mt-1">Members</h1>
          <p className="text-sm text-gray-500">
            Manage all registered members of the fund.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExport}
            className="btn-outline text-sm"
          >
            <FiDownload /> Export CSV
          </button>
          <Link to="/members/add" className="btn-primary text-sm">
            <FiUserPlus /> Add Member
          </Link>
        </div>
      </div>

      {/* Stats. The phone app shows grey bars until the figures arrive, not a false 0. */}
      <div className={`grid grid-cols-2 md:grid-cols-4 ${native ? "gap-2" : "gap-3"}`}>
        <StatTile icon={FiUsers} label="Total Members" value={waiting ? LOADING_BAR : stats.total} tone="brand" />
        <StatTile icon={FiUserCheck} label="Active" value={waiting ? LOADING_BAR : stats.active} tone="emerald" />
        <StatTile icon={FiUserX} label="Inactive" value={waiting ? LOADING_BAR : stats.inactive} tone="rose" />
        <StatTile
          icon={FiDollarSign}
          label="Monthly Inflow"
          value={waiting ? LOADING_BAR : formatCurrency(stats.monthly)}
          tone="gold"
        />
      </div>

      {/* Toolbar */}
      <div className="card !p-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-xl">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, ID, mobile, family group..."
              className="input pl-10 pr-10"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <FiX />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {filterChip("all", "All", waiting ? "…" : stats.total)}
            {filterChip("active", "Active", waiting ? "…" : stats.active)}
            {filterChip("inactive", "Inactive", waiting ? "…" : stats.inactive)}
            {groups.length > 0 && (
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="input !w-auto !py-1.5 text-sm font-medium"
              >
                <option value="all">All Groups</option>
                {groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        {(q || statusFilter !== "all" || groupFilter !== "all") && (
          <p className="text-xs text-gray-500 mt-3">
            Showing <span className="font-semibold text-gray-700">{filtered.length}</span> of{" "}
            <span className="font-semibold text-gray-700">{stats.total}</span> members
          </p>
        )}
      </div>

      {/* Phone app only: one card per member (the table is too wide for small screens) */}
      {native && (
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="card flex items-center justify-center gap-2 py-10 text-gray-400">
            <span className="h-4 w-4 rounded-full border-2 border-gray-200 border-t-brand-600 animate-spin" />
            Loading members...
          </div>
        ) : filtered.length === 0 ? (
          <div className="card py-10 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300">
              <FiUsers size={24} />
            </div>
            <p className="font-semibold text-gray-600 mt-3">No members found</p>
            <p className="text-xs text-gray-400 mt-1">Try clearing filters or add a new member.</p>
          </div>
        ) : (
          filtered.map((m, i) => {
            const key = m.memberId || String(i);
            const open = openKey === key;
            return (
            <div key={key} className="card !p-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${colorFor(
                    m.memberId || m.name
                  )} text-white flex items-center justify-center text-sm font-bold shadow-sm shrink-0`}
                >
                  {initials(m.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 truncate">{m.name || "—"}</p>
                      <p className="text-xs text-gray-500 font-mono">{m.memberId}</p>
                      <p className="mt-1 text-xs font-semibold text-brand-700">
                        {formatCurrency(m.monthlyAmount)} / month
                      </p>
                    </div>
                    <div className="shrink-0">{statusPill(m.status)}</div>
                  </div>

                  {open && (
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">
                    <div className="min-w-0">
                      <dt className="text-[11px] uppercase tracking-wide text-gray-400">Father</dt>
                      <dd className="truncate text-gray-700">{m.fatherName || "—"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] uppercase tracking-wide text-gray-400">Contact</dt>
                      <dd className="truncate">
                        {m.mobile ? (
                          <a
                            href={`tel:${m.mobile}`}
                            className="inline-flex items-center gap-1.5 text-gray-700 hover:text-brand-700"
                          >
                            <FiPhone className="text-gray-400" /> {m.mobile}
                          </a>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-wide text-gray-400">Joined</dt>
                      <dd className="text-gray-700">{formatDate(m.joiningDate)}</dd>
                    </div>
                    {m.familyGroup && (
                      <div className="col-span-2">
                        <dt className="sr-only">Family group</dt>
                        <dd>
                          <span className="inline-flex items-center px-2 py-1 rounded-md bg-ocean-50 text-ocean-700 text-xs font-semibold">
                            {m.familyGroup}
                          </span>
                        </dd>
                      </div>
                    )}
                    {m.address && (
                      <div className="col-span-2 min-w-0">
                        <dt className="text-[11px] uppercase tracking-wide text-gray-400">Address</dt>
                        <dd className="text-gray-700">{m.address}</dd>
                      </div>
                    )}
                  </dl>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOpenKey(open ? null : key)}
                  aria-expanded={open}
                  aria-label={open ? "Hide details" : "Show details"}
                  className="flex h-8 w-8 shrink-0 self-center items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
                >
                  {open ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
                </button>
              </div>

              {open && (
              <div className="mt-3 flex justify-end gap-2 border-t border-gray-100 pt-3">
                <Link
                  to={`/members/edit/${encodeURIComponent(m.memberId || "")}`}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-gray-200 text-gray-700 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
                >
                  <FiEdit2 size={14} /> Edit
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(m)}
                  disabled={deletingId === m.memberId}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                >
                  <FiTrash2 size={14} />
                  {deletingId === m.memberId ? "Deleting..." : "Delete"}
                </button>
              </div>
              )}
            </div>
            );
          })
        )}
      </div>
      )}

      {/* Table (tablet and desktop) */}
      <div className={native ? "table-wrap hidden md:block" : "table-wrap"}>
        <table>
          <thead>
            <tr>
              <th>Member</th>
              <th>Father Name</th>
              <th>Contact</th>
              <th>Family Group</th>
              <th>Monthly</th>
              <th>Joined</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="py-16 text-center text-gray-400">
                  <div className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full border-2 border-gray-200 border-t-brand-600 animate-spin" />
                    Loading members...
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-16 text-center">
                  <div className="inline-flex flex-col items-center gap-2 text-gray-400">
                    <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300">
                      <FiUsers size={26} />
                    </div>
                    <p className="font-semibold text-gray-600">No members found</p>
                    <p className="text-xs">Try clearing filters or add a new member.</p>
                    <Link to="/members/add" className="btn-primary text-xs mt-2">
                      <FiUserPlus /> Add Member
                    </Link>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((m, i) => (
                <tr key={m.memberId || i} className="hover:bg-brand-50/40 transition">
                  <td>
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorFor(
                          m.memberId || m.name
                        )} text-white flex items-center justify-center text-sm font-bold shadow-sm shrink-0`}
                      >
                        {initials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-800 truncate">
                          {m.name || "—"}
                        </p>
                        <p className="text-xs text-gray-500 font-mono">
                          {m.memberId}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>{m.fatherName || "—"}</td>
                  <td>
                    <a
                      href={m.mobile ? `tel:${m.mobile}` : undefined}
                      className="inline-flex items-center gap-1.5 text-gray-700 hover:text-brand-700"
                    >
                      <FiPhone className="text-gray-400" /> {m.mobile || "—"}
                    </a>
                  </td>
                  <td>
                    {m.familyGroup ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-ocean-50 text-ocean-700 text-xs font-semibold">
                        {m.familyGroup}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="font-semibold text-brand-700">
                    {formatCurrency(m.monthlyAmount)}
                  </td>
                  <td className="text-gray-600">{formatDate(m.joiningDate)}</td>
                  <td>{statusPill(m.status)}</td>
                  <td>
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/members/edit/${encodeURIComponent(m.memberId || "")}`}
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
                        title="Edit member"
                      >
                        <FiEdit2 size={14} /> Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
                        disabled={deletingId === m.memberId}
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                        title="Delete member"
                      >
                        <FiTrash2 size={14} />
                        {deletingId === m.memberId ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Member"
        message={
          deleteProgress ||
          `Are you sure you want to delete "${deleteTarget?.name || deleteTarget?.memberId || ""}"?${
            targetPayments.length
              ? ` Their ${targetPayments.length} payment record(s) will be deleted too, and totals will update.`
              : ""
          } This action cannot be undone.`
        }
        confirmText="Delete Member"
        loading={Boolean(deletingId)}
        onCancel={() => (deletingId ? null : setDeleteTarget(null))}
        onConfirm={onDelete}
      />
    </div>
  );
}
