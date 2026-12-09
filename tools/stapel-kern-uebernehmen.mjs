#!/usr/bin/env node
// Stapel-Kern aus Meine-Familienakte (lib/stapel-kern/erkennung.ts, lesbar.ts) nach JavaScript.
// Werkzeug: node:module stripTypeScriptTypes (Modus „strip“) – entfernt NUR die Typen, Zeichen für Zeichen durch
// Leerraum ersetzt; kein Umbau, keine Umbenennung. Quelle liegt byte-gleich in tools/stapel-quelle/ (nie dort ändern).
//   node tools/stapel-kern-uebernehmen.mjs            schreibt assets/stapel/*.js und stapel-herkunft.json
//   node tools/stapel-kern-uebernehmen.mjs --pruefen  rechnet neu und vergleicht (Rückgabe 1 bei Abweichung)
// Neue Quelle nachziehen: die .ts-Dateien byte-gleich nach tools/stapel-quelle/ kopieren, QUELLE unten anpassen, dann ohne --pruefen.
import { stripTypeScriptTypes } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
export const QUELLE = { repo: 'lausiklauskn-png/Meine-Familienakte', zweig: 'main', commit: '880a9dd8b6f328d18f922ad489e216815db91221', pfad: 'lib/stapel-kern/', hinweis: 'Endgültiger Pin nach Bausitzung L (#345, Fassung 2.28.111). index.ts (sha256 3a03db78…) braucht Akte-Module und ist nur Vorlage für assets/stapel.js.' };
export const DATEIEN = ['erkennung', 'lesbar'];
const sha = (b) => createHash('sha256').update(b).digest('hex');
const KOPF = (n, qsha) => `/* AUTOMATISCH ERZEUGT – nicht von Hand ändern. Quelle: ${QUELLE.repo} ${QUELLE.pfad}${n}.ts @ ${QUELLE.commit}\n   (sha256 ${qsha}), nur Typen entfernt mit node:module stripTypeScriptTypes. Werkzeug: tools/stapel-kern-uebernehmen.mjs */\n`;

export function erzeugen() {
  const out = {};
  for (const n of DATEIEN) {
    const ts = readFileSync(join(WURZEL, 'tools/stapel-quelle', n + '.ts'));
    const js = KOPF(n, sha(ts)) + stripTypeScriptTypes(ts.toString('utf8'), { mode: 'strip' });
    out[n] = { quelle: `tools/stapel-quelle/${n}.ts`, quelleSha256: sha(ts), ziel: `assets/stapel/${n}.js`, zielSha256: sha(Buffer.from(js, 'utf8')), js };
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const e = erzeugen(), fehler = [];
  const herkunft = { _: 'Stapel-Kern „Stapel prüfen“: Quelle Meine-Familienakte (Bausitzung L). JavaScript nur per Werkzeug (Typen entfernt), nie von Hand.', quelle: QUELLE, werkzeug: 'tools/stapel-kern-uebernehmen.mjs (node:module stripTypeScriptTypes, mode strip, Node ' + process.versions.node + ')', dateien: {} };
  for (const [n, d] of Object.entries(e)) herkunft.dateien[n] = { quelle: d.quelle, quelleSha256: d.quelleSha256, ziel: d.ziel, zielSha256: d.zielSha256 };
  if (process.argv.includes('--pruefen')) {
    const alt = JSON.parse(readFileSync(join(WURZEL, 'stapel-herkunft.json'), 'utf8'));
    for (const [n, d] of Object.entries(e)) {
      const ist = readFileSync(join(WURZEL, d.ziel), 'utf8');
      if (ist !== d.js) fehler.push(`${d.ziel}: weicht vom Werkzeug ab`);
      if (alt.dateien?.[n]?.quelleSha256 !== d.quelleSha256) fehler.push(`${d.quelle}: Quelle geändert (Pin ${alt.dateien?.[n]?.quelleSha256})`);
      if (alt.dateien?.[n]?.zielSha256 !== d.zielSha256) fehler.push(`${d.ziel}: Ergebnis-Pin weicht ab`);
    }
    if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); }
    console.log('Stapel-Kern stimmt mit Quelle und Werkzeug überein.');
  } else {
    for (const d of Object.values(e)) writeFileSync(join(WURZEL, d.ziel), d.js);
    writeFileSync(join(WURZEL, 'stapel-herkunft.json'), JSON.stringify(herkunft, null, 2) + '\n');
    console.log('geschrieben: ' + Object.values(e).map((d) => d.ziel).join(', ') + ', stapel-herkunft.json');
  }
}
