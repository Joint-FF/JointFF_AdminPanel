import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  FiUsers,
  FiTrendingUp,
  FiClock,
  FiTrendingDown,
  FiDollarSign,
  FiUserPlus,
  FiCreditCard,
  FiBarChart2,
  FiArrowUp,
  FiArrowDown,
  FiAlertCircle,
  FiCheckCircle,
  FiTarget,
  FiPieChart,
  FiAward,
  FiActivity,
  FiZap,
  FiRefreshCw,
  FiCalendar,
  FiChevronDown,
  FiEye,
  FiEyeOff,
} from "react-icons/fi";
import { IoWalletOutline } from "react-icons/io5";
import api from "../api/api";
import { outstandingRows } from "../utils/dues";
import { buildMemberLedger } from "../utils/ledger";
import { isNative } from "../utils/native";
import { formatCurrency, formatDate } from "../utils/format";

const PERIODS = [
  { id: "1m", label: "30D", days: 30 },
  { id: "3m", label: "3M", days: 90 },
  { id: "6m", label: "6M", days: 180 },
  { id: "all", label: "All", days: null },
];

const PERIOD_NAMES = {
  "1m": "last 30 days",
  "3m": "last 3 months",
  "6m": "last 6 months",
  all: "all time",
};

const CHART_COLORS = [
  "#10b981", "#3b82f6", "#f59e0b", "#f43f5e",
  "#a855f7", "#14b8a6", "#ec4899", "#6366f1",
];

const monthKey = (d) => {
  const x = new Date(d);
  if (isNaN(x)) return "";
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
};
const monthShort = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short" });

function inLastDays(dateStr, days) {
  if (days == null) return true;
  const d = new Date(dateStr);
  if (isNaN(d)) return false;
  const cut = new Date();
  cut.setDate(cut.getDate() - days);
  cut.setHours(0, 0, 0, 0);
  return d >= cut;
}

function inRange(dateStr, fromDays, toDays) {
  const d = new Date(dateStr);
  if (isNaN(d)) return false;
  const now = new Date();
  const from = new Date(now);
  from.setDate(from.getDate() - fromDays);
  from.setHours(0, 0, 0, 0);
  const to = new Date(now);
  to.setDate(to.getDate() - toDays);
  to.setHours(0, 0, 0, 0);
  return d > from && d <= to;
}

// Month key ("YYYY-MM") of the day `days` ago; null means no limit.
function monthKeyDaysAgo(days) {
  if (days == null) return null;
  const d = new Date();
  d.setDate(d.getDate() - days);
  return monthKey(d);
}

// A member's last ledger month up to `key` (months after it are advance payments).
function lastLedgerKey(scheduledMonths, key) {
  let last = null;
  for (const k of scheduledMonths) {
    if (k > key) break;
    last = k;
  }
  return last;
}

// What members still owe today for the months from `fromKey` up to (not
// including) `toKey`; null means no limit. Payments clear the oldest dues
// first (as in the Sheet's monthly tabs), so what a member owes today is made
// up of their most recent shortfalls. Over all months this is the same total
// as the "owing" figure and Reports' "Pending dues".
function unpaidFromMonths(ledgers, fromKey, toKey) {
  const todayKey = monthKey(new Date());
  return ledgers.reduce((sum, { scheduledMonths, ledger }) => {
    const endKey = lastLedgerKey(scheduledMonths, todayKey);
    if (!endKey) return sum;
    let owed = ledger[endKey].i;
    let part = 0;
    for (let j = scheduledMonths.indexOf(endKey); j >= 0 && owed > 0; j--) {
      const k = scheduledMonths[j];
      if (fromKey && k < fromKey) break;
      const share = Math.min(owed, ledger[k].e);
      owed -= share;
      if (!toKey || k < toKey) part += share;
    }
    return sum + part;
  }, 0);
}

// What fell due for the months from `fromKey` up to today, missed months included.
function dueForMonths(ledgers, fromKey) {
  const todayKey = monthKey(new Date());
  return ledgers.reduce(
    (sum, { scheduledMonths, ledger }) =>
      sum +
      scheduledMonths
        .filter((k) => k <= todayKey && (!fromKey || k >= fromKey))
        .reduce((s, k) => s + ledger[k].c, 0),
    0
  );
}

function buildMonthlyBuckets(months = 6) {
  const now = new Date();
  const buckets = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ key: monthKey(d), label: monthShort(d), date: d });
  }
  return buckets;
}

function Sparkline({ values, width = 120, height = 28, color = "#059669" }) {
  if (!values || values.length < 2)
    return <div style={{ width, height }} />;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = width / (values.length - 1);
  const pts = values
    .map((v, i) => `${i * step},${height - ((v - min) / range) * (height - 2) - 1}`)
    .join(" ");
  const lastX = (values.length - 1) * step;
  const lastY =
    height - ((values[values.length - 1] - min) / range) * (height - 2) - 1;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={pts}
      />
      <circle cx={lastX} cy={lastY} r="2.5" fill={color} />
    </svg>
  );
}

function Donut({ data, size = 170, thickness = 22 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#f1f5f9"
        strokeWidth={thickness}
      />
      {total > 0 &&
        data.map((d, i) => {
          const len = (d.value / total) * c;
          const node = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={thickness}
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-acc}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              style={{ transition: "all 600ms ease" }}
            />
          );
          acc += len;
          return node;
        })}
      <text
        x="50%"
        y="46%"
        textAnchor="middle"
        fontSize="11"
        className="fill-gray-400"
      >
        Total
      </text>
      <text
        x="50%"
        y="62%"
        textAnchor="middle"
        fontSize="14"
        fontWeight="700"
        className="fill-gray-800"
      >
        {formatCurrency(total)}
      </text>
    </svg>
  );
}

function MonthBars({ months, height = 180 }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  return (
    <div className="w-full">
      <div
        className="flex items-end gap-2 sm:gap-4 px-1"
        style={{ height }}
      >
        {months.map((m, i) => {
          const incomeH = (m.income / max) * 100;
          const expenseH = (m.expense / max) * 100;
          return (
            <div
              key={i}
              className="flex-1 flex items-end justify-center gap-1.5 h-full"
            >
              <div
                className="rounded-t-md bg-gradient-to-t from-brand-600 to-brand-400 hover:from-brand-700 hover:to-brand-500 transition-all w-3.5 sm:w-4"
                style={{
                  height: `${incomeH}%`,
                  minHeight: m.income > 0 ? 3 : 0,
                }}
                title={`${m.label} income: ${formatCurrency(m.income)}`}
              />
              <div
                className="rounded-t-md bg-gradient-to-t from-rose-500 to-rose-300 hover:from-rose-600 hover:to-rose-400 transition-all w-3.5 sm:w-4"
                style={{
                  height: `${expenseH}%`,
                  minHeight: m.expense > 0 ? 3 : 0,
                }}
                title={`${m.label} expense: ${formatCurrency(m.expense)}`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 sm:gap-4 mt-2 px-1">
        {months.map((m, i) => (
          <div key={i} className="flex-1 text-center text-xs text-gray-500">
            {m.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgressRing({ percent, size = 96, thickness = 9, color = "#059669" }) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const safe = Math.max(0, Math.min(100, percent || 0));
  const len = (safe / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#f1f5f9"
        strokeWidth={thickness}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={thickness}
        strokeDasharray={`${len} ${c}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dasharray 600ms ease" }}
      />
      <text
        x="50%"
        y="55%"
        textAnchor="middle"
        fontSize="16"
        fontWeight="700"
        className="fill-gray-800"
      >
        {Math.round(safe)}%
      </text>
    </svg>
  );
}

function DeltaPill({ delta, inverse = false }) {
  if (delta == null || !isFinite(delta)) return null;
  const positive = delta >= 0;
  const good = inverse ? !positive : positive;
  const cls = good ? "bg-brand-50 text-brand-700" : "bg-rose-50 text-rose-700";
  const Icon = positive ? FiArrowUp : FiArrowDown;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${cls}`}
    >
      <Icon size={11} /> {Math.abs(delta).toFixed(0)}%
    </span>
  );
}

function Skeleton({ className = "" }) {
  return (
    <span
      className={`inline-block bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 bg-[length:200%_100%] animate-[shimmer_1.4s_linear_infinite] rounded ${className}`}
      style={{ animationName: "shimmer" }}
    />
  );
}

function KpiCard({
  title,
  value,
  loading,
  icon: Icon,
  color = "brand",
  delta,
  deltaInverse,
  spark,
  sparkColor,
  hint,
}) {
  const palette = {
    brand: "from-brand-500 to-brand-700",
    ocean: "from-ocean-500 to-ocean-700",
    amber: "from-amber-500 to-amber-700",
    rose: "from-rose-500 to-rose-700",
    purple: "from-purple-500 to-purple-700",
  }[color];

  // Phone app: a short card, with the title beside the icon and the value below.
  if (isNative()) {
    const trend =
      delta != null ? (
        <DeltaPill delta={delta} inverse={deltaInverse} />
      ) : hint ? (
        <span className="whitespace-nowrap text-[11px] text-gray-500">{hint}</span>
      ) : spark && spark.length > 1 ? (
        <Sparkline values={spark} width={44} height={18} color={sparkColor || "#059669"} />
      ) : null;
    return (
      <div className="min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-sm">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${palette} text-white`}
          >
            {Icon && <Icon size={13} />}
          </span>
          <p className="min-w-0 truncate text-xs font-medium text-gray-500">{title}</p>
        </div>
        {loading ? (
          <Skeleton className="mt-1.5 h-5 w-24" />
        ) : (
          <div className="mt-1 flex items-center justify-between gap-1.5">
            <p className="min-w-0 truncate text-base font-bold leading-6 text-gray-800">{value}</p>
            <span className="shrink-0">{trend}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div
          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${palette} text-white flex items-center justify-center shadow-sm`}
        >
          {Icon && <Icon size={18} />}
        </div>
        {!loading && <DeltaPill delta={delta} inverse={deltaInverse} />}
      </div>
      <div className="mt-3">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-gray-400">
          {title}
        </p>
        {loading ? (
          <Skeleton className="h-6 w-24 mt-1" />
        ) : (
          <p className="text-xl font-bold text-gray-800 mt-0.5 truncate">
            {value}
          </p>
        )}
        {loading ? (
          <Skeleton className="h-3 w-16 mt-2" />
        ) : (
          hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>
        )}
      </div>
      {!loading && spark && spark.length > 1 && (
        <div className="mt-2">
          <Sparkline values={spark} width={140} height={26} color={sparkColor || "#059669"} />
        </div>
      )}
      {loading && <Skeleton className="h-7 w-full mt-3" />}
    </div>
  );
}

function InsightChip({ icon: Icon, tone = "neutral", text }) {
  const tones = {
    good: "bg-brand-50 text-brand-700 border-brand-100",
    warn: "bg-amber-50 text-amber-700 border-amber-100",
    bad: "bg-rose-50 text-rose-700 border-rose-100",
    neutral: "bg-ocean-50 text-ocean-700 border-ocean-100",
  };
  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium ${tones[tone]}`}
    >
      {Icon && <Icon size={16} />}
      <span className="truncate">{text}</span>
    </div>
  );
}

const CACHE_KEY = "dashboard:cache:v1";
const HIDDEN_AMOUNT = (
  <>
    <span aria-hidden="true">Rs ••••••</span>
    <span className="sr-only">Amount hidden</span>
  </>
);
const HIDE_BALANCE_KEY = "dashboard:hide-balance"; // the eye button's last choice
const CACHE_TTL_MS = 5 * 60 * 1000;

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}
function writeCache(data) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...data, ts: Date.now() })
    );
  } catch {}
}

export default function Dashboard() {
  const [period, setPeriod] = useState(isNative() ? "all" : "6m");
  const [hideBalance, setHideBalance] = useState(
    () => localStorage.getItem(HIDE_BALANCE_KEY) === "1"
  );
  // The phone app's top bar has a place for this screen's Refresh button.
  const [barSlot, setBarSlot] = useState(null);
  useEffect(() => setBarSlot(document.getElementById("hdr-actions")), []);
  const toggleBalance = () => {
    localStorage.setItem(HIDE_BALANCE_KEY, hideBalance ? "0" : "1");
    setHideBalance(!hideBalance);
  };
  // The Today / This Month / This Year block under the period filter starts collapsed.
  const [glanceOpen, setGlanceOpen] = useState(false);
  const cached = useMemo(() => readCache(), []);
  const [loading, setLoading] = useState(!cached);
  const [refreshing, setRefreshing] = useState(false);
  const [members, setMembers] = useState(cached?.members || []);
  const [payments, setPayments] = useState(cached?.payments || []);
  const [expenses, setExpenses] = useState(cached?.expenses || []);
  const [lastUpdated, setLastUpdated] = useState(cached?.ts || null);

  const fetchAll = useCallback(
    async ({ force = false } = {}) => {
      const local = readCache();
      const fresh =
        !force && local && Date.now() - (local.ts || 0) < CACHE_TTL_MS;
      if (fresh) {
        setMembers(local.members || []);
        setPayments(local.payments || []);
        setExpenses(local.expenses || []);
        setLastUpdated(local.ts || null);
        setLoading(false);
        return;
      }

      if (local && !force) setRefreshing(true);
      else if (force) setRefreshing(true);
      else setLoading(true);

      const [m, p, e] = await Promise.all([
        api.getMembers(),
        api.getPayments(),
        api.getExpenses(),
      ]);

      const next = {
        members:
          m?.success && Array.isArray(m.data) ? m.data : local?.members || [],
        payments:
          p?.success && Array.isArray(p.data) ? p.data : local?.payments || [],
        expenses:
          e?.success && Array.isArray(e.data) ? e.data : local?.expenses || [],
      };
      setMembers(next.members);
      setPayments(next.payments);
      setExpenses(next.expenses);
      writeCache(next);
      setLastUpdated(Date.now());
      setLoading(false);
      setRefreshing(false);
    },
    []
  );

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const periodDays = PERIODS.find((p) => p.id === period).days;

  const filtered = useMemo(() => {
    const fp = payments.filter((p) => inLastDays(p.date, periodDays));
    const fe = expenses.filter((e) => inLastDays(e.date, periodDays));
    return { payments: fp, expenses: fe };
  }, [payments, expenses, periodDays]);

  const previous = useMemo(() => {
    if (periodDays == null) return { payments: [], expenses: [] };
    const fp = payments.filter((p) =>
      inRange(p.date, periodDays * 2, periodDays)
    );
    const fe = expenses.filter((e) =>
      inRange(e.date, periodDays * 2, periodDays)
    );
    return { payments: fp, expenses: fe };
  }, [payments, expenses, periodDays]);

  // Each member's month-by-month balance, as in Reports and the Sheet's monthly tabs.
  const memberLedgers = useMemo(
    () => members.map((m) => buildMemberLedger(m, payments)),
    [members, payments]
  );

  const totals = useMemo(() => {
    const sumR = (arr) =>
      arr.reduce((s, p) => s + Number(p.receivedAmount || 0), 0);
    const sumE = (arr) => arr.reduce((s, e) => s + Number(e.amount || 0), 0);

    // Pending and due come from the ledger, by the month the dues are for:
    // a receipt's own Pending column goes stale once the member catches up,
    // and months with no receipt would be missed.
    const fromKey = monthKeyDaysAgo(periodDays);
    const prevFromKey = monthKeyDaysAgo(periodDays == null ? null : periodDays * 2);

    const cur = {
      received: sumR(filtered.payments),
      pending: unpaidFromMonths(memberLedgers, fromKey, null),
      expense: sumE(filtered.expenses),
      due: dueForMonths(memberLedgers, fromKey),
    };
    cur.balance = cur.received - cur.expense;
    // Share of these months' dues paid so far, catch-up payments included.
    cur.paid = Math.max(cur.due - cur.pending, 0);
    cur.collectionRate = cur.due > 0 ? (cur.paid / cur.due) * 100 : 100;

    const hasPrev = periodDays != null;
    const pct = (a, b) =>
      !hasPrev ? null : b > 0 ? ((a - b) / b) * 100 : a > 0 ? 100 : 0;

    return {
      ...cur,
      delta: {
        received: pct(cur.received, sumR(previous.payments)),
        pending: pct(
          cur.pending,
          unpaidFromMonths(memberLedgers, prevFromKey, fromKey)
        ),
        expense: pct(cur.expense, sumE(previous.expenses)),
        balance: pct(
          cur.balance,
          sumR(previous.payments) - sumE(previous.expenses)
        ),
      },
    };
  }, [filtered, previous, periodDays, memberLedgers]);

  const monthly = useMemo(() => {
    const buckets = buildMonthlyBuckets(6);
    const map = Object.fromEntries(
      buckets.map((b) => [b.key, { ...b, income: 0, expense: 0 }])
    );
    payments.forEach((p) => {
      const k = monthKey(p.date);
      if (map[k]) map[k].income += Number(p.receivedAmount || 0);
    });
    expenses.forEach((e) => {
      const k = monthKey(e.date);
      if (map[k]) map[k].expense += Number(e.amount || 0);
    });
    return buckets.map((b) => map[b.key]);
  }, [payments, expenses]);

  const expenseBreakdown = useMemo(() => {
    const map = new Map();
    filtered.expenses.forEach((e) => {
      const cat = e.category || "Other";
      map.set(cat, (map.get(cat) || 0) + Number(e.amount || 0));
    });
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .map((it, i) => ({ ...it, color: CHART_COLORS[i % CHART_COLORS.length] }));
  }, [filtered]);

  const topContributors = useMemo(() => {
    const map = new Map();
    filtered.payments.forEach((p) => {
      const id = p.memberId || p.memberName || "?";
      const cur = map.get(id) || {
        id,
        name: p.memberName || id,
        total: 0,
        count: 0,
      };
      cur.total += Number(p.receivedAmount || 0);
      cur.count += 1;
      map.set(id, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [filtered]);

  // Same outstanding figure as Reports' "Pending dues": all months up to today, less recovery.
  const pendingByMember = useMemo(
    () =>
      outstandingRows(members, payments)
        .map((r) => ({
          id: r.memberId || r.name,
          name: r.name,
          due: r.totalPend,
          sub: `Monthly ${formatCurrency(r.monthly)}`,
        }))
        .sort((a, b) => b.due - a.due),
    [members, payments]
  );

  const recentActivity = useMemo(() => {
    const a = payments.map((p) => ({
      type: "payment",
      date: p.date,
      label: p.memberName || "Unknown",
      sub: p.receiptNo || "",
      amount: Number(p.receivedAmount || 0),
    }));
    const b = expenses.map((e) => ({
      type: "expense",
      date: e.date,
      label: e.description || e.category || "Expense",
      sub: e.category || "",
      amount: Number(e.amount || 0),
    }));
    return [...a, ...b]
      .sort((x, y) => new Date(y.date) - new Date(x.date))
      .slice(0, 8);
  }, [payments, expenses]);

  const sparks = useMemo(() => {
    const buckets = buildMonthlyBuckets(6);
    const inc = Object.fromEntries(buckets.map((b) => [b.key, 0]));
    const exp = Object.fromEntries(buckets.map((b) => [b.key, 0]));
    // Total owed at the end of each month.
    const pen = Object.fromEntries(
      buckets.map((b) => [
        b.key,
        memberLedgers.reduce((s, { scheduledMonths, ledger }) => {
          const k = lastLedgerKey(scheduledMonths, b.key);
          return s + (k ? ledger[k].i : 0);
        }, 0),
      ])
    );
    payments.forEach((p) => {
      const k = monthKey(p.date);
      if (k in inc) inc[k] += Number(p.receivedAmount || 0);
    });
    expenses.forEach((e) => {
      const k = monthKey(e.date);
      if (k in exp) exp[k] += Number(e.amount || 0);
    });
    let cum = members.filter((m) => {
      const d = new Date(m.joiningDate);
      return !isNaN(d) && d < buckets[0].date;
    }).length;
    const memberCum = buckets.map((b) => {
      const next = new Date(b.date.getFullYear(), b.date.getMonth() + 1, 1);
      cum += members.filter((m) => {
        const d = new Date(m.joiningDate);
        return !isNaN(d) && d >= b.date && d < next;
      }).length;
      return cum;
    });
    return {
      income: buckets.map((b) => inc[b.key]),
      expense: buckets.map((b) => exp[b.key]),
      pending: buckets.map((b) => pen[b.key]),
      members: memberCum,
      balance: buckets.map((b) => inc[b.key] - exp[b.key]),
    };
  }, [payments, expenses, members, memberLedgers]);

  const insights = useMemo(() => {
    const out = [];
    out.push({
      icon: FiTarget,
      tone:
        totals.collectionRate >= 80
          ? "good"
          : totals.collectionRate >= 50
          ? "warn"
          : "bad",
      text: `Collection ${totals.collectionRate.toFixed(0)}%`,
    });
    if (
      totals.delta.received != null &&
      isFinite(totals.delta.received) &&
      Math.abs(totals.delta.received) >= 1
    ) {
      out.push({
        icon: totals.delta.received >= 0 ? FiTrendingUp : FiTrendingDown,
        tone: totals.delta.received >= 0 ? "good" : "warn",
        text: `Income ${totals.delta.received >= 0 ? "↑" : "↓"} ${Math.abs(
          totals.delta.received
        ).toFixed(0)}% vs prev`,
      });
    }
    if (
      totals.delta.expense != null &&
      isFinite(totals.delta.expense) &&
      Math.abs(totals.delta.expense) >= 1
    ) {
      out.push({
        icon: FiPieChart,
        tone:
          totals.delta.expense > 25 ? "warn" : totals.delta.expense < 0 ? "good" : "neutral",
        text: `Spend ${totals.delta.expense >= 0 ? "↑" : "↓"} ${Math.abs(
          totals.delta.expense
        ).toFixed(0)}%`,
      });
    }
    if (pendingByMember.length > 0) {
      const totalPending = pendingByMember.reduce((s, m) => s + m.due, 0);
      out.push({
        icon: FiAlertCircle,
        tone: "warn",
        text: `${pendingByMember.length} owing • ${formatCurrency(totalPending)}`,
      });
    } else if (!loading) {
      out.push({ icon: FiCheckCircle, tone: "good", text: "No pending dues" });
    }
    if (expenseBreakdown[0]) {
      out.push({
        icon: FiZap,
        tone: "neutral",
        text: `Top spend: ${expenseBreakdown[0].label}`,
      });
    }
    return out.slice(0, 4);
  }, [totals, pendingByMember, expenseBreakdown, loading]);

  const totalPending = pendingByMember.reduce((s, m) => s + m.due, 0);
  const activeMembers = members.filter(
    (m) => (m.status || "Active") === "Active"
  ).length;

  const glance = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isToday = (d) => {
      const x = new Date(d);
      return (
        !isNaN(x) &&
        x.getFullYear() === today.getFullYear() &&
        x.getMonth() === today.getMonth() &&
        x.getDate() === today.getDate()
      );
    };
    const isThisMonth = (d) => {
      const x = new Date(d);
      return (
        !isNaN(x) &&
        x.getFullYear() === today.getFullYear() &&
        x.getMonth() === today.getMonth()
      );
    };
    const isThisYear = (d) => {
      const x = new Date(d);
      return !isNaN(x) && x.getFullYear() === today.getFullYear();
    };
    const sum = (arr, key) =>
      arr.reduce((s, x) => s + Number(x[key] || 0), 0);
    const t = {
      today: {
        received: sum(payments.filter((p) => isToday(p.date)), "receivedAmount"),
        expense: sum(expenses.filter((e) => isToday(e.date)), "amount"),
      },
      month: {
        received: sum(
          payments.filter((p) => isThisMonth(p.date)),
          "receivedAmount"
        ),
        expense: sum(
          expenses.filter((e) => isThisMonth(e.date)),
          "amount"
        ),
      },
      year: {
        received: sum(
          payments.filter((p) => isThisYear(p.date)),
          "receivedAmount"
        ),
        expense: sum(
          expenses.filter((e) => isThisYear(e.date)),
          "amount"
        ),
      },
    };
    Object.values(t).forEach((g) => {
      g.balance = g.received - g.expense;
    });
    return t;
  }, [payments, expenses]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const projectedMonthIncome = useMemo(() => {
    if (!monthly.length) return 0;
    const past = monthly.slice(0, -1);
    if (!past.length) return monthly[monthly.length - 1]?.income || 0;
    const avg = past.reduce((s, m) => s + m.income, 0) / past.length;
    const dayOfMonth = new Date().getDate();
    const daysInMonth = new Date(
      new Date().getFullYear(),
      new Date().getMonth() + 1,
      0
    ).getDate();
    const thisMonthSoFar = monthly[monthly.length - 1]?.income || 0;
    const projected = Math.max(
      thisMonthSoFar,
      (thisMonthSoFar / Math.max(dayOfMonth, 1)) * daysInMonth
    );
    return projected || avg;
  }, [monthly]);

  // The top section differs: the phone app has a compact one, the website the full banner.
  const native = isNative();
  // Money in the fund now: everything received less every expense, whatever the filter.
  const fundBalance =
    payments.reduce((sum, p) => sum + Number(p.receivedAmount || 0), 0) -
    expenses.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const statusText = loading
    ? "Loading insights…"
    : `${members.length} members • ${payments.length} payments • ${expenses.length} expenses`;

  return (
    <div className="space-y-6">
      {native ? (
        <>
          {barSlot &&
            createPortal(
              <button
                type="button"
                onClick={() => fetchAll({ force: true })}
                disabled={loading || refreshing}
                className="hdr-bell relative inline-flex h-10 w-10 items-center justify-center rounded-xl border"
                aria-label="Refresh data"
              >
                <FiRefreshCw className={refreshing ? "animate-spin" : ""} size={18} />
              </button>,
              barSlot
            )}

          {/* Balance on its own. The top bar shows the heading. */}
          <section
            className="dash-hero rounded-2xl px-4 pb-4 pt-3.5 text-white"
            style={{ background: "#064e3b", boxShadow: "0 6px 16px rgba(6, 78, 59, 0.25)" }}
          >
            <div className="flex flex-col items-center text-center">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-amber-200">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-200/15 text-amber-200">
                  <IoWalletOutline size={15} />
                </span>
                Balance
              </p>
              {loading ? (
                <Skeleton className="mb-1 mt-2 h-9 w-48" />
              ) : (
                // The left padding is as wide as the eye button, so the amount stays centred.
                <div className="mt-1 flex max-w-full items-center pl-12">
                  <p className="truncate text-[32px] font-extrabold leading-[44px] tracking-tight text-white">
                    {hideBalance ? HIDDEN_AMOUNT : formatCurrency(fundBalance)}
                  </p>
                  <button
                    type="button"
                    onClick={toggleBalance}
                    className="-my-1 ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-amber-200 active:bg-white/10"
                    aria-label={hideBalance ? "Show balance" : "Hide balance"}
                  >
                    {hideBalance ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Data status, with the quick actions below it. */}
          <section className="rounded-2xl border border-gray-200 bg-white p-2.5 shadow-sm">
            <div className="mb-2.5 px-1 text-center">
              <p className="text-xs text-gray-500">{statusText}</p>
              {lastUpdated && !loading && (
                <p className="text-xs text-gray-400">
                  Updated {new Date(lastUpdated).toLocaleTimeString()}
                </p>
              )}
            </div>
            <nav aria-label="Quick actions" className="grid grid-cols-2 gap-2">
              <Link to="/members/add" className="btn-outline h-11 justify-center whitespace-nowrap !px-2 text-[13px]">
                <FiUserPlus className="shrink-0" /> New Member
              </Link>
              <Link to="/payments/add" className="btn-primary h-11 justify-center whitespace-nowrap !px-2 text-[13px]">
                <FiCreditCard className="shrink-0" /> Record Payment
              </Link>
            </nav>
          </section>

          {/* Period filter: one place to change the time range for the cards below */}
          <section
            aria-label="Period filter"
            className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
          >
            <div className="flex items-center gap-2 p-1.5">
            <span className="flex shrink-0 items-center gap-1.5 pl-2 pr-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
              <FiCalendar className="text-gray-400" size={12} />
              Period
            </span>
            <div
              role="tablist"
              aria-label={`Choose period: ${PERIOD_NAMES[period]}`}
              className="grid flex-1 grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1"
            >
              {PERIODS.map((p) => {
                const active = period === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPeriod(p.id)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${
                      active
                        ? "bg-brand-600 text-white shadow"
                        : "text-gray-600 hover:bg-white"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            </div>

            <button
              type="button"
              onClick={() => setGlanceOpen((o) => !o)}
              aria-expanded={glanceOpen}
              className="flex w-full items-center justify-between gap-3 border-t border-gray-100 px-3 py-2.5 text-left"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600">
                Today · This month · This year
              </span>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                {glanceOpen ? "Hide" : "Show"}
                <FiChevronDown
                  size={14}
                  className={`transition-transform ${glanceOpen ? "rotate-180" : ""}`}
                />
              </span>
            </button>

            {/* At-a-glance cards: part of the same block, shown only when open */}
            {glanceOpen && (
          <div className="grid grid-cols-1 gap-1.5 border-t border-gray-100 bg-gray-50/60 p-1.5 sm:grid-cols-3">
            {[
              { key: "today", label: "Today", icon: FiZap, hue: "indigo" },
              { key: "month", label: "This Month", icon: FiCalendar, hue: "brand" },
              { key: "year", label: "This Year", icon: FiBarChart2, hue: "purple" },
            ].map(({ key, label, icon: Icon, hue }) => {
              const g = glance[key];
              const hueRing =
                hue === "indigo"
                  ? "from-indigo-50 to-white border-indigo-100"
                  : hue === "brand"
                  ? "from-brand-50 to-white border-brand-100"
                  : "from-purple-50 to-white border-purple-100";
              const hueIcon =
                hue === "indigo"
                  ? "bg-indigo-100 text-indigo-700"
                  : hue === "brand"
                  ? "bg-brand-100 text-brand-700"
                  : "bg-purple-100 text-purple-700";
              return (
                <div
                  key={key}
                  className={`rounded-xl border bg-gradient-to-br ${hueRing}`}
                >
                  <div className="flex w-full items-center justify-between gap-2 px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <div
                        className={`w-7 h-7 shrink-0 rounded-lg flex items-center justify-center ${hueIcon}`}
                      >
                        <Icon size={14} />
                      </div>
                      <p className="truncate text-[11px] uppercase tracking-[0.16em] font-bold text-gray-600">
                        {label}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                          g.balance >= 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        Net {formatCurrency(g.balance)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-3 pb-2.5">
                    <div className="flex min-w-0 items-baseline gap-1.5">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-emerald-700/70">
                        Received
                      </p>
                      {loading ? (
                        <Skeleton className="h-5 w-20 mt-1" />
                      ) : (
                        <p className="text-sm font-extrabold text-gray-800 truncate">
                          {formatCurrency(g.received)}
                        </p>
                      )}
                    </div>
                    <div className="flex min-w-0 items-baseline gap-1.5">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-rose-700/70">
                        Expense
                      </p>
                      {loading ? (
                        <Skeleton className="h-5 w-20 mt-1 ml-auto" />
                      ) : (
                        <p className="text-sm font-extrabold text-gray-800 truncate">
                          {formatCurrency(g.expense)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="dash-hero flex items-center justify-between flex-wrap gap-3">
            <div className="relative">
              <p className="text-[11px] uppercase tracking-[0.18em] text-gray-400 font-semibold">
                {greeting} • {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <h1 className="text-3xl font-semibold text-gray-800 leading-tight flex items-center gap-2">
                Dashboard.
                {refreshing && (
                  <span
                    className="inline-block w-3 h-3 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"
                    title="Refreshing…"
                  />
                )}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {loading
                  ? "Loading insights…"
                  : `${members.length} members • ${payments.length} payments • ${expenses.length} expenses`}
                {lastUpdated && !loading && (
                  <span className="text-gray-400">
                    {" "}
                    • updated {new Date(lastUpdated).toLocaleTimeString()}
                  </span>
                )}
              </p>
              {/* Money in the fund now, as in the phone app, with the same eye button. */}
              <div className="mt-3 flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-200">
                  <IoWalletOutline size={14} /> Balance
                </span>
                {loading ? (
                  <Skeleton className="h-8 w-40" />
                ) : (
                  <span className="text-[28px] font-extrabold leading-9 tracking-tight text-white">
                    {hideBalance ? HIDDEN_AMOUNT : formatCurrency(fundBalance)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={toggleBalance}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-amber-200 hover:bg-white/10"
                  aria-label={hideBalance ? "Show balance" : "Hide balance"}
                  title={hideBalance ? "Show balance" : "Hide balance"}
                >
                  {hideBalance ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>
            <div className="relative flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => fetchAll({ force: true })}
                disabled={loading || refreshing}
                className="btn-outline text-sm"
                title="Refresh data"
              >
                <FiRefreshCw
                  className={refreshing ? "animate-spin" : ""}
                  size={14}
                />
                Refresh
              </button>
              <div className="inline-flex bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
                {PERIODS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPeriod(p.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                      period === p.id
                        ? "bg-brand-600 text-white shadow"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <Link to="/members/add" className="btn-outline text-sm">
                <FiUserPlus /> New Member
              </Link>
              <Link to="/payments/add" className="btn-primary text-sm">
                <FiCreditCard /> Record Payment
              </Link>
            </div>
          </div>

          {/* At-a-glance strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { key: "today", label: "Today", icon: FiZap, hue: "indigo" },
              { key: "month", label: "This Month", icon: FiCalendar, hue: "brand" },
              { key: "year", label: "This Year", icon: FiBarChart2, hue: "purple" },
            ].map(({ key, label, icon: Icon, hue }) => {
              const g = glance[key];
              const hueRing =
                hue === "indigo"
                  ? "from-indigo-50 to-white border-indigo-100"
                  : hue === "brand"
                  ? "from-brand-50 to-white border-brand-100"
                  : "from-purple-50 to-white border-purple-100";
              const hueIcon =
                hue === "indigo"
                  ? "bg-indigo-100 text-indigo-700"
                  : hue === "brand"
                  ? "bg-brand-100 text-brand-700"
                  : "bg-purple-100 text-purple-700";
              return (
                <div
                  key={key}
                  className={`rounded-2xl border bg-gradient-to-br shadow-sm p-4 ${hueRing}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${hueIcon}`}
                      >
                        <Icon size={14} />
                      </div>
                      <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-gray-600">
                        {label}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        g.balance >= 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      Net {formatCurrency(g.balance)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-emerald-700/70">
                        Received
                      </p>
                      {loading ? (
                        <Skeleton className="h-5 w-20 mt-1" />
                      ) : (
                        <p className="text-lg font-extrabold text-gray-800 truncate">
                          {formatCurrency(g.received)}
                        </p>
                      )}
                    </div>
                    <div className="min-w-0 text-right">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-rose-700/70">
                        Expense
                      </p>
                      {loading ? (
                        <Skeleton className="h-5 w-20 mt-1 ml-auto" />
                      ) : (
                        <p className="text-lg font-extrabold text-gray-800 truncate">
                          {formatCurrency(g.expense)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {insights.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {insights.map((it, i) => (
            <InsightChip key={i} icon={it.icon} tone={it.tone} text={it.text} />
          ))}
        </div>
      )}

      <div
        className={
          native
            ? "grid grid-cols-2 gap-2 sm:grid-cols-4"
            : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        }
      >
        <KpiCard
          title="Total Members"
          value={members.length}
          loading={loading}
          hint={`${activeMembers} active`}
          icon={FiUsers}
          color="ocean"
          spark={sparks.members}
          sparkColor="#2563eb"
        />
        <KpiCard
          title="Received"
          value={hideBalance ? HIDDEN_AMOUNT : formatCurrency(totals.received)}
          loading={loading}
          icon={FiTrendingUp}
          color="brand"
          delta={totals.delta.received}
          spark={sparks.income}
          sparkColor="#059669"
        />
        <KpiCard
          title="Pending in period"
          value={formatCurrency(totals.pending)}
          loading={loading}
          icon={FiClock}
          color="amber"
          delta={totals.delta.pending}
          deltaInverse
          spark={sparks.pending}
          sparkColor="#d97706"
        />
        <KpiCard
          title="Expenses"
          value={formatCurrency(totals.expense)}
          loading={loading}
          icon={FiTrendingDown}
          color="rose"
          delta={totals.delta.expense}
          deltaInverse
          spark={sparks.expense}
          sparkColor="#e11d48"
        />
        {/* The app shows the balance at the top instead. */}
        {!native && (
          <KpiCard
            title="Net for period"
            value={hideBalance ? HIDDEN_AMOUNT : formatCurrency(totals.balance)}
            loading={loading}
            icon={FiDollarSign}
            color="purple"
            delta={totals.delta.balance}
            spark={sparks.balance}
            sparkColor="#9333ea"
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Income vs Expenses
              </h2>
              <p className="text-xs text-gray-500">Last 6 months</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-gray-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-brand-500 inline-block" />
                Income
              </span>
              <span className="flex items-center gap-1.5 text-gray-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-400 inline-block" />
                Expense
              </span>
            </div>
          </div>
          <MonthBars months={monthly} />
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-gray-100">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                Best month
              </p>
              <p className="text-sm font-bold text-gray-800 mt-0.5">
                {monthly.length
                  ? monthly.reduce(
                      (a, b) => (b.income > a.income ? b : a),
                      monthly[0]
                    ).label
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                Avg income
              </p>
              <p className="text-sm font-bold text-brand-700 mt-0.5">
                {formatCurrency(
                  monthly.reduce((s, m) => s + m.income, 0) /
                    Math.max(1, monthly.length)
                )}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                Avg expense
              </p>
              <p className="text-sm font-bold text-rose-700 mt-0.5">
                {formatCurrency(
                  monthly.reduce((s, m) => s + m.expense, 0) /
                    Math.max(1, monthly.length)
                )}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                Projected
              </p>
              <p
                className="text-sm font-bold text-purple-700 mt-0.5"
                title="Projected income by month-end based on current pace"
              >
                {formatCurrency(projectedMonthIncome)}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Expense Breakdown
              </h2>
              <p className="text-xs text-gray-500">By category</p>
            </div>
            <FiPieChart className="text-gray-400" />
          </div>
          {expenseBreakdown.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">
              No expenses in this period
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Donut data={expenseBreakdown} />
              <ul className="w-full mt-4 space-y-1.5">
                {expenseBreakdown.slice(0, 5).map((d, i) => {
                  const pct = totals.expense
                    ? (d.value / totals.expense) * 100
                    : 0;
                  return (
                    <li
                      key={i}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ background: d.color }}
                        />
                        <span className="text-gray-700 truncate">{d.label}</span>
                      </span>
                      <span className="text-gray-500 shrink-0 ml-2">
                        {formatCurrency(d.value)}{" "}
                        <span className="text-gray-400">
                          ({pct.toFixed(0)}%)
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Collection Health
              </h2>
              <p className="text-xs text-gray-500">Paid vs due</p>
            </div>
            <FiTarget className="text-gray-400" />
          </div>
          <div className="flex items-center gap-4">
            <ProgressRing
              percent={totals.collectionRate}
              color={
                totals.collectionRate >= 80
                  ? "#059669"
                  : totals.collectionRate >= 50
                  ? "#d97706"
                  : "#e11d48"
              }
            />
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <p className="text-xs text-gray-500">Due</p>
                <p className="text-sm font-bold text-gray-800">
                  {formatCurrency(totals.due)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Paid</p>
                <p className="text-sm font-bold text-brand-700">
                  {formatCurrency(totals.paid)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Unpaid in period</p>
                <p className="text-sm font-bold text-amber-700">
                  {formatCurrency(totals.pending)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Top Contributors
              </h2>
              <p className="text-xs text-gray-500">Highest paid in period</p>
            </div>
            <FiAward className="text-gray-400" />
          </div>
          {topContributors.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">
              No payments in this period
            </div>
          ) : (
            <ul className="space-y-2">
              {topContributors.map((c, i) => {
                const max = topContributors[0].total || 1;
                const pct = (c.total / max) * 100;
                const medal =
                  i === 0
                    ? "bg-amber-100 text-amber-700"
                    : i === 1
                    ? "bg-gray-100 text-gray-700"
                    : i === 2
                    ? "bg-orange-100 text-orange-700"
                    : "bg-ocean-50 text-ocean-700";
                return (
                  <li key={c.id} className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-lg ${medal} text-xs font-bold flex items-center justify-center shrink-0`}
                    >
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {c.name}
                        </p>
                        <p className="text-sm font-semibold text-brand-700 shrink-0">
                          {formatCurrency(c.total)}
                        </p>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {c.count} payment{c.count > 1 ? "s" : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Pending Dues
              </h2>
              <p className="text-xs text-gray-500">
                {pendingByMember.length} member
                {pendingByMember.length === 1 ? "" : "s"} •{" "}
                <span className="text-amber-700 font-semibold">
                  {formatCurrency(totalPending)}
                </span>
              </p>
            </div>
            <FiAlertCircle
              className={
                pendingByMember.length > 0 ? "text-amber-500" : "text-gray-300"
              }
            />
          </div>
          {pendingByMember.length === 0 ? (
            <div className="py-8 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center mb-2">
                <FiCheckCircle size={22} />
              </div>
              <p className="text-sm font-medium text-gray-700">All clear</p>
              <p className="text-xs text-gray-500">No outstanding dues</p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {pendingByMember.slice(0, 6).map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-amber-50/50 transition"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {m.name}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {m.sub}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-amber-700 shrink-0">
                    {formatCurrency(m.due)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Recent Activity
              </h2>
              <p className="text-xs text-gray-500">Payments and expenses</p>
            </div>
            <Link
              to="/reports"
              className="text-sm text-brand-600 hover:underline"
            >
              View all
            </Link>
          </div>
          {recentActivity.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">
              No activity yet
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recentActivity.map((a, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      a.type === "payment"
                        ? "bg-brand-50 text-brand-600"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {a.type === "payment" ? (
                      <FiArrowUp size={16} />
                    ) : (
                      <FiArrowDown size={16} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {a.label}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {a.sub ? `${a.sub} • ` : ""}
                      {formatDate(a.date)}
                    </p>
                  </div>
                  <div
                    className={`text-sm font-semibold shrink-0 ${
                      a.type === "payment" ? "text-brand-700" : "text-rose-700"
                    }`}
                  >
                    {a.type === "payment" ? "+" : "−"}
                    {formatCurrency(a.amount)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-800">Quick Links</h2>
          <FiActivity className="text-gray-400" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            to="/members"
            className="rounded-xl border border-gray-100 p-4 hover:border-ocean-200 hover:bg-ocean-50/50 transition group"
          >
            <FiUsers className="text-ocean-600 group-hover:scale-110 transition" />
            <p className="text-sm font-medium mt-2 text-gray-800">Members</p>
            <p className="text-xs text-gray-500">{members.length} total</p>
          </Link>
          <Link
            to="/payments/add"
            className="rounded-xl border border-gray-100 p-4 hover:border-brand-200 hover:bg-brand-50/50 transition group"
          >
            <FiCreditCard className="text-brand-600 group-hover:scale-110 transition" />
            <p className="text-sm font-medium mt-2 text-gray-800">Payments</p>
            <p className="text-xs text-gray-500">{payments.length} recorded</p>
          </Link>
          <Link
            to="/expenses"
            className="rounded-xl border border-gray-100 p-4 hover:border-rose-200 hover:bg-rose-50/50 transition group"
          >
            <FiTrendingDown className="text-rose-600 group-hover:scale-110 transition" />
            <p className="text-sm font-medium mt-2 text-gray-800">Expenses</p>
            <p className="text-xs text-gray-500">{expenses.length} entries</p>
          </Link>
          <Link
            to="/reports"
            className="rounded-xl border border-gray-100 p-4 hover:border-purple-200 hover:bg-purple-50/50 transition group"
          >
            <FiBarChart2 className="text-purple-600 group-hover:scale-110 transition" />
            <p className="text-sm font-medium mt-2 text-gray-800">Reports</p>
            <p className="text-xs text-gray-500">Analytics & exports</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
