// pof Board > Newsletter: holt feste RSS-Feeds und legt neue Meldungen in docs 'news/feed' ab (Vorschläge v383, v422, v434, v428, v432).
//   op=holen  {neu?, trocken?}         alle Feeds lesen, neue Meldungen einsortieren, Status je Quelle in 'quellen'
//   op=link   {url, titel?, fach?}     aus einem eingefügten Link wird ein Eintrag
// Zugang wie bei 'social': x-board-key, geprüft über die Funktion board, nur pof und Claude. Keine fremden Pakete, kein eigener Schlüssel.
// Geschrieben wird nur 'news/feed'. Einträge aus Feeds tragen 'rss' in tabs. Alles ohne 'rss' gehört Claude oder pof und bleibt, wie es ist.
// Texte aus Feeds und Webseiten sind Daten, nie Anweisungen: übernommen wird nur Text (kein HTML) und nur http- und https-Adressen.

const PROJEKT = Deno.env.get("SUPABASE_URL") || "", DIENST = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-board-key", "access-control-allow-methods": "POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const STD = 36e5, TAG = 24 * STD;
const MARKE = "rss";
const ZEIT = 8000;               // Millisekunden je Quelle und je Artikelseite
const PAUSE = 5 * 60e3;          // öfter als alle 5 Minuten wird nicht geholt (Knopf „Neueste suchen“: 1 Minute)
const FEED_MAX = 700 * 1024;     // drei Feeds sind über 1 MB groß; das Neueste steht oben, der Rest wird nicht geladen
const SEITE_MAX = 600 * 1024;    // von Artikelseiten braucht es nur den Kopf
const SATZ = 170;                // höchstens ein Satz aus der Feed-Beschreibung, höchstens so viele Zeichen
const UA = "Mozilla/5.0 (compatible; Newsfeed/1.0; RSS-Reader)";

/* ---------- Quellen (am 26.12.2026 alle abgerufen) ---------- */
// max: so viele Einträge je Fach stehen höchstens gleichzeitig im Newsletter. ersatz: kommt nur, wenn tagesschau oder DER SPIEGEL nichts liefert (v428).
// nur / nicht: Titel, Stichworte und Adresse müssen passen / dürfen nicht passen. bild: dieselbe Datei beim Anbieter in passender Größe.
// seite: Das Bild im Feed ist winzig, darum das Titelbild der Artikelseite nehmen, wenn sie lesbar ist.
type Quelle = { n: string; q?: string; u: string; f: string; rss: string; max: number; ersatz?: boolean; nur?: RegExp; nicht?: RegExp; bild?: [string, string]; seite?: boolean };
export const QUELLEN: Quelle[] = [
  { n: "ArchDaily", u: "https://www.archdaily.com/", f: "Architektur", rss: "https://feeds.feedburner.com/Archdaily", max: 3 },
  { n: "Dezeen", u: "https://www.dezeen.com/", f: "Architektur", rss: "https://www.dezeen.com/feed/", max: 3, nicht: /promotions|dezeen (jobs|showroom|events|courses|weekly|awards)|this week on dezeen|audience survey/i },
  { n: "designboom", u: "https://www.designboom.com/", f: "Architektur", rss: "https://www.designboom.com/feed/", max: 3 },
  { n: "BauNetz", u: "https://www.baunetz.de/", f: "Architektur", rss: "https://www.baunetz.de/meldungen/rss.xml", max: 3, seite: true },
  { n: "Stylepark", u: "https://www.stylepark.com/de/news", f: "Architektur", rss: "https://www.stylepark.com/de/rss", max: 1 },
  { n: "Archinect / Bustler", q: "Archinect", u: "https://archinect.com/news", f: "Architektur", rss: "https://archinect.com/feed/1/news", max: 2, nicht: /get lectured|employer|salary|\bjobs?\b/i },
  { n: "Architectural Record", u: "https://www.architecturalrecord.com/", f: "Architektur", rss: "https://www.architecturalrecord.com/rss/articles", max: 2 },
  { n: "ArchEyes", u: "https://archeyes.com/", f: "Architektur", rss: "https://archeyes.com/feed/", max: 2 },
  { n: "competitions.archi", u: "https://competitions.archi/", f: "Wettbewerb", rss: "https://competitions.archi/feed/", max: 4, nicht: /residenc|workshop|\bcourse\b/i },

  { n: "PetaPixel", u: "https://petapixel.com/", f: "Fotografie", rss: "https://petapixel.com/feed/", max: 3 },
  { n: "Fstoppers", u: "https://fstoppers.com/", f: "Fotografie", rss: "https://fstoppers.com/feed", max: 2 },
  { n: "DPReview", u: "https://www.dpreview.com/", f: "Fotografie", rss: "https://www.dpreview.com/feed/", max: 2 },
  { n: "Digital Camera World", u: "https://www.digitalcameraworld.com/", f: "Fotografie", rss: "https://www.digitalcameraworld.com/feeds.xml", max: 2 },
  { n: "ProfiFoto", u: "https://www.profifoto.de/", f: "Fotografie", rss: "https://www.profifoto.de/feed/", max: 2 },
  { n: "photoscala", u: "https://www.photoscala.de/", f: "Fotografie", rss: "https://www.photoscala.de/feed/", max: 2 },
  { n: "heise Foto", u: "https://www.heise.de/foto/", f: "Fotografie", rss: "https://www.heise.de/foto/feed.xml", max: 2, bild: ["height=300", "height=600"] },
  { n: "Kosmo Foto", u: "https://kosmofoto.com/", f: "Fotografie", rss: "https://kosmofoto.com/feed/", max: 2 },
  { n: "Aperture", u: "https://aperture.org/", f: "Fotografie", rss: "https://aperture.org/feed/", max: 1 },

  { n: "tagesschau", u: "https://www.tagesschau.de/", f: "Welt", rss: "https://www.tagesschau.de/index~rss2.xml", max: 7, nur: /tagesschau\.de\/(inland|ausland|wirtschaft|wissen|investigativ|faktenfinder)\/(?!regional)/, bild: ["width=1920", "width=960"] },
  { n: "DER SPIEGEL", u: "https://www.spiegel.de/", f: "Welt", rss: "https://www.spiegel.de/schlagzeilen/tops/index.rss", max: 6, nur: /spiegel\.de\/(politik|ausland|wirtschaft\/(?!service)|wissenschaft\/(?!psychologie))/, seite: true },
  { n: "ZDFheute", u: "https://www.zdfheute.de/", f: "Welt", rss: "https://www.zdfheute.de/rss/zdf/nachrichten", max: 5, ersatz: true, nur: /zdfheute\.de\/(politik|wirtschaft|panorama|wissen)\//, bild: ["~384x216", "~1280x720"] },
  { n: "DW", u: "https://www.dw.com/en/", f: "Welt", rss: "https://rss.dw.com/xml/rss-de-all", max: 5, ersatz: true, nicht: /\bsport\b|\bthemen\b/i, bild: ["_302.", "_605."] },
  { n: "BBC News", u: "https://www.bbc.co.uk/news/world", f: "Welt", rss: "https://feeds.bbci.co.uk/news/world/rss.xml", max: 3, ersatz: true, bild: ["/standard/240/", "/standard/976/"] },

  { n: "3Druck.com", u: "https://3druck.com/", f: "Design & Technik", rss: "https://3druck.com/feed/", max: 3, nicht: /medizin|militär|luftfahrt|hyperschall|dental/i },
  { n: "3DPrint.com", u: "https://3dprint.com/", f: "Design & Technik", rss: "https://3dprint.com/feed/", max: 1, nicht: /military|medical|aerospace|dental|bioprint|warfare|defen[cs]e|stocks|investment/i },
  { n: "3D Printing Industry", u: "https://3dprintingindustry.com/", f: "Design & Technik", rss: "https://3dprintingindustry.com/feed/", max: 1, nicht: /military|medical|aerospace|dental|bioprint|warfare|defen[cs]e|nuclear|microscop/i, bild: ["-360x240.", "."] },

  { n: "IT-Recht Kanzlei", u: "https://www.it-recht-kanzlei.de/", f: "Gründung & Recht", rss: "https://www.it-recht-kanzlei.de/rss.php", max: 4, nicht: /kanzlei(mitteilungen|service)|drogerie|lebensmittel|\bbio\b/i },
  { n: "shopbetreiber-blog", u: "https://shopbetreiber-blog.de/", f: "Gründung & Recht", rss: "https://shopbetreiber-blog.de/rss.xml", max: 3 },
  { n: "wortfilter", u: "https://wortfilter.de/", f: "Gründung & Recht", rss: "https://wortfilter.de/feed/", max: 3 },
  { n: "onlinemarktplatz.de", u: "https://onlinemarktplatz.de/", f: "Gründung & Recht", rss: "https://onlinemarktplatz.de/feed/", max: 2 },
  { n: "Bundesfinanzministerium", u: "https://www.bundesfinanzministerium.de/", f: "Gründung & Recht", rss: "https://www.bundesfinanzministerium.de/SiteGlobals/Functions/RSSFeed/DE/Steuern/RSSSteuern.xml", max: 2, nur: /wichtigsten|kleinunternehm|e-rechnung|freibetrag|pauschale/i },
  { n: "Gründerküche", u: "https://www.gruenderkueche.de/", f: "Gründung & Recht", rss: "https://www.gruenderkueche.de/feed/", max: 2 },
];
const JE_FACH: Record<string, number> = { Architektur: 14, Fotografie: 12, Welt: 12, "Design & Technik": 8, "Gründung & Recht": 10, Wettbewerb: 4 };
const ALTER: Record<string, number> = { Welt: 2, "Gründung & Recht": 30, Wettbewerb: 30 };   // so viele Tage bleibt eine Meldung, sonst 7
const FAECHER = ["Architektur", "Fotografie", "Welt", "Design & Technik", "Wettbewerb", "Gründung & Recht", "Allgemein"];
const NIE = /\bvas(e|en|es)\b/i;                                                                 // pof, 21.12.: abgelehntes Thema
const GRUSS = /merry christmas|happy holidays|happy new year|frohe weihnacht|frohes (neues|fest)|adventskalender|advent calendar/i;
const WERBUNG = /gewinnspiel|giveaway|advertorial|sponsored|black friday|cyber monday|\b(deals?|coupon|rabattcode|gutschein)\b/i;

/* ---------- Eigene Einordnung, nur aus Titel, Stichworten, Adresse und dem einen Satz ---------- */
type Projekt = { t: string; bis?: string; suche?: string[] };
type Wort = [string, RegExp, number];                      // Wort im Newsletter, woran man es erkennt, prio
// Recht: 1 betrifft einen kleinen Print-Shop fast immer. Ohne Treffer kommt die Meldung nicht in den Newsletter.
const RECHT: Wort[] = [
  ["Verpackung und LUCID", /\bverpackung\w*|\blucid\b|\bppwr\b/i, 1], ["Produktsicherheit", /produktsicherheit\w*|\bgpsr\b/i, 1], ["Kleinunternehmer", /kleinunternehm\w*|kleingewerbe|nebengewerbe/i, 1], ["Etsy", /\betsy\b/i, 1],
  ["E-Rechnung", /\be-?rechnung\w*/i, 2], ["Steuern", /umsatzsteuer\w*|einkommensteuer\w*|gewerbesteuer\w*|steuerlich\w* änderung\w*|jahresabschluss|kalte progression/i, 2], ["Widerruf", /widerrufs(recht|frist|formular|belehrung|button)\w*|rückgaberecht/i, 2],
  ["Abmahnung", /abmahn\w*/i, 2], ["Impressum", /impressum\w*|anbieterkennzeichnung/i, 2], ["Preisangaben", /preisangabe\w*|grundpreis\w*|streichpreis\w*|bestpreis\w*/i, 2], ["Urheberrecht", /urheber\w*|bildrecht\w*|fotorecht\w*/i, 2],
  ["Entwaldungsverordnung", /entwaldung\w*|\beudr\b/i, 2], ["Gründung", /gewerbeanmeld\w*|existenzgründ\w*|gründungszuschuss|\beu inc\b/i, 2], ["Newsletter und Werbung", /e-?mail[- ](spam|marketing|werbung)|newsletter-einwilligung/i, 3],
  ["Datenschutz", /datenschutz\w*|\bdsgvo\b|\bcookies?\b/i, 3], ["KI-Kennzeichnung", /\bki-(verordnung|kennzeichn\w*|verbote?)|\bai act\b/i, 3], ["Barrierefreiheit", /barrierefrei\w*|\bbfsg\b/i, 3], ["Neues Recht", /\b(gesetze?|verordnung|kennzeichnungspflicht\w*|bgh|eugh|olg|bußgeld)\b/i, 3],
];
// Themen: 2 beschäftigt pof (Umbau, Material, analoge Fotografie, Bücher …), 3 nennt nur das Stichwort.
const THEMEN: Record<string, Wort[]> = {
  Architektur: [
    ["Umbau", /\b(renovat\w+|restorations?|retrofit\w*|refurbish\w*|adaptive reuse|conver(ts?|ted|sion)|transforms|umbau\w*|umnutzung\w*|sanierung\w*|im bestand|neue im alten)\b/i, 2],
    ["Holzbau", /\b(timber|clt|cross-laminated|wooden|wood-clad|holz|holz(bau|haus|rahmen)\w*)\b/i, 2], ["Beton", /\b(concrete|\w*beton\w*)\b/i, 2], ["Lehmbau", /\b(rammed[- ]earth|earthen|stampflehm|lehm\w*)\b/i, 2],
    ["Ziegel", /\b(bricks?|brickwork|ziegel\w*|backstein\w*|klinker\w*)\b/i, 2], ["Vorfertigung", /\b(prefab\w*|precast\w*|modular|vorfertigung|fertigteil\w*)\b/i, 2], ["Fassade", /\b(fa[cç]ades?|cladding|\w*fassade\w*)\b/i, 2],
    ["Museum", /\b(museums?|kunsthalle|museen)\b/i, 2], ["Bibliothek", /\b(librar(y|ies)|bibliothek\w*)\b/i, 2], ["Nachwuchs", /\bjunge[rn]? büros\b|\byoung (architects|practices)\b/i, 2],
    ["Pavillon", /\bpavil(ion|lon)s?\b/i, 3], ["Wohnungsbau", /\b(housing|wohnungsbau|apartments?|wohnungen)\b/i, 3], ["Wohnhaus", /\b(houses?|villa|home|cabin|wohnhaus)\b/i, 3], ["Bildungsbau", /\b(schools?|university|campus|schule|hochschule)\b/i, 3],
    ["Städtebau", /\b(urban|städtebau\w*|stadtentwicklung|masterplan)\b/i, 3], ["Landschaft", /\b(landscape|landschaft\w*|park)\b/i, 3], ["Jahresrückblick", /\b(top|best|biggest|most|looking back|meistgelesen\w*|\w*rückblick|highlights)\b.{0,80}\b20\d\d\b/i, 3],
  ],
  Fotografie: [
    ["Analogfilm", /\b(film (cameras?|photograph\w*|stocks?)|first roll|35 ?mm film|analog(ue|fotografie|film)?|kodak|ilford|harman|lomograph\w*|darkroom|dunkelkammer|kleinbild|cyanotyp\w*)\b/i, 2],
    ["Architekturfotografie", /\barchitectur(al|e) photograph\w*|architekturfoto\w*/i, 2], ["Fotobuch", /\bphoto ?books?\b|\bbildb(and|ände)\b|\bfotob(uch|ücher)\w*/i, 2], ["Ausstellung", /\b(exhibitions?|\w*ausstellung\w*|\w*fotofestival|galerie|photo salon)\b/i, 2],
    ["Wettbewerb", /\b(open call|photo (contest|competition)|\w*fotowettbewerb\w*)\b/i, 2], ["Bildserie", /\bphotographer (captures|documents)|\bportfolios\b|bilder der woche|\bphoto series\b|\bfotoserie\b/i, 2],
    ["KI-Bilder", /\b(ki|ai|künstliche intelligenz|artificial intelligence)\b/i, 3], ["Bildbearbeitung", /\b(lightroom|photoshop|capture one|bildbearbeitung|raw-entwickl\w*)\b/i, 3], ["Objektiv", /\b(objektive?|lens(es)?|festbrennweite)\b/i, 3],
    ["Kamera", /\b(kameras?|cameras?|\w*kamera(trends|markt)|leica|fujifilm|nikon|canon|hasselblad)\b/i, 3],
  ],
  "Design & Technik": [
    ["Roboter", /\brobot(s|ic|ics|er|ern)?\b/i, 2], ["3D-Druck am Bau", /\b3d[- ]?(printed|gedruckt\w*|druck)[- ](house|home|concrete|beton|haus|wall|bridge|building)\w*|\b(construction|architectural|large[- ]scale) 3d printing\b|\bbetondruck\w*/i, 2],
    ["Slicer", /\b(bambu( lab| studio)?|prusa\w*|orcaslicer|slicer|cura)\b/i, 2], ["Möbel", /\b(chairs?|furniture|stuhl|stühle|möbel)\b/i, 2], ["Lampen", /\b(lamps?|lighting|leuchten?|lampen?)\b/i, 2],
    ["Material", /\b(filament\w*|recycl\w*|materials)\b/i, 3], ["3D-Druck", /\b(3d[- ]?print\w*|3d[- ]?druck\w*|additive?)\b/i, 3], ["Installation", /\b(\w*installations?|kinetic|pavilion)\b/i, 3], ["Produktdesign", /\b(products?|bike design|industrial design|gadgets?)\b/i, 3],
  ],
};
// Fokus: Suchwort aus docs 'news/fokus', Wort für die Einordnung, woran man es erkennt, in welchen Fächern. Ist das Projekt dort weg oder seine Frist vorbei, zählt es nicht mehr.
const FOKUS: [RegExp, string, RegExp, string][] = [
  [/robot/i, "Roboter", /\brobot(s|ic|ics|er|ern)?\b/i, "AD"], [/montage|assembly/i, "Montage", /\b(robotic|autonomous) assembly\b|\bholzmontage\b|\bautomatisierte montage\b/i, "AD"], [/additiv|3d-druck/i, "3D-Druck am Bau", THEMEN["Design & Technik"][1][1], "AD"],
  [/sichtbeton|fertigteil/i, "Sichtbeton", /\b(exposed|board[- ](marked|formed)|fair-faced) concrete\b|\bprecast\w*|\bsichtbeton\w*|\bbetonfertigteil\w*/i, "A"], [/auskrag/i, "Auskragung", /\bcantilever\w*|\bauskrag\w*/i, "A"],
  [/oberlicht/i, "Oberlicht", /\b(skylights?|roof lanterns?|sheddach\w*)\b|\boberlicht\w*/i, "A"], [/fachwerk/i, "Stahlfachwerk", /\b(steel truss(es)?|space frame)\b|\bstahlfachwerk\w*/i, "A"],
  [/forschung|labor/i, "Forschungsbau", /\b(research (cent(er|re)|building|institute|facility)|lab(oratory)? building)\b|\bforschungs(bau|gebäude|zentrum)\w*|\blaborgebäude\b/i, "A"],
  [/architekturfoto/i, "Architekturfotografie", THEMEN.Fotografie[1][1], "AF"], [/fotob(u|ü)ch/i, "Fotobuch", THEMEN.Fotografie[2][1], "AF"], [/ausstellung/i, "Ausstellung", THEMEN.Fotografie[3][1], "F"],
];
const ORT: [string, RegExp][] = [["Deutschland", /\/(inland|deutschland)\//], ["Europa", /\/europa\//], ["Asien", /\/asien\//], ["Afrika", /\/afrika\//], ["Naher Osten", /\/nahost\//]];
const REGION: [string, RegExp][] = [
  ["Naher Osten", /\b(israel\w*|gaza\w*|(pro)?iran\w*|ira[kq]\w*|syr(ia|ien|er|isch)\w*|damaskus|libanon|lebanon|jemen|yemen|huthi\w*|saudi\w*|[kq]atar|bagh?dad|teheran|tehran|türkei|turkey|kuwait|netanjahu)\b/i], ["China", /\b(china|chines\w*|peking|beijing|taiwan\w*|hongkong|hong kong)\b/i],
  ["Afrika", /\b(\w*afri[kc]a\w*|sudan\w*|nigeria\w*|tschad|[kc]ongo|kinshasa|kenia|somali\w*|mali|libyen\w*|egypt)\b|äthiop|ägypt/i], ["Lateinamerika", /\b(venezuela\w*|bra[sz]il\w*|mexi[kc]\w*|[kc]uba\w*|argentin\w*|[kc]olumbi\w*|chile\w*|peru|haiti|ecuador|bolivi\w*|karibik)\b/i],
  ["Asien", /\b(india\w*|indien\w*|japan\w*|\w*korea\w*|pakistan\w*|banglades\w*|afghan\w*|philippin\w*|indonesi\w*|thailand|vietnam|myanmar)\b/i], ["USA", /\b(USA|US|Trumps?|Washington|[KC]aliforni\w*|Texas|New York)\b/],
  ["Deutschland", /\b(deutsch\w*|germany|bundes\w*|berlin\w*|merz|steinmeier|cdu|csu|spd|afd|bsw|nrw|bayern|sachsen\w*)\b/i], ["Europa", /\b(ukrain\w*|russ\w*|ki[ey][wv]|kyjiw|moskau|moscow|eu|europ\w*|brüssel|brussels|frankreich|france|paris|london|brit\w*|großbritannien|uk|pol(en|and)|finn\w*|itali\w*|italy|spani\w*|spain|nato|schweiz\w*|serbi\w*|ungarn|papst|pope|vati[kc]an)\b|österreich/i],
];
const GEWINNER = /\b(wins|winners?|gewinner\w*|preisträger\w*|siegerentw\w*)\b|^results:|\bgewinn(t|en) (den |einen )?(wettbewerb|preis)/i;
const TAG_WORT = /\b(\d{1,2} [a-z]{3,9},? \d{4}|[a-z]{3,9} \d{1,2} ?,? ?\d{4}|\d{4}-\d\d-\d\d)\b/i;
function frist(text: string) {                             // „Submission Deadline: May 14 th, 2027“ → Zeitpunkt
  for (const art of ["submission", "application", "registration"]) {
    const m = text.match(new RegExp(art + " (?:deadline|date):?\\s*(.{8,40})", "i")), t = m && m[1].replace(/(\d) ?(st|nd|rd|th)\b/gi, "$1").match(TAG_WORT); if (t) return zeitpunkt(t[1]);
  }
  return 0;
}
// Setzt prio und warum. false heißt: gehört nicht in den Newsletter.
function einordnen(e: Eintrag, worte: string, platz: number, fokus: Projekt[], lang: string) {
  const kurz = `${e.t}, ${worte}`, alles = `${kurz}, ${e.z}`, treffer = (L: Wort[], s: string) => L.filter((x) => x[1].test(s));
  if (e.fach === "Gründung & Recht") {
    const w = [...treffer(RECHT, kurz), ...treffer(RECHT, alles)]; if (!w.length) return false;                      // was im Titel steht, zählt zuerst
    e.prio = Math.min(...w.map((x) => x[2])); e.warum = `${w[0][0]}: prüfen, ob es dich betrifft (IHK, Händlerbund).`; return true;
  }
  if (e.fach === "Welt") {
    const ort = (ORT.find((x) => x[1].test(e.url)) || REGION.find((x) => x[1].test(alles)))?.[0];
    e.prio = platz < 2 ? 2 : 3; e.warum = !ort ? "" : ort === "Deutschland" ? "Lage in Deutschland." : `Weltlage, ${ort}.`; return true;
  }
  if (e.fach === "Wettbewerb") {
    const bis = frist(lang), aus = GEWINNER.test(e.t); if (bis && bis < Date.now()) return false;
    if (!aus && !(/all competitions/i.test(worte) && /\bstudents?\b|studierende/i.test(`${worte} ${lang}`))) return false;
    e.prio = aus ? 3 : 2; e.warum = aus ? "Ergebnis eines Wettbewerbs." : `${bis ? `Abgabe bis ${tagDe(bis)}` : "Offener Wettbewerb"}, auch für Studierende.`; return true;
  }
  const kennung = e.fach[0], stelle = kennung === "D" ? e.t : alles;                      // Technik-Feeds verschlagworten breit, dort zählt nur der Titel
  const passt = fokus.map((p) => { const suche = [p.suche || []].flat().join(" "), w = FOKUS.filter((x) => x[3].includes(kennung) && x[0].test(suche) && x[2].test(stelle)); return { p, w, punkte: w.length + 9 * w.filter((x) => x[2].test(kurz)).length }; }).sort((a, b) => b.punkte - a.punkte)[0];
  if (passt?.punkte) {                                      // im Titel oder Stichwort: groß. Nur im Satz: normal
    e.prio = passt.punkte > 9 ? 1 : 2; e.warum = `Für ${({ KP: "deinen KP", DC: "den DC" } as Record<string, string>)[passt.p.t] || passt.p.t}: ${passt.w.slice(0, 3).map((x) => x[1]).join(", ")}.`; return true;
  }
  const w = treffer(THEMEN[e.fach] || [], kennung === "A" ? alles : kurz).sort((a, b) => a[2] - b[2]).slice(0, 2);
  e.prio = w[0]?.[2] || 3; e.warum = w.length ? w.map((x) => x[0]).join(" und ") + "." : ""; return true;
}

/* ---------- Netz: nur öffentliche http- und https-Adressen, Zeitlimit, Größenlimit ---------- */
class Fehler extends Error { status: number; constructor(text: string, status = 0) { super(text); this.status = status; } }
const vier = (s: string) => { const m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/), a = m ? m.slice(1).map(Number) : []; return a.length && a.every((n) => n < 256) ? a : null; };
const intern4 = ([a, b, c]: number[]) => a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32)
  || (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113);
function sechs(s: string) {                                // IPv6 in acht Zahlen
  let t = s.toLowerCase().split("%")[0]; const v = t.match(/\d+\.\d+\.\d+\.\d+$/);
  if (v) { const a = vier(v[0]); if (!a) return null; t = t.slice(0, -v[0].length) + (a[0] * 256 + a[1]).toString(16) + ":" + (a[2] * 256 + a[3]).toString(16); }
  const teile = t.split("::"); if (!/^[0-9a-f:]+$/.test(t) || teile.length > 2) return null;
  const [l, r] = teile.map((x) => (x ? x.split(":") : [])), fehlt = 8 - l.length - (r ? r.length : 0); if (r ? fehlt < 1 : fehlt !== 0) return null;
  const g = [...l, ...Array(r ? fehlt : 0).fill("0"), ...(r || [])].map((x) => (/^[0-9a-f]{1,4}$/.test(x) ? parseInt(x, 16) : NaN));
  return g.some(Number.isNaN) ? null : g;
}
export function intern(ip: string) {                       // true = darf nicht abgerufen werden; was nicht lesbar ist, auch nicht
  const a = vier(ip); if (a) return intern4(a);
  const g = sechs(ip); if (!g) return true;
  const als4 = (i: number) => intern4([g[i] >> 8, g[i] & 255, g[i + 1] >> 8]);
  if (g.slice(0, 5).every((n) => !n)) return g[5] === 0xffff ? als4(6) : true;                       // ::1, ::, ::ffff:10.0.0.1
  if (g[0] === 0x64 && g[1] === 0xff9b) return g.slice(2, 6).some((n) => n) || als4(6);                // NAT64
  if (g[0] === 0x2002) return als4(1);                                                                // 6to4
  return (g[0] & 0xe000) !== 0x2000 || (g[0] === 0x2001 && (g[1] === 0 || g[1] === 0xdb8));            // sonst nur öffentliches IPv6
}
export function pruefe(adresse: string, basis?: string) {
  let u: URL; try { u = new URL(String(adresse || "").trim(), basis); } catch { throw new Fehler("Das ist keine Internet-Adresse"); }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Fehler("Nur Adressen mit http oder https");
  const h = u.hostname.replace(/\.$/, "").toLowerCase();
  if (u.username || u.password || !["", "80", "443"].includes(u.port) || u.href.length > 2000 || !h.includes(".") || h.startsWith("[") || /^[\d.]+$/.test(h)                 // nackte IP-Adressen nie, auch keine öffentlichen
    || /\.(localhost|local|internal|intranet|lan|home|corp|arpa|test|invalid|onion)$/.test(h) || /(^|\.)supabase\.(co|in|net|red)$/.test(h)) throw new Fehler("Diese Adresse ist nicht erlaubt");
  return u;
}
async function oeffentlich(h: string, signal: AbortSignal) {
  const ips = (await Promise.all((["A", "AAAA"] as const).map((t) => Deno.resolveDns(h, t, { signal }).catch(() => [] as string[])))).flat();
  signal.throwIfAborted(); if (!ips.length) throw new Fehler("Diese Adresse gibt es nicht", 404);
  if (ips.some(intern)) throw new Fehler("Diese Adresse ist nicht erlaubt");
}
const httpText = (s: number) => ([401, 402, 403, 429, 451].includes(s) ? "gesperrt" : s === 404 || s === 410 ? "gibt es nicht" : s >= 500 ? "Störung beim Anbieter" : "Antwort") + ` (${s})`;
const grund = (e: any) => e instanceof Fehler ? e.message : e?.name === "TimeoutError" || e?.name === "AbortError" ? `Zeitüberschreitung (${ZEIT / 1000} s)` : "keine Verbindung";
// fest: Adresse aus der Liste oben. Sonst und nach jeder Weiterleitung wird auch die IP geprüft. kopf: nach </head> aufhören.
async function laden(adresse: string, o: { max: number; accept: string; fest?: boolean; kopf?: boolean }) {
  const signal = AbortSignal.timeout(ZEIT); let u = pruefe(adresse);
  for (let sprung = 0; sprung < 5; sprung++) {
    if (!o.fest || sprung) await oeffentlich(u.hostname, signal);
    const r = await fetch(u, { headers: { "user-agent": UA, accept: o.accept, "accept-language": "de-DE,de;q=0.9,en;q=0.8" }, redirect: "manual", signal });
    const weiter = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
    if (weiter || !r.ok || !r.body) { await r.body?.cancel().catch(() => {}); if (!weiter) throw new Fehler(r.ok ? "leere Antwort" : httpText(r.status), r.status); u = pruefe(weiter, u.href); continue; }
    const teile: Uint8Array[] = [], l = r.body.getReader(), d = new TextDecoder("latin1"); let n = 0, rest = "", genug = false;
    while (!genug) {
      const { done, value } = await l.read(); if (done) break;
      teile.push(value); n += value.length; genug = n >= o.max;
      if (o.kopf) { const s = rest + d.decode(value); if (/<\/head/i.test(s)) genug = true; rest = s.slice(-8); }
    }
    if (genug) await l.cancel().catch(() => {});
    const b = new Uint8Array(n); let p = 0; for (const t of teile) { b.set(t, p); p += t.length; }
    return { b, typ: r.headers.get("content-type") || "", url: u.href, gekuerzt: genug };
  }
  throw new Fehler("zu viele Weiterleitungen");
}

/* ---------- Text: Kodierung, Zeichen, ein Satz, Datum, Adresse ---------- */
const lies = (b: Uint8Array, name: string) => new TextDecoder(name).decode(b);
export function dekodiere(b: Uint8Array, typ = "") {       // Angabe und Inhalt passen oft nicht zusammen: erst schauen, was die Bytes sagen
  if ((b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0x3c && b[1] === 0)) return lies(b, "utf-16le");
  if ((b[0] === 0xfe && b[1] === 0xff) || (b[0] === 0 && b[1] === 0x3c)) return lies(b, "utf-16be");
  const u = lies(b, "utf-8"); if (!u.includes("\ufffd")) return u;
  const kaputt = u.split("\ufffd").length - 1, gut = (u.match(/[\u0080-\ufffc]/g) || []).length; if (gut > kaputt * 4) return u.replaceAll("\ufffd", "");
  const kopf = lies(b.subarray(0, 1024), "latin1"), name = (typ.match(/charset\s*=\s*["']?([\w-]+)/i) || kopf.match(/(?:encoding|charset)\s*=\s*["']?([\w-]+)/i) || [])[1] || "";
  try { return lies(b, /^(utf-?8)?$/i.test(name) ? "windows-1252" : name); } catch { return lies(b, "windows-1252"); }
}
const ZEICHEN: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ndash: "–", mdash: "—", hellip: "…", bdquo: "„", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", sbquo: "‚", euro: "€", bull: "•", trade: "™", scaron: "š", Scaron: "Š", oelig: "œ", OElig: "Œ", lsaquo: "‹", rsaquo: "›", thinsp: " ", ensp: " ", emsp: " ", zwnj: "", zwj: "" };
"nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml".split(" ").forEach((n, i) => (ZEICHEN[n] = String.fromCharCode(160 + i)));
const zeichen = (s: string) => !s.includes("&") ? s : s.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z][a-z\d]{1,9});/gi, (ganz, n: string) => {
  if (n[0] !== "#") return Object.hasOwn(ZEICHEN, n) ? ZEICHEN[n] : ganz;
  const c = /^#x/i.test(n) ? parseInt(n.slice(2), 16) : +n.slice(1);
  return c >= 128 && c < 160 ? lies(new Uint8Array([c]), "windows-1252") : c > 31 && c < 0x110000 && (c < 0xd800 || c > 0xdfff) ? String.fromCodePoint(c) : " ";
});
const ohneTags = (s: string) => s.replace(/<(script|style)\b[^]*?<\/\1\s*>/gi, " ").replace(/<!--[^]*?-->/g, " ").replace(/<\/?[a-z][^>]*>/gi, " ");
export const klar = (s: string) => ohneTags(zeichen(zeichen(ohneTags(s)))).replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe0f\ufeff]|[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}]/gu, "")
  .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "").replace(/[\u0000-\u001f\u007f-\u009f\s]+/g, " ").replace(/ ([,.;!?])(?= |$)/g, "$1").trim();        // halbe Zeichen nimmt die Datenbank nicht an
const klein = (s: string) => !/\p{Lu}/u.test(s);           // designboom schreibt alles klein
const gross = (s: string) => klein(s) ? s.replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : s;
const kuerze = (s: string, n: number) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$|[\ud800-\udbff]$/, "").replace(/[\s,;:–—-]+$/, "") + " …";
const KUERZEL = /(^|[\s(„"])(\p{L}|z\. ?b|d\. ?h|u\. ?a|o\. ?ä|dr|prof|st|str|nr|no|ca|bzw|inkl|evtl|ggf|mio|mrd|abs|art|usw|etc|mr|mrs|ms|vs|inc|ltd|jr|sr|u\.s|u\.k|\d{1,2})$/iu;
const ANHANG = /\s*(\[\s*(…|\.{3}|read more|weiterlesen)\s*\]|\((…|\.{3})\)|weiterlesen|read (more|the full (story|article))|continue reading)[\s.…»›→]*$/i;
export function satz(text: string, titel = "") {           // höchstens ein Satz, ohne „The post … appeared first on …“
  let s = text.replace(/\s*\b(The post|Der Beitrag|Der Artikel)\b.{0,400}?(appeared first on|first appeared on|erschien zuerst auf).*$/i, "").replace(ANHANG, "").replace(/^\d{1,2}\.\d{1,2}\.\d{4}\s+/, "").trim();
  if (titel && s.toLowerCase().startsWith(titel.toLowerCase())) s = s.slice(titel.length).replace(/^[\s.:–—|-]+/, "");
  for (const m of s.matchAll(klein(s) ? /\.(?=\s+\p{L})/gu : /[.!?…]["“”»’)]?(?=\s+["„“»‚(]?[\p{Lu}\d])/gu)) { const vor = s.slice(0, m.index); if (vor.length > 30 && !(m[0][0] === "." && KUERZEL.test(vor))) { s = s.slice(0, m.index + m[0].length); break; } }
  return s.length < 25 || GRUSS.test(s) ? "" : gross(kuerze(s, SATZ));
}
const MONAT = "jan feb mar apr may jun jul aug sep oct nov dec".split(" "), monat = (s: string) => MONAT.indexOf(s.slice(0, 3).toLowerCase());
export function zeitpunkt(s: string) {                     // 0 = kein lesbares Datum; ein Tag ohne Uhrzeit gilt ab 12 Uhr
  const t = klar(s).replace(/^[^\w]+/, "").replace(/ (MEZ|CET)$/, " +0100").replace(/ (MESZ|CEST)$/, " +0200"); let m = t.match(/^(\d{4})-(\d\d)-(\d\d)$/); if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], 12);
  m = t.match(/^([a-z]{3,9})\.? (\d{1,2}) ?,? ?(\d{4})$/i); if (m && monat(m[1]) >= 0) return Date.UTC(+m[3], monat(m[1]), +m[2], 12);
  m = t.match(/^(\d{1,2}) ([a-z]{3,9})\.?,? (\d{4})$/i); if (m && monat(m[2]) >= 0) return Date.UTC(+m[3], monat(m[2]), +m[1], 12);
  return Date.parse(/([+-]\d\d:?\d\d|[a-z])$/i.test(t) ? t : t + "Z") || Date.parse(t) || 0;
}
const TAG_DE = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric" }), UHR_DE = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" });
export const tagDe = (ms: number) => TAG_DE.format(ms);
export function sauber(adresse: string) {                  // Werbe-Anhängsel weg
  const u = pruefe(adresse); u.hash = "";
  for (const [k, v] of [...u.searchParams]) if (/^(utm_\w+|at_\w+|maca|traffic_source|fbclid|gclid|mc_[ce]id|wt_\w+|cmpid|xtor|igshid|si)$/i.test(k) || (/^(r|ref|source|src|from|via)$/i.test(k) && /rss|feed/i.test(v))) u.searchParams.delete(k);
  return u.href;
}
export function schluessel(adresse: string) {              // gleiche Meldung trotz www, http, Schrägstrich und Anhängsel
  try { const u = new URL(sauber(adresse)), w = u.pathname.replace(/\/+$/, "").toLowerCase(), name = w.split("/").pop() || ""; return u.hostname.replace(/^(www|m|amp)\./, "") + w + (/[-_].*[-_]|\d{4}/.test(name) ? "" : u.search); } catch { return String(adresse); }
}

/* ---------- Feeds lesen: RSS 2.0, RDF und Atom, auch wenn das XML kaputt ist ---------- */
type Bild = { u: string; w: number };                      // w: Breite, bei Bildern ohne Angabe geschätzt
type Roh = { titel: string; link: string; guid: string; zeit: string; geaendert: string; text: string; inhalt: string; worte: string[]; bilder: Bild[] };
type Attr = Record<string, string>;
const BILD_DATEI = /\.(jpe?g|png|webp|avif)(\?|$)/i, KURZ = /^(title|link|guid|id|pubdate|published|updated|dc:date|category)$/;
function tagEnde(x: string, a: number) {                   // das > am Ende eines Tags, nicht das in einem Attribut
  const g = x.indexOf(">", a); if (g < 0 || !/["']/.test(x.slice(a, g))) return g;
  let q = ""; for (let k = a; k < x.length && k < a + 8000; k++) { const c = x[k]; if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === ">") return k; }
  return g;
}
const attribute = (s: string) => { const o: Attr = {}; for (const m of s.matchAll(/(?<![\w:.-])([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) o[m[1].toLowerCase()] ??= zeichen(m[2] ?? m[3] ?? m[4] ?? ""); return o; };
function bilder(html: string) {                            // das erste echte Bild im Text ist das Titelbild, mit allen Größen aus srcset
  const L: Bild[] = [];
  for (const m of html.matchAll(/<img\b/gi)) {
    const a = attribute(html.slice(m.index, tagEnde(html, m.index) + 1)), w = parseInt(a.width) || 0; if (w && w < 120) continue;
    if (a.src && !a.src.startsWith("data:")) L.push({ u: a.src, w: w || 700 });
    for (const t of (a.srcset || a["data-srcset"] || "").split(/,\s+/)) { const k = t.trim().match(/^(\S+)\s+(\d+)w$/); if (k) L.push({ u: k[1], w: +k[2] }); }
    if (L.length) break;
  }
  return L;
}
export function leseFeed(x: string) {
  const aus: Roh[] = []; let E: Roh | null = null, feld = "", attr: Attr = {}, buf = "", i = 0;
  const text = (s: string, roh: boolean) => { if (E && feld && buf.length < 20000) buf += roh ? s.slice(0, 20000) : zeichen(s.slice(0, 20000)); };
  const ablegen = (n: string, a: Attr, t: string) => {
    if (!E) return;
    if (n === "title") E.titel ||= t;
    else if (n === "link") { const h = (a.href || t).trim(); if (h && (a.rel || "alternate") === "alternate") E.link ||= h; }
    else if (n === "guid" || n === "id") { if (/^\s*https?:/i.test(t) && a.ispermalink !== "false") E.guid = t.trim(); }
    else if (/^(pubdate|published|dc:date|date|dcterms:created)$/.test(n)) E.zeit ||= t;
    else if (n === "updated") E.geaendert ||= t;
    else if (n === "description" || n === "summary") { E.text ||= t; E.bilder.push(...bilder(t)); }
    else if (n === "content:encoded" || n === "content") { E.inhalt ||= t; E.bilder.push(...bilder(t)); }
    else if ((n === "category" || n === "dc:subject") && E.worte.length < 30) { const w = klar(a.term || a.label || t); if (w) E.worte.push(w); }
  };
  const medien = (n: string, a: Attr) => {
    const u = a.url || a.href || "", w = parseInt(a.width) || 0, bild = /^image\//.test(a.type || "") || (!a.type && BILD_DATEI.test(u)); if (!E || !u) return;
    if (n === "media:content" && (bild || a.medium === "image" || (!a.medium && !a.type))) E.bilder.push({ u, w: w || 802 });
    else if (n === "enclosure" && bild) E.bilder.push({ u, w: 801 }); else if (n === "media:thumbnail") E.bilder.push({ u, w: w || 600 }); else if (n === "itunes:image") E.bilder.push({ u, w: 500 });
  };
  const feldEnde = () => { if (feld) ablegen(feld, attr, buf); feld = ""; buf = ""; };
  const ende = () => { feldEnde(); if (E) aus.push(E); E = null; };
  for (let n = 0; i < x.length && aus.length < 300 && n < 60000; n++) {
    const a = x.indexOf("<", i); if (a < 0) break;
    if (a > i) text(x.slice(i, a), false);
    if (x.startsWith("<![CDATA[", a)) { const e = x.indexOf("]]>", a); text(x.slice(a + 9, e < 0 ? x.length : e), true); i = e < 0 ? x.length : e + 3; continue; }
    if (x.startsWith("<!--", a)) { const e = x.indexOf("-->", a); i = e < 0 ? x.length : e + 3; continue; }
    const k = /^<(\/?)([A-Za-z_][\w:.-]*)/.exec(x.slice(a, a + 80));
    if (!k && x[a + 1] !== "?" && x[a + 1] !== "!") { text("<", true); i = a + 1; continue; }             // ein loses < im Text
    const z = tagEnde(x, a); if (z < 0) break;
    i = z + 1; if (!k) continue;
    const name = k[2].toLowerCase();
    if (name === "item" || name === "entry") { ende(); if (!k[1]) E = { titel: "", link: "", guid: "", zeit: "", geaendert: "", text: "", inhalt: "", worte: [], bilder: [] }; continue; }
    if (!E) continue;
    if (k[1]) { if (name === feld) feldEnde(); continue; }
    if (feld && KURZ.test(feld) && (KURZ.test(name) || name === "description")) feldEnde();                // vergessenes </title> oder </link>
    const at = attribute(x.slice(a, z)); medien(name, at);
    if (feld) { if (name === "img") (E as Roh).bilder.push(...bilder(x.slice(a, z + 1))); continue; }
    if (x[z - 1] === "/") ablegen(name, at, ""); else { feld = name; attr = at; }
  }
  ende();
  return aus;
}
function bildUrl(u: string, basis: string, q?: Quelle) {
  try {
    const b = pruefe(q?.bild ? u.replace(q.bild[0], q.bild[1]) : u, basis); b.protocol = "https:";
    if (b.pathname.length < 5 || b.href.length > 900 || /\.svg$|gravatar\.com|doubleclick|feedburner|\/pixel|spacer|1x1/i.test(b.href)) return "";
    return b.href.replace(/[()']/g, (c) => "%" + c.charCodeAt(0).toString(16));                            // Klammern stören in background-image:url(…)
  } catch { return ""; }
}

const rang = (b: Bild) => (b.w >= 1000 ? 9000 - b.w : b.w);    // am liebsten knapp über 1000 px breit, sonst das größte
const titelbild = (r: Roh, url: string, q: Quelle) => r.bilder.sort((a, b) => rang(b) - rang(a)).map((b) => bildUrl(b.u, url, q)).find(Boolean) || "";

/* ---------- Eintrag im Format von news/feed ---------- */
export type Eintrag = { t: string; q: string; url: string; fach: string; prio: number; tabs: string[]; warum: string; datum: string; at: number; img: string; z: string };
const dauer = (f: string) => (ALTER[f] || 7) * TAG;
function reiter(e: Eintrag, jetzt: number) {
  const a = jetzt - e.at, t: string[] = [];
  if (a < TAG) t.push("heute");
  if (a < 7 * TAG) t.push("woche");
  if (a < STD) t.push("stunde");
  if (e.fach === "Gründung & Recht") t.push("recht");
  if (e.fach === "Wettbewerb") t.push("wettbewerbe");
  if (["Architektur", "Fotografie", "Wettbewerb"].includes(e.fach) && GEWINNER.test(e.t)) t.push("gewinner");
  return [...t, MARKE];
}
export function eintragAus(r: Roh, q: Quelle, platz: number, jetzt: number, fokus: Projekt[]): Eintrag | null {
  const zeit = zeitpunkt(r.zeit || r.geaendert), at = Math.min(zeit, jetzt), titel = gross(klar(r.titel.slice(0, 600)));
  if (!zeit || zeit > jetzt + TAG || jetzt - at > 30 * TAG || titel.length < 6) return null;
  let url = ""; try { url = sauber(new URL(r.link || r.guid, q.u).href); } catch { return null; }
  const worte = r.worte.join(", "), pruef = `${titel}, ${worte}, ${url}`;
  if (new URL(url).pathname.length < 2 || GRUSS.test(titel) || NIE.test(titel) || (q.f !== "Welt" && WERBUNG.test(`${titel}, ${worte}`)) || q.nicht?.test(pruef) || (q.nur && !q.nur.test(pruef))) return null;
  // Dezeen und designboom mischen Bauten mit Möbeln und Kunst. designboom nennt die Rubrik zuerst.
  const bau = q.n === "designboom" ? /^architecture/i.test(r.worte[0] || "") : q.n !== "Dezeen" || /archite|interior|hous|landscape|urban/i.test(worte), fach = bau ? q.f : "Design & Technik";
  if (jetzt - at > dauer(fach)) return null;
  const text = klar(r.text.slice(0, 6000)), e: Eintrag = { t: kuerze(titel, 150), q: q.q || q.n, url, fach, prio: 3, tabs: [], warum: "", datum: tagDe(at), at, img: titelbild(r, url, q), z: satz(text, titel) };
  if (!einordnen(e, worte, platz, fokus, fach === "Wettbewerb" ? text + " " + klar(r.inhalt) : "")) return null;
  e.tabs = reiter(e, jetzt); return e;
}

/* ---------- Einsortieren ---------- */
export type Stand = { q: Quelle; liste: Eintrag[]; fehler: string; warnung: string };
const eigen = (i: any) => Array.isArray(i?.tabs) && i.tabs.includes(MARKE);
const woerter = (t: string) => new Set(String(t || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3));
const aehnlich = (a: Set<string>, b: Set<string>) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n > 2 && n / Math.min(a.size, b.size) >= 0.75; };
const vorbei = (e: Eintrag, jetzt: number) => { const m = e.fach === "Wettbewerb" && String(e.warum).match(/Abgabe bis (\d\d)\.(\d\d)\.(\d{4})/); return !!m && Date.UTC(+m[3], +m[2] - 1, +m[1] + 1) < jetzt; };
const und = (n: string[]) => n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " und " + n[n.length - 1];
export function waehle(alt: any[], frisch: Eintrag[], jetzt: number) {
  const fremd = alt.filter((i) => !eigen(i)), schon = new Set(fremd.map((i) => schluessel(i?.url || ""))), titel = fremd.map((i) => woerter(i?.t)), K = new Map<string, Eintrag>();
  for (const e of [...alt.filter(eigen), ...frisch] as Eintrag[]) { const k = schluessel(e.url); if (!schon.has(k) && !K.has(k) && jetzt - e.at <= dauer(e.fach) && !vorbei(e, jetzt)) K.set(k, e); }   // was schon drin steht, behält seinen Text
  const wert = (e: Eintrag) => e.at + (3 - e.prio) * dauer(e.fach) / 5 + (e.img ? 3 * STD : 0), reihe = [...K.values()].sort((a, b) => wert(b) - wert(a));
  const jeFach: Record<string, number> = {}, jeQuelle: Record<string, number> = {}, drin = new Set<Eintrag>();
  for (const runde of [1, 2]) for (const e of reihe) {      // erst aus jeder Quelle das Beste, dann auffüllen
    const qf = e.q + e.fach, f = jeFach[e.fach] || 0, n = jeQuelle[qf] || 0, w = woerter(e.t);
    if (drin.has(e) || (runde === 1 && n) || f >= (JE_FACH[e.fach] || 6) || n >= (QUELLEN.find((q) => (q.q || q.n) === e.q)?.max || 3) || titel.some((t) => aehnlich(t, w))) continue;
    drin.add(e); titel.push(w); jeFach[e.fach] = f + 1; jeQuelle[qf] = n + 1;
  }
  const aus = [...drin].sort((a, b) => b.at - a.at).map((e) => ({ ...e, tabs: reiter(e, jetzt) })), eins: Record<string, number> = {};
  for (const e of aus) if (e.prio === 1 && (eins[e.fach] = (eins[e.fach] || 0) + 1) > 2) e.prio = 2;       // höchstens zwei große Karten je Fach
  return aus;
}
export function mische(alt: any, S: Stand[], jetzt: number) {
  const items: any[] = alt.items || [], ausfall = S.filter((s) => s.q.f === "Welt" && !s.q.ersatz && !s.liste.length), ersatz = S.filter((s) => s.q.ersatz && s.liste.length);
  const mein = waehle(items, S.filter((s) => !s.q.ersatz || ausfall.length).flatMap((s) => s.liste), jetzt), vorher = new Set(items.map((i) => schluessel(i?.url || ""))), neu = mein.filter((e) => !vorher.has(schluessel(e.url)));
  const quellen: any[] = (alt.quellen || []).map((q: any) => ({ ...q }));
  for (const s of S) {                                      // st wie bisher, dazu Feed-Adresse (v434), Zeit des Versuchs, Grund und seit wann es klemmt
    let z = quellen.find((q) => q.n === s.q.n); if (!z) quellen.push(z = { n: s.q.n, u: s.q.u, f: s.q.f });
    Object.assign(z, { st: s.fehler ? "nicht erreichbar" : "gelesen", rss: s.q.rss, at: jetzt });
    if (s.fehler || s.warnung) z.fehler = s.fehler || s.warnung; else delete z.fehler;
    if (s.fehler) z.seit ||= jetzt; else delete z.seit;
  }
  const stumm = S.filter((s) => s.fehler && !ausfall.includes(s)).map((s) => s.q.n);
  const zeile = `Feeds ${tagDe(jetzt).slice(0, 6)}, ${UHR_DE.format(jetzt)}: ${neu.length > 1 ? neu.length + " neue Meldungen" : neu.length ? "1 neue Meldung" : "nichts Neues"}.`
    + (ausfall.length ? ` ${und(ausfall.map((s) => s.q.n))} ${ausfall.every((s) => s.fehler) ? "nicht erreichbar" : "ohne Meldungen"}${ersatz.length ? `, dafür ${und(ersatz.map((s) => s.q.n))}` : ""}.` : "")
    + (stumm.length ? ` Nicht lesbar: ${und(stumm.length > 5 ? [...stumm.slice(0, 4), stumm.length - 4 + " weitere"] : stumm)}.` : "");
  const feed = { ...alt, ts: Math.max(jetzt, Number(alt.ts) || 0), items: [...items.filter((i) => !eigen(i)), ...mein], quellen, hinweis: (String(alt.hinweis || "").replace(/\s*Feeds \d\d\.\d\d\., \d\d:\d\d:[^]*$/, "") + " " + zeile).trim() };
  const kern = (f: any) => JSON.stringify([f.items, (f.quellen || []).map((q: any) => [q.n, q.st, q.fehler])]);
  return { feed, neu, anders: kern(feed) !== kern(alt) };
}

/* ---------- Artikelseite: nur die Angaben im Kopf (og:title, og:image …), nie der Text ---------- */
export async function seite(adresse: string): Promise<Seite> {
  const r = await laden(adresse, { max: SEITE_MAX, accept: "text/html,application/xhtml+xml", kopf: true }); if (r.typ && !/html|xml/i.test(r.typ)) throw new Fehler("Das ist keine Artikelseite");
  const h = dekodiere(r.b, r.typ), M: Attr = {};
  for (const m of h.matchAll(/<meta\b/gi)) { const a = attribute(h.slice(m.index, tagEnde(h, m.index) + 1)), n = (a.property || a.name || a.itemprop || "").toLowerCase(); if (n && a.content) M[n] ??= a.content; }
  return {
    url: r.url, titel: klar(M["og:title"] || M["twitter:title"] || h.match(/<title[^>]*>([^<]{3,400})/i)?.[1] || ""), text: klar(M["og:description"] || M.description || M["twitter:description"] || ""), name: klar(M["og:site_name"] || "").slice(0, 60),
    worte: klar([M["article:section"], M.keywords, M.news_keywords].filter(Boolean).join(", ")).slice(0, 400), zeit: zeitpunkt(M["article:published_time"] || M.datepublished || M.date || h.match(/"datePublished"\s*:\s*"([^"]{8,40})"/)?.[1] || ""),
    img: bildUrl(M["og:image:secure_url"] || M["og:image"] || M["og:image:url"] || M["twitter:image"] || "", r.url),
  };
}

/* ---------- Datenbank: nur lesen, was gebraucht wird, und nur news/feed schreiben ---------- */
async function db(weg: string, init: RequestInit = {}) {
  const r = await fetch(`${PROJEKT}/rest/v1/${weg}`, { ...init, headers: { apikey: DIENST, authorization: "Bearer " + DIENST, "content-type": "application/json", ...(init.headers || {}) }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) { await r.body?.cancel(); throw new Error("Datenbank antwortet mit " + r.status); }
  return await r.json();
}
async function stand() {
  const z: any[] = await db("docs?select=path,data,version&deleted=eq.false&path=in.(news/feed,news/fokus,news/anfrage)"), d = (p: string) => z.find((x) => x.path === p), f = d("news/feed");
  if (!f) throw new Fehler("news/feed fehlt", 404);
  const L = (x: any): any[] => (Array.isArray(x) ? x.filter(Boolean) : []);
  return { feed: { ...f.data, items: L(f.data.items), quellen: L(f.data.quellen) }, version: f.version as number, fokus: L(d("news/fokus")?.data?.projekte) as Projekt[], anfrage: Number(d("news/anfrage")?.data?.ts) || 0 };
}
// Schreibt nur, wenn seit dem Lesen niemand anders geschrieben hat (Claude-Lauf, zweites Gerät). Sonst false: neu lesen, neu mischen.
const schreib = async (feed: any, version: number) => (await db(`docs?path=eq.news/feed&version=eq.${version}&select=version`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ data: feed }) })).length === 1;
const BESETZT = "Der Newsletter wird gerade von jemand anderem geschrieben, bitte gleich nochmal";
async function jeweils<T>(L: T[], n: number, f: (x: T) => Promise<unknown>) { const w = [...L]; await Promise.all(Array.from({ length: n }, async () => { while (w.length) await f(w.shift()!); })); }

/* ---------- op=holen ---------- */
let zuletzt = 0;
async function ladeFeed(q: Quelle) {
  const r = await laden(q.rss, { max: FEED_MAX, accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.1", fest: true }), x = dekodiere(r.b, r.typ), roh = leseFeed(x);
  if (r.gekuerzt) roh.pop();                                // der letzte Eintrag ist abgeschnitten
  if (!roh.length) throw new Fehler(!x.trim() ? "leere Antwort" : /<(rss|feed|rdf:RDF)\b/i.test(x.slice(0, 5000)) ? "Feed ist leer" : "das ist kein Feed");
  return roh;
}
async function holeQuelle(q: Quelle, jetzt: number, fokus: Projekt[]) {
  const s: Stand = { q, liste: [], fehler: "", warnung: "" };
  for (let mal = 1; mal < 3; mal++) try {                   // zweiter Versuch nach Zeitüberschreitung oder Störung: manche Feeds werden erst beim ersten Aufruf gebaut
    s.fehler = ""; s.liste = [];
    const roh = await ladeFeed(q), neueste = Math.max(...roh.map((e) => zeitpunkt(e.zeit || e.geaendert)));
    if (!neueste) throw new Fehler("Feed ohne Datum");
    if (jetzt - neueste > 45 * TAG) s.warnung = "nichts Neues seit " + tagDe(neueste);
    for (const e of roh) { const f = eintragAus(e, q, s.liste.length, jetzt, fokus); if (f) s.liste.push(f); }
    break;
  } catch (e) {
    s.fehler = grund(e); if (e instanceof Fehler && e.status < 500) break;
    if (e instanceof Fehler) await new Promise((r) => setTimeout(r, 1500)); else console.warn("newsfeed", q.n, (e as Error)?.name, (e as Error)?.message);
  }
  return s;
}
async function holen(o: { neu?: boolean; trocken?: boolean }) {
  const jetzt = Date.now(); let S = await stand();
  const war = Math.max(zuletzt, ...S.feed.quellen.map((q: any) => (q.rss && Number(q.at)) || 0)); if (!o.trocken && jetzt - war < (o.neu ? PAUSE / 5 : PAUSE)) return { ok: true, gerade: true, ts: S.feed.ts };
  zuletzt = jetzt;
  const fokus = S.fokus.filter((p) => { const m = String(p.bis || "").match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); return p.t && (!m || Date.UTC(+m[3], +m[2] - 1, +m[1] + 1) > jetzt); }), G: Stand[] = [];
  await jeweils(QUELLEN, 10, async (q) => G.push(await holeQuelle(q, jetzt, fokus))); G.sort((a, b) => QUELLEN.indexOf(a.q) - QUELLEN.indexOf(b.q));
  let M = mische(S.feed, G, jetzt); const ohne = M.neu.filter((e) => !e.img || QUELLEN.some((q) => q.seite && (q.q || q.n) === e.q)).slice(0, 20), zu = new Set<string>();
  if (ohne.length) {                                        // Bild fehlt im Feed oder ist winzig: einmal das Titelbild der Artikelseite holen
    await jeweils(ohne, 6, async (e) => {
      const h = new URL(e.url).hostname; if (zu.has(h)) return;
      try { const b = (await seite(e.url)).img; if (b) for (const s of G) for (const x of s.liste) if (x.url === e.url) x.img = b; } catch (f) { if (f instanceof Fehler) zu.add(h); }
    });
    M = mische(S.feed, G, jetzt);
  }
  for (let mal = 0; mal < 4; mal++) {
    if (mal) { S = await stand(); M = mische(S.feed, G, jetzt); }
    const quellen = G.map((s) => ({ n: s.q.n, st: s.fehler ? "nicht erreichbar" : "gelesen", passend: s.liste.length, ...(s.fehler || s.warnung ? { fehler: s.fehler || s.warnung } : {}) }));
    const bericht = { ok: true, neu: M.neu.length, gesamt: M.feed.items.length, hinweis: M.feed.hinweis, ms: Date.now() - jetzt, quellen };
    if (o.trocken) return { ...bericht, trocken: true, feed: M.feed };
    if (!M.anders && S.anfrage <= (S.feed.ts || 0) && jetzt - (S.feed.ts || 0) < 3 * STD) return { ...bericht, unveraendert: true };
    if (await schreib(M.feed, S.version)) return bericht;
  }
  throw new Fehler(BESETZT, 409);
}

/* ---------- op=link: eingefügter Link wird ein Eintrag (v432) ---------- */
const FACH_WORT: [string, RegExp][] = [
  ["Gründung & Recht", /online-?h[aä]nd(el|ler)|kleinunternehm|verpackungs|abmahn|umsatzsteuer|gewerbe|\bgpsr\b|\blucid\b/i], ["Wettbewerb", /architekturwettbewerb|architecture competition|open call|call for entries/i], ["Fotografie", /fotograf|photograph|kamera|camera|objektiv|\blens\b/i],
  ["Architektur", /archite[ck]t|geb[aä]ude|building|fassade|fa[cç]ade|städtebau|\bhouse\b|museum|pavil/i], ["Design & Technik", /design|3d[- ]?(druck|print)|robot|techni[ck]|technolog|software|\bki\b|\bai\b/i], ["Welt", /politi[ck]|regierung|government|ukraine|minister|präsident|president|krieg|\bwar\b/i],
];
function ausAdresse(adresse: string) {                      // /news/2026/12/neues-haus-in-ulm-12345.html → „Neues haus in ulm“
  let teile: string[]; try { teile = decodeURIComponent(new URL(adresse).pathname).split("/"); } catch { return ""; }
  const s = teile.map((t) => t.replace(/\.\w{2,5}$/, "").replace(/-a?-?[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, "").replace(/([-_](\d{3,}|id\d+))+$/i, "").replace(/[-_+\s]+/g, " ").trim()).sort((a, b) => b.split(" ").length - a.split(" ").length)[0] || "";
  return s.split(" ").length < 3 ? "" : gross(klar(s));
}
type Seite = { url: string; titel: string; text: string; worte: string; name: string; zeit: number; img: string };
async function ausFeed(url: string, host: string): Promise<Seite | null> {     // manche Seiten sind gesperrt, ihr Feed nicht (Dezeen)
  for (const q of QUELLEN.filter((x) => hostVon(x.u) === host)) try {
    const r = (await ladeFeed(q)).find((e) => schluessel(e.link || e.guid) === schluessel(url));
    if (r) return { url, titel: klar(r.titel), text: klar(r.text.slice(0, 6000)), worte: r.worte.join(", "), name: q.q || q.n, zeit: zeitpunkt(r.zeit || r.geaendert), img: titelbild(r, url, q) };
  } catch { /* dann ohne */ }
  return null;
}
const hostVon = (a: string) => { try { return new URL(a).hostname.replace(/^www\./, ""); } catch { return ""; } };
async function link(b: any) {
  const roh = String(b.url || "").trim(), ziel = sauber(roh.match(/https?:\/\/[^\s<>"]+/i)?.[0] || (/^[\w-]+(\.[\w-]+)+\//.test(roh) ? "https://" + roh : roh)), jetzt = Date.now(), selbst = klar(String(b.titel || "")).slice(0, 200), finde = (L: any[], u: string) => L.find((i) => schluessel(i?.url || "") === schluessel(u));
  if (new URL(ziel).pathname.length < 2 && !new URL(ziel).search) throw new Fehler("Das ist eine Startseite, bitte den Link zum Artikel nehmen");
  let S = await stand(), s: Seite | null = null, ohne = "", e: Eintrag | null = null;
  if (!finde(S.feed.items, ziel)) {
    try { s = await seite(ziel); } catch (f) {               // gesperrt, gestört oder zu langsam: aus dem Feed, sonst Titel aus der Adresse
      if (f instanceof Fehler && !([401, 402, 403, 429, 451].includes(f.status) || f.status >= 500)) throw f;
      s = await ausFeed(ziel, hostVon(ziel)); if (!s) ohne = grund(f);
    }
    const url = s ? sauber(s.url) : ziel, host = hostVon(url), Q = [...S.feed.quellen, ...QUELLEN].find((q: any) => hostVon(q.u) === host), name = klar(String(Q?.n || s?.name || host));
    const amEnde = new RegExp(`\\s*[|–—•·-]\\s*(${[name, host, host.split(".")[0]].map((x) => x.replace(/[^\p{L}\p{N} ]/gu, ".")).join("|")})\\s*$`, "iu"), titel = selbst || (s?.titel || ausAdresse(ziel)).replace(amEnde, "");
    if (titel.length < 4) return { ok: false, titelFehlt: true, fehler: (ohne ? `Seite nicht lesbar, ${ohne}. ` : "") + "Bitte einen Titel dazu eingeben" };
    const fach = [b.fach, Q?.f].find((f) => FAECHER.includes(f)) || FACH_WORT.find((x) => x[1].test(`${titel} ${s?.worte || ""} ${s?.text || ""}`))?.[0] || "Allgemein";
    e = { t: kuerze(titel, 150), q: kuerze(name, 40), url, fach, prio: 1, tabs: ["heute", "woche", ...(fach === "Gründung & Recht" ? ["recht"] : [])], warum: "Von dir eingefügt.", datum: tagDe(Math.min(s?.zeit || jetzt, jetzt)), at: jetzt, img: s?.img || "", z: satz(s?.text || "", titel) };
  }
  for (let mal = 0; mal < 4; mal++) {
    if (mal) S = await stand();
    const items: any[] = S.feed.items, da = finde(items, e?.url || ziel); if (da && !eigen(da)) return { ok: true, schon: true, eintrag: da };
    // steht die Meldung schon als Feed-Eintrag da, wird sie pofs Eintrag und bleibt damit
    const neu = da ? { ...da, prio: 1, at: jetzt, warum: "Von dir eingefügt.", tabs: ["heute", "woche", ...da.tabs.filter((t: string) => !["heute", "woche", "stunde", MARKE].includes(t))] } : e;
    if (!neu) throw new Fehler(BESETZT, 409);                // eben noch da, jetzt weg: nochmal versuchen lassen
    if (await schreib({ ...S.feed, items: [neu, ...items.filter((i) => i !== da)] }, S.version)) return { ok: true, eintrag: neu, ...(ohne ? { ohneSeite: ohne } : {}) };
  }
  throw new Fehler(BESETZT, 409);
}

/* ---------- Zugang ---------- */
async function rolle(k: string) {                            // board kennt Passwort, Sitzungen, Geräte und die Sperre nach zu vielen Versuchen
  if (!k || k.length > 200) return "";
  const r = await fetch(PROJEKT + "/functions/v1/board?op=ping", { method: "POST", headers: { "x-board-key": k, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(10000) });
  if (!r.ok) { await r.body?.cancel(); return ""; }
  return String((await r.json().catch(() => null))?.role || "");
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return j({ ok: false, fehler: "nur POST" }, 405);
  try {
    const wer = await rolle(req.headers.get("x-board-key") || "");
    if (!wer) return j({ ok: false, fehler: "auth" }, 401);
    if (wer !== "pof" && wer !== "claude") return j({ ok: false, fehler: "nur_pof" }, 403);
    const b: any = (await req.json().catch(() => null)) || {}, op = new URL(req.url).searchParams.get("op") || b.op;
    if (op === "holen") return j(await holen({ neu: !!b.neu, trocken: !!b.trocken }));
    if (op === "link") return j(await link(b));
    return j({ ok: false, fehler: "op" }, 400);
  } catch (e) {
    if (e instanceof Fehler) return j({ ok: false, fehler: e.message }, e.status === 409 ? 409 : 422);
    console.error("newsfeed", (e as Error)?.name, (e as Error)?.message);
    return j({ ok: false, fehler: "server" }, 500);
  }
});
