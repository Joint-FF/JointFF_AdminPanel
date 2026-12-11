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
    <div className="card relative overflow-hidden flex items-center gap-4 hover:-translate-y-0.5 transition-all">
      <div className={`pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-gradient-to-br ${palette} opacity-10 blur-xl`} />
      <div
        className={`relative w-12 h-12 rounded-2xl bg-gradient-to-br ${palette} text-white flex items-center justify-center shadow-md ring-4 ring-white`}
      >
        {Icon && <Icon size={22} />}
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">{title}</p>
        <p className="font-display text-2xl font-extrabold text-gray-900 truncate">{value}</p>
        {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
      </div>
    </div>
  );
}
