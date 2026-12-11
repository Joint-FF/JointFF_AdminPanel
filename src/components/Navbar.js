import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiArrowLeft, FiMenu, FiLogOut, FiBell, FiSun, FiMoon, FiUser, FiUsers } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { getStoredTheme, setTheme, resolveTheme } from "../utils/theme";
import { isNative } from "../utils/native";
import api from "../api/api";
import ConfirmDialog from "./ConfirmDialog";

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

// [path, title, detail]. The detail line is shown in the phone app's top bar, where
// the page's own heading is hidden (.page-head). Keep it to about 30 characters.
const PAGE_TITLES = [
  ["/dashboard", "Dashboard"], // detail is today's date
  ["/members/add", "Add Member", "Register a new member"],
  ["/members/edit", "Edit Member", "Update member details"],
  ["/members", "Members", "All members of the fund"],
  ["/payments/edit", "Edit Payment", "Update payment details"],
  ["/payments/add", "Record Payment", "Enter details for a receipt"],
  ["/receipt", "Receipt", "Payment receipt"],
  ["/expenses", "Expenses", "Payments made from the fund"],
  ["/reports", "Reports", "Dues, recovery and expenses"],
  ["/notifications", "Notifications", "Send messages to members"],
  ["/settings", "Settings", "Fund and account settings"],
];

const pageInfo = (path) =>
  PAGE_TITLES.find(([p]) => path.startsWith(p)) || [null, "Joint Family Funds", "Page not found"];

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [, title, detail] = pageInfo(pathname);
  const native = isNative();
  const onSettings = pathname.startsWith("/settings");
  const showBell = !native || onSettings || pathname.startsWith("/dashboard");
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const displayName = user?.name || user?.username || "JFF";
  const initial = String(displayName).trim().charAt(0).toUpperCase() || "J";
  const [themeMode, setThemeMode] = useState(getStoredTheme);
  const [notes, setNotes] = useState([]);
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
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

  // Phone app only: close the notifications panel when the screen changes.
  useEffect(() => {
    if (isNative()) setOpen(false);
  }, [pathname]);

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

  // history.state.idx is React Router's position: 0 means there is no earlier screen.
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/dashboard", { replace: true });
  };

  const isDark = resolveTheme(themeMode) === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  return (
    <header className="sticky top-0 z-20 bg-white/70 backdrop-blur-xl backdrop-saturate-150 border-b border-slate-200/60">
      <div className="flex items-center justify-between h-16 px-4 md:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            className="md:hidden p-2 -ml-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-slate-100"
            onClick={onMenuClick}
            aria-label="Open menu"
          >
            <FiMenu size={22} />
          </button>
          {native && !pathname.startsWith("/dashboard") && (
            <button type="button" onClick={goBack} className="hdr-back" aria-label="Back">
              <FiArrowLeft size={22} />
            </button>
          )}
          <div className="min-w-0">
            <p className="text-base font-semibold text-gray-800 dark:text-gray-100 font-display truncate">
              {title}
            </p>
            {native ? (
              <p className="hdr-detail truncate">{detail || today}</p>
            ) : (
              <p className="text-xs text-gray-500 truncate">{today}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="relative w-10 h-10 inline-flex items-center justify-center rounded-xl border border-slate-200/80 bg-white text-gray-500 hover:text-gray-900 hover:border-slate-300 dark:bg-white/5 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/10 transition"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {isDark ? <FiSun size={18} /> : <FiMoon size={18} />}
          </button>

          {/* Phone app: a screen can put its own button here (the Dashboard's Refresh). */}
          {native && <div id="hdr-actions" className="contents" />}

          {/* In the phone app, the bell is only on Dashboard and Settings. */}
          {showBell && (
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={toggleOpen}
                className={`hdr-bell relative w-10 h-10 inline-flex items-center justify-center rounded-xl border transition dark:bg-white/5 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/10 ${
                  open
                    ? "bg-brand-50 border-brand-200 text-brand-700"
                    : "bg-white border-slate-200/80 text-gray-500 hover:text-gray-900 hover:border-slate-300"
                }`}
                aria-label="Notifications"
              >
                <FiBell size={18} />
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-gradient-to-br from-rose-500 to-red-600 rounded-full ring-2 ring-white shadow-sm">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>

              {open && (
                <div className={`hdr-panel ${
                    native
                      ? "fixed left-3 right-3 top-[70px] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80"
                      : "absolute right-0 mt-2 w-80 max-w-[90vw]"
                  } bg-white dark:bg-[#131c2e] border border-slate-200/70 dark:border-[#1f2a44] rounded-2xl shadow-lift overflow-hidden z-30 page-enter`}>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-[#1f2a44]">
                    <p className="font-semibold text-gray-800 dark:text-gray-100">
                      Notifications
                    </p>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300">{notes.length}</span>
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
                          className="flex items-start gap-3 px-4 py-3 border-b border-gray-50 dark:border-[#1f2a44] last:border-0 hover:bg-slate-50/70 dark:hover:bg-white/5 transition"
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
          )}

          <div className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl border border-slate-200/80 bg-white dark:bg-white/5 dark:border-white/10">
            <div className="relative">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-ocean-600 text-white flex items-center justify-center text-sm font-bold shadow-sm">
                {initial}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 max-w-[120px] truncate">{displayName}</p>
              <p className="text-[11px] text-gray-500">{user?.role || "Administrator"}</p>
            </div>
          </div>

          {/* In the phone app, Logout is only on the Settings screen. */}
          {(!native || onSettings) && (
            <button
              onClick={() => {
                // Only the phone app asks first; its small Logout icon is easy to hit by mistake.
                if (!native) return handleLogout();
                setOpen(false);
                setConfirmLogout(true);
              }}
              className="btn-outline !h-10 !py-0 !px-3 text-sm hover:!text-rose-600 hover:!border-rose-200 hover:!bg-rose-50"
              title="Logout"
            >
              <FiLogOut size={16} /> <span className="hidden md:inline">Logout</span>
            </button>
          )}
        </div>
      </div>

      {/* Rendered in <body>: inside the header it would pick up the bar's styles and position. */}
      {createPortal(
        <ConfirmDialog
          open={confirmLogout}
          title="Log out?"
          note=""
          message="You will need your username and password to sign in again."
          confirmText="Log out"
          onCancel={() => setConfirmLogout(false)}
          onConfirm={handleLogout}
        />,
        document.body
      )}
    </header>
  );
}
