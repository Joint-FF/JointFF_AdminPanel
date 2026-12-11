import React from "react";
import { NavLink } from "react-router-dom";
import {
  FiGrid,
  FiUsers,
  FiUserPlus,
  FiCreditCard,
  FiTrendingDown,
  FiBarChart2,
  FiSettings,
  FiBell,
  FiHelpCircle,
  FiMessageSquare,
  FiX,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

const sections = [
  {
    title: "Overview",
    links: [
      { to: "/dashboard", label: "Dashboard", icon: FiGrid, end: true },
      { to: "/members", label: "Members", icon: FiUsers, end: true },
      { to: "/members/add", label: "Add Member", icon: FiUserPlus, end: true },
    ],
  },
  {
    title: "Transactions",
    links: [
      { to: "/payments/add", label: "Add Payment", icon: FiCreditCard },
      { to: "/expenses", label: "Expenses", icon: FiTrendingDown },
      { to: "/reports", label: "Reports", icon: FiBarChart2 },
    ],
  },
  {
    title: "Workspace",
    links: [
      { to: "/notifications", label: "Notifications", icon: FiBell },
      { to: "/settings", label: "Settings", icon: FiSettings, end: true },
      { to: "/settings#faq-block", label: "Help & Support", icon: FiHelpCircle, plain: true },
    ],
  },
];

function NavItem({ link, collapsed, onClose }) {
  const Icon = link.icon;
  const base = `group relative flex items-center rounded-xl text-sm font-medium transition-all duration-200 ${
    collapsed ? "md:justify-center md:px-0 md:py-3 px-3 py-2.5 gap-3" : "px-3 py-2.5 gap-3"
  }`;
  const idle = "text-slate-200 hover:text-white hover:bg-white/[0.06]";
  const active =
    "text-white bg-gradient-to-r from-brand-500/25 via-brand-500/10 to-transparent ring-1 ring-inset ring-brand-400/25 shadow-[0_8px_24px_-12px_rgba(16,185,129,0.6)]";

  return (
    <NavLink
      to={link.to}
      end={link.end}
      onClick={onClose}
      title={collapsed ? link.label : undefined}
      className={({ isActive }) =>
        `${base} ${isActive && !link.plain ? active : idle}`
      }
    >
      {({ isActive }) => {
        const on = isActive && !link.plain;
        return (
          <>
            {on && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-brand-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
            )}
            <span
              className={`inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-lg transition-colors ${
                on
                  ? "bg-brand-500 text-white shadow-glow"
                  : "bg-white/[0.04] text-slate-400 group-hover:text-white group-hover:bg-white/[0.08]"
              }`}
            >
              <Icon size={16} />
            </span>
            <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>{link.label}</span>
          </>
        );
      }}
    </NavLink>
  );
}

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  const widthCls = collapsed ? "md:w-20" : "md:w-64";

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 ${widthCls} flex flex-col bg-[#0b1220] text-slate-300 z-40 transform transition-all duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* decorative glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-20 w-64 h-64 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="absolute bottom-0 -right-24 w-64 h-64 rounded-full bg-ocean-500/10 blur-3xl" />
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand" : "Collapse"}
          className="hidden md:flex absolute -right-3 top-[22px] w-6 h-6 rounded-full bg-white border border-slate-200 shadow-md items-center justify-center text-slate-500 hover:text-brand-700 hover:border-brand-300 z-50"
        >
          {collapsed ? <FiChevronRight size={14} /> : <FiChevronLeft size={14} />}
        </button>

        {/* Brand */}
        <div
          className={`relative flex items-center h-16 shrink-0 border-b border-white/[0.06] ${
            collapsed ? "md:justify-center md:px-2 justify-between px-5" : "justify-between px-5"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-brand-400 via-brand-600 to-ocean-600 text-white flex items-center justify-center font-display font-extrabold text-sm shadow-glow ring-1 ring-white/20">
              JF
            </div>
            <div className={`min-w-0 ${collapsed ? "md:hidden" : ""}`}>
              <p className="font-display text-[15px] font-bold text-white leading-tight truncate">
                Joint Family Funds
              </p>
              <p className="text-xs text-slate-400 truncate">Admin Panel</p>
            </div>
          </div>
          <button
            className="md:hidden text-slate-400 hover:text-white"
            onClick={onClose}
            aria-label="Close menu"
          >
            <FiX size={22} />
          </button>
        </div>

        {/* Nav */}
        <div
          className={`relative flex-1 overflow-y-auto py-4 space-y-5 ${
            collapsed ? "md:px-3 px-3" : "px-3"
          }`}
        >
          {sections.map((sec) => (
            <div key={sec.title}>
              <p
                className={`px-3 mb-2 text-[11px] uppercase tracking-[0.18em] text-slate-400 font-bold ${
                  collapsed ? "md:hidden" : ""
                }`}
              >
                {sec.title}
              </p>
              {collapsed && <div className="hidden md:block mx-auto mb-2 h-px w-6 bg-white/10" />}
              <nav className="space-y-1">
                {sec.links.map((l) => (
                  <NavItem key={l.to} link={l} collapsed={collapsed} onClose={onClose} />
                ))}
              </nav>
            </div>
          ))}
        </div>

        {/* Footer card */}
        <div className={`relative p-3 shrink-0 ${collapsed ? "md:hidden" : ""}`}>
          <div className="relative overflow-hidden rounded-2xl p-3.5 bg-gradient-to-br from-brand-500/20 via-white/[0.04] to-ocean-500/10 ring-1 ring-inset ring-white/10">
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-brand-400/20 blur-2xl" />
            <div className="relative flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-7 h-7 shrink-0 rounded-lg bg-white/10 text-brand-300">
                <FiMessageSquare size={14} />
              </span>
              <p className="text-sm font-semibold text-white">Need a new feature?</p>
            </div>
            <p className="relative text-xs text-slate-300 mt-2 leading-relaxed">
              Submit a request and we'll get back within 24 hours.
            </p>
            <button className="relative mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-semibold py-2 hover:bg-brand-50 transition">
              Contact admin
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
