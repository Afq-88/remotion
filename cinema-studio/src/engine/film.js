import { GENRES } from './genres.js';
import { clone } from './util.js';
import { zlibSync, unzlibSync, strToU8, strFromU8 } from 'fflate';

let n = 0; const uid = () => `s${Date.now().toString(36)}${(n++).toString(36)}`;
const VERSE_FOR = { wedding: 'quran', engagement: 'gibran', birthday: 'joy', graduation: 'knowledge', baby: 'gift', gala: 'none' };

export function newFilm(over = {}) {
  const f = {
    v: 1, title: 'دعوة سارة وأحمد', occasion: 'wedding', genre: 'epic', format: '9:16', lang: 'ar', digits: 'arab', tone: 'formal', gender: 'f', hijri: true,
    a: { ar: 'سارة', en: 'Sara' }, b: { ar: 'أحمد', en: 'Ahmad' }, hosts: { ar: 'يتشرّف آل الصالح وآل العتيبي', en: 'The Al-Saleh & Al-Otaibi families' }, extra: { ar: '', en: '' },
    date: '2026-05-14', time: '20:00', venue: { ar: 'قاعة الراية', en: 'Al Raya Hall', cityAr: 'الكويت', cityEn: 'Kuwait', map: '' },
    verse: 'quran', verseText: { ar: '', src: '', en: '' }, closing: { ar: '', en: '' }, note: { ar: '', en: '' }, rsvp: { phone: '', by: '' },
    look: {}, score: { source: 'score', mood: 'regal', bpm: 64, key: 2, seed: 1, vol: 0.8, offset: 0 }, scenes: [], seed: 1,
  };
  Object.assign(f, over);
  if (!f.scenes.length) applyGenre(f, f.genre);
  return f;
}
/** apply a treatment: look, score and shot list (keeps the facts and any custom copy by scene kind) */
export function applyGenre(f, id, { keepScenes = false } = {}) {
  const G = GENRES[id]; f.genre = id;
  f.look = { ...clone(G.look), palette: {}, amp: f.look?.amp || '&' };
  if (f.look.letterbox === 'cinema' && f.format !== '16:9') f.look.letterbox = 'thin'; // 2.39 bars only make sense in widescreen
  f.score = { ...f.score, ...G.score };
  if (!keepScenes) {
    const old = Object.fromEntries((f.scenes || []).map((s) => [s.kind, s.text]));
    let list = G.scenes.map((s) => ({ ...s, id: uid(), text: old[s.kind] || {} }));
    if (f.verse === 'none') list = list.filter((s) => s.kind !== 'verse');
    f.scenes = list;
  }
  return f;
}
export function setOccasion(f, occ) { f.occasion = occ; f.verse = VERSE_FOR[occ]; const has = f.scenes.some((s) => s.kind === 'verse'); if (f.verse === 'none' && has) f.scenes = f.scenes.filter((s) => s.kind !== 'verse'); if (f.verse !== 'none' && !has) { const i = Math.max(1, f.scenes.findIndex((s) => s.kind === 'names')); f.scenes.splice(i, 0, { kind: 'verse', dur: 5, cam: 'still', tr: 'dip', fx: 'glow', id: uid(), text: {} }); } }
export const newScene = (kind) => ({ kind, dur: 5, cam: 'drift', tr: 'dissolve', fx: 'rise', id: uid(), text: {} });

/* share links carry the whole film (compressed) in the URL hash — no server needed */
const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export function encodeFilm(f) { const { title, ...rest } = f; return b64u(zlibSync(strToU8(JSON.stringify({ ...rest, title })), { level: 9 })); }
export function decodeFilm(s) { return JSON.parse(strFromU8(unzlibSync(unb64u(s)))); }
