# GymWorld
Lies PROJECT.md, BUGS.md und die technischen Anforderungen in ANFORDERUNGEN.md. Entscheidungen hier fortschreiben. Arbeitsbranch verwenden. Keine Veröffentlichung oder Änderung an main ohne ausdrückliche Freigabe. Vor Änderungen Commit und unveränderte Quellkopie sichern. Nur frische Testprofile auf localhost, niemals echte Trainingsdaten. Schema, Schlüssel, Altstände, Kapazitäten und einmalige Gutschriften erhalten. Migrationen versionieren und rückwärts testen. Keine Änderung der Ökonomie ohne Rücksprache. Keine neuen laufenden Kosten. Pixelstil, vorhandene Assets und Smartphone-Hochformat erhalten. Keine große Südwelle. Keine globalen Ersetzungen in eingebetteten Bilddaten. PNG-Prüfsummen und Browserdarstellung testen. Bei Updates Cache und Ressourcen gemeinsam versionieren. Ergebnisse und offene Punkte verständlich dokumentieren.
## Daylo
Für die Entwicklung auf daylo/entwicklung gilt docs/gymworld-konzept.md. Daylo-Daten als optionalen Block daylo (Version 1) erhalten. Der Web-Prototyp verwendet die unveränderten GymWorld-Belohnungen. Keine persönlichen Daten, Backups oder lokalen Stundensätze ins Repository übernehmen.
Die Insel verbucht Obst und Shake zentral. Home und Gym zeigen dieselben Ereignisse an und führen keine eigenen Zähler.
Einkaufslogik bleibt lokal in shopping.js. Freie Listen nicht kategorisieren. Wörterbuch und Mengenerkennung mit node tests/shopping.cjs testen.
Haushalt nutzt eindeutige Belege in daylo.household.pending bis zur Inselbestätigung. Zimmer und Bad je einmal am Kalendertag, Müll je Erfassung. IDs bei Wiederholungen und Import beibehalten. Tests mit node tests/household.cjs.
Aufgaben verwenden pro Wiederholung eine eigene taskId. pendingTasks zusammen mit der Erledigung speichern und erst bei bestätigter Inselgutschrift entfernen. Listenartikel bleiben ohne Belohnung. Wiederholungstests mit node tests/tasks.cjs ausführen.
Album nutzt vorhandene Inselgrafiken. primaryUid bezeichnet genau ein Exemplar. Ohne Auswahl alte Verteilung verwenden, mit Auswahl 100 % für dieses Exemplar und je 25 % für alle übrigen einschließlich Reserve. Viertel-XP erhalten. Tests mit node tests/album.cjs.
Alpha 7: collection.curveVersion 2 nicht erneut umrechnen. Level, vorherige XP, relative Fortschritte und mögliche Altentwicklungen erhalten. Gebäudestufen liegen in shop.upgrades. ID 12 wegen abweichender Grafik ausgeblendet lassen. node tests/economy.cjs prüft Migration und Kaufgrenzen.

Insel-Redesign bis nach dem ersten Android-Release pausiert. Alpha 7 als Inselstand behalten. Offene Designentscheidungen stehen in docs/insel-nach-release.md.

Alpha 8 verwendet Capacitor 8. Das Android-Projekt wird aus scripts/android.mjs und native/ erzeugt. Keine Schlüssel oder generierten Projekte einchecken. Testpaket de.juliusrmx.daylo.test vom späteren Release trennen. Lokale Tagesstände liegen außerhalb der exportierten Nutzdaten. Alte GymWorld-Importe ohne Daylo-Block müssen bestehende Alltagsdaten erhalten.

Alpha 9 ist zur Veröffentlichung auf der bisherigen GymWorld-Adresse freigegeben. Notizen in daylo.notes sind optional. Freigaben nur als explizite Textauswahl erzeugen, private Blöcke vor jeder Summierung und Ausgabe auslassen. Persönliche Backups bleiben vollständig. Keine Testnachrichten versenden.

Alpha 10 mit signiertem Android-Updatekanal für main freigegeben. Bei künftigen Web-Releases Alpha-Nummer strikt erhöhen, Cache und Ressourcen versionieren, npm run release:web mit vorhandenem privatem Schlüssel ausführen und daylo-update.txt mit allen Webdateien atomar veröffentlichen. Niemals den privaten Schlüssel ins Repository übernehmen oder ersetzen. Siehe docs/android-updates.md.

Alpha 11 ist für main freigegeben. Undatierte offene Aufgaben auf Home zeigen, Listenartikel davon ausnehmen. Beim Abschließen eines Einkaufs ausschließlich bestätigte, abgehakte Einkaufsartikel entfernen. Tagesbelohnungen enthalten ab Alpha 11 die individuellen XP-Anteile für den Widerruf. Tests mit npm test. Notizordner und Sortierung sind optional im Daylo-Block.

Alpha 12 für main freigegeben. In Notizen rechts vom Ordner das bearbeitbare Reisedatum anzeigen. Den Zeitraum aus den datierten Abschnitten ableiten. Keine automatischen Erstellungszeitstempel im Editor oder in der Übersicht zeigen. Beim Verschieben und Kürzen alle Inhalte erhalten.

Alpha 13 für main freigegeben. Gespeicherte Notizen im Lesemodus öffnen, neue direkt im Editor. Darstellung und Aufklappen dürfen niemals Inhalte umschreiben. Linkziele beim Teilen nur nach Privat- und Abschnittsfilter ausgeben. Wochenleiste zeigt geplante Aufgaben, Fristen und datierte Notizen aus Daylo. Die native Zurück-Taste verwendet ab APK 13 dayloBack().

Alpha 14 für main freigegeben. Dock-Reiter öffnen ihre Hauptübersicht. listTab ist optional. Nur benutzerdefinierte Listen löschen und bestätigen, beim Entfernen von Ordnern Notizen behalten. Notizverlauf nur im Arbeitsspeicher, private Markierung bei Checklisten-Enter übernehmen. Linkblöcke beim Teilen ausschließlich im Links-Abschnitt.

Alpha 15 für main freigegeben. Die Android-Erweiterungen benötigen APK 15. Widget-Daten und Alarme sind aus den lokalen Aufgaben abgeleitet. Benachrichtigungen nur nach Aktivierung, Uhrzeit Europe/Berlin. Web-Updates für APK 10 bis 13 ohne AndroidTools weiter unterstützen. Beim Wochenwechsel Auswahl und angezeigte Woche getrennt halten. Alte Home-Karten inklusive house beim Import akzeptieren.

Alpha 16 für main freigegeben. Keine zusätzliche Datumszeile über der Woche. Beim Blättern Platz für Heute und die Markierungslegende konstant halten.

Alpha 17 für main freigegeben. Nur den Wochenstreifen beim Blättern ersetzen. Das Insel-iframe berücksichtigt die Systemränder des Hauptfensters. APK 17 hält Widget-Änderungen pro taskId mit Bestätigungstoken bis zur erfolgreichen lokalen Speicherung vor. Erledigte Aufgaben im Widget nur am Berliner Abschlusstag zeigen. Keine eigene Coin-Logik im Widget.

Alpha 18 für main freigegeben. Rezeptimport ist ein eigenständiges JSON-Format (daylo-recipe-v1), keine Sicherung. Bestehende Link-Rezepte beibehalten. Mengen ausschließlich aus Originalportionen berechnen. Der ChatGPT-Link enthält nur statische Anweisungen. Keine persönlichen Daten an den Prompt anhängen. Tests mit node tests/recipes.cjs.

Alpha 19 für main freigegeben. Der normale Screenshot-Button bleibt statisch. Nach expliziter Wahl der Rezeptaktion im Teilen-Menü dürfen der angezeigte Link und der editierbare Beschreibungstext zusammen mit der Rezeptanleitung an ChatGPT gehen. Sonstige Shares lokal halten. JSON-Eingänge per Android VIEW/SEND wie manuelle Rezeptimporte validieren, begrenzen und erst nach Bestätigung speichern.

Alpha 20 für main freigegeben. Jahres- und Monatsstatistik aus unveränderten Einsätzen berechnen, je Einsatz auf Cent runden. Filter nur im Arbeitsspeicher. Tests mit node tests/work.cjs.

Alpha 21 auf dem Arbeitsbranch. Einkaufsverlauf lokal auf 100 Produktnamen begrenzen. Kochmodus hält nur bei sichtbarem Rezept den Bildschirm aktiv, über AndroidTools ab APK 21 oder über die Browser-API. Keine dauerhafte Änderung der Geräteeinstellungen. Bisherige Trainingswerte bleiben in den Satzfeldern.

Alpha 22 einschließlich Alpha 21 für main freigegeben. Für Einkauf nur drei sichtbare Gruppen aus der bisherigen Route ableiten, alte Zuordnungen und Speicherformat erhalten. Leeren wirkt sofort auf alle Artikel der Einkaufsliste. Rückgängig hält die letzte geleerte Liste im Arbeitsspeicher bis zum nächsten Leeren oder Neustart. Teilen enthält ausschließlich offene Artikel. Die native Displayfunktion ab APK 21 ist im Einkaufsmodus aktiv, ältere Versionen verwenden die Browser-API.

Alpha 23 für main freigegeben. Reisen und Sammlungen verwenden weiterhin daylo.notes (Version 1). Ohne explizites area sind datierte Pläne und Reiseordner Reisen, sonst Sammlungen. Kein Umschreiben beim Öffnen. Optionale Felder area, cover, packingList, block.place und daylo.savedPlaces erhalten. Private Blöcke von Reisekarte und Offline-Export ausschließen. Katalog und Bildnachweise in journey.js und scenery.js. Bewertungen nur als datierte Momentaufnahme mit Quelle. Leaflet 1.9.4 (BSD-2-Clause, Lizenz in leaflet.js). Keine OSM-Kacheln für Offline-Downloads sammeln. GPX nur auf lokale Auswahl anzeigen. Gesamtgröße des signierten Kanals unter 16 MiB halten. Ab APK 23 ungefähre Standortabfrage auf Wunsch sowie HTML-Dateiausgabe für Reisemappen.

Alpha 24 für main freigegeben. Reisen bleiben ein einfacher Planer mit eigenen Titelbildern, Tagesabschnitten, Packlisten und lokalem Export. Sammlungen unter Listen behalten. Entdecken, Wanderkatalog, Karten, Standortzugriff, GPX und Wetter entfernt. Das Datenformat bleibt unverändert. Alte savedPlaces nur bei vorhandenen Einträgen als ausklappbare Links unter Sammlungen anzeigen. Keine automatischen Änderungen an Reiseblöcken.

Alpha 25 für main freigegeben. Passwortschutz für freie Listen und Sammlungen unter daylo.locked. Titel und Inhalte verschlüsseln, auch in lokalen Sicherungen bei gleichem Listennamen oder gleicher Sammlungs-ID. Frühere externe Exporte bleiben unverändert. Kein Passwortreset. Private Änderungen vor dem App-Wechsel mit „Speichern & sperren“ sichern. Tests mit node tests/private.cjs.

Alpha 26 für main freigegeben. Neue private Listen und Sammlungen mit 4 bis 12 Ziffern schützen, führende Nullen erhalten. Verschlüsselte Einträge Version 1 mit bisherigem Passwort öffnen und nur auf Wunsch auf Version 2 umstellen. Frühere Sicherungen behalten den damaligen Schutz. Browser-Test mit Alpha-25-Verschlüsselung, PIN-Wechsel und Neustart bestanden.

Alpha 27 für main freigegeben. Rückgängig für die letzte Aktion fünf Sekunden lang, private Eingaben nur im offenen Dialog. releaseNotes in app.js je Version um kurze Funktionsänderungen ergänzen, aktuellste zuerst. Einmalige Anzeige beim Versionswechsel und Verlauf ab Alpha 15 in Einstellungen. Browser-Test und Offline-Neustart bestanden.
