/* Workfloh PDF — Felderkennung.
   Drei Quellen, und jede liefert nur VORSCHLÄGE, die der Nutzer prüft:
   1. vorhandene Formularfelder im PDF (pdf.js-Annotationen) — die sind echt
   2. Linien-Erkennung offline: Unterstriche, Eingabe-Rahmen, Kästchen im Seitenbild
   3. KI (BYOK, nur nach Bestätigung): Seitenbild an den gewählten Anbieter
   Die KI trifft Koordinaten nur ungefähr. Deshalb rasten KI-Felder an erkannte
   Linien und Kästchen ein, wo welche in der Nähe liegen.
   Alle Koordinaten in Prozent der angezeigten Seite (0..100, y nach unten). */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 2. Linien-Erkennung (offline) ---------- */
  function linienErkennung(imgData) {
    const W = imgData.width, H = imgData.height, px = imgData.data;
    const dark = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < dark.length; i++, j += 4) {
      const a = px[j + 3];
      const l = a < 20 ? 255 : (px[j] * 0.299 + px[j + 1] * 0.587 + px[j + 2] * 0.114);
      dark[i] = l < 150 ? 1 : 0;
    }
    // a) waagerechte Läufe
    const minRun = Math.round(W * 0.05), maxRun = Math.round(W * 0.88);
    const runs = [];
    for (let y = 0; y < H; y++) {
      let x = 0; const row = y * W;
      while (x < W) {
        if (!dark[row + x]) { x++; continue; }
        const x0 = x; while (x < W && dark[row + x]) x++;
        // kleine Lücken (≤2 px, z. B. gestrichelte Scan-Linien) überbrücken
        while (x < W - 3 && !dark[row + x] && (dark[row + x + 1] || dark[row + x + 2])) { x++; while (x < W && dark[row + x]) x++; }
        const len = x - x0;
        if (len >= minRun) runs.push({ y, x0, x1: x });
      }
    }
    // b) übereinanderliegende Läufe zu Linien bündeln
    const lines = [];
    const offen = [];
    for (const r of runs) {
      let hit = null;
      for (const L of offen) {
        if (r.y - L.y1 <= 1) {
          const ov = Math.min(L.x1, r.x1) - Math.max(L.x0, r.x0);
          if (ov > 0.8 * Math.min(L.x1 - L.x0, r.x1 - r.x0)) { hit = L; break; }
        }
      }
      if (hit) { hit.y1 = r.y; hit.x0 = Math.min(hit.x0, r.x0); hit.x1 = Math.max(hit.x1, r.x1); }
      else { const L = { y0: r.y, y1: r.y, x0: r.x0, x1: r.x1 }; offen.push(L); lines.push(L); }
      for (let i = offen.length - 1; i >= 0; i--) if (r.y - offen[i].y1 > 1) offen.splice(i, 1);
    }
    const dick = Math.max(6, Math.round(W * 0.005));
    const echte = lines.filter(L => (L.y1 - L.y0 + 1) <= dick && (L.x1 - L.x0) <= maxRun);
    echte.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);

    const felder = [];
    const benutzt = new Set();
    // c) Rahmen: zwei Linien gleicher Breite, dazwischen ein Eingabebereich
    for (let i = 0; i < echte.length; i++) {
      if (benutzt.has(i)) continue;
      const A = echte[i];
      for (let j = i + 1; j < echte.length; j++) {
        if (benutzt.has(j)) continue;
        const B = echte[j];
        const gap = B.y0 - A.y1;
        if (gap > W * 0.3) break;
        if (gap < W * 0.012) continue;
        if (Math.abs(A.x0 - B.x0) < W * 0.012 && Math.abs(A.x1 - B.x1) < W * 0.012) {
          // senkrechte Kanten prüfen: links und rechts muss es dunkel sein
          const kante = (x) => { let n = 0; for (let y = A.y1 + 1; y < B.y0; y++) { let d = 0; for (let k = -2; k <= 2; k++) { const xx = x + k; if (xx >= 0 && xx < W && dark[y * W + xx]) d = 1; } n += d; } return n / Math.max(1, B.y0 - A.y1 - 1); };
          if (kante(A.x0) > 0.7 && kante(A.x1 - 1) > 0.7) {
            benutzt.add(i); benutzt.add(j);
            felder.push({ type: 'text', x: (A.x0 + 3) / W * 100, y: (A.y1 + 2) / H * 100, w: (A.x1 - A.x0 - 6) / W * 100, h: (gap - 3) / H * 100, quelle: 'rahmen' });
            break;
          }
        }
      }
    }
    // d) Unterstriche: Feld darüber
    const hDef = 2.0, hMin = 1.1, hMax = 2.6;
    for (let i = 0; i < echte.length; i++) {
      if (benutzt.has(i)) continue;
      const L = echte[i];
      let h = hDef;
      for (let j = i - 1; j >= 0; j--) {          // nächste Linie darüber, die sich überlappt
        const P = echte[j];
        const ov = Math.min(L.x1, P.x1) - Math.max(L.x0, P.x0);
        if (ov > 0 && P.y1 < L.y0) { h = clamp((L.y0 - P.y1) / H * 100 - 0.4, hMin, hMax); break; }
      }
      felder.push({ type: 'text', x: L.x0 / W * 100, y: L.y0 / H * 100 - h, w: (L.x1 - L.x0) / W * 100, h, quelle: 'linie', linie: L.y0 / H * 100 });
    }
    // e) Kästchen über Zusammenhangs-Komponenten
    felder.push(...kaestchen(dark, W, H));
    // f) grau hinterlegte Eingabeflächen (viele Behörden- und Kanzlei-Formulare
    //    zeichnen keine Linie, sondern eine hellgraue Fläche — Befund Klaus 2026-09-25)
    const fl = flaechen(px, W, H);
    // Eine Linie am Rand einer Fläche ist deren Kante, kein eigenes Feld
    const innerhalb = (f, g) => f.x >= g.x - 1 && f.x + f.w <= g.x + g.w + 1 && f.y + f.h >= g.y - 1.2 && f.y <= g.y + g.h + 1.2;
    const rest = felder.filter(f => !fl.some(g => innerhalb(f, g) && (f.type !== 'check' || g.type === 'check')));
    const alle = rest.concat(fl).filter(f => f.w > 0.5 && f.h > 0.3 && f.y >= 0);
    // Ein Rahmen, in dem schon zwei oder mehr Felder liegen, ist ein Kasten UM Felder
    // (z. B. „Nur von der Behörde auszufüllen") — kein eigenes Eingabefeld. Sonst las die
    // App seine Beschriftungen als Inhalt und legte sie doppelt über die echten Felder
    // (Befund Klaus 2026-09-26).
    const drin = (g, f) => g.x >= f.x - 0.5 && g.x + g.w <= f.x + f.w + 0.5 && g.y >= f.y - 0.5 && g.y + g.h <= f.y + f.h + 0.5;
    return alle.filter(f => f.type === 'check' || alle.filter(g => g !== f && g.type !== 'check' && drin(g, f)).length < 2);
  }

  /* Hellgraue, fast gleichmäßig gefüllte Rechtecke. Gesucht wird über
     Zusammenhangs-Komponenten auf einer Grau-Maske; dunkle Schrift in der
     Fläche (ausgefüllte Formulare) zählt mit, damit sie die Fläche nicht zerteilt. */
  function flaechen(px, W, H) {
    const N = W * H, art = new Uint8Array(N);   // 1 = grau, 2 = dunkel
    for (let i = 0, j = 0; i < N; i++, j += 4) {
      const r = px[j], g = px[j + 1], b = px[j + 2];
      const l = r * 0.299 + g * 0.587 + b * 0.114, sat = Math.max(r, g, b) - Math.min(r, g, b);
      art[i] = l < 150 ? 2 : (l >= 170 && l <= 247 && sat < 40) ? 1 : 0;
    }
    const seen = new Uint8Array(N), out = [];
    const stack = new Int32Array(Math.min(N, 4e6));
    for (let start = 0; start < N; start++) {
      if (art[start] !== 1 || seen[start]) continue;
      let sp = 0; stack[sp++] = start; seen[start] = 1;
      let minx = W, maxx = 0, miny = H, maxy = 0, grau = 0;
      while (sp > 0) {
        const p = stack[--sp]; const x = p % W, y = (p - x) / W;
        if (art[p] === 1) grau++;
        if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
        for (let k = 0; k < 4; k++) {
          const q = k === 0 ? (x > 0 ? p - 1 : -1) : k === 1 ? (x < W - 1 ? p + 1 : -1) : k === 2 ? p - W : p + W;
          if (q < 0 || q >= N || seen[q]) continue;
          // dunkle Punkte nur mitnehmen, wenn sie an Grau grenzen (Schrift IN der Fläche)
          if (art[q] === 1 || (art[q] === 2 && art[p] === 1)) { seen[q] = 1; if (sp < stack.length) stack[sp++] = q; }
        }
      }
      const bw = maxx - minx + 1, bh = maxy - miny + 1;
      if (bw > W * 0.95 || bh > H * 0.4) continue;                 // Seitenhintergrund, Fotos
      if (bh < H * 0.006 || bw < W * 0.012) continue;
      if (grau / (bw * bh) < 0.6) continue;                         // keine gefüllte Fläche
      // Füllgrad prüfen: innen muss es überwiegend grau sein (kein grauer Rahmen)
      let g2 = 0, t2 = 0;
      for (let y = miny + Math.floor(bh * 0.25); y <= maxy - Math.floor(bh * 0.25); y += 2)
        for (let x = minx + Math.floor(bw * 0.1); x <= maxx - Math.floor(bw * 0.1); x += 2) { t2++; if (art[y * W + x]) g2++; }
      if (t2 && g2 / t2 < 0.8) continue;
      const ar = bw / bh, quadr = ar > 0.7 && ar < 1.45 && bw < W * 0.05;
      if (!quadr && bw < W * 0.04) continue;
      out.push({ type: quadr ? 'check' : 'text', x: minx / W * 100, y: miny / H * 100, w: bw / W * 100, h: bh / H * 100, quelle: 'flaeche' });
    }
    return out;
  }

  function kaestchen(dark, W, H) {
    const seen = new Uint8Array(W * H);
    const out = [];
    const sMin = Math.max(6, Math.round(W * 0.008)), sMax = Math.round(W * 0.036);
    const stack = new Int32Array(W * H > 4e6 ? 4e6 : W * H);
    for (let start = 0; start < dark.length; start++) {
      if (!dark[start] || seen[start]) continue;
      let sp = 0; stack[sp++] = start; seen[start] = 1;
      let minx = W, maxx = 0, miny = H, maxy = 0, n = 0, zuGross = false;
      while (sp > 0) {
        const p = stack[--sp]; n++;
        const x = p % W, y = (p - x) / W;
        if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
        if (maxx - minx > sMax * 1.5 || maxy - miny > sMax * 1.5) zuGross = true;
        const nb = [p - 1, p + 1, p - W, p + W];
        for (let k = 0; k < 4; k++) {
          const q = nb[k];
          if (q < 0 || q >= dark.length) continue;
          if (k === 0 && x === 0) continue; if (k === 1 && x === W - 1) continue;
          if (dark[q] && !seen[q]) { seen[q] = 1; if (sp < stack.length) stack[sp++] = q; }
        }
      }
      if (zuGross) continue;
      const bw = maxx - minx + 1, bh = maxy - miny + 1;
      if (bw < sMin || bh < sMin || bw > sMax || bh > sMax) continue;
      const ar = bw / bh; if (ar < 0.75 || ar > 1.33) continue;
      const kante = (x0, y0, x1, y1) => {       // Anteil dunkler Punkte entlang einer Kante (±1 px)
        let d = 0, t = 0;
        if (y0 === y1) { for (let x = x0; x <= x1; x++) { t++; if (dark[y0 * W + x] || dark[Math.min(H - 1, y0 + (y0 === miny ? 1 : -1)) * W + x]) d++; } }
        else { for (let y = y0; y <= y1; y++) { t++; if (dark[y * W + x0] || dark[y * W + Math.min(W - 1, Math.max(0, x0 + (x0 === minx ? 1 : -1)))]) d++; } }
        return d / t;
      };
      if (kante(minx, miny, maxx, miny) < 0.8 || kante(minx, maxy, maxx, maxy) < 0.8) continue;
      if (kante(minx, miny, minx, maxy) < 0.8 || kante(maxx, miny, maxx, maxy) < 0.8) continue;
      let innen = 0, it = 0;
      const ix0 = minx + Math.ceil(bw * 0.3), ix1 = maxx - Math.ceil(bw * 0.3), iy0 = miny + Math.ceil(bh * 0.3), iy1 = maxy - Math.ceil(bh * 0.3);
      for (let y = iy0; y <= iy1; y++) for (let x = ix0; x <= ix1; x++) { it++; if (dark[y * W + x]) innen++; }
      if (it && innen / it > 0.2) continue;
      out.push({ type: 'check', x: minx / W * 100, y: miny / H * 100, w: bw / W * 100, h: bh / H * 100, quelle: 'kaestchen' });
    }
    return out;
  }

  /* ---------- Beschriftung aus der Textebene (nur digitale PDFs) ---------- */
  /* Kästchen (Befund 2027-01-01): Bis 1.2.26 galt auch hier „der Text links“. In „☐ Hauptwohnsitz  ☐ Nebenwohnsitz“ hieß das zweite
     Kästchen damit „Hauptwohnsitz“, und beim Ausfüllen wäre das falsche angekreuzt worden. Jetzt entscheidet die ganze Zeile:
     · Stehen alle Beschriftungen rechts oder alle links? Es gilt die Seite, auf der kein Kästchen leer ausgeht, sonst die mit den
       kleineren Abständen, sonst das, was auf der Seite üblich ist, sonst rechts.
     · Über ein Textfeld hinweg gehört kein Text dazu, und die eigene Zeile geht vor der Zeile darüber oder darunter.
     · Kästchen ohne Text dazwischen („Frage  ☐ ☐“) sind eine Tabelle: Beschriftung = Frage + Überschrift der Spalte.
     Zwei Kästchen einer Seite tragen nie still dieselbe Beschriftung. verh = Höhe ÷ Breite der Seite. */
  const WORT = /[\p{L}\p{N}]/u, FUELL = /^[_.\s…·-]+$/, KASTEN_ZEICHEN = /[☐☑☒□■▢▣❏❐❑❒◻◼◯○●\uE000-\uF8FF¨]/;
  const rechtsVon = o => o.x + o.w, mitteX = o => o.x + o.w / 2, mitteY = o => o.y + o.h / 2;
  /* Ein Textstück kann über ein Kästchen hinwegreichen („Ja      Nein“ mit gezeichnetem Kasten in der Lücke, „☐ Ja ☐ Nein“ in einem
     Stück): dort wird es geteilt. Die Lage der Teile ist gerechnet (Leerzeichen zählen halb), die Ränder gibt das Kästchen vor. */
  function anKaestchenTeilen(t, kasten) {
    const drin = kasten.filter(k => Math.abs(mitteY(k) - mitteY(t)) < Math.max(k.h, t.h) * 0.6 && mitteX(k) > t.x - k.w && mitteX(k) < rechtsVon(t) + k.w * 0.5).sort((a, b) => a.x - b.x);
    if (!drin.length) return [t];
    const zeichen = [...t.str], mass = c => /\s/.test(c) ? 0.5 : 1, summe = zeichen.reduce((n, c) => n + mass(c), 0) || 1;
    let lauf = 0; const orte = zeichen.map(c => { const von = lauf; lauf += mass(c); return [t.x + von / summe * t.w, t.x + lauf / summe * t.w]; });
    // Trennstellen: Kastenzeichen, ein einzelnes „o“/„q“ (Wingdings ohne Zuordnung) oder zwei und mehr Leerzeichen
    const stellen = [];
    for (const m of t.str.matchAll(new RegExp(KASTEN_ZEICHEN.source + '|(?<![^\\s])[oq](?![^\\s])|\\s{2,}', 'gu'))) {
      const i = [...t.str.slice(0, m.index)].length, n = [...m[0]].length;
      stellen.push({ von: i, bis: i + n, x: (orte[i][0] + orte[i + n - 1][1]) / 2, zeichen: !/^\s/.test(m[0]) });
    }
    const echte = stellen.some(s => s.zeichen) ? stellen.filter(s => s.zeichen) : stellen;
    const paare = [];
    if (echte.length === drin.length) echte.forEach((s, i) => paare.push([s, drin[i]]));
    else for (const k of drin) {
      let b = null; for (const s of echte) if (!paare.some(p => p[0] === s) && (!b || Math.abs(s.x - mitteX(k)) < Math.abs(b.x - mitteX(k)))) b = s;
      if (b && Math.abs(b.x - mitteX(k)) < 8) paare.push([b, k]);
    }
    if (!paare.length) return [t];
    paare.sort((a, b) => a[0].von - b[0].von);
    const teile = []; let ab = 0, x0 = t.x;
    const nimm = (bis, x1) => {
      const roh = zeichen.slice(ab, bis), s = roh.join(''), str = s.trim(); if (!str) return;
      const g = roh.reduce((n, c) => n + mass(c), 0), vor = [...s.slice(0, s.length - s.trimStart().length)].length * 0.5, nach = [...s.slice(s.trimEnd().length)].length * 0.5, je = Math.max(0, x1 - x0) / g;
      teile.push({ ...t, str, x: x0 + vor * je, w: Math.max(0.1, (g - vor - nach) * je) });
    };
    for (const [s, k] of paare) { nimm(s.von, Math.max(x0, k.x)); ab = s.bis; x0 = rechtsVon(k); }
    nimm(zeichen.length, Math.max(x0 + 0.1, rechtsVon(t)));
    return teile;
  }
  function beschrifteKaestchen(felder, textItems, verh) {
    const alle = felder.filter(f => f.type === 'check'), offen = alle.filter(f => !f.label); if (!offen.length) return;
    const andere = felder.filter(f => f.type !== 'check');
    // Ein Kreuz oder Kastenzeichen IM Kästchen ist keine Beschriftung
    const imKasten = t => alle.some(k => mitteX(t) > k.x && mitteX(t) < rechtsVon(k) && mitteY(t) > k.y - k.h * 0.5 && mitteY(t) < k.y + k.h * 1.5 && t.w < k.w * 1.8);
    const roh = [];
    for (const t of textItems) if ((t.str || '').trim()) for (const s of anKaestchenTeilen(t, alle)) if (!imKasten(s)) roh.push(s);
    // Wörter einer Zeile zusammensetzen (Scans und manche PDFs liefern Wort für Wort), nie über ein Kästchen hinweg
    const em = t => t.h * verh, zwischen = (a, b) => alle.some(k => mitteX(k) > mitteX(a) && mitteX(k) < mitteX(b) && Math.abs(mitteY(k) - mitteY(a)) < Math.max(k.h, a.h));
    const texte = [];
    for (const t of roh.filter(t => !FUELL.test(t.str.trim())).sort((a, b) => a.x - b.x)) {
      const v = texte.find(v => Math.abs(v.y + v.h - t.y - t.h) < Math.min(v.h, t.h) * 0.35 && t.x - rechtsVon(v) < em(t) * 0.9 && t.x - rechtsVon(v) > -em(t) * 0.5 && !zwischen(v, t));
      if (v) { v.str += (/\s$/.test(v.str) || /^\s/.test(t.str) || t.x - rechtsVon(v) > em(t) * 0.12 ? ' ' : '') + t.str.trim(); v.w = Math.max(v.w, rechtsVon(t) - v.x); }
      else texte.push({ ...t, str: t.str.trim() });
    }
    const worte = texte.filter(t => WORT.test(t.str)), fuell = roh.filter(t => FUELL.test(t.str.trim()) && t.str.trim().length > 2);
    const aufHoehe = (k, t) => Math.abs(mitteY(t) - mitteY(k)) < Math.max(1.4, k.h * 0.7);
    // der nächste Text auf einer Seite; die eigene Zeile geht weit vor der Zeile darüber oder darunter
    const nachbar = (k, seite, weit) => {
      let best = null;
      for (const t of worte) {
        if (!aufHoehe(k, t)) continue;
        let d = seite === 'rechts' ? t.x - rechtsVon(k) : k.x - rechtsVon(t);
        if (d < -1.5 || (seite === 'rechts' ? mitteX(t) < mitteX(k) : mitteX(t) > mitteX(k))) continue;
        const a = seite === 'rechts' ? mitteX(k) : mitteX(t), b = seite === 'rechts' ? mitteX(t) : mitteX(k);
        if (andere.some(o => o.y < mitteY(k) && o.y + o.h > mitteY(k) - 0.3 && mitteX(o) > a && mitteX(o) < b && o.w < 90)) continue;
        // Punkte oder Striche bis zum Kästchen („Zucker ........ ☐“) überbrücken den Abstand
        for (const p of fuell) if (aufHoehe(k, p)) { if (seite === 'links' && p.x >= rechtsVon(t) - 1 && p.x < k.x) d = Math.min(d, Math.max(0, k.x - rechtsVon(p))); }
        const schief = Math.max(0, Math.abs(mitteY(t) - mitteY(k)) - 0.35), rang = Math.max(0, d) + 25 * schief;
        if (!best || rang < best.rang) best = { t, rang, d, kosten: Math.max(0, d) + 6 * schief };
      }
      return best && best.d <= weit ? best : null;   // zu weit weg: lieber nichts als die längere Nachbarzeile
    };
    const zeilen = [];
    for (const k of alle.slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
      const z = zeilen.find(z => Math.abs(mitteY(z[0]) - mitteY(k)) < Math.min(z[0].h, k.h) * 0.6); if (z) z.push(k); else zeilen.push([k]);
    }
    const urteil = zeilen.map(z => {
      z.sort((a, b) => a.x - b.x);
      const r = z.map(k => nachbar(k, 'rechts', 8)), l = z.map(k => nachbar(k, 'links', 28));
      const leer = a => a.filter(x => !x).length, summe = a => a.reduce((n, x) => n + (x ? x.kosten : 0), 0);
      // Nur lauter Fragen links („Ich bin verheiratet:  ☐   Ich habe Kinder:  ☐“) oder lauter kurze Abstände links
      let seite = '', stark = false;
      if (leer(r) !== leer(l)) { seite = leer(r) < leer(l) ? 'rechts' : 'links'; stark = true; }
      else { const d = (summe(l) - summe(r)) / z.length; if (Math.abs(d) > 0.4) { seite = d > 0 ? 'rechts' : 'links'; stark = Math.abs(d) > 1; } }
      return { z, r, l, seite, stark };
    });
    const stimmen = { rechts: 0, links: 0 }; urteil.forEach(u => { if (u.stark && u.z.length > leereZahl(u)) stimmen[u.seite] += u.z.length; });
    function leereZahl(u) { return (u.seite === 'links' ? u.l : u.r).filter(x => !x).length; }
    const name = s => s.replace(/[_.:…\s]+$/, '');
    const frageZu = k => {
      let best = null;   // Frage links in derselben Zeile, sonst in den Zeilen direkt darüber
      for (const t of worte) if (/[?:]$/.test(t.str) && t.str.length >= 4 && aufHoehe(k, t) && rechtsVon(t) < k.x && (!best || t.x > best.x)) best = t;
      if (!best) for (const t of worte) { const d = k.y - (t.y + t.h); if (/[?:]$/.test(t.str) && t.str.length >= 4 && d > -0.3 && d < 2.2 && t.x < rechtsVon(k) + 1 && !worte.some(o => o !== t && o.y > t.y + t.h * 0.5 && o.y + o.h < k.y + k.h * 0.3 && o.x < rechtsVon(t) && rechtsVon(o) > t.x) && (!best || d < best.d - 0.5 || (d < best.d + 0.5 && t.x > best.x))) best = { ...t, d }; }   // zwei Fragen nebeneinander: die nächste links, nicht die erste der Zeile
      return best ? name(best.str.replace(/\?+$/, '')) : '';
    };
    // Überschrift der Spalte: über dem obersten Kästchen, das ohne Lücke über diesem steht
    const spalte = k => {
      let oben = k;
      for (;;) { const h = alle.filter(o => Math.abs(mitteX(o) - mitteX(k)) < k.w * 0.7 && o.y < oben.y && oben.y - o.y < 9).sort((a, b) => b.y - a.y)[0]; if (!h || worte.some(t => t.w < 22 && mitteY(t) > mitteY(h) && mitteY(t) < mitteY(oben) && mitteX(k) > t.x - 1 && mitteX(k) < rechtsVon(t) + 1)) break; oben = h; }
      let best = null;
      for (const t of worte) { const d = oben.y - (t.y + t.h); if (d < -0.3 || d > 5 || t.w > 22 || mitteX(k) < t.x - 1 || mitteX(k) > rechtsVon(t) + 1) continue; if (!best || d < best.d) best = { t, d }; }
      return best ? name(best.t.str) : '';
    };
    for (const u of urteil) {
      const { z } = u, seite = u.seite && u.stark ? u.seite : stimmen.rechts !== stimmen.links ? (stimmen.rechts > stimmen.links ? 'rechts' : 'links') : u.seite || 'rechts';
      const wahl = seite === 'links' ? u.l : u.r;
      // Kästchen einer Tabelle: mindestens zwei, zwischen denen kein Text steht
      const gruppe = z.map((k, i) => (i && !worte.some(t => aufHoehe(k, t) && Math.abs(mitteY(t) - mitteY(k)) < k.h && mitteX(t) > mitteX(z[i - 1]) && mitteX(t) < mitteX(k))) || (i < z.length - 1 && !worte.some(t => aufHoehe(k, t) && Math.abs(mitteY(t) - mitteY(k)) < k.h && mitteX(t) > mitteX(k) && mitteX(t) < mitteX(z[i + 1]))));
      z.forEach((k, i) => {
        if (k.label) return;
        let text = wahl[i] ? name(wahl[i].t.str) : '';
        if (gruppe[i]) {
          let a = i, b = i; const luecke = (p, q) => worte.some(t => aufHoehe(k, t) && Math.abs(mitteY(t) - mitteY(k)) < k.h && mitteX(t) > mitteX(z[p]) && mitteX(t) < mitteX(z[q]));
          while (a > 0 && !luecke(a - 1, a)) a--; while (b < z.length - 1 && !luecke(b, b + 1)) b++;
          const fr = nachbar(z[a], 'links', 90) || nachbar(z[b], 'rechts', 60), kopf = spalte(k), frage = fr ? name(fr.t.str.replace(/\?+\s*$/, '')) : '';
          text = frage && kopf ? frage.slice(0, Math.max(20, 58 - kopf.length)) + ': ' + kopf : frage ? frage.slice(0, 50) + ' (' + (i - a + 1) + ')' : kopf || text;
        } else if (text && text.replace(/[^\p{L}]/gu, '').length <= 5) { const fr = frageZu(k); if (fr && fr !== text) text = fr.slice(0, 52) + ': ' + text; }   // „Ja“ allein sagt nichts
        if (!text) { const t = nachbar(k, 'links', 90); if (t && z.length === 1) text = name(t.t.str); }
        if (!text) text = spalte(k);
        if (text) k.label = text.slice(0, 60);
      });
    }
    // Dieselbe Beschriftung zweimal: die Frage davor, sonst die Spalte; bleibt es dabei, eine Zahl
    const gleich = () => { const m = new Map(); for (const k of alle) if (k.label) m.set(k.label, (m.get(k.label) || []).concat(k)); return [...m.values()].filter(a => a.length > 1); };
    for (const g of gleich()) for (const k of g) if (offen.includes(k)) { const fr = frageZu(k); if (fr && !k.label.startsWith(fr)) k.label = (fr.slice(0, 40) + ': ' + k.label).slice(0, 60); }
    for (const g of gleich()) { let n = 0; for (const k of g) { n++; if (n > 1 && offen.includes(k)) k.label = k.label.slice(0, 54) + ' (' + n + ')'; } }
  }

  function beschrifte(felder, textItems, verh) {
    if (!textItems || !textItems.length) return;
    beschrifteKaestchen(felder, textItems, verh || 1.414);
    for (const f of felder) {
      if (f.label || f.type === 'check') continue;
      const cy = f.y + f.h / 2;
      let best = null, bd = 1e9;
      for (const t of textItems) {
        const s = (t.str || '').trim(); if (!s || /^[_.\s…-]+$/.test(s)) continue;
        const tcy = t.y + t.h / 2;
        if (Math.abs(tcy - cy) < Math.max(1.4, f.h * 0.7) && t.x + t.w <= f.x + 1.5) {
          const d = f.x - (t.x + t.w); if (d < 28 && d < bd) { bd = d; best = s; }
        }
      }
      if (!best) {
        for (const t of textItems) {
          const s = (t.str || '').trim(); if (!s || /^[_.\s…-]+$/.test(s)) continue;
          const ov = Math.min(f.x + f.w, t.x + t.w) - Math.max(f.x, t.x);
          const d = f.y - (t.y + t.h);
          if (ov > 0 && d >= -0.3 && d < 3 && d < bd) { bd = d; best = s; }
        }
      }
      if (best) f.label = best.replace(/[_.:…\s]+$/, '').slice(0, 60);
    }
  }

  /* ---------- 3. KI ---------- */
  const ANBIETER = {
    mistral: { label: 'Mistral (EU · Paris)', region: 'EU', kind: 'openai', base: 'https://api.mistral.ai/v1', modell: 'pixtral-large-latest', konsole: 'https://console.mistral.ai/api-keys' },
    anthropic: { label: 'Anthropic (Claude · USA)', region: 'USA', kind: 'anthropic', base: 'https://api.anthropic.com/v1/messages', modell: 'claude-sonnet-5', konsole: 'https://console.anthropic.com/settings/keys' },
    openai: { label: 'OpenAI (USA)', region: 'USA', kind: 'openai', base: 'https://api.openai.com/v1', modell: 'gpt-4o', konsole: 'https://platform.openai.com/api-keys' }
  };

  const PROMPT = 'Du siehst eine Seite eines Formulars oder Dokuments. Finde jede Stelle, an der jemand etwas eintragen, ankreuzen oder unterschreiben soll. '
    + 'Gib den EINGABEBEREICH an (die Linie, das leere Kästchen, den leeren Rahmen), NICHT die Beschriftung daneben. '
    + 'Antworte AUSSCHLIESSLICH mit JSON in genau dieser Form, ohne weiteren Text: '
    + '{"text":"der gesamte gedruckte Text der Seite","felder":[{"typ":"text|datum|kaestchen|email|internetadresse|unterschrift","bezeichnung":"kurze Beschriftung aus dem Formular","x":0,"y":0,"b":0,"h":0}]} '
    + 'x und y sind die linke obere Ecke des Eingabebereichs in Prozent der Bildbreite bzw. Bildhöhe (0 bis 100), b und h Breite und Höhe in Prozent. '
    + 'Ein Textfeld auf einer Linie reicht von der Linie etwa 2 Prozent nach oben. Erfinde keine Felder, wo kein Eingabebereich sichtbar ist, und trage niemals gedruckte Inhalte als Feldwert ein. Gibt es keine Felder, ist die Liste leer.';

  /* Kandidaten nummeriert ins Bild zeichnen: die KI muss dann nur noch sagen,
     WAS an Stelle 3 hingehört — die Position kommt aus dem Bild selbst. Das ist
     genauer, als die KI Koordinaten schätzen zu lassen (Befund Klaus 2026-09-25:
     „setzt sie alle auf den Haufen"). */
  function markiertesBild(canvas, kand) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const x = c.getContext('2d'); x.drawImage(canvas, 0, 0);
    const W = c.width, H = c.height, fs = Math.max(12, Math.round(W / 90));
    x.font = 'bold ' + fs + 'px sans-serif'; x.textBaseline = 'top';
    kand.forEach((k, i) => {
      const bx = k.x / 100 * W, by = k.y / 100 * H, bw = k.w / 100 * W, bh = k.h / 100 * H;
      x.strokeStyle = '#e0231b'; x.lineWidth = 2; x.strokeRect(bx, by, bw, bh);
      const t = String(i + 1), tw = x.measureText(t).width + 6;
      x.fillStyle = '#e0231b'; x.fillRect(bx, by, tw, fs + 4); x.fillStyle = '#fff'; x.fillText(t, bx + 3, by + 2);
    });
    return c.toDataURL('image/jpeg', 0.85);
  }
  function promptMitKandidaten(kand) {
    if (!kand.length) return PROMPT;
    return 'Du siehst eine Seite eines Formulars. Rot umrandet und nummeriert sind Stellen, die eine Bilderkennung als mögliche Eingabefelder gefunden hat (' + kand.length + ' Stück). '
      + 'Aufgabe: 1) Sage für JEDE Nummer, ob dort wirklich etwas eingetragen oder angekreuzt wird, und wenn ja, welche Beschriftung aus dem Formular dazugehört und welche Art es ist. '
      + 'Bei Ja/Nein-Kästchen nenne die Frage mit, z. B. "Unfallzeugen: Ja". '
      + '2) Liste zusätzlich Eingabestellen, die NICHT rot markiert sind (die Koordinaten müssen die Eingabefläche selbst treffen, z. B. die graue Fläche oder den Platz über der Linie — NIE die gedruckte Beschriftung daneben oder darüber), mit Koordinaten in Prozent der Bildbreite und -höhe (0 bis 100, linke obere Ecke). '
      + 'Antworte AUSSCHLIESSLICH mit JSON in dieser Form: '
      + '{"text":"der gesamte gedruckte Text der Seite","felder":[{"nr":1,"typ":"text|datum|kaestchen|email|internetadresse|unterschrift","bezeichnung":"...","inhalt":""}],"keinFeld":[5],"zusaetzlich":[{"typ":"text","bezeichnung":"...","x":0,"y":0,"b":0,"h":0}]} '
      + 'Steht in einem Eingabefeld bereits etwas (ausgefüllt, gestempelt, angekreuzt), gib es unter "inhalt" wortgetreu wieder (bei Kästchen true/false); die Beschriftung des Feldes gehört NICHT in "inhalt".';
  }

  async function fehlerText(resp) {
    let t = ''; try { t = await resp.text(); } catch (_) {}
    let m = t; try { const j = JSON.parse(t); m = (j.error && (j.error.message || j.error.type)) || j.message || t; } catch (_) {}
    if (resp.status === 401) return 'Schlüssel ungültig (401). ' + String(m).slice(0, 160);
    if (resp.status === 429) return 'Zu viele Anfragen oder Kontingent erschöpft (429). ' + String(m).slice(0, 160);
    return 'Fehler ' + resp.status + ': ' + String(m).slice(0, 220);
  }

  async function kiAnfrage(cfg, bildDataUrl, prompt) {
    if (Array.isArray(window.WFP && WFP.wegeAus) && WFP.wegeAus.includes('kiErkennen')) throw new Error('Dieser Weg ist in dieser App ausgeschaltet.');   // von der Hülle ausgeschaltet
    prompt = prompt || PROMPT;
    const a = ANBIETER[cfg.anbieter]; if (!a) throw new Error('Unbekannter KI-Anbieter');
    const key = (cfg.schluessel || '').trim(); if (!key) throw new Error('Kein Schlüssel für ' + a.label + ' hinterlegt');
    const modell = (cfg.modell || '').trim() || a.modell;
    if (a.kind === 'anthropic') {
      const b64 = bildDataUrl.split(',')[1];
      const resp = await fetch(a.base, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: modell, max_tokens: 12000, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }, { type: 'text', text: prompt }] }] }) });
      if (!resp.ok) throw new Error(await fehlerText(resp));
      const j = await resp.json(); return (j.content || []).map(c => c.text || '').join('');
    }
    const resp = await fetch(a.base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({ model: modell, max_tokens: 12000, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: bildDataUrl } }] }] }) });
    if (!resp.ok) throw new Error(await fehlerText(resp));
    const j = await resp.json(); return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
  }

  /* Kurzer Verbindungstest (Text, wenige Token) — sagt, ob Schlüssel und Modell angenommen werden. */
  async function kiTest(cfg) {
    const a = ANBIETER[cfg.anbieter]; const key = (cfg.schluessel || '').trim();
    if (!key) throw new Error('Kein Schlüssel eingetragen');
    const modell = (cfg.modell || '').trim() || a.modell;
    if (a.kind === 'anthropic') {
      const r = await fetch(a.base, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: modell, max_tokens: 10, messages: [{ role: 'user', content: 'Antworte nur mit: OK' }] }) });
      if (!r.ok) throw new Error(await fehlerText(r)); return modell;
    }
    const r = await fetch(a.base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({ model: modell, max_tokens: 10, messages: [{ role: 'user', content: 'Antworte nur mit: OK' }] }) });
    if (!r.ok) throw new Error(await fehlerText(r)); return modell;
  }

  function kiAuswerten(text, bild) {
    const s = String(text || '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('Die KI hat kein lesbares Ergebnis geliefert.');
    let j; try { j = JSON.parse(s.slice(a, b + 1)); } catch (e) { throw new Error('Die KI-Antwort war kein gültiges JSON.'); }
    const arr = (Array.isArray(j) ? j : (j.felder || j.fields || [])).concat(Array.isArray(j.zusaetzlich) ? j.zusaetzlich : []);
    // Einheit der Koordinaten: Prozent wie verlangt — manche Modelle liefern aber
    // Pixel des Bildes oder Promille. Einmal für die ganze Antwort entscheiden.
    let maxX = 0, maxY = 0;
    for (const f of arr) { const w = +(f.b ?? f.w ?? f.breite) || 0, h = +(f.h ?? f.hoehe) || 0; if (Number.isFinite(+f.x)) maxX = Math.max(maxX, +f.x + w); if (Number.isFinite(+f.y)) maxY = Math.max(maxY, +f.y + h); }
    let fx = 1, fy = 1;
    if (maxX > 101 || maxY > 101) {
      const passtInsBild = bild && maxX <= bild.w * 1.02 && maxY <= bild.h * 1.02;
      if (passtInsBild && (maxX > 1001 || maxY > 1001 || Math.max(bild.w, bild.h) <= 1001)) { fx = 100 / bild.w; fy = 100 / bild.h; }   // Pixel
      else { fx = fy = 0.1; }                                                                                                          // Promille
    }
    const typ = t => { t = String(t || '').toLowerCase(); if (/kaest|kästch|check|box|kreuz/.test(t)) return 'check'; if (/datum|date/.test(t)) return 'datum'; if (/unterschr|sign/.test(t)) return 'unterschrift'; if (/mail/.test(t)) return 'email'; if (/internet|url|web|link/.test(t)) return 'url'; return 'text'; };
    const out = [];
    for (const f of arr) {
      const t0 = typ(f.typ || f.type), lab0 = String(f.bezeichnung || f.label || '').trim().slice(0, 60);
      const nr = parseInt(f.nr, 10);
      const inh = f.inhalt == null ? '' : (typeof f.inhalt === 'boolean' ? f.inhalt : String(f.inhalt).trim().slice(0, 2000));
      if (Number.isFinite(nr) && nr > 0) { out.push({ nr, type: t0, label: lab0 || (/unterschrift|sign/i.test(String(f.typ)) ? 'Unterschrift' : ''), inhalt: inh, quelle: 'ki' }); continue; }
      let x = +f.x * fx, y = +f.y * fy, w = +(f.b ?? f.w ?? f.breite) * fx, h = +(f.h ?? f.hoehe) * fy;
      if (![x, y, w, h].every(Number.isFinite)) continue;
      if (x <= 1 && y <= 1 && w <= 1 && h <= 1) { x *= 100; y *= 100; w *= 100; h *= 100; }   // Anteile statt Prozent
      x = clamp(x, 0, 99); y = clamp(y, 0, 99); w = clamp(w, 0.8, 100 - x); h = clamp(h, 0.6, 100 - y);
      const t = typ(f.typ || f.type);
      const lab = String(f.bezeichnung || f.label || '').trim().slice(0, 60);
      out.push({ type: t, x, y, w, h, label: lab || (/unterschrift|sign/i.test(String(f.typ)) ? 'Unterschrift' : ''), inhalt: inh, quelle: 'ki' });
    }
    const kein = (Array.isArray(j.keinFeld) ? j.keinFeld : []).map(n => parseInt(n, 10)).filter(Number.isFinite);
    return { felder: out, kein, text: typeof j.text === 'string' ? j.text.slice(0, 40000) : '' };
  }

  /* KI-Felder an erkannte Linien/Kästchen einrasten; übrige Linienfelder dazulegen. */
  function zusammenfuehren(ki, linien, kein) {
    // Nummerierte Antworten übernehmen die Lage des Kandidaten
    const kand = linien.slice(), weg = new Set();
    (kein || []).forEach(n => { if (kand[n - 1]) weg.add(kand[n - 1]); });
    const benannt = [];
    for (const k of ki.filter(k => k.nr)) {
      const c = kand[k.nr - 1]; if (!c || weg.has(c) || benannt.some(b => b.q === c)) continue;
      benannt.push({ q: c, f: Object.assign({}, c, { type: c.type === 'check' ? 'check' : k.type === 'check' ? 'text' : k.type, label: k.label || c.label, inhalt: k.inhalt, quelle: 'ki', eingerastet: true }) });
    }
    ki = ki.filter(k => !k.nr).concat(benannt.map(b => b.f));
    linien = linien.filter(l => !weg.has(l) && !benannt.some(b => b.q === l));
    const frei = linien.slice();
    const nimm = f => { const i = frei.indexOf(f); if (i >= 0) frei.splice(i, 1); };
    for (const k of ki) {
      if (k.type === 'check') {
        let best = null, bd = 3;
        for (const l of frei) { if (l.type !== 'check') continue; const d = Math.hypot((l.x + l.w / 2) - (k.x + k.w / 2), (l.y + l.h / 2) - (k.y + k.h / 2)); if (d < bd) { bd = d; best = l; } }
        if (best) { Object.assign(k, { x: best.x, y: best.y, w: best.w, h: best.h, eingerastet: true }); nimm(best); }
        continue;
      }
      let best = null, bd = 3.2;
      for (const l of frei) {
        if (l.type === 'check') continue;
        const ov = Math.min(k.x + k.w, l.x + l.w) - Math.max(k.x, l.x);
        if (ov < 0.4 * Math.min(k.w, l.w)) continue;
        const d = Math.abs((k.y + k.h) - (l.y + l.h));
        if (d < bd) { bd = d; best = l; }
      }
      if (best) { Object.assign(k, { x: best.x, y: best.y, w: best.w, h: best.h, eingerastet: true }); nimm(best); }
    }
    const iou = (a, b) => { const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)); const i = ix * iy; return i / (a.w * a.h + b.w * b.h - i || 1); };
    const rest = frei.filter(l => !ki.some(k => iou(k, l) > 0.15));
    return ki.concat(rest);
  }

  /* Schon belegt? (Klaus 2026-11-03: „Logos als Feld erkannt oder Überschriften … ausschließen" · „vorausgefüllte Felder …
     braucht nicht noch einmal nachgetragen werden, es sei denn … Datum, Doppelpunkt … ohne danach folgenden Text" ·
     „Unterstrichene Texte … auch nicht mit"). Ein offline gefundener Kandidat (Rahmen, Linie, graue Fläche) wird KEIN Feld, wenn
     · in ihm schon Text der Textebene steht, der keine Beschriftung ist (endet nicht auf „:“) — ausgefüllt, Überschrift,
       unterstrichener Text über einer Linie; oder
     · in ihm sichtbar gezeichnet ist, was nicht als Beschriftung in der Textebene steht (Logo, Bild mit Text, Scan mit Text):
       mehr als TINTE_MAX der Fläche dunkel oder kräftig farbig.
     Kästchen und Felder, die eine KI benannt hat, bleiben unberührt. Gibt den Grund zurück ('text' · 'bild') oder ''.
     img = ImageData der ganzen Seite, items = Textstücke in Prozent der Seite ({str, x, y, w, h}). */
  const TINTE_MAX = 0.04;
  function istBeschriftung(s) { return /:\s*$/.test(String(s || '').replace(/[_.…]{3,}/g, '').trim()); }
  function schonBelegt(f, items, img, inhalt) {
    if (!f || f.type === 'check' || f.quelle === 'ki') return '';
    if (typeof inhalt === 'string' && inhalt.trim() && !/^\p{L}$/u.test(inhalt.trim())) return 'text';
    if (!img) return '';
    const W = img.width, H = img.height, px = img.data;
    const x0 = Math.max(0, Math.round(f.x / 100 * W) + 2), x1 = Math.min(W, Math.round((f.x + f.w) / 100 * W) - 2);
    // bei einer Linie das untere Fünftel (die Linie selbst) auslassen
    const y0 = Math.max(0, Math.round(f.y / 100 * H) + 2), y1 = Math.min(H, Math.round((f.y + f.h * (f.quelle === 'linie' ? 0.8 : 1)) / 100 * H) - 2);
    if (x1 - x0 < 3 || y1 - y0 < 3) return '';
    const marken = (items || []).filter(t => istBeschriftung(t.str) || (f.label && String(t.str || '').trim().replace(/[:\s]+$/, '').toLowerCase() === String(f.label).replace(/[:\s]+$/, '').toLowerCase()))
      .map(t => [t.x / 100 * W - 2, t.y / 100 * H - 2, (t.x + t.w) / 100 * W + 2, (t.y + t.h) / 100 * H + 3]);
    let tinte = 0, n = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      if (marken.some(m => x >= m[0] && x <= m[2] && y >= m[1] && y <= m[3])) continue;
      const i = (y * W + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2];
      n++;
      if (r * 0.299 + g * 0.587 + b * 0.114 < 150 || Math.max(r, g, b) - Math.min(r, g, b) > 70) tinte++;
    }
    return n && tinte / n > TINTE_MAX ? 'bild' : '';
  }

  window.WFP = window.WFP || {};
  window.WFP.Erkennung = { schonBelegt, istBeschriftung, TINTE_MAX, linienErkennung, beschrifte, ANBIETER, kiAnfrage, kiAuswerten, kiTest, zusammenfuehren, markiertesBild, promptMitKandidaten, PROMPT };
})();
