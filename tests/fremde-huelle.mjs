/* Workfloh PDF — der Kern in einer fremden Hülle (1.2.15, Funde der Familienakte). Alles erfunden.
   A · bricht die Hülle ein Zeichnen ab (Heranzoomen), steht das nicht als Fehler in der Konsole; jeder andere Fehler schon
   B · lädt die Hülle eine neuere Fassung von pro-pdf-rein.js nach, spricht der Anschluss (WFP.PdfRein) mit ihr: ihre Bytes gelten als sauber,
       ihr gemeldeter Grund kommt an; was die ältere schrieb, bleibt bekannt
   WURZEL=<pfad> misst eine andere Kopie, NUR_TEIL=A|B nur einen Teil. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { PDFDocument } from 'pdf-lib';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TEIL = t => !process.env.NUR_TEIL || process.env.NUR_TEIL === t;
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + (JSON.stringify(info) || '').slice(0, 500) : '')); } };
console.log('Workfloh PDF — der Kern in einer fremden Hülle');
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  // dieselbe Datei als „Fassung 99“, wie eine Hülle sie später nachlädt
  if (p === '/neuere.js') { const t = fs.readFileSync(path.join(WURZEL, 'assets/pro-pdf-rein.js'), 'utf8').replace(/var FASSUNG = \d+/, 'var FASSUNG = 99'); r.writeHead(200, { 'Content-Type': 'text/javascript' }); r.end(t); return; }
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser; try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const doc = await PDFDocument.create(); doc.addPage([595, 842]).drawText('Erfundenes Blatt', { x: 60, y: 700, size: 24 }); const B64 = Buffer.from(await doc.save()).toString('base64');
try {
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' })).newPage(), konsole = [], seite = [];
  page.on('console', m => { if (m.type() === 'error') konsole.push(m.text()); }); page.on('pageerror', e => seite.push(String(e)));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.__wfpdf && window.WFP && WFP.PdfRein && window.WFPPdfRein);

  if (TEIL('A')) {
    await page.evaluate(async b => { const w = window.__wfpdf; const [d] = await w.importDateien([new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'Blatt.pdf', { type: 'application/pdf' })], null, { still: true }); await w.oeffneDok(d.id); }, B64);
    // Blatt mit Schrift? Erst dann ist wirklich gezeichnet
    const tinte = () => page.evaluate(() => { const c = document.querySelector('.seite[data-i="0"] canvas'); if (!c || !c.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] < 90) return true; return false; });
    const bis = async (f, ms = 10000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await page.waitForTimeout(50); } return false; };
    ok('A: das Blatt ist gezeichnet', await bis(tinte));
    // Beim nächsten Zeichnen greift die „Hülle“ ein: abbrechen mit dem echten cancel() von pdf.js, oder ein echter Fehler
    const eingreifen = art => page.evaluate(art => { const pdf = window.__wfpdf.S.pdf, alt = pdf.getPage; window.__name = ''; window.__dran = false;
      pdf.getPage = async function (n) { const p = await alt.call(pdf, n); pdf.getPage = alt; const r = p.render;
        p.render = function (o) { p.render = r; window.__dran = true; if (art === 'fehler') { window.__name = 'Error'; return { promise: Promise.reject(new Error('Zeichnen kaputt')) }; }
          const t = r.call(p, o); t.promise.catch(e => { window.__name = e.name; }); t.cancel(); return t; }; return p; }; }, art);
    konsole.length = 0; await eingreifen('abbruch'); await page.click('#zPlus');
    ok('A: das Zeichnen wurde wirklich abgebrochen (pdf.js meldet es)', await bis(() => page.evaluate(() => window.__name === 'RenderingCancelledException')), await page.evaluate(() => [window.__dran, window.__name]));
    await page.waitForTimeout(300);
    ok('A: ein abgebrochenes Zeichnen steht nicht als Fehler in der Konsole', konsole.length === 0, konsole);
    await page.click('#zPlus'); ok('A: beim nächsten Zoomen wird wieder gezeichnet', await bis(tinte));
    konsole.length = 0; await eingreifen('fehler'); await page.click('#zMinus'); await bis(() => konsole.length > 0, 5000);
    ok('A: ein anderer Fehler beim Zeichnen wird weiter gemeldet', konsole.length === 1 && /Zeichnen kaputt/.test(konsole[0]), konsole);
  }

  if (TEIL('B')) {
    const e = await page.evaluate(async () => {
      const P = WFP.PdfRein, neu = async () => { const d = await PDFLib.PDFDocument.create(); d.addPage([200, 200]); return d; }, aus = {};
      const alt = window.WFPPdfRein, frueher = await (await neu()).save(); aus.vorher = alt.istSauber(frueher);
      // eine ältere Fassung hat früher einen Grund gemeldet
      const mitGrund = async () => { const d = await neu(); Object.defineProperty(d, 'isEncrypted', { value: true }); await d.copyPages(await neu(), [0]); return d.save(); };
      const altGrund = await mitGrund(); aus.altGrund = P.grundVon(altGrund);
      await new Promise((gut, schlecht) => { const s = document.createElement('script'); s.src = 'neuere.js'; s.onload = gut; s.onerror = schlecht; document.head.appendChild(s); });
      aus.fassung = [alt.FASSUNG, window.WFPPdfRein.FASSUNG];
      const b = await (await neu()).save(); aus.kennt = [alt.istSauber(b), window.WFPPdfRein.istSauber(b)];
      const bau = await P.bauen(async () => ({ bytes: b })); aus.bauen = [(bau.hinweise || []).length, bau.grund || ''];
      const g = await mitGrund(); aus.neuGrund = P.grundVon(g); const d = {}; aus.vermerkt = P.vermerken(d, g) && d.pdfRest && d.pdfRest.grund;
      const e2 = { pdfRest: { grund: 'verschluesselt' } }; aus.weg = P.vermerken(e2, b, await P.erledigt(e2, b)); aus.rest = e2.pdfRest || null;
      const bf = await P.bauen(async () => ({ bytes: frueher })); aus.frueher = [(bf.hinweise || []).length, P.grundVon(altGrund)];
      const fremd = await P.bauen(async () => ({ bytes: new Uint8Array([1, 2, 3]) })); aus.fremd = (fremd.hinweise || []).length;
      const roh = window.WFPPdfRein.bytes; let dran = 0; window.WFPPdfRein.bytes = function () { dran++; return roh.apply(this, arguments); }; await P.original({ pages: [{}] }, new Uint8Array(b)); aus.original = dran;
      return aus;
    });
    ok('B: die neuere Fassung ist geladen, und nur sie kennt ihre Bytes', e.fassung[0] < 99 && e.fassung[1] === 99 && e.kennt[0] === false && e.kennt[1] === true, e);
    ok('B: sauber Geschriebenes gilt als sauber, ohne falsche Warnung', e.bauen[0] === 0 && !e.bauen[1], e);
    ok('B: ein Grund, den die neuere meldet, kommt am Dokument an', e.neuGrund === 'verschluesselt' && e.vermerkt === 'verschluesselt', e);
    ok('B: eine sauber geschriebene Fassung nimmt den Vermerk weg', e.weg === true && e.rest === null, e);
    ok('B: was die ältere schrieb, bleibt bekannt (sauber und mit Grund)', e.vorher && e.frueher[0] === 0 && e.altGrund === 'verschluesselt' && e.frueher[1] === 'verschluesselt', e);
    ok('B: Unbekanntes gilt weiter nicht als sauber', e.fremd === 1, e);
    ok('B: ein unverändertes Original geht durch die neuere Fassung', e.original === 1, e);
  }
  ok((process.env.NUR_TEIL || 'A') + ': keine Seitenfehler', !seite.length, seite);
} catch (e) { ok('läuft durch', false, String(e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
