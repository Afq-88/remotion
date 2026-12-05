// Film score composed against the cut: chords change on the bar, the arrangement swells per scene,
// a riser lands exactly on the names reveal with a low hit + shimmer, and the last scene resolves.
// compose() is pure (events), play() schedules them on any AudioContext — live or Offline (for MP4).
import { rng, hash } from './util.js';
import { timeline } from './render.js';

export const MOODS = {
  cinematic: { name: 'سينمائي', note: 'أوتار وبيانو وضربات منخفضة', scale: [0, 2, 3, 5, 7, 8, 10], prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], wave: 'triangle', pad: 'saw', perc: 'boom', bright: 1100 },
  regal: { name: 'ملكي', note: 'أوتار مهيبة بطيئة ونحاسيات ناعمة', scale: [0, 2, 4, 5, 7, 9, 11], prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], wave: 'triangle', pad: 'saw', perc: 'boom', bright: 1400 },
  romance: { name: 'رومانسي', note: 'قيثارة وبيانو دافئ', scale: [0, 2, 4, 7, 9], prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], wave: 'triangle', pad: 'sine', perc: null, bright: 2000 },
  oud: { name: 'شرقي (حجاز)', note: 'نقرات عود ودف على مقام الحجاز', scale: [0, 1, 4, 5, 7, 8, 10], prog: [[0, 4, 7], [-2, 1, 5], [0, 4, 7], [-5, -1, 2]], wave: 'sawtooth', pad: 'saw', perc: 'daf', bright: 1500 },
  dream: { name: 'حالم', note: 'وسائد صوتية ونغمات زجاجية متباعدة', scale: [0, 2, 4, 6, 7, 9, 11], prog: [[0, 4, 7, 11], [2, 6, 9, 14]], wave: 'sine', pad: 'sine', perc: null, bright: 2400 },
};
export const KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const ENERGY = { open: 0.3, verse: 0.35, names: 1, date: 0.7, venue: 0.6, end: 0.45 };

export function compose(film) {
  const sc = film.score || {}, M = MOODS[sc.mood] || MOODS.cinematic, tl = timeline(film), total = tl.total;
  const R = rng(hash(`${sc.seed || 0}|${film.a?.ar}${film.b?.ar}|${sc.mood}`)), beat = 60 / (sc.bpm || 70), bar = beat * 4, ev = [];
  const names = tl.items.find((i) => i.s.kind === 'names'), endIt = tl.items[tl.items.length - 1];
  const energyAt = (t) => { const it = tl.items.find((i) => t >= i.start && t < i.end) || endIt; return ENERGY[it.s.kind] ?? 0.5; };
  const motif = [...(film.a?.ar || film.a?.en || 'love') + (film.b?.ar || '')].slice(0, 8).map((c) => M.scale[c.codePointAt(0) % M.scale.length]);
  const endChord = M.prog[0];
  let b = 0;
  for (let t = 0; t < total - 0.5; t += bar, b++) {
    const final = t >= endIt.start + bar * 0.5, ch = final ? endChord : M.prog[b % M.prog.length], en = energyAt(t);
    ev.push({ t, k: 'pad', n: ch, d: final ? total - t : bar * 1.08, v: 0.5 + en * 0.5 });
    if (en > 0.4 || final) ev.push({ t, k: 'bass', n: ch[0] - 12, d: bar * 0.95, v: 0.55 + en * 0.3 });
    if (final) break;
    for (let s = 0; s < 8; s++) {
      const tt = t + s * beat / 2; if (tt > total - 2.5) break;
      const e = energyAt(tt), inNames = names && tt >= names.start + 0.5 && tt < names.end;
      if (inNames && s % 2 === 0) ev.push({ t: tt, k: 'pluck', n: motif[(s / 2 + b * 4) % motif.length] + 12, v: 0.5, d: 2.2 });
      else if (R() < e * 0.75 || (s === 0 && e > 0.25)) ev.push({ t: tt, k: 'pluck', n: ch[s % ch.length] + (s >= 4 ? 12 : 0), v: 0.22 + e * 0.25, d: 1.6 });
      if (M.perc === 'daf' && e >= 0.6 && (s === 0 || s === 4 || (s === 7 && R() < 0.6))) ev.push({ t: tt, k: 'daf', v: s === 0 ? 0.8 : 0.45 });
    }
  }
  if (names) {
    const hit = names.start + 0.55;
    ev.push({ t: Math.max(0, hit - 2.2), k: 'riser', d: 2.2 });
    ev.push({ t: hit, k: M.perc === 'daf' ? 'daf' : 'boom', v: 1 }, { t: hit, k: 'shimmer', n: endChord[0] + 24 });
  }
  ev.push({ t: 0.05, k: 'boom', v: 0.45 });
  return { events: ev.sort((x, y) => x.t - y.t), total, M, root: 130.81 * 2 ** ((sc.key ?? 2) / 12) };
}

function impulse(ctx, sec, seed) { const R = rng(seed), len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (R() * 2 - 1) * (1 - i / len) ** 3.2; } return b; }
function noiseBuf(ctx, seed) { const R = rng(seed), b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; return b; }

/** schedule a composition; returns { stop } */
export function play(ctx, dest, comp, from = 0, when = ctx.currentTime + 0.05, vol = 0.8) {
  const { events, total, M, root } = comp, hz = (s) => root * 2 ** (s / 12), at = (t) => when + (t - from);
  const master = ctx.createGain(), comp2 = ctx.createDynamicsCompressor(), dry = ctx.createGain(), rev = ctx.createConvolver(), wet = ctx.createGain();
  comp2.threshold.value = -16; comp2.ratio.value = 3; master.connect(comp2); comp2.connect(dest);
  dry.connect(master); rev.buffer = impulse(ctx, 3.2, 11); rev.connect(wet); wet.gain.value = 0.6; wet.connect(master);
  const nb = noiseBuf(ctx, 5), nodes = [];
  master.gain.setValueAtTime(0, when); master.gain.linearRampToValueAtTime(vol, when + (from < 0.1 ? 1.2 : 0.3));
  master.gain.setValueAtTime(vol, Math.max(when + 0.31, at(total - 2.6))); master.gain.linearRampToValueAtTime(0, at(total));
  const out = (node, send = 0.5) => { node.connect(dry); const s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(rev); };
  const osc = (type, f, t0, t1) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(t0); o.stop(t1); nodes.push(o); return o; };
  for (const e of events) {
    let t0 = at(e.t), d = e.d || 0;
    if (e.t < from) { if (!(e.k === 'pad' || e.k === 'bass') || e.t + d <= from) continue; d -= from - e.t; t0 = when; }
    if (t0 > at(total)) continue;
    if (e.k === 'pad') {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = M.bright * 0.7; lp.Q.value = 0.3; g.connect(lp); out(lp, 0.8);
      const a = 0.045 * e.v; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0 + Math.min(1.4, d * 0.4)); g.gain.setValueAtTime(a, t0 + d * 0.75); g.gain.linearRampToValueAtTime(0, t0 + d + 0.6);
      for (const n of e.n) for (const det of M.pad === 'saw' ? [-7, 7] : [0]) { const o = osc(M.pad === 'saw' ? 'sawtooth' : 'sine', hz(n), t0, t0 + d + 0.7); o.detune.value = det; o.connect(g); }
    } else if (e.k === 'bass') {
      const g = ctx.createGain(); out(g, 0.2); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.16 * e.v, t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t0 + d + 0.4);
      osc('sine', hz(e.n) / 2, t0, t0 + d + 0.5).connect(g);
    } else if (e.k === 'pluck') {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = M.bright * 2; g.connect(lp); out(lp, 0.55);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.12 * e.v, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
      osc(M.wave, hz(e.n), t0, t0 + d + 0.1).connect(g); const o2 = osc('sine', hz(e.n) * 2, t0, t0 + d * 0.5), g2 = ctx.createGain(); g2.gain.value = 0.3; o2.connect(g2); g2.connect(g);
    } else if (e.k === 'boom') {
      const g = ctx.createGain(), o = osc('sine', 95, t0, t0 + 2.2); o.frequency.exponentialRampToValueAtTime(34, t0 + 0.9); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.7 * e.v, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + 2); o.connect(g); out(g, 0.4);
      const ns = ctx.createBufferSource(); ns.buffer = nb; const nl = ctx.createBiquadFilter(); nl.type = 'lowpass'; nl.frequency.value = 400; const ng = ctx.createGain(); ng.gain.setValueAtTime(0.25 * e.v, t0); ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6); ns.connect(nl); nl.connect(ng); out(ng, 0.6); ns.start(t0); ns.stop(t0 + 0.7); nodes.push(ns);
    } else if (e.k === 'daf') {
      const ns = ctx.createBufferSource(); ns.buffer = nb; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 180; bp.Q.value = 1.2; const g = ctx.createGain();
      g.gain.setValueAtTime(0.9 * e.v, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35); ns.connect(bp); bp.connect(g); out(g, 0.35); ns.start(t0, (e.t * 7) % 1.5); ns.stop(t0 + 0.4); nodes.push(ns);
      const jg = ctx.createGain(), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000; jg.gain.setValueAtTime(0.12 * e.v, t0 + 0.01); jg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25); const n2 = ctx.createBufferSource(); n2.buffer = nb; n2.connect(hp); hp.connect(jg); out(jg, 0.5); n2.start(t0, 0.3); n2.stop(t0 + 0.3); nodes.push(n2);
    } else if (e.k === 'riser') {
      const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.setValueAtTime(300, t0); bp.frequency.exponentialRampToValueAtTime(7000, t0 + d);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.22, t0 + d * 0.95); g.gain.linearRampToValueAtTime(0, t0 + d + 0.05); ns.connect(bp); bp.connect(g); out(g, 0.7); ns.start(t0); ns.stop(t0 + d + 0.1); nodes.push(ns);
    } else if (e.k === 'shimmer') {
      for (const [n, a] of [[e.n, 0.05], [e.n + 7, 0.035], [e.n + 12, 0.025]]) { const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t0 + 4); osc('sine', hz(n), t0, t0 + 4.1).connect(g); out(g, 1); }
    }
  }
  return {
    stop() { const n = ctx.currentTime; try { master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value, n); master.gain.linearRampToValueAtTime(0, n + 0.15); } catch { /* closed */ } setTimeout(() => { nodes.forEach((o) => { try { o.stop(); } catch { /* done */ } }); try { master.disconnect(); } catch { /* done */ } }, 250); },
  };
}

/** play an uploaded track in sync with the film */
export function playFile(ctx, dest, buffer, from, when, total, vol = 0.9, offset = 0) {
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buffer; src.connect(g); g.connect(dest);
  const at = (t) => when + (t - from); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + (from < 0.1 ? 1 : 0.2));
  g.gain.setValueAtTime(vol, Math.max(when + 0.21, at(total - 2.5))); g.gain.linearRampToValueAtTime(0, at(total));
  src.start(when, Math.min(buffer.duration - 0.01, offset + from)); src.stop(at(total) + 0.05);
  return { stop() { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); src.stop(ctx.currentTime + 0.2); } catch { /* done */ } } };
}

/** whole soundtrack as an AudioBuffer (for MP4 export) */
export async function renderSoundtrack(film, fileBuffer) {
  const comp = compose(film), sr = 48000, ctx = new OfflineAudioContext(2, Math.ceil((comp.total + 0.2) * sr), sr), src = film.score?.source || 'score';
  if (src === 'none') return null;
  if (src === 'file' && fileBuffer) playFile(ctx, ctx.destination, fileBuffer, 0, 0, comp.total, film.score?.vol ?? 0.9, film.score?.offset || 0);
  else play(ctx, ctx.destination, comp, 0, 0, film.score?.vol ?? 0.8);
  return ctx.startRendering();
}
