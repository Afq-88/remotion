// "Design linter": content, guests and colour-contrast checks with plain-language advice.
const lum = (hex) => { const m = /^#?([\da-f]{6})$/i.exec(hex || ''); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); if (x == null || y == null) return null; const [hi, lo] = x > y ? [x, y] : [y, x]; return (hi + 0.05) / (lo + 0.05); };

const BASE = {
  watercolor: { paper: '#faf3f0', ink: '#5b3f45', inkSoft: '#7d5d62', gold: '#9d7660', dark: '#2b1d27', darkInk: '#f6e7df' },
  impasto: { paper: '#f3eef0', ink: '#26324d', inkSoft: '#4f5a78', gold: '#9a5f38', dark: '#1c2420', darkInk: '#e8ecea' },
  mediterranean: { paper: '#f8f3ea', ink: '#34345c', inkSoft: '#5d5a82', gold: '#b08d4e', dark: '#0f2a27', darkInk: '#f4ead6' },
  'kuwaiti-heritage': { paper: '#f5ecda', ink: '#4a1a24', inkSoft: '#7a4a4f', gold: '#a87a2c', dark: '#0c1530', darkInk: '#f7e9c8' },
  garden: { paper: '#f6f8ef', ink: '#2f4a3c', inkSoft: '#5b7566', gold: '#b3925a', dark: '#11271d', darkInk: '#f1efdc' },
  'royal-night': { paper: '#121a3d', ink: '#f2e6c4', inkSoft: '#c9bd98', gold: '#d9b86a', dark: '#070b22', darkInk: '#f6e9c6' },
};
export function runChecks(d) {
  const out = [], add = (level, area, msg, tab) => out.push({ level, area, msg, tab });
  const L = (v) => (v && typeof v === 'object' ? v : { ar: v, en: v });
  const langs = d.lang || ['ar'];
  // identity
  if (!d.couple.brideAr && langs.includes('ar')) add('err', 'الأساسيات', 'الاسم بالعربي غير مكتوب', 'basics');
  if (!d.couple.bride && langs.includes('en')) add('warn', 'الأساسيات', 'الاسم بالإنجليزي فارغ (النسخة الإنجليزية ستظهر بدون اسم)', 'basics');
  if (!/^[a-z0-9-]+$/.test(d.slug || '')) add('err', 'الأساسيات', 'رابط الدعوة (slug) يجب أن يكون أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط', 'basics');
  const t = Date.parse(d.date);
  if (Number.isNaN(t)) add('err', 'الأساسيات', 'التاريخ غير صالح', 'basics'); else if (t < Date.now()) add('warn', 'الأساسيات', 'تاريخ المناسبة في الماضي — سيظهر العدّاد «شكراً لأنكم شاركتونا».', 'basics');
  if (d.rsvp?.deadline && !Number.isNaN(t) && Date.parse(d.rsvp.deadline) > t) add('warn', 'الردود', 'آخر موعد للرد بعد موعد المناسبة', 'rsvp');
  // content
  const sec = d.sections || [];
  const emptyAr = (v) => langs.includes('ar') && !(L(v).ar || '').trim(), emptyEn = (v) => langs.includes('en') && !(L(v).en || '').trim();
  if (sec.includes('story')) (d.story || []).forEach((c, i) => {
    if (emptyAr(c.text)) add('warn', 'القصة', `الفصل ${i + 1}: النص العربي فارغ`, 'content');
    if (emptyEn(c.text) && langs.length > 1) add('info', 'القصة', `الفصل ${i + 1}: النص الإنجليزي فارغ`, 'content');
    if ((L(c.text).ar || '').length > 320) add('info', 'القصة', `الفصل ${i + 1}: النص طويل — الأفضل أقل من ٣٠٠ حرف للجوال`, 'content');
  });
  if (!(d.venues || []).length) add('err', 'القاعات', 'لا توجد قاعة — الضيوف يحتاجون المكان', 'content');
  (d.venues || []).forEach((v, i) => {
    if (emptyAr(v.name)) add('err', 'القاعات', `القاعة ${i + 1}: الاسم العربي فارغ`, 'content');
    if (!/^https?:\/\//.test(v.mapsUrl || '')) add('warn', 'القاعات', `القاعة ${i + 1}: رابط الخريطة غير صالح`, 'content');
  });
  const times = (d.schedule || []).map((s) => s.time);
  if (times.some((x, i) => i && x < times[i - 1])) add('info', 'البرنامج', 'ترتيب أوقات البرنامج غير تصاعدي (تجاوز منتصف الليل؟ تأكد أنه مقصود)', 'content');
  // guests
  const g = Object.entries(d.guests || {}), aud = new Set((d.venues || []).map((v) => v.audience));
  const names = g.map(([, x]) => (x.name || '').trim().toLowerCase()), dup = names.filter((n, i) => n && names.indexOf(n) !== i);
  if (dup.length) add('warn', 'الضيوف', `أسماء مكررة: ${[...new Set(dup)].join('، ')}`, 'guests');
  g.forEach(([k, x]) => {
    if (!(x.seats > 0)) add('err', 'الضيوف', `«${x.name || k}»: عدد المقاعد يجب أن يكون ١ أو أكثر`, 'guests');
    if (x.audience !== 'all' && !aud.has(x.audience) && !aud.has('all')) add('err', 'الضيوف', `«${x.name || k}» فئته ${x.audience} لكن لا توجد قاعة لهذه الفئة`, 'guests');
  });
  if (!g.length) add('info', 'الضيوف', 'لا توجد قائمة ضيوف: الدعوة ستعمل بروابط عامة (بدون ترحيب باسم الضيف).', 'guests');
  // rsvp / share
  if (sec.includes('rsvp') && (!d.rsvp?.endpoint || d.rsvp.endpoint.includes('GOOGLE_APPS_SCRIPT_URL'))) add('warn', 'الردود', 'رابط Google Apps Script غير مضبوط — الردود لن تُحفظ (وضع تجريبي).', 'rsvp');
  if (!d.og?.title) add('info', 'المشاركة', 'عنوان معاينة واتساب فارغ — سيظهر اسم الرابط فقط.', 'export');
  if (!d.og?.description) add('info', 'المشاركة', 'وصف معاينة واتساب فارغ.', 'export');
  // contrast (palette overrides on top of theme defaults)
  const b = { ...(BASE[d.theme] || BASE.mediterranean), ...Object.fromEntries(Object.entries(d.palette || {}).filter(([, v]) => v)) };
  const chk = (fg, bg, min, label, tab = 'look') => { const r = contrast(fg, bg); if (r != null && r < min) add(r < min * 0.75 ? 'err' : 'warn', 'التباين', `${label}: نسبة التباين ${r.toFixed(1)} (المطلوب ≥ ${min})`, tab); };
  chk(b.ink, b.paper, 4.5, 'النص على الخلفية'); chk(b.inkSoft, b.paper, 4.5, 'النص الخافت على الخلفية'); chk(b.gold, b.paper, 3, 'الذهبي على الخلفية (عناوين فرعية)');
  chk(b.darkInk, b.dark, 4.5, 'النص الفاتح على القسم الداكن');
  return out;
}
