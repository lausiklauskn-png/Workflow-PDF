/* Gegenprobe zu tests/pruefkern-gedreht.mjs: in WEGWERF-KOPIEN von assets/pruefer-anhang.js je ein Stück der Behebung (oder des Schutzes)
   wegnehmen; jeder Fall muss die Probe mit passender roter Zeile umwerfen. Der Arbeitsbaum bleibt unberührt (anders als gegenprobe.sh).
   NUR_ANKER=1 prüft nur die Anker, NUR_FALL="…" nur passende Fälle. Zwei Fälle laufen zugleich (PARALLEL=1: nacheinander). */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATEI = "assets/pruefer-anhang.js", heil = fs.readFileSync(path.join(WURZEL, DATEI), "utf8");
const PROBE = ["tests/smoke_gedreht.mjs", "tests/pruefkern-gedreht.mjs"].map((p) => path.join(WURZEL, p)).find((p) => fs.existsSync(p));
const FAELLE = [
  { name: "jedes Stück gilt wieder als waagerecht", a: "return vp.convertToViewportPoint(t[4] + rx * a + hx * b, t[5] + ry * a + hy * b);", e: "return vp.convertToViewportPoint(t[4] + a, t[5] + b);", trifft: /RUHIG: .*90°/ },
  { name: "schräger Text: das ganze umschließende Rechteck zählt als Kasten", a: "if (a < 0 || a > 1 || e < 0 || e > 1) continue;", e: "", trifft: /Punkte dicht daneben/ },
  { name: "winzig wird am umschließenden Rechteck gemessen, nicht quer zur Schrift", a: "(k.dick === undefined ? k.y1 - k.y0 : k.dick) < GEGEN_MIN_PX", e: "k.y1 - k.y0 < GEGEN_MIN_PX", trifft: /winzig .*senkrecht/ },
  { name: "gedrehte Wörter werden nicht nachgelesen", a: "Math.abs(k.grad) > 2 && versteckt", e: "false && versteckt", trifft: /blasse/ },
  { name: "die Leinwand wird in die falsche Richtung gedreht", a: "var b = -grad * Math.PI / 180", e: "var b = grad * Math.PI / 180", trifft: /blasse/ },
  { name: "reine Ziffern sind wieder ein Befund", a: "if (nurZiffern(rest, unsichtbar)) {", e: "if (false) {", trifft: /ZIFFERN:/ },
  { name: "die unsichtbare Nummer wird ganz verschwiegen", a: 'hinweise.push("Seite " + nr + ": " + rest.length + " Ziffernfolgen', e: 'String("Seite " + nr + ": " + rest.length + " Ziffernfolgen', trifft: /ZIFFERN:/ },
  { name: "SCHUTZ: jede versteckte Stelle mit Ziffern gilt als harmlos", a: "!versteckt.every(function (w) { return /^[0-9]+$/.test(w); })", e: "!versteckt.some(function (w) { return /^[0-9]+$/.test(w); })", auch: [["!/^[0-9\\s.,:;\\/()+#*_|<>\\u2013-]*$/.test(alles)", "false"]], trifft: /SCHUTZ: .*(vermischt|EIN Wort)/ },
  { name: "SCHUTZ: unsichtbare Buchstaben neben den Ziffern zählen nicht", a: "!/^[0-9\\s.,:;\\/()+#*_|<>\\u2013-]*$/.test(alles)", e: "false", trifft: /SCHUTZ: (Ziffern und Wörter in getrennten|unsichtbare Nummer, daneben)/ },
  { name: "SCHUTZ: beliebig viele Ziffern sind harmlos (Text in Zeichennummern)", a: "gruppen.length <= ZIFFERN_GRUPPEN_MAX && gruppen.join(\"\").length <= ZIFFERN_MAX", e: "true", trifft: /Zeichennummern/ },
  { name: "SCHUTZ: gedrehter Text wird gar nicht mehr verglichen", a: "return da.length > 0 && da.every(", e: "return da.length > 0 && !da[0].grad && da.every(", trifft: /SCHUTZ: .*senkrecht/ },
];
const zahl = (a) => heil.split(a).length - 1;
const paare = (f) => [[f.a, f.e], ...(f.auch || [])], lebt = (f) => paare(f).every(([a]) => zahl(a) === 1);
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
if (process.env.NUR_ANKER) {
  for (const f of FAELLE) if (!lebt(f)) { tot++; console.log("  ☠ TOTER ANKER: " + f.name); }
  console.log(`${FAELLE.length} Anker geprüft · ${tot} tot`); process.exit(tot ? 1 : 0);
}
/* Die Probe braucht nur assets/pruefer-*.js, vendor/ und pdf-lib: Skripte kopieren, vendor/ verlinken */
function kopieAnlegen() {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), "gp-gedreht-")); fs.mkdirSync(path.join(k, "assets"));
  for (const n of ["formate", "mail", "anhang"]) fs.copyFileSync(path.join(WURZEL, `assets/pruefer-${n}.js`), path.join(k, `assets/pruefer-${n}.js`));
  fs.symlinkSync(path.join(WURZEL, "vendor"), path.join(k, "vendor"));
  if (fs.existsSync(path.join(WURZEL, "tests/vendor"))) { fs.mkdirSync(path.join(k, "tests")); fs.symlinkSync(path.join(WURZEL, "tests/vendor"), path.join(k, "tests/vendor")); }
  return k;
}
const lauf = (k) => new Promise((ok) => { const p = spawn("node", [PROBE], { env: { ...process.env, WURZEL: k, NUR_FALL: "" }, timeout: 300000 }); let aus = ""; p.stdout.on("data", (x) => { aus += x; }); p.on("close", (status) => ok({ status, aus })); });
{ const k = kopieAnlegen(), b = await lauf(k); fs.rmSync(k, { recursive: true, force: true }); if (b.status !== 0) { console.log("Ausgangslage ist nicht grün (Rückgabe " + b.status + ")\n" + b.aus.slice(-1200)); process.exit(2); } }
const rest = FAELLE.filter((f) => !process.env.NUR_FALL || f.name.includes(process.env.NUR_FALL));
await Promise.all(Array.from({ length: Math.max(1, +(process.env.PARALLEL || 2)) }, async () => {
  const k = kopieAnlegen();
  try { while (rest.length) {
    const f = rest.shift(); if (!lebt(f)) { tot++; console.log("  ☠ TOTER ANKER: " + f.name); continue; }
    fs.writeFileSync(path.join(k, DATEI), paare(f).reduce((t, [a, e]) => t.replace(a, () => e), heil));
    const rote = (await lauf(k)).aus.split("\n").filter((l) => l.includes("✗ ROT"));
    if (!rote.length) { durch++; console.log("  ✗ DURCHGERUTSCHT: " + f.name); }
    else if (!rote.some((l) => f.trifft.test(l))) { falsch++; console.log("  ⚠ AUS FALSCHEM GRUND: " + f.name + "\n      " + rote.join("\n      ").slice(0, 500)); }
    else { gefangen++; console.log("  ✓ gefangen: " + f.name + "  (" + rote.length + " rot)"); }
  } } finally { fs.rmSync(k, { recursive: true, force: true }); }
}));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
