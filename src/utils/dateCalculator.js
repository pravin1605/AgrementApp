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