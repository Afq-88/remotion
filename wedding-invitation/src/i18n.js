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
