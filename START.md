# FS3 — START (zuerst lesen, nur das; höchstens 10 KB)

Browserspiel FS3 für die HLP-Community. Silvio Walther ist kreativer Leiter, kein Programmierer, Antworten auf Deutsch in einfacher Sprache. **Sein wichtigstes Ziel: so wenig Nutzungsguthaben wie möglich verbrauchen.** Kurze Sitzungen, kurze Antworten, nichts Großes einlesen, Simulationen nur für die geänderten Missionen und nicht wiederholt. Standardmodell neuer Threads: Sonnet; Opus nur für schwere Missionslogik.

## Stand (22.12.2026)

- **15.12.2026 Schritt 5 (Neubau aus den .fs2, Runde 1): FS1 M1 bis M5 neu gebaut (v538 M1-M3, v539 M4+M5), Urteil von Silvio offen (F206 in OFFENE_FEHLER.md).** Entwurf: `/mnt/project-files/umbau/neubau/Runde1-Entwurf.md`; Werkzeuge `tools/abbildung.py` (Lageplan/Faktor aus .fs2), `tools/neubausim.js` (Durchspielen: `node tools/neubausim.js <logic> <M> [K] [Sek] [idle|spare]`). Neue Bausteine: Befehl `befehl`, Auslöser `spielerUeber`/`abgesprungen`, `wp` mit `dep`.
- **16.12.2026 Stand v569:** FS1-Neubau M1–M5 von Silvio ABGENOMMEN (F206, F208–F210 archiviert). Neue globale Regeln daraus: Kartenmaßstab je Mission (`mass`) gilt für Strecke, Tempo, Reichweite, nur nicht für Jäger/Bomber; Gegnerwaffen gegen unsere Großen mit Balancefaktor (foeK); Flügelmänner handeln nach dem Auftrag des Ziels (destroy angreifen, disable Triebwerk, Auftrag steht in EV_MARK); Jäger mit Schutzbefehl bleiben bei ihrem Schiff; Schiffe mit Wegpunkten und `dep` fliegen bis zum Sprung weiter. F207 (Balance) noch nicht formell abgenommen. Nächster Schritt: FS1 Runde 2 (ab M6), nur auf Silvios Go.

- **16.12.2026 v570: Abgleich-Werkzeug `tools/abgleich.js` (F211).** Vor jedem Missionsbau/jeder Lieferung laufen lassen: `node tools/abgleich.js <logic.html> <M>` (Abgleich mit der .fs2 und Nachbau-Prüfung, Markierungen `abgleich:{namen,gewollt}` in der Mission). Urteil zu den neuen Funden in M3–M5 offen.
- **17.12.2026 v584: M1–M5 komplett abgenommen, F211 archiviert.** Jede Werkzeugmeldung (v. a. „Knopf nie grün“) ist ein Fehler, bis Silvio sie ausdrücklich als gewollt entscheidet (dann `abgleich.gewollt` in der Mission). Offene Restmeldungen: F212. Neu im Spiel: Auslöser `feldFrei`, Wirkung `bonusEnde`, Einheitenfeld `atBack`, Wegpunktfeld `weiter`. Nächster Schritt: FS1 Runde 2 (M6–M10) nur auf Silvios Go.
- **19.12.2026 v591: FS1 Runde 4 neu gebaut (M16 Where Eagles Dare, M17 Tenderizer, M18 Shell Game, M19 Enter the Dragon, M20 Playing Judas = F219) und F218 (Silvios Test v590, M3/M5/M8/M11/M13/M15) mitbehoben, Urteil offen.** Entwurf `/mnt/project-files/umbau/neubau/Runde4-Entwurf.md`. Silvios Test v591 gesammelt als F220 (M3, M16, M19, M20). Als Nächstes (Silvio 19.12. 22:27): Runde 5 planen (Evangelist, Doomsday …), dann sobald Guthaben da ist Runde 5 und F220 in einem Bau.
- **22.12.2026: Runde 5 (M21 bis M25) fertig.** Als Nächstes laut Silvio: 1. Aussehen der Asteroiden-Staubexplosion (F226, dazu F225 Warptunnel), 2. Entwurf der nächsten 5 Missionen.
- **22.12.2026 v597 (v596 für den Warptunnel): Asteroiden-Staubexplosion (F226) und Warptunnel von der Kante (F225) gebaut, Urteil offen.** Danach: Entwurf der nächsten 5 Missionen (ab M26) in eigenem Thread.
- **22.12.2026 v595: M22 Galatea weiter links (F224), abgenommen.** M25: Silvio beobachtet, ob die Flügelmänner zu schnell sterben.
- **22.12.2026 v594: Silvios Test v593 (F223: M5, M9, M18, M22, M24, M25) gebaut, abgenommen.** Neu global: Schützlinge erscheinen in Flugrichtung, `dockStay` gilt auch mit `dockHold`, Reparaturdrohnen reparieren mit dem eingestellten Tempo.
- **22.12.2026 v593: Silvios Test v592 (M16, M20, M22, M23 = F222) gebaut, abgenommen.** Neu global: verbündete Jäger springen dort ein, wo die Mission es sagt (`x`), Wachgeschütze achten auf Tarnung.
- **22.12.2026 v592: FS1 Runde 5 neu gebaut (M21 Evangelist, M22 Doomsday, M23 The Fall of Vasuda Prime, M24 Exodus, M25 Last Hope = F221) und F220 (Silvios Test v591: M3, M12, M16, M19, M20) mitbehoben, abgenommen.** Entwurf `/mnt/project-files/umbau/neubau/Runde5-Entwurf.md`. Nächster Schritt: Silvios Test, dann Runde 6 ab M26 nur auf sein Go.
- **18.12.2026 v590 (F216 gebaut, Urteil offen):** alle Punkte aus Silvios Test v589, 16 Nachbau-Meldungen von Silvio als gewollt entschieden.
- **18.12.2026 F217 Lieferung auf festem Grund:** Prüfstufe `nachbau` (tools/nachbau.js, vier Spieler, jede Meldung ohne Silvios Entscheidung rot) und tools/kennwerte.js. Silvios Test v589 steht als F216 (11 Punkte, nicht gebaut); v589 hat 22 offene Nachbau-Meldungen (F217). Spielerschiff wendet seit v525 ~4x langsamer.
- **17.12.2026 v589: Silvios vier Karten zu Runde 3 (F215):** M11 Halkins neben der Taranis, M12 auf ~3 Min (Ziele angeschlagen), M13 auf ~3 Min (kürzere Wege), M14 mehr Angreifer an der Asimov. Urteil offen.
- **17.12.2026 v588: FS1 Runde 3 gebaut (M10 Darkness and Light, M11 First Strike, M12 Rain on Ribos IV, M13 Aftermath, M14 Big Bang, M15 La Ruota; F215, Urteil offen) und die sechs F214-Nachträge.** Alte M10–M17 entfernt, alles ab alter M18 um 2 gerückt (FS1 endet bei M32, NTF ab 53, Shivaner ab 65). Neu global: Schleppen `dockTow`, Jäger nehmen offene Disarm-Aufträge (`disarmOpen`), Kaperungssperre nur gegen unser Feuer (feud darf zerstören), Auslöser `wegEnde`, `befehl` mit `+`, `feldFrei ohneKisten`, Missionsfeld `start`, Wirkung `hinweisAus`. Offen bei Silvio: Frage 10 (lange Wege, gemessene Zahlen in F215), M12-Dauer, M14 zu leicht.
- **Erledigt in v588 (vorher „nächster Bau“, F214):** M8 Kreuzer heißt GTC Hyperion; M4 Intelligence feuert nicht auf Rasputin/Omega (Geschütze eigener Schiffe prüfen `escortSpares`); M6 Spieler startet näher an der Galatea; M7 Knopf „Hold out!“; Fracht ohne eigenen Schutzrahmen, wenn der Träger ihn hat (global); M9 Shivaner-Zusatzwellen wechseln die Einsprungstelle.
- **17.12.2026 v587: M8 nach Silvios Karten (F214):** Shivaner jagen die Elysium statt der Asmodeus; feindliche Frachter treffen Spieler und unsere Jäger schwächer (`frtK`, global).
- **17.12.2026 v586: Silvios Test von v585 (F214, Urteil offen).** M5 Kapsel springt im Knoten, Asteroiden global doppelt so groß (`AST_R`), M7 Jagd mindestens 60 s, M8 eigener GTC Leviathan, M9 Frachter versetzt + 14 Zusatzwellen, Ladebalken gibt erst nach 30 s ohne Fortschritt auf, eigene Frachter/Transporter aus der Missionszeile feuern jetzt (`allyFire` richtet `gunT` ein).
- **17.12.2026 v585: FS1 Runde 2 gebaut (M6 Paving the Way, M7 Pandora's Box, M8 Shieldbreaker neu, M9 The Hammer and the Anvil als eine Mission; F213, Urteil offen).** Alte M10 Betrayal bleibt bis Runde 3 stehen (Nummernfrage). Neue globale Regel (Silvio, Karte 17.12.): feindliche Jägerwaffen gegen unsere Schiffe größer als Bomber ebenfalls mit foeK. Neu im Spiel: Befehlsfeld `vk`, Einheitenfelder `atSide`, `unhurt`, `hurt` auch für Verbündete, Missionsfeld `rockFree`, `gescannt` mit `n`, Wirkungen `kette` und `umbenennen`, `abgleich:{ohne:true}`. Werkzeuge: `tools/neubausim.js` kennt `SCAN=n` und `ROCKS=n`.

- **15.12.2026 Schritt 2 (Datenblätter) ERLEDIGT: liegen in `datenblaetter/` (fs1, str, fs2; `README.md` dort). Silvio hat sie am 15.12.2026 abgenommen. Nächster Schritt 3: Spielmechanik umbauen (nur auf Silvios Go). Kürzel: GTFr, GTDr, GTCv, nur Colossus GTVA.**
- **15.12.2026: Grundsatzgespräch, `GRUNDREGELN.md` von Silvio abgenommen. Gilt ab sofort vor allem anderen.** Alle Schiffs-, Waffen- und Verhaltenswerte nur global, Missionen aus den .fs2-Originalen. Alle Missionen werden neu gebaut, Reihenfolge in GRUNDREGELN.md Abschnitt 11 (nächster Schritt 2: Datenblätter je Strang). Nichts bauen ohne Silvios Go.
- **14.12.2026: v524, FS2 Runde 2 (M61 bis M66 = F200) gebaut, Urteil offen.** Schwere Strahlen von Großkampfschiffen funktionieren im Nebel. Alte Shivaner-Missionen 61–66 entfernt, Shivaner-Zyklus ab 67. Annahmen und neue Felder: OFFENE_FEHLER.md F200.
- **13.12.2026: v508, FS2-Ark Runde 1 (M55 bis M60) von Silvio abgenommen (F196 bis F199 archiviert).** Neue Felder/Wirkungen: `dockLater`, `andocken`, `fokusAus`, `brocken`, `innenAus`, Auslöser `nahe`; Einheitenfelder `noDraw`, `crossFrom`, `cruiseMul`, `vyMul`, `pinY`, `escLeft`, `depthHost`. Nächster Schritt: Runde 2 (SM1-06..10 = M61 bis M65) erst auf Silvios Wunsch.
- **13.12.2026: v491 gebaut, STR Runde 4 (M52 Blood of the Innocents, M53 Abandon Hope, M54 Last Stand = F195, Urteil offen). Der STR-Strang ist damit komplett (M35 bis M54), der NTF-Zyklus beginnt bei 55. F195 (M52 bis M54) von Silvio inhaltlich abgenommen (13.12.2026, v496, archiviert); der STR-Strang ist fertig. Als Nächstes: FS2-Strang planen, nur auf Silvios Zeichen.** Modelle: `runde4-modelle.zip` (inkarnak) in `fs3-build` entpacken.
- Version v496 (M53: eine Explosion beim Rammen; v495 Hades-Geschütze nie auf den Spieler; v494 allyShare 0,85; Hades ignoriert den Spieler, mehr Unterstützung; v492 Hades-Beam-Sound wie Sathanas, F195); davor v471 (F188/F189 Beams an Türmen abgenommen, Testmission &m=94); davor v457: STR Runde 3 Teil 2 gebaut (M49 A Friend in Need..., M50 Chasing Shadows, M51 Secrets Reborn, F186, Urteil offen; Annahmen dort). FS1 (M1–M34) abgeschlossen und abgenommen. STR: M35–M48 abgenommen (Runde 1 v422, Runde 2 v449, Runde 3 Teil 1 M45 Betrayed, M46 Bad Blood, M47 Exodus, M48 Forced Hand am 10.12.2026 in v456; F183–F185 im Archiv). **Als Nächstes: Silvios Urteil zu F186**, danach die letzten STR-Missionen (str16 bis str18); der NTF-Zyklus beginnt jetzt bei 52, die STR-Nummern müssen ihn wieder nach hinten schieben.
- STR-Baustopp aufgehoben (Silvio, 10.12.2026: „Ok, dann bau mal los“ zum Entwurf Runde 3). F177 (Maßstab, Flug, Tragliste der Frachter) ist abgenommen und archiviert.
- Nichts bauen, bevor Silvio es ausdrücklich sagt.

## Regeln von Silvio (gelten immer)

1. **Nichts annehmen, nichts deuten.** Bei unklarer Aussage nachfragen. „X geht nicht“ ist der Befund, nicht umdeuten. Fehlende Daten (z. B. Waffentabellen) nicht raten, fragen.
2. **Nur eine Frage auf einmal.** Unter einer Auswahlkarte keine zweite Frage im Text.
3. Der Spieler fliegt **nie allein**: Alpha-Flügelmänner wie im Original (seltene Ausnahmen).
4. **Keine geskripteten Explosionen oder Untergänge, keine Uhr, die einen Ausgang erzwingt.** Soll ein Schiff fallen, kommen mehr oder stärkere Angreifer. Was das Original für spätere Missionen festlegt (z. B. Einstein stirbt in M36), ist Pflicht.
5. **Jedes bewaffnete Schiff unter Beschuss schießt zurück** (kein `noFire` als Abkürzung); nur Stationen dürfen still bleiben.
6. **Objective-Knöpfe erscheinen erst, wenn ihr Schiff im Feld ist.** Je Gegner ein eigener Knopf statt Zähler, Ersatzschiffe nur wenn das erste fällt. Farbe: blau beschützen, gelb lahmlegen, rot zerstören, Scan farblos.
7. Kein erzwungenes Warten; Schiffe, die fertig sind, springen bald ab. Schiffe, die am Ende bleiben sollen, brauchen `stay`; nach dem Missionsende dürfen keine Schiffe kurz rein- und rausspringen.
8. **Vor der Lieferung die ganze Mission im Nachbau bis zum Ende durchspielen**, auch was nach dem Schlüsselereignis kommt (Nachschub stoppen), mit realistisch starkem Spieler. Prüfliste: `CLAUDE.md` Abschnitt 8.
9. **Nur geänderte Missionen testen** (`./checks.sh --fast` plus `fieldsim`/`warpsim` nur für die geänderten). Nie über den ganzen Strang.
10. **Test-URLs immer vollständig und mit `https://`** (Versions- und Modusparameter), z. B. `https://dev.hard-light.org/fs3/?v=NNN&ui=1&ships=9&wpn=1`.
11. Englische Texte im Spiel: **kein Komma vor „and“**. Einsatzbefehle (Briefing) **nüchtern**. Kein Funk. Missionsentwürfe nennen von Anfang an Besprechungstext und alle Knöpfe (CLAUDE.md Abschnitt 8, F148).
12. Sichtbares im **echten Spiel** (Dev-Server) mit Bild prüfen, bevor „fertig“ gesagt wird. Befehle für Silvio immer fertig zum Kopieren mit erwarteter Ausgabe und Abbruchpunkt. Keine HTML-Vorschauen.
14. **Sobald Silvio einen Punkt abgenommen hat, wandern seine Zeile in der Lage und sein Abschnitt ins Archiv** (`archiv/OFFENE_FEHLER_ARCHIV.md`), im selben Commit (Silvio, 6.12.2026). Ohne seine Abnahme bleibt der Punkt stehen.
13. Fehler, die Silvio meldet, werden **zuerst in `OFFENE_FEHLER.md` eingetragen** (mit seinen Worten), dann gebaut.

## Ablauf einer Änderung (Kurzfassung)

Quellcode **nur unter `src/` suchen und ändern** (`grep -rn "name" src/`), nie die `hlp_shooter_v*_logic.html`. Dann `python3 assemble.py NNN`, `python3 codemap.py`, `./checks.sh --fast`, nur bei grün commit und push auf `main`. Silvio führt auf dem Server `git pull` und `sudo ./build.sh` aus. Ausnahme für Quellcode-Suche: Das Durchsuchen ganzer Quellstellen im Repo übernimmt auf Silvios Wunsch GitHub Copilot, siehe Projektanweisung.

## Was wo steht (nur bei Bedarf lesen)

| Datei | Wann |
|---|---|
| `GRUNDREGELN.md` | Globale Regeln für Werte, Verhalten, Missionen und Prüfung. Vor jeder Arbeit an Mechanik oder Missionen lesen. Widerspricht eine Entscheidung Silvios einer Regel: sofort sagen, nachfragen, Folgen aufzeigen |
| `CLAUDE.md` (15 KB) | Arbeitsregeln, Ablauf, Missionsprüfliste (Abschnitt 8). Vor dem Bauen einer Mission Abschnitte 1, 2, 8 lesen |
| `OFFENE_FEHLER.md` | Nur der Abschnitt „Lage“ (Zeile 18–70) und der Abschnitt des Punktes, an dem man arbeitet |
| `archiv/OFFENE_FEHLER_ARCHIV.md` (großes Archiv, abgenommene und alte Punkte) | nur wenn ein Punkt ausdrücklich darauf verweist |
| `CLAUDE_DETAILS.md` | Quelldatei-Tabelle, alle Prüfstufen, URL-Schalter, Oberfläche, Waffen, Rammen, Werkzeuge (ganz hinten, „Aus CLAUDE.md verschoben“); außerdem `endsim`/`warpsim`/`mechsim`, neue Einheiten und Auslöser (B), Hilfsskripte (C) |
| `CODEMAP.md` (96 KB) | nie ganz lesen; gezielt nach Funktionsnamen suchen |
| `ANLEITUNG.md` | Silvios Ablauf, nur bei Änderung des Ablaufs |
| `FS1_MISSIONEN.md` | nur bei Arbeit an FS1-Missionen |
| `archiv/logik/`, `archiv/patches/`, `docs/legacy/` | Historie, nur auf ausdrücklichen Wunsch |
| Projektdateien `knowledge/archiv/*` (außerhalb des Repos) | alte Notizen aus Sep/Okt 2026 (v127–v216): Balance-Messungen, Kleinschiffe-Werte, NTF-Zyklus, Shivaner-Arc, Sounds, alte Offene-Punkte und Handoff. **Im Zweifel gilt der Code.** Nur lesen, wenn die Frage genau dorthin gehört (z. B. Sounds, Kleinschiffe-Werte) |
| Projektdateien `str/` | STR-Entwürfe (Runde1, Runde2, Runde3, M41-neu) und Modell-ZIPs (zuletzt `runde3-modelle.zip`), nur bei STR-Arbeit |
