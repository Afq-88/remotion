import '../fonts.css';
import './player.css';
import { createRenderer, ensureFonts, palette, timeline } from '../engine/render.js';
import { compose, play } from '../engine/score.js';
import { decodeFilm, newFilm } from '../engine/film.js';
import { dateParts, OCCASIONS } from '../engine/script.js';
import { mixHex } from '../engine/util.js';

const $ = (s) => document.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let film; try { film = location.hash.length > 2 ? decodeFilm(location.hash.slice(1)) : newFilm(); } catch { film = newFilm(); }
const P = palette(film), ar = film.lang !== 'en', pair = OCCASIONS[film.occasion]?.pair;
document.documentElement.lang = ar ? 'ar' : 'en'; document.documentElement.dir = ar ? 'rtl' : 'ltr';
document.documentElement.style.setProperty('--deep', P.deep); document.documentElement.style.setProperty('--gold', P.gold || P.accent); document.documentElement.style.setProperty('--ink', P.ink);
const who = ar ? [film.a?.ar, pair && film.b?.ar].filter(Boolean).join(' و') : [film.a?.en, pair && film.b?.en].filter(Boolean).join(' & ');
document.title = ar ? `دعوة · ${who}` : `Invitation · ${who}`;

const cv = $('#cv'), dpr = Math.min(2, devicePixelRatio || 1), R = createRenderer(cv);
const scale = Math.min(1, (Math.max(innerWidth, innerHeight) * dpr) / 1920 * 1.05);
R.setFilm(film, Math.max(0.4, scale));
const total = R.total; $('#spDur').textContent = `${Math.round(total)} ${ar ? 'ث' : 's'}`;
$('#spFor').textContent = film.guest ? (ar ? `إلى ${film.guest}` : `For ${film.guest}`) : ar ? 'دعوة خاصة' : 'An invitation';
$('#spTitle').textContent = who;
function fit() { const [w, h] = R.size, k = Math.min(innerWidth / w, innerHeight / h); cv.style.width = `${w * k}px`; cv.style.height = `${h * k}px`; }
addEventListener('resize', fit); fit();
const tl = timeline(film), nm = tl.items.find((i) => i.s.kind === 'names') || tl.items[0];
ensureFonts(film).then(() => R.frame(nm.start + nm.s.dur * 0.85));

let ctx, audio, t0 = 0, playing = false, muted = false, raf;
function frame() { if (!playing) return; const t = ctx.currentTime - t0; if (t >= total) return end(); R.frame(t); raf = requestAnimationFrame(frame); }
async function start() {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
  $('#splash').classList.add('gone'); $('#sheet').classList.remove('up'); $('#hud').classList.add('on');
  await ensureFonts(film); t0 = ctx.currentTime + 0.08; playing = true;
  if (!muted && film.score?.source !== 'none') audio = play(ctx, ctx.destination, compose(film), 0, t0, film.score?.vol ?? 0.8);
  frame();
}
function end() { playing = false; cancelAnimationFrame(raf); R.frame(nm.start + nm.s.dur * 0.85); $('#hud').classList.remove('on'); sheet(); }
$('#go').onclick = start;
$('#skip').onclick = () => { audio?.stop(); end(); };
$('#mute').onclick = () => { muted = !muted; $('#mute').textContent = muted ? '🔇' : '🔊'; if (muted) audio?.stop(); };

function ics() {
  const d = new Date(`${film.date}T${film.time || '20:00'}:00`), e = new Date(d.getTime() + 4 * 3600e3), f = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//cinema-studio//invite//AR', 'BEGIN:VEVENT', `UID:${Date.now()}@invite`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(d)}`, `DTEND:${f(e)}`, `SUMMARY:${document.title}`, `LOCATION:${[film.venue?.ar || film.venue?.en, film.venue?.cityAr || film.venue?.cityEn].filter(Boolean).join(' - ')}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'invitation.ics'; a.click();
}
function sheet() {
  const p = dateParts(film, ar ? 'ar' : 'en'), venue = ar ? film.venue?.ar : film.venue?.en, city = ar ? film.venue?.cityAr : film.venue?.cityEn;
  const days = Math.ceil((new Date(`${film.date}T${film.time || '20:00'}:00`) - new Date()) / 864e5);
  const map = film.venue?.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([venue, city].filter(Boolean).join(' '))}`;
  const phone = (film.rsvp?.phone || '').replace(/[^\d]/g, ''), g = film.guest ? (ar ? `أنا ${film.guest}، ` : `This is ${film.guest}, `) : '';
  const yes = phone && `https://wa.me/${phone}?text=${encodeURIComponent(ar ? `${g}أؤكد حضوري لـ${document.title} 🤍` : `${g}I'll be there! 🤍`)}`;
  const no = phone && `https://wa.me/${phone}?text=${encodeURIComponent(ar ? `${g}أعتذر عن الحضور، مع خالص التهاني 🤍` : `${g}sadly I can't make it — congratulations! 🤍`)}`;
  const L = ar ? { cd: days > 0 ? `باقي ${days} يوم` : days === 0 ? 'اليوم!' : '', map: '📍 الموقع', cal: '📅 أضف للتقويم', yes: '✓ تأكيد الحضور', no: 'اعتذار', again: '↻ شاهد مرة أخرى' } : { cd: days > 0 ? `${days} days to go` : days === 0 ? 'Today!' : '', map: '📍 Location', cal: '📅 Add to calendar', yes: '✓ RSVP yes', no: 'Decline', again: '↻ Watch again' };
  $('#sheet').innerHTML = `<div class="grab"></div><p class="for">${esc(film.guest ? (ar ? `الغالي/ة ${film.guest}` : `Dear ${film.guest}`) : '')}</p><h2>${esc(who)}</h2>${L.cd ? `<span class="cd">${L.cd}</span>` : ''}<div class="when"><b>${esc(p.weekday)}</b><strong>${esc(p.day)}</strong><b>${esc(p.monthYear)}</b></div><p class="time">${esc(p.time)}${film.hijri && ar && p.hijri ? `<br><small>${esc(p.hijri)}</small>` : ''}</p><p class="venue">${esc(venue || '')}${city ? `${ar ? '، ' : ', '}${esc(city)}` : ''}</p><div class="acts"><a class="a" href="${esc(map)}" target="_blank" rel="noopener">${L.map}</a><button class="a" id="cal">${L.cal}</button></div>${yes ? `<div class="acts"><a class="a pri" href="${esc(yes)}" target="_blank" rel="noopener">${L.yes}</a><a class="a" href="${esc(no)}" target="_blank" rel="noopener">${L.no}</a></div>` : ''}<button class="again" id="again">${L.again}</button>`;
  $('#sheet').classList.add('up'); $('#sheet').setAttribute('aria-hidden', 'false');
  $('#cal').onclick = ics; $('#again').onclick = start;
}
document.documentElement.style.setProperty('--paper', mixHex(P.deep, '#000000', 0.35));
