# 💌 Luxury Digital Invitation + Invitation Studio

> **جديد: استيديو الدعوات** — `npm run dev` ثم افتح `/studio.html`. محرّر بصري كامل (معاينة حيّة للدعوة الحقيقية) يصنع دعوات زفاف/خطوبة/عيد ميلاد/تخرج/مولود/مناسبة أخرى، ويصدّرها كموقع جاهز للنشر.


دعوة زفاف رقمية فاخرة · mobile-first · Vite + vanilla JS · GSAP + ScrollTrigger + Lenis · عربي/English (RTL/LTR)

Two themes ship ready: **`mediterranean`** (الساحل المتوسطي) and **`kuwaiti-heritage`** (التراث الكويتي).
Every client is **one JSON file** + optional artwork. Guests open `https://your-domain.com/<slug>?g=<token>`.

```bash
npm install
npm run dev          # http://localhost:5173/sara-ahmad?g=demo-women   |   /noura-fahad?g=demo-family
npm run build        # dist/ + one dist/<slug>/index.html per invitation (with its own WhatsApp preview tags)
```

Admin (guest links): `http://localhost:5173/admin.html` — **don't link it anywhere**; see *Security notes*.

---

## ✅ New client in < 15 minutes

1. **Copy** `public/data/sara-ahmad.json` → `public/data/<new-slug>.json` (slug = lowercase letters, digits, `-`).
2. **Edit**: `theme`, `couple`, `date` (ISO with offset, e.g. `2027-04-24T19:30:00+03:00`), `story`, `schedule` (icons: `toast cake bouquet car dinner shoes sparkler moon dallah bukhoor dates oud`), `venues` (`audience`: `women|men|all`), `dressCode`, `og`, `rsvp`.
   Any text can be a plain string or `{ "ar": "...", "en": "..." }`.
3. **Artwork** (optional): drop painted images into `public/themes/<theme>/` using the same names (below) and set `ext: 'webp'` in `src/themes.js`.
4. **Guests**: open `/admin.html`, paste the list → copy the JSON into `"guests"` → send the WhatsApp links.
5. **OG image** (WhatsApp preview): put a 1200×630 PNG/JPG at `public/og/<slug>.png` (or run `npm run og` to auto-compose one from the theme art; needs Playwright).
6. **Deploy**: `SITE_URL=https://your-domain.com npm run build` → push to Vercel (static, `vercel.json` included). Done.

### `invite.json` essentials
```jsonc
{
  "slug": "sara-ahmad", "theme": "mediterranean", "lang": ["ar","en"], "defaultLang": "ar",
  "couple": { "bride": "Sara", "groom": "Ahmad", "brideAr": "سارة", "groomAr": "أحمد" },
  "date": "2027-04-24T19:30:00+03:00",
  "venues": [{ "audience": "women", "name": {...}, "address": {...}, "mapsUrl": "...", "date": "..." }],
  "music": "/audio/track.mp3",
  "rsvp": { "endpoint": "<Apps Script URL>", "deadline": "2027-04-10", "maxPlusOnes": 2 },
  "guests": { "k7m2qx9a": { "name": "أم خالد", "seats": 2, "audience": "women" } }
}
```
* A guest with `audience: women` sees only women's/`all` venues (and vice-versa). No token → everything is shown.
* Seats in the RSVP are capped by the guest's `seats` (no token → `1 + maxPlusOnes`).

## 🎨 Artwork (Part A prompts → files)
The repo includes **procedurally generated placeholder paintings** (`npm run art`) so everything works out of the box. Generate the real ones with your Part A prompts and export with these names (WebP, 1290px wide):

| file | purpose | notes |
|---|---|---|
| `hero-sky` / `hero-scene` / `hero-fore` | 3-layer parallax hero **and** the card face inside the envelope | 9:16; scene+fore transparent PNG→WebP |
| `frame` | floral frame around the countdown | 3:4, transparent centre |
| `clouds` | drifting background for "Our story" | tiles horizontally |
| `venue` | dark celebration painting | lower half fades to `--dark` |

Envelope, ribbon, bow, wax seal and the 12 timeline icons are vector (CSS/SVG), coloured from theme variables in `src/style.css`.

## 🔊 Music & sound
Put a licensed track at `public/audio/track.mp3`. If it's missing, a soft generative harp-and-pad ambience is synthesised with WebAudio (so the demo always has sound). The paper-rustle SFX is synthesised too. Audio starts on the envelope tap (browser gesture rule); the floating button toggles it.

## 📊 RSVP backend (Google Sheets)
1. Create a Google Sheet → **Extensions → Apps Script** → paste `apps-script/Code.gs`.
2. **Deploy → New deployment → Web app** · *Execute as:* Me · *Who has access:* Anyone → copy the `/exec` URL.
3. Paste it in `rsvp.endpoint`. A sheet tab `RSVP` is created automatically (one row per guest token → guests can change their answer).
4. The browser posts with `mode: 'no-cors'` (Apps Script has no CORS headers), so success = "request sent"; check the sheet while testing. While `endpoint` is still `GOOGLE_APPS_SCRIPT_URL` the form runs in demo mode (logs to console only).

After a "yes", the guest gets an **entry pass** with a QR (`INV|<slug>|<token>|<seats>`) and *Save to Photos* (share sheet on phones, PNG download elsewhere).

## 🧠 Decisions worth knowing
* **Arabic names are revealed per name, not per letter.** Splitting Arabic into per-letter spans breaks cursive joining, so Arabic uses a right-to-left wipe + blur-to-sharp; English uses true letter-by-letter.
* **Per-slug OG tags** are baked in at build time (`scripts/build-pages.mjs`) because WhatsApp's crawler doesn't run JavaScript.
* **Heavy code is lazy**: the envelope (GSAP core + CSS) paints first; ScrollTrigger, Lenis, sections and QR load while the guest looks at the envelope. Fonts load non-blocking.
* `prefers-reduced-motion`: parallax, Lenis, letter reveals, drawing lines and particles are replaced by plain fades/instant states.
* Timezone: times are displayed in the wedding's own UTC offset (from `date`), so guests abroad see local-to-venue times.

## 🔐 Security notes
* The guest list lives in the public JSON → anyone with the URL could read **names/seat counts** of that invitation. Tokens are random and unguessable, but if the list is sensitive keep it out of `guests` and use token-less links with `maxPlusOnes`.
* `/admin.html` is client-side only (no secrets) but reveals nothing sensitive; still, protect it with Vercel *Password Protection* or delete it from `dist/` before publishing.
* The QR is **not signed** — treat it as a convenience for door staff cross-checking the sheet, not as tamper-proof ticketing.

## ✔️ QA checklist
- [ ] 390×844 and 412×915: no horizontal scroll (verified in Chromium emulation, both themes, AR + EN)
- [ ] Envelope: ribbon → flap → card → full-screen → hero, vibration + rustle + music start
- [ ] `?g=` greeting, venue filtering, seat cap, RSVP → QR → save, reload keeps the pass
- [ ] AR ⇄ EN switch keeps scroll position and RTL/LTR flips
- [ ] Real device: iOS Safari share-sheet "Save Image", Android Chrome download
- [ ] Lighthouse mobile (Perf ≥ 85, A11y ≥ 95) — run on the deployed URL after swapping in your final WebP art (not measured here)


---

## 🎬 Invitation Studio (`/studio.html`)

| التبويب | ماذا يفعل |
|---|---|
| 🏠 الأساسيات | نوع المناسبة (يغيّر النصوص الجاهزة)، الأسماء (مضيف واحد أو اثنان)، الموعد + فرق التوقيت، المدينة، عبارة الدعوة، اللغات والرابط |
| 🎨 المظهر | ٤ أجواء فنية، ٨ لوحات ألوان جاهزة + ١٦ لون قابل للتعديل، ٤ خطوط قابلة للاختيار، رفع لوحاتك الخاصة (تُضغط إلى WebP) |
| 📝 المحتوى | القصة، البرنامج (١٢ أيقونة مرسومة)، القاعات (نساء/رجال/الجميع + وقت مستقل)، الزي، الموسيقى |
| 🧩 الأقسام | تفعيل/إخفاء وترتيب الأقسام |
| 👥 الضيوف | رموز فريدة، إضافة جماعية، واتساب بنقرة، CSV، **معاينة كأي ضيف** (أرقام الجوال لا تُنشر) |
| 📊 الردود | ربط Google Sheets + كود Apps Script |
| ✅ الفحص | «مدقق جودة»: نصوص ناقصة، روابط، ضيوف بلا قاعة، تباين الألوان WCAG |
| 🪄 مختبر الصور | يبني أوامر Midjourney/Nano Banana **من ألوان مشروعك** |
| 📤 التصدير | ZIP موقع كامل (مع صفحة OG وصورة المعاينة)، JSON، بطاقات صور (ستوري/مربع/1200×630) |

* المعاينة هي **المحرّك الحقيقي** داخل iframe (جوال/تابلت/حاسوب، عربي/EN، كضيف معيّن، قفز بين الأقسام).
* المشاريع تُحفظ تلقائياً في المتصفح (تراجع/إعادة `Ctrl+Z`). صدّر JSON للنسخ الاحتياطي.
* تصدير ZIP يحتاج النسخة المبنية (`npm run build && npm run preview`) لأنها تولّد `engine-manifest.json`.
* حقول اختيارية جديدة في `invite.json`: `event`, `kicker`, `palette`, `fonts`, `assets`, `sections`.


## Art Director & Motion language (Studio)

- **المخرج الفني (`src/studio/director.js`)** — reviews the invitation like a senior designer: colour (contrast, hue spread, saturation, 60-30-10), typography (display fonts never used for paragraphs, pairings), content (placeholder text, story length, opening line, WhatsApp preview), motion budget and readiness. Scores 5 dimensions and offers one-click fixes (all undoable). Also ranks complete *directions* (theme + palette + font pairing + motion personality) for the event type, and a palette lab that builds a full 16-token palette from one colour (analogous / complementary / split / triad / mono, light or dark) with auto-corrected contrast.
- **الحركة (`src/motion.js`)** — five motion personalities (`grand`, `silk`, `crisp`, `festive`, `still`) defined as tokens: speed, travel distance, stagger, enter/exit/spring easing, parallax depth, name-reveal style, idle loops. The engine (`app.js`, `envelope.js`) reads these tokens everywhere, so each invitation has one coherent motion language. Optional per-invitation overrides in `invite.json`:
  ```json
  "motion": { "preset": "silk", "speed": 1.1, "dist": 1, "parallax": 0.8, "idle": true }
  ```
  Principles: ease-out entrances / ease-in exits, small travel, 40–140 ms stagger, focal content arrives in ≤ ~4 s, Arabic names reveal as one joined unit, `prefers-reduced-motion` → fades only.
- Fixed: custom palettes/fonts are now applied on `<body>` as well as `<html>` (theme blocks match `[data-theme]` on both and used to shadow overrides).

## Production system (Studio v3)

- **غرفة الإنتاج** — 8-stage pipeline (design → content → music → guests → review → export → publish → follow-up) with automatic status, next-step suggestion, launch kit (link + QR + ready message), project brief notes, and a full-screen **presentation mode** (phone / tablet / desktop) for showing the invitation to clients.
- **المصمم الإبداعي** (`src/studio/ideas.js`) — generator of coherent design concepts from 12 art "archetypes" × hue/saturation jitter × harmony schemes (with lockable theme/palette/fonts/motion/copy), designer tweaks (warmer, cooler, softer, richer, lighter, deeper), and a brainstorm of opening lines, surprise programme moments and hashtags.
- **الموسيقى** — personal music: upload your own track (stored in IndexedDB; trimmed start, volume, fade, loop; shipped in the export as `audio/<slug>.<ext>`), or the built-in **composer** (`src/lib/audio.js`): 5 moods, key, tempo, density, and a recurring motif spelled from the couple's names. Data: `musicCfg {source,start,volume,fade,loop}`, `synth {mood,key,tempo,density,seed}`. Use only music you own or are licensed to use.

## Lettering, video & marketing (Studio)
- **الحروف والأسماء** — name lab: 2 painterly themes (`watercolor`, `impasto`), curated Arabic/English display fonts, kashida stretching, offset/inline layouts, scale/spacing/tilt and an ink-write reveal (`d.nameStyle`).
- **فيديو الدعوة** — records a 9:16 / 4:5 / 1:1 video of the invitation in-browser (canvas + MediaRecorder, optional personal music). Output is WebM or MP4 depending on the browser.
- **التسويق** — editable price list / FAQ / process carousel slides in the invitation's own look (PNG + ZIP), hooks, captions, a 15 s reel script and a weekly content plan. Prices are editable examples.

## 🖼 مرشد الرسومات — Guided Artwork Workflow (`studio.html` ← تبويب «مرشد الرسومات»)

### طريقة العمل خطوة بخطوة
لا يوجد API رسمي لـ Midjourney، فالدورة هي: **انسخ البرومبت ← ولّد في Midjourney ← ارفع الصورة هنا**. تعمل كلها على iPad (Safari) باللمس فقط، بلا تثبيت.
1. **اختر المظهر** — ٥ مظاهر جاهزة (وردي الحديقة، ساحل المتوسط، لؤلؤ وذهب، وردة منتصف الليل، تراث الكويت) + اختياريًا الحرفان الأولان ونوع المكان والجمهور. زر «✨ جرّب بصور تجريبية» يملأ كل الخانات ببدائل لتجرّب المسار دون رفع شيء.
2. **صورة الأسلوب** — برومبت رئيسي واحد مع «نسخ» و«فتح Midjourney». ارفع أجمل صورة، ثم اسحبها في Midjourney إلى خانة **Style Reference**. إن أعطاك Midjourney رمز `sref` الصقه فيُضاف `--sref …` تلقائيًا لكل البرومبتات التالية.
3. **الخانات (١٥ خانة، واحدة بكل شاشة)**: الغلاف ← الظرف ← الغطاء ← الشريط ← الإطار ← الغيوم ← الأيقونات ١–٨ ← القاعة الليلية. لكل خانة: عنوان وموضعها، معاينة صغيرة تُضيء الخانة، برومبت جاهز، رفع (عدّة ملفات + سحب وإفلات)، أو تخطٍّ. الصور تُصغَّر إلى ١٢٩٠px كحدّ أقصى وتُحوَّل إلى WebP (٠٫٨٢) ويُزال لون الخلفية للظرف والغطاء والشريط والإطار والأيقونات مع «قبل/بعد» و«إعادة» و«استخدم الأصل». **رفع مجمّع**: ارفع كل الصور ثم المس صورة ثم المس خانتها (بلا تغيير أسماء).
4. **المعاينة والتحسين** — معاينة بملء الشاشة، ثلاثة أزرار كبيرة (أفتح/أغمق الألوان، قوة الحركة، حجم الأسماء)، و«فحص الجودة» بالعربية البسيطة: خانات ناقصة، صور صغيرة أو ثقيلة (>٤٠٠KB)، تذكير بالنصوص المطبوعة داخل الصور، الوزن الكلي.
5. **حفظ كثيم** — «💾 حفظ كثيم» يحفظ الصور والمظهر والبرومبتات. شاشة «الثيمات المحفوظة»: دعوة جديدة من ثيم، تطبيقه على الدعوة الحالية، تصدير/استيراد ثيم كملف zip واحد.

التقدّم يُحفظ تلقائيًا (الخطوة، الخانة، رمز sref، التخطّي) فتعود بعد التحديث أو إغلاق Safari إلى المكان نفسه.

### ملفات البيانات (`public/data/`)
- **`presets.json`** — المظاهر الخمسة: `id, name, mood, baseTheme, swatches, paletteNames, motifs, mood_en, scene, appPalette, iconMotifs[8]` + قوائم `options.venueTypes/audiences`. أضف مظهرًا جديدًا بنسخ كائن وتعديله فقط.
- **`prompt-templates.json`** — `common` (params, transparency, avoid, anchor) و`slots[]` (`id, assetKey, title, where, aspect, transparent, w, min, tip, template`). متغيرات القالب: `{palette} {motifs} {mood} {scene} {venueType} {audience} {iconMotif} {aspect} {transparency} {params} {anchor} {sref}`؛ المتغير المجهول يُحذف، ويُلحق `--no …` تلقائيًا.

### التخزين (٣ أسطر)
1. الصور تُحفظ في **IndexedDB** (قاعدة `invitation-art`) لا في localStorage، فلا يمتلئ التخزين؛ والمشروع يحمل فقط مراجع `idb:<خانة>`.
2. إن مُنع التخزين (تصفح خاص) يعمل المرشد من الذاكرة مع تنبيه واضح، فصدّر الثيم zip كنسخة احتياطية.
3. عند التصدير (ZIP/JSON/بطاقات) تتحول المراجع إلى صور حقيقية؛ والخانات غير المرفوعة تبقى بالرسم SVG المدمج، فصيغة الدعوة القديمة لم تتغير.

### قرارات مختصرة
- إزالة الخلفية بالذكاء الاصطناعي (`@imgly/background-removal`) تحمّل نموذجها من الإنترنت أول مرة (مهلة ٩٠ث) وإلا يُستخدم تلقائيًا مسار **حافة الصورة** غير المتصل؛ لذلك تطلب البرومبتات «خلفية بيضاء نقية».
- Safari لا يرمّز WebP: يُستخدم JPEG للصور المعتمة وPNG للشفافة هناك.
- «المعاينة الصغيرة» رسم تخطيطي يضيء موضع الخانة؛ المعاينة الحقيقية الكاملة في الخطوة ٤.
- zip الثيم عبر `fflate` (أخف من JSZip).

### قائمة الاختبار (نُفّذت آليًا بـ Playwright على 820×1180 و390×844 — ٤٢/٤٢ ناجحة)
رفع صورة الأسلوب ✓ · sref يُضاف للبرومبت ✓ · رفع الخانات ✓ · إزالة الخلفية (قبل/بعد/إعادة) ✓ · رفع مجمّع وإسناد ✓ · فحص الجودة ✓ · المعاينة تستخدم الصور المرفوعة ✓ · حفظ ثيم ✓ · تصدير zip ✓ · حذف ثم استيراد zip ✓ · دعوة جديدة من ثيم ✓ · تحديث الصفحة والاستئناف ✓ · لا تمرير أفقي ✓ · لا أخطاء في الـconsole ✓.

## 🎴 بطاقة الفيلم (تبويب «بطاقة الفيلم»)
مسار «الفيلم أولاً»: **١)** انسخ برومبت Gemini/Veo (يُبنى من مظهر المرشد وألوانك) وولّد فيلم فتح البطاقة. **٢)** ارفع الفيلم (أو صورة البطاقة): يُحلَّل داخل المتصفح فتُؤخذ ألوان الخلفية والورقة والحبر واللمسة من البكسلات الحقيقية، ويُفحص آخر الفيلم؛ إن وُجد تلاشٍ إلى الأسود يتوقف العرض عند آخر لقطة ظاهرة (قابلة للتعديل بزرّي ±) **دون إعادة ترميز أو قص**. **٣)** نموذج واحد بكل التفاصيل (ما يُترك فارغاً لا يظهر). **٤)** معاينة ثم تنزيل **ملف HTML واحد** (الفيديو base64) يعمل بلا إنترنت.
سلوك الصفحة: بطاقة مغلقة على لون الخلفية المأخوذ من التصميم + سطر دعوة ← لمسة تفتحها (تعتيم، شريطا سينما، اتساع البطاقة، الفيلم بسرعته الأصلية وصوته) ← الصفحة مقفلة التمرير حتى تُفتح ← عند النهاية تنسحب الأشرطة وتظهر التفاصيل بلون الورقة مع سهم ← زر «شاهد مرة أخرى». يحترم `prefers-reduced-motion`، وإن رفض المتصفح الصوت يعود صامتاً. صورة ثابتة بدل الفيلم: تنقلب البطاقة لتكشف الأسماء.
قيود: لا تُستخرج الزخرفة/الملمس من الملف تلقائياً (لم أنفّذه)؛ الفيديو الكبير (>١٥MB) يجعل الـHTML ثقيلاً؛ الخطوط من Google Fonts بخطوط احتياطية.

### الظرف المغلق كامل الشاشة (خانة `envelope-cover`)
خانة اختيارية (الثانية في المرشد): صورة 9:16 لظرف مغلق بختمه. إن رُفعت **تحلّ محل الظرف المرسوم** (الغطاء والشريط والأيقونة)؛ يلمسها الضيف فتتضخم نحو الختم وتذوب لتكشف الدعوة. الخانات `envelope/flap/ribbon` تبقى تعمل إن لم تُرفع. وصفتان جاهزتان (٣: قطن عاجي بختم أزرق، ٤: وردي مرصّع باللؤلؤ) في «وصفات جاهزة من الموقع». نصيحة: اجعل الختم في وسط الصورة، فحركة التضخم تتمركز عند ٤٨٪ من الارتفاع.
- **طريقة الفتح** (في الخطوة ٤ عند رفع الغلاف): «مصراعان ينفتحان» (الافتراضي: الصورة تنشقّ عند الختم وتنفرج عن البطاقة) أو «ذوبان نحو الختم». الحقل `motion.cover` = `doors|dissolve`. إن تعذّر تحميل الصورة يعود الظرف المرسوم تلقائياً.
- **قصّ الشبكة ٢×٢:** في الرفع المجمّع اختر صورة ثم «✂ قصّ كشبكة 2×2» فتصير ٤ صور منفصلة (لشبكات Midjourney/ChatGPT).
- وصفات ٥–٨ للظرف مستخلصة من صور مرجعية (أخضر مريمية، عاجي بدانتيل وشريط، كحلي بخط فضي، كريمي مثقّب): مكتوبة بالبنية نفسها لكن لم تُجرَّب في Midjourney.
- فيديو بمشهد تصويري (خلفية غير مسطّحة، مثل مقاطع Gemini بالشموع والورد) يُكتشف تلقائياً: تُستعمل نسخة ضبابية من اللقطة الأولى خلفيةً للصفحة وتُدوَّر زوايا الفيلم بدل محاولة مطابقة لون الحافة.
