/* Prüfung auf versteckte Anweisungen beim Öffnen (Klaus 2026-12-10): bis 60 Seiten von selbst, ab 61 einmal fragen.
   - ≤ 60 Seiten: Öffnen startet die Prüfung ohne Tipp; danach „✓ Geprüft“, Ergebnis am Dokument gespeichert
   - zweites Öffnen (nach dem Neuladen): keine neue Prüfung
   - Scan (nur Bild): zuerst die Texterkennung der Suche, DANACH die Prüfung (nie gleichzeitig); Erkennung nur einmal
   - 61 Seiten: einmal die Frage „Großes Dokument – jetzt prüfen?“; „Später“ = keine Prüfung, beim nächsten Öffnen keine Frage mehr;
     „Ja“ = Prüfung im Hintergrund mit „■ Abbrechen“; Abbrechen = wieder „noch nicht geprüft“
   Gegenprobe: node tests/gegenprobe_autopruefung.mjs */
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
const exe = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(fs.existsSync);
let browser;
try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
// jede Prüfung zählen (wer ruft wann; läuft dabei noch die Texterkennung der Suche?)
await ctx.addInitScript(() => {
  window.__pruefAufrufe = [];
  const warte = setInterval(() => {
    if (!window.WFP || !window.WFP.Eingang || window.WFP.Eingang.__gezaehlt) return;
    const alt = window.WFP.Eingang.pruefen; window.WFP.Eingang.__gezaehlt = true;
    window.WFP.Eingang.pruefen = function (name, b) { const o = document.getElementById('edOcr'); window.__pruefAufrufe.push({ name, ocrLaeuft: !!(o && !o.hidden), t: Date.now() }); return alt.apply(this, arguments); };
    clearInterval(warte);
  }, 5);
});
const page = await ctx.newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
const bereit = () => page.waitForFunction(() => window.__wfpdf && window.WFP.Eingang && window.WFP.Eingang.__gezaehlt, null, { timeout: 30000 });
const pdf = (seiten, name, bild) => page.evaluate(async ({ seiten, name, bild }) => {
  const doc = await PDFLib.PDFDocument.create(); const f = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  for (let i = 0; i < seiten; i++) {
    const p = doc.addPage([595.28, 841.89]);
    if (bild) { const c = document.createElement('canvas'); c.width = 1240; c.height = 1754; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111'; x.font = '36px sans-serif'; x.fillText('Gescannter Brief Seite ' + (i + 1), 120, 200); x.fillText('Bitte bis 15.12.2026 antworten', 120, 280);
      const png = await new Promise(r => c.toBlob(b => b.arrayBuffer().then(r), 'image/png')); p.drawImage(await doc.embedPng(png), { x: 0, y: 0, width: 595.28, height: 841.89 }); }
    else p.drawText('Erfundener Brief Seite ' + (i + 1) + ' mit gewoehnlichem Text', { x: 60, y: 760, size: 12, font: f });
  }
  const neu = await window.__wfpdf.importDateien([new File([await doc.save()], name, { type: 'application/pdf' })], null, { still: true });
  return neu[0].id;
}, { seiten, name, bild });
const geprueft = (id, ms) => page.evaluate(async ({ i, ms }) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const d = await window.WFP.DB.get('docs', i); if (d && d.pruefung) return true; await new Promise(r => setTimeout(r, 300)); } return false; }, { i: id, ms });
const stand = id => page.evaluate(async i => { const d = await window.WFP.DB.get('docs', i); return { pruefung: d.pruefung && d.pruefung.stand, gefragt: !!d.pruefGefragt }; }, id);
const zurueck = () => page.evaluate(async () => { for (const g of document.querySelectorAll('.dlg-grund')) g.remove(); if (document.getElementById('sc-ed').classList.contains('on')) document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 400)); });

try {
  await page.goto(URL0); await bereit();
  console.log('— bis 60 Seiten: von selbst');
  const klein = await pdf(3, 'Klein-3-Seiten.pdf', false);
  ok('nach dem Einlesen noch keine Prüfung (Prüfen startet nicht beim Einlesen)', await page.evaluate(() => window.__pruefAufrufe.length === 0));
  await page.evaluate(i => window.__wfpdf.oeffneDok(i), klein);
  await page.waitForFunction(() => window.__pruefAufrufe.length >= 1, null, { timeout: 30000 }).catch(() => {});
  ok('Öffnen startet die Prüfung ohne Tipp', await page.evaluate(() => window.__pruefAufrufe.length === 1), await page.evaluate(() => window.__pruefAufrufe));
  await geprueft(klein, 60000);
  const s1 = await stand(klein);
  ok('Ergebnis „sauber“ am Dokument gespeichert', s1.pruefung === 'sauber', s1);
  ok('Editor zeigt „✓ Geprüft“', await page.waitForFunction(() => document.querySelector('#edPruefung [data-pruefung="sauber"]'), null, { timeout: 10000 }).then(() => true).catch(() => false));

  console.log('— Scan: erst Texterkennung, danach Prüfung');
  const scan = await pdf(2, 'Scan-2-Seiten.pdf', true);
  await zurueck(); await page.evaluate(i => { window.__pruefAufrufe.length = 0; window.__wfpdfScanText = null; window.__wfpdf.oeffneDok(i); }, scan);
  await page.waitForFunction(() => window.__pruefAufrufe.length >= 1, null, { timeout: 180000 }).catch(() => {});
  const a = await page.evaluate(() => ({ aufrufe: window.__pruefAufrufe, scan: window.__wfpdfScanText }));
  ok('Prüfung startet erst, wenn die Texterkennung fertig ist (nie gleichzeitig)', a.aufrufe.length === 1 && a.aufrufe[0].ocrLaeuft === false && a.scan && a.scan.gelesen === 2, a);
  await geprueft(scan, 180000);
  ok('Scan: Prüfergebnis gespeichert', !!(await stand(scan)).pruefung, await stand(scan));

  console.log('— zweites Öffnen: nichts läuft neu');
  await page.reload(); await bereit();
  await page.evaluate(i => { window.__wfpdfScanText = null; window.__wfpdf.oeffneDok(i); }, scan);
  await page.waitForSelector('#sc-ed.on'); await page.waitForTimeout(2500);
  ok('weder Prüfung noch Texterkennung laufen erneut', await page.evaluate(() => window.__pruefAufrufe.length === 0 && !window.__wfpdfScanText), await page.evaluate(() => [window.__pruefAufrufe, window.__wfpdfScanText]));

  console.log('— 61 Seiten: einmal fragen');
  await zurueck(); await page.evaluate(() => { window.__pruefAufrufe.length = 0; });
  const gross = await pdf(61, 'Gross-61-Seiten.pdf', false);
  await page.evaluate(i => window.__wfpdf.oeffneDok(i), gross);
  const frage = await page.waitForFunction(() => { const d = document.querySelector('.dlg [data-pruef-frage]'); return d ? d.closest('.dlg').innerText : null; }, null, { timeout: 15000 }).then(x => x.jsonValue()).catch(() => null);
  ok('Frage „Großes Dokument – jetzt prüfen?“ mit „Ja“ und „Später“', !!frage && /Großes Dokument – jetzt prüfen\?/.test(frage) && /Ja/.test(frage) && /Später/.test(frage), frage);
  ok('ohne Antwort startet keine Prüfung', await page.evaluate(() => window.__pruefAufrufe.length === 0));
  await page.click('.dlg [data-n]'); await page.waitForTimeout(800);
  ok('„Später“: keine Prüfung, „noch nicht geprüft“ bleibt', await page.evaluate(() => window.__pruefAufrufe.length === 0) && (await stand(gross)).pruefung === undefined && await page.evaluate(() => !!document.querySelector('#edPruefung [data-pruefung="offen"]')));
  await zurueck(); await page.evaluate(i => window.__wfpdf.oeffneDok(i), gross); await page.waitForTimeout(1500);
  ok('beim nächsten Öffnen keine Frage mehr (gemerkt)', await page.evaluate(() => !document.querySelector('.dlg [data-pruef-frage]')) && (await stand(gross)).gefragt);
  await zurueck();
  const gross2 = await pdf(61, 'Gross-61-Seiten-b.pdf', false);
  await page.evaluate(i => window.__wfpdf.oeffneDok(i), gross2);
  await page.waitForSelector('.dlg [data-pruef-frage]', { timeout: 15000 });
  await page.click('.dlg [data-j]');
  await page.waitForFunction(() => window.__pruefAufrufe.length >= 1, null, { timeout: 30000 }).catch(() => {});
  ok('„Ja“: die Prüfung läuft im Hintergrund, mit „■ Abbrechen“', await page.evaluate(() => window.__pruefAufrufe.length === 1) && await page.waitForSelector('#edPruefung [data-pruef-abbrechen]', { timeout: 5000 }).then(() => true).catch(() => false));
  await page.click('#edPruefung [data-pruef-abbrechen]');
  await page.waitForFunction(() => document.querySelector('#edPruefung [data-pruefung="offen"]'), null, { timeout: 60000 }).catch(() => {});
  ok('Abbrechen: Ergebnis verworfen, wieder „noch nicht geprüft“', (await stand(gross2)).pruefung === undefined && await page.evaluate(() => !!document.querySelector('#edPruefung [data-pruefung="offen"]')), await stand(gross2));
  ok('keine Seitenfehler', !fehler.length, fehler);
} catch (e) { rot++; console.log('  ✗ ROT: Probe abgebrochen → ' + (e && e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
