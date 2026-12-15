# Datenblätter

Feste globale Werte je Strang (FS1, STR, FS2; der freie Bereich nutzt FS2), erzeugt aus den Originaltabellen im Repo. Grundlage: `GRUNDREGELN.md`, Abschnitte 3 und 4.

- `fs1.md`, `str.md`, `fs2.md`: lesbare Tabellen. `fs1.json`, `str.json`, `fs2.json`: dieselben Daten für das Spiel, mit Originalwerten neben den umgerechneten.
- `zeichengroesse_v524.json`: Zeichengröße jedes Rumpfes, direkt aus dem Spiel (v524) gelesen.
- Neu erzeugen: `node tools/zeichengroessen.js hlp_shooter_v524_logic.html datenblaetter/zeichengroesse_v524.json`, dann `python3 tools/datenblaetter.py`.
- Die Umrechnungsfaktoren stehen nur oben in `tools/datenblaetter.py`. Stand: von Silvio abgenommen am 15.12.2026.
- Am Ende jeder Tabelle steht, was in den Tabellen fehlt („Lücken"). Es wird nichts geschätzt.
- Quellen: `fs1/tables`, `fs2/tables/ships.tbl` und `weapons_retail.tbl`, `str/tables` (dazu `Abydos-shp.tbm` von Silvio), `common/tables` (Phidias-Drohne und Reparaturstrahl aus den Blue-Planet-Tabellen).
- Regeln dazu (Silvio, 15.12.2026): ein gemeinsamer Faktor für Hülle, Schild und Schaden. STR nimmt FS2-Werte und füllt mit FS1 auf, FS1- und FS2-Strang nur ihre eigenen. NTF-Großkampfschiffe haben die Werte ihrer GTVA-Gegenstücke. Lucifer-Schild aus FS1 in allen Strängen.
- Trägheit: `ships.tbl` nennt Beschleunigung, Bremsen und Dämpfung als Dämpfungsfaktoren (je größer, desto träger, laut Kopf der Tabelle). Sie haben keine Einheit und werden 1:1 übernommen, nur ihr Verhältnis zählt. Zielarten der Waffen: von Silvio am 15.12.2026 bestätigt, Raketen treffen auch Jäger und Bomber; Bomben (Cyclops, Helios usw.) bleiben auf Großkampfschiffe beschränkt.
- Schreibweise der Kürzel: GTFr, GTDr, GTCv (kleines r bzw. v am Ende), nur die Colossus heißt GTVA (Silvio, 15.12.2026).
