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
