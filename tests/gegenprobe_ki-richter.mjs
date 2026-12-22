/* Gegenprobe zu tests/ki-richter.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), R = 'assets/richter-sperre.js';
const FAELLE = [
  { name: 'die Sperre wird nicht geladen', datei: 'index.html', a: '<script defer src="assets/richter-sperre.js?v=2"></script>', e: '', trifft: /B: ohne die Sperre/ },
  { name: 'der Schalter ist wieder zu sehen', datei: 'assets/style.css', a: '#sbkim-rdv-panel div:has(> select + input[type="password"]){display:none!important}', e: '', trifft: /A: im Mycel-Fenster/ },
  { name: 'das Urteil über Kandidaten geht wieder hinaus', datei: R, a: 'm.hybridMatch = aus; ', e: '', trifft: /B: ohne die Sperre/ },
  { name: 'das Erklären geht wieder hinaus', datei: R, a: 'm.explainMatchLLM = aus;', e: '', trifft: /C: der Antwortweg/ },
  { name: 'der Antwortweg für andere Knoten urteilt wieder', datei: R, a: 'm.queryLocalJudged = async', e: 'm.queryLocalNichts = async', trifft: /C: der Antwortweg/ },
  { name: 'ein später geladenes Modul 04 bleibt offen', datei: R, a: 'set: v => { da = sperren(v); }', e: 'set: v => { da = v; }', trifft: /B: ohne die Sperre|D: auch wenn/ },
  { name: 'der Quelle wird nicht gesagt, dass er aus ist', datei: R, a: 'W.SAGE_KI_RICHTER_AUS = true;', e: '', trifft: /A: schon die Quelle|A: … mit genau einem Grund/ },
  { name: 'die Quelle sperrt nicht ohne Namensliste', datei: 'vendor/sbkim/04_match.js', a: 'if (!Array.isArray(roh)) return [];', e: 'if (!Array.isArray(roh)) return ["Zzz"];', trifft: /E: ohne Maske/ },
  { name: 'die Quelle verdeckt nicht', datei: 'vendor/sbkim/04_match.js', a: 'return { label: maske.texte[2 + 2 * i], text: maske.texte[3 + 2 * i], cosine: c.cosine };', e: 'return { label: c.label, text: c.text, cosine: c.cosine };', trifft: /E: Kontrolle, mit Maske/ },
  { name: 'die Sperre nimmt den Vergleich mit weg', datei: R, a: 'const lokal = m.queryLocal;', e: 'const lokal = null; m.match = () => 0;', trifft: /C: der Antwortweg|D: … und der Vergleich/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-richter-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (e === 'vendor') { fs.mkdirSync(path.join(k, e)); for (const v of fs.readdirSync(path.join(WURZEL, e))) { if (v === 'sbkim') fs.cpSync(path.join(WURZEL, e, v), path.join(k, e, v), { recursive: true }); else fs.symlinkSync(path.join(WURZEL, e, v), path.join(k, e, v)); } } else if (e === 'node_modules') fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/ki-richter.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.split('\n').filter(l => l.includes('ROT')).join('\n').slice(-1500)); process.exit(2); } }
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
