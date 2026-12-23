/* Gegenprobe zu tests/wege-aus.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', U = 'assets/uebersetzung.js', C = 'assets/scanner.js', T = 'assets/sprache-texte.js', I = 'impressum.html';
const FAELLE = [
  { name: 'A: ohne Schalter fehlt trotzdem etwas', datei: A, a: "const wegAus = w => Array.isArray(window.WFP && WFP.wegeAus) && WFP.wegeAus.includes(w)", e: "const wegAus = w => w === 'chrome'", trifft: /A: ohne Schalter: chrome/ },
  { name: 'B: der Chrome-Knopf bleibt', datei: A, a: "${wegAus('chrome') ? '' : `<button class=\"wahl\" data-weg=\"chrome\"><b>🌐 Mit Chrome übersetzen (Google)</b><span>Kostenlos, ohne", e: "${false ? '' : `<button class=\"wahl\" data-weg=\"chrome\"><b>🌐 Mit Chrome übersetzen (Google)</b><span>Kostenlos, ohne", trifft: /B: DE: alle drei aus/ },
  { name: 'B: der Hinweis „aus der App in Chrome“ bleibt', datei: A, a: "<h2>🌐 Übersetzen</h2>${opt.chromeTab && !wegAus('chrome') ?", e: '<h2>🌐 Übersetzen</h2>${opt.chromeTab ?', trifft: /B: DE: alle drei aus/ },
  { name: 'B: die Hilfe empfiehlt Chrome weiter', datei: A, a: "${wegAus('chrome') ? '' : ` <b>Kostenlos", e: "${false ? '' : ` <b>Kostenlos", trifft: /B: DE: alle drei aus/ },
  { name: 'B: die Meldung nach dem Tempo-Limit empfiehlt Chrome', datei: A, a: "(wegAus('chrome') ? 'Später fortsetzen oder", e: "(false ? 'Später fortsetzen oder", trifft: /B: DE: alle drei aus/ },
  { name: 'B: „Mit KI erkennen“ bleibt', datei: A, a: "${wegAus('kiErkennen') ? '' : `<button", e: "${false ? '' : `<button", trifft: /B: DE: alle drei aus/ },
  { name: 'B: bei mehreren heißt es weiter „gehen an die KI“', datei: A, a: "${wegAus('kiErkennen') ? '.' : ' — nur", e: "${false ? '.' : ' — nur", trifft: /B: DE: alle drei aus/ },
  { name: 'B: „Erkannter Text“ nennt die KI-Erkennung', datei: A, a: "Noch kein Text erkannt.${wegAus('kiErkennen')", e: 'Noch kein Text erkannt.${false', trifft: /B: DE: alle drei aus/ },
  { name: 'B: der Prüfbericht nennt das Erkennen mit KI', datei: A, a: "(wegAus('kiErkennen') ? '' : ' oder dem Erkennen mit KI')", e: "' oder dem Erkennen mit KI'", trifft: /B: DE: alle drei aus/ },
  { name: 'B: die Einstellungen nennen die Felderkennung', datei: A, a: "${wegAus('kiErkennen') ? 'KI mit eigenem", e: "${false ? 'KI mit eigenem", trifft: /B: DE: alle drei aus/ },
  { name: 'B: die Hilfe sagt „oder mit KI“', datei: A, a: "${wegAus('kiErkennen') ? ' — offline'", e: "${false ? ' — offline'", trifft: /B: DE: alle drei aus/ },
  { name: 'B: ChatGPT bleibt im Scanner', datei: C, a: "${chatgptAus() ? '' : `", e: "${false ? '' : `", trifft: /B: DE: alle drei aus/ },
  { name: 'B: ein Ersatzsatz ist nicht übersetzt', datei: T, a: '"Noch kein Text erkannt.": "Текст', e: '"weg": "Текст', trifft: /B: RU: die Ersatzsätze/ },
  { name: 'C: ein Weg nimmt die anderen mit', datei: A, a: 'WFP.wegeAus.includes(w)', e: 'WFP.wegeAus.length > 0', trifft: /C: nur chrome aus|C: nur kiErkennen aus/ },
  { name: 'D: der Chrome-Übersetzer läuft über den Code', datei: U, a: "if (Array.isArray(window.WFP && WFP.wegeAus) && WFP.wegeAus.includes('chrome')) throw", e: 'if (false) throw', trifft: /D: der Chrome-Übersetzer/ },
  { name: 'D: die KI-Anfrage läuft über den Code', datei: 'assets/erkennung.js', a: "if (Array.isArray(window.WFP && WFP.wegeAus) && WFP.wegeAus.includes('kiErkennen')) throw", e: 'if (false) throw', trifft: /D: die KI-Anfrage mit Bild/ },
  { name: 'D: zu ChatGPT geht es über den Code', datei: C, a: "if (chatgptAus()) { if (ST)", e: 'if (false) { if (ST)', trifft: /D: „zu ChatGPT“/ },
  { name: 'D: die alte Adresse öffnet den Übersetzer', datei: A, a: "    if (wegAus('chrome')) { if (q.has('ue')", e: "    if (false) { if (q.has('ue')", trifft: /D: eine alte Adresse/ },
  { name: 'E: tote Knöpfe statt eines Satzes', datei: A, a: "const keiner = (v === 'fehlt'", e: "const keiner = false && (v === 'fehlt'", trifft: /E: seiten: kein Weg übrig/ },
  { name: 'E: der Satz steht auch da, wenn es der Browser kann', datei: A, a: "const keiner = (v === 'fehlt' || v === 'unavailable') &&", e: 'const keiner =', trifft: /E: seiten: kann es der Browser/ },
  { name: 'E: der Satz steht auch da, wenn es mit KI geht', datei: A, a: "wegAus('chrome') && kiBereit() && UE.maskeFehlt(kiMaske())", e: "wegAus('chrome')", trifft: /E: seiten: geht es mit KI/ },
  { name: 'F: der Datenschutz nennt ausgeschaltete Wege', datei: I, a: ">= 0) e.remove(); });", e: '>= 0) {} });', trifft: /F: Datenschutz, alle drei aus: genannt/ },
  { name: 'F: die App merkt die Liste nicht für den Datenschutz', datei: A, a: "localStorage.setItem('wfpdf_wege_aus_v1', JSON.stringify(WFP.wegeAus))", e: 'void 0', trifft: /F: Datenschutz, alle drei aus: genannt/ },
  { name: 'F: der Ersatz für „wie unter 4“ fehlt', datei: I, a: "e.hidden = l.indexOf(e.getAttribute('data-weg-ersatz')) < 0;", e: '', trifft: /F: Datenschutz, alle drei aus: kein Verweis/ },
];
// dazu = [Datei, alt, neu]: ein zweiter Riegel, der den ersten sonst deckt
const oft = (d, a) => fs.readFileSync(path.join(WURZEL, d), 'utf8').split(a).length - 1, zahl = f => f.dazu && oft(f.dazu[0], f.dazu[1]) !== 1 ? 0 : oft(f.datei, f.a);
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-wege-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/wege-aus.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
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
