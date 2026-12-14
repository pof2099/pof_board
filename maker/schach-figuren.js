/* pof Maker Space · Schach-Figuren aus Stapel-Bausteinen.
   Jede Figur ist ein Stapel (Scheibe, Kegel, Kugel, Glocke, Stacheln …) – dieselben Bausteine und Profile wie im Stapel-Studio (stapel-kern.js),
   nur zu EINEM Körper verschmolzen und mit flachem Fuß. Alle Maße hängen an u (mm pro Einheit, ungefähr die Feldgröße). */
import {rad,solid} from './stapel-kern.js';

/* [Baustein, Ø in u, Höhe in u, Optionen]. Maße so gewählt, dass nichts steiler als ca. 50° überhängt. */
export const PIECES = {
  bauer:   {n: 'Bauer',   s: [['scheibe', .70, .11], ['kegel', .56, .50], ['scheibe', .44, .07], ['kugel', .44, .34]]},
  turm:    {n: 'Turm',    s: [['scheibe', .78, .11], ['zylinder', .60, .80], ['scheibe', .74, .10], ['stachel', .70, .30]]},
  laeufer: {n: 'Läufer',  s: [['scheibe', .76, .11], ['kegel', .62, .78], ['scheibe', .48, .07], ['kugel', .42, .31], ['kegel', .20, .18]]},
  springer:{n: 'Springer',s: [['scheibe', .76, .11], ['kegel', .64, .60], ['zylinder', .58, .80, {cut: 1}]]},
  dame:    {n: 'Dame',    s: [['scheibe', .82, .11], ['glocke', .70, 1.00], ['scheibe', .58, .07], ['stachel', .54, .28], ['kugel', .26, .20]]},
  koenig:  {n: 'König',   s: [['scheibe', .84, .11], ['glocke', .72, 1.15], ['scheibe', .60, .07], ['zylinder', .34, .26], ['wuerfel', .30, .30]]}
};
export const REIHE = ['turm', 'springer', 'laeufer', 'dame', 'koenig', 'laeufer', 'springer', 'turm'];

/* u: mm pro Einheit. vereinfachen: Stacheln -> glatter Zylinder (wenn die Zacken zu fein würden). rot: Blickrichtung (Springer). */
export function figurDaten(name, u, o) {
  o = o || {};
  const P = PIECES[name];
  const teile = []; let z = 0;
  P.s.forEach(([t, d, h, op]) => {
    let tt = t;
    if (o.vereinfachen && t === 'stachel') tt = 'zylinder';
    const p = {t: tt, d: d * u, h: h * u, z0: z, op: op || {}};
    teile.push(p); z += p.h;
  });
  const H = z;
  const rf = (zz, th) => {
    let p = teile[teile.length - 1];
    for (let i = 0; i < teile.length; i++) { if (zz < teile[i].z0 + teile[i].h) { p = teile[i]; break; } }
    const zl = Math.min(Math.max(zz - p.z0, 0), p.h);
    let r = rad({t: p.t, d: p.d, h: p.h}, zl, th);
    if (p.op.cut) { /* Springer: schräg angeschnittener Kopf (Maul), Schnittfläche zeigt nach +x und kippt nach oben nach hinten */
      const R = p.d / 2, xc = R * (0.95 - 0.95 * (zl / p.h)) + 0.10 * R, c = Math.cos(th - (o.rot || 0));
      if (c > 1e-3) r = Math.min(r, xc / c);
    }
    return Math.max(r, 0.6);
  };
  /* Höhenraster: pro Baustein eigene Reihen, an den Grenzen doppelt (scharfe Absätze) */
  const zs = [];
  teile.forEach((p, i) => {
    const n = Math.max(5, Math.round(p.h / 0.7));
    for (let k = 0; k <= n; k++) { let zz = p.z0 + p.h * k / n; if (k === n && i < teile.length - 1) zz -= 1e-4; zs.push(zz); }
  });
  return {teile, H, rf, zs};
}

/* Prüfung: kleinste Stelle (Ø), steilster Überhang (° von der Senkrechten), Fuß-Ø, Höhe */
export function figurPruefung(d) {
  const N = 48, rmax = z => { let m = 0, mn = 1e9; for (let j = 0; j < N; j++) { const r = d.rf(z, j / N * 2 * Math.PI); if (r > m) m = r; if (r < mn) mn = r; } return [m, mn]; };
  let minD = 1e9, ueber = 0, ledge = 0, prev = null;
  d.zs.forEach((z, i) => {
    const [m] = rmax(z);
    if (z > d.H * 0.04 && z < d.H * 0.97) minD = Math.min(minD, 2 * m);
    if (prev) { const dz = z - prev.z, dr = m - prev.m;
      if (dr > 0.02) { if (dz < 0.01) ledge = Math.max(ledge, dr); else ueber = Math.max(ueber, Math.atan(dr / dz) * 180 / Math.PI); } }
    prev = {z, m};
  });
  return {minD, ueber, ledge, fuss: 2 * rmax(0)[0], H: d.H};
}

/* Geschlossener Körper (Float32 V, Uint32 F) für three.js / STL */
export function figurKoerper(name, u, o) {
  const d = figurDaten(name, u, o);
  const g = solid({t: 'x', d: 10, h: d.H, rf: d.rf, zs: d.zs}, 64, d.zs.length - 1, {r: 0, d: 0}, {r: 0, d: 0});
  return {g, d};
}
