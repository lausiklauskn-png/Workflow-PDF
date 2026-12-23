/* Workfloh PDF — Wege ausschalten (1.2.15, Wunsch der Hüllen Familienakte und Private Akte): WFP.wegeAus = ['chrome', 'kiErkennen', 'chatgpt'].
   Ein genannter Weg steht nirgends mehr: kein Knopf, keine Hilfe, keine Meldung, kein Datenschutz, und er ist auch über den Code gesperrt. Alles erfunden.
   A · ohne Schalter ist alles wie immer (Gegenrichtung: jeder gesuchte Satz steht wirklich da)
   B · alle drei aus: jeder Dialog, jede Meldung, vier Sprachen
   C · einzeln aus: nur der genannte Weg fehlt
   D · über den Code nicht aufrufbar, nichts geht hinaus
   E · bleibt beim Übersetzen kein Weg, steht ein ruhiger Satz da
   F · Impressum & Datenschutz
   WURZEL=<pfad> misst eine andere Kopie, NUR_TEIL=A…F nur Teile. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { PDFDocument } from 'pdf-lib';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TEIL = t => !process.env.NUR_TEIL || process.env.NUR_TEIL.includes(t);
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + (JSON.stringify(info) || '').slice(0, 600) : '')); } };
console.log('Workfloh PDF — Wege ausschalten');
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`, exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser; try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const doc = await PDFDocument.create(); doc.addPage([595, 842]).drawText('Bitte antworten Sie bis Freitag.', { x: 60, y: 700, size: 14 }); const B64 = Buffer.from(await doc.save()).toString('base64');
const ALLE = ['chrome', 'kiErkennen', 'chatgpt'];
// Woran man den Weg in der jeweiligen Sprache erkennt
const WORT = {
  chrome: { de: /Mit Chrome übersetzen|In Chrome öffnen|Mit Browser öffnen zum|an Google/, en: /Translate with Chrome|Open in Chrome|to Google/, ru: /Перевести с Chrome|Открыть в Chrome|в Google/, ar: /الترجمة عبر Chrome|فتح في Chrome|إلى Google/ },
  kiErkennen: { de: /Mit KI erkennen|KI-Erkennung|KI-Felderkennung|erkennen → mit KI|offline oder mit KI|Erkennen mit KI|gehen an die KI|erkennt die KI/, en: /Detect with AI|AI detection|AI field detection|or with AI|recognising with AI|go to the AI|AI also recognizes/, ru: /Найти с ИИ|поиск полей с ИИ|Поиск полей с ИИ|или с ИИ|распознаванием с ИИ|уйдут ИИ|ИИ распознаёт/, ar: /الاكتشاف بالذكاء|اكتشاف الحقول بالذكاء|أو بالذكاء الاصطناعي|التعرّف بالذكاء|تُرسل إلى الذكاء الاصطناعي|يتعرف الذكاء/ },
  chatgpt: { de: /ChatGPT/, en: /ChatGPT/, ru: /ChatGPT/, ar: /ChatGPT/ } };

async function app(aus, sprache = 'de', adresse = '') {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(({ aus, sprache }) => { if (aus) { window.WFP = window.WFP || {}; window.WFP.wegeAus = aus; } if (!localStorage.getItem('wfpdf_sprache_v1')) localStorage.setItem('wfpdf_sprache_v1', JSON.stringify({ lang: sprache })); window.__geteilt = 0;
    Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { window.__geteilt++; } }); Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true }); window.open = () => { window.__geteilt++; return null; }; }, { aus, sprache });
  const page = await ctx.newPage(), Z = { page, ctx, raus: 0, fehler: [] }; page.on('pageerror', e => Z.fehler.push(String(e)));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { if (/mistral|anthropic|openai|chatgpt/.test(r.request().url())) Z.raus++; r.abort(); });
  await page.goto(URL0 + adresse); await page.waitForFunction(() => window.__wfpdf && window.WFP && WFP.Scanner);
  Z.id = await page.evaluate(async b => { const w = window.__wfpdf; w.EINST.anbieter = 'mistral'; w.EINST.schluessel.mistral = 'test'; w.EINST.ueRueck = false; w.einstSpeichern();
    const f = n => new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: 'application/pdf' }); const [d, e] = await w.importDateien([f('Brief.pdf'), f('Zweiter.pdf')], 'Testordner Wege', { still: true }); window.__zwei = e.id; return d.id; }, B64);
  return Z;
}
/* Alles einsammeln, was die App zu den Wegen sagt: je Stelle der sichtbare Text samt Hinweisen beim Zeigen */
const sammeln = Z => Z.page.evaluate(async id => {
  const w = window.__wfpdf, warte = ms => new Promise(r => setTimeout(r, ms)), aus = {};
  const nimm = async (n, tun, ms = 350) => { document.getElementById('modals').innerHTML = ''; document.getElementById('toast').textContent = ''; try { tun(); } catch (e) { aus[n] = 'FEHLER ' + e; return; } await warte(ms);
    const k = [...document.querySelectorAll('.dlg, #toast')]; aus[n] = k.map(x => x.textContent + ' ' + [...x.querySelectorAll('[title]')].map(y => y.title).join(' ')).join(' '); };
  await nimm('Erkennen', () => { w.dlg.erkennenDialog([id]); });
  await nimm('Erkennen, mehrere', () => { w.dlg.erkennenDialog([id, window.__zwei]); });
  await nimm('Übersetzen', () => { w.dlg.uebersetzenDialog([id], false); });
  await nimm('Übersetzen aus der App', () => { w.dlg.uebersetzenDialog([id], false, { chromeTab: true }); });
  await nimm('Hilfe', () => { w.dlg.hilfe(); });
  await nimm('Einstellungen', () => { w.dlg.einstellungen(); });
  await w.oeffneDok(id); await nimm('Erkannter Text', () => { w.S.doc.pages.forEach(p => { p.text = ''; }); w.dlg.erkannterText(); });
  const d = w.S.doc; const alt = d.pruefung; d.pruefung = { stand: 'warnung', kern: 1, funde: [{ kennung: 'KI-ANWEISUNG', satz: 'Erfundener Fund', wo: 'Seite 1' }], herkunft: [], angaben: [] };
  await nimm('Prüfbericht', () => { w.eingang.pruefDialog(id); }, 1500); d.pruefung = alt; document.getElementById('edZurueck').click(); await warte(300);
  // Meldung nach einem Tempo-Limit des Anbieters: nannte Chrome als Ausweg
  document.getElementById('modals').innerHTML = ''; const kaputt = async () => { throw new Error('Zu viele Anfragen in kurzer Zeit (429, Tempo-Limit des Kontos).'); };
  await w.uebersetzeViele([id], 'de', 'en', kaputt, null, 'ki'); await warte(300); aus['Meldung Tempo-Limit'] = [...document.querySelectorAll('.dlg')].map(x => x.textContent).join(' ');
  document.getElementById('modals').innerHTML = '';
  const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 800); const b = await new Promise(r => c.toBlob(r, 'image/png'));
  w.dlg.scanStarten(); await warte(300); WFP.Scanner.hinzu([new File([b], 's.png', { type: 'image/png' })]);
  for (let k = 0; k < 60 && !document.querySelector('.scan [data-kopie]'); k++) { const r = [...document.querySelectorAll('.scan button')].find(y => /ergebnis/.test(JSON.stringify(y.dataset))); if (r) r.click(); await warte(200); }
  const s = document.querySelector('.scan'); aus.Scanner = document.querySelector('.scan [data-kopie]') ? s.textContent + ' ' + [...s.querySelectorAll('[title]')].map(y => y.title).join(' ') : 'FEHLER kein Ergebnis';
  return aus;
}, Z.id);
const WO = { chrome: ['Übersetzen', 'Übersetzen aus der App', 'Hilfe', 'Meldung Tempo-Limit'], kiErkennen: ['Erkennen', 'Erkennen, mehrere', 'Hilfe', 'Einstellungen', 'Erkannter Text', 'Prüfbericht'], chatgpt: ['Scanner'] };

try {
  if (TEIL('A')) {
    const Z = await app(null), t = await sammeln(Z);
    for (const w of ALLE) ok(`A: ohne Schalter: ${w} steht überall, wo es hingehört (${WO[w].length} Stellen)`, WO[w].every(n => WORT[w].de.test(t[n] || '')), WO[w].filter(n => !WORT[w].de.test(t[n] || '')).map(n => [n, (t[n] || '').slice(0, 200)]));
    ok('A: … und kein Wort von ausgeschalteten Wegen', !Object.values(t).some(x => /ausgeschaltet sind|kein Weg verfügbar/.test(x)));
    ok('A: keine Seitenfehler', !Z.fehler.length, Z.fehler); await Z.ctx.close();
  }
  if (TEIL('B')) for (const l of ['de', 'en', 'ru', 'ar']) {
    const Z = await app(ALLE, l), t = await sammeln(Z), funde = [];
    for (const w of ALLE) for (const [n, x] of Object.entries(t)) { const m = WORT[w][l].exec(x) || WORT[w].de.exec(x); if (m) funde.push([w, n, x.slice(Math.max(0, m.index - 40), m.index + 60)]); }
    ok(`B: ${l.toUpperCase()}: alle drei aus, keiner steht mehr irgendwo (${Object.keys(t).length} Stellen)`, !funde.length && !Object.values(t).some(x => !x.trim() || /^FEHLER/.test(x)), funde.length ? funde : Object.entries(t).filter(([, x]) => !x.trim() || /^FEHLER/.test(x)));
    if (l !== 'de') ok(`B: ${l.toUpperCase()}: die Ersatzsätze sind übersetzt`, !/Vor dem Übersetzen|Noch kein Text|KI mit eigenem Schlüssel|findet Linien|übersetzt die KI|Tippe die an|auch Wege vor|Später fortsetzen|in jede Richtung/.test(Object.values(t).join(' ')), Object.entries(t).filter(([, x]) => /Vor dem Übersetzen|Noch kein Text|KI mit eigenem Schlüssel|findet Linien|übersetzt die KI|Tippe die an|auch Wege vor|Später fortsetzen|in jede Richtung/.test(x)).map(x => x[0]));
    else ok('B: DE: das Übrige bleibt: offline erkennen, Übersetzen mit KI, Text erkennen im Scanner', /Ohne Internet erkennen/.test(t.Erkennen) && /Mit KI — /.test(t['Übersetzen']) && /Übersetzer im Browser/.test(t['Übersetzen']) && /Text erkennen/.test(t.Scanner) && /ausgeschaltet sind/.test(t.Hilfe) && /Später fortsetzen oder das Limit/.test(t['Meldung Tempo-Limit']), t);
    ok(`B: ${l.toUpperCase()}: keine Seitenfehler`, !Z.fehler.length, Z.fehler); await Z.ctx.close();
  }
  if (TEIL('C')) for (const w of ALLE) {
    const Z = await app([w]), t = await sammeln(Z), andere = ALLE.filter(x => x !== w);
    ok(`C: nur ${w} aus: dieser Weg fehlt, die anderen stehen noch da`, !Object.values(t).some(x => WORT[w].de.test(x)) && andere.every(a => WO[a].every(n => WORT[a].de.test(t[n] || ''))), [Object.entries(t).filter(([, x]) => WORT[w].de.test(x)).map(x => x[0]), andere.map(a => WO[a].filter(n => !WORT[a].de.test(t[n] || '')))]); await Z.ctx.close();
  }
  if (TEIL('D')) {
    const Z = await app(ALLE), { page } = Z;
    const e = await page.evaluate(async id => { const w = window.__wfpdf, U = WFP.Uebersetzung, aus = {}, f = async (n, tun) => { try { aus[n] = { gut: await tun() }; } catch (x) { aus[n] = { wirft: x.message }; } };
      await f('chrome', async () => { U.chromeUebersetzer('de', 'en', {}); return 'lief'; });
      await f('ki', () => WFP.Erkennung.kiAnfrage({ anbieter: 'mistral', schluessel: 'test' }, 'data:image/jpeg;base64,AAAA', 'x'));
      const d = await WFP.DB.get('docs', id), b = await WFP.DB.getFile(id); await f('erkenneDok', async () => { await w.erkenneDok(d, b, true, () => {}, null); return 'offline'; });
      aus.flaeche = !!document.getElementById('wfp-chrome'); return aus; }, Z.id);
    ok('D: der Chrome-Übersetzer lässt sich nicht erzeugen', /ausgeschaltet/.test(e.chrome.wirft || '') && !e.flaeche, e);
    ok('D: die KI-Anfrage mit Bild wirft, bevor etwas hinausgeht', /ausgeschaltet/.test(e.ki.wirft || '') && Z.raus === 0, [e, Z.raus]);
    ok('D: auch die Erkennung eines Dokuments mit KI schickt nichts', Z.raus === 0, [e.erkenneDok, Z.raus]);
    await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 800); const b = await new Promise(r => c.toBlob(r, 'image/png')); window.__wfpdf.dlg.scanStarten(); await new Promise(r => setTimeout(r, 300)); await WFP.Scanner.hinzu([new File([b], 's.png', { type: 'image/png' })]); });
    await page.waitForFunction(() => WFP.Scanner.zustand() && WFP.Scanner.zustand().seiten.length === 1, null, { timeout: 15000 });
    const g = await page.evaluate(async () => { const s = WFP.Scanner.zustand().seiten[0]; let w = ''; try { await WFP.Scanner.zuChatGPT(s); } catch (x) { w = x.message; } await new Promise(r => setTimeout(r, 300)); return [window.__geteilt, w, document.getElementById('toast').textContent]; });
    ok('D: „zu ChatGPT“ teilt nichts und öffnet nichts', g[0] === 0 && /ausgeschaltet/.test(g[2]), g);
    await page.goto(URL0 + '?ue=' + Z.id + '&von=de&nach=en&weg=chrome'); await page.waitForFunction(() => window.__wfpdf && window.__wfpdf.S.docs.length); await page.waitForTimeout(700);
    const a = await page.evaluate(() => [location.search, document.querySelectorAll('.dlg').length, document.getElementById('toast').textContent, !!document.querySelector('[data-zurueckband]')]);
    ok('D: eine alte Adresse „in Chrome übersetzen“ öffnet nichts und wird aufgeräumt', a[0] === '' && a[1] === 0 && /ausgeschaltet/.test(a[2]) && !a[3], a);
    ok('D: keine Seitenfehler', !Z.fehler.length, Z.fehler); await Z.ctx.close();
  }
  if (TEIL('E')) {
    const Z = await app(['chrome']), { page } = Z;
    const lage = (v, pflicht, art) => page.evaluate(async ({ v, pflicht, art, id }) => { const w = window.__wfpdf; document.getElementById('modals').innerHTML = ''; WFP.Uebersetzung.browserVerfuegbar = async () => v; WFP.kiMaskePflicht = pflicht;
      if (art === 'seiten') w.dlg.uebersetzenDialog([id], false); else w.dlg.rueckwegDialog(window.__ue); await new Promise(r => setTimeout(r, 400));
      return { satz: document.querySelector('.dlg [data-kein-weg]')?.textContent || '', knoepfe: [...document.querySelectorAll('.dlg [data-weg]')].filter(b => b.offsetParent).map(b => b.dataset.weg), schliessen: !!document.querySelector('.dlg [data-x]') }; }, { v, pflicht, art, id: Z.id });
    await page.evaluate(async id => { const w = window.__wfpdf; await w.uebersetzeViele([id], 'de', 'en', async t => t.map(x => '[en] ' + x), null, 'browser'); document.getElementById('modals').innerHTML = ''; window.__ue = w.S.docs.find(d => d.uebersetzung && d.uebersetzung.quelle === id).id; }, Z.id);
    for (const art of ['seiten', 'eintraege']) {
      const k = await lage('fehlt', true, art); ok(`E: ${art}: kein Weg übrig: ein ruhiger Satz mit Grund, keine toten Knöpfe, das Fenster lässt sich schließen`, /Zum Übersetzen ist gerade kein Weg verfügbar/.test(k.satz) && /Die Maske fehlt gerade/.test(k.satz) && !k.knoepfe.length && k.schliessen, k);
      const b = await lage('available', true, art); ok(`E: ${art}: kann es der Browser, steht der Satz nicht da`, !b.satz && b.knoepfe.includes('browser'), b);
      const m = await lage('fehlt', undefined, art); ok(`E: ${art}: geht es mit KI, steht der Satz nicht da`, !m.satz && m.knoepfe.includes('ki'), m);
    }
    await Z.ctx.close();
  }
  if (TEIL('F')) for (const [aus, name] of [[null, 'ohne Schalter'], [ALLE, 'alle drei aus'], [['chatgpt'], 'nur chatgpt aus']]) {
    const Z = await app(aus); await Z.ctx.newPage().then(async p => { await p.addInitScript(() => { window.WFP = undefined; }); await p.goto(URL0 + 'impressum.html'); const t = await p.evaluate(() => document.body.innerText);
      const da = { chrome: /Mit Chrome übersetzen/.test(t), kiErkennen: /KI-Felderkennung/.test(t), chatgpt: /ChatGPT/.test(t) }, soll = Object.fromEntries(ALLE.map(w => [w, !(aus || []).includes(w)]));
      ok(`F: Datenschutz, ${name}: genannt wird genau, was es gibt`, JSON.stringify(da) === JSON.stringify(soll), [da, soll]);
      ok(`F: Datenschutz, ${name}: kein Verweis ins Leere, die übrigen Abschnitte bleiben`, /unter 4\./.test(t) === soll.kiErkennen && /Drittland/.test(t) && /4a\. Übersetzung/.test(t) && /4b\. Scannen/.test(t) && /9\. Änderungen/.test(t), t.slice(0, 200)); });
    await Z.ctx.close();
  }
} catch (e) { ok('läuft durch', false, String(e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
