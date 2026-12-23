/* Workfloh PDF — ersetzte Seiten werden freigegeben (1.2.14, gemessen in der Pro-Hülle: 300 Breitenänderungen, 1,1 → 7,6 GB). Alles erfunden.
   Jede Seite trägt ein Blatt von mehreren MB. Zoomen und Größe ändern bauen die Seiten neu; hält irgendetwas die alten fest, wächst der Speicher
   ohne Ende. Gemessen wird nicht der Speicher (schwankt), sondern ob die alten Seiten nach dem Aufräumen des Browsers wirklich weg sind.
   WURZEL=<pfad> misst eine andere Kopie. Gegenprobe: node tests/gegenprobe_speicher.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { PDFDocument } from 'pdf-lib';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + (JSON.stringify(info) || '').slice(0, 500) : '')); } };
console.log('Workfloh PDF — ersetzte Seiten werden freigegeben');
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser; try { browser = await chromium.launch(Object.assign({ args: ['--js-flags=--expose-gc'] }, exe ? { executablePath: exe } : {})); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const doc = await PDFDocument.create(); for (let i = 1; i <= 3; i++) doc.addPage([595, 842]).drawText('Erfundenes Blatt ' + i, { x: 60, y: 700, size: 24 }); const B64 = Buffer.from(await doc.save()).toString('base64');
try {
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' })).newPage(), fehler = []; page.on('pageerror', e => fehler.push(String(e)));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.__wfpdf && window.WFP);
  const ids = await page.evaluate(async b => { const w = window.__wfpdf, f = n => new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: 'application/pdf' }); return (await w.importDateien([f('Eins.pdf'), f('Zwei.pdf')], null, { still: true })).map(d => d.id); }, B64);
  // Leisten im Fuß des Editors: bei jedem Öffnen neu, mit eigenem Schieberegler (assets/schieber.js)
  await page.evaluate(() => { window.__leisten = []; new MutationObserver(() => document.querySelectorAll('#edFuss .werkzeug').forEach(l => { if (!window.__leisten.some(r => r.deref() === l)) window.__leisten.push(new WeakRef(l)); })).observe(document.getElementById('edFuss'), { childList: true, subtree: true }); });
  // alle Seiten der Reihe nach merken (nur schwach), dann neu bauen lassen
  await page.evaluate(() => { window.__alt = []; window.__merken = () => document.querySelectorAll('.seite').forEach(s => { if (!window.__alt.some(r => r.deref() === s)) window.__alt.push(new WeakRef(s)); }); });
  const gezeichnet = () => page.waitForFunction(() => { const c = document.querySelector('.seite[data-i="0"] canvas'); return !!c && c.width > 300; }, null, { timeout: 10000 }).catch(() => {});
  const uebrig = async () => { for (let i = 0; i < 12; i++) { await page.evaluate(() => { window.gc(); }); await page.waitForTimeout(80); } return page.evaluate(() => ({ gesamt: window.__alt.length, jetzt: document.querySelectorAll('.seite').length, leben: window.__alt.filter(r => r.deref()).length })); };
  const runde = async (tun, n) => { for (let i = 0; i < n; i++) { await page.evaluate(() => window.__merken()); await tun(i); await gezeichnet(); await page.waitForTimeout(60); } await page.evaluate(() => window.__merken()); };
  await page.evaluate(id => window.__wfpdf.oeffneDok(id), ids[0]); await gezeichnet();

  await runde(i => page.click(i % 2 ? '#zMinus' : '#zPlus'), 12); let u = await uebrig();
  ok('nach 12 × Zoomen leben höchstens die Seiten von jetzt und eine Fassung davor', u.gesamt >= 30 && u.leben <= 2 * u.jetzt, u);
  await page.evaluate(() => { window.__alt = []; });
  await runde(async i => { await page.setViewportSize({ width: i % 2 ? 1000 : 760, height: 800 }); await page.waitForTimeout(350); }, 8); u = await uebrig();
  ok('nach 8 × Breite ändern (Drehen, Fenster) ebenso', u.gesamt >= 20 && u.leben <= 2 * u.jetzt, u);
  await page.evaluate(() => { window.__alt = []; });
  await runde(i => page.evaluate(id => window.__wfpdf.oeffneDok(id), ids[(i + 1) % 2]), 8); u = await uebrig();
  ok('nach 8 × anderes Dokument öffnen ebenso', u.gesamt >= 20 && u.leben <= 2 * u.jetzt, u);
  await page.evaluate(() => { window.__leisten = []; });
  for (let i = 0; i < 8; i++) { await page.evaluate(id => window.__wfpdf.oeffneDok(id), ids[i % 2]); await page.waitForTimeout(250); await page.evaluate(() => { document.getElementById('edZurueck').click(); }); await page.waitForTimeout(250); }
  await page.evaluate(id => window.__wfpdf.oeffneDok(id), ids[0]); await gezeichnet(); await uebrig();
  const l = await page.evaluate(() => ({ gesamt: window.__leisten.length, leben: window.__leisten.filter(r => r.deref()).length }));
  ok('nach 8 × Öffnen und Schließen leben höchstens zwei Werkzeugleisten', l.gesamt >= 7 && l.leben <= 2, l);
  // Übersetzungslauf, Prüfung auf versteckte Anweisungen und Leseansicht im Stapel malen jede Seite auf eine eigene Leinwand (mehrere MB): danach muss jede frei sein (1.2.16)
  await page.evaluate(() => { document.getElementById('edZurueck').click(); window.__cv = []; const cr = document.createElement.bind(document); document.createElement = (t, o) => { const e = cr(t, o); if (t === 'canvas') window.__cv.push(new WeakRef(e)); return e; }; });
  const leinwaende = async (name, mind, tun, n) => { await page.waitForTimeout(400); await page.evaluate(() => { window.__cv = []; }); for (let i = 0; i < n; i++) await tun(i); await uebrig();
    const w = await page.evaluate(() => ({ gesamt: window.__cv.length, leben: window.__cv.map(r => r.deref()).filter(c => c && !c.isConnected && c.width * c.height > 1e5).length })); ok(name + ': alle Leinwände sind danach frei', w.gesamt >= mind && w.leben === 0, w); };
  await leinwaende('3 × Übersetzen', 9, () => page.evaluate(async id => { const w = window.__wfpdf; await w.uebersetzeViele([id], 'de', 'en', async t => t.map(x => '[en] ' + x), null, 'browser'); document.getElementById('modals').innerHTML = ''; }, ids[0]), 3);
  await leinwaende('2 × auf versteckte Anweisungen prüfen', 1, () => page.evaluate(async ({ id, bild }) => { const w = window.__wfpdf; let d = w.S.docs.find(x => x.name === 'Scan');
    if (!d) { const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 1200); x.fillStyle = '#111'; x.font = '30px sans-serif'; for (let j = 0; j < 8; j++) x.fillText('Erfundene Zeile ' + j, 90, 150 + j * 70);
      const p = await PDFLib.PDFDocument.create(), im = await p.embedJpg(c.toDataURL('image/jpeg', 0.85)); p.addPage([595, 842]).drawImage(im, { x: 0, y: 0, width: 595, height: 842 }); d = (await w.importDateien([new File([await p.save()], 'Scan.pdf', { type: 'application/pdf' })], 'Ordner', { still: true }))[0]; }
    const e = w.S.docs.find(x => x.id === d.id); delete e.pruefung; await w.eingang.pruefungNachholen([e.id]); await w.eingang.PRUEF.kette; document.getElementById('modals').innerHTML = ''; }, { id: ids[0] }), 2);
  const st = await page.evaluate(async b => (await window.__wfpdf.importDateien([new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'Stapel.pdf', { type: 'application/pdf' })], 'Eingang', { still: true }))[0].id, B64);
  await page.evaluate(id => { WFP.Stapel.starten([id]); }, st); await page.waitForFunction(() => !WFP.Stapel.LAUF.an && !!document.querySelector('[data-stapel-pruefen]'), null, { timeout: 60000 }).then(h => h.dispose());
  await leinwaende('3 × Leseansicht im Stapel öffnen und schließen', 9, async () => { await page.evaluate(() => { document.querySelector('[data-stapel-pruefen]').click(); }); await page.waitForFunction(() => !!document.querySelector('[data-leser-band] canvas.fertig'), null, { timeout: 15000 }).then(h => h.dispose());
    await page.evaluate(async () => { const b = document.querySelector('[data-leser-band]'); for (let y = 0; y < b.scrollHeight; y += 500) { b.scrollTop = y; await new Promise(r => setTimeout(r, 120)); } document.querySelector('[data-stapel-zu]').click(); }); await page.waitForTimeout(200); }, 3);
  await page.evaluate(id => window.__wfpdf.oeffneDok(id), ids[0]); await gezeichnet();
  const schrift = () => page.evaluate(() => { const c = document.querySelector('.seite[data-i="0"] canvas'); if (!c || !c.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] < 90) return true; return false; });
  let steht = false; for (let k = 0; k < 60 && !(steht = await schrift()); k++) await page.waitForTimeout(150);   // das Zeichnen dauert unter Last
  ok('danach steht die Seite gezeichnet da', steht);
  ok('keine Seitenfehler', !fehler.length, fehler);
} catch (e) { ok('läuft durch', false, String(e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
