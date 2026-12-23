/* Gegenprobe zu tests/autopruefung.mjs: je ein Fehler in einer WEGWERF-KOPIE, jeder muss die Probe mit passender roter Zeile umwerfen.
   NUR_ANKER=1 prüft nur die Anker. Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js';
const FAELLE = [
  { name: 'Öffnen startet keine Prüfung', datei: A, anker: "    autoPruefen(d);   // Prüfung auf versteckte Anweisungen: bis 60 Seiten von selbst, danach (Klaus 2026-12-10)", ersatz: '', trifft: /ohne Tipp/ },
  { name: 'Prüfung läuft gleichzeitig mit der Texterkennung', datei: A, anker: "    if (n <= AUTO_PRUEF_MAX) { _ocrKette = _ocrKette.then(async () => { if (pruefbar(akt())) { await pruefungNachholen([d.id]); await PRUEF.kette; } }).catch(() => {}); return; }", ersatz: "    if (n <= AUTO_PRUEF_MAX) { pruefungNachholen([d.id]); return; }", trifft: /nie gleichzeitig/ },
  { name: 'große Dokumente werden ohne Frage geprüft', datei: A, anker: 'const AUTO_PRUEF_MAX = 60;', ersatz: 'const AUTO_PRUEF_MAX = 600;', trifft: /Großes Dokument|ohne Antwort/ },
  { name: 'die Frage kommt bei jedem Öffnen', datei: A, anker: '    if (d.pruefGefragt && (!pruefungUeberholt(akt()) || PRUEF.erneuert.has(d.id))) return;\n', ersatz: '', trifft: /keine Frage mehr/ },
  { name: 'Abbrechen verwirft das Ergebnis nicht', datei: A, anker: "      if (PRUEF.verwerfen.has(id) || r.abgebrochen) { PRUEF.verwerfen.delete(id); PRUEF.laufend.delete(id); markeErneuern(id); return; }\n", ersatz: '', trifft: /Abbrechen/ },
  // Seitengrenze (Prüfkern aus Auslieferungsprüfer #67, 2026-12-10)
  { name: 'GRENZE: alte Grenze 10 – Seite 15 bleibt ungelesen', datei: A, anker: '    ocrSeitenMax: seiten > AUTO_PRUEF_MAX ? Infinity : AUTO_PRUEF_MAX,', ersatz: '    ocrSeitenMax: 10,', trifft: /Seite 15 von 20|ocrSeitenMax 60|ALLE Seiten/ },
  { name: 'GRENZE: Optionen erreichen den Prüfkern nicht (eingang.js)', datei: 'assets/eingang.js', anker: '      const r = opt ? await A.pruefe(name, b, opt) : await A.pruefe(name, b);', ersatz: '      const r = await A.pruefe(name, b);', trifft: /Seite 15 von 20|Seite x von n|anhalten|wirklich an/ },
  { name: 'GRENZE: „Ja“ prüft nur bis 60 statt alle Seiten', datei: A, anker: '    ocrSeitenMax: seiten > AUTO_PRUEF_MAX ? Infinity : AUTO_PRUEF_MAX,', ersatz: '    ocrSeitenMax: AUTO_PRUEF_MAX,', trifft: /ALLE Seiten/ },
  { name: 'GRENZE: Abbrechen hält den Prüfkern nicht an', datei: A, anker: '    abbrechen: () => PRUEF.verwerfen.has(id)\n', ersatz: '    abbrechen: () => false\n', trifft: /wirklich an/ },
  { name: 'GRENZE: kein „Seite x von n“ an der Marke', datei: A, anker: "      + (st && st.n ? ` <span data-pruef-stand>Seite ${st.i} von ${st.n}</span>` : '')\n", ersatz: '', trifft: /Seite x von n/ },
];
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) { const s = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8'); if (s.split(f.anker).length !== 2) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-autopruefung-'));
const kopieren = () => { fs.rmSync(kopie, { recursive: true, force: true }); fs.mkdirSync(kopie);
  for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(kopie, e), { recursive: true });
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(kopie, 'node_modules')); };
const tausche = (datei, anker, ersatz) => { const f = path.join(kopie, datei), s = fs.readFileSync(f, 'utf8'); if (s.split(anker).length !== 2) return false; fs.writeFileSync(f, s.replace(anker, () => ersatz)); return true; };
const lauf = () => spawnSync('node', [path.join(kopie, 'tests/autopruefung.mjs')], { env: { ...process.env, WURZEL: kopie }, encoding: 'utf8', timeout: 600000 });
kopieren();
const b = lauf(); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + (b.stdout || '').slice(-1500)); process.exit(2); }
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  kopieren();
  if (!tausche(f.datei, f.anker, f.ersatz)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  const r = lauf(); const rote = (r.stdout || '').split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
}
fs.rmSync(kopie, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
