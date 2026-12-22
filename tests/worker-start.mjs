/* Worker beim Start (1.2.9): in der Windows-Hülle (tauri.localhost) fasst er die eigenen Dateien nicht an, im Browser versucht er einen gescheiterten Abruf
   einmal neu. Das echte sw.js läuft mit gestelltem Hostnamen, Vorrat und Netz — ohne Browser, ohne Uhr-Glück.
   WURZEL=<Ordner> prüft einen anderen Stand · Gegenprobe: node tests/gegenprobe_worker-start.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const WURZEL = process.env.WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SW = fs.readFileSync(path.join(WURZEL, 'sw.js'), 'utf8');
let gruen = 0, rot = 0;
const ok = (name, bed, info) => { if (bed) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT: ' + name + (info !== undefined ? ' → ' + JSON.stringify(info).slice(0, 400) : '')); } };
const MODELL = 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js', FASSUNG = (SW.match(/const CACHE_VERSION = '([^']+)'/) || [])[1];
// hole() liefert null (Worker hat sich herausgehalten) oder { da: <Antwort> }
/* scheitern: so viele Abrufe schlagen zuerst fehl (Infinity = kein Netz) */
function worker(ursprung, { scheitern = 0, vorrat = {} } = {}) {
  const abrufe = [], hoert = {}, V = new Map(Object.entries(vorrat).map(([n, l]) => [n, new Map(l.map(u => [u, { ok: true, status: 200, aus: 'vorrat', clone() { return this; } }]))]));
  const url = r => new URL(typeof r === 'string' ? r : r.url, ursprung + '/').href;
  const kiste = n => { if (!V.has(n)) V.set(n, new Map()); const m = V.get(n); return { match: async r => m.get(url(r)), put: async (r, a) => { m.set(url(r), a); }, add: async r => { m.set(url(r), await netz(r)); } }; };
  const netz = async r => { abrufe.push(url(r)); if (abrufe.length <= scheitern) throw new TypeError('Failed to fetch'); return { ok: true, status: 200, aus: 'netz', clone() { return this; } }; };
  const self = { location: new URL(ursprung + '/sw.js'), addEventListener: (n, f) => { hoert[n] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };
  vm.runInNewContext(SW, { self, caches: { open: async n => kiste(n), keys: async () => [...V.keys()], delete: async n => V.delete(n), match: async r => { for (const m of V.values()) if (m.has(url(r))) return m.get(url(r)); } }, fetch: netz, URL, Promise, setTimeout, Response, Request: class { constructor(u) { this.url = url(u); } }, console });
  const ereignis = async (name, felder = {}) => { let warte = null, antwort = null; hoert[name](Object.assign({ waitUntil: p => { warte = p; }, respondWith: p => { antwort = p; } }, felder)); await warte; if (antwort) antwort.catch(() => {}); return antwort && { da: antwort }; };
  return { abrufe, V, install: () => ereignis('install'), activate: () => ereignis('activate'), hole: (u, mehr = {}) => ereignis('fetch', { request: Object.assign({ method: 'GET', mode: 'no-cors', url: new URL(u, ursprung + '/').href }, mehr) }) };
}
const T = 'http://tauri.localhost', B = 'https://beispiel.example';
{ const w = worker(T, { scheitern: Infinity }); await w.install(); ok('Windows: beim Installieren wird keine Schale abgelegt', !w.V.size && !w.abrufe.length, [...w.V.keys()]);
  for (const [was, u, m] of [['die Seite', '/', { mode: 'navigate' }], ['eine Datei der Hülle', '/native/native-vault.js?v=abc123'], ['eine Datei des Kerns', '/assets/app.js?v=88'], ['version.json', '/version.json']]) ok(`Windows: ${was} rührt der Worker nicht an, auch wenn sein Netz ausfällt`, await w.hole(u, m) === null && !w.abrufe.length); }
{ const w = worker('https://tauri.localhost', { scheitern: Infinity, vorrat: { [FASSUNG]: ['https://tauri.localhost/assets/app.js?v=1'] } }); ok('Windows: auch aus einem vorhandenen Vorrat liefert er nichts (Wechsel von einem alten Worker)', await w.hole('/assets/app.js?v=1') === null); }
{ const w = worker(T, { vorrat: { 'workfloh-pdf-v100': ['http://tauri.localhost/index.html'], 'workfloh-pdf-modell-v1': [MODELL], 'fremde-app-v3': ['http://x/'] } }); await w.activate(); ok('Windows: die Schale eines alten Workers wird weggeräumt, Modell und Fremdes bleiben', JSON.stringify([...w.V.keys()]) === '["workfloh-pdf-modell-v1","fremde-app-v3"]', [...w.V.keys()]); }
{ const w = worker(T, { scheitern: Infinity, vorrat: { 'workfloh-pdf-modell-v1': [MODELL] } }), a = await w.hole(MODELL); ok('Windows: das Programm fürs Sprachmodell kommt weiter aus dem Vorrat (Suche nach Bedeutung ohne Netz)', a && (await a.da).aus === 'vorrat'); }
{ const w = worker('https://localhost'); await w.install(); ok('Android: unverändert, die Schale wird abgelegt', (w.V.get(FASSUNG) || new Map()).size > 20); ok('Android: … und eine Datei kommt daraus', (await (await w.hole('/index.html')).da).aus === 'netz' && w.abrufe.filter(u => /index\.html/.test(u)).length === 1); }
{ const w = worker(B, { scheitern: 1 }), a = await w.hole('/assets/neu.js?v=9'); ok('Browser: scheitert ein Abruf, klappt der zweite Versuch', (await a.da.catch(() => null) || {}).aus === 'netz' && w.abrufe.length === 2, w.abrufe); }
{ const w = worker(B, { scheitern: Infinity }); let e = null; try { await (await w.hole('/assets/neu.js?v=9')).da; } catch (x) { e = x; } ok('Browser: nach zwei Versuchen geht der Fehler durch', !!e && w.abrufe.length === 2, w.abrufe); }
{ const w = worker(B, { scheitern: 1 }), a = await w.hole('/', { mode: 'navigate' }); ok('Browser: die Seite selbst wird ohne Vorrat auch noch einmal versucht, genau einmal', (await a.da.catch(() => null) || {}).aus === 'netz' && w.abrufe.length === 2, w.abrufe); }
{ const w = worker(B, { scheitern: Infinity, vorrat: { [FASSUNG]: [B + '/index.html'] } }), a = await w.hole('/', { mode: 'navigate' }); ok('Browser: ohne Netz kommt die Seite sofort aus dem Vorrat, ohne zweiten Versuch', (await a.da.catch(() => null) || {}).aus === 'vorrat' && w.abrufe.length === 1, w.abrufe); }
{ const w = worker(B, { scheitern: Infinity, vorrat: { [FASSUNG]: [B + '/assets/app.js?v=88'] } }), a = await w.hole('/assets/app.js?v=88'); ok('Browser: was im Vorrat steht, braucht kein Netz', (await a.da.catch(() => null) || {}).aus === 'vorrat' && !w.abrufe.length); }
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
