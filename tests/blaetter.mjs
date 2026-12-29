/* Workfloh PDF — gezeichnete Seiten werden wieder freigegeben (1.2.23). Alles erfunden.
   Befund: Jedes einmal gezeichnete Blatt blieb liegen; 20 Seiten durchgeblättert hielten 200 bis 880 MB, am großen Monitor wurde Zoomen und Drehen träge.
   A  Speicher: durchblättern in drei Größen, 200 Seiten, Zoom 3 — die Summe aller Leinwände bleibt unter der Grenze, auch mittendrin
   B  Zurückrollen: die Seite ist wieder da, zwischendurch nie leer, nichts springt
   C  Zoomen und Größe ändern: zuerst das Sichtbare, Überholtes wird abgebrochen, das alte Blatt steht bis dahin, die Lesestelle bleibt
   D  Auf freigegebenen Seiten geht alles weiter: Suche, Feld und Auswahl, PDF, HTML, Teilen, Felder erkennen, Schichten einer Hülle
   E  Schließen gibt alles frei; ein Fehler beim Zeichnen hält die anderen Seiten nicht auf
   WURZEL=<pfad> misst eine andere Kopie, NUR_TEIL=AB nur diese Teile. Gegenprobe: node tests/gegenprobe_blaetter.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + (JSON.stringify(info) || '').slice(0, 600) : '')); } };
const teil = async (n, f) => { if (process.env.NUR_TEIL && !process.env.NUR_TEIL.includes(n)) return; try { await f(); } catch (e) { ok(n + ': der Abschnitt läuft durch', false, String(e).slice(0, 400)); } };
console.log('Workfloh PDF — gezeichnete Seiten werden freigegeben');
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser; try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const MB = 1048576, GRENZE = 96e6 / MB;

/* Ein erfundenes Heft öffnen; je Seite 40 Zeilen, unten eine Linie (für „Felder erkennen“), auf Seite 15 ein Wort, das sonst nirgends steht.
   Mitgezählt wird, welche Seite wann auf welcher Leinwand gezeichnet, fertig oder abgebrochen wurde. */
async function oeffnen([breite, hoehe, dichte], seiten = 20) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: dichte, serviceWorkers: 'block' }), page = await ctx.newPage(); page.__fehler = []; page.__konsole = [];
  page.on('pageerror', e => page.__fehler.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) page.__konsole.push(m.text()); });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.__wfpdf && window.WFP && window.PDFLib);
  await page.evaluate(async n => {
    const pdf = await PDFLib.PDFDocument.create(), f = await pdf.embedFont('Helvetica');
    for (let i = 0; i < n; i++) { const s = pdf.addPage([595, 842]); s.drawText('Erfundene Seite ' + (i + 1), { x: 60, y: 780, size: 20, font: f }); for (let k = 0; k < 40; k++) s.drawText('Zeile ' + k + ' mit erfundenem Text', { x: 60, y: 750 - k * 14, size: 10, font: f });
      if (i === 14) s.drawText('Leuchtturmwort', { x: 60, y: 170, size: 14, font: f }); s.drawText('Name:', { x: 60, y: 100, size: 11, font: f }); s.drawLine({ start: { x: 110, y: 98 }, end: { x: 400, y: 98 }, thickness: 1 }); }
    window.__proto = null; window.__log = [];
    const [d] = await window.__wfpdf.importDateien([new File([await pdf.save()], 'Erfundenes Heft.pdf', { type: 'application/pdf' })], null, { still: true });
    const p1 = await (await pdfjsLib.getDocument({ data: (await WFP.DB.getFile(d.id)).slice(0) }).promise).getPage(1), proto = Object.getPrototypeOf(p1), echt = proto.render;
    proto.render = function (o) { const c = o.canvasContext.canvas, t = echt.call(this, o), z = { seite: this.pageNumber - 1, breite: c.width, imBlatt: !!c.closest('#seiten'), stand: 'läuft' }; if (z.imBlatt) window.__log.push(z); if (window.__halte && z.imBlatt) t.onContinue = w => window.__weiter.push(w); t.promise.then(() => { z.stand = 'fertig'; }, e => { z.stand = e.name; }); return t; };
    for (const x of [d, window.__wfpdf.S.docs.find(y => y.id === d.id)]) if (x) x.pruefGefragt = true; await WFP.dbAendern(WFP.DB, 'docs', d.id, x => { x.pruefGefragt = true; });   // ohne die Frage „Großes Dokument“
    await window.__wfpdf.oeffneDok(d.id); window.__id = d.id;
  }, seiten);
  await page.waitForFunction(n => document.querySelectorAll('#seiten>.seite').length === n, seiten); await ruhe(page); return page;
}
const stand = page => page.evaluate(() => { const alle = [...document.querySelectorAll('#seiten canvas')]; return { mb: alle.reduce((s, c) => s + c.width * c.height * 4, 0) / 1048576, gross: alle.filter(c => c.width > 300).length }; });
/* Alles gezeichnet, was gebraucht wird: das Protokoll steht still und nichts läuft */
const ruhe = async page => { let alt = -1; for (let i = 0; i < 200; i++) { const [n, l] = await page.evaluate(() => [window.__log.length, window.__log.filter(z => z.stand === 'läuft').length]); if (!l && n === alt && n) return; alt = n; await page.waitForTimeout(220); } };
/* Tinte (dunkle Punkte) auf der Leinwand, die man von Seite i sieht */
const tinte = (page, i) => page.evaluate(i => { const c = document.querySelector(`.seite[data-i="${i}"] canvas`); if (!c || !c.width) return { b: 0, n: 0 }; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] && d[k] < 200) n++; return { b: c.width, n }; }, i);
const zeige = (page, i) => page.evaluate(i => document.querySelector(`.seite[data-i="${i}"]`).scrollIntoView(), i);
const schluss = async (n, page) => { ok(n + ': keine Fehler auf der Seite', !page.__fehler.length && !page.__konsole.length, [page.__fehler, page.__konsole]); await page.context().close(); };

await teil('A', async () => {
  for (const [g, zoom] of [[[1280, 800, 2], 1], [[2000, 1125, 1.5], 1], [[2000, 1125, 1.5], 1.95]]) {
    const page = await oeffnen(g); while (await page.evaluate(() => window.__wfpdf.S.zoom) < zoom - 0.001) await page.click('#zPlus'); await ruhe(page);
    let max = 0; for (let i = 0; i < 20; i++) { await zeige(page, i); for (let k = 0; k < 4; k++) { max = Math.max(max, (await stand(page)).mb); await page.waitForTimeout(50); } }
    await ruhe(page); const e = await stand(page), t = await tinte(page, 19);
    ok(`A: ${g[0]}×${g[1]}, Dichte ${g[2]}, Zoom ${zoom}: durchgeblättert bleibt es unter der Grenze`, max <= GRENZE * 1.55 && e.mb <= GRENZE + 4 && e.gross >= 1, { max, danach: e });
    ok('A: … und die letzte Seite ist scharf gezeichnet', t.b > 900 && t.n > 1000, t); await schluss('A', page);
  }
  const page = await oeffnen([1280, 800, 2], 200); let max = 0; for (let i = 0; i < 200; i += 5) { await zeige(page, i); await page.waitForTimeout(40); max = Math.max(max, (await stand(page)).mb); } await ruhe(page); const e = await stand(page);
  ok('A: 200 Seiten durchgeblättert', max <= GRENZE * 1.55 && e.mb <= GRENZE + 6, { max, danach: e });
  for (let i = 0; i < 7; i++) await page.click('#zPlus'); await ruhe(page); const z = await stand(page), t = await page.evaluate(() => window.__wfpdf.S.zoom);
  ok('A: Zoom 3 auf 200 Seiten: unter der Grenze, die sichtbare Seite ist gezeichnet', t === 3 && z.mb <= GRENZE + 6 && z.gross >= 1, [t, z]); await schluss('A 200', page);
});

await teil('B', async () => {
  const page = await oeffnen([1280, 800, 2]), hoehe = () => page.evaluate(() => [document.getElementById('edFlaeche').scrollHeight, document.querySelectorAll('.seite')[7].offsetTop]);
  const vorher = await hoehe(), t0 = await tinte(page, 0); for (let i = 0; i < 12; i++) { await zeige(page, i); await page.waitForTimeout(60); } await ruhe(page);
  const frei = await tinte(page, 0); ok('B: Seite 1 ist freigegeben, eine winzige Vorschau bleibt', t0.b > 900 && frei.b > 0 && frei.b < 300 && frei.n > 50, [t0, frei]); ok('B: nichts ist verrutscht', String(await hoehe()) === String(vorher), [vorher, await hoehe()]);
  // Beim Zurückrollen in jedem Bild nachsehen, ob Seite 1 etwas zeigt
  const leer = await page.evaluate(async () => { let leer = 0, bilder = 0, scharf = false; document.getElementById('edFlaeche').scrollTop = 0; const s = document.querySelector('.seite'), k = document.createElement('canvas'); k.width = 70; k.height = 99; const x = k.getContext('2d', { willReadFrequently: true });
    const t0 = performance.now(); while (performance.now() - t0 < 6000 && !scharf) { await new Promise(r => requestAnimationFrame(r)); const c = s.querySelector('canvas'); bilder++; x.clearRect(0, 0, 70, 99); let n = 0; if (c.width) { x.drawImage(c, 0, 0, 70, 99); const d = x.getImageData(0, 0, 70, 99).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] < 235) n++; } if (n < 20) leer++; scharf = c.width > 900; } return { leer, bilder, scharf }; });
  ok('B: zurückgerollt: wieder scharf, in keinem Bild leer', leer.scharf && !leer.leer, leer); const t1 = await tinte(page, 0); ok('B: … mit derselben Schrift wie vorher', Math.abs(t1.n - t0.n) < t0.n * 0.02 && t1.b === t0.b, [t0, t1]);
  ok('B: je Seite steht am Ende genau eine Leinwand', await ruhe(page).then(() => page.evaluate(() => [...document.querySelectorAll('.seite')].every(s => s.querySelectorAll('canvas').length === 1)))); await schluss('B', page);
});

await teil('C', async () => {
  const page = await oeffnen([1280, 800, 2]); await zeige(page, 9); await ruhe(page); await page.evaluate(() => { document.getElementById('edFlaeche').scrollTop += 300; }); await ruhe(page);
  const stelle = () => page.evaluate(() => { const o = document.getElementById('edFlaeche').getBoundingClientRect().top; for (const el of document.querySelectorAll('.seite')) { const r = el.getBoundingClientRect(); if (r.bottom > o) return +el.dataset.i + (o - r.top) / r.height; } });
  const s0 = await stelle(), sofort = await page.evaluate(() => { window.__log = []; document.getElementById('zPlus').click(); const c = document.querySelector('.seite[data-i="9"] canvas'); return c.width; });
  ok('C: direkt nach dem Zoomen steht das alte Blatt noch da', sofort > 900, sofort); await ruhe(page); let log = await page.evaluate(() => window.__log);
  ok('C: gezeichnet wird zuerst die sichtbare Seite, dann der Rand, sonst nichts', log[0].seite === 9 && log.length <= 6 && log.every(z => Math.abs(z.seite - 9) <= 3), log); const s1 = await stelle(); ok('C: die Lesestelle bleibt beim Zoomen', Math.abs(s1 - s0) < 0.03, [s0, s1]);
  const soll = await page.evaluate(() => Math.round(document.querySelector('.seite').clientWidth * 2)); ok('C: … und das Blatt hat die neue Auflösung', Math.abs((await tinte(page, 9)).b - soll) <= soll * 0.25 && (await tinte(page, 9)).b > sofort * 0.99, [soll, (await tinte(page, 9)).b]);
  // Die Hülle zeichnet dieselbe Seite anders (Markierungen ausblenden) und lässt sie über „Kleiner“ bei gleichem Zoom neu bauen
  await page.evaluate(() => { window.__log = []; const S = window.__wfpdf.S; S.zoom *= 1.2; document.getElementById('zMinus').click(); }); await ruhe(page); log = await page.evaluate(() => window.__log); ok('C: neu gebaut bei gleichem Maß und gleichem PDF: die Seite wird trotzdem neu gezeichnet', log.some(z => z.seite === 9 && z.stand === 'fertig'), log);
  // Ein langsames Gerät, nachgestellt: Das Zeichnen hält an, bis es weitergelassen wird. Inzwischen wird noch einmal gezoomt oder weggesprungen
  const halten = an => page.evaluate(an => { window.__log = []; window.__weiter = an ? [] : window.__weiter; window.__halte = an; if (!an) for (const w of window.__weiter.splice(0)) w(); }, an), eintrag = (bed, arg) => page.waitForFunction(([b, a]) => new Function('l', 'a', 'return ' + b)(window.__log, a), [bed, arg], { timeout: 4000 }).then(() => true, () => false);
  await halten(true); await page.click('#zMinus'); const l1 = await eintrag('l.length === 1 && l[0].stand === "läuft"'), w1 = await page.evaluate(() => window.__log[0].breite); await page.click('#zMinus');
  const l2 = await eintrag('l.length >= 2 && l[0].stand === "RenderingCancelledException" && l[1].seite === 9 && l[1].breite < a', w1); log = await page.evaluate(() => window.__log.slice()); await halten(false); await ruhe(page);
  ok('C: noch einmal gezoomt, während gezeichnet wird: das Überholte wird abgebrochen, die neue Größe kommt sofort dran', l1 && l2, log);
  await zeige(page, 9); await ruhe(page); await halten(true); await page.evaluate(() => { document.getElementById('edFlaeche').scrollTop = 0; }); const l3 = await eintrag('l.length === 1 && l[0].seite === 0'); await zeige(page, 19); const l4 = await eintrag('l.length >= 2 && l[0].stand === "RenderingCancelledException" && l[1].seite >= 18'); log = await page.evaluate(() => window.__log.slice()); await halten(false); await ruhe(page);
  ok('C: weitergesprungen, während gezeichnet wird: abgebrochen, die neue Stelle kommt sofort dran', l3 && l4 && (await tinte(page, 19)).b > 600, log);
  await zeige(page, 9); await ruhe(page); const b0 = await stelle(); await page.evaluate(() => { window.__log = []; }); await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForFunction(() => window.__log.length > 0, null, { timeout: 8000 }).catch(() => {}); await ruhe(page); log = await page.evaluate(() => window.__log);
  ok('C: gedreht: zuerst die sichtbare Seite, die Lesestelle bleibt', log.length > 0 && log[0].seite === 9 && Math.abs(await stelle() - b0) < 0.03, [log.slice(0, 3), b0, await stelle()]);
  // Die Bildschirmtastatur macht das Fenster nur niedriger; die Grenze ist hier klein, damit sie das Maß der Blätter bestimmt
  await page.evaluate(() => { WFP.blattSpeicher = 20e6; window.dispatchEvent(new Event('resize')); }); await page.waitForTimeout(300); await ruhe(page); await page.evaluate(() => { window.__log = []; }); const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setDeviceMetricsOverride', { width: 820, height: 620, deviceScaleFactor: 2, mobile: false, screenWidth: 820, screenHeight: 1180 }); await page.waitForTimeout(900);
  ok('C: wird das Fenster nur niedriger (Tastatur), wird die sichtbare Seite nicht neu gezeichnet', !(await page.evaluate(() => window.__log)).some(z => z.seite === 9), await page.evaluate(() => window.__log)); await schluss('C', page);
});

await teil('D', async () => {
  const page = await oeffnen([1280, 800, 2]);
  await page.evaluate(() => { const S = window.__wfpdf.S; S.doc.fields = [{ id: 'f1', label: 'Erfunden', type: 'text', geprueft: true, value: '', page: 0, x: 10, y: 20, w: 60, h: 4 }, { id: 'f15', label: 'Fern', type: 'text', geprueft: true, value: 'steht auf fuenfzehn', page: 14, x: 10, y: 60, w: 60, h: 4 }]; return WFP.DB.put('docs', S.doc).then(() => window.__wfpdf.oeffneDok(window.__id)); }); await ruhe(page);
  // Eine Schicht, wie sie Markierungen, Notizen und „Text ändern“ der Hülle an jede Seite hängen, samt ausgewähltem Text
  await page.evaluate(() => { document.querySelectorAll('.seite').forEach(s => { const e = document.createElement('div'); e.className = 'huelle-schicht'; e.textContent = 'Notiz ' + s.dataset.i; s.appendChild(e); }); window.__s0 = document.querySelector('.seite'); });
  // Eingabe: in Seite 1 tippen, bis Seite 15 rollen (Seite 1 ist frei), weitertippen
  await page.evaluate(() => { const i = document.querySelector('.feld[data-id="f1"] input'); i.focus({ preventScroll: true }); window.__feld = i; }); await page.keyboard.type('Mara Te'); await page.keyboard.press('ArrowLeft');
  for (let i = 3; i < 13; i += 3) { await zeige(page, i); await page.waitForTimeout(80); } await ruhe(page); const f = await page.evaluate(() => { const s = document.querySelector('.seite'), a = document.activeElement; return { frei: s.querySelector('canvas').width < 300, selbe: s === window.__s0 && a === window.__feld && a.isConnected, st: a.selectionStart, schicht: s.querySelector('.huelle-schicht').textContent }; });
  ok('D: Eingabe auf einer freigegebenen Seite: dasselbe Feld, dieselbe Schreibstelle, die Schichten hängen noch', f.frei && f.selbe && f.st === 6 && f.schicht === 'Notiz 0', f);
  await page.keyboard.type('s'); await page.waitForTimeout(600); ok('D: … weitergetippt und gespeichert', (await page.evaluate(async () => (await WFP.DB.get('docs', window.__id)).fields[0].value)) === 'Mara Tse');
  await page.evaluate(() => { document.activeElement.blur(); const n = document.querySelector('.seite[data-i="0"] .huelle-schicht').firstChild, g = getSelection(); g.removeAllRanges(); const r = document.createRange(); r.selectNodeContents(n); g.addRange(r); }); await zeige(page, 19); await ruhe(page); ok('D: ausgewählter Text auf einer freigegebenen Seite bleibt ausgewählt', await page.evaluate(() => getSelection().toString()) === 'Notiz 0');
  // Suche: von Seite 1 aus nach dem Wort auf der freigegebenen Seite 15
  await zeige(page, 0); await ruhe(page); const v = await tinte(page, 14); await page.fill('#edSuche', 'Leuchtturmwort'); await page.waitForSelector('.seite[data-i="14"] .fund', { timeout: 8000 }).catch(() => {}); await page.waitForFunction(() => { const m = document.querySelector('.seite[data-i="14"] .fund'), r = m && m.getBoundingClientRect(), o = document.getElementById('edFlaeche').getBoundingClientRect(); return !!r && r.top >= o.top && r.bottom <= o.bottom; }, null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(600); await ruhe(page);   // sanftes Rollen, auf langsamen Rechnern Sekunden
  const s = await page.evaluate(() => { const m = document.querySelector('.seite[data-i="14"] .fund'), r = m && m.getBoundingClientRect(), o = document.getElementById('edFlaeche').getBoundingClientRect(); return { da: !!m, sichtbar: !!r && r.top >= o.top && r.bottom <= o.bottom }; });
  ok('D: Suche: der Treffer auf einer nicht gezeichneten Seite wird markiert, angesprungen und scharf gezeichnet', v.b < 300 && s.da && s.sichtbar && (await tinte(page, 14)).b > 900, [v, s, await tinte(page, 14)]); await page.fill('#edSuche', '');
  // Ausgaben: Seite 15 ist dabei nicht gezeichnet
  await zeige(page, 0); await ruhe(page); const aus = await page.evaluate(async () => {
    const S = window.__wfpdf.S, o = { frei: document.querySelector('.seite[data-i="14"] canvas').width < 300 }, text = async b => { const p = await pdfjsLib.getDocument({ data: b.slice(0) }).promise, t = (await (await p.getPage(15)).getTextContent()).items.map(x => x.str).join(' '); return p.numPages + ' ' + /Leuchtturmwort/.test(t) + ' ' + /steht auf fuenfzehn/.test(t); };
    o.pdf = await text((await WFP.Export.exportieren(S.doc, S.bytes, 'fest', {})).bytes);
    const html = await WFP.HtmlExport.htmlFormular(S.doc, S.bytes), bilder = [...String(html.html || html).matchAll(/<img class="?hg"?[^>]*src="(data:[^"]+)"/g)].map(m => m[1]); o.html = bilder.length; const im = new Image(); im.src = bilder[14] || ''; await im.decode().catch(() => {}); const c = document.createElement('canvas'); c.width = 200; c.height = 283; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 200, 283); const d = x.getImageData(0, 0, 200, 283).data; o.htmlTinte = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 200) o.htmlTinte++;
    const geteilt = []; navigator.canShare = () => true; navigator.share = async z => { geteilt.push(...z.files); }; await window.__wfpdf.dlg.teilenDocs([window.__id]).catch(() => {}); const jetzt = [...document.querySelectorAll('#modals button')].find(b => /Jetzt teilen/.test(b.textContent)); if (jetzt) jetzt.click(); await new Promise(r => setTimeout(r, 300)); o.teilen = geteilt.length ? await text(new Uint8Array(await geteilt[0].arrayBuffer())) : 'nichts'; document.getElementById('modals').innerHTML = '';
    o.freiDanach = document.querySelector('.seite[data-i="14"] canvas').width < 300; return o; });
  ok('D: PDF ausgeben: 20 Seiten, Text und Eintrag der freigegebenen Seite sind drin', aus.frei && aus.freiDanach && aus.pdf === '20 true true', aus); ok('D: HTML (auch zum Drucken): das Bild der freigegebenen Seite hat Schrift', aus.html === 20 && aus.htmlTinte > 300, aus); ok('D: Teilen: dasselbe', aus.teilen === '20 true true', aus);
  const e = await page.evaluate(async () => { const S = window.__wfpdf.S; await window.__wfpdf.erkenneDok(S.doc, S.bytes, false, () => {}).catch(e => String(e)); return S.doc.fields.filter(f => f.page === 16).length; }); ok('D: Felder erkennen findet die Linie auf einer freigegebenen Seite', e >= 1, e); await schluss('D', page);
});

// Reines A4 bei hohem Zoom: Zwei Seiten passen genau in den Speicher, das Runden darf keine gröbere Stufe auslösen. Sonst wird an jeder Seitengrenze neu gezeichnet
await teil('A', async () => { const page = await oeffnen([1138, 711, 2.25]); while (await page.evaluate(() => window.__wfpdf.S.zoom) < 1.9) await page.click('#zPlus'); await ruhe(page);
  const an = (i, anteil) => page.evaluate(([i, a]) => { const e = document.querySelector(`.seite[data-i="${i}"]`), f = document.getElementById('edFlaeche'); f.scrollTop += e.getBoundingClientRect().top - f.getBoundingClientRect().top + e.offsetHeight * a; }, [i, anteil]), breite = i => page.evaluate(i => document.querySelector(`.seite[data-i="${i}"] canvas`).width, i);
  await an(4, 0.2); await ruhe(page); await page.waitForTimeout(300); await ruhe(page); const eine = await breite(4); await an(4, 0.95); await page.waitForTimeout(300); await ruhe(page); const beide = await page.evaluate(() => { const f = document.getElementById('edFlaeche').getBoundingClientRect(), r = i => document.querySelector(`.seite[data-i="${i}"]`).getBoundingClientRect(); return r(4).bottom > f.top && r(5).top < f.bottom; }), zwei = [await breite(4), await breite(5)], n = await page.evaluate(() => window.__log.length);
  for (let k = 0; k < 3; k++) { await an(4, 0.2); await page.waitForTimeout(300); await ruhe(page); await an(4, 0.95); await page.waitForTimeout(300); await ruhe(page); } const neu = await page.evaluate(n => window.__log.slice(n).filter(z => z.seite === 4 || z.seite === 5).length, n);
  ok('A: reines A4 bei Zoom um 2: gleich breit mit einer und zwei sichtbaren Seiten, hin und her ohne Neuzeichnen', beide && eine > 2000 && zwei.every(b => b === eine) && neu === 0, { beide, eine, zwei, neu, zoom: await page.evaluate(() => window.__wfpdf.S.zoom) }); await schluss('A', page); });

await teil('E', async () => {
  const page = await oeffnen([1280, 800, 2]); for (let i = 0; i < 8; i++) { await zeige(page, i); await page.waitForTimeout(60); } await page.click('#edZurueck'); await page.waitForTimeout(400); ok('E: Dokument geschlossen: keine Leinwand hält noch Speicher', (await stand(page)).mb === 0, await stand(page));
  // Dasselbe Dokument, eine Seite lässt sich nicht zeichnen
  await page.evaluate(async () => { await window.__wfpdf.oeffneDok(window.__id); const pdf = window.__wfpdf.S.pdf, g = pdf.getPage; pdf.getPage = async n => { if (n === 11) { window.__kaputt = (window.__kaputt || 0) + 1; throw new Error('Seite kaputt (Probe)'); } return g.call(pdf, n); }; }); await ruhe(page); await zeige(page, 10); await ruhe(page); await zeige(page, 11); await ruhe(page); const v1 = await page.evaluate(() => window.__kaputt); await page.waitForTimeout(400); await zeige(page, 12); await ruhe(page); await zeige(page, 11); await ruhe(page); await page.waitForTimeout(800); const v2 = await page.evaluate(() => window.__kaputt);
  ok('E: eine Seite lässt sich nicht zeichnen: gemeldet, nicht endlos versucht, die anderen kommen', page.__konsole.length >= 1 && page.__konsole.every(t => /Seite kaputt/.test(t)) && v1 >= 1 && v2 === v1 && (await tinte(page, 11)).b > 900, [page.__konsole.length, v1, v2, await tinte(page, 11)]);
  // Einmal scheitern (knapper Speicher): beim nächsten Mal im Bild noch ein Versuch. Immer scheitern: drei Versuche, dann Ruhe; ein Hinweis steht auf der Seite
  { page.__konsole.length = 0; await page.evaluate(() => { const pdf = window.__wfpdf.S.pdf, g = pdf.getPage; window.__mal = { 6: 1, 16: 99 }; window.__versuch = {}; pdf.getPage = async n => { if (window.__mal[n - 1]) { window.__mal[n - 1]--; window.__versuch[n - 1] = (window.__versuch[n - 1] || 0) + 1; throw new Error('Kein Speicher (Probe)'); } return g.call(pdf, n); }; });
    const hin = i => page.evaluate(i => { const h = document.querySelector(`.seite[data-i="${i}"] .blatt-hinweis`); return h ? h.textContent : ''; }, i), versuche = i => page.evaluate(i => window.__versuch[i], i), hier = async i => { await zeige(page, i); await page.waitForTimeout(250); await ruhe(page); };
    await hier(6); const h1 = await hin(6), t1 = await tinte(page, 6); await page.evaluate(() => { document.getElementById('edFlaeche').scrollTop += 3; }); await page.waitForTimeout(300); const v1 = await versuche(6); await hier(0); await hier(6); const h2 = await hin(6), t2 = await tinte(page, 6);
    ok('E: einmal gescheitert: Hinweis auf der Seite; nach Wegrollen und Zurück steht sie da, ohne Hinweis', /lässt sich gerade nicht zeichnen/.test(h1) && t1.n < 1000 && v1 === 1 && !h2 && t2.b > 900 && t2.n > 1000, [h1, t1, v1, h2, t2]);
    // Ein Feld genau dort, wo der Hinweis steht, liegt darüber
    await page.evaluate(() => { const S = window.__wfpdf.S; S.modus = 'ausfuellen'; S.doc.fields.push({ id: 'obenauf', page: 16, type: 'text', label: 'Notiz', x: 10, y: 3, w: 60, h: 4, value: '', geprueft: true }); window.__mal[16] = 99; document.getElementById('zPlus').click(); document.getElementById('zMinus').click(); }); await ruhe(page); await hier(16);
    const auf = await page.evaluate(() => { const s = document.querySelector('.seite[data-i="16"]'), h = s.querySelector('.blatt-hinweis'), f = s.querySelector('[data-id="obenauf"]'); if (!h || !f) return [!!h, !!f]; const a = h.getBoundingClientRect(), b = f.getBoundingClientRect(), x = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2, y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2; h.style.pointerEvents = 'auto'; const o = document.elementFromPoint(x, y); h.style.pointerEvents = ''; return { ueber: a.top < b.bottom && b.top < a.bottom, oben: !!o && !!o.closest('[data-id="obenauf"]') }; });
    ok('E: der Hinweis verdeckt kein Feld', auf.ueber === true && auf.oben === true, auf);
    await page.evaluate(() => { const S = window.__wfpdf.S; S.doc.fields = S.doc.fields.filter(f => f.id !== 'obenauf'); });
    // Erst weg von Seite 16, dann zoomen: stünde sie noch im Bild, zählte ein Versuch aus dem Zoomen mit (CI 2026-12-28: 2,3,3,3,3)
    await hier(0); await page.evaluate(() => { document.getElementById('zPlus').click(); document.getElementById('zMinus').click(); }); await page.waitForTimeout(400); await ruhe(page); await page.evaluate(() => { window.__versuch[16] = 0; }); page.__konsole.length = 1;
    const v = []; for (let k = 0; k < 5; k++) { await hier(16); v.push(await versuche(16)); await hier(0); } ok('E: immer gescheitert: je Besuch ein Versuch, höchstens drei, der Hinweis bleibt', v.join() === '1,2,3,3,3' && /lässt sich gerade nicht zeichnen/.test(await hin(16)) && page.__konsole.length === 4, [v, page.__konsole.length]);
    await hier(16); await page.evaluate(() => { window.__mal[16] = 0; document.getElementById('zPlus').click(); }); await page.waitForTimeout(300); await ruhe(page); await hier(16); ok('E: … und Zoomen versucht es noch einmal', !(await hin(16)) && (await tinte(page, 16)).n > 1000, [await hin(16), await tinte(page, 16)]); page.__konsole.length = 0; await page.click('#zMinus'); await ruhe(page); }
  // Geschlossen, während der Rand noch auf Ruhe wartet (150 ms nach dem Rollen): Der nächste muss trotzdem zeichnen. Und gewechselt, während das alte PDF eine Seite nie mehr liefert
  for (const wie of ['wartet', 'hängt']) { const vorher = await page.evaluate(async wie => {
      const W = window.__wfpdf, pdf = W.S.pdf, seiten = document.getElementById('seiten'), gross = i => { const c = seiten.children[i].querySelector('canvas'); return !!c && c.width > 300; }; let haengt = false;
      if (wie === 'hängt') { pdf.getPage = () => { haengt = true; return new Promise(() => {}); }; seiten.children[15].scrollIntoView(); const t = Date.now(); while (!haengt && Date.now() - t < 5000) await new Promise(r => setTimeout(r, 5)); await W.oeffneDok(window.__id); return haengt; }
      const ziel = [...seiten.children].findIndex((e, i) => !gross(i)); seiten.children[ziel].scrollIntoView(); const t = Date.now(); while (!gross(ziel) && Date.now() - t < 5000) { await new Promise(r => setTimeout(r, 2)); } document.getElementById('edFlaeche').scrollTop += 1; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = gross(ziel); document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 400)); await W.oeffneDok(window.__id); return c; }, wie);
    await ruhe(page); await page.waitForTimeout(400); const t = await tinte(page, 0); ok('E: ' + (wie === 'wartet' ? 'geschlossen, während der Rand noch wartet' : 'das bisherige PDF liefert eine Seite nie mehr') + ': nach dem Öffnen steht Seite 1 da', vorher && t.b > 900 && t.n > 1000, [vorher, t]); }
  // Hohe und flache Seiten gemischt: Reicht der Speicher nicht für alles, was zu sehen ist, wird es gröber, aber nichts bleibt weiß
  { const g = await page.evaluate(async () => { const W = window.__wfpdf, pdf = await PDFLib.PDFDocument.create(), f = await pdf.embedFont('Helvetica'); for (let i = 0; i < 9; i++) { const h = i % 2 ? 90 : 842, s = pdf.addPage([595, h]); for (let y = 20; y < h; y += 14) s.drawText('Erfundene Zeile auf Seite ' + (i + 1), { x: 40, y, size: 11, font: f }); }
      const [d] = await W.importDateien([new File([await pdf.save()], 'Erfunden gemischt.pdf', { type: 'application/pdf' })], null, { still: true }); window.__speicher = WFP.blattSpeicher; WFP.blattSpeicher = 5e6; await W.oeffneDok(d.id); return d.pages.length; }); await ruhe(page);
    await page.evaluate(() => document.querySelector('.seite[data-i="3"]').scrollIntoView({ block: 'center' })); await ruhe(page); await page.waitForTimeout(300); await ruhe(page);
    const s = await page.evaluate(() => { const o = document.getElementById('edFlaeche').getBoundingClientRect(), sicht = [...document.querySelectorAll('#seiten>.seite')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > o.top && r.top < o.bottom; }); return { sicht: sicht.map(e => [+e.dataset.i, (e.querySelector('canvas') || {}).width]), summe: [...document.querySelectorAll('#seiten canvas')].filter(c => c.width > 140).reduce((n, c) => n + c.width * c.height * 4, 0) }; });
    ok('E: hohe und flache Seiten: alles Sichtbare ist gezeichnet, zusammen in der Grenze', g === 9 && s.sicht.length >= 3 && s.sicht.every(x => x[1] > 140) && s.summe <= 5e6 * 1.01, s); // Hin und her: einmal ist die hohe Seite davor noch zu sehen, einmal nicht mehr. Danach allein auf einer hohen Seite: wieder fein
    const hin = d => page.evaluate(d => { const f = document.getElementById('edFlaeche'), z = document.querySelector('.seite[data-i="2"]').getBoundingClientRect().bottom - f.getBoundingClientRect().top; f.scrollTop += z + d; }, d), breite = i => page.evaluate(i => document.querySelector(`.seite[data-i="${i}"] canvas`).width, i), still = async () => { await page.waitForTimeout(300); await ruhe(page); };
    await hin(-30); await still(); const n0 = await page.evaluate(() => window.__log.length), b0 = await breite(4); for (let k = 0; k < 3; k++) { await hin(8); await still(); await hin(-30); await still(); } const neu = await page.evaluate(n => window.__log.slice(n).filter(z => z.seite === 3 || z.seite === 4).length, n0), b1 = await breite(4);
    ok('E: hin und her an der Grenze zweier Stufen: nichts wird neu gezeichnet', b0 > 140 && b0 === b1 && neu === 0, [b0, b1, neu]);
    await page.evaluate(() => { const f = document.getElementById('edFlaeche'), e = document.querySelector('.seite[data-i="4"]'), r = e.getBoundingClientRect(), o = f.getBoundingClientRect(); f.scrollTop += r.top - o.top + (r.height - o.height) / 2; }); await still(); const allein = await breite(4); ok('E: … und mit genug Platz ist die Seite wieder fein', allein > b0, [b0, allein]);
    await page.evaluate(async () => { window.__zwei = window.__wfpdf.S.doc.id; WFP.blattSpeicher = window.__speicher; await window.__wfpdf.oeffneDok(window.__id); }); await ruhe(page); }
  // Ein Stück gerollt und zu jedem Zeitpunkt davor, während und nach der Wartezeit weggegangen, auf jedem Weg: Danach steht im nächsten Dokument Seite 1 da
  { const weiss = []; for (const weg of ['Bibliothek', 'anderes', 'dasselbe', 'Zoom']) for (const ms of [0, 60, 110, 140]) {
      await page.evaluate(async ([weg, ms]) => { const W = window.__wfpdf, f = document.getElementById('edFlaeche'); f.scrollTop += document.querySelector('.seite').offsetHeight; await new Promise(r => setTimeout(r, ms));
        if (weg === 'Bibliothek') { document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 200)); } else if (weg === 'Zoom') document.getElementById('zPlus').click(); else await W.oeffneDok(weg === 'anderes' ? window.__zwei : window.__id); await W.oeffneDok(window.__id); }, [weg, ms]);
      let t = { n: 0 }; for (let k = 0; k < 80 && !(t.b > 300 && t.n > 1000); k++) { await page.waitForTimeout(100); t = await tinte(page, 0); }   // bis die Schrift dasteht; bleibt sie weiß, bleibt es weiß
      if (!(t.b > 300 && t.n > 1000)) weiss.push(weg + ' ' + ms); await ruhe(page); }
    ok('E: weggegangen zu 16 Zeitpunkten und Wegen: nie bleibt eine weiße Seite', !weiss.length, weiss); }
  // Mitten im Zeichnen geschlossen und wieder geöffnet
  page.__konsole.length = 0; await page.evaluate(async () => { document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 200)); await window.__wfpdf.oeffneDok(window.__id); document.getElementById('zPlus').click(); document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 300)); await window.__wfpdf.oeffneDok(window.__id); }); await ruhe(page);
  ok('E: schnell geschlossen und wieder geöffnet: Seite 1 steht da, ohne Fehler', (await tinte(page, 0)).n > 1000, await tinte(page, 0)); await schluss('E', page);
});
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
