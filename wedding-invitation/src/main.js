import './style.css';
import { mountEnvelope } from './envelope.js';
import { createAudio } from './lib/audio.js';
import { UI } from './i18n.js';
import { THEMES, BASE } from './themes.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@400;700&family=Reem+Kufi:wght@400;600&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&family=Noto+Naskh+Arabic:wght@400;500&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,500&family=EB+Garamond:wght@400;500&display=swap';
const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONTS, media: 'print' });
link.onload = () => (link.media = 'all');
document.head.append(link); // non-blocking: text paints with fallbacks, then swaps

const params = new URLSearchParams(location.search);
const seg = location.pathname.split('/').filter(Boolean)[0];
// Static hosts that can't rewrite paths (e.g. artifact previews) select the invitation via #slug
const hashSlug = /^#[a-z0-9-]+$/.test(location.hash) ? location.hash.slice(1) : '';
const slug = params.get('invite') || (BASE === '/' && seg && !seg.includes('.') ? seg : hashSlug || 'sara-ahmad');
let token = params.get('g');

const tzOf = (iso) => {
  const m = /([+-])(\d\d):(\d\d)$/.exec(iso);
  if (!m || m[3] !== '00') return undefined;
  return `Etc/GMT${m[1] === '+' ? '-' : '+'}${Number(m[2])}`;
};

async function boot() {
  const res = await fetch(`${BASE}data/${slug}.json`);
  if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error('not found');
  const data = await res.json();
  data.tz = tzOf(data.date);
  if (!token && BASE !== '/') token = Object.keys(data.guests || {})[0] || null; // demo greeting in preview builds
  const guest = token && data.guests?.[token] ? { ...data.guests[token] } : null;
  let lang = (data.lang || ['ar']).includes(params.get('lang')) ? params.get('lang') : localStorage.getItem('lang:' + slug) || data.defaultLang || 'ar';
  const html = document.documentElement;
  const applyLang = () => { html.lang = lang; html.dir = lang === 'ar' ? 'rtl' : 'ltr'; localStorage.setItem('lang:' + slug, lang); };
  html.dataset.theme = data.theme; document.body.dataset.theme = data.theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEMES[data.theme].meta);
  applyLang();
  html.classList.add('locked');
  document.title = data.og?.title || document.title;

  const audio = createAudio(BASE + (data.music || 'audio/track.mp3').replace(/^\//, ''));
  const envRoot = document.getElementById('envelope-root'), appRoot = document.getElementById('app');
  const next = () => (data.lang.length > 1 ? (lang === 'ar' ? 'en' : 'ar') : lang);
  let envelope, app;

  // Heavy bundle (ScrollTrigger, Lenis, sections) loads while the guest looks at the envelope.
  const appModule = import('./app.js');
  const build = () => {
    const onLang = () => { lang = next(); applyLang(); app.setLang(lang); };
    return appModule.then((m) => (app = m.createApp({ data, lang, guest, token, audio, root: appRoot, onLang })));
  };
  const showEnvelope = () => {
    envelope = mountEnvelope(envRoot, { data, lang, guest, onLang: () => { lang = next(); applyLang(); showEnvelope(); } });
  };
  showEnvelope();

  let started = false;
  envRoot.addEventListener('env:open', async () => {
    if (started) return; started = true;
    audio.rustle(); audio.start(); // inside the tap gesture → unlocks audio
    const a = await build();
    a.mount();
    await envelope.open();
    a.lock(false);
    const hide = envelope.dismiss();
    a.playHero();
    await hide;
    envRoot.remove();
  });
}

boot().catch((e) => {
  console.error(e);
  document.getElementById('app').innerHTML = `<div class="notfound"><h1>💌</h1><p>الدعوة غير متوفرة · Invitation not found</p></div>`;
  document.documentElement.classList.remove('locked');
});
