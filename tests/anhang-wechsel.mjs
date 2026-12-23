/* Seite anhängen, während ein anderes Dokument geöffnet wird (1.2.5) — alle Dokumente erfunden.
   Befund: seitenAnhaengen rechnete mit S.bytes von A und schrieb nach mehreren await unter S.doc.id. Wer in dieser Zeit zu B wechselte,
   hatte danach die Datei von A unter B; B war verloren. Die Reihenfolge wird hier ERZWUNGEN (Schranke in dem Aufruf, auf den die App
   gerade wartet), nie dem Zufall überlassen:
   1 Wechsel an jeder Wartestelle (Datei lesen, PDF laden, PDF bauen, PDF öffnen, Foto umwandeln) → nichts geschrieben, B byte-gleich, auch nach Neuladen
   2 Wechsel, während die Datei von A schon geschrieben wird → A vollständig (Datei und Seitenzahl), B unberührt
     (auch: geschlossen und sofort wieder geöffnet)
   3 Dokument geschlossen · 4 Datei von A inzwischen geändert (neu gerechnet, beides drin) · 5 zweimal zugleich anhängen
   6 Weg über „Seiten fotografieren“: der Scan wird bei einem Wechsel ein eigenes Dokument im Ordner von A, nie verloren · 7 getippt und sofort gewechselt: der Eintrag in A bleibt
   8 dasselbe mit einer Ablage wie in der Pro-App (eingefroren, ohne DB.aendern)
   Gegenprobe: node tests/gegenprobe_datenverlust.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
const exe = [process.env.WFP_CHROMIUM || '', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find(fs.existsSync);
let browser;
try { browser = await chromium.launch(exe ? { executablePath: exe } : {}); } catch (e) { console.log('  ⊘ nicht lauffähig: kein Browser (' + e.message.split('\n')[0] + ')'); srv.close(); process.exit(0); }
const fehler = [];

const helfer = () => {
  const P = window.__probe = {
    async pdf(text, seiten) {
      const doc = await PDFLib.PDFDocument.create(), f = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      for (let i = 0; i < seiten; i++) doc.addPage([595.28, 841.89]).drawText(text + ' Seite ' + (i + 1) + ' erfunden', { x: 60, y: 760, size: 14, font: f });
      return doc.save();
    },
    datei: async (name, text, n) => new File([await P.pdf(text, n)], name, { type: 'application/pdf' }),
    foto: async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 420; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 420); x.fillStyle = '#111'; x.fillText('erfunden', 40, 60); return new File([await new Promise(r => c.toBlob(r, 'image/jpeg'))], 'Foto.jpg', { type: 'image/jpeg' }); },
    async neu(name, text, n) { return (await __wfpdf.importDateien([await P.datei(name, text, n)], null, { still: true }))[0].id; },
    async summe(id) { const b = await WFP.DB.getFile(id); return b ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('') : null; },
    async stand(id) {
      const b = await WFP.DB.getFile(id), d = await WFP.DB.get('docs', id); const pdf = await pdfjsLib.getDocument({ data: b.slice(0) }).promise; const texte = [];
      for (let i = 1; i <= pdf.numPages; i++) texte.push((await (await pdf.getPage(i)).getTextContent()).items.map(x => x.str).join(' '));
      await pdf.destroy();
      return { datei: pdf.numPages, seiten: d.pages.length, texte };
    },
    bis: async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 20)); } return false; },
    // fertig geöffnet ist erst, wenn das NEUE PDF da ist: S.doc wechselt schon vorher
    offen: async id => { const vor = __wfpdf.S.pdf; __wfpdf.oeffneDok(id); return P.bis(() => __wfpdf.S.doc && __wfpdf.S.doc.id === id && __wfpdf.S.pdf && __wfpdf.S.pdf !== vor && __wfpdf.S.pdf.numPages === __wfpdf.S.doc.pages.length && document.getElementById('sc-ed').classList.contains('on')); },
    // Schranke: der NÄCHSTE Aufruf von obj[name] (auf den „nur“ zutrifft) wartet, bis los() gerufen wird
    schranke(obj, name, nur) {
      const alt = obj[name]; let los; const warten = new Promise(r => { los = r; }); const s = { da: false, los };
      obj[name] = function () { if (nur && !nur(this)) return alt.apply(this, arguments); obj[name] = alt; s.da = true; return warten.then(() => alt.apply(this, arguments)); };
      return s;
    },
    ablegen(dateien) { const dt = new DataTransfer(); dateien.forEach(f => dt.items.add(f)); const i = document.getElementById('inAnhang'); i.files = dt.files; i.dispatchEvent(new Event('change')); },
    meldungen: [],
  };
  new MutationObserver(() => { const t = document.getElementById('toast'); if (t && t.textContent) P.meldungen.push(t.textContent); }).observe(document.body, { childList: true, subtree: true, characterData: true });
};
async function neueSeite(proAblage) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' });
  // Die Pro-App stellt vor app.js eine eingefrorene Ablage mit genau diesen neun Griffen hin (native/vault-gate.js) — ohne DB.aendern
  if (proAblage) await ctx.route(/assets\/db\.js/, async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: await a.text() + `
    ;(() => { const o = WFP.DB; WFP.DB = Object.fromEntries(['all','keys','get','put','del','vektorenWeg','putFile','getFile','persist'].map(m => [m, async (...a) => { const k = structuredClone(a); await new Promise(r => setTimeout(r, 1)); return o[m](...k); }])); })();` }); });
  const page = await ctx.newPage(); page.on('pageerror', e => fehler.push(String(e)));
  const laden = async () => { await page.goto(URL0); await page.waitForFunction(() => window.__wfpdf && window.PDFLib && window.pdfjsLib, null, { timeout: 30000 }); await page.evaluate(helfer); };
  await laden();
  return { ctx, page, laden };
}

try {
  for (const pro of [false, true]) {
    const wo = pro ? 'Ablage wie in der Pro-App: ' : '';
    console.log(pro ? '— Ablage wie in der Pro-App (ohne DB.aendern)' : '— eigene Ablage');
    const { ctx, page, laden } = await neueSeite(pro);
    ok(wo + 'Ausgangslage: DB.aendern ' + (pro ? 'fehlt' : 'ist da'), await page.evaluate(p => (typeof WFP.DB.aendern === 'function') === !p, pro));
    const ids = await page.evaluate(async () => ({ a: await __probe.neu('Akte-A.pdf', 'Dokument A', 1), b: await __probe.neu('Akte-B.pdf', 'Dokument B', 2) }));
    const vorher = await page.evaluate(async i => ({ a: await __probe.summe(i.a), b: await __probe.summe(i.b) }), ids);

    const STELLEN = pro ? ['PDF bauen'] : ['Datei lesen', 'PDF laden', 'PDF bauen', 'PDF öffnen', 'Foto umwandeln'];
    for (const stelle of STELLEN) {
      const r = await page.evaluate(async ({ ids, stelle }) => {
        const P = __probe; await P.offen(ids.a); P.meldungen.length = 0;
        const datei = stelle === 'Foto umwandeln' ? await P.foto() : await P.datei('Anhang.pdf', 'Anhang', stelle === 'PDF öffnen' ? 2 : 1);   // drei Seiten hat dann NUR das neu gebaute PDF: das Lesen von B im Hintergrund trifft die Schranke nicht
        const s = stelle === 'Datei lesen' ? P.schranke(Blob.prototype, 'arrayBuffer')
          : stelle === 'PDF laden' ? P.schranke(PDFLib.PDFDocument, 'load')
          : stelle === 'PDF bauen' ? P.schranke(PDFLib.PDFDocument.prototype, 'save')
          : stelle === 'PDF öffnen' ? null : P.schranke(WFP.Export, 'bilderZuPdf');
        let g = s;
        if (!g) { // erst nach dem Bauen scharf stellen, sonst träfe die Schranke das Öffnen von B
          const alt = PDFLib.PDFDocument.prototype.save; PDFLib.PDFDocument.prototype.save = async function () { const x = await alt.apply(this, arguments); PDFLib.PDFDocument.prototype.save = alt; g = P.schranke(Object.getPrototypeOf(__wfpdf.S.pdf), 'getPage', p => p.numPages === 3); return x; };
        }
        P.ablegen([datei]);
        const erreicht = await P.bis(() => g && g.da);
        const da = await P.offen(ids.b);
        g && g.los();
        await P.bis(() => P.meldungen.some(m => /Anhängen|angehängt/.test(m)));
        await new Promise(r => setTimeout(r, 500));
        return { erreicht, da, a: await P.summe(ids.a), b: await P.summe(ids.b), offen: __wfpdf.S.doc && __wfpdf.S.doc.id === ids.b, gleich: __wfpdf.S.bytes.length === (await WFP.DB.getFile(ids.b)).length, seitenB: __wfpdf.S.doc.pages.length, meld: [...new Set(P.meldungen)] };
      }, { ids, stelle });
      ok(`${wo}Wechsel bei „${stelle}“: die Reihenfolge war erzwungen (Schranke erreicht, B offen)`, r.erreicht && r.da && r.offen, r);
      ok(`${wo}Wechsel bei „${stelle}“: B ist byte-gleich`, r.b === vorher.b, r);
      ok(`${wo}Wechsel bei „${stelle}“: A ist byte-gleich, B zeigt weiter 2 Seiten`, r.a === vorher.a && r.seitenB === 2 && r.gleich, r);
      ok(`${wo}Wechsel bei „${stelle}“: die Meldung sagt es`, r.meld.some(m => m.includes('Anhängen abgebrochen: Es ist inzwischen ein anderes Dokument offen.')) && !r.meld.some(m => /angehängt/.test(m)), r.meld);
      if (r.b !== vorher.b || r.a !== vorher.a) { // für die nächsten Stellen heil weitermessen
        Object.assign(ids, await page.evaluate(async () => ({ a: await __probe.neu('Akte-A.pdf', 'Dokument A', 1), b: await __probe.neu('Akte-B.pdf', 'Dokument B', 2) })));
        Object.assign(vorher, await page.evaluate(async i => ({ a: await __probe.summe(i.a), b: await __probe.summe(i.b) }), ids));
      }
    }
    await laden();
    const nach = await page.evaluate(async i => ({ a: await __probe.summe(i.a), b: await __probe.summe(i.b), sa: await __probe.stand(i.a), sb: await __probe.stand(i.b) }), ids);
    ok(wo + 'nach dem Neuladen: A und B byte-gleich, Seitenzahl passt zur Datei', nach.a === vorher.a && nach.b === vorher.b && nach.sa.datei === 1 && nach.sa.seiten === 1 && nach.sb.datei === 2 && nach.sb.seiten === 2, nach);

    // 2 — Wechsel, während A schon geschrieben wird
    const s2 = await page.evaluate(async ids => {
      const P = __probe; await P.offen(ids.a);
      const g = P.schranke(WFP.DB, 'putFile'); P.ablegen([await P.datei('Anhang.pdf', 'Anhang Zwei', 1)]);
      const erreicht = await P.bis(() => g.da); const auf = P.offen(ids.b);
      await new Promise(r => setTimeout(r, 300)); g.los(); const da = await auf; await new Promise(r => setTimeout(r, 700));
      return { erreicht, da, b: await P.summe(ids.b), sa: await P.stand(ids.a), sb: await P.stand(ids.b) };
    }, ids);
    ok(wo + 'Wechsel während des Schreibens: A ist ganz (Datei und Seitenzahl 2), B byte-gleich mit 2 Seiten', s2.erreicht && s2.da && s2.b === vorher.b && s2.sa.datei === 2 && s2.sa.seiten === 2 && /Anhang Zwei/.test(s2.sa.texte[1]) && s2.sb.seiten === 2, s2);

    // 2b — geschlossen, während A geschrieben wird, und sofort wieder geöffnet (zwischen Datei und Seitenzahl)
    const s2b = await page.evaluate(async pro => {
      const P = __probe, S = __wfpdf.S, id = await P.neu('Akte-H.pdf', 'Dokument H', 1); await P.offen(id);
      const g = P.schranke(WFP.DB, 'putFile'); P.ablegen([await P.datei('Anhang.pdf', 'Anhang H', 1)]); const erreicht = await P.bis(() => g.da);
      document.getElementById('edZurueck').click(); const zu = await P.bis(() => !S.doc);
      const g2 = pro ? null : P.schranke(WFP.DB, 'aendern'); g.los(); const zwischen = pro || await P.bis(() => g2.da);
      __wfpdf.oeffneDok(id); await new Promise(r => setTimeout(r, 400)); if (g2) g2.los(); await P.bis(() => S.doc && S.doc.id === id && S.pdf && S.pdf.numPages === 2);
      return { erreicht, zu, zwischen, offen: S.doc && S.doc.pages.length, a: await P.stand(id) };
    }, pro);
    ok(wo + 'geschlossen während des Schreibens: Datei und Seitenzahl sind beide 2', s2b.erreicht && s2b.zu && s2b.zwischen && s2b.a.datei === 2 && s2b.a.seiten === 2, s2b);
    ok(wo + 'sofort wieder geöffnet: der Editor zeigt beide Seiten', s2b.offen === 2, s2b);

    // 3 — geschlossen
    const s3 = await page.evaluate(async ids => {
      const P = __probe; await P.offen(ids.b); P.meldungen.length = 0; const anhang = await P.datei('Anhang.pdf', 'Anhang', 1), g = P.schranke(PDFLib.PDFDocument.prototype, 'save'); P.ablegen([anhang]);
      await P.bis(() => g.da); document.getElementById('edZurueck').click(); const zu = await P.bis(() => !__wfpdf.S.doc); g.los();
      await P.bis(() => P.meldungen.some(m => /Anhängen/.test(m))); return { zu, b: await P.summe(ids.b), meld: [...new Set(P.meldungen)] };
    }, ids);
    ok(wo + 'Dokument geschlossen: nichts geschrieben, ruhige Meldung', s3.zu && s3.b === vorher.b && s3.meld.some(m => m.includes('Anhängen abgebrochen: Das Dokument ist nicht mehr offen.')), s3);

    // 4 — die Datei hat sich inzwischen geändert (so ersetzt z. B. die Textschicht der Pro-App die Bytes)
    const s4 = await page.evaluate(async ids => {
      const P = __probe, S = __wfpdf.S; await P.offen(ids.b); const anhang = await P.datei('Anhang.pdf', 'Anhang Vier', 1), g = P.schranke(PDFLib.PDFDocument.prototype, 'save'); P.ablegen([anhang]);
      await P.bis(() => g.da); const anders = await P.pdf('Dokument B geaendert', 2); await WFP.DB.put('files', { id: ids.b, bytes: anders }); S.bytes = anders; g.los();
      await P.bis(async () => (await WFP.DB.get('docs', ids.b)).pages.length === 3); return P.stand(ids.b);
    }, ids);
    ok(wo + 'Datei inzwischen geändert: neu gerechnet, die Änderung UND der Anhang sind drin', s4.datei === 3 && s4.seiten === 3 && /geaendert/.test(s4.texte[0]) && /Anhang Vier/.test(s4.texte[2]), s4);

    // 5 — zweimal zugleich
    const s5 = await page.evaluate(async () => {
      const P = __probe; const c = await P.neu('Akte-C.pdf', 'Dokument C', 1); await P.offen(c);
      const g = P.schranke(WFP.DB, 'putFile'); const eins = await P.datei('1.pdf', 'Anhang Eins', 1), zwei = await P.datei('2.pdf', 'Anhang Zwei', 1);
      P.ablegen([eins]); P.ablegen([zwei]); await P.bis(() => g.da); await new Promise(r => setTimeout(r, 700)); g.los();
      await P.bis(async () => (await WFP.DB.get('docs', c)).pages.length === 3, 6000); return P.stand(c);
    });
    ok(wo + 'zweimal zugleich angehängt: beide Anhänge sind drin', s5.datei === 3 && s5.seiten === 3 && s5.texte.some(t => /Eins/.test(t)) && s5.texte.some(t => /Zwei/.test(t)), s5);

    if (!pro) {
      // 6 — über „Seiten fotografieren“ (der Scanner ist gestellt, sein fertig() ist echt)
      const s6 = await page.evaluate(async () => {
        const P = __probe; const a = await P.neu('Akte-D.pdf', 'Dokument D', 1), b = await P.neu('Akte-E.pdf', 'Dokument E', 1); const o = { id: 'ordner-a', name: 'Ordner A' }; await WFP.DB.put('folders', o); __wfpdf.S.ordner.push(o); const da = await WFP.DB.get('docs', a); da.folderId = o.id; await WFP.DB.put('docs', da); const vb = await P.summe(b), va = await P.summe(a);
        const alt = WFP.Scanner.oeffnen; let opt = null; WFP.Scanner.oeffnen = o => { opt = o; }; await P.offen(a); P.meldungen.length = 0;
        __wfpdf.dlg.scanStarten('anhang', 'kamera'); WFP.Scanner.oeffnen = alt; await P.offen(b); const scan = async name => { const d = (await WFP.DB.all('docs')).find(x => x.name === name); return d ? { ordner: d.folderId, text: (await P.stand(d.id)).texte[0] } : null; };
        await opt.fertig(await P.pdf('Scan', 1), { name: 'Scan Eins' });
        const w = { a: await P.summe(a) === va, b: await P.summe(b) === vb, offen: __wfpdf.S.doc.id === b, eigen: await scan('Scan Eins'), meld: [...new Set(P.meldungen)] };
        // Wechsel erst, während schon gerechnet wird — und einmal scheitert das Rechnen
        for (const [name, tun] of [['Scan Zwei', 'wechsel'], ['Scan Drei', 'fehler']]) {
          WFP.Scanner.oeffnen = x => { opt = x; }; await P.offen(a); __wfpdf.dlg.scanStarten('anhang', 'kamera'); WFP.Scanner.oeffnen = alt; const bytes = await P.pdf(name, 1); P.meldungen.length = 0;
          if (tun === 'wechsel') { const g = P.schranke(PDFLib.PDFDocument.prototype, 'save'); const l = opt.fertig(bytes, { name }); await P.bis(() => g.da); await P.offen(b); g.los(); await l; }
          else { const s0 = PDFLib.PDFDocument.prototype.save; PDFLib.PDFDocument.prototype.save = async () => { PDFLib.PDFDocument.prototype.save = s0; throw new Error('Probe'); }; await opt.fertig(bytes, { name }); }
          w[tun] = { a: await P.summe(a) === va, b: await P.summe(b) === vb, eigen: await scan(name), meld: [...new Set(P.meldungen)] };
        }
        WFP.Scanner.oeffnen = o => { opt = o; }; await P.offen(a); __wfpdf.dlg.scanStarten('anhang', 'kamera'); WFP.Scanner.oeffnen = alt; await opt.fertig(await P.pdf('Scan', 1), { name: 'Scan' });
        w.gut = await P.stand(a); return w;
      });
      const HIER = 'Der Scan liegt als eigenes Dokument in der Bibliothek.';
      const eigen = (x, text) => x && x.ordner === 'ordner-a' && x.text.startsWith(text);
      ok('Foto/Scan-Weg: nach dem Wechsel sind A und B byte-gleich, B bleibt offen', s6.a && s6.b && s6.offen, s6);
      ok('Foto/Scan-Weg: der Scan ist ein eigenes Dokument im Ordner von A, die Meldung sagt es', eigen(s6.eigen, 'Scan Seite') && s6.meld.some(m => m.includes('Es ist inzwischen ein anderes Dokument offen. ' + HIER)), s6);
      ok('Foto/Scan-Weg: Wechsel während des Rechnens, der Scan bleibt ebenso', s6.wechsel.a && s6.wechsel.b && eigen(s6.wechsel.eigen, 'Scan Zwei') && s6.wechsel.meld.some(m => m.includes(HIER)), s6.wechsel);
      ok('Foto/Scan-Weg: scheitert das Anhängen, bleibt der Scan ebenso', s6.fehler.a && s6.fehler.b && eigen(s6.fehler.eigen, 'Scan Drei') && s6.fehler.meld.some(m => m.includes(HIER)), s6.fehler);
      ok('Foto/Scan-Weg ohne Wechsel: die Seite wird angehängt', s6.gut.datei === 2 && s6.gut.seiten === 2, s6.gut);

      // 7 — getippt und sofort gewechselt (Speichern läuft sonst erst nach 350 ms und nähme dann B)
      const s7 = await page.evaluate(async () => {
        const P = __probe, S = __wfpdf.S; const a = await P.neu('Akte-F.pdf', 'Dokument F', 1), b = await P.neu('Akte-G.pdf', 'Dokument G', 1); await P.offen(a);
        const n = document.getElementById('edName'); n.value = 'Akte F umbenannt'; n.dispatchEvent(new Event('input')); const da = await P.offen(b); await new Promise(r => setTimeout(r, 700));
        return { da, a: (await WFP.DB.get('docs', a)).name, b: (await WFP.DB.get('docs', b)).name };
      });
      ok('getippt und sofort gewechselt: der Eintrag in A bleibt, B behält seinen', s7.da && s7.a === 'Akte F umbenannt' && s7.b === 'Akte-G', s7);

      const w = await page.evaluate(() => ['Anhängen abgebrochen: Es ist inzwischen ein anderes Dokument offen.', 'Anhängen abgebrochen: Das Dokument ist nicht mehr offen.', 'Es ist inzwischen ein anderes Dokument offen. Der Scan liegt als eigenes Dokument in der Bibliothek.', 'Das Dokument ist nicht mehr offen. Der Scan liegt als eigenes Dokument in der Bibliothek.', '⚠️ Das Anhängen ging nicht. Der Scan liegt als eigenes Dokument in der Bibliothek.'].map(k => ['en', 'ru', 'ar'].map(l => (WFP.SPRACH_TEXTE[l] || {})[k] || '')));
      ok('alle Meldungen stehen in EN, RU und AR', w.every(z => z.every(t => t && !/Anhängen|Bibliothek/.test(t))), w);
    }
    await laden();
    const e = await page.evaluate(async i => ({ sa: await __probe.stand(i.a), sb: await __probe.stand(i.b) }), ids);
    ok(wo + 'nach dem Neuladen passen Datei und Seitenzahl bei A und B', e.sa.datei === 2 && e.sa.seiten === 2 && e.sb.datei === 3 && e.sb.seiten === 3, e);
    await ctx.close();
  }
  ok('keine Skriptfehler auf der Seite', !fehler.length, fehler);
} catch (e) { ok('die Probe läuft durch', false, String(e.stack || e)); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
