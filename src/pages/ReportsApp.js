import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FiSearch,
  FiDownload,
  FiFileText,
  FiImage,
  FiShare2,
  FiEdit2,
  FiTrash2,
  FiCalendar,
  FiCreditCard,
  FiClock,
  FiTrendingUp,
  FiTrendingDown,
  FiX,
  FiPlus,
  FiChevronRight,
} from "react-icons/fi";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import api from "../api/api";
import { formatCurrency, formatDate } from "../utils/format";
import ConfirmDialog from "../components/ConfirmDialog";
import { deliverFile } from "../utils/exportFile";
import { captureCard } from "../utils/captureCard";
import ReportExportCard, { EXPORT_CARD_WIDTH } from "../components/ReportExportCard";
import {
  num,
  monthKeyFromDate,
  MONTH_NAMES,
  paymentMonthKey,
  inRange,
  shiftMonth,
  memberDueRows,
} from "../utils/dues";


function monthLabel(key) {
  if (!key) return "";
  const [y, m] = key.split("-");
  if (y === "all" && m === "all") return "All time";
  if (y === "all") {
    const idx = Number(m) - 1;
    return `${MONTH_NAMES[idx] || ""} — All years`;
  }
  if (m === "all") return `All months — ${y}`;
  const idx = Number(m) - 1;
  return `${MONTH_NAMES[idx] || ""} ${y}`;
}

function memberSinceLabel(joiningDate) {
  if (!joiningDate) return "";
  const d = new Date(joiningDate);
  if (isNaN(d)) return "";
  return `since ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function initials(name) {
  return String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0].toUpperCase())
    .join("") || "?";
}

const STATUS_STYLES = {
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300",
  Pending: "bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300",
  Recovery: "bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300",
  Advance: "bg-indigo-50 text-indigo-700 ring-indigo-600/15 dark:bg-indigo-500/15 dark:text-indigo-300",
};

const STATUS_DOT = {
  Paid: "bg-emerald-500",
  Pending: "bg-rose-500",
  Recovery: "bg-amber-500",
  Advance: "bg-indigo-500",
};

const RECEIPT_STATUS_STYLES = {
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300",
  Partial: "bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300",
};

const CARD_SURFACE =
  "rounded-2xl border border-slate-200/70 bg-white shadow-card dark:border-[#1f2a44] dark:bg-[#131c2e]";

// Reports screen of the phone app. The website uses Reports.js.
export default function ReportsApp() {
  const [members, setMembers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("summary");
  const initialMonth = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  };
  const [q, setQ] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const [reportMonth, setReportMonth] = useState(initialMonth);
  const [recordFilter, setRecordFilter] = useState("all");
  const [joinYear, setJoinYear] = useState("all");

  const resetFilters = () => {
    setQ("");
    setRange({ from: "", to: "" });
    setReportMonth(initialMonth());
    setRecordFilter("all");
    setJoinYear("all");
  };

  // Something on this tab is not at its starting value, so Reset is shown.
  const filtersChanged =
    q !== "" ||
    (tab === "summary"
      ? reportMonth !== initialMonth() || recordFilter !== "all" || joinYear !== "all"
      : range.from !== "" || range.to !== "");
  const [busy, setBusy] = useState(null);
  const [deletingReceiptNo, setDeletingReceiptNo] = useState("");
  const [deletePaymentTarget, setDeletePaymentTarget] = useState(null);
  const [memberDetail, setMemberDetail] = useState(null);
  const cardRef = useRef(null);
  const scrollRef = useRef(null);
  const exportCardRef = useRef(null);

  useEffect(() => {
    (async () => {
      const [m, p, e] = await Promise.all([
        api.getMembers(),
        api.getPayments(),
        api.getExpenses(),
      ]);
      if (m?.success) setMembers(m.data || []);
      if (p?.success) setPayments(p.data || []);
      if (e?.success) setExpenses(e.data || []);
      setLoading(false);
    })();
  }, []);

  const within = (d) => {
    if (!d) return true;
    const t = new Date(d).getTime();
    if (range.from && t < new Date(range.from).getTime()) return false;
    if (range.to && t > new Date(range.to).getTime()) return false;
    return true;
  };

  const filteredPayments = useMemo(() => {
    const term = q.trim().toLowerCase();
    return payments.filter((p) => {
      if (!within(p.date)) return false;
      if (!term) return true;
      return [p.receiptNo, p.memberName, p.memberId, p.month]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments, q, range]);

  const filteredExpenses = useMemo(() => {
    const term = q.trim().toLowerCase();
    return expenses.filter((x) => {
      if (!within(x.date)) return false;
      if (!term) return true;
      return [x.category, x.description, x.paidTo]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenses, q, range]);

  const availableMonths = useMemo(() => {
    const monthKeys = new Set();
    payments.forEach((p) => {
      const k = paymentMonthKey(p);
      if (k) monthKeys.add(k);
    });
    members.forEach((m) => {
      const k = monthKeyFromDate(m.joiningDate);
      if (k) monthKeys.add(k);
    });
    monthKeys.add(reportMonth);

    const sorted = Array.from(monthKeys).sort();
    const start = sorted[0] || reportMonth;
    const end = monthKeyFromDate(new Date()) || reportMonth;

    const all = [];
    let cursor = start;
    let guard = 0;
    while (cursor <= end && guard < 240) {
      all.push(cursor);
      cursor = shiftMonth(cursor, 1);
      guard += 1;
    }
    if (!all.includes(reportMonth)) all.push(reportMonth);
    return Array.from(new Set(all)).sort().reverse();
  }, [payments, members, reportMonth]);

  const availableYears = useMemo(() => {
    const years = new Set();
    availableMonths.forEach((k) => {
      const y = String(k).split("-")[0];
      if (/^\d{4}$/.test(y)) years.add(y);
    });
    years.add(String(new Date().getFullYear()));
    const selectedYear = String(reportMonth).split("-")[0];
    if (/^\d{4}$/.test(selectedYear)) years.add(selectedYear);
    return Array.from(years).sort().reverse();
  }, [availableMonths, reportMonth]);

  const summary = useMemo(() => {
    const term = q.trim().toLowerCase();
    const inYear = members.filter((m) => {
      if (joinYear === "all") return true;
      if (!m.joiningDate) return false;
      const d = new Date(m.joiningDate);
      if (isNaN(d)) return false;
      return String(d.getFullYear()) === String(joinYear);
    });
    return memberDueRows(inYear, payments, reportMonth).filter((row) => {
      if (!term) return true;
      return [row.name, row.memberId, row.status]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [members, payments, reportMonth, q, joinYear]);

  const joinYears = useMemo(() => {
    const years = new Set();
    members.forEach((m) => {
      if (!m.joiningDate) return;
      const d = new Date(m.joiningDate);
      if (!isNaN(d)) years.add(String(d.getFullYear()));
    });
    return Array.from(years).sort().reverse();
  }, [members]);

  const filteredSummary = useMemo(() => {
    if (recordFilter === "all") return summary;
    if (recordFilter === "pending")
      return summary.filter((r) => r.status === "Pending");
    if (recordFilter === "recovery")
      return summary.filter((r) => r.status === "Recovery");
    if (recordFilter === "received")
      return summary.filter((r) => r.received > 0);
    if (recordFilter === "cleared")
      return summary.filter((r) => r.status === "Paid" && r.totalPend <= 0);
    return summary;
  }, [summary, recordFilter]);

  const summaryTotals = useMemo(() => {
    return filteredSummary.reduce(
      (a, r) => ({
        monthly: a.monthly + r.monthly,
        received: a.received + r.received,
        pending: a.pending + r.pending,
        recovery: a.recovery + r.recovery,
        advance: a.advance + r.advance,
        totalRecv: a.totalRecv + r.totalRecv,
        totalPend: a.totalPend + r.totalPend,
      }),
      {
        monthly: 0,
        received: 0,
        pending: 0,
        recovery: 0,
        advance: 0,
        totalRecv: 0,
        totalPend: 0,
      }
    );
  }, [filteredSummary]);

  const monthExpenses = useMemo(
    () =>
      expenses.filter((x) => inRange(monthKeyFromDate(x.date), reportMonth)),
    [expenses, reportMonth]
  );

  const totals = useMemo(() => {
    if (tab === "summary") {
      const exp = monthExpenses.reduce((s, x) => s + num(x.amount), 0);
      const shown = new Set(filteredSummary.map((r) => String(r.memberId || "").trim()));
      return {
        received: summaryTotals.received,
        pending: summaryTotals.totalPend,
        exp,
        balance: summaryTotals.received - exp,
        receiptCount: payments.filter(
          (p) =>
            inRange(paymentMonthKey(p), reportMonth) &&
            shown.has(String(p.memberId || "").trim())
        ).length,
        expenseCount: monthExpenses.length,
      };
    }
    const received = filteredPayments.reduce(
      (s, p) => s + num(p.receivedAmount),
      0
    );
    const pending = filteredPayments.reduce(
      (s, p) => s + num(p.pendingAmount),
      0
    );
    const exp = filteredExpenses.reduce((s, x) => s + num(x.amount), 0);
    return {
      received,
      pending,
      exp,
      balance: received - exp,
      receiptCount: filteredPayments.length,
      expenseCount: filteredExpenses.length,
    };
  }, [
    tab,
    filteredSummary,
    filteredPayments,
    filteredExpenses,
    summaryTotals,
    monthExpenses,
    payments,
    reportMonth,
  ]);

  const memberMonthlyById = useMemo(
    () =>
      members.reduce((acc, m) => {
        acc[String(m.memberId)] = num(m.monthlyAmount);
        return acc;
      }, {}),
    [members]
  );

  const memberPayments = useMemo(() => {
    if (!memberDetail) return [];
    return payments
      .filter(
        (p) =>
          (memberDetail.memberId && p.memberId === memberDetail.memberId) ||
          (memberDetail.name && p.memberName === memberDetail.name)
      )
      .slice()
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [memberDetail, payments]);

  // The export always uses the full table layout, whatever the screen size.
  const EXPORT_WIDTH = 1040;

  const captureTable = async () => {
    const card = cardRef.current;
    if (!card) throw new Error("Table not ready");
    return html2canvas(card, {
      scale: 3, // 3x so the text stays sharp when the image is shared and scaled down
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      width: EXPORT_WIDTH,
      windowWidth: EXPORT_WIDTH,
      onclone: (doc) => {
        const root = doc.querySelector("[data-export-root]");
        if (!root) return;
        root.style.width = `${EXPORT_WIDTH}px`;
        root.querySelectorAll(".export-hide").forEach((el) => {
          el.style.display = "none";
        });
        root.querySelectorAll(".export-show").forEach((el) => {
          el.style.display = "block";
          el.style.maxHeight = "none";
          el.style.overflow = "visible";
        });
      },
    });
  };

  const filename = (ext) => `payment-records-${reportMonth}.${ext}`;
  const shareTitle = `Payment Records — ${monthLabel(reportMonth)}`;

  // Image and Share use the dedicated export card (readable layout), not the screen table.
  const captureImage = async () => {
    const el = exportCardRef.current;
    if (!el) throw new Error("Export not ready");
    return captureCard(el, { windowWidth: EXPORT_CARD_WIDTH });
  };

  const canvasToPng = (canvas) =>
    new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Capture failed"))), "image/png", 1)
    );

  const exportImage = async () => {
    setBusy("image");
    try {
      const blob = await canvasToPng(await captureImage());
      await deliverFile(blob, filename("png"), {
        mime: "image/png",
        title: shareTitle,
        text: shareTitle,
      });
    } catch (err) {
      if (err && err.name !== "AbortError") {
        console.error(err);
        alert("Failed to export image: " + err.message);
      }
    } finally {
      setBusy(null);
    }
  };

  // Landscape A4: the table is wide, so it prints large enough to read.
  // Long lists split across pages.
  const exportPdf = async () => {
    setBusy("pdf");
    try {
      const canvas = await captureTable();
      const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4", compress: true });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 28;
      const contentW = pageW - margin * 2;
      const pxToPt = contentW / canvas.width;
      const slicePx = Math.floor((pageH - margin * 2) / pxToPt);

      let y = 0;
      let firstPage = true;
      while (y < canvas.height) {
        const h = Math.min(slicePx, canvas.height - y);
        const part = document.createElement("canvas");
        part.width = canvas.width;
        part.height = h;
        part.getContext("2d").drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
        if (!firstPage) pdf.addPage();
        firstPage = false;
        pdf.addImage(
          part.toDataURL("image/jpeg", 0.92),
          "JPEG",
          margin,
          margin,
          contentW,
          h * pxToPt,
          undefined,
          "FAST"
        );
        y += h;
      }

      await deliverFile(pdf.output("blob"), filename("pdf"), {
        mime: "application/pdf",
        title: shareTitle,
        text: shareTitle,
      });
    } catch (err) {
      if (err && err.name !== "AbortError") {
        console.error(err);
        alert("Failed to export PDF: " + err.message);
      }
    } finally {
      setBusy(null);
    }
  };

  const shareNative = async () => {
    setBusy("share");
    try {
      const blob = await canvasToPng(await captureImage());
      await deliverFile(blob, filename("png"), {
        mime: "image/png",
        title: shareTitle,
        text: `Payment Records for ${monthLabel(reportMonth)}`,
      });
    } catch (err) {
      if (err && err.name !== "AbortError") {
        console.error(err);
        alert("Failed to share: " + err.message);
      }
    } finally {
      setBusy(null);
    }
  };

  const exportCsv = async () => {
    const headers = [
      "Sr", "Member ID", "Member Name", "Monthly", "Received", "Pending",
      "Recovery", "Advance", "Total Recv Till Date", "Total Pend Till Date", "Status",
    ];
    const rows = summary.map((r) => [
      r.sr, r.memberId, r.name, r.monthly, r.received, r.pending,
      r.recovery, r.advance, r.totalRecv, r.totalPend, r.status,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((v) => {
            const s = String(v ?? "");
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    try {
      await deliverFile(blob, `payment-records-${reportMonth}.csv`, {
        mime: "text/csv",
        title: shareTitle,
        text: shareTitle,
      });
    } catch (err) {
      if (err && err.name !== "AbortError") {
        console.error(err);
        alert("Failed to export CSV: " + err.message);
      }
    }
  };

  const onDeletePayment = async () => {
    const receiptNo = String(deletePaymentTarget?.receiptNo || "");
    if (!receiptNo || deletingReceiptNo) return;
    setDeletingReceiptNo(receiptNo);
    const res = await api.deletePayment(receiptNo);
    setDeletingReceiptNo("");
    setDeletePaymentTarget(null);

    if (res?.success) {
      setPayments((prev) => prev.filter((p) => String(p.receiptNo) !== receiptNo));
      toast.success("Payment deleted successfully");
    } else {
      toast.error(res?.message || "Failed to delete payment");
    }
  };

  const activeMembers = members.filter(
    (m) => (m.status || "").toLowerCase() === "active"
  ).length;

  // "December 2026" as "Dec 2026", to fit the small cards.
  const shortMonth = monthLabel(reportMonth).replace(/^([A-Z][a-z]{2})[a-z]+/, "$1");

  const kpis = [
    {
      title: "Received",
      value: formatCurrency(totals.received),
      hint:
        tab === "summary"
          ? `${shortMonth} · ${totals.receiptCount} receipt${
              totals.receiptCount === 1 ? "" : "s"
            }`
          : `${totals.receiptCount} payment receipts`,
      icon: FiCreditCard,
      accent: "bg-indigo-500",
      tint: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
    },
    {
      title: "Pending dues",
      value: formatCurrency(totals.pending),
      hint:
        tab === "summary"
          ? `Till ${shortMonth}`
          : "Pending on these receipts",
      icon: FiClock,
      accent: "bg-amber-500",
      tint: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
    },
    {
      title: "Expenses",
      value: formatCurrency(totals.exp),
      hint: `${totals.expenseCount} expense entr${
        totals.expenseCount === 1 ? "y" : "ies"
      }`,
      icon: FiTrendingDown,
      accent: "bg-rose-500",
      tint: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
    },
    {
      title: "Net balance",
      value: formatCurrency(totals.balance),
      hint: `${activeMembers} active member${activeMembers === 1 ? "" : "s"}`,
      icon: FiTrendingUp,
      accent: "bg-emerald-500",
      tint: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
    },
  ];

  const tabs = [
    { id: "summary", label: "Payment records", count: filteredSummary.length },
    { id: "payments", label: "Payments", count: filteredPayments.length },
    { id: "expenses", label: "Expenses", count: filteredExpenses.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="page-head min-w-0">
          <nav className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            <span>Home</span>
            <span>/</span>
            <span>Reports</span>
            <span>/</span>
            <span className="text-slate-600 dark:text-slate-300">
              {monthLabel(reportMonth)}
            </span>
          </nav>
          <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-slate-100">
            Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Member dues, recovery and expenses for{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {monthLabel(reportMonth)}
            </span>
            . All figures in PKR.
          </p>
        </div>

        <div
          role="tablist"
          className="flex w-full items-center gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-[#0f1729] lg:w-auto"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm lg:flex-none lg:px-4 ${
                  active
                    ? "bg-white text-slate-900 shadow-sm dark:bg-[#1a253d] dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <span className="sm:hidden">{t.id === "summary" ? "Records" : t.label}</span>
                <span className="hidden sm:inline">{t.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                    active
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                  }`}
                >
                  {loading ? "…" : t.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI strip */}
      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {kpis.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.title} className={`${CARD_SURFACE} relative overflow-hidden px-3 pb-2 pt-2.5`}>
              <span className={`absolute inset-x-0 top-0 h-1 ${c.accent}`} />
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {c.title}
                </p>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${c.tint}`}
                >
                  <Icon size={13} />
                </span>
              </div>
              {loading ? (
                // Same height as the figures, so nothing moves when they arrive.
                <div role="status" aria-label={`Loading ${c.title}`} className="flex h-[38px] flex-col justify-center gap-2">
                  <span className="block animate-pulse rounded bg-slate-200 dark:bg-white/10 h-4 w-24" />
                  <span className="block animate-pulse rounded bg-slate-200 dark:bg-white/10 h-2.5 w-20" />
                </div>
              ) : (
                <>
                  <p className="mt-0.5 truncate text-[15px] font-bold leading-5 tabular-nums text-slate-900 dark:text-slate-100">
                    {c.value}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {c.hint}
                  </p>
                </>
              )}
            </div>
          );
        })}
      </section>

      {/* Filters: each one works as soon as it is changed. */}
      <section aria-label="Search and filters" className={`${CARD_SURFACE} space-y-2 p-2.5`}>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur(); // puts the keyboard away
              }}
              className="input !h-10 pl-10"
              aria-label="Search"
              enterKeyHint="search"
              placeholder={
                tab === "summary" ? "Name, phone or member ID" : "Receipts, members, categories"
              }
            />
          </div>
          {filtersChanged && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex h-10 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-rose-700 active:bg-rose-50"
            >
              <FiX size={14} /> Reset
            </button>
          )}
        </div>

        {tab === "summary" ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <select
              aria-label="Month"
              value={reportMonth.split("-")[1]}
              onChange={(e) => setReportMonth(`${reportMonth.split("-")[0]}-${e.target.value}`)}
              className="input !h-10"
            >
              <option value="all">All months</option>
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={String(idx + 1).padStart(2, "0")}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="Year"
              value={reportMonth.split("-")[0]}
              onChange={(e) => setReportMonth(`${e.target.value}-${reportMonth.split("-")[1]}`)}
              className="input !h-10"
            >
              <option value="all">All years</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <select
              aria-label="Status"
              value={recordFilter}
              onChange={(e) => setRecordFilter(e.target.value)}
              className="input !h-10"
            >
              <option value="all">All members</option>
              <option value="received">Received</option>
              <option value="pending">Pending</option>
              <option value="recovery">Recovery</option>
              <option value="cleared">Cleared</option>
            </select>
            <select
              aria-label="Joining year"
              value={joinYear}
              onChange={(e) => setJoinYear(e.target.value)}
              className="input !h-10"
            >
              <option value="all">Joined any year</option>
              {joinYears.map((y) => (
                <option key={y} value={y}>
                  Joined {y}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {[
              ["from", "From"],
              ["to", "To"],
            ].map(([key, label]) => (
              <label key={key} className="relative block">
                <span className="pointer-events-none absolute left-2.5 top-1/2 z-10 -translate-y-1/2 text-xs text-slate-500">
                  {label}
                </span>
                <input
                  type="date"
                  value={range[key]}
                  onChange={(e) => setRange({ ...range, [key]: e.target.value })}
                  className={`input !h-10 !bg-none !pr-1 ${key === "from" ? "!pl-11" : "!pl-8"}`}
                />
              </label>
            ))}
          </div>
        )}
      </section>

      {/* Payment records (exportable) */}
      {tab === "summary" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Showing{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {filteredSummary.length}
              </span>{" "}
              of {summary.length} members · tap a row to manage its payments
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={shareNative}
                disabled={!!busy}
                className="btn-outline text-xs !px-3 !py-2"
                title="Share table"
              >
                <FiShare2 />
                {busy === "share" ? "Preparing…" : "Share"}
              </button>
              <button
                onClick={exportPdf}
                disabled={!!busy}
                className="btn-outline text-xs !px-3 !py-2"
                title="Download as PDF"
              >
                <FiFileText />
                {busy === "pdf" ? "Generating…" : "PDF"}
              </button>
              <button
                onClick={exportImage}
                disabled={!!busy}
                className="btn-outline text-xs !px-3 !py-2"
                title="Download as PNG image"
              >
                <FiImage />
                {busy === "image" ? "Rendering…" : "Image"}
              </button>
              <button
                onClick={exportCsv}
                disabled={!!busy}
                className="btn text-xs !px-3 !py-2 bg-amber-300 text-slate-800 hover:bg-amber-400 border border-amber-400"
                title="Download as CSV"
              >
                <FiDownload /> CSV
              </button>
            </div>
          </div>

          {/* Off-screen card for the Image and Share export. It is never shown on screen. */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: EXPORT_CARD_WIDTH,
              height: 0,
              overflow: "hidden",
              pointerEvents: "none",
              zIndex: -1,
            }}
          >
            <div ref={exportCardRef}>
              <ReportExportCard
                rows={filteredSummary}
                totals={summaryTotals}
                monthLabel={monthLabel(reportMonth)}
                generatedAt={new Date().toLocaleString()}
              />
            </div>
          </div>

          {/* This block is what the PDF export captures and what is shown on screen. */}
          <div
            ref={cardRef}
            data-export-root
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-card"
          >
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 bg-gradient-to-r from-[#0f172a] to-[#1e293b] px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Payment records
                </p>
                <p className="mt-0.5 text-lg font-semibold">
                  {monthLabel(reportMonth)}
                </p>
              </div>
              <dl className="grid grid-cols-3 gap-6 text-right">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-400">Members</dt>
                  <dd className="text-sm font-bold tabular-nums text-white">{filteredSummary.length}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-400">Collected</dt>
                  <dd className="text-sm font-bold tabular-nums text-amber-300">
                    {formatCurrency(summaryTotals.received)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-400">Outstanding</dt>
                  <dd className="text-sm font-bold tabular-nums text-rose-300">
                    {formatCurrency(summaryTotals.totalPend)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-2">
                <FiCalendar size={13} />
                <span className="font-semibold text-slate-700">{monthLabel(reportMonth)}</span>
                <span>· Last updated {new Date().toLocaleString()}</span>
              </span>
              <span>Figures in PKR</span>
            </div>

            {/* Phone layout: one card per member. The wide table below is for tablet and desktop. */}
            <div className="export-hide space-y-2.5 bg-slate-50 p-3 md:hidden">
              {loading ? (
                <p className="py-10 text-center text-sm text-slate-400">Loading…</p>
              ) : filteredSummary.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">No members match these filters</p>
              ) : (
                filteredSummary.map((r, i) => (
                  <div
                    key={r.memberId || i}
                    role="button"
                    tabIndex={0}
                    onClick={() => setMemberDetail(r)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setMemberDetail(r);
                    }}
                    className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm active:bg-emerald-50/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-300 text-xs font-bold text-slate-700">
                          {initials(r.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{r.name}</p>
                          <p className="truncate text-[11px] text-slate-500">
                            {r.memberId} · {memberSinceLabel(r.joiningDate)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                          STATUS_STYLES[r.status] || STATUS_STYLES.Advance
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[r.status] || "bg-indigo-500"}`} />
                        {r.status}
                      </span>
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-x-2 gap-y-2.5 text-right">
                      {[
                        ["Monthly", r.monthly, "text-slate-700"],
                        ["Received", r.received, "font-semibold text-slate-900"],
                        ["Pending", r.pending, r.pending > 0 ? "font-bold text-rose-700" : "text-slate-400"],
                        ["Recovery", r.recovery, r.recovery > 0 ? "font-bold text-amber-700" : "text-slate-400"],
                        ["Advance", r.advance, r.advance > 0 ? "font-bold text-indigo-700" : "text-slate-400"],
                        ["Total pend", r.totalPend, r.totalPend > 0 ? "font-semibold text-rose-700" : "text-slate-400"],
                      ].map(([label, value, cls]) => (
                        <div key={label} className="min-w-0">
                          <dt className="truncate text-[10px] uppercase tracking-wide text-slate-400">{label}</dt>
                          <dd className={`truncate text-xs tabular-nums ${cls}`}>
                            {Number(value || 0).toLocaleString("en-PK")}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))
              )}
              {summary.length > 0 && (
                <div className="rounded-xl bg-slate-900 p-3 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Total</p>
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-right">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-slate-400">Monthly</dt>
                      <dd className="text-xs font-semibold tabular-nums">{summaryTotals.monthly.toLocaleString("en-PK")}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-slate-400">Collected</dt>
                      <dd className="text-xs font-semibold tabular-nums text-amber-300">{summaryTotals.received.toLocaleString("en-PK")}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-slate-400">Outstanding</dt>
                      <dd className="text-xs font-semibold tabular-nums text-rose-300">{summaryTotals.totalPend.toLocaleString("en-PK")}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>

            <div ref={scrollRef} className="export-show hidden max-h-[640px] overflow-auto md:block">
              <table className="min-w-full border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="whitespace-nowrap px-3 py-3 text-center">Sr</th>
                    <th className="whitespace-nowrap px-3 py-3 text-left">Member</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Monthly</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Received</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Pending</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Recovery</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Advance</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Total recv</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Total pend</th>
                    <th className="whitespace-nowrap px-3 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        Loading…
                      </td>
                    </tr>
                  ) : filteredSummary.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No members match these filters
                      </td>
                    </tr>
                  ) : (
                    filteredSummary.map((r, i) => (
                      <tr
                        key={r.memberId || i}
                        onClick={() => setMemberDetail(r)}
                        title="Click to view, edit or delete this member's payments"
                        className={`cursor-pointer border-b border-slate-100 transition-colors hover:bg-emerald-50/60 ${
                          i % 2 === 1 ? "bg-slate-50/60" : ""
                        }`}
                      >
                        <td className="px-3 py-3 text-center text-xs font-semibold tabular-nums text-slate-400">
                          {r.sr}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-300 text-xs font-bold text-slate-700">
                              {initials(r.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="whitespace-nowrap py-0.5 font-semibold leading-normal text-slate-900">{r.name}</p>
                              <p className="truncate text-[11px] text-slate-500">
                                {r.memberId} · {memberSinceLabel(r.joiningDate)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-600">
                          {r.monthly.toLocaleString("en-PK")}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {r.received.toLocaleString("en-PK")}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          <span className={r.pending > 0 ? "font-bold text-rose-700" : "text-slate-300"}>
                            {r.pending.toLocaleString("en-PK")}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          <span className={r.recovery > 0 ? "font-bold text-amber-700" : "text-slate-300"}>
                            {r.recovery.toLocaleString("en-PK")}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          <span className={r.advance > 0 ? "font-bold text-indigo-700" : "text-slate-300"}>
                            {r.advance.toLocaleString("en-PK")}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {r.totalRecv.toLocaleString("en-PK")}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums">
                          <span className={r.totalPend > 0 ? "text-rose-700" : "text-slate-300"}>
                            {r.totalPend.toLocaleString("en-PK")}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
                                STATUS_STYLES[r.status] || STATUS_STYLES.Advance
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[r.status] || "bg-indigo-500"}`} />
                              {r.status}
                            </span>
                            <FiChevronRight className="text-slate-300" size={14} />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {summary.length > 0 && (
                  <tfoot className="sticky bottom-0 bg-slate-900 text-white">
                    <tr className="font-semibold">
                      <td className="px-3 py-3 text-center text-[11px] uppercase tracking-[0.2em]" colSpan={2}>
                        Total
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {summaryTotals.monthly.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {summaryTotals.received.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {summaryTotals.pending.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {summaryTotals.recovery.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {summaryTotals.advance.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {summaryTotals.totalRecv.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {summaryTotals.totalPend.toLocaleString("en-PK")}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 text-[11px] text-slate-500">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {["Paid", "Pending", "Recovery", "Advance"].map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${STATUS_DOT[s]}`} />
                    {s}
                  </span>
                ))}
              </div>
              <span>Generated for committee review</span>
            </div>
          </div>
        </section>
      )}

      {/* Payments */}
      {tab === "payments" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {filteredPayments.length}
              </span>{" "}
              receipt{filteredPayments.length === 1 ? "" : "s"} in this view
            </span>
            <span>
              Received{" "}
              <b className="text-emerald-700 dark:text-emerald-400">{formatCurrency(totals.received)}</b>
              {" · "}Pending{" "}
              <b className="text-amber-700 dark:text-amber-400">{formatCurrency(totals.pending)}</b>
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Date</th>
                  <th>Month</th>
                  <th>Member</th>
                  <th className="text-right">Per month</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th className="text-right">Received</th>
                  <th className="text-right">Pending</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      Loading…
                    </td>
                  </tr>
                ) : filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No receipts match these filters
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p, i) => (
                    <tr key={i}>
                      <td className="font-semibold tabular-nums">{p.receiptNo}</td>
                      <td className="whitespace-nowrap">{formatDate(p.date)}</td>
                      <td>{p.month}</td>
                      <td>
                        <span className="font-medium">{p.memberName}</span>{" "}
                        <span className="text-xs text-slate-400">({p.memberId})</span>
                      </td>
                      <td className="text-right tabular-nums text-slate-600">
                        {formatCurrency(
                          num(p.dueAmount) || memberMonthlyById[String(p.memberId)]
                        )}
                      </td>
                      <td>{p.paymentMethod}</td>
                      <td>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                            RECEIPT_STATUS_STYLES[p.status] ||
                            "bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(p.receivedAmount)}
                      </td>
                      <td className="text-right tabular-nums text-amber-600 dark:text-amber-400">
                        {formatCurrency(p.pendingAmount)}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/payments/edit?receiptNo=${encodeURIComponent(p.receiptNo || "")}`}
                            className="btn-outline inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
                          >
                            <FiEdit2 size={14} /> Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeletePaymentTarget(p)}
                            disabled={deletingReceiptNo === p.receiptNo}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs text-rose-700 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
                          >
                            <FiTrash2 size={14} />
                            {deletingReceiptNo === p.receiptNo ? "Deleting…" : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Expenses */}
      {tab === "expenses" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {filteredExpenses.length}
              </span>{" "}
              entr{filteredExpenses.length === 1 ? "y" : "ies"} in this view
            </span>
            <span>
              Total spent{" "}
              <b className="text-rose-600 dark:text-rose-400">{formatCurrency(totals.exp)}</b>
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Paid to</th>
                  <th>Method</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Loading…
                    </td>
                  </tr>
                ) : filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No expenses match these filters
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((x, i) => (
                    <tr key={i}>
                      <td className="whitespace-nowrap">{formatDate(x.date)}</td>
                      <td>
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                          {x.category}
                        </span>
                      </td>
                      <td>{x.description}</td>
                      <td>{x.paidTo}</td>
                      <td>{x.paymentMethod}</td>
                      <td className="text-right font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatCurrency(x.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {memberDetail && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setMemberDetail(null)}
            aria-label="Close"
          />
          <div className="relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-w-2xl sm:rounded-2xl dark:border-[#1f2a44] dark:bg-[#131c2e]">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-[#1f2a44]">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-300 text-sm font-bold text-slate-700">
                  {initials(memberDetail.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 dark:text-slate-100">
                    {memberDetail.name}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {memberDetail.memberId} · Monthly {formatCurrency(memberDetail.monthly)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMemberDetail(null)}
                className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
                aria-label="Close"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-2 gap-px bg-slate-100 sm:grid-cols-4 dark:bg-[#1f2a44]">
              {[
                { label: "Received", value: memberDetail.received, cls: "text-emerald-700 dark:text-emerald-400" },
                { label: "Pending", value: memberDetail.pending, cls: "text-rose-700 dark:text-rose-400" },
                { label: "Total recv", value: memberDetail.totalRecv, cls: "text-slate-800 dark:text-slate-200" },
                { label: "Total pend", value: memberDetail.totalPend, cls: "text-rose-700 dark:text-rose-400" },
              ].map((s) => (
                <div key={s.label} className="bg-white px-3 py-3 text-center dark:bg-[#131c2e]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {s.label}
                  </p>
                  <p className={`mt-0.5 text-sm font-bold tabular-nums ${s.cls}`}>
                    {formatCurrency(s.value)}
                  </p>
                </div>
              ))}
            </div>

            {/* Action shortcuts */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3 dark:border-[#1f2a44]">
              <Link
                to={`/payments/add?memberId=${encodeURIComponent(memberDetail.memberId || "")}`}
                className="btn-primary text-xs !px-3 !py-2"
              >
                <FiPlus size={14} /> Add payment
              </Link>
              {memberDetail.memberId && (
                <Link
                  to={`/members/edit/${encodeURIComponent(memberDetail.memberId)}`}
                  className="btn-outline text-xs !px-3 !py-2"
                >
                  <FiEdit2 size={14} /> Edit member
                </Link>
              )}
            </div>

            {/* Payments list */}
            <div className="space-y-2 overflow-y-auto p-4">
              <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Payment entries ({memberPayments.length})
              </p>
              {memberPayments.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400">
                  No payment entries for this member yet.
                </div>
              ) : (
                memberPayments.map((p, i) => (
                  <div
                    key={p.receiptNo || i}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-[#1f2a44]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {p.receiptNo || "—"}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                            RECEIPT_STATUS_STYLES[p.status] ||
                            "bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(p.date)} · {p.month} · Recv{" "}
                        <b className="text-emerald-700 dark:text-emerald-400">{formatCurrency(p.receivedAmount)}</b>
                        {num(p.pendingAmount) > 0 && (
                          <>
                            {" "}· Pend{" "}
                            <b className="text-rose-700 dark:text-rose-400">{formatCurrency(p.pendingAmount)}</b>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link
                        to={`/payments/edit?receiptNo=${encodeURIComponent(p.receiptNo || "")}`}
                        className="btn-outline !px-2.5 !py-1.5 text-xs"
                        title="Edit payment"
                      >
                        <FiEdit2 size={14} /> Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeletePaymentTarget(p)}
                        disabled={deletingReceiptNo === p.receiptNo}
                        className="inline-flex items-center rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs text-rose-700 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
                        title="Delete payment"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletePaymentTarget)}
        title="Delete Payment"
        message={`Are you sure you want to delete payment "${
          deletePaymentTarget?.receiptNo || ""
        }"?`}
        confirmText="Delete Payment"
        loading={Boolean(deletingReceiptNo)}
        onCancel={() => (deletingReceiptNo ? null : setDeletePaymentTarget(null))}
        onConfirm={onDeletePayment}
      />
    </div>
  );
}
