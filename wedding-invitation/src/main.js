import './style.css';
import { mountEnvelope } from './envelope.js';
import { createAudio, audioFor } from './lib/audio.js';
import { ui } from './i18n.js';
import { THEMES, BASE, setAssets } from './themes.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@400;700&family=Reem+Kufi:wght@400;600&family=Amiri:ital,wght@0,400;0,700;1,400&family=Lalezar&family=Katibeh&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&family=Tajawal:wght@300;400;500&family=Noto+Naskh+Arabic:wght@400;500&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,500&family=Playfair+Display:ital,wght@0,500;1,500&family=Great+Vibes&family=Italiana&family=Cinzel:wght@500&family=EB+Garamond:wght@400;500&family=Aref+Ruqaa+Ink&family=Mirza&family=Gulzar&family=Lateef&family=Scheherazade+New&family=Rakkas&family=Jomhuria&family=Vibes&family=Blaka&family=El+Messiri&family=Kufam&family=Parisienne&family=Allura&family=Pinyon+Script&family=Bodoni+Moda:ital@0;1&display=swap';
const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONTS, media: 'print' });
link.onload = () => (link.media = 'all');
document.head.append(link); // non-blocking: text paints with fallbacks, then swaps

const params = new URLSearchParams(location.search);
const STUDIO = location.hash === '#studio';
const seg = location.pathname.split('/').filter(Boolean)[0];
const hashSlug = /^#[a-z0-9-]+$/.test(location.hash) && !STUDIO ? location.hash.slice(1) : '';
const metaSlug = document.querySelector('meta[name=invite-slug]')?.content;
const slug = params.get('invite') || metaSlug || (BASE === '/' && seg && !seg.includes('.') ? seg : hashSlug || 'sara-ahmad');

const tzOf = (iso) => {
  const m = /([+-])(\d\d):(\d\d)$/.exec(iso || '');
  if (!m || m[3] !== '00') return undefined;
  return `Etc/GMT${m[1] === '+' ? '-' : '+'}${Number(m[2])}`;
};
const PAL = { paper: '--paper', paper2: '--paper2', ink: '--ink', inkSoft: '--ink-soft', accent: '--accent', gold: '--gold', sage: '--sage', heroInk: '--hero-ink', heroShadow: '--hero-shadow', dark: '--dark', darkInk: '--dark-ink', ic1: '--ic1', ic2: '--ic2', ic3: '--ic3', ic4: '--ic4', envA: '--env-a', envB: '--env-b' };
const FONT_VARS = { namesAr: ['--f-ar-names', "'Noto Naskh Arabic', serif"], bodyAr: ['--f-ar', "'Noto Naskh Arabic', system-ui, sans-serif"], namesEn: ['--f-en-d', "'Times New Roman', serif"], bodyEn: ['--f-en', 'Georgia, serif'] };

/** theme → document: palette, fonts, custom artwork, <title> */
function applyTheme(data) {
  const html = document.documentElement, targets = [html.style, document.body.style]; // body too: [data-theme] blocks also match <body> and would shadow html-level overrides
  const setP = (k, v) => targets.forEach((st) => st.setProperty(k, v));
  [...Object.values(PAL), ...Object.values(FONT_VARS).map((v) => v[0]), '--names-font'].forEach((p) => targets.forEach((st) => st.removeProperty(p)));
  html.dataset.theme = data.theme; document.body.dataset.theme = data.theme;
  for (const [k, v] of Object.entries(data.palette || {})) if (PAL[k] && v) setP(PAL[k], v);
  for (const [k, v] of Object.entries(data.fonts || {})) if (FONT_VARS[k] && v) setP(FONT_VARS[k][0], `'${v}', ${FONT_VARS[k][1]}`);
  if (data.fonts?.namesAr) setP('--names-font', data.fonts.namesAr);
  setAssets(data.assets);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', data.palette?.paper || (THEMES[data.theme] || THEMES.mediterranean).meta);
  if (data.og?.title) document.title = data.og.title;
}

const S = { data: null, lang: 'ar', token: null, guest: null, audio: null, envelope: null, app: null, started: false, appModule: null };
const envRoot = document.getElementById('envelope-root'), appRoot = document.getElementById('app');
const html = document.documentElement;
const applyLang = () => { html.lang = S.lang; html.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; if (!STUDIO) localStorage.setItem('lang:' + S.data.slug, S.lang); };
const nextLang = () => (S.data.lang.length > 1 ? (S.lang === 'ar' ? 'en' : 'ar') : S.lang);

function prepare(data, token, lang) {
  data.tz = tzOf(data.date); data.lang = data.lang?.length ? data.lang : ['ar'];
  S.data = data; S.token = token || null;
  S.guest = token && data.guests?.[token] ? { ...data.guests[token] } : null;
  S.lang = data.lang.includes(lang) ? lang : data.defaultLang || 'ar';
  applyTheme(data); applyLang();
}
function showEnvelope() {
  html.classList.add('locked');
  S.envelope = mountEnvelope(envRoot, { data: S.data, lang: S.lang, guest: S.guest, onLang: () => { S.lang = nextLang(); applyLang(); showEnvelope(); } });
}
async function makeApp() {
  const m = await (S.appModule ||= import('./app.js'));
  const onLang = () => { S.lang = nextLang(); applyLang(); S.app.setLang(S.lang); };
  return (S.app = m.createApp({ data: S.data, lang: S.lang, guest: S.guest, token: S.token, audio: S.audio, root: appRoot, onLang }));
}
async function openInvite() {
  if (S.started) return; S.started = true;
  S.audio.rustle(); S.audio.start(); // inside the tap gesture → unlocks audio
  const a = await makeApp(); a.mount();
  await S.envelope.open();
  a.lock(false);
  const hide = S.envelope.dismiss();
  a.playHero(); await hide;
}
envRoot.addEventListener('env:open', openInvite);

async function boot() {
  const res = await fetch(`${BASE}data/${slug}.json`);
  if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error('not found');
  const data = await res.json();
  let token = new URLSearchParams(location.search).get('g');
  if (!token && BASE !== '/' && !metaSlug) token = Object.keys(data.guests || {})[0] || null; // demo greeting in preview builds
  prepare(data, token, (data.lang || ['ar']).includes(params.get('lang')) ? params.get('lang') : localStorage.getItem('lang:' + slug) || data.defaultLang);
  S.audio = createAudio(...audioFor(data, BASE));
  S.appModule = import('./app.js'); // loads while the guest looks at the envelope
  showEnvelope();
}

/* ---------------- Studio live-preview protocol (iframe, #studio) ---------------- */
function studioMode() {
  S.audio = createAudio(null, { source: 'synth' }); let audioSig = '';
  const syncAudio = (d) => { const [src, cfg] = audioFor(d, BASE), sig = JSON.stringify([src, cfg]); if (sig !== audioSig) { audioSig = sig; S.audio.configure(src, cfg); } };
  addEventListener('message', async (e) => {
    if (e.source !== parent) return;
    const m = e.data || {};
    if (m.type === 'invite:set') {
      const first = !S.data, opts = m.opts || {}; syncAudio(m.data);
      if (first || opts.reset) {
        S.app?.destroy(); S.app = null; S.started = false; envRoot.innerHTML = ''; if (!document.getElementById('envelope-root')) document.body.prepend(envRoot);
        prepare(m.data, m.token, m.lang); S.appModule = import('./app.js');
        if (opts.envelope === false) { S.started = true; html.classList.remove('locked'); const a = await makeApp(); a.mount(); a.playHero().progress(1); }
        else showEnvelope();
      } else if (S.app) {
        prepare(m.data, m.token, m.lang);
        S.app.update(m.data, { guest: S.guest, token: S.token, lang: S.lang });
      } else { prepare(m.data, m.token, m.lang); showEnvelope(); }
    } else if (m.type === 'invite:scroll') S.app?.scrollTo(m.sel);
    else if (m.type === 'invite:hero') S.app?.replayHero();
    else if (m.type === 'invite:open') openInvite();
  });
  parent.postMessage({ type: 'invite:ready' }, '*');
}

(STUDIO ? Promise.resolve().then(studioMode) : boot()).catch((e) => {
  console.error(e);
  appRoot.innerHTML = `<div class="notfound"><h1>💌</h1><p>الدعوة غير متوفرة · Invitation not found</p></div>`;
  html.classList.remove('locked');
});
