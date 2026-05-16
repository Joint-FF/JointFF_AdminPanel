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

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const generateReceiptNo = () => {
  const ts = Date.now().toString().slice(-6);
  return `RCP-${ts}`;
};
