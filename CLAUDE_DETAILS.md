# FS3 — Ausgelagerte Einzelheiten

Aus `CLAUDE.md` herausgenommen, damit diese nicht bei jeder Sitzung mitgelesen
wird. **Nichts davon ist gestrichen.** Nur bei Bedarf lesen (gezielt suchen).

## A. Prüfstufen im Detail

### `endsim` — kann eine Mission überhaupt enden?

Bei 100 Missionen ist von Hand nicht mehr zu überblicken, ob eine Mission auf
**jedem** Weg ein Ende hat. F13 war genau das: in M68 saß eine Verlustschranke
auf allen drei Ereignissen, die den Nachschub abstellen, und die Mission hatte
überhaupt kein Ende mehr.

`endsim` liest `SCRIPT_WAVES` als Daten und braucht **keinen Browser** — 80
Missionen in einer Sekunde. Es prüft die drei Fälle, in denen die **Daten**
einer Mission das Ende zunageln:

1. Ein Ereignis, das die Welle offenhält (`einwarpen`, `seite`), wartet auf
   eine Kennung, die in keiner Einheit der Mission steht. `evPending()` lässt
   so ein Ereignis nur los, wenn die Einheit **da war** und weg ist — eine
   Einheit, die es nie gab, war nie da. **Ein Tippfehler in einer Kennung
   reicht für eine Mission ohne Ende.**
2. Nachschub angeschaltet und nie abgeschaltet. Der Nachschub ist kein
   Ereignis, er hängt an `evReinf`, also wird `liveThreatCount()` nie null.
3. Eine Uhr gestartet und nie gestoppt. `missionTimerLeft()` gibt nach Ablauf
   **0** zurück, und das Wellenende verlangt kleiner null — eine abgelaufene
   Uhr hält die Welle genauso wie eine laufende.

Dazu eine Prüfung am Quelltext: in `EV_LOST_GUARDS` darf **keine** Wirkung
stehen, die die Welle freigibt. Das ist die F13-Zusicherung.

**Alle Listen liest `endsim` aus dem Code**, nicht aus einer eigenen Kopie:
welche Auslöser auf eine Kennung gehen (die Fälle in `evTrig`, die `byId()`
oder `evSeen()` fragen), was die Welle offenhält (aus `evPending()`), was den
Nachschub abschaltet und was die Uhr stoppt (die Fälle in `evFire`, in deren
Rumpf `evReinf = false` beziehungsweise `missionTimer = {end:0` steht). Die
erste Fassung hatte diese Listen von Hand geschrieben, dabei `ende`
übersehen — das `evReinf = false` setzt wie `abzug` — und meldete M35, M45
und M50 als endlos, obwohl alle drei auf `ende` enden. **Eine von Hand
geschriebene Liste veraltet.**

### `warpsim`: Umfang, Tempo und derselbe Würfel

- **Umfang:** stand fest auf `1-60`, während das Spiel 80 geschriebene
  Missionen hatte — 20 davon wurden nie geprüft, ohne dass es auffiel. Die
  letzte Mission wird jetzt aus `SCRIPT_WAVES` gelesen.
- **Tempo:** die Missionen sind voneinander unabhängig und laufen zu mehreren
  gleichzeitig (`WARPSIM_JOBS`, Standard 6, begrenzt auf die Zahl der Kerne).
- **Derselbe Würfel:** `warpsim` war nicht wiederholbar. Auf v232, Missionen
  1–8, meldeten zwei Läufe 4, 7 und 7 Befunde und verschiedene Schiffe —
  seriell gegen seriell genauso wie seriell gegen parallel. Flugbahnen, die
  Streuung beim Einsprung und die Größe einer Nachschubstaffel kommen aus
  `Math.random()`, also sah jeder Lauf eine andere Schlacht, und „all clean"
  hieß „diesmal sauber". **Das ist auch die Erklärung dafür, dass zwischen
  v232 und v233 eine Familie von 48 Befunden verschwand, ohne dass etwas
  angefasst wurde.** Der Würfel wird jetzt je Mission festgenagelt; drei
  Läufe (zweimal parallel, einmal seriell) kommen byteweise gleich heraus.
  Ein Nachteil, der benannt sein muss: **ein Startwert sieht je Mission
  einen** Flugverlauf, nicht alle. Für ein Tor ist Wiederholbarkeit richtig;
  `WARPSIM_SEED=n` sieht absichtlich einen anderen.

- **Zeichnen nur beim Sprung (v250):** ein gezeichnetes Bild kostet in der
  Cloud rund 40 ms (keine Grafikkarte), die Spiellogik 0,2 ms. `warpsim`
  zeichnete jeden der bis zu 40000 Schritte — eine halbe Stunde je Mission.
  Jetzt zeichnet es nur, solange ein Schiff springt oder ein Wirbel offen
  ist, und 40 Schritte danach: Mission 4 in 40 s statt über 30 min.
  Gegenprobe: `WARPSIM_DRAW=all` zeichnet wieder jedes Bild; mit
  `WARPSIM_MAXT=4000` kamen beide Arten auf M4 byteweise gleich heraus.

### Warnung zu `mechsim`

`mechsim.js` enthält eine **von Hand abgeschriebene Kopie** von `tickCapRam`.
Sie meldete „7 von 7 Starthöhen getroffen", während der Rammkreuzer im Spiel
sichtbar danebenflog — die Kopie konnte den Fehler nicht sehen. `ramsim.js`
ersetzt diesen Teil und liest das Original. Der veraltete Rammteil in
`mechsim` sollte bei Gelegenheit raus, damit er kein falsches Vertrauen
stiftet.

### Was Simulationen können und was nicht

Mehrfach hat eine Prüfung etwas bestanden, das im Spiel kaputt war. Immer aus
demselben Grund: **Die Prüfung ließ nur den Teil laufen, der geändert wurde.**

- `ramsim` rief nur `tickCapRam()`. Im Spiel bewegt `tickEnemies()`
  Großkampfschiffe **auch** — und stärker. Der Rammkurs wurde überfahren.
- `shipsim` öffnete das Rearm-Fenster über `toggleRearmMenu()`. Damit prüft
  man das Fenster, nicht den Knopf. Der Knopf war nie angeschlossen.
- `nctest` zählte, dass die Sicherung in **zwei** Trefferschleifen steht. Das
  Spiel wuchs auf vier; die Stufe blieb grün und hätte eine fünfte ungesicherte
  Schleife nie gesehen. Jetzt wird die Sicherung **an jede** Trefferschleife
  gebunden, die es gibt.

**Daraus die Regel:** Eine neue oder geänderte Prüfung immer **gegen die
kaputte Fassung stellen**. Fällt sie dort nicht durch, prüft sie das Falsche.
Praktisch: die Logikdatei in den Arbeitsordner kopieren, die Sicherung von
Hand herausnehmen, Prüfung laufen lassen — sie muss rot werden.

Wo eine Funktion zu verflochten ist, um sie laufen zu lassen (`tickEnemies`,
`flySmall`, `drawTitle`), wird **am Quelltext geprüft** — etwa, dass eine
Absicherung an der richtigen Stelle steht. Schwächer als ein Verhaltenstest,
aber besser als nichts.

---


## B. Missionssprache — was seit v240 dazukam

Geschriebene Missionen stehen als Daten in `SCRIPT_WAVES` (`30_waves.js`),
mit Einheiten (`u`) und Ereignissen (`ev`). `swtest` prüft sie gegen die
bekannten Auslöser und Wirkungen und nennt beide Listen am Ende seiner
Ausgabe.

**Strang (seit v240):** `era:'fs1'` und `orig:N` (Nummer des Originals in
der FS1-Kampagne) machen eine Mission zur FS1-Mission: FS1-Regeln,
FS1-Waffen nach ihren Freischaltzeitpunkten (F21), die Staffeln ohne
Schleuse. Ohne `era` ist eine Mission FS2. Dazu seit v240: Auslöser `da`
(Einheit ist im Feld oder war es; mit `d:30` „spätestens 30 s nach ihrer
Ankunft"), `anzahlUnter` mit mehreren Kennungen (`E1+E2`), `label` (Name
eines Schiffs), `warpIn` (ein Schützling springt ein), `home` (Trägerschiff).

Seit v249 (FS1 M4 bis M6): Auslöser `beschossen` (Schiff hat einen Treffer
abbekommen), Wirkung `zielteil` (Teilerfolg, gelbe Karte). Einheiten:
`escHit` (fährt erst los, wenn beschossen; `escDelay` = spätestens dann),
`subs` (Transporter mit Subsystemen zum Lahmlegen). Verbündetes Feuer geht
durch Kaperziele hindurch, wie durch Fracht.

Seit v250: `subs:'engines+weapons'` lässt nur die genannten Subsysteme
stehen (F28). `spread:1` an einer Asteroideneinheit verteilt die Brocken über
die ganze Kamerasicht statt nur den Missionsbereich (F32). Jede FS1-Mission
setzt mit `ship:` den Rumpf von Alpha 1 aus der Originaldatei (F27).

Seit v253 (FS1 M7 bis M13): Einheiten `ride:'F1', slot:n` (Fracht sitzt
von Anfang an auf Andockstelle n eines Frachters, fährt, springt und stirbt
mit ihm), `shock` (geht mit schadender Schockwelle hoch, `CARGO_SHOCK`),
`mark:'disable'|'destroy'|'protect'` (pulsierende Klammern, Wort darunter),
`subsDown` (Subsysteme schon zerstört), `spare` (Begleiter schonen sie, bis
jemand auf sie schießt), `fac` auch an Fracht und Geschützen. Kaperziele
(`capture`) fliehen nicht mehr, wenn ihre Waffen fallen. Mission: `pri`
(Primärwaffe in Bank 1, etwa die D-Advanced). Wirkungen: `markieren`
(`a2:'F1:protect'`, `'F1:'` nimmt sie weg), `fliehen` (`'F1+F2'` laufen los
wie beschossen), `opfer` (die eigene Seite will sie tot; deren Feuer kommt
an der Kapersperre vorbei). Auslöser: `genommen` (gekapert); `gescannt` und
`verlaesst` nehmen mehrere Kennungen mit `+`. Ereignisfeld `wenn:{t,a}`: eine
zweite Bedingung, die zugleich gelten muss. Ereignisfeld `solange:{t,a}`
(F108, v309): eine Bedingung, die **nicht** gelten darf — das Ereignis
bleibt aus, sobald sie zutrifft (M8: der Scan verlangt kein Lahmlegen mehr
an einem Frachter, der schon lahmgelegt ist).

Seit v254: ein Andockender kann halb um seine Längsachse rollen und unter
dem Ziel andocken (`rollV`/`rollC` drehen Andockpunkt, Geschütze, Subsysteme
und Trefferumriss mit). Fracht auf einem Frachter (`ride` oder angedockt)
liegt im 3D-Bild in seiner Tiefe (`f3dCargoHost`). Subsystem-Markierungen
drehen bei einer Wende mit (`turnC` in `subPos`).

**Seit v283 (F99): Andocken aus den Modelldaten, ein Ablauf für alle
Missionen** (Silvio, 24.10.2026). `tools/pof/mkdocks.py` schreibt je Rumpf
die Andockpunkte der POF in `hlp_mounts_final.json` (`docks`: Name, Lage
auch in der Tiefe, Richtung, Anflugweg, `clear`, Höhenkarte `hm`; dazu
`m3d`). `src/31_dock.js` fährt damit jedes Andocken gleich: anfahren
(vorwärts, Höhe zuerst, rollt halb herum, wenn beide Andockpunkte in
dieselbe Richtung zeigen — der Schalter `dockBelly` ist dadurch
weggefallen), auf dem Anflugweg einschweben, Kontakt. Wo sich die beiden
berühren, rechnet `dkMeet` aus den Höhenkarten beider Rümpfe; ein Container
wird höchstens so tief (zum Betrachter) gezeichnet, wie zwischen die Arme
passt (`_thin`), Länge und Höhe bleiben. Container einer Gruppe liegen von
Anfang an so herum, wie ihre Frachter sie brauchen (`dkPlanFor`: unter den
Armen der Poseidon kopfüber). `docksim` Teil 12 prüft jedes Paar der
Missionen 1–18 (sitzt der Container auf dem Andockpunkt, nicht obenauf auf
Armen oder Aufbauten?), Teil 13 den Ablauf. **Seit v285 (F101):** wer an
ein Schiff (keinen Container) andockt, schaut angedockt in dessen Richtung,
weil beide gemeinsam durch den Wirbel des größeren springen
(`tickDockWarp`). Er fährt vorwärts bis zum Haltepunkt, dreht dort sichtbar
um, wenn nötig, und schwebt erst dann ein (`k.wantLeft` in `dkApproach`);
`docksim` Teil 14. Rümpfe ohne Modelldaten
fahren noch den alten Weg; ein neuer Rumpf bekommt sie mit
`python3 -I tools/pof/mkdocks.py <MVPS> hlp_mounts_final.json <schlüssel>`.

Eine **Kennung steht für eine Gruppe**, nicht für ein Schiff: `byId()` gibt
jede Einheit zurück, die sie trägt, und ein Auslöser darf mehrere mit `+`
nennen. Mission 78 gibt ihren drei Geräten dieselbe Kennung, damit **ein**
Scan-Auslöser für alle drei gilt. Das ist Absicht, kein Fehler.

---


### Seit v257 (Mission 14, Tombaugh)

- Einheit `ally:'ter_…'`: ein verbündetes Großkampfschiff nimmt diesen
  Eintrag aus `ALLY_DEFS` statt des aus dem Bild abgeleiteten. Nur für
  Missionen: `ter_taranis` (Cain, feuert nicht), `ter_halkins` (Chronos,
  Kreuzerklasse, damit die schweren Beams sie nehmen), `ter_tombaugh`
  (Station, bleibt stehen, springt am Ende nicht).
- Einheit `dockStay:true`: bleibt angedockt, bis die Wirkung `abdocken` sie
  löst; dann fährt sie mit `cross` davon.
- `beamFocus:'R1>H1>O1'`: eine Reihenfolge — der erste noch lebende, den
  der Turm erreichen kann. Erreicht er keinen, nimmt er wie sonst den
  nächsten.
- `beamMul` auf einem Supergroßkampfschiff: ihre Beams treffen so viel
  härter.
- `fac` auf einer `sd`-Einheit: die Lucifer in einer Mission unter `hol`.
- Ereignis `hold:true`: hält die Welle offen, bis es gefeuert hat (sonst
  endet die Mission, sobald nur die unverwundbare Lucifer übrig ist).
- `nachschub` mit einer Fraktion statt `an` (`'shivan'`): der Nachschub
  kommt aus deren Pool, nicht aus dem der Welle.

### Seit v258

- `stopX` auf einer `sd`-Einheit: springt bei `x` ein und kommt bei `stopX`
  langsam zum Stehen.
- `shieldShow` auf einer unverwundbaren Einheit mit Schild: erfassbar und
  beschießbar, jeder Treffer lässt den Schild aufflackern.
- Mission `planet:{x, y, w}`: ein fester Planet an dieser Stelle des
  Bildschirms (Mitte), statt der gewürfelten.
- Mission `pri:['avenger','avenger']`: eine Liste setzt jede Primärbank.
- Im FS1-Strang fliegen verbündete Jäger und Bomber nur Rümpfe aus
  `FS1_ALLY_INTRO`, die bis `orig` eingeführt sind (`allySmallPool`).
- Beams auf ein Schiff (nicht `slash`, nicht auf den Spieler) haften an
  einer Rumpfstelle (`beamAnchor`, `beamAncPt`) und treffen nur dort.
- Effekte an einem Großkampfschiff: zwischen `hullFxBegin(e)` und
  `hullFxEnd(h)` erzeugt, liegen sie in ihrer Tiefe (`hz`) und bleiben beim
  Kameraschwenk auf dem Rumpf.
- `f3dWarp(..., pz)`: der Wirbel in der Tiefe des Schiffs.

### Seit v259

- `f3dRender(items, warm, beams)`: ein Tiefenpuffer für den ganzen Stapel,
  jedes Schiff in seiner Scheibe (`gl.depthRange`), Stencil = Nummer des
  obersten Schiffs. `beams` nur aus `f3dFlush`.
- Beams zwischen zwei Modellen: `drawBeamRays` sammelt sie in `F3D_BEAMS`
  (`f3dBeam3D`), `f3dBeamPass` zeichnet sie; `f3dBeamEnds` (Turm, Treffpunkt
  auf der Oberfläche, `b.anc.surf`, `b.anc.vis`).
- `shieldShow`-Einheiten fangen auch Geschosse ab (`bulletOnHull`).
- Radar: `boss`-Kulisse wird gezeigt.

### Seit v260

- `hullFxBegin(e, z)`: Effekte in einer eigenen Tiefe (Oberflächenpunkt).
- `dmgSurf(e, u, v, cache)` / `hullSurfPt`: der sichtbare Punkt der
  Rumpfoberfläche zu einer Stelle der Seitenansicht, im Schiff mitgeführt.
- `f3dRayHitsLocal`: nächster und fernster Schnitt mit dem Modell.
  `f3dBeamEnds` liefert S (Turm), T (Eintritt), X (Austritt), F (dahinter).
- Großkampf-Geschosse: `hz0` (Starttiefe), steigen beim Zeichnen
  (`shotsView`); `capGunShot(..., m)` braucht den Turm.

### Seit v261

- 3D-Beam: eine Gerade S → T → X → F (`f3dBeamEnds`, `d`, `exitDist`).
- Ein- und Austritt im 3D-Bild (`f3dBeamHitFx`), nur in der Scheibe des
  getroffenen Schiffs und im freien Raum gezeichnet (Scheiben merken sich
  ihre Schiffe, `slices[i].ships`). Länge des Austritts: `BEAM_EXIT_LEN`.
  Für 3D-Beams kein flaches Trefferfeuer mehr in `beamImpactAt`.

### Seit v275 (F89, Phidias-Reparaturdrohnen)

- Einheit `repair:'A1', repPct:N` an einem Transporter (`c:'tr'`, eigene
  oder feindliche Seite): er schickt nacheinander zehn Phidias-Drohnen
  (`suphidias`, `64_repair.js`) aus, die den Rumpf von A1 reparieren. `repPct`
  = Prozent ihres Rumpfs je Sekunde, wenn alle zehn arbeiten. Nur der Rumpf,
  keine Subsysteme. Die Drohnen fliegen wie Jäger (`flyDrone`), arbeiten die
  Schadenszeichnungen ab (`repPickSpot`; eine Zeichnung verblasst über
  `fix`) und fliegen bei vollem Rumpf zurück; dann springt der Transporter.
- Auslöser `repariert` (Schiffskennung) und `reparaturGescheitert`
  (Transporterkennung: alle zehn abgeschossen, der Transporter springt).
  Der Transporter verloren: die Drohnen fliehen an den näheren Rand.
- Risse schließen sich seitdem nicht mehr schlagartig, sondern verblassen
  (`g.fix`, `dmgTick`).
- Testmission 91 (`&m=91`). Modell, Strahlbilder (`models/suphidias/
  repair_*.webp`), Sprite `sprites/te-su-phidias.png` (gerendert mit
  `tools/pof/mksprite.py`) und Klänge `sounds/repair_*.{mp3,wav}` kommen als
  ZIP auf den Server, nicht ins Repo (Mikes Arbeit, sein OK liegt vor).

### Seit v268 (F89)

- Einheit `land:'GA'` an einer Rettungskapsel (`c:'ep'`, `side:'ally'`):
  sie fliegt mit Jägerkurven (`podFly`, `POD_SPEED`, `POD_TURN`) unter den
  Rumpf von GA, um dessen nächstes Ende herum statt quer darüber, und wird
  in den Hangar gezogen (`POD_IN_T`). Danach gilt sie als gerettet
  (`EV_LEFT`, `protSaved`).
- Seit v269 fliegen sie die echten Anflugwege der Fighterbay aus dem Modell
  (`$bayNN`): `tools/pof/mkbays.py <MVPS> hlp_mounts_final.json` schreibt sie
  als `bays` (Liste von Wegen, Punkte `[dx, dy, Tiefe]` von außen nach innen)
  in die Mount-Daten aller Zerstörer. Die Kapseln teilen sich die Wege eines
  Schiffs der Reihe nach (`podFly`, `podBayPt`). Ohne `bays` gilt die
  Bauchmitte (`POD_BAY`, `bay:[u, v]` an der Einheit).
- Seit v270 fliegt eine Kapsel ab dem zweiten Wegpunkt in der Tiefe des
  Zerstörers (`podHost`, `podD` = Anteil der halben Breite zur Kamera, über
  `f3dCargoHost`/`f3dCargoZ` wie Fracht) und am letzten Punkt weiter hinein
  (`POD_IN_DEPTH`) statt zu schrumpfen.
- Mission 90 ist eine reine Testmission (`&m=90`), nicht Teil der Kampagne.

## C. Werkzeuge im Detail

### `tools/pof/` — der POF-Umwandler

Macht aus den FreeSpace-Modellen (POF) das Format, das das Spiel aus
`models/<rumpf>/` lädt: `lo.bin`, `hi.bin` beziehungsweise `full.bin.gz`
und die Texturen als `c/n/g512.webp` und `c/n/g1024.webp`. Python 3 mit
Pillow; in der Cloud ist beides vorhanden (geprüft: Pillow 12.3, WebP ja).

**Das ist der Weg, auf dem alle über hundert Rümpfe entstanden sind.** Er lag
lange außerhalb des Repos und war damit für eine Cloud-Sitzung nicht
vorhanden; Silvio hat ihn in v233 nachgeliefert. Die eigene Anleitung steht
in `tools/pof/README.md`.

**Ein neuer Rumpf:** eine Zeile in `HULLS` in `buildmodels.py`
(`'schluessel': ('MV_Assets_T_1', 'PofName')`) und das Skript für diesen
Schlüssel laufen lassen. `HULLS` ist zugleich die Liste, welcher Spielrumpf
aus welchem MediaVP-Modell kommt — die einzige, die es gibt.

```
export FS3_MVPS=/pfad/zu/MVPS-473
python3 -I tools/pof/buildmodels.py models fimyrmidon,codeimos
```

**Das Spielfeld lädt nur `full.bin.gz`** (`f3dLevel`, seit v201). `buildmodels.py` schreibt `lo.bin`/`hi.bin`; danach für jeden neuen Rumpf auch
`python3 tools/pof/buildfull201.py models <schluessel>` laufen lassen, sonst bleibt das Modell im Feld ohne Textur (SAC 2 in v426, F177).

**Die Modelle gehören nicht ins Repo** (`models/` ist gesperrt). Sie gehen
als ZIP mit Pfaden `models/<schluessel>/…` auf Silvios Server, wo `build.sh`
sie ins Web-Verzeichnis kopiert.

Dazu im selben Ordner: `mkwarp.py` (die Sprungtor-Scheibe), `mkfxsheets.py`
(die Explosions- und Rauchbilder aus den MediaVP-Effekten), `mkthrusters.py`,
`builddebtex.py`.

### `missions_read.py` — die Originalmissionen lesen

Liest die FreeSpace-Missionsdateien in `fs1/`, `str/`, `fs2/` samt ihren
Kampagnendateien. **Keine 1:1-Übersetzung** — eine FreeSpace-Mission hat 35
bis 65 Schiffe und 30 bis 54 Ereignisse, eine FS3-Mission eine Handvoll
Einheiten. Genommen wird daraus, **was in einer Mission passiert**.

`--klassen` sagt, welche Schiffsklassen vorkommen und welchen FS3-Rumpf jede
bekommt. Die Tabelle `HULL` darin ist ausgeschrieben, nicht geraten (FS3
kürzt Namen ab und trägt einen alten Schreibfehler), und wird gegen
`HULL_LEN` im Spiel geprüft.

---

### Seit v262 (Mission 15, The Aftermath)

- Einheit `dockBeside:dy` (zusammen mit `dockTo`): sie dockt nicht an,
  sondern fährt neben das zugewandte Ende des Ziels, `dy` über (-) oder
  unter (+) seiner Mitte, hält dort (`dockHold`) und springt aus. So stehen
  mehrere Transporter an einem Zerstörer nebeneinander statt übereinander.
- Ein Dockauftrag, dessen Ziel noch nicht eingesprungen ist, wartet an Ort
  und Stelle (war schon so, wird in M15 genutzt).
- Das Radar zeigt Aufsammelbares als blinkenden Punkt (grün Reparatur,
  blau Leben).

### Seit v263 (Mission 16, The Big Bang; F82, F83)

- Verbündetes Großkampfschiff: `hurt:0.92` (startet mit diesem Anteil des
  Rumpfs), `bigBang:true` (ihr Ende ist eine große Druckwelle `BIG_BANG`,
  die Jäger, Bomber und den Spieler trifft).
- Geschosse und Flak der Großkampfschiffe starten am sichtbaren Turm in
  der Spielebene (`capSeenPt`); der Aufstieg aus der Tiefe ist weg (F82).
- Die Antwort auf ein gerufenes Großkampfschiff kommt von der Fraktion der
  Gegner der Mission (`missionFoe`, `scriptFoe`), nicht vom Zyklus (F83).

### Seit v264 (F84, F85, F86)

- Mission `huntShare:1`: dieser Anteil der Jäger geht auf das Jagdziel
  (`jagd`/`hunt`); sonst `HUNT_SHARE` (die Hälfte).
- FS1-Standardbewaffnung wächst mit (`fs1Grown`): ab Avenger keine ML-16
  mehr, ab Interceptor keine MX-50, für Spieler und Computer. Die ML-16
  verschwindet dann auch aus der Auswahl.
- Raketenaufschaltung: solange das Ziel im sichtbaren Ausschnitt ist; Klänge
  `lock_seek` (Schleife) und `lock_on` (`sndLock`).

---

# Aus CLAUDE.md verschoben (6.12.2026, wortgleich: Abschnitte 3–7 und 9–11)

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
| `&arkend=win`, `&arkend=lost` | Abschlussbildschirm des FS1-Arks sofort, mit Beispielzahlen (F239) |
| `&ui=1` | Start mit 50.000 Punkten, um Supportschiffe zu rufen |
| `&pts=N` | Start mit N Punkten (für Tod und Game Over) |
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
| `&m=23&film=1` | Aufnahme-Modus (F247, v644): nur die Lucifer und ihr Schuss auf den Planeten, ohne Spieler, Gegner, Leiste und Mauszeiger; Pfeiltasten bewegen die Kamera |
| `&m=95` / `&m=96` | Testbänke Treffer-/Explosionsoptik (F190, F194): m=95 Beschuss und Explosionsvorführung, m=96 zehn Großkampfschiffe in zwei Reihen, ignorieren den Spieler, 1–2 Schüsse bis zur Explosion |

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

### Zeichnen, das auch in Firefox schnell ist (F247, v646)

- Eine **fertige** eigene Zeichenfläche wird über `cardPic(c)` gezeichnet (`61_glow.js`). Sonst lädt Firefox sie in jedem Bild neu auf die Grafikkarte. Wird die Fläche noch einmal bemalt, **nicht** `cardPic` nehmen: das Bitmap bliebe alt.
- Im Gefecht keine Farbverläufe, kein `clip()` (außer gerades Rechteck) und keine drehenden Umrisse je Bild, sondern vorab malen (`fadeStrip`, `radSprite`, `debBake`).
- Nur `source-over` und `lighter`. Das Szenario „F247 v646“ zählt mit.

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
   `ramsOnContact()`. Seit v628 (F246) rammt außerdem jede Einheit mit
   `kami:N` (`+Kamikaze Damage` der .fs2), mit genau diesem Schaden. Aufprallprüfung und gelber Doppelwinkel lesen sie beide,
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

## F195 (STR Runde 4, M52 bis M54): neue Felder und Wirkungen

- `ramFoe:'ID'`, `ramSpd`, `ramHold` an einem eigenen Großkampfschiff: es fährt auf das Feindschiff zu und rammt es (`tickAllyRam`, `60_effects.js`); das Ziel steht danach `ramHold` Sekunden still (`crossHold`). `separateCapitals` lässt es in Ruhe. Auslöser `gerammt` gilt auch dafür.
- `bayScan:true` an einer Hades mit `scanSubs`: sechster Scanpunkt FIGHTERBAY am Dock-Punkt des Modells. Der Auslöser `gescannt` nimmt `b:'sub+sub'`, der Hauptauftrag `zielSubs` mit `zielZaehl:'subs'`.
- Wirkung `fluchtUhr`, `a2:'ID:Sekunden'`: startet die Sprunguhr eines Großkampfschiffs; ist ihre Navigation zerstört, steht die Uhr still (`runFlee`).
- `subMul`: nur die Subsysteme zäher machen (`hullMul` lässt sie unberührt). Der `sd`-Zweig von `put` reicht `hullMul`, `hurt`, `subsDown`, `subMul` weiter (vorher nicht).
- Ein Hauptauftrag wird von jeder Wirkung `ziel` geschlossen und als erfüllt gewertet: weitere Aufträge einer Mission immer als `nebenziel` oder `bonus` setzen (M53: Herschel).
- Eine geschriebene Mission endet nur, wenn kein Ereignis mit `hold:true` mehr offen ist: ein `abzug` mit `hold` nach `verlaesst X` hält die Welle für immer offen, wenn X stirbt statt zu springen (M54).
- Modell Karnak: `tools/pof/buildmodels.py` und `buildfull201.py` für `inkarnak`, Geschütze mit `tools/pof/mkguns.py`; ZIP `runde4-modelle.zip` (Pfade `models/inkarnak/…`).
