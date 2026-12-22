/* PDFs ohne Reste ausgeben (1.2.9, Datenschutz): Anschluss des Bausteins assets/pro-pdf-rein.js.
   Der Baustein ist BYTE-GLEICH aus Workflow-PDF-Pro (native/pro-pdf-rein.js, Pin pdf-rein-herkunft.json) — nie dort ändern.
   · Jedes PDFDocument.save der App schreibt ohne Reste (weggelassene Seiten, alter Feldinhalt).
   · Ein Original, das unverändert weitergegeben wird, läuft durch original(): dieselben Bytes, wenn nichts übrig ist.
   · Klappt das Aufräumen nicht, wird trotzdem gespeichert (nie Arbeit verlieren). Das steht dann DAUERHAFT am Dokument
     (d.pdfRest = { grund, zeit }, vermerken) und wird VOR dem Teilen, Herunterladen und Sichern gezeigt — ein Toast allein ginge unter
     dem nächsten („Rückgängig“) verloren. Erst eine sauber geschriebene Fassung nimmt den Vermerk weg.
   Der Arbeitsstand (💾) und die Sicherung tragen mit Absicht das unveränderte Original: das sind Sicherungen, keine Weitergabe. */
(function () {
  'use strict';
  const WFP = window.WFP = window.WFP || {}, R = window.WFPPdfRein, L = window.PDFLib;
  const WARNUNG = '⚠️ Dieses PDF ließ sich nicht aufräumen. Gelöschte Seiten oder Einträge könnten noch darin stecken — bitte nicht weitergeben.';
  const da = !!(R && L && R.speichernUmhuellen(L));
  /* Welche eben geschriebenen Bytes sind nicht sauber, und warum? Der Grund kommt über melden (die Hülle darf es überschreiben: dann gilt „rest“). */
  const UNSAUBER = new WeakMap(), GRUND = new WeakMap();
  if (da) {
    const P = L.PDFDocument.prototype, save = P.save;
    P.save = async function () { GRUND.delete(this); const b = await save.apply(this, arguments); if (b && typeof b === 'object' && !R.istSauber(b) && !this.__wfpStill) UNSAUBER.set(b, GRUND.get(this) || 'rest'); return b; };
    P.save.__wfpRein = save.__wfpRein; P.save.__kern = save.__kern;
    const vorher = R.melden; R.melden = (grund, info) => { if (info && info.doc) GRUND.set(info.doc, grund); if (vorher) vorher(grund, info); };
    if (!R.beiFehler) R.beiFehler = e => console.warn('PDF aufräumen', e);
  }
  const grundVon = bytes => (bytes && typeof bytes === 'object' && UNSAUBER.get(bytes)) || '';
  /* Den Vermerk am Dokument nachziehen, wenn seine Datei neu geschrieben wird: true = er hat sich geändert */
  function vermerken(d, bytes) {
    const g = grundVon(bytes);
    if (g) { if (d.pdfRest && d.pdfRest.grund === g) return false; d.pdfRest = { grund: g, zeit: new Date().toISOString() }; return true; }
    if (d.pdfRest && da && R.istSauber(bytes)) { delete d.pdfRest; return true; }
    return false;
  }
  /* Ein Bau, dessen Ergebnis weitergegeben wird: ist es nicht als sauber geschrieben bekannt, geht die Warnung mit */
  async function bauen(tun) {
    const erg = await tun();
    if (!da || !erg.bytes || !R.istSauber(erg.bytes)) { erg.hinweise = (erg.hinweise || []).concat(WARNUNG); erg.grund = grundVon(erg.bytes) || 'rest'; }
    return erg;
  }
  // herausgenommen: aus dieser Datei wurden schon Seiten weggelassen (Teil, Brief aus einem Stapel)
  async function original(bytes, seiten, herausgenommen) {
    try {
      if (!da) throw new Error('der Baustein fehlt');
      const r = await R.bytes(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), L, { seiten, herausgenommen: !!herausgenommen });
      // grund = nicht (ganz) aufgeräumt; gewarnt wird, wenn dabei wirklich Reste zu vermuten sind
      return r.grund && r.verdacht ? { bytes: r.bytes, hinweise: [WARNUNG], grund: r.grund } : { bytes: r.bytes, hinweise: [] };
    } catch (e) { console.warn('PDF aufräumen', e); return { bytes, hinweise: [WARNUNG], grund: 'rest' }; }
  }
  WFP.PdfRein = { da, bauen, original, vermerken, grundVon, WARNUNG };
})();
