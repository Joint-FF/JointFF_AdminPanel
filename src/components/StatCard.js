import React from "react";

export default function StatCard({ title, value, icon: Icon, color = "brand", hint }) {
  const palette = {
    brand: "from-brand-500 to-brand-700",
    ocean: "from-ocean-500 to-ocean-700",
    amber: "from-amber-500 to-amber-700",
    rose: "from-rose-500 to-rose-700",
    purple: "from-purple-500 to-purple-700",
  }[color];

  return (
    <div className="card flex items-center gap-4">
      <div
        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${palette} text-white flex items-center justify-center`}
      >
        {Icon && <Icon size={22} />}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-xl font-bold text-gray-800 truncate">{value}</p>
        {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
      </div>
    </div>
  );
}
