**🔬 Regel: Forschung nur in Kimhub (Klaus 2026-10-31: „einheitlich alles in Kimhub … in den einzelnen Repos soll keine Forschungseinträge sein“):** jeder Forschungseintrag (Sitzungs-Befunde, Messungen, Stunden-Auswertungen, Forschungsnotizen) kommt nach **Kimhub `forschung/messungen/`**; in diesem Repo werden keine Forschungseinträge geführt und keine Forschungsdateien angelegt. Öffentliche Forschungs**aufgaben** stehen in Sage-Protokol.

# Workfloh PDF — Sitzungs-Anker

## Importabschluss für native Eingänge

`__wfpdf.importDateien(files, ordner, { still: true, vorSpeichern })` unterstützt einen optionalen
asynchronen Haken. Er erhält das fertig gelesene Dokument und `{ bytes, original }`, bevor Dateien,
Dokument oder Seitentext gespeichert werden. Ein nativer Adapter kann dort seine vorab reservierte
Kennung und Herkunft setzen. Ein abgelehnter Haken erzeugt keinen erfolgreichen Dokumenteintrag.
PDF-Lesen, Bildumwandlung, aufgehobenes Original und die manuelle Prüfung bleiben im normalen Import.
Arbeitsstand-Dateien verwenden denselben Haken, erhalten ihre Felder und liefern ebenfalls die tatsächlich
gespeicherten Dokumente zurück; `still` öffnet dabei keinen Editor. Fremde Prüfbefunde werden weiterhin verworfen.
Der Aufrufer muss anschließend den dauerhaften Speicher zurücklesen und seine eigene Quittung sichern;
der Haken selbst ist keine Empfangsbestätigung und keine atomare Datenbanktransaktion.

Version **1.1.7**, Cache **v112**, `app.js?v=75`. Browserprobe `tests/import-abschluss.mjs` in `npm test`;
Gegenprobe `node tests/gegenprobe_import-abschluss.mjs` verändert nur Wegwerfkopien.

PWA für Formulare: einlesen (PDF, Foto, Ordner) → Felder erkennen oder setzen →
ausfüllen → festes / ausfüllbares PDF / leere Vorlage. Kein Build-Schritt.
Vorlage war der Originaldokument-Modus von Mein-WorkFloh (Felder in Prozent
über der echten Seite, „bearbeiten" gegen „ausfüllen").

## 🌐 Unter der Adresse steht die Browser-App (ausgeliefert seit 2026-12-29)

Klaus: „Die native App soll die Workflow PDF Pro sein … die PWA-App Workflow PDF heißen.“ An der Stelle dieser App steht die Browser-App „Workflow PDF“, gebaut in
Workflow-PDF-Pro (`docs/BROWSER-APP.md`, Nachweis dort `docs/VEROEFFENTLICHUNG-BROWSER-2.0.0.json`). **Dieses Repo bleibt unverändert die Quelle des Kerns** für Pro,
Familienakte, Private Akte und Familienbüro.
- ⚠ **Ein Merge auf `main` ändert die Seite nicht mehr.** Klaus hat die Quelle der Seite am 2026-12-29 auf „GitHub Actions“ gestellt. Ältere Einträge hier, nach denen ein Merge
  ausliefert oder danach der Lauf „pages build and deployment“ anzusehen ist, sind überholt.
- **So kommt eine Änderung am Kern zu den Nutzern:** Merge hier → Workflow-PDF-Pro zieht den Kern nach (`upstream/`) → Nummer der Browser-App erhöhen → Ablauf
  „Browser-App ausliefern“ (`.github/workflows/browser-app.yml`, von Hand) mit Inhalt `browser-app`. Der Inhalt `alte-app` stellt die App aus diesem Repo zurück.
- ⚠ Die Browser-App arbeitet in **denselben** Datenbanken und Einstellungen wie diese App. **Wer hier einen neuen Namen in IndexedDB, localStorage oder den Vorräten einführt,
  meldet ihn dort an** (`FREI` in `tools/native/prepare-pwa.mjs`, Probe A); wer die Nummer von `WorkflohPDF1` erhöht, nimmt den Rückweg.

## ☑ Ankreuzkästchen heißen richtig, erster Zug, Scan ohne Fehlalarm (1.2.28, 2027-01-01)

Drei Funde vom Dreh des Erklärvideos, mit erfundenen Daten nachgestellt:
- **Kästchen** (`beschrifteKaestchen` in erkennung.js): Bis 1.2.26 galt der Text LINKS. Im Beispiel-Amtsformular hieß das Kästchen „Nebenwohnsitz“ dadurch „Hauptwohnsitz“, beim Ausfüllen wäre das falsche
  angekreuzt worden. Jetzt entscheidet die ganze Zeile: die Seite, auf der kein Kästchen leer ausgeht, sonst die kleineren Abstände, sonst was auf der Seite üblich ist, sonst rechts. Textstücke, die über ein Kästchen
  reichen, werden geteilt, Wörter eines Scans zusammengesetzt; Kästchen ohne Text dazwischen sind eine Tabelle („Frage: Spalte“). Nie zwei gleiche Namen auf einer Seite; ohne Text in der Nähe lieber kein Name.
  `ER.beschrifte(felder, items, höhe ÷ breite)`. Textfelder unverändert. ⚠ Schon gesetzte Felder behalten ihren alten Namen, bis „Felder erkennen“ noch einmal läuft; übernommene („✓ Passt“) bleiben immer.
- **Erster Zug** (`ziehen`): Stand der Cursor noch in „Bezeichnung“ eines anderen Feldes, entstanden die Felder beim Anfassen neu, das gezogene hing nicht mehr in der Seite: Fehler in der Konsole, der Zug ging verloren.
- **Scanner, unsichtbare Textebene** (`textUnsichtbar`, auch von der Pro-Hülle benutzt): Jede Zeile stand als EIN Text da. In Zeilen mit weiten Lücken lagen die hinteren Wörter bis zu 36 % daneben auf leerem Papier:
  Suchtreffer trafen daneben, und die Prüfung meldete den eigenen Scan als „Unsichtbarer Text“. Jetzt steht jedes Wort an seiner Stelle (`z.worte`), und was im fertigen Bild nicht zu sehen ist, kommt nicht hinein (`zuSehen`).
  ⚠ Ältere Scans behalten ihre Textebene. `scanner.js` in den WorkFlohs neu kopieren.
- **1.2.28:** Stehen zwei Fragen nebeneinander über ihren Ja/Nein-Kästchen, gilt die nächste links, nicht die erste der Zeile (Fund der Durchsicht von Pro 1.0.43; 1.2.27 wurde nie ausgegeben).
- Version **1.2.28**, Cache **v145**, `app.js?v=105`, `erkennung.js?v=9`, `scanner.js?v=16`. Proben `tests/kaestchen.mjs` (35), `tests/scan-textebene.mjs` (10), `tests/feldschrift.mjs` 6b, `tests/schief.mjs` E misst jetzt jedes Wort ·
  Gegenprobe `node tests/gegenprobe_kaestchen.mjs` (12 Fälle). ⚠ Am Tablet und an echten Formularen nicht gemessen.

## 🪟 Neues Aussehen der Fenster (1.2.26, 2026-12-28)

Maßstab ist die neue Oberfläche von Workflow PDF Pro (`native-einstellungen.css`). Umgestellt sind alle Fenster des Kerns, auch Scanner, Briefkopf und Bildbeschreibung; „Stapel prüfen“, Mycel und
Siegel nur per CSS. Kein anderer Ablauf, keine neue Funktion.
- **Kern:** `dialog(html, onMount, art)`; ohne `art` ordnet `fensterBauen` die vorhandenen Knoten: Titel und ✕ fest oben, Knöpfe fest unten (`.fe-kopf`, `.fe-rumpf`, `.fe-fuss`), dazwischen rollt es.
  ✕ tippt den Knopf zum Schließen (`data-x`, `data-n`, `data-hinok`, `data-rest="nein"`) und beendet damit auch wartende Abläufe. Erklärtext in `[data-fe-info]` liegt hinter ⓘ. ⚠ **Nie dahinter:**
  was unverdeckt hinausgeht, was ersetzt oder gelöscht wird, was etwas kostet, der Unterschied zwischen fest und ausfüllbar.
- ⚠ `'alt'`: Einstellungen, Sicherung und Sprachwahl behalten ihren Aufbau, die Pro-Hülle baut sie selbst um. `'flach'`: In „Gespeichert“ bleiben die Sätze direkt im Fenster; die Pro-Hülle
  ersetzt die ersten beiden und sucht sie als `:scope > p` (`native-vault.js`). Mit dem Aufbau der anderen Fenster stünde dort „in diesem Browser gespeichert“, obwohl der Tresor offen ist.
- **Kurzmeldung** (`#toast`) steht bei offenem Fenster oben statt über den Knöpfen und lässt Tipps durch, nur ihr eigener Knopf nimmt sie an. Trifft der Tipp dahinter nur den Hintergrund, bleibt das Fenster offen.
- **Löschen und Verwerfen** (`nimmtWeg` in app.js): Der Fokus steht auf „Abbrechen“, Enter löscht nicht. Erkannt am Wortlaut, weil `scanner.js` (gleich in den WorkFlohs) `frage()` ohne weitere Angabe ruft.
- **Unterschrift:** Das Feld misst sich am Inhalt des Fensters, der Strich rechnet die angezeigte Breite mit ein.
- **Mycel und Siegel:** Die Module setzen dunkle Farben am Element. Das CSS stellt erst alles auf Tinte auf Weiß und gibt dann Meldungen ihre Farbe zurück. Neues aus Sage bleibt so lesbar; Lampen behalten ihre Farbe.
- **Aus der Prüfung von 1.2.25:** Scheitert ein bestätigter Download, ist das Ja verbraucht (`modellSchuetzen`): Ein nacktes `reload()` holt nichts mehr. `WFP.modellBereit()` wartet auf einen laufenden
  bestätigten Download (`_mitJa`), statt „liegt nicht auf dem Gerät“ zu melden; sonst blieb „Im Netz antworten“ aus.
- Nebenbei: „· 1 S. ·“ in der Dokumentliste und „Prüfen (n) ▶“ im Stapel waren auf EN/RU/AR nie übersetzt.
- Version **1.2.26**, Cache **v143**, `app.js?v=104`, `style.css?v=55`, `sprache-texte.js?v=74` (3 neue Sätze je EN/RU/AR). Probe `tests/aussehen.mjs` (175, in `npm test`: 360 und 1333 px, vier Sprachen,
  Schrift 130 %, Kontrast, Tippflächen, nichts verdeckt) · Gegenprobe `node tests/gegenprobe_aussehen.mjs` (24 Fälle). ⚠ Am Tablet nicht gemessen; Mycel und Siegel sprechen nur DE und EN.

## 🧩 SBKIM-Module auf einem Stand, Sage main `13f6fa28` (1.2.25, 2026-12-28)

Byte-gleich übernommen: 01, 02, 03, 04, 15, 16b, 23, 23-UI; 05, 05b, 07, 16 waren schon gleich. Prüfsummen in `tests/knoten.mjs`. ⚠ **01 und 02 nur zusammen** tauschen.
- **Kein Download ohne Ja, jetzt im Modul:** Mycel-Fenster, Modul 04 und Modul 23 sehen still nach (`ladeVomGeraet()`) und sagen sonst `modell_nicht_auf_dem_geraet`. Das Siegel (16b) fragt mit Größe
  (`ladeMitJa()`), erst dann lädt es. Das Ja gilt nur für dieses Laden. Ein bestätigter Download wird von niemandem verworfen, wer dazukommt, wartet.
- **Weggefallen in app.js:** das eigene Warten auf die Zustimmung und die Quellenwahl für fremde Aufrufer, beides kann Modul 03. **Geblieben:** `modellSchuetzen` (dünn), denn `init()` ohne Angabe
  und direktes Rechnen laden in Modul 03 weiter herunter; dazu die eigene Rückfrage der App (`modellInit(true)`) und `quelleSetzen` davor.
- **Netz:** Modul 23 meldet beim Einschalten `ohneModell`; dann steht in ⚙️ „Ohne Sprachmodell geht keine Antwort hinaus, bis es geladen ist.“ (`stand().ohneModell`).
- `siegel-inhalt.js` und `bedeutung.js` brauchten keine Änderung. ⚠ Weiter nie `sampleContent`.
- **Kennung:** Eine gesunde bleibt Byte für Byte, geprüft gegen die Module aus 1.2.23 (`tests/stand-1.2.23/`, nie ändern). Passt die Visitenkarte nicht zum Schlüssel (alter Wettlauf zweier Fenster),
  unterschreibt Modul 02 sie neu; der Schlüssel bleibt. Dokumente liegen in einer anderen Datenbank und werden nicht berührt.
- Version **1.2.25**, Cache **v142**, `app.js?v=103`, `netz.js?v=5`, `sbkim-init.js?v=7`, `03_embedding.js?v=6`, `04_match.js?v=4`, `sprache-texte.js?v=73` (2 neue Sätze je EN/RU/AR).
  Proben `tests/kennung.mjs` (10, in `npm test`), `suche-frist.mjs` Teil O (55), `netz.mjs` A8 · Gegenproben `gegenprobe_kennung.mjs` (5), `gegenprobe_suche-frist.mjs` (76), `gegenprobe_netz.mjs` (27).
  ⚠ Echtes Relais, echtes Sprachmodell und Tablet nicht gemessen.

## 🧾 Eine Seite, die sich nicht zeichnen lässt (1.2.24, 2026-12-28)

Fund der unabhängigen Prüfung von 1.2.23: Scheiterte eine Seite einmal (bei knappem Speicher liefert die Leinwand manchmal nichts), blieb sie weiß, auch nach Wegrollen und Zurück.
- **Bis zu `BLATT_VERSUCHE` 3 Versuche**, der nächste erst, wenn die Seite wieder ins Bild kommt (`blattDarf`, `BLATT.kaputt`). Zoom, Drehen und Öffnen fangen von vorn an.
- Ab dem ersten Fehlschlag steht ein kurzer Hinweis auf der Seite (`.blatt-hinweis`, vier Sprachen); steht sie da, ist er weg. Er liegt unter den Feldern (vor `.lage`). Gibt die Leinwand stillschweigend ein leeres Bild, merkt das niemand.
- **Gröber und wieder feiner** (`BLATT.stufe`, je Stufe 0,8): gröber, sobald das Sichtbare nicht passt; feiner erst, wenn auch die nächste Seite davor oder dahinter noch hineinpasst.
  Sonst zeichnete jedes Hin und Her an der Grenze zweier Stufen neu. Neue Breite, Zoom und Öffnen beginnen wieder bei der feinsten Stufe.
- **Nicht gebaut:** lange schmale Seiten (Kassenbon 1:7) sind bei großem Zoom weiter unscharf. Ein Blatt ist eine Leinwand, und eine so lange scharf zu halten sprengt den Speicher; das ginge nur in Kacheln.
- Version **1.2.24**, Cache **v141**, `app.js?v=102`, `style.css?v=54`, `sprache-texte.js?v=72` (1 neuer Satz je EN/RU/AR). Probe `tests/blaetter.mjs` (53 grün, Teil E) · Gegenprobe `node tests/gegenprobe_blaetter.mjs` (31 Fälle).

## 🧾 Gezeichnete Seiten werden wieder freigegeben (1.2.23, 2026-12-28)

Befund (WPP-B6, Klaus' Tab S6 mit DeX am großen Monitor): Jedes einmal gezeichnete Blatt blieb liegen; 20 Seiten durchgeblättert hielten 206 bis 884 MB, Zoomen und Drehen wurden träge.
- **Blatt = Leinwand einer Seite.** `blaetterOrdnen` hält nur die sichtbaren Seiten und je `BLATT_RAND` 2 davor und dahinter, zusammen höchstens `WFP.blattSpeicher` (96 MB, gewählt; eine Hülle kann es setzen). Die `.seite` mit Feldern, Fundstellen und Schichten
  einer Hülle bleibt immer stehen, in gleicher Größe: nichts springt, Eingabe und Auswahl bleiben.
- **Freigegeben** bleibt eine Vorschau von 140 Punkten Breite, gestreckt (40 Seiten weit, dahinter nichts). Das neue Blatt entsteht verborgen daneben (`canvas.blatt-neu`) und löst sie fertig ab: kein weißes Aufblitzen, auch nicht beim Zoomen und Drehen.
- **Eins nach dem anderen**, das nächste am Bild zuerst; der Rand wartet 150 ms Ruhe ab. Überholtes (andere Größe, weitergerollt) wird abgebrochen. Bei hohem Zoom wird das Blatt gröber, damit alle sichtbaren Seiten in die Grenze passen (`blattMass`, gerechnet mit
  der Höhe des Bildschirms: Die Tastatur löst nichts aus). Die Lesestelle bleibt beim Zoomen und Drehen (`leseStelle`).
- ⚠ **Nie den Inhalt einer Seite von ihrer Leinwand lesen**, außer sie ist gerade sichtbar: Sie kann leer oder die Vorschau sein. Ausgabe, Erkennung, Vorschaubild und Suche gehen über `S.pdf` oder die Bytes. ⚠ Gezeichnet wird immer auf eine Leinwand in `#seiten`:
  Daran erkennt „Markieren“ der Pro-Hülle das Seitenblatt. ⚠ `#seiten` wird bei Zoom und neuer Breite weiter geleert und neu gefüllt (die Hülle hängt daran); die Zeilen von `zoom()` und `resize` sind unverändert (deren Probe pinnt sie).
- Gemessen im Behälter (20 Seiten; höchstens während des Blätterns): 1280×800 Dichte 2: 366 → 94 MB · 2000×1125 Dichte 1,5: 206 → 64 MB · dasselbe mit Zoom 1,95: 884 → 92 MB. Sechsfach gebremst steht die Seite nach dem Zoomen nach 0,83 · 0,45 · 1,27 s
  fertig da (vorher 0,99 · 1,14 · 1,90 s).
- ⚠ **Ein Zeichenlauf je geöffnetem PDF** (`BLATT.lauf = { pdf }`); beim Schließen und beim Wechsel gilt der alte nicht mehr. Von der CI gefunden: Schloss man innerhalb von 150 ms nach dem Rollen,
  löschte das den Wecker, auf den der Lauf wartete. Er endete nie, und danach blieben alle Seiten weiß. Nie auf etwas warten, das beim Schließen wegfällt.
- **Was zu sehen ist, bleibt nie weiß:** Reicht der Speicher nicht (hohe und flache Seiten gemischt), werden die Blätter in festen Stufen gröber; nur der Rand entfällt.
- Wer die Seiten bei gleichem Maß neu bauen lässt, bekommt sie neu gezeichnet (`veraltet`): Die Hülle braucht das, wenn sie Markierungen ausblendet (Fund von WPP-B6).
- **Mit behoben, Datenverlust in einer Ablage ohne `aendern`** (der Tresor der Pro-App kennt es laut WPP-B6 inzwischen): Lief das Speichern des Editors noch, konnte eine Änderung aus dem Hintergrund (`dbAendern`) den Stand davor lesen und danach zurückschreiben. ⚠ **Ganze Datensätze über
  vorhandene schreibt App-Code mit `WFP.dbSchreiben(DB, 'docs', d)`**, nicht mit `DB.put`: Das steht in derselben Reihe. Gefunden von `tests/datensatz-hintergrund.mjs` in der CI; dort jetzt mit erzwungener Reihenfolge.
- **Modul 03 fragt auch für andere nichts ungefragt an** (`modellSchuetzen`, direkt nach `modulLaden`): das Mycel-Fenster („Antwort holen“) und das Siegel rufen Modul 03
  selbst auf. Wer `nurVomGeraet` nicht ausdrücklich angibt, bekommt „nur vom Gerät“, ab dem ersten Aufruf; beim Öffnen lädt dafür nichts. Läuft gerade ein Download mit
  Zustimmung, warten sie. ⚠ Wer herunterladen will, geht über `modellInit(true)`. Ein ausdrückliches `init({ nurVomGeraet: false })` aus einer Hülle gilt als deren eigene Zustimmung.
- **Modul 04** byte-gleich aus Sage main `f3947f04` (sha256 `8238b702…`): Aus einem Eintrag mit Ziffern (Anschrift) in der Namensliste werden Name, Straße und Ort einzeln verdeckt,
  auch mit „/“ oder Klammern getrennt; Zahlen unter 6 Ziffern und Wörter wie „IBAN“ bleiben stehen.
  Der KI-Richter bleibt hier gesperrt. ⚠ `SAGE_KI_MASKE_AUS` nie setzen: Es schickt Frage und Treffer im Klartext an den KI-Anbieter und ist nur für Apps ohne persönliche Inhalte.
- Version **1.2.23**, Cache **v140**, `app.js?v=101`, `style.css?v=53`, `db.js?v=12`, `sbkim-init.js?v=6`, `04_match.js?v=3`. Probe `tests/blaetter.mjs` (in `npm test`, 47 grün; `NUR_TEIL=ABCDE`) · Gegenprobe `node tests/gegenprobe_blaetter.mjs` (23 Fälle). ⚠ Am Tablet und am großen Monitor nicht gemessen; große
  Scans auch nicht.

## 🔒 Netz: Inhalte nur im eigenen Netz (1.2.22, 2026-12-28)

⚠ **Regel für alle Apps: Sage `docs/BAUREGEL_NETZ_UND_INHALTE.md`** (main `4d506bfe`): Öffentlich steht nur die Beschreibung der App. Persönliche Inhalte, auch **Dateinamen**, und Vektoren daraus gehen nie ins öffentliche Netz.
- **⚠ Tafel-Evolution:** Bis 1.2.21 antwortete die App bei eingeschaltetem „Im Netz antworten“ öffentlich mit dem Dateinamen. Jetzt antwortet sie nur, wenn Modul 23 `network === 'eigen'` meldet; ein offener Raum (`raum`) zählt nicht.
- **Geprüft wird** in `assets/netz.js` beim Einschalten, nach dem Laden des Modells vor dem Anmelden, bei jeder Frage (`darfAntworten`, Filter, `korpus`) und direkt vor dem Senden. Wechselt das Netz oder beendet das Mycel-Fenster das
  Antworten, steht auch hier „aus“ (`nachsehen`). Gemerktes „an“ schaltet sich beim Öffnen nur im eigenen Netz wieder ein; öffentlich wird dafür nicht verbunden.
- **Modul 05 und 23** byte-gleich aus Sage main `7f84ad64` (sha256 `865cfd97…`, `abf84060…`). Modul 23 beantwortet eine Frage nur in dem Netz, in dem sie ankam, geprüft vor dem Verpacken und direkt vor dem Senden. Modul 05 schweigt ohne Erlaubnis. ⚠ **Es bekommt mit Absicht keine**, auch im eigenen Netz nicht: Es verschickt Antworten unverschlüsselt und mit öffentlicher Marke (gemessen, Probe C).
- ⚠ **Den Bestand nie mit `setLocalCorpus` oder `prepareCorpus` anmelden.** Er läge sonst allgemein in Modul 04, und jedes Modul fände ihn. Er geht nur je Frage über `options.corpus` mit (`antwortFilter`). Selbst mit Erlaubnis fände Modul 05 nichts (Probe C).
- ⚠ **`SBKIM_SIEGEL_WIZ` nie `sampleContent` geben** (`siegel-inhalt.js`): Modul 16b rechnete den öffentlichen Vektor sonst aus Inhalten.
- **Schneller öffnen:** Die Karten suchten ihr Dokument je Karte in der ganzen Liste (`bildbeschreibung.js`, `stapel.js`), und sortiert wurde mit `localeCompare` je Paar. ⚠ Wer beim Kartenzeichnen etwas nachschlägt, geht die Liste einmal durch. 2800 Dokumente im
  Behälter rund 1,07 s → 0,72 s (drei Läufe je Stand). Anlass: `tests/suche-frist.mjs` M war auf dem GitHub-Rechner rot (1158 und 1198 ms, Grenze 1 s); die Grenze ist unverändert.
- **Eine eigene Frage im öffentlichen Mycel ist für alle lesbar.** Das steht in `impressum.html` 4f und unter dem Fragefeld (`frageHinweisEinhaengen` in `sbkim-init.js`, vier Sprachen; Modul 23 unverändert).
- Texte in den Einstellungen (vier Sprachen) und `impressum.html` 4f sagen genau das. Version **1.2.22**, Cache **v139**, `app.js?v=100`, `netz.js?v=4`, `sprache-texte.js?v=71`, `stapel.js?v=6`, `bildbeschreibung.js?v=6`, `03_embedding.js?v=5`, `sbkim-init.js?v=5`. Probe `tests/netz.mjs` (57 grün; Teil C mit den echten Modulen und einem
  Relais im Speicher) · Gegenprobe `node tests/gegenprobe_netz.mjs` (24 Fälle). ⚠ Echtes Relais und Tablet nicht gemessen.

## ⏱ Suche nach Bedeutung nach der gemeinsamen Bauregel (1.2.21, 2026-12-28)

⚠ **Regel für alle Apps: Sage `docs/BAUREGEL_BEDEUTUNGSSUCHE.md`** (main `35486fbb`, Prüfablauf (a)–(f) in § 7; dieselbe in Mein-Rezeptbuch `docs/BAUREGEL_VEKTOREN_NACHLESEN.md`). Anlass: Verstummte der Rechenteil des Sprachmodells (Worker), warteten Einordnen und Suche für immer, und
die App zeigte weiter „bereit“.
- **Modul 03** byte-gleich aus Sage (seit 1.2.22 main `a38e3f20`, sha256 `f5d632a5…`), mit eigenen Fristen in Wachzeit, `reload()`, `getModelInfo()` und Fehler-Codes. ⚠ **Die App startet nie selbst einen Rechenteil**: sie stellt die Fristen ein (`fristen`, `BD.FRIST`: 20 s je Abschnitt; ist das Gerät
  gemessen, das Zehnfache davon; mindestens 20 s je Aufruf, dann 5 s Nachfrage). Das Modul beendet den stummen und lädt beim nächsten Aufruf frisch, nur vom Gerät.
- **`rechnen`** wiederholt dieselbe Arbeit EINMAL (eine abgebrochene Suche wiederholt das Modul nicht), dazu ein Rückhalt der App für Module ohne eigene Fristen. Danach `modellTot`: Zustand `fehler`, Meldung mit „↻ Erneut versuchen“ in der
  Leiste und unter den Worttreffern, nie „bereit“. Beim Einordnen mit Zahl („n von m Dokumenten konnten nicht eingeordnet werden“).
- **Suche: 30 s Wachzeit**, dann steht eine Meldung da (`[data-bed-dauert]`); kommt das Ergebnis doch noch, ersetzt es sie. Das Einordnen insgesamt, das Lesen und der Download haben keine Grenze, nur ein Stillstand.
- **Quelle des Modells** (`modellQuelle`, `quelleSetzen`): Es gibt zwei Kopien, vom eigenen Server und von Hugging Face. Modul 03 fragt immer zuerst die Wurzel in `SBKIM_MODEL_ROOT`. ⚠ **Vor jedem Laden wird sie auf die Quelle gesetzt, deren vier
  Dateien vollständig auf dem Gerät liegen** (`''` = Hugging Face); sonst lüde es rund 135 MB neu, obwohl die andere Kopie da ist. Ohne Zustimmung geht es nur über `init`; `reload()` darf herunterladen und läuft nur mit Zustimmung oder wenn der alte Rechenteil
  noch hängt. „Im Netz antworten“ geht über `WFP.modellBereit`.
  **Seit 1.2.22** lädt die App ohne Zustimmung nur mit `init({ nurVomGeraet: true })` (`modellInit`): Modul 03 fragt dann keinen Server, probiert jede vollständige Kopie der Reihe nach und lädt auch über `reload()` nichts herunter. Nach dem Laden mit Zustimmung gilt
  das sofort wieder. Lässt sich eine Kopie nicht starten (kaputt, im Ordner der Hülle nur `config.json`), gilt sie als fehlend: erst die Frage, dann der Download. Der eigene Schutz bleibt für Hüllen mit einem älteren Modul 03. ⚠ Eine Hülle, die nicht unter
  `localhost` läuft und das Modell selbst mitliefert (Windows: `tauri.localhost`), erkennt Modul 03 nicht als mitgeliefert.
- **Gesperrte Ablage ist kein Fehler** (`ablage`, `ablageGesperrt`): Der Tresor der Pro-App lässt Aufrufe während der Sperre offen oder wirft `VAULT_RECOVERY_REQUIRED`. Dann steht ein ruhiger Hinweis da, nach dem Entsperren geht es von selbst weiter, nichts wird neu gerechnet,
  „Abbrechen“ wirkt. Eine Hülle kann es mit `WFP.speicherGesperrt()` (`true` = gesperrt) selbst sagen. Hängt eine fremde Ablage ohne diese Angabe wirklich, steht derselbe Hinweis da.
  Seit 1.2.22: Auch wenn das Lesen der PDF oder des Seitentexts hängt, steht er nach rund 30 s da; beim Öffnen trägt er „Abbrechen“ (`BED.ladeHalt`, danach „Angehalten: …“ mit „Erneut versuchen“, kein Fehler).
- **Nie ungefragt aus dem Netz:** fehlt das Modell auf dem Gerät oder antwortet das aus dem Ordner (`getModelSource() === 'local'`) auch frisch geladen nicht, fragt „Erneut versuchen“ vor dem Download. Beim Öffnen kommt nie eine Frage.
- **Öffnen lädt kein Modell**, wenn alles gespeichert ist: `modellBereit` lädt es beim ersten Rechnen. Ausnahme: „Im Netz antworten“ ist an (`netzAn`). ⚠ Bis dahin melden die Mycel-Fenster „Sprachmodell nicht geladen“.
- **Kennung des Modells** hinten im Fingerabdruck, Aufbau wie im Küchen-Kern (`BD.kennung`). ⚠ Das heutige Modell (`MODELL_ALT`) trägt **keine**: der Bestand gilt weiter. Anderes Modell → alles einmal neu, mit Meldung. `netz.js` nimmt nur Vektoren des
  geladenen Modells. ⚠ Modul 03 nennt heute weder Revision noch Prüfsumme; eine ausgetauschte Datei unter demselben Namen fällt erst auf, wenn es das tut.
- **Nur Heiles zählt** (`BD.vektorGut`: Länge, NaN, Typ); Vektoren ohne Dokument werden beim Öffnen geräumt. Gelesen wird in Stücken (`DB.teile`, neu in db.js); eine Ablage ohne das (Tresor der Pro-App) liest über `all`.
- **Scheitert nur ein Dokument**, wird es ausgelassen und gezählt (`BED.gescheitert`), mit „Erneut versuchen“. **Speicher voll oder hängt** (`vekSichern`): Hinweis, weiter im Arbeitsspeicher. Auch Seitentext, der sich nicht speichern lässt, zählt.
- **Abweichung von der Regel, benannt:** Der Fingerabdruck bleibt der bisherige (FNV-1a je Dokument, nicht SHA-256 je Eintrag), sonst würde der ganze Bestand neu gerechnet. Kein Riegel für eine fremd angelegte Datenbank ohne Tabelle: unsere
  Vektoren liegen in der Datenbank der App selbst.
- Version **1.2.21**, Cache **v138**, `app.js?v=99`, `bedeutung.js?v=3`, `netz.js?v=3`, `db.js?v=11`, `03_embedding.js?v=4`, `sprache-texte.js?v=70`, `stapel.js?v=5`. Probe `tests/suche-frist.mjs` (in `npm test`, 133 grün; echtes Modul 03, gestellt ist die Bibliothek
  dahinter; `NUR_TEIL=BF`) · Gegenprobe `node tests/gegenprobe_suche-frist.mjs` (68 Fälle). Gemessen im Behälter: 2800 Dokumente öffnen in rund 0,85 s. ⚠ Echtes Sprachmodell, Standby und voller Speicher am Tablet nicht gemessen.

## 🧷 Lücken im Datensatz, Haftungshinweis (1.2.20, 2026-12-26)

- **stand.js:** Fehlende `fields`/`pages` sind kein Schaden (`ohneLuecken` in app.js: keine Felder, die Seiten nimmt das Öffnen aus der PDF). `briefkopf`, `termine`, `uebersetzung` in unbekannter Form fallen nicht mehr still weg: sie liegen
  unter `d.beiseite`, werden beim Einlesen genannt und von der Prüfung mitgelesen. Der Briefkopf wird aus dem Seitentext neu gelesen. Kommt dieselbe Angabe noch einmal unpassend, bleiben beide (`briefkopf (2)` …, höchstens fünf; ab der
  sechsten ersetzt die neueste die fünfte).
- **`ganzesDok(d, bytes)`:** ⚠ **Wer Seiten oder Felder eines Dokuments braucht, das nicht offen ist, ruft das zuerst.** Es holt fehlende Seitenangaben aus der PDF und merkt sie; ist sie nicht lesbar, wirft es. Ohne das überspringt
  `exportieren` jeden Eintrag still (Befund der Prüfung: Ordner „Zu einem PDF“ ohne die Einträge). Benutzt von `ausgabeBytes` (Ausgabe, Teilen, Ordner, Drucken, Als Bilder, Hülle über `WFP.ausgabe…`), „Felder erkennen“, Übersetzen, Rückweg,
  Prüfung, Öffnen; `seitenNachtragen` erledigt es nach dem Start im Hintergrund, nur für Dokumente mit dieser Lücke.
- **`export.js`** zählt Einträge, deren Seite es nicht gibt, als Hinweis („n Einträge fehlen in der Ausgabe“), auch in der HTML-Ausgabe. Nie still.
- **Haftung:** `impressum.html` `#haftung` beginnt mit einem Absatz zur privaten und geschäftlichen Nutzung (`#haftung-nutzung`, dazu EN/RU/AR, nicht von Muttersprachlern geprüft).
- Version **1.2.20**, Cache **v137**, `app.js?v=98`, `stand.js?v=2`, `export.js?v=10`, `sprache-texte.js?v=69` (2 neue Sätze je EN/RU/AR). Probe `tests/arbeitsstand-pruefung.mjs` Teile J und K (jetzt 76 grün, Gegenprobe 45 Fälle) und `tests/schieber.mjs`, je mit Gegenprobe.
  ⚠ Am Tablet nicht gemessen.

## 🛡 Arbeitsstände von außen werden ganz geprüft (1.2.19, 2026-12-26)

Lücken aus 1.2.17: Eine fremde `.workfloh.json` konnte sich als Übersetzung oder Teil ausgeben und blieb ohne Prüfung, und geprüft wurde nur die PDF, nicht was in den Feldern stand. Eine unabhängige Prüfung fand
danach weitere: Steuerzeichen, ein Anfang wie ein Bild oder Text in falscher Form versteckten die Einträge, und ein einziges beschädigtes Dokument ließ die Bibliothek leer.
- **`kamVonAussen(d)`** = `d.vonAussen` (setzt `staendeEinlesen` bei jedem Arbeitsstand; was die Datei selbst dazu sagt, zählt nicht) oder `d.proEingang` (Eingang einer Pro-App). ⚠ Nur **hier entstandene**
  Übersetzungen und Teile sind von der Prüfung ausgenommen (`eigeneAusgabe`), nie allein wegen `d.quelle`. Teil und Zuschnitt eines fremden Dokuments tragen `vonAussen` weiter.
- **`assets/stand.js`** (`WFP.Stand`, reine Rechnung): ⚠ **Aus einer fremden JSON-Datei kann jede Angabe jede Form haben.** `ordnen` bringt sie vor dem Speichern in Form, ohne Text zu verlieren (Listen und Objekte werden Text,
  leere Einträge fallen weg, unbekannte Feldart → Text, unbrauchbare Kennung → neue, falsche Seitenangaben kommen aus der PDF, `standOrdnen` in app.js). `texte` sammelt alles Lesbare neben der PDF, auch Briefkopf und Angaben,
  die die App nicht kennt; nur der Befund selbst und echte Bilder (`istBild`: lückenlos base64 und an den Bytes erkannt, nicht am `data:`) bleiben draußen.
- **`felderPruefen`** gibt das an den Prüfkern (`WFP.Eingang.feldFunde`). ⚠ Der entscheidet am Anfang und an Steuerzeichen, ob er etwas als Text liest: deshalb fester Anfang, Leerzeichen statt Steuerzeichen, und der Text noch
  einmal ohne sie, wenn sie mitten im Wort stehen. `art !== 'text'` ist ein Fehler. Misslingt das Lesen, ist nichts „sauber“, auch ein alter Befund ohne gelesene Einträge nicht. Eigene Einträge in einem normal eingelesenen PDF
  werden nicht gemeldet.
- **`pruefung.felder`** = die Einträge sind mitgelesen. Ein älterer Befund ohne das wird bei Dokumenten von außen beim Öffnen **einmal** erneuert (`pruefungAlt`).
- **Andere PDF unter derselben Kennung** (`PRUEF.ersetzt`, `ersetztZaehlen`): ein laufender Befund wird verworfen, nicht eingetragen; ist das neue Dokument offen, wird es gleich geprüft. ⚠ Wer die Datei eines vorhandenen
  Dokuments ersetzt, zählt vor und nach dem Schreiben.
- **Beschädigte Dokumente** (`WFP.Stand.schaden`, `S.kaputt`): stehen nicht in `S.docs`, sondern mit Namen über den Karten (`#dokKaputt`: Reparieren, PDF sichern, Löschen). Repariertes gilt als von außen und ungeprüft. Eine Karte, die
  aus anderem Grund wirft, fehlt allein (`karteSicher`). Eine Sicherung nimmt beschädigte Dokumente unverändert mit.
- **Ausgabe:** Vorschaubild und Unterschrift nur als echtes Bild, nie als Adresse aus der Datei; HTML-Ausgabe: Lage nur als Zahl.
- **Übersetzung von außen:** Unter jeder Übersetzung liegt der Originaltext unsichtbar. Der Fund „unsichtbarer Text“ bleibt deshalb stehen, der Bericht erklärt ihn (`[data-pruef-uebersetzung]`). Das trifft auch eine eigene
  Übersetzung, die als Arbeitsstand gespeichert und wieder eingelesen wurde.
- ⚠ **Grenzen:** Bilder in Feldern werden nicht geprüft, der Bericht nennt ihre Zahl. Was in der Web-Version vor 1.2.19 aus einem Arbeitsstand kam, trägt kein `vonAussen`. Eine hier entstandene Übersetzung eines
  fremden Dokuments wird nicht noch einmal geprüft (jede trüge sonst eine Warnung), geprüft wird ihr Original. Aus einer Sicherung Zurückgeholtes behält sein Kennzeichen, bekommt aber keins dazu.
- **Cursor nach dem Setzen eines Felds:** 30 ms danach sprang er in „Bezeichnung“, auch wenn schon jemand unter „Inhalt“ tippte; der Text landete im falschen Feld. Gefunden an einem roten e2e-Lauf (QR-Code fehlte im PDF).
  Jetzt nur noch, wenn im Fuß niemand tippt. Probe `tests/weitertippen.mjs` Teil M, zwei Fälle in deren Gegenprobe.
- Version **1.2.19**, Cache **v136**, `app.js?v=97`, `eingang.js?v=11`, `sprache-texte.js?v=68` (9 neue Sätze je EN/RU/AR). Neu `stand.js?v=1`, `html-export.js?v=5`. Probe `tests/arbeitsstand-pruefung.mjs` (in `npm test`, 60 grün) · Gegenprobe
  `node tests/gegenprobe_arbeitsstand-pruefung.mjs` (34 Fälle). ⚠ Am Tablet, mit echten Arbeitsständen und in der Pro-App nicht gemessen.

## 🔎 Suche versteht Alltagswörter, Bedeutungssuche läuft mit (1.2.18, 2026-12-25)

Klaus am Gerät: „ich suche meine Krankschreibungen“ fand keine Arbeitsunfähigkeitsbescheinigung, dafür eine Gehaltsabrechnung.
- **Alltagswörter:** `assets/alltagswoerter.js` (`WFP.Alltag`) kommt per Werkzeug aus der Familienakte (`lib/alltagswoerter.ts`, dazu Füllwörter und Angleichung aus `lib/family-search.ts`; Quelle byte-gleich in
  `tools/alltag-quelle/`, Pins `alltagswoerter-herkunft.json`, `tests/herkunft.mjs`; Stand FA 2.28.144, `f899907`). ⚠ **Keine eigene Liste führen, dort ergänzen und mit `node tools/alltagswoerter-uebernehmen.mjs` nachziehen.** Lädt vor `suche.js`; fehlt
  sie (andere Apps kopieren `suche.js` einzeln), sucht `suche.js` wie vorher.
- **`anfrage`** liefert jetzt auch `{ alltag: id }` (eine Sache, egal wie sie heißt) und `wahl: true` („Unterlagen“, muss nicht dastehen). Füllwörter fallen weg, solange etwas übrig bleibt.
- **Rangfolge:** `sucheDok` gibt `stufe` zurück (3 Name · 2 Feld oder Anfang der ersten Seite · 1 irgendwo · 0 nur beiläufig), die Bibliothek ordnet erst danach, dann nach `punkte`. Gilt für jede Suche.
- **Still nachordnen** (`nachordnen`): ⚠ **ersetzt „Nichts startet von selbst“ vom 2026-10-28 für diesen Fall.** Ist die Bedeutungssuche einmal eingeschaltet, werden neue und geänderte Dokumente dauerhaft eingeordnet, auch nach
  dem Neuladen: ohne Frage, ohne Mitteilung, eine Zeile unter der Suche, „Prüfen“ bleibt bedienbar. „Abbrechen“ wird gemerkt (`EINST.bedAngehalten`) und gilt, bis jemand „Einordnen“ für alle oder „Modell laden“ tippt; „Einordnen“
  für eine Auswahl hebt es nicht auf. Ist die Suche aus, startet nichts.
- **Pause** (`einordnenPause`), solange Einlesen, Sicherung, Stapel, Prüfen oder Texterkennung läuft. ⚠ Eine Hülle
  meldet Eigenes über `WFP.mitRuhe(fn)` oder `window.WFPEinordnenPause = () => true`. Still läuft: `BED.still`, `#bedeutungLeiste[data-bed-still]`.
- **Nie ungefragt laden** (`bedeutungBeimStart`): Beim Öffnen startet die Suche nur, wenn das Modell noch in `transformers-cache` liegt (oder bei der App selbst, `SBKIM_MODEL_ROOT` am eigenen Ursprung). Sonst
  steht das Angebot da. ⚠ Proben mit gestelltem Modul 03 legen beim `init` einen Eintrag in den Vorrat, wie das echte.
- **Die Trefferliste springt nicht** (`bedeutungAuffrischen`): neu gezeichnet wird beim Nachordnen nur, wenn sich die Reihenfolge ändert und kein Finger und keine Maustaste unten ist.
- **Geändert** erkennt `stand` (Änderungszeit des Dokuments) am Kopf im Fach `vektoren`; Köpfe von früher bekommen den heutigen Stand.
- **Ehrlich:** „n von m Dokumenten noch nicht einbezogen“ steht bei jedem Ergebnis, solange etwas fehlt. Ist die Bedeutungssuche aus, bietet jede Suche sie in einer Zeile an (`[data-bed-angebot]`).
- **Große Bibliothek** (gemessen im Behälter, 508 Dokumente, längster Block vorher → jetzt, in Klammern auf ein Viertel gedrosselt): Start 195 → unter 50 ms (623 → 158) · erste Suche 293 → unter 50 (1069 → 163) ·
  Suche mit 500 Treffern 239 → 53 (1328 → 219) · Einordnen 174 → unter 50 (1417 → 161). ⚠ Hängt am Rechner: am Abend, langsamere Maschine, waren es bei
  demselben Stand ungedrosselt bis 86 ms, gedrosselt bis 570 ms. Erst 40 Karten (mindestens bis unter die Stelle, an der man steht), der Rest in Stücken (`kartenNachlegen`). ⚠ **Solange
  Karten fehlen, trägt `#dokGitter` `data-karten-offen`;** wer alle Karten braucht, wartet darauf. Eine Hülle dreht die Sortierung mit
  `window.WFPListeUmgedreht = () => true` um, nicht im DOM. Dazu: Schleifen geben alle 10 ms ab (`luft`), Strichsymbole werden geklont, `suche.js` siebt vor der genauen
  Prüfung (`kannSein`), nachgeordnet wird in Stücken zu 25 Dokumenten.
- **Modul 03** byte-gleich aus Sage `a759d24` (#1220): löscht beim Reparieren keine Modell-Kopie mehr, die auch andere Apps nutzen.
- ✅ Die offenen Punkte aus 1.2.17 (fremde Übersetzungen und Teile, Feldinhalte aus Arbeitsständen) sind seit 1.2.19 erledigt, siehe oben.
- Version **1.2.18**, Cache **v135**, `app.js?v=96`, `suche.js?v=4`, `alltagswoerter.js?v=1`, `sprache-texte.js?v=67`, `style.css?v=52`, `03_embedding.js?v=3`. Probe `tests/alltagssuche.mjs` (in `npm test`, 42 grün) · Gegenprobe
  `node tests/gegenprobe_alltagssuche.mjs` (29 von 29). `strich.js?v=2`. ⚠ Modell gestellt, am Tablet nicht gemessen.

## 🛡 Geprüft wird die PDF des Dokuments, nicht die Datei daneben (1.2.17, 2026-12-23)

Sicherheitsfund aus den Pro-Apps, mit erfundenen Daten nachgestellt: Ihr Eingang legt jede Datei als `<id>~original` neben das Dokument, auch einen Arbeitsstand (JSON). Die Prüfung nahm
immer das Original: Geprüft wurde die JSON-Datei, die PDF darin nie, das Dokument trug „✓ Geprüft“, und die JSON-Datei, die einzige Urfassung, war danach gelöscht.
- **Statt der PDF zählt nur ein Foto,** an den Bytes erkannt (`WFP.Eingang.fotoArt`: JPEG, PNG, WebP, GIF, wie `artVon` im Prüfkern), und nur, solange das Dokument eine Seite hat: angehängte Seiten
  stehen nicht auf dem Foto. ⚠ **Nie nach `quelle`, Name oder Typ entscheiden, die stehen in der fremden Datei.**
- **Aufräumen** (`originalAufraeumen`): Das geprüfte Foto geht, aber nur, wenn die Prüfung wirklich lief. Jede andere Urfassung geht nur, wenn sie Byte für Byte die Datei des Dokuments ist. Ein
  Arbeitsstand bleibt, bis das Dokument gelöscht wird, und reist in der Sicherung mit.
- **Zweiter Weg, auch in der PWA:** Ein Arbeitsstand mit der Kennung eines Dokuments, dessen Foto noch auf die Prüfung wartet, ersetzte die PDF, geprüft wurde das alte Foto. `staendeEinlesen` nimmt
  das alte Foto jetzt weg. Auch „schon gefragt“ (`pruefGefragt`) aus der fremden Datei gilt nicht mehr.
- **Alte Befunde der Art `text`** (`pruefungUeberholt`) galten nie der PDF: Die Karte zeigt „noch nicht geprüft“, „▶ Prüfen“ zählt sie mit, beim Öffnen wird geprüft (ab 61 Seiten mit einer neuen Frage).
  Eine alte Warnung bleibt bis dahin stehen, ihr Bericht nennt sich veraltet und bietet „↻ Neu prüfen“.
- Beginnt die Datei eines Dokuments nicht wie eine PDF, ist sie nie „sauber“; der Bericht sagt, dass ihre Seiten nicht geprüft wurden.
- **Seiten angehängt:** Der alte Befund gilt nicht mehr (`pruefung.ueberholt`), auch nicht der einer Prüfung, die gerade läuft (`PRUEF.angehaengt`). Die Karte zeigt „noch nicht geprüft“, beim nächsten
  Öffnen wird alles geprüft; eine Warnung bleibt bis dahin stehen. ⚠ Wer sonst Seiten in ein Dokument bringt (Hülle!), setzt `ueberholt` selbst.
- **Offen, für später notiert** (Hauptsitzung 2026-12-23): `quelle: 'uebersetzung'` oder `'teil'` in einer fremden Datei: Das Dokument trägt gar keine Prüfmarke · Feldinhalte aus einem Arbeitsstand
  prüft niemand.
- **Haftungsausschluss** (Klaus 2026-12-23, über die Hauptsitzung): eigener Abschnitt `#haftung` in `impressum.html` nach dem Datenschutz, Vorbild Familienakte. Der Link heißt „Impressum, Datenschutz &
  Haftung“ und steht nur noch in den Einstellungen (Klaus' Entscheidung vom selben Tag für alle Apps; ⚠ Tafel-Evolution: seit 2026-09-27 stand er auch unter der Bibliothek, `#rechtFuss`). Wer eine Funktion baut, deren Ergebnis falsch sein kann, sieht nach, ob sie dort genannt ist.
- **Riegel am Netz:** `sbkim/23_rendezvous.js` byte-gleich aus Sage main `a759d24` (#1219, #1221; Pin in `tests/knoten.mjs`; von unserer Kette ist nur 23 neu). Modul 23 fragt `canAnswer` vor dem Suchen
  und noch einmal kurz vor dem Absenden. `WFPNetz.riegeln()` setzt es gleich nach dem Start: Ohne „Im Netz antworten“ geht nichts hinaus, auch nicht über den Knopf im Mycel-Fenster. ⚠ Modul 23 merkt sich
  nur eine Angabe. `riegeln` umhüllt deshalb `configure` und fragt eine fremde Angabe (Hülle) mit: Sagt einer Nein, bleibt es Nein. Die PWA selbst hat keine App-Sperre, die meldet die Hülle.
  Modul 23 löscht beim Reparieren nur noch Eigenes; ohne `SBKIM_VORRAT_PRAEFIX` keinen Vorrat (nicht gesetzt, mit Absicht).
- Version **1.2.17**, Cache **v134**, `app.js?v=95`, `eingang.js?v=10`, `sprache-texte.js?v=66`, `style.css?v=51`, `netz.js?v=2`, `sbkim-init.js?v=4`. Probe `tests/pruefung-original.mjs` (in `npm test`, 34 grün) · Gegenprobe
  `node tests/gegenprobe_pruefung-original.mjs` (24 von 24 gefangen).
  In der Pro-App geprüft mit deren Bündel (1.0.33) und diesem Kern: `test-eingang-urfassung.mjs` dort. ⚠ Am Tablet nicht gemessen.

## 🧾 Hilfe, Datenschutz-Datum, Bildmodell, Speicher (1.2.16, 2026-12-23)

- **Hilfe und Video-Fenster** sagen jetzt, wann wirklich geprüft wird: beim ersten Öffnen, ab 61 Seiten nach einer Rückfrage (vorher „schon beim Einlesen“, falsch seit 1.2.2).
  `tests/autopruefung.mjs` hält den Satz mit `AUTO_PRUEF_MAX` zusammen.
- **Datenschutz: Datum gehört zum Text.** Neben „Stand“ steht in `impressum.html` ein Kommentar mit Datum und Prüfsumme des Textes. ⚠ Wer den Text ändert, setzt „Stand“ auf heute und den
  Kommentar auf Datum und Summe, die `tests/schieber.mjs` in der roten Zeile nennt. Stand 23.12.2026.
- **„Modell entfernen“ (Bildbeschreibung) fragt:** `transformers-cache` gehört der ganzen Adresse, eine Nachbar-App kann dasselbe Modell nutzen. Abbrechen · Nur ausschalten · Löschen; gelöscht
  wird nur dieses Modell. ⚠ **In `transformers-cache` nie still löschen.** (Modul 03 aus Sage räumt dort beim Reparieren eines defekten Ladens seine eigenen Einträge weg; gepinnt, nicht angefasst.)
- **Speicher gemessen** (Chromium im Behälter, ganzer Browser, nach dem Aufräumen; je 12 Durchgänge): Übersetzen 20 Seiten 873 → 964 MB (nach dem 1. Mal 922, danach 979 · 981 · 979) ·
  Prüfen eines Scans mit 3 Seiten 877 → 1018 MB (989, danach 1006 · 1014 · 1009) · Leseansicht im Stapel 30 Seiten 886 → 941 MB (937, danach 935 · 942 · 938). Keine Leinwand bleibt übrig:
  kein Loch, nichts zu ändern. `tests/speicher.mjs` zählt es ab jetzt mit.
- **CI misst das Erklärvideo** (`ffmpeg` dazu, vorher „nicht lauffähig“).
- Version **1.2.16**, Cache **v133**, `app.js?v=94`, `bildbeschreibung.js?v=5`, `sprache-texte.js?v=65`. Gegenproben: `gegenprobe_schieber.mjs` `NUR_FALL="DATUM"`, `gegenprobe_bildbeschreibung.mjs`
  `NUR_FALL="LÖSCHEN"`, `gegenprobe_speicher.mjs`. ⚠ Am Tablet nicht gemessen.

## 🧩 Der Kern in einer fremden Hülle: stiller Abbruch, neuere Fassung des Aufräumens (1.2.15, 2026-12-23)

Zwei Funde der Familienakte, die den Kern eingebettet benutzt:
- **Abgebrochenes Zeichnen ist kein Fehler:** bricht die Hülle beim Heranzoomen ein laufendes Zeichnen ab, schrieb `seiteRendern` „RenderingCancelledException“ als Fehler in die
  Konsole. Jetzt still, jeder andere Fehler wird weiter gemeldet.
- **Neuere Fassung von `pro-pdf-rein.js` nachgeladen:** `pdf-rein-anschluss.js` hielt das alte Objekt fest. Saubere Dateien galten dann als unsauber, und schlimmer: ein Grund, den die
  neuere meldete, kam nicht am Dokument an (keine Warnung vor dem Teilen). Jetzt fragt der Anschluss immer das aktuelle `window.WFPPdfRein` (`rein()`), danach die älteren für das, was
  sie selbst geschrieben haben. ⚠ **Im Anschluss nie `window.WFPPdfRein` in einer Konstante festhalten.**
- **Baustein Fassung 9** (vorher 7, byte-gleich aus Workflow-PDF-Pro, Commit in `pdf-rein-herkunft.json`): neu geschrieben wird nur noch mit Beleg, dass etwas Inhaltliches zurückblieb;
  lose Technik (unbenutzte Schrift, leeres Erscheinungsbild) zählt nicht, Originale bleiben Byte für Byte. Texte mit Umlauten im Namen werden richtig gelesen, Formulare mit
  gemeinsamem Verzeichnis und lose Zeichnungen erkannt. Die Option `unberuehrt` des Anschlusses wertet Fassung 9 nicht mehr aus, sie entscheidet selbst.
  Übernehmen: `node tools/pdf-rein-uebernehmen.mjs <Pro-Pfad> <Commit>` (Baustein, Pin und die Proben ohne Hülle: `tests/pdf-rein-faelle.mjs`, `tests/pdf-rein-laden.mjs`,
  `tests/gegenprobe_pdf-rein-faelle.mjs`, 61 Fälle; nie in den Kopien ändern). Der Läufer dafür ist `tests/hilfe/knapp-test.mjs`. Braucht `pdftotext` (in der CI `poppler-utils`).
- **Riegel für Hüllen mit Maske:** Setzt die Hülle `WFP.kiMaskePflicht = true` (genau `true`) und ist keine brauchbare `WFP.kiMaske.verdecken` da, geht kein Text an eine KI: Seiten,
  Gegenprobe, Felder, Rückweg der Einträge. Geprüft in `frage1` unmittelbar vor jedem Senden (auch bei jeder Wiederholung), also auch, wenn die Maske erst nach der Bestätigung fehlt.
  Am Knopf steht „· gesperrt“. Ohne den Schalter ändert sich nichts. ⚠ **Nicht erfasst**, weil dort Bilder oder Chrome im Spiel sind: „Mit KI erkennen“ (Seite als Bild), „Mit ChatGPT
  übersetzen“ im Scanner (Bild), „Mit Chrome übersetzen“ (Text geht an Google). Entscheidung der Hauptsitzung: Chrome wird nicht gesperrt, der Schalter fängt nur einen Ausfall der Maske ab. An beiden
  Stellen steht jetzt „unverdeckt“ (`scanner.js?v=15`, in den WorkFlohs neu kopieren). Der KI-Richter ist ohnehin aus (`richter-sperre.js`). Probe `tests/ki-maske.mjs` A und E.
- **Wege ausschalten:** `WFP.wegeAus = ['chrome', 'kiErkennen', 'chatgpt']`, von der Hülle **vor app.js** gesetzt (Familienakte, Private Akte). Ein genannter Weg steht nirgends mehr
  (Knopf, Hilfe, Einstellungen, Meldungen, Prüfbericht, Datenschutz) und ist über den Code gesperrt (`chromeUebersetzer`, `kiAnfrage`, `zuChatGPT`, alte `?ue=`-Adresse). Ohne den
  Schalter alles wie bisher. ⚠ **Wer irgendwo einen dieser Wege nennt oder empfiehlt, fragt `wegAus(w)`** und trägt die Stelle in `tests/wege-aus.mjs` (`WO`) ein; Sätze ohne den Weg
  sind eigene Einträge in EN/RU/AR. `impressum.html` ist eine eigene Seite: Absätze tragen `data-weg`, die Liste liegt in localStorage `wfpdf_wege_aus_v1`. Bleibt beim Übersetzen
  kein Weg (Browser kann es nicht, Chrome aus, Maske fehlt), steht ein Satz da (`keinWeg`). Handbuch-PDF und Erklärvideo zeigen alle Wege, die Hilfe sagt das dann.
  Probe `tests/wege-aus.mjs` · Gegenprobe `node tests/gegenprobe_wege-aus.mjs` (24 Fälle, 24 gefangen).
- **Werkzeugleisten loslassen:** `schieber.js` hielt jede ersetzte Leiste des Editors über seinen `resize`-Zuhörer fest (klein, ohne Bild). `beobachte` gibt sie jetzt frei. ⚠ Die Datei geht
  byte-1:1 in die WorkFlohs, dort neu kopieren. Gemessen in `tests/speicher.mjs`.
- Version **1.2.15**, Cache **v132**, `app.js?v=93`, `schieber.js?v=2`, `pdf-rein-anschluss.js?v=3`, `pro-pdf-rein.js?v=2`, `uebersetzung.js?v=16`, `erkennung.js?v=7`, `scanner.js?v=15`, `sprache-texte.js?v=64`. Probe `tests/fremde-huelle.mjs` (in `npm test`) · Gegenprobe `node tests/gegenprobe_fremde-huelle.mjs` (6 Fälle).

## 🎭 Maske vor der KI-Übersetzung, Frage bei jedem Auftrag (1.2.14, 2026-12-22)

Klaus erwartet bei der KI-Übersetzung „natürlich mit Maske“. Der Kern hat keine eigene Maske, er bietet der Hülle einen Anschluss:
- **`WFP.kiMaske = { verdecken: async (texte, info) → { texte, zurueck(antworten) → texte, sperre } }`** (Beschreibung bei `kiUebersetzer` in uebersetzung.js; die Hülle setzt
  es, bevor der Dialog aufgeht). `info` = `{ zweck: 'seite' | 'gegenprobe' | 'eintraege', dok: Kennung des ORIGINALS, von, nach, felder }`; `felder` nur bei `eintraege`,
  je Text `{ label, typ, teil: 'label' | 'wert' }`, am Rückweg mit der Beschriftung des Originals. Ein Name allein in einem Feld verrät sich sonst nicht.
- Ist sie da, geht **nur der verdeckte Text** hinaus (Seiten, Gegenprobe, Felder, Rückweg der Einträge). Sperrt sie, wirft sie oder passt ihre Antwort nicht: es geht nichts hinaus,
  der Grund steht im Bericht. ⚠ **Nie auf Klartext zurückfallen.** Platzhalter stehen in ⟦ ⟧ und werden je Absatz gezählt: fehlt einer, ist einer doppelt oder erfunden, wird dieser
  Absatz einmal allein neu gefragt; hilft das nicht, bleibt er im Original, und der Bericht nennt die Zahl (`stat.maskeOhne`). Wirft `zurueck`, wird die Seite nicht gespeichert.
- **Ohne Anschluss** (Web-Version): am Knopf steht „· ohne Maske“, gefragt wird bei **jedem** Auftrag. ⚠ Tafel-Evolution, benannt: bis 1.2.13 je Anbieter einmal für immer
  (`kiOk['ue:…']`, `kiOk[anbieter]` gelten nicht mehr). Mit Maske steht „· verdeckt“, gefragt wird je Anbieter einmal (`kiOk['uem:…']`).
- **„Mit KI erkennen“** schickt Bilder, die lassen sich nicht verdecken: je Auftrag eine Frage („gehen als Bild unverdeckt an …“). Die Rückfrage bei verstecktem Text bleibt.
- **Sprache von außen:** `uebersetzenDialog(ids, false, { nach, von })` nimmt Kürzel oder Namen (`UE.sprachCode`); unbekannt → gesagt, nicht geraten. Gilt nur für diesen Auftrag,
  `EINST.ueNach` bleibt.
- ⚠ „Mit Chrome übersetzen“ geht weiter unverdeckt an Google (steht am Knopf). ⚠ `uebersetzung.js` ist geändert → in den WorkFlohs neu kopieren; ohne `cfg.maske` ändert sich dort nichts.
- **↩ Einträge ins Original:** die Knöpfe gehen sofort; vorher warteten sie auf die Prüfung des Browser-Übersetzers, ein früher Tipp ging verloren (die CI fand es).
- **Speicherloch zu:** `_gerendert` in app.js war eine `Map` mit der Seite als Schlüssel und hielt jede ersetzte Seite samt Blatt fest (in der Pro-Hülle gemessen: 300 Breitenänderungen,
  1,1 → 7,6 GB). Jetzt `WeakMap`. ⚠ **Nie etwas dauerhaft nach Seiten-Elementen ablegen.** Probe `tests/speicher.mjs` (zählt, welche alten Seiten nach dem Aufräumen des Browsers noch
  leben) · Gegenprobe `node tests/gegenprobe_speicher.mjs`.
- **⟳ löscht nur noch Eigenes:** der Knopf nahm ALLE Vorräte und ALLE Service Worker der Adresse `lausiklauskn-png.github.io` weg, also auch die der Nachbar-Apps (deren
  Offline-Dateien, geteilte Belege, Modelle). Jetzt nur Namen mit `workfloh-pdf-v` und den Worker mit genau unserem Bereich; Sprachmodelle und eben geteilte Dateien bleiben.
  Dokumente waren nie betroffen. Probe `tests/vorrat-isolation.mjs` · Gegenprobe `node tests/gegenprobe_vorrat-isolation.mjs` (8 Fälle).
- **Lesekern nachgezogen** (nur `paddle-leser.js`, byte-gleich aus Workflow-PDF-Pro, Commit in `lesekern-herkunft.json`): „Genau“ hing in der Windows-App 120 s, weil ein Worker, den ein
  Worker startet, dort die Dateien der App nicht erreicht; die Rechenfäden bekommen ihre Datei jetzt als Blob. Web-Version unverändert (ein Faden). Probe `tests/lesekern.mjs` E stellt es
  nach (Kopfzeilen wie dort, Anfragen solcher Worker hängen) · Gegenprobe `NUR_FALL="Rechenfäden" node tests/gegenprobe_stapel.mjs`.
- Version **1.2.14**, Cache **v131**, `app.js?v=92`, `uebersetzung.js?v=15`, `sprache-texte.js?v=63`, `paddle-leser.js?v=3`, `impressum.html` Abschnitte 4 und 4a. Probe `tests/ki-maske.mjs` (in `npm test`,
  `NUR_TEIL=A|B|C|D`) · Gegenprobe `node tests/gegenprobe_ki-maske.mjs` (42 Fälle, 42 gefangen). ⚠ KI und Maske sind gestellt; ob eine echte KI die Platzhalter treu übernimmt, ist nicht gemessen.

## 🕸 Mycel-Fenster aus Sage nachgezogen: KI-Richter nur mit Maske, Handy-Ränder (1.2.13, 2026-12-22)

- `sbkim/23_rendezvous_ui.js` und `vendor/sbkim/04_match.js` byte-gleich aus Sage-Protokol main `3dd85dd` (Bau 04.K, #1204/#1205); Pins in `tests/knoten.mjs` und `tests/bedeutung.mjs`.
  **04 gehört dazu:** dort sitzen Sperre und Maske, 23 fragt sie nur ab. Die übrigen Module sind mit `3dd85dd` gleich; 17 und 25 gibt es in diesem Kern nicht.
- **Zwei Riegel, ein Grund:** `assets/richter-sperre.js` setzt `SAGE_KI_RICHTER_AUS`, dann sperrt schon die Quelle („von dieser App abgeschaltet“) und der Schalter geht nicht an. Der eigene
  Riegel an `window.SbkimMatch` bleibt für ein Modul 04 ohne Sperre. Die Zeile bleibt ausgeblendet. Ohne unseren Riegel sperrt die Quelle ohne Modul 25 und ohne Namensliste (`SAGE_KI_MASKE_NAMEN`).
- **Handy-Ränder:** das Fenster rechnet mit `--sicher-*`. Quer mit der Tastenleiste links lagen vorher sechs Knöpfe darunter. Dialoge der App liegen jetzt über dem Mycel-Fenster, vorher lag es darüber.
- Version **1.2.13**, Cache **v130**, `app.js?v=91`, `sbkim-init.js?v=3`, `richter-sperre.js?v=2`, `04_match.js?v=2`. Proben `tests/ki-richter.mjs` (13), `tests/tastenleiste.mjs` (45) · Gegenprobe
  `gegenprobe_ki-richter.mjs` (10 Fälle; kopiert `vendor/sbkim`, statt es zu verlinken). ⚠ Am Tablet nicht gemessen, nicht mit einem echten Knoten.

## 🖼 „Als Bilder ausgeben“ kleiner, zu große Dateien verständlich (1.2.12, 2026-12-22)

Gemessen an 1.2.9: 200 dichte Textseiten wurden 184 MB groß (0,9 MB je Seite, JPEG).
- **`assets/seitenbild.js`** (`WFP.Seitenbild.packen/zeichnen`) wählt je Seite: nur Schrift auf Weiß → Graubild mit 16 Stufen, verlustfrei gepackt · getönte Flächen → 256 Stufen ·
  Farbe nur an einzelnen Stellen (Briefkopf, Stempel) → Graubild, darüber die farbigen Streifen als JPEG · Foto, Scan, viel Farbe → JPEG 0,75 (vorher 0,9). Was nicht weiß ist, wird nie weiß.
  50 Textseiten 46 → 13 MB, 200 Seiten 184 → 52 MB, 50 Scanseiten 59 → 41 MB. Dauer je Textseite 63 → 115 ms. Blasse Farbstempel behalten ihren Kontrast (JPEG 0,75 gegen Original: höchstens 2 % weniger).
- **Saubere Seiten bleiben PDF-Seiten** (`PdfRein.saubereSeiten`, `bleibendeSeiten`): jede Seite wird allein in ein leeres PDF gelegt und geschrieben; meldet der Baustein nichts, bleibt sie, wie
  sie ist. Nur bei `gemeinsam`, `angehaengt`, `unterschrieben`. Alles als Bild bei Übersetzung, Verschlüsselung, Ebenen; einzeln als Bild bei Formularkästchen, Deckfeld oder nach 8 s Prüfzeit.
  Meldet das Ganze am Ende doch etwas, wird alles Bild.
- **Größe im Fenster** (`[data-bilder-groesse]`): bis zu drei Seiten zur Probe gerechnet; ab 20 MB steht dabei, dass es für eine E-Mail meist zu viel ist.
  Für die Hülle: `WFP.pdfRestFrage(hinweise, [{ doc, bytes, m }])`, `WFP.bilderGroesse(liste)`. Ohne Liste bleibt die Zeile leer.
- **Zu große Datei:** der Browser speichert keinen Eintrag über 133 169 152 Byte. `WFP.maxDatei` (130 Mio., von der Hülle setzbar), `WFP.dateiPasst(bytes | Zahl)` wirft den Satz,
  `WFP.fehlerSatz(e)` macht ihn auch aus der englischen Meldung der Ablage. Gefragt wird vor dem Lesen (Einlesen, Teilen, Arbeitsstand, Anhängen, Zurückholen).
  `neuesDok` legt alles oder nichts ab. ⚠ Wer eine Datei ablegt, ruft vorher `WFP.dateiPasst`. Ablegen in Stücken ist ein eigener Plan.
- Version **1.2.12**, Cache **v129**, `app.js?v=90`, `db.js?v=10`, `sprache-texte.js?v=62`, `sicherung.js?v=4`, `pdf-rein-anschluss.js?v=2`, `seitenbild.js?v=1`. Probe `tests/bild-ausgabe.mjs`
  (in `npm test`) · Gegenprobe `node tests/gegenprobe_bild-ausgabe.mjs` (28 Fälle). ⚠ Am Tablet und an echten Seiten nicht gemessen.

## 📐 Schräg eingelegte Scans: Briefkopf, Übersetzen, Suche, Stapel, Scanner (1.2.11, 2026-12-22)

Auf einer schiefen Seite ist der Kasten einer Zeile höher als ihre Schrift. Alles, was damit rechnete, ging bei 3° daneben: Briefkopf 2 von 8 Zeilen ganz, Übersetzung
bis 2,35-mal zu groß und waagerecht über der schiefen Schrift. Jetzt gelten die Ecken der Schrift (`schrift.ecken`, Lesekern Fassung 3).
- **Seitentext** (Fach `texte`): sechstes Feld `[x,y oben links · oben rechts · unten rechts · unten links]` in Prozent der Seite, nur ab 0,05° Neigung, genau wie die
  Pro-App (`native/native-ocr.js`). ⚠ Wer Stücke kopiert, nimmt es mit. Texte von früher haben es nicht und verhalten sich wie bisher.
- **Briefkopf** (`geradeRuecken` in `briefkopf.js`): die Stücke werden um die Neigung der Seite zurückgeschert, dann zu Zeilen gesetzt.
- **Übersetzen** (`uebersetzung.js`): ab 0,3° wird im geraden Rahmen gerechnet (`schraeglage`, `geradesBild`), `pdfBauen` dreht Deckflächen und Text wieder hinein;
  die Neigung steht je Seite im Stand (`schief`). Ein Zwischenstand von früher wird nicht neu gelesen.
- **Suchmarkierung** (`WFP.Suche.lageSchief`), **Stapel** (`lageCss`, Zeile trägt `e`) und die **unsichtbare Textebene des Scanners** mit „Genau“ folgen der Schrift.
  Die lesbare Kopie des Stapels setzt waagerecht, aber in der wahren Höhe (`geradeZeile`; `lesbar.js` ist unverändert).
- **In andere Apps kopiert:** `briefkopf.js`, `uebersetzung.js`, `scanner.js` — dort neu kopieren und Pins nachziehen. Ohne `schrift` (Leser ohne Lesekern 3) ändert sich dort nichts.
- Version **1.2.11**, Cache **v128**, `app.js?v=89`, `suche.js?v=3`, `briefkopf.js?v=2`, `stapel.js?v=4`, `scanner.js?v=14`, `uebersetzung.js?v=14`. Probe `tests/schief.mjs` (in `npm test`;
  auf 1.2.10 30 von 44 rot, jetzt 48) · Gegenprobe `node tests/gegenprobe_schief.mjs` (15 Fälle). ⚠ Nur gezeichnete Briefe: am Tablet und an echten Scans nicht gemessen; einzelne
  schräge Zeilen auf einer geraden Seite (Stempel) und Text in Bildern bekommen beim Übersetzen nur die richtige Größe, nicht die Neigung.

## 📐 Lesekern Fassung 3: Höhe und Winkel der Schrift (1.2.10, 2026-12-22)

`assets/lesekern/` byte-gleich aus Workflow-PDF-Pro, seit 1.2.15 @ `66e0cf54…` (main dort, Pro 1.0.33); der Commit steht in `lesekern-herkunft.json`.
Auf einer schiefen Seite wächst `bbox` mit der Zeilenlänge. Neu tragen jede Zeile, jedes Wort und `data.woerter` zusätzlich
`schrift = { winkel, hoehe, breite, ecken }`, `data.winkel` = Schräglage der Seite, für Tesseract und PaddleOCR gleich. `bbox`, `baseline` und Text sind unverändert.
- Bis 1.2.10 benutzte der Kern `schrift` noch nicht (behoben in 1.2.11, siehe oben), gemessen (erfundener Brief, 11 pt, 8 Zeilen, Schräglage 0 / 1,5 / 3°, „Schnell“):
  Seitentext → `zeilenAusSeiten` (Briefkopf) setzt 8 / 4 / 2 Zeilen richtig zusammen, bei 3° fehlt die Kundennummer, bei −3° ist der Absender nur „GmbH“ ·
  Übersetzen einer Scan-Seite: größte Schriftgröße 0,75 / 1,58 / 2,35 × 11 pt · Stapel, Zeilenkasten: 0,92 / 1,93 / 2,86 × 11 pt.
  Scanner (durchsuchbares PDF): Länge 98–99 %, Größe und Winkel richtig; mit „Genau“ fehlt die Grundlinie, der Winkel der Textebene bleibt 0°.
- Version **1.2.10**, Cache **v127**, `seite-putzen.js?v=3`, `paddle-leser.js?v=2`. Probe `tests/lesekern.mjs` D · Gegenprobe `NUR_FALL="LESEKERN"` und
  `NUR_FALL="HERKUNFT"` in `gegenprobe_stapel.mjs`. ⚠ Am Tablet und an echten Scans nicht gemessen.

## 🧹 Ausgegebene PDFs tragen nichts Gelöschtes und nichts Verdecktes mehr (1.2.9, Datenschutz, 2026-12-22)

Befund: pdf-lib schreibt beim Speichern alles mit, was im Speicher liegt, und `copyPages` folgt jedem Verweis. Wer Seite 1 allein weitergab, gab unsichtbar
auch Seite 2 mit, wenn Seite 1 darauf verlinkte; ebenso alte Feldinhalte und früher gelöschte Seiten. Auf 1.2.8 waren 32 von 76 Zeilen der Probe rot.
- **Baustein `assets/pro-pdf-rein.js`** (`WFPPdfRein`) ist byte-gleich aus Workflow-PDF-Pro (`native/pro-pdf-rein.js`, Beschreibung dort `docs/PDF-REIN.md`; Pin
  `pdf-rein-herkunft.json`, `tests/herkunft.mjs`). **Nie hier ändern.** Er hängt sich selbst um jedes `PDFDocument.save`. Anschluss: `assets/pdf-rein-anschluss.js`
  (`WFP.PdfRein`: `bauen` für alles neu Gebaute, `original` für ein unverändert weitergegebenes PDF). Gespeichert wird immer.
  **Wer eine neue Ausgabe baut, geht durch `ausgabeBytes`.**
- **Nicht aufgeräumt** (`d.pdfRest = { grund, zeit }`): scheitert das Aufräumen, steht es dauerhaft am Dokument, als Marke „⚠ Nicht aufgeräumt“ an der Karte und im Editor
  (`[data-pdf-rest]`) — ein Toast ginge unter dem nächsten „Rückgängig“ verloren. Vor Teilen, Herunterladen und Drucken wird gefragt (`restFrage`), am
  Arbeitsstand und in „Bibliothek sichern“ steht es da. Die Frage bietet zuerst **„Als Bilder ausgeben“** an (`opt.alsBilder`, 200 dpi: 4-pt-Schrift liest die
  Texterkennung noch): jede Seite neu als Bild, danach steckt nichts Altes mehr darin. Erst eine sauber geschriebene Fassung nimmt es weg. **Wer die Datei eines Dokuments ersetzt, ruft
  `WFP.PdfRein.vermerken(d, bytes)`.** Eine lesbare Kopie, die sich nicht aufräumen lässt, wird nicht geschrieben. Teile von vor 1.2.9 werden vor der Ausgabe gründlich angesehen.
- **Fassung 7 des Bausteins** (Pro @ `3596e9a2…`). **Eine nie geänderte Datei bleibt Byte für Byte:** `neuesDok` merkt beim Einlesen eines PDFs `d.einSumme` (SHA-256), `original(d, bytes)`
  vergleicht und sagt dem Baustein `unberuehrt` oder `geaendert`. Ohne Fingerabdruck (eingelesen vor 1.2.9) sagt es keines von beiden.
- **`gemeinsam`:** ein Bild, das keine behaltene Seite benutzt, steht in Ressourcen, die sich Seiten teilen; der Baustein nimmt es nicht weg, er sagt es. Endgültig so: das Kürzen nahm in der Abnahme sichtbare Bilder mit. ⚠ **Einmal gespeichert ist das der
  Datei nicht mehr anzusehen, nur der Vermerk weiß es:** wer eine Datei lädt und neu speichert, prüft mit `await PdfRein.erledigt(d, bytes)` und gibt das Ergebnis an `vermerken`;
  wer daraus ein neues Dokument baut, gibt `PdfRein.erben(d)` als `vorSpeichern` mit. Vorher blieben Übersetzung und lesbare Kopie still. (Seite anhängen merkt es auch so: `copyPages` lässt den Baustein von sich aus nachsehen.)
- **`angehaengt`, `unterschrieben`** stecken in der eingelesenen Datei selbst: gewarnt wird nur beim Original, bei jeder Weitergabe neu nachgesehen; stimmt es nicht mehr, geht die Marke von selbst.
  Bekannt: bei unterschriebenen Originalen kann das ein Fehlalarm sein (wird mit der nächsten Fassung behoben).
- **Verdeckter Text** (`WFP.verdeckterText(d, modus?)` → '' | 'uebersetzung' | 'deckfeld'): unter einer Übersetzung liegt der ganze Originaltext; unter einem
  erkannten Feld mit Deckfarbe der gedruckte Eintrag. `f.gedruckt` merkt, was dort stand — ein Hinweis kommt nur, wenn der Wert davon abweicht (Leerzeichen
  zählen nicht), in der leeren Vorlage immer. Felder von früher ohne `f.gedruckt` gelten als geändert.
- **Ohne verdeckten Text** (`alsBilder`, 200 dpi): die betroffenen Seiten werden Bild, bei einer Übersetzung alle. Die Deckflächen kommen VOR dem JPEG in das
  Bild (`EX.deckenMalen`), sonst stünde der alte Eintrag weiter in den Bildpunkten — auch im HTML zum Ausfüllen. Stempel bleiben zu sehen, Links auf der
  Seite selbst und ihr markierbarer Text nicht; Links von anderen Seiten dorthin stimmen weiter. Die Vorlese-Struktur fällt dabei ganz weg.
- **Einmal fragen:** die Wahl steht am Dokument (`d.verdecktWahl` 'ohne' | 'mit'). Danach geht das Teilen sofort los, der Hinweis steht klein im Toast mit
  „Ändern“. Ein geleertes Deckfeld gibt nicht mehr still das Original weiter (`nimmEintraege`).
- **Für die Pro-Hülle:** `WFP.verdeckterText`, `WFP.verdecktSatz(art)`, `WFP.ausgabeOhneOriginal(d, bytes, modus)` → `{ bytes, hinweise }`,
  `WFP.verdecktMerken(ids, 'ohne' | 'mit')`, `WFP.pdfRestMerken(id, grund | '')`,
  `WFP.pdfRestFrage(hinweise)` → 'bilder' | true | false, `WFP.ausgabeAlsBilder(d, bytes, modus)` → `{ bytes, hinweise }`. Ihre eigene Ausgabezeile zeigt den Hinweis noch nicht.
- **Ränder am Gerät** (Klaus: nichts unter der Drei-Tasten-Leiste): `--sicher-oben/-unten/-links/-rechts` am Ende von `style.css` ist die EINE Stelle (env() oder
  `--safe-area-inset-*` der Hülle); wer etwas am Rand festmacht, rechnet damit, nie selbst mit env(). `:root[data-sicher="aussen"]` = alles 0, wenn die
  einbettende App die Ränder freihält. `--tastatur` setzt app.js, solange die Tastatur über der Seite liegt. Probe `tests/tastenleiste.mjs` · Gegenprobe
  `gegenprobe_tastenleiste.mjs` (14 Fälle). Nicht dabei: die SBKIM-Fenster (Kanon-Module aus Sage).
- **KI-Richter im Mycel-Fenster gesperrt** (`assets/richter-sperre.js`, muss vor allen anderen Skripten stehen): gemessen auf 1.2.8 schickte er Frage und Titel der Treffer im Klartext
  an den gewählten Anbieter, Vorgabe api.anthropic.com. Jetzt ist er unsichtbar (`style.css`) und tut auch mit Schalter und Schlüssel nichts; der Schlüssel bleibt, der Vergleich
  nach Bedeutung auch. Die gepinnten SBKIM-Dateien sind unverändert. Seit 1.2.13 setzt Sage selbst eine Maske davor, der Riegel bleibt. Probe `tests/ki-richter.mjs` · Gegenprobe
  `gegenprobe_ki-richter.mjs` (7 Fälle).
- **Prüfkern** aus Auslieferung-Pruefer **#70** (main `8495c1a7…`): Anweisungen auch hinter unsichtbaren Zeichen und Trennzeichen, `REGELSTAND` 3. Alte Befunde erneuern sich beim
  Öffnen einmal still (bis 60 Seiten).
- **Worker in der Windows-Hülle** (`sw.js`, `TAURI` = Hostname `tauri.localhost`): dort liegen alle Dateien im Programm; kurz nach dem Start scheiterte der Abruf des Workers manchmal,
  und Dateien der Hülle fehlten (in BookLedgerPro gemessen, dort #511). Er fasst dort nichts Eigenes mehr an und legt keine Schale ab; nur das Programm fürs Sprachmodell bleibt sein
  Vorrat — **dieser Zweig muss vor dem Ausstieg stehen.** Android unverändert. Im Browser wird ein gescheiterter Abruf nach 250 ms einmal wiederholt (`holen`); steht etwas im
  Vorrat, wird nicht gewartet. Probe `tests/worker-start.mjs` (gestellter Hostname, Vorrat und Netz) · Gegenprobe `gegenprobe_worker-start.mjs` (8 Fälle). Unter Windows hier nicht gemessen.
- **Einordnen abbrechen** ging nicht, solange „Fertig geprüft“ noch in derselben Leiste stand; behoben.
- **Mit Absicht unverändert:** 💾 Arbeitsstand und verschlüsselte Sicherung tragen das Original samt allem Gelöschten (Sicherung, keine Weitergabe); am Arbeitsstand steht
  das hinter ⓘ.
- Version **1.2.9**, Cache **v126**, `app.js?v=88`, `export.js?v=9`, `html-export.js?v=4`, `sprache-texte.js?v=61`, `style.css?v=50`, `eingang.js?v=9`, `stapel.js?v=3`, `pruefer-mail.js?v=3`,
  `pruefer-anhang.js?v=8`, `sbkim-init.js?v=2`. Probe `tests/pdf-rein.mjs` (in `npm test`; sucht ein erfundenes Wort und Bild in
  den entpackten Bytes und in den Bildpunkten) · Gegenprobe `node tests/gegenprobe_pdf-rein.mjs` (56 Fälle). ⚠ Am Tablet nicht gemessen, nicht an echten Dokumenten;
  Dateigröße und Dauer von „als Bild“ bei vielen Seiten ungemessen.

## ⌨ Weitertippen beim Drehen, Teilen und Neuöffnen (1.2.8, 2026-12-22)

Befund: Gerät gedreht oder Bildschirm geteilt, während in ein Feld getippt wird → „Mara Te“ statt „Mara Testfeld“: das Neuzeichnen warf das Eingabefeld weg.
- **Drehen und Teilen:** tippt gerade jemand, bleiben die Seiten stehen und bekommen nur neue Maße (`seitenAnpassen`: Breite, Höhe, Schrift, Blatt). Das
  Eingabefeld ist dasselbe, auch ein angefangener Wortvorschlag läuft weiter. Tippt niemand, entstehen die Seiten wie bisher neu. ⚠ Wer dem `.seite`
  oder den Feldern etwas in Pixeln mitgibt, muss es in `seitenAnpassen` nachziehen. Das neue Blatt entsteht daneben und löst das alte erst fertig ab.
- **Muss neu gebaut werden** (Seite angehängt, Felder im Hintergrund gesetzt, Neuöffnen): `tippStelle` merkt Feld und Schreibstelle, `tippZurueck` setzt beides
  im selben Zug ins neue Feld. Gilt auch für den Namen im Kopf und „Inhalt“ im Fuß.
- **`oeffneDok`** schaltet erst um, wenn das PDF gelesen, einmal gespeichert UND der Datensatz danach noch einmal gelesen ist, dann ohne `await` in einem Zug;
  was währenddessen getippt wurde, trägt `nachtragen` ein. ⚠ Nie warten, bis nichts mehr ungespeichert ist: bei langsamer Ablage (Tresor) ging das Dokument beim
  Weitertippen nie auf (deren Probe `test-db-schutz` H fand es).
  Vorher wechselte `S.doc` schon vor dem Lesen des PDFs: was in dieser Zeit getippt wurde, war weg, beim Neuöffnen desselben Dokuments wie beim Wechsel zu einem
  anderen. ⚠ `S.doc` ist während des Ladens also noch das bisherige Dokument (oder `null`). `gespeichertSein` wartet auch ein schon laufendes Speichern ab.
- **Während B lädt, ist A noch offen.** Der letzte Aufruf von `oeffneDok` gewinnt. Wer A nur auffrischt, ruft `oeffneDok(id, null, { auffrischen: true })`: das
  bricht B nicht ab (`_laedt`, `_danach`; nur wenn B sich nicht lesen lässt, wird A danach neu gezeichnet). ⚠ Ohne die Angabe zu raten war falsch: es verschluckte
  ein gewolltes Öffnen, und der Copilot der Pro-App schrieb ins andere Dokument (deren Probe V fand es). Wird die Datei während des Lesens neu geschrieben (Textschicht, Strich), merkt es `dateiNachsehen` gleich nach dem Umschalten und
  öffnet die neue Fassung; sonst trüge `S.bytes` die alte, und die nächste Änderung schriebe sie zurück. Kostet ein zweites Lesen (50 MB: 0,36 s, im
  Hintergrund). Neuöffnen legt keinen weiteren Eintrag im Verlauf an.
- **Ein Speichern nach dem anderen** (`speichernLauf`): dauert das Schreiben Sekunden, kam sonst ein früherer Stand nach einem späteren an und lag
  obenauf (gemessen mit 2–6 s je Schreiben: 7 Zeichen, danach 1). Wartet für dasselbe Dokument schon eines, genügt das. Beim Verlassen der Seite steht
  bei der eigenen Datenbank nichts an (`speichernJetzt(true)`); eine Ablage ohne `aendern` bleibt auch dann der Reihe nach.
  Schlägt eines fehl oder hängt es länger als `WFP.speicherFrist` (30 s, gewählt), wird das gesagt, ein Schnappschuss liegt in localStorage, und das nächste
  läuft. Kommt ein hängendes später doch noch an, wird der neueste Stand noch einmal geschrieben. ⚠ Nichts mehr ohne `WFP.mitFrist` in diese Reihe hängen.
- **`importDateien` ist erst fertig, wenn das eingelesene Dokument offen ist.** Wer danach `S.doc` las, bekam sonst das bisherige (drei Proben der Pro-App fanden es).
- **`dbAendern` ohne `DB.aendern`** (Rückfall mit `get` und `put`): der Editor wartet mit dem Speichern, solange einer läuft (`WFP.dbRuhe`). Damit ist das in 1.2.5
  benannte Fenster für den Editor zu; gefunden, weil die CI einmal genau dort hineintraf.
- **Pro-App:** ihre Tipp-Brücke (`WPPCursorMerken`, `.wpp-bruecke` außerhalb der Seiten) hält den Fokus selbst; `tippStelle` findet dann nichts, der Kern hält sich
  heraus. Geprüft mit dem Bündel der Pro-App (Sammelstand 1.0.31) und diesem Kern: deren ganze Dokumentprobe (36 grün) und `tests/weitertippen.mjs` darin, nichts fehlt, nichts doppelt.
  Deren Probe A pinnt die Zeilen von `zoom()` und `resize` im Kern — beide unverändert.
- Version **1.2.8**, Cache **v125**, `app.js?v=87`, `db.js?v=9`. Probe `tests/weitertippen.mjs` (in `npm test`, Reihenfolge erzwungen; auf 1.2.7 17 von 26 rot, seitdem 48, mit 1.2.19 50; J mit 2–6 s je Schreiben und gedrosseltem Rechner, L mit Störungen) · Gegenprobe
  `node tests/gegenprobe_weitertippen.mjs` (35 Fälle). ⚠ Am Tablet nicht gemessen, auch nicht mit einer echten Bildschirmtastatur.

## ↻ Kein Fehlalarm bei senkrechter Randnummer, alte Befunde einmal erneuern (1.2.7, 2026-12-22)

Gerätetest: ein digital erzeugter Behördenbrief meldete „Unsichtbarer Text im PDF“; es waren nur Ziffern einer Vorgangsnummer, die senkrecht
und sichtbar am Rand stand. Der Prüfkern nahm jedes Textstück waagerecht an und sah an der falschen Stelle nach.
- **Prüfkern** byte-gleich aus Auslieferung-Pruefer **#69** (main `1c48d1c4…`): Kästen aus der ganzen Textmatrix, gedrehte Wörter gedreht nachgelesen, eine kurze
  unsichtbare Nummer nur aus Ziffern ist kein Befund, sondern ein Satz unter „Was geprüft wurde“. Regeln und Grenzen stehen dort in CLAUDE.md.
- **Alte Befunde** (`pruefungAlt`): jedes Ergebnis trägt `kern` (= `REGELSTAND` des Prüfkerns); `KERN_STAND` in eingang.js muss gleich sein, die Probe
  hält beide zusammen. ⚠ **Wer den Prüfkern mit neuem `REGELSTAND` übernimmt, zieht `KERN_STAND` nach.** Ein PDF-Befund mit anderem Stand wird beim
  **Öffnen** einmal still erneuert (bis 60 Seiten, dieselbe Kette wie die Texterkennung, je Sitzung ein Versuch). Beim Start und in der Bibliothek
  läuft nichts. Ab 61 Seiten nichts von selbst: im Prüfbericht steht, dass der Befund älter ist, mit **↻ Neu prüfen** (`[data-neu-pruefen]`).
- Ein schlechteres Ergebnis (Prüfung lief nicht oder nicht ganz, abgebrochen) ersetzt den alten Befund nie. Für einen schon bekannten Fund geht kein
  zweites Fenster auf, für einen Fund neuer Art schon. Nicht erneuert: Fotos (geprüft wurde das Original, es ist gelöscht), Übersetzungen, Teile.
- Version **1.2.7**, Cache **v124**, `app.js?v=86`, `eingang.js?v=8`, `pruefer-anhang.js?v=7`, `sprache-texte.js?v=60` (3 neue Sätze je EN/RU/AR).
  Proben `tests/pruefkern-gedreht.mjs` (dieselbe wie `smoke_gedreht.mjs` dort) und `tests/pruefung-erneuern.mjs`, beide in `npm test` · Gegenproben
  `gegenprobe_pruefkern-gedreht.mjs` (11 Fälle) und `gegenprobe_pruefung-erneuern.mjs` (12 Fälle). ⚠ Am Tablet und am echten Brief nicht gemessen.

## 🧷 Lange Arbeit im Hintergrund schreibt nur noch ihre eigenen Angaben (1.2.6, 2026-12-21)

Die Stellen, die 1.2.5 nur benannt hatte: sie hielten ein Dokument über Sekunden bis Minuten fest und schrieben danach den GANZEN Datensatz.
- **`WFP.dokSetzen(S, DB, id, fn)`** (db.js): setzt Angaben in `S.docs`, in `S.doc` und in der Datenbank — erst im Arbeitsspeicher, dann
  gespeichert, dann noch einmal. ⚠ `fn` läuft mehrmals und muss jedes Mal dasselbe setzen (Zeitstempel VORHER bilden). Ergebnis `null` = gelöscht.
  **Wer nach einem Warten etwas an einem Dokument merkt, nimmt diesen Weg, nie `DB.put('docs', d)` mit einem alten `d`.**
- Umgestellt: `bildbeschreibung.js` (Modell UND eigene Worte: im Editor getippte Worte nahm das nächste Speichern wieder weg) · `stapel.js` (ein Brief,
  mehrere Briefe, Zurückholen) · Reinigungs-Vermerk und neuer Ordner beim Übersetzen (`ergebnisOrdner`).
- **Felderkennung** (`erkenneViele`): ist das Dokument danach nicht mehr dasselbe Objekt im Editor (Zurück-Taste, anderes Dokument, wieder geöffnet),
  trägt `erkanntesEintragen` die Vorschläge, gelesene Inhalte leerer Felder und Seitentext in den aktuellen Stand ein. Vorher waren sie weg.
- `tests/sprechen.mjs` wartet in der Pause auf die Pünktchen statt fest 700 ms (380 + 440 ms nach dem letzten Text lag genau auf der Kante).
  Vier tote Anker in `gegenprobe_bildbeschreibung.mjs` und `gegenprobe_eingang.mjs` nachgezogen, die beiden im Vorrat jetzt ohne `?v=`-Nummer.
- Version **1.2.6**, Cache **v123**, `app.js?v=85`, `db.js?v=8`, `bildbeschreibung.js?v=4`, `stapel.js?v=2`, `sprache-texte.js?v=59` (1 neuer Satz je EN/RU/AR).
  Probe `tests/datensatz-hintergrund.mjs` (in `npm test`) · Gegenprobe `NUR_FALL="HINTERGRUND" node tests/gegenprobe_datenverlust.mjs` (11 Fälle, 11 gefangen;
  läuft jetzt 3 zugleich, `PARALLEL=1` nacheinander). ⚠ Am Tablet nicht gemessen; Modell und Übersetzer sind gestellt.

## 🧷 Kein Datenverlust beim Dokumentwechsel und beim Speichern im Hintergrund (1.2.5, 2026-12-21)

- **Seite anhängen** rechnete mit `S.bytes` und schrieb nach mehreren `await` unter `S.doc.id`: wer inzwischen B geöffnet hatte, fand die
  Datei von A unter B, B war verloren. Jetzt wird die Kennung am Anfang festgehalten (Dateiwahl: beim Tipp, Scan: beim Öffnen des Scanners),
  nach dem Rechnen und unmittelbar vor `DB.putFile` geprüft; ein Anhang nach dem anderen (`_anhangKette`). Hat sich `S.bytes` geändert, wird
  auf dem neuen Stand neu gerechnet. Bei Wechsel oder geschlossenem Dokument: nichts geschrieben, Meldung. **Ein Scan geht nie verloren** — er
  wird dann ein eigenes Dokument im Ordner von A (auch wenn das Anhängen scheitert). Wechsel erst während des Schreibens: Datei und
  Seitenzahl von A werden trotzdem beide gespeichert, `oeffneDok` wartet so lange (`_anhangSchreibt`).
  ⚠ `#inAnhang` mit `change` und `fertigText: 'Seiten anhängen'` nicht umbenennen — die Pro-Hülle hängt daran.
- **Getippt und sofort gewechselt:** `oeffneDok` speichert eine wartende Änderung (`_st`) zuerst; vorher traf der 350-ms-Wecker schon B.
- **Nur die eigenen Felder schreiben:** `DB.aendern(store, id, fn)` liest, ändert und schreibt in EINER Transaktion; gelöschte Datensätze
  werden nicht wieder angelegt, `fn` → `false` schreibt nichts, `fn` darf nicht warten. App-Code ruft **`WFP.dbAendern(DB, store, id, fn)`**:
  kennt die Ablage `aendern` nicht (Tresor der Pro-App, `native/vault-gate.js`, feste Liste von neun Griffen), läuft es mit
  `get` und `put`; das Fenster dazwischen ist seit 1.2.8 für den Editor zu (`WFP.dbRuhe`), siehe oben.
  Benutzt von Prüfung, „Großes Dokument“-Frage und Briefkopf (`merken` in `briefkopf-ansicht.js`). Der Wert kommt ZUERST in den
  Arbeitsspeicher (`S.docs`, `S.doc`), sonst überschreibt ihn ein gleichzeitiges Speichern des Editors.
- ✅ Die übrigen Stellen mit dem alten Muster (Bildbeschreibung, Stapel, Felderkennung, Reinigungs-Vermerk) sind seit 1.2.6 umgestellt, siehe oben.
- Version **1.2.5**, Cache **v122** (1.2.4/v121 gehört zum offenen Entwurf #150), `app.js?v=84`, `db.js?v=7`, `briefkopf-ansicht.js?v=2`,
  `sprache-texte.js?v=58` (5 neue Sätze je EN/RU/AR). Proben `tests/anhang-wechsel.mjs`, `tests/datensatz-aendern.mjs` (in `npm test`;
  Reihenfolge mit Schranken erzwungen, beide auch mit einer Ablage wie in der Pro-App) · Gegenprobe `node tests/gegenprobe_datenverlust.mjs` (17 Fälle:
  17 gefangen · 0 · 0 · 0; zuerst 1 durchgerutscht: „Seitenzahl nach dem Wechsel“ war blind, weil `oeffneDok` schon wartet — messbar ist es
  beim Schließen).
- ⚠ Am Tablet nicht gemessen.

## 🔇 Prüfkern ohne Tesseract-Diagnose in der Konsole (1.2.3, 2026-12-10)

Befund aus der CI von Workflow PDF Pro: seit der Prüfung beim Öffnen (1.2.2) schrieb der Tesseract-Worker des Prüfkerns manchmal
Diagnosesätze als `console.error` („Image too small to scale!! (2x36 …)“, „Line cannot be recognized!!“) — e2e „keine Fehler in der
Konsole“ war dort 2 von 5 Mal rot. Fix an der Quelle (Auslieferung-Pruefer main `9670c42c…` = #68): `createWorker(…, { debug_file: "/dev/null" })` als
4. Argument, byte-gleich übernommen (Pins `tests/eingang.mjs`, `pruefer-herkunft.json`). Der eigene Worker der App setzt dasselbe seit 1.2.1.
- Probe `tests/pruefkern-konsole.mjs` (in `npm test`): A zeichnet am Tesseract-Objekt auf, dass der Worker des Prüfkerns `debug_file`
  `/dev/null` bekommt, bevor er liest (mit dem Kern aus 1.2.2 rot); B prüft einen Scan mit 2 px schmalen Strichen beim Öffnen → kein
  Konsolenfehler. ⚠ Im Behälter ließ sich die Meldung mit dem alten Kern nicht hervorrufen (e2e 3 × grün) — B ist ein Wächter, A der Nachweis.
  Gegenprobe `node tests/gegenprobe_pruefkern-konsole.mjs` (setzt den Kern aus 1.2.2 wieder ein).
- Version **1.2.3**, Cache **v120**, `eingang.js?v=7`, `pruefer-anhang.js?v=6`; app.js unverändert (`?v=82`).

## 🛡 Prüfung beim Öffnen: bis 60 Seiten von selbst (Klaus 2026-12-10)

Klaus' ausdrückliches „Ja“ (über die Hauptsitzung, 2026-12-10 ~00:15) **ersetzt für diesen Fall die Regel „▶ Prüfen erst auf
Knopfdruck“ vom 2026-10-14**: Die Prüfung auf versteckte Anweisungen läuft beim **Öffnen** eines Dokuments bis einschließlich
`AUTO_PRUEF_MAX` **60 Seiten** von selbst im Hintergrund (`autoPruefen` in app.js). Beim Einlesen und beim Start der App läuft
weiterhin nichts. Ab **61 Seiten** kommt EINMAL die Frage „Großes Dokument – jetzt prüfen?“ [Ja] [Später] (`d.pruefGefragt`). Bei
„Ja“ läuft die Prüfung im Hintergrund mit **„Seite x von n“** (`[data-pruef-stand]`) und **■ Abbrechen** (`PRUEF.verwerfen`).
Abbrechen hält den Prüfkern vor der nächsten Seite an; das halbe Ergebnis wird verworfen, und das Dokument bleibt „noch nicht geprüft“.
Das Ergebnis steht wie bisher am Dokument (`d.pruefung`), beim nächsten Öffnen läuft nichts neu. Die Bedienung blockiert nie; eine
Prüfung läuft zur Zeit, über dieselbe Kette wie die Texterkennung (`_ocrKette`).
- **Seitengrenze** (Prüfkern aus Auslieferung-Pruefer main `4a7080a9…` = #67, `pruefe(name, bytes, opt)`, Pins in `tests/eingang.mjs` und
  `pruefer-herkunft.json`): `pruefOpt` in app.js gibt bis 60 Seiten `ocrSeitenMax: 60`, darüber (nur auf „Ja“ oder Tipp)
  `Infinity`, dazu `fortschritt` und `abbrechen`; `eingang.js` reicht `opt` unverändert durch. Vorher las der Kern fest nur die ersten
  10 Scan-Seiten — eine Anweisung auf Seite 15 blieb ungelesen („? Nicht ganz geprüft“). ⚠ Grenze des Kerns: sehr blasses Grau
  (#a8a8a8) erkennt die ungeputzte Erkennung nicht, Mittelgrau (#8c8c8c) schon.
- **Warum bei Scans zweimal gelesen wird:** Die Texterkennung der Suche liest GEPUTZT (Seiten putzen hebt den Kontrast und kann blasse
  Schrift wegwischen). Versteckte Anweisungen stecken oft genau in blasser Schrift. Der Prüfkern (`pruefer-anhang.js`, byte-gleich
  aus dem Auslieferungsprüfer, nimmt keinen fertigen Text an) liest deshalb UNGEPUTZT selbst noch einmal, NACH der Erkennung, nie
  gleichzeitig, und nur beim ersten Öffnen.
- **Lesekern Fassung 2** im selben Schritt (Workflow-PDF-Pro main `83eb1f56…`, #109, `seite-putzen.js?v=2`): eine fast leere Seite
  (Schrift < 0,3 %) wird nicht mehr schwarz geputzt. Probe `tests/lesekern.mjs` A2 · Gegenprobe `NUR_FALL="Fassung 1 zurück"` in `gegenprobe_stapel.mjs`.
- Version **1.2.2**, Cache **v119**, `app.js?v=82`, `eingang.js?v=6`, `pruefer-anhang.js?v=5`, `sprache-texte.js?v=56` (4 neue Sätze
  je EN/RU/AR). Probe `tests/autopruefung.mjs` (in `npm test`; Seite 15 von 20 gefunden) · Gegenprobe
  `node tests/gegenprobe_autopruefung.mjs` (10 Fälle, `NUR_FALL="GRENZE:"`; alte Grenze 10 → Seite 15 nicht gefunden = rot).
  Angepasst: Proben, die „noch nicht geprüft“ im geöffneten Editor erwarteten; `teile.mjs` (90 Seiten → „Später“).
- ⚠ Am Tablet nicht gemessen; ein großes Buch (61+ Seiten) mit „Ja“ nicht am Gerät.

## 🔎 Gescannte PDFs: Texterkennung beim Öffnen (Klaus' Gerätetest 2026-12-10)

Befund: Epson-Scan (nur Bild) im Editor, „Im Dokument suchen“ → „kein Treffer“ für ein großes Wort, „ohne Briefdatum“. Kein Fehler aus
1.2.0 — die Suche las schon immer nur die Textebene (benannte Grenze „Stufe 4“ seit 2026-09-26). Jetzt: `oeffneDok` → `scanTextPruefen`
liest Seiten mit weniger als `OCR_LEER` 20 Zeichen Textebene im Hintergrund (Tesseract `deu`, davor der Lesekern; „Genau“ = PaddleOCR),
wortweise in Prozent der angezeigten Seite, eine Erkennung zur Zeit (`_ocrKette`). Hinweis `#edOcr` „Text wird erkannt … Seite x von n“;
die Suche sagt währenddessen „Text wird noch erkannt“ und läuft nach jeder Seite neu. Jede fertige Seite wird sofort gemerkt (Fach
`texte`, `ocr.erkannt`) — beim nächsten Öffnen läuft nichts neu, nach einer Unterbrechung nur der Rest. `imDokSuchen` liest erst den
gemerkten Text (vorher überschrieb es ihn nach dem Neuladen mit der leeren Textebene). Briefkopf (Datum, Absender) kommt danach aus dem
erkannten Text. ⚠ Die Bibliothek erkennt nicht von selbst — erst das Öffnen (Leitfaden: nichts startet beim App-Start).
Version **1.2.1**, Cache **v118**, `app.js?v=81`, `sprache-texte.js?v=55`. Probe `tests/scantext.mjs` · Gegenprobe
`node tests/gegenprobe_scantext.mjs` (4 Fälle). ⚠ Am Tablet nicht gemessen; Zeit je Seite dort ungemessen.

## ✂️ Stapel prüfen · Lesekern „Seiten putzen“ + PaddleOCR (Hauptsitzung über Leitsitzung M, Klaus 2026-12-09)

Reihenfolge (verbindlich): PDF herein → Seiten putzen → Texterkennung → Stapel trennen → Vorschläge (Ordner, Titel, Datum, Absender,
Termine) — alles im Hintergrund, Seite für Seite, Fortschritt in `#stapelLeiste`, man arbeitet weiter → Meldung „n Briefe bereit zum
Prüfen“ → ERST DANN bestätigt der Mensch Schnitte und Einordnung → Ablegen. Start: Dateien in „✂️ Stapel prüfen“ wählen (landen im
Ordner **„Eingang“**) oder Tipp auf den Ordner „Eingang“. Keine Daueraufsicht; nach dem Neuladen nur „▶ Fortsetzen“, nichts von selbst.
- **Lesekern** `assets/lesekern/` = `native/lesekern/` aus Workflow-PDF-Pro @ `9f51849c…` (Fassung 2 seit 1.2.2: fast leere Seite wird nicht mehr schwarz geputzt; Fassung 3 seit 1.2.10, siehe oben), **byte-gleich, nie hier ändern**
  (Werkzeug `tools/lesekern-uebernehmen.mjs <Pro-Pfad> <Commit>`, Pins `lesekern-herkunft.json` + `HERKUNFT.json` der Quelle).
  Anschluss `assets/lesekern-anschluss.js` (Vorlage `native/native-lesekern.js`): `fensterAnbinden` vor jedem Tesseract (Scanner,
  Übersetzen, Stapel), Prüfkern ausgelassen, PSM 3. ⚙️ → „Texterkennung“ Genau/Schnell (`wfp_texterkennung_v1`, wirkt sofort).
  Ab Werk **Schnell**: GitHub Pages setzt kein COOP/COEP → nicht isoliert, 1 Faden. index.html hat keine CSP (Blob-Worker/wasm frei).
  Modelle + onnxruntime (26,3 MB) liegen im Repo, NICHT im Installations-Vorrat (wie Tesseract); der Worker legt sie beim ersten Abruf ab.
- **Stapel-Kern** `assets/stapel/erkennung.js`, `lesbar.js` = `lib/stapel-kern/*.ts` der Familienakte (main @ `880a9dd8…`, #345;
  Quelle byte-gleich in `tools/stapel-quelle/`), **nur per Werkzeug** (`node tools/stapel-kern-uebernehmen.mjs`,
  node:module `stripTypeScriptTypes`, Pins `stapel-herkunft.json`).
- **Trennblatt** `assets/stapel/trennblatt.pdf` (`node tools/trennblatt-erzeugen.mjs`): QR **„FA-TRENNBLATT-1“ nie ändern** (dieselbe
  Kennung wie die Familienakte), Aufschrift „Workflow PDF“.
- `assets/stapel.js` (`WFP.Stapel`, Nähte über `init()`): eigene DB **`WorkflohPDFStapel1`** (Fächer `seiten`, `stapel`; jede gelesene
  Seite sofort gemerkt → Fortsetzen an der letzten Stelle). Original bleibt; Teile tragen `d.stapelVon`, das Original `d.stapel.teile`
  („↩ Zurückholen“ an der Karte). Ein Stapel = ein Brief → das Dokument selbst wird eingeordnet (`d.stapelGeprueft`). Termine:
  Workflow PDF hat **keinen Kalender** → `d.termine`, sichtbar im Einordnen, im Ergebnis und an der Karte. Lesbare Kopie ab Werk aus,
  `showDirectoryPicker`, ohne (Android) eine ZIP; Hinweis „gewöhnliche PDF-Dateien, jeder mit Zugriff auf den Ordner kann sie lesen“ (seit 1.2.21, vorher „nicht verschlüsselt“). Briefkopf am Teil mit `hand: true`.
- Version **1.2.0**, Cache **v117**, `app.js?v=80`, `sprache-texte.js?v=54`. Proben: `tests/herkunft.mjs` (vorn in `npm test`),
  `tests/lesekern.mjs`, `tests/stapel.mjs` (B Ablauf, C Masse 120 Seiten + 31 PDFs; `NUR_TEIL=B|C`) · `node tests/gegenprobe_stapel.mjs`
  (17 Fälle, `NUR_ANKER=1`, `NUR_FALL`).
- ⚠ Nicht gemessen: Tablet, echte Scanner-Stapel, Speicher bei 100+ gescannten Seiten (nur digitale Masse gemessen), „Genau“ auf echten Seiten.

## ⓘ Erklärtexte hinter dem Info-Knopf (Klaus 2026-11-28)

„Kleine Erklärtexte hinter einem Info-Button. Die nehmen zu viel Platz weg da oben.“ Unter der Suche stehen nur noch Knöpfe:
- **Bildbeschreibung:** die Hilfe (`#bildHilfe`) ist anfangs **zu**; „Modell auf dem Gerät, einmal laden“ neben „Fotos beschreiben
  lassen“ ist weg (steht in der Hilfe). ⚠ Tafel-Evolution, benannt: seit Sitzung 4 war sie „anfangs offen und gemerkt“.
- **Suche nach Bedeutung:** „findet auch Dokumente, in denen andere Wörter stehen“ steht hinter ⓘ (`[data-bed-hilfe]`, `#bedHilfe`).
- Gemerkt je Stelle in `localStorage` `wfpdf_hilfe_v2` (`{bild, bed}`) — neuer Schlüssel, damit niemand die alte Vorgabe „offen“ behält.
- Die Pro-App blendet zusätzlich die Kurzzeile in „Überall suchen“ aus (`native/native.css`, der Kasten hat sein ⓘ).
- Version **1.1.11**, Cache **v116**, `app.js?v=79`, `bildbeschreibung.js?v=3`, `style.css?v=49`. Proben `bildbeschreibung.mjs` (55),
  `bedeutung.mjs` (84; ohne die Änderung rot). ⚠ `arbeit.mjs` B17 (Abbrechen beim Einordnen) war in diesem Behälter auch auf main rot.

## 🚩 Update-Fähnchen neben der Versionsnummer (Klaus 2026-11-13)

Steht eine neuere Fassung auf dem Server, erscheint **von selbst** neben „Version …“ im Fuß (`#updateFahne`) und in den
Einstellungen ein rotes Fähnchen „Update X.Y.Z“ (`[data-update-fahne]`). Ein Tipp geht den vorhandenen Weg (⟳ `#btnNeu`:
speichern, neu laden, Dokumente bleiben). Aktuelle Fassung, ohne Netz, Fehler oder falsch geformte Antwort: nichts, keine Meldung.
- Gefragt wird **`version.json`** neben der Seite (`{version, cache}`), kurz nach dem Start und beim Zurückholen, höchstens einmal je
  Stunde (`neueFassungPruefen`, `FASSUNG` in app.js). Verglichen wird die **Nummer des Vorrats** (`data-cache` ⟷ `cache`), gezeigt die Version.
- `sw.js` steigt bei `/version.json` aus, bevor der Vorrat greift; die Datei steht nicht in `SCHALE`.
- ⚠ **Wer `CACHE_VERSION` erhöht, zieht jetzt vier Stellen nach:** sw.js, Meta in index.html, package.json **und version.json** —
  `tests/version.mjs` hält alle gleich.
- In der Pro-App liegen index.html und version.json im selben Paket (gleich → kein Fähnchen aus dem Kern); die Hülle zeigt ihr eigenes.
- Version **1.1.10**, Cache **v115**, `app.js?v=78`, `style.css?v=48`, `sprache-texte.js?v=53` (2 neue Sätze je EN/RU/AR).
- Proben: `tests/version.mjs` (28 grün) · `node tests/gegenprobe_version.mjs` (9 neue Fälle `NUR_FALL="FAHNE:"`).
- ⚠ Nicht gemessen: am Tablet · mit echtem Worker und echter Auslieferung über Pages (GitHub Pages hält Dateien bis zu 10 Minuten
  im HTTP-Cache; gefragt wird deshalb mit `?t=…` und `cache: 'no-store'`) · die Pro-App hat den Kern noch nicht nachgezogen.

## ✏️ Felder: Schriftgröße, Feld wächst mit, Einrasten, eigene Feldarten · Erkennung lässt Belegtes aus · ⟳ ohne Verlust (Klaus 2026-11-03, erst PWA)

Klaus am Tablet (Pro-Version): mehrzeilige Felder umbrachen falsch, die Schrift passte sich nicht an und wurde abgeschnitten;
„Schriftgröße mit einer Zahl direkt hinter dem Eingabefeld“ · Feld passt sich an Schrift und Text an (Breite, Höhe, Enter = neue
Zeile) · „Parallel stehende Felder sollen sich automatisch ausrichten“ · Erkennung ohne KI soll Logos, Überschriften, Bilder mit
Text, schon ausgefüllte Felder, unterstrichenen Text und grau hinterlegte Hinweise **nicht** als Feld vorschlagen — außer einer
Beschriftung wie „Datum:“ ohne Text danach. **Erst nur hier (PWA)**, die Pro-Version zieht später über `upstream/` nach.
- **Schrift (pt)** (`#eigGr`, `.eig-gr`) direkt hinter „Inhalt“ im Bearbeiten-Fuß, für alle Textarten; `f.gr` = Punkt der Seite
  (4–72, halbe Schritte), leer = **auto**. Bildschirm: `schriftAnpassen` (app.js) setzt fest `gr × Seitenmaßstab`, sonst wie die
  PDF-Ausgabe höchstens 12 pt und so lange kleiner, bis nichts mehr übersteht (einzeilig Breite, mehrzeilig Höhe; `data-gr` fest|auto).
  Ausgabe: `export.js` `groesseFuer` (fest: genau `gr`, mehrzeilig umbrochen; passt es nicht, ein Hinweis), ausfüllbar `setFontSize(gr)`,
  `html-export.js` in cqw. Mehrzeilig: „Inhalt“ ist ein mehrzeiliges Eingabefeld, auf dem Blatt `overflow-wrap:anywhere`.
- **Feld wächst mit** (`feldAnText`, nur mit fester Zahl): Höhe = Zeilen × 1,18 × gr (wächst und schrumpft), Breite wächst bis zum
  längsten Text (nie schmaler als gesetzt, nie über den Seitenrand); gemessen in der Bildschirmschrift UND in Helvetica (die breitere),
  + 8 % Luft, 6 pt Rand. ⚠ CI-Befund (PR #142): zuerst nur in Helvetica gemessen — wo Helvetica fehlt, nahm der Browser eine schmalere
  Ersatzschrift, das Feld blieb 5 % zu schmal. `tests/feldschrift.mjs` fährt deshalb mit breiter Bildschirmschrift (DejaVu Sans). Beim Ausfüllen bei jedem Tippen.
- **Einrasten** (`ziehen`, `FANG_PX` 8): Kanten und Mitten der anderen Felder derselben Seite fangen beim Schieben und beim
  Größe-Ziehen, rote Hilfslinie (`.hilfslinie`); außerhalb des Fangbereichs bleibt das Feld frei. Kein festes Raster (benannt).
- **Eigene Feldarten** (Klaus: „neue … Kategorien … damit ich automatisch draufklicken kann"): im Bearbeiten-Fuß
  **★ Als Feldart merken** (`#eigVorlage` → `vorlageMerken`) merkt Art, Bezeichnung, Schrift, mehrzeilig, Größe **in pt** (passt auf
  jede Seitengröße) und Inhalt unter einem Namen in `EINST.feldVorlagen` (dieses Gerät, alle Dokumente; gleicher Name = ersetzen).
  In „Feld setzen" steht je Feldart ein Knopf **★ Name** (`[data-v]`, `S.platzieren = 'v:<id>'`, `vorlageSetzen`) und ✕ zum Löschen
  (`[data-v-weg]`, mit Frage; gesetzte Felder bleiben, sie tragen `f.vorlage`). Nicht in der Sicherung (Einstellungen reisen dort nicht mit, benannt).
- **Aktualisieren mitten in der Arbeit** (Klaus: „Aktualisierung der App während des Betriebes … ich fange schon an einzugeben"):
  ⟳ speicherte schon vorher; neu merkt es Dokument, Modus, Rollstelle und Zoom in `sessionStorage` (`wfpdf_weiter_v1`), und
  `weiterNachNeuladen` (Ende der Startkette) öffnet danach dasselbe Dokument an derselben Stelle mit der Meldung „Neu geladen
  (Fassung …). Deine Einträge sind gespeichert (zuletzt …)". **Notstand:** IndexedDB schreibt asynchron — beim Neuladen/Schließen
  innerhalb von ~0,35 s nach der letzten Änderung ging diese verloren (von `tests/feldschrift.mjs` gefunden, nicht vermutet). Jetzt legt
  `pagehide`/`visibilitychange` zusätzlich einen synchronen Schnappschuss der Felder in `localStorage` (`wfpdf_notstand_v1`);
  `notstandEinspielen` (Anfang der Startkette) spielt ihn ein, wenn er neuer ist, und löscht ihn; ein gelungenes Speichern löscht ihn auch.
  ⚠ Die PWA speichert **unverschlüsselt** in IndexedDB des Browsers (`WorkflohPDF1`); verschlüsselt ist nur die Sicherungsdatei.
  ⚠ Ein Schnappschuss über ~5 MB (viele Unterschriften als Bild) passt nicht in localStorage — dann bleibt nur das normale Speichern.
- **Umlaute im Namen** (Klaus: „Eröffnungsmail … mit O statt mit Ö"): Workflow PDF übernimmt den Dateinamen unverändert (auch beim
  Teilen, `X-Name` URI-kodiert) — die Umlaute nahm die **abgebende App** weg (nicht in dieser Sitzung geprüft: Pro-Hülle oder Mail-App).
  Abhilfe hier (`nameMitUmlauten` in `neuesDok`): zerlegte Umlaute werden zusammengesetzt (NFC); hat der Dateiname keine Umlaute und
  sieht er aus wie der Titel der PDF ohne Umlaute (ganz oder als Anfang, ≥ 6 Zeichen), gilt der Titel. Ohne Titel bleibt das „O“.
- **Erkennung** (`WFP.Erkennung.schonBelegt`, rein, in Node geprüft): ein offline gefundener Kandidat wird kein Feld, wenn in ihm
  Text der Textebene steht, der keine Beschriftung ist (endet nicht auf „:“), oder wenn mehr als `TINTE_MAX` 4 % seiner Fläche dunkel
  oder kräftig farbig gezeichnet ist (ohne Beschriftungen der Textebene; bei einer Linie ohne die Linie selbst). Gefiltert wird VOR
  der KI (sie wird nach Belegtem nicht gefragt) und noch einmal danach. Kästchen und von der KI benannte Felder bleiben unberührt.
  `window.__wfpdfBelegtWeg` zählt die Gründe (`text` · `bild`).
  ⚠ **Tafel-Evolution, benannt:** bis 1.1.8 wurde ein schon ausgefüllter Kasten ein Feld mit dem gedruckten Text als Wert und
  Deckfarbe („Max Muster“, `tests/e2e.mjs` 10). Jetzt wird er kein Feld; ein VORHANDENES leeres Feld liest seinen Inhalt weiter (13b).
  ⚠ `TINTE_MAX` 4 % und `FANG_PX` 8 sind gewählt, nicht an Klaus' Dokumenten gemessen. Scans ohne Textebene: eine gedruckte
  Beschriftung zählt dort als Tinte — ein kleiner Kasten mit langer Beschriftung kann wegfallen.
- Version **1.1.9**, Cache **v114**, `app.js?v=77`, `export.js?v=8`, `html-export.js?v=3`, `erkennung.js?v=6`, `style.css?v=47`,
  `sprache-texte.js?v=52` (19 neue Sätze je EN/RU/AR).
- Proben: `tests/feldschrift.mjs` (in `npm test`, **42 grün**; dazu eigene Feldart merken/setzen/Neuladen/löschen, ⟳ mitten im Tippen,
  sofortiges Neuladen nach dem Setzen; A `schonBelegt` an gestellten Bildern, B erfundenes Formular im Browser:
  Linie, unterstrichener Text, Überschrift im Rahmen, „Datum:“-Rahmen, Logo, grauer Hinweis, graue Fläche; Zahl 14/10, Wachsen,
  Enter, Ausfüllen, festes und ausfüllbares PDF, Einrasten) · `node tests/gegenprobe_feldschrift.mjs` (20 Fälle; `NUR_ANKER=1`,
  `NUR_FALL`). Erst **11 gefangen · 2 durchgerutscht**: Filter vor und nach der KI deckten einander (jetzt ein Fall für beide), die
  Hilfslinien verschwinden ohnehin beim Neuzeichnen (Fall entfernt, benannt). Beim Bau: das Logo der Probe war eine volle Fläche und
  gar kein Kandidat — die Zeile war blind, bis ein Rahmen mit farbigem Zeichen drinstand. `tests/e2e.mjs` angepasst (leere graue
  Fläche „Kennzeichen“, grauer Hinweis, „Auf der Beschriftung“ über „Kennzeichen“).
- ⚠ Am Tablet nicht gemessen; nicht an Klaus' Versicherungsformular; die Pro-Version hat es noch nicht.

## 🕸 Im Netz antworten (Klaus 2026-10-31, Punkt 5: „wie Workflow PDF Pro")

⚙️ Einstellungen → **„Im Netz antworten"** (`[data-netz-antworten]`, `assets/netz.js` = `WFPNetz`, Vorlage Workflow-PDF-Pro
`native/native-netz.js`, Regeln wie BookLedgerPro `src/sbkim/netz.js`/`ueberall.js`). **Ab Werk aus**; die Schalter wirken sofort
(nicht erst mit „Speichern"), gemerkt wird nur an/aus in `wfpdf_netz_v1`, nach dem Neuladen schaltet es sich wieder ein, sobald Mycel
und Sprachmodell da sind.
- **Ohne Ausschnitt:** Antwort und Vergleich nur mit dem Dateinamen (`Dokument · <Name>`, Vektor aus Modul 03, nur aus dem Namen). ⚠ Seit 1.2.22 nur im eigenen Netz, öffentlich gar nicht (oben).
- **Eigenes Netz** (Netz-Box im Mycel-Fenster; geprüft wird `SbkimRendezvous._meta.network === 'eigen'` — die PWA hat keinen
  Chefcode-Kasten) **und „Mit Ausschnitt"**: Abschnitte aus den gespeicherten Vektoren der Bedeutungssuche (Fach `vektoren`, nur
  lückenlose Blöcke), Anfang + immer die letzten 3 (Briefende), ≤ 60 je Dokument, ≤ 4000 gesamt, eine Zeile je Dokument, Ausschnitt um
  die Suchwörter, Zeile ≤ 200 Zeichen. Der Filter (`antwortFilter`, über `configure({ match })`) prüft bei **jeder** Frage, ob ein
  eigenes Netz steht, sonst antwortet er nichts.
- Korpus-Vektoren immer `Float32Array` (Modul 04 `validateCorpus`). Er wird bei jeder Frage neu gebaut — neue Dokumente sind ohne Aus/An
  dabei. ⚠ Seit 1.2.22 nicht mehr allgemein angemeldet (oben).
- Gelesen wird über `WFP.DB` (db.js, nur `all`); ohne db.js nur lesend und **ohne Versionsangabe** (Lehre V3 #34).
- Braucht das geladene Sprachmodell (Suche nach Bedeutung); ohne Modell sagt der Abschnitt das, und Einschalten meldet den Grund.
- Datenschutz: `impressum.html` Abschnitt 4f (Stand-Datum unverändert, `tests/schieber.mjs` pinnt es).
- Proben: `tests/netz.mjs` (in `npm test`, **28 grün**; echtes Modul 04 + echte db.js, Embedder und Modul 23 gestellt; B in der echten App)
  · `node tests/gegenprobe_netz.mjs` (6 Fälle: Float32Array weg · Filter nicht je Frage · Briefende fehlt · Korpus nicht live ·
  öffentlich mit Seitentext · Abschnitt fehlt) **6 gefangen · 0 · 0 · 0**. Zuerst war Fall 1 „durchgerutscht": Modul 04 warf, die Probe
  starb, statt zu melden — jetzt wird der Wurf eine eigene rote Zeile.
- Version **1.1.5**, Cache **v110**, `app.js?v=73`, `netz.js?v=1`, `sprache-texte.js?v=50` (17 neue Sätze je EN/RU/AR).
- ⚠ Nicht gemessen: echtes Relais, echtes Sprachmodell, Tablet; ob ein fremder Knoten die Antwort wirklich sieht.

## Briefkopf lesen und danach sortieren (Pro-Umbau 14, Sitzung D, Klaus 2026-10-31)

„Briefdatum, Absender, Empfänger, Kundennummer … danach sortieren“ · Nachtrag „ein Thema vorschlagen“. **Quelle des Bausteins ist dieses Repo**
(Klaus' Frage 3 im Plan): `assets/briefkopf.js` (`WFP.Briefkopf`, rein, ohne DOM, in Node geprüft) wird byte-1:1 nach Workflow PDF Pro (über
`upstream/`), in die WorkFlohs, BookLedgerPro, Private Brain Pro und die Familienakte kopiert — nur hier ändern.
- `lesen(zeilen, { mail, namen, themen })` liefert Briefdatum (beschriftet „Datum:“ oder „Ort, den …“; sonst nur, wenn im Kopf genau EIN Datum
  steht und die Zeile nicht nach Frist/Geburt/zahlbar klingt), Absender (Mail „Von“, „Absender:“, Rücksendezeile, sonst Kopf-/Fußzeile mit
  Rechtsform oder Behördenwort; „Postfach …“ ist nie ein Absender), Empfänger (Anschriftfeld vor „PLZ Ort“, Abgleich mit `namen`), Nummern
  (Kunden-, Rechnungs-, Auftrags-, Vertrags-, Versicherungsnummer, Aktenzeichen/Steuernummer, Unser/Ihr Zeichen; mit Ziffer, ≥ 3 Ziffern),
  Betreff, Wichtigkeit 0–3 (Zahlungsziel · Frist/Mahnung · letzte Mahnung/Kündigung/Inkasso) und Thema (die 18 Lebensbereiche der Familienakte,
  `lib/family-categories.ts` dort; Gleichstand → leer; eigene Liste über `themen`). Jede Angabe mit Fundstelle; unsicher → null, nie geraten.
  `zeilenAusSeiten` setzt den Seitentext der Bibliothek nach Lage zu Zeilen zusammen (Seite 1 und die letzte Seite).
- Klebstoff `assets/briefkopf-ansicht.js` (`WFP.BriefkopfAnsicht`, Nähte über `init()`): nach dem Seitentext (`textAblegen`) wird `d.briefkopf`
  am Dokument gemerkt (IndexedDB, wie das Dokument); **von Hand geändert** (`hand: true`) wird nie überschrieben, „Neu lesen“ nimmt das bewusst
  zurück. Sortieren → **„Briefdatum, Absender“** (`vergleich`: Briefdatum, sonst Eingangsdatum, neueste zuerst → Absender → Kundennummer →
  Wichtigkeit); fehlende Briefköpfe werden aus dem gemerkten Seitentext nachgezogen, je Dokument einmal je Sitzung. **Thema** als Filter im
  Sortieren-Kasten (`S.thema`, „ohne Thema“). An der Karte eine Zeile (`[data-briefkopf]`), ein Tipp öffnet „Briefkopf“ zum Ändern; im Editor
  der Knopf `#edBrief`. 23 neue Sätze je EN/RU/AR; Themen bleiben Deutsch (`data-kein-ue`).
- Version **1.1.6**, Cache **v111**, `app.js?v=74`, `sprache-texte.js?v=51`, `briefkopf.js?v=1`, `briefkopf-ansicht.js?v=1` (im Vorrat).
- Proben: `tests/briefkopf.mjs` (in `npm test`; Teil A erfundene Briefe: DIN 5008, Behörde, Mahnung, Arztbrief, Mail, Stücke in falscher
  Reihenfolge, ohne Kopf, Gleichstand, Datumsregeln, Sortieren — Teil B im Browser: drei erfundene PDFs einlesen, Briefkopf gemerkt, Sortieren,
  Kartenzeile, Thema-Filter, von Hand ändern bleibt nach dem Neuladen) **56 grün** · `node tests/gegenprobe_briefkopf.mjs` (14 Fälle, Wegwerf-Kopie;
  `NUR_ANKER=1`, `NUR_FALL`) **14 gefangen · 0 · 0 tote Anker**. Beim Bau: drei Wächter zuerst blind (Ort-den ohne zweites Datum, Stücke auf
  gleicher Höhe, „Buchungsnummer“ ist keine bekannte Nummer) — geschärft; ein echter Fund (Postfach als Absender) behoben.
- ⚠ Grenzen: Handschrift, schräge Scans (keine Textebene → nichts zu lesen, Texterkennung erst später), Briefe ohne Kopf, Absender ohne Rücksendezeile,
  Rechtsform und Behördenwort; Themenliste für Betriebe offen (Klaus fragen). Am Tablet nicht gemessen, nur erfundene Briefe.

## Pro-Umbau 5: nichts startet von selbst · Prüfen/Einordnen für die Auswahl · Strichgrafiken · nur Vorschaubilder (Klaus 2026-10-28)

Leitfaden der Pro-Apps § 3 und § 5 (`BookLedgerPro/docs/design/LEITFADEN-PRO-APPS-BEDIENUNG.md`), gilt für PWA UND Pro-App.
- **Nichts startet beim Öffnen.** `bedeutungStarten({ einordnen: false })` lädt beim Start nur das Modell (aus dem Vorrat) und die
  gespeicherten Vektoren — Suchen geht sofort, eingeordnet wird erst auf „Einordnen“. „Modell laden“ im Dialog ist selbst der Tipp
  und ordnet danach alle ein. `BED.frei` = „Einordnen“ lief in dieser Sitzung für alle → neue Dokumente ordnen sich mit ein (wie
  vorher); Abbrechen nimmt das zurück. Die **Bildbeschreibung** wartet nach dem Start (`B.zustand = 'wartet'`, Zeile „N Foto(s) noch
  nicht beschrieben.“ + **Beschreiben**, eine Frage mit Zahl und 256 MB); erst danach lädt das Bildmodell. ⚠ Tafel-Evolution, benannt:
  bis 1.1.3 ordnete der Kern beim Öffnen ein und lud das Bildmodell (1,2 GB Spitze) von selbst — die Pro-App bremste das von außen
  (`native-hintergrund.js`), das ist jetzt im Kern.
- **Arbeitsleiste über den Karten** (`#pruefAlle`, `pruefLeiste`): **▶ Prüfen** und **🧠 Einordnen** nebeneinander, farbig nur der
  nächste Schritt. Mit Auswahl (Kästchen, langer Druck) „Prüfen (N)“/„Einordnen (N)“ ohne Frage für genau die gewählten
  (`allePruefen(ids)`, `vektorenNachholen(nur)`), ohne Auswahl die Frage „Alle N …?“ (`pruefenKnopf`, `einordnenKnopf`). Einer zur
  Zeit, Datei für Datei, mit Stand und **■ Abbrechen** (Einordnen hält nach dem laufenden Block an, `BED.stopp`, Zeile „Angehalten.“).
- **Hintergrundaufgabe:** gibt es `window.ProHintergrund` (Baustein der Pro-Apps, Quelle Private Brain Pro), melden sich Prüfen
  („Prüfen läuft“), Einordnen („Einordnen läuft“) und Beschreiben („Bildbeschreibung läuft“) dort an — Stand je Dokument/Foto,
  „Abbrechen“ aus der Mitteilung wirkt wie der Knopf. Ohne den Baustein (PWA) läuft alles einfach so (`hgBeginnen`).
- **Strichgrafiken statt Emojis** (`assets/strich.js`, `WFP.Strich`): die App schreibt weiter ihre Texte mit Emoji, die Wörterbücher
  bleiben unverändert; ein Beobachter ersetzt im DOM jedes Bildzeichen durch `<svg class="ic-strich" data-strich="📷">` (24 × 24,
  Strich 1,75, `currentColor`, Stil wie `pb-icons.svg`; 59 Symbole für 66 Emojis, Tafel `STRICH`). Das Emoji steht als `<desc>` im svg — `textContent`
  bleibt gleich, sichtbar und vorgelesen wird nur der Text. In title/aria-label/placeholder/`<option>` fällt es weg, ein unbekanntes
  Bildzeichen ebenso. Unberührt: Eingaben, Namen (`[data-kein-ue]`), `[data-kein-strich]`, SBKIM-Fenster (byte-1:1 aus Sage; die Mycel-Pille
  trägt weiter „🌐“ — benannt). ⚠ **Reihenfolge:** `strich.js` steht VOR `sprache.js` (ihr Beobachter muss zuerst laufen).
  `sprache.js` liest ein Strich-svg als sein Emoji (Satz-Ebene, Schlüssel unverändert) und schlägt einen Text auch ohne Emoji nach
  (zu jedem Schlüssel mit Bildzeichen ein Zwilling ohne, Wert ebenfalls ohne); nach einem Neuaufbau ruft sie `WFP.Strich.ersetzen`
  sofort. Gilt für alle Flächen (Kopf, Start, Bibliothek, Editor, Einstellungen, Dialoge, Scanner) — `scanner.js` bleibt unverändert.
- **Flach:** Knöpfe 32 px (`.knopf`), klein 28 px, Kopf-Symbole 32 px ab 521 px (darunter die Handy-Maße 34/31 px), Start-Kacheln eine Zeile (32 px, ohne Schatten, Unterzeile
  weg, farbig nur „PDF oder Bild“). Am Ende von `style.css`.
- **Bibliothek lädt nur Vorschaubilder:** beim Öffnen liest sie nur das Fach `docs` (Name, Zahlen, `d.thumb` 260 px). Gemessen
  (`tests/arbeit.mjs` B11, IndexedDB und `pdfjsLib.getDocument` gezählt): 3 Dokumente → **0** Lesezugriffe auf `files`, **0** auf `texte`,
  **0** PDF geöffnet. Vorher öffnete `texteNachholen()` beim Laden jedes PDF ohne gemerkten Seitentext mit pdf.js und las `texte` ganz.
  Jetzt holt erst die Suche den Seitentext (`zeichneBibliothek`, B12: 1 Lesezugriff auf `texte`, 0 PDF); ein Dokument ohne Datei wird
  nicht bei jeder Suche neu versucht. ⚠ Sortieren nach **Dateigröße** liest weiter jede Datei einmal (Größe steht nicht am Dokument).
- Version **1.1.4**, Cache **v109**, `app.js?v=72`, `style.css?v=46`, `sprache.js?v=4`, `sprache-texte.js?v=49` (34 neue Sätze je EN/RU/AR),
  `bildbeschreibung.js?v=2`, `strich.js?v=1` (im Vorrat).
- Proben: `tests/arbeit.mjs` (in `npm test`, 40 grün; Modul 03, Bildmodell und `ProHintergrund` gestellt) · `node tests/gegenprobe_arbeit.mjs`
  (16 Fälle; `NUR_ANKER=1`, `NUR_FALL`). Angepasst: `eingang.mjs` (Frage vor „Prüfen“), `bedeutung.mjs` (nach dem Neuladen erst „Einordnen“),
  `suche.mjs` (Seitentext erst bei der Suche), `bildbeschreibung.mjs` (wartet auf „Beschreiben“); tote Anker in fünf Gegenproben nachgezogen
  (drei davon waren schon auf main tot: bedeutung „Dialog verschweigt“, suche „kein Text erfasst“, version 1.1.0/v105).
- **Befunde beim Bau:** (1) `pruefLeiste` verglich `innerHTML` mit dem gebauten Text — nach `strich.js` steht dort svg statt Emoji, also
  setzte sie bei jedem Aufruf neu (die Probe fand „nicht sichtbar/stabil“); jetzt Vergleich mit dem zuletzt gesetzten Text. (2) Ein
  `async`-Lauf, der sich selbst als `BED.einLauf` sucht, sieht sich im synchronen Teil noch nicht — die Leiste zeigte den Lauf nie;
  `await Promise.resolve()` zuerst (dieselbe TDZ-Lehre wie in der Bildbeschreibung). (3) `tests/sprache.mjs` las sofort nach dem
  Umschalten `innerText`: das Emoji stand noch als Text da — `sprache.js` wandelt jetzt im selben Takt. (4) Ein einzelnes eingelesenes
  PDF/Foto öffnet den Editor; Klicks in der Bibliothek trafen danach „nicht sichtbar“ — die Probe geht zurück (`zurBib`).
  (5) In der CI (andere Schrift) wurde „Workfloh PDF“ bei 320 px abgeschnitten: die neue Regel `.ikon{32px}` stand am Ende von
  `style.css` und überstimmte die gemessenen Handy-Maße (31 px bis 370 px) — sechs Knöpfe je 1 px, Gruppe 5 px breiter. Lokal grün,
  weil die Behälter-Schrift schmaler ist. Jetzt gelten 32 px erst ab 521 px; nachgemessen: Gruppe wieder 196 px wie auf main.
  (6) Gegenprobe `gegenprobe_arbeit.mjs`: **15 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** (vor Fall 16).
  (7) **Echter Fehler, in der CI gefunden** (`tests/bildbeschreibung.mjs`, „Die gewöhnliche Suche findet weiter das PDF → []“): seit die Suche
  den Seitentext erst nachholt, holte `texteNachholen()` ihn nach einem Neuladen aus dem Fach `texte`, zeichnete die Liste aber nur neu, wenn
  ein PDF FRISCH gelesen wurde — die erste Suche nach dem Neuladen blieb leer stehen, bis man weitertippte. Lokal war der Speicher schneller
  als die Probe, in der CI nicht. Jetzt zählt Text aus dem Speicher wie neu gelesen. Probe B12b (eigenes Fenster OHNE Bedeutungssuche — mit
  ihr zeichnet deren Antwort die Liste ohnehin neu; die Zeile war zweimal blind, bis das klar war); Gegenprobe-Fall 16 gefangen.
- ⚠ Am Tablet nicht gemessen; echtes Modell und echte Android-Mitteilung nicht (gestellt); Zeit des Einordnens bei 400 Seiten ungemessen.

## Bildbeschreibung (Sitzung 4 mit Private Brain Pro, Klaus 2026-10-26)

Klaus: „Die soll Workflow PDF Pro und Workflow PDF bekommen. Auch die Suche … Alle.“ Kurzer Name überall
**„Bildbeschreibung“**. Keine Emojis (Liniensymbole), flache Knöpfe, Hinweise ohne Kasten, ⓘ anfangs offen und gemerkt.
- `assets/bildbeschreibung.js` (`WFP.Bild`, Nähte über `init()` aus app.js: `S, EINST, einstSpeichern, DB, dialog, toast,
  neu, sprechen, micSprache`). Fünf Haken in `app.js`: Suche (`fields: … concat(bildFelder(d))`), Filter (`&& bildFilter(d)`),
  `kartenBinden` → `WFP.Bild.karten(g)`, `oeffneDok` → `WFP.Bild.editor(d)`, `ladeBibliothek` → `WFP.Bild.nachziehen()`.
- **Feld an jedem Foto** (Quelle `foto`/`zuschnitt`; Karte und Editor `#edBild`): eigene Worte tippen oder sprechen
  (`assets/sprechen.js`), am Dokument `d.bild = {eigen, modell, sig}`; die Wortsuche findet beide als Felder
  `__bild:eigen`/`__bild:modell` mit Fundzeile „Bildbeschreibung“ / „Bildbeschreibung vom Modell“. ⚠ Die Bedeutungssuche
  ordnet sie nicht ein (nur Seitentext und Felder).
- **Eine Zeile unter der Suche** (`#bildZeilen`): Schalter „Bildbeschreibung“ (`wfpdf_bildfilter_v1`, an = nur
  beschriebene Fotos, leere Liste sagt es mit „Schalter aus“), ⓘ (`wfpdf_hilfe_v1`), „Fotos beschreiben lassen“ →
  Dialog mit den **gemessenen** Zahlen (Pro-Lernlauf 40327837624, Chromium 156: 256 MB Download, 1,2 GB Arbeitsspeicher
  in der Spitze, rund 3 s je Foto, **nicht am Tablet**). Modell `Xenova/vit-gpt2-image-captioning` (Stand `215b4edc…`)
  mit transformers.js 2.17.2 aus jsDelivr (derselbe Vorrat `workfloh-pdf-modell-v1` wie die Bedeutungssuche), Modell
  erst von family-projekt.de, sonst Hugging Face, in `transformers-cache`. Beschrieben wird das Vorschaubild (260 px),
  Foto für Foto mit Balken, neue Fotos werden nachgezogen; `EINST.bild` merkt die Wahl. „Entfernen“ löscht nur die
  Einträge mit dem Modellnamen aus `transformers-cache`. ⚠ „Abbrechen“ stoppt Anzeige und Beschreiben, nicht den
  laufenden Abruf; was ganz da ist, bleibt. ⚠ Das echte Modell lief hier nicht (Netz gesperrt) – die Probe stellt
  `pipeline()`; ob das Modell auf family-projekt.de liegt, ist nicht geprüft. Das Modell schreibt Englisch.
- Version **1.1.3**, Cache **v108**, `app.js?v=71`, `style.css?v=45`, `sprache-texte.js?v=48` (34 neue Sätze DE/EN/RU/AR),
  `bildbeschreibung.js?v=1` im Vorrat; `impressum.html` Abschnitt 4d.
- Proben: `tests/bildbeschreibung.mjs` (in `npm test`, 50 grün) · `node tests/gegenprobe_bildbeschreibung.mjs` (14 Fälle,
  Wegwerf-Kopie; `NUR_ANKER=1`, `NUR_FALL="…"`): **14 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**.
  Beim Bau gefunden: ein TDZ-Fehler im Lauf (Kennung vor der Zuweisung gelesen, wenn das Modell schon da ist) – von der
  Probe, nicht vom Nachdenken. `tests/teilen.mjs` hat für den Mauszug 1100 px Höhe: mit der neuen Zeile lagen die
  Karten bei 900 px in der 60-px-Rollzone des Ziehens. ⚠ Am Tablet nicht gemessen. **Auf main seit 2026-10-26** (#134,
  Klaus' Wort), Pages liefert 1.1.3 aus; die Pro-App hat den Kern über `upstream/` nachgezogen (1.0.5, #26, kein App-Release).

## To-Do-Liste

Klaus' Prüf-Befunde für alle Workflow-Repos (Workflow-PDF · Mein-WorkFloh ·
Tomys-Hub/workfloh) stehen in **`docs/TODO.md`**. Sagt er „To-Do für Workflow",
wird dort eingetragen — abgearbeitet wird über Plan/Brief.

## Namen

In der Kopfleiste **Workfloh PDF** (mit h), in sachlichen Erklärungen
**Workflow PDF**. Maskottchen **W-Floh** (`icons/w-floh-*.png`, aus Klaus' Bild).

## Prüfen

```bash
npm install && npm test     # Syntax + Probe im echten Browser
```

## Was hier leicht kaputtgeht

- **Koordinaten:** Felder stehen in Prozent der ANGEZEIGTEN Seite. Der Export
  rechnet über die pdf.js-Viewport-Matrix je Seite (`doc.pages[i].t`) zurück —
  nur so stimmen gedrehte Seiten und verschobene CropBoxen. pdf-lib dreht
  Widget-Rechtecke selbst um ihren Anker; deshalb Anzeige-Breite/-Höhe und die
  linke untere Anzeige-Ecke übergeben. Die Probe prüft das an einer 90°-Seite.
- **pdf-lib:** `setFontSize` erst NACH `addToPage` (vorher kein /DA-Eintrag).
- **Schrift NIE als Teilmenge einbetten** (`subset: false`, Befund Klaus 2026-09-25):
  pdf-lib + fontkit verlor bei Noto Sans Buchstaben („An … e" statt „Anspruchsteller") —
  die Textebene stimmte, nur das Bild nicht. Kostet ~240 KB je PDF. `tests/schrift.mjs`
  misst die Tinte im gerenderten Bild (heil 0,74–0,79 · Teilmenge 0,11–0,35).
- **Cache-Bump:** `CACHE_VERSION` in `sw.js` erhöhen, wenn eine App-Datei sich ändert.
- **Lighthouse** (Klaus 2026-10-11, mobil 75): alle `<script>` mit `defer` — die Seite malt, bevor 630 KB JS
  da sind. pdf-lib steht NACH app.js (beim Start nicht gebraucht). Wer nicht Deutsch gewählt hat, bekommt
  `html[data-ue-wartet]` (Inline-Skript im Kopf, unsichtbar bis `sprache.js` übersetzt hat, spätestens 4 s) —
  kein deutsches Aufblitzen. Floh als `w-floh-120.webp` (7 KB statt 29 KB, PNG als Rückfall). Lokal gemessen
  (ohne gzip): FCP 3,1–11,5 s → 0,9 s; LCP bleibt (der Leer-Satz kommt aus app.js, wartet also auf alle
  Skripte). Cache-TTL 10 Min. setzt GitHub Pages, nicht änderbar — der Service-Worker deckt Wiederbesuche.
- **DB-Name `WorkflohPDF1` nie ändern** — github.io ist eine geteilte Adresse.
- **Manifest-`id` ist `/Workflow-PDF/`, nie `./`** (Klaus 2026-10-18, chrome://webapks): Chrome löst `id` gegen den
  URSPRUNG auf — `./` wird zu `https://lausiklauskn-png.github.io/`, für jede App dort gleich. Chrome hielt dann zehn
  Apps für eine („bereits installiert", danach „App konnte nicht geöffnet werden"). `tests/manifest-id.mjs` rechnet wie
  Chrome. Eine schon installierte Kopie muss einmal deinstalliert und neu installiert werden. Cache v101.
- **Resize nur bei Breitenänderung neu zeichnen.** Die Bildschirmtastatur macht das
  Fenster niedriger; ein Neuzeichnen warf das Feld weg, in das getippt wurde
  (Befund Klaus 2026-09-25). Die Probe prüft es.
- **Kasten um Felder ist kein Feld** (Klaus 2026-09-26, Beispiel „Nur von der Behörde auszufüllen"):
  ein Rahmen mit zwei oder mehr erkannten Feldern darin fällt weg (`linienErkennung`). Sonst las
  `inhaltUebernehmen` seine Beschriftungen als Inhalt und legte sie doppelt über die echten Felder.
  Gedruckter Text, der auf „:" endet (auch „Aktenzeichen: ____"), und ein einzelner Buchstabe
  (Wappen, Logo) werden nie als Eintrag übernommen. `tests/beispiele.mjs` misst es am Beispiel.
- **Erkennung:** Linien, Rahmen, Kästchen UND hellgraue Flächen (`flaechen()`).
  Die KI bekommt die Offline-Kandidaten nummeriert ins Bild gezeichnet und
  benennt sie — ihre eigenen Koordinaten sind ungenau („alle auf einem Haufen").
- **Speichern:** laufend in IndexedDB, sofort bei `visibilitychange`/`pagehide`;
  💾 legt eine Arbeitsstand-Datei (`*.workfloh.json`, PDF + Felder) aufs Gerät.
- **KI ist BYOK und freiwillig**, Standard Mistral (EU). Ohne Bestätigung geht
  nichts ins Netz.

## 📷 Scannen · Foto → PDF (Klaus 2026-09-26)

„Ein umfangreiches PDF-Scan-Tool … aus Foto PDF scannen." Knopf **📷 Scannen** in der
Bibliothek; dasselbe Werkzeug öffnen „📷 Brief fotografieren" (Übersetzen) und „Seiten
fotografieren" (an ein Dokument anhängen). Der alte Aufnahme-Dialog ist weg.

- **Ablauf je Seite:** Foto → Blatt finden → Ecken prüfen/ziehen (Lupe) → gerade ziehen
  (A4 · US Letter · wie das Blatt) → drehen → Filter (Original · Farbe · Graustufen ·
  Dokument · Schwarzweiß), Helligkeit, Kontrast → Texterkennung, Zeilen ändern →
  PDF (auf Wunsch durchsuchbar) · Teilen · Herunterladen · Bilder als ZIP. Ohne KI, ohne Netz.
- `assets/scan-bild.js`: die Rechnung, ohne DOM, in Node geprüft. `assets/scanner.js`: die
  Oberfläche (`WFP.Scanner`), Vollbild über der App (z-index 55, Dialoge 60 liegen darüber).
- **Blatt finden = drei Meinungen** (`entscheiden`): Scanic-Modell (ML), Scanic-Kanten,
  `blatt.js`. „Sicher" nur, wenn das Modell mit einem der anderen auf ≤ 4 % der Diagonale
  übereinstimmt (ohne Modell: Blatt + Kanten). Sonst **„bitte prüfen"** — nie still
  schneiden. „Fertig" fragt, solange eine Seite ungeprüft ist.
- **Gemessen an 17 Testfotos** (`tests/scan-fotos/`, Ecken aus Scanics `ground-truth.json`):
  blatt.js allein 10 richtig, aber **3 sicher und 11–27 % daneben**; Scanic-Modell 14 richtig.
  Die Entscheidung: **12 sicher und richtig · 5 zum Prüfen · 0 sicher und falsch.**
  ⚠ Die Ecken dort hat Scanic mit seinem Modell vorbelegt und von Hand nachgezogen — das
  Modell wird an Daten gemessen, die es mit erzeugt hat. Ein Tablet-Foto ist nicht gemessen.
- `vendor/scanic/` ist **unverändert aus npm** (scanic 1.6.0, scanic-ml 0.2.0, siehe
  THIRD_PARTY.md). Das Modell braucht `ml: { assetBaseUrl }` auf `vendor/scanic/` — ohne
  das holt es sich die Dateien von jsDelivr. Nicht im Installations-Vorrat (3,5 MB), der
  Worker legt es beim ersten Scannen ab. `.mjs` muss als JavaScript ausgeliefert werden
  (die Proben-Server tun das seitdem).
- **Filter sind eigene Arbeit:** Papier-Helligkeit je Block (90. Perzentil), geglättet, dann
  herausgerechnet — Schatten verschwinden, statt nur heller zu werden.
- **Text ändern** geht auf dem BILD: Tesseract (DE/EN/RU, auf dem Gerät) liefert Zeilen;
  eine geänderte Zeile wird in Papierfarbe überdeckt und in Schriftfarbe neu geschrieben
  (`textFarben`). Die Textebene des durchsuchbaren PDFs trägt den geänderten Text
  (unsichtbar, Noto ganz eingebettet, falls nötig). Ecken, Drehen oder Format ändern
  verwirft die Erkennung.
- **Zeilen an der Grundlinie, nicht am Rahmen** (Klaus 2026-09-27, Bienenstich-Foto: „150 q
  Butter", abgeschnittene Zeilen, „die Textrahmen sind nicht stimmig"). Bei einem schrägen Foto
  ist der Rahmen einer Zeile höher als ihre Schrift; wer ihn überdeckt, löscht die Nachbarzeile.
  Gespeichert wird je Zeile `base` (Grundlinie samt Neigung) und `rh`/`desc` (Tesseract
  `rowAttributes`); `zeilenLage`/`zeilenBand` in scan-bild.js rechnen daraus das Schriftband.
  **Erst alle Deckflächen, dann alle Texte** — sonst frisst das Band der nächsten Zeile die
  Unterlängen. Deckfarbe als Verlauf, links und rechts an der Zeile gemessen; Papier = 45.–85.
  Perzentil, nicht das hellste. Schrift 1,1 × rowHeight (kalibriert an Arial: 40 px → 38),
  Zeilen ±30 % um den Median bekommen dieselbe Größe.
- **Kopie neben Original** (Klaus 2026-09-27: „eine Kopie neu aufbauen … zwei nebeneinander
  … vergleichen"): „📄 Kopie neben Original" setzt die erkannten Zeilen gerade auf ein weißes
  Blatt; Ansicht Original · Nebeneinander · Kopie; dieselbe Zeile leuchtet in beiden; unsichere
  Zeilen (< 70 %) gelb. „Ins PDF kommt: Original (Foto) / Kopie (sauberer Text)" je Seite
  (`s.ausgabe`) — die Kopie geht als ECHTER Text ins PDF, ohne Bild. Stimmt sie nicht: „🔍 Genauer
  erkennen (300 dpi)" oder „📷 Seite neu fotografieren" (ersetzt DIESE Seite, `ST.ersetze`).
  Bilder, Stempel und Handschrift kommen nicht in die Kopie — das steht in der App.
- **Zeilen einstellen** (Klaus: „linksbündig oder rechtsbündig oder kleiner, größer gezogen"):
  im Zeilen-Dialog Ausrichtung und Größe (40–300 %), in der Kopie ziehen = verschieben
  (`s.stil[i] = {ausr, gr, dx, dy}`, Versatz in Anteilen der Seite). Mit eigener Größe wird nicht
  mehr automatisch verkleinert.
- **🎨 Mit ChatGPT übersetzen — ein Knopf hin, ein Knopf zurück** (Klaus 2026-09-27: „Es ging nur um
  einen Prompt, der automatisch eingefügt wird … Mach's nicht zu kompliziert"). In der Gruppe „Text":
  Sprache wählen · **🎨 Mit ChatGPT übersetzen** teilt Seitenbild + Auftrag in EINEM Tipp (Web-Share,
  Auftrag zusätzlich in der Zwischenablage; ohne Teilen: Bild speichern + chatgpt.com öffnen) ·
  **📥 Ergebnis zurückholen** legt das fertige Bild als neue Seite HINTER die aktuelle (Original bleibt).
  Kein Dialog. Der Auftrag (`bildAuftrag`, `BILD_SPRACHEN` in scan-bild.js) ist ein Satz, wie Klaus ihn
  selbst in ChatGPT gesprochen hat: „Extrahiere den Text aus diesem Bild, übersetze ihn auf <Sprache> und
  füge ihn an derselben Stelle wieder in das Originalbild ein. Gib mir das fertige Bild zurück."
  Das Seitenbild wird vorab gebaut (`kiBildBauen`, `s._kiBild`) — Teilen braucht einen frischen Tipp.
  Das zurückgeholte Bild IST die Seite: ganzes Bild, Filter „Original", kein Blatt-Suchen (`s.kiBild`).
  Der frühere Weg über eine Textliste (JSON, Abgleich mit der Erkennung auf dem Gerät, PR #45) ist
  **wieder entfernt**: ChatGPT antwortete damit mit Text statt mit einem Bild (Klaus' Bildschirmfoto),
  und es waren zu viele Schritte. Klaus hat den kurzen Auftrag direkt in ChatGPT an seinem Hotel-Aushang
  (DE → RU) gezeigt; über die App ist er nicht mit einer echten ChatGPT-Antwort gemessen.
  ⚠ ChatGPT malt das Bild neu — Zahlen und Namen können sich ändern.
  **Qualität** (Klaus 2026-09-27: „Sehr schlechte Textqualität. Höhere Auflösung wäre besser."): der Auftrag
  verlangt zusätzlich schärfere Schrift, weniger Unschärfe/Rauschen und hohe Auflösung · das Bild geht mit
  300 dpi hinaus (`KI_DPI`, vorher 200) · das zurückgeholte Bild kommt in SEINER Auflösung ins PDF
  (`eigeneDpi`, höchstens 300 dpi, JPEG 0,92), nicht auf die Qualitätsstufe (150 dpi) heruntergerechnet.
  Wie scharf ChatGPT zurückliefert, entscheidet ChatGPT — nicht gemessen.
- **Herunterladen legt auch ab** (Klaus 2026-09-27: „dann lädt er es nicht in das PWA Workflow PDF … Ich muss
  erst wieder eine Datei importieren"). Beim Scannen aus der Bibliothek legen „⬇ PDF herunterladen", „📤 Teilen"
  und „✓ PDF erstellen" das PDF IMMER auch in der Bibliothek ab (aktueller Ordner; `opt.ablegen` in app.js,
  beim Übersetzen/Anhängen nicht). Ein zweites Ablegen ersetzt DASSELBE Dokument (`ST.abgelegt`, `dokErsetzen`
  behält Kennung, Ordner, Anlagedatum) — kein Doppel. „PDF erstellen" öffnet es danach. ZIP legt nichts ab.
- **🎭 Textmaske (PNG, durchsichtig):** die Kopie ohne weißen Grund (`kopieRechnen(s, dpi, true)`),
  zum Auflegen auf einen neuen Hintergrund in einem Bildprogramm. Erscheint, sobald Text erkannt ist.
- **Lupe beim Ecken-Ziehen** (Klaus 2026-09-27: „nur der Punkt, sodass man den Rest noch sehen kann"):
  ein Fünftel der kürzeren Bildseite, 56–84 px, schräg ÜBER dem Punkt (der Finger liegt darunter),
  deckt ihn nie. Vorher war sie so groß wie das ganze Bild (gemessen 431×574 bei 431×574): die
  Regel `.scan-bild canvas{width:100%}` schlug `.scan-lupe{width:120px}` — die Regel heißt deshalb
  `.scan-bild canvas.scan-lupe`, und das Maß steht zusätzlich inline (`lupeGroesse`, `lupeLage`).
- **Handy** (≤ 760 px, gemessen 360×740): das Foto bekam 156 px, und die oberen Ecken lagen unter
  der Kopfleiste (nicht greifbar). Jetzt 52 dvh für das Foto, das Scan-Fenster ROLLT, und das Bild
  hält 20 px Abstand für die halben Griffe (keine 200-px-Untergrenze mehr). Quer (740×360) bleibt
  das Foto klein — benannte Grenze.
- **Vollbild quer und Handy gleich in allen drei Apps** (Klaus 2026-09-27: „Zuschneiden und Ergebnis … nicht so schmal" ·
  „die Vollbildansicht nutzt den Platz für das Bild nicht optimal aus"): ab 761 px quer steht das Foto links über die
  ganze Höhe, Werkzeug · Seiten · Fuß rechts in einer Spalte (360 px), die rollt; gemessen bei 1000 × 540: Bühne
  151 → 482 px. Das Foto im Zuschneiden wird nicht mehr bei 100 % gedeckelt (kleine Fotos füllen die Bühne). Am Handy
  Reiter ≤ 30 px, Befund einzeilig mit Nachsatz (≤ 48 px). Dieselben Blöcke stehen in `assets/wfpdf/scanner.css`
  beider WorkFlohs; dort heißt Rot `--scan-rot`, weil tomy-ui `--rot` per `@property` als Winkel anmeldet (in Tomys
  war der gewählte Reiter durchsichtig). ⚠ Dass ein KLEINES Foto größer gezeigt wird, misst keine Probe — die
  Testfotos sind groß.
- **Scanner-Kopf einzeilig, keine Erklärtexte** (Klaus 2026-09-27): Schließen ist nur ein ✕ (`aria-label="Schließen"`), Titel und „1 Seite" in einer Zeile (Kopf 68 → 51 px am Handy); Zuschneiden/Ergebnis auf JEDER Breite 28 px hoch, einzeilig. Kein Text „Ecken von Hand gesetzt" (die Marke `data-befund="hand"` bleibt, unsichtbar) und kein Satz zu roten Punkten und Lupe. Wird das Fenster größer gezogen (DeX, Vollbild), zeichnet ein ResizeObserver die Bühne neu — das Foto füllt sie wieder (vorher blieb es klein).
- **Seitengröße** (Klaus 2026-09-27): Automatisch (Vorgabe) · Original (wie das Blatt) · A4 · A5 · A6 · US Letter.
  Automatisch: Verhältnis ± 8 % um √2 (`AUTO_TOLERANZ`) → A4, sonst Original — und es SAGT, was es gewählt hat
  (`data-format-ist`). A4, A5, A6 haben dasselbe Verhältnis; welche Größe das Papier hatte, zeigt ein Foto nicht.
  `seitenMass` gibt `format` (das tatsächlich genommene) mit zurück.
- **Die WorkFlohs tragen scanner.js und scan-bild.js byte-1:1** (seit 2026-09-27, per SHA gepinnt in
  `Mein-WorkFloh/scripts/wfpdf_kanon.mjs` und `Tomys-Hub/tests/wfpdf_kanon.mjs`) — nur hier ändern, dann dort neu
  kopieren und die Pins nachziehen. Dafür sind die Pfade einstellbar (`WFP.Scanner.pfade({vendor, scanic, ocr})`
  oder `opt.pfade`) und der Ablageort benennbar (`opt.ort`, `opt.ortKurz`; Vorgabe wörtlich wie vorher, damit
  die Sprach-Schlüssel gelten).
- **🔪 Schärfe und weiche Kanten** (Klaus 2026-10-06: „die Texte müssen wenigstens lesbar sein, nicht so
  ausgefranst wie jetzt"). Regler `data-schaerfe` (0–100, Vorgabe 40, `s.schaerfe`) im Ergebnis, in jedem Filter:
  Unscharf-Maskieren (`schaerfen` in scan-bild.js, Radius 1, ab 1300 px Breite 2). Schwarzweiß schaltet nicht mehr
  hart bei 0,8, sondern weich zwischen `SW_VON` 0,74 und `SW_BIS` 0,86 — die Kante bekommt einen Zwischenton statt
  einer Treppe. Die Vorschau rechnet so fein wie der Schirm (`vorschauDpi`, 80–150 dpi statt fest 80). „Für alle
  Seiten" nimmt die Schärfe mit. Gemessen an einem blassen Strich, Schärfe 0 / 40 / 80: Dokument Kern 90 / 52 / 22 ·
  Schwarzweiß Rand 114 / 59 / 17 · Graustufen 177 / 162 / 147; kräftige Schrift ändert sich kaum. ⚠ Bei Schärfe 90
  weichen nach einer geänderten OCR-Zeile wenige Pixel außerhalb des Zeilenkastens ab (die Probe misst bei 40).
  ⚠ Am Tablet nicht gemessen, auch nicht an Klaus' echtem Formular. Gegenprobe `NUR_FALL="SCHAERFE:"` (6 Fälle).
  Cache v77.
- Fotos werden auf ≤ 2400 px lange Kante verkleinert, nie abgewiesen. Einstellungen
  (Filter, Format, Qualität, durchsuchbar, Sprache) in `localStorage` `wfpdf_scan_v1`.
- Proben: `tests/scan.mjs` (in `npm test`, A Rechnung · B 17 Fotos · C ganzer Weg mit echtem
  Tesseract) · `node tests/gegenprobe_scan.mjs` (50 Fälle, Wegwerf-Kopie; `NUR_ANKER=1`, `NUR_FALL="BILD:"` für den ChatGPT-Weg, `NUR_FALL="ABLAGE:"` fürs Ablegen, `LUPE:`/`HANDY:` für Lupe und Handy-Platz).
  Gemessen am 2026-09-26: `scan.mjs` 58 grün · Gegenprobe erst **20 gefangen · 1 blind ·
  1 aus falschem Grund**. Blind war „Umordnen": die zweite Seite erbte den gemerkten Filter,
  also sahen beide Seiten gleich aus — gemessen wird jetzt der Dateiname je Seite. Falsch war
  eine Sabotage (`a || (b) ? c : d` bindet anders als gedacht). Beide danach nachgefahren:
  gefangen, jede rote Zeile mit ihrem Namen.
  **Nach „Kopie neben Original" (2026-09-26):** `scan.mjs` 70 grün (D: Kopie, Grundlinie,
  Unterlängen, Ausrichtung, Ziehen, PDF aus der Kopie, neu fotografieren) · Gegenprobe 30 Fälle:
  erst **28 gefangen · 2 aus falschem Grund** — die Probe WARTETE auf das, was die Sabotage wegnahm
  (Kopie-Tafel 180 s, „Neu.png an Stelle 1" 60 s), und starb am Zeitablauf. Jetzt wird erst auf
  die Erkennung gewartet und das Fehlende gemeldet; beide Fälle nachgefahren: gefangen.
  **Nach „Text mit ChatGPT“ (2026-09-27):** `scan.mjs` 94 grün (A2: Auftrag, Antwort lesen, Abgleich;
  D: Knopf, Dialog, Übernehmen mit echter Erkennung, Textmaske) · 10 neue Fälle (`KI:`) 10 gefangen.
  **Nach „Ein Knopf zu ChatGPT“ (2026-09-27, Textlisten-Weg entfernt):** `scan.mjs` 81 grün · Gegenprobe
  `BILD:` erst **6 gefangen · 1 durchgerutscht** — „Ergebnis landet am Ende statt dahinter“ war blind, weil es
  nur EINE Seite gab (Ende = dahinter). Jetzt steht eine zweite Seite dahinter; danach **7 gefangen · 0 durch**.
- ⚠ **Nicht gemessen:** echte Handy-Kamera, Modell auf dem Tablet (Zeit, Speicher),
  Qualität der Texterkennung auf echten Briefen. Die Bildschirmfotos im Handbuch zeigen noch
  den alten Aufnahme-Dialog (`node tools/handbuch-bauen.mjs` baut sie neu).

## 📱 Handy: flache Knöpfe, kleinerer Griff (Klaus 2026-09-27)

„Die Button in der Handyansicht zu fett … flacher, etwas kleiner, so dass mehr Fläche bleibt für die Ansicht des
Bildes. Das ist wichtiger." · „Rote Punkte … um 20 % verkleinert, aber nicht mehr."
- Block am ENDE von `assets/style.css` (überstimmt die älteren Handy-Regeln): Knöpfe im Bearbeiten-Fenster 30 px
  statt 36–40 px, Suchzeile und Fuß flacher. Gemessen bei 380 × 800: Blatt **53 % → 61 %** des Schirms
  (360 × 740: 345 → 411 px).
- Griff `.feld .griff` 16 → 13 px; `::after` (inset −9 px) hält die Greiffläche groß.
- Scanner (≤ 760 px): Bild 52 → 60 % der Höhe, Knöpfe und Chips flacher. ⚠ **Ohne Wächter** — eine Sabotage daran
  fängt keine Probe (von Hand nachgestellt).
- **Start-Kacheln zwischen Handy und Bildschirm** (Klaus 2026-09-27: „fast Original Handyformat … zu schmal"): mit
  `auto-fit(220 px)` standen sie bei 641–999 px in 3 schmalen Spalten (bei 720 px je 224 px), die vierte allein darunter.
  Jetzt: bis 760 px untereinander, bis 1199 px zwei nebeneinander (2 × 2), ab 1200 px vier. `tests/schieber.mjs`
  misst 720 · 820 · 1000 px.
- **Start-Kacheln am Handy** (≤ 760 px, Klaus 2026-09-27): untereinander, je eine Zeile, höchstens 40 px wie die Scanner-Knöpfe, Unterzeile ausgeblendet (per CSS — der Sprach-Schlüssel mit `<br><small>` bleibt heil). Dasselbe Maß gilt in beiden WorkFlohs für die Blatt-Knöpfe (≤ 36 px).
- `tests/schieber.mjs` misst Blatt (> 58 %), Knopfhöhe (≤ 32 px), Griff (12–14 px) und den Tipp daneben; von Hand
  gegengeprüft (Griff 16 px, 10 px, ohne `::after`, dicke Knöpfe, ganzer Block weg): jede Sabotage wirft ihre
  eigene rote Zeile. Die erste Schwelle „die Hälfte" war blind — ohne Änderung waren es schon 53 %.

## 🌐 Übersetzen (seit 2026-09-25)

Eigener Bereich (Knopf „🌐 Übersetzen …", Ordner mit `bereich:'uebersetzung'`,
Ergebnis-Ordner je Sprache, per Kennung verknüpft — Umbenennen bricht nichts).
Seite für Seite: Textblöcke aus der Textebene (Scans: Texterkennung auf dem
Gerät), Farbe gemessen, Block in Hintergrundfarbe abgedeckt, Übersetzung in
Textfarbe an dieselbe Stelle. Zwischenstand je Seite in IndexedDB
(`ue:<doc>:<von>-<nach>`), Fortsetzen nach Abbruch.

- `assets/uebersetzung.js` ist **host-neutral** und wird byte-1:1 in die WorkFlohs
  kopiert (`assets/wfpdf/`) — nur hier ändern, dann dort neu kopieren.
- **Kyrillisch** braucht fontkit + Noto Sans (`vendor/`), **ganz** eingebettet (`subset:false`, siehe oben).
- **Texterkennung** `vendor/tesseract/` (21 MB, nicht im Installations-Vorrat) —
  die WorkFlohs laden sie von hier (`/Workflow-PDF/vendor/`). **Nicht umbenennen.**
- Headless-Chromium hat **keinen** `Translator` (gemessen) — die Probe stellt ihn;
  am Gerät misst der Knopf „🔎 Messen" im Übersetzen-Dialog.
- Unter der Übersetzung bleibt der Originaltext im PDF (abgedeckt); die Gegenprobe
  übersetzt deshalb die gespeicherten Übersetzungen zurück, statt neu zu lesen.
- **Teilergebnis bei Abbruch** (Klaus 2026-09-25): `lauf()` wirft bei einem Fehler des
  Übersetzers (429/Kontingent, Netz) NICHT, sondern meldet `fehler` mit gespeichertem
  Stand. Ist mindestens eine Seite fertig, entsteht „[RU, Teil N von M]" (Rest im
  Original, `doc.teil`); der vollständige Lauf ersetzt es. Vorher stand das Übersetzte
  nur im Speicher und war nicht zu sehen.
- **🌐 Mit Chrome übersetzen** (Klaus 2026-09-25, `chromeUebersetzer`): Android-Chrome
  hat keine Translator-API, aber ⋮ → Übersetzen übersetzt echten Text. Die App stellt die
  Absätze einer Seite auf eine Fläche (`#wfp-chrome`, translate="yes"), wartet auf
  `translated-ltr` an <html>, liest je Absatz (`<font>`-Hülle oder geänderter Text).
  Die übrige App bekommt `translate="no"` (Marke `data-wfp-tr`), bis Chrome wieder das
  Original zeigt. Keine Gegenprobe. Headless gibt es Chromes Übersetzung nicht —
  `tests/chrome.mjs` stellt sie nach; am Tablet ist sie ungemessen.
- **🌐 In Chrome öffnen** (Klaus 2026-09-25): im installierten App-Fenster fehlt oft
  „Übersetzen", und die Adresse kennt kaum jemand. Knöpfe im Dialog und auf der Fläche
  (nur `display-mode: standalone`): In Chrome öffnen · Teilen · Adresse kopieren. Die Adresse
  trägt `?ue=<ids>&von&nach&weg=chrome`; `chromeTabRueckweg()` öffnet damit im Tab denselben
  Übersetzer wieder — das Ergebnis wird ein PDF, nicht die übersetzte App-Oberfläche.
  ⚠ **Auf Android springt die App NICHT nach Chrome — sie TEILT** (Klaus 2026-09-25, dreimal
  gemessen: jeder Sprung, auch „Chrome starten" ohne Adresse, blitzte nur weiß auf und kam in
  die App zurück; der Geltungsbereich ist `./`). Was trägt, hat Klaus gefunden: Teilen →
  Chrome. Der Knopf heißt dort **„🌐 Mit Browser öffnen zum Übersetzen"** und ruft
  `navigator.share` SOFORT aus dem Tipp (danach verweigert Android es); Anhalten und Speichern
  laufen, während das Teilen-Fenster offen ist. Der Hinweis sagt „Chrome wählen, kein anderes
  Übersetzungsprogramm". Selbst abgebrochen → nichts; Teilen verweigert → Adresse kopieren +
  Anleitung. Kein eigener „Teilen"-Knopf daneben, kein `intent:` mehr. Dass Chrome dieselben
  Dokumente sieht, hat Klaus am Tablet gezeigt.
  **Samsung DeX** (Klaus 2026-09-26): Chrome meldet dort Linux statt Android — `istAndroid()`
  war falsch, und „In Chrome öffnen" blitzte nur auf. Entschieden wird jetzt über
  `teilenWeg()`: Android ODER (App-Fenster UND `navigator.share`). Im Tab steht oben ein Band
  (`data-zurueckband`): zurück in der App ⟳ tippen, dann ist das Ergebnis dort (von Klaus
  am Tablet bestätigt).
  **Im App-Fenster auf Android öffnet „Mit Chrome übersetzen" die Fläche gar nicht erst**
  (Klaus 2026-09-25: „ich kann von da aus nur abbrechen") — dort gibt es ⋮ → „Übersetzen"
  nicht. Es geht sofort ins Teilen-Fenster. Auch der **Rückweg** („↩ Einträge ins
  Original") hat diesen Weg: Adresse `?rueck=<Übersetzung>&weg=chrome`, der Tab öffnet
  denselben Rückweg (`tests/behoerde.mjs` 4b).
- **Eine Übersetzung wird nie weiterübersetzt** (Klaus 2026-09-25, „[EN] [EN]" mit Russisch
  und Englisch auf einer Seite): unter der Übersetzung liegt der abgedeckte Originaltext — wer
  sie liest, bekommt beide Sprachen. `originalVon()` ersetzt im Übersetzen-Dialog jede gewählte
  Übersetzung durch ihr Original (`uebersetzung.quelle`) und SAGT das (`data-ersetzt`); „von"
  folgt der Sprache des Originals. Fehlt das Original, steht `data-ohneoriginal` da.
- **Chrome merkt sich die Zielsprache** und fragt nicht nach: wer vorher Russisch hatte, bekommt
  bei „Englisch" wieder Russisch. `falscheSchrift()` prüft die Schrift (kyrillisch ⟷ lateinisch)
  und übernimmt dann NICHTS, sondern nennt den Weg (⋮ → Übersetzen → Sprache umstellen).
  Seit 2026-09-26 für JEDE Schrift (Klaus stellte mitten im Lauf auf Paschtu um — arabische
  Schrift, im PDF nur Kästchen): die Zielschrift muss ≥ 40 % der Buchstaben tragen, sonst
  wird die gefundene Schrift genannt. Unter 20 Buchstaben wird nicht geurteilt.
  DE und EN sind darüber nicht zu unterscheiden — benannte Grenze.
- **Ergebnisse gehören zum Stamm-Ordner** (Klaus 2026-09-26, „Beispiele · ausgefüllt (aus EN) · RU"):
  `ergebnisOrdner()` geht über `stammOrdner()` die Kette `quelle` hinauf — wer die ausgefüllte
  Kopie weiter übersetzt, landet in „Beispiele · RU" neben „Beispiele · EN". Wer den
  Stamm-Ordner umbenennt, dem ziehen die abgeleiteten Namen nach, solange sie noch mit dem
  alten Namen beginnen (selbst umbenannte bleiben). Die große Kachel heißt
  „Importieren zum Übersetzen" (neue Datei), der Knopf über der Liste übersetzt Vorhandenes.
- **Aufbau auf der Seite** (Klaus 2026-09-25: „Textüberlagerung, Logos und Zahlen abgedeckt"),
  geprüft in `tests/layout.mjs` (erfundenes Formular, Stellvertreter +34 % länger):
  Stücke ohne Buchstaben/Ziffern und Absätze mit weniger als 2 Buchstaben (Logo „M",
  Kreis-Ziffern) werden nicht übersetzt · ein Zeichen links vor der Zeile (Kreis, Kästchen)
  beginnt einen neuen Absatz, der Rand eines Kastens nicht (`breite()` + `leereZeile()` im
  Seitenprüfer) · kurze erste Zeile in größerer Schrift = Kasten-Überschrift · abgedeckt
  wird nur über den Zeilen (`b[12]`), nicht das ganze Absatz-Rechteck · freier Platz rechts
  und unten (`b[10]`, `b[11]`) wird genutzt, BEVOR die Schrift kleiner wird · gleiche
  Originalgröße in derselben Spalte oder Ankreuz-Zeile bekommt dieselbe Größe (nicht unter
  70 % des Originals).
- **Beschriftungs-Spalten** (Klaus 2026-09-26, Fragebogen auf EN: „Postal code, / City: Email:"):
  eine Zeile, die auf „:" endet, beendet den Absatz, und ein Zeilenabstand über 1,6 Schrifthöhen
  auch — sonst wurden Beschriftungen neben ihren Feldern zu einem Absatz zusammengezogen und neu
  umbrochen, und die Überschrift verschmolz mit der ersten Beschriftung. Der Abstands-Riegel gilt
  NICHT für Texterkennung (`ocr`): dort ist `fh` das Buchstaben-Kästchen, der Scan-Absatz zerfiel.
  **Textfarbe** (`farben`): unter den Farben, die sich klar vom Grund abheben, die dunkelste mit
  mindestens 25 % der Häufigsten — die häufigste ist oft das Kantengrau, daher blasse Beschriftungen.
- **Bilder bleiben standardmäßig unberührt** (Klaus 2026-09-26, Fotos mit weißen Kästen
  „e.g. : \\", „IE |", „Paes fe" mitten im Bild): die Texterkennung las Kanten und Muster als
  Text. Text in Bildern auf Seiten MIT Textebene (`bildFlaechen`) wird nur noch gelesen, wenn
  im Übersetzen-Dialog **„Text in Bildern mitübersetzen"** gesetzt ist (`EINST.ueBilder`,
  `opt.ocr.bilder`, Vorgabe aus) — und dann mit strengerem Filter `bildZeileTaugt`
  (Sicherheit ≥ 70, keine Rahmen-Zeichen `\ | @ © = ~ …`, ≥ 70 % Buchstaben, ein Wort aus 5
  oder zwei aus 4 Buchstaben). Ganze Scan-Seiten liest die Texterkennung weiter wie bisher.
  Ein gespeicherter Zwischenstand mit Bild-Text (`bildText` je Seite; alte Stände ohne das Feld:
  Seite mit Textebene + `ocr`) wird ohne Haken neu gelesen. Proben: `tests/bilder.mjs` (echte
  Texterkennung an einem erfundenen „Foto" aus Kerben/Bögen — nur dieses Muster erzeugte
  Schein-Text; Gitter, Rippen, Rauschen nicht), `node tests/gegenprobe_bilder.mjs` (14 Fälle).
  Logos/Symbole (< 4 % der Seite, < 80×60 pt) werden ohnehin nie gelesen.
- **Buchstaben und Ziffern im Kreis (Ⓐ ① ❷) sind Symbole** (Klaus 2026-09-26, Werkstatt-Anleitung:
  „Ⓒ and body ground" kam als „C und Karosseriemasse" an, drei Listenzeilen verschmolzen, und
  „Voltage Between:" verschmolz mit dem Satz davor, wobei ein Wort verloren ging). Eine Zeile, die
  mit so einem Zeichen beginnt, ist ein eigener Absatz (`KREIS_ANFANG`); ein Stück, das nur aus dem
  Zeichen besteht, gehört zur Zeile (Ⓐ ist Kategorie „Symbol", nicht Buchstabe). Das Zeichen geht mit
  zum Übersetzer; fehlt es danach, setzt `kreisZurueck` das erste freistehende „A"/„1" wieder als
  Symbol (der Reihe nach, nie mitten in einem Wort). Im PDF zeichnet `pdfBauen` den Kreis selbst —
  **Noto Sans hat keine Kreis-Zeichen** (gemessen; DejaVu hat Ⓐ auch nicht, nur ①). Nach einem
  Satzende beginnt eine um mehr als 1,2 Schrifthöhen eingerückte Zeile einen neuen Absatz.
  Grenze: ein gewöhnliches „A" mit GEZEICHNETEM Kreis (Grafik statt Zeichen) wird nicht erkannt.
  Proben: `tests/kreis.mjs` (FreeSans, erfundenes Handbuch), `node tests/gegenprobe_kreis.mjs` (9 Fälle).
- **Große Dokumente in Teilen** (Klaus 2026-09-26, 384-Seiten-Handbuch brach nach 6 Seiten ab):
  ab 41 Seiten oder 8 MB zeigt der Übersetzen-Dialog einen Kasten mit der VORHER gerechneten
  Aufteilung (`teilPlan` in `uebersetzung.js`: Datei ÷ Seiten = KB je Seite, Ziel ≤ 8 MB je Teil
  minus 0,3 MB Schrift, gedeckelt auf 40 Seiten; jede Zeile der Rechnung steht da, „Seiten je
  Teil" frei wählbar). **Optional** — ganz übersetzen bleibt möglich. „✂️ Aufteilen" legt echte
  Teil-PDFs in „<Ordner> · Teile" (`teilVon` am Dokument, gleiche Grenzen → nichts doppelt);
  ihre Übersetzungen landen im selben „<Ordner> · RU". Zeit je Seite wird nach jedem Lauf
  gemerkt (`EINST.ueMsSeite`). Die Grenzen 8 MB / 40 Seiten sind gewählt, nicht gemessen.
- **„Other generic failures occurred"** ist der allgemeine Fehler von Chromes eingebautem
  Übersetzer, keine Speichermeldung. `browserUebersetzer` holt dann EINMAL einen neuen
  Übersetzer und versucht es noch einmal; scheitert es wieder oder ist der Absatz zu lang
  (`QuotaExceededError`), wird Satz für Satz übersetzt (`saetze`). 429/Kontingent und Abbruch
  werden nie wiederholt. Der Bericht nennt die Neustarts. Proben: `tests/teile.mjs`,
  `node tests/gegenprobe_teile.mjs` (14 Fälle).
- `npm run messen` misst 400 Seiten + 10 Scans (nicht Teil von `npm test`).
- **Behördenformular** (`tests/behoerde.mjs`): Felder kommen übersetzt mit
  (`quellFeld` → Feld im Original), Rückweg „↩ Einträge ins Original" legt eine
  KOPIE des Originals an (`ausgefuellt`). `zeichenNormal()` setzt zerlegte Umlaute
  zusammen — vor dem Übersetzen UND auf dessen Ausgabe (der Übersetzer kann sie
  zerlegt liefern). Kyrillische Feldwerte brauchen Noto im Export (`opt.schrift`);
  der /DR-Schlüssel ist `fontU.name`, weil pdf-lib ihn so in /DA schreibt.
- **`assets/blatt.js`** (byte-1:1 in die WorkFlohs): Blatt im Foto finden, auf A4
  entzerren. Unsicher → NICHT schneiden, ganzes Foto auf A4. `bilderZuPdf` nimmt
  `b.seite` als Seitengröße.

## 🗣 Sprache der App-Oberfläche (Klaus 2026-09-26)

Deutsch · English · Русский · العربية (rechts nach links), offline. Knopf „DE" oben und
⚙️ Einstellungen → „Sprache der App". Dort auch: Hinweise beim Zeigen (Tooltips) aus/an.
Die Wahl liegt in `localStorage` `wfpdf_sprache_v1`.

- `assets/sprache.js` übersetzt **auf der Seite**, nicht im Code: die App schreibt weiter
  Deutsch, ein MutationObserver schlägt jeden Text und title/placeholder/aria-label nach.
  Sätze mit `<b>`, `<span>`, `<br>` … sind **ein** Schlüssel (`Text <b>x</b>`), Werte als `{}`,
  in der Übersetzung `{1}`, `{2}` … Fehlt ein Eintrag, bleibt Deutsch stehen.
- `assets/sprache-texte.js`: die Wörterbücher. Neue Oberflächentexte brauchen dort einen
  Eintrag in **allen drei** Sprachen — `tests/sprache.mjs` läuft durch alle Dialoge und
  meldet jeden sichtbaren Text ohne Übersetzung.
- **Namen des Nutzers nie übersetzen:** Dokument-, Ordner- und Feldnamen stehen in
  `nm()` (`<span data-kein-ue>`); Felder, Eingaben und die Chrome-Fläche sind ausgenommen.
- **Auf Deutsch wird nichts neu als „Original" gemerkt** — sonst hält ein Element, dessen
  Kinder einzeln übersetzt waren, das Englische für Deutsch (Befund beim Bau, die Probe prüft
  es durch Neuladen).
- Die Dokument-Übersetzung (🌐) ist davon getrennt und kennt weiter DE ↔ RU ↔ EN.

## 🔎 Suche, Stufe 1 — Wortsuche mit Fundstelle (Klaus 2026-09-26)

Die Bibliothek sucht in **Name, Feldinhalten UND dem Text der Seiten** und sagt je Dokument,
woran sie es erkannt hat („Auf Seite 2 · …Bäckerei Müller…"). Aus der Suche geöffnet, ist die
Fundstelle auf der Seite gelb umrandet; **ein Tipp nimmt genau diese Markierung weg**. Ohne
Suche geöffnet: keine Markierung. Ohne Modell, ohne Netz.

- Die Rechnung steht in `assets/suche.js` (keine Oberfläche, kein Speicher, in Node prüfbar,
  später in die WorkFlohs kopierbar). Angeglichen wird auf BEIDEN Seiten: Umlaute gefaltet
  (ä/ae → a …), Satzzeichen und Leerzeichen weg („KD-4711" = „kd4711"), Daten als JJJJMMTT
  („3.9.2026" = „2026-09-03"; ohne Jahr passt jedes Jahr). Jedes Wort muss irgendwo stehen (UND).
- Der Seitentext liegt im Fach **`texte`** (DB-Version 2), getrennt von `docs` — die Bibliothek
  lädt die Docs bei jedem Öffnen, den Text braucht nur die Suche. Je Textstück Lage in Prozent
  der angezeigten Seite (wie die Felder). **`DB.putFile` und `DB.del('files')` werfen ihn weg**;
  `texteNachholen()` erfasst ihn neu, auch für Dokumente von vor der Suche. Solange er fehlt,
  sagt die Suche das („Seitentext wird noch erfasst").
- Gescannte Seiten ohne Textebene tragen nichts bei (Texterkennung: Stufe 4). Unter einer
  Übersetzung liegt der Originaltext abgedeckt — er ist mit findbar.
- **Ordner, Trefferzahlen, Suche im Dokument** (Klaus 2026-09-26): der Ordnername zählt als Fundstelle;
  ist ein Ordner gewählt, zeigt die Suche nur ihn („In allen Ordnern suchen" hebt es auf). Jede Karte und
  jeder Ordner-Knopf trägt eine kleine Trefferzahl (🔎n, `treffer` aus `sucheDok`: jede Stelle auf einer
  Seite einzeln). Im Editor: Suchfeld wie im PDF-Programm, alle Stellen markiert, „n / m", ▲▼ und die
  Lupe der Tastatur springen. Das Suchfeld der Bibliothek ist ein `<form>` — sonst tut die Lupe der
  Tablet-Tastatur nichts; Mikrofon (Chrome schickt die Aufnahme an Google, das steht im Titel).
  Titel/Texte hier NICHT mit `T()` setzen, das übernimmt die Sprachschicht — sonst meldet `sprache.mjs`
  die schon übersetzten Wörter als fehlend.
- **Plan danach** (Klaus' Wahl): Stufe 2 Bedeutungssuche (**gebaut 2026-09-26**, siehe unten) mit Modul 03/04 aus Sage (dasselbe
  Modell wie PWA Toolpoint), freiwillig einschaltbar, lernt aus den geöffneten Treffern ·
  Stufe 3 dieselbe Suche in den WorkFlohs — **Mein-WorkFloh und Tomys WorkFloh getrennt**, und
  **nur entsperrt** · Stufe 4 Scans und E-Mails.
- Proben: `tests/suche.mjs` (in `npm test`) · `node tests/gegenprobe_suche.mjs` (22 Fälle,
  Wegwerf-Kopie; zwei Riegel, die einander decken — Öffnen und Schließen leeren die
  Markierungen — nimmt EIN Fall zusammen weg).


## 🧠 Suche, Stufe 2 — nach Bedeutung (Klaus 2026-09-26)

„Semantische Suche, Embedding-Modell runterladen mit Ladebalken und Ladezustandsanzeige."
Unter dem Suchfeld steht eine Leiste mit **🧠 Suche nach Bedeutung einschalten**. Der Dialog
sagt VORHER, was aus dem Netz kommt (einmalig das Sprachmodell von jsDelivr + Hugging Face)
und dass die Dokumente das Gerät nicht verlassen. Erst „⬇️ Modell laden" holt etwas.
Die Leiste zeigt danach den Zustand (`data-bed-zustand`): **lädt** (Balken, Prozent, „x / y MB")
· **ordnet ein** („Dokumente werden eingeordnet: i von n") · **bereit** · **Fehler** (mit Grund
und „↻ Nochmal"). Die Wahl liegt in `EINST.bedeutung`; danach startet sie beim Öffnen von selbst.

- `vendor/sbkim/03_embedding.js` und `04_match.js` sind **byte-1:1 aus Sage** (`src/modules/`,
  Stand 4fe124d), in `tests/bedeutung.mjs` per SHA-256 gepinnt — dort pflegen, hier neu kopieren.
  Dasselbe Modell wie PWA Toolpoint (multilingual-e5-small). Geladen werden sie erst auf Knopfdruck.
- Die Rechnung steht in `assets/bedeutung.js` (Node-prüfbar, später in die WorkFlohs kopierbar).
  Seit Klaus' Befund (2026-09-26: zwei Wörter gut, ein Satz aus zehn Wörtern schwach) gilt:
  **Satzweise Abschnitte** (`STUECK_ZIEL` 120, `STUECK_MAX` 260 Zeichen; ein Abschnitt endet an
  einem Satzende, das letzte kurze Stück beginnt den nächsten mit = Überlappung) + ein Abschnitt aus
  Name und Feldern ohne Seite. **Kein Deckel mehr** — vorher 80 Abschnitte je Dokument, bei einem
  400-Seiten-Handbuch blieb der größte Teil uneingeordnet. Der Fingerabdruck trägt `ZERLEGUNG`
  (`z2`): alte 500-Zeichen-Vektoren werden von selbst neu eingeordnet.
  **Relatives Fenster**: gezeigt wird, was höchstens `ABSTAND` 0,04 hinter dem besten Dokument
  liegt, nie unter `NAEHE_MIN` 0,80, höchstens 12 — der rohe e5-Cosinus hat einen Boden um 0,83
  (Sage-Lehre), eine feste Schwelle unterscheidet darüber nichts. Liegt nichts über 0,80, stehen die
  3 nächsten als „schwach" da (`data-schwach`, graue Zahl). **Lange Fragen**: Suchwörter ab vier
  Buchstaben (ab zwei Stück) geben bis zu `WORT_BONUS` 0,05 auf die Rangfolge; die angezeigte Nähe
  bleibt die echte, die Fundstelle sagt „3 von 5 Suchwörtern".
  ⚠ 120 · 260 · 0,04 · 0,80 · 0,05 · 12 · 3 sind **gewählt, nicht an echten Dokumenten gemessen**.
- **Einordnen im Hintergrund**: Dokument für Dokument, Leiste „Wird eingeordnet: Name · Seite x von y",
  darunter „Dokument i von n · ≈ s je Seite · noch ≈ min" — erst nach 32 GEMESSENEN Abschnitten
  (`BED.msStueck`, gemerkt in `EINST.bedMsStueck`), vorher „Zeit je Seite wird gemessen …".
  **Suchen geht schon währenddessen** (`bedeutungSucht`), mit dem Hinweis, dass noch etwas dazukommt.
- Die Bedeutungs-Treffer stehen UNTER den Wort-Treffern („🧠 Nach Bedeutung ähnlich — ohne die
  gesuchten Wörter"); ein Wort-Treffer steht nie zweimal da. Aus so einer Karte geöffnet, wird der
  ähnlichste Abschnitt markiert (`.fund[data-art="bedeutung"]`).
- Vektoren liegen im Fach **`vektoren`** (DB-Version 3): ein Kopf `id` → {sig, n, fertig} und
  Blöcke `id#00000` zu je 64 Abschnitten (`VEK_BLOCK`). Gespeichert wird nach jedem vollen Block —
  nach einer Unterbrechung (Neuladen, App zu) geht es an derselben Stelle weiter; nur lückenlose
  Blöcke zählen. Unveränderter Fingerabdruck = aus dem Speicher, geändert = nur dieses Dokument neu.
  `DB.putFile`/`del('files')` werfen Kopf UND Blöcke weg (`DB.vektorenWeg`).
- Der Service-Worker legt transformers.js (jsDelivr, feste Fassung 2.17.2) in einen eigenen Vorrat
  `workfloh-pdf-modell-v1`; er und `transformers-cache` (das Modell) überleben ein neues CACHE_VERSION.
- ⚠ **Das echte Modell ist hier NICHT gelaufen.** Der Behälter erreicht jsDelivr und Hugging Face
  nicht (CONNECT 403). Die Probe ersetzt Modul 03 durch einen Stellvertreter mit derselben
  Oberfläche und denselben Fortschritts-Meldungen; Modul 04 ist echt. Ungemessen: die wirkliche
  Größe (Sage nennt ~30 MB), ob Fenster und Wort-Vorsprung bei e5 wirklich besser trennen, wie
  lange das Einordnen eines 400-Seiten-Handbuchs am Tablet dauert (die Leiste misst es), wie viel
  Speicher die Vektoren brauchen (geschätzt, nicht gemessen: einige MB je 400 Seiten), ob es offline
  weiterläuft.
- Noch nicht gebaut: „lernt aus den geöffneten Treffern" (Klaus' Plan), Stufe 3 (WorkFlohs).
- Proben: `tests/bedeutung.mjs` (in `npm test`) · `node tests/gegenprobe_bedeutung.mjs`
  (27 Fälle, Wegwerf-Kopie; `NUR_ANKER=1` nur die Anker). Die Handbuch-Probe (30 Seiten, Stellvertreter
  mit Takt) misst Fortschritt, Suche während des Einordnens, Fortsetzen nach dem Neuladen und den Treffer auf Seite 30.

## 🎤 Spracheingabe mit Laufbalken (Klaus 2026-09-27)

„Beim Einsprechen sollte wie bei dir und bei ChatGPT ein Laufbalken sein mit Pünktchen und
senkrechten Strichen … und der Text wird gleich ausgegeben, so wie er eingesprochen wird."
Mikrofon im Suchfeld der Bibliothek: darunter ein Balken mit 40 Stellen, der nach links läuft —
Striche, solange die Erkennung Sprache hört und Text liefert, Pünktchen in den Pausen. Der Text
steht schon beim Sprechen im Feld; gesucht wird am Ende (nach 2,6 s Pause von selbst, oder
„Fertig"/Mikrofon), weil die Suche nach Bedeutung nicht bei jedem halben Wort neu rechnen soll.

- `assets/sprechen.js` ist **host-neutral** und wird byte-1:1 in die WorkFlohs kopiert
  (`assets/wfpdf/sprechen.js`, dort per SHA gepinnt) — nur hier ändern, dann dort neu kopieren.
- ⚠ **Der Balken ist kein Pegel.** Ein zweiter Mikrofon-Zugriff (getUserMedia) neben der
  Spracherkennung greift auf Android um dasselbe Mikrofon; der Balken folgt deshalb den Meldungen
  der Erkennung (speechstart/-end, neuer Text). Nicht am Tablet gemessen.
- Proben: `tests/sprechen.mjs` (in `npm test`, gestellte Erkennung) ·
  `node tests/gegenprobe_sprechen.mjs` (16 Fälle, Wegwerf-Kopie; `NUR_ANKER=1` nur die Anker).

## 📋 Aus der To-Do-Liste vom 2026-09-27 (docs/TODO.md, alle 7 erledigt)

- **Schiebe-Griff:** zweimal gebaut, einmal behalten. Eine Parallel-Sitzung hat am selben Tag
  `assets/schieber.js` für Feldarten- UND Ordner-Leiste gemergt (#67, Abschnitt unten); der eigene Griff
  (`#ordnerGriff`) ist beim Zusammenführen wieder raus — die To-Do-Liste verlangt EINE Bauweise für beide.
- **↑ an jeder Karte** links neben dem Auswahl-Punkt (`.dok-hoch`, `ganzNachOben`), erst wenn die Seite
  gerollt ist (`html.gerollt`, scrollY > 160). Ein langer Druck darauf startet kein Ziehen.
- **Kopfleiste schmal:** ≤ 480 px und ≤ 370 px kleinere Knöpfe/Floh, der Schriftzug darf umbrechen
  („Workfloh / PDF") statt unter die Knöpfe zu laufen; `.marke` schneidet notfalls ab. Gemessen bei
  320 · 360 · 390 · 412 · 480 px, MIT sichtbarem Installieren-Knopf.
- **Erstellungsdatum:** Sortierung `erstellt` (neueste zuerst) und ein Zeitraum **„📅 Erstellt von … bis …"**
  (`S.von`/`S.bis`, `imZeitraum`, beide Enden eingeschlossen, nur `createdAt`, Ortszeit via `tagVon`) — kein Datum
  aus dem Inhalt, nicht das Änderungsdatum. **Die Kopfzeile heißt nur „⇅ Sortieren"** (Klaus 2026-09-27, wie in Tomys
  WorkFloh: fett, ohne ▶-Pfeil und ohne „: Erstellungsdatum" — was gewählt ist, steht beim Aufklappen im Auswahlfeld);
  ein gewählter Zeitraum steht zugeklappt weiter daneben. In der Auswahl-Leiste heißt der Knopf nur „Alle". Seit 2026-09-27 (Klaus: „nicht außerhalb des Containers … klappt es
  sich mit ein") stehen Sortieren UND Zeitraum in EINEM `<details data-sortbox>`; zugeklappt nennt die Kopfzeile
  Sortierung und Zeitraum. Offen/zu liegt in `S.sortOffen` (die Leiste wird bei jedem Zeichnen neu gebaut).
  „Erstellungsdatum" wählen öffnet gleich den Kalender für „von". Widersprechen sich die Enden, gewinnt das
  gerade gewählte, das andere rückt auf denselben Tag (nie still eine leere Liste).
- **Spracheingabe** (`assets/sprechen.js`, byte-1:1 in beide WorkFlohs): Text wird bei jedem Ereignis aus
  der GANZEN Ergebnisliste gebaut (`zusammenfuegen`, keine Doppelwörter mehr) · Balken sofort und IM Feld
  (Option `feld`: das Feld wird unten höher) · „■ Stopp". Benannte Grenze: ein absichtlich als eigene
  Äußerung wiederholtes Wort kommt einmal.
- **Eine Lupe:** der Platzhalter trägt keine mehr, der 🔍-Knopf bleibt (Klaus: „Suche ist okay").
- Proben: `tests/bibliothek.mjs`, `tests/sprechen.mjs` · Gegenproben `gegenprobe_bibliothek.mjs` (17),
  `gegenprobe_sprechen.mjs` (25). ⚠ Im Headless-Chromium geht nach einem Finger-Zug über eine Fläche mit
  `touch-action:none` der NÄCHSTE Tipp verloren (an einer leeren Testseite nachgestellt) — die Probe
  misst den ↑ deshalb ohne Zug davor. Am Tablet ungemessen.

## 🎚 Sichtbarer Schieberegler (Klaus 2026-09-27)

„Dass man ihn anfassen kann mit einem Viereck … Bei kleineren Handys ist sonst nicht zu erkennen, dass
da noch mehr folgt." Unter der Feldarten-Leiste (Fuß des Editors) und den Ordner-Knöpfen steht eine
Schiene mit Griff (drei Rillen, mindestens 44 px breit). Griff ziehen oder auf die Schiene tippen rollt
die Leiste, Wischen in der Leiste lässt den Griff mitlaufen. Passt alles hinein, ist die Schiene weg.

- `assets/schieber.js` ist **host-neutral** und wird byte-1:1 in die WorkFlohs kopiert
  (`assets/wfpdf/schieber.js`, in Mein-WorkFloh per SHA gepinnt). Nur hier ändern, dann dort neu kopieren.
- Die Schiene steht als Geschwister NACH der Leiste. Im Flex-Fuß braucht sie `flex:0 0 100%`, sonst
  schrumpft sie auf **0 px** (Befund beim Bau, eigener Gegenprobe-Fall).
- Nebenbei behoben: ein Größenwechsel und Zurück zur Bibliothek innerhalb von 250 ms warf
  (`zeichneSeiten` mit `S.doc = null`).
- Proben: `tests/schieber.mjs` (in `npm test`, Handy 380 px mit Touch) ·
  `node tests/gegenprobe_schieber.mjs` (10 Fälle; `NUR_ANKER=1`, `NUR_FALL="…"`).

## 🗂 Sortieren und Ordner ausgeben (Klaus 2026-09-26)

„Seite 1 bis 40 als erstes, dann Seite 41 bis 81 … nach Dateinamen oder nach Dateigröße" · „der
Ordner als Ganzes mit den integrierten PDFs freigeben oder ausgeben".

- **Sortieren** über der Liste (`SORTIERUNG`, `sortiere()`): Name (Vorgabe), Zuletzt geändert,
  Dateigröße, Seitenzahl — die Wahl liegt in `EINST.sortierung`. Namen werden **natürlich**
  verglichen (`numeric: true`: „Teil 2" vor „Teil 10"), auch beim Einlesen eines Ordners. Bei
  einer Suche ordnet weiter die Trefferstärke. Größen stehen nicht am Dokument — beim ersten
  Sortieren nach Größe werden sie nachgelesen und die Liste neu gezeichnet.
- **📤 Ordner ausgeben** (`ordnerAusgabe`) beim gewählten Ordner, Reihenfolge = die Sortierung.
  Jedes Dokument als festes / ausfüllbares PDF / Vorlage / Original. Drei Wege: **ZIP** (eine Datei,
  benannt wie der Ordner) · **alle Dateien teilen** (nur wenn `navigator.canShare`) · **zu einem
  PDF zusammenfügen** (z. B. die übersetzten Teile wieder als ein Buch; Felder werden fest).
  Teilen braucht einen frischen Tipp — nach dem Bauen steht deshalb „📤 Jetzt teilen …" da.
- `assets/zip.js` wird **byte-1:1 in die WorkFlohs kopiert** (`assets/wfpdf/zip.js`, dort per SHA
  gepinnt) — nur hier ändern, dann dort neu kopieren. Die WorkFlohs haben dieselbe Ausgabe für die
  Dateien am Auftrag (Sortieren, „📤 Alle ausgeben") und den Aufteilen-Kasten (seit 2026-09-26).
- `assets/zip.js`: ZIP ohne Bibliothek, nur „gespeichert" (PDFs sind schon gepackt), Namen UTF-8,
  gleiche Namen bekommen „ (2)". Läuft auch in Node.
- ⚠ **Headless-Chromium meldet für JEDEN Dateinamen mit Nicht-ASCII-Zeichen („·", Umlaut) beim
  Herunterladen nur „download"** (nachgestellt an einer leeren Seite). Die Probe liest den Namen
  deshalb aus `window.__wfpdfOrdnerAusgabe`. Was das Tablet daraus macht, ist ungemessen.
- Proben: `tests/ordner.mjs` (in `npm test`) · `node tests/gegenprobe_ordner.mjs` (14 Fälle).

## 📤 Teilen, Mehrfachauswahl, auf einen Ordner ziehen (Klaus 2026-09-27)

„sodass man am schnellsten von einem Ort zum Teilen kommt, wenn man fertig ist" · „durch ein
dauerhaftes Klick soll ein kleines Kästchen oben angehen … wie bei Bilderauswahl" · „fest andrücken
und ziehen" auf einen Ordner.

- **📤 an jeder Karte** (vor 🗑) und **im Editor direkt vor „⬇ PDF ausgeben"** (`edTeilen`). Beide rufen
  `teilenDocs(ids)`: mit Einträgen das feste PDF, ohne Einträge das Original. Der Editor speichert vorher.
  Teilen braucht einen frischen Tipp — verweigert Android es nach dem Bauen (NotAllowedError), steht
  „📤 Jetzt teilen …" da; kann das Gerät nicht teilen: Herunterladen (mehrere als ZIP).
- **Auswahl** (`WAHL`, `WAHL_AN`): Kästchen oben rechts auf der Karte (am Tablet immer sichtbar, mit
  Maus beim Darüberfahren) oder langer Druck (`LANGDRUCK_MS` 450). Im Auswahl-Modus wählt ein Tipp,
  statt zu öffnen. Leiste `#wahlLeiste`: Anzahl · Alle wählen · 📤 Teilen · 🗂️ Verschieben · 🗑 Löschen · ✕ Fertig.
  **🗑 Löschen** (Klaus 2026-09-27, `loeschenMehrere`): EINE Frage mit Zahl und Namen (bis 8, dann „… und N weitere“),
  danach Dokument UND Datei weg (Seitentext und Vektoren über `DB.del('files')`), Auswahl aufgehoben.
- **Ziehen** — die Technik aus Mein Rezeptbuch: nach dem langen Druck folgt ein Schattenbild dem Finger,
  gesucht wird per `elementFromPoint` (Schatten kurz ausgeblendet), überstrichene Karten kommen in die
  Auswahl, loslassen auf einem Ordner-Chip verschiebt alle gewählten (`inOrdner`), „＋ Ordner" legt erst
  einen an, „Alle" ist kein Ziel. **Eine überstrichene Karte kommt erst nach 250 ms Verweilen dazu**
  (`VERWEIL_MS`, wie in den WorkFlohs, 2026-09-27) — wer zum Ordner oben gleitet, nimmt die Karten auf dem Weg
  nicht mit. Die alte Uhr wird gestoppt UND prüft beim Feuern, ob der Zeiger noch dort ist (zwei Riegel, ein
  Gegenprobe-Fall nimmt beide). 250 ms sind gewählt, nicht am Tablet gemessen. Mit der Maus beginnt das Ziehen nach 10 px Weg; mit dem Finger heißt
  sofortiges Bewegen Rollen. `touchmove` ist nicht passiv und wird nur beim Ziehen abgefangen; der Klick
  nach dem Ziehen/langen Druck wird geschluckt (`klickSperre`). `verschieben(id|ids)` nimmt beides.
- ✅ **Klaus' Sichttest 2026-09-28:** Auswahl, Ziehen mit Verweilen 250 ms und Teilen in Ordnung (seine
  Auskunft als Ganzes). Hier stand: *„⚠ Nicht gemessen: echtes Teilen am Tablet (headless ist `navigator.share`
  gestellt) und das Ziehen mit echtem Finger auf Android/DeX (gemessen mit CDP-Touch-Ereignissen)."* Die Proben
  stellen `navigator.share` weiter; einzelne Wege (DeX, Teilen-Abweisung) hat er nicht getrennt benannt.
- Proben: `tests/teilen.mjs` (in `npm test`, 47 grün) · `node tests/gegenprobe_teilen.mjs` (20 Fälle, zuletzt 2026-09-27: 20 gefangen · 0 blind · 0 falsch · 0 tote Anker,
  Wegwerf-Kopie; `NUR_ANKER=1`, `NUR_FALL="…"`).

## 🔗 Links im Feld (Klaus 2026-09-26)

Beim Ausfüllen wird eine E-Mail, eine Internetadresse (www…, …de) oder eine Telefonnummer
(ab 6 Ziffern) selbst zum Link: blau, unterstrichen, ein Tipp öffnet Mailprogramm, Telefon oder
Browser, ✏️ daneben zum Ändern (`linkZiel`, `linkFeld` in `app.js`). Textfelder erkennen das
selbst — Workflow PDF hat keine Feldart „Telefon". Datum, Name, PLZ bleiben Text. Beim Drucken
dunkel ohne Unterstrich. Dieselben Regeln wie `ovLinkZiel` in den WorkFlohs.

**Zahlen sind kein Anruf** (Klaus 2026-09-26): in einem normalen Textfeld wird eine Zahl NICHT
zum Telefon-Link — sie kann eine Kunden- oder Auftragsnummer sein. Anruf nur in der Feldart
**Telefon**. Dazu die Feldarten **Kundennummer** und **Artikelnummer**: antippen zeigt alle Dokumente
mit derselben Nummer (`nummerOeffnen`); eine Kundenverwaltung/Warenwirtschaft hängt sich später über
`window.WF_KUNDE_OEFFNEN(nr)` / `window.WF_ARTIKEL_OEFFNEN(nr)` ein. Die Bibliothek hat ein Suchfeld,
das auch in den Feldinhalten sucht. Nummern werden beim Übersetzen nicht übersetzt.

## 🛡 Prüfung beim Einlesen — versteckte Befehle (Klaus 2026-10-01)

„Wie können wir verhindern, dass ähnliche Schadtexte … beim Importieren von PDF-Dateien … Schon wenn ich
ein Foto mache, kann das ja passieren. Oder Importdatei." Jedes eingelesene PDF, Foto und jeder Arbeitsstand
wird im Hintergrund geprüft. Was gefunden wird, wird **markiert, nicht entfernt**, dazu der Rat: beim Absender nachfragen.

- Der Prüfkern ist der des Auslieferungsprüfers. `assets/pruefer-anhang.js`, `pruefer-mail.js` und `pruefer-formate.js`
  sind **byte-1:1** kopiert und in `tests/eingang.mjs` per SHA-256 gepinnt. Dort pflegen, hier neu kopieren.
  Zuletzt nachgezogen am 2026-10-02 (`pruefer-anhang.js` aus Auslieferung-Pruefer #37: KI-Anweisungen in Dateien,
  ehrlicheres „ungeprüft"; Cache v72, `eingang.js?v=2`). Wieder am 2026-10-06 (Auslieferung-Pruefer #44: Anweisungen in Bild-Metadaten, `KI-BEGRIFF`; Cache v74, `eingang.js?v=3`). Der Vergleich mit dem Klon daneben war bis dahin rot.
  `assets/eingang.js` ist der Klebstoff (`WFP.Eingang.pruefen`). Er lädt den Kern erst beim Einlesen und prüft die ORIGINALDATEI.
- **Gemeldet** wird nur, was täuschen soll: eine Anweisung an eine KI (im Text, auf dem Scan, im Bild, auch blass),
  unsichtbarer Text im PDF, ein Verdacht in den Bildpunkten, eine Datei im PDF, ein Programm oder eine Tarnung.
  **Nicht gemeldet** werden Personenbezug, Metadaten, PDF-Aktionen und Kamera-Anhängsel, denn das ist in Formularen normal.
- Am Dokument steht `d.pruefung` (`stand` warnung · sauber · ungeprueft). Die Karte trägt eine Marke (`markeErneuern`
  erneuert nur diese eine Karte). Ein Tipp darauf zeigt Fund, Stelle (bei Bildern als markierte Kopie) und „Was jetzt tun".
  Der Dialog öffnet sich von selbst, aber nie über einem offenen Dialog. Ein Befund aus einer fremden Arbeitsstand-Datei
  wird nicht geglaubt (`delete d.pruefung`), die Datei wird neu geprüft. Eigene Ausgaben (Übersetzung, Teil) werden nicht geprüft.
- ⚠ Aus `PRUEF.laufend` wird erst **nach** dem Setzen des Befunds ausgetragen. Vorher stand kurz ein „fertig" ohne Befund da
  (gefunden unter Last in der vollen Kette; einzeln war die Probe grün).
- **Testdateien** (Hilfe → „🛡 Versteckte Befehle erkennen"): `beispiele/Testbild-versteckte-Anweisung.png` (eine blasse Zeile,
  gebaut mit `node tools/testbild-bauen.mjs`) und `beispiele/Testdatei-unsichtbarer-Text.pdf` (= Vorlage 0D). Dieselben
  zwei Dateien gibt es im Auslieferungsprüfer (Foto · Datei prüfen → 🧪) und im Sende-Prüfer (⚙ → Beispiel-E-Mail mit Test-Anhängen).
- Im Erklärvideo-Fenster steht „Neu, noch nicht im Video" (`[data-neu]`, DE/EN/RU/AR).
- Befund am Rand: die russische Test-PDF in `tests/uebersetzung.mjs` (Schrift als Teilmenge eingebettet) meldet zu Recht
  unsichtbaren Text, denn pdf-lib verliert dort Glyphen.
- `tests/bedeutung.mjs` wartet jetzt, bis jeder Eintrag ganz eingeordnet ist. Vorher zählte sie halb eingeordnete Einträge mit und flatterte unter Last.
  `tests/video.mjs` nimmt ohne `imageio_ffmpeg` das System-ffmpeg, ohne beides heißt es „nicht lauffähig" (vorher auch auf main rot).
- Proben: `tests/eingang.mjs` (in `npm test`) · `node tests/gegenprobe_eingang.mjs` (10 Fälle, Wegwerf-Kopie; `NUR_ANKER=1`).
  Gefahren am 2026-10-01: erst **8 gefangen · 1 durchgerutscht · 1 aus falschem Grund**. Durchgerutscht war
  `delete d.pruefung`: mit Prüfkern überschreibt die Neuprüfung den Wert ohnehin — messbar ist der Riegel nur
  ohne Prüfkern (eigene Lage in Block 7). Falsch war der Hilfe-Import: `waitForFunction` warf am Zeitablauf, statt
  den fehlenden Import über seine Zeile zu melden. Danach **10 gefangen · 0 · 0 · 0**, jede rote Zeile mit ihrem Namen.
  ⚠ Chromium stürzt ab (SIGTRAP), wenn `TMPDIR` ein langer Pfad ist — Gegenprobe ohne `TMPDIR` fahren.
- ⚠ Nicht gemessen: Zeit und Speicher am Tablet (eine Bildprüfung dauerte im Behälter 2–3 s) und echte Dateien aus Klaus' Alltag.
  Die Schritte 2 (Sperre vor der KI) und 3 (den Ausgang prüfen) warten auf Klaus' Rückmeldung.

## 🎬 Erklärvideo aus der Hilfe (Klaus 2026-09-28)

„Ja, mach das so, 1 und 2 zusammen": in der Hilfe **🎬 Erklärvideo** (`erklaervideo()` in app.js) und ein Link
„Alle Kapitel und das Video hochkant auf der Webseite". Das Video liegt auf **Workfloh-PDF-Page** (gleiche Adresse
lausiklauskn-png.github.io), `assets/workfloh-pdf-quer{,-en,-ru}.mp4` samt `poster-{de,en,ru}.jpg` —
**keine Kopie hier**. Sprache aus `WFP.Sprache.lang`; Arabisch gibt es nicht → Englisch, und der Dialog sagt das.
- **Auch in der Kopfleiste** (Klaus 2026-09-28: „einen Knopf in die Kopfleiste neben dem Fragezeichen"): `#btnVideo` 🎬
  direkt links neben `?`. Bei ≤ 370 px passen sechs Knöpfe samt Installieren nur mit eigenem Block in `style.css`
  (Installieren rund 31 px, Abstand 2 px, Schriftzug .86rem) — ohne ihn wird „Workfloh PDF" bei 320 px abgeschnitten
  (`tests/bibliothek.mjs` 3 fängt es).
- Geladen wird erst auf Tipp (`preload="metadata"`). **Nicht im Offline-Vorrat:** `sw.js` lässt jeden Abruf unter
  `/Workfloh-PDF-Page/` durch, bevor der Vorrat greift (große Datei, Range-Antworten 206). Offline oder wenn die
  Webseite nicht antwortet: kein Video, sondern der Satz, dass es Internet braucht.
- **Hochkant läuft das GANZE Video hochkant** (Klaus 2026-09-28: „da weitermachen, wo das Querformat aufgehört hat,
  ohne Verzögerung"): `videoFuer(lang, hoch)` wählt nach `matchMedia('(orientation: portrait)')`
  `workfloh-pdf-hochvoll*.mp4` + `poster-hochvoll-*.jpg`. Beide Fassungen sind szenengenau gleich lang (gebaut auf
  der Webseite). Nach dem Start lädt die andere Lage verborgen und stumm mit; Drehen übernimmt die Stelle und schaltet
  um (nicht im Vollbild). Zuhörer gehen beim Schließen weg, auch bei Esc. `tests/video.mjs` 3b (Stellvertreter mit
  Range-Antworten — ohne sie ist nichts springbar).
- **Wer ein Video auf der Webseite umbenennt, bricht diesen Knopf** — dort steht der Hinweis darauf.
- **🛡 Angeheftet: der Film „Versteckte Befehle erkennen"** (Klaus 2026-10-06: „ein zweites Video anheften …
  Wow-Effekt" · „welche Methoden die Gangster anwenden"). 72,5 s Bewegungsgrafik mit Musik, gebaut in Workfloh-PDF-Page
  (`video/neu-befehle.mjs`), dort als `assets/neu-befehle-{quer,hoch}[-en|-ru].mp4`. Im Dialog stehen zwei Knöpfe
  (`[data-teil="haupt|neu"]`) und beim Film 7 Kapitel (`KAPITEL_NEU`, `[data-ab]` — **gleiche Sekunden wie `KAPITEL` in
  `neu-befehle.html`**, dort ändern heißt hier nachziehen). Ist das Erklärvideo zu Ende, läuft der Film von selbst
  (nicht im Vollbild). `videoFuer(lang, hoch, teil)`; Drehen bleibt beim gewählten Teil. Das Erklärvideo selbst ist
  unverändert. Statt „Neu, noch nicht im Video" steht jetzt „Neu, als kurzer Film nach dem Erklärvideo". Probe
  `tests/video.mjs` 3c (von Hand gegengeprüft: ohne das Weiterlaufen und ohne `teil` beim Drehen je die eigene rote Zeile).
  Cache v78, `app.js?v=59`, `sprache-texte.js?v=38`.
- Probe: `tests/video.mjs` (in `npm test`, Webseite gestellt, WebM als Stellvertreter). ⚠ Benannte Grenze: ein
  Lauf MIT Worker misst hier nichts (127.0.0.1 ist ein anderer Ursprung als github.io) — gemessen wird die
  Sperrzeile im Quelltext. Ob das echte MP4 am Tablet aus der App heraus spielt, ist nicht gemessen.

## ⚖️ Impressum & Datenschutz (Klaus 2026-09-27)

Unter der Bibliothek steht „Impressum & Datenschutz" (`#rechtFuss`, öffnet `impressum.html`). Der Datenschutz dort
nennt jetzt auch Scannen (samt „Mit ChatGPT übersetzen" über das Teilen-Fenster), die Suche nach Bedeutung
(Download von jsDelivr + Hugging Face), die Spracheingabe (Chrome → Google), Rechtsgrundlagen und Stand 27.09.2026.
Wer eine Funktion ergänzt, die etwas ins Netz schickt, zieht dort nach. `tests/schieber.mjs` misst Fuß und Stand.

## 📘 Handbuch und Beispiel-Formular (Klaus 2026-09-25)

`beispiele/Workfloh-PDF-Benutzerhandbuch.pdf` (22 Seiten, 13 Bilder, zuletzt neu gebaut 2026-12-28 mit dem neuen Aussehen der Fenster, dazu „Prüfen, ordnen, sichern“ in Kapitel 7; Stand davor 2026-09-27 nach #76–#82: Scannen in Kapitel 3, Kapitel 6 Suchen mit Spracheingabe und Bedeutungssuche, Kapitel 7 Teilen/Auswahl/Sortieren mit Erstellungsdatum von–bis (Bild 10)/Ordner ausgeben, Übersetzen in Teilen; die Datumsfelder im Bild zeigen das US-Format des Headless-Browsers) und
`beispiele/Beispiel-Amtsformular-Bewohnerparkausweis.pdf` (erfunden, Stadt Musterstadt).
Zum Nachlesen UND als Testmaterial fürs Übersetzen, ohne eigene Daten ins Netz zu geben:
Bilder, Farbkästen, Tabellen, Zweispalter, Querformat, eine gescannte Seite ohne Textebene.

- **Gebaut, nicht von Hand:** `node tools/handbuch-bauen.mjs` (Inhalt in
  `tools/handbuch-inhalt.js`, Formular in `tools/handbuch-formular.js`). Die Bildschirmfotos
  nimmt es an der echten App auf — wer die Oberfläche ändert, baut das Handbuch neu.
- Nur Zeichen der Standardschrift (WinAnsi): keine Emojis, keine Pfeile.
- In der App: Hilfe → „📘 Handbuch öffnen" / „📄 Beispiel-Formular", und
  🌐 Übersetzen → „📘 Beispiele zum Ausprobieren" (`beispieleLaden()`, Ordner „Beispiele",
  nichts doppelt). Nicht im Installations-Vorrat; der Worker legt sie beim ersten Abruf ab.
  Das Handbuch nennt diesen Weg wörtlich — `tests/beispiele.mjs` hält beide zusammen.

## 🔐 Bibliothek sichern und zurückholen (Klaus 2026-10-02)

„Workflow soll dasselbe bekommen. Dieselbe Sicherung." · „Ein JSON-Tresor … Tief im Browser-Speicher, ohne dass
gelöscht wird." Dieselbe Sicherung wie im Sende-Prüfer: ⚙️ Einstellungen → „🔐 Bibliothek sichern und zurückholen …"
(`sicherungDialog` in app.js), dazu eine Erinnerung über der Liste (`[data-sicherung-erinnerung]`).

- **Sicherung erstellen:** Passwort (mindestens 8 Zeichen) zweimal → alle Ordner, Dokumente (Felder, Einträge) und
  PDF-Dateien in EINE Datei `Workfloh-PDF-Sicherung-JJJJ-MM-TT.json` = `{art:"workfloh-pdf-sicherung", fassung:1,
  erstellt, paket}` — **kein Klartext darin**. Das Schloss ist `assets/schluesseltresor.js`, **byte-1:1 aus
  kim-hub-company** (über den Sende-Prüfer), SHA-gepinnt in `tests/sicherung.mjs`. Nie hier abwandeln.
  Das Passwort wird nirgends abgelegt. Nicht mit: KI-Schlüssel, Einstellungen, Seitentext und Vektoren (rechnet die App neu).
- **Zurückholen fügt hinzu, überschreibt nie** (gleiche Kennung bleibt). Ein Prüf-Befund aus der Datei wird nicht
  geglaubt (neu geprüft), ein fehlender Ordner wird `null`, ein Dokument ohne Datei wird übersprungen und genannt.
  Falsches Passwort, fremde Datei und andere Fassung haben je eine eigene Meldung.
- **Dauerhafter Speicher:** `navigator.storage.persisted()` steht im Dialog; `persist()` wird beim Sichern und auf
  Knopf erbeten. Die Zusage gibt der BROWSER — ob er sie gegeben hat, steht da.
- **Erinnerung**, sobald eigene Dokumente da sind (die zwei Beispiele zählen nicht) und die letzte Sicherung
  (`wfpdf_sicherung_zuletzt`) fehlt oder ≥ 14 Tage alt ist. „Später" gilt für diesen Besuch (sessionStorage).
- Rechnung in `assets/sicherung.js` (Node-prüfbar, die Speicher-Naht wird hineingereicht). Cache v71.
- Proben: `tests/sicherung.mjs` (in `npm test`; ohne Browser + ganzer Weg im Browser: sichern, leeren, falsches
  Passwort, zurückholen, ein zweites Mal ohne Doppel) · `node tests/gegenprobe_sicherung.mjs` (16 Fälle; `NUR_ANKER=1`).
  Gefahren am 2026-10-02: erst **14 gefangen · 1 durchgerutscht · 1 aus falschem Grund**. Durchgerutscht: der
  Speicher-Stand wurde erst NACH dem Sichern gemessen (das Sichern setzt ihn selbst), und „…" zählte als Text — jetzt
  beim Öffnen, `data-dauer` muss ja · nein · unbekannt sein. Falsch: die Sabotage nahm dem Knopf die Kennung, und die
  Seite warf — jetzt wird der Knopf angetippt und das Fenster muss aufgehen. Danach beide gefangen, je eine rote Zeile;
  `sicherung.mjs` 41 grün.
- ⚠ Nicht gemessen: Download, Dateiwahl und Dauer der 600 000 Runden am Tablet; große Bibliotheken (die ganze
  Sicherung liegt einmal als Text im Speicher).

## ✂️ Zuschneiden im Editor (Klaus 2026-10-06)

„Es soll nur ein Button hinzukommen, zuschneiden … Alles andere ist okay." In der Editor-Leiste steht nach
„🤖 Felder erkennen" der Knopf **✂️ Zuschneiden** (`#edZuschneiden` → `seiteZuschneiden()` in app.js). Er zeichnet
jede Seite des Dokuments als JPEG (lange Kante 2400 px) und öffnet damit den Scanner (`WFP.Scanner.oeffnen`,
`ablegen: null`, Fertig heißt „Übernehmen"): Ecken ziehen, gerade ziehen, drehen, Seitengröße wählen.
- **Übernehmen speichert ein ZWEITES Dokument** „<Name> (zugeschnitten)" im selben Ordner (`neuesDok`, Quelle
  `zuschnitt`, frisches Vorschaubild), **das Original bleibt unverändert** (Klaus 2026-10-06: „Originaldokument sollte
  dabei als Original bleiben … zusätzlich … ein zweites Dokument … separat löschen oder weiter zuordnen"). Danach ist die
  Kopie offen. Felder und Einträge werden kopiert (neue Kennungen); Felder auf Seiten, die es nicht mehr gibt, fallen weg.
  Der Prüf-Befund des Originals geht mit, eine neue Prüfung läuft nicht (`zuschnitt` steht nicht in `EINGANG_QUELLEN`).
  ⚠ **Tafel-Evolution, benannt:** bis dahin ersetzte Übernehmen die Datei desselben Dokuments, und die Voransicht in der
  Bibliothek blieb die alte (Klaus' Bild). Die Meldung bittet weiter, die Lage der Felder zu prüfen. Abbrechen ändert nichts.
- ⚠ **Name `zuschneiden(c)` ist vergeben** (Unterschrift auf ihre Striche zuschneiden). Die erste Fassung hieß
  ebenso, die spätere Deklaration gewann, und die Unterschrift öffnete den Scanner. `tests/zuschneiden.mjs`
  prüft seitdem, dass kein Funktionsname in app.js zweimal steht (von Hand gegengeprüft: rot mit dem Namen).
- An 1280 px bricht die Editor-Leiste jetzt in zwei Zeilen um (vorher füllte sie 1270 px).
- Probe `tests/zuschneiden.mjs` (in `npm test`). Cache v76, `app.js?v=58`, `sprache-texte.js?v=36`.
- ⚠ **Der Knopf kam zuerst nicht an** (Klaus 2026-10-06, Bild vom Tablet ohne ✂️): die Pages-Auslieferung nach dem Merge
  scheiterte bei GitHub (`Failed to get ID Token`, Zeitüberschreitung), die Seite blieb auf v74. Neu starten durfte die
  Sitzung den Lauf nicht (403); ausgeliefert hat ihn der nächste Commit auf `main`. **Nach einem Merge den Lauf
  „pages build and deployment“ ansehen**, nicht nur den Merge.
- ⚠ Am Tablet nicht gemessen; ein Dokument mit Textebene wird nach dem Zuschnitt zum Bild (der Text ist
  dann nicht mehr markierbar, die Suche liest ihn nicht mehr).

## 📲 In der Teilen-Liste und bei „Öffnen mit" (Klaus 2026-10-06)

„Wenn ich eine PDF öffne, dann werden mir vom Android immer angeboten, verschiedene Öffnen mit … Workflow soll damit
auftauchen … Überall, wo ich Teilen machen kann."

- **Teilen** (`share_target` im Manifest): POST, multipart, Feld `dateien`, nimmt PDF, Bilder (PNG/JPEG/WebP) und
  Arbeitsstände (`.json`). `sw.js` fängt den POST an `./teilen-empfang` ab, BEVOR der Ausstieg für alles außer GET
  greift. Er legt jede Datei im Vorrat `workfloh-pdf-geteilt` ab (Name in `X-Name`, URI-kodiert; der Vorrat steht in
  `BLEIBT`) und leitet mit 303 auf `./?geteilt=1|0|fehler`. `geteiltUebernehmen()` in app.js holt die Dateien, leert den
  Vorrat, putzt die Adresse und gibt alles an `importDateien` (also auch an die Prüfung beim Einlesen). Ohne Datei oder
  mit leerem Vorrat steht ein Hinweis da, nie Stille.
- **Öffnen mit** (`file_handlers` + `window.launchQueue`, `oeffnenMitEmpfangen`): PDF und Bilder.
- ⚠ **Benannte Grenzen:** beides gilt nur für die INSTALLIERTE App. Wer sie vor diesem Stand installiert hat, muss sie
  eventuell neu installieren, damit Android das neue Manifest liest. `file_handlers` wirkt sicher am Desktop-Chrome; ob
  Android die App bei „Öffnen mit" anbietet, ist **nicht gemessen**. Am Tablet ist nichts davon gemessen.
- ⚠ Playwright: `setInputFiles` mit einem **Umlaut im Pfad** liefert eine leere Datei (gemessen, 0 Byte). Die Probe
  übergibt die Dateien als Puffer. Chromium bringt `launchQueue` selbst mit (nur lesbar); die Probe stellt es mit
  `Object.defineProperty`.
- Proben: `tests/teilen-empfang.mjs` (in `npm test`; Manifest ⟷ Worker ohne Browser, echter POST an den Worker im
  Browser, launchQueue gestellt) · `node tests/gegenprobe_teilen_empfang.mjs` (13 Fälle; `NUR_ANKER=1`). Cache v73 (v74 nach dem Nachziehen des Prüfkerns),
  `app.js?v=56`, `sprache-texte.js?v=34`.

## 📲 Teilen: „405 Not Allowed" (Klaus 2026-10-21)

Klaus: Teilen → Workfloh PDF zeigte „405 Not Allowed", aus Private Brain Pro (native) und aus der PWA. 405 ist die Antwort
von GitHub Pages auf den POST an `./teilen-empfang` — er kam also beim Server an statt beim Worker. Der Worker wurde erst am
Ende von `app.js` angemeldet (nach allen Skripten mit `defer`), und ⟳ meldet ihn ab. Jetzt meldet ihn ein kurzes Skript
**im Kopf von index.html** an, vor allen anderen Skripten — derselbe Weg wie Mein-WorkFloh #253 und Kim-sync #17.
`tests/teilen-empfang.mjs` prüft die Stelle (Gegenprobe von Hand mit der alten index.html: genau diese Zeile rot).
Cache v104, `app.js?v=68`. ⚠ Ob das am Tablet den 405 behebt, ist nicht gemessen: wer die App schon installiert hat, öffnet
sie nach dem Update einmal, bevor er teilt.

## 📲 Direktstart des Scanners aus BookLedgerPro (Klaus 2026-10-26)

BookLedgerPro öffnet Workflow PDF mit **`./?scan=1&von=BookLedgerPro`**: `scanDirektstart()` (Ende der Startkette, nach
`oeffnenMitEmpfangen`) öffnet den Scanner sofort, setzt **„Durchsuchbar" nur für diesen Scan** (`WFP.Scanner.zustand().durchsuchbar`,
die gemerkte Wahl `wfpdf_scan_v1` bleibt), putzt die Adresse (⟳ öffnet nicht noch einmal) und sagt im Toast den Rückweg:
nach „PDF erstellen" 📤 Teilen und die App wählen (Android erlaubt keine Vorauswahl). BookLedgerPro liest den erkannten
Text aus der Textebene des geteilten PDFs; die Marke `Producer: Workfloh PDF` / `Creator: Workfloh PDF · Scannen` (pdfBauen)
kennzeichnet dort den eigenen Scan — **nicht ändern**, ohne BLP nachzuziehen. `scanner.js` ist unverändert (byte-1:1 in den WorkFlohs).
Probe `tests/direktstart.mjs` (in `npm test`, 16 grün; Gegenprobe: Vorbelegung entfernt → 2 rote Zeilen mit Namen). Toast in EN/RU/AR.
Version 1.1.1, Cache v106, `app.js?v=70`, `sprache-texte.js?v=47`. Gemessen im Chromium des Behälters: syntax 75 · version 12 ·
teilen-empfang 23 · sprache 49 · scan 119 · bibliothek 90 · e2e 78 · direktstart 16, alle 0 ROT. ⚠ Am Tablet nicht gemessen; ob
Android die Pro-App über einen `intent://`-Link öffnet, braucht einen App-Link in Workflow-PDF-Pro (dort offen). Die Pro-App
bekommt den Kern über `upstream/` (Gleichstand).

## 🧺 Der Worker löscht nur noch eigene Schalen (Klaus 2026-10-26: „darf auf gar keinen Fall passieren“)

Befund (zuerst von Codex in #131 beschrieben, hier nachgemessen): CacheStorage gehört dem GANZEN Ursprung
`lausiklauskn-png.github.io`. `activate` löschte **jeden** Vorrat außer der eigenen Schale und `BLEIBT` — also auch
`private-brain-v…`, `blpr-shell-v…`, `blpr-geteilt` (die geteilten Belege von BookLedger!), Sage, Kimboard. Jedes
Workflow-PDF-Update nahm den Nachbarn ihre Offline-Dateien. Jetzt gilt `EIGENE_SCHALE = 'workfloh-pdf-v'`: gelöscht
wird nur `workfloh-pdf-v<alt>`; der Präfix trifft weder `workfloh-pdf-modell-v1` noch `workfloh-pdf-geteilt`.
BookLedger und Private Brain löschen schon lange nur ihren eigenen Präfix (`blpr-`, `private-brain-`).
- `tests/vorrat-isolation.mjs` (in `npm test`, vorne): echter Worker in Chromium, fünf fremde und drei eigene bleibende
  Vorräte mit Inhalt angelegt, zwei alte eigene Schalen → nach dem Aktivieren: 14 grün. Gegenprobe mit dem alten
  Riegel in einer Wegwerf-Kopie: **6 ROT**, jede mit Namen (fremde Vorräte `null`).
- **Kopfzeile mit breiter Systemschrift** (zweiter Befund aus #131): mit DejaVu Sans war „Workfloh PDF" bei 380 px
  abgeschnitten (87 px Text in 81 px), weil `#btnInstall` bis 520 px 42,7 px breit war statt 34 px wie die Nachbarn.
  Regel ergänzt; `tests/kopfzeile-schrift.mjs` setzt DejaVu Sans ausdrücklich (360–520 px, 24 grün; ohne Fix 7 ROT).
- **CI:** `.github/workflows/quality.yml` fährt `npm test` bei jedem PR und Push auf main (vorher gab es hier keine CI).
- Cache **v107**, Version **1.1.2**, `style.css?v=44`. Codex' Entwürfe #131 (hier) und Workflow-PDF-Pro #20 bleiben
  unberührt (Klaus: nur Claude Code); ihr Inhalt ist hier neu gebaut, die Pro-App zieht den Kern über `upstream/` nach.
- ⚠ Am Tablet nicht gemessen; ob eine SCHON installierte Kopie beim nächsten Update noch einmal mit dem alten Worker
  aktiviert (und dabei ein letztes Mal löscht), hängt vom Browser ab — der alte Worker läuft bis zu diesem Update.

## 🕸 SBKIM-Knoten mit Netz-Einstellung (2026-10-13)

Workflow PDF ist ein eigener SBKIM-Knoten, nach dem Muster des Sende-Prüfers. Er hat eine feste Leiste in der Kopfzeile
und kein Modul 17. In der Mycel-Blase steht die Box „Netz“ (`[data-sbkim-netz-box]`): **öffentlich** ist die Vorgabe,
ein **eigenes Netz** kommt über einen Beitritts-Link `#sbkim-netz=…` oder von Hand. Die Einstellung speichert Modul 23
unter `sbkim_netz_workflowpdf`. **Der Netz-Code steht nie im Depot.**

| | |
|---|---|
| Module | 01 02 05 05b 07 15 16 16b 23 23-UI noble unter `sbkim/`, **byte-1:1 aus Sage** (main `13f6fa28`, seit 1.2.25), gepinnt in `tests/knoten.mjs`. 04 ist die **vorhandene** `vendor/sbkim/04_match.js?v=4` (dieselbe Adresse wie die Suche nach Bedeutung, keine zweite Kopie; schon geladen → nicht noch einmal). **Modul 03 steht NICHT in der Kette**: die Suche nach Bedeutung lädt es erst auf „Modell laden“ (`tests/bedeutung.mjs` bewacht das, der erste volle Lauf war daran 2× rot); das Siegel führt 03 als „lazy“ |
| Schublade | `workflowpdf` — im `<head>` vor jedem Skript UND im Klebstoff. **Nie ändern.** (Die DB der App bleibt `WorkflohPDF1`.) |
| Klebstoff | `assets/sbkim-init.js` (Kette nach `load` im Leerlauf, Lampen, Auf-/Zuklappen, Gerätename) · `assets/siegel-inhalt.js` (Identität, Beschreibung) |
| Membran | `allowedOrigins: []` |
| Leiste | `#netzleiste` als Kind von `.kopf`: Lampen `#lamp-alive/-traffic/-fremd`, `#siegel-platz`, `[data-sbkim-mycel-platz]` |

- **Bis 600 px hängt die Leiste als Lasche unter der Kopfzeile** (rechts, 24 px hoch). In der Zeile selbst war kein Platz:
  „Workfloh PDF" wurde bei 320–520 px abgeschnitten (`tests/bibliothek.mjs` war erst 5× rot). Ein Tipp auf die Lampen
  klappt Namen, Siegel und Blase auf; ein Tipp daneben oder Esc klappt zu. Ab 901 px stehen die Namen in der Leiste.
- ✅ **Kopfzeile bei 481–499 px behoben (2026-10-13).** Hier stand: *„Bei 481 px schneidet die Kopfzeile „Workfloh PDF" um 13 px ab — auch auf main, ohne Knoten; nicht angefasst."* Gemessen auf main: 481 und 490 px abgeschnitten (Schriftzug 133 px, Platz 120 px), 500 px knapp grün. Die 480er-Verdichtung (Floh 42 px, Knöpfe 34 px, Name 1.08rem, darf umbrechen) gilt jetzt bis **520 px**. `tests/bibliothek.mjs` misst 320 · 360 · 390 · 412 · 470 · 480 · 481 · 490 · 500 · 520 · 560 · 600 · 640 px (90 grün). Gegenprobe-Fall „Verdichtung greift wieder erst ab 480 px“ fängt mit genau den drei Zeilen von main; `gegenprobe_bibliothek.mjs` kennt jetzt `NUR_FALL`. Cache v82, `style.css?v=38`. ⚠ Am Tablet nicht gemessen.
- **Beim Laden geht nichts ins Netz**: kein WebSocket, kein fremder Abruf. Verbinden braucht einen Klick in der Mycel-Blase.
- Die Module stehen **nicht** im Installations-Vorrat (der Worker legt sie beim ersten Abruf ab); Klebstoff und Identität schon.
- `sprache.js` übersetzt nichts in Elementen mit `sbkim-`-Kennung (dort sprechen die Kanon-Module selbst DE/EN);
  die Lampen-Namen haben Einträge in EN/RU/AR.
- Proben: `tests/knoten.mjs` (in `npm test`; ohne Browser: Pins, Schublade vor jedem Skript, Kette und Kommas, Vorrat,
  Identität, ?v=; im Browser bei 1280/520/380/360/320 px: Kette durch, Lampen, Siegel 28×28, Blase mit Netz-Box und
  Gerätename, kein WebSocket und kein fremder Abruf, Kopfzeile ohne Überlauf, Lasche verdeckt keinen Knopf) ·
  `node tests/gegenprobe_knoten.mjs` (13 Fälle, Wegwerf-Kopie; `NUR_ANKER=1`, `NUR_FALL="…"`).
- ⚠ **Playwrights `websocket`-Ereignis kommt hinter dem Ausgangs-Proxy des Behälters nicht an** (gemessen: 0 Ereignisse für ein
  echtes `new WebSocket`). Der Wächter „kein WebSocket beim Laden“ war dadurch zuerst **blind** (Gegenprobe: 1 durchgerutscht);
  `tests/knoten.mjs` zählt jetzt zusätzlich jeden Aufruf des Konstruktors (Init-Skript).
- ⚠ **Benannte Grenze:** das Wappen im Siegel (Modul 16) zeichnet seinen Text einmal beim Einhängen in der Sprache von damals;
  nach dem Umschalten spricht es bis zum nächsten Laden die alte Sprache. `tests/sprache.mjs` blendet es im Rundreise-Vergleich
  aus und wartet auf `WFP_KNOTEN_BEREIT` (sonst verglich er zwei verschiedene Augenblicke: 3× rot).
- Gemessen 2026-10-13: `npm test` **Rückgabe 0, 26 Proben, 1235 grün · 0 ROT** (`knoten.mjs` 126, `bibliothek.mjs` 58,
  `sprache.mjs` 49) · Gegenprobe **13 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** · `NUR_ANKER` 13 · 0 tot.
- Cache v81.
- ⚠ Nicht gemessen: das Tablet; ein echtes Relais (das interne `relay-intern.family-projekt.de` steht noch nicht); der Beitritt
  zu einem eigenen Netz; wie das Siegel-Fenster am Handy aussieht.

## Netzweit

Freibrief · frisch von `origin/main` · Ton · kein PII · Ehrlichkeit:
[Sage-Protokol/docs/NETZWEIT.md](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md)
- **HTML-Ausgabe** (`assets/html-export.js`): Seiten als Bild + echte Eingabefelder,
  eigenständige Datei. Für Geräte, deren PDF-Anzeige keine Formulare kann (Google
  Drive/Files). Kästchen sind durchsichtig, damit gedruckte Haken sichtbar bleiben —
  dasselbe gilt für die Kästchen-Widgets im ausfüllbaren PDF.

## 🏷 Herkunftsnachweis (C2PA) beim Einlesen (Klaus 2026-10-14)

„… eine genauere Ausgabe der Informationen, die im Hintergrund einer Datei stehen, kurz und verständlich … genauere
Ausgabe auf Knopfdruck." `pruefer-formate.js` und `pruefer-anhang.js` sind neu byte-1:1 aus dem Auslieferungsprüfer
(Pins in `tests/eingang.mjs`): sie lesen C2PA („Content Credentials") in PDF (`PDF-HERKUNFT`), JPEG, PNG und WebP
(`BILD-HERKUNFT`) und melden einen PDF-Nachweis nicht mehr als „weitere Datei im PDF".
- **Eine Angabe, nie ein Befund:** `HERKUNFT` steht in `eingang.js` nie in `WARN` und ändert den Stand nicht.
  `pruefen()` liefert `herkunft: [{kennung, satz, daten}]`.
- Im Prüfbefund-Dialog steht der Abschnitt `[data-herkunft]` ruhig, ohne „Was jetzt tun"; die Einzelheiten
  stehen in `<details data-herkunft-details>` „Details anzeigen", zuerst zu, nur escapt. Bei „sauber" trägt die
  Karte die Marke „ℹ Herkunft" (`data-pruefung="herkunft"`).
- ⚠ Die Unterschrift wird nicht nachgerechnet; der Satz im Dialog sagt das.
- Proben: `tests/eingang.mjs` § 8 (erfundene Dateien aus `tests/c2pa-muster.mjs`, PDF mit einer Seite, PNG mit
  caBX, Gegenrichtung ohne Nachweis) · Gegenprobe `NUR_FALL="HERKUNFT:"` (5 Fälle). Cache v84, `app.js?v=61`,
  `eingang.js?v=4`, `style.css?v=39`, `sprache-texte.js?v=41`.
- ⚠ Nicht gemessen: echte C2PA-Dateien (Klaus' Kaffee-Eule-PDF liegt nur bei ihm), das Tablet.

## 📄 Prüfbericht für jedes Dokument (Klaus 2026-10-14)

„Man hat nicht einmal gesehen, dass die Datei gelesen wurde … danach auch keine Analyse … die zweite Seite, sozusagen das Siegel."
- Während der Prüfung trägt die Karte „Wird gelesen und geprüft …" mit Drehkreis (`data-pruefung="laeuft"`, ruht bei weniger Bewegung).
- ⚠ **Tafel-Evolution, benannt:** bisher trug ein sauberes Dokument **keine** Marke. Jetzt trägt es eine ruhige Marke „✓ Geprüft · Prüfbericht" (`data-pruefung="sauber"`). Mit Herkunft heißt sie „ℹ Herkunft · Prüfbericht".
- Der Dialog heißt „Prüfbericht" (`[data-pruefbericht]`). Er zeigt Funde, „Was jetzt tun" (nur bei Warnung), Herkunft und neu **„Was sonst in der Datei steht"** (`[data-angaben]`: Metadaten, frühere Speicherstände, Personenbezug, Bild-Metadaten). Diese Angaben sind keine Gefahr und haben kein „Was jetzt tun". Eine Prüfung ohne Angaben-Feld sagt das ausdrücklich (`data-angaben-alt`: neu einlesen).
- `eingang.js` gibt `angaben: [{kennung, satz}]` zurück, das ist alles außer WARN und HERKUNFT; die Namen stehen in `ANGABE_NAME`.
- „⬇ Prüfbericht als Textdatei" (`data-bericht-laden`) speichert `<Name>-Pruefbericht.txt` (UTF-8 mit BOM) mit allen Abschnitten und dem Satz „keine Virenprüfung".
- Der Kern ist derselbe wie im Auslieferungsprüfer: Seitentext, Texterkennung, Bildpunkte und versteckte Befehle.
- Proben: `tests/eingang.mjs` mit 59 grünen Zeilen.
- Gegenprobe `NUR_FALL="BERICHT:"` mit 3 Fällen: 3 gefangen. Ein Fall war zuerst „aus falschem Grund", weil die Probe am fehlenden Knopf stolperte; sie meldet das jetzt.
- Ein toter Anker eines HERKUNFT-Falls ist nachgezogen.
- Cache v85, `app.js?v=62`, `eingang.js?v=5`, `style.css?v=40`, `sprache-texte.js?v=42`.
- ✅ **Gebaut am 2026-10-14** — siehe „🧽 Reinigung vor der KI" unten. Hier stand: *„Noch nicht gebaut (Klaus' Wort): Erst wenn etwas an eine KI geht, wird gereinigt …"*
- ⚠ Am Tablet nicht gemessen.

## ▶ Prüfen erst auf Knopfdruck (Klaus 2026-10-14) — ⚠ beim Öffnen ersetzt am 2026-12-10, siehe „🛡 Prüfung beim Öffnen“

„Die Prüfung einer Datei soll manuell initiiert werden können … wenn ich zum Beispiel 400 Seiten eines Buches importieren
möchte … Und so auch bei älteren Dateien, die schon importiert wurden."
- ⚠ **Tafel-Evolution, benannt:** bisher lief die Prüfung beim Einlesen von selbst (und der Stand lag nur im Speicher —
  daher Klaus' Befund „es ist nichts gemessen worden": ein ungeprüftes Dokument trug keine Marke, der Editor zeigte nichts).
  Jetzt läuft beim Einlesen und beim Laden **keine** Prüfung.
- Ein ungeprüftes PDF oder Foto (`pruefbar(d)`, Quellen `pdf`/`foto`) trägt an der Karte **„○ Noch nicht geprüft · jetzt prüfen"**
  (`data-pruefung="offen"`, `[data-pruef-nachholen]`), dieselbe Marke steht im Editor (`#edPruefung`). Ein Tipp prüft genau dieses
  Dokument (`pruefungNachholen([id])`), öffnet es nicht, zeigt „Wird gelesen und geprüft …" und danach den Prüfbericht.
  Gilt auch für Dokumente von vor diesem Stand.
- **Ausnahme:** die zwei Testdateien aus der Hilfe werden weiter sofort geprüft (`importDateien(…, {pruefen: true})`) —
  dort ist der Befund der Zweck.
- **Das Originalfoto bleibt liegen, bis geprüft ist** (`files`, Schlüssel `<id>~original`), denn geprüft wird das Foto, nicht das
  daraus gebaute PDF. Nach der Prüfung wird es gelöscht; `DB.del('files', id)` und `dokErsetzen` nehmen es mit.
- ⚠ **Benannte Grenze:** Fotos von vor diesem Stand haben kein Original mehr, ihre Prüfung sieht nur das gespeicherte PDF.
  ✅ Hier stand auch: *„eine Sicherung trägt die Originalfotos nicht mit"* — seit dem 2026-10-14 trägt sie sie (Klaus' Wort,
  Abschnitt „🧽 Reinigung vor der KI" unten).
- Proben: `tests/eingang.mjs` **76 grün · 0 ROT** (Abschnitt 10: Editor-Knopf mit H2.jpg samt BILD-METADATEN, Karten-Knopf prüft
  nur das eine Dokument, Löschen nimmt das Original mit) · Gegenprobe `NUR_FALL="MANUELL:"` (6 Fälle). Gefahren in einer Kopie: erst **1 aus falschem Grund** (die Probe las den Editor, bevor „wird geprüft" stand — seitdem zeigt die App es schon beim Tipp, und die Probe wartet auf die Bedingung), danach **6 gefangen · 1 durchgerutscht**. Der durchgerutschte Fall („der Knopf an der Karte öffnet das Dokument mit") ist als benannte Grenze ersetzt: die Marke liegt außerhalb jedes Öffnen-Bereichs, `stopPropagation` ist dort am Bestand nicht messbar. `npm test` Rückgabe 0.
- Cache v86, `app.js?v=63`, `db.js?v=6`, `sicherung.js?v=2`, `style.css?v=41`, `sprache-texte.js?v=43`.
- ⚠ Am Tablet nicht gemessen; ein Buch mit 400 Seiten auch nicht.

## ▶ „Alle prüfen“ und die Versionsnummer (Klaus 2026-10-22)

„Dafür sollte es noch einen Knopf geben: alle Dokumente prüfen. Bisher muss man unten einzeln anklicken."
- **▶ Alle prüfen** steht über den Karten (`#pruefAlle`, `[data-pruef-alle]`), nur wenn es ungeprüfte Dokumente
  gibt, mit „N noch nicht geprüft". Ein Tipp prüft ALLE ungeprüften der Bibliothek (`offenePruefungen()` =
  `S.docs.filter(pruefbar)`) **nacheinander** über denselben Weg wie der Knopf an der Karte (`pruefungNachholen`,
  dann `await PRUEF.kette`), mit 30 ms Atempause dazwischen. Die Leiste zeigt „Prüfe Dokument X von N …", einen
  Balken und **■ Abbrechen** (hält nach dem laufenden Dokument an). Am Ende „✓ Fertig: N geprüft.", dazu
  „⚠ Mit Fund: N. Die Karte zeigt ihn." und bei Abbruch „Abgebrochen. Noch offen: N.". Während des Laufs öffnet
  ein Fund **kein** Fenster (`!ALLE.an`), die Karte trägt die Marke. `markeErneuern` zeichnet die Leiste mit.
- **Versionsnummer** unter „Impressum & Datenschutz" (`#versionFuss`) und ganz unten in den Einstellungen
  (`[data-einst-version]`). **Eine Quelle:** `<meta name="wfp-version" content="1.1.0" data-cache="…">` in
  `index.html`. `tests/version.mjs` verlangt: gleich `package.json`, und `data-cache` gleich `CACHE_VERSION`.
  ⚠ **Wer `CACHE_VERSION` erhöht, erhöht auch die Version** (Meta + package.json), sonst ist die Probe rot —
  so steigt die Nummer mit jeder Auslieferung (Klaus: „ob es sich um eine ältere oder jüngere Version handelt").
  Klaus' Wahl: die Webversion hat eine **eigene** Nummer, die Pro-App ihre App-Nummer. Die Pro setzt dazu das
  Meta auf ihre Nummer und sendet `document.dispatchEvent(new Event('wfp-version'))`; Fuß und Einstellungen folgen.
  Eine falsch geformte Nummer wird nicht angezeigt.
- Proben: `tests/eingang.mjs` § 11 (ALLE, Abbruch, nie zwei zugleich) · `tests/version.mjs` (in `npm test`) ·
  Gegenproben `NUR_FALL="ALLE:" node tests/gegenprobe_eingang.mjs` und `node tests/gegenprobe_version.mjs` (7 Fälle).
- Cache v105, `app.js?v=69`, `style.css?v=43`, `sprache-texte.js?v=46`, Version 1.1.0.
- ⚠ Am Tablet nicht gemessen; ein Buch mit 400 Seiten in „Alle prüfen" auch nicht.

## 🧽 Reinigung vor der KI · Originale in der Sicherung (Klaus 2026-10-14)

„Erst wenn etwas an eine KI geht, wird gereinigt: Bild-Metadaten und versteckter Text. Der entfernte Text wird mit dem
Dokument gespeichert, damit man weiß, woher er kam." Vorbild ist der Sende-Prüfer: **einmal anhalten, dann die sichere Fassung**.

- **Die Rechnung** steht in `assets/reinigung.js` (`WFP.Reinigung`, kein DOM, in Node geprüft). „Versteckt" heißt: an der Stelle
  des Textstücks ist im GEZEICHNETEN Seitenbild keine Schrift (`versteckt`: weiß auf weiß, Darstellungsart 3, blass — Abstand zum
  Grund ≤ `KONTRAST` 32), es ist winzig (< 1,5 pt) oder liegt außerhalb der Seite. Dieselbe Idee wie `tinteIm` im Prüfkern, aber
  ohne Texterkennung — daher schnell genug für jede gesendete Seite.
- **Drei Wege nach draußen, alle gereinigt** (der dritte seit Klaus' Wort am selben Tag: „Ja, Chrome-Übersetzen auch reinigen"):
  · **Übersetzen über die KI:** `UE.lauf` hat einen Haken `opt.reinigen(roh, bild, scale, seite)` vor dem Gruppieren; was er
  herausnimmt, geht nicht in den Text an die KI (und wird auch nicht abgedeckt — es bleibt unsichtbar im Original stehen).
  `false` heißt: anhalten, nichts senden. ⚠ `uebersetzung.js` ist byte-1:1 in die WorkFlohs kopiert — dort neu kopieren und die
  Pins nachziehen; ohne den Haken ändert sich dort nichts.
  · **Mit Chrome übersetzen:** derselbe Haken, Weg `chrome` — der Halt kommt, BEVOR der Text auf Chromes Fläche (`#wfp-chrome`)
  steht; was dort steht, übersetzt Googles Übersetzer. Im Vermerk und im Prüfbericht heißt der Weg „Übersetzen mit Chrome".
  · **Felder erkennen mit KI:** `kiSeitenBild` deckt versteckte Stücke in einer KOPIE des Seitenbilds zu (`zudecken`, Farbe des
  Grundes) — gemeint ist blasser Text, den eine KI im Bild lesen könnte — und nimmt Bild-Metadaten aus dem JPEG (`jpegOhneMeta`:
  EXIF/XMP, IPTC, Hersteller-Segmente und Kommentar heraus, alles andere Byte für Byte). ⚠ **ICC-Farbprofil (APP2) und Adobe
  (APP14) bleiben**: Chromium hängt an JEDES JPEG aus einer Leinwand ein ICC-Profil (474 Byte, gemessen) — als Metadaten gezählt,
  hielt die Reinigung bei jedem Formular an (`tests/e2e.mjs` war daran rot). Ein Farbprofil sagt nichts über Gerät, Ort oder Person.
- **Einmal je Sendevorgang** fragt „Versteckten Text gefunden" (`kiReiniger`, `[data-ki-halt]`): die Stücke mit Grund und Seite,
  „Ohne ihn senden" / „Abbrechen". Abbrechen sendet NICHTS und vermerkt nichts (ohne Senden ist nichts entfernt).
- **Der Vermerk** steht am Dokument: `d.kiEntfernt = [{zeit, weg, seite, text, grund}]` (je Weg, Seite, Grund und Text einmal,
  höchstens 300, Text ≤ 400 Zeichen). Er reist mit Datenbank, Sicherung und Arbeitsstand und steht im Prüfbericht
  (`[data-ki-entfernt]`, „Vor dem Senden an eine KI entfernt") und in dessen Textdatei. Das Dokument selbst bleibt unverändert.
- ⚠ **Benannte Grenzen:** der Übersetzer im Browser (Translator-API) bleibt auf dem Gerät und wird nicht gereinigt · Text über einem Foto oder über
  sichtbarer Schrift hat dort Tinte und bleibt drin · schräger Text wird nicht beurteilt · gescannte Seiten (Texterkennung) lesen
  ohnehin nur, was zu sehen ist · der Vermerk steht im Prüfbericht, den es erst nach einer Prüfung gibt · „Mit ChatGPT übersetzen"
  im Scanner teilt ein Bild aus einer Leinwand: es trägt keine Metadaten, Text darin ist sichtbar — nicht angefasst.
  ⚠ `KONTRAST` 32, `ANTEIL` 0,4 %, `WINZIG_PT` 1,5 sind gewählt, nicht an echten Dokumenten gemessen.
- **Originale in der Sicherung** (Klaus: „die Originale mitnehmen, die können später ja wieder geprüft werden … ein Vermerk im
  Dateinamen, dass sie original sind, also ‚ungeprüft‘"): `inhaltBauen` nimmt `<id>~original` mit (`originale`), Zurückholen legt
  es neben das zurückgeholte Dokument. Der Name trägt vor der Endung **„ (Original, „ungeprüft“)"** (`originalName`, nie doppelt).
  Fassung bleibt 1: eine Sicherung ohne `originale` (von vorher) liest sich weiter.
- Proben: `tests/reinigung.mjs` (in `npm test`; A ohne Browser, B im Browser mit gestellter KI und erfundenem PDF mit weißem,
  winzigem, unsichtbar gesetztem und blassem Text) · `node tests/gegenprobe_reinigung.mjs` (`NUR_ANKER=1`, `NUR_FALL="…"`) ·
  `tests/sicherung.mjs` und `gegenprobe_sicherung.mjs` um die Originale ergänzt.
- ⚠ Nicht gemessen: am Tablet · an echten Dokumenten aus Klaus' Alltag · mit einer echten KI (die Anfragen sind abgefangen) ·
  mit Chromes echter Übersetzung (headless gibt es sie nicht; der Stellvertreter ist der aus `tests/chrome.mjs`).
- ⚠ **Die Probe stolperte, statt zu melden** (Gegenprobe, Fall „Chrome-Übersetzen wird nicht gereinigt"): fehlte der Halt, wartete
  sie 30 s auf seinen Knopf und starb — „Felder erkennen" dahinter blieb ungemessen. `haltKnopf` drückt nur, wenn der Halt da ist.
- Cache v89, `app.js?v=65`, `sprache-texte.js?v=45` (Chrome-Weg); davor v88 (#112).


## 🛡 Prüfliste vor dem KI-Richter (Sage Bau 04.J, 2026-10-14)

Modul 04 kommt neu aus dem Kanon (Sage #1082). Der Richter prüft die Suchfrage und jede fremde Antwort mit der Prüfliste (`pruefer-mail.js`). Fehlt die Liste, läuft er nicht. Eine Antwort, in der eine Anweisung an eine KI steht, geht nicht an die KI. Sie bekommt „gefahr“ und `ausgeschlossen: "ki-anweisung"`.
In der Kette steht `assets/pruefer-mail.js?v=2` direkt nach 04, unter derselben Adresse wie in `eingang.js`. `tests/knoten.mjs` verlangt diese Stelle. Gemessen: `npm test` Rückgabe 0; im Browser ist `prueflisteGeladen` true. Cache v90. Am Tablet nicht gemessen.

## 📲 Installieren auch in den Einstellungen (Klaus 2026-10-18)

Klaus: *„… unter Einstellungen, Installier-Button hinten. So wie bei meinem Rezeptbuch … Sobald die Installation
stattgefunden hat … verschwindet der Installations-Button."* Der Knopf `#btnInstall` stand schon in der Kopfleiste
(verborgen als App). Neu: **📲 Als App installieren** (`#stInstall`, `[data-einst-install]`) hinten im Einstellungen-
Dialog, vor „Abbrechen / Speichern". Er erscheint nur, wenn der Kopf-Knopf sichtbar ist, und ruft denselben Weg
(`$('btnInstall').click()` nach dem Schließen des Dialogs). Kein neuer Text (die Übersetzung gibt es schon).
Cache v102, `app.js?v=66`. Gemessen (Playwright, `/Workflow-PDF/`): beide Knöpfe sichtbar · als App beide weg · Tipp
ohne Angebot öffnet die Anleitung · keine Installierbarkeits-Fehler, AppId `/Workflow-PDF/` · 360 px ohne Querlaufen ·
`npm test` Rückgabe 0. ⚠ Am Tablet nicht gemessen.

## ⬇ Installieren oben: steht schon im HTML (Klaus 2026-10-18)

Klaus: *„… setze den Installationsbutton oben in die Navi-Leiste zusätzlich. Da soll er aber verschwinden, wenn die App
installiert ist."* `#btnInstall` stand schon in der Kopfleiste und kam auch ohne `beforeinstallprompt` — aber das HTML
trug `hidden`, und `app.js` nahm es erst nach dem Laden weg: die Kopfleiste sprang (gemessen: Layout-Verschiebung an
`.kopf-rechts`, 0,005–0,009 bei 320–1280 px). Jetzt steht der Knopf ohne `hidden` im HTML; als App weg über
`@media (display-mode:standalone)` vor dem ersten Anstrich und `hidden = installiert()` für `navigator.standalone`.
Danach keine Verschiebung mehr an der Kopfleiste. Cache v103, `app.js?v=67`, `style.css?v=42`.
Gemessen (Playwright, `/Workflow-PDF/`, `beforeinstallprompt` geschluckt): sichtbar und obenauf bei 320 · 360 · 412 · 1280 px,
Kopfhöhe mit/ohne Knopf gleich, kein Querlaufen, Tipp zeigt die Anleitung, `getInstallabilityErrors` leer, nach
`appinstalled` und als App weg (auch `#stInstall`). `npm test` Rückgabe 0. ⚠ Am Tablet nicht gemessen.

## Herkunft einer ausgegebenen Datei

Der Kern 1.1.8 führt die Zuordnung einer erzeugten `File` zu ihren tatsächlichen
Dokumentkennungen in einer privaten `WeakMap`. Geräteadapter lesen eine Kopie über
`__wfpdf.ausgabeHerkunft(file)`. Karten-/Mehrfachauswahl, Arbeitsstand, PDF-/HTML-Ausgabe
und Ordnerausgabe verwenden dieselbe Zuordnung. Sammeldateien nennen alle tatsächlich
beigetragenen Dokumente; ausgelassene Dokumente werden nicht zugeordnet. Fremde Dateien
werden nicht anhand von Namen oder der späteren Editor-Auswahl zugeordnet. Dateiformate,
Ausgabeverfahren und manuelle Schutzprüfungen bleiben unverändert. Die Pro-Verbund-
Bedienung und Empfangsbestätigung gehören zu den jeweiligen App-Adaptern.
