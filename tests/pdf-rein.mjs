/* Weggelassene Seiten und gelöschte Einträge stecken nicht mehr in der ausgegebenen Datei (1.2.9, Datenschutz) — alles erfunden.
   Befund: pdf-lib nimmt beim Kopieren einer Seite alles mit, worauf sie zeigt. Verlinkt Seite 1 auf Seite 2, steckt die weggelassene
   Seite 2 samt Text und Bildern unsichtbar in der neuen Datei und lässt sich auslesen. Ebenso schreibt es Objekte weiter mit, auf die
   nichts mehr zeigt (alter Feldinhalt, früher entfernte Seiten).
   Gemessen wird an den BYTES, samt entpackter Ströme: ein erfundenes Wort und ein erfundenes Bild auf der weggelassenen Seite.
   S  Schneiden: „In Teile aufteilen“ (teileAnlegen), Stapel-Brief (zerlegen), lesbare Kopie davon
   B  das Behaltene bleibt heil: Seitenzahl, Text, Bild, Link nach außen, Formularfeld
   A  Ausgeben: fest, ausfüllbar, Vorlage, Teilen des Originals, Zusammenfügen, Seite anhängen
   D  Felder mit Deckfarbe: ein geänderter gedruckter Eintrag steckt nicht mehr darunter — auch nicht in den Bildpunkten
   W  lässt sich ein PDF nicht aufräumen, steht das dauerhaft am Dokument und VOR Teilen, Herunterladen und Sichern da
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
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }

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
    if (art === 'technisch') { // nichts herausgenommen, aber lose Reste, wie pdf-lib sie selbst hinterlässt: eine unbenutzte Schrift, ein leeres Formular, ein einzelnes Objekt
      await doc.embedFont(StandardFonts.Courier); const t = doc.getForm().createTextField('kurz'); t.addToPage(p[0], { x: 60, y: 200, width: 100, height: 20 }); await doc.flush(); doc.getForm().removeField(t); ctx.register(ctx.obj({ Lose: 1 })); }
    if (art === 'altwert') { const t = doc.getForm().createTextField('Bemerkung'); t.setText('ZEBRAKUCHEN'); t.addToPage(p[0], { x: 60, y: 200, width: 200, height: 20 }); doc.removePage(1); }
    if (art === 'ganz') { p[1].node.delete(N('Annots')); const t = doc.getForm().createTextField('Vorname'); t.setText('Mara'); t.addToPage(p[0], { x: 60, y: 200, width: 200, height: 20 }); }
    if (art === 'deck') { // Vorlese-Struktur mit dem gedruckten Text, ein Stempel auf Seite 2, ein Link von Seite 1 dorthin
      const wurzel = ctx.nextRef(), el = ctx.register(ctx.obj({ Type: 'StructElem', S: 'P', P: wurzel, Pg: p[1].ref, ActualText: PDFString.of('ZEBRAKUCHEN') })); ctx.assign(wurzel, ctx.obj({ Type: 'StructTreeRoot', K: [el] })); doc.catalog.set(N('StructTreeRoot'), wurzel);
      const bild = ctx.register(ctx.stream('1 0 0 rg 0 0 60 40 re f', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 60, 40] }));
      p[1].node.set(N('Annots'), ctx.obj([ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Stamp', F: 4, Rect: [400, 600, 460, 640], AP: { N: bild } }))]));
      p[0].node.set(N('Annots'), ctx.obj([...annots, annot({ Subtype: 'Link', Dest: [p[1].ref, 'Fit'] })])); }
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
  for (const [art, was] of Object.entries(ARTEN)) { if (art === 'ressourcen') continue;   // eigener Abschnitt G
    const d = await page.evaluate(a => window.__ablegen(a), art), o = lesen(d.original);
    ok(`S: ${was}: Kontrolle, im Original stehen Wort und Bild`, o.hat(WORT) && o.bild(d.geheim) && o.hat(BLEIBT) && o.bild(d.gut));
    for (const [weg, f] of Object.entries(WEGE)) { const erg = await f(d), n = /1 und 3/.test(weg) ? 2 : 1, r = sauber(`S: ${weg}: ${was}: Seite 2 steckt nicht mehr in der Datei`, erg, d, n);
      const heil = await page.evaluate(async b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)), pdf = await pdfjsLib.getDocument({ data: u }).promise, p = await pdf.getPage(1), t = (await p.getTextContent()).items.map(i => i.str).join(' '), an = await p.getAnnotations(); const c = document.createElement('canvas'), vp = p.getViewport({ scale: 1, rotation: 0 }); c.width = vp.width; c.height = vp.height; const x = c.getContext('2d'); await p.render({ canvasContext: x, viewport: vp, annotationMode: 0 }).promise; const px = x.getImageData(65, 842 - 425, 1, 1).data; return { n: pdf.numPages, t, url: an.some(a => /beispiel\.example/.test(a.url || a.unsafeUrl || '')), blau: px[2] > 150 && px[0] < 90 }; }, erg);
      ok(`B: ${weg}: ${was}: das Behaltene ist heil (Text, Bild, Link nach außen)`, heil.n === n && /APFELBAUM/.test(heil.t) && heil.blau && heil.url && r.bild(d.gut), heil); }
  }
});
/* Gemeinsames Verzeichnis: ein Bild, das keine behaltene Seite benutzt, steht in Ressourcen, die sich die Seiten teilen. Der Baustein nimmt es nicht
   weg, sondern sagt es: jeder Weg warnt, und „Als Bilder ausgeben“ gibt wirklich nichts mit. Endgültig so (Fassung 8, die kürzte, nahm sichtbare Bilder mit). */
await teil('G', async () => {
  const d = await page.evaluate(() => window.__ablegen('ressourcen', 'Gemeinsam')), o = lesen(d.original); ok('G: Kontrolle, im Original stehen Wort und Bild', o.hat(WORT) && o.bild(d.geheim) && o.bild(d.gut));
  const g = await page.evaluate(async id => {
    const R = WFP.PdfRein, S = window.__wfpdf.S, by = await WFP.DB.getFile(id), dd = S.docs.find(x => x.id === id), t = await window.__teileAnlegen(dd, { teile: [{ nr: 1, von: 1, bis: 1, seiten: 1, mb: 1 }, { nr: 2, von: 2, bis: 3, seiten: 2, mb: 1 }] }), aus = {};
    aus.teil = (await WFP.DB.get('docs', t[0].id)).pdfRest || null; aus.teilId = t[0].id; aus.teilDatei = window.__b64(await WFP.DB.getFile(t[0].id));
    const b1 = await window.__zerlegen(by, [0], {}), b2 = await window.__zerlegen(by, [0, 2], { 0: 90 }); aus.brief = [R.grundVon(b1), R.grundVon(b2)];
    window.showDirectoryPicker = undefined; const alt = WFP.Zip.zip; WFP.Zip.zip = () => new Uint8Array(1); const angaben = { titel: 'Brief', stichwoerter: [], scan: new Date() };
    const k = await window.__kopien([{ bytes: b1, name: 'Brief.pdf', zeilen: [null], angaben }]), k2 = await window.__kopien([{ bytes: await WFP.DB.getFile(t[0].id), rest: R.bleibt(await WFP.DB.get('docs', t[0].id)), name: 'Brief.pdf', zeilen: [null], angaben }]); WFP.Zip.zip = alt; aus.kopie = [k.namen.length, k.fehler, k2.namen.length];
    await window.__wfpdf.S; const x = await WFP.DB.get('docs', t[0].id), b = await WFP.DB.getFile(x.id); for (const m of ['fest', 'original']) { const r = await WFP.ausgabeOhneOriginal(x, b, m), i = await WFP.ausgabeAlsBilder(x, b, m); aus[m] = [r.hinweise, i.hinweise, window.__b64(i.bytes)]; }
    return aus;
  }, d.id);
  ok('G: In Teile aufteilen: das Teil trägt dauerhaft den Vermerk', g.teil && g.teil.grund === 'gemeinsam', g.teil);
  ok('G: Kontrolle, das fremde Bild steckt wirklich noch im Teil (deshalb die Warnung), das Wort nicht', lesen(g.teilDatei).bild(d.geheim) && !lesen(g.teilDatei).hat(WORT));
  ok('G: Stapel-Brief, auch Seite 1 und 3: als nicht sauber gemeldet', g.brief.join() === 'gemeinsam,gemeinsam', g.brief);
  ok('G: die lesbare Kopie wird nicht geschrieben und sagt warum', g.kopie[0] === 0 && /aufräumen/.test(g.kopie[1].join()), g.kopie); ok('G: … auch nicht, wenn der Brief schon in der Bibliothek liegt', g.kopie[2] === 0, g.kopie[2]);
  for (const m of ['fest', 'original']) { ok(`G: ${m}: die Warnung geht mit`, /ließ sich nicht aufräumen/.test(g[m][0].join()), g[m][0]); const r = lesen(g[m][2]); ok(`G: ${m}: „Als Bilder ausgeben“ ist sauber und ohne Warnung`, !g[m][1].length && !r.bild(d.geheim) && !r.hat(WORT) && r.seiten === 1, { h: g[m][1], bild: r.bild(d.geheim) }); }
  // Seite anhängen: gespeichert ist danach sauber, das fremde Bild steckt aber weiter darin → der Vermerk bleibt
  const an = await page.evaluate(async id => { const S = window.__wfpdf.S, q = await PDFLib.PDFDocument.create(); q.addPage([595, 842]); await window.__wfpdf.oeffneDok(id); const n = S.doc.pages.length, dt = new DataTransfer(); dt.items.add(new File([await q.save()], 'A.pdf', { type: 'application/pdf' })); const i = document.getElementById('inAnhang'); i.files = dt.files; i.dispatchEvent(new Event('change')); for (let k = 0; k < 200 && S.doc.pages.length === n; k++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 600)); document.getElementById('edZurueck').click(); const db = await WFP.DB.get('docs', id); return { n: db.pages.length, rest: db.pdfRest || null, datei: window.__b64(await WFP.DB.getFile(id)) }; }, g.teilId);
  ok('G: Seite anhängen nimmt den Vermerk nicht weg, solange das fremde Bild darin steckt', an.n === 2 && lesen(an.datei).bild(d.geheim) && an.rest && an.rest.grund === 'gemeinsam', { n: an.n, rest: an.rest });
  /* Was die Datei schon beim Einlesen trug (angehängte Änderungen eines anderen Programms, Unterschrift): nur das Original warnt, und nur solange es stimmt */
  const u = await page.evaluate(async () => { const d = await window.__ablegen('ohne', 'Angehaengt'), hol = async () => { const x = await WFP.DB.get('docs', d.id); return x; }, by = await WFP.DB.getFile(d.id), alt = WFPPdfRein.bytes, opt = [], aus = {}; WFPPdfRein.bytes = async (b, L, o) => { opt.push(o); return { bytes: b, geaendert: false, grund: 'angehaengt', verdacht: true }; };
    aus.original = (await WFP.ausgabeOhneOriginal(await hol(), by, 'original')).hinweise.length; aus.marke = ((await hol()).pdfRest || {}).grund; aus.opt = opt[0];
    WFPPdfRein.bytes = async (b, L, o) => { opt.push(o); return { bytes: b, geaendert: false, grund: '', verdacht: false }; }; aus.fest = (await WFP.ausgabeOhneOriginal(await hol(), by, 'fest')).hinweise.length; aus.bleibt = ((await hol()).pdfRest || {}).grund; aus.danach = (await WFP.ausgabeOhneOriginal(await hol(), by, 'original')).hinweise.length; aus.weg = !(await hol()).pdfRest;
    const p = await PDFLib.PDFDocument.load(by.slice(0)); p.setTitle('anders'); opt.length = 0; await WFP.ausgabeOhneOriginal(await hol(), await p.save(), 'original'); aus.anders = opt[0]; WFPPdfRein.bytes = alt; return aus; });
  ok('G: angehängte Änderungen: das Original warnt und trägt die Marke, eine neu gebaute Fassung nicht', u.original === 1 && u.marke === 'angehaengt' && u.fest === 0 && u.bleibt === 'angehaengt', u);
  ok('G: … findet sich beim Original nichts mehr, geht die Marke von selbst', u.danach === 0 && u.weg, u);
  ok('G: eine nie geänderte Datei wird als unberührt gemeldet, eine geänderte nicht', u.opt.unberuehrt === true && !u.opt.geaendert && u.anders.unberuehrt === false && u.anders.geaendert === true, [u.opt, u.anders]);
  // Eine Übersetzung entsteht aus derselben Datei und erbt den Vermerk
  const e = await page.evaluate(async id => { const S = window.__wfpdf.S, d = await WFP.DB.get('docs', id), by = await WFP.DB.getFile(id), p = await PDFLib.PDFDocument.load(by.slice(0)), b = await p.save(), neu = {}, sauber = {}; await WFP.PdfRein.erben(d)(neu, { bytes: b }); const q = await PDFLib.PDFDocument.create(); q.addPage(); await WFP.PdfRein.erben(d)(sauber, { bytes: await q.save() }); return { still: WFP.PdfRein.grundVon(b), neu: neu.pdfRest, sauber: sauber.pdfRest || null }; }, g.teilId);
  ok('G: eine daraus gebaute Übersetzung erbt den Vermerk, eine ganz neue Datei nicht', e.still === '' && e.neu && e.neu.grund === 'gemeinsam' && !e.sauber, e);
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
  /* Ein Original, aus dem niemand etwas herausgenommen hat, bleibt Byte für Byte, wie es war: beim Einlesen, Öffnen, nach dem Neuladen und beim Teilen */
  const unberührt = {}; for (const art of ['ohne', 'link', 'feld', 'ressourcen', 'technisch']) unberührt[art] = await page.evaluate(async a => { const d = await window.__ablegen(a, 'Unberuehrt ' + a); await window.__wfpdf.oeffneDok(d.id); await new Promise(r => setTimeout(r, 900)); document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 200)); return d; }, art);
  await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.PDFLib && window.__wfpdf.S.docs.length); await page.evaluate(bauen);
  for (const [art, d] of Object.entries(unberührt)) { const u = await page.evaluate(async d => { await window.__wfpdf.oeffneDok(d.id); const db = window.__b64(await WFP.DB.getFile(d.id)) === d.original; let f = null; navigator.canShare = () => true; navigator.share = async x => { f = x.files[0]; }; await window.__wfpdf.dlg.teilenDocs([d.id]); const g = f && window.__b64(new Uint8Array(await f.arrayBuffer())) === d.original, m = window.__wfpdfTeilen && window.__wfpdfTeilen.dateien[0].m, w = (document.querySelector('.dlg') || {}).textContent || ''; document.querySelectorAll('.dlg-grund').forEach(x => x.remove()); return { db, geteilt: g, m, dialog: w.slice(0, 80) }; }, d); ok(`A: unverändertes Original (${art}): byte-gleich gespeichert und geteilt`, u.db && u.geteilt === true && u.m === 'original', u); }
  // Seite anhängen: das Gelöschte wandert nicht in die neue Fassung
  const an = await page.evaluate(async () => { const d = await window.__ablegen('waise', 'Anhang'), S = window.__wfpdf.S, q = await PDFLib.PDFDocument.create(); q.addPage([595, 842]); await window.__wfpdf.oeffneDok(d.id); const dt = new DataTransfer(); dt.items.add(new File([await q.save()], 'A.pdf', { type: 'application/pdf' })); const i = document.getElementById('inAnhang'); i.files = dt.files; i.dispatchEvent(new Event('change')); for (let k = 0; k < 200 && S.doc.pages.length !== 3; k++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 300)); return Object.assign(d, { aus: window.__b64(await WFP.DB.getFile(d.id)) }); });
  sauber('A: Seite anhängen: eine früher gelöschte Seite steckt nicht mehr in der Datei', an.aus, an, 3);
  // ein gewöhnliches Dokument bleibt vollständig: alle Seiten, Felder, Link
  const g = await aus('ganz', 'ausfuellbar'), gr = lesen(g.aus), gf = await page.evaluate(async b => { const p = await PDFLib.PDFDocument.load(Uint8Array.from(atob(b), c => c.charCodeAt(0))); return [p.getPageCount(), p.getForm().getFields().map(f => f.getText && f.getText())]; }, g.aus);
  ok('A: ein gewöhnliches Dokument bleibt vollständig (3 Seiten, Bilder, Feld)', gr.hat(WORT) && gr.bild(g.geheim) && gr.bild(g.gut) && gr.seiten === 3 && gf[0] === 3 && gf[1].includes('Mara'), { gf, seiten: gr.seiten });
});
await teil('D', async () => {
  /* Seite 2 trägt gedruckt ZEBRAKUCHEN (x 60, y 400); ein Feld liegt darüber und deckt ihn zu */
  const FELD = { id: 'd1', page: 1, type: 'text', label: 'Name', x: 9, y: 50, w: 40, h: 3.2, decken: '#ffffff', gedruckt: WORT, value: WORT, geprueft: true };
  const anlegen = (name, feld) => page.evaluate(async ({ name, f }) => { const d = await window.__ablegen('deck', name); await WFP.dokSetzen(window.__wfpdf.S, WFP.DB, d.id, x => { x.fields = [Object.assign({}, f)]; }); window.__geteilt = null; navigator.canShare = () => true; navigator.share = async x => { window.__geteilt = x.files[0]; }; return d; }, { name, f: Object.assign({}, FELD, feld) });
  const teilen = id => page.evaluate(id => window.__wfpdf.dlg.teilenDocs([id]), id);
  const da = () => page.evaluate(() => ({ hinweis: (document.querySelector('.dlg [data-verdeckt]') || {}).textContent || '', geteilt: !!window.__geteilt, toast: document.getElementById('toast').classList.contains('an') ? document.getElementById('toast').textContent : '' }));
  const holen = () => page.evaluate(async () => { for (let i = 0; i < 400 && !window.__geteilt; i++) await new Promise(r => setTimeout(r, 50)); const f = window.__geteilt; window.__geteilt = null; return f && window.__b64(new Uint8Array(await f.arrayBuffer())); });
  // Dunkle und rote Punkte im Bild SELBST (nicht auf der gezeichneten Seite: dort läge die Deckfläche darüber)
  // Seit 1.2.12 ist eine Bildseite ein Graubild, darüber farbige Streifen: alle Bilder der Seite an ihre Stelle gelegt, sonst nichts (kein Text, keine Deckfläche)
  const imBild = (b, seite) => page.evaluate(async ({ b, seite }) => {
    const L = PDFLib, N = x => L.PDFName.of(x), z = await L.PDFDocument.load(Uint8Array.from(atob(b), c => c.charCodeAt(0))), s = z.getPage(seite), xo = s.node.Resources().lookup(N('XObject')); if (!xo) return null;
    const co = s.node.Contents(), strom = o => new TextDecoder().decode(L.decodePDFRawStream(o).decode()), inhalt = co instanceof L.PDFArray ? co.asArray().map(x => strom(z.context.lookup(x))).join('\n') : strom(co);
    const W = Math.round(s.getWidth() * 200 / 72), H = Math.round(s.getHeight() * 200 / 72), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); let n = 0;
    const holen = async im => { const w = im.dict.lookup(N('Width')).asNumber(), h = im.dict.lookup(N('Height')).asNumber(); if (String(im.dict.get(N('Filter'))) === '/DCTDecode') return createImageBitmap(new Blob([im.contents], { type: 'image/jpeg' }));
      const bit = im.dict.lookup(N('BitsPerComponent')).asNumber(), u = L.decodePDFRawStream(im).decode(), zl = Math.ceil(w * bit / 8), d = new ImageData(w, h); for (let v = 0; v < h; v++) for (let q = 0; q < w; q++) { const t = bit === 8 ? u[v * zl + q] : 17 * (u[v * zl + (q >> 1)] >> (q & 1 ? 0 : 4) & 15), k = (v * w + q) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = t; d.data[k + 3] = 255; } return createImageBitmap(d); };
    let m = new DOMMatrix([200 / 72, 0, 0, -200 / 72, 0, H]); const stapel = [], werte = [];
    for (const t of inhalt.split(/\s+/)) {
      if (t === 'q') stapel.push(m); else if (t === 'Q') m = stapel.pop() || m; else if (t === 'cm') m = m.multiply(new DOMMatrix(werte.slice(-6).map(Number)));
      else if (t === 'Do') { const im = xo.lookup(N(werte[werte.length - 1].slice(1))); if (im && String(im.dict.get(N('Subtype'))) === '/Image') { n++; x.setTransform(m.multiply(new DOMMatrix([1, 0, 0, -1, 0, 1]))); x.drawImage(await holen(im), 0, 0, 1, 1); x.setTransform(1, 0, 0, 1, 0, 0); } } werte.push(t);
    }
    return n ? window.__punkte(await new Promise(r => c.toBlob(r, 'image/png'))) : null;
  }, { b, seite });
  await page.evaluate(() => { window.__punkte = async blob => { const i = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const n = (l, o, w, h, f) => { const d = x.getImageData(l * c.width, o * c.height, w * c.width, h * c.height).data; let k = 0; for (let j = 0; j < d.length; j += 4) if (f(d[j], d[j + 1], d[j + 2])) k++; return k; };
    return { feld: n(.09, .5, .4, .032, (r, g, b) => r + g + b < 700), kopf: n(.09, .06, .4, .06, (r, g, b) => r + g + b < 300), stempel: n(400 / 595, 202 / 842, 60 / 595, 40 / 842, (r, g, b) => r > 180 && g < 90 && b < 90) }; }; });

  let d = await anlegen('Deck gleich', {}); await teilen(d.id); let z = await da();
  ok('D: gedruckter Eintrag unverändert: kein Hinweis, Teilen geht sofort', !z.hinweis && z.geteilt && await page.evaluate(id => WFP.verdeckterText(window.__wfpdf.S.docs.find(x => x.id === id)) === '', d.id), z);
  d = await anlegen('Deck', { value: 'BIRNENMUS' }); await teilen(d.id); z = await da();
  ok('D: geänderter Eintrag: erst der Hinweis, noch nichts geteilt', /alte gedruckte Text/.test(z.hinweis) && !/Originaltext\./.test(z.hinweis) && !z.geteilt, z);
  if (z.hinweis) {
    await page.click('.dlg [data-ohne-original-teilen]'); const b = await holen(), r = lesen(b || ''), im = b && await imBild(b, 1);
    ok('D: „Ohne den alten Text teilen“: der gedruckte Eintrag steht nicht mehr in der Datei, der neue schon', !!b && !r.hat(WORT) && r.hat('BIRNENMUS') && r.seiten === 3, { wort: r.hat(WORT), neu: r.hat('BIRNENMUS'), seiten: r.seiten });
    ok('D: … auch nicht in den Bildpunkten unter dem Feld', !!im && im.feld === 0, im);
    ok('D: … Überschrift und Stempel der Seite sind noch zu sehen', !!im && im.kopf > 100 && im.stempel > 500, im);
    const l = b && await page.evaluate(async b => { const pdf = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b), c => c.charCodeAt(0)) }).promise, t = []; for (const n of [1, 3]) t.push((await (await pdf.getPage(n)).getTextContent()).items.map(i => i.str).join(' ')); const an = (await (await pdf.getPage(1)).getAnnotations()).filter(a => Array.isArray(a.dest)); return { t, ziel: an.length ? await pdf.getPageIndex(an[0].dest[0]) : null }; }, b);
    ok('D: … nur die betroffene Seite wird zum Bild: die anderen behalten ihren Text, der Link auf Seite 2 stimmt', !!l && /Blatt 1/.test(l.t[0]) && /Blatt 3/.test(l.t[1]) && l.ziel === 1, l);
    await teilen(d.id); z = await da(); const r2 = lesen(await holen() || '');
    ok('D: beim nächsten Teilen fragt nichts mehr, die Wahl gilt weiter, der Hinweis steht klein da', !z.hinweis && z.geteilt && !r2.hat(WORT) && r2.hat('BIRNENMUS') && /verdeckten Text/.test(z.toast) && /Ändern/.test(z.toast), { z, wort: r2.hat(WORT) });
    ok('D: die Wahl steht am gespeicherten Dokument', await page.evaluate(async id => (await WFP.DB.get('docs', id)).verdecktWahl, d.id) === 'ohne');
    if (/Ändern/.test(z.toast)) { await page.evaluate(() => document.querySelector('#toast button').click()); await page.waitForSelector('.dlg [data-mit-original-teilen]', { timeout: 20000 }).catch(() => {}); const w = await page.evaluate(async () => { const k = document.querySelector('.dlg [data-mit-original-teilen]'); if (!k) return null; k.click(); for (let i = 0; i < 200 && !document.querySelector('.dlg [data-ohne-original-teilen]'); i++) await new Promise(r => setTimeout(r, 50)); const j = document.querySelector('.dlg [data-teilen-jetzt]'); if (!j || window.__geteilt) return null; j.click(); return true; }); const r3 = w && lesen(await holen() || '');
      ok('D: „Ändern“ führt zurück zum gewöhnlichen PDF, und das bleibt gemerkt', !!r3 && r3.hat(WORT) && await page.evaluate(async id => (await WFP.DB.get('docs', id)).verdecktWahl, d.id) === 'mit', w); }
  }
  d = await anlegen('Deck leer', { value: '' }); await teilen(d.id); z = await da();
  ok('D: geleerter Eintrag: das Original mit dem gedruckten Eintrag geht nicht still hinaus', /alte gedruckte Text/.test(z.hinweis) && !z.geteilt && await page.evaluate(() => window.__wfpdfTeilen.dateien[0].m) === 'fest', z);
  await page.evaluate(() => document.querySelector('.dlg [data-x]')?.click());
  const art = await page.evaluate(({ f, w }) => { const v = (x, m) => WFP.verdeckterText({ fields: [Object.assign({}, f, x)] }, m); return { leer: v({ value: '  ' + w + '\n' }), alt: v({ gedruckt: undefined }), kreuz: v({ type: 'check', value: true }), offen: v({ value: 'X' }, 'original'), vorlage: v({}, 'vorlage'), ue: WFP.verdeckterText({ uebersetzung: {}, fields: [] }) }; }, { f: FELD, w: WORT });
  ok('D: WFP.verdeckterText: Leerzeichen zählen nicht, Felder von früher schon, Original und Kästchen nie, Vorlage immer', !art.leer && art.alt === 'deckfeld' && !art.kreuz && !art.offen && art.vorlage === 'deckfeld' && art.ue === 'uebersetzung', art);
  const huelle = await page.evaluate(async id => { const x = window.__wfpdf.S.docs.find(x => x.id === id), aus = {}; for (const m of ['fest', 'ausfuellbar', 'vorlage']) aus[m] = window.__b64((await WFP.ausgabeOhneOriginal(x, await WFP.DB.getFile(id), m)).bytes); return aus; }, d.id);
  for (const m of Object.keys(huelle)) { const im = await imBild(huelle[m], 1); ok(`D: WFP.ausgabeOhneOriginal (${m}): Text und Bildpunkte frei davon`, !lesen(huelle[m]).hat(WORT) && !!im && im.feld === 0, im); }
  // Ausgabe-Dialog: unverändertes Feld → nur die leere Vorlage ist betroffen
  d = await anlegen('Deck Vorlage', {}); await page.evaluate(async id => { await window.__wfpdf.oeffneDok(id); document.getElementById('edExport').click(); }, d.id); await page.waitForSelector('.dlg [data-m="vorlage"]');
  ok('D: „PDF ausgeben“: der Hinweis nennt nur die leere Vorlage', /leeren Vorlage/.test((await da()).hinweis), await da());
  if (await page.$('.dlg [data-ohne-original]')) { await page.check('.dlg [data-ohne-original]'); for (const [m, soll] of [['vorlage', false], ['fest', true]]) { const [dl] = await Promise.all([page.waitForEvent('download'), page.click(`.dlg [data-m="${m}"]`)]), r = lesen(fs.readFileSync(await dl.path()).toString('base64')); ok(`D: … mit Haken, ${m}: ${soll ? 'unverändert, Seite 2 bleibt Text' : 'der gedruckte Eintrag ist weg'}`, r.hat(WORT) === soll && r.seiten === 3, { wort: r.hat(WORT) }); await page.waitForFunction(m => !document.querySelector(`.dlg [data-m="${m}"]`).disabled, m); } }
  await page.evaluate(() => document.querySelector('.dlg [data-x]').click());
  // HTML zum Ausfüllen: die Seite ist ein Bild, der zugedeckte Eintrag darf nicht darin stehen
  const htm = await page.evaluate(async ({ id, f }) => { const t = await WFP.HtmlExport.htmlFormular({ name: 'x', pages: window.__wfpdf.S.docs.find(x => x.id === id).pages, fields: [Object.assign({}, f, { value: 'BIRNENMUS' })] }, await WFP.DB.getFile(id)), b = [...t.matchAll(/data:image\/jpeg;base64,([^"]+)/g)][1][1]; return window.__punkte(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'image/jpeg' })); }, { id: d.id, f: FELD });
  ok('D: HTML zum Ausfüllen: der zugedeckte Eintrag steht nicht im Seitenbild, der Rest schon', htm.feld === 0 && htm.kopf > 100, htm);
  // Ordner ausgeben: der Hinweis folgt der gewählten Art
  const o = await page.evaluate(async ({ id, f }) => { const S = window.__wfpdf.S, ord = { id: 'o-deck', name: 'Deckordner' }; await WFP.dokSetzen(S, WFP.DB, id, x => { x.folderId = ord.id; x.fields = [Object.assign({}, f, { value: 'BIRNENMUS' })]; delete x.verdecktWahl; }); await window.__wfpdf.dlg.ordnerAusgabe(ord); const g = document.querySelector('.dlg'), m = g.querySelector('[data-m]'), aus = {}; for (const v of ['fest', 'original', 'vorlage']) { m.value = v; m.dispatchEvent(new Event('change')); aus[v] = !!g.querySelector('[data-verdeckt]'); } g.querySelector('[data-x]').click(); return aus; }, { id: d.id, f: FELD });
  ok('D: Ordner ausgeben: Hinweis bei festem PDF und Vorlage, nicht beim Original', o.fest && o.vorlage && !o.original, o);
  // Felder erkennen merkt sich, was gedruckt stand
  const er = await page.evaluate(async ({ f }) => { const d = await window.__ablegen('deck', 'Deck erkannt'), x = await WFP.DB.get('docs', d.id); x.fields = [Object.assign({}, f, { value: '', gedruckt: undefined, decken: undefined })]; await window.__wfpdf.erkenneDok(x, await WFP.DB.getFile(d.id), false, () => {}); const g = x.fields.find(y => y.id === 'd1'); return { value: g.value, gedruckt: g.gedruckt, decken: g.decken, art: WFP.verdeckterText(x) }; }, { f: FELD });
  ok('D: „Felder erkennen“ merkt sich den gedruckten Eintrag', er.value === WORT && er.gedruckt === WORT && !!er.decken && er.art === '', er);
});
await teil('W', async () => {
  const stören = an => page.evaluate(an => { const P = PDFLib.PDFDocument.prototype; if (an) { const sp = P.save, fl = P.flush; let wirft = false; window.__heil = () => { P.save = sp; P.flush = fl; }; P.save = function () { wirft = true; return sp.apply(this, arguments); }; P.flush = async function () { if (wirft) { wirft = false; throw new Error('Probe'); } return fl.apply(this, arguments); }; for (const k of ['__wfpRein', '__kern']) P.save[k] = sp[k]; } else window.__heil(); }, an);
  const anhängen = id => page.evaluate(async id => { const S = window.__wfpdf.S, q = await PDFLib.PDFDocument.create(); q.__wfpStill = true; q.addPage([595, 842]); const n = S.doc.pages.length, dt = new DataTransfer(); dt.items.add(new File([await q.save()], 'A.pdf', { type: 'application/pdf' })); const i = document.getElementById('inAnhang'); i.files = dt.files; i.dispatchEvent(new Event('change')); for (let k = 0; k < 200 && S.doc.pages.length === n; k++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 600)); return { db: (await WFP.DB.get('docs', id)).pdfRest || null, marke: !!document.querySelector('#edPruefung [data-pdf-rest]') }; }, id);
  const d = await page.evaluate(async () => { const d = await window.__ablegen('ganz', 'Rest'); await window.__wfpdf.oeffneDok(d.id); window.__geteilt = null; navigator.canShare = () => true; navigator.share = async x => { window.__geteilt = x.files[0]; }; return d; });
  ok('W: Ausgangslage: keine Marke', await page.evaluate(id => !document.querySelector('#edPruefung [data-pdf-rest]') && !window.__wfpdf.S.docs.find(x => x.id === id).pdfRest, d.id));
  await stören(true); let r = await anhängen(d.id); await stören(false);
  ok('W: das Aufräumen scheitert beim Anhängen: gespeichert ist trotzdem, und es steht am Dokument', !!r.db && r.db.grund === 'rest' && r.marke && await page.evaluate(() => window.__wfpdf.S.doc.pages.length) === 4, r);
  ok('W: ein „Rückgängig“ überdeckt es nicht', await page.evaluate(async () => { const f = window.__wfpdf.S.doc.fields[0]; window.__wfpdf.dlg.toast('🗑 Feld gelöscht', { text: 'Rückgängig', tun() {} }); await new Promise(r => setTimeout(r, 200)); const m = document.querySelector('#edPruefung [data-pdf-rest]'), g = m && m.getBoundingClientRect(); return !!f && !!g && g.width > 20 && m.contains(document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2)); }));
  await page.click('#edPruefung [data-pdf-rest]'); ok('W: ein Tipp auf die Marke sagt, was sie bedeutet', await page.evaluate(() => /Gelöschte Seiten oder Einträge/.test(document.querySelector('.dlg').textContent))); await page.click('.dlg [data-x]');
  const zu = () => page.evaluate(() => document.querySelectorAll('.dlg-grund').forEach(g => g.remove()));
  await page.evaluate(id => window.__wfpdf.dlg.teilenDocs([id]), d.id);
  ok('W: vor dem Teilen steht es da, geteilt ist noch nichts', await page.evaluate(() => /ließ sich nicht aufräumen/.test((document.querySelector('.dlg') || {}).textContent || '') && !window.__geteilt)); await zu();
  // Herunterladen: erst die Frage
  const lädt = async (tun, knopf) => { let da = null; const h = x => { da = x; }; page.on('download', h); await tun(); await page.waitForSelector('.dlg [data-rest]', { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(400); const vorher = !!da, frage = await page.evaluate(() => { const l = [...document.querySelectorAll('.dlg')].pop(); return l && l.querySelector('[data-rest]') ? l.textContent : ''; }); if (frage) await page.evaluate(k => { [...document.querySelectorAll('.dlg')].pop().querySelector(k).click(); }, knopf); await page.waitForTimeout(1500); page.off('download', h); return { vorher, frage, danach: !!da }; };
  await page.evaluate(() => document.getElementById('edExport').click()); await page.waitForSelector('.dlg [data-m="fest"]');
  for (const [knopf, soll] of [['[data-rest="nein"]', false], ['[data-rest="trotzdem"]', true]]) { const l = await lädt(() => page.click('.dlg [data-m="fest"]'), knopf); ok(`W: „PDF ausgeben“: erst die Frage, dann ${soll ? 'mit „Trotzdem weitergeben“ die Datei' : 'mit „Abbrechen“ keine Datei'}`, !l.vorher && /nicht aufräumen/.test(l.frage) && l.danach === soll, l); }
  await zu();
  const ord = await page.evaluate(async id => { const o = { id: 'o-rest', name: 'Restordner' }; await WFP.dokSetzen(window.__wfpdf.S, WFP.DB, id, x => { x.folderId = o.id; }); await window.__wfpdf.dlg.ordnerAusgabe(o); return !!document.querySelector('.dlg [data-weg="zip"]'); }, d.id);
  { const l = await lädt(() => page.click('.dlg [data-weg="zip"]'), '[data-rest="nein"]'); ok('W: Ordner als ZIP: erst die Frage, „Abbrechen“ lädt nichts', ord && !l.vorher && /„Rest“/.test(l.frage) && !l.danach, l); } await zu();
  await page.evaluate(() => document.getElementById('edSpeichern').click()); await page.waitForSelector('.dlg [data-dl]'); ok('W: am Arbeitsstand steht es vor dem Sichern', await page.evaluate(() => !!document.querySelector('.dlg [data-rest-hinweis]'))); await zu();
  await page.evaluate(() => window.__wfpdf.dlg.sicherungDialog()); ok('W: in „Bibliothek sichern“ steht es mit dem Namen', await page.evaluate(() => /Rest/.test((document.querySelector('.dlg [data-rest-hinweis] li') || {}).textContent || ''))); await zu();
  /* „Als Bilder ausgeben“: das Dokument trägt Wort und Bild einer weggelassenen Seite wirklich in sich, und das Aufräumen scheitert (gestellt) */
  const w = await page.evaluate(async () => { const d = await window.__ablegen('waise', 'Als Bilder'); await WFP.pdfRestMerken(d.id, 'gegenpruefung'); await WFP.dokSetzen(window.__wfpdf.S, WFP.DB, d.id, x => { x.fields = [{ id: 'f', page: 0, type: 'text', label: 'N', x: 10, y: 80, w: 40, h: 3, value: 'BIRNENMUS', geprueft: true }]; x.folderId = 'o-rest'; }); window.__altBytes = WFPPdfRein.bytes; WFPPdfRein.bytes = async b => ({ bytes: b, geaendert: false, grund: 'gegenpruefung', verdacht: true }); await window.__wfpdf.oeffneDok(d.id); window.__geteilt = null; return d; });
  const frei = (was, b, eintrag = true) => { const r = lesen(b || ''); ok(was, !!b && !r.hat(WORT) && !r.bild(w.geheim) && !r.hat('Erfundenes') && r.seiten === 2 && r.hat('BIRNENMUS') === eintrag, { da: !!b, wort: r.hat(WORT), bild: r.bild(w.geheim), text: r.hat('Erfundenes'), seiten: r.seiten, eintrag: r.hat('BIRNENMUS') }); return b; };
  ok('W: Kontrolle: Wort und Bild der gelöschten Seite stecken im Dokument', lesen(w.original).hat(WORT) && lesen(w.original).bild(w.geheim));
  await page.evaluate(id => window.__wfpdf.dlg.teilenDocs([id]), w.id); await page.waitForSelector('.dlg [data-rest="bilder"]');
  ok('W: beim Teilen: „Als Bilder ausgeben“ zuerst, dann „Trotzdem weitergeben“, mit ⓘ', await page.evaluate(() => { const l = document.querySelector('.dlg'), k = [...l.querySelectorAll('.zeile button')].map(b => b.textContent.trim()), i = l.querySelector('[data-bilder-info]'); return k[0] === 'Als Bilder ausgeben' && k[1] === 'Trotzdem weitergeben' && i && !i.open && /nicht mehr markieren/.test(i.textContent); }));
  await page.click('.dlg [data-rest="bilder"]'); const wb = await page.evaluate(async () => { for (let i = 0; i < 400 && !window.__geteilt; i++) { const j = document.querySelector('.dlg [data-teilen-jetzt]'); if (j) j.click(); await new Promise(r => setTimeout(r, 50)); } return window.__geteilt && window.__b64(new Uint8Array(await window.__geteilt.arrayBuffer())); });
  frei('W: Teilen als Bilder: weder Wort noch Bild der gelöschten Seite, der Eintrag ist da', wb); await zu();
  if (wb) { const klein = await page.evaluate(async b => { const L = PDFLib, z = await L.PDFDocument.load(Uint8Array.from(atob(b), c => c.charCodeAt(0))), xo = z.getPage(0).node.Resources().lookup(L.PDFName.of('XObject')), im = xo.lookup(xo.keys()[0]); return [im.dict.get(L.PDFName.of('Width')).asNumber(), z.getPage(0).getWidth()]; }, wb); ok('W: … mit mindestens 200 Bildpunkten je Zoll', klein[0] / klein[1] * 72 >= 199, klein); }
  const datei = async (tun) => { const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), (async () => { await tun(); await page.waitForSelector('.dlg [data-rest="bilder"]'); await page.evaluate(() => [...document.querySelectorAll('.dlg [data-rest="bilder"]')].pop().click()); })()]); return fs.readFileSync(await dl.path()); };
  await page.evaluate(() => document.getElementById('edExport').click()); await page.waitForSelector('.dlg [data-m="fest"]'); frei('W: „PDF ausgeben“ als Bilder: nichts Gelöschtes darin', (await datei(() => page.click('.dlg [data-m="fest"]'))).toString('base64')); await zu();
  await page.evaluate(async () => { await window.__wfpdf.dlg.ordnerAusgabe({ id: 'o-rest', name: 'Restordner' }); }); { const z = await datei(() => page.click('.dlg [data-weg="zip"]')), r = lesen(z.toString('base64')); ok('W: Ordner als ZIP, als Bilder: nichts Gelöschtes darin', !r.hat(WORT) && !r.bild(w.geheim), { wort: r.hat(WORT), bild: r.bild(w.geheim) }); } await zu();
  const hü = await page.evaluate(async id => { const x = window.__wfpdf.S.docs.find(x => x.id === id), aus = {}; for (const m of ['fest', 'original']) { const r = await WFP.ausgabeAlsBilder(x, await WFP.DB.getFile(id), m); aus[m] = [window.__b64(r.bytes), r.hinweise]; } const f = WFP.pdfRestFrage([WFP.PdfRein.WARNUNG]); await new Promise(r => setTimeout(r, 50)); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); aus.esc = await Promise.race([f, new Promise(r => setTimeout(() => r('hängt'), 1500))]); aus.ohne = await WFP.pdfRestFrage([]); return aus; }, w.id);
  frei('W: WFP.ausgabeAlsBilder (fest)', hü.fest[0]); frei('W: WFP.ausgabeAlsBilder (original)', hü.original[0], false); ok('W: … ohne Warnung; WFP.pdfRestFrage: Esc = abgebrochen, ohne Warnung keine Frage', !hü.fest[1].length && !hü.original[1].length && hü.esc === false && hü.ohne === true, [hü.fest[1], hü.esc, hü.ohne]);
  ok('W: das Original in der App ist unverändert', await page.evaluate(async id => window.__b64(await WFP.DB.getFile(id)), w.id) === w.original);
  await page.evaluate(() => { WFPPdfRein.bytes = window.__altBytes; });
  // Neu laden: die Marke steht weiter da, auch an der Karte
  await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.PDFLib && window.__wfpdf.S.docs.length); await page.evaluate(bauen);
  ok('W: nach dem Neuladen steht die Marke an der Karte', await page.waitForSelector(`.dok[data-id="${d.id}"] [data-pdf-rest]`, { timeout: 10000 }).then(() => true, () => false));
  await page.evaluate(id => window.__wfpdf.oeffneDok(id), d.id); r = await anhängen(d.id);
  ok('W: eine sauber geschriebene Fassung nimmt den Vermerk weg', r.db === null && !r.marke, r);
  // lesbare Kopie aus dem Stapel
  await stören(true); const k = await page.evaluate(async id => { window.showDirectoryPicker = undefined; const by = await WFP.DB.getFile(id), alt = WFP.Zip.zip; let n = 0; WFP.Zip.zip = f => { n = f.length; return new Uint8Array(1); }; const e = await window.__kopien([{ bytes: by, name: 'Brief.pdf', zeilen: [null], angaben: { titel: 'Brief', stichwoerter: [], scan: new Date() } }]); WFP.Zip.zip = alt; return { n, namen: e.namen, fehler: e.fehler }; }, d.id); await stören(false);
  ok('W: eine lesbare Kopie, die sich nicht aufräumen lässt, wird nicht geschrieben und genannt', !k.n && !k.namen.length && /nicht aufräumen/.test(k.fehler.join()), k);
  // Ein Teil von vor 1.2.9: nackt geschnitten, das Bild der weggelassenen Seite steckt in den gemeinsamen Ressourcen
  const t = await bau.evaluate(async () => { const d = await window.__bauen('ressourcen'), q = await PDFLib.PDFDocument.load(Uint8Array.from(atob(d.original), c => c.charCodeAt(0))), z = await PDFLib.PDFDocument.create(); z.addPage((await z.copyPages(q, [0]))[0]); return Object.assign(d, { teil: window.__b64(await z.save()) }); });
  ok('W: Kontrolle: im alten Teil steckt das Bild der weggelassenen Seite', lesen(t.teil).bild(t.geheim));
  for (const [wo, felder] of [['ohne Einträge', []], ['mit Einträgen', [{ id: 'f', page: 0, type: 'text', label: 'N', x: 10, y: 80, w: 40, h: 3, value: 'BIRNENMUS', geprueft: true }]]]) {
    const e = await page.evaluate(async ({ b, felder }) => { const [n] = await window.__wfpdf.importDateien([new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'Alter Teil.pdf', { type: 'application/pdf' })], null, { still: true }); await WFP.dokSetzen(window.__wfpdf.S, WFP.DB, n.id, x => { x.teilVon = 'x'; x.fields = felder; }); window.__geteilt = null; navigator.canShare = () => true; navigator.share = async x => { window.__geteilt = x.files[0]; }; await window.__wfpdf.dlg.teilenDocs([n.id]); const f = window.__geteilt, w = /nicht aufräumen/.test((document.querySelector('.dlg') || {}).textContent || ''); document.querySelectorAll('.dlg-grund').forEach(g => g.remove()); return { b: f && window.__b64(new Uint8Array(await f.arrayBuffer())), w }; }, { b: t.teil, felder });
    ok(`W: ein alter Teil (${wo}): das Bild ist weg, oder es wird vor dem Teilen gewarnt`, e.w ? !e.b : !!e.b && !lesen(e.b).bild(t.geheim), { warnung: e.w, bild: e.b && lesen(e.b).bild(t.geheim) });
  }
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
  await page.evaluate(id => window.__wfpdf.dlg.teilenDocs([id]), u.id);
  ok('U: danach ist die Wahl gemerkt: es wird gleich geteilt, der Hinweis steht klein da', lesen(await geteilt()).hat(WORT) && await page.evaluate(() => !document.querySelector('.dlg') && /Enthält verdeckt auch den Originaltext/.test(document.getElementById('toast').textContent)));
  await page.evaluate(() => document.querySelector('#toast button').click()); await page.click('.dlg [data-ohne-original-teilen]'); const b1 = await geteilt(), o1 = lesen(b1);
  ok('U: „Ohne Originaltext teilen“: der Originaltext steht nicht mehr in der Datei, der Eintrag schon', !o1.hat(WORT) && !o1.hat('Erfundenes') && o1.seiten === 3 && o1.hat('BIRNENMUS'), { wort: o1.hat(WORT), seiten: o1.seiten, eintrag: o1.hat('BIRNENMUS') });
  const sicht = await page.evaluate(async b => { const pdf = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b), c => c.charCodeAt(0)) }).promise, aus = []; for (const [n, x, y, w, h] of [[1, 60, 754, 160, 20], [1, 60, 842 * .17 - 2, 200, 20], [2, 60, 398, 90, 16]]) { const p = await pdf.getPage(n), vp = p.getViewport({ scale: 1 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; const k = c.getContext('2d'); await p.render({ canvasContext: k, viewport: vp }).promise; const d = k.getImageData(x, vp.height - y - h, w, h).data; let t = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) t++; aus.push(t); } return aus; }, b1);
  ok('U: … und zu sehen ist alles: Überschrift, Eintrag an seiner Stelle, übersetzter Text', sicht.every(n => n > 20), sicht);
  // auf der gedrehten Seite 3 sitzt der Eintrag in seinem Feld (20–50 % · 30–35 %), sonst nirgends
  const dreh = await page.evaluate(async b => { const p = await (await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b), c => c.charCodeAt(0)) }).promise).getPage(3), vp = p.getViewport({ scale: 1 }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const k = c.getContext('2d'); await p.render({ canvasContext: k, viewport: vp }).promise; const t = (x, y, w, h) => { const d = k.getImageData(x * c.width, y * c.height, w * c.width, h * c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n++; return n; }; return { quer: c.width > c.height, feld: t(.2, .295, .3, .06), alles: t(0, .15, .9, .85) }; }, b1);
  ok('U: … auch auf einer gedrehten Seite sitzt der Eintrag in seinem Feld', dreh.quer && dreh.feld > 40 && dreh.alles === dreh.feld, dreh);
  await page.evaluate(() => document.getElementById('edExport').click()); await page.waitForSelector('.dlg [data-verdeckt] [data-ohne-original]');
  ok('U: im Ausgabe-Dialog steht der Haken so, wie zuletzt gewählt', await page.isChecked('.dlg [data-ohne-original]'));
  for (const [haken, soll] of [[false, true], [true, false]]) {
    await page.setChecked('.dlg [data-ohne-original]', haken); const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.dlg [data-m="fest"]')]); const r = lesen(fs.readFileSync(await dl.path()).toString('base64'));
    ok(`U: „PDF ausgeben“ ${haken ? 'mit Haken: ohne Originaltext' : 'ohne Haken: wie bisher'}`, r.hat(WORT) === soll && r.hat('BIRNENMUS') && r.seiten === 3, { wort: r.hat(WORT), seiten: r.seiten }); await page.waitForFunction(() => !document.querySelector('.dlg [data-m="fest"]').disabled); }
  await page.evaluate(() => document.querySelector('.dlg [data-x]').click());
  const ganz = await page.evaluate(async () => { const d = await window.__ablegen('ohne', 'Gewoehnlich'); await window.__wfpdf.oeffneDok(d.id); document.getElementById('edExport').click(); await new Promise(r => setTimeout(r, 200)); const da = !!document.querySelector('.dlg [data-verdeckt]'); document.querySelector('.dlg [data-x]').click(); window.__geteilt = null; await window.__wfpdf.dlg.teilenDocs([d.id]); return [da, !!window.__geteilt]; });
  ok('U: ein gewöhnliches Dokument: kein Hinweis, Teilen geht sofort', !ganz[0] && ganz[1], ganz);
  // Aufräumen scheitert: ausgegeben wird trotzdem, aber nie ohne Warnung
  const w = await page.evaluate(async () => { const d = await window.__ablegen('altwert', 'Scheitert'), R = window.WFPPdfRein, aus = []; window.__geteilt = null; const P = PDFLib.PDFDocument.prototype, sp = P.save, fl = P.flush; let wirft = false; P.save = function () { wirft = true; return sp.apply(this, arguments); }; P.flush = async function () { if (wirft) { wirft = false; throw new Error('Probe'); } return fl.apply(this, arguments); }; await window.__wfpdf.dlg.teilenDocs([d.id]); aus.push(!window.__geteilt && /ließ sich nicht aufräumen/.test((document.querySelector('.dlg') || {}).textContent || '')); document.querySelector('.dlg [data-x]')?.click(); P.save = sp; P.flush = fl;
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
