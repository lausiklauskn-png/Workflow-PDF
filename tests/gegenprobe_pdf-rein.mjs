/* Gegenprobe zu tests/pdf-rein.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', N = 'assets/pdf-rein-anschluss.js', B = 'assets/pro-pdf-rein.js';
const FAELLE = [
  { name: 'der Baustein legt sich nicht um das Speichern', datei: B, a: 'if (!P || !P.prototype) return false; var jetzt', e: 'if (!P || !P.prototype) return false; if (P) return true; var jetzt', trifft: /S: In Teile aufteilen: Link/ },
  { name: 'index.html lädt den Baustein nicht', datei: 'index.html', a: '<script defer src="assets/pro-pdf-rein.js?v=', e: '<script defer data-weg="', trifft: /S: Stapel-Brief: Link/ },
  { name: 'der Baustein kappt keine Verweise auf fehlende Seiten', datei: B, a: 'if (!doc.isEncrypted) verweiseKappen(doc, L, bericht, streng);', e: '', trifft: /S: .*(Link|Formularfeld)/ },
  { name: 'der Baustein lässt verwaiste Objekte stehen', datei: B, a: 'ab.forEach(function (x) { ctx.delete(x[0]);', e: 'ab.forEach(function (x) {', trifft: /alte Feldinhalt|früher gelöschte Seite/ },
  { name: 'das Original wird unbesehen weitergegeben', datei: A, a: 'return WFP.PdfRein.original(doc, bytes);', e: 'return { bytes, hinweise: [] };', trifft: /Teilen des Originals/ },
  { name: 'scheitert das Aufräumen, bleibt es still (mit Einträgen)', datei: N, a: 'if (!da || !erg.bytes || !R.istSauber(erg.bytes)) {', e: 'if (false) {', trifft: /scheitert das Aufräumen/ },
  { name: 'scheitert das Aufräumen, bleibt es still (Original)', datei: N, a: "return { bytes, hinweise: [WARNUNG], grund: 'rest' };", e: 'return { bytes, hinweise: [] };', trifft: /scheitert das Aufräumen/ },
  { name: 'Hinweise der Ausgabe kommen beim Teilen nicht an', datei: A, a: "if (r.hinweise.length) hinweise.push(...r.hinweise.map(x => '„' + d.name + '“: ' + x));", e: '', trifft: /scheitert das Aufräumen/ },
  { name: 'eine Übersetzung wird ohne Hinweis geteilt', datei: A, a: 'if (teilbar && !hinweise.length && !offeneFrage) {', e: 'if (teilbar && !hinweise.length) {', trifft: /erst der ruhige Hinweis|läuft durch/ },
  { name: '„ohne Originaltext“ gibt doch die gewöhnliche Fassung', datei: A, a: 'if (opt && (opt.alsBilder || (opt.ohneOriginal && verdeckterText(doc, m)))) {', e: 'if (opt && opt.alsBilder) {', trifft: /der Originaltext steht nicht mehr/ },
  { name: 'der Haken im Ausgabe-Dialog wirkt nicht', datei: A, a: "m === 'druck' ? 'fest' : m, { ohneOriginal: ohne });", e: "m === 'druck' ? 'fest' : m);", trifft: /mit Haken/ },
  { name: 'als Bild: Einträge auf gedrehten Seiten sitzen falsch', datei: A, a: 't: [1, 0, 0, -1, 0, b.seite[1]], rot: 0 }', e: '}', trifft: /gedrehten Seite/ },
  { name: 'gewöhnliche Dokumente bekommen den Hinweis auch', datei: A, a: "if (d.uebersetzung) return 'uebersetzung';", e: "return 'uebersetzung';", trifft: /gewöhnliches Dokument: kein Hinweis/ },
  { name: 'DECK: ein geänderter Eintrag gilt nicht als verdeckt', datei: A, a: ": deckfeld(f)) ? 'deckfeld' : '';", e: ": false) ? 'deckfeld' : '';", trifft: /D: geänderter Eintrag: erst/ },
  { name: 'DECK: jedes Deckfeld gibt einen Hinweis, auch unverändert', datei: A, a: '(f.gedruckt == null || glatt(f.value) !== glatt(f.gedruckt))', e: 'true', trifft: /D: gedruckter Eintrag unverändert/ },
  { name: 'DECK: Felder von früher gelten als unverändert', datei: A, a: '(f.gedruckt == null || glatt', e: '(f.gedruckt != null && glatt', trifft: /Felder von früher/ },
  { name: 'DECK: Leerzeichen zählen als Änderung', datei: A, a: "const glatt = v => String(v == null ? '' : v).replace(/\\s+/g, ' ').trim();", e: "const glatt = v => String(v == null ? '' : v);", trifft: /Leerzeichen zählen nicht/ },
  { name: 'DECK: die Deckfläche wird nicht ins Bild gemalt', datei: A, a: 'if (felder) EX.deckenMalen(x, felder, c.width, c.height);', e: '', trifft: /Bildpunkte/ },
  { name: 'DECK: im HTML bleibt der alte Eintrag im Bild', datei: 'assets/html-export.js', a: 'WFP.Export.deckenMalen(x, doc.fields.filter(f => f.page === i), c.width, c.height);', e: '', trifft: /HTML zum Ausfüllen/ },
  { name: 'DECK: die Vorlese-Struktur bleibt', datei: A, a: "['StructTreeRoot', 'MarkInfo'].forEach(k => z.catalog.delete(N(k)));", e: '', trifft: /steht nicht mehr in der Datei/ },
  { name: 'DECK: alle Seiten werden Bild', datei: A, a: 'if (!betroffen(n)) continue;', e: '', trifft: /nur die betroffene Seite/ },
  { name: 'DECK: Stempel der Seite verschwinden', datei: A, a: "intent: 'print', annotationMode: 1 }", e: "intent: 'print', annotationMode: 0 }", trifft: /Stempel/ },
  { name: 'DECK: die Wahl wird nicht gemerkt', datei: A, a: 'x => { x.verdecktWahl = w; }', e: 'x => {}', trifft: /beim nächsten Teilen|die Wahl/ },
  { name: 'DECK: gemerkt „ohne“ gibt doch die gewöhnliche Fassung', datei: A, a: "(wahl != null ? wahl : d.verdecktWahl === 'ohne')", e: '!!wahl', trifft: /beim nächsten Teilen/ },
  { name: 'DECK: kein kleiner Hinweis nach dem Teilen', datei: A, a: 'window.__wfpdfTeilen.geteilt = true; klein(); return;', e: 'window.__wfpdfTeilen.geteilt = true; return;', trifft: /beim nächsten Teilen|steht klein da/ },
  { name: 'DECK: ein geleertes Feld gibt das Original weiter', datei: A, a: "f.value !== false) || deckfeld(f)); }", e: "f.value !== false)); }", trifft: /geleerter Eintrag/ },
  { name: 'DECK: die leere Vorlage gilt als unbedenklich', datei: A, a: "m === 'vorlage' ? f.decken && f.type !== 'check' : deckfeld(f)) ? 'deckfeld'", e: "deckfeld(f)) ? 'deckfeld'", trifft: /Vorlage/ },
  { name: 'DECK: „Felder erkennen“ merkt sich den gedruckten Eintrag nicht', datei: A, a: 'f.value = f.gedruckt = f.inhalt;', e: 'f.value = f.inhalt;', trifft: /merkt sich den gedruckten/ },
  { name: 'DECK: der Hinweis im Ordner folgt der Art nicht', datei: A, a: 'art.onchange = zeigen; zeigen();', e: 'zeigen();', trifft: /Ordner ausgeben/ },
  { name: 'MARKE: das Scheitern steht nicht am Dokument', datei: N, a: 'd.pdfRest = { grund: g, zeit: new Date().toISOString() }; return true;', e: 'return true;', trifft: /W: das Aufräumen scheitert beim Anhängen/ },
  { name: 'MARKE: im Editor nicht zu sehen', datei: A, a: "w.innerHTML = d ? pruefMarke(d) + restMarke(d) : '';", e: "w.innerHTML = d ? pruefMarke(d) : '';", trifft: /W: das Aufräumen scheitert|überdeckt/ },
  { name: 'MARKE: an der Karte nicht zu sehen', datei: A, a: '${pruefMarke(d)}${restMarke(d)}', e: '${pruefMarke(d)}', trifft: /an der Karte/ },
  { name: 'MARKE: Teilen vergisst den Vermerk', datei: A, a: 'if (!neuGebaut && !r.hinweise.includes(W)) r.hinweise.push(W);', e: '', trifft: /vor dem Teilen steht es da/ },
  { name: 'MARKE: Herunterladen fragt nicht vorher', datei: A, a: "const rest = await restFrage(hinweise, [{ doc, bytes: sourceBytes, m: m === 'druck' ? 'fest' : m }]); if (!rest) return;", e: 'const rest = true;', trifft: /„PDF ausgeben“: erst die Frage/ },
  { name: 'MARKE: der Ordner fragt nicht vorher', datei: A, a: 'const rest = await restFrage(hinweise, docs.filter(x => mitRest.has(x.id)).map(x => ({ doc: x, bytes: () => DB.getFile(x.id), m }))); if (!rest) { fb.zu(); return; }', e: 'const rest = true;', trifft: /Ordner als ZIP/ },
  { name: 'MARKE: am Arbeitsstand steht nichts', datei: A, a: "${S.doc.pdfRest ? '<p class=\"hinweis\" data-rest-hinweis>", e: "${false ? '<p class=\"hinweis\" data-rest-hinweis>", trifft: /Arbeitsstand steht es/ },
  { name: 'MARKE: in der Sicherung steht nichts', datei: A, a: '${S.docs.some(x => x.pdfRest) ? `', e: '${false ? `', trifft: /Bibliothek sichern/ },
  { name: 'MARKE: der Vermerk geht nie wieder weg', datei: N, a: 'if (d.pdfRest && weg && d.pdfRest.grund === weg) { delete d.pdfRest; return true; }', e: '', trifft: /nimmt den Vermerk weg/ },
  { name: 'MARKE: die lesbare Kopie wird trotzdem geschrieben', datei: 'assets/stapel.js', a: 'if (WFP.PdfRein && (b.rest || WFP.PdfRein.grundVon(b.bytes) || WFP.PdfRein.grundVon(bytes))) throw', e: 'if (false) throw', trifft: /lesbare Kopie, die sich nicht/ },
  { name: 'MARKE: alte Teile werden nicht gründlich angesehen', datei: A, a: 'const geteilt = !!(doc.teilVon || doc.stapelVon);', e: 'const geteilt = false;', trifft: /ein alter Teil/ },
  { name: 'MARKE: „Als Bilder“ lässt das Alte darunter', datei: A, a: 'ganz = !!(alle || doc.uebersetzung), roh', e: 'ganz = !!doc.uebersetzung, roh', trifft: /als Bilder|ausgabeAlsBilder/ },
  { name: 'MARKE: „Als Bilder“ im Ordner wirkt nicht', datei: A, a: "if (rest === 'bilder') await bauen(new Set(mitRest));", e: '', trifft: /Ordner als ZIP, als Bilder/ },
  { name: 'MARKE: „Als Bilder“ beim Herunterladen wirkt nicht', datei: A, a: "m === 'druck' ? 'fest' : m, { alsBilder: true }));", e: "m === 'druck' ? 'fest' : m, {}));", trifft: /„PDF ausgeben“ als Bilder/ },
  { name: 'MARKE: nach „Als Bilder“ wird weiter gewarnt', datei: A, a: 'neuGebaut = !!(opt && (opt.alsBilder ||', e: 'neuGebaut = !!(opt && (false ||', trifft: /ohne Warnung; WFP|Teilen als Bilder/ },
  { name: 'MARKE: Esc lässt die Frage hängen', datei: A, a: 'if (!g.isConnected) { mo.disconnect(); res(false); }', e: '', trifft: /Esc = abgebrochen/ },
  { name: 'kein ⓘ am Arbeitsstand', datei: A, a: '<details class="hinweis" data-stand-info>', e: '<details class="hinweis">', trifft: /Arbeitsstand/ },
  { name: 'GEMEINSAM: das neue Teil bekommt keinen Vermerk', datei: N, a: "const grundVon = bytes => (da && R.grundVon(bytes)) || '';", e: "const grundVon = bytes => '';", trifft: /G: In Teile aufteilen|G: Stapel-Brief/ },
  { name: 'GEMEINSAM: beim Nachsehen fehlt der alte Grund', datei: N, a: "try { return (await R.bytes(bytes, L, { vorher: alt })).grund ? '' : alt; }", e: 'try { return alt; }', trifft: /G: eine daraus gebaute Übersetzung/ },
  { name: 'GEMEINSAM: die lesbare Kopie sieht nur auf ihr eigenes Speichern', datei: 'assets/stapel.js', a: 'b.rest || WFP.PdfRein.grundVon(b.bytes) || ', e: '', trifft: /G: die lesbare Kopie/ },
  { name: 'GEMEINSAM: eine Übersetzung erbt den Vermerk nicht', datei: N, a: 'if (g && !neu.pdfRest && !await erledigt(d, bytes))', e: 'if (false)', trifft: /G: eine daraus gebaute Übersetzung/ },
  { name: 'GEMEINSAM: auch eine ganz neue Datei erbt ihn', datei: N, a: 'if (g && !neu.pdfRest && !await erledigt(d, bytes))', e: 'if (g)', trifft: /G: eine daraus gebaute Übersetzung/ },
  { name: 'UNBERÜHRT: der Baustein erfährt nicht, dass nichts geändert wurde', datei: N, a: 'unberuehrt: u === true && !bleibt(d), ', e: '', trifft: /unverändertes Original \(technisch\)|als unberührt gemeldet/ },
  { name: 'UNBERÜHRT: eine geänderte Datei gilt als unberührt', datei: N, a: 'd.einSumme === await summe(bytes)', e: 'true', trifft: /als unberührt gemeldet/ },
  { name: 'UNBERÜHRT: beim Einlesen wird kein Fingerabdruck gemerkt', datei: A, a: "if (quelle === 'pdf') d.einSumme = await WFP.PdfRein.summe(bytes);", e: '', trifft: /unverändertes Original \(technisch\)|als unberührt gemeldet/ },
  { name: 'ANGEHÄNGT: auch die neu gebaute Fassung warnt', datei: N, a: "const NACHMESSBAR = ['angehaengt', 'unterschrieben'];", e: 'const NACHMESSBAR = [];', trifft: /G: angehängte Änderungen/ },
  { name: 'ANGEHÄNGT: die Marke bleibt für immer', datei: A, a: "else if (doc.pdfRest && m === 'original' && !neuGebaut && !r.grund && doc.id) await restMerken(doc.id, '');", e: '', trifft: /geht die Marke von selbst/ },
];
// Welche Abschnitte der Probe ein Fall braucht (die ganze Probe dauert Minuten); die Ausgangslage läuft ganz
const teil = f => /^(GEMEINSAM|ANGEHÄNGT)/.test(f.name) ? 'G' : /^UNBERÜHRT/.test(f.name) ? 'GA' : /^DECK/.test(f.name) ? 'D' : /^MARKE/.test(f.name) ? 'W' : /Baustein|Original wird unbesehen/.test(f.name) ? 'SA' : 'U';
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-rein-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/pdf-rein.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.split('\n').filter(l => l.includes('ROT')).join('\n').slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const rote = (await lauf(k, teil(f))).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
