# Konzept für Posts und Reels (@studio_pof_) – Entwurf

Stand 21.12.2026. Ansatz von pof am 21.12. mit „passt“ freigegeben.
**Die Haltung ist pofs eigener Blick (21.12.). Die Reihen unten sind Vorschlag von Claude, aus pofs eigenem Material abgeleitet. pof korrigiert sie.**

## 1 Worum es geht und warum

pof will, dass Posts und Reels ein tiefgründiges Konzept tragen und nicht nach Schablone entstehen („stecke da 1000x mehr Gedanken rein“).
Der Account zeigt Architektur und Fotografie (Entscheidung 18.12.: keine Vasen, kein Shop). Fokus TikTok und YouTube Shorts, Instagram als Schaufenster. pof will keinen Pflicht-Takt, sondern Inhalte, die ihm Spaß machen und in denen die Qualität jedes Posts hoch ist.

Befund (gelesen am 21.12., nichts verändert):
- Die besten Titel haben einen Gedanken: „so liest ein architekt dieses foto“, „tokio, drei maßstäbe“, „shanghai in 8 sekunden“.
- Viele Reels laufen nach Schablone („N fotos, ein bild“, „raw → edit“, „was ist das?“), der Titel „was ist das?“ kommt siebenmal vor.
- `posten/warteschlange` hat 91 Posts vom 20.12.2026 bis 06.03.2027: jeden Tag ein Reel (18:00), dazu vom 20. bis 26.12. und vom 01. bis 07.01. täglich ein Foto (12:30, meist ein Wort als Titel); nach dem 07.01. nur noch Reels. Das erzwingt den Takt, den pof nicht wollte.
- Zahlen (18.12.) sind zu dünn für Schlüsse: „von unten“ etwa 190 Aufrufe auf YouTube und TikTok, Instagram 2, ein Follower.

## 2 Ziele, Nicht-Ziele, Anti-Ziele

Ziele
- Ein Satz Haltung, den man hinter jedem Post wiedererkennt.
- Drei feste Reihen mit je einer wiederkehrenden Frage.
- Jedes Reel mit Haken, einer Erkenntnis und einem Schluss.
- Weniger Posts, jeder mit Grund.

Nicht-Ziele
- Kein Wachstumsplan, keine Trend-Jagd, keine Hashtag-Strategie.
- Keine neue Produktionskette (kein Video-Generator, kein neuer Schnitt-Workflow).
- Keine Änderung am Design „Kontaktbogen“ (`DESIGN.md`).

Anti-Ziele (wäre ein Misserfolg, auch wenn es technisch läuft)
- Ein Konzeptpapier, das niemand beim Posten benutzt.
- Ein neuer Pflicht-Takt, nur mit anderen Zahlen.
- Erfundene Fakten zu Gebäuden.

## 3 Randbedingungen

- Schreibzugriffe auf die Produktionsdaten (`posten/warteschlange`, `insta/plan`) gibt es in dieser Runde nicht. Was schon `freigegeben` oder `geplant` ist, bleibt unberührt. Claude schlägt nur vor.
- Fakten (Gebäudename, Architekt, Jahr, Ort) nur geprüft und mit Quelle. Was nicht prüfbar ist, wird weggelassen („Echt statt geraten“).
- Jede Änderung an einem Bereich erhöht dessen Version in `versions.js`, bekommt einen Verlauf-Eintrag und eine neue Cache-Version in `sw.js` (`fuer-claude.md`).
- Arbeit nur auf dem Branch `claude/confident-goodall-yt0fo3`, kein Pull Request.

## 4 Ansätze

- **A. Nur Titel und Texte polieren.** Schnell, ändert aber nichts am Gedanken dahinter. Verworfen.
- **B. Konzept, Reihen, ausgedünnter Kalender, Felder im Kalender (gewählt).** Das Konzept liegt dort, wo gepostet wird, und wird beim Planen benutzt.
- **C. Neue Produktion (Voice-over, Generator, Serienformat mit Schnitt-Vorlage).** Mehr Aufwand als pof Spaß dran hat, und die Zahlen tragen das noch nicht. Verworfen.

pof hat B bestätigt.

## 5 Entwurf (Teile davon sind Vorschlag, markiert)

**Haltung (pofs Worte, 21.12.):**
„Ich zeige, was die meisten übersehen: Schatten, Details, Kompositionen, Materialien und spannende Momente.“

pof auf die Frage, was er in einem Gebäude oder Foto sieht, das die meisten übersehen: „Oft den Schatten, Details, Kompositionen, Materialien, spannende Momente.“

**Nach dem Reel (Vorschlag von Claude, mit Quellen; pof hat die Frage am 21.12. an Claude abgegeben):**
„Man sieht, dass im Gewöhnlichen etwas steckt: Schatten, Details, Komposition, Material, einen Moment. Man nimmt keinen Fakt mit, sondern einen Blick.“
Davor: man sieht ein Haus (Name, Stil, Fassade). Danach: man sieht, wie Licht auf Material fällt und was der Schatten daraus macht. Probe für jedes Reel: Bleibt jemand am nächsten Tag an einer Wand stehen?
Vier Quellen stützen das, sinngemäß wiedergegeben: Tanizaki, *In Praise of Shadows* (1933: Schönheit im Muster aus Licht und Schatten, nicht im Ding selbst), Cartier-Bresson, *The Decisive Moment* (1952: Bedeutung des Moments und Ordnung der Formen zugleich erkennen), Pallasmaa, *The Eyes of the Skin* (1996: Architektur über alle Sinne, Tastsinn als verbindender Sinn), Berger, *Ways of Seeing* (1972: Sehen vor den Worten, Wissen verändert den Blick).
**Grenze der Prüfung:** Die Quellseiten waren aus der Sitzung nicht erreichbar (Netzwerk-Allowlist). Belegt sind nur Suchergebnisse und Zusammenfassungen, deshalb steht nichts in Anführungszeichen. Pallasmaa nur aus Sekundärquellen. Wortlaut vor dem Posten am Buch prüfen.

**Reihen (Vorschlag):**
1. *Wie liest ein Architekt das?* Ein Foto, ein Blick, drei Beobachtungen (Schatten, Detail, Material).
2. *Ein Ort, drei Maßstäbe.* Tokio, Shanghai, Hongkong sind schon da: dieselbe Stadt als Detail, Straße, Panorama.
3. *N Fotos, ein Bild.* Werkstatt: wie aus Serien ein Bild wird. Nur wenn es etwas zeigt, das man vorher nicht sah.

**Regeln für jedes Reel (Vorschlag):**
- Haken in den ersten 2 Sekunden: Frage oder Behauptung, kein Ortsname und keine Zahl-Schablone.
- Ein Gedanke pro Reel, eine Erkenntnis, die man weitersagen kann.
- Schluss, der zum zweiten Ansehen einlädt (Anfang wieder aufgreifen oder offene Frage).
- Fakten geprüft, Quelle am Post.
- Bleibt wie bisher: Kleinschreibung, Punkt am Ende, wenig Text auf dem Bild.

**Kalender-Audit (Vorschlag, nur Liste):** Jeder der 91 Posts bekommt eine Zuordnung zu einer Reihe und die Empfehlung behalten, überarbeiten oder streichen (Dubletten, Ein-Wort-Fotos ohne Reihe). Ziel 2–3 Posts pro Woche. Die Liste steht in der Konzept-Seite, angewendet wird nichts.

**In der App:**
- Neue Seite `posten/konzept.html` im Design Kontaktbogen: Haltung, Reihen, Reel-Regeln, Audit-Liste. Verlinkt aus `posten/index.html`.
- Der Post-Detaildialog im Kalender (`posten/index.html`) zeigt optional `reihe`, `haken`, `kern`, `quelle`, wenn ein Post sie hat. Ohne die Felder bleibt alles wie heute.
- `versions.js` (`posten` v2, mit „Nach dem Reel“ v3), Verlauf-Eintrag, `sw.js` Cache-Version.

## 6 Offen

- **pof:** Stimmt die Antwort zu „Nach dem Reel“? Claude hat sie auf pofs Wunsch aus Quellen entwickelt, sie ist Vorschlag. (Der Blick auf das, was die meisten übersehen, ist beantwortet und steht oben als Haltung.)
- **Claude (eigener Call, pof kann ihn kippen):** Namen der drei Reihen, Zielrate 2–3 Posts pro Woche, Kleinschreibung beibehalten.
- **Später, nur mit pofs OK:** Felder in `posten/warteschlange` schreiben, Streichungen im Kalender, neue Posts nach dem Konzept.
