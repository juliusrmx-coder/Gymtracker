# Daylo-Rezepte ab Alpha 18

Unter Mehr → Rezepte öffnet „Mit ChatGPT erstellen“ einen ChatGPT-Link mit einer festen Anleitung. Falls der Client den Parameter q ignoriert, lässt sich die Anleitung über das Fragezeichen kopieren. Screenshots werden vom Nutzer selbst im Chat ausgewählt. ChatGPT benötigt für die Dateierstellung und Bilder passende Funktionen. Daylo verarbeitet die fertige Datei lokal.

„Importieren“ legt nach Prüfung und Speichern einen Eintrag an. „Zutaten importieren“ in einem vorhandenen Rezept übernimmt Zutaten in dieses Rezept und erhält den bisherigen Link, Namen und ein vorhandenes eigenes Foto. Die Mengenanzeige skaliert ohne Überschreiben des Grundrezepts. Link-Rezepte ohne Foto können die Instagram-Bildadresse des Beitrags abrufen. Das übermittelt die Beitragskennung und Verbindungsdaten an Instagram. Gesperrte Vorschauen lassen sich durch ein eigenes Foto ersetzen.

Das UTF-8-JSON-Objekt hat die Pflichtfelder format (daylo-recipe-v1), title, servings (1 bis 999) und ingredients (1 bis 300 Zeilen). Pro Zutat sind name, amount (positive Zahl oder null bei freier Angabe) und unit nötig. group ist optional. Bei null steht der Mengenhinweis in unit. Optionale Strings sind steps, meta, nutrition, credit, url (HTTP oder HTTPS) und image (JPEG-, PNG- oder WebP-Daten-URL mit höchstens 600000 Zeichen). Die Dateigröße ist auf 1,5 MB begrenzt. Die App akzeptiert Rezeptdateien getrennt vom vollständigen Datenimport.

## Teilen ab Alpha 19

Unter Android einen Beitrag oder eine Webseite als Text an Daylo teilen. Daylo zeigt den Link und den mitgelieferten Text. Vor „Als Rezept mit ChatGPT öffnen“ kann der Text ergänzt oder gelöscht werden. Nur diese Aktion öffnet ChatGPT mit Link und Beschreibung als Teil der URL. Die URL kann im Browserverlauf stehen. Nur öffentliche Links ohne Zugangsdaten verwenden. Bei sehr langen Beschreibungen oder fehlender Textübernahme die Anleitung kopieren und in den Chat einfügen. Daylo selbst meldet sich nicht bei Instagram an. Falls die Beschreibung fehlt, im selben Chat einen Screenshot der aufgeklappten Beschreibung senden.

Die von ChatGPT erzeugte JSON-Datei herunterladen und über Android mit Daylo öffnen oder an Daylo teilen. APK 19 akzeptiert content-URIs mit application/json oder text/json. Fehlende Zuordnungen lassen sich über „Rezepte → Importieren“ umgehen. Der lokale Import zeigt zuerst die Vorschau. Erst „Speichern“ übernimmt das Rezept. Die geöffnete Teilen-Ansicht bietet bei fehlender Quelle eine Bestätigung für den Link an.

Geprüft mit simulierten Android-Eingängen im Browser, lokalen Rezeptdateien, signiertem Update und APK-Build. Echte Instagram-Freigaben, ChatGPT-App-Weiterleitung und Android-Dateiauswahl noch auf einem Gerät prüfen.
