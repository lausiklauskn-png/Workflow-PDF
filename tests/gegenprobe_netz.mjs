/* Gegenprobe zu tests/netz.mjs („Im Netz antworten“, Klaus 2026-10-31): baut in einer WEGWERF-KOPIE je einen Fehler ein.
   Jeder Fall muss die Probe umwerfen — mit einer roten Zeile, die zu ihm passt („trifft"). NUR_ANKER=1 prüft nur die Anker
   (ohne Browser), NUR_FALL="…" fährt nur passende Fälle. Nicht in npm test (dauert); Aufruf: node tests/gegenprobe_netz.mjs */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const N = 'assets/netz.js';
const FAELLE = [
  { name: 'Korpus-Vektoren als Liste statt Float32Array', datei: N,
    anker: "const vek = v => (v instanceof Float32Array ? v : (v && typeof v.length === 'number' ? Float32Array.from(v) : null));",
    ersatz: "const vek = v => (v && typeof v.length === 'number' ? Array.from(v) : null);", trifft: /Float32Array/ },
  { name: 'Filter prüft nicht je Frage, ob ein eigenes Netz steht', datei: N,
    anker: "      if (typeof istEigen !== 'function' || !istEigen()) return [];\n", ersatz: '', mit: [["      if (!istEigen()) return [];   // während der Suche gewechselt\n", '']], trifft: /A4 der Filter/ },
  { name: 'EIGEN: Netzwechsel während der Suche fällt dem Filter nicht auf', datei: N, anker: "      if (!istEigen()) return [];   // während der Suche gewechselt\n", ersatz: '', trifft: /A4 der Filter/ },
  { name: 'EIGEN: der Bestand wird allgemein in Modul 04 angemeldet', datei: N, anker: "      return { ok: true, anzahl: lauf.anzahl", ersatz: "      m.setLocalCorpus(korpus); return { ok: true, anzahl: lauf.anzahl", trifft: /C Modul 05/ },
  { name: 'EIGEN: Modul 23 meldet ihn über prepareCorpus an', datei: N, anker: "      r.configure({ match: antwortFilter(m", ersatz: "      r.configure({ prepareCorpus: korpus, match: antwortFilter(m", trifft: /A1 der Bestand ist nirgends/ },
  { name: 'EIGEN: öffentlich lässt es sich einschalten', datei: N, anker: "    if (!eigen()) { aus(); return { ok: false, grund: NUR_EIGEN }; }\n    if (!m", ersatz: "    if (!m", mit: [["      if (!eigen()) { aus(); return { ok: false, grund: NUR_EIGEN }; }   // das Modell", "      // das Modell"]], trifft: /A0 / },
  { name: 'EIGEN: nach dem Laden des Modells wird nicht noch einmal nachgesehen', datei: N, anker: "      if (!eigen()) { aus(); return { ok: false, grund: NUR_EIGEN }; }   // das Modell", ersatz: "      // das Modell", trifft: /A4 Netz wechselt beim Einschalten/ },
  { name: 'EIGEN: der Riegel sieht nicht aufs Netz', datei: N, anker: "(lauf.beginnt || nachsehen()) && eigen();", ersatz: "lauf.an || lauf.beginnt;", mit: [["if (!eigen() || !hoert) aus();", "if (!hoert) aus();"]], trifft: /A4 Netz/ },
  { name: 'EIGEN: ein offener Raum gilt als eigenes Netz', datei: N, anker: "r._meta.network === 'eigen'", ersatz: "r._meta.network !== 'oeffentlich'", trifft: /A0 ein offener Raum/ },
  { name: 'EIGEN: im Mycel-Fenster ausgeschaltet, hier steht weiter „an“', datei: N, anker: "if (!eigen() || !hoert) aus();", ersatz: "if (!eigen()) aus();", trifft: /A4 im Mycel-Fenster/ },
  { name: 'EIGEN: gemerktes „an“ verbindet auch öffentlich', datei: N, anker: "    if (rdv() && eigen() && W.SbkimMatch && modellDa()) {", ersatz: "    if (rdv() && W.SbkimMatch && modellDa()) { rdv().connectAndAnnounce({});", trifft: /A7 gemerktes „an“: im öffentlichen/ },
  { name: 'EIGEN: Modul 05 bekommt die Erlaubnis mit', datei: N, anker: "    r.configure({ canAnswer: darfAntworten });\n", ersatz: "    r.configure({ canAnswer: darfAntworten }); if (W.SbkimAnastomose) W.SbkimAnastomose.configure({ canAnswer: darfAntworten });\n", trifft: /C Modul 05/ },
  { name: 'EIGEN: Modul 23 prüft beim Verpacken nicht, ob es noch dasselbe Netz ist', datei: 'sbkim/23_rendezvous.js', anker: "if (net !== netzBeimStart) return;          // vor dem Verpacken", ersatz: '', mit: [["if (net !== netzBeimStart) return;          // unmittelbar vor dem Senden", '']], trifft: /C Netzwechsel nach der letzten Erlaubnis/ },
  { name: 'EIGEN: der Vektor der App kommt aus Dateinamen', datei: 'assets/siegel-inhalt.js', anker: '    nodeType: "hybrid",', ersatz: '    nodeType: "hybrid", sampleContent: function () { return ["x"]; },', trifft: /C zurück im öffentlichen Netz: die Karte/ },
  { name: 'Briefende fehlt (nur die ersten Abschnitte)', datei: N,
    anker: 'return [...a.slice(0, max - e), ...a.slice(a.length - e)];', ersatz: 'return a.slice(0, max);', trifft: /Briefende/ },
  { name: 'Korpus nicht live (feste Liste nach enableAnswering)', datei: N,
    anker: 'texte: () => texteLive, bestand: korpus }', ersatz: 'texte: () => texteLive, bestand: (l => () => (l = l || korpus()))(null) }', trifft: /A3/ },
  { name: 'ohne Ausschnitt mit Seitentext', datei: N,
    anker: '    if (lauf.mitAusschnitt) {\n      const k = korpusMitAusschnitt', ersatz: '    if (true) {\n      const k = korpusMitAusschnitt', trifft: /A1/ },
  { name: 'RIEGEL: der Klebstoff setzt ihn nicht', datei: 'assets/sbkim-init.js', anker: 'window.WFPNetz.riegeln();', ersatz: ';', trifft: /B echtes Modul 23/ },
  { name: 'RIEGEL: sagt immer Ja', datei: N, anker: '    if (!wir()) return false;\n', ersatz: '    if (!eigen()) return false;\n', trifft: /A6 ausgeschaltet/ },
  { name: 'RIEGEL: die Hülle überschreibt ihn', datei: N, anker: 'o = Object.assign({}, o, { canAnswer: darfAntworten });', ersatz: '', trifft: /A6 das Ja der Hülle/ },
  { name: 'RIEGEL: er überschreibt die Hülle', datei: N, anker: 'fremderRiegel = o.canAnswer;', ersatz: '', trifft: /A6 die Hülle sperrt/ },
  { name: 'RIEGEL: eine falsche Angabe zählt als Ja', datei: N, anker: "if (typeof fremderRiegel !== 'function') return false;", ersatz: "if (typeof fremderRiegel !== 'function') return true;", trifft: /A6 eine falsche/ },
  { name: 'RIEGEL: beim Einschalten ausgeschaltet, trotzdem an', datei: N, anker: ' && lauf === dieser && dieser.beginnt && eigen();', ersatz: ';', trifft: /A6 noch beim Einschalten/ },
  { name: 'MODELL: ohne Modell schaltet es trotzdem ein', datei: N, anker: 'if (!(await e.ladeVomGeraet())) {', ersatz: 'if (false) {', trifft: /A8 kein Modell/ },
  { name: 'MODELL: statt still nachzusehen wird init gerufen', datei: N, anker: "else if (typeof e.ladeVomGeraet === 'function')", ersatz: 'else if (false)', trifft: /A8 / },
  { name: 'MODELL: „ohne Modell“ von Modul 23 wird verschwiegen', datei: N, anker: 'dieser.ohneModell = !!res.ohneModell;', ersatz: '', trifft: /A8 Modul 23/ },
  { name: 'Abschnitt fehlt in den Einstellungen', datei: 'assets/app.js',
    anker: "      ${window.WFPNetz ? WFPNetz.abschnittHtml() : ''}\n", ersatz: '', trifft: /B Abschnitt/ }
];

let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const nur = process.env.NUR_FALL;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) { const s = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8'); if ([[f.anker], ...(f.mit || [])].some(([a]) => s.split(a).length !== 2)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-netz-'));
const kopieren = () => {
  fs.rmSync(kopie, { recursive: true, force: true }); fs.mkdirSync(kopie);
  for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(kopie, e), { recursive: true });
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(kopie, 'node_modules'));
};
const tausche = (datei, anker, ersatz) => {
  const f = path.join(kopie, datei), s = fs.readFileSync(f, 'utf8');
  if (s.split(anker).length !== 2) return false;
  fs.writeFileSync(f, s.replace(anker, () => ersatz)); return true;
};
const lauf = () => spawnSync('node', [path.join(kopie, 'tests/netz.mjs')], { env: { ...process.env, WF_WURZEL: kopie }, encoding: 'utf8', timeout: 600000 });
kopieren();
const basis = lauf();
if (basis.status !== 0) { console.log('Ausgangslage ist schon rot — Gegenprobe misst nichts.\n' + (basis.stdout || '').slice(-1500) + '\n' + (basis.stderr || '').slice(-800)); process.exit(2); }
for (const f of FAELLE) {
  if (nur && !f.name.includes(nur)) continue;
  kopieren();
  if (![[f.anker, f.ersatz], ...(f.mit || [])].every(([a, e]) => tausche(f.datei, a, e))) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  const r = lauf(); const rote = (r.stdout || '').split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name + (r.status ? '  (Status ' + r.status + ')\n' + (r.stderr || '').slice(-400) : '')); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)\n      ' + rote.join('\n      ').slice(0, 500)); }
}
fs.rmSync(kopie, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
