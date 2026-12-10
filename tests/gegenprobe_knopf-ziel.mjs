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
const NEU_KNOPF = '<button class="ikon sprache-k" id="btnSprache" title="Sprache" aria-label="Sprache" aria-haspopup="dialog"><svg class="ic-uebersetzen" data-ms-translate viewBox="0 -960 960 960" width="1.25em" height="1.25em" fill="currentColor" aria-hidden="true" focusable="false"><path d="m475-80 185-480h79L924-80h-65l-45-117H584L539-80h-64ZM162-201l-42-42 201-201q-51-53-85.5-107.5T183-660h65q16 43 43.5 85t72.5 88q46-48 85-117.5T505-740H40v-60h290v-80h60v80h290v60H567q-17 78-61.5 159.5T406-443l102 104-24 63-121-125-201 200Zm443-51h188l-94-248-94 248Z"/></svg></button>';
const ALTE_FUNKTION = "  function spracheKnopf() { const b = $('btnSprache'); if (b && WFP.Sprache) b.querySelector('span').textContent = WFP.Sprache.SPRACHEN.find(x => x.code === WFP.Sprache.lang).kurz; }";
const FAELLE = [
  { name: 'alter Stand: der Knopf zeigt die aktive Sprache („DE“)', trifft: /Sprachkürzel|heißt „Sprache“|heißt „Language“/, aend: [
    [I, NEU_KNOPF, ALTER_KNOPF],
    [A, "    if (L.length === 2) { const ziel = L.find(x => x.code !== akt); b.innerHTML = `<span data-kein-ue>${h(ziel.kurz)}</span>`; b.dataset.ziel = ziel.code; }\n    else if (!b.querySelector('[data-ms-translate]')) { b.innerHTML = UEBERSETZEN_SYMBOL; delete b.dataset.ziel; }", "    b.innerHTML = `<span data-kein-ue>${L.find(x => x.code === akt).kurz}</span>`;"]] },
  { name: 'Knopf ohne Namen (aria-label fehlt)', trifft: /heißt „Sprache“|heißt „Language“/, aend: [
    [I, ' aria-label="Sprache" aria-haspopup="dialog"><svg', ' aria-haspopup="dialog"><svg']] },
  { name: 'SYMBOL: Globus 🌐 statt Übersetzungs-Symbol', trifft: /translate-SVG|kein Globus/, aend: [[I, NEU_KNOPF, '<button class="ikon sprache-k" id="btnSprache" title="Sprache" aria-label="Sprache" aria-haspopup="dialog">🌐</button>']] },
  { name: 'ZWEI: bei zwei Sprachen zeigt der Knopf den Zustand statt des Ziels', trifft: /2 Sprachen/, aend: [
    [A, "const ziel = L.find(x => x.code !== akt); b.innerHTML", "const ziel = L.find(x => x.code === akt); b.innerHTML"]] },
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
