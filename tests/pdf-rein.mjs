/* Weggelassene Seiten und gelöschte Einträge stecken nicht mehr in der ausgegebenen Datei (1.2.9, Datenschutz) — alles erfunden.
   Befund: pdf-lib nimmt beim Kopieren einer Seite alles mit, worauf sie zeigt. Verlinkt Seite 1 auf Seite 2, steckt die weggelassene
   Seite 2 samt Text und Bildern unsichtbar in der neuen Datei und lässt sich auslesen. Ebenso schreibt es Objekte weiter mit, auf die
   nichts mehr zeigt (alter Feldinhalt, früher entfernte Seiten).
   Gemessen wird an den BYTES, samt entpackter Ströme: ein erfundenes Wort und ein erfundenes Bild auf der weggelassenen Seite.
   S  Schneiden: „In Teile aufteilen“ (teileAnlegen), Stapel-Brief (zerlegen), lesbare Kopie davon
   B  das Behaltene bleibt heil: Seitenzahl, Text, Bild, Link nach außen, Formularfeld
   A  Ausgeben: fest, ausfüllbar, Vorlage, Teilen des Originals, Zusammenfügen, Seite anhängen
   U  Übersetzung: ruhiger Hinweis auf den verdeckten Originaltext, Fassung ohne ihn; ⓘ am Arbeitsstand
   WURZEL=<Ordner> prüft einen anderen Stand. Gegenprobe: node tests/gegenprobe_pdf-rein.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 500) : '')); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
/* Die Schnittfunktionen sind nicht nach außen gegeben: die ausgelieferte Kopie hängt sie für die Probe an window (Quelltext unberührt) */
const EIN = { 'assets/app.js': ['    window.__wfpdf = {', '    window.__teileAnlegen = teileAnlegen;\n    window.__wfpdf = {'], 'assets/stapel.js': ["  const KOPIE_KEY = ", "  window.__zerlegen = zerlegen; window.__kopien = kopienSchreiben;\n  const KOPIE_KEY = "] };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  if (p === '/bau.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<!doctype html><meta charset="utf-8"><script src="vendor/pdf-lib.min.js"></script>'); return; }
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); const e = EIN[p.replace(/^\//, '')];
  if (e) { const t = fs.readFileSync(f, 'utf8'); if (t.split(e[0]).length !== 2) throw new Error('Anschluss der Probe fehlt in ' + p); r.end(t.replace(e[0], () => e[1])); return; }
  fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
let browser;
try { const exe = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }

/* ---------- Bytes durchsuchen ---------- */
const WORT = 'ZEBRAKUCHEN', BLEIBT = 'APFELBAUM';
const formen = w => [w, Buffer.from(w).toString('hex'), Buffer.from([0xfe, 0xff, ...Buffer.from(w, 'utf16le').swap16()]).toString('hex'), Buffer.from(w, 'utf16le').swap16().toString('latin1')];
function lesen(b64) {
  const roh = Buffer.from(b64, 'base64'), s = roh.toString('latin1'), teile = [s], re = /stream\r?\n/g; let m;
  while ((m = re.exec(s))) {
    if (s.slice(m.index - 3, m.index) === 'end') continue;
    const a = m.index + m[0].length, e = s.indexOf('endstream', a); if (e < 0) break;
    try { teile.push(zlib.inflateSync(roh.subarray(a, e), { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString('latin1')); } catch (_) {}
    re.lastIndex = e + 9;
  }
  const hat = w => formen(w).some(f => teile.some(t => t.includes(f) || (/^[0-9a-f]+$/.test(f) && t.toLowerCase().includes(f))));
  return { hat, bild: b => roh.includes(Buffer.from(b, 'base64')), seiten: (teile.join('\n').match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length, alle: teile.join('\n') };
}

/* ---------- Dokumente: drei Seiten; Seite 2 trägt Wort und Bild, Seite 1 behält Wort, Bild und Link nach außen ---------- */
const bauen = () => {
  const jpg = async (a, b) => { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 24, 24); x.fillStyle = b; x.fillRect(5, 7, 9, 11); return new Uint8Array(await (await new Promise(g => c.toBlob(g, 'image/jpeg', 0.9))).arrayBuffer()); };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  window.__b64 = b64;
  window.__bauen = async art => {
    const { PDFDocument, StandardFonts, PDFName, PDFString, PDFRawStream } = PDFLib, doc = await PDFDocument.create(), f = await doc.embedFont(StandardFonts.Helvetica), N = s => PDFName.of(s), ctx = doc.context, p = [];
    for (let n = 1; n <= 3; n++) { const s = doc.addPage([595, 842]); p.push(s); s.drawText('Erfundenes Blatt ' + n, { x: 60, y: 760, size: 18, font: f }); }
    const geheim = await jpg('#c0a', '#0c5'), gut = await jpg('#04c', '#fd0');
    p[0].drawText('APFELBAUM', { x: 60, y: 500, size: 14, font: f }); p[0].drawImage(await doc.embedJpg(gut), { x: 60, y: 420, width: 60, height: 60 });
    p[1].drawText('ZEBRAKUCHEN', { x: 60, y: 400, size: 14, font: f }); const gi = await doc.embedJpg(geheim); p[1].drawImage(gi, { x: 60, y: 300, width: 60, height: 60 });
    const annot = o => ctx.register(ctx.obj(Object.assign({ Type: 'Annot', Rect: [60, 755, 260, 780], Border: [0, 0, 0] }, o)));
    const annots = [annot({ Subtype: 'Link', Rect: [60, 700, 260, 720], A: { S: 'URI', URI: PDFString.of('https://beispiel.example/seite') } })];
    if (art === 'link') annots.push(annot({ Subtype: 'Link', Dest: [p[1].ref, 'Fit'] }));
    if (art === 'aktion') annots.push(annot({ Subtype: 'Link', A: { S: 'GoTo', D: [p[1].ref, 'Fit'] } }));
    if (art === 'antwort') { const andere = ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Text', Rect: [10, 10, 30, 30], P: p[1].ref, Contents: PDFString.of('ZEBRAKUCHEN') })); p[1].node.set(N('Annots'), ctx.obj([andere])); annots.push(annot({ Subtype: 'Text', IRT: andere, Contents: PDFString.of('Antwort') })); }
    if (art === 'artikel') { const a = ctx.nextRef(), b = ctx.nextRef(); ctx.assign(a, ctx.obj({ Type: 'Bead', N: b, V: b, P: p[0].ref, R: [0, 0, 100, 100] })); ctx.assign(b, ctx.obj({ Type: 'Bead', N: a, V: a, P: p[1].ref, R: [0, 0, 100, 100] })); p[0].node.set(N('B'), ctx.obj([a])); }
    p[0].node.set(N('Annots'), ctx.obj(annots));
    if (art === 'feld') { const t = doc.getForm().createTextField('gemeinsam'); for (const s of [p[0], p[1]]) t.addToPage(s, { x: 60, y: 100, width: 200, height: 20 }); }
    if (art === 'ressourcen') { // manche Programme geben allen Seiten EIN Verzeichnis mit allen Bildern
      await doc.flush(); const alle = ctx.obj({ XObject: {}, Font: {} }); for (const s of p) { const r = s.node.Resources(); for (const k of ['XObject', 'Font']) { const d = r.lookup(N(k)); if (d) for (const [n, v] of d.entries()) alle.lookup(N(k)).set(n, v); } }
      const ref = ctx.register(alle); for (const s of p) s.node.set(N('Resources'), ref); }
    if (art === 'waise') { // ein anderes Programm hat Seite 2 „gelöscht“: sie fehlt im Seitenbaum, steht aber noch in der Datei
      await doc.flush(); doc.removePage(1); }
    if (art === 'altwert') { const t = doc.getForm().createTextField('Bemerkung'); t.setText('ZEBRAKUCHEN'); t.addToPage(p[0], { x: 60, y: 200, width: 200, height: 20 }); doc.removePage(1); }
    if (art === 'ganz') { p[1].node.delete(N('Annots')); const t = doc.getForm().createTextField('Vorname'); t.setText('Mara'); t.addToPage(p[0], { x: 60, y: 200, width: 200, height: 20 }); }
    const bytes = await doc.save(); return { original: b64(bytes), geheim: b64(geheim), gut: b64(gut) };
  };
  window.__ablegen = async (art, name) => { const d = await window.__holen(art), u = Uint8Array.from(atob(d.original), c => c.charCodeAt(0)); const [n] = await window.__wfpdf.importDateien([new File([u], (name || art) + '.pdf', { type: 'application/pdf' })], null, { still: true }); return Object.assign({ id: n.id }, d); };
};
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block', acceptDownloads: true });
const page = await ctx.newPage(); const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
/* Die Testdateien entstehen auf einer eigenen Seite mit der nackten pdf-lib: in der App räumte der Baustein sie schon beim Bauen auf */
const bau = await ctx.newPage(); await bau.goto(`http://127.0.0.1:${srv.address().port}/bau.html`); await bau.evaluate(bauen);
await page.exposeFunction('__holen', art => bau.evaluate(a => window.__bauen(a), art));
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.__wfpdf && window.__teileAnlegen && window.__zerlegen && window.PDFLib, null, { timeout: 30000 }); await page.evaluate(bauen);
const teil = async (n, f) => { if (process.env.NUR_TEIL && !process.env.NUR_TEIL.includes(n)) return; try { await f(); } catch (e) { ok(n + ': der Abschnitt läuft durch', false, String(e).slice(0, 400)); } };
const sauber = (name, erg, d, seiten) => { const r = lesen(erg), z = { wort: r.hat(WORT), bild: r.bild(d.geheim), seiten: r.seiten }; ok(name, !z.wort && !z.bild && z.seiten === seiten, z); return r; };

const ARTEN = { ohne: 'ohne Verweis', link: 'Link auf die Seite', aktion: 'Link mit Aktion GoTo', feld: 'Formularfeld auf beiden Seiten', ressourcen: 'gemeinsames Verzeichnis der Bilder', antwort: 'Antwort auf eine Notiz', artikel: 'Artikelkette' };
const WEGE = {
  'In Teile aufteilen': d => page.evaluate(async id => { const dd = window.__wfpdf.S.docs.find(x => x.id === id), t = await window.__teileAnlegen(dd, { teile: [{ nr: 1, von: 1, bis: 1, seiten: 1, mb: 1 }, { nr: 2, von: 2, bis: 3, seiten: 2, mb: 1 }] }); return window.__b64(await WFP.DB.getFile(t[0].id)); }, d.id),
  'Stapel-Brief': d => page.evaluate(async id => window.__b64(await window.__zerlegen(await WFP.DB.getFile(id), [0], {})), d.id),
  'Stapel-Brief, Seite 1 und 3, gedreht': d => page.evaluate(async id => window.__b64(await window.__zerlegen(await WFP.DB.getFile(id), [0, 2], { 0: 90 })), d.id),
  'lesbare Kopie des Briefs': d => page.evaluate(async id => { window.showDirectoryPicker = undefined; const alt = WFP.Zip.zip; WFP.Zip.zip = () => new Uint8Array(1); try { await window.__kopien([{ bytes: await window.__zerlegen(await WFP.DB.getFile(id), [0], {}), name: 'Brief.pdf', zeilen: [null], angaben: { titel: 'Brief', stichwoerter: [], scan: new Date() } }]); } finally { WFP.Zip.zip = alt; } return window.__b64(window.__wfpdfKopien[0].bytes); }, d.id)
};
await teil('S', async () => {
  for (const [art, was] of Object.entries(ARTEN)) {
    const d = await page.evaluate(a => window.__ablegen(a), art), o = lesen(d.original);
    ok(`S: ${was}: Kontrolle, im Original stehen Wort und Bild`, o.hat(WORT) && o.bild(d.geheim) && o.hat(BLEIBT) && o.bild(d.gut));
    for (const [weg, f] of Object.entries(WEGE)) { const erg = await f(d), n = /1 und 3/.test(weg) ? 2 : 1, r = sauber(`S: ${weg}: ${was}: Seite 2 steckt nicht mehr in der Datei`, erg, d, n);
      const heil = await page.evaluate(async b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)), pdf = await pdfjsLib.getDocument({ data: u }).promise, p = await pdf.getPage(1), t = (await p.getTextContent()).items.map(i => i.str).join(' '), an = await p.getAnnotations(); const c = document.createElement('canvas'), vp = p.getViewport({ scale: 1, rotation: 0 }); c.width = vp.width; c.height = vp.height; const x = c.getContext('2d'); await p.render({ canvasContext: x, viewport: vp, annotationMode: 0 }).promise; const px = x.getImageData(65, 842 - 425, 1, 1).data; return { n: pdf.numPages, t, url: an.some(a => /beispiel\.example/.test(a.url || a.unsafeUrl || '')), blau: px[2] > 150 && px[0] < 90 }; }, erg);
      ok(`B: ${weg}: ${was}: das Behaltene ist heil (Text, Bild, Link nach außen)`, heil.n === n && /APFELBAUM/.test(heil.t) && heil.blau && heil.url && r.bild(d.gut), heil); }
  }
});
await teil('A', async () => {
  const aus = (art, modus) => page.evaluate(async ({ art, modus }) => { const d = await window.__ablegen(art, art + ' ' + modus), dok = await WFP.DB.get('docs', d.id); if (art === 'altwert') dok.fields.forEach(f => { f.value = modus === 'vorlage' ? f.value : 'Birne'; }); const r = await WFP.Export.exportieren(dok, await WFP.DB.getFile(d.id), modus); return Object.assign(d, { aus: window.__b64(r.bytes), felder: dok.fields.length }); }, { art, modus });
  for (const modus of ['fest', 'ausfuellbar', 'vorlage']) {
    let d = await aus('altwert', modus), r = lesen(d.aus);
    ok(`A: ${modus}: Kontrolle, der alte Feldinhalt steht im Original`, lesen(d.original).hat(WORT) && d.felder > 0);
    ok(`A: ${modus}: der alte Feldinhalt des Originals steht nicht mehr in der Ausgabe`, !r.hat(WORT) && (modus === 'vorlage' || r.hat('Birne')), { wort: r.hat(WORT), neu: r.hat('Birne') });
    d = await aus('waise', modus); sauber(`A: ${modus}: eine früher gelöschte Seite steckt nicht mehr in der Ausgabe`, d.aus, d, 2);
  }
  // Teilen ohne Einträge gibt das Original weiter
  const t = await page.evaluate(async () => { const d = await window.__ablegen('waise', 'Teilen'); let f = null; navigator.canShare = () => true; navigator.share = async x => { f = x.files[0]; }; await window.__wfpdf.dlg.teilenDocs([d.id]); return Object.assign(d, { aus: f && window.__b64(new Uint8Array(await f.arrayBuffer())) }); });
  sauber('A: Teilen des Originals: eine früher gelöschte Seite steckt nicht mehr darin', t.aus, t, 2);
  // Seite anhängen: das Gelöschte wandert nicht in die neue Fassung
  const an = await page.evaluate(async () => { const d = await window.__ablegen('waise', 'Anhang'), S = window.__wfpdf.S, q = await PDFLib.PDFDocument.create(); q.addPage([595, 842]); await window.__wfpdf.oeffneDok(d.id); const dt = new DataTransfer(); dt.items.add(new File([await q.save()], 'A.pdf', { type: 'application/pdf' })); const i = document.getElementById('inAnhang'); i.files = dt.files; i.dispatchEvent(new Event('change')); for (let k = 0; k < 200 && S.doc.pages.length !== 3; k++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 300)); return Object.assign(d, { aus: window.__b64(await WFP.DB.getFile(d.id)) }); });
  sauber('A: Seite anhängen: eine früher gelöschte Seite steckt nicht mehr in der Datei', an.aus, an, 3);
  // ein gewöhnliches Dokument bleibt vollständig: alle Seiten, Felder, Link
  const g = await aus('ganz', 'ausfuellbar'), gr = lesen(g.aus), gf = await page.evaluate(async b => { const p = await PDFLib.PDFDocument.load(Uint8Array.from(atob(b), c => c.charCodeAt(0))); return [p.getPageCount(), p.getForm().getFields().map(f => f.getText && f.getText())]; }, g.aus);
  ok('A: ein gewöhnliches Dokument bleibt vollständig (3 Seiten, Bilder, Feld)', gr.hat(WORT) && gr.bild(g.geheim) && gr.bild(g.gut) && gr.seiten === 3 && gf[0] === 3 && gf[1].includes('Mara'), { gf, seiten: gr.seiten });
});
await teil('U', async () => {
  /* Übersetzung: das Original steht verdeckt darunter (gebaut wie in uebersetzung.js: Deckfläche, darüber der neue Text) */
  const u = await page.evaluate(async () => {
    const d = await window.__ablegen('ohne', 'Uebersetzt'), L = PDFLib, p = await L.PDFDocument.load(await WFP.DB.getFile(d.id)), f = await p.embedFont(L.StandardFonts.Helvetica), s = p.getPage(1);
    s.drawRectangle({ x: 55, y: 392, width: 200, height: 24, color: L.rgb(1, 1, 1) }); s.drawText('DECKTEXT', { x: 60, y: 400, size: 14, font: f }); p.getPage(2).setRotation(L.degrees(90)); const by = await p.save(), q = await (await pdfjsLib.getDocument({ data: by.slice(0) }).promise).getPage(3), v = q.getViewport({ scale: 1 }); await WFP.DB.put('files', { id: d.id, bytes: by });
    await WFP.dokSetzen(window.__wfpdf.S, WFP.DB, d.id, x => { x.uebersetzung = { von: 'de', nach: 'en', quelle: 'x', weg: 'probe' }; x.fields = [{ id: 'f1', page: 0, type: 'text', label: 'Name', x: 10, y: 80, w: 40, h: 3, value: 'BIRNENMUS', geprueft: true }, { id: 'f3', page: 2, type: 'text', label: 'Ort', x: 20, y: 30, w: 30, h: 5, value: 'MUSTERSTADT', geprueft: true }]; x.pages[2] = Object.assign({}, x.pages[2], { w: v.width, h: v.height, t: v.transform.slice(), rot: 90 }); });
    window.__geteilt = null; navigator.canShare = () => true; navigator.share = async x => { window.__geteilt = x.files[0]; }; await window.__wfpdf.oeffneDok(d.id); return d; });
  await page.evaluate(id => window.__wfpdf.dlg.teilenDocs([id]), u.id); await page.waitForSelector('.dlg [data-verdeckt]', { timeout: 15000 });
  ok('U: Übersetzung teilen: erst der ruhige Hinweis, noch nichts geteilt', await page.evaluate(() => /Enthält verdeckt auch den Originaltext/.test(document.querySelector('.dlg').textContent) && !window.__geteilt && !!document.querySelector('.dlg [data-teilen-jetzt]')));
  const geteilt = () => page.evaluate(async () => { for (let i = 0; i < 300 && !window.__geteilt; i++) await new Promise(r => setTimeout(r, 50)); const f = window.__geteilt; window.__geteilt = null; return f && window.__b64(new Uint8Array(await f.arrayBuffer())); });
  await page.click('.dlg [data-teilen-jetzt]'); const mit = lesen(await geteilt()); ok('U: Kontrolle: die gewöhnliche Fassung trägt den Originaltext verdeckt', mit.hat(WORT) && mit.hat('DECKTEXT'));
  await page.evaluate(id => window.__wfpdf.dlg.teilenDocs([id]), u.id); await page.click('.dlg [data-ohne-original-teilen]'); const b1 = await geteilt(), o1 = lesen(b1);
  ok('U: „Ohne Originaltext teilen“: der Originaltext steht nicht mehr in der Datei, der Eintrag schon', !o1.hat(WORT) && !o1.hat('Erfundenes') && o1.seiten === 3 && o1.hat('BIRNENMUS'), { wort: o1.hat(WORT), seiten: o1.seiten, eintrag: o1.hat('BIRNENMUS') });
  const sicht = await page.evaluate(async b => { const pdf = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b), c => c.charCodeAt(0)) }).promise, aus = []; for (const [n, x, y, w, h] of [[1, 60, 754, 160, 20], [1, 60, 842 * .17 - 2, 200, 20], [2, 60, 398, 90, 16]]) { const p = await pdf.getPage(n), vp = p.getViewport({ scale: 1 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; const k = c.getContext('2d'); await p.render({ canvasContext: k, viewport: vp }).promise; const d = k.getImageData(x, vp.height - y - h, w, h).data; let t = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) t++; aus.push(t); } return aus; }, b1);
  ok('U: … und zu sehen ist alles: Überschrift, Eintrag an seiner Stelle, übersetzter Text', sicht.every(n => n > 20), sicht);
  // auf der gedrehten Seite 3 sitzt der Eintrag in seinem Feld (20–50 % · 30–35 %), sonst nirgends
  const dreh = await page.evaluate(async b => { const p = await (await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b), c => c.charCodeAt(0)) }).promise).getPage(3), vp = p.getViewport({ scale: 1 }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const k = c.getContext('2d'); await p.render({ canvasContext: k, viewport: vp }).promise; const t = (x, y, w, h) => { const d = k.getImageData(x * c.width, y * c.height, w * c.width, h * c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n++; return n; }; return { quer: c.width > c.height, feld: t(.2, .295, .3, .06), alles: t(0, .15, .9, .85) }; }, b1);
  ok('U: … auch auf einer gedrehten Seite sitzt der Eintrag in seinem Feld', dreh.quer && dreh.feld > 40 && dreh.alles === dreh.feld, dreh);
  await page.evaluate(() => document.getElementById('edExport').click()); await page.waitForSelector('.dlg [data-verdeckt] [data-ohne-original]');
  for (const [haken, soll] of [[false, true], [true, false]]) {
    if (haken) await page.check('.dlg [data-ohne-original]'); const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.dlg [data-m="fest"]')]); const r = lesen(fs.readFileSync(await dl.path()).toString('base64'));
    ok(`U: „PDF ausgeben“ ${haken ? 'mit Haken: ohne Originaltext' : 'ohne Haken: wie bisher'}`, r.hat(WORT) === soll && r.hat('BIRNENMUS') && r.seiten === 3, { wort: r.hat(WORT), seiten: r.seiten }); await page.waitForFunction(() => !document.querySelector('.dlg [data-m="fest"]').disabled); }
  await page.evaluate(() => document.querySelector('.dlg [data-x]').click());
  const ganz = await page.evaluate(async () => { const d = await window.__ablegen('ohne', 'Gewoehnlich'); await window.__wfpdf.oeffneDok(d.id); document.getElementById('edExport').click(); await new Promise(r => setTimeout(r, 200)); const da = !!document.querySelector('.dlg [data-verdeckt]'); document.querySelector('.dlg [data-x]').click(); window.__geteilt = null; await window.__wfpdf.dlg.teilenDocs([d.id]); return [da, !!window.__geteilt]; });
  ok('U: ein gewöhnliches Dokument: kein Hinweis, Teilen geht sofort', !ganz[0] && ganz[1], ganz);
  // Aufräumen scheitert: ausgegeben wird trotzdem, aber nie ohne Warnung
  const w = await page.evaluate(async () => { const d = await window.__ablegen('altwert', 'Scheitert'), R = window.WFPPdfRein, aus = []; window.__geteilt = null; window.__reinAlt = { wirft: true }; await window.__wfpdf.dlg.teilenDocs([d.id]); aus.push(!window.__geteilt && /ließ sich nicht aufräumen/.test((document.querySelector('.dlg') || {}).textContent || '')); document.querySelector('.dlg [data-x]')?.click(); window.__reinAlt = null;
    const e = await window.__ablegen('waise', 'Scheitert 2'), alt = R && R.bytes; if (R) R.bytes = async () => { throw new Error('Probe'); }; window.__geteilt = null; await window.__wfpdf.dlg.teilenDocs([e.id]); aus.push(!window.__geteilt && /ließ sich nicht aufräumen/.test((document.querySelector('.dlg') || {}).textContent || '')); document.querySelector('.dlg [data-x]')?.click(); if (R) R.bytes = alt; return aus; });
  ok('U: scheitert das Aufräumen, wird vor dem Teilen gewarnt (mit Einträgen und beim Original)', w[0] && w[1], w);
  // 💾 Arbeitsstand
  await page.evaluate(() => document.getElementById('edSpeichern').click()); await page.waitForSelector('.dlg [data-dl]');
  ok('U: am Arbeitsstand steht hinter ⓘ, dass er nicht zum Weitergeben ist', await page.evaluate(() => { const i = document.querySelector('.dlg [data-stand-info]'); return !!i && !i.open && /gelöschte Teile/.test(i.textContent); }));
});
ok('keine Skriptfehler', !fehler.length, fehler);
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
