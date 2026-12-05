// Sample seed data: fills every slot with placeholders drawn from the built-in artwork, so the whole wizard can be clicked
// through (and tested) without a single Midjourney image. Placeholders are marked `seed: true` and the quality check says so.
import { BASE } from '../../themes.js';
import { ICONS } from '../../lib/icons.js';
import { encode } from './imgproc.js';

const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cover = (x, img, W, H) => { const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); };
const svgImg = (svg) => load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
const ICON_BY_PRESET = { 'kuwaiti-heritage': ['dallah', 'bukhoor', 'bouquet', 'dinner', 'oud', 'sparkler', 'moon', 'date'] };
const ICON_DEFAULT = ['toast', 'cake', 'bouquet', 'dinner', 'shoes', 'sparkler', 'moon', 'card'];

export async function seedRecords(preset, onProgress = () => {}) {
  const th = preset.baseTheme, P = preset.appPalette, out = {}, t0 = Date.now();
  const rec = async (slot, canvas, transparent) => { const blob = await encode(canvas, transparent); out[slot] = { blob, w: canvas.width, h: canvas.height, bytes: blob.size, transparent, bg: 'none', seed: true, at: t0 }; onProgress(slot); };
  const [sky, scene, fore, clouds, frame, venue] = await Promise.all(['hero-sky', 'hero-scene', 'hero-fore', 'clouds', 'frame', 'venue'].map((n) => load(`${BASE}themes/${th}/${n}.svg`)));
  let c = cv(1000, 1778), x = c.getContext('2d'); for (const i of [sky, scene, fore]) cover(x, i, 1000, 1778); await rec('hero', c, false);
  // envelope: paper with a fine fold line
  c = cv(900, 1062); x = c.getContext('2d'); let g = x.createLinearGradient(0, 0, 0, 1062); g.addColorStop(0, P.envA); g.addColorStop(1, P.envB); x.fillStyle = g; x.fillRect(0, 0, 900, 1062);
  x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 1062); x.lineTo(450, 560); x.lineTo(900, 1062); x.stroke(); await rec('envelope', c, false);
  // flap: downward triangle on transparent
  c = cv(900, 600); x = c.getContext('2d'); g = x.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, P.envA); g.addColorStop(1, P.envB); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(900, 0); x.lineTo(450, 600); x.closePath(); x.fill(); await rec('flap', c, true);
  // ribbon
  c = cv(900, 180); x = c.getContext('2d'); g = x.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, P.ribbon1); g.addColorStop(1, P.ribbon2); x.fillStyle = g; x.fillRect(0, 0, 900, 180); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 14, 900, 10); await rec('ribbon', c, true);
  c = cv(750, 1000); x = c.getContext('2d'); x.drawImage(frame, 0, 0, 750, 1000); await rec('frame', c, true);
  c = cv(1400, 788); x = c.getContext('2d'); cover(x, clouds, 1400, 788); await rec('clouds', c, false);
  c = cv(1000, 1778); x = c.getContext('2d'); cover(x, venue, 1000, 1778); await rec('venue-dark', c, false);
  const names = ICON_BY_PRESET[preset.id] || ICON_DEFAULT;
  for (let i = 0; i < 8; i++) {
    const svg = ICONS[names[i]] || ICONS.moon, style = `<style>.c1{fill:${P.ic1}}.c2{fill:${P.ic2}}.c3{fill:${P.ic3}}.c4{fill:${P.ic4}}</style>`;
    const img = await svgImg(svg.replace('class="icon"', 'xmlns="http://www.w3.org/2000/svg" width="512" height="512"').replace(/(<svg[^>]*>)/, `$1${style}`));
    c = cv(512, 512); c.getContext('2d').drawImage(img, 0, 0, 512, 512); await rec(`icon-${i + 1}`, c, true);
  }
  return out;
}
