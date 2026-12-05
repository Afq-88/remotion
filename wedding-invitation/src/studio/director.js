// "Art Director": the studio's design brain. It knows colour theory, type pairing, motion language and
// copywriting rules, reviews the invitation like a senior designer and offers fixes that apply in one click.
import { THEME_DEFAULTS, SINGLE_HOST, PALETTES } from './presets.js';
import { contrast } from './checks.js';
import { MOTION, motionOf, heroBudget, EVENT_MOTION } from '../motion.js';

/* ------------------------------------------------------------------ colour maths */
export const hex2hsl = (hex) => {
  const n = parseInt((hex || '#000000').slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
  return [h, s * 100, l * 100];
};
export const hsl2hex = (h, s, l) => {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
};
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/** nudge lightness until `fg` reaches `min` contrast on `bg` (direction chosen by background lightness) */
export function ensure(fg, bg, min) {
  if (contrast(fg, bg) >= min) return fg;
  const [h, s, l0] = hex2hsl(fg), dark = hex2hsl(bg)[2] > 50; let l = l0;
  for (let i = 0; i < 60; i++) { l += dark ? -1.5 : 1.5; const c = hsl2hex(h, s, Math.max(0, Math.min(100, l))); if (contrast(c, bg) >= min) return c; }
  return dark ? '#000000' : '#ffffff';
}

/* ------------------------------------------------------------------ palette generator (60 · 30 · 10) */
export const SCHEMES = [
  ['analogous', 'متجاورة', 'ألوان متجاورة على العجلة — الأكثر هدوءاً ورومانسية', [0, 28, -28]],
  ['complementary', 'متقابلة', 'لون وضده — تباين قوي وحيوية، استخدمها بجرعة صغيرة', [0, 180, 30]],
  ['split', 'متقابلة مجزّأة', 'تباين لطيف بدون حدّة المتقابلة', [0, 150, 210]],
  ['triad', 'ثلاثية', 'ثلاثة ألوان متباعدة — احتفالية ومرحة', [0, 120, 240]],
  ['mono', 'أحادية', 'درجات لون واحد — فخامة ونقاء', [0, 0, 0]],
];
/** full palette patch from one brand colour. mood: light paper or dark (royal) paper */
export function buildPalette(base, scheme = 'analogous', mood = 'light') {
  const [h, s0] = hex2hsl(base), s = Math.max(18, Math.min(70, s0)), sc = SCHEMES.find((x) => x[0] === scheme) || SCHEMES[0], H = sc[3].map((o) => h + o);
  const gold = hsl2hex(40, 48, 44), darkMode = mood === 'dark';
  const paper = darkMode ? hsl2hex(h, 38, 14) : hsl2hex(h, 34, 96), paper2 = darkMode ? hsl2hex(h, 40, 9) : hsl2hex(h, 30, 90);
  const ink = ensure(darkMode ? hsl2hex(h, 40, 88) : hsl2hex(h, 36, 20), paper, 8), inkSoft = ensure(darkMode ? hsl2hex(h, 25, 72) : hsl2hex(h, 22, 40), paper, 4.8);
  const accent = hsl2hex(H[0], s, darkMode ? 66 : 70), darkBg = hsl2hex(h, 42, darkMode ? 6 : 11);
  const goldOnPaper = darkMode ? hsl2hex(42, 55, 62) : ensure(gold, paper, 3.1);
  return {
    paper, paper2, ink, inkSoft, accent, gold: goldOnPaper, heroInk: ink,
    dark: darkBg, darkInk: ensure(hsl2hex(44, 55, 90), darkBg, 9),
    ic1: hsl2hex(H[1], Math.min(s + 8, 70), 68), ic2: hsl2hex(H[2], s, 58), ic3: hsl2hex(42, 58, 62), ic4: hsl2hex(H[0], Math.max(s - 12, 18), 82),
    envA: darkMode ? hsl2hex(h, 34, 20) : hsl2hex(h, 40, 98), envB: darkMode ? hsl2hex(h, 36, 12) : hsl2hex(h, 28, 88),
    ribbon1: darkMode ? goldOnPaper : hsl2hex(H[0], s, 62), ribbon2: darkMode ? hsl2hex(42, 50, 42) : hsl2hex(H[0], s, 42),
  };
}

/* ------------------------------------------------------------------ type pairings */
export const PAIRINGS = {
  regal: { name: 'ملكي كلاسيكي', fonts: { namesAr: 'Amiri', bodyAr: 'IBM Plex Sans Arabic', namesEn: 'Cinzel', bodyEn: 'EB Garamond' }, why: 'خط نسخ عريق للأسماء مع كابيتال رومانية (Cinzel) — تباين واضح بين العنوان والنص يعطي هيبة.' },
  romantic: { name: 'رومانسي انسيابي', fonts: { namesAr: 'Aref Ruqaa', bodyAr: 'Noto Naskh Arabic', namesEn: 'Great Vibes', bodyEn: 'Cormorant Garamond' }, why: 'رقعة/مخطوط للأسماء مع نص هادئ؛ الخط المنحني (script) للأسماء فقط والنص بسيط ليبقى مقروءاً.' },
  heritage: { name: 'تراثي أصيل', fonts: { namesAr: 'Reem Kufi', bodyAr: 'Tajawal', namesEn: 'Playfair Display', bodyEn: 'EB Garamond' }, why: 'كوفي هندسي يستدعي الزخرفة الإسلامية مع Playfair عالي التباين للأسماء الإنجليزية.' },
  modern: { name: 'عصري نظيف', fonts: { namesAr: 'Reem Kufi', bodyAr: 'IBM Plex Sans Arabic', namesEn: 'Italiana', bodyEn: 'Cormorant Garamond' }, why: 'خطوط خفيفة وواسعة المسافات؛ مساحة بيضاء كبيرة تعطي طابع المجلات الفاخرة.' },
  playful: { name: 'مبهج حيوي', fonts: { namesAr: 'Lalezar', bodyAr: 'Tajawal', namesEn: 'Playfair Display', bodyEn: 'Cormorant Garamond' }, why: 'عنوان ثقيل (Lalezar) ينبض بالحياة للأعياد والمواليد، مع نص خفيف لتوازن الوزن.' },
};
const DISPLAY_ONLY = new Set(['Great Vibes', 'Lalezar', 'Katibeh', 'Aref Ruqaa', 'Cinzel', 'Italiana']); // never use for paragraphs

/* ------------------------------------------------------------------ directions (full art-direction packages) */
const byName = (n) => PALETTES.find((p) => p.name === n)?.v || {};
export const DIRECTIONS = [
  { id: 'royal', name: 'الفخامة الملكية', tone: 'formal', theme: 'royal-night', palette: () => ({}), pairing: 'regal', motion: 'grand', events: { wedding: 3, engagement: 2 }, brief: 'كحلي عميق وذهب، حركة بطيئة مهيبة. للقاعات الكبيرة والمناسبات الرسمية.' },
  { id: 'heritage', name: 'التراث الدافئ', tone: 'warm', theme: 'kuwaiti-heritage', palette: () => byName('بورجوندي وذهب'), pairing: 'heritage', motion: 'grand', events: { wedding: 3, engagement: 2, graduation: 1 }, brief: 'بورجوندي وذهب وخط كوفي؛ دفء الديوانية وروح الخليج.' },
  { id: 'romance', name: 'الرومانسية الناعمة', tone: 'warm', theme: 'mediterranean', palette: () => byName('وردي بودرة وذهب'), pairing: 'romantic', motion: 'silk', events: { wedding: 3, engagement: 3, baby: 1 }, brief: 'وردي بودرة وذهب هادئ مع خط مخطوط وحركة حرير.' },
  { id: 'garden', name: 'حديقة الربيع', tone: 'warm', theme: 'garden', palette: () => byName('زمردي وكريمي'), pairing: 'romantic', motion: 'silk', events: { wedding: 2, engagement: 2, baby: 2, birthday: 1 }, brief: 'أخضر زمردي وكريمي؛ نفَس طبيعي منعش لنهارات الربيع.' },
  { id: 'minimal', name: 'العصرية البسيطة', tone: 'formal', theme: 'mediterranean', palette: () => byName('رمادي أنيق'), pairing: 'modern', motion: 'crisp', events: { graduation: 3, wedding: 1, custom: 3 }, brief: 'رمادي دافئ ومساحات بيضاء وحركة سريعة نظيفة. للتخرج والمناسبات المهنية.' },
  { id: 'joy', name: 'الاحتفال المبهج', tone: 'fun', theme: 'garden', palette: () => byName('غروب ذهبي'), pairing: 'playful', motion: 'festive', events: { birthday: 3, baby: 3, graduation: 2, custom: 2 }, brief: 'غروب ذهبي وبرتقالي دافئ، خط عريض وحركة نابضة. للأعياد والمواليد.' },
  { id: 'twilight', name: 'أزرق المساء', tone: 'formal', theme: 'mediterranean', palette: () => byName('أزرق ملكي'), pairing: 'modern', motion: 'silk', events: { wedding: 2, engagement: 2, graduation: 2 }, brief: 'أزرق ملكي رصين مع ذهب خفيف؛ أنيق وهادئ ولا يتقادم.' },
];
export function rankDirections(d, tone) {
  return DIRECTIONS.map((x) => ({ ...x, score: (x.events[d.event] || 0) * 10 + (tone && x.tone === tone ? 8 : 0) + (x.theme === d.theme ? 1 : 0) })).sort((a, b) => b.score - a.score);
}
export function applyDirection(d, x) {
  d.theme = x.theme; d.palette = JSON.parse(JSON.stringify(x.palette())); d.fonts = { ...PAIRINGS[x.pairing].fonts }; d.motion = { preset: x.motion };
}
export function directionPreview(x) { const base = THEME_DEFAULTS[x.theme], p = { ...base, ...x.palette() }; return ['paper', 'ink', 'accent', 'gold', 'dark'].map((k) => p[k]); }

/* ------------------------------------------------------------------ copy ideas */
export const KICKERS = {
  wedding: [['بكل الحب، يتشرّف أهل العروسين بدعوتكم لمشاركتهم فرحتهم', 'With joy in our hearts, we invite you to celebrate our wedding'], ['ويسعدنا حضوركم ليكتمل فرحنا', 'Your presence will complete our happiness'], ['حكاية بدأت بالصدفة وتكتمل بكم', 'A story that began by chance, completed by you']],
  engagement: [['نتشرّف بدعوتكم لمشاركتنا فرحة الخطوبة', 'Join us as we celebrate our engagement']],
  birthday: [['تعالوا نحتفل معاً بيوم لا يُنسى', 'Come celebrate a day to remember']],
  graduation: [['بعد سنوات من الجهد… تحقّق الحلم، فشاركونا الفرحة', 'After years of hard work, the dream is here — celebrate with us']],
  baby: [['بقلوب ممتلئة بالسعادة ندعوكم لاستقبال مولودنا', 'With full hearts, welcome our little one with us']],
  custom: [['يسعدنا حضوركم', 'We would be delighted to have you']],
};
const PLACEHOLDER = /اكتب هنا|Write your story|اسم القاعة|Venue name|المنطقة، المدينة|Area, City/;
const L = (v) => (v && typeof v === 'object' ? v : { ar: v || '', en: v || '' });
const eff = (d) => ({ ...THEME_DEFAULTS[d.theme], ...Object.fromEntries(Object.entries(d.palette || {}).filter(([, v]) => v)) });

/* ------------------------------------------------------------------ the review */
export function review(d) {
  const items = [], P = eff(d), langs = d.lang || ['ar'], M = motionOf(d);
  const add = (dim, level, title, why, fix) => items.push({ dim, level, title, why, fix });

  /* ----- colour */
  const pairs = [['ink', 'paper', 7, 'النص الأساسي'], ['inkSoft', 'paper', 4.5, 'النص الثانوي'], ['gold', 'paper', 3, 'العناوين الذهبية'], ['darkInk', 'dark', 7, 'النص على القسم الداكن']];
  let allGood = true;
  pairs.forEach(([fg, bg, min, label]) => {
    const r = contrast(P[fg], P[bg]); if (r == null) return;
    if (r < min) { allGood = false; add('color', r < min * 0.75 ? 'err' : 'warn', `${label} ضعيف التباين (${r.toFixed(1)}:1)`, `القاعدة: ${min}:1 على الأقل. الضيوف الأكبر سناً وأشعة الشمس على الجوال تجعل النص الباهت غير مقروء.`, { label: 'ضبط تلقائي', apply: (x) => { x.palette ||= {}; x.palette[fg] = ensure(P[fg], P[bg], min + 0.2); } }); }
  });
  if (allGood) add('color', 'good', 'تباين النصوص ممتاز', 'كل أزواج النص/الخلفية تتجاوز الحدّ المهني للقراءة.');
  const hues = ['accent', 'ic1', 'ic2', 'ic4'].map((k) => hex2hsl(P[k])).filter((c) => c[1] > 14);
  const spread = hues.length ? Math.max(...hues.map((a) => Math.max(...hues.map((b) => hueDist(a[0], b[0]))))) : 0;
  if (spread > 140) add('color', 'warn', 'ألوانك متباعدة على العجلة اللونية', 'التصميم الفاخر يلتزم بعائلة لونية واحدة (متجاورة) مع لمسة ذهبية. اتساع الألوان يعطي طابعاً «مزدحماً».', { label: 'وحّد الأيقونات حول اللون المميز', apply: (x) => { const b = buildPalette(P.accent, 'analogous', hex2hsl(P.paper)[2] < 40 ? 'dark' : 'light'); x.palette ||= {}; ['ic1', 'ic2', 'ic3', 'ic4'].forEach((k) => (x.palette[k] = b[k])); } });
  else if (hues.length) add('color', 'good', 'لوحة متناغمة', `اتساع الألوان ${Math.round(spread)}° فقط — انسجام ممتاز بين العناصر.`);
  const sat = Math.max(...['accent', 'ic1', 'ic2', 'ic4'].map((k) => hex2hsl(P[k])[1]));
  if (sat > 82) add('color', 'warn', 'تشبّع لوني مرتفع', 'الألوان الفاخرة «مغبَّرة» قليلاً (تشبّع 25–65٪). التشبّع العالي يبدو رخيصاً على الشاشات.', { label: 'تخفيف التشبّع', apply: (x) => { x.palette ||= {}; ['accent', 'ic1', 'ic2', 'ic4'].forEach((k) => { const [h, s, l] = hex2hsl(P[k]); x.palette[k] = hsl2hex(h, Math.min(s, 62), l); }); } });
  const sep = Math.abs(hex2hsl(P.paper)[2] - hex2hsl(P.paper2)[2]);
  if (sep < 2.5) add('color', 'info', 'الخلفيتان متطابقتان تقريباً', 'تدرّج بسيط بين الخلفية الأولى والثانية (٤–٨٪ في السطوع) يعطي عمقاً وإيقاعاً للتمرير.', { label: 'إضافة تدرّج', apply: (x) => { x.palette ||= {}; const [h, s, l] = hex2hsl(P.paper); x.palette.paper2 = hsl2hex(h, s, l > 50 ? l - 6 : l - 4); } });
  if (contrast(P.accent, P.paper) < 1.25) add('color', 'info', 'اللون المميز يكاد يختفي على الخلفية', 'لون التمييز يجب أن يُرى (تباين ≥ 1.3) وإلا ضاعت الأزرار والفواصل.', { label: 'تعميق اللون', apply: (x) => { x.palette ||= {}; x.palette.accent = ensure(P.accent, P.paper, 1.6); } });

  /* ----- typography */
  const F = d.fonts || {};
  if (DISPLAY_ONLY.has(F.bodyAr) || DISPLAY_ONLY.has(F.bodyEn)) add('type', 'err', 'خط زخرفي للنصوص الطويلة', 'خطوط العناوين (مخطوط/كابيتال) ترهق العين في الفقرات. اجعلها للأسماء فقط واستخدم خط نص هادئ.', { label: 'استبدال بخط نص مقروء', apply: (x) => { x.fonts ||= {}; if (DISPLAY_ONLY.has(F.bodyAr)) x.fonts.bodyAr = 'IBM Plex Sans Arabic'; if (DISPLAY_ONLY.has(F.bodyEn)) x.fonts.bodyEn = 'EB Garamond'; } });
  const nameLen = Math.max(...['bride', 'groom', 'brideAr', 'groomAr'].map((k) => (d.couple?.[k] || '').length));
  if (F.namesEn === 'Great Vibes' && (d.couple?.bride || '').length + (d.couple?.groom || '').length > 18 && langs.includes('en')) add('type', 'warn', 'خط مخطوط مع أسماء طويلة', 'الخطوط المخطوطة تفقد وضوحها مع الأسماء الطويلة. جرّب Playfair Display أو اكتفِ بالاسم الأول.', { label: 'استخدام Playfair', apply: (x) => { x.fonts.namesEn = 'Playfair Display'; } });
  if (nameLen > 16) add('type', 'info', 'اسم طويل في الغلاف', 'الغلاف يعمل أفضل بالاسم الأول فقط (٤–١٠ أحرف). الأسماء الكاملة تضعف الأثر البصري ويمكن وضعها في «عبارة الدعوة».');
  if (!Object.keys(F).length) add('type', 'info', 'الخطوط افتراضية', 'اختيار زوج خطوط مدروس يرفع الهوية البصرية فوراً. اختر من الأزواج الجاهزة في اتجاهات التصميم.');
  else add('type', 'good', 'خطوط مخصّصة', 'تم اختيار خطوط مستقلة للأسماء والنص، وهذا أساس التسلسل الهرمي في الطباعة.');

  /* ----- content */
  const sec = d.sections || [];
  const stories = (d.story || []).map((c) => (L(c.text).ar || '').trim()), stale = (d.story || []).some((c) => PLACEHOLDER.test(L(c.text).ar) || PLACEHOLDER.test(L(c.text).en));
  if (sec.includes('story') && stale) add('content', 'warn', 'نص تجريبي ما زال في القصة', 'الدعوات المميّزة تحمل نبرة شخصية. اكتب جملتين إلى ثلاث عن حكايتكما بدل النص الافتراضي.');
  else if (sec.includes('story')) { const avg = stories.reduce((a, s) => a + s.length, 0) / (stories.length || 1); if (avg > 260) add('content', 'info', 'نصوص القصة طويلة', 'على الجوال، الفقرة المثالية ١٢٠–٢٢٠ حرفاً (٢–٣ أسطر). الأقل أكثر تأثيراً.'); else if (avg && avg < 40) add('content', 'info', 'نصوص القصة قصيرة جداً', 'جملة أو اثنتان تضيفان دفئاً شخصياً.'); else if (avg) add('content', 'good', 'طول نص القصة مناسب', 'الطول المقروء على الجوال دون إرهاق.'); }
  const k = L(d.kicker);
  if (!(k.ar || '').trim() && !(k.en || '').trim()) { const ideas = KICKERS[d.event] || KICKERS.custom; add('content', 'info', 'لا توجد عبارة افتتاحية مخصّصة', 'العبارة الأولى هي أول ما يقرأه الضيف — الجملة الشخصية تصنع الفرق عن الدعوات المكررة.', { label: 'اقتراح عبارة', apply: (x) => { const [ar, en] = ideas[Math.floor(Math.random() * ideas.length)]; x.kicker = { ar, en }; } }); }
  const n = (d.schedule || []).length;
  if (sec.includes('day') && n > 6) add('content', 'info', 'برنامج طويل', 'من ٣ إلى ٥ فقرات هو الأنسب؛ ما زاد عن ذلك يربك الضيف ويطيل التمرير.');
  if (sec.includes('day') && n && n < 3) add('content', 'info', 'برنامج مختصر', 'ثلاث محطات على الأقل تعطي الجدول إيقاعاً بصرياً على الخط الزمني.');
  const icons = (d.schedule || []).map((s) => s.icon); if (icons.length > 2 && new Set(icons).size < icons.length) add('content', 'info', 'أيقونات مكرّرة في البرنامج', 'تنوّع الأيقونات يساعد الضيف على التمييز بين الفقرات من النظرة الأولى.');
  if (!d.og?.description && !d.og?.title) { const nm = [d.couple?.brideAr, SINGLE_HOST.has(d.event) ? '' : d.couple?.groomAr].filter(Boolean).join(' و'); add('content', 'warn', 'معاينة واتساب بلا عنوان', 'الدعوة تُشارك غالباً عبر واتساب. العنوان والوصف يظهران في البطاقة قبل أن يضغط الضيف.', { label: 'كتابة تلقائية', apply: (x) => { x.og = { ...(x.og || {}), title: `دعوة ${nm || 'خاصة'}`, description: 'يسعدنا حضوركم — اضغط لفتح الدعوة' }; } }); }
  if (stale === false && !(d.venues || []).some((v) => PLACEHOLDER.test(L(v.name).ar))) add('content', 'good', 'المحتوى مكتمل', 'لا توجد نصوص افتراضية متبقية.');
  else if ((d.venues || []).some((v) => PLACEHOLDER.test(L(v.name).ar) || PLACEHOLDER.test(L(v.address).ar))) add('content', 'warn', 'بيانات القاعة افتراضية', 'الضيف يحتاج الاسم والعنوان الحقيقيين ورابط الخريطة.');

  /* ----- motion */
  const bud = heroBudget(M);
  const want = EVENT_MOTION[d.event] || { 'kuwaiti-heritage': 'grand', 'royal-night': 'grand', garden: 'silk', mediterranean: 'silk' }[d.theme];
  const chosen = M.id;
  if (want && chosen !== want && !(want === 'silk' && chosen === 'grand') && !(want === 'grand' && chosen === 'silk')) add('motion', 'info', `شخصية الحركة «${M.name}» قد لا تناسب المناسبة`, `لمناسبة ${d.event === 'wedding' ? 'الزفاف' : 'هذه المناسبة'} يُنصح بـ «${MOTION[want].name}» (${MOTION[want].mood}).`, { label: `تفعيل «${MOTION[want].name}»`, apply: (x) => { x.motion = { ...(x.motion || {}), preset: want }; } });
  if (d.event === 'wedding' && chosen === 'festive' && d.theme === 'royal-night') add('motion', 'warn', 'حركة مرحة مع ثيم ملكي', 'الارتداد (back.out) يكسر هيبة الأجواء الملكية. اختر «ملكي سينمائي».', { label: 'ملكي سينمائي', apply: (x) => { x.motion = { ...(x.motion || {}), preset: 'grand' }; } });
  if (bud > 4.2) add('motion', 'warn', `تسلسل الغلاف طويل (${bud.toFixed(1)} ثانية)`, 'الضيف يقرر خلال ٣–٤ ثوانٍ إن كان سيكمل. اختصر الغلاف بزيادة السرعة قليلاً.', { label: 'تسريع ١٢٪', apply: (x) => { x.motion = { ...(x.motion || {}), speed: Math.min(1.6, (x.motion?.speed || 1) * 1.12) }; } });
  else add('motion', 'good', `تسلسل الغلاف ${bud.toFixed(1)} ثانية`, 'ضمن الميزانية الذهبية للحركة (٢.٥–٣.٨ ثانية) — يترك انطباعاً دون ملل.');
  if ((d.motion?.parallax ?? 1) > 1.3) add('motion', 'info', 'التوازي مرتفع', 'الإفراط في حركة الطبقات يسبب دواراً لبعض الأشخاص. أبقِه تحت ١٫٢٥ من الشدة.');
  add('motion', 'good', 'احترام «تقليل الحركة»', 'عند تفعيل المستخدم «تقليل الحركة» في جهازه تتحول كل الحركات إلى ظهور تدريجي هادئ تلقائياً.');

  /* ----- accessibility & delivery */
  if (hex2hsl(P.paper)[2] < 30 && !allGood) add('access', 'info', 'ثيم داكن', 'تأكد من قراءة النصوص الخافتة في الإضاءة المنخفضة؛ ارفع سطوع النص الثانوي قليلاً.');
  if (langs.length === 1) add('access', 'info', 'لغة واحدة فقط', 'إن كان بين ضيوفك من لا يقرأ العربية فأضف الإنجليزية — زر تبديل اللغة جاهز.');
  if (!d.music || String(d.music).includes('track.mp3')) add('access', 'info', 'الموسيقى', 'الموسيقى مفعّلة بصوت اصطناعي هادئ إن لم تضف ملفاً مرخّصاً. تبدأ فقط بعد لمسة الضيف ويمكنه كتمها.');

  const dims = { color: 'اللون', type: 'الخطوط', content: 'المحتوى', motion: 'الحركة', access: 'الجاهزية' };
  const pen = { err: 26, warn: 12, info: 4 }, scores = {};
  Object.keys(dims).forEach((k) => { scores[k] = Math.max(20, 100 - items.filter((i) => i.dim === k).reduce((a, i) => a + (pen[i.level] || 0), 0)); });
  const overall = Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / Object.keys(dims).length);
  const order = { err: 0, warn: 1, info: 2, good: 3 };
  items.sort((a, b) => order[a.level] - order[b.level]);
  return { items, scores, dims, overall };
}
