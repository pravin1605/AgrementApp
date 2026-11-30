const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function underThousand(n) {
  let out = "";
  if (n >= 100) { out += ones[Math.floor(n / 100)] + " Hundred"; n %= 100; if (n) out += " "; }
  if (n >= 20) { out += tens[Math.floor(n / 10)]; if (n % 10) out += " " + ones[n % 10]; }
  else if (n > 0) out += ones[n];
  return out;
}
export function numberToIndianWords(value) {
  let n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 0) return "";
  if (n === 0) return "Zero";
  if (n > 999999999) return String(n);
  const parts = [];
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000); n %= 100000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(underThousand(crore) + " Crore");
  if (lakh) parts.push(underThousand(lakh) + " Lakh");
  if (thousand) parts.push(underThousand(thousand) + " Thousand");
  if (n) parts.push(underThousand(n));
  return parts.join(" ");
}