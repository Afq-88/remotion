// Frame-accurate export: every frame is rendered (not screen-recorded), encoded with WebCodecs and muxed to MP4
// (H.264 + AAC where the browser can, otherwise WebM). Faster than real time on most machines; never drops frames.
import { createRenderer, ensureFonts } from './render.js';
import { renderSoundtrack } from './score.js';
import { canvas } from './util.js';

export const RESOLUTIONS = { 1: '1080p (أعلى جودة)', 0.6667: '720p (أخف للواتساب)' };

export async function exportFilm(film, { scale = 1, fps = 30, fileBuffer = null, onProgress = () => {}, signal } = {}) {
  const MB = await import('mediabunny');
  await ensureFonts(film);
  const c = canvas(2, 2), r = createRenderer(c, { scale }); r.setFilm(film, scale);
  let [W, H] = r.size; if (W % 2 || H % 2) { W -= W % 2; H -= H % 2; }
  const total = r.total, n = Math.ceil(total * fps);
  if (!('VideoEncoder' in window)) throw new Error('هذا المتصفح لا يدعم ترميز الفيديو (WebCodecs). استخدم Chrome أو Edge أو Safari 17+.');
  let fmt = 'mp4', vcodec = await MB.getFirstEncodableVideoCodec(['avc', 'hevc'], { width: W, height: H });
  let acodec = vcodec && (await MB.getFirstEncodableAudioCodec(['aac', 'opus']));
  if (!vcodec) { fmt = 'webm'; vcodec = await MB.getFirstEncodableVideoCodec(['vp9', 'vp8', 'av1'], { width: W, height: H }); acodec = await MB.getFirstEncodableAudioCodec(['opus']); }
  if (!vcodec) throw new Error('لا يوجد ترميز فيديو متاح في هذا المتصفح.');
  onProgress(0, 'تحضير الموسيقى…');
  const audio = acodec ? await renderSoundtrack(film, fileBuffer) : null;
  const output = new MB.Output({ format: fmt === 'mp4' ? new MB.Mp4OutputFormat({ fastStart: 'in-memory' }) : new MB.WebMOutputFormat(), target: new MB.BufferTarget() });
  const vs = new MB.CanvasSource(c, { codec: vcodec, bitrate: scale >= 1 ? 8e6 : 3.5e6, keyFrameInterval: 2, sizeChangeBehavior: 'cover' });
  output.addVideoTrack(vs, { frameRate: fps });
  let as = null; if (audio) { as = new MB.AudioBufferSource({ codec: acodec, bitrate: 192e3 }); output.addAudioTrack(as); }
  await output.start();
  if (as) await as.add(audio);
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    if (signal?.aborted) { await output.cancel(); throw new Error('أُلغي التصدير'); }
    r.frame(i / fps); await vs.add(i / fps, 1 / fps);
    if (i % 5 === 0) { const el = (performance.now() - t0) / 1000, eta = (el / (i + 1)) * (n - i - 1); onProgress((i + 1) / n, `إطار ${i + 1} من ${n} · متبقٍ ~${Math.ceil(eta)} ث`); await new Promise((res) => setTimeout(res, 0)); }
  }
  onProgress(1, 'إنهاء الملف…');
  await output.finalize();
  const blob = new Blob([output.target.buffer], { type: fmt === 'mp4' ? 'video/mp4' : 'video/webm' });
  return { blob, ext: fmt, codec: `${vcodec}${acodec ? ' + ' + acodec : ''}`, W, H, seconds: total, renderSec: (performance.now() - t0) / 1000 };
}

/** a still (poster / thumbnail) at time t */
export async function still(film, t, { scale = 1, type = 'image/png' } = {}) {
  await ensureFonts(film);
  const c = canvas(2, 2), r = createRenderer(c, { scale }); r.setFilm(film, scale); r.frame(t);
  return new Promise((res) => c.toBlob(res, type, 0.92));
}
