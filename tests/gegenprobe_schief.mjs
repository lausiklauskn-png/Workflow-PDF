/* Gegenprobe zu tests/schief.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', U = 'assets/uebersetzung.js', ST = 'assets/stapel.js';
const FAELLE = [
  { name: 'Briefkopf rückt die Zeilen nicht gerade', teil: 'A', datei: 'assets/briefkopf.js', a: '      geradeRuecken(stuecke, items);\n', e: '', trifft: /A: Zeilen einer um/ },
  { name: 'Briefkopf nimmt die Höhe des Kastens', teil: 'A', datei: 'assets/briefkopf.js', a: 't.h = Math.max(0.1, a[7] - a[1]);', e: 't.h = t.h * 4;', trifft: /A: Zeilen einer um/ },
  { name: 'die App schreibt kein sechstes Feld', teil: 'B', datei: A, a: 'if (wo.schrift && Math.abs(wo.schrift.winkel) >= 0.05) items', e: 'if (false) items', trifft: /sechstes Feld|alle 8 Zeilen/ },
  { name: 'auch gerade Seiten tragen ein sechstes Feld', teil: 'B', datei: A, a: 'if (wo.schrift && Math.abs(wo.schrift.winkel) >= 0.05) items', e: 'if (wo.schrift) items', trifft: /0°: sechstes Feld/ },
  { name: 'die Suche vergisst die Ecken', teil: 'A', datei: 'assets/suche.js', a: 'if (a && z) aus.e =', e: 'if (false) aus.e =', trifft: /Markierung aus den Ecken/ },
  { name: 'die Markierung bleibt waagerecht', teil: 'B', datei: A, a: 'if (g) { el.style.left', e: 'if (false) { el.style.left', trifft: /Suchmarkierung/ },
  { name: 'Seitenverhältnis nicht beachtet', teil: 'AB', datei: 'assets/suche.js', a: '[e[k], e[k + 1] * hoch])', e: '[e[k], e[k + 1]])', trifft: /Markierung/ },
  { name: 'Übersetzen: Schriftgröße aus dem Kasten', teil: 'C', datei: U, a: 'if (li.schrift && (schief || Math.abs(li.schrift.winkel) >= SCHIEF_AB)) {', e: 'if (false) {', trifft: /Schriftgröße stimmt/ },
  { name: 'Übersetzen: Text und Deckfläche waagerecht auf der schiefen Seite', teil: 'C', datei: U, a: 'inv = s.schief ? (x, y)', e: 'inv = false ? (x, y)', trifft: /an seiner Stelle|nichts stehen/ },
  { name: 'Übersetzen: Neigung auf ganze Grad gerundet', teil: 'C', datei: U, a: 'const winkel = s.schief ? grad : Math.round(grad);', e: 'const winkel = Math.round(grad);', trifft: /1.5°: jeder Absatz/ },
  { name: 'Übersetzen: Farben und Platz am schiefen Bild gemessen', teil: 'C', datei: U, a: 'x.rotate(-schief[0] * Math.PI / 180);', e: '', trifft: /nichts stehen|Stelle|Schriftgröße/ },
  { name: 'Übersetzen: die Gegenprobe vergisst die Neigung', teil: 'C', datei: U, a: 'ocr: s.ocr, schief: s.schief })', e: 'ocr: s.ocr })', trifft: /geht in der Gegenprobe mit/ },
  { name: 'Stapel: der Rahmen bleibt der hohe Kasten', teil: 'D', datei: ST, a: 'if (!z.e) return `left:', e: 'if (true) return `left:', trifft: /D: ein unsicheres Wort/ },
  { name: 'Stapel: gedrehte Seite, Ecken nicht mitgedreht', teil: 'D', datei: ST, a: '.flatMap(p => drehPunkt(p, d))', e: '.flatMap(p => p)', trifft: /um 90° gedreht/ },
  { name: 'Scanner: „Genau“ ohne Grundlinie', teil: 'E', datei: 'assets/scanner.js', a: 'else if (li.schrift && Math.abs(li.schrift.winkel) >= 0.05) {', e: 'else if (false) {', trifft: /E: Scanner, genau/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-schief-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/schief.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.split('\n').filter(l => l.includes('ROT')).join('\n').slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const rote = (await lauf(k, f.teil)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
