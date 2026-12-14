import { jsPDF } from "jspdf";
import { REPORT_COLUMNS, STATUS_COLORS, amountColor, num } from "../components/ReportExportCard";

// The report as a real PDF table: text, not a picture, so it stays sharp at any zoom
// and can be searched and copied. Landscape A4; rows never split across pages, the
// column headings repeat on every page, and the totals close the last page.

const PAGE_MARGIN = 28;
const HEAD_H = 22;
const ROW_H = 21;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export function buildReportPdf({ rows, totals, monthLabel, generatedAt, scope }) {
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4", compress: true });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const tableW = pageW - PAGE_MARGIN * 2;
  const total = REPORT_COLUMNS.reduce((a, c) => a + c.width, 0);
  const cols = [];
  let x = PAGE_MARGIN;
  REPORT_COLUMNS.forEach((c) => {
    const w = (c.width / total) * tableW;
    cols.push({ ...c, x, w });
    x += w;
  });

  const setColor = (c) => pdf.setTextColor(...hex(c));
  const text = (s, col, y, opts = {}) => {
    const pad = 6;
    const tx = col.align === "right" ? col.x + col.w - pad : col.align === "center" ? col.x + col.w / 2 : col.x + pad;
    pdf.text(String(s), tx, y, { align: col.align === "left" ? "left" : col.align, baseline: "middle", ...opts });
  };

  // Title band on the first page; a slim one on the others.
  const band = (first) => {
    const h = first ? 84 : 40;
    pdf.setFillColor(...hex("#064e3b"));
    pdf.rect(0, 0, pageW, h, "F");
    pdf.setFont("helvetica", "bold");
    setColor("#a7f3d0");
    pdf.setFontSize(9);
    pdf.text("JOINT FAMILY FUND  ·  PAYMENT RECORDS", PAGE_MARGIN, first ? 22 : 16);
    setColor("#ffffff");
    pdf.setFontSize(first ? 20 : 12);
    pdf.text(monthLabel, PAGE_MARGIN, first ? 44 : 30);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    setColor("#d1fae5");
    pdf.text(`${scope}  ·  ${generatedAt}`, pageW - PAGE_MARGIN, first ? 22 : 16, { align: "right" });
    if (first) {
      const stats = [
        ["MEMBERS", String(rows.length), "#ffffff"],
        ["DUE THIS MONTH", `Rs ${num(totals.monthly)}`, "#ffffff"],
        ["RECEIVED THIS MONTH", `Rs ${num(totals.received)}`, "#fde68a"],
        ["TOTAL RECEIVED", `Rs ${num(totals.totalRecv)}`, "#bbf7d0"],
        ["TOTAL PENDING", `Rs ${num(totals.totalPend)}`, "#fecdd3"],
      ];
      let sx = PAGE_MARGIN;
      stats.forEach(([label, value, color]) => {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.5);
        setColor("#a7f3d0");
        pdf.text(label, sx, 60);
        pdf.setFontSize(13);
        setColor(color);
        pdf.text(value, sx, 75);
        sx += Math.max(pdf.getTextWidth(value), 70) + 34;
      });
    }
    return h + 14;
  };

  const header = (y) => {
    pdf.setFillColor(...hex("#e2e8f0"));
    pdf.rect(PAGE_MARGIN, y, tableW, HEAD_H, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    setColor("#334155");
    cols.forEach((c) => text(c.label.toUpperCase(), c, y + HEAD_H / 2));
    return y + HEAD_H;
  };

  let y = header(band(true));
  rows.forEach((r, i) => {
    if (y + ROW_H > pageH - PAGE_MARGIN - 14) {
      pdf.addPage();
      y = header(band(false));
    }
    if (i % 2) {
      pdf.setFillColor(...hex("#f8fafc"));
      pdf.rect(PAGE_MARGIN, y, tableW, ROW_H, "F");
    }
    pdf.setDrawColor(...hex("#e2e8f0"));
    pdf.line(PAGE_MARGIN, y + ROW_H, PAGE_MARGIN + tableW, y + ROW_H);
    const mid = y + ROW_H / 2;
    cols.forEach((c) => {
      if (c.key === "sr") {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        setColor("#64748b");
        text(i + 1, c, mid);
      } else if (c.key === "member") {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9.5);
        setColor("#0f172a");
        const name = pdf.splitTextToSize(String(r.name || ""), c.w - 12)[0] || "";
        text(name, c, mid - 4);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7.5);
        setColor("#64748b");
        text(r.memberId || "", c, mid + 5.5);
      } else if (c.key === "status") {
        const sc = STATUS_COLORS[r.status] || STATUS_COLORS.Advance;
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);
        const w = pdf.getTextWidth(r.status) + 14;
        pdf.setFillColor(...hex(sc.bg));
        pdf.roundedRect(c.x + (c.w - w) / 2, mid - 6.5, w, 13, 6.5, 6.5, "F");
        setColor(sc.fg);
        text(r.status, c, mid);
      } else {
        pdf.setFont("helvetica", c.key === "monthly" ? "normal" : "bold");
        pdf.setFontSize(9.5);
        setColor(c.key === "monthly" ? "#0f172a" : amountColor(c.key, r[c.key]));
        text(num(r[c.key]), c, mid);
      }
    });
    y += ROW_H;
  });

  // Totals row
  if (y + ROW_H > pageH - PAGE_MARGIN - 14) {
    pdf.addPage();
    y = header(band(false));
  }
  pdf.setFillColor(...hex("#064e3b"));
  pdf.rect(PAGE_MARGIN, y, tableW, ROW_H, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  setColor("#ffffff");
  pdf.text("TOTAL", cols[0].x + (cols[0].w + cols[1].w) / 2, y + ROW_H / 2, { align: "center", baseline: "middle" });
  cols.slice(2, -1).forEach((c) => text(num(totals[c.key]), c, y + ROW_H / 2));

  // Footer on every page
  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    setColor("#64748b");
    pdf.text(`Figures in PKR  ·  Pending = for this period  ·  Total = till ${monthLabel}`, PAGE_MARGIN, pageH - 14);
    pdf.text(`Page ${p} of ${pages}`, pageW - PAGE_MARGIN, pageH - 14, { align: "right" });
  }
  return pdf;
}
