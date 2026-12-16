# DESIGN.md — pof Board, Website, Shop und Unterseiten

Stand 16.12.2026. Gilt für `index.html`, `web/`, `store/` und jede Unterseite (`todo/`, `maker/` …).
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

## 2 Welt

Ein schwarzer Zeichentisch mit weißem Papier. Dunkel ist die Grundstimmung (Nacht im Zeichensaal), Hell ist die Tagvariante, keine zweite Marke.
Eine Schrift (Geist), eine Mono-Schrift für Zahlen und Zeit (Geist Mono), eine Farbe für Bedeutung je Zustand. Keine Verläufe, kein Glas als Schmuck, kein Emoji als Symbol.
Das Logo „pof“ ist der einzige Schmuck: mager (300), eng gesetzt, groß.

## 3 Tokens (aus `pof.css`)

Dunkel: `--bg #000`, `--card #101010`, `--card2 #151515`, `--raise #1c1c1c`, `--line #222`, `--line2 #2f2f2f`, `--ink #ededed`, `--ink2 #c9c9c9`, `--mute #8a8a8a`, `--faint #5a5a5a`.
Hell (`html[data-theme=light]`): `--bg #f4f3f0`, `--card #fff`, `--line #e2e0db`, `--line2 #d3d0c9`, `--ink #151515`, `--ink2 #3b3b3b`, `--mute #6e6a63`, `--faint #807b72`.
Bedeutung: `--red` (Frage, Fehler, dringend), `--green` (fertig, läuft), `--amber` (wartet, bald), `--blue` (Fokus, Claude, Auswahl). Aliase `--ok --warn --bad` zeigen darauf.
Form: `--r1 8 · --r2 12 · --r3 16 · --r4 22` px. Pillen (`999px`) nur für Knöpfe und Chips.
Abstand: `--s1 8 · --s2 16 · --s3 24 · --s4 32 · --s5 48`.
Bewegung: `--ease cubic-bezier(.23,1,.32,1)` zum Ausrollen, `--d1 120 · --d2 200 · --d3 280` ms. Nichts über 300 ms außer Schubladen und Fenstern.

## 4 Typografie

- Fließtext 15/1.45, Buchstabenabstand −0.006em, `font-feature-settings "ss01","cv11"`.
- Seitentitel h1 30/600, −0.02em. Abschnittstitel h2 17/500. Untertitel h3 15/500.
- **Abschnittslabel** (`.pof-label` oder dieselben Werte): 13/500, Farbe `--ink2`, **Satzschrift**. Keine Versalien, kein Sperren. Versalien gibt es nur im Logo-Beiwort „Board“ und in Kürzeln wie DE, CH.
- Zahlen und Uhrzeiten in `--mono` mit `tabular-nums`.
- Gedämpfter Text (`--mute`) nur für Nebensätze, nie für die einzige Handlung auf der Seite.

## 5 Bausteine

- **Knopf** `.btn`: Pille, 36 px hoch, Rand `--line2`, Text `--ink`. `.btn.primary`: `--ink` auf `--bg`. Genau ein primärer Knopf je Ansicht.
- **Schalter** `.seg`: Pille mit Innenknöpfen, aktiv `--ink` auf `--bg`.
- **Chip, Tag**: Pille, 12.5 px, `--mute`; aktiv wie Schalter.
- **Karte** `.card`: `--card`, Rand `--line`, Radius `--r3`. Kein Schatten in Dunkel; in Hell `--sh1`.
- **Zeile** (Liste): 48 px Mindesthöhe am Handy, Trennlinie `--line`, kein Rahmen um jede Zeile, wenn es mehr als fünf sind.
- **Eingabe**: `--card`, Rand `--line2`, Radius `--r2`, Fokus-Rand `--blue`.
- **Leer-Zustand**: ein Satz in `--mute`, mittig, dazu die eine Handlung, die den Zustand beendet.
- **Symbole**: Strich-SVG 1.6 px, 20 px, `currentColor`. Keine Emoji, keine Dingbats als Symbol. Zulässig als Zeichen: ✓ ✕ › ↗ ← →.

## 6 Zustände und Bewegung

- Druck: `transform:scale(.97)` in 120 ms (`pof.css` macht das für alle Knöpfe). Nie `scale(0)`.
- Hover nur unter `@media(hover:hover) and (pointer:fine)`: Rand wird `--ink2` oder Fläche `--hover`. Kein Hochrutschen (`translateY`).
- Fokus: 2 px `--blue`, 2 px Abstand, auf allem, was Tastatur erreicht.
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

## 9 Prüfliste vor dem Liefern

1. Seite bei 1440 × 900 und 390 × 844 angesehen, dunkel und hell.
2. Konsole ohne Fehler.
3. Ein primärer Knopf je Ansicht, Abschnittslabel in Satzschrift, keine Emoji-Symbole.
4. Tippflächen am Handy mindestens 36 px.
5. `versions.js`: Bereich hochgezählt, Eintrag oben im `log`.

## 10 Symbol-Set (Strich-SVG, 24er Raster, `fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round`)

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

`theme.js` trägt noch Hell-Regeln mit `!important` (`.btn`, `.chk`, `.ok` für Text, `.badge`, `.seg button.on`). Die Seiten sind inzwischen selbst token-basiert; die Regeln können Schritt für Schritt entfallen, jede Entfernung mit Hell-Prüfung aller Seiten.
