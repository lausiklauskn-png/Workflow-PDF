/* Gegenprobe zu tests/vorrat-isolation.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', W = 'sw.js';
const NUR = "if (k.startsWith('workfloh-pdf-v')) await caches.delete(k);", WER = 'if (r.scope === bereich) await r.unregister();';
const FAELLE = [
  { name: '⟳: alle Vorräte der Adresse werden gelöscht', datei: A, a: NUR, e: 'await caches.delete(k);', trifft: /⟳: die Vorräte der Nachbarn/ },
  { name: '⟳: auch Sprachmodelle und Geteiltes gehen weg', datei: A, a: NUR, e: "if (k.startsWith('workfloh-pdf') || k === 'transformers-cache') await caches.delete(k);", trifft: /⟳: Sprachmodelle/ },
  { name: '⟳: die eigenen Programmdateien bleiben liegen', datei: A, a: NUR, e: '{}', trifft: /⟳: die eigenen Programmdateien/ },
  { name: '⟳: alle Worker der Adresse werden abgemeldet', datei: A, a: WER, e: 'await r.unregister();', trifft: /⟳: die Worker der Nachbarn/ },
  { name: '⟳: der Worker für die ganze Adresse geht mit', datei: A, a: WER, e: 'if (bereich.startsWith(r.scope)) await r.unregister();', trifft: /⟳: die Worker der Nachbarn/ },
  { name: '⟳: ein fast gleicher Name genügt', datei: A, a: WER, e: "if (r.scope.includes('/Workflow-PDF')) await r.unregister();", trifft: /⟳: die Worker der Nachbarn/ },
  { name: '⟳: der eigene Worker bleibt', datei: A, a: WER, e: '{}', trifft: /⟳: der eigene Worker/ },
  { name: 'Aktivieren: alle Vorräte werden gelöscht', datei: W, a: 'n.startsWith(EIGENE_SCHALE) && n !== CACHE_VERSION', e: 'n !== CACHE_VERSION', trifft: /fremder Vorrat bleibt/ },
];
// dazu = [Datei, alt, neu]: ein zweiter Riegel, der den ersten sonst deckt
const oft = (d, a) => fs.readFileSync(path.join(WURZEL, d), 'utf8').split(a).length - 1, zahl = f => f.dazu && oft(f.dazu[0], f.dazu[1]) !== 1 ? 0 : oft(f.datei, f.a);
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-vorrat-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/vorrat-isolation.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.split('\n').filter(l => l.includes('ROT')).join('\n').slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const z2 = f.dazu && path.join(k, f.dazu[0]), heil2 = z2 && fs.readFileSync(z2, 'utf8'); if (z2) fs.writeFileSync(z2, heil2.replace(f.dazu[1], () => f.dazu[2]));
    const rote = (await lauf(k, f.name[0])).aus.split('\n').filter(l => l.includes('✗ ROT')); if (z2) fs.writeFileSync(z2, heil2); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
