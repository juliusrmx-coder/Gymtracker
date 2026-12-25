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
