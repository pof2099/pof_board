// pof Board: merkt sich, auf welchen Geräten die App installiert wird. Unbekannte Plattform → Frage an pof.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const OK = ["ios", "ipados", "android", "mac", "windows"];
const NAMEN: Record<string, string> = { ios: "iPhone", ipados: "iPad", android: "Android", mac: "Mac", windows: "Windows", linux: "Linux", chromeos: "Chromebook", andere: "ein unbekanntes Gerät" };
const t = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
async function upsert(db: any, path: string, data: any, version: number) {
  const [col, doc_id] = path.split("/");
  await db.from("docs").upsert({ path, col, doc_id, data, version: version + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const b = await req.json().catch(() => ({}));
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const p = t(b.plattform, 20).toLowerCase(), plattform = NAMEN[p] ? p : "andere";
  const e = { id: t(b.id, 24) || "g" + Date.now().toString(36), plattform, browser: t(b.browser, 30), art: t(b.art, 20) || "installiert", wer: t(b.wer, 40), at: Date.now() };
  const { data: a } = await db.from("docs").select("data,version").eq("path", "claude/geraete").maybeSingle();
  const G = a?.data || { list: [] };
  if ((G.list || []).filter((x: any) => e.at - x.at < 3600e3).length > 60) return j({ fehler: "zuviel" }, 429);
  const schon = (G.list || []).some((x: any) => x.plattform === plattform);
  G.list = [e, ...(G.list || []).filter((x: any) => !(x.id === e.id && x.art === e.art))].slice(0, 300);
  await upsert(db, "claude/geraete", G, a?.version || 0);
  if (!OK.includes(plattform) && !schon) {
    const { data: tl } = await db.from("docs").select("data,version").eq("path", "todo/liste").maybeSingle();
    const T = tl?.data || { items: [] };
    T.items = [...(T.items || []), { id: "geraet_" + plattform, g: "du", q: "App", t: `Bestätigen: Jemand${e.wer ? " (" + e.wer + ")" : ""} installiert pof Board auf ${NAMEN[plattform]} (${e.browser}). Soll Claude die App dafür anpassen?`, tun: "Antworte im Reiter Fragen oder schreib Claude „ja, anpassen“.", prio: 1, done: false, at: e.at }];
    await upsert(db, "todo/liste", T, tl?.version || 0);
  }
  return j({ ok: true, neu: !OK.includes(plattform) && !schon });
});
