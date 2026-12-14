/* pof Maker Space · Schmuck: Band um eine (ovale) Kontur. Ring = Kreis, Armband = Ellipse. Achse = z, wird liegend (Achse nach oben) gedruckt, also ohne Stützen.
   Außen entsteht das Muster, innen bleibt es glatt. Einheiten mm. */
export const MUSTER = [['glatt', 'Glatt'], ['rippe', 'Rippen'], ['kapsel', 'Kapseln'], ['schuppe', 'Schuppen'], ['stachel', 'Noppen'], ['welle', 'Wellen']];
export const PROFIL = [['flach', 'Flach'], ['bombiert', 'Gewölbt'], ['kante', 'Kante']];
const SM = x => x * x * (3 - 2 * x);

function muster(m, u, fz, p) {
  const ph = 2 * Math.PI * p.cols * u, H = p.h;
  if (m === 'glatt') return 0;
  if (m === 'rippe') return Math.pow(Math.abs(Math.cos(ph / 2)), 0.6) * (0.75 + 0.25 * Math.sin(Math.PI * fz));
  if (m === 'welle') return 0.5 + 0.5 * Math.sin(ph / 2 + fz * Math.PI * 2 * Math.max(1, H / 9));
  if (m === 'stachel') { const rows = Math.max(2, Math.round(H / 4)), row = Math.floor(fz * rows * 0.999), a = Math.max(0, Math.cos(ph + (row % 2) * Math.PI)); return Math.pow(a, 3) * Math.pow(Math.sin(Math.PI * ((fz * rows) % 1)), 2) * 1.3; }
  if (m === 'kapsel') { const rows = Math.max(2, Math.round(H / 7)), row = Math.floor(fz * rows * 0.999), a = Math.cos(ph / 2 + (row % 2) * Math.PI / 2), cap = Math.sin(Math.PI * ((fz * rows) % 1)); return Math.pow(Math.max(0, a), 0.5) * cap; }
  const tw = 2 * Math.PI * fz * 1.1, a = Math.cos(ph + tw * 1.5), b = Math.cos(ph - tw * 1.5); return Math.pow(Math.max(0, Math.max(a, b)), 2.2);
}
function wand(profil, t, f) { /* Wandstärke über die Höhe: Überhänge bleiben flach (≤ ca. 30°) */
  if (profil === 'bombiert') return t * (0.62 + 0.38 * Math.sin(Math.PI * f));
  if (profil === 'kante') return t * (0.55 + 0.45 * SM(Math.min(1, Math.min(f, 1 - f) * 5)));
  return t;
}
/* p: a, b = Halbachsen innen (mm), n = Superellipsen-Exponent, h, wand, tiefe, cols, muster, profil, luecke (Grad, 0 = geschlossen) */
export function band(p, NT, NZ) {
  const n = p.n || 2, a = p.a, b = p.b, H = p.h, closed = !(p.luecke > 0.5), g = (p.luecke || 0) * Math.PI / 180, t0 = closed ? 0 : g / 2 + Math.PI / 2, t1 = closed ? 2 * Math.PI : 2 * Math.PI - g / 2 + Math.PI / 2;
  const NP = closed ? NT : NT + 1, px = new Float64Array(NP), py = new Float64Array(NP), s = new Float64Array(NP + 1);
  for (let i = 0; i < NP; i++) { const t = t0 + (t1 - t0) * i / (closed ? NT : NT), c = Math.cos(t), si = Math.sin(t), r = Math.pow(Math.pow(Math.abs(c) / a, n) + Math.pow(Math.abs(si) / b, n), -1 / n); px[i] = r * c; py[i] = r * si; }
  for (let i = 0; i < NP; i++) { const j = closed ? (i + 1) % NP : Math.min(i + 1, NP - 1); s[i + 1] = s[i] + Math.hypot(px[j] - px[i], py[j] - py[i]); }
  const per = closed ? s[NP] : s[NP - 1] + 1e-9, nx = new Float64Array(NP), ny = new Float64Array(NP);
  for (let i = 0; i < NP; i++) { const j = closed ? (i + 1) % NP : Math.min(i + 1, NP - 1), k = closed ? (i + NP - 1) % NP : Math.max(i - 1, 0); let tx = px[j] - px[k], ty = py[j] - py[k]; const l = Math.hypot(tx, ty) || 1; nx[i] = ty / l; ny[i] = -tx / l; }
  const V = [], F = [], add = (x, y, z) => { V.push(x, y, z); return V.length / 3 - 1; };
  const oid = (i, j) => i * NP + j;
  for (let i = 0; i < NZ; i++) { const f = i / (NZ - 1), z = f * H, w = wand(p.profil, p.wand, f), fade = Math.min(1, z / 1.8) * Math.min(1, (H - z) / 1.8);
    for (let j = 0; j < NP; j++) { const u = s[j] / per, ende = closed ? 1 : SM(Math.min(1, Math.min(s[j], per - s[j]) / 4)); const o = w + p.tiefe * muster(p.muster, u, f, p) * fade * ende; V.push(px[j] + nx[j] * o, py[j] + ny[j] * o, z); } }
  const jn = j => closed ? (j + 1) % NP : j + 1, last = closed ? NP : NP - 1;
  for (let i = 0; i < NZ - 1; i++) for (let j = 0; j < last; j++) { const A = oid(i, j), B = oid(i, jn(j)), C = oid(i + 1, jn(j)), D = oid(i + 1, j); F.push(A, B, C, A, C, D); }
  const ib = V.length / 3; for (let j = 0; j < NP; j++) V.push(px[j], py[j], 0);
  const it = V.length / 3; for (let j = 0; j < NP; j++) V.push(px[j], py[j], H);
  for (let j = 0; j < last; j++) { const j2 = jn(j); F.push(ib + j, it + j2, ib + j2, ib + j, it + j, it + j2); }
  for (let j = 0; j < last; j++) { const j2 = jn(j); const A = oid(NZ - 1, j), B = oid(NZ - 1, j2); F.push(A, it + j2, it + j, A, B, it + j2);  /* oben */
    const C = oid(0, j), D = oid(0, j2); F.push(C, ib + j, ib + j2, C, ib + j2, D); }                                                 /* unten */
  if (!closed) { /* Enden: Fächer vom inneren Eckpunkt */
    const cap = (j, flip) => { const fan = []; for (let i = 0; i < NZ - 1; i++) fan.push([ib + j, oid(i, j), oid(i + 1, j)]); fan.push([ib + j, oid(NZ - 1, j), it + j]); fan.forEach(t => flip ? F.push(t[0], t[2], t[1]) : F.push(...t)); };
    cap(0, false); cap(NP - 1, true); }
  return {V: Float32Array.from(V), F: Uint32Array.from(F)};
}
export function umfangEllipse(a, b, n) { let L = 0, px = 0, py = 0; const N = 720; for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), r = Math.pow(Math.pow(Math.abs(c) / a, n) + Math.pow(Math.abs(s) / b, n), -1 / n), x = r * c, y = r * s; if (i) L += Math.hypot(x - px, y - py); px = x; py = y; } return L; }
