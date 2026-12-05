/**
 * Motion system — every animation in the invitation reads its feel from these tokens,
 * so motion is a *designed language* (one personality per invitation), not random tweens.
 *
 * Principles baked in:
 *  1. Entrances decelerate (ease-out), exits accelerate (ease-in) and run ~25% faster.
 *  2. Distance travelled is small (12–40px): motion guides the eye, it never shouts.
 *  3. Stagger 40–140ms: fast enough to read as one gesture, slow enough to see order.
 *  4. One focal motion at a time — hero choreography stays under ~3.5s.
 *  5. Parallax depth is proportional: far layers move least.
 *  6. prefers-reduced-motion → crossfades only.
 */
export const MOTION = {
  grand: {
    name: 'ملكي سينمائي', en: 'Grand', mood: 'مهيب · بطيء · فخم',
    why: 'إيقاع بطيء مع تباطؤ حاد في النهاية (expo.out) يُعطي إحساس الثقل والفخامة؛ يناسب الأعراس الملكية والتراثية.',
    speed: 0.85, dist: 36, stagger: 0.14, enter: 'expo.out', exit: 'power2.in', soft: 'power3.out', spring: 'power3.out', parallax: 1.15, reveal: 'wipe', blur: 14, idle: true, breathe: true, envelope: 1.15,
  },
  silk: {
    name: 'حرير ناعم', en: 'Silk', mood: 'رومانسي · انسيابي · هادئ',
    why: 'منحنيات sine/power2 بلا ارتداد ومسافات قصيرة؛ حركة تشبه القماش تناسب الأجواء الرومانسية والحدائق.',
    speed: 0.9, dist: 24, stagger: 0.1, enter: 'power2.out', exit: 'power1.in', soft: 'sine.out', spring: 'sine.out', parallax: 0.85, reveal: 'wipe', blur: 10, idle: true, breathe: true, envelope: 1.05,
  },
  crisp: {
    name: 'عصري حاد', en: 'Crisp', mood: 'نظيف · سريع · واثق',
    why: 'مدد قصيرة وتسارع قوي مع مسافات صغيرة؛ يعطي طابعاً عصرياً بسيطاً للمناسبات الرسمية والتخرج.',
    speed: 1.25, dist: 18, stagger: 0.06, enter: 'power4.out', exit: 'power3.in', soft: 'power3.out', spring: 'power3.out', parallax: 0.6, reveal: 'rise', blur: 0, idle: false, breathe: false, envelope: 0.8,
  },
  festive: {
    name: 'احتفالي مرِح', en: 'Festive', mood: 'مبهج · نابض · حيوي',
    why: 'ارتداد خفيف (back.out) وتتابع أسرع يمنح الحركة روحاً؛ مثالي لأعياد الميلاد والمواليد والخطوبة.',
    speed: 1.05, dist: 30, stagger: 0.09, enter: 'back.out(1.4)', exit: 'power2.in', soft: 'power3.out', spring: 'back.out(2.2)', parallax: 0.9, reveal: 'rise', blur: 4, idle: true, breathe: true, envelope: 0.95,
  },
  still: {
    name: 'هادئ جداً', en: 'Still', mood: 'ساكن · تأمّلي · بسيط',
    why: 'ظهور تدريجي (fade) بلا حركة مكانية تقريباً؛ للجمهور الأكبر سناً أو لمن يفضّل البساطة المطلقة وأفضل أداءً على الأجهزة الضعيفة.',
    speed: 1, dist: 8, stagger: 0.08, enter: 'sine.out', exit: 'sine.in', soft: 'sine.out', spring: 'sine.out', parallax: 0.25, reveal: 'fade', blur: 0, idle: false, breathe: false, envelope: 0.9,
  },
};
export const MOTION_IDS = Object.keys(MOTION);
/** sensible default personality per art theme / event */
export const DEFAULT_MOTION = { mediterranean: 'silk', 'kuwaiti-heritage': 'grand', garden: 'silk', 'royal-night': 'grand' };
export const EVENT_MOTION = { birthday: 'festive', baby: 'festive', graduation: 'crisp', engagement: 'silk' };

/** resolved tokens for an invitation: preset + user overrides {preset, speed, dist, parallax, idle} */
export function motionOf(d = {}) {
  const m = d.motion || {}, id = MOTION[m.preset] ? m.preset : EVENT_MOTION[d.event] || DEFAULT_MOTION[d.theme] || 'silk';
  const p = { ...MOTION[id], id };
  if (m.speed) p.speed *= m.speed;
  if (m.dist != null && m.dist !== '') p.dist *= m.dist;
  if (m.parallax != null && m.parallax !== '') p.parallax *= m.parallax;
  if (m.idle === false) { p.idle = false; p.breathe = false; }
  return p;
}
/** seconds → seconds for this personality (higher speed = shorter) */
export const sec = (M, s) => s / M.speed;
/** seconds until the focal content (names, date, city) has fully arrived — the "attention budget" (the scroll cue is decoration) */
export function heroBudget(M) { return sec(M, 2.1) + sec(M, 1) + M.stagger * 1.6; }
