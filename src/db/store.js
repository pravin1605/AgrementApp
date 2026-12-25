// Saves properties and contacts. A separate database, so your agreement History is not touched.
function run(name, mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("realestate", 2);
    open.onupgradeneeded = () => ["properties", "contacts", "charges", "visits", "drafts"].forEach(s => open.result.objectStoreNames.contains(s) || open.result.createObjectStore(s, { keyPath: "id" }));
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction(name, mode);
      const request = action(tx.objectStore(name));
      tx.oncomplete = () => { open.result.close(); resolve(request.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}
export const getAll = (name) => run(name, "readonly", s => s.getAll());
export const save = (name, item) => run(name, "readwrite", s => s.put({ ...item, id: item.id || crypto.randomUUID() }));
export const remove = (name, id) => run(name, "readwrite", s => s.delete(id));
