#!/usr/bin/env node
// Lesekern „Seiten putzen“ + PaddleOCR aus Workflow-PDF-Pro (native/lesekern/) — der GANZE Ordner byte-gleich in assets/lesekern/.
//   node tools/lesekern-uebernehmen.mjs <Pfad zu Workflow-PDF-Pro> <Commit>   kopiert und schreibt lesekern-herkunft.json
// Nie in der Kopie ändern; Änderungen nur in Workflow-PDF-Pro (dort tools/native/lesekern-pins.mjs --schreiben), dann hier neu übernehmen.
// Prüfen: tests/herkunft.mjs (in npm test).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const [quelle, commit] = process.argv.slice(2);
if (!quelle || !/^[0-9a-f]{40}$/.test(commit || '')) { console.error('Aufruf: node tools/lesekern-uebernehmen.mjs <Pfad zu Workflow-PDF-Pro> <Commit (40 Zeichen)>'); process.exit(2); }
const von = join(quelle, 'native/lesekern'), nach = join(WURZEL, 'assets/lesekern');
rmSync(nach, { recursive: true, force: true });
const dateien = {};
(function gehe(rel) {
  for (const n of readdirSync(join(von, rel)).sort()) {
    const r = rel ? rel + '/' + n : n;
    if (statSync(join(von, r)).isDirectory()) { mkdirSync(join(nach, r), { recursive: true }); gehe(r); continue; }
    mkdirSync(dirname(join(nach, r)), { recursive: true }); copyFileSync(join(von, r), join(nach, r));
    const b = readFileSync(join(nach, r)); dateien[r] = { sha256: createHash('sha256').update(b).digest('hex'), bytes: b.length };
  }
})('');
const herkunft = { _: 'Lesekern „Seiten putzen“ + PaddleOCR („Genau“), byte-gleich aus Workflow-PDF-Pro. Nie in assets/lesekern/ ändern. Probe: tests/herkunft.mjs.',
  quelle: { repo: 'lausiklauskn-png/Workflow-PDF-Pro', commit, pfad: 'native/lesekern/' }, ziel: 'assets/lesekern/', dateien };
writeFileSync(join(WURZEL, 'lesekern-herkunft.json'), JSON.stringify(herkunft, null, 2) + '\n');
console.log(`übernommen: ${Object.keys(dateien).length} Dateien, ${(Object.values(dateien).reduce((s, d) => s + d.bytes, 0) / 1048576).toFixed(1)} MB`);
