import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { L, ui, eventTitle, num, SINGLE } from './i18n.js';
import { asset, custom, THEMES } from './themes.js';
import { icon, ORNAMENT, DIVIDER } from './lib/icons.js';
import { calendarEvent, googleUrl, downloadIcs } from './lib/calendar.js';
import { celebrate } from './lib/petals.js';
import { motionOf, sec } from './motion.js';
import { kashida } from './lib/text.js';

gsap.registerPlugin(ScrollTrigger);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createApp({ data: d, lang: initialLang, guest, token, audio, root, onLang }) {
  let lang = initialLang, ctx, lenis, tick, lenisFn;
  let th = THEMES[d.theme] || THEMES.mediterranean;
  const T = () => ui(lang, d);
  let M = motionOf(d); const S_ = (x) => sec(M, x);
  const names2 = () => [nm('bride'), nm('groom')].filter(Boolean);
  const img = (n, cls = '', extra = '') => `<img class="${cls}" src="${asset(d.theme, n)}" alt="" decoding="async" ${extra}/>`;
  const nm = (k) => (k === 'groom' && SINGLE.has(d.event) ? '' : lang === 'ar' ? d.couple[k + 'Ar'] : d.couple[k]);
  const fmt = (iso, o) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', { ...o, timeZone: d.tz }).format(new Date(iso));
  const dateLong = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeOnly = (iso) => fmt(iso, { hour: 'numeric', minute: '2-digit' });
  const coupleTitle = () => eventTitle(d, lang, nm('bride'), nm('groom'));

  const visibleVenues = () => d.venues.filter((v) => !guest || guest.audience === 'all' || v.audience === 'all' || v.audience === guest.audience);
  const maxSeats = () => Math.max(1, guest ? guest.seats : 1 + (d.rsvp.maxPlusOnes ?? 0));
  const storeKey = `rsvp:${d.slug}:${token || 'open'}`;
  const saved = () => { try { return JSON.parse(localStorage.getItem(storeKey)); } catch { return null; } };

  /* ------------------------------ templates ------------------------------ */
  const nameSpan = (s) => (lang === 'en' ? [...s].map((c) => `<span class="ch">${esc(c)}</span>`).join('') : esc(kashida(s, d.nameStyle?.kashida | 0)));
  const hero = () => `
  <section class="hero" id="top" aria-label="${esc(coupleTitle())}">
    <div class="layer l-sky">${img('hero-sky')}</div>
    <div class="layer l-scene">${img('hero-scene')}</div>
    <div class="layer l-fore">${img('hero-fore')}</div>
    <div class="hero-text">
      <p class="kicker">${T().invite}</p>
      <h1 class="names" data-layout="${d.nameStyle?.layout || 'stack'}" style="--ns:${d.nameStyle?.scale ?? 1};--nls:${d.nameStyle?.spacing ?? 0}em;--ntilt:${d.nameStyle?.tilt ?? 0}deg"><span class="n n1" data-t="${esc(nm('bride'))}">${nameSpan(nm('bride'))}</span>${nm('groom') ? `<span class="amp" aria-hidden="true">&amp;</span><span class="n n2">${nameSpan(nm('groom'))}</span>` : ''}</h1>
      <p class="hero-date">${dateLong(d.date)}</p>
      <p class="hero-city">${esc(L(d.city, lang))}</p>
    </div>
    <div class="scroll-cue" aria-hidden="true"><i></i></div>
  </section>`;

  const countdown = () => `
  <section class="sec count" aria-labelledby="h-count">
    <h2 id="h-count" class="sec-title">${T().countdown}</h2>${ORNAMENT}
    <div class="frame-wrap">${img('frame', 'frame', 'loading="lazy"')}
      <div class="cells" role="timer" aria-live="off">
        ${['days', 'hours', 'minutes', 'seconds'].map((k) => `<div class="cell" data-k="${k}"><div class="num"><span>${num(0, lang)}</span></div><small>${T()[k]}</small></div>`).join('')}
      </div>
      <p class="count-done" hidden></p>
    </div>
  </section>`;

  const story = () => `
  <section class="sec story" aria-labelledby="h-story">
    <div class="clouds" aria-hidden="true"><div class="track" style="background-image:url('${asset(d.theme, 'clouds')}')"></div></div>
    <div class="story-in"><h2 id="h-story" class="sec-title">${T().story}</h2>
    ${d.story.map((c, i) => `${i ? DIVIDER : ORNAMENT}<article class="chap"><h3>${esc(L(c.title, lang))}</h3><p>${esc(L(c.text, lang))}</p></article>`).join('')}</div>
  </section>`;

  const day = () => `
  <section class="sec day" aria-labelledby="h-day">
    <h2 id="h-day" class="sec-title">${T().day}</h2>${ORNAMENT}
    <ol class="tl">
      <svg class="tl-line" viewBox="0 0 4 100" preserveAspectRatio="none" aria-hidden="true"><path d="M2 0V100" pathLength="1" vector-effect="non-scaling-stroke"/></svg>
      ${d.schedule.map((s, i) => `<li class="tl-item"><div class="tl-ico">${custom(`icon-${(i % 8) + 1}`) ? `<img class="icon art" src="${custom(`icon-${(i % 8) + 1}`)}" alt="" decoding="async" loading="lazy"/>` : icon(s.icon || th.defaultIcon)}</div><i class="tl-dot"></i><div class="tl-txt"><time>${timeOnly(`${d.date.slice(0, 10)}T${s.time}:00${d.date.slice(19)}`)}</time><h3>${esc(L(s.title, lang))}</h3></div></li>`).join('')}
    </ol>
  </section>`;

  const venueCard = (v) => {
    const ev = calendarEvent({ title: coupleTitle(), start: v.date || d.date, location: `${L(v.name, lang)}, ${L(v.address, lang)}`, details: T().invite });
    return `<article class="venue" data-aud="${v.audience}" data-start="${esc(v.date || d.date)}">
      <p class="v-kind">${T()[v.audience] || T().all}</p><h3>${esc(L(v.name, lang))}</h3>
      <p class="v-addr">${esc(L(v.address, lang))}</p><p class="v-when">${dateLong(v.date || d.date)} · ${timeOnly(v.date || d.date)}</p>
      <div class="v-btns"><a class="btn" href="${esc(v.mapsUrl)}" target="_blank" rel="noopener">${T().map}</a>
        <div class="cal"><button class="btn ghost" type="button" aria-expanded="false">${T().calendar}</button>
          <div class="cal-menu"><a href="${esc(googleUrl(ev))}" target="_blank" rel="noopener">${T().gcal}</a><button type="button" data-ics>${T().ics}</button></div></div></div>
    </article>`;
  };
  const celebration = () => `
  <section class="sec dark celeb" aria-labelledby="h-cel" style="background-image:linear-gradient(180deg,rgba(0,0,0,0) 40%,var(--dark) 85%),url('${asset(d.theme, 'venue')}')">
    <svg class="gold-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="1.5" y="0.8" width="97" height="98.4" pathLength="1" vector-effect="non-scaling-stroke"/><rect x="3.5" y="1.8" width="93" height="96.4" pathLength="1" vector-effect="non-scaling-stroke" class="inner"/></svg>
    <div class="celeb-in"><h2 id="h-cel" class="sec-title">${T().celebration}</h2>${ORNAMENT}
      ${visibleVenues().map(venueCard).join('')}
      ${d.dressCode ? `<p class="dress"><span>${T().dress}</span>${esc(L(d.dressCode, lang))}</p>` : ''}
    </div>
  </section>`;

  const rsvp = () => `
  <section class="sec rsvp" id="rsvp" aria-labelledby="h-rsvp">
    <h2 id="h-rsvp" class="sec-title">${T().rsvp}</h2>${ORNAMENT}
    ${d.rsvp.deadline ? `<p class="lead">${T().rsvpLead} ${fmt(d.rsvp.deadline + 'T12:00:00Z', { day: 'numeric', month: 'long', year: 'numeric' })}</p>` : ''}
    <div class="rsvp-body"></div>
  </section>`;

  const monogram = () => {
    const a = [...nm('bride')][0] || '', b = [...nm('groom')][0] || '';
    return `<svg class="mono" viewBox="0 0 120 120" role="img" aria-label="${esc(coupleTitle())}"><circle cx="60" cy="60" r="56" fill="none" stroke="var(--gold)" stroke-width="1.2"/><circle cx="60" cy="60" r="50" fill="none" stroke="var(--gold)" stroke-width=".6" stroke-dasharray="2 4"/><text x="60" y="70" text-anchor="middle" class="mono-t">${esc(a)}${b ? `<tspan class="mono-a" dx="4" dy="-2">&amp;</tspan><tspan dx="4" dy="2">${esc(b)}</tspan>` : ''}</text></svg>`;
  };
  const footer = () => `
  <footer class="sec foot"><div class="foot-in">${monogram()}<p>${T().footer}</p><button class="btn ghost lang-btn" type="button">${T().lang}</button></div></footer>`;

  const fab = () => `<button class="fab" type="button" aria-label="${T().music}" aria-pressed="${audio.playing}"><span class="eq"><i></i><i></i><i></i><i></i></span></button>`;

  /* ------------------------------ RSVP logic ------------------------------ */
  function renderRsvp(box) {
    const rec = saved();
    if (rec) return renderResult(box, rec, false);
    const n = maxSeats();
    box.innerHTML = `<form class="form" novalidate>
      <label><span>${T().name}</span><input name="name" required autocomplete="name" value="${esc(guest?.name || '')}" /></label>
      <fieldset class="seg"><legend class="sr">${T().rsvp}</legend>
        <label><input type="radio" name="att" value="yes" checked /><span>${T().yes}</span></label>
        <label><input type="radio" name="att" value="no" /><span>${T().no}</span></label></fieldset>
      <label class="seats-l"><span>${T().seats}</span><select name="seats">${Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${i + 1 === n ? 'selected' : ''}>${num(i + 1, lang).replace(/^[0٠]/, '')}</option>`).join('')}</select></label>
      <label><span>${T().message}</span><textarea name="message" rows="3" maxlength="400"></textarea></label>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />
      <p class="err" role="alert" hidden>${T().error}</p>
      <button class="btn solid" type="submit">${T().send}</button></form>`;
    const f = box.querySelector('form');
    const seatsL = f.querySelector('.seats-l');
    f.addEventListener('change', () => { seatsL.hidden = f.att.value === 'no'; });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (f.website.value) return;
      if (!f.name.value.trim()) { f.name.focus(); f.name.classList.add('bad'); return; }
      const rec = { slug: d.slug, token: token || '', name: f.name.value.trim(), attending: f.att.value === 'yes', seats: f.att.value === 'yes' ? Number(f.seats.value) : 0, message: f.message.value.trim(), lang, ts: new Date().toISOString() };
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = T().sending;
      try {
        const ep = d.rsvp.endpoint;
        if (!ep || ep.includes('GOOGLE_APPS_SCRIPT_URL')) { console.info('[demo] RSVP (no endpoint configured):', rec); await new Promise((r) => setTimeout(r, 700)); }
        else await fetch(ep, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(rec) });
        rec.pid = rec.token || 'g' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(storeKey, JSON.stringify(rec));
        renderResult(box, rec, true);
      } catch (err) { console.error(err); f.querySelector('.err').hidden = false; btn.disabled = false; btn.textContent = T().send; }
    });
  }

  async function renderResult(box, rec, fresh) {
    const u = T();
    box.innerHTML = `<div class="result"><p class="thanks">${rec.attending ? u.thanks : u.thanksNo}</p>
      ${rec.attending ? `<div class="pass" id="pass"><div class="pass-top"><span>${u.pass}</span>${ORNAMENT}</div>
        <p class="pass-names">${esc(nm('bride'))}${nm('groom') ? ` <em>&amp;</em> ${esc(nm('groom'))}` : ''}</p><p class="pass-date">${dateLong(d.date)} · ${timeOnly(d.date)}</p>
        <canvas class="qr" width="180" height="180" aria-label="QR"></canvas>
        <dl><div><dt>${u.passFor}</dt><dd>${esc(rec.name)}</dd></div><div><dt>${u.admit}</dt><dd>${num(rec.seats, lang).replace(/^[0٠]/, '')}</dd></div></dl>
        <button class="btn solid save" type="button">${u.save}</button></div>` : ''}
      <button class="btn ghost redo" type="button">${u.edit}</button></div>`;
    box.querySelector('.redo').addEventListener('click', () => { localStorage.removeItem(storeKey); renderRsvp(box); });
    if (fresh) { celebrate(d.theme === 'kuwaiti-heritage' ? 'smoke' : 'petals'); gsap.from(box.querySelector('.result'), { y: 30, opacity: 0, duration: 1, ease: 'expo.out' }); }
    if (!rec.attending) return;
    const payload = `INV|${d.slug}|${rec.pid || rec.token}|${rec.seats}`;
    const QR = (await import('qrcode')).default;
    await QR.toCanvas(box.querySelector('.qr'), payload, { width: 180, margin: 1, color: { dark: '#24243a', light: '#ffffff' } });
    const btn = box.querySelector('.save');
    btn.addEventListener('click', async () => {
      const blob = await passPng(rec, payload, QR);
      const file = new File([blob], `${d.slug}-pass.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: u.pass }); btn.textContent = u.saved; return; } catch { /* cancelled */ } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove();
      btn.textContent = u.saved;
    });
  }

  async function passPng(rec, payload, QR) {
    await document.fonts?.ready;
    const W = 1080, H = 1560, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const cs = getComputedStyle(root.querySelector('.rsvp')), v = (k) => cs.getPropertyValue(k).trim();
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, v('--paper')); g.addColorStop(1, v('--paper2')); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = v('--gold'); x.lineWidth = 3; x.strokeRect(40, 40, W - 80, H - 80); x.lineWidth = 1; x.strokeRect(58, 58, W - 116, H - 116);
    x.textAlign = 'center'; x.direction = lang === 'ar' ? 'rtl' : 'ltr';
    const disp = lang === 'ar' ? v('--names-font') : 'Cormorant Garamond';
    x.fillStyle = v('--gold'); x.font = `500 44px ${lang === 'ar' ? 'IBM Plex Sans Arabic' : 'Cormorant Garamond'}, serif`; x.fillText(T().pass, W / 2, 170);
    x.fillStyle = v('--ink'); x.font = `${lang === 'ar' ? '' : 'italic '}120px ${disp}, serif`; x.fillText(names2().join(' & '), W / 2, 360);
    x.font = `40px ${lang === 'ar' ? 'IBM Plex Sans Arabic' : 'EB Garamond'}, serif`; x.fillStyle = v('--ink-soft'); x.fillText(dateLong(d.date), W / 2, 450); x.fillText(timeOnly(d.date), W / 2, 508);
    const qc = document.createElement('canvas'); await QR.toCanvas(qc, payload, { width: 560, margin: 2, color: { dark: '#24243a', light: '#ffffff' } });
    x.fillStyle = '#fff'; x.fillRect(W / 2 - 310, 590, 620, 620); x.drawImage(qc, W / 2 - 280, 620);
    x.fillStyle = v('--ink'); x.font = `600 62px ${lang === 'ar' ? 'IBM Plex Sans Arabic' : 'Cormorant Garamond'}, serif`; x.fillText(rec.name, W / 2, 1320);
    x.fillStyle = v('--ink-soft'); x.font = `40px ${lang === 'ar' ? 'IBM Plex Sans Arabic' : 'EB Garamond'}, serif`; x.fillText(`${T().admit}: ${num(rec.seats, lang).replace(/^[0٠]/, '')}`, W / 2, 1396);
    return new Promise((r) => c.toBlob(r, 'image/png'));
  }

  /* ------------------------------ animation ------------------------------ */
  function startCountdown() {
    const target = new Date(d.date).getTime(), cells = Object.fromEntries([...root.querySelectorAll('.cell')].map((c) => [c.dataset.k, c.querySelector('.num')]));
    const done = root.querySelector('.count-done'), cellsBox = root.querySelector('.cells');
    const set = (k, val) => {
      const box = cells[k], cur = box.lastElementChild, txt = num(val, lang);
      if (cur.textContent === txt) return;
      const nx = document.createElement('span'); nx.textContent = txt; box.append(nx);
      if (reduce()) { cur.remove(); return; }
      gsap.fromTo(nx, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: S_(0.6), ease: M.soft });
      gsap.to(cur, { yPercent: -100, opacity: 0, duration: S_(0.45), ease: M.exit, onComplete: () => cur.remove() });
    };
    const loop = () => {
      const diff = target - Date.now();
      if (diff <= 0) { cellsBox.hidden = true; done.hidden = false; done.textContent = Date.now() - target < 864e5 ? T().today : T().after; return; }
      const s = Math.floor(diff / 1000);
      set('days', Math.floor(s / 86400)); set('hours', Math.floor(s / 3600) % 24); set('minutes', Math.floor(s / 60) % 60); set('seconds', s % 60);
    };
    loop(); tick = setInterval(loop, 1000);
  }

  function animate() {
    M = motionOf(d);
    ctx = gsap.context(() => {
      const R = reduce(), P = M.parallax, D = M.dist;
      gsap.set('.hero .kicker,.hero .n,.hero .amp,.hero-date,.hero-city,.scroll-cue', { opacity: 0 });
      if (!R) {
        // 3-layer parallax: depth is proportional — far layers move least
        const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
        gsap.to('.l-sky', { yPercent: 14 * P, ease: 'none', scrollTrigger: st });
        gsap.to('.l-scene', { yPercent: 5 * P, ease: 'none', scrollTrigger: st });
        gsap.to('.l-fore', { yPercent: -12 * P, scale: 1 + 0.08 * P, ease: 'none', scrollTrigger: st });
        gsap.to('.hero-text', { yPercent: -18 * P, opacity: 0.2, ease: 'none', scrollTrigger: st });
        // frame "breathes"
        if (M.breathe) gsap.to('.frame', { scale: 1.018, duration: 3.2 / M.speed, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        // section headings & ornaments: one calm entrance, travel = personality distance
        gsap.utils.toArray('.sec-title,.orn,.lead,.chap,.venue,.dress,.form,.result,.foot-in,.divider').forEach((el) =>
          gsap.from(el, { y: D * 1.1, opacity: 0, duration: S_(1), ease: M.soft, scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' } }));
        gsap.from('.cell', { y: D * 0.85, opacity: 0, stagger: M.stagger, duration: S_(0.9), ease: M.enter, scrollTrigger: { trigger: '.cells', start: 'top 85%' } });
        // timeline draws itself
        gsap.fromTo('.tl-line path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top 65%', end: 'bottom 70%', scrub: 0.6 } });
        gsap.utils.toArray('.tl-item').forEach((it, i) => {
          const dir = i % 2 ? 1 : -1, tr = { trigger: it, start: 'top 82%', toggleActions: 'play none none reverse' };
          gsap.from(it.querySelector('.tl-ico'), { scale: M.id === 'still' ? 0.9 : 0.2, rotate: M.id === 'still' ? 0 : 18 * dir, opacity: 0, duration: S_(0.9), ease: M.spring, scrollTrigger: tr });
          gsap.from(it.querySelector('.tl-txt'), { x: D * 0.85 * dir, opacity: 0, duration: S_(0.9), ease: M.soft, scrollTrigger: tr });
          gsap.from(it.querySelector('.tl-dot'), { scale: 0, duration: S_(0.5), ease: M.spring, scrollTrigger: tr });
        });
        // gold ornamental frame draws on scroll
        gsap.fromTo('.gold-frame rect', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.celeb', start: 'top 60%', end: 'center 50%', scrub: 0.8 } });
      } else {
        gsap.set('.gold-frame rect', { strokeDashoffset: 0 }); gsap.set('.tl-line path', { strokeDashoffset: 0 });
      }
    }, root);
  }

  function playHero() {
    const R = reduce(), tl = gsap.timeline({ defaults: { ease: M.soft } });
    const names = root.querySelectorAll('.hero .n'), en = lang === 'en', ds = 0.9 / M.speed;
    tl.to('.hero .kicker', { opacity: 1, y: 0, duration: S_(1) }, 0.1);
    if (R) { tl.to('.hero .n,.hero .amp,.hero-date,.hero-city,.scroll-cue', { opacity: 1, duration: 0.8 }, 0.2); return tl; }
    names.forEach((n, i) => {
      gsap.set(n, { opacity: 1 });
      const at = 0.3 + i * ds, dur = S_(1.5), b = M.blur, y0 = Math.min(M.dist * 0.4, 16);
      // Arabic letters must stay joined, so Arabic reveals each name as ONE shaped unit; English may go letter by letter
      if (d.nameStyle?.ink && !en) { n.style.cssText += '-webkit-mask-image:linear-gradient(to left,#000 calc(var(--p)*1%),transparent calc(var(--p)*1% + 14%));mask-image:linear-gradient(to left,#000 calc(var(--p)*1%),transparent calc(var(--p)*1% + 14%))'; tl.fromTo(n, { '--p': -14, y: y0 * 0.4, rotate: 1.2 }, { '--p': 100, y: 0, rotate: 0, duration: dur * 1.5, ease: 'power2.inOut', onComplete: () => { n.style.webkitMaskImage = n.style.maskImage = 'none'; } }, at); }
      else if (M.reveal === 'fade') tl.fromTo(n, { opacity: 0 }, { opacity: 1, duration: dur }, at);
      else if (M.reveal === 'rise') tl.fromTo(en ? n.querySelectorAll('.ch') : n, { opacity: 0, y: y0 * 1.6 }, { opacity: 1, y: 0, stagger: en ? M.stagger * 0.5 : 0, duration: S_(1.1), ease: M.enter }, at);
      else if (en) tl.fromTo(n.querySelectorAll('.ch'), { opacity: 0, filter: `blur(${b}px)`, y: y0 }, { opacity: 1, filter: 'blur(0px)', y: 0, stagger: M.stagger * 0.5, duration: S_(1.1), ease: M.enter }, at);
      else tl.fromTo(n, { clipPath: 'inset(0 0 0 100%)', filter: `blur(${b}px)`, y: y0 * 0.7 }, { clipPath: 'inset(0 0 0 0%)', filter: 'blur(0px)', y: 0, duration: dur, ease: M.enter, clearProps: 'clipPath' }, at);
    });
    const still = M.reveal === 'fade';
    tl.fromTo('.hero .amp', { opacity: 0, scale: still ? 1 : 0.4, rotate: still ? 0 : -40 }, { opacity: 1, scale: 1, rotate: 0, duration: S_(1.2), ease: M.spring }, S_(0.9))
      .fromTo('.hero-date,.hero-city', { opacity: 0, y: Math.min(M.dist * 0.5, 18) }, { opacity: 1, y: 0, stagger: M.stagger * 1.6, duration: S_(1) }, S_(2.1))
      .to('.scroll-cue', { opacity: 1, duration: S_(1) }, S_(2.8));
    return tl;
  }

  function wire() {
    root.querySelectorAll('.cal > button').forEach((b) => b.addEventListener('click', () => { const o = b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded', o); }));
    root.querySelectorAll('[data-ics]').forEach((b) => b.addEventListener('click', () => {
      const v = b.closest('.venue'), i = [...root.querySelectorAll('.venue')].indexOf(v), vn = visibleVenues()[i];
      downloadIcs(calendarEvent({ title: coupleTitle(), start: vn.date || d.date, location: `${L(vn.name, lang)}, ${L(vn.address, lang)}`, details: T().invite }), d.slug);
    }));
    root.querySelector('.lang-btn').addEventListener('click', () => onLang());
    root.querySelector('.fab').addEventListener('click', () => audio.toggle());
    renderRsvp(root.querySelector('.rsvp-body'));
    startCountdown();
  }

  function mount() {
    clearInterval(tick); ctx?.revert();
    const S = { count: countdown, story, day, celebration, rsvp };
    const order = (d.sections || ['count', 'story', 'day', 'celebration', 'rsvp']).filter((k) => S[k] && !(k === 'story' && !d.story?.length) && !(k === 'day' && !d.schedule?.length) && !(k === 'celebration' && !visibleVenues().length));
    root.innerHTML = `<main>${hero()}${order.map((k) => S[k]()).join('')}</main>${footer()}${fab()}`;
    animate(); wire();
    root.querySelector('.fab').classList.toggle('on', audio.playing);
    if (!lenis && !reduce()) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      lenisFn = (t) => lenis.raf(t * 1000); gsap.ticker.add(lenisFn); gsap.ticker.lagSmoothing(0);
    }
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }
  audio.on((p) => root.querySelector('.fab')?.classList.toggle('on', p));

  return {
    mount, playHero,
    setLang(l) { lang = l; const y = scrollY; mount(); playHero().progress(1); scrollTo(0, y); },
    update(nd, { guest: ng, token: nt, lang: nl } = {}) {
      d = nd; th = THEMES[d.theme] || THEMES.mediterranean; guest = ng ?? null; token = nt ?? token; if (nl) lang = nl;
      const y = lenis ? lenis.scroll : scrollY; mount(); playHero().progress(1); lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
    },
    replayHero() {
      gsap.set('.hero .kicker,.hero .n,.hero .amp,.hero-date,.hero-city,.scroll-cue', { opacity: 0 });
      lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0); playHero();
    },
    scrollTo(sel) { const el = root.querySelector(sel); if (!el) return; lenis ? lenis.scrollTo(el, { duration: 1.1 }) : el.scrollIntoView({ behavior: 'smooth' }); },
    destroy() { clearInterval(tick); ctx?.revert(); ScrollTrigger.getAll().forEach((s) => s.kill()); lenisFn && gsap.ticker.remove(lenisFn); lenis?.destroy(); root.innerHTML = ''; },
    lock(on) { document.documentElement.classList.toggle('locked', on); on ? lenis?.stop() : lenis?.start(); },
  };
}
