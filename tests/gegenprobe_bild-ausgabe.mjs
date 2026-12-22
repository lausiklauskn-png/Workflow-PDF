/* Gegenprobe zu tests/bild-ausgabe.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', B = 'assets/seitenbild.js', N = 'assets/pdf-rein-anschluss.js', D = 'assets/db.js';
const FAELLE = [
  { name: 'A: jede Seite wird wieder JPEG', datei: B, a: 'if (!a || a.flaeche > 0.5) return jpeg(c);', e: 'return jpeg(c);', trifft: /A: Schrift auf Weiß/ },
  { name: 'A: fast Weißes wird weiß', datei: B, a: 'v === 255 ? 15 : Math.min(14, Math.round(v / 17))', e: 'Math.round(v / 17)', trifft: /A: etwas fast Weißes/ },
  { name: 'A: auch Getöntes in 16 Stufen', datei: B, a: 'if (!a.flaeche) return', e: 'if (true) return', trifft: /A: getönte Flächen/ },
  { name: 'A: ein Foto wird verlustfrei abgelegt', datei: B, a: 'a.flaeche > 0.5', e: 'a.flaeche > 2', trifft: /A: ein graues Foto/, dazu: [B, 'return g.bytes.length <= j.bytes.length ? g : j;', 'return g;'] },
  { name: 'A: Farbe wird übersehen', datei: B, a: '{ farbig[(y >> 4) * sp + (x >> 4)] = 1; bunt = true; }', e: '{ /* */ }', trifft: /A: Farbe bleibt Farbe/ },
  { name: 'A: bei Farbe wird die ganze Seite JPEG', datei: B, a: 'FARBE_MAX = 0.35', e: 'FARBE_MAX = 0', trifft: /A: farbiger Briefkopf/ },
  { name: 'A: die farbigen Streifen sitzen falsch', datei: B, a: 'y: h - (s.y + s.t) / b.hoehe * h', e: 'y: h - s.y / b.hoehe * h', trifft: /A: farbiger Briefkopf|A: Farbe bleibt/ },
  { name: 'A: die Streifen fehlen', datei: B, a: 'for (const s of b.stuecke || [])', e: 'for (const s of [])', trifft: /A: farbiger Briefkopf|A: Farbe bleibt/ },
  { name: 'A: auch eine ganz bunte Seite wird zerlegt', datei: B, a: 'FARBE_MAX = 0.35', e: 'FARBE_MAX = 9', trifft: /A: Farbe auf der ganzen/ },
  { name: 'A: ohne Packer bricht es ab', datei: B, a: "if (typeof CompressionStream === 'function') a =", e: 'a =', trifft: /läuft durch|kann das Gerät nicht packen/ },
  { name: 'C: alle Seiten werden Bild', datei: A, a: 'const bleibt = alle ? await bleibendeSeiten(doc, bytes) : new Set();', e: 'const bleibt = new Set();', trifft: /C: nur die betroffenen Seiten/ },
  { name: 'C: jede Seite gilt als sauber', datei: N, a: 'if (R.istSauber(await z.save())) gut.add(i);', e: 'await z.save(); gut.add(i);', dazu: [A, 'return WFP.PdfRein.grundVon(r.bytes) ?', 'return false ?'], trifft: /C: nur die betroffenen Seiten|C: … das fremde Bild/ },
  { name: 'C: Formularkästchen zählen nicht', datei: N, a: "=== '/Widget'; })) continue;", e: "=== '/Widget'; })) { /* weiter */ }", trifft: /C: eine Seite mit Formularkästchen/ },
  { name: 'C: Ebenen zählen nicht', datei: N, a: "if (q.isEncrypted || q.catalog.get(N('OCProperties'))) return leer;", e: '', trifft: /C: im Zweifel alles/ },
  { name: 'C: jeder Grund gilt als einzeln prüfbar', datei: N, a: 'if (!da || !EINZELN.includes(grund)) return leer;', e: '', trifft: /C: im Zweifel alles/ },
  { name: 'C: auch bei einer Übersetzung bleiben Seiten', datei: A, a: 'if (doc.uebersetzung) return new Set();', e: '', trifft: /C: im Zweifel alles/ },
  { name: 'C: Deckfelder zählen nicht', datei: A, a: '&& !doc.fields.some(f => f.page === n && f.decken)', e: '', trifft: /C: eine Seite mit geändertem/ },
  { name: 'C: die Reihenfolge geht verloren', datei: A, a: 'kopien[nummern.indexOf(n)]', e: 'kopien[nummern.length - 1 - nummern.indexOf(n)]', trifft: /C: nur die betroffenen Seiten/ },
  { name: 'D: beim Teilen steht keine Größe', datei: A, a: 'if (mitRest.length) groesseZeigen(', e: 'if (false) groesseZeigen(', trifft: /D: beim Teilen/ },
  { name: 'D: die Größe gilt nur für die Probeseiten', datei: A, a: 's / probe.length * dran.length', e: 's', trifft: /D: beim Teilen|D: bei viel Umfang/ },
  { name: 'D: nie ein Wort zur E-Mail', datei: A, a: 'g > 20 * 1048576', e: 'false', trifft: /D: bei viel Umfang/ },
  { name: 'E: keine Grenze', datei: D, a: 'if (n > window.WFP.maxDatei) throw', e: 'if (false) throw', trifft: /E: einlesen/ },
  { name: 'E: erst lesen, dann fragen', datei: A, a: 'WFP.dateiPasst(f.size);', e: '', trifft: /E: einlesen/ },
  { name: 'E: beim Anhängen steht die rohe Meldung', datei: A, a: "satz === WFP.zuGross ? '⚠️ ' + satz : '⚠️ Anhängen fehlgeschlagen: ' + satz", e: "'⚠️ Anhängen fehlgeschlagen: ' + e.name", trifft: /E: Seite anhängen/ },
  { name: 'E: die Meldung der Ablage bleibt englisch', datei: D, a: 'e.zuGross || /too large|maximum .*size/i.test(String(e.message || e))', e: 'e.zuGross', trifft: /E: meldet erst die Ablage/ },
  { name: 'E: eine Datei ohne Dokument bleibt liegen', datei: A, a: "if (!schonDa) { try { await DB.del('files', d.id); } catch (_) {} } throw e;", e: 'throw e;', trifft: /E: ist der Speicher mitten/ },
  { name: 'E: die Datei eines vorhandenen Dokuments geht mit', datei: A, a: "const schonDa = !!await DB.get('docs', d.id);", e: 'const schonDa = false;', trifft: /nie weggeräumt/ },
  { name: 'E: der Satz ist nicht übersetzt', datei: 'assets/sprache-texte.js', a: '  "Die Datei ist zu groß für diese App, höchstens rund 130 MB. Teile sie vorher auf.": "Файл', e: '  "weg": "Файл', dazu: ['assets/sprache-texte.js', '  "⚠️ Die Datei ist zu groß für diese App, höchstens rund 130 MB. Teile sie vorher auf.": "⚠️ Файл', '  "weg2": "⚠️ Файл'], trifft: /E: der Satz steht in allen/ },
];
// dazu = [Datei, alt, neu]: ein zweiter Riegel, der den ersten sonst deckt
const oft = (d, a) => fs.readFileSync(path.join(WURZEL, d), 'utf8').split(a).length - 1, zahl = f => f.dazu && oft(f.dazu[0], f.dazu[1]) !== 1 ? 0 : oft(f.datei, f.a);
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-bild-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/bild-ausgabe.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.split('\n').filter(l => l.includes('ROT')).join('\n').slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const z2 = f.dazu && path.join(k, f.dazu[0]), heil2 = z2 && fs.readFileSync(z2, 'utf8'); if (z2) fs.writeFileSync(z2, heil2.replace(f.dazu[1], () => f.dazu[2]));
    const rote = (await lauf(k, f.name[0])).aus.split('\n').filter(l => l.includes('✗ ROT')); if (z2) fs.writeFileSync(z2, heil2); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
