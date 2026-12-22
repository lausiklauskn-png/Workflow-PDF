/* PDFs ohne Reste ausgeben (1.2.9, Datenschutz): Anschluss des Bausteins assets/pro-pdf-rein.js.
   Der Baustein ist BYTE-GLEICH aus Workflow-PDF-Pro (native/pro-pdf-rein.js, Pin pdf-rein-herkunft.json) — nie dort ändern.
   · Jedes PDFDocument.save der App schreibt ohne Reste (weggelassene Seiten, alter Feldinhalt).
   · Ein Original, das unverändert weitergegeben wird, läuft durch original(): dieselben Bytes, wenn nichts übrig ist.
   · Klappt das Aufräumen nicht, wird trotzdem gespeichert (nie Arbeit verlieren) — und VOR dem Weitergeben gewarnt.
   Der Arbeitsstand (💾) und die Sicherung tragen mit Absicht das unveränderte Original: das sind Sicherungen, keine Weitergabe. */
(function () {
  'use strict';
  const WFP = window.WFP = window.WFP || {}, R = window.WFPPdfRein, L = window.PDFLib;
  const WARNUNG = '⚠️ Dieses PDF ließ sich nicht aufräumen. Gelöschte Seiten oder Einträge könnten noch darin stecken — bitte nicht weitergeben.';
  const da = !!(R && L && R.speichernUmhuellen(L));
  if (da && !R.beiFehler) R.beiFehler = e => { console.warn('PDF aufräumen', e); const k = window.__wfpdf; if (k && k.dlg && k.dlg.toast) k.dlg.toast(WARNUNG); };
  /* Ein Bau, dessen Ergebnis weitergegeben wird: ob aufgeräumt wurde, sagt R.letzter (der Bericht des letzten Speicherns). */
  async function bauen(tun) {
    if (R) R.letzter = null;
    const erg = await tun();
    if (!da || !R.letzter || R.letzter.rest) erg.hinweise = (erg.hinweise || []).concat(WARNUNG);
    return erg;
  }
  async function original(bytes, seiten) {
    try { if (!da) throw new Error('der Baustein fehlt'); const r = await R.bytes(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), L, { seiten });
      // grund = nicht aufgeräumt (unterschrieben, verschlüsselt, nicht lesbar, Gegenprüfung); gewarnt wird, wenn dabei wirklich Reste zu vermuten sind
      return { bytes: r.bytes, hinweise: r.grund && r.verdacht ? [WARNUNG] : [] }; }
    catch (e) { console.warn('PDF aufräumen', e); return { bytes, hinweise: [WARNUNG] }; }
  }
  WFP.PdfRein = { da, bauen, original, WARNUNG };
})();
