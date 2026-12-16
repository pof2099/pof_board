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
  v(t - P.dick, P.top, true, 4);           // oben hinten → Arm oben
  v(xa, armTop, true, 3); v(xr, armTop, true, 3);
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
    idx.push(a, b, c, a, c, d);
  }
  return { pos, idx, Y, K };
}
/* Umfang eines Querschnitts (= Länge einer Druckschicht) */
export function umfang(q) { let s = 0; for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]) } return s }
