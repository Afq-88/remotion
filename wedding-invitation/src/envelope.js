import gsap from 'gsap';
import { UI, ui, SINGLE } from './i18n.js';
import { THEMES, asset, custom } from './themes.js';
import { motionOf } from './motion.js';

const initials = (d, lang) => {
  const a = (lang === 'ar' ? d.couple.brideAr : d.couple.bride) || '', b = SINGLE.has(d.event) ? '' : (lang === 'ar' ? d.couple.groomAr : d.couple.groom) || '';
  const r = [[...a][0], [...b][0]].filter(Boolean).join('·');
  return lang === 'ar' ? r : r.toUpperCase();
};
export const bowSvg = () => `<svg viewBox="0 0 120 80" aria-hidden="true"><defs><linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--rb1)"/><stop offset="1" stop-color="var(--rb2)"/></linearGradient></defs>
<path d="M60 40C40 6 6 4 6 28s34 22 54 12z" fill="url(#rb)"/><path d="M60 40C80 6 114 4 114 28s-34 22-54 12z" fill="url(#rb)"/>
<path d="M56 44L30 78l16-6 8 8 10-30zM64 44l26 34-16-6-8 8-10-30z" fill="url(#rb)" opacity=".95"/>
<path d="M60 40C42 14 22 12 16 24M60 40C78 14 98 12 104 24" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
<rect x="50" y="30" width="20" height="22" rx="8" fill="url(#rb)"/><path d="M53 34q7-4 14 0" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/></svg>`;

export function mountEnvelope(root, { data, lang, guest, onLang }) {
  const th = THEMES[data.theme] || THEMES.mediterranean, u = ui(lang, data), pal = data.palette || {};
  const nm = (k) => (k === 'groom' && SINGLE.has(data.event) ? '' : lang === 'ar' ? data.couple[k + 'Ar'] : data.couple[k]);
  const dt = new Date(data.date);
  const dateStr = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: data.tz }).format(dt);
  root.innerHTML = `
  <div class="env-screen">
    <button class="lang-mini" type="button">${u.lang}</button>
    <div class="env-stage">
      <p class="greet" ${guest ? '' : 'hidden'}>${guest ? `${u.welcome} <b>${guest.name}</b>` : ''}</p>
      <div class="env" role="button" tabindex="0" aria-label="${UI.ar.tap} · ${UI.en.tap}">
        <div class="env-back"></div>
        <div class="env-lining"></div>
        <div class="env-card"><img src="${asset(data.theme, 'hero-sky')}" alt="" decoding="async" fetchpriority="high"/>
          <div class="card-inner"><span class="c-orn">❖</span><span class="c-n">${nm('bride')}</span>${nm('groom') ? `<span class="c-amp">&amp;</span><span class="c-n">${nm('groom')}</span>` : ''}<span class="c-date">${dateStr}</span></div></div>
        <div class="env-pocket"><svg viewBox="0 0 100 62" preserveAspectRatio="none" aria-hidden="true"><path d="M0 62L50 18L100 62M0 0L38 62M100 0L62 62" fill="none" stroke="var(--gold)" stroke-opacity=".35" stroke-width=".5" vector-effect="non-scaling-stroke"/></svg></div>
        <div class="env-cover"></div>
        <div class="env-flap"><div class="f-front"></div><div class="f-back"></div></div>
        <div class="ribbon rl"></div><div class="ribbon rr"></div>
        <div class="seal"><span>${initials(data, lang)}</span></div>
        <div class="bow">${bowSvg()}</div>
      </div>
      ${custom('envelope-cover') ? `<div class="full-cover" role="button" tabindex="0" aria-label="${UI.ar.tap} · ${UI.en.tap}"><img src="${custom('envelope-cover')}" alt="" decoding="async" fetchpriority="high"/></div>` : ''}
      <p class="hint"><span>${UI.ar.tap}</span><i>·</i><span lang="en">${UI.en.tap}</span></p>
    </div>
  </div>`;
  const q = (s) => root.querySelector(s);
  const el = { screen: q('.env-screen'), env: q('.env'), flap: q('.env-flap'), lining: q('.env-lining'), card: q('.env-card'), pocket: q('.env-pocket'), cover: q('.env-cover'), rl: q('.ribbon.rl'), rr: q('.ribbon.rr'), bow: q('.bow'), seal: q('.seal'), hint: q('.hint'), stage: q('.env-stage'), greet: q('.greet') };
  for (const [k, v] of [['--env-img', 'envelope'], ['--flap-img', 'flap'], ['--rib-img', 'ribbon']]) { const u = custom(v); if (u) { el.screen.style.setProperty(k, `url("${u}")`); el.screen.classList.add(`art-${v}`); } }
  const fullCover = q('.full-cover'); if (fullCover) {
    el.screen.classList.add('full'); const im = fullCover.querySelector('img'); gsap.set(fullCover, { opacity: 0 });
    const show = () => gsap.to(fullCover, { opacity: 1, duration: 0.6 });
    const fail = () => { fullCover.remove(); el.screen.classList.remove('full'); }; // picture could not load: fall back to the drawn envelope
    if (im.complete && im.naturalWidth) show(); else { im.addEventListener('load', show, { once: true }); im.addEventListener('error', fail, { once: true }); setTimeout(() => { if (!im.naturalWidth) fail(); }, 12000); }
  }
  el.screen.style.setProperty('--rb1', pal.ribbon1 || th.ribbon[0]); el.screen.style.setProperty('--rb2', pal.ribbon2 || pal.ribbon1 || th.ribbon[1]);
  q('.lang-mini').addEventListener('click', () => onLang());

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, M = motionOf(data);
  gsap.set(el.flap, { transformOrigin: '50% 0', rotateX: 0, zIndex: 6 });
  gsap.set(el.lining, { opacity: 0 });
  // entrance + idle
  gsap.from(el.env, { y: M.dist + 8, opacity: 0, scale: 0.94, duration: 1.1 / M.speed, ease: M.enter });
  gsap.from([el.hint, el.greet], { opacity: 0, y: 12, duration: 0.9, delay: 0.5, ease: 'power3.out' });
  const idle = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
  if (!reduce && M.idle && !fullCover) {
    idle.to(el.bow, { rotate: 3, y: 2, duration: 2.2, transformOrigin: '50% 60%' }, 0)
      .to(el.rl, { skewY: -0.8, duration: 2.2 }, 0).to(el.rr, { skewY: 0.8, duration: 2.2 }, 0)
      .to(el.env, { y: -6, duration: 2.8 }, 0);
  }

  let opened = false;
  function open() {
    if (opened) return Promise.resolve();
    opened = true; idle.kill(); gsap.set(el.env, { y: 0 });
    if (navigator.vibrate) navigator.vibrate(30);
    el.screen.classList.add('opening');
    if (fullCover?.isConnected) return new Promise((resolve) => { // one picture of a closed envelope: it swells toward the seal and dissolves into the card
      const dur = reduce ? 0.01 : M.envelope, tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: resolve });
      if ((data.motion?.cover || 'doors') === 'doors') { // gatefold: the sealed picture splits down the middle and the two leaves part
        fullCover.innerHTML = ''; fullCover.style.background = 'transparent';
        const halves = ['l', 'r'].map((k) => { const h = document.createElement('div'); h.className = `fc-half ${k}`; h.style.backgroundImage = `url("${custom('envelope-cover')}")`; fullCover.append(h); return h; });
        tl.to([el.hint, el.greet], { opacity: 0, y: 10, duration: 0.3 * dur, ease: 'power3.out' }, 0)
          .to(halves, { scale: 1.015, duration: 0.3 * dur, ease: 'sine.out' }, 0)
          .fromTo(el.card, { scale: 1.06 }, { scale: 1, duration: 1.6 * dur, ease: 'power3.out' }, 0.3 * dur)
          .to(halves[0], { xPercent: -62, duration: 1.3 * dur, ease: 'expo.inOut' }, 0.4 * dur)
          .to(halves[1], { xPercent: 62, duration: 1.3 * dur, ease: 'expo.inOut' }, 0.4 * dur)
          .to(halves, { opacity: 0, duration: 0.4 * dur, ease: 'power1.in' }, 1.25 * dur);
        return;
      }
      gsap.set(fullCover, { transformOrigin: '50% 48%' });
      tl.to([el.hint, el.greet], { opacity: 0, y: 10, duration: 0.3 * dur, ease: 'power3.out' }, 0)
        .to(fullCover, { scale: 1.06, duration: 0.5 * dur }, 0)
        .fromTo(el.card, { scale: 1.08 }, { scale: 1, duration: 1.4 * dur, ease: 'power3.out' }, 0.45 * dur)
        .to(fullCover, { scale: 1.5, opacity: 0, duration: 1.1 * dur, ease: 'power2.in' }, 0.5 * dur);
    });
    return new Promise((resolve) => {
      const dur = reduce ? 0.01 : M.envelope;
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.to([el.hint, el.greet], { opacity: 0, y: 10, duration: 0.35 * dur }, 0)
        // (a) ribbon unties
        .to(el.bow, { scale: 0.4, opacity: 0, rotate: -12, duration: 0.5 * dur, ease: M.exit }, 0)
        .to(el.seal, { y: 8, opacity: 0.0, duration: 0.5 * dur }, 0.25 * dur)
        .to(el.rl, { xPercent: -115, duration: 0.8 * dur, ease: 'expo.inOut' }, 0.12 * dur)
        .to(el.rr, { xPercent: 115, duration: 0.8 * dur, ease: 'expo.inOut' }, 0.12 * dur)
        // (b) flap opens in 3D
        .to(el.lining, { opacity: 1, duration: 0.4 * dur }, 0.9 * dur)
        .to(el.cover, { opacity: 0, duration: 0.4 * dur }, 0.9 * dur)
        .to(el.flap, { rotateX: -180, duration: 0.9 * dur, ease: 'power2.inOut' }, 0.9 * dur)
        .set(el.flap, { zIndex: 2 }, 1.35 * dur)
        // (c) card slides out
        .to(el.card, { yPercent: -62, duration: 0.9 * dur, ease: 'power3.inOut' }, 1.75 * dur)
        .add(() => {
          gsap.set(el.card, { zIndex: 20 });
          const r = el.card.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
          const s = Math.max(vw / r.width, vh / r.height) * 1.02;
          gsap.to(el.card, { x: `+=${vw / 2 - (r.left + r.width / 2)}`, y: `+=${vh / 2 - (r.top + r.height / 2)}`, scale: s, borderRadius: 0, duration: 1.15 * dur, ease: M.id === 'crisp' ? 'power3.inOut' : 'expo.inOut' });
          // (d) envelope fades away
          gsap.to([el.env.querySelectorAll('.env-back,.env-lining,.env-pocket,.env-flap,.env-cover')], { opacity: 0, duration: 0.7 * dur, delay: 0.25 * dur });
          gsap.delayedCall(1.0 * dur, () => resolve());
        }, 2.55 * dur);
    });
  }
  function dismiss() {
    return new Promise((res) => gsap.to(el.screen, { opacity: 0, duration: 0.9, ease: 'power2.out', onComplete: () => { root.innerHTML = ''; res(); } }));
  }
  const trigger = (e) => { if (e.type === 'click' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); root.dispatchEvent(new CustomEvent('env:open')); } };
  for (const hit of [el.env, fullCover].filter(Boolean)) { hit.addEventListener('click', trigger); hit.addEventListener('keydown', trigger); }
  return { open, dismiss, el };
}
