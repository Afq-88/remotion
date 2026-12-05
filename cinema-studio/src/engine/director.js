// The director's review: concrete, film-language rules with one-click fixes.
import { sceneLines, OCCASIONS } from './script.js';
import { palette } from './render.js';
import { GENRES } from './genres.js';
import { contrast, lum, mixHex } from './util.js';
import { newScene } from './film.js';

const WORDS_PER_SEC = 4; // comfortable reading speed for display copy
export function review(film, fit = []) {
  const out = [], P = palette(film), sc = film.scenes, total = sc.reduce((s, x) => s + x.dur, 0), add = (sev, title, why, fix) => out.push({ sev, title, why, fix });
  // 1. length for the destination
  if (total > 45) add(2, `الفيلم طويل (${Math.round(total)} ث)`, 'الانتباه على السوشال يهبط بعد ٣٠–٤٠ ثانية. اختصر اللقطات المساندة واترك الأسماء أطول لقطة.', { kind: 'trim' });
  else if (total < 18) add(1, `الفيلم قصير (${Math.round(total)} ث)`, 'أقل من ١٨ ثانية لا يكفي لقراءة الموعد والمكان بارتياح.', { kind: 'extend' });
  // 2. reading time per shot
  sc.forEach((s, i) => {
    const words = Math.round(sceneLines(film, s).reduce((n, l) => n + (l.text ? l.text.split(/\s+/).length * (['small', 'label', 'echo', 'big'].includes(l.role) ? 0.5 : 1) : 0), 0)), need = 1.2 + words / WORDS_PER_SEC + (s.kind === 'names' ? 2 : 0.4);
    if (s.dur + 0.2 < need) add(2, `اللقطة ${i + 1} لا تكفي للقراءة`, `فيها ${words} كلمة تحتاج ~${need.toFixed(1)} ث مع زمن الظهور، ومدتها ${s.dur} ث.`, { kind: 'dur', id: s.id, v: Math.ceil(need * 2) / 2 });
  });
  // 3. the names must be the hero beat
  const nm = sc.find((s) => s.kind === 'names'), longest = Math.max(...sc.map((s) => s.dur));
  if (!nm) add(3, 'لا توجد لقطة للأسماء', 'الأسماء هي ذروة الفيلم.', { kind: 'addScene', v: 'names' });
  else if (nm.dur < longest) add(1, 'الأسماء ليست أطول لقطة', 'الذروة تستحق أطول وقفة؛ هكذا يشعر المشاهد أنها اللحظة الأهم.', { kind: 'dur', id: nm.id, v: longest + 0.5 });
  if (nm && sc.indexOf(nm) > Math.ceil(sc.length / 2)) add(1, 'الذروة متأخرة', 'ضع الأسماء في الثلث الأول أو منتصف الفيلم قبل أن يمل المشاهد.', null);
  // 4. rhythm & grammar
  const durs = new Set(sc.map((s) => s.dur)); if (sc.length > 3 && durs.size === 1) add(1, 'إيقاع رتيب', 'كل اللقطات بنفس المدة؛ نوّع (قصيرة/طويلة) ليصير للفيلم نبض.', null);
  for (let i = 1; i < sc.length; i++) if (sc[i].cam === sc[i - 1].cam && sc[i].cam !== 'still') { add(1, `حركة كاميرا مكررة في اللقطتين ${i} و${i + 1}`, 'تكرار نفس الحركة متتالياً يُفقدها أثرها. بدّل الثانية.', { kind: 'cam', id: sc[i].id }); break; }
  const trs = new Set(sc.slice(1).map((s) => s.tr)); if (trs.size > 3) add(1, 'انتقالات كثيرة الأنواع', 'المخرجون يكتفون بنوعين أو ثلاثة: واحد أساسي، وواحد للحظة الذروة.', { kind: 'tr' });
  if (nm && !['flash', 'dip'].includes(nm.tr) && sc.indexOf(nm) > 0) add(0, 'الدخول إلى الأسماء عادي', 'وميض ضوء أو إظلام قبل الأسماء يصنع لحظة "الكشف".', { kind: 'set', id: nm.id, k: 'tr', v: 'flash' });
  if (sc[sc.length - 1]?.cam !== 'pull') add(0, 'الختام بلا انسحاب', 'لقطة انسحاب (Pull out) في النهاية تعطي إحساس "الخاتمة" بالفطرة.', { kind: 'set', id: sc[sc.length - 1].id, k: 'cam', v: 'pull' });
  // 5. legibility
  const sc0 = GENRES[film.genre]?.scrim || 0, c = contrast(P.ink, sc0 ? mixHex(P.sky2, P.shadow || '#000000', sc0 * 1.4) : P.sky2); if (c < 3) add(2, 'تباين النص ضعيف', `تباين النص مع الخلفية ${c.toFixed(1)}:1 — المطلوب ٣:١ على الأقل للنصوص الكبيرة.`, { kind: 'ink', v: lum(P.sky2) > 0.4 ? '#2b2024' : '#fff8ec' });
  fit.filter((f) => f.fit < 0.8).forEach((f) => { const i = sc.findIndex((s) => s.id === f.id); add(1, `نص اللقطة ${i + 1} صُغّر ليتسع`, 'النص طويل للإطار، فصُغّر تلقائياً. اختصره أو قسّمه على لقطتين.', null); });
  // 6. completeness
  if (!film.date) add(3, 'لا يوجد تاريخ', '', null);
  if (!(film.venue?.ar || film.venue?.en)) add(2, 'لا يوجد مكان', '', null);
  if (!film.rsvp?.phone) add(0, 'لا يوجد رقم للتأكيد', 'رقم واتساب في الختام يرفع نسبة الردود بشكل كبير.', null);
  if (OCCASIONS[film.occasion]?.pair && !(film.b?.ar || film.b?.en)) add(2, 'الاسم الثاني ناقص', '', null);
  // 7. format advice
  if (film.format === '16:9' && film.look?.letterbox === 'off') add(0, 'جرّب إطار السينما ٢.٣٩', 'في الشاشة العريضة، الأشرطة السوداء تمنح إحساس قاعة السينما فوراً.', { kind: 'look', k: 'letterbox', v: 'cinema' });
  if (film.format === '9:16' && film.look?.letterbox === 'cinema') add(0, 'إطار السينما في الستوري', 'في الطولي يقلل الإطار مساحة النص؛ "إطار رفيع" أنسب.', { kind: 'look', k: 'letterbox', v: 'thin' });
  const score = Math.max(0, 100 - out.reduce((s, x) => s + [2, 6, 12, 25][x.sev], 0));
  return { score, items: out.sort((a, b) => b.sev - a.sev), total, genre: GENRES[film.genre] };
}

export function applyFix(film, fix) {
  const sc = film.scenes, find = (id) => sc.find((s) => s.id === id);
  const CAMS = ['push', 'panL', 'drift', 'panR', 'crane'];
  switch (fix.kind) {
    case 'dur': find(fix.id).dur = fix.v; break;
    case 'set': find(fix.id)[fix.k] = fix.v; break;
    case 'cam': { const s = find(fix.id), i = sc.indexOf(s), prev = sc[i - 1]?.cam; s.cam = CAMS.find((c) => c !== prev && c !== s.cam); break; }
    case 'tr': sc.forEach((s) => { s.tr = s.kind === 'names' ? 'flash' : s.tr === 'dip' ? 'dip' : 'dissolve'; }); break;
    case 'trim': sc.forEach((s) => { if (s.kind !== 'names') s.dur = Math.max(4, s.dur - 1); }); break;
    case 'extend': sc.forEach((s) => { s.dur += 1; }); break;
    case 'ink': film.look.palette = { ...film.look.palette, ink: fix.v, ink2: fix.v }; break;
    case 'look': film.look[fix.k] = fix.v; break;
    case 'addScene': sc.splice(1, 0, newScene(fix.v)); break;
    default: break;
  }
}
