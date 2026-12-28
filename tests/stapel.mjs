/* „Stapel prüfen“ in der echten App (echtes pdf.js, pdf-lib, Tesseract + Lesekern). Alle Briefe sind erfunden.
   A  Kern ohne Browser: Trennblatt-PDF trägt den Kern-QR, Termine, Namen der lesbaren Kopie.
   B  Ablauf: drei Stapel über „Stapel prüfen“ wählen → Hintergrund ohne weiteren Tipp → „n Briefe bereit zum Prüfen“.
      Trennblatt erkannt (sicher) · fremder QR-Code nicht · 3-Brief-Scan ohne Trennblatt → Vorschlag · abgewählter Schnitt → weniger
      Teile · weglassen + Rückgängig · unsicheres Wort korrigiert → landet im gespeicherten Text · NICHTS wird ohne Bestätigung
      geschnitten oder abgelegt · Ablegen nur bestätigter Briefe in den gewählten Ordner, Termine an der Karte · lesbare Kopie (Name,
      durchsuchbare Textschicht) · Zurückholen · Schalter aus = keine Kopie.
   C  Masse: Stapel mit 120 Seiten + Ordner mit 31 PDFs (erzeugt) über den Ordner „Eingang“; Fortschritt „Seite x von 120, Datei 1 von 32“,
      Abbrechen, Neuladen, Fortsetzen an der letzten Stelle (gemerkte Seiten werden nicht neu gelesen).
   Gegenprobe: node tests/gegenprobe_stapel.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NUR = process.env.NUR_TEIL || '';
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 900) : '')); } };

/* ---------- A ohne Browser ---------- */
const K = await import(path.join(WURZEL, 'assets/stapel/erkennung.js'));
const L = await import(path.join(WURZEL, 'assets/stapel/lesbar.js'));
if (!NUR || NUR === 'A') {
  console.log('— A Kern');
  const ctx = { self: {}, window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(WURZEL, 'vendor/qrcode.js'), 'utf8') + ';this.__q = typeof qrcode !== "undefined" ? qrcode : self.qrcode;', ctx);
  const q = ctx.__q(2, 'Q'); q.addData('FA-TRENNBLATT-1'); q.make();
  const m = []; for (let r = 0; r < q.getModuleCount(); r++) { let s = ''; for (let c = 0; c < q.getModuleCount(); c++) s += q.isDark(r, c) ? '#' : '.'; m.push(s); }
  ok('Trennblatt: derselbe QR-Code wie die Familienakte (Inhalt „FA-TRENNBLATT-1“)', m.join('\n') === K.TRENNBLATT_QR.join('\n'));
  ok('Trennblatt-PDF liegt bei (assets/stapel/trennblatt.pdf)', fs.statSync(path.join(WURZEL, 'assets/stapel/trennblatt.pdf')).size > 1000);
  ok('Name der lesbaren Kopie: JJJJ-MM-TT_Absender_Titel.pdf', L.lesbarName({ datum: '2026-11-12', absender: 'Deutsches Rotes Kreuz e. V.', titel: 'Gutachten' }) === '2026-11-12_Deutsches-Rotes-Kreuz_Gutachten.pdf', L.lesbarName({ datum: '2026-11-12', absender: 'Deutsches Rotes Kreuz e. V.', titel: 'Gutachten' }));
}

/* ---------- erfundene Briefe ---------- */
const BRIEFE = [
  { firma: 'Stadtwerke Musterstadt GmbH', datum: '03.11.2026', betreff: 'Rechnung Nr. 4711', frist: 'Bitte zahlbar bis zum 15.12.2026.', seiten: 2 },
  { firma: 'Krankenkasse Nord AG', datum: '05.11.2026', betreff: 'Ihr Antrag auf Kostenübernahme', frist: 'Bitte senden Sie die Unterlagen bis spätestens 20.12.2026 zurück.', seiten: 1 },
  { firma: 'Finanzamt Musterstadt', datum: '07.11.2026', betreff: 'Bescheid über Einkommensteuer', frist: 'Einspruch ist innerhalb eines Monats möglich, Frist bis 07.12.2026.', seiten: 1 },
];
function briefZeilen(b, s, n) {
  if (s > 0) return [`Seite ${s + 1} von ${n}`, '', 'Weitere Angaben zu Ihrem Vertrag stehen auf dieser Seite.', 'Bei Fragen erreichen Sie uns werktags.', '', 'Mit freundlichen Grüßen', b.firma];
  return [b.firma + ' · Postfach 12 · 12345 Musterstadt', '', 'Frau Erika Muster', 'Hauptstraße 5', '12345 Musterstadt', '', `Musterstadt, ${b.datum}`, '', b.betreff, '', 'Sehr geehrte Frau Muster,', 'wir danken Ihnen für Ihre Nachricht.', b.frist, n > 1 ? `Seite 1 von ${n}` : 'Mit freundlichen Grüßen', n > 1 ? '' : b.firma];
}
async function digitalPdf(seitenZeilen, extra) {
  const doc = await PDFDocument.create(); const f = await doc.embedFont(StandardFonts.Helvetica);
  for (const z of seitenZeilen) { const p = doc.addPage([595.28, 841.89]); z.forEach((t, i) => t && p.drawText(t, { x: 60, y: 780 - i * 22, size: 12, font: f, color: rgb(0.1, 0.1, 0.1) })); if (extra) await extra(doc, p); }
  return doc;
}
async function trennblattStapel() {
  const tb = await PDFDocument.load(fs.readFileSync(path.join(WURZEL, 'assets/stapel/trennblatt.pdf')));
  const doc = await digitalPdf([briefZeilen(BRIEFE[1], 0, 1)]);
  const [kopie] = await doc.copyPages(tb, [0]); doc.addPage(kopie);
  const b = await digitalPdf([briefZeilen(BRIEFE[2], 0, 1)]); const [k2] = await doc.copyPages(b, [0]); doc.addPage(k2);
  return doc.save();
}
async function fremderQr() {
  const ctx = { self: {}, window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(WURZEL, 'vendor/qrcode.js'), 'utf8') + ';this.__q = typeof qrcode !== "undefined" ? qrcode : self.qrcode;', ctx);
  const q = ctx.__q(2, 'Q'); q.addData('BCD-IBAN-DE01'); q.make(); const n = q.getModuleCount();
  const doc = await digitalPdf([['Stadtbibliothek Musterstadt', '', 'Frau Erika Muster', 'Hauptstraße 5', '12345 Musterstadt', '', 'Musterstadt, 09.11.2026', '', 'Mahnung Leihfrist', '', 'Sehr geehrte Frau Muster,', 'bitte bringen Sie die Bücher bis zum 30.12.2026 zurück.', 'Zum Bezahlen den Code scannen.', 'Mit freundlichen Grüßen']]);
  const p = doc.getPages()[0];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p.drawRectangle({ x: 380 + c * 6, y: 300 + (n - 1 - r) * 6, width: 6.05, height: 6.05, color: rgb(0, 0, 0) });
  return doc.save();
}

/* ---------- Server, Browser ---------- */
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.onnx': 'application/octet-stream', '.txt': 'text/plain' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser;
try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0); }
const ctxB = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
// Ordnerwahl für die lesbare Kopie: im Probebrowser gibt es keinen Dateidialog → ein Ordner im Speicher (dieselbe Schnittstelle)
await ctxB.addInitScript(() => {
  const dateien = window.__probeOrdner = new Map();
  const ordner = { kind: 'directory', name: 'Archiv-Probe', queryPermission: async () => 'granted', requestPermission: async () => 'granted',
    async *entries() { for (const k of dateien.keys()) yield [k, {}]; },
    getFileHandle: async (name) => ({ createWritable: async () => { const teile = []; return { write: async b => { teile.push(b); }, close: async () => { dateien.set(name, new Blob(teile)); } }; } }) };
  window.showDirectoryPicker = async () => ordner;
});
const page = await ctxB.newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
page.on('dialog', d => d.accept());
const zaehle = () => page.evaluate(() => window.__wfpdf.S.docs.length);
const zuBib = () => page.evaluate(() => { for (const g of document.querySelectorAll('.dlg-grund')) g.remove(); });

try {
  await page.goto(URL0); await page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.Stapel && document.getElementById('stapelLeiste'), null, { timeout: 30000 });

  if (!NUR || NUR === 'B') {
    console.log('— B Ablauf');
    // Gescannter Stapel ohne Trennblatt (nur Bilder, keine Textebene): 4 Seiten = Brief 1 (2 Seiten), Brief 2, Brief 3
    const scanSeiten = []; BRIEFE.forEach(b => { for (let s = 0; s < b.seiten; s++) scanSeiten.push(briefZeilen(b, s, b.seiten)); });
    const scanPdf = await page.evaluate(async (seiten) => {
      const doc = await PDFLib.PDFDocument.create();
      for (const z of seiten) {
        const c = document.createElement('canvas'); c.width = 1240; c.height = 1754; const x = c.getContext('2d');
        x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#1d1d1d'; x.font = '30px sans-serif';
        z.forEach((t, i) => t && x.fillText(t, 120, 170 + i * 50));
        const png = await new Promise(r => c.toBlob(b => b.arrayBuffer().then(r), 'image/png'));
        const img = await doc.embedPng(png); const p = doc.addPage([595.28, 841.89]); p.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
      }
      return Array.from(await doc.save());
    }, scanSeiten);
    const dateien = [
      { name: 'Scan-Stapel-ohne-Trennblatt.pdf', mimeType: 'application/pdf', buffer: Buffer.from(scanPdf) },
      { name: 'Stapel-mit-Trennblatt.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await trennblattStapel()) },
      { name: 'Brief-mit-fremdem-QR.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await fremderQr()) },
    ];
    await page.evaluate(() => { window.__unsicherUnter = 101; });   // jedes Wort gilt als unsicher (Probe der Korrektur)
    const vorher = await zaehle();
    await page.click('[data-stapel-oeffnen]');
    await page.waitForSelector('[data-stapel-schritt="waehlen"]');
    ok('Wählen: PDF wählen, Ordner wählen, Trennblatt drucken', await page.evaluate(() => !!document.querySelector('[data-stapel-pdf-waehlen]') && !!document.querySelector('[data-stapel-ordner-waehlen]') && !!document.querySelector('[data-trennblatt-drucken]')));
    await page.click('[data-trennblatt-drucken]'); await page.waitForFunction(() => window.__wfpdfTrennblatt, null, { timeout: 10000 }).catch(() => {});
    ok('„Trennblatt drucken“ holt das Trennblatt (offline aus dem App-Ordner)', await page.evaluate(() => !!window.__wfpdfTrennblatt && window.__wfpdfTrennblatt.bytes > 1000));
    await page.setInputFiles('[data-stapel-datei]', dateien);
    await page.waitForFunction(() => window.WFP.Stapel.LAUF.an || window.__wfpdfStapelBereit, null, { timeout: 30000 });
    ok('nach dem Wählen läuft das Lesen ohne weiteren Tipp im Hintergrund, das Fenster ist zu (weiterarbeiten)', await page.evaluate(() => !document.querySelector('[data-stapel-pruefen]')));
    ok('die drei PDFs liegen im Ordner „Eingang“ (eingelesen, nicht geschnitten)', await page.evaluate(() => { const o = window.__wfpdf.S.ordner.find(x => x.name === 'Eingang'); return !!o && window.__wfpdf.S.docs.filter(d => d.folderId === o.id).length === 3; }));
    const stand = await page.waitForFunction(() => { const t = document.querySelector('[data-stapel-stand]'); return t && /Seite \d+ von \d+, Datei \d+ von 3/.test(t.textContent) ? t.textContent : null; }, null, { timeout: 60000 }).then(x => x.jsonValue()).catch(() => null);
    ok('Fortschritt sichtbar: „Seite x von n, Datei y von 3“', !!stand, stand);
    await page.waitForFunction(() => window.__wfpdfStapelBereit, null, { timeout: 240000 });
    const bereit = await page.evaluate(() => window.__wfpdfStapelBereit);
    ok('Meldung: 6 Briefe bereit zum Prüfen (3 + 2 + 1)', bereit.briefe === 6, bereit);
    ok('Meldung als Hinweis mit „Prüfen“', await page.evaluate(() => /Briefe bereit zum Prüfen/.test(document.getElementById('toast').textContent)));
    ok('NICHTS ohne Bestätigung: nach dem Vorbereiten keine neuen Dokumente (nur die drei eingelesenen)', await zaehle() === vorher + 3, { vorher, nachher: await zaehle() });
    const an = await page.evaluate(async () => { const S = window.__wfpdf.S, St = window.WFP.Stapel; const id = n => S.docs.find(d => d.name === n).id;
      const a1 = await St.analyseHolen(id('Scan-Stapel-ohne-Trennblatt')), a2 = await St.analyseHolen(id('Stapel-mit-Trennblatt')), a3 = await St.analyseHolen(id('Brief-mit-fremdem-QR'));
      return { scan: { gelesen: a1.gelesen, schnitte: a1.schnitte, mitTrennblatt: a1.mitTrennblatt, ocr: a1.seiten.map(s => !!s.ocr), text: a1.seiten.map(s => (s.zeilen || []).map(z => z.text).join(' ')).join(' | ').slice(0, 300), unsicher: a1.seiten.reduce((n, s) => n + (s.zeilen || []).reduce((m, z) => m + (z.unsicher || []).length, 0), 0) },
        tb: { schnitte: a2.schnitte, trenn: a2.seiten.map(s => s.trennblatt), qr: a2.seiten.map(s => s.qr), weg: a2.weg }, fremd: { trenn: a3.seiten[0].trennblatt, qr: a3.seiten[0].qr, schnitte: a3.schnitte } }; });
    ok('Trennblatt erkannt (QR „FA-TRENNBLATT-1“), Schnitt danach sicher, Blatt fällt weg', an.tb.trenn[1] === true && an.tb.qr[1] >= 0.85 && JSON.stringify(an.tb.schnitte) === '[[2,"sicher"]]' && an.tb.weg.some(w => w[0] === 1), an.tb);
    ok('fremder QR-Code (Überweisung) ist kein Trennblatt', an.fremd.trenn === false && an.fremd.qr < 0.85 && !an.fremd.schnitte.length, an.fremd);
    ok('Scan ohne Textebene: Texterkennung auf jeder Seite (Lesekern davor)', an.scan.gelesen === 'ocr' && an.scan.ocr.every(Boolean) && /Stadtwerke/.test(an.scan.text), an.scan);
    ok('3-Brief-Stapel ohne Trennblatt → Vorschlag: Schnitte vor Seite 3 und 4 (nicht vor Seite 2 von 2)', JSON.stringify(an.scan.schnitte.map(x => x[0])) === '[2,3]' && an.scan.schnitte.every(x => x[1] === 'vorschlag') && !an.scan.mitTrennblatt, an.scan.schnitte);
    ok('Wortebene: unsichere Wörter gemerkt', an.scan.unsicher > 10, an.scan.unsicher);

    // Prüfen: Schritt 2 – Stapel nach Namen: 1 Brief mit fremdem QR, 2 Scan, 3 Trennblatt
    await page.click('[data-stapel-pruefen]');
    await page.waitForSelector('[data-stapel-schritt="trennen"]');
    const s0 = await page.evaluate(() => ({ name: document.querySelector('[data-stapel-schritt="trennen"] .hinweis').textContent, briefe: +document.querySelector('[data-stapel-art]').dataset.stapelBriefe, text: document.querySelector('[data-stapel-art]').textContent }));
    ok('Stapel 1 von 3 (fremder QR): ein Brief, „kein Briefanfang erkannt“', /Stapel 1 von 3/.test(s0.name) && s0.briefe === 1 && /kein Briefanfang/.test(s0.text), s0);
    await page.click('[data-stapel-weiter]');
    const s1 = await page.evaluate(() => ({ name: document.querySelector('[data-stapel-schritt="trennen"] .hinweis').textContent, art: document.querySelector('[data-stapel-art]').dataset.stapelArt, briefe: +document.querySelector('[data-stapel-art]').dataset.stapelBriefe, spalt: [...document.querySelectorAll('.stapel-spalt')].map(x => x.className), seiten: document.querySelectorAll('.pl-seite').length, kopf: document.querySelector('[data-stapel-leser-kopf]').textContent }));
    ok('Stapel 2 (Scan) als Scrollband: alle Seiten untereinander, Kopf „Brief 1 von 3 · 2 unsicher“', s1.seiten === 4 && /Brief 1 von 3/.test(s1.kopf) && /2 unsicher/.test(s1.kopf), s1);
    ok('Vorschlag = gestrichelte Linie (Klasse „vorschlag“), kein Trennblatt', s1.art === 'vorschlag' && s1.spalt.filter(c => /an vorschlag/.test(c)).length === 2, s1.spalt);
    await page.click('[data-stapel-naechste-unsicher]');
    ok('„nächste unsichere“ springt zum nächsten Vorschlag', await page.evaluate(() => document.querySelector('[data-leser-band]').scrollTop > 100));
    await page.click('[data-schnitt="3"]');
    ok('abgewählter Schnitt → weniger Teile (3 → 2)', await page.evaluate(() => +document.querySelector('[data-stapel-art]').dataset.stapelBriefe) === 2);
    await page.click('[data-schnitt="3"]');
    ok('wieder gesetzt → 3 Briefe (von Hand = gestrichelt)', await page.evaluate(() => +document.querySelector('[data-stapel-art]').dataset.stapelBriefe === 3 && document.querySelector('[data-schnitt="3"]').dataset.schnittArt === 'hand'));
    await page.click('[data-seite-weglassen="1"]');
    ok('Seite weglassen: grau, „weggelassen“, Zähler „1 Seite weggelassen“', await page.evaluate(() => document.querySelector('[data-leser-seite-nr="1"]').classList.contains('weg') && /1 Seite weggelassen/.test(document.querySelector('[data-stapel-leser-kopf]').textContent)));
    await page.click('[data-seite-zurueck="1"]');
    ok('Rückgängig holt die Seite zurück', await page.evaluate(() => !document.querySelector('[data-leser-seite-nr="1"]').classList.contains('weg')));
    // unsicheres Wort korrigieren
    const u0 = await page.evaluate(() => +document.querySelector('[data-leser-unsicher-zahl]').dataset.leserUnsicherZahl);
    await page.click('[data-leser-unsicher-naechstes]');
    ok('„nächstes“ öffnet das nächste unsichere Wort zum Prüfen', await page.waitForSelector('[data-leser-wortfeld]', { timeout: 5000 }).then(() => true).catch(() => false));
    await page.click('[data-leser-wort-zu]');
    // gezielt ein Wort im Fließtext korrigieren („danken“ → „Korrigiertwort“), Briefkopf bleibt heil
    await page.evaluate(() => [...document.querySelectorAll('[data-leser-unsicher]')].find(b => /danken/.test(b.getAttribute('aria-label'))).click());
    await page.waitForSelector('[data-leser-wortfeld]');
    const altWort = await page.inputValue('[data-leser-wort]');
    await page.fill('[data-leser-wort]', 'Korrigiertwort'); await page.click('[data-leser-wort-stimmt]');
    await page.waitForFunction(() => window.__wfpdfStapelKorrektur, null, { timeout: 5000 }).catch(() => {});
    const k = await page.evaluate(() => ({ korr: window.__wfpdfStapelKorrektur, zahl: +document.querySelector('[data-leser-unsicher-zahl]').dataset.leserUnsicherZahl }));
    ok('unsicheres Wort: ändern + ✓ → Zähler sinkt um 1, Text der Zeile enthält die Korrektur', k.zahl === u0 - 1 && k.korr && /Korrigiertwort/.test(k.korr.nachher) && /danken/.test(altWort) && !/danken/.test(k.korr.nachher), { u0, k, altWort });
    await page.evaluate(() => [...document.querySelectorAll('[data-leser-unsicher]')].find(b => /Nachricht/.test(b.getAttribute('aria-label'))).click());
    await page.click('[data-leser-wort-stimmt]');   // unverändert ✓ = „stimmt“
    ok('✓ ohne Änderung = „stimmt“: Markierung weg, Zähler sinkt', await page.waitForFunction(n => +document.querySelector('[data-leser-unsicher-zahl]').dataset.leserUnsicherZahl === n, u0 - 2, { timeout: 5000 }).then(() => true).catch(() => false));
    // Suche im erkannten Text
    await page.fill('[data-leser-suche]', 'Finanzamt');
    ok('Suche im erkannten Text: Treffer gelb markiert', await page.evaluate(() => document.querySelectorAll('[data-leser-markierung]').length >= 1 && /von/.test(document.querySelector('[data-leser-treffer]').textContent)));
    await page.fill('[data-leser-suche]', '');
    await page.click('[data-stapel-weiter]');                       // Stapel 3 (Trennblatt)
    const s2 = await page.evaluate(() => ({ art: document.querySelector('[data-stapel-art]').dataset.stapelArt, sicher: [...document.querySelectorAll('.stapel-spalt')].filter(x => /an sicher/.test(x.className)).length, weg: document.querySelector('[data-leser-seite-nr="1"]').classList.contains('weg'), text: document.querySelector('[data-stapel-art]').textContent }));
    ok('Trennblatt-Stapel: durchgezogene Linie („sicher“), „Trennblatt erkannt“, Blatt grau weggelassen', s2.art === 'sicher' && s2.sicher === 1 && s2.weg && /Trennblatt erkannt/.test(s2.text), s2);
    await page.click('[data-stapel-weiter]');                       // → Einordnen
    await page.waitForSelector('[data-stapel-schritt="einordnen"]');
    const e1 = await page.evaluate(() => ({ karten: document.querySelectorAll('[data-stapel-karte-nr]').length, ablegen: document.querySelector('[data-stapel-ablegen]').disabled, titel: [...document.querySelectorAll('[data-feld="titel"]')].map(x => x.value), absender: [...document.querySelectorAll('[data-feld="absender"]')].map(x => x.value), datum: [...document.querySelectorAll('[data-feld="datum"]')].map(x => x.value), termine: [...document.querySelectorAll('[data-stapel-termin]')].map(x => x.dataset.stapelTermin) }));
    ok('Einordnen: 6 Briefe, „Ablegen“ gesperrt, solange nichts bestätigt ist', e1.karten === 6 && e1.ablegen, e1);
    ok('Vorschläge: Datum und Absender aus dem Briefkopf (Stadtwerke 03.11.2026)', e1.datum.includes('2026-11-03') && e1.absender.some(a => /Stadtwerke/.test(a)), e1);
    ok('Termine erkannt (15.12.2026 Zahlung, 20.12.2026, 30.12.2026)', ['2026-12-15', '2026-12-20', '2026-12-30'].every(d => e1.termine.includes(d)), e1.termine);
    ok('NICHTS abgelegt ohne Bestätigung (noch immer nur die drei eingelesenen)', await zaehle() === vorher + 3);
    // lesbare Kopie an, Ordner wählen (Speicher-Ordner der Probe), Brief 6 NICHT bestätigen
    await page.check('[data-stapel-kopie]');
    await page.click('[data-stapel-kopie-ordner]');
    await page.waitForSelector('[data-stapel-kopie-ordnername]');
    const hinweis = await page.evaluate(() => document.querySelector('[data-stapel-kopie-hinweis]').textContent.trim());
    ok('bei der Kopie steht: gewöhnliche PDF-Dateien, lesbar für jeden mit Zugriff auf den Ordner', /gewöhnliche PDF-Dateien\. Jeder mit Zugriff auf den Ordner kann sie lesen/.test(hinweis) && !/verschlüsselt/.test(hinweis), hinweis);
    ok('dieser Hinweis ist in allen drei Sprachen übersetzt', fs.readFileSync(path.join(WURZEL, 'assets/sprache-texte.js'), 'utf8').split(JSON.stringify(hinweis) + ': "').length === 4);
    await page.selectOption('[data-feld="ordner"][data-i="0"]', { label: 'Eingang' }).catch(() => {});
    for (const i of [1, 2, 3, 4, 5]) await page.click(`[data-brief-stimmt="${i}"]`);
    ok('„Ablegen (5)“ nach fünf „Stimmt“', await page.evaluate(() => /Ablegen \(5\)/.test(document.querySelector('[data-stapel-ablegen]').textContent) && !document.querySelector('[data-stapel-ablegen]').disabled));
    await page.click('[data-stapel-ablegen]');
    await page.waitForSelector('[data-stapel-ergebnis]', { timeout: 120000 });
    const ab = await page.evaluate(async () => {
      const r = window.__wfpdfStapelAbgelegt, S = window.__wfpdf.S;
      const scan = S.docs.find(d => d.name === 'Scan-Stapel-ohne-Trennblatt'), tb = S.docs.find(d => d.name === 'Stapel-mit-Trennblatt');
      const texte = await Promise.all(r.docs.map(d => window.WFP.DB.get('texte', d.id).then(t => t ? t.seiten.flat().map(x => x[0]).join(' ') : '')));
      const kopien = [...window.__probeOrdner.keys()];
      const kText = [];
      for (const k of kopien) { const b = new Uint8Array(await window.__probeOrdner.get(k).arrayBuffer()); const pdf = await pdfjsLib.getDocument({ data: b }).promise; let t = ''; for (let i = 1; i <= pdf.numPages; i++) t += (await (await pdf.getPage(i)).getTextContent()).items.map(x => x.str).join(' ') + ' '; const meta = await pdf.getMetadata(); kText.push({ k, t: t.slice(0, 400), titel: meta.info.Title, autor: meta.info.Author }); pdf.destroy(); }
      return { r, scanStapel: scan && scan.stapel, tbStapel: tb && tb.stapel, texte, kopien, kText, ordner: S.ordner.map(o => o.name), karte: document.querySelector('[data-stapel-ergebnis]').textContent };
    });
    ok('nur die 5 bestätigten Briefe abgelegt (Brief 6 nicht)', ab.r.docs.length === 5, ab.r);
    ok('der Scan-Stapel bleibt als Original da und trägt seine Teile („In 3 Briefe aufgeteilt“)', ab.scanStapel && ab.scanStapel.teile.length === 3, ab.scanStapel);
    ok('ein Brief mit 2 Seiten („Seite 2 von 2“ bleibt dabei), Trennblatt in keinem Brief', ab.r.docs.filter(d => d.seiten === 2).length === 1 && ab.r.docs.filter(d => d.seiten === 1).length === 4, ab.r.docs.map(d => d.seiten));
    ok('Termine stehen am Dokument (Workflow PDF hat keinen Kalender)', ab.r.docs.some(d => d.termine.some(t => t.datum === '2026-12-15')), ab.r.docs.map(d => d.termine));
    ok('Korrektur landet im gespeicherten Text (Suche der Bibliothek)', ab.texte.some(t => /Korrigiertwort/.test(t)), ab.texte.map(t => t.slice(0, 80)));
    ok('lesbare Kopien: 5 Dateien im gewählten Ordner, Name JJJJ-MM-TT_Absender_Titel.pdf', ab.kopien.length === 5 && ab.kopien.every(n => /^\d{4}-\d{2}-\d{2}_[^_]+_.+\.pdf$/.test(n)), ab.kopien);
    const scanKopie = ab.kText.find(x => /2026-11-03_Stadtwerke/.test(x.k));
    ok('lesbare Kopie aus dem Scan ist durchsuchbar (Textschicht aus der Erkennung) und trägt Titel/Absender', scanKopie && /Stadtwerke/.test(scanKopie.t) && /Musterstadt/.test(scanKopie.t) && scanKopie.titel && /Stadtwerke/.test(scanKopie.autor || ''), ab.kText);
    ok('Ergebnis nennt Briefe und Termine', /5 Briefe abgelegt/.test(ab.karte), ab.karte);
    await page.click('[data-stapel-fertig]');
    // Karte: „aufgeteilt · Zurückholen“ und Termine
    await page.click('.ordner-chip[data-o="alle"]');
    ok('Karte des Originals: „In 3 Briefe aufgeteilt · Zurückholen“', await page.evaluate(() => [...document.querySelectorAll('[data-stapel-karte="aufgeteilt"]')].some(x => /3 Briefe aufgeteilt/.test(x.textContent))));
    ok('Karte eines Briefs zeigt den Termin', await page.evaluate(() => [...document.querySelectorAll('[data-stapel-karte="termine"]')].some(x => /15\.12\.2026/.test(x.textContent))));
    ok('Brief 6 bleibt vorbereitet: „1 Brief bereit zum Prüfen“', await page.waitForFunction(() => { const b = document.querySelector('[data-stapel-pruefen]'); return b && /^1 Brief bereit/.test(b.textContent); }, null, { timeout: 10000 }).then(() => true).catch(() => false));
    // Zurückholen am Trennblatt-Stapel, dann ohne Kopie neu ablegen → keine neue Datei
    const n0 = await zaehle();
    await page.evaluate(() => { const d = window.__wfpdf.S.docs.find(x => x.name === 'Stapel-mit-Trennblatt'); document.querySelector(`.dok[data-id="${d.id}"] [data-stapel-zurueck]`).click(); });
    await page.click('.dlg [data-j]');
    await page.waitForFunction(() => window.__wfpdfStapelZurueck, null, { timeout: 10000 });
    const z = await page.evaluate(() => ({ z: window.__wfpdfStapelZurueck, stapel: window.__wfpdf.S.docs.find(x => x.name === 'Stapel-mit-Trennblatt').stapel }));
    ok('„Zurückholen“: der abgelegte Brief ist weg, das Original gilt nicht mehr als aufgeteilt', z.z.geloescht === 1 && !z.stapel && await zaehle() === n0 - 1, z);
    const kopienVorher = await page.evaluate(() => window.__probeOrdner.size);
    await page.click('[data-stapel-pruefen]');
    await page.waitForSelector('[data-stapel-schritt="trennen"]');
    while (await page.evaluate(() => !!document.querySelector('[data-stapel-schritt="trennen"]'))) await page.click('[data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-schritt="einordnen"]');
    await page.uncheck('[data-stapel-kopie]');
    await page.click('[data-stapel-alle-stimmen]');
    await page.click('[data-stapel-ablegen]');
    await page.waitForSelector('[data-stapel-ergebnis]', { timeout: 60000 });
    const r2 = await page.evaluate(() => ({ docs: window.__wfpdfStapelAbgelegt.docs.length, kopien: window.__wfpdfStapelAbgelegt.kopien, ordner: window.__probeOrdner.size }));
    ok('Schalter „lesbare Kopie“ aus = keine Datei', r2.ordner === kopienVorher && !r2.kopien, { r2, kopienVorher });
    ok('nach dem Zurückholen neu abgelegt: beide Briefe des Trennblatt-Stapels', r2.docs === 2, r2);
    await zuBib();
  }

  if (!NUR || NUR === 'C') {
    console.log('— C Masse: 120 Seiten + Ordner mit 31 PDFs, Abbrechen, Neuladen, Fortsetzen');
    await page.evaluate(async () => {
      const f = async (seiten, name) => { const doc = await PDFLib.PDFDocument.create(); const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
        for (const z of seiten) { const p = doc.addPage([595.28, 841.89]); z.forEach((t, i) => t && p.drawText(t, { x: 60, y: 780 - i * 22, size: 12, font })); }
        return new File([await doc.save()], name, { type: 'application/pdf' }); };
      const brief = (nr, s, n) => s === 0 ? [`Versicherung ${nr} AG`, '', 'Frau Erika Muster', 'Hauptstraße 5', '12345 Musterstadt', '', `Musterstadt, 0${1 + nr % 9}.10.2026`, '', `Vertrag ${1000 + nr}`, '', 'Sehr geehrte Frau Muster,', 'anbei Ihre Unterlagen zum Vertrag.', `Seite 1 von ${n}`]
        : [`Seite ${s + 1} von ${n}`, '', 'Fortsetzung der Unterlagen zu Ihrem Vertrag mit allen Bedingungen.', s === n - 1 ? 'Mit freundlichen Grüßen' : 'Bitte weiterlesen.'];
      const gross = []; for (let b = 0; b < 30; b++) for (let s = 0; s < 4; s++) gross.push(brief(b, s, 4));
      const dateien = [await f(gross, 'Stapel-120-Seiten.pdf')];
      for (let i = 0; i < 31; i++) dateien.push(await f([brief(100 + i, 0, 2), brief(100 + i, 1, 2)], `Ordner-Brief-${String(i + 1).padStart(2, '0')}.pdf`));
      window.__masse = await window.__wfpdf.importDateien(dateien, 'Eingang', { still: true });
    });
    ok('Masse eingelesen: 32 PDFs im Ordner „Eingang“', await page.evaluate(() => window.__masse.length === 32));
    await page.evaluate(() => { window.__wfpdfStapelBereit = null; });
    await page.evaluate(() => { const o = window.__wfpdf.S.ordner.find(x => x.name === 'Eingang'); document.querySelector(`.ordner-chip[data-o="${o.id}"]`).click(); });
    // Digitale Seiten lesen sich schnell: genau bei Seite 37 des 120-Seiten-Stapels den echten Knopf „Abbrechen“ tippen
    const st = await page.evaluate(async () => {
      const L = window.WFP.Stapel.LAUF, t0 = Date.now();
      while (!(L.an && L.i === 0 && L.seite >= 37 && L.n === 120)) { if (Date.now() - t0 > 120000) return null; await new Promise(r => setTimeout(r, 0)); }
      const text = document.querySelector('[data-stapel-stand]').textContent;
      document.querySelector('[data-stapel-abbrechen]').click();
      return text;
    });
    ok('Tipp auf „Eingang“ startet das Lesen; Fortschritt „Seite 37 von 120, Datei 1 von 32“', /Seite 3[7-9] von 120, Datei 1 von 32/.test(st || ''), st);
    await page.waitForFunction(() => !window.WFP.Stapel.LAUF.an, null, { timeout: 60000 });
    const hal = await page.evaluate(() => ({ seite: window.WFP.Stapel.LAUF.angehalten, gelesen: window.WFP.Stapel.LAUF.gelesen, text: (document.querySelector('[data-stapel-angehalten]') || {}).textContent }));
    ok('Abbrechen hält vor der nächsten Seite an (Datei 1, um Seite 38) und sagt es („Angehalten … gelesene Seiten sind gemerkt“)', hal.seite && hal.seite.datei === 1 && hal.seite.seite >= 37 && hal.seite.seite <= 41 && /gemerkt/.test(hal.text || ''), hal);
    await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.WFP.Stapel && document.querySelector('[data-stapel-fortsetzen]'), null, { timeout: 30000 });
    ok('nach dem Neuladen: „▶ Fortsetzen“ steht da, nichts läuft von selbst', await page.evaluate(() => !window.WFP.Stapel.LAUF.an));
    await page.click('[data-stapel-fortsetzen]');
    await page.waitForFunction(() => window.__wfpdfStapelBereit, null, { timeout: 600000 });
    const fe = await page.evaluate(() => ({ bereit: window.__wfpdfStapelBereit, gelesen: window.WFP.Stapel.LAUF.gelesen, uebernommen: window.WFP.Stapel.LAUF.uebernommen }));
    console.log(`    vor dem Abbruch gelesen: ${hal.gelesen} Seiten · nach dem Fortsetzen übernommen: ${fe.uebernommen}, neu gelesen: ${fe.gelesen}`);
    ok('Fortsetzen an der letzten Stelle: gemerkte Seiten werden übernommen, nicht neu gelesen', fe.uebernommen >= 37 && fe.uebernommen + fe.gelesen === 120 + 62, fe);
    ok('alle Seiten gelesen: 30 Briefe im 120-Seiten-Stapel + 31 Briefe aus dem Ordner = 61 bereit (+1 vom Teil B, falls gelaufen)', [61, 62].includes(fe.bereit.briefe) || (NUR === 'C' && fe.bereit.briefe === 61), fe.bereit);
    const a = await page.evaluate(async () => { const d = window.__wfpdf.S.docs.find(x => x.name === 'Stapel-120-Seiten'); const an = await window.WFP.Stapel.analyseHolen(d.id); return { n: an.n, schnitte: an.schnitte.length }; });
    ok('120-Seiten-Stapel: 29 Schnitte („Seite 1 von 4“) vorgeschlagen', a.n === 120 && a.schnitte === 29, a);
  }
  ok('keine Seitenfehler', !fehler.length, fehler);
} catch (e) { rot++; console.log('  ✗ ROT: Probe abgebrochen → ' + (e && e.stack || e).toString().slice(0, 1500)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
