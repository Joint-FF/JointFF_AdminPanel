import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  FiBell,
  FiSend,
  FiUsers,
  FiUser,
  FiTrash2,
  FiSearch,
  FiType,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import api from "../api/api";
import { formatDate } from "../utils/format";
import ConfirmDialog from "../components/ConfirmDialog";

// Build a WhatsApp deep link to a member's number with the message pre-filled.
function waLink(mobile, title, message) {
  const num = String(mobile || "").replace(/\D/g, "");
  const text = [title, message].filter(Boolean).join("\n\n");
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

const initial = {
  title: "",
  message: "",
  type: "general",
  memberId: "",
};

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

function relativeTime(d) {
  if (!d) return "";
  const date = new Date(d);
  if (isNaN(date)) return formatDate(d);
  const diff = Date.now() - date.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(d);
}

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(initial);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    const [nRes, mRes] = await Promise.all([
      api.getNotifications(),
      api.getMembers(),
    ]);
    if (nRes?.success) setItems(nRes.data || []);
    if (mRes?.success) setMembers(mRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() && !form.message.trim()) {
      toast.error("Add a title or a message");
      return;
    }
    if (form.type === "personal" && !form.memberId) {
      toast.error("Select a member for a personal notification");
      return;
    }
    const member = members.find((m) => String(m.memberId) === String(form.memberId));

    if (form.type === "personal" && !member?.mobile) {
      toast.error("This member has no mobile number saved");
      return;
    }

    const payload = {
      title: form.title.trim(),
      message: form.message.trim(),
      type: form.type,
      memberId: form.type === "personal" ? form.memberId : "",
      memberName: form.type === "personal" ? member?.name || "" : "All members",
    };

    setSending(true);
    const res = await api.sendNotification(payload);
    setSending(false);
    if (res?.success) {
      if (form.type === "personal") {
        // open WhatsApp to deliver the direct message to the member
        window.open(
          waLink(member.mobile, payload.title, payload.message),
          "_blank",
          "noopener,noreferrer"
        );
        toast.success(`Opening WhatsApp for ${payload.memberName || "member"}…`);
      } else {
        toast.success("Notification sent to all members");
      }
      setForm(initial);
      window.dispatchEvent(new Event("notifications:changed"));
      load();
    } else {
      toast.error(res?.message || "Failed to send notification");
    }
  };

  const sendWhatsApp = (n) => {
    const member = members.find((m) => String(m.memberId) === String(n.memberId));
    const mobile = member?.mobile;
    if (!mobile) {
      toast.error("No mobile number saved for this member");
      return;
    }
    window.open(waLink(mobile, n.title, n.message), "_blank", "noopener,noreferrer");
  };

  const onConfirmDelete = async () => {
    const id = deleteTarget?.id;
    if (!id || deleting) return;
    setDeleting(true);
    const res = await api.deleteNotification(id);
    setDeleting(false);
    if (res?.success) {
      setItems((prev) => prev.filter((n) => n.id !== id));
      window.dispatchEvent(new Event("notifications:changed"));
      setDeleteTarget(null);
      toast.success("Notification deleted");
    } else {
      toast.error(res?.message || "Failed to delete");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => {
      if (typeFilter !== "all" && n.type !== typeFilter) return false;
      if (!q) return true;
      return [n.title, n.message, n.memberName]
        .map((v) => String(v || "").toLowerCase())
        .some((v) => v.includes(q));
    });
  }, [items, search, typeFilter]);

  return (
    <div className="space-y-6">
      <div className="page-head flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FiBell className="text-brand-600" /> Notifications
          </h1>
          <p className="text-sm text-gray-500">
            Send announcements to everyone or a message to a single member.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Composer */}
        <form onSubmit={onSubmit} className="card lg:col-span-2 space-y-4 self-start">
          <h2 className="font-semibold text-gray-800 flex items-center gap-2">
            <FiSend className="text-brand-600" /> New notification
          </h2>

          <div>
            <span className="label">Send to</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, type: "general" })}
                className={`btn ${
                  form.type === "general"
                    ? "bg-brand-600 text-white"
                    : "btn-outline"
                }`}
              >
                <FiUsers size={16} /> General
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, type: "personal" })}
                className={`btn ${
                  form.type === "personal"
                    ? "bg-brand-600 text-white"
                    : "btn-outline"
                }`}
              >
                <FiUser size={16} /> By Person
              </button>
            </div>
          </div>

          {form.type === "personal" && (
            <div>
              <label className="label" htmlFor="memberId">
                Member
              </label>
              <select
                id="memberId"
                name="memberId"
                value={form.memberId}
                onChange={onChange}
                className="input"
              >
                <option value="">Select a member…</option>
                {members.map((m) => (
                  <option key={m.memberId} value={m.memberId}>
                    {m.name} {m.memberId ? `(${m.memberId})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="label" htmlFor="title">
              Title
            </label>
            <FieldIcon icon={FiType}>
              <input
                id="title"
                name="title"
                value={form.title}
                onChange={onChange}
                placeholder="e.g. Monthly contribution reminder"
                className="input pl-10"
              />
            </FieldIcon>
          </div>

          <div>
            <label className="label" htmlFor="message">
              Message
            </label>
            <textarea
              id="message"
              name="message"
              value={form.message}
              onChange={onChange}
              rows={4}
              placeholder="Write your notification…"
              className="input"
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={sending}>
            {form.type === "personal" ? <FaWhatsapp size={16} /> : <FiSend size={16} />}{" "}
            {sending
              ? "Sending…"
              : form.type === "personal"
              ? "Send & open WhatsApp"
              : "Send notification"}
          </button>
          {form.type === "personal" && (
            <p className="text-xs text-gray-400 -mt-1">
              The message is saved and WhatsApp opens with it pre-filled for the
              selected member.
            </p>
          )}
        </form>

        {/* History */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <FieldIcon icon={FiSearch}>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notifications…"
                className="input pl-10"
              />
            </FieldIcon>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input sm:w-44"
            >
              <option value="all">All types</option>
              <option value="general">General</option>
              <option value="personal">By person</option>
            </select>
          </div>

          {loading ? (
            <div className="card text-center text-gray-500">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="card text-center text-gray-500 py-10">
              <FiBell className="mx-auto mb-2 text-gray-300" size={32} />
              No notifications yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {filtered.map((n) => (
                <li key={n.id} className="card !p-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${
                        n.type === "personal"
                          ? "bg-indigo-50 text-indigo-600"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      {n.type === "personal" ? <FiUser /> : <FiUsers />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900 truncate">
                          {n.title || "(no title)"}
                        </p>
                        <span
                          className={`badge ${
                            n.type === "personal"
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {n.type === "personal" ? n.memberName || "Member" : "All members"}
                        </span>
                        {!n.read && (
                          <span className="badge bg-red-50 text-red-600">New</span>
                        )}
                      </div>
                      {n.message && (
                        <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">
                          {n.message}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        {relativeTime(n.date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {n.type === "personal" && (
                        <button
                          type="button"
                          onClick={() => sendWhatsApp(n)}
                          className="text-gray-400 hover:text-emerald-600 p-1"
                          title="Send on WhatsApp"
                        >
                          <FaWhatsapp size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(n)}
                        className="text-gray-400 hover:text-red-600 p-1"
                        title="Delete"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Notification"
        message={`Are you sure you want to delete "${
          deleteTarget?.title || deleteTarget?.message || "this notification"
        }"?`}
        confirmText="Delete"
        loading={deleting}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={onConfirmDelete}
      />
    </div>
  );
}
