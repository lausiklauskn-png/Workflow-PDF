/* Gescanntes PDF ohne Textebene: Texterkennung beim Öffnen, Suche im erkannten Text (Klaus' Gerätetest 2026-12-10).
   Ein erfundenes Bild-PDF (3 Seiten, nur Bilder) wird eingelesen und geöffnet:
   - der Hinweis „Text wird erkannt … Seite x von 3“ erscheint von selbst
   - die Suche nach einem Wort auf Seite 3 sagt währenddessen „Text wird noch erkannt“ (nicht „kein Treffer“)
   - danach findet sie das Wort und markiert es auf Seite 3; ein Wort, das nicht dasteht, bleibt „kein Treffer“
   - das Ergebnis ist gemerkt: nach dem Neuladen läuft keine Erkennung, die Suche findet sofort; der Briefkopf hat sein Datum
   Gegenprobe: node tests/gegenprobe_scantext.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 800) : '')); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.onnx': 'application/octet-stream', '.txt': 'text/plain' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser;
try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
try {
  await page.goto(URL0); await page.waitForFunction(() => window.__wfpdf && window.WFPLesekern, null, { timeout: 30000 });
  console.log('— Bild-PDF öffnen: Texterkennung im Hintergrund');
  const id = await page.evaluate(async () => {
    const seiten = [
      ['Stadtwerke Musterstadt GmbH', 'Frau Erika Muster', 'Hauptstraße 5', '12345 Musterstadt', 'Musterstadt, 03.11.2026', 'Rechnung Nr. 4711', 'Sehr geehrte Frau Muster,'],
      ['Seite 2 von 3', 'Ihr Verbrauch im Abrechnungszeitraum', 'Strom und Wasser wie vereinbart'],
      ['Seite 3 von 3', 'Der Zitronenbaum im Hof wird gepflegt', 'Mit freundlichen Grüßen'],
    ];
    const doc = await PDFLib.PDFDocument.create();
    for (const z of seiten) {
      const c = document.createElement('canvas'); c.width = 1240; c.height = 1754; const x = c.getContext('2d');
      x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#1d1d1d'; x.font = '34px sans-serif';
      z.forEach((t, i) => x.fillText(t, 120, 180 + i * 60));
      const png = await new Promise(r => c.toBlob(b => b.arrayBuffer().then(r), 'image/png'));
      const img = await doc.embedPng(png); const p = doc.addPage([595.28, 841.89]); p.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const neu = await window.__wfpdf.importDateien([new File([await doc.save()], 'Epson-Scan.pdf', { type: 'application/pdf' })], null, { still: true });
    window.__wfpdf.oeffneDok(neu[0].id);
    return neu[0].id;
  });
  const hinweis = await page.waitForFunction(() => { const e = document.getElementById('edOcr'); return e && !e.hidden && /Text wird erkannt … Seite \d von 3/.test(e.textContent) ? e.textContent : null; }, null, { timeout: 30000 }).then(x => x.jsonValue()).catch(() => null);
  ok('Hinweis „Text wird erkannt … Seite x von 3“ erscheint von selbst', !!hinweis, hinweis);
  await page.fill('#edSuche', 'Zitronenbaum');
  const waehrend = await page.waitForFunction(() => { const z = document.getElementById('edSuchZahl').textContent; return z && z !== '' ? z : null; }, null, { timeout: 5000 }).then(x => x.jsonValue()).catch(() => null);
  ok('während der Erkennung sagt die Suche „Text wird noch erkannt“, nicht „kein Treffer“', waehrend === 'Text wird noch erkannt', waehrend);
  await page.waitForFunction(() => document.getElementById('edOcr').hidden, null, { timeout: 180000 });
  const nach = await page.waitForFunction(() => /^1 \/ 1$/.test(document.getElementById('edSuchZahl').textContent) ? document.getElementById('edSuchZahl').textContent : null, null, { timeout: 15000 }).then(x => x.jsonValue()).catch(() => page.evaluate(() => document.getElementById('edSuchZahl').textContent));
  ok('danach findet die Suche „Zitronenbaum“ (1 / 1)', nach === '1 / 1', nach);
  const mark = await page.evaluate(() => [...document.querySelectorAll('#seiten .fund')].map(f => f.closest('.seite') && f.closest('.seite').dataset.i));
  ok('… und markiert es auf Seite 3', mark.length >= 1 && mark.every(i => i === '2'), mark);
  ok('alle 3 Seiten erkannt', await page.evaluate(i => window.__wfpdfScanText && window.__wfpdfScanText.id === i && window.__wfpdfScanText.gelesen === 3, id), await page.evaluate(() => window.__wfpdfScanText));
  await page.fill('#edSuche', 'Pflaumenkuchen'); await page.waitForTimeout(600);
  ok('ein Wort, das nicht dasteht: „kein Treffer“', await page.evaluate(() => document.getElementById('edSuchZahl').textContent) === 'kein Treffer');
  const gespeichert = await page.evaluate(async i => { const r = await window.WFP.DB.get('texte', i); return { ocr: r && r.ocr, woerter: r ? r.seiten.map(s => s.length) : null, text: r ? r.seiten.flat().map(a => a[0]).join(' ') : '' }; }, id);
  ok('Ergebnis gespeichert (Fach „texte“, ocr.erkannt = 3 Seiten)', gespeichert.ocr && gespeichert.ocr.erkannt.length === 3 && /Zitronenbaum/.test(gespeichert.text), gespeichert);

  console.log('— Neuladen: nichts läuft neu');
  await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.WFPLesekern, null, { timeout: 30000 });
  await page.evaluate(i => { window.__wfpdfScanText = null; window.__wfpdf.oeffneDok(i); }, id);
  await page.waitForSelector('#sc-ed.on'); await page.waitForTimeout(1500);
  ok('beim nächsten Öffnen keine neue Erkennung (kein Hinweis, keine Seite gelesen)', await page.evaluate(() => document.getElementById('edOcr').hidden && !window.__wfpdfScanText));
  await page.fill('#edSuche', 'Zitronenbaum');
  ok('die Suche findet das Wort sofort', await page.waitForFunction(() => document.getElementById('edSuchZahl').textContent === '1 / 1', null, { timeout: 5000 }).then(() => true).catch(() => false));
  const bk = await page.evaluate(async i => (await window.WFP.DB.get('docs', i)).briefkopf, id);
  if (process.env.ZEIGEN) console.log(JSON.stringify(bk), await page.evaluate(async i => window.WFP.Briefkopf.zeilenAusSeiten((await window.WFP.DB.get('texte', i)).seiten).slice(0, 8), id));
  ok('Briefkopf aus dem erkannten Text: Datum 03.11.2026 (vorher „ohne Briefdatum“)', bk && bk.datum && bk.datum.wert === '2026-11-03', bk && bk.datum);
  ok('Bibliothek: die Suche findet den gescannten Brief', await page.evaluate(async () => { document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 400)); const s = document.getElementById('bibSuche'); s.value = 'Zitronenbaum'; s.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 900)); return [...document.querySelectorAll('#dokGitter .dok')].length === 1; }));
  ok('keine Seitenfehler', !fehler.length, fehler);
} catch (e) { rot++; console.log('  ✗ ROT: Probe abgebrochen → ' + (e && e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
