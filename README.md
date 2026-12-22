# BlutdruckHelfer

Ruhige, barrierefreie und leitlinienbasierte Informations- und Hilfe-Website für Patientinnen, Patienten und Angehörige zum Thema **Arterielle Hypertonie (Bluthochdruck) in Kombination mit einem Herz- bzw. Aortenaneurysma**.

## Eigenschaften
- **Evidenzbasiert & transparent:** Alle medizinischen Aussagen stützen sich auf anerkannte Leitlinien und Fachgesellschaften (ESC, DGK, DHL, ACC/AHA, IQWiG / Gesundheitsinformation.de, Deutsche Herzstiftung, BMG / gesund.bund.de). Jeder Tipp trägt anklickbare Quellen-Badges.
- **Verständliche Sprache & Inline-Tooltips:** Medizinische Fachbegriffe werden direkt beim Auftreten über zugängliche `ⓘ`-Tooltips erklärt und zusätzlich im alphabetischen Glossar gebündelt.
- **Notfall-Leitsystem (112):** Von jeder Seite aus mit einem Klick im Sticky Header erreichbar.
- **Interaktive Helfer (100 % lokal):**
  - **Blutdruck-Tagebuch & Rechner** (`localStorage`, Morgen-/Abend-/Gesamtdurchschnitt, persönlicher Zielwert, CSV-Export, Druckansicht).
  - **Arztgespräch-Checkliste** (`localStorage`, eigene Fragen ergänzbar, Druckansicht).
- **100 % DSGVO-konform:** Keine Cookies, keine Tracker, keine externen Schriftarten oder CDNs; strikte Content-Security-Policy (`default-src 'self'`).
- **Barrierefrei nach WCAG 2.1 AA:** Skalierbare Schrift (18 px Grundschrift + A−/A+ Schalter), hohe Kontraste, Tastaturbedienbarkeit, `aria-live`-Statusmeldungen, Skip-Link.

## Projektstruktur
- `src/pages/` – HTML-Seiten (`index`, `grundlagen`, `blutdruck`, `alltag`, `notfall`, `helfer`, `glossar`, `datenschutz`)
- `src/partials/` – Gemeinsamer `<head>`, Sticky Header und Footer mit Disclaimer
- `src/data/sources.json` – Zentrales Quellenverzeichnis (steuert alle Quellen-Badges)
- `src/data/glossary.json` – Fachwörterbuch (steuert Inline-Tooltips & Glossar-Seite)
- `src/assets/img/` – Optimierte KI-Illustrationen (WebP + JPG) und schematische SVG-Grafiken
- `src/js/` – Modulare Vanilla-JS-Skripte (`fontsize-init.js`, `main.js`, `helfer.js`)
- `build.mjs` – Statischer Generator (baut die fertigen HTML-Seiten und `assets/` direkt ins Repository-Root für GitHub Pages auf `main /` und aktualisiert `REVIEW-FREIGABE.md`)
- `REVIEW-FREIGABE.md` – Automatisch erzeugte Prüfliste aller Stellen, die vor Live-Schaltung ärztlich freigegeben werden müssen

## Lokal bauen & ansehen
```bash
npm install
npm run build
npm run preview
```
Die fertige statische Website liegt direkt im Repository-Root (`index.html`, `assets/`, …) und wird ohne Backend z. B. über GitHub Pages (`main /`) ausgeliefert.