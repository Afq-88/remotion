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
export const asset = (theme, name) => `${BASE}themes/${theme}/${name}.${THEMES[theme].ext}`;
