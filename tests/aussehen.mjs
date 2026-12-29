/* Workfloh PDF — neues Aussehen der Fenster (1.2.26): alle Kern-Fenster, Mycel und Siegel. Ausgenommen: Einstellungen, Sicherung, Sprache (die baut die Pro-App selbst um). Alles erfunden.
   Je Fenster gemessen bei 360 × 740 und 1333 × 745, in vier Sprachen (Arabisch gespiegelt), mit Schrift 130 % (Mycel auch 200 %):
     Schließen steht oben am Ende der Zeile und ist erreichbar · die Knöpfe unten sind zu sehen · nichts läuft seitlich hinaus · jede Schrift hat Kontrast 4,5 (gesperrte Knöpfe auch)
     · Tippflächen mindestens 24 px, einzeilige Knöpfe höchstens 44 px. Dazu: ✕ tut dasselbe wie „Abbrechen“, ⓘ zeigt den Erklärtext, wichtige Sätze stehen NICHT dahinter.
   WURZEL=<Kopie> · NUR_TEIL=A|B, NUR_FENSTER='Teilen|Unterschrift'. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0; const ok = (n, c, i) => { if (c) { gruen++; console.log('  ✓ ' + n); } else { rot++; console.log('  ✗ ROT: ' + n + (i === undefined ? '' : ' → ' + JSON.stringify(i).slice(0, 900))); } };
console.log('Workfloh PDF — neues Aussehen der Fenster');
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser; try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const fehler = [];
/* Arbeiten, die warten, laufen in der Seite; gewartet wird von außen auf ihr Ende. In einem langen evaluate räumt Chromium das Versprechen manchmal weg, und Playwright
   macht daraus „Execution context was destroyed, most likely because of a navigation.“, obwohl keine Seite neu lädt (CI 2026-12-29). */
async function tu(p, f) {
  await p.evaluate(q => { const l = window.__tu = { ende: false, fehler: '' }; l.arbeit = Promise.resolve().then(() => (0, eval)('(' + q + ')')()).then(() => { l.ende = true; }, e => { l.fehler = String(e && e.stack || e); l.ende = true; }); }, String(f));
  await p.waitForFunction(() => window.__tu.ende, null, { timeout: 30000 }); const fehler = await p.evaluate(() => window.__tu.fehler); if (fehler) throw new Error(fehler);
}
async function seite(breite, lang = 'de', schrift = 100) {
  const handy = breite < 600, c = await browser.newContext({ viewport: { width: breite, height: handy ? 740 : 745 }, hasTouch: handy, isMobile: handy, serviceWorkers: 'block' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await c.addInitScript(([l, s]) => { if (l !== 'de') localStorage.setItem('wfpdf_sprache_v1', JSON.stringify({ lang: l })); document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = s + '%';
    // 200 % mit breiter Schrift, wie auf fremden Geräten: Der Titel im Mycel wird dann vierzeilig (CI 2026-12-29)
    if (s === 200) document.body.style.setProperty('font-family', '"DejaVu Sans", sans-serif', 'important'); }); }, [lang, schrift]);
  const p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => fehler.push(String(e))); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.__wfpdf && window.WFP_KNOTEN_BEREIT && window.PDFLib, null, { timeout: 40000 });
  await tu(p, async () => { for (const n of ['Erfundener Antrag', 'Erfundener Brief']) { const d = await PDFLib.PDFDocument.create(), f = await d.embedFont('Helvetica'); d.addPage([595, 842]).drawText(n, { x: 60, y: 760, size: 18, font: f }); await window.__wfpdf.importDateien([new File([await d.save()], n + '.pdf', { type: 'application/pdf' })], null, { still: true }); } }); return p;
}
const zu = p => p.evaluate(() => { document.querySelectorAll('.dlg-grund').forEach(e => e.remove()); document.querySelectorAll('dialog[open]').forEach(d => d.close()); const m = document.getElementById('sbkim-siegel-modal'); if (m && m.checkVisibility()) m.querySelector('[role="dialog"] button[aria-label], #sbkim-siegel-modal-title + button').click(); const r = document.getElementById('sbkim-rdv-panel'); if (r) r.style.display = 'none'; });
const DLG = '#modals .dlg-grund:last-child .dlg', FENSTER = {
  'Übersetzen (Start)': [DLG, () => document.getElementById('btnUebersetzen').click(), '.fe-zu', '.fe-fuss'],
  'Übersetzen': [DLG, () => { window.__wfpdf.dlg.uebersetzenDialog(window.__wfpdf.S.docs.map(d => d.id), true); }, '.fe-zu', '.fe-fuss'],
  'Felder erkennen': [DLG, () => { window.__wfpdf.dlg.erkennenDialog(window.__wfpdf.S.docs.map(d => d.id)); }, '.fe-zu', '.fe-fuss'],
  'Einträge ins Original': [DLG, async () => { const W = window.__wfpdf, [q, u] = W.S.docs; for (const [d, x] of [[u, { von: 'de', nach: 'ru', quelle: q.id, weg: 'ki', am: '2026-12-01' }]]) { d.uebersetzung = x; await window.WFP.DB.put('docs', d); } await W.dlg.rueckwegDialog(u.id); delete u.uebersetzung; await window.WFP.DB.put('docs', u); }, '.fe-zu', '.fe-fuss'],
  'So geht\'s': [DLG, () => document.getElementById('btnHilfe').click(), '.fe-zu', '.fe-fuss'],
  // Die übrigen Fenster
  'Rückfrage': [DLG, () => { window.__wfpdf.dlg.loeschen(window.__wfpdf.S.docs[0].id); }, '.fe-zu', '.fe-fuss'],
  'Eingabe': [DLG, () => { window.__wfpdf.dlg.neuerOrdner(); }, '.fe-zu', '.fe-fuss'],
  'Teilen': [DLG, () => { navigator.canShare = () => true; navigator.share = async () => { throw new DOMException('Probe', 'NotAllowedError'); }; return window.__wfpdf.dlg.teilenDocs(window.__wfpdf.S.docs.map(d => d.id)); }, '.fe-zu', '.fe-fuss'],
  'PDF ausgeben': [DLG, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); W.dlg.exportDialog(); }, '.fe-zu', '.fe-fuss'],
  'Ordner ausgeben': [DLG, () => { const W = window.__wfpdf; W.S.docs.forEach(d => { d.folderId = 'ord'; }); W.dlg.ordnerAusgabe({ id: 'ord', name: 'Erfundener Ordner' }); W.S.docs.forEach(d => { d.folderId = null; }); }, '.fe-zu', '.fe-fuss'],
  'Verschieben': [DLG, () => { const W = window.__wfpdf; if (!W.S.ordner.length) W.S.ordner.push({ id: 'a', name: 'Erfundene Rechnungen' }); W.dlg.verschieben(W.S.docs[0].id); }, '.fe-zu', '.fe-fuss'],
  'Prüfbericht': [DLG, async () => { const W = window.__wfpdf, d = W.S.docs[0]; d.pruefung = { stand: 'warnung', kern: 0, zeit: '2026-12-01T10:00:00Z', funde: [{ kennung: 'PDF-VERSTECKTER-TEXT', satz: 'Auf Seite 1 steht Text, den man nicht sieht (erfunden).' }], hinweise: ['Seitentext gelesen'], angaben: [{ kennung: 'METADATEN', satz: 'Erstellt mit: Erfundenes Programm' }], herkunft: [{ kennung: 'PDF-HERKUNFT', satz: 'Erstellt mit einem erfundenen Werkzeug.', daten: [['Werkzeug', 'Erfunden 1.0']] }] };
    if (W.S.doc && W.S.doc.id === d.id) W.S.doc.pruefung = d.pruefung; await window.WFP.DB.put('docs', d); await W.dlg.pruefDialog(d.id); }, '.fe-zu', '.fe-fuss'],
  'Suche nach Bedeutung': [DLG, () => window.__wfpdf.dlg.bedeutungDialog(), '.fe-zu', '.fe-fuss'],
  'Bildbeschreibung': [DLG, () => document.querySelector('[data-bild-an]').click(), '.fe-zu', '.fe-fuss'],
  'Gespeichert': [DLG, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); await W.dlg.speichernDialog(); }, '.fe-zu', '.fe-fuss'],
  'Seite anhängen': [DLG, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); W.dlg.seiteDialog(); }, '.fe-zu', '.fe-fuss'],
  'Unterschrift': [DLG, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); W.dlg.unterschreiben({ page: 0, w: 40, h: 6, label: '' }); }, '.fe-zu', '.fe-fuss'],
  'Erkannter Text': [DLG, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); W.S.doc.pages[0].text = 'Erfundener Text'; W.dlg.erkannterText(); }, '.fe-zu', '.fe-fuss'],
  'Briefkopf': [DLG, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); document.getElementById('edBrief').click(); }, '.fe-zu', '.fe-fuss'],
  'Eigene Feldart': [DLG, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); W.dlg.vorlageMerken({ type: 'text', label: 'Erfunden', w: 20, h: 3, page: 0 }); }, '.fe-zu', '.fe-fuss'],
  'Installieren': [DLG, () => window.__wfpdf.dlg.installHinweis(), '.fe-zu', '.fe-fuss'],
  'Erklärvideo': [DLG, () => { window.__wfpdf.dlg.erklaervideo(); }, '.fe-zu', '.fe-fuss'],
  'Stapel prüfen': [DLG, () => window.WFP.Stapel.oeffnen(), '[data-stapel-zu]', null],
  'Mycel': ['#sbkim-rdv-panel', () => window.SbkimRendezvousUI.show(), ':scope > div:first-child button:last-child', null],
  'Siegel': ['#sbkim-siegel-modal > [role="dialog"]', () => { document.getElementById('netzleiste').setAttribute('data-offen', '1'); document.querySelector('#siegel-platz button, #siegel-platz [role=button], #siegel-platz *').click(); }, '#sbkim-siegel-modal-title + button', null],
  'Siegel-Werkzeug': ['#sbkim-si-wizard', () => document.getElementById('sbkim-si-open').click(), '#sbwiz-close', null]
};
/* Alles an einem Fenster messen; leere Listen = gut */
const messen = (p, [wahl, , x, fuss]) => p.evaluate(([wahl, x, fuss]) => {
  const w = document.querySelector(wahl); if (!w || !w.checkVisibility()) return { offen: false };
  const R = e => e.getBoundingClientRect(), r = R(w), rtl = getComputedStyle(w).direction === 'rtl', kurz = e => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + ' „' + (e.textContent || e.placeholder || '').trim().slice(0, 34) + '“', sicht = e => e.checkVisibility() && R(e).width > 0;
  const k = w.querySelector(x), kr = R(k), oben = document.elementFromPoint(kr.left + kr.width / 2, kr.top + kr.height / 2);
  const farbe = s => { const m = /rgba?\(([^)]+)\)/.exec(s), v = m ? m[1].split(',').map(Number) : [0, 0, 0, 0]; return [v[0], v[1], v[2], v[3] === undefined ? 1 : v[3]]; }, mix = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])), hell = c => { const f = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const grund = e => { const s = []; for (let n = e; n; n = n.parentElement) { const f = farbe(getComputedStyle(n).backgroundColor); s.push(f); if (f[3] === 1 || n === w) break; } return s.reverse().reduce((u, f) => mix(f, u), [255, 255, 255]); }, deck = e => { let d = 1; for (let n = e; n && n !== w; n = n.parentElement) d *= +getComputedStyle(n).opacity; return d; };
  const hoechst = 44 * Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 20.8);   // über 130 % Schrift wächst der Knopf mit
  const blass = [], raus = [], klein = [], gross = [];
  for (const e of w.querySelectorAll('*')) { if (!sicht(e) || e.closest('svg')) continue; const er = R(e);
    if (er.right > r.right + 1 || er.left < r.left - 1) raus.push(kurz(e)); const feld = e.matches('input:not([type=checkbox]),textarea,select');
    if (feld || [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const g = grund(e), f = farbe(getComputedStyle(e).color); f[3] *= deck(e); const a = hell(mix(f, g)), b = hell(g), v = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (v < 4.5) blass.push([kurz(e), +v.toFixed(2)]); }
    if (e.matches('button,select,summary,input:not([type=checkbox])')) { if (Math.min(er.width, er.height) < 23.5) klein.push([kurz(e), Math.round(er.width), Math.round(er.height)]); const zeile = parseFloat(getComputedStyle(e).lineHeight) || 18, t = document.createRange(); t.selectNodeContents(e); const zeilen = new Set([...t.getClientRects()].map(q => Math.round(q.bottom / zeile))).size; if (e.matches('button:not(.wahl)') && er.height > hoechst && er.height > zeilen * zeile + 18) gross.push([kurz(e), Math.round(er.height)]); } }
  const f = fuss && w.querySelector(fuss), fr = f && R(f), ende = rtl ? kr.left - r.left : r.right - kr.right;
  return { offen: true, rtl, imBild: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, schliessen: kr.top - r.top < 40 && ende >= 0 && ende < 40 && !!oben && (oben === k || k.contains(oben)), lage: [Math.round(kr.top - r.top), Math.round(ende)], fuss: !f || (fr.bottom <= innerHeight + 1 && fr.bottom <= r.bottom + 1 && f.textContent.trim().length > 0),
    quer: w.scrollWidth > w.clientWidth + 1 || [...w.querySelectorAll('.fe-rumpf')].some(e => e.scrollWidth > e.clientWidth + 1), hell: hell(farbe(getComputedStyle(w).backgroundColor).slice(0, 3)) > 0.9, blass: blass.slice(0, 6), raus: raus.slice(0, 6), klein: klein.slice(0, 6), gross: gross.slice(0, 6) };
}, [wahl, x, fuss]);
const teil = async (n, f) => { if (process.env.NUR_TEIL && !process.env.NUR_TEIL.includes(n)) return; try { await f(); } catch (e) { ok(n + ': der Abschnitt läuft durch', false, String(e).slice(0, 500)); } };

await teil('A', async () => {
  const lagen = [[360, 'de', 100], [1333, 'de', 100], [360, 'en', 100], [360, 'ru', 100], [360, 'ar', 100], [1333, 'ar', 100], [360, 'de', 130], [1333, 'ru', 130], [360, 'de', 200]], alle = new Map();
  const eine = async ([b, l, s]) => { const p = await seite(b, l, s), wo = b + ' px ' + l.toUpperCase() + (s === 100 ? '' : ' ' + s + ' %'); for (const [n, f] of Object.entries(FENSTER)) { if (process.env.NUR_FENSTER && !process.env.NUR_FENSTER.split('|').includes(n)) continue; if (s === 200 && n !== 'Mycel') continue; if (n !== 'Siegel-Werkzeug') await zu(p); await tu(p, f[1]); await p.waitForTimeout(450); if (!alle.has(n)) alle.set(n, []); alle.get(n).push([wo, l, await messen(p, f)]); } await p.context().close(); };
  const rest = lagen.slice(); await Promise.all([0, 1, 2].map(async () => { while (rest.length) await eine(rest.shift()); }));
  for (const [n, l] of alle) { const schlecht = f => l.filter(([, , m]) => !f(m)).map(([wo, , m]) => [wo, m]);
    const zeile = (satz, f, nur) => { const x = schlecht(f); ok('A: ' + n + ': ' + satz, l.length === lagen.length - (n === 'Mycel' ? 0 : 1) && !x.length, x.map(([wo, m]) => [wo, nur ? nur(m) : m])); };
    zeile('offen, hell und ganz im Bild', m => m.offen && m.imBild && m.hell); zeile('Schließen steht oben am Zeilenende und ist frei', m => m.schliessen, m => m.lage);
    zeile('nichts läuft seitlich hinaus' + (FENSTER[n][3] ? ', die Knöpfe unten sind zu sehen' : ''), m => m.offen && !m.quer && !m.raus.length && m.fuss, m => [m.raus, m.quer, m.fuss]); zeile('jede Schrift hat Kontrast 4,5', m => m.offen && !m.blass.length, m => m.blass);
    zeile('Tippflächen ab 24 px, Knöpfe nicht über 44 px', m => m.offen && !m.klein.length && !m.gross.length, m => [m.klein, m.gross]); ok('A: ' + n + ': Arabisch steht gespiegelt', l.filter(x => x[1] === 'ar').every(x => x[2].rtl === true) && l.filter(x => x[1] !== 'ar').every(x => x[2].rtl === false)); }
});

await teil('B', async () => {
  const p = await seite(360), auf = () => p.evaluate(() => document.querySelectorAll('#modals .dlg').length);
  await tu(p, FENSTER['Übersetzen'][1]); await p.waitForSelector('#modals .fe-i'); const vorher = await p.evaluate(() => [document.querySelector('.fe-info').checkVisibility(), document.querySelector('.fe-i').getAttribute('aria-expanded')]); await p.click('.fe-i');
  const nachher = await p.evaluate(() => [document.querySelector('.fe-info').checkVisibility(), document.querySelector('.fe-i').getAttribute('aria-expanded'), document.querySelector('.fe-info').textContent]); await p.click('.fe-i');
  ok('B: Übersetzen: der Erklärtext liegt hinter ⓘ, ein Tipp zeigt ihn, der zweite nimmt ihn weg', !vorher[0] && vorher[1] === 'false' && nachher[0] && nachher[1] === 'true' && /Seitenumbrüche bleiben/.test(nachher[2]) && /Formular zum Ausfüllen/.test(nachher[2]) && await p.evaluate(() => !document.querySelector('.fe-info').checkVisibility()), [vorher, nachher]);
  const satz = await p.evaluate(() => [...document.querySelectorAll('.dlg [data-weg]')].filter(b => b.checkVisibility()).map(b => b.innerText).join(' ')); ok('B: … was unverdeckt hinausgeht, steht weiter offen da', /unverdeckt an Google/.test(satz), satz);
  await p.click('.fe-zu'); ok('B: … ✕ schließt', await auf() === 0);
  await tu(p, FENSTER['Felder erkennen'][1]); await p.waitForSelector('.dlg .fe-rumpf'); const erk = await p.evaluate(() => document.querySelector('.dlg .fe-rumpf').innerText); ok('B: Felder erkennen: dass ungeprüfte Vorschläge ersetzt werden, steht offen da', /werden dabei ersetzt/.test(erk), erk.slice(0, 200)); await p.keyboard.press('Escape'); ok('B: … Esc schließt wie bisher', await auf() === 0);
  // ✕ an einer Eingabe = „Abbrechen“: der wartende Ablauf bleibt nicht hängen
  const ordner = p.evaluate(() => window.__wfpdf.dlg.neuerOrdner().then(x => x === undefined || x === null ? 'nichts' : 'angelegt', e => String(e))); await p.waitForSelector('.dlg [data-e]'); await p.fill('.dlg [data-e]', 'Erfundener Ordner'); await p.click('.fe-zu');
  const r = await Promise.race([ordner, p.waitForTimeout(3000).then(() => 'hängt')]), da = await p.evaluate(() => window.__wfpdf.S.ordner.some(o => o.name === 'Erfundener Ordner')); ok('B: ✕ an einer Eingabe ist „Abbrechen“: der Ablauf endet, nichts wird angelegt', r !== 'hängt' && !da && await auf() === 0, [r, da]);
  await tu(p, FENSTER['So geht\'s'][1]); const hilfe = await p.evaluate(() => ({ fuss: document.querySelector('.fe-fuss').innerText.trim(), handbuch: !!document.querySelector('.fe-rumpf [data-hb]'), punkte: document.querySelectorAll('.fe-rumpf ol > li').length })); ok('B: So geht\'s: „Verstanden“ steht fest unten, Handbuch und Schritte im Inhalt', hilfe.fuss === 'Verstanden' && hilfe.handbuch && hilfe.punkte === 8, hilfe);
  await p.click('.fe-fuss [data-x]');
  // Die Pro-App ersetzt in „Gespeichert“ die ersten beiden Sätze und findet sie nur direkt im Fenster (native-vault.js: „:scope > p“)
  await tu(p, FENSTER['Gespeichert'][1]); const sp = await p.evaluate(() => { const d = document.querySelector('#modals .dlg'); return [[...d.querySelectorAll(':scope > p')].length, d.querySelector('h2').textContent.trim(), d.lastElementChild.classList.contains('fe-fuss'), !!d.querySelector('[data-dl]')]; });
  ok('B: Gespeichert: die Sätze stehen direkt im Fenster, die Knöpfe zuletzt', sp[0] >= 3 && /Gespeichert/.test(sp[1]) && sp[2] && sp[3], sp); await p.click('.fe-zu'); ok('B: … ✕ schließt', await auf() === 0);
  // Einstellungen, Sicherung und Sprache baut die Pro-App selbst um: der Aufbau bleibt
  const alt = []; for (const n of ['einstellungen', 'sicherungDialog', 'spracheWaehlen']) { await p.evaluate(n => window.__wfpdf.dlg[n](), n); await p.waitForSelector('#modals .dlg'); alt.push(await p.evaluate(() => { const d = document.querySelector('#modals .dlg'); return !d.classList.contains('fenster') && d.firstElementChild.tagName === 'H2'; })); await zu(p); }
  ok('B: Einstellungen, Sicherung und Sprache haben den bisherigen Aufbau', alt.join() === 'true,true,true', alt);
  // Verdeckter Originaltext: Satz und Haken stehen offen da, die Vorgabe bleibt; auch die Unterschiede zwischen fest und ausfüllbar
  await tu(p, async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[1].id); W.S.doc.quelle = 'uebersetzung'; W.S.doc.uebersetzung = { von: 'de', nach: 'ru', quelle: W.S.docs[0].id }; W.dlg.exportDialog(); }); await p.waitForSelector('#modals .dlg');
  const aus = await p.evaluate(() => { const d = document.querySelector('#modals .dlg'), h = d.querySelector('[data-verdeckt]'), k = d.querySelector('[data-ohne-original]'); return { satz: !!h && h.checkVisibility() && h.innerText.length > 60, haken: !!k && k.checkVisibility(), an: !!k && k.checked, info: !!d.querySelector('.fe-i'), wege: [...d.querySelectorAll('.wahl[data-m]')].filter(b => b.checkVisibility() && b.innerText.length > 40).map(b => b.dataset.m).join() }; });
  ok('B: PDF ausgeben: Hinweis zum Originaltext und alle Fassungen stehen offen da, der Haken ist wie bisher aus', aus.satz && aus.haken && !aus.an && !aus.info && aus.wege.startsWith('fest,ausfuellbar,vorlage,html,druck'), aus); await zu(p);
  // Nicht aufgeräumtes PDF: ✕ heißt abbrechen, nicht weitergeben
  const rest = p.evaluate(() => window.WFP.pdfRestFrage([window.WFP.PdfRein.WARNUNG])); await p.waitForSelector('#modals [data-rest="nein"]'); const restSatz = await p.evaluate(() => document.querySelector('#modals .fe-rumpf').innerText.length > 40 && !!document.querySelector('.fe-fuss [data-rest="bilder"]')); await p.click('.fe-zu');
  const w = await Promise.race([rest, p.waitForTimeout(3000).then(() => 'hängt')]); ok('B: Nicht aufgeräumt: der Hinweis steht offen da, ✕ gibt nichts weiter', restSatz && w === false, [restSatz, w]);
  // Unterschreiben: der Strich sitzt unter dem Finger, auch wenn das Feld inzwischen schmaler angezeigt wird
  await tu(p, FENSTER['Unterschrift'][1]); await p.waitForSelector('#usFlaeche'); await p.evaluate(() => { document.getElementById('usFlaeche').style.maxWidth = '50%'; }); const u = await p.locator('#usFlaeche').boundingBox(); await p.mouse.move(u.x + u.width * .9, u.y + u.height / 2); await p.mouse.down(); await p.mouse.move(u.x + u.width * .92, u.y + u.height / 2); await p.mouse.up();
  const strich = await p.evaluate(() => { const c = document.getElementById('usFlaeche'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 0, n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 100) { a += (i >> 2) % c.width; n++; } return n ? +(a / n / c.width).toFixed(2) : 0; }); ok('B: Unterschrift: der Strich sitzt, wo der Finger ist', strich > .87 && strich < .95, strich); await zu(p);
  // Kurzmeldung bei offenem Fenster: Schließen und Knöpfe bleiben erreichbar, ihr eigener Knopf auch; ein Tipp auf sie schließt kein Fenster dahinter
  await tu(p, FENSTER['PDF ausgeben'][1]); await p.evaluate(() => { window.__rueck = 0; window.__wfpdf.dlg.toast('Ein erfundenes Dokument wurde eingelesen und liegt jetzt in der Bibliothek', { text: 'Rückgängig', tun: () => { window.__rueck++; } }); }); await p.waitForTimeout(400);
  const t = await p.evaluate(() => { const m = document.getElementById('toast'), r = m.getBoundingClientRect(), trifft = e => { const q = e.getBoundingClientRect(), o = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!o && (o === e || e.contains(o)); }, f = document.querySelector('#modals .fe-fuss').getBoundingClientRect(); return { da: m.classList.contains('an') && getComputedStyle(m).opacity === '1' && r.top >= 0, frei: r.bottom <= f.top, x: trifft(document.querySelector('#modals .fe-zu')), knopf: trifft(document.querySelector('#modals .fe-fuss [data-x]')), rueck: trifft(m.querySelector('button')), hindurch: !m.contains(document.elementFromPoint(r.left + 12, r.top + 12)) }; });
  ok('B: Kurzmeldung über einem Fenster: sie verdeckt die Knöpfe nicht, ✕, „Schließen“ und „Rückgängig“ sind zu treffen, sonst geht der Tipp hindurch', Object.values(t).every(Boolean), t); await zu(p);
  // Löschen und Verwerfen: der Fokus steht auf „Abbrechen“, Enter löscht nichts. Sonst steht er wie bisher auf dem Hauptknopf
  const wer = () => p.evaluate(() => { const a = document.activeElement; return a && a.closest('#modals') ? (a.matches('[data-n],[data-x]') ? 'Abbrechen' : a.textContent.trim()) : 'draußen'; }), anzahl = () => p.evaluate(async () => (await window.WFP.DB.all('docs')).length), wo = {};
  const oeffnen = { 'Dokument': () => { const W = window.__wfpdf; W.dlg.loeschen(W.S.docs[0].id); }, 'mehrere': () => { const W = window.__wfpdf; W.S.docs.forEach(d => { if (!W.dlg.WAHL.has(d.id)) W.dlg.wahlUmschalten(d.id); }); document.querySelector('[data-wahl-loeschen]').click(); },
    'Feldart': async () => { const W = window.__wfpdf; await W.oeffneDok(W.S.docs[0].id); W.EINST.feldVorlagen = [{ id: 'v1', name: 'Erfunden', type: 'text', w: 100, h: 20 }]; document.getElementById('mBearbeiten').click(); W.dlg.zeichneFuss(); document.querySelector('[data-v-weg]').click(); },
    'Vorschläge': async () => { const W = window.__wfpdf; W.S.doc.fields.push({ id: 'vor', page: 0, type: 'text', label: 'Erfunden', x: 10, y: 10, w: 20, h: 3, value: '', geprueft: false }); document.getElementById('mAusfuellen').click(); document.getElementById('mBearbeiten').click(); [...document.querySelectorAll('button')].find(b => /Alle verwerfen/.test(b.textContent) && b.checkVisibility()).click(); },
    'Ordner': async () => { const W = window.__wfpdf; document.getElementById('edZurueck').click(); await window.WFP.DB.put('folders', { id: 'o1', name: 'Erfunden', createdAt: '2026-01-01' }); await W.ladeBibliothek(); document.querySelector('.ordner-chip[data-o="o1"]').click(); [...document.querySelectorAll('#ordnerAktionen button')].find(b => /löschen/i.test(b.textContent + b.title)).click(); },
    'Scan': () => { document.getElementById('btnScan').click(); return new Promise(r => setTimeout(r, 500)).then(() => { window.WFP.Scanner.zustand().seiten.push({}); document.querySelector('.scan [data-schliessen]').click(); }); } };
  const zuvor = await anzahl(); for (const [n, f] of Object.entries(oeffnen)) { await zu(p); try { await tu(p, f); await p.waitForSelector('#modals .dlg', { timeout: 4000 }); wo[n] = await wer(); await p.keyboard.press('Enter'); await p.waitForTimeout(150); if (await auf()) wo[n] += ' (noch offen)'; } catch (e) { wo[n] = String(e).slice(0, 160); } }
  ok('B: Löschen und Verwerfen: der Fokus steht auf „Abbrechen“, Enter löscht nichts', Object.values(wo).every(x => x === 'Abbrechen') && await anzahl() === zuvor, [wo, zuvor, await anzahl()]);
  await p.evaluate(() => { document.querySelectorAll('.scan').forEach(e => e.remove()); }); await zu(p); const andere = p.evaluate(() => window.WFP.Bild ? window.__wfpdf.dlg.frage('Erfundene Frage', '<p>Weiter?</p>', 'Weiter') : null); await p.waitForSelector('#modals [data-j]'); const sonst = await wer(); await p.keyboard.press('Enter'); ok('B: … eine andere Rückfrage: Fokus und Enter wie bisher', sonst === 'Weiter' && await andere === true, sonst);
  await tu(p, FENSTER['Rückfrage'][1]); await p.evaluate(() => window.__wfpdf.dlg.toast('Erfundene Meldung')); await p.waitForTimeout(400); const mb = await p.locator('#toast').boundingBox(); await p.mouse.click(mb.x + mb.width / 2, mb.y + mb.height / 2); ok('B: … ein Tipp auf die Meldung schließt das Fenster dahinter nicht', await auf() === 1); await p.mouse.click(5, 700); ok('B: … ein Tipp daneben schließt es wie bisher', await auf() === 0); await p.context().close();
});
ok('keine Skriptfehler', !fehler.length, fehler);
await browser.close(); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
