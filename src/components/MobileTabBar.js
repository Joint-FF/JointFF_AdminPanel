import React from "react";
import { NavLink } from "react-router-dom";
import {
  FiGrid,
  FiUsers,
  FiCreditCard,
  FiBarChart2,
  FiMoreHorizontal,
} from "react-icons/fi";

const tabs = [
  { to: "/dashboard", label: "Home", icon: FiGrid, end: true },
  { to: "/members", label: "Members", icon: FiUsers, end: true },
  { to: "/payments/add", label: "Payment", icon: FiCreditCard, primary: true },
  { to: "/reports", label: "Reports", icon: FiBarChart2 },
  { to: "/settings", label: "More", icon: FiMoreHorizontal },
];

export default function MobileTabBar() {
  return (
    <nav className="mobile-tabbar">
      {tabs.map(({ to, label, icon: Icon, end, primary }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `mobile-tab ${isActive ? "is-active" : ""} ${primary ? "is-primary" : ""}`
          }
        >
          <span className="mobile-tab-icon">
            <Icon size={primary ? 24 : 20} />
          </span>
          <span className="mobile-tab-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
