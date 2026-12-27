# FS3 Grundregeln (von Silvio abgenommen am 15.12.2026)

Diese Regeln gelten für jede Mission. Schiffs-, Waffen- und Verhaltenswerte werden nie je Mission festgelegt.

## 1. Grundsatz
- Eine Mission legt Ausgangslage, Befehle, Auslöser und Ziele fest. Der Verlauf entsteht aus dem Verhalten aller Beteiligten nach diesen Regeln.
- Grundlage jeder Mission ist die Original-Missionsdatei (.fs2).
- Keine geskripteten Untergänge. Ausnahmen nur, wenn Silvio sie ausdrücklich erlaubt (z. B. Belisarius-Szene M55).

- Widerspricht eine Entscheidung von Silvio einer dieser Regeln, sagt Claude ihm das sofort, fragt nach und zeigt die Folgen auf, bevor gebaut wird.

## 2. Positionen und Spielfeld
- Links/rechts = Linie zwischen den gegnerischen Seiten im Original. Oben/unten = Höhe aus dem Original. Die Querrichtung fällt weg.
- Alle Abstände werden mit einem gemeinsamen Faktor aufs Feld gerückt. Schiffe behalten ihre Zeichengröße laut Datenblatt. Überlappen große Schiffe, werden sie nur so weit auseinandergeschoben, dass sie sich nicht berühren.
- Der Spieler ist immer links.
- Wegpunkte liegen dadurch immer im Feld. Bei Jagd oder Ausweichen leitet jedes Schiff vor dem Rand rechtzeitig eine Kurve ein, je nach Wendigkeit. Keine unsichtbare Wand.
- Das Feld verlässt ein Schiff nur mit dem Befehl „abfliegen“, per Sprung.
- Riesenschiffe (nach Zeichengröße): Passt der Wendekreis nicht ins Feld, wendet das Schiff im Feld nicht. Es fährt langsam geradeaus in Richtung Nase oder steht still und behält seine Richtung die ganze Mission. Verlangt das Original trotzdem eine Wende, wird Silvio für diese Mission gefragt.
- Hat ein Schiff im Feld gar keinen Fahrweg (erwartet: nur die Colossus, so lang wie das Feld breit), bleibt es nach dem Einspringen stehen, kämpft mit allen Waffen und verlässt das Feld nur per Sprung. Andere ziehen vor oder hinter ihm vorbei. Welche Schiffe das trifft, zeigt die Testmission.

## 3. Datenblätter
- Jedes Schiff und jede Station hat feste Werte: Zeichengröße (wie heute im Spiel, für Sichtbarkeit angepasst, nicht maßstabsgetreu), Hülle, Geschwindigkeit, Trägheit, Wendigkeit, Waffenenergie, Standardbewaffnung, ggf. Schild. Stationen stehen still.
- Großkampfschiffe haben keine Schilde. Einzige Ausnahme: Lucifer.
- Quelle: die Originaltabellen, je Strang (FS1-Ark: FS1, STR-Ark: STR, FS2-Ark: FS2). Freier Bereich: FS2. Alle drei liegen im Repo.
- Umrechnung mit gemeinsamen Faktoren, die Verhältnisse bleiben erhalten.
- Fehlt ein Wert, wird Silvio gefragt, nicht geschätzt.
- Zähigkeit (Silvio 16.12.2026, F207): Hülle und Schild werden je Schiff auf einer gemeinsamen Kurve zusammengerückt: eine Anubis hält 3 s, eine Fenris 20 s Dauerfeuer eines Apollo mit 2× ML-16; jedes andere Schiff liegt nach seinem Tabellenwert dazwischen oder darüber. Zerstörer und größer bleiben beim Tabellenwert. **Ausnahme:** Spieler und eigene Jäger/Bomber behalten den Tabellenwert (etwa dreimal so zäh wie dasselbe Schiff beim Gegner).
- In FS1 gibt es keine Schadensfaktoren für Hülle/Schild/Subsysteme (gibt es erst in FS2): jeder Treffer zählt voll. **Ausnahme (Silvio 24.12.2026, F238):** die Harbinger wirkt gegen Subsysteme mit dem Faktor der FS1-Tabelle (16), in jeder Mission. Eine Bombe zerstört damit einen Reaktor der Lucifer. **Zweite Ausnahme (Silvio 27.12.2026, F248):** die Stiletto trifft nur Subsysteme, an der Hülle macht sie nach der FS1-Tabelle fast nichts (0,01).
- Bomben und Raketen nehmen Schiffen zwischen Bomber- und Zerstörergröße den gleichen Anteil der Hülle wie im Original, auf beiden Seiten (Gegner seit F210, eigene seit F248, zwei Karten 27.12.2026). Schaden an Subsystemen bleibt voll.
- Keine Schwierigkeitsgrade (Rangliste im HLP-Forum). Eine feste Stufe für Zielgenauigkeit und Schaden.

## 4. Waffen
- Jede Waffe hat feste Werte aus den Originaltabellen, darunter die erlaubten Zielarten. Große Strahlen schießen nur auf Großkampfschiffe und Stationen, Antijägerstrahlen und Flak auf Kleinschiffe.
- Jedes Großkampfschiff kämpft immer mit seiner Standardbewaffnung. Auch wenn die Originalmission Geschütze umrüstet.
- Der Klang gehört zur Waffe.
- Jedes Geschütz feuert selbstständig auf Gegner in Reichweite, nur auf erlaubte Zielarten.

## 5. Verhalten
- Wohin ein Schiff fährt, bestimmt allein sein Befehl aus der Originaldatei: Wegpunkte, jage X, bleib stehen oder keiner.
- Das Verhalten je Befehl ist für alle Schiffe gleich. Die Klasse wirkt nur über die Werte im Datenblatt (Tempo, Trägheit, Wendigkeit, starre Kanonen oder Geschütztürme).
- Ausnahme für gerufene Schiffe (Silvio, 23.12.2026, F235): Sie haben keinen Befehl aus der Originaldatei, der Schiffstyp bestimmt ihn. Fenris und Zerstörer greifen an, Leviathan beschützt; fehlt die eigene Aufgabe, übernimmt das Schiff die andere. Disable-Ziele beschießen sie nicht. Ohne jede Aufgabe schließen sie zum Spieler auf und bleiben bis zum Missionsende. Sie springen links neben dem Spieler ein, auf seiner Höhe, mindestens 150 m vom Rumpf feindlicher Großkampfschiffe. In den drei Strängen bringen sie keine Jäger oder Bomber mit (freies Spiel: noch offen).
- Alle Schiffe fliegen dorthin, wohin die Nase zeigt.
- Kreuzende Großkampfschiffe ziehen vor oder hinter einander vorbei. Zusammenstoß nur beim Befehl Rammen.
- Kleinschiffe sind immer vor den Großkampfschiffen. Keine Zusammenstöße.

## 6. Flügelmänner und Gegnerjäger
- Handeln nach ihrem Befehl aus der Originaldatei. Die alte Faustregel „etwa die Hälfte greift Flügelmänner an“ entfällt.
- Der Spieler gibt keine Befehle.
- Flügelmänner schützen Schutzziele aktiv: Gegner vorher abfangen oder reagieren, wenn das Ziel angegriffen wird.
- Mehrere Schutzziele: (1) Schutzziel aus dem Originalbefehl gilt. (2) Sonst zum am stärksten bedrohten Ziel, Bomber zählen viel mehr als Jäger. (3) Gleich bedroht: gleichmäßig verteilen. (4) Dabei bleiben, bis kein Gegner das Ziel mehr angreift (zerstört, abgesprungen oder abgelassen), dann neu wählen.
- Der Spieler fliegt nie allein.

## 7. Subsysteme
- Fünf je Schiff, eines pro Art. Lage wird gegen die Modelldaten geprüft.
- Triebwerk zerstört: steht still, kann noch abspringen.
- Navigation zerstört: bewegt sich weiter, kann nicht abspringen.
- Waffen zerstört: alle Waffen schweigen.
- Sensoren zerstört: alle Waffen, auch Strahlen, treffen deutlich schlechter.
- Kommunikation: keine eigene Wirkung. Wird nur angezeigt, auch in der Leiste, wenn ein Auftrag sie verlangt.

## 8. Ablauf, Ziele und Ende
- Auslöserketten „wenn X passiert, passiert nach n Sekunden Y“ aus dem Original. Die Sekunden n werden je Mission für FS3 festgelegt.
- Knöpfe kommen aus den Zielen der Originaldatei (Haupt-, Neben-, Bonusziele). Jeder Knopf einzeln: Erfolg, Teilerfolg oder Fehlschlag, nach der Gruppenregel. Knopf erscheint erst, wenn sein Schiff im Feld ist.
- Kein Funk. Reine Funk- oder Erzählziele fallen weg.
- Die Mission endet, sobald jeder Knopf entschieden ist, ohne Wartezeit. Ein Bonusziel, dessen Schiff nie erscheint, zählt nicht.
- Leerlauf: höchstens 5 Sekunden ohne Gegner oder offene Aufgabe. Hebel: n verkürzen oder eine Gegnerwelle verlängern, bis das Ereignis eintritt, dann sofort stoppen.
- Respawn: auf der Spielerseite, auf Höhe des eigenen Flügels oder des wichtigsten offenen Ziels, mit Sicherheitsabstand zu Gegnern.
- Punkte (Silvio, 23.12.2026): Hauptziel 1000, Neben- und Bonusziel 500, Teilerfolg die Hälfte, Fehlschlag 0, auch wenn Flügelmänner es schaffen. Dazu die eigenhändig abgeschossene Hülle. Keine Punkte für Asteroiden und für Schiffe oder Kisten mit Schutzauftrag.
- Tod kostet 1000 Punkte. Reichen sie nicht, ist es Game Over, und dieselbe Mission beginnt neu mit dem Punktestand von ihrem Beginn. Keine Leben, keine Items zum Aufsammeln.
- Ein gerufenes Schiff kostet seine Hüllenpunkte, zurück gibt es die Resthülle.
- Freischaltungen in den Arks ergeben sich aus den Missionsdateien. Keine Schiffe, die es zu dem Zeitpunkt nicht gab, für beide Seiten.
- Muss eine Mission ausgeglichen werden: nur über Zahl oder Art der Schiffe, nie über Werte.

## 9. Freier Bereich
- Zufallsmissionen aus denselben Bausteinen: Ausgangslage mit zwei Seiten, Auftragstyp, FS2-Schiffe passend zur Fraktion.
- Gleiches Verhalten, gleiche Leerlaufregel. Schwerer nur über Zahl und Art der Schiffe.
- Stränge von 5 Missionen gegen dieselbe Fraktion, dann Wechsel.

## 10. Prüfung jeder Mission
- Lageplan vor dem Bau: schematisches Bild aus denselben Daten, die das Spiel liest (Feld, Schiffe in ihrer Zeichengröße, Nasenpfeil, Seitenfarbe, Routen, Ankunftspunkte mit Auslöser). Dazu Bilder aus dem Nachbau zu wichtigen Zeitpunkten.
- Nachbau bis zum Ende, mit realistisch starkem Spieler.
- Leerlaufmessung (höchstens 5 Sekunden).
- Spielertod im ungünstigsten Moment: Das Ziel muss danach noch erreichbar sein.

## 11. Umbau in dieser Reihenfolge
1. Dieses Regeldokument, abgenommen von Silvio, ins Repo.
2. Datenblätter je Strang aus den Tabellen erzeugen.
3. Spielmechanik umbauen (Bewegung nach Befehl, Waffenziele, Vorbeiziehen, Rand, Schutzregeln, Subsysteme, Respawn).
4. Testmission mit allen Schiffsklassen, Prüfung durch Silvio, erster Lageplan.
5. Missionen neu aus den .fs2-Dateien, Strang für Strang ab M1.
