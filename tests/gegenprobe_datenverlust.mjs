/* Gegenprobe zu tests/anhang-wechsel.mjs und tests/datensatz-aendern.mjs: in einer WEGWERF-KOPIE je ein Stück der Behebung (1.2.5)
   wegnehmen; jeder Fall muss seine Probe mit passender roter Zeile umwerfen.
   NUR_ANKER=1 prüft nur die Anker, NUR_FALL="…" nur passende Fälle. Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', B = 'assets/briefkopf-ansicht.js', D = 'assets/db.js', AW = 'anhang-wechsel', DA = 'datensatz-aendern';
const FAELLE = [
  { name: 'ANHANG: vor dem Schreiben wird das Dokument nicht geprüft', datei: A, probe: AW, trifft: /B ist byte-gleich/,
    ersetzen: [["if (!anhangHier(id)) { pdf.destroy(); return await abgebrochen(); }\n        if (S.bytes !== bytes) { pdf.destroy(); continue; }", ''], ['await DB.putFile(id, neu); geschrieben', 'await DB.putFile(S.doc.id, neu); geschrieben']] },
  { name: 'ANHANG: die Kennung wird erst nach dem Lesen der Dateien festgehalten', datei: A, probe: AW, trifft: /Datei lesen“: B ist byte-gleich/,
    ersetzen: [['await seitenAnhaengen(teile, id);', 'await seitenAnhaengen(teile, S.doc.id);']] },
  { name: 'ANHANG: eine inzwischen geänderte Datei wird überschrieben', datei: A, probe: AW, trifft: /Datei inzwischen geändert/,
    ersetzen: [['if (S.bytes !== bytes) { pdf.destroy(); continue; }', '']] },
  { name: 'ANHANG: zwei Anhänge laufen zugleich', datei: A, probe: AW, trifft: /zweimal zugleich/,
    ersetzen: [['_anhangKette.then(() => anhangLauf(teile, id, sonst))', 'anhangLauf(teile, id, sonst)']] },
  { name: 'ANHANG: beim Schließen während des Schreibens fehlt die Seitenzahl', datei: A, probe: AW, trifft: /geschlossen während des Schreibens/,
    ersetzen: [["pdf.destroy(); await WFP.dbAendern(DB, 'docs', id, d => { d.pages = mitNeuen(d.pages); });", 'pdf.destroy();']] },
  { name: 'ANHANG: Öffnen liest zwischen Datei und Seitenzahl', datei: A, probe: AW, trifft: /sofort wieder geöffnet/,
    ersetzen: [['if (_anhangSchreibt) await _anhangSchreibt; ', '']] },
  { name: 'ANHANG: der Abbruch bleibt still', datei: A, probe: AW, trifft: /die Meldung sagt es/,
    ersetzen: [["'Anhängen abgebrochen: Es ist inzwischen ein anderes Dokument offen.'", "''"]] },
  { name: 'ANHANG: der Scan hängt an dem Dokument, das gerade offen ist', datei: A, probe: AW, trifft: /Foto\/Scan-Weg: nach dem Wechsel/,
    ersetzen: [['await seitenAnhaengen([bytes], fuer, eigenes(bytes, info));', 'await seitenAnhaengen([bytes], S.doc.id, eigenes(bytes, info));']] },
  { name: 'ANHANG: der Scan geht beim Wechsel verloren', datei: A, probe: AW, trifft: /eigenes Dokument im Ordner von A/,
    ersetzen: [['await seitenAnhaengen([bytes], fuer, eigenes(bytes, info));', 'await seitenAnhaengen([bytes], fuer);']] },
  { name: 'ANHANG: Getipptes geht beim Wechsel verloren', datei: A, probe: AW, trifft: /getippt und sofort gewechselt/,
    ersetzen: [['if (_st) await speichernJetzt(); ', ''], ['if (_st) speichernJetzt(); ', '']] },
  { name: 'DATENSATZ: die Prüfung schreibt den ganzen Datensatz zurück', datei: A, probe: DA, trifft: /Prüfung: Name und Feldwert/,
    ersetzen: [["await WFP.dbAendern(DB, 'docs', id, d => { d.pruefung = r; })", "await (async () => { const d = await DB.get('docs', id); if (!d) return null; d.pruefung = r; await DB.put('docs', d); return d; })()"]] },
  { name: 'DATENSATZ: der Befund steht nicht schon vor dem Schreiben im Arbeitsspeicher', datei: A, probe: DA, trifft: /der Befund steht am Dokument/,
    ersetzen: [["      merken();\n      if (!await WFP.dbAendern", '      if (!await WFP.dbAendern']] },
  { name: 'DATENSATZ: die Frage ab 61 Seiten schreibt den ganzen Datensatz zurück', datei: A, probe: DA, trifft: /Umbenennen dazwischen bleibt/,
    ersetzen: [["await WFP.dbAendern(DB, 'docs', d.id, x => { x.pruefGefragt = d.pruefGefragt; });", "const dd = await DB.get('docs', d.id); if (dd) { dd.pruefGefragt = d.pruefGefragt; await DB.put('docs', dd); }"]] },
  { name: 'DATENSATZ: der Briefkopf schreibt den Stand der Bibliothek zurück', datei: B, probe: DA, trifft: /Briefkopf: Name und Feldwert/,
    ersetzen: [['    return merken(id, neu);\n', "    d.briefkopf = neu; await N.DB.put('docs', d); return true;\n"]] },
  { name: 'DATENSATZ: Lesen überschreibt Hand-Angaben', datei: B, probe: DA, trifft: /von Hand wird vom Lesen nicht/,
    ersetzen: [['if (!hand && x.briefkopf && x.briefkopf.hand) return false;', ''], ['if (!d || (d.briefkopf && d.briefkopf.hand)) return false;', 'if (!d) return false;']] },
  { name: 'DATENSATZ: aendern liest und schreibt in zwei Transaktionen', datei: D, probe: DA, trifft: /Prüfung: Name und Feldwert|20 zugleich/,
    ersetzen: [["    if (typeof db.aendern === 'function') return db.aendern(store, id, fn);\n", '']] },
  { name: 'DATENSATZ: ohne DB.aendern (Pro-App) gibt es keinen Rückfall', datei: D, probe: DA, trifft: /Pro-App/,
    ersetzen: [["if (typeof db.aendern === 'function') return", 'return']] },
];
const zahl = (t, a) => t.split(a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const lebt = f => { const t = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8'); return f.ersetzen.every(([a]) => zahl(t, a) === 1); };
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-dv-'));
for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(kopie, e), { recursive: true });
const lauf = probe => spawnSync('node', [path.join(WURZEL, 'tests', probe + '.mjs')], { env: { ...process.env, WURZEL: kopie }, encoding: 'utf8', timeout: 600000 });
for (const p of [AW, DA]) { const b = lauf(p); if (b.status !== 0) { console.log('Ausgangslage ist schon rot: ' + p + '\n' + (b.stdout || '').slice(-1500)); fs.rmSync(kopie, { recursive: true, force: true }); process.exit(2); } }
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  const heil = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8');
  fs.writeFileSync(path.join(kopie, f.datei), f.ersetzen.reduce((t, [a, e]) => t.replace(a, () => e), heil));
  const r = lauf(f.probe); fs.writeFileSync(path.join(kopie, f.datei), heil);
  const rote = (r.stdout || '').split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
}
fs.rmSync(kopie, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
