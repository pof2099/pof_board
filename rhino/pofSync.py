# -*- coding: utf-8 -*-
"""
pofSync – gemeinsame Rhino-Dateien über das pof Board (Rhino 9, Mac und Windows)

Befehl in Rhino:  pofSync   (einmal als Alias anlegen, siehe Anleitung)
  Holen      – Datei aus dem Board wählen, sperren, neueste Version laden und öffnen
  Teilen     – die gerade offene Datei neu ins Board stellen (Projekt angeben)
  Hochladen  – jetzt eine Version hochladen (passiert sonst bei jedem Speichern)
  Abgeben    – speichern, letzte Version hochladen und Datei freigeben
  Status     – wer arbeitet gerade woran
  Einstellungen – Passwort und Name ändern

Während eine Datei gesperrt ist, lädt jedes Speichern (Cmd/Strg+S) automatisch
eine neue Version hoch, und alle 4 Minuten meldet sich Rhino beim Server,
damit die Sperre bestehen bleibt. Beim Schließen der Datei wird sie freigegeben.
"""
import os, json, gzip, threading, datetime
import Rhino, System
import scriptcontext as sc
import rhinoscriptsyntax as rs

API = "https://bvsjsqdebwnfdqietxbd.supabase.co/functions/v1/board"
CFG_DIR = os.path.join(os.path.expanduser("~"), ".pofsync")
CFG = os.path.join(CFG_DIR, "config.json")
WORK = os.path.join(os.path.expanduser("~"), "pofSync")
STICKY = "pofSync_state_v1"

# ---------------- Einstellungen ----------------
def load_cfg():
    try:
        with open(CFG, "r") as f: return json.load(f)
    except Exception: return {}

def save_cfg(c):
    if not os.path.isdir(CFG_DIR): os.makedirs(CFG_DIR)
    with open(CFG, "w") as f: json.dump(c, f)
    try: os.chmod(CFG, 0o600)
    except Exception: pass

def ensure_cfg(force=False):
    c = load_cfg()
    if force or not c.get("key"):
        k = rs.StringBox("Passwort für das pof Board (dein App-Passwort bzw. das Gast-Passwort):", c.get("key", ""), "pofSync")
        if not k: return None
        n = rs.StringBox("Dein Name (wird bei jeder Version angezeigt):", c.get("name", ""), "pofSync") or ""
        c = {"key": k.strip(), "name": n.strip()}
        save_cfg(c)
        try:
            me = call("ping", {}, c)
            print("pofSync: angemeldet als %s" % (me.get("name") if me.get("role") != "pof" else "pof"))
        except Exception as e:
            print("pofSync: Anmeldung fehlgeschlagen: %s" % e); return None
    return c

# ---------------- HTTP (.NET, zuverlässig mit TLS auf dem Mac) ----------------
_http = None
def http():
    global _http
    if _http is None:
        _http = System.Net.Http.HttpClient()
        _http.Timeout = System.TimeSpan.FromMinutes(10)
    return _http

def call(op, body, cfg=None):
    cfg = cfg or load_cfg()
    req = System.Net.Http.HttpRequestMessage(System.Net.Http.HttpMethod.Post, API + "?op=" + op)
    req.Headers.Add("x-board-key", cfg.get("key", ""))
    if cfg.get("name"): req.Headers.Add("x-name", System.Uri.EscapeDataString(cfg["name"]))
    req.Content = System.Net.Http.StringContent(json.dumps(body or {}), System.Text.Encoding.UTF8, "application/json")
    res = http().SendAsync(req).Result
    txt = res.Content.ReadAsStringAsync().Result
    if res.StatusCode == System.Net.HttpStatusCode.Unauthorized: raise Exception("Passwort falsch – pofSync > Einstellungen")
    try: data = json.loads(txt)
    except Exception: raise Exception("Server: %s" % txt[:200])
    if not res.IsSuccessStatusCode: raise Exception(data.get("message") or data.get("error") or str(res.StatusCode))
    return data

def get_bytes(url):
    return bytes(http().GetByteArrayAsync(url).Result)

def fetch_version(v):
    data = b"".join(get_bytes(u) for u in (v.get("urls") or [v["url"]]))
    return gzip.decompress(data) if v.get("gz") else data

def put_bytes(url, data, ctype):
    arr = System.Array[System.Byte](bytearray(data))
    content = System.Net.Http.ByteArrayContent(arr)
    content.Headers.ContentType = System.Net.Http.Headers.MediaTypeHeaderValue(ctype)
    res = http().PutAsync(url, content).Result
    if not res.IsSuccessStatusCode: raise Exception("Hochladen fehlgeschlagen (%s)" % int(res.StatusCode))

# ---------------- Zustand (welche offene Datei gehört zu welcher Board-Datei) ----------------
def state():
    s = sc.sticky.get(STICKY)
    if s is None:
        s = {"tracked": {}, "events": False, "timer": None, "busy": set(), "skip": None}
        sc.sticky[STICKY] = s
    return s

def norm(p): return os.path.normcase(os.path.abspath(p)) if p else ""

def safe(s): return "".join(ch if ch.isalnum() or ch in " ._-()" else "_" for ch in s).strip() or "Datei"

# ---------------- Hochladen ----------------
def upload(path, file_id, comment="", release=False, quiet=False):
    st = state()
    if file_id in st["busy"]: return None
    st["busy"].add(file_id)
    try:
        with open(path, "rb") as f: raw = f.read()
        gz = gzip.compress(raw, 6)
        CH = 45 * 1024 * 1024
        parts = max(1, -(-len(gz) // CH))
        u = call("rhino_upload_url", {"file_id": file_id, "gz": True, "parts": parts})
        if not u.get("ok"):
            lk = u.get("lock") or {}
            raise Exception("Datei ist nicht (mehr) für dich gesperrt" + (" – gerade bei %s" % lk.get("name") if lk else ""))
        urls = u.get("urls") or [u["url"]]
        for i, url in enumerate(urls):
            put_bytes(url, gz[i * CH:(i + 1) * CH], "application/gzip")
        c = call("rhino_commit", {"file_id": file_id, "version_id": u["version_id"], "path": u["path"], "parts": parts, "size_raw": len(raw), "comment": comment, "release": release})
        if c.get("ok"):
            if not quiet: print("pofSync: Version %s hochgeladen (%.1f MB)" % (c.get("n"), len(raw) / 1048576.0))
            return c.get("n")
        raise Exception(c.get("error") or "Version nicht gespeichert")
    finally:
        st["busy"].discard(file_id)

# ---------------- Ereignisse: Speichern lädt hoch, Schließen gibt frei ----------------
def on_end_save(sender, e):
    try:
        p = norm(e.FileName)
        st = state(); info = st["tracked"].get(p)
        if not info or not e.Success or e.ExportSelected: return
        if st.get("skip") == p: st["skip"] = None; return
        def work():
            try: upload(e.FileName, info["file_id"], "automatisch beim Speichern")
            except Exception as ex: print("pofSync: Hochladen fehlgeschlagen: %s" % ex)
        threading.Thread(target=work).start()
    except Exception as ex: print("pofSync: %s" % ex)

def on_close(sender, e):
    try:
        p = norm(e.Document.Path) if e.Document else ""
        info = state()["tracked"].pop(p, None)
        if info:
            threading.Thread(target=lambda: call("rhino_unlock", {"file_id": info["file_id"]})).start()
            print("pofSync: %s freigegeben" % info["name"])
    except Exception as ex: print("pofSync: %s" % ex)

def heartbeat(sender, e):
    for p, info in list(state()["tracked"].items()):
        try:
            r = call("rhino_heartbeat", {"file_id": info["file_id"]})
            if not r.get("ok"):
                lk = r.get("lock") or {}
                print("pofSync: Achtung – %s ist nicht mehr für dich gesperrt%s. Speichern lädt nichts mehr hoch." % (info["name"], (" (jetzt bei %s)" % lk.get("name")) if lk else ""))
        except Exception as ex: print("pofSync: Verbindung: %s" % ex)

def ensure_events():
    st = state()
    if not st["events"]:
        Rhino.RhinoDoc.EndSaveDocument += on_end_save
        Rhino.RhinoDoc.CloseDocument += on_close
        st["events"] = True
    if st["timer"] is None:
        t = System.Timers.Timer(4 * 60 * 1000)
        t.Elapsed += heartbeat
        t.AutoReset = True
        t.Start()
        st["timer"] = t

# ---------------- Befehle ----------------
def when(iso):
    try:
        d = datetime.datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone()
        return d.strftime("%d.%m. %H:%M")
    except Exception: return iso or ""

def label(f):
    v = (f.get("versions") or [None])[0]
    lk = f.get("lock")
    s = "%s / %s" % (f["project"], f["name"])
    if v: s += "   V%s · %s · %s" % (v["n"], v["by_name"], when(v["created_at"]))
    if lk: s += "   [gesperrt: %s]" % lk.get("name")
    return s

def cmd_holen(cfg):
    files = call("rhino_list").get("files", [])
    if not files: print("pofSync: Noch keine Dateien im Board. Öffne eine Datei und nutze 'Teilen'."); return
    labels = [label(f) for f in files]
    pick = rs.ListBox(labels, "Welche Datei willst du bearbeiten?", "pofSync – Holen")
    if not pick: return
    f = files[labels.index(pick)]
    r = call("rhino_lock", {"file_id": f["id"]})
    if not r.get("ok"):
        lk = r.get("lock") or {}
        if rs.MessageBox("%s bearbeitet die Datei gerade (seit %s).\nNur ansehen (ohne Sperre)?" % (lk.get("name"), when(lk.get("at"))), 4 | 32, "pofSync") != 6: return
        d = call("rhino_download", {"file_id": f["id"]})
        if not d.get("ok"): print("pofSync: keine Version vorhanden"); return
        folder = os.path.join(WORK, safe(f["project"]), "nur_ansehen")
        if not os.path.isdir(folder): os.makedirs(folder)
        p = os.path.join(folder, "%s V%s.3dm" % (safe(f["name"]), d["n"]))
        data = fetch_version(d)
        with open(p, "wb") as fh: fh.write(data)
        Rhino.RhinoDoc.Open(p)
        print("pofSync: nur zum Ansehen geöffnet – Änderungen werden NICHT hochgeladen.")
        return
    folder = os.path.join(WORK, safe(f["project"]))
    if not os.path.isdir(folder): os.makedirs(folder)
    p = os.path.join(folder, safe(f["name"]) + ".3dm")
    v = r.get("version")
    if v:
        data = fetch_version(v)
        with open(p, "wb") as fh: fh.write(data)
    state()["tracked"][norm(p)] = {"file_id": f["id"], "name": f["name"], "project": f["project"]}
    ensure_events()
    Rhino.RhinoDoc.Open(p)
    print("pofSync: %s gesperrt und geöffnet (V%s). Jedes Speichern lädt automatisch hoch. Fertig? pofSync > Abgeben." % (f["name"], v["n"] if v else "–"))

def cmd_teilen(cfg):
    doc = sc.doc
    if not doc.Path:
        print("pofSync: Bitte die Datei zuerst einmal speichern."); return
    proj = rs.StringBox("Projekt (z. B. OHLF):", "", "pofSync – Teilen")
    if not proj: return
    name = os.path.splitext(os.path.basename(doc.Path))[0]
    r = call("rhino_lock", {"project": proj, "name": name})
    if not r.get("ok"):
        print("pofSync: %s/%s bearbeitet gerade %s." % (proj, name, (r.get("lock") or {}).get("name"))); return
    Rhino.RhinoApp.RunScript("_-Save _Enter", False)
    n = upload(doc.Path, r["file_id"], "geteilt aus Rhino")
    state()["tracked"][norm(doc.Path)] = {"file_id": r["file_id"], "name": name, "project": proj}
    ensure_events()
    print("pofSync: %s ist jetzt im Board (V%s) und für dich gesperrt." % (name, n))

def tracked_current():
    p = norm(sc.doc.Path)
    return p, state()["tracked"].get(p)

def cmd_hochladen(cfg, release=False):
    p, info = tracked_current()
    if not info: print("pofSync: Diese Datei ist nicht über pofSync geholt. Nutze 'Holen' oder 'Teilen'."); return
    comment = rs.StringBox("Kurzer Kommentar (optional):", "", "pofSync") or ""
    state()["skip"] = p
    Rhino.RhinoApp.RunScript("_-Save _Enter", False)
    n = upload(sc.doc.Path, info["file_id"], comment or ("abgegeben" if release else "von Hand"), release=release)
    if release:
        state()["tracked"].pop(p, None)
        print("pofSync: %s abgegeben (V%s) und freigegeben." % (info["name"], n))

def cmd_status(cfg):
    files = call("rhino_list").get("files", [])
    for f in files: print("  " + label(f))
    if not files: print("pofSync: keine Dateien")

def main():
    cfg = ensure_cfg()
    if not cfg: return
    ensure_events()
    opts = ["Holen", "Teilen", "Hochladen", "Abgeben", "Status", "Einstellungen"]
    pick = rs.ListBox(opts, "Was möchtest du tun?", "pofSync")
    try:
        if pick == "Holen": cmd_holen(cfg)
        elif pick == "Teilen": cmd_teilen(cfg)
        elif pick == "Hochladen": cmd_hochladen(cfg)
        elif pick == "Abgeben": cmd_hochladen(cfg, release=True)
        elif pick == "Status": cmd_status(cfg)
        elif pick == "Einstellungen": ensure_cfg(force=True)
    except Exception as e:
        print("pofSync: Fehler – %s" % e)

if __name__ == "__main__":
    main()
