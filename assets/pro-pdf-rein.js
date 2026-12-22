/* PDFs ohne Reste schreiben (Datenschutz-Befund WPP-B3, HS-WPP 22.12.2026). Baustein, QUELLE IST DIESES REPO (Workflow PDF Pro); andere Apps übernehmen
 * die Datei byte-gleich (Prüfsumme: native/pro-pdf-rein-herkunft.json, Beschreibung docs/PDF-REIN.md). Reines Skript ohne DOM und ohne App-Bezug, läuft
 * in Seite, iframe und Worker (globalThis.WFPPdfRein) und als CommonJS-Modul.
 *   Befund: pdf-lib schreibt beim Speichern ALLES, was im Speicher liegt, auch was niemand mehr benutzt – gelöschte Seiten samt Text und Bild, Texte
 *   entfernter Notizen, alte Feldinhalte. Und copyPages (Zusammenführen, Aufteilen) zieht über Links, Formularfelder, Antworten auf Notizen und
 *   gemeinsame Ressourcen Teile weggelassener Seiten unsichtbar mit.
 *   Anschluss: Datei laden, fertig – vor ODER nach pdf-lib, auch doppelt. Danach schreibt jedes PDFDocument.save()/saveAsBase64() ohne Reste.
 *     Als Modul: speichernUmhuellen(pdfLib). Scheitert das Aufräumen, wird trotzdem gespeichert (nie Arbeit verlieren) und beiFehler(e) gerufen.
 *   reinigen(doc, pdfLib?) → bericht      ein geladenes Dokument aufräumen (macht save schon selbst)
 *   bytes(b, pdfLib?, { seiten, geaendert, gepackt }?) → { bytes, geaendert, grund, verdacht, bericht }
 *     prüft eine schon gespeicherte Datei; `b` selbst bleibt unverändert, ohne Befund kommt dasselbe Objekt zurück. geaendert: die App hat dieses
 *     Dokument verändert (dann wird immer geprüft); seiten: Seitenzahl, falls bekannt. grund: '' | 'unterschrieben' | 'verschluesselt' | 'unlesbar' |
 *     'gegenpruefung' – dann ist NICHT bereinigt worden, die App sagt es vor dem Weitergeben (verdacht: es gibt Anzeichen für Reste). Fremde, nie von
 *     einer unserer Apps geschriebene Dateien bleiben Byte für Byte. */
(function (welt, fabrik) {
  if (typeof module === 'object' && module.exports) { module.exports = fabrik(welt); return; }
  var da = welt.WFPPdfRein, neu = fabrik(welt); if (da && da.FASSUNG >= neu.FASSUNG) return;   // doppelt geladen: die neuere Fassung gilt
  if (da) { neu.beiFehler = da.beiFehler; ['beiFehler', 'letzter'].forEach(function (k) { try { Object.defineProperty(da, k, { configurable: true, get: function () { return neu[k]; }, set: function (v) { neu[k] = v; } }); } catch (_) {} }); }   // wer die ältere hält, spricht mit der neuen
  welt.WFPPdfRein = neu; neu.einhaengen();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function (welt) {
  'use strict';
  var FASSUNG = 4, EIGEN = /pdf-lib|wpp-mark-|Workfl|Familienakte|Familienb|Datei-Organizer|Private Akte|Private Brain|BookLedger/i, API;
  var bibliothek = function (L) { return L || welt.PDFLib; };

  /* Alles, was von den Wurzeln aus erreichbar ist (Verweise als Menge); tun(behaelter) sieht jedes Wörterbuch und jede Liste einmal */
  function erreichbar(ctx, L, wurzeln, tun) {
    var gesehen = new Set(), innen = new Set(), offen = wurzeln.slice(); while (offen.length) { var o = offen.pop(); if (!o) continue;
      if (o instanceof L.PDFRef) { if (!gesehen.has(o)) { gesehen.add(o); offen.push(ctx.lookup(o)); } continue; }
      if (L.PDFInvalidObject && o instanceof L.PDFInvalidObject) { if (!innen.has(o)) { innen.add(o); roheVerweise(o, L).forEach(function (x) { offen.push(x); }); } continue; }
      var behaelter = o instanceof L.PDFArray || o instanceof L.PDFDict ? o : o.dict instanceof L.PDFDict ? o.dict : null; if (!behaelter || innen.has(behaelter)) continue; innen.add(behaelter); if (tun) tun(behaelter);
      var liste = behaelter instanceof L.PDFArray ? behaelter.asArray() : behaelter.values();
      for (var i = 0; i < liste.length; i++) offen.push(liste[i]); }
    return gesehen;
  }
  /* Ein Objekt mit Syntaxfehler behält pdf-lib als rohe Bytes; seine Verweise („12 0 R“) stehen nur im Text. Lieber einer zu viel als eine gelöschte Schrift. */
  function roheVerweise(o, L) { var b = o.data || [], t = new TextDecoder('latin1').decode(b instanceof Uint8Array ? b : new Uint8Array(b)), l = [], m, re = /(\d+)\s+(\d+)\s+R(?![a-zA-Z])/g; while ((m = re.exec(t))) l.push(L.PDFRef.of(+m[1], +m[2])); return l; }
  function werkzeug(doc, L) {
    var ctx = doc.context, N = L.PDFName.of, holen = function (o) { return o instanceof L.PDFRef ? ctx.lookup(o) : o; }, dict = function (o) { o = holen(o); return o instanceof L.PDFDict ? o : o && o.dict instanceof L.PDFDict ? o.dict : null; };
    var feld = function (o, k) { o = dict(o); return o ? holen(o.get(N(k))) : undefined; }; return { ctx: ctx, N: N, holen: holen, dict: dict, feld: feld, art: function (o, k) { return String(feld(o, k)); } };
  }

  /* Die Seiten, wie sie im Seitenbaum stehen. Nicht doc.getPages(): pdf-lib merkt sich die Liste und nennt nach removePage die entfernte Seite weiter. */
  function seitenIm(doc, L) {
    var w = werkzeug(doc, L), l = [], gesehen = new Set(), offen = [doc.catalog.get(w.N('Pages'))]; while (offen.length) { var k = w.holen(offen.pop()); if (!(k instanceof L.PDFDict) || gesehen.has(k)) continue; gesehen.add(k); var kids = w.feld(k, 'Kids'); if (kids instanceof L.PDFArray && w.art(k, 'Type') !== '/Page') kids.asArray().slice().reverse().forEach(function (x) { offen.push(x); }); else l.push({ node: k }); }
    return l;
  }
  /* Verweise kappen, die weggelassene Seiten festhalten. „Weggelassen“ sind Seitenobjekte, die im Dokument liegen, aber nicht in seinem Seitenbaum.
     Ohne solche Seiten bleibt alles, wie es ist – auch Ziele, die schon vorher ins Nichts zeigten, und Felder ohne sichtbares Kästchen. Ausnahme:
     Antworten und Notizfenster zu Notizen, die auf keiner Seite (mehr) stehen, denn sie tragen deren Text. */
  function verweiseKappen(doc, L, bericht, streng) {
    var w = werkzeug(doc, L), ctx = w.ctx, N = w.N, holen = w.holen, feld = w.feld, art = w.art, D = L.PDFDict, A = L.PDFArray, R = L.PDFRef, kat = doc.catalog, seiten = seitenIm(doc, L), da = new Set(seiten.map(function (p) { return p.node; }));
    var fort = new Set(), tote = new Set(); ctx.enumerateIndirectObjects().forEach(function (x) { if (x[1] instanceof D && art(x[1], 'Type') === '/Page' && !da.has(x[1])) fort.add(x[1]); });
    var liste = function (o, k) { var l = feld(o, k); return l instanceof A ? l : null; }, fehlt = function (z) { z = holen(z); return z instanceof D && fort.has(z); };
    var wort = function (x) { x = holen(x); return x && x.decodeText ? x.decodeText() : x && x.asString ? x.asString() : null; };

    // 1. Anmerkungen: was auf einer Seite steht, was nur auf weggelassenen stand
    var anmerkungen = new Set(), je = seiten.map(function (p) { return liste(p.node, 'Annots'); }); je.forEach(function (an) { if (an) an.asArray().forEach(function (r) { var d = holen(r); if (d instanceof D) anmerkungen.add(d); }); });
    var fortAnm = new Set(); fort.forEach(function (p) { var an = liste(p, 'Annots'); if (an) an.asArray().forEach(function (r) { var d = holen(r); if (d instanceof D && !anmerkungen.has(d)) { fortAnm.add(d); tote.add(d); } }); });
    // Notizfenster ohne ihre Notiz (Radieren nimmt nur die Notiz), auch in Ketten
    for (var nochmal = true; nochmal;) { nochmal = false; je.forEach(function (an) { if (!an) return; for (var i = an.size() - 1; i >= 0; i--) { var d = holen(an.get(i)); if (!(d instanceof D) || art(d, 'Subtype') !== '/Popup') continue; var v = feld(d, 'Parent'); if (v instanceof D && !anmerkungen.has(v)) { an.remove(i); anmerkungen.delete(d); bericht.notizen++; nochmal = true; } } }); }
    anmerkungen.forEach(function (d) {
      var i = feld(d, 'IRT'), p = feld(d, 'Popup'); if (i instanceof D && !anmerkungen.has(i)) { d.delete(N('IRT')); d.delete(N('RT')); bericht.notizen++; }
      if (p instanceof D && !anmerkungen.has(p) && feld(p, 'Parent') !== d) { d.delete(N('Popup')); bericht.notizen++; }
    });
    if (!fort.size && !streng) return;

    // 2. Ziele von Links und Lesezeichen
    var ziele = new Map(), baum = function (tun) { var offen = [feld(feld(kat, 'Names'), 'Dests')], gesehen = new Set(), alle = []; while (offen.length) { var k = holen(offen.pop()); if (!(k instanceof D) || gesehen.has(k)) continue; gesehen.add(k); alle.push(k); var kids = liste(k, 'Kids'); if (kids) kids.asArray().forEach(function (x) { offen.push(x); }); } alle.reverse().forEach(tun); };
    baum(function (k) { var n = liste(k, 'Names'); if (n) for (var i = 0; i + 1 < n.size(); i += 2) ziele.set(wort(n.get(i)), n.get(i + 1)); }); var alteListe = feld(kat, 'Dests'); if (alteListe instanceof D) alteListe.entries().forEach(function (e) { ziele.set(wort(e[0]), e[1]); });
    var insLeere = function (z) { for (var k = 0; k < 8; k++) { z = holen(z); if (z instanceof D) z = feld(z, 'D'); if (z instanceof A) return z.size() > 0 && fehlt(z.get(0)); var n = z ? wort(z) : null; if (n == null) return false; if (!ziele.has(n)) return !!streng; z = ziele.get(n); } return false; };   // streng: Seiten kamen ohne ihr Namensverzeichnis hierher, ein benanntes Ziel führt nirgends hin und verrät nur seinen Namen
    var tot = function (d) { var a = feld(d, 'A'); return !!d.get(N('Dest')) && insLeere(d.get(N('Dest'))) || a instanceof D && art(a, 'S') === '/GoTo' && !!a.get(N('D')) && insLeere(a.get(N('D'))); };
    je.forEach(function (an) { if (!an) return; for (var i = an.size() - 1; i >= 0; i--) { var d = holen(an.get(i)); if (d instanceof D && art(d, 'Subtype') === '/Link' && tot(d)) { an.remove(i); anmerkungen.delete(d); bericht.verweise++; } } });

    // 3. Lesezeichen: ein Eintrag auf eine fehlende Seite geht samt Titel, seine gültigen Unterpunkte rücken nach; ein Ordner ohne eigenes Ziel, der
    //    dadurch leer wird, geht auch. Ohne Selbstaufruf, weil manche Dateien zehntausende Ebenen haben.
    var gl = feld(kat, 'Outlines'), glRef = kat.get(N('Outlines')), besucht = new Set();
    var binden = function (d, r, l) { ['First', 'Last'].forEach(function (k) { d.delete(N(k)); }); if (!l.length) { d.delete(N('Count')); return; } d.set(N('First'), l[0]); d.set(N('Last'), l[l.length - 1]); var c = feld(d, 'Count'); if (c && c.asNumber) d.set(N('Count'), ctx.obj((c.asNumber() < 0 ? -1 : 1) * l.length)); l.forEach(function (x, i) { var e = holen(x); e.set(N('Parent'), r); if (i) e.set(N('Prev'), l[i - 1]); else e.delete(N('Prev')); if (i < l.length - 1) e.set(N('Next'), l[i + 1]); else e.delete(N('Next')); }); };
    if (gl instanceof D && glRef instanceof R) {
      var stapel = [{ d: gl, ref: glRef, r: gl.get(N('First')), l: [], neu: false }], weg = 0;
      while (stapel.length) { var f = stapel[stapel.length - 1], d = holen(f.r); if (d instanceof D && !besucht.has(d)) { besucht.add(d); var ich = { d: d, ref: f.r, r: d.get(N('First')), l: [], neu: false }; f.r = d.get(N('Next')); stapel.push(ich); continue; }
        stapel.pop(); var oben = stapel[stapel.length - 1]; if (!oben) { if (f.neu) { if (f.l.length) binden(gl, glRef, f.l); else kat.delete(N('Outlines')); } break; }
        if (tot(f.d) || f.neu && !f.l.length && !f.d.get(N('Dest')) && !f.d.get(N('A'))) { weg++; tote.add(f.d); oben.neu = true; f.l.forEach(function (x) { oben.l.push(x); }); } else { if (f.neu) binden(f.d, f.ref, f.l); oben.l.push(f.ref); } }
      bericht.verweise += weg;
    }
    // 4. Benannte Ziele ins Leere samt Namen; /Limits (erster und letzter Name) neu
    baum(function (k) {
      var n = liste(k, 'Names'), kids = liste(k, 'Kids'), vorher = bericht.verweise; if (n) for (var i = n.size() - 2; i >= 0; i -= 2) if (insLeere(n.get(i + 1))) { n.remove(i + 1); n.remove(i); bericht.verweise++; }
      if (kids) for (var j = kids.size() - 1; j >= 0; j--) { var kk = holen(kids.get(j)), kn = liste(kk, 'Names'), k2 = liste(kk, 'Kids'); if (kk instanceof D && !(kn && kn.size()) && !(k2 && k2.size())) kids.remove(j); }
      if (k.get(N('Limits')) && fort.size) { var a = n && n.size() ? n.get(0) : kids && kids.size() ? liste(kids.get(0), 'Limits') && liste(kids.get(0), 'Limits').get(0) : null, b = n && n.size() ? n.get(n.size() - 2) : kids && kids.size() ? liste(kids.get(kids.size() - 1), 'Limits') && liste(kids.get(kids.size() - 1), 'Limits').get(1) : null; if (a && b) k.set(N('Limits'), ctx.obj([a, b])); else k.delete(N('Limits')); }
    });
    if (alteListe instanceof D) alteListe.entries().forEach(function (e) { if (insLeere(e[1])) { alteListe.delete(e[0]); bericht.verweise++; } });

    // 5. Formularfelder: weg nur, wenn das Feld Kästchen hat und ALLE auf weggelassenen Seiten stehen
    var form = feld(kat, 'AcroForm'), namen = new Set(), feldTot = function (o) { return fortAnm.has(o) || !anmerkungen.has(o) && fehlt(o.get(N('P'))); }, gesehenF = new Set();
    var pruefen = function (l, vor) { for (var i = l.size() - 1; i >= 0; i--) { var o = holen(l.get(i)); if (!(o instanceof D) || gesehenF.has(o)) continue; gesehenF.add(o); var t = wort(o.get(N('T'))), voll = t == null ? vor : vor ? vor + '.' + t : t, kids = liste(o, 'Kids'), raus; if (kids && kids.size()) { pruefen(kids, voll); raus = !kids.size(); } else raus = (art(o, 'Subtype') === '/Widget' || !!o.get(N('Rect'))) && feldTot(o); if (raus) { l.remove(i); tote.add(o); if (voll && t != null) namen.add(voll); bericht.verweise++; } } };
    var alleFelder = form instanceof D ? liste(form, 'Fields') : null; if (alleFelder) pruefen(alleFelder, '');
    // Kein Feldverzeichnis (Seiten in ein neues Dokument kopiert): Eltern behalten nur, was auf einer Seite steht – Geschwister bringen fremde Werte mit
    if (!alleFelder) { var lebendig = new Set(); anmerkungen.forEach(function (d) { if (art(d, 'Subtype') === '/Widget') for (var o = d, k = 0; o instanceof D && k < 50; k++) { lebendig.add(o); o = feld(o, 'Parent'); } }); lebendig.forEach(function (d) { var k = liste(d, 'Kids'); if (k) for (var i = k.size() - 1; i >= 0; i--) { var o = holen(k.get(i)); if (o instanceof D && !lebendig.has(o)) { k.remove(i); tote.add(o); bericht.verweise++; } } }); }
    if (form instanceof D && (fort.size || namen.size) && form.get(N('XFA'))) { form.delete(N('XFA')); bericht.verweise++; }   // XFA wiederholt alle Felder samt Werten

    // 6. Alles übrige Erreichbare: Startseite, Artikelketten, /P, /CO, SubmitForm /Fields, Hide /T …
    var struktur = false, t = ctx.trailerInfo, AKTION = ['/SubmitForm', '/ResetForm', '/Hide', '/ImportData'];
    erreichbar(ctx, L, [t.Root, t.Info], function (o) {
      if (o instanceof A) { for (var i = o.size() - 1; i >= 0; i--) { var x = o.get(i); if (fehlt(x)) { o.set(i, L.PDFNull); bericht.verweise++; } else if (tote.has(holen(x))) { o.remove(i); bericht.verweise++; } } return; }
      if (namen.size && AKTION.indexOf(art(o, 'S')) >= 0) ['Fields', 'T'].forEach(function (k) { var v = feld(o, k); if (v instanceof A) { for (var j = v.size() - 1; j >= 0; j--) if (namen.has(wort(v.get(j)))) v.remove(j); } else if (v && namen.has(wort(v))) o.delete(N(k)); });
      o.entries().forEach(function (e) { if (fehlt(e[1])) { if (e[0] === N('Pg')) struktur = true; o.delete(e[0]); bericht.verweise++; } else if (tote.has(holen(e[1]))) { if (e[0] === N('Obj')) struktur = true; o.delete(e[0]); bericht.verweise++; } });
    });
    // 7. Vorlese-Struktur: sie wiederholt den Text aller Seiten. Beschreibt sie eine weggelassene Seite (oder kam ohne ihr Verzeichnis mit), geht sie ganz
    if (struktur || !kat.get(N('StructTreeRoot'))) {
      if (struktur) ['StructTreeRoot', 'MarkInfo'].forEach(function (k) { kat.delete(N(k)); });
      erreichbar(ctx, L, [t.Root], function (o) { if (!(o instanceof D)) return; ['StructParent', 'StructParents'].forEach(function (k) { o.delete(N(k)); }); if (o.get(N('Title')) && o.get(N('Parent'))) o.delete(N('SE')); if (art(o, 'S') === '/GoTo') o.delete(N('SD')); });
    }
    if (fort.size) kat.delete(N('PageLabels'));   // Seitenbeschriftungen zählen nach alten Stellen und nennen Abschnitte; danach gilt 1, 2, 3 …
  }

  /* Gemeinsame Ressourcen: teilen sich Seiten ein /Resources, steckt das Bild der weggelassenen Seite noch darin. Jede Seite (und jedes Formular darin)
     behält nur, was ihr Inhalt nennt. Gesucht wird jeder /Name in den entpackten Strömen, auch in Texten – lieber einer zu viel als ein sichtbares
     Bild zu wenig. Lässt sich ein Strom nicht entpacken, bleibt dort alles, und bericht.unklar zählt es. */
  function ressourcenKuerzen(doc, L, bericht) {
    var w = werkzeug(doc, L), ctx = w.ctx, N = w.N, holen = w.holen, dict = w.dict, feld = w.feld, art = w.art, D = L.PDFDict, A = L.PDFArray, dek = new TextDecoder('latin1'), fertig = new Set(), FACH = ['XObject', 'Font', 'Pattern', 'Shading', 'ExtGState', 'ColorSpace', 'Properties'];
    var UNKLAR = {}, strom = function (s) { s = holen(s); if (!s) return ''; if (L.PDFInvalidObject && s instanceof L.PDFInvalidObject) throw UNKLAR; if (typeof s.getUnencodedContents === 'function') return dek.decode(s.getUnencodedContents()); if (!s.dict || !s.contents) throw UNKLAR; return dek.decode(feld(s, 'Filter') ? L.decodePDFRawStream(s).decode() : s.contents); };
    var nennt = function (text, menge) { var m, re = /\/([^\x00-\x20()<>\[\]{}\/%]+)/g; while ((m = re.exec(text))) menge.add(N(m[1])); };
    var inhalt = function (c, menge) { c = holen(c); if (c instanceof A) { var t = c.asArray().map(strom).join('\n'); nennt(t, menge); } else if (c) nennt(strom(c), menge); };
    // Ströme eines Eintrags, die ohne eigenes /Resources die der Seite benutzen
    var stroeme = function (x) { x = holen(x); var d = dict(x); if (!d) return []; if (art(d, 'Subtype') === '/Form' || art(d, 'PatternType') === '1') return [{ d: d, s: [x] }]; if (art(d, 'Subtype') === '/Type3') { var cp = feld(d, 'CharProcs'); return [{ d: d, s: cp instanceof D ? cp.values() : [] }]; } var sm = feld(d, 'SMask'); if (sm instanceof D && feld(sm, 'G')) return stroeme(sm.get(N('G'))); return []; };
    var kuerzen = function (res, namen) { // → neues Wörterbuch; res bleibt, wie es ist (andere Seiten können es benutzen)
      var kinder = [], neu = ctx.obj({}), offen = true;
      while (offen) { offen = false; FACH.forEach(function (f) { var d = feld(res, f); if (!(d instanceof D)) return; d.entries().forEach(function (e) { if (!namen.has(e[0])) return; stroeme(e[1]).forEach(function (k) { if (kinder.some(function (q) { return q.d === k.d; })) return; kinder.push(k); if (feld(k.d, 'Resources') instanceof D) return; var v = namen.size; k.s.forEach(function (s) { nennt(strom(s), namen); }); if (namen.size > v) offen = true; }); }); }); }
      res.entries().forEach(function (e) { var fach = e[0].decodeText(), d = holen(e[1]); if (FACH.indexOf(fach) < 0 || !(d instanceof D)) { neu.set(e[0], e[1]); return; } var n = ctx.obj({}), zahl = 0; d.entries().forEach(function (x) { if (namen.has(x[0]) || fach === 'ColorSpace' && /^Default/.test(x[0].decodeText())) n.set(x[0], x[1]); else zahl++; }); bericht.ressourcen += zahl; neu.set(e[0], n); });
      kinder.forEach(function (k) { eigene(k.d, k.s); }); return neu;
    };
    var eigene = function (d, liste) { var res = feld(d, 'Resources'); if (!(res instanceof D) || fertig.has(d)) return; fertig.add(d); try { var n = new Set(); liste.forEach(function (s) { nennt(strom(s), n); }); d.set(N('Resources'), kuerzen(res, n)); } catch (_) { bericht.unklar++; } };
    seitenIm(doc, L).forEach(function (p) {
      var res = holen(p.node.getInheritableAttribute(N('Resources'))), n = new Set(); if (!(res instanceof D)) return;
      try {
        inhalt(p.node.get(N('Contents')), n); var an = feld(p.node, 'Annots'), formen = [];
        if (an instanceof A) an.asArray().forEach(function (r) { var ap = feld(r, 'AP'); if (!(ap instanceof D)) return; ap.values().forEach(function (v) { v = holen(v); (v instanceof D ? v.values() : [v]).forEach(function (x) { formen = formen.concat(stroeme(x)); }); }); });
        formen.forEach(function (k) { if (!(feld(k.d, 'Resources') instanceof D)) k.s.forEach(function (s) { nennt(strom(s), n); }); });
        var neu = kuerzen(res, n); p.node.set(N('Resources'), neu); formen.forEach(function (k) { eigene(k.d, k.s); });
      } catch (_) { bericht.unklar++; p.node.set(N('Resources'), res); }
    });
    // Geerbtes hat jetzt jede Seite selbst; am Ast des Seitenbaums hielte es alles fest
    var ast = function (k, tiefe) { k = holen(k); if (!(k instanceof D) || art(k, 'Type') === '/Page' || tiefe > 60) return; k.delete(N('Resources')); var kids = feld(k, 'Kids'); if (kids instanceof A) kids.asArray().forEach(function (x) { ast(x, tiefe + 1); }); }; ast(doc.catalog.get(N('Pages')), 0);
  }

  function reinigen(doc, L, o) {
    L = bibliothek(L); var w = werkzeug(doc, L), ctx = w.ctx, t = ctx.trailerInfo, streng = !!(doc.__wfpKopiert || o && o.gruendlich && !w.feld(doc.catalog, 'Names') && !w.feld(doc.catalog, 'Dests') && !w.feld(doc.catalog, 'AcroForm')), bericht = { objekte: 0, seiten: 0, verweise: 0, notizen: 0, ressourcen: 0, unklar: 0 };
    // Schriften und Bilder, die pdf-lib beim Speichern noch einsetzt (z. B. die Formularschrift), sind schon geschrieben, aber noch nicht verwiesen
    var wurzeln = function () { return [t.Root, t.Info, t.Encrypt, t.ID].concat([].concat(doc.fonts || [], doc.images || [], doc.embeddedPages || []).map(function (x) { return x.ref; })); };
    var istSeite = function (x) { return x instanceof L.PDFDict && w.art(x, 'Type') === '/Page'; }, da, reste = function () { da = erreichbar(ctx, L, wurzeln()); return ctx.enumerateIndirectObjects().filter(function (x) { return !da.has(x[0]); }); };
    verweiseKappen(doc, L, bericht, streng);
    var ab = reste(); if (bericht.verweise || doc.__wfpKopiert || o && o.gruendlich || ab.some(function (x) { return istSeite(x[1]); })) { ressourcenKuerzen(doc, L, bericht); ab = reste(); }
    ab.forEach(function (x) { ctx.delete(x[0]); var art = x[1] && x[1].dict ? w.art(x[1], 'Type') : ''; if (art === '/XRef' || art === '/ObjStm' || x[1] === L.PDFNull) return; bericht.objekte++; if (istSeite(x[1])) bericht.seiten++; });
    // Hält etwas Unlesbares eine weggelassene Seite trotzdem fest, wird das gesagt statt verschwiegen
    var mein = new Set(seitenIm(doc, L).map(function (p) { return p.node; })); bericht.rest = ctx.enumerateIndirectObjects().filter(function (x) { return istSeite(x[1]) && !mein.has(x[1]); }).length;
    return bericht;
  }

  var sauber = new WeakSet();   // selbst geschriebene Bytes: müssen nicht noch einmal geprüft werden
  function melden(e) { try { if (API.beiFehler) API.beiFehler(e); else console.error('PDF aufräumen', e); } catch (_) {} }
  function speichernUmhuellen(L) {
    L = bibliothek(L); var P = L && L.PDFDocument; if (!P || !P.prototype) return false; var jetzt = P.prototype.save; if (jetzt.__wfpRein >= FASSUNG) return true;
    var speichern = jetzt.__kern || jetzt, kopieren = P.prototype.copyPages.__kern || P.prototype.copyPages;   // eine ältere Fassung wird abgelöst, nie doppelt umhüllt
    P.prototype.save = async function (o) {
      var ok = false; try {
        // Erscheinungsbilder geänderter Felder jetzt erneuern (macht save sonst erst danach): sonst bliebe das alte Bild mit dem alten Wert liegen
        var form = !(o && o.updateFieldAppearances === false) && this.formCache && this.formCache.getValue && this.formCache.getValue(); if (form) form.updateFieldAppearances();
        await this.flush(); var r = API.letzter = reinigen(this, L); ok = !r.rest; if (!ok) melden(new Error('Eine weggelassene Seite ist noch erreichbar'));
      } catch (e) { melden(e); }
      var b = await speichern.apply(this, arguments); if (ok && b && typeof b === 'object') sauber.add(b); return b;
    };
    P.prototype.save.__wfpRein = FASSUNG; P.prototype.save.__kern = speichern;
    P.prototype.copyPages = function () { this.__wfpKopiert = true; return kopieren.apply(this, arguments); }; P.prototype.copyPages.__kern = kopieren;
    return true;
  }
  /* Einhängen, sobald pdf-lib da ist – auch wenn dieser Baustein zuerst geladen wird. Bis dahin ist PDFLib undefined; danach eine gewöhnliche
     Eigenschaft. pdf-lib setzt zuerst ein leeres Objekt und füllt es im selben Skript, darum erst nach dessen Ende umhüllen. */
  function einhaengen() {
    if (welt.PDFLib) { if (!speichernUmhuellen(welt.PDFLib)) Promise.resolve().then(function () { speichernUmhuellen(welt.PDFLib); }); return; }
    var alt = Object.getOwnPropertyDescriptor(welt, 'PDFLib'); if (alt && !alt.configurable) return;
    Object.defineProperty(welt, 'PDFLib', { configurable: true, enumerable: true, get: function () { return alt && alt.get ? alt.get.call(welt) : undefined; }, set: function (v) {
      if (alt && (alt.get || alt.set)) { Object.defineProperty(welt, 'PDFLib', alt); welt.PDFLib = v; } else Object.defineProperty(welt, 'PDFLib', { configurable: true, enumerable: true, writable: true, value: v });
      if (!v) { einhaengen(); return; } if (!speichernUmhuellen(v)) { Promise.resolve().then(function () { speichernUmhuellen(v); }); setTimeout(function () { speichernUmhuellen(v); }, 0); }
    } });
  }

  /* Anzeichen für Reste, nur an den Bytes, ohne zu entpacken: mehr Seitenobjekte als Seiten, Notiztexte, von uns geschrieben, gepacktes Verzeichnis */
  function anzeichen(b, seiten) {
    var dek = new TextDecoder('latin1'), n = 0, c = seiten || 0, r = { gepackt: false, notiz: false, eigen: false, angehaengt: false }, teil = 1 << 20, re = /\/Type\s*\/Page(?![a-zA-Z])/g, rc = /\/Count\s+(\d+)/g, m, hex = '007000640066002D006C00690062';
    for (var i = 0; i < b.length; i += teil) { var ab = i ? 64 : 0, t = dek.decode(b.subarray(i - ab, Math.min(b.length, i + teil))); re.lastIndex = rc.lastIndex = 0;
      while ((m = re.exec(t))) if (m.index + m[0].length > ab) n++; while (!seiten && (m = rc.exec(t))) c = Math.max(c, +m[1]);
      if (t.indexOf('/ObjStm') >= 0) r.gepackt = true; if (/\/Contents\s*[(<](?!<)/.test(t)) r.notiz = true; if (EIGEN.test(t) || t.indexOf(hex) >= 0) r.eigen = true; }
    /* Angehängte Änderungen eines anderen Programms: das letzte Verzeichnis nennt ein früheres (/Prev). pdf-lib schreibt immer genau eines. */
    var ende = dek.decode(b.subarray(Math.max(0, b.length - 2048))), k = ende.lastIndexOf('startxref'), ort = k >= 0 ? parseInt(ende.slice(k + 9).trim(), 10) : NaN;
    if (ort >= 0 && ort < b.length) { var kopf = dek.decode(b.subarray(ort, Math.min(b.length, ort + 4096))), schluss = /^\s*xref/.test(kopf) ? ende.slice(Math.max(0, ende.lastIndexOf('trailer'))) : kopf.split('stream')[0]; r.angehaengt = /\/Prev\s+\d/.test(schluss); }
    r.seiten = n > c; return r;
  }
  /* Was zu sehen ist, darf sich nicht ändern: Seitenzahl, Maße, Inhalt Byte für Byte, jede benutzte Ressource, Anmerkungen (außer toten Links), Felder */
  function abdruck(doc, L) {
    var w = werkzeug(doc, L), roh = function (s) { s = w.holen(s); if (!s) return ''; var c = typeof s.getContents === 'function' ? s.getContents() : s.contents || [], h = 2166136261; for (var i = 0; i < c.length; i++) h = Math.imul(h ^ c[i], 16777619); return c.length + ':' + (h >>> 0); };
    var felder = 0; return { seiten: doc.getPages().map(function (p) {
      var c = w.holen(p.node.get(w.N('Contents'))), res = w.holen(p.node.getInheritableAttribute(w.N('Resources'))), an0 = w.feld(p.node, 'Annots'), an = an0 instanceof L.PDFArray ? an0 : null, x = w.feld(res, 'XObject'), bilder = {}; if (x instanceof L.PDFDict) x.entries().forEach(function (e) { bilder[e[0].decodeText()] = roh(e[1]); });
      var liste = an ? an.asArray().map(function (r) { return w.art(r, 'Subtype'); }) : []; felder += liste.filter(function (s) { return s === '/Widget'; }).length;
      return { mass: [p.getWidth(), p.getHeight(), p.getRotation().angle].join(), inhalt: (c instanceof L.PDFArray ? c.asArray() : [c]).map(roh).join('|'), bilder: bilder, anm: liste.filter(function (s) { return s !== '/Link' && s !== '/Popup'; }).join() }; }), felder: felder };
  }
  function gleichGeblieben(a, b) {
    return a.seiten.length === b.seiten.length && a.felder === b.felder && a.seiten.every(function (s, i) { var n = b.seiten[i]; return s.mass === n.mass && s.inhalt === n.inhalt && s.anm === n.anm && Object.keys(n.bilder).every(function (k) { return n.bilder[k] === s.bilder[k]; }); });
  }
  async function bytes(b, L, o) {
    L = bibliothek(L); o = o || {}; var r = { bytes: b, geaendert: false, grund: '', verdacht: false }, nichts = function (g) { r.grund = g; return r; }; if (sauber.has(b)) return r;
    var a = anzeichen(b, o.seiten); if (a.angehaengt || !(a.seiten || a.notiz || a.eigen || a.gepackt || o.geaendert)) return r; r.verdacht = !!(a.seiten || o.geaendert);
    var doc, vor, bericht, neu; try { doc = await L.PDFDocument.load(b, { ignoreEncryption: true, updateMetadata: false }); if (doc.isEncrypted) return nichts('verschluesselt'); vor = abdruck(doc, L); } catch (_) { return nichts('unlesbar'); }
    var eigen = a.eigen || o.geaendert; if (!eigen) try { eigen = EIGEN.test([doc.getProducer(), doc.getCreator()].join(' ')); } catch (_) { /* Angaben nicht lesbar: fremd */ }
    var w = werkzeug(doc, L), ich = new Set(seitenIm(doc, L).map(function (p) { return p.node; })), uebrig = doc.context.enumerateIndirectObjects().some(function (x) { return x[1] instanceof L.PDFDict && w.art(x[1], 'Type') === '/Page' && !ich.has(x[1]); });
    if (!eigen) { r.verdacht = eigen = uebrig && a.seiten && !a.gepackt; if (!eigen) return r; }   // nie von uns geschrieben: Byte für Byte lassen
    // Eine echte Unterschrift: Wörterbuch mit /ByteRange (nicht das Wort irgendwo in einem Anhang)
    var NB = L.PDFName.of('ByteRange'), hatUnterschrift = doc.context.enumerateIndirectObjects().some(function (x) { var d = x[1]; return d instanceof L.PDFDict && (d.get(NB) || d.values().some(function (v) { return v instanceof L.PDFDict && v.get(NB); })); }); if (hatUnterschrift) { r.verdacht = r.verdacht || uebrig; return nichts('unterschrieben'); }
    try {
      bericht = reinigen(doc, L, { gruendlich: true }); r.bericht = bericht; if (!(bericht.objekte || bericht.verweise || bericht.notizen || bericht.rest)) { r.verdacht = false; return r; } r.verdacht = true;
      neu = await doc.save({ useObjectStreams: false, updateFieldAppearances: false }); if (bericht.rest || !gleichGeblieben(vor, abdruck(await L.PDFDocument.load(neu, { ignoreEncryption: true, updateMetadata: false }), L))) return nichts('gegenpruefung');
    } catch (e) { return nichts('gegenpruefung'); }
    r.bytes = neu; r.geaendert = true; return r;
  }
  function istSauber(b) { return !!b && typeof b === 'object' && sauber.has(b); }
  return API = { FASSUNG: FASSUNG, reinigen: reinigen, speichernUmhuellen: speichernUmhuellen, einhaengen: einhaengen, anzeichen: anzeichen, bytes: bytes, istSauber: istSauber, letzter: null, beiFehler: null };
});
