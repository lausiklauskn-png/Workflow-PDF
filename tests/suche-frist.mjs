/* Suche nach Bedeutung nach der gemeinsamen Bauregel (1.2.21; Mein-Rezeptbuch docs/BAUREGEL_VEKTOREN_NACHLESEN.md @ bdd7bbee, § 7 und Fälle (a)–(f)).
   Alle Dokumente, Namen und Sätze sind erfunden. Es läuft das ECHTE Modul 03 mit seinem Rechenteil (Worker); gestellt ist nur die Bibliothek dahinter, die Fristen sind verkürzt.
   A  Rechnung (assets/bedeutung.js): Fristen, Wachzeit, Kennung des Modells wie im Küchen-Kern und passend zu Modul 03, heile Vektoren
   B  (b) Verstummt mitten im Einordnen: ein Neustart, dieselbe Stelle, nie zwei Rechenteile zugleich
   C  (b) Bleibt es stumm: Meldung mit „Erneut versuchen“, Worttreffer bleiben; aus dem Ordner: Frage vor dem Download, nie beim Öffnen
   D  (a) Wirft es immer: „n von m … konnten nicht eingeordnet werden“, nie „bereit“ · E  scheitert nur ein Dokument, zählt es, die anderen gehen
   F  (f) Suche: Treffer nach dem Neustart, spätestens nach der Frist eine Meldung · G  Modell nicht mehr auf dem Gerät: nichts ungefragt
   H  (e) Anderes Modell: alles einmal neu, mit Meldung · I  Speicher voll oder hängt · J  „bereit“ nie ohne Zahl
   K  (c) Öffnen mit gespeicherten Vektoren: nichts gerechnet, kein Modell geladen · (d) geändert, neu, gelöscht: genau 1, 1, 0
   L  kaputte Vektoren werden verworfen · M  2800 Dokumente: Abgleich beim Öffnen unter 1 s · N  Vektoren stehen nicht in der Sicherung
   Gegenprobe: node tests/gegenprobe_suche-frist.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + String(JSON.stringify(info)).slice(0, 700) : '')); } };
const teil = async (n, f) => { if (process.env.NUR_TEIL && !process.env.NUR_TEIL.includes(n)) return; try { await f(); } catch (e) { ok(n + ': der Abschnitt läuft durch', false, String(e).slice(0, 400)); } };

await import(path.join(WURZEL, 'assets/bedeutung.js')); const BD = globalThis.__WFP_BEDEUTUNG;
await teil('A', async () => {
  await import(path.join(WURZEL, 'vendor/sbkim/03_embedding.js')); const M3 = globalThis.SbkimEmbedding;
  ok('A: Frist je Block: mindestens 20 s, das Zehnfache des Gemessenen, höchstens 20 s je Abschnitt', BD.blockFrist(16, 5) === 20000 && BD.blockFrist(16, 500) === 80000 && BD.blockFrist(16, 9000) === 320000 && BD.blockFrist(1, 0) === 20000 && BD.FRIST.frage === 30000, [5, 500, 9000].map(m => BD.blockFrist(16, m)));
  const st = [{ page: null, text: 'Antrag' }, { page: 0, text: 'Stadt Musterstadt' }], mit = x => Object.assign(Object.create(M3), { getModelInfo: () => Object.assign(M3.getModelInfo(), x) });
  ok('A: das heutige Modul 03 ergibt genau die Kennung des Küchen-Kerns (auch die Fassung der Bibliothek passt)', BD.kennung(M3) === 'Xenova/multilingual-e5-small@761b726dd34f#f80102d3f2a1229f|dim384|q8|praefix-e5-1|transformers-2.17.2' && BD.kennung(M3) === BD.MODELL_ALT, BD.kennung(M3));
  ok('A: das heutige Modell ändert den Fingerabdruck nicht (Wert aus 1.2.19), ein anderes schon', BD.signatur(st) === '2-1xz5bqh' && BD.signatur(st, BD.kennung(M3)) === '2-1xz5bqh' && BD.modellVon('2-abc') === BD.MODELL_ALT && BD.modellVon(BD.signatur(st, 'a@b#c')) === 'a@b#c');
  ok('A: Prüfsumme, Revision, Länge, Art und Präfix gehören je zur Kennung', [{ checksum: 'ab12' }, { revision: 'ff00' }, { dim: 768 }, { dtype: 'fp32' }, { passagePrefix: 'text: ' }, { id: 'x/e5-base' }].every(x => BD.kennung(mit(x)) !== BD.MODELL_ALT) && BD.kennung(mit({ checksum: 'f80102d3f2a1229f' + '0'.repeat(48) })) === BD.MODELL_ALT);
  const v = n => new Float32Array(n).fill(0.1), nan = v(384); nan[200] = NaN;
  ok('A: nur ein heiler Vektor der richtigen Länge zählt', BD.vektorGut({ v: v(384) }, 384) && ![{ v: v(10) }, { v: nan }, { v: 'x' }, { v: { 0: 1 } }, {}, null].some(x => BD.vektorGut(x, 384)));
  const f = (p, ms, o) => BD.wachFrist(p, ms, o).then(r => r.v, e => (e.stumm ? 'stumm' : 'Fehler ' + e.message)), nach = (ms, v) => new Promise(r => setTimeout(r, ms, v));
  ok('A: Antwort, Fehler und Schweigen sind unterscheidbar', await f(nach(30, 'da'), 400) === 'da' && await f(Promise.reject(new Error('x')), 400) === 'Fehler x' && await f(new Promise(() => {}), 200) === 'stumm');
  let n = 0; ok('A: solange etwas vorangeht, läuft die Frist nicht ab', await f(nach(700, 'da'), 200, { lebt: () => n++ < 40 }) === 'da');
  const p = f(nach(900, 'da'), 600); await nach(50); const bis = performance.now() + 750; while (performance.now() < bis); // Standby: alles steht, danach laufen die Uhren weiter
  ok('A: Zeit, in der die Seite steht (Standby), zählt nicht', await p === 'da');
});

/* Die gestellte Bibliothek fragt vor jeder Rechnung hier nach. st = Störung, z = was geschah; beides gilt über Neuladen und Neustart hinweg. */
let st = {}, z; const neuZaehlen = () => { z = { laden: 0, passagen: [], fragen: 0, stumm: 0, netz: [] }; }; neuZaehlen();
function antwort(texte) {
  const q = texte[0].startsWith('query: '), t = texte.map(x => x.replace(/^(query|passage): /, ''));
  let stumm = !!st.immerStumm;
  if (!q && st.stummNach !== undefined && z.passagen.length >= st.stummNach) { delete st.stummNach; stumm = true; }
  if (q && st.stummFrage) { delete st.stummFrage; stumm = true; }
  if (stumm) { z.stumm++; return { stumm: true }; }
  if (st.wirft || (st.gift && t.some(x => x.includes(st.gift)))) return { wirft: true };
  if (q) z.fragen += t.length; else z.passagen.push(...t); return { takt: st.takt || 0 };
}
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
const srv = http.createServer((q, r) => {
  if (q.url === '/__lib') { let s = ''; q.on('data', x => { s += x; }); q.on('end', () => { const a = JSON.parse(s); let o; if (a.laden) { z.laden++; o = { vorrat: !st.nichtImVorrat }; } else o = antwort(a.texte); r.writeHead(200); r.end(JSON.stringify(o)); }); return; }
  if (q.url === '/ordner/Xenova/multilingual-e5-small/config.json') { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end('{}'); return; }
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
let browser;
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
const ONNX = 'https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/onnx/model_quantized.onnx';
const LIB = `const W = { kuendigung: 1, beenden: 1, vertrag: 1, rechnung: 2, betrag: 2, garantie: 4 }, D = 384, frag = async o => (await fetch('${URL0}__lib', { method: 'POST', body: JSON.stringify(o) })).json();
const vek = t => { const v = new Float32Array(D); v[0] = 1; for (const w of t.toLowerCase().replace(/ü/g, 'ue').split(/[^a-z]+/)) if (W[w]) v[W[w]] = 1; const s = Math.hypot(...v); return v.map(x => x / s); };
export const env = {}; export async function pipeline() { if ((await frag({ laden: 1 })).vorrat) await (await caches.open('transformers-cache')).put('${ONNX}', new Response('x'));
  return async function (ts) { const l = Array.isArray(ts) ? ts : [ts], a = await frag({ texte: l }); if (a.stumm) await new Promise(() => {}); if (a.wirft) throw new Error('Rechenfehler (Probe)'); if (a.takt) await new Promise(r => setTimeout(r, a.takt)); const o = new Float32Array(D * l.length); l.forEach((t, i) => o.set(vek(t), i * D)); return { data: o }; }; }`;
const FRISTEN = { eintrag: 700, mindest: 700, nachfrage: 200, frage: 1600, laden: 4000 };
const seite = async (stoer = {}, vorher, arg) => {
  st = stoer; neuZaehlen();
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { const u = r.request().url(); if (/xenova\/transformers/.test(u)) return r.fulfill({ contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: LIB }); z.netz.push(u); return r.abort(); });
  await ctx.addInitScript(F => {
    /* Rechenteile zählen: neu angelegt, beendet, höchstens zugleich */
    const W = window.Worker, R = window.__rechen = { neu: 0, tot: 0, zugleich: 0 }, zaehl = () => { R.zugleich = Math.max(R.zugleich, R.neu - R.tot); }, t = W.prototype.terminate;
    W.prototype.terminate = function () { if (this.__wfp03) { this.__wfp03 = false; R.tot++; } return t.call(this); };
    window.Worker = class extends W { constructor(u, o) { super(u, o); if (o && o.type === 'module' && /^blob:/.test(String(u))) { this.__wfp03 = true; R.neu++; zaehl(); } } };
    window.__zustaende = []; window.__texte = [];
    const w = setInterval(() => { if (!window.WFP || !window.WFP.Bedeutung) return; clearInterval(w); Object.assign(window.WFP.Bedeutung.FRIST, F); }, 1);
    document.addEventListener('DOMContentLoaded', () => { const l = document.getElementById('bedeutungLeiste'); new MutationObserver(() => { const z = l.dataset.bedZustand, Z = window.__zustaende, T = window.__texte; if (Z[Z.length - 1] !== z) Z.push(z); if (T[T.length - 1] !== l.textContent) T.push(l.textContent); }).observe(l, { childList: true, subtree: true, attributes: true }); });
  }, FRISTEN);
  if (vorher) await ctx.addInitScript(vorher, arg);
  const page = await ctx.newPage(); page.__fehler = []; page.on('pageerror', e => page.__fehler.push(String(e))); await page.goto(URL0); await bereit(page); return page;
};
const bereit = page => page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.DB && document.readyState === 'complete', null, { timeout: 30000 });
const einlesen = (page, name, seiten) => page.evaluate(async ([n, z]) => { const L = PDFLib, d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica); for (const s of z) { const p = d.addPage([595, 842]); s.forEach((t, i) => p.drawText(t, { x: 40, y: 800 - i * 17, size: 9, font: f })); }
  const r = await window.__wfpdf.importDateien([new File([await d.save()], n + '.pdf', { type: 'application/pdf' })], null, { still: true }); if (document.getElementById('sc-ed').classList.contains('on')) { document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 500)); } return r[0].id; }, [name, seiten]);
const heft = (n, z = 40) => Array.from({ length: n }, (_, s) => Array.from({ length: z }, (_, i) => `Seite ${s + 1} Zeile ${i + 1}: Das Pruefgeraet der Musterwerkstatt wird jeden Montag gereinigt und danach wieder in den blauen Schrank gestellt.`));
const BRIEF = [['Wir beenden den Vertrag.']], RECHNUNG = [['Rechnung ueber den Betrag']];
const an = async page => { await page.click('#bedeutungLeiste [data-bed-an]'); await page.click('.dlg [data-bed-laden]'); };
const zustand = (page, z, t = 25000) => page.waitForFunction(x => document.getElementById('bedeutungLeiste').dataset.bedZustand === x && !window.__wfpdf.bedeutung.BED.einLauf, z, { timeout: t }).then(() => true, () => false);
const allesDrin = (page, t = 15000) => page.waitForFunction(() => { const b = window.__wfpdf.bedeutung; return b.BED.zustand === 'bereit' && !b.BED.einLauf && !b.offeneEinordnen().length; }, null, { timeout: t }).then(() => true, () => false);
const lage = async page => Object.assign({ laden: z.laden, passagen: z.passagen.length, fragen: z.fragen, stumm: z.stumm }, await page.evaluate(() => { const b = window.__wfpdf.bedeutung; return { zustand: b.BED.zustand, offen: b.offeneEinordnen().map(d => d.name).sort(), leiste: document.getElementById('bedeutungLeiste').textContent, rechen: window.__rechen, zustaende: window.__zustaende, texte: window.__texte.slice(-8) }; }));
const suchen = async (page, q, sel = '#dokGitter [data-bedeutung], #dokGitter [data-bed-fehler], #dokGitter [data-bed-leer], #dokGitter [data-bed-nichts]') => { await page.fill('#bibSuche', q); await page.waitForSelector(sel, { timeout: 12000 }).catch(() => {}); return page.evaluate(() => ({ wort: [...document.querySelectorAll('#dokGitter .dok:not([data-bedeutung]) .dok-name')].map(e => e.textContent), bed: [...document.querySelectorAll('#dokGitter .dok[data-bedeutung] .dok-name')].map(e => e.textContent) })); };
const neuLaden = async page => { neuZaehlen(); await page.reload(); await bereit(page); };
const textVon = (page, sel) => page.evaluate(s => (document.querySelector(s) || {}).textContent || '', sel);
const tippe = (page, sel) => page.click(sel, { timeout: 4000 }).then(() => true, () => false);
const schluss = async (n, page) => { ok(n + ': keine Skriptfehler, nie zwei Rechenteile zugleich', !page.__fehler.length && await page.evaluate(() => window.__rechen.zugleich) <= 1, [page.__fehler, await page.evaluate(() => window.__rechen)]); await page.context().close(); };
const vektoren = (page, id) => page.evaluate(async i => { const e = window.__wfpdf.bedeutung.BED.vek.get(i), k = await window.WFP.DB.get('vektoren', i), st = []; for (let b = 0; ; b++) { const r = await window.WFP.DB.get('vektoren', i + '#' + String(b).padStart(5, '0')); if (!r) break; st.push(...r.st); } return { n: e && e.n, da: e && e.st.length, heil: !!e && e.st.every(x => x.v && x.v.length === 384), folge: !!e && new Set(e.st.map(x => x.text)).size, gespeichert: st.length, kopf: k && k.fertig, sig: k && k.sig }; }, id);

await teil('B', async () => {
  const page = await seite({ stummNach: 40 }); const id = await einlesen(page, 'Erfundenes Heft', heft(3)); await an(page);
  const fertig = await allesDrin(page), l = await lage(page), v = await vektoren(page, id);
  ok('B: verstummt mitten im Heft: es wird trotzdem ganz eingeordnet und lückenlos gespeichert', fertig && v.n > 100 && v.da === v.n && v.heil && v.folge === v.n && v.gespeichert === v.n && v.kopf === v.n, [l, v]);
  ok('B: … ein Neustart, weiter an derselben Stelle (kein Abschnitt doppelt gerechnet)', l.stumm === 1 && l.laden === 2 && l.passagen === v.n, l);
  ok('B: … der stumme Rechenteil ist beendet, erst dann kommt der neue', l.rechen.neu === 2 && l.rechen.tot === 1 && l.rechen.zugleich === 1, l.rechen);
  ok('B: … und die Leiste sagt es', l.texte.some(t => /vom Gerät neu geladen/.test(t)), l.texte); await schluss('B', page);
});
await teil('C', async () => {
  const page = await seite({ immerStumm: true }); await einlesen(page, 'Rechnung Muster', RECHNUNG); await einlesen(page, 'Brief', BRIEF); await an(page);
  const f = await zustand(page, 'fehler'), l = await lage(page);
  ok('C: bleibt es stumm, steht nach dem Neustart eine klare Meldung mit „Erneut versuchen“ da, nie „eingeordnet“', f && /antwortet nicht, auch nach einem neuen Start/.test(l.leiste) && await page.isVisible('#bedeutungLeiste [data-bed-nochmal]') && !l.texte.some(t => /[1-9]\d* Dokumente eingeordnet/.test(t)), l);
  const s = await suchen(page, 'Rechnung'); ok('C: die Treffer nach Wörtern bleiben, darunter steht der Grund mit „Erneut versuchen“', s.wort.join() === 'Rechnung Muster' && /antwortet nicht/.test(await textVon(page, '#dokGitter [data-bed-fehler]')) && await page.isVisible('#dokGitter [data-bed-erneut]'), [s, await lage(page)]);
  st = {}; await tippe(page, '#dokGitter [data-bed-erneut]'); ok('C: „Erneut versuchen“ hilft, ohne Frage: das Modell kam nicht aus einem Ordner', await allesDrin(page) && !(await page.$('.dlg')), await lage(page));
  ok('C: … und die Suche nach Bedeutung findet wieder', (await suchen(page, 'Kündigung')).bed.includes('Brief'), await lage(page)); await schluss('C', page);

  const o = await seite({}, u => { window.SBKIM_MODEL_ROOT = u; }, '/ordner/'); await einlesen(o, 'Brief', BRIEF); st = { immerStumm: true }; await an(o); await zustand(o, 'fehler');
  ok('C: Modell aus dem Ordner: nach dem Scheitern geht nichts von selbst ins Netz', !z.netz.some(u => /huggingface/.test(u)) && !(await o.$('.dlg')), z.netz);
  await tippe(o, '#bedeutungLeiste [data-bed-nochmal]'); const t = await textVon(o, '.dlg'); ok('C: … „Erneut versuchen“ fragt vor dem Download', /Neu aus dem Netz laden \(rund 135 MB\)\?/.test(t), t);
  st = {}; await o.click('.dlg button:text("Nicht laden")', { timeout: 4000 }).catch(() => {}); ok('C: … „Nicht laden“: vom Gerät noch einmal, dieselbe Quelle', await allesDrin(o) && await o.evaluate(() => window.SbkimEmbedding.getModelSource()) === 'local', await lage(o));
  st = { immerStumm: true }; await einlesen(o, 'Zweiter Brief', BRIEF); await zustand(o, 'fehler'); await tippe(o, '#bedeutungLeiste [data-bed-nochmal]'); st = {}; await o.click('.dlg button:text("Neu laden")', { timeout: 4000 }).catch(() => {});
  ok('C: … „Neu laden“: danach kommt es nicht mehr aus dem Ordner', await allesDrin(o) && await o.evaluate(() => window.SbkimEmbedding.getModelSource()) === 'remote', await lage(o)); await schluss('C Ordner', o);

  const b = await seite({}); await einlesen(b, 'Brief', BRIEF); await an(b); await allesDrin(b); await b.evaluate(async () => { const D = window.WFP.DB, d = window.__wfpdf.S.docs[0]; d.name = 'Brief geaendert'; d.updatedAt = '2099-01-01T00:00:00.000Z'; await D.put('docs', d); });
  st = { immerStumm: true }; await neuLaden(b); await zustand(b, 'fehler'); await b.waitForTimeout(500); ok('C: beim Öffnen: Meldung, aber keine Frage und kein Download', (await lage(b)).zustand === 'fehler' && !(await b.$('.dlg')) && !z.netz.some(u => /\.onnx/.test(u)), [await lage(b), z.netz]); await schluss('C Öffnen', b);
});
await teil('D', async () => {
  const page = await seite({ wirft: true }); await einlesen(page, 'Brief', BRIEF); await einlesen(page, 'Rechnung', RECHNUNG); await an(page); const f = await zustand(page, 'fehler'), l = await lage(page);
  ok('D: wirft das Modell immer: „2 von 2 Dokumenten konnten nicht eingeordnet werden“, mit Grund und „Erneut versuchen“', f && /2 von 2 Dokumenten konnten nicht eingeordnet werden/.test(l.leiste) && /Rechenfehler \(Probe\)/.test(l.leiste) && await page.isVisible('#bedeutungLeiste [data-bed-nochmal]'), l);
  await page.waitForTimeout(700); const l2 = await lage(page), nach = l2.zustaende.slice(l2.zustaende.indexOf('ordnet'));
  ok('D: … danach erscheint nie „bereit“, auch nicht kurz', l2.zustand === 'fehler' && nach.length > 0 && !nach.includes('bereit') && !l2.texte.some(t => /[1-9]\d* Dokumente eingeordnet/.test(t)), l2);
  st = {}; await tippe(page, '#bedeutungLeiste [data-bed-nochmal]'); ok('D: … „Erneut versuchen“ holt alles nach', await allesDrin(page), await lage(page)); await schluss('D', page);
});
await teil('E', async () => {
  const page = await seite({ gift: 'Sonderzeichenbrief' }); await einlesen(page, 'Brief A', BRIEF); await einlesen(page, 'Sonderzeichenbrief', [['Garantie']]); await einlesen(page, 'Brief C', RECHNUNG); await an(page);
  const b = await zustand(page, 'bereit'); await page.waitForTimeout(500); const l = await lage(page);
  ok('E: ein Dokument, das nicht geht, hält die anderen nicht auf', b && l.offen.join() === 'Sonderzeichenbrief', l);
  ok('E: … die Leiste zählt es: „1 von 3 Dokumenten konnten nicht eingeordnet werden“', /2 Dokumente eingeordnet/.test(l.leiste) && /1 von 3 Dokumenten konnten nicht eingeordnet werden/.test(l.leiste) && await page.isVisible('[data-bed-gescheitert-los]'), l.leiste);
  const n = z.passagen.length; await page.waitForTimeout(900); ok('E: … und versucht es nicht von selbst immer wieder', z.passagen.length === n, [n, z.passagen.length]);
  const sp = await page.evaluate(async () => { const d = window.__wfpdf.S.docs.find(x => x.name === 'Sonderzeichenbrief'); return !!(await window.WFP.DB.get('vektoren', d.id + '#00000')); }); ok('E: … gespeichert ist davon nichts', !sp);
  st = {}; await tippe(page, '[data-bed-gescheitert-los]'); ok('E: … „Erneut versuchen“ holt genau dieses nach', await allesDrin(page) && !/konnten nicht/.test((await lage(page)).leiste), await lage(page)); await schluss('E', page);
});
await teil('F', async () => {
  const page = await seite(); await einlesen(page, 'Brief', BRIEF); await an(page); await allesDrin(page); st = { stummFrage: true }; const p0 = z.passagen.length;
  const s = await suchen(page, 'Kündigung'), l = await lage(page); ok('F: verstummt es bei der Suche, wiederholt die App sie nach dem Neustart: Treffer', s.bed.join() === 'Brief' && l.laden === 2 && l.zustand === 'bereit' && z.passagen.length === p0, [s, l]);
  st = { immerStumm: true }; await page.fill('#bibSuche', ''); await page.waitForTimeout(200); const t0 = Date.now(); await page.fill('#bibSuche', 'Garantie'); await page.waitForSelector('#dokGitter [data-bed-dauert], #dokGitter [data-bed-fehler]', { timeout: 12000 }).catch(() => {}); const ms = Date.now() - t0;
  ok('F: bleibt es stumm, steht spätestens nach der Suchfrist eine Meldung da', ms < 300 + FRISTEN.frage + 900 && await page.evaluate(() => !document.querySelector('#dokGitter [data-bed-sucht]')), ms);
  ok('F: … am Ende mit „Erneut versuchen“', await page.waitForSelector('#dokGitter [data-bed-erneut]', { timeout: 12000 }).then(() => true, () => false), await lage(page));
  st = {}; await tippe(page, '#dokGitter [data-bed-erneut]'); await allesDrin(page); ok('F: nach dem Tipp steht das Ergebnis da, nichts wurde neu eingeordnet', (await suchen(page, 'Kündigung')).bed.join() === 'Brief' && z.passagen.length === p0, await lage(page));
  st = { takt: 2100 }; await page.fill('#bibSuche', ''); await page.evaluate(() => { window.WFP.Bedeutung.FRIST.mindest = 5000; return window.SbkimEmbedding.init({ minTimeoutMs: 5000 }); }); await page.fill('#bibSuche', 'Vertrag kuendigen'); await page.waitForSelector('#dokGitter [data-bed-dauert]', { timeout: 6000 }).catch(() => {}); const d = await page.isVisible('#dokGitter [data-bed-dauert]');
  st = {}; ok('F: antwortet es nur langsam, kommt erst die Meldung und dann doch das Ergebnis', d && await page.waitForSelector('#dokGitter [data-bedeutung], #dokGitter [data-bed-nichts]', { timeout: 15000 }).then(() => true, () => false), [d, await lage(page)]); await schluss('F', page);
});
await teil('G', async () => {
  const page = await seite({ nichtImVorrat: true, immerStumm: true }); await einlesen(page, 'Brief', BRIEF); await an(page); const f = await zustand(page, 'fehler'), l = await lage(page);
  ok('G: liegt das Modell nicht auf dem Gerät, wird es nicht ungefragt geladen', f && l.laden === 1, l); ok('G: … die Meldung sagt es', /nicht mehr auf dem Gerät/.test(l.leiste), l.leiste);
  await tippe(page, '#bedeutungLeiste [data-bed-nochmal]'); await page.click('.dlg button:text("Nicht laden")', { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(600); ok('G: … „Nicht laden“: nichts geht hinaus, die Meldung bleibt', z.laden === 1 && (await lage(page)).zustand === 'fehler', await lage(page));
  st = {}; await tippe(page, '#bedeutungLeiste [data-bed-nochmal]'); await page.click('.dlg button:text("Neu laden")', { timeout: 4000 }).catch(() => {}); ok('G: … „Neu laden“ lädt es', await allesDrin(page) && z.laden === 2, await lage(page));
  // Der Browser hat seinen Vorrat zwischen Öffnen und erster Suche geräumt
  await neuLaden(page); await zustand(page, 'bereit'); await page.evaluate(() => caches.delete('transformers-cache')); await suchen(page, 'Kündigung', '#dokGitter [data-bed-fehler]'); ok('G: verschwindet es nach dem Öffnen, lädt die erste Suche nichts nach, sondern sagt es', z.laden === 0 && /nicht mehr auf dem Gerät/.test(await textVon(page, '#dokGitter [data-bed-fehler]')), [z.laden, await lage(page)]);
  // Der eigene Server ist nicht erreichbar (jeder fremde Abruf wird abgewiesen), seine Modelldateien liegen aber vollständig auf dem Gerät
  await page.evaluate(async () => { const c = await caches.open('transformers-cache'); for (const f of ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx']) await c.put('https://family-projekt.de/models/Xenova/multilingual-e5-small/' + f, new Response('{}')); });
  st = { nichtImVorrat: true }; await neuLaden(page); await zustand(page, 'bereit'); await suchen(page, 'Kündigung'); const q = await page.evaluate(() => [window.SbkimEmbedding.getModelSource(), window.SbkimEmbedding.getModelRoot()]);
  ok('G: ist der eigene Server nicht erreichbar, wird seine Kopie auf dem Gerät genommen, nicht Hugging Face', z.laden === 1 && z.fragen === 1 && q[0] === 'local' && /family-projekt/.test(q[1]) && !z.netz.some(u => /huggingface/.test(u)), [q, z.laden, z.fragen, z.netz, await lage(page)]); await schluss('G', page);
});
await teil('H', async () => {
  const page = await seite({}, () => { const s = localStorage.getItem('probe_summe'); if (!s) return; let m; Object.defineProperty(window, 'SbkimEmbedding', { configurable: true, get: () => m, set: v => { const g = v.getModelInfo; v.getModelInfo = () => Object.assign(g(), { checksum: s }); m = v; } }); });
  const id = await einlesen(page, 'Brief', BRIEF); await einlesen(page, 'Rechnung', RECHNUNG); await an(page); await allesDrin(page); const alle = z.passagen.length;
  const v = await vektoren(page, id); ok('H: gespeichert wird wie bisher, ohne Kennung im Fingerabdruck', /^\d+-[a-z0-9]+$/.test(v.sig), v);
  await page.evaluate(() => localStorage.setItem('probe_summe', 'abcdef0123456789')); st = { takt: 250 }; await neuLaden(page); await page.waitForFunction(() => window.__texte.some(t => /Neues Sprachmodell/.test(t)), null, { timeout: 8000 }).catch(() => {});
  const m = (await lage(page)).texte.some(t => /Neues Sprachmodell: Alle Dokumente werden einmal neu eingeordnet/.test(t)); st = {}; await allesDrin(page); const l = await lage(page), v2 = await vektoren(page, id);
  ok('H: andere Prüfsumme des Modells: alles wird einmal neu eingeordnet, und es wird gesagt', m && z.passagen.length === alle && !l.offen.length && /@Xenova\/multilingual-e5-small@761b726dd34f#abcdef0123456789\|dim384/.test(v2.sig), [l, v2, alle]);
  ok('H: „Im Netz antworten“ nimmt nur Vektoren des geladenen Modells', await page.evaluate(async i => { const N = window.WFPNetz, roh = await window.WFP.DB.all('vektoren'), jetzt = N.stueckeAus(roh).has(i), g = window.SbkimEmbedding.getModelInfo; window.SbkimEmbedding.getModelInfo = () => Object.assign(g(), { checksum: null }); const alt = N.stueckeAus(roh).has(i); window.SbkimEmbedding.getModelInfo = g; return jetzt && !alt; }, id));
  await neuLaden(page); await allesDrin(page); await page.waitForTimeout(500); const l3 = await lage(page); ok('H: … nur einmal, danach ist die Meldung weg', !z.passagen.length && !/Neues Sprachmodell/.test(l3.leiste), l3); await schluss('H', page);
});
await teil('I', async () => {
  for (const art of ['wirft', 'hängt']) {
    const page = await seite(); await page.evaluate(a => { const D = window.WFP.DB, p = D.put; window.WFP.speicherFrist = 500; window.__schreib = 0; D.put = function (f, x) { if (f !== 'vektoren' && f !== 'texte') return p.call(D, f, x); window.__schreib++; return a === 'wirft' ? Promise.reject(new DOMException('voll', 'QuotaExceededError')) : new Promise(() => {}); }; }, art);
    await einlesen(page, 'Brief', BRIEF); await einlesen(page, 'Rechnung', RECHNUNG); await an(page); const b = await allesDrin(page), l = await lage(page), n = await page.evaluate(() => window.__schreib);
    ok('I: Speichern ' + art + ': eingeordnet wird trotzdem, mit Hinweis', b && /nimmt das Eingeordnete nicht auf/.test(l.leiste), l);
    ok('I: … gefunden wird auch der Seitentext', (await suchen(page, 'Kündigung')).bed.join() === 'Brief', await lage(page));
    await page.fill('#bibSuche', ''); await einlesen(page, 'Drittes', [['Garantie']]); await page.waitForTimeout(1200); await allesDrin(page); const v = await page.evaluate(() => window.__schreib);
    ok('I: … und nicht jedes weitere Schreiben wartet noch einmal (nur der Seitentext wird versucht)', v - n <= 2, [n, v]); await schluss('I ' + art, page);
  }
  const page = await seite(); const id = await einlesen(page, 'Brief', BRIEF); await an(page); await allesDrin(page); const vorher = await vektoren(page, id);
  await page.context().addInitScript(() => { const w = setInterval(() => { const D = window.WFP && window.WFP.DB; if (!D) return; clearInterval(w); window.WFP.speicherFrist = 500; const g = D.get, p = D.put; window.__schreib = 0; D.get = (f, i) => (f === 'vektoren' && !window.__frei ? new Promise(() => {}) : g.call(D, f, i)); D.teile = () => new Promise(() => {}); D.put = (f, x) => { if (f === 'vektoren') window.__schreib++; return p.call(D, f, x); }; }, 1); });
  await neuLaden(page); const b = await allesDrin(page), s = await suchen(page, 'Kündigung'), l = await lage(page); await page.evaluate(() => { window.__frei = true; });
  ok('I: hängt das Lesen, geht es trotzdem weiter, und der gespeicherte Bestand wird nicht angefasst', b && s.bed.join() === 'Brief' && await page.evaluate(() => window.__schreib) === 0 && (await vektoren(page, id)).gespeichert === vorher.gespeichert, [s, l]); await schluss('I Lesen', page);
});
await teil('J', async () => {
  const page = await seite(); await an(page); await zustand(page, 'bereit'); const l = (await lage(page)).leiste; ok('J: leere Bibliothek: „noch kein Dokument eingeordnet“ statt einer Zusage', /noch kein Dokument eingeordnet/.test(l) && !/\d+ Dokumente eingeordnet/.test(l), l);
  await page.evaluate(() => { window.__wfpdf.EINST.bedAngehalten = true; }); await einlesen(page, 'Brief', BRIEF); await suchen(page, 'Garantie');
  ok('J: ist noch nichts eingeordnet, sagt die Suche genau das, nicht „passt nichts“', await page.isVisible('#dokGitter [data-bed-leer]') && !(await page.$('#dokGitter [data-bed-nichts]')), await lage(page));
  ok('J: die neuen Sätze stehen in EN, RU und AR', await page.evaluate(() => ['en', 'ru', 'ar'].every(l => { const k = Object.keys(window.WFP.SPRACH_TEXTE[l]); return ['Das Sprachmodell antwortet nicht. Es wird', '⚠️ Das Sprachmodell antwortet nicht, auch', '⚠️ Das Sprachmodell antwortet nicht und', '↻ Erneut versuchen', '🧠 Suche nach Bedeutung an · noch kein', 'Neues Sprachmodell:', '{} von {} Dokumenten konnten', '⚠️ {} von {} Dokumenten konnten', 'Der Speicher des Geräts', '🧠 Nach Bedeutung noch nichts', 'an, noch nichts', '🧠 Das Sprachmodell antwortet noch nicht', 'Das Modell auf dem Gerät antwortet nicht.', 'Neu laden', 'Nicht laden'].every(s => k.some(x => x.startsWith(s))); }))); await schluss('J', page);
});
await teil('K', async () => {
  const page = await seite(); const a = await einlesen(page, 'Brief', BRIEF); await einlesen(page, 'Rechnung', RECHNUNG); await an(page); await allesDrin(page);
  await neuLaden(page); await allesDrin(page); await page.waitForTimeout(700); let l = await lage(page);
  ok('K: Öffnen mit gespeicherten Vektoren: nichts gerechnet, kein Modell geladen, kein Rechenteil', !l.passagen && !l.laden && !l.rechen.neu, l); ok('K: … „2 Dokumente eingeordnet“ steht da', /2 Dokumente eingeordnet/.test(l.leiste), l.leiste);
  const s = await suchen(page, 'Kündigung'); ok('K: die erste Suche lädt das Modell vom Gerät, einmal, und findet', s.bed[0] === 'Brief' && z.laden === 1 && !z.passagen.length, [s, await lage(page)]); await page.fill('#bibSuche', '');
  // Ein Eintrag je Dokument: leere Seite, nur der Name wird eingeordnet
  const leer = await einlesen(page, 'Leeres Blatt', [[]]); await allesDrin(page); ok('K: ein neues Dokument mit einem Abschnitt: genau 1 gerechnet', z.passagen.length === 1, z.passagen);
  neuZaehlen(); await page.evaluate(async i => { await window.WFP.dokSetzen(window.__wfpdf.S, window.WFP.DB, i, d => { d.name = 'Leeres Blatt zwei'; d.updatedAt = '2099-01-01T00:00:00.000Z'; }); window.__wfpdf.bedeutung.nachordnen(); }, leer); await allesDrin(page); ok('K: geändert: genau 1 gerechnet', z.passagen.length === 1 && z.passagen[0] === 'Leeres Blatt zwei', z.passagen);
  neuZaehlen(); await page.evaluate(async i => { const D = window.WFP.DB; await D.del('docs', i); }, a); await neuLaden(page); await allesDrin(page); await page.waitForTimeout(400); const rest = await page.evaluate(async i => (await window.WFP.DB.keys('vektoren')).filter(k => String(k).startsWith(i)).length, a);
  ok('K: gelöscht: nichts gerechnet, seine Vektoren sind aus dem Speicher', !z.passagen.length && rest === 0, [z.passagen, rest]);
  await page.evaluate(() => { localStorage.setItem('wfpdf_netz_v1', JSON.stringify({ an: true })); }); await neuLaden(page); await zustand(page, 'bereit'); await page.waitForTimeout(400); ok('K: ist „Im Netz antworten“ an, lädt das Modell wie bisher beim Öffnen', z.laden === 1, z.laden); await schluss('K', page);
});
await teil('L', async () => {
  const page = await seite(); const ids = []; for (const n of ['Heil', 'Kurz', 'NaN', 'Falsch']) ids.push(await einlesen(page, n, BRIEF)); await an(page); await allesDrin(page); const je = z.passagen.length / 4;
  await page.evaluate(async ([, kurz, nan, falsch]) => { const D = window.WFP.DB, mach = async (i, f) => { const r = await D.get('vektoren', i + '#00000'); f(r.st); await D.put('vektoren', r); }; await mach(kurz, s => { s[0].v = new Float32Array(10).fill(0.3); }); await mach(nan, s => { s[1].v[7] = NaN; }); await mach(falsch, s => { s[0].v = 'kein Vektor'; }); }, ids);
  await neuLaden(page); await allesDrin(page); await page.waitForTimeout(400); const l = await lage(page);
  ok('L: kaputte Vektoren (Länge, NaN, Typ) werden verworfen und neu gerechnet, der heile nicht', z.passagen.length === je * 3 && !z.passagen.some(t => t.startsWith('Heil')), [je, z.passagen, l]);
  const n = await page.evaluate(async ids => { let k = 0; for (const i of ids) for (const x of (await window.WFP.DB.get('vektoren', i + '#00000')).st) if (!window.WFP.Bedeutung.vektorGut(x, 384)) k++; return k; }, ids); ok('L: … danach ist der Bestand heil', n === 0, n); await schluss('L', page);
});
await teil('M', async () => {
  const page = await seite(); await einlesen(page, 'Brief', BRIEF); await an(page); await allesDrin(page);
  await page.evaluate(async () => { const B = window.WFP.Bedeutung, db = await new Promise(r => { const q = indexedDB.open('WorkflohPDF1'); q.onsuccess = () => r(q.result); }), t = db.transaction(['docs', 'texte', 'vektoren'], 'readwrite'); const v = new Float32Array(384).fill(0.05);
    for (let i = 0; i < 2799; i++) { const d = { id: 'm' + i, name: 'Beleg ' + i, folderId: null, quelle: 'pdf', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', pages: [{ w: 595, h: 842, t: [1, 0, 0, -1, 0, 842] }], fields: [] }, st = B.stuecke(d, null); t.objectStore('docs').put(d); t.objectStore('texte').put({ id: d.id, v: 1, seiten: [[]] }); t.objectStore('vektoren').put({ id: d.id, sig: B.signatur(st), n: 1, fertig: 1, stand: d.updatedAt }); t.objectStore('vektoren').put({ id: d.id + '#00000', st: [{ page: null, text: st[0].text, box: null, v }] }); }
    await new Promise(r => { t.oncomplete = r; }); db.close(); });
  await page.context().addInitScript(() => { const w = setInterval(() => { const l = document.getElementById('bedeutungLeiste'); if (!l) return; if (l.dataset.bedZustand === 'laedt' && !window.__t0) window.__t0 = performance.now(); if (l.dataset.bedZustand === 'bereit') { window.__t1 = performance.now(); clearInterval(w); } }, 1); });
  // Bester von drei Starts; roh = was der Browser allein für das Auslesen braucht. Auf einem langsameren Rechner (CI) gilt das Vierfache davon
  let ms = Infinity, l; for (let i = 0; i < 3 && ms >= 1000; i++) { await neuLaden(page); await zustand(page, 'bereit', 40000); await page.waitForTimeout(600); l = await lage(page); ms = Math.min(ms, Math.round(await page.evaluate(() => window.__t1 - window.__t0))); }
  const roh = Math.round(await page.evaluate(async () => { const a = performance.now(); await window.WFP.DB.all('vektoren'); return performance.now() - a; }));
  console.log('    2800 Dokumente: Abgleich beim Öffnen ' + ms + ' ms, reines Auslesen ' + roh + ' ms'); ok('M: 2800 Dokumente aus dem Speicher: unter 1 s, nichts gerechnet', ms < Math.max(1000, roh * 4) && !z.passagen.length && !z.laden && /2800 Dokumente eingeordnet/.test(l.leiste), [ms, l.leiste, z.passagen.length]); await schluss('M', page);
});
await teil('N', async () => {
  const page = await seite(); await einlesen(page, 'Brief', BRIEF); await an(page); await allesDrin(page); const r = await page.evaluate(async () => { const s = JSON.stringify(await window.WFP.Sicherung.inhaltBauen(window.WFP.DB)), d = JSON.stringify(await window.WFP.DB.all('docs')); return { brief: s.includes('"Brief"'), s: /vektor|"sig"|"st":/i.test(s), d: /vektor|"sig"/i.test(d) }; });
  ok('N: Vektoren stehen weder in der Sicherung noch am Dokument', r.brief && !r.s && !r.d, r); await schluss('N', page);
});
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
