/* Workfloh PDF — Ankreuzkästchen heißen nach dem Text, der zu ihnen gehört (Befund 2027-01-01).
   Anlass: Im Beispiel-Amtsformular hieß das Kästchen vor „Nebenwohnsitz“ „Hauptwohnsitz“, weil die App den Text LINKS nahm. Beim
   Ausfüllen wäre das falsche Kästchen angekreuzt worden.
   A ohne Browser (WFP.Erkennung.beschrifte an gestellten Textstücken) · B im Browser: erfundene Formulare als PDF, erkannt mit
   „Felder erkennen“ (ohne KI), jedes Kästchen an seiner Stelle verglichen · C das Beispiel-Amtsformular der App. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 900) : '')); } };
const W = 595.28, H = 841.89;

/* ---------- A · ohne Browser ---------- */
console.log('A · Textstücke, die über Kästchen hinwegreichen');
{
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(WURZEL, 'assets/erkennung.js'), 'utf8'), ctx);
  const ER = ctx.window.WFP.Erkennung;
  const k = (x, y = 20) => ({ type: 'check', x, y, w: 1.7, h: 1.2 });
  const t = (str, x, w, y = 20) => ({ str, x, y, w, h: 1.13 });
  const namen = (felder, items) => { ER.beschrifte(felder, items, H / W); return felder.map(f => f.label || ''); };
  const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let n = namen([k(10), k(40)], [t('☐ Hauptwohnsitz                                ☐ Nebenwohnsitz', 10, 46)]);
  ok('ein Stück „☐ Haupt… ☐ Neben…“ wird an den Kästchen geteilt', gleich(n, ['Hauptwohnsitz', 'Nebenwohnsitz']), n);
  n = namen([k(10), k(40)], [t('      Hauptwohnsitz                          Nebenwohnsitz', 10, 46)]);
  ok('… auch wenn in den Lücken nur Leerzeichen stehen', gleich(n, ['Hauptwohnsitz', 'Nebenwohnsitz']), n);
  n = namen([k(16), k(30)], [t('Ja ☐      Nein ☐', 12, 19.7)]);
  ok('… auch mit der Beschriftung links: „Ja ☐  Nein ☐“', gleich(n, ['Ja', 'Nein']), n);
  n = namen([k(10), k(40)], [t('o', 10.2, 1.2), t('Mietwohnung', 13, 10), t('o', 40.2, 1.2), t('Eigentum', 43, 8)]);
  ok('ein Kastenzeichen aus einer Symbolschrift („o“) ist keine Beschriftung', gleich(n, ['Mietwohnung', 'Eigentum']), n);
  n = namen([k(10), k(40)], [t('X', 10.3, 1), t('Mietwohnung', 13, 10), t('Eigentum', 43, 8)]);
  ok('ein Kreuz im Kästchen auch nicht', gleich(n, ['Mietwohnung', 'Eigentum']), n);
  n = namen([k(10), k(40)], [t('mit', 13, 2), t('Zustellung', 15.5, 7), t('per', 23, 2), t('Post', 25.5, 3), t('ohne', 43, 3.5), t('Zustellung', 47, 7)]);
  ok('Wort für Wort gelieferter Text (Scan) wird zusammengesetzt', gleich(n, ['mit Zustellung per Post', 'ohne Zustellung']), n);
  const eigen = [{ ...k(10), label: 'Von der KI' }, k(40)];
  n = namen(eigen, [t('Hauptwohnsitz', 13, 12), t('Nebenwohnsitz', 43, 12)]);
  ok('eine vorhandene Beschriftung bleibt', gleich(n, ['Von der KI', 'Nebenwohnsitz']), n);
  n = namen([k(20), k(50)], [t('Miete', 13, 5), t('X', 20.3, 1), t('Eigentum', 41, 7), t('x', 50.4, 0.8)]);
  ok('… auch bei Beschriftung links zählt das Kreuz nicht mit', gleich(n, ['Miete', 'Eigentum']), n);
  n = namen([{ type: 'text', x: 20, y: 19, w: 30, h: 2 }, k(55)], [t('Telefon', 10, 8)]);
  ok('über ein Textfeld hinweg gehört kein Text zum Kästchen', gleich(n, ['Telefon', '']), n);
  n = namen([k(40), k(40, 21.3)], [t('Hund', 10, 5), t('Kleintier, auch im Käfig', 10, 27, 21.3)]);
  ok('enge Zeilen: das Kästchen heißt nach seiner Zeile, nicht nach der längeren daneben', gleich(n, ['Hund', 'Kleintier, auch im Käfig']), n);
  n = namen([k(60)], [t('Anzahlung geleistet', 10, 18), t('......................', 29, 30), t('Betrag in Worten', 66, 14)]);
  ok('Punkte bis zum Kästchen verbinden es mit seinem Text', gleich(n, ['Anzahlung geleistet']), n);
  n = namen([k(30), k(40)], [t('Unfallzeugen:', 10, 12), t('Ja', 33, 1.5), t('Nein', 43, 3)]);
  ok('„Ja“ und „Nein“ tragen ihre Frage', gleich(n, ['Unfallzeugen: Ja', 'Unfallzeugen: Nein']), n);
  for (const x of [[10, 50], [10, 40, 70]]) {
    const fragen = ['Sind Sie Raucher', 'Sind Sie schwanger', 'Haben Sie Kinder'].slice(0, x.length);
    n = namen(x.flatMap(a => [k(a, 23), k(a + 9, 23)]), x.flatMap((a, i) => [t(fragen[i] + '?', a, 16), t('ja', a + 3, 1.5, 23), t('nein', a + 12, 3, 23)]));
    ok(`${x.length} Fragen nebeneinander, Ja und Nein darunter: jedes Paar trägt seine eigene`, gleich(n, fragen.flatMap(f => [f + ': ja', f + ': nein'])), n);
  }
  n = namen([k(10)], [t('Hauptwohnsitz', 70, 12, 60)]);
  ok('ohne Text in der Nähe bleibt das Kästchen ohne Namen, statt einen falschen zu bekommen', gleich(n, ['']), n);
}

/* ---------- B · erfundene Formulare ---------- */
let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.log('⊘ B nicht lauffähig: playwright-core fehlt'); console.log(`\n${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0); }
const SW = rgb(0, 0, 0);
const zeichner = (p, f) => {
  const soll = [];
  const T = (s, x, y, size = 10) => { p.drawText(s, { x, y, size, font: f, color: SW }); return x + f.widthOfTextAtSize(s, size); };
  const K = (x, y, s, name) => { p.drawRectangle({ x, y: y - 1, width: s || 10, height: s || 10, borderWidth: 0.8, borderColor: SW }); soll.push({ x: x + (s || 10) / 2, y: y - 1 + (s || 10) / 2, name }); return x + (s || 10); };
  return { T, K, soll };
};
// Jedes Formular: [Name, zeichne(T, K, p, f)], K(x, y, Größe, erwartete Beschriftung)
const FORMULARE = [
  ['Beschriftung rechts, in einer Zeile', (T, K, p) => {
    T('Gemeldet seit:', 50, 760); p.drawLine({ start: { x: 125, y: 758 }, end: { x: 250, y: 758 }, thickness: 0.7 });
    K(300, 760, 10, 'Hauptwohnsitz'); T('Hauptwohnsitz', 315, 760); K(400, 760, 10, 'Nebenwohnsitz'); T('Nebenwohnsitz', 415, 760);
    T('Die Wohnung ist', 50, 720); K(140, 720, 10, 'gemietet'); T('gemietet', 155, 720); K(215, 720, 10, 'mein Eigentum'); T('mein Eigentum', 230, 720); K(320, 720, 10, 'ein Zimmer in einer Gemeinschaft'); T('ein Zimmer in einer Gemeinschaft', 335, 720);
    // gleicher Abstand nach beiden Seiten
    let x = T('Anrede', 50, 680); for (const a of ['Frau', 'Herr', 'keine Angabe']) { x = K(x + 6, 680, 10, a === 'keine Angabe' ? a : a); x = T(a, x + 6, 680); }
  }],
  ['Beschriftung rechts, untereinander, enger Zeilenabstand', (T, K) => {
    ['Kopie des Ausweises', 'Mietvertrag mit allen Anlagen', 'Nachweis über das Einkommen', 'Vollmacht', 'Bescheinigung der Schule'].forEach((s, i) => { K(50, 700 - i * 12, 8, s); T(s, 62, 700 - i * 12, 9); });
    ['Abholung', 'Versand mit der Post', 'Versand an eine andere Anschrift'].forEach((s, i) => { K(320, 700 - i * 12, 8, s); T(s, 332, 700 - i * 12, 9); });
  }],
  ['Beschriftung links', (T, K) => {
    let x = T('Ich bin verheiratet', 50, 760); K(x + 6, 760, 10, 'Ich bin verheiratet'); x = T('Ich habe Kinder', 260, 760); K(x + 6, 760, 10, 'Ich habe Kinder');
    // gleicher Abstand nach beiden Seiten, aber das letzte Kästchen hat rechts nichts
    x = T('Strom', 50, 720); x = K(x + 8, 720, 10, 'Strom'); x = T('Gas', x + 8, 720); x = K(x + 8, 720, 10, 'Gas'); x = T('Wasser', x + 8, 720); K(x + 8, 720, 10, 'Wasser');
    ['Hund', 'Katze', 'Kleintier'].forEach((s, i) => { T(s, 50, 680 - i * 18); K(200, 680 - i * 18, 10, s); });
  }],
  ['Punkte bis zum Kästchen', (T, K) => {
    ['Grundpreis bezahlt', 'Anzahlung geleistet', 'Rest offen'].forEach((s, i) => { let x = T(s, 50, 760 - i * 20); while (x < 380) x = T('.', x + 2, 760 - i * 20); K(390, 760 - i * 20, 10, s); });
  }],
  ['Ja und Nein mit Fragen', (T, K) => {
    T('Unfallzeugen:', 50, 760); K(180, 760, 10, 'Unfallzeugen: Ja'); T('Ja', 195, 760); K(230, 760, 10, 'Unfallzeugen: Nein'); T('Nein', 245, 760);
    T('Waren Sie beim Arzt?', 50, 720); K(50, 704, 10, 'Waren Sie beim Arzt: Ja'); T('Ja', 65, 704); K(110, 704, 10, 'Waren Sie beim Arzt: Nein'); T('Nein', 125, 704);
    T('Sind Sie versichert?', 50, 670); K(50, 654, 10, 'Sind Sie versichert: Ja'); T('Ja', 65, 654); K(110, 654, 10, 'Sind Sie versichert: Nein'); T('Nein', 125, 654);
    let x = T('Raucher?', 50, 610); x = T('Ja', x + 30, 610); K(x + 5, 610, 10, 'Raucher: Ja'); x = T('Nein', x + 45, 610); K(x + 5, 610, 10, 'Raucher: Nein');
  }],
  ['Tabelle mit Spalten Ja und Nein', (T, K) => {
    T('Ja', 400, 780); T('Nein', 455, 780);
    ['Rauchen Sie?', 'Treiben Sie regelmäßig Sport?', 'Nehmen Sie Medikamente ein?'].forEach((s, i) => { const y = 760 - i * 20; T(s, 50, y); K(400, y, 10, s.slice(0, -1) + ': Ja'); K(460, y, 10, s.slice(0, -1) + ': Nein'); });
    // Kästchen links, Text rechts
    T('links', 50, 660, 8); T('rechts', 84, 660, 8);
    ['Schulter', 'Knie'].forEach((s, i) => { const y = 640 - i * 20; K(54, y, 10, s + ': links'); K(90, y, 10, s + ': rechts'); T(s, 115, y); });
  }],
  ['Text in einem Stück, Kästchen in den Lücken', (T, K, p, f) => {
    const s = '      Barzahlung          Überweisung          Lastschrift', vor = a => 50 + f.widthOfTextAtSize(s.slice(0, s.indexOf(a)), 10) - 14; T(s, 50, 760);
    for (const a of ['Barzahlung', 'Überweisung', 'Lastschrift']) K(vor(a), 760, 10, a);
  }],
  ['Kästchen zwischen Textfeldern', (T, K, p) => {
    K(50, 760, 10, 'Sonstiges'); T('Sonstiges:', 65, 760); p.drawLine({ start: { x: 120, y: 758 }, end: { x: 250, y: 758 }, thickness: 0.7 }); K(300, 760, 10, 'weitere Blätter liegen bei'); T('weitere Blätter liegen bei', 315, 760);
    K(50, 730, 10, 'Ich stimme zu'); T('Ich stimme zu', 65, 730); T('Datum:', 300, 730); p.drawLine({ start: { x: 340, y: 728 }, end: { x: 450, y: 728 }, thickness: 0.7 });
  }],
  ['zwei Fragen nebeneinander, Ja und Nein darunter', (T, K) => {
    for (const [x, frage] of [[50, 'Sind Sie Raucher'], [300, 'Sind Sie schwanger']]) { T(frage + '?', x, 760); K(x, 742, 10, frage + ': ja'); T('ja', x + 15, 742); K(x + 50, 742, 10, frage + ': nein'); T('nein', x + 65, 742); }
  }],
  ['Querformat, kleine Kästchen', (T, K) => {
    K(60, 500, 8, 'Montag'); T('Montag', 72, 500, 9); K(130, 500, 8, 'Dienstag'); T('Dienstag', 142, 500, 9); K(210, 500, 8, 'Mittwoch'); T('Mittwoch', 222, 500, 9);
    K(60, 480, 8, 'vormittags'); T('vormittags', 72, 480, 9); K(130, 480, 8, 'nachmittags'); T('nachmittags', 142, 480, 9);
  }, [H, W]],
  ['gedrehte Seite (90°)', (T, K, p, f) => {   // gezeichnet in der ungedrehten Seite, angezeigt quer
    const q = (x, y) => ({ x: y, y: x });       // Anzeige (x, y von unten) → Seite
    for (const [s, x] of [['Neuantrag', 100], ['Verlängerung', 260]]) {
      const a = { x: W - 300, y: x }; p.drawRectangle({ x: a.x - 10, y: a.y, width: 10, height: 10, borderWidth: 0.8, borderColor: SW });
      p.drawText(s, { x: a.x - 1, y: a.y + 15, size: 10, font: f, rotate: degrees(90) }); K.soll.push({ dreh: true, x: a.y + 5, y: a.x - 5, name: s });
    }
  }, [W, H], 90],
];
const bauen = async ([, zeichne, masse, dreh]) => {
  const pdf = await PDFDocument.create(), f = await pdf.embedFont(StandardFonts.Helvetica), p = pdf.addPage(masse || [W, H]);
  const z = zeichner(p, f); z.K.soll = z.soll; if (dreh) p.setRotation(degrees(dreh));
  zeichne(z.T, z.K, p, f);
  const [w, h] = masse || [W, H];
  return { bytes: await pdf.save(), soll: z.soll.map(s => s.dreh ? { name: s.name, x: s.x / h * 100, y: s.y / w * 100 } : { name: s.name, x: s.x / w * 100, y: (h - s.y) / h * 100 }) };
};
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
const srv = await new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => res(s)); });
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
try {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const konsole = []; p.on('pageerror', e => konsole.push(String(e)));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => !!(window.__wfpdf && window.__wfpdf.erkenneDok));
  const erkenne = b64 => p.evaluate(async b64 => {
    const W = window.__wfpdf, bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const [d] = await W.importDateien([new File([bytes], 'Formular.pdf', { type: 'application/pdf' })], null, { still: true });
    d.fields = []; await W.erkenneDok(d, bytes, false, () => {});
    return d.fields.filter(f => f.type === 'check').map(f => ({ label: f.label, seite: f.page, x: f.x + f.w / 2, y: f.y + f.h / 2 }));
  }, Buffer.from(b64).toString('base64'));
  const vergleiche = (soll, ist) => soll.map(s => { const f = ist.find(f => Math.abs(f.x - s.x) < 0.8 && Math.abs(f.y - s.y) < 0.8); return { soll: s.name, ist: f ? f.label : '(nicht gefunden)' }; });
  console.log('B · erfundene Formulare');
  for (const F of FORMULARE) {
    const { bytes, soll } = await bauen(F); const ist = await erkenne(bytes), v = vergleiche(soll, ist), falsch = v.filter(x => x.soll !== x.ist);
    ok(`${F[0]}: ${soll.length} Kästchen heißen richtig`, soll.length > 0 && !falsch.length, falsch);
    ok(`… und keine zwei gleich`, new Set(ist.map(f => f.label)).size === ist.length, ist.map(f => f.label));
  }
  console.log('C · das Beispiel-Amtsformular der App');
  const am = (await erkenne(fs.readFileSync(path.join(WURZEL, 'beispiele/Beispiel-Amtsformular-Bewohnerparkausweis.pdf')))).filter(f => f.seite === 0).sort((a, b) => Math.abs(a.y - b.y) > 0.5 ? a.y - b.y : a.x - b.x).map(f => f.label);
  ok('jedes Kästchen trägt den Text rechts daneben', JSON.stringify(am.map(s => s.slice(0, 24))) === JSON.stringify(['Hauptwohnsitz', 'Nebenwohnsitz', 'auf mich zugelassen', 'ein Firmenwagen', 'geleast / gemietet', 'Kopie der Zulassungsbesch', 'Kopie des Personalausweis', 'Nachweis der privaten Nutz'].map(s => s.slice(0, 24))), am);
  ok('keine Fehler in der Konsole', konsole.length === 0, konsole);
} catch (e) { rot++; console.log('  ✗ ROT: Abbruch → ' + (e && e.message || e)); } finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
