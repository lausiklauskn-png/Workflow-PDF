/* Gegenprobe zu tests/pruefung-original.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter
   Zeile umwerfen. NUR_ANKER=1 nur die Anker, NUR_FALL="…" nur passende Fälle; drei laufen zugleich (PARALLEL=1: nacheinander).
   Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', E = 'assets/eingang.js';
const FAELLE = [
  { name: 'das Original wird immer statt der PDF geprüft', datei: A, a: 'const foto = !!ob && !!WFP.Eingang.fotoArt(ob) && !gleicheBytes(ob, datei)', e: 'const foto = !!ob', trifft: /B: Arbeitsstand: geprüft wird die PDF/ },
  { name: 'entschieden wird nach quelle statt nach den Bytes', datei: A, a: '!!WFP.Eingang.fotoArt(ob) &&', e: "d.quelle === 'foto' &&", trifft: /behauptet „foto“|auch wenn quelle/ },
  { name: 'das Foto wird nie geprüft', datei: A, a: 'const foto = !!ob && !!WFP.Eingang.fotoArt(ob) && !gleicheBytes(ob, datei)', e: 'const foto = false', trifft: /D: geprüft wird das Foto/ },
  { name: 'alles gilt als Foto', datei: E, a: "s(8, 4) === 'WEBP' ? 'webp' : '';", e: "s(8, 4) === 'WEBP' ? 'webp' : 'x';", trifft: /A: vier Fotoarten/ },
  { name: 'PNG wird nicht als Foto erkannt', datei: E, a: "s(0, 4) === '\\x89PNG'", e: 'false', trifft: /A: vier Fotoarten/ },
  { name: 'jede Urfassung wird nach der Prüfung gelöscht', datei: A, a: 'if (ob && gleicheBytes(ob, geprueft || await alsU8(await DB.getFile(id)))) await', e: 'if (ob) await', trifft: /liegt danach unverändert da|die Datei bleibt/ },
  { name: 'eine andere PDF wird gelöscht', datei: A, a: 'if (ob && gleicheBytes(ob, geprueft || await alsU8(await DB.getFile(id)))) await', e: 'if (ob && ob[0] !== 123) await', trifft: /C: eine andere PDF daneben: sie bleibt/ },
  { name: 'dieselbe PDF bleibt doppelt liegen', datei: A, a: 'gleicheBytes(ob, geprueft || await alsU8(await DB.getFile(id)))', e: 'gleicheBytes(ob, geprueft)', trifft: /C: dieselbe PDF/ },
  { name: 'verglichen wird mit dem Stand vor der Prüfung', datei: A, a: 'await originalAufraeumen(id, foto && b);', e: 'await originalAufraeumen(id, b);', trifft: /C: ändert sich das Dokument/ },
  { name: 'das geprüfte Foto bleibt liegen', datei: A, a: 'await originalAufraeumen(id, foto && b);', e: 'await originalAufraeumen(id);', trifft: /D: geprüft wird das Foto/ },
  { name: 'gelöscht wird auch, wenn die Prüfung nicht lief', datei: A, a: 'if (r.art) await originalAufraeumen', e: 'await originalAufraeumen', trifft: /D: lief die Prüfung nicht/ },
  { name: 'angehängte Seiten bleiben ungeprüft', datei: A, a: ' && (d.pages || []).length <= 1 ? await alsU8', e: ' ? await alsU8', trifft: /D: mit angehängter Seite/ },
  { name: 'das alte Foto bleibt neben dem neuen Arbeitsstand', datei: A, a: 'if (altesFoto && window.WFP.Eingang &&', e: 'if (false &&', trifft: /E: der Arbeitsstand ersetzt/ },
  { name: 'alte Befunde über den Arbeitsstand gelten weiter', datei: A, a: "d.pruefung.art === 'text' ||", e: "d.pruefung.art === 'nie' ||", trifft: /F: / },
  { name: 'die Karte zeigt sie weiter als geprüft', datei: A, a: "if (!p || (pruefungUeberholt(d) && p.stand !== 'warnung'))", e: 'if (!p)', trifft: /F: „sauber“ über/ },
  { name: 'eine alte Warnung verschwindet vor der neuen Prüfung', datei: A, a: "(pruefungUeberholt(d) && p.stand !== 'warnung')", e: 'pruefungUeberholt(d)', trifft: /F: eine Warnung bleibt/ },
  { name: 'der Bericht nennt den Befund nicht veraltet', datei: A, a: `</p>' : pruefungAlt(d) || pruefungUeberholt(d) ? '<p class="hinweis" data-pruef-alt>`, e: `</p>' : pruefungAlt(d) ? '<p class="hinweis" data-pruef-alt>`, trifft: /F: der alte Bericht/ },
  { name: 'große Dokumente fragen nicht noch einmal', datei: A, a: 'if (d.pruefGefragt && (!pruefungUeberholt(akt()) || PRUEF.erneuert.has(d.id))) return;', e: 'if (d.pruefGefragt) return;', trifft: /F: 61 Seiten/ },
  { name: '„schon gefragt“ aus der fremden Datei gilt', datei: A, a: 'delete d.pruefung; delete d.pruefGefragt;', e: 'delete d.pruefung;', trifft: /„schon gefragt“/ },
  { name: 'nach dem Anhängen gilt der alte Befund weiter', datei: A, a: "d.pruefung = Object.assign({}, d.pruefung, { ueberholt: true });", e: ';', trifft: /H: nach dem Anhängen/ },
  { name: 'die Karte erfährt nichts vom Anhängen', datei: A, a: 'befundUeberholt(S.doc); S.doc.pages', e: 'S.doc.pages', trifft: /H: nach dem Anhängen/ },
  { name: 'eine laufende Prüfung nimmt neue Seiten für geprüft', datei: A, a: 'if ((PRUEF.angehaengt.get(id) || 0) !== (angehaengt || 0)) r.ueberholt = true;', e: '', trifft: /H: angehängt, während/ },
  { name: 'der Bericht sagt nichts von den neuen Seiten', datei: A, a: "\${p.ueberholt ? '", e: "\${false ? '", trifft: /H: ihr Bericht/ },
  { name: 'eine PDF, die wie ein Bild beginnt, gilt als Bild', datei: A, a: "if (!foto && r.art && r.art !== 'pdf') {", e: 'if (false) {', trifft: /G: / },
];
const zahl = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length - 1;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Skripte kopieren, die großen Ordner nur verlinken */
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-original-'));
  for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = k => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/pruefung-original.mjs')], { env: { ...process.env, WURZEL: k }, timeout: 300000 }); let aus = ''; p.stdout.on('data', x => { aus += x; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (zahl(f) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e));
    const rote = (await lauf(k)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
    else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
    else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
