/* Gegenprobe zu tests/speicher.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js';
const FAELLE = [
  { name: 'die Merkliste der gezeichneten Seiten hält sie wieder fest', datei: A, a: 'const _gerendert = new WeakMap();', e: 'const _gerendert = new Map();', trifft: /Zoomen leben|Breite ändern|anderes Dokument/ },
  { name: 'jede gebaute Seite wird irgendwo aufgehoben', datei: A, a: 'box.appendChild(el); S.beob.observe(el);', e: 'box.appendChild(el); S.beob.observe(el); (S._alle = S._alle || []).push(el);', trifft: /Zoomen leben|Breite ändern|anderes Dokument/ },
  { name: 'ersetzte Werkzeugleisten bleiben hängen', datei: 'assets/schieber.js', a: 'if (el._wfsch) { el._wfsch.stop(); el._wfsch = null; }', e: '', trifft: /Werkzeugleisten/ },
  { name: 'der Übersetzungslauf hält seine Seitenbilder', datei: 'assets/uebersetzung.js', a: "const c = document.createElement('canvas'); c.width = Math.round(vp.width);", e: "const c = document.createElement('canvas'); (window._halt = window._halt || []).push(c); c.width = Math.round(vp.width);", dazu: ['assets/uebersetzung.js', 'bild.width = bild.height = 0; bild = null;', 'bild = null;'], trifft: /3 × Übersetzen/ },
  { name: 'die Prüfung hält ihre Seitenbilder', datei: 'assets/pruefer-anhang.js', a: 'var c = welt.document.createElement("canvas"); c.width = Math.round(vp.width);', e: 'var c = welt.document.createElement("canvas"); (welt._halt = welt._halt || []).push(c); c.width = Math.round(vp.width);', trifft: /versteckte Anweisungen prüfen/ },
  { name: 'die Leseansicht hält ihre Seitenbilder', datei: 'assets/stapel.js', a: "const neu = await zeichnen(s, bp, grad);", e: "const neu = await zeichnen(s, bp, grad); (window._halt = window._halt || []).push(neu);", dazu: ['assets/stapel.js', 'neu.width = neu.height = 0;', ''], trifft: /Leseansicht im Stapel/ },
];
// dazu = [Datei, alt, neu]: ein zweiter Riegel, der den ersten sonst deckt
const oft = (d, a) => fs.readFileSync(path.join(WURZEL, d), 'utf8').split(a).length - 1, zahl = f => f.dazu && oft(f.dazu[0], f.dazu[1]) !== 1 ? 0 : oft(f.datei, f.a);
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-speicher-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/speicher.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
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
