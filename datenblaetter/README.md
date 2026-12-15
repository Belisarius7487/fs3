# Datenblätter

Feste globale Werte je Strang (FS1, STR, FS2; der freie Bereich nutzt FS2), erzeugt aus den Originaltabellen im Repo. Grundlage: `GRUNDREGELN.md`, Abschnitte 3 und 4.

- `fs1.md`, `str.md`, `fs2.md`: lesbare Tabellen. `fs1.json`, `str.json`, `fs2.json`: dieselben Daten für das Spiel, mit Originalwerten neben den umgerechneten.
- `zeichengroesse_v524.json`: Zeichengröße jedes Rumpfes, direkt aus dem Spiel (v524) gelesen.
- Neu erzeugen: `node tools/zeichengroessen.js hlp_shooter_v524_logic.html datenblaetter/zeichengroesse_v524.json`, dann `python3 tools/datenblaetter.py`.
- Die Umrechnungsfaktoren stehen nur oben in `tools/datenblaetter.py`. Stand: Entwurf, Silvio hat sie noch nicht abgenommen.
- Am Ende jeder Tabelle steht, was in den Tabellen fehlt („Lücken"). Es wird nichts geschätzt.
