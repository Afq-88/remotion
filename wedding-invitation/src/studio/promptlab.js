// Turns the project's palette + concept into ready-to-paste prompts for Midjourney / Nano Banana.
const NAMED = { 'ivory': '#f8f3ea', 'blush pink': '#f0c4cc', 'dusty rose': '#d79aa6', 'dusty lavender': '#b49bd3', 'lilac': '#cdbbe6', 'deep Mediterranean blue': '#2f5f9a', 'navy': '#16254d', 'midnight navy': '#0a1330', 'sage green': '#8fae8b', 'emerald': '#1f6a52', 'deep forest green': '#0f2a27', 'warm gold': '#c9a24c', 'soft gold': '#d9b86a', 'desert sand': '#e5cfa0', 'burgundy': '#7a1f33', 'Sadu red': '#9b2335', 'terracotta': '#c9795f', 'peach': '#f6c7a8', 'butter yellow': '#f6e3a8', 'powder blue': '#b9d3ea', 'charcoal': '#2b2b33', 'warm grey': '#a9a49a', 'mauve': '#9a6f86', 'teal': '#2f7f86', 'coral': '#e8806a' };
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const colorName = (hex) => { const a = rgb(hex); let best = '', d = 1e9; for (const [k, v] of Object.entries(NAMED)) { const b = rgb(v), dd = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (dd < d) { d = dd; best = k; } } return best; };
export const CONCEPTS = {
  mediterranean: 'a breathtaking cliffside Mediterranean coastal village at golden hour, pastel houses stacked on steep cliffs, deep blue sea with tiny white sailboats, blossoming almond and bougainvillea branches',
  'kuwaiti-heritage': 'Kuwait Towers silhouette at sunset over the calm Arabian Gulf, traditional wooden dhow boats, soft golden haze, palm fronds and desert roses',
  garden: 'a dreamy English-style rose garden in spring, a flower-covered wooden pergola arch on rolling green hills, peonies and roses, soft morning light',
  'royal-night': 'a majestic domed palace with slender minarets on the waterfront under a crescent moon and stars, golden lit arches reflected in calm water, geometric Islamic star ornaments',
};
export function promptPack({ theme, palette, concept, event, extra = '' }) {
  const cols = palette.length ? palette.map(colorName) : ['dusty lavender', 'blush pink', 'ivory', 'sage green', 'soft gold'];
  const list = [...new Set(cols)].join(', ');
  const idea = (concept || CONCEPTS[theme] || CONCEPTS.mediterranean) + (extra ? `, ${extra}` : '');
  const STYLE = `STYLE LOCK: hand-painted gouache and oil illustration, visible soft brush strokes, romantic editorial stationery aesthetic, muted luxurious palette of [${list}], gentle diffused light, fine paper texture, no text, no letters, no watermark, no people, ultra-detailed, print quality --ar 9:16 --style raw --stylize 250`;
  const files = [
    ['hero-sky', 'سماء الغلاف (طبقة ١)', `Empty painterly sky with layered soft clouds and a glowing horizon, very airy and minimal, seamless vertical composition, calm center area left empty for names. ${STYLE}`],
    ['hero-scene', 'المعلم (طبقة ٢ — اجعل الأعلى شفافاً)', `${idea}, scenery only on the lower 60% of the frame, the upper 40% completely empty and transparent background. ${STYLE}`],
    ['hero-fore', 'المقدمة (طبقة ٣ — شفافة)', `Foreground framing only: lush blossoming branches and flowers in the four corners, centre fully empty, isolated on transparent background. ${STYLE}`],
    ['frame', 'إطار العدّاد (3:4)', `Rectangular decorative frame made of lush blossoming flowers and leaves, thin elegant border, completely empty ivory centre, isolated, transparent background. ${STYLE.replace('--ar 9:16', '--ar 3:4')}`],
    ['clouds', 'خلفية القصة', `Soft dreamy sky with layered pastel clouds, painterly, very airy and minimal, seamless horizontally tileable. ${STYLE}`],
    ['venue', 'لوحة القاعة (داكنة)', `${idea}, at blue hour, dark moody tones with warm candle or lantern highlights, the lower half fading to deep dark colour for text overlay. ${STYLE}`],
  ];
  const icons = `Single small painted vignette icon of [a champagne toast / a wedding cake / a bouquet of roses / a dinner table setting / a dancing couple's shoes / sparkler / a crescent moon], centered, isolated on transparent background, ${STYLE.replace('--ar 9:16', '--ar 1:1')}`;
  return { list, items: files.map(([file, title, prompt]) => ({ file, title, prompt })), icons, post: ['ارفع الدقة ×2 (Magnific / Topaz)', 'أزل الخلفية للطبقات الشفافة (remove.bg)', `صدّر WebP بعرض 1290px وجودة ٨٠٪ وسمِّ الملفات حسب العمود: ${files.map((f) => f[0]).join(' · ')}`, 'ارفعها من «المظهر ← رسوماتك الخاصة»'] };
}
