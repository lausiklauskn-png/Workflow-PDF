/* Gegenprobe zu tests/suche-frist.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter
   Zeile umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', B = 'assets/bedeutung.js';
const FAELLE = [
  { name: 'Standby zählt als Wartezeit', teil: 'A', datei: B, a: 'z = Math.min(d, takt * 3)', e: 'z = d', trifft: /Standby/ },
  { name: 'Fortschritt setzt die Frist nicht zurück', teil: 'A', datei: B, a: 'if (o.lebt && o.lebt()) wach = 0;', e: '', trifft: /solange etwas vorangeht/ },
  { name: 'die Frist je Block kennt das Gerät nicht', teil: 'A', datei: B, a: 'msStueck ? 10 * msStueck : Infinity', e: '0', trifft: /Frist je Block/ },
  { name: 'die Kennung steht auch beim heutigen Modell im Fingerabdruck', teil: 'A', datei: B, a: 'modell && modell !== MODELL_ALT', e: 'modell', trifft: /heutige Modell ändert/ },
  { name: 'die Prüfsumme gehört nicht zur Kennung', teil: 'A', datei: B, a: "String(i.checksum || 'f80102d3f2a1229f')", e: "'f80102d3f2a1229f'", trifft: /Prüfsumme, Revision/ },
  { name: 'Kennung und Modul 03 nennen verschiedene Fassungen der Bibliothek', teil: 'A', datei: 'vendor/sbkim/03_embedding.js', a: '@xenova/transformers@2.17.2";', e: '@xenova/transformers@2.17.3";', trifft: /Kennung des Küchen-Kerns/ },
  { name: 'NaN im Vektor zählt als heil', teil: 'AL', datei: B, a: ' && Number.isFinite(s); }', e: '; }', trifft: /heiler Vektor|kaputte Vektoren/ },
  { name: 'die Suche wird nach dem Neustart nicht wiederholt', teil: 'BF', datei: A, a: "if (BED.zustand === 'aus' || versuch++) throw e;", e: 'throw e;', trifft: /F: verstummt es|B: / },
  { name: 'weder Modul 03 noch die App hat eine Frist', teil: 'B', datei: A, a: 'const fristen = () => ({', e: 'const fristen = () => ({}) || ({', auch: [['BD.wachFrist(Promise.resolve().then(fn), frist())', 'BD.wachFrist(Promise.resolve().then(fn), 1e9)']], trifft: /B: / },
  { name: 'die Leiste verschweigt den Neustart', teil: 'B', datei: A, a: "if (BED.neustart && (z === 'bereit' || z === 'ordnet'))", e: 'if (false)', trifft: /die Leiste sagt es/ },
  { name: 'nach dem Scheitern steht wieder „bereit“', teil: 'D', datei: A, a: "BED.zustand = 'fehler'; BED.fehlerArt = e &&", e: "BED.zustand = 'bereit'; BED.fehlerArt = e &&", trifft: /D: / },
  { name: 'die Zahl der Dokumente fehlt in der Meldung', teil: 'D', datei: A, a: 'BED.fehlerZahl = [offeneEinordnen().length, S.docs.length];', e: '', trifft: /2 von 2/ },
  { name: 'ein Fehler beim Einordnen geht still unter', teil: 'D', datei: A, a: "console.warn('Einordnen', e); modellTot(e);", e: "console.warn('Einordnen', e);", trifft: /D: / },
  { name: 'unter den Worttreffern fehlt der Grund', teil: 'C', datei: A, a: "    if (BED.zustand === 'fehler') return { html:", e: "    if (false) return { html:", trifft: /C: die Treffer nach Wörtern/ },
  { name: '„Erneut versuchen“ in der Trefferliste tut nichts', teil: 'C', datei: A, a: 'if (er) er.onclick = bedErneut;', e: '', trifft: /C: „Erneut versuchen“/ },
  { name: 'ein doppelter Tipp fragt zweimal', teil: 'C', datei: A, a: 'const bedErneut = () => _erneut || (', e: 'const bedErneut = () => (', trifft: /doppelter Tipp/ },
  { name: 'aus dem Ordner wird nicht gefragt', teil: 'C', datei: A, a: 'if (BED.modellTot && (!da || ausOrdner || ', e: 'if (BED.modellTot && (!da || ', trifft: /fragt vor dem Download/ },
  { name: '„Neu laden“ nimmt wieder den Ordner', teil: 'C', datei: A, a: 'if (ja && ausOrdner) BED.ohneOrdner = true;', e: '', trifft: /nicht mehr aus dem Ordner/ },
  { name: 'die Meldung fragt beim Öffnen', teil: 'C', datei: A, a: "BED._lauf = null; BED.modellTot = true; BED.fehlerZahl = null;", e: "BED._lauf = null; BED.modellTot = true; BED.fehlerZahl = null; setTimeout(() => frage('Neu laden?', ''), 0);", trifft: /beim Öffnen: Meldung/ },
  { name: 'ein schlechtes Dokument hält alle auf', teil: 'E', datei: A, a: "if (e2 && e2.code === 'modell_nicht_auf_dem_geraet') throw e2;", e: 'throw e2;', trifft: /E: ein Dokument/ },
  { name: 'das gescheiterte Dokument wird verschwiegen', teil: 'E', datei: A, a: '(offen && BED.gescheitert.size ?', e: '(false ?', trifft: /E: … die Leiste/ },
  { name: 'die Suche sagt nach der Frist nichts', teil: 'F', datei: A, a: 'BED.ergebnis = { frage: q, dauert: true };', e: '', trifft: /spätestens nach der Suchfrist|langsam/ },
  { name: 'das späte Ergebnis ersetzt die Meldung nicht', teil: 'F', datei: A, a: "await lauf; da = true; if (String(S.suche || '').trim() !== q) return; BED.ergebnis = e;", e: "await lauf; da = true; if (String(S.suche || '').trim() !== q) return; if (!BED.ergebnis || !BED.ergebnis.dauert) BED.ergebnis = e;", trifft: /langsam/ },
  { name: 'das Modell wird ungefragt geladen', teil: 'O', datei: A, a: "      await quelleSetzen(false);\n      BED.modellLaedt", e: '      BED.modellLaedt', trifft: /Modul ohne „nurVomGeraet“/ },
  { name: 'die Kopie des eigenen Servers auf dem Gerät wird übergangen', teil: 'G', datei: 'vendor/sbkim/03_embedding.js', a: 'if (complete(base)) out.push({ source: "local", root: roots[i] });', e: 'if (complete(base)) ;', trifft: /Kopie auf dem Gerät genommen/ },
  { name: 'QUELLE: nach dem Scheitern bleibt das Ja stehen', teil: 'O', datei: A, a: 'if (nur === false) nur = null;', e: '', trifft: /nach einem gescheiterten Download/ },
  { name: 'QUELLE: modellBereit wartet nicht auf den Download', teil: 'O', datei: A, a: 'if (_mitJa) { await _mitJa.catch(() => {}); if (window.SbkimEmbedding.isReady()) return; }', e: '', trifft: /modellBereit wartet/ },
  { name: 'QUELLE: das Siegel lädt ohne Frage', teil: 'O', datei: 'sbkim/16b_andock_wizard.js', a: 'return e.ladeMitJa().then(', e: 'return e.init({ nurVomGeraet: false }).then(() => true).then(', trifft: /Siegel, Nein/ },
  { name: 'QUELLE: Modul 04 sieht nicht nach', teil: 'O', datei: 'vendor/sbkim/04_match.js', a: 'if (await embedding.ladeVomGeraet()) return;', e: 'return;', trifft: /Modul 04 lädt für eine Frage/ },
  { name: 'QUELLE: das Ja im Siegel gilt für immer', teil: 'O', datei: A, a: "if (!o || typeof o.nurVomGeraet !== 'boolean') o = Object.assign({}, o, { nurVomGeraet: true });", e: "if (!o) o = { nurVomGeraet: false };", trifft: /danach holt niemand|bei leerem Gerät/ },
  { name: 'QUELLE: andere Aufrufer sind nicht gebunden', teil: 'O', datei: A, a: "    modellSchuetzen(window.SbkimEmbedding);\n", e: '', trifft: /(mycel|siegel|reload) (direkt|bei leerem)/ },
  { name: 'QUELLE: beim Festlegen wird schon geladen', teil: 'O', datei: A, a: '    E.__wfpNurGeraet = true;', e: '    E.__wfpNurGeraet = true; E.init({}).catch(() => {});', trifft: /das Öffnen selbst lädt nichts/ },
  { name: 'QUELLE: ein anderer Aufrufer bricht den Download ab', teil: 'O', datei: 'vendor/sbkim/03_embedding.js', a: '!onlyDevice && !confirmed && pipePromise', e: '!onlyDevice && pipePromise', trifft: /während eines Downloads mit Zustimmung/ },
  { name: 'QUELLE: Modul 03 bekommt nicht gesagt „nur vom Gerät“', teil: 'O', datei: A, a: 'nurVomGeraet: !erlaubt', e: 'nurVomGeraet: false', trifft: /O: / },
  { name: 'QUELLE: nach dem Laden mit Zustimmung bleibt der Weg offen', teil: 'O', datei: A, a: 'if (erlaubt) await E.init(Object.assign(fristen(), { nurVomGeraet: true }));', e: '', auch: [['    modellSchuetzen(window.SbkimEmbedding);\n', '']], trifft: /holt auch reload\(\) nichts mehr/ },
  { name: 'QUELLE: eine kaputte Kopie gilt als gewöhnlicher Fehler', teil: 'O', datei: A, a: "throw modellFehlt();\n      throw e;", e: 'throw e;\n      throw e;', trifft: /kaputte Kopie|nur config/ },
  { name: 'QUELLE: bei kaputter Kopie wird nicht gefragt', teil: 'O', datei: A, a: " || BED.fehlerArt === 'fehlt')) {", e: ')) {', trifft: /„Nicht laden“: weiterhin|„Neu laden“ holt es/ },
  { name: 'QUELLE: irgendeine Kopie genügt, die Wurzel bleibt der eigene Server', teil: 'O', datei: A, a: "resolve/main/') ? '' : null;", e: "resolve/main/') ? w : null;", trifft: /Modul ohne „nurVomGeraet“/ },
  { name: 'QUELLE: vor dem Laden wird sie nicht gesetzt', teil: 'O', datei: A, a: "    window.SBKIM_MODEL_ROOT = q !== null ? q : BED.ohneOrdner ? '' : wurzel();\n  }", e: "    window.SBKIM_MODEL_ROOT = wurzel();\n  }", trifft: /Modul ohne „nurVomGeraet“/ },
  { name: 'QUELLE: eine Datei von vieren genügt', teil: 'O', datei: A, a: 'MODELL_DATEIEN.every(f =>', e: 'MODELL_DATEIEN.some(f =>', trifft: /Modul ohne „nurVomGeraet“/ },
  { name: 'QUELLE: ein verschwundener Ordner gilt als vorhanden', teil: 'O', datei: A, a: "if (a.ok && (await a.text()).trim()[0] === '{') return w;", e: 'return w;', trifft: /Ordner der Hülle weg/ },
  { name: 'QUELLE: ohne Kopie wird ungefragt geholt', teil: 'O', datei: A, a: 'if (q === null && !erlaubt) throw modellFehlt();', e: '', trifft: /Modul ohne „nurVomGeraet“/ },
  { name: 'QUELLE: „Nicht laden“ geht über reload', teil: 'O', datei: A, a: '(erlaubt || BED.haengt)', e: 'true', trifft: /der herunterladen dürfte/ },
  { name: 'QUELLE: „Im Netz antworten“ lädt selbst', teil: 'O', datei: 'assets/netz.js', a: 'await W.WFP.modellBereit();', e: 'await e.init();', auch: [['    modellSchuetzen(window.SbkimEmbedding);\n', '', A]], trifft: /„Im Netz antworten“ holt/ },
  { name: 'SPERRE: eine gesperrte Ablage gilt als voll', teil: 'P', datei: A, a: 'if (!ablageGesperrt(e)) {', e: 'if (true) {', trifft: /P: Sperre beim (Speichern|Lesen)/ },
  { name: 'SPERRE: eine offene Antwort zählt nicht als Sperre', teil: 'P', datei: A, a: '(!!e.stumm && fremdeAblage()) || ', e: '', trifft: /P: Sperre beim (Speichern|Lesen) \(offen/ },
  { name: 'SPERRE: der erste Fehler mitten in der Arbeit gilt als echter', teil: 'P', datei: A, a: 'nochmal = fremdeAblage()', e: 'nochmal = false', trifft: /P: Sperre beim Speichern \(wirft/ },
  { name: 'SPERRE: die Meldung der Ablage wird nicht erkannt', teil: 'P', datei: A, a: 'ABLAGE_ZU = /VAULT_RECOVERY_REQUIRED|', e: 'ABLAGE_ZU = /', trifft: /\(wirft/ },
  { name: 'SPERRE: was die Hülle sagt, zählt nicht', teil: 'P', datei: A, a: "&& WFP.speicherGesperrt() === true) return true;", e: '&& false) return true;', trifft: /P: WFP\.speicherGesperrt/ },
  { name: 'SPERRE: der Hinweis bleibt stehen', teil: 'P', datei: A, a: '} finally { vorbei = true; wartet(0); }', e: '} finally { vorbei = true; }', trifft: /nach dem Entsperren von selbst/ },
  { name: 'SPERRE: beim Lesen der PDF kommt kein Hinweis', teil: 'P', datei: A, a: 'if (e && e.stumm && !vorbei) wartet(1);', e: '', trifft: /hängt das Lesen der PDF/ },
  { name: 'SPERRE: beim Öffnen fehlt „Abbrechen“', teil: 'P', datei: A, a: "(z === 'laedt' ? '<button", e: "(false ? '<button", trifft: /„Abbrechen“ beim Öffnen/ },
  { name: 'SPERRE: beim Öffnen abgebrochen gilt als Fehler des Modells', teil: 'P', datei: A, a: 'if (!(e && e.angehalten)) { modellTot(e); return; }', e: 'modellTot(e); return;', trifft: /„Abbrechen“ beim Öffnen/ },
  { name: 'SPERRE: der Hinweis fehlt', teil: 'P', datei: A, a: "if (BED.wartetAblage && z !== 'aus'", e: "if (false && z !== 'aus'", trifft: /P: Sperre beim/ },
  { name: 'SPERRE: „Abbrechen“ wirkt beim Warten nicht', teil: 'P', datei: A, a: "const bedHalt = () => BED.zustand === 'aus' || BED.stopp || BED.ladeHalt;", e: 'const bedHalt = () => BED.ladeHalt;', trifft: /„Abbrechen“ während der Sperre/ },
  { name: 'SPERRE: abgebrochen beim Lesen gilt als voller Speicher', teil: 'P', datei: A, a: "if (e && e.angehalten) throw e; console.warn('Vektoren lesen', e);", e: "console.warn('Vektoren lesen', e);", trifft: /„Abbrechen“ während der Sperre/ },
  { name: 'SPERRE: der Seitentext wartet nicht', teil: 'P', datei: A, a: 'await ablage(() => DB.getFile(d.id), 0, bedHaltText)', e: 'await DB.getFile(d.id)', auch: [["r = await ablage(() => DB.get('texte', d.id), 0, bedHaltText);", "r = await DB.get('texte', d.id);"]], trifft: /P: Sperre beim Seitentext \(wirft/ },
  { name: 'SPERRE: ein echter Fehler wird für eine Sperre gehalten', teil: 'P', datei: A, a: 'return !!e && ((!!e.stumm', e: 'return !!e && (fremdeAblage() || (!!e.stumm', trifft: /voller Speicher einer fremden/ },
  { name: 'nach „Nicht laden“ wird trotzdem geladen', teil: 'G', datei: A, a: 'if (!ja && !da) return; ', e: '', trifft: /nichts geht hinaus/ },
  { name: 'Vektoren eines anderen Modells zählen weiter', teil: 'H', datei: A, a: 'if (k.sig && BD.modellVon(k.sig) !== BED.modell) { BED.neuesModell = true; continue; }', e: '', auch: [['BD.signatur(st, BED.modell)', 'BD.signatur(st)']], trifft: /H: andere Prüfsumme/ },
  { name: 'der Modellwechsel wird verschwiegen', teil: 'H', datei: A, a: '(offen && BED.neuesModell ?', e: '(false ?', trifft: /H: andere Prüfsumme/ },
  { name: '„Im Netz antworten“ mischt Modelle', teil: 'H', datei: 'assets/netz.js', a: 'if (BD && BD.modellVon && BD.modellVon(k.sig) !== BD.kennung(W.SbkimEmbedding)) continue;', e: '', trifft: /Im Netz antworten/ },
  { name: 'voller Speicher bleibt ungesagt', teil: 'I', datei: A, a: "if (BED.speicherVoll && (z === 'bereit' || z === 'ordnet'))", e: 'if (false)', trifft: /I: Speichern/ },
  { name: 'jedes Schreiben wartet wieder', teil: 'I', datei: A, a: '    if (BED.speicherVoll) return false;\n', e: '', trifft: /nicht jedes weitere Schreiben|I: hängt das Lesen/ },
  { name: 'ein hängendes Schreiben hält das Einordnen auf', teil: 'I', datei: A, a: 'await ablage(fn, WFP.speicherFrist, bedHalt); return true;', e: 'await fn(); return true;', trifft: /I: Speichern hängt/ },
  { name: 'ohne gespeicherten Seitentext zählt nur der Name', teil: 'I', datei: A, a: "catch (e) { console.warn('Seitentext nicht gespeichert', e); } try {", e: "catch (e) { return; } try {", trifft: /auch der Seitentext/ },
  { name: 'ein hängendes Lesen hält die Suche auf', teil: 'I', datei: A, a: "null, je))), WFP.speicherFrist, bedHalt)) alle", e: "null, je))), 0, bedHalt)) alle", trifft: /I: hängt das Lesen/ },
  { name: '„bereit“ mit null Dokumenten', teil: 'J', datei: A, a: "h(drin ? 'Suche nach Bedeutung an", e: "h(true ? 'Suche nach Bedeutung an", trifft: /J: leere Bibliothek/ },
  { name: 'leerer Bestand heißt „passt nichts“', teil: 'J', datei: A, a: 'if (!e.r.alle.length) return', e: 'if (false) return', trifft: /J: ist noch nichts/ },
  { name: 'beim Öffnen lädt immer das Modell', teil: 'K', datei: A, a: 'laden = neu || einordnen || netzAn();', e: 'laden = true;', trifft: /K: Öffnen mit gespeicherten/ },
  { name: '„Im Netz antworten“ steht ohne Modell da', teil: 'K', datei: A, a: 'neu || einordnen || netzAn()', e: 'neu || einordnen', trifft: /K: ist „Im Netz antworten“ an/ },
  { name: 'geänderte Dokumente gelten als aktuell', teil: 'K', datei: A, a: ' || (e.stand !== undefined && e.stand !== d.updatedAt)', e: '', trifft: /K: geändert/ },
  { name: 'Vektoren gelöschter Dokumente bleiben', teil: 'K', datei: A, a: "if (!da.has(id)) { koepfe.delete(id); DB.vektorenWeg(id).catch(() => {}); }", e: ';', trifft: /K: gelöscht/ },
  { name: 'kaputte Vektoren werden benutzt', teil: 'L', datei: A, a: 'if (!teil.every(x => BD.vektorGut(x, BED.dim))) break; ', e: '', trifft: /L: / },
  { name: 'jeder Eintrag wird einzeln gelesen', teil: 'M', datei: A, a: "alle.push(...s);\n      }", e: "{ for (const x of s) await DB.get('vektoren', x.id); alle.push(...s); }\n      }", trifft: /M: / },
  { name: 'Vektoren landen in der Sicherung', teil: 'N', datei: 'assets/sicherung.js', a: 'return { art: ART, fassung: FASSUNG, erstellt: new Date().toISOString(), ordner,', e: "return { vektoren: await db.all('vektoren'), art: ART, fassung: FASSUNG, erstellt: new Date().toISOString(), ordner,", trifft: /N: / },
];
const paare = f => [[f.a, f.e], ...(f.auch || [])];
const dateien = f => [...new Set([f.datei, ...(f.auch || []).map(x => x[2] || f.datei)])], fuer = (f, d) => paare(f).filter(x => (x[2] || f.datei) === d);   // auch: [Anker, Ersatz, andere Datei]
const lebt = f => dateien(f).every(d => { const t = fs.readFileSync(path.join(WURZEL, d), 'utf8'); return fuer(f, d).every(([a]) => t.split(a).length === 2); });
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Skripte kopieren, die großen Ordner nur verlinken */
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-frist-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); }
  // vendor/sbkim wird verändert: echte Kopie, nie über die Verknüpfung ins Original schreiben
  fs.unlinkSync(path.join(k, 'vendor')); fs.mkdirSync(path.join(k, 'vendor')); for (const e of fs.readdirSync(path.join(WURZEL, 'vendor'))) { if (e === 'sbkim') fs.cpSync(path.join(WURZEL, 'vendor', e), path.join(k, 'vendor', e), { recursive: true }); else fs.symlinkSync(path.join(WURZEL, 'vendor', e), path.join(k, 'vendor', e)); }
  return k; };
const lauf = (k, teil = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/suche-frist.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: teil }, timeout: 300000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || process.env.NUR_FALL.split('|').some(n => f.name.includes(n)));   // mehrere mit |
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const heil = dateien(f).map(d => [path.join(k, d), fs.readFileSync(path.join(k, d), 'utf8'), d]); for (const [z, t0, d] of heil) fs.writeFileSync(z, fuer(f, d).reduce((t, [a, e]) => t.replace(a, () => e), t0));
    const rote = (await lauf(k, f.teil)).aus.split('\n').filter(l => l.includes('✗ ROT')); for (const [z, t0] of heil) fs.writeFileSync(z, t0);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
