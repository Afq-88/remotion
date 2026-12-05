// Lists the engine files a deployable invitation needs (used by the Studio's "Download site" export).
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const dir = process.argv[2] || 'dist', base = process.argv[3] || '/', entry = process.argv[4] || 'index.html';
const walk = (p) => readdirSync(p).flatMap((n) => { const f = join(p, n); return statSync(f).isDirectory() ? walk(f) : [relative(dir, f).split('\\').join('/')]; });
const skip = (f) => /^(data|og|studio|audio)\//.test(f) || /^studio|engine-manifest|^admin/.test(f) || /^assets\/(studio|admin)/.test(f);
const files = walk(dir).filter((f) => !skip(f) && !f.endsWith('/index.html') || f === 'index.html');
writeFileSync(join(dir, 'engine-manifest.json'), JSON.stringify({ base, entry, files: files.filter((f) => !/^studio\.html$/.test(f)) }, null, 1));
console.log('manifest:', files.length, 'files');
