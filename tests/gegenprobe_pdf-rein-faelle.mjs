// ÜBERNOMMEN aus Workflow-PDF-Pro (tools/native/gegenprobe-pdf-rein.mjs, Liste OHNE) mit tools/pdf-rein-uebernehmen.mjs — nie hier ändern. WURZEL=<Ordner> misst eine andere Kopie.
// Gegenprobe zu tests/pdf-rein-faelle.mjs: je ein Stück des Bausteins wegnehmen, die Probe muss rot werden. NUR_ANKER=1 nur die Anker, NUR_FALL="…" wählt.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(import.meta.url), '../..'), quelle = readFileSync(join(root, 'assets/pro-pdf-rein.js'), 'utf8'), ziel = mkdtempSync(join(tmpdir(), 'wfpdf-gp-faelle-')), datei = join(ziel, 'rein.js');
const lauf = () => spawnSync(process.execPath, [join(root, 'tests/pdf-rein-faelle.mjs')], { env: { ...process.env, REIN: datei }, encoding: 'utf8', timeout: 180000 });
const FAELLE = [
  ['Verweise in fehlerhaften Objekten übersehen', 'roheVerweise(o, L).forEach(function (x) { offen.push(x); });', ''],
  ['Vorlese-Struktur geht bei jeder Löschung oder nie auf Anlass', "if (e[0] === N('Pg')) struktur = true;", ''],
  ['ohne Löschung wird schon gekürzt', 'if (!fort.size && !streng) return;', 'fort.add(seiten[0].node);'],
  ['Trailer-ID vergessen', 't.Encrypt, t.ID]', 't.Encrypt]'],
  ['Notizfenster hält die Notiz', 'an.remove(i); anmerkungen.delete(d); bericht.notizen++; nochmal = true;', ''],
  ['Kästchen ohne /P übersehen', 'fortAnm.add(d); tote.add(d);', ''],
  ['tote Felder in /CO und Aktionen', '} else if (tote.has(holen(x))) { o.remove(i); bericht.verweise++; }', '}'],
  ['Feldname in SubmitForm', 'if (namen.size && AKTION', 'if (false && AKTION'],
  ['XFA bleibt', "form.delete(N('XFA'));", 'void 0;'],
  ['altes Erscheinungsbild bleibt', 'if (form) form.updateFieldAppearances();', ''],
  ['Lesezeichen /SE hält die Struktur', "o.delete(N('SE'));", 'void 0;'],
  ['Aktion /SD hält die Struktur', "o.delete(N('SD'));", 'void 0;'],
  ['Seitenbeschriftung bleibt', "kat.delete(N('PageLabels'));", 'void 0;'],
  ['/Limits verrät den Namen', "k.set(N('Limits'), ctx.obj([a, b]))", 'void 0'],
  ['leerer Ordner bleibt', "|| f.neu && !f.l.length && !f.d.get(N('Dest')) && !f.d.get(N('A'))", ''],
  ['Zielname in kopierten Seiten', 'return !!streng;', 'return false;'],
  ['gemerkte Seitenliste von pdf-lib', 'offen = [doc.catalog.get(w.N(\'Pages\'))];', 'offen = [], x0 = doc.getPages().forEach(function (p) { l.push({ node: p.node }); });'],
  ['festgehaltene Seite wird verschwiegen', "r.rest && 'rest', ", ''],
  ['festgehaltene Seite beim Lesen verschwiegen', 'if (bericht.rest || !gleich', 'if (!gleich'],
  ['Antwort auf eine Notiz einer anderen Seite', "d.delete(N('IRT')); ", ''],
  ['Folgeaktion verrät den Titel', 'if (ketteTot(f.d)', 'if (tot(f.d)'],
  ['Seite ohne /Type übersehen', "return !!o.get(w.N('MediaBox'))", "return false && !!o.get(w.N('MediaBox'))"],
  ['eigene Kennung nicht erkannt', 'eigen = a.eigen || a.kennung ||', 'eigen = a.eigen ||'],
  ['angehängte Änderung an eigener Datei übersehen', 'if (a.angehaengt && !a.kennung) return', 'if (a.angehaengt) return'],
  ['fremdes /P gilt als gelöschte Seite', 'lose.add(z); d.delete', 'void 0; if (0) d.delete'],
  ['Gegenprüfung blind für Ressourcen', "['MediaBox', 'CropBox', 'Rotate', 'Resources']", "['MediaBox', 'CropBox', 'Rotate']"],
  ['Fehlalarm bei verschachtelten Formularen', 'if (istStrom(o)) lesen(strom(o), r);', ''],
  ['gemeinsame Ressourcen nicht gemeldet', "return bericht.gemeinsam ? nichts('gemeinsam') : r;", 'return r;'],
  ['Schriftdatei hinter dem Syntaxfehler nicht verglichen: Bereinigen scheitert am Leerraum', 'zeichen(o.data).trim()', 'zeichen(o.data)'],
  ['angehängte Änderungen mit verwaister Seite verschwiegen', "return !da.has(x[0]) && inhalt(x[1]); })) return true;", 'return false; })) return true;'],
  ['überschriebener Inhalt verschwiegen', 'if (neu(m[1], c, strom)) return true;', 'neu(m[1], c, strom);'],
  ['jede angehängte Änderung gemeldet', 'if (vor && (vor === true', 'if (letzte.has(k) && (true'],
  ['Grund beim Speichern nicht gemeldet', 'if (API.melden) API.melden(g,', 'if (false) API.melden(g,'],
  ['gepackte eigene Datei mit fremdem Kopf nicht erkannt', 'if (!eigen) try { eigen = EIGEN.test', 'if (false) try { eigen = EIGEN.test'],
  ['Geschwister fremder Felder bleiben', '{ k.remove(i); tote.add(o); bericht.verweise++; } } });\n    if (!fort.size', '{ } } });\n    if (!fort.size'],
  ['Felder im Verzeichnis werden mitgekürzt', 'imVerzeichnis.add(fd);', ''],
  ['Muster und Ebenen verschwiegen', "['XObject', 'Pattern', 'Properties'].forEach", "['XObject'].forEach"],
  ['Type3-Schrift verschwiegen', "rest(v) && w.art(v, 'Subtype') === '/Type3'", 'false'],
  ['weiche Maske verschwiegen', "rest(v) && feld(v, 'SMask') instanceof D", 'false'],
  ['Ebenenname im Dokument verschwiegen', 'if (oc instanceof A) oc', 'if (false) oc'],
  ['Fehlalarm Verlaufsmuster', 'istStrom = function (o) { return !!o && !(o instanceof D) && o.dict instanceof D;', 'istStrom = function (o) { return !!o && !!w.dict(o);'],
  ['nur die eigene Seite zählt', "Pattern: /", "Pattern0: /"],
  ['Objektströme bei angehängten Änderungen übersehen', "if (strom && /\\/Type\\s*\\/ObjStm/", 'if (false && /ObjStm/'],
  ['gleicher Inhalt gilt als Früheres', "text.indexOf(vor) < 0", 'true'],
  ['verschlüsselt mit Früherem verschwiegen', "r.verdacht = fruehereInhalte(b, doc, L); return r;", 'return r;'],
  ['unlesbar mit Früherem verschwiegen', 'try { r.verdacht = ueberschrieben(b, L); }', 'try { }'],
  ['früherer Grund wird nicht wieder gesucht', "|| o.vorher === 'gemeinsam')) gemeinsamePruefen", ')) gemeinsamePruefen'],
  ['Formular mit demselben Verzeichnis verschwiegen', 'innere.add(eig), ', ''],
  ['Original mit loser Technik wird umgeschrieben', 'if (!(bericht.seiten || bericht.verweise', 'if (false && !(bericht.seiten || bericht.verweise'],
  ['derselbe Text noch einmal gilt als Inhalt', 'return bekannt.some(function (x) { return x.indexOf(t) >= 0; });', 'return false;'],
  ['Zeichentabelle gilt als Inhalt', 'if (/begincmap|beginbf(?:char|range)/.test(t)) return;', ''],
  ['alter Text im losen Erscheinungsbild bleibt', 'text ? !kennt(text) :', 'text ? false :'],
  ['Hex-Text nicht gelesen', "aus += m[1] != null ? m[1]", "aus += m[1] != null ? '' && m[1]"],
  ['lose Zeichnung bleibt', '|| t.length > 1000', ''],
  ['loses Bild bleibt', "if (art === '/Image') { n++; return; }", "if (art === '/Image') return;"],
  ['Fehlalarm: zweite Fassung der Seite bei Unterschrift', 'if (a.angehaengt) r.verdacht = uebrig || !!o.geaendert;', ''],
  ['falsches /P und Link: Seite bleibt still', "&& !mein.has(x[1]); }).length; delete bericht.lose;", "&& !mein.has(x[1]) && !bericht.lose.has(x[1]); }).length; delete bericht.lose;"],
  ['Bytes als windows-1252 gelesen', 'String.fromCharCode.apply(null, b.subarray(i, i + 32768))', "new TextDecoder('latin1').decode(b.subarray(i, i + 32768))"],
  ['Eintrag weder Bild noch Formular verschwiegen', "if (['/Image', '/Form'].indexOf(w.art(v, 'Subtype')) < 0) bericht.gemeinsam++;", ''],
  ['fremde Datei wird umgeschrieben', 'if (!eigen) { r.verdacht = false; return r; }', ''],
  ['bytes() meldet doppelt', 'if (doc.__wfpStill) return;', '']
];
let gefangen = 0, durch = 0, tot = 0;
if (process.env.NUR_ANKER) { for (const [name, alt] of FAELLE) if (!quelle.includes(alt)) { tot++; console.log('  ☠ TOTER ANKER: ' + name); } console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); rmSync(ziel, { recursive: true, force: true }); process.exit(tot ? 1 : 0); }
writeFileSync(datei, quelle); if (lauf().status !== 0) { console.log('Ausgangslage ist schon rot.'); process.exit(2); }
for (const [name, alt, neu] of FAELLE.filter(f => !process.env.NUR_FALL || f[0].includes(process.env.NUR_FALL))) {
  const s = quelle.replace(alt, () => neu); if (s === quelle) { tot++; console.log('  ☠ TOTER ANKER: ' + name); continue; }
  writeFileSync(datei, s); if (spawnSync(process.execPath, ['--check', datei]).status) { tot++; console.log('  ☠ KEIN GÜLTIGES SKRIPT: ' + name); continue; }
  const r = lauf(), zeile = (r.stdout || '').split('\n').find(l => l.includes('✗ ROT')); if (r.status && zeile) { gefangen++; console.log('  ✓ gefangen: ' + name + ' — ' + zeile.trim().slice(0, 140)); } else { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + name); }
}
rmSync(ziel, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`); process.exit(durch || tot ? 1 : 0);
