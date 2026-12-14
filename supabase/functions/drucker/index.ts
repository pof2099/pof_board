// pof Drucker: Postfach zwischen App und Drucker-Brücke auf dem Mac.
// App (pof, x-board-key) legt Aufträge + Befehle ab, die Brücke (x-drucker-token) holt sie und meldet Status zurück.
// Kein Browser muss mehr direkt mit dem Mac sprechen – geht auch vom iPhone.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-board-key, x-drucker-token", "access-control-allow-methods": "POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const t = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
async function shaHex(s: string) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join(""); }
async function istBesitzer(req: Request, db: any) {
  const k = req.headers.get("x-board-key") || "", KEY = Deno.env.get("BOARD_KEY") || "";
  if (KEY && k.length === KEY.length) { let r = 0; for (let i = 0; i < k.length; i++) r |= k.charCodeAt(i) ^ KEY.charCodeAt(i); if (r === 0) return true; }
  if (/^o\.[0-9a-f]{64}$/.test(k)) { const { data } = await db.from("owner_sessions").select("last_seen").eq("token_sha256", await shaHex(k.slice(2))).maybeSingle(); return !!data && Date.now() - new Date(data.last_seen).getTime() < 180 * 864e5; }
  return false;
}
async function lies(db: any, path: string, leer: any) { const { data } = await db.from("docs").select("data,version").eq("path", path).maybeSingle(); return { d: data?.data || leer, v: data?.version || 0 }; }
async function schreib(db: any, path: string, d: any, v: number) {
  const [col, doc_id] = path.split("/");
  await db.from("docs").upsert({ path, col, doc_id, data: d, version: v + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
}
const BEF = ["pause", "resume", "stop", "licht_an", "licht_aus", "foto", "update", "sicherheitscheck", "ffmpeg"];


/* Oberflächen-Optionen aus dem Maker Space: nur kurze Text-Schlüssel/-Werte, höchstens 24 (die Brücke übernimmt zusätzlich nur Schlüssel aus ihrer Positivliste). */
function optSauber(o: any) {
  const r: Record<string, string> = {};
  if (o && typeof o === "object") for (const k of Object.keys(o).slice(0, 24)) { if (/^[a-z_]{3,40}$/.test(k) && typeof o[k] !== "object") r[k] = String(o[k]).slice(0, 40); }
  return r;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const op = new URL(req.url).searchParams.get("op") || "";
  const b = await req.json().catch(() => ({}));
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  /* ---------------- Brücke (Mac) ---------------- */
  const tok = req.headers.get("x-drucker-token") || "";
  if (tok) {
    if (!/^[0-9a-f]{64}$/.test(tok)) return j({ fehler: "token" }, 400);
    const h = await shaHex(tok);
    const G = await lies(db, "drucker/geraete", { list: [] });
    let g = (G.d.list || []).find((x: any) => x.hash === h);
    if (op === "anmelden") {
      if (!g) {
        if ((G.d.list || []).filter((x: any) => !x.ok && Date.now() - x.at < 864e5).length > 10) return j({ fehler: "zuviel" }, 429);
        g = { hash: h, name: t(b.name, 60) || "Mac", at: Date.now(), ok: false };
        G.d.list = [g, ...(G.d.list || [])].slice(0, 30); await schreib(db, "drucker/geraete", G.d, G.v);
      }
      return j({ erlaubt: !!g.ok });
    }
    if (!g || !g.ok) return j({ erlaubt: false });
    if (op === "abholen") {
      const A = await lies(db, "drucker/auftraege", { list: [] }), B = await lies(db, "drucker/befehle", { list: [] });
      const auf = (A.d.list || []).find((x: any) => x.stufe === "wartet");
      let teile: any[] = [];
      if (auf) {
        for (const p of auf.teile || []) { const { data } = await db.storage.from("drucker").createSignedUrl(p.pfad, 900); if (data) teile.push({ name: p.name, url: data.signedUrl, slot: p.slot, gruppe: p.gruppe }); }
        auf.stufe = "abgeholt"; auf.text = "Mac hat den Auftrag"; auf.t = Date.now(); await schreib(db, "drucker/auftraege", A.d, A.v);
      }
      const bef = (B.d.list || []).filter((x: any) => !x.erledigt && Date.now() - x.at < 10 * 60e3);
      if (bef.length) { for (const x of bef) x.erledigt = Date.now(); await schreib(db, "drucker/befehle", B.d, B.v); }
      return j({ erlaubt: true, auftrag: auf ? { id: auf.id, name: auf.name, modus: auf.modus, slot: auf.slot, opt: auf.opt || {}, trocken: !!auf.trocken, teile } : null, befehle: bef.map((x: any) => x.befehl) });
    }
    if (op === "kamera_hoch") {
      const { data, error } = await db.storage.from("drucker").createSignedUploadUrl("kamera/aktuell.jpg", { upsert: true });
      if (error) return j({ fehler: error.message }, 500);
      return j({ url: data.signedUrl });
    }
    if (op === "melden") {
      if (b.status) {
        const S = await lies(db, "drucker/status", {});
        const st = { ...b.status, mac: g.name, zeit: Date.now() };
        await schreib(db, "drucker/status", st, S.v);
      }
      if (b.sicherheit && typeof b.sicherheit === "object") {
        const S = await lies(db, "drucker/sicherheit", {});
        const roh = JSON.stringify(b.sicherheit);
        await schreib(db, "drucker/sicherheit", roh.length > 12000 ? { fehler: "zu_gross" } : b.sicherheit, S.v);
      }
      if (b.id) {
        const A = await lies(db, "drucker/auftraege", { list: [] }); const a = (A.d.list || []).find((x: any) => x.id === b.id);
        if (a) { a.stufe = t(b.stufe, 20) || a.stufe; a.text = t(b.text, 300); if (b.info) a.info = b.info; a.t = Date.now(); await schreib(db, "drucker/auftraege", A.d, A.v); }
      }
      return j({ ok: 1 });
    }
    return j({ fehler: "op" }, 400);
  }

  /* ---------------- App (pof) ---------------- */
  if (!(await istBesitzer(req, db))) return j({ fehler: "nur_pof" }, 403);
  if (op === "hochladen") {
    const pfad = new Date().toISOString().slice(0, 10) + "/" + crypto.randomUUID().slice(0, 8) + "_" + t(b.name, 60).replace(/[^A-Za-z0-9_.-]+/g, "_") + ".stl";
    const { data, error } = await db.storage.from("drucker").createSignedUploadUrl(pfad);
    if (error) return j({ fehler: error.message }, 500);
    return j({ pfad, url: data.signedUrl });
  }
  if (op === "auftrag") {
    const A = await lies(db, "drucker/auftraege", { list: [] });
    const a = { id: crypto.randomUUID().slice(0, 10), name: t(b.name, 80) || "pof", modus: b.modus === "vase" ? "vase" : "normal", slot: Math.min(4, Math.max(1, +b.slot || 1)),
      teile: (b.teile || []).slice(0, 80).map((p: any) => ({ name: t(p.name, 80), pfad: t(p.pfad, 200), slot: p.slot ? Math.min(4, Math.max(1, +p.slot || 1)) : undefined, gruppe: p.gruppe ? t(p.gruppe, 40) : undefined })), titel: t(b.titel, 60),
      opt: optSauber(b.opt), trocken: !!b.trocken, bild: t(b.bild, 200), stufe: "wartet", text: "Wartet auf den Mac", at: Date.now(), t: Date.now() };
    if (!a.teile.length) return j({ fehler: "keine Teile" }, 400);
    A.d.list = [a, ...(A.d.list || [])].slice(0, 60); await schreib(db, "drucker/auftraege", A.d, A.v);
    return j({ ok: 1, id: a.id });
  }
  if (op === "nochmal") {
    const A = await lies(db, "drucker/auftraege", { list: [] }); const alt = (A.d.list || []).find((x: any) => x.id === b.id);
    if (!alt) return j({ fehler: "unbekannt" }, 404);
    const a = { ...alt, id: crypto.randomUUID().slice(0, 10), slot: b.slot ? Math.min(4, Math.max(1, +b.slot)) : alt.slot, stufe: "wartet", text: "Wartet auf den Mac", info: null, at: Date.now(), t: Date.now() };
    A.d.list = [a, ...A.d.list].slice(0, 60); await schreib(db, "drucker/auftraege", A.d, A.v);
    return j({ ok: 1, id: a.id });
  }
  if (op === "befehl") {
    if (!BEF.includes(b.befehl)) return j({ fehler: "befehl" }, 400);
    const B = await lies(db, "drucker/befehle", { list: [] });
    B.d.list = [{ id: crypto.randomUUID().slice(0, 8), befehl: b.befehl, at: Date.now() }, ...(B.d.list || [])].slice(0, 40); await schreib(db, "drucker/befehle", B.d, B.v);
    return j({ ok: 1 });
  }
  if (op === "kamera") {
    const { data } = await db.storage.from("drucker").createSignedUrl("kamera/aktuell.jpg", 600);
    const S = await lies(db, "drucker/status", {});
    return j({ url: data?.signedUrl || null, zeit: S.d.kamera_zeit || null, fehler: S.d.kamera_fehler || null });
  }
  if (op === "sicherheit") { const S = await lies(db, "drucker/sicherheit", {}); return j({ s: S.d }); }
  if (op === "log") {
    const L = await lies(db, "drucker/protokoll", { list: [] });
    L.d.list = [{ at: Date.now(), text: t(b.text, 500), wo: t(b.wo, 60) }, ...(L.d.list || [])].slice(0, 60); await schreib(db, "drucker/protokoll", L.d, L.v);
    return j({ ok: 1 });
  }
  if (op === "erlauben") {
    const G = await lies(db, "drucker/geraete", { list: [] }); const g = (G.d.list || []).find((x: any) => x.hash === b.hash);
    if (!g) return j({ fehler: "unbekannt" }, 404);
    if (b.ok) g.ok = true; else G.d.list = G.d.list.filter((x: any) => x !== g);
    await schreib(db, "drucker/geraete", G.d, G.v); return j({ ok: 1 });
  }
  return j({ fehler: "op" }, 400);
});
