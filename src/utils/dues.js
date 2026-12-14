// One row per member for a report period, used by Reports, the Dashboard and receipts.
// The balances come from ledger.js, which follows the formulas of the Sheet's monthly
// tabs: money paid above the month's amount first clears what was pending before.
import {
  num,
  MONTH_NAMES,
  monthKeyFromDate,
  paymentMonthKey,
  shiftMonth,
  buildMemberLedger,
} from "./ledger";

export { num, MONTH_NAMES, monthKeyFromDate, paymentMonthKey, shiftMonth };

// reportMonth is "YYYY-MM"; either part can be "all".
export function inRange(key, reportMonth) {
  if (!key) return false;
  const [y, m] = String(key).split("-");
  const [selY, selM] = String(reportMonth).split("-");
  if (selY !== "all" && y !== selY) return false;
  if (selM !== "all" && m !== selM) return false;
  return true;
}

export function memberDueRows(members, payments, reportMonth) {
  const [selY, selM] = String(reportMonth).split("-");
  const wholePeriod = selY === "all" || selM === "all";

  return members.map((m, idx) => {
    const { rateFor, scheduledMonths, ledger } = buildMemberLedger(m, payments);
    const keys = wholePeriod
      ? scheduledMonths.filter((k) => inRange(k, reportMonth))
      : [reportMonth];
    const sumOf = (field) =>
      keys.reduce((s, k) => s + (ledger[k] ? ledger[k][field] : 0), 0);
    const recovery = sumOf("f");
    const advance = sumOf("g");
    // One month: that month's shortfall, as in the Sheet's monthly tab.
    // Several months: shortfalls less what was caught up in the same period,
    // so for all time it equals what is still owed.
    const pending = wholePeriod
      ? Math.max(sumOf("e") - recovery, 0)
      : sumOf("e");

    // "Till date" figures are as of the last month in the period.
    const endKey =
      [...keys].reverse().find((k) => ledger[k]) ||
      scheduledMonths.filter((k) => k <= keys[keys.length - 1]).pop();
    const end = endKey ? ledger[endKey] : null;
    const totalPend = end ? end.i : 0;

    // Anyone who still owes money is Pending, even after catch-up payments.
    // (The Sheet's Status column checks Advance and Recovery first.)
    let status = "Paid";
    if (totalPend > 0) status = "Pending";
    else if (advance > 0) status = "Advance";
    else if (recovery > 0) status = "Recovery";

    return {
      sr: idx + 1,
      memberId: m.memberId,
      name: m.name,
      joiningDate: m.joiningDate,
      monthly: endKey ? rateFor(endKey) : 0, // nothing is due before joining
      received: sumOf("d"),
      pending,
      recovery,
      advance,
      totalRecv: end ? end.h : 0,
      totalPend,
      status,
    };
  });
}

// Members who still owe money today.
export function outstandingRows(members, payments) {
  return memberDueRows(members, payments, monthKeyFromDate(new Date())).filter(
    (r) => r.totalPend > 0
  );
}
