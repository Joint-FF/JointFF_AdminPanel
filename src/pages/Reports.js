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
  FiFilter,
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

const num = (v) => Number(v || 0);

function monthKeyFromDate(d) {
  if (!d) return "";
  const x = new Date(d);
  if (isNaN(x)) return "";
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function paymentMonthKey(p) {
  const k = monthKeyFromDate(p.date);
  if (k) return k;
  if (p.month) {
    const idx = MONTH_NAMES.findIndex(
      (m) => m.toLowerCase() === String(p.month).toLowerCase()
    );
    if (idx >= 0) {
      const y = new Date().getFullYear();
      return `${y}-${String(idx + 1).padStart(2, "0")}`;
    }
  }
  return "";
}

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

function inRange(key, reportMonth) {
  if (!key) return false;
  const [y, m] = String(key).split("-");
  const [selY, selM] = String(reportMonth).split("-");
  if (selY !== "all" && y !== selY) return false;
  if (selM !== "all" && m !== selM) return false;
  return true;
}

function shiftMonth(key, delta) {
  const [y, m] = String(key || "").split("-").map(Number);
  if (!y || !m) return key;
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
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

export default function Reports() {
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
  const [qDraft, setQDraft] = useState("");
  const [rangeDraft, setRangeDraft] = useState({ from: "", to: "" });
  const [reportMonthDraft, setReportMonthDraft] = useState(initialMonth);
  const [recordFilterDraft, setRecordFilterDraft] = useState("all");
  const [joinYearDraft, setJoinYearDraft] = useState("all");

  const applyFilters = () => {
    setQ(qDraft);
    setRange(rangeDraft);
    setReportMonth(reportMonthDraft);
    setRecordFilter(recordFilterDraft);
    setJoinYear(joinYearDraft);
  };

  const resetFilters = () => {
    const now = initialMonth();
    setQDraft("");
    setRangeDraft({ from: "", to: "" });
    setReportMonthDraft(now);
    setRecordFilterDraft("all");
    setJoinYearDraft("all");
    setQ("");
    setRange({ from: "", to: "" });
    setReportMonth(now);
    setRecordFilter("all");
    setJoinYear("all");
  };

  const filtersDirty =
    qDraft !== q ||
    rangeDraft.from !== range.from ||
    rangeDraft.to !== range.to ||
    reportMonthDraft !== reportMonth ||
    recordFilterDraft !== recordFilter ||
    joinYearDraft !== joinYear;
  const [busy, setBusy] = useState(null);
  const [deletingReceiptNo, setDeletingReceiptNo] = useState("");
  const [deletePaymentTarget, setDeletePaymentTarget] = useState(null);
  const [memberDetail, setMemberDetail] = useState(null);
  const cardRef = useRef(null);
  const scrollRef = useRef(null);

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
      if (y) years.add(y);
    });
    years.add(String(new Date().getFullYear()));
    const selectedYear = String(reportMonth).split("-")[0];
    if (selectedYear) years.add(selectedYear);
    return Array.from(years).sort().reverse();
  }, [availableMonths, reportMonth]);

  const summary = useMemo(() => {
    const term = q.trim().toLowerCase();
    const [selY, selM] = String(reportMonth).split("-");
    const aggregateMode = selY === "all" || selM === "all";
    const todayKey = monthKeyFromDate(new Date());
    return members
      .filter((m) => {
        if (joinYear === "all") return true;
        if (!m.joiningDate) return false;
        const d = new Date(m.joiningDate);
        if (isNaN(d)) return false;
        return String(d.getFullYear()) === String(joinYear);
      })
      .map((m, idx) => {
        const memId = m.memberId;
        const all = payments.filter(
          (p) => p.memberId === memId || p.memberName === m.name
        );
        const monthlyByKey = {};
        all.forEach((p) => {
          const k = paymentMonthKey(p);
          if (!k) return;
          const v = p.monthlyContribution ?? p.dueAmount;
          if (v != null && v !== "") monthlyByKey[k] = num(v);
        });
        const fallbackMonthly = num(m.monthlyAmount);
        const monthlyForKey = (k) =>
          monthlyByKey[k] != null ? monthlyByKey[k] : fallbackMonthly;
        const monthly =
          monthlyByKey[reportMonth] != null
            ? monthlyByKey[reportMonth]
            : fallbackMonthly;
        const receivedByMonth = all.reduce((acc, p) => {
          const k = paymentMonthKey(p);
          if (!k) return acc;
          acc[k] = (acc[k] || 0) + num(p.receivedAmount);
          return acc;
        }, {});
        const paymentMonths = Object.keys(receivedByMonth).sort();

        // Billing schedule: every month from join date (or earliest payment) up to today.
        // Used so that missed months still count toward the expected total.
        let memberStartKey = monthKeyFromDate(m.joiningDate);
        if (!memberStartKey) memberStartKey = paymentMonths[0] || todayKey;
        const scheduledMonths = [];
        if (memberStartKey && todayKey && memberStartKey <= todayKey) {
          let cursor = memberStartKey;
          let guard = 0;
          while (cursor <= todayKey && guard < 480) {
            scheduledMonths.push(cursor);
            cursor = shiftMonth(cursor, 1);
            guard += 1;
          }
        }
        const scheduledInRange = scheduledMonths.filter((k) =>
          inRange(k, reportMonth)
        );
        const inRangeKeys = paymentMonths.filter((k) => inRange(k, reportMonth));

        const received = aggregateMode
          ? inRangeKeys.reduce((s, k) => s + num(receivedByMonth[k]), 0)
          : num(receivedByMonth[reportMonth] || 0);

        const priorPending = aggregateMode
          ? 0
          : scheduledMonths
              .filter((k) => k < reportMonth)
              .reduce(
                (s, k) =>
                  s + Math.max(0, monthlyForKey(k) - num(receivedByMonth[k] || 0)),
                0
              );

        const expectedTotal = aggregateMode
          ? scheduledInRange.reduce((s, k) => s + monthlyForKey(k), 0)
          : monthly;
        const pending = Math.max(0, expectedTotal - received);
        const excess = Math.max(0, received - expectedTotal);
        const recovery = Math.min(excess, priorPending);
        const advance = Math.max(0, excess - recovery);

        const totalRecv = all.reduce((s, p) => s + num(p.receivedAmount), 0);
        const totalPend = Math.max(0, priorPending + pending - recovery);
        const trend = Object.entries(
          all.reduce((acc, p) => {
            const k = paymentMonthKey(p);
            if (!k) return acc;
            acc[k] = (acc[k] || 0) + num(p.receivedAmount);
            return acc;
          }, {})
        )
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-6)
          .map(([, v]) => v);

        let status = "Paid";
        if (recovery > 0) status = "Recovery";
        else if (advance > 0) status = "Advance";
        else if (pending > 0 || totalPend > 0) status = "Pending";

        return {
          sr: idx + 1,
          memberId: memId,
          name: m.name,
          joiningDate: m.joiningDate,
          monthly,
          received,
          pending,
          recovery,
          advance,
          totalRecv,
          totalPend,
          status,
          trend,
        };
      })
      .filter((row) => {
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
      return {
        received: summaryTotals.received,
        pending: summaryTotals.totalPend,
        exp,
        balance: summaryTotals.received - exp,
        receiptCount: payments.filter((p) =>
          inRange(paymentMonthKey(p), reportMonth)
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

  const captureTable = async () => {
    const card = cardRef.current;
    const scroll = scrollRef.current;
    if (!card || !scroll) throw new Error("Table not ready");
    const prevMax = scroll.style.maxHeight;
    const prevOverflow = scroll.style.overflow;
    scroll.style.maxHeight = "none";
    scroll.style.overflow = "visible";
    await new Promise((r) => requestAnimationFrame(() => r()));
    try {
      const canvas = await html2canvas(card, {
        scale: 3,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        windowWidth: card.scrollWidth,
        windowHeight: card.scrollHeight,
      });
      return canvas;
    } finally {
      scroll.style.maxHeight = prevMax;
      scroll.style.overflow = prevOverflow;
    }
  };

  const filename = (ext) => `payment-records-${reportMonth}.${ext}`;

  const downloadBlob = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportImage = async () => {
    setBusy("image");
    try {
      const canvas = await captureTable();
      await new Promise((resolve) =>
        canvas.toBlob(
          (blob) => {
            if (blob) downloadBlob(blob, filename("png"));
            resolve();
          },
          "image/png",
          1
        )
      );
    } catch (err) {
      console.error(err);
      alert("Failed to export image: " + err.message);
    } finally {
      setBusy(null);
    }
  };

  const exportPdf = async () => {
    setBusy("pdf");
    try {
      const canvas = await captureTable();
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const ratio = canvas.width / canvas.height;
      const pdf = new jsPDF({
        orientation: ratio >= 1 ? "landscape" : "portrait",
        unit: "pt",
        format: "a4",
        compress: true,
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 24;
      let imgW = pageW - margin * 2;
      let imgH = imgW / ratio;
      if (imgH > pageH - margin * 2) {
        imgH = pageH - margin * 2;
        imgW = imgH * ratio;
      }
      const x = (pageW - imgW) / 2;
      const y = (pageH - imgH) / 2;
      pdf.addImage(imgData, "JPEG", x, y, imgW, imgH, undefined, "FAST");
      pdf.save(filename("pdf"));
    } catch (err) {
      console.error(err);
      alert("Failed to export PDF: " + err.message);
    } finally {
      setBusy(null);
    }
  };

  const shareNative = async () => {
    setBusy("share");
    try {
      const canvas = await captureTable();
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png", 1));
      if (!blob) throw new Error("Capture failed");
      const file = new File([blob], filename("png"), { type: "image/png" });
      const shareData = {
        title: `Payment Records — ${monthLabel(reportMonth)}`,
        text: `Payment Records for ${monthLabel(reportMonth)}`,
        files: [file],
      };
      if (
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare(shareData) &&
        navigator.share
      ) {
        await navigator.share(shareData);
      } else {
        downloadBlob(blob, filename("png"));
      }
    } catch (err) {
      if (err && err.name !== "AbortError") {
        console.error(err);
        alert("Failed to share: " + err.message);
      }
    } finally {
      setBusy(null);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Sr",
      "Member ID",
      "Member Name",
      "Monthly",
      "Received",
      "Pending",
      "Recovery",
      "Advance",
      "Total Recv Till Date",
      "Total Pend Till Date",
      "Status",
    ];
    const rows = summary.map((r) => [
      r.sr,
      r.memberId,
      r.name,
      r.monthly,
      r.received,
      r.pending,
      r.recovery,
      r.advance,
      r.totalRecv,
      r.totalPend,
      r.status,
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
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payment-records-${reportMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-gray-400 font-semibold">
            Home / Reports / {monthLabel(reportMonth)}
          </p>
          <h1 className="text-3xl font-semibold text-gray-800 leading-tight">
            Reports &amp; Insights.
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Filter and analyze member dues, recovery and expenses across any period. All figures in PKR.
          </p>
        </div>
        {tab === "summary" && (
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
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: "Received",
            value: formatCurrency(totals.received),
            hint:
              tab === "summary"
                ? `${monthLabel(reportMonth)} • ${totals.receiptCount} receipt${
                    totals.receiptCount === 1 ? "" : "s"
                  }`
                : `${totals.receiptCount} payment receipts`,
            icon: FiCreditCard,
            bg: "bg-gradient-to-br from-indigo-100 via-indigo-50 to-white",
            label: "text-indigo-700/80",
            iconBg: "bg-indigo-200/70 text-indigo-700",
          },
          {
            title: "Pending Dues",
            value: formatCurrency(totals.pending),
            hint:
              tab === "summary"
                ? `Outstanding till ${monthLabel(reportMonth)}`
                : "Outstanding from members",
            icon: FiClock,
            bg: "bg-gradient-to-br from-amber-100 via-amber-50 to-white",
            label: "text-amber-700/80",
            iconBg: "bg-amber-200/70 text-amber-700",
          },
          {
            title: "Expenses",
            value: formatCurrency(totals.exp),
            hint: `${totals.expenseCount} expense entr${
              totals.expenseCount === 1 ? "y" : "ies"
            }`,
            icon: FiTrendingDown,
            bg: "bg-gradient-to-br from-rose-100 via-rose-50 to-white",
            label: "text-rose-700/80",
            iconBg: "bg-rose-200/70 text-rose-700",
          },
          {
            title: "Net Balance",
            value: formatCurrency(totals.balance),
            hint: `${
              members.filter(
                (m) => (m.status || "").toLowerCase() === "active"
              ).length
            } active members`,
            icon: FiTrendingUp,
            bg: "bg-gradient-to-br from-emerald-100 via-emerald-50 to-white",
            label: "text-emerald-700/80",
            iconBg: "bg-emerald-200/70 text-emerald-700",
          },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.title}
              className={`relative rounded-2xl border border-white/60 shadow-card p-4 overflow-hidden ${c.bg}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[10px] uppercase tracking-[0.16em] font-bold ${c.label}`}
                  >
                    {c.title}
                  </p>
                  <p className="text-xl font-extrabold text-gray-900 mt-1.5 leading-tight truncate">
                    {c.value}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1.5 truncate">
                    {c.hint}
                  </p>
                </div>
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${c.iconBg}`}
                >
                  <Icon size={16} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="md:col-span-2">
            <label className="label">Browse Members</label>
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={qDraft}
                onChange={(e) => setQDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyFilters();
                }}
                className="input pl-10"
                placeholder={
                  tab === "summary"
                    ? "Search by name, phone or member ID..."
                    : "Search receipts, members, categories…"
                }
              />
            </div>
          </div>
          {tab === "summary" ? (
            <div className="md:col-span-3 flex items-end gap-2 flex-wrap">
              <div className="flex-1 min-w-[120px]">
                <label className="label">Joining Year</label>
                <select
                  value={joinYearDraft}
                  onChange={(e) => setJoinYearDraft(e.target.value)}
                  className="input"
                >
                  <option value="all">All years</option>
                  {joinYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[120px]">
                <label className="label">Month</label>
                <select
                  value={reportMonthDraft.split("-")[1] || ""}
                  onChange={(e) => {
                    const y = reportMonthDraft.split("-")[0] || String(new Date().getFullYear());
                    setReportMonthDraft(`${y}-${e.target.value}`);
                  }}
                  className="input"
                >
                  <option value="all">All months</option>
                  {MONTH_NAMES.map((name, idx) => {
                    const mm = String(idx + 1).padStart(2, "0");
                    return (
                      <option key={mm} value={mm}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="flex-1 min-w-[100px]">
                <label className="label">Year</label>
                <select
                  value={reportMonthDraft.split("-")[0] || ""}
                  onChange={(e) => {
                    const m = reportMonthDraft.split("-")[1] || String(new Date().getMonth() + 1).padStart(2, "0");
                    setReportMonthDraft(`${e.target.value}-${m}`);
                  }}
                  className="input"
                >
                  <option value="all">All years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[140px]">
                <label className="label">Status</label>
                <select
                  value={recordFilterDraft}
                  onChange={(e) => setRecordFilterDraft(e.target.value)}
                  className="input"
                >
                  <option value="all">All members</option>
                  <option value="received">Received</option>
                  <option value="pending">Pending</option>
                  <option value="recovery">Recovery</option>
                  <option value="cleared">Cleared</option>
                </select>
              </div>
              <button
                type="button"
                onClick={applyFilters}
                disabled={!filtersDirty}
                className="btn h-10 px-4 text-xs bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Apply filters"
              >
                <FiFilter /> Apply
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-outline h-10 px-4 text-xs"
                title="Reset filters"
              >
                Reset
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="label">From</label>
                <input
                  type="date"
                  value={rangeDraft.from}
                  onChange={(e) =>
                    setRangeDraft({ ...rangeDraft, from: e.target.value })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="label">To</label>
                <input
                  type="date"
                  value={rangeDraft.to}
                  onChange={(e) => setRangeDraft({ ...rangeDraft, to: e.target.value })}
                  className="input"
                />
              </div>
              <div className="md:col-span-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={applyFilters}
                  disabled={!filtersDirty}
                  className="btn h-10 px-4 text-xs bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Apply filters"
                >
                  <FiFilter /> Apply
                </button>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-outline h-10 px-4 text-xs"
                  title="Reset filters"
                >
                  Reset
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {[
          { id: "summary", label: "Payment Records" },
          { id: "payments", label: "Payments" },
          { id: "expenses", label: "Expenses" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              tab === t.id
                ? "bg-brand-600 text-white shadow"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "summary" && (
        <>
        <div
          ref={cardRef}
          className="rounded-lg border border-gray-100 bg-white shadow-card overflow-hidden"
        >
          <div className="px-5 py-3 bg-gradient-to-r from-[#111827] via-[#17223b] to-[#111827] text-white font-medium tracking-wide text-sm flex items-center justify-between">
            <p className="text-base font-semibold">
              Payment Records —{" "}
              <span className="text-amber-300 italic font-semibold">
                {monthLabel(reportMonth)}
              </span>
            </p>
            <div className="hidden md:flex items-center gap-5 text-[12px] text-slate-200">
              <span>
                Members <b className="text-white">{filteredSummary.length}</b>
              </span>
              <span>
                Collected <b className="text-amber-300">{formatCurrency(summaryTotals.received)}</b>
              </span>
              <span>
                Outstanding <b className="text-rose-300">{formatCurrency(summaryTotals.pending)}</b>
              </span>
            </div>
          </div>
          <div className="px-5 py-2.5 bg-[#f6f3ed] border-b border-[#e9e2d7] flex items-center justify-between text-xs text-slate-600">
            <div className="inline-flex items-center gap-2">
              <FiCalendar size={13} />
              <span className="font-semibold">{monthLabel(reportMonth)}</span>
              <span className="text-slate-700">Last updated {new Date().toLocaleString()}</span>
            </div>
            <div>Showing {filteredSummary.length} of {summary.length} members</div>
          </div>
          <div ref={scrollRef} className="overflow-auto max-h-[640px]">
            <table className="min-w-full text-sm border-collapse">
              <thead className="sticky top-0 z-10 bg-[#f6f3ed] text-black">
                <tr>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Sr</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Member</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Monthly</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Received</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Pending</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Recovery</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Advance</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Total Recv Till Date</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] border-r border-[#e9e2d7] whitespace-nowrap">Total Pend Till Date</th>
                  <th className="px-3 py-3 text-center font-semibold text-[13px] whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-gray-400">
                      Loading…
                    </td>
                  </tr>
                ) : filteredSummary.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-gray-400">
                      No members found
                    </td>
                  </tr>
                ) : (
                  filteredSummary.map((r, i) => (
                    <tr
                      key={r.memberId || i}
                      onClick={() => setMemberDetail(r)}
                      title="Click to view, edit or delete this member's payments"
                      className={`border-t border-slate-100 cursor-pointer ${
                        i % 2 === 1 ? "bg-slate-50" : ""
                      } hover:bg-amber-50/40 transition-colors`}
                    >
                      <td className="px-3 py-2.5 text-center text-slate-500 font-semibold border-r border-slate-100">
                        {r.sr}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-900 border-r border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold">
                            {initials(r.name)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 leading-tight">{r.name}</p>
                            <p className="text-[11px] font-normal text-slate-500">
                              Member • {memberSinceLabel(r.joiningDate)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700 border-r border-slate-100">
                        {r.monthly.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-900 font-semibold border-r border-slate-100">
                        {r.received.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-2.5 text-right border-r border-slate-100">
                        <span className={r.pending > 0 ? "text-rose-700 font-bold" : "text-slate-400"}>
                          {r.pending.toLocaleString("en-PK")}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right border-r border-slate-100">
                        <span className={r.recovery > 0 ? "text-emerald-700 font-bold" : "text-slate-400"}>
                          {r.recovery.toLocaleString("en-PK")}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right border-r border-slate-100">
                        <span className={r.advance > 0 ? "text-indigo-700 font-bold" : "text-slate-400"}>
                          {r.advance.toLocaleString("en-PK")}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-900 border-r border-slate-100">
                        {r.totalRecv.toLocaleString("en-PK")}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold border-r border-slate-100">
                        <span className={r.totalPend > 0 ? "text-rose-700" : "text-slate-400"}>
                          {r.totalPend.toLocaleString("en-PK")}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                              r.status === "Paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : r.status === "Pending"
                                ? "bg-rose-100 text-rose-800"
                                : r.status === "Recovery"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-indigo-100 text-indigo-800"
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                            {r.status}
                          </span>
                          <FiChevronRight className="text-slate-400" size={14} />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {summary.length > 0 && (
                <tfoot className="sticky bottom-0 bg-gradient-to-r from-[#3f4650] via-[#0f172a] to-[#0f172a] text-white border-t-2 border-[#0b1220]">
                  <tr className="font-bold">
                    <td className="px-3 py-3 text-center uppercase tracking-widest text-xs" colSpan={2}>
                      TOTAL
                    </td>
                    <td className="px-3 py-3 text-right text-sm">
                      {summaryTotals.monthly.toLocaleString("en-PK")}
                    </td>
                    <td className="px-3 py-3 text-right text-sm">
                      {summaryTotals.received.toLocaleString("en-PK")}
                    </td>
                    <td className="px-3 py-3 text-right text-sm">
                      {summaryTotals.pending.toLocaleString("en-PK")}
                    </td>
                    <td className="px-3 py-3 text-right text-sm">
                      {summaryTotals.recovery.toLocaleString("en-PK")}
                    </td>
                    <td className="px-3 py-3 text-right text-sm">
                      {summaryTotals.advance.toLocaleString("en-PK")}
                    </td>
                    <td className="px-3 py-3 text-right text-sm">
                      {summaryTotals.totalRecv.toLocaleString("en-PK")}
                    </td>
                    <td className="px-3 py-3 text-right text-sm">
                      {summaryTotals.totalPend.toLocaleString("en-PK")}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
        <div className="px-2 pt-2 text-[11px] text-gray-500 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Received</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />Pending</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Recovery</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500" />Advance</span>
          </div>
          <span>Generated for committee review • figures in PKR</span>
        </div>
        </>
      )}

      {tab === "payments" && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Date</th>
                <th>Month</th>
                <th>Member</th>
                <th className="text-right">Per Month</th>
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
                  <td colSpan={10} className="py-10 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-gray-400">
                    No records
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="font-semibold">{p.receiptNo}</td>
                    <td>{formatDate(p.date)}</td>
                    <td>{p.month}</td>
                    <td>
                      {p.memberName}{" "}
                      <span className="text-gray-400">({p.memberId})</span>
                    </td>
                    <td className="text-right font-medium text-gray-700">
                      {formatCurrency(
                        num(p.dueAmount) || memberMonthlyById[String(p.memberId)]
                      )}
                    </td>
                    <td>{p.paymentMethod}</td>
                    <td>
                      <span
                        className={`badge ${
                          p.status === "Paid"
                            ? "bg-brand-50 text-brand-700"
                            : p.status === "Partial"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="text-right font-semibold text-brand-700">
                      {formatCurrency(p.receivedAmount)}
                    </td>
                    <td className="text-right text-amber-600">
                      {formatCurrency(p.pendingAmount)}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/payments/edit?receiptNo=${encodeURIComponent(
                            p.receiptNo || ""
                          )}`}
                          className="btn-outline text-xs px-2.5 py-1.5 inline-flex items-center gap-1.5"
                        >
                          <FiEdit2 size={14} /> Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeletePaymentTarget(p)}
                          disabled={deletingReceiptNo === p.receiptNo}
                          className="text-xs px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-60 inline-flex items-center gap-1.5"
                        >
                          <FiTrash2 size={14} />
                          {deletingReceiptNo === p.receiptNo ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "expenses" && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th>Paid To</th>
                <th>Method</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-400">
                    No records
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((x, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td>{formatDate(x.date)}</td>
                    <td>{x.category}</td>
                    <td>{x.description}</td>
                    <td>{x.paidTo}</td>
                    <td>{x.paymentMethod}</td>
                    <td className="text-right font-semibold text-rose-600">
                      {formatCurrency(x.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {memberDetail && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMemberDetail(null)}
            aria-label="Close"
          />
          <div className="relative w-full sm:max-w-2xl bg-white dark:bg-[#131c2e] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-100 dark:border-[#1f2a44] max-h-[88vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100 dark:border-[#1f2a44]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-sm font-bold shrink-0">
                  {initials(memberDetail.name)}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 dark:text-gray-100 truncate">
                    {memberDetail.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {memberDetail.memberId} • Monthly{" "}
                    {formatCurrency(memberDetail.monthly)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMemberDetail(null)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 shrink-0"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-gray-100 dark:bg-[#1f2a44] border-b border-gray-100 dark:border-[#1f2a44]">
              {[
                { label: "Received", value: memberDetail.received, cls: "text-emerald-700" },
                { label: "Pending", value: memberDetail.pending, cls: "text-rose-700" },
                { label: "Total Recv", value: memberDetail.totalRecv, cls: "text-slate-800 dark:text-slate-200" },
                { label: "Total Pend", value: memberDetail.totalPend, cls: "text-rose-700" },
              ].map((s) => (
                <div key={s.label} className="bg-white dark:bg-[#131c2e] px-3 py-2.5 text-center">
                  <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">
                    {s.label}
                  </p>
                  <p className={`text-sm font-bold ${s.cls}`}>
                    {formatCurrency(s.value)}
                  </p>
                </div>
              ))}
            </div>

            {/* Action shortcuts */}
            <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 dark:border-[#1f2a44] flex-wrap">
              <Link
                to={`/payments/add?memberId=${encodeURIComponent(memberDetail.memberId || "")}`}
                className="btn-primary text-xs !px-3 !py-2"
              >
                <FiPlus size={14} /> Add Payment
              </Link>
              {memberDetail.memberId && (
                <Link
                  to={`/members/edit/${encodeURIComponent(memberDetail.memberId)}`}
                  className="btn-outline text-xs !px-3 !py-2"
                >
                  <FiEdit2 size={14} /> Edit Member
                </Link>
              )}
            </div>

            {/* Payments list */}
            <div className="overflow-y-auto p-4 space-y-2">
              <p className="text-xs font-semibold text-gray-500 px-1">
                Payment entries ({memberPayments.length})
              </p>
              {memberPayments.length === 0 ? (
                <div className="text-center text-gray-400 py-8 text-sm">
                  No payment entries for this member yet.
                </div>
              ) : (
                memberPayments.map((p, i) => (
                  <div
                    key={p.receiptNo || i}
                    className="rounded-xl border border-gray-100 dark:border-[#1f2a44] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                          {p.receiptNo || "—"}
                        </span>
                        <span
                          className={`badge ${
                            p.status === "Paid"
                              ? "bg-brand-50 text-brand-700"
                              : p.status === "Partial"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatDate(p.date)} • {p.month} • Recv{" "}
                        <b className="text-emerald-700">{formatCurrency(p.receivedAmount)}</b>
                        {num(p.pendingAmount) > 0 && (
                          <>
                            {" "}• Pend{" "}
                            <b className="text-rose-700">{formatCurrency(p.pendingAmount)}</b>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        to={`/payments/edit?receiptNo=${encodeURIComponent(p.receiptNo || "")}`}
                        className="btn-outline text-xs !px-2.5 !py-1.5"
                        title="Edit payment"
                      >
                        <FiEdit2 size={14} /> Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeletePaymentTarget(p)}
                        disabled={deletingReceiptNo === p.receiptNo}
                        className="text-xs px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-60 inline-flex items-center gap-1.5"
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
