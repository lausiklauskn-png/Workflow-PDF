/* Gegenprobe zu tests/weitertippen.mjs: in WEGWERF-KOPIEN je ein Stück der Behebung wegnehmen; jeder Fall muss die Probe mit passender
   roter Zeile umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DATEI = 'assets/app.js';
const FAELLE = [
  { name: 'nach dem Setzen springt der Cursor aus „Inhalt“ in die Bezeichnung', a: "!(a && a.matches('#edFuss input, #edFuss textarea'))", e: 'true', trifft: /M: Feld gesetzt/ },
  { name: 'nach dem Setzen steht der Cursor nirgends', a: "if (i && !(a && a.matches('#edFuss", e: "if (false && !(a && a.matches('#edFuss", trifft: /M: tippt niemand/ },
  { name: 'beim Drehen entstehen die Seiten wieder ganz neu (Eingabefeld wechselt)', a: 'if (!neu && seitenAnpassen(seitenBreite())) {', e: 'if (false) {', trifft: /dasselbe Eingabefeld/ },
  { name: 'Drehen wie vor 1.2.8: Feld weg, nichts zurückgesetzt', a: 'if (!neu && seitenAnpassen(seitenBreite())) {', e: 'if (false) {', auch: [['if (tipp && !neu) tippZurueck(tipp);', '']], trifft: /A: Drehen mitten im Wort/ },
  { name: 'nach dem Drehen bleibt das alte Blatt stehen', a: 'BLATT.breite = bw; BLATT.stufe = 0; blaetterOrdnen();', e: '', trifft: /A: .*Blatt/ },
  { name: 'die Schrift im Feld wird beim Drehen nicht angepasst', a: 'if (f && z) schriftAnpassen(f, z, fe); if', e: 'if', trifft: /Schrift im Feld/ },
  { name: 'das Feld rutscht beim Drehen aus dem Bild', a: "    t.el.scrollIntoView({ block: 'nearest' });\n", e: '', trifft: /noch zu sehen/ },
  { name: 'die Seitenhöhe bleibt beim Drehen alt', a: "const p = S.doc.pages[i]; el.style.width = bw + 'px'; el.style.height = Math.round(bw * p.h / p.w) + 'px'; });\n    alle", e: "el.style.width = bw + 'px'; });\n    alle", trifft: /Seitenverhältnis/ },
  { name: 'nach dem Neuöffnen kein Fokus im Feld', a: 'zeichneSeiten(true); zeichneModus(); tippZurueck(tipp);', e: 'zeichneSeiten(true); zeichneModus();', trifft: /C: dasselbe Dokument|C: währenddessen/ },
  { name: 'die Schreibstelle geht verloren', a: 'if (t.st) try { n.setSelectionRange(t.st[0], t.st[1], t.st[2]); } catch (_) {}', e: 'try { n.setSelectionRange(0, 0); } catch (_) {}', trifft: /neu geöffnet|gewechselt/ },
  { name: 'der Datensatz wird vor dem Umschalten nicht noch einmal gelesen', a: "await gespeichertSein(); d = await DB.get('docs', id);", e: 'await gespeichertSein();', trifft: /C: (dasselbe|währenddessen|getippt|im Hintergrund)/ },
  { name: 'umgeschaltet wird wieder vor dem Lesen des PDFs', a: "    let pdf;\n    try { pdf = await pdfjsLib.getDocument({ data: b.slice(0) }).promise; }\n    catch (e) { if (nr === _oeffnenNr) toast", e: "    let pdf; S.doc = d;\n    try { pdf = await pdfjsLib.getDocument({ data: b.slice(0) }).promise; }\n    catch (e) { if (nr === _oeffnenNr) toast", trifft: /PDF (von B )?(gelesen|wird)|C: getippt/ },
  { name: 'ein laufendes Speichern wird nicht abgewartet (langsame Ablage)', a: 'if (_st) speichernJetzt(); await _sp;', e: 'if (_st) speichernJetzt();', trifft: /G: langsame Ablage/ },
  { name: 'das Öffnen wartet, bis niemand mehr tippt', a: "await gespeichertSein(); d = await DB.get('docs', id);", e: "do { await gespeichertSein(); d = await DB.get('docs', id); } while (_st && nr === _oeffnenNr);", trifft: /ohne Pause getippt/ },
  { name: 'was während des letzten Lesens getippt wurde, fehlt', a: 'const dazu = vor && S.doc === vor && nachtragen(d, vor, stand);', e: 'const dazu = false;', trifft: /ohne Pause getippt/ },
  { name: 'beim Wechsel wird der letzte Stand von A nicht gespeichert', a: 'if (offen && !vor) speichernJetzt();', e: '', trifft: /ein anderes Dokument geht auf/ },
  { name: 'der Name im Kopf wird beim Neuöffnen überschrieben', a: "if (!tipp || tipp.wo !== 'edName') $('edName').value = d.name;", e: "$('edName').value = d.name;", trifft: /E: Name/ },
  { name: 'beim Neuöffnen springt der Modus und die Auswahl weg', a: 'if (tipp) { S.modus = modus; S.sel = sel; }', e: '', trifft: /E: „Inhalt“/ },
  { name: 'im Hintergrund neu gezeichnete Felder nehmen den Fokus weg', a: '    markiere();\n    tippZurueck(tipp);\n', e: '    markiere();\n', trifft: /F: Felder der Seite/ },
  { name: 'Seite anhängen nimmt den Fokus weg', a: 'if (tipp && !neu) tippZurueck(tipp);', e: '', trifft: /F: Seite angehängt/ },
  { name: 'eine beim Öffnen neu geschriebene Datei wird übersehen', a: "    dateiNachsehen(id, b).catch(e => console.warn('Datei nachsehen', e));\n", e: '', trifft: /H: .*neue Fassung/ },
  { name: 'ein Neuöffnen im Hintergrund bricht das Öffnen von B ab', a: 'if (S.doc && S.doc.id === id) _danach = id; return; }', e: '}', trifft: /B geht auf/ },
  { name: 'auch ein ausdrückliches Öffnen von A wird verschluckt', a: 'if (opt && opt.auffrischen && _laedt', e: 'if (_laedt', trifft: /der letzte Aufruf gewinnt/ },
  { name: 'lässt sich B nicht lesen, bleibt A auf dem alten Stand', a: 'if (a && S.doc && S.doc.id === a) await oeffneDok(a);', e: '', trifft: /B lässt sich nicht lesen/ },
  { name: 'jedes Neuöffnen legt einen Eintrag im Verlauf an', a: "history[location.hash === '#dok' ? 'replaceState' : 'pushState']", e: 'history.pushState', trifft: /Verlauf/ },
  { name: 'LANGSAM: zwei Speichern laufen zugleich, das ältere kommt zuletzt an', a: 'const nach = sofort === true && typeof DB.aendern === \'function\' ? null : _ende;', e: 'const nach = null;', trifft: /in ihrer Reihenfolge/, teil: 'J' },
  { name: 'LANGSAM: das Öffnen wartet, bis niemand mehr tippt', a: 'await gespeichertSein(); d = await DB.get(\'docs\', id);', e: 'do { await gespeichertSein(); } while (_st); d = await DB.get(\'docs\', id);', trifft: /J: .*geht auf|ohne Pause getippt/, teil: 'GJ' },
  { name: 'LANGSAM: was während des Öffnens getippt wird, wird nicht nachgetragen', a: 'const dazu = vor && S.doc === vor && nachtragen(d, vor, stand);', e: 'const dazu = false;', trifft: /J: .*kein Zeichen fehlt/, teil: 'J' },
  { name: 'Einlesen ist fertig, bevor das Dokument offen ist', a: 'toast(msg); await oeffneDok(neu[0].id); }', e: 'toast(msg); oeffneDok(neu[0].id); }', trifft: /K: eingelesen/ },
  { name: 'STÖRUNG: ein hängendes Speichern hält alle folgenden auf', a: 'if (await WFP.mitFrist(tun)) return;', e: 'await tun; return;', trifft: /L: .*hängt/, teil: 'L' },
  { name: 'STÖRUNG: nach einem Fehler läuft kein Speichern mehr', a: "catch (e) { toast('⚠️ Speichern fehlgeschlagen: ' + (e && e.message || e)); notstandSichern(d); }\n    };", e: "catch (e) { toast('⚠️ Speichern fehlgeschlagen: ' + (e && e.message || e)); _ende = _sp = new Promise(() => {}); }\n    };", trifft: /L: .*fehler/, teil: 'L' },
  { name: 'STÖRUNG: ein Fehler beim Speichern bleibt still', a: "catch (e) { toast('⚠️ Speichern fehlgeschlagen: ' + (e && e.message || e));", e: 'catch (e) {', trifft: /L: ein Speichern .fehler/, teil: 'L' },
  { name: 'STÖRUNG: ein spät ankommendes Schreiben bleibt obenauf', a: 'if (w.nr !== SCHREIBNR.get(d.id)) return dokSchreiben(', e: 'if (false) return dokSchreiben(', trifft: /kommt doch noch an/, teil: 'L' },
  { name: 'STÖRUNG: beim Verlassen kein Schnappschuss', a: "if (document.visibilityState === 'hidden') { notstandSchreiben();", e: "if (document.visibilityState === 'hidden') {", auch: [["window.addEventListener('pagehide', () => { notstandSchreiben();", "window.addEventListener('pagehide', () => {"]], trifft: /Seite verlassen/, teil: 'L' },
  { name: 'STÖRUNG: eine hängende Änderung im Hintergrund hält den Editor für immer auf', datei: 'assets/db.js', a: 'await db.put(store, d); return d;\n    });\n    _rueckfall = mitFrist(lauf).catch', e: 'await db.put(store, d); return d;\n    });\n    _rueckfall = lauf.catch', trifft: /Änderung im Hintergrund hängt/, teil: 'L' },
];
const HEIL = {}, lies = f => HEIL[f.datei || DATEI] ||= fs.readFileSync(path.join(WURZEL, f.datei || DATEI), 'utf8'), paare = f => [[f.a, f.e], ...(f.auch || [])], lebt = f => paare(f).every(([a]) => lies(f).split(a).length === 2);
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-tippen-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const OHNE_J = 'ABCDEFGHIKM';   // J und L dauern lange und laufen nur für ihre Fälle
const lauf = (k, teil = OHNE_J) => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/weitertippen.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: teil }, timeout: 400000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k, ''); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei || DATEI); fs.writeFileSync(z, paare(f).reduce((t, [a, e]) => t.replace(a, () => e), lies(f)));
    const rote = (await lauf(k, f.teil)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, lies(f));
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
