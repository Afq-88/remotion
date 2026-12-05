import { EVENTS } from '../i18n.js';

export const ART_THEMES = [
  { id: 'mediterranean', name: 'الساحل المتوسطي', sub: 'باستيل · قرية على المنحدرات' },
  { id: 'kuwaiti-heritage', name: 'التراث الكويتي', sub: 'غروب الخليج · أبراج · لانش' },
  { id: 'garden', name: 'حديقة الورود', sub: 'أخضر ناعم · مظلة زهور' },
  { id: 'royal-night', name: 'الليلة الملكية', sub: 'كحلي وذهبي · قصر وهلال' },
  { id: 'watercolor', name: 'ألوان مائية ناعمة', sub: 'وردي وأزرق باهت · أغصان خطية' },
  { id: 'impasto', name: 'لوحة زيتية ساحلية', sub: 'كوبالت وتيراكوتا · ضربات فرشاة' },
];
export const EVENT_LIST = Object.entries(EVENTS).map(([id, e]) => ({ id, label: e.label }));
export const SINGLE_HOST = new Set(['birthday', 'graduation', 'baby']);

/** art slots users can replace with their own paintings */
export const SLOTS = [
  { id: 'hero-sky', name: 'سماء الغلاف', hint: '9:16 · خلفية كاملة', w: 1290 },
  { id: 'hero-scene', name: 'المعلم (وسط)', hint: '9:16 · شفاف أعلى الصورة', w: 1290 },
  { id: 'hero-fore', name: 'المقدمة (زهور)', hint: '9:16 · شفاف', w: 1290 },
  { id: 'frame', name: 'إطار العدّاد', hint: '3:4 · الوسط شفاف', w: 1000 },
  { id: 'clouds', name: 'خلفية القصة', hint: 'تتكرر أفقياً', w: 1600 },
  { id: 'venue', name: 'لوحة القاعة', hint: '9:16 · النصف السفلي داكن', w: 1290 },
];

const P = (name, v) => ({ name, v });
export const PALETTES = [
  P('افتراضي (حسب الثيم)', {}),
  P('لافندر وعاج', { paper: '#f8f3ea', paper2: '#eee6f3', ink: '#3a3363', inkSoft: '#675f8f', accent: '#b49bd3', gold: '#b08d4e', heroInk: '#2f2f66', dark: '#1b1838', darkInk: '#f4ead6', ic1: '#e9a0b6', ic2: '#8f86d6', ic3: '#d6b25e', ic4: '#c9b5e3', envA: '#fbf6ec', envB: '#efe4d3', ribbon1: '#ffffff', ribbon2: '#e9e1f6' }),
  P('وردي بودرة وذهب', { paper: '#fbf3ef', paper2: '#f3e2dc', ink: '#5a2f3a', inkSoft: '#8d6068', accent: '#e8b4bc', gold: '#b88a4a', heroInk: '#5a2f3a', dark: '#2b1519', darkInk: '#f8e9dc', ic1: '#e58aa0', ic2: '#c98a8a', ic3: '#d4a954', ic4: '#f3c9cf', envA: '#fff7f3', envB: '#f3dfd7', ribbon1: '#f3c9cf', ribbon2: '#e09aa8' }),
  P('بورجوندي وذهب', { paper: '#f6ecdc', paper2: '#ecd9b9', ink: '#4a1a24', inkSoft: '#7a4a4f', accent: '#9b2335', gold: '#a87a2c', heroInk: '#fff1d6', dark: '#1c0b12', darkInk: '#f7e9c8', ic1: '#a02a3d', ic2: '#5a1626', ic3: '#c99a3c', ic4: '#e1b983', envA: '#f7ecd6', envB: '#e8d5b0', ribbon1: '#8e1f33', ribbon2: '#6a1424' }),
  P('زمردي وكريمي', { paper: '#f4f1e4', paper2: '#e3e8d2', ink: '#1f4a3a', inkSoft: '#527064', accent: '#6f9f86', gold: '#b3925a', heroInk: '#1f4a3a', dark: '#0d2a22', darkInk: '#f1efdc', ic1: '#d98a7a', ic2: '#4d8a70', ic3: '#d4b05a', ic4: '#bfdcc9', envA: '#f8f5e6', envB: '#e6e3cb', ribbon1: '#2f6a52', ribbon2: '#1f4a3a' }),
  P('أزرق ملكي', { paper: '#f2f4f9', paper2: '#dfe5f1', ink: '#16254d', inkSoft: '#4d5b86', accent: '#6f86c4', gold: '#b08d4e', heroInk: '#16254d', dark: '#0a1330', darkInk: '#eef1fa', ic1: '#6f86c4', ic2: '#16254d', ic3: '#d4b05a', ic4: '#b9c6e8', envA: '#f7f8fc', envB: '#dfe5f1', ribbon1: '#2c4a9a', ribbon2: '#16254d' }),
  P('رمادي أنيق', { paper: '#f4f3f1', paper2: '#e6e4e0', ink: '#2b2b33', inkSoft: '#66666f', accent: '#9a9aa6', gold: '#a08a5c', heroInk: '#2b2b33', dark: '#16161c', darkInk: '#f1efe9', ic1: '#8a8a98', ic2: '#2b2b33', ic3: '#b8a06a', ic4: '#cfcfd6', envA: '#f8f7f5', envB: '#e6e4e0', ribbon1: '#3a3a44', ribbon2: '#22222a' }),
  P('غروب ذهبي', { paper: '#fbf1e2', paper2: '#f3dcc0', ink: '#5a2a1a', inkSoft: '#8a5a44', accent: '#e08a4a', gold: '#b87a2a', heroInk: '#fff4dc', dark: '#2a1208', darkInk: '#fbe9c8', ic1: '#e07a4a', ic2: '#8a3a2a', ic3: '#e0a840', ic4: '#f3c99a', envA: '#fff5e6', envB: '#f0d9b9', ribbon1: '#d9803a', ribbon2: '#a85a22' }),
];
export const PAL_GROUPS = [
  { name: 'الصفحة', keys: [['paper', 'الخلفية'], ['paper2', 'خلفية ثانوية'], ['ink', 'النص'], ['inkSoft', 'نص خافت'], ['accent', 'لون مميز'], ['gold', 'الذهبي/الخطوط']] },
  { name: 'الغلاف', keys: [['heroInk', 'نص الغلاف']] },
  { name: 'قسم القاعة (داكن)', keys: [['dark', 'خلفية داكنة'], ['darkInk', 'نص فاتح']] },
  { name: 'الأيقونات', keys: [['ic1', 'لون ١'], ['ic2', 'لون ٢'], ['ic3', 'لون ٣'], ['ic4', 'لون ٤']] },
  { name: 'الظرف', keys: [['envA', 'الظرف (فاتح)'], ['envB', 'الظرف (غامق)'], ['ribbon1', 'الشريطة'], ['ribbon2', 'ظل الشريطة']] },
];
export const FONTS = {
  namesAr: ['Aref Ruqaa', 'Aref Ruqaa Ink', 'Reem Kufi', 'Amiri', 'Mirza', 'Gulzar', 'Lateef', 'Scheherazade New', 'Rakkas', 'Jomhuria', 'Vibes', 'Blaka', 'El Messiri', 'Kufam', 'Lalezar', 'Katibeh'],
  bodyAr: ['IBM Plex Sans Arabic', 'Tajawal', 'Noto Naskh Arabic', 'Amiri'],
  namesEn: ['Cormorant Garamond', 'Playfair Display', 'Great Vibes', 'Parisienne', 'Allura', 'Pinyon Script', 'Bodoni Moda', 'Italiana', 'Cinzel'],
  bodyEn: ['EB Garamond', 'Cormorant Garamond', 'Playfair Display'],
};
export const ICON_NAMES = [['toast', 'نخب'], ['cake', 'كيكة'], ['bouquet', 'ورد'], ['car', 'سيارة'], ['dinner', 'عشاء'], ['shoes', 'رقص'], ['sparkler', 'ألعاب نارية'], ['moon', 'هلال'], ['dallah', 'دلّة'], ['bukhoor', 'بخور'], ['dates', 'تمر'], ['oud', 'عود']];
export const SECTIONS = [['count', 'العدّ التنازلي'], ['story', 'القصة'], ['day', 'برنامج اليوم'], ['celebration', 'القاعات'], ['rsvp', 'تأكيد الحضور']];
export const OFFSETS = ['+03:00', '+04:00', '+02:00', '+01:00', '+00:00', '+05:30', '+08:00', '-05:00', '-08:00'];

const bi = (ar, en = '') => ({ ar, en });
const SCHEDULE = {
  wedding: [['19:30', bi('استقبال الضيوف', 'Welcome & Arrivals'), 'toast'], ['20:30', bi('زفة العروسين', "The Couple's Entrance"), 'bouquet'], ['21:30', bi('العشاء', 'Dinner'), 'dinner'], ['22:30', bi('قطع الكيكة', 'Cake Cutting'), 'cake']],
  engagement: [['19:30', bi('استقبال الضيوف', 'Welcome'), 'toast'], ['20:30', bi('تبادل الخواتم', 'Ring Exchange'), 'bouquet'], ['21:30', bi('العشاء', 'Dinner'), 'dinner']],
  birthday: [['19:00', bi('الاستقبال', 'Arrivals'), 'toast'], ['20:00', bi('الألعاب والمفاجآت', 'Games & Surprises'), 'sparkler'], ['21:00', bi('قطع الكيكة', 'Cake'), 'cake']],
  graduation: [['18:00', bi('الاستقبال', 'Arrivals'), 'toast'], ['19:00', bi('كلمة الخريج', "Graduate's Speech"), 'moon'], ['20:00', bi('العشاء', 'Dinner'), 'dinner']],
  baby: [['17:00', bi('الاستقبال', 'Welcome'), 'bouquet'], ['18:00', bi('كشف المفاجأة', 'The Reveal'), 'sparkler'], ['19:00', bi('الضيافة', 'Refreshments'), 'cake']],
  custom: [['19:00', bi('الاستقبال', 'Arrivals'), 'toast'], ['20:00', bi('البرنامج الرئيسي', 'Main Programme'), 'moon']],
};
const slugify = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const uid = () => Math.random().toString(36).slice(2, 8);

/** fresh invitation with sensible placeholder content */
export function starter(type = 'wedding', theme = 'mediterranean') {
  const single = SINGLE_HOST.has(type), y = new Date().getFullYear() + 1;
  const names = { bride: single ? 'Name' : 'Sara', groom: single ? '' : 'Ahmad', brideAr: single ? 'الاسم' : 'سارة', groomAr: single ? '' : 'أحمد' };
  return {
    slug: `${slugify(names.bride) || 'invite'}${single ? '' : '-' + slugify(names.groom)}-${uid()}`.replace(/-+$/, ''),
    theme, event: type, lang: ['ar', 'en'], defaultLang: 'ar', couple: names,
    date: `${y}-04-24T19:30:00+03:00`, city: bi('الكويت', 'Kuwait'), kicker: bi('', ''),
    story: [bi('البداية', 'The Beginning'), bi('الرحلة', 'The Journey')].map((t) => ({ title: t, text: bi('اكتب هنا قصتك بأسلوبك…', 'Write your story here…') })),
    schedule: SCHEDULE[type].map(([time, title, icon]) => ({ time, title, icon })),
    venues: [{ audience: 'all', name: bi('اسم القاعة', 'Venue name'), address: bi('المنطقة، المدينة', 'Area, City'), mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kuwait', date: '' }],
    dressCode: bi('رسمي', 'Formal'), music: '', musicCfg: { source: 'synth', volume: 0.9, fade: 1.5, loop: true, start: 0 }, synth: { mood: 'tender', key: 2, tempo: 1, density: 0.55, seed: 1 }, sections: ['count', 'story', 'day', 'celebration', 'rsvp'],
    og: { title: '', description: '', image: '' }, rsvp: { endpoint: 'GOOGLE_APPS_SCRIPT_URL', deadline: '', maxPlusOnes: 1 },
    guests: {}, palette: {}, fonts: {}, assets: {},
  };
}
/** make every localisable field an {ar,en} object so editors can bind to it */
export function normalize(d) {
  const o = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? { ar: v.ar ?? '', en: v.en ?? '' } : { ar: v ?? '', en: v ?? '' });
  d.city = o(d.city); d.dressCode = o(d.dressCode); d.kicker = o(d.kicker || '');
  if (!d.kicker.ar && !d.kicker.en) d.kicker = { ar: '', en: '' };
  (d.story ||= []).forEach((c) => { c.title = o(c.title); c.text = o(c.text); });
  (d.schedule ||= []).forEach((c) => { c.title = o(c.title); });
  (d.venues ||= []).forEach((v) => { v.name = o(v.name); v.address = o(v.address); v.date ||= ''; });
  d.og ||= { title: '', description: '', image: '' }; d.rsvp ||= { endpoint: '', deadline: '', maxPlusOnes: 1 };
  d.palette ||= {}; d.fonts ||= {}; d.assets ||= {}; d.motion ||= {}; d.musicCfg ||= {}; d.synth ||= {}; d.nameStyle ||= {}; d.guests ||= {}; d.event ||= 'wedding'; d.lang ||= ['ar', 'en'];
  d.sections ||= SECTIONS.map((s) => s[0]); d.couple ||= {}; ['bride', 'groom', 'brideAr', 'groomAr'].forEach((k) => (d.couple[k] ||= ''));
  return d;
}

const D = (o) => o;
export const THEME_DEFAULTS = {
  watercolor: D({ paper: '#faf3f0', paper2: '#f1e0dc', ink: '#5b3f45', inkSoft: '#7d5d62', accent: '#d9a9a4', gold: '#9d7660', heroInk: '#7d4f55', dark: '#2b1d27', darkInk: '#f6e7df', ic1: '#e3a3a8', ic2: '#9fb7d1', ic3: '#cdaa7d', ic4: '#f1d3cf', envA: '#fdf8f5', envB: '#efddd8', ribbon1: '#e6b8b8', ribbon2: '#cf9a9d' }),
  impasto: D({ paper: '#f3eef0', paper2: '#e2dce6', ink: '#26324d', inkSoft: '#4f5a78', accent: '#2d56a3', gold: '#9a5f38', heroInk: '#1f2a4a', dark: '#1c2420', darkInk: '#e8ecea', ic1: '#c4573e', ic2: '#2d56a3', ic3: '#d9b45a', ic4: '#9fb59a', envA: '#f4efe7', envB: '#e1d9cc', ribbon1: '#ffffff', ribbon2: '#dcd5e6' }),
  mediterranean: D({ paper: '#f8f3ea', paper2: '#efe6d8', ink: '#34345c', inkSoft: '#5d5a82', accent: '#b49bd3', gold: '#b08d4e', heroInk: '#2f2f66', dark: '#0f2a27', darkInk: '#f4ead6', ic1: '#e9a0b6', ic2: '#7fa3cf', ic3: '#d6b25e', ic4: '#c9b5e3', envA: '#fbf6ec', envB: '#efe4d3', ribbon1: '#ffffff', ribbon2: '#efe8f7' }),
  'kuwaiti-heritage': D({ paper: '#f5ecda', paper2: '#ead9b8', ink: '#4a1a24', inkSoft: '#7a4a4f', accent: '#9b2335', gold: '#a87a2c', heroInk: '#fff1d6', dark: '#0c1530', darkInk: '#f7e9c8', ic1: '#a02a3d', ic2: '#1d2a52', ic3: '#c99a3c', ic4: '#e1b983', envA: '#f7ecd6', envB: '#e8d5b0', ribbon1: '#8e1f33', ribbon2: '#6a1424' }),
  garden: D({ paper: '#f6f8ef', paper2: '#e9eedb', ink: '#2f4a3c', inkSoft: '#5b7566', accent: '#8fb39a', gold: '#b3925a', heroInk: '#2c4a3a', dark: '#11271d', darkInk: '#f1efdc', ic1: '#f0a99a', ic2: '#7fa88a', ic3: '#d9b25e', ic4: '#cfe3cf', envA: '#fbf8ee', envB: '#ece6d2', ribbon1: '#f4c6b4', ribbon2: '#e0a08a' }),
  'royal-night': D({ paper: '#121a3d', paper2: '#0c1230', ink: '#f2e6c4', inkSoft: '#c9bd98', accent: '#d9b86a', gold: '#d9b86a', heroInk: '#f6e9c6', dark: '#070b22', darkInk: '#f6e9c6', ic1: '#d9b86a', ic2: '#8ea2d8', ic3: '#f0d98a', ic4: '#3a4a8a', envA: '#1c2550', envB: '#10173a', ribbon1: '#d9b86a', ribbon2: '#a8863a' }),
};
