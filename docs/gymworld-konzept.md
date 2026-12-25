# Daylo – Entwicklungskonzept

GymWorld wächst im bestehenden Gymtracker-Repository zur App für die Alltagsorganisation. Gym bleibt ein Modul. Training und erledigte Haushaltsaufgaben bringen Coins für denselben Kontostand. Die Coins lassen sich auf der bestehenden Insel ausgeben.

## Funktionen

- **Listen und To-dos.** Eigene Listen anlegen, Aufgaben und Einkaufsartikel abhaken und Mengen für Einkäufe erfassen.
- **Haushalt.** Aufgaben bei Bedarf wiederholen lassen und pro erledigtem Termin einmal Coins vergeben.
- **Rezepte.** Der Reiter öffnet direkt die Rezeptsammlung. Instagram-Reels und Beiträge über das Android-Teilen-Menü oder per Link speichern, Titel selbst vergeben und optional ein eigenes Bild wählen. Wenn verfügbar, verwendet Daylo das Vorschaubild der Quelle. Ein Tipp auf die Karte öffnet den Originalbeitrag. Der Entwurf zeigt zwei Karten pro Zeile und eine Titelsuche.
- **Android-Homescreen.** Ein anpassbares Aufgaben-Widget und zwei kleine Widgets für Gym und Insel haben Vorrang. Der Einkauf bleibt in der App.

## Reihenfolge

1. In der bestehenden Web-App eine Einkaufsliste und eine Haushaltsaufgabe mit Coin-Belohnung umsetzen.
2. Früh eine installierbare Android-Version mit Capacitor und einem ersten nativen Widget testen. Einen bestehenden Backup-Export importieren und prüfen, ob Trainingsdaten und Inselstand erhalten bleiben.
3. Die Rezeptsammlung ergänzen. Ein Wochenplan bleibt eine Option für ein späteres Update.

## Updates mit Codex

Web- und Android-Code bleiben im selben GitHub-Repository. Für Fehlerkorrekturen kann Codex Änderungen in einem Branch vorbereiten, Prüfungen ausführen und einen Pull Request erstellen. App und Widget sollen dieselben Regeln fürs Abhaken und für Coins verwenden. Automatische Prüfungen sollen doppelte Belohnungen und Fehler beim Import älterer Backups erkennen.

- **Live-Updates für Web-Code.** GitHub Actions soll nach erfolgreichen Tests signierte Updates bereitstellen. Daylo lädt sie automatisch, prüft Signatur und Kompatibilität und aktiviert sie beim nächsten vollständigen Start außerhalb eines laufenden Trainings. Bei fehlgeschlagenem Start soll die letzte funktionierende Version verfügbar bleiben.
- **Android-Updates.** Für native Änderungen wie Widgets erstellt GitHub Actions eine APK mit derselben App-ID, passender Signatur und höherem Versionscode. Android installiert sie nach Bestätigung direkt über die vorhandene App. Bei Installationsproblemen die App installiert lassen und die Ursache prüfen.
- **Daten erhalten.** Vor Änderungen am Datenformat erstellt Daylo eine lokale Sicherung und prüft die Migration. Beim ersten Wechsel von GymWorld im Browser zu Daylo für Android die Sicherung exportieren, importieren und den übernommenen Stand prüfen. Vor einer Deinstallation ein aktuelles Backup außerhalb des App-Speichers ablegen, da Android beim Entfernen auch die internen Sicherungen löscht.

Die Haushaltswerte stehen unter Alpha 4. Der aktuelle Vorschlag sieht für das Abhaken einzelner Einkaufsartikel keine Coins vor.

## Home und Schnellzugriff

Die feste Navigation zeigt Listen, Rezepte, Home, Gym und Arbeit. Home ist mittig hervorgehoben. Oben stehen App-Name Daylo, Insel-Button, Coinstand und Einstellungen. Die Akzentfarbe ist wählbar, standardmäßig Mint. Hell- und Dunkelmodus können nachts automatisch wechseln.

- Die Wochenleiste zeigt die Aufgaben des ausgewählten Tages. Termine bleiben in Google Kalender.
- Heute zeigt fällige und eingeplante Aufgaben einschließlich Haushalt, überfällige zuerst. Erledigte Einträge lassen sich einklappen. Ein Balken zeigt den Tagesfortschritt.
- Anstehend zeigt alle weiteren offenen Fristen chronologisch bis zur letzten, ohne Zeit- oder Mengenbegrenzung. Doppelte Einträge vermeiden.
- Haushalt und Wochenfortschritt erhalten zwei kleine, ausblendbare und verschiebbare Karten.
- Das schwebende Plus unten rechts öffnet von unten eine Auswahl mit Aufgabe, Einkaufsartikel und Neue Liste. Eine Liste wie „Geburtstagsgeschenke“ lässt sich direkt benennen und anschließend befüllen.

## Aufgaben und Fristen

Nur der Titel ist Pflicht. Geplanter Tag und Fälligkeitsdatum sind unabhängig. Eigene Kategorien mit Farbe und Symbol sowie optionale lokale Android-Erinnerungen vor der Frist sind vorgesehen.

Mit Frist zählt das Datum. Wichtig und Dringend werden zusätzlich durch Symbole hervorgehoben. Ohne Frist werden Aufgaben nach Dringend, Wichtig und Normal sortiert.

Auch selbst erstellte Aufgaben bringen eine kleine einheitliche Belohnung. Der Betrag ist unabhängig von Priorität und Aufwand. Pro Wiederholung zählt der Abschluss einmal, auch beim erneuten Abhaken über App oder Widget.

## Gym

- Die Überarbeitung erhält alle bisherigen Funktionen, insbesondere die schnelle Eingabe von Dropsätzen und Gewichtssteigerungen. Das laufende Training zeigt weder Fortschrittsbalken noch Pflichtzähler. Einzelne Übungen wie Crunches dürfen beim Abschluss offen bleiben.

- Auf der Gym-Startseite steht „Ganzkörper starten“ im Mittelpunkt. Upper und Lower bleiben über kleinere Schaltflächen erreichbar.
- Zu Beginn sind alle Übungen aufgeklappt. Sie lassen sich in beliebiger Reihenfolge bearbeiten. Ist ein Gerät belegt, kann die Übung offen bleiben. Alle Eingaben bleiben beim Wechsel erhalten.
- Beim Abhaken klappt nur die erledigte Übung an ihrem bisherigen Platz zusammen. Die kompakte Zeile zeigt Haken, Namen, Gewicht und Wiederholungen. Über den Pfeil lässt sich die Übung zur Korrektur wieder öffnen. Aufklappen und Erledigt-Status sind unabhängig.
- Nur langes Drücken auf die Übung öffnet im Training ohne sichtbaren Bearbeitungsstift die Bearbeitung des Wiederholungsziels. Änderungen gelten sofort und für künftige Einheiten dieses Plans. Erfasste Werte und frühere Einheiten bleiben erhalten.
- Nach dem Training sind Coins, XP, Begleiter und „Fertig“ direkt sichtbar. Die Kraftentwicklung und weitere Auswertungen stehen unter „Details anzeigen“.

## Android-Widgets

- Aufgaben lassen sich auf dem Homescreen direkt abhaken. Das Widget ist im Raster des Android-Launchers in Höhe und Breite veränderbar, bis hin zu einer halben Bildschirmseite oder mehr. Die große Ansicht zeigt Heute und Anstehend mit Fristen. Die Liste lässt sich bei Bedarf scrollen.
- Gym (1×1) startet Ganzkörpertraining oder öffnet die laufende Einheit.
- Insel (1×1) öffnet über eine Pixelinsel die Inselansicht.
- Haushalt und kombinierte Tagesübersicht sind optionale spätere Ergänzungen.

## Lokale Datensicherung

Daylo sichert die Daten automatisch auf dem Gerät. Die App schließt persönliche Daten und Sicherungen vom Android-Cloud-Backup aus. Eine Übertragung an GitHub oder Google Drive ist nicht vorgesehen.

Unter **Einstellungen → Datensicherung** zeigt Daylo den letzten erfolgreichen Sicherungszeitpunkt an. Vorgeschlagener Standard ist eine tägliche lokale Sicherung bei Änderungen mit den letzten sieben Ständen.

- **Backup exportieren** erstellt eine einzelne Datei mit dem aktuellen Stand aller Module einschließlich Trainingsverlauf, Insel, Aufgaben, Listen, Haushalt, Arbeit, Rezeptlinks, lokal gespeicherten Bildern und Einstellungen. Der Android-Dateidialog erlaubt die Wahl eines lokalen Ordners oder eines angeschlossenen USB-Sticks.
- **Backup importieren** öffnet die Datei auf dem neuen Gerät. Daylo prüft die Datei vor dem Ersetzen vorhandener Daten und unterstützt weiterhin bestehende GymTracker-Exporte.

## App-Symbol

Gewählt ist Variante A oben links aus der Viererübersicht. Auf dunkelgrünem Grund steht mittig das große mintgrüne D mit Haken. Unten rechts sitzt eine kleine, dezent abgesetzte Insel mit zwei unterschiedlich hohen Palmen und kurzen Wellen darunter. Die Hantel entfällt.


## Listen und Einkauf

Universelle Listen entstehen mit einem Titel. Einträge können Checklisten, Ideen oder Links sein. Eigene Kategorien wie Geschenkideen, Untergruppen und Bilder sind vorgesehen. Die Entscheidung zwischen Kacheln und Zeilen bleibt offen.

Einkäufe sollen sich per Komma, Zeilenumbruch oder Diktat erfassen lassen. Mengen bleiben erhalten. Ein lokales Wörterbuch gruppiert Artikel nach Abteilung und erkennt eindeutige Tippfehler. Bei Unsicherheit bleibt der Text unter Sonstiges. Gemerkte Korrekturen und die Reihenfolge der Abteilungen richten sich nach dem eigenen Laden. Schnellwahl und Vorlagen entfallen.

Im Einkaufsmodus weichen Navigation und Eingabefeld großen, antippbaren Zeilen. Offene Artikel zählen, Erledigte einklappen und Rückgängig anbieten. Dezente einfarbige Symbole, optionale Vibration und ein wach bleibender Bildschirm erleichtern die Nutzung im Laden.

## Haushalt

Persönlich enthält das eigene Zimmer, WG das Bad und einen jederzeit verfügbaren Knopf „Müll rausgebracht“. Zimmer und Bad haben ein einstellbares Intervall ab der tatsächlichen Erledigung. Frühes Erledigen zählt voll und startet die Frist neu. Der Sauberkeitsbalken für das Zimmer sinkt über das Intervall von 100 auf 0 Prozent und erscheint auch auf Home. Müll hat keine Frist.

## Arbeit

Einsätze einzeln erfassen, standardmäßig heute und zwei Stunden, wahlweise eine Stunde oder eigene Dauer. Der lokal konfigurierte Stundensatz bestimmt den Betrag je Einsatz. Frühere Beträge bei Änderungen erhalten. Nur die Zustände Offen und Eingereicht verwenden. Die Monats- und Jahresstatistik summiert die Stunden und Beträge nach Einsatzdatum. Keine Zahlungsüberwachung, PDF-Vorlage oder Spielbelohnung.

## Insel und Belohnungen – Zielbild

Training bleibt der wichtigste Beitrag. Für jede Aktivität soll Daylo dieselbe Anzahl Coins und XP vergeben. Coins sind ausgebbar. Die Insel und ein manuell gewählter Hauptbegleiter erhalten jeweils volle XP. Alle weiteren Exemplare einschließlich Reserve bekommen jeweils 25 Prozent mit gespeicherten Bruchteilen. Dezente Kennzeichnung auf Home und Insel, kleine Animation nach dem Training. Der Wechsel erfolgt von Hand.

Diskussionsstand der Werte pro Aktivität, vor der Umstellung gemeinsam testen:

| Aktivität | Jeweils Coins und XP |
| --- | ---: |
| Training | 200 |
| Steigerung / Dropsatz | 10 / 20 |
| Shake / Obst | 30 / 15 |
| Zimmer / Bad / Müll | 30 / 40 / 3 |
| Eigene Aufgabe | 2 |
| Arbeit, Einkauf, Rezepte | 0 |

Mehrfachgutschriften über Widget, Rückgängig oder wiederholten Import verhindern. Tagesgrenzen, Herausforderungen, Streaks und Gewichtsprämien vor dem Wechsel abstimmen.

- Ziel für die letzte Entwicklung ist etwa ein aktiver Monat als Hauptbegleiter. Als Testwerte dienen Level 15 und 30 mit rund 4.300 XP am zweiten Schwellenwert. Entwicklungen manuell auslösen, mögliche Entwicklungen im Album und am Inselknopf markieren.
- Beliebig viele Exemplare mit individueller Entwicklung. Das Sammelalbum zeigt Entwicklungswege, dauerhafte Entdeckungen, Silhouetten und Stückzahlen. Spitznamen, Favoriten, Historie und Filter entfallen.
- Pixelgestaltung erhalten. Später Sortiment erweitern, Gebäude einzeln prüfen, sichtbare Upgrades und Dekorationen entwerfen.

## Übergang von GymWorld

Beim Wechsel zu Android zuerst ein aktuelles Backup der bisherigen Web-App exportieren. Alte Sicherung behalten. Vor der Übernahme Einheiten, Sammlung, Guthaben und Stufen anzeigen. Version 1 enthält keine Inselsicherung. Für die spätere Umstellung Coins 1:1 sowie Inselstufe, Besitz, Kapazität, Entwicklungen, jedes Exemplar und den relativen XP-Fortschritt pro Level erhalten. Entfernte Gebäude nach nachvollziehbarem Kaufpreis entschädigen. Umrechnung nur einmal ausführen und alte Belohnungen nicht erneut auszahlen.

## Stand der ersten Web-Vorschau

Home, Wochenleiste, Aufgaben, manuelle Listen, Rezeptlinks, Arbeit und Gym sind lokal nutzbar. Die automatische Darstellung folgt dem System. Beim ersten Einsatz den Stundensatz eingeben. Die nächste Eingabe übernimmt den zuletzt gespeicherten Satz. Der manuelle Export umfasst auch Daylo.

Als Nächstes folgen Erinnerungen. Automatische Sicherungen, Android mit Widgets und Teilen-Menü sowie das neue Belohnungssystem sind noch offen. Das aktuelle Insel- und Trainingssystem bleibt in dieser Vorschau erhalten.

Lokal im Projektordner mit `python3 -m http.server 8327 --bind 127.0.0.1` starten und in einem separaten Testprofil http://127.0.0.1:8327/ öffnen.

### Alpha 2

Der runde Inselknopf sitzt mittig in der Kopfzeile. Die große Vorschau in Gym entfällt. Home zeigt für heute unter den Aufgaben zwei Häkchen für Obst und eines für den Shake. Dieselben Tagesstände sind in Gym erreichbar. Jede Erfassung läuft über das vorhandene Belohnungssystem der Insel.

### Alpha 3

Unter Listen → Einkauf Artikel per Komma, Semikolon oder Zeilenumbruch eingeben. Das Dezimalkomma zwischen Ziffern bleibt erhalten. Diktat über die Systemtastatur ist möglich. Der Text bleibt unverändert. Ein lokales Wörterbuch prüft Wörter und einzelne Tippfehler, einschließlich vertauschter Buchstaben. Unklare Treffer bleiben unter Sonstiges. Ein Tipp auf den Artikelnamen öffnet die Abteilungsauswahl. Automatisch entfernt die gespeicherte Zuordnung für den eingegebenen Produktnamen.

Das Zahnrad im Einkauf öffnet die Reihenfolge der Abteilungen und die optionale Vibration. Im Einkaufsmodus hakt ein Tipp auf die Zeile den Artikel ab. Rückgängig holt den zuletzt abgehakten Artikel zurück. Weitere Einträge lassen sich unter Abgehakt wieder öffnen. Daylo versucht, das Display im Einkaufsmodus wach zu halten. Vibration und Bildschirmsteuerung hängen vom Gerät und Browser ab. Die Einstellungen sind Bestandteil des lokalen Backups.

### Alpha 4

Home öffnet den Haushalt. Fälliges und Überfälliges zählt unter Heute. Der Balken zeigt den zeitlichen Verlauf seit der letzten Erledigung. Vor der ersten Erfassung bleibt er ohne Prozentwert und Frist. Die Intervalle von Zimmer und Bad starten bei sieben Tagen und sind unabhängig über das Zahnrad zwischen einem und 365 Tagen einstellbar. Vorzeitiges Erledigen startet ab heute das volle Intervall neu.

Je Raum ist eine Erledigung pro lokalem Kalendertag möglich. Zimmer gibt 30 Coins und 30 XP, Bad 40 Coins und 40 XP. Müll bleibt ohne Termin beliebig oft erfassbar, mit einer Sekunde Schutz vor Doppeltippen und jeweils 3 Coins und 3 XP. Die Insel verteilt diese XP wie bisher auf die Sammlung. Die Umstellung auf Hauptbegleiter und passive XP bleibt offen.

### Alpha 5

Aufgaben unterstützen Wichtig und Dringend mit farbigen Symbolen. Fälligkeit hat beim Sortieren Vorrang. Pro erledigter Aufgabe gibt es einmalig 2 Coins und 2 XP. Erneutes Abhaken, alte Abschlüsse, Einkauf und freie Listen bringen keine weiteren Gutschriften.

Täglich, wöchentlich oder monatlich wird beim Abhaken der nächste zukünftige Termin erstellt. Maßgeblich ist die Frist, ersatzweise der geplante Tag oder heute. Verpasste Wiederholungen werden übersprungen. Der ursprüngliche Monatstag bleibt bei kürzeren Monaten erhalten. Beim Rückgängigmachen verschwindet die automatisch erzeugte, unveränderte Folgeaufgabe. Bearbeitete oder bereits erledigte Folgeaufgaben bleiben erhalten.

Erinnerungen mit lokalem Datum und Uhrzeit erscheinen in der App. Systemmeldungen lassen sich auf dem Gerät unter Einstellungen einschalten. Die Webversion prüft beim Öffnen, bei Rückkehr und im laufenden Betrieb alle 15 Sekunden. Geschlossene oder vom Betriebssystem pausierte Apps können keine pünktliche Zustellung garantieren. Native Android-Erinnerungen bleiben offen.

Unter Einstellungen → Home anpassen können Wochenfortschritt, Apfel und Shake als gemeinsame Karte sowie Haushalt verschoben oder ausgeblendet werden. Fällige Haushaltsaufgaben bleiben unter Heute sichtbar. Der Haushalt ist auch über Einstellungen erreichbar.

### Alpha 6

Über Insel → Team lassen sich Hauptbegleiter und Sammelalbum aufrufen. Pro Exemplar bleiben Identität, XP, Aktivstatus und manuelle Entwicklung getrennt. Das Album zeigt die bestehenden 76 Formen mit Stückzahl, Silhouetten und Entwicklungsstufen. Ein Tipp auf eine eigene Form öffnet das zugehörige Teammitglied. Bereits entdeckte Formen bleiben sichtbar.

Vor der ersten Auswahl bleibt die ursprüngliche XP-Verteilung erhalten. Danach erhält das gewählte Exemplar 100 Prozent und jedes weitere 25 Prozent der vergebenen XP. Viertel-XP werden gespeichert. Die Auswahl bleibt bei einer Entwicklung und einem Wechsel in die Reserve bestehen. Home und Trainingsübersicht zeigen den aktuell ausgewählten Begleiter. Das Ausrufezeichen am Inselknopf signalisiert mögliche Entwicklungen.

Bestehende XP-Schwellen, Level, Belohnungsbeträge, Shop-Sortiment und Kapazitäten bleiben in dieser Version unverändert. Neue Shop-Inhalte und die Umstellung der Levelkurve stehen noch aus.

### Alpha 7

Neue Trainingsabschlüsse bringen je 200 Coins und XP, dazu je 10 für eine gewertete Steigerung und je 20 für den Dropsatzbonus. Der bisherige Streak-Faktor gilt für beide Beträge. Obst bringt je 15, ein Shake je 30. Alte Abrechnungen, Gewichtsprämien, Herausforderungen und die XP-Kurve der Insel bleiben erhalten.

Die Begleiter brauchen für Level L insgesamt 90 × (L − 1) + 2 × (L − 1)² XP. Die Zwischenentwicklung wird bei Level 15 mit 1.652 XP, die letzte Entwicklung bei Level 30 mit 4.292 XP möglich. Formen mit einer einzigen Entwicklung erreichen sie ebenfalls bei Level 30. Die tatsächliche Dauer hängt von der Aktivität ab.

Beim Laden alter Sammlungen rechnet Daylo den Fortschritt im aktuellen Level einmalig auf die neue Kurve um und rundet auf Viertel-XP ab. Der alte Wert bleibt unter previousXP gespeichert. Bereits mögliche Entwicklungen bleiben pro Exemplar verfügbar. Es gibt keine automatische Entwicklung.

Unter Markt → Bauwerke sind Starterhaus, Aussichtsturm, Unterstand, Bambushütte und Pfahlhaus nach Erwerb einzeln ausbaubar. Der Blütengarten kostet 180 Coins, die zusätzlichen Laternen 320. Beide sind kosmetisch und vor dem Kauf sichtbar. Scherox (650) und Relaxo (750) kommen aus dem vorhandenen Grafikbestand und können mehrfach gekauft werden. ID 12 bleibt wegen einer abweichenden Grafik im Markt ausgeblendet.

## Alpha 8 – Android und Sicherungen

Mit Node 22 oder neuer, JDK 21 und Android SDK 36 einschließlich Build Tools 35.0.0 im Projektordner ausführen.

```sh
npm ci
npm test
npm run android
cd android
./gradlew assembleDebug
```

Die Testdatei liegt unter android/app/build/outputs/apk/debug/app-debug.apk. Vor jedem Neubau nach Webänderungen npm run android ausführen. Die Test-App verwendet de.juliusrmx.daylo.test. Nur bei gleicher Signatur und Paketkennung sind Updates über eine bestehende Installation möglich. Für die spätere Produktivversion einen eigenen dauerhaften Signaturschlüssel sicher außerhalb des Projekts aufbewahren und DAYLO_VERSION_CODE erhöhen.

Der Stand liegt lokal auf dem Gerät. Sieben Tagesstände bei Änderungen und ein separater Stand vor dem Import schützen vor Fehlbedienung. Sie gehen bei Deinstallation verloren. Für den Wechsel aus GymWorld, aus der Testversion oder auf ein neues Gerät die JSON-Datei außerhalb der App speichern, in den Einstellungen der neuen App importieren und den Stand vor dem Entfernen der alten App überprüfen. Die Datei enthält persönliche Daten im Klartext.

## Alpha 9 – Notizen und Reisen
Notizen sind über die zweite Registerkarte erreichbar. Mehr bündelt Arbeit, Rezepte, Haushalt und Einstellungen. Leere Notizen und Reisen mit bis zu 366 Tagesabschnitten, Ordnernamen, Suche, Papierkorb und Textfreigabe. Die Einstellung Privat betrifft ausschließlich den jeweiligen Block im geteilten Text. Titel und ausgewählte Abschnittsüberschriften sind öffentlich, Sicherungen enthalten alle Daten. Links werden manuell eingefügt.
