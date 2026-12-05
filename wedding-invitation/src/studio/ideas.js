// Creative generator: invents complete, coherent design concepts (not random colours) and brainstorms ideas.
// Every concept = an archetype (a real aesthetic with its own story) × jitter × harmony scheme, so results are endless but always curated.
import { buildPalette, hsl2hex, hex2hsl, PAIRINGS } from './director.js';
import { SINGLE_HOST, THEME_DEFAULTS } from './presets.js';

const A = (o) => o;
export const ARCHETYPES = [
  A({ id: 'amalfi', name: 'ساحل أمالفي', hue: 222, sat: 56, mood: 'light', schemes: ['split', 'complementary'], pairing: 'regal', motion: 'silk', theme: 'impasto', tone: 'formal', events: { wedding: 3, engagement: 3, birthday: 1 }, story: 'كوبالت وتيراكوتا وعاج؛ لوحة زيتية لقرية على المنحدرات تحت سماء صيفية.', motifs: ['ضربات فرشاة', 'أغصان لوز', 'قوارب شراعية'], lines: [['على ضفاف الأزرق… نبدأ حكايتنا بحضوركم', 'By the blue shore, our story begins with you']] }),
  A({ id: 'blush-line', name: 'وردي الخطوط', hue: 12, sat: 34, mood: 'light', schemes: ['mono', 'analogous'], pairing: 'romantic', motion: 'silk', theme: 'watercolor', tone: 'warm', events: { baby: 3, wedding: 3, engagement: 3, birthday: 2 }, story: 'غسلات مائية باهتة وأغصان مرسومة بخط رفيع؛ بساطة هادئة وأنوثة.', motifs: ['أغصان خطية', 'غسلات مائية', 'اسم بخط يدوي'], lines: [['حروفٌ من نور… واسمٌ ننتظر أن ننطقه معكم', 'Letters of light — and a name we await to say with you']] }),
  A({ id: 'jasmine', name: 'ليلة الياسمين', hue: 48, sat: 30, mood: 'light', schemes: ['analogous', 'mono'], pairing: 'romantic', motion: 'silk', theme: 'garden', tone: 'warm', events: { wedding: 3, engagement: 3, baby: 2 }, story: 'عاج دافئ وأخضر زيتوني ناعم، كأن الدعوة وُضعت بين أوراق ياسمين في ليل صيفي.', motifs: ['أغصان ياسمين', 'فوانيس صغيرة', 'خطوط ذهبية دقيقة'], lines: [['وللياسمين عطره… ولفرحتنا حضوركم', 'Jasmine has its scent; our joy has your presence']] }),
  A({ id: 'dunes', name: 'ذهب الكثبان', hue: 32, sat: 44, mood: 'light', schemes: ['analogous', 'split'], pairing: 'heritage', motion: 'grand', theme: 'kuwaiti-heritage', tone: 'formal', events: { wedding: 3, engagement: 2, graduation: 1 }, story: 'رمال دافئة وعنبر وبرونز؛ فخامة هادئة مستلهمة من ضوء الغروب على الصحراء.', motifs: ['زخرفة السدو', 'هلال ونجمة', 'خيوط ذهب'], lines: [['على بركة الله نجتمع، وبحضوركم تكتمل الفرحة', 'We gather in blessing; your presence completes our joy']] }),
  A({ id: 'seaglass', name: 'زجاج البحر', hue: 188, sat: 34, mood: 'light', schemes: ['analogous', 'split'], pairing: 'modern', motion: 'silk', theme: 'impasto', tone: 'warm', events: { wedding: 2, engagement: 3, birthday: 2, baby: 2 }, story: 'فيروزي باهت وبيج رملي ولمسة نحاس، نعومة الموج على الصخر.', motifs: ['أمواج رفيعة', 'أصداف', 'ضوء متلألئ'], lines: [['موجة فرح تصلكم… فكونوا معنا على الشاطئ', 'A wave of joy is coming — be with us by the shore']] }),
  A({ id: 'dustyrose', name: 'وردة الغبار', hue: 350, sat: 32, mood: 'light', schemes: ['analogous', 'mono'], pairing: 'romantic', motion: 'silk', theme: 'watercolor', tone: 'warm', events: { wedding: 3, engagement: 3, baby: 3, birthday: 2 }, story: 'وردي مغبَّر مع مشمشي وذهب شاحب؛ رقة مجلات الأعراس الفاخرة.', motifs: ['بتلات متساقطة', 'شريطة حرير', 'حبر مخطوط'], lines: [['قلوبنا ممتلئة بالحب… وننتظركم لنكمل الحكاية', 'Our hearts are full — come complete the story']] }),
  A({ id: 'sapphire', name: 'ياقوت الليل', hue: 226, sat: 52, mood: 'dark', schemes: ['analogous', 'complementary'], pairing: 'regal', motion: 'grand', theme: 'royal-night', tone: 'formal', events: { wedding: 3, engagement: 2, graduation: 2 }, story: 'كحلي عميق وذهب نقي؛ ليلة ملكية بقاعة مضاءة بالثريات.', motifs: ['نجوم ثمانية', 'أقواس مضيئة', 'حواف ذهبية'], lines: [['في ليلة العمر، نتشرف بحضوركم', 'On the night of our lives, we are honoured by your presence']] }),
  A({ id: 'emerald', name: 'زمرد الحديقة', hue: 156, sat: 36, mood: 'light', schemes: ['analogous', 'split'], pairing: 'regal', motion: 'silk', theme: 'garden', tone: 'formal', events: { wedding: 3, engagement: 2, graduation: 2, baby: 1 }, story: 'أخضر زمردي عميق مع كريمي ونحاس؛ حديقة أندلسية بعد المطر.', motifs: ['أوراق نخيل', 'نقوش أندلسية', 'نافورة'], lines: [['كحديقة تزهر بأحبابها، ندعوكم لفرحتنا', 'A garden blooms with those it loves — join our joy']] }),
  A({ id: 'plum', name: 'برقوق وعنبر', hue: 300, sat: 30, mood: 'dark', schemes: ['analogous', 'split'], pairing: 'regal', motion: 'grand', theme: 'royal-night', tone: 'formal', events: { wedding: 2, engagement: 3, custom: 2 }, story: 'بنفسجي داكن وعنبر؛ دفء الشموع والمخمل في أمسية خاصة.', motifs: ['شموع', 'مخمل', 'مزهريات نحاسية'], lines: [['أمسية دافئة… لا تكتمل إلا بكم', 'A warm evening that only you can complete']] }),
  A({ id: 'citrus', name: 'حمضيات الصيف', hue: 38, sat: 62, mood: 'light', schemes: ['split', 'triad'], pairing: 'playful', motion: 'festive', theme: 'garden', tone: 'fun', events: { birthday: 3, baby: 3, graduation: 2, custom: 3 }, story: 'برتقالي وليموني وأخضر منعش؛ حفلة نهارية مبهجة بعصائر باردة.', motifs: ['شرائح برتقال', 'بالونات', 'قصاصات ملوّنة'], lines: [['تعالوا نحتفل بيوم لا يُنسى!', 'Come celebrate a day to remember!']] }),
  A({ id: 'candy', name: 'سكاكر الباستيل', hue: 330, sat: 44, mood: 'light', schemes: ['triad', 'split'], pairing: 'playful', motion: 'festive', theme: 'watercolor', tone: 'fun', events: { birthday: 3, baby: 3, engagement: 1 }, story: 'وردي ونعناعي وأصفر زبدي؛ حلوى ناعمة بروح طفولية.', motifs: ['غيوم', 'نجوم صغيرة', 'خطوط متموجة'], lines: [['حلوى وضحكات ومفاجآت — ومكانكم محجوز!', 'Sweets, laughter and surprises — your seat is saved!']] }),
  A({ id: 'stone', name: 'حجر وكتّان', hue: 40, sat: 8, mood: 'light', schemes: ['mono', 'analogous'], pairing: 'modern', motion: 'crisp', theme: 'mediterranean', tone: 'formal', events: { graduation: 3, wedding: 1, custom: 3, engagement: 1 }, story: 'رمادي دافئ وعاجي مع ذهب خافت؛ بساطة المجلات والمعارض.', motifs: ['مساحات بيضاء', 'خطوط رفيعة', 'طباعة بارزة'], lines: [['بعد سنوات من الجهد… يسعدنا أن تشاركونا الفرحة', 'After years of work, we would love you to share the joy']] }),
  A({ id: 'oasis', name: 'واحة الغروب', hue: 18, sat: 50, mood: 'light', schemes: ['analogous', 'complementary'], pairing: 'heritage', motion: 'grand', theme: 'kuwaiti-heritage', tone: 'warm', events: { wedding: 3, engagement: 2, birthday: 1 }, story: 'طيني وبرتقالي محروق مع أخضر نخيل خافت؛ دفء الديوانية عند الغروب.', motifs: ['دلّة وفناجين', 'نخيل', 'ظلال طويلة'], lines: [['حيّاكم الله… والدار دارُكم', 'Welcome — our home is yours']] }),
  A({ id: 'moonlit', name: 'ضوء القمر', hue: 214, sat: 22, mood: 'dark', schemes: ['mono', 'analogous'], pairing: 'modern', motion: 'silk', theme: 'royal-night', tone: 'warm', events: { engagement: 3, wedding: 2, baby: 1 }, story: 'رمادي مزرق وفضي ناعم؛ هدوء الليل وهلال رفيع فوق الماء.', motifs: ['هلال', 'نجوم متناثرة', 'انعكاس الماء'], lines: [['تحت ضوء القمر، نبدأ حكايتنا… فكونوا شهوداً', 'Under the moonlight our story begins — be our witnesses']] }),
];

const pick = (a, r) => a[Math.floor(r() * a.length)];
const mul = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const QUAL = ['الهادئ', 'المتألق', 'الناعم', 'الفاخر', 'الدافئ'];

/** one concept from an archetype: jittered hue/sat, a harmony scheme, a pairing, a motion personality, a line of copy */
export function concept(arch, seed) {
  const r = mul(seed), [h, s] = [arch.hue + (r() - 0.5) * 24, Math.max(10, arch.sat + (r() - 0.5) * 14)];
  const scheme = pick(arch.schemes, r), pairing = r() < 0.75 ? arch.pairing : pick(Object.keys(PAIRINGS), r);
  const palette = buildPalette(hsl2hex(h, s, 62), scheme, arch.mood), line = pick(arch.lines, r);
  return { id: `${arch.id}-${seed}`, arch: arch.id, name: `${arch.name} ${pick(QUAL, r)}`, story: arch.story, motifs: arch.motifs, theme: arch.theme, palette, scheme, pairing, fonts: { ...PAIRINGS[pairing].fonts }, motion: arch.motion, kicker: { ar: line[0], en: line[1] }, mood: arch.mood };
}
/** a gallery of distinct concepts ranked for the event (+ a little serendipity) */
export function gallery(d, seed, n = 6) {
  const r = mul(seed), ev = d.event || 'wedding';
  const scored = ARCHETYPES.map((a) => ({ a, w: (a.events[ev] || 0) + r() * 2.2 })).sort((x, y) => y.w - x.w).slice(0, n);
  return scored.map(({ a }, i) => concept(a, seed * 31 + i * 97 + 7));
}
/** apply a concept; locks keep parts of the current design untouched */
export function applyConcept(d, c, lock = {}) {
  if (!lock.theme) d.theme = c.theme;
  if (!lock.palette) d.palette = { ...c.palette };
  if (!lock.fonts) d.fonts = { ...c.fonts };
  if (!lock.motion) d.motion = { preset: c.motion };
  if (!lock.copy) d.kicker = { ...c.kicker };
}
/** refinement moves a designer would make on an existing palette */
export const TWEAKS = [['warmer', 'أدفأ', 'ينقل الألوان نحو الذهبي والمشمشي'], ['cooler', 'أبرد', 'ينقلها نحو الأزرق والأخضر'], ['softer', 'أنعم', 'يخفّف التشبّع'], ['richer', 'أغنى', 'يرفع التشبّع قليلاً'], ['lighter', 'أفتح', 'يرفع السطوع'], ['deeper', 'أعمق', 'يخفض السطوع']];
export function tweak(d, kind) {
  const base = { ...THEME_DEFAULTS[d.theme], ...Object.fromEntries(Object.entries(d.palette || {}).filter(([, v]) => v)) }, out = {};
  const dh = { warmer: (h) => h + (((40 - h + 540) % 360) - 180) * 0.12, cooler: (h) => h + (((210 - h + 540) % 360) - 180) * 0.12 };
  for (const [k, v] of Object.entries(base)) {
    let [h, s, l] = hex2hsl(v); const keep = ['ink', 'inkSoft', 'darkInk', 'dark', 'gold'].includes(k);
    if (dh[kind] && s > 8) h = dh[kind](h);
    if (kind === 'softer') s *= 0.8; if (kind === 'richer') s = Math.min(90, s * 1.2 + 3);
    if (!keep && kind === 'lighter') l = Math.min(97, l + 3); if (!keep && kind === 'deeper') l = Math.max(4, l - 4);
    out[k] = hsl2hex(h, s, l);
  }
  d.palette = out;
}

/* ------------------------------------------------------------------ brainstorm */
const POOL = {
  wedding: {
    openings: [['حكاية بدأت بصدفة جميلة… وتكتمل بكم', 'A story that began by chance — completed by you'], ['لأن الفرح لا يكتمل إلا بالأحباب، نتشرف بدعوتكم', 'Joy is only whole with those we love'], ['وعدٌ جميل بدأ بنظرة… ونكمله بحضوركم', 'A promise that began with a glance']],
    surprises: [['زفّة بالفوانيس عند المدخل', 'Lantern procession', '20:30', 'moon'], ['ركن «رسالة للعروسين» بصندوق خشبي', 'Message box for the couple', '19:30', 'bouquet'], ['فقرة فيديو قصيرة لأجمل لحظاتنا', 'A short film of our moments', '21:00', 'sparkler'], ['ركن قهوة وتمر على الطريقة التراثية', 'Heritage coffee & dates corner', '19:30', 'dallah'], ['إطلاق ألعاب نارية باردة عند القص', 'Cold sparklers at the cake cut', '22:30', 'sparkler']],
    names: ['ليلة العمر', 'حكاية اثنين', 'ميثاق الود', 'أمسية الياسمين', 'فرحة الدار'],
  },
  engagement: { openings: [['خطوة أولى نحو العمر… فشاركونا بدايتها', 'The first step of forever — share it with us']], surprises: [['تبادل الخواتم تحت مظلة ورد', 'Ring exchange under a floral canopy', '20:30', 'bouquet'], ['ركن صور فورية للضيوف', 'Instant photo corner', '19:30', 'sparkler']], names: ['بداية الحكاية', 'عهد وخاتم'] },
  birthday: { openings: [['عام جديد وسعادة جديدة — تعالوا نحتفل!', 'A new year, a new joy — come celebrate!']], surprises: [['كاميرا مفاجأة لتسجيل التمنيات', 'Wish-recording camera', '20:00', 'sparkler'], ['لعبة «من يعرف صاحب العيد؟»', 'How well do you know me?', '20:30', 'toast'], ['كيكة ضخمة بإضاءة مفاجئة', 'Grand cake & lights-out surprise', '21:00', 'cake']], names: ['ليلة الشموع', 'يوم لا يُنسى'] },
  graduation: { openings: [['ثمرة سنوات من السهر… نحتفل بها معكم', 'The fruit of years of effort — celebrate it with us']], surprises: [['عرض صور الرحلة الدراسية', 'Photo journey of the studies', '19:00', 'moon'], ['رمي القبعات عند الختام', 'The cap toss', '20:30', 'sparkler'], ['كلمة شكر مسجّلة للأهل', 'Recorded thank-you to the family', '19:30', 'toast']], names: ['قبعة وحلم', 'يوم التتويج'] },
  baby: { openings: [['قلب صغير ينبض… وفرحة كبيرة تنتظركم', 'A tiny heartbeat and a big joy awaits you']], surprises: [['كشف المفاجأة بالبالونات', 'Balloon reveal', '18:00', 'sparkler'], ['ركن دعوات ورسائل للمولود', 'Wishes for the little one', '17:30', 'bouquet'], ['توزيعات مخصّصة باسم المولود', 'Personalised keepsakes', '19:00', 'cake']], names: ['ضيف صغير', 'نبض جديد'] },
  custom: { openings: [['يسعدنا حضوركم ومشاركتكم هذه اللحظة', 'We would love you to share this moment']], surprises: [['فقرة ترحيب مميزة عند الدخول', 'A signature welcome moment', '19:00', 'toast']], names: ['أمسية خاصة'] },
};
const latin = (s) => (s || '').replace(/[^A-Za-z]/g, '');
export function ideaPack(d, seed) {
  const r = mul(seed), P = POOL[d.event] || POOL.custom, shuffle = (a) => [...a].sort(() => r() - 0.5);
  const b = latin(d.couple?.bride), g = SINGLE_HOST.has(d.event) ? '' : latin(d.couple?.groom);
  const tags = [b && g ? `#${b}And${g}` : b ? `#${b}Celebrates` : '#OurNight', b && g ? `#${b}${g}2025`.replace('2025', String(new Date(d.date).getFullYear() || '')) : '', `#${(P.names[0] || 'Night').replace(/\s/g, '')}`].filter(Boolean);
  return { openings: shuffle(P.openings).slice(0, 3), surprises: shuffle(P.surprises).slice(0, 3), names: shuffle(P.names).slice(0, 3), tags };
}
