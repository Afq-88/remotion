// Uploaded music lives in IndexedDB (too big for localStorage), keyed by project id.
const open = () => new Promise((res, rej) => { const r = indexedDB.open('cinema-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('tracks'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('tracks', mode), q = fn(t.objectStore('tracks')); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); }); };
export const saveTrack = (id, file) => tx('readwrite', (s) => s.put(file, String(id)));
export const loadTrack = (id) => tx('readonly', (s) => s.get(String(id)));
export const dropTrack = (id) => tx('readwrite', (s) => s.delete(String(id)));
