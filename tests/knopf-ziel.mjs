/* Knopf zeigt das Ziel, nicht den Zustand (Klaus 2026-12-10: „Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf
   stehen – nicht, was gerade ist.“). Workflow PDF hat vier Sprachen (DE · EN · RU · AR) → der Sprachknopf oben zeigt das
   Übersetzungs-Symbol (Material Symbols „translate“, Inline-SVG, kein 🌐), heißt „Sprache“ und öffnet die Auswahl mit Haken.
   - auf Deutsch UND auf Englisch: kein Sprachkürzel auf dem Knopf, Name/Hinweis „Sprache“ bzw. „Language“, translate-SVG, kein 🌐
   - mit genau zwei Sprachen (in der Probe gestellt): der Knopf zeigt das Ziel („EN“ bzw. „DE“) und schaltet direkt um
   - die Auswahl: genau die aktive Sprache hat ✓ und aria-current; nach dem Wechsel wandert der Haken mit
   - bei 320 px steht der Knopf in der Kopfzeile, ohne „Workfloh PDF“ abzuschneiden
   Gegenprobe: node tests/gegenprobe_knopf-ziel.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 600) : '')); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.svg': 'image/svg+xml' };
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
const KUERZEL = /\b(DE|EN|RU|AR)\b/;
const knopf = p => p.evaluate(() => { const b = document.getElementById('btnSprache'); const r = b.getBoundingClientRect();
  const s = b.querySelector('svg[data-ms-translate]');
  return { text: b.textContent.trim(), sichtbar: b.innerText.trim(), aria: b.getAttribute('aria-label'), title: b.title,
    globus: !!b.querySelector('[data-strich="🌐"]') || b.textContent.includes('🌐'), translate: !!s && s.getAttribute('viewBox') === '0 -960 960 960' && /^m475-80 185-480h79L924-80/.test((s.querySelector('path') || {}).getAttribute ? s.querySelector('path').getAttribute('d') : ''),
    fremd: [...b.querySelectorAll('img,use,link')].map(e => e.getAttribute('src') || e.getAttribute('href')).filter(Boolean), breit: r.width, hoch: r.height }; });
const liste = p => p.evaluate(() => [...document.querySelectorAll('.dlg [data-sp]')].map(b => ({ code: b.dataset.sp, haken: (b.querySelector('[data-sprach-haken]') || {}).textContent || '', aktuell: b.getAttribute('aria-current') === 'true' })));
const fehler = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); page.on('pageerror', e => fehler.push(String(e)));
  await page.goto(URL0); await page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.Sprache);
  console.log('— auf Deutsch');
  let k = await knopf(page);
  ok('DE: auf dem Knopf steht kein Sprachkürzel (nicht der Zustand)', !KUERZEL.test(k.text) && !KUERZEL.test(k.sichtbar), k);
  ok('DE: der Knopf heißt „Sprache“ (Name und Hinweis) und zeigt das Übersetzungs-Symbol (translate-SVG)', k.aria === 'Sprache' && k.title === 'Sprache' && k.translate, k);
  ok('DE: kein Globus 🌐 (Klaus liest ihn als „www“) und nichts von außen geladen (Inline-SVG)', !k.globus && !k.fremd.length, k);
  await page.click('#btnSprache'); await page.waitForSelector('.dlg [data-sp]');
  let l = await liste(page);
  ok('DE: die Auswahl zeigt alle vier Sprachen', l.map(x => x.code).join() === 'de,en,ru,ar', l);
  ok('DE: genau Deutsch trägt den Haken (✓, aria-current)', l.filter(x => x.haken === '✓' && x.aktuell).map(x => x.code).join() === 'de' && l.filter(x => x.haken || x.aktuell).length === 1, l);
  await page.click('.dlg [data-sp="en"]');
  await page.waitForFunction(() => WFP.Sprache.lang === 'en');
  l = await liste(page);
  ok('nach dem Wechsel wandert der Haken zu English', l.filter(x => x.haken === '✓' && x.aktuell).map(x => x.code).join() === 'en' && l.filter(x => x.haken || x.aktuell).length === 1, l);
  await page.click('.dlg [data-x]');
  console.log('— auf Englisch');
  k = await knopf(page);
  ok('EN: auf dem Knopf steht kein Sprachkürzel (weder EN noch DE)', !KUERZEL.test(k.text) && !KUERZEL.test(k.sichtbar), k);
  ok('EN: der Knopf heißt „Language“ (Name und Hinweis übersetzt), translate-SVG, kein 🌐', k.aria === 'Language' && k.title === 'Language' && k.translate && !k.globus, k);
  await page.reload(); await page.waitForFunction(() => window.__wfpdf && WFP.Sprache.lang === 'en');
  k = await knopf(page);
  ok('EN nach dem Neuladen: weiter „Language“, kein Kürzel', !KUERZEL.test(k.text) && k.aria === 'Language', k);
  await page.click('#btnSprache'); await page.waitForSelector('.dlg [data-sp]');
  l = await liste(page);
  ok('EN nach dem Neuladen: der Haken steht bei English', l.filter(x => x.haken === '✓' && x.aktuell).map(x => x.code).join() === 'en', l);
  await ctx.close();

  console.log('— genau zwei Sprachen (gestellt): der Knopf zeigt das Ziel');
  const c4 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p4 = await c4.newPage(); p4.on('pageerror', e => fehler.push(String(e)));
  await p4.goto(URL0); await p4.waitForFunction(() => window.__wfpdf && WFP.Sprache);
  const zwei = await p4.evaluate(async () => {
    const L = WFP.Sprache.SPRACHEN; L.splice(2);                       // nur Deutsch und Englisch
    document.dispatchEvent(new CustomEvent('wfp-sprache', { detail: WFP.Sprache.lang }));
    const b = document.getElementById('btnSprache'), lies = () => ({ text: b.textContent.trim(), svg: !!b.querySelector('svg'), lang: WFP.Sprache.lang, dlg: !!document.querySelector('.dlg [data-sp]') });
    const vor = lies(); b.click(); await new Promise(r => setTimeout(r, 150)); const nach = lies();
    b.click(); await new Promise(r => setTimeout(r, 150)); const zurueck = lies();
    return { vor, nach, zurueck };
  });
  ok('2 Sprachen, Seite deutsch: der Knopf zeigt „EN“ (das Ziel), kein Symbol', zwei.vor.text === 'EN' && !zwei.vor.svg && zwei.vor.lang === 'de', zwei);
  ok('2 Sprachen: ein Tipp schaltet direkt auf Englisch, danach steht „DE“ da (keine Liste)', zwei.nach.lang === 'en' && zwei.nach.text === 'DE' && !zwei.nach.dlg, zwei);
  ok('2 Sprachen: noch ein Tipp – zurück auf Deutsch, „EN“', zwei.zurueck.lang === 'de' && zwei.zurueck.text === 'EN', zwei);
  await c4.close();

  console.log('— (2) Sperr-Knopf · (3) kein Symbol täuscht einen Zustand vor');
  const c3 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p3 = await c3.newPage(); p3.on('pageerror', e => fehler.push(String(e)));
  await p3.goto(URL0); await p3.waitForFunction(() => window.__wfpdf && window.PDFLib);
  const sperre = await p3.evaluate(() => [...document.querySelectorAll('button, [role="button"]')].filter(b => !b.closest('[id^="sbkim-"],[class*="sbkim"]'))
    .map(b => b.textContent + ' ' + (b.title || '') + ' ' + (b.getAttribute('aria-label') || '')).filter(t => /🔒|🔓|\bsperren\b|entsperren/i.test(t)));
  ok('(2) Workflow PDF hat keinen Sperr-Knopf (sonst muss er 🔓 + „Jetzt sperren“ zeigen — dann diese Zeile ersetzen)', sperre.length === 0, sperre);
  ok('(3) bei offener Seite steht nirgends ein geschlossenes Schloss 🔒', await p3.evaluate(() => !document.body.textContent.includes('🔒') && !document.querySelector('[data-strich="🔒"]')));
  const id = await p3.evaluate(async () => {
    const d = await PDFLib.PDFDocument.create(); d.addPage([300, 300]);
    const neu = await window.__wfpdf.importDateien([new File([await d.save()], 'Knopfprobe.pdf', { type: 'application/pdf' })], null, { still: true });
    return neu[0].id;
  });
  await p3.waitForSelector(`.dok[data-id="${id}"] [data-haken]`);
  const haken = () => p3.evaluate(i => { const h = document.querySelector(`.dok[data-id="${i}"] [data-haken]`); return { text: h.textContent.trim(), gedrueckt: h.getAttribute('aria-pressed') }; }, id);
  let hk = await haken();
  ok('(3) Auswahl-Kästchen an der Karte: kein Haken, solange nicht gewählt', hk.text === '' && hk.gedrueckt === 'false', hk);
  await p3.evaluate(i => window.__wfpdf.dlg.wahlUmschalten(i), id);
  hk = await haken();
  ok('(3) … und ✓ erst, wenn gewählt', hk.text === '✓' && hk.gedrueckt === 'true', hk);
  await p3.evaluate(() => window.__wfpdf.dlg.wahlEnde());
  const marke = await p3.evaluate(async i => {
    const d = window.__wfpdf.S.docs.find(x => x.id === i); d.pruefung = { stand: 'ungeprueft', funde: [], hinweise: [], herkunft: [], angaben: [], zeit: new Date().toISOString() };
    window.__wfpdf.suche.zeichneBibliothek(); await new Promise(r => setTimeout(r, 200));
    const m = document.querySelector(`.dok[data-id="${i}"] [data-pruefung="ungeprueft"]`); return m ? m.textContent.trim() : null;
  }, id);
  ok('Text nennt das Ziel: „? Nicht ganz geprüft · Prüfbericht“ (Symbol = Zustand, Text = was der Tipp öffnet)', !!marke && /Prüfbericht/.test(marke) && /^\?/.test(marke), marke);
  await c3.close();

  console.log('— Kopfzeile bei 320 px');
  const c2 = await browser.newContext({ viewport: { width: 320, height: 700 }, hasTouch: true });
  const p2 = await c2.newPage(); p2.on('pageerror', e => fehler.push(String(e)));
  await p2.goto(URL0); await p2.waitForFunction(() => window.__wfpdf);
  const m = await p2.evaluate(() => { const n = document.querySelector('.marke-name'); const b = document.getElementById('btnSprache').getBoundingClientRect();
    return { name: n ? n.scrollWidth <= n.clientWidth + 1 : null, knopfDa: b.width > 20 && b.right <= innerWidth + 0.5, quer: document.documentElement.scrollWidth <= innerWidth }; });
  ok('320 px: Knopf sichtbar, „Workfloh PDF“ nicht abgeschnitten, kein Querlaufen', m.name !== false && m.knopfDa && m.quer, m);
  await c2.close();
  ok('keine Seitenfehler', !fehler.length, fehler);
} catch (e) { rot++; console.log('  ✗ ROT: Probe abgebrochen → ' + (e && e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
