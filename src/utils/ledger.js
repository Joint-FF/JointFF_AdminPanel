// Shared balance calculation for members, so every screen shows the same
// pending and received totals as the Sheet's monthly tabs.

export const num = (v) => Number(v || 0);

export function monthKeyFromDate(d) {
  if (!d) return "";
  const x = new Date(d);
  if (isNaN(x)) return "";
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Month index (0-11) from a month name, tolerating typos like "Augest" by
// matching the first three letters.
export function monthIndexFromName(name) {
  const v = String(name || "").trim().toLowerCase().slice(0, 3);
  if (v.length < 3) return -1;
  return MONTH_NAMES.findIndex((m) => m.toLowerCase().startsWith(v));
}

// The month a payment is for. The Month column wins over the date when they
// disagree (e.g. July's dues paid on 1 August). Since 12 Dec 2026 the app saves the
// year with the month ("April 2026"); for older rows ("April") the year is the one
// that puts that month closest to the payment date.
export function paymentMonthKey(p) {
  const dateKey = monthKeyFromDate(p.date);
  const idx = monthIndexFromName(p.month);
  if (idx < 0) return dateKey;
  const savedYear = String(p.month || "").match(/\b(19|20)\d{2}\b/);
  if (savedYear) return `${savedYear[0]}-${String(idx + 1).padStart(2, "0")}`;
  if (!dateKey) {
    const y = new Date().getFullYear();
    return `${y}-${String(idx + 1).padStart(2, "0")}`;
  }
  const [dy, dm] = dateKey.split("-").map(Number);
  let y = dy;
  const diff = idx + 1 - dm;
  if (diff > 6) y -= 1;
  else if (diff < -6) y += 1;
  return `${y}-${String(idx + 1).padStart(2, "0")}`;
}

export function shiftMonth(key, delta) {
  const [y, m] = String(key || "").split("-").map(Number);
  if (!y || !m) return key;
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// A member's month-by-month balance, built from the Payments rows.
export function buildMemberLedger(m, payments) {
  const todayKey = monthKeyFromDate(new Date());
  const memId = String(m.memberId || "").trim();
  const memName = String(m.name || "").trim();
  // Match by member ID; fall back to the name only for rows with no ID,
  // so two members with the same name never share payments.
  const all = payments.filter((p) => {
    const pid = String(p.memberId || "").trim();
    if (pid) return memId !== "" && pid === memId;
    return memName !== "" && String(p.memberName || "").trim() === memName;
  });

  // Per month: what was due and what was received (summed over rows).
  const dueByKey = {};
  const rateByKey = {}; // one row's due, for months with no row
  const receivedByMonth = {};
  all.forEach((p) => {
    const k = paymentMonthKey(p);
    if (!k) return;
    const v = p.monthlyContribution ?? p.dueAmount;
    if (v != null && v !== "") {
      dueByKey[k] = (dueByKey[k] || 0) + num(v);
      // Adjustment rows correct a balance; they are not the monthly rate.
      if (String(p.status || "").trim().toLowerCase() !== "adjustment")
        rateByKey[k] = num(v);
    }
    receivedByMonth[k] = (receivedByMonth[k] || 0) + num(p.receivedAmount);
  });
  const paymentMonths = Object.keys(receivedByMonth).sort();
  // A month with no payment row is still owed. Use the member's Monthly
  // Amount if set; otherwise the rate from their latest row before that
  // month (or their first row, for months before any row).
  const rateKeys = Object.keys(rateByKey).sort();
  const setMonthly = num(m.monthlyAmount);
  const rateFor = (k) => {
    if (setMonthly > 0) return setMonthly;
    let rate = rateKeys.length ? rateByKey[rateKeys[0]] : 0;
    for (const rk of rateKeys) {
      if (rk > k) break;
      rate = rateByKey[rk];
    }
    return rate;
  };
  const monthlyForKey = (k) =>
    dueByKey[k] != null ? dueByKey[k] : rateFor(k);

  // Billing schedule: every month from the join date (or the first
  // payment, if earlier) up to today (or the last payment, if later).
  // Missed months still count toward what is owed.
  const joinKey = monthKeyFromDate(m.joiningDate);
  const startCandidates = [joinKey, paymentMonths[0]].filter(Boolean).sort();
  const memberStartKey = startCandidates[0] || todayKey;
  const lastKey = paymentMonths[paymentMonths.length - 1];
  const memberEndKey = lastKey && lastKey > todayKey ? lastKey : todayKey;
  const scheduledMonths = [];
  let cursor = memberStartKey;
  let guard = 0;
  while (cursor <= memberEndKey && guard < 480) {
    scheduledMonths.push(cursor);
    cursor = shiftMonth(cursor, 1);
    guard += 1;
  }

  // Month-by-month ledger using the same formulas as the monthly tabs
  // in the Sheet (e.g. "November 2026"):
  //   Pending  = max(Monthly - Received, 0)
  //   Recovery = extra paid, applied to last month's Total Pend
  //   Advance  = extra paid when nothing was pending (not carried forward)
  //   Total Recv till date = last month's + Received
  //   Total Pend till date = max(last month's - Recovery + Pending, 0)
  const ledger = {};
  let prevPend = 0;
  let recvTillDate = 0;
  scheduledMonths.forEach((k) => {
    const c = monthlyForKey(k);
    const d = num(receivedByMonth[k]);
    const extra = Math.max(d - c, 0);
    const e = Math.max(c - d, 0);
    const f = prevPend > 0 ? Math.min(extra, prevPend) : 0;
    const g = prevPend === 0 ? extra : 0;
    recvTillDate += d;
    const i = Math.max(prevPend - f + e, 0);
    ledger[k] = { c, d, e, f, g, h: recvTillDate, i };
    prevPend = i;
  });

  return {
    memId,
    all,
    monthlyForKey,
    rateFor,
    scheduledMonths,
    ledger,
    // What the member pays per month now.
    currentMonthly: rateFor(memberEndKey),
    // Months owed but with no payment row (or a row with no due amount).
    missedMonths: scheduledMonths.filter((k) => dueByKey[k] == null),
  };
}

// Where a member stood at the end of the month a payment is for: the same
// figures as the Reports page and that month's tab in the Sheet. A payment the
// saved list doesn't have yet is counted too.
export function accountAtPayment(member, payments, payment) {
  const no = String(payment.receiptNo || "").trim();
  const saved = payments.some((p) => String(p.receiptNo || "").trim() === no);
  const { scheduledMonths, ledger } = buildMemberLedger(
    member,
    saved ? payments : [...payments, payment]
  );
  const month = paymentMonthKey(payment);
  if (!ledger[month]) return null;
  return {
    month,
    received: ledger[month].h,
    pending: ledger[month].i,
    advance: scheduledMonths
      .filter((k) => k <= month)
      .reduce((s, k) => s + ledger[k].g, 0),
  };
}
