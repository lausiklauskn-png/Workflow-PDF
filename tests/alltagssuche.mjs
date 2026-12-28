/* Suche mit Alltagswörtern und Bedeutungssuche, die mitläuft (1.2.18) — alle Dokumente, Namen und Sätze erfunden; das Sprachmodell ist gestellt.
   Anlass (Klaus am Gerät): „ich suche meine Krankschreibungen“ fand keine Arbeitsunfähigkeitsbescheinigung, dafür eine Gehaltsabrechnung.
   A  Rechnung (assets/suche.js mit assets/alltagswoerter.js): Alltagswörter, Füllwörter, Rangstufe, Trennstellen; Nummern und Daten wie vorher; ohne Liste wie vorher
   B  Abnahmefall im Browser: die AU steht vorn, die Gehaltsabrechnung dahinter; im Editor ist die Stelle markiert
   C  Bedeutung aus: bei jeder Suche ein ruhiges Angebot, es startet nichts
   D  Bedeutung an: geänderte Dokumente ziehen nach; Pause, solange etwas anderes läuft; angehalten sagt das Ergebnis „n von m noch nicht einbezogen“
   E  große Bibliothek: Karten in Stücken, ohne Sprung, alle bedienbar
   Gegenprobe: node tests/gegenprobe_alltagssuche.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await import(path.join(WURZEL, 'assets/alltagswoerter.js')); await import(path.join(WURZEL, 'assets/suche.js'));
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 600) : '')); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
let browser;
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
const STUB = `(function(){
    var BEGRIFFE = { kuendigung:1, kundigung:1, beenden:1, kuendigen:1, rechnung:2, betrag:2, zahlbar:2, grussen:3, grusse:3, garantie:4, gewahrleistung:4 };
    var D = 384;
    function norm(v){ var s=0; for (var i=0;i<D;i++) s+=v[i]*v[i]; s=Math.sqrt(s)||1; for (var j=0;j<D;j++) v[j]/=s; return v; }
    function falte(t){ return String(t).toLowerCase().replace(/ü/g,'u').replace(/ä/g,'a').replace(/ö/g,'o').replace(/ß/g,'ss'); }
    function vek(t){ var v=new Float32Array(D); v[0]=1; String(falte(t)).split(/[^a-z]+/).forEach(function(w){ var k=BEGRIFFE[w]; if(k) v[k]=1; }); return norm(v); }
    window.__stub = { passagen: 0, fragen: 0, init: 0 };
    var bereit = null;
    function melde(d){ window.dispatchEvent(new CustomEvent('sbkim:embedding-progress', { detail: d })); }
    window.SbkimEmbedding = {
      init: function(){
        if (bereit) return bereit;
        window.__stub.init++; caches.open('transformers-cache').then(function(c){ return Promise.all(['config.json','tokenizer.json','tokenizer_config.json','onnx/model_quantized.onnx'].map(function(f){ return c.put('https://family-projekt.de/models/Xenova/multilingual-e5-small/' + f, new Response('x')); })); }).catch(function(){}); 
        if (window.__stubFehler) return Promise.reject(new Error('Modell nicht erreichbar (Probe)'));
        var dateien = [['onnx/model_quantized.onnx', 30000000], ['tokenizer.json', 17000000]];
        bereit = new Promise(function(res){
          var schritt = 0;
          melde({ status: 'initiate', file: 'config.json' });
          (function weiter(){
            schritt++;
            dateien.forEach(function(f){ melde({ status: 'progress', file: f[0], loaded: Math.min(f[1], f[1] * schritt / 8), total: f[1], progress: Math.min(100, schritt / 8 * 100) }); });
            if (schritt < 8) setTimeout(weiter, window.__stubTakt || 120);
            else { dateien.forEach(function(f){ melde({ status: 'done', file: f[0] }); }); melde({ status: 'ready' }); res(); }
          })();
        });
        return bereit;
      },
      isReady: function(){ return !!bereit; },
      embedQuery: function(t){ window.__stub.fragen++; return Promise.resolve(vek(t)); },
      embedPassage: function(t){ window.__stub.passagen++; return Promise.resolve(vek(t)); },
      embedPassageBatch: function(ts){ window.__stub.passagen += ts.length; var t = window.__stubBatchTakt || 0; return new Promise(function(res){ setTimeout(function(){ res(ts.map(vek)); }, t); }); },
      embedQueryBatch: function(ts){ return Promise.resolve(ts.map(vek)); }
    };
  })();`;
const SA = globalThis.__WFP_SUCHE;
const dok = (name, ...seiten) => [{ name, fields: [] }, SA.vorbereiten(seiten.map(s => [].concat(s).map((x, i) => [x, 10, 10 + i * 4, 60, 2])))];
const D = {
  gehalt: dok('Gehaltsabrechnung Beispiel GmbH Maerz 2026', 'Abrechnung der Brutto-Netto-Bezüge', 'krankgeschrieben 3 Tage, Krankschreibung liegt vor', 'Krankschreibung', 'Krankschreibung', 'Krankschreibung'),
  au: dok('Scan 0042', ['Arbeitsunfähigkeitsbescheinigung', 'Erstbescheinigung, festgestellt am 02.02.2026']), au2: dok('Arbeitsunfähigkeitsbescheinigung Praxis Beispiel', 'voraussichtlich bis 09.11.2025'),
  zb1: dok('Zulassungsbescheinigung Teil I', ''), zb2: dok('Zulassungsbescheinigung Teil II', ''), auto: dok('Auto Kaufvertrag', 'Auto Baujahr 2019'), huau: dok('Pruefbericht Werkstatt Beispiel', 'HU / AU bestanden, naechste HU und AU 05/2028'), tuev: dok('Hauptuntersuchung Prüfstelle Beispiel', 'ohne Mängel am 03.09.2026'),
  kunde: dok('Auftrag', 'Kundennummer KD-4711, Bäckerei Müller und Sohn'), viel: dok('Ablage', 'Mietvertrag', 'Mietvertrag', 'Mietvertrag', 'Mietvertrag', 'Mietvertrag'), miete: dok('Mietvertrag Wohnung', 'Anlage'),
  geteilt: dok('Scan 0043', ['Arbeitsunfähigkeits', 'bescheinigung']), lohn2: dok('Scan 0044', ['Gehaltsabrech', 'nung April']) };
const suche = q => { const t = SA.anfrage(q); return Object.entries(D).map(([k, [d, s]]) => [k, SA.sucheDok(d, s, t)]).filter(x => x[1]).sort((a, b) => b[1].stufe - a[1].stufe || b[1].punkte - a[1].punkte).map(x => x[0]); };
for (const q of ['ich suche meine Krankschreibungen', 'Krankschreibung', 'wo ist mein gelber Schein', 'AU', 'AU-Bescheinigung', 'krankgeschrieben', 'Arbeitsunfähigkeitsbescheinigung']) { const l = suche(q); ok(`A: „${q}“ zeigt die Arbeitsunfähigkeitsbescheinigungen vor der Gehaltsabrechnung`, l[0] === 'au2' && l.slice(0, 3).sort().join() === 'au,au2,geteilt' && (!l.includes('gehalt') || l.at(-1) === 'gehalt'), l); }
ok('A: auch über zwei Textstücke getrennt wird das lange Wort gefunden', suche('Krankschreibung').includes('geteilt') && suche('Lohnzettel').includes('lohn2'), suche('Lohnzettel'));
ok('A: „AU“ trifft nie „Auto“', !suche('AU').includes('auto'), suche('AU'));
ok('A: „AU“ neben „HU“ ist die Abgasuntersuchung, keine Krankschreibung; „HU/AU“ und „TÜV“ finden den Prüfbericht', !suche('AU').includes('huau') && !suche('Krankschreibung').includes('huau') && suche('HU/AU').includes('huau') && suche('TÜV').includes('huau'), [suche('AU'), suche('HU/AU'), suche('TÜV')]);
ok('A: „Lohnzettel“ findet die Gehaltsabrechnung', suche('Lohnzettel')[0] === 'gehalt', suche('Lohnzettel'));
ok('A: „Fahrzeugschein“ findet Teil I, nie Teil II', suche('Fahrzeugschein').join() === 'zb1', suche('Fahrzeugschein'));
ok('A: „TÜV-Bericht 03.09.2026“: das Datum zählt weiter', suche('TÜV-Bericht 03.09.2026').join() === 'tuev' && !suche('TÜV-Bericht 04.09.2026').length, suche('TÜV-Bericht 03.09.2026'));
ok('A: Füllwörter zählen nicht („bitte zeige mir den Mietvertrag“)', suche('bitte zeige mir den Mietvertrag').length === 2, suche('bitte zeige mir den Mietvertrag'));
ok('A: „Unterlagen Bäckerei“: „Unterlagen“ muss nicht dastehen', suche('Unterlagen Bäckerei').join() === 'kunde', suche('Unterlagen Bäckerei'));
ok('A: nur Füllwörter: sie werden gesucht wie vorher', SA.anfrage('und').length === 1 && suche('und').includes('kunde'), suche('und'));
ok('A: der Name geht vor viele beiläufige Stellen', suche('Mietvertrag').join() === 'miete,viel', suche('Mietvertrag'));
ok('A: Nummern bleiben genau, jedes Wort muss dastehen', suche('KD-4711').join() === 'kunde' && !suche('KD-4711 Schmidt').length, suche('KD-4711'));
{ const A = globalThis.__WFP_ALLTAG; globalThis.__WFP_ALLTAG = null; const t = SA.anfrage('ich suche KD-4711'); globalThis.__WFP_ALLTAG = A; ok('A: ohne die Liste sucht suche.js wie vorher Wort für Wort (andere Apps kopieren sie einzeln)', t.length === 3 && t.every(x => x.k && !x.alltag), t); }

{ const A = globalThis.__WFP_ALLTAG, weg = []; for (const f of A.GRUPPEN.flatMap(g => [...g.art, ...g.sonst])) for (const v of [f, f.toUpperCase(), f + 'en', f.normalize('NFD'), f.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'), 'Folge' + f, f.split(' ').map(w => w + 'er').join(' '), f.replace(' ', '-')])
  for (const s of [v, 'Text davor ' + v + ' und danach', 'Auto' + v + 'haus']) for (const g of A.GRUPPEN) if (A.alltagsImText(A.norm(s), g.id) && !SA.trifft({ alltag: g.id }, SA.bereite(s))) weg.push(g.id + ': ' + s);
  ok('A: das schnelle Sieb verliert nichts, was die genaue Prüfung der Liste findet', !weg.length, weg.slice(0, 6)); }

const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' });
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
await ctx.route(/\/vendor\/sbkim\/03_embedding\.js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
const page = await ctx.newPage(); const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
const bereit = () => page.waitForFunction(() => window.__wfpdf && window.WFP && window.WFP.DB && document.readyState === 'complete', null, { timeout: 30000 });
const einlesen = (name, zeilen) => page.evaluate(async ([n, z]) => { const L = PDFLib, d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica); for (const s of z) { const p = d.addPage([595, 842]); s.forEach((t, i) => p.drawText(t, { x: 60, y: 760 - i * 24, size: 13, font: f })); } const r = await window.__wfpdf.importDateien([new File([await d.save()], n + '.pdf', { type: 'application/pdf' })], null, { still: true }); return r[0].id; }, [name, zeilen]);
const suchen = async q => { await page.fill('#bibSuche', q); await page.waitForTimeout(900); return page.evaluate(() => [...document.querySelectorAll('#dokGitter .dok:not([data-bedeutung]) .dok-name')].map(e => e.textContent)); };
const zustand = z => page.waitForFunction(x => document.getElementById('bedeutungLeiste').dataset.bedZustand === x && !window.__wfpdf.bedeutung.BED.einLauf, z, { timeout: 30000 });
const lage = () => page.evaluate(() => ({ passagen: window.__stub ? window.__stub.passagen : null, offen: window.__wfpdf.bedeutung.offeneEinordnen().map(d => d.name), pause: window.__wfpdf.bedeutung.BED.pause, still: (document.querySelector('#bedeutungLeiste[data-bed-still]') || {}).textContent || '' }));
try {
  await page.goto(URL0); await bereit();
  const au = await einlesen('Scan 0042', [['Arbeitsunfähigkeitsbescheinigung', 'Erstbescheinigung vom 02.02.2026']]);
  await einlesen('Gehaltsabrechnung Maerz', [['Abrechnung der Bezuege'], ['Krankschreibung liegt vor'], ['Krankschreibung liegt vor'], ['Krankschreibung liegt vor']]);
  let l = await suchen('ich suche meine Krankschreibungen');
  ok('B: „ich suche meine Krankschreibungen“ zeigt die AU zuerst, die Gehaltsabrechnung dahinter', l.join() === 'Scan 0042,Gehaltsabrechnung Maerz', l);
  ok('C: Bedeutung aus: unter den Treffern steht das Angebot', await page.isVisible('[data-bed-angebot] [data-bed-angebot-an]'));
  l = await suchen('Quittung'); ok('C: auch ohne Treffer, und bei jeder Suche wieder', !l.length && await page.isVisible('[data-bed-angebot]'), l);
  await page.click('[data-bed-angebot-an]'); ok('C: ein Tipp zeigt den Dialog, geladen ist noch nichts; er sagt, dass neue Dokumente von selbst dazukommen', await page.isVisible('.dlg [data-bed-laden]') && await page.isVisible('.dlg [data-bed-dauerhaft]') && await page.evaluate(() => !window.SbkimEmbedding)); await page.click('.dlg [data-x]');
  await suchen('ich suche meine Krankschreibungen'); await page.evaluate(i => document.querySelector(`.dok[data-id="${i}"] [data-auf]`).click(), au); await page.waitForSelector('#sc-ed.on');
  ok('B: im Editor ist „Arbeitsunfähigkeitsbescheinigung“ markiert', await page.waitForFunction(() => { const f = document.querySelector('.fund'); return !!f && parseFloat(f.style.top) < 12; }, null, { timeout: 8000 }).then(() => true, () => false));
  await page.click('#edZurueck'); await page.waitForSelector('#sc-bib.on'); await page.waitForTimeout(500); await page.reload(); await bereit(); await page.waitForTimeout(800);
  ok('C: ausgeschaltet startet beim Öffnen nichts', await page.evaluate(() => !window.SbkimEmbedding && document.getElementById('bedeutungLeiste').dataset.bedZustand === 'aus'));

  await suchen('Quittung'); await page.click('[data-bed-angebot-an]'); await page.click('.dlg [data-bed-laden]'); await zustand('bereit');
  ok('D: eingeschaltet: beide eingeordnet, das Angebot ist weg', !(await lage()).offen.length && !(await page.$('[data-bed-angebot]')), await lage());
  await page.fill('#bibSuche', ''); const vor = (await lage()).passagen;
  await page.evaluate(async i => { await window.WFP.dokSetzen(window.__wfpdf.S, window.WFP.DB, i, d => { d.fields = [{ id: 'f', type: 'text', page: 0, x: 1, y: 1, w: 9, h: 3, label: 'Notiz', value: 'Kopie an die Kasse', geprueft: true }]; d.updatedAt = '2099-01-01T00:00:00.000Z'; }); }, au);
  ok('D: ein geändertes Dokument zählt als noch nicht einbezogen', (await lage()).offen.join() === 'Scan 0042', await lage());
  await page.evaluate(() => window.__wfpdf.bedeutung.nachordnen()); await zustand('bereit');
  ok('D: … und wird still neu eingeordnet, nur dieses', !(await lage()).offen.length && (await lage()).passagen > vor && (await lage()).passagen <= vor + 3, [vor, await lage()]);

  await page.evaluate(() => { window.__frei = null; window.WFP.mitRuhe(() => new Promise(r => { window.__frei = r; })); });
  await einlesen('Neu 1', [['Ein neues Blatt']]); await page.waitForTimeout(1200); const p0 = await lage();
  ok('D: solange etwas anderes läuft (Sicherung, Einlesen), macht das Einordnen Pause und sagt es', p0.offen.join() === 'Neu 1' && p0.pause && /Pause/.test(p0.still), p0);
  await page.evaluate(() => window.__frei()); await page.waitForFunction(() => !window.__wfpdf.bedeutung.offeneEinordnen().length, null, { timeout: 15000 }).catch(() => {});
  ok('D: danach geht es von selbst weiter', !(await lage()).offen.length, await lage());

  // Pause der Hülle: true hält an, ein Fehler in ihrer Funktion nicht
  await page.evaluate(() => { window.WFPEinordnenPause = () => true; }); await einlesen('Neu 1b', [['Blatt eins b']]); await page.waitForTimeout(900); const p1 = await lage();
  await page.evaluate(() => { window.WFPEinordnenPause = () => { throw Error('x'); }; }); await page.waitForFunction(() => !window.__wfpdf.bedeutung.offeneEinordnen().length, null, { timeout: 15000 }).catch(() => {});
  ok('D: window.WFPEinordnenPause der Hülle hält an; ein Fehler darin nicht', p1.offen.join() === 'Neu 1b' && !!p1.pause && !(await lage()).offen.length, [p1, await lage()]);
  // Die Trefferliste springt nicht: dieselben Karten bleiben stehen, solange sich die Reihenfolge nicht ändert, und solange ein Finger unten ist
  await einlesen('Vertrag alt', [['Wir moechten den Vertrag beenden.']]); await zustand('bereit'); await suchen('Kündigung'); await page.waitForSelector('#dokGitter [data-bedeutung]', { timeout: 8000 });
  const merke = () => page.evaluate(() => { document.querySelector('#dokGitter .dok').__alt = true; }), steht = () => page.evaluate(() => !!document.querySelector('#dokGitter .dok').__alt);
  const anlegen = (id, text) => page.evaluate(async ([i, t]) => { const w = window.__wfpdf, v = w.S.docs.find(d => d.name === 'Vertrag alt'), d = Object.assign({}, v, { id: i, name: i, updatedAt: new Date().toISOString() }), DB = window.WFP.DB; await DB.putFile(i, await DB.getFile(v.id)); await DB.put('docs', d); await DB.put('texte', { id: i, v: 1, seiten: [[[t, 10, 10, 50, 2]]] }); w.S.docs.push(d); w.bedeutung.nachordnen(); }, [id, text]);
  const nachgezogen = () => page.waitForFunction(() => !window.__wfpdf.bedeutung.offeneEinordnen().length && !window.__wfpdf.bedeutung.BED.einLauf, null, { timeout: 15000 }).then(() => page.waitForTimeout(500));
  await merke(); await anlegen('Fremdes Blatt', 'Rechnung, Betrag zahlbar'); await nachgezogen();
  ok('D: ein neues Dokument ohne Einfluss auf die Reihenfolge zeichnet die Liste nicht neu', await steht());
  await page.mouse.move(5, 500); await page.mouse.down(); await anlegen('Vertrag neu', 'Kündigung: Vertrag beenden'); await nachgezogen(); const unten = await steht(); await page.mouse.up();
  const kam = await page.waitForFunction(() => [...document.querySelectorAll('#dokGitter .dok-name')].some(e => e.textContent === 'Vertrag neu'), null, { timeout: 5000 }).then(() => true, () => false);
  ok('D: ein neuer Treffer kommt dazu, aber erst, wenn keine Taste und kein Finger unten ist', unten && kam, [unten, kam]);
  // Modell aus dem Vorrat verschwunden: nichts lädt von selbst, die Suche bietet es an
  const netz = []; page.on('request', q => { if (!q.url().startsWith(URL0) && !/^(data|blob):/.test(q.url())) netz.push(q.url()); });
  await page.evaluate(() => caches.delete('transformers-cache')); await page.reload(); await bereit(); await page.waitForTimeout(1200); await suchen('Quittung');
  const ohneM = await page.evaluate(() => ({ modul: !!window.SbkimEmbedding, z: document.getElementById('bedeutungLeiste').dataset.bedZustand, an: window.__wfpdf.EINST.bedeutung, angebot: !!document.querySelector('[data-bed-angebot]') }));
  ok('D: liegt das Modell nicht mehr auf dem Gerät, lädt beim Öffnen nichts; die Suche bietet es wieder an', !ohneM.modul && ohneM.z === 'aus' && ohneM.an && ohneM.angebot && !netz.length, [ohneM, netz]);
  await page.click('[data-bed-angebot-an]'); await page.click('.dlg [data-bed-laden]'); await zustand('bereit'); await page.fill('#bibSuche', '');

  const m = await page.evaluate(() => window.__wfpdf.S.docs.length);
  await page.evaluate(() => { window.__wfpdf.EINST.bedAngehalten = true; window.__wfpdf.einstSpeichern(); }); await page.reload(); await bereit(); await zustand('bereit');
  await einlesen('Neu 2', [['Noch ein Blatt']]); await suchen('Quittung');
  const satz = await page.waitForSelector('[data-bed-nochnicht]', { timeout: 8000 }).then(e => e.textContent(), () => '');
  ok('D: angehalten sagt das Ergebnis ehrlich „1 von n Dokumenten noch nicht einbezogen“', new RegExp('1 von ' + (m + 1) + ' Dokumenten noch nicht einbezogen').test(satz), satz);
  const fehlt = await page.evaluate(() => { const T = window.WFP.SPRACH_TEXTE, aus = []; for (const l of ['en', 'ru', 'ar']) for (const s of ['Gesucht wurde nur nach den Wörtern.', '🧠 Auch nach Bedeutung suchen …', '{} von {} Dokumenten noch nicht einbezogen.', 'Einordnen macht Pause, bis das andere fertig ist.', 'Danach werden neue Dokumente von selbst eingeordnet, still im Hintergrund. „Abbrechen“ hält das an.']) if (!T[l][s]) aus.push(l + ': ' + s); return aus; });
  ok('die neuen Sätze stehen in EN, RU und AR', !fehlt.length, fehlt);
  // E  Große Bibliothek: erst 40 Karten, der Rest in Stücken, am Ende dasselbe wie in einem Zug
  await page.evaluate(async () => { const v = window.__wfpdf.S.docs.find(d => d.name === 'Neu 2'), DB = window.WFP.DB, b = await DB.getFile(v.id); for (let i = 0; i < 150; i++) { const id = 'viele' + i; await DB.put('docs', Object.assign({}, v, { id, name: 'Blatt ' + i })); await DB.put('texte', { id, v: 1, seiten: [[['Blatt ' + i, 10, 10, 20, 2]]] }); if (i === 149) await DB.putFile(id, b); } });
  await page.addInitScript(() => { window.__stufen = []; new MutationObserver(() => { const g = document.getElementById('dokGitter'); if (g) window.__stufen.push([g.querySelectorAll('.dok').length, g.dataset.kartenOffen || '']); }).observe(document, { childList: true, subtree: true }); });
  await page.reload(); await bereit(); await page.waitForFunction(() => document.querySelectorAll('#dokGitter .dok').length > 150 && !document.getElementById('dokGitter').dataset.kartenOffen, null, { timeout: 20000 }).catch(() => {});
  const e = await page.evaluate(() => { const st = window.__stufen.filter(x => x[0]), ids = [...document.querySelectorAll('#dokGitter .dok')].map(x => x.dataset.id); return { erste: st[0], stufen: new Set(st.map(x => x[0])).size, gleich: ids.join() === window.__wfpdf.S.sicht.map(d => d.id).join(), n: ids.length, rest: !!document.querySelector('[data-karten-rest]') }; });
  ok('E: große Bibliothek: erst 40 Karten mit Kennzeichen, der Rest in Stücken, am Ende alle in derselben Reihenfolge', e.erste[0] === 40 && Number(e.erste[1]) > 100 && e.stufen >= 4 && e.gleich && !e.rest, e);
  const reihen = await page.evaluate(async () => { const fertig = async () => { for (let i = 0; i < 100 && document.getElementById('dokGitter').dataset.kartenOffen; i++) await new Promise(r => setTimeout(r, 50)); return [...document.querySelectorAll('#dokGitter .dok')].map(x => x.dataset.id); }, z = window.__wfpdf.suche.zeichneBibliothek, normal = await fertig();
    window.WFPListeUmgedreht = () => true; z(); const erste = document.querySelector('#dokGitter .dok').dataset.id, um = await fertig(); window.WFPListeUmgedreht = () => { throw Error('x'); }; z(); const fehler = await fertig(); delete window.WFPListeUmgedreht; return { erste: erste === normal.at(-1), um: um.join() === normal.slice().reverse().join(), fehler: fehler.join() === normal.join() }; });
  ok('E: dreht die Hülle die Sortierung um (WFPListeUmgedreht), stimmen schon die ersten Karten; ein Fehler darin ändert nichts', reihen.erste && reihen.um && reihen.fehler, reihen);
  await page.evaluate(() => { document.querySelector('.dok[data-id="viele149"]').scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(200);
  const y = await page.evaluate(() => { const v = scrollY; window.__wfpdf.suche.zeichneBibliothek(); return [v, scrollY, !!document.querySelector('.dok[data-id="viele149"]')]; });
  ok('E: weit unten neu gezeichnet: die Seite springt nicht', y[0] > 500 && Math.abs(y[0] - y[1]) < 5 && y[2], y);
  await page.evaluate(() => { scrollTo(0, 0); window.__wfpdf.suche.zeichneBibliothek(); }); await page.waitForFunction(() => !document.getElementById('dokGitter').dataset.kartenOffen, null, { timeout: 10000 });
  await page.evaluate(() => document.querySelector('.dok[data-id="viele149"] [data-auf]').click());
  ok('E: auch eine nachgelegte Karte lässt sich öffnen', await page.waitForFunction(() => window.__wfpdf.S.doc && window.__wfpdf.S.doc.id === 'viele149', null, { timeout: 15000 }).then(() => true, () => false));
  ok('keine Skriptfehler', !fehler.length, fehler);
} catch (e) { ok('die Probe läuft durch', false, String(e).slice(0, 500)); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
