/* Workfloh PDF — die Kennung des Knotens beim Wechsel der Module 01 und 02 (1.2.25). Alles erfunden.
   Alt = die Module, die 1.2.23 ausgeliefert hat (tests/stand-1.2.23/, byte-gleich, Prüfsummen unten). Mit ihnen entstehen Kennung und Visitenkarte, dann lädt dieselbe Seite
   mit den heutigen Modulen. Eine gesunde Kennung bleibt Byte für Byte, Dokumente bleiben unberührt. Eine Visitenkarte, die nicht zum Schlüssel passt, wird neu unterschrieben. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0; const ok = (n, c, i) => { if (c) { gruen++; console.log('  ✓ ' + n); } else { rot++; console.log('  ✗ ROT: ' + n + (i === undefined ? '' : ' → ' + JSON.stringify(i).slice(0, 900))); } };
console.log('Workfloh PDF — Kennung beim Wechsel der Module');
const ALT = { '01_storage.js': '5a5a4bf64dfcc107da7ed70fb755d7db5cce7d80e963b3e2fbc2004537747820', '02_spore.js': '0cbf0664e2a79f1301c03e52f7ac0030d4b2961f03b97b38e8634827a52353c5' };
for (const [f, soll] of Object.entries(ALT)) { const ist = crypto.createHash('sha256').update(fs.readFileSync(path.join(WURZEL, 'tests/stand-1.2.23', f))).digest('hex'); ok('Vergleichsstand ' + f + ' ist der ausgelieferte aus 1.2.23', ist === soll, ist); }

const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf' };
let alt = true; const ausgeliefert = [];
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const m = /^\/sbkim\/(01_storage|02_spore)\.js$/.exec(p); if (m) { ausgeliefert.push((alt ? 'alt ' : 'neu ') + m[1]); if (alt) p = '/tests/stand-1.2.23/' + m[1] + '.js'; }
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
await new Promise(res => srv.listen(0, '127.0.0.1', res)); const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser; try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }

const fehler = [];
const kontext = async () => { const c = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 900 } }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); return c; };
const auf = async ctx => { const p = await ctx.newPage(); p.on('pageerror', e => fehler.push(String(e))); await p.goto(URL0); await p.waitForFunction(() => window.WFP_KNOTEN_BEREIT === true && window.__wfpdf && window.WFP && window.WFP.DB && window.SbkimSpore, null, { timeout: 40000 }); return p; };
/* Alle Zeilen der Knoten-Datenbank und der Bibliothek, wie sie gespeichert sind; Dateien als Prüfsumme */
const abzug = page => page.evaluate(async () => {
  const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
  const lesen = async (name, nur) => { const db = await new Promise((r, x) => { const q = indexedDB.open(name); q.onsuccess = () => r(q.result); q.onerror = () => x(q.error); }), aus = {};
    for (const s of [...db.objectStoreNames].sort()) { if (nur && !nur.includes(s)) continue; const t = db.transaction(s).objectStore(s), eins = q => new Promise((r, x) => { q.onsuccess = () => r(q.result); q.onerror = () => x(q.error); }), k = await eins(t.getAllKeys()), v = await eins(t.getAll()); aus[s] = {};
      for (let i = 0; i < k.length; i++) { const b = v[i] instanceof Uint8Array || v[i] instanceof ArrayBuffer ? v[i] : v[i] && (v[i].bytes || v[i].data); aus[s][String(k[i])] = b && (b instanceof Uint8Array || b instanceof ArrayBuffer) ? 'sha256 ' + await hex(b) : v[i]; } } db.close(); return aus; };
  const knoten = (await indexedDB.databases()).map(d => d.name).filter(n => /^sbkim/.test(n)).sort(); return { knoten, kennung: await lesen('sbkim_workflowpdf', ['sbkim_keys', 'sbkim_spore']), bib: await lesen('WorkflohPDF1', ['docs', 'files', 'ordner']) };
});
const KARTE = { domain: 'Formulare', endpoint: 'https://example.invalid/', nodeType: 'hybrid', nodeName: 'Erfundener Knoten', domainDescription: 'Erfunden', domainKeywords: ['Probe'] };
const anlegen = (page, karte) => page.evaluate(async k => { const id = await window.SbkimSpore.getOrCreateIdentity(), v = Array.from({ length: 384 }, (_, i) => i === 3 ? 1 : 0); const s = await window.SbkimSpore.generateOwnSpore(Object.assign({ domainVector: v }, k)); return { id: id.nodeId, sig: s.signature }; }, karte);
const lesen = page => page.evaluate(async () => { const id = await window.SbkimSpore.getOrCreateIdentity(), s = await window.SbkimSpore.getOwnSpore(); return { id: id.nodeId, sporeId: s && s.id, sig: s && s.signature, passt: !!s && s.publicKey.x === id.publicKeyJwk.x, gueltig: !!s && (await window.SbkimSpore.verifyForeignSpore(s)).valid }; });

try {
  // A — gesunde Kennung und ein Dokument vom ausgelieferten Stand
  const ctx = await kontext(); let page = await auf(ctx); const erst = await anlegen(page, KARTE);
  await page.evaluate(async () => { const d = await PDFLib.PDFDocument.create(), f = await d.embedFont('Helvetica'); d.addPage([595, 842]).drawText('Erfundener Brief', { x: 60, y: 780, size: 14, font: f }); await window.__wfpdf.importDateien([new File([await d.save()], 'Erfundener Brief.pdf', { type: 'application/pdf' })], null, { still: true }); });
  await page.waitForTimeout(800); const vorher = await abzug(page); await page.close(); ok('A: angelegt mit den ausgelieferten Modulen', ausgeliefert.length === 2 && ausgeliefert.every(x => x.startsWith('alt')) && Object.keys(vorher.kennung.sbkim_keys || {}).length >= 1 && Object.keys(vorher.bib.docs).length === 1 && Object.keys(vorher.bib.files).length === 1, [ausgeliefert, Object.keys(vorher.kennung), Object.keys(vorher.bib)]);
  alt = false; ausgeliefert.length = 0; page = await auf(ctx); const dann = await lesen(page); await page.waitForTimeout(800); const nachher = await abzug(page);
  ok('A: die heutigen Module laufen', ausgeliefert.length === 2 && ausgeliefert.every(x => x.startsWith('neu')), ausgeliefert);
  ok('A: dieselbe Kennung, dieselbe Unterschrift, sie passt und ist gültig', dann.id === erst.id && dann.sporeId === erst.id && dann.sig === erst.sig && dann.passt && dann.gueltig === true, [erst, dann]);
  ok('A: Schlüssel und Visitenkarte stehen Byte für Byte wie vorher da', JSON.stringify(nachher.kennung) === JSON.stringify(vorher.kennung) && JSON.stringify(nachher.knoten) === JSON.stringify(vorher.knoten), [vorher.knoten, nachher.knoten]);
  ok('A: Dokument, Datei und Ordner sind unberührt', JSON.stringify(nachher.bib) === JSON.stringify(vorher.bib));
  // B — Visitenkarte und Schlüssel passen nicht zusammen (der alte Wettlauf): neu unterschrieben, der Schlüssel bleibt
  const b = await page.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('sbkim_workflowpdf'); q.onsuccess = () => r(q.result); }), paar = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']), fremd = await crypto.subtle.exportKey('jwk', paar.publicKey);
    await new Promise((r, x) => { const t = db.transaction('sbkim_spore', 'readwrite'), s = t.objectStore('sbkim_spore'), k = s.getAllKeys(); k.onsuccess = () => { for (const n of k.result) { const g = s.get(n); g.onsuccess = () => { const v = g.result; if (v && v.sporeJson) { v.sporeJson = Object.assign({}, v.sporeJson, { id: 'erfundene-fremde-kennung', publicKey: Object.assign({}, v.sporeJson.publicKey, { x: fremd.x }) }); if (s.keyPath) s.put(v); else s.put(v, n); } }; } }; t.oncomplete = r; t.onerror = () => x(t.error); }); db.close(); return true; });
  await page.close(); page = await auf(ctx); const geheilt = await lesen(page), jetzt = await abzug(page);
  ok('B: eine Visitenkarte mit fremdem Schlüssel wird mit dem gespeicherten neu unterschrieben, die Kennung bleibt', b && geheilt.id === erst.id && geheilt.sporeId === erst.id && geheilt.passt && geheilt.gueltig === true && geheilt.sig !== erst.sig && JSON.stringify(jetzt.kennung.sbkim_keys) === JSON.stringify(vorher.kennung.sbkim_keys), geheilt); await ctx.close();
  // C — zwei Fenster legen zugleich an: eine Kennung
  const zwei = await kontext(), [p1, p2] = await Promise.all([auf(zwei), auf(zwei)]); const ids = (await Promise.all([p1, p2].map(p => p.evaluate(() => Promise.all([1, 2, 3].map(() => window.SbkimSpore.getOrCreateIdentity().then(i => i.nodeId))))))).flat(), da = await abzug(p1);
  ok('C: zwei Fenster, je drei Aufrufe zugleich: eine einzige Kennung', new Set(ids).size === 1 && Object.keys(da.kennung.sbkim_keys).length === 1, [ids, Object.keys(da.kennung.sbkim_keys)]); await zwei.close();
  ok('keine Skriptfehler', !fehler.length, fehler);
} catch (e) { ok('die Probe läuft durch', false, String(e).slice(0, 500)); }
await browser.close(); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
