import React from "react";
import { createPortal } from "react-dom";
import { FiSave, FiShare2 } from "react-icons/fi";
import { formatCurrency } from "../utils/format";

// Phone app: shown when Save is tapped on Record Payment. Nothing is stored until the
// user picks Save or Save & share.
export default function SavePaymentDialog({ open, payment, pending, loading, onSave, onShare, onCancel }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Save payment">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        onClick={loading ? undefined : onCancel}
        aria-label="Close dialog"
      />
      <div className="relative max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#131c2e]">
        <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Save this payment?</h3>
        <div className="mt-3 rounded-xl bg-gray-50 p-4 dark:bg-white/5">
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{payment.memberName}</p>
          <p className="mt-0.5 text-2xl font-bold text-brand-700 dark:text-brand-300">
            {formatCurrency(payment.receivedAmount)}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {payment.month} · {payment.paymentMethod} · {payment.status}
          </p>
          {pending > 0 && (
            <p className="mt-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {formatCurrency(pending)} still pending for this month
            </p>
          )}
        </div>
        <div className="mt-4 space-y-2">
          <button type="button" onClick={onSave} disabled={loading} className="btn-primary h-12 w-full justify-center text-base disabled:opacity-60">
            <FiSave /> {loading ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={onShare} disabled={loading} className="btn-outline h-12 w-full justify-center text-base disabled:opacity-60">
            <FiShare2 /> Save &amp; share
          </button>
          <button type="button" onClick={onCancel} disabled={loading} className="h-12 w-full rounded-xl text-base font-semibold text-gray-600 disabled:opacity-60 dark:text-gray-300">
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
