// pof Not-Aus: Mit einem Codewort, das nur pof kennt, werden App-Daten, Dateien und Sicherungen endgültig gelöscht
// und Website/Shop gehen offline. Das Codewort wird nur als PBKDF2-Hash gespeichert (Tabelle notaus, nur Server).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-board-key", "access-control-allow-methods": "GET, POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store" } });
const hex = (a: ArrayBuffer | Uint8Array) => [...new Uint8Array(a)].map(b => b.toString(16).padStart(2, "0")).join("");
async function shaHex(s: string) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))); }
async function istBesitzer(req: Request, db: any) {
  const k = req.headers.get("x-board-key") || "", KEY = Deno.env.get("BOARD_KEY") || "";
  if (KEY && k.length === KEY.length) { let r = 0; for (let i = 0; i < k.length; i++) r |= k.charCodeAt(i) ^ KEY.charCodeAt(i); if (r === 0) return true; }
  if (/^o\.[0-9a-f]{64}$/.test(k)) { const { data } = await db.from("owner_sessions").select("last_seen").eq("token_sha256", await shaHex(k.slice(2))).maybeSingle(); return !!data && Date.now() - new Date(data.last_seen).getTime() < 180 * 864e5; }
  return false;
}
const norm = (w: unknown) => String(w ?? "").normalize("NFC").trim();
async function ableiten(wort: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(wort), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256));
}
function gleich(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

async function vernichten(db: any) {
  await db.from("notaus").update({ aktiv: true, ausgeloest: new Date().toISOString() }).eq("id", 1);
  const ergebnis: any = { dateien: 0 };
  // 1) Dateien in allen Speicher-Eimern
  const { data: eimer } = await db.storage.listBuckets();
  for (const e of eimer || []) {
    const offen = [""]; let runden = 0;
    while (offen.length && runden++ < 400) {
      const pre = offen.shift()!;
      const { data: L } = await db.storage.from(e.name).list(pre, { limit: 1000 });
      const dateien: string[] = [];
      for (const x of L || []) { const p = pre ? pre + "/" + x.name : x.name; if (x.id) dateien.push(p); else offen.push(p); }
      for (let i = 0; i < dateien.length; i += 100) { await db.storage.from(e.name).remove(dateien.slice(i, i + 100)); ergebnis.dateien += Math.min(100, dateien.length - i); }
      if ((L || []).length === 1000) offen.unshift(pre);
    }
  }
  // 2) Datenbank: App-Daten, Sicherungen, Sitzungen
  const { data: n, error } = await db.rpc("notaus_db_loeschen");
  ergebnis.daten = n || null; if (error) ergebnis.fehler = error.message;
  return ergebnis;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const op = new URL(req.url).searchParams.get("op") || "";
  const b = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: N } = await db.from("notaus").select("*").eq("id", 1).maybeSingle();

  // öffentlich: Website/Shop fragen nur, ob der Not-Aus aktiv ist
  if (op === "aktiv") return j({ aktiv: !!N?.aktiv });

  if (!(await istBesitzer(req, db))) return j({ fehler: "nur_pof" }, 403);
  if (op === "status") return j({ gesetzt: !!N?.hash, gesetzt_am: N?.gesetzt || null, aktiv: !!N?.aktiv });

  const pruef = async (wort: string) => !!N?.hash && gleich(await ableiten(wort, N.salt), N.hash);
  const fehl = (N?.fehlversuche || []).filter((t: number) => Date.now() - t < 3600e3);

  if (op === "setzen") {
    const neu = norm(b.wort);
    if (neu.length < 6 || neu.length > 80) return j({ fehler: "Das Codewort braucht 6 bis 80 Zeichen." }, 400);
    if (N?.hash) {
      if (fehl.length >= 5) return j({ fehler: "Zu viele Versuche. In einer Stunde wieder." }, 429);
      if (!(await pruef(norm(b.altes)))) { await db.from("notaus").update({ fehlversuche: [...fehl, Date.now()] }).eq("id", 1); return j({ fehler: "Das alte Codewort stimmt nicht." }, 403); }
    }
    const salt = crypto.randomUUID();
    await db.from("notaus").update({ salt, hash: await ableiten(neu, salt), gesetzt: new Date().toISOString(), fehlversuche: [] }).eq("id", 1);
    return j({ ok: 1 });
  }
  // pruefen: jede Chat-Nachricht wird hier still verglichen – passt sie genau zum Codewort, wird ausgelöst
  if (op === "pruefen" || op === "ausloesen") {
    if (!N?.hash) return j({ ausgeloest: false });
    if (op === "ausloesen" && fehl.length >= 5) return j({ fehler: "Zu viele Versuche. In einer Stunde wieder." }, 429);
    const wort = norm(b.wort ?? b.text);
    if (wort.length < 6 || wort.length > 80 || !(await pruef(wort))) {
      if (op === "ausloesen") await db.from("notaus").update({ fehlversuche: [...fehl, Date.now()] }).eq("id", 1);
      return j({ ausgeloest: false });
    }
    const r = await vernichten(db);
    return j({ ausgeloest: true, ...r });
  }
  if (op === "aufheben") {
    if (fehl.length >= 5) return j({ fehler: "Zu viele Versuche. In einer Stunde wieder." }, 429);
    if (!(await pruef(norm(b.wort)))) { await db.from("notaus").update({ fehlversuche: [...fehl, Date.now()] }).eq("id", 1); return j({ fehler: "Codewort stimmt nicht." }, 403); }
    await db.from("notaus").update({ aktiv: false }).eq("id", 1);
    return j({ ok: 1 });
  }
  return j({ fehler: "op" }, 400);
});
