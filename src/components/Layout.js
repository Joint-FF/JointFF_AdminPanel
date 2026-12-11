import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import DemoBanner from "./DemoBanner";
import MobileTabBar from "./MobileTabBar";
import { isNative } from "../utils/native";

const COLLAPSE_KEY = "sidebar:collapsed";

export default function Layout() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {}
  }, [collapsed]);

  return (
    <div className="min-h-screen md:flex">
      <div className="no-print contents">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="no-print">
          <Navbar onMenuClick={() => setSidebarOpen(true)} />
        </div>
        {isNative() ? (
          // Native CSS targets `main > div` as the page root — keep DOM flat.
          <main className="p-4 md:p-6">
            <DemoBanner />
            <Outlet />
          </main>
        ) : (
          <main className="p-4 md:p-8">
            <div className="mx-auto max-w-[1600px]">
              <DemoBanner />
              <div key={pathname} className="page-enter">
                <Outlet />
              </div>
            </div>
          </main>
        )}
      </div>
      {isNative() && <MobileTabBar />}
    </div>
  );
}
