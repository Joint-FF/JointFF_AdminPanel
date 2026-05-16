import React, { useRef } from "react";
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

export default function Receipt() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const ref = useRef(null);
  const p = state?.payment;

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

  const renderCanvas = async () =>
    html2canvas(ref.current, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true,
    });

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
    const w = pdf.internal.pageSize.getWidth();
    const h = (canvas.height * w) / canvas.width;
    pdf.addImage(img, "PNG", 0, 10, w, h);
    pdf.save(`${p.receiptNo}.pdf`);
  };

  const printReceipt = () => window.print();

  const shareWhatsApp = () => {
    const lines = [
      `*Family Welfare Fund*`,
      `Receipt: ${p.receiptNo}`,
      `Date: ${formatDate(p.date)}`,
      `Month: ${p.month}`,
      `Member: ${p.memberName} (${p.memberId})`,
      `Due: ${formatCurrency(p.dueAmount)}`,
      `Received: ${formatCurrency(p.receivedAmount)}`,
      `Pending: ${formatCurrency(p.pendingAmount)}`,
      `Method: ${p.paymentMethod}`,
      `Status: ${p.status}`,
    ];
    const text = encodeURIComponent(lines.join("\n"));
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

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
          <button onClick={downloadImage} className="btn-outline text-sm">
            <FiDownload /> Image
          </button>
          <button onClick={downloadPDF} className="btn-secondary text-sm">
            <FiFileText /> PDF
          </button>
          <button onClick={printReceipt} className="btn-outline text-sm">
            <FiPrinter /> Print
          </button>
          <button onClick={shareWhatsApp} className="btn-primary text-sm">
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
              <Row label="Month" value={p.month} />
              <Row label="Member ID" value={p.memberId} />
              <Row label="Member Name" value={p.memberName} />
              <Row label="Due Amount" value={formatCurrency(p.dueAmount)} />
              <Row
                label="Received Amount"
                value={formatCurrency(p.receivedAmount)}
                accent
              />
              <Row
                label="Pending Amount"
                value={formatCurrency(p.pendingAmount)}
              />
              <Row label="Payment Method" value={p.paymentMethod} />
              <Row label="Received By" value={p.receivedBy || "—"} />
              <Row label="Status" value={p.status} />
            </div>

            <div className="mt-5 flex items-center justify-between">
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
              <p className="text-xs text-gray-400">
                Thank you for your contribution
              </p>
            </div>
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
