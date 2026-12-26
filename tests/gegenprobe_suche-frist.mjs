/* Gegenprobe zu tests/suche-frist.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter
   Zeile umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', B = 'assets/bedeutung.js', D = 'assets/stand.js';
const FAELLE = [
  { name: 'Standby zählt als Wartezeit', teil: 'A', datei: B, a: 'z = Math.min(d, takt * 3)', e: 'z = d', trifft: /Standby/ },
  { name: 'Fortschritt setzt die Frist nicht zurück', teil: 'A', datei: B, a: 'if (o.lebt && o.lebt()) wach = 0;', e: '', trifft: /solange etwas vorangeht/ },
  { name: 'die Frist je Block kennt das Gerät nicht', teil: 'A', datei: B, a: 'msStueck ? 10 * msStueck * n : Infinity', e: '0', trifft: /Frist je Block/ },
  { name: 'die Kennung steht auch beim heutigen Modell im Fingerabdruck', teil: 'AH', datei: B, a: 'modell && modell !== MODELL_ALT', e: 'modell', trifft: /heutige Modell ändert/ },
  { name: 'kein Wächter beim Rechnen', teil: 'C', datei: B, a: 'if (wach >= ms) nein(', e: 'if (false) nein(', trifft: /C: bleibt es stumm/ },
  { name: 'kein Neustart', teil: 'B', datei: A, a: 'if (lauf === (BED.lauf03 || 0)) await modellFrisch();', e: 'throw e;', trifft: /B: verstummt/ },
  { name: 'nach dem Neustart rechnet weiter das alte Modul', teil: 'B', datei: A, a: 'BED.rechenteil = null; await skriptLaden(MODUL03);', e: 'BED.rechenteil = null;', trifft: /B: verstummt/ },
  { name: 'der stumme Rechenteil bleibt im Speicher', teil: 'BL', datei: A, a: 'if (r) r.terminate();', e: '', trifft: /B: … der stumme|L: … der stumme/ },
  { name: 'window.Worker bleibt ersetzt', teil: 'L', datei: A, a: 'if (merken && window.Worker === merken) window.Worker = alt;', e: '', trifft: /L: … der stumme/ },
  { name: 'der Block nach dem Neustart fehlt', teil: 'B', datei: A, a: '16 - k % 16 : 1)); let vs, ms;', e: '16 - k % 16 : 1)); let vs, ms; if (BED.lauf03 && !BED.x && k + 32 < st.length) { BED.x = 1; teil.splice(0, 16, ...st.slice(k + 16, k + 32)); }', trifft: /B: / },
  { name: 'die Leiste verschweigt den Neustart', teil: 'B', datei: A, a: "if (BED.neustart && (z === 'bereit' || z === 'ordnet'))", e: 'if (false)', trifft: /sagt den Neustart/ },
  { name: 'nach dem Scheitern steht wieder „bereit“', teil: 'D', datei: A, a: "BED.zustand = 'fehler'; BED.fehlerArt", e: "BED.zustand = 'bereit'; BED.fehlerArt", trifft: /D: / },
  { name: 'ein Fehler beim Einordnen geht still unter', teil: 'D', datei: A, a: "catch (e) { console.warn('Einordnen', e); modellTot(e); }", e: "catch (e) { console.warn('Einordnen', e); }", trifft: /D: / },
  { name: 'unter den Worttreffern fehlt der Grund', teil: 'C', datei: A, a: "    if (BED.zustand === 'fehler') return { html:", e: "    if (false) return { html:", trifft: /C: die Treffer nach Wörtern/ },
  { name: '„Erneut versuchen“ in der Trefferliste tut nichts', teil: 'C', datei: A, a: 'if (er) er.onclick = bedErneut;', e: '', trifft: /C: „Erneut versuchen“/ },
  { name: 'ein schlechtes Dokument hält alle auf', teil: 'E', datei: A, a: 'if (e2 && e2.fehlt) throw e2;', e: 'throw e2;', trifft: /E: ein Dokument/ },
  { name: 'das gescheiterte Dokument wird verschwiegen', teil: 'E', datei: A, a: '(offen && BED.gescheitert.size ?', e: '(false ?', trifft: /E: … die Leiste/ },
  { name: 'die Suche wartet ohne Wächter', teil: 'F', datei: A, a: 'v: (await rechnen(async () => vekPruefen(await Promise.all(fassungen.map(f => window.SbkimEmbedding.embedQuery(f))), fassungen.length), BD.FRIST.frage + (BED.blockFrist || 0)).catch(e => { modellTot(e); throw e; })).v', e: 'v: await Promise.all(fassungen.map(f => window.SbkimEmbedding.embedQuery(f)))', trifft: /F: / },
  { name: 'das Modell wird ungefragt geladen', teil: 'G', datei: A, a: 'if (!await modellDa()) throw Object.assign(', e: 'if (false) throw Object.assign(', trifft: /G: liegt das Modell/ },
  { name: 'Vektoren eines anderen Modells zählen weiter', teil: 'H', datei: A, a: 'if (k.sig && BD.modellVon(k.sig) !== BED.modell) { BED.neuesModell = true; continue; }', e: '', auch: [['BD.signatur(st, BED.modell)', 'BD.signatur(st)']], trifft: /H: anderes Modell/ },
  { name: 'der Modellwechsel wird verschwiegen', teil: 'H', datei: A, a: '(offen && BED.neuesModell ?', e: '(false ?', trifft: /H: anderes Modell/ },
  { name: '„Im Netz antworten“ mischt Modelle', teil: 'H', datei: 'assets/netz.js', a: 'if (BD && BD.modellVon && BD.modellVon(k.sig) !== BD.kennung(W.SbkimEmbedding)) continue;', e: '', trifft: /Im Netz antworten/ },
  { name: 'voller Speicher bleibt ungesagt', teil: 'I', datei: A, a: "if (BED.speicherVoll && (z === 'bereit' || z === 'ordnet'))", e: 'if (false)', trifft: /I: Speichern/ },
  { name: 'jedes Schreiben wartet wieder', teil: 'I', datei: A, a: '    if (BED.speicherVoll) return;\n', e: '', trifft: /nicht jedes weitere Schreiben|I: hängt das Lesen/ },
  { name: 'ein hängendes Schreiben hält das Einordnen auf', teil: 'I', datei: A, a: 'if (await WFP.mitFrist(fn())) return;', e: 'await fn(); return;', trifft: /I: Speichern hängt/ },
  { name: 'ohne gespeicherten Seitentext zählt nur der Name', teil: 'I', datei: A, a: "catch (e) { console.warn('Seitentext nicht gespeichert', e); } try {", e: "catch (e) { return; } try {", trifft: /auch der Seitentext/ },
  { name: 'ein hängendes Lesen hält die Suche auf', teil: 'I', datei: A, a: "(await BD.wachFrist(Promise.all(ids.slice(i, i + 64).map(id => DB.get('vektoren', id))), WFP.speicherFrist)).v", e: "(await Promise.all(ids.slice(i, i + 64).map(id => DB.get('vektoren', id))))", trifft: /I: hängt das Lesen/ },
  { name: '„bereit“ mit null Dokumenten', teil: 'J', datei: A, a: "h(drin ? 'Suche nach Bedeutung an", e: "h(true ? 'Suche nach Bedeutung an", trifft: /J: leere Bibliothek/ },
  { name: 'leerer Bestand heißt „passt nichts“', teil: 'J', datei: A, a: 'if (!e.r.alle.length) return', e: 'if (false) return', trifft: /J: ist noch nichts/ },
  { name: 'fehlende Listen gelten als Schaden', teil: 'K', datei: D, a: '[d.pages, d.fields].some(l => l != null && !(', e: '[d.pages, d.fields].some(l => !(', trifft: /K: Dokumente ohne/ },
  { name: 'fehlende Seiten bleiben leer', teil: 'K', datei: A, a: 'ohneLuecken(d, info);\n    const seiten', e: 'ohneLuecken(d);\n    const seiten', auch: [['if (d) ohneLuecken(d, info);', 'if (d) ohneLuecken(d);']], trifft: /K: … und lassen sich öffnen/ },
  { name: 'Unpassendes verschwindet wieder', teil: 'K', datei: D, a: 'd.beiseite = Object.assign(', e: 'Object.assign(', trifft: /K: unpassende/ },
  { name: 'das Beiseitelegen wird nicht gesagt', teil: 'K', datei: A, a: 'if (beiseite.length) _beiseite.add(d);', e: '', trifft: /K: … es wird gesagt/ },
];
const paare = f => [[f.a, f.e], ...(f.auch || [])];
const lebt = f => { const t = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8'); return paare(f).every(([a]) => t.split(a).length === 2); };
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Skripte kopieren, die großen Ordner nur verlinken */
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-frist-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, teil = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/suche-frist.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: teil }, timeout: 300000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, paare(f).reduce((t, [a, e]) => t.replace(a, () => e), heil));
    const rote = (await lauf(k, f.teil)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
