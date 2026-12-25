/* Gegenprobe zu tests/alltagssuche.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter
   Zeile umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', S = 'assets/suche.js';
const FAELLE = [
  { name: 'die Wortliste fehlt in der Seite', datei: 'index.html', a: '<script defer src="assets/alltagswoerter.js?v=1"></script>\n', e: '', trifft: /B: „ich suche/ },
  { name: 'Alltagswörter werden nicht erkannt', datei: S, a: 'if (!A || !alle.length) return alle;', e: 'return alle;', trifft: /A: „ich suche meine/ },
  { name: 'Füllwörter müssen dastehen', datei: S, a: 'bleibt.filter(t => t.datum || !A.FUELL.has(wort(t)))', e: 'bleibt', trifft: /A: „ich suche|Füllwörter zählen/ },
  { name: 'nur Füllwörter finden nichts mehr', datei: S, a: 'if (!sachen.length && !sinn.length) return alle;', e: 'if (!sachen.length && !sinn.length) return [];', trifft: /nur Füllwörter/ },
  { name: '„Unterlagen“ muss dastehen', datei: S, a: 'if (!hier && !tok.wahl) return null;', e: 'if (!hier) return null;', trifft: /„Unterlagen Bäckerei“/ },
  { name: 'ein Datum neben einem Alltagswort geht verloren', datei: S, a: 'for (const x of p) if (uebrig[i] === x) { i++; n++; }', e: 'while (n < p.length && uebrig[i + n] === p[n]) n++; i += n;', trifft: /das Datum zählt weiter/ },
  { name: 'getrennte lange Wörter werden nicht gefunden', datei: S, a: "if (art !== 'art' && (_lang", e: "if (false && (_lang", trifft: /zwei Textstücke/ },
  { name: 'ein anderes Papier im Namen zählt nicht als beiläufig', datei: S, a: 'some(a => !sachen.includes(a))) return 0;', e: 'some(a => !sachen.includes(a))) return 3;', trifft: /vor der Gehaltsabrechnung|dahinter/ },
  { name: 'der Name geht nicht vor', datei: S, a: 'if (toks.every(t => trifft(t, name))) return 3;', e: '', trifft: /der Name geht vor|vor der Gehaltsabrechnung/ },
  { name: 'die Bibliothek ordnet nur nach Treffern', datei: A, a: 'FUND.get(b.id).stufe - FUND.get(a.id).stufe || ', e: '', trifft: /B: „ich suche/ },
  { name: 'im Editor ist nichts markiert', datei: S, a: "    if (tok.alltag) return !!alltagIn(b, tok.alltag);\n", e: "    if (tok.alltag) return b.t.length !== undefined && String(b.t).length < 200 ? false : !!alltagIn(b, tok.alltag);\n", trifft: /B: im Editor|A: / },
  { name: 'kein Angebot bei ausgeschalteter Bedeutung', datei: A, a: "if (BED.zustand === 'aus') return { html: `<div", e: "if (BED.zustand === 'aus') return { html: '', docs: [] }; if (BED.zustand === 'aus') return { html: `<div", trifft: /C: .*Angebot/ },
  { name: 'das Angebot tut nichts', datei: A, a: 'if (an) an.onclick = bedeutungDialog;', e: '', trifft: /C: ein Tipp zeigt|läuft durch/ },
  { name: 'ausgeschaltet startet das Modell doch', datei: A, a: 'if (EINST.bedeutung) bedeutungBeimStart();', e: 'bedeutungStarten({ einordnen: false });', trifft: /C: / },
  { name: 'geänderte Dokumente bleiben beim alten Stand', datei: A, a: ' || (e.stand !== undefined && e.stand !== d.updatedAt)', e: '', trifft: /ein geändertes Dokument/ },
  { name: 'neue Dokumente werden nicht nachgeordnet', datei: A, a: 'bedeutungZeichnen(); nachordnen(); }', e: 'bedeutungZeichnen(); }', trifft: /Pause|geht es von selbst/ },
  { name: 'keine Pause', datei: A, a: 'while (anderesRechnet() &&', e: 'while (false &&', trifft: /macht das Einordnen Pause/ },
  { name: 'die Pause der Hülle zählt nicht', datei: A, a: '_ruhe > 0 || huelleRechnet() ||', e: '_ruhe > 0 ||', trifft: /WFPEinordnenPause/ },
  { name: 'die Trefferliste wird nach jedem Dokument neu gebaut', datei: A, a: 'if (reihe(neu) !== reihe(alt)) zeichneBibliothek();', e: 'if (true) zeichneBibliothek();', trifft: /ohne Einfluss auf die Reihenfolge/ },
  { name: 'die Liste springt unter dem Finger', datei: A, a: 'while (_finger && jetztFrage() === q)', e: 'while (false)', trifft: /keine Taste und kein Finger/ },
  { name: 'ein fehlendes Modell wird von selbst geladen', datei: A, a: 'if (await modellDa() && BED', e: 'if (BED', trifft: /nicht mehr auf dem Gerät/ },
  { name: 'das Sieb verliert kurze Wörter', datei: S, a: "|| !!(s.kurz && s.kurz.test(", e: "|| !!(false && s.kurz.test(", trifft: /schnelle Sieb|„AU“/ },
  { name: 'alle Karten in einem Zug', datei: A, a: 'const KARTEN_SOFORT = 40,', e: 'const KARTEN_SOFORT = 9999,', trifft: /E: große Bibliothek/ },
  { name: 'der Rest der Karten fehlt', datei: A, a: 'if (rest.length) kartenNachlegen(g, rest, FUND, _kartenLauf);', e: '', trifft: /E: große|läuft durch/ },
  { name: 'weit unten springt die Seite', datei: A, a: 'Math.max(KARTEN_SOFORT, bisHierhin(g))', e: 'KARTEN_SOFORT', trifft: /springt nicht/ },
  { name: 'nachgelegte Karten sind nicht gebunden', datei: A, a: 'kartenBinden(neu, FUND); marke', e: 'marke', trifft: /nachgelegte Karte/ },
  { name: 'die Hülle kann die Sortierung nicht umdrehen', datei: A, a: 'if (umgedreht()) sicht.reverse();', e: '', trifft: /WFPListeUmgedreht/ },
  { name: 'angehalten gilt nicht über das Neuladen', datei: A, a: "if (!EINST.bedeutung || EINST.bedAngehalten ||", e: 'if (!EINST.bedeutung ||', trifft: /angehalten sagt/ },
  { name: 'das Ergebnis verschweigt, was fehlt', datei: A, a: "${offen || ordnet ? '' : ' hidden'}", e: "${ordnet ? '' : ' hidden'}", trifft: /angehalten sagt/ },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Skripte kopieren, die großen Ordner nur verlinken */
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-alltag-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = k => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/alltagssuche.mjs')], { env: { ...process.env, WURZEL: k }, timeout: 300000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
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
