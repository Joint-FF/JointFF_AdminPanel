import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { jsPDF } from "jspdf";
import toast from "react-hot-toast";
import { FiFileText, FiMessageCircle, FiShare2 } from "react-icons/fi";
import api from "../api/api";
import { formatCurrency, formatDate } from "../utils/format";
import { memberDueRows, monthKeyFromDate, paymentMonthKey, shiftMonth, MONTH_NAMES } from "../utils/dues";
import { receiptInfo, rupeesInWords } from "../utils/receiptInfo";
import { deliverFile } from "../utils/exportFile";
import { captureCard } from "../utils/captureCard";

// Receipt screen of the phone app. The website uses Receipt.js.
// The receipt itself uses inline styles, so the shared image matches the screen and is
// not affected by the app's phone or dark-mode styles.

// Same gray as the page, so the notches look cut out on screen and in the shared file.
const BACKDROP = "#f2f4f8";
const INK = "#0f172a";
const MUTED = "#64748b";
const FONT = "Inter, system-ui, Roboto, Arial, sans-serif";

const STATUS = {
  Paid: { bg: "#d1fae5", fg: "#065f46" },
  Partial: { bg: "#fef3c7", fg: "#92400e" },
  Pending: { bg: "#ffe4e6", fg: "#9f1239" },
};

// wa.me needs the country code and digits only: "0300 1112233" -> "923001112233".
const waNumber = (raw) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = `92${d.slice(1)}`;
  else if (d.length === 10 && d.startsWith("3")) d = `92${d}`;
  return d;
};

function Cell({ label, value, right, wide }) {
  return (
    <div style={{ flex: wide ? 3 : 1, minWidth: 0, textAlign: right ? "right" : "left" }}>
      <div style={{ fontSize: 12, lineHeight: "17px", color: MUTED }}>{label}</div>
      <div style={{ fontSize: 14, lineHeight: "21px", fontWeight: 600, color: INK }}>{value}</div>
    </div>
  );
}

function Amount({ label, value, color = INK, strong }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "5px 0", fontSize: 14, lineHeight: "21px" }}>
      <span style={{ color: MUTED }}>{label}</span>
      <span style={{ color, fontWeight: strong ? 700 : 600 }}>{value}</span>
    </div>
  );
}

// The tear line between the two halves of the receipt.
function TearLine() {
  const notch = { position: "absolute", top: 0, width: 22, height: 22, borderRadius: 11, background: BACKDROP };
  return (
    <div style={{ position: "relative", height: 22, overflow: "hidden" }}>
      <div style={{ ...notch, left: -11 }} />
      <div style={{ position: "absolute", top: 10, left: 22, right: 22, borderTop: "2px dashed #cbd5e1" }} />
      <div style={{ ...notch, right: -11 }} />
    </div>
  );
}

export default function ReceiptApp() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const p = state?.payment;
  const cardRef = useRef(null);
  const [data, setData] = useState(null); // null while loading
  const [busy, setBusy] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const [m, pm] = await Promise.all([api.getMembers(), api.getPayments()]);
      if (active) setData({ members: (m?.success && m.data) || [], payments: (pm?.success && pm.data) || null });
    })();
    return () => {
      active = false;
    };
  }, []);

  const member = data?.members.find((m) => p && String(m.memberId) === String(p.memberId));

  // Same dues calculation as Reports and the Dashboard. This receipt replaces its stored
  // copy, so the totals include it even if the sheet has not caught up yet.
  const account = useMemo(() => {
    if (!p || !member || !data?.payments) return null;
    const payments = data.payments.filter((x) => String(x.receiptNo) !== String(p.receiptNo)).concat(p);
    return memberDueRows([member], payments, monthKeyFromDate(new Date()))[0];
  }, [data, member, p]);

  // "Save & share" opens the share sheet once the totals are in. The flag is cleared
  // first, so coming back to this screen does not open it again.
  const shareRef = useRef(null);
  useEffect(() => {
    if (!state?.share || data === null) return;
    navigate("/receipt", { replace: true, state: { ...state, share: false } });
    setTimeout(() => shareRef.current?.(), 300);
  }, [state, data, navigate]);

  // What the member paid in each of the six months up to this receipt's month.
  const recent = useMemo(() => {
    const last = p && paymentMonthKey(p);
    if (!last || !member || !data?.payments) return [];
    const payments = data.payments.filter((x) => String(x.receiptNo) !== String(p.receiptNo)).concat(p);
    const joined = monthKeyFromDate(member.joiningDate);
    return [-5, -4, -3, -2, -1, 0]
      .map((d) => shiftMonth(last, d))
      .filter((key) => !joined || key >= joined)
      .map((key) => {
        const { received, monthly } = memberDueRows([member], payments, key)[0];
        return { key, received, state: received <= 0 ? "none" : received >= monthly ? "full" : "part" };
      });
  }, [data, member, p]);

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

  const info = receiptInfo();
  const loading = data === null;
  const status = STATUS[p.status] || STATUS.Pending;
  const clear = account && account.totalPend <= 0;
  const words = rupeesInWords(p.receivedAmount);
  const collector = p.receivedBy || info.signature;
  const year = new Date(p.date).getFullYear();
  const period = [p.month, isNaN(year) ? "" : year].filter(Boolean).join(" ");
  const phone = waNumber(state?.mobile || member?.mobile);
  const title = `Receipt ${p.receiptNo}`;

  const run = (name, fn) => async () => {
    if (busy) return;
    setBusy(name);
    try {
      await fn();
    } catch (err) {
      console.error(err);
      toast.error("Could not create the receipt file");
    } finally {
      setBusy("");
    }
  };

  const shareImage = run("image", async () => {
    const canvas = await captureCard(cardRef.current);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    if (!blob) throw new Error("Capture failed");
    await deliverFile(blob, `${p.receiptNo}.png`, { mime: "image/png", title, text: title });
  });

  shareRef.current = shareImage;

  const sharePdf = run("pdf", async () => {
    const canvas = await captureCard(cardRef.current);
    const pdf = new jsPDF({ unit: "mm", format: "a5", compress: true });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const k = Math.min((pw - 12) / canvas.width, (ph - 12) / canvas.height);
    pdf.setFillColor(BACKDROP);
    pdf.rect(0, 0, pw, ph, "F");
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", (pw - canvas.width * k) / 2, (ph - canvas.height * k) / 2, canvas.width * k, canvas.height * k);
    await deliverFile(pdf.output("blob"), `${p.receiptNo}.pdf`, { mime: "application/pdf", title, text: title });
  });

  const sendToMember = () => {
    const lines = [
      `*${info.name}*`,
      `Receipt: ${p.receiptNo}`,
      `Member: ${p.memberName} (${p.memberId})`,
      `Month: ${period}`,
      `Received: ${formatCurrency(p.receivedAmount)} (${p.status})`,
    ];
    if (account) {
      lines.push(
        "",
        `Total received: ${formatCurrency(account.totalRecv)}`,
        `Total pending: ${formatCurrency(account.totalPend)}`,
        `Overall status: ${clear ? "All clear" : "Pending"}`
      );
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank");
  };

  return (
    <div className="space-y-4">
      {/* <section>, not <div>: index.css restyles the first button in main > div > div as a Back link. */}
      <section className="grid grid-cols-2 gap-2">
        <button type="button" onClick={shareImage} disabled={loading || !!busy} className="btn-primary col-span-2 justify-center disabled:opacity-60">
          <FiShare2 /> {busy === "image" ? "Preparing…" : "Share receipt"}
        </button>
        <button type="button" onClick={sharePdf} disabled={loading || !!busy} className="btn-outline justify-center disabled:opacity-60">
          <FiFileText /> {busy === "pdf" ? "Preparing…" : "PDF"}
        </button>
        <button type="button" onClick={sendToMember} disabled={loading || !phone} className="btn-outline justify-center disabled:opacity-60">
          <FiMessageCircle /> {loading || phone ? "WhatsApp" : "No mobile"}
        </button>
      </section>

      {/* The gray edge is part of the shared file, so the receipt reads as a slip of paper. */}
      <div ref={cardRef} style={{ margin: "0 -10px", padding: "14px 16px 18px", background: BACKDROP, fontFamily: FONT, color: INK }}>
        <div style={{ maxWidth: 420, margin: "0 auto", background: "#ffffff", borderRadius: 16, overflow: "hidden", border: "1px solid #e2e8f0" }}>
          {/* Who issued it */}
          <div style={{ background: "#065f46", color: "#ffffff", padding: "16px 20px", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "#ffffff", color: "#065f46", textAlign: "center", fontSize: 15, lineHeight: "44px", fontWeight: 800, flexShrink: 0 }}>
              {info.name.split(/\s+/).slice(0, 3).map((w) => w[0]).join("").toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 17, lineHeight: "23px", fontWeight: 700 }}>{info.name}</div>
              <div style={{ fontSize: 12, lineHeight: "17px", color: "#a7f3d0" }}>{info.contact || "Contribution receipt"}</div>
            </div>
          </div>

          {/* How much */}
          <div style={{ padding: "20px 20px 18px", textAlign: "center" }}>
            <div style={{ fontSize: 13, lineHeight: "18px", color: MUTED }}>Amount received for {period}</div>
            <div style={{ fontSize: 40, lineHeight: "50px", fontWeight: 800, color: Number(p.receivedAmount) > 0 ? "#047857" : INK }}>
              {formatCurrency(p.receivedAmount)}
            </div>
            {words && <div style={{ fontSize: 13, lineHeight: "19px", color: "#334155" }}>{words}</div>}
            <div style={{ display: "inline-block", marginTop: 12, background: status.bg, color: status.fg, borderRadius: 999, padding: "5px 18px", fontSize: 13, lineHeight: "18px", fontWeight: 700 }}>
              {p.status}
            </div>
          </div>

          {/* Who and when */}
          <div style={{ margin: "0 20px", padding: "14px 0", borderTop: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", gap: 16 }}>
              <Cell label="Received from" value={p.memberName} wide />
              <Cell label="Member ID" value={p.memberId} right />
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
              <Cell label="Receipt no." value={p.receiptNo} />
              <Cell label="Date" value={formatDate(p.date)} right />
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
              <Cell label="Payment method" value={p.paymentMethod || "—"} />
              <Cell label="Received by" value={collector} right />
            </div>
          </div>

          <div style={{ margin: "0 20px", padding: "9px 0 12px", borderTop: "1px solid #e2e8f0" }}>
            <Amount label={`Due for ${p.month}`} value={formatCurrency(p.dueAmount)} />
            <Amount label="Received" value={formatCurrency(p.receivedAmount)} color="#047857" strong />
            <Amount label="Pending" value={formatCurrency(p.pendingAmount)} color={Number(p.pendingAmount) > 0 ? "#be123c" : INK} strong />
            {p.notes && <div style={{ paddingTop: 6, fontSize: 13, lineHeight: "19px", color: "#475569" }}>Note: {p.notes}</div>}
          </div>

          <TearLine />

          {/* Where the member stands overall */}
          <div style={{ padding: "10px 20px 20px" }}>
            {account ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", lineHeight: "22px" }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>Member account</span>
                  <span style={{ fontSize: 12, color: MUTED }}>Up to {formatDate(new Date())}</span>
                </div>

                {recent.length > 0 && (
                  <div style={{ display: "flex", gap: 5, marginTop: 10 }}>
                    {recent.map(({ key, received, state: st }) => {
                      const c = { full: ["#d1fae5", "#065f46"], part: ["#fef3c7", "#92400e"], none: ["#f1f5f9", "#64748b"] }[st];
                      return (
                        <div key={key} style={{ flex: 1, textAlign: "center", background: c[0], color: c[1], borderRadius: 8, padding: "6px 0" }}>
                          <div style={{ fontSize: 11, lineHeight: "15px" }}>{MONTH_NAMES[Number(key.slice(5)) - 1].slice(0, 3)}</div>
                          <div style={{ fontSize: 13, lineHeight: "18px", fontWeight: 700 }}>{received.toLocaleString("en-PK")}</div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ marginTop: 10 }}>
                  <Amount label="Total received" value={formatCurrency(account.totalRecv)} color="#047857" strong />
                  <Amount label="Total pending" value={formatCurrency(account.totalPend)} color={clear ? INK : "#be123c"} strong />
                </div>

                <div style={{ marginTop: 10, borderRadius: 10, padding: "11px 14px", background: clear ? "#047857" : "#be123c", color: "#ffffff", display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14, lineHeight: "20px" }}>
                  <span>Overall status</span>
                  <span style={{ fontWeight: 700 }}>{clear ? "All clear" : "Pending"}</span>
                </div>
              </>
            ) : (
              <div style={{ fontSize: 13, lineHeight: "20px", color: MUTED, padding: "8px 0" }}>
                {loading ? "Loading totals…" : "Totals are not available right now."}
              </div>
            )}

            <div style={{ marginTop: 16, textAlign: "center", fontSize: 13, lineHeight: "19px", color: "#334155" }}>{info.footer}</div>
            <div style={{ textAlign: "center", fontSize: 11, lineHeight: "17px", color: MUTED }}>Computer-generated receipt, no signature needed</div>
          </div>
        </div>
      </div>
    </div>
  );
}
