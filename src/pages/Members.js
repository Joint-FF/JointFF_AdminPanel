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
} from "react-icons/fi";
import toast from "react-hot-toast";
import api from "../api/api";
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

export default function Members() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");

  useEffect(() => {
    (async () => {
      const res = await api.getMembers();
      if (res?.success) setMembers(res.data || []);
      setLoading(false);
    })();
  }, []);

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

  const onDelete = async () => {
    if (!deleteTarget?.memberId || deletingId) return;
    setDeletingId(deleteTarget.memberId);
    const res = await api.deleteMember(deleteTarget.memberId);
    setDeletingId("");
    setDeleteTarget(null);

    if (res?.success) {
      setMembers((prev) =>
        prev.filter((m) => m.memberId !== deleteTarget.memberId)
      );
      toast.success("Member deleted successfully");
    } else {
      toast.error(res?.message || "Failed to delete member");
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
        <div>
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

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatTile icon={FiUsers} label="Total Members" value={stats.total} tone="brand" />
        <StatTile icon={FiUserCheck} label="Active" value={stats.active} tone="emerald" />
        <StatTile icon={FiUserX} label="Inactive" value={stats.inactive} tone="rose" />
        <StatTile
          icon={FiDollarSign}
          label="Monthly Inflow"
          value={formatCurrency(stats.monthly)}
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
            {filterChip("all", "All", stats.total)}
            {filterChip("active", "Active", stats.active)}
            {filterChip("inactive", "Inactive", stats.inactive)}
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

      {/* Table */}
      <div className="table-wrap">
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
        message={`Are you sure you want to delete "${
          deleteTarget?.name || deleteTarget?.memberId || ""
        }"? This action cannot be undone.`}
        confirmText="Delete Member"
        loading={Boolean(deletingId)}
        onCancel={() => (deletingId ? null : setDeleteTarget(null))}
        onConfirm={onDelete}
      />
    </div>
  );
}
