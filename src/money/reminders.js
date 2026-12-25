// Brokerage and payment reminders: dates, message and phone calendar alert.
export const today = () => new Date().toLocaleDateString("en-CA");
export const addDays = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString("en-CA");
export const balance = (c) => Number(c.amount || 0) - Number(c.paid || 0);
export const nextDate = (c) => c.remindOn || c.dueDate || "";
export const dueNow = (c) => balance(c) > 0 && !!nextDate(c) && nextDate(c) <= today();

export function statusText(c) {
  if (balance(c) <= 0) return "Paid";
  if (c.dueDate && c.dueDate < today()) return `Overdue ${Math.round((Date.parse(today()) - Date.parse(c.dueDate)) / 86400000)} days`;
  if (c.dueDate === today()) return "Due today";
  return c.dueDate ? `Due ${c.dueDate}` : "Pending";
}

export const message = (c) => [
  `Hello ${c.party || ""},`,
  `This is a reminder for the ${String(c.type).toLowerCase()} balance of Rs. ${balance(c).toLocaleString("en-IN")}${c.property ? ` for ${c.property}` : ""}.`,
  c.dueDate && `Due date: ${c.dueDate}.`,
  localStorage.getItem("rentdesk-upi") && `You can pay by UPI: ${localStorage.getItem("rentdesk-upi")}`,
  "Thank you."
].filter(Boolean).join("\n");

// The phone's own calendar gives the alert, even when this app is closed.
export function addToCalendar(c) {
  const date = (nextDate(c) > today() ? nextDate(c) : addDays(1)).replaceAll("-", "");
  const clean = (t) => String(t).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RentDesk//EN", "BEGIN:VEVENT", `UID:${c.id}-${date}@rentdesk`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${date}T100000`, "DURATION:PT15M",
    `SUMMARY:${clean(`Collect Rs. ${balance(c)} ${c.type} from ${c.party}`)}`, `DESCRIPTION:${clean(c.property || "")}`,
    "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Payment reminder", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  link.download = "payment-reminder.ics";
  link.click();
}
