# Not-Aus (entfernt am 14.12.2026 auf Wunsch von pof)

Was es war: Ein Codewort (nur als PBKDF2-Hash gespeichert) loeschte auf einen Schlag App-Daten, Dateien und Sicherungen; Website und Shop gingen offline.

Zurueckholen:
1. `db-funktion.sql` im Supabase-SQL-Editor ausfuehren.
2. `notaus-function-index.ts` wieder als `supabase/functions/notaus/index.ts` deployen (verify_jwt=false).
3. `notaus-check.js` ins Hauptverzeichnis, in `index.html`, `web/index.html`, `store/index.html` per <script> einbinden.
4. `profil-abschnitt.html` (HTML) und `profil-skript.html` (Skript) wieder in `profil/index.html` einsetzen.
5. `index-chat-hook.txt` zeigt die Zeile in `send()` der Chat-Seite (stilles Pruefen jeder Chat-Nachricht).
