/* Herkunft der übernommenen Kerne (ohne Browser).
   1. Lesekern (assets/lesekern/): jede Datei byte-gleich mit dem Pin in lesekern-herkunft.json UND mit den Pins der Quelle
      (assets/lesekern/HERKUNFT.json, von Workflow-PDF-Pro selbst geschrieben); keine Datei zu viel, keine zu wenig.
   2. Stapel-Kern (assets/stapel/*.js): Quelle tools/stapel-quelle/*.ts unverändert (Pin), Ergebnis = Werkzeug von heute.
   Gegenprobe: node tests/gegenprobe_stapel.mjs (ein Byte ändern → rot). */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 600) : '')); } };
const sha = (b) => createHash('sha256').update(b).digest('hex');

console.log('— Lesekern');
const pin = JSON.parse(fs.readFileSync(path.join(WURZEL, 'lesekern-herkunft.json'), 'utf8'));
const quellPin = JSON.parse(fs.readFileSync(path.join(WURZEL, 'assets/lesekern/HERKUNFT.json'), 'utf8'));
ok('Quelle benannt: Workflow-PDF-Pro mit vollem Commit', pin.quelle && pin.quelle.repo === 'lausiklauskn-png/Workflow-PDF-Pro' && /^[0-9a-f]{40}$/.test(pin.quelle.commit), pin.quelle);
const da = {};
(function gehe(rel) { for (const n of fs.readdirSync(path.join(WURZEL, 'assets/lesekern', rel)).sort()) { const r = rel ? rel + '/' + n : n; if (fs.statSync(path.join(WURZEL, 'assets/lesekern', r)).isDirectory()) gehe(r); else da[r] = sha(fs.readFileSync(path.join(WURZEL, 'assets/lesekern', r))); } })('');
const falsch = Object.entries(pin.dateien).filter(([r, d]) => da[r] !== d.sha256).map(([r]) => r);
ok('jede Datei byte-gleich mit lesekern-herkunft.json', !falsch.length, falsch);
const fremd = Object.keys(da).filter((r) => !pin.dateien[r]);
ok('keine Datei ohne Pin im Ordner', !fremd.length, fremd);
const quellFalsch = Object.entries(quellPin.dateien).filter(([r, d]) => da[r] !== d.sha256).map(([r]) => r);
ok('jede Datei auch gleich den Pins der Quelle (HERKUNFT.json aus Workflow-PDF-Pro)', !quellFalsch.length && Object.keys(quellPin.dateien).length >= 10, quellFalsch);
ok('seite-putzen.js gleich dem Hauptpin der Quelle', da['seite-putzen.js'] === quellPin.sha256, { ist: da['seite-putzen.js'], pin: quellPin.sha256 });
for (const n of ['seite-putzen.js', 'paddle-leser.js', 'modelle/paddle-det-v4-mobil.onnx', 'modelle/paddle-latin-v5-mobil-rec.onnx', 'onnxruntime/ort.wasm.min.js', 'onnxruntime/ort-wasm-simd-threaded.wasm'])
  ok('vorhanden: ' + n, !!da[n]);

console.log('— Prüfkern (Auslieferungsprüfer)');
const ppin = JSON.parse(fs.readFileSync(path.join(WURZEL, 'pruefer-herkunft.json'), 'utf8'));
ok('Quelle benannt: Auslieferung-Pruefer mit vollem Commit', ppin.quelle && ppin.quelle.repo === 'lausiklauskn-png/Auslieferung-Pruefer' && /^[0-9a-f]{40}$/.test(ppin.quelle.commit), ppin.quelle);
const pfalsch = Object.entries(ppin.dateien).filter(([n, d]) => sha(fs.readFileSync(path.join(WURZEL, 'assets', n))) !== d.sha256).map(([n]) => n);
ok('pruefer-anhang/-mail/-formate byte-gleich mit pruefer-herkunft.json', Object.keys(ppin.dateien).length === 3 && !pfalsch.length, pfalsch);
const eing = fs.readFileSync(path.join(WURZEL, 'tests/eingang.mjs'), 'utf8');
ok('dieselben Pins auch in tests/eingang.mjs', Object.entries(ppin.dateien).every(([n, d]) => eing.includes(`'${n}': '${d.sha256}'`)));
ok('Prüfkern mit Seitengrenze als Einstellung (pruefe(name, bytes, opt), ocrSeitenMax)', /function pruefe\(name, bytes, opt\)/.test(fs.readFileSync(path.join(WURZEL, 'assets/pruefer-anhang.js'), 'utf8')) && /ocrSeitenMax/.test(fs.readFileSync(path.join(WURZEL, 'assets/pruefer-anhang.js'), 'utf8')));

console.log('— PDFs ohne Reste (Workflow-PDF-Pro)');
const rpin = JSON.parse(fs.readFileSync(path.join(WURZEL, 'pdf-rein-herkunft.json'), 'utf8'));
ok('Quelle benannt: Workflow-PDF-Pro mit vollem Commit', rpin.quelle && rpin.quelle.repo === 'lausiklauskn-png/Workflow-PDF-Pro' && /^[0-9a-f]{40}$/.test(rpin.quelle.commit), rpin.quelle);
ok('pro-pdf-rein.js byte-gleich mit pdf-rein-herkunft.json', sha(fs.readFileSync(path.join(WURZEL, 'assets/pro-pdf-rein.js'))) === rpin.sha256, rpin.sha256);
{ const h0 = fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8'), wo = s => h0.indexOf('<script defer src="' + s); ok('Reihenfolge: pdf-lib, Baustein, Anschluss', wo('vendor/pdf-lib.min.js') > 0 && wo('vendor/pdf-lib.min.js') < wo('assets/pro-pdf-rein.js') && wo('assets/pro-pdf-rein.js') < wo('assets/pdf-rein-anschluss.js')); }

console.log('— Anschluss');
const html = fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8');
const pos = (s) => html.indexOf(s);
ok('seite-putzen.js, paddle-leser.js und der Anschluss stehen vor app.js (Tesseract wird erst später geladen)',
  pos('assets/lesekern/seite-putzen.js') > 0 && pos('assets/lesekern/seite-putzen.js') < pos('assets/lesekern/paddle-leser.js') && pos('assets/lesekern/paddle-leser.js') < pos('assets/lesekern-anschluss.js') && pos('assets/lesekern-anschluss.js') < pos('assets/app.js'));
ok('kein Skript lädt tesseract.min.js im Kopf (sonst greift der Anschluss zu spät)', !/<script[^>]+tesseract\.min\.js/.test(html));
const ansch = fs.readFileSync(path.join(WURZEL, 'assets/lesekern-anschluss.js'), 'utf8');
ok('Prüfkern (pruefer-anhang.js) bleibt ungeputzt', /pruefer-anhang\\\.js/.test(ansch) && /auslassen/.test(ansch));

console.log('— Stapel-Kern');
const sh = JSON.parse(fs.readFileSync(path.join(WURZEL, 'stapel-herkunft.json'), 'utf8'));
ok('Quelle benannt: Meine-Familienakte mit vollem Commit', sh.quelle && sh.quelle.repo === 'lausiklauskn-png/Meine-Familienakte' && /^[0-9a-f]{40}$/.test(sh.quelle.commit), sh.quelle);
for (const [n, d] of Object.entries(sh.dateien)) {
  ok(`${d.quelle}: Quelle unverändert (sha256 gepinnt)`, sha(fs.readFileSync(path.join(WURZEL, d.quelle))) === d.quelleSha256);
  ok(`${d.ziel}: Ergebnis gleich dem Pin`, sha(fs.readFileSync(path.join(WURZEL, d.ziel))) === d.zielSha256);
}
const { erzeugen } = await import(path.join(WURZEL, 'tools/stapel-kern-uebernehmen.mjs'));
const neu = erzeugen();
for (const [n, d] of Object.entries(neu)) ok(`${d.ziel}: heute mit dem Werkzeug neu erzeugt = gespeichert (nur Typen entfernt)`, fs.readFileSync(path.join(WURZEL, d.ziel), 'utf8') === d.js);
const kern = await import(path.join(WURZEL, 'assets/stapel/erkennung.js') + '?t=' + Date.now());
ok('Trennblatt-Inhalt unverändert „FA-TRENNBLATT-1“', kern.TRENNBLATT_INHALT === 'FA-TRENNBLATT-1');

console.log('— Alltagswörter der Suche');
const ah = JSON.parse(fs.readFileSync(path.join(WURZEL, 'alltagswoerter-herkunft.json'), 'utf8')), al = (await import(path.join(WURZEL, 'tools/alltagswoerter-uebernehmen.mjs'))).erzeugen();
ok('Quelle benannt: Meine-Familienakte mit vollem Commit', ah.quelle.repo === 'lausiklauskn-png/Meine-Familienakte' && /^[0-9a-f]{40}$/.test(ah.quelle.commit), ah.quelle);
for (const [n, s] of Object.entries(ah.quellen)) ok(`tools/alltag-quelle/${n}: Quelle unverändert (sha256 gepinnt)`, sha(fs.readFileSync(path.join(WURZEL, 'tools/alltag-quelle', n))) === s);
ok('assets/alltagswoerter.js: heute mit dem Werkzeug neu erzeugt = gespeichert = Pin', fs.readFileSync(path.join(WURZEL, ah.ziel), 'utf8') === al.js && sha(al.js) === ah.zielSha256);

console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
