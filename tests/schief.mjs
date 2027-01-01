/* Schräg eingelegte Scans (1.2.11) — alles erfunden. Auf einer schiefen Seite wächst der Kasten einer Zeile mit ihrer Länge; der Lesekern
   (Fassung 3) nennt deshalb die Ecken der Schrift. Gemessen wird an einem gezeichneten Brief (11 pt), dessen wahre Lage bekannt ist:
   A  Rechnung ohne Browser: Zeilen zusammensetzen (Briefkopf), Markierung aus Ecken, alte Seitentexte ohne sechstes Feld wie bisher
   B  Seitentext, Briefkopf und Suchmarkierung in der App, 0 / 3 / −3°, „Schnell“ und „Genau“
   C  Übersetzen einer Scan-Seite: Schriftgröße, Lage und Neigung der Übersetzung, vom Original bleibt nichts stehen
   D  Stapel prüfen: die Lage unsicherer Wörter · E  Scanner: unsichtbare Textebene bei „Genau“
   WURZEL=<Ordner> prüft einen anderen Stand, NUR_TEIL=B … · Gegenprobe: node tests/gegenprobe_schief.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 600) : '')); } };
const teil = async (n, f) => { if (process.env.NUR_TEIL && !process.env.NUR_TEIL.includes(n)) return; try { await f(); } catch (e) { ok(n + ': der Abschnitt läuft durch', false, String(e && e.stack || e).slice(0, 500)); } };
const nah = (a, b, um) => typeof a === 'number' && Math.abs(a - b) <= um;

await teil('A', async () => {
  for (const f of ['suche.js', 'briefkopf.js']) await import(pathToFileURL(path.join(WURZEL, 'assets', f)).href);
  const BK = globalThis.__WFP_BRIEFKOPF, SU = globalThis.__WFP_SUCHE, HOCH = 1.414;
  // Wörter einer um grad gedrehten Seite, in Prozent, wie die Erkennung sie liefert (Kasten + Ecken)
  const seite = (zeilen, grad, mitEcken = true) => { const a = grad * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dreh = (x, y) => { const u = x - 50, v = (y - 50) * HOCH; return [50 + u * c - v * s, 50 + (u * s + v * c) / HOCH]; };
    return zeilen.flatMap(([text, x, y]) => { let ab = x; return text.split(' ').map(w => { const b = w.length * 1.1, e = [dreh(ab, y), dreh(ab + b, y), dreh(ab + b, y + 1.2), dreh(ab, y + 1.2)], xs = e.map(p => p[0]), ys = e.map(p => p[1]); ab += b + 0.8; const it = [w, Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; if (mitEcken) it.push(e.flat()); return it; }); }); };
  const Z = [['Beispiel Handel GmbH Musterweg 1', 10, 10], ['Kundennummer: 4711 0815 ausgestellt in Musterstadt am Beispielplatz', 10, 13], ['Rechnung Nr. 2026-0042 vom Haendler aus der erfundenen Hauptstrasse', 10, 15], ['Zahlbar bis zum Monatsende auf das genannte Konto der Beispielbank', 10, 17]], soll = Z.map(z => z[0]);
  for (const grad of [0, 1.5, 3, -3]) { const z = BK.zeilenAusSeiten([seite(Z, grad)]); ok(`A: Zeilen einer um ${grad}° schiefen Seite sind ganz und in ihrer Reihenfolge`, JSON.stringify(z) === JSON.stringify(soll), z); }
  ok('A: Kontrolle: ohne die Ecken zerfallen sie bei 3°', JSON.stringify(BK.zeilenAusSeiten([seite(Z, 3, false)])) !== JSON.stringify(soll));
  ok('A: gerade Seite ohne sechstes Feld: wie bisher', JSON.stringify(BK.zeilenAusSeiten([seite(Z, 0, false)])) === JSON.stringify(soll));
  const r = SU.sucheDok({ name: 'x', fields: [] }, SU.vorbereiten([seite(Z, 3)]), SU.anfrage('2026-0042')), b = r && r.funde[0].boxen[0], g = b && b.e && SU.lageSchief(b.e, HOCH);
  ok('A: die Markierung aus den Ecken hat Neigung und Höhe der Schrift', !!g && nah(g.winkel, 3, 0.05) && nah(g.h, 1.2, 0.05) && nah(g.w, 9.9, 0.05), g);
});

const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
let browser;
try { const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync); browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(2); }
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' }), page = await ctx.newPage(); page.setDefaultTimeout(60000);
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.__wfpdf && window.WFPLesekern && window.PDFLib);
await page.evaluate(() => {
  WFP.Eingang.pruefen = async () => ({ stand: 'sauber', art: 'pdf', kern: WFP.Eingang.KERN_STAND, funde: [], angaben: [], hinweise: [], zeit: '' });
  const PW = 595.28, PH = 841.89, B = 1654, H = 2339, k = B / PW;
  window.Z = [['Beispiel Handel GmbH, Musterweg 1, 12345 Musterstadt', 70, 130], ['Musterstadt, den 03.09.2026', 360, 190], ['Kundennummer: 4711 0815', 70, 230], ['Rechnung Nr. 2026-0042', 70, 270], ['Sehr geehrte Frau Muster,', 70, 310], ['wir berechnen Ihnen die Lieferung vom August wie vereinbart mit folgendem Betrag', 70, 340], ['Zahlbar bis zum 24.09.2026 auf das unten genannte Konto der Beispielbank', 70, 370], ['Mit freundlichen Gruessen aus Musterstadt', 70, 420]];
  window.dreh = (grad, x, y) => { const a = grad * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), u = x - PW / 2, v = y - PH / 2; return [PW / 2 + u * c - v * s, PH / 2 + u * s + v * c]; };
  window.blatt = async (grad, balken) => { const c = document.createElement('canvas'); c.width = B; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, B, H); x.translate(B / 2, H / 2); x.rotate(grad * Math.PI / 180); x.translate(-B / 2, -H / 2); if (balken) { x.fillStyle = '#ffd84d'; x.fillRect(60 * k, 547 * k, 160 * k, 18 * k); } x.fillStyle = '#111'; x.font = 11 * k + 'px Arial, sans-serif'; if (balken) x.fillText('Erfundener Hinweis im Balken', 70 * k, 560 * k); window.breit = {}; for (const [t, X, Y] of Z) { x.fillText(t, X * k, Y * k); breit[t] = x.measureText(t).width / k; } window.wort = (t, w) => x.measureText(t.slice(0, t.indexOf(w))).width / k; window.wbr = w => x.measureText(w).width / k;
    return new Uint8Array(await new Promise(r => c.toBlob(b => b.arrayBuffer().then(r), 'image/jpeg', .92))); };
  window.scan = async (grad, balken) => { const doc = await PDFLib.PDFDocument.create(), p = doc.addPage([PW, PH]); p.drawImage(await doc.embedJpg(await blatt(grad, balken)), { x: 0, y: 0, width: PW, height: PH }); return doc.save(); };
});
await teil('B', async () => {
  for (const [leser, grad] of [['schnell', 0], ['schnell', 3], ['schnell', -3], ['genau', 3]]) {
    const r = await page.evaluate(async ({ leser, grad }) => {
      WFPLesekern.waehlen(leser); const [d] = await __wfpdf.importDateien([new File([await scan(grad)], `Scan ${leser} ${grad}.pdf`, { type: 'application/pdf' })], null, { still: true });
      window.__wfpdfScanText = null; await __wfpdf.oeffneDok(d.id); for (let i = 0; i < 1200 && !(window.__wfpdfScanText && __wfpdfScanText.id === d.id); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 500));
      const rec = await WFP.DB.get('texte', d.id), dd = await WFP.DB.get('docs', d.id), zeilen = WFP.Briefkopf.zeilenAusSeiten(rec.seiten), glatt = t => t.replace(/\W/g, '');
      const f = document.getElementById('edSuche'); f.value = '2026-0042'; f.form ? f.form.requestSubmit() : f.dispatchEvent(new Event('change')); for (let i = 0; i < 100 && !document.querySelector('#seiten .fund'); i++) await new Promise(r => setTimeout(r, 50));
      const m = document.querySelector('#seiten .fund'); let marke = null;
      if (m) { const g = m.getBoundingClientRect(), s = m.closest('.seite').getBoundingClientRect(), t = Z[3], x = t[1] + wort(t[0], '2026-0042') + wbr('2026-0042') / 2, w = dreh(grad, x, t[2] - 4), z = (m.style.transform.match(/rotate\((.*)deg\)/) || [])[1]; marke = { dx: (g.left + g.width / 2 - s.left) / s.width * 595.28 - w[0], dy: (g.top + g.height / 2 - s.top) / s.height * 841.89 - w[1], winkel: +(z || 0), hoch: parseFloat(m.style.height) / 100 * 841.89 / 11 }; }
      const bk = dd.briefkopf || {}; return { ganz: Z.filter(([t]) => zeilen.some(z => glatt(z) === glatt(t))).length, zeilen, ecken: rec.seiten[0].filter(a => Array.isArray(a[5]) && a[5].length === 8).length, woerter: rec.seiten[0].length, datum: bk.datum && bk.datum.wert, absender: bk.absender && bk.absender.wert, nr: (bk.nummern || []).map(n => n.wert).join('|'), marke };
    }, { leser, grad });
    const wo = `${leser}, ${grad}°`;
    ok(`B: ${wo}: alle 8 Zeilen ganz`, r.ganz === 8, r.zeilen);
    ok(`B: ${wo}: Datum, Absender und Kundennummer gelesen`, r.datum === '2026-09-03' && /^Beispiel Handel GmbH/.test(r.absender || '') && /4711 ?0815/.test(r.nr), [r.datum, r.absender, r.nr]);
    ok(`B: ${wo}: sechstes Feld ${grad ? 'an jedem Wort' : 'nur auf schiefen Seiten'}`, grad ? r.ecken > r.woerter * 0.9 : r.ecken === 0, [r.ecken, r.woerter]);
    ok(`B: ${wo}: die Suchmarkierung liegt auf dem Wort, mit seiner Neigung`, !!r.marke && nah(r.marke.dx, 0, 4) && nah(r.marke.dy, 0, 4) && nah(r.marke.winkel, grad, 0.6) && r.marke.hoch < 2, r.marke);
  }
});
await teil('C', async () => {
  for (const grad of [0, 1.5, 3, -3]) {
    const r = await page.evaluate(async grad => {
      WFPLesekern.waehlen('schnell'); const U = WFP.Uebersetzung, bytes = await scan(grad, true), lauf = await U.lauf({ bytes, uebersetzer: async t => t.map(() => 'Ok'), ocr: { basis: 'vendor/', von: 'de' } }), s = lauf.stand.seiten[0], schrift = await U.schriftLaden('vendor/');
      const bild = async b => { const p = await (await pdfjsLib.getDocument({ data: b.slice(0) }).promise).getPage(1), vp = p.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; return { c, p, t: (await p.getTextContent()).items.filter(i => i.str.trim()) }; };
      const tinte = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n++; return n; };
      const alt = await bild(bytes), neu = await bild((await U.pdfBauen(bytes, [s], schrift, {})).bytes), echt = await bild((await U.pdfBauen(bytes, [Object.assign({}, s, { u: s.b.map(b => b[6]) })], schrift, {})).bytes);
      const lage = echt.t.map(i => ({ s: i.str, x: i.transform[4], y: 841.89 - i.transform[5], w: -Math.atan2(i.transform[1], i.transform[0]) * 180 / Math.PI, g: Math.hypot(i.transform[0], i.transform[1]) }));
      const treffer = Z.map(z => { const l = lage.find(l => l.s.replace(/\W/g, '').startsWith(z[0].replace(/\W/g, '').slice(0, 12))), w = dreh(grad, z[1], z[2]); return l && { dx: l.x - w[0], dy: l.y - w[1], w: l.w, g: l.g / 11 }; });
      return { bloecke: s.b.length, texte: s.b.map(b => b[6]), groesse: s.b.map(b => +(b[4] / 11).toFixed(2)), rest: tinte(neu.c) / tinte(alt.c), treffer, rueck: (await U.rueck({ seiten: [s] }, async t => t, {})).seiten[0].schief || null, schief: s.schief || null, balken: (s.b.find(b => /Hinweis im Balken/.test(b[6])) || [])[8] || '' };
    }, grad);
    const da = r.treffer.filter(Boolean), g = Math.max(...r.groesse), kl = Math.min(...r.groesse);
    ok(`C: ${grad}°: die Schriftgröße stimmt, höchstens 1,1 × Original`, g <= 1.1 && kl >= 0.6, r.groesse);
    ok(`C: ${grad}°: jeder Absatz steht für sich an seiner Stelle, mit der Neigung der Seite`, da.length >= 6 && da.every(t => nah(t.dx, 0, 5) && nah(t.dy, 0, 5) && nah(t.w, grad, 0.4)), r.treffer);
    ok(`C: ${grad}°: vom Original bleibt nichts stehen`, r.rest < 0.09, { rest: r.rest, texte: r.texte });
    { const f = [1, 3, 5].map(i => parseInt(r.balken.slice(i, i + 2), 16)); ok(`C: ${grad}°: die Deckfläche im gelben Balken ist gelb`, nah(f[0], 255, 12) && nah(f[1], 216, 14) && nah(f[2], 77, 24), r.balken); }
    ok(`C: ${grad}°: die Neigung steht am gespeicherten Stand und geht in der Gegenprobe mit`, grad ? !!r.schief && nah(r.schief[0], grad, 0.3) && JSON.stringify(r.rueck) === JSON.stringify(r.schief) : r.schief === null, [r.schief, r.rueck]);
  }
});
await teil('D', async () => {
  await page.evaluate(() => { document.querySelectorAll('.dlg-grund').forEach(g => g.remove()); WFPLesekern.waehlen('schnell'); window.__unsicherUnter = 101; if (document.getElementById('sc-ed').classList.contains('on')) document.getElementById('edZurueck').click(); });
  const by = await page.evaluate(async () => Array.from(await scan(3))); await page.waitForTimeout(500);
  await page.click('[data-stapel-oeffnen]'); await page.setInputFiles('[data-stapel-datei]', { name: 'Schiefer-Stapel.pdf', mimeType: 'application/pdf', buffer: Buffer.from(by) });
  await page.waitForFunction(() => window.__wfpdfStapelBereit, null, { timeout: 90000 }); await page.click('[data-stapel-pruefen]'); await page.waitForSelector('[data-leser-unsicher]', { state: 'attached' });
  const mess = () => page.evaluate(() => { const m = [...document.querySelectorAll('[data-leser-unsicher]')].find(b => /4711/.test(b.getAttribute('aria-label'))), g = m.getBoundingClientRect(), s = m.closest('[data-lagen]').getBoundingClientRect(), t = Z[2], w = dreh(3, t[1] + wort(t[0], '4711') + wbr('4711') / 2, t[2] - 4); return { x: (g.left + g.width / 2 - s.left) / s.width, y: (g.top + g.height / 2 - s.top) / s.height, wx: w[0] / 595.28, wy: w[1] / 841.89, winkel: +(m.style.transform.match(/rotate\((.*)deg\)/) || [])[1], hoch: parseFloat(m.style.height) / 100 * s.height / s.width * 595.28 / 11 }; });
  let l = await mess(); ok('D: ein unsicheres Wort auf der schiefen Seite: der Rahmen liegt darauf', nah(l.x, l.wx, 0.02) && nah(l.y, l.wy, 0.008) && nah(l.winkel, 3, 0.6) && l.hoch < 1.6, l);
  await page.evaluate(() => document.querySelector('[data-leser-drehen="0"]').click()); await page.waitForTimeout(300);
  l = await mess(); ok('D: … auch wenn die Seite um 90° gedreht ist', nah(l.x, 1 - l.wy, 0.012) && nah(l.y, l.wx, 0.02) && nah(Math.abs(l.winkel), 93, 0.8), l);
  await page.evaluate(() => { window.__unsicherUnter = undefined; document.querySelectorAll('.dlg-grund').forEach(g => g.remove()); });
});
await teil('E', async () => {
  for (const leser of ['schnell', 'genau']) {
    const r = await page.evaluate(async leser => {
      WFPLesekern.waehlen(leser); const S = WFP.Scanner; if (S.zustand()) S.schliessen(); const nichts = () => {};
      S.oeffnen({ titel: 'Probe', fertigText: 'Fertig', toast: nichts, dialog: nichts, frage: async () => true, fortschritt: () => ({ setze: nichts, zu: nichts }), laden: nichts, ablegen: null, fertig: nichts });
      await S.hinzu([new File([await blatt(3)], 'Blatt.jpg', { type: 'image/jpeg' })]); const st = S.zustand(), s = st.seiten[0]; Object.assign(s, { ecken: WFP.ScanBild.ganz(s.foto.width, s.foto.height), manuell: true, filter: 'original' }); st.durchsuchbar = true;
      const by = await S.pdfBauen(); S.schliessen(); const p = await (await pdfjsLib.getDocument({ data: by }).promise).getPage(1), vp = p.getViewport({ scale: 1 }), k = 595.28 / vp.width;
      // Wort für Wort (seit 1.2.27): jedes Wort der zwei Zeilen an seiner Stelle auf der schiefen Zeile, dazu die Länge vom ersten bis zum letzten
      const items = (await p.getTextContent()).items.filter(i => i.str.trim()).map(i => ({ str: i.str.trim(), x: i.transform[4] * k, y: (vp.height - i.transform[5]) * k, b: i.width * k, winkel: -Math.atan2(i.transform[1], i.transform[0]) * 180 / Math.PI }));
      return Z.filter(z => /^(wir berechnen|Zahlbar)/.test(z[0])).map(z => {
        const w = z[0].split(' ').map((t, n, l) => { const ab = l.slice(0, n).join(' ') + (n ? ' ' : ''), o = dreh(3, z[1] + (n ? wbr(ab) : 0), z[2]); const i = items.filter(i => i.str === t).sort((a, b) => Math.hypot(a.x - o[0], a.y - o[1]) - Math.hypot(b.x - o[0], b.y - o[1]))[0]; return i && { t, dx: i.x - o[0], dy: i.y - o[1], winkel: i.winkel, ende: [i.x + i.b * Math.cos(i.winkel * Math.PI / 180), i.y + i.b * Math.sin(i.winkel * Math.PI / 180)], x: i.x, y: i.y }; });
        const da = w.filter(Boolean), e = da[da.length - 1]; return { worte: w.length, da: da.length, winkel: da.map(i => i.winkel), laenge: da.length ? Math.hypot(e.ende[0] - da[0].x, e.ende[1] - da[0].y) / breit[z[0]] : 0, dx: Math.max(...da.map(i => Math.abs(i.dx))), dy: Math.max(...da.map(i => Math.abs(i.dy))) }; });
    }, leser);
    ok(`E: Scanner, ${leser}: die unsichtbare Textebene folgt der schiefen Zeile`, r.length === 2 && r.every(l => l.da >= l.worte - 1 && l.da > 2 && l.winkel.every(w => nah(w, 3, 0.4)) && nah(l.laenge, 1, 0.06) && nah(l.dx, 0, 5) && nah(l.dy, 0, 5)), r);
  }
});
ok('keine Skriptfehler', !fehler.length, fehler);
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
