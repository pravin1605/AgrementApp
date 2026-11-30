export function toAgreementDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const suffix = day % 100 >= 11 && day % 100 <= 13 ? "TH" : ({1:"ST",2:"ND",3:"RD"}[day % 10] || "TH");
  const monthYear = date.toLocaleString("en-IN", { month: "long", year: "numeric" }).toUpperCase();
  return { day: `${day}${suffix}`, monthYear };
}
export function toDMY(value) {
  if (!value) return "";
  const [y,m,d] = value.split("-");
  return `${d}/${m}/${y}`;
}
export function monthsLabel(value) {
  return value ? `${value} Months` : "";
}
// License end date = start date + N months - 1 day  (e.g. 01/12/2026 + 11 months -> 31/10/2027). Returns "YYYY-MM-DD".
export function endDateFor(start, months) {
  const n = Number(months);
  if (!start || !Number.isFinite(n) || n <= 0) return "";
  const [y, m, d] = start.split("-").map(Number);
  const target = new Date(y, m - 1 + n, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const end = new Date(target.getFullYear(), target.getMonth(), Math.min(d, lastDay) - 1);
  const pad = (x) => String(x).padStart(2, "0");
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
}
