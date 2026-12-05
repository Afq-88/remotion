// Background music for the invitation.
//  • source 'file'  → the host's own track (with start offset, volume, fade-in, loop)
//  • source 'synth' → a personal generative piece composed live with WebAudio: mood, key, tempo, density,
//                     and a short motif spelled from the couple's names so every invitation has its own melody
//  • source 'auto'  → legacy: use data.music when the file exists, otherwise the synth
export const MOODS = {
  tender: { name: 'حنون', hint: 'قيثارة ناعمة ودفء رومانسي', scale: [0, 2, 4, 7, 9], chords: [[0, 7, 12, 16], [-3, 4, 9, 12], [5, 12, 17, 21], [7, 14, 19, 23]], bpm: 72, wave: 'triangle', pad: 0.05, decay: 2.2 },
  regal: { name: 'ملكي', hint: 'مقام هادئ مهيب بخلفية أوتار', scale: [0, 2, 3, 5, 7, 8, 10], chords: [[0, 7, 12, 15], [-4, 3, 8, 12], [-2, 5, 10, 14], [-5, 2, 7, 10]], bpm: 58, wave: 'triangle', pad: 0.075, decay: 3 },
  joy: { name: 'بهجة', hint: 'إيقاع أخف وأسرع للأعياد والتخرج', scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 7, 12, 16], [5, 12, 17, 21], [7, 14, 19, 23], [-3, 4, 9, 12]], bpm: 104, wave: 'triangle', pad: 0.035, decay: 1.2 },
  oud: { name: 'عودي شرقي', hint: 'مقام حجاز بنقرات تشبه العود', scale: [0, 1, 4, 5, 7, 8, 11], chords: [[0, 7, 12], [-2, 5, 10], [0, 7, 12], [-5, 2, 7]], bpm: 66, wave: 'sawtooth', pad: 0.04, decay: 1.7, lp: 1500 },
  dream: { name: 'حالِم', hint: 'مساحات واسعة ونغمات متباعدة', scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 7, 11, 16], [2, 9, 14, 18]], bpm: 50, wave: 'sine', pad: 0.07, decay: 3.4 },
};
export const KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const DEF = { source: 'auto', start: 0, volume: 0.9, fade: 1.5, loop: true, synth: {}, names: '' };

const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** [src, cfg] for an invitation's data (used by the engine and by the studio) */
export function audioFor(data, base = '') {
  const mc = data.musicCfg || {}, src = mc.source === 'synth' ? null : /^(blob|data|https?):/.test(data.music || '') ? data.music : data.music ? base + data.music.replace(/^\//, '') : base + 'audio/track.mp3';
  const names = [data.couple?.brideAr, data.couple?.groomAr, data.couple?.bride, data.couple?.groom].filter(Boolean).join('');
  return [src, { ...mc, synth: data.synth || {}, names }];
}

export function createAudio(initialSrc, initialCfg = {}) {
  let src = initialSrc, C = { ...DEF, ...initialCfg };
  let ctx, master, el, node, timer, mode = null, playing = false, ready = null, dest = null;
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f(playing));
  const probe = () => (ready ||= fetch(src, { method: 'HEAD' }).then((r) => r.ok && (r.headers.get('content-type') || '').startsWith('audio')).catch(() => false));

  function ensureCtx() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  }
  function reverb(sec = 2.6) {
    const len = ctx.sampleRate * sec, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const cv = ctx.createConvolver(); cv.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.55; cv.connect(wet); wet.connect(master);
    return cv;
  }

  /* ------------------------------------------------ personal generative composer */
  function synth() {
    const P = C.synth || {}, M = MOODS[P.mood] || MOODS.tender, key = Number.isFinite(+P.key) ? +P.key : 2;
    const tempo = Math.max(0.6, Math.min(1.6, +P.tempo || 1)), density = Math.max(0, Math.min(1, P.density ?? 0.55));
    const rnd = rng(hash(`${P.seed || 0}|${C.names}|${P.mood || 'tender'}`));
    const root = 146.83 * 2 ** (key / 12 - 2 / 12); // key 2 = D (keeps the original voicing)
    const hz = (semi) => root * 2 ** (semi / 12);
    const rv = reverb(M.decay + 0.6), dry = ctx.createGain(); dry.gain.value = 0.7; dry.connect(master);
    let tone = dry; if (M.lp) { tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = M.lp; tone.connect(dry); tone.connect(rv); }
    // motif spelled from the names: each letter picks a scale degree
    const motif = [...(C.names || 'invite')].slice(0, 8).map((ch) => { const c = ch.codePointAt(0); return M.scale[c % M.scale.length] + (c % 3 === 0 ? 12 : 0); });
    let step = 0;
    const pluck = (semi, t, v = 0.15, dec = M.decay) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = M.wave; o.frequency.value = hz(semi);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + dec);
      o.connect(g); g.connect(tone); if (!M.lp) g.connect(rv); o.start(t); o.stop(t + dec + 0.2);
    };
    const pad = (chord, t) => chord.forEach((s) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = hz(s) / 2; o.detune.value = (rnd() - 0.5) * 12;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(M.pad, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 5.4);
      o.connect(g); g.connect(rv); o.start(t); o.stop(t + 5.6);
    });
    const tick = () => {
      const t = ctx.currentTime + 0.05, bar = Math.floor(step / 8), pos = step % 8, chord = M.chords[bar % M.chords.length];
      if (pos === 0) { pad(chord, t); if (M.lp) pluck(chord[0] - 12, t, 0.1, M.decay + 1); }
      if (rnd() < 0.45 + 0.5 * density || pos % 4 === 0) pluck(chord[pos % chord.length] + (pos < 4 ? 0 : 12), t, 0.12);
      if (bar % 4 === 3) pluck(motif[pos % motif.length] + 12, t + 0.02, 0.1, M.decay + 0.4); // the couple's motif, every 4th bar
      else if (pos % 2 === 1 && rnd() < density * 0.55) pluck(M.scale[Math.floor(rnd() * M.scale.length)] + 12, t + 0.03, 0.065);
      step++;
    };
    tick(); timer = setInterval(tick, (60 / (M.bpm * tempo) / 2) * 1000);
  }

  function fileMode() {
    mode = 'file'; el = new Audio(src); el.preload = 'auto'; el.loop = false;
    const seek = () => { try { el.currentTime = Math.max(0, +C.start || 0); } catch { /* not seekable yet */ } };
    el.addEventListener('loadedmetadata', seek);
    el.addEventListener('ended', () => { if (C.loop !== false && playing) { seek(); el.play().catch(() => {}); } });
    node = ctx.createMediaElementSource(el); node.connect(master);
  }

  function teardown() {
    clearInterval(timer); timer = null;
    try { el?.pause(); } catch { /* ignore */ }
    try { node?.disconnect(); } catch { /* ignore */ }
    el = node = null; mode = null; ready = null;
    if (ctx) { master.disconnect(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); if (dest) master.connect(dest); }
  }

  async function start() {
    ensureCtx();
    if (ctx.state === 'suspended') await ctx.resume();
    if (!mode) {
      const useFile = C.source === 'file' || (C.source !== 'synth' && src && (await probe()));
      if (useFile && src) fileMode(); else { mode = 'synth'; synth(); }
    }
    if (mode === 'file') await el.play().catch(() => {});
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(Math.max(0, Math.min(1, +C.volume || 0.9)), ctx.currentTime + Math.max(0.05, +C.fade || 1.5));
    playing = true; emit();
  }
  function stop() {
    if (!ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    if (mode === 'file') setTimeout(() => !playing && el?.pause(), 700);
    if (mode === 'synth') setTimeout(() => { if (!playing) { clearInterval(timer); timer = null; mode = null; } }, 800);
    playing = false; emit();
  }
  /** swap track/composition live (studio edits); keeps playing if it was playing */
  async function configure(newSrc, cfg = {}) {
    const was = playing; src = newSrc; C = { ...DEF, ...cfg };
    if (ctx) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.value = 0; }
    teardown(); playing = false; emit();
    if (was) await start();
  }
  /** short paper-rustle (filtered noise bursts) */
  function rustle() {
    ensureCtx(); if (ctx.state === 'suspended') ctx.resume();
    const dur = 0.7, buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > 0.9 ? 1 : 0.25) * Math.sin((Math.PI * i) / d.length);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.value = 0.45;
    s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
  }
  /** MediaStream of the music (for recording video invitations) */
  const stream = () => { ensureCtx(); if (!dest) { dest = ctx.createMediaStreamDestination(); master.connect(dest); } return dest.stream; };
  return { start, stop, rustle, configure, stream, toggle: () => (playing ? stop() : start()), get playing() { return playing; }, on: (f) => (listeners.add(f), () => listeners.delete(f)) };
}
