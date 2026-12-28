/* Gegenprobe zu tests/arbeitsstand-pruefung.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter
   Zeile umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', E = 'assets/eingang.js', D = 'assets/stand.js';
const FAELLE = [
  { name: 'Übersetzungen und Teile von außen bleiben ohne Prüfung', datei: A, a: ".includes(d.quelle) && !kamVonAussen(d);", e: '.includes(d.quelle);', trifft: /A: / },
  { name: 'die fremde Datei bestimmt, ob sie von außen kommt', datei: A, a: '        d.vonAussen = true; ', e: '        ', trifft: /A: |C: / },
  { name: 'eigene Übersetzungen werden mitgeprüft', datei: A, a: 'const eigeneAusgabe = d => [', e: 'const eigeneAusgabe = d => false && [', trifft: /B: / },
  { name: 'die Erklärung zur Übersetzung fehlt', datei: A, a: "d.quelle === 'uebersetzung' && arten.includes('PDF-VERSTECKTER-TEXT')", e: 'false', trifft: /A: … der Bericht erklärt/ },
  { name: 'Einträge werden nicht gelesen', datei: A, a: '      await felderPruefen(id, r);\n', e: '', trifft: /C: / },
  { name: 'Feldnamen werden nicht gelesen', datei: D, a: "nimm(plain(f) ? [f.label, f.value] : f)", e: "nimm(plain(f) ? [f.value] : f)", auch: [["teil('label').join(' '), ", ''], ["{ pruefung: null }", "{ pruefung: null, fields: (d.fields || []).map(f => f.value) }"]], trifft: /im Feldnamen/ },
  { name: 'über Einträge verteilte Anweisungen fallen nicht auf', datei: D, a: ", teil('value').join(' '));", e: ');', trifft: /drei Felder/ },
  { name: 'über Feldnamen verteilte Anweisungen fallen nicht auf', datei: D, a: "teil('label').join(' '), ", e: '', trifft: /nur über Feldnamen/ },
  { name: 'nur Name, Feldnamen und Einträge zählen', datei: D, a: 'zeilen: zeilen.concat(rest)', e: 'zeilen: zeilen', trifft: /mitgebrachten Seitentext|Bildbeschreibung|Briefkopf/ },
  { name: 'misslungenes Lesen gilt als sauber', datei: A, a: "if (f.fehler) { if (r.stand === 'sauber') r.stand = 'ungeprueft';", e: 'if (f.fehler) {', trifft: /nicht prüfen/ },
  { name: 'ein altes „sauber“ übersteht misslungenes Lesen', datei: A, a: " && !(r.felderOffen && vorher.stand === 'sauber')", e: '', trifft: /F: ein altes/ },
  { name: 'das Bild im Feld wird verschwiegen', datei: A, a: "(z.bilder ? ' Bilder", e: "(false ? ' Bilder", trifft: /ungeprüfte Bild/ },
  { name: 'alte Befunde aus dem Eingang bleiben', datei: A, a: '(kamVonAussen(d) && !d.pruefung.felder)', e: 'false', trifft: /E: ein älterer/ },
  { name: 'die Erneuerung hört nicht auf', datei: A, a: 'r.felder = true; ', e: '', trifft: /D: harmlose|danach nicht noch/ },
  { name: 'eigene Einträge werden gemeldet', datei: A, a: 'if (!d || !kamVonAussen(d) || !r.art) return;', e: 'if (!d || !r.art) return;', trifft: /eigene Einträge/ },
  { name: 'Steuerzeichen gehen an den Prüfkern', datei: E, a: "roh.replace(STEUER, ' ')", e: 'roh', trifft: /F: U\+0001/ },
  { name: 'Zeichen mitten im Wort trennen es', datei: E, a: "(ohne !== roh ? '\\n\\n' + ohne : '')", e: "''", trifft: /F: (Steuerzeichen|unsichtbare Zeichen) mitten/ },
  { name: 'die fremde Datei bestimmt den Anfang', datei: E, a: "'Angaben aus dem Arbeitsstand\\n\\n' + ", e: '', trifft: /F: Anfang wie/ },
  { name: 'nicht als Text gelesen gilt als gelesen', datei: E, a: "r.art !== 'text' || ", e: '', trifft: /nicht als Text, ist das ein Fehler/ },
  { name: 'alles mit „data:“ gilt als Bild', datei: D, a: "const m = typeof v === 'string' &&", e: "if (/^data:/.test(v)) return true; const m = typeof v === 'string' &&", trifft: /F: „data/ },
  { name: 'Text in Listen und Objekten fällt weg', datei: D, a: "if (typeof x === 'object') { for (const k of Object.keys(x)) blaetter(x[k], aus); return aus; }", e: "if (typeof x === 'object') return aus;", trifft: /F: Eintrag als Liste|H: falsche Formen/ },
  { name: 'ein laufender Befund trifft das ersetzte Dokument', datei: A, a: 'const andere = () => (PRUEF.ersetzt.get(id) || 0) !== ersetzt;', e: 'const andere = () => false;', trifft: /G: .*alten Befund nicht/ },
  { name: 'das offene neue Dokument bleibt ungeprüft', datei: A, a: ' if (S.doc && S.doc.id === id) autoPruefen(S.doc); };', e: ' };', trifft: /G: .*ohne weiteren Tipp/ },
  { name: 'Arbeitsstände werden ungeordnet gespeichert', datei: A, a: 'const d = await standOrdnen(j.doc, bytes);', e: 'const d = j.doc;', trifft: /H: / },
  { name: 'die Seiten kommen nicht aus der PDF', datei: A, a: 'if (seitenNeu || bildNeu) {', e: 'if (false) {', trifft: /H: / },
  { name: 'eine fremde Kennung zeigt auf ein fremdes Original', datei: D, a: 'if (!idFremdGut(d.id)) d.id = uid();', e: 'if (!idGut(d.id)) d.id = uid();', trifft: /H: eine fremde Kennung/ },
  { name: 'ein beschädigtes Dokument nimmt die Bibliothek mit', datei: A, a: 'S.kaputt = alle.filter(WFP.Stand.schaden);', e: 'S.kaputt = [];', auch: [['try { return karte(d, fund); } catch (e) {', 'if (1) return karte(d, fund); { const e = 0;']], trifft: /H: beschädigte/ },
  { name: 'beschädigte Dokumente verschwinden still', datei: A, a: "    if (!liste.length) { if (k) k.remove(); return; }", e: '    return;', trifft: /mit Namen genannt/ },
  { name: 'eine Karte, die wirft, nimmt die anderen mit', datei: A, a: 'try { return karte(d, fund); } catch (e) {', e: 'if (1) return karte(d, fund); { const e = 0;', trifft: /H: eine Karte/ },
  { name: 'Reparieren vergisst, dass es fremd ist', datei: A, a: 'n.vonAussen = true; ', e: '', trifft: /repariert gilt als von außen/ },
  { name: 'die alte unbrauchbare Kennung bleibt', datei: A, a: "if (n.id !== d.id) { await DB.del('docs', d.id); await DB.del('files', d.id); }", e: '', trifft: /H: .*(unbrauchbarer Kennung|holt alle zurück)/ },
  { name: 'die HTML-Ausgabe glaubt der Lage', datei: 'assets/html-export.js', a: 'const z = v => Number(v) || 0,', e: 'const z = v => v,', trifft: /HTML-Ausgabe/ },
  { name: 'die HTML-Ausgabe glaubt der Unterschrift', datei: 'assets/html-export.js', a: 'base64,[A-Za-z0-9+/=]+$/', e: 'base64,/', trifft: /HTML-Ausgabe/ },
  { name: 'fehlende Listen gelten als Schaden', datei: D, a: '[d.pages, d.fields].some(l => l != null && !(', e: '[d.pages, d.fields].some(l => !(', trifft: /J: Dokumente ohne/ },
  { name: 'fehlende Seiten bleiben leer', datei: A, a: 'null : (await ganzesDok(d, b)).pages;', e: 'null : null;', trifft: /J: … und lassen sich öffnen/ },
  { name: 'Unpassendes verschwindet wieder', datei: D, a: 'd.beiseite = b; delete d[k];', e: 'delete d[k];', trifft: /J: unpassende/ },
  { name: 'das Beiseitelegen wird nicht gesagt', datei: A, a: 'if (beiseite.length) _beiseite.add(d);', e: '', trifft: /J: … es wird gesagt/ },
  { name: 'die zweite unpassende Angabe ersetzt die erste', datei: D, a: 'b[namen.find(n => b[n] === undefined) || namen[4]] = d[k];', e: 'b[k] = d[k];', trifft: /J: kommt dieselbe Angabe/ },
  { name: 'Beiseitegelegtes wächst ohne Grenze', datei: D, a: '[2, 3, 4, 5].map(', e: '[2, 3, 4, 5, 6, 7, 8, 9].map(', trifft: /mehr als fünf/ },
  { name: 'die Ausgabe holt fehlende Seiten nicht', datei: A, a: "|| opt.ohneOriginal))) await ganzesDok(doc, bytes); else", e: "|| opt.ohneOriginal))) ; else", trifft: /K: (Ausgabe|Ordner|Teilen|lassen sich)/ },
  { name: 'Seiten werden nicht nachgetragen', datei: A, a: 'zeichneBibliothek(); seitenNachtragen();', e: 'zeichneBibliothek();', trifft: /K: fehlende Seiten werden/ },
  { name: 'unlesbare Seiten gelten als leer', datei: A, a: "throw new Error('Die Seiten von", e: "return d; new Error('Die Seiten von", trifft: /K: lassen sich die Seiten/ },
  { name: 'Einträge ohne Seite fehlen still', datei: 'assets/export.js', a: 'if (s) hinweise.push(s.trim());', e: '', trifft: /K: ein Eintrag auf einer Seite/ },
  { name: '„Felder erkennen“ nimmt den rohen Datensatz', datei: A, a: "        await ganzesDok(d, b);   // aus der Datenbank", e: "        // aus der Datenbank", trifft: /K: „Felder erkennen“/ },
  { name: 'ein Teil verliert die Herkunft', datei: A, a: 'if (kamVonAussen(d)) nd.vonAussen = true;', e: '', trifft: /I: / },
];
const paare = f => [[f.a, f.e], ...(f.auch || [])];
const lebt = f => { const t = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8'); return paare(f).every(([a]) => t.split(a).length === 2); };
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Skripte kopieren, die großen Ordner nur verlinken */
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-arbeitsstand-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = k => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/arbeitsstand-pruefung.mjs')], { env: { ...process.env, WURZEL: k }, timeout: 300000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || process.env.NUR_FALL.split('|').some(n => f.name.includes(n)));   // mehrere mit |
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, paare(f).reduce((t, [a, e]) => t.replace(a, () => e), heil));
    const rote = (await lauf(k)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
