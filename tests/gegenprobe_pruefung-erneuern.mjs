/* Gegenprobe zu tests/pruefung-erneuern.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter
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
  { name: 'KERN_STAND passt nicht zum Prüfkern', datei: E, a: 'const KERN_STAND = 3;', e: 'const KERN_STAND = 2;', trifft: /A: KERN_STAND|nach dem Neuladen läuft/ },
  { name: 'der Stand steht nicht am Befund', datei: E, a: 'kern: A.REGELSTAND || 1, ', e: '', trifft: /B: .*(einmal erneuert|nichts mehr)/ },
  { name: 'alte Befunde werden nicht erneuert', datei: A, a: 'if (pruefungAlt(akt()) && !PRUEF.erneuert.has(d.id) && n <= AUTO_PRUEF_MAX) {', e: 'if (false) {', trifft: /B: beim Öffnen einmal erneuert/ },
  { name: 'große Dokumente werden von selbst neu geprüft', datei: A, a: 'if (pruefungAlt(akt()) && !PRUEF.erneuert.has(d.id) && n <= AUTO_PRUEF_MAX) {', e: 'if (pruefungAlt(akt()) && !PRUEF.erneuert.has(d.id)) {', trifft: /E: 61 Seiten/ },
  { name: 'bei jedem Öffnen ein neuer Versuch', datei: A, a: '      PRUEF.erneuert.add(d.id);\n', e: '', trifft: /je Sitzung nur ein Versuch/ },
  { name: 'eine Prüfung, die nicht lief, ersetzt den alten Befund', datei: A, a: "if (vorher && r.stand === 'ungeprueft' && (!r.art || vorher.stand !== 'ungeprueft') && !(r.felderOffen && vorher.stand === 'sauber')) {", e: 'if (false) {', trifft: /D: die Prüfung lief nicht/ },
  { name: 'eine halbe Prüfung ersetzt die alte Warnung', datei: A, a: "(!r.art || vorher.stand !== 'ungeprueft')", e: '!r.art', trifft: /D: nicht ganz geprüft/ },
  { name: 'das Warnfenster geht für den bekannten Fund noch einmal auf', datei: A, a: "r.stand === 'warnung' && !bekannt &&", e: "r.stand === 'warnung' &&", trifft: /kein zweites Fenster/ },
  { name: 'ein Fund neuer Art bleibt still', datei: A, a: 'const bekannt = vorher && r.funde.every(f => (vorher.funde || []).some(v => v.kennung === f.kennung));', e: 'const bekannt = vorher;', trifft: /ANDERE Art Fund/ },
  { name: 'kein „Neu prüfen“ im Prüfbericht', datei: A, a: `\${pruefungAlt(d) || pruefungUeberholt(d) ? '<button class="knopf" data-neu-pruefen>↻ Neu prüfen</button>' : ''}`, e: '', trifft: /bietet „↻ Neu prüfen“/ },
  { name: 'Abbrechen behauptet „noch nicht geprüft“', datei: A, a: "(S.docs.find(x => x.id === id) || {}).pruefung ? 'Prüfung abgebrochen – der bisherige Befund bleibt.' : ", e: '', trifft: /E: Abbrechen/ },
  { name: 'auch Fotos ohne Original werden erneuert', datei: A, a: "d.pruefung.art === 'pdf' && ", e: '', trifft: /F: Foto/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Skripte kopieren, die großen Ordner nur verlinken */
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-erneuern-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = k => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/pruefung-erneuern.mjs')], { env: { ...process.env, WURZEL: k }, timeout: 300000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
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
