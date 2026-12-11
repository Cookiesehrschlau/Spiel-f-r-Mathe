# Supermarkt Simulator

**Version:** 1.0.0  
**Last Updated:** 2026-12-10

[🎮 **Spiel starten**](https://cookiesehrschlau.github.io/Spiel-f-r-Mathe/)

---

## 🛒 Über das Spiel

Ein **First-Person Supermarkt-Simulator** im Browser – gebaut mit Three.js. Kein Mathe, kein Grind, einfach Supermarkt-Management wie in *Supermarket Together*.

Du startest mit €5.000, einem leeren Laden und dem Ziel: **Baue dein Supermarkt-Imperium auf.**

---

## 🎯 Features

### 👤 **Realistischer 3D-Character**
- Anatomisch korrekte Proportionen, volles Skelett (Hüfte → Wirbelsäule → Kopf, Arme, Beine)
- 6 Hauttöne, 14 Haarfarben, 12 Augenfarben, 18 Shirt-, 15 Hosen-, 12 Schuhfarben
- 6 Frisuren (Kurz, Mittel, Lang, Buzz, Lockig, Pferdeschwanz)
- Prozedurale Animationen: Idle (Atmen), Walk, Run, Crouch, Crouch-Walk
- First-Person Camera auf Augenhöhe, Kopf folgt Maus-Look

### 🏪 **Voller Supermarkt**
- **42 Produkte** in 9 Kategorien: Obst & Gemüse, Molkerei, Bäckerei, Fleisch & Wurst, Getränke, Trockenwaren, Snacks, Haushalt, Tiefkühl
- Jedes Produkt mit EK/VK-Preis, Gewicht, Haltbarkeit, Verderblichkeit
- **9 Regalreihen** × 4 Ebenen × 5 Produkte + Kategorieschilder & Preisschilder
- **3 Kassen** mit Scanner, Band, Bildschirm, Bon-Drucker, Wartemarken
- Eingangsbereich mit Einkaufswagen-Ständer, Willkommensmatte
- Lager/Backroom mit Lieferzone & LKW

### 🎮 **Steuerung & Bewegung**
- **WASD** = Bewegen | **Maus** = 360° Schauen | **Shift** = Sprinten | **Strg** = Ducken | **Space** = Springen
- **E** = Interagieren (Regal: Produkt nehmen | Kasse: Bezahlen | Lager: Management)
- **ESC** = Pause-Menü (Fortsetzen, Speichern, Einstellungen, Hauptmenü)
- **F1** = Cheat Menu | **F2** = +1.000€ | **F3** = Regale füllen
- Mobile: Virtueller Joystick + Action-Buttons
- Tastenbelegung **vollständig anpassbar** in den Einstellungen

### 📦 **Management-Systeme (wie Supermarket Together)**
| System | Features |
|--------|----------|
| **Bestellungen** | 42 Produkte bestellbar, Lieferzeit 2-6h, Lagerbestand-Balken |
| **Lieferungen** | Entladen-Button → Regale füllen, Auto-Entladen nach 30s |
| **Mitarbeiter** | 5 Slots: Kassierer, Regalauffüller, Reinigung, Filialleiter, Sicherheit |
| | Skills, Laune, Müdigkeit, Effizienz, Stunden anpassbar, Schulen (€50) |
| | Automatisierung: Regalauffüller füllen leer, Reinigung → Ruf+ |
| **Upgrades** | 12 Upgrades in 4 Kategorien (Filiale, Ausstattung, Marketing, Personal) |
| | Freischaltung durch Ruf + Geld, sofortige Effekte |
| **Finanzen** | Tages-Gewinn/Verlust, Ø Umsatz, Gehälter, Fixkosten (Miete €2.000) |

### ⏰ **Lebendige Welt**
- **Zeitsystem**: 8:00–22:00 geöffnet, Tag/Nacht-Zyklus, HUD-Uhr
- **Kunden-Simulation**: Kaufen zufällige Produkte, generieren Umsatz/Ruf
- **Verderb**: Verderbliche Produkte können verderben (Verlust)
- **Mitarbeiter arbeiten tagsüber**, erholen nachts
- **Tagesabrechnung**: Gehälter, Miete, Stats-Reset um 22:00

### 💾 **Save/Load System**
- **5 Speicherslots** mit Namen, Datum, Tag, Geld, Ruf
- **Vollständige Persistierung**: Character, Position, Camera, Supermarket-State (Geld, Tag, Zeit, Regale, Mitarbeiter, Bestellungen, Lager, Upgrades, Ruf, Warenkorb), Settings, Keybinds
- **Auto-Save** alle 2 Min (einstellbar in Einstellungen)

---

## 🌐 **Spielbar unter**

**[https://cookiesehrschlau.github.io/Spiel-f-r-Mathe/](https://cookiesehrschlau.github.io/Spiel-f-r-Mathe/)** (GitHub Pages)

> **Hinweis:** GitHub Pages muss im Repository unter *Settings → Pages* aktiviert sein (Source: `main` branch, `/ (root)`).

---

## 🛠️ Technisch
- **Three.js r160** (ES Modules via Importmap)
- **Prozedurale 3D-Modelle** (keine externen Assets nötig)
- **Vanilla JS** – keine Frameworks, keine Build-Steps
- **localStorage** für Saves & Settings
- Läuft komplett im Browser (Chrome, Firefox, Edge, Safari)

---

## 📝 Changelog v1.0.0
- ✅ Realistischer Character mit Customization & Animationen
- ✅ First-Person Movement + Mouse Look
- ✅ Supermarkt-Innenraum mit 42 Produkten
- ✅ Management: Bestellungen, Lieferungen, Mitarbeiter, Upgrades, Finanzen
- ✅ Save/Load (5 Slots + Auto-Save)
- ✅ Cheat Menu (F1) für Testing
- ✅ Mobile Touch Support
- ✅ Vollständig anpassbare Tastenbelegung