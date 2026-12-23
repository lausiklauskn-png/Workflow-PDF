/* Gegenprobe zu tests/ki-maske.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile
   umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', U = 'assets/uebersetzung.js', T = 'assets/sprache-texte.js';
const FAELLE = [
  { name: 'A: der Klartext geht hinaus', datei: U, a: 'aus = await senden(m.texte)', e: 'aus = await senden(texte)', trifft: /hinaus geht nur der verdeckte Text/ },
  { name: 'A: die Maske wird übergangen', datei: U, a: 'maske && texte.length && !maskeFehlt(maske) ? verdecktSenden(texte)', e: 'false ? verdecktSenden(texte)', trifft: /hinaus geht nur der verdeckte Text/ },
  { name: 'A: die Antwort wird nicht zurückgesetzt', datei: U, a: 'klar = await m.zurueck(aus.slice())', e: 'klar = aus.slice()', trifft: /zurück kommt der klare Text/ },
  { name: 'A: die KI erfährt nichts von Platzhaltern', datei: U, a: 'kiPrompt(von, nach, !!maske)', e: 'kiPrompt(von, nach, false)', trifft: /erklärt die Platzhalter/ },
  { name: 'A: Platzhalter werden nicht verglichen', datei: U, a: 'if (platzhalter(aus[i]) !== soll[i]) { stat.maskeNeu', e: 'if (false) { stat.maskeNeu', trifft: /genau dieser Absatz wird einmal neu gefragt/ },
  { name: 'A: doppelte zählen wie einfache', datei: U, a: ".sort().join('')", e: ".filter((p, i, l) => l.indexOf(p) === i).sort().join('')", trifft: /Platzhalter doppelt/ },
  { name: 'A: die Reihenfolge muss gleich bleiben', datei: U, a: ".sort().join('')", e: ".join('')", trifft: /andere Reihenfolge/ },
  { name: 'A: nach dem zweiten Mal bleibt die falsche Antwort', datei: U, a: 'if (platzhalter(aus[i]) !== soll[i]) offen.push(i); }', e: '}', trifft: /auch beim zweiten Mal/ },
  { name: 'A: neu gefragt wird im Klartext', datei: U, a: 'await senden([m.texte[i]])', e: 'await senden([texte[i]])', trifft: /genau dieser Absatz wird einmal neu gefragt/ },
  { name: 'A: die Sperre gilt nicht', datei: U, a: 'if (m && m.sperre) throw', e: 'if (false) throw', trifft: /die Maske gesperrt/ },
  { name: 'A: bei einem Fehler der Maske geht der Klartext hinaus', datei: U, a: '} catch (e) { throw gesperrt((e && e.message) || String(e)); }', e: '} catch (e) { return senden(texte); }', trifft: /wirft einen Fehler/ },
  { name: 'A: eine unvollständige Antwort der Maske genügt', datei: U, a: 'm.texte.length !== texte.length || ', e: '', trifft: /zu wenige Texte/ },
  { name: 'A: ohne Rückweg wird trotzdem gesendet', datei: U, a: " || typeof m.zurueck !== 'function'", e: '', trifft: /kein Rückweg/ },
  { name: 'A: etwas anderes als Text geht hinaus', datei: U, a: " || m.texte.some(t => typeof t !== 'string')", e: '', trifft: /etwas anderes als Text/ },
  { name: 'A: scheitert das Zurücksetzen, kommen Platzhalter', datei: U, a: "} catch (e) { throw new Error('Die Maske konnte die Platzhalter nicht zurücksetzen: ' + ((e && e.message) || e)); }", e: '} catch (e) { klar = aus; }', trifft: /klappt das Zurücksetzen nicht/ },
  { name: 'A: ein stehender Platzhalter bleibt im Text', datei: U, a: '.some(p => t.includes(p) && !texte[i].includes(p))', e: '.some(p => false)', trifft: /bleibt ein Platzhalter stehen/ },
  { name: 'A: Klammern des Textes gelten als Platzhalter', datei: U, a: 't.includes(p) && !texte[i].includes(p)', e: 't.includes(p)', trifft: /Klammern, die schon im Text/ },
  { name: 'A: der Zweck kommt nicht an', datei: U, a: "{ zweck: 'seite', dok: null }, fn.info,", e: "{ zweck: 'seite', dok: null },", trifft: /erfährt Zweck/ },
  { name: 'A: Sprachnamen werden nicht erkannt', datei: U, a: "s.replace(/e[ns]?$/, '') === n", e: 'false', trifft: /Kürzel oder Name/ },
  { name: 'A: jedes Wort gilt als Sprache', datei: U, a: 'Object.keys(SPRACHEN).includes(s) ? s', e: 'SPRACHEN[s] ? s', trifft: /Unbekanntes ergibt nichts/ },
  { name: 'B: die Maske erreicht den Übersetzer nicht', datei: A, a: 'modell: EINST.uebModell[EINST.anbieter], maske }', e: 'modell: EINST.uebModell[EINST.anbieter] }', trifft: /B: in keiner Anfrage/ },
  { name: 'B: am Knopf steht nichts von der Maske', datei: A, a: "' · ' + (UE.maskeFehlt(kiMaske()) ? 'gesperrt' : kiMaske() ? 'verdeckt' : 'ohne Maske')", e: "''", trifft: /B: der Knopf sagt|B: auch am Rückweg/ },
  { name: 'B: auch mit Maske fragt jeder Auftrag', datei: A, a: "EINST.kiOk[okKey] = true; einstSpeichern();", e: '', trifft: /B: mit Maske fragt der zweite/ },
  { name: 'B: mit Maske wird nie gefragt', datei: A, a: 'else if (!EINST.kiOk[okKey]) {', e: 'else if (false) {', trifft: /B: beim ersten Mal/ },
  { name: 'B: die Gegenprobe nennt sich nicht', datei: A, a: "zurueck.info = { zweck: 'gegenprobe', dok: d.id }", e: 'zurueck.info = {}', trifft: /B: Seite, Gegenprobe/ },
  { name: 'B: bei Einträgen fehlt, was sie sind', datei: A, a: "dok: dok || null, felder: was }", e: 'dok: dok || null }', trifft: /B: je Eintrag|läuft durch/ },
  { name: 'B: der Rückweg nennt die übersetzte Beschriftung', datei: A, a: 'false, src.id, imOriginal)', e: 'false, src.id)', trifft: /B: Rückweg: verdeckt/ },
  { name: 'B: der Rückweg nennt das falsche Dokument', datei: A, a: 'false, src.id, imOriginal)', e: 'false, d.id, imOriginal)', trifft: /B: Rückweg: verdeckt/ },
  { name: 'B: die Knöpfe am Rückweg warten auf den Browser', datei: A, a: "      if (dl.querySelector('[data-tabreihe]')) chromeTabKnoepfe(dl.querySelector('[data-tabreihe]'), () => ({ rueck: id }));", e: '      await UE.browserVerfuegbar(von, nach);', trifft: /B: Rückweg: verdeckt/ },
  { name: 'B: der Bericht verschweigt Unübersetztes', datei: A, a: 'if (n) zeile.hinweise.push(n + ', e: 'if (false) zeile.hinweise.push(n + ', trifft: /B: verliert die KI/ },
  { name: 'C: ohne Maske nur einmal gefragt', datei: A, a: "    if (!maske) {\n      if (!await frage(", e: "    if (!maske) {\n      if (!EINST.kiOk.x && !(EINST.kiOk.x = await frage(", dazu: [A, "'Ohne Maske senden')) return null;", "'Ohne Maske senden'))) return null;"], trifft: /C: der nächste Auftrag fragt wieder/ },
  { name: 'C: „Abbrechen“ sendet trotzdem', datei: A, a: "'Ohne Maske senden')) return null;", e: "'Ohne Maske senden')) { /* weiter */ }", trifft: /C: „Abbrechen“ sendet nichts/ },
  { name: 'C: „Mit KI erkennen“ fragt nur einmal', datei: A, a: "if (!await frage('Seiten als Bild an die KI senden?'", e: "if (!(window.__x = window.__x ? 1 : 2, window.__x === 1) && !await frage('Seiten als Bild an die KI senden?'", trifft: /Auftrag 2/ },
  { name: 'C: „Abbrechen“ sendet das Bild trotzdem', datei: A, a: "${JE_AUFTRAG}`, 'Senden')) return;", e: "${JE_AUFTRAG}`, 'Senden')) { /* weiter */ }", trifft: /sendet kein Bild/ },
  { name: 'C: es wird zweimal gefragt', datei: A, a: "${JE_AUFTRAG}`, 'Senden')) return;", e: "${JE_AUFTRAG}`, 'Senden')) return; if (!await frage('Wirklich?', '', 'Ja')) return;", trifft: /ohne zweite Frage/ },
  { name: 'D: die Vorgabe wird überhört', datei: A, a: 'nachVorgabe = nachVon || EINST.ueNach', e: 'nachVorgabe = EINST.ueNach', trifft: /D: die Zielsprache ist vorgewählt/ },
  { name: 'D: die Vorgabe überschreibt die gemerkte Wahl', datei: A, a: 'if (!opt.nach && !opt.von) {', e: 'if (true) {', trifft: /D: übersetzt wird in die vorgewählte/ },
  { name: 'D: Unbekanntes wird verschwiegen', datei: A, a: '${opt.nach && !nachVon ? `', e: '${false ? `', trifft: /D: eine unbekannte Sprache/ },
  { name: 'D: der fremde Name wird als HTML eingesetzt', datei: A, a: 'h(String(opt.nach).slice(0, 40))', e: 'String(opt.nach).slice(0, 40)', trifft: /D: eine unbekannte Sprache/ },
  { name: 'D: „von“ wird überhört', datei: A, a: 'UE.sprachCode(opt.von) || EINST.ueVon', e: 'EINST.ueVon', trifft: /D: auch „von“/ },
  { name: 'D: die Frage ist nicht übersetzt', datei: T, a: '"Text ohne Maske an die KI senden?": "Отправить', e: '"weg": "Отправить', trifft: /D: Knöpfe und Fragen stehen auf RU/ },
  { name: 'D: die Meldung ist nicht übersetzt', datei: T, a: '"{} Absatz/Absätze blieben im Original: Die KI hat dort Platzhalter der Maske verändert.": "فقرات', e: '"weg2": "فقرات', trifft: /D: Meldungen der Maske stehen auf AR/ },
  { name: 'A: der Riegel sitzt nicht am Senden', datei: U, a: 'if (maskeFehlt(maske)) throw new Error(OHNE_MASKE);', e: '', trifft: /A: Pflicht, die Maske fehlt/ },
  { name: 'A: der Riegel wird nur einmal je Auftrag geprüft, nicht bei der Wiederholung', datei: U, a: '      if (maskeFehlt(maske)) throw new Error(OHNE_MASKE);', e: '      if (!stat.anfragen && maskeFehlt(maske)) throw new Error(OHNE_MASKE);', trifft: /Wiederholung nach langem Warten|beim nächsten Senden/ },
  { name: 'A: irgendeine Maske genügt', datei: U, a: "!(m && typeof m.verdecken === 'function')", e: '!m', trifft: /Maske ist leer|kein brauchbares/ },
  { name: 'A: der Riegel gilt immer, auch ohne Schalter', datei: U, a: '!!(window.WFP && WFP.kiMaskePflicht === true) && ', e: '', trifft: /nur true schaltet/ },
  { name: 'A: auch 1 oder „ja“ schaltet ein', datei: U, a: 'WFP.kiMaskePflicht === true)', e: 'WFP.kiMaskePflicht)', trifft: /nur true schaltet/ },
  { name: 'E: am Knopf steht weiter „ohne Maske“', datei: A, a: "(UE.maskeFehlt(kiMaske()) ? 'gesperrt' : kiMaske()", e: '(kiMaske()', trifft: /E: am Knopf steht/ },
  { name: 'E: es wird trotzdem gefragt', datei: A, a: 'if (UE.maskeFehlt(kiMaske())) { toast(UE.OHNE_MASKE); return null; }', e: '', trifft: /E: ein Tipp darauf/ },
  { name: 'E: geprüft wird nur beim Tippen', datei: U, a: 'if (maskeFehlt(maske)) throw new Error(OHNE_MASKE);', e: '', trifft: /E: Pflicht erst nach dem Öffnen/ },
  { name: 'E: der Satz ist nicht übersetzt', datei: T, a: '"Die Maske fehlt gerade, deshalb geht kein Text an die KI. Bitte lade die App neu und versuche es noch einmal.": "Маски', e: '"weg3": "Маски', trifft: /E: gesperrt steht auf RU/ },
  { name: 'E: Chrome (Seiten) verschweigt „unverdeckt“', datei: A, a: 'von selbst. Der Text geht dabei unverdeckt an', e: 'von selbst. Der Text geht dabei an', trifft: /sagen ausdrücklich „unverdeckt“ — DE/ },
  { name: 'E: Chrome (Einträge) verschweigt „unverdeckt“', datei: A, a: 'NAME_DE[nach])}. Der Text geht dabei unverdeckt an', e: 'NAME_DE[nach])}. Der Text geht dabei an', trifft: /sagen ausdrücklich „unverdeckt“ — DE/ },
  { name: 'E: ChatGPT im Scanner verschweigt „unverdeckt“', datei: 'assets/scanner.js', a: 'Das Seitenbild geht unverdeckt an ChatGPT', e: 'Das Seitenbild geht an ChatGPT', trifft: /sagen ausdrücklich „unverdeckt“ — DE/ },
];
// dazu = [Datei, alt, neu]: ein zweiter Riegel, der den ersten sonst deckt
const oft = (d, a) => fs.readFileSync(path.join(WURZEL, d), 'utf8').split(a).length - 1, zahl = f => f.dazu && oft(f.dazu[0], f.dazu[1]) !== 1 ? 0 : oft(f.datei, f.a);
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-maske-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, nur = '') => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/ki-maske.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: nur }, timeout: 900000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.split('\n').filter(l => l.includes('ROT')).join('\n').slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const z2 = f.dazu && path.join(k, f.dazu[0]), heil2 = z2 && fs.readFileSync(z2, 'utf8'); if (z2) fs.writeFileSync(z2, heil2.replace(f.dazu[1], () => f.dazu[2]));
    const rote = (await lauf(k, f.name[0])).aus.split('\n').filter(l => l.includes('✗ ROT')); if (z2) fs.writeFileSync(z2, heil2); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
