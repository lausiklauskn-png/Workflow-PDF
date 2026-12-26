/* Suche nach Bedeutung wartet nie endlos (1.2.20) — alle Dokumente, Namen und Sätze erfunden; Sprachmodell und Störungen sind gestellt, die Fristen verkürzt.
   Anlass: Der Rechenteil des Modells kann verstummen (Vermutung: nach dem Standby), Modul 03 meldet dann weiter „bereit“ und antwortet nie.
   A  Rechnung (assets/bedeutung.js): Fristen je Block, Wachzeit statt Uhrzeit, Kennung des Modells im Fingerabdruck
   B  Verstummt mitten im Einordnen: einmal frisch geladen, an derselben Stelle weiter, der alte Rechenteil ist beendet
   C  Bleibt es stumm: klare Meldung mit „Erneut versuchen“, die Worttreffer bleiben; der Tipp hilft
   D  Wirft das Modell immer: nie „bereit“ · E  Scheitert nur ein Dokument, werden die anderen eingeordnet
   F  Verstummt es bei der Suche: Neustart, dann kommt das Ergebnis · G  Liegt das Modell nicht mehr auf dem Gerät, lädt nichts ungefragt
   H  Anderes Modell: alles einmal neu, mit Meldung; heutiger Bestand bleibt · I  Speicher voll oder hängt: Hinweis, gefunden wird trotzdem
   J  „Bereit“ nie ohne Zahl · K  fehlende Felder oder Seiten sind kein Schaden, Unpassendes wird aufgehoben und gemeldet
   L  Das echte Modul 03 mit seinem Rechenteil (Worker); gestellt ist nur die Bibliothek dahinter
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

await import(path.join(WURZEL, 'assets/bedeutung.js')); await import(path.join(WURZEL, 'assets/stand.js'));
const BD = globalThis.__WFP_BEDEUTUNG, ST = globalThis.WFP.Stand;
await teil('A', async () => {
  ok('A: Frist je Block: nie unter der Mindestzeit, das Zehnfache des Gemessenen, höchstens 20 s je Abschnitt', BD.blockFrist(16, 5) === 40000 && BD.blockFrist(16, 500) === 80000 && BD.blockFrist(16, 9000) === 320000 && BD.blockFrist(1, 0) === 40000, [5, 500, 9000].map(m => BD.blockFrist(16, m)));
  const st = [{ page: null, text: 'Antrag' }, { page: 0, text: 'Stadt Musterstadt' }];
  ok('A: das heutige Modell ändert den Fingerabdruck nicht (Wert aus 1.2.19), ein anderes schon', BD.signatur(st) === '2-1xz5bqh' && BD.signatur(st, BD.kennung({ _meta: { model: 'Xenova/multilingual-e5-small', dim: 384 } })) === '2-1xz5bqh' && BD.modellVon(BD.signatur(st, 'anders@768')) === 'anders@768' && BD.modellVon('2-abc') === BD.MODELL_ALT, [BD.signatur(st), BD.signatur(st, 'anders@768')]);
  const f = (p, ms, o) => BD.wachFrist(p, ms, o).then(r => r.v, e => (e.stumm ? 'stumm' : 'Fehler ' + e.message)), nach = (ms, v) => new Promise(r => setTimeout(r, ms, v));
  ok('A: Antwort, Fehler und Schweigen sind unterscheidbar', await f(nach(30, 'da'), 400) === 'da' && await f(Promise.reject(new Error('x')), 400) === 'Fehler x' && await f(new Promise(() => {}), 200) === 'stumm');
  let n = 0; ok('A: solange etwas vorangeht, läuft die Frist nicht ab', await f(nach(700, 'da'), 200, { lebt: () => n++ < 40 }) === 'da');
  const p = f(nach(900, 'da'), 600); await nach(50); const bis = performance.now() + 750; while (performance.now() < bis); // Standby: alles steht, danach laufen die Uhren weiter
  ok('A: Zeit, in der die Seite steht (Standby), zählt nicht', await p === 'da');
});

const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
let stummMal = 0;   // so oft antwortet die gestellte Bibliothek (L) auf den Abschnitt „Zeile 20“ nicht
const srv = http.createServer((q, r) => {
  if (q.url === '/__stumm') { r.writeHead(200); r.end(stummMal-- > 0 ? 'ja' : 'nein'); return; }
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
let browser;
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
/* Das gestellte Modul: jede Ausführung der Datei ist ein neues Modell (__m.laeufe). Störungen stehen in window.__stoer und gelten über einen Neustart hinweg nur, wo es dasteht. */
const STUB = `(function(){
  var W = { kuendigung:1, beenden:1, vertrag:1, rechnung:2, betrag:2, garantie:4 }, D = 384, nr = ++window.__m.laeufe, tot = false, p = null, S = window.__stoer;
  function vek(t){ var v = new Float32Array(D); v[0] = 1; String(t).toLowerCase().replace(/ü/g,'ue').split(/[^a-z]+/).forEach(function(w){ if (W[w]) v[W[w]] = 1; }); var s = Math.sqrt(v.reduce(function(a,x){ return a + x*x; }, 0)); return v.map(function(x){ return x / s; }); }
  function rechne(ts, art){ if (S.stummNach !== undefined && art === 'p' && window.__m.passagen >= S.stummNach) { delete S.stummNach; tot = true; } if (S.stummFrage && art === 'q') { delete S.stummFrage; tot = true; }
    if (tot || S.immerStumm) return new Promise(function(){}); if (S.wirft) return Promise.reject(new Error('Rechenfehler (Probe)')); if (S.gift && ts.some(function(t){ return t.indexOf(S.gift) >= 0; })) return Promise.reject(new Error('Gift (Probe)'));
    window.__m[art === 'p' ? 'passagen' : 'fragen'] += ts.length; return new Promise(function(r){ setTimeout(function(){ r(ts.map(vek)); }, S.takt || 5); }); }
  window.SbkimEmbedding = { _meta: S.modell ? { model: S.modell, dim: D } : { model: 'Xenova/multilingual-e5-small', dim: D },
    init: function(){ if (!p) { window.__m.init++; new Worker(URL.createObjectURL(new Blob([''])), { type: 'module' }).__nr = nr; if (!S.nichtImVorrat) caches.open('transformers-cache').then(function(c){ return c.put('https://family-projekt.de/models/Xenova/multilingual-e5-small/onnx/model_quantized.onnx', new Response('x')); }); p = new Promise(function(r){ setTimeout(r, 60); }); } return p; },
    isReady: function(){ return !!p; }, embedQuery: function(t){ return rechne([t], 'q').then(function(v){ return v[0]; }); }, embedPassage: function(t){ return rechne([t], 'p').then(function(v){ return v[0]; }); }, embedPassageBatch: function(ts){ return rechne(ts, 'p'); }, embedQueryBatch: function(ts){ return rechne(ts, 'q'); } };
})();`;
const FRISTEN = { eintrag: 700, mindest: 700, frage: 700, laden: 3000, neustart: 3000 };
const seite = async (stoer = {}, vorher) => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await ctx.route(/\/vendor\/sbkim\/03_embedding\.js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await ctx.addInitScript(([s, F]) => {
    window.__stoer = JSON.parse(sessionStorage.getItem('stoer') || 'null') || s; window.__m = { laeufe: 0, init: 0, passagen: 0, fragen: 0, beendet: [], zustaende: [], texte: [] };
    const t = Worker.prototype.terminate; Worker.prototype.terminate = function () { if (this.__nr) window.__m.beendet.push(this.__nr); return t.call(this); };
    const w = setInterval(() => { if (!window.WFP || !window.WFP.Bedeutung) return; clearInterval(w); Object.assign(window.WFP.Bedeutung.FRIST, F); }, 1);
    document.addEventListener('DOMContentLoaded', () => { const l = document.getElementById('bedeutungLeiste'); new MutationObserver(() => { const z = l.dataset.bedZustand, M = window.__m; if (M.zustaende[M.zustaende.length - 1] !== z) M.zustaende.push(z); if (M.texte[M.texte.length - 1] !== l.textContent) M.texte.push(l.textContent); }).observe(l, { childList: true, subtree: true, attributes: true }); });
  }, [stoer, FRISTEN]);
  if (vorher) await ctx.addInitScript(vorher);
  const page = await ctx.newPage(); page.__fehler = []; page.on('pageerror', e => page.__fehler.push(String(e))); await page.goto(URL0); await bereit(page); return page;
};
const bereit = page => page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.DB && document.readyState === 'complete', null, { timeout: 30000 });
const einlesen = (page, name, seiten) => page.evaluate(async ([n, z]) => { const L = PDFLib, d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica); for (const s of z) { const p = d.addPage([595, 842]); s.forEach((t, i) => p.drawText(t, { x: 40, y: 800 - i * 17, size: 9, font: f })); }
  const r = await window.__wfpdf.importDateien([new File([await d.save()], n + '.pdf', { type: 'application/pdf' })], null, { still: true }); if (document.getElementById('sc-ed').classList.contains('on')) { document.getElementById('edZurueck').click(); await new Promise(r => setTimeout(r, 500)); } return r[0].id; }, [name, seiten]);
// lang: ein erfundenes Heft, je Zeile ein Abschnitt
const heft = (n, z = 40) => Array.from({ length: n }, (_, s) => Array.from({ length: z }, (_, i) => `Seite ${s + 1} Zeile ${i + 1}: Das Pruefgeraet der Musterwerkstatt wird jeden Montag gereinigt und danach wieder in den blauen Schrank gestellt.`));
const an = async page => { await page.click('#bedeutungLeiste [data-bed-an]'); await page.click('.dlg [data-bed-laden]'); };
const zustand = (page, z, t = 25000) => page.waitForFunction(x => document.getElementById('bedeutungLeiste').dataset.bedZustand === x && !window.__wfpdf.bedeutung.BED.einLauf, z, { timeout: t }).then(() => true, () => false);
const lage = page => page.evaluate(() => { const B = window.__wfpdf.bedeutung.BED; return Object.assign({ zustand: B.zustand, offen: window.__wfpdf.bedeutung.offeneEinordnen().map(d => d.name).sort(), leiste: document.getElementById('bedeutungLeiste').textContent, gitter: document.getElementById('dokGitter').textContent.slice(0, 400) }, JSON.parse(JSON.stringify(window.__m))); });
const suchen = async (page, q, sel = '#dokGitter [data-bedeutung], #dokGitter [data-bed-fehler], #dokGitter [data-bed-leer], #dokGitter [data-bed-nichts]') => { await page.fill('#bibSuche', q); await page.waitForSelector(sel, { timeout: 12000 }).catch(() => {}); return page.evaluate(() => ({ wort: [...document.querySelectorAll('#dokGitter .dok:not([data-bedeutung]) .dok-name')].map(e => e.textContent), bed: [...document.querySelectorAll('#dokGitter .dok[data-bedeutung] .dok-name')].map(e => e.textContent) })); };
const stoere = (page, s) => page.evaluate(x => { for (const k of Object.keys(window.__stoer)) delete window.__stoer[k]; Object.assign(window.__stoer, x); }, s);
const neuLaden = async (page, s = {}) => { await page.evaluate(x => sessionStorage.setItem('stoer', JSON.stringify(x)), s); await page.reload(); await bereit(page); };
const schluss = async (n, page) => { ok(n + ': keine Skriptfehler', !page.__fehler.length, page.__fehler); await page.context().close(); };
const vektoren = (page, id) => page.evaluate(async i => { const e = window.__wfpdf.bedeutung.BED.vek.get(i), k = await window.WFP.DB.get('vektoren', i), st = []; for (let b = 0; ; b++) { const r = await window.WFP.DB.get('vektoren', i + '#' + String(b).padStart(5, '0')); if (!r) break; st.push(...r.st); } return { n: e && e.n, da: e && e.st.length, alleMitVektor: !!e && e.st.every(x => x.v && x.v.length === 384), texteFolge: !!e && new Set(e.st.map(x => x.text)).size, gespeichert: st.length, kopf: k && k.fertig, sig: k && k.sig }; }, id);

await teil('B', async () => {
  const page = await seite({ stummNach: 40, takt: 20 }); const id = await einlesen(page, 'Erfundenes Heft', heft(3)); await an(page);
  const fertig = await zustand(page, 'bereit'), l = await lage(page), v = await vektoren(page, id);
  ok('B: verstummt mitten im Heft: es wird trotzdem ganz eingeordnet', fertig && !l.offen.length && v.n > 100 && v.da === v.n && v.alleMitVektor && v.texteFolge === v.n, [l, v]);
  ok('B: … gespeichert ist alles, lückenlos', v.gespeichert === v.n && v.kopf === v.n, v);
  ok('B: … genau ein Neustart, weiter an derselben Stelle (kein Abschnitt doppelt gerechnet)', l.laeufe === 2 && l.passagen === v.n, l);
  ok('B: … der stumme Rechenteil ist beendet, der neue nicht', l.beendet.join() === '1', l.beendet);
  ok('B: … und die Leiste sagt den Neustart', l.texte.some(t => /neu gestartet/.test(t)), l.texte.slice(-6)); await schluss('B', page);
});
await teil('C', async () => {
  const page = await seite(); await einlesen(page, 'Rechnung Muster', [['Rechnung ueber den Betrag']]); await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await stoere(page, { immerStumm: true }); await an(page);
  const f = await zustand(page, 'fehler'), l = await lage(page);
  ok('C: bleibt es stumm, steht nach einem Neustart eine klare Meldung da, nie „eingeordnet“', f && l.laeufe >= 2 && /antwortet nicht, auch nach einem neuen Start/.test(l.leiste) && await page.isVisible('#bedeutungLeiste [data-bed-nochmal]') && !l.texte.some(t => /[1-9]\d* Dokumente eingeordnet/.test(t)), l);
  const s = await suchen(page, 'Rechnung');
  ok('C: die Treffer nach Wörtern bleiben, darunter steht der Grund mit „Erneut versuchen“', s.wort.join() === 'Rechnung Muster' && /antwortet nicht/.test(await page.evaluate(() => (document.querySelector('#dokGitter [data-bed-fehler]') || {}).textContent || '')) && await page.isVisible('#dokGitter [data-bed-erneut]'), [s, await lage(page)]);
  await stoere(page, {}); await page.click('#dokGitter [data-bed-erneut]', { timeout: 3000 }).catch(() => {}); const b = await zustand(page, 'bereit');
  ok('C: „Erneut versuchen“ hilft: alles eingeordnet', b && !(await lage(page)).offen.length, await lage(page));
  ok('C: … und die Suche nach Bedeutung findet wieder', (await suchen(page, 'Kündigung')).bed.includes('Brief'), await lage(page)); await schluss('C', page);
});
await teil('D', async () => {
  const page = await seite({ wirft: true }); await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await an(page); const f = await zustand(page, 'fehler'), l = await lage(page);
  ok('D: wirft das Modell immer, endet es als Fehler mit dem Grund', f && /Rechenfehler \(Probe\)/.test(l.leiste), l);
  await page.waitForTimeout(900); const l2 = await lage(page), nach = l2.zustaende.slice(l2.zustaende.indexOf('ordnet'));
  ok('D: … danach erscheint nie „bereit“, auch nicht kurz', l2.zustand === 'fehler' && !nach.includes('bereit') && !l2.texte.some(t => /[1-9]\d* Dokumente eingeordnet/.test(t)), l2); await schluss('D', page);
});
await teil('E', async () => {
  const page = await seite({ gift: 'Sonderzeichenbrief' }); await einlesen(page, 'Brief A', [['Wir beenden den Vertrag.']]); await einlesen(page, 'Sonderzeichenbrief', [['Garantie']]); await einlesen(page, 'Brief C', [['Rechnung ueber den Betrag']]); await an(page);
  const b = await zustand(page, 'bereit'); await page.waitForTimeout(500); const l = await lage(page);
  ok('E: ein Dokument, das nicht geht, hält die anderen nicht auf', b && l.offen.join() === 'Sonderzeichenbrief', l);
  ok('E: … die Leiste zählt es ehrlich als offen und sagt, dass es nicht ging', /2 Dokumente eingeordnet/.test(l.leiste) && /1 noch nicht eingeordnet/.test(l.leiste) && /Bei 1 davon ging es nicht/.test(l.leiste), l.leiste);
  await page.waitForTimeout(1200); ok('E: … und wird nicht von selbst immer wieder versucht', (await lage(page)).laeufe === l.laeufe, [l.laeufe, (await lage(page)).laeufe]); await schluss('E', page);
});
await teil('F', async () => {
  const page = await seite(); await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await an(page); await zustand(page, 'bereit'); await stoere(page, { stummFrage: true });
  const s = await suchen(page, 'Kündigung'), l = await lage(page); ok('F: verstummt es bei der Suche, kommt das Ergebnis nach einem Neustart', s.bed.join() === 'Brief' && l.laeufe === 2 && l.zustand === 'bereit', [s, l]);
  await stoere(page, { immerStumm: true }); const s2 = await suchen(page, 'Garantie', '#dokGitter [data-bed-fehler]'), l2 = await lage(page);
  ok('F: bleibt es stumm, endet die Suche mit der Meldung', l2.zustand === 'fehler' && await page.isVisible('#dokGitter [data-bed-erneut]') && !(await page.$('#dokGitter [data-bed-sucht]')), [s2, l2]);
  await stoere(page, {}); await page.click('#dokGitter [data-bed-erneut]'); await zustand(page, 'bereit'); ok('F: nach dem Tipp steht das Ergebnis da, nichts wurde neu eingeordnet', (await suchen(page, 'Kündigung')).bed.join() === 'Brief' && (await lage(page)).passagen === l.passagen, await lage(page));
  // Die Frage wartet hinter einem laufenden Block: das ist kein Schweigen
  await stoere(page, { takt: 600 }); await page.evaluate(() => { window.__wfpdf.bedeutung.BED.msStueck = 5; }); await einlesen(page, 'Zweites Heft', heft(1)); await page.waitForFunction(() => window.__wfpdf.bedeutung.BED.zustand === 'ordnet' || !window.__wfpdf.bedeutung.offeneEinordnen().length, null, { timeout: 8000 }).catch(() => {});
  const vor = (await lage(page)).laeufe; await zustand(page, 'bereit'); ok('F: langsame, aber antwortende Blöcke lösen keinen Neustart aus', (await lage(page)).laeufe === vor && !(await lage(page)).offen.length, await lage(page)); await schluss('F', page);
});
await teil('G', async () => {
  const page = await seite({ nichtImVorrat: true }); await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await stoere(page, { nichtImVorrat: true, immerStumm: true }); await an(page); const f = await zustand(page, 'fehler'), l = await lage(page);
  ok('G: liegt das Modell nicht auf dem Gerät, wird es nicht ungefragt geladen', f && l.laeufe === 1 && l.init === 1, l);
  ok('G: … die Meldung sagt, was der Tipp lädt', /nicht mehr auf dem Gerät/.test(l.leiste) && /135 MB/.test(l.leiste), l.leiste);
  await stoere(page, {}); await page.click('#bedeutungLeiste [data-bed-nochmal]'); ok('G: … der Tipp lädt es', await zustand(page, 'bereit') && (await lage(page)).init === 2, await lage(page)); await schluss('G', page);
});
await teil('H', async () => {
  const page = await seite(); const id = await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await einlesen(page, 'Rechnung', [['Rechnung ueber den Betrag']]); await an(page); await zustand(page, 'bereit');
  const v = await vektoren(page, id); ok('H: gespeichert wird wie bisher, ohne Kennung im Fingerabdruck', /^\d+-[a-z0-9]+$/.test(v.sig), v);
  await neuLaden(page); await zustand(page, 'bereit'); await page.waitForTimeout(700); ok('H: heutiges Modell: nach dem Neuladen wird nichts neu gerechnet', (await lage(page)).passagen === 0 && !(await lage(page)).offen.length, await lage(page));
  await neuLaden(page, { modell: 'erfunden/anderes-modell', takt: 250 }); await page.waitForFunction(() => window.__m.texte.some(t => /anderes als vorher/.test(t)), null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300); await zustand(page, 'bereit');
  await page.waitForFunction(() => !window.__wfpdf.bedeutung.offeneEinordnen().length, null, { timeout: 8000 }).catch(() => {}); const l = await lage(page), v2 = await vektoren(page, id);
  ok('H: anderes Modell: alles wird einmal neu eingeordnet, und es wird gesagt', l.passagen > 0 && !l.offen.length && l.texte.some(t => /Das Sprachmodell ist ein anderes als vorher/.test(t)) && /@erfunden\/anderes-modell@384$/.test(v2.sig), [l, v2]);
  await neuLaden(page, { modell: 'erfunden/anderes-modell' }); await zustand(page, 'bereit'); await page.waitForTimeout(700); const l3 = await lage(page); ok('H: … nur einmal, danach ist die Meldung weg', l3.passagen === 0 && !l3.offen.length && !/anderes als vorher/.test(l3.leiste), l3);
  ok('H: „Im Netz antworten“ nimmt nur Vektoren des geladenen Modells', await page.evaluate(async i => { const N = window.WFPNetz, f = N && (N.stueckeAus || (N._test && N._test.stueckeAus)); if (!f) return 'kein Griff'; const roh = await window.WFP.DB.all('vektoren'), jetzt = f(roh).has(i), m = window.SbkimEmbedding._meta; window.SbkimEmbedding._meta = { model: 'Xenova/multilingual-e5-small', dim: 384 }; const alt = f(roh).has(i); window.SbkimEmbedding._meta = m; return jetzt && !alt; }, id) === true); await schluss('H', page);
});
await teil('I', async () => {
  for (const art of ['wirft', 'hängt']) {
    const page = await seite(); await page.evaluate(a => { const D = window.WFP.DB, p = D.put; window.WFP.speicherFrist = 500; window.__schreib = 0; D.put = function (f, x) { if (f !== 'vektoren' && f !== 'texte') return p.call(D, f, x); window.__schreib++; return a === 'wirft' ? Promise.reject(new DOMException('voll', 'QuotaExceededError')) : new Promise(() => {}); }; }, art);
    await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await einlesen(page, 'Rechnung', [['Rechnung ueber den Betrag']]); await an(page); const b = await zustand(page, 'bereit'), l = await lage(page), n = await page.evaluate(() => window.__schreib);
    ok('I: Speichern ' + art + ': eingeordnet wird trotzdem, mit Hinweis', b && !l.offen.length && /ließ sich nicht speichern/.test(l.leiste), l);
    ok('I: … gefunden wird auch der Seitentext', (await suchen(page, 'Kündigung')).bed.join() === 'Brief', await lage(page));
    await page.fill('#bibSuche', ''); await einlesen(page, 'Drittes', [['Garantie']]); await page.waitForTimeout(1500); await zustand(page, 'bereit'); const v = await page.evaluate(() => window.__schreib);
    ok('I: … und nicht jedes weitere Schreiben wartet noch einmal (nur der Seitentext wird versucht)', v - n <= 2, [n, v]); await schluss('I ' + art, page);
  }
  const page = await seite(); const id = await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await an(page); await zustand(page, 'bereit'); const vorher = await vektoren(page, id);
  await page.context().addInitScript(() => { const w = setInterval(() => { const D = window.WFP && window.WFP.DB; if (!D) return; clearInterval(w); window.WFP.speicherFrist = 500; const g = D.get, p = D.put; window.__schreib = 0; D.get = (f, i) => (f === 'vektoren' && !window.__frei ? new Promise(() => {}) : g.call(D, f, i)); D.put = (f, x) => { if (f === 'vektoren') window.__schreib++; return p.call(D, f, x); }; }, 1); });
  await neuLaden(page); const b = await zustand(page, 'bereit'); await page.waitForFunction(() => !window.__wfpdf.bedeutung.offeneEinordnen().length, null, { timeout: 8000 }).catch(() => {}); const s = await suchen(page, 'Kündigung'), l = await lage(page); await page.evaluate(() => { window.__frei = true; });
  ok('I: hängt das Lesen, geht es trotzdem weiter, und der gespeicherte Bestand wird nicht angefasst', b && s.bed.join() === 'Brief' && await page.evaluate(() => window.__schreib) === 0 && (await vektoren(page, id)).gespeichert === vorher.gespeichert, [s, l]); await schluss('I Lesen', page);
});
await teil('J', async () => {
  const page = await seite(); await an(page); await zustand(page, 'bereit'); ok('J: leere Bibliothek: „noch kein Dokument eingeordnet“ statt einer Zusage', /noch kein Dokument eingeordnet/.test((await lage(page)).leiste) && !/\d+ Dokumente eingeordnet/.test((await lage(page)).leiste), await lage(page));
  await page.evaluate(() => { window.__wfpdf.EINST.bedAngehalten = true; }); await einlesen(page, 'Brief', [['Wir beenden den Vertrag.']]); await suchen(page, 'Garantie');
  ok('J: ist noch nichts eingeordnet, sagt die Suche genau das, nicht „passt nichts“', await page.isVisible('#dokGitter [data-bed-leer]') && !(await page.$('#dokGitter [data-bed-nichts]')), await lage(page)); await schluss('J', page);
});
await teil('K', async () => {
  const page = await seite(); const id = await einlesen(page, 'Brief', [['Wir beenden den Vertrag.'], ['Seite zwei']]);
  await page.evaluate(async i => { const D = window.WFP.DB, d = await D.get('docs', i), b = await D.getFile(i); for (const [n, weg] of [['ohneFelder', ['fields']], ['ohneSeiten', ['pages']], ['ohneBeides', ['fields', 'pages']]]) { const k = Object.assign({}, d, { id: n, name: n }); for (const w of weg) delete k[w]; await D.putFile(n, b); await D.put('docs', k); } }, id); await page.reload(); await bereit(page); await page.waitForSelector('.dok');
  const namen = await page.evaluate(() => [...document.querySelectorAll('.dok-name')].map(e => e.textContent).sort().join()); ok('K: Dokumente ohne Felder oder Seitenangaben sind nicht „beschädigt“, ihre Karten sind da', namen === 'Brief,ohneBeides,ohneFelder,ohneSeiten' && !(await page.$('#dokKaputt')), namen);
  await page.evaluate(() => window.__wfpdf.oeffneDok('ohneBeides')); await page.waitForSelector('#sc-ed.on', { timeout: 8000 }).catch(() => {}); ok('K: … und lassen sich öffnen, mit den Seiten aus der PDF', await page.evaluate(() => document.querySelectorAll('.seite').length) === 2, await page.evaluate(() => document.querySelectorAll('.seite').length));
  await page.click('#edZurueck'); await page.waitForTimeout(500);
  const roh = { id: 'k9', name: 'Fremd', pages: [{ w: 595, h: 842, t: [1, 0, 0, -1, 0, 842] }], updatedAt: '2099-01-01T00:00:00.000Z', briefkopf: { absender: 'Stadt Musterstadt' }, termine: { am: '03.09.2026' }, uebersetzung: 'von Hand' };
  const g = await page.evaluate(async ([i, d]) => { const b = await window.WFP.DB.getFile(i); let s = ''; for (const x of b) s += String.fromCharCode(x); await window.__wfpdf.importDateien([new File([JSON.stringify({ format: 'workfloh-pdf-arbeitsstand', version: 1, pdf: btoa(s), doc: d })], 'x.workfloh.json', { type: 'application/json' })], null, { still: true }); const e = await window.WFP.DB.get('docs', 'k9'); return e && { beiseite: e.beiseite, feld: [e.briefkopf, e.termine, e.uebersetzung].filter(Boolean).length, texte: window.WFP.Stand.texte(e).zeilen.join('|'), dlg: (document.querySelector('.dlg') || {}).textContent || '' }; }, [id, roh]);
  ok('K: unpassende Angaben zu Briefkopf, Terminen, Übersetzung bleiben am Dokument', g && JSON.stringify(g.beiseite) === JSON.stringify({ briefkopf: roh.briefkopf, uebersetzung: roh.uebersetzung, termine: roh.termine }) && !g.feld, g);
  ok('K: … es wird gesagt, und die Prüfung liest sie mit', g && /unbekannte Form/.test(g.dlg) && /Fremd/.test(g.dlg) && ['Stadt Musterstadt', '03.09.2026', 'von Hand'].every(t => g.texte.includes(t)), g);
  ok('K: passende Angaben bleiben, wo sie sind', (() => { const d = { id: 'a', name: 'x', updatedAt: '2026-01-01T00:00:00Z', createdAt: '2026-01-01T00:00:00Z', fields: [], pages: [], termine: [{ datum: '2026-09-03', titel: 'Frist', zitat: 'bis' }], briefkopf: { thema: { wert: 'Wohnen' } } }, r = ST.ordnen(d, { typen: ['text'], uid: () => 'n', jetzt: () => 'j' }); return !r.beiseite.length && JSON.stringify(r.d.termine) === JSON.stringify(d.termine) && !!r.d.briefkopf; })());
  ok('K: die neuen Sätze stehen in EN, RU und AR', await page.evaluate(() => ['en', 'ru', 'ar'].every(l => { const k = Object.keys(window.WFP.SPRACH_TEXTE[l]); return ['Das Sprachmodell antwortet nicht. Es wird', '⚠️ Das Sprachmodell antwortet nicht, auch', '⚠️ Das Sprachmodell antwortet nicht und', '↻ Erneut versuchen', '🧠 Suche nach Bedeutung an · noch kein', 'Das Sprachmodell ist ein anderes', 'Bei {} davon', 'Das Einordnen ließ sich nicht', '🧠 Nach Bedeutung noch nichts', 'an, noch nichts', 'Eingelesen, mit', 'Angaben zu Briefkopf'].every(s => k.some(x => x.startsWith(s))); }))); await schluss('K', page);
});
await teil('L', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' });
  const LIB = `export const env = {}; export async function pipeline() { return async function (ts) { const l = Array.isArray(ts) ? ts : [ts]; if (l.some(t => t.includes('Zeile 20:')) && await (await fetch('${URL0}__stumm')).text() === 'ja') await new Promise(() => {}); const D = 384, a = new Float32Array(D * l.length); l.forEach((t, i) => { a[i * D] = 0.8; a[i * D + 1 + t.length % 300] = 0.6; }); return { data: a }; }; }`;
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => (/xenova\/transformers/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: LIB }) : r.abort()));
  await ctx.addInitScript(F => { window.__tot = 0; window.__neu = 0; const W = window.Worker, t = W.prototype.terminate; W.prototype.terminate = function () { if (this.__wfp03) window.__tot++; return t.call(this); };
    window.Worker = class extends W { constructor(u, o) { super(u, o); if (o && o.type === 'module' && /^blob:/.test(String(u))) { this.__wfp03 = true; window.__neu++; } } }; window.__Worker = window.Worker;
    const w = setInterval(() => { if (!window.WFP || !window.WFP.Bedeutung) return; clearInterval(w); Object.assign(window.WFP.Bedeutung.FRIST, F); }, 1); }, FRISTEN);
  const page = await ctx.newPage(); page.__fehler = []; page.on('pageerror', e => page.__fehler.push(String(e))); await page.goto(URL0); await bereit(page);
  await page.evaluate(async () => { await (await caches.open('transformers-cache')).put('https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/onnx/model_quantized.onnx', new Response('x')); });
  const id = await einlesen(page, 'Erfundenes Heft', heft(1)); stummMal = 1; await an(page); const b = await zustand(page, 'bereit'), v = await vektoren(page, id), z = await page.evaluate(() => ({ neu: window.__neu, tot: window.__tot, frei: window.Worker === window.__Worker, stand: window.SbkimEmbedding._workerState(), text: document.getElementById('bedeutungLeiste').textContent }));
  ok('L: echtes Modul 03: der Rechenteil verstummt, ein neuer macht das Heft fertig', b && v.n > 20 && v.da === v.n && v.alleMitVektor && z.neu === 2 && z.stand.active, [v, z]);
  ok('L: … der stumme ist beendet, und window.Worker ist danach wieder das alte', z.tot === 1 && z.frei, z); await schluss('L', page);
});
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
