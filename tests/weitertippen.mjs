/* Weitertippen, während die Seiten neu entstehen (1.2.8) — alle Dokumente und Namen erfunden.
   Befund: beim Drehen des Geräts oder Teilen des Bildschirms warf das Neuzeichnen das Feld weg, in das getippt wurde („Mara Te“ statt
   „Mara Testfeld“). Und wer tippte, während dasselbe Dokument neu geöffnet wurde, verlor die Zeichen aus dieser Zeit.
   Die Reihenfolge ist überall erzwungen, nichts hängt an der Uhr:
   A  Breite ändert sich mitten im Wort: Text, Fokus, Schreibstelle, gespeichert; dasselbe Eingabefeld bleibt stehen; Blatt neu gezeichnet
   B  mitten im Wort, mehrzeilig, E-Mail-Feld, zusammensetzende Eingabe (Wortvorschläge)
   C  dasselbe Dokument wird neu geöffnet, die Datei hängt beim Lesen: nichts verloren, Fokus und Schreibstelle im neuen Feld
   D  … dabei ein anderes Dokument geöffnet: der Text gehört zu A, B unberührt; auch wenn B hängt und in A weitergetippt wird
   E  Name im Kopf und „Inhalt“ im Fuß beim Neuöffnen
   F  im Hintergrund gesetzte Felder (Erkennung) und Seite anhängen, während getippt wird
   H  die Datei wird während des Öffnens neu geschrieben (Texterkennung, Strich): im Editor liegt danach die neue Fassung
   I  A wird im Hintergrund aufgefrischt, während B lädt: B geht trotzdem auf; ausdrücklich geöffnet gewinnt der letzte Aufruf; lässt sich B nicht lesen, zeigt A den neuen Stand
   G  eine Ablage, die langsam schreibt (Tresor der Pro-App): das Neuöffnen liest nie den Stand davor
   J  jedes Schreiben dauert 2–6 s (gedrosselter Rechner), es wird ohne Pause weitergetippt: das Dokument geht auf, nichts fehlt, kein älterer Stand
      kommt nach einem neueren an
   K  Einlesen, während ein anderes Dokument offen ist: danach ist das eingelesene offen
   L  ein Speichern schlägt fehl, hängt für immer oder kommt viel zu spät an: es wird gesagt, das nächste läuft, zuletzt gilt der neueste Stand;
      Verlassen der Seite, während langsam geschrieben wird: nach dem Neuladen steht alles da
   WURZEL=<Ordner> prüft einen anderen Stand. Gegenprobe: node tests/gegenprobe_weitertippen.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 600) : '')); } };
const gleich = (name, ist, soll) => ok(name, JSON.stringify(ist) === JSON.stringify(soll), { ist, soll });
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
let browser;
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
const HOCH = { width: 412, height: 860 }, QUER = { width: 860, height: 412 };
const ctx = await browser.newContext({ viewport: HOCH, serviceWorkers: 'block' });
const page = await ctx.newPage(); page.setDefaultTimeout(15000); const fehler = []; page.on('pageerror', e => fehler.push(String(e))); page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
const cdp = await ctx.newCDPSession(page);
await page.goto(URL0); await page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.DB, null, { timeout: 30000 });
/* zwei Dokumente zu je 3 Seiten; als „geprüft“ und mit Seitentext abgelegt, damit im Hintergrund nichts mitläuft */
const neuesDok = name => page.evaluate(async name => {
  const L = PDFLib, doc = await L.PDFDocument.create(), f = await doc.embedFont(L.StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++) doc.addPage([595, 842]).drawText('Erfundenes Formular Musterstadt, Seite ' + (i + 1), { x: 60, y: 780, size: 14, font: f });
  const [d] = await window.__wfpdf.importDateien([new File([await doc.save()], name + '.pdf', { type: 'application/pdf' })], null, { still: true });
  return d.id;
}, name);
const A = await neuesDok('Erfundenes-A'), B = await neuesDok('Erfundenes-B');
const schliessen = () => page.evaluate(async () => { for (const g of document.querySelectorAll('.dlg-grund')) g.remove(); if (document.getElementById('sc-ed').classList.contains('on')) document.getElementById('edZurueck').click(); for (let i = 0; i < 100 && window.__wfpdf.S.doc; i++) await new Promise(r => setTimeout(r, 30)); await new Promise(r => setTimeout(r, 200)); });
/* Ausgangslage: A frisch mit zwei leeren Feldern, offen, hochkant */
async function vorbereiten(extra = {}, modus = 'ausfuellen') {
  await page.setViewportSize(HOCH); await schliessen();
  await page.evaluate(async ({ A, B, extra }) => {
    for (const id of [A, B]) await WFP.dbAendern(WFP.DB, 'docs', id, d => {
      d.name = id === A ? 'Erfundenes-A' : 'Erfundenes-B'; d.pages = d.pages.slice(0, 3);
      d.pruefung = { stand: 'sauber', art: 'pdf', kern: WFP.Eingang.KERN_STAND, funde: [], hinweise: [], herkunft: [], angaben: [], zeit: '2026-12-22T00:00:00Z' };
      d.fields = [{ id: 'f1', y: 20, ...extra }, { id: 'f2', y: 40 }].map(f => ({ label: 'Erfunden ' + f.id, type: 'text', geprueft: true, value: '', page: 0, x: 10, w: 70, h: 4, ...f }));
    });
    await window.__wfpdf.oeffneDok(A);
  }, { A, B, extra });
  await page.waitForFunction(A => window.__wfpdf.S.doc && window.__wfpdf.S.doc.id === A && document.querySelectorAll('#seiten .feld').length === 2, A);
  if (modus === 'bearbeiten') await page.evaluate(() => document.getElementById('mBearbeiten').click());
  await page.waitForTimeout(400);
}
const insFeld = (n = 'f1') => page.evaluate(n => { const i = document.querySelector(`.feld[data-id="${n}"] input, .feld[data-id="${n}"] textarea`); i.scrollIntoView({ block: 'center' }); i.focus(); window.__feld = i; }, n);
const tippen = t => page.keyboard.type(t);
/* Drehen: die neue Breite, dann warten, bis die Seiten sie wirklich haben */
async function drehen(maß) {
  const vor = await page.evaluate(() => document.querySelector('.seite').style.width); await page.setViewportSize(maß);
  await page.waitForFunction(v => document.querySelector('.seite') && document.querySelector('.seite').style.width !== v, vor);
}
const stand = (id = A) => page.evaluate(async id => {
  await new Promise(r => setTimeout(r, 600)); const a = document.activeElement, f = a && a.closest && a.closest('.feld'); let st = null; try { st = f ? a.selectionStart : null; } catch (_) {}
  const w = l => l.map(x => x.value);
  return { fokus: f ? f.dataset.id : (a && (a.id || a.tagName)), stelle: st, datenbank: w((await WFP.DB.get('docs', id)).fields), anzeige: [...document.querySelectorAll('.feld input, .feld textarea')].map(x => x.value) };
}, id);
/* Die Datei von id hängt beim nächsten Lesen, bis weiter() ruft */
const hängen = id => page.evaluate(id => { const D = WFP.DB, g = D.getFile; window.__haengt = false; D.getFile = async function (x) { if (x === id) { D.getFile = g; window.__haengt = true; await new Promise(r => { window.__weiter = r; }); } return g.apply(D, arguments); }; }, id);
const öffnenHängt = async id => { await hängen(id); await page.evaluate(id => { window.__neu = window.__wfpdf.oeffneDok(id); }, id); await page.waitForFunction(() => window.__haengt); };
/* … oder das Lesen des PDFs hängt, die Datei ist schon da */
const pdfHängt = async id => { await page.evaluate(async id => {
  const probe = pdfjsLib.getDocument({ data: (await WFP.DB.getFile(id)).slice(0) }), Art = Object.getPrototypeOf(probe), echt = Object.getOwnPropertyDescriptor(Art, 'promise'); (await probe.promise).destroy();
  window.__haengt = false; const auf = new Promise(r => { window.__weiter = r; });
  Object.defineProperty(Art, 'promise', { configurable: true, get() { Object.defineProperty(Art, 'promise', echt); const p = echt.get.call(this); window.__haengt = true; return auf.then(() => p); } });
  window.__neu = window.__wfpdf.oeffneDok(id); }, id); await page.waitForFunction(() => window.__haengt); };
const weiter = () => page.evaluate(async () => { window.__weiter(); await window.__neu; });
/* hat das Blatt Tinte, und in der Auflösung seiner Breite? */
const blatt = () => page.waitForFunction(() => { const s = document.querySelector('.seite'), c = s.querySelector('canvas'); if (s.querySelectorAll('canvas').length !== 1 || Math.abs(c.width - s.clientWidth * Math.min(devicePixelRatio || 1, 2.5)) > 2) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height / 5)).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] < 90) return true; return false; }, null, { timeout: 8000 }).then(() => true).catch(() => false);
/* wartet auf den Zustand, nicht auf die Uhr; gibt nach 10 s den letzten Stand zurück */
const bis = async (lesen, soll) => { let ist; for (let i = 0; i < 100; i++) { ist = await lesen().catch(e => String(e)); if (JSON.stringify(ist) === JSON.stringify(soll)) break; await page.waitForTimeout(100); } return ist; };
const teil = async (n, f) => { if (process.env.NUR_TEIL && !process.env.NUR_TEIL.includes(n)) return; try { await f(); } catch (e) { ok(n + ': der Abschnitt läuft durch', false, String(e).slice(0, 300)); } };

await teil('A', async () => {
  await vorbereiten(); await insFeld(); await tippen('Mara Te'); await drehen(QUER); await tippen('stfeld');
  gleich('A: Drehen mitten im Wort, kein Zeichen fehlt', await stand(), { fokus: 'f1', stelle: 13, datenbank: ['Mara Testfeld', ''], anzeige: ['Mara Testfeld', ''] });
  ok('A: dasselbe Eingabefeld ist stehen geblieben (die Tastatur bleibt offen)', await page.evaluate(() => window.__feld.isConnected && document.activeElement === window.__feld));
  ok('A: das Blatt ist in der neuen Breite gezeichnet', await blatt());
  const maße = () => page.evaluate(() => { const s = document.querySelector('.seite'), i = document.querySelector('.feld[data-id="f1"] input'), leer = document.querySelector('.feld[data-id="f2"] input'), r = i.getBoundingClientRect(), f = document.getElementById('edFlaeche').getBoundingClientRect(); return { gr: [i, leer].map(x => Math.round(parseFloat(x.style.fontSize) * 10)), sichtbar: r.top >= f.top - 1 && r.bottom <= f.bottom + 1, hoehe: Math.round(s.offsetHeight / s.offsetWidth * 100) }; });
  const m = await maße(); ok('A: das Feld ist noch zu sehen, die Seite hat ihr Seitenverhältnis', m.sichtbar && Math.abs(m.hoehe - 141.5) < 2, m);
  await page.evaluate(() => { document.activeElement.blur(); document.getElementById('zPlus').click(); document.getElementById('zMinus').click(); }); await page.waitForTimeout(200);
  const m2 = await maße(); ok('A: die Schrift im Feld, auch im nicht angetippten, ist so groß wie nach einem ganzen Neuzeichnen', String(m.gr) === String(m2.gr), { m, m2 });
  await vorbereiten(); await insFeld(); await tippen('Ma'); await drehen(QUER); await tippen('ra '); await drehen(HOCH); await tippen('Test'); await drehen({ width: 700, height: 412 }); await tippen('feld');
  gleich('A: dreimal nacheinander', (await stand()).datenbank, ['Mara Testfeld', '']); ok('A: danach ist das Blatt gezeichnet', await blatt());
  await vorbereiten(); await drehen(QUER); ok('A: ohne Tippen entstehen die Seiten wie bisher neu', await blatt() && (await stand()).fokus === 'BODY');
});
await teil('B', async () => {
  await vorbereiten({ mehrzeilig: true, h: 10 }); await insFeld(); await tippen('Mata'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await drehen(QUER); await page.keyboard.press('Backspace'); await tippen('is'); await page.keyboard.press('Enter');
  { const s = await stand(); gleich('B: mitten im Wort, mehrzeilig: die Schreibstelle stimmt', [s.datenbank[0], s.stelle, s.fokus], ['Mis\nta', 4, 'f1']); }
  await vorbereiten({ type: 'email' }); await insFeld(); await tippen('mara@bei'); await drehen(QUER); await tippen('spiel.test');
  gleich('B: E-Mail-Feld (kennt keine Schreibstelle)', (await stand()).datenbank[0], 'mara@beispiel.test');
  await vorbereiten(); await insFeld(); await tippen('Mara '); const komp = x => cdp.send('Input.imeSetComposition', { text: x, selectionStart: x.length, selectionEnd: x.length });
  await komp('T'); await komp('Tes'); await drehen(QUER); await komp('Testf'); await cdp.send('Input.insertText', { text: 'Testfeld ' }); await tippen('wohnt');
  gleich('B: Wortvorschlag über das Drehen hinweg: nichts fehlt, nichts doppelt', (await stand()).datenbank[0], 'Mara Testfeld wohnt');
});
await teil('C', async () => {
  await vorbereiten(); await insFeld(); await tippen('Mara'); await öffnenHängt(A); await tippen(' Test'); await weiter(); await tippen('feld');
  gleich('C: dasselbe Dokument neu geöffnet, dabei weitergetippt', await stand(), { fokus: 'f1', stelle: 13, datenbank: ['Mara Testfeld', ''], anzeige: ['Mara Testfeld', ''] });
  await vorbereiten(); await insFeld(); await tippen('Mara'); await öffnenHängt(A); await tippen(' T'); await insFeld('f2'); await tippen('Muster'); await weiter(); await tippen('weg');
  gleich('C: währenddessen das Feld gewechselt', await stand(), { fokus: 'f2', stelle: 9, datenbank: ['Mara T', 'Musterweg'], anzeige: ['Mara T', 'Musterweg'] });
  // PDF-Lesen hängt (nach der Datei): auch dieses Fenster ist zu
  await vorbereiten(); await insFeld(); await tippen('Mara');
  await pdfHängt(A); await tippen(' Testfeld'); await page.evaluate(() => { window.__weiter(); return window.__neu; }); await tippen('!');
  gleich('C: getippt, während das PDF gelesen wird', (await stand()).datenbank[0], 'Mara Testfeld!');
  // eine Angabe, die inzwischen nur in der Datenbank steht, geht nicht verloren
  await vorbereiten(); await insFeld(); await öffnenHängt(A); await page.evaluate(A => WFP.dbAendern(WFP.DB, 'docs', A, d => { d.probeAngabe = 'da'; }), A); await weiter(); await tippen('x'); await stand();
  gleich('C: im Hintergrund gesetzte Angabe bleibt erhalten', await page.evaluate(async A => (await WFP.DB.get('docs', A)).probeAngabe, A), 'da');
});
await teil('D', async () => {
  await vorbereiten(); await insFeld(); await tippen('Mara'); await öffnenHängt(A); await tippen(' Testfeld'); await page.evaluate(B => window.__wfpdf.oeffneDok(B), B); await weiter();
  { const s = await stand(); gleich('D: inzwischen B geöffnet: der Text steht in A', s.datenbank, ['Mara Testfeld', '']); gleich('D: … und B ist offen, unberührt', [await page.evaluate(() => window.__wfpdf.S.doc.id), (await stand(B)).datenbank], [B, ['', '']]); }
  await vorbereiten(); await insFeld(); await tippen('Mara'); await öffnenHängt(B); await tippen(' Testfeld'); await weiter();
  gleich('D: B lädt noch, in A weitergetippt: der Text steht in A', [(await stand(A)).datenbank, (await stand(B)).datenbank], [['Mara Testfeld', ''], ['', '']]);
  await vorbereiten(); await insFeld(); await tippen('Mara'); await pdfHängt(B); await tippen(' Testfeld'); await weiter();
  gleich('D: das PDF von B wird noch gelesen, in A weitergetippt: der Text steht in A', [(await stand(A)).datenbank, (await stand(B)).datenbank], [['Mara Testfeld', ''], ['', '']]);
  await vorbereiten(); await insFeld(); await tippen('Mara'); await öffnenHängt(A); await tippen(' T'); await page.evaluate(() => document.getElementById('edZurueck').click()); await page.waitForFunction(() => !window.__wfpdf.S.doc); await weiter();
  gleich('D: inzwischen zur Bibliothek zurück: gespeichert, das Dokument geht nicht wieder auf', [(await stand()).datenbank[0], await page.evaluate(() => !window.__wfpdf.S.doc && document.getElementById('sc-bib').classList.contains('on'))], ['Mara T', true]);
});
await teil('E', async () => {
  await vorbereiten(); await page.evaluate(() => { const e = document.getElementById('edName'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }); await öffnenHängt(A); await tippen('-Rech '); await weiter(); await tippen('2026');
  await stand(); gleich('E: Name im Kopf beim Neuöffnen', await page.evaluate(async A => [document.getElementById('edName').value, (await WFP.DB.get('docs', A)).name, document.activeElement.id], A), ['Erfundenes-A-Rech 2026', 'Erfundenes-A-Rech 2026', 'edName']);
  await vorbereiten({}, 'bearbeiten'); await page.evaluate(() => { const r = document.querySelector('.feld[data-id="f1"]'); window.__wfpdf.S.sel = 'f1'; const e = o => new PointerEvent(o, { bubbles: true, pointerId: 1, clientX: r.getBoundingClientRect().left + 9, clientY: r.getBoundingClientRect().top + 5 }); r.dispatchEvent(e('pointerdown')); document.dispatchEvent(e('pointerup')); window.dispatchEvent(e('pointerup')); r.dispatchEvent(e('pointerup')); });
  await page.waitForSelector('#eigWert'); await page.focus('#eigWert'); await tippen('Mara'); await öffnenHängt(A); await tippen(' Test'); await weiter(); await tippen('feld');
  gleich('E: „Inhalt“ im Bearbeiten-Fuß beim Neuöffnen', [(await stand()).datenbank[0], await page.evaluate(() => document.activeElement.id)], ['Mara Testfeld', 'eigWert']);
});
await teil('F', async () => {
  await vorbereiten(); await insFeld(); await tippen('Mara Te'); await page.evaluate(() => { window.__wfpdf.S.doc.fields.push({ id: 'f3', label: 'Neu', type: 'text', geprueft: true, value: '', page: 0, x: 10, y: 60, w: 40, h: 4 }); document.getElementById('mAusfuellen').click(); }); await tippen('stfeld');
  { const s = await stand(); gleich('F: Felder der Seite im Hintergrund neu gezeichnet', [s.datenbank, s.fokus, s.stelle], [['Mara Testfeld', '', ''], 'f1', 13]); }
  await vorbereiten(); await insFeld(); await tippen('Mara Te');
  const anh = await page.evaluate(async () => { const d = await PDFLib.PDFDocument.create(); d.addPage([595, 842]); return Array.from(await d.save()); });
  await page.setInputFiles('#inAnhang', { name: 'Erfundene-Anlage.pdf', mimeType: 'application/pdf', buffer: Buffer.from(anh) }); await page.waitForFunction(() => document.querySelectorAll('.seite').length === 4); await tippen('stfeld');
  { const s = await stand(); gleich('F: Seite angehängt, während getippt wird', [s.datenbank[0], s.fokus], ['Mara Testfeld', 'f1']); }
});
await teil('G', async () => {
  await vorbereiten(); await page.evaluate(() => { const D = WFP.DB, p = D.put, auf = new Promise(r => { window.__putAuf = r; }); window.__putAlt = p; D.put = async function (st, w) { if (st !== 'docs') return p.apply(D, arguments); const k = JSON.parse(JSON.stringify(w)); await auf; return p.call(D, st, k); }; });
  await insFeld(); await tippen('Mara Test'); await page.evaluate(A => { document.activeElement.blur(); window.__neu = window.__wfpdf.oeffneDok(A); }, A); await page.waitForTimeout(1500); await page.evaluate(() => { window.__putAuf(); return window.__neu; });
  gleich('G: langsame Ablage: neu geöffnet steht der letzte Stand da', await page.evaluate(() => document.querySelector('.feld input').value), 'Mara Test');
  await page.evaluate(() => { WFP.DB.put = window.__putAlt; });
  /* Es wird ohne Pause weitergetippt, und das Speichern dauert länger als der Abstand der Tasten: das Dokument geht trotzdem auf (bis 1.2.8,
     Zwischenstand, wartete das Öffnen, bis niemand mehr tippte — in der Pro-App mit Tresor nie; deren Probe H fand es) */
  for (const [wo, ziel] of [['dasselbe', A], ['ein anderes', B]]) {
    await vorbereiten(); await insFeld();
    const r = await page.evaluate(async ({ A, ziel }) => {
      const D = WFP.DB, p = D.put, S = window.__wfpdf.S; D.put = async function (st, w) { if (st !== 'docs') return p.apply(D, arguments); const k = JSON.parse(JSON.stringify(w)); await new Promise(r => setTimeout(r, 60)); return p.call(D, st, k); };
      let soll = '', n = 0, auf = false; const taste = () => { const i = document.activeElement; if (S.doc.id !== A || !i || !i.closest('#seiten .feld')) return; const c = 'abcdefghij'[n++ % 10]; soll += c; i.setRangeText(c, i.selectionStart, i.selectionEnd, 'end'); i.dispatchEvent(new Event('input', { bubbles: true })); };
      taste(); const uhr = setInterval(taste, 8), alt = S.doc, lauf = window.__wfpdf.oeffneDok(ziel).then(() => { auf = true; });
      await Promise.race([lauf, new Promise(r => setTimeout(r, 6000))]); const offen = auf && S.doc !== alt && S.doc.id === ziel; for (let i = 0; i < 5; i++) taste(); clearInterval(uhr); await lauf; await new Promise(r => setTimeout(r, 900)); D.put = p;
      const d = await D.get('docs', A); return { offen, n, fehlt: soll.length - d.fields[0].value.length, gleich: d.fields[0].value === soll, sichtbar: ziel !== A || document.querySelector('.feld[data-id="f1"] input').value === soll };
    }, { A, ziel });
    ok(`G: ohne Pause getippt, langsame Ablage: ${wo} Dokument geht auf, kein Zeichen fehlt`, r.offen && r.n > 6 && r.gleich && r.sichtbar, r);
  }
});
/* Neue Fassung der Datei, wie die Hülle sie schreibt: erst die Datei, dann — nur wenn das Dokument offen ist — S.bytes */
const neueFassung = (id, titel) => page.evaluate(async ({ id, titel }) => { const S = window.__wfpdf.S, D = WFP.DB, d = await PDFLib.PDFDocument.load(await D.getFile(id)); d.setTitle(titel); const neu = await d.save(); await D.put('files', { id, bytes: neu }); if (S.doc && S.doc.id === id) S.bytes = neu; return neu.length; }, { id, titel });
const fassung = () => page.evaluate(async () => { const S = window.__wfpdf.S, da = S.pdf && (await S.pdf.getMetadata()).info.Title, by = (await PDFLib.PDFDocument.load(S.bytes)).getTitle(), db = (await PDFLib.PDFDocument.load(await WFP.DB.getFile(S.doc.id))).getTitle(); return [da, by, db]; });
await teil('H', async () => {
  for (const [wo, lage] of [['aus der Bibliothek', async () => { await schliessen(); }], ['neu geöffnet', async () => { await insFeld(); await tippen('Mara'); }]]) {
    const t = 'Fassung ' + wo; await vorbereiten(); const lang = await page.evaluate(() => history.length); await lage(); await pdfHängt(A); await neueFassung(A, t); if (wo === 'neu geöffnet') await tippen(' Test'); await weiter();
    gleich('H: ' + wo + ', die Datei wird beim Lesen des PDFs neu geschrieben: Anzeige, Speicher und Datenbank haben die neue Fassung', await bis(fassung, [t, t, t]), [t, t, t]);
    if (wo === 'neu geöffnet') { await tippen('feld'); const s = await stand(); gleich('H: … und das Getippte ist da', [s.datenbank[0], s.fokus], ['Mara Testfeld', 'f1']); ok('H: … ohne weitere Einträge im Verlauf (Zurück schließt mit einem Tipp)', await page.evaluate(l => history.length === l, lang), await page.evaluate(() => history.length)); }
  }
});
await teil('I', async () => {
  await vorbereiten(); await pdfHängt(B); await page.evaluate(A => window.__wfpdf.oeffneDok(A, null, { auffrischen: true }), A); await weiter(); await page.waitForTimeout(300);
  gleich('I: A im Hintergrund neu geöffnet, während B lädt: B geht auf', await page.evaluate(() => [window.__wfpdf.S.doc.id, document.getElementById('edName').value]), [B, 'Erfundenes-B']);
  await vorbereiten(); await pdfHängt(B); await page.evaluate(A => { window.__auf = window.__wfpdf.oeffneDok(A); return window.__auf; }, A); await weiter(); await page.waitForTimeout(500);
  gleich('I: A ausdrücklich geöffnet, während B lädt: der letzte Aufruf gewinnt, A bleibt offen', await page.evaluate(() => [window.__wfpdf.S.doc.id, document.getElementById('edName').value]), [A, 'Erfundenes-A']);
  await vorbereiten(); const heil = await page.evaluate(async B => Array.from(await WFP.DB.getFile(B)), B); await page.evaluate(B => WFP.DB.put('files', { id: B, bytes: new TextEncoder().encode('kein PDF') }), B);
  await hängen(B); await page.evaluate(B => { window.__neu = window.__wfpdf.oeffneDok(B); }, B); await page.waitForFunction(() => window.__haengt); await neueFassung(A, 'Neu fuer A'); await page.evaluate(A => window.__wfpdf.oeffneDok(A, null, { auffrischen: true }), A); await weiter(); const neuA = ['Neu fuer A', 'Neu fuer A', 'Neu fuer A'];
  gleich('I: B lässt sich nicht lesen: A bleibt offen, mit dem neuen Stand', [await bis(fassung, neuA), await page.evaluate(() => window.__wfpdf.S.doc.id)], [neuA, A]);
  await page.evaluate(({ B, heil }) => WFP.DB.put('files', { id: B, bytes: new Uint8Array(heil) }), { B, heil });
});
await teil('J', async () => {
  for (const [wo, ziel] of [['dasselbe', A], ['ein anderes', B]]) {
    await vorbereiten(); await insFeld(); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    try {
      const r = await page.evaluate(async ({ A, ziel }) => {
        /* Die Ablage hält selbst keine Reihenfolge ein: ein kurzes Schreiben überholt ein langes, wenn der Kern beide zugleich losschickt */
        const D = WFP.DB, p = D.put, S = window.__wfpdf.S, dauer = [6000, 2000, 4000, 2000, 3000], an = []; let k = 0, laufend = 0, zugleich = 0;
        D.put = async function (st, w) { if (st !== 'docs') return p.apply(D, arguments); const kopie = JSON.parse(JSON.stringify(w)); zugleich = Math.max(zugleich, ++laufend); try { await new Promise(r => setTimeout(r, dauer[k++ % dauer.length])); if (kopie.id === A) an.push(kopie.fields[0].value.length); return await p.call(D, st, kopie); } finally { laufend--; } };
        let soll = '', n = 0, auf = false; const taste = () => { const i = document.activeElement; if (S.doc.id !== A || !i || !i.closest('#seiten .feld')) return; const c = 'abcdefghij'[n++ % 10]; soll += c; i.setRangeText(c, i.selectionStart, i.selectionEnd, 'end'); i.dispatchEvent(new Event('input', { bubbles: true })); };
        const t0 = performance.now(), alt = S.doc; taste(); await new Promise(r => setTimeout(r, 500)); const uhr = setInterval(taste, 90);   // 500 ms: das erste, längste Schreiben läuft schon
        await new Promise(r => setTimeout(r, 700)); const lauf = window.__wfpdf.oeffneDok(ziel).then(() => { auf = true; });
        await Promise.race([lauf, new Promise(r => setTimeout(r, 60000))]); const offen = auf && S.doc !== alt && S.doc.id === ziel, nachMs = Math.round(performance.now() - t0); for (let i = 0; i < 5; i++) taste(); clearInterval(uhr);
        let d; for (let i = 0; i < 300; i++) { d = await D.get('docs', A); if (!laufend && d.fields[0].value === soll) break; await new Promise(r => setTimeout(r, 100)); } await new Promise(r => setTimeout(r, 7000)); d = await D.get('docs', A); D.put = p;
        return { offen, nachMs, n, fehlt: soll.length - d.fields[0].value.length, gleich: d.fields[0].value === soll, sichtbar: ziel !== A || document.querySelector('.feld[data-id="f1"] input').value === soll, folge: an, zugleich };
      }, { A, ziel });
      ok(`J: jedes Schreiben dauert 2–6 s, ohne Pause getippt: ${wo} Dokument geht auf, kein Zeichen fehlt`, r.offen && r.n > 20 && r.gleich && r.sichtbar, r);
      ok(`J: … die Stände kommen in ihrer Reihenfolge an (${wo})`, r.folge.length > 1 && r.folge.every((x, i) => !i || x >= r.folge[i - 1]) && r.zugleich === 1, r);
    } finally { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); }
  }
});
await teil('K', async () => {
  await vorbereiten(); const r = await page.evaluate(async A => { const S = window.__wfpdf.S, d = await PDFLib.PDFDocument.create(); d.addPage([595, 842]); const vor = S.doc.id === A, [n] = await window.__wfpdf.importDateien([new File([await d.save()], 'Erfundenes-C.pdf', { type: 'application/pdf' })], null, {}); return { vor, offen: S.doc && S.doc.id === n.id, seiten: document.querySelectorAll('#seiten > .seite').length }; }, A);
  gleich('K: eingelesen, während A offen ist: nach dem Einlesen ist das neue Dokument offen, nicht mehr A', r, { vor: true, offen: true, seiten: 1 });
});
await teil('L', async () => {
  /* art: fehler = das erste Schreiben von A schlägt fehl · hängt = es wird nie fertig · spät = es kommt erst an, wenn loslassen() ruft; ohneAendern: eine Ablage wie in der Pro-App */
  const stören = (art, ohneAendern) => page.evaluate(({ A, art, ohneAendern }) => { const D = WFP.DB, p = D.put, ae = D.aendern; let erst = true; window.__meldungen = []; const t = document.getElementById('toast'); window.__mo = new MutationObserver(() => window.__meldungen.push(t.textContent)); window.__mo.observe(t, { childList: true, characterData: true, subtree: true });
    window.__alteFrist = WFP.speicherFrist; WFP.speicherFrist = 1200; if (ohneAendern) D.aendern = undefined;
    D.put = async function (st, w) { if (st !== 'docs' || w.id !== A || !erst) return p.apply(D, arguments); erst = false; const k = JSON.parse(JSON.stringify(w)); if (art === 'fehler') throw new Error('Probe: Speicher voll'); await new Promise(r => { window.__los = r; }); window.__spät = k.fields[0].value; return p.call(D, st, k); };
    window.__heil = () => { D.put = p; D.aendern = ae; WFP.speicherFrist = window.__alteFrist; window.__mo.disconnect(); }; }, { A, art, ohneAendern });
  const wert = async () => (await page.evaluate(async A => (await WFP.DB.get('docs', A)).fields[0].value, A));
  for (const [art, satz] of [['fehler', /Speichern fehlgeschlagen/], ['hängt', /dauert ungewöhnlich lange/]]) {
    await vorbereiten(); await insFeld(); await stören(art, art === 'hängt'); await tippen('Mara'); await page.waitForTimeout(600); await tippen(' Testfeld');
    ok(`L: ein Speichern (${art}): es wird gesagt, und das nächste läuft`, await bis(wert, 'Mara Testfeld') === 'Mara Testfeld' && satz.test((await page.evaluate(() => window.__meldungen)).join('|')), [await wert(), await page.evaluate(() => window.__meldungen)]);
    const offen = await page.evaluate(async B => { await Promise.race([window.__wfpdf.oeffneDok(B), new Promise(r => setTimeout(r, 8000))]); return window.__wfpdf.S.doc.id; }, B); await page.evaluate(() => window.__heil());
    gleich(`L: … und ein anderes Dokument geht danach auf (${art})`, offen, B);
  }
  await vorbereiten(); await insFeld(); await stören('spät'); await tippen('Mara'); await page.waitForTimeout(600); await tippen(' Testfeld'); await bis(wert, 'Mara Testfeld');
  await page.evaluate(() => window.__los()); await page.waitForFunction(() => window.__spät !== undefined); await page.waitForTimeout(800);
  gleich('L: das hängende Schreiben kommt doch noch an, mit altem Stand: danach gilt wieder der neueste', [await page.evaluate(() => window.__spät), await bis(wert, 'Mara Testfeld')], ['Mara', 'Mara Testfeld']); await page.evaluate(() => window.__heil());
  // Eine hängende Änderung über dbAendern (get und put) hält den Editor nicht für immer auf
  await vorbereiten(); await insFeld(); await stören('hängt', true); await page.evaluate(A => { WFP.dbAendern(WFP.DB, 'docs', A, d => { d.probeAngabe = 1; }); }, A); await tippen('Mara Testfeld');
  gleich('L: eine Änderung im Hintergrund hängt: der Editor speichert trotzdem', await bis(wert, 'Mara Testfeld'), 'Mara Testfeld'); await page.evaluate(() => window.__heil());
  // Verlassen der Seite: das erste Schreiben läuft noch, der Rest steht an
  for (const ohneAendern of [false, true]) {
    await vorbereiten(); await insFeld(); await page.evaluate(ohne => { const D = WFP.DB, p = D.put; if (ohne) D.aendern = undefined; D.put = async function (st, w) { if (st !== 'docs') return p.apply(D, arguments); const k = JSON.parse(JSON.stringify(w)); await new Promise(r => setTimeout(r, 1500)); return p.call(D, st, k); }; }, ohneAendern);
    await tippen('Mara'); await page.waitForTimeout(600); await tippen(' Testfeld'); await page.waitForTimeout(1200);   // „Mara“ ist inzwischen geschrieben, der Rest noch nicht
    await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.DB, null, { timeout: 30000 });
    gleich(`L: Seite verlassen, während langsam geschrieben wird${ohneAendern ? ' (Ablage ohne aendern)' : ''}: nach dem Neuladen steht alles da`, await bis(wert, 'Mara Testfeld'), 'Mara Testfeld');
  }
});
await teil('M', async () => {
  /* Feld setzen; gleich = im selben Takt steht der Cursor schon unter „Inhalt“, vor dem 30-ms-Sprung in die Bezeichnung */
  const setzen = async gleich => { await vorbereiten(); return page.evaluate(async gleich => { const S = window.__wfpdf.S; document.getElementById('mBearbeiten').click(); document.querySelector('[data-t="qr"]').click();
    const l = document.querySelector('.seite[data-i="0"] .lage'), b = l.getBoundingClientRect(); l.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: b.left + b.width * 0.7, clientY: b.top + b.height * 0.5 }));
    if (gleich) document.getElementById('eigWert').focus(); await new Promise(r => setTimeout(r, 150)); document.execCommand('insertText', false, 'Mara'); const f = S.doc.fields.find(x => x.type === 'qr'); return [f.value, f.label]; }, gleich); };
  gleich('M: Feld gesetzt und sofort unter „Inhalt“ getippt: der Text bleibt dort', await setzen(true), ['Mara', 'QR-Code 1']);
  gleich('M: tippt niemand, steht der Cursor wie bisher in der Bezeichnung', await setzen(false), ['', 'Mara']);
});
ok('keine Skriptfehler, nichts in der Konsole', !fehler.length, fehler);
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
