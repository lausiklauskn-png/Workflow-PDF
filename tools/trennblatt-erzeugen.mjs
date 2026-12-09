#!/usr/bin/env node
// Trennblatt zum Ausdrucken (Stapel prüfen): assets/stapel/trennblatt.pdf. Derselbe QR-Code wie in der Familienakte
// (Inhalt „FA-TRENNBLATT-1“, NIE ändern – sonst erkennt keine App das Blatt mehr); die Aufschrift trägt den App-Namen.
// Prüft, dass der erzeugte QR-Code genau TRENNBLATT_QR aus dem Stapel-Kern entspricht.
//   node tools/trennblatt-erzeugen.mjs [--pruefen]   (--pruefen: nur vergleichen; Rückgabe 1 bei Abweichung)
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kern = await import(path.join(WURZEL, 'assets/stapel/erkennung.js'));

export function qrMatrix() {
  const ctx = { self: {}, window: {} }; vm.createContext(ctx);
  vm.runInContext(readFileSync(path.join(WURZEL, 'vendor/qrcode.js'), 'utf8') + ';this.__q = typeof qrcode !== "undefined" ? qrcode : (self.qrcode || window.qrcode);', ctx);
  const q = ctx.__q(2, 'Q'); q.addData(kern.TRENNBLATT_INHALT); q.make();
  const n = q.getModuleCount(), zeilen = [];
  for (let r = 0; r < n; r++) { let s = ''; for (let c = 0; c < n; c++) s += q.isDark(r, c) ? '#' : '.'; zeilen.push(s); }
  return zeilen;
}

export async function trennblattPdf() {
  const doc = await PDFDocument.create();
  doc.setTitle('Trennblatt – Workflow PDF'); doc.setProducer('Workfloh PDF'); doc.setCreator('Workfloh PDF · Trennblatt');
  doc.setCreationDate(new Date('2026-12-09T00:00:00Z')); doc.setModificationDate(new Date('2026-12-09T00:00:00Z'));
  const seite = doc.addPage([595.28, 841.89]);
  const fett = await doc.embedFont(StandardFonts.HelveticaBold), normal = await doc.embedFont(StandardFonts.Helvetica);
  const mitte = (text, schrift, groesse, y, farbe = rgb(0, 0, 0)) => seite.drawText(text, { x: (595.28 - schrift.widthOfTextAtSize(text, groesse)) / 2, y, size: groesse, font: schrift, color: farbe });
  mitte('TRENNBLATT', fett, 72, 712);
  mitte('– Workflow PDF –', fett, 30, 664);
  const m = qrMatrix(), n = m.length;
  const qr = (feld, x0, y0) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c] === '#') seite.drawRectangle({ x: x0 + c * feld, y: y0 + (n - 1 - r) * feld, width: feld + 0.05, height: feld + 0.05, color: rgb(0, 0, 0) }); };
  qr(10, (595.28 - n * 10) / 2, 330);
  const zeilen = ['Zwischen zwei Briefe in den Scanner legen.', 'Workflow PDF trennt den Stapel an dieser Stelle', 'und lässt dieses Blatt weg.', '', 'Nur einseitig drucken – immer wieder verwendbar.', '', 'Kennung FA-TRENNBLATT-1 (auch für die Familienakte)'];
  zeilen.forEach((z, i) => z && mitte(z, normal, 16, 270 - i * 24, rgb(0.15, 0.15, 0.15)));
  qr(4, (595.28 - n * 4) / 2, 30);
  return await doc.save({ useObjectStreams: false });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const m = qrMatrix();
  if (m.join('\n') !== kern.TRENNBLATT_QR.join('\n')) { console.error('✗ der erzeugte QR-Code weicht von TRENNBLATT_QR im Stapel-Kern ab'); process.exit(1); }
  console.log(`✓ QR-Muster ${m.length}×${m.length} stimmt mit dem Stapel-Kern überein`);
  if (!process.argv.includes('--pruefen')) { writeFileSync(path.join(WURZEL, 'assets/stapel/trennblatt.pdf'), await trennblattPdf()); console.log('✓ geschrieben: assets/stapel/trennblatt.pdf'); }
}
