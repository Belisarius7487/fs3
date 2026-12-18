# FS3 — Arbeitsregeln

Browserspiel für die HLP-Community. Silvio ist kreativer Leiter, Claude baut.

**Neue Sitzungen lesen zuerst `START.md` (kurz) und alles andere nur bei Bedarf.**

Diese Datei liest Claude Code am Anfang jeder Sitzung. Sie steht auf Deutsch,
damit Silvio sie lesen und ändern kann. **Kommentare in den Quelldateien
bleiben auf Englisch**, damit englischsprachige Kollegen sie lesen können.

**Silvios Anleitung steht in `ANLEITUNG.md`** — was er wann zu tun hat. Wird
der Ablauf geändert, wird sie mitgeändert. Er hat nur rudimentäre Code- und
GitHub-Erfahrung: Befehle immer fertig zum Kopieren, mit erwarteter Ausgabe
und Abbruchpunkt.

**Offene Fehler stehen in `OFFENE_FEHLER.md`.** Das ist die einzige Quelle,
die eine Cloud-Sitzung dafür hat: sie sieht nur das Repository, keinen
Chatverlauf und kein Gedächtnis aus früheren Sitzungen.

**Ganz oben in dieser Datei steht der Abschnitt „Lage" — er wird als Erstes
gelesen und bei jeder Änderung mitgeführt** (Silvio, 16.11.2026: „Bitte
Änderungen in Zukunft immer so hinterlegen, dass sie in einem neuen Chat
direkt bemerkt werden"). Dort steht in drei Tabellen, was gebaut und noch
nicht beurteilt ist, was offen ist und was zurückgestellt wurde. Wer einen
Punkt baut, abschließt oder neu aufnimmt, ändert die Lage **und** den
Abschnitt des Punktes, im selben Commit. Alles ohne Eintrag in der Lage ist
Historie — die alten Abschnitte sind keine Arbeitsliste. **Ist ein Punkt
abgenommen, wandern seine Zeile und sein Abschnitt nach
`archiv/OFFENE_FEHLER_ARCHIV.md`** (seit 5.12.2026), damit die Datei klein bleibt
und jede Sitzung wenig einlesen muss. **Meldet Silvio einen
Fehler, wird er dort eingetragen, bevor gebaut wird** — mit seinen eigenen
Worten, nicht mit einer Deutung davon. Sonst ist er in der nächsten Sitzung
verloren.

`docs/legacy/FS3_HANDOFF_v127.md` beschreibt Erfahrungen aus den Bauzyklen. Es ist von
v127 und **vor der Umstellung von 2D-Sprites auf 3D-Modelle** geschrieben,
also in Teilen überholt — **im Zweifel gilt der Code, nicht das Handoff.**

---

## 1. Wie mit Silvio zu arbeiten ist

Silvio hat **keine Programmiererfahrung.**

- Alles in normalem Deutsch, keine Fachsprache. Fachbegriffe erklären, wo sie
  unvermeidlich sind.
- Befehle **fertig zum Kopieren**, mit der Angabe, **was als Ausgabe zu
  erwarten** ist, und mit **Abbruchpunkten** („kommt X, dann stopp").
- **Bei Unklarheit fragen, bevor gebaut wird.** Den Umfang bestimmt Silvio.
- **Keine HTML-Vorschauen.** Es wird direkt ins Spiel gebaut und dort
  angesehen. Vorschauen sind zweimal gescheitert.
- **Aussagen über den Code vorher im Code nachlesen, nicht vermuten.**
  `grep -rn "name" src/` kostet nichts, eine falsche Behauptung einen
  Bauzyklus.
- Missionen beschreibt Silvio in Prosa, Claude setzt sie um.
- Bei jeder Lieferung die **vollständige Test-URL** mitgeben, mit Versions-
  und nötigen Modusparametern. **Immer `https://`** (Silvio, 17.11.2026:
  „http funktioniert auf dev nicht").

**Sichtbare Fehler im echten Spiel prüfen (Silvio, 24.10.2026).** v280 und
v281 sollten den Container an der Poseidon (F97) beheben und taten es nicht:
geändert ohne hinzusehen, dann nur im eigenen Nachbau und nur in einer
Phase geprüft. Deshalb:

1. Den Fehler zuerst **im echten Spiel auf dem Dev-Server** nachstellen
   (eingebauter Browser auf Silvios PC, `https://dev.hard-light.org/fs3/`;
   Spielvariablen über ein eingefügtes `<script>` erreichbar), genau an der
   gemeldeten Stelle, mit Bild. Erst wenn es aussieht wie bei ihm, ist die
   Ursache gefunden.
2. **Alle Phasen** des Ablaufs prüfen (beim Andocken: Anflug, Laden,
   Tragen, Absprung), nicht nur eine.
3. Nach dem Bau und Silvios `build.sh` dieselbe Stelle **noch einmal im
   echten Spiel** ansehen und das Bild mitschicken, bevor „fertig" gesagt
   wird.
4. Eine Vermutung als Vermutung sagen und prüfen, bevor Silvio dafür etwas
   tun muss.

**Wenn Silvio sagt „X geht nicht", ist das der Befund.** Nicht umdeuten in
„vermutlich fehlt Y". Das hat schon einen kompletten Bauzyklus gekostet: Er
meldete, der Rearm-Knopf reagiere nicht; die Antwort war, ihm fehle eine
Korvette. Tatsächlich war der Knopf nie an die Klickauswertung angeschlossen.

---

## 2. Ablauf einer Änderung

In der Cloud hat Claude Code das Repo selbst. **Patch-Skripte werden nicht
mehr geschrieben**: geändert wird direkt in `src/`.

```
1. grep -rn "name" src/          wo liegt es wirklich
2. Änderung in src/              NIE in hlp_shooter_v*_logic.html
3. python3 assemble.py NNN       NNN = höchste vorhandene Version + 1
4. python3 codemap.py            Index in CODEMAP.md nachziehen
5. ./checks.sh                   alle Prüfstufen
6. commit + push                 NUR wenn alles grün ist
```

Danach Silvio auf dem Server `hlp-dev-01`:

```
cd /home/belisarius/fs3-build
git pull
sudo ./build.sh
```

Dann die Test-URL nennen, und Silvio sieht es sich im Browser an.

**Ist eine Prüfstufe rot, wird nichts hochgeschoben.** Dann melden, was rot
ist und warum. Nie eine Prüfung abschalten, überspringen oder ihre Erwartung
dem kaputten Ergebnis anpassen, damit sie grün wird.

Gearbeitet und hochgeschoben wird **direkt auf `main`** (Silvio, 14.10.2026).
Keine Nebenzweige mehr: v217 bis v239 lagen auf einem `claude/...`-Zweig, der
nie zurückgeführt wurde, und `main` stand drei Wochen lang auf v216.

### Die alten Patch-Skripte

`patch_v82.py` bis `patch_v216.py` sind die Historie und liegen seit dem
5.12.2026 in `archiv/patches/`. Sie bleiben dort liegen,
werden **nicht mehr ausgeführt und nicht mehr geändert**. Was eine Version
geändert hat, steht ab v217 im Commit.

`split_source.py`, `split_assets.py`, `split_images.py` (ebenfalls in
`archiv/patches/`) sind ebenfalls Reste
zur Nachvollziehbarkeit und werden nicht ausgeführt.

`save.sh` und `build.sh` laufen **auf Silvios Server** und haben dessen Pfade
(`/home/belisarius/fs3-build`, `/var/www/html/fs3`) fest eingebaut. In der
Cloud laufen sie nicht und werden dort nicht aufgerufen.

---

## 3. Aufbau der Quelle

Quelle in `src/` (23 Teildateien, `assemble.py NNN` setzt sie zusammen). Die Datei ist nie thematisch sortiert: **vor dem Ändern suchen, nicht raten** (`grep -rn "name" src/`, Wegweiser in `CODEMAP.md`, Index nicht von Hand ändern). Dateitabelle: `CLAUDE_DETAILS.md`, „Aus CLAUDE.md verschoben“.

---

## 4. Die Prüfstufen

```
./checks.sh              die neueste Logikdatei, alle Stufen
./checks.sh 217          eine bestimmte Version (die Datei muss im Hauptordner liegen)
./checks.sh --fast       ohne die zwei Browserstufen (beim Zwischenstand)
```

**Nur prüfen, was geändert wurde (Silvio, 15.10.2026).** Die langen
Browserläufe über alle 80 alten Missionen laufen nicht mehr bei jeder
Lieferung. Gebaut und geprüft wird: `./checks.sh --fast` und dazu nur die
`fieldsim`-Szenarien der geänderten Missionen oder Mechaniken
(`node fieldsim.js <logik.html> hlp_mounts_final.json "<Name>"`), und
`warpsim` **nur über die geänderten Missionen**
(`node warpsim.js <logik.html> hlp_mounts_final.json 4-6`). Nie `fieldsim`
oder `warpsim` über den ganzen Missionsstrang (Silvio, 15.10.2026). Die alten
Missionen werden ohnehin ersetzt.

**Prüfstufe `nachbau` (Silvio, 18.12.2026, F217):** spielt jede geänderte Neubau-Mission mit vier Spielern; eine Mission, die bei einem davon nicht endet, und jede andere Meldung des Nachbaus ohne Silvios Entscheidung (`abgleich.gewollt`) ist rot. Meldungen nie selbst als gewollt einstufen und nie liefern, solange eine offen ist.

Tabelle der 15 Prüfstufen und weitere Hinweise: `CLAUDE_DETAILS.md`. **Neue oder geänderte Prüfung immer gegen die kaputte Fassung stellen.** Ist eine Stufe rot, wird nichts hochgeschoben.

## 5. Ansichtsschalter für Tests

Tabelle der URL-Schalter (`&m=NN`, `&ui=1`, `&ships=N`, `&wpn=1`, `&m=92` Vergleichsbank …): `CLAUDE_DETAILS.md`. Übliche Adresse: `https://dev.hard-light.org/fs3/?v=NNN&ui=1&ships=9&wpn=1`. Rearm-Fenster braucht das Trägerschiff (`home:true`), Hangar einen Zerstörer.

---

## 6. Oberfläche, Fenster, Pausen

Regeln zu Formenvorrat (`th…`), Pausen und Fenstern: `CLAUDE_DETAILS.md`. Bei Arbeit an Bildschirmen zuerst dort lesen.

---

## 7. Waffen

Waffen sind Daten (`PRIMARIES`, Sekundärliste in `70_ui.js`). Regeln: `CLAUDE_DETAILS.md`.

---

## 8. Missionen

Geschriebene Missionen stehen als Daten in `SCRIPT_WAVES` (`30_waves.js`),
mit Einheiten (`u`) und Ereignissen (`ev`). `swtest` prüft sie und nennt am
Ende seiner Ausgabe alle gültigen Auslöser und Wirkungen — **die Sprache aus
dem Code und aus `swtest` lesen, nicht aus dem Gedächtnis.**

`era:'fs1'` und `orig:N` machen eine Mission zur FS1-Mission (FS1-Regeln,
FS1-Waffen nach Freischaltzeitpunkt F21); ohne `era` ist sie FS2.

Eine **Kennung steht für eine Gruppe**, nicht für ein Schiff: `byId()` gibt
jede Einheit zurück, die sie trägt, und ein Auslöser darf mehrere mit `+`
nennen (Mission 78: drei Geräte, ein Scan-Auslöser). Das ist Absicht.

**Andocken wird nie in einer Mission gelöst (Silvio, 24.10.2026, F99).**
Wie ein Schiff andockt, steht in den Andockdaten der Originalmodelle
(Lage, Tiefe, Richtung, Anflugweg) und läuft für alle Missionen nach einem
Ablauf: anfahren, auf dem Anflugweg einschweben, laden, auf demselben Weg
ausschweben, abfahren. Eine Mission nennt nur, wer an wen andockt. Ein
Andockfehler wird im gemeinsamen Ablauf oder in den Modelldaten behoben,
nie mit einem Sonderschalter für eine Mission oder ein Schiff — und nie
ohne Bild aus dem Spiel von allen Phasen.

**Jeder Missionsentwurf nennt von Anfang an auch den Besprechungstext und
die Auftragsknöpfe** (Silvio, 28.11.2026: „Für jede kommende FS1, STR und
FS2 Mission möchte ich dich bitten, dass du festhältst, dass neben der
Missionsplanung, also der Tabelle, auch die Briefingtexte und die Buttons
mit angegeben werden, damit ich direkt schon darauf eingehen kann."). Also
nicht mehr erst die Einheiten und Ereignisse zeigen und die Texte in einem
zweiten Durchgang nachliefern: der Entwurf enthält beides, und Silvio
beurteilt alles in einem Zug.

- Der Besprechungstext nach den sechs Regeln unter F148 in
  `OFFENE_FEHLER.md`.
- **Alle** Knöpfe mit Name, Farbe und Zähler — auch die für Bonus- und
  Nebenziele, die im Spiel erst später auftauchen (Silvio, 26.11.2026).
- Farbe nach dem Auftrag: blau beschützen, gelb lahmlegen, rot zerstören;
  ein Scan bleibt farblos und behält sein Verb. Der Name ist nur das Ziel,
  weil die Farbe das Verb trägt (F151).

### Prüfliste für jede neue Mission — aus der STR-Runde 1 (v412 bis v422)

Fünf Missionen (M35 bis M39) haben elf Bauzyklen gebraucht. Silvio,
4.12.2026: „Es waren immerhin sehr viele Bauzyklen für lediglich 5
Missionen.“ Jeder Punkt unten hat mindestens einen Zyklus gekostet. **Vor
dem Hochladen jeden Punkt für jede geänderte Mission abhaken.**

**Spielregeln (Silvio)**
1. Kein Ausgang per Skript: keine gescriptete Explosion, keine Uhr, die
   einen Untergang erzwingt. Soll ein Schiff fallen, kommen mehr oder
   stärkere Angreifer, und der Nachbau misst, dass der Kampf es schafft.
2. Jedes bewaffnete Schiff, das angegriffen wird, schießt zurück — kein
   `noFire` als Abkürzung. Nur Stationen dürfen still bleiben oder leicht
   feuern.
3. Was das Original für spätere Missionen festlegt, ist Pflicht (Einstein
   muss in M36 ihre Kapseln schicken und untergehen, weil M37 darauf baut).
4. Kein Warten ohne Grund: Kapseln und Frachter, die fertig sind, springen
   bald ab statt minutenlang zum Rand zu kriechen; Begleitschiffe springen
   ab, sobald nichts mehr zu tun ist.
5. Ein Knopf erscheint erst, wenn sein Ziel im Feld ist.
6. Schiffe, die am Ende im Feld bleiben sollen (Empfänger einer Lieferung,
   Verstärkung, beschädigte Kreuzer), brauchen `stay` — sonst springen alle
   unsere Schiffe am Missionsende ab.

**Technische Fallen**
7. **Kommt die Einstellung beim Schiff an?** Unsere Schiffe entstehen über
   eigene Wege (`spawnProtected`, die Verbündeten-Zeile in `scriptUnit`),
   die Felder einzeln weiterreichen. `big`, `stay`, `noFire` fielen dort
   unbemerkt weg. Jedes neue Feld an einer verbündeten Einheit im Spiel
   nachprüfen (`byId('X')[0].feld`), nicht annehmen.
8. **Tempowerte sind klein.** `cross`, `dockSpd` werden mit der Feldgröße
   (×8,5) malgenommen. Frachter fahren 0,05 bis 0,4; `cross:2.5` war
   „Ultraspeed“. Vergleichswert aus bestehenden Missionen nehmen.
9. **`gescannt` fragt nur lebende Schiffe.** Was nach dem Abschuss noch
   gelten soll, mit `merken`/`gemerkt` festhalten. Zähler `gescannt` merkt
   sich den Scan seit v421 selbst.
10. **Nachschub nach dem Schlüsselereignis.** Gegner warten in einer
    Schlange hinter der Höchstzahl im Feld und kommen nach, wenn Platz
    wird — auch nach dem Untergang, der die Mission beenden soll. Mit
    `nachschub ende` und `abzug` abschließen.
11. **Getarnte eigene Schiffe** (sehen bis zum Scan fremd aus) laufen als
    Gegner: am Rand zählten sie als entkommen und standen rot im Log.
    `friend:true` setzen.
12. **Neuer Rumpf** braucht Geschützdaten (`F3D_GUNS` in `59_field3d.js`)
    und einen Eintrag in `hlp_mounts_final.json`, sonst schießt er nicht.
    Fehlt eine Waffentabelle (FSPort), **Silvio fragen**, nicht raten.
13. **Fracht:** Größe und Sitz im echten Spiel ansehen (Kiste in der Bucht,
    nicht auf den Aufbauten); beim Wenden dreht sie mit dem Frachter.

**Prüfen**
14. Im Nachbau **bis zum Missionsende** spielen, auch was nach dem
    Schlüsselereignis kommt, mit einem realistisch starken Spieler (nicht
    nur `FS.killSmall`) und mehrmals, weil der Zufall mitspielt.
15. Eine Prüfung misst, **was das Spiel wirklich tut** (Werte am lebenden
    Schiff), nicht eine Nachrechnung daneben — `docksim` rechnete die Kiste
    richtig, das Spiel zeichnete sie trotzdem falsch. Jede neue Prüfung
    gegen die kaputte Fassung stellen.
16. Sichtbares im echten Spiel auf dem Dev-Server mit Bild prüfen, bevor
    „fertig“ gesagt wird (Abschnitt 1).
17. Bei unklarer Aussage **nachfragen statt deuten**, immer nur eine Frage,
    und unter einer Auswahlkarte keine zweite Frage im Text.

Was seit v240 an Einheiten, Auslösern und Wirkungen dazukam (`escHit`,
`ride`, `mark`, `wenn` …) und wie das Andocken seit v283 läuft:
`CLAUDE_DETAILS.md`, Abschnitt B.

## 9. Rammmechanik

Regeln: `CLAUDE_DETAILS.md`. Nur bei Arbeit an Rammen/Kamikaze lesen.

## 10. Werkzeuge außerhalb des Spiels

`tools/pof/` (Modelle), `missions_read.py` (Originalmissionen): Beschreibung in `CLAUDE_DETAILS.md`. Modelle gehören nicht ins Repo.

## 11. Was nicht angefasst wird

`hlp_shooter_v*_logic.html` (erzeugt, Änderungen nur in `src/`), der AUTO-Bereich in `CODEMAP.md`, `archiv/` (nur auf ausdrücklichen Wunsch), Bilddaten `ICON_DATA`/`PLANET_DATA`/`SUN_DATA` bleiben leer. Beim Suchen `src/` durchsuchen, nicht das Verzeichnis.
