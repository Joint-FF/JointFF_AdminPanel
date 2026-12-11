import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  FiDownload,
  FiPrinter,
  FiArrowLeft,
  FiFileText,
  FiShare2,
} from "react-icons/fi";
import { formatCurrency, formatDate } from "../utils/format";
import api from "../api/api";
import { MONTH_NAMES, accountAtPayment, paymentMonthKey } from "../utils/ledger";

export default function Receipt() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const ref = useRef(null);
  const p = state?.payment;
  const mobile = state?.mobile || "";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [m, pm] = await Promise.all([api.getMembers(), api.getPayments()]);
      // Totals need both lists; with only one they would be wrong.
      if (m?.success && pm?.success)
        setData({ members: m.data || [], payments: pm.data || [] });
      setLoading(false);
    })();
  }, []);

  // The member's totals up to this receipt's month, as in the Sheet's monthly tab.
  const account = useMemo(() => {
    if (!p || !data) return null;
    const member = data.members.find(
      (m) => String(m.memberId) === String(p.memberId)
    );
    return member ? accountAtPayment(member, data.payments, p) : null;
  }, [data, p]);

  if (!p) {
    return (
      <div className="card text-center">
        <p className="text-gray-500">No receipt data available.</p>
        <Link to="/payments/add" className="btn-primary mt-3">
          Record a Payment
        </Link>
      </div>
    );
  }

  // The month with its year, as in "December 2026".
  const [year, month] = paymentMonthKey(p).split("-");
  const monthName = year ? `${MONTH_NAMES[month - 1]} ${year}` : p.month;
  // The month can be paid while older dues are still owed.
  const overallStatus = account?.pending > 0 ? "Pending" : "Clear";

  const renderCanvas = async () => {
    // html2canvas measures fonts with an <img> on the live page. Tailwind's
    // `img { display: block }` breaks that and the text is drawn too low.
    const imgFix = document.createElement("style");
    imgFix.textContent = "img { display: inline !important; }";
    document.head.appendChild(imgFix);
    try {
      return await html2canvas(ref.current, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        windowWidth: 480,
        onclone: (doc, copy) => {
          // Animations restart in the copy and would leave it half faded.
          const style = doc.createElement("style");
          style.textContent =
            "*, *::before, *::after { animation: none !important; transition: none !important; }";
          doc.head.appendChild(style);
          // Same light, fixed-width picture on every screen.
          doc.documentElement.classList.remove("dark");
          copy.style.width = "448px";
          copy.style.maxWidth = "none";
          copy.style.flexShrink = "0";
        },
      });
    } finally {
      imgFix.remove();
    }
  };

  const downloadImage = async () => {
    const canvas = await renderCanvas();
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${p.receiptNo}.png`;
    link.click();
  };

  const downloadPDF = async () => {
    const canvas = await renderCanvas();
    const img = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    // As large as fits on one page, with a margin.
    const margin = 15;
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const scale = Math.min(
      (pageW - margin * 2) / canvas.width,
      (pageH - margin * 2) / canvas.height
    );
    const w = canvas.width * scale;
    pdf.addImage(img, "PNG", (pageW - w) / 2, margin, w, canvas.height * scale);
    pdf.save(`${p.receiptNo}.pdf`);
  };

  const printReceipt = () => window.print();

  const receiptText = () =>
    encodeURIComponent(
      [
        `*Family Welfare Fund*`,
        `Receipt: ${p.receiptNo}`,
        `Date: ${formatDate(p.date)}`,
        `Member: ${p.memberName} (${p.memberId})`,
        `Method: ${p.paymentMethod}`,
        ``,
        `*${monthName}*`,
        `Received: ${formatCurrency(p.receivedAmount)}`,
        `Pending: ${formatCurrency(p.pendingAmount)}`,
        `Status: ${p.status}`,
        ...(account
          ? [
              ``,
              `*Total till ${monthName}*`,
              `Total received: ${formatCurrency(account.received)}`,
              `Total pending: ${formatCurrency(account.pending)}`,
              `Overall status: ${overallStatus}`,
            ]
          : []),
      ].join("\n")
    );

  // wa.me needs digits only, with the country code. The Sheet stores numbers
  // without the leading zero: 3001112233, 0300... and +92 300... all become 92300...
  const waNumber = (raw) => {
    let d = String(raw || "").replace(/\D/g, "");
    if (d.startsWith("00")) d = d.slice(2);
    if (d.startsWith("0")) d = "92" + d.slice(1);
    if (d.length === 10 && d.startsWith("3")) d = "92" + d;
    return d;
  };

  const shareWhatsApp = () =>
    window.open(`https://wa.me/?text=${receiptText()}`, "_blank");

  const shareWhatsAppToMember = () =>
    window.open(`https://wa.me/${waNumber(mobile)}?text=${receiptText()}`, "_blank");

  const statusBadge = (status) => (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        status === "Paid" || status === "Clear"
          ? "bg-brand-100 text-brand-800"
          : status === "Partial"
          ? "bg-amber-100 text-amber-800"
          : "bg-rose-100 text-rose-800"
      }`}
    >
      {status}
    </span>
  );

  const Row = ({ label, value, accent }) => (
    <div className="flex items-center justify-between py-2.5 border-b border-dashed border-gray-200 last:border-0">
      <span className="text-gray-500 text-sm">{label}</span>
      <span
        className={`text-sm font-semibold ${
          accent ? "text-brand-700" : "text-gray-800"
        }`}
      >
        {value}
      </span>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3 no-print">
        <button
          onClick={() => navigate(-1)}
          className="text-sm text-gray-500 hover:text-gray-800 inline-flex items-center gap-1.5"
        >
          <FiArrowLeft /> Back
        </button>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={downloadImage} disabled={loading} className="btn-outline text-sm">
            <FiDownload /> Image
          </button>
          <button onClick={downloadPDF} disabled={loading} className="btn-secondary text-sm">
            <FiFileText /> PDF
          </button>
          <button onClick={printReceipt} disabled={loading} className="btn-outline text-sm">
            <FiPrinter /> Print
          </button>
          <button
            onClick={shareWhatsAppToMember}
            disabled={loading || !waNumber(mobile)}
            title={waNumber(mobile) ? "Send receipt to the member on WhatsApp" : "Member has no mobile number"}
            className="btn-primary text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiShare2 /> Send to member
          </button>
          <button onClick={shareWhatsApp} disabled={loading} className="btn-outline text-sm">
            <FiShare2 /> WhatsApp
          </button>
        </div>
      </div>

      <div className="flex justify-center">
        <div
          ref={ref}
          className="w-full max-w-md bg-white rounded-2xl shadow-soft overflow-hidden border border-gray-100"
        >
          <div className="bg-gradient-to-br from-brand-600 to-ocean-600 text-white p-6 text-center">
            <p className="text-xs uppercase tracking-widest opacity-90">
              Official Receipt
            </p>
            <h2 className="text-2xl font-extrabold mt-1">
              Family Welfare Fund
            </h2>
            <p className="text-sm opacity-90 mt-1">
              Receipt of Monthly Contribution
            </p>
          </div>

          <div className="px-6 py-5">
            <div className="flex justify-between items-center mb-3">
              <div>
                <p className="text-xs text-gray-500">Receipt No.</p>
                <p className="text-base font-bold text-gray-800">
                  {p.receiptNo}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Date</p>
                <p className="text-base font-bold text-gray-800">
                  {formatDate(p.date)}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <Row label="Member ID" value={p.memberId} />
              <Row label="Member Name" value={p.memberName} />
              <Row label="Payment Method" value={p.paymentMethod} />
              <Row label="Received By" value={p.receivedBy || "—"} />
            </div>

            <div className="mt-4 rounded-xl border border-gray-200 px-4 pt-3 pb-1">
              <p className="text-sm font-bold text-gray-800">{monthName}</p>
              <Row
                label="Received"
                value={formatCurrency(p.receivedAmount)}
                accent
              />
              <Row label="Pending" value={formatCurrency(p.pendingAmount)} />
              <Row label="This month status" value={statusBadge(p.status)} />
            </div>

            {account && (
              <div className="mt-3 rounded-xl bg-gray-50 border border-gray-200 px-4 pt-3 pb-1">
                <p className="text-sm font-bold text-gray-800">
                  Total till {monthName}
                </p>
                <Row
                  label="Total received"
                  value={formatCurrency(account.received)}
                  accent
                />
                <Row
                  label="Total pending"
                  value={formatCurrency(account.pending)}
                />
                <Row label="Overall status" value={statusBadge(overallStatus)} />
              </div>
            )}

            <p className="mt-5 text-center text-xs text-gray-400">
              Thank you for your contribution
            </p>
          </div>

          <div className="bg-gray-50 px-6 py-3 text-center">
            <p className="text-[11px] text-gray-500">
              This is a system generated receipt.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
