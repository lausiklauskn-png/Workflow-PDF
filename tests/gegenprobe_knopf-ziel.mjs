/* Gegenprobe zu tests/knopf-ziel.mjs: in einer WEGWERF-KOPIE je ein Fehler; jeder muss die Probe mit passender roter Zeile umwerfen.
   NUR_ANKER=1 prüft nur die Anker, NUR_FALL="…" fährt nur passende Fälle. Ohne TMPDIR fahren (Chromium-Absturz bei langem Pfad). */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'assets/app.js', I = 'index.html';
const ALTER_KNOPF = '<button class="ikon sprache-k" id="btnSprache" title="Sprache der App"><span data-kein-ue>DE</span></button>';
const ALTE_FUNKTION = "  function spracheKnopf() { const b = $('btnSprache'); if (b && WFP.Sprache) b.querySelector('span').textContent = WFP.Sprache.SPRACHEN.find(x => x.code === WFP.Sprache.lang).kurz; }";
const FAELLE = [
  { name: 'alter Stand: der Knopf zeigt die aktive Sprache („DE“)', trifft: /Sprachkürzel|heißt „Sprache“|heißt „Language“/, aend: [
    [I, '<button class="ikon sprache-k" id="btnSprache" title="Sprache" aria-label="Sprache" aria-haspopup="dialog">🌐</button>', ALTER_KNOPF],
    [A, "  function spracheKnopf() { const b = $('btnSprache'); if (b) b.dataset.aktiv = (WFP.Sprache && WFP.Sprache.lang) || 'de'; }", ALTE_FUNKTION]] },
  { name: 'Knopf ohne Namen (aria-label fehlt)', trifft: /heißt „Sprache“|heißt „Language“/, aend: [
    [I, ' aria-label="Sprache" aria-haspopup="dialog">🌐</button>', ' aria-haspopup="dialog">🌐</button>']] },
  { name: 'die Auswahl zeigt keinen Haken', trifft: /trägt den Haken|wandert der Haken|Haken steht/, aend: [
    [A, "<span class=\"sprach-haken\" data-sprach-haken aria-hidden=\"true\">${x.code === SP.lang ? '✓' : ''}</span>", "<span class=\"sprach-haken\" data-sprach-haken aria-hidden=\"true\"></span>"]] },
  { name: 'der Haken wandert beim Wechsel nicht mit', trifft: /wandert der Haken/, aend: [
    [A, "x.querySelector('[data-sprach-haken]').textContent = an ? '✓' : ''; if (an) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current');", '']] },
  // Präzisierung (Klaus 2026-12-10): Symbol = Zustand, Text = Handlung, kein Symbol täuscht vor
  { name: 'SYMBOL: Auswahl-Haken steht immer da, auch ohne Wahl', trifft: /kein Haken, solange nicht gewählt/, aend: [
    [A, "aria-pressed=\"${WAHL.has(d.id)}\">${WAHL.has(d.id) ? '✓' : ''}</button>", "aria-pressed=\"${WAHL.has(d.id)}\">✓</button>"]] },
  { name: 'TEXT: „? Nicht ganz geprüft“ nennt das Ziel nicht', trifft: /Nicht ganz geprüft · Prüfbericht/, aend: [
    [A, 'data-pruefung="ungeprueft">? Nicht ganz geprüft · Prüfbericht</button>', 'data-pruefung="ungeprueft">? Nicht ganz geprüft</button>']] },
  { name: 'SPERRE: geschlossenes Schloss bei offener Seite', trifft: /Sperr-Knopf|geschlossenes Schloss/, aend: [
    [I, '<button class="ikon" id="btnHilfe" title="So geht\'s">?</button>', '<button class="ikon" id="btnSperre" title="Gesperrt">🔒</button><button class="ikon" id="btnHilfe" title="So geht\'s">?</button>']] },
];
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const zaehlt = (s, a) => s.split(a).length - 1;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) for (const [d, a] of f.aend) { if (zaehlt(fs.readFileSync(path.join(WURZEL, d), 'utf8'), a) !== 1) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name + ' (' + d + ')'); } }
  console.log(`${FAELLE.length} Fälle geprüft · ${tot} tote Anker`); process.exit(tot ? 1 : 0);
}
const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'wfpdf-gp-knopf-ziel-'));
const kopieren = () => { fs.rmSync(kopie, { recursive: true, force: true }); fs.mkdirSync(kopie);
  for (const e of fs.readdirSync(WURZEL)) if (!['node_modules', '.git'].includes(e)) fs.cpSync(path.join(WURZEL, e), path.join(kopie, e), { recursive: true });
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(kopie, 'node_modules')); };
const lauf = () => spawnSync('node', [path.join(kopie, 'tests/knopf-ziel.mjs')], { env: { ...process.env, WURZEL: kopie }, encoding: 'utf8', timeout: 600000 });
kopieren();
const b = lauf(); if (b.status !== 0) { console.log('Ausgangslage ist schon rot.\n' + (b.stdout || '').slice(-1500)); process.exit(2); }
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  kopieren();
  let heil = true;
  for (const [d, a, e] of f.aend) { const p = path.join(kopie, d), s = fs.readFileSync(p, 'utf8'); if (zaehlt(s, a) !== 1) { heil = false; break; } fs.writeFileSync(p, s.replace(a, () => e)); }
  if (!heil) { tot++; console.log('  ☠ TOTER ANKER: ' + f.name); continue; }
  const r = lauf(); const rote = (r.stdout || '').split('\n').filter(l => l.includes('✗ ROT'));
  if (!rote.length) { durch++; console.log('  ✗ DURCHGERUTSCHT: ' + f.name); }
  else if (!rote.some(l => f.trifft.test(l))) { falsch++; console.log('  ⚠ AUS FALSCHEM GRUND: ' + f.name + '\n      ' + rote.join('\n      ').slice(0, 600)); }
  else { gefangen++; console.log('  ✓ gefangen: ' + f.name + '  (' + rote.length + ' rot)'); }
}
fs.rmSync(kopie, { recursive: true, force: true });
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
