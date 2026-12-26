/* pof Maker Space · Schmuck-Seite (Ringe und Armbänder). Gleicher Aufbau wie die anderen Werkzeuge: 3D-Vorschau, Maße, STL, Drucken. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mountKontext} from './kontext.js';
import {band, MUSTER, PROFIL, umfangEllipse} from './schmuck-geo.js';
const $ = id => document.getElementById(id), de = (x, n = 1) => x.toFixed(n).replace('.', ',');
const FILS = [['d2462f', 'Rot'], ['f2f0ea', 'Weiß'], ['1f1f21', 'Schwarz'], ['2f6fd0', 'Blau'], ['f2c633', 'Gelb'], ['e9a3b5', 'Rosa'], ['3f9a5c', 'Grün'], ['f08a24', 'Orange'], ['c9b8e8', 'Lila']];
export function start(cfg) {
  const ring = cfg.typ === 'ring';
  const P = ring ? {groesse: 56, h: 8, wand: 2.2, tiefe: 1.2, cols: 14, muster: 'rippe', profil: 'bombiert', fil: 0xd2462f, zeigen: true, drucker: 'a1'}
                 : {umfang: 170, form: 0.82, luecke: 55, h: 14, wand: 2.4, tiefe: 1.4, cols: 30, muster: 'kapsel', profil: 'kante', fil: 0xd2462f, zeigen: true, drucker: 'a1'};
  const PAR = ring ? [['groesse', 'Ringgröße (EU)', 46, 74, 1, ''], ['h', 'Breite', 3, 20, 0.5, 'mm'], ['wand', 'Wand', 1.6, 4, 0.1, 'mm'], ['tiefe', 'Mustertiefe', 0, 2.2, 0.1, 'mm'], ['cols', 'Muster rundum', 6, 36, 1, '']]
                    : [['umfang', 'Handgelenk-Umfang', 130, 230, 2, 'mm'], ['form', 'Oval (1 = rund)', 0.7, 1, 0.01, ''], ['luecke', 'Öffnung', 0, 90, 5, '°'], ['h', 'Breite', 6, 40, 1, 'mm'], ['wand', 'Wand', 2, 4, 0.1, 'mm'], ['tiefe', 'Mustertiefe', 0, 2.4, 0.1, 'mm'], ['cols', 'Muster rundum', 10, 60, 1, '']];
  try { const sv = JSON.parse(localStorage.getItem(cfg.key) || 'null'); if (sv && typeof sv.h === 'number') Object.assign(P, sv); } catch (e) {}
  const save = () => { try { localStorage.setItem(cfg.key, JSON.stringify(P)); } catch (e) {} };
  function seg(el, items, get, set) { el.innerHTML = items.map(([k, l]) => `<button data-k="${k}" class="${get() === k ? 'on' : ''}">${l}</button>`).join(''); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; set(b.dataset.k); [...el.children].forEach(x => x.classList.toggle('on', x === b)); }; }
  /* Maße der Kontur */
  function kontur() {
    if (ring) { const r = P.groesse / (2 * Math.PI); return {a: r, b: r, n: 2, lueck: 0, umf: P.groesse}; }
    const n = 2.5, f = P.form; let a = 30, b = a * f; const L0 = umfangEllipse(a, b, n), k = P.umfang / L0; a *= k; b *= k; return {a, b, n, lueck: P.luecke, umf: P.umfang};
  }
  function geo(NT, NZ) { const k = kontur(); return band({a: k.a, b: k.b, n: k.n, h: P.h, wand: P.wand, tiefe: P.tiefe, cols: P.cols, muster: P.muster, profil: P.profil, luecke: k.lueck}, NT, NZ); }
  function buildParams() { $('params').innerHTML = PAR.map(([k, l, mn, mx, st, u]) => `<div class="slider"><label>${l}</label><input type="range" id="p_${k}" min="${mn}" max="${mx}" step="${st}" value="${P[k]}"><span class="v" id="v_${k}"></span></div>`).join('');
    PAR.forEach(([k, l, mn, mx, st, u]) => { const z = () => { $('v_' + k).textContent = (k === 'form' ? de(P[k], 2) : String(P[k]).replace('.', ',')) + (u ? ' ' + u : ''); }; z(); $('p_' + k).oninput = e => { P[k] = +e.target.value; z(); rebuild(); }; }); }
  seg($('mus'), MUSTER, () => P.muster, k => { P.muster = k; rebuild(); });
  seg($('prof'), PROFIL, () => P.profil, k => { P.profil = k; rebuild(); });
  seg($('fil'), FILS, () => P.fil.toString(16).padStart(6, '0'), k => { P.fil = parseInt(k, 16); mat.color.setHex(P.fil); save(); });
  $('printer').onclick = e => { const b = e.target.closest('button'); if (!b) return; P.drucker = b.dataset.p; [...$('printer').children].forEach(x => x.classList.toggle('on', x === b)); prInfo(); };
  const prInfo = () => { $('prInfo').textContent = P.drucker === 'a1' ? 'A1: Düse 0,4, 0,16–0,20 mm, 3 Wände. Liegend drucken, keine Stützen.' : 'X2D: gleiche Werte. Liegend drucken, keine Stützen.'; };
  const canvas = $('c'), stage = $('stage');
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true}); renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4f3f0); { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
  const cam = new THREE.PerspectiveCamera(40, 1, 0.5, 2000); cam.up.set(0, 0, 1); const view = ring ? 60 : 190; cam.position.set(view * 0.45, -view, view * 0.75);
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.target.set(0, 0, P.h / 2); ctl.update();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe1e5, 1.2));
  const dl = new THREE.DirectionalLight(0xffffff, 1.3); dl.position.set(-120, -90, 160); dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, {left: -120, right: 120, top: 120, bottom: -120, near: 5, far: 900}); dl.shadow.bias = -0.0006; dl.shadow.radius = 5; scene.add(dl);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.ShadowMaterial({opacity: 0.16})); ground.receiveShadow = true; scene.add(ground);
  const mat = new THREE.MeshPhysicalMaterial({color: P.fil, roughness: .45, metalness: 0, clearcoat: .25, clearcoatRoughness: .45});
  const skin = new THREE.MeshStandardMaterial({color: 0xd9b8a0, roughness: .85});
  let mesh = null, hand = null, cur = null;
  function rebuild() {
    const NT = ring ? 140 : 240, NZ = Math.max(24, Math.round(P.h * 3)), r = geo(NT, NZ); cur = r;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.V, 3)); g.setIndex(new THREE.BufferAttribute(r.F, 1)); g.computeVertexNormals();
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); } mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    if (hand) { scene.remove(hand); hand.geometry.dispose(); hand = null; }
    const k = kontur(); if (P.zeigen) { const cg = new THREE.CylinderGeometry(1, 1, ring ? P.h + 16 : P.h + 50, 64); cg.rotateX(Math.PI / 2); hand = new THREE.Mesh(cg, skin); hand.scale.set(k.a - 0.25, k.b - 0.25, 1); hand.position.z = P.h / 2; hand.castShadow = true; scene.add(hand); }
    ctl.target.set(0, 0, P.h / 2);
    let vol = 0; const V = r.V, F = r.F; for (let f = 0; f < F.length; f += 3) { const a = F[f] * 3, b = F[f + 1] * 3, c = F[f + 2] * 3; vol += (V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c])) / 6; }
    let mx = 0; for (let i = 0; i < V.length; i += 3) mx = Math.max(mx, Math.abs(V[i]), Math.abs(V[i + 1]));
    $('stats').textContent = ring ? `Innen Ø ${de(2 * k.a)} mm (Umfang ${P.groesse} mm) · Breite ${de(P.h)} mm · ca. ${de(Math.abs(vol) / 1000 * 1.24)} g`
      : `Innen ${de(2 * k.a, 0)} × ${de(2 * k.b, 0)} mm (Umfang ${P.umfang} mm) · Breite ${P.h} mm · ca. ${de(Math.abs(vol) / 1000 * 1.24 * 0.9, 0)} g`;
    if (!ring) $('hinweis').textContent = P.luecke > 0 ? `Offener Reif (Öffnung ${P.luecke}°): federt beim Anziehen, am besten in PETG oder TPU. Die Öffnung sitzt auf der Seite des Handgelenks.` : 'Geschlossener Reif: Umfang muss größer sein als dein Handumfang über Daumenballen + 10 mm, sonst kommst du nicht durch. Für PLA besser offen mit Öffnung.';
    clearTimeout(window.__dk); window.__dk = setTimeout(() => { try { window.pofDruck && pofDruck($('druckInfo'), r.V, r.F, 'normal'); } catch (e) {} }, 250);
    save();
  }
  $('zeigen').checked = P.zeigen !== false; $('zeigen').onchange = e => { P.zeigen = e.target.checked; rebuild(); };
  const stlName = () => `pof_${cfg.typ === 'ring' ? 'ring' : 'armband'}_${P.muster}_${ring ? P.groesse : P.umfang}`;
  $('expStl').onclick = () => { const r = geo(ring ? 360 : 480, Math.round(P.h * 5)), nF = r.F.length / 3, buf = new ArrayBuffer(84 + nF * 50), dv = new DataView(buf), hdr = ('pof ' + cfg.typ + ' ' + P.muster).slice(0, 79); for (let i = 0; i < hdr.length; i++) dv.setUint8(i, hdr.charCodeAt(i) & 127); dv.setUint32(80, nF, true); let o = 84; const V = r.V;
    for (let f = 0; f < nF; f++) { const a = r.F[f * 3] * 3, b = r.F[f * 3 + 1] * 3, c = r.F[f * 3 + 2] * 3; const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true); o += 12; for (const q of [a, b, c]) { dv.setFloat32(o, V[q], true); dv.setFloat32(o + 4, V[q + 1], true); dv.setFloat32(o + 8, V[q + 2], true); o += 12; } o += 2; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], {type: 'model/stl'})); a.download = stlName() + '.stl'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); };
  $('gedruckt').onclick = () => window.pofGedruckt && pofGedruckt({snap: () => { renderer.render(scene, cam); return canvas.toDataURL('image/jpeg', .88); }, titel: cfg.titel + ' · ' + P.muster, art: cfg.art, daten: JSON.parse(JSON.stringify(P))});
  function resize() { pofWant(); const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(stage);
  buildParams(); prInfo(); resize(); rebuild();
  mountKontext(THREE, {scene, cam, ctl, stage, hide: [ground], light: dl, mode: 'stand', key: cfg.art, minView: ring ? 70 : 200, size: () => ({w: ring ? 25 : 90, d: ring ? 25 : 70, h: ring ? 30 : 40})});
  pofLoop(() => ctl.update(), () => renderer.render(scene, cam));
  try { pofDruckKnopf('expStl', () => ({name: stlName(), titel: cfg.titel, modus: 'normal', export: () => $('expStl').click()})); } catch (e) {}
}
