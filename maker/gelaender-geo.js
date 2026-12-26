/* Geländer-Verkleidung: Geometrie nach „Script Final .gh“ (ITE SoSe 2025, Gruppe F, pof + Clemens).
   Wird von gelaender.html (Werkzeug) und druckbahn.html (Roboter-Druckbahn für ein Teil) benutzt.
   Achsen wie im Skript: X = nach vorn (weg vom Handlauf), Y = entlang des Geländers, Z = nach oben. Alles in mm.

   Was das Skript tut (Gruppen im Skript in Klammern):
   1. Range 0…1000 in „Steps“ Schritten (25) → 26 Stationen, Abstand Länge/Steps (2500/25 = 100 mm).        [Length, Steps]
   2. Graph Mapper „Sine“ (Griff 0,1733 | 0,0742) bildet jede Station r auf f(r) ab; Welle = r · f(r).      [Graph]
      Weil r mit der Länge wächst, wird die Welle nach hinten größer. Der Sinus ist sehr fein, die 26 Stationen
      treffen ihn an „zufälligen“ Stellen: daraus kommt der unregelmäßige Rhythmus.
   3. Je Station ein Querschnitt aus geraden Linien: oben (Z 100), Mitte (Welle | Z 16), unten (0 | −Welle),
      5 mm Wand nach hinten, Arm zur Klemme, Klemme um den Handlauf (innen 37 mm, Wand 2,5 mm, oben ein Bogen).  [Top/Middle/Bottom Curve, Railing, Halterung]
   4. Fillet r 97 (rundet jede Ecke so weit wie möglich), Loft durch alle Querschnitte.                      [Railing]
   5. Schnitt alle 100 mm in Druckteile.                                                                     [Cut for Print]
   6. Overhang: Vorderseite in 250 Schritte teilen, jeden zweiten Punkt 6 mm nach vorn → Rillen.             [Dividing to Vert., Overhang] */

export const GEL0 = {
  L: 2500,      // Länge (Slider „Length“)
  N: 25,        // Stationen (Slider „Steps“)
  amp: 74.16611909866333,  // Wellenhöhe am Ende in mm = Graph-Griff y (0,0741661…) × 1000
  takt: 0.1732579618692398,// Graph-Griff x (Sinus-Takt). Genau so im Skript; schon die 5. Stelle ändert den Rhythmus
  top: 100,     // Höhe Oberkante Blatt (Top Curve, Unit Z 100)
  mid: 16,      // Höhe Mittelpunkt (Middle Curve, Unit Z 16)
  dick: 5,      // Wand nach hinten (Negative 5)
  fil: 97,      // Fillet-Radius
  hz: 102,      // Höhe der Halterung (Unit Z 102)
  innen: 37,    // Klemme innen (Maß des Handlaufs)
  wand: 2.5,    // Wand der Klemme
  arm: 17.81,   // Arm vom Blatt zur Klemme
  teil: 100,    // Teillänge (Cut for Print: Abstand 100, 24 Schnitte)
  rillen: false,// Overhang an/aus
  rv: 6,        // Overhang-Versatz (Unit X 6)
  ra: 10        // Rillenabstand = Länge / 250
};

/* Graph Mapper „Sine“: Griff A liegt im Tal (0|0), Griff B auf dem Berg (takt | amp/1000).
   Nachgerechnet gegen Grasshopper: alle 26 Werte stimmen auf 6 Stellen. */
export function graph(P, r) { return (P.amp / 1000) * (1 - Math.cos(Math.PI * r / P.takt)) / 2 }
export function welle(P, i) { const r = i * 1000 / P.N; return r * graph(P, r) }
export function stationY(P, i) { return i * P.L / P.N }

/* Querschnitt einer Station als geschlossener Linienzug mit Ecken (vor dem Fillet).
   Start in der Mitte der linken Außenwand der Klemme: dort ist nie eine Ecke, so beginnt jede Station gleich. */
function roh(P, i) {
  const w = welle(P, i), t = 1 - i / P.N, s = P.wand, a = P.innen, H = P.hz;
  const xa = 1 - P.dick, xr = xa - P.arm, xl = xr - (a + 2 * s), zt = H + a + s;
  const armTop = H + (a + 2 * s) / 2 - 1, armBot = armTop - s, stufe = armBot - s;
  const V = [];
  const v = (x, z, ecke, n, front, f) => V.push({ x, z, ecke, n, front, f: f || 5 });
  // n = Zwischenpunkte auf der Kante ZUM nächsten Punkt, f = Punkte im Fillet (fest, damit alle Stationen gleich viele Punkte haben)
  v(xl, (H + zt) / 2, false, 3);
  v(xl, H, true, 3); v(xr, H, true, 2); v(xr, stufe, true, 1); v(xr - s, stufe, true, 2); v(xr - s, H + s, true, 3);
  v(xl + s, H + s, true, 3); v(xl + s, zt, true, 3); v(xr - s, zt, true, 2); v(xr - s, armBot, true, 3);
  v(xa, armBot, true, 24);                 // Arm unten → Rückwand des Blatts
  v(-P.dick, -w, true, 1);                 // unten hinten
  v(0, -w, true, 8, true);                 // unten vorn → Mitte (Vorderseite)
  v(w, P.mid, true, 22, true, 24);         // Mitte → oben (Vorderseite); hier sitzt der große Fillet
  v(t, P.top, true, 1);                    // oben vorn
  // P.hals nur für den Druckkörper: Zwischen Blatt und Arm liegen im Skript zwei Linien aufeinander. Dort bekommt der Körper Dicke.
  const hals = P.hals > 0 && P.top < armTop - 0.5 ? Math.min(P.hals, t - xa) : 0;   // höchstens so dick wie das Blatt oben
  v(hals ? xa + hals : P.hals > 0 && Math.abs(P.top - armTop) <= 0.5 ? xa : t - P.dick, P.top, true, 4);   // oben hinten → Arm oben
  v(xa + hals, armTop, true, 3); v(xr, armTop, true, 3);
  v(xr, zt, false, 0, 'bogen');            // Bogen über den Handlauf
  return { V, bogen: { xc: (xl + xr) / 2, zc: zt, R: (xr - xl) / 2 }, w };
}

/* Fillet wie im Skript (Curve › Fillet, Radius 97): eine Ecke wird mit dem vollen Radius gerundet, wenn der Bogen
   auf beide Nachbarkanten passt. Passt er nicht, bleibt die Ecke scharf. Bei r 97 rundet das praktisch nur die
   Vorderseite in der Mitte (der Bauch); Klemme, Arm und Kanten bleiben eckig. Nachgemessen gegen Grasshopper. */
export function querschnitt(P, i) {
  const { V, bogen } = roh(P, i), n = V.length, out = [];
  const tan = [];                        // Tangentenpunkte je Ecke
  for (let k = 0; k < n; k++) {
    const A = V[(k - 1 + n) % n], B = V[k], C = V[(k + 1) % n];
    if (!B.ecke) { tan.push(null); continue }
    let ux = A.x - B.x, uz = A.z - B.z, vx = C.x - B.x, vz = C.z - B.z;
    const lu = Math.hypot(ux, uz) || 1e-9, lv = Math.hypot(vx, vz) || 1e-9;
    ux /= lu; uz /= lu; vx /= lv; vz /= lv;
    const phi = Math.acos(Math.max(-1, Math.min(1, ux * vx + uz * vz)));   // Innenwinkel
    let d = phi > 3.1415 || phi < 1e-6 ? 0 : P.fil / Math.tan(phi / 2);
    if (d > lu || d > lv) d = 0;
    if (P.hals > 0 && k !== 13) d = 0;     // Druckkörper: nur der Bauch wird rund. Kleine Radien (unter etwa 20) würden sonst die Klemme durchschneiden
    tan.push({ ux, uz, vx, vz, d, phi, lv });
  }
  // zwei Fillets auf derselben Kante dürfen sich nicht überlappen: dann bleibt die zweite Ecke scharf
  for (let k = 0; k < n; k++) { const T = tan[k], Tn = tan[(k + 1) % n]; if (T && Tn && T.d + Tn.d > T.lv) Tn.d = 0 }
  const P0 = k => V[k], add = (x, z, f) => out.push([x, z, f ? 1 : 0]);
  for (let k = 0; k < n; k++) {
    const B = P0(k), C = P0((k + 1) % n), T = tan[k], Tn = tan[(k + 1) % n];
    // Ecke selbst: Bogen von Tangentenpunkt zu Tangentenpunkt (bei d = 0 derselbe Punkt mehrfach)
    let sx = B.x, sz = B.z;
    if (T) {
      const ax = B.x + T.ux * T.d, az = B.z + T.uz * T.d, cx = B.x + T.vx * T.d, cz = B.z + T.vz * T.d;
      if (T.d > 1e-6) {
        const r = T.d * Math.tan(T.phi / 2), bx = T.ux + T.vx, bz = T.uz + T.vz, bl = Math.hypot(bx, bz) || 1e-9;
        const mx = B.x + bx / bl * (r / Math.sin(T.phi / 2)), mz = B.z + bz / bl * (r / Math.sin(T.phi / 2));
        let a0 = Math.atan2(az - mz, ax - mx), a1 = Math.atan2(cz - mz, cx - mx), da = a1 - a0;
        while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        for (let q = 0; q < B.f; q++) { const a = a0 + da * q / (B.f - 1); add(mx + r * Math.cos(a), mz + r * Math.sin(a), B.front) }
      } else for (let q = 0; q < B.f; q++) add(B.x, B.z, B.front);
      sx = cx; sz = cz;
    } else add(B.x, B.z, B.front);
    // Kante zum nächsten Punkt
    if (B.n === 0 && B === V[n - 1]) {   // Bogen über den Handlauf, von rechts nach links
      const m = 28;
      for (let q = 1; q < m; q++) { const a = Math.PI * q / m; add(bogen.xc + bogen.R * Math.cos(a), bogen.zc + bogen.R * Math.sin(a), false) }
      add(bogen.xc - bogen.R, bogen.zc, false);
      continue;
    }
    let ex = C.x, ez = C.z;
    if (Tn) { ex = C.x + Tn.ux * Tn.d; ez = C.z + Tn.uz * Tn.d }
    const m = B.n + 1;
    for (let q = 1; q < m; q++) add(sx + (ex - sx) * q / m, sz + (ez - sz) * q / m, B.front);
  }
  return out;
}

export function stationen(P) { const S = []; for (let i = 0; i <= P.N; i++) S.push({ y: stationY(P, i), w: welle(P, i), q: querschnitt(P, i) }); return S }

/* Querschnitt an beliebiger Stelle y: Catmull-Rom über die Stationen (wie Loft „Normal“), dazu der Overhang */
export function overhang(P, y) { return P.rillen ? P.rv * (1 + Math.cos(Math.PI * y / P.ra)) / 2 : 0 }
export function schnitt(P, S, y) {
  const t = Math.max(0, Math.min(P.N, y / (P.L / P.N))), i = Math.min(P.N - 1, Math.floor(t)), f = t - i;
  const q0 = S[Math.max(0, i - 1)].q, q1 = S[i].q, q2 = S[i + 1].q, q3 = S[Math.min(P.N, i + 2)].q;
  const f2 = f * f, f3 = f2 * f, oh = overhang(P, y), out = new Array(q1.length);
  for (let k = 0; k < q1.length; k++) {
    const c = j => 0.5 * ((2 * q1[k][j]) + (-q0[k][j] + q2[k][j]) * f + (2 * q0[k][j] - 5 * q1[k][j] + 4 * q2[k][j] - q3[k][j]) * f2 + (-q0[k][j] + 3 * q1[k][j] - 3 * q2[k][j] + q3[k][j]) * f3);
    out[k] = [c(0) + (q1[k][2] ? oh : 0), c(1), q1[k][2]];
  }
  return out;
}

/* Teile (Cut for Print): von y0 bis y1, Zeilen im Rillenabstand bzw. alle 10 mm */
export function teile(P) { const T = []; const n = Math.max(1, Math.ceil(P.L / P.teil - 1e-6)); for (let k = 0; k < n; k++) T.push([k * P.teil, Math.min(P.L, (k + 1) * P.teil)]); return T }
export function zeilen(P, y0, y1) {
  const st = P.rillen ? P.ra / 2 : Math.min(10, P.ra), Y = [y0];
  for (let y = Math.ceil((y0 + 1e-6) / st) * st; y < y1 - 1e-6; y += st) Y.push(y);
  Y.push(y1); return Y;
}
/* Netz eines Teils: offene Fläche wie der Loft im Skript (ohne Deckel). Gibt Positionen (x,y,z) und Indizes. */
export function netz(P, S, y0, y1) {
  const Y = zeilen(P, y0, y1), K = S[0].q.length, pos = new Float32Array(Y.length * K * 3), idx = [];
  Y.forEach((y, j) => { const q = schnitt(P, S, y); for (let k = 0; k < K; k++) { const o = (j * K + k) * 3; pos[o] = q[k][0]; pos[o + 1] = y; pos[o + 2] = q[k][1] } });
  for (let j = 0; j < Y.length - 1; j++) for (let k = 0; k < K; k++) {
    const a = j * K + k, b = j * K + (k + 1) % K, c = (j + 1) * K + (k + 1) % K, d = (j + 1) * K + k;
    idx.push(a, c, b, a, d, c);            // Normalen nach außen (der Umriss läuft gegen den Uhrzeigersinn, von vorn gesehen)
  }
  return { pos, idx, Y, K };
}
/* Umfang eines Querschnitts (= Länge einer Druckschicht) */
export function umfang(q) { let s = 0; for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]) } return s }

/* ================= Druckkörper für A1 und X2D (26.12.2026) =================
   Das Skript liefert eine offene Fläche für den Ton-Roboter: Die Düse fährt den Umriss nach, die Wand entsteht durch die Bahn.
   Ein Filament-Drucker braucht einen geschlossenen Körper. Der entsteht hier aus denselben Querschnitten:
   – Klemme, Arm und Außenform bleiben genau wie im Entwurf.
   – Der Hals zwischen Blatt und Arm hat im Skript keine Dicke (zwei Linien aufeinander), hier bekommt er die Wandstärke.
   – Bauch und Bogen sind hohl (Wandstärke w) und an den Stirnseiten offen, oder voll. Deckel schließen beide Enden.
   Rechte Hand bleibt rechte Hand: Beim Hinstellen wird gedreht, nie gespiegelt (x, −z, y). */
const SPALT = 1.2;                         // schmaler als 1,2 mm wird kein Hohlraum gelassen
const ab = (P, n) => { const V = roh(P, 0).V; let o = 0; for (let k = 0; k < n; k++) o += (V[k].ecke ? V[k].f : 1) + V[k].n; return o };
/* Hohlraum im Bauch bei einem Querschnitt q: linke Grenze = Rückwand + w, rechte = Vorderseite − w (senkrecht zur Linie gemessen) */
function bauch(P, q, w, o) {
  if (P.mid >= P.top - 2) return null;
  const rand = (a, b, z, seite) => {       // Rand des Streifens der Breite w um die Strecke a–b auf Höhe z, links (−1) oder rechts (+1)
    let x = seite < 0 ? Infinity : -Infinity; const nimm = v => { x = seite < 0 ? Math.min(x, v) : Math.max(x, v) };
    for (const p of [a, b]) { const d = z - p[1]; if (Math.abs(d) < w) nimm(p[0] + seite * Math.sqrt(w * w - d * d)) }
    const ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); if (l < 1e-9) return x;
    let nx = -ez / l, nz = ex / l; if (nx * seite < 0) { nx = -nx; nz = -nz }
    const z0 = a[1] + nz * w, z1 = b[1] + nz * w; if ((z - z0) * (z - z1) <= 0 && Math.abs(z1 - z0) > 1e-12) nimm(a[0] + nx * w + (z - z0) / (z1 - z0) * ex);
    return x };
  const H = [[q[o.r0][0], P.top + 2 * w], ...q.slice(o.r0, o.r1)], F = q.slice(o.v0, o.v1),   // Rückwand über den Arm hinaus nach oben verlängert
    zu = q[o.v0][1] + w, zo = P.top - w; if (zo - zu < 3) return null;
  const li = z => { let x = -Infinity; for (let i = 0; i + 1 < H.length; i++) x = Math.max(x, rand(H[i], H[i + 1], z, 1)); return x };
  const re = z => { let x = Infinity; for (let i = 0; i + 1 < F.length; i++) x = Math.min(x, rand(F[i], F[i + 1], z, -1)); return x };
  const weit = z => re(z) - li(z); let zm = zu, m = -1; const n = 40;
  for (let i = 0; i <= n; i++) { const z = zu + (zo - zu) * i / n, g = weit(z); if (g > m) { m = g; zm = z } }
  const naht = (gut, schlecht) => { if (weit(schlecht) >= SPALT) return schlecht; for (let i = 0; i < 26; i++) { const c = (gut + schlecht) / 2; weit(c) >= SPALT ? gut = c : schlecht = c } return gut };
  if (m < SPALT) return { m };
  const z0 = naht(zm, zu), z1 = naht(zm, zo); return { m, hoch: z1 - z0, z0, z1, li, re };
}
const MB = 26, MO = 28;
function bauchKontur(b) { const L = [], R = []; for (let k = 0; k < MB; k++) { const z = b.z0 + (b.z1 - b.z0) * k / (MB - 1); L.push([b.li(z), z]); R.push([b.re(z), z]) } return L.concat(R.reverse()) }   // links hoch, rechts runter: im Uhrzeigersinn = Loch
/* Hohlraum im Bogen über dem Handlauf, überall gleich */
function bogenKontur(P, w) {
  const R = P.innen / 2 + P.wand - w, xc = 1 - P.dick - P.arm - P.innen / 2 - P.wand, zt = P.hz + P.innen + P.wand; if (R - w < 3) return null;
  const a0 = Math.asin(w / R), K = []; for (let i = 0; i < MO; i++) { const a = Math.PI - a0 - (Math.PI - 2 * a0) * i / (MO - 1); K.push([xc + R * Math.cos(a), zt + R * Math.sin(a)]) } return K;
}

/* Fläche mit Löchern in Dreiecke teilen (Ohren abschneiden). Alle Randpunkte bleiben, auch die auf geraden Kanten: sonst klaffen Nähte.
   p: Punkte [x, y], ringe: Listen von Nummern, erster Ring außen (gegen den Uhrzeigersinn), weitere sind Löcher (im Uhrzeigersinn). */
export function fuellen(p, ringe) {
  const nr = [], X = [], Y = [], R = ringe.map(r => r.map(v => { nr.push(v); X.push(p[v][0]); Y.push(p[v][1]); return nr.length - 1 }));   // eigene kurze Nummern, das rechnet schneller
  const kreuz = (a, b, c) => (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]), weit2 = (a, b) => (X[a] - X[b]) ** 2 + (Y[a] - Y[b]) ** 2, gleich = (a, b) => a === b || weit2(a, b) < 1e-18;
  let ring = R[0], offen = R.slice(1).filter(r => r.length > 2);
  while (offen.length) {                   // jedes Loch mit der kürzesten freien Brücke an den Rand hängen
    const W = []; offen.forEach((loch, l) => { for (let i = 0; i < ring.length; i++) for (let j = 0; j < loch.length; j++) W.push([weit2(ring[i], loch[j]), i, j, l]) }); W.sort((a, b) => a[0] - b[0]);
    const frei = W.find(([, i, j, l]) => { const a = ring[i], b = offen[l][j], v = ring[(i + ring.length - 1) % ring.length], n = ring[(i + 1) % ring.length];
      if (!(kreuz(v, a, n) > 0 ? kreuz(a, b, v) > 0 && kreuz(a, n, b) > 0 : !(kreuz(a, b, n) >= 0 && kreuz(a, v, b) >= 0))) return false;   // muss im Material starten
      for (const r of [ring, ...offen]) for (let k = 0; k < r.length; k++) { const c = r[k], e = r[(k + 1) % r.length]; if (gleich(c, a) || gleich(e, a) || gleich(c, b) || gleich(e, b) || gleich(c, e)) continue; if (kreuz(a, b, c) * kreuz(a, b, e) <= 0 && kreuz(c, e, a) * kreuz(c, e, b) <= 0) return false } return true });
    if (!frei) break; const [, i, j, l] = frei, loch = offen.splice(l, 1)[0]; ring = [...ring.slice(0, i + 1), ...loch.slice(j), ...loch.slice(0, j + 1), ...ring.slice(i)];
  }
  const T = [], n = ring.length, vor = ring.map((_, i) => (i + n - 1) % n), nach = ring.map((_, i) => (i + 1) % n), weg = new Uint8Array(n), guete = new Float64Array(n);
  const pruefe = i => {                    // Güte eines Ohrs: Fläche durch längste Seite; −1 = kein Ohr, weil hohl oder ein Randpunkt darin liegt
    const A = ring[vor[i]], B = ring[i], C = ring[nach[i]], f = kreuz(A, B, C); if (!(f > 1e-10)) return -1; const x0 = Math.min(X[A], X[B], X[C]) - 1e-9, x1 = Math.max(X[A], X[B], X[C]) + 1e-9, y0 = Math.min(Y[A], Y[B], Y[C]) - 1e-9, y1 = Math.max(Y[A], Y[B], Y[C]) + 1e-9;
    for (let k = nach[nach[i]]; k !== vor[i]; k = nach[k]) { const q = ring[k]; if (X[q] < x0 || X[q] > x1 || Y[q] < y0 || Y[q] > y1 || gleich(q, A) || gleich(q, B) || gleich(q, C)) continue; const e = 1e-10; if (kreuz(A, B, q) >= -e && kreuz(B, C, q) >= -e && kreuz(C, A, q) >= -e) return -1 }
    return f / Math.max(weit2(A, B), weit2(B, C), weit2(C, A)) };
  for (let i = 0; i < n; i++) guete[i] = pruefe(i);
  let zahl = n, da = 0; while (zahl > 3) {
    let b = -1; for (let i = 0; i < n; i++) if (!weg[i] && guete[i] > 0 && (b < 0 || guete[i] > guete[b])) b = i;
    if (b < 0) { let m = -Infinity; for (let i = 0; i < n; i++) if (!weg[i]) { const f = -Math.abs(kreuz(ring[vor[i]], ring[i], ring[nach[i]])); if (f > m) { m = f; b = i } } }   // nur noch ein Rest auf einer Geraden: flachstes Dreieck zuerst
    T.push([ring[vor[b]], ring[b], ring[nach[b]]]); weg[b] = 1; nach[vor[b]] = nach[b]; vor[nach[b]] = vor[b]; da = vor[b]; guete[vor[b]] = pruefe(vor[b]); guete[nach[b]] = pruefe(nach[b]); zahl--;
  }
  while (weg[da]) da = (da + 1) % n; T.push([ring[vor[da]], ring[da], ring[nach[da]]]);
  /* Probe: Die Dreiecke müssen zusammen genau die Fläche ergeben, keins darf umgeklappt sein */
  let soll = 0, ist = 0; for (const r of R) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; soll += (X[a] * Y[b] - X[b] * Y[a]) / 2 } for (const [a, b, c] of T) ist += Math.abs(kreuz(a, b, c)) / 2;
  const E = T.map(t => t.map(i => nr[i])); E.fehler = offen.length || Math.abs(ist - soll) > 1e-4 + 1e-7 * soll ? 1 : 0; return E;
}

/* Stationen für den Druckkörper (mit dickem Hals) und ein Querschnitt daraus: Außenform q, Hohlraum im Bauch, Hohlraum im Bogen.
   Zwischen zwei Stationen kann der Loft kurz zurückschwingen: Die Vorderseite läuft hier immer von unten nach oben und kommt der
   Rückwand nie näher als eine Wandstärke. Sonst würde sich der Körper selbst schneiden. */
export const druckStationen = (P, wand) => stationen({ ...P, hals: wand });
const marken = P => ({ r0: ab(P, 10) + 4, r1: ab(P, 11) + 1, v0: ab(P, 12) + 4, v1: ab(P, 14) + 1 });
function druckform(P, S, y, w, o) {
  const q = schnitt(P, S, y), mind = Math.min(w, P.dick);
  for (let k = o.v0 - 3; k < o.v1 + 4; k++) { const v = q[k - 1]; if (q[k][1] < v[1]) { q[k][0] = v[0]; q[k][1] = v[1] } else { if (q[k][1] > P.top) q[k][1] = P.top; if (q[k][1] > P.top - 1e-9 && v[1] > P.top - 1e-9 && q[k][0] > v[0]) q[k][0] = v[0] } }
  for (let k = o.v0 - 4; k < o.v1 + 4; k++) { const hx = -P.dick + (q[o.r0][0] + P.dick) * Math.max(0, Math.min(1, (q[k][1] - q[o.r1 - 1][1]) / (q[o.r0][1] - q[o.r1 - 1][1]))); if (q[k][0] < hx + mind) q[k][0] = hx + mind }
  return q;
}
export function druckschnitt(P, S, y, wand, hohl) { const o = marken(P), q = druckform(P, S, y, wand, o), b = hohl ? bauch(P, q, wand, o) : null; return { q, bauch: b && b.m >= SPALT && b.hoch > 2 ? bauchKontur(b) : null, bogen: hohl ? bogenKontur(P, wand) : null } }

/* Geschlossener Körper eines Teils von y0 bis y1. Ergebnis steht aufrecht wie gedruckt: X, Y auf der Platte, Z = Druckhöhe, in mm. */
export function druckkoerper(P, y0, y1, o) {
  const w = o.wand, S = o.S || druckStationen(P, w), K = S[0].q.length, wo = marken(P), schn = y => druckform(P, S, y, w, wo);
  const merk = new Map(), hohl = y => { if (!o.hohl) return null; let b = merk.get(y); if (b === undefined) merk.set(y, b = bauch(P, schn(y), w, wo)); return b }, da = b => !!b && b.m >= SPALT && b.hoch > 2;
  /* Zeilen: alle 4 mm, dazu die Stellen, an denen der Hohlraum anfängt oder aufhört */
  const st = P.rillen ? Math.min(P.ra / 4, 4) : 4, n = Math.max(2, Math.round((y1 - y0) / st)); let Y = Array.from({ length: n + 1 }, (_, j) => y0 + (y1 - y0) * j / n);
  if (o.hohl) { const B = Y.map(y => da(hohl(y))), Z = []; for (let j = 0; j < n; j++) if (B[j] !== B[j + 1]) { let g = B[j] ? Y[j] : Y[j + 1], s = B[j] ? Y[j + 1] : Y[j]; for (let q = 0; q < 24; q++) { const c = (g + s) / 2; da(hohl(c)) ? g = c : s = c } if (Math.abs(g - Y[j]) > 0.02 && Math.abs(g - Y[j + 1]) > 0.02) Z.push(g) } Y = Y.concat(Z).sort((a, b) => a - b) }
  const V = [], F = [], neu = (x, y, z) => { V.push(x, -z, y - y0); return V.length / 3 - 1 };
  /* Außenhaut: aufeinanderliegende Punkte (scharfe Ecken) werden ein Punkt */
  const reihen = Y.map(y => { const q = schn(y), id = new Array(K); for (let k = 0; k < K; k++) id[k] = k && Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]) < 1e-7 ? id[k - 1] : neu(q[k][0], y, q[k][1]); if (Math.hypot(q[0][0] - q[K - 1][0], q[0][1] - q[K - 1][1]) < 1e-7) for (let k = K - 1; k > 0 && id[k] === id[K - 1]; k--) id[k] = id[0]; return id });
  const tri = (a, b, c) => { if (a !== b && b !== c && c !== a) F.push(a, b, c) }, band = (A, B) => { const m = A.length; for (let k = 0; k < m; k++) { const l = (k + 1) % m; tri(A[k], B[l], A[l]); tri(A[k], B[k], B[l]) } };
  for (let j = 0; j + 1 < Y.length; j++) band(reihen[j], reihen[j + 1]);
  const aussen = F.length;                 // bis hierher Außenhaut (für den Überhang)
  /* Hohlraum im Bauch: ein Schlauch je zusammenhängendem Stück; endet er im Teil, schließt ihn ein schmaler Deckel */
  const L = Y.map(y => { const b = hohl(y); return da(b) ? bauchKontur(b).map(([x, z]) => neu(x, y, z)) : null }), quer = (R, um) => { for (let k = 0; k + 1 < MB; k++) { const a = R[k], b = R[k + 1], c = R[2 * MB - 2 - k], d = R[2 * MB - 1 - k]; um ? (tri(a, c, b), tri(a, d, c)) : (tri(a, b, c), tri(a, c, d)) } };
  for (let j = 0; j < Y.length; j++) { if (!L[j]) continue; if (L[j + 1]) band(L[j], L[j + 1]); if (j && !L[j - 1]) quer(L[j], false); if (j < Y.length - 1 && !L[j + 1]) quer(L[j], true) }
  const bg = o.hohl && bogenKontur(P, w), G = bg ? Y.map(y => bg.map(([x, z]) => neu(x, y, z))) : null; if (G) for (let j = 0; j + 1 < Y.length; j++) band(G[j], G[j + 1]);
  /* Deckel an beiden Stirnseiten, mit den offenen Hohlräumen als Löchern */
  let fehler = 0; for (const j of [0, Y.length - 1]) { const p = {}, ring = R => { const u = R.filter((v, k) => v !== R[(k + R.length - 1) % R.length]); u.forEach(v => { p[v] = [V[3 * v], -V[3 * v + 1]] }); return u };
    const ringe = [ring(reihen[j])]; if (L[j]) ringe.push(ring(L[j])); if (G) ringe.push(ring(G[j])); const T = fuellen(p, ringe); fehler += T.fehler || 0; for (const [a, b, c] of T) j ? tri(a, c, b) : tri(a, b, c) }
  return { V, F, fehler, aussen };
}

/* Körper mit der Ebene Y = c teilen (Y liegt auf der Platte, das ist die Höhe am Geländer). Beide Hälften sind wieder geschlossen. */
export function trennen(N, c) {
  const { V, F } = N, n = V.length / 3; let e = 1e9; for (let r = 0; r < 40; r++) { e = 1e9; for (let i = 0; i < n; i++) e = Math.min(e, Math.abs(V[3 * i + 1] - c)); if (e > 1e-5) break; c += 0.000137 }
  const W = V.slice(), kante = new Map(), A = [], B = [], seg = [];
  const teil = (i, j) => { const k = i < j ? i * 1e7 + j : j * 1e7 + i; let m = kante.get(k); if (m === undefined) { const f = (c - V[3 * i + 1]) / (V[3 * j + 1] - V[3 * i + 1]); m = W.length / 3; W.push(V[3 * i] + (V[3 * j] - V[3 * i]) * f, c, V[3 * i + 2] + (V[3 * j + 2] - V[3 * i + 2]) * f); kante.set(k, m) } return m };
  for (let t = 0; t < F.length; t += 3) { const d = [F[t], F[t + 1], F[t + 2]], o = d.map(i => V[3 * i + 1] > c), s = o[0] + o[1] + o[2]; if (s === 3) { A.push(...d); continue } if (!s) { B.push(...d); continue }
    const k = o.indexOf(s === 1), a = d[k], b = d[(k + 1) % 3], g = d[(k + 2) % 3], x = teil(a, b), y = teil(a, g); const [E, Z] = s === 1 ? [A, B] : [B, A]; E.push(a, x, y); Z.push(x, b, g, x, g, y); seg.push(s === 1 ? [x, y] : [y, x]) }   // seg: Laufrichtung am Rand der oberen Hälfte
  /* Schnittkanten zu Ringen verketten, Löcher ihrem Außenring zuordnen */
  const nx = new Map(seg), ringe = [], p = {}; for (const [a] of seg) p[a] = [W[3 * a], W[3 * a + 2]];
  while (nx.size) { const s = nx.keys().next().value, r = []; let a = s; do { const b = nx.get(a); if (b === undefined) return null; nx.delete(a); r.push(a); a = b } while (a !== s); ringe.push(r) }
  const fl = r => { let s = 0; for (let i = 0; i < r.length; i++) { const a = p[r[i]], b = p[r[(i + 1) % r.length]]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 }, drin = (q, r) => { let i = false; for (let k = 0; k < r.length; k++) { const a = p[r[k]], b = p[r[(k + 1) % r.length]]; if (a[1] > q[1] !== b[1] > q[1] && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) i = !i } return i };
  const vz = Math.sign(ringe.reduce((s, r) => Math.abs(fl(r)) > Math.abs(s) ? fl(r) : s, 0)), aussen = ringe.filter(r => fl(r) * vz > 0), loch = ringe.filter(r => fl(r) * vz <= 0); let fehler = N.fehler || 0;
  for (const r of aussen) { const L = loch.filter(l => drin(p[l[0]], r)), R = [r, ...L].map(x => vz > 0 ? x : x.slice().reverse()), T = fuellen(p, R); fehler += T.fehler || 0;
    for (const [a, b, g] of T) { if (vz > 0) { A.push(a, g, b); B.push(a, b, g) } else { A.push(a, b, g); B.push(a, g, b) } } }
  const pack = F => { const m = new Map(), V2 = [], F2 = F.map(i => { let k = m.get(i); if (k === undefined) { k = V2.length / 3; V2.push(W[3 * i], W[3 * i + 1], W[3 * i + 2]); m.set(i, k) } return k }); return { V: V2, F: F2, fehler } };
  return [pack(B), pack(A)];
}

/* Prüfen: Jede Kante muss gleich oft hin und zurück laufen, das Volumen positiv sein */
export function pruefen(N) {
  const m = new Map(), n = N.V.length / 3; for (let t = 0; t < N.F.length; t += 3) for (let i = 0; i < 3; i++) { const a = N.F[t + i], b = N.F[t + (i + 1) % 3], k = a < b ? a * n + b : b * n + a; m.set(k, (m.get(k) || 0) + (a < b ? 1 : -1)) }
  let offen = 0; for (const v of m.values()) if (v) offen++; let vol = 0; const V = N.V;
  for (let t = 0; t < N.F.length; t += 3) { const a = 3 * N.F[t], b = 3 * N.F[t + 1], c = 3 * N.F[t + 2]; vol += (V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c])) / 6 }
  return { offen, vol, zu: !offen && vol > 0 && !N.fehler };
}
/* Platz auf der Platte: so drehen, dass es passt (0°, dann 90°, dann der beste Winkel). rand: Abstand zum Plattenrand */
export function platz(N, bett, rand = 3) {
  let P2 = []; for (let i = 0; i < N.V.length; i += 3) P2.push([N.V[i], N.V[i + 1]]);
  P2.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const bau = L => { const H = []; for (const p of L) { while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0]) <= 0) H.pop(); H.push(p) } H.pop(); return H }, H = bau(P2).concat(bau(P2.reverse()));
  let h = 0; for (let i = 2; i < N.V.length; i += 3) h = Math.max(h, N.V[i]); let best = null;
  for (const g of [0, 90, ...Array.from({ length: 178 }, (_, i) => i < 89 ? i + 1 : i + 2)]) { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of H) { const u = c * x - s * y, v = s * x + c * y; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v) }
    const f = Math.max((x1 - x0) / (bett[0] - 2 * rand), (y1 - y0) / (bett[1] - 2 * rand)); if (!best || f < best.f - 1e-9) best = { f, g, b: x1 - x0, t: y1 - y0, mx: (x0 + x1) / 2, my: (y0 + y1) / 2, h }; if (f <= 1 && (g === 0 || g === 90)) break }
  best.passt = best.f <= 1 && h <= bett[2]; return best;
}
/* Ein Teil als eine oder mehrere druckbare Stücke. Passt der Querschnitt nicht auf die Platte, wird er quer geteilt, unterhalb von Arm und Klemme. */
export function druckstuecke(P, y0, y1, o) {
  const N = druckkoerper(P, y0, y1, o), p = platz(N, o.bett); if (p.passt || p.h > o.bett[2]) return [{ N, p }];
  let u = 1e9, v = -1e9; for (let i = 1; i < N.V.length; i += 3) { u = Math.min(u, N.V[i]); v = Math.max(v, N.V[i]) }            // u = oben am Geländer (−z), v = unten
  const tief = -Math.min(P.top, P.hz) + 8; let letzte = [{ N, p }];                                                             // frühestens 8 mm unter Blattkante und Klemme teilen
  for (let n = 2; n <= 5; n++) { let R = N; const L = []; let gut = true;
    for (let k = 1; k < n && gut; k++) { const c = Math.max(u + (v - u) * k / n, tief + (k - 1) * 20), T = c < v - 5 ? trennen(R, c) : null; if (!T) { gut = false; break } L.push(T[0]); R = T[1] }
    if (!gut) continue; L.push(R); const S = L.map(N => ({ N, p: platz(N, o.bett) })); letzte = S; if (S.every(s => s.p.passt)) return S }
  return letzte;
}
/* Steilster Überhang der Außenhaut in Grad aus der Senkrechten. Die Decken der Hohlräume sind schmal (Spalt), die überbrückt der Drucker. */
export function ueberhang(N) { let m = 0; const { V, F } = N; for (let t = 0; t < (N.aussen || F.length); t += 3) { const a = 3 * F[t], b = 3 * F[t + 1], c = 3 * F[t + 2], ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2], nz = ux * wy - uy * wx, l = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, nz); if (l < 0.6 || nz >= 0 || Math.max(V[a + 2], V[b + 2], V[c + 2]) < 0.01) continue; m = Math.max(m, Math.asin(Math.min(1, -nz / l)) * 180 / Math.PI) } return m }
/* Binäre STL aus einem Körper, auf der Platte gedreht und in die Mitte gelegt */
export function alsStl(N, p, titel) {
  const { V, F } = N, n = F.length / 3, b = new ArrayBuffer(84 + 50 * n), d = new DataView(b), c = Math.cos(p.g * Math.PI / 180), s = Math.sin(p.g * Math.PI / 180); for (let i = 0; i < 80; i++) d.setUint8(i, i < titel.length ? titel.charCodeAt(i) & 127 : 32); d.setUint32(80, n, true);
  const v = i => [c * V[3 * i] - s * V[3 * i + 1] - p.mx, s * V[3 * i] + c * V[3 * i + 1] - p.my, V[3 * i + 2]]; let o = 84;
  for (let t = 0; t < n; t++) { const A = v(F[3 * t]), B = v(F[3 * t + 1]), C = v(F[3 * t + 2]), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2], N3 = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], l = Math.hypot(...N3) || 1; for (const f of [N3[0] / l, N3[1] / l, N3[2] / l, ...A, ...B, ...C]) { d.setFloat32(o, f, true); o += 4 } o += 2 }
  return b;
}
