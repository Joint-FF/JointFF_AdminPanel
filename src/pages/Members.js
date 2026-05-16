import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiSearch, FiUserPlus, FiPhone, FiEdit2, FiTrash2 } from "react-icons/fi";
import toast from "react-hot-toast";
import api from "../api/api";
import { formatCurrency, formatDate } from "../utils/format";
import ConfirmDialog from "../components/ConfirmDialog";

export default function Members() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const res = await api.getMembers();
      if (res?.success) setMembers(res.data || []);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return members;
    return members.filter((m) =>
      [m.memberId, m.name, m.fatherName, m.mobile, m.familyGroup]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(t))
    );
  }, [members, q]);

  const onDelete = async () => {
    if (!deleteTarget?.memberId || deletingId) return;
    setDeletingId(deleteTarget.memberId);
    const res = await api.deleteMember(deleteTarget.memberId);
    setDeletingId("");
    setDeleteTarget(null);

    if (res?.success) {
      setMembers((prev) => prev.filter((m) => m.memberId !== deleteTarget.memberId));
      toast.success("Member deleted successfully");
    } else {
      toast.error(res?.message || "Failed to delete member");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Members</h1>
          <p className="text-sm text-gray-500">
            Manage all registered members of the fund
          </p>
        </div>
        <Link to="/members/add" className="btn-primary text-sm">
          <FiUserPlus /> Add Member
        </Link>
      </div>

      <div className="card">
        <div className="relative max-w-md">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, ID, mobile, family group..."
            className="input pl-10"
          />
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Father Name</th>
              <th>Mobile</th>
              <th>Family Group</th>
              <th>Monthly</th>
              <th>Joining Date</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-gray-400">
                  Loading members...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-gray-400">
                  No members found
                </td>
              </tr>
            ) : (
              filtered.map((m, i) => (
                <tr key={m.memberId || i} className="hover:bg-gray-50">
                  <td className="font-semibold text-gray-800">{m.memberId}</td>
                  <td>{m.name}</td>
                  <td>{m.fatherName}</td>
                  <td>
                    <span className="inline-flex items-center gap-1.5">
                      <FiPhone className="text-gray-400" /> {m.mobile}
                    </span>
                  </td>
                  <td>{m.familyGroup}</td>
                  <td className="font-medium">
                    {formatCurrency(m.monthlyAmount)}
                  </td>
                  <td>{formatDate(m.joiningDate)}</td>
                  <td>
                    <span
                      className={`badge ${
                        (m.status || "").toLowerCase() === "active"
                          ? "bg-brand-50 text-brand-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {m.status || "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/members/edit/${encodeURIComponent(m.memberId || "")}`}
                        className="btn-outline text-xs px-2.5 py-1.5 inline-flex items-center gap-1.5"
                      >
                        <FiEdit2 size={14} /> Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
                        disabled={deletingId === m.memberId}
                        className="text-xs px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-60 inline-flex items-center gap-1.5"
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
        }"?`}
        confirmText="Delete Member"
        loading={Boolean(deletingId)}
        onCancel={() => (deletingId ? null : setDeleteTarget(null))}
        onConfirm={onDelete}
      />
    </div>
  );
}
