// pof Shop-Kasse: Stripe Checkout mit Preisen vom Server (nie vom Browser) + Webhook -> Auftrag in der App.
// Braucht zwei Secrets, die pof selbst im Supabase-Dashboard einträgt: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });

// Katalog – muss zu store/index.html passen (SIZES, FRAME, VASES, VMATS). Preise in Cent.
const SIZES = [["A3 · 30 × 42 cm", 4500], ["A2 · 42 × 60 cm", 7500], ["70 × 100 cm", 19000], ["80 × 110 cm", 29000]];
const PAPER = ["Matt (Hahnemühle)", "Seidenglanz"];
const FRAME = [["Ohne Rahmen", 0], ["Eiche-Rahmen", 3500]];
const VASES: Record<string, [string, number]> = { rippe: ["Vase Rippe", 2900], kapsel: ["Vase Kapsel", 3200], schuppe: ["Vase Schuppe", 3000], stachel: ["Vase Stachel", 3200] };
const VCOLORS = ["Terrakotta", "Salbei", "Rauchblau", "Sand", "Anthrazit", "Weiß"];
const VMATS = [["PLA", 0], ["PLA Silk (glänzend)", 300], ["PETG (wasserfest)", 400]];
const VERSAND = 590;
const SHOP = "https://pof2099.github.io/pof_board/store/";

function zeile(it: any, KAT: any[] = []) {
  const q = Math.max(1, Math.min(20, Math.floor(+it.qty || 1)));
  if (it.k === "print") {
    const s = SIZES[+it.size], p = PAPER[+it.paper], f = FRAME[+it.frame];
    if (!s || !p || !f || !/^[\w-]{1,80}$/.test(String(it.id || ""))) return null;
    const name = String(it.name || "Print").slice(0, 80);
    return { q, cent: (s[1] as number) + (f[1] as number), name: `Print „${name}“`, desc: `${s[0]} · ${p} · ${f[0]}`, meta: `print:${it.id}` };
  }
  if (it.k === "vase") {
    const v = VASES[String(it.id)], c = VCOLORS[+it.color], m = VMATS[+it.mat];
    if (!v || !c || !m) return null;
    return { q, cent: v[1] + (m[1] as number), name: v[0], desc: `${c} · ${m[0]}`, meta: `vase:${it.id}` };
  }
  if (it.k === "katalog") {
    const x = KAT.find((y: any) => y.id === String(it.id));
    if (!x || !(x.preis >= 5 && x.preis <= 500)) return null;
    return { q, cent: Math.round(x.preis * 100), name: String(x.name).slice(0, 80), desc: "3D-gedruckt in Braunschweig", meta: `katalog:${x.id}` };
  }
  return null;
}

async function katalog(db: any) {
  const { data } = await db.from("docs").select("data").eq("path", "shop/katalog").maybeSingle();
  return (data?.data?.items || []) as any[];
}

async function stripe(path: string, form: URLSearchParams) {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  const r = await fetch("https://api.stripe.com/v1/" + path, { method: "POST", headers: { authorization: "Bearer " + key, "content-type": "application/x-www-form-urlencoded" }, body: form });
  return [r.ok, await r.json()] as const;
}

async function signaturOk(raw: string, kopf: string, secret: string) {
  const t = (kopf.split(",").find((x) => x.startsWith("t=")) || "").slice(2);
  const v1 = kopf.split(",").filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - +t) > 600) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${raw}`)));
  const hex = [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
  return v1.includes(hex);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const op = new URL(req.url).searchParams.get("op") || "";
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (op === "katalog") {
    const K = await katalog(db);
    return j({ items: K.map((x: any) => ({ id: x.id, name: x.name, preis: x.preis, art: x.art, bild: x.bild })) });
  }

  if (op === "status") return j({ bereit: !!Deno.env.get("STRIPE_SECRET_KEY") && !!Deno.env.get("STRIPE_WEBHOOK_SECRET") });

  if (op === "checkout") {
    if (!Deno.env.get("STRIPE_SECRET_KEY")) return j({ fehler: "nicht_eingerichtet" }, 503);
    const body = await req.json().catch(() => ({}));
    const KAT = await katalog(db);
    const items = (Array.isArray(body.items) ? body.items : []).slice(0, 20).map((x: any) => zeile(x, KAT));
    if (!items.length || items.some((x: any) => !x)) return j({ fehler: "warenkorb_ungueltig" }, 400);
    const f = new URLSearchParams();
    f.set("mode", "payment");
    f.set("locale", "de");
    f.set("allow_promotion_codes", "true");
    f.set("success_url", SHOP + "?danke=1");
    f.set("cancel_url", SHOP + "?abbruch=1");
    f.set("shipping_address_collection[allowed_countries][0]", "DE");
    f.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
    f.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(VERSAND));
    f.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "eur");
    f.set("shipping_options[0][shipping_rate_data][display_name]", "DHL Paket, 2–4 Werktage");
    f.set("custom_text[submit][message]", "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet. Wird für dich gefertigt und in 2–4 Werktagen verschickt.");
    items.forEach((x: any, i: number) => {
      f.set(`line_items[${i}][quantity]`, String(x.q));
      f.set(`line_items[${i}][price_data][currency]`, "eur");
      f.set(`line_items[${i}][price_data][unit_amount]`, String(x.cent));
      f.set(`line_items[${i}][price_data][product_data][name]`, x.name);
      f.set(`line_items[${i}][price_data][product_data][description]`, x.desc);
    });
    f.set("metadata[warenkorb]", JSON.stringify(items.map((x: any) => [x.meta, x.desc, x.q])).slice(0, 490));
    const [ok, s] = await stripe("checkout/sessions", f);
    if (!ok) return j({ fehler: "stripe", info: s?.error?.message || "" }, 502);
    return j({ url: s.url });
  }

  if (op === "webhook") {
    const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    const raw = await req.text();
    if (!secret || !(await signaturOk(raw, req.headers.get("stripe-signature") || "", secret))) return j({ fehler: "signatur" }, 400);
    const ev = JSON.parse(raw);
    if (ev.type !== "checkout.session.completed") return j({ ok: true });
    const s = ev.data.object;
    let korb: [string, string, number][] = [];
    try { korb = JSON.parse(s.metadata?.warenkorb || "[]"); } catch (_) { korb = []; }
    const name = String(s.customer_details?.name || "Kunde").split(" ");
    const kunde = name[0] + (name[1] ? " " + name[1][0] + "." : "");
    const now = Date.now(), bis = new Date(now + 3 * 864e5).toISOString().slice(0, 10);
    const neu: any[] = korb.map(([art, desc, q], i) => ({ id: "st" + String(s.id).slice(-8) + i, w: `${String(art).split(":")[1]} (${desc})${q > 1 ? " ×" + q : ""}`, k: kunde, p: 0, fil: "", g: 0, dr: "", st: "offen", bis, min: 0, stripe: s.id, quelle: "shop", at: now }));
    if (neu.length) neu[0].p = (s.amount_total || 0) / 100;
    const { data: a } = await db.from("docs").select("data,version").eq("path", "maker/auftraege").maybeSingle();
    const A = a?.data || { auf: [], lager: [] };
    if ((A.auf || []).some((x: any) => x.stripe === s.id)) return j({ ok: true, doppelt: true });
    A.auf = [...(A.auf || []), ...neu];
    await db.from("docs").upsert({ path: "maker/auftraege", col: "maker", doc_id: "auftraege", data: A, version: (a?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
    const { data: t } = await db.from("docs").select("data,version").eq("path", "todo/liste").maybeSingle();
    const T = t?.data || { items: [] };
    T.items = [...(T.items || []), { id: "shop_" + String(s.id).slice(-10), g: "du", t: `Shop-Bestellung von ${kunde}: ${neu.map((x) => x.w).join(", ")} – bis ${bis} verschicken`, prio: 1, done: false, at: now }];
    await db.from("docs").upsert({ path: "todo/liste", col: "todo", doc_id: "liste", data: T, version: (t?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
    return j({ ok: true });
  }
  return j({ fehler: "op" }, 400);
});
