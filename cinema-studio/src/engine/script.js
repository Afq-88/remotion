// Copywriting engine: turns the film's facts into the lines of each shot, per occasion, tone and language.
// Every line can be overridden per scene (scene.text[id]); defaults are written like a professional invitation house.
export const OCCASIONS = {
  wedding: { name: 'زفاف', en: 'Wedding', pair: true },
  engagement: { name: 'ملكة / عقد قران', en: 'Engagement', pair: true },
  birthday: { name: 'عيد ميلاد', en: 'Birthday', pair: false },
  graduation: { name: 'تخرّج', en: 'Graduation', pair: false },
  baby: { name: 'استقبال مولود', en: 'Baby welcome', pair: false },
  gala: { name: 'حفل / فعالية', en: 'Gala · Event', pair: false },
};
export const TONES = { formal: 'رسمي راقٍ', warm: 'دافئ عائلي', modern: 'عصري مختصر' };
export const SCENE_KINDS = {
  open: { name: 'الافتتاحية', note: 'من يدعو ولماذا' },
  verse: { name: 'الآية / الاقتباس', note: 'لحظة تأمل قبل الذروة' },
  names: { name: 'الأسماء', note: 'الذروة — أطول لقطة' },
  date: { name: 'الموعد', note: 'اليوم والتاريخ والساعة' },
  venue: { name: 'المكان', note: 'القاعة والمدينة' },
  end: { name: 'الختام', note: 'الدعوة للحضور والتأكيد' },
};

const INVITE = {
  wedding: { formal: ['بدعوتكم لحضور حفل زفاف', 'request the pleasure of your company at the wedding of'], warm: ['يسعدهم أن تشاركوهم فرحة زفاف', 'joyfully invite you to celebrate the wedding of'], modern: ['يدعونكم لليلة العمر', 'invite you to the night of'] },
  engagement: { formal: ['بدعوتكم لحضور حفل عقد قران', 'request your presence at the engagement of'], warm: ['يسعدهم أن تشاركوهم فرحة ملكة', 'happily invite you to the engagement of'], modern: ['يدعونكم لبداية الحكاية', 'invite you to where it all begins'] },
  birthday: { formal: { f: ['تتشرف بدعوتكم للاحتفال بعيد ميلاد', 'cordially invite you to the birthday of'], m: ['يتشرف بدعوتكم للاحتفال بعيد ميلاد', 'cordially invite you to the birthday of'] }, warm: ['شاركونا فرحة عيد ميلاد', 'come celebrate the birthday of'], modern: ['ليلة احتفال بـ', "it's a party for"] },
  graduation: { formal: ['يسرّنا دعوتكم لحضور حفل تخرّج', 'request your presence at the graduation of'], warm: ['شاركونا فرحة تخرّج', 'join us to celebrate the graduation of'], modern: ['أخيراً… تخرّج', 'finally… graduating'] },
  baby: { formal: { f: ['بقلوبٍ ملؤها الحمد ندعوكم لاستقبال مولودتنا', 'with grateful hearts we invite you to welcome our daughter'], m: ['بقلوبٍ ملؤها الحمد ندعوكم لاستقبال مولودنا', 'with grateful hearts we invite you to welcome our son'] }, warm: ['شاركونا فرحة قدوم', 'join us to welcome'], modern: ['أهلاً بالصغير/ة', 'say hello to'] },
  gala: { formal: ['تتشرف بدعوتكم لحضور', 'requests the pleasure of your company at'], warm: ['يسعدنا حضوركم في', 'we would love to see you at'], modern: ['موعدكم مع', 'join us for'] },
};
const LEAD = { wedding: ['بسم الله الرحمن الرحيم', 'Together with their families'], engagement: ['بسم الله الرحمن الرحيم', 'Together with their families'], birthday: ['دعوة خاصة', 'You are invited'], graduation: ['بفخرٍ واعتزاز', 'With pride'], baby: ['الحمد لله', 'With joy'], gala: ['دعوة', 'Invitation'] };
export const VERSES = {
  quran: ['﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً﴾', 'سورة الروم · ٢١', 'And He placed between you affection and mercy', 'Ar-Rum 30:21'],
  gibran: ['إذا أشارت إليكم المحبة فاتبعوها، وإن كانت مسالكها صعبة', 'جبران خليل جبران', 'When love beckons to you, follow him', 'Kahlil Gibran'],
  knowledge: ['﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾', 'سورة طه · ١١٤', 'My Lord, increase me in knowledge', 'Ta-Ha 20:114'],
  gift: ['﴿الْمَالُ وَالْبَنُونَ زِينَةُ الْحَيَاةِ الدُّنْيَا﴾', 'سورة الكهف · ٤٦', 'Wealth and children are the adornment of this life', 'Al-Kahf 18:46'],
  joy: ['كل عامٍ وأنتم أجمل الحكايات', '', 'Every year, a more beautiful story', ''],
};
const DATE_LABEL = { formal: ['وذلك بمشيئة الله تعالى يوم', 'on'], warm: ['موعدنا يوم', 'join us on'], modern: ['احفظوا التاريخ', 'save the date'] };
const CLOSE = { formal: ['بحضوركم تكتمل فرحتنا', 'Your presence is our greatest gift'], warm: ['ننتظركم بكل الحب', "We can't wait to celebrate with you"], modern: ['نراكم هناك', 'See you there'] };

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const digits = (s, mode) => (mode === 'arab' ? String(s).replace(/\d/g, (d) => AR_DIGITS[d]) : String(s));
const pick = (v, g) => (Array.isArray(v) ? v : v[g] || v.f);

export function dateParts(f, lang) {
  const d = new Date(`${f.date || '2026-05-14'}T${f.time || '20:00'}:00`), ar = lang === 'ar';
  if (isNaN(d)) return { weekday: '', day: '', monthYear: '', time: '', hijri: '' };
  const loc = ar ? 'ar-KW' : 'en-GB', dg = (s) => (ar ? digits(s, f.digits) : s);
  const weekday = d.toLocaleDateString(loc, { weekday: 'long' });
  const month = d.toLocaleDateString(ar ? 'ar-KW-u-nu-latn' : 'en-GB', { month: 'long' });
  const [hh, mm] = (f.time || '20:00').split(':').map(Number), pm = hh >= 12, h12 = hh % 12 || 12;
  const time = ar ? `الساعة ${dg(h12)}${mm ? ':' + dg(String(mm).padStart(2, '0')) : ''} ${pm ? (hh >= 17 ? 'مساءً' : 'ظهراً') : 'صباحاً'}` : `at ${h12}:${String(mm).padStart(2, '0')} ${pm ? 'PM' : 'AM'}`;
  let hijri = '';
  try { hijri = new Intl.DateTimeFormat(ar ? 'ar-SA-u-ca-islamic-umalqura-nu-latn' : 'en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); hijri = ar ? dg(hijri.replace(/\s?هـ$/, '')) + ' هـ' : hijri; } catch { /* no islamic calendar */ }
  return { weekday, day: dg(d.getDate()), monthYear: `${month} ${dg(d.getFullYear())}`, time, hijri };
}

/** lines for one scene in one language: [{id, role, text}] */
function linesFor(f, kind, L) {
  const ar = L === 'ar', i = ar ? 0 : 1, occ = OCCASIONS[f.occasion] || OCCASIONS.wedding, tone = f.tone || 'formal', g = f.gender || 'f';
  const nm = (p) => (f[p] && (ar ? f[p].ar : f[p].en)) || '';
  const hosts = ar ? f.hosts?.ar : f.hosts?.en, extra = ar ? f.extra?.ar : f.extra?.en;
  switch (kind) {
    case 'open': return [
      f.guest && { id: 'guest', role: 'label', text: ar ? `إلى الغالي/ة ${f.guest}` : `Dear ${f.guest}` },
      { id: 'lead', role: 'label', text: LEAD[f.occasion]?.[i] || '' },
      { id: 'rule', role: 'rule', text: '' },
      hosts && { id: 'hosts', role: 'hosts', text: hosts },
      { id: 'invite', role: 'text', text: pick(INVITE[f.occasion]?.[tone] || INVITE.wedding.formal, g)[i] },
    ];
    case 'verse': { const v = f.verse === 'custom' ? [f.verseText?.ar, f.verseText?.src, f.verseText?.en, ''] : VERSES[f.verse] || VERSES.quran; return [{ id: 'verse', role: 'verse', text: ar ? v[0] : v[2] }, { id: 'src', role: 'small', text: ar ? v[1] : v[3] }]; }
    case 'names': return occ.pair
      ? [{ id: 'a', role: 'names', text: nm('a') }, { id: 'amp', role: 'amp', text: ar && f.look?.amp === 'و' ? 'و' : '&' }, { id: 'b', role: 'names', text: nm('b') }, extra && { id: 'extra', role: 'sub', text: extra }]
      : [{ id: 'a', role: 'names', text: nm('a') }, { id: 'rule', role: 'rule', text: '' }, extra && { id: 'extra', role: 'sub', text: extra }];
    case 'date': { const p = dateParts(f, L); return [{ id: 'label', role: 'label', text: DATE_LABEL[tone][i] }, { id: 'weekday', role: 'text', text: p.weekday }, { id: 'day', role: 'big', text: p.day }, { id: 'month', role: 'sub', text: p.monthYear }, f.hijri && ar && { id: 'hijri', role: 'small', text: p.hijri }, { id: 'rule', role: 'rule', text: '' }, { id: 'time', role: 'text', text: p.time }]; }
    case 'venue': return [{ id: 'label', role: 'label', text: ar ? 'في' : 'at' }, { id: 'pin', role: 'pin', text: '' }, { id: 'place', role: 'hosts', text: (ar ? f.venue?.ar : f.venue?.en) || '' }, { id: 'city', role: 'sub', text: (ar ? f.venue?.cityAr : f.venue?.cityEn) || '' }];
    case 'end': return [
      { id: 'close', role: 'hosts', text: (ar ? f.closing?.ar : f.closing?.en) || CLOSE[tone][i] },
      { id: 'rule', role: 'rule', text: '' },
      f.rsvp?.phone && { id: 'rsvp', role: 'small', text: ar ? `لتأكيد الحضور ${digits(f.rsvp.phone, f.digits)}${f.rsvp.by ? ' — قبل ' + f.rsvp.by : ''}` : `RSVP ${f.rsvp.phone}${f.rsvp.by ? ' · by ' + f.rsvp.by : ''}` },
      f.note?.ar && ar && { id: 'note', role: 'small', text: f.note.ar },
      f.note?.en && !ar && { id: 'note', role: 'small', text: f.note.en },
    ];
    default: return [];
  }
}

/** resolved lines for a scene: Arabic, English, or bilingual (Arabic leads, English follows quietly) */
export function sceneLines(f, scene) {
  const ov = scene.text || {}, apply = (ls, L) => ls.filter(Boolean).map((l) => ({ ...l, lang: L, text: ov[`${L}:${l.id}`] ?? l.text })).filter((l) => l.text || l.role === 'rule' || l.role === 'pin');
  if (f.lang === 'en') return apply(linesFor(f, scene.kind, 'en'), 'en');
  const ar = apply(linesFor(f, scene.kind, 'ar'), 'ar');
  if (f.lang !== 'both') return ar;
  const en = apply(linesFor(f, scene.kind, 'en'), 'en'), out = [];
  for (const l of ar) {
    out.push(l); const e = en.find((x) => x.id === l.id);
    if (e && ['names', 'hosts', 'text', 'verse', 'sub'].includes(l.role) && e.text && e.text !== l.text) out.push({ ...e, role: l.role === 'names' ? 'namesEn2' : 'echo' });
  }
  return out;
}
/** default (un-overridden) text of each line — for placeholders in the editor */
export function defaultLines(f, scene) { return sceneLines(f, { ...scene, text: {} }); }
