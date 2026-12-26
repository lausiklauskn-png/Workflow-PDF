#!/usr/bin/env node
// Alltagswörter und Füllwörter der Suche aus Meine-Familienakte (lib/alltagswoerter.ts, lib/family-search.ts) nach JavaScript.
// Die Quelle liegt byte-gleich in tools/alltag-quelle/ (nie dort ändern, keine eigene Liste führen). Dieses Werkzeug entfernt nur die Typen
// (node:module stripTypeScriptTypes), schneidet aus family-search.ts vier Erklärungen aus und hängt alles an window.WFP.Alltag.
//   node tools/alltagswoerter-uebernehmen.mjs            schreibt assets/alltagswoerter.js und alltagswoerter-herkunft.json
//   node tools/alltagswoerter-uebernehmen.mjs --pruefen  rechnet neu und vergleicht (Rückgabe 1 bei Abweichung)
// Neue Quelle: beide .ts-Dateien byte-gleich hierher kopieren, QUELLE.commit anpassen, dann ohne --pruefen.
import { stripTypeScriptTypes } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..'), Q = 'tools/alltag-quelle/', ZIEL = 'assets/alltagswoerter.js', PIN = 'alltagswoerter-herkunft.json';
export const QUELLE = { repo: 'lausiklauskn-png/Meine-Familienakte', commit: 'f899907ed24240d061079b63a5bb9531fde6bfd9', pfad: 'lib/' };
const sha = b => createHash('sha256').update(b).digest('hex');
/* Aus family-search.ts nur, was die Liste braucht: Angleichung und Füllwörter */
const TEILE = [/^export const KEIN_WORT = .*$/m, /^export function normalizeFamilySearch\([\s\S]*?^\}$/m, /^const stopWords = new Set\(\[[\s\S]*?^\]\);$/m, /^const DOKUMENT_WOERTER = .*$/m, /^const PAPIER_WOERTER = .*$/m];

export function erzeugen() {
  const a = readFileSync(join(WURZEL, Q + 'alltagswoerter.ts')), f = readFileSync(join(WURZEL, Q + 'family-search.ts'));
  const teile = TEILE.map(r => { const m = f.toString('utf8').match(r); if (!m) throw new Error('family-search.ts: nicht gefunden ' + r); return m[0]; });
  const js = stripTypeScriptTypes(a.toString('utf8') + '\n' + teile.join('\n') + '\n', { mode: 'strip' }).replace(/^export (?=const |function )/gm, '').replace(/[ \t]+$/gm, '');
  if (/^\s*(export|import)\b/m.test(js)) throw new Error('unerwarteter Import oder Export in der Quelle');
  return { quellen: { 'alltagswoerter.ts': sha(a), 'family-search.ts': sha(f) },
    js: `/* AUTOMATISCH ERZEUGT – nicht von Hand ändern. Quelle: ${QUELLE.repo} ${QUELLE.pfad}alltagswoerter.ts und family-search.ts @ ${QUELLE.commit}.\n   Werkzeug: tools/alltagswoerter-uebernehmen.mjs, Prüfsummen: ${PIN} */\n(function () {\n'use strict';\n${js}\nconst API = { GRUPPEN: ALLTAGS_GRUPPEN, alltagsFrage, alltagsImText, papierArten, norm: normalizeFamilySearch, FUELL: stopWords, DOKUMENT: DOKUMENT_WOERTER, PAPIER: PAPIER_WOERTER };\nif (typeof window !== 'undefined') { window.WFP = window.WFP || {}; window.WFP.Alltag = API; }\nglobalThis.__WFP_ALLTAG = API;\n})();\n` };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const e = erzeugen(), pin = { _: 'Alltagswörter der Suche: Quelle Meine-Familienakte. Nur per Werkzeug, nie von Hand.', quelle: QUELLE, quellen: e.quellen, ziel: ZIEL, zielSha256: sha(e.js) };
  if (process.argv.includes('--pruefen')) {
    const alt = JSON.parse(readFileSync(join(WURZEL, PIN), 'utf8')), fehler = [];
    if (readFileSync(join(WURZEL, ZIEL), 'utf8') !== e.js) fehler.push(ZIEL + ': weicht vom Werkzeug ab');
    if (JSON.stringify(alt) !== JSON.stringify(pin)) fehler.push(PIN + ': Pins weichen ab');
    if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); }
    console.log('Alltagswörter stimmen mit Quelle und Werkzeug überein.');
  } else { writeFileSync(join(WURZEL, ZIEL), e.js); writeFileSync(join(WURZEL, PIN), JSON.stringify(pin, null, 2) + '\n'); console.log('geschrieben: ' + ZIEL + ', ' + PIN); }
}
