// Gentle format hints shown under a field. They never block the download.
export function fieldWarning(name, value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const digits = text.replace(/\D/g, "");
  if (name === "licensorMobile" || name === "licenseeMobile") {
    const ok = digits.length === 10 || (digits.length === 12 && digits.startsWith("91"));
    return ok ? "" : "Mobile number should have 10 digits.";
  }
  if (name === "aadhaarNumber") return digits.length === 12 ? "" : "Aadhaar number should have 12 digits.";
  if (name === "panNumber") return /^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(text) ? "" : "PAN format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).";
  if (name === "licenseeEmail") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? "" : "Please check the email address.";
  return "";
}
