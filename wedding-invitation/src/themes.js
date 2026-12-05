// Asset manifest per theme. After swapping in your Midjourney/Nano Banana paintings
// (same file names) set ext to 'webp'.
export const THEMES = {
  mediterranean: {
    ext: 'svg',
    meta: '#f6efe3',
    seal: { symbol: 'initials' },
    ribbon: ['#ffffff', '#efe8f7'],
    envelope: ['#fbf6ec', '#efe4d3'],
    defaultIcon: 'toast',
  },
  garden: { ext: 'svg', meta: '#f3f6ec', seal: { symbol: 'initials' }, ribbon: ['#f4c6b4', '#e0a08a'], envelope: ['#fbf8ee', '#ece6d2'], defaultIcon: 'bouquet' },
  'royal-night': { ext: 'svg', meta: '#10173a', seal: { symbol: 'initials' }, ribbon: ['#d9b86a', '#a8863a'], envelope: ['#1c2550', '#10173a'], defaultIcon: 'moon' },
  watercolor: { ext: 'svg', meta: '#faf3f0', seal: { symbol: 'initials' }, ribbon: ['#e6b8b8', '#cf9a9d'], envelope: ['#fdf8f5', '#efddd8'], defaultIcon: 'bouquet' },
  impasto: { ext: 'svg', meta: '#f3eef0', seal: { symbol: 'initials' }, ribbon: ['#ffffff', '#dcd5e6'], envelope: ['#f4efe7', '#e1d9cc'], defaultIcon: 'toast' },
  'kuwaiti-heritage': {
    ext: 'svg',
    meta: '#f1e4cc',
    seal: { symbol: 'initials' },
    ribbon: ['#8e1f33', '#6a1424'],
    envelope: ['#f7ecd6', '#e8d5b0'],
    defaultIcon: 'dallah',
  },
};
export const BASE = import.meta.env.BASE_URL;
let OVERRIDES = {};
/** custom artwork: { 'hero-sky': 'custom/sky.webp' | data: URL, ... } */
export const setAssets = (o) => { OVERRIDES = o || {}; };
const PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; // 1×1 transparent
const url = (o) => (/^(data:|blob:|https?:)/.test(o) ? o : BASE + o.replace(/^\//, ''));
/** optional painted slot (envelope, flap, ribbon, icon-1..8): a URL when the host uploaded one, else null → built-in CSS/SVG drawing */
export const custom = (name) => (OVERRIDES[name] ? url(OVERRIDES[name]) : null);
/** `hero` is one finished cover painting: it becomes the sky and the separate scene/foreground layers step aside */
export const asset = (theme, name) => {
  const H = OVERRIDES.hero;
  if (OVERRIDES[name]) return url(OVERRIDES[name]);
  if (H && name === 'hero-sky') return url(H);
  if (H && (name === 'hero-scene' || name === 'hero-fore')) return PX;
  if (name === 'venue' && OVERRIDES['venue-dark']) return url(OVERRIDES['venue-dark']);
  return `${BASE}themes/${theme}/${name}.${(THEMES[theme] || THEMES.mediterranean).ext}`;
};
