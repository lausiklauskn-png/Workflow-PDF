/* Drei-Tasten-Leiste von Android und Bildschirmtastatur (1.2.9): nichts Bedienbares liegt darunter. Hochkant 48 px unten, quer 48 px an einer Seite.
   Die Ränder kommen auf zwei Wegen: gemeldet vom Gerät (env, über CDP gestellt) und gesetzt an :root (so macht es die Pro-Hülle).
   Die Tastatur ist gestellt (visualViewport kleiner als die Seite). WURZEL=<Ordner> prüft einen anderen Stand. Gegenprobe: node tests/gegenprobe_tastenleiste.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 500) : '')); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
let browser;
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const ctx = await browser.newContext({ viewport: { width: 380, height: 800 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await ctx.newPage(); page.setDefaultTimeout(20000);
const fehler = []; page.on('pageerror', e => fehler.push(String(e))); const cdp = await ctx.newCDPSession(page);
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.__wfpdf && window.PDFLib && WFP.Scanner);
await page.evaluate(async () => {
  WFP.Eingang.pruefen = async () => ({ stand: 'sauber', art: 'pdf', kern: WFP.Eingang.KERN_STAND, funde: [], angaben: [], hinweise: [], zeit: '' });
  const d = await PDFLib.PDFDocument.create(); d.addPage([595, 842]).drawText('Erfundenes Formular Musterstadt', { x: 60, y: 780, size: 14 }); const by = await d.save();
  for (let i = 0; i < 9; i++) await window.__wfpdf.importDateien([new File([by], `Erfunden ${i}.pdf`, { type: 'application/pdf' })], null, { still: true });
  window.__id = window.__wfpdf.S.docs[0].id;
});
const zu = () => page.evaluate(async () => { document.querySelectorAll('.dlg-grund').forEach(g => g.remove()); document.getElementById('toast').classList.remove('an'); if (WFP.Scanner.zustand()) WFP.Scanner.schliessen(); if (document.getElementById('sc-ed').classList.contains('on')) document.getElementById('edZurueck').click(); for (let i = 0; i < 60 && window.__wfpdf.S.doc; i++) await new Promise(r => setTimeout(r, 30)); });
/* Alles Bedienbare in „wo“, soweit es zu sehen ist (in rollbaren Leisten der sichtbare Teil), liegt in der freien Fläche; Rollbares wird vorher ans Ende gerollt */
const verdeckt = (wo, frei, rollen) => page.evaluate(({ wo, frei, rollen }) => {
  const aus = [], el = document.querySelector(wo); if (!el) return ['fehlt: ' + wo];
  if (rollen) { for (const e of [document.scrollingElement, el, ...el.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 2) e.scrollTop = 99999; }
  let n = 0; for (const e of el.querySelectorAll('button,a,input,select,textarea,summary')) { const b = e.getBoundingClientRect(), g = { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height }; if (g.width < 2 || g.height < 2 || g.bottom <= 0 || g.top >= innerHeight) continue; if (getComputedStyle(e).visibility === 'hidden') continue;
    let p = e.parentElement, weg = false; while (p && p !== el.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden/.test(s.overflowX + s.overflowY)) { const q = p.getBoundingClientRect(); if (g.left >= q.right - 1 || g.right <= q.left + 1 || g.top >= q.bottom - 1 || g.bottom <= q.top + 1) weg = true; else { g.left = Math.max(g.left, q.left); g.right = Math.min(g.right, q.right); g.top = Math.max(g.top, q.top); g.bottom = Math.min(g.bottom, q.bottom); } } p = p.parentElement; } if (weg) continue; n++;
    if (g.bottom > frei.u + 1 || (g.top < (frei.o || 0) - 1 && g.bottom > 1 && !rollen) || g.left < frei.l - 1 || (g.right > frei.r + 1 && g.left < frei.r)) aus.push((e.id || e.textContent.trim().slice(0, 24) || e.tagName) + ' ' + [g.left, g.top, g.right, g.bottom].map(Math.round)); }
  return n ? aus : ['nichts Bedienbares in ' + wo]; }, { wo, frei, rollen });
const LAGEN = [['hoch, 30 px oben und 48 px unten', 380, 800, { top: 30, bottom: 48 }], ['quer, 48 px rechts', 800, 380, { right: 48 }], ['quer, 48 px links', 800, 380, { left: 48 }]];
let gemeldet = true; try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} }); } catch (_) { gemeldet = false; console.log('  ⊘ dieses Chromium kann die gemeldeten Ränder nicht stellen: gemessen wird nur der Weg über :root'); }
for (const weg of ['gesetzt', ...(gemeldet ? ['gemeldet'] : [])]) for (const [lage, w, h, rand] of LAGEN) {
  await zu(); await page.setViewportSize({ width: w, height: h });
  if (weg === 'gemeldet') { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: rand }); await page.evaluate(() => ['top', 'bottom', 'left', 'right'].map(x => '--safe-area-inset-' + x).forEach(k => document.documentElement.style.removeProperty(k))); }
  else await page.evaluate(r => { const s = document.documentElement.style; for (const x of ['top', 'bottom', 'left', 'right']) s.setProperty('--safe-area-inset-' + x, (r[x] || 0) + 'px'); }, rand);
  const frei = { u: h - (rand.bottom || 0), l: rand.left || 0, r: w - (rand.right || 0), o: rand.top || 0 }, wo = `${weg}, ${lage}`;
  await page.waitForTimeout(200); await page.evaluate(() => document.querySelectorAll('html,body,#app').forEach(e => { e.scrollTop = 0; })); let v = [...await verdeckt('.kopf', frei), ...await verdeckt('#sc-bib', frei, true)]; v.push(...await page.evaluate(f => ['versionFuss', 'rechtFuss'].map(i => [i, document.getElementById(i).getBoundingClientRect()]).filter(([, g]) => g.height && g.bottom > f.u).map(([i, g]) => i + ' ' + Math.round(g.bottom)), frei)); ok(`${wo}: Kopf und Bibliothek bis ganz unten`, !v.length, v);
  await page.evaluate(() => window.__wfpdf.dlg.toast('Erfundene Meldung', { text: 'Rückgängig', tun() {} })); await page.waitForTimeout(400); v = await verdeckt('#toast', frei).then(async x => x.concat(await page.evaluate(f => { const g = document.getElementById('toast').getBoundingClientRect(); return g.bottom > f.u || g.left < f.l || g.right > f.r ? ['Meldung ' + [g.left, g.right, g.bottom].map(Math.round)] : []; }, frei))); ok(`${wo}: Meldung mit „Rückgängig“`, !v.length, v);
  await page.evaluate(() => window.__wfpdf.dlg.einstellungen()); await page.waitForSelector('.dlg'); await page.waitForTimeout(150); v = await verdeckt('.dlg', frei, true); ok(`${wo}: langer Dialog, ans Ende gerollt`, !v.length, v); await zu();
  await page.evaluate(() => window.__wfpdf.oeffneDok(window.__id)); await page.evaluate(() => document.getElementById('mBearbeiten').click()); await page.waitForTimeout(300); v = await page.evaluate(() => { scrollTo(0, 0); const g = document.getElementById('sc-ed').getBoundingClientRect(); return g.bottom > innerHeight + 1 ? ['Editor ragt hinaus: ' + Math.round(g.bottom)] : []; }); v.push(...await verdeckt('#sc-ed', frei, true)); ok(`${wo}: Editor mit Fuß`, !v.length, v); await zu();
  await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 850; const x = c.getContext('2d'); x.fillStyle = '#eee'; x.fillRect(0, 0, 600, 850); const b = await new Promise(r => c.toBlob(r, 'image/jpeg')), n = () => {}; WFP.Scanner.oeffnen({ titel: 'Probe', fertigText: 'Fertig', toast: n, dialog: n, frage: async () => true, fortschritt: () => ({ setze: n, zu: n }), laden: n, ablegen: null, fertig: n }); await WFP.Scanner.hinzu([new File([b], 'Blatt.jpg', { type: 'image/jpeg' })]); });
  await page.waitForTimeout(400); v = await verdeckt('.scan', frei, true); ok(`${wo}: Scanner, ans Ende gerollt`, !v.length, v); await zu();
  // Mycel-Fenster (Modul 23 aus Sage, seit 1.2.13 mit denselben Rändern)
  await page.waitForFunction(() => window.WFP_KNOTEN_BEREIT === true, null, { timeout: 40000 }); await page.evaluate(() => { document.getElementById('edZurueck').click(); window.SbkimRendezvousUI.show(); }); await page.waitForTimeout(400); v = await verdeckt('#sbkim-rdv-panel', frei, true); ok(`${wo}: Mycel-Fenster, ans Ende gerollt`, !v.length, v);
  await page.evaluate(() => window.SbkimRendezvousUI.hide());
}
{ await zu(); const oben = async () => { await page.waitForTimeout(300); return page.evaluate(() => { const g = document.getElementById('sbkim-rdv-panel').getBoundingClientRect(), e = document.elementFromPoint(g.left + g.width / 2, g.top + 60); return e && (e.closest('#sbkim-rdv-panel') ? 'Mycel' : e.closest('.dlg-grund') ? 'Dialog' : e.tagName); }); };
  await page.setViewportSize({ width: 900, height: 700 }); await page.evaluate(() => window.SbkimRendezvousUI.show()); const a = await oben(); await page.evaluate(() => window.__wfpdf.dlg.einstellungen()); const b = await oben(); await zu(); const c = await oben(); await page.evaluate(() => window.SbkimRendezvousUI.hide());
  ok('ein Dialog liegt über dem Mycel-Fenster, danach ist es wieder vorn', a === 'Mycel' && b === 'Dialog' && c === 'Mycel', [a, b, c]); }
// Eingebettet in einer App, die die Ränder selbst freihält: der Kern rückt nichts ein
await page.evaluate(() => { const s = document.documentElement; for (const x of ['top', 'bottom', 'left', 'right']) s.style.setProperty('--safe-area-inset-' + x, '48px'); s.dataset.sicher = 'aussen'; });
ok('data-sicher="aussen": alle Ränder 0', await page.evaluate(() => getComputedStyle(document.querySelector('#toast')).bottom === '22px' && getComputedStyle(document.querySelector('.kopf')).borderLeftWidth === '0px' && getComputedStyle(document.querySelector('.kopf')).paddingTop === '4px')); await page.evaluate(() => { delete document.documentElement.dataset.sicher; });
// Die Pro-App ersetzt genau diese Zeile beim Bündeln (tools/native/prepare-web.mjs) und bricht ab, wenn sie anders lautet
ok('die viewport-Zeile steht wortgleich da (Pro-App, prepare-web)', fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8').split('content="width=device-width,initial-scale=1,viewport-fit=cover"').length === 2);
// Ohne Ränder bleibt alles, wie es war
await page.evaluate(() => ['top', 'bottom', 'left', 'right'].map(x => '--safe-area-inset-' + x).forEach(k => document.documentElement.style.removeProperty(k))); if (gemeldet) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
await page.setViewportSize({ width: 380, height: 800 });
ok('ohne Tastenleiste ändert sich kein Abstand', await page.evaluate(() => { const s = (q, k) => getComputedStyle(document.querySelector(q))[k]; return s('#toast', 'bottom') === '22px' && s('#sc-bib', 'paddingBottom') === '14px' && s('.ed-fuss', 'paddingBottom') === '4px' && s('.kopf', 'borderLeftWidth') === '0px'; }), await page.evaluate(() => ['#toast', '#sc-bib', '.ed-fuss'].map(q => [getComputedStyle(document.querySelector(q)).bottom, getComputedStyle(document.querySelector(q)).paddingBottom])));
// Tastatur: 300 px liegen über der Seite
const tastatur = t => page.evaluate(t => { const v = window.visualViewport; Object.defineProperty(v, 'height', { configurable: true, get: () => innerHeight - t }); v.dispatchEvent(new Event('resize')); }, t);
await page.evaluate(() => document.documentElement.style.setProperty('--safe-area-inset-bottom', '48px'));
await page.evaluate(() => window.__wfpdf.oeffneDok(window.__id)); await page.evaluate(() => document.getElementById('mBearbeiten').click()); await tastatur(300); await page.waitForTimeout(200); const fk = { u: 500, l: 0, r: 380 };
{ const v = await verdeckt('#sc-ed', fk, true); ok('Tastatur offen: der Editor-Fuß steht darüber', !v.length, v); }
{ await page.evaluate(() => window.__wfpdf.dlg.einstellungen()); await page.waitForSelector('.dlg'); const v = await verdeckt('.dlg', fk, true); ok('Tastatur offen: der Dialog lässt sich ganz erreichen', !v.length, v); await page.evaluate(() => document.querySelectorAll('.dlg-grund').forEach(g => g.remove())); }
{ await page.evaluate(() => window.__wfpdf.dlg.toast('Erfundene Meldung')); await page.waitForTimeout(400); const g = await page.evaluate(() => document.getElementById('toast').getBoundingClientRect().bottom); ok('Tastatur offen: die Meldung steht darüber', g <= 500, g); }
await tastatur(60); await page.waitForTimeout(100); ok('eine kleine Änderung (Adressleiste) gilt nicht als Tastatur', await page.evaluate(() => document.documentElement.style.getPropertyValue('--tastatur')) === '0px');
ok('keine Skriptfehler', !fehler.length, fehler);
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
