/* Gegenprobe zu tests/anhang-wechsel.mjs, datensatz-aendern.mjs und datensatz-hintergrund.mjs: in WEGWERF-KOPIEN je ein Stück der Behebung (1.2.5/1.2.6)
   wegnehmen; jeder Fall muss seine Probe mit passender roter Zeile umwerfen.
   NUR_ANKER=1 prüft nur die Anker, NUR_FALL="…" nur passende Fälle, PARALLEL=1 einen nach dem anderen (sonst 3 zugleich,
   jeder Lauf in eigener Kopie). Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', B = 'assets/briefkopf-ansicht.js', D = 'assets/db.js', BI = 'assets/bildbeschreibung.js', ST = 'assets/stapel.js', DH = 'datensatz-hintergrund', AW = 'anhang-wechsel', DA = 'datensatz-aendern';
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
    ersetzen: [["pdf.destroy(); await WFP.dbAendern(DB, 'docs', id, d => { d.pages = mitNeuen(d.pages); befundUeberholt(d); WFP.PdfRein.vermerken(d, neu, weg); });", 'pdf.destroy();']] },
  { name: 'ANHANG: Öffnen liest zwischen Datei und Seitenzahl', datei: A, probe: AW, trifft: /sofort wieder geöffnet/,
    ersetzen: [['if (_anhangSchreibt) await _anhangSchreibt; ', '']] },
  { name: 'ANHANG: der Abbruch bleibt still', datei: A, probe: AW, trifft: /die Meldung sagt es/,
    ersetzen: [["'Anhängen abgebrochen: Es ist inzwischen ein anderes Dokument offen.'", "''"]] },
  { name: 'ANHANG: der Scan hängt an dem Dokument, das gerade offen ist', datei: A, probe: AW, trifft: /Foto\/Scan-Weg: nach dem Wechsel/,
    ersetzen: [['await seitenAnhaengen([bytes], fuer, eigenes(bytes, info));', 'await seitenAnhaengen([bytes], S.doc.id, eigenes(bytes, info));']] },
  { name: 'ANHANG: der Scan geht beim Wechsel verloren', datei: A, probe: AW, trifft: /eigenes Dokument im Ordner von A/,
    ersetzen: [['await seitenAnhaengen([bytes], fuer, eigenes(bytes, info));', 'await seitenAnhaengen([bytes], fuer);']] },
  { name: 'ANHANG: Getipptes geht beim Wechsel verloren', datei: A, probe: AW, trifft: /getippt und sofort gewechselt/,
    ersetzen: [['if (_st) speichernJetzt(); await _sp;', ''], ['if (offen && !vor) speichernJetzt();', '']] },
  { name: 'DATENSATZ: die Prüfung schreibt den ganzen Datensatz zurück', datei: A, probe: DA, trifft: /Prüfung: Name und Feldwert/,
    ersetzen: [["await WFP.dbAendern(DB, 'docs', id, d => { if (andere()) return false; d.pruefung = r; })", "await (async () => { const d = await DB.get('docs', id); if (!d) return null; d.pruefung = r; await DB.put('docs', d); return d; })()"]] },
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
    ersetzen: [["if (typeof db.aendern === 'function') return db.aendern(", 'return db.aendern(']] },
  { name: 'DATENSATZ: der Editor speichert mitten in den Rückfall hinein', datei: D, probe: DA, trifft: /Lesen und Schreiben des Rückfalls/,
    ersetzen: [['const lauf = _offen ? _rueckfall.then(() => db.put(store, satz)) : db.put(store, satz);', 'const lauf = db.put(store, satz);']] },
  { name: 'DATENSATZ: der Hintergrund liest, während der Editor noch schreibt', datei: D, probe: DH, trifft: /Editor speichert noch/,
    ersetzen: [['_offen++; _rueckfall = mitFrist(lauf).catch(() => {}).finally(() => { _offen--; });\n    return lauf;\n  }\n  /* Angaben', 'return lauf;\n  }\n  /* Angaben']] },
  { name: 'HINTERGRUND: das Modell schreibt den Stand von vor dem Rechnen zurück', datei: BI, probe: DH, trifft: /Bildbeschreibung: Name und Eintrag/,
    ersetzen: [['const jetzt = await WFP.dokSetzen(A.S, A.DB, d.id, x => { x.bild = Object.assign({}, x.bild || {}, neu); });', "d.bild = Object.assign({}, d.bild || {}, neu); await A.DB.put('docs', d); const jetzt = d;"]] },
  { name: 'HINTERGRUND: die Worte des Modells kommen nicht in den Editor', datei: D, probe: DH, trifft: /überleben das nächste Speichern/,
    ersetzen: [['for (const x of [S.docs.find(y => y.id === id), S.doc])', 'for (const x of [S.docs.find(y => y.id === id)])']] },
  { name: 'HINTERGRUND: eigene Worte schreiben den Stand der Bibliothek zurück', datei: BI, probe: DH, trifft: /eigene Worte im Editor/,
    ersetzen: [['await WFP.dokSetzen(A.S, A.DB, id, x => { x.bild = Object.assign({}, x.bild || {}, { eigen: t, eigenZeit: zeit }); x.updatedAt = zeit; });', "d.bild = Object.assign({}, d.bild || {}, { eigen: t, eigenZeit: zeit }); await A.DB.put('docs', d);"]] },
  { name: 'HINTERGRUND: gefundene Felder gehen beim Wechsel verloren', datei: A, probe: DH, trifft: /alle Vorschläge \(beide Seiten\) stehen an A/,
    ersetzen: [["if (S.doc !== d) await WFP.dokSetzen(S, DB, ids[k], erkanntesEintragen(vorher, d));", "if (!offen) await WFP.dokSetzen(S, DB, ids[k], erkanntesEintragen(vorher, d));"]] },
  { name: 'HINTERGRUND: die Erkennung schreibt ihren ganzen Stand zurück', datei: A, probe: DH, trifft: /aus der Bibliothek: Name und Eintrag/,
    ersetzen: [["if (S.doc !== d) await WFP.dokSetzen(S, DB, ids[k], erkanntesEintragen(vorher, d));", "if (S.doc !== d) await DB.put('docs', d);"]] },
  { name: 'HINTERGRUND: alte ungeprüfte Vorschläge bleiben stehen', datei: A, probe: DH, trifft: /alter ungeprüfter Vorschlag wird ersetzt/,
    ersetzen: [['x.fields = (x.fields || []).filter(f => f.geprueft || !alt.has(f.id) || stand.has(f.id));', '']] },
  { name: 'HINTERGRUND: der Stapel schreibt den Brief mit altem Stand zurück', datei: ST, probe: DH, trifft: /Stapel, ein Brief/,
    ersetzen: [['d = await WFP.dokSetzen(N.S, N.DB, p.d.id, x => { Object.assign(x, { name: c.titel || x.name, folderId, briefkopf: bk, termine, stapelGeprueft: zeit, updatedAt: zeit }); });', "d = N.S.docs.find(x => x.id === p.d.id); Object.assign(d, { name: c.titel || d.name, folderId, briefkopf: bk, termine, stapelGeprueft: zeit, updatedAt: zeit }); await N.DB.put('docs', d);"]] },
  { name: 'HINTERGRUND: der Stapel schreibt das Original mit altem Stand zurück', datei: ST, probe: DH, trifft: /Stapel, mehrere Briefe/,
    ersetzen: [['await WFP.dokSetzen(N.S, N.DB, p.d.id, x => { x.stapel = stapel; });', "const o = N.S.docs.find(x => x.id === p.d.id); o.stapel = stapel; await N.DB.put('docs', o);"]] },
  { name: 'HINTERGRUND: Zurückholen schreibt den alten Stand zurück', datei: ST, probe: DH, trifft: /Stapel zurückholen/,
    ersetzen: [['await WFP.dokSetzen(N.S, N.DB, id, x => { delete x.stapel; });', "delete d.stapel; await N.DB.put('docs', d);"]] },
  { name: 'HINTERGRUND: der Reinigungs-Vermerk schreibt den alten Stand zurück', datei: A, probe: DH, trifft: /Übersetzen mit Ordner/,
    ersetzen: [['await WFP.dokSetzen(S, DB, d.id, x => vermerkeEintragen(x, d.kiEntfernt));', "await DB.put('docs', d);"]] },
  { name: 'HINTERGRUND: der neue Ordner beim Übersetzen schreibt den alten Stand zurück', datei: A, probe: DH, trifft: /Übersetzen ohne Ordner/,
    ersetzen: [['await WFP.dokSetzen(S, DB, d.id, x => { x.folderId = q.id; });', "await DB.put('docs', d);"]] },
];
const zahl = (t, a) => t.split(a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const lebt = f => { const t = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8'); return f.ersetzen.every(([a]) => zahl(t, a) === 1); };
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-dv-')); for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); return k; };
const lauf = (kopie, probe) => new Promise(ok => { const p = spawn('node', [path.join(WURZEL, 'tests', probe + '.mjs')], { env: { ...process.env, WURZEL: kopie }, timeout: 600000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => ok({ status, stdout: aus })); });
const reihe = async (liste, tun) => { const rest = liste.slice(); await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => { if (!rest.length) return; const kopie = kopieAnlegen(); try { while (rest.length) await tun(kopie, rest.shift()); } finally { fs.rmSync(kopie, { recursive: true, force: true }); } })); };
const faelle = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
let rotSchon = 0;
await reihe([...new Set(faelle.map(f => f.probe))], async (kopie, p) => { const b = await lauf(kopie, p); if (b.status !== 0) { rotSchon++; console.log('Ausgangslage ist schon rot: ' + p + '\n' + b.stdout.slice(-1500)); } });
if (rotSchon) process.exit(2);
await reihe(faelle, async (kopie, f) => {
  if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); return; }
  const heil = fs.readFileSync(path.join(WURZEL, f.datei), 'utf8');
  fs.writeFileSync(path.join(kopie, f.datei), f.ersetzen.reduce((t, [a, e]) => t.replace(a, () => e), heil));
  const r = await lauf(kopie, f.probe); fs.writeFileSync(path.join(kopie, f.datei), heil);
  const rote = r.stdout.split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
});
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
