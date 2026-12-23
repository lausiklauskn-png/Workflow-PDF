/* Nur die eigenen Felder schreiben (1.2.5) — alle Dokumente erfunden.
   Befund: Prüfung, „Großes Dokument“-Frage und Briefkopf lasen den Datensatz, setzten EIN Feld und schrieben den GANZEN Datensatz zurück.
   Was dazwischen gespeichert wurde (Umbenennen, Feldwert), ging ohne Meldung verloren. Die Reihenfolge wird hier erzwungen: genau in dem
   Augenblick, in dem die Datenbank den Datensatz ausliefert, speichert der Editor etwas anderes (Lauscher am IndexedDB-Aufruf).
   1 Prüfung · 2 inzwischen gelöscht · 3 Frage ab 61 Seiten · 4 Briefkopf aus dem Seitentext · 5 Hand-Angabe bleibt · 6 „Neu lesen“ und „Speichern“
   7 DB.aendern selbst · 8 Ablage wie in der Pro-App ohne DB.aendern: alles läuft weiter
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
    async neu(name, n) {
      const doc = await PDFLib.PDFDocument.create(), f = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      for (let i = 0; i < n; i++) doc.addPage([595.28, 841.89]).drawText('Erfundener Brief Seite ' + (i + 1), { x: 60, y: 760, size: 14, font: f });
      return (await __wfpdf.importDateien([new File([await doc.save()], name, { type: 'application/pdf' })], null, { still: true }))[0].id;
    },
    bis: async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 20)); } return false; },
    // fertig geöffnet ist erst, wenn das NEUE PDF da ist (dasselbe Dokument kann schon offen gewesen sein)
    offen: async id => { const vor = __wfpdf.S.pdf; __wfpdf.oeffneDok(id); return P.bis(() => __wfpdf.S.doc && __wfpdf.S.doc.id === id && __wfpdf.S.pdf && __wfpdf.S.pdf !== vor && document.getElementById('sc-ed').classList.contains('on')); },
    doc: id => WFP.DB.get('docs', id),
    // Sobald die Datenbank docs/<id> das nächste Mal ausliefert, läuft tun() — vor allem, was der Leser danach schreibt
    beimLesen(id, tun) {
      const alt = IDBObjectStore.prototype.get, s = { da: false };
      IDBObjectStore.prototype.get = function (k) {
        const r = alt.apply(this, arguments);
        if (this.name === 'docs' && k === id && !s.da) { s.da = true; IDBObjectStore.prototype.get = alt; r.addEventListener('success', () => { s.fertig = tun(); }); }
        return r;
      };
      return s;
    },
    // wie der Editor: am offenen Dokument ändern und den ganzen Datensatz speichern
    tippen(id, name) { const d = __wfpdf.S.doc; d.name = name; d.fields = [{ id: 'f1', page: 0, type: 'text', label: 'Ort', x: 10, y: 10, w: 20, h: 3, value: 'Musterstadt', geprueft: true }]; d.updatedAt = new Date().toISOString(); return WFP.DB.put('docs', d); },
    // gestellter Prüfkern: hält nur bei dem Dokument an, das gerade dran ist (halt), alle anderen sind sofort fertig
    halt: null, stellen() { const E = WFP.Eingang; E.pruefen = async name => { if (name === P.halt) await new Promise(r => { P.pruefLos = r; }); return { stand: 'sauber', funde: [], angaben: [], hinweise: [], zeit: new Date().toISOString(), probe: 1 }; }; },
  };
  P.stellen();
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

    const s1 = await page.evaluate(async pro => {
      const P = __probe; P.halt = 'Brief-Eins.pdf'; const id = await P.neu('Brief-Eins.pdf', 2); await P.offen(id); await P.bis(() => P.pruefLos);
      await new Promise(r => setTimeout(r, 300));
      const s = pro ? { da: true } : P.beimLesen(id, () => P.tippen(id, 'Neuer Name')); if (pro) await P.tippen(id, 'Neuer Name');
      P.pruefLos(); P.pruefLos = null;
      await P.bis(() => __wfpdf.eingang.PRUEF.laufend.size === 0); await s.fertig; await new Promise(r => setTimeout(r, 200));
      const d = await P.doc(id); return { id, da: s.da, name: d.name, wert: d.fields.map(f => f.value), pruefung: d.pruefung && d.pruefung.stand };
    }, pro);
    ok(wo + 'Prüfung: Name und Feldwert, dazwischen gespeichert, bleiben', s1.da && s1.name === 'Neuer Name' && s1.wert[0] === 'Musterstadt', s1);
    ok(wo + 'Prüfung: der Befund steht am Dokument, auch nach dem Speichern dazwischen', s1.pruefung === 'sauber', s1);
    await laden();
    const n1 = await page.evaluate(async id => { const d = await __probe.doc(id); return { name: d.name, wert: d.fields.map(f => f.value), p: !!d.pruefung }; }, s1.id);
    ok(wo + 'nach dem Neuladen ist alles noch da', n1.name === 'Neuer Name' && n1.wert[0] === 'Musterstadt' && n1.p, n1);

    const s3 = await page.evaluate(async pro => {
      const P = __probe, id = await P.neu('Buch.pdf', 61);
      const da = await P.offen(id); return { id, da, frage: await P.bis(() => document.querySelector('[data-pruef-frage]')), gefragt: await P.bis(async () => !!(await P.doc(id)).pruefGefragt) };
    }, pro);
    ok(wo + 'Frage ab 61 Seiten: gefragt ist gemerkt', s3.da && s3.frage && s3.gefragt, s3);

    const s4 = await page.evaluate(async () => {
      const P = __probe, id = await P.neu('Brief-Vier.pdf', 1); for (const g of document.querySelectorAll('.dlg-grund')) g.remove(); await P.offen(id);
      await P.tippen(id, 'Brief Vier umbenannt');   // die Liste der Bibliothek kennt davon noch nichts
      const zeilen = [['Beispiel Handel GmbH, Musterweg 1, 12345 Musterstadt', 10, 8, 60, 2], ['Musterstadt, den 03.09.2026', 60, 20, 30, 2], ['Rechnung', 10, 30, 20, 2]];
      const neu = await WFP.BriefkopfAnsicht.setzen(id, [zeilen]); const d = await P.doc(id);
      return { id, neu, name: d.name, wert: d.fields.map(f => f.value), datum: d.briefkopf && d.briefkopf.datum && d.briefkopf.datum.wert, offen: !!(__wfpdf.S.doc.briefkopf && __wfpdf.S.doc.briefkopf.datum), knopf: document.getElementById('edBrief').textContent };
    });
    ok(wo + 'Briefkopf: Name und Feldwert aus dem Editor bleiben', s4.name === 'Brief Vier umbenannt' && s4.wert[0] === 'Musterstadt', s4);
    ok(wo + 'Briefkopf: gelesen, gespeichert, am offenen Dokument und am Knopf zu sehen', s4.neu && s4.datum === '2026-09-03' && s4.offen && /03\.09\.2026/.test(s4.knopf), s4);

    if (pro) {
      // der Rückfall steht zwischen get und put, da tippt jemand im Editor: gespeichert wird erst danach, das put nimmt nichts zurück
      const s6 = await page.evaluate(async id => {
        const P = __probe, D = WFP.DB, p = D.put; await P.offen(id); await P.bis(() => !__wfpdf.eingang.PRUEF.laufend.size && !WFP.dbRuhe?.());
        let los; const auf = new Promise(r => { los = r; }), s = { da: false }; D.put = async function (st, x) { D.put = p; s.da = true; const k = structuredClone(x); await auf; return p.call(D, st, k); };
        const lauf = WFP.dbAendern(D, 'docs', id, x => { x.probe = 'Hintergrund'; }); const erreicht = await P.bis(() => s.da);
        const n = document.getElementById('edName'); n.value = 'Im Editor umbenannt'; n.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 800)); los(); await lauf; await new Promise(r => setTimeout(r, 300));
        return { erreicht, name: (await P.doc(id)).name };
      }, s4.id);
      ok(wo + 'getippt zwischen Lesen und Schreiben des Rückfalls: der Name bleibt', s6.erreicht && s6.name === 'Im Editor umbenannt', s6);
      await ctx.close(); continue;
    }

    const s2 = await page.evaluate(async () => {
      const P = __probe; P.halt = 'Brief-Zwei.pdf'; const id = await P.neu('Brief-Zwei.pdf', 1);
      const lauf = __wfpdf.eingang.pruefungNachholen([id]); await P.bis(() => P.pruefLos); await lauf; const s = P.beimLesen(id, () => WFP.DB.del('docs', id));
      P.pruefLos(); P.pruefLos = null; await P.bis(() => !__wfpdf.eingang.PRUEF.laufend.has(id)); await s.fertig; await new Promise(r => setTimeout(r, 200));
      return { da: s.da, d: (await P.doc(id)) || null };
    });
    ok('Prüfung: ein inzwischen gelöschtes Dokument wird nicht wieder angelegt', s2.da && s2.d === null, s2);

    const s3b = await page.evaluate(async () => {
      const P = __probe, id = await P.neu('Buch-Zwei.pdf', 61);
      // oeffneDok liest den Datensatz selbst (seit 1.2.8 zweimal); erst das Lesen, bei dem das Dokument offen ist, gehört zum Merken der Frage
      const g = WFP.DB.getFile; let s = null; WFP.DB.getFile = async function (i) { const b = await g.apply(WFP.DB, arguments); if (i === id && !s) scharf(); return b; };
      const scharf = () => { s = P.beimLesen(id, () => { if (__wfpdf.S.doc && __wfpdf.S.doc.id === id) return P.tippen(id, 'Buch umbenannt'); scharf(); }); };
      await P.offen(id); await P.bis(() => document.querySelector('[data-pruef-frage]')); WFP.DB.getFile = g; await (s && s.fertig); await new Promise(r => setTimeout(r, 200));
      const d = await P.doc(id); for (const x of document.querySelectorAll('.dlg-grund')) x.remove(); return { da: s && s.da, name: d.name, gefragt: !!d.pruefGefragt };
    });
    ok('Frage ab 61 Seiten: Umbenennen dazwischen bleibt, gefragt bleibt gemerkt', s3b.da && s3b.name === 'Buch umbenannt' && s3b.gefragt, s3b);

    const s5 = await page.evaluate(async id => {
      const P = __probe, S = __wfpdf.S; await P.offen(id);
      document.getElementById('edBrief').click(); await P.bis(() => document.querySelector('[data-bk="absender"]'));
      S.doc.name = 'Während des Dialogs umbenannt'; await WFP.DB.put('docs', S.doc);
      document.querySelector('[data-bk="absender"]').value = 'Von Hand AG'; document.querySelector('[data-bk-speichern]').click();
      await P.bis(async () => { const d = await P.doc(id); return d.briefkopf && d.briefkopf.hand; }); await new Promise(r => setTimeout(r, 200));
      const hand = await P.doc(id);
      const wieder = await WFP.BriefkopfAnsicht.setzen(id, [[['Andere Firma GmbH', 10, 8, 60, 2], ['Musterstadt, den 04.10.2026', 60, 20, 30, 2]]]);
      const danach = await P.doc(id);
      await P.bis(() => !document.querySelector('[data-bk-neu]')); document.getElementById('edBrief').click(); await P.bis(() => document.querySelector('[data-bk-neu]')); document.querySelector('[data-bk-neu]').click();
      await P.bis(async () => { const d = await P.doc(id); return !(d.briefkopf && d.briefkopf.hand); }); await new Promise(r => setTimeout(r, 300)); const neu = await P.doc(id);
      return { hand: hand.briefkopf.absender.wert, name: hand.name, wieder, bleibt: danach.briefkopf.absender.wert, neuHand: !!(neu.briefkopf && neu.briefkopf.hand), neuDa: !!neu.briefkopf, neuName: neu.name };
    }, s4.id);
    ok('Briefkopf von Hand: gespeichert, Umbenennen während des Dialogs bleibt', s5.hand === 'Von Hand AG' && s5.name === 'Während des Dialogs umbenannt', s5);
    ok('Briefkopf von Hand wird vom Lesen nicht überschrieben', s5.wieder === false && s5.bleibt === 'Von Hand AG', s5);
    ok('„Neu lesen“ nimmt die Hand-Angaben zurück und liest neu', !s5.neuHand && s5.neuDa && s5.neuName === s5.name, s5);

    const s7 = await page.evaluate(async id => {
      const D = WFP.DB, v = await D.get('docs', id); const w = {};
      w.fehlt = await D.aendern('docs', 'gibt-es-nicht', d => { d.x = 1; }); w.angelegt = !!(await D.get('docs', 'gibt-es-nicht'));
      w.nein = await D.aendern('docs', id, d => { d.name = 'verworfen'; return false; }); w.name = (await D.get('docs', id)).name === v.name;
      w.wurf = await D.aendern('docs', id, d => { d.name = 'halb'; throw new Error('Probe'); }).then(() => 'kein Fehler', e => e.message); w.nachWurf = (await D.get('docs', id)).name === v.name;
      await Promise.all(Array.from({ length: 20 }, (_, i) => D.aendern('docs', id, d => { d.zahl = (d.zahl || 0) + 1; }))); w.zahl = (await D.get('docs', id)).zahl; return w;
    }, s4.id);
    ok('DB.aendern: legt nichts an, schreibt bei false und bei einem Fehler nichts, 20 zugleich gehen nicht verloren', s7.fehlt === null && !s7.angelegt && s7.nein === null && s7.name && s7.wurf === 'Probe' && s7.nachWurf && s7.zahl === 20, s7);
    await ctx.close();
  }
  ok('keine Skriptfehler auf der Seite', !fehler.length, fehler);
} catch (e) { ok('die Probe läuft durch', false, String(e.stack || e)); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
