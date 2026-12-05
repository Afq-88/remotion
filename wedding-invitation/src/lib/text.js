// Arabic calligraphic stretching: insert tatweel (ـ) after connectable letters. level 1–3 = how many letters are elongated.
const NO_JOIN = new Set([...'اأإآدذرزوؤةءى']);
export function kashida(s, lvl) {
  if (!lvl) return s;
  const a = [...s], AR = /[ء-ي]/; let out = '', left = lvl === 1 ? 1 : lvl === 2 ? 2 : 99;
  a.forEach((c, i) => { out += c; const nx = a[i + 1]; if (left > 0 && nx && AR.test(c) && AR.test(nx) && !NO_JOIN.has(c)) { out += 'ـ'; left--; } });
  return out;
}
