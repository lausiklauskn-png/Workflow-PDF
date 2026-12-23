#!/usr/bin/env node
// PDFs ohne Reste: assets/pro-pdf-rein.js BYTE-GLEICH aus Workflow-PDF-Pro, dazu die Proben, die ohne die Hülle auskommen.
//   node tools/pdf-rein-uebernehmen.mjs <Pfad zu Workflow-PDF-Pro> <Commit>   kopiert, passt nur die Pfade der Proben an, schreibt pdf-rein-herkunft.json
// Nie in den Kopien ändern (auch nicht in tests/pdf-rein-faelle.mjs, tests/pdf-rein-laden.mjs, tests/gegenprobe_pdf-rein-faelle.mjs). Prüfen: tests/herkunft.mjs.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..'), [quelle, commit] = process.argv.slice(2);
if (!quelle || !/^[0-9a-f]{40}$/.test(commit || '')) { console.error('Aufruf: node tools/pdf-rein-uebernehmen.mjs <Pfad zu Workflow-PDF-Pro> <Commit (40 Zeichen)>'); process.exit(2); }
const lies = p => readFileSync(join(quelle, p), 'utf8'), stopp = t => { console.error('Passt nicht mehr: ' + t); process.exit(1); };
const tauschen = (s, a, b, was) => { if (!s.includes(a)) stopp(was); return s.split(a).join(b); };
const schneiden = (s, von, bis, was) => { const i = s.indexOf(von), j = s.indexOf(bis, i); if (i < 0 || j < 0) stopp(was); return s.slice(0, i) + s.slice(j); };

const b = readFileSync(join(quelle, 'native/pro-pdf-rein.js')); writeFileSync(join(WURZEL, 'assets/pro-pdf-rein.js'), b);
const KOPF = '// ÜBERNOMMEN aus Workflow-PDF-Pro (tools/native/NAME) mit tools/pdf-rein-uebernehmen.mjs — nie hier ändern. WURZEL=<Ordner> misst eine andere Kopie.\n';
const pfade = (s, name) => {
  s = tauschen(s, "import test from 'node:test';", "import test from './hilfe/knapp-test.mjs';", name + ': node:test');
  s = tauschen(s, "import { root } from './prepare-web.mjs';", "import { fileURLToPath } from 'node:url';\nconst root = process.env.WURZEL || join(fileURLToPath(import.meta.url), '../..');", name + ': root');
  s = tauschen(s, 'upstream/workflow-pdf/vendor', 'vendor', name + ': vendor'); return KOPF.replace('NAME', name) + tauschen(s, 'native/pro-pdf-rein.js', 'assets/pro-pdf-rein.js', name + ': Baustein');
};
let f = lies('tools/native/test-pdf-rein-faelle.mjs');
f = schneiden(f, '/* native-pdf-rein.js in einer gestellten Seite', '/* ---------- Dritte Abnahme', 'der Abschnitt mit dem Anschluss der Hülle');   // braucht native-pdf-rein.js, das gibt es hier nicht
writeFileSync(join(WURZEL, 'tests/pdf-rein-faelle.mjs'), pfade(f, 'test-pdf-rein-faelle.mjs'));
writeFileSync(join(WURZEL, 'tests/pdf-rein-laden.mjs'), pfade(lies('tools/native/test-pdf-rein-laden.mjs'), 'test-pdf-rein-laden.mjs'));

const g = lies('tools/native/gegenprobe-pdf-rein.mjs'), m = /const OHNE = (\[\n[\s\S]*?\n\]);/.exec(g); if (!m) stopp('die Liste OHNE der Gegenprobe');
writeFileSync(join(WURZEL, 'tests/gegenprobe_pdf-rein-faelle.mjs'), KOPF.replace('NAME', 'gegenprobe-pdf-rein.mjs, Liste OHNE') + `// Gegenprobe zu tests/pdf-rein-faelle.mjs: je ein Stück des Bausteins wegnehmen, die Probe muss rot werden. NUR_ANKER=1 nur die Anker, NUR_FALL="…" wählt.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(import.meta.url), '../..'), quelle = readFileSync(join(root, 'assets/pro-pdf-rein.js'), 'utf8'), ziel = mkdtempSync(join(tmpdir(), 'wfpdf-gp-faelle-')), datei = join(ziel, 'rein.js');
const lauf = () => spawnSync(process.execPath, [join(root, 'tests/pdf-rein-faelle.mjs')], { env: { ...process.env, REIN: datei }, encoding: 'utf8', timeout: 180000 });
const FAELLE = ${m[1]};
let gefangen = 0, durch = 0, tot = 0;
if (process.env.NUR_ANKER) { for (const [name, alt] of FAELLE) if (!quelle.includes(alt)) { tot++; console.log('  ☠ TOTER ANKER: ' + name); } console.log(\`\${FAELLE.length} Anker geprüft · \${tot} tot\`); rmSync(ziel, { recursive: true, force: true }); process.exit(tot ? 1 : 0); }
writeFileSync(datei, quelle); if (lauf().status !== 0) { console.log('Ausgangslage ist schon rot.'); process.exit(2); }
for (const [name, alt, neu] of FAELLE.filter(f => !process.env.NUR_FALL || f[0].includes(process.env.NUR_FALL))) {
  const s = quelle.replace(alt, () => neu); if (s === quelle) { tot++; console.log('  ☠ TOTER ANKER: ' + name); continue; }
  writeFileSync(datei, s); if (spawnSync(process.execPath, ['--check', datei]).status) { tot++; console.log('  ☠ KEIN GÜLTIGES SKRIPT: ' + name); continue; }
  const r = lauf(), zeile = (r.stdout || '').split('\\n').find(l => l.includes('✗ ROT')); if (r.status && zeile) { gefangen++; console.log('  ✓ gefangen: ' + name + ' — ' + zeile.trim().slice(0, 140)); } else { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + name); }
}
rmSync(ziel, { recursive: true, force: true });
console.log(\`\\n\${gefangen} gefangen · \${durch} durchgerutscht · \${tot} tote Anker\`); process.exit(durch || tot ? 1 : 0);
`);
const pin = JSON.parse(readFileSync(join(WURZEL, 'pdf-rein-herkunft.json'), 'utf8'));
Object.assign(pin.quelle, { commit }); pin.sha256 = createHash('sha256').update(b).digest('hex'); pin.bytes = b.length; writeFileSync(join(WURZEL, 'pdf-rein-herkunft.json'), JSON.stringify(pin, null, 2) + '\n');
console.log(`übernommen: ${pin.bytes} Bytes, ${pin.sha256}`);
