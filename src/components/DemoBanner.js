import React from "react";
import { FiInfo } from "react-icons/fi";
import api from "../api/api";

export default function DemoBanner() {
  if (!api.isDemoMode()) return null;
  return (
    <div className="no-print mb-4 flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
      <FiInfo className="mt-0.5 shrink-0" />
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
