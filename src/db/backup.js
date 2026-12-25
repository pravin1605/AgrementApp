// ONE backup for everything.
import { getAll, save } from "./store";
import { listRecords, putRecord } from "../history/historyDb";

const STORES = ["properties", "contacts", "charges", "visits"];
const toText = (bytes) => { let s = ""; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
const toBytes = (text) => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const photos = (p, change) => Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k, v && { ...v, bytes: change(v.bytes) }]));

export async function exportAll() {
  const all = {};
  for (const name of STORES) all[name] = await getAll(name);
  all.agreements = (await listRecords()).map(r => ({ ...r, photos: photos(r.photos, toText) }));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(all)], { type: "application/json" }));
  link.download = `rentdesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
}

export async function importAll(file) {
  const all = JSON.parse(await file.text());
  if (!STORES.some(n => Array.isArray(all[n]))) throw new Error("This is not a full backup file.");
  for (const name of STORES) for (const item of all[name] || []) await save(name, item);
  const have = new Map((await listRecords()).map(r => [r.id, r.savedAt]));
  for (const r of all.agreements || []) if (!(have.get(r.id) >= r.savedAt)) await putRecord({ ...r, photos: photos(r.photos, toBytes) });
}
