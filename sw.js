/* Workfloh PDF — Service Worker.
   Cacht die SCHALE (App-Dateien), niemals Dokumente: die liegen in IndexedDB.
   Wer eine Datei aus SCHALE ändert, erhöht CACHE_VERSION — sonst liefert der
   Worker die alte Fassung weiter. */
const CACHE_VERSION = 'workfloh-pdf-v145';
/* CacheStorage gehört dem GANZEN Ursprung (github.io: Private Brain, BookLedger, Sage …). Beim Aktivieren werden
   deshalb NUR eigene alte Schalen (workfloh-pdf-v…) gelöscht — nie fremde Vorräte (Klaus 2026-10-26: „darf auf gar
   keinen Fall passieren"). tests/vorrat-isolation.mjs misst es am echten Worker. */
const EIGENE_SCHALE = 'workfloh-pdf-v';
/* Suche nach Bedeutung: transformers.js (und seine wasm-Dateien) kommt von jsDelivr, in fester
   Fassung. Das bleibt in EIGENEM Vorrat, damit die Suche offline weiterläuft und ein Cache-Bump
   der Schale nicht jedes Mal Megabytes neu holt. Das Modell selbst legt transformers.js in seinem
   eigenen Vorrat ab („transformers-cache"). Beide überstehen ein neues CACHE_VERSION. */
const MODELL_VORRAT = 'workfloh-pdf-modell-v1';
const MODELL_PREFIX = 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/';
/* Teilen aus anderen Apps (Klaus 2026-10-06): Android schickt geteilte Dateien als POST an
   ./teilen-empfang (share_target im Manifest). Der Worker legt sie in einen eigenen Vorrat und
   leitet auf ./?geteilt=1 weiter; die App holt sie dort ab und leert den Vorrat. */
const GETEILT_VORRAT = 'workfloh-pdf-geteilt';
const BLEIBT = [MODELL_VORRAT, 'transformers-cache', GETEILT_VORRAT];
const SCHALE = [
  './', './index.html', './impressum.html', './manifest.webmanifest',
  './assets/style.css?v=55', './assets/richter-sperre.js?v=2', './assets/db.js?v=12', './assets/stand.js?v=2', './assets/pro-pdf-rein.js?v=2', './assets/pdf-rein-anschluss.js?v=3', './assets/alltagswoerter.js?v=1', './assets/suche.js?v=4', './assets/bedeutung.js?v=3', './assets/zip.js?v=1', './assets/erkennung.js?v=9', './assets/blatt.js?v=1', './assets/scan-bild.js?v=7', './assets/scanner.js?v=16', './assets/export.js?v=10', './assets/seitenbild.js?v=1', './assets/html-export.js?v=5', './assets/uebersetzung.js?v=16', './assets/strich.js?v=2', './assets/sprache-texte.js?v=74', './assets/sprache.js?v=4', './assets/sprechen.js?v=3', './assets/briefkopf.js?v=2', './assets/briefkopf-ansicht.js?v=2', './assets/bildbeschreibung.js?v=7', './assets/schieber.js?v=2', './assets/eingang.js?v=11', './assets/reinigung.js?v=1', './assets/pruefer-formate.js?v=2', './assets/pruefer-mail.js?v=3', './assets/pruefer-anhang.js?v=8', './assets/schluesseltresor.js?v=1', './assets/sicherung.js?v=4', './assets/netz.js?v=5', './assets/lesekern/seite-putzen.js?v=3', './assets/lesekern/paddle-leser.js?v=3', './assets/lesekern-anschluss.js?v=1', './assets/stapel.js?v=6', './assets/stapel/erkennung.js', './assets/stapel/lesbar.js', './assets/stapel/trennblatt.pdf', './assets/app.js?v=105', './assets/sbkim-init.js?v=7', './assets/siegel-inhalt.js?v=1',
  './vendor/pdfjs/pdf.min.js', './vendor/pdfjs/pdf.worker.min.js', './vendor/pdf-lib.min.js', './vendor/qrcode.js', './vendor/fontkit.umd.min.js', './vendor/fonts/NotoSans-Regular.ttf',
  './icons/w-floh-160.png', './icons/w-floh-120.webp', './icons/favicon-32.png?v=1', './icons/favicon-64.png?v=1',
  './icons/icon-192.png?v=1', './icons/icon-512.png?v=1', './icons/icon-512-maskable.png?v=1', './icons/apple-touch-icon.png?v=1'
];
/* Windows-Hülle (Tauri, 1.2.9): dort liegen alle Dateien im Programm. Kurz nach dem Start scheitert der Abruf des Workers manchmal, und was nicht im Vorrat
   steht (die Dateien der Hülle, auch der Tresor), fehlte dann ganz — in BookLedgerPro bei rund jedem dritten Neustart gemessen. Deshalb fasst der Worker
   dort die eigenen Dateien nicht an und legt keine Schale ab; nur das Programm fürs Sprachmodell bleibt sein Vorrat. Android ('localhost') unverändert. */
const TAURI = self.location.hostname === 'tauri.localhost';
// Scheitert ein Abruf, einmal kurz warten und noch einmal versuchen — erst dann geht der Fehler durch
const nochmal = r => new Promise(w => setTimeout(w, 250)).then(() => fetch(r)), holen = r => fetch(r).catch(() => nochmal(r));
self.addEventListener('install', e => {
  if (!TAURI) e.waitUntil(caches.open(CACHE_VERSION).then(c => Promise.all(SCHALE.map(u => c.add(u).catch(() => null)))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(EIGENE_SCHALE) && n !== CACHE_VERSION && !BLEIBT.includes(n)).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method === 'GET' && r.url.startsWith(MODELL_PREFIX)) {                       // Programm fürs Sprachmodell: feste Fassung, Vorrat zuerst
    e.respondWith(caches.open(MODELL_VORRAT).then(c => c.match(r).then(m => m || holen(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
    return;
  }
  if (TAURI) return;                                                                // Windows-Hülle: alles andere kommt aus dem Programm selbst
  if (r.method === 'POST' && new URL(r.url).pathname.endsWith('/teilen-empfang')) {   // Teilen aus einer anderen App
    e.respondWith(teilenEmpfangen(r));
    return;
  }
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;   // KI-Anfragen nie anfassen
  if (new URL(r.url).pathname.endsWith('/version.json')) return;                    // Update-Fähnchen: die ausgelieferte Fassung, NIE aus dem Vorrat
  if (new URL(r.url).pathname.includes('/Workfloh-PDF-Page/')) return;             // Erklärvideo der Webseite: nie in den Vorrat (groß, Range-Antworten 206)
  if (r.mode === 'navigate') {                                                      // Seite: Netz zuerst, offline aus dem Vorrat
    e.respondWith(fetch(r).then(res => { const k = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(r, k)); return res; }).catch(() => caches.match(r).then(m => m || caches.match('./index.html')).then(m => m || nochmal(r))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || holen(r).then(res => {
    if (res.ok) { const k = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(r, k)); }
    return res;
  })));
});

async function teilenEmpfangen(r) {
  let n = 0;
  try {
    const fd = await r.formData();
    const c = await caches.open(GETEILT_VORRAT);
    for (const f of fd.getAll('dateien')) {
      if (!f || typeof f === 'string' || !f.size) continue;
      await c.put(new Request('./geteilt/' + Date.now() + '-' + (n++)), new Response(f, { headers: {
        'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name || 'Datei') } }));
    }
  } catch (_) { return Response.redirect('./?geteilt=fehler', 303); }
  return Response.redirect('./?geteilt=' + (n ? '1' : '0'), 303);
}
