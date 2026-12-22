/* Gegenprobe zu tests/pdf-rein.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', N = 'assets/pdf-rein-anschluss.js', B = 'assets/pro-pdf-rein.js';
const FAELLE = [
  { name: 'der Baustein wird nicht um das Speichern gelegt', datei: N, a: 'const da = !!(R && L && R.speichernUmhuellen(L));', e: 'const da = !!(R && L);', trifft: /S: In Teile aufteilen: Link/ },
  { name: 'index.html lädt den Baustein nicht', datei: 'index.html', a: '<script defer src="assets/pro-pdf-rein.js?v=', e: '<script defer data-weg="', trifft: /S: Stapel-Brief: Link/ },
  { name: 'der Baustein kappt keine Verweise auf fehlende Seiten', datei: B, a: "if (!alt('nurWaisen')) verweiseKappen(doc, L, bericht);", e: '', trifft: /S: .*(Link|Formularfeld)/ },
  { name: 'der Baustein lässt verwaiste Objekte stehen', datei: B, a: 'ctx.delete(x[0]); bericht.objekte++;', e: 'bericht.objekte++;', trifft: /alte Feldinhalt|früher gelöschte Seite/ },
  { name: 'das Original wird unbesehen weitergegeben', datei: A, a: 'return WFP.PdfRein.original(bytes, doc.pages.length);', e: 'return { bytes, hinweise: [] };', trifft: /Teilen des Originals/ },
  { name: 'scheitert das Aufräumen, bleibt es still (mit Einträgen)', datei: N, a: 'if (!da || !R.letzter) erg.hinweise', e: 'if (false) erg.hinweise', trifft: /scheitert das Aufräumen/ },
  { name: 'scheitert das Aufräumen, bleibt es still (Original)', datei: N, a: 'return { bytes, hinweise: [WARNUNG] };', e: 'return { bytes, hinweise: [] };', trifft: /scheitert das Aufräumen/ },
  { name: 'Hinweise der Ausgabe kommen beim Teilen nicht an', datei: A, a: "if (r.hinweise.length) hinweise.push(...r.hinweise.map(x => '„' + d.name + '“: ' + x));", e: '', trifft: /scheitert das Aufräumen/ },
  { name: 'eine Übersetzung wird ohne Hinweis geteilt', datei: A, a: 'if (teilbar && !hinweise.length && !verdeckt) {', e: 'if (teilbar && !hinweise.length) {', trifft: /erst der ruhige Hinweis|läuft durch/ },
  { name: '„ohne Originaltext“ gibt doch die gewöhnliche Fassung', datei: A, a: 'if (opt && opt.ohneOriginal && traegtOriginal(doc)) {', e: 'if (false) {', trifft: /der Originaltext steht nicht mehr/ },
  { name: 'der Haken im Ausgabe-Dialog wirkt nicht', datei: A, a: "m === 'druck' ? 'fest' : m, { ohneOriginal: !!(d.querySelector('[data-ohne-original]') || {}).checked });", e: "m === 'druck' ? 'fest' : m);", trifft: /mit Haken/ },
  { name: 'als Bild: Einträge auf gedrehten Seiten sitzen falsch', datei: A, a: 't: [1, 0, 0, -1, 0, v1.height], rot: 0 }', e: '}', trifft: /gedrehten Seite/ },
  { name: 'gewöhnliche Dokumente bekommen den Hinweis auch', datei: A, a: 'const traegtOriginal = d => !!(d && d.uebersetzung);', e: 'const traegtOriginal = d => !!d;', trifft: /gewöhnliches Dokument: kein Hinweis/ },
  { name: 'kein ⓘ am Arbeitsstand', datei: A, a: '<details class="hinweis" data-stand-info>', e: '<details class="hinweis">', trifft: /Arbeitsstand/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-rein-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = k => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/pdf-rein.mjs')], { env: { ...process.env, WURZEL: k }, timeout: 400000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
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
