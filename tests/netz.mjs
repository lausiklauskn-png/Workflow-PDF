// „Im Netz antworten“ (assets/netz.js, Klaus 2026-10-31, Punkt 5): echtes Modul 04 (vendor/sbkim/04_match.js), Sprachmodell gestellt
// (Wort-Hash, 384 Stellen), Modul 23 auf das Nötige gestellt (kein Relais). Die Datenbank WorkflohPDF1 kommt aus der echten db.js der App
// (Fächer docs und vektoren, Blöcke zu 64 Abschnitten wie app.js). Vorbild: Workflow-PDF-Pro tools/native/test-netz.mjs.
// Geprüft:
//   A0 öffentlich (Bauregel Netz und Inhalte, 2026-12-28): lässt sich nicht einschalten, meldet sich nicht an, bettet nichts ein
//   A1 eigenes Netz ohne Ausschnitt: der Korpus trägt nur Dateinamen, nie Seitentext; „Meier“ (nur im Text) findet den Brief nicht
//   A2 eigenes Netz + Ausschnitt: ein langer Brief (130 Abschnitte, „Hans Meier“ nur im letzten) wird gefunden, eine Zeile je Dokument,
//      der Ausschnitt zeigt „Meier“, ≤ 200 Zeichen, alle Korpus-Vektoren Float32Array
//   A3 ein neues Dokument nach dem Einschalten wird ohne Aus/An gefunden (Korpus als Funktion, nach enableAnswering gesetzt)
//   A4 wechselt das Netz auf öffentlich, geht nichts mehr hinaus (vor der Frage, während der Suche, beim Einschalten), auch kein Dateiname
//   A5 die Datenbank bleibt auf Version 3 — auch auf dem Weg ohne db.js (öffnen ohne Version)
//   B  in der echten App: Abschnitt in ⚙️ Einstellungen, ab Werk aus, ohne eigenes Netz eine ehrliche Meldung und nichts gemerkt
//   C  in der echten App mit den echten Modulen 01, 02, 04, 05, 05b-Ersatz (Relais im Speicher) und 23: echte Frage, echte Antwort,
//      und was wirklich ans Relais geht
// Rückgabe 0 grün · 1 ROT. WF_WURZEL = andere Wurzel (Gegenprobe).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pw from 'playwright-core';

const WURZEL = path.resolve(process.env.WF_WURZEL || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
let gruen = 0, rot = 0;
const ok = (n, c, info) => { if (c) { gruen++; console.log('✓ ' + n); } else { rot++; console.log('✗ ROT: ' + n + (info ? '  — ' + info : '')); } };

const STELLVERTRETER = `
(function () {
  const vec = s => { const v = new Float32Array(384); for (const w of String(s).toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').match(/[a-z0-9]{3,}/g) || []) {
    let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0; v[h % 384] += 1; } const n = Math.hypot(...v) || 1; for (let i = 0; i < 384; i++) v[i] /= n; return v; };
  window.__vec = vec; window.__eingebettet = [];
  window.SbkimEmbedding = { init: async () => {}, isReady: () => true, embedPassage: async s => { window.__eingebettet.push(s); return vec(s); }, embedQuery: async s => vec(s) };
  const meta = { network: 'eigen', answering: false }; window.__angemeldet = 0;
  window.SbkimRendezvous = { _prep: null, _match: null, get _meta() { return meta; },
    configure(o) { if (o.canAnswer !== undefined) this._darf = o.canAnswer; if ('prepareCorpus' in o) this._prep = o.prepareCorpus; if ('match' in o) this._match = o.match; },
    connectAndAnnounce: async () => { window.__angemeldet++; return { ok: true }; },
    // wie der Kanon (ensureAnswerCorpus): einmal eine feste Liste aus prepareCorpus ablegen
    enableAnswering: async function () { if (!(await this.darf())) return { ok: false, reason: 'gesperrt' }; if (window.__mitten) window.__mitten(); if (this._prep) window.SbkimMatch.setLocalCorpus(await this._prep()); meta.answering = true; return { ok: true }; },
    darf: async function () { const f = this._darf; if (f === undefined || f === null) return true; if (typeof f !== 'function') return false; try { return (await f()) === true; } catch (_) { return false; } },
    // eine fremde Frage samt beiden Sperr-Abfragen von Modul 23 (vor dem Suchen, vor dem Absenden); null = nichts geht hinaus
    antwort: async function (q, waehrend) { if (!(await this.darf())) return null; const h = await this.frage(q); if (waehrend) await waehrend(); return (await this.darf()) ? h : null; },
    disableAnswering() { meta.answering = false; },
    // so beantwortet Modul 23 eine fremde Frage: match = cfg.match || SbkimMatch
    frage: async function (q) { const m = this._match || window.SbkimMatch; return m.queryLocal(q, 5); } };
  window.__meta = meta;
})();`;
const SEITE = (mitDb) => `<!doctype html><html lang="de"><head><meta charset="utf-8"></head><body>
<script src="/vendor/sbkim/04_match.js"></script>
<script>${STELLVERTRETER}</script>
${mitDb ? '<script src="/assets/db.js"></script>' : ''}
<script src="/assets/netz.js"></script>
</body></html>`;

const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const srv = await new Promise(res => { const s = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/probe.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(SEITE(true)); }
  if (p === '/probe-ohne-db.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(SEITE(false)); }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}); s.listen(0, '127.0.0.1', () => res(s)); });
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].filter(Boolean).find(fs.existsSync);
const browser = await pw.chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : { args: ['--no-sandbox'] });
try {
  /* ---------- A: Logik gegen das echte Modul 04 ---------- */
  const ctx = await browser.newContext();
  const page = await ctx.newPage(), fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  await page.goto(URL0 + 'probe.html');
  await page.waitForFunction(() => window.WFPNetz && window.SbkimMatch && window.WFP && window.WFP.DB);
  await page.evaluate(async () => {
    const DB = window.WFP.DB;
    window.__dok = async (id, name, saetze, createdAt) => {
      await DB.put('docs', { id, name, createdAt, pages: [{}] });
      const st = saetze.map(t => ({ page: 0, text: t, box: null, v: window.__vec(t) }));
      await DB.put('vektoren', { id, sig: 'z2:probe', n: st.length, fertig: st.length });
      for (let b = 0; b * 64 < st.length; b++) await DB.put('vektoren', { id: id + '#' + String(b).padStart(5, '0'), st: st.slice(b * 64, (b + 1) * 64) });
    };
    const fuell = n => Array.from({ length: n }, (_, i) => 'Absatz ' + (i + 1) + ' wir bestätigen den Eingang der Unterlagen und prüfen die Lieferung.');
    await window.__dok('d1', 'Schreiben Lieferung.pdf', ['Sehr geehrte Damen und Herren', ...fuell(128), 'Mit freundlichen Grüßen Hans Meier'], 3);
    for (let i = 1; i <= 8; i++) await window.__dok('r' + i, 'Rechnung ' + i + '.pdf', ['Rechnung Nr. ' + i, ...fuell(5), 'Ihre Buchhaltung'], 2);
    await window.__dok('m1', 'Mietvertrag Garage.pdf', ['Mietvertrag Garage Hauptstraße', ...fuell(3)], 1);
  });
  // Wirft Modul 04 (z. B. validateCorpus: Vektor kein Float32Array), wird das eine eigene rote Zeile — die Probe läuft weiter.
  const frage = q => page.evaluate(async q => { try { return await window.SbkimRendezvous.frage(q); } catch (e) { return { wirft: String(e && e.message || e) }; } }, q)
    .then(h => { if (h && h.wirft) { ok('Modul 04 nimmt den Korpus an (kein Float32Array-Fehler) bei „' + q + '“', false, h.wirft); return []; } return h; });
  const version = p => p.evaluate(async () => ((await indexedDB.databases()).find(d => d.name === 'WorkflohPDF1') || {}).version);

  ok('Ab Werk aus: stand().an ist false', !(await page.evaluate(() => window.WFPNetz.stand().an)));

  // A0 öffentlich: gar nichts
  await page.evaluate(() => { window.__meta.network = 'oeffentlich'; });
  const A0 = await page.evaluate(async () => { const N = window.WFPNetz, o = []; N.riegeln(); for (const m of [false, true]) o.push(await N.an({ mitAusschnitt: m })); return { o, stand: N.stand().an, angemeldet: window.__angemeldet, eingebettet: window.__eingebettet.length, hinaus: await window.SbkimRendezvous.antwort('Mietvertrag Garage') }; });
  ok('A0 öffentlich: lässt sich nicht einschalten, mit und ohne Ausschnitt, und sagt warum', A0.o.every(x => x.ok === false && /nur im eigenen Netz/.test(x.grund)) && !A0.stand, JSON.stringify(A0));
  ok('A0 öffentlich: keine Anmeldung, kein Dateiname eingebettet, keine Antwort', A0.angemeldet === 0 && A0.eingebettet === 0 && A0.hinaus === null, JSON.stringify(A0));
  // „raum“ ist nur eine andere Marke im öffentlichen Netz, ohne Verschlüsselung
  ok('A0 ein offener Raum ist kein eigenes Netz', await page.evaluate(async () => { window.__meta.network = 'raum'; return !(await window.WFPNetz.an({})).ok; }));

  // A1 eigenes Netz, nur Dateinamen
  await page.evaluate(() => { window.__meta.network = 'eigen'; });
  let r = await page.evaluate(() => window.WFPNetz.an({ mitAusschnitt: false }));
  ok('A1 eigenes Netz: Antworten lässt sich einschalten', r.ok, JSON.stringify(r));
  const eingebettet = await page.evaluate(() => window.__eingebettet.slice());
  ok('A1 ohne Ausschnitt: eingebettet werden nur Dateinamen (nie Seitentext)', eingebettet.length > 0 && eingebettet.every(s => /^Dokument · /.test(s) && !/Absatz|Meier|Hauptstraße/.test(s)), JSON.stringify(eingebettet.slice(0, 3)));
  let h = await frage('Mietvertrag Garage');
  ok('A1 ohne Ausschnitt: der Dateiname wird gefunden', h.some(x => /Mietvertrag Garage/.test(x.label)), JSON.stringify(h.map(x => x.label)));
  ok('A1 ohne Ausschnitt: keine Antwortzeile trägt Seitentext', h.length > 0 && h.every(x => !/Absatz|Hauptstraße/.test(x.label)));
  h = await frage('freundlichen Grüßen Hans Meier');
  ok('A1 ohne Ausschnitt: „Hans Meier“ (nur im Text) findet den Brief nicht', !h.some(x => /Schreiben Lieferung/.test(x.label)), JSON.stringify(h.map(x => x.label)));
  // A4 ohne Ausschnitt: das Netz wechselt
  const A4 = await page.evaluate(async () => { const N = window.WFPNetz, R = window.SbkimRendezvous, M = window.SbkimMatch, meta = window.__meta, q = 'Mietvertrag Garage', o = {};
    const auf = n => { meta.network = n; };
    o.vorher = (await R.antwort(q) || []).length > 0; o.waehrend = await R.antwort(q, () => auf('oeffentlich')); o.stand = N.stand().an;
    auf('eigen'); await N.an({}); const f = R._match; auf('oeffentlich'); o.filter = (await f.queryLocal(q, 5)).length; o.korpus = (await M.queryLocal(q, 5)).length; o.antwort = await R.antwort(q); o.stand2 = N.stand().an; o.lauscht = meta.answering;
    auf('eigen'); await N.an({}); const g = R._match, mq = M.queryLocal; M.queryLocal = async (...a) => { const x = await mq(...a); auf('oeffentlich'); return x; }; o.filterWaehrend = (await g.queryLocal(q, 5)).length; M.queryLocal = mq;
    auf('eigen'); N.aus(); window.__mitten = () => { window.__mitten = null; auf('oeffentlich'); }; o.beimEinschalten = (await N.an({})).ok; o.stand3 = N.stand().an || meta.answering;
    auf('eigen'); const E = window.SbkimEmbedding, init = E.init, n = window.__angemeldet; E.init = async () => auf('oeffentlich'); o.beimLaden = (await N.an({})).ok; o.angemeldet = window.__angemeldet - n; E.init = init;
    auf('eigen'); await N.an({}); R.disableAnswering(); o.mycelAus = N.stand().an; return o; });
  const A4soll = (name, felder) => ok('A4 ' + name, Object.entries(felder).every(([k, v]) => A4[k] === v), JSON.stringify(A4));
  A4soll('Netz wechselt während der Suche: nichts geht hinaus, danach steht „aus“ da', { vorher: true, waehrend: null, stand: false });
  A4soll('Netz auf öffentlich gewechselt: keine Antwort, es wird abgeschaltet', { antwort: null, stand2: false, lauscht: false });
  A4soll('der Filter antwortet öffentlich nichts, auch wenn während der Suche gewechselt wurde', { filter: 0, filterWaehrend: 0 });
  A4soll('auch ein anderes Modul findet nichts', { korpus: 0 });
  A4soll('Netz wechselt beim Einschalten: es bleibt aus, angemeldet wird nicht mehr', { beimEinschalten: false, stand3: false, beimLaden: false, angemeldet: 0 });
  A4soll('im Mycel-Fenster ausgeschaltet: auch hier aus', { mycelAus: false });

  ok('A1 der Bestand ist nirgends allgemein angemeldet: auch bei eingeschaltetem Antworten findet Modul 04 von sich aus nichts, der Antwortweg schon', await page.evaluate(async () => { const N = window.WFPNetz, q = 'Mietvertrag Garage', o = [];
    for (const m of [false, true]) { const an = (await N.an({ mitAusschnitt: m })).ok; o.push(an, (await window.SbkimMatch.queryLocal(q, 5)).length === 0, (await window.SbkimRendezvous.antwort(q) || []).length > 0); } N.aus(); return o.every(Boolean); }));

  // A2 eigenes Netz mit Ausschnitt
  await page.evaluate(() => { window.__meta.network = 'eigen'; });
  r = await page.evaluate(() => window.WFPNetz.an({ mitAusschnitt: true }));
  ok('A2 eigenes Netz: mit Ausschnitt eingeschaltet', r.ok && r.mitAusschnitt, JSON.stringify(r));
  const k = await page.evaluate(async () => { const l = await window.WFPNetz.lesen(); const kk = window.WFPNetz.korpusMitAusschnitt(l.docs, l.stuecke); const d1 = kk.eintraege.filter(e => e.anchorId === 'dok:d1');
    return { n: d1.length, letzter: d1.some(e => /Hans Meier/.test(e.text)), erster: d1.some(e => /Sehr geehrte/.test(e.text)), vek: kk.eintraege.length > 0 && kk.eintraege.every(e => e.passageVec instanceof Float32Array) }; });
  ok('A2 langer Brief: höchstens 60 Abschnitte, Anfang dabei', k.n > 0 && k.n <= 60 && k.erster, JSON.stringify(k));
  ok('A2 langer Brief: das Briefende ist dabei', k.letzter, JSON.stringify(k));
  ok('A2 alle Korpus-Vektoren sind Float32Array', k.vek, JSON.stringify(k));
  h = await frage('freundlichen Grüßen Hans Meier');
  ok('A2 eigenes Netz: „Hans Meier“ am Briefende findet den Brief', h.length > 0 && /Schreiben Lieferung/.test(h[0].label), JSON.stringify(h.map(x => x.label)));
  ok('A2 eigenes Netz: der Ausschnitt zeigt „Meier“, ≤ 200 Zeichen', h.length > 0 && /Meier/.test(h[0].label) && h[0].label.length <= 200, h[0] && h[0].label);
  ok('A2 eigenes Netz: eine Zeile je Dokument', h.length > 0 && new Set(h.map(x => x.anchorId)).size === h.length);

  // A3 neues Dokument nach dem Einschalten
  await page.evaluate(() => window.__dok('n1', 'Neu.pdf', ['Kaufvertrag Wohnmobil Seeblick'], 9));
  h = await frage('Kaufvertrag Wohnmobil Seeblick');
  ok('A3 neues Dokument nach dem Einschalten wird ohne Aus/An gefunden', h.some(x => /Neu/.test(x.label)), JSON.stringify(h.map(x => x.label)));

  // A4 Netz wechselt auf öffentlich: Ausschnitt-Filter schweigt
  await page.evaluate(() => { window.__meta.network = 'oeffentlich'; });
  h = await frage('freundlichen Grüßen Hans Meier');
  ok('A4 Netz auf öffentlich gewechselt: der Ausschnitt-Filter antwortet nichts', h.length === 0, JSON.stringify(h));

  await page.evaluate(() => { window.__meta.network = 'eigen'; });
  // A6 der Riegel (canAnswer): ohne „Im Netz antworten“ und bei gesperrter Hülle geht nichts hinaus, auch nicht kurz vor dem Absenden
  const A6 = await page.evaluate(async () => {
    const N = window.WFPNetz, R = window.SbkimRendezvous, q = 'Mietvertrag Garage', da = async w => { const h = await R.antwort(q, w); return h === null ? 'nichts' : h.length ? 'Antwort' : 'leer'; }, o = {};
    N.aus(); N.riegeln(); o.aus = await da(); o.mycelKnopf = (await R.enableAnswering()).ok;
    o.an = (await N.an({ mitAusschnitt: false })).ok; o.mitSchalter = await da(); o.ausWaehrend = await da(() => N.aus());
    await N.an({ mitAusschnitt: false }); let zu = false; R.configure({ canAnswer: () => !zu });
    o.huelleOffen = await da(); zu = true; o.huelleZu = await da(); zu = false; o.zuWaehrend = await da(() => { zu = true; }); zu = false;
    N.aus(); o.huelleJaWirNein = await da();
    zu = true; o.anBeiSperre = (await N.an({ mitAusschnitt: false })).ok; o.standBeiSperre = N.stand().an;
    zu = false; await N.an({ mitAusschnitt: false }); o.nachEntsperren = await da(); N.riegeln(); zu = true; o.zuNachRiegeln = await da();
    R.configure({ canAnswer: false }); o.unsinn = await da(); R.configure({ canAnswer: () => { throw Error('x'); } }); o.wirft = await da();
    R.configure({ canAnswer: null }); o.huelleWeg = await da();
    const p = N.an({ mitAusschnitt: false }); N.aus(); o.sofortAus = (await p).ok; o.danach = await da();
    window.__mitten = () => { window.__mitten = null; N.aus(); }; o.mittenAus = (await N.an({ mitAusschnitt: false })).ok; o.mittenStand = N.stand().an || window.__meta.answering;
    return o;
  });
  const A6soll = (name, felder) => ok('A6 ' + name, Object.entries(felder).every(([k, v]) => A6[k] === v), JSON.stringify(A6));
  // A8 ohne Sprachmodell (Module 03 und 23 seit Sage 13f6fa28): still nachsehen, nichts laden, und es steht da
  const A8 = await page.evaluate(async () => { const N = window.WFPNetz, R = window.SbkimRendezvous, E = window.SbkimEmbedding, echt = R.enableAnswering, o = {}; let init = 0, still = 0; const i0 = E.init, b0 = E.isReady; E.init = async () => { init++; };
    E.ladeVomGeraet = async () => { still++; return false; }; const r = await N.an({ mitAusschnitt: false }); o.nein = r.ok; o.grund = r.grund; o.standNein = N.stand().an; o.laden = [init, still];
    E.ladeVomGeraet = async () => { still++; return true; }; o.ja = (await N.an({ mitAusschnitt: false })).ok; o.fehltNicht = N.stand().ohneModell; o.initDanach = init; N.aus();
    R.enableAnswering = async function () { const x = await echt.call(R); return x.ok ? { ok: true, ohneModell: true } : x; }; let da = false; E.isReady = () => da; const d = document.createElement('div'); d.innerHTML = N.abschnittHtml(); document.body.appendChild(d);
    const s = await N.an({ mitAusschnitt: false }); o.ohne = s.ohneModell; N.binden(d); o.satz = d.querySelector('[data-netz-modell]').textContent; da = true; o.nachLaden = N.stand().ohneModell; N.aus(); o.nachAus = N.stand().ohneModell; d.remove();
    R.enableAnswering = echt; E.init = i0; E.isReady = b0; delete E.ladeVomGeraet; return o; });
  ok('A8 kein Modell auf dem Gerät: es bleibt aus, nennt den Grund und lädt nichts', A8.nein === false && /liegt nicht auf dem Gerät/.test(A8.grund) && !A8.standNein && A8.laden.join() === '0,1', JSON.stringify(A8));
  ok('A8 Modell auf dem Gerät: es geht an, ohne init()', A8.ja === true && A8.fehltNicht === false && A8.initDanach === 0, JSON.stringify(A8));
  ok('A8 Modul 23 meldet „ohne Modell“: der Satz steht in den Einstellungen, bis es geladen ist', A8.ohne === true && /geht keine Antwort hinaus/.test(A8.satz) && A8.nachLaden === false && A8.nachAus === false, JSON.stringify(A8));
  A6soll('ausgeschaltet: keine Antwort, auch der Knopf im Mycel-Fenster schaltet nichts ein', { aus: 'nichts', mycelKnopf: false });
  A6soll('eingeschaltet: Antwort wie bisher', { an: true, mitSchalter: 'Antwort' });
  A6soll('während der Suche ausgeschaltet: nichts geht hinaus', { ausWaehrend: 'nichts' });
  A6soll('die Hülle sperrt: nichts, auch wenn sie erst während der Suche sperrt', { huelleOffen: 'Antwort', huelleZu: 'nichts', zuWaehrend: 'nichts' });
  A6soll('das Ja der Hülle hebt unser Nein nicht auf', { huelleJaWirNein: 'nichts' });
  A6soll('unser Ja hebt das Nein der Hülle nicht auf', { anBeiSperre: false, standBeiSperre: false, nachEntsperren: 'Antwort', zuNachRiegeln: 'nichts' });
  A6soll('eine falsche oder abstürzende Angabe zählt als Nein, eine zurückgenommene nicht mehr', { unsinn: 'nichts', wirft: 'nichts', huelleWeg: 'Antwort' });
  A6soll('noch beim Einschalten ausgeschaltet: aus bleibt aus', { sofortAus: false, danach: 'nichts', mittenAus: false, mittenStand: false });

  // A5 keine Versionssprünge
  ok('A5 die Datenbank bleibt auf Version 3', (await version(page)) === 3);
  await page.evaluate(() => window.WFPNetz.aus());
  ok('Aus: Modul 23 antwortet nicht mehr', !(await page.evaluate(() => window.__meta.answering)));
  ok('A: keine Seitenfehler', fehler.length === 0, fehler.join(' | '));
  // Gemerktes „an“ (auch aus der Zeit, als öffentlich geantwortet wurde): öffentlich wird beim Öffnen nichts verbunden, im eigenen Netz geht es weiter
  await page.evaluate(() => localStorage.setItem('wfpdf_netz_v1', '{"an":true}'));
  const p3 = await ctx.newPage(); await p3.goto(URL0 + 'probe.html'); await p3.evaluate(() => { window.__meta.network = 'oeffentlich'; }); await p3.waitForTimeout(3200);
  const W1 = await p3.evaluate(() => [window.WFPNetz.stand().an, window.__angemeldet, window.__eingebettet.length]);
  ok('A7 gemerktes „an“: im öffentlichen Netz wird beim Öffnen weder verbunden noch geantwortet', W1.join() === 'false,0,0', JSON.stringify(W1));
  await p3.evaluate(() => { window.__meta.network = 'eigen'; }); const W2 = await p3.waitForFunction(() => window.WFPNetz.stand().an, null, { timeout: 6000 }).then(() => true, () => false);
  ok('A7 gemerktes „an“: im eigenen Netz schaltet es sich wieder ein', W2); await p3.close(); await page.evaluate(() => localStorage.removeItem('wfpdf_netz_v1'));
  // Ohne db.js (Weg „öffnen ohne Version“): liest dieselben Dokumente, keine neue Version
  const p2 = await ctx.newPage();
  await p2.goto(URL0 + 'probe-ohne-db.html');
  await p2.waitForFunction(() => window.WFPNetz);
  const l2 = await p2.evaluate(async () => { const l = await window.WFPNetz.lesen(); return { docs: l.docs.length, st: (l.stuecke.get('d1') || []).length }; });
  ok('A5 ohne db.js: liest Dokumente und Abschnitte nur lesend', l2.docs === 11 && l2.st === 130, JSON.stringify(l2));
  ok('A5 ohne db.js: die Datenbank bleibt auf Version 3', (await version(p2)) === 3);
  await ctx.close();

  /* ---------- B: in der echten App ---------- */
  const c3 = await browser.newContext({ viewport: { width: 1000, height: 900 } });
  await c3.route(u => !u.toString().startsWith(URL0), rt => rt.abort());
  const app = await c3.newPage(), fehler3 = [];
  app.on('pageerror', e => fehler3.push(e.message));
  await app.goto(URL0 + 'index.html');
  await app.waitForFunction(() => window.WFPNetz && window.__wfpdf);
  await app.click('#btnEinst');
  const da = await app.waitForSelector('[data-netz-antworten]', { timeout: 8000 }).then(() => true, () => false);
  ok('B Abschnitt „Im Netz antworten“ ist in den Einstellungen', da);
  if (da) {
  const b = await app.evaluate(() => { const q = s => document.querySelector(s); return { an: q('[data-netz-an]').checked, aus: q('[data-netz-ausschnitt]').checked, gesperrt: q('[data-netz-ausschnitt]').disabled, stand: q('[data-netz-stand]').textContent, lage: q('[data-netz-lage]').textContent, sicht: !!q('[data-netz-antworten] h3').offsetParent }; });
  ok('B Abschnitt „Im Netz antworten“ steht sichtbar in den Einstellungen', b.sicht, JSON.stringify(b));
  ok('B ab Werk aus: beide Schalter aus, „Antwortet nicht“', !b.an && !b.aus && /Antwortet nicht/.test(b.stand), JSON.stringify(b));
  ok('B ohne eigenes Netz ist „Mit Ausschnitt“ gesperrt', b.gesperrt);
  ok('B ohne Modell sagt der Abschnitt, dass er die Suche nach Bedeutung braucht', /Suche nach Bedeutung/.test(b.lage), b.lage);
  const satz = await app.evaluate(() => document.querySelector('[data-netz-antworten]').textContent);
  ok('B der Abschnitt sagt: nur im eigenen Netz, öffentlich nur die Beschreibung der App', /nur im eigenen Netz/.test(satz) && /Im öffentlichen Netz antwortet Workfloh PDF nicht; dort steht nur die Beschreibung der App/.test(satz), satz);
  await app.click('[data-netz-an]');
  await app.waitForFunction(() => document.querySelector('[data-netz-meldung]').textContent.length > 0, null, { timeout: 15000 }).catch(() => {});
  const b2 = await app.evaluate(() => ({ m: document.querySelector('[data-netz-meldung]').textContent, an: document.querySelector('[data-netz-an]').checked, gemerkt: localStorage.getItem('wfpdf_netz_v1'), stand: window.WFPNetz.stand().an }));
  ok('B einschalten ohne Mycel/Modell: ehrliche Meldung, Schalter bleibt aus, nichts gemerkt als „an“', /nicht geladen|nur im eigenen Netz/.test(b2.m) && !b2.an && !b2.stand && !/"an":true/.test(b2.gemerkt || ''), JSON.stringify(b2));
  }
  // Das echte Modul 23: der Klebstoff hat den Riegel gesetzt, bevor jemand etwas einschaltet
  await app.waitForFunction(() => window.WFP_KNOTEN_BEREIT === true, null, { timeout: 40000 }).catch(() => {});
  const b3 = await app.evaluate(async () => { const R = window.SbkimRendezvous; let abo = 0; R.configure({ relayClient: { subscribe: () => { abo++; return () => {}; }, publish: async () => { abo++; } } }); const e = await R.enableAnswering(); return { ok: e.ok, grund: e.reason, abo }; });
  ok('B echtes Modul 23: ohne „Im Netz antworten“ lässt sich nichts einschalten und nichts geht hinaus', b3.ok === false && /gesperrt/i.test(b3.grund || '') && b3.abo === 0, JSON.stringify(b3));
  ok('B: keine Seitenfehler', fehler3.length === 0, fehler3.join(' | '));
  await c3.close();

  /* ---------- C: echte Module, Relais im Speicher ---------- */
  const c4 = await browser.newContext(); await c4.route(u => !u.toString().startsWith(URL0), rt => rt.abort());
  const ec = await c4.newPage(), fehler4 = []; ec.on('pageerror', e => fehler4.push(e.message));
  await ec.goto(URL0 + 'index.html'); await ec.waitForFunction(() => window.WFP_KNOTEN_BEREIT === true && window.WFPNetz, null, { timeout: 40000 }).catch(() => {});
  const C = await ec.evaluate(async stell => {
    const R = window.SbkimRendezvous, A = window.SbkimAnastomose, N = window.WFPNetz, o = {}, abos = [], draussen = [];
    const echt = R; (0, eval)(stell.replace(/window\.SbkimRendezvous = \{[\s\S]*?\n    frage:[^\n]*\n/, '')); if (window.SbkimRendezvous !== echt) throw Error('Modul 23 ist nicht mehr echt');
    const relais = { subscribe(f, auf) { const a = { f, auf }; abos.push(a); return () => { const i = abos.indexOf(a); if (i >= 0) abos.splice(i, 1); }; },
      async publish(ev) { draussen.push(JSON.stringify(ev)); const t = (ev.tags.find(x => x[0] === 't') || [])[1]; for (const a of abos.slice()) if ((a.f['#t'] || []).includes(t)) setTimeout(() => a.auf(ev), 0); return { ok: true }; } };
    R.configure({ relayClient: relais }); A._setNostrRelayClient(relais);
    const v = window.__vec('Mietvertrag Garage Seeblick'); await window.WFP.DB.put('docs', { id: 'm1', name: 'Mietvertrag Garage Seeblick.pdf', createdAt: 1, pages: [{}] });
    // „Seeblick“ steht nur im Dateinamen, nie in einer Frage, die hinausgeht
    const verraten = ab => draussen.slice(ab).filter(x => /Seeblick/.test(x)).length, ruhe = () => new Promise(x => setTimeout(x, 400));
    // Die Kennung der App entsteht sonst beim Unterschreiben im Siegel; der Vektor kommt nur aus ihrer Beschreibung
    const W = window.SBKIM_SIEGEL_WIZ; await window.SbkimSpore.generateOwnSpore({ ...W, domainVector: Array.from(window.__vec(W.domainDescription)) }); if (A.init) await A.init();
    o.oeffentlichAn = (await N.an({})).ok; o.oeffentlichRaus = draussen.length;
    o.netz = (await R.setNetwork({ code: 'PROBEPROBE2345' })).network; const an = await N.an({}); o.an = an.ok; o.grund = an.grund || '';
    const ich = ((await window.SbkimSpore.getOwnSpore()) || {}).id; o.ich = !!ich; if (!an.ok) return o;
    const antw = await R.askNode(ich, 'Mietvertrag Garage', { timeoutMs: 4000 }); o.antwort = (antw.results || []).map(x => x.label).join(); o.klartextImEigenen = verraten(0);
    // Modul 05: eine Frage über das Relais, wie sie jeder Fremde stellen kann
    const f5 = abos.filter(a => a.f['#d'] && a.f['#d'].includes(ich) && /query/.test(a.f['#t'][0])); o.lauscht05 = f5.length;
    const frage05 = async n => { const vor = draussen.length; for (const a of f5) a.auf({ created_at: Math.floor(Date.now() / 1000), content: JSON.stringify({ text: 'Dokument Mietvertrag Garage Seeblick', nonce: n, toNodeId: ich, fromNodeId: 'fremd' }) }); await ruhe(); return [draussen.length - vor, verraten(vor)].join(); };
    o.modul05 = await frage05('n1'); A.configure({ canAnswer: () => true }); o.kontrolle05 = await frage05('n2'); A.configure({ canAnswer: null });
    // zurück ins öffentliche Netz, dort anmelden und fragen
    const ab = draussen.length; await R.setNetwork(null); o.standDanach = N.stand().an; o.knopf = (await R.enableAnswering()).ok; o.karte = (await R.connectAndAnnounce({})).ok; o.karten = draussen.length - ab; o.vektorAus = typeof W.sampleContent;
    const z = await R.askNode(ich, 'Mietvertrag Garage', { timeoutMs: 700 }); o.fremdOeffentlich = z.ok; o.verratenOeffentlich = verraten(ab);
    // Das Netz wechselt in dem Augenblick, in dem die letzte Erlaubnis schon erteilt ist und nur noch unterschrieben und verpackt wird
    await R.setNetwork({ code: 'PROBEPROBE2345' }); o.wiederAn = (await N.an({})).ok; let n = 0, gewechselt = 0; R.configure({ canAnswer: () => { n++; return true; } });
    // Der Wechsel hängt am Unterschreiben der Antwort selbst, nicht an der Zeit. Der Riegel der App (netz.js) sähe ihn auch und deckte Modul 23 zu:
    // Für ihn sieht es hier weiter nach dem eigenen Netz aus, gemessen wird allein, ob Modul 23 selbst anhält
    const metaWar = Object.getOwnPropertyDescriptor(R, '_meta');
    const sp = window.SbkimSpore, unterschreiben = sp.signDetached; sp.signDetached = async function (x) { const s = await unterschreiben.apply(this, arguments); if (/Seeblick/.test(typeof x === 'string' ? x : JSON.stringify(x)) && !gewechselt) { gewechselt = n; await R.setNetwork(null); if (metaWar) Object.defineProperty(R, '_meta', { configurable: true, enumerable: true, get: () => ({ network: 'eigen', answering: true }) }); } return s; };
    const vor = draussen.length; await R.askNode(ich, 'Mietvertrag Garage', { timeoutMs: 900 }); sp.signDetached = unterschreiben; Object.defineProperty(R, '_meta', metaWar); o.gefragt = gewechselt; o.netzJetzt = R._meta.network; o.verratenImWechsel = verraten(vor); return o;
  }, STELLVERTRETER).catch(e => ({ wirft: String(e && e.message || e) }));
  const Csoll = (name, felder) => ok('C ' + name, Object.entries(felder).every(([k, v]) => v instanceof RegExp ? v.test(C[k]) : C[k] === v), JSON.stringify(C));
  Csoll('öffentlich: nicht einzuschalten, nichts geht ans Relais', { oeffentlichAn: false, oeffentlichRaus: 0 });
  Csoll('eigenes Netz: eine echte Frage bekommt den Dateinamen', { netz: 'eigen', an: true, antwort: /Mietvertrag Garage Seeblick/ });
  Csoll('eigenes Netz: am Relais steht der Dateiname nirgends lesbar', { an: true, klartextImEigenen: 0 });
  Csoll('Modul 05 schweigt auf eine Frage über das Relais, und selbst mit Erlaubnis findet es nichts', { lauscht05: 1, modul05: '0,0', kontrolle05: '1,0' });
  Csoll('zurück im öffentlichen Netz: aus, der Mycel-Knopf schaltet nichts ein, keine Antwort', { standDanach: false, knopf: false, fremdOeffentlich: false });
  Csoll('zurück im öffentlichen Netz: die Karte der App geht hinaus, kein Dateiname, ihr Vektor kommt nicht aus Inhalten', { karte: true, verratenOeffentlich: 0, vektorAus: 'undefined' });
  Csoll('Netzwechsel nach der letzten Erlaubnis, vor dem Verpacken: nichts geht lesbar hinaus', { wiederAn: true, gefragt: 2, netzJetzt: 'oeffentlich', verratenImWechsel: 0 });
  ok('C: keine Seitenfehler', fehler4.length === 0, fehler4.join(' | '));
  await c4.close();
} finally { await browser.close(); srv.close(); }
console.log(`netz: ${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
