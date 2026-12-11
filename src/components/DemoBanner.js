import React from "react";
import { FiInfo } from "react-icons/fi";
import api from "../api/api";

export default function DemoBanner() {
  if (!api.isDemoMode()) return null;
  return (
    <div className="no-print mb-5 flex items-start gap-3 p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 text-amber-800 text-sm shadow-sm">
      <span className="w-8 h-8 shrink-0 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
        <FiInfo />
      </span>
      <div>
        <p className="font-semibold">Demo mode is active</p>
        <p className="text-amber-700">
          Set <code className="px-1 rounded bg-amber-100">API_URL</code> in
          <span className="font-mono"> src/api/api.js</span> to your Google Apps
          Script Web App URL to connect real data.
        </p>
      </div>
    </div>
  );
}
