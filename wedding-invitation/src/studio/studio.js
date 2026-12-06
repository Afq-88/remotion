import './studio.css';
import { BASE } from '../themes.js';
import { ICONS } from '../lib/icons.js';
import { EVENTS, eventTitle } from '../i18n.js';
import { ART_THEMES, EVENT_LIST, SINGLE_HOST, SLOTS, PALETTES, PAL_GROUPS, FONTS, ICON_NAMES, SECTIONS, OFFSETS, THEME_DEFAULTS, starter, normalize, uid } from './presets.js';
import gsap from 'gsap';
import QRCode from 'qrcode';
import { createAudio, audioFor, MOODS, KEYS } from '../lib/audio.js';
import { putMusic, getMusic, delMusic } from './blobstore.js';
import { kashida } from '../lib/text.js';
import { renderVideo, canRecord, RATIOS } from './video.js';
import { DEFAULT_BIZ, SLIDES, renderSlide, copyKit } from './marketing.js';
import { gallery, applyConcept, tweak, TWEAKS, ideaPack } from './ideas.js';
import { runChecks } from './checks.js';
import { review, rankDirections, applyDirection, directionPreview, buildPalette, SCHEMES, PAIRINGS, KICKERS } from './director.js';
import { MOTION, MOTION_IDS, motionOf, sec, heroBudget } from '../motion.js';
import { promptPack, CONCEPTS } from './promptlab.js';
import { exportSite, publishable, renderCard, download, slugOk } from './exporter.js';
import * as Art from './art/wizard.js';
import * as Film from './filmcard.js';
import { resolveRefs, copyArt, materialize, listArt, urlFor } from './art/artstore.js';

/* ------------------------------------------------------------------ helpers */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const set = (o, p, v) => { const ks = p.split('.'); let c = o; ks.forEach((k, i) => { if (i === ks.length - 1) c[k] = v; else { if (c[k] == null) c[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; c = c[k]; } }); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const mem = {};
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { mem[k] = v; return false; } } };
let toastT; const toast = (m, kind = '') => { const t = $('#toast'); t.textContent = m; t.className = `toast show ${kind}`; clearTimeout(toastT); toastT = setTimeout(() => (t.className = 'toast'), 2600); };
const copy = async (text, ok = 'تم النسخ ✓') => { try { await navigator.clipboard.writeText(text); toast(ok); return true; } catch { toast('تعذّر النسخ تلقائياً — انسخ من المربع يدوياً', 'err'); return false; } };
function modal(title, html, wire) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box" role="dialog" aria-label="${esc(title)}"><header><b>${esc(title)}</b><button class="ic" data-x>✕</button></header><div class="body">${html}</div></div>`;
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-x]')) m.remove(); });
  document.body.append(m); wire?.(m); return m;
}

/* ------------------------------------------------------------------ state */
const DB_KEY = 'invitation-studio.v1';
let db = { current: null, projects: [] };
const S = { vid: { seconds: 12, ratio: 'story', music: true, cta: '', busy: false, p: 0, res: null }, slides: null, gen: { seed: 7, lock: {} }, idea: 3, gal: [], mus: null, aud: null, tone: '', pl: { color: '#b49bd3', scheme: 'analogous', mood: 'light' }, rev: [], tab: 'hub', plang: 'ar', ptoken: '', device: 'phone', ready: false, hist: [], hi: -1, lastSnap: '', jsonOpen: false };
const cur = () => db.projects.find((p) => p.id === db.current);
const D = () => cur().data;
const DEVICES = { phone: [390, 844, 'جوال'], small: [360, 740, 'جوال صغير'], tablet: [768, 1024, 'تابلت'], desk: [1100, 700, 'حاسوب'] };
const engineUrl = () => (document.querySelector('meta[name=engine-url]')?.content || 'index.html') + '#studio';

const saveDb = debounce(() => { const ok = store.set(DB_KEY, JSON.stringify(db)); $('#saved').textContent = ok ? 'محفوظ ✓' : 'غير محفوظ (التخزين ممتلئ)'; $('#saved').classList.toggle('bad', !ok); }, 400);
const newProject = (data, name) => ({ id: uid() + uid(), name: name || data.couple.brideAr || data.slug, updated: Date.now(), data: normalize(data), priv: { phones: {}, base: 'https://your-domain.com', msg: 'حياكم الله {name} 🤍\nيشرفنا حضوركم، افتحوا دعوتكم الخاصة من هنا:\n{link}' } });

async function boot() {
  try { const raw = store.get(DB_KEY); if (raw) db = JSON.parse(raw); } catch { /* start fresh */ }
  if (!db.projects?.length) {
    db = { current: null, projects: [] };
    for (const [slug, name] of [['sara-ahmad', 'قالب: سارة وأحمد (ساحلي)'], ['noura-fahad', 'قالب: نورة وفهد (تراثي)']]) {
      try { const d = await (await fetch(`${BASE}data/${slug}.json`)).json(); db.projects.push(newProject(d, name)); } catch { /* sample missing */ }
    }
    if (!db.projects.length) db.projects.push(newProject(starter(), 'مشروعي الأول'));
    db.current = db.projects[0].id;
  }
  if (!cur()) db.current = db.projects[0].id;
  S.plang = D().defaultLang || 'ar';
  Art.init(artCtx); Film.init(artCtx); await preloadArt(cur().id);
  renderTop(); renderRail(); renderPanel(); renderTools(); loadPreview(); snap(true);
}

/* ------------------------------------------------------------------ top bar & projects */
function renderTop() {
  $('#projSel').innerHTML = db.projects.map((p) => `<option value="${p.id}" ${p.id === db.current ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  $('#projName').value = cur().name;
}
$('#projSel').addEventListener('change', async (e) => { db.current = e.target.value; S.plang = D().defaultLang || 'ar'; S.ptoken = ''; S.hist = []; S.hi = -1; Art.reset(); Film.reset(); await preloadArt(db.current); fullRefresh(); snap(true); saveDb(); });
$('#projName').addEventListener('input', (e) => { cur().name = e.target.value; $('#projSel').selectedOptions[0].textContent = e.target.value; saveDb(); });
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-top]')?.dataset.top; if (!t) return;
  if (t === 'new') newModal();
  if (t === 'dup') { const p = newProject(clone(D()), cur().name + ' (نسخة)'); p.data.slug += '-' + uid().slice(0, 3); p.priv = clone(cur().priv); const from = cur().id; db.projects.push(p); db.current = p.id; Art.reset(); Film.reset(); copyArt(from, p.id).then(() => preloadArt(p.id)).then(() => { fullRefresh(); saveDb(); toast('تم نسخ المشروع'); }); }
  if (t === 'del') { if (db.projects.length < 2) return toast('لا يمكن حذف آخر مشروع', 'err'); modal('حذف المشروع', `<p>سيُحذف «${esc(cur().name)}» نهائياً من هذا المتصفح. تأكد أنك صدّرت نسخة JSON إن احتجتها.</p><button class="btn danger" data-do>حذف نهائي</button>`, (m) => $('[data-do]', m).addEventListener('click', () => { db.projects = db.projects.filter((p) => p.id !== db.current); db.current = db.projects[0].id; m.remove(); fullRefresh(); saveDb(); })); }
  if (t === 'undo') undo(); if (t === 'redo') redo();
});
function fullRefresh() { renderTop(); renderRail(); renderPanel(); renderTools(); push({ reset: true, envelope: true }); }
function newModal() {
  const types = EVENT_LIST.map((e, i) => `<label class="chip"><input type="radio" name="nt" value="${e.id}" ${i === 0 ? 'checked' : ''}><span>${e.label}</span></label>`).join('');
  const arts = ART_THEMES.map((a, i) => `<label class="artpick"><input type="radio" name="na" value="${a.id}" ${i === 0 ? 'checked' : ''}><span><img src="${BASE}themes/${a.id}/hero-sky.svg" alt=""><img src="${BASE}themes/${a.id}/hero-scene.svg" alt=""><b>${a.name}</b></span></label>`).join('');
  modal('مشروع جديد', `<h4>نوع المناسبة</h4><div class="chips">${types}</div><h4>الأجواء الفنية</h4><div class="artgrid">${arts}</div><button class="btn solid" data-go>إنشاء</button><hr><h4>أو استيراد ملف JSON</h4><textarea class="code" id="impJson" placeholder='الصق محتوى invite.json هنا'></textarea><button class="btn" data-imp>استيراد</button>`, (m) => {
    $('[data-go]', m).addEventListener('click', () => { const p = newProject(starter($('[name=nt]:checked', m).value, $('[name=na]:checked', m).value)); db.projects.push(p); db.current = p.id; S.plang = 'ar'; m.remove(); fullRefresh(); saveDb(); snap(true); });
    $('[data-imp]', m).addEventListener('click', () => { try { const d = JSON.parse($('#impJson', m).value); const p = newProject(d); db.projects.push(p); db.current = p.id; m.remove(); fullRefresh(); saveDb(); } catch { toast('JSON غير صالح', 'err'); } });
  });
}

/* ------------------------------------------------------------------ history */
function snap(force) { const s = JSON.stringify(D()); if (!force && s === S.lastSnap) return; S.lastSnap = s; S.hist = S.hist.slice(0, S.hi + 1); S.hist.push(s); if (S.hist.length > 80) S.hist.shift(); S.hi = S.hist.length - 1; }
const snapSoon = debounce(() => snap(), 700);
function undo() { snap(); if (S.hi < 1) return; S.hi--; restore(); }
function redo() { if (S.hi >= S.hist.length - 1) return; S.hi++; restore(); }
function restore() { cur().data = normalize(JSON.parse(S.hist[S.hi])); S.lastSnap = S.hist[S.hi]; renderPanel(); renderRail(); push(); saveDb(); }
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { if (e.target.matches('input,textarea') && !e.shiftKey) return; e.preventDefault(); e.shiftKey ? redo() : undo(); } });

/* ------------------------------------------------------------------ rail & panels */
const TABS = [['hub', '🚀', 'غرفة الإنتاج'], ['basics', '🏠', 'الأساسيات'], ['create', '✨', 'المصمم الإبداعي'], ['letters', '🔤', 'الحروف والأسماء'], ['director', '🎯', 'المخرج الفني'], ['look', '🎨', 'المظهر'], ['motion', '🎬', 'الحركة'], ['content', '📝', 'المحتوى'], ['music', '🎵', 'الموسيقى'], ['video', '🎞', 'فيديو الدعوة'], ['sections', '🧩', 'الأقسام'], ['guests', '👥', 'الضيوف'], ['rsvp', '📊', 'الردود'], ['checks', '✅', 'الفحص'], ['market', '📣', 'التسويق'], ['art', '🖼', 'مرشد الرسومات'], ['film', '🎴', 'بطاقة الفيلم'], ['lab', '🪄', 'مختبر الصور'], ['export', '📤', 'التصدير']];
function renderRail() {
  const issues = runChecks(D()).filter((c) => c.level !== 'info').length;
  $('#rail').innerHTML = TABS.map(([id, ic, name]) => `<button data-tab="${id}" class="${S.tab === id ? 'on' : ''}" aria-label="${name}"><i>${ic}</i><span>${name}</span>${id === 'checks' && issues ? `<em>${issues}</em>` : ''}${id === 'director' ? `<em class="sc">${review(D()).overall}</em>` : ''}</button>`).join('');
}
$('#rail').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; S.tab = b.dataset.tab; renderRail(); $('#panel').scrollTop = 0; renderPanel(); mobile('panel'); });

const f = (path, label, o = {}) => `<label class="f ${o.cls || ''}"><span>${label}</span><input data-path="${path}" type="${o.type || 'text'}" value="${esc(get(D(), path))}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.dir ? `dir="${o.dir}"` : ''} ${o.num ? 'data-num="1"' : ''} ${o.min != null ? `min="${o.min}"` : ''}></label>`;
const bi = (path, label, area) => `<div class="f bi"><span>${label}</span><div>${['ar', 'en'].map((l) => (area ? `<textarea data-path="${path}.${l}" rows="3" dir="${l === 'ar' ? 'rtl' : 'ltr'}" placeholder="${l === 'ar' ? 'العربية' : 'English'}">${esc(get(D(), path + '.' + l))}</textarea>` : `<input data-path="${path}.${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" placeholder="${l === 'ar' ? 'العربية' : 'English'}" value="${esc(get(D(), path + '.' + l))}">`)).join('')}</div></div>`;
const sel = (path, label, opts, o = {}) => `<label class="f"><span>${label}</span><select data-path="${path}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${String(get(D(), path) ?? '') === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
const card = (title, body, hint) => `<section class="card"><h3>${title}</h3>${hint ? `<p class="hint">${hint}</p>` : ''}${body}</section>`;
const rowTools = (list, i, n) => `<div class="rt"><button class="ic" data-act="up" data-list="${list}" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button><button class="ic" data-act="down" data-list="${list}" data-i="${i}" ${i === n - 1 ? 'disabled' : ''}>↓</button><button class="ic" data-act="del" data-list="${list}" data-i="${i}">🗑</button></div>`;
const localDate = (iso) => (iso || '').slice(0, 16), offsetOf = (iso) => (/([+-]\d\d:\d\d)$/.exec(iso || '') || [, '+03:00'])[1];

const PANELS = {
  art() { return Art.html(); },
  film() { return Film.html(); },
  basics() {
    const d = D(), single = SINGLE_HOST.has(d.event);
    return card('نوع المناسبة', `<div class="chips">${EVENT_LIST.map((e) => `<label class="chip"><input type="radio" name="ev" data-path="event" value="${e.id}" ${d.event === e.id ? 'checked' : ''}><span>${e.label}</span></label>`).join('')}</div>`, 'يغيّر النصوص الجاهزة (عبارة الدعوة، عناوين الأقسام).') +
      card('الأسماء', `${f('couple.brideAr', single ? 'الاسم بالعربي' : 'اسم العروس (عربي)')}${f('couple.bride', single ? 'الاسم بالإنجليزي' : 'اسم العروس (EN)', { dir: 'ltr' })}${single ? '' : `${f('couple.groomAr', 'اسم العريس (عربي)')}${f('couple.groom', 'اسم العريس (EN)', { dir: 'ltr' })}`}`) +
      card('الموعد والمكان', `<div class="grid2"><label class="f"><span>التاريخ والوقت</span><input type="datetime-local" data-date="main" value="${localDate(d.date)}"></label><label class="f"><span>فرق التوقيت (UTC)</span><select data-date="offset">${OFFSETS.map((o) => `<option ${offsetOf(d.date) === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label></div>${bi('city', 'المدينة')}`) +
      card('عبارة الدعوة (اختياري)', `${bi('kicker', 'اتركها فارغة لاستخدام العبارة الجاهزة', true)}`) +
      card('الرابط واللغات', `${f('slug', 'اسم الرابط (slug)', { dir: 'ltr', ph: 'sara-ahmad' })}<div class="chips"><label class="chip"><input type="checkbox" data-lang="ar" ${d.lang.includes('ar') ? 'checked' : ''}><span>عربي</span></label><label class="chip"><input type="checkbox" data-lang="en" ${d.lang.includes('en') ? 'checked' : ''}><span>English</span></label></div>${sel('defaultLang', 'اللغة الافتراضية', [['ar', 'العربية'], ['en', 'English']])}`);
  },


  hub() {
    const d = D(), pj = cur(), done = (pj.priv.done ||= {}), r = review(d), errs = runChecks(d).filter((c) => c.level === 'err').length;
    const names = !!d.couple.brideAr && (SINGLE_HOST.has(d.event) || !!d.couple.groomAr), stale = r.items.some((x) => x.dim === 'content' && /تجريبي|افتراضية/.test(x.title));
    const hasMusic = d.musicCfg?.source === 'file' ? !!S.mus?.url : d.musicCfg?.source === 'synth';
    const stages = [
      { id: 'design', ic: '✨', t: 'الفكرة والاتجاه الفني', ok: Object.keys(d.palette).length > 0 || !!d.motion?.preset, tab: 'create', go: 'ولّد تصميماً', d: 'اختر أو ولّد تصميماً (ألوان + خطوط + حركة).' },
      { id: 'content', ic: '📝', t: 'المحتوى', ok: names && !stale, tab: 'content', go: 'عدّل المحتوى', d: names ? (stale ? 'ما زالت هناك نصوص تجريبية.' : 'الأسماء والنصوص مكتملة.') : 'اكتب الأسماء والتفاصيل.' },
      { id: 'music', ic: '🎵', t: 'الموسيقى الشخصية', ok: hasMusic, tab: 'music', go: 'اختر الموسيقى', d: 'ارفع مقطعك الخاص أو ألّف لحناً من أسمائكم.' },
      { id: 'guests', ic: '👥', t: 'الضيوف والروابط', ok: Object.keys(d.guests).length > 0, tab: 'guests', go: 'أضف الضيوف', d: 'روابط شخصية لكل ضيف (اختياري لكنه موصى به).' },
      { id: 'review', ic: '🎯', t: 'مراجعة المخرج', ok: r.overall >= 85 && !errs, tab: 'director', go: 'راجع التقرير', d: `الدرجة ${r.overall}/100${errs ? ` · ${errs} خطأ يجب إصلاحه` : ''}.` },
      { id: 'export', ic: '📤', t: 'التصدير', man: 'exported', tab: 'export', go: 'صدّر الحزمة', d: 'حزمة ZIP جاهزة للنشر + بطاقات صور.' },
      { id: 'publish', ic: '🌐', t: 'النشر والإرسال', man: 'published', tab: 'rsvp', go: 'جهّز الردود', d: 'ارفع الموقع وأرسل الروابط للضيوف.' },
      { id: 'follow', ic: '📊', t: 'متابعة الردود', man: 'followed', tab: 'rsvp', go: 'افتح الردود', d: 'تتبّع الحضور وحدّث القوائم.' },
    ].map((x) => ({ ...x, ok: x.man ? !!done[x.man] : x.ok }));
    const n = stages.filter((x) => x.ok).length, pct = Math.round((n / stages.length) * 100), nxt = stages.find((x) => !x.ok);
    const link = `${pj.priv.base.replace(/\/$/, '')}/${d.slug}`, days = Math.ceil((Date.parse(d.date) - Date.now()) / 864e5), seats = Object.values(d.guests).reduce((a, g) => a + (g.seats || 0), 0);
    const pipe = stages.map((x) => `<div class="pst ${x.ok ? 'ok' : x === nxt ? 'next' : ''}"><i>${x.ok ? '✓' : x.ic}</i><div><b>${x.t}</b><p>${x.d}</p></div>${x.man ? `<label class="chk-m"><input type="checkbox" data-done="${x.man}" ${done[x.man] ? 'checked' : ''}><span>تم</span></label>` : ''}${!x.ok || x.man ? `<button class="btn sm ${x === nxt ? 'solid' : ''}" data-act="goto" data-k="${x.tab}">${x.go}</button>` : ''}</div>`).join('');
    return card('خط الإنتاج', `<div class="score"><div class="ringbox ${pct >= 80 ? 'ok' : pct >= 50 ? 'mid' : 'low'}"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9"/><circle cx="18" cy="18" r="15.9" class="fg" stroke-dasharray="${pct} 100"/></svg><b>${pct}</b><small dir="ltr">%</small></div><div class="dims"><div class="kpi"><b>${days > 0 ? days : 0}</b><span>يوماً للمناسبة</span></div><div class="kpi"><b>${Object.keys(d.guests).length}</b><span>ضيف · ${seats} مقعد</span></div><div class="kpi"><b>${r.overall}</b><span>درجة التصميم</span></div></div></div>${nxt ? `<p class="hint">الخطوة التالية المقترحة: <b>${nxt.t}</b></p>` : '<p class="okb">كل المراحل مكتملة 🎉</p>'}<div class="pipe">${pipe}</div>`) +
      card('وضع العرض للجمهور', `<p class="hint">اعرض الدعوة بملء الشاشة كما سيراها الضيف، بحجم جوال أو تابلت أو حاسوب — مناسب لعرضها على العميل أو العائلة.</p><div class="btns"><button class="btn solid" data-act="present">🖥 ابدأ العرض</button><button class="btn" data-act="present" data-k="tablet">تابلت</button><button class="btn" data-act="present" data-k="desk">حاسوب</button></div>`) +
      card('حزمة الإطلاق', `<div class="launch"><img id="qrimg" alt="QR" width="132" height="132"><div><label class="f"><span>رابط الدعوة (عدّل النطاق من تبويب الضيوف)</span><input data-priv="base" value="${esc(pj.priv.base)}" dir="ltr"></label><code class="lk">${esc(link)}</code><div class="btns"><button class="btn sm" data-act="cp" data-t="${esc(link)}">نسخ الرابط</button><button class="btn sm" data-act="cp" data-t="${esc(`${eventTitle(d, 'ar', d.couple.brideAr, d.couple.groomAr)}\n${link}`)}">نسخ رسالة جاهزة</button></div></div></div>`, 'الرمز يفتح الدعوة العامة. للروابط الشخصية استخدم تبويب «الضيوف».') +
      card('ملف الفكرة والملاحظات', `<textarea data-priv="brief" rows="4" placeholder="ملاحظات العميل، الألوان المفضلة، ما يجب تجنّبه…">${esc(pj.priv.brief || '')}</textarea>`);
  },
  create() {
    const d = D(), g = S.gen; S.gal = gallery(d, g.seed);
    const single = SINGLE_HOST.has(d.event), nm = single ? d.couple.brideAr || 'الاسم' : `${d.couple.brideAr || 'العروس'} و ${d.couple.groomAr || 'العريس'}`;
    const mock = (c) => { const p = c.palette, f = c.fonts; return `<div class="mock" style="background:${p.paper};border-color:${p.gold}"><div class="mk-top" style="background:linear-gradient(180deg,${p.accent},${p.paper2})"></div><b style="font-family:'${f.namesAr}',serif;color:${p.heroInk}">${esc(nm)}</b><small style="font-family:'${f.bodyAr}',sans-serif;color:${p.inkSoft}">${esc(c.kicker.ar.slice(0, 34))}…</small><u style="background:${p.gold}"></u><div class="mk-dark" style="background:${p.dark}"><i style="background:${p.ic1}"></i><i style="background:${p.ic2}"></i><i style="background:${p.ic3}"></i></div></div>`; };
    const locks = [['theme', 'الأجواء'], ['palette', 'الألوان'], ['fonts', 'الخطوط'], ['motion', 'الحركة'], ['copy', 'العبارة']].map(([k, n]) => `<button class="chip btn-chip ${g.lock[k] ? 'on' : ''}" data-act="lock" data-k="${k}"><span>${g.lock[k] ? '🔒' : '🔓'} ${n}</span></button>`).join('');
    const cards = S.gal.map((c, i) => `<div class="cc">${mock(c)}<h4>${c.name}</h4><p>${c.story}</p><div class="meta"><span>🔤 ${PAIRINGS[c.pairing].name}</span><span>🎬 ${MOTION[c.motion].name}</span></div><div class="meta">${c.motifs.map((m) => `<span class="tag">${m}</span>`).join('')}</div><button class="btn sm solid" data-act="gen-apply" data-i="${i}">طبّق هذا التصميم</button></div>`).join('');
    const ip = ideaPack(d, S.idea);
    const ideas = `<h4 class="gh">عبارات افتتاحية</h4>${ip.openings.map((o, i) => `<div class="adv info"><i>💬</i><div><b>${esc(o[0])}</b><p dir="ltr">${esc(o[1])}</p></div><button class="btn sm" data-act="idea-open" data-i="${i}">استخدمها</button></div>`).join('')}<h4 class="gh">لحظات مفاجِئة للبرنامج</h4>${ip.surprises.map((o, i) => `<div class="adv info"><i>🎁</i><div><b>${esc(o[0])}</b><p>${o[2]} · ${esc(o[1])}</p></div><button class="btn sm" data-act="idea-add" data-i="${i}">أضِفها</button></div>`).join('')}<h4 class="gh">أسماء وهاشتاغات</h4><div class="chips">${[...ip.names, ...ip.tags].map((t) => `<button class="chip btn-chip" data-act="cp" data-t="${esc(t)}"><span>${esc(t)}</span></button>`).join('')}</div>`;
    S.ip = ip;
    return card('مولّد التصاميم', `<p class="hint">يؤلّف تصاميم متكاملة (أجواء + لوحة + خطوط + حركة + عبارة) من «شخصيات فنية» حقيقية، لا ألواناً عشوائية. اقفل ما يعجبك وولّد من جديد.</p><div class="chips">${locks}</div><button class="btn solid" data-act="gen-new">🎲 ولّد ٦ تصاميم جديدة</button><div class="ccs">${cards}</div>`) +
      card('تحسين التصميم الحالي', `<p class="hint">حركات المصمم المحترف على لوحتك الحالية — جرّب وراجع المعاينة (يمكنك التراجع ↶).</p><div class="chips">${TWEAKS.map(([k, n, h]) => `<button class="chip btn-chip" data-act="tweak" data-k="${k}" title="${h}"><span>${n}</span></button>`).join('')}</div>`) +
      card('عصف ذهني: أفكار جديدة', `${ideas}<button class="btn" data-act="idea-new">🔄 أفكار جديدة</button>`);
  },
  music() {
    const d = D(), mc = d.musicCfg, sy = d.synth, M = S.mus, file = mc.source === 'file';
    const src = `<div class="chips">${[['synth', '🎼 لحن مؤلَّف لدعوتي'], ['file', '📁 ملفي الخاص']].map(([k, n]) => `<button class="chip btn-chip ${(file ? 'file' : 'synth') === k ? 'on' : ''}" data-act="musrc" data-k="${k}"><span>${n}</span></button>`).join('')}</div>`;
    const sl = (k, n, min, max, v, fmt, a = 'data-syn') => `<label class="sl"><span>${n} <b data-out="${k}">${fmt(v)}</b></span><input type="range" ${a}="${k}" min="${min}" max="${max}" step="${max <= 2 ? 0.05 : 1}" value="${v}"></label>`;
    const composer = card('المؤلّف الشخصي', `<div class="chips">${Object.entries(MOODS).map(([k, m]) => `<button class="chip btn-chip ${(sy.mood || 'tender') === k ? 'on' : ''}" data-act="mumood" data-k="${k}" title="${m.hint}"><span>${m.name}</span></button>`).join('')}</div><p class="hint">${MOODS[sy.mood || 'tender'].hint}. اللحن المتكرر كل أربع موازير يُشتق من <b>حروف أسمائكم</b> — لذلك لكل دعوة لحنها الخاص.</p><label class="f"><span>السُّلَّم الموسيقي (المفتاح)</span><select data-syn="key">${KEYS.map((k, i) => `<option value="${i}" ${+(sy.key ?? 2) === i ? 'selected' : ''}>${k}</option>`).join('')}</select></label>${sl('tempo', 'السرعة', 0.6, 1.6, sy.tempo ?? 1, (v) => `×${(+v).toFixed(2)}`)}${sl('density', 'كثافة النغمات', 0, 1, sy.density ?? 0.55, (v) => `${Math.round(v * 100)}٪`)}<div class="btns"><button class="btn" data-act="mushuffle">🎲 لحن مختلف</button></div>`);
    const upload = card('ملفك الموسيقي', `${M?.url ? `<div class="mfile"><b>${esc(M.name)}</b><small>${(M.size / 1048576).toFixed(1)}MB · ${M.dur ? M.dur.toFixed(0) + ' ثانية' : ''}</small><button class="btn sm ghost" data-act="mudel">حذف</button></div><canvas id="wave" width="640" height="110" aria-label="شكل الموجة — اضغط لتحديد نقطة البدء"></canvas><p class="hint">اضغط على الموجة لاختيار نقطة بدء المقطع.</p>${sl('start', 'نقطة البدء (ثانية)', 0, Math.max(1, Math.floor(M.dur || 60)), mc.start || 0, (v) => `${Math.round(v)}s`, 'data-mc')}` : ''}<label class="btn ${M?.url ? 'ghost' : 'solid'}">${M?.url ? 'استبدال الملف' : '📁 اختر ملفاً (MP3 / M4A / WAV)'}<input type="file" accept="audio/*" data-mfile hidden></label><p class="hint">الحد الأقصى ١٠ ميجابايت — يُفضَّل MP3 بجودة 128kbps لسرعة التحميل على الجوال. استخدم موسيقى تملك حقوقها أو مرخّصة؛ المسؤولية عليك.</p>`);
    const common = card('التحكّم بالصوت', `${sl('volume', 'مستوى الصوت', 0.1, 1, mc.volume ?? 0.9, (v) => `${Math.round(v * 100)}٪`, 'data-mc')}${sl('fade', 'ظهور تدريجي (ثانية)', 0.1, 2, mc.fade ?? 1.5, (v) => `${(+v).toFixed(1)}s`, 'data-mc')}${file ? `<label class="sw-line"><input type="checkbox" data-mc="loop" ${mc.loop === false ? '' : 'checked'}><span>إعادة التشغيل تلقائياً</span></label>` : ''}<div class="btns" style="margin-top:.7rem"><button class="btn solid" data-act="mupreview">${S.aud?.playing ? '⏸ إيقاف' : '▶ استمع'}</button></div><p class="hint">الموسيقى لا تبدأ إلا بعد لمسة الضيف للظرف (قاعدة المتصفحات) ويستطيع كتمها من الزر العائم.</p>`);
    return card('مصدر الموسيقى', src, 'تُحفظ مع المشروع وتُضاف تلقائياً إلى حزمة التصدير.') + (file ? upload : composer) + common;
  },

  letters() {
    const d = D(), ns = d.nameStyle, single = SINGLE_HOST.has(d.event), P = { ...THEME_DEFAULTS[d.theme], ...Object.fromEntries(Object.entries(d.palette || {}).filter(([, v]) => v)) };
    const A = d.couple.brideAr || 'سارة', B = single ? '' : d.couple.groomAr || 'أحمد', fa = d.fonts.namesAr || (d.theme === 'kuwaiti-heritage' || d.theme === 'royal-night' ? 'Reem Kufi' : 'Aref Ruqaa');
    const pv = `<div class="lpv" style="background:${P.paper};color:${P.heroInk};--ns:${ns.scale ?? 1};--nls:${ns.spacing ?? 0}em;--ntilt:${ns.tilt ?? 0}deg"><div class="names" data-layout="${ns.layout || 'stack'}" style="font-family:'${fa}',serif"><span>${esc(kashida(A, ns.kashida | 0))}</span>${B ? `<i class="amp" style="color:${P.gold}">&amp;</i><span>${esc(kashida(B, ns.kashida | 0))}</span>` : ''}</div></div>`;
    const fcard = (k, list, sample) => `<div class="fgrid">${list.map((f) => `<button class="fc ${d.fonts[k] === f ? 'on' : ''}" data-act="lfont" data-k="${k}" data-v="${f}"><b style="font-family:'${f}',serif">${esc(sample)}</b><small>${f}</small></button>`).join('')}</div>`;
    const r = (k, n, min, max, step, v, fmt) => `<label class="sl"><span>${n} <b data-out="${k}">${fmt(v)}</b></span><input type="range" data-ns="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
    return card('معاينة الاسم', pv + `<div class="chips">${[['stack', 'عمودي'], ['offset', 'متدرّج (فني)'], ['inline', 'أفقي']].map(([k, n]) => `<button class="chip btn-chip ${(ns.layout || 'stack') === k ? 'on' : ''}" data-act="nslayout" data-k="${k}"><span>${n}</span></button>`).join('')}</div>`, 'هكذا يظهر الاسم في غلاف الدعوة. التخطيط «المتدرّج» يعطي طابع الشعار المرسوم.') +
      card('ضبط الحروف', `${r('kashida', 'تمطيط الحروف (الكشيدة)', 0, 3, 1, ns.kashida | 0, (v) => ['بدون', 'خفيف', 'متوسط', 'كامل'][v | 0])}${r('scale', 'حجم الاسم', 0.7, 1.4, 0.05, ns.scale ?? 1, (v) => `${Math.round(v * 100)}٪`)}${r('spacing', 'تباعد الحروف (إنجليزي)', -0.04, 0.2, 0.01, ns.spacing ?? 0, (v) => `${(+v).toFixed(2)}em`)}${r('tilt', 'ميلان', -6, 6, 0.5, ns.tilt ?? 0, (v) => `${v}°`)}<label class="sw-line"><input type="checkbox" data-ns="ink" ${ns.ink ? 'checked' : ''}><span>كتابة بالحبر: يظهر الاسم كأنه يُكتب (من اليمين لليسار)</span></label><label class="f" style="margin-top:.7rem"><span>لون الاسم</span><input type="color" data-pal="heroInk" value="${P.heroInk}" style="height:38px;padding:2px"></label>`) +
      card('خطوط الأسماء العربية', fcard('namesAr', FONTS.namesAr, kashida(A, ns.kashida | 0)), 'اختر خطاً بشخصية: الرقعة والنسخ للرومانسية، الكوفي للتراث، والخطوط الثقيلة للمرح. (تتحمّل الخطوط من Google عند توفر الإنترنت).') +
      card('خطوط الأسماء الإنجليزية', fcard('namesEn', FONTS.namesEn, d.couple.bride || 'Sara')) +
      card('قواعد المصمم في الحروف', `<ul class="princ"><li><b>خطّان فقط:</b> واحد للأسماء (فيه شخصية) وواحد للنص (هادئ). لا تخلط ثلاثة.</li><li><b>التباين في الحجم:</b> الاسم أكبر من التاريخ بـ٣–٥ أضعاف لتصير النظرة الأولى واضحة.</li><li><b>الكشيدة:</b> مع الأسماء القصيرة (٣–٥ أحرف) تعطي حضوراً شعارياً؛ تجنّبها مع الأسماء الطويلة.</li><li><b>الحبر:</b> مناسب للخطوط المخطوطة (رقعة، ثلث) فقط.</li></ul>`);
  },
  video() {
    const v = S.vid, d = D(), ok = canRecord();
    const chips = (k, list, cur) => `<div class="chips">${list.map(([val, n]) => `<button class="chip btn-chip ${cur === val ? 'on' : ''}" data-act="vopt" data-k="${k}" data-v="${val}"><span>${n}</span></button>`).join('')}</div>`;
    const res = v.res ? `<video controls playsinline src="${v.res.url}" style="width:100%;max-height:420px;background:#000;border-radius:12px"></video><div class="btns" style="margin-top:.6rem"><button class="btn solid" data-act="vdl">⬇️ تنزيل ${v.res.ext.toUpperCase()} (${(v.res.size / 1048576).toFixed(1)}MB)</button></div><p class="hint">${v.res.ext === 'webm' ? 'الصيغة WebM: تعمل على أندرويد وكروم، ولواتساب على آيفون حوّلها إلى MP4 (CloudConvert / CapCut).' : 'صيغة MP4 جاهزة لواتساب وإنستغرام.'}</p>` : '';
    return card('إعدادات الفيديو', `<p class="hint">يركّب الفيديو من لوحات الدعوة نفسها: طبقات متحركة ببطء، ظهور الأسماء، التاريخ والمكان، مع موسيقى الدعوة. يُسجَّل لحظياً داخل المتصفح (يستغرق نفس مدة الفيديو).</p><h4 class="gh">الأبعاد</h4>${chips('ratio', Object.entries(RATIOS).map(([k, r]) => [k, r[2]]), v.ratio)}<h4 class="gh">المدة</h4>${chips('seconds', [[8, '٨ ثوانٍ'], [12, '١٢ ثانية'], [16, '١٦ ثانية']], v.seconds)}<label class="sw-line"><input type="checkbox" data-vid="music" ${v.music ? 'checked' : ''}><span>أضف موسيقى الدعوة (من تبويب الموسيقى)</span></label><label class="f" style="margin-top:.7rem"><span>عبارة الختام (اختياري)</span><input data-vid="cta" value="${esc(v.cta)}" placeholder="افتح دعوتك من الرابط"></label><div class="btns"><button class="btn solid" data-act="vmake" ${v.busy || !ok ? 'disabled' : ''}>${v.busy ? `جارٍ التسجيل… ${Math.round(v.p * 100)}٪` : '🎬 اصنع الفيديو'}</button></div>${v.busy ? `<div class="bar"><i style="width:${v.p * 100}%"></i></div>` : ''}${ok ? '' : '<p class="badb">المتصفح لا يدعم تسجيل الفيديو — استخدم Chrome أو Edge أو Safari حديثاً.</p>'}`) + (res ? card('النتيجة', res) : '') + card('نصائح للنشر', `<ul class="princ"><li><b>ستوري/ريلز ٩:١٦</b> أفضل مقاس للانتشار، والمنشور ٤:٥ للمعرض.</li><li>أرسل الفيديو مع <b>رابط الدعوة التفاعلية</b> — الفيديو يُشوّق والدعوة تُكمل.</li><li>للمقاطع الأطول أو الأنيميشن الاحترافي استخدم الفيديو كمعاينة وأكمل في CapCut.</li></ul>`);
  },
  market() {
    const b = (cur().priv.biz ||= clone(DEFAULT_BIZ)), kit = copyKit(b, D()), lines = (a, f) => a.map(f).join('\n');
    const f = (k, n, ph = '') => `<label class="f"><span>${n}</span><input data-biz="${k}" value="${esc(b[k])}" placeholder="${ph}"></label>`;
    const ta = (k, n, rows, text, ph) => `<label class="f"><span>${n}</span><textarea data-bizlist="${k}" rows="${rows}" placeholder="${ph}">${esc(text)}</textarea></label>`;
    const slides = S.slides ? `<div class="slides">${SLIDES.map(([k, n]) => `<figure><img src="${S.slides[k]}" alt="${n}"><figcaption>${n}</figcaption></figure>`).join('')}</div><div class="btns"><button class="btn solid" data-act="bizzip">⬇️ تنزيل كل الشرائح (ZIP)</button></div>` : '';
    return card('بيانات متجرك', `<div class="grid2">${f('brand', 'اسم المتجر')}${f('handle', 'حساب إنستغرام', '@brand')}${f('whatsapp', 'واتساب', '+965…')}${f('currency', 'العملة')}</div>${f('lead', 'مدة التسليم')}${f('cta', 'عبارة الطلب')}${ta('services', 'الخدمات والأسعار (اسم | سعر)', 4, lines(b.services, (x) => `${x.n} | ${x.p}`), 'بطاقة | 5')}${ta('additions', 'الإضافات (اسم | سعر)', 4, lines(b.additions, (x) => `${x.n} | ${x.p}`), 'عدسة سناب | 5')}${ta('faq', 'أسئلة مكررة (سؤال | جواب)', 4, lines(b.faq, (x) => `${x.q} | ${x.a}`), 'كم المدة؟ | ٧ أيام')}${ta('steps', 'خطوات الطلب (سطر لكل خطوة)', 4, b.steps.join('\n'), '')}<p class="hint">الأسعار أمثلة قابلة للتعديل — ضع أسعارك الحقيقية.</p>`) +
      card('شرائح الكاروسيل', `<p class="hint">تُرسم بألوان وخطوط تصميمك الحالي ليكون متجرك بهوية واحدة. (١٠٨٠×١٣٥٠ — مقاس إنستغرام)</p><button class="btn solid" data-act="bizrender">🖼 ولّد الشرائح</button>${slides}`) +
      card('جمل الخطاف (أول ثانية)', `<div class="chips">${kit.hooks.map((h) => `<button class="chip btn-chip" data-act="cp" data-t="${esc(h)}"><span>${esc(h)}</span></button>`).join('')}</div>`, 'اضغط لنسخ الجملة ووضعها نصاً أعلى الريل.') +
      card('شروحات جاهزة', kit.captions.map((c) => `<textarea class="code" readonly rows="6">${esc(c)}</textarea><button class="btn sm" data-act="cp" data-t="${esc(c)}">نسخ</button>`).join('<hr class="sp">')) +
      card('سيناريو الريل (١٥ ثانية)', `<ol class="steps">${kit.shots.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><h4 class="gh">قواعد ريل ناجح</h4><ul class="princ">${kit.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`, 'مستوحى من أسلوب الريلز الأكثر انتشاراً في هذا المجال: لقطة جوال حقيقية بإضاءة دافئة، خطاف نصي قصير، موسيقى آلية، وتمرير بطيء.') +
      card('خطة محتوى أسبوعية', `<div class="plan">${kit.plan.map(([dd, t]) => `<div><b>${dd}</b><span>${esc(t)}</span></div>`).join('')}</div>`);
  },
  director() {
    const d = D(), r = review(d); S.rev = r.items;
    const col = (v) => (v >= 85 ? 'ok' : v >= 65 ? 'mid' : 'low');
    const ring = `<div class="ringbox ${col(r.overall)}"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9"/><circle cx="18" cy="18" r="15.9" class="fg" stroke-dasharray="${r.overall} 100"/></svg><b>${r.overall}</b><small dir="ltr">/100</small></div>`;
    const bars = Object.entries(r.dims).map(([k, n]) => `<div class="dim"><span>${n}</span><div class="bar ${col(r.scores[k])}"><i style="width:${r.scores[k]}%"></i></div><b>${r.scores[k]}</b></div>`).join('');
    const tones = [['', 'الكل'], ['formal', 'رسمي ورصين'], ['warm', 'دافئ وعاطفي'], ['fun', 'مرِح واحتفالي']];
    const dirs = rankDirections(d, S.tone).slice(0, 4).map((x, i) => {
      const pr = PAIRINGS[x.pairing], cur = d.theme === x.theme && d.motion?.preset === x.motion && d.fonts?.namesEn === pr.fonts.namesEn;
      return `<div class="dir ${i === 0 ? 'best1' : ''}">${i === 0 ? '<em class="best">الأنسب لمناسبتك</em>' : ''}<div class="dsw">${directionPreview(x).map((c) => `<i style="background:${c}"></i>`).join('')}</div><h4>${x.name}</h4><p>${x.brief}</p><div class="meta"><span>🔤 ${pr.name}</span><span>🎬 ${MOTION[x.motion].name}</span></div><button class="btn sm ${cur ? '' : 'solid'}" data-act="dir" data-k="${x.id}">${cur ? 'مطبّق ✓' : 'طبّق الاتجاه'}</button></div>`;
    }).join('');
    const pl = S.pl, gen = buildPalette(pl.color, pl.scheme, pl.mood), keys = ['paper', 'paper2', 'ink', 'accent', 'gold', 'ic1', 'ic2', 'dark'];
    const lab = card('مختبر الألوان — من لون واحد إلى لوحة كاملة', `<div class="plrow"><label class="f"><span>لونك الأساسي</span><input type="color" data-dl="color" value="${pl.color}"></label><div class="f"><span>الخلفية</span><div class="chips">${[['light', 'فاتحة'], ['dark', 'داكنة (ملكية)']].map(([k, n]) => `<button class="chip btn-chip ${pl.mood === k ? 'on' : ''}" data-act="plmood" data-k="${k}"><span>${n}</span></button>`).join('')}</div></div></div><div class="chips">${SCHEMES.map(([k, n]) => `<button class="chip btn-chip ${pl.scheme === k ? 'on' : ''}" data-act="plscheme" data-k="${k}"><span>${n}</span></button>`).join('')}</div><p class="hint">${SCHEMES.find((x) => x[0] === pl.scheme)[2]}</p><div class="plprev" style="background:${gen.paper};color:${gen.ink};border-color:${gen.gold}"><b style="color:${gen.gold}">Aa · أنتم مدعوون</b><span style="color:${gen.inkSoft}">نص ثانوي هادئ على الخلفية</span><u style="background:${gen.accent}"></u></div><div class="strip">${keys.map((k) => `<i title="${k}" style="background:${gen[k]}"></i>`).join('')}</div><button class="btn solid" data-act="plapply">تطبيق هذه اللوحة</button>`, 'القاعدة المهنية 60-30-10: ٦٠٪ خلفية هادئة، ٣٠٪ لون مميز، ١٠٪ لمسة ذهبية. المختبر يضبط التباين تلقائياً.');
    const groups = { err: 'يجب إصلاحه', warn: 'يُنصح بتحسينه', info: 'لمسات احترافية', good: 'نقاط القوة' }, lvIcon = { err: '⛔', warn: '⚠️', info: '💡', good: '✅' };
    const list = Object.keys(groups).map((lv) => { const its = r.items.map((x, i) => [x, i]).filter(([x]) => x.level === lv); return its.length ? `<h4 class="gh">${groups[lv]}</h4>${its.map(([x, i]) => `<div class="adv ${lv}"><i>${lvIcon[lv]}</i><div><b>${esc(x.title)}</b><p>${esc(x.why)}</p></div>${x.fix ? `<button class="btn sm solid" data-act="fix" data-i="${i}">${esc(x.fix.label)}</button>` : ''}</div>`).join('')}` : ''; }).join('');
    return card('تقرير المخرج الفني', `<div class="score">${ring}<div class="dims">${bars}</div></div><p class="hint">يراجع المخرج دعوتك كمصمم محترف: اللون، الخطوط، المحتوى، الحركة والجاهزية — ثم يقترح إصلاحات تُطبَّق بنقرة (ويمكنك التراجع بزر ↶).</p>`) +
      card('اتجاهات فنية مقترحة', `<div class="chips">${tones.map(([k, n]) => `<button class="chip btn-chip ${S.tone === k ? 'on' : ''}" data-act="tone" data-k="${k}"><span>${n}</span></button>`).join('')}</div><div class="dirs">${dirs}</div>`, 'كل اتجاه حزمة متكاملة: أجواء + لوحة ألوان + زوج خطوط + شخصية حركة. رُتّبت حسب نوع مناسبتك.') +
      card('ملاحظات المخرج', list) + lab;
  },
  motion() {
    const d = D(), M = motionOf(d), mo = d.motion || {}, e = (k) => gsap.parseEase(k);
    const curve = (k) => { const f = e(k); let pth = ''; for (let i = 0; i <= 24; i++) { const t = i / 24, y = f(t); pth += `${i ? 'L' : 'M'}${(4 + t * 52).toFixed(1)},${(34 - y * 26).toFixed(1)} `; } return `<svg viewBox="0 0 60 40" class="curve"><path d="M4,34H56M4,8H56" class="g"/><path d="${pth}"/></svg>`; };
    const cards = MOTION_IDS.map((id) => { const m = MOTION[id]; return `<button class="mo ${M.id === id ? 'on' : ''}" data-act="mopreset" data-k="${id}">${curve(m.enter)}<b>${m.name}</b><small>${m.mood}</small></button>`; }).join('');
    const rows = [['العبارة الافتتاحية', 0.1, sec(M, 1)], ['الاسم الأول', 0.3, sec(M, 1.5)], ['الاسم الثاني', 0.3 + 0.9 / M.speed, sec(M, 1.5)], ['الرمز &', sec(M, 0.9), sec(M, 1.2)], ['التاريخ والمدينة', sec(M, 2.1), sec(M, 1) + M.stagger * 1.6], ['مؤشر التمرير', sec(M, 2.8), sec(M, 1)]];
    const tot = Math.max(...rows.map(([, a, b]) => a + b)), bud = heroBudget(M), okb = bud >= 2.3 && bud <= 4;
    const tl = rows.map(([n, a, b]) => `<div class="tr"><span>${n}</span><div><i style="inset-inline-start:${(a / tot) * 100}%;width:${(b / tot) * 100}%"></i></div></div>`).join('');
    const sl = (k, n, min, max, v, fmt) => `<label class="sl"><span>${n} <b data-out="${k}">${fmt(v)}</b></span><input type="range" data-mo="${k}" min="${min}" max="${max}" step="0.05" value="${v}"></label>`;
    return card('شخصية الحركة', `<div class="mos">${cards}</div><p class="why">${M.why}</p><div class="row"><button class="btn solid" data-act="replay">▶ إعادة الظرف كاملاً</button><button class="btn" data-act="replayhero">↻ الغلاف فقط</button></div>`, 'لا حركة عشوائية: لكل شخصية منحنى تسارع وسرعة ومسافة وإيقاع ثابت يُطبَّق على كل الأقسام.') +
      card('ضبط دقيق', sl('speed', 'السرعة', 0.6, 1.6, mo.speed ?? 1, (v) => `×${Number(v).toFixed(2)}`) + sl('dist', 'مسافة الحركة', 0, 1.6, mo.dist ?? 1, (v) => `${Math.round(v * 100)}٪`) + sl('parallax', 'عمق التوازي (الطبقات)', 0, 1.6, mo.parallax ?? 1, (v) => `${Math.round(v * 100)}٪`) + `<label class="sw-line"><input type="checkbox" data-mo="idle" ${mo.idle === false ? '' : 'checked'}><span>حركة الانتظار (الشريطة تتأرجح · الإطار «يتنفّس»)</span></label>`) +
      card('جدول الغلاف الزمني', `<div class="tl">${tl}</div><p class="${okb ? 'okb' : 'badb'}">وصول المحتوى الأساسي ≈ ${bud.toFixed(1)} ثانية — ${okb ? 'ضمن النطاق الذهبي (٢٫٣ – ٤٫٠)' : bud > 4 ? 'طويلة؛ زِد السرعة' : 'قصيرة؛ أبطئ قليلاً'}</p>`, 'الشريط يوضح متى يظهر كل عنصر. المصمم الجيد يجعل العناصر تتتابع لا تتزامن، وبحدّ أقصى ٤ ثوانٍ للغلاف.') +
      card('مبادئ الحركة المطبّقة', `<ul class="princ"><li><b>الدخول يتباطأ، الخروج يتسارع:</b> منحنى ${M.enter} للظهور و ${M.exit} للاختفاء (أسرع بنحو ٢٥٪).</li><li><b>مسافات صغيرة:</b> العناصر تنزاح ${Math.round(M.dist)}px فقط لتوجّه العين دون صخب.</li><li><b>تتابع ${Math.round(M.stagger * 1000)}ms:</b> يقرأ كحركة واحدة منظّمة.</li><li><b>الأسماء العربية لا تُقطّع:</b> تظهر كوحدة متصلة (مسح + وضوح تدريجي) حفاظاً على اتصال الحروف.</li><li><b>«تقليل الحركة»:</b> تتحول الحركة كلها إلى ظهور هادئ تلقائياً.</li></ul>`);
  },
  look() {
    const d = D(), def = THEME_DEFAULTS[d.theme], pal = d.palette || {};
    const themes = `<div class="artgrid">${ART_THEMES.map((a) => `<label class="artpick"><input type="radio" name="th" data-path="theme" value="${a.id}" ${d.theme === a.id ? 'checked' : ''}><span><img src="${BASE}themes/${a.id}/hero-sky.svg" alt=""><img src="${BASE}themes/${a.id}/hero-scene.svg" alt=""><b>${a.name}</b><small>${a.sub}</small></span></label>`).join('')}</div>`;
    const presets = `<div class="chips">${PALETTES.map((p, i) => `<button class="chip btn-chip" data-act="pal" data-i="${i}">${['paper', 'ink', 'gold', 'accent'].map((k) => `<i style="background:${p.v[k] || def[k]}"></i>`).join('')}<span>${p.name}</span></button>`).join('')}</div>`;
    const pickers = PAL_GROUPS.map((g) => `<h4>${g.name}</h4><div class="swatches">${g.keys.map(([k, n]) => `<label class="sw ${pal[k] ? 'mod' : ''}"><input type="color" data-pal="${k}" value="${pal[k] || def[k]}"><span>${n}</span><code>${pal[k] || def[k]}</code>${pal[k] ? `<button class="x" data-act="palreset" data-k="${k}" title="إعادة للأصل">×</button>` : ''}</label>`).join('')}</div>`).join('');
    const fonts = [['namesAr', 'خط الأسماء (عربي)'], ['bodyAr', 'خط النص (عربي)'], ['namesEn', 'خط الأسماء (EN)'], ['bodyEn', 'خط النص (EN)']].map(([k, n]) => `<label class="f"><span>${n}</span><select data-font="${k}"><option value="">افتراضي الثيم</option>${FONTS[k].map((x) => `<option ${d.fonts[k] === x ? 'selected' : ''} style="font-family:'${x}'">${x}</option>`).join('')}</select></label>`).join('');
    const slots = `<div class="slots">${SLOTS.map((s) => `<div class="slot"><div class="thumb"><img src="${d.assets[s.id] || `${BASE}themes/${d.theme}/${s.id}.svg`}" alt=""></div><b>${s.name}</b><small>${s.hint}</small><label class="btn sm">رفع صورة<input type="file" accept="image/*" data-slot="${s.id}" hidden></label>${d.assets[s.id] ? `<button class="btn sm ghost" data-act="slotreset" data-k="${s.id}">استرجاع</button>` : ''}</div>`).join('')}</div>`;
    return card('الأجواء الفنية', themes, 'تغيير الأجواء يعيد الألوان والخطوط للأصل.') + card('لوحات الألوان الجاهزة', presets) + card('ألوان مخصصة', pickers, 'اضغط على أي لون لتعديله — المعاينة تتحدّث فوراً.') + card('الخطوط', fonts) + card('رسوماتك الخاصة', slots, 'ارفع لوحاتك (Midjourney / Nano Banana). تُضغط تلقائياً إلى WebP. استخدم «مختبر الصور» لتوليد الأوامر.');
  },
  content() {
    const d = D();
    const story = d.story.map((c, i) => `<div class="item">${rowTools('story', i, d.story.length)}${bi(`story.${i}.title`, 'العنوان')}${bi(`story.${i}.text`, 'النص', true)}</div>`).join('');
    const sch = d.schedule.map((c, i) => `<div class="item">${rowTools('schedule', i, d.schedule.length)}<div class="grid2"><label class="f"><span>الوقت</span><input type="time" data-path="schedule.${i}.time" value="${esc(c.time)}"></label><div class="f"><span>الأيقونة</span><div class="icons">${ICON_NAMES.map(([id, n]) => `<label title="${n}" class="${c.icon === id ? 'on' : ''}"><input type="radio" name="ic${i}" data-path="schedule.${i}.icon" value="${id}" ${c.icon === id ? 'checked' : ''}>${ICONS[id].replace('<svg ', '<svg style="--ic1:#e9a0b6;--ic2:#7fa3cf;--ic3:#d6b25e;--ic4:#c9b5e3" ')}</label>`).join('')}</div></div></div>${bi(`schedule.${i}.title`, 'الفقرة')}</div>`).join('');
    const ven = d.venues.map((v, i) => `<div class="item">${rowTools('venues', i, d.venues.length)}${sel(`venues.${i}.audience`, 'لمن؟', [['all', 'الجميع'], ['women', 'النساء'], ['men', 'الرجال']])}${bi(`venues.${i}.name`, 'اسم القاعة')}${bi(`venues.${i}.address`, 'العنوان')}${f(`venues.${i}.mapsUrl`, 'رابط قوقل ماب', { dir: 'ltr', ph: 'https://maps.app.goo.gl/…' })}<label class="f"><span>وقت مختلف لهذه القاعة (اختياري)</span><input type="datetime-local" data-vdate="${i}" value="${localDate(v.date)}"></label></div>`).join('');
    return card('قصتنا / عن المناسبة', story + `<button class="btn add" data-act="add" data-list="story">＋ فصل جديد</button>`) + card('برنامج اليوم', sch + `<button class="btn add" data-act="add" data-list="schedule">＋ فقرة</button>`) + card('القاعات', ven + `<button class="btn add" data-act="add" data-list="venues">＋ قاعة</button>`, 'اختر «النساء/الرجال» ليرى كل ضيف قاعته فقط حسب فئته.') + card('أخرى', `${bi('dressCode', 'الزي المناسب')}${f('music', 'ملف الموسيقى (مسار)', { dir: 'ltr', ph: '/audio/track.mp3' })}<p class="hint">ضع ملفاً مرخّصاً في <code>public/audio/</code>. بدونه تُولَّد موسيقى هادئة تلقائياً.</p>`);
  },
  sections() {
    const d = D(), on = d.sections;
    const rows = [...on, ...SECTIONS.map((s) => s[0]).filter((k) => !on.includes(k))];
    const nm = Object.fromEntries(SECTIONS);
    return card('ترتيب الأقسام', `<div class="locked">🔒 الغلاف (الظرف + الصفحة الأولى) — ثابت</div>${rows.map((k) => { const i = on.indexOf(k), en = i >= 0; return `<div class="sec-row ${en ? '' : 'off'}"><label><input type="checkbox" data-sec="${k}" ${en ? 'checked' : ''}> ${nm[k]}</label><span>${en ? `<button class="ic" data-act="secup" data-k="${k}" ${i === 0 ? 'disabled' : ''}>↑</button><button class="ic" data-act="secdown" data-k="${k}" ${i === on.length - 1 ? 'disabled' : ''}>↓</button>` : ''}</span></div>`; }).join('')}<div class="locked">🔒 التذييل (الشعار + اللغة) — ثابت</div>`, 'الأقسام الفارغة (مثلاً بدون قصة) تُخفى تلقائياً.');
  },
  guests() {
    const d = D(), pv = cur().priv, g = Object.entries(d.guests);
    const link = (t) => `${pv.base.replace(/\/$/, '')}/${d.slug}?g=${t}`;
    return card('الروابط', `${`<label class="f"><span>رابط موقعك</span><input data-priv="base" dir="ltr" value="${esc(pv.base)}"></label>`}<label class="f"><span>نص الرسالة — {name} و {link}</span><textarea data-priv="msg" rows="4">${esc(pv.msg)}</textarea></label>`) +
      card(`الضيوف (${g.length})`, `<div class="gtable">${g.map(([t, x]) => `<div class="grow"><input data-g="${t}" data-f="name" value="${esc(x.name)}" placeholder="الاسم"><input data-g="${t}" data-f="seats" type="number" min="1" value="${x.seats}" title="المقاعد"><select data-g="${t}" data-f="audience"><option value="all" ${x.audience === 'all' ? 'selected' : ''}>الجميع</option><option value="women" ${x.audience === 'women' ? 'selected' : ''}>نساء</option><option value="men" ${x.audience === 'men' ? 'selected' : ''}>رجال</option></select><input data-gp="${t}" value="${esc(pv.phones[t] || '')}" placeholder="الجوال (للواتساب)" dir="ltr"><span class="gact"><a class="ic" target="_blank" rel="noopener" href="https://wa.me/${(pv.phones[t] || '').replace(/\D/g, '')}?text=${encodeURIComponent(pv.msg.replaceAll('{name}', x.name).replaceAll('{link}', link(t)))}" title="واتساب">💬</a><button class="ic" data-act="gcopy" data-k="${t}" title="نسخ الرابط">🔗</button><button class="ic" data-act="gview" data-k="${t}" title="معاينة كهذا الضيف">👁</button><button class="ic" data-act="gdel" data-k="${t}">🗑</button></span><code class="tok">${t}</code></div>`).join('') || '<p class="hint">لا يوجد ضيوف بعد.</p>'}</div><button class="btn add" data-act="gadd">＋ ضيف</button>`) +
      card('إضافة جماعية', `<textarea class="code" id="bulk" rows="5" dir="ltr" placeholder="أم خالد, 2, women, 96550001111&#10;Khaled, 3, men&#10;عائلة الصباح, 4, all"></textarea><button class="btn" data-act="gbulk">إضافة القائمة</button>`, 'الاسم, المقاعد, الفئة, الجوال (اختياري)') +
      card('تصدير', `<div class="row"><button class="btn" data-act="gcsv">CSV بالروابط</button><button class="btn" data-act="gjson">نسخ JSON للضيوف</button></div><p class="hint">⚠️ قائمة الضيوف تُنشر داخل ملف الدعوة (الاسم والمقاعد فقط، أرقام الجوال تبقى عندك فقط).</p>`);
  },
  rsvp() {
    const d = D();
    return card('استلام الردود', `${f('rsvp.endpoint', 'رابط Google Apps Script', { dir: 'ltr', ph: 'https://script.google.com/macros/s/…/exec' })}${f('rsvp.deadline', 'آخر موعد للرد', { type: 'date' })}${f('rsvp.maxPlusOnes', 'أقصى عدد مرافقين (للروابط العامة)', { type: 'number', num: true, min: 0 })}`, 'بدون رابط يعمل النموذج بوضع تجريبي.') +
      card('طريقة الإعداد (٣ دقائق)', `<ol class="steps"><li>أنشئ Google Sheet جديد ← <b>الإضافات ← Apps Script</b>.</li><li>الصق الكود (زر النسخ بالأسفل) ثم <b>نشر ← تطبيق ويب</b> (تنفيذ كـ: أنا · الوصول: أي شخص).</li><li>انسخ رابط <code>/exec</code> والصقه أعلاه.</li></ol><button class="btn" data-act="gs">نسخ كود Apps Script</button>`);
  },
  checks() {
    const list = runChecks(D()), lv = { err: ['🔴', 'يجب إصلاحه'], warn: ['🟠', 'يُنصح'], info: ['🔵', 'ملاحظة'] };
    return card('فحص الجودة', list.length ? list.map((c) => `<div class="chk ${c.level}"><i>${lv[c.level][0]}</i><div><b>${c.area}</b><p>${esc(c.msg)}</p></div><button class="btn sm ghost" data-act="goto" data-k="${c.tab}">اذهب</button></div>`).join('') : '<p class="ok">🎉 كل شيء سليم — جاهز للنشر.</p>', 'يفحص النصوص والضيوف والروابط وتباين الألوان (WCAG).');
  },
  lab() {
    const d = D(), pk = labState();
    return card('مختبر الصور', `<p class="hint">يبني لك أوامر جاهزة لـ Midjourney / Nano Banana من <b>ألوان مشروعك</b>. ولّد الصور ثم ارفعها من «المظهر ← رسوماتك الخاصة».</p>
      <label class="f"><span>وصف المشهد (اتركه لاستخدام وصف الأجواء)</span><textarea data-lab="concept" rows="3" dir="ltr" placeholder="${esc(CONCEPTS[d.theme])}">${esc(pk.concept)}</textarea></label>
      <label class="f"><span>تفاصيل إضافية</span><input data-lab="extra" dir="ltr" value="${esc(pk.extra)}" placeholder="e.g. pampas grass, oud lanterns"></label>
      <p class="hint">الألوان: ${pk.pack.list}</p>`) +
      pk.pack.items.map((it) => `<section class="card"><h3>${it.title} <code>${it.file}</code></h3><textarea class="code" readonly rows="5" dir="ltr">${esc(it.prompt)}</textarea><button class="btn sm" data-act="cp" data-t="${esc(it.prompt)}">نسخ</button></section>`).join('') +
      card('أيقونات البرنامج', `<textarea class="code" readonly rows="4" dir="ltr">${esc(pk.pack.icons)}</textarea><button class="btn sm" data-act="cp" data-t="${esc(pk.pack.icons)}">نسخ</button>`) +
      card('بعد التوليد', `<ol class="steps">${pk.pack.post.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><button class="btn" data-act="cpall">نسخ كل الأوامر</button>`);
  },
  export() {
    const d = D();
    return card('معاينة الواتساب (OG)', `${f('og.title', 'العنوان', { ph: 'دعوة زفاف سارة وأحمد' })}${f('og.description', 'الوصف', { ph: 'تشرفونا بحضوركم · 24 أبريل' })}`) +
      card('الملفات', `<div class="btns"><button class="btn solid" data-act="zip">⬇️ حزمة الموقع (ZIP) — جاهزة للنشر</button><button class="btn" data-act="json">📄 ملف الدعوة (JSON)</button></div><p class="hint">الـZIP: موقع كامل + ملف الدعوة + صورة المعاينة + إعداد Vercel. ارفعه كما هو.</p>`) +
      card('بطاقات صور ثابتة', `<p class="hint">لمن يريد صورة جاهزة (ستوري/واتساب) بدل الدعوة التفاعلية.</p><div class="btns"><button class="btn" data-act="card" data-w="1080" data-h="1920">ستوري 1080×1920</button><button class="btn" data-act="card" data-w="1080" data-h="1080">مربع 1080×1080</button><button class="btn" data-act="card" data-w="1200" data-h="630">معاينة 1200×630</button></div>`) +
      card('النشر', `<ol class="steps"><li>صدّر الـZIP وفك ضغطه.</li><li>ارفعه على <b>Vercel / Netlify</b> (سحب وإفلات للمجلد).</li><li>رابط الدعوة: <code>https://دومينك/${esc(d.slug)}</code>${Object.keys(d.guests).length ? ' + <code>?g=الرمز</code>' : ''}</li><li>أرسل روابط الضيوف من تبويب «الضيوف».</li></ol>`);
  },
};
const lab = { concept: '', extra: '' };
function labState() {
  const d = D(), cols = Object.keys(d.palette).length ? ['paper', 'accent', 'gold', 'ink', 'ic1', 'ic2'].map((k) => d.palette[k] || THEME_DEFAULTS[d.theme][k]) : ['paper', 'accent', 'gold', 'ic1', 'ic2', 'ic4'].map((k) => THEME_DEFAULTS[d.theme][k]);
  return { ...lab, pack: promptPack({ theme: d.theme, palette: cols, concept: lab.concept, event: d.event, extra: lab.extra }) };
}
function renderPanel() { const p = $('#panel'), y = p.scrollTop; p.innerHTML = PANELS[S.tab](); p.scrollTop = y; if (S.tab === 'music') drawWave(); if (S.tab === 'hub') QRCode.toDataURL(`${cur().priv.base.replace(/\/$/, '')}/${D().slug}`, { margin: 1, width: 132 }).then((u) => { const i = $('#qrimg'); if (i) i.src = u; }).catch(() => {}); }

/* ------------------------------------------------------------------ editing (delegated) */
const TEMPLATES = { story: () => ({ title: { ar: '', en: '' }, text: { ar: '', en: '' } }), schedule: () => ({ time: '20:00', title: { ar: '', en: '' }, icon: 'toast' }), venues: () => ({ audience: 'all', name: { ar: '', en: '' }, address: { ar: '', en: '' }, mapsUrl: '', date: '' }) };
function commit(structural) { cur().updated = Date.now(); $('#saved').textContent = 'جارٍ الحفظ…'; saveDb(); push(); snapSoon(); renderRailSoon(); if (structural) renderPanel(); }
const renderRailSoon = debounce(renderRail, 300);
const token = () => { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(8))].map((x) => A[x % A.length]).join(''); };

function onInput(t) {
  const d = D();
  if (t.dataset.date) { // main datetime + offset
    const loc = t.dataset.date === 'main' ? t.value : localDate(d.date), off = t.dataset.date === 'offset' ? t.value : offsetOf(d.date);
    if (loc) d.date = `${loc}:00${off}`; return commit();
  }
  if (t.dataset.vdate != null) { d.venues[t.dataset.vdate].date = t.value ? `${t.value}:00${offsetOf(d.date)}` : ''; return commit(); }
  if (t.dataset.lang) { const set_ = new Set(d.lang); t.checked ? set_.add(t.dataset.lang) : set_.delete(t.dataset.lang); if (!set_.size) { t.checked = true; return toast('اختر لغة واحدة على الأقل', 'err'); } d.lang = ['ar', 'en'].filter((l) => set_.has(l)); if (!d.lang.includes(d.defaultLang)) d.defaultLang = d.lang[0]; return commit(true); }
  if (t.dataset.pal) { d.palette[t.dataset.pal] = t.value; t.closest('.sw').classList.add('mod'); $('code', t.closest('.sw')).textContent = t.value; return commit(); }
  if (t.dataset.font) { if (t.value) d.fonts[t.dataset.font] = t.value; else delete d.fonts[t.dataset.font]; return commit(); }
  if (t.dataset.sec) { const on = new Set(d.sections); t.checked ? d.sections.push(t.dataset.sec) : (d.sections = d.sections.filter((k) => k !== t.dataset.sec)); return commit(true); }
  if (t.dataset.priv) { cur().priv[t.dataset.priv] = t.value; return saveDb(); }
  if (t.dataset.lab) { lab[t.dataset.lab] = t.value; return; }
  if (t.dataset.ns) { const k = t.dataset.ns; d.nameStyle[k] = t.type === 'checkbox' ? t.checked : Number(t.value); const o = t.parentElement.querySelector('[data-out]'); if (o) { const v = +t.value; o.textContent = k === 'kashida' ? ['بدون', 'خفيف', 'متوسط', 'كامل'][v] : k === 'scale' ? `${Math.round(v * 100)}٪` : k === 'spacing' ? `${v.toFixed(2)}em` : `${v}°`; } commit(); if (S.tab === 'letters') { const pvEl = $('.lpv'); if (pvEl) { pvEl.outerHTML = PANELS.letters().match(/<div class="lpv"[\s\S]*?<\/div><\/div>/)[0]; } } return; }
  if (t.dataset.vid) { S.vid[t.dataset.vid] = t.type === 'checkbox' ? t.checked : t.value; return; }
  if (t.dataset.biz) { const b = (cur().priv.biz ||= clone(DEFAULT_BIZ)); b[t.dataset.biz] = t.value; return saveDb(); }
  if (t.dataset.bizlist) { const b = (cur().priv.biz ||= clone(DEFAULT_BIZ)), k = t.dataset.bizlist, rows = t.value.split('\n').map((x) => x.trim()).filter(Boolean); b[k] = k === 'steps' ? rows : rows.map((r) => { const [a1, a2] = r.split('|').map((x) => x.trim()); return k === 'faq' ? { q: a1, a: a2 || '' } : { n: a1, p: a2 || '' }; }); S.slides = null; return saveDb(); }
  if (t.dataset.done) { cur().priv.done ||= {}; cur().priv.done[t.dataset.done] = t.checked; saveDb(); return renderPanel(); }
  if (t.dataset.syn || t.dataset.mc) {
    const grp = t.dataset.syn ? d.synth : d.musicCfg, k = t.dataset.syn || t.dataset.mc;
    grp[k] = t.type === 'checkbox' ? t.checked : t.tagName === 'SELECT' || t.type === 'range' ? Number(t.value) : t.value;
    const o = t.parentElement.querySelector('[data-out]'); if (o) o.textContent = k === 'tempo' ? `×${(+t.value).toFixed(2)}` : k === 'fade' ? `${(+t.value).toFixed(1)}s` : k === 'start' ? `${Math.round(t.value)}s` : `${Math.round(t.value * 100)}٪`;
    commit(); drawWave(); return reAudio();
  }
  if (t.dataset.mo) { d.motion ||= {}; const k = t.dataset.mo; if (k === 'idle') d.motion.idle = t.checked; else { d.motion[k] = Number(t.value); const o = t.parentElement.querySelector('[data-out]'); if (o) o.textContent = k === 'speed' ? `×${(+t.value).toFixed(2)}` : `${Math.round(t.value * 100)}٪`; } return commit(); }
  if (t.dataset.g) { const g = d.guests[t.dataset.g]; g[t.dataset.f] = t.dataset.f === 'seats' ? Math.max(1, parseInt(t.value, 10) || 1) : t.value; return commit(); }
  if (t.dataset.gp) { cur().priv.phones[t.dataset.gp] = t.value; return saveDb(); }
  if (t.dataset.path) {
    let v = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.num) v = Number(v) || 0;
    if (t.dataset.path === 'theme') { d.palette = {}; d.fonts = {}; set(d, 'theme', v); return commit(true); }
    if (t.dataset.path === 'slug') v = v.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    set(d, t.dataset.path, v); const struct = t.dataset.path === 'event' || t.dataset.path.endsWith('.icon'); return commit(struct);
  }
}
$('#panel').addEventListener('input', (e) => { if (e.target.type !== 'file') onInput(e.target); });
$('#panel').addEventListener('change', async (e) => {
  const t = e.target; if (t.dataset.mfile != null && t.files[0]) return uploadMusic(t.files[0]);
  if (t.dataset.dl) { S.pl[t.dataset.dl] = t.value; return renderPanel(); }
  if (t.dataset.slot && t.files[0]) {
    const slot = SLOTS.find((s) => s.id === t.dataset.slot);
    try { D().assets[slot.id] = await shrink(t.files[0], slot.w); commit(true); toast('تم رفع الصورة ✓'); } catch { toast('تعذّر قراءة الصورة', 'err'); }
  }
});
async function shrink(file, maxW) {
  const bmp = await createImageBitmap(file), s = Math.min(1, maxW / bmp.width), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const webp = c.toDataURL('image/webp', 0.82); return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
}
const swap = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
$('#panel').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, d = D(), l = b.dataset.list, i = Number(b.dataset.i), k = b.dataset.k;
  if (a === 'add') { d[l].push(TEMPLATES[l]()); commit(true); }
  else if (a === 'del') { d[l].splice(i, 1); commit(true); } else if (a === 'up') { swap(d[l], i, i - 1); commit(true); } else if (a === 'down') { swap(d[l], i, i + 1); commit(true); }
  else if (a === 'pal') { d.palette = clone(PALETTES[i].v); commit(true); }
  else if (a === 'palreset') { delete d.palette[k]; commit(true); } else if (a === 'slotreset') { delete d.assets[k]; commit(true); }
  else if (a === 'secup' || a === 'secdown') { const j = d.sections.indexOf(k); swap(d.sections, j, a === 'secup' ? j - 1 : j + 1); commit(true); }
  else if (a === 'lfont') { d.fonts[k] = b.dataset.v; commit(true); }
  else if (a === 'nslayout') { d.nameStyle.layout = k; commit(true); }
  else if (a === 'vopt') { S.vid[k] = k === 'seconds' ? +b.dataset.v : b.dataset.v; renderPanel(); }
  else if (a === 'vdl') download(`${d.slug}-video.${S.vid.res.ext}`, S.vid.res.blob);
  else if (a === 'vmake') {
    const v = S.vid; v.busy = true; v.p = 0; v.res = null; renderPanel();
    try {
      const out = await renderVideo(d, { lang: S.plang, seconds: v.seconds, ratio: v.ratio, music: v.music, cta: v.cta, musicUrl: d.musicCfg.source === 'file' ? S.mus?.url || '' : '', onProgress: (p) => { v.p = p; const i = $('#panel .bar i'); if (i) i.style.width = p * 100 + '%'; const bt = $('[data-act=vmake]'); if (bt) bt.textContent = `جارٍ التسجيل… ${Math.round(p * 100)}٪`; } });
      v.res = { ...out, url: URL.createObjectURL(out.blob), size: out.blob.size }; toast('الفيديو جاهز ✓');
    } catch (err) { toast('تعذّر إنشاء الفيديو: ' + err.message, 'err'); }
    v.busy = false; renderPanel();
  }
  else if (a === 'bizrender') {
    b.disabled = true; b.textContent = 'جارٍ الرسم…'; const biz = cur().priv.biz; S.slides = {}; S.slideBlobs = {};
    for (const [kk] of SLIDES) { const blob = await renderSlide(kk, biz, d); S.slideBlobs[kk] = blob; S.slides[kk] = URL.createObjectURL(blob); }
    renderPanel(); toast('جاهزة ✓');
  }
  else if (a === 'bizzip') {
    const { zipSync, strToU8 } = await import('fflate'), out = {}; for (const [kk, n] of SLIDES) out[`${SLIDES.findIndex((x) => x[0] === kk) + 1}-${kk}.png`] = new Uint8Array(await S.slideBlobs[kk].arrayBuffer());
    const kit = copyKit(cur().priv.biz, d); out['captions.txt'] = strToU8(kit.captions.join('\n\n----------\n\n') + '\n\n' + kit.hooks.join('\n'));
    download(`${d.slug}-marketing.zip`, new Blob([zipSync(out)], { type: 'application/zip' }));
  }
  else if (a === 'gen-new') { S.gen.seed = Math.floor(Math.random() * 1e6); renderPanel(); }
  else if (a === 'lock') { S.gen.lock[k] = !S.gen.lock[k]; renderPanel(); }
  else if (a === 'gen-apply') { applyConcept(d, S.gal[i], S.gen.lock); commit(true); push({ reset: true, envelope: true }); toast('طُبّق التصميم ✓ — يمكنك التراجع ↶'); }
  else if (a === 'tweak') { tweak(d, k); commit(true); toast('تم التحسين ✓'); }
  else if (a === 'idea-new') { S.idea = Math.floor(Math.random() * 1e6); renderPanel(); }
  else if (a === 'idea-open') { const o = S.ip.openings[i]; d.kicker = { ar: o[0], en: o[1] }; commit(true); toast('وُضعت العبارة ✓'); }
  else if (a === 'idea-add') { const o = S.ip.surprises[i]; d.schedule.push({ time: o[2], title: { ar: o[0], en: o[1] }, icon: o[3] }); d.schedule.sort((x, y) => x.time.localeCompare(y.time)); commit(true); toast('أُضيفت للبرنامج ✓'); }
  else if (a === 'present') present(k || 'phone');
  else if (a === 'musrc') { if (k === 'file') { d.musicCfg.source = 'file'; if (!S.mus?.url) d.musicCfg.source = 'file'; } else d.musicCfg.source = 'synth'; commit(true); previewAudio(); }
  else if (a === 'mumood') { d.synth.mood = k; commit(true); previewAudio(); }
  else if (a === 'mushuffle') { d.synth.seed = Math.floor(Math.random() * 1e6); commit(); if (!S.aud?.playing) toggleAudio(); else previewAudio(); }
  else if (a === 'mupreview') toggleAudio();
  else if (a === 'mudel') { await delMusic(cur().id); S.mus = { id: cur().id }; d.musicCfg.source = 'synth'; d.music = ''; commit(true); toast('حُذف الملف'); }
  else if (a === 'fix') { S.rev[i]?.fix.apply(d); commit(true); toast('طُبّق الإصلاح ✓'); }
  else if (a === 'dir') { applyDirection(d, rankDirections(d).find((x) => x.id === k)); commit(true); toast('طُبّق الاتجاه الفني ✓'); }
  else if (a === 'tone') { S.tone = k; renderPanel(); }
  else if (a === 'plscheme') { S.pl.scheme = k; renderPanel(); } else if (a === 'plmood') { S.pl.mood = k; renderPanel(); }
  else if (a === 'plapply') { d.palette = buildPalette(S.pl.color, S.pl.scheme, S.pl.mood); commit(true); toast('طُبّقت اللوحة ✓'); }
  else if (a === 'mopreset') { d.motion = { ...(d.motion || {}), preset: k }; commit(true); push({ reset: true, envelope: true }); }
  else if (a === 'replay') push({ reset: true, envelope: true });
  else if (a === 'replayhero') ifr.contentWindow.postMessage({ type: 'invite:hero' }, '*');
  else if (a === 'goto') { S.tab = k; renderRail(); renderPanel(); }
  else if (a === 'gadd') { d.guests[token()] = { name: 'ضيف جديد', seats: 1, audience: 'all' }; commit(true); }
  else if (a === 'gdel') { delete d.guests[k]; delete cur().priv.phones[k]; commit(true); }
  else if (a === 'gcopy') copy(`${cur().priv.base.replace(/\/$/, '')}/${d.slug}?g=${k}`);
  else if (a === 'gview') { S.ptoken = k; renderTools(); push({ reset: true, envelope: true }); toast('المعاينة كالضيف: ' + d.guests[k].name); }
  else if (a === 'gbulk') {
    const rows = $('#bulk').value.split('\n').map((x) => x.trim()).filter(Boolean); let n = 0;
    for (const line of rows) { const [name, seats, aud, phone] = line.split(/[,\t;،]/).map((x) => x.trim()); if (!name) continue; const t = token(); d.guests[t] = { name, seats: Math.max(1, parseInt(seats, 10) || 1), audience: ['women', 'men', 'all'].includes(aud) ? aud : 'all' }; if (phone) cur().priv.phones[t] = phone.replace(/\D/g, ''); n++; }
    commit(true); toast(`أُضيف ${n} ضيف ✓`);
  }
  else if (a === 'gcsv') {
    const q = (v) => `"${String(v).replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`, pv = cur().priv;
    const csv = ['name,seats,audience,phone,token,link', ...Object.entries(d.guests).map(([t, g]) => [g.name, g.seats, g.audience, pv.phones[t] || '', t, `${pv.base.replace(/\/$/, '')}/${d.slug}?g=${t}`].map(q).join(','))].join('\r\n');
    download(`${d.slug}-guests.csv`, new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); showText('CSV الضيوف', csv);
  }
  else if (a === 'gjson') copy(JSON.stringify(d.guests, null, 2), 'تم نسخ JSON الضيوف ✓');
  else if (a === 'gs') { const code = await (await fetch(BASE + 'apps-script/Code.gs').catch(() => ({ text: async () => '' }))).text(); showText('كود Apps Script', code || '// الملف apps-script/Code.gs موجود في المستودع'); }
  else if (a === 'cp') copy(b.dataset.t);
  else if (a === 'cpall') copy(labState().pack.items.map((x) => `# ${x.file} — ${x.title}\n${x.prompt}`).join('\n\n') + `\n\n# icons\n${labState().pack.icons}`, 'تم نسخ كل الأوامر ✓');
  else if (a === 'json') { const { json } = publishable(await materialize(cur())), txt = JSON.stringify(json, null, 2); download(`${d.slug}.json`, new Blob([txt], { type: 'application/json' })); showText(`${d.slug}.json — ضعه في public/data/`, txt); }
  else if (a === 'zip') { if (!slugOk(d.slug)) return toast('اسم الرابط (slug) غير صالح', 'err'); b.disabled = true; b.textContent = 'جارٍ التجهيز…'; try { const blob = await exportSite(await materialize(cur())); download(`${d.slug}-site.zip`, blob); toast('تم تجهيز الحزمة ✓'); modal('تم تجهيز الحزمة', `<p>إذا لم يبدأ التنزيل تلقائياً (بعض الواجهات المدمجة تمنعه) فشغّل الاستيديو من موقعك أو من <code>npm run dev</code>.</p>`); } catch (err) { modal('تعذّر التصدير', `<p>${esc(err.message)}</p>`); } b.disabled = false; b.textContent = '⬇️ حزمة الموقع (ZIP) — جاهزة للنشر'; }
  else if (a === 'card') { const w = +b.dataset.w, h = +b.dataset.h, blob = await renderCard((await materialize(cur())).data, S.plang, w, h), url = URL.createObjectURL(blob); download(`${d.slug}-${w}x${h}.png`, blob); modal(`بطاقة ${w}×${h}`, `<img class="cardimg" src="${url}" alt="بطاقة"><p class="hint">إن لم يبدأ التنزيل: اضغط مطولاً على الصورة واحفظها.</p>`); }
});
function showText(title, text) { modal(title, `<textarea class="code" rows="14" readonly dir="ltr">${esc(text)}</textarea><button class="btn" data-c>نسخ</button>`, (m) => $('[data-c]', m).addEventListener('click', () => copy(text))); }
$('#panel').addEventListener('input', debounce((e) => { if (e.target.dataset.lab) renderPanelKeepFocus(e.target); }, 500));
function renderPanelKeepFocus(el) { const key = el.dataset.lab, pos = el.selectionStart; renderPanel(); const n = $(`[data-lab=${key}]`); n?.focus(); n?.setSelectionRange?.(pos, pos); }


/* ------------------------------------------------------------------ personal music */
const ac = () => (S.ac ||= new (window.AudioContext || window.webkitAudioContext)());
async function loadMus(id) {
  S.mus = { id, loading: true }; const m = await getMusic(id);
  if (!m) { S.mus = { id }; return; }
  const url = URL.createObjectURL(m.blob); let dur = 0, peaks = [];
  try { const buf = await ac().decodeAudioData(await m.blob.arrayBuffer()), ch = buf.getChannelData(0), n = 160, step = Math.floor(ch.length / n); dur = buf.duration; for (let i = 0; i < n; i++) { let mx = 0; for (let j = 0; j < step; j += 64) mx = Math.max(mx, Math.abs(ch[i * step + j] || 0)); peaks.push(mx); } } catch { /* undecodable */ }
  S.mus = { id, url, name: m.name, size: m.blob.size, dur, peaks };
  if (S.tab === 'music') renderPanel(); push();
}
async function uploadMusic(file) {
  if (file.size > 10 * 1048576) return toast('الملف أكبر من ١٠ ميجابايت — اضغطه أولاً', 'err');
  const id = cur().id, ok = await putMusic(id, file, file.name); if (!ok) toast('تعذّر الحفظ الدائم (التخزين محجوب) — الملف سيبقى حتى إغلاق الصفحة', 'err');
  const d = D(); d.musicCfg = { ...d.musicCfg, source: 'file', start: 0 }; d.music = `audio/${d.slug}.${(file.name.split('.').pop() || 'mp3').toLowerCase()}`;
  await loadMus(id); commit(true); toast('تم رفع الموسيقى ✓');
}
function drawWave() {
  const cv = $('#wave'); if (!cv || !S.mus?.peaks?.length) return; const x = cv.getContext('2d'), W = cv.width, H = cv.height, pk = S.mus.peaks, st = D().musicCfg.start || 0, dur = S.mus.dur || 1;
  x.clearRect(0, 0, W, H); const bw = W / pk.length;
  pk.forEach((v, i) => { const h = Math.max(2, v * H * 0.95), on = (i / pk.length) * dur >= st; x.fillStyle = on ? '#d9b86a' : '#4a4e66'; x.fillRect(i * bw + 1, (H - h) / 2, Math.max(1, bw - 2), h); });
  x.fillStyle = '#fff'; x.fillRect((st / dur) * W - 1, 0, 2, H);
}
const previewData = () => { const d = clone(D()); if (d.musicCfg.source === 'file' && S.mus?.url) d.music = S.mus.url; return d; };
function previewAudio() { if (!S.aud) return; const [src, cfg] = audioFor(previewData(), BASE); return S.aud.configure(src, cfg); }
const reAudio = debounce(() => { if (S.aud?.playing) previewAudio(); }, 250);
async function toggleAudio() {
  const [src, cfg] = audioFor(previewData(), BASE);
  if (!S.aud) S.aud = createAudio(src, cfg); else await S.aud.configure(src, cfg);
  await S.aud.toggle(); if (S.tab === 'music') renderPanel();
}
document.addEventListener('click', (e) => { const c = e.target.closest?.('#wave'); if (!c || !S.mus?.dur) return; const r = c.getBoundingClientRect(), d = D(); d.musicCfg.start = Math.max(0, Math.round(((e.clientX - r.left) / r.width) * S.mus.dur)); commit(true); });

/* ------------------------------------------------------------------ presentation mode */
function present(kind = 'phone') {
  document.getElementById('present')?.remove();
  const el = document.createElement('div'); el.id = 'present'; let dev = kind;
  const [w0, h0] = DEVICES[dev];
  el.innerHTML = `<div class="pbar"><b>وضع العرض</b><div class="seg">${['phone', 'tablet', 'desk'].map((k) => `<button data-d="${k}" class="${dev === k ? 'on' : ''}">${DEVICES[k][2]}</button>`).join('')}</div><button class="btn sm" data-r>↻ من البداية</button><button class="btn sm ghost" data-x>✕ إغلاق (Esc)</button></div><div class="pstage"><div class="pdev"><iframe title="عرض" allow="autoplay"></iframe></div></div>`;
  document.body.append(el);
  const f = $('iframe', el), dv = $('.pdev', el), stage = $('.pstage', el);
  const fitP = () => { const [w, h] = DEVICES[dev], s = Math.min(1, (stage.clientWidth - 30) / (w + 20), (stage.clientHeight - 30) / (h + 20)) || 1; dv.style.cssText = `width:${w}px;height:${h}px;transform:scale(${s});margin:${((h + 20) * (s - 1)) / 2}px ${((w + 20) * (s - 1)) / 2}px`; };
  const send = () => { const d = resolveRefs(clone(D()), cur().id); if (d.musicCfg.source === 'file' && S.mus?.url) d.music = S.mus.url; f.contentWindow.postMessage({ type: 'invite:set', data: d, token: S.ptoken && d.guests[S.ptoken] ? S.ptoken : null, lang: d.lang.includes(S.plang) ? S.plang : d.defaultLang, opts: { reset: true, envelope: true } }, '*'); };
  const onMsg = (e) => { if (e.source === f.contentWindow && e.data?.type === 'invite:ready') send(); };
  const close = () => { removeEventListener('message', onMsg); removeEventListener('keydown', onKey); removeEventListener('resize', fitP); el.remove(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('message', onMsg); addEventListener('keydown', onKey); addEventListener('resize', fitP);
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x != null) close(); if (b.dataset.r != null) send(); if (b.dataset.d) { dev = b.dataset.d; $$('[data-d]', el).forEach((x) => x.classList.toggle('on', x === b)); fitP(); } });
  f.src = BASE + engineUrl(); fitP();
}

/* ------------------------------------------------------------------ art wizard bridge */
async function preloadArt(pid) { try { await Art.preload(pid); } catch { /* storage unavailable: art simply stays empty */ } }
const artCtx = {
  cur, D, BASE, esc, toast, copy, commit, saveDb, download, tweak, present,
  rerender: () => renderPanel(), push: (o) => push(o), renderPanel: () => { if (S.tab === 'art') renderPanel(); },
  projectData: (pid) => db.projects.find((p) => p.id === pid).data,
  projectPriv: (pid) => db.projects.find((p) => p.id === pid).priv,
  createProject: async (theme, name) => { const p = newProject(starter('wedding', theme), name); db.projects.push(p); return p; },
  afterSwitch: async (pid) => { db.current = pid; S.hist = []; S.hi = -1; Art.reset(); Film.reset(); await preloadArt(pid); fullRefresh(); snap(true); saveDb(); },
};

/* ------------------------------------------------------------------ preview */
const ifr = $('#preview');
function loadPreview() { S.ready = false; ifr.src = BASE + engineUrl(); }
addEventListener('message', (e) => {
  if (e.source !== ifr.contentWindow) return;
  if (e.data?.type === 'invite:ready') { S.ready = true; push({ reset: true, envelope: S.envelope !== false }); }
});
const push = debounce((opts = {}) => {
  if (!S.ready || !cur()) return; const d = resolveRefs(clone(D()), cur().id);
  if (S.mus?.id !== cur().id) loadMus(cur().id); else if (d.musicCfg.source === 'file' && S.mus.url) d.music = S.mus.url;
  const lang = d.lang.includes(S.plang) ? S.plang : d.defaultLang;
  ifr.contentWindow.postMessage({ type: 'invite:set', data: d, token: S.ptoken && d.guests[S.ptoken] ? S.ptoken : null, lang, opts }, '*');
}, 120);
function renderTools() {
  const d = D(), guests = Object.entries(d.guests);
  $('#tools').innerHTML = `<div class="seg">${['ar', 'en'].filter((l) => d.lang.includes(l)).map((l) => `<button data-pl="${l}" class="${S.plang === l ? 'on' : ''}">${l === 'ar' ? 'عربي' : 'EN'}</button>`).join('')}</div>
  <select data-tool="device" aria-label="الجهاز">${Object.entries(DEVICES).map(([k, v]) => `<option value="${k}" ${S.device === k ? 'selected' : ''}>${v[2]} ${v[0]}×${v[1]}</option>`).join('')}</select>
  <select data-tool="guest" aria-label="الضيف"><option value="">بدون ضيف (رابط عام)</option>${guests.map(([t, g]) => `<option value="${t}" ${S.ptoken === t ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>
  <button class="btn sm" data-tool="replay">↻ إعادة فتح الظرف</button><button class="btn sm ghost" data-tool="skip">⏭ تخطّي الظرف</button>
  <div class="jump">${[['.hero', 'الغلاف'], ['.count', 'العدّاد'], ['.story', 'القصة'], ['.day', 'اليوم'], ['.celeb', 'القاعة'], ['.rsvp', 'الرد']].map(([s, n]) => `<button data-jump="${s}">${n}</button>`).join('')}</div>`;
  fit();
}
$('#tools').addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pl) { S.plang = t.dataset.pl; renderTools(); push(); }
  if (t.dataset.tool === 'replay') push({ reset: true, envelope: true });
  if (t.dataset.tool === 'skip') push({ reset: true, envelope: false });
  if (t.dataset.jump) ifr.contentWindow.postMessage({ type: 'invite:scroll', sel: t.dataset.jump }, '*');
});
$('#tools').addEventListener('change', (e) => { const t = e.target; if (t.dataset.tool === 'device') { S.device = t.value; fit(); } if (t.dataset.tool === 'guest') { S.ptoken = t.value; push({ reset: true, envelope: true }); } });
function fit() {
  const [w, h] = DEVICES[S.device], wrap = $('#devWrap'), aw = wrap.clientWidth - 24, ah = wrap.clientHeight - 24, s = Math.min(1, aw / (w + 20), ah / (h + 20)) || 1, dv = $('#device');
  dv.style.cssText = `width:${w}px;height:${h}px;transform:scale(${s});margin:${((h + 20) * (s - 1)) / 2}px ${((w + 20) * (s - 1)) / 2}px`;
}
new ResizeObserver(fit).observe($('#devWrap'));
function mobile(which) { document.body.dataset.m = which; document.querySelectorAll('#mtabs button').forEach((b) => b.classList.toggle('on', b.dataset.m === which)); requestAnimationFrame(fit); }
$('#mtabs').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) mobile(b.dataset.m); });
mobile('panel');

boot().catch((e) => { console.error(e); toast('تعذّر تشغيل الاستيديو: ' + e.message, 'err'); });
