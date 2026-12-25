// Brokerage notifications. They work while the app is open, or when you open it.
import { getAll } from "../db/store";
import { dueNow, balance, today } from "./reminders";

export const dueBrokerage = async () => (await getAll("charges")).filter(c => c.type === "Brokerage" && dueNow(c));

export async function askPermission() {
  if (!("Notification" in window)) return "This browser has no notifications. On iPhone, first use Add to Home Screen, then open the app from there.";
  if (await Notification.requestPermission() !== "granted") return "Notifications are blocked. Allow them in your browser's site settings.";
  localStorage.removeItem("rentdesk-notified");
  await notifyDue();
  return "Notifications are on.";
}

export async function notifyDue() {
  const list = await dueBrokerage();
  if (!list.length || !("Notification" in window) || Notification.permission !== "granted") return list.length;
  const key = `${today()}|${list.map(c => c.id).sort().join()}`; // once a day, again if a new one becomes due
  if (localStorage.getItem("rentdesk-notified") === key) return list.length;
  const title = `Brokerage to collect: Rs. ${list.reduce((s, c) => s + balance(c), 0).toLocaleString("en-IN")}`;
  const options = { body: list.slice(0, 4).map(c => `${c.party}: Rs. ${balance(c)} (${c.mode || "Cash"})`).join("\n"), icon: "./icons/icon-192.png", tag: "brokerage" };
  try {
    const worker = await navigator.serviceWorker?.getRegistration(); // needed on Android
    if (worker) await worker.showNotification(title, options); else new Notification(title, options);
    localStorage.setItem("rentdesk-notified", key);
  } catch (error) { console.warn("Notification failed:", error); }
  return list.length;
}
