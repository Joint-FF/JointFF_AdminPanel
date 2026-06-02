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

const overviewLinks = [
  { to: "/dashboard", label: "Dashboard", icon: FiGrid },
  { to: "/members", label: "Members", icon: FiUsers },
  { to: "/members/add", label: "Add Member", icon: FiUserPlus },
];

const transactionLinks = [
  { to: "/payments/add", label: "Add Payment", icon: FiCreditCard },
  { to: "/expenses", label: "Expenses", icon: FiTrendingDown },
  { to: "/reports", label: "Reports", icon: FiBarChart2 },
];

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  const widthCls = collapsed ? "md:w-20" : "md:w-64";

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 ${widthCls} bg-white border-r border-gray-100 z-40 transform transition-all duration-200 ${
          open ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand" : "Collapse"}
          className="hidden md:flex absolute -right-3 top-6 w-6 h-6 rounded-full bg-white border border-gray-200 shadow-sm items-center justify-center text-gray-500 hover:text-brand-700 hover:border-brand-300 z-50"
        >
          {collapsed ? <FiChevronRight size={14} /> : <FiChevronLeft size={14} />}
        </button>

        <div
          className={`flex items-center h-16 border-b border-gray-100 ${
            collapsed ? "justify-center px-2" : "justify-between px-5"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-[#0f172a] via-[#1d4ed8] to-[#0ea5e9] text-white flex items-center justify-center font-bold shadow-sm">
              JF
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-800 leading-none truncate">
                  Joint Family Funds
                </p>
                <p className="text-xs text-gray-500 truncate">Admin Panel</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              className="md:hidden text-gray-500 hover:text-gray-800"
              onClick={onClose}
            >
              <FiX size={22} />
            </button>
          )}
        </div>

        <div className={`p-3 space-y-4 ${collapsed ? "md:px-2" : ""}`}>
          {!collapsed && (
            <p className="px-2 text-[11px] uppercase tracking-[0.18em] text-gray-400 font-semibold">
              Overview
            </p>
          )}
          <nav className="space-y-1">
            {overviewLinks.map((l) => {
              const Icon = l.icon;
              return (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end
                  onClick={onClose}
                  title={collapsed ? l.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center rounded-xl text-sm font-medium transition ${
                      collapsed
                        ? "md:justify-center md:px-0 md:py-3 px-3.5 py-2.5"
                        : "px-3.5 py-2.5 gap-3 justify-between"
                    } ${
                      isActive
                        ? "bg-[#0f172a] text-white shadow-sm"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`
                  }
                >
                  <span className={`inline-flex items-center ${collapsed ? "" : "gap-3"}`}>
                    <Icon size={17} className="shrink-0" />
                    <span className={collapsed ? "md:hidden" : ""}>{l.label}</span>
                  </span>
                  {!collapsed && l.label === "Members" && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                      3
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {!collapsed && (
            <p className="px-2 text-[11px] uppercase tracking-[0.18em] text-gray-400 font-semibold pt-1">
              Transactions
            </p>
          )}
          <nav className="space-y-1">
            {transactionLinks.map((l) => {
              const Icon = l.icon;
              return (
                <NavLink
                  key={l.to}
                  to={l.to}
                  onClick={onClose}
                  title={collapsed ? l.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl text-sm font-medium transition ${
                      collapsed ? "md:justify-center md:px-0 md:py-3 px-3.5 py-2.5" : "px-3.5 py-2.5"
                    } ${
                      isActive
                        ? "bg-[#0f172a] text-white shadow-sm"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`
                  }
                >
                  <Icon size={17} className="shrink-0" />
                  <span className={collapsed ? "md:hidden" : ""}>{l.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {!collapsed && (
            <>
              <p className="px-2 text-[11px] uppercase tracking-[0.18em] text-gray-400 font-semibold pt-1">
                Workspace
              </p>
              <div className="space-y-1">
                <NavLink
                  to="/notifications"
                  onClick={onClose}
                  className={({ isActive }) =>
                    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive
                        ? "bg-[#0f172a] text-white shadow-sm"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`
                  }
                >
                  <FiBell size={17} /> Notifications
                </NavLink>
                <NavLink
                  to="/settings"
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive
                        ? "bg-[#0f172a] text-white shadow-sm"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`
                  }
                >
                  <FiSettings size={17} /> Settings
                </NavLink>
                <NavLink
                  to="/settings#faq-block"
                  onClick={onClose}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition"
                >
                  <FiHelpCircle size={17} /> Help &amp; Support
                </NavLink>
              </div>
            </>
          )}
        </div>

        {!collapsed && (
          <div className="absolute bottom-4 left-4 right-4">
            <div className="rounded-2xl p-4 border border-[#ddd7ca] bg-[#f6f3ed]">
              <p className="text-[22px] leading-none"> </p>
              <p className="text-lg font-semibold text-gray-900">Need a new feature?</p>
              <p className="text-xs text-gray-500 mt-1">
                Submit a request and we'll get back within 24 hours.
              </p>
              <button className="mt-3 w-full btn-outline !py-2 text-sm">
                <FiMessageSquare size={15} /> Contact admin
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
