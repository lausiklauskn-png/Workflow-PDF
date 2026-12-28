/* KI-Richter im Mycel-Fenster (1.2.9, Datenschutz): keine Frage und kein Titel geht an eine KI — alles erfunden, jeder Abruf nach draußen ist abgefangen.
   Gestellt sind nur der Raum und die Antwort eines anderen Knotens; Modul 04 und das Fenster sind echt.
   A  der Schalter ist nicht zu sehen und lässt sich an der Quelle nicht einschalten, mit genau einem Grund (seit 1.2.13)
   B  fällt die Sperre der Quelle weg: auch eingeschaltet, mit Schlüssel, geht nichts hinaus  C  Antwortweg für andere Knoten (Modul 15)
   E  umgekehrt ohne unseren Riegel: die Quelle sperrt ohne Maske und ohne Namensliste, mit beidem geht nur Verdecktes hinaus
   D  derselbe Riegel, wenn die Suche nach Bedeutung Modul 04 lädt; der Vergleich selbst läuft weiter
   WURZEL=<Ordner> prüft einen anderen Stand · Gegenprobe: node tests/gegenprobe_ki-richter.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 700) : '')); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
let browser;
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const draussen = [], fehler = [];
async function seite() {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' }), page = await ctx.newPage(); page.setDefaultTimeout(20000); page.on('pageerror', e => fehler.push(String(e)));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { draussen.push(r.request().url() + ' ' + (r.request().postData() || '')); r.fulfill({ status: 500, body: '{}', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); return page;
}
const FRAGE = 'erfundene Frage nach dem Musterbescheid', TITEL = 'Erfundener Musterbescheid Musterstadt';
const page = await seite(); await page.waitForFunction(() => window.WFP_KNOTEN_BEREIT === true, null, { timeout: 40000 });
await page.evaluate(({ TITEL }) => { const r = window.SbkimRendezvous, karte = { nodeId: 'x'.repeat(16), nodeName: 'Erfundener Knoten', ageSec: 5, isRelated: true }; r.discover = async () => ({ ok: true, cards: [karte] }); r.rankCardsByQuery = c => c; r.askNode = async () => ({ ok: true, bestaetigt: true, tookMs: 5, results: [{ label: TITEL, score: 0.9 }, { label: 'Zweiter erfundener Titel', score: 0.8 }] }); window.SbkimRendezvousUI.show(); }, { TITEL });
await page.waitForSelector('#sbkim-rdv-q', { state: 'attached' });
const schalter = await page.evaluate(() => { const b = [...document.querySelectorAll('#sbkim-rdv-panel button')].find(b => /KI-Richter|AI judge/.test(b.textContent)); return { da: !!b, sichtbar: !!b && b.checkVisibility(), panel: document.getElementById('sbkim-rdv-q').checkVisibility(), versteckt: [...document.querySelectorAll('#sbkim-rdv-panel div')].filter(x => getComputedStyle(x).display === 'none' && x.querySelector(':scope > select + input[type=password]')).length }; });
ok('A: im Mycel-Fenster ist kein KI-Richter zu sehen', schalter.panel && !schalter.sichtbar && schalter.versteckt === 1, schalter);
await page.evaluate(FRAGE => { const q = document.getElementById('sbkim-rdv-q'); q.value = FRAGE; q.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('#sbkim-rdv-panel button')].find(b => /Antwort holen|Get answer|Fetch/.test(b.textContent)).click(); }, FRAGE);
await page.waitForFunction(T => (document.getElementById('sbkim-rdv-out') || {}).textContent.includes(T), TITEL);
ok('A: Fragen und Antworten gehen ohne ihn', true);
const quelle = await page.evaluate(async () => { const s = [...document.querySelectorAll('#sbkim-rdv-panel button')].find(b => /KI-Richter|AI judge/.test(b.textContent)); s.click(); await new Promise(r => setTimeout(r, 200)); const zeile = s.parentElement.textContent; return { aus: window.SAGE_KI_RICHTER_AUS, grund: window.SbkimMatch.kiRichterSperre && window.SbkimMatch.kiRichterSperre(), titel: s.title, gruende: (zeile.match(/Gesperrt|Locked|abgeschaltet|switched off|ausgeschaltet/g) || []).length, antwort: /Gesperrt|gesperrt|ausgeschaltet|abgeschaltet/.test(document.getElementById('sbkim-rdv-out').textContent), an: !!s.parentElement.querySelector('select').options.length }; });
ok('A: schon die Quelle sperrt ihn: der Schalter geht nicht an', quelle.aus === true && quelle.grund === 'von dieser App abgeschaltet' && !quelle.an, quelle);
ok('A: … mit genau einem Grund, nichts doppelt, und kein Wort davon in der Antwort', quelle.gruende === 2 && /^(Gesperrt|Locked): /.test(quelle.titel) && !quelle.antwort, quelle);
// Die Sperre der Quelle fällt weg (Maske und Namen da, Schalter der App vergessen): dann hält der zweite Riegel. Wie früher: Schalter an, Schlüssel drin, Anbieter gewechselt
await page.evaluate(() => { window.SAGE_KI_RICHTER_AUS = false; window.SbkimPseudonym = { pseudonymize: (t, o) => ({ text: t, map: o.map }), rehydrate: t => t }; window.SAGE_KI_MASKE_NAMEN = ['Erika Beispielfrau']; });
const b = await page.evaluate(async () => { const p = document.getElementById('sbkim-rdv-panel'), s = [...p.querySelectorAll('button')].find(b => /KI-Richter|AI judge/.test(b.textContent)); if (!s) return null; s.click(); const row = s.parentElement, k = row.querySelector('input'), w = row.querySelector('select'); k.value = 'erfundener-schluessel-0815'; k.dispatchEvent(new Event('input', { bubbles: true })); const n = []; for (const o of [...w.options]) { w.value = o.value; w.dispatchEvent(new Event('change', { bubbles: true })); n.push(o.value); await new Promise(r => setTimeout(r, 400)); } return { anbieter: n, text: document.getElementById('sbkim-rdv-out').textContent, schluessel: k.value }; });
const ki = () => draussen.filter(u => /anthropic|openai|mistral|googleapis|openrouter|erfundene|Erfundene/.test(u));
ok('B: ohne die Sperre der Quelle, eingeschaltet und mit Schlüssel: nichts geht an eine KI', !!b && b.anbieter.length > 1 && !ki().length, { anbieter: b && b.anbieter, draussen: ki() });
ok('B: die Antwort des Knotens steht weiter da, der eingetragene Schlüssel bleibt', !!b && b.text.includes(TITEL) && b.schluessel === 'erfundener-schluessel-0815', b);
// Modul 04 unmittelbar und der Antwortweg für andere Knoten
const c = await page.evaluate(async ({ FRAGE, TITEL }) => { const m = window.SbkimMatch, k = 'erfundener-schluessel-0815', v = new Float32Array(384); v[0] = 1; const aus = {};
  window.SbkimEmbedding = window.SbkimEmbedding || { embedQuery: async () => v, embedPassage: async () => v }; m.setLocalCorpus([{ label: TITEL, text: TITEL, passageVec: v, anchorId: 'a' }]);
  aus.hybrid = await m.hybridMatch(FRAGE, [{ label: TITEL, text: TITEL }], { apiKey: k }).then(r => r.available, e => 'Fehler ' + e.message); aus.erklaeren = await m.explainMatchLLM({ score: 0.9, availableLanes: 1 }, k).then(r => r.available, e => 'Fehler ' + e.message);
  aus.lokal = await m.queryLocal(FRAGE, 3, {}).then(r => r.map(x => x.label), e => 'Fehler ' + e.message); aus.antwort = await m.queryLocalJudged(FRAGE, 3, { apiKey: k, provider: 'mistral' }).then(r => ({ judged: r.judged, namen: r.candidates.map(x => x.label) }), e => 'Fehler ' + e.message);
  return aus; }, { FRAGE, TITEL });
ok('C: der Antwortweg für andere Knoten urteilt nicht über die KI, liefert aber dieselbe Rangfolge', c.hybrid === false && c.erklaeren === false && c.antwort.judged === false && JSON.stringify(c.antwort.namen) === JSON.stringify(c.lokal) && c.lokal.length === 1 && !ki().length, { c, draussen: ki() });
// Die Suche nach Bedeutung lädt Modul 04 selbst, bevor der Knoten so weit ist
const p2 = await seite(); const d = await p2.evaluate(async FRAGE => { await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/sbkim/04_match.js?v=4'; s.onload = r; document.head.appendChild(s); }); const m = window.SbkimMatch, a = new Float32Array(384), b = new Float32Array(384); a[0] = b[0] = 1; const r = await m.hybridMatch(FRAGE, [{ label: 'x', text: 'x' }], { apiKey: 'erfunden' }).then(r => r.available, () => 'Fehler'); let w; try { w = m.match(a, b); } catch (e) { w = String(e); } return { r, w: typeof w === 'number' ? w : w && (w.score || w.cosine || w) }; }, FRAGE);
ok('D: auch wenn die Suche nach Bedeutung Modul 04 lädt, ist der Richter gesperrt', d.r === false && !ki().length, { d, draussen: ki() });
ok('D: … und der Vergleich nach Bedeutung rechnet', d.w === 1 || (typeof d.w === 'number' && d.w > 0.99), d.w);
// Ohne unseren Riegel: die Quelle allein. Die Maske ist ein Stellvertreter für Modul 25
await ctxOhne(); async function ctxOhne() {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' }), p = await ctx.newPage(); p.setDefaultTimeout(20000); const hinaus = [];
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { hinaus.push(r.request().url() + ' ' + (r.request().postData() || '')); r.fulfill({ status: 500, body: '{}', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }); }); await p.route(/richter-sperre\.js/, r => r.abort());
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.WFP_KNOTEN_BEREIT === true, null, { timeout: 40000 });
  const e = await p.evaluate(async () => { const m = window.SbkimMatch, aus = {}, frag = async () => { const r = await m.hybridMatch('Bescheid für Erika Beispielfrau', [{ label: 'Brief an Beispielfrau', text: 'Brief an Beispielfrau', cosine: 0.9 }], { apiKey: 'erfundener-schluessel-0815', provider: 'claude' }).catch(x => ({ available: 'Fehler', reason: x.message })); return [r.available, r.reason]; };
    aus.riegelWeg = window.SAGE_KI_RICHTER_AUS === undefined && !m.__richterAus; aus.ohneMaske = await frag();
    window.SbkimPseudonym = { pseudonymize: (t, o) => { const map = Object.assign({}, o.map); for (const v of [...o.values].sort((a, b) => b.length - a.length)) if (t.includes(v)) { let k = Object.keys(map).find(x => map[x] === v); if (!k) { k = '⟦NAME-' + (Object.keys(map).length + 1) + '⟧'; map[k] = v; } t = t.split(v).join(k); } return { text: t, map }; }, rehydrate: (t, m) => Object.keys(m).reduce((s, k) => s.split(k).join(m[k]), t) };
    aus.ohneNamen = await frag(); window.SAGE_KI_MASKE_NAMEN = []; aus.leereListe = await frag(); return aus; });
  const vorher = hinaus.filter(u => /anthropic|erfunden|Beispielfrau/.test(u)); ok('E: Kontrolle, unser Riegel ist hier wirklich weg', e.riegelWeg, e); ok('E: ohne Maske, ohne Namensliste und mit leerer Liste sperrt die Quelle, nichts geht hinaus', [e.ohneMaske, e.ohneNamen, e.leereListe].every(x => x[0] === false && /gesperrt/.test(x[1])) && /Maske/.test(e.ohneMaske[1]) && /Namensliste/.test(e.ohneNamen[1]) && !vorher.length, { e, vorher });
  await p.evaluate(async () => { window.SAGE_KI_MASKE_NAMEN = ['Erika Beispielfrau']; await window.SbkimMatch.hybridMatch('Bescheid für Erika Beispielfrau', [{ label: 'Brief an Beispielfrau', text: 'Brief an Beispielfrau', cosine: 0.9 }], { apiKey: 'erfundener-schluessel-0815', provider: 'claude' }).catch(() => 0); });
  const nachher = hinaus.filter(u => /anthropic/.test(u)); ok('E: Kontrolle, mit Maske und Namen geht etwas hinaus, aber kein Name', nachher.length > 0 && !nachher.some(u => /Erika|Beispielfrau/.test(u)), nachher.map(u => u.slice(0, 300)));
  // Steht in der Namensliste eine ganze Anschrift, sind auch Nachname und Ort allein verdeckt (Modul 04 seit 1.2.23)
  const ab = hinaus.length; await p.evaluate(async () => { window.SAGE_KI_MASKE_NAMEN = ['Musterling/Beispielhaus, Erfundener Weg 12, 01234 (Beispielstadt), IBAN DE00 0000']; const x = 'Herr Musterling aus Beispielstadt, IBAN fehlt'; await window.SbkimMatch.hybridMatch('Bescheid an Musterling', [{ label: x, text: x, cosine: 0.9 }], { apiKey: 'erfundener-schluessel-0815', provider: 'claude' }).catch(() => 0); });
  const dann = hinaus.slice(ab).filter(u => /anthropic/.test(u)); ok('E: aus einer Anschrift mit Ziffern sind auch Nachname und Ort einzeln verdeckt, „IBAN“ nicht', dann.length > 0 && !dann.some(u => /Musterling|Beispielstadt/.test(u)) && dann.some(u => /IBAN fehlt/.test(u)), dann.map(u => u.slice(0, 700)));
}
{ const alle = ['index.html', ...fs.readdirSync(path.join(WURZEL, 'assets')).filter(f => f.endsWith('.js')).map(f => 'assets/' + f)]; const setzt = alle.filter(f => /SAGE_KI_MASKE_AUS/.test(fs.readFileSync(path.join(WURZEL, f), 'utf8'))); ok('Diese App schaltet die Maske nie ab (SAGE_KI_MASKE_AUS ist für Apps ohne persönliche Inhalte)', !setzt.length, setzt); }
ok('keine Skriptfehler', !fehler.length, fehler);
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
