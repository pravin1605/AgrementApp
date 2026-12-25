// RENEWAL RULES: next term starts the day after the old one ends; rent goes up by the saved percentage.
import { numberToIndianWords } from "../utils/numberToWords";

const iso = (date) => date.toISOString().slice(0, 10);
const parts = (value) => value.split("-").map(Number);

export function renewData(old) {
  const months = Number(old.duration) || 11;
  const [y, m, d] = parts(old.endDate);
  const start = new Date(Date.UTC(y, m - 1, d + 1));
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, start.getUTCDate() - 1));
  const rent = Math.round(Number(old.rent || 0) * (1 + Number(old.renewalIncrease || 0) / 100));
  const now = new Date();
  return {
    ...old,
    agreementDate: iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))),
    startDate: iso(start), endDate: iso(end), duration: String(months),
    rent: String(rent), rentWords: numberToIndianWords(rent).toUpperCase()
  };
}

export const daysLeft = (endDate) => endDate ? Math.ceil((new Date(`${endDate}T23:59:59`) - Date.now()) / 86400000) - 1 : null;
