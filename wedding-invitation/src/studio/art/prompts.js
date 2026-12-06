// Loads presets.json / prompt-templates.json (editable data files) and builds Midjourney prompts from them.
import { BASE } from '../../themes.js';
let cache = null;
export async function loadData() {
  if (cache) return cache;
  const get = async (n) => { const r = await fetch(`${BASE}data/${n}`, { cache: 'no-cache' }); if (!r.ok) throw new Error(n); return r.json(); };
  const [presets, templates] = await Promise.all([get('presets.json'), get('prompt-templates.json')]);
  return (cache = { presets, templates, slots: templates.slots, byId: Object.fromEntries(presets.presets.map((p) => [p.id, p])) });
}
/** "--sref" from whatever the host pasted: a code, several codes, an image URL, or the whole "--sref xyz" */
export function srefText(v) {
  const s = String(v || '').trim().replace(/^--sref\s*/i, '').replace(/\s+/g, ' ');
  return s ? `--sref ${s}` : '';
}
const clean = (s) => s.replace(/\{[a-zA-Z]+\}/g, '').replace(/\s+,/g, ',').replace(/,\s*,+/g, ',').replace(/ {2,}/g, ' ').replace(/,\s*(--)/g, ' $1').trim();
function vars({ D, preset, opts, sref, slot, iconIdx }) {
  const c = D.templates.common, o = D.presets.options;
  return {
    palette: preset.paletteNames, motifs: preset.motifs, mood: preset.mood_en, scene: preset.scene,
    venueType: o.venueTypes[opts.venueType]?.en || o.venueTypes.hall.en, audience: o.audiences[opts.audience]?.en || '',
    iconMotif: preset.iconMotifs?.[iconIdx] || '', aspect: slot?.aspect || '9:16', transparency: c.transparency, params: c.params, anchor: c.anchor, sref: srefText(sref),
  };
}
const fill = (tpl, v) => tpl.replace(/\{([a-zA-Z]+)\}/g, (_, k) => v[k] ?? '');
export function slotPrompt(D, preset, opts, sref, slot) {
  const iconIdx = /^icon-(\d)$/.test(slot.id) ? +slot.id.slice(5) - 1 : 0;
  const extra = [slot.no, preset.lockNo].filter(Boolean).join(', '), avoid = D.templates.common.avoid + (extra ? `, ${extra}` : '');
  return `${clean(fill(slot.template, vars({ D, preset, opts, sref, slot, iconIdx })))} ${avoid}`.replace(/ {2,}/g, ' ');
}
export function anchorPrompt(D, preset, opts) { return clean(fill(D.templates.anchorTemplate, vars({ D, preset, opts, sref: '', slot: { aspect: '9:16' }, iconIdx: 0 }))); }
export const MJ_URL = 'https://www.midjourney.com';
