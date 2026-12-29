# DESIGN.md — pof Board, Website, Shop und Unterseiten

Stand 16.12.2026, Welt „Kontaktbogen“. Gilt für `index.html`, `web/`, `store/` und jede Unterseite (`todo/`, `maker/` …).
Gemeinsame Datei: `pof.css` (Schrift, Tokens, Grundbausteine, Druck- und Fokuszustände). `theme.js` lädt sie auf jeder Unterseite.

## 1 Was das ist, für wen

pof Board ist die Arbeitsfläche von pof (Architekturstudent, Fotograf, Maker). Claude arbeitet darin mit.
Vier Flächen, vier Modi:

| Fläche | Modus | Was zählt |
|---|---|---|
| Board (`index.html`) und Unterseiten | Operate | Präzision, Ruhe, Wiedererkennen. Nichts lenkt ab. |
| Website (`web/`) | Experience | Das Bild führt. Die Oberfläche tritt zurück. |
| Shop (`store/`) | Persuade, aber leise | Das Objekt überzeugt, nicht die Verpackung. |
| Maker-Studios (`maker/*.html`) | Operate | Werkzeug: Bedienfeld links, Bühne rechts. |

## 2 Welt: Kontaktbogen (seit 16.12.2026)

Ein Kontaktbogen aus der Dunkelkammer. Filmschwarz, darauf Bildfelder in Reihe, am Rand die Bildnummern.
Was pof braucht, ist vergrößert und mit Fettstift eingekreist, so wie man auf dem Bogen das eine gute Bild markiert.
Hell heißt **Abzug**: dasselbe auf Papier, der Fettstift wird rot. Keine zweite Marke, nur die andere Tageszeit.

Drei Dinge machen die Welt aus, alles andere bleibt Standard:
1. **Bildfelder**: Flächen fast eckig (3 px), eine Haarlinie, keine Schatten.
2. **Randschrift** (`--rand`, Martian Mono): Nummern, Zeiten, Zähler, Bildunterschriften. Nie Fließtext.
3. **Fettstift** (`--mark`): genau eine Signalfarbe für „braucht dich“. Gelb auf Film, Rot auf Papier.

Die Website bleibt ein Ball aus Bildern, pur; sie bekommt nur Filmschwarz und Randschrift im Archiv.
Der Shop steht wie die Website auf Film: nummerierte Bildfelder, Preise und Zähler in Randschrift. Die Bühne mit der neuesten Vase bleibt weiß, das ist der Leuchttisch.

## 3 Tokens (aus `pof.css`)

Film (dunkel): `--bg #0a0a0a`, `--card #161616`, `--card2 #1d1d1d`, `--raise #232323`, `--line #262626`, `--line2 #353535`, `--ink #f2f2ef`, `--ink2 #cfcfca`, `--mute #8e8e89`, `--faint #6f6e69`, `--edge #9a978f`.
Abzug (`html[data-theme=light]`): `--bg #f4f4f1`, `--card #fff`, `--card2 #fafaf8`, `--line #dedcd6`, `--line2 #c9c7c0`, `--ink #121212`, `--ink2 #3a3a37`, `--mute #6c6b66`, `--faint/--edge #77746c`.
Fettstift: `--mark` (#ffd21a Film, #e2261a Abzug), Text darauf `--mark-ink`. Nur für: offene Frage an pof, Zähler „wartet auf dich“, die Schlinge.
Bedeutung sonst: `--green` fertig/läuft, `--amber` (orange) Frist bald, `--red` Fehler, `--blue` Auswahl auf Leinwänden. Status „in Arbeit“ ist neutral (`--ink2`).
Form: `--r-frame 3px` (Bildfeld, Karte, Fenster, Chip), `--r-ctl 6px` (Eingabe, kleines Feld), `--r-pill 8px` (Knopf, Schalter, Zähler). Alte Werte `--r1…--r4` zeigen darauf. Kreise (`50%`) bleiben Kreise.
Schrift: `--ui` Geist, `--rand` Martian Mono (liegt in `fonts/`), `--mono` = `--rand`.
Abstand: `--s1 8 · --s2 16 · --s3 24 · --s4 32 · --s5 48`.
Bewegung: `--ease cubic-bezier(.23,1,.32,1)`, `--d1 120 · --d2 200 · --d3 280` ms.

## 4 Typografie

- Fließtext Geist 15/1.45, −0.006em.
- Seitentitel h1 Geist 600, eng (−0.03em). Auf der Startseite das Datum: 40 px (Handy 32).
- Abschnittstitel h2 14–17/600 in Satzschrift. Keine Versalien, kein Sperren.
- **Randschrift** `.rn`: 10.5 px Martian Mono, `--edge`, +0.02em, `tabular-nums`. Für Bildnummern (01, #41), Uhrzeiten, „3 von 14 erledigt“, Preise im Shop, Fußzeilen unter Bildfeldern.
- Große Zahlen in Bildfeldern (Zähler): Geist 500, 26 px, −0.03em.

## 5 Bausteine

- **Bildfeld** `.frame` (Board: `#home .f`): `--card`, Haarlinie `--line`, Radius `--r-frame`. Darunter optional `.cap` mit zwei `.rn` (links Bereich, rechts Nummer oder Datum).
- **Vergrößerung**: ein großes Bildfeld je Bogen für das, was zählt. Mit Fettstift nur, wenn es pof braucht.
- **Fettstift** `pofFettstift(el,{zieh:1})` aus `fettstift.js` (lädt `theme.js` auf jeder Unterseite): zeichnet die Schlinge in `--mark`. Einmal ziehen beim ersten Erscheinen (0,7 s), danach still. Höchstens eine Schlinge je Ansicht.
- **Filmstreifen** `.film-fr` mit `<i>` je Bild, `.x` = belichtet: Fortschritt in Schritten statt Balken.
- **Knopf** `.btn`: 36 px, Radius `--r-pill`, Rand `--line2`. `.btn.primary`: `--ink` auf `--bg`. Genau ein primärer Knopf je Ansicht.
- **Schalter** `.seg`, **Chip**, **Zähler** `.badge` (Fettstift-Farbe, Randschrift).
- **Eingabe**: `--card`, Rand `--line2`, Radius `--r-ctl`, Fokus-Rand `--ink2`.
- **Kopfleiste** (Board, Rechner): oben, 56 px, Bereiche als Textreiter, aktiver Reiter mit 2-px-Strich unten. Rechts „Neue Aufgabe“, dann Profil, Einstellungen, Leute, Abmelden als Zeichen. Am Handy bleibt die Startseite der Knotenpunkt mit Zurück-Knopf.
- **Leer-Zustand**: ein Satz in `--mute`, dazu die eine Handlung.
- **Symbole**: Strich-SVG 1.6 px, `currentColor`. Keine Emoji.

## 6 Zustände und Bewegung

- Druck: `transform:scale(.97)` in 120 ms (`pof.css` macht das für alle Knöpfe). Nie `scale(0)`.
- Hover nur unter `@media(hover:hover) and (pointer:fine)`: Rand wird `--ink2` oder Fläche `--hover`. Kein Hochrutschen (`translateY`).
- Fokus: 2 px `--ink`, 2 px Abstand, auf allem, was Tastatur erreicht.
- Übergänge nennen ihre Eigenschaften (`transform, opacity, background-color …`), nie `all`. Einfahren mit `--ease`, Ausfahren schneller als Einfahren.
- `prefers-reduced-motion`: Bewegung aus, Überblendungen bleiben.
- Tastatur-Aktionen (⌘K, Esc) ohne Animation.

## 7 Dunkel und Hell

`theme.js` setzt `data-theme` auf `light` oder `dark` (aus `localStorage.pofTheme`: hell, dunkel, auto). Seiten prüfen beide Varianten.
Feste Farben nur, wo die Sache selbst eine Farbe hat (Filament, Foto, 3D-Bühne weiß). Alles andere über Tokens.
Falsch und deshalb zu ersetzen: `html[data-theme=hell]` (gibt es nicht), feste `#000`/`#fff` für Flächen und Text.

## 8 Verboten (Craft-Boden)

- Versal-Eyebrows mit gesperrter Schrift über Abschnitten.
- Emoji als Symbol (📷 🎲 🔔 ⏳ 📦 ⚡ 🛍️ …). Ersatz: Strich-SVG oder Wort.
- `transition: all`, `ease-in` bei Oberflächen, Bewegung über 300 ms.
- Einseitiger Farbbalken an runden Kästen.
- Glas (blur) als Schmuck. Erlaubt als Funktion: Kopfzeile, die über Inhalt schwebt.
- Mono-Schrift als Kostüm für Fließtext.
- Hover ohne `hover:hover`-Gate.
- Zwei Welten übereinander (helle Serifen-Basis plus dunkle Überschreibung mit `!important`).
- Fettstift-Farbe für anderes als „braucht dich“ (nicht für Fristen, Neuheiten, Schmuck). Mehr als eine Schlinge je Ansicht.
- Pillen (999 px) und weiche Karten (14–22 px). Neue Rundungen nur über `--r-frame`, `--r-ctl`, `--r-pill`.
- Randschrift für Sätze. Sie ist für Nummern, Zeiten und kurze Bildunterschriften.
- Die Zeile „Claude arbeitet“ auf der Startseite: pof hat sie am 14.12. abbestellt.

## 9 Prüfliste vor dem Liefern

1. Seite bei 1440 × 900 und 390 × 844 angesehen, Film und Abzug.
2. Konsole ohne Fehler.
3. Ein primärer Knopf je Ansicht, Abschnittslabel in Satzschrift, keine Emoji-Symbole.
4. Tippflächen am Handy mindestens 36 px.
5. `versions.js`: Bereich hochgezählt, Eintrag oben im `log`.

## 10 Symbol-Set (Strich-SVG, 24er Raster, `fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round`)
- **Zeichen der Bereiche** (26.12.): nur über `tools/zeichen.py`, gebaut aus Dach, Ring, Stiel und Haken seines Logos, nie im Kasten. Gesucht wird in der pof-Kugel (⌘K öffnet sie).

```
Kamera   <path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>
Würfel   <rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1.1"/><circle cx="15.5" cy="15.5" r="1.1"/><circle cx="12" cy="12" r="1.1"/>
Glocke   <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>
Uhr      <circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>
Stift    <path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>
Stern    <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>
Paket    <path d="M3.5 8l8.5-4.5L20.5 8v8.5L12 21l-8.5-4.5z"/><path d="M3.5 8l8.5 4.5 8.5-4.5M12 12.5V21"/>
Blitz    <path d="M13 3L5 13h6l-1 8 9-11h-6z"/>
Haken    <path d="M5 12.5l4.5 4.5L19 7.5"/>
Kreuz    <path d="M6 6l12 12M18 6L6 18"/>
Ordner   <path d="M3.5 7.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/>
Eingang  <path d="M4 14v5h16v-5"/><path d="M12 4v11M8 11l4 4 4-4"/>
Vase     <path d="M9 3h6v3c0 2 3 3 3 7a6 6 0 0 1-12 0c0-4 3-5 3-7z"/>
Tüte     <path d="M5.5 8h13l-1 12h-11z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>
Haus     <path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>
Münze    <circle cx="12" cy="12" r="8.5"/><path d="M9.5 10a2.5 2 0 0 1 5 0c0 2.5-5 1.5-5 4a2.5 2 0 0 0 5 0M12 6.5v1.5M12 16v1.5"/>
Ziel     <circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>
Post     <path d="M4 7h16v11H4z"/><path d="M4 8l8 6 8-6"/>
```

## 11 Geteilte Klassen und Kollisionen

`pof.css` stylt nur wenige Klassen direkt: `.btn`, `.btn.primary`, `.seg`, `.chip`, `.badge`, `.card`, `.pof-label`, `.sub/.muted/.hint/.empty`. Alles liegt in `@layer pof`, Seiten-CSS gewinnt also immer, auch ohne `!important`.
Trotzdem erbt eine Seite Eigenschaften, die sie selbst nicht setzt. Gelernt am 16.12.2026: `verlauf/` nutzte `.tag` für Tagesblöcke (Chip-Regel griff, Klasse wurde aus `pof.css` gestrichen), die Maker-Seiten nutzen `.seg` als umbrechende Knopfgruppe (Pille aus `pof.css` wurde dort zurückgesetzt).
Regel: Wer eine dieser Klassen anders meint, setzt sie in der Seite vollständig zurück oder nimmt einen anderen Namen. Neue geteilte Regeln in `pof.css` nur für Klassen, die auf allen Seiten dasselbe bedeuten.

Die Maker-Studios laden zusätzlich `maker/kontaktbogen.css` als letztes Stylesheet (Bedienfeld, Bühne als Bildfeld, Regler, Leisten). Seiten bauen ihre Randzeilen und Zähler noch lokal (`.rn`, `.cap`, `.mk`); ein gemeinsamer Zähler `.mk` in `pof.css` kann sie später ersetzen.

`theme.js` setzt für Hell nur noch Tokens (aufgeräumt 16.12.2026). `.btn`, `.badge`, `.seg` kommen aus `pof.css`. Keine neuen festen Hex-Farben in die Hell-Regeln.
- Ohne Netz: eine Randzeile ganz oben in der Mitte (`#pofNetz`, Randschrift 9,5 px, `--edge`). Nie ein Balken, nie Rot. Sie sagt den Stand und wie viel wartet.
- Aktivitäten: Ein Monat ist ein Kontaktbogen, ein Tag ein Bild. Helligkeit = wie viel los ist, Fettstift-Farbe = extrem gut, Schlinge = von pof gemerkt. Nur dort darf der Fettstift mehrmals vorkommen, weil pof selbst auswählt. Plakate im Wechsel Fettstift, Papier, Film, die Zeichnung im Strich des Logos.
