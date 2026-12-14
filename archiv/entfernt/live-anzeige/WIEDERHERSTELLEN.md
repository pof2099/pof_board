# „Claude arbeitet“-Anzeige (entfernt am 14.12.2026 auf Wunsch von pof)

Das waren: die Pille oben (#cPill), die Startseiten-Kachel (#hLive) und der Aufruf pofNative.status(...) in renderPill(), der das Mac-App-Pop-up fuettert.
Alles liegt noch im Code, nur ausgeblendet. Zurueckholen: in index.html die Regel `#cPill,#hLive{display:none!important}` (Marker: LIVE-AUS) loeschen und in renderPill() den pofNative.status-Aufruf wieder einsetzen (siehe zeilen.txt).
