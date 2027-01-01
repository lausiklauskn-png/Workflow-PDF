/* Gegenprobe zu tests/kaestchen.mjs, tests/scan-textebene.mjs und dem ersten Zug in tests/feldschrift.mjs (Kern 1.2.27): baut in einer
   WEGWERF-KOPIE je einen Fehler ein; die Probe muss mit einer passenden roten Zeile umfallen. NUR_ANKER=1 prüft nur die Anker,
   NUR_FALL="…" fährt nur passende Fälle. Nicht in npm test (dauert); Aufruf: node tests/gegenprobe_kaestchen.mjs */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const E = 'assets/erkennung.js', A = 'assets/app.js', S = 'assets/scanner.js', K = 'kaestchen', T = 'scan-textebene', F = 'feldschrift';
const FAELLE = [
  { name: 'KASTEN: immer die linke Seite (Stand bis 1.2.26)', probe: K, datei: E, anker: 'const wahl = seite === \'links\' ? u.l : u.r;', ersatz: 'const wahl = u.l;', trifft: /Beschriftung rechts, in einer Zeile|Amtsformular|rechts daneben/ },
  { name: 'KASTEN: immer die rechte Seite', probe: K, datei: E, anker: 'const wahl = seite === \'links\' ? u.l : u.r;', ersatz: 'const wahl = u.r;', trifft: /Beschriftung links/ },
  { name: 'KASTEN: über Textfelder hinweg gegriffen', probe: K, datei: E, anker: 'if (andere.some(o => o.y < mitteY(k) && o.y + o.h > mitteY(k) - 0.3 && mitteX(o) > a && mitteX(o) < b && o.w < 90)) continue;', ersatz: '', trifft: /über ein Textfeld/ },
  { name: 'KASTEN: die Nachbarzeile zählt wie die eigene', probe: K, datei: E, anker: 'rang = Math.max(0, d) + 25 * schief;', ersatz: 'rang = Math.max(0, d);', trifft: /enge Zeilen/ },
  { name: 'KASTEN: Punkte überbrücken nicht', probe: K, datei: E, anker: 'd = Math.min(d, Math.max(0, k.x - rechtsVon(p)));', ersatz: '{}', trifft: /Punkte/ },
  { name: 'KASTEN: Stück über Kästchen wird nicht geteilt', probe: K, datei: E, anker: 'if (!drin.length) return [t];', ersatz: 'return [t];', trifft: /geteilt|Leerzeichen|einem Stück/ },
  { name: 'KASTEN: Kreuz im Kästchen gilt als Text', probe: K, datei: E, anker: 'if (!imKasten(s)) roh.push(s);', ersatz: 'roh.push(s);', trifft: /Kreuz|Symbolschrift/ },
  { name: 'KASTEN: Wörter werden nicht zusammengesetzt', probe: K, datei: E, anker: 'if (v) { v.str += ', ersatz: 'if (false) { v.str += ', trifft: /Wort für Wort/ },
  { name: 'KASTEN: Spalten einer Tabelle ohne Überschrift', probe: K, datei: E, anker: "kopf = spalte(k), frage", ersatz: "kopf = '', frage", trifft: /Tabelle/ },
  { name: 'KASTEN: zwei Fragen nebeneinander, die linke gewinnt', probe: K, datei: E, anker: '(d < best.d + 0.5 && t.x > best.x)', ersatz: 'false', trifft: /nebeneinander/ },
  { name: 'KASTEN: „Ja“ ohne Frage', probe: K, datei: E, anker: "if (fr && fr !== text) text = fr.slice(0, 52) + ': ' + text; }", ersatz: '}', trifft: /tragen ihre Frage/ },
  { name: 'ZUG: Feld nach dem Neuzeichnen nicht neu gesucht', probe: F, datei: A, anker: 'if (!el.isConnected) { el = document.querySelector(`.feld[data-id="${f.id}"]`); if (!el) return; markiere(); }', ersatz: '', trifft: /der erste Zug|Abbruch/ },
  { name: 'SCAN: Zeile am Stück (Stand bis 1.2.26)', probe: T, datei: S, anker: 'if (!z.worte || t !== z.text) {', ersatz: 'if (true) {', trifft: /liegt auf sichtbarer Schrift|an ihrer Stelle/ }
  // BENANNT: „zuSehen“ (nichts schreiben, wo im fertigen Bild nichts zu sehen ist) hat keinen Fall. Auf dem gestellten Foto liest
  // Tesseract die blasse Strichellinie nicht als Text; gemessen ist der Riegel am Foto des Erklärvideos (Fund „llll ill“ → kein Fund).
];

let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const nur = process.env.NUR_FALL, kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-kaestchen-'));
const kopieren = () => { fs.rmSync(kopie, { recursive: true, force: true }); fs.mkdirSync(kopie);
  for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(kopie, e), { recursive: true });
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(kopie, 'node_modules')); };
const lauf = probe => spawnSync('node', [path.join(kopie, 'tests', probe + '.mjs')], { env: { ...process.env }, encoding: 'utf8', timeout: 600000 });
const einmal = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.anker).length === 2;
if (process.env.NUR_ANKER) { for (const f of FAELLE) if (!einmal(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0); }
const faelle = FAELLE.filter(f => !nur || f.name.includes(nur));
kopieren();
for (const p of new Set(faelle.map(f => f.probe))) { const r = lauf(p); if (r.status !== 0) { console.log(`Ausgangslage ${p} ist schon rot — Gegenprobe misst nichts.\n` + (r.stdout || '').slice(-1500) + (r.stderr || '').slice(-500)); process.exit(2); } }
for (const f of faelle) {
  if (!einmal(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  kopieren(); const d = path.join(kopie, f.datei); fs.writeFileSync(d, fs.readFileSync(d, 'utf8').replace(f.anker, () => f.ersatz));
  const rote = (lauf(f.probe).stdout || '').split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
}
fs.rmSync(kopie, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
