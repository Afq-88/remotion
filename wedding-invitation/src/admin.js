const $ = (s) => document.querySelector(s);
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alike characters (i l o 0 1)
const token = (used) => { let t; do { const b = crypto.getRandomValues(new Uint8Array(8)); t = [...b].map((x) => ALPHA[x % ALPHA.length]).join(''); } while (used.has(t)); used.add(t); return t; };
const AUD = new Set(['women', 'men', 'all']);
let rows = [];

function generate() {
  const base = $('#base').value.trim().replace(/\/$/, ''), slug = $('#slug').value.trim(), used = new Set();
  rows = $('#list').value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const [name, seats, aud, phone] = line.split(/[,\t;،]/).map((x) => x.trim());
    const t = token(used), link = `${base}/${slug}?g=${t}`;
    const guest = { name, seats: Math.max(1, parseInt(seats, 10) || 1), audience: AUD.has(aud) ? aud : 'all' };
    const text = $('#msg').value.replaceAll('{name}', name).replaceAll('{link}', link);
    const digits = (phone || '').replace(/\D/g, '');
    return { ...guest, token: t, link, phone: digits, wa: `https://wa.me/${digits}?text=${encodeURIComponent(text)}` };
  });
  const tb = $('#out tbody'); tb.innerHTML = '';
  rows.forEach((r, i) => {
    const tr = document.createElement('tr');
    const cells = [i + 1, r.name, r.seats, r.audience];
    cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.append(td); });
    const t1 = document.createElement('td'); const code = document.createElement('code'); code.textContent = r.token; t1.append(code);
    const t2 = document.createElement('td'); const a2 = document.createElement('a'); a2.href = r.link; a2.target = '_blank'; a2.rel = 'noopener'; a2.textContent = 'فتح'; t2.append(a2);
    const t3 = document.createElement('td'); const a3 = document.createElement('a'); a3.href = r.wa; a3.target = '_blank'; a3.rel = 'noopener'; a3.textContent = 'إرسال واتساب'; t3.append(a3);
    tr.append(t1, t2, t3); tb.append(tr);
  });
  $('#out').hidden = !rows.length; $('#csv').disabled = $('#json').disabled = !rows.length;
  $('#status').textContent = rows.length ? `تم توليد ${rows.length} رابط ✔` : '';
}
const csvCell = (v) => `"${String(v).replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
function downloadCsv() {
  const head = ['name', 'seats', 'audience', 'phone', 'token', 'link', 'whatsapp'];
  const body = rows.map((r) => [r.name, r.seats, r.audience, r.phone, r.token, r.link, r.wa].map(csvCell).join(','));
  const blob = new Blob(['﻿' + [head.join(','), ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${$('#slug').value.trim()}-guests.csv` });
  document.body.append(a); a.click(); a.remove();
}
async function copyJson() {
  const g = Object.fromEntries(rows.map((r) => [r.token, { name: r.name, seats: r.seats, audience: r.audience }]));
  await navigator.clipboard.writeText(JSON.stringify(g, null, 2));
  $('#status').textContent = 'تم نسخ JSON ✔ الصقه داخل "guests"';
}
$('#go').addEventListener('click', generate); $('#csv').addEventListener('click', downloadCsv); $('#json').addEventListener('click', copyJson);
