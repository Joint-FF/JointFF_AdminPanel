import React, { useEffect, useRef, useState } from "react";
import { FiMenu, FiLogOut, FiBell, FiSun, FiMoon, FiUser, FiUsers } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { getStoredTheme, setTheme, resolveTheme } from "../utils/theme";
import api from "../api/api";

function relativeTime(d) {
  if (!d) return "";
  const date = new Date(d);
  if (isNaN(date)) return "";
  const mins = Math.round((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [themeMode, setThemeMode] = useState(getStoredTheme);
  const [notes, setNotes] = useState([]);
  const [open, setOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    const handler = (e) => setThemeMode(e.detail);
    window.addEventListener("themechange", handler);
    return () => window.removeEventListener("themechange", handler);
  }, []);

  const loadNotes = async () => {
    const res = await api.getNotifications();
    if (res?.success) setNotes(res.data || []);
  };

  useEffect(() => {
    loadNotes();
    const onChanged = () => loadNotes();
    window.addEventListener("notifications:changed", onChanged);
    const id = setInterval(loadNotes, 60000);
    return () => {
      window.removeEventListener("notifications:changed", onChanged);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = notes.filter((n) => !n.read).length;

  const toggleOpen = async () => {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      // optimistic: mark read locally, then persist
      setNotes((prev) => prev.map((n) => ({ ...n, read: true })));
      await api.markNotificationsRead();
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isDark = resolveTheme(themeMode) === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-gray-100">
      <div className="flex items-center justify-between h-16 px-4 md:px-6">
        <div className="flex items-center gap-3">
          <button
            className="md:hidden text-gray-600 hover:text-gray-900"
            onClick={onMenuClick}
          >
            <FiMenu size={22} />
          </button>
          <div>
            <p className="text-base font-semibold text-gray-800">
              Joint Family Funds
            </p>
            <p className="text-xs text-gray-500">Administrator</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10 transition"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {isDark ? <FiSun size={18} /> : <FiMoon size={18} />}
          </button>

          <div className="relative" ref={bellRef}>
            <button
              type="button"
              onClick={toggleOpen}
              className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
              aria-label="Notifications"
            >
              <FiBell size={18} />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>

            {open && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white dark:bg-[#131c2e] border border-gray-100 dark:border-[#1f2a44] rounded-2xl shadow-lg overflow-hidden z-30">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-[#1f2a44]">
                  <p className="font-semibold text-gray-800 dark:text-gray-100">
                    Notifications
                  </p>
                  <span className="text-xs text-gray-400">{notes.length}</span>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notes.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-gray-500">
                      No notifications
                    </p>
                  ) : (
                    notes.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className="flex items-start gap-3 px-4 py-3 border-b border-gray-50 dark:border-[#1f2a44] last:border-0"
                      >
                        <div
                          className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${
                            n.type === "personal"
                              ? "bg-indigo-50 text-indigo-600"
                              : "bg-emerald-50 text-emerald-600"
                          }`}
                        >
                          {n.type === "personal" ? <FiUser size={15} /> : <FiUsers size={15} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                            {n.title || n.message || "(no title)"}
                          </p>
                          {n.message && n.title && (
                            <p className="text-xs text-gray-500 line-clamp-2">{n.message}</p>
                          )}
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {n.type === "personal" ? n.memberName || "Member" : "All members"}
                            {" · "}
                            {relativeTime(n.date)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate("/notifications");
                  }}
                  className="w-full px-4 py-3 text-sm font-medium text-brand-600 hover:bg-gray-50 dark:hover:bg-white/5 border-t border-gray-100 dark:border-[#1f2a44]"
                >
                  View all notifications
                </button>
              </div>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-50">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-ocean-500 text-white flex items-center justify-center text-sm font-bold">
              J
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-gray-800">JFF</p>
              <p className="text-xs text-gray-500">{user?.role || "Administrator"}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="btn-outline !py-1.5 !px-3 text-sm"
          >
            <FiLogOut size={16} /> Logout
          </button>
        </div>
      </div>
    </header>
  );
}
