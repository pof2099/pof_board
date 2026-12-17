import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// Wer schreibt? Wird NUR hier auf dem Server aus dem Passwort bestimmt.
//   BOARD_KEY  -> "pof" (Besitzer)      Sitzung "m.<token>" -> eingeladenes Mitglied (Rolle "gast", mit Admin-Flag aus tasks/zugriff)
//   Sitzung "o.<token>" -> Besitzer (statt das Passwort im Browser zu speichern)
//   Tabelle board_keys (sha256) -> z. B. "claude"
// v13: Raten-Limits (Passwort, Konto, Schluessel), Upload-Limit fuer Gaeste, Admin-Rolle auf dem Server, Admin-Vorschlaege.
// v14: IP aus cf-connecting-ip / letztem X-Forwarded-For-Eintrag, Admin-Flags fuer Mitglieder unsichtbar (zugriff gefiltert),
//      Gaeste duerfen tasks/zugriff nie schreiben, Mitgliederliste + oeffentliches Profil (leute, profil_set).
// v15: konto_loeschen – Gast loescht sein Konto selbst (Passwort, Konto, Sitzungen, Profil, eigene Notizen).
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const KEY = Deno.env.get("BOARD_KEY") || "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-board-key, x-name",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json" } });
function eq(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const hex = (u: Uint8Array) => Array.from(u, (x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
const rid = () => hex(crypto.getRandomValues(new Uint8Array(12)));
const ALLOWED = /^image\/(png|jpeg|gif|webp)$/;
const ID = /^[0-9a-f]{32}$/;
const RID = /^[0-9a-f]{24}$/;
const POS = new Set(["x", "y", "w", "h", "x1", "y1", "x2", "y2", "pts", "z"]);
const AUTH = new Set(["by", "name", "ed", "edName", "edAt", "at"]);
const STALE_MS = 15 * 60 * 1000;
const KEEP = 20;
const MAX_FILE_BYTES = 400 * 1048576;
const MAX_DOC_BYTES = 700 * 1024;
const MAX_ITEMS = 1500;
const OWNER_DAYS = 180;
const GAST_UPLOAD_MAX = 8 * 1048576;
const MIN15 = 15 * 60e3, STD = 3600e3;

/* ---------- Raten-Limits (ueberleben Neustarts, in der Datenbank) ---------- */
// Supabase/Cloudflare setzen cf-connecting-ip selbst; ein vom Client mitgeschickter X-Forwarded-For steht vorn, der echte Wert zuletzt.
const ipOf = (req: Request) => {
  const cf = (req.headers.get("cf-connecting-ip") || "").trim();
  if (cf) return cf.slice(0, 64);
  const xs = (req.headers.get("x-forwarded-for") || "").split(",").map((s) => s.trim()).filter(Boolean);
  return (xs[xs.length - 1] || "?").slice(0, 64);
};
async function gesperrt(k: string, max: number, ms: number) {
  const { data } = await sb.from("login_versuche").select("n,ab").eq("k", k).maybeSingle();
  return !!data && Date.now() - new Date(data.ab).getTime() < ms && data.n >= max;
}
async function fehlschlag(k: string, ms: number) {
  const { data } = await sb.from("login_versuche").select("n,ab").eq("k", k).maybeSingle();
  const alt = !data || Date.now() - new Date(data.ab).getTime() >= ms;
  await sb.from("login_versuche").upsert({ k, n: alt ? 1 : data!.n + 1, ab: alt ? new Date().toISOString() : data!.ab }, { onConflict: "k" });
}
const vergessen = (k: string) => sb.from("login_versuche").delete().eq("k", k);
const ZUVIEL = { ok: false, message: "Zu viele Versuche. Bitte in 15 Minuten nochmal." };

function content(it: any) {
  const o: any = {};
  for (const k of Object.keys(it || {}).sort()) if (!POS.has(k) && !AUTH.has(k) && k !== "answer") o[k] = it[k];
  return JSON.stringify(o);
}
const cleanName = (s: string | null) => { let v = s || ""; try { v = decodeURIComponent(v) } catch (_) {} return v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40) || "Gast"; };
const cleanTxt = (s: unknown, n = 80) => String(s ?? "").replace(/[\u0000-\u001f<>\\/]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const cleanLang = (s: unknown, n = 600) => String(s ?? "").replace(/[\u0000-\u0008\u000b-\u001f<>]/g, "").trim().slice(0, n);

function stamp(oldList: any[], newList: any[], role: string, name: string, now: number) {
  const old = new Map((oldList || []).map((i: any) => [i.id, i]));
  const out: any[] = [];
  for (const it of newList || []) {
    if (!it || typeof it !== "object") continue;
    const o: any = old.get(it.id);
    const n = { ...it };
    const nm = role === "pof" ? "" : name;
    if (!o) {
      n.by = role; n.at = now; delete n.ed; delete n.edName; delete n.edAt;
      if (nm && role === "gast") n.name = nm; else delete n.name;
    } else {
      n.by = o.by; if (o.name) n.name = o.name; else delete n.name; if (o.at) n.at = o.at;
      const changed = content(n) !== content(o);
      const ansChanged = (n.answer ?? "") !== (o.answer ?? "");
      if (role === "gast" && (o.by !== "gast" || o.name !== name)) { out.push(o); continue; }
      if (changed || ansChanged) {
        if (role !== o.by || (role === "gast" && name !== o.name)) { n.ed = role; n.edAt = now; if (role === "gast") n.edName = name; else delete n.edName; }
        else if (o.ed) { n.ed = o.ed; n.edAt = o.edAt; if (o.edName) n.edName = o.edName; }
      } else if (o.ed) { n.ed = o.ed; n.edAt = o.edAt; if (o.edName) n.edName = o.edName; } else { delete n.ed; delete n.edAt; delete n.edName; }
    }
    out.push(n);
  }
  if (role === "gast") {
    const ids = new Set(out.map((i) => i.id));
    for (const o of oldList || []) if (!ids.has(o.id) && !(o.by === "gast" && o.name === name)) out.push(o);
  }
  return out;
}

/* ---------- Konten (nur mit Einladung) ---------- */
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function pbkdf2(pw: string, salt: Uint8Array) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return b64(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, k, 256)));
}
const memberName = (s: unknown) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
async function newSession(mid: string) {
  const tok = hex(crypto.getRandomValues(new Uint8Array(32)));
  const { error } = await sb.from("sessions").insert({ token_sha256: await sha(tok), member_id: mid });
  if (error) throw error;
  return "m." + tok;
}
async function inviteRow(code: string) {
  if (!/^[0-9a-f]{32}$/.test(code)) return null;
  const { data } = await sb.from("invites").select("*").eq("code_sha256", await sha(code)).maybeSingle();
  if (!data || data.used_at || new Date(data.expires_at).getTime() < Date.now()) return null;
  return data;
}
async function publicOp(op: string, body: any, iph: string) {
  if (op === "invite_info" || op === "join") {
    if (await gesperrt("j:" + iph, 20, MIN15)) return ZUVIEL;
  }
  if (op === "invite_info") { const inv = await inviteRow(String(body.code || "")); if (!inv) await fehlschlag("j:" + iph, MIN15); return inv ? { ok: true, name: inv.name } : { ok: false }; }
  if (op === "owner_login") {
    if (await gesperrt("o:" + iph, 8, MIN15) || await gesperrt("o:*", 120, STD)) { await new Promise((r) => setTimeout(r, 800)); return ZUVIEL; }
    const pw = String(body.password || "");
    if (!eq(pw, KEY)) { await fehlschlag("o:" + iph, MIN15); await fehlschlag("o:*", STD); await new Promise((r) => setTimeout(r, 800)); return { ok: false, message: "Falsches Passwort." }; }
    await vergessen("o:" + iph);
    const tok = hex(crypto.getRandomValues(new Uint8Array(32)));
    const { error } = await sb.from("owner_sessions").insert({ token_sha256: await sha(tok), label: cleanTxt(body.label, 60) || null });
    if (error) throw error;
    return { ok: true, token: "o." + tok };
  }
  if (op === "join") {
    const code = String(body.code || ""), pw = String(body.password || "");
    if (pw.length < 8) return { ok: false, message: "Passwort: mindestens 8 Zeichen." };
    const inv = await inviteRow(code); if (!inv) { await fehlschlag("j:" + iph, MIN15); return { ok: false, message: "Einladung ist abgelaufen oder schon benutzt." }; }
    const { data: taken } = await sb.from("invites").update({ used_at: new Date().toISOString() }).eq("code_sha256", inv.code_sha256).is("used_at", null).select("code_sha256");
    if (!taken || !taken.length) return { ok: false, message: "Einladung ist schon benutzt." };
    const mid = "m_" + hex(crypto.getRandomValues(new Uint8Array(8))), salt = crypto.getRandomValues(new Uint8Array(16));
    const { error } = await sb.from("members").insert({ id: mid, name: inv.name, name_lc: inv.name.toLowerCase(), pw_hash: await pbkdf2(pw, salt), pw_salt: b64(salt) });
    if (error) return { ok: false, message: "Diesen Namen gibt es schon. Bitte pof um eine neue Einladung." };
    await sb.from("invites").update({ member_id: mid }).eq("code_sha256", inv.code_sha256);
    return { ok: true, token: await newSession(mid), name: inv.name };
  }
  if (op === "login") {
    if (await gesperrt("l:" + iph, 25, MIN15)) { await new Promise((r) => setTimeout(r, 600)); return ZUVIEL; }
    const nm = memberName(body.name), pw = String(body.password || "");
    const { data: m } = await sb.from("members").select("*").eq("name_lc", nm.toLowerCase()).maybeSingle();
    const locked = m && m.fails >= 8 && m.fail_at && Date.now() - new Date(m.fail_at).getTime() < 15 * 60 * 1000;
    if (!m || m.disabled || locked) { await fehlschlag("l:" + iph, MIN15); await new Promise((r) => setTimeout(r, 600)); return { ok: false, message: locked ? "Zu viele Versuche. In 15 Minuten nochmal." : "Name oder Passwort falsch." }; }
    if (await pbkdf2(pw, unb64(m.pw_salt)) !== m.pw_hash) {
      await sb.from("members").update({ fails: (m.fails || 0) + 1, fail_at: new Date().toISOString() }).eq("id", m.id);
      await fehlschlag("l:" + iph, MIN15);
      await new Promise((r) => setTimeout(r, 600)); return { ok: false, message: "Name oder Passwort falsch." };
    }
    await sb.from("members").update({ fails: 0, fail_at: null, last_seen: new Date().toISOString() }).eq("id", m.id);
    return { ok: true, token: await newSession(m.id), name: m.name };
  }
  return null;
}
async function ownerOp(op: string, body: any) {
  if (op === "invite_create") {
    const nm = memberName(body.name); if (nm.length < 2) return { ok: false, message: "Bitte einen Namen eingeben." };
    if (nm.toLowerCase() === "pof" || nm.toLowerCase() === "claude") return { ok: false, message: "Dieser Name ist reserviert." };
    const { data: ex } = await sb.from("members").select("id").eq("name_lc", nm.toLowerCase()).maybeSingle();
    if (ex) return { ok: false, message: "Es gibt schon jemanden mit diesem Namen." };
    const code = hex(crypto.getRandomValues(new Uint8Array(16)));
    const { error } = await sb.from("invites").insert({ code_sha256: await sha(code), name: nm, expires_at: new Date(Date.now() + 14 * 864e5).toISOString() });
    if (error) throw error; return { ok: true, code, name: nm };
  }
  if (op === "members_list") {
    const { data: ms } = await sb.from("members").select("id,name,created_at,last_seen,disabled").order("created_at");
    const { data: inv } = await sb.from("invites").select("code_sha256,name,created_at,expires_at").is("used_at", null).gt("expires_at", new Date().toISOString()).order("created_at");
    return { members: ms || [], invites: (inv || []).map((i) => ({ id: i.code_sha256.slice(0, 16), name: i.name, created_at: i.created_at, expires_at: i.expires_at })) };
  }
  if (op === "invite_revoke") {
    const id = String(body.id || ""); if (!/^[0-9a-f]{16}$/.test(id)) return { error: "bad_id" };
    await sb.from("invites").delete().like("code_sha256", id + "%").is("used_at", null); return { ok: true };
  }
  if (op === "member_remove") {
    const id = String(body.id || ""); if (!/^m_[0-9a-f]{16}$/.test(id)) return { error: "bad_id" };
    await sb.from("members").delete().eq("id", id); return { ok: true };
  }
  if (op === "owner_sessions_end") {
    await sb.from("owner_sessions").delete().neq("token_sha256", String(body.keep || "")); return { ok: true };
  }
  return null;
}
const sharedWith = (d: any, mid: string, admin = false) => admin || (!!mid && Array.isArray(d?.shared) && d.shared.includes(mid));

// Mitglieder sehen von tasks/zugriff nur ihren eigenen Eintrag: nie, wer sonst Admin ist oder was andere freigeschaltet haben.
function zugriffFuerGast(d: any, mid: string) {
  const o: any = { ...d, shared: undefined };
  o.features = d?.features && d.features[mid] ? { [mid]: d.features[mid] } : {};
  o.names = d?.names && d.names[mid] ? { [mid]: d.names[mid] } : {};
  o.admin = d?.admin && d.admin[mid] ? { [mid]: true } : {};
  o.pending = {};
  return o;
}
const gastSicht = (r: any, mid: string, admin: boolean) =>
  r.doc_id === "zugriff" ? zugriffFuerGast(r.data, mid) : { ...r.data, shared: undefined };

/* ---------- Rhino ---------- */
const isStale = (f: any) => !f.locked_by || !f.heartbeat || Date.now() - new Date(f.heartbeat).getTime() > STALE_MS;
const holds = (f: any, role: string, name: string) => !isStale(f) && f.locked_by === role && f.locked_name === name;
const lockOut = (f: any) => isStale(f) ? null : { by: f.locked_by, name: f.locked_name, at: f.locked_at, heartbeat: f.heartbeat };
async function signDown(path: string) { const { data, error } = await sb.storage.from("rhino").createSignedUrl(path, 3600); if (error) throw error; return data.signedUrl; }
const partPaths = (v: any) => (v.parts || 1) > 1 ? Array.from({ length: v.parts }, (_, i) => `${v.path}.p${i}`) : [v.path];
async function signAll(v: any) { const out: string[] = []; for (const p of partPaths(v)) out.push(await signDown(p)); return out; }
async function getFile(id: string) { const { data } = await sb.from("rhino_files").select("*").eq("id", id).maybeSingle(); return data; }
async function latest(fileId: string) { const { data } = await sb.from("rhino_versions").select("*").eq("file_id", fileId).order("n", { ascending: false }).limit(1).maybeSingle(); return data; }

async function rhino(op: string, body: any, role: string, name: string, mid = "", admin = false) {
  const mayUse = (f: any) => role !== "gast" || admin || (mid && (f.shared || []).includes(mid));
  if (op === "rhino_share") {
    if (role !== "pof") return { error: "forbidden" };
    const shared = (Array.isArray(body.shared) ? body.shared : []).map(String).filter((x: string) => /^m_[0-9a-f]{16}$/.test(x)).slice(0, 100);
    const { error } = await sb.from("rhino_files").update({ shared }).eq("id", String(body.file_id || ""));
    if (error) throw error; return { ok: true, shared };
  }
  if (op === "rhino_list") {
    let { data: files, error } = await sb.from("rhino_files").select("*").order("project").order("name");
    if (error) throw error;
    files = (files || []).filter(mayUse);
    const { data: vers } = await sb.from("rhino_versions").select("id,file_id,n,size_raw,size_stored,by,by_name,comment,created_at").order("n", { ascending: false });
    const by = new Map<string, any[]>();
    for (const v of vers || []) { if (!by.has(v.file_id)) by.set(v.file_id, []); by.get(v.file_id)!.push(v); }
    return { files: (files || []).map((f) => ({ id: f.id, project: f.project, name: f.name, lock: lockOut(f), versions: by.get(f.id) || [], ...(role === "pof" ? { shared: f.shared || [] } : {}) })), me: { role, name } };
  }
  if (op === "rhino_lock") {
    let f: any = body.file_id ? await getFile(String(body.file_id)) : null;
    if (f && !mayUse(f)) return { error: "not_found" };
    if (!f && body.project && body.name && role !== "gast") {
      const project = cleanTxt(body.project, 60), fname = cleanTxt(body.name, 80).replace(/\.3dm$/i, "");
      if (!project || !fname) return { error: "bad_name" };
      const { data: ex } = await sb.from("rhino_files").select("*").eq("project", project).eq("name", fname).maybeSingle();
      f = ex;
      if (!f) { const { data: nf, error } = await sb.from("rhino_files").insert({ id: rid(), project, name: fname }).select("*").single(); if (error) throw error; f = nf; }
    }
    if (!f) return { error: "not_found" };
    if (!isStale(f) && !holds(f, role, name) && !(body.force && role === "pof")) return { ok: false, lock: lockOut(f), file_id: f.id };
    const now = new Date().toISOString();
    const keepAt = holds(f, role, name) ? f.locked_at : now;
    const { error } = await sb.from("rhino_files").update({ locked_by: role, locked_name: name, locked_at: keepAt, heartbeat: now }).eq("id", f.id);
    if (error) throw error;
    const v = await latest(f.id); const vu = v ? await signAll(v) : [];
    return { ok: true, file_id: f.id, project: f.project, name: f.name, version: v ? { id: v.id, n: v.n, gz: v.gz, parts: v.parts || 1, by_name: v.by_name, created_at: v.created_at, urls: vu, url: vu[0] } : null };
  }
  const f = await getFile(String(body.file_id || ""));
  if (!f || !mayUse(f)) return { error: "not_found" };
  if (op === "rhino_heartbeat") {
    if (!holds(f, role, name)) return { ok: false, lock: lockOut(f) };
    await sb.from("rhino_files").update({ heartbeat: new Date().toISOString() }).eq("id", f.id);
    return { ok: true };
  }
  if (op === "rhino_unlock") {
    if (!holds(f, role, name) && !(role === "pof" && body.force) && !isStale(f)) return { ok: false, lock: lockOut(f) };
    await sb.from("rhino_files").update({ locked_by: null, locked_name: null, locked_at: null, heartbeat: null }).eq("id", f.id);
    return { ok: true };
  }
  if (op === "rhino_upload_url") {
    if (!holds(f, role, name)) return { ok: false, error: "not_locked", lock: lockOut(f) };
    const vid = rid(); const path = `${f.id}/${vid}.3dm${body.gz === false ? "" : ".gz"}`;
    const parts = Math.max(1, Math.min(40, Number(body.parts) || 1));
    const urls: string[] = [];
    for (let i = 0; i < parts; i++) {
      const { data, error } = await sb.storage.from("rhino").createSignedUploadUrl(parts > 1 ? `${path}.p${i}` : path);
      if (error) throw error; urls.push(data.signedUrl);
    }
    return { ok: true, version_id: vid, path, url: urls[0], urls, parts };
  }
  if (op === "rhino_commit") {
    if (!holds(f, role, name)) return { ok: false, error: "not_locked", lock: lockOut(f) };
    const vid = String(body.version_id || ""); const path = String(body.path || "");
    if (!RID.test(vid) || !path.startsWith(f.id + "/" + vid + ".3dm")) return { error: "bad_version" };
    const dir = path.split("/")[0], fn = path.split("/")[1];
    const parts = Math.max(1, Math.min(40, Number(body.parts) || 1));
    const { data: objs } = await sb.storage.from("rhino").list(dir, { search: vid, limit: 100 });
    const names = new Set((objs || []).map((o: any) => o.name));
    const want = parts > 1 ? Array.from({ length: parts }, (_, i) => `${fn}.p${i}`) : [fn];
    if (!want.every((w) => names.has(w))) return { error: "upload_missing" };
    const stored = (objs || []).filter((o: any) => want.includes(o.name)).reduce((t: number, o: any) => t + (o.metadata?.size || 0), 0);
    const v = await latest(f.id);
    const n = (v?.n || 0) + 1;
    const row = { id: vid, file_id: f.id, n, path, size_raw: Number(body.size_raw) || null, size_stored: stored || null, parts, gz: path.endsWith(".gz"), by: role, by_name: role === "pof" ? "pof" : name, comment: cleanTxt(body.comment, 200) || null };
    const { error } = await sb.from("rhino_versions").insert(row);
    if (error) throw error;
    const now = new Date().toISOString();
    if (body.release) await sb.from("rhino_files").update({ locked_by: null, locked_name: null, locked_at: null, heartbeat: null }).eq("id", f.id);
    else await sb.from("rhino_files").update({ heartbeat: now }).eq("id", f.id);
    const { data: all } = await sb.from("rhino_versions").select("id,path,parts,size_stored").eq("file_id", f.id).order("n", { ascending: false });
    let sum = 0; const old: any[] = [];
    (all || []).forEach((o: any, i: number) => { sum += o.size_stored || 0; if (i >= 2 && (i >= KEEP || sum > MAX_FILE_BYTES)) old.push(o); });
    if (old.length) { await sb.storage.from("rhino").remove(old.flatMap((o: any) => partPaths(o))); await sb.from("rhino_versions").delete().in("id", old.map((o) => o.id)); }
    return { ok: true, n };
  }
  if (op === "rhino_download") {
    let v: any;
    if (body.version_id) { const { data } = await sb.from("rhino_versions").select("*").eq("id", String(body.version_id)).eq("file_id", f.id).maybeSingle(); v = data; }
    else v = await latest(f.id);
    if (!v) return { error: "no_version" };
    const urls = await signAll(v); return { ok: true, n: v.n, gz: v.gz, parts: v.parts || 1, name: f.name, url: urls[0], urls };
  }
  return { error: "unknown_op" };
}

/* ---------- Letzter Stand (Bildschirmfotos der offenen Programme) ---------- */
const SNAP_KEEP = 12;
async function snap(op: string, body: any, role: string) {
  if (op === "snap_upload_url") {
    if (role !== "geraet" && role !== "pof" && role !== "claude") return { error: "forbidden" };
    const id = rid(); const path = `${id}.jpg`;
    const { data, error } = await sb.storage.from("snaps").createSignedUploadUrl(path);
    if (error) throw error;
    return { ok: true, id, path, url: data.signedUrl };
  }
  if (op === "snap_commit") {
    if (role !== "geraet" && role !== "pof" && role !== "claude") return { error: "forbidden" };
    const id = String(body.id || ""); if (!RID.test(id)) return { error: "bad_id" };
    const app = cleanTxt(body.app, 60), machine = cleanTxt(body.machine, 60) || "Mac";
    if (!app) return { error: "bad_app" };
    const row = { id, app, doc: cleanTxt(body.doc, 160) || null, machine, path: `${id}.jpg`, w: Number(body.w) || null, h: Number(body.h) || null };
    const { error } = await sb.from("snapshots").insert(row);
    if (error) throw error;
    const { data: old } = await sb.from("snapshots").select("id,path").eq("app", app).eq("machine", machine).order("created_at", { ascending: false }).range(SNAP_KEEP, 500);
    if (old && old.length) { await sb.storage.from("snaps").remove(old.map((o) => o.path)); await sb.from("snapshots").delete().in("id", old.map((o) => o.id)); }
    return { ok: true };
  }
  if (op === "snap_list") {
    if (role === "gast") return { error: "forbidden" };
    const { data, error } = await sb.from("snapshots").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    const rows = data || [];
    const urls: Record<string, string> = {};
    if (rows.length) { const { data: su } = await sb.storage.from("snaps").createSignedUrls(rows.map((r) => r.path), 3600 * 6); for (const d of su || []) if (d.path && d.signedUrl) urls[d.path] = d.signedUrl; }
    return { snaps: rows.map((r) => ({ id: r.id, app: r.app, doc: r.doc, machine: r.machine, w: r.w, h: r.h, at: r.created_at, url: urls[r.path] || null })) };
  }
  return { error: "unknown_op" };
}

/* ---------- Docs lesen/schreiben (nur fuer Server-Ops) ---------- */
async function lesDoc(path: string, leer: any) { const { data } = await sb.from("docs").select("data,version").eq("path", path).eq("deleted", false).maybeSingle(); return { d: data?.data || leer, v: data?.version || 0 }; }
async function schreibDoc(path: string, d: any) {
  const [col, doc_id] = path.split("/");
  const { error } = await sb.from("docs").upsert({ path, col, doc_id, data: d, deleted: false }, { onConflict: "path" });
  if (error) throw error;
}

/* ---------- Admin-Vorschlaege: Admins sehen die Liste, stimmen ab und reichen eigene Ideen ein ---------- */
async function admOp(op: string, body: any, role: string, name: string, mid: string) {
  const wer = role === "pof" ? "pof" : mid;
  if (op === "adm_vorschlaege") {
    const V = await lesDoc("claude/vorschlaege", { list: [] });
    const S = await lesDoc("vorschlaege/stimmen", { v: {} });
    const I = await lesDoc("vorschlaege/ideen", { list: [] });
    const list = (V.d.list || []).filter((x: any) => x && x.status !== "doppelt").slice(-150).reverse().map((x: any) => ({ id: x.id, titel: x.titel, warum: x.warum, kurz: x.kurz, vorschlag: x.vorschlag, bereich: x.bereich, bild: x.bild, status: x.status, prio: x.prio, kette: x.kette, ketteTitel: x.ketteTitel, at: x.at }));
    const mine: Record<string, string> = {}, count: Record<string, { ja: number; nein: number }> = {};
    for (const [vid, m] of Object.entries(S.d.v || {}) as [string, any][]) {
      if (m[wer]) mine[vid] = m[wer].v;
      for (const x of Object.values(m) as any[]) { const c = count[vid] || (count[vid] = { ja: 0, nein: 0 }); if (x.v === "ja") c.ja++; else if (x.v === "nein") c.nein++; }
    }
    const ideen = (I.d.list || []).filter((x: any) => x.mid === wer).slice(0, 30);
    return { list, mine, count, ideen };
  }
  if (op === "adm_stimme") {
    const vid = String(body.id || ""); if (!/^v\d{1,5}$/.test(vid)) return { error: "bad_id" };
    const v = body.v === "ja" || body.v === "nein" ? body.v : "";
    const V = await lesDoc("claude/vorschlaege", { list: [] });
    if (!(V.d.list || []).some((x: any) => x && x.id === vid)) return { error: "not_found" };
    const S = await lesDoc("vorschlaege/stimmen", { v: {} });
    S.d.v = S.d.v || {}; S.d.v[vid] = S.d.v[vid] || {};
    if (v) S.d.v[vid][wer] = { v, n: role === "pof" ? "pof" : name, at: Date.now() }; else delete S.d.v[vid][wer];
    S.d.ts = Date.now();
    await schreibDoc("vorschlaege/stimmen", S.d);
    return { ok: true };
  }
  if (op === "adm_idee") {
    const text = cleanLang(body.text, 600); if (text.length < 4) return { error: "zu_kurz" };
    const I = await lesDoc("vorschlaege/ideen", { list: [] });
    const heute = (I.d.list || []).filter((x: any) => x.mid === wer && Date.now() - x.at < 864e5).length;
    if (heute >= 20) return { error: "zu_viele" };
    I.d.list = [{ id: "i" + Date.now().toString(36) + rid().slice(0, 4), mid: wer, name: role === "pof" ? "pof" : name, text, bereich: cleanTxt(body.bereich, 40), at: Date.now(), status: "neu" }, ...(I.d.list || [])].slice(0, 300);
    I.d.ts = Date.now();
    await schreibDoc("vorschlaege/ideen", I.d);
    return { ok: true };
  }
  return { error: "unknown_op" };
}

/* ---------- Soziales Board: Mitgliederliste + oeffentliche Profile (ohne Admin-Hinweis) ---------- */
const tag = (t: number | string | null) => (t ? new Date(t).toISOString().slice(0, 10) : null);
async function leuteOp(op: string, body: any, role: string, name: string, mid: string) {
  const wer = role === "pof" ? "pof" : mid;
  const P = await lesDoc("oeffentlich/profile", { p: {} });
  if (op === "profil_set") {
    if (!wer) return { error: "forbidden" };
    P.d.p = P.d.p || {};
    P.d.p[wer] = { name: role === "pof" ? "pof" : name, bio: cleanLang(body.bio, 300), motto: cleanTxt(body.motto, 80), sichtbar: body.sichtbar !== false, at: Date.now() };
    await schreibDoc("oeffentlich/profile", P.d);
    return { ok: true };
  }
  // leute: alle sichtbaren Mitglieder (Name, Beitritt, zuletzt aktiv, Profil, einfache Zahlen). Nie: wer Admin ist.
  const { data: ms } = await sb.from("members").select("id,name,created_at,last_seen,disabled").order("created_at");
  const { data: docs } = await sb.from("docs").select("data").eq("col", "tasks").eq("deleted", false);
  const zaehl: Record<string, { notizen: number; boards: Set<string> }> = {};
  for (const r of docs || []) {
    const d: any = r.data || {};
    for (const it of [...(d.items || []), ...(d.todos || [])]) if (it && it.by === "gast" && it.name) { const z = zaehl[it.name] || (zaehl[it.name] = { notizen: 0, boards: new Set() }); z.notizen++; z.boards.add(String(d.num ?? d.title ?? "")); }
  }
  const leute: any[] = [];
  const p0 = (P.d.p || {}).pof;
  if (!p0 || p0.sichtbar !== false) leute.push({ id: "pof", name: "pof", bio: p0?.bio || "", motto: p0?.motto || "", seit: null, zuletzt: null, notizen: null, boards: null, ich: wer === "pof" });
  for (const m of ms || []) {
    if (m.disabled) continue;
    const p = (P.d.p || {})[m.id];
    if (p && p.sichtbar === false && m.id !== wer) continue;
    const z = zaehl[m.name];
    leute.push({ id: m.id, name: m.name, bio: p?.bio || "", motto: p?.motto || "", seit: tag(m.created_at), zuletzt: tag(m.last_seen), notizen: z ? z.notizen : 0, boards: z ? z.boards.size : 0, ich: m.id === wer });
  }
  const meinP = (P.d.p || {})[wer] || null;
  return { leute, mein: meinP ? { bio: meinP.bio || "", motto: meinP.motto || "", sichtbar: meinP.sichtbar !== false } : { bio: "", motto: "", sichtbar: true } };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!KEY) return json({ error: "no_key", message: "Passwort ist noch nicht gesetzt." }, 503);
  const url = new URL(req.url);
  const op = url.searchParams.get("op") || "";
  const iph = (await sha(ipOf(req))).slice(0, 16);
  if (op === "invite_info" || op === "join" || op === "login" || op === "owner_login") {
    try { const b = await req.json().catch(() => ({})); return json(await publicOp(op, b, iph)); }
    catch (e) { return json({ error: "server", message: String((e as Error)?.message || e) }, 500); }
  }
  const k = req.headers.get("x-board-key") || "";
  const rohSchluessel = !!k && !/^[om]\.[0-9a-f]{64}$/.test(k);
  let gebremst = false;
  if (rohSchluessel) gebremst = await gesperrt("k:" + iph, 12, MIN15) || await gesperrt("k:*", 3000, STD);
  let role = !gebremst && eq(k, KEY) ? "pof" : "";
  let name = "pof", mid = "", ownerTok = "";
  if (!role && /^o\.[0-9a-f]{64}$/.test(k)) {
    const h = await sha(k.slice(2));
    const { data: os } = await sb.from("owner_sessions").select("last_seen").eq("token_sha256", h).maybeSingle();
    const age = os ? Date.now() - new Date(os.last_seen).getTime() : Infinity;
    if (age < OWNER_DAYS * 864e5) {
      role = "pof"; ownerTok = h;
      if (age > 6 * 3600e3) await sb.from("owner_sessions").update({ last_seen: new Date().toISOString() }).eq("token_sha256", h);
    }
  }
  if (!role && /^m\.[0-9a-f]{64}$/.test(k)) {
    const { data: s } = await sb.from("sessions").select("member_id,last_seen,members(name,disabled)").eq("token_sha256", await sha(k.slice(2))).maybeSingle();
    const m: any = s && (s as any).members;
    if (m && !m.disabled) {
      role = "gast"; name = m.name; mid = s!.member_id;
      if (Date.now() - new Date(s!.last_seen).getTime() > 5 * 60 * 1000) {
        const now = new Date().toISOString();
        await sb.from("sessions").update({ last_seen: now }).eq("token_sha256", await sha(k.slice(2)));
        await sb.from("members").update({ last_seen: now }).eq("id", mid);
      }
    }
  }
  if (!role && rohSchluessel && !gebremst && k.length >= 20) {
    const { data } = await sb.from("board_keys").select("role,name").eq("key_sha256", await sha(k)).maybeSingle();
    if (data) { role = data.role; name = data.name; }
  }
  if (!role) {
    if (rohSchluessel) { await fehlschlag("k:" + iph, MIN15); await fehlschlag("k:*", STD); }
    await new Promise((r) => setTimeout(r, 400));
    return gebremst ? json({ error: "zu_viele", message: "Zu viele Versuche. Bitte in 15 Minuten nochmal." }, 429) : json({ error: "auth", message: "Falsches Passwort." }, 401);
  }
  let admin = false;
  if (role === "gast" && mid) { const Z = await lesDoc("tasks/zugriff", {}); admin = !!(Z.d.admin && Z.d.admin[mid]); }
  try {
    if (op === "ping") return json({ ok: true, role, name, member: !!mid, session: !!(mid || ownerTok), admin });
    if (op === "logout") { if (mid) await sb.from("sessions").delete().eq("token_sha256", await sha(k.slice(2))); if (ownerTok) await sb.from("owner_sessions").delete().eq("token_sha256", ownerTok); return json({ ok: true }); }
    // v15: Gast loescht sein Konto selbst (Apple-Pflicht 5.1.1(v)): Passwort bestaetigen, dann Konto, Sitzungen, Profil und eigene Notizen weg.
    if (op === "konto_loeschen") {
      if (role !== "gast" || !mid) return json({ error: "forbidden", message: "Nur für eingeladene Mitglieder." }, 403);
      const b = req.method === "POST" ? await req.json().catch(() => ({})) : {};
      const { data: m } = await sb.from("members").select("pw_hash,pw_salt").eq("id", mid).maybeSingle();
      if (!m || await pbkdf2(String(b.password || ""), unb64(m.pw_salt)) !== m.pw_hash) { await fehlschlag("l:" + iph, MIN15); await new Promise((r) => setTimeout(r, 600)); return json({ ok: false, message: "Passwort falsch." }); }
      const { data: docs } = await sb.from("docs").select("path,data").eq("col", "tasks").eq("deleted", false);
      const meins = (it: any) => it && it.by === "gast" && it.name === name;
      for (const r of docs || []) {
        const d: any = r.data || {};
        if (![...(d.items || []), ...(d.todos || [])].some(meins)) continue;
        if (Array.isArray(d.items)) d.items = d.items.filter((it: any) => !meins(it));
        if (Array.isArray(d.todos)) d.todos = d.todos.filter((it: any) => !meins(it));
        await schreibDoc(r.path, d);
      }
      const P = await lesDoc("oeffentlich/profile", { p: {} });
      if (P.d.p && P.d.p[mid]) { delete P.d.p[mid]; await schreibDoc("oeffentlich/profile", P.d); }
      await sb.from("invites").update({ member_id: null }).eq("member_id", mid);
      await sb.from("members").delete().eq("id", mid);   // Sitzungen gehen per Fremdschluessel mit
      return json({ ok: true });
    }
    if (op === "upload") {
      if (role === "geraet") return json({ error: "forbidden" }, 403);
      const cl = Number(req.headers.get("content-length") || 0);
      if (role === "gast" && (!cl || cl > GAST_UPLOAD_MAX)) return json({ error: "too_large", message: "Bilder bis 8 MB." }, 413);
      const mime = (req.headers.get("content-type") || "").split(";")[0].trim();
      if (!ALLOWED.test(mime)) return json({ error: "unsupported_type", message: "Nur PNG, JPG, GIF oder WebP." }, 415);
      const id = hex(crypto.getRandomValues(new Uint8Array(16)));
      const { error } = await sb.storage.from("blobs").upload(id, req.body!, { contentType: mime, duplex: "half" } as any);
      if (error) throw error;
      return json({ id });
    }
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    if (role === "geraet" && !op.startsWith("snap_")) return json({ error: "forbidden" }, 403);
    if (op.startsWith("snap_")) return json(await snap(op, body, role));
    if (role === "geraet") return json({ error: "forbidden" }, 403);
    if (op.startsWith("rhino_")) return json(await rhino(op, body, role, name, mid, admin));
    if (op === "leute" || op === "profil_set") {
      if (role !== "pof" && role !== "gast") return json({ error: "forbidden" }, 403);
      return json(await leuteOp(op, body, role, name, mid));
    }
    if (op.startsWith("adm_")) {
      if (!(role === "pof" || admin)) return json({ error: "forbidden", message: "Nur fuer Admins." }, 403);
      return json(await admOp(op, body, role, name, mid));
    }
    if (op === "invite_create" || op === "members_list" || op === "invite_revoke" || op === "member_remove" || op === "owner_sessions_end") {
      if (role !== "pof") return json({ error: "forbidden" }, 403);
      if (op === "owner_sessions_end") body.keep = ownerTok;
      return json(await ownerOp(op, body));
    }
    if (op === "share") {
      if (role !== "pof") return json({ error: "forbidden" }, 403);
      const path = String(body.path || ""); if (!/^tasks\/[^/]+$/.test(path)) return json({ error: "bad_path" }, 400);
      const shared = (Array.isArray(body.shared) ? body.shared : []).map(String).filter((x: string) => /^m_[0-9a-f]{16}$/.test(x)).slice(0, 100);
      const { data: row } = await sb.from("docs").select("data").eq("path", path).eq("deleted", false).maybeSingle();
      if (!row) return json({ error: "not_found" }, 404);
      const { data: up, error } = await sb.from("docs").update({ data: { ...row.data, shared } }).eq("path", path).select("version,updated_at,data").single();
      if (error) throw error; return json({ ok: true, version: up.version, updated_at: up.updated_at, data: up.data });
    }
    if (op === "sign") {
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter((x: string) => ID.test(x)).slice(0, 200);
      if (!ids.length) return json({ urls: {} });
      const { data, error } = await sb.storage.from("blobs").createSignedUrls(ids, 60 * 60 * 12);
      if (error) throw error;
      const urls: Record<string, string> = {};
      for (const d of data || []) if (d.signedUrl && d.path) urls[d.path] = d.signedUrl;
      return json({ urls });
    }
    if (op === "list") {
      let q = sb.from("docs").select("path,col,doc_id,data,version,deleted,updated_at").order("updated_at", { ascending: true });
      if (body.since) q = q.gt("updated_at", body.since); else q = q.eq("deleted", false);
      const { data, error } = await q;
      if (error) throw error;
      if (role === "gast") {
        const out: any[] = [];
        for (const r of data || []) {
          const mein = r.doc_id === "zugriff" && !!mid;                        // jedes Mitglied bekommt seinen eigenen, gefilterten Zugriffs-Eintrag
          if (r.col === "tasks" && !r.deleted && (mein || sharedWith(r.data, mid, admin))) out.push({ ...r, data: gastSicht(r, mid, admin) });
          else if (body.since && r.col === "tasks") out.push({ path: r.path, col: r.col, doc_id: r.doc_id, data: {}, version: r.version, deleted: true, updated_at: r.updated_at });
        }
        return json({ docs: out, now: new Date().toISOString() });
      }
      return json({ docs: data, now: new Date().toISOString() });
    }
    if (op === "set" || op === "delete") {
      const path = String(body.path || "");
      const parts = path.split("/");
      if (parts.length !== 2 || !parts[0] || !parts[1]) return json({ error: "bad_path" }, 400);
      if (role === "gast" && parts[1] === "zugriff") return json({ error: "forbidden", message: "Nur pof." }, 403);
      const isTask = parts[0] === "tasks" || parts[0] === "gtasks";
      const { data: oldRow } = await sb.from("docs").select("data,deleted").eq("path", path).maybeSingle();
      const old = oldRow && !oldRow.deleted ? oldRow.data : null;
      if (role === "gast" && (parts[0] !== "tasks" || op === "delete" || !old || !sharedWith(old, mid, admin))) {
        if (!(op === "delete" && parts[0] === "tasks" && old && old.by === "gast" && old.name === name)) return json({ error: "forbidden", message: "Nur freigegebene Aufgaben." }, 403);
      }
      if (op === "delete") {
        if (role === "gast" && !(old && old.by === "gast" && old.name === name)) return json({ error: "forbidden", message: "Nur eigene Aufgaben loeschen." }, 403);
        const { error } = await sb.from("docs").update({ deleted: true, data: {} }).eq("path", path);
        if (error) throw error;
        return json({ ok: true });
      }
      let data = body.data ?? {};
      if (isTask && data && typeof data === "object") {
        const now = Date.now();
        data = { ...data };
        data.items = stamp(old?.items || [], Array.isArray(data.items) ? data.items : [], role, name, now);
        data.todos = stamp(old?.todos || [], Array.isArray(data.todos) ? data.todos : [], role, name, now);
        if (!old) { data.by = role; if (role === "gast") data.name = name; }
        else { if (old.by) data.by = old.by; else delete data.by; if (old.name) data.name = old.name; else delete data.name; }
        if (old && Array.isArray(old.shared)) data.shared = old.shared; else delete data.shared;
        if (role === "gast") data = { ...old, items: data.items, todos: data.todos };
      }
      try {
        const sz = JSON.stringify(data).length;
        if (sz > MAX_DOC_BYTES) return json({ error: "too_large", message: "Diese Aufgabe ist zu voll geworden." }, 413);
        if (Array.isArray((data as any).items) && (data as any).items.length > MAX_ITEMS) return json({ error: "too_many", message: "Zu viele Elemente auf der Leinwand." }, 413);
      } catch (_) { return json({ error: "bad_data" }, 400); }
      const { data: row, error } = await sb.from("docs").upsert({ path, col: parts[0], doc_id: parts[1], data, deleted: false }, { onConflict: "path" }).select("version,updated_at,data").single();
      if (error) throw error;
      return json({ version: row.version, updated_at: row.updated_at, data: role === "gast" ? { ...row.data, shared: undefined } : row.data });
    }
    return json({ error: "unknown_op" }, 400);
  } catch (e) {
    return json({ error: "server", message: String((e as Error)?.message || e) }, 500);
  }
});
