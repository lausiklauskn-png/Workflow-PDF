/* Gegenprobe zu tests/aussehen.mjs: je Fall EIN Fehler in einer Wegwerf-Kopie. NUR_ANKER=1 · NUR_FALL="a|b" · PARALLEL=2. Nicht in npm test. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = 'assets/app.js', C = 'assets/style.css';
const FAELLE = [
  { name: '✕ schließt, ohne den Ablauf zu beenden', teil: 'B', datei: A, a: 'if (ende && ende.isConnected && !ende.disabled) ende.click(); else zu();', e: 'zu();', trifft: /✕ an einer Eingabe/ },
  { name: 'der Erklärtext steht immer offen da', teil: 'B', datei: A, a: "info.classList.add('fe-info'); info.hidden = true;", e: "info.classList.add('fe-info');", trifft: /hinter ⓘ/ },
  { name: 'die Knöpfe rollen mit dem Inhalt weg', teil: 'B', datei: A, a: "fuss.classList.add('zeile', 'fe-fuss'); d.append(fuss);", e: 'rumpf.append(fuss);', trifft: /B: / },
  { name: '✕ steht vor dem Titel', teil: 'A', nur: 'Übersetzen|Teilen', datei: A, a: 'b.title = wort; kopf.append(b);', e: 'b.title = wort; kopf.prepend(b);', trifft: /Schließen steht oben/ },
  { name: '„Gespeichert“ bekommt den Aufbau der anderen Fenster', teil: 'B', datei: A, a: "      }, 'flach');", e: '      });', trifft: /Gespeichert: die Sätze/ },
  { name: 'die Einstellungen bekommen den neuen Aufbau', teil: 'B', datei: A, a: "if (art !== 'alt') fensterBauen", e: 'fensterBauen', trifft: /bisherigen Aufbau/ },
  { name: 'das ✕ kennt „Abbrechen“ bei „Nicht aufgeräumt“ nicht', teil: 'B', datei: A, a: ',[data-rest="nein"]', e: ',[data-rest="trotzdem"]', trifft: /Nicht aufgeräumt/ },
  { name: 'der Hinweis zum Originaltext rutscht hinter ⓘ', teil: 'B', datei: A, a: '`<div class="hinweis" data-verdeckt>${verdecktSaetze', e: '`<div class="hinweis" data-fe-info data-verdeckt>${verdecktSaetze', trifft: /PDF ausgeben: Hinweis/ },
  { name: 'Enter löscht wieder', teil: 'B', datei: A, a: "? '[data-n]' : '[data-j]').focus()", e: "? '[data-j]' : '[data-j]').focus()", trifft: /Löschen und Verwerfen/ },
  { name: 'jede Rückfrage steht auf „Abbrechen“', teil: 'B', datei: A, a: "? '[data-n]' : '[data-j]').focus()", e: "? '[data-n]' : '[data-n]').focus()", trifft: /andere Rückfrage/ },
  { name: 'das ✕ im Mycel steht bei 200 % außerhalb', teil: 'A', nur: 'Mycel', datei: C, a: 'strong{padding-block:.15rem;flex:1 1 0;min-width:0;overflow-wrap:anywhere;', e: 'strong{padding-block:.15rem;flex:none;', trifft: /Mycel: / },
  { name: 'das ✕ im Mycel rutscht bei langem Titel nach unten', teil: 'A', nur: 'Mycel', datei: C, a: 'div:first-child{align-items:flex-start!important;', e: 'div:first-child{', trifft: /Mycel: Schließen/ },
  { name: 'die Kurzmeldung liegt wieder über den Knöpfen', teil: 'B', datei: C, a: '.toast:has(~#modals>.dlg-grund){top', e: '.toast:has(~#keins){top', trifft: /Kurzmeldung über einem Fenster/ },
  { name: 'die Kurzmeldung fängt den Tipp ab', teil: 'B', datei: C, a: '.toast.an:has(~#modals>.dlg-grund){pointer-events:none}', e: '', trifft: /Kurzmeldung über einem Fenster/ },
  { name: 'ein Tipp auf die Meldung schließt das Fenster', teil: 'B', datei: A, a: 'e.target === g && !aufMeldung(e)', e: 'e.target === g', trifft: /schließt das Fenster dahinter nicht/ },
  { name: 'der Strich sitzt neben dem Finger', teil: 'B', datei: A, a: '(e.clientX - r.left - c.clientLeft) * breite / c.clientWidth', e: 'e.clientX - r.left', trifft: /Unterschrift: der Strich/ },
  { name: 'der Hauptknopf im Teilen ist blass', teil: 'A', nur: 'Teilen', datei: C, a: 'background:var(--rot);color:#fff}\n.dlg.fenster a{', e: 'background:var(--rot);color:#e88}\n.dlg.fenster a{', trifft: /Teilen: jede Schrift/ },
  { name: 'der Inhalt schiebt die Knöpfe aus dem Fenster', teil: 'A', nur: 'Übersetzen|So geht\'s|PDF ausgeben', datei: C, a: '.fe-rumpf{flex:1 1 auto;min-height:0;overflow:auto;', e: '.fe-rumpf{flex:none;', trifft: /Knöpfe unten/ },
  { name: 'das ✕ im Siegel rutscht unter die Kästen', teil: 'A', nur: 'Siegel', datei: C, a: 'div:has(>#sbkim-siegel-modal-title){order:-1;position:sticky;', e: 'div:has(>#sbkim-siegel-modal-title){', trifft: /Siegel: Schließen/ },
  { name: 'Mycel und Siegel sind wieder dunkel', teil: 'A', nur: 'Mycel', datei: C, a: 'background:var(--flaeche,#fff)!important;color:var(--ink,#16181d)!important;border:1px solid var(--sb-linie)!important;border-top', e: 'border-top', trifft: /Mycel: (offen, hell|jede Schrift)/ },
  { name: 'helle Schrift der Module bleibt auf Weiß stehen', teil: 'A', nur: 'Mycel|Siegel', datei: C, a: ':not(button,button *,a){color:inherit!important}', e: ':not(button,button *,a){}', trifft: /jede Schrift hat Kontrast/ },
  { name: 'Knöpfe zu niedrig', teil: 'A', nur: 'Übersetzen|Teilen', datei: C, a: '.dlg.fenster .knopf{min-height:1.75rem;height:auto;padding:.25rem .625rem;', e: '.dlg.fenster .knopf{min-height:0;height:auto;padding:0 .625rem;', trifft: /Tippflächen/ },
  { name: 'Knöpfe zu groß', teil: 'A', nur: 'Übersetzen|Teilen', datei: C, a: '.dlg.fenster .knopf{min-height:1.75rem;', e: '.dlg.fenster .knopf{min-height:3rem;', trifft: /Tippflächen/ },
  { name: 'Knopftext bricht nicht um', teil: 'A', datei: C, a: 'line-height:1.2;white-space:normal;max-width:100%}', e: 'line-height:1.2;white-space:nowrap}\n.dlg.fenster .wahl b{white-space:nowrap}', trifft: /läuft seitlich hinaus/ }
];
const lebt = f => fs.readFileSync(path.join(WURZEL, f.datei), 'utf8').split(f.a).length === 2; let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) { for (const f of FAELLE) if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); } console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0); }
const kopie = () => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-aussehen-')); for (const e of fs.readdirSync(WURZEL)) { if (e === '.git') continue; if (['node_modules', 'vendor'].includes(e)) fs.symlinkSync(path.join(WURZEL, e), path.join(k, e)); else fs.cpSync(path.join(WURZEL, e), path.join(k, e), { recursive: true }); } return k; };
const lauf = (k, teil, nur) => new Promise(fertig => { const p = spawn('node', [path.join(k, 'tests/aussehen.mjs')], { env: { ...process.env, WURZEL: k, NUR_TEIL: teil, NUR_FENSTER: nur || '' }, timeout: 180000 }); let aus = ''; p.stdout.on('data', d => { aus += d; }); p.on('close', status => fertig({ status, aus })); });
{ const k = kopie(), b = await lauf(k, 'AB'); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + b.aus.slice(-1500)); process.exit(2); } }
const rest = FAELLE.filter(f => !process.env.NUR_FALL || process.env.NUR_FALL.split('|').some(n => f.name.includes(n)));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 2)) }, async () => { const k = kopie(); try { while (rest.length) { const f = rest.shift(); if (!lebt(f)) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  const z = path.join(k, f.datei), heil = fs.readFileSync(z, 'utf8'); fs.writeFileSync(z, heil.replace(f.a, () => f.e)); const rote = (await lauf(k, f.teil, f.nur)).aus.split('\n').filter(l => l.includes('✗ ROT')); fs.writeFileSync(z, heil);
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); } else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); } else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); } } } finally { fs.rmSync(k, { recursive: true, force: true }); } }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`); process.exit(durch || falsch || tot ? 1 : 0);
