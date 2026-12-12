#!/usr/bin/env python3
"""pof Roboter-Bridge: prüft, ob der UR-Roboter erreichbar ist, und liest die Düsenposition (nur lesen).
Startet auf 127.0.0.1:8787 und beantwortet /status für die Roboter-Seite der pof App.
Sendet NICHTS an den Roboter. Start:  python3 robot_bridge.py [IP]"""
import json, socket, sys, time, subprocess, struct
from http.server import BaseHTTPRequestHandler, HTTPServer
IP = sys.argv[1] if len(sys.argv) > 1 else "192.168.1.201"
def tcp(ip, port, t=1.0):
    s = socket.socket(); s.settimeout(t)
    try:
        s.connect((ip, port)); return True
    except Exception:
        return False
    finally:
        s.close()
def pose(ip):
    """Liest ein Paket der Echtzeit-Schnittstelle (Port 30003). Es wird nichts gesendet, nur gelesen.
    TCP-Position (x, y, z in Metern) steht ab Byte 444 als 6 Double-Werte."""
    s = socket.socket(); s.settimeout(1.5)
    try:
        s.connect((ip, 30003)); buf = b""
        while len(buf) < 4: buf += s.recv(4096)
        n = struct.unpack("!i", buf[:4])[0]
        while len(buf) < n: buf += s.recv(4096)
        x, y, z, rx, ry, rz = struct.unpack("!6d", buf[444:492])
        mode = struct.unpack("!d", buf[756:764])[0] if n >= 764 else -1
        st = {7: "läuft", 5: "bereit", 3: "aus", 4: "Bremsen", 6: "Bremse lösen"}.get(int(mode), "")
        return {"ok": True, "x": x * 1000, "y": y * 1000, "z": z * 1000, "state": st}
    except Exception as e:
        return {"ok": False, "error": str(e)}
    finally:
        s.close()
def ping(ip):
    try:
        return subprocess.run(["ping", "-c", "1", "-W", "1000", ip], capture_output=True, timeout=3).returncode == 0
    except Exception:
        return False
class H(BaseHTTPRequestHandler):
    def _send(self, code, body):
        b = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers(); self.wfile.write(b)
    def do_OPTIONS(self): self._send(204, {})
    def do_GET(self):
        ip = IP
        if "?ip=" in self.path:
            cand = self.path.split("?ip=")[1].split("&")[0]
            if all(c.isdigit() or c == "." for c in cand) and cand.count(".") == 3: ip = cand
        if self.path.startswith("/status"):
            self._send(200, {"ip": ip, "ping": ping(ip), "urscript30002": tcp(ip, 30002),
                             "dashboard29999": tcp(ip, 29999), "ts": int(time.time() * 1000)})
        elif self.path.startswith("/pose"):
            self._send(200, pose(ip))
        else:
            self._send(404, {"error": "nicht gefunden"})
    def log_message(self, *a): pass
if __name__ == "__main__":
    print(f"pof Roboter-Bridge läuft auf http://127.0.0.1:8787 (Roboter {IP}). Beenden mit Ctrl+C.")
    HTTPServer(("127.0.0.1", 8787), H).serve_forever()
