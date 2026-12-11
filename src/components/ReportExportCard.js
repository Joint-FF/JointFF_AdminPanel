import React from "react";
import { formatCurrency } from "../utils/format";

// The card that is saved and shared as an image. It is a separate layout from the
// on-screen table: fewer columns, larger text, and a fixed width, so it reads well on
// a phone after it is shared or scaled down. All styles are inline so the capture does
// not depend on the page's CSS.

export const EXPORT_CARD_WIDTH = 760;

const COLS = {
  sr: 30,
  member: 262,
  monthly: 82,
  received: 84,
  pending: 84,
  totalPend: 110,
  status: 68,
};

const font = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const num = (v) => Number(v || 0).toLocaleString("en-PK");

const STATUS_COLOR = {
  Paid: "#047857",
  Pending: "#be123c",
  Recovery: "#b45309",
  Advance: "#4338ca",
};

function initials(name) {
  return String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0].toUpperCase())
    .join("") || "?";
}

export default function ReportExportCard({ rows, totals, monthLabel, generatedAt }) {
  const cell = {
    padding: "11px 8px",
    verticalAlign: "middle",
    fontSize: 16,
    color: "#0f172a",
    whiteSpace: "nowrap",
  };
  const head = {
    padding: "10px 8px",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#475569",
    background: "#f1f5f9",
    whiteSpace: "nowrap",
  };

  return (
    <div
      style={{
        width: EXPORT_CARD_WIDTH,
        background: "#ffffff",
        fontFamily: font,
        color: "#0f172a",
        boxSizing: "border-box",
      }}
    >
      {/* Title band */}
      <div
        style={{
          background: "linear-gradient(90deg, #0f172a, #1e293b)",
          color: "#ffffff",
          padding: "22px 24px",
        }}
      >
        <div style={{ fontSize: 13, letterSpacing: "0.16em", textTransform: "uppercase", color: "#94a3b8", fontWeight: 600 }}>
          Payment records
        </div>
        <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{monthLabel}</div>
        <div style={{ display: "flex", gap: 28, marginTop: 16 }}>
          <Stat label="Members" value={String(rows.length)} color="#ffffff" />
          <Stat label="Collected" value={formatCurrency(totals.received)} color="#fcd34d" />
          <Stat label="Outstanding" value={formatCurrency(totals.totalPend)} color="#fda4af" />
        </div>
      </div>

      {/* Table */}
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <colgroup>
          <col style={{ width: COLS.sr }} />
          <col style={{ width: COLS.member }} />
          <col style={{ width: COLS.monthly }} />
          <col style={{ width: COLS.received }} />
          <col style={{ width: COLS.pending }} />
          <col style={{ width: COLS.totalPend }} />
          <col style={{ width: COLS.status }} />
        </colgroup>
        <thead>
          <tr>
            <th style={{ ...head, textAlign: "center" }}>#</th>
            <th style={{ ...head, textAlign: "left" }}>Member</th>
            <th style={{ ...head, textAlign: "right" }}>Monthly</th>
            <th style={{ ...head, textAlign: "right" }}>Received</th>
            <th style={{ ...head, textAlign: "right" }}>Pending</th>
            <th style={{ ...head, textAlign: "right" }}>Total due</th>
            <th style={{ ...head, textAlign: "center" }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.memberId || i} style={{ background: i % 2 ? "#f8fafc" : "#ffffff", borderBottom: "1px solid #e2e8f0" }}>
              <td style={{ ...cell, textAlign: "center", color: "#64748b", fontWeight: 600, fontSize: 14 }}>{r.sr}</td>
              <td style={{ ...cell, textAlign: "left" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      background: "#e2e8f0",
                      color: "#334155",
                      fontSize: 13,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {initials(r.name)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.25 }}>{r.name}</div>
                    <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.3 }}>{r.memberId}</div>
                  </div>
                </div>
              </td>
              <td style={{ ...cell, textAlign: "right" }}>{num(r.monthly)}</td>
              <td style={{ ...cell, textAlign: "right", fontWeight: 600 }}>{num(r.received)}</td>
              <td style={{ ...cell, textAlign: "right", fontWeight: 700, color: r.pending > 0 ? "#be123c" : "#94a3b8" }}>
                {num(r.pending)}
              </td>
              <td style={{ ...cell, textAlign: "right", fontWeight: 700, color: r.totalPend > 0 ? "#be123c" : "#94a3b8" }}>
                {num(r.totalPend)}
              </td>
              <td style={{ ...cell, textAlign: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: STATUS_COLOR[r.status] || "#4338ca" }}>
                  {r.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ background: "#0f172a", color: "#ffffff" }}>
            <td colSpan={2} style={{ padding: "14px 8px", fontSize: 13, fontWeight: 700, letterSpacing: "0.14em", textAlign: "center" }}>
              TOTAL
            </td>
            <td style={{ padding: "14px 8px", fontSize: 16, fontWeight: 700, textAlign: "right" }}>{num(totals.monthly)}</td>
            <td style={{ padding: "14px 8px", fontSize: 16, fontWeight: 700, textAlign: "right" }}>{num(totals.received)}</td>
            <td style={{ padding: "14px 8px", fontSize: 16, fontWeight: 700, textAlign: "right" }}>{num(totals.pending)}</td>
            <td style={{ padding: "14px 8px", fontSize: 16, fontWeight: 700, textAlign: "right" }}>{num(totals.totalPend)}</td>
            <td />
          </tr>
        </tfoot>
      </table>

      {/* Footer */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 24px",
          fontSize: 12,
          color: "#64748b",
          borderTop: "1px solid #e2e8f0",
        }}
      >
        <span>Figures in PKR · {generatedAt}</span>
        <span>Generated for committee review</span>
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div>
      <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "#94a3b8", fontWeight: 600 }}>
        {label}
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, color, marginTop: 2 }}>{value}</div>
    </div>
  );
}
