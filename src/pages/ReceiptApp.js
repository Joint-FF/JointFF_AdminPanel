import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { jsPDF } from "jspdf";
import toast from "react-hot-toast";
import { FiFileText, FiMessageCircle, FiShare2 } from "react-icons/fi";
import api from "../api/api";
import { formatCurrency, formatDate } from "../utils/format";
import { memberDueRows, monthKeyFromDate, paymentMonthKey, MONTH_NAMES } from "../utils/dues";
import { receiptInfo, rupeesInWords } from "../utils/receiptInfo";
import { deliverFile, shareToWhatsApp } from "../utils/exportFile";
import { captureCard, canvasToBlob } from "../utils/captureCard";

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
      <div style={{ fontSize: 11, lineHeight: "15px", color: MUTED }}>{label}</div>
      <div style={{ fontSize: 13, lineHeight: "19px", fontWeight: 600, color: INK }}>{value}</div>
    </div>
  );
}

// One of the three boxes for the month: Due / Received / Pending.
function MonthBox({ label, value, color = INK, bg = "#f8fafc" }) {
  return (
    <div style={{ flex: 1, minWidth: 0, background: bg, borderRadius: 10, padding: "7px 6px", textAlign: "center" }}>
      <div style={{ fontSize: 11, lineHeight: "15px", color: MUTED }}>{label}</div>
      <div style={{ fontSize: 14, lineHeight: "20px", fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

// The tear line between the two halves of the receipt.
function TearLine() {
  const notch = { position: "absolute", top: 0, width: 18, height: 18, borderRadius: 9, background: BACKDROP };
  // data-notch: the shared image paints these white, to match its white margin.
  return (
    <div style={{ position: "relative", height: 18, overflow: "hidden" }}>
      <div data-notch="" style={{ ...notch, left: -9 }} />
      <div style={{ position: "absolute", top: 8, left: 18, right: 18, borderTop: "2px dashed #cbd5e1" }} />
      <div data-notch="" style={{ ...notch, right: -9 }} />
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

  // Open at the top, so the Share / PDF / WhatsApp buttons above the receipt are in view
  // (after saving, the long payment form would otherwise leave the page scrolled down).
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector("main")?.scrollTo?.(0, 0);
  }, []);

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

  // Same dues calculation as Reports and the Dashboard, as of the end of the receipt's
  // month (like the web receipt and that month's tab in the Sheet). This receipt replaces
  // its stored copy, so the totals include it even if the sheet has not caught up yet.
  const account = useMemo(() => {
    if (!p || !member || !data?.payments) return null;
    const payments = data.payments.filter((x) => String(x.receiptNo) !== String(p.receiptNo)).concat(p);
    return memberDueRows([member], payments, paymentMonthKey(p) || monthKeyFromDate(new Date()))[0];
  }, [data, member, p]);

  // "Save & share" opens the share sheet, and "Save & send on WhatsApp" (share: "whatsapp")
  // sends the receipt to the member's WhatsApp, once the totals are in. The flag is
  // cleared first, so coming back to this screen does not do it again.
  const shareRef = useRef(null);
  const whatsAppRef = useRef(null);
  useEffect(() => {
    if (!state?.share || data === null) return;
    const toWhatsApp = state.share === "whatsapp";
    navigate("/receipt", { replace: true, state: { ...state, share: false } });
    setTimeout(() => (toWhatsApp ? whatsAppRef.current : shareRef.current)?.(), 300);
  }, [state, data, navigate]);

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
  // The month this payment is for, with the year the ledger counts it in, e.g.
  // "November 2026". The heading and the totals both use it, so they always agree.
  const [accY, accM] = (paymentMonthKey(p) || monthKeyFromDate(new Date())).split("-");
  const accountMonth = `${MONTH_NAMES[Number(accM) - 1]} ${accY}`;
  const period = accountMonth;
  const phone = waNumber(state?.mobile || member?.mobile);
  const title = `Receipt ${p.receiptNo}`;

  // The shared image and PDF: the receipt alone on white, with the same margin on all four
  // sides instead of the screen's gray edge.
  // The shared image (PNG) has a transparent background around the receipt, with a
  // small even margin; the PDF needs a solid one (JPEG has no transparency), so white.
  const captureReceipt = ({ transparent = false } = {}) => {
    const bg = transparent ? "transparent" : "#ffffff";
    return captureCard(cardRef.current, {
      backgroundColor: transparent ? null : "#ffffff",
      onclone: (doc) => {
        const wrap = doc.querySelector("[data-receipt-wrap]");
        // Same total padding as on screen (24px), so the copy keeps the canvas's size.
        if (wrap) Object.assign(wrap.style, { background: bg, padding: "12px 14px" });
        // The tear-line notches are circles in the backdrop colour; with no backdrop
        // they are left out.
        doc.querySelectorAll("[data-notch]").forEach((n) => {
          if (transparent) n.style.display = "none";
          else n.style.background = bg;
        });
      },
    });
  };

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
    const canvas = await captureReceipt({ transparent: true });
    const blob = canvasToBlob(canvas, "image/png");
    await deliverFile(blob, `${p.receiptNo}.png`, { mime: "image/png", title });
  });

  shareRef.current = shareImage;

  const sharePdf = run("pdf", async () => {
    const canvas = await captureReceipt();
    const pdf = new jsPDF({ unit: "mm", format: "a5", compress: true });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const k = Math.min((pw - 12) / canvas.width, (ph - 12) / canvas.height);
    pdf.setFillColor("#ffffff");
    pdf.rect(0, 0, pw, ph, "F");
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", (pw - canvas.width * k) / 2, (ph - canvas.height * k) / 2, canvas.width * k, canvas.height * k);
    await deliverFile(pdf.output("blob"), `${p.receiptNo}.pdf`, { mime: "application/pdf", title });
  });

  // WhatsApp: the receipt image, straight into the member's chat.
  const sendToMember = run("whatsapp", async () => {
    const canvas = await captureReceipt({ transparent: true });
    await shareToWhatsApp(canvasToBlob(canvas, "image/png"), `${p.receiptNo}.png`, {
      mime: "image/png",
      title,
      phone,
    });
  });
  whatsAppRef.current = sendToMember;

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
        <button type="button" onClick={sendToMember} disabled={loading || !!busy} className="btn-outline justify-center disabled:opacity-60">
          <FiMessageCircle /> {busy === "whatsapp" ? "Preparing…" : "WhatsApp"}
        </button>
      </section>

      {/* The gray edge is part of the shared file, so the receipt reads as a slip of paper. */}
      <div ref={cardRef} data-receipt-wrap="" style={{ margin: "0 -10px", padding: "10px 14px 14px", background: BACKDROP, fontFamily: FONT, color: INK }}>
        <div style={{ maxWidth: 420, margin: "0 auto", background: "#ffffff", borderRadius: 16, overflow: "hidden", border: "1px solid #e2e8f0" }}>
          {/* Who issued it */}
          <div style={{ background: "#065f46", color: "#ffffff", padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: "#ffffff", color: "#065f46", textAlign: "center", fontSize: 13, lineHeight: "38px", fontWeight: 800, flexShrink: 0 }}>
              {info.name.split(/\s+/).slice(0, 3).map((w) => w[0]).join("").toUpperCase()}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 16, lineHeight: "21px", fontWeight: 700 }}>{info.name}</div>
              <div style={{ fontSize: 11, lineHeight: "15px", color: "#a7f3d0" }}>{info.contact || "Contribution receipt"}</div>
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <div style={{ fontSize: 10, lineHeight: "14px", color: "#a7f3d0" }}>Receipt no.</div>
              <div style={{ fontSize: 12, lineHeight: "16px", fontWeight: 700 }}>{p.receiptNo}</div>
            </div>
          </div>

          {/* How much */}
          <div style={{ padding: "14px 16px 12px", textAlign: "center" }}>
            <div style={{ fontSize: 12, lineHeight: "16px", color: MUTED }}>Amount received for {period}</div>
            <div style={{ fontSize: 32, lineHeight: "40px", fontWeight: 800, color: Number(p.receivedAmount) > 0 ? "#047857" : INK }}>
              {formatCurrency(p.receivedAmount)}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
              {words && <span style={{ fontSize: 12, lineHeight: "18px", color: "#334155" }}>{words}</span>}
              <span style={{ background: status.bg, color: status.fg, borderRadius: 999, padding: "1px 10px", fontSize: 11, lineHeight: "18px", fontWeight: 700 }}>
                {p.status}
              </span>
            </div>
          </div>

          {/* Who and when */}
          <div style={{ margin: "0 16px", padding: "10px 0", borderTop: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", gap: 12 }}>
              <Cell label="Received from" value={p.memberName} wide />
              <Cell label="Member ID" value={p.memberId} right />
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              <Cell label="Date" value={formatDate(p.date)} />
              <Cell label="Method" value={p.paymentMethod || "—"} />
              <Cell label="Received by" value={collector} right />
            </div>
          </div>

          {/* This month */}
          <div style={{ margin: "0 16px", padding: "10px 0 12px", borderTop: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", gap: 6 }}>
              <MonthBox label={`Due (${String(p.month || "").slice(0, 3)})`} value={formatCurrency(p.dueAmount)} />
              <MonthBox label="Received" value={formatCurrency(p.receivedAmount)} color="#047857" bg="#ecfdf5" />
              <MonthBox
                label="Pending"
                value={formatCurrency(p.pendingAmount)}
                color={Number(p.pendingAmount) > 0 ? "#be123c" : INK}
                bg={Number(p.pendingAmount) > 0 ? "#fff1f2" : "#f8fafc"}
              />
            </div>
            {p.notes && <div style={{ paddingTop: 7, fontSize: 12, lineHeight: "17px", color: "#475569" }}>Note: {p.notes}</div>}
          </div>

          <TearLine />

          {/* Where the member stands overall */}
          <div style={{ padding: "8px 14px 12px" }}>
            {account ? (
              (() => {
                const total = account.totalRecv + account.totalPend;
                const paidPct = total > 0 ? Math.min(100, Math.round((account.totalRecv / total) * 100)) : 100;
                return (
                  <div style={{ borderRadius: 14, padding: "12px 14px", color: INK, background: "#ffffff", border: "2px dotted #6ee7b7" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, lineHeight: "19px", fontWeight: 700 }}>Member account</div>
                        <div style={{ fontSize: 11, lineHeight: "15px", color: MUTED }}>Till {accountMonth}</div>
                      </div>
                      <span style={{ borderRadius: 999, padding: "2px 10px", fontSize: 11, lineHeight: "18px", fontWeight: 700, background: clear ? "#d1fae5" : "#ffe4e6", color: clear ? "#065f46" : "#9f1239", flexShrink: 0 }}>
                        {clear ? "All clear" : "Pending"}
                      </span>
                    </div>

                    <div style={{ display: "flex", marginTop: 10 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 11, lineHeight: "15px", color: MUTED }}>Total received</div>
                        <div style={{ fontSize: 19, lineHeight: "25px", fontWeight: 800, color: "#047857" }}>{formatCurrency(account.totalRecv)}</div>
                      </div>
                      <div style={{ width: 1, background: "#e2e8f0", margin: "2px 12px" }} />
                      <div style={{ flex: 1, minWidth: 0, textAlign: "right" }}>
                        <div style={{ fontSize: 11, lineHeight: "15px", color: MUTED }}>Total pending</div>
                        <div style={{ fontSize: 19, lineHeight: "25px", fontWeight: 800, color: clear ? INK : "#be123c" }}>{formatCurrency(account.totalPend)}</div>
                      </div>
                    </div>

                    <div style={{ marginTop: 10, height: 6, borderRadius: 3, background: "#e2e8f0", overflow: "hidden" }}>
                      <div style={{ width: `${paidPct}%`, height: 6, borderRadius: 3, background: "#10b981" }} />
                    </div>
                    <div style={{ marginTop: 4, fontSize: 11, lineHeight: "15px", color: MUTED }}>{paidPct}% of dues paid</div>
                  </div>
                );
              })()
            ) : (
              <div style={{ fontSize: 13, lineHeight: "20px", color: MUTED, padding: "8px 0" }}>
                {loading ? "Loading totals…" : "Totals are not available right now."}
              </div>
            )}

            <div style={{ marginTop: 10, textAlign: "center", fontSize: 12, lineHeight: "17px", color: "#334155" }}>{info.footer}</div>
            <div style={{ textAlign: "center", fontSize: 10, lineHeight: "14px", color: MUTED }}>Computer-generated receipt, no signature needed</div>
          </div>
        </div>
      </div>
    </div>
  );
}
