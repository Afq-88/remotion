// Post-build: emit dist/<slug>/index.html per invitation with its own Open Graph tags
// (WhatsApp's crawler doesn't run JS, so previews must be in the static HTML).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const tpl = readFileSync(join(dist, 'index.html'), 'utf8');
const origin = (process.env.SITE_URL || '').replace(/\/$/, ''); // e.g. https://invite.example.com
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

for (const f of readdirSync(join(dist, 'data')).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(join(dist, 'data', f), 'utf8'));
  const og = d.og || {};
  const img = og.image || `/og/${d.slug}.png`;
  const hasImg = existsSync(join(dist, img));
  const abs = (u) => (origin ? origin + u : u);
  const block = `<!--OG-->
  <meta name="invite-slug" content="${d.slug}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(og.title || d.slug)}" />
  <meta property="og:description" content="${esc(og.description || '')}" />
  <meta property="og:url" content="${abs('/' + d.slug)}" />
  ${hasImg ? `<meta property="og:image" content="${abs(img)}" />\n  <meta property="og:image:width" content="1200" />\n  <meta property="og:image:height" content="630" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="robots" content="noindex" />
  <!--/OG-->`;
  const html = tpl.replace(/<!--OG-->[\s\S]*<!--\/OG-->/, block).replace(/<title>.*<\/title>/, `<title>${esc(og.title || d.slug)}</title>`);
  mkdirSync(join(dist, d.slug), { recursive: true });
  writeFileSync(join(dist, d.slug, 'index.html'), html);
  console.log('page:', `/${d.slug}`);
}
