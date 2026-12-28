/* Gegenprobe zu tests/kennung.mjs: je Fall EIN Fehler in einer Wegwerf-Kopie. NUR_ANKER=1 · NUR_FALL="…". Nicht in npm test. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), M2 = 'sbkim/02_spore.js';
const FAELLE = [
  { name: 'eine gesunde Visitenkarte wird neu unterschrieben', a: 'if (samePublicKey(row.publicKey, spore.publicKey)) return spore;', e: '', trifft: /dieselbe Kennung, dieselbe Unterschrift|Byte für Byte/ },
  { name: 'eine unpassende Visitenkarte bleibt liegen', a: 'return await matchSporeToKey(slotKey, stored.sporeJson);', e: 'return stored.sporeJson;', trifft: /B: eine Visitenkarte/ },
  { name: 'beim Heilen bleibt die fremde Kennung stehen', a: 'unsigned.id = identity.nodeId;', e: '', trifft: /B: eine Visitenkarte/ },
  { name: 'zwei Fenster legen zwei Kennungen an', a: 'function (there) { return there ? undefined : row; }', e: 'function () { return row; }', trifft: /C: zwei Fenster/ },
  { name: 'die Schublade heißt anders', datei: 'assets/sbkim-init.js', a: 'dbSuffix: "workflowpdf",', e: 'dbSuffix: "workflowpdf2",', trifft: /A: |läuft durch/ }
];
const lebt = f => fs.readFileSync(path.join(WURZEL, f.datei || M2), 'utf8').split(f.a).length === 2; let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) { for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0); }
const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-kennung-')); for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); }
const lauf = () => spawnSync('node', [path.join(k, 'tests/kennung.mjs')], { env: { ...process.env, WURZEL: k }, encoding: 'utf8', timeout: 240000 });
try {
  const b = lauf(); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + String(b.stdout).slice(-1200)); process.exit(2); }
  for (const f of FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL))) { if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei || M2), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e)); const rote = String(lauf().stdout).split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); } else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); } else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); } }
} finally { fs.rmSync(k, { recursive: true, force: true }); }
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`); process.exit(durch || falsch || tot ? 1 : 0);
