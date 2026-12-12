#!/usr/bin/python3
# -*- coding: utf-8 -*-
"""
pof Desktop-live: zeigt deinen Mac-Bildschirm live auf dem Handy (pof Board > Bildschirm).
- Fängt nur ein Bild, solange jemand in der App zuschaut (spart Rechenleistung).
- Schickt ein Bild nur, wenn sich der Bildschirm wirklich geändert hat.
- Pause-Schalter in der App stoppt alles sofort.
Nutzt denselben Zugang wie pofSync (~/Desktop/Claude/Rhino_Sync/.claude_key).
Beim ersten Start fragt macOS einmal nach "Bildschirmaufnahme" für das Terminal: erlauben, dann neu starten.
"""
import os, sys, time, json, base64, hashlib, subprocess, tempfile
API = "https://bvsjsqdebwnfdqietxbd.supabase.co/functions/v1/board"
KEYF = os.path.expanduser("~/Desktop/Claude/Rhino_Sync/.claude_key")
KEY = open(KEYF).read().strip()
TMP = tempfile.mkdtemp(prefix="pofdesk_")
RAW, OUT, BODY = TMP + "/raw.jpg", TMP + "/out.jpg", TMP + "/body.json"

def call(op, body):
    with open(BODY, "w") as f: json.dump(body, f)
    r = subprocess.run(["/usr/bin/curl", "-s", "-m", "25", "-X", "POST", API + "?op=" + op,
                        "-H", "x-board-key: " + KEY, "-H", "content-type: application/json",
                        "--data-binary", "@" + BODY], capture_output=True, text=True)
    try: return json.loads(r.stdout or "{}")
    except Exception: return {}

def grab():
    if os.path.exists(RAW): os.remove(RAW)
    subprocess.run(["/usr/sbin/screencapture", "-x", "-t", "jpg", RAW], capture_output=True)
    if not os.path.exists(RAW) or os.path.getsize(RAW) < 2000: return None
    subprocess.run(["/usr/bin/sips", "-Z", "1400", "-s", "format", "jpeg", "-s", "formatOptions", "50", RAW, "--out", OUT], capture_output=True)
    return open(OUT, "rb").read() if os.path.exists(OUT) else None

def main():
    print("pof Desktop-live läuft. Beenden mit Ctrl+C.")
    lastnow = None; watch = 0; pause = False; lasthash = None; lastbeat = 0; warned = False
    while True:
        try:
            j = call("list", {} if lastnow is None else {"since": lastnow})
            lastnow = j.get("now") or lastnow
            for d in j.get("docs", []):
                if d.get("path") == "desktop/watch": watch = (d.get("data") or {}).get("ts") or watch
                if d.get("path") == "desktop/ctl": pause = bool((d.get("data") or {}).get("pause"))
            now = time.time() * 1000
            if now - lastbeat > 45000:
                call("set", {"path": "desktop/hb", "data": {"ts": int(now), "pause": pause}}); lastbeat = now
            watching = (now - watch) < 15000 and not pause
            if watching:
                data = grab()
                if data is None:
                    if not warned:
                        print("Kein Bild: bitte in Systemeinstellungen > Datenschutz > Bildschirmaufnahme das Terminal erlauben, dann neu starten.")
                        call("set", {"path": "desktop/live", "data": {"status": "keine Berechtigung", "ts": int(now)}}); warned = True
                else:
                    h = hashlib.md5(data).hexdigest()[:16]
                    if h != lasthash:
                        call("set", {"path": "desktop/live", "data": {"img": "data:image/jpeg;base64," + base64.b64encode(data).decode(), "ts": int(now), "status": "online"}})
                        lasthash = h
                    else:
                        call("set", {"path": "desktop/hb", "data": {"ts": int(now), "pause": pause}}); lastbeat = now
            time.sleep(1.2 if watching else 3.5)
        except KeyboardInterrupt:
            break
        except Exception as ex:
            print("Fehler:", str(ex)[:120]); time.sleep(5)

main()
