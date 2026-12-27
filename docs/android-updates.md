# Android-Updates ab Alpha 10

Die APK nutzt weiterhin https://localhost und den bestehenden Datenspeicher. Beim Start, nach Wiederherstellung der Verbindung und bei Rückkehr nach 15 Minuten prüft Daylo den signierten Stand unter raw.githubusercontent.com/juliusrmx-coder/Gymtracker/main/daylo-update.txt. Die App sendet keine Nutzdaten. GitHub sieht Verbindungsdaten wie die IP-Adresse. Einstellungen → App-Updates erlaubt eine sofortige Prüfung.

Der Versionscode der APK entspricht der mitgelieferten Webversion. Änderungen an Android selbst erfordern weiterhin eine APK. Die Mindestversion in scripts/release.mjs nur anheben, wenn eine native Änderung zwingend nötig ist. Beim Bau einer neuen APK die Vorgabe in scripts/android.mjs oder DAYLO_VERSION_CODE passend setzen.

## Veröffentlichung

1. Webdateien in scripts/web.mjs pflegen. Neue Versionsnummer 1.0.0-alphaN in package.json, Lockdatei, app.js, index.html und sw.js setzen. Keine bereits veröffentlichte Nummer erneut verwenden.
2. npm run release:web erzeugt das signierte Manifest. DAYLO_SIGNING_KEY benennt den privaten P-256-Schlüssel, standardmäßig außerhalb des Repositorys in ../.daylo-signing/updates.pem. Der öffentliche Schlüssel in native/updates.pub muss zum eingebauten Schlüssel passen. Bei Verlust des privaten Schlüssels wird eine neue APK nötig.
3. npm test und die folgenden Befehle mit JDK 21 ausführen.

```sh
javac -d /tmp/daylo-unit native/DayloUpdates.java tests/UpdatesTest.java
java -cp /tmp/daylo-unit de.juliusrmx.daylo.UpdatesTest
```

4. Nur nach Freigabe den vollständigen geprüften Stand einschließlich daylo-update.txt gemeinsam auf main veröffentlichen. Mit dem Argument live prüft der Java-Test zusätzlich den Kanal.

Nach vollständiger Prüfung aller SHA-256-Werte wird das Paket im privaten App-Verzeichnis für den nächsten Start aktiviert. Bei nicht zusammenpassenden Dateiversionen während der GitHub-Cache-Aktualisierung später erneut prüfen. Keine laufenden Trainings unterbrechen. Bleibt die Startbestätigung von App und Insel aus, beim nächsten vollständigen Prozessstart auf die vorherige Version zurückfallen. Der Mechanismus setzt nur die Programmdateien zurück. Datenänderungen müssen rückwärtskompatibel bleiben.

## Alpha 15

Die Test-APK mit Versionscode 15 über die vorhandene Test-App installieren. Vorher in Einstellungen einen Export anlegen. Eine Deinstallation entfernt lokale Daten und automatische Sicherungen. Nach dem Update Daylo einmal öffnen.

- Im Launcher über die Widget-Auswahl Aufgaben hinzufügen und an den Rändern skalieren. Die Vorschau zeigt je nach Platz bis zu 40 offene Aufgaben. Antippen öffnet die Aufgabenansicht zum Abhaken. Gym öffnet ein laufendes Training oder die Trainingsauswahl. Insel zeigt den zuletzt synchronisierten Münzstand.
- Unter Einstellungen → Systemmeldungen einschalten und Android den Zugriff erlauben. Eine Uhrzeit unter „Erinnerung“ setzen. Allein eine Frist erzeugt keine Meldung. Android kann Alarme im Energiesparmodus verzögern. Nach erzwungenem Stopp Daylo erneut starten.
- Android-Teilen mit einem Weblink als Text öffnet die Auswahl für neue oder vorhandene Notizen, Reisen und Rezepte. Bei Reisen den Abschnitt wählen und speichern.
- Im Browser bleiben die Android-Erweiterungen ausgeblendet. Ältere APKs erhalten das signierte Webupdate und behalten ihre bisherigen nativen Funktionen.

Geräteprüfung für das Release umfasst Widget-Größe nach Launcherwechsel, Benachrichtigungen nach Neustart und bei gesperrtem Bildschirm sowie einen geteilten Link bei kaltem und warmem Start. Diese Prüfungen sind auf einem Android-Gerät noch offen.

## Alpha 17

Die scrollbare Aufgabenliste erfordert das Update auf APK 17. Danach Daylo einmal öffnen. Bei einem veralteten Launcher-Layout das Widget entfernen und erneut platzieren. Die App dabei installiert lassen.

- Der Kreis ändert den Status direkt im Widget. Titel und Aufgabentext öffnen die Übersicht. Das Plus startet die Schnelleingabe.
- Das Widget blendet Erledigtes nach dem Berliner Tageswechsel aus. Android kann die Aktualisierung im Standby verzögern. Gespeicherte Einträge bleiben im Verlauf.
- Das Widget speichert die letzte Änderung je Aufgabe lokal. Beim nächsten Abgleich mit der App verarbeitet Daylo diese über die bestehende Aufgabenlogik einschließlich Wiederholungen und Belohnungen. Vor erfolgreichem Speichern wird keine Änderung quittiert.
- Die Webversion aktualisiert bei Wischgesten nur die Woche. Fensterabstände für die Insel kommen aus dem Hauptdokument.

Offener Gerätetest für Android umfasst Start aus einem Widget nach Prozessende, erneutes Abhaken, Tageswechsel im Energiesparmodus und die Systemleisten am tatsächlichen Bildschirm.
