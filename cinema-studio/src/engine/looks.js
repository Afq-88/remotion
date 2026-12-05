// The "film language" catalogue: formats, grades, film stocks, type sets, camera moves, transitions, text effects.
export const FORMATS = {
  '9:16': { w: 1080, h: 1920, name: 'ستوري / ريلز', en: 'Story · Reels' },
  '4:5': { w: 1080, h: 1350, name: 'منشور إنستغرام', en: 'Feed post' },
  '1:1': { w: 1080, h: 1080, name: 'مربع', en: 'Square' },
  '16:9': { w: 1920, h: 1080, name: 'سينمائي عريض', en: 'Widescreen' },
};

/** colour grades — applied as blend-mode passes so they work in every browser */
export const GRADES = {
  portra: { name: 'بورترا دافئ', note: 'دفء الجلد وظلال مرفوعة كفيلم Kodak Portra — رومانسي وطبيعي.', contrast: 0.22, passes: [['#ffb36b', 0.16, 'soft-light'], ['#20304a', 0.1, 'lighten'], ['#fff1dc', 0.06, 'screen']] },
  goldnoir: { name: 'ذهبي ليلي', note: 'ظلال عميقة وذهب في الإضاءات — فخامة الحفلات الليلية.', contrast: 0.34, passes: [['#d9a441', 0.18, 'soft-light'], ['#1d1626', 0.18, 'multiply'], ['#ffd88a', 0.05, 'screen']] },
  dune: { name: 'تيل وبرتقالي', note: 'تباين الأزرق المخضر مع البرتقالي — لغة أفلام الصحراء الملحمية.', contrast: 0.3, passes: [['#0f5560', 0.2, 'soft-light'], ['#ff9f4a', 0.17, 'overlay'], ['#10202a', 0.1, 'multiply']] },
  bloom: { name: 'باستيل حالم', note: 'تباين منخفض وإضاءة حليبية — رقة الألوان المائية.', contrast: 0.06, passes: [['#ffe3ec', 0.14, 'screen'], ['#4a3640', 0.12, 'lighten'], ['#f7c6d0', 0.08, 'soft-light']] },
  silver: { name: 'فضي أحادي', note: 'أبيض وأسود بلمسة دافئة — أناقة كلاسيكية لا تشيخ.', contrast: 0.4, mono: 0.7, passes: [['#cbb68a', 0.08, 'color'], ['#0c0c0e', 0.1, 'multiply']] },
  amber: { name: 'كهرماني', note: 'ضوء الغروب على الخليج — دفء التراث.', contrast: 0.26, passes: [['#ff9a3c', 0.18, 'soft-light'], ['#3b2416', 0.1, 'multiply'], ['#ffe0b0', 0.05, 'screen']] },
  clean: { name: 'نظيف', note: 'بلا معالجة لونية — كما رُسم.', contrast: 0, passes: [] },
};

/** film stocks — texture & imperfection */
export const STOCKS = {
  digital: { name: 'رقمي نظيف', grain: 0, weave: 0, flicker: 0 },
  fine: { name: '٣٥ مم ناعم', grain: 0.06, weave: 0.35, flicker: 0.012 },
  classic: { name: '٣٥ مم كلاسيكي', grain: 0.11, weave: 0.7, flicker: 0.02 },
  vintage: { name: '١٦ مم قديم', grain: 0.18, weave: 1.2, flicker: 0.035 },
};

/** type sets — one display face with character + one quiet text face (never more) */
export const TYPESETS = {
  classic: { name: 'كلاسيكي فاخر', namesAr: ['Aref Ruqaa', 700], namesEn: ['Playfair Display', 400, 'italic'], textAr: ['Amiri', 400], textEn: ['Cormorant Garamond', 400], label: ['Cinzel', 400] },
  romance: { name: 'رومانسي', namesAr: ['Aref Ruqaa', 700], namesEn: ['Great Vibes', 400], textAr: ['Amiri', 400], textEn: ['Cormorant Garamond', 400, 'italic'], label: ['Cormorant Garamond', 600] },
  heritage: { name: 'تراثي كوفي', namesAr: ['Reem Kufi', 700], namesEn: ['Cinzel', 600], textAr: ['El Messiri', 400], textEn: ['Marcellus', 400], label: ['Cinzel', 400] },
  modern: { name: 'عصري ديدون', namesAr: ['El Messiri', 700], namesEn: ['Bodoni Moda', 400, 'italic'], textAr: ['IBM Plex Sans Arabic', 400], textEn: ['Bodoni Moda', 400], label: ['Bodoni Moda', 600] },
  scripture: { name: 'نسخي وقور', namesAr: ['Amiri', 700], namesEn: ['Cormorant Garamond', 600], textAr: ['Amiri', 400], textEn: ['Cormorant Garamond', 400], label: ['Marcellus', 400] },
};

/** camera moves: base framing offset + motion over the shot (x,y in frame fractions, z = zoom) */
export const CAMERAS = {
  push: { name: 'دفع للأمام', note: 'اقتراب بطيء يشد الانتباه نحو المركز', from: [0, 0, 0], to: [0, 0, 0.09] },
  pull: { name: 'انسحاب', note: 'ابتعاد يكشف المشهد — مثالي للختام', from: [0, 0, 0.11], to: [0, 0, 0] },
  panL: { name: 'تحريك أفقي', note: 'حركة جانبية تمنح عمقاً عبر اختلاف سرعات الطبقات', from: [0.05, 0, 0.05], to: [-0.05, 0, 0.05] },
  panR: { name: 'تحريك عكسي', note: 'نفس التحريك بالاتجاه المعاكس لكسر التكرار', from: [-0.05, 0, 0.05], to: [0.05, 0, 0.05] },
  crane: { name: 'رافعة', note: 'صعود عمودي يكشف السماء — افتتاح ملحمي', from: [0, 0.07, 0.06], to: [0, -0.05, 0.02] },
  drift: { name: 'طفو', note: 'حركة حالمة شبه ثابتة', from: [0.015, 0.01, 0.04], to: [-0.015, -0.01, 0.06] },
  still: { name: 'ثابت', note: 'هدوء تام ليُقرأ النص الطويل', from: [0, 0, 0.03], to: [0, 0, 0.035] },
};

export const TRANSITIONS = {
  dissolve: { name: 'ذوبان', note: 'انتقال ناعم — الأكثر أناقة' },
  dip: { name: 'إظلام', note: 'إغلاق للسواد ثم فتح — فاصل درامي بين فصلين' },
  flash: { name: 'وميض ضوء', note: 'تسرب ضوئي دافئ — للحظة الذروة' },
  wipe: { name: 'مسح ناعم', note: 'كشف اتجاهي بحافة ناعمة' },
  cut: { name: 'قطع مباشر', note: 'حاد وسريع — للإيقاع العصري' },
};

export const TEXTFX = {
  rise: { name: 'صعود ناعم', note: 'كل سطر يصعد ويتضح على التوالي' },
  mask: { name: 'كشف بالحبر', note: 'يُكشف النص باتجاه الكتابة كأنه يُخط' },
  shine: { name: 'لمعة ذهبية', note: 'صعود ثم شعاع ضوء يعبر الحروف' },
  track: { name: 'تباعد سينمائي', note: 'الحروف اللاتينية تتقارب ببطء كعناوين الأفلام' },
  glow: { name: 'توهج', note: 'يظهر من الضوء — حالم' },
};

export const LETTERBOX = { off: 'بدون', thin: 'إطار رفيع', cinema: 'سينما ٢.٣٩' };
