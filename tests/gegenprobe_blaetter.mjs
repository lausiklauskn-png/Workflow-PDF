/* Gegenprobe zu tests/blaetter.mjs: in WEGWERF-KOPIEN je ein Stück wegnehmen; jeder Fall muss die Probe mit passender roter Zeile umwerfen.
   NUR_ANKER=1 nur die Anker, NUR_FALL="…|…" nur passende Fälle; drei laufen zugleich (PARALLEL=n). Ohne TMPDIR fahren. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js';
const FAELLE = [
  { name: 'Blätter werden nicht mehr freigegeben', teil: 'AB', a: '  function blattFrei(el, ohneVorschau) {\n', e: '  function blattFrei(el, ohneVorschau) {\n    if (!ohneVorschau) return;\n', trifft: /A: .*unter der Grenze|B: Seite 1 ist freigegeben/ },
  { name: 'der Speicher hat keine Grenze', teil: 'A', a: 'if (k >= n && summe + g > window.WFP.blattSpeicher * 1.001) return;', e: '', auch: [['while (k0 < 10 && ', 'while (false && '], ['Math.sqrt(window.WFP.blattSpeicher / sichtbar / 4 / (w * h)), ', '']], trifft: /A: .*unter der Grenze/ },
  { name: 'bei hohem Zoom wird das Blatt nicht gröber', teil: 'A', a: 'Math.sqrt(window.WFP.blattSpeicher / sichtbar / 4 / (w * h)), ', e: '', auch: [['while (k0 < 10 && ', 'while (false && ']], trifft: /Zoom 3/ },
  { name: 'leere Seiten tragen eine Leinwand in Grundgröße', teil: 'AE', a: '<canvas width="0" height="0"></canvas>', e: '<canvas></canvas>', trifft: /200 Seiten|geschlossen: keine/ },
  { name: 'freigegeben bleibt nichts stehen (weiß beim Zurückrollen)', teil: 'B', a: 'if (ohneVorschau || !c.width) {', e: 'if (true) {', trifft: /winzige Vorschau|in keinem Bild leer/ },
  { name: 'nach dem Zurückrollen wird nicht neu gezeichnet', teil: 'B', a: 'return !!z && !z.veraltet && z.pdf === S.pdf && z.b === m.b && z.h === m.h && z.breite === BLATT.breite;', e: 'return !!z && z.pdf === S.pdf;', trifft: /B: zurückgerollt/ },
  { name: 'die alte Leinwand bleibt neben der neuen stehen', teil: 'B', a: 'alt.remove(); c.className', e: 'c.className', trifft: /genau eine Leinwand|wieder scharf/ },
  { name: 'das neue Blatt wird sichtbar auf dem alten gezeichnet', teil: 'B', a: 'const da = !!z && alt.width > 0,', e: 'const da = false,', trifft: /in keinem Bild leer/ },
  { name: 'beim Zoomen wird das alte Blatt weggeworfen', teil: 'C', a: "if (!neu && z.pdf === S.pdf) {", e: "if (false) {", trifft: /das alte Blatt noch da/ },
  { name: 'der Rand kommt vor der sichtbaren Seite', teil: 'C', a: 'reihe.sort((x, y) => fern(x) - fern(y));', e: 'reihe.sort((x, y) => fern(x) - fern(y)); if (a > 0) reihe.unshift(a - 1);', trifft: /zuerst die sichtbare/ },
  { name: 'überholtes Zeichnen läuft zu Ende', teil: 'C', a: 'if (d.auftrag) try { d.auftrag.cancel(); } catch (_) {}', e: '', auch: [['if (d.weg) return true;\n      if (da)', 'if (da)']], trifft: /das Überholte wird abgebrochen|weitergesprungen/ },
  { name: 'bei gleichem Maß wird nicht neu gezeichnet', teil: 'C', a: '!z.veraltet && ', e: '', trifft: /gleichem Maß/ },
  { name: 'die Lesestelle geht verloren', teil: 'C', a: '    leseStelleSetzen(stelle);\n', e: '', trifft: /Lesestelle/ },
  { name: 'die Tastatur löst Neuzeichnen aus', teil: 'C', a: 'Math.max(innerHeight, (window.screen || {}).height || 0)', e: 'innerHeight', trifft: /Tastatur/ },
  { name: 'freigegeben wird die ganze Seite, nicht nur das Blatt', teil: 'D', a: '      c.replaceWith(k); c.width', e: "      el.querySelector('.lage').innerHTML = ''; c.replaceWith(k); c.width", trifft: /D: Eingabe/ },
  { name: 'nach dem Schließen bleiben die Blätter', teil: 'E', a: 'S.beob = null; }\n    blaetterFrei();', e: 'S.beob = null; }', trifft: /geschlossen: keine/ },
  { name: 'eine kaputte Seite wird endlos versucht', teil: 'E', a: ' && blattDarf(y)', e: '', auch: [['console.error(e); return true;', 'console.error(e); return false;']], trifft: /nicht endlos/ },
  { name: 'eine gescheiterte Seite wird nie wieder versucht', teil: 'E', a: '(y.sichtbar && !k.zu && k.n < BLATT_VERSUCHE)', e: 'false', trifft: /nach Wegrollen und Zurück/ },
  { name: 'eine gescheiterte Seite wird versucht, ohne dass sie aus dem Bild war', teil: 'E', a: 'y.sichtbar && !k.zu && ', e: '', trifft: /einmal gescheitert/ },
  { name: 'die Zahl der Versuche hat keine Grenze', teil: 'E', a: ' && k.n < BLATT_VERSUCHE', e: '', trifft: /höchstens drei/ },
  { name: 'kein Hinweis auf der Seite', teil: 'E', a: 'blattHinweis(el, true); ', e: '', trifft: /Hinweis/ },
  { name: 'der Hinweis liegt über den Feldern', teil: 'E', a: "el.querySelector('.lage').before(n);", e: 'el.appendChild(n);', trifft: /verdeckt kein Feld/ },
  { name: 'der Hinweis bleibt nach dem Zeichnen stehen', teil: 'E', a: 'blattHinweis(el, false); ', e: '', trifft: /ohne Hinweis/ },
  { name: 'nach dem Schließen sperrt der alte Lauf den neuen', teil: 'E', a: 'BLATT.lauf = null; BLATT.soll', e: 'BLATT.soll', auch: [["await new Promise(ok => setTimeout(ok, r)); continue;", "await new Promise(ok => { BLATT.wecker = setTimeout(ok, r); }); continue;"], ['function blaetterFrei() { ', 'function blaetterFrei() { clearTimeout(BLATT.wecker); '], ['if (!BLATT.lauf || BLATT.lauf.pdf !== S.pdf)', 'if (!BLATT.lauf)']], trifft: /der Rand noch wartet|zu 16 Zeitpunkten/ },
  { name: 'Sichtbares fällt weg, wenn der Speicher nicht reicht', teil: 'E', a: 'if (k >= n && summe + g', e: 'if (summe + g', auch: [['while (k0 < 10 && ', 'while (false && ']], trifft: /hohe und flache/ },
  { name: 'Sichtbares wird nicht gröber', teil: 'E', a: 'while (k0 < 10 && ', e: 'while (false && ', trifft: /hohe und flache/ },
  { name: 'an der Grenze springt die Stufe hin und her', teil: 'E', a: 'passt(k0 - 1, naechste)', e: 'passt(k0 - 1, 0)', trifft: /hin und her an der Grenze/ },
  { name: 'die gröbere Stufe bleibt für immer', teil: 'E', a: 'while (k0 && passt(k0 - 1, naechste)) k0--;', e: '', trifft: /wieder fein/ },
  { name: 'reines A4 wird durch Runden schon gröber', teil: 'A', a: 'mehr * 0.64 ** k <= window.WFP.blattSpeicher * 1.001', e: 'mehr * 0.64 ** k <= window.WFP.blattSpeicher', trifft: /reines A4/ },
  { name: 'der Lauf des bisherigen PDFs sperrt den neuen', teil: 'E', a: 'if (!BLATT.lauf || BLATT.lauf.pdf !== S.pdf)', e: 'if (!BLATT.lauf)', trifft: /liefert eine Seite nie mehr/ },
  { name: 'ein Fehler beim Zeichnen wird verschwiegen', teil: 'E', a: 'blattHinweis(el, true); console.error(e);', e: 'blattHinweis(el, true);', trifft: /gemeldet/ }
];
let gefangen = 0, durch = 0, falsch = 0, tot = 0; const paare = f => [[f.a, f.e], ...(f.auch || [])];
const quelle = fs.readFileSync(path.join(WURZEL, A), 'utf8'), lebt = f => paare(f).every(([a]) => quelle.split(a).length === 2);
if (process.env.NUR_ANKER) { for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0); }
const kopieAnlegen = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-blatt-')); for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, teil) => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/blaetter.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: teil }, timeout: 300000 }); let aus = ''; p.stdout.on('data', d => { aus += d; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k, 'ABCDE'); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || process.env.NUR_FALL.split('|').some(n => f.name.includes(n)));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 3)) }, async () => { const k = kopieAnlegen();
  try { while (rest.length) { const f = rest.shift(); if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
    const z = path.join(k, A); fs.writeFileSync(z, paare(f).reduce((t, [a, e]) => t.replace(a, () => e), quelle)); const rote = (await lauf(k, f.teil)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, quelle);
    if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); } else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 700)); } else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); } }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
