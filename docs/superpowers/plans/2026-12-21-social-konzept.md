# Konzept für Posts und Reels – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Das Konzept für @studio_pof_ (Haltung, Reihen, Reel-Regeln, Audit-Liste) liegt als Seite in der App, und der Kalender-Dialog zeigt die Konzept-Felder eines Posts.

**Architecture:** Reine Frontend-Änderung an der statischen Web-App. Neue Seite `posten/konzept.html` liest `posten/audit.json` (statischer Schnappschuss, nur Vorschlag). Der Dialog in `posten/index.html` rendert vier optionale Felder, wenn ein Post sie hat. Kein Schreibzugriff auf Supabase.

**Tech Stack:** Statisches HTML/JS (ohne Build), `pof.css` / `theme.js` / `versions.js`, Tests mit Node 22 + vorinstalliertem Playwright (`require('playwright')`) gegen `python3 -m http.server`.

**Spec:** `docs/superpowers/specs/2026-12-21-social-konzept-design.md`

## Global Constraints

- Keine Schreibzugriffe auf `posten/warteschlange` oder `insta/plan`; Supabase nur lesend (`select`).
- Design „Kontaktbogen“ aus `DESIGN.md`: nur Tokens aus `pof.css`, Randschrift `.rn` für Labels, Fettstift `--mark` nur für „braucht dich“, Kleinschreibung der Post-Titel bleibt.
- Neue Seiten wie `posten/index.html`: RAHMEN-Skript, `viewport` mit `viewport-fit=cover`, `<meta name="robots" content="noindex">`, `../pof.css` mit `data-pof-css`, `../versions.js`, `../theme.js`.
- Texte aus der DB oder JSON immer mit der vorhandenen `esc()`-Funktion ausgeben, nie als HTML.
- Haltung, Reihen und Regeln stehen auf der Seite als **Vorschlag von Claude** (sichtbar markiert), bis pof sie bestätigt oder ersetzt.
- Version: `posten` auf `v:2`, Eintrag oben in `log`, Cache in `sw.js` von `pof-board-v175` auf `pof-board-v176`.
- Branch `claude/confident-goodall-yt0fo3`, kein Pull Request.

## Review Focus

1. Post ohne die neuen Felder (alle heutigen 91): Dialog sieht aus wie vorher, kein leerer Block. → Task 1
2. Feldwert mit HTML (`<img src=x onerror=…>`): erscheint als Text, nichts wird ausgeführt. → Task 1
3. Feldwert nur aus Leerzeichen oder leer: Feld wird nicht angezeigt. → Task 1
4. `audit.json` fehlt oder ist kaputt: Haltung, Reihen und Regeln erscheinen trotzdem, im Audit-Bereich steht eine Meldung statt Tabelle. → Task 3
5. Handy 390 px und Hellmodus: kein horizontales Scrollen der Seite, Tabelle scrollt im eigenen Container. → Task 3

---

### Task 1: Konzept-Felder im Kalender-Dialog

**Files:**
- Create: `tests/posten-konzept.test.cjs` (Harness und erster Test)
- Modify: `posten/index.html` (Funktion `zeige`, CSS im vorhandenen `<style>`)

**Interfaces:**
- Produces (Testharness): `withPage(fn: (page, errors: string[], base: string) => Promise<void>): Promise<void>` startet `python3 -m http.server <freier Port> --bind 127.0.0.1` im Repo-Root, öffnet Chromium (`playwright`), sammelt `pageerror` und `console.error` in `errors`, räumt Server und Browser danach auf. `node tests/posten-konzept.test.cjs [testname]` führt alle oder den genannten Test aus, Exit-Code 1 bei Fehler.
- Produces (App): optionale Felder `reihe`, `haken`, `kern`, `quelle` (String) an Posts in `posten/warteschlange`. `konzeptHtml(p): string` in `posten/index.html`, liefert `''`, wenn keines der Felder nach `trim()` Inhalt hat, sonst `<div class="kn">` mit je einem `<div data-f="reihe|haken|kern|quelle"><span class="rn">Label</span><p>Text</p></div>` in dieser Reihenfolge. Labels: „Reihe“, „Haken“, „Kernaussage“, „Quelle“. Der Block steht in `#bk` zwischen `.kopf` und `.ka`.

- [ ] **Step 1: Test `detailFelder` schreiben** (in `tests/posten-konzept.test.cjs`, plus Harness). Test lädt `${base}/posten/index.html`, ruft `window.__postenSet({posts:[…],stand:'t'},{},{})` mit drei Posts auf:
  - `a`: alle vier Felder gesetzt (`reihe:'Wie liest ein Architekt das?'`, `haken:'Warum ist dieses Fenster so klein?'`, `kern:'Maßstab macht Nähe.'`, `quelle:'Eigenes Foto'`)
  - `b`: keines der Felder
  - `c`: `haken:'<img src=x onerror=window.__x=1>'`, `kern:'   '`

  Assertions: Klick auf `.p[data-id="a"]` → `#bk .kn [data-f="haken"] p` hat genau den Text von `a.haken`, vier `[data-f]` in der Reihenfolge reihe, haken, kern, quelle. Für `b`: `#bk .kn` existiert nicht. Für `c`: `[data-f="haken"] p` enthält den Text `<img src=x onerror=window.__x=1>` wörtlich, `#bk img` existiert nicht, `window.__x` ist `undefined`, `[data-f="kern"]` existiert nicht. `errors` ist leer.
- [ ] **Step 2: Test laufen lassen.** `node tests/posten-konzept.test.cjs detailFelder` → FAIL (kein `.kn`).
- [ ] **Step 3: `konzeptHtml(p)` implementieren** in `posten/index.html` (neben `bildVon`) und in `zeige` hinter dem `.kopf`-Block einsetzen. Felder mit `esc()` ausgeben, `String(v||'').trim()` entscheidet über Anzeige. CSS ergänzen: `.kn{margin:14px 0 0;display:grid;gap:10px}.kn p{margin:2px 0 0;font-size:14px}`.
- [ ] **Step 4: Test laufen lassen.** `node tests/posten-konzept.test.cjs detailFelder` → PASS.
- [ ] **Step 5: Commit.** `git add tests/posten-konzept.test.cjs posten/index.html && git commit -m "Posten: Kalender-Dialog zeigt Reihe, Haken, Kernaussage und Quelle"` (mit den Attributionszeilen aus der Sitzung).

---

### Task 2: Audit-Daten `posten/audit.json`

**Files:**
- Create: `posten/audit.json`
- Modify: `tests/posten-konzept.test.cjs` (Test `auditSchema`, ohne Browser)

**Interfaces:**
- Produces: `posten/audit.json` = `{"stand":"2026-12-17","posts":[{"id":string,"datum":"YYYY-MM-DD","typ":"foto"|"reel","titel":string,"reihe":"lesen"|"massstaebe"|"werkstatt"|"keine","urteil":"behalten"|"spaeter"|"ueberarbeiten"|"streichen","grund":string}]}`, sortiert nach `datum`, dann `zeit`. Eine Zeile je Post der Warteschlange (Stand 17.12., 91 Posts; hat sich die Zahl seither geändert, gilt die aktuelle).

**Regeln für die Zuordnung** (in dieser Reihenfolge, auf `titel` in Kleinschreibung):
- `reihe`: enthält „architekt“ oder „liest“ → `lesen`. Sonst enthält „fotos, ein“, „raws“, „raw →“, „vom foto zum abzug“, „sieben schritte“ oder „ein gang“ → `werkstatt`. Sonst enthält „maßstab“, „panorama“, „tokio“, „shanghai“ oder „hongkong“ → `massstaebe`. Sonst `keine`.
- `urteil`: (1) Gleicher `titel` und `typ` wie ein früherer Post → `streichen`, `grund` „Dublette von <id des ersten>“. (2) `reihe` = `keine` → `ueberarbeiten`, `grund` „Keine Reihe, Haken fehlt“. (3) Übrige je Kalenderwoche (Montag bis Sonntag): erst der früheste Post jeder in der Woche vorkommenden Reihe, dann nach Datum auffüllen, insgesamt höchstens 3 → `behalten`, `grund` „Passt zur Reihe, Wochenziel“. Alle weiteren → `spaeter`, `grund` „Passt zur Reihe, über dem Wochenziel“.

- [ ] **Step 1: Test `auditSchema` schreiben.** Liest `posten/audit.json`. Assertions: `stand` passt auf `/^\d{4}-\d{2}-\d{2}$/`; `posts.length >= 1`; `id` eindeutig; alle Felder im erlaubten Wertebereich oben; `grund` nicht leer; je Kalenderwoche höchstens 3 Posts mit `urteil==='behalten'`; jedes `behalten` und `spaeter` hat `reihe!=='keine'`; jedes `grund` mit Präfix „Dublette von “ nennt eine `id`, die in der Liste früher steht und den gleichen `titel` und `typ` hat; Liste ist nach `datum` aufsteigend.
- [ ] **Step 2: Test laufen lassen.** `node tests/posten-konzept.test.cjs auditSchema` → FAIL (Datei fehlt).
- [ ] **Step 3: Posts lesen (nur `select`).** Supabase-Projekt `bvsjsqdebwnfdqietxbd`: `select p->>'id' as id, p->>'datum' as datum, p->>'zeit' as zeit, p->>'typ' as typ, p->>'titel' as titel from public.docs, jsonb_array_elements(data->'posts') p where path='posten/warteschlange' order by 2,3;`. Steht der Zugang nicht zur Verfügung, sag es pof und höre hier auf.
- [ ] **Step 4: `posten/audit.json` erzeugen** nach den Regeln oben, mit einem Wegwerf-Skript im Scratchpad (nicht ins Repo). Danach Stichprobe: die Zuordnung der Titel „so liest ein architekt dieses foto.“ (`lesen`), „tokio, drei maßstäbe.“ (`massstaebe`), „18 fotos, ein gang.“ (`werkstatt`), „gold“ (`keine`, `ueberarbeiten`) und die zweite „was ist das?“ (`streichen`) von Hand prüfen.
- [ ] **Step 5: Test laufen lassen.** `node tests/posten-konzept.test.cjs auditSchema` → PASS.
- [ ] **Step 6: Commit.** `git add tests/posten-konzept.test.cjs posten/audit.json && git commit -m "Posten: Audit-Vorschlag für die Warteschlange (nur Liste)"`.

---

### Task 3: Konzept-Seite `posten/konzept.html`

**Files:**
- Create: `posten/konzept.html`
- Modify: `posten/index.html` (Link), `tests/posten-konzept.test.cjs` (Test `konzeptSeite`)

**Interfaces:**
- Consumes: `posten/audit.json` (Task 2), `esc()`-Muster aus `posten/index.html`.
- Produces: Seite mit `#haltung`, `#reihen` (3 × `article.reihe`), `#regeln` (`ol`, 5 `li`), `#audit` (Zählzeile `#audit-summe`, Tabelle in `div.tw` mit `table`, eine `tr` je Post). Auf `posten/index.html` ein Link `<a class="rn" href="konzept.html">konzept</a>` direkt unter dem Absatz `p.s`.

**Inhalt (Wortlaut aus der Spec, Seitentitel `h1` „Konzept“ mit `data-ver="posten"`):**
- Kopfzeile Randschrift: „Entwurf 21.12.2026 · Vorschlag von Claude, pof korrigiert“.
- `#haltung`: „Ich zeige, wie man Räume liest: Maßstab, Licht, Material, Schichten, und wie aus vielen Blicken ein Bild wird.“
- `#reihen`, je Name und Beschreibung: 1 „Wie liest ein Architekt das?“ – Ein Foto, ein Blick, drei Beobachtungen (Raum, Licht, Material). 2 „Ein Ort, drei Maßstäbe“ – Tokio, Shanghai, Hongkong: dieselbe Stadt als Detail, Straße, Panorama. 3 „N Fotos, ein Bild“ – Werkstatt: wie aus Serien ein Bild wird, nur wenn es etwas zeigt, das man vorher nicht sah.
- `#regeln`: Haken in den ersten 2 Sekunden (Frage oder Behauptung, kein Ortsname, keine Zahl-Schablone) · Ein Gedanke pro Reel, eine Erkenntnis zum Weitersagen · Schluss, der zum zweiten Ansehen einlädt · Fakten geprüft, Quelle am Post · Bleibt: Kleinschreibung, Punkt am Ende, wenig Text auf dem Bild.
- `#audit`: Zählzeile „N behalten · N später · N überarbeiten · N streichen · Stand 17.12.“; Spalten Datum (TT.MM.), Typ (R/F), Titel, Reihe, Urteil, Grund. Anzeigenamen: Reihen wie oben, `keine` → „–“; Urteile „behalten“, „später“, „überarbeiten“, „streichen“. Unter der Tabelle: „Nur ein Vorschlag. Nichts davon ist angewendet.“

- [ ] **Step 1: Test `konzeptSeite` schreiben.** Mit `withPage` gegen `${base}/posten/konzept.html` bei 390×800 und Hellmodus (`document.documentElement.dataset.theme='light'`). Assertions: `#haltung` enthält den Haltungs-Satz; `article.reihe` zählt 3; `#regeln li` zählt 5; `#audit tbody tr` zählt so viele wie `posts.length` aus `audit.json`; `#audit-summe` enthält die vier Zahlen, die sich aus `audit.json` ergeben; `document.documentElement.scrollWidth <= window.innerWidth`; `errors` leer. Zweiter Lauf mit `page.route('**/audit.json', r => r.abort())`: `#haltung`, `#reihen`, `#regeln` sind da, `#audit table` fehlt, `#audit [role="status"]` hat Text. Dritter Schritt: `${base}/posten/index.html` enthält `a[href="konzept.html"]`.
- [ ] **Step 2: Test laufen lassen.** `node tests/posten-konzept.test.cjs konzeptSeite` → FAIL.
- [ ] **Step 3: `posten/konzept.html` bauen** nach Constraints und Inhalt oben; Stil wie `posten/index.html` (Bildfelder mit Haarlinie `--line`, `--r-frame`, Randschrift `.rn` für Labels und Zählzeile, keine Schatten). Tabelle in `div.tw{overflow-x:auto}`. Audit per `fetch('audit.json')`, Fehler (Netz oder JSON) → `<p role="status" class="rn">Audit-Liste nicht geladen.</p>` in `#audit`.
- [ ] **Step 4: Link in `posten/index.html` einfügen.**
- [ ] **Step 5: Test laufen lassen.** `node tests/posten-konzept.test.cjs konzeptSeite` → PASS.
- [ ] **Step 6: Sichtprüfung.** Screenshot von `konzept.html` (390×800 dunkel, 390×800 hell, 1280×900) mit Playwright (`deviceScaleFactor: 1`), ansehen: Tabelle sauber, nichts abgeschnitten, Markierung „Vorschlag“ sichtbar.
- [ ] **Step 7: Commit.** `git add posten/konzept.html posten/index.html tests/posten-konzept.test.cjs && git commit -m "Posten: Konzept-Seite mit Haltung, Reihen, Reel-Regeln und Audit-Liste"`.

---

### Task 4: Version, Cache, Gesamtlauf, Push

**Files:**
- Modify: `versions.js` (Bereich `posten`), `sw.js` (Cache-Name), `tests/posten-konzept.test.cjs` (Test `versionen`)

**Interfaces:**
- Consumes: Tasks 1–3.

- [ ] **Step 1: Test `versionen` schreiben.** Wertet `versions.js` in `vm` mit `window={}` aus; erwartet `POF_VERS.posten.v === 2` und `POF_VERS.posten.log[0][0] === 'v2'` (Datum `12-21`); liest `sw.js` und erwartet `pof-board-v176`.
- [ ] **Step 2: Test laufen lassen.** `node tests/posten-konzept.test.cjs versionen` → FAIL.
- [ ] **Step 3: `versions.js` ändern:** bei `posten` `v:2` und vorn in `log` einfügen `['v2','12-21','Konzept-Seite mit Haltung, Reihen, Reel-Regeln und Audit-Liste; der Kalender-Dialog zeigt Reihe, Haken, Kernaussage und Quelle, wenn ein Post sie hat']`. **`sw.js`:** `pof-board-v175` → `pof-board-v176`.
- [ ] **Step 4: Alle Tests.** `node tests/posten-konzept.test.cjs` → alle PASS; zusätzlich `node --check versions.js sw.js`.
- [ ] **Step 5: Commit und Push.** `git add versions.js sw.js tests/posten-konzept.test.cjs && git commit -m "Posten v2, Cache v176"`, dann `git push -u origin claude/confident-goodall-yt0fo3` (bei Netzfehler bis zu 4 Versuche mit Wartezeit).

---

## Self-Review

- Spec-Abdeckung: Haltung, Reihen, Regeln, Audit (Task 2, 3), Felder im Kalender (Task 1), Link und Konzept-Seite (Task 3), Version, Verlauf-Eintrag, Cache (Task 4). Nicht angewendet: Schreiben in die Warteschlange, Streichungen, neue Posts (bewusst, steht in der Spec unter „Später“).
- Namen konsistent: Felder `reihe`, `haken`, `kern`, `quelle`; Audit-Werte `lesen|massstaebe|werkstatt|keine` und `behalten|spaeter|ueberarbeiten|streichen` in Task 2 und 3 gleich.
- Offen für pof: eigener Blick in eigenen Worten ersetzt die Haltung (nur der Text in `#haltung`).
