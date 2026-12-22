'use strict';
/*
 * Tests für die Konzept-Änderungen an posten/ (Kalender-Dialog, Konzeptseite).
 * Aufruf: node tests/posten-konzept.test.cjs [testname]
 * Ohne Namen laufen alle Tests, Exit-Code 1 bei mindestens einem Fehler.
 * Kein Build, keine Abhängigkeiten außer dem vorinstallierten Playwright.
 */
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');
const vm = require('vm');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');

function freierPort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
  });
}

function warteAufServer(url, ms) {
  const ende = Date.now() + ms;
  return new Promise((resolve, reject) => {
    (function versuch() {
      const req = http.get(url, res => { res.resume(); resolve(); });
      req.on('error', () => {
        if (Date.now() > ende) reject(new Error('Server nicht erreichbar: ' + url));
        else setTimeout(versuch, 50);
      });
    })();
  });
}

/* Startet http.server im Repo-Root und Chromium, räumt beides immer auf. */
async function withPage(fn) {
  const port = await freierPort();
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'],
    { cwd: ROOT, stdio: 'ignore' });
  let browser;
  try {
    const base = 'http://127.0.0.1:' + port;
    await warteAufServer(base + '/', 5000);
    browser = await chromium.launch();
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    await fn(page, errors, base);
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.kill();
  }
}

const pause = ms => new Promise(r => setTimeout(r, ms));

const TESTS = [
  {
    name: 'detailFelder',
    fn: () => withPage(async (page, errors, base) => {
      await page.goto(base + '/posten/index.html');
      const a = {
        id: 'a', datum: '2026-12-22', zeit: '18:00', typ: 'foto', titel: 'a mit feldern',
        reihe: 'Wie liest ein Architekt das?', haken: 'Warum ist dieses Fenster so klein?',
        kern: 'Maßstab macht Nähe.', quelle: 'Eigenes Foto', kanaele: { Instagram: 'geplant' }
      };
      const b = { id: 'b', datum: '2026-12-22', zeit: '19:00', typ: 'foto', titel: 'b ohne felder', kanaele: { Instagram: 'geplant' } };
      const c = {
        id: 'c', datum: '2026-12-22', zeit: '20:00', typ: 'reel', titel: 'c mit html',
        haken: '<img src=x onerror=window.__x=1>', kern: '   ', kanaele: { Instagram: 'geplant' }
      };
      await page.evaluate(w => window.__postenSet(w, {}, {}), { posts: [a, b, c], stand: 't' });

      /* a: alle vier Felder, in fester Reihenfolge, zwischen .kopf und .ka */
      await page.click('.p[data-id="a"]');
      assert.strictEqual(await page.locator('#bk .kn').count(), 1, 'a: kein .kn im Dialog');
      assert.strictEqual(await page.textContent('#bk .kn [data-f="haken"] p'), a.haken);
      assert.deepStrictEqual(
        await page.$$eval('#bk .kn [data-f]', els => els.map(e => e.dataset.f)),
        ['reihe', 'haken', 'kern', 'quelle']);
      assert.deepStrictEqual(
        await page.$$eval('#bk .kn [data-f] .rn', els => els.map(e => e.textContent)),
        ['Reihe', 'Haken', 'Kernaussage', 'Quelle']);
      assert.deepStrictEqual(
        await page.$$eval('#bk .kn [data-f] p', els => els.map(e => e.textContent)),
        [a.reihe, a.haken, a.kern, a.quelle]);
      assert.deepStrictEqual(
        await page.$$eval('#bk > *', els => els.map(e => e.className)),
        ['kopf', 'kn', 'ka', 'knoepfe']);
      await page.click('#bk [data-zu]');

      /* b: keine Felder, Dialog wie vorher, kein leerer Block */
      await page.click('.p[data-id="b"]');
      assert.strictEqual(await page.locator('#bk .kn').count(), 0);
      assert.deepStrictEqual(
        await page.$$eval('#bk > *', els => els.map(e => e.className)),
        ['kopf', 'ka', 'knoepfe']);
      await page.click('#bk [data-zu]');

      /* c: HTML bleibt Text, Leerzeichen-Feld verschwindet */
      await page.click('.p[data-id="c"]');
      await pause(200); /* onerror feuert asynchron, ohne Wartezeit bestünde ein unescapter Stand fälschlich */
      assert.strictEqual(await page.locator('#bk .kn').count(), 1, 'c: kein .kn im Dialog');
      assert.strictEqual(await page.textContent('#bk .kn [data-f="haken"] p'), c.haken);
      assert.strictEqual(await page.locator('#bk img').count(), 0);
      assert.strictEqual(await page.evaluate(() => window.__x), undefined);
      assert.strictEqual(await page.locator('#bk .kn [data-f="kern"]').count(), 0);
      assert.deepStrictEqual(
        await page.$$eval('#bk .kn [data-f]', els => els.map(e => e.dataset.f)),
        ['haken']);
      await page.click('#bk [data-zu]');

      /* d: 200 Zeichen Quelle ohne Leerzeichen (lange Adresse) brechen bei 390 px um, der Dialog läuft nicht über */
      const d = {
        id: 'd', datum: '2026-12-22', zeit: '21:00', typ: 'reel', titel: 'd mit langer quelle',
        quelle: 'https://example.org/' + 'a'.repeat(180), kanaele: { Instagram: 'geplant' }
      };
      assert.strictEqual(d.quelle.length, 200);
      await page.setViewportSize({ width: 390, height: 800 });
      await page.evaluate(w => window.__postenSet(w, {}, {}), { posts: [d], stand: 't' });
      await page.click('.p[data-id="d"]');
      assert.strictEqual(await page.textContent('#bk .kn [data-f="quelle"] p'), d.quelle);
      const breite = await page.$eval('#bk', e => ({ sw: e.scrollWidth, cw: e.clientWidth }));
      assert.ok(breite.sw <= breite.cw, 'd: Dialog läuft seitlich über (' + breite.sw + ' > ' + breite.cw + ')');

      assert.deepStrictEqual(errors, []);
    })
  },
  {
    name: 'auditSchema',
    fn: async () => {
      const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'posten', 'audit.json'), 'utf8'));
      const TYP = ['foto', 'reel'];
      const REIHE = ['lesen', 'massstaebe', 'werkstatt', 'keine'];
      const URTEIL = ['behalten', 'spaeter', 'ueberarbeiten', 'streichen'];
      const DATUM = /^\d{4}-\d{2}-\d{2}$/;
      /* Montag der Kalenderwoche als YYYY-MM-DD, nur mit Datums-Arithmetik (UTC, ohne Locale) */
      const montag = d => {
        const [j, m, t] = d.split('-').map(Number);
        const x = new Date(Date.UTC(j, m - 1, t));
        x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
        return x.toISOString().slice(0, 10);
      };

      assert.ok(audit && typeof audit === 'object', 'audit.json ist kein Objekt');
      assert.match(audit.stand, /^\d{4}-\d{2}-\d{2}$/, 'stand');
      assert.ok(Array.isArray(audit.posts), 'posts ist keine Liste');
      assert.ok(audit.posts.length >= 1, 'posts ist leer');

      const ids = new Set();
      const proWoche = {};
      const MOTIV = 'Vermutlich gleiches Motiv wie am ';
      const ZAHL = 'Zahl-Schablone, Gedanke fehlt';
      let zahl = 0;
      audit.posts.forEach((p, i) => {
        const wo = 'Post ' + i + ' (' + p.id + '): ';
        assert.strictEqual(typeof p.id, 'string', wo + 'id');
        assert.ok(p.id.length > 0, wo + 'id leer');
        assert.ok(!ids.has(p.id), wo + 'id doppelt');
        ids.add(p.id);
        assert.match(p.datum, DATUM, wo + 'datum');
        assert.ok(TYP.includes(p.typ), wo + 'typ ' + p.typ);
        assert.strictEqual(typeof p.titel, 'string', wo + 'titel');
        assert.ok(REIHE.includes(p.reihe), wo + 'reihe ' + p.reihe);
        assert.ok(URTEIL.includes(p.urteil), wo + 'urteil ' + p.urteil);
        assert.strictEqual(typeof p.grund, 'string', wo + 'grund');
        assert.ok(p.grund.trim().length > 0, wo + 'grund leer');
        if (i > 0) assert.ok(audit.posts[i - 1].datum <= p.datum, wo + 'nicht nach datum aufsteigend');
        if (p.urteil === 'behalten' || p.urteil === 'spaeter') {
          assert.notStrictEqual(p.reihe, 'keine', wo + p.urteil + ' ohne Reihe');
        }
        if (p.urteil === 'behalten') {
          const k = montag(p.datum);
          proWoche[k] = (proWoche[k] || 0) + 1;
        }
        /* Texte für pof: keine rohen ids, Daten nur als TT.MM. */
        assert.ok(!/\d{4}-\d{2}-\d{2}|_(?:reel|foto)_/.test(p.grund), wo + 'grund enthält id oder ISO-Datum: ' + p.grund);
        if (p.urteil === 'streichen') {
          /* nur vermutete Wiederholung eines früheren Motivs, mit Datum und gleichem Typ */
          assert.ok(p.grund.startsWith(MOTIV), wo + 'streichen ohne Motiv-Grund: ' + p.grund);
          const tag = /^(\d{2})\.(\d{2})\.; \S/.exec(p.grund.slice(MOTIV.length));
          assert.ok(tag, wo + 'streichen ohne TT.MM. und Hinweis: ' + p.grund);
          assert.ok(audit.posts.slice(0, i).some(q => q.typ === p.typ && q.datum < p.datum && q.datum.slice(5) === tag[2] + '-' + tag[1]),
            wo + 'kein früherer Post gleichen Typs am ' + tag[1] + '.' + tag[2] + '.');
        }
        if (p.grund.startsWith(ZAHL)) {
          assert.strictEqual(p.urteil, 'ueberarbeiten', wo + 'Zahl-Schablone mit Urteil ' + p.urteil);
          zahl++;
        }
        /* wörtlich gleicher Titel wie ein früherer Post: überarbeiten, mit Datum des ersten */
        const erster = audit.posts.slice(0, i).find(q => q.titel === p.titel && q.typ === p.typ);
        if (erster) {
          const [, m, t] = erster.datum.split('-');
          assert.strictEqual(p.urteil, 'ueberarbeiten', wo + 'gleicher Titel, Urteil ' + p.urteil);
          assert.ok(p.grund.includes(t + '.' + m + '.'), wo + 'gleicher Titel ohne Datum des ersten: ' + p.grund);
        }
      });
      Object.keys(proWoche).forEach(k =>
        assert.ok(proWoche[k] <= 3, 'Woche ab ' + k + ': ' + proWoche[k] + ' mal behalten (höchstens 3)'));
      /* damit die Regeln oben nicht leer laufen: Zahl-Titel sind da und erkannt, jede Reihe hat etwas Behaltenes */
      assert.ok(zahl > 0, 'keine Zahl-Schablone erkannt');
      ['4 raws rein, ein silo raus.', '3 raws für eine treppe.', 'nur 3 raws für diese grüne ecke.'].forEach(t => {
        const p = audit.posts.find(q => q.titel === t);
        assert.ok(p && p.grund.startsWith(ZAHL), 'Zahl-Schablone nicht erkannt: ' + t);
      });
      assert.ok(audit.posts.some(p => p.urteil === 'streichen'), 'kein vermutlich gleiches Motiv gefunden');
      REIHE.filter(x => x !== 'keine').forEach(x =>
        assert.ok(audit.posts.some(p => p.reihe === x && p.urteil === 'behalten'), 'Reihe ' + x + ' ohne behalten'));
    }
  },
  {
    name: 'konzeptSeite',
    fn: () => withPage(async (page, errors, base) => {
      const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'posten', 'audit.json'), 'utf8'));
      const HALTUNG = 'Ich zeige, was die meisten übersehen: Schatten, Details, Kompositionen, Materialien und spannende Momente.';
      const REIHEN = { lesen: 'Wie liest ein Architekt das?', massstaebe: 'Ein Ort, drei Maßstäbe', werkstatt: 'N Fotos, ein Bild', keine: '–' };
      const URTEILE = { behalten: 'behalten', spaeter: 'später', ueberarbeiten: 'überarbeiten', streichen: 'streichen' };
      const text = sel => page.$eval(sel, e => e.textContent.replace(/\s+/g, ' ').trim());
      const zaehl = u => audit.posts.filter(p => p.urteil === u).length;
      const seitlich = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      const hoehe = sel => page.$eval(sel, e => e.getBoundingClientRect().height);
      /* Gemeinsam für jedes Audit-Szenario: Haltung, Reihen und Regeln stehen immer da, auch ohne Audit. */
      const festerText = async wo => {
        assert.ok((await text('#haltung')).includes(HALTUNG), wo + ': Haltungs-Satz fehlt');
        assert.strictEqual(await page.locator('#reihen article.reihe').count(), 3, wo + ': Reihen');
        assert.strictEqual(await page.locator('#regeln li').count(), 5, wo + ': Regeln');
        assert.ok((await text('.kopf')).includes('Haltung von pof, der Rest Vorschlag von Claude'), wo + ': Markierung Vorschlag fehlt');
        assert.deepStrictEqual(
          await page.$$eval('#reihen article.reihe p.frage', els => els.map(e => e.textContent)),
          ['Wie liest ein Architekt das?', 'Was siehst du erst, wenn du näher kommst?', 'Was zeigt das Bild, das kein einzelnes Foto zeigt?'],
          wo + ': wiederkehrende Fragen');
        /* je Reihe ein Beispiel: Haken, Kern, Schluss, klein geschrieben, mit Satzzeichen am Ende */
        const bsp = await page.$$eval('#reihen article.reihe .beispiel', els => els.map(e => ({
          kopf: e.querySelector('.bk').textContent,
          labels: [...e.querySelectorAll('dt')].map(x => x.textContent),
          texte: [...e.querySelectorAll('dd')].map(x => x.textContent)
        })));
        assert.strictEqual(bsp.length, 3, wo + ': Beispiele');
        bsp.forEach((b, i) => {
          assert.ok(b.kopf.startsWith('Beispiel, Vorschlag'), wo + ': Beispiel ' + i + ' ohne Markierung');
          assert.deepStrictEqual(b.labels, ['Haken', 'Kern', 'Schluss'], wo + ': Beispiel ' + i);
          assert.strictEqual(b.texte.length, 3, wo + ': Beispiel ' + i);
          b.texte.forEach(t => {
            assert.match(t, /[.?]$/, wo + ': Beispiel ohne Satzende: ' + t);
            assert.strictEqual(t, t.toLowerCase(), wo + ': Beispiel nicht klein geschrieben: ' + t);
          });
        });
        assert.ok((await text('#reihen')).includes('Ein Foto bekommt denselben Kern: ein Satz, was man darin liest.'), wo + ': Zeile für Fotos');
        assert.strictEqual(await text('#regeln li:nth-child(3)'),
          'Schluss, der zum zweiten Ansehen einlädt: den Anfang wieder aufgreifen oder eine offene Frage stellen.', wo + ': Regel 3');
        assert.deepStrictEqual(await page.$$eval('#felder dt', els => els.map(e => e.textContent)),
          ['Reihe', 'Haken', 'Kernaussage', 'Quelle'], wo + ': Felder im Kalender');
        assert.ok((await page.$$eval('#felder dd', els => els.map(e => e.textContent.trim()))).filter(Boolean).length === 4, wo + ': Felder ohne Erklärung');
        assert.ok((await text('#felder')).includes('optional; sie erscheinen im Dialog eines Posts, sobald sie gesetzt sind.'), wo + ': Felder optional');
        /* Nach dem Reel: die Antwort auf pofs offene Frage, Davor/Danach/Probe und vier Quellen mit Links */
        assert.strictEqual(await page.locator('#haltung .fragen').count(), 0, wo + ': offene Frage steht noch in der Haltung');
        assert.ok((await text('#wirkung')).includes('Man sieht, dass im Gewöhnlichen etwas steckt: Schatten, Details, Komposition, Material, einen Moment. Man nimmt keinen Fakt mit, sondern einen Blick.'),
          wo + ': Antwort Nach dem Reel');
        assert.deepStrictEqual(await page.$$eval('#wirkung dl dt', els => els.map(e => e.textContent)), ['Davor', 'Danach', 'Probe'], wo + ': Davor/Danach/Probe');
        const qs = await page.$$eval('#quellen li', els => els.map(e => {
          const a = e.querySelector('a');
          return { kopf: e.querySelector('p.rn').textContent, titel: e.querySelector('h3').textContent, nimm: e.querySelector('.nimm').textContent,
            href: a.getAttribute('href'), rel: a.rel, target: a.target, h: a.getBoundingClientRect().height };
        }));
        assert.deepStrictEqual(qs.map(q => q.kopf), ['Tanizaki · 1933', 'Cartier-Bresson · 1952', 'Pallasmaa · 1996', 'Berger · 1972'], wo + ': Quellen Köpfe');
        assert.deepStrictEqual(qs.map(q => q.titel), ['In Praise of Shadows', 'The Decisive Moment', 'The Eyes of the Skin', 'Ways of Seeing'], wo + ': Quellen Titel');
        qs.forEach(q => {
          assert.match(q.href, /^https:\/\/[a-z0-9.-]+\//, wo + ': Quelle ohne https-Link: ' + q.titel);
          assert.ok(q.rel.includes('noopener') && q.target === '_blank', wo + ': Quelle ohne rel=noopener/_blank: ' + q.titel);
          assert.ok(q.nimm.startsWith('Daraus:'), wo + ': Quelle ohne „Daraus“: ' + q.titel);
          assert.ok(q.h >= 36, wo + ': Link nur ' + q.h + ' px hoch: ' + q.titel);
        });
        /* nichts in Anführungszeichen: die Seiten waren nicht erreichbar, also nur sinngemäß */
        assert.ok(!/[„“"»«]/.test(await text('#quellen')), wo + ': Anführungszeichen in den Quellen');
        assert.ok((await text('#wirkung .fuss')).includes('darum ist alles sinngemäß und nichts ein Zitat.'), wo + ': Hinweis sinngemäß');
        const au = await text('#audit');
        ['Eingeordnet nach Titel und, wo vorhanden, nach dem Daumenbild, nicht nach dem fertigen Video.',
          'Wochenziel: höchstens 3 Posts pro Woche, kein Muss.',
          'Nur ein Vorschlag. Nichts davon ist angewendet.'].forEach(z => assert.ok(au.includes(z), wo + ': fehlt im Audit: ' + z));
        assert.ok(!/·\s*$/.test(await text('.kopf > :first-child')), wo + ': loser Punkt vor der Markierung');
        const zur = await hoehe('.zur');
        assert.ok(zur >= 36, wo + ': .zur ist nur ' + zur + ' px hoch');
        assert.ok(await seitlich(), wo + ': Seite scrollt seitlich');
      };
      await page.setViewportSize({ width: 390, height: 800 });

      /* 1 Normalfall, 390 px, Hellmodus: alles aus audit.json, Seite scrollt nicht seitlich, Tabelle im eigenen Container */
      await page.goto(base + '/posten/konzept.html');
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      await page.waitForSelector('#audit tbody tr');
      assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
      assert.ok((await text('h1')).startsWith('Konzept'), 'h1 Konzept');
      assert.strictEqual(await page.locator('h1 [data-ver="posten"]').count(), 1, 'data-ver="posten"');
      await festerText('normal');
      assert.deepStrictEqual(
        await page.$$eval('#reihen article.reihe', els => els.map(e => e.querySelector('.rn').textContent)),
        ['01', '02', '03']);
      assert.deepStrictEqual(
        await page.$$eval('#reihen article.reihe h3', els => els.map(e => e.textContent)),
        ['Wie liest ein Architekt das?', 'Ein Ort, drei Maßstäbe', 'N Fotos, ein Bild']);
      assert.strictEqual(await page.locator('#audit tbody tr').count(), audit.posts.length, 'Zeilen = Posts');
      assert.strictEqual(await text('#audit-summe'),
        zaehl('behalten') + ' behalten · ' + zaehl('spaeter') + ' später · ' + zaehl('ueberarbeiten') +
        ' überarbeiten · ' + zaehl('streichen') + ' streichen · Stand 17.12.');
      assert.strictEqual(await page.locator('#audit .tw table').count(), 1, 'Tabelle in div.tw');
      assert.deepStrictEqual(
        await page.$$eval('#audit thead th', els => els.map(e => e.textContent)),
        ['Datum', 'Typ', 'Urteil', 'Titel', 'Reihe', 'Grund']);
      /* erste Zeile: Datum TT.MM., Typ R/F, Urteil als Anzeigename */
      const p0 = audit.posts[0], d0 = p0.datum.split('-');
      assert.deepStrictEqual(
        await page.$$eval('#audit tbody tr:first-child td', els => els.map(e => e.textContent.trim())),
        [d0[2] + '.' + d0[1] + '.', p0.typ === 'reel' ? 'R' : 'F', URTEILE[p0.urteil], p0.titel, REIHEN[p0.reihe], p0.grund]);
      /* die Tabelle ist breiter als der Bildschirm und scrollt nur in ihrem Container */
      const tw = await page.$eval('#audit .tw', e => ({ ox: getComputedStyle(e).overflowX, sw: e.scrollWidth, cw: e.clientWidth }));
      assert.strictEqual(tw.ox, 'auto', '.tw overflow-x');
      assert.ok(tw.sw > tw.cw, 'Tabelle sollte in .tw scrollen (scrollWidth ' + tw.sw + ' > clientWidth ' + tw.cw + ')');
      /* das Urteil ist am Handy ohne Scrollen ganz zu sehen, in jeder Zeile */
      const ur = await page.$eval('#audit .tw', e => ({
        links: e.scrollLeft, ende: e.getBoundingClientRect().left + e.clientLeft + e.clientWidth,
        zellen: [...e.querySelectorAll('tbody td.ur')].map(z => z.getBoundingClientRect().right)
      }));
      assert.strictEqual(ur.links, 0, '.tw ist schon gescrollt');
      assert.strictEqual(ur.zellen.length, audit.posts.length, 'td.ur je Zeile');
      assert.ok(Math.max(...ur.zellen) <= ur.ende, 'Urteil endet bei ' + Math.max(...ur.zellen) + ', sichtbar bis ' + ur.ende);
      assert.ok(await seitlich(), 'Seite scrollt seitlich');
      assert.deepStrictEqual(errors, [], 'normal: errors');

      /* 2 audit.json nicht ladbar (Netz): Haltung, Reihen, Regeln bleiben, statt der Tabelle eine Meldung.
            Chromium protokolliert den abgebrochenen fetch als console.error "Failed to load resource";
            erlaubt ist genau diese eine Meldung und nur für audit.json (Adresse über console-Ort geprüft). */
      const vorher = errors.length;
      const konsole = [];
      const merke = m => { if (m.type() === 'error') konsole.push({ text: m.text(), url: m.location().url }); };
      page.on('console', merke);
      await page.route('**/audit.json', r => r.abort());
      await page.goto(base + '/posten/konzept.html');
      await page.waitForSelector('#audit [role="status"]');
      await festerText('abbruch');
      assert.strictEqual(await page.locator('#audit table').count(), 0, 'abbruch: Tabelle sollte fehlen');
      assert.ok((await text('#audit [role="status"]')).length > 0, 'abbruch: Meldung ohne Text');
      assert.strictEqual(await text('#audit-summe'), '', 'abbruch: Zählzeile sollte leer sein');
      page.off('console', merke);
      await page.unroute('**/audit.json');
      const neu = errors.slice(vorher);
      assert.strictEqual(neu.length, 1, 'abbruch: genau eine erwartete Meldung, war: ' + JSON.stringify(neu));
      assert.match(neu[0], /^console\.error: Failed to load resource: net::ERR_FAILED$/);
      assert.strictEqual(konsole.length, 1);
      assert.ok(/\/posten\/audit\.json$/.test(konsole[0].url), 'abbruch: Meldung gehört nicht zu audit.json: ' + konsole[0].url);

      /* 3 kaputtes JSON und falsche Form: gleiche Meldung, keine Fehler in der Konsole */
      const vorher3 = errors.length;
      for (const body of ['das ist kein json', '{"stand":"2026-12-17"}', '{"posts":[]}', 'null']) {
        await page.route('**/audit.json', r => r.fulfill({ status: 200, contentType: 'application/json', body }));
        await page.goto(base + '/posten/konzept.html');
        await page.waitForSelector('#audit [role="status"]');
        await festerText('kaputt ' + body);
        assert.strictEqual(await page.locator('#audit table').count(), 0, 'kaputt ' + body + ': Tabelle sollte fehlen');
        await page.unroute('**/audit.json');
      }
      assert.deepStrictEqual(errors.slice(vorher3), [], 'kaputt: errors');

      /* 4 Text aus audit.json mit HTML bleibt Text, nichts wird ausgeführt */
      const boese = '<img src=x onerror=window.__x=1>';
      const fremd = {
        stand: '2026-12-17',
        posts: [{ id: 'x', datum: '2026-12-22', typ: 'reel', titel: boese, reihe: 'lesen', urteil: 'behalten', grund: '<b>fett</b> & "so"' }]
      };
      const vorher4 = errors.length;
      await page.route('**/audit.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fremd) }));
      await page.goto(base + '/posten/konzept.html');
      await page.waitForSelector('#audit tbody tr');
      await pause(200); /* onerror feuert asynchron, ohne Wartezeit bestünde ein unescapter Stand fälschlich */
      await page.unroute('**/audit.json');
      assert.strictEqual(await page.locator('#audit img').count(), 0, 'html: img im Audit');
      assert.strictEqual(await page.locator('#audit b').count(), 0, 'html: b im Audit');
      assert.strictEqual(await page.evaluate(() => window.__x), undefined, 'html: onerror lief');
      assert.deepStrictEqual(
        await page.$$eval('#audit tbody tr td', els => els.map(e => e.textContent.trim())),
        ['22.12.', 'R', 'behalten', boese, 'Wie liest ein Architekt das?', '<b>fett</b> & "so"']);
      assert.deepStrictEqual(errors.slice(vorher4), [], 'html: errors');

      /* 5 Link von der Kalender-Seite, direkt unter dem Absatz p.s */
      await page.goto(base + '/posten/index.html');
      assert.strictEqual(await page.locator('a[href="konzept.html"]').count(), 1, 'Link auf konzept.html');
      assert.strictEqual(await page.locator('p.s + a.rn[href="konzept.html"]').count(), 1, 'Link nicht direkt unter p.s');
      assert.strictEqual(await text('a[href="konzept.html"]'), 'konzept');
      const link = await hoehe('a[href="konzept.html"]');
      assert.ok(link >= 36, 'Link konzept ist nur ' + link + ' px hoch');
      assert.ok(await seitlich(), 'index: Seite scrollt seitlich');
    })
  },
  {
    name: 'versionen',
    fn: () => {
      const quelle = fs.readFileSync(path.join(ROOT, 'versions.js'), 'utf8');
      /* versions.js läuft ohne DOM: window als leeres Objekt, document/setTimeout/location nur als Attrappen,
         damit die Info-Plakette (liest document beim Laden) nicht abbricht. */
      const win = {};
      vm.runInNewContext(quelle, {
        window: win,
        document: { readyState: 'loading', addEventListener() {} },
        setTimeout() {},
        location: { pathname: '/' }
      });
      const p = win.POF_VERS.posten;
      assert.ok(p, 'POF_VERS.posten fehlt');
      assert.strictEqual(p.v, 3, 'posten.v');
      assert.strictEqual(p.log.length, 3, 'log: neuer Eintrag vorn, alte bleiben');
      assert.strictEqual(p.log[0][1], '12-21', 'log[0] Datum');
      assert.strictEqual(p.log[0][2], 'Konzept: „Nach dem Reel“ mit Antwort, Davor/Danach/Probe und vier Quellen; die offene Frage ist beantwortet', 'log[0] Text');
      /* versions.js rechnet 'vN' beim Laden zu '1.(N-1)' um: 'v3' wird als '1.2' angezeigt, 'v2' als '1.1', der alte 'v1' als '1.0'. */
      assert.strictEqual(p.log[0][0], '1.2', "log[0] Nummer ('v3' umgerechnet)");
      assert.strictEqual(p.s, '1.2', 'angezeigte Version');
      assert.strictEqual(p.log[1][0], '1.1', "log[1] Nummer ('v2' umgerechnet)");
      assert.strictEqual(p.log[1][1], '12-21', 'log[1] Datum');
      assert.match(p.log[1][2], /^Konzept-Seite mit Haltung, Reihen, Reel-Regeln und Audit-Liste/, 'log[1] Text');
      assert.strictEqual(p.log[2][0], '1.0', "log[2] Nummer ('v1' umgerechnet)");
      assert.strictEqual(p.log[2][1], '12-17', 'log[2] Datum');
      assert.match(p.log[2][2], /^Neu: alle geplanten Posts als Kalender/, 'log[2] Text');
      /* Im Quelltext steht der neue Eintrag als 'v3' direkt vorn in der Liste. */
      assert.match(quelle, /^ posten:\{n:'Posten',v:3,log:\[\['v3','12-21','.*'\],\['v2','12-21','.*'\],\['v1','12-17',/m, 'Quelltext posten');

      const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
      assert.ok(sw.includes("const C='pof-board-v177'"), 'sw.js: Cache pof-board-v177');
      assert.ok(!sw.includes('pof-board-v176'), 'sw.js: alter Cache pof-board-v176 noch da');
    }
  }
];

async function main() {
  const wunsch = process.argv[2];
  const liste = wunsch ? TESTS.filter(t => t.name === wunsch) : TESTS;
  if (!liste.length) {
    console.error('Unbekannter Test: ' + wunsch + ' (vorhanden: ' + TESTS.map(t => t.name).join(', ') + ')');
    return 1;
  }
  let fehler = 0;
  for (const t of liste) {
    try {
      await t.fn();
      console.log('ok   ' + t.name);
    } catch (e) {
      fehler++;
      console.log('FAIL ' + t.name + '\n     ' + String(e && e.message || e).split('\n').slice(0, 12).join('\n     '));
    }
  }
  console.log(fehler ? fehler + ' von ' + liste.length + ' fehlgeschlagen' : liste.length + ' von ' + liste.length + ' bestanden');
  return fehler ? 1 : 0;
}

main().then(code => process.exit(code), e => { console.error(e); process.exit(1); });
