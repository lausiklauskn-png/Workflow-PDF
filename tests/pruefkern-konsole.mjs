/* Prüfkern ohne Tesseract-Diagnose in der Konsole (1.2.3, Befund aus der CI von Workflow PDF Pro, 2026-12-10).
   Seit der Prüfung beim Öffnen (1.2.2) schrieb der Tesseract-Worker des Prüfkerns manchmal Diagnosesätze als console.error
   („Image too small to scale!! (2x36 …)“, „Line cannot be recognized!!“) — e2e „keine Fehler in der Konsole“ wurde dort rot.
   Der Fix liegt an der Quelle (Auslieferung-Pruefer: debug_file '/dev/null' für den Worker), hier byte-gleich übernommen.
   A  fest: der Worker des Prüfkerns bekommt debug_file '/dev/null' (aufgezeichnet an Tesseract.createWorker/setParameters),
      bevor er das erste Bild liest. Mit dem alten Kern rot.
   B  echt: ein Scan mit 2 px schmalen Strichen und Splittern wird beim Öffnen geprüft — danach kein Konsolenfehler.
      ⚠ Hier im Behälter ließ sich die Meldung mit dem alten Kern nicht hervorrufen (e2e 2 × grün, eigene Bilder ohne Meldung);
      B ist deshalb ein Wächter, kein Nachweis. Der Nachweis ist A.
   Gegenprobe: node tests/gegenprobe_pruefkern-konsole.mjs */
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
const konsole = []; page.on('console', m => { if (m.type() === 'error') konsole.push(m.text()); });
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
// Jede Tesseract-Einrichtung aufzeichnen: woher (Prüfkern?), Einstellungen, setParameters, und ob vor dem ersten recognize
await page.addInitScript(() => {
  window.__tess = [];
  /* Am Tesseract-Objekt selbst einhängen (der Lesekern fängt die Zuweisung an window.Tesseract schon ab und hüllt
     createWorker ein; ein eigener Zugriffshaken auf window würde ihn verdrängen). Eingehängt wird außen herum. */
  const haken = setInterval(() => {
    const T = window.Tesseract; if (!T || T.__aufgezeichnet || typeof T.createWorker !== 'function') return;
    const cw = T.createWorker;
    T.createWorker = async function (sprachen, oem, cfg, init) {
      const e = { pruefkern: /pruefer-anhang\.js/.test(new Error().stack || ''), sprachen: String(sprachen), cfg: cfg ? JSON.parse(JSON.stringify(cfg)) : null, init: init ? JSON.parse(JSON.stringify(init)) : null, param: [], vorErstemLesen: null };
      window.__tess.push(e);
      const w = await cw.apply(this, arguments);
      const sp = w.setParameters.bind(w), rc = w.recognize.bind(w);
      w.setParameters = p => { e.param.push(Object.assign({}, p)); return sp(p); };
      w.recognize = function () { if (e.vorErstemLesen === null) e.vorErstemLesen = e.param.map(p => Object.assign({}, p)); return rc.apply(this, arguments); };
      return w;
    };
    try { Object.defineProperty(T, '__aufgezeichnet', { value: true }); } catch (_) {}
  }, 2);
});

try {
  await page.goto(URL0); await page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.Eingang, null, { timeout: 30000 });
  console.log('— Scan mit 2 px schmalen Strichen: Prüfung beim Öffnen');
  const id = await page.evaluate(async () => {
    const d = await PDFLib.PDFDocument.create();
    for (let s = 1; s <= 2; s++) {
      const c = document.createElement('canvas'); c.width = 1000; c.height = 1400; const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; g.font = '36px sans-serif';
      g.fillText('Lieferschein Seite ' + s, 80, 140); g.fillText('Musterfirma Beispiel', 80, 200);
      for (let i = 0; i < 14; i++) { g.fillRect(80 + i * 60, 320, 36, 2); g.fillRect(80 + i * 60, 420, 2, 36); g.fillRect(90 + i * 60, 520 + (i % 4) * 9, 2, 2); }
      g.font = '7px sans-serif'; g.fillText('kleingedruckt ganz unten', 80, 1300);
      const png = await new Promise(ok => c.toBlob(b => b.arrayBuffer().then(ok), 'image/png'));
      d.addPage([595, 833]).drawImage(await d.embedPng(png), { x: 0, y: 0, width: 595, height: 833 });
    }
    const neu = await window.__wfpdf.importDateien([new File([await d.save()], 'Striche-Scan.pdf', { type: 'application/pdf' })], null, { still: true });
    return neu[0].id;
  });
  await page.evaluate(i => window.__wfpdf.oeffneDok(i), id);
  const fertig = await page.evaluate(async i => { const t0 = Date.now(); while (Date.now() - t0 < 600000) { const d = await window.WFP.DB.get('docs', i); if (d && d.pruefung) return d.pruefung.stand; await new Promise(r => setTimeout(r, 300)); } return null; }, id);
  ok('die Prüfung beim Öffnen lief durch', !!fertig, fertig);
  const t = await page.evaluate(() => window.__tess);
  const kern = t.filter(e => e.pruefkern);
  ok('der Prüfkern hat einen eigenen Tesseract-Worker eingerichtet (aufgezeichnet)', kern.length >= 1, t.map(e => ({ kern: e.pruefkern, sprachen: e.sprachen })));
  const stumm = e => (e.cfg && e.cfg.debug_file === '/dev/null') || (e.init && e.init.debug_file === '/dev/null') || (e.vorErstemLesen || []).some(p => p.debug_file === '/dev/null');
  ok('A: der Worker des Prüfkerns schreibt keine Diagnose (debug_file /dev/null, vor dem ersten Lesen)', kern.length >= 1 && kern.every(stumm), kern);
  ok('B: keine Fehler in der Konsole nach der Prüfung des Scans', konsole.length === 0, konsole);
  ok('keine Seitenfehler', !fehler.length, fehler);
} catch (e) { rot++; console.log('  ✗ ROT: Probe abgebrochen → ' + (e && e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
