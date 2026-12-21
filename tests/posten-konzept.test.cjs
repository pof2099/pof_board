'use strict';
/*
 * Tests für die Konzept-Änderungen an posten/ (Kalender-Dialog, Konzeptseite).
 * Aufruf: node tests/posten-konzept.test.cjs [testname]
 * Ohne Namen laufen alle Tests, Exit-Code 1 bei mindestens einem Fehler.
 * Kein Build, keine Abhängigkeiten außer dem vorinstallierten Playwright.
 */
const assert = require('assert');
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
