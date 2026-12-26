/*
 * Test für die Funktion newsfeed, ohne Deno und ohne echte Datenbank.
 *   node supabase/functions/newsfeed/test.mjs                          alle Prüfungen offline (etwa 5 s), Exit-Code 1 bei einem Fehler
 *   node supabase/functions/newsfeed/test.mjs echt alt.json neu.json   echte Feeds, Datenbank im Speicher: alt.json = docs news/feed, neu.json = Ergebnis
 * Braucht Node ab 22.18 (liest index.ts direkt). Deno, Datenbank und die Funktion board werden nachgestellt. Geschrieben wird nur in den Speicher.
 */
import assert from 'node:assert/strict';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import http from 'node:http';

const P = 'https://projekt.beispiel.de', DIENST = 'geheimer-dienst-schluessel', STD = 36e5, TAG = 24 * STD;
const echt = process.argv[2] === 'echt', netz = globalThis.fetch, uhr = Date.now, frist = AbortSignal.timeout.bind(AbortSignal);
let H, M, DB, ROLLE, WEB, IP, abrufe, schreiben, vorSchreiben, versatz = 0, lauf = 0;

/* ---------- Nachgestellte Umgebung ---------- */
globalThis.Deno = {
  env: { get: k => ({ SUPABASE_URL: P, SUPABASE_SERVICE_ROLE_KEY: DIENST })[k] },
  serve: h => { H = h; },
  resolveDns: async (h, t) => echt ? (t === 'A' ? dns.resolve4(h) : dns.resolve6(h)) : (IP[h] || (IP['*'] ? [IP['*']] : [])).filter(i => i.includes(':') === (t === 'AAAA')),
};
Date.now = () => uhr() + versatz;
if (!echt) AbortSignal.timeout = ms => frist(ms / 20);                         // 8 s werden 0,4 s
const server = http.createServer((req, res) => {
  const a = WEB[decodeURIComponent(req.url.slice(1))]; if (a === undefined) { res.writeHead(404); return res.end(); }
  if (typeof a === 'function') return a(res, req);
  res.writeHead(200, { 'content-type': 'application/rss+xml; charset=utf-8' }); res.end(a);
});
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.href || u);
  if (s.startsWith(P + '/functions/v1/board?op=ping')) { const r = ROLLE[o.headers['x-board-key']]; return r ? Response.json({ ok: true, role: r }) : new Response('{}', { status: 401 }); }
  if (s.startsWith(P + '/rest/v1/docs?')) {
    assert.equal(o.headers.apikey, DIENST); const q = new URL(s).searchParams;
    if (o.method !== 'PATCH') { assert.equal(q.get('path'), 'in.(news/feed,news/fokus,news/anfrage)'); return Response.json(Object.entries(DB).map(([path, d]) => ({ path, ...structuredClone(d) }))); }
    assert.equal(q.get('path'), 'eq.news/feed', 'nur news/feed darf geschrieben werden'); assert.deepEqual(Object.keys(JSON.parse(o.body)), ['data']);
    const vor = vorSchreiben; vorSchreiben = null; vor?.();
    if (q.get('version') !== 'eq.' + DB['news/feed'].version) return Response.json([]);
    assert.ok(o.body.isWellFormed() && !/\\u0000|\\ud[89a-f]/i.test(o.body), 'Postgres nimmt keine halben Zeichen');
    DB['news/feed'] = { data: JSON.parse(o.body).data, version: DB['news/feed'].version + 1 }; schreiben++; return Response.json([{ version: DB['news/feed'].version }]);
  }
  assert.ok(!s.startsWith(P), 'unerwarteter Aufruf im eigenen Projekt: ' + s);
  assert.ok(!JSON.stringify(o.headers).includes(DIENST), 'Schlüssel geht nie nach außen'); abrufe.push(s);
  return echt ? netz(u, o) : netz(`http://127.0.0.1:${server.address().port}/${encodeURIComponent(s)}`, o);
};
const claude = (n, x = {}) => ({ t: 'Eintrag von Claude ' + n, q: 'Dezeen', url: `https://www.dezeen.com/2026/12/2${n}/eintrag-von-claude-${n}/`, fach: 'Architektur', prio: 1, tabs: ['heute', 'woche'], warum: 'Für deinen KP: passt.', datum: '24.12.2026', at: 1798199640262 + n, img: 'https://static.dezeen.com/a.jpg', z: 'Von Claude geschrieben.', ...x });
async function frisch(web = {}, feed = {}) {                                   // neue Umgebung, neue Fassung der Funktion (ohne Gedächtnis)
  DB = { 'news/feed': { version: 37, data: { ts: 1798285752088, welt: [{ r: 'Europa', sum: 'Lage.' }], items: [claude(1), claude(2)], hinweis: 'Ausgabe vom 26.12.2026.', quellen: [{ f: 'Architektur', n: 'Dezeen', u: 'https://www.dezeen.com/', st: 'nicht erreichbar' }, { f: 'Welt', n: 'Globe TV', u: 'https://globetv.app', st: 'gelesen' }], ...feed } },
    'news/fokus': { version: 1, data: { projekte: [{ t: 'DC', suche: ['robotische Montage in der Architektur', 'Assembly'] }, { t: 'KP', bis: '1.1.2020', suche: ['Sichtbeton-Fertigteile'] }] } }, 'news/anfrage': { version: 1, data: { ts: 0 } } };
  ROLLE = { p: 'pof', c: 'claude', g: 'gast', m: 'geraet' }; IP = { '*': '93.184.216.34' }; WEB = {}; abrufe = []; schreiben = 0; vorSchreiben = null; versatz = 0;
  M = await import(`./index.ts?${++lauf}`);
  for (const [n, a] of Object.entries(web)) WEB[M.QUELLEN.find(q => q.n === n)?.rss || n] = a;
}
async function ruf(b, k = 'p') { const r = await H(new Request(P + '/functions/v1/newsfeed', { method: 'POST', headers: { 'x-board-key': k, 'content-type': 'application/json' }, body: JSON.stringify(b) })), t = await r.text(); assert.ok(!t.includes(DIENST)); return { s: r.status, ...JSON.parse(t) }; }
const holen = (x = {}) => ruf({ op: 'holen', ...x }), link = (url, x = {}) => ruf({ op: 'link', url, ...x });
const feed = () => DB['news/feed'].data, meine = () => feed().items.filter(i => i.tabs.includes('rss')), quelle = n => feed().quellen.find(q => q.n === n);
const vor = ms => new Date(Date.now() - ms).toUTCString();
const item = (t, u, x = {}) => `<item><title>${t}</title><link>${u}</link><pubDate>${x.zeit ?? vor(x.vor ?? 2 * STD)}</pubDate><description>${x.text ?? ''}</description>${x.mehr ?? ''}</item>`;
const rss = (...i) => `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>Feed</title><link>https://a.de</link>${i.join('')}</channel></rss>`;
const latin1 = s => Buffer.from(s, 'latin1'), mit = (typ, inhalt, status = 200) => res => { res.writeHead(status, { 'content-type': typ }); res.end(inhalt); };

const T = {
  async 'Zugang: nur pof und Claude'() {
    await frisch();
    assert.equal((await ruf({ op: 'holen' }, '')).s, 401); assert.equal((await ruf({ op: 'holen' }, 'falsch')).s, 401); assert.equal((await ruf({ op: 'holen' }, 'g')).s, 403); assert.equal((await ruf({ op: 'link', url: 'https://a.de/b' }, 'm')).s, 403);
    assert.equal((await ruf({ op: 'weg' })).s, 400); assert.equal((await H(new Request(P))).status, 405); assert.equal((await H(new Request(P, { method: 'OPTIONS' }))).headers.get('access-control-allow-headers'), 'content-type, x-board-key');
    assert.equal(abrufe.length + schreiben, 0, 'ohne Zugang kein einziger Abruf');
  },
  async 'Format: gleiche Felder wie bisher, Claudes Einträge unverändert'() {
    await frisch({ ArchDaily: rss(item('Haus aus Holz &amp; Lehm / Büro X', 'https://www.archdaily.com/1/haus-aus-holz-und-lehm?utm_source=rss', { text: '&lt;p&gt;Ein kleines Haus steht am Hang und besteht aus Holz. Der zweite Satz bleibt draußen.&lt;/p&gt;', mehr: '<enclosure url="https://img.de/bild(1).jpg"/><category>Houses</category>' })) });
    const alt = structuredClone(feed()), a = await holen(), e = meine()[0];
    assert.equal(a.ok, true); assert.equal(a.neu, 1); assert.equal(schreiben, 1);
    assert.deepEqual(Object.keys(e).sort(), Object.keys(claude(1)).sort()); assert.deepEqual(feed().items.filter(i => !i.tabs.includes('rss')), alt.items); assert.deepEqual(feed().welt, alt.welt);
    assert.deepEqual({ t: e.t, q: e.q, url: e.url, fach: e.fach, tabs: e.tabs, z: e.z, img: e.img, warum: e.warum }, { t: 'Haus aus Holz & Lehm / Büro X', q: 'ArchDaily', url: 'https://www.archdaily.com/1/haus-aus-holz-und-lehm', fach: 'Architektur', tabs: ['heute', 'woche', 'rss'], z: 'Ein kleines Haus steht am Hang und besteht aus Holz.', img: 'https://img.de/bild%281%29.jpg', warum: 'Holzbau und Lehmbau.' });
    assert.match(e.datum, /^\d\d\.\d\d\.\d{4}$/); assert.ok(e.at <= Date.now() && e.at > Date.now() - 3 * STD); assert.match(feed().hinweis, /^Ausgabe vom 26\.12\.2026\. Feeds \d\d\.\d\d\., \d\d:\d\d: 1 neue Meldung\. tagesschau und DER SPIEGEL nicht erreichbar\. Nicht lesbar: /);
    assert.deepEqual(quelle('Globe TV'), alt.quellen[1]); assert.equal(quelle('ArchDaily').st, 'gelesen'); assert.equal(quelle('ArchDaily').rss, 'https://feeds.feedburner.com/Archdaily');
  },
  async 'Atom und RDF, Bild aus dem Text, Schlagworte'() {
    await frisch({
      'heise Foto': `<feed xmlns="http://www.w3.org/2005/Atom"><title>x</title><entry><title type="html"><![CDATA[Neue Ausstellung &amp; Fotobuch]]></title><link rel="self" href="https://a.de/falsch"/><link href="https://www.heise.de/news/Neue-Ausstellung-1.html"/><summary>Kurz und gut, dieser eine Satz reicht völlig.</summary><content type="html">&lt;img src="/bild.jpg?height=300&amp;amp;q=1" width="640"&gt;</content><published>${new Date(Date.now() - STD * 3).toISOString()}</published></entry></feed>`,
      ArchEyes: `<rdf:RDF xmlns:rdf="r"><channel/><item rdf:about="x"><title>Betonhaus am See von Büro Y</title><link>https://archeyes.com/betonhaus-am-see/</link><dc:date>${new Date(Date.now() - STD).toISOString()}</dc:date><description>&lt;img src="https://a.de/klein.jpg" width="300" srcset="https://a.de/mittel.jpg 1024w, https://a.de/gross.jpg 2400w"&gt;</description></item></rdf:RDF>`,
    });
    await holen(); const [a, b] = ['heise Foto', 'ArchEyes'].map(q => meine().find(e => e.q === q));
    assert.equal(a.t, 'Neue Ausstellung & Fotobuch'); assert.equal(a.url, 'https://www.heise.de/news/Neue-Ausstellung-1.html'); assert.equal(a.img, 'https://www.heise.de/bild.jpg?height=600&q=1'); assert.equal(a.warum, 'Fotobuch und Ausstellung.'); assert.equal(b.img, 'https://a.de/mittel.jpg'); assert.equal(b.warum, 'Beton.');
  },
  async 'Kaputte Feeds: Grund je Quelle, der Rest läuft weiter'() {
    const gut = item('Gute Meldung aus der Fotowelt', 'https://a.de/gute-meldung-aus-der-fotowelt'); let mal = 0;
    await frisch({
      ArchDaily: () => {},                                                      // antwortet nie
      Dezeen: res => { res.writeHead(200); res.write(rss(gut).slice(0, 200)); }, // hört mittendrin auf
      designboom: '', BauNetz: rss(), Stylepark: mit('text/html', '<!doctype html><html><body>Wartung</body></html>'),
      'Archinect / Bustler': res => res.destroy(), 'Architectural Record': mit('text/plain', 'nein', 403), ArchEyes: mit('text/plain', '', 500),
      PetaPixel: res => { res.writeHead(302, { location: 'https://petapixel.com/feed/' }); res.end(); }, Fstoppers: res => { res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' }); res.end(); },
      DPReview: rss('<item><title>Ohne Datum, darum nicht dabei</title><link>https://a.de/x-y-z</link></item>'), 'Digital Camera World': Buffer.from([0, 1, 2, 255, 254, 60, 0, 200]),
      ProfiFoto: rss(item('Uralte Meldung', 'https://a.de/uralte-meldung-x', { vor: 90 * TAG })), photoscala: rss(gut, '<item><title>Abgeschnitt'), 'Kosmo Foto': res => (mal++ ? mit('text/xml', rss(item('Beim zweiten Mal da', 'https://a.de/beim-zweiten-mal')))(res) : mit('text/plain', '', 503)(res)),
    });
    const a = await holen(), G = n => a.quellen.find(q => q.n === n).fehler;
    assert.deepEqual(['ArchDaily', 'Dezeen', 'designboom', 'BauNetz', 'Stylepark', 'Archinect / Bustler', 'Architectural Record', 'ArchEyes', 'PetaPixel', 'Fstoppers', 'DPReview', 'Digital Camera World', 'photoscala', 'Kosmo Foto', 'wortfilter'].map(G),
      ['Zeitüberschreitung (8 s)', 'Zeitüberschreitung (8 s)', 'leere Antwort', 'Feed ist leer', 'das ist kein Feed', 'keine Verbindung', 'gesperrt (403)', 'Störung beim Anbieter (500)', 'zu viele Weiterleitungen', 'Diese Adresse ist nicht erlaubt', 'Feed ohne Datum', 'das ist kein Feed', undefined, undefined, 'gibt es nicht (404)']);
    assert.match(G('ProfiFoto'), /^nichts Neues seit \d\d\.\d\d\.\d{4}$/); assert.equal(quelle('ProfiFoto').st, 'gelesen'); assert.deepEqual(meine().map(e => e.t).sort(), ['Beim zweiten Mal da', 'Gute Meldung aus der Fotowelt']);
    assert.equal(quelle('Dezeen').st, 'nicht erreichbar'); assert.equal(quelle('Dezeen').fehler, 'Zeitüberschreitung (8 s)'); assert.ok(quelle('Dezeen').seit); assert.ok(!abrufe.some(u => u.includes('169.254')));
    WEB[M.QUELLEN.find(q => q.n === 'Dezeen').rss] = rss(gut); versatz = TAG / 24; await holen(); assert.ok(!('fehler' in quelle('Dezeen')) && !('seit' in quelle('Dezeen')) && quelle('Dezeen').st === 'gelesen');
  },
  async 'Kaputtes XML und falsche Kodierung'() {
    const x = t => item(t, 'https://a.de/' + encodeURIComponent(t.slice(0, 12)) + '-lang-genug-1234');
    await frisch({
      photoscala: mit('text/xml; charset=utf-8', latin1(rss(x('Größe zählt: schöne Bögen')))),                  // sagt UTF-8, ist Latin-1
      ProfiFoto: mit('text/xml; charset=ISO-8859-1', Buffer.from(rss(x('Über Käfer und Öfen')))),              // sagt Latin-1, ist UTF-8
      BauNetz: mit('application/xml', latin1(rss(x('Umbau in Köln für Bücher')).replace('UTF-8', 'ISO-8859-1'))), // steht nur im XML-Kopf
      'Kosmo Foto': mit('text/xml', Buffer.from('\ufeff' + rss(x('Räume in UTF-16')), 'utf16le')),
      ArchDaily: rss(`<item><title>Haus & Hof < 100 m² <b>fett</b><link>https://www.archdaily.com/2/haus-und-hof-klein</link><pubDate>${vor(STD)}</pubDate><description>Ohne Ende</description>`, item('Danach geht es weiter', 'https://www.archdaily.com/3/danach-geht-es-weiter')),
      Dezeen: '<!DOCTYPE x [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;&a;">]>' + rss(item('House &b; &#8216;eins&#8217; &#150; &#x1F600; zwei', 'https://www.dezeen.com/2026/12/26/house-eins-zwei/', { mehr: '<category>Architecture</category>' })),
    });
    const a = await holen(), t = meine().map(e => e.t); assert.equal(a.ok, true);
    for (const s of ['Größe zählt: schöne Bögen', 'Über Käfer und Öfen', 'Umbau in Köln für Bücher', 'Räume in UTF-16', 'Haus & Hof < 100 m² fett', 'Danach geht es weiter', 'House &b; ‘eins’ – zwei']) assert.ok(t.includes(s), s + ' fehlt in ' + JSON.stringify(t));
  },
  async 'Nichts Fremdes: kein HTML, kein javascript:, kein halbes Zeichen, Größe begrenzt'() {
    let bytes = 0;
    await frisch({
      ArchDaily: rss(item('&lt;script&gt;alert(1)&lt;/script&gt;Haus mit &lt;img src=x onerror=alert(1)&gt; Trick', 'https://www.archdaily.com/4/haus-mit-trick', { text: '𝗕𝗼𝗹𝗱'.repeat(60) + ' &lt;b onclick="x()"&gt;Text&lt;/b&gt;', mehr: '<enclosure url="javascript:alert(1)//a.jpg" type="image/jpeg"/><media:content url="data:image/png;base64,AAAA" medium="image"/>' }),
        item('Link ist ein Skript', 'javascript:alert(1)'), item('Link ist eine Datei', 'file:///etc/passwd'), item('Link ist die Startseite', 'https://www.archdaily.com/'), item('Frohe Weihnachten wünscht die Redaktion', 'https://www.archdaily.com/5/frohe-weihnachten'), item('Zehn schöne Vasen', 'https://www.archdaily.com/6/zehn-vasen')),
      DPReview: res => { res.writeHead(200, { 'content-type': 'text/xml' }); res.write('<rss><channel>' + item('Erste von unendlich vielen Meldungen', 'https://a.de/erste-von-unendlich-vielen')); const w = () => { while (!res.destroyed && res.write(item('Fuellung ' + bytes, 'https://a.de/fuellung-a-' + bytes, { zeit: vor(40 * TAG), text: 'x'.repeat(5000) }))) bytes += 5000; }; res.on('drain', w); w(); },
    });
    const a = await holen(), e = meine().find(x => x.q === 'ArchDaily'); assert.equal(meine().filter(x => x.q === 'ArchDaily').length, 1); assert.equal(e.t, 'Haus mit Trick'); assert.equal(e.img, ''); assert.ok(e.z.length <= 171 && !/[<>]/.test(e.z)); assert.equal(a.quellen.find(q => q.n === 'DPReview').st, 'gelesen'); assert.ok(bytes < 8e6, 'nach ' + bytes + ' Bytes war Schluss');
  },
  async 'Ersatz: ZDFheute, DW und BBC nur, wenn tagesschau oder SPIEGEL fehlt (v428)'() {
    const ts = item('Regierung beschließt etwas Wichtiges', 'https://www.tagesschau.de/inland/innenpolitik/regierung-100.html'), sp = item('Iran droht mit neuer Eskalation', 'https://www.spiegel.de/ausland/iran-droht-a-1234.html'), zdf = item('Lage in Bolivien spitzt sich zu', 'https://www.zdfheute.de/politik/ausland/bolivien-100.html'), dw = item('Proteste in Bangladesch', 'https://www.dw.com/de/proteste-in-bangladesch/a-80298168?maca=de-rss'), bbc = item('Strikes across Ukraine', 'https://www.bbc.co.uk/news/articles/cqlyyvv34eydo?at_medium=RSS', { mehr: '<media:thumbnail width="240" url="https://ichef.bbci.co.uk/ace/standard/240/a/b.jpg"/>' });
    await frisch({ tagesschau: rss(ts), 'DER SPIEGEL': rss(sp), ZDFheute: rss(zdf), DW: rss(dw), 'BBC News': rss(bbc) }); await holen();
    assert.deepEqual(meine().map(e => e.q).sort(), ['DER SPIEGEL', 'tagesschau']); assert.doesNotMatch(feed().hinweis, /dafür/); assert.deepEqual(meine().map(e => e.warum).sort(), ['Lage in Deutschland.', 'Weltlage, Naher Osten.']);
    await frisch({ tagesschau: mit('text/plain', '', 403), 'DER SPIEGEL': rss(sp), ZDFheute: rss(zdf), DW: rss(dw), 'BBC News': rss(bbc) }); await holen();
    assert.deepEqual(meine().map(e => e.q).sort(), ['BBC News', 'DER SPIEGEL', 'DW', 'ZDFheute']); assert.match(feed().hinweis, / tagesschau nicht erreichbar, dafür ZDFheute, DW und BBC News\./); assert.equal(quelle('tagesschau').fehler, 'gesperrt (403)');
    const b = meine().find(e => e.q === 'BBC News'); assert.equal(b.url, 'https://www.bbc.co.uk/news/articles/cqlyyvv34eydo'); assert.equal(b.img, 'https://ichef.bbci.co.uk/ace/standard/976/a/b.jpg');
  },
  async 'Doppelte, zweiter Lauf, Altern'() {
    const web = { Dezeen: rss(item('Eintrag von Claude 1', 'http://dezeen.com/2026/12/21/eintrag-von-claude-1?utm_source=rss#x'), item('Museum in Ulm wird zur Bibliothek umgebaut', 'https://www.dezeen.com/2026/12/26/museum-ulm/', { mehr: '<category>Architecture</category>' })), ArchDaily: rss(item('Museum in Ulm wird Bibliothek, umgebaut', 'https://www.archdaily.com/9/museum-ulm-bibliothek')), tagesschau: rss(item('Regierung beschließt etwas', 'https://www.tagesschau.de/inland/regierung-beschliesst-100.html')), 'IT-Recht Kanzlei': rss(item('Neue Regeln für Verpackungen', 'https://www.it-recht-kanzlei.de/neue-regeln-verpackungen.html', { mehr: '<category>Verpackungsrecht</category>' })) };
    await frisch(web); assert.equal((await holen()).neu, 3); const alt = structuredClone(feed().items);
    assert.equal((await holen()).gerade, true); versatz = 6 * 6e4; const z = await holen(); assert.equal(z.unveraendert, true); assert.equal(z.neu, 0); assert.equal(schreiben, 1, 'nichts Neues, nichts geschrieben');
    DB['news/anfrage'].data.ts = Date.now() + 1; versatz = 12 * 6e4; await holen(); assert.equal(schreiben, 2, 'Knopf „Neueste suchen“ bekommt immer einen neuen Stand'); assert.match(feed().hinweis, /nichts Neues/); assert.equal(feed().hinweis.match(/Feeds /g).length, 1); assert.deepEqual(feed().items, alt);
    for (const q of M.QUELLEN) delete WEB[q.rss]; versatz = 3 * TAG; await holen(); const m = meine(); assert.equal(m.length, 2, 'Welt nach zwei Tagen weg'); assert.ok(m.every(e => !e.tabs.includes('heute') && e.tabs.includes('woche')));
    versatz = 9 * TAG; await holen(); assert.deepEqual(meine().map(e => [e.fach, e.tabs, e.warum]), [['Gründung & Recht', ['recht', 'rss'], 'Verpackung und LUCID: prüfen, ob es dich betrifft (IHK, Händlerbund).']]); assert.deepEqual(feed().items.slice(0, 2), alt.slice(0, 2));
  },
  async 'Übernimmt Claude einen Eintrag, gehört er Claude'() {
    await frisch({ ArchDaily: rss(item('A house in the woods', 'https://www.archdaily.com/7/a-house-in-the-woods')) }); await holen();
    const e = meine()[0]; Object.assign(e, { t: 'Ein Haus im Wald', z: 'Von Claude.', tabs: ['heute', 'woche'] }); versatz = 30 * TAG; await holen(); assert.equal(meine().length, 0); assert.deepEqual(feed().items.at(-1), e);
  },
  async 'Fokus: Projekt aus news/fokus, abgelaufene zählen nicht'() {
    await frisch({ ArchDaily: rss(item('Robotic Assembly of a Timber Roof', 'https://www.archdaily.com/8/robotic-assembly-timber-roof'), item('Precast concrete tower rises', 'https://www.archdaily.com/9/precast-concrete-tower-rises')) }); await holen();
    assert.deepEqual(meine().map(e => [e.prio, e.warum]).sort(), [[1, 'Für den DC: Roboter, Montage.'], [2, 'Beton und Vorfertigung.']]);
    DB['news/fokus'].data = { projekte: 'kaputt' }; versatz = STD; assert.equal((await holen()).ok, true);
  },
  async 'Schreibt jemand gleichzeitig, geht nichts verloren'() {
    await frisch({ ArchDaily: rss(item('A house in the woods', 'https://www.archdaily.com/7/a-house-in-the-woods')) });
    vorSchreiben = () => { const d = DB['news/feed']; d.version++; d.data.items.unshift(claude(9)); d.data.welt = [{ r: 'USA', sum: 'Neu.' }]; };
    await holen(); assert.equal(schreiben, 1); assert.deepEqual(feed().items.map(i => i.t), ['Eintrag von Claude 9', 'Eintrag von Claude 1', 'Eintrag von Claude 2', 'A house in the woods']); assert.equal(feed().welt[0].r, 'USA');
  },
  async 'Fehlt das Bild im Feed oder ist es winzig, kommt es von der Artikelseite. trocken schreibt nicht'() {
    const u = 'https://www.archdaily.com/7/a-house-in-the-woods'; await frisch({ ArchDaily: rss(item('A house in the woods', u)), [u]: mit('text/html', `<html><head><meta property="og:image" content="/titel.jpg"></head><body>${'x'.repeat(5e5)}`) });
    const a = await holen({ trocken: true }); assert.equal(schreiben, 0); assert.equal(a.feed.items.at(-1).img, 'https://www.archdaily.com/titel.jpg'); assert.equal(feed().ts, 1798285752088);
    const b = n => item('Meldung aus dem BauNetz ' + n, `https://www.baunetz.de/meldungen/Meldungen-Haus_${n}_1048402${n}.html?context=1`, { text: `&lt;img src="https://www.baunetz.de/img/klein${n}.jpeg"&gt;` });
    await frisch({ BauNetz: rss(b(1), item('Ganz anderes Haus am Fluss', 'https://www.baunetz.de/meldungen/Meldungen-Ganz_anderes_10484029.html', { text: '&lt;img src="https://www.baunetz.de/img/klein2.jpeg"&gt;' })), 'https://www.baunetz.de/meldungen/Meldungen-Haus_1_10484021.html?context=1': mit('text/html', '<head><meta property="og:image" content="https://cdn.baunetz.de/gross1.jpeg"></head>') });
    await holen(); assert.deepEqual(meine().map(e => e.img).sort(), ['https://cdn.baunetz.de/gross1.jpeg', 'https://www.baunetz.de/img/klein2.jpeg']);
  },
  async 'Link einfügen (v432)'() {
    const u = 'https://magazin.beispiel.de/kultur/2026/neues-museum-in-ulm-12345.html', kopf = `<!doctype html><head><title>Falsch</title><meta property='og:title' content='Neues Museum in "Ulm" &amp; Umgebung | Das Magazin'><meta content="Das Haus öffnet im Mai. Es kostet viel." property="og:description"><meta property="og:site_name" content="Das Magazin"><meta property="og:image" content="/img/ulm.jpg"><meta property="article:published_time" content="2026-12-20T10:00:00+01:00"></head>`;
    await frisch({ [u]: mit('text/html; charset=utf-8', kopf) }); const a = await link(u + '?utm_source=mail&fbclid=1#oben'), e = a.eintrag;
    assert.deepEqual({ ...e, at: 0 }, { t: 'Neues Museum in "Ulm" & Umgebung', q: 'Das Magazin', url: u, fach: 'Architektur', prio: 1, tabs: ['heute', 'woche'], warum: 'Von dir eingefügt.', datum: '20.12.2026', at: 0, img: 'https://magazin.beispiel.de/img/ulm.jpg', z: '' + e.z });
    assert.equal(e.z, 'Das Haus öffnet im Mai. Es kostet viel.'); assert.deepEqual(feed().items[0], e); assert.equal(feed().items.length, 3); assert.equal(feed().ts, 1798285752088); assert.equal((await link(u)).schon, true); assert.equal((await link('Schau mal: ' + u + ' (gut)')).schon, true); assert.equal((await link(u.slice(8))).schon, true); assert.equal(schreiben, 1);
    assert.equal((await link(u.replace('ulm', 'bonn'))).fehler, 'gibt es nicht (404)'); WEB[u.replace('ulm', 'koeln')] = mit('text/html', '', 403); const g = await link(u.replace('ulm', 'koeln'), { fach: 'Fotografie' }); assert.equal(g.eintrag.t, 'Neues museum in koeln'); assert.equal(g.ohneSeite, 'gesperrt (403)'); assert.equal(g.eintrag.fach, 'Fotografie');
    WEB['https://kurz.beispiel.de/x7'] = mit('text/html', '<head></head>'); assert.equal((await link('https://kurz.beispiel.de/x7')).titelFehlt, true); assert.equal((await link('https://kurz.beispiel.de/x7', { titel: 'Mein \ud83d<b>Titel</b>' })).eintrag.t, 'Mein Titel'); assert.match((await link('https://www.dezeen.com/')).fehler, /Startseite/);
    const d = 'https://www.dezeen.com/2026/12/26/gesperrte-seite-offener-feed/'; WEB[d] = mit('text/html', '', 403); WEB['https://www.dezeen.com/feed/'] = rss(item('Aus dem Feed gelesen', d, { mehr: '<enclosure url="https://static.dezeen.com/b.jpg" type="image/*"/>' })); const f = await link(d); assert.equal(f.eintrag.t, 'Aus dem Feed gelesen'); assert.equal(f.eintrag.img, 'https://static.dezeen.com/b.jpg');
  },
  async 'Eingefügter Link, der schon als Feed-Eintrag da ist, bleibt für immer'() {
    const u = 'https://www.archdaily.com/7/a-house-in-the-woods'; await frisch({ ArchDaily: rss(item('A house in the woods', u, { vor: 3 * TAG })) }); await holen(); const a = await link(u);
    assert.deepEqual([a.eintrag.prio, a.eintrag.tabs, a.eintrag.warum], [1, ['heute', 'woche'], 'Von dir eingefügt.']); versatz = 60 * TAG; await holen(); assert.ok(feed().items.some(i => i.url === u));
  },
  async 'Link: interne Adressen sind gesperrt, auch über Umwege'() {
    await frisch(); IP = { '*': '93.184.216.34', 'intern.beispiel.de': ['10.0.0.5'], 'gemischt.beispiel.de': ['93.184.216.34', '192.168.1.1'], 'v6.beispiel.de': ['fd00::1'], 'getarnt.beispiel.de': ['::ffff:127.0.0.1'], 'weg.beispiel.de': [] };
    const nein = ['http://localhost/a-b-c', 'http://127.0.0.1/a', 'http://2130706433/a', 'http://0x7f.1/a', 'http://[::1]/a', 'http://169.254.169.254/latest', 'http://8.8.8.8/a', 'http://drucker/a', 'http://mac.local/a', 'https://bvsjsqdebwnfdqietxbd.supabase.co/rest/v1/docs', 'https://a.de:8080/x', 'https://pof:geheim@a.de/x', 'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', 'ftp://a.de/x', '', 'kein link', 'http://intern.beispiel.de/a', 'http://gemischt.beispiel.de/a', 'http://v6.beispiel.de/a', 'http://getarnt.beispiel.de/a', 'http://weg.beispiel.de/a'];
    for (const u of nein) { const a = await link(u); assert.equal(a.ok, false, u); assert.equal(a.s, 422, u); } assert.equal(abrufe.length, 0, 'keine davon wurde abgerufen');
    const u = 'https://offen.beispiel.de/geht-es-hier-weiter'; for (const ziel of ['http://127.0.0.1:5432/', 'http://intern.beispiel.de/geheim', 'file:///etc/passwd']) { WEB[u] = res => { res.writeHead(302, { location: ziel }); res.end(); }; assert.equal((await link(u)).ok, false); } assert.ok(abrufe.every(x => x === u)); assert.equal(schreiben, 0);
    WEB[u] = mit('image/png', 'x'); assert.equal((await link(u)).fehler, 'Das ist keine Artikelseite');
    let n = 0; WEB[u] = res => { res.writeHead(200, { 'content-type': 'text/html' }); const w = () => { while (!res.destroyed && res.write('<p>' + 'x'.repeat(9000))) n += 9000; }; res.on('drain', w); w(); }; await link(u); assert.ok(n < 8e6, 'endlose Seite nach ' + n + ' Bytes abgebrochen');
    // auch ein fester Feed darf nicht auf eine interne Adresse weiterleiten, und ein endlos langer Tag darf nicht rechnen lassen
    abrufe = []; WEB[M.QUELLEN.find(q => q.n === 'Fstoppers').rss] = res => { res.writeHead(302, { location: 'http://intern.beispiel.de/feed' }); res.end(); };
    assert.equal((await holen()).quellen.find(q => q.n === 'Fstoppers').fehler, 'Diese Adresse ist nicht erlaubt'); assert.ok(!abrufe.some(x => x.includes('intern.beispiel.de')));
    const t0 = performance.now(); M.leseFeed('<item><title>x</title><enclosure ' + 'a'.repeat(400000) + '></item>'); assert.ok(performance.now() - t0 < 1000, 'langer Tag bremst');
    for (const i of ['0.0.0.0', '10.1.2.3', '100.64.0.1', '127.0.0.1', '169.254.1.1', '172.16.0.1', '172.31.9.9', '192.168.0.1', '198.18.0.1', '224.0.0.1', '255.255.255.255', '::', '::1', 'fe80::1%en0', 'fc00::1', '::ffff:10.0.0.1', '::ffff:0a00:1', '64:ff9b::a00:1', '2002:7f00:1::', '2001:db8::1', 'ff02::1', 'quatsch', '1.2.3']) assert.equal(M.intern(i), true, i);
    for (const i of ['8.8.8.8', '172.32.0.1', '100.128.0.1', '93.184.216.34', '2606:4700::6810:84e5', '64:ff9b::808:808', '::ffff:8.8.8.8', '2a00:1450:4001:80b::200e']) assert.equal(M.intern(i), false, i);
  },
  async 'Kleinteile: Datum, Satz, Adresse'() {
    await frisch(); const d = s => { const z = M.zeitpunkt(s); return z && new Date(z).toISOString(); };
    assert.equal(d('Sat, 26 Dec 2026 15:06:57 +0100'), '2026-12-26T14:06:57.000Z'); assert.equal(d('Fri, 25 Dec 2026 17:03:02 -0500\n'), '2026-12-25T22:03:02.000Z'); assert.equal(d('>2026-12-23T21:02:25-05:00'), '2026-12-24T02:02:25.000Z'); assert.equal(d('Dec 23, 2026'), '2026-12-23T12:00:00.000Z'); assert.equal(d('2026-12-23'), '2026-12-23T12:00:00.000Z'); assert.equal(d('Sat, 26 Dec 2026 15:00:00 MEZ'), '2026-12-26T14:00:00.000Z'); assert.equal(d('gestern'), 0); assert.equal(d(''), 0);
    assert.equal(M.satz('Am 22. Dezember öffnet Dr. Meier das Haus z. B. für Gäste. Danach nicht.'), 'Am 22. Dezember öffnet Dr. Meier das Haus z. B. für Gäste.'); assert.equal(M.satz('The studio built a small house on the hill [&hellip;]'.replace('&hellip;', '…') + ' The post X appeared first on Y.'), 'The studio built a small house on the hill'); const l = M.satz('Wort '.repeat(80)); assert.ok(l.length <= 171 && l.endsWith(' …'));
    assert.equal(M.sauber('https://a.de/x?id=5&utm_source=a&ref=rss&maca=1#b'), 'https://a.de/x?id=5'); assert.equal(M.schluessel('http://www.a.de/2026/ein-langer-titel/?x=1'), M.schluessel('https://a.de/2026/ein-langer-titel')); assert.notEqual(M.schluessel('https://a.de/artikel.php?id=5'), M.schluessel('https://a.de/artikel.php?id=6'));
  },
};

if (echt) {
  await frisch(); DB['news/feed'].data = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
  DB['news/fokus'].data.projekte = [{ t: 'KP', bis: '12.1.2027', suche: ['Forschungs- und Laborgebäude', 'geneigte Fassade', 'Sichtbeton-Fertigteile, hinterlüftet', 'Oberlicht mit Stahlfachwerk', 'Auskragung über Glassockel'] }, { t: 'DC', suche: ['robotische Montage in der Architektur', 'Assembly', 'additive Fertigung am Bau'] }, { t: 'Fotografie und Social', suche: ['Architekturfotografie', 'Fotobücher und Ausstellungen'] }];
  const c = process.cpuUsage(), a = await holen(), r = process.cpuUsage(c); console.log(a.hinweis, `\n${a.neu} neu, ${a.gesamt} gesamt, ${a.ms} ms, davon Rechenzeit ${Math.round((r.user + r.system) / 1000)} ms, ${JSON.stringify(feed()).length} Zeichen`);
  for (const q of a.quellen) console.log((q.st === 'gelesen' ? 'ok    ' : 'FEHLT ') + q.n.padEnd(26) + String(q.passend).padStart(3) + ' passend  ' + (q.fehler || ''));
  if (process.argv[4]) fs.writeFileSync(process.argv[4], JSON.stringify(feed(), null, 1));
} else {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const warn = console.warn; console.warn = () => {}; let schlecht = 0;
  for (const [n, f] of Object.entries(T)) try { versatz = 0; await f(); console.log('ok    ' + n); } catch (e) { schlecht++; console.log('FEHLT ' + n + '\n      ' + (e.stack || e).split('\n').slice(0, 14).join('\n      ')); }
  console.warn = warn; server.closeAllConnections(); server.close(); console.log(schlecht ? schlecht + ' Fehler' : 'alles gut'); process.exit(schlecht ? 1 : 0);
}
