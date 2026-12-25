## 10.18.0
python shop_test.py prüft drei Shopbereiche, Platzkauf und je einen gezielten Hinweg mit selbstständiger Rückkehr auf vier Stufen bei 360 × 800. Für upgrade.py jetzt ZIP von 10.17.13 nutzen. preview.py bietet Shop und Schwimmweg mit flüchtigen Testdaten. Offen bleiben Langzeittests mit voller Besetzung und echte Geräte.

# Testprotokoll · 15.12.2026
Windows, Python 3.13, Playwright 1.66.0 und Edge headless. Frisches Profil auf zufälligem Loopback-Port. Im entpackten Projekt mit installiertem Edge ausführen.

    python -m pip install playwright==1.66.0
    python check.py ../Bilder
    python route.py ../Routen
    python upgrade.py ../GymWorld-10.17.11.zip

check.py ist ein Diagnoseprogramm. Ausgaben und Bilder prüfen, ein Exitcode allein genügt nicht. Fester Zufallsstart, reale Framezeiten variieren. Tests greifen gezielt auf App-Funktionen im iframe zu. Die Stufen werden direkt gesetzt, kein Nachweis für die Kaufkette. route.py als separaten kurzen Test ausführen. upgrade.py nutzt die unveränderte GitHub-ZIP und vergleicht Trainings-IDs und Inselwerte beim Wechsel des Service Workers.

## Ergebnisse
- Vier Aufnahmenpaare Tag/Nacht mit Sandbank, I 360×800, II 390×844, III 412×915, IV 375×667. Shop zeigt drei Lagerplätze und Platzkachel. motion-0 bis 5 im Abstand von etwa fünf Sekunden. Keine aufgezeichneten JS- oder Konsolenfehler im RC-Lauf.
- 76 Arten × Walk/Idle/Sleep × links/rechts ergaben 456 Zeichenaufrufe ohne Bereichsfehler. Keine leeren Blätter mehr. Ein Aufruf beweist weder korrekte Blickrichtung noch dauerhaft sichtbare Pixel nach Überdeckung.
- Rund 30 Sekunden Echtzeit auf IV, 1829 Updates und Bewegung von Karpador. Zusätzlich 3600 Schritte à 50 ms, zwei Minuten Tag und eine Minute Nacht, vier Figuren. 14400 eingeplante Zeichnungen, keine Bewegung zwischen zwei Schlafzuständen, kein Stillstand des Tiefseeschwimmers, keine vom eigenen Geländetest gemeldete ungültige Position. Schiggy 293 Schritte innerhalb von 35 Welteinheiten der Sandbank, vorher null. Kein Beweis für tatsächlichen Landkontakt, komplette Umrundung, unabhängige Kollisionsfreiheit oder korrekten Sprung. Wegende bei allen vier Stufen höchstens fünf Einheiten neben dem Zentrum. Popup bei 2,9 s still und bei 3,05 s wieder in Bewegung.
- Kauf +1, Rest 200. Upper-Testeinheit in IndexedDB, nach Export, Leeren der Testliste und Import wieder eine Einheit. Offline-Neuladen ergab eine Einheit und vier Figuren. Update von 10.17.11 auf RC mit gleicher Sitzungs-ID und identischem Inhalt aller vier Backup-Inselbereiche. Keine echte Gerätelastmessung. Weitere Grenzen in BUGS.md.

## Isolierte Inselvorschau
`python preview.py ../GymWorld-Test.html` erzeugt eine eigenständige HTML-Datei mit flüchtigem Speicher. Die Datei im Browser öffnen. Über die obere Leiste Stufe und Tageszeit wählen. Beim Neuladen beginnt der Test mit vier Figuren und 5000 Münzen neu. Keine echten Backups importieren.


## 10.17.13
python light_test.py prüft manuelle Auswahl, Neustart und Zeitgrenzen im frischen Edge-Profil. Für upgrade.py jetzt eine ZIP von 10.17.12-rc1 verwenden. Test mit einer Einheit und allen vier Inselbereichen erfolgreich.

## Daylo 1.0.0-alpha1

Geprüft mit frischem Chromium-Profil auf localhost, 390 × 844, nur synthetische Daten.

- Drei Aufgaben mit getrennten Plan- und Fälligkeitsdaten anlegen, Einkauf per Komma ergänzen, Rezeptlink und Einsatz speichern, Status ändern. Nach Neuladen Einträge prüfen. Beim Wechsel der Systemdarstellung Home hell und dunkel prüfen.
- Ganzkörper starten, Ziel durch langes Drücken ändern, Wiederholung eintragen, Übung abhaken und wieder aufklappen. Nur diese Übung abschließen. Belohnung direkt sichtbar, Details eingeklappt.
- Backup exportieren, Kopie ohne daylo als simulierten Altstand importieren, danach vollständiges Backup einlesen. Aufgabe abhaken, offline neu laden. Haken und geändertes Wiederholungsziel blieben erhalten.
- JavaScript-Syntax geprüft. Alle 236 eingebetteten Insel-PNGs mit Pillow verifiziert.

Offen bleiben Tests auf einem echten Android-Gerät und mit historischen Backups einschließlich umfangreicher Inselstände.

## Daylo 1.0.0-alpha2

Frisches Chromium-Profil auf localhost, synthetische Daten. Home dunkel und hell sowie Gym hell geprüft. Bei 320, 390 und 430 Pixeln mittiger Inselknopf und kein horizontaler Überlauf. Insel aus Gym geöffnet und per Zurück zu Gym zurückgekehrt. Je einen Apfel auf Home vor und nach dem Shake in Gym erfasst. Nach Neuladen alle drei Häkchen sichtbar, beide Tageslimits gesperrt und 60 Coins vorhanden. Datumsprüfung mit veraltetem Anzeigedatum aufgerufen. Keine JavaScript-Fehler im abschließenden Lauf. Alle 236 Insel-PNGs verifiziert.

## Daylo 1.0.0-alpha3

- node tests/shopping.cjs prüft Mengen, Tippfehler, Umlaute, Abteilungen und manuelle Regeln.
- Chromium mit frischem Profil auf localhost, synthetische Liste mit neun Artikeln. Abteilung für Kiwano festlegen, Reihenfolge ändern, Einkauf starten, Artikel abhaken und zurückholen. Über Fertig und Zurück verlassen. Freie Liste mit Komma im Titel eines Eintrags prüfen. Offline neu laden und Zuordnung sowie Haken kontrollieren.
- Einkaufsmodus bei 320, 390 und 430 Pixeln auf horizontalen Überlauf geprüft. Alle 236 eingebetteten Insel-PNGs verifiziert. Vibration und dauerhaft aktives Display auf Android noch am Gerät testen.

## Daylo 1.0.0-alpha4

node tests/household.cjs und node tests/shopping.cjs bestanden. JavaScript-Syntax geprüft. Alle 236 eingebetteten Insel-PNGs gegenüber Alpha 3 bytegleich und mit Pillow verifiziert.

Frisches Chromium-Profil auf localhost, synthetische Daten. Zimmer und Bad, Doppeltipp beim Müll und ein weiterer Müllgang ergaben 76 Coins und 76 Insel-XP. Home mit einem fälligen Bad und 29 Prozent Zimmer geprüft. Vorzeitiges Aufräumen am simulierten Folgetag ergab 106 Coins und eine neue Sieben-Tage-Frist. Wiederholte Zustellung desselben Belegs, zweimaliger Import und Offline-Neustart beließen den Kontostand bei 106. Badintervall von zehn Tagen blieb erhalten. Kein horizontaler Überlauf bei 320, 390 und 430 Pixeln. Android-Gerätetest offen.

## Daylo 1.0.0-alpha5

node tests/tasks.cjs, node tests/shopping.cjs und node tests/household.cjs bestanden. Unter anderem Monatsende, Schaltjahr, verpasste Wiederholungen, relative Erinnerung und Altformat geprüft. JavaScript-Syntax geprüft. Alle 236 Insel-PNGs verifiziert und bytegleich zu Alpha 4.

Frisches Chromium-Profil auf localhost, synthetische Eingaben. Systemmeldungen im Testprofil erlaubt. Fällige Erinnerung als Hinweis in Daylo und einmal über die Service-Worker-Registrierung geprüft. Aufgabe abgehakt, zurückgenommen und erneut abgehakt. Genau eine Folgeaufgabe und eine Gutschrift. Einkauf ohne Gutschrift. Karten verschoben und ausgeblendet. Export, Import und Offline-Neustart mit gespeicherten Einstellungen und unverändertem Guthaben. Weiterer Abschluss offline verbucht. Home bei 320, 390 und 430 Pixeln ohne horizontalen Überlauf. Android-Gerät und Hintergrundzustellung offen.

## Daylo 1.0.0-alpha6

Alle vier Node-Tests unter tests/ bestanden. Alle 236 Insel-PNGs bytegleich zu Alpha 5 und mit Pillow verifiziert.
Im frischen Chromium-Profil auf localhost mit synthetischen Daten drei Exemplare derselben Form getestet. Bei doppelter Zustellung einer Aufgabe einmalig 2 XP für das Hauptmitglied und je 0,5 XP für die übrigen inklusive Reserve. Album mit allen 76 Formen und Silhouetten geprüft. Nur eines der Exemplare manuell entwickelt, bisherige Entdeckung erhalten. Auf Reserve-Mitglied gewechselt. Offline-Neustart mit Auswahl und XP-Bruchteilen, Album offline erreichbar. Android-Gerätetest offen.

## Daylo 1.0.0-alpha7

Alle fünf Node-Tests bestanden. tests/economy.cjs deckt 300 Altstände über 100 Level, die einmalige Umrechnung, alte Entwicklungsrechte, verzweigte Pfade, doppelte Kaufversuche und Speicherfehler ab. Alle 236 eingebetteten PNGs sind bytegleich mit Alpha 6 und mit Pillow verifiziert.

Frisches Chromium-Profil auf localhost mit synthetischem Altstand. Level 10 und offene Entwicklung blieben erhalten. Starterhaus zweimal ausgebaut, Scherox zweimal gekauft und Relaxo einmal. Die 2.600 Testcoins ergaben nach den Käufen 50 Coins. Obst, Shake und ein Training brachten 245 Coins und 245 Insel-XP. Nach Offline-Neustart blieben 295 Coins, das manuell entwickelte Exemplar, sein neuer XP-Stand und beide Gebäudestufen erhalten. Kein Test mit persönlichen Daten oder auf einem Android-Gerät.

## Daylo 1.0.0-alpha8

npm test mit sechs Testdateien bestanden. island.html bytegleich zum vorherigen Stand und alle 236 eingebetteten PNGs mit Pillow geprüft. In einem frischen Chromium-Profil auf localhost mit synthetischen Daten getestet. Aufgabe und Obst gespeichert, Datei exportiert, GymWorld v2 mit verändertem Coinstand importiert, Daylo-Aufgabe erhalten, Stand vor Import wiederhergestellt. V1 ohne Insel ersetzt die Insel nicht. Nach zehn simulierten Tagen bleiben sieben Tagesstände und die Sicherung vor Import verfügbar. Offline-Neustart erfolgreich.

Auf Android ausstehend sind ein Kaltstart ohne Internet, Export und Abbruch im Systemdialog, Import und Wiederherstellung, Kontrolle des Inselstands nach Neustart sowie ein Update mit gleicher Signatur. Keine echten Nutzerdaten für Entwicklungstests verwenden.

## Daylo 1.0.0-alpha9
Alle sieben Node-Testdateien bestanden. 236 PNGs verifiziert. In frischem Chromium auf localhost von GymWorld RC11a mit synthetischem Plan und 15 Coins auf Daylo gewechselt. Beide Werte blieben erhalten. Zweitägigen Trip mit Link, Uhrzeit und privaten Kosten erstellt, einen Tag ausgeblendet und Zwischenablage sowie abgefangenen WhatsApp-Text mit der Vorschau verglichen. Offline erneut geöffnet. Keine Nachrichten gesendet. APK mit Versionscode 9 und gleichem Signaturzertifikat wie Alpha 8 verifiziert. Installation und Android-Teilen auf realem Gerät noch offen.

## Alpha 10
Sieben Node-Testdateien und 236 eingebettete PNGs geprüft. Java-Test mit temporärem Signaturschlüssel simuliert unterbrochenen Download, falsche Signatur, abweichenden Hash, verspätete Aktivierung, Neustart ohne Bestätigung sowie beschädigten lokalen Stand. Chromium auf localhost mit simulierter Android-Brücke prüft automatischen und manuellen Abruf sowie die Startbestätigung. Offline-Notizen und Teilen mit abgefangener Nachricht erneut geprüft. Android-Build erfolgreich, Paketkennung, alle Webdateien, öffentlicher Schlüssel und Android-Signatur gegen Alpha 9 bzw. Quellen geprüft. Reales Gerät und echter Wechsel auf eine künftige signierte Version stehen aus.

## Alpha 11
Acht Node-Testdateien bestanden. Zuletzt erfasste Tagesbelohnung, Teamwechsel, Viertel-XP, Altstände und fehlendes Guthaben geprüft. Im frischen lokalen Chromium mit synthetischen Daten und abweichender Gerätezeitzone geprüft. Aufgabe ohne Frist auf Home auch nach Offline-Neustart, Liste behalten, nur abgehakte Einkäufe entfernen, Verdienstvorgabe für neue Einsätze, unveränderte gespeicherte Sätze und Widerruf auf Home und Gym. 236 PNGs unverändert und mit Pillow geprüft. Signiertes Upgrade von Version 10 auf 11 mit dem Java-Updater und erneutem Offline-Start simuliert. Kein physischer Android-Gerätetest.

## Alpha 12
Acht Node-Testdateien bestanden. Lokaler Chromium-Test mit erfundener München-Notiz, Zeitraum nachtragen, ungültiges Ende abweisen, bestehende Reise verschieben, Tagesausflug ohne Enddatum, Datumsanzeige nach Offline-Neustart. Kürzen und Jahreswechsel im Notiztest abgedeckt.

## Alpha 13
Acht Node-Testdateien bestanden. Synthetischen Plan auf localhost unter Alpha 12 gespeichert und nach Wechsel auf 13 einschließlich Offline-Neustart als JSON vollständig verglichen. Lesemodus, direktes Bearbeiten, private Links, Zurück-Funktion per JavaScript, Wischen über Jahreswechsel, Fristmarker und Reisetag geprüft. 236 PNGs unverändert. APK mit Code 13 gebaut, Webdateien und Update-Schlüssel im Paket geprüft, identische Signatur zu APK 10. Nativer Tastendruck auf einem realen Android-Gerät bleibt zu prüfen.

## Alpha 14
Neun Node-Testdateien bestanden. Synthetisches Profil in Chromium auf localhost von 13 auf 14 umgestellt. Geteilten Text und Zwischenablage auf private Links und einmalige Linktitel geprüft. Langdruck für Liste, Aufgabe, Notiz und Ordner, Löschen einer Liste mit Erhalt der restlichen Daten, Enter, Shift+Enter, leeren Punkt beenden, Rückgängig und Wiederholen geprüft. Dock-Navigation mit aktivem Training und gemerkter Aufgabenauswahl nach Offline-Neustart. Vorhandener Reiseplan nach Neustart als JSON identisch. 236 PNGs unverändert. Java-Update mit signiertem Paket und erneutem Start geprüft. Keine echte Handytastatur getestet.
