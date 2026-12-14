// pof Shop-Kasse: Stripe Checkout mit Preisen vom Server (nie vom Browser) + Webhook -> Auftrag in der App.
// Braucht zwei Secrets, die pof selbst im Supabase-Dashboard einträgt: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.
// Optional fuer E-Mails: RESEND_API_KEY (+ SHOP_MAIL_FROM, SHOP_MAIL_TO).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-board-key", "access-control-allow-methods": "GET, POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });

const SIZES = [["A3 · 30 × 42 cm", 4500], ["A2 · 42 × 60 cm", 7500], ["70 × 100 cm", 19000], ["80 × 110 cm", 29000]];
const PAPER = ["Matt (Hahnemühle)", "Seidenglanz"];
const FRAME = [["Ohne Rahmen", 0], ["Eiche-Rahmen", 3500]];
const VASES: Record<string, [string, number]> = { rippe: ["Vase Rippe", 2900], kapsel: ["Vase Kapsel", 3200], schuppe: ["Vase Schuppe", 3000], stachel: ["Vase Stachel", 3200], schale: ["Schale", 2700], welle: ["Vase Welle", 2900], zapfen: ["Vase Zapfen", 3200] };
const GUT = [2500, 5000, 10000];
const VCOLORS = ["Rot", "Weiß", "Schwarz", "Grau", "Beige", "Rosa", "Grün", "Blau", "Gelb", "Orange", "Lila", "Braun"];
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
  if (it.k === "gutschein") {
    const w = GUT[+it.wert];
    if (!w) return null;
    return { q, cent: w, name: `Geschenkgutschein ${w / 100} €`, desc: "Code per E-Mail, für alles im Shop", meta: `gutschein:${w}` };
  }
  if (it.k === "katalog") {
    const x = KAT.find((y: any) => y.id === String(it.id));
    if (!x || !(x.preis >= 5 && x.preis <= 500)) return null;
    return { q, cent: Math.round(x.preis * 100), name: String(x.name).slice(0, 80), desc: "3D-gedruckt in Braunschweig", meta: `katalog:${x.id}` };
  }
  return null;
}


const sauber = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f<>]/g, "").trim().slice(0, n);
const mailOk = (m: string) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(m);
async function mail(to: string, betreff: string, text: string) {
  const key = Deno.env.get("RESEND_API_KEY"), from = Deno.env.get("SHOP_MAIL_FROM") || "pof Studio <onboarding@resend.dev>";
  if (!key || !to) return false;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + key, "content-type": "application/json" }, body: JSON.stringify({ from, to: [to], subject: betreff, text }) });
  return r.ok;
}
async function eingang(db: any, art: string, d: any) {
  const { data: a } = await db.from("docs").select("data,version").eq("path", "shop/anfragen").maybeSingle();
  const A = a?.data || { list: [] }; const jetzt = Date.now();
  if ((A.list || []).filter((x: any) => jetzt - x.at < 3600e3).length >= 30) return null;
  const e = { id: art[0] + jetzt.toString(36), art, at: jetzt, ...d, erledigt: false };
  A.list = [e, ...(A.list || [])].slice(0, 500);
  await db.from("docs").upsert({ path: "shop/anfragen", col: "shop", doc_id: "anfragen", data: A, version: (a?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
  const { data: t } = await db.from("docs").select("data,version").eq("path", "todo/liste").maybeSingle();
  const T = t?.data || { items: [] };
  T.items = [...(T.items || []), { id: "anf_" + e.id, g: "du", q: "Shop", t: art === "widerruf" ? `WIDERRUF von ${d.name}: ${d.bestellung} – Geld zurück innerhalb 14 Tagen` : `Shop-Frage von ${d.name} (${d.mail}): ${String(d.text).slice(0, 140)}`, prio: 1, done: false, at: jetzt }];
  await db.from("docs").upsert({ path: "todo/liste", col: "todo", doc_id: "liste", data: T, version: (t?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
  return e;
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

async function stripeGet(path: string) {
  const r = await fetch("https://api.stripe.com/v1/" + path, { headers: { authorization: "Bearer " + Deno.env.get("STRIPE_SECRET_KEY") } });
  return [r.ok, await r.json()] as const;
}
const shaHex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const ipHash = async (req: Request) => (await shaHex((req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "?").split(",").pop() || "?").trim())).slice(0, 16);
async function gesperrt(db: any, k: string, max: number, ms: number) { const { data } = await db.from("login_versuche").select("n,ab").eq("k", k).maybeSingle(); return !!data && Date.now() - new Date(data.ab).getTime() < ms && data.n >= max; }
async function fehlschlag(db: any, k: string, ms: number) { const { data } = await db.from("login_versuche").select("n,ab").eq("k", k).maybeSingle(); const alt = !data || Date.now() - new Date(data.ab).getTime() >= ms; await db.from("login_versuche").upsert({ k, n: alt ? 1 : data.n + 1, ab: alt ? new Date().toISOString() : data.ab }, { onConflict: "k" }); }
function gleich(a: string, b: string) { if (!a || !b || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
// Nur pof (Besitzer): Board-Passwort oder Besitzer-Sitzung "o.<token>" – wie in der board-Funktion
async function istBesitzer(req: Request, db: any) {
  const k = req.headers.get("x-board-key") || "", KEY = Deno.env.get("BOARD_KEY") || "";
  if (KEY && k.length === KEY.length) { let r = 0; for (let i = 0; i < k.length; i++) r |= k.charCodeAt(i) ^ KEY.charCodeAt(i); if (r === 0) return true; }
  if (/^o\.[0-9a-f]{64}$/.test(k)) { const { data } = await db.from("owner_sessions").select("last_seen").eq("token_sha256", await shaHex(k.slice(2))).maybeSingle(); return !!data && Date.now() - new Date(data.last_seen).getTime() < 180 * 864e5; }
  return false;
}
let PM_CACHE: { t: number; v: any } = { t: 0, v: null };
async function zahlarten() {
  if (Date.now() - PM_CACHE.t < 10 * 60e3 && PM_CACHE.v) return PM_CACHE.v;
  const [ok, d] = await stripeGet("payment_method_configurations?limit=10");
  const c = ok ? (d.data || []).find((x: any) => x.is_default) || (d.data || [])[0] : null;
  const an = (k: string) => !!(c && c[k] && c[k].available);
  const v = { paypal: an("paypal"), karte: an("card"), apple: an("apple_pay"), google: an("google_pay"), klarna: an("klarna") };
  PM_CACHE = { t: Date.now(), v }; return v;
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
    return j({ items: K.map((x: any) => ({ id: x.id, name: x.name, preis: x.preis, art: x.art, bild: x.bild, lager: x.lager || 0 })) });
  }


  if (op === "bewertung") {
    const b = await req.json().catch(() => ({}));
    if (b.web) return j({ ok: true });
    const d = { name: sauber(b.name, 40), text: sauber(b.text, 800), was: sauber(b.was, 80), sterne: Math.max(1, Math.min(5, Math.round(+b.sterne || 5))), bestellung: sauber(b.bestellung, 40) };
    if (d.name.length < 2 || d.text.length < 3) return j({ fehler: "felder" }, 400);
    const { data: a } = await db.from("docs").select("data,version").eq("path", "shop/bewertungen").maybeSingle();
    const B = a?.data || { list: [] }; const jetzt = Date.now();
    if ((B.list || []).filter((x: any) => jetzt - x.at < 3600e3).length >= 20) return j({ fehler: "zuviel" }, 429);
    B.list = [{ id: "b" + jetzt.toString(36), at: jetzt, frei: false, ...d }, ...(B.list || [])].slice(0, 400);
    await db.from("docs").upsert({ path: "shop/bewertungen", col: "shop", doc_id: "bewertungen", data: B, version: (a?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
    return j({ ok: true });
  }
  if (op === "newsletter") {
    const b = await req.json().catch(() => ({}));
    const m = sauber(b.mail, 120);
    if (b.web || !mailOk(m)) return j({ fehler: "mail" }, 400);
    const nk = "n:" + await ipHash(req);
    if (await gesperrt(db, nk, 5, 3600e3) || await gesperrt(db, "n:*", 60, 3600e3)) return j({ fehler: "zuviel" }, 429);
    await fehlschlag(db, nk, 3600e3); await fehlschlag(db, "n:*", 3600e3);
    const { data: a } = await db.from("docs").select("data,version").eq("path", "shop/newsletter").maybeSingle();
    const N = a?.data || { list: [] };
    if (!(N.list || []).some((x: any) => x.mail === m.toLowerCase())) N.list = [{ mail: m.toLowerCase(), at: Date.now(), von: sauber(b.von, 20) }, ...(N.list || [])].slice(0, 5000);
    await db.from("docs").upsert({ path: "shop/newsletter", col: "shop", doc_id: "newsletter", data: N, version: (a?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
    return j({ ok: true });
  }
  if (op === "partner") {
    /* Gründung: der Partner trägt seine Angaben selbst ein – nur mit dem Code, den pof in Finanzen erzeugt */
    const b = await req.json().catch(() => ({}));
    const { data: fb } = await db.from("docs").select("data").eq("path", "finanzen/buch").maybeSingle();
    const code = fb?.data?.partnerCode;
    const ipk = "p:" + await ipHash(req);
    if (await gesperrt(db, ipk, 6, 15 * 60e3) || await gesperrt(db, "p:*", 60, 3600e3)) return j({ fehler: "zuviel" }, 429);
    if (!code || typeof b.code !== "string" || !gleich(b.code, code)) { await fehlschlag(db, ipk, 15 * 60e3); await fehlschlag(db, "p:*", 3600e3); await new Promise((r) => setTimeout(r, 600)); return j({ fehler: "code" }, 403); }
    const d = { name: sauber(b.name, 80), adresse: sauber(b.adresse, 160), mail: sauber(b.mail, 120), anteil: sauber(b.anteil, 20), neben: sauber(b.neben, 20), einverstanden: !!b.einverstanden, at: Date.now() };
    if (d.name.length < 3) return j({ fehler: "felder" }, 400);
    const { data: a } = await db.from("docs").select("version").eq("path", "finanzen/partner").maybeSingle();
    await db.from("docs").upsert({ path: "finanzen/partner", col: "finanzen", doc_id: "partner", data: d, version: (a?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
    return j({ ok: true });
  }
  if (op === "bewertungen") {
    const { data: a } = await db.from("docs").select("data").eq("path", "shop/bewertungen").maybeSingle();
    return j({ list: ((a?.data?.list) || []).filter((x: any) => x.frei).map((x: any) => ({ name: x.name, text: x.text, was: x.was, sterne: x.sterne, at: x.at })) });
  }

  if (op === "kontakt" || op === "widerruf") {
    const b = await req.json().catch(() => ({}));
    if (b.web) return j({ ok: true });
    const d: any = { name: sauber(b.name, 80), mail: sauber(b.mail, 120) };
    if (op === "kontakt") d.text = sauber(b.text, 2000); else d.bestellung = sauber(b.bestellung, 200);
    if (d.name.length < 2 || !mailOk(d.mail) || (op === "kontakt" ? d.text.length < 3 : d.bestellung.length < 2)) return j({ fehler: "felder" }, 400);
    const e = await eingang(db, op, d);
    if (!e) return j({ fehler: "zuviel" }, 429);
    const zeit = new Date(e.at).toLocaleString("de-DE", { timeZone: "Europe/Berlin" });
    const shop = Deno.env.get("SHOP_MAIL_TO") || "peer.friedrich06@gmail.com";
    if (op === "widerruf") {
      await mail(d.mail, "Bestätigung deines Widerrufs – pof Studio", `Hallo ${d.name},\n\nwir haben deinen Widerruf am ${zeit} erhalten.\n\nInhalt: Widerruf des Vertrags über: ${d.bestellung}\nName: ${d.name}\nE-Mail: ${d.mail}\n\nWir melden uns mit den nächsten Schritten zur Rücksendung und erstatten den Betrag innerhalb von 14 Tagen.\n\npof Studio · Peer Otto Friedrich · Steinbrecherstraße 23 · 38106 Braunschweig`);
    }
    await mail(shop, (op === "widerruf" ? "WIDERRUF: " : "Shop-Frage: ") + d.name, JSON.stringify(d, null, 2) + "\n\nEingang: " + zeit);
    return j({ ok: true, at: e.at, mail: !!Deno.env.get("RESEND_API_KEY") });
  }

  if (op === "status") {
    const sk = Deno.env.get("STRIPE_SECRET_KEY") || "";
    let za: any = null; if (sk) { try { za = await zahlarten(); } catch (_) { za = null; } }
    return j({ bereit: !!sk && !!Deno.env.get("STRIPE_WEBHOOK_SECRET"), schluessel: !!sk, webhook: !!Deno.env.get("STRIPE_WEBHOOK_SECRET"), test: sk.startsWith("sk_test"), mail: !!Deno.env.get("RESEND_API_KEY"), zahlarten: za });
  }
  if (op === "statistik") {
    if (!(await istBesitzer(req, db))) return j({ fehler: "nur_pof" }, 403);
    if (!Deno.env.get("STRIPE_SECRET_KEY")) return j({ fehler: "nicht_eingerichtet" }, 503);
    const seit = Math.floor(Date.now() / 1000) - 90 * 86400;
    const [[b1, bal], [b2, ch], [b3, po], [b4, bt]] = await Promise.all([stripeGet("balance"), stripeGet("charges?limit=100&created[gte]=" + seit), stripeGet("payouts?limit=10"), stripeGet("balance_transactions?limit=100&created[gte]=" + seit)]);
    if (!b1) return j({ fehler: "stripe", text: bal?.error?.message || "" }, 502);
    const eur = (a: any[]) => (a || []).filter((x: any) => x.currency === "eur").reduce((s: number, x: any) => s + x.amount, 0);
    const zahl = (b2 ? ch.data : []).map((c: any) => ({ id: c.id, at: c.created * 1000, betrag: c.amount, erstattet: c.amount_refunded, status: c.status, bezahlt: c.paid, art: c.payment_method_details?.type || "", marke: c.payment_method_details?.card?.brand || "", name: String(c.billing_details?.name || "").split(" ")[0], land: c.billing_details?.address?.country || "" }));
    const tage: Record<string, { umsatz: number; n: number }> = {};
    for (const c of zahl) if (c.bezahlt && c.status === "succeeded") { const d = new Date(c.at).toISOString().slice(0, 10); tage[d] = tage[d] || { umsatz: 0, n: 0 }; tage[d].umsatz += c.betrag - c.erstattet; tage[d].n++; }
    const gebuehren = (b4 ? bt.data : []).reduce((s: number, x: any) => s + (x.fee || 0), 0);
    let za: any = null; try { za = await zahlarten(); } catch (_) { za = null; }
    return j({ test: (Deno.env.get("STRIPE_SECRET_KEY") || "").startsWith("sk_test"), verfuegbar: eur(bal.available), ausstehend: eur(bal.pending), zahlungen: zahl, tage, gebuehren90: gebuehren,
      auszahlungen: (b3 ? po.data : []).map((x: any) => ({ at: x.created * 1000, ankunft: x.arrival_date * 1000, betrag: x.amount, status: x.status })), zahlarten: za, stand: Date.now() });
  }

  if (op === "checkout") {
    if (!Deno.env.get("STRIPE_SECRET_KEY")) return j({ fehler: "nicht_eingerichtet" }, 503);
    const body = await req.json().catch(() => ({}));
    const KAT = await katalog(db);
    const items = (Array.isArray(body.items) ? body.items : []).slice(0, 20).map((x: any) => zeile(x, KAT));
    if (!items.length || items.some((x: any) => !x)) return j({ fehler: "warenkorb_ungueltig" }, 400);
    /* Set-Rabatt: Print + Objekt zusammen = 5 € weniger (vom ersten Objekt abgezogen) */
    const obj = items.find((x: any) => /^(vase|katalog):/.test(x.meta) && x.cent > 900);
    if (obj && items.some((x: any) => x.meta.startsWith("print:"))) {
      if (obj.q > 1) { obj.q -= 1; items.push({ ...obj, q: 1, cent: obj.cent - 500, name: obj.name + " (Set −5 €)" }); }
      else { obj.cent -= 500; obj.name += " (Set −5 €)"; }
    }
    const f = new URLSearchParams();
    f.set("mode", "payment");
    f.set("locale", body.lang === "en" ? "en" : "de");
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
    if (ev.type !== "checkout.session.completed" && ev.type !== "checkout.session.async_payment_succeeded") return j({ ok: true });
    const s = ev.data.object;
    if (s.payment_status !== "paid") return j({ ok: true, unbezahlt: true });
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
    /* Gutscheine: Stripe-Gutschein + Code anlegen, Code an pof (bis der Mail-Dienst läuft) */
    const codes: string[] = [];
    for (const [art, , q] of korb) {
      if (!String(art).startsWith("gutschein:")) continue;
      for (let n = 0; n < q; n++) {
        const cent = +String(art).split(":")[1], code = "POF" + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().slice(0, 6);
        const f1 = new URLSearchParams(); f1.set("amount_off", String(cent)); f1.set("currency", "eur"); f1.set("duration", "once"); f1.set("name", `Gutschein ${cent / 100} €`);
        const [ok1, c] = await stripe("coupons", f1);
        if (ok1) { const f2 = new URLSearchParams(); f2.set("coupon", c.id); f2.set("code", code); f2.set("max_redemptions", "1"); f2.set("expires_at", String(Math.floor(Date.now() / 1000) + 3 * 365 * 86400)); const [ok2] = await stripe("promotion_codes", f2); if (ok2) codes.push(`${code} (${cent / 100} €)`); }
      }
    }
    if (codes.length) await mail(s.customer_details?.email || "", "Dein pof-Gutschein", `Danke für deinen Kauf!\n\nDein Gutschein-Code: ${codes.join(", ")}\nEinlösbar im Shop: ${SHOP}\n\npof Studio`);
    A.auf = [...(A.auf || []), ...neu];
    await db.from("docs").upsert({ path: "maker/auftraege", col: "maker", doc_id: "auftraege", data: A, version: (a?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
    const { data: t } = await db.from("docs").select("data,version").eq("path", "todo/liste").maybeSingle();
    const T = t?.data || { items: [] };
    T.items = [...(T.items || []), { id: "shop_" + String(s.id).slice(-10), g: "du", t: `Shop-Bestellung von ${kunde}: ${neu.map((x) => x.w).join(", ")} – bis ${bis} verschicken` + (codes.length ? ` · Gutschein-Code(s) ${codes.join(", ")} an ${s.customer_details?.email || "Kunde"} schicken, falls keine Mail rausging` : ""), prio: 1, done: false, at: now }];
    await db.from("docs").upsert({ path: "todo/liste", col: "todo", doc_id: "liste", data: T, version: (t?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
    /* Echte Zahlungen (nicht Testmodus) automatisch als Einnahme in Finanzen buchen */
    if (s.livemode) {
      const { data: fb } = await db.from("docs").select("data,version").eq("path", "finanzen/buch").maybeSingle();
      const F = fb?.data || { buch: [] };
      if (!(F.buch || []).some((x: any) => x.stripe === s.id)) {
        F.buch = [...(F.buch || []), { id: "s" + String(s.id).slice(-10), d: new Date(now).toISOString().slice(0, 10), t: "Shop: " + neu.map((x) => x.w).join(", ").slice(0, 120), k: "shop", b: (s.amount_total || 0) / 100, stripe: s.id, at: now }];
        F.ts = now;
        await db.from("docs").upsert({ path: "finanzen/buch", col: "finanzen", doc_id: "buch", data: F, version: (fb?.version || 0) + 1, deleted: false, updated_at: new Date().toISOString() }, { onConflict: "path" });
      }
    }
    return j({ ok: true });
  }
  return j({ fehler: "op" }, 400);
});
