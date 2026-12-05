import '../fonts.css';
import './studio.css';
import { FORMATS, GRADES, STOCKS, TYPESETS, CAMERAS, TRANSITIONS, TEXTFX, LETTERBOX } from '../engine/looks.js';
import { GENRES, GENRE_IDS } from '../engine/genres.js';
import { OCCASIONS, TONES, SCENE_KINDS, VERSES, defaultLines } from '../engine/script.js';
import { createRenderer, ensureFonts, palette, timeline } from '../engine/render.js';
import { compose, play, playFile, MOODS, KEYS } from '../engine/score.js';
import { newFilm, applyGenre, setOccasion, newScene, encodeFilm } from '../engine/film.js';
import { review, applyFix } from '../engine/director.js';
import { exportFilm, still } from '../engine/export.js';
import { clone, canvas, hash, mixHex } from '../engine/util.js';
import { saveTrack, loadTrack, dropTrack } from './store.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KEY = 'cinema-studio.v1';

/* ------------------------------------------------------------------ state */
let db = load();
const S = { tab: 'treat', sel: null, t: 0, playing: false, loop: true, muted: false, guides: false, q: 0.5, hist: [], fut: [], exp: { scale: 1, fps: 30, busy: false, p: 0, msg: '', res: null }, track: null, thumbs: {}, posters: {}, poster: null };
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.projects?.length) return d; } catch { /* first run */ } const f = newFilm(); return { cur: 0, projects: [{ id: Date.now(), film: f }] }; }
const F = () => db.projects[db.cur].film;
let saveT; function save() { clearTimeout(saveT); $('#saved').textContent = 'جارٍ الحفظ…'; saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); $('#saved').textContent = 'محفوظ ✓'; } catch { $('#saved').textContent = 'تعذّر الحفظ'; } }, 350); }

/** every edit goes through here: snapshot for undo, persist, re-render */
let snapT = null;
function commit(mutator, { panel = true, soft = false } = {}) {
  if (!soft || !snapT) { S.hist.push(JSON.stringify(F())); if (S.hist.length > 80) S.hist.shift(); S.fut = []; }
  if (soft) { clearTimeout(snapT); snapT = setTimeout(() => (snapT = null), 600); }
  mutator?.(F()); save(); filmChanged(); if (panel) renderPanel(); renderTimeline();
}
function undo() { if (!S.hist.length) return; S.fut.push(JSON.stringify(F())); db.projects[db.cur].film = JSON.parse(S.hist.pop()); save(); filmChanged(); renderAll(); }
function redo() { if (!S.fut.length) return; S.hist.push(JSON.stringify(F())); db.projects[db.cur].film = JSON.parse(S.fut.pop()); save(); filmChanged(); renderAll(); }

/* ------------------------------------------------------------------ viewer */
const cv = $('#cv'), R = createRenderer(cv, { scale: S.q });
let comp = null, audio = null, actx = null, clock = { at: 0, t0: 0 };
function filmChanged() {
  R.setFilm(F(), S.q); comp = null; fitScreen();
  if (S.t > R.total) S.t = 0;
  ensureFonts(F()).then(draw);
  draw(); queueThumbs();
  if (S.playing) { clearTimeout(filmChanged.rt); filmChanged.rt = setTimeout(() => { if (S.playing) { stopAudio(); startAudio(); } }, 250); }
}
function draw() { R.frame(S.t, { guides: S.guides }); updateClock(); }
function fitScreen() {
  const sc = $('#screen'), [w, h] = R.size, bw = sc.clientWidth - 24, bh = sc.clientHeight - 24, k = Math.min(bw / w, bh / h);
  cv.style.width = `${Math.floor(w * k)}px`; cv.style.height = `${Math.floor(h * k)}px`;
}
const mmss = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function updateClock() {
  $('#tc').textContent = `${mmss(S.t)} / ${mmss(R.total)}`; $('#scrub').value = Math.round((S.t / R.total) * 1000) || 0;
  const tlw = $('#clips').clientWidth; $('#phead').style.insetInlineStart = `${(S.t / R.total) * tlw}px`;
  const it = R.timeline.items.find((i) => S.t >= i.start && S.t < i.end); if (it) { $$('.clip').forEach((c) => c.classList.toggle('live', c.dataset.id === it.s.id)); $('#shotNote').textContent = `${SCENE_KINDS[it.s.kind].name} · ${CAMERAS[it.s.cam]?.name} · ${TEXTFX[it.s.fx]?.name}`; }
}
function ensureCtx() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
function startAudio() {
  const ctx = ensureCtx(), f = F(), when = ctx.currentTime + 0.06, src = f.score?.source || 'score';
  clock = { at: when, t0: S.t };
  if (S.muted || src === 'none') return;
  if (src === 'file') { if (S.track) audio = playFile(ctx, ctx.destination, S.track.buffer, S.t, when, R.total, f.score.vol ?? 0.9, f.score.offset || 0); return; }
  comp ||= compose(f); audio = play(ctx, ctx.destination, comp, S.t, when, f.score?.vol ?? 0.8);
}
function stopAudio() { audio?.stop(); audio = null; }
function tick() {
  if (!S.playing) return;
  S.t = clock.t0 + Math.max(0, actx.currentTime - clock.at);
  if (S.t >= R.total) { if (S.loop) { S.t = 0; stopAudio(); startAudio(); } else { S.t = R.total - 0.01; setPlaying(false); } }
  draw(); requestAnimationFrame(tick);
}
function setPlaying(on) {
  S.playing = on; $('#playBtn').textContent = on ? '❚❚' : '▶'; $('#playBtn').setAttribute('aria-label', on ? 'إيقاف' : 'تشغيل');
  if (on) { if (S.t >= R.total - 0.05) S.t = 0; startAudio(); requestAnimationFrame(tick); } else stopAudio();
}
function seek(t) { S.t = Math.max(0, Math.min(R.total - 0.01, t)); if (S.playing) { stopAudio(); startAudio(); } draw(); }

/* ------------------------------------------------------------------ thumbnails (timeline + treatment posters) */
const thumbC = canvas(2, 2), posterR = createRenderer(thumbC, {});
let thumbT; function queueThumbs() { clearTimeout(thumbT); thumbT = setTimeout(makeThumbs, 300); }
const tc = canvas(2, 2); const thumbR2 = createRenderer(tc, { scale: 0.12 });
async function makeThumbs() {
  const f = F(); await ensureFonts(f); thumbR2.setFilm(f, 0.12);
  for (const it of thumbR2.timeline.items) { thumbR2.frame(it.start + Math.min(it.s.dur * 0.7, it.s.dur - 0.3)); S.thumbs[it.s.id] = tc.toDataURL('image/jpeg', 0.7); }
  renderTimeline();
}
async function posterFor(gid) {
  const f = clone(F()); applyGenre(f, gid, { keepScenes: false }); f.format = '9:16'; f.look.letterbox = 'off';
  const key = gid + hash(JSON.stringify([f.a, f.b, f.lang, f.occasion])); if (S.posters[key]) return S.posters[key];
  await ensureFonts(f); posterR.setFilm(f, 0.2); const it = posterR.timeline.items.find((i) => i.s.kind === 'names') || posterR.timeline.items[0];
  posterR.frame(it.start + it.s.dur * 0.8); return (S.posters[key] = thumbC.toDataURL('image/jpeg', 0.8));
}

/* ------------------------------------------------------------------ UI building blocks */
const TABS = [['treat', '🎬', 'المعالجة'], ['script', '✍️', 'النص'], ['shot', '🎥', 'اللقطة'], ['look', '🎨', 'المظهر'], ['score', '🎼', 'الموسيقى'], ['director', '🎯', 'المخرج'], ['deliver', '📦', 'التسليم']];
const card = (title, body, hint = '') => `<section class="card"><h3>${title}</h3>${hint ? `<p class="hint">${hint}</p>` : ''}${body}</section>`;
const chips = (act, cur, items, extra = '') => `<div class="chips">${items.map(([k, n, note]) => `<button class="chip ${cur === k ? 'on' : ''}" data-act="${act}" data-v="${esc(k)}" ${extra} ${note ? `title="${esc(note)}"` : ''}>${esc(n)}</button>`).join('')}</div>`;
const field = (path, label, val, attrs = '') => `<label class="f"><span>${label}</span><input data-path="${path}" value="${esc(val)}" ${attrs}></label>`;
const range = (path, label, val, min, max, step, fmt = (v) => v) => `<label class="sl"><span>${label} <b>${fmt(val)}</b></span><input type="range" data-path="${path}" data-num="1" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const set = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v; };
const selScene = () => F().scenes.find((s) => s.id === S.sel) || F().scenes[0];

const PANELS = {
  treat() {
    const f = F(), G = GENRES[f.genre];
    const cards = GENRE_IDS.map((id) => `<button class="gcard ${f.genre === id ? 'on' : ''}" data-act="genre" data-v="${id}"><div class="gthumb" data-poster="${id}"><span class="ph">${GENRES[id].en}</span></div><b>${GENRES[id].name}</b><small>${GENRES[id].en}</small><p>${GENRES[id].logline}</p></button>`).join('');
    return card('اختر المعالجة السينمائية', `<div class="ggrid">${cards}</div>`, 'كل معالجة لغة فيلم كاملة: عالم مرسوم، ألوان، تدرّج لوني، خطوط، حركة كاميرا وموسيقى — متناسقة مسبقاً. اختر واحدة ثم عدّل ما تشاء.') +
      card(`ملاحظة المخرج · ${G.name}`, `<p class="note">${G.why}</p><div class="kv"><span>التدرّج</span><b>${GRADES[f.look.grade]?.name}</b><span>الخطوط</span><b>${TYPESETS[f.look.typeset]?.name}</b><span>الموسيقى</span><b>${MOODS[f.score.mood]?.name}</b><span>الإطار</span><b>${LETTERBOX[f.look.letterbox]}</b></div><div class="btns"><button class="btn" data-act="variant">🎲 تنويعة جديدة على نفس المعالجة</button></div>`);
  },
  script() {
    const f = F(), pair = OCCASIONS[f.occasion]?.pair;
    const verseOpts = [['quran', 'آية: مودة ورحمة'], ['gibran', 'جبران: المحبة'], ['knowledge', 'آية: رب زدني علماً'], ['gift', 'آية: زينة الحياة'], ['joy', 'تهنئة'], ['custom', 'نص خاص'], ['none', 'بدون']];
    let h = card('المناسبة والأسلوب', `${chips('occasion', f.occasion, Object.entries(OCCASIONS).map(([k, o]) => [k, o.name]))}<h4>نبرة الكتابة</h4>${chips('tone', f.tone, Object.entries(TONES))}<h4>اللغة</h4>${chips('lang', f.lang, [['ar', 'عربي'], ['en', 'English'], ['both', 'ثنائي اللغة']])}<h4>الأرقام</h4>${chips('digits', f.digits, [['arab', '١٤ هندية'], ['latn', '14 عربية']])}`, 'النبرة تعيد كتابة كل الجمل تلقائياً: الرسمي للأعراس الكبيرة، الدافئ للعائلة، والعصري للجيل الجديد.');
    h += card(pair ? 'العروسان' : 'صاحب/ة المناسبة', `<div class="g2">${field('a.ar', pair ? 'الاسم الأول (عربي)' : 'الاسم (عربي)', f.a.ar)}${field('a.en', 'English', f.a.en, 'dir="ltr"')}${pair ? field('b.ar', 'الاسم الثاني (عربي)', f.b.ar) + field('b.en', 'English', f.b.en, 'dir="ltr"') : ''}</div>${pair ? '' : chips('gender', f.gender, [['f', 'أنثى'], ['m', 'ذكر']])}${field('extra.ar', pair ? 'سطر تحت الأسماء (اختياري)' : 'سطر تحت الاسم (مثل: عامها الأول / دفعة ٢٠٢٦)', f.extra.ar)}${field('extra.en', 'English', f.extra.en, 'dir="ltr"')}<h4>رمز الربط</h4>${chips('amp', f.look.amp || '&', [['&', '&'], ['و', 'و']])}`);
    h += card('الداعي', `${field('hosts.ar', 'سطر الداعين (عربي)', f.hosts.ar, 'placeholder="يتشرّف آل … وآل …"')}${field('hosts.en', 'English', f.hosts.en, 'dir="ltr"')}`);
    h += card('الموعد والمكان', `<div class="g2">${field('date', 'التاريخ', f.date, 'type="date"')}${field('time', 'الساعة', f.time, 'type="time"')}</div><label class="sw"><input type="checkbox" data-path="hijri" ${f.hijri ? 'checked' : ''}><span>إظهار التاريخ الهجري</span></label><div class="g2">${field('venue.ar', 'المكان', f.venue.ar)}${field('venue.en', 'Venue', f.venue.en, 'dir="ltr"')}${field('venue.cityAr', 'المدينة', f.venue.cityAr)}${field('venue.cityEn', 'City', f.venue.cityEn, 'dir="ltr"')}</div>${field('venue.map', 'رابط الخريطة (لصفحة الضيف)', f.venue.map, 'dir="ltr" placeholder="https://maps.google.com/…"')}`);
    h += card('الاقتباس والختام', `<label class="f"><span>الاقتباس</span><select data-act-change="verse">${verseOpts.map(([k, n]) => `<option value="${k}" ${f.verse === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${f.verse === 'custom' ? field('verseText.ar', 'النص', f.verseText.ar) + field('verseText.src', 'المصدر', f.verseText.src) + field('verseText.en', 'English', f.verseText.en, 'dir="ltr"') : f.verse !== 'none' ? `<p class="quote">${esc(VERSES[f.verse]?.[0])}</p>` : ''}${field('closing.ar', 'جملة الختام (اتركها للاقتراح التلقائي)', f.closing.ar)}${field('closing.en', 'Closing (English)', f.closing.en, 'dir="ltr"')}<div class="g2">${field('rsvp.phone', 'رقم التأكيد (واتساب)', f.rsvp.phone, 'dir="ltr" placeholder="+965…"')}${field('rsvp.by', 'آخر موعد للتأكيد', f.rsvp.by)}</div>${field('note.ar', 'ملاحظة صغيرة (مثل: الدعوة خاصة بالنساء)', f.note.ar)}`);
    h += card('نص كل لقطة', F().scenes.map((s, i) => { const ls = defaultLines(f, s).filter((l) => l.text && !['rule', 'pin'].includes(l.role)); return `<details ${s.id === S.sel ? 'open' : ''}><summary>${i + 1}. ${SCENE_KINDS[s.kind].name}</summary>${ls.map((l) => `<label class="f"><span>${l.role} · ${l.lang}</span><input data-line="${s.id}" data-k="${l.lang}:${l.id}" value="${esc(s.text?.[`${l.lang}:${l.id}`] ?? '')}" placeholder="${esc(l.text)}" ${l.lang === 'en' ? 'dir="ltr"' : ''}></label>`).join('')}</details>`; }).join(''), 'اترك الحقل فارغاً لاستخدام الصياغة المقترحة (تظهر باهتة)، أو اكتب صياغتك.');
    return h;
  },
  shot() {
    const s = selScene(); if (!s) return card('لا توجد لقطات', '');
    const i = F().scenes.indexOf(s);
    return card(`اللقطة ${i + 1}: ${SCENE_KINDS[s.kind].name}`, `<p class="hint">${SCENE_KINDS[s.kind].note}</p>${range(`scenes.${i}.dur`, 'المدة', s.dur, 2.5, 12, 0.5, (v) => `${v} ث`)}<div class="btns"><button class="btn sm" data-act="shot-move" data-v="-1">→ قبلها</button><button class="btn sm" data-act="shot-move" data-v="1">بعدها ←</button><button class="btn sm" data-act="shot-dup">⧉ نسخ</button><button class="btn sm danger" data-act="shot-del">حذف</button></div>`) +
      card('حركة الكاميرا', chips('cam', s.cam, Object.entries(CAMERAS).map(([k, c]) => [k, c.name, c.note])) + `<p class="note">${CAMERAS[s.cam]?.note || ''}</p>`, 'الطبقات القريبة تتحرك أكثر من البعيدة — هذا ما يصنع العمق (Parallax).') +
      card(i ? 'الانتقال إلى هذه اللقطة' : 'الانتقال (اللقطة الأولى تبدأ من السواد)', chips('tr', s.tr, Object.entries(TRANSITIONS).map(([k, c]) => [k, c.name, c.note])) + `<p class="note">${TRANSITIONS[s.tr]?.note || ''}</p>`) +
      card('ظهور النص', chips('fx', s.fx, Object.entries(TEXTFX).map(([k, c]) => [k, c.name, c.note])) + `<p class="note">${TEXTFX[s.fx]?.note || ''}</p>`);
  },
  look() {
    const f = F(), P = palette(f), keys = [['sky1', 'السماء ١'], ['sky2', 'السماء ٢'], ['sky3', 'الأفق'], ['accent', 'لون العالم'], ['gold', 'ذهب الأسماء'], ['light', 'الضوء'], ['deep', 'العمق'], ['ink', 'النص'], ['ink2', 'النص الثانوي']];
    return card('لوحة الألوان', `<div class="pal">${keys.map(([k, n]) => `<label><input type="color" data-pal="${k}" value="${P[k] || P.accent}"><span>${n}</span></label>`).join('')}</div><div class="btns"><button class="btn sm" data-act="pal-shift" data-v="warm">☀️ أدفأ</button><button class="btn sm" data-act="pal-shift" data-v="cool">❄️ أبرد</button><button class="btn sm" data-act="pal-shift" data-v="night">🌙 ليلي</button><button class="btn sm" data-act="pal-reset">↺ ألوان المعالجة</button></div>`, 'الألوان تعيد رسم العالم نفسه — ليست فلتراً فوقه.') +
      card('التدرّج اللوني (Color grade)', chips('grade', f.look.grade, Object.entries(GRADES).map(([k, g]) => [k, g.name, g.note])) + `<p class="note">${GRADES[f.look.grade]?.note || ''}</p>${range('look.intensity', 'قوة التدرّج', f.look.intensity ?? 1, 0, 1.6, 0.05, (v) => `${Math.round(v * 100)}٪`)}`) +
      card('خام الفيلم', chips('stock', f.look.stock, Object.entries(STOCKS).map(([k, s]) => [k, s.name])) + `${range('look.leaks', 'تسرّب الضوء', f.look.leaks ?? 0, 0, 1, 0.05, (v) => `${Math.round(v * 100)}٪`)}${range('look.flare', 'وهج العدسة', f.look.flare ?? 0, 0, 1, 0.05, (v) => `${Math.round(v * 100)}٪`)}${range('look.vignette', 'التظليل الطرفي', f.look.vignette ?? 1, 0, 1.5, 0.05, (v) => `${Math.round(v * 100)}٪`)}`, 'الحبيبات والاهتزاز الخفيف والوميض هي ما يجعل الصورة "فيلماً" لا "شريحة".') +
      card('الإطار', chips('letterbox', f.look.letterbox, Object.entries(LETTERBOX))) +
      card('الخطوط', `<div class="tgrid">${Object.entries(TYPESETS).map(([k, t]) => `<button class="tcard ${f.look.typeset === k ? 'on' : ''}" data-act="typeset" data-v="${k}"><b style="font-family:'${t.namesAr[0]}';font-weight:${t.namesAr[1]}">${esc(f.a.ar || 'سارة')}</b><i style="font-family:'${t.namesEn[0]}';font-style:${t.namesEn[2] || 'normal'}">${esc(f.a.en || 'Sara')}</i><small>${t.name}</small></button>`).join('')}</div>`, 'قاعدة المصممين: خط واحد بشخصية للأسماء، وخط هادئ للنص — لا أكثر.');
  },
  score() {
    const f = F(), sc = f.score;
    return card('مصدر الصوت', chips('src', sc.source || 'score', [['score', '🎼 موسيقى مؤلفة'], ['file', '📁 ملفي'], ['none', '🔇 بدون']]) + (sc.source === 'file' ? `<label class="drop"><input type="file" accept="audio/*" data-act-change="track"><span>${S.track ? `✓ ${esc(S.track.name)} (${Math.round(S.track.buffer.duration)} ث)` : 'اختر ملف صوت (MP3 / M4A / WAV)'}</span></label>${S.track ? `${range('score.offset', 'ابدأ من الثانية', sc.offset || 0, 0, Math.max(0, Math.floor(S.track.buffer.duration - 5)), 0.5, (v) => `${v} ث`)}<button class="btn sm danger" data-act="track-del">إزالة الملف</button>` : ''}` : '') + range('score.vol', 'مستوى الصوت', sc.vol ?? 0.8, 0, 1, 0.05, (v) => `${Math.round(v * 100)}٪`)) +
      (sc.source === 'file' ? '' : card('الطابع الموسيقي', `<div class="mgrid">${Object.entries(MOODS).map(([k, m]) => `<button class="mcard ${sc.mood === k ? 'on' : ''}" data-act="mood" data-v="${k}"><b>${m.name}</b><small>${m.note}</small></button>`).join('')}</div>${range('score.bpm', 'السرعة', sc.bpm || 70, 50, 110, 1, (v) => `${v} BPM`)}<label class="f"><span>المقام / المفتاح</span><select data-path="score.key" data-num="1">${KEYS.map((k, i) => `<option value="${i}" ${+sc.key === i ? 'selected' : ''}>${k}</option>`).join('')}</select></label><div class="btns"><button class="btn" data-act="reseed">🎲 لحن آخر</button></div>`, 'الموسيقى تُؤلَّف على المونتاج نفسه: تصاعد صوتي يسبق ظهور الأسماء بثانيتين، ضربة منخفضة ولمعة لحظة الكشف، ولحن مستوحى من حروف الأسماء، ثم قفلة على اللقطة الأخيرة. غيّر مدة أي لقطة وستتبعها الموسيقى.'));
  },
  director() {
    const r = review(F(), R.fitReport()), sev = ['اقتراح', 'تحسين', 'مهم', 'ضروري'], deg = r.score * 3.6;
    return card('تقييم المخرج', `<div class="score"><div class="ring" style="--d:${deg}deg"><b>${r.score}</b><small>/100</small></div><div><b>${r.score >= 90 ? 'جاهز للعرض' : r.score >= 70 ? 'قريب جداً' : 'يحتاج عملاً'}</b><p class="hint">المدة ${Math.round(r.total)} ث · ${F().scenes.length} لقطات · ${r.genre?.name}</p></div></div>${r.items.some((x) => x.fix) ? '<div class="btns"><button class="btn gold" data-act="fix-all">✨ طبّق كل الإصلاحات</button></div>' : ''}`) +
      card('الملاحظات', r.items.length ? r.items.map((x, i) => `<div class="iss s${x.sev}"><div><em>${sev[x.sev]}</em><b>${esc(x.title)}</b>${x.why ? `<p>${esc(x.why)}</p>` : ''}</div>${x.fix ? `<button class="btn sm" data-act="fix" data-v="${i}">أصلح</button>` : ''}</div>`).join('') : '<p class="ok">لا ملاحظات — الفيلم متوازن. 🎬</p>', 'قواعد حقيقية من لغة السينما: زمن القراءة، الذروة، الإيقاع، تكرار الحركة، التباين، والإطار.');
  },
  deliver() {
    const e = S.exp, f = F(), link = guestLink();
    const res = e.res ? `<video controls playsinline src="${e.res.url}" class="vout"></video><div class="kv"><span>الملف</span><b>${e.res.ext.toUpperCase()} · ${e.res.W}×${e.res.H}</b><span>الترميز</span><b>${e.res.codec}</b><span>الحجم</span><b>${(e.res.blob.size / 1048576).toFixed(1)} MB</b><span>زمن التصدير</span><b>${e.res.renderSec.toFixed(1)} ث لفيلم ${Math.round(e.res.seconds)} ث</b></div><div class="btns"><button class="btn gold" data-act="dl-video">⬇ تنزيل الفيديو</button></div>` : '';
    return card('تصدير الفيلم', `${chips('exp-scale', String(e.scale), [['1', '1080p · أعلى جودة'], ['0.6667', '720p · أخف للواتساب']])}${chips('exp-fps', String(e.fps), [['24', '24 إطار · سينمائي'], ['30', '30 إطار · سوشال']])}<div class="btns"><button class="btn gold" data-act="export" ${e.busy ? 'disabled' : ''}>${e.busy ? 'جارٍ التصدير…' : `🎞 صدّر ${FORMATS[f.format].name} (${Math.round(R.total)} ث)`}</button>${e.busy ? '<button class="btn sm danger" data-act="export-cancel">إلغاء</button>' : ''}</div>${e.busy || e.msg ? `<div class="bar"><i style="width:${e.p * 100}%"></i></div><p class="hint" id="expMsg">${esc(e.msg)}</p>` : ''}${res}`, 'كل إطار يُرسم بدقة ثم يُرمَّز (لا تسجيل شاشة) — بلا تقطيع، مع الموسيقى، وغالباً أسرع من مدة الفيلم. MP4 حيث يدعم المتصفح.') +
      card('بوستر ثابت', `<div class="btns"><button class="btn" data-act="poster">🖼 ولّد بوستر الأسماء</button></div>${S.poster ? `<img class="pout" src="${S.poster}" alt="بوستر"><div class="btns"><button class="btn sm" data-act="dl-poster">⬇ PNG</button></div>` : ''}`, 'صورة الذروة بدقة كاملة — للواتساب أو الطباعة.') +
      card('رابط الدعوة للضيوف', `${field('_base', 'عنوان الاستضافة', S.base || defaultBase(), 'dir="ltr" data-local="base"')}<textarea class="code" readonly rows="3">${esc(link)}</textarea><div class="btns"><button class="btn sm" data-act="copy" data-v="${esc(link)}">نسخ الرابط</button><button class="btn sm" data-act="guest">👁 معاينة</button><button class="btn sm" data-act="qr">▦ رمز QR</button></div><div id="qrBox"></div><h4>روابط شخصية لكل ضيف</h4><textarea id="guestNames" rows="4" placeholder="اسم في كل سطر">${esc(S.guestNames || '')}</textarea><div class="btns"><button class="btn sm" data-act="guest-links">ولّد الروابط</button></div><div id="guestOut"></div>`, 'الرابط يحمل الفيلم كاملاً بداخله (مضغوطاً) — لا يحتاج خادماً. الضيف يشاهد الفيلم بموسيقاه ثم تظهر له التفاصيل: الخريطة، التقويم، وتأكيد الحضور بالواتساب. ارفع مجلد الموقع على Netlify أو GitHub Pages وضع عنوانه هنا.') +
      card('المشروع', `<div class="btns"><button class="btn sm" data-act="json-out">⬇ حفظ المشروع (JSON)</button><label class="btn sm">⬆ فتح مشروع<input type="file" accept=".json" hidden data-act-change="json-in"></label></div>`);
  },
};

/* ------------------------------------------------------------------ rendering UI */
function renderRail() { $('#rail').innerHTML = TABS.map(([k, i, n]) => `<button class="${S.tab === k ? 'on' : ''}" data-tab="${k}"><span>${i}</span><small>${n}</small>${k === 'director' ? `<em id="dirBadge"></em>` : ''}</button>`).join(''); badge(); }
function badge() { const b = $('#dirBadge'); if (b) { const r = review(F(), R.fitReport()); b.textContent = r.score; b.className = r.score >= 90 ? 'g' : r.score >= 70 ? 'y' : 'r'; } }
function renderPanel() {
  const p = $('#panel'), y = p.scrollTop; p.innerHTML = PANELS[S.tab](); p.scrollTop = y; badge();
  if (S.tab === 'treat') $$('[data-poster]').forEach(async (el) => { const url = await posterFor(el.dataset.poster); el.style.backgroundImage = `url(${url})`; el.querySelector('.ph')?.remove(); });
}
function renderFormats() { $('#fmtSeg').innerHTML = Object.entries(FORMATS).map(([k, f]) => `<button class="${F().format === k ? 'on' : ''}" data-act="format" data-v="${k}" title="${f.name}">${k}</button>`).join(''); }
function renderProjects() { $('#projSel').innerHTML = db.projects.map((p, i) => `<option value="${i}" ${i === db.cur ? 'selected' : ''}>${esc(p.film.title || `مشروع ${i + 1}`)}</option>`).join(''); }
function renderTimeline() {
  const f = F(), tl = timeline(f), W = $('#clips').clientWidth || 800;
  $('#clips').innerHTML = f.scenes.map((s, i) => `<div class="clip ${s.id === S.sel ? 'sel' : ''}" draggable="true" data-id="${s.id}" style="width:${(s.dur / tl.total) * 100}%"><div class="th" style="${S.thumbs[s.id] ? `background-image:url(${S.thumbs[s.id]})` : ''}"></div><span class="cn">${i + 1}. ${SCENE_KINDS[s.kind].name}</span><span class="cd">${s.dur}ث</span>${i ? `<i class="trm" title="${TRANSITIONS[s.tr]?.name}">${{ dissolve: '◐', dip: '●', flash: '✦', wipe: '▶', cut: '|' }[s.tr]}</i>` : ''}<b class="hd" data-resize="${s.id}" title="اسحب لتغيير المدة"></b></div>`).join('');
  $('#ruler').innerHTML = Array.from({ length: Math.ceil(tl.total) + 1 }, (_, s) => (s % 5 === 0 ? `<span style="inset-inline-start:${(s / tl.total) * 100}%">${s}ث</span>` : '')).join('');
  const names = tl.items.find((i) => i.s.kind === 'names'); $('#lane').innerHTML = names ? `<span class="cue" style="inset-inline-start:${((names.start + 0.55 - 2.2) / tl.total) * 100}%;width:${(2.2 / tl.total) * 100}%">تصاعد ← ذروة</span>` : '';
  $('#tlInfo').textContent = `${f.scenes.length} لقطات · ${tl.total.toFixed(1)} ث`; updateClock(); void W;
}
function renderAll() { renderRail(); renderFormats(); renderProjects(); renderPanel(); renderTimeline(); }

/* ------------------------------------------------------------------ guest link */
const defaultBase = () => new URL('film.html', location.href).href.split('#')[0];
function guestLink(guest) { const f = guest ? { ...F(), guest } : F(); return `${(S.base || defaultBase()).replace(/#.*$/, '')}#${encodeFilm(f)}`; }

/* ------------------------------------------------------------------ actions */
function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = `toast show ${bad ? 'bad' : ''}`; clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = 'toast'), 2600); }
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function shiftPalette(f, mode) { const P = palette(f), t = { warm: ['#ff9a3c', 0.14], cool: ['#3c7cff', 0.14], night: ['#0a0d24', 0.35] }[mode]; const np = {}; for (const [k, v] of Object.entries(P)) np[k] = ['ink', 'ink2'].includes(k) && mode === 'night' ? v : mixHex(v, t[0], t[1]); f.look.palette = np; }
let abort = null;
const ACT = {
  play: () => setPlaying(!S.playing), loop: () => { S.loop = !S.loop; $('#loopBtn').classList.toggle('on', S.loop); },
  mute: () => { S.muted = !S.muted; $('#muteBtn').textContent = S.muted ? '🔇' : '🔊'; if (S.playing) { stopAudio(); startAudio(); } },
  guides: () => { S.guides = !S.guides; $('#guidesBtn').classList.toggle('on', S.guides); draw(); },
  full: () => $('#screen').requestFullscreen?.(),
  undo, redo,
  format: (v) => { commit((f) => { f.format = v; if (v === '16:9' && GENRES[f.genre].look.letterbox === 'cinema') f.look.letterbox = 'cinema'; else if (v !== '16:9' && f.look.letterbox === 'cinema') f.look.letterbox = 'thin'; }); renderFormats(); },
  genre: (v) => { commit((f) => applyGenre(f, v)); toast(`المعالجة: ${GENRES[v].name}`); },
  variant: () => commit((f) => { f.seed = (f.seed || 1) + 1; f.score.seed = (f.score.seed || 1) + 1; const cams = Object.keys(CAMERAS).filter((c) => c !== 'still'); f.scenes.forEach((s, i) => { if (s.kind !== 'names' && i < f.scenes.length - 1) s.cam = cams[(hash(f.seed + s.id) % cams.length)]; }); shiftPalette(f, ['warm', 'cool'][f.seed % 2]); }),
  occasion: (v) => commit((f) => setOccasion(f, v)), tone: (v) => commit((f) => { f.tone = v; }), lang: (v) => commit((f) => { f.lang = v; }), digits: (v) => commit((f) => { f.digits = v; }), gender: (v) => commit((f) => { f.gender = v; }), amp: (v) => commit((f) => { f.look.amp = v; }),
  cam: (v) => commit(() => { selScene().cam = v; }), tr: (v) => commit(() => { selScene().tr = v; }), fx: (v) => commit(() => { selScene().fx = v; S.t = timeline(F()).items.find((i) => i.s.id === S.sel)?.start ?? S.t; }),
  'shot-move': (v) => commit((f) => { const i = f.scenes.indexOf(selScene()), j = i + +v; if (j < 0 || j >= f.scenes.length) return; [f.scenes[i], f.scenes[j]] = [f.scenes[j], f.scenes[i]]; }),
  'shot-dup': () => commit((f) => { const s = selScene(), c = { ...clone(s), id: newScene(s.kind).id }; f.scenes.splice(f.scenes.indexOf(s) + 1, 0, c); S.sel = c.id; }),
  'shot-del': () => { if (F().scenes.length < 2) return toast('يجب أن تبقى لقطة واحدة على الأقل', true); commit((f) => { const i = f.scenes.indexOf(selScene()); f.scenes.splice(i, 1); S.sel = f.scenes[Math.max(0, i - 1)].id; }); },
  'add-scene': () => commit((f) => { const s = newScene($('#addKind').value); const i = f.scenes.indexOf(selScene()); f.scenes.splice(i + 1, 0, s); S.sel = s.id; }),
  grade: (v) => commit((f) => { f.look.grade = v; }), stock: (v) => commit((f) => { f.look.stock = v; }), letterbox: (v) => commit((f) => { f.look.letterbox = v; }), typeset: (v) => commit((f) => { f.look.typeset = v; }),
  'pal-reset': () => commit((f) => { f.look.palette = {}; }), 'pal-shift': (v) => commit((f) => shiftPalette(f, v)),
  src: (v) => commit((f) => { f.score.source = v; }), mood: (v) => commit((f) => { f.score.mood = v; }), reseed: () => commit((f) => { f.score.seed = (f.score.seed || 1) + 1; }),
  'track-del': async () => { await dropTrack(db.projects[db.cur].id); S.track = null; commit((f) => { f.score.source = 'score'; }); },
  fix: (v) => { const r = review(F(), R.fitReport()); commit((f) => applyFix(f, r.items[+v].fix)); toast('تم الإصلاح ✓'); },
  'fix-all': () => { commit((f) => { for (let k = 0; k < 4; k++) { const r = review(f, R.fitReport()); r.items.filter((x) => x.fix).forEach((x) => applyFix(f, x.fix)); } }); toast('طُبّقت الإصلاحات ✓'); },
  'goto-export': () => { S.tab = 'deliver'; renderRail(); renderPanel(); },
  'exp-scale': (v) => { S.exp.scale = +v; renderPanel(); }, 'exp-fps': (v) => { S.exp.fps = +v; renderPanel(); },
  export: async () => {
    const e = S.exp; e.busy = true; e.p = 0; e.msg = 'تحضير…'; e.res = null; renderPanel(); setPlaying(false); abort = new AbortController();
    try {
      const out = await exportFilm(F(), { scale: e.scale, fps: e.fps, fileBuffer: F().score.source === 'file' ? S.track?.buffer : null, signal: abort.signal, onProgress: (p, msg) => { e.p = p; e.msg = msg; const b = $('.bar i'); if (b) b.style.width = `${p * 100}%`; const m = $('#expMsg'); if (m) m.textContent = msg; } });
      e.res = { ...out, url: URL.createObjectURL(out.blob) }; e.msg = ''; toast('الفيلم جاهز 🎬');
    } catch (err) { e.msg = err.message; toast(err.message, true); }
    e.busy = false; renderPanel();
  },
  'export-cancel': () => abort?.abort(),
  'dl-video': () => download(`${slug()}.${S.exp.res.ext}`, S.exp.res.blob),
  poster: async () => { const f = F(), tl = timeline(f), it = tl.items.find((i) => i.s.kind === 'names') || tl.items[0]; const b = await still(f, it.start + it.s.dur * 0.85); S.posterBlob = b; S.poster = URL.createObjectURL(b); renderPanel(); },
  'dl-poster': () => download(`${slug()}-poster.png`, S.posterBlob),
  copy: async (v) => { try { await navigator.clipboard.writeText(v); toast('نُسخ ✓'); } catch { toast('انسخ يدوياً من الحقل', true); } },
  qr: async () => { const QR = await import('qrcode'); try { const url = await QR.toDataURL(guestLink(), { errorCorrectionLevel: 'L', margin: 1, width: 520, color: { dark: '#111111', light: '#ffffff' } }); $('#qrBox').innerHTML = `<img class="qr" src="${url}" alt="QR">`; } catch { $('#qrBox').innerHTML = '<p class="hint">الرابط أطول من سعة رمز QR — اختصر النصوص أو استخدم خدمة اختصار روابط.</p>'; } },
  'guest-links': () => { S.guestNames = $('#guestNames').value; const names = S.guestNames.split('\n').map((x) => x.trim()).filter(Boolean); $('#guestOut').innerHTML = names.length ? `<textarea class="code" readonly rows="6">${esc(names.map((n) => `${n}\t${guestLink(n)}`).join('\n'))}</textarea><div class="btns"><button class="btn sm" data-act="dl-guests">⬇ CSV</button></div>` : ''; },
  'dl-guests': () => { const names = (S.guestNames || '').split('\n').map((x) => x.trim()).filter(Boolean); download(`${slug()}-guests.csv`, new Blob(['﻿الاسم,الرابط\n' + names.map((n) => `"${n}","${guestLink(n)}"`).join('\n')], { type: 'text/csv' })); },
  guest: () => { const m = $('#modal'); m.hidden = false; m.innerHTML = `<div class="mbox"><button class="ib mclose" data-act="close">✕</button><iframe src="${esc(guestLink(S.previewGuest || 'نورة'))}" title="صفحة الضيف" allow="autoplay; fullscreen"></iframe></div>`; },
  close: () => { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; },
  'json-out': () => download(`${slug()}.json`, new Blob([JSON.stringify(F(), null, 1)], { type: 'application/json' })),
  'proj-new': () => { db.projects.push({ id: Date.now(), film: newFilm({ title: `مشروع ${db.projects.length + 1}` }) }); db.cur = db.projects.length - 1; S.hist = []; save(); filmChanged(); S.sel = F().scenes[0].id; renderAll(); },
  'proj-dup': () => { db.projects.push({ id: Date.now(), film: { ...clone(F()), title: `${F().title} (نسخة)` } }); db.cur = db.projects.length - 1; save(); renderAll(); },
  'proj-del': () => { if (db.projects.length < 2) return toast('لا يمكن حذف المشروع الوحيد', true); if (!confirm('حذف هذا المشروع؟')) return; db.projects.splice(db.cur, 1); db.cur = 0; S.hist = []; save(); filmChanged(); S.sel = F().scenes[0].id; loadProjectTrack(); renderAll(); },
};
const slug = () => (F().a.en || 'invite').toLowerCase().replace(/[^a-z0-9]+/g, '-') + (F().b?.en ? '-' + F().b.en.toLowerCase().replace(/[^a-z0-9]+/g, '-') : '');

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]'); if (tab) { S.tab = tab.dataset.tab; renderRail(); renderPanel(); $('#panel').scrollTop = 0; return; }
  const b = e.target.closest('[data-act]'); if (b && !b.matches('input,select,label')) { ACT[b.dataset.act]?.(b.dataset.v); return; }
  const clip = e.target.closest('.clip'); if (clip && !e.target.closest('[data-resize]')) { S.sel = clip.dataset.id; const it = timeline(F()).items.find((i) => i.s.id === S.sel); seek(it.start + Math.min(1.8, it.s.dur / 2)); if (S.tab !== 'script') S.tab = 'shot'; renderRail(); renderPanel(); renderTimeline(); }
  if (e.target === $('#modal')) ACT.close();
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'scrub') return seek((t.value / 1000) * R.total);
  if (t.dataset.local === 'base') { S.base = t.value; return; }
  if (t.dataset.path) { const v = t.type === 'checkbox' ? t.checked : t.dataset.num ? Number(t.value) : t.value; commit((f) => set(f, t.dataset.path, v), { panel: t.type === 'checkbox' || t.tagName === 'SELECT', soft: true }); if (t.type === 'range') { const sp = t.closest('.sl')?.querySelector('b'); if (sp) sp.textContent = fmtFor(t.dataset.path, v); } if (t.dataset.path === 'a.ar' || t.dataset.path === 'b.ar') { db.projects[db.cur].film.title = `دعوة ${F().a.ar}${F().b?.ar && OCCASIONS[F().occasion].pair ? ' و' + F().b.ar : ''}`; renderProjects(); } return; }
  if (t.dataset.pal) return commit((f) => { f.look.palette = { ...f.look.palette, [t.dataset.pal]: t.value }; }, { panel: false, soft: true });
  if (t.dataset.line) return commit((f) => { const s = f.scenes.find((x) => x.id === t.dataset.line); if (t.value) s.text[t.dataset.k] = t.value; else delete s.text[t.dataset.k]; }, { panel: false, soft: true });
});
const fmtFor = (p, v) => (p.endsWith('dur') || p.endsWith('offset') ? `${v} ث` : p.endsWith('bpm') ? `${v} BPM` : `${Math.round(v * 100)}٪`);
document.addEventListener('change', async (e) => {
  const t = e.target, a = t.dataset.actChange;
  if (t.id === 'projSel') { db.cur = +t.value; S.hist = []; S.fut = []; save(); S.sel = F().scenes[0].id; filmChanged(); await loadProjectTrack(); renderAll(); return; }
  if (t.id === 'qSel') { S.q = +t.value; filmChanged(); return; }
  if (a === 'verse') return commit((f) => { const had = f.verse !== 'none'; f.verse = t.value; if (t.value === 'none') f.scenes = f.scenes.filter((s) => s.kind !== 'verse'); else if (!had || !f.scenes.some((s) => s.kind === 'verse')) { const i = Math.max(1, f.scenes.findIndex((s) => s.kind === 'names')); f.scenes.splice(i, 0, { ...newScene('verse'), cam: 'still', tr: 'dip', fx: 'glow' }); } });
  if (a === 'track') { const file = t.files[0]; if (!file) return; try { const buf = await ensureCtx().decodeAudioData(await file.arrayBuffer()); S.track = { name: file.name, buffer: buf }; await saveTrack(db.projects[db.cur].id, file); commit((f) => { f.score.source = 'file'; }); toast('أُضيف الملف ✓'); } catch { toast('تعذّرت قراءة الملف الصوتي', true); } return; }
  if (a === 'json-in') { try { const f = JSON.parse(await t.files[0].text()); if (!f.scenes) throw 0; db.projects.push({ id: Date.now(), film: f }); db.cur = db.projects.length - 1; save(); S.sel = f.scenes[0].id; filmChanged(); renderAll(); toast('فُتح المشروع ✓'); } catch { toast('ملف غير صالح', true); } }
});
async function loadProjectTrack() { S.track = null; try { const file = await loadTrack(db.projects[db.cur].id); if (file) S.track = { name: file.name, buffer: await new (window.AudioContext || window.webkitAudioContext)().decodeAudioData(await file.arrayBuffer()) }; } catch { /* none */ } }

/* timeline: drag to reorder, drag the edge to trim */
let dragId = null;
$('#clips').addEventListener('dragstart', (e) => { dragId = e.target.closest('.clip')?.dataset.id; e.dataTransfer.effectAllowed = 'move'; });
$('#clips').addEventListener('dragover', (e) => { e.preventDefault(); $$('.clip').forEach((c) => c.classList.toggle('over', c === e.target.closest('.clip'))); });
$('#clips').addEventListener('drop', (e) => { e.preventDefault(); const to = e.target.closest('.clip')?.dataset.id; if (!dragId || !to || to === dragId) return; commit((f) => { const a = f.scenes.findIndex((s) => s.id === dragId), s = f.scenes.splice(a, 1)[0], b = f.scenes.findIndex((x) => x.id === to); f.scenes.splice(b + (a <= b ? 1 : 0), 0, s); }); });
$('#clips').addEventListener('pointerdown', (e) => {
  const h = e.target.closest('[data-resize]'); if (!h) return; e.preventDefault(); const id = h.dataset.resize, s0 = F().scenes.find((s) => s.id === id).dur, x0 = e.clientX, pxPerSec = $('#clips').clientWidth / R.total;
  let first = true; const mv = (ev) => { const d = Math.round(((x0 - ev.clientX) / pxPerSec) * 2) / 2, v = Math.max(2.5, Math.min(12, s0 + d)); commit((f) => { f.scenes.find((s) => s.id === id).dur = v; }, { panel: S.tab === 'shot', soft: !first }); first = false; };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); queueThumbs(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
$('#ruler').addEventListener('pointerdown', (e) => { const r = $('#clips').getBoundingClientRect(), x = r.right - e.clientX; seek((x / r.width) * R.total); });
addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea,select')) return;
  if (e.code === 'Space') { e.preventDefault(); ACT.play(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if (e.key === 'ArrowLeft') seek(S.t + 1); else if (e.key === 'ArrowRight') seek(S.t - 1);
  else if (e.key === 'Escape') ACT.close();
});
addEventListener('resize', () => { fitScreen(); renderTimeline(); });

/* ------------------------------------------------------------------ boot */
$('#addKind').innerHTML = Object.entries(SCENE_KINDS).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('');
$('#loopBtn').classList.add('on');
S.sel = F().scenes[0]?.id; S.t = 3;
R.setFilm(F(), S.q); renderAll(); filmChanged(); loadProjectTrack();
ensureFonts(F()).then(() => { draw(); queueThumbs(); renderPanel(); });
window.__studio = { S, F, R, ACT };
