/* pof Maker Space · Schachbrett: Geometrie (reines JS, ohne three). Einheiten mm, z nach oben.
   Brett = zweiseitige Platte: unten (auf dem Druckbett) bunte Felder 1,2 mm, darüber ein einfarbiger Kern, dessen Oberseite das Schachmuster als Relief trägt.
   Schachtel = U-Profil mit Nut für die Platte als Schiebedeckel, Rückwand, niedrige Vorderkante, optional Fächer für die Figuren.
   Figuren = Stapel-Bausteine (stapel-kern.js) zu einem Körper verschmolzen. */
import {figurKoerper, figurDaten, figurPruefung, PIECES, REIHE} from './schach-figuren.js';
export {figurPruefung, figurDaten, PIECES, REIHE};

export const T_PLATTE = 4.0, T_FARBE = 1.2, RELIEF = 0.6;

/* ---- kleine Mesh-Helfer ---- */
export function Mesh() { return {V: [], F: []}; }
const vtx = (m, x, y, z) => { m.V.push(x, y, z); return m.V.length / 3 - 1; };
export function quad(m, a, b, c, d) { const i = vtx(m, ...a), j = vtx(m, ...b), k = vtx(m, ...c), l = vtx(m, ...d); m.F.push(i, j, k, i, k, l); }
export function box(m, x0, y0, z0, x1, y1, z1) {
  quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  quad(m, [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]);
  quad(m, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
  quad(m, [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]);
  quad(m, [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]);
  quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}
export function fertig(m) { return {V: Float32Array.from(m.V), F: Uint32Array.from(m.F)}; }
export function zusammen(list) { const V = [], F = []; let o = 0; list.forEach(g => { for (const v of g.V) V.push(v); for (const f of g.F) F.push(f + o); o += g.V.length / 3; }); return {V: Float32Array.from(V), F: Uint32Array.from(F)}; }
export function versetzt(g, dx, dy, dz, rot) { const V = Float32Array.from(g.V), c = rot ? Math.cos(rot) : 1, s = rot ? Math.sin(rot) : 0; for (let i = 0; i < V.length; i += 3) { const x = V[i], y = V[i + 1]; V[i] = x * c - y * s + dx; V[i + 1] = x * s + y * c + dy; V[i + 2] += dz; } return {V, F: g.F}; }
export function volumen(g) { let v = 0; const V = g.V, F = g.F; for (let f = 0; f < F.length; f += 3) { const a = F[f] * 3, b = F[f + 1] * 3, c = F[f + 2] * 3; v += (V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c])) / 6; } return Math.abs(v); }
export function ausmass(g) { const V = g.V, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], V[i + k]); mx[k] = Math.max(mx[k], V[i + k]); } return {mn, mx, b: mx[0] - mn[0], t: mx[1] - mn[1], h: mx[2] - mn[2]}; }
export function stl(g, name) { const nF = g.F.length / 3, buf = new ArrayBuffer(84 + nF * 50), dv = new DataView(buf), hdr = ('pof ' + name).slice(0, 79); for (let i = 0; i < hdr.length; i++) dv.setUint8(i, hdr.charCodeAt(i) & 127); dv.setUint32(80, nF, true); let o = 84; const V = g.V;
  for (let f = 0; f < nF; f++) { const a = g.F[f * 3] * 3, b = g.F[f * 3 + 1] * 3, c = g.F[f * 3 + 2] * 3; const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true); o += 12;
    for (const q of [a, b, c]) { dv.setFloat32(o, V[q], true); dv.setFloat32(o + 4, V[q + 1], true); dv.setFloat32(o + 8, V[q + 2], true); o += 12; } o += 2; }
  return buf; }

/* ---- Gitter-Block: Zellen (i,j) mit Unter- und Oberkante; Wände nur dort, wo kein Nachbar die Fläche verdeckt ---- */
function gitterBlock(xs, ys, zell) {
  const m = Mesh(), nx = xs.length - 1, ny = ys.length - 1, Z = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny) ? null : zell(i, j);
  const frei = (zb, zt, nb) => { /* Teil [zb,zt], der nicht vom Nachbarn [nb.zb,nb.zt] belegt ist */
    if (!nb) return [[zb, zt]]; const r = []; if (nb.zb > zb) r.push([zb, Math.min(zt, nb.zb)]); if (nb.zt < zt) r.push([Math.max(zb, nb.zt), zt]); return r.filter(x => x[1] - x[0] > 1e-6); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const c = zell(i, j); if (!c) continue; const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1];
    quad(m, [x0, y0, c.zt], [x1, y0, c.zt], [x1, y1, c.zt], [x0, y1, c.zt]);
    quad(m, [x0, y1, c.zb], [x1, y1, c.zb], [x1, y0, c.zb], [x0, y0, c.zb]);
    for (const [a, b] of frei(c.zb, c.zt, Z(i + 1, j))) quad(m, [x1, y0, a], [x1, y1, a], [x1, y1, b], [x1, y0, b]);
    for (const [a, b] of frei(c.zb, c.zt, Z(i - 1, j))) quad(m, [x0, y1, a], [x0, y0, a], [x0, y0, b], [x0, y1, b]);
    for (const [a, b] of frei(c.zb, c.zt, Z(i, j + 1))) quad(m, [x1, y1, a], [x0, y1, a], [x0, y1, b], [x1, y1, b]);
    for (const [a, b] of frei(c.zb, c.zt, Z(i, j - 1))) quad(m, [x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, b]);
  }
  return fertig(m);
}

/* ---- Farbverteilung der 8×8 Felder (Zufall ohne gleiche Nachbarn, Diagonal, Streifen, Schach, Karo) ---- */
function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function farbKarte(n, muster, seed) {
  const k = []; const R = rng(seed || 1);
  for (let j = 0; j < 8; j++) { k.push([]); for (let i = 0; i < 8; i++) {
    let c;
    if (muster === 'schach') c = (i + j) % 2 % n;
    else if (muster === 'diagonal') c = (i + j) % n;
    else if (muster === 'streifen') c = Math.floor(j / 2 + i * 0) % n;
    else if (muster === 'karo') c = ((i % 2) * 2 + (j % 2)) % n;
    else { const nein = new Set(); if (i) nein.add(k[j][i - 1]); if (j) nein.add(k[j - 1][i]); const ok = []; for (let q = 0; q < n; q++) if (!nein.has(q)) ok.push(q); c = ok.length ? ok[Math.floor(R() * ok.length)] : Math.floor(R() * n); }
    k[j].push(c); } }
  return k;
}

/* ---- Brett: Kern + je Farbe ein Teil ---- */
export function brett(P) {
  const B = P.B, r = P.rand, s = (B - 2 * r) / 8, xs = [-B / 2, -B / 2 + r], ys = [-B / 2, -B / 2 + r];
  for (let i = 1; i <= 8; i++) { xs.push(-B / 2 + r + s * i); ys.push(-B / 2 + r + s * i); } xs.push(B / 2); ys.push(B / 2);
  const rand = (i, j) => i === 0 || j === 0 || i === 9 || j === 9;
  const kern = gitterBlock(xs, ys, (i, j) => rand(i, j) ? {zb: 0, zt: T_PLATTE} : {zb: T_FARBE, zt: T_PLATTE - (((i + j) % 2) ? RELIEF : 0)});
  const karte = farbKarte(P.farben, P.muster, P.seed), tiles = [];
  for (let c = 0; c < P.farben; c++) { const g = gitterBlock(xs, ys, (i, j) => (!rand(i, j) && karte[j - 1][i - 1] === c) ? {zb: 0, zt: T_FARBE} : null); tiles.push(g.V.length ? g : null); }
  return {kern, tiles, karte, s, xs, ys};
}

/* ---- Figuren ---- */
export function figurGroesse(P) { const s = (P.B - 2 * P.rand) / 8; const u = Math.max(s * P.massstab / 100, P.mindest ? P.uMin : 0); return {s, u, geklemmt: P.mindest && s * P.massstab / 100 < P.uMin}; }
const cache = new Map();
export function figur(name, u, o) { const k = name + '|' + u.toFixed(2) + '|' + JSON.stringify(o || {}); if (!cache.has(k)) { if (cache.size > 40) cache.clear(); const {g} = figurKoerper(name, u, o); cache.set(k, g); } return cache.get(k); }
export function figurHoehe(name, u) { return figurDaten(name, u, {}).H; }
export function figurFuss(name, u) { return figurPruefung(figurDaten(name, u, {})).fuss; }
export function figurSatz(u, o) { /* 16 Figuren als Druck-Layout (4 × 4), Mittelpunkte */
  const L = [...REIHE, ...Array(8).fill('bauer')], pitch = Math.max(...Object.keys(PIECES).map(k => figurFuss(k, u))) + 5, parts = [], pos = [];
  L.forEach((n, i) => { const col = i % 4, row = Math.floor(i / 4), x = (col - 1.5) * pitch, y = (row - 1.5) * pitch; parts.push(versetzt(figur(n, u, o), x, y, 0)); pos.push({n, x, y}); });
  return {g: zusammen(parts), pos, pitch};
}
const fussMaxMin = u => Math.max(...Object.keys(PIECES).map(k => figurFuss(k, u)));
export function pruefeFiguren(P) {
  const {s, u, geklemmt} = figurGroesse(P), res = {}; let minD = 1e9, fussMin = 1e9, fussMax = 0, ueber = 0, ledge = 0, hMax = 0;
  Object.keys(PIECES).forEach(k => { const c = figurPruefung(figurDaten(k, u, {})); res[k] = c; fussMin = Math.min(fussMin, c.fuss); fussMax = Math.max(fussMax, c.fuss); minD = Math.min(minD, c.minD); ueber = Math.max(ueber, c.ueber); ledge = Math.max(ledge, c.ledge); hMax = Math.max(hMax, c.H); });
  const w = [];
  if (fussMin < 12) w.push({t: 'bad', m: `Kleinster Fuß nur Ø ${fussMin.toFixed(1)} mm – kippelig und wird unsauber. Mindestens 12 mm.`});
  if (minD < 2.4) w.push({t: 'bad', m: `Dünnste Stelle ${minD.toFixed(1)} mm – kaum mehr als eine Druckbahn, bricht leicht.`}); else if (minD < 3.6) w.push({t: 'warn', m: `Dünnste Stelle ${minD.toFixed(1)} mm (Spitzen): gerade noch sauber, mit „Figuren (fein)“ drucken.`});
  if (ueber > 58) w.push({t: 'warn', m: `Steilster Überhang ${Math.round(ueber)}°: untere Kanten können hängen.`});
  if (ledge > 2.6) w.push({t: 'warn', m: `Absatz von ${ledge.toFixed(1)} mm freitragend – kurzes Brücken, sollte gehen.`});
  if (fussMax > s - 1.5) w.push({t: 'warn', m: `Größter Fuß Ø ${fussMax.toFixed(1)} mm ist größer als das Feld (${s.toFixed(1)} mm) – Figuren stehen eng. Brett größer oder Maßstab kleiner.`});
  if (geklemmt) w.push({t: 'ok', m: `Felder sind nur ${s.toFixed(1)} mm groß. Damit die Figuren sauber werden, bleiben sie bei Mindestgröße (Faktor ${(u / s).toFixed(2)} der Feldgröße).`});
  if (s < 20 && !geklemmt) w.push({t: 'warn', m: `Felder unter 20 mm: Figuren werden klein. „Mindestgröße halten“ einschalten.`});
  const bMin = Math.ceil(((fussMaxMin(P.uMin)) + 1.5) * 8 + 2 * P.rand);
  return {bMin, s, u, geklemmt, fussMin, fussMax, minD, ueber, ledge, hMax, w, sauber: !w.some(x => x.t === 'bad')};
}

/* ---- Schachtel ---- */
export function schachtel(P, hMax) {
  const B = P.B, tol = P.tol, gd = 3.5, f = 2.4, Hc = hMax + 3, wb = 4, wf = 3, lip = 2.2;
  const xo = B / 2 + tol + 2.5, xg = B / 2 + tol, xc = B / 2 - gd, zg = f + Hc, zt = zg + T_PLATTE + tol + 0.1, zTop = zt + lip, L = B + wb + 0.4, yF = -L / 2, yB = L / 2;
  const prof = [[-xo, 0], [xo, 0], [xo, zTop], [xc, zTop], [xc, zt], [xg, zt], [xg, zg], [xc, zg], [xc, f], [-xc, f], [-xc, zg], [-xg, zg], [-xg, zt], [-xc, zt], [-xc, zTop], [-xo, zTop]];
  /* Ohr-Zerlegung des (konkaven) Profils in Dreiecke */
  const n = prof.length, idx = [...Array(n).keys()], tri = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inT = (p, a, b, c) => cr(a, b, p) >= -1e-9 && cr(b, c, p) >= -1e-9 && cr(c, a, p) >= -1e-9;
  let guard = 0; while (idx.length > 3 && guard++ < 500) { let cut = false; for (let k = 0; k < idx.length; k++) { const a = prof[idx[(k + idx.length - 1) % idx.length]], b = prof[idx[k]], c = prof[idx[(k + 1) % idx.length]]; if (cr(a, b, c) <= 1e-9) continue; let ok = true; for (const q of idx) { const p = prof[q]; if (p === a || p === b || p === c) continue; if (inT(p, a, b, c)) { ok = false; break; } } if (ok) { tri.push([idx[(k + idx.length - 1) % idx.length], idx[k], idx[(k + 1) % idx.length]]); idx.splice(k, 1); cut = true; break; } } if (!cut) break; }
  if (idx.length === 3) tri.push([idx[0], idx[1], idx[2]]);
  const m = Mesh(), y0 = yF, y1 = yB - wb;
  for (let k = 0; k < n; k++) { const p = prof[k], q = prof[(k + 1) % n]; quad(m, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); } /* Seiten: Normale zeigt bei gegen den Uhrzeigersinn laufendem Profil nach außen (x, z) → in y-Richtung extrudiert passt die Reihenfolge nicht, deshalb unten geprüft */
  const A = fertig(m);
  /* Orientierung prüfen: Normale der ersten Außenfläche (Boden, z=0) muss nach unten zeigen */
  const flip = (() => { const V = A.V, F = A.F; const a = F[0] * 3, b = F[1] * 3, c = F[2] * 3; const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2]; const nz = ux * vy - uy * vx, ny = uz * vx - ux * vz, nx = uy * vz - uz * vy; return ny > 0 ? false : true; })();
  /* Bodenkante (p0→p1, z=0, Außennormale −z): wir wollen (0,0,-1); die Seitenfläche läuft in +y: Normale = (p→q) × (y) */
  const sides = Mesh(); for (let k = 0; k < n; k++) { const p = prof[k], q = prof[(k + 1) % n]; const dx = q[0] - p[0], dz = q[1] - p[1];
    /* Außennormale bei CCW-Profil: (dz, -dx) */ const ox = dz, oz = -dx; const P0 = [p[0], y0, p[1]], P1 = [q[0], y0, q[1]], P2 = [q[0], y1, q[1]], P3 = [p[0], y1, p[1]];
    /* (P1-P0) × (P3-P0) = (dx,0,dz) × (0,dy,0) = (-dz*dy, 0, dx*dy) -> dy>0: (-dz, 0, dx) = −(ox,oz); also umdrehen */
    quad(sides, P0, P3, P2, P1); }
  const kap = Mesh(); tri.forEach(t => { const a = prof[t[0]], b = prof[t[1]], c = prof[t[2]]; /* hinten (y1, +y): CCW in (x,z) von +y aus gesehen ist x→z gespiegelt */
    const i = vtx(kap, a[0], y1, a[1]), j = vtx(kap, b[0], y1, b[1]), k = vtx(kap, c[0], y1, c[1]); kap.F.push(i, k, j);
    const i2 = vtx(kap, a[0], y0, a[1]), j2 = vtx(kap, b[0], y0, b[1]), k2 = vtx(kap, c[0], y0, c[1]); kap.F.push(i2, j2, k2); });
  const teile = [fertig(sides), fertig(kap)];
  const rest = Mesh();
  box(rest, -xo, yB - wb, 0, xo, yB, zTop);               /* Rückwand */
  box(rest, -xc, yF, f, xc, yF + wf, zg);                  /* niedrige Vorderkante (Platte läuft darüber) */
  let faecher = 0;
  if (P.faecher) { /* Fächer 8 × 4 für die Figuren: dünne Rippen, 12 mm hoch */
    const rb = 1.2, rh = Math.min(14, Hc * 0.4), yA = yF + wf, W = 2 * xc, px = W / 8, py = px, rows = 4;
    for (let c = 1; c < 8; c++) box(rest, -xc + px * c - rb / 2, yA, f, -xc + px * c + rb / 2, yA + py * rows, f + rh);
    for (let r = 1; r <= rows; r++) { const yy = yA + py * r - (r === rows ? rb : rb / 2); for (let c = 0; c < 8; c++) { const xa = -xc + px * c + (c === 0 ? 0 : rb / 2), xb = -xc + px * (c + 1) - (c === 7 ? 0 : rb / 2); box(rest, xa, yy, f, xb, yy + rb, f + rh); } }
    faecher = 8 * rows; }
  teile.push(fertig(rest));
  return {g: zusammen(teile), maße: {b: 2 * xo, t: L, h: zTop}, zg, zt, f, Hc, xc, xg, yF, yB, wb, wf, faecher, px: (2 * xc) / 8, flip};
}
