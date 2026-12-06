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

Die Quelle liegt in `src/`. `assemble.py NNN` setzt die Teile in der
Reihenfolge ihrer Namen zu `hlp_shooter_vNNN_logic.html` zusammen — einer
Datei mit einem Skriptblock, wie alles flussabwärts sie erwartet.

| Datei | Zeilen | Inhalt |
|---|---|---|
| `00_head.html` | 44 | HTML-Hülle, CSS |
| `10_core.js` | 363 | Canvas, Kamera, Welt, Auflösung, Palette, Schriften |
| `12_audio.js` | 576 | Klang: Dateien, Mischung, Entfernung, Stummschaltung |
| `20_render.js` | 2543 | Formenvorrat, Sprites, Masken, Nebel, Planeten, Sterne, Partikel |
| `30_waves.js` | 4417 | Ären, Kampagne, Spawn, Wellenplan, geschriebene Wellen, Spielerschiffe |
| `40_world.js` | 2687 | Gegnerfabrik, Schaden, Schilde, Tickets, Eskorten, `playerOnly` |
| `50_combat.js` | 3377 | Asteroiden, Flug, Zielerfassung, Subsysteme, Beams, Mounts |
| `55_arms.js` | 342 | Bewaffnung |
| `56_banks.js` | 405 | Waffenbänke, Sprengköpfe |
| `57_turrets.js` | 387 | Geschütztürme |
| `58_model3d.js` | 291 | Modelldaten |
| `59_field3d.js` | 1775 | 3D-Darstellung der Schiffe im Feld |
| `60_effects.js` | 1626 | Treffer, Explosionen, Kollision, `update()` |
| `61_glow.js` | 232 | Leuchten |
| `62_perf.js` | 66 | Leistungsmessung |
| `63_fxanim.js` | 222 | Effektbilder (FreeSpace-Animationen, base64) |
| `64_repair.js` | 309 | Phidias-Reparaturdrohnen (v275) |
| `65_fxgl.js` | 190 | Sammelzeichner: viele gleiche Effekte in einem WebGL-Befehl (F104, v304) |
| `66_warm.js` | 109 | Vorwärmen beim Missionsbeginn: erstmalige Arbeit im dunklen Bild (F104, v307) |
| `70_ui.js` | 4450 | `draw()`, Leiste, alle Fenster, Titel, Waffentabellen |
| `71_radar_icons.js` | 30 | Radarsymbole |
| `72_target.js` | 439 | Zielerfassung, Zielkasten |
| `99_tail.html` | 2 | Abschluss der Hülle |

**Die Datei war nie thematisch sortiert.** Geschnitten wurde an
zusammenhängenden Zeilengrenzen, damit byteweise dasselbe herauskam wie
vorher. Manches liegt deshalb in einem Teil, dessen Name nicht passt:

- `syncPause()`, `panelOpen()`, `holdResume()`, `thFit()`, `thChamferPath()`
  liegen in `20_render.js`, nicht in `70_ui.js`.
- `shardBurst()` und die Waffentabelle `PRIMARIES` liegen in `70_ui.js`.
- `PLAYER_SHIPS` liegt in `30_waves.js`.
- `ramsOnContact()` liegt in `50_combat.js`.

**Also vor dem Ändern suchen, nicht raten.**

`CODEMAP.md` hat oben einen handgeschriebenen Wegweiser und darunter einen
Index, den `codemap.py` aus der neuesten Logikdatei erzeugt. Der Index wird
**nicht von Hand** geändert.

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

`checks.sh` hält von selbst an, wenn die Logikdatei **nicht** das ist, was
`src/` ergibt — sonst prüft man eine Fassung von vorher. Die ausführliche
Ausgabe jeder Stufe steht danach in `checks.log` (nicht im Repo).

| Stufe | prüft | Dauer |
|---|---|---|
| `syntax` | `node --check` auf dem Skript | Sekunden |
| `loadtest` | jede Anweisung auf oberster Ebene läuft durch | Sekunden |
| `swtest` | alle geschriebenen Missionen gegen Auslöser und Wirkungen | Sekunden |
| `docksim` | Andockfälle | Sekunden |
| `mechsim` | Mechanik — **siehe Warnung unten** | Sekunden |
| `shipsim` | Hangar, Leiste, Rearm-Fenster, Titel, Tastatur, Pausenregeln | Sekunden |
| `callsim` | Rufmenü, Textüberlauf | Sekunden |
| `pausesim` | Pausenlogik | Sekunden |
| `hudsim` | obere Leiste, Zeiger, Hover | Sekunden |
| `ramsim` | Rammmechanik | Sekunden |
| `wpnsim` | Waffen, Splitter, Subsystemtreffer, Flak | Sekunden |
| `nctest` | Nichtkämpfer: verbündetes Feuer geht durch Fracht hindurch | Sekunden |
| `endsim` | **kann jede Mission überhaupt enden?** — siehe unten | Sekunden |
| `fieldsim` | **spielt echte Missionen** in einem Browser ohne Fenster | Minuten |
| `warpsim` | jeden Ein- und Aussprung in jeder Mission | Minuten |

`fieldsim` und `warpsim` brauchen Playwright mit Chromium. In der Cloud ist
beides vorhanden; auf Silvios Server laufen sie nicht.

Die meisten Stufen ziehen die **echten** Funktionen mit regulären Ausdrücken
aus der Logikdatei und lassen sie gegen Attrappen laufen. **Ruft eine
geprüfte Funktion eine neue auf, muss die neue in die Namensliste der
betroffenen Stufe** — sonst bricht die Stufe mit „x is not defined" ab. Genau
das war bei `nctest` passiert: `playerOnly()` rief seit v203 `freighterArmed()`
auf, und die Stufe lief seitdem nicht mehr durch.

### Details zu den Prüfstufen

**Neue oder geänderte Prüfung immer gegen die kaputte Fassung stellen** —
fällt sie dort nicht durch, prüft sie das Falsche. Die Einzelheiten zu
`endsim`, `warpsim` (Umfang, Tempo, fester Würfel), `mechsim` und was
Simulationen nicht können stehen in `CLAUDE_DETAILS.md`, Abschnitt A.
Nur nachlesen, wenn man an diesen Stufen arbeitet.

## 5. Ansichtsschalter für Tests

An die URL anhängen. Geprüft gegen den Code in v216:

| Schalter | Wirkung |
|---|---|
| `?v=NNN` | nur zum Umgehen des Browser-Zwischenspeichers |
| `&ui=1` | ein Ticket jeder Klasse: Kreuzer, Korvette, Zerstörer, Colossus |
| `&ships=N` | N Schiffe (1–9) sofort freigeschaltet |
| `&wpn=1` | alle Waffen sofort verfügbar |
| `&m=NN` | direkt in geschriebene Mission NN |
| `&test=1..5` | Testwellen |
| `&ship=name` | ein bestimmter Rumpf zum Testen |
| `&fs1=N` | Übungsmodus (Rest der verworfenen FS1-Kampagne) |
| `&practice=1` | Übungsmodus |
| `&warp=oval\|rund\|alt` | Form des Sprungtors |
| `&warm=0` | ohne das Vorwärmen beim Missionsbeginn (F104, v307), zum Vergleichen |
| `&m=92` | Vergleichsbank (F177, v426): alle Frachter, Transporter und Kisten in wahrer Größe nebeneinander, angedockte Paare und eine Runde mit Kisten im Flug — keine Mission, keine Gegner |

Übliche Testadresse:
`https://dev.hard-light.org/fs3/?v=217&ui=1&ships=9&wpn=1`

**Das Rearm-Fenster braucht das Trägerschiff der Mission** im Feld
(Einheit mit `home:true`, F22, seit v240) — keine Korvette, nicht irgendein
Großkampfschiff. Der Hangar braucht einen **Zerstörer**.

---

## 6. Oberfläche: ein gemeinsamer Formenvorrat

Alle Bildschirme werden aus **einem** Satz Formen gebaut, in `20_render.js`
(`thChamferPath`, `thPlate`, `thGloss`, `thCutGlint`, `thGlowPath`,
`thBrackets`, `thScale`, `thFrame`, `thFit`, `thRGBA`). Ein Bildschirm nimmt
daraus und erfindet nichts Eigenes.

- Der **Leuchtring und die Winkel gehören dem aktiven Zustand.** Was bloß
  verfügbar ist, bekommt nichts.
- **Kein Courier** in neuen Bildschirmen. Tahoma (`thLabel`) für
  Beschriftungen, Segoe UI (`thValue`) für Werte.
- **Jeder Text durch `thFit`**, mit der Breite seiner Zelle. Sonst laufen
  Beschriftungen aus Knöpfen heraus.
- `UI()`, `uiLabel()`, `uiValue()`, `uiHLP()`, `thPanel()`, `thBevel()` sind
  Reste und verschwinden mit dem Umbau der Bildschirme, die sie noch nutzen.

### Pausen- und Fensterregeln

- `panelOpen()` fragt, ob **irgendein** Fenster offen ist. Ein neues Fenster
  trägt sich **dort** ein und sonst nirgends.
- **Nach dem Schließen bleibt das Spiel stehen**, bis einmal getippt wird.
  Dieser Tipp wird verbraucht und löst nichts anderes aus.
- **Jedes Fenster meldet sein Rechteck** (`window._*PanelRect`) und schluckt
  Klicks darauf. Nur außerhalb wird geschlossen.
- `syncCursor()` entscheidet als **einzige** Stelle über den Mauszeiger.

---

## 7. Waffen

Waffen sind **Daten**, keine Verzweigungen: `PRIMARIES` und die Sekundärliste
in `70_ui.js`. Eine neue Waffe ist eine Zeile.

- **Bomben nur für Bomber, Raketen nur für Jäger.**
- Der Munitionsvorrat gehört zum **Rumpf** (`PLAYER_SHIPS.sec`), die Waffe
  skaliert ihn mit `ammoMul`.
- Der Wechsel **füllt auf**, auch auf dieselbe Waffe — daher der Name REARM.
- `shardBurst()` ist **einmal** geschrieben; Dante, Infyrno und die Flak rufen
  alle sie.
- Die Prometheus trägt Schadens- und Ratenfaktor **1,0**; daran ist
  nachweisbar, dass die Standardbewaffnung unverändert ist.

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

## 9. Rammmechanik — teuer erkämpfte Regeln

1. **Berührung heißt Rumpf an Rumpf, nicht Mitte an Mitte.**
2. **Gemessen wird am sichtbaren Rumpf** (`spriteBox()`), nicht am
   Bildrechteck: Sprites haben durchsichtige Ränder, und die kollidierten.
3. **Ein Rammkurs steuert sich selbst.** Die normale Stationsfahrt in
   `tickEnemies()` muss für `capRam` übersprungen werden.
4. **Wer `ramBlast()` ruft, nimmt das Schiff danach selbst aus `enemies`** —
   sonst bleibt es als Geist stehen: nicht abschießbar, aber weiter fliegend
   und feuernd.
5. **Kamikaze ist die Doktrin des Hammer of Light**, geregelt an einer Stelle:
   `ramsOnContact()`. Aufprallprüfung und gelber Doppelwinkel lesen sie beide,
   damit Warnung und Verhalten nicht auseinanderlaufen.

---

## 10. Werkzeuge, die nicht im Spiel stecken

- **`tools/pof/`** macht aus FreeSpace-Modellen (POF) die Dateien, die das
  Spiel aus `models/<rumpf>/` lädt. Ein neuer Rumpf: eine Zeile in `HULLS` in
  `buildmodels.py`, dann
  `export FS3_MVPS=/pfad/zu/MVPS-473` und
  `python3 -I tools/pof/buildmodels.py models <schluessel>`.
  **Die Modelle gehören nicht ins Repo** (`models/` ist gesperrt); sie gehen
  als ZIP mit Pfaden `models/<schluessel>/…` auf Silvios Server.
- **`tools/pof/mkdocks.py`** (v283, F99) schreibt die Andockdaten der
  Modelle in `hlp_mounts_final.json`. Ein neuer Rumpf, der andockt oder an
  dem angedockt wird, braucht sie, sonst fährt er den alten Weg und
  `docksim` meldet ihn.
- **`tools/pof/mkoutline.py`** (F103, Etappe 2) schreibt je Bild Rahmen
  (Länge, Höhe, Seitenverhältnis) und Umrisskarte aus dem Modell in
  `hlp_outlines.json`. Ein neuer Rumpf bekommt dort seinen Eintrag, sobald
  die Sprites wegfallen (Etappe 3).
- **`missions_read.py`** liest die Originalmissionen in `fs1/`, `str/`,
  `fs2/`. **Keine 1:1-Übersetzung** — genommen wird, was in einer Mission
  passiert. `--klassen` zeigt Schiffsklassen und ihren FS3-Rumpf.

Alles Weitere (Hilfsskripte, Tabelle `HULL`): `CLAUDE_DETAILS.md`, Abschnitt C.

## 11. Was nicht angefasst wird

- `hlp_shooter_v*_logic.html` — wird von `assemble.py` erzeugt. Änderungen
  gehören in `src/`.
- Der Bereich zwischen `<!-- AUTO:START -->` und `<!-- AUTO:END -->` in
  `CODEMAP.md` — erzeugt `codemap.py`.
- `archiv/` — Historie: alte Logikdateien (`archiv/logik/`), Patch-Skripte
  (`archiv/patches/`), erledigte Abschnitte der Fehlerliste
  (`archiv/OFFENE_FEHLER_ARCHIV.md`). Nur öffnen, wenn es ausdrücklich um die
  Historie geht. Alte Übergaben und Startprompts liegen in `docs/legacy/`.
- Bilddaten: `ICON_DATA`, `PLANET_DATA`, `SUN_DATA` bleiben in der
  Logikdatei **leer**. Der Packer `build_game.py` füllt sie beim Bauen aus
  den Ordnern auf dem Server. `SPR_DATA` ist seit v313 (F103 Etappe 4) nur
  noch die Stelle, an die der Packer `MOUNTS` und `OUTLINES` setzt — es gibt
  keine Schiffs-Sprites mehr, jedes Schiff kommt aus seinem Modell.
- Logikdateien älterer Versionen — sie liegen seit dem 5.12.2026 als Stand in
  `archiv/logik/`; im Hauptordner liegt nur die neueste. Wer einen alten Stand
  prüfen will, legt ihn vorübergehend zurück oder baut ihn mit
  `git checkout <commit> -- src/` und `assemble.py` neu. Beim Suchen
  im Code also `src/` durchsuchen, nicht das Verzeichnis: `grep -rn "x" src/`.
