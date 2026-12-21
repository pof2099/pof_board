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
        const dub = /^Dublette von (.+)$/.exec(p.grund);
        if (dub) {
          const frueher = audit.posts.slice(0, i).find(q => q.id === dub[1]);
          assert.ok(frueher, wo + 'Dublette von ' + dub[1] + ': id steht nicht früher in der Liste');
          assert.strictEqual(frueher.titel, p.titel, wo + 'Dublette: anderer titel');
          assert.strictEqual(frueher.typ, p.typ, wo + 'Dublette: anderer typ');
        }
      });
      Object.keys(proWoche).forEach(k =>
        assert.ok(proWoche[k] <= 3, 'Woche ab ' + k + ': ' + proWoche[k] + ' mal behalten (höchstens 3)'));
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
