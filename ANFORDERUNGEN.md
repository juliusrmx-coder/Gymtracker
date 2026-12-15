## Änderung ab 10.18.0 · Vorrang vor früheren Vorgaben
Kein Feuer auf der Sandbank. Amphibien teilweise untertauchen und auf Sand sichtbar anlanden lassen. Alle Shopbereiche im kantigen Pixelstil der Ziele gestalten. Zusatzplatz als zwei Begleiter auf Gras mit goldenem Plus.

# GymWorld · Anforderungen ab V10.17.11

Kostenlose statische PWA für GitHub Pages, Schwerpunkt Smartphone im Hochformat. Bestehende Architektur erhalten. Keine kostenpflichtigen Dienste oder Werbung.

## 3. Datenschutz



- Abgeschlossene Trainingseinheiten
- Trainingspläne
- Übungen
- Gewichte
- Wiederholungen
- Sätze
- Dropsätze
- Trainingsdauer
- Persönliche Rekorde
- Kraftentwicklung
- Körpergewicht und Gewichtsverlauf
- Statistiken
- Kalendereinträge
- Münzen
- Erfahrungspunkte
- Spielerlevel
- Trainingsstreak
- Freigeschaltete Pokémon
- Individuelle Pokémon-Level und Erfahrungspunkte
- Pokémon-Entwicklungen
- Aktive Pokémon und Reserve-Pokémon
- Gekaufte Gebäude
- Insel-Ausbaustufen
- Zusätzliche Pokémon-Plätze
- Gekaufte Atmosphäre-Items
- Abgeschlossene Challenges
- Bereits abgeholte Belohnungen
- Ernährungseinträge

Die App verwendet meines Wissens IndexedDB und LocalStorage für unterschiedliche Datenbereiche. Bitte überprüfe das genau.

Es existiert außerdem eine Backup- beziehungsweise Exportfunktion.

Anforderungen:

1. Bestehende Speicherstrukturen zunächst vollständig dokumentieren.
2. Keine Datenbankschlüssel ohne geeignete Migration verändern.
3. Keine automatische Löschung vorhandener Daten.
4. Bei notwendigen Änderungen versionierte, rückwärtskompatible Migrationen verwenden.
5. Alte Backups sollen nach Möglichkeit weiterhin importierbar sein.
6. Updates dürfen nicht erneut Belohnungen für bereits abgeschlossene Aktivitäten vergeben.
7. Service-Worker- und Cache-Versionierung zuverlässig handhaben.
8. Vor Änderungen einen wiederherstellbaren Ausgangsstand sichern.
9. Tests ausschließlich mit Testdaten beziehungsweise Kopien durchführen.

Bitte niemals meinen echten Spielstand für Tests verändern.

## 4. Grundidee der App

GymWorld verbindet einen funktionalen Fitnesstracker mit einer animierten, individuell ausbaubaren Pokémon-Insel.

Durch reales Training, Ernährung und das Erreichen von Zielen verdient man Münzen und Erfahrungspunkte.

Mit diesen Münzen kann man:

- Die Insel erweitern.
- Pokémon kaufen.
- Zusätzliche Pokémon-Plätze freischalten.
- Gebäude errichten.
- Landschaftselemente kaufen.
- Atmosphäre-Items freischalten.

Die Insel soll langfristig wachsen und sich sichtbar entwickeln.

Training und Spiel übersichtlich trennen.

Die Trainingsoberfläche soll modern, funktional und übersichtlich sein.

Die Insel dagegen soll vollständig im klassischen 2D-Pixel-Art-Stil gestaltet sein.

Der bisherige Name lautet GymWorld.

Der Untertitel lautet:

**Dein Training. Deine Welt.**

## 5. Fitnesstracker – bestehende Funktionen

Die eigentliche Trainingsfunktion soll grundsätzlich erhalten bleiben.

Sie umfasst unter anderem:

- Erstellen und Bearbeiten von Trainingsplänen
- Individuelle Übungen
- Alternative Übungen
- Hinzufügen und Entfernen von Übungen
- Dokumentation von Sätzen, Wiederholungen und Gewichten
- Dropsätze
- Trainingszeitmessung
- Pausentimer
- Anzeige vorheriger Trainingsleistungen
- Fortschrittsanzeige
- Grüne Pfeile bei Leistungssteigerungen
- Trainingszusammenfassung
- Trainingskalender
- Nachträgliche Bearbeitung der Trainingsdauer
- Statistiken
- Körpergewichtsdokumentation
- Gewichtsprognose
- Backup und Wiederherstellung

Während einer Trainingseinheit sollen Übungen hinzugefügt, ausgetauscht oder entfernt werden können.

Dabei soll man auswählen können, ob die Änderung nur für die aktuelle Trainingseinheit oder dauerhaft für den Trainingsplan gilt.

Die Trainingszusammenfassung soll unter anderem anzeigen:

- Trainingsdauer
- Leistungssteigerungen
- Verdiente Münzen
- Verdiente Erfahrungspunkte
- Zusammensetzung der Belohnungen

Die Kraftentwicklung soll transparent anhand vergleichbarer Übungen berechnet werden.

Bitte die bestehende Implementierung analysieren und erhalten, sofern keine konkreten Fehler vorliegen.

## 6. Münzen, Erfahrungspunkte und Belohnungen

Das bestehende Belohnungssystem soll nicht eigenständig neu gestaltet werden.

Folgende Werte wurden im bisherigen Projektverlauf vereinbart. Bitte mit dem tatsächlichen Code abgleichen.

### Training

- Abgeschlossenes Training: 200 Coins und 150 XP
- Leistungssteigerung: 10 Coins und 5 XP pro entsprechender Übung
- Dropsatz-Bonus: 20 Coins und 10 XP, einmal pro Trainingseinheit

Belohnungen dürfen nicht durch nachträgliche Bearbeitung einer Trainingseinheit erneut ausgelöst werden.

### Trainingsstreak

Das Ziel sind mindestens zwei Trainingseinheiten pro Kalenderwoche.

Bei erfolgreicher Woche erhöht sich der Belohnungsmultiplikator für die darauffolgende Woche um 0,1.

Beispiel:

- Ausgangswert: ×1,0
- Erste erfolgreiche Woche: ×1,1
- Weitere erfolgreiche Woche: ×1,2

Bei einer nicht erfolgreichen Woche wird der Multiplikator zurückgesetzt.

Die genaue bestehende Berechnung und eventuelle Obergrenzen bitte überprüfen.

Der Multiplikator soll grundsätzlich die Trainingsbelohnungen betreffen und nicht unkontrolliert sämtliche anderen Belohnungen erhöhen.

### Ernährung

Ein Shake enthält bereits Obst.

Dieser enthält bereits Obst und zählt deshalb gleichzeitig als erste Obstportion.

Vereinbartes System:

- Shake: 30 Coins und 20 XP
- Erste zusätzliche Obstportion: 15 Coins und 10 XP
- Zweite zusätzliche Obstportion: 15 Coins und 10 XP

Damit maximal 60 Coins und 40 XP pro Tag über dieses Ernährungssystem.

### Körpergewicht

Für das erstmalige Erreichen eines neuen ganzen Kilogramms Körpergewicht wurde folgendes Belohnungssystem vereinbart:

- 50 Coins
- 40 XP

Jede Gewichtsstufe darf nur einmal belohnt werden.

Erneute Gewichtsschwankungen dürfen nicht zum wiederholten Erhalt derselben Belohnung führen.

### Levelaufstiege

Bisher vereinbarte Levelbelohnungen:

- Normales Level: 100 Coins
- Jedes fünfte Level: 250 Coins
- Jedes zehnte Level: 500 Coins
- Level 50: 1.000 Coins und exklusives Mewtu

Die höheren Belohnungen ersetzen die niedrigeren und werden nicht zusätzlich addiert.

## 7. Challenges und legendäre Pokémon

Die App besitzt Wochenziele, Monatsziele, Meilensteine und besondere Challenges.

Belohnungen sollen manuell abgeholt werden können.

Nicht abgeholte, bereits verdiente Belohnungen dürfen bei einem Wochen- oder Monatswechsel nicht verloren gehen.

Ein rotes Ausrufezeichen soll auf verfügbare Belohnungen aufmerksam machen.

Es gibt keine täglichen Trainingspflichten, da Regenerationstage sinnvoll sind.

### Legendäre Monats-Challenges

Im bisherigen Projektverlauf wurden unter anderem folgende Challenges vereinbart:

- Arktos: 6 Trainingseinheiten
- Zapdos: 15 Shakes
- Lavados: 3 persönliche Rekorde
- Raikou: 8 Trainingseinheiten
- Entei: Gewichtssteigerungen bei 3 Übungen
- Suicune: 3 erfolgreiche Wochenziele
- Regirock: 3 Unterkörpertrainings
- Regice: 3 Oberkörpertrainings
- Registeel: 3 zusätzliche Wochenziele
- Latias: 20 Obstportionen
- Latios: 12 Shakes und 15 Obstportionen
- Kyogre: 6 Trainingseinheiten und 10 Shakes
- Groudon: 5 Leistungssteigerungen
- Jirachi: 4 erfolgreiche Wochenziele

Zusätzliche Belohnung bei erfolgreicher legendärer Challenge: 200 Coins und 100 XP.

Die Challenges sollen rotieren. Nicht abgeschlossene Challenges können später erneut erscheinen. Bereits erfolgreich abgeschlossene exklusive Challenges sollen nicht wiederholt dasselbe Pokémon vergeben.

### Permanente Meilensteine

- Mew: 25 Trainingseinheiten
- Celebi: 10 erfolgreiche Trainingswochen
- Lugia: zweite Inselerweiterung
- Ho-Oh: dritte Inselerweiterung
- Rayquaza: 60 Trainingseinheiten
- Deoxys: 6 abgeschlossene legendäre Monats-Challenges
- Mewtu: Spielerlevel 50

Bitte diese Werte mit dem vorhandenen Code vergleichen. Bei Abweichungen zunächst dokumentieren, statt stillschweigend die Spielökonomie zu verändern.

## 8. Pokémon-System

Die Insel wird von animierten Pokémon bewohnt.

Der Schwerpunkt liegt auf beliebten Pokémon der ersten drei Generationen.

Es wurden bereits zahlreiche Pokémon-Sprites aus SpriteCollab beziehungsweise PMDCollab eingebunden.

Bitte vorhandene Sprites weiterverwenden und keine unnötigen externen Abhängigkeiten hinzufügen.

Die Pokémon sollen:

- Individuelle Level besitzen.
- Erfahrungspunkte sammeln.
- Sich freiwillig entwickeln können.
- Auf der Insel sichtbar herumlaufen.
- Schlafen und sich ausruhen.
- Teilweise schwimmen oder fliegen.
- Gelegentlich miteinander interagieren.

### Entwicklung

Für dreistufige Entwicklungsreihen gilt grundsätzlich:

- Erste Entwicklung auf Level 10
- Zweite Entwicklung auf Level 20

Für zweistufige Entwicklungsreihen grundsätzlich Level 10, wobei einzelne bestehende Ausnahmen erhalten bleiben sollen.

Entwicklungen sind freiwillig und kostenlos.

Aktive Pokémon erhalten volle Erfahrungspunkte.

Reserve-Pokémon erhalten die Hälfte.

### Pokémon-Interaktion durch Antippen

Beim Antippen eines Pokémon auf der Insel soll ein kleines Pixel-Art-Fenster erscheinen.

Es soll anzeigen:

- Name
- Aktuelles Level
- Nächstes Entwicklungslevel, sofern vorhanden
- Gegebenenfalls Erfahrungsfortschritt

Das Fenster soll etwa drei Sekunden sichtbar sein.

Das ausgewählte Pokémon soll währenddessen kurz stehen bleiben und anschließend sein vorheriges Verhalten fortsetzen.

Andere Pokémon bewegen sich normal weiter.

Das Fenster darf nicht hinter der XP-Anzeige oder außerhalb des sichtbaren Bildschirmbereichs erscheinen.

## 9. Inselgestaltung – grundlegende Designregeln

Die Insel ist das zentrale visuelle Element der App.

Ich möchte den ursprünglichen Stil der Insel aus der V06-Entwicklungsreihe grundsätzlich erhalten.

Besonders gut gefallen mir:

- Das ursprüngliche Pixel-Art-Haus
- Die tropische Landschaft
- Die unterschiedlichen Wasserfarben
- Die pixeligen Küstenlinien
- Die Palmen
- Die natürliche Anordnung der Landschaftselemente

Bitte keine grundlegende Neugestaltung ohne Rücksprache.

Die Insel soll nicht wie eine glatte Vektorgrafik aussehen.

Alle Elemente müssen dieselbe visuelle Pixelskalierung verwenden.

Insbesondere sollen keine großen, glatten Ellipsen, unpassenden Farbverläufe oder unterschiedlich großen Pixel verwendet werden.

Lichtschein darf weich sein, sofern er sich harmonisch in die Pixelwelt integriert.

Die Insel wird hauptsächlich im Smartphone-Hochformat betrachtet.

Die Kamera soll so eingestellt sein, dass die Insel und wichtige Landschaftselemente sichtbar bleiben und nicht von der XP-Anzeige oder anderen UI-Elementen verdeckt werden.

### Inselerweiterungen

Es gibt vier Inselstufen.

Bisher vereinbarte Erweiterungen:

- Stufe I: Ausgangsinsel
- Stufe II: Freischaltung ab Level 5, 400 Coins
- Stufe III: Freischaltung ab Level 12, 600 Coins
- Stufe IV: Freischaltung ab Level 20, 800 Coins

Die Insel soll mit den Erweiterungen tatsächlich größer werden.

Pokémon sollen dabei nicht künstlich verkleinert werden.

Bitte die bestehenden Größenverhältnisse und Kameraregeln überprüfen und erhalten.

## 10. Lagerfeuer und vier Lagerplatzstufen

Die Lagerplätze wurden in mehreren separaten HTML-Vorschauen ausführlich gestaltet.

Diese Grafiken wurden teilweise bestätigt, aber anschließend nicht zuverlässig in die vollständige App integriert.

Das muss systematisch überprüft werden.

### Stufe I – Natürlicher Lagerplatz

- Kleine natürliche Lichtung
- Lagerfeuer mit Steinumrandung
- Sichtbare Holzscheite
- Einfache niedrige Holzbänke
- Natürlicher Grasuntergrund
- Keine erhöhte Plattform

Die grüne Fläche um das Lagerfeuer darf nicht in den Sand oder das Meer hineinragen.

### Stufe II – Steinlagerplatz

- Einzelne unregelmäßige Steinplatten
- Natürlich in den Boden eingelassen
- Unterschiedliche Steingrößen
- Leichte Moos- und Alterungseffekte
- Keine künstliche runde Steinplattform
- Freier Bereich unmittelbar um das Feuer

### Stufe III – Erhöhter Steinlagerplatz

- Runde erhöhte Steinplattform
- Erkennbare räumliche Tiefe
- Niedrige Holzbänke ohne Rückenlehne
- Warme Laternen auf der Plattform
- Dunkler metallischer beziehungsweise bronzefarbener Feuerring
- Vier Treppenzugänge im Norden, Süden, Osten und Westen

Die Pokémon sollen die Plattform ausschließlich über die Treppen betreten und verlassen.

### Stufe IV – Marmor-Lagerplatz

- Erhöhte helle Marmorplattform
- Dezente Edelsteinverzierungen
- Dunklere blau-graue Sitzbänke
- Hochwertigere Laternen mit dunklen Metall- und Goldelementen
- Vier Treppenzugänge
- Größeres, eindrucksvolleres Lagerfeuer auf einem kleinen zentralen Sockel
- Kleine blaue Flammenzacken unmittelbar an der Flammenbasis

Die blaue Flamme darf nicht wie ein ovaler blauer Fleck aussehen.

Sie soll aus wenigen kleinen, natürlich geformten Zacken bestehen.

### Flammenanimation

Die zuletzt positiv bewertete Feueranimation wurde in den Lagerplatz-Vorschauen V14 und V15 entwickelt.

Wichtig:

- Mehrere Farbschichten von Rot über Orange und Gelb bis zum hellen Flammenkern.
- Innere Flammenschichten bleiben innerhalb der äußeren Flammenkontur.
- Keine dunkelgrauen Übergänge zwischen den Flammenfarben.
- Keine Farbschichten, die sich unnatürlich aus der Flamme herausbewegen.
- Sichtbare Holzscheite vor und hinter der Flamme.
- Räumlich korrekte Zeichenreihenfolge.
- Keine dunklen Nachtfilter über den eigentlichen Lichtquellen.
- Warme Beleuchtung der Steine, Sitzplätze und angrenzenden Bodenflächen.
- Leicht flackernde Umgebungsbeleuchtung.
- Etwas größerer Beleuchtungsradius, ohne übertriebene Helligkeit.

Die Lichtquellen sollen nachts weiterhin kräftig und natürlich aussehen.

## 11. Sitzplätze und Pokémon-Kapazität

Es soll zwischen der maximalen Anzahl aktiver Pokémon und der Anzahl der Sitzplätze am Hauptlagerfeuer unterschieden werden.

Der zuletzt gewünschte Ansatz ist:

- Inselstufe I: 4 Grundplätze
- Inselstufe II: 6 Grundplätze
- Inselstufe III: 8 Grundplätze
- Inselstufe IV: 10 Grundplätze

Pro Inselerweiterung automatisch zwei zusätzliche Pokémon-Plätze.

Zusätzliche Pokémon-Plätze können separat für jeweils 300 Coins gekauft werden.

Bereits erworbene Kapazitäten dürfen nicht reduziert werden, auch wenn ältere App-Versionen höhere Grundkapazitäten vergeben haben.

Am Hauptlagerfeuer sollen maximal zehn Pokémon-Sitzplätze vorhanden sein.

Weitere Pokémon können sich auf der Sandbank oder an anderen geeigneten Stellen aufhalten.

Die Holzbänke sollen tatsächlich benutzt werden.

Pokémon sollen auch tagsüber gelegentlich auf den Bänken sitzen.

Die Aufenthaltsdauer soll kurz sein, ungefähr zwei bis drei Sekunden, damit die Insel lebendig bleibt.

Nachts müssen die Pokémon nicht auf den Bänken schlafen. Sie dürfen sich zufällig verteilt rund um das Feuer oder an anderen geeigneten Stellen ausruhen.

Schlafende Pokémon dürfen sich nicht in Schlafposition über den Boden bewegen.

## 12. Sandbank

Die Sandbank ist ein separat kaufbares Landschaftselement.

Bisheriger Preis: 100 Coins, Freischaltung ab Level 3.

Sie soll eine kleine natürliche Insel in der Nähe der Hauptinsel darstellen.

### Gestaltung

- Sandfläche
- Mehrere abgestufte Wasserfarben
- Dieselbe Pixeldichte wie die Hauptinsel
- Pixelige Küstenlinien
- Eine Palme
- Erkennbare Fächer- und Spiralmuscheln
- Kleine Felsen
- Kleines animiertes Lagerfeuer

Die Muscheln sollen nicht wie abstrakte Balken oder geometrische Symbole aussehen.

In früheren Vorschauen gab es bereits bessere Muschelgrafiken. Diese sollen nach Möglichkeit wiederverwendet werden.

Auch die Muscheln auf der Hauptinsel sollen zu diesem Stil passen.

### Position und Größe

Die Sandbank darf:

- Nicht mit der Hauptinsel überlappen.
- Nicht von der XP- und Levelanzeige verdeckt werden.
- Nicht außerhalb des sichtbaren Bildschirmbereichs liegen.
- Kein zusätzliches Herauszoomen der gesamten Insel erzwingen.

Bei Inselstufe I und II soll die Sandbank möglichst ihre ursprüngliche Größe behalten.

Bei Stufe III und IV darf sie bei Bedarf verkleinert oder geeignet positioniert werden.

Zwischen den hellblauen Flachwasserzonen der beiden Inseln soll ein sichtbarer dunkelblauer Wasserstreifen verbleiben.

Die Dekorationen dürfen proportional angepasst werden, die Pokémon jedoch nicht.

### Pokémon auf der Sandbank

Amphibische Pokémon wie Schiggy sollen gelegentlich zur Sandbank schwimmen, dort kurz an Land gehen und anschließend wieder weiterschwimmen.

Reine Wasser-Pokémon wie Karpador sollen im Wasser bleiben.

Nachts sollen sich Pokémon gelegentlich in der Nähe des kleinen Lagerfeuers aufhalten.

Die Sandbank soll nicht nur dekorativ sein, sondern tatsächlich in das Bewegungsverhalten integriert werden.

## 13. Pokémon-Animationen – wichtigster technischer Problembereich

Dies ist einer der Hauptgründe für den Wechsel zu Codex.

Über zahlreiche Updates hinweg gab es immer wieder erhebliche Animationsfehler.

### A. Unsichtbare Pokémon

Pokémon wurden wiederholt zeitweise unsichtbar und erschienen anschließend wieder.

In den letzten Versionen scheint die Sichtbarkeit deutlich verbessert worden zu sein.

Bitte diese Verbesserung unbedingt erhalten.

Frühere Untersuchungen deuteten auf leere oder ungeeignete Animationsframes innerhalb der Sprite-Sheets hin.

Bitte die tatsächliche Ursache überprüfen.

Mögliche Fehlerquellen:

- Leere Animationsframes
- Falsche Sprite-Koordinaten
- Falsche Frame-Größen
- Falsche Animationsreihen
- Nicht geladene Bilddateien
- Fehlerhafte Ersatzanimationen
- Falsche Canvas-Zeichenreihenfolge
- Clipping
- Falsche Alpha-Werte
- Nicht zurückgesetzte Canvas-Transformationen
- Fehlerhafte Zustandswechsel

Bitte nicht einfach erneut eine oberflächliche Ersatzanimation hinzufügen.

Die Sprite-Verarbeitung soll systematisch untersucht werden.

Es soll für jedes Pokémon und jeden verwendeten Animationszustand eine zuverlässig sichtbare Darstellung geben.

Ein Pokémon darf nicht ohne beabsichtigten Grund vollständig verschwinden.

### B. Laufrichtungen

Pokémon liefen teilweise rückwärts oder seitwärts entgegen ihrer Blickrichtung.

Außerdem sehen manche Animationen von vorne oder hinten sehr schlecht aus, teilweise wie ein dünner Strich.

Deshalb möchte ich grundsätzlich nur seitliche Sprite-Ansichten verwenden.

Auch wenn sich ein Pokémon geometrisch nach Norden oder Süden bewegt, soll eine geeignete seitliche Ansicht verwendet werden.

Die linke und rechte Blickrichtung müssen korrekt sein.

Bitte die tatsächlichen Sprite-Sheet-Richtungen überprüfen, statt pauschal anzunehmen, dass alle Sprites dieselbe Reihenfolge besitzen.

### C. Schlaf- und Laufanimationen

Aktuell beziehungsweise in früheren Versionen kam es vor, dass sich Bisasam in seiner Schlafposition über die Insel bewegte.

Das darf nicht passieren.

Die Zustände müssen sauber voneinander getrennt werden:

- Gehen
- Stehen
- Sitzen
- Schlafen
- Schwimmen
- Fliegen
- Interagieren
- Spezialeffekte

Schlafende Pokémon bleiben stehen.

Sobald ein Pokémon wieder läuft, muss eine passende Laufanimation verwendet werden.

Ein normales Boden-Pokémon darf nicht durch eine fehlende oder falsche Animation über den Boden schweben.

Bei Schiggy war dieses Problem besonders auffällig.

Ich wünsche mir eine robuste Zustandssteuerung, die verhindert, dass sich Bewegungslogik und Animationszustand widersprechen.

### D. Karpador und reine Wasser-Pokémon

Karpador soll sich rund um die gesamte Insel bewegen.

In früheren Versionen schwamm es fast ausschließlich im Norden oder bewegte sich zeitweise überhaupt nicht.

Anforderungen:

- Kontinuierliche natürliche Schwimmbewegung.
- Ziele im Norden, Süden, Osten und Westen.
- Beim normalen Schwimmen nur ungefähr die obere Hälfte des Körpers sichtbar.
- Gelegentliche Sprünge aus dem Wasser.
- Während des Sprungs darf der gesamte Körper sichtbar sein.
- Anschließend wieder eintauchen.
- Keine permanenten Sprungbewegungen auf der Wasseroberfläche.
- Kein Schwimmen durch die Hauptinsel.
- Kein Schwimmen durch die Sandbank.
- Ausreichender Abstand zu Felsen und Küsten.
- Kein Verschwinden hinter der Sandbank oder unter der XP-Anzeige.
- Auch nachts weiterhin schwimmen.

Dasselbe Grundprinzip gilt für andere reine Wasser-Pokémon wie Garados und Kyogre.

Bitte das Verhalten über einen längeren Zeitraum im Browser beobachten.

### E. Schiggy und amphibische Pokémon

Schiggy soll sowohl an Land laufen als auch schwimmen können.

Es soll nicht zu lange auf der Insel herumstehen oder auf Sitzbänken verweilen.

Ich möchte häufiger beobachten können, wie es schwimmt, die Sandbank besucht und anschließend wieder zurückkehrt.

Die Laufanimation soll tatsächlich sichtbar sein.

Schiggy darf nicht wie ein fliegendes Pokémon über dem Boden schweben.

### F. Fliegende Pokémon

Nur Pokémon mit geeigneten vorhandenen Animationen sollen tatsächlich fliegen.

Bisher vereinbarte Flug-Pokémon sind unter anderem:

- Smettbo
- Arktos
- Zapdos
- Lavados
- Ho-Oh
- Wablu
- Altaria
- Brutalanda

Diese sollen zwischen normalen Bodenbewegungen und gelegentlichen Flugphasen wechseln.

Andere Pokémon sollen nicht allein deshalb fliegen, weil sie theoretisch fliegen könnten.

Wenn keine passende Sprite-Animation existiert, soll eine glaubwürdige Bodenbewegung oder ein dezentes Schweben verwendet werden.

Bitte vorhandene artspezifische Entscheidungen erhalten.

## 14. Kollisionen und räumliche Darstellung

Pokémon sollen sich glaubwürdig durch die Landschaft bewegen.

Sie dürfen nicht:

- Durch Palmenstämme laufen.
- Über Gebäude laufen.
- Durch Felsen laufen.
- Durch das Lagerfeuer laufen.
- Durch unzugängliche Plattformkanten laufen.
- Durch andere Pokémon hindurchlaufen.
- Durch die Sandbank schwimmen, wenn sie reine Wasser-Pokémon sind.

Palmenkronen dürfen Pokémon teilweise verdecken, wenn diese tatsächlich räumlich dahinter stehen.

Das ist etwas anderes als eine fehlende Kollisionsbarriere am Stamm.

Die Zeichenreihenfolge soll räumlich korrekt sein.

Bei erhöhten Lagerplätzen müssen Treppen tatsächlich in die Wegfindung integriert werden.

Bitte prüfen, ob die bestehende Wegfindung dafür geeignet ist oder strukturell verbessert werden muss.

## 15. Pokémon-Interaktionen

Die Insel soll sich lebendig anfühlen.

Pokémon sollen nicht ausschließlich zufällig und unabhängig voneinander herumlaufen.

Gewünschte gelegentliche Interaktionen:

- Zwei Pokémon bleiben voreinander stehen.
- Sie begrüßen sich.
- Sie schauen sich an.
- Ein Pokémon folgt einem anderen kurz.
- Zwei Pokémon spielen miteinander.
- Sie ruhen sich nebeneinander aus.
- Wasser-Pokémon schwimmen umeinander.
- Ein Pokémon nähert sich neugierig einem anderen.

Herzen sollen selten auftreten.

Ein Herz darf nur erscheinen, wenn zwei Pokémon tatsächlich nahe beieinander stehen und sich ansehen.

Nicht permanent Herzen über einzelnen Pokémon anzeigen.

Interaktionen sollen freiwillig und kurz sein.

Anschließend gehen die Pokémon wieder ihrem normalen Verhalten nach.

Es gibt keine zusätzlichen Coins oder XP für diese automatischen Interaktionen.

### Spezialeffekte

Einige Pokémon besitzen kleine Spezialeffekte, beispielsweise Feuerfunken.

Diese sollen:

- Ausschließlich in die tatsächliche Blickrichtung ausgestoßen werden.
- Aus mehreren kleinen animierten Partikeln bestehen.
- Sich natürlich verteilen.
- Nicht wie ein einzelner gerader Strich aussehen.
- Nicht zu häufig auftreten.

Der bisherige Effekt sah teilweise wie ein grafischer Fehler aus. Bitte die Partikelanimation überprüfen.

## 16. Vegetation und Palmen

Die Insel soll tropisch und lebendig aussehen.

Die ursprüngliche Vegetation war teilweise zu eintönig.

Spätere Versionen hatten wiederum zu glatte, unpassende Pflanzen oder zu wenige Büsche.

Ich möchte mehrere unterschiedliche Pflanzenarten:

- Rundliche Büsche
- Tropische Breitblattpflanzen
- Farne
- Kleine blühende Sträucher
- Kompakte dunkelgrüne Gebüsche

Anforderungen:

- Unterschiedliche Grüntöne
- Erkennbare Blattstrukturen
- Natürliche Schatten
- Ausreichender Kontrast zum Gras
- Klassischer Pixel-Art-Stil
- Dieselbe Pixeldichte wie die übrige Insel
- Keine glatten Vektorgrafiken
- Keine übermäßig feinen oder fotorealistischen Details

Die Büsche sollen sinnvoll verteilt sein und nicht überwiegend hinter Palmen verschwinden.

Insbesondere der Süden der Insel soll mehr Vegetation erhalten.

### Palmen

Ich möchte zusätzliche Palmen, nicht lediglich eine Verschiebung der bereits vorhandenen Palmen.

Die Anordnung soll asymmetrisch und natürlich wirken.

Gewünscht waren unter anderem:

- Zwei Palmen relativ nahe beieinander.
- Eine Palme links neben dem Haus.
- Eine weitere links schräg unterhalb des Hauses.
- Die oberen beiden Palmen etwas weiter nach rechts, damit sie nicht zu nah am Wasser stehen.

Bitte die vorhandene Inselgrafik betrachten und geeignete Positionen auswählen.

Jede Palme benötigt eine passende Kollisionsbarriere.

### Haus

Das Haus soll einen sichtbaren natürlichen Bodenschatten besitzen.

Dieser soll räumlich zur Hausgrafik passen und nicht wie ein unpassender schwarzer Fleck aussehen.

## 17. Atmosphäre und Wetter

Die Insel besitzt verschiedene atmosphärische Elemente.

Dazu gehören unter anderem:

- Tag-Nacht-Wechsel
- Sonne und Mond
- Wolken
- Gelegentlicher Regen
- Sternschnuppen
- Leuchtendes Plankton
- Lichtquellen

Bitte bestehende Funktionen erhalten und auf grafische Fehler prüfen.

### Wellengang

Wellengang ist ein kaufbares Atmosphäre-Item.

Vorgeschlagener Preis: 150 Coins.

Nach Freischaltung soll eine dezente, dauerhaft animierte Brandung rund um die Insel sichtbar sein.

Die Brandung soll aus mehreren unabhängigen, unterschiedlich langen Schaumabschnitten bestehen.

Die Animation soll natürlich und unregelmäßig sein.

An den Meeresfelsen sollen gelegentlich kleine Wasserspritzer auftreten.

- Linke Felsen werden von links angespült.
- Rechte Felsen werden von rechts angespült.
- Wasserspritzer treten unabhängig voneinander auf.
- Keine synchronen Animationen.
- Nur gelegentliche Spritzer.

**Wichtig: Die große Welle am Südstrand wurde ausdrücklich verworfen.**

Sie war in mehreren Versionen grafisch fehlerhaft und soll nicht wieder eingeführt werden.

Auch die dazugehörige Pokémon-Fluchtanimation wird nicht benötigt.

### Glühwürmchen

Glühwürmchen sind ein weiteres kaufbares Atmosphäre-Item.

Vorgeschlagener Preis: 200 Coins.

Sie sollen nachts sichtbar sein.

Gewünscht sind:

- Mehrere kleine Schwärme.
- Gelbgrüne Lichtpunkte.
- Langsame natürliche Flugbewegungen.
- Sanft pulsierender Lichtschein.
- Schwärme bewegen sich über die Insel.
- Glühwürmchen verschwinden nicht ständig vollständig.
- Dezente Beleuchtung der Umgebung.
- Keine übertriebene Helligkeit.

Beide Atmosphäre-Items sollen nach dem Kauf jederzeit aktivierbar und deaktivierbar sein.

## 18. Shop

Der Shop soll übersichtlich und visuell ansprechend sein.

Pokémon sollen nach Preis beziehungsweise sinnvoller Kategorie sortiert werden.

Reguläre Pokémon sollen grundsätzlich nicht unnötig durch Spielerlevel gesperrt sein, sofern die bestehende Spielökonomie nichts anderes vorsieht.

Legendäre Pokémon werden überwiegend über besondere Challenges oder Meilensteine freigeschaltet.

### Insel erweitern

Beim Insel-Upgrade soll ein tatsächliches Vorschaubild des nächsten Lagerplatzes erscheinen.

Nicht lediglich eine leere Kachel mit der Aufschrift „Upgrade Stufe 3“.

Beispielsweise:

- Stufe II: natürliche Steinplatten
- Stufe III: erhöhte Steinplattform
- Stufe IV: Marmorplattform

Die Shopgrafik muss der tatsächlich später auf der Insel erscheinenden Grafik entsprechen.

Zusätzlich sollen angezeigt werden:

- Benötigtes Spielerlevel
- Preis
- Zusätzliche Pokémon-Kapazität
- Nächste Ausbaustufe

### Zusätzlicher Pokémon-Platz

Die Kachel für zusätzliche Pokémon-Plätze soll nicht leer oder unfertig aussehen.

Sie soll eine passende Pixelgrafik besitzen und den Kapazitätsgewinn verständlich darstellen.

Preis: 300 Coins.

### Sandbank

Das Shopbild der Sandbank war in mehreren Versionen zu klein oder grafisch fehlerhaft.

Es soll eine gut erkennbare, angemessen große Vorschau der tatsächlichen Sandbank zeigen.

### Weitere Landschaftselemente

Im Projekt wurden bereits zahlreiche kaufbare Gebäude und Landschaftselemente vorgesehen, unter anderem:

- Antiker Turm
- Leuchtturm
- Toranlage
- Ruinenbogen
- Steintempel
- Urwaldbaum
- Höhleneingang
- Kristallgrotte
- Heiße Quelle
- Trainingsarena
- Tropenvilla
- Hängebrücke
- Baumhaus
- Aussichtsturm
- Unterstand
- Bambushütte
- Pfahlhaus
- Sandbank
- Holzsteg
- Hügel mit Leiter
- Fluss
- See

Bitte bestehende Elemente und deren Preise erhalten.

## 19. Benutzeroberfläche

Die Trainingsoberfläche soll modern und übersichtlich bleiben.

Die Insel und ihre speziellen Pop-ups dürfen im Pixel-Art-Stil gestaltet sein.

Die Startseite enthält unter anderem:

- Trainingsfunktionen
- Statistik
- Kalender
- Körpergewicht
- Trainingspläne
- Inselvorschau
- Obst- und Shake-Einträge

Die Inselvorschau soll ansprechend und nicht unnötig groß sein.

Die XP-Anzeige, Münzanzeige und Levelanzeige dürfen keine wichtigen Inselbereiche verdecken.

Die gesamte App muss insbesondere auf einem Smartphone im Hochformat gut funktionieren.

Bitte auch unterschiedliche Bildschirmgrößen und Seitenverhältnisse berücksichtigen.

## 20. Bekannte Fehler und aktuelle Prioritäten

Die folgenden Punkte sollen zunächst überprüft werden. Nicht alle sind zwangsläufig im neuesten Code noch vorhanden. Einige wurden mehrfach als behoben bezeichnet, aber nicht ausreichend getestet.

### Priorität 1 – Stabilität

- Pokémon werden unsichtbar.
- Pokémon verwenden falsche Animationsframes.
- Pokémon laufen in Schlafposition.
- Pokémon schweben statt zu laufen.
- Fehlerhafte Zustandswechsel zwischen Schlafen, Laufen und Schwimmen.
- Karpador bleibt stehen oder springt unnatürlich.
- Fehlerhafte Sprite-Richtungen.
- Schwarzer Bildschirm durch JavaScript-Laufzeitfehler.
- Erhalt sämtlicher bestehender Spiel- und Trainingsdaten.

### Priorität 2 – Bewegungsverhalten

- Karpador schwimmt rund um die gesamte Insel.
- Reine Wasser-Pokémon bleiben teilweise untergetaucht.
- Schiggy besucht tatsächlich die Sandbank.
- Sitzbankbesuche sind kurz.
- Pokémon bewegen sich nicht durch Hindernisse.
- Treppenzugänge werden korrekt verwendet.
- Pokémon-Interaktionen funktionieren ohne Überschneidungen.
- Spezialeffekte folgen der Blickrichtung.

### Priorität 3 – Grafische Integration

- Alle vier Lagerplatzgrafiken vollständig integriert.
- Neue Flammenanimation tatsächlich in der App vorhanden.
- Kleine blaue Flammenzacken bei Stufe IV.
- Holzscheite räumlich korrekt sichtbar.
- Muscheln auf Hauptinsel und Sandbank.
- Kleines Sandbankfeuer.
- Einheitliche Pixeldichte.
- Sandbankposition und Größe.
- Zusätzliche Palmen.
- Mehr Vegetation im Süden.
- Haus mit Bodenschatten.
- Lagerplatzflächen überschneiden sich nicht mit Sand oder Meer.

### Priorität 4 – Shop und Atmosphäre

- Korrekte Vorschaubilder für Insel-Upgrades.
- Schönere Pokémon-Platz-Kachel.
- Korrektes Sandbank-Shopbild.
- Funktionierende Atmosphäre-Items.
- Dezente Brandung.
- Unabhängige Wasserspritzer.
- Wandernde Glühwürmchenschwärme.

## 21. Verbindliche Anforderungen an Tests

Ein JavaScript-Syntaxcheck allein reicht ausdrücklich nicht aus.

Die bisherigen Probleme sind überwiegend Laufzeit-, Animations- und Darstellungsfehler.

Bitte eine geeignete lokale Testumgebung einrichten.

Nach Möglichkeit automatisierte Browser-Tests beispielsweise mit Playwright oder einer vergleichbaren Lösung verwenden.

### Funktionstests

- App startet ohne JavaScript-Laufzeitfehler.
- Insel wird tatsächlich angezeigt.
- Alle wesentlichen Assets werden geladen.
- Shop öffnet sich.
- Käufe funktionieren mit Testdaten.
- Trainingsfunktionen bleiben funktionsfähig.
- Backup und Wiederherstellung funktionieren.
- Bestehende Daten können übernommen werden.
- Service Worker lädt die neue Version korrekt.

### Visuelle Tests

Bitte Screenshots beziehungsweise bei Animationen geeignete Bildsequenzen erstellen.

Mindestens prüfen:

- Inselstufe I bei Tag und Nacht
- Inselstufe II bei Tag und Nacht
- Inselstufe III bei Tag und Nacht
- Inselstufe IV bei Tag und Nacht
- Sandbank bei allen vier Inselstufen
- Shop-Vorschaubilder
- Lagerfeuer aller vier Stufen
- Unterschiedliche Smartphone-Bildschirmgrößen

### Animationstests

Pokémon sollen nicht nur wenige Sekunden beobachtet werden.

Bitte längere Testläufe durchführen und gegebenenfalls automatisiert überprüfen:

- Sichtbarkeit sämtlicher aktiver Pokémon.
- Gültigkeit der verwendeten Animationsframes.
- Korrekte Animationszustände.
- Bewegungsrichtung.
- Schlafzustand ohne Bewegung.
- Karpador-Schwimmbewegung.
- Karpador-Sprünge und anschließendes Eintauchen.
- Schiggy-Sandbankbesuche.
- Sitzbankbesuche.
- Kollisionen.
- Interaktionen.

Es wäre sinnvoll, einen reproduzierbaren Testmodus einzubauen, mit dem sich bestimmte Situationen gezielt auslösen lassen.

Beispielsweise:

- Tag und Nacht umschalten.
- Inselstufen wechseln.
- Pokémon gezielt auswählen.
- Schlafanimation auslösen.
- Laufanimation auslösen.
- Schwimmbewegung auslösen.
- Sprünge auslösen.
- Sandbankbesuche auslösen.
- Pokémon-Interaktionen auslösen.

Dieser Testmodus soll vom echten Spielstand getrennt sein.

Bitte zusätzlich prüfen, ob die vielen Animationen auf einem Smartphone flüssig laufen und nicht unnötig viel Leistung verbrauchen.

## 22. Gewünschte Vorgehensweise

Bitte nicht sofort sämtliche Funktionen gleichzeitig neu schreiben.

Ich möchte ein strukturiertes Vorgehen.

### Phase 1 – Bestandsaufnahme

Analysiere das gesamte Repository.

Dokumentiere:

- Dateistruktur
- Architektur
- Datenhaltung
- Trainingslogik
- Spielökonomie
- Pokémon-Animationssystem
- Wegfindung
- Kollisionssystem
- Zeichenreihenfolge
- Inselgrafiken
- Shop
- Atmosphäre
- Service Worker

Vergleiche den tatsächlichen Code mit den Anforderungen dieser Projektübergabe.

Unterscheide ausdrücklich zwischen:

- Vollständig implementiert und getestet
- Implementiert, aber nicht ausreichend getestet
- Teilweise implementiert
- Fehlerhaft implementiert
- Nicht implementiert

### Phase 2 – Stabilisierung

Behebe zunächst die technischen Grundprobleme.

Insbesondere:

- Pokémon-Sichtbarkeit
- Animationszustände
- Laufrichtungen
- Schwimmbewegungen
- Kollisionen
- Schwarze Bildschirme
- Datenintegrität

Bitte untersuche die tatsächlichen Fehlerursachen, statt lediglich Symptome zu kaschieren.

Falls die bisherige Animationsarchitektur zu fehleranfällig ist, darfst du eine gezielte strukturelle Verbesserung vorschlagen.

Die funktionierenden Teile der App sollen dabei erhalten bleiben.

### Phase 3 – Grafische Vervollständigung

Überprüfe und vervollständige:

- Lagerplatzgrafiken
- Flammenanimation
- Sandbank
- Muscheln
- Palmen
- Vegetation
- Bodenschatten
- Shopbilder
- Atmosphäre

Verwende vorhandene bestätigte Grafiken, soweit diese verfügbar sind.

Bitte keine grundlegende optische Neugestaltung ohne Rücksprache.

### Phase 4 – Qualitätssicherung

Führe die beschriebenen Tests durch.

Dokumentiere:

- Welche Tests durchgeführt wurden.
- Welche Tests erfolgreich waren.
- Welche Fehler gefunden wurden.
- Welche Fehler tatsächlich behoben wurden.
- Welche Punkte noch offen sind.
- Welche Einschränkungen bestehen.

### Phase 5 – Freigabe

Stelle mir die neue Version zunächst zur Prüfung bereit.

Nach Möglichkeit über einen separaten Entwicklungsbranch, eine Testvorschau oder einen Pull Request.

Die veröffentlichte Version soll erst nach meiner Freigabe verändert werden.

