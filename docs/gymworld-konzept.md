# GymWorld für den Alltag

GymWorld wächst im bestehenden Gymtracker-Repository zur App für die Alltagsorganisation. Gym bleibt ein Modul. Training und erledigte Haushaltsaufgaben bringen Coins für denselben Kontostand. Die Coins lassen sich auf der bestehenden Insel ausgeben.

## Funktionen

- **Listen und To-dos.** Eigene Listen anlegen, Aufgaben und Einkaufsartikel abhaken und Mengen für Einkäufe erfassen.
- **Haushalt.** Aufgaben bei Bedarf wiederholen lassen und pro erledigtem Termin einmal Coins vergeben.
- **Essensplaner.** Gerichte für einzelne Tage planen und fehlende Zutaten auf die Einkaufsliste übernehmen.
- **Rezeptideen.** Ideen mit Titel, Link oder Notiz speichern, später Zutaten ergänzen und Gerichte in den Essensplan übernehmen.
- **Android-Homescreen.** Aufgaben und Einkaufsartikel direkt außerhalb der App abhaken. Eine spätere Inselansicht kann ein aktuelles Standbild und den Coinstand zeigen.

## Reihenfolge

1. In der bestehenden Web-App eine Einkaufsliste und eine Haushaltsaufgabe mit Coin-Belohnung umsetzen.
2. Früh eine installierbare Android-Version mit Capacitor und einem ersten nativen Widget testen. Einen bestehenden Backup-Export importieren und prüfen, ob Trainingsdaten und Inselstand erhalten bleiben.
3. Essensplaner, Rezeptideen und Zutatenübernahme ergänzen.

## Updates mit Codex

Web- und Android-Code bleiben im selben GitHub-Repository. Für Fehlerkorrekturen kann Codex Änderungen in einem Branch vorbereiten, Prüfungen ausführen und einen Pull Request erstellen. App und Widget sollen dieselben Regeln fürs Abhaken und für Coins verwenden. Automatische Prüfungen sollen doppelte Belohnungen und Fehler beim Import älterer Backups erkennen.

GitHub Actions soll nach dem Zusammenführen eine aktualisierte APK bauen. Für persönlich installierte APKs erfolgt das Update auf dem Handy manuell. Dieselbe App-ID und Signatur ermöglichen eine Installation über die bisherige Version.

Die genaue Höhe der Haushaltsbelohnungen ist offen. Der aktuelle Vorschlag sieht für das Abhaken einzelner Einkaufsartikel keine Coins vor.

## Home und Schnellzugriff

Die feste Navigation zeigt Listen, Essen, Home, Gym und Insel. Home ist mittig hervorgehoben. Oben stehen App-Name, Coinstand und Einstellungen. Die Akzentfarbe ist wählbar, standardmäßig Mint. Hell- und Dunkelmodus können nachts automatisch wechseln.

- Die Wochenleiste zeigt die Aufgaben des ausgewählten Tages. Termine bleiben in Google Kalender.
- Heute zeigt fällige und eingeplante Aufgaben einschließlich Haushalt, überfällige zuerst. Erledigte Einträge lassen sich einklappen. Ein Balken zeigt den Tagesfortschritt.
- Anstehend zeigt alle weiteren offenen Fristen chronologisch bis zur letzten, ohne Zeit- oder Mengenbegrenzung. Doppelte Einträge vermeiden.
- Haushalt und Wochenfortschritt erhalten zwei kleine, ausblendbare und verschiebbare Karten.
- Das schwebende Plus unten rechts öffnet von unten eine Auswahl mit Aufgabe, Einkaufsartikel und Neue Liste. Eine Liste wie „Geburtstagsgeschenke“ lässt sich direkt benennen und anschließend befüllen.

## Aufgaben und Fristen

Nur der Titel ist Pflicht. Geplanter Tag und Fälligkeitsdatum sind unabhängig. Eigene Kategorien mit Farbe und Symbol sowie optionale lokale Android-Erinnerungen vor der Frist sind vorgesehen.

Mit Frist zählt das Datum. Wichtig und Dringend werden zusätzlich durch Symbole hervorgehoben. Ohne Frist werden Aufgaben nach Dringend, Wichtig und Normal sortiert.

Auch selbst erstellte Aufgaben bringen eine kleine einheitliche Belohnung. Vorschlag zur Abstimmung: 1 Coin pro abgeschlossener Aufgabe, unabhängig von Priorität und Aufwand. Pro Wiederholung zählt der Abschluss einmal, auch beim erneuten Abhaken über App oder Widget.
