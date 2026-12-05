// Optional: renders public/og/<slug>.png (1200×630) from each theme's hero art + the couple's names.
// Needs playwright:  npx playwright install chromium   (or point PLAYWRIGHT_MODULE at an existing install)
// You can skip this and drop your own 1200×630 PNG/JPG at public/og/<slug>.png instead.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(process.env.PLAYWRIGHT_MODULE || import.meta.url);
const { chromium } = require('playwright');
const out = join(root, 'public', 'og'); mkdirSync(out, { recursive: true });
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const files = readdirSync(join(root, 'public', 'data')).filter((f) => f.endsWith('.json'));
for (const f of files) {
  const d = JSON.parse(readFileSync(join(root, 'public', 'data', f), 'utf8')), t = pathToFileURL(join(root, 'public', 'themes', d.theme)).href;
  const kuw = d.theme === 'kuwaiti-heritage', ink = kuw ? '#fff1d6' : '#2f2f66';
  const layer = (n, pos) => `<img src="${t}/${n}.svg" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${pos}">`;
  const names = `${d.couple.brideAr} <i>&amp;</i> ${d.couple.groomAr}`;
  const date = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d.date));
  const html = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=Reem+Kufi:wght@600&family=IBM+Plex+Sans+Arabic&display=swap">
  <body style="margin:0;width:1200px;height:630px;position:relative;overflow:hidden;font-family:${kuw ? "'Reem Kufi'" : "'Aref Ruqaa'"},'Noto Naskh Arabic',serif;direction:rtl">
    ${layer('hero-sky', '50% 30%')}${layer('hero-scene', '50% 36%')}
    <div style="position:absolute;inset:0;background:radial-gradient(60% 70% at 50% 40%,${kuw ? 'rgba(30,10,40,.55)' : 'rgba(255,255,255,.8)'},transparent 75%)"></div>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${ink};text-align:center">
      <div style="font-size:30px;opacity:.9">دعوة زفاف</div><div style="font-size:150px;line-height:1.2;font-weight:700">${names}</div><div style="font-size:38px;margin-top:6px">${date}</div></div>
    <style>i{font-family:Georgia,serif;color:#b08d4e;font-weight:400}</style></body>`;
  const tmp = join(tmpdir(), `og-${d.slug}.html`); writeFileSync(tmp, html);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'networkidle' }).catch(() => {});
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, `${d.slug}.png`) }); console.log('og:', d.slug);
}
writeFileSync(join(out, '.gitkeep'), '');
await browser.close();
