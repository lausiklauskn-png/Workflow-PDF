// ÜBERNOMMEN aus Workflow-PDF-Pro (tools/native/test-pdf-rein-faelle.mjs) mit tools/pdf-rein-uebernehmen.mjs — nie hier ändern. WURZEL=<Ordner> misst eine andere Kopie.
// Fälle aus der unabhängigen Abnahme von pro-pdf-rein.js (HS-WPP, 22.12.2026): SCHADEN – was bleiben muss – und LECKS – was weg muss. Ohne Browser.
// REIN=<Datei> prüft eine andere Fassung (Gegenprobe). Nur Erfundenes.
import test from './hilfe/knapp-test.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const root = process.env.WURZEL || join(fileURLToPath(import.meta.url), '../..');
const vendor = join(root, 'vendor'), laden = datei => { const m = { exports: {} }; new Function('module', 'exports', readFileSync(datei, 'utf8'))(m, m.exports); return m.exports; };
const L = laden(join(vendor, readdirSync(vendor).find(n => /^pdf-lib.*\.js$/.test(n)))), R = laden(process.env.REIN || join(root, 'assets/pro-pdf-rein.js')); R.speichernUmhuellen(L);
const N = L.PDFName.of, S = L.PDFString.of, kern = (d, o) => L.PDFDocument.prototype.save.__kern.call(d, o), wieder = async d => L.PDFDocument.load(await kern(d), { updateMetadata: false }), G = 'GEHEIMWORT4711';
const text = b => { const roh = Buffer.from(b), t = roh.toString('latin1'), l = [t]; for (const m of t.matchAll(/stream\r?\n/g)) { if (t.slice(m.index - 3, m.index) === 'end') continue; const a = m.index + m[0].length; try { l.push(inflateSync(roh.subarray(a, t.indexOf('endstream', a)), { finishFlush: 2 }).toString('latin1')); } catch { /* nicht gepackt */ } } return l.join('\n'); };
const hat = (b, w) => { const t = text(b), g = t.toUpperCase(); return t.includes(w) || g.includes(Buffer.from(w).toString('hex').toUpperCase()) || g.includes([...w].map(c => '00' + c.charCodeAt(0).toString(16)).join('').toUpperCase()); };
/* n Seiten; Seite 2 trägt G */
const bau = async (n = 3) => { const d = await L.PDFDocument.create(), h = await d.embedFont('Helvetica'); for (let i = 1; i <= n; i++) { const p = d.addPage([595, 842]); p.drawText('OFFEN' + i + 'X', { x: 60, y: 700, size: 12, font: h }); if (i === 2) p.drawText(G, { x: 60, y: 600, size: 12, font: h }); } await d.flush(); return d; };
const fremd = b => { const c = new Uint8Array(b); c.set([226, 227, 207, 211], 10); return c; }; // Kopfzeile eines anderen Programms
const reg = (d, o) => d.context.register(d.context.obj(o)), annot = (d, i, ...r) => { const p = d.getPage(i); p.node.set(N('Annots'), d.context.obj([...(p.node.Annots()?.asArray() || []), ...r])); };
const feld = (d, name, wert, seite, extra = {}) => reg(d, { Type: 'Annot', Subtype: 'Widget', FT: 'Tx', T: S(name), V: S(wert), Rect: [60, 60, 200, 80], ...extra });
const ohne2 = async d => { const e = await wieder(d); e.removePage(1); return e.save({ useObjectStreams: false }); }, lies = b => L.PDFDocument.load(b, { updateMetadata: false });

test('SCHADEN: ohne Löschung bleibt alles', async t => {
  await t.test('Objekt mit Syntaxfehler: die Schrift, auf die nur es zeigt, bleibt', async () => {
    const d = await bau(1), schrift = d.context.register(d.context.stream('SCHRIFTDATEI')), kaputt = L.PDFInvalidObject.of(new TextEncoder().encode(`<< /Type /FontDescriptor /Descent --210 /FontFile2 ${schrift.objectNumber} 0 R >>`)); d.getPage(0).node.Resources().set(N('Kaputt'), d.context.register(kaputt)); assert.ok(hat(await d.save(), 'SCHRIFTDATEI'));
  });
  await t.test('Vorlese-Struktur, Lesezeichen und Link mit null-Ziel, Feld ohne Kästchen, unsichtbare Unterschrift, Seitenbeschriftung', async () => {
    const d = await bau(), X = d.context, wurzel = X.nextRef(), e = reg(d, { Title: S('LEERZIEL'), Parent: wurzel, Dest: [L.PDFNull, 'Fit'] }); X.assign(wurzel, X.obj({ Type: 'Outlines', First: e, Last: e, Count: 1 })); d.catalog.set(N('Outlines'), wurzel);
    d.catalog.set(N('StructTreeRoot'), reg(d, { Type: 'StructTreeRoot', K: [reg(d, { S: 'P', Pg: d.getPage(0).ref, ActualText: S('VORLESEN') })] })); d.catalog.set(N('PageLabels'), X.obj({ Nums: [0, { P: S('Teil-') }] })); annot(d, 0, reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], Dest: [L.PDFNull, 'Fit'] }));
    const kinderlos = reg(d, { FT: 'Tx', T: S('OHNEKAESTCHEN'), V: S('WERTOHNE') }), sig = feld(d, 'UNTERSCHRIFT', 'WERTSIG', 0, { FT: 'Sig', P: d.getPage(0).ref, Rect: [0, 0, 0, 0] }); const kidOhneParent = feld(d, 'KIND', 'WERTKIND', 0, { P: d.getPage(0).ref }); annot(d, 0, kidOhneParent); const eltern = reg(d, { T: S('ELTERN'), Kids: [kidOhneParent] }); d.catalog.set(N('AcroForm'), X.obj({ Fields: [kinderlos, sig, eltern], CO: [kinderlos], XFA: S('XFADATEN') }));
    const b = await (await wieder(d)).save(); for (const w of ['LEERZIEL', 'VORLESEN', 'Teil-', 'WERTOHNE', 'WERTSIG', 'WERTKIND', 'XFADATEN']) assert.ok(hat(b, w), w); assert.equal((await lies(b)).getPage(0).node.Annots().size(), 2); assert.equal((await R.bytes(b, L)).geaendert, false);
  });
  await t.test('Trailer-ID als eigener Eintrag bleibt; /Annots falschen Typs, Ziel auf sich selbst, 20 000 Lesezeichen tief: kein Abbruch', async () => {
    const d = await bau(), X = d.context; X.trailerInfo.ID = X.register(X.obj([L.PDFHexString.of('AB12'), L.PDFHexString.of('CD34')])); d.getPage(0).node.set(N('Annots'), S('falsch')); const z = X.nextRef(); X.assign(z, X.obj({ D: z })); annot(d, 1, reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], Dest: z }));
    const wurzel = X.nextRef(); let vater = wurzel, erst; for (let i = 0; i < 20000; i++) { const e = X.nextRef(); if (!i) erst = e; else X.lookup(vater).set(N('First'), e); X.assign(e, X.obj({ Title: S('T' + i), Parent: vater, Dest: [d.getPage(i === 19999 ? 1 : 0).ref, 'Fit'] })); vater = e; } X.assign(wurzel, X.obj({ Type: 'Outlines', First: erst, Last: erst })); d.catalog.set(N('Outlines'), wurzel);
    const fehler = []; R.beiFehler = e => fehler.push(e); const e = d; e.removePage(1); const b = await e.save({ useObjectStreams: false }); R.beiFehler = null; assert.deepEqual(fehler, []); assert.ok(hat(b, 'CD34')); assert.ok(hat(b, 'T19998')); assert.equal(hat(b, 'T19999'), false); assert.equal(hat(b, G), false);
  });
});
test('LECKS: nach dem Löschen von Seite 2 ist nichts mehr davon da', async t => {
  await t.test('Notizfenster (Popup) hält die entfernte Notiz nicht fest, auch mit formatiertem Text', async () => {
    const d = await bau(1), a = d.context.nextRef(), p = reg(d, { Type: 'Annot', Subtype: 'Popup', Rect: [0, 0, 9, 9], Parent: a }); d.context.assign(a, d.context.obj({ Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], Contents: S(G), RC: S(G), Popup: p })); annot(d, 0, a, p); const e = await wieder(d); e.getPage(0).node.Annots().remove(0); const b = await e.save(); assert.equal(hat(b, G), false); assert.equal((await lies(b)).getPage(0).node.Annots().size(), 0);
    const f = await wieder(d); assert.ok(hat(await f.save(), G), 'mit Notiz bleibt beides');
    const g = await bau(1), weg = reg(g, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], Contents: S(G) }); annot(g, 0, reg(g, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], Contents: S('ANTWORT'), IRT: weg })); const h = await g.save(); assert.equal(hat(h, G), false); assert.ok(hat(h, 'ANTWORT'), 'die Antwort selbst bleibt als eigene Notiz');
  });
  await t.test('Feldwerte: Kästchen ohne /P, /CO, XFA, SubmitForm-Liste, Hide – das Feld der behaltenen Seite bleibt', async () => {
    const d = await bau(), X = d.context, geheim = feld(d, 'GEHEIMFELD', G), offen = feld(d, 'offen', 'WERTOFFEN'), halb = X.nextRef(), k1 = reg(d, { Type: 'Annot', Subtype: 'Widget', Rect: [1, 1, 9, 9], Parent: halb }), k2 = reg(d, { Type: 'Annot', Subtype: 'Widget', Rect: [1, 1, 9, 9], Parent: halb }); X.assign(halb, X.obj({ FT: 'Tx', T: S('beide'), V: S('WERTBEIDE'), Kids: [k1, k2] }));
    annot(d, 1, geheim, k2); annot(d, 0, offen, k1, reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], A: { S: 'SubmitForm', Fields: [geheim, S('GEHEIMFELD'), offen], Next: { S: 'Hide', T: geheim } } })); d.catalog.set(N('AcroForm'), X.obj({ Fields: [geheim, offen, halb], CO: [geheim, offen], XFA: S(G) }));
    const b = await ohne2(d); assert.equal(hat(b, G), false, 'Wert'); assert.equal(hat(b, 'GEHEIMFELD'), false, 'Feldname'); assert.ok(hat(b, 'WERTOFFEN') && hat(b, 'WERTBEIDE')); const f = (await lies(b)).catalog.lookup(N('AcroForm')); assert.equal(f.lookup(N('Fields')).size(), 2); assert.equal(f.lookup(N('CO')).size(), 1);
  });
  await t.test('setText + save: der alte Wert steckt nicht im alten Erscheinungsbild', async () => {
    const d = await bau(1), f = d.getForm().createTextField('x'); f.setText(G); f.addToPage(d.getPage(0), { x: 60, y: 60, width: 200, height: 20 }); const e = await L.PDFDocument.load(await d.save()); e.getForm().getTextField('x').setText('NEUERWERT'); const b = await e.save(); assert.equal(hat(b, G), false); assert.ok(hat(b, 'NEUERWERT'));
  });
  await t.test('Vorlese-Struktur über Lesezeichen /SE und Aktion /SD, Beschriftung, Ordner ohne Ziel, Namen und /Limits', async () => {
    const d = await bau(), X = d.context, st = X.nextRef(), el = reg(d, { S: 'P', P: st, Pg: d.getPage(1).ref, ActualText: S(G) }), el1 = reg(d, { S: 'P', P: st, Pg: d.getPage(0).ref, K: [el], ActualText: S('VORLESEN') }); X.assign(st, X.obj({ Type: 'StructTreeRoot', K: [el1, el] })); d.catalog.set(N('StructTreeRoot'), st); d.catalog.set(N('PageLabels'), X.obj({ Nums: [0, { S: 'D' }, 1, { P: S('GEHEIMTEIL') }] }));
    const w = X.nextRef(), ordner = X.nextRef(), kind = reg(d, { Title: S('GEHEIMKIND'), Parent: ordner, Dest: [d.getPage(1).ref, 'Fit'] }), bleibt = reg(d, { Title: S('BLEIBT'), Parent: w, Dest: [d.getPage(2).ref, 'Fit'], SE: el1, Prev: ordner }); X.assign(ordner, X.obj({ Title: S('GEHEIMORDNER'), Parent: w, First: kind, Last: kind, Count: 1, Next: bleibt })); X.assign(w, X.obj({ Type: 'Outlines', First: ordner, Last: bleibt, Count: 3 })); d.catalog.set(N('Outlines'), w);
    annot(d, 0, reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], A: { S: 'GoTo', D: [d.getPage(2).ref, 'Fit'], SD: [el1, 'Fit'] } })); d.catalog.set(N('Names'), X.obj({ Dests: { Kids: [reg(d, { Limits: [S('a'), S('zGEHEIMNAME')], Names: [S('a'), X.obj([d.getPage(0).ref, 'Fit']), S('zGEHEIMNAME'), X.obj([d.getPage(1).ref, 'Fit'])] })] } }));
    const b = await ohne2(d); for (const x of [G, 'VORLESEN', 'GEHEIMTEIL', 'GEHEIMKIND', 'GEHEIMORDNER', 'GEHEIMNAME']) assert.equal(hat(b, x), false, x); assert.ok(hat(b, 'BLEIBT')); const e = await lies(b); assert.equal(e.getPage(0).node.Annots().size(), 1, 'Link auf Seite 3 bleibt'); assert.equal(e.catalog.lookup(N('Outlines')).lookup(N('First')).lookup(N('Title')).decodeText(), 'BLEIBT');
  });
  await t.test('Kopieren in ein neues Dokument: Name eines Ziels und Struktur kommen nicht mit', async () => {
    const d = await bau(), X = d.context; annot(d, 0, reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], Dest: S('GEHEIMNAME') }), reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], A: { S: 'GoTo', D: [d.getPage(0).ref, 'Fit'], SD: [reg(d, { S: 'P', ActualText: S(G) }), 'Fit'] } }), reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], A: { S: 'URI', URI: S('https://beispiel.invalid') } })); d.catalog.set(N('Dests'), X.obj({ GEHEIMNAME: [d.getPage(1).ref, 'Fit'] }));
    const z = await L.PDFDocument.create(); (await z.copyPages(await wieder(d), [0, 2])).forEach(p => z.addPage(p)); const b = await z.save(); assert.equal(hat(b, 'GEHEIMNAME'), false); assert.equal(hat(b, G), false); assert.ok(hat(b, 'beispiel.invalid'));
  });
  await t.test('Alte Dateien: ersetztes Erscheinungsbild, Notiz nur mit /RC, zusammengeführt und gepackt; fremde Datei mit denselben Resten bleibt', async () => {
    const rest = async (f, eigen) => { const d = await bau(1); if (!eigen) { d.setProducer('Fremdes Programm'); d.setCreator('Fremd'); } f(d); let b = await kern(d); if (!eigen) b = fremd(b); return [b, await R.bytes(b, L)]; };
    for (const f of [d => d.context.register(d.context.flateStream(`BT (${G}) Tj ET`)), d => reg(d, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], RC: S(G) }), d => { d.setCreator('Workflow PDF Pro · zusammengeführt'); reg(d, { T: S('feld'), V: S(G) }); }]) { const [b, r] = await rest(f, true); assert.ok(hat(b, G)); assert.equal(r.geaendert, true); assert.equal(hat(r.bytes, G), false); const [c, q] = await rest(f.toString().includes('setCreator') ? d => reg(d, { T: S('feld'), V: S(G) }) : f, false); assert.equal(q.bytes, c); }
  });
  await t.test('Etwas Unlesbares hält die gelöschte Seite fest: gespeichert, aber gemeldet; beim Lesen grund gegenpruefung', async () => {
    const d = await bau(), k = L.PDFInvalidObject.of(new TextEncoder().encode(`<< /X --1 /Y ${d.getPage(1).ref.objectNumber} 0 R >>`)); d.catalog.set(N('Kaputt'), d.context.register(k)); d.removePage(1); const f = []; R.beiFehler = e => f.push(e); const b = await d.save(); R.beiFehler = null; assert.equal(f.length, 1); assert.equal((await lies(b)).getPageCount(), 2); const r = await R.bytes(b, L); assert.deepEqual([r.grund, r.geaendert, r.verdacht], ['gegenpruefung', false, true]);
  });

  await t.test('Lesezeichen mit Internet-Adresse, dessen Folgeaktion auf die gelöschte Seite führt; gelöschte Seite ohne /Type', async () => {
    const d = await bau(), w = d.context.nextRef(), e = reg(d, { Title: S('GEHEIMTITEL'), Parent: w, A: { S: 'URI', URI: S('https://beispiel.invalid'), Next: [{ S: 'GoTo', D: [d.getPage(1).ref, 'Fit'] }] } }); d.context.assign(w, d.context.obj({ Type: 'Outlines', First: e, Last: e, Count: 1 })); d.catalog.set(N('Outlines'), w); d.getPage(1).node.delete(N('Type')); d.removePage(1); const b = await d.save({ useObjectStreams: false }); assert.equal(hat(b, 'GEHEIMTITEL'), false); assert.equal(hat(b, G), false);
  });
  await t.test('Unsere Datei, von einem anderen Programm neu gepackt (fremder Kopf, Producer bleibt): erkannt', async () => {
    const d = await bau(1); d.setProducer('pdf-lib (erfunden)'); reg(d, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], Contents: S(G) }); const b = fremd(await kern(d)), r = await R.bytes(b, L); assert.equal(r.geaendert, true); assert.equal(hat(r.bytes, G), false);
  });
  await t.test('Fremde Datei, von uns gespeichert (Producer bleibt fremd), Notiz entfernt: erkannt; unsere Datei mit fremdem Anhang auch', async () => {
    const d = await bau(1); d.setProducer('Fremdes Programm'); d.setCreator('Fremd'); reg(d, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], Contents: S(G) }); const b = await kern(d, { useObjectStreams: false }), r = await R.bytes(b, L); assert.equal(r.geaendert, true); assert.equal(hat(r.bytes, G), false);
    const anhang = `\n90 0 obj\n<< /V (NACHTRAG) >>\nendobj\nxref\n90 1\n${String(b.length + 1).padStart(10, '0')} 00000 n \ntrailer\n<< /Size 91 /Root 2 0 R /Prev ${text(b).lastIndexOf('xref\n0')} >>\nstartxref\n`, roh = Buffer.concat([Buffer.from(b), Buffer.from(anhang + (b.length + anhang.indexOf('xref')) + '\n%%EOF')]), q = await R.bytes(new Uint8Array(roh), L); assert.equal(q.geaendert, true, q.grund); assert.equal(hat(q.bytes, G), false);
  });
});
test('IM ZWEIFEL nichts wegnehmen und sagen', async t => {
  await t.test('Gemeinsame Ressourcen, nicht eindeutig (der Name steht noch irgendwo): nichts Sichtbares fehlt, gemeldet als gemeinsam; der Rest ist bereinigt', async () => {
    const d = await bau(), X = d.context, bild = X.register(X.stream('BILDSEITE2', { Type: 'XObject', Subtype: 'Image', Width: 1, Height: 1 })), offen = X.register(X.stream('BILDSEITE1', { Type: 'XObject', Subtype: 'Image', Width: 1, Height: 1 })), res = reg(d, { XObject: { Im1: offen, 'Größe': bild } }); [0, 1].forEach(i => { d.getPage(i).node.set(N('Resources'), res); d.getPage(i).node.set(N('Contents'), X.register(X.flateStream(i ? '/Gr#C3#B6#C3#9Fe Do' : '/#49m1 Do (Gr\u00c3\u00b6\u00c3\u009fe)'))); });
    const f = []; R.beiFehler = e => f.push(e.grund); d.removePage(1); const b = await d.save({ useObjectStreams: false }); R.beiFehler = null; assert.deepEqual(f, ['gemeinsam']); assert.ok(hat(b, 'BILDSEITE1') && hat(b, 'BILDSEITE2'), 'kein Bild entfernt'); assert.equal(R.istSauber(b), false);
    const alt = await wieder(await bau()), q = alt.context, res2 = reg(alt, { XObject: { A: q.register(q.stream('BILDSEITE1', { Subtype: 'Image' })), B: q.register(q.stream('BILDSEITE2', { Subtype: 'Image' })) } }); [0, 1].forEach(i => { alt.getPage(i).node.set(N('Resources'), res2); alt.getPage(i).node.set(N('Contents'), q.register(q.stream(i ? '/B Do' : '/A Do (B)'))); }); alt.removePage(1); const r = await R.bytes(await kern(alt), L); assert.deepEqual([r.grund, r.geaendert, r.verdacht], ['gemeinsam', true, true]); assert.equal(hat(r.bytes, '/B Do'), false);
  });
  await t.test('Formular im Formular, Muster und Type3-Schrift nennen Bilder der Seite: kein Fehlalarm', async () => {
    const d = await bau(), X = d.context, im = n => X.register(X.stream(n, { Subtype: 'Image' })), innen = X.register(X.flateStream('/C Do', { Subtype: 'Form' })), aussen = X.register(X.flateStream('/Innen Do', { Subtype: 'Form', Resources: { XObject: { Innen: innen } } })), t3 = reg(d, { Type: 'Font', Subtype: 'Type3', CharProcs: { a: X.register(X.flateStream('/T Do')) } });
    d.getPage(0).node.set(N('Resources'), X.obj({ Font: { F3: t3 }, XObject: { A: aussen, C: im('c'), T: im('t') } })); d.getPage(0).node.set(N('Contents'), X.register(X.flateStream('/A Do /F3 9 Tf (a) Tj'))); const f = []; R.beiFehler = e => f.push(e.grund); d.removePage(1); await d.save(); R.beiFehler = null; assert.deepEqual(f, []);
  });
  await t.test('Fremdes /P auf eine lose Seite: Beschriftung, Vorlese-Struktur und XFA bleiben', async () => {
    const d = await bau(1), X = d.context, lose = reg(d, { Type: 'Page', MediaBox: [0, 0, 9, 9] }); annot(d, 0, reg(d, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], P: lose, Contents: S('BLEIBT') })); d.catalog.set(N('PageLabels'), X.obj({ Nums: [0, { P: S('Teil-') }] })); d.catalog.set(N('StructTreeRoot'), reg(d, { Type: 'StructTreeRoot', K: [] })); d.catalog.set(N('AcroForm'), X.obj({ Fields: [], XFA: S('XFADATEN') })); const b = await (await wieder(d)).save({ useObjectStreams: false }); for (const x of ['Teil-', 'StructTreeRoot', 'XFADATEN', 'BLEIBT']) assert.ok(hat(b, x), x);
  });
  await t.test('Gegenprüfung sieht ein fehlendes Bild, eine fehlende Schrift und ein fehlendes Muster', async () => {
    for (const fach of ['XObject', 'Font', 'Pattern', 'ExtGState']) { const d = await bau(1); const x = d.context.register(d.context.stream('ding', { Type: 'Ding' })); d.getPage(0).node.set(N('Resources'), d.context.obj({ [fach]: { X1: x } })); d.context.register(d.context.stream('BT (Rest) Tj ET')); const b = await kern(d), P = L.PDFDocument.prototype, s = P.save, lade = L.PDFDocument.load;
      P.save = async function (...a) { this.getPage(0).node.Resources().lookup(N(fach)).delete(N('X1')); return s.apply(this, a); }; let r; try { r = await R.bytes(b, L); } finally { P.save = s; L.PDFDocument.load = lade; } assert.deepEqual([fach, r.grund, r.geaendert], [fach, 'gegenpruefung', false]); }
  });
});
/* Eine echte eingebettete Schrift, deren Beschreibung einen kleinen Syntaxfehler hat („/Descent --93“): pdf-lib versteht sie nicht, andere Programme schon */
const kitDatei = readdirSync(vendor).find(n => /^fontkit.*\.js$/.test(n)), ttf = join(vendor, readdirSync(vendor, { recursive: true }).find(n => /NotoSans-Regular\.ttf$/.test(n)));
const mitSchriftfehler = async (seiten = 2) => {
  const d = await L.PDFDocument.create(); d.registerFontkit(laden(join(vendor, kitDatei))); const f = await d.embedFont(readFileSync(ttf), { subset: false }); for (let i = 1; i <= seiten; i++) d.addPage([400, 200]).drawText(i === 2 ? G : 'Größe Straße Привет ' + i, { x: 30, y: 100, size: 24, font: f });
  const t = Buffer.from(await kern(d, { useObjectStreams: false })).toString('latin1'), neu = t.replace(/\/Descent -(\d+)/, (_, z) => '/Descent --' + z.slice(1)); assert.notEqual(neu, t); return new Uint8Array(Buffer.from(neu, 'latin1'));
};
const poppler = (() => { try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); return true; } catch { return false; } })();
const gesehen = b => { const ort = mkdtempSync(join(tmpdir(), 'rein-')), p = join(ort, 'a.pdf'); try { writeFileSync(p, b); return { text: execFileSync('pdftotext', ['-f', '1', '-l', '1', p, '-'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString(), bild: execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-r', '100', p], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }) }; } finally { rmSync(ort, { recursive: true }); } };
test('SYNTAXFEHLER in der Schriftbeschreibung: die Schrift bleibt, das Bild ist gleich – auch in einem anderen Programm', { skip: !poppler && !process.env.CI ? 'pdftotext/pdftoppm fehlt' : false }, async t => {
  const vor = await mitSchriftfehler(), v = gesehen(vor); assert.match(v.text, /Größe Straße Привет 1/); assert.ok(new Set(v.bild).size > 3, 'Seite ist nicht leer');
  const gleich = (b, wo) => { const n = gesehen(b); assert.equal(n.text, v.text, wo); assert.ok(n.bild.equals(v.bild), wo + ': Bild gleich'); assert.equal(hat(b, G), false); };
  if (process.env.ABLAGE) writeFileSync(join(process.env.ABLAGE, 'vor.pdf'), vor);
  await t.test('save()', async () => { const d = await lies(vor); assert.ok(d.context.enumerateIndirectObjects().some(x => x[1] instanceof L.PDFInvalidObject), 'pdf-lib kann es nicht lesen'); d.removePage(1); const b = await d.save({ useObjectStreams: false }); gleich(b, 'save'); if (process.env.ABLAGE) writeFileSync(join(process.env.ABLAGE, 'save.pdf'), b); });
  await t.test('bytes()', async () => { const d = await lies(vor); d.removePage(1); const r = await R.bytes(await kern(d, { useObjectStreams: false }), L); assert.deepEqual([r.grund, r.geaendert], ['', true]); gleich(r.bytes, 'bytes'); if (process.env.ABLAGE) writeFileSync(join(process.env.ABLAGE, 'bytes.pdf'), r.bytes); });
});
/* Fremdes Programm hängt Änderungen an: alte Teile bleiben in der Datei. teile: [Nummer, Inhalt] */
const anhaengen = (b, teile) => { let s = Buffer.from(b).toString('latin1'), xr = 'xref\n'; const vor = s.lastIndexOf('xref\n0'), wurzel = /\/Root (\d+ \d+ R)/.exec(s)[1]; for (const [n, x] of teile) { s += '\n'; xr += `${n} 1\n${String(s.length).padStart(10, '0')} 00000 n \n`; s += `${n} 0 obj\n${x}\nendobj\n`; } const ort = s.length; return new Uint8Array(Buffer.from(s + xr + `trailer\n<< /Size 999 /Root ${wurzel} /Prev ${vor} >>\nstartxref\n${ort}\n%%EOF`, 'latin1')); };
test('ANGEHÄNGT: fremde Datei mit früheren Seiten oder Inhalten wird gemeldet und bleibt Byte für Byte; ohne Früheres still', async () => {
  const d = await bau(); d.setProducer('Fremdes Programm'); d.setCreator('Fremd'); const b = fremd(await kern(d, { useObjectStreams: false })), wieder0 = await lies(b), baum = wieder0.catalog.get(N('Pages')), info = wieder0.context.trailerInfo.Info, kids = wieder0.getPages().map(p => p.ref.toString()), inhalt = wieder0.getPage(1).node.get(N('Contents')), c = inhalt instanceof L.PDFArray ? inhalt.get(0) : inhalt;
  const faelle = { seite: [[baum.objectNumber, `<< /Type /Pages /Kids [${kids[0]} ${kids[2]}] /Count 2 >>`]], inhalt: [[c.objectNumber, '<< /Length 3 >>\nstream\nq Q\nendstream']] };
  for (const [name, teile] of Object.entries(faelle)) { const x = anhaengen(b, teile), r = await R.bytes(x, L); assert.deepEqual([name, r.grund, r.geaendert, r.verdacht], [name, 'angehaengt', false, true]); assert.equal(r.bytes, x); }
  const still = anhaengen(b, [[info.objectNumber, '<< /Title (Neuer Titel) >>']]), q = await R.bytes(still, L); assert.deepEqual([q.grund, q.verdacht], ['', false]); assert.equal(q.bytes, still);
});
test('MELDEN beim Speichern: jeder Grund einmal mit Angaben, beiFehler weiter auch; bytes() meldet nicht über melden', async () => {
  const m = [], f = []; R.melden = (g, i) => m.push([g, i]); R.beiFehler = e => f.push(e.grund);
  try {
    const d = await bau(), k = L.PDFInvalidObject.of(new TextEncoder().encode(`<< /X --1 /Y ${d.getPage(1).ref.objectNumber} 0 R >>`)); d.catalog.set(N('Kaputt'), d.context.register(k)); d.removePage(1); const b = await d.save(); assert.deepEqual([m.length, m[0][0], m[0][1].doc === d, typeof m[0][1].seiten, typeof m[0][1].objekte], [1, 'rest', true, 'number', 'number']); assert.deepEqual(f, ['rest']);
    m.length = 0; await R.bytes(b, L); assert.equal(m.length, 0, 'bytes() liefert den Grund selbst');
    const e = await bau(1); e.flush = async () => { throw new Error('gestellt'); }; const s = await e.save().catch(() => null); assert.equal(m[0][0], 'rest'); assert.match(m[0][1].fehler.message, /gestellt/); void s;
    m.length = 0; const g = await bau(); await g.save(); assert.equal(m.length, 0, 'ohne Grund still');
    f.length = 0; R.melden = () => { throw new Error('App'); }; d.context.assign(d.context.nextRef(), k); await d.save(); assert.deepEqual(f, ['rest'], 'ein Fehler in melden stört nicht');
  } finally { R.melden = R.beiFehler = null; }
});
/* ---------- Dritte Abnahme (HS-WPP, 22.12.2026), Fassung 6 ---------- */
const gruppe = (d, wert = G, mitP = true) => { const X = d.context, eltern = X.nextRef(), k = (n, w, s) => { const r = reg(d, { Type: 'Annot', Subtype: 'Widget', FT: 'Tx', T: S(n), V: S(w), Rect: [60, 60, 200, 80], Parent: eltern, ...(mitP && s < 9 ? { P: d.getPage(s).ref } : {}) }); if (s < 9) annot(d, s, r); return r; }; X.assign(eltern, X.obj({ T: S('gruppe'), Kids: [k('a', 'WERTA', 0), k('b', wert, 1), ...(mitP ? [k('c', 'WERTUNSICHTBAR', 9)] : [])] })); d.catalog.set(N('AcroForm'), X.obj({ Fields: [eltern] })); return d; };
const melder = async f => { const l = []; R.melden = g => l.push(g); try { return [await f(), l]; } finally { R.melden = null; } };
test('FELDWERTE über gemeinsame Eltern: Seite eingefügt, verdoppelt, Altbestand; ohne Löschung bleibt das Verzeichnis ganz', async t => {
  await t.test('in ein Dokument mit eigenen Feldern eingefügt', async () => {
    for (const mitP of [true, false]) { const q = await wieder(gruppe(await bau(), G, mitP)), z = await bau(1); const f = feld(z, 'EIGENES', 'WERTEIGEN'); annot(z, 0, f); z.catalog.set(N('AcroForm'), z.context.obj({ Fields: [f] }));
    z.addPage((await z.copyPages(q, [0]))[0]); const b = await z.save({ useObjectStreams: false }); assert.equal(hat(b, G), false); assert.ok(hat(b, 'WERTA') && hat(b, 'WERTEIGEN'));
    const alt = await bau(1), g = feld(alt, 'EIGENES', 'WERTEIGEN'); annot(alt, 0, g); alt.catalog.set(N('AcroForm'), alt.context.obj({ Fields: [g] })); alt.addPage((await alt.copyPages(q, [0]))[0]); const a = await kern(alt), r = await R.bytes(a, L); assert.ok(hat(a, G), 'Altbestand betroffen'); assert.equal(r.geaendert, true, r.grund); assert.equal(hat(r.bytes, G), false); assert.ok(hat(r.bytes, 'WERTA') && hat(r.bytes, 'WERTEIGEN')); }
  });
  await t.test('Seite verdoppelt, dann die andere gelöscht', async () => {
    for (const mitP of [true, false]) { const d = await wieder(gruppe(await bau(), G, mitP)); d.addPage((await d.copyPages(d, [0]))[0]); d.removePage(1); const b = await d.save({ useObjectStreams: false }); assert.equal(hat(b, G), false); assert.ok(hat(b, 'WERTA')); assert.equal((await lies(b)).getPageCount(), 3); }
  });
  await t.test('unverändert: beide Felder bleiben', async () => { const b = await (await wieder(gruppe(await bau()))).save(); assert.ok(hat(b, G) && hat(b, 'WERTA') && hat(b, 'WERTUNSICHTBAR')); });
});
/* zwei Seiten teilen sich /Resources; der Inhalt von Seite 1 nennt eins, Seite 2 das andere */
const geteilt = async (res, eins, zwei) => { const d = await bau(2), r = reg(d, res(d.context)); [eins, zwei].forEach((c, i) => { d.getPage(i).node.set(N('Resources'), r); d.getPage(i).node.set(N('Contents'), d.context.register(d.context.flateStream(c))); }); d.removePage(1); return (await melder(() => d.save({ useObjectStreams: false })))[1]; };
const bild = (X, n) => X.register(X.stream(n, { Subtype: 'Image', Width: 1, Height: 1 })), form = (X, c, res) => X.register(X.flateStream(c, { Subtype: 'Form', BBox: [0, 0, 9, 9], ...(res ? { Resources: res } : {}) }));
test('GEMEINSAME Muster, Type3-Schriften, weiche Masken, Ebenennamen: gemeldet; was die behaltene Seite benutzt: still', async () => {
  const kachel = (X, n) => X.register(X.flateStream('/B Do', { PatternType: 1, Resources: { XObject: { B: bild(X, n) } } })), t3 = (X, n) => X.register(X.obj({ Type: 'Font', Subtype: 'Type3', CharProcs: { a: X.register(X.flateStream('/B Do')) }, Resources: { XObject: { B: bild(X, n) } } })), maske = (X, n) => X.obj({ SMask: { S: 'Alpha', G: form(X, '/B Do', { XObject: { B: bild(X, n) } }) } }), ebene = (X, n) => X.register(X.obj({ Type: 'OCG', Name: S(n) }));
  const faelle = { Pattern: [kachel, n => `/Pattern cs /${n} scn`], Font: [t3, n => `BT /${n} 9 Tf (a) Tj ET`], ExtGState: [maske, n => `/${n} gs`], Properties: [ebene, n => `/OC /${n} BDC EMC`] };
  for (const [fach, [bauen, ruf]] of Object.entries(faelle)) { const res = X => ({ [fach]: { E1: bauen(X, 'eins'), E2: bauen(X, 'zwei') } }); assert.deepEqual([fach, await geteilt(res, ruf('E1'), ruf('E2'))], [fach, ['gemeinsam']]); assert.deepEqual([fach, await geteilt(res, ruf('E1') + ' ' + ruf('E2'), '')], [fach, []], 'beide benutzt'); }
  const d = await bau(2), X = d.context, o = [0, 1].map(i => ebene(X, 'EBENE' + i)); o.forEach((x, i) => d.getPage(i).node.Resources().set(N('Properties'), X.obj({ E: x }))); [0, 1].forEach(i => d.getPage(i).node.set(N('Contents'), X.register(X.flateStream('/OC /E BDC EMC')))); d.catalog.set(N('OCProperties'), X.obj({ OCGs: o, D: { Order: o } })); d.removePage(1); assert.deepEqual((await melder(() => d.save()))[1], ['gemeinsam'], 'Ebenenname nur noch im Dokument');
  // Ein Formular der behaltenen Seite bringt ein eigenes Verzeichnis mit, in dem noch das Bild der anderen liegt
  assert.deepEqual(await geteilt(X => { const i2 = bild(X, 'zwei'); return { XObject: { F: form(X, '/A Do', { XObject: { A: bild(X, 'eins'), B: i2 } }) } }; }, '/F Do', ''), ['gemeinsam'], 'Verzeichnis eines Formulars');
  // Zwei behaltene Seiten benutzen je ein Bild des gemeinsamen Verzeichnisses: kein Alarm
  const e = await bau(3), Y = e.context, r = reg(e, { XObject: { A: bild(Y, 'a'), B: bild(Y, 'b') } }); ['/A Do', '/#42 Do'].forEach((c, i) => { e.getPage(i * 2).node.set(N('Resources'), r); e.getPage(i * 2).node.set(N('Contents'), Y.register(Y.flateStream(c))); }); e.removePage(1); assert.deepEqual((await melder(() => e.save()))[1], [], 'jede behaltene Seite zählt');
});
test('Verlaufsmuster (PatternType 2 ist ein Wörterbuch, kein Strom): kein Fehlalarm', async () => {
  assert.deepEqual(await geteilt(X => ({ Pattern: { V: X.register(X.obj({ PatternType: 2, Shading: { ShadingType: 2, ColorSpace: 'DeviceGray', Coords: [0, 0, 1, 1] } })) } }), '/Pattern cs /V scn', ''), []);
});
test('ANGEHÄNGT, auch gepackt, verschlüsselt und unlesbar: Früheres gemeldet, gleiche Werte nicht', async () => {
  const datei = (alt, neu, extra = '') => { const X = L.PDFContext.create(), strom = (nr, t, wert) => { const text = `<< /Type /Annot /Subtype /Text /Contents (${wert}) >>`, kopf = `${nr} 0 `, s = X.flateStream(kopf + text, { Type: 'ObjStm', N: 1, First: kopf.length }), z = Buffer.from(s.getContents()).toString('latin1'); return `${t} 0 obj\n<< /Type /ObjStm /N 1 /First ${kopf.length} /Filter /FlateDecode /Length ${z.length} >>\nstream\n${z}\nendstream\nendobj\n`; };
    let s = '%PDF-1.7\n%\xe2\xe3\xcf\xd3\n99 0 obj\n<< /Filter /Standard >>\nendobj\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 99 99] /Annots [7 0 R] >>\nendobj\n' + strom(7, 8, alt); const a = s.length; s += `xref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 20 /Root 1 0 R ${extra} >>\nstartxref\n${a}\n%%EOF\n` + strom(7, 9, neu); const c = s.length; return new Uint8Array(Buffer.from(s + `xref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 20 /Root 1 0 R /Prev ${a} ${extra} >>\nstartxref\n${c}\n%%EOF`, 'latin1')); };
  const p = async b => { const r = await R.bytes(b, L); assert.equal(r.bytes, b); return [r.grund, r.verdacht]; };
  assert.deepEqual(await p(datei(G, 'NEUERTEXT')), ['angehaengt', true]); assert.deepEqual(await p(datei(G, G)), ['', false], 'gleicher Inhalt noch einmal');
  assert.deepEqual(await p(datei(G, 'NEUERTEXT', '/Encrypt 99 0 R')), ['verschluesselt', true]); assert.deepEqual(await p(datei(G, G, '/Encrypt 99 0 R')), ['verschluesselt', false]);
  const kaputt = Buffer.from(datei(G, 'NEUERTEXT')).toString('latin1').replace('%PDF-1.7', '%PDF-x.y'); assert.deepEqual(await p(new Uint8Array(Buffer.from(kaputt, 'latin1'))), ['unlesbar', true]);
});
test('grundVon und vorher: der Grund gehört zu genau diesen Bytes und wird später wieder gesucht', async () => {
  const d = await bau(2), X = d.context, r = reg(d, { XObject: { A: bild(X, 'BILD1'), B: bild(X, 'BILD2') } }); ['/A Do (B)', '/B Do'].forEach((c, i) => { d.getPage(i).node.set(N('Resources'), r); d.getPage(i).node.set(N('Contents'), X.register(X.flateStream(c))); }); d.removePage(1);
  const [b] = await melder(() => d.save()); assert.equal(R.grundVon(b), 'gemeinsam'); assert.equal(R.grundVon(new Uint8Array(b)), undefined); const e = await lies(b), c = await e.save(); assert.equal(R.grundVon(c), '', 'das zweite Speichern allein sieht es nicht'); assert.deepEqual([(await R.bytes(c, L)).grund, (await R.bytes(c, L, { vorher: 'gemeinsam' })).grund], ['', 'gemeinsam']);
});

test('ORIGINALE bleiben Byte für Byte, auch von pdf-lib mit losen technischen Resten; alles mit Inhalt wird bereinigt', async t => {
  const form = async (d, wert) => { const f = d.getForm().createTextField('Name'); if (wert) f.setText(wert); f.addToPage(d.getPage(0), { x: 50, y: 50, width: 200, height: 20 }); return f; }, packen = { useObjectStreams: true };
  const originale = {
    'Formular, Wert vor dem Setzen (Erscheinungsbild doppelt)': async () => { const d = await bau(2); await form(d, 'Müller'); return kern(d); },
    'K1: Schrift ohne Benutzung, Feld angelegt und entfernt, loses Objekt': async () => { const d = await bau(3); await d.embedFont('Courier'); const f = await form(d); await d.flush(); d.getForm().removeField(f); d.context.register(d.context.obj({ Lose: 1 })); return kern(d); },
    'leeres loses Formular': async () => { const d = await bau(1); d.context.register(d.context.flateStream('q 0 0 200 20 re W n Q', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 200, 20] })); return kern(d); },
    'gepackt mit Objektströmen': async () => { const d = await bau(2); d.context.register(d.context.flateStream('BT /F1 9 Tf (OFFEN1X) Tj ET', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 9, 9] })); return kern(d, packen); },
    'eingebettete Schrift mit losem Zeichenverzeichnis': async () => { const d = await bau(1); d.context.register(d.context.flateStream('/CIDInit /ProcSet findresource begin 12 dict begin begincmap 1 beginbfchar <0001> <0041> endbfchar endcmap')); return kern(d); },
    'fremder Kopf, eigener Hersteller': async () => { const d = await bau(2); await form(d, 'Müller'); return fremd(await kern(d)); },
    'fremdes Programm': async () => { const d = await bau(2); d.setProducer('Fremdes Programm'); d.setCreator('Fremd'); d.context.register(d.context.flateStream(`BT (${G}x) Tj ET`)); return fremd(await kern(d)); },
    'unterschrieben': async () => { const d = await bau(1); const s = feld(d, 'Unterschrift', '', 0, { FT: 'Sig', V: reg(d, { Type: 'Sig', ByteRange: [0, 1, 2, 3], Contents: L.PDFHexString.of('00') }) }); annot(d, 0, s); return kern(d); },
    'unterschrieben, angehängt: zweite Fassung derselben Seite': async () => { const d = await bau(1); const s = feld(d, 'Unterschrift', '', 0, { FT: 'Sig', V: reg(d, { Type: 'Sig', ByteRange: [0, 1, 2, 3], Contents: L.PDFHexString.of('00') }) }); annot(d, 0, s); const b = await kern(d, { useObjectStreams: false }), q = await lies(b), p = q.getPage(0); return anhaengen(b, [[p.ref.objectNumber, p.node.toString()]]); }
  };
  for (const [name, bauen] of Object.entries(originale)) await t.test(name, async () => { const b = await bauen(); for (const o of [{}, { seiten: 3 }, ...(name === 'fremdes Programm' ? [] : [{ geaendert: true }])]) { const r = await R.bytes(b, L, o); assert.equal(r.bytes, b); assert.equal(r.geaendert, false); if (!o.geaendert) assert.equal(r.verdacht, false, r.grund); } });
  const F = { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 9, 9] }, inhalt = {
    'alter Feldwert nur im losen Erscheinungsbild': async d => { await form(d, 'NEUERWERT'); d.context.register(d.context.flateStream(`BT /Helv 9 Tf (${G}) Tj ET`, F)); },
    'derselbe als Hex': async d => { d.context.register(d.context.flateStream(`BT /Helv 9 Tf <${Buffer.from(G).toString('hex')}> Tj ET`, F)); },
    'loses Bild': async d => { d.context.register(d.context.stream(G, { Type: 'XObject', Subtype: 'Image', Width: 1, Height: 1 })); },
    'lose Zeichnung (Unterschrift)': async d => { d.context.register(d.context.flateStream(`% ${G}\n` + '10 10 m 20 30 40 50 60 70 c S\n'.repeat(60), F)); },
    'loser Feldwert': async d => { reg(d, { FT: 'Tx', T: S('x'), V: S(G) }); }, 'loser Feldwert, Art am Elternfeld': async d => { reg(d, { T: S('x'), V: S(G) }); }, 'lose Notiz': async d => { reg(d, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], Contents: S(G) }); }, 'gelöschte Seite': async d => { d.addPage().drawText(G); d.removePage(2); }
  };
  for (const [name, mache] of Object.entries(inhalt)) await t.test('Inhalt: ' + name, async () => { const d = await bau(1); d.addPage(); await mache(d); const b = await kern(d), r = await R.bytes(b, L); assert.ok(hat(b, G)); assert.deepEqual([r.geaendert, r.grund], [true, '']); assert.equal(hat(r.bytes, G), false); });
  await t.test('bleibende Anmerkung mit falschem /P und ein Link auf dieselbe gelöschte Seite: gemeldet', async () => { const d = await bau(3), p2 = d.getPage(1).ref; annot(d, 0, reg(d, { Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 9, 9], P: p2, Contents: S('BLEIBT') }), reg(d, { Type: 'Annot', Subtype: 'Link', Rect: [1, 1, 9, 9], Dest: [p2, 'Fit'] })); d.removePage(1); const b = await kern(d), r = await R.bytes(b, L); assert.ok(r.geaendert ? !hat(r.bytes, G) : r.verdacht && r.grund, JSON.stringify([r.geaendert, r.grund, r.verdacht])); });
});

test('Namen mit Umlaut, Bytes eins zu eins gelesen: benutztes Bild kein Fehlalarm, unbenutztes gemeldet; Eintrag, der weder Bild noch Formular ist: gemeldet', async () => {
  const namen = X => ({ XObject: { 'Bild\u00c3\u0084': bild(X, 'eins'), 'Bild\u00c3\u0096': bild(X, 'zwei') } }), a = '/Bild\u00c3\u0084 Do', b = '/Bild\u00c3\u0096 Do';
  assert.deepEqual(await geteilt(namen, a + ' ' + b, ''), []); assert.deepEqual(await geteilt(namen, a, b), ['gemeinsam']);
  assert.deepEqual(await geteilt(X => ({ XObject: { A: bild(X, 'eins'), P: X.register(X.stream('x', { Subtype: 'PS' })) } }), '/A Do /P Do', ''), ['gemeinsam']);
  // Der alte Name bleibt auch beim Suchen in den rohen Bytes derselbe
  const d = await bau(1); d.context.register(d.context.stream('BT (Gr\u00f6\u0080\u009fe) Tj ET')); d.getPage(0).node.addContentStream(d.context.register(d.context.stream('BT (Gr\u00f6\u0080\u009fe) Tj ET'))); const k = await kern(d); assert.equal((await R.bytes(k, L)).bytes, k, 'derselbe Text: Technik');
});
