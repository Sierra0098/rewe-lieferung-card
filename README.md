# REWE Lieferung Card

Dashboard-Karte für Home Assistant, die den Stand deiner REWE-Lieferung zeigt: klein als
Kachel in der Übersicht oder groß mit allen Details.

| Klein | Groß | Dunkel |
| --- | --- | --- |
| ![Kachel mit Status und Ankunftszeit](docs/klein.png) | ![Karte mit allen Details](docs/gross.png) | ![Karte im dunklen Theme](docs/dunkel.png) |

Die Bilder zeigen erfundene Daten.

## Voraussetzung

Die Integration [REWE Lieferung](https://github.com/Sierra0098/ha-rewe-lieferung) ab
Version 0.1.9 (zurzeit eine Vorabversion). Ältere Versionen liefern die nötigen Daten nicht.

## Installation über HACS

1. In HACS dieses Repository als benutzerdefiniertes Repository hinzufügen, Typ **Dashboard**:
   `https://github.com/Sierra0098/rewe-lieferung-card`
2. **REWE Lieferung Card** herunterladen und die Seite neu laden.
3. Im Dashboard eine Karte hinzufügen und **REWE Lieferung** wählen.

## Einstellungen

Alles lässt sich im Karten-Editor einstellen. Den Sensor findet die Karte selbst.

| Option | Werte | Standard | Bedeutung |
| --- | --- | --- | --- |
| `layout` | `popup`, `full` | `popup` | Klein als Kachel, oder groß mit allen Details |
| `border` | `true`, `false` | `true` | Äußerer Rand mit Hintergrund |
| `colors` | `multi`, `single` | `multi` | Bunt oder einfarbig |
| `color` | `"#rrggbb"` oder `[r, g, b]` | `"#5b6bd6"` | Farbe bei `single` |
| `tap_action` | Aktion | eingebautes Popup | Was ein Tipp auf die kleine Kachel öffnet |
| `hash` | `"#name"` | leer | Link, der das eingebaute Popup öffnet |
| `entity` | Sensor | automatisch | Status-Sensor der Integration |

### Klein in der Übersicht

```yaml
type: custom:rewe-lieferung-card
```

Ein Tipp öffnet das eingebaute Popup mit allen Details.

### Groß in einem eigenen Popup

Zum Beispiel mit Bubble Card. Ohne äußeren Rand passt sich die Karte in das Popup ein:

```yaml
type: vertical-stack
cards:
  - type: custom:bubble-card
    card_type: pop-up
    hash: "#rewe"
    name: REWE Lieferung
    icon: mdi:truck-delivery
  - type: custom:rewe-lieferung-card
    layout: full
    border: false
```

Die kleine Kachel öffnet dann dieses Popup:

```yaml
type: custom:rewe-lieferung-card
tap_action:
  action: navigate
  navigation_path: "#rewe"
```

### Eingebautes Popup über einen Link öffnen

Mit `hash` bekommt das eingebaute Popup einen Link. Jede andere Karte auf derselben Ansicht kann
es dann öffnen. Die kleine Kachel muss dafür auf der Ansicht sichtbar sein.

```yaml
type: custom:rewe-lieferung-card
hash: "#rewe-karte"
```

```yaml
type: button
name: REWE
icon: mdi:truck-delivery
tap_action:
  action: navigate
  navigation_path: "#rewe-karte"
```

Jedes Popup braucht einen eigenen Namen, `#rewe-karte` darf also nicht schon ein Popup von
Bubble Card sein.

### Farben

Die Karte ist bunt oder einfarbig. Die Farbe für einfarbig wählst du im Editor oder in YAML:

```yaml
type: custom:rewe-lieferung-card
colors: single
color: "#00897b"
```

![Einfarbige Karte](docs/einfarbig.png)

Hintergrund, Schrift und Rahmen kommen aus deinem Theme. Im Theme lassen sich zusätzlich setzen:
`rewe-status-color` (Rot der bunten Karte), `rewe-tile-background` und `rewe-popup-background`.

## Entwicklung

Nur für alle, die am Code der Karte mitarbeiten möchten. Für die Nutzung in Home Assistant
reicht die Installation über HACS.

Die Tests öffnen die Karte in einem Testbrowser mit erfundenen Lieferdaten und prüfen Anzeige,
Tasten und Links. Voraussetzung ist [Node.js](https://nodejs.org):

```bash
npm install                      # Hilfsprogramme für die Tests laden
npx playwright install chromium  # Testbrowser laden
npm test                         # Tests starten
```

Auf GitHub laufen sie bei jeder Änderung automatisch.

## Hinweis

Inoffizielles Projekt, keine Verbindung zu REWE. „REWE“ und das REWE-Logo sind Marken der
REWE Group. Der Schriftzug stammt aus [Simple Icons](https://simpleicons.org).
Lizenz: MIT
