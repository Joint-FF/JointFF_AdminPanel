// Fund details for receipts, from what was saved on the Settings screen. Anything that
// has not been filled in there falls back to the values below or is left out.
export function receiptInfo() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem("fwf_settings") || "{}") || {};
  } catch {
    // unreadable settings: use the defaults
  }
  const org = saved.organization || {};
  const rec = saved.receipt || {};
  return {
    name: org.name?.trim() || "Family Welfare Fund",
    contact: [org.phone, org.address].map((x) => String(x || "").trim()).filter(Boolean).join(" · "),
    signature: rec.signature?.trim() || "Admin",
    footer: rec.footerText?.trim() || "Thank you for your contribution.",
  };
}

const ONES = [
  "", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const below100 = (n) => (n < 20 ? ONES[n] : [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join("-"));

// 125500 -> "One lakh twenty-five thousand five hundred rupees only"
export function rupeesInWords(amount) {
  let n = Math.floor(Math.abs(Number(amount) || 0));
  if (!n) return "";
  const parts = [];
  if (n >= 1e7) {
    parts.push(rupeesInWords(Math.floor(n / 1e7)).replace(/ rupees? only$/, "").toLowerCase(), "crore");
    n %= 1e7;
  }
  for (const [size, word] of [[1e5, "lakh"], [1e3, "thousand"], [100, "hundred"]]) {
    if (n >= size) parts.push(below100(Math.floor(n / size)), word);
    n %= size;
  }
  if (n) parts.push(below100(n));
  const text = parts.join(" ");
  return `${text[0].toUpperCase()}${text.slice(1)} ${text === "one" ? "rupee" : "rupees"} only`;
}
