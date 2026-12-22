/* Gegenprobe zu tests/worker-start.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DATEI = 'sw.js';
const FAELLE = [
  { name: 'der Worker fasst in der Windows-Hülle wieder alles an', a: '  if (TAURI) return; ', e: '  ', trifft: /Windows: .*rührt der Worker nicht an/ },
  { name: 'er steigt dort schon vor dem Sprachmodell aus', a: "  const r = e.request;\n  if (r.method === 'GET' && r.url.startsWith(MODELL_PREFIX))", e: "  const r = e.request; if (TAURI) return;\n  if (r.method === 'GET' && r.url.startsWith(MODELL_PREFIX))", trifft: /Windows: das Programm fürs Sprachmodell/ },
  { name: 'dort wird doch eine Schale abgelegt', a: 'if (!TAURI) e.waitUntil(', e: 'e.waitUntil(', trifft: /keine Schale abgelegt/ },
  { name: 'Android gilt als Windows', a: "=== 'tauri.localhost'", e: "!== 'beispiel.example'", trifft: /Android: unverändert/ },
  { name: 'ein gescheiterter Abruf wird nicht wiederholt', a: 'fetch(r).catch(() => nochmal(r))', e: 'fetch(r)', trifft: /klappt der zweite Versuch/ },
  { name: 'er wird zweimal wiederholt', a: 'fetch(r).catch(() => nochmal(r))', e: 'fetch(r).catch(() => nochmal(r)).catch(() => nochmal(r))', trifft: /nach zwei Versuchen geht der Fehler durch/ },
  { name: 'die Seite wird ohne Vorrat nicht wiederholt', a: '.then(m => m || nochmal(r))', e: '', trifft: /die Seite selbst wird ohne Vorrat/ },
  { name: 'die Seite wartet auch mit Vorrat auf den zweiten Versuch', a: "e.respondWith(fetch(r).then(res => { const k = res.clone(); caches.open(CACHE_VERSION)", e: "e.respondWith(holen(r).then(res => { const k = res.clone(); caches.open(CACHE_VERSION)", trifft: /kommt die Seite sofort aus dem Vorrat/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, (f.datei || DATEI)), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-worker-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/worker-start.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.split('\n').filter(l => l.includes('ROT')).join('\n').slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, (f.datei || DATEI)), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const rote = (await lauf(k)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
