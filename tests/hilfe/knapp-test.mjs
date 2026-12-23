/* Kleiner Läufer mit der Aufrufform von node:test (test, t.test, { skip }), damit übernommene Proben wie alle anderen hier
   „n grün · m ROT“ melden. Gezählt wird jeder Fall ohne Unterfälle; ein Fall mit Unterfällen zählt nur, wenn er selbst scheitert. */
const liste = []; let gruen = 0, rot = 0;
async function lauf(name, opt, fn, tiefe) {
  if (typeof opt === 'function') { fn = opt; opt = {}; }
  if (opt && opt.skip) { console.log('  ⊘ nicht gemessen: ' + name + ' (' + opt.skip + ')'); return; }
  let unter = 0;
  try { await fn({ test: (n, o, f) => { unter++; return lauf(name + ' · ' + n, o, f, tiefe + 1); } }); if (!unter) { gruen++; console.log('  ✓ ' + name); } }
  catch (e) { rot++; console.log('  ✗ ROT: ' + name + ' → ' + String((e && e.message) || e).replace(/\s+/g, ' ').slice(0, 500)); }
}
export default function test(name, opt, fn) { liste.push([name, opt, fn]); if (liste.length === 1) setTimeout(alle, 0); }
async function alle() { for (const [n, o, f] of liste) await lauf(n, o, f, 0); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot || !gruen ? 1 : 0; }
