/* Workfloh PDF — Maske vor der KI-Übersetzung (1.2.14, Klaus 2026-12-22: „natürlich mit Maske“). Alles erfunden, die KI ist gestellt.
   A · kiUebersetzer ohne Browser: hinaus geht nur Verdecktes, zurück kommt Klares; fehlende, doppelte, erfundene Platzhalter; Sperre und Fehler
   B · im Browser MIT Maske (gestellt wie die der Hülle): Knopf, Frage, ganzer Lauf samt Gegenprobe und Feldern, Rückweg der Einträge, Sperre
   C · im Browser OHNE Maske (Web-Version): „ohne Maske“, Frage bei JEDEM Auftrag; „Mit KI erkennen“ genau eine Frage je Auftrag
   D · Zielsprache von außen
   E · Riegel WFP.kiMaskePflicht (1.2.15): fehlt die Maske, geht kein Text hinaus, auch nicht, wenn sie erst nach der Bestätigung fehlt
   WURZEL=<pfad> misst eine andere Kopie, NUR_TEIL=A|B|C|D|E nur einen Teil. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEIL = t => !process.env.NUR_TEIL || process.env.NUR_TEIL.includes(t);
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + (JSON.stringify(info) || '').slice(0, 500) : '')); } };
const ende = () => { console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
console.log('Workfloh PDF — Maske vor der KI-Übersetzung');
const NAME = 'Mara Testfeld', IBAN = 'DE00 0000 0000 0000 0000 00';

if (TEIL('A')) {
  globalThis.window = globalThis;
  for (const f of ['erkennung', 'uebersetzung']) await import(pathToFileURL(path.join(WURZEL, 'assets/' + f + '.js')).href);
  const UE = globalThis.WFP.Uebersetzung, uhr = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...r) => uhr(f, Math.min(ms, 5), ...r);
  let raus = [], antwort = t => '[en] ' + t, n = 0;
  globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body); raus.push({ u, b, roh: o.body }); n++;
    const t = JSON.parse(b.messages[b.messages.length - 1].content).t.map((x, i) => antwort(x, n, i)), s = JSON.stringify({ t });
    return { ok: true, status: 200, json: async () => (/anthropic/.test(u) ? { content: [{ text: s }], stop_reason: 'end_turn' } : { choices: [{ message: { content: s }, finish_reason: 'stop' }] }) }; };
  const infos = [];
  const maske = (mehr = {}) => ({ verdecken: async (texte, info) => { infos.push(info);
    return Object.assign({ texte: texte.map(t => t.split(NAME).join('⟦NAME-1⟧').split(IBAN).join('⟦IBAN-1⟧')), zurueck: a => a.map(t => t.split('⟦NAME-1⟧').join(NAME).split('⟦IBAN-1⟧').join(IBAN)) }, mehr); } });
  const neu = (m, anbieter = 'mistral') => { raus = []; n = 0; infos.length = 0; return UE.kiUebersetzer({ anbieter, schluessel: 'test', maske: m }, 'de', 'en'); };
  const T = [`Sehr geehrte Frau ${NAME}, die IBAN ist ${IBAN}.`, 'Bitte antworten Sie bis Freitag.'], klar = () => raus.some(r => r.roh.includes(NAME) || r.roh.includes(IBAN));
  const wirft = async p => { try { await p; return ''; } catch (e) { return e.message; } };

  for (const a of ['mistral', 'anthropic', 'openai']) {
    antwort = t => '[en] ' + t; const f = neu(maske(), a), r = await f(T);
    ok(`A: ${a}: hinaus geht nur der verdeckte Text`, raus.length === 1 && !klar() && raus[0].roh.includes('⟦NAME-1⟧') && raus[0].roh.includes('⟦IBAN-1⟧'), raus.map(x => x.roh));
    ok(`A: ${a}: zurück kommt der klare Text`, r[0] === '[en] ' + T[0] && r[1] === '[en] ' + T[1] && !f.stat.maskeOhne, r);
  }
  ok('A: der Auftrag an die KI erklärt die Platzhalter', /⟦ ⟧/.test(raus[0].b.messages[0].content));
  { const f = neu(null), r = await f(T).catch(e => [e.message]); ok('A: ohne Maske wie bisher (Klartext, kein Wort von Platzhaltern)', klar() && !raus[0].roh.includes('⟦') && r[0] === '[en] ' + T[0] && f.verdeckt === false); }
  { const f = neu(maske()); f.info = { zweck: 'gegenprobe', dok: 'd7' }; await f(T); ok('A: die Maske erfährt Zweck, Dokument und Sprachen', infos.length === 1 && infos[0].zweck === 'gegenprobe' && infos[0].dok === 'd7' && infos[0].von === 'de' && infos[0].nach === 'en', infos); }
  // Reihenfolge darf wechseln
  antwort = t => t.replace(/(⟦NAME-1⟧)(.*)(⟦IBAN-1⟧)/, '$3$2$1'); { const f = neu(maske()), r = await f(T); ok('A: eine andere Reihenfolge der Platzhalter ist erlaubt', raus.length === 1 && r[0].indexOf(IBAN) < r[0].indexOf(NAME) && !f.stat.maskeOhne, r); }
  for (const [was, kaputt] of [['fehlt', t => t.replace('⟦NAME-1⟧', 'she')], ['doppelt', t => t.replace('⟦NAME-1⟧', '⟦NAME-1⟧ ⟦NAME-1⟧')], ['erfunden', t => t.replace('⟦NAME-1⟧', '⟦NAME-1⟧ ⟦NAME-9⟧')], ['verändert', t => t.replace('⟦NAME-1⟧', '⟦NAME 1⟧')]]) {
    antwort = (t, nr) => '[en] ' + (nr === 1 ? kaputt(t) : t);
    { const f = neu(maske()), r = await f(T); ok(`A: Platzhalter ${was}: genau dieser Absatz wird einmal neu gefragt, dann stimmt er`, raus.length === 2 && JSON.parse(raus[1].b.messages[1].content).t.length === 1 && !klar() && r[0] === '[en] ' + T[0] && f.stat.maskeNeu === 1 && !f.stat.maskeOhne, [raus.length, r, f.stat]); }
    antwort = t => '[en] ' + kaputt(t);
    { const f = neu(maske()), r = await f(T); ok(`A: Platzhalter ${was}, auch beim zweiten Mal: der Absatz bleibt im Original, die anderen sind übersetzt`, raus.length === 2 && r[0] === T[0] && r[1] === '[en] ' + T[1] && f.stat.maskeOhne === 1, [raus.length, r, f.stat]); }
  }
  antwort = t => '[en] ' + t;
  for (const [was, m] of [['gesperrt', maske({ sperre: 'Kennwort im Text' })], ['wirft einen Fehler', { verdecken: async () => { throw new Error('Kennwort im Text'); } }]]) {
    const f = neu(m), e = await wirft(f(T)); ok(`A: die Maske ${was}: nichts geht hinaus, der Grund steht da`, raus.length === 0 && /ging nichts hinaus: Kennwort im Text/.test(e), [raus.length, e]);
  }
  for (const [was, m] of [['zu wenige Texte', maske({ texte: ['nur einer'] })], ['kein Rückweg', maske({ zurueck: null })], ['gar nichts', { verdecken: async () => null }], ['etwas anderes als Text', maske({ texte: [1, 2] })]]) {
    const f = neu(m), e = await wirft(f(T)); ok(`A: die Maske liefert ${was}: nichts geht hinaus`, raus.length === 0 && /ging nichts hinaus/.test(e), [raus.length, e]);
  }
  { const e = await wirft(neu(maske({ zurueck: () => { throw new Error('leer'); } }))(T)), e2 = await wirft(neu(maske({ zurueck: a => a.slice(1) }))(T)); ok('A: klappt das Zurücksetzen nicht, bricht es ab, statt Platzhalter zu liefern', /nicht zurücksetzen: leer/.test(e) && /nicht zurücksetzen/.test(e2), [e, e2]); }
  { const f = neu(maske({ zurueck: a => a })), r = await f(T); ok('A: bleibt ein Platzhalter stehen, kommt das Original, nie „⟦NAME-1⟧“', r[0] === T[0] && r[1] === '[en] ' + T[1] && f.stat.maskeOhne === 1, r); }
  { const t = ['Der Text trägt selbst ⟦eckige⟧ Klammern.'], r = await neu(maske())(t); ok('A: Klammern, die schon im Text standen, stören nicht', r[0] === '[en] ' + t[0], r); }
  { const f = neu(maske()); await f([]); ok('A: ohne Text wird weder verdeckt noch gesendet', raus.length === 0 && infos.length === 0); }
  // Riegel: gemessen im Augenblick des Sendens
  for (const [was, m] of [['fehlt', null], ['ist leer', {}], ['hat kein brauchbares verdecken', { verdecken: 'kaputt' }]]) {
    WFP.kiMaskePflicht = true; const f = neu(m), e = await wirft(f(T)); WFP.kiMaskePflicht = undefined;
    ok(`A: Pflicht, die Maske ${was}: nichts geht hinaus, ein ruhiger Satz`, raus.length === 0 && /^Die Maske fehlt gerade, deshalb geht kein Text an die KI/.test(e), [raus.length, e]);
  }
  { WFP.kiMaskePflicht = true; const f = neu(maske()), r = await f(T); WFP.kiMaskePflicht = undefined; ok('A: Pflicht mit Maske: läuft verdeckt wie sonst', raus.length === 1 && !klar() && r[0] === '[en] ' + T[0], r); }
  { const f = neu(null); await wirft(f(T)); const vor = raus.length; WFP.kiMaskePflicht = true; const e = await wirft(f(T)); WFP.kiMaskePflicht = undefined; ok('A: kommt die Pflicht erst nach dem Erzeugen, gilt sie beim nächsten Senden', vor === 1 && raus.length === 1 && /Maske fehlt/.test(e), [vor, raus.length, e]); }
  { // mitten im Warten auf den Anbieter (429): die Wiederholung darf nicht mehr hinaus
    const heil = globalThis.fetch; let nr = 0; globalThis.fetch = async (u, o) => { nr++; WFP.kiMaskePflicht = true; return { ok: false, status: 429, headers: { get: () => null }, text: async () => 'rate limit' }; };
    const e = await wirft(neu(null)(['Ein Absatz.'])); globalThis.fetch = heil; WFP.kiMaskePflicht = undefined; ok('A: auch eine Wiederholung nach langem Warten prüft vor dem Senden', nr === 1 && /Maske fehlt/.test(e), [nr, e]); }
  { const aus = []; for (const w of [undefined, false, 1, 'ja']) { WFP.kiMaskePflicht = w; const f = neu(null), e = await wirft(f(T)); aus.push([String(w), raus.length, e]); } WFP.kiMaskePflicht = undefined;
    ok('A: nur true schaltet den Riegel ein, ohne den Schalter bleibt alles wie bisher', aus.every(x => x[1] === 1 && !x[2]), aus); }
  const sc = ['ru', 'RU', 'Russisch', 'ins Russische', 'Russian', 'русский', 'الروسية', 'ru-RU'].map(UE.sprachCode), sd = [UE.sprachCode('Englisch'), UE.sprachCode('ins Englische'), UE.sprachCode('Deutsch'), UE.sprachCode('ins Deutsche')];
  ok('A: Sprache als Kürzel oder Name', sc.every(x => x === 'ru') && sd.join() === 'en,en,de,de', [sc, sd]);
  ok('A: … und Unbekanntes ergibt nichts', ['Französisch', '', null, undefined, 'xx', 'e', 'constructor', 'toString'].every(x => UE.sprachCode(x) === ''), ['Französisch', '', null, 'xx', 'e', 'constructor', 'toString'].map(UE.sprachCode));
  globalThis.setTimeout = uhr;
}

if (!['B', 'C', 'D', 'E'].some(TEIL)) { ende(); process.exit(); }
let pw = null, pdflib = null;
try { pw = await import('playwright-core'); pdflib = await import('pdf-lib'); } catch (_) {}
if (!pw || !pdflib) { console.log('  ⊘ nicht lauffähig (playwright-core/pdf-lib fehlt — npm install)'); ende(); process.exit(); }
const { PDFDocument, StandardFonts } = pdflib;
const pdf = async zeilen => { const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]); zeilen.forEach((z, i) => p.drawText(z, { x: 60, y: 760 - i * 60, size: 12, font: f })); return Buffer.from(await d.save()).toString('base64'); };
const PDFS = { 'Brief.pdf': await pdf([`Antrag von ${NAME} aus Musterstadt`, 'Bitte antworten Sie bis Freitag.']), 'Zweiter.pdf': await pdf(['Bitte bringen Sie den Ausweis mit.']) };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf' };
const srv = await new Promise(res => { const s = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}); s.listen(0, '127.0.0.1', () => res(s)); });
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
const browser = await pw.chromium.launch(exe ? { executablePath: exe } : {});

async function app(mitMaske) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' });
  // Stellvertreter für die Maske der Hülle: verdeckt den Namen; merkt sich, was sie erfuhr
  await ctx.addInitScript(({ mitMaske, NAME }) => { window.__info = []; window.__sperre = '';
    if (!mitMaske) return;
    const m = { verdecken: async (texte, info) => { window.__info.push(JSON.parse(JSON.stringify(Object.assign({ texte }, info))));
      if (window.__sperre) return { sperre: window.__sperre };
      return { texte: texte.map(t => t.split(NAME).join('⟦NAME-1⟧')), zurueck: a => a.map(t => t.split('⟦NAME-1⟧').join(NAME)) }; } };
    const u = setInterval(() => { if (window.WFP) { WFP.kiMaske = m; clearInterval(u); } }, 5); }, { mitMaske, NAME });
  const page = await ctx.newPage(), Z = { page, ctx, raus: [], fehler: [], kaputt: false }; page.on('pageerror', e => Z.fehler.push(String(e)));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, async route => {
    if (!route.request().url().startsWith('https://api.mistral.ai/')) return route.abort();
    const roh = route.request().postData() || '{}', b = JSON.parse(roh), bild = roh.includes('image_url'); Z.raus.push({ roh, bild });
    const nach = !bild && /ins Deutsche/.test(b.messages[0].content) ? '[de] ' : '[en] ';
    const inhalt = bild ? { text: '', felder: [], keinFeld: [] } : { t: JSON.parse(b.messages[1].content).t.map(x => nach + (Z.kaputt ? x.replace(/⟦[^⟧]*⟧/, 'she') : x)) };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(inhalt) }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) });
  });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(m => window.__wfpdf && window.WFP && (!m || window.WFP.kiMaske), mitMaske);
  Z.ids = await page.evaluate(async B => { const w = window.__wfpdf; w.EINST.anbieter = 'mistral'; w.EINST.schluessel.mistral = 'test'; w.EINST.ueRueck = false; w.EINST.ueNach = 'ru'; w.einstSpeichern();
    const files = Object.keys(B).map(n => new File([Uint8Array.from(atob(B[n]), c => c.charCodeAt(0))], n, { type: 'application/pdf' }));
    const neu = await w.importDateien(files, 'Testordner Maske', { still: true }); return Object.fromEntries(neu.map(d => [d.name.replace(/\.pdf$/, ''), d.id])); }, PDFS);
  Z.titel = () => page.evaluate(() => (document.querySelector('.dlg-grund:last-child .dlg h2, .dlg h2') || {}).textContent || '');
  Z.weg = () => page.evaluate(() => { const g = document.getElementById('modals'); if (g) g.innerHTML = ''; });
  Z.wartet = async (re, ms = 40000) => page.waitForFunction(r => new RegExp(r).test(document.querySelector('.dlg h2')?.textContent || ''), re, { timeout: ms }).then(() => true, () => false);
  Z.klick = async sel => { const da = await page.waitForSelector(sel, { timeout: 5000 }).then(() => true, () => false); if (da) await page.click(sel); return da; };
  // Übersetzen öffnen und den KI-Weg wählen
  Z.auf = async (id, nach = 'en', rueck = false) => { await page.evaluate(i => window.__wfpdf.dlg.uebersetzenDialog([i], false), id); await page.waitForSelector('.dlg [data-weg="ki"]');
    await page.selectOption('.dlg [data-von]', 'de'); await page.selectOption('.dlg [data-nach]', nach); await page.evaluate(r => { const c = document.querySelector('.dlg [data-rueck]'); if (c.checked !== r) c.click(); }, rueck);
    const knopf = await page.textContent('.dlg [data-weg="ki"]'); await page.click('.dlg [data-weg="ki"]'); return knopf; };
  Z.text = async wort => page.evaluate(async wort => { const d = window.__wfpdf.S.docs.filter(x => x.uebersetzung && x.name.includes(wort)).pop(); if (!d) return null;
    const p = await pdfjsLib.getDocument({ data: (await WFP.DB.getFile(d.id)).slice() }).promise, c = await (await p.getPage(1)).getTextContent(); return c.items.map(i => i.str).join(' '); }, wort);
  return Z;
}

try {
  if (TEIL('B')) {
    const Z = await app(true), { page } = Z;
    // Zwei Felder im Original: ein Wert, der allein dasteht
    await page.evaluate(async ({ id, NAME }) => { const w = window.__wfpdf; await w.oeffneDok(id); w.S.doc.fields.push({ id: 'f1', page: 0, type: 'text', label: 'Antragsteller', x: 10, y: 60, w: 40, h: 4, value: NAME, geprueft: true, herkunft: 'hand' }); await WFP.DB.put('docs', w.S.doc); await w.oeffneDok(id); document.getElementById('edZurueck').click(); }, { id: Z.ids.Brief, NAME });
    const k = await Z.auf(Z.ids.Brief, 'en', true);
    ok('B: der Knopf sagt „verdeckt“', /· verdeckt/.test(k) && !/ohne Maske/.test(k), k);
    ok('B: beim ersten Mal wird gefragt, bis dahin ging nichts hinaus', await Z.wartet('^Text verdeckt an die KI senden', 8000) && Z.raus.length === 0, await Z.titel());
    await Z.klick('.dlg [data-j]');
    ok('B: die Übersetzung läuft durch', await Z.wartet('Übersetzung fertig'), await Z.titel());
    ok('B: in keiner Anfrage steht der Name, der Platzhalter schon', Z.raus.length >= 3 && Z.raus.every(r => !r.roh.includes('Mara') && !r.roh.includes('Testfeld')) && Z.raus.some(r => r.roh.includes('⟦NAME-1⟧')), Z.raus.map(r => r.roh.slice(-200)));
    const t = await Z.text('[EN]'); ok('B: im übersetzten PDF steht der Name, kein Platzhalter', t && t.includes('[en] Antrag von ' + NAME) && !t.includes('⟦'), t);
    const infos = await page.evaluate(() => window.__info), I = z => infos.filter(i => i.zweck === z);
    ok('B: Seite, Gegenprobe und Einträge gehen durch die Maske, mit der Kennung des Originals', I('seite').length && I('gegenprobe').length && I('eintraege').length && infos.every(i => i.dok === Z.ids.Brief) && I('seite')[0].von === 'de' && I('gegenprobe')[0].von === 'en' && I('gegenprobe')[0].nach === 'de', infos.map(i => [i.zweck, i.dok, i.von, i.nach]));
    const e = I('eintraege')[0] || {}; ok('B: je Eintrag erfährt die Maske, was er ist', e.felder && e.felder.length === e.texte.length && e.felder.some((f, i) => f.teil === 'wert' && f.label === 'Antragsteller' && f.typ === 'text' && e.texte[i] === NAME) && e.felder.some(f => f.teil === 'label'), e);
    await Z.weg();
    // Zweiter Auftrag: keine Frage mehr
    let vor = Z.raus.length; await Z.auf(Z.ids.Zweiter);
    ok('B: mit Maske fragt der zweite Auftrag nicht noch einmal', await Z.wartet('Übersetzung fertig') && Z.raus.length > vor, await Z.titel()); await Z.weg();
    // Rückweg der Einträge: Beschriftung des ORIGINALS
    const en = await page.evaluate(i => { const d = window.__wfpdf.S.docs.find(x => x.uebersetzung && x.uebersetzung.quelle === i && !x.uebersetzung.gegenprobe); return { id: d.id, label: d.fields[0].label }; }, Z.ids.Brief);
    await page.evaluate(() => { window.__info = []; }); vor = Z.raus.length;
    // Der Browser prüft seinen Übersetzer manchmal lange (in der CI gefunden): der Tipp auf „Mit KI“ gilt trotzdem sofort
    await page.evaluate(() => { Object.defineProperty(self, 'Translator', { configurable: true, value: { availability: () => new Promise(r => setTimeout(() => r('unavailable'), 45000)) } }); });
    await page.evaluate(i => { window.__wfpdf.dlg.rueckwegDialog(i); }, en.id); await page.waitForSelector('.dlg [data-weg="ki"]:not([disabled])');
    ok('B: auch am Rückweg der Einträge steht „verdeckt“', /· verdeckt/.test(await page.textContent('.dlg [data-weg="ki"]')));
    await page.click('.dlg [data-weg="ki"]'); await page.waitForFunction(() => window.__wfpdfRueckweg, null, { timeout: 30000 }).catch(() => {});
    const r = (await page.evaluate(() => window.__info))[0] || {};
    ok('B: Rückweg: verdeckt, mit der Beschriftung des Originals und dessen Kennung', Z.raus.length > vor && Z.raus.slice(vor).every(x => !x.roh.includes('Mara')) && r.zweck === 'eintraege' && r.dok === Z.ids.Brief && r.felder && r.felder[0].label === 'Antragsteller' && en.label !== 'Antragsteller', [r, en]);
    await page.evaluate(() => document.getElementById('edZurueck').click()); await Z.weg();
    // Die KI verliert den Platzhalter immer: Original bleibt, und es wird gesagt
    Z.kaputt = true; await Z.auf(Z.ids.Brief, 'ru').catch(() => {}); await Z.wartet('Übersetzung fertig');
    const b = await page.evaluate(() => document.querySelector('.dlg')?.textContent || ''), tr = await Z.text('[RU]');
    ok('B: verliert die KI den Platzhalter, bleibt der Absatz im Original und der Bericht sagt es', /Platzhalter der Maske verändert/.test(b) && tr && tr.includes('Antrag von ' + NAME) && !tr.includes('she') && !tr.includes('⟦'), [b.slice(0, 400), tr]);
    Z.kaputt = false; await Z.weg();
    // Sperre
    vor = Z.raus.length; const docs = await page.evaluate(() => { window.__sperre = 'Kennwort im Text'; return window.__wfpdf.S.docs.length; });
    await Z.auf(Z.ids.Zweiter, 'ru'); await page.waitForFunction(() => /Kennwort im Text/.test(document.body.textContent), null, { timeout: 20000 }).catch(() => {});
    ok('B: sperrt die Maske, geht nichts hinaus, der Grund steht da und es entsteht kein Dokument', Z.raus.length === vor && /ging nichts hinaus: Kennwort im Text/.test(await page.evaluate(() => document.body.textContent)) && await page.evaluate(() => window.__wfpdf.S.docs.length) === docs, [Z.raus.length - vor, await Z.titel()]);
    ok('B: keine Fehler auf der Seite', !Z.fehler.length, Z.fehler); await Z.ctx.close();
  }

  if (TEIL('C')) {
    const Z = await app(false), { page } = Z;
    const k = await Z.auf(Z.ids.Brief);
    ok('C: ohne Anschluss steht am Knopf „ohne Maske“', /· ohne Maske/.test(k) && !/· verdeckt/.test(k), k);
    ok('C: es wird gefragt, und die Frage sagt „ohne Maske“', await Z.wartet('^Text ohne Maske an die KI senden', 8000) && /Klartext/.test(await page.textContent('.dlg')), await Z.titel());
    await Z.klick('.dlg [data-n]'); await page.waitForTimeout(400);
    ok('C: „Abbrechen“ sendet nichts', Z.raus.length === 0, Z.raus.length); await Z.weg();
    await Z.auf(Z.ids.Brief); await Z.klick('.dlg [data-j]'); ok('C: nach der Bestätigung läuft es wie bisher', await Z.wartet('Übersetzung fertig') && Z.raus.length === 1, Z.raus.length); await Z.weg();
    await Z.auf(Z.ids.Zweiter); ok('C: der nächste Auftrag fragt wieder', await Z.wartet('^Text ohne Maske an die KI senden', 8000) && Z.raus.length === 1, await Z.titel()); await Z.klick('.dlg [data-n]'); await Z.weg();
    // Mit KI erkennen: genau eine Frage, bei jedem Auftrag
    const bilder = () => Z.raus.filter(r => r.bild).length;
    for (const nr of [1, 2]) {
      const vor = bilder(); await page.evaluate(i => window.__wfpdf.dlg.erkennenDialog([i]), Z.ids.Brief); const kn = await page.textContent('.dlg [data-ki]'); await page.click('.dlg [data-ki]');
      const f = await Z.wartet('^Seiten als Bild an die KI senden', 8000), satz = await page.evaluate(() => document.querySelector('.dlg')?.textContent || '');
      ok(`C: „Mit KI erkennen“, Auftrag ${nr}: eine Frage, dass die Seiten unverdeckt als Bild hinausgehen`, f && /unverdeckt/.test(satz) && /unverdeckt/.test(kn) && bilder() === vor, [satz, kn]);
      if (nr === 1) { await Z.klick('.dlg [data-n]'); await page.waitForTimeout(400); ok('C: … „Abbrechen“ sendet kein Bild', bilder() === vor); await Z.weg(); continue; }
      await page.evaluate(() => { window.__fragen = 0; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(x => { if (x.querySelector && x.querySelector('[data-j]')) window.__fragen++; }))).observe(document.body, { childList: true, subtree: true }); });
      await Z.klick('.dlg [data-j]'); const t0 = Date.now(); while (bilder() === vor && Date.now() - t0 < 20000) await page.waitForTimeout(100);
      ok('C: … nach „Senden“ geht das Bild ohne zweite Frage hinaus', bilder() === vor + 1 && await page.evaluate(() => window.__fragen) === 0, [bilder() - vor, await page.evaluate(() => window.__fragen)]);
    }
    ok('C: keine Fehler auf der Seite', !Z.fehler.length, Z.fehler); await Z.ctx.close();
  }

  if (TEIL('D')) {
    const Z = await app(false), { page } = Z;
    const lage = async opt => { await page.evaluate(({ i, opt }) => window.__wfpdf.dlg.uebersetzenDialog([i], false, opt), { i: Z.ids.Brief, opt }); await page.waitForSelector('.dlg [data-nach]');
      const r = await page.evaluate(() => ({ von: document.querySelector('.dlg [data-von]').value, nach: document.querySelector('.dlg [data-nach]').value, unbekannt: document.querySelector('.dlg [data-sprache-unbekannt]')?.textContent || '' })); return r; };
    const a = await lage({ nach: 'en' }); await Z.weg(); const b = await lage({ nach: 'Englisch' });
    ok('D: die Zielsprache ist vorgewählt, als Kürzel oder Name', a.nach === 'en' && b.nach === 'en' && !a.unbekannt && !b.unbekannt, [a, b]);
    await page.click('.dlg [data-weg="ki"]'); await Z.klick('.dlg [data-j]'); await Z.wartet('Übersetzung fertig'); await Z.weg();
    ok('D: übersetzt wird in die vorgewählte Sprache, die gemerkte Wahl bleibt', !!(await Z.text('[EN]')) && await page.evaluate(() => window.__wfpdf.EINST.ueNach) === 'ru' && await page.evaluate(() => JSON.parse(localStorage.getItem('wfpdf_einst_v1')).ueNach) === 'ru');
    const c = await lage(undefined); await Z.weg(); ok('D: ohne Vorgabe gilt die gemerkte Wahl', c.nach === 'ru', c);
    const d = await lage({ nach: 'Klingonisch<img src=x>' });
    ok('D: eine unbekannte Sprache wird gesagt, nicht geraten', d.nach === 'ru' && /Klingonisch<img src=x>/.test(d.unbekannt) && !(await page.$('.dlg img[src="x"]')), d); await Z.weg();
    const v = await lage({ nach: 'de', von: 'en' }); await Z.weg(); ok('D: auch „von“ lässt sich vorwählen', v.von === 'en' && v.nach === 'de', v);
    ok('D: keine Fehler auf der Seite', !Z.fehler.length, Z.fehler);
    // Vier Sprachen: nichts Neues bleibt Deutsch
    for (const l of ['en', 'ru', 'ar']) {
      await page.evaluate(l => localStorage.setItem('wfpdf_sprache_v1', JSON.stringify({ lang: l })), l); await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.__wfpdf.S.docs.length > 1);
      const texte = []; const nimm = async () => { await page.waitForTimeout(150); texte.push(await page.evaluate(() => document.querySelector('.dlg-grund:last-child .dlg, .dlg')?.innerText || '')); };
      for (const maske of [false, true]) {
        await page.evaluate(m => { WFP.kiMaske = m ? { verdecken: async () => ({ sperre: 'x' }) } : null; window.__wfpdf.EINST.kiOk = {}; }, maske);
        await lage({ nach: 'Klingonisch' }); await page.waitForTimeout(150);
        texte.push(await page.evaluate(() => document.querySelector('.dlg [data-weg="ki"]').innerText + ' ' + document.querySelector('.dlg [data-sprache-unbekannt]').innerText)); await page.click('.dlg [data-weg="ki"]'); await page.waitForTimeout(100); await nimm(); await Z.weg();
      }
      await page.evaluate(i => window.__wfpdf.dlg.erkennenDialog([i]), Z.ids.Brief); await nimm(); await page.click('.dlg [data-ki]'); await page.waitForTimeout(100); await nimm(); await Z.weg();
      // Meldungen, die erst im Lauf entstehen
      const M = await page.evaluate(async () => { const aus = []; for (const t of ['Der Übersetzer hat abgebrochen: Die Maske hat das Senden gesperrt, es ging nichts hinaus: X9', '2 Absatz/Absätze blieben im Original: Die KI hat dort Platzhalter der Maske verändert.',
        '⚠️ Übertragen fehlgeschlagen: Die Maske hat das Senden gesperrt, es ging nichts hinaus: X9 — nichts wurde verändert.', '⚠️ Übertragen fehlgeschlagen: Die Maske konnte die Platzhalter nicht zurücksetzen: X9 — nichts wurde verändert.',
        '↩ 3 Einträge ins Original übertragen — bitte prüfen. Liegt in „Ordner".' + ' 1 davon blieben unübersetzt: Die KI hat Platzhalter der Maske verändert.']) { const p = document.createElement('p'); p.textContent = t; document.body.appendChild(p); await new Promise(r => setTimeout(r, 60)); aus.push(p.textContent); p.remove(); } return aus; });
      ok('D: Meldungen der Maske stehen auf ' + l.toUpperCase(), !M.some(t => /\b(Maske|Platzhalter|Original:|Einträge|gesperrt)\b/.test(t)), M);
      ok('D: Knöpfe und Fragen stehen auf ' + l.toUpperCase(), texte.length === 6 && !texte.some(t => !t || /\b(Maske|verdeckt|unverdeckt|Seiten|Platzhalter|Sprachen|Auftrag)\b/.test(t)), texte.filter(t => /\b(Maske|verdeckt|unverdeckt|Seiten|Platzhalter|Sprachen|Auftrag)\b/.test(t)));
    }
    await Z.ctx.close();
  }

  if (TEIL('E')) {
    const Z = await app(false), { page } = Z, stehtDa = wo => page.waitForFunction(wo => /Die Maske fehlt gerade, deshalb geht kein Text an die KI/.test(document.querySelector(wo)?.textContent || ''), wo, { timeout: 15000 }).then(() => true, () => false);
    const leer = () => page.evaluate(() => { document.getElementById('toast').textContent = ''; });   // der alte Hinweis bleibt sonst im Dokument stehen
    const pflicht = an => page.evaluate(an => { WFP.kiMaskePflicht = an; }, an), docs = () => page.evaluate(() => window.__wfpdf.S.docs.length), n0 = await docs();
    await pflicht(true); await leer(); const k = await Z.auf(Z.ids.Brief);
    ok('E: am Knopf steht „gesperrt“ und warum, nicht „ohne Maske“', /· gesperrt/.test(k) && /Die Maske fehlt gerade/.test(k) && !/ohne Maske|Klartext/.test(k), k);
    ok('E: ein Tipp darauf: keine Frage, der Satz steht da, nichts geht hinaus', await stehtDa('#toast') && !(await page.$('.dlg [data-j]')) && Z.raus.length === 0, [await Z.titel(), Z.raus.length]); await Z.weg();
    // Die Hülle meldet die Pflicht erst, nachdem schon bestätigt werden konnte
    await pflicht(false); await leer(); await Z.auf(Z.ids.Brief, 'en', true); await Z.wartet('^Text ohne Maske an die KI senden', 8000); await pflicht(true); await Z.klick('.dlg [data-j]');
    ok('E: Pflicht erst nach dem Öffnen der Frage: trotz Bestätigung geht nichts hinaus, der Satz steht im Bericht, es entsteht kein Dokument', await stehtDa('.dlg') && Z.raus.length === 0 && await docs() === n0, [Z.raus.length, await docs(), n0]); await Z.weg();
    // Rückweg der Einträge
    await pflicht(false); await page.evaluate(async id => { const w = window.__wfpdf; await w.oeffneDok(id); w.S.doc.fields.push({ id: 'f1', page: 0, type: 'text', label: 'Antragsteller', x: 10, y: 60, w: 40, h: 4, value: 'Mara Testfeld', geprueft: true, herkunft: 'hand' }); await WFP.DB.put('docs', w.S.doc); await w.oeffneDok(id); document.getElementById('edZurueck').click(); }, Z.ids.Brief);
    await Z.auf(Z.ids.Brief, 'en', false); await Z.klick('.dlg [data-j]'); await Z.wartet('Übersetzung fertig'); await Z.weg();
    const en = await page.evaluate(i => window.__wfpdf.S.docs.find(x => x.uebersetzung && x.uebersetzung.quelle === i).id, Z.ids.Brief), vor = Z.raus.length, n1 = await docs();
    ok('E: ohne den Schalter läuft es nach der Bestätigung wie bisher', vor >= 1 && !!en, vor);
    for (const spaet of [false, true]) {
      await leer(); await pflicht(!spaet); await page.evaluate(i => { window.__wfpdf.dlg.rueckwegDialog(i); }, en); await page.waitForSelector('.dlg [data-weg="ki"]'); await page.click('.dlg [data-weg="ki"]');
      if (spaet) { await Z.wartet('^Text ohne Maske an die KI senden', 8000); await pflicht(true); await Z.klick('.dlg [data-j]'); }
      ok('E: Einträge ins Original' + (spaet ? ', Pflicht erst nach der Frage' : '') + ': gesperrt, nichts geht hinaus, nichts entsteht', await stehtDa('#toast') && Z.raus.length === vor && await docs() === n1, [Z.raus.length - vor, await docs() - n1]);
      await Z.weg();
    }
    // Mit Maske und Pflicht: läuft
    await page.evaluate(() => { WFP.kiMaske = { verdecken: async t => ({ texte: t.map(x => x.split('Mara Testfeld').join('⟦NAME-1⟧')), zurueck: a => a.map(x => x.split('⟦NAME-1⟧').join('Mara Testfeld')) }) }; });
    const v2 = Z.raus.length; await Z.auf(Z.ids.Brief, 'ru', false); await Z.klick('.dlg [data-j]'); ok('E: Pflicht und Maske da: läuft, und zwar verdeckt', await Z.wartet('Übersetzung fertig') && Z.raus.length > v2 && Z.raus.slice(v2).every(r => !r.roh.includes('Testfeld')), Z.raus.length - v2); await Z.weg();
    for (const l of ['en', 'ru', 'ar']) {
      await page.evaluate(l => localStorage.setItem('wfpdf_sprache_v1', JSON.stringify({ lang: l })), l); await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.__wfpdf.S.docs.length > 1);
      const t = await page.evaluate(async i => { WFP.kiMaskePflicht = true; const w = window.__wfpdf; w.dlg.uebersetzenDialog([i], false); await new Promise(r => setTimeout(r, 300)); const a = document.querySelector('.dlg [data-weg="ki"]').innerText; document.querySelector('.dlg [data-weg="ki"]').click(); await new Promise(r => setTimeout(r, 300)); return [a, document.getElementById('toast').textContent]; }, Z.ids.Brief);
      ok('E: gesperrt steht auf ' + l.toUpperCase(), !/Maske|gesperrt|deshalb/.test(JSON.stringify(t)) && /mask|маск|الإخفاء/i.test(t[1]) && /mask|маск|الإخفاء/i.test(t[0]), t);
    }
    // Wege, die der Riegel nicht sperrt, sagen ausdrücklich, dass dort nichts verdeckt ist
    for (const [l, wort] of [['de', /unverdeckt an (Google|ChatGPT)/], ['en', /(Google|ChatGPT) unmasked/], ['ru', /(Google|ChatGPT) открыто/], ['ar', /مكشوف/]]) {
      await page.evaluate(l => localStorage.setItem('wfpdf_sprache_v1', JSON.stringify({ lang: l })), l); await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.__wfpdf.S.docs.length > 1);
      const t = await page.evaluate(async ({ i, en }) => { const w = window.__wfpdf, warte = ms => new Promise(r => setTimeout(r, ms)), weg = () => { document.getElementById('modals').innerHTML = ''; }, aus = [];
        w.dlg.uebersetzenDialog([i], false); await warte(300); aus.push(document.querySelector('.dlg [data-weg="chrome"]').innerText); weg();
        w.dlg.rueckwegDialog(en); await warte(400); aus.push(document.querySelector('.dlg [data-weg="chrome"]').innerText); weg();
        const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 800); const b = await new Promise(r => c.toBlob(r, 'image/png'));
        w.dlg.scanStarten(); await warte(300); WFP.Scanner.hinzu([new File([b], 's.png', { type: 'image/png' })]); return aus; }, { i: Z.ids.Brief, en });
      await page.waitForSelector('.scan [data-tab="ergebnis"], .scan [data-reiter="ergebnis"]', { timeout: 15000 }).catch(() => {});
      t.push(await page.evaluate(async () => { for (let k = 0; k < 40; k++) { const r = [...document.querySelectorAll('.scan button')].find(b => /ergebnis/.test(JSON.stringify(b.dataset))); if (r) r.click(); await new Promise(r => setTimeout(r, 250)); const s = document.querySelector('.scan [data-bildki]'); if (s) return s.closest('.scan-gruppe, details, div').parentElement.textContent; } return ''; }));
      ok('E: Chrome (Seiten, Einträge) und ChatGPT sagen ausdrücklich „unverdeckt“ — ' + l.toUpperCase(), t.length === 3 && t.every(x => wort.test(x)), t.map(x => x.slice(-260)));
    }
    ok('E: keine Fehler auf der Seite', !Z.fehler.length, Z.fehler); await Z.ctx.close();
  }
} catch (e) { ok('läuft durch', false, String(e.stack || e)); }
finally { await browser.close(); srv.close(); }
ende();
