/* Gegenprobe zu tests/tastenleiste.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), C = 'assets/style.css', A = 'assets/app.js';
const FAELLE = [
  { name: 'Bibliothek endet unter der Leiste', datei: C, a: '#sc-bib{padding-bottom:calc(14px + var(--unten))}', e: '', trifft: /hoch.*Bibliothek/ },
  { name: 'Bibliothek quer unter der Leiste', datei: C, a: '#app{padding-left:var(--sicher-links);padding-right:var(--sicher-rechts)}', e: '', trifft: /quer.*(Bibliothek|Editor)/ },
  { name: 'Kopf quer unter der Leiste', datei: C, a: 'border-left:var(--sicher-links) solid var(--flaeche);border-right:var(--sicher-rechts) solid var(--flaeche)}', e: '}', trifft: /quer.*Kopf/ },
  { name: 'Kopf unter der Statusleiste', datei: C, a: '.kopf{padding-top:calc(4px + var(--sicher-oben));', e: '.kopf{', trifft: /hoch.*Kopf/ },
  { name: 'Editor-Fuß unter der Leiste', datei: C, a: '@media (max-width:760px){.ed-fuss{padding-bottom:calc(4px + var(--fuss))}', e: '@media (max-width:760px){.ed-fuss{padding-bottom:4px}', trifft: /hoch.*Editor/ },
  { name: 'Editor zu hoch, wenn oben Platz bleibt', datei: C, a: 'height:calc(100dvh - 57px - var(--sicher-oben))}}', e: 'height:calc(100dvh - 57px)}}', trifft: /hoch.*Editor/ },
  { name: 'Meldung unter der Leiste', datei: C, a: '.toast{bottom:calc(22px + var(--unten));', e: '.toast{', trifft: /Meldung/ },
  { name: 'Scanner-Fuß unter der Leiste', datei: C, a: '.scan-fuss{padding-bottom:calc(8px + var(--fuss))}', e: '', trifft: /hoch.*Scanner/ },
  { name: 'Scanner quer unter der Leiste', datei: C, a: '.scan{padding:var(--sicher-oben) var(--sicher-rechts) var(--tastatur) var(--sicher-links)}', e: '', trifft: /quer.*Scanner/ },
  { name: 'gemeldete Ränder zählen nicht (nur die der Hülle)', datei: C, a: '--sicher-unten:max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px))', e: '--sicher-unten:var(--safe-area-inset-bottom,0px)', trifft: /gemeldet, hoch/ },
  { name: 'eingebettet wird doppelt eingerückt', datei: C, a: ':root[data-sicher="aussen"]{', e: ':root[data-weg]{', trifft: /aussen/ },
  { name: 'die Tastatur wird nicht gemessen', datei: A, a: "vv.addEventListener('resize', messen); vv.addEventListener('scroll', messen);", e: '', trifft: /Tastatur offen/ },
  { name: 'Dialog liegt halb unter der Tastatur', datei: C, a: 'calc(14px + var(--unten)) calc(14px + var(--sicher-links))}', e: '14px calc(14px + var(--sicher-links))}', trifft: /Tastatur offen: der Dialog/ },
  { name: 'die Adressleiste gilt als Tastatur', datei: A, a: 'h1 = t >= 100 ? t : 0;', e: 'h1 = t;', trifft: /Adressleiste/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-tasten-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/tastenleiste.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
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
