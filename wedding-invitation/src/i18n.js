export const UI = {
  ar: {
    tap: 'اضغط لفتح الدعوة', welcome: 'حياكم الله', welcomeGeneric: 'حياكم الله',
    invite: 'يتشرف أهل العروسين بدعوتكم لحضور حفل زفاف',
    and: 'و', date: 'التاريخ',
    countdown: 'العدّ التنازلي لليوم الموعود', days: 'يوم', hours: 'ساعة', minutes: 'دقيقة', seconds: 'ثانية',
    today: 'اليوم هو يومنا ✨', after: 'شكراً لأنكم شاركتونا فرحتنا',
    story: 'قصتنا', day: 'برنامج الحفل', celebration: 'حفل الزفاف',
    women: 'حفل النساء', men: 'حفل الرجال', all: 'الحفل',
    map: 'الموقع على الخريطة', calendar: 'أضف للتقويم', gcal: 'تقويم قوقل', ics: 'ملف التقويم',
    dress: 'الزي المناسب',
    rsvp: 'تأكيد الحضور', rsvpLead: 'يسعدنا تأكيدكم قبل',
    name: 'الاسم', yes: 'إن شاء الله بحضر', no: 'أعتذر عن الحضور', seats: 'عدد الحضور', message: 'كلمة للعروسين (اختياري)',
    send: 'أرسل ردّي', sending: 'جاري الإرسال…', error: 'صار خلل بسيط، جرّب مرة ثانية.',
    thanks: 'تسلمون! وصلنا ردكم', thanksNo: 'الله يسعدكم، ونقدّر ردكم',
    pass: 'بطاقة الدخول', passFor: 'مدعو', admit: 'عدد المقاعد', save: 'احفظها في الصور', saved: 'تم الحفظ',
    edit: 'تعديل الرد', footer: 'ننتظركم بكل حب', music: 'الموسيقى', lang: 'English', required: 'مطلوب',
  },
  en: {
    tap: 'Tap to open', welcome: 'Welcome', welcomeGeneric: 'Welcome',
    invite: 'Together with their families, invite you to celebrate the wedding of',
    and: '&', date: 'Date',
    countdown: 'Counting down to the big day', days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds',
    today: 'Today is the day ✨', after: 'Thank you for celebrating with us',
    story: 'Our Story', day: 'The Day', celebration: 'The Celebration',
    women: "Women's Celebration", men: "Men's Celebration", all: 'The Celebration',
    map: 'Open in Maps', calendar: 'Add to calendar', gcal: 'Google Calendar', ics: 'Calendar file',
    dress: 'Dress code',
    rsvp: 'RSVP', rsvpLead: 'Kindly reply by',
    name: 'Full name', yes: 'Joyfully accepts', no: 'Regretfully declines', seats: 'Guests attending', message: 'A note for the couple (optional)',
    send: 'Send reply', sending: 'Sending…', error: 'Something went wrong, please try again.',
    thanks: 'We received your reply', thanksNo: 'Thank you for letting us know',
    pass: 'Entry pass', passFor: 'Guest', admit: 'Seats', save: 'Save to Photos', saved: 'Saved',
    edit: 'Edit reply', footer: 'With all our love', music: 'Music', lang: 'العربية', required: 'Required',
  },
};
/** resolve a localisable value: string | {ar,en} */
export const L = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] ?? v.ar ?? v.en ?? '' : v ?? '');
export const num = (n, lang) => String(n).padStart(2, '0').replace(/\d/g, (d) => (lang === 'ar' ? '٠١٢٣٤٥٦٧٨٩'[d] : d));

/** Event-type copy presets. `title(a,b)` builds the aria/calendar title. */
export const EVENTS = {
  wedding: { label: 'زفاف', ar: { invite: 'يتشرف أهل العروسين بدعوتكم لحضور حفل زفاف', celebration: 'حفل الزفاف', story: 'قصتنا' }, en: {},
    title: (l, a, b) => (l === 'ar' ? `زفاف ${a} و${b}` : `${a} & ${b}'s Wedding`) },
  engagement: { label: 'خطوبة', ar: { invite: 'يسعدنا دعوتكم لحضور حفل خطوبة', celebration: 'حفل الخطوبة', story: 'حكايتنا' },
    en: { invite: 'You are warmly invited to the engagement of', celebration: 'The Engagement', story: 'Our Story' },
    title: (l, a, b) => (l === 'ar' ? `خطوبة ${a} و${b}` : `${a} & ${b}'s Engagement`) },
  birthday: { label: 'عيد ميلاد', ar: { invite: 'يسعدنا دعوتكم للاحتفال بعيد ميلاد', celebration: 'الاحتفال', story: 'رحلتي' },
    en: { invite: 'Join us to celebrate the birthday of', celebration: 'The Party', story: 'The Journey' },
    title: (l, a) => (l === 'ar' ? `عيد ميلاد ${a}` : `${a}'s Birthday`) },
  graduation: { label: 'تخرج', ar: { invite: 'بكل فخر ندعوكم لحضور حفل تخرج', celebration: 'حفل التخرج', story: 'المشوار' },
    en: { invite: 'With great pride, we invite you to the graduation of', celebration: 'The Ceremony', story: 'The Journey' },
    title: (l, a) => (l === 'ar' ? `حفل تخرج ${a}` : `${a}'s Graduation`) },
  baby: { label: 'مولود جديد', ar: { invite: 'يسعدنا دعوتكم للاحتفال بقدوم المولود', celebration: 'حفل الاستقبال', story: 'حكاية الانتظار' },
    en: { invite: 'Please join us to welcome', celebration: 'The Welcome', story: 'The Wait' },
    title: (l, a) => (l === 'ar' ? `استقبال ${a}` : `Welcoming ${a}`) },
  custom: { label: 'مناسبة أخرى', ar: { invite: 'يسرنا دعوتكم لحضور', celebration: 'المناسبة', story: 'عن المناسبة' },
    en: { invite: 'You are cordially invited to', celebration: 'The Event', story: 'About' },
    title: (l, a, b) => (b ? `${a} & ${b}` : a) },
};
/** UI strings for a language, specialised by event type + the host's own invitation line. */
export function ui(lang, d) {
  const ev = EVENTS[d?.event] || EVENTS.wedding;
  const custom = d?.kicker?.[lang];
  return { ...UI[lang], ...(ev[lang] || {}), ...(custom ? { invite: custom } : {}), ...(d?.texts?.[lang] || {}) };
}
export const eventTitle = (d, lang, a, b) => (EVENTS[d?.event] || EVENTS.wedding).title(lang, a, b);

export const SINGLE = new Set(['birthday', 'graduation', 'baby']);
