/* Lesekern „Seiten putzen“ + „Genau“ (PaddleOCR) in der echten App, echtes Tesseract.
   A  Putzen wirkt: dasselbe Probebild (Farbmuster, Papierverlauf, schräg, zwei Spalten) einmal so gelesen wie bisher
      (ungeputzt, Seitenaufteilung PSM 6 = Vorgabe von tesseract.js) und einmal mit Lesekern (geputzt, PSM 3):
      die Zeichenfehler müssen sinken. Der Prüfkern (pruefer-anhang.js) bleibt ungeputzt.
   B  Einstellungen: Kasten „Texterkennung“ mit „Genau“/„Schnell“, Wahl wirkt sofort und bleibt nach dem Neuladen.
   C  „Genau“: dieselbe Schnittstelle liest über PaddleOCR (ein Faden, wie auf GitHub Pages), Wörter mit Sicherheit.
   Gegenprobe: node tests/gegenprobe_stapel.mjs (Anschluss weg → A rot). */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 800) : '')); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.onnx': 'application/octet-stream', '.txt': 'text/plain' };
// Wie die Windows-App: eigene COOP/COEP-Kopfzeilen auf allen Antworten; Worker, die ein Worker startet, bekommen die Dateien der App nie (die Anfrage hängt)
let wieWindows = false, gehaengt = 0;
const srv = http.createServer((q, r) => {
  if (wieWindows) { r.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); r.setHeader('Cross-Origin-Embedder-Policy', 'credentialless'); if (q.headers['sec-fetch-dest'] === 'worker' && /ort-wasm/.test(q.url)) { gehaengt++; return; } }
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser;
try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
const page = await browser.newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
try {
  await page.goto(URL0); await page.waitForFunction(() => window.__wfpdf && window.WFPLesekern && window.WFPSeitePutzen && window.WFPPaddleLeser, null, { timeout: 30000 });
  console.log('— A Putzen wirkt (Zeichenfehler PSM 3 geputzt < PSM 6 ungeputzt)');
  ok('ab Werk „Schnell“ (Tesseract): die Seite ist nicht isoliert (GitHub Pages, keine Kopfzeilen)', await page.evaluate(() => window.WFPLesekern.vorgabe === 'schnell' && !self.crossOriginIsolated));
  const r = await page.evaluate(async () => {
    await new Promise((ok, nein) => { const s = document.createElement('script'); s.src = 'vendor/tesseract/tesseract.min.js'; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const abs = u => new URL(u, location.href).href;
    const w = await window.Tesseract.createWorker('deu', 1, { workerPath: abs('vendor/tesseract/worker.min.js'), corePath: abs('vendor/tesseract/'), langPath: abs('vendor/tesseract/lang'), gzip: false, cacheMethod: 'none' });
    // Probebilder: (1) Papierverlauf + grünes Schraffurmuster (wie ein Sicherheitsdruck), 2,2° schräg, zwei Spalten;
    //             (2) ohne Muster, 1° schräg, zwei Spalten dicht nebeneinander (misst die Seitenaufteilung PSM 3 gegen PSM 6)
    const links = ['Stadtwerke Musterstadt', 'Kundennummer 4711 0815', 'Rechnung vom 12.11.2026', 'Zahlbar bis zum 15.12.2026', 'Betrag 128,40 Euro', 'Bitte Zeichen angeben', 'Abschlag Strom Dezember', 'Zahlung per Lastschrift'];
    const rechts = ['Sehr geehrte Frau Muster', 'vielen Dank für Ihren Auftrag', 'Ihr Zählerstand wurde erfasst', 'Die nächste Ablesung folgt', 'im Januar des neuen Jahres', 'Mit freundlichen Grüßen', 'Ihr Kundenservice Nord', 'Telefon 0800 123456'];
    const bild = (muster, grad, rx) => {
      const W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f4ecbc'); g.addColorStop(1, '#b8aa74'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W / 2, H / 2); x.rotate(grad * Math.PI / 180); x.translate(-W / 2, -H / 2);
      if (muster) { x.strokeStyle = 'rgba(40,170,60,' + muster + ')'; x.lineWidth = 2; for (let k = -H; k < W + H; k += 24) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k - H, H); x.stroke(); } }
      x.fillStyle = '#2a2a2a'; x.font = '27px sans-serif';
      links.forEach((t, i) => x.fillText(t, 90, 260 + i * 66)); rechts.forEach((t, i) => x.fillText(t, rx, 260 + i * 66));
      x.restore(); return c;
    };
    const wahr = links.concat(rechts);
    const norm = s => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '');
    const lev = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
    // Fehler je Zeile: bestes Stück im Erkannten (Reihenfolge der Spalten zählt nicht), Summe ÷ Zeichen
    const cer = text => { const z = text.split('\n').map(norm).filter(Boolean); let f = 0, n = 0; for (const t of wahr) { const s = norm(t); n += s.length; let best = s.length; for (const e of z) best = Math.min(best, lev(s, e)); f += best; } return Math.round(f / n * 1000) / 10; };
    const lesen = async c => { const e = await w.recognize(c, {}, { blocks: true, text: true }); return e.data.text || ''; };
    const aus = []; let ausGezaehlt = 0, geputztZahl = 0, letzte = null;
    for (const c of [bild(0.3, 2.2, 680), bild(0, 1, 560)]) {
      localStorage.setItem('wfp_seite_putzen_v1', 'aus'); const vorher = window.WFPLesekern.stand.geputzt;
      const roh = await lesen(c); const nachRoh = window.WFPLesekern.stand.geputzt; ausGezaehlt += nachRoh - vorher;
      localStorage.removeItem('wfp_seite_putzen_v1');
      const geputzt = await lesen(c); geputztZahl += window.WFPLesekern.stand.geputzt - nachRoh; letzte = window.WFPLesekern.stand.letzte;
      aus.push({ roh: cer(roh), geputzt: cer(geputzt), rohText: roh.slice(0, 400), geputztText: geputzt.slice(0, 400) });
    }
    await w.terminate();
    return { bilder: aus, ausGezaehlt, geputztZahl, letzte };
  });
  if (process.env.ZEIGEN) for (const b of r.bilder) console.log(b.rohText, '\n----\n', b.geputztText, '\n====');
  for (const [i, b] of r.bilder.entries()) console.log(`    Probebild ${i + 1} (${i ? 'zwei Spalten, schräg' : 'Farbmuster, Papier, schräg'}): Zeichenfehler so wie bisher (ungeputzt, PSM 6) ${b.roh} % · mit Lesekern (geputzt, PSM 3) ${b.geputzt} %`);
  ok('ausgeschaltet (wfp_seite_putzen_v1 = aus) wird nicht geputzt', r.ausGezaehlt === 0, r.ausGezaehlt);
  ok('eingeschaltet wird die Leinwand vor dem Lesen geputzt (gemeldet, Leser Tesseract)', r.geputztZahl === 2 && r.letzte && r.letzte.leser === 'tesseract', r.letzte);
  ok(`Putzen wirkt an Probebild 1 (Farbmuster): geputzt ${r.bilder[0].geputzt} % < ungeputzt ${r.bilder[0].roh} %`, r.bilder[0].geputzt < r.bilder[0].roh, r.bilder[0]);
  ok(`PSM 3 statt PSM 6 an Probebild 2 (zwei Spalten): ${r.bilder[1].geputzt} % < ${r.bilder[1].roh} %`, r.bilder[1].geputzt < r.bilder[1].roh, r.bilder[1]);
  ok('mit Lesekern liest die App beide Probebilder brauchbar (< 15 % Zeichenfehler)', r.bilder.every(b => b.geputzt < 15), r.bilder);

  console.log('— A2 Fassung 2: fast leere Seite wird nicht schwarz geputzt (Workflow-PDF-Pro #109)');
  const leer = await page.evaluate(async () => {
    // weißes Blatt mit einem kurzen Wort: dunkle Schrift weit unter 0,3 % der Fläche (erfunden)
    const c = document.createElement('canvas'); c.width = 1240; c.height = 1754; const x = c.getContext('2d');
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#222'; x.font = '24px sans-serif'; x.fillText('Seite 3', 560, 900);
    const r = await window.WFPSeitePutzen.putzen(c, {});
    const l = r.leinwand || r, d = l.getContext('2d').getImageData(0, 0, l.width, l.height).data;
    let s = 0; for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3;
    return { fassung: window.WFPSeitePutzen.FASSUNG, mittel: Math.round(s / (d.length / 4)) };
  });
  ok('Lesekern Fassung 3 ist geladen', leer.fassung === 3, leer);
  ok(`fast leere Seite bleibt hell (mittlere Helligkeit ${leer.mittel} > 200, nicht schwarz)`, leer.mittel > 200, leer);

  console.log('— Prüfkern bleibt ungeputzt');
  const p = await page.evaluate(async () => {
    const vorher = window.WFPLesekern.stand.ausgelassen;
    // gleicher Weg wie pruefer-anhang.js: Aufruf aus einer Datei dieses Namens
    const code = 'self.__probePruef = function () { return self.Tesseract.createWorker("eng", 1, { workerPath: new URL("vendor/tesseract/worker.min.js", location.href).href, corePath: new URL("vendor/tesseract/", location.href).href, langPath: new URL("vendor/tesseract/lang", location.href).href, gzip: false, cacheMethod: "none" }); };\n//# sourceURL=' + new URL('assets/pruefer-anhang.js', location.href).href;
    (0, eval)(code);
    const w = await self.__probePruef(); await w.terminate();
    return window.WFPLesekern.stand.ausgelassen - vorher;
  });
  ok('ein Tesseract aus pruefer-anhang.js wird ausgelassen (nicht geputzt)', p === 1, p);

  console.log('— B Einstellungen „Texterkennung“');
  await page.click('#btnEinst');
  await page.waitForSelector('[data-lesekern]');
  const kasten = await page.evaluate(() => { const k = document.querySelector('[data-lesekern]'); return { radios: [...k.querySelectorAll('[data-ocr-wahl]')].map(r => [r.value, r.checked]), text: k.parentElement.innerText }; });
  ok('Kasten mit „Genau (PaddleOCR)“ und „Schnell (Tesseract)“, Schnell gewählt', JSON.stringify(kasten.radios) === JSON.stringify([['genau', false], ['schnell', true]]) && /Genau \(PaddleOCR\)/.test(kasten.text) && /Schnell \(Tesseract\)/.test(kasten.text), kasten);
  ok('Lizenzzeile steht da (Apache-2.0, MIT)', /Apache-2\.0/.test(kasten.text) && /MIT/.test(kasten.text));
  await page.check('[data-ocr-wahl][value="genau"]');
  ok('„Genau“ wirkt sofort (ohne Speichern)', await page.evaluate(() => window.WFPLesekern.wahl() === 'genau'));
  await page.reload(); await page.waitForFunction(() => window.__wfpdf && window.WFPLesekern);
  ok('die Wahl bleibt nach dem Neuladen', await page.evaluate(() => window.WFPLesekern.wahl() === 'genau'));

  console.log('— C „Genau“ liest über PaddleOCR (ein Faden)');
  const g = await page.evaluate(async () => {
    await new Promise((ok, nein) => { const s = document.createElement('script'); s.src = 'vendor/tesseract/tesseract.min.js'; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const abs = u => new URL(u, location.href).href;
    const w = await window.Tesseract.createWorker('deu', 1, { workerPath: abs('vendor/tesseract/worker.min.js'), corePath: abs('vendor/tesseract/'), langPath: abs('vendor/tesseract/lang'), gzip: false, cacheMethod: 'none' });
    const c = document.createElement('canvas'); c.width = 900; c.height = 260; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 260);
    x.fillStyle = '#111'; x.font = '34px sans-serif'; x.fillText('Kündigung zum 31.03.2027', 40, 90); x.fillText('Größe 128,40 € Grüße', 40, 180);
    const t0 = performance.now(); const e = await w.recognize(c, {}, { blocks: true, text: true }); const ms = performance.now() - t0;
    await w.terminate();
    return { text: e.data.text, woerter: (e.data.woerter || []).length, sicher: (e.data.woerter || []).every(x => x.sicher >= 0 && x.sicher <= 1), st: window.WFPLesekern.stand, ms: Math.round(ms) };
  });
  console.log(`    PaddleOCR: ${g.ms} ms · „${g.text.replace(/\n/g, ' / ')}“`);
  ok('„Genau“ las über PaddleOCR (kein Ersatz durch Tesseract)', g.st.paddle >= 1 && !g.st.ersatz, g.st);
  ok('Umlaute, € und Zahlen gelesen („Kündigung“, „31.03.2027“, „128,40“)', /Kündigung/.test(g.text) && /31\.03\.2027/.test(g.text) && /128,40/.test(g.text), g.text);
  ok('Wortebene: Wörter mit Sicherheit 0…1 (für „unsichere Wörter“)', g.woerter >= 4 && g.sicher, g);

  console.log('— D Fassung 3: Höhe und Winkel der Schrift auf schiefen Seiten (Workflow-PDF-Pro 9f51849)');
  for (const leser of ['schnell', 'genau']) {
    const s = await page.evaluate(async leser => {
      window.WFPLesekern.waehlen(leser); const abs = u => new URL(u, location.href).href, B = 1240, H = 700, aus = {};
      const w = await window.Tesseract.createWorker('deu', 1, { workerPath: abs('vendor/tesseract/worker.min.js'), corePath: abs('vendor/tesseract/'), langPath: abs('vendor/tesseract/lang'), gzip: false, cacheMethod: 'none' });
      for (const grad of leser === 'genau' ? [0, 2.5, 6.5] : [0, 2.5]) {
        const c = document.createElement('canvas'); c.width = B; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, B, H);
        x.translate(B / 2, H / 2); x.rotate(grad * Math.PI / 180); x.translate(-B / 2, -H / 2); x.fillStyle = '#111'; x.font = '27px sans-serif';
        ['Wir berechnen Ihnen die Lieferung vom August wie vereinbart im Vertrag', 'Zahlbar bis zum Monatsende auf das unten genannte Konto der Bank', 'Mit freundlichen Gruessen aus Musterstadt und Umgebung'].forEach((t, i) => x.fillText(t, 90, 260 + i * 70));
        const d = (await w.recognize(c, {}, { blocks: true, text: false })).data, li = d.blocks.flatMap(b => b.paragraphs.flatMap(p => p.lines)), z = li.sort((a, b) => (b.bbox.x1 - b.bbox.x0) - (a.bbox.x1 - a.bbox.x0))[0], q = z.schrift || { ecken: [] };
        aus[grad] = { zeilen: li.length, kasten: z.bbox.y1 - z.bbox.y0, hoehe: q.hoehe, winkel: q.winkel, ecken: q.ecken.length, anstieg: q.ecken.length ? q.ecken[1][1] - q.ecken[0][1] : null, breite: q.breite, woerter: (d.woerter || []).every(o => o.schrift && o.schrift.ecken.length === 4), seite: d.winkel };
      }
      await w.terminate(); return aus;
    }, leser), g0 = s[0], g = s[2.5];
    ok(`${leser}: gerade Seite: Winkel 0, Höhe der Schrift = Höhe des Kastens`, g0.zeilen === 3 && Math.abs(g0.winkel) < 0.3 && Math.abs(g0.hoehe - g0.kasten) < 6, g0);
    ok(`${leser}: 2,5° schief: der Kasten wächst (${Math.round(g0.kasten)} → ${Math.round(g.kasten)} px), die Höhe der Schrift bleibt (${Math.round(g0.hoehe)} → ${Math.round(g.hoehe)} px)`, g.kasten > g0.kasten * 1.6 && Math.abs(g.hoehe - g0.hoehe) < g0.hoehe * 0.25, s);
    ok(`${leser}: Winkel und Ecken folgen der Schrift, an der Zeile und an jedem Wort`, Math.abs(g.winkel - 2.5) < 0.4 && Math.abs(g.anstieg - g.breite * Math.sin(2.5 * Math.PI / 180)) < 8 && g.woerter, g);
    // das Geradeziehen reicht bis 4°: was darüber hinausgeht, muss PaddleOCR selbst wissen
    if (s[6.5]) ok(`genau: 6,5° schief (mehr, als die Seite gerade gezogen wird): Winkel ${s[6.5].winkel && s[6.5].winkel.toFixed(1)}°`, Math.abs(s[6.5].winkel - 6.5) < 0.6, s[6.5]);
  }

  console.log('— E „Genau“ mit mehreren Rechenfäden wie in der Windows-App (Workflow-PDF-Pro, 22.12.2026: hing 120 s)');
  wieWindows = true; const iso = await browser.newPage(); iso.on('pageerror', e => fehler.push(String(e)));
  await iso.goto(URL0); await iso.waitForFunction(() => window.__wfpdf && window.WFPLesekern && window.WFPPaddleLeser);
  const e = await iso.evaluate(async () => {
    window.WFPLesekern.waehlen('genau');
    await new Promise((ok, nein) => { const s = document.createElement('script'); s.src = 'vendor/tesseract/tesseract.min.js'; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const abs = u => new URL(u, location.href).href, w = await window.Tesseract.createWorker('deu', 1, { workerPath: abs('vendor/tesseract/worker.min.js'), corePath: abs('vendor/tesseract/'), langPath: abs('vendor/tesseract/lang'), gzip: false, cacheMethod: 'none' });
    const c = document.createElement('canvas'); c.width = 900; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 200); x.fillStyle = '#111'; x.font = '34px sans-serif'; x.fillText('Kündigung zum 31.03.2027', 40, 90);
    const t0 = performance.now(), d = await Promise.race([w.recognize(c, {}, { blocks: true, text: true }).then(r => r.data.text), new Promise(r => setTimeout(() => r('hängt'), 40000))]);
    return { text: d, ms: Math.round(performance.now() - t0), isoliert: self.crossOriginIsolated, faeden: Math.min(4, (navigator.hardwareConcurrency || 2) - 1), st: window.WFPLesekern.stand };
  });
  console.log(`    ${e.ms} ms · ${e.faeden} Rechenfäden`);
  if (e.faeden < 2) console.log('  ⊘ nicht messbar: dieser Rechner hat zu wenige Kerne für mehrere Rechenfäden');
  else ok('„Genau“ liest auch dort, ohne zu hängen und ohne Ersatz; kein Rechenfaden holt die Datei der App', e.isoliert && /Kündigung/.test(e.text) && e.st.paddle >= 1 && !e.st.ersatz && gehaengt === 0, { e, gehaengt });
  await iso.close(); wieWindows = false;
  ok('keine Seitenfehler', !fehler.length, fehler);
} catch (e) { rot++; console.log('  ✗ ROT: Probe abgebrochen → ' + (e && e.stack || e)); }
finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
