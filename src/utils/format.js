export const formatCurrency = (n) => {
  const num = Number(n || 0);
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (d) => {
  if (!d) return "";
  const date = new Date(d);
  if (isNaN(date)) return d;
  return date.toLocaleDateString("en-GB");
};

// "YYYY-MM-DD" for a date input, in local time (toISOString would give
// yesterday's date in Pakistan before 5 am). Today when no date is given.
export const toInputDate = (value = new Date()) => {
  const d = new Date(value);
  if (isNaN(d)) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const todayISO = () => toInputDate();

export const generateReceiptNo = () => {
  const ts = Date.now().toString().slice(-6);
  return `RCP-${ts}`;
};
