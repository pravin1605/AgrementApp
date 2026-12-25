// BACKUP: export every record to one file, and import it on another device.
import { listRecords, putRecord } from "./historyDb";

const toText = (bytes) => { let s = ""; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
const toBytes = (text) => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const mapPhotos = (photos, change) => Object.fromEntries(Object.entries(photos || {}).map(([who, p]) => [who, p && { ...p, bytes: change(p.bytes) }]));

export async function exportBackup() {
  const records = (await listRecords()).map(r => ({ ...r, photos: mapPhotos(r.photos, toText) }));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(records)], { type: "application/json" }));
  link.download = `agreement-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

// Adds missing records; an existing record is replaced only by a newer copy.
export async function importBackup(file) {
  const records = JSON.parse(await file.text());
  if (!Array.isArray(records) || records.some(r => !r.id || !r.data)) throw new Error("This is not a backup file.");
  const saved = new Map((await listRecords()).map(r => [r.id, r.savedAt]));
  let count = 0;
  for (const r of records) {
    if (saved.get(r.id) >= r.savedAt) continue;
    await putRecord({ ...r, photos: mapPhotos(r.photos, toBytes) });
    count += 1;
  }
  return count;
}
