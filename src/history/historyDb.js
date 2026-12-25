// STORAGE ONLY: saves agreements in this browser (IndexedDB). No server, no extra package.
function run(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("leave-license", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("agreements", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("agreements", mode);
      const request = action(tx.objectStore("agreements"));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export const listRecords = async () => (await run("readonly", s => s.getAll())).sort((a, b) => b.savedAt - a.savedAt);
export const putRecord = (record) => run("readwrite", s => s.put(record));
export const deleteRecord = (id) => run("readwrite", s => s.delete(id));

// Same tenant + flat + start date = same record (updated, not duplicated).
export function saveAgreement(data, photos) {
  const id = [data.licenseeName, data.propertyAddress, data.startDate].join("|").trim().toUpperCase();
  const keep = (p) => p ? { bytes: p.bytes, type: p.type, name: p.name } : null; // preview URL is not saved
  return putRecord({ id, savedAt: Date.now(), data, photos: { owner: keep(photos.owner), tenant: keep(photos.tenant) } });
}

// Turns saved photos back into the shape the form uses.
export function restorePhotos(saved = {}) {
  const make = (p) => p ? { ...p, url: URL.createObjectURL(new Blob([p.bytes], { type: `image/${p.type}` })) } : null;
  return { owner: make(saved.owner), tenant: make(saved.tenant) };
}
