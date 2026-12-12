import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiSave, FiShare2, FiAlertCircle } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { formatCurrency } from "../utils/format";
import { paymentMonthKey, MONTH_NAMES } from "../utils/dues";

// The Sheet stores mobiles without the leading 0: "3461081872" -> "03461081872".
const showMobile = (m) => {
  const d = String(m || "").replace(/\D/g, "");
  return d.length === 10 && d.startsWith("3") ? `0${d}` : String(m || "");
};

const STATUS_CLS = {
  Paid: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  Partial: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  Pending: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
};

// Phone app: the sheet shown when Save is tapped on Record Payment. Nothing is stored
// until one of the save buttons is tapped; each one saves first, then does its extra step.
export default function SavePaymentDialog({
  open,
  payment,
  pending,
  mobile,
  loading,
  onSave,
  onShare,
  onWhatsApp,
  onCancel,
}) {
  const [choice, setChoice] = useState("");
  useEffect(() => {
    if (!open) setChoice("");
  }, [open]);
  if (!open) return null;

  const key = paymentMonthKey(payment);
  const monthYear = key ? `${MONTH_NAMES[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}` : payment.month;
  const busy = (name) => loading && choice === name;
  const pick = (name, fn) => () => {
    if (loading) return;
    setChoice(name);
    fn();
  };
  const spinner = <span className="h-4 w-4 rounded-full border-2 border-gray-300 border-t-current animate-spin" />;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Save payment">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        onClick={loading ? undefined : onCancel}
        aria-label="Close"
      />
      <div
        className="relative w-full max-w-md rounded-t-3xl bg-white shadow-2xl dark:bg-[#131c2e]"
        style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-gray-200 dark:bg-white/15" />

        <div className="px-5 pt-3">
          {/* Who and which month */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-ocean-500 text-lg font-bold text-white">
              {(payment.memberName || "?").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-gray-900 dark:text-gray-100">{payment.memberName || "No member"}</p>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                {payment.memberId} · {monthYear}
              </p>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${STATUS_CLS[payment.status] || "bg-gray-100 text-gray-700"}`}>
              {payment.status}
            </span>
          </div>

          {/* How much */}
          <div className="mt-4 rounded-2xl border border-dashed border-emerald-300 px-4 py-3 text-center dark:border-emerald-500/40">
            <p className="text-xs text-gray-500 dark:text-gray-400">Amount received</p>
            <p className="text-3xl font-extrabold leading-tight text-emerald-700 dark:text-emerald-300">
              {formatCurrency(payment.receivedAmount)}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2 border-t border-gray-100 pt-2 text-center dark:border-white/10">
              <div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">Due</p>
                <p className="text-sm font-bold text-gray-800 dark:text-gray-100">{formatCurrency(payment.dueAmount)}</p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">Pending</p>
                <p className={`text-sm font-bold ${pending > 0 ? "text-rose-700 dark:text-rose-300" : "text-gray-800 dark:text-gray-100"}`}>
                  {formatCurrency(pending)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">Paid by</p>
                <p className="truncate text-sm font-bold text-gray-800 dark:text-gray-100">{payment.paymentMethod}</p>
              </div>
            </div>
          </div>
          {pending > 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              <FiAlertCircle /> {formatCurrency(pending)} will stay pending for {payment.month}
            </p>
          )}

          {/* What to do */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={pick("whatsapp", onWhatsApp)}
              disabled={loading}
              className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#25D366] px-4 text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60"
            >
              {busy("whatsapp") ? spinner : <FaWhatsapp size={22} />}
              <span className="text-left leading-tight">
                <span className="block text-[15px] font-bold">{busy("whatsapp") ? "Saving…" : "Save & send on WhatsApp"}</span>
                <span className="block text-[11px] opacity-90">
                  {mobile ? `Receipt to ${showMobile(mobile)}` : "WhatsApp will ask whom to send it to"}
                </span>
              </span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={pick("share", onShare)}
                disabled={loading}
                className="btn-outline h-12 justify-center text-sm disabled:opacity-60"
              >
                {busy("share") ? spinner : <FiShare2 />} {busy("share") ? "Saving…" : "Save & share"}
              </button>
              <button
                type="button"
                onClick={pick("save", onSave)}
                disabled={loading}
                className="btn-primary h-12 justify-center text-sm disabled:opacity-60"
              >
                {busy("save") ? spinner : <FiSave />} {busy("save") ? "Saving…" : "Save only"}
              </button>
            </div>
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="h-11 w-full rounded-xl text-sm font-semibold text-gray-500 disabled:opacity-60 dark:text-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
