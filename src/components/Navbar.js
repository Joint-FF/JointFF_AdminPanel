import React from "react";
import { FiMenu, FiLogOut, FiBell } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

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
          <button className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100">
            <FiBell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-50">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-ocean-500 text-white flex items-center justify-center text-sm font-bold">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-gray-800">
                {user?.name || "Admin"}
              </p>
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
