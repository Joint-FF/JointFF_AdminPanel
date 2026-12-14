import React from "react";
import { formatCurrency } from "../utils/format";

// The card that is saved and shared as the report image. It is a separate layout from
// the on-screen table: every column of the report, a fixed width and large text, so it
// stays readable when shared (it is captured at 3x, about 3500 px wide). All styles are
// inline so the capture does not depend on the page's CSS.

export const EXPORT_CARD_WIDTH = 1180;

// Column widths add up to EXPORT_CARD_WIDTH.
export const REPORT_COLUMNS = [
  { key: "sr", label: "#", width: 44, align: "center" },
  { key: "member", label: "Member", width: 292, align: "left" },
  { key: "monthly", label: "Monthly", width: 92, align: "right" },
  { key: "received", label: "Received", width: 100, align: "right" },
  { key: "pending", label: "Pending", width: 96, align: "right" },
  { key: "recovery", label: "Recovery", width: 98, align: "right" },
  { key: "advance", label: "Advance", width: 96, align: "right" },
  { key: "totalRecv", label: "Total received", width: 128, align: "right" },
  { key: "totalPend", label: "Total pending", width: 126, align: "right" },
  { key: "status", label: "Status", width: 108, align: "center" },
];

const font = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
export const num = (v) => Number(v || 0).toLocaleString("en-PK");

export const STATUS_COLORS = {
  Paid: { fg: "#047857", bg: "#d1fae5" },
  Pending: { fg: "#be123c", bg: "#ffe4e6" },
  Recovery: { fg: "#b45309", bg: "#fef3c7" },
  Advance: { fg: "#4338ca", bg: "#e0e7ff" },
};

// How a number cell is coloured: owed amounts red, extra money amber/indigo, zero grey.
export const amountColor = (key, v) => {
  if (!Number(v)) return "#94a3b8";
  if (key === "pending" || key === "totalPend") return "#be123c";
  if (key === "recovery") return "#b45309";
  if (key === "advance") return "#4338ca";
  if (key === "received" || key === "totalRecv") return "#047857";
  return "#0f172a";
};

export default function ReportExportCard({ rows, totals, monthLabel, generatedAt, scope }) {
  const head = {
    padding: "12px 10px",
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: "#334155",
    background: "#e2e8f0",
    whiteSpace: "nowrap",
  };
  const cell = {
    padding: "12px 10px",
    verticalAlign: "middle",
    fontSize: 17,
    color: "#0f172a",
    whiteSpace: "nowrap",
  };

  return (
    <div style={{ width: EXPORT_CARD_WIDTH, background: "#ffffff", fontFamily: font, color: "#0f172a", boxSizing: "border-box" }}>
      {/* Title band */}
      <div style={{ background: "linear-gradient(90deg, #064e3b, #047857)", color: "#ffffff", padding: "24px 28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ fontSize: 14, letterSpacing: "0.16em", textTransform: "uppercase", color: "#a7f3d0", fontWeight: 700 }}>
              Joint Family Fund · Payment records
            </div>
            <div style={{ fontSize: 32, fontWeight: 800, marginTop: 4 }}>{monthLabel}</div>
          </div>
          <div style={{ fontSize: 14, color: "#d1fae5", textAlign: "right" }}>
            <div>{scope}</div>
            <div>{generatedAt}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 36, marginTop: 18 }}>
          <Stat label="Members" value={String(rows.length)} color="#ffffff" />
          <Stat label="Due this month" value={formatCurrency(totals.monthly)} color="#ffffff" />
          <Stat label="Received this month" value={formatCurrency(totals.received)} color="#fde68a" />
          <Stat label="Total received" value={formatCurrency(totals.totalRecv)} color="#bbf7d0" />
          <Stat label="Total pending" value={formatCurrency(totals.totalPend)} color="#fecdd3" />
        </div>
      </div>

      {/* Table */}
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <colgroup>
          {REPORT_COLUMNS.map((c) => (
            <col key={c.key} style={{ width: c.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {REPORT_COLUMNS.map((c) => (
              <th key={c.key} style={{ ...head, textAlign: c.align }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.memberId || i} style={{ background: i % 2 ? "#f8fafc" : "#ffffff", borderBottom: "1px solid #e2e8f0" }}>
              <td style={{ ...cell, textAlign: "center", color: "#64748b", fontWeight: 600, fontSize: 15 }}>{i + 1}</td>
              <td style={{ ...cell, textAlign: "left" }}>
                <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.25, overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
                <div style={{ fontSize: 13, color: "#64748b", lineHeight: 1.3 }}>{r.memberId}</div>
              </td>
              {REPORT_COLUMNS.slice(2, -1).map((c) => (
                <td
                  key={c.key}
                  style={{
                    ...cell,
                    textAlign: "right",
                    fontWeight: c.key === "monthly" ? 500 : 700,
                    color: c.key === "monthly" ? "#0f172a" : amountColor(c.key, r[c.key]),
                  }}
                >
                  {num(r[c.key])}
                </td>
              ))}
              <td style={{ ...cell, textAlign: "center" }}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "4px 12px",
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                    color: (STATUS_COLORS[r.status] || STATUS_COLORS.Advance).fg,
                    background: (STATUS_COLORS[r.status] || STATUS_COLORS.Advance).bg,
                  }}
                >
                  {r.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ background: "#064e3b", color: "#ffffff" }}>
            <td colSpan={2} style={{ padding: "15px 10px", fontSize: 15, fontWeight: 800, letterSpacing: "0.14em", textAlign: "center" }}>
              TOTAL
            </td>
            {REPORT_COLUMNS.slice(2, -1).map((c) => (
              <td key={c.key} style={{ padding: "15px 10px", fontSize: 17, fontWeight: 800, textAlign: "right", whiteSpace: "nowrap" }}>
                {num(totals[c.key])}
              </td>
            ))}
            <td />
          </tr>
        </tfoot>
      </table>

      {/* Footer */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          padding: "12px 28px",
          fontSize: 13,
          color: "#64748b",
          borderTop: "1px solid #e2e8f0",
        }}
      >
        <span>Figures in PKR · Pending = for this period · Total = till {monthLabel}</span>
        <span>Generated for committee review</span>
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div>
      <div style={{ fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: "#a7f3d0", fontWeight: 700 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, color, marginTop: 2 }}>{value}</div>
    </div>
  );
}
