// Background music. Uses /audio/track.mp3 (or data.music) when it exists, otherwise a
// soft generative harp-and-pad ambience synthesised with WebAudio so the demo always has sound.
export function createAudio(src) {
  let ctx, master, el, timer, mode = null, playing = false, ready = null;
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f(playing));

  const probe = () => (ready ||= fetch(src, { method: 'HEAD' }).then((r) => r.ok && (r.headers.get('content-type') || '').startsWith('audio')).catch(() => false));

  function ensureCtx() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  }
  function reverb() {
    const len = ctx.sampleRate * 2.6, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const cv = ctx.createConvolver(); cv.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.55; cv.connect(wet); wet.connect(master);
    return cv;
  }
  function synth() {
    const rv = reverb();
    const dry = ctx.createGain(); dry.gain.value = 0.7; dry.connect(master);
    const chords = [[146.83, 220, 293.66, 369.99], [123.47, 185, 246.94, 369.99], [196, 293.66, 392, 493.88], [220, 277.18, 329.63, 440]];
    const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 739.99];
    let step = 0;
    const pluck = (f, t, v = 0.16) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + 2.2);
      o.connect(g); g.connect(dry); g.connect(rv); o.start(t); o.stop(t + 2.4);
    };
    const pad = (freqs, t) => freqs.forEach((f) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f / 2; o.detune.value = (Math.random() - 0.5) * 12;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 5.2);
      o.connect(g); g.connect(rv); o.start(t); o.stop(t + 5.4);
    });
    const tick = () => {
      const t = ctx.currentTime + 0.05, chord = chords[Math.floor(step / 8) % chords.length];
      if (step % 8 === 0) pad(chord, t);
      pluck(chord[step % 4] * (step % 8 < 4 ? 1 : 2), t, 0.13);
      if (step % 2 === 1 && Math.random() > 0.35) pluck(scale[Math.floor(Math.random() * scale.length)], t + 0.3, 0.07);
      step++;
    };
    tick(); timer = setInterval(tick, 700);
  }

  async function start() {
    ensureCtx();
    if (ctx.state === 'suspended') await ctx.resume();
    if (!mode) {
      if (await probe()) {
        mode = 'file'; el = new Audio(src); el.loop = true; el.preload = 'auto';
        const node = ctx.createMediaElementSource(el); node.connect(master);
      } else { mode = 'synth'; synth(); }
    }
    if (mode === 'file') await el.play().catch(() => {});
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
    playing = true; emit();
  }
  function stop() {
    if (!ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    if (mode === 'file') setTimeout(() => !playing && el.pause(), 700);
    playing = false; emit();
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
  return { start, stop, rustle, toggle: () => (playing ? stop() : start()), get playing() { return playing; }, on: (f) => (listeners.add(f), () => listeners.delete(f)) };
}
