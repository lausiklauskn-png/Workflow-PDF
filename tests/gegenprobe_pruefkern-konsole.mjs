/* Gegenprobe zu tests/pruefkern-konsole.mjs: in einer WEGWERF-KOPIE je ein Fehler; jeder muss die Probe mit passender roter Zeile umwerfen.
   NUR_ANKER=1 prüft nur die Anker. Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Der Prüfkern aus 1.2.2 (main dff5a88c) — noch ohne debug_file für den Worker.
const ALT = 'dff5a88c7d5f6bf515c74608373267226c476ba8';
const FAELLE = [
  { name: 'alter Prüfkern (1.2.2, ohne debug_file)', datei: 'assets/pruefer-anhang.js', alt: ALT, trifft: /A: der Worker des Prüfkerns/ },
];
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const altInhalt = f => { try { return execFileSync('git', ['-C', WURZEL, 'show', f.alt + ':' + f.datei]); } catch (_) { return null; } };
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) { const a = altInhalt(f); if (!a || a.equals(fs.readFileSync(path.join(WURZEL, f.datei)))) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-pruefkern-konsole-'));
const kopieren = () => { fs.rmSync(kopie, { recursive: true, force: true }); fs.mkdirSync(kopie);
  for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(kopie, e), { recursive: true });
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(kopie, 'node_modules')); };
const lauf = () => spawnSync('node', [path.join(kopie, 'tests/pruefkern-konsole.mjs')], { env: { ...process.env, WURZEL: kopie }, encoding: 'utf8', timeout: 900000 });
kopieren();
const b = lauf(); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + (b.stdout || '').slice(-1500)); process.exit(2); }
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  kopieren();
  const a = altInhalt(f);
  if (!a || a.equals(fs.readFileSync(path.join(kopie, f.datei)))) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  fs.writeFileSync(path.join(kopie, f.datei), a);
  const r = lauf(); const rote = (r.stdout || '').split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
}
fs.rmSync(kopie, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
