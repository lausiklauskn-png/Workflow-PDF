// ÜBERNOMMEN aus Workflow-PDF-Pro (tools/native/test-pdf-rein-laden.mjs) mit tools/pdf-rein-uebernehmen.mjs — nie hier ändern. WURZEL=<Ordner> misst eine andere Kopie.
// Laden des Bausteins pro-pdf-rein.js: vor pdf-lib, danach, doppelt, neuere Fassung löst ältere ab, CommonJS, ohne window (iframe/Worker); grund-Kennungen.
import test from './hilfe/knapp-test.mjs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = process.env.WURZEL || join(fileURLToPath(import.meta.url), '../..');
const vendor = join(root, 'vendor'), LIB = readFileSync(join(vendor, readdirSync(vendor).find(n => /^pdf-lib.*\.js$/.test(n))), 'utf8'), DATEI = join(root, 'assets/pro-pdf-rein.js'), REIN = readFileSync(DATEI, 'utf8');
const F = +/var FASSUNG = (\d+),/.exec(REIN)[1];
const welt = (...skripte) => { const w = vm.createContext({ TextDecoder, TextEncoder, setTimeout, console, atob, btoa }); vm.runInContext('var self = globalThis;', w); for (const s of skripte) vm.runInContext(s, w); return w; };
const PROBE = `(async () => { const d = await PDFLib.PDFDocument.create(); d.addPage(); const h = await d.embedFont('Helvetica'), p = d.addPage(); p.drawText('GEHEIM', { font: h }); d.addPage(); d.removePage(1); const b = await d.save({ useObjectStreams: false }), t = new TextDecoder('latin1').decode(b); return [(t.match(/\\/Type\\s*\\/Page(?![a-z])/g) || []).length, PDFLib.PDFDocument.prototype.save.__wfpRein]; })()`;
const lauf = async (...s) => { const w = welt(...s); await new Promise(r => setTimeout(r, 5)); return [...await vm.runInContext(PROBE, w)]; };
test('vor pdf-lib, danach, doppelt', async () => {
  assert.deepEqual(await lauf(LIB, REIN), [2, F]); assert.deepEqual(await lauf(REIN, LIB), [2, F]); assert.deepEqual(await lauf(REIN, REIN, LIB, REIN), [2, F]);
  const w = welt(REIN); assert.equal(vm.runInContext('globalThis.PDFLib', w), undefined, 'bis pdf-lib da ist: undefined'); vm.runInContext(LIB, w); const d = vm.runInContext("Object.getOwnPropertyDescriptor(globalThis, 'PDFLib')", w); assert.ok(d.configurable && d.enumerable); assert.equal(vm.runInContext("typeof PDFLib.PDFDocument + ('PDFLib' in globalThis)", w), 'functiontrue'); vm.runInContext('PDFLib = undefined', w); assert.equal(vm.runInContext('globalThis.PDFLib', w), undefined, 'überschreibbar'); vm.runInContext(LIB, w); await new Promise(r => setTimeout(r, 5)); assert.deepEqual([...await vm.runInContext(PROBE, w)], [2, F], 'ein später nachgeladenes zweites pdf-lib auch');
  const v = welt("var gesetzt = 0, wert; Object.defineProperty(globalThis, 'PDFLib', { configurable: true, get() { return wert; }, set(x) { gesetzt++; wert = x; } });", REIN, LIB); await new Promise(r => setTimeout(r, 5)); assert.equal(vm.runInContext('gesetzt', v), 1, 'vorhandene Definition bleibt in Kraft'); assert.deepEqual([...await vm.runInContext(PROBE, v)], [2, F]);
});
test('eine ältere Fassung wird abgelöst, nie doppelt umhüllt', async () => {
  const alt = REIN.replace(`var FASSUNG = ${F},`, 'var FASSUNG = 2,'); assert.notEqual(alt, REIN); assert.deepEqual(await lauf(LIB, alt, REIN), [2, F]); assert.deepEqual(await lauf(LIB, REIN, alt), [2, F]);
  const w = welt(LIB, alt, REIN); assert.equal(vm.runInContext('typeof PDFLib.PDFDocument.prototype.save.__kern.__kern', w), 'undefined');
});
test('CommonJS und grund-Kennungen', async () => {
  const m = { exports: {} }; new Function('module', 'exports', REIN)(m, m.exports); const R = m.exports, w = welt(LIB), L = vm.runInContext('PDFLib', w); assert.equal(R.speichernUmhuellen(L), true); const enc = s => new TextEncoder().encode(s), kopf = '%PDF-1.7 pdf-lib /Type /Page /Type /Page startxref ';
  const k = await R.bytes(enc(kopf), L, { seiten: 1 }); assert.deepEqual([k.grund, k.geaendert, k.verdacht], ['unlesbar', false, true]);
  assert.equal((await R.bytes(enc('%PDF ganz fremd'), L)).grund, '', 'fremd: unberührt, ohne Warnung');
  const neu = async f => { const d = await L.PDFDocument.create(); d.addPage(); f(d); return L.PDFDocument.prototype.save.__kern.call(d); }, sig = d => d.context.register(d.context.obj({ Type: 'Sig', ByteRange: [0, 1, 2, 3], Contents: L.PDFHexString.of('00') }));
  const g = async (f, o) => { const r = await R.bytes(await neu(f), L, o); return [r.grund, r.geaendert]; };
  assert.deepEqual(await g(d => { d.catalog.set(L.PDFName.of('Perms'), sig(d)); }, { geaendert: true }), ['unterschrieben', false]);
  assert.deepEqual(await g(d => { d.context.register(d.context.stream('/ByteRange [0 1 2 3]')); d.context.register(d.context.stream('BT (Rest) Tj ET')); }, {}), ['', true], 'nur das Wort /ByteRange in einem Strom: keine Unterschrift');
  const roh = new TextDecoder('latin1').decode(await L.PDFDocument.create().then(d => { d.addPage(); return L.PDFDocument.prototype.save.__kern.call(d, { useObjectStreams: false }); })).replace(/trailer\s*<</, m => m + '\n/Encrypt 99 0 R'); const v = await R.bytes(Uint8Array.from(roh, c => c.charCodeAt(0)), L, { geaendert: true }); assert.equal(v.geaendert, false); assert.ok(['verschluesselt', 'unlesbar'].includes(v.grund), v.grund);
  const s = await L.PDFDocument.create(); s.addPage(); const sb = await s.save(); assert.equal(R.istSauber(sb), true); assert.equal((await R.bytes(sb, L, { geaendert: true })).bytes, sb);
});
