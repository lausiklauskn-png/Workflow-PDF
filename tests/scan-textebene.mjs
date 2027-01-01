/* Workfloh PDF — ein durchsuchbarer Scan ist sauber (Befund 2027-01-01 beim Dreh des Erklärvideos).
   Die App las ein fotografiertes Formular und meldete danach ihren eigenen Scan als „Verdächtiger Inhalt: Unsichtbarer Text“.
   Ursache: Die unsichtbare Textebene stand je Zeile am Stück; in Zeilen mit weiten Lücken lagen die hinteren Wörter auf leerem Papier.
   Gemessen an einem gestellten Foto (das erfundene Beispiel-Amtsformular, schräg auf einem Tisch), mit echter Texterkennung und der
   echten Prüfung: kein Fund, jedes Wort der Textebene liegt auf Schrift, und es liegt an der Stelle, an der es im Original steht. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 900) : '')); } };
let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.log('⊘ nicht lauffähig: playwright-core fehlt'); process.exit(0); }
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf' };
const srv = await new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => res(s)); });
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const formular = fs.readFileSync(path.join(WURZEL, 'beispiele/Beispiel-Amtsformular-Bewohnerparkausweis.pdf')).toString('base64');
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 900 } }); const konsole = []; p.on('pageerror', e => konsole.push(String(e)));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => !!(window.__wfpdf && window.WFP && WFP.Scanner && WFP.Eingang));
  for (const filter of ['farbe', 'dokument', 'sw']) {
    const r = await p.evaluate(async ({ b64, filter }) => {
      // Foto stellen: Seite 1, 2° gedreht, auf einer grauen Tischfläche, mit Schatten und leichter Unschärfe
      const pdf = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)) }).promise, pg = await pdf.getPage(1), v = pg.getViewport({ scale: 2.4 });
      const blatt = document.createElement('canvas'); blatt.width = v.width; blatt.height = v.height; await pg.render({ canvasContext: blatt.getContext('2d'), viewport: v }).promise;
      const wahr = []; for (const it of (await pg.getTextContent()).items) { const t = pdfjsLib.Util.transform(pg.getViewport({ scale: 1 }).transform, it.transform); if (/^(Hauptwohnsitz|Nebenwohnsitz|Aktenzeichen: _+)$/.test(it.str)) wahr.push([it.str.split(':')[0], t[4] / (v.width / 2.4) * 100, t[5] / (v.height / 2.4) * 100]); }
      const c = document.createElement('canvas'); c.width = 2000; c.height = 2500; const g = c.getContext('2d'); g.fillStyle = '#5b4a3c'; g.fillRect(0, 0, 2000, 2500);
      g.translate(1000, 1250); g.rotate(2 * Math.PI / 180); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40; g.filter = 'blur(0.6px)'; g.drawImage(blatt, -v.width / 2, -v.height / 2); g.filter = 'none'; g.shadowColor = 'transparent';
      const l = g.createLinearGradient(-700, 0, 700, 0); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = l; g.fillRect(-v.width / 2, -v.height / 2, v.width, v.height);
      const foto = new File([await new Promise(z => c.toBlob(z, 'image/jpeg', 0.85))], 'foto.jpg', { type: 'image/jpeg' });
      localStorage.setItem('wfpdf_scan_v1', JSON.stringify({ filter, format: 'a4', qualitaet: 'normal', durchsuchbar: true, sprache: 'deu' }));
      WFP.Scanner.oeffnen({ dialog() {}, toast() {}, frage: async () => true, fortschritt: () => ({ setze() {}, zu() {} }), h: x => x, fertig() {} });
      await WFP.Scanner.hinzu([foto]); const Z = WFP.Scanner.zustand(); for (let i = 0; i < 600 && !(Z.seiten[0] && Z.seiten[0].ecken); i++) await new Promise(z => setTimeout(z, 100));
      // die Ecken sind bekannt: gemessen wird die Textebene, nicht das Finden des Blatts
      const [b, h] = [v.width / 2, v.height / 2], co = Math.cos(2 * Math.PI / 180), si = Math.sin(2 * Math.PI / 180), k = Z.seiten[0].foto.width / 2000;
      Z.seiten[0].ecken = [[-b, -h], [b, -h], [b, h], [-b, h]].map(([x, y]) => [(1000 + x * co - y * si) * k, (1250 + x * si + y * co) * k]); Z.seiten[0].filter = filter; Z.durchsuchbar = true; Z.format = 'a4';
      const bytes = await WFP.Scanner.pdfBauen(); WFP.Scanner.schliessen();
      const befund = await WFP.Eingang.pruefen('Scan.pdf', bytes.slice(0), { ocrSeitenMax: 60 });
      const d = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise, s = await d.getPage(1), vp = s.getViewport({ scale: 2 }), bild = document.createElement('canvas'); bild.width = vp.width; bild.height = vp.height; const x = bild.getContext('2d'); await s.render({ canvasContext: x, viewport: vp }).promise;
      const daneben = [], worte = [];
      for (const it of (await s.getTextContent()).items) { if (!it.str.trim()) continue; const t = pdfjsLib.Util.transform(vp.transform, it.transform), hoch = Math.hypot(t[2], t[3]), breit = it.width * 2;
        for (const m of it.str.matchAll(/[\p{L}\p{N}]{3,}/gu)) { const x0 = t[4] + breit * m.index / it.str.length, x1 = t[4] + breit * (m.index + m[0].length) / it.str.length; worte.push([m[0], x0 / vp.width * 100, t[5] / vp.height * 100]);
          const a = x.getImageData(Math.max(0, x0 | 0), Math.max(0, (t[5] - hoch) | 0), Math.max(1, (x1 - x0) | 0), Math.max(1, hoch | 0)).data; let lo = 255, hi = 0; for (let i = 0; i < a.length; i += 4) { const q = (a[i] * 299 + a[i + 1] * 587 + a[i + 2] * 114) / 1000; lo = Math.min(lo, q); hi = Math.max(hi, q); } if (hi - lo < 40) daneben.push(m[0]); } }
      const lage = wahr.map(w => [w[0], Math.min(...worte.filter(o => o[0] === w[0]).map(o => Math.hypot(o[1] - w[1], o[2] - w[2])), 99)]);
      return { funde: befund.funde.map(f => f.satz || f.kennung), worte: worte.length, daneben, lage, nichtGanz: befund.nichtGanz };
    }, { b64: formular, filter });
    ok(`${filter}: die Prüfung findet am eigenen Scan nichts`, r.funde.length === 0 && !r.nichtGanz, r.funde);
    ok(`${filter}: jedes Wort der Textebene liegt auf sichtbarer Schrift (${r.worte} Wörter)`, r.worte > 80 && r.daneben.length === 0, r.daneben);
    ok(`${filter}: Wörter hinter weiten Lücken stehen an ihrer Stelle (höchstens 1,5 % daneben)`, r.lage.length >= 3 && r.lage.filter(x => x[1] < 90).length >= 2 && r.lage.every(x => x[1] < 1.5 || x[1] === 99), r.lage);
  }
  ok('keine Fehler in der Konsole', konsole.length === 0, konsole);
} catch (e) { rot++; console.log('  ✗ ROT: Abbruch → ' + (e && e.message || e)); } finally { await browser.close(); srv.close(); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
