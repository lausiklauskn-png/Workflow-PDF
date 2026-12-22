/* „Als Bilder ausgeben“ klein und lesbar, und zu große Dateien (1.2.12). Alles erfunden.
   A Seitenbild: Graubild ohne Verlust, blasse Stempel, Fotos und Farbe · B Größe und Aussehen in der App · C saubere Seiten bleiben PDF-Seiten ·
   D die erwartete Größe steht im Fenster · E zu große Datei: ein verständlicher Satz, nichts Halbes bleibt liegen.
   WURZEL=<Ordner> · NUR_TEIL=ABCDE · Gegenprobe: node tests/gegenprobe_bild-ausgabe.mjs */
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
const teil = async (n, f) => { if (process.env.NUR_TEIL && !process.env.NUR_TEIL.includes(n)) return; try { await f(); } catch (e) { ok(n + ': der Abschnitt läuft durch', false, String(e).slice(0, 400)); } };

const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block', acceptDownloads: true }), page = await ctx.newPage(); page.setDefaultTimeout(30000);
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.__wfpdf && window.PDFLib && WFP.pdfRestFrage);
await page.evaluate(() => {
  WFP.Eingang.pruefen = async () => ({ stand: 'sauber', art: 'pdf', kern: WFP.Eingang.KERN_STAND, funde: [], angaben: [], hinweise: [], zeit: '' });
  window.__ein = async (bytes, name) => (await window.__wfpdf.importDateien([new File([bytes], name + '.pdf', { type: 'application/pdf' })], null, { still: true }))[0];
  window.__dok = id => WFP.DB.get('docs', id);
  window.__leinwand = (w, h, grund, malen) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = grund; x.fillRect(0, 0, w, h); malen(x); return c; };
  // Seite n einer PDF in 200 dpi, Bildpunkte
  window.__malen = async (bytes, n) => { const pdf = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise, p = await pdf.getPage(n), v = p.getViewport({ scale: 200 / 72 }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: v, intent: 'print' }).promise; const t = (await p.getTextContent()).items.map(i => i.str).join(' ').trim(); await pdf.destroy(); return { d: x.getImageData(0, 0, c.width, c.height), t }; };
  window.__abstand = (a, b) => { let max = 0, sum = 0; const n = Math.min(a.data.length, b.data.length); for (let i = 0; i < n; i++) { const u = Math.abs(a.data[i] - b.data[i]); if (u > max) max = u; sum += u; } return { max, mittel: +(sum / n).toFixed(2) }; };
  window.__teile = async bytes => { let f = null; navigator.canShare = () => true; navigator.share = async x => { f = x.files[0]; }; return () => f; };
});
await teil('A', async () => {
  const r = await page.evaluate(async () => {
    const SB = WFP.Seitenbild, aus = {}, text = (x, farbe, px = 31) => { x.fillStyle = farbe; x.font = px + 'px sans-serif'; for (let z = 0; z < 20; z++) x.fillText(z + ' Die Lieferung der Bretter erfolgt am Vormittag', 60, 60 + z * 50); };
    const zurueck = async (c, b) => { const P = await PDFLib.PDFDocument.create(); await SB.zeichnen(P, P.addPage([c.width * .36, c.height * .36]), b, c.width * .36, c.height * .36); const m = await window.__malen(await P.save(), 1); return { bild: m.d, gegen: window.__abstand(c.getContext('2d').getImageData(0, 0, c.width, c.height), m.d) }; };
    const fall = async (name, c) => { const b = await SB.packen(c), z = await zurueck(c, b); aus[name] = { art: b.art, kb: Math.round(b.bytes.length / 1024), gegen: z.gegen }; return z.bild; };
    const px = (d, x, y) => d.data[(y * d.width + x) * 4];
    await fall('text', window.__leinwand(1000, 1100, '#fff', x => text(x, '#000')));
    await fall('klein', window.__leinwand(1000, 1100, '#fff', x => text(x, '#000', 11)));   // 4 Punkt bei 200 dpi
    const blass = await fall('blass', window.__leinwand(1000, 1100, '#fff', x => { text(x, '#000'); x.fillStyle = '#fafafa'; x.fillRect(700, 1070, 12, 12); })); aus.blassPunkt = px(blass, 705, 1075);
    const ton = await fall('toenung', window.__leinwand(1000, 1100, '#fff', x => { text(x, '#000'); x.fillStyle = '#eeeeee'; x.fillRect(100, 1020, 600, 70); x.fillStyle = '#f5f5f5'; x.fillRect(200, 1040, 80, 30); })); aus.tonPunkte = [px(ton, 120, 1030), px(ton, 240, 1055)];
    await fall('foto', window.__leinwand(1000, 1100, '#fff', x => { const v = x.createLinearGradient(0, 0, 1000, 1100); v.addColorStop(0, '#222'); v.addColorStop(1, '#ddd'); x.fillStyle = v; x.fillRect(0, 0, 1000, 1100); const im = x.getImageData(0, 0, 1000, 1100); for (let i = 0; i < im.data.length; i += 4) { const q = (i * 7919 % 31) - 15; im.data[i] += q; im.data[i + 1] += q; im.data[i + 2] += q; } x.putImageData(im, 0, 0); }));
    const farbe = await fall('farbe', window.__leinwand(1000, 1100, '#fff', x => { text(x, '#000'); x.fillStyle = '#ffd9d9'; x.fillRect(700, 900, 200, 120); })); { const i = (950 * farbe.width + 800) * 4; aus.stempel = [...farbe.data.slice(i, i + 3)]; }
    // Briefkopf: farbiger Streifen oben, sonst Schrift; Farbe auf der ganzen Seite
    await fall('kopf', window.__leinwand(1000, 1100, '#fff', x => { text(x, '#000'); x.fillStyle = '#1a5fb4'; x.fillRect(620, 6, 300, 34); x.fillStyle = '#fff'; x.fillText('MUSTER', 640, 34); x.fillStyle = '#c01c28'; x.fillText('Unterschrift', 100, 1085); })); await fall('ganzbunt', window.__leinwand(1000, 1100, '#fff', x => text(x, '#1a3e8c')));
    const cs = window.CompressionStream; window.CompressionStream = undefined; await fall('ohnePacker', window.__leinwand(1000, 1100, '#fff', x => text(x, '#000'))); window.CompressionStream = cs;
    return aus;
  });
  ok('A: Schrift auf Weiß: Graubild mit 16 Stufen, kein Punkt weicht mehr als eine Stufe ab', r.text.art === 'grau4' && r.text.gegen.max <= 17, r.text);
  ok('A: auch 4-Punkt-Schrift bleibt Punkt für Punkt erhalten', r.klein.art === 'grau4' && r.klein.gegen.max <= 17, r.klein);
  ok('A: etwas fast Weißes wird nicht weiß (blasser Stempel)', r.blassPunkt < 255 && r.blassPunkt > 200, r.blassPunkt);
  ok('A: getönte Flächen: alle 256 Stufen, Helles auf Hellem bleibt genau zu unterscheiden', r.toenung.art === 'grau8' && r.toenung.gegen.max === 0 && r.tonPunkte.join() === '238,245', [r.toenung, r.tonPunkte]);
  ok('A: ein graues Foto wird nicht in 16 Stufen gezwungen', r.foto.art === 'jpeg', r.foto);
  ok('A: Farbe bleibt Farbe, ein blassroter Stempel ist gleich zu sehen', r.farbe.art === 'gemischt' && Math.abs(r.stempel[0] - 255) < 6 && Math.abs(r.stempel[1] - 217) < 6, [r.farbe.art, r.stempel]);
  ok('A: farbiger Briefkopf und Unterschrift: nur die Streifen als JPEG, der Rest verlustfrei, nichts versetzt', r.kopf.art === 'gemischt' && r.kopf.gegen.mittel < 1 && r.kopf.kb < r.text.kb * 1.6, [r.kopf, r.text.kb]);
  ok('A: Farbe auf der ganzen Seite: ein JPEG', r.ganzbunt.art === 'jpeg' && r.ganzbunt.gegen.mittel < 4, r.ganzbunt);
  ok('A: kann das Gerät nicht packen, wird es ein JPEG', r.ohnePacker.art === 'jpeg', r.ohnePacker);
});
await teil('B', async () => {
  const r = await page.evaluate(async () => {
    const L = PDFLib, d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica); for (let i = 0; i < 25; i++) { const s = d.addPage([595, 842]); if (i % 2) s.drawRectangle({ x: 400, y: 806, width: 140, height: 24, color: L.rgb(.1, .4, .7) }); for (let z = 0; z < 48; z++) s.drawText(`${i * 48 + z} Die Lieferung der Bretter erfolgt wie besprochen am Vormittag an die genannte Baustelle`, { x: 50, y: 790 - z * 15.5, size: 11, font: f }); }
    const by = await d.save(), x = await window.__ein(by, 'Lang'), r = await WFP.ausgabeAlsBilder(await window.__dok(x.id), by, 'original'), p = await L.PDFDocument.load(r.bytes);
    const a = await window.__malen(by, 14), b = await window.__malen(r.bytes, 14); return { mb: r.bytes.length / 1048576, seiten: p.getPageCount(), hinweise: r.hinweise, gegen: window.__abstand(a.d, b.d), vorher: !!a.t, nachher: b.t, mass: [p.getPage(0).getWidth(), p.getPage(0).getHeight()] };
  });
  ok('B: 25 dichte Textseiten, jede zweite mit farbigem Kopf, bleiben unter 8 MB', r.mb < 8 && r.seiten === 25, r); ok('B: … und sehen genauso aus (Seite 14, mit farbigem Kopf)', r.gegen.mittel < 0.5 && r.gegen.max <= 90 && r.mass.join() === '595,842', r.gegen); ok('B: … als Bild, ohne Warnung', r.vorher && !r.nachher && !r.hinweise.length, r);
});
await teil('C', async () => {
  const r = await page.evaluate(async () => {
    const L = PDFLib, N = s => L.PDFName.of(s), jpg = async (farbe, w) => { const c = window.__leinwand(w, 90, farbe, x => { x.fillStyle = '#000'; x.fillText(farbe, 9, 40); }); return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .9))).arrayBuffer()); };
    // Seite 1 und 2 teilen sich ein Verzeichnis mit einem Bild, das keine von beiden zeigt; 3 und 4 haben ihr eigenes. Nackt geschrieben (wie von früher)
    const bauen = async (was = {}) => { const d = await L.PDFDocument.create(); d.setProducer('Workfloh PDF'); const f = await d.embedFont(L.StandardFonts.Helvetica), geheim = await d.embedJpg(await jpg('#cc2200', 211)); await geheim.embed(); const s = []; for (let i = 0; i < 4; i++) { const p = d.addPage([595, 842]); p.drawText('SEITE' + (i + 1), { x: 60, y: 700, size: 20, font: f }); s.push(p); }
      const teilt = d.context.register(d.context.obj({ Font: s[0].node.Resources().lookup(N('Font')), XObject: d.context.obj({ Geheim: geheim.ref }) })); s[0].node.set(N('Resources'), teilt); const f2 = s[1].node.Resources().lookup(N('Font')); for (const [k, v] of f2.entries()) d.context.lookup(teilt).lookup(N('Font')).set(k, v); s[1].node.set(N('Resources'), teilt);
      if (was.kaestchen) d.getForm().createTextField('name').addToPage(s[3], { x: 60, y: 100, width: 200, height: 20 }); if (was.ebenen) d.catalog.set(N('OCProperties'), d.context.obj({ OCGs: [] }));
      d.__wfpStill = true; return d.save(); };
    const hatGeheim = async by => { const d = await L.PDFDocument.load(by); return d.context.enumerateIndirectObjects().some(([, o]) => o.dict instanceof L.PDFDict && String(o.dict.lookup(N('Width'))) === '211'); };
    const fall = async (was, m = 'original', aendern) => { const by = await bauen(was), x = await window.__ein(by, 'Gemischt'); await WFP.pdfRestMerken(x.id, was && was.grund || 'gemeinsam'); if (aendern) await WFP.dokSetzen(window.__wfpdf.S, WFP.DB, x.id, aendern); const r = await WFP.ausgabeAlsBilder(await window.__dok(x.id), by, m), t = []; const n = (await L.PDFDocument.load(r.bytes)).getPageCount(); for (let i = 1; i <= n; i++) t.push((await window.__malen(r.bytes, i)).t); const gegen = []; for (let i = 1; i <= n; i++) gegen.push(window.__abstand((await window.__malen(by, i)).d, (await window.__malen(r.bytes, i)).d).mittel); return { t: t.join('|'), n, vorher: await hatGeheim(by), geheim: await hatGeheim(r.bytes), hinweise: r.hinweise.length, gegen: Math.max(...gegen) }; };
    const feld = { id: 'f', page: 2, type: 'text', label: 'N', x: 50, y: 50, w: 30, h: 3, value: 'BIRNE', geprueft: true };
    return { grund: await fall(), fest: await fall({}, 'fest', x => { x.fields = [feld]; }), deck: await fall({}, 'fest', x => { x.fields = [Object.assign({}, feld, { decken: '#ffffff', gedruckt: 'ALT' })]; }), kaestchen: await fall({ kaestchen: 1 }), ebenen: await fall({ ebenen: 1 }), rest: await fall({ grund: 'rest' }), ue: await fall({}, 'original', x => { x.uebersetzung = { von: 'de', nach: 'en' }; }) };
  });
  ok('C: Kontrolle, das fremde Bild steckt in der alten Datei', r.grund.vorher, r.grund);
  ok('C: nur die betroffenen Seiten werden Bild, die sauberen behalten ihren Text, in der richtigen Reihenfolge', r.grund.t === '||SEITE3|SEITE4' && r.grund.n === 4, r.grund);
  ok('C: … das fremde Bild ist weg, keine Warnung, alles sieht gleich aus', !r.grund.geheim && !r.grund.hinweise && r.grund.gegen < 0.6, r.grund);
  ok('C: ein eigener Eintrag landet auch auf einer sauberen Seite', /^\|\|SEITE3\s+BIRNE\|SEITE4$/.test(r.fest.t) && !r.fest.geheim, r.fest);
  ok('C: eine Seite mit geändertem gedrucktem Eintrag wird immer Bild', !/SEITE3/.test(r.deck.t) && /SEITE4/.test(r.deck.t), r.deck);
  ok('C: eine Seite mit Formularkästchen wird Bild', r.kaestchen.t === '||SEITE3|', r.kaestchen);
  ok('C: im Zweifel alles als Bild: Ebenen, anderer Grund, Übersetzung', [r.ebenen, r.rest, r.ue].every(x => x.t === '|||' && !x.geheim), [r.ebenen.t, r.rest.t, r.ue.t]);
});
await teil('D', async () => {
  const r = await page.evaluate(async () => {
    const L = PDFLib, d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica); for (let i = 0; i < 12; i++) { const s = d.addPage([595, 842]); for (let z = 0; z < 40; z++) s.drawText(`${i * 40 + z} Erfundene Zeile mit etwas Text darin`, { x: 50, y: 790 - z * 18, size: 11, font: f }); }
    const by = await d.save(), x = await window.__ein(by, 'Groesse'), aus = {}; await WFP.pdfRestMerken(x.id, 'rest'); let f0 = null; navigator.canShare = () => true; navigator.share = async y => { f0 = y.files[0]; };
    const lies = async () => { for (let i = 0; i < 200; i++) { const e = document.querySelector('.dlg [data-bilder-groesse]'); if (e && /groß/.test(e.textContent)) return e.textContent; await new Promise(r => setTimeout(r, 50)); } return (document.querySelector('.dlg [data-bilder-groesse]') || {}).textContent; }, zu = () => document.querySelectorAll('.dlg-grund').forEach(e => e.remove());
    await window.__wfpdf.dlg.teilenDocs([x.id]); aus.teilen = await lies(); document.querySelector('.dlg [data-rest="bilder"]').click(); for (let i = 0; i < 300 && !f0; i++) await new Promise(r => setTimeout(r, 50)); aus.wirklich = f0 && f0.size; zu();
    const alt = WFP.Seitenbild.packen; WFP.Seitenbild.packen = async c => ({ art: 'jpeg', breite: c.width, hoehe: c.height, bytes: new Uint8Array(3e6), groesse: 3e6 }); const p = WFP.pdfRestFrage([WFP.PdfRein.WARNUNG], [{ doc: await window.__dok(x.id), bytes: () => WFP.DB.getFile(x.id), m: 'fest' }]); aus.viel = await lies(); document.querySelector('.dlg [data-rest="nein"]').click(); await p; WFP.Seitenbild.packen = alt;
    const q = WFP.pdfRestFrage([WFP.PdfRein.WARNUNG]); await new Promise(r => setTimeout(r, 50)); aus.ohne = document.querySelector('.dlg [data-bilder-groesse]').textContent; document.querySelector('.dlg [data-rest="nein"]').click(); await q; return aus;
  });
  const z = +((/etwa ([\d,]+) MB/.exec(r.teilen) || [])[1] || '0').replace(',', '.') * 1048576; ok('D: beim Teilen steht die erwartete Größe da und stimmt auf ein Fünftel', z > 0 && r.wirklich && Math.abs(z / r.wirklich - 1) < 0.2, r);
  ok('D: bei viel Umfang steht dabei, dass es für eine E-Mail zu viel ist, sonst nicht', /etwa 34,3 MB groß\. Für eine E-Mail/.test(r.viel) && !/E-Mail/.test(r.teilen), r); ok('D: ruft die Hülle ohne Liste, bleibt die Zeile leer', r.ohne === '', r.ohne);
});
await teil('E', async () => {
  const r = await page.evaluate(async () => {
    const SATZ = 'Die Datei ist zu groß für diese App, höchstens rund 130 MB. Teile sie vorher auf.', S = window.__wfpdf.S, aus = { standard: WFP.maxDatei }, pdf = async (kb, t) => { const d = await PDFLib.PDFDocument.create(); d.addPage([595, 842]).drawText(t || 'Erfunden', { x: 60, y: 700, size: 14 }); await d.attach(crypto.getRandomValues(new Uint8Array(Math.min(65536, kb * 1024))), 'a.bin'); return d.save(); };
    const stand = async () => { const a = []; for (const s of ['docs', 'files', 'texte', 'vektoren']) a.push((await WFP.DB.keys(s)).length); return a.join(); }, satzDa = () => { const t = [...document.querySelectorAll('.dlg, .toast')].map(e => e.textContent).join(' '); return t.includes(SATZ); }, zu = () => document.querySelectorAll('.dlg-grund').forEach(e => e.remove());
    const klein = await pdf(1), gross = await pdf(60), da = await window.__ein(klein, 'Klein'); await new Promise(r => setTimeout(r, 300)); zu(); const vor = await stand();
    WFP.maxDatei = 40000; let gelesen = 0; const datei = new File([gross], 'Gross.pdf', { type: 'application/pdf' }), ab = datei.arrayBuffer.bind(datei); datei.arrayBuffer = () => { gelesen++; return ab(); };
    aus.einlesen = [(await window.__wfpdf.importDateien([datei, new File([klein], 'Mit.pdf', { type: 'application/pdf' })], null, { still: true })).length, satzDa(), gelesen]; zu(); const mit = S.docs.find(x => x.name === 'Mit'); await WFP.DB.del('docs', mit.id); await WFP.DB.del('files', mit.id); await WFP.DB.del('texte', mit.id); aus.stand1 = [vor, await stand()];
    const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
    await window.__wfpdf.importDateien([new File([JSON.stringify({ format: 'workfloh-pdf-arbeitsstand', version: 1, doc: { id: 'neu-stand', name: 'S', fields: [], pages: [] }, pdf: b64(gross) })], 'S.workfloh.json', { type: 'application/json' })], null, { still: true }); aus.arbeitsstand = satzDa(); zu(); aus.stand2 = await stand();
    // Zusammenführen: eine Seite anhängen, die Datei würde zu groß
    await window.__wfpdf.oeffneDok(da.id); const vorher = (await WFP.DB.getFile(da.id)).length, dt = new DataTransfer(); dt.items.add(new File([await (async () => { const d = await PDFLib.PDFDocument.create(); const p = d.addPage([595, 842]); const c = window.__leinwand(300, 300, '#fff', x => { const im = x.getImageData(0, 0, 300, 300); for (let i = 0; i < im.data.length; i++) im.data[i] = Math.random() * 255; x.putImageData(im, 0, 0); }); p.drawImage(await d.embedJpg(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', 1))).arrayBuffer()))); return d.save(); })()], 'A.pdf', { type: 'application/pdf' })); const i = document.getElementById('inAnhang'); i.files = dt.files; i.dispatchEvent(new Event('change')); for (let k = 0; k < 100 && !satzDa(); k++) await new Promise(r => setTimeout(r, 50)); aus.anhang = [satzDa(), S.doc.pages.length, (await WFP.DB.get('docs', da.id)).pages.length, (await WFP.DB.getFile(da.id)).length === vorher]; aus.stand3 = await stand(); document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 300));
    WFP.maxDatei = aus.standard; await new Promise(r => setTimeout(r, 200)); document.querySelectorAll('.toast').forEach(e => { e.textContent = ''; });
    // Die Ablage selbst sagt „zu groß“ (andere Grenze, Pro-Hülle) oder ist mitten im Ablegen voll
    const put = WFP.DB.put, putFile = WFP.DB.putFile; WFP.DB.putFile = async () => { throw new Error('The serialized keys and/or value are too large (size=190820924 bytes, max=133169152 bytes).'); }; await window.__wfpdf.importDateien([new File([gross], 'G2.pdf', { type: 'application/pdf' })], null, { still: true }); aus.ablage = satzDa(); zu(); WFP.DB.putFile = putFile; aus.stand4 = await stand();
    WFP.DB.put = (s, o) => s === 'docs' ? Promise.reject(new Error('kein Platz')) : put(s, o); await window.__wfpdf.importDateien([new File([gross], 'G3.pdf', { type: 'application/pdf' })], null, { still: true }); zu(); aus.stand5 = await stand();
    await window.__wfpdf.importDateien([new File([gross], 'G4.pdf', { type: 'application/pdf' })], null, { still: true, vorSpeichern: async d => { d.id = da.id; } }); zu(); WFP.DB.put = put; aus.vorhandenBleibt = !!await WFP.DB.getFile(da.id);
    aus.sprachen = {}; for (const l of ['en', 'ru', 'ar']) { WFP.Sprache.setzen(l); WFP.maxDatei = 40000; await window.__wfpdf.importDateien([datei], null, { still: true }); await new Promise(r => setTimeout(r, 300)); aus.sprachen[l] = (document.querySelector('.dlg li p') || {}).textContent; zu(); } WFP.maxDatei = aus.standard; return aus;
  });
  ok('E: die Grenze liegt unter der des Browsers (133 169 152 Byte)', r.standard > 1.2e8 && r.standard < 133e6, r.standard);
  ok('E: einlesen: verständlicher Satz, die Datei wird gar nicht erst gelesen, die anderen kommen herein', r.einlesen.join() === '1,true,0', r.einlesen); ok('E: … und nichts Halbes bleibt liegen', r.stand1[0] === r.stand1[1], r.stand1);
  ok('E: Arbeitsstand: derselbe Satz, nichts bleibt liegen', r.arbeitsstand && r.stand2 === r.stand1[0], [r.arbeitsstand, r.stand2]);
  ok('E: Seite anhängen: derselbe Satz, Datei und Seitenzahl unverändert', r.anhang.join() === 'true,1,1,true' && r.stand3 === r.stand1[0], [r.anhang, r.stand3]);
  ok('E: meldet erst die Ablage „zu groß“, steht derselbe Satz da', r.ablage && r.stand4 === r.stand1[0], [r.ablage, r.stand4]);
  ok('E: ist der Speicher mitten im Ablegen voll, bleibt keine Datei ohne Dokument', r.stand5 === r.stand1[0], [r.stand5, r.stand1[0]]); ok('E: … und die Datei eines vorhandenen Dokuments wird dabei nie weggeräumt', r.vorhandenBleibt);
  ok('E: der Satz steht in allen Sprachen da', /too large/.test(r.sprachen.en) && /слишком большой/.test(r.sprachen.ru) && /130/.test(r.sprachen.ar) && !/Datei/.test(r.sprachen.ar), r.sprachen);
});
ok('keine Skriptfehler', !fehler.length, fehler);
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
