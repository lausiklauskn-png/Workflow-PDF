/* Gegenprobe zu tests/herkunft.mjs, tests/lesekern.mjs und tests/stapel.mjs: baut in einer WEGWERF-KOPIE je einen Fehler ein.
   Jeder Fall muss seine Probe umwerfen — mit einer roten Zeile, die zu ihm passt („trifft").
   NUR_ANKER=1 prüft nur die Anker (Sekunden). NUR_FALL="…" fährt nur passende Fälle. Nicht in npm test (dauert ~15 min).
   ⚠ Chromium stürzt ab, wenn TMPDIR ein langer Pfad ist — ohne TMPDIR fahren (Lehre aus gegenprobe_eingang). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ST = 'assets/stapel.js', AN = 'assets/lesekern-anschluss.js';
const FAELLE = [
  { name: 'HERKUNFT: ein Byte im Lesekern geändert', probe: 'herkunft', datei: 'assets/lesekern/seite-putzen.js', anker: 'var FASSUNG = 3;', ersatz: 'var FASSUNG = 3; ', trifft: /byte-gleich|Hauptpin/ },
  { name: 'HERKUNFT: Stapel-Kern von Hand geändert', probe: 'herkunft', datei: 'assets/stapel/erkennung.js', anker: 'export const TRENNBLATT_SCHWELLE = 0.85;', ersatz: 'export const TRENNBLATT_SCHWELLE = 0.5;', trifft: /Ergebnis gleich dem Pin|neu erzeugt/ },
  { name: 'HERKUNFT: Quelle des Stapel-Kerns geändert', probe: 'herkunft', datei: 'tools/stapel-quelle/erkennung.ts', anker: 'export const SCHNITT_AB = 4;', ersatz: 'export const SCHNITT_AB = 3;', trifft: /Quelle unverändert/ },
  { name: 'LESEKERN: Putzen nie eingeschaltet', probe: 'lesekern', datei: AN, anker: '    an: an,\n', ersatz: '    an: function () { return false; },\n', trifft: /geputzt|Putzen wirkt|PSM 3/ },
  { name: 'LESEKERN: Fassung 1 zurück – fast leere Seite wird schwarz', probe: 'lesekern', datei: 'assets/lesekern/seite-putzen.js', anker: 'while (lo < P.schwarzBis && (n2 += hist[lo]) < grenze) lo++;', ersatz: 'while (lo < 255 && (n2 += hist[lo]) < grenze) lo++;', trifft: /fast leere Seite/ },
  { name: 'LESEKERN: Fassung 2 zurück – keine Höhe der Schrift auf schiefen Seiten', probe: 'lesekern', datei: 'assets/lesekern/seite-putzen.js', anker: "if (art === 'lines' || art === 'words') schriftAn(o);", ersatz: '', trifft: /die Höhe der Schrift bleibt|folgen der Schrift/ },
  { name: 'LESEKERN: „Genau“ kennt den Winkel der Schrift nicht', probe: 'lesekern', datei: 'assets/lesekern/paddle-leser.js', anker: 'return { winkel: a * 180 / Math.PI, hoehe: v1 - v0,', ersatz: 'return { winkel: 0, hoehe: v1 - v0,', trifft: /genau: 6,5° schief/ },
  { name: 'LESEKERN: Rechenfäden holen ihre Datei wieder selbst (Windows hängt)', probe: 'lesekern', datei: 'assets/lesekern/paddle-leser.js', anker: 'if (eigene) { innereAlsBlob(t);', ersatz: 'if (eigene) {', trifft: /ohne zu hängen/ },
  { name: 'LESEKERN: Prüfkern wird mitgeputzt', probe: 'lesekern', datei: AN, anker: "auslassen: function () { var j = vomPruefkern(); if (j) stand.ausgelassen++; return j; },", ersatz: 'auslassen: function () { return false; },', trifft: /pruefer-anhang/ },
  { name: 'LESEKERN: Wahl „Genau“ wird nicht gemerkt', probe: 'lesekern', datei: AN, anker: "function waehlen(w) { try { localStorage.setItem(LESER, w === 'genau' ? 'genau' : 'schnell'); } catch (_) {} }", ersatz: 'function waehlen(w) {}', trifft: /wirkt sofort|Neuladen/ },
  { name: 'STAPEL: Trennblatt wird nicht erkannt', probe: 'stapel', teil: 'B', datei: ST, anker: 'trennblatt: qr.gefunden,', ersatz: 'trennblatt: false,', trifft: /Trennblatt erkannt/ },
  { name: 'STAPEL: fremder QR-Code gilt als Trennblatt', probe: 'stapel', teil: 'B', datei: ST, anker: 'trennblatt: qr.gefunden,', ersatz: 'trennblatt: qr.treffer >= 0.2,', trifft: /fremder QR/ },
  { name: 'STAPEL: Hintergrund startet nicht von selbst', probe: 'stapel', teil: 'B', datei: ST, anker: "      const n = await starten((neu || []).filter(kandidat).map(d => d.id));", ersatz: '      const n = 0;', trifft: /Fortschritt sichtbar|ohne weiteren Tipp|abgebrochen/ },
  { name: 'STAPEL: abgewählter Schnitt bleibt', probe: 'stapel', teil: 'B', datei: ST, anker: 'if (p.schnitte.has(i)) p.schnitte.delete(i); else', ersatz: 'if (p.schnitte.has(i)) {} else', trifft: /abgewählter Schnitt/ },
  { name: 'STAPEL: Briefe gelten ohne Tipp als bestätigt', probe: 'stapel', teil: 'B', datei: ST, anker: 'stimmt: false, dateiname: null', ersatz: 'stimmt: true, dateiname: null', trifft: /gesperrt|bestätigten/ },
  { name: 'STAPEL: Korrektur geht nicht in den Text', probe: 'stapel', teil: 'B', datei: ST, anker: '      x.zeilen = x.zeilen.map((alt, j) => j === o.zeile ? K.wortKorrigieren(alt, o.s, o.l, neu) : alt);\n', ersatz: '', trifft: /Korrektur|unsicheres Wort/ },
  { name: 'STAPEL: lesbare Kopie ohne Textschicht', probe: 'stapel', teil: 'B', datei: ST, anker: 'zeilen: c.seiten.map(s => p.a.seiten[s].ocr ? (p.a.seiten[s].zeilen || []).map(geradeZeile) : null),', ersatz: 'zeilen: c.seiten.map(() => null),', trifft: /durchsuchbar/ },
  { name: 'STAPEL: Kopie auch bei ausgeschaltetem Schalter', probe: 'stapel', teil: 'B', datei: ST, anker: "    const kw = kopieWahl();\n    if (kw.an && window.showDirectoryPicker) await kopieOrdnerOeffnen();", ersatz: "    const kw = Object.assign(kopieWahl(), { an: true });\n    if (kw.an && window.showDirectoryPicker) await kopieOrdnerOeffnen();", trifft: /Schalter .*aus = keine Datei/ },
  { name: 'STAPEL: Zurückholen löscht die Briefe nicht', probe: 'stapel', teil: 'B', datei: ST, anker: "    for (const t of teile) { await N.DB.del('docs', t); await N.DB.del('files', t); }\n", ersatz: '', trifft: /Zurückholen/ },
  { name: 'MASSE: Abbrechen wirkt nicht', probe: 'stapel', teil: 'C', datei: ST, anker: 'abbrechen: () => LAUF.stopp,', ersatz: 'abbrechen: () => false,', trifft: /Abbrechen|Fortsetzen/ },
  { name: 'MASSE: Fortsetzen liest alles neu', probe: 'stapel', teil: 'C', datei: ST, anker: 'if (alt && alt.sig === sig(d))', ersatz: 'if (false && alt)', trifft: /Fortsetzen an der letzten Stelle/ },
];

let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const nur = process.env.NUR_FALL;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) { const s = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8'); if (s.split(f.anker).length !== 2) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-stapel-'));
const kopieren = () => {
  fs.rmSync(kopie, { recursive: true, force: true }); fs.mkdirSync(kopie);
  for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(kopie, e), { recursive: true });
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(kopie, 'node_modules'));
};
const tausche = (datei, anker, ersatz) => { const f = path.join(kopie, datei), s = fs.readFileSync(f, 'utf8'); if (s.split(anker).length !== 2) return false; fs.writeFileSync(f, s.replace(anker, () => ersatz)); return true; };
const lauf = f => spawnSync('node', [path.join(kopie, 'tests', f.probe + '.mjs')], { env: { ...process.env, WURZEL: kopie, NUR_TEIL: f.teil || '' }, encoding: 'utf8', timeout: 900000 });
kopieren();
for (const p of [...new Set(FAELLE.filter(f => !nur || f.name.includes(nur)).map(f => f.probe + '|' + (f.teil || '')))]) {
  const [probe, teil] = p.split('|'); const b = lauf({ probe, teil });
  if (b.status !== 0) { console.log(`Ausgangslage ${probe}${teil ? ' ' + teil : ''} ist schon rot — Gegenprobe misst nichts.\n` + (b.stdout || '').slice(-1500)); process.exit(2); }
}
for (const f of FAELLE) {
  if (nur && !f.name.includes(nur)) continue;
  kopieren();
  if (!tausche(f.datei, f.anker, f.ersatz)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  const r = lauf(f); const rote = (r.stdout || '').split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)\n      ' + rote.join('\n      ').slice(0, 300)); }
}
fs.rmSync(kopie, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
