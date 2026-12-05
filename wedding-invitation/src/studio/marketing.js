// Marketing kit for a digital-invitation business: branded carousel slides (price list, additions, FAQ, process, CTA),
// scroll-stopping reel hooks, captions, a reel shot list and a 7-day content calendar.
import { THEME_DEFAULTS } from './presets.js';

export const DEFAULT_BIZ = {
  brand: 'اسم متجرك', handle: '@yourbrand', whatsapp: '', currency: 'د.ك', lead: '٧–١٤ يوماً',
  services: [{ n: 'بطاقة رقمية', p: '5' }, { n: 'فيديو عادي', p: '10' }, { n: 'فيديو متحرك', p: '15' }, { n: 'شعار بالاسم (Logo)', p: '15' }],
  additions: [{ n: 'بطاقة إضافية', p: '3' }, { n: 'ملف التوزيعات', p: '10' }, { n: 'عدسة سناب', p: '5' }, { n: 'فيديو', p: '7' }],
  faq: [{ q: 'ما هو الشعار (Logo)؟', a: 'تصميم خاص بالاسم يكون مرسوماً يدوياً وليس خطاً جاهزاً.' }, { q: 'هل يمكن تعديل التصميم؟', a: 'نعم، تعديلان مشمولان قبل الاعتماد النهائي.' }, { q: 'كم مدة التسليم؟', a: 'من ٧ إلى ١٤ يوماً من تاريخ الدفع.' }],
  steps: ['اختيار الثيم والألوان', 'استلام ٢–٣ تصاميم مقترحة', 'تعديل واعتماد التصميم', 'التسليم بصيغة رابط / فيديو'],
  cta: 'للطلب راسلنا على واتساب',
};
export const SLIDES = [['cover', 'الغلاف'], ['prices', 'قائمة الأسعار'], ['adds', 'الإضافات'], ['faq', 'أسئلة مكررة'], ['steps', 'خطوات الطلب'], ['cta', 'اطلب الآن']];

const wrap = (x, text, maxW) => { const words = String(text).split(/\s+/), lines = []; let cur = ''; for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; };

export async function renderSlide(kind, biz, d, W = 1080, H = 1350) {
  const pal = { ...THEME_DEFAULTS[d.theme], ...Object.fromEntries(Object.entries(d.palette || {}).filter(([, v]) => v)) };
  const nf = d.fonts?.namesAr || 'Aref Ruqaa', bf = d.fonts?.bodyAr || 'IBM Plex Sans Arabic';
  await Promise.all([`700 60px "${nf}"`, `400 30px "${bf}"`].map((f) => document.fonts.load(f, 'أبجد').catch(() => 0)));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'center';
  x.fillStyle = pal.paper; x.fillRect(0, 0, W, H);
  // paper wash
  const g = x.createRadialGradient(W * 0.3, H * 0.1, 0, W * 0.3, H * 0.1, W); g.addColorStop(0, pal.paper2); g.addColorStop(1, pal.paper); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // arch frame (the classic invitation-menu look)
  const ax = 150, aw = W - 300, ay = 250, ah = H - 360, rr = aw / 2;
  x.strokeStyle = pal.ink; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay + ah); x.lineTo(ax, ay + rr); x.arc(W / 2, ay + rr, rr, Math.PI, 0); x.lineTo(ax + aw, ay + ah); x.closePath(); x.stroke();
  const title = (t, sub) => { x.fillStyle = pal.ink; x.font = `700 84px "${nf}"`; x.fillText(t, W / 2, 150); x.fillStyle = pal.gold; x.font = `400 26px "${bf}"`; x.fillText(sub, W / 2, 205); x.fillRect(W / 2 - 60, 222, 120, 2); };
  const foot = () => { x.fillStyle = pal.inkSoft; x.font = `400 30px "${bf}"`; x.fillText(`${biz.brand}  ·  ${biz.handle}`, W / 2, H - 52); };
  const rows = (list, y0) => { x.font = `500 44px "${bf}"`; list.forEach((it, i) => { const y = y0 + i * 118; x.fillStyle = pal.ink; x.textAlign = 'right'; x.fillText(it.n, W - 240, y); x.textAlign = 'left'; x.fillStyle = pal.gold; x.font = `700 46px "${bf}"`; x.fillText(`${it.p} ${biz.currency}`, 240, y); x.font = `500 44px "${bf}"`; x.strokeStyle = pal.paper2; x.lineWidth = 2; x.beginPath(); x.moveTo(230, y + 34); x.lineTo(W - 230, y + 34); x.stroke(); }); x.textAlign = 'center'; };
  if (kind === 'cover') {
    x.fillStyle = pal.ink; x.font = `700 130px "${nf}"`; x.fillText(biz.brand, W / 2, ay + rr + 120); x.fillStyle = pal.gold; x.font = `400 38px "${bf}"`; x.fillText('بطاقات ودعوات رقمية', W / 2, ay + rr + 200);
    x.fillStyle = pal.inkSoft; x.font = `400 30px "${bf}"`; x.fillText('تصاميم خاصة لكل مناسبة', W / 2, ay + rr + 270); x.fillStyle = pal.ink; x.font = `400 26px "${bf}"`; x.fillText('SWIPE  ←', W / 2, H - 300);
  } else if (kind === 'prices') { title('قائمة الأسعار', 'PRICE LIST'); rows(biz.services, ay + rr + 60); }
  else if (kind === 'adds') { title('الإضافات', 'ADDITIONS'); rows(biz.additions, ay + rr + 60); }
  else if (kind === 'faq') {
    title('أسئلة مكررة', 'FAQ'); let y = ay + rr + 20; biz.faq.slice(0, 4).forEach((f) => { x.fillStyle = pal.ink; x.font = `700 40px "${bf}"`; wrap(x, `• ${f.q}`, aw - 120).forEach((l) => { x.fillText(l, W / 2, y); y += 54; }); x.fillStyle = pal.inkSoft; x.font = `400 32px "${bf}"`; wrap(x, f.a, aw - 120).forEach((l) => { x.fillText(l, W / 2, y); y += 46; }); y += 34; });
  } else if (kind === 'steps') {
    title('خطوات الطلب', 'HOW IT WORKS'); biz.steps.slice(0, 5).forEach((s, i) => { const y = ay + rr + 80 + i * 130; x.fillStyle = pal.gold; x.beginPath(); x.arc(W / 2 + aw / 2 - 90, y - 14, 34, 0, 7); x.fill(); x.fillStyle = pal.paper; x.font = `700 36px "${bf}"`; x.fillText(String(i + 1), W / 2 + aw / 2 - 90, y - 1); x.fillStyle = pal.ink; x.font = `500 40px "${bf}"`; x.textAlign = 'right'; x.fillText(s, W / 2 + aw / 2 - 160, y); x.textAlign = 'center'; });
    x.fillStyle = pal.inkSoft; x.font = `400 30px "${bf}"`; x.fillText(`مدة التسليم: ${biz.lead}`, W / 2, ay + ah - 70);
  } else { title('اطلب الآن', 'ORDER'); x.fillStyle = pal.ink; x.font = `700 70px "${nf}"`; x.fillText(biz.cta, W / 2, ay + rr + 140); x.fillStyle = pal.gold; x.font = `700 56px "${bf}"`; x.fillText(biz.whatsapp || biz.handle, W / 2, ay + rr + 260); x.fillStyle = pal.inkSoft; x.font = `400 32px "${bf}"`; x.fillText(biz.handle, W / 2, ay + rr + 330); }
  foot();
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

export function copyKit(biz, d) {
  const ev = { wedding: 'زفافكم', engagement: 'خطوبتكم', birthday: 'عيد ميلادكم', graduation: 'تخرجكم', baby: 'مولودكم', custom: 'مناسبتكم' }[d.event] || 'مناسبتكم';
  const hooks = [`تخيّل ضيوفك وهم يفتحون هذه الدعوة 💌`, `٣ ثوانٍ فقط… وتبدأ الفرحة ✨`, `هذا ما ينتظر ضيوفك عند فتح الظرف`, `دعوة ${ev} تُرى مرة واحدة وتُذكر دائماً`, `اسمكم بخط يد… وليس خطاً جاهزاً`, `قبل أن يصلوا للقاعة، سيعيشون الحفل من الرابط`, `لو كانت دعوتك كتاباً… هذا غلافه 📖`];
  const captions = [
    `تخيّل ضيوفك وهم يفتحون هذه الدعوة 💌\nظرف يُفتح، موسيقى هادئة، قصة تُروى، وعدّاد تنازلي لليوم الكبير.\n\n${biz.cta} ← ${biz.whatsapp || biz.handle}\n\n#دعوات_رقمية #دعوة_زفاف #بطاقات_دعوة #${(biz.brand || '').replace(/\s/g, '_')}`,
    `ما الفرق بين بطاقة عادية ودعوة رقمية؟\n• تفتح بلمسة وتُشارك بضغطة\n• رابط شخصي لكل ضيف\n• رد الحضور يصلك مباشرة\n• خرائط وموعد يُضاف للتقويم\n\n${biz.cta}`,
    `${biz.services[0]?.n || 'بطاقة'} تبدأ من ${biz.services[0]?.p || ''} ${biz.currency} فقط 🤍\nمدة التسليم ${biz.lead}.\nراسلنا لنصمم دعوتك.`,
  ];
  const shots = ['اللقطة ١ (٠–٢ث): الجوال في اليد تحت ضوء دافئ — يظهر الظرف المغلق بشريطته', 'اللقطة ٢ (٢–٥ث): لمسة واحدة فيُفتح الظرف وتخرج البطاقة', 'اللقطة ٣ (٥–٨ث): اسم العروسين يظهر بحركة هادئة — اقتراب بطيء', 'اللقطة ٤ (٨–١١ث): تمرير بالإصبع: العدّاد ← القصة ← البرنامج', 'اللقطة ٥ (١١–١٥ث): القسم الداكن للقاعة ثم شاشة الرد — ثم نص الدعوة للطلب'];
  const tips = ['نص الخطاف في أول سطر وبأقل من ٦ كلمات', 'مدة الريل ١٢–١٥ ثانية — أقصر من ١٨', 'موسيقى آلية هادئة (بيانو/كمان) مرخّصة', 'لا تُظهر كل شيء: اترك فضول المشاهد للرابط', 'اختم بشاشة الاسم الأجمل ثم النداء للطلب في الشرح', 'صوّر بيدك وبضوء طبيعي: اللقطة «الحقيقية» تبيع أكثر من لقطة الشاشة'];
  const plan = [['السبت', 'ريل: عيّنة دعوة كاملة (الخطاف + لقطات الجوال)'], ['الأحد', 'كاروسيل: قائمة الأسعار + الإضافات'], ['الاثنين', 'ريل قصير: كيف يُكتب الاسم بخط يد (قبل/بعد)'], ['الثلاثاء', 'كاروسيل: أسئلة مكررة'], ['الأربعاء', 'ستوري: استطلاع «أي لوحة ألوان تفضّلون؟»'], ['الخميس', 'ريل: ردّ فعل عميل/صورة من مناسبة حقيقية'], ['الجمعة', 'كاروسيل: خطوات الطلب + عرض محدود']];
  return { hooks, captions, shots, tips, plan };
}
