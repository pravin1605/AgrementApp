// Keeps the form (and the two photos) in this device's browser storage, so a refresh, a closed tab or a phone
// that restarts the app does not lose the typed details. Nothing is sent to any server.
const KEY = "leave-license-draft-v1";

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function base64ToBytes(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function loadDraft() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const photos = {};
    for (const who of ["owner", "tenant"]) {
      const p = saved.photos?.[who];
      if (p?.b64) {
        const bytes = base64ToBytes(p.b64);
        photos[who] = { bytes, type: p.type || "jpeg", name: p.name || "", url: URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" })) };
      } else photos[who] = null;
    }
    return { data: saved.data || {}, active: saved.active, photos };
  } catch { return null; }
}

export function saveDraft({ data, active, photos }) {
  try {
    const stored = {};
    for (const who of ["owner", "tenant"]) {
      const p = photos?.[who];
      stored[who] = p?.bytes ? { b64: bytesToBase64(p.bytes), type: p.type, name: p.name } : null;
    }
    localStorage.setItem(KEY, JSON.stringify({ v: 1, data, active, photos: stored, savedAt: Date.now() }));
    return true;
  } catch { return false; } // storage full / blocked (private mode)
}

export function clearDraft() {
  try { localStorage.removeItem(KEY); } catch { /* ignored */ }
}
