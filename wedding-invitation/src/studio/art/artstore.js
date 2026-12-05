// Artwork storage: IndexedDB (images are far too big for localStorage). If IndexedDB is blocked (Safari private mode)
// everything keeps working from memory for the session and `persistent` is false so the UI can warn the host.
// Stores:  art    key "<projectId>/<slot>" → { blob, w, h, bytes, transparent, bg, orig?: Blob, at }
//          themes key "<themeId>"          → { id, name, at, presetId, sref, opts, appPalette, baseTheme, slots:{slot:{blob,w,h,bytes,transparent}}, thumb }
const MEM = { art: new Map(), themes: new Map() };
export const state = { persistent: true, error: '' };
let dbp;
function open() {
  return (dbp ||= new Promise((res, rej) => {
    try {
      const r = indexedDB.open('invitation-art', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('art'); r.result.createObjectStore('themes'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
    } catch (e) { rej(e); }
  }).catch((e) => { state.persistent = false; state.error = String(e?.message || e); return null; }));
}
async function run(store, mode, fn) {
  const db = await open(); if (!db) return undefined;
  try { return await new Promise((res, rej) => { const t = db.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
  catch (e) { state.persistent = false; state.error = String(e?.message || e); return undefined; }
}
const range = (pid) => IDBKeyRange.bound(`${pid}/`, `${pid}/￿`);

export async function putArt(pid, slot, rec) { const k = `${pid}/${slot}`; MEM.art.set(k, rec); await run('art', 'readwrite', (s) => s.put(rec, k)); return rec; }
export async function getArt(pid, slot) { const k = `${pid}/${slot}`; if (MEM.art.has(k)) return MEM.art.get(k); const v = await run('art', 'readonly', (s) => s.get(k)); if (v) MEM.art.set(k, v); return v || null; }
export async function delArt(pid, slot) { const k = `${pid}/${slot}`; MEM.art.delete(k); await run('art', 'readwrite', (s) => s.delete(k)); }
export async function listArt(pid) {
  const out = {}, pre = `${pid}/`;
  for (const [k, v] of MEM.art) if (k.startsWith(pre)) out[k.slice(pre.length)] = v;
  const keys = await run('art', 'readonly', (s) => s.getAllKeys(range(pid))), vals = await run('art', 'readonly', (s) => s.getAll(range(pid)));
  (keys || []).forEach((k, i) => { const slot = String(k).slice(pre.length); if (!out[slot]) { out[slot] = vals[i]; MEM.art.set(k, vals[i]); } });
  return out;
}
export async function copyArt(from, to) { const all = await listArt(from); for (const [slot, rec] of Object.entries(all)) await putArt(to, slot, { ...rec }); }
export async function clearArt(pid) { const all = await listArt(pid); for (const slot of Object.keys(all)) await delArt(pid, slot); }

export async function putTheme(t) { MEM.themes.set(t.id, t); await run('themes', 'readwrite', (s) => s.put(t, t.id)); return t; }
export async function delTheme(id) { MEM.themes.delete(id); await run('themes', 'readwrite', (s) => s.delete(id)); }
export async function listThemes() {
  const vals = (await run('themes', 'readonly', (s) => s.getAll())) || [], m = new Map();
  vals.forEach((v) => m.set(v.id, v)); for (const [k, v] of MEM.themes) m.set(k, v);
  return [...m.values()].sort((a, b) => b.at - a.at);
}

/* ---- runtime object-URL cache so the preview iframe and the UI can show blobs ---- */
const URLS = new Map();
export function urlFor(pid, slot, rec) {
  const k = `${pid}/${slot}`; if (!rec) { const old = URLS.get(k); if (old) { URL.revokeObjectURL(old.url); URLS.delete(k); } return null; }
  const old = URLS.get(k); if (old && old.rec === rec) return old.url; if (old) URL.revokeObjectURL(old.url);
  const url = URL.createObjectURL(rec.blob); URLS.set(k, { url, rec }); return url;
}
/** sync: a copy of the invitation data with every `idb:` reference swapped for its object URL (unknown refs dropped) */
export function resolveRefs(d, pid) {
  const out = JSON.parse(JSON.stringify(d)); if (!out.assets) return out;
  for (const [k, v] of Object.entries(out.assets)) {
    if (typeof v === 'string' && v.startsWith('idb:')) { const u = URLS.get(`${pid}/${v.slice(4)}`); if (u) out.assets[k] = u.url; else delete out.assets[k]; }
  }
  return out;
}
export const blobToDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
/** async: a project copy whose `idb:` refs became data: URLs (so publishable()/exportSite()/renderCard() work unchanged) */
export async function materialize(project) {
  const p = JSON.parse(JSON.stringify(project)), A = p.data.assets || {};
  for (const [k, v] of Object.entries(A)) if (typeof v === 'string' && v.startsWith('idb:')) { const rec = await getArt(project.id, v.slice(4)); if (rec) A[k] = await blobToDataUrl(rec.blob); else delete A[k]; }
  return p;
}
