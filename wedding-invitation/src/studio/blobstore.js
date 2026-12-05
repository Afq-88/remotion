// Tiny IndexedDB wrapper for the host's own music files (too big for localStorage). Falls back to memory when IDB is blocked.
const mem = new Map();
const open = () => new Promise((res, rej) => {
  try { const r = indexedDB.open('invitation-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('music'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); }
});
const run = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('music', mode), q = fn(t.objectStore('music')); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); }); };
export async function putMusic(id, blob, name) { mem.set(id, { blob, name }); try { await run('readwrite', (s) => s.put({ blob, name }, id)); return true; } catch { return false; } }
export async function getMusic(id) { if (mem.has(id)) return mem.get(id); try { const v = await run('readonly', (s) => s.get(id)); if (v) mem.set(id, v); return v || null; } catch { return null; } }
export async function delMusic(id) { mem.delete(id); try { await run('readwrite', (s) => s.delete(id)); } catch { /* ignore */ } }
