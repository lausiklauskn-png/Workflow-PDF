/* Gegenprobe zu tests/arbeitsstand-pruefung.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter
   Zeile umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', E = 'assets/eingang.js';
const FAELLE = [
  { name: 'Übersetzungen und Teile von außen bleiben ohne Prüfung', datei: A, a: ".includes(d.quelle) && !kamVonAussen(d);", e: '.includes(d.quelle);', trifft: /A: / },
  { name: 'die fremde Datei bestimmt, ob sie von außen kommt', datei: A, a: 'd.vonAussen = true; ', e: '', trifft: /A: |C: / },
  { name: 'eigene Übersetzungen werden mitgeprüft', datei: A, a: 'const eigeneAusgabe = d => [', e: 'const eigeneAusgabe = d => false && [', trifft: /B: / },
  { name: 'die Erklärung zur Übersetzung fehlt', datei: A, a: "d.quelle === 'uebersetzung' && arten.includes('PDF-VERSTECKTER-TEXT')", e: 'false', trifft: /A: … der Bericht erklärt/ },
  { name: 'Einträge werden nicht gelesen', datei: A, a: '      await felderPruefen(id, r);\n', e: '', trifft: /C: / },
  { name: 'Feldnamen werden nicht gelesen', datei: A, a: 'flatMap(f => [f.label, f.value])', e: 'flatMap(f => [f.value])', trifft: /im Feldnamen/ },
  { name: 'verteilte Anweisungen fallen nicht auf', datei: E, a: " + '\\n\\n' + werte.join(' ')", e: '', trifft: /drei Felder/ },
  { name: 'der mitgebrachte Seitentext zählt nicht', datei: A, a: '...(d.pages || []).map(p => p && p.text), ', e: '', trifft: /mitgebrachten Seitentext/ },
  { name: 'Name und Bildbeschreibung zählen nicht', datei: A, a: '[d.name, d.bild && d.bild.eigen, d.bild && d.bild.modell, ', e: '[', trifft: /im Namen|Bildbeschreibung/ },
  { name: 'misslungenes Lesen gilt als sauber', datei: A, a: "if (f.fehler) { if (r.stand === 'sauber') r.stand = 'ungeprueft';", e: 'if (f.fehler) {', trifft: /nicht prüfen/ },
  { name: 'das Bild im Feld wird verschwiegen', datei: A, a: "(bilder ? ' Bilder", e: "(false ? ' Bilder", trifft: /ungeprüfte Bild/ },
  { name: 'alte Befunde aus dem Eingang bleiben', datei: A, a: '(kamVonAussen(d) && !d.pruefung.felder &&', e: '(false &&', trifft: /E: ein älterer/ },
  { name: 'die Erneuerung hört nicht auf', datei: A, a: 'r.felder = true; ', e: '', trifft: /D: harmlose|danach nicht noch/ },
  { name: 'eigene Einträge werden gemeldet', datei: A, a: 'if (!d || !kamVonAussen(d) || !r.art) return;', e: 'if (!d || !r.art) return;', trifft: /eigene Einträge/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Skripte kopieren, die großen Ordner nur verlinken */
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-arbeitsstand-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = k => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/arbeitsstand-pruefung.mjs')], { env: { ...process.env, WURZEL: k }, timeout: 300000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const rote = (await lauf(k)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
