# FS3 — offene Fehler und offene Punkte

**Warum diese Datei existiert:** Eine Cloud-Sitzung sieht **nur das
Repository**. Kein Chatverlauf, kein Gedächtnis aus früheren Sitzungen. Was
nur im Chat gemeldet wurde, ist für die nächste Sitzung verloren.

Deshalb: **Was hier nicht steht, weiß ich nicht.** Silvio meldet einen Fehler
im Chat, Claude trägt ihn hier ein — mit Silvios eigenen Worten, nicht mit
einer Deutung davon.

**Regel für Einträge:** Der Befund steht so da, wie Silvio ihn beschrieben
hat. Eine Vermutung über die Ursache steht getrennt darunter und ist als
Vermutung erkennbar, bis sie im Code nachgewiesen ist. Das hat einen Grund:
Ein Bauzyklus ging schon verloren, weil „der Rearm-Knopf reagiert nicht" in
„vermutlich fehlt eine Korvette" umgedeutet wurde. Der Knopf war nie
angeschlossen.

## Lage — als Erstes lesen (Stand 12.12.2026, v483, **STR-Runde 3 Teil 1 (M45 bis M48) abgenommen** (F183 bis F185, archiviert); **Teil 2 (M49 A Friend in Need..., M50 Chasing Shadows, M51 Secrets Reborn) abgenommen am 12.12.2026 (v483, F186/F187 archiviert)**; **M1 bis M39 abgenommen** (STR-Runde 1, F173, am 4.12.2026);
Besprechungen und Auftragsknöpfe in allen Missionen abgenommen; offen an
Urteilen: F159. **Der FS1-Strang ist damit abgeschlossen.** „The End"
(`fs1/sm3-10a.fs2`) wird **nicht** gebaut — Silvio, 2.12.2026: „The End ist
eine Cutscene in Freespace 1 ohne Handlung, nur Erzählung und darum ist der
FS1 Strang mit M34 abgeschlossen". **Der STR-Strang läuft: M35 bis M39 abgenommen (v422), Runde 2
(M40 bis M44, F174) ist von Silvio abgenommen (10.12.2026, archiviert). Vor jedem Entwurf die Prüfliste in CLAUDE.md, Abschnitt 8, lesen.**)

**Diese Übersicht wird bei jeder Änderung mitgeführt** (Silvio,
16.11.2026: „Bitte Änderungen in Zukunft immer so hinterlegen, dass sie in
einem neuen Chat direkt bemerkt werden“). Wer hier etwas einträgt, trägt
es auch unten in den Abschnitt des Punktes ein — und umgekehrt.

**Gebaut und ausgeliefert, Silvios Urteil fehlt noch:**

| Punkt | Worum es geht | gebaut in |
|---|---|---|
| F249 | **Strahl bricht hinter dem Ziel mitten im Bild ab** (Silvio, 27.12.2026, M26), läuft jetzt immer über den Bildrand | v652 |
| F248 | **Silvios Test v650 (27.12.2026): Stiletto ohne Hüllenschaden, Bomben und Raketen an Kreuzern anteilig wie im Original, M13 Wellen bis alle Transporter drin sind, M26 Lucifer von Beginn an da**; Wortlaut im Abschnitt F248 | v651 |
| F247 | **Silvios Test v630 (25.12.2026), elf Punkte in M7, M11, M13, M22, M23, M24, M26, M27, M29, M31** – Wortlaut und Stand im Abschnitt F247 | gebaut in v631; **bestätigt von Silvio am 27.12.2026: M7, M11, M13, M21, M22, M24 (Waffen), M26 (Rahmen), M27 (Einsprung), M31; ohne Wort: M29**; M23: weiteres Feedback, eigener Thread, vorher nichts bauen; M23 (v633) abgenommen, Feuerpausen und neuer Einschlag (v635), Aufladeeffekt und Strahl-Sounds (v636) Urteil offen; Leistungseinbruch in Firefox (v638 bis v647, Ursache mit v646 behoben, in Silvios Firefox im Kampf 60 Bilder/s; Knightmares Messlauf v648: Rechner und Browser in Ordnung, v646 hat seine Bildrate etwa verdoppelt, Kampf noch rund 40; v649 schickt weniger Befehle an die Grafikkarte), v649 in Firefox bei ihm trotzdem nur 19 bis 29, in Edge auf demselben PC 47 bis 60, also Firefox; **v650 = die Ladeseite malte ihren Himmel unsichtbar neben dem Spiel weiter, behoben, von Knightmare am 27.12. bestätigt: „Its good, Same as the Edge one“**; Ruckeln der ersten Sekunden in Firefox offen |
| F246 | **M17: Kamikaze-Jäger rammen die Galatea wieder, mit Originalschaden und gelbem Rahmen** (Silvio, 25.12.2026); Regel gilt für jede Mission über das Einheitenfeld `kami`, neue Prüfung `eigenschaft:…:kami` in tools/abgleich.js | v628 |
| F239 | **Abschlussbildschirm nach M32 (Sieg und Niederlage) und Startmenü mit vier Karten** (Silvio, 24.12.2026), Design abgenommen 25.12.2026 („Rein vom Design sieht es wunderbar aus“), offen nur das Logo für das Endlosspiel; v629: Lucifer zählte auch bei einem Streifschuss als eigener Abschuss, Urteil offen; v630: Punkte, Zeit, Unterstützung und Ziele je Mission, Bilder abgenommen, im Spiel noch nicht gesehen | v627, v629, v630 |
| F234 | **Items und Leben weg, Zielpunkte 1000/500, Tod −1000, Game Over startet die Mission neu, Rufpreis = Hülle** (Silvio, 23.12.2026); dazu M10-Hänger ohne Elysium behoben. Supportschiffe in Spielernähe: jetzt F235 | v610 |
| F233 | **M29: Omegas drehen vor dem Absprung nicht mehr** (Silvio, 23.12.2026), global im gemeinsamen Ablauf, neue Prüfung `drehung` | v605 |
| F232 | **M28 ohne Wartezeiten** (Silvio, 23.12.2026): kürzerer Weg der Omegas zum Knoten, nächste Welle 3 s nach der Zerstörung der letzten | v604 |
| F231 | **Silvios Test v602 (23.12.2026)**: M26 Kapseln starten aus der echten Fighterbay der Arcadia statt am unteren Ausleger, Hope früher bei der Faustus; M29 leichter, verlorene Staffeln werden ersetzt; M30 Gladiator springt am Ende mit ab. Neue Prüfung `startdeck` | v603 |
| F230 | **M26 bis M30 Bild für Bild durchgesehen** (Silvio, 23.12.2026: „In diesen Missionen läuft soviel falsch, dass ich schon wieder keinen Bock mehr habe.“). Kapseln schneller, Station am Start heil, Omegas springen wirklich im Knoten ab, Gegnerwellen über die ganze Mission | v602 |
| F229 | **M26: Station war ein Aten statt der Arcadia** (Silvio, 23.12.2026: „In M26 war die Installation ein Aten Kreuzer. Wieso hast du dazu nichts gesagt?“). Behoben, Hope neu gestellt, neue Prüfung auf falsche Rümpfe | v601 |
| F228 | **FS1 Runde 6 (M26 bis M30), von Opus geprüft und umgebaut** (Silvio 22.12.2026: „Da du mit Sonnet wieder Scheiße gebaut hast, darf Opus deinen Bau jetzt nochmal prüfen“). Funde und Messwerte im Abschnitt F228; Silvio hat noch zu entscheiden, ob shivanische Bomber echte Bomben tragen | v600 |
| F227 | **M7 Plotstopper behoben** (alle Container zerstört vor dem ersten Scan). Prüfungen `zerstoerer` und `verlust` in tools/abgleich.js; `verlust` fand einen weiteren Hänger in M13 (Pinnacle verloren), behoben | v600 |
| F226 | **Asteroiden: Staubexplosion statt Schiffs-Druckwelle** (Silvio, 22.12.2026), v597: kurzer Blitz mit Funken, strukturierte braune Staubwolke (FS-Rauchbilder), Staubstreifen, kantige drehende Gesteinsbrocken mit Staubspur; Silvio sah die Bilder: „das hat was“; `&dustfx=0` = alt | v597 |
| F225 | **Warptunnel vereinzelt nicht zu sehen** (Silvio, 22.12.2026), v596: Neigung der Scheibe am Blickstrahl gemessen (`warpLean`), Prüfstufe `warpneigung` | v596 |
| F219 | **FS1 Runde 4 neu gebaut (M16 Where Eagles Dare, M17 Tenderizer, M18 Shell Game, M19 Enter the Dragon, M20 Playing Judas)** nach `/mnt/project-files/umbau/neubau/Runde4-Entwurf.md` und Silvios Entscheidungen vom 19.12.2026; neue allgemeine Bausteine siehe Abschnitt | v591 |
| F218 | **Silvios Test v590 (19.12.2026)**, alle sieben Punkte im Bau von Runde 4 mitbehoben (M3, M5, M8, M11, M13, M15) | v591 |
| F216 | **Silvios Test v589 gebaut in v590:** Spielerschiff wendet wie vor dem Umbau (nur Spieler), Lucifer-Strahl aus dem Rumpf-Datenblatt, Halkins dockt Bauch an Bauch, M11 Schleppwellen, M7 Jäger fliegen nach der Jagd ab, M8 endet (Flügelmänner nehmen offene Lahmlege-Aufträge), M12 Hinweis weg, M13 Transporter verteilt und landen nach und nach im Pinnacle-Hangar, M15 kürzer. 16 Nachbau-Meldungen von Silvio als gewollt entschieden | v590 |
| F217 | **Lieferung auf festem Grund (Silvio 18.12.2026):** neue Prüfstufe `nachbau` (tools/nachbau.js) spielt jede geänderte Neubau-Mission mit vier Spielern (stark, schwach, kämpft aber scannt nie, untätig); jede Meldung ohne Silvios Entscheidung ist rot. Dazu tools/kennwerte.js (Vergleich mit alter Version) | Werkzeug, kein Spielbau |
| F215 | **FS1 Runde 3 neu gebaut (M10 The Darkness and the Light, M11 First Strike, M12 Rain on Ribos IV, M13 The Aftermath, M14 The Big Bang, M15 La Ruota della Fortuna)** nach `/mnt/project-files/umbau/neubau/Runde3-Entwurf.md` (Silvio „Dann Go“, 17.12.2026); Nummern ab alter M18 um 2 gerückt (FS1 endet bei M32) | v588, v589 (Silvios vier Karten) |
| F213 | **FS1 Runde 2 neu gebaut (M6 Paving the Way, M7 Pandora's Box, M8 Shieldbreaker, M9 The Hammer and the Anvil als eine Mission)** nach dem Entwurf `/mnt/project-files/umbau/neubau/Runde2-Entwurf.md` (Silvio „dann darf Opus bauen. Go“, 17.12.2026); dazu globale Regel: feindliche Jägerwaffen gegen unsere Großen mit foeK (Karte 17.12.) und M5 Bomberwellen, bis die Plato fällt | v585 |
| F214 | **Silvios Test von v585 (17.12.2026)**: M5 Kapsel fliegt über den Knoten hinaus, Asteroiden doppelt so groß, M7 Jagd eine Minute, M8 zu große Gegenwehr (Kreuzer dazu), M9 lange Ladezeit, Frachter zu dicht, Theta-Frachter wehren sich nicht | v586, v587, v588 (sechs Nachträge) |
| F200 | **FS2 Runde 2 (M61 bis M66)**: The Great Hunt, Painting Madness (neue Zusatzmission), Slaying Ravana, The Sixth Wonder, Into the Maelstrom, Feint! Parry! Riposte!; dazu schwere Strahlen von Großkampfschiffen im Nebel | v522 |
| F207 | **Balance Hülle/Schild global je Schiff** (Silvio 16.12.: „wir haben leider ein Balancingproblem, wenn wir die Hüllen und Schildwerte 1 zu 1 aus den Tables übernehmen“; Bast extrem zäh, Elysium/Isis nicht lahmzulegen, Spieler/Jäger gehen zu leicht drauf). Versuch: Schalter `&bal=N` (N = Sekunden, die eine Fenris gegen Apollo mit 2× ML-16 hält, Anubis immer 3 s; Kurve durch Tabellenwert Hülle+Schild, auch Subsysteme und Schildladung; Zerstörer und größer und das Spielerschiff unverändert). Prüfmission `&m=88`. Ohne `&bal` alles wie bisher. v545: Silvio „Die Jäger haben Schilde, die ich mit den ML-16 nicht durchdringen kann“ – Ursache: Spielerwaffen trugen die FS2-Faktoren (ML-16 Schild 0,125); FS1-Tabellen kennen keine, im FS1-Strang zählt jeder Treffer jetzt voll (`wpnF`). v546: Silvio „NIMM DOCH EINFACH DIE SCHEIß SCHILDE WEG“ – Prüfmission 88 ohne Schilde (wie die FS1-Originale). v547: Silvio „Da der Fenris sich wehrt, hab ich keine Chance“ – Fenris in der Prüfmission feuert nicht (silent) – wirkte nicht, weil der Zweig für gegnerische Großkampfschiffe holdFire/silent nicht weitergab; v548 behoben, im Nachbau geprüft (0 Schaden am Spieler). Silvio wählt N. Offen danach: Rufkosten nach alter Hüllentabelle (`allyCost`) | v544–v550 |
| F201 | **Silvios Kritik an FS2 Runde 2 (v522), 14.12.2026**: siehe Abschnitt F201, noch nichts behoben | v522 |
| F175 | **Fracht aus der falschen Ära in M41 und M43** (Silvio, 4.12.2026, mit Bild der SFr Lalitha: „Wieso hat die SFR Lalitha einen FS2-Ära Frachtcontainer? Wir sind nicht im FS-Strang. Wofür habe ich den Objekten vor MONATEN schon Ära-Flags gegeben, wenn du sie einfach überall wo es nur geht ignorierst?“). Derselbe Fehler wie F124 in M21. Behoben mit `fcsc5`; dazu prüft `swtest` jetzt die Ära-Angaben jedes Rumpfes. Die Anubis bekam auf Silvios Wahl das STR-Flag | v424 |
| F169 | **Die sechs Waffen, die der STR-Strang braucht** (Silvio, 3.12.2026: „Ich würde nur die Waffen nehmen, die eine Mission auch wirklich braucht" und „Gerne alle auf einmal einbauen statt in 3 verschiedenen Bauzyklen"). Aus den Waffenvorräten der 18 STR-Missionen ausgelesen; alles andere, was der Spieler dort fliegt, hat FS3 schon aus dem FS1-Strang. Waffen, die nur Gegner oder Geschütztürme tragen (Unknown Bomb, Barracuda, Fang, Serkr, UD-1 Volz, VLL-9, Fusion Mortar), fallen weg. **Leech Cannon:** im Original saugt sie Energie ab, bei uns haben Gegner keine Energieverwaltung — Silvio, 3.12.2026: Möglichkeit A („Ich würde auch A empfehlen"), also der Getroffene setzt mit dem Feuern aus, **und** zusätzlich „dann darf sie gerne auch Schilde unten halten" | v408 |
| F167 | **GTI- und GTVA-Logo für die Stränge STR und FS2** (Silvio hat sie am 2.12.2026 nachgereicht). Das GTA-Logo für FS1 ist schon abgenommen. Neu ist außerdem, dass das Emblem in Breite **und** Höhe ins Fenster eingepasst wird — GTI und GTVA sind gedrungener als das GTA und wären sonst oben und unten angeschnitten | v406 |
| F166 | **Dieselbe fehlende Bemalung bei elf weiteren Rümpfen** (Prüfung aller 126 Rümpfe am 2.12.2026 nach F165). Neun Jäger/Bomber zerfielen in graue Trümmer, und bei der **Iceni** (17 Geschützturm-Teile) und der **Hatshepsut** (6 Rumpfteile) betraf es den **lebenden Rumpf**. Die Texturen liegen alle in den MediaVPs 5.0.2 — beim ersten Modellbau waren sie nur nicht erreichbar. Elf Modelle neu gebaut, als ZIP geliefert (kein Codebau, Spielversion bleibt v404). Offen: die **Ares**, deren `Ares-debris` es in den MediaVPs nicht gibt | ZIP zu v404 |
| F159 | **Verstärkung rufen und die Reaktionsschiffe** (Silvios zwei Regeln vom 28.11.2026). Enthält eine Mission einen verbündeten Kreuzer, eine Korvette, einen Zerstörer oder einen Juggernaut, ist das Rufen **von der ersten Sekunde an** gesperrt - auch wenn das Schiff erst später kommt und auch, wenn es eines ist, das der Spieler beschützt. Betrifft M1, M5, M6, M14, M15, M16, M17, M19, M24, M27, M28, M30. Wo gerufen werden kann, springen die Reaktionsbomber ab, sobald das gerufene Schiff nicht mehr im Feld ist (gemessen: nach 2 s statt nach gut 20 s). M7 und M8 bleiben offen - Silvio: „M7 und M8 müssen nicht dicht gemacht werden“ | v390 |
| F152 | **M25: eine Sonne lag vor Vasuda Prime** (Silvio, 27.11.2026, mit Bild). Ursache: die Himmelskörper wurden nach Größe sortiert gezeichnet, eine breite Sonne landete vor dem Planeten. Der Planet einer Mission wird jetzt als Letztes gezeichnet, und eine Sonne auf seiner Scheibe weicht zur Seite | v380 |
| F153 | **Aufträge ohne Zähler und ohne farbige Rückmeldung** (Silvio, 27.11.2026). Beim Abzug bekommt jeder offene Auftrag sein Ergebnis, und vier Gruppenaufträge in M2, M3, M5 und M15 zählen jetzt **Schiffe statt Staffeln** (M2 zeigt 0/13, nicht 0/5) | v380 |
| F151 | **Auftragsknöpfe in der Farbe ihres Auftrags** (blau beschützen, gelb lahmlegen, rot zerstören), Texte dafür in M1 bis M15 gekürzt — vorher wurden drei Knöpfe nebeneinander abgeschnitten. Scanaufträge behalten ihr Verb und bleiben farblos | v379 |
| F150 | **M15: die Nelson fuhr nach rechts aus dem Feld und ihr Beschützerauftrag wurde nie grün** (Silvio, 26.11.2026). Gemessen: ihre Querfahrt brauchte 39 Sekunden, der Abzug kam vorher und setzte ihr Ereignis auf „erledigt". Jetzt wartet sie bei den Transportern und springt am Missionsende mit der Pinnacle ab | v374 |
| F148 | **Besprechung vor der Mission und Auftragsknöpfe in der Leiste** (v365/v366): vor jeder geschriebenen Mission steht ein Besprechungsbildschirm mit Lage und Aufträgen, die Missionsuhr läuft dabei nicht, ein Klick startet. In der Leiste tragen Hülle/Leben/PRIMARY/SECONDARY einen Streifen darunter frei; dort stehen die Aufträge als anklickbare Knöpfe, die das Ziel anvisieren, mit Zähler („(1/4)") und Farbe für Erfolg, Teilerfolg und Fehlschlag. Zuerst nur an M28; die übrigen Missionen folgen. v366: ACCEPT-Knopf statt Textzeile | v365, v366 |
| F144 | **Vorspann vor dem Startbildschirm** (v354): „Developed for“ und das HLP-Banner blenden ein und wieder aus, dann das Series-Resurrecta-Logo mit Schriftzug und einem Lichtband, das darüber wandert. Läuft über denselben Sternenhintergrund wie der Startbildschirm. Die Schiffsmodelle laden dahinter; der Ladebalken bleibt verborgen, bis der Vorspann durch ist. Klick oder beliebige Taste überspringt ihn. **v356: der Vorspann liegt jetzt in der Ladeseite und läuft als Erstes**, der Ladebalken erscheint erst danach. **v357:** Nebelhintergrund, Sterne und treibende Planeten auf der Ladeseite, und der Ladekasten des Spiels ist nicht mehr schwarz hinterlegt. **v359: ein einziger Himmel.** Die Ladeseite zeichnet ihn nach den Regeln des Spiels und übergibt ihn fertig; das Spiel zeichnet mit denselben Sternen, demselben Nebel und denselben Planeten weiter. Nichts wird zweimal geladen oder neu gewürfelt. **v362:** übergebene Zeichenflächen geben sich jetzt als fertig geladene Bilder aus, sonst blinken die Planeten beim Übergang einmal weg | v354–v362 |
| F145 | **Die Tastenliste auf dem Startbildschirm erscheint nur noch auf Tastendruck** (Silvio, 25.11.2026: „da sie meiner Ansicht nach zuviel Platz einnimmt“). Statt der Tafel steht dort „C - CONTROLS“; C blendet sie ein und wieder aus | v354 |
| — | Ausgabe von `build.sh` gekürzt: kurze Übersicht, Warnungen, „geändert seit dem letzten Bau“; `--laut` gibt die alte Fassung. Kein neuer Spielstand nötig, wirkt beim nächsten Bau | Werkzeuge |
| F134 | Das Protokoll nennt jetzt den Namen, wenn eines unserer Schiffe durchkommt, an Bord geht oder abspringt, leer abzieht, zurückgelassen wird, entkommt oder gekapert wird; gleichnamige Schiffe einer Mission werden durchnummeriert. Gilt für alle Missionen | v340, v343, v344 |
| F140 | **Jetzt entscheidet die Art des Schiffes, nicht die Länge.** Frachter, Transporter, Fracht und Rettungskapseln fliegen wie kleine Schiffe, egal wie lang sie sind — dazu die Gas-Miner, die Hippocrates und die Imhotep/Faustus (Silvios Entscheidung vom 24.11.2026). Neu dabei: Dis, Triton, TC-Meson, TC-TRI, SAC3, Anuket, Rahu, Zephyrus, Hippocrates, Imhotep. Diese fünf Rümpfe haben jetzt auch echte Modell-Andockdaten, damit ihre Fracht am Andockpunkt des Trägers sitzt. **Im Spiel noch nicht zu sehen:** keine Mission schickt eines dieser Schiffe quer über das Feld. In M27 (v351) steht die *Isis* still, also zeigt sich die Regel auch dort nicht — erst eine Mission mit einem fahrenden Transporter oder Frachter macht sie sichtbar | v350 |
| F139 | **Rümpfe kleiner als ein Kreuzer fliegen wie ein Jäger** (v349). Der Umfang war falsch gewählt; mit F140 (v350) entscheidet die Art des Schiffes. Die Längenmarke bleibt als zweiter Weg hinein, damit nichts verliert, was seit v349 so fliegt | v349 |
| F135 | **M17 und M18 waren in v338 bis v340 aus dem Spiel verschwunden** — beim Entfernen der alten Mission 25 mitgelöscht. In v341 wortgleich wiederhergestellt | v341 |

**Offen, noch nicht gebaut:**

| Punkt | Worum es geht |
|---|---|
| M25 | Silvio beobachtet, ob die Flügelmänner in v594 zu schnell fallen („Im Testdurchlauf jetzt hatten meine Flügelmänner allerdings kaum eine Chance. Beobachte ich weiter.“). Nichts tun, bis er sich meldet |
| F236 | **Rest aus F235 (abgenommen, im Archiv):** Rollen für rufbare FS2-Schiffe (Aeolus, Deimos, Aten, Mentu, Sobek) fehlen, sie bleiben bis dahin stehen; im freien Spiel neu überdenken, ob gerufene Zerstörer Jäger/Bomber mitbringen (Silvio, 23.12.2026) |
| F212 | **Restmeldungen des Abgleich-Werkzeugs ohne Silvios Entscheidung** (aus F211, 17.12.2026): M2 Befehl an W4 (sek 54) und an AC (nahe AC) lösen nie aus; M3 „Destroy the second wave“ erscheint nie (nur wenn ein Frachter entkommt); übrige statische Abweichungen M1–M5 nicht als gewollt markiert. Nicht als gewollt werten, bevor Silvio entscheidet |
| — | Eine Prüfung, die eine doppelt belegte Missionsnummer von selbst meldet (siehe Nachtrag v333 unter F129). Angeboten am 19.11.2026, Silvios Entscheidung fehlt noch |
| F132 | `warpsim` meldet bei jedem absprungenden Jäger einen „stop“ (Tempo fällt beim Aussprung schlagartig auf null). Das ist vermutlich genau das gewollte Verhalten — beim Absprung bleibt die Position stehen und nur das Bild fährt in den Wirbel —, also prüft `warpsim` hier wohl das Falsche. Besteht schon in v333 (M19, abgenommen); am 19.11.2026 beim Bau von M24 aufgefallen. **23.11.2026 (v345):** dieselbe Prüfung meldet jetzt auch den umgekehrten Fall — bei den sechs Konvoischiffen von M26 springt das **Bild** im ersten Bild des Wirbels um rund 5 Bildpunkte vor (2,56 → 5,12). Der Rumpf steht dabei still (im Spiel nachgemessen: Querfahrt gesperrt, Bahnantrieb 0). Es ist also wieder das Bild, das mit Anlauf in den Wirbel fährt, und nicht das Schiff . **28.11.2026 (v385):** dieselbe Prüfung meldet einen dritten Fall — ein Transporter, der zum Andocken einspringt, steht im Wirbel still und fährt beim Schließen schlagartig auf 0,88 Bildpunkte je Schritt an (M30: Omega 1 und Omega 2). **28.11.2026 (v388):** in M31 melden dieselben beiden Transporter beim **Absprung** den Fall aus M26 (2,13 → 4,27 Bildpunkte je Schritt), und die drei eigenen Staffeln den Fall aus M19 (Tempo fällt beim Aussprung auf null). Nichts davon ist neu, es sind dieselben zwei Muster. **28.11.2026 (v391):** in M32 melden dieselbe Prüfung drei Fälle des Musters aus M19 (Tempo fällt beim Aussprung auf null) — ein Ulysses-Flügelmann, die Ursa und ein Medusa-Bomber. Die Bastion und die Gladiator, beide auf Zeitfahrt, melden nichts; der neue Absprung im Knoten (F160) ist also sauber. **Das ist nicht neu:** M8 („Shieldbreaker", längst abgenommen) meldet für ihre Elysium genau dasselbe. **1.12.2026 (v394):** in M33 meldet dieselbe Prüfung fünf Fälle, alle aus denselben zwei Mustern — die Lucifer (still, Absprung in den Sol-Knoten), ein Thoth und der Flügelmann mit dem Muster aus M26 (das Bild fährt mit Anlauf in den Wirbel), zwei von der Bastion aufgestellte Kleinschiffe mit dem Muster aus M19 (Tempo fällt beim Aussprung auf null). Nichts davon ist neu. **2.12.2026 (v398):** in M34 meldet dieselbe Prüfung drei
Fälle, alle aus dem Muster von M19 (Tempo fällt beim Aussprung schlagartig) —
ein Thoth und zwei Ursa. Die Lucifer selbst, die dort auf einer Zeitfahrt
nach rechts fährt und am Bildrand herauswarpt, meldet nichts. Ursache
(Vermutung, im Code noch nicht nachgewiesen): der Andockablauf fährt mit festem Tempo los, während eine Querfahrt mit dem sich öffnenden Wirbel anläuft |
| F131 | `fieldsim`-Szenario `onlyBombs` ist rot: es erwartet, dass nur die Cyclops eine Sprengwirkung im Umkreis hat, und findet eine weitere Waffe. Besteht schon in v333, hat mit M24 nichts zu tun; am 19.11.2026 beim Bau von M24 aufgefallen. **Die Mission 31, in der es spielt, ist nur die Bühne** — es baut seine Schiffe selbst, der Austausch gegen „Black Omega" in v388 ändert daran nichts |
| — | `fieldsim`-Szenario „v202: Fenris beams, points, calls, docked jumps, wingmen, AI fire" (`m=1`) ist in fünf Punkten rot. **Besteht wortgleich schon in v389**, also vor F159; es stammt aus v202, von vor dem Neubau der Mission 1 als FS1-Mission. Am 28.11.2026 aufgefallen. Noch nicht untersucht |

**Ältere Abschnitte** — alles, was oben in der Lage keinen Eintrag hat, auch die abgenommenen Punkte F168, F170, F171, F172, F173 — stehen seit dem 5.12.2026 in `archiv/OFFENE_FEHLER_ARCHIV.md`. Sie sind Historie und werden nur gelesen, wenn ein Punkt ausdrücklich darauf verweist (Silvio, 5.12.2026: aufräumen, damit jede Sitzung weniger einlesen muss).

## F217 — Lieferung auf festem Grund (18.12.2026)

Silvio, 18.12.2026: „die Auslieferung muss auf festem Grund stehen. Wie lösen wir das in Zukunft?“ Und: „Wichtig ist aber auch, dass du genau beschreibst was der Fehler ist und was seine Auswirkungen sind. Nicht in abgehackten Sätzen, aber auch nicht in Fachchinesisch, sondern so, dass ich mir ein klares Bild davon machen kann.“

Gebaut (nur Werkzeuge, nichts am Spiel):
- `tools/abgleich.js` spielt jetzt vier Spieler: `auftrag` (stark, alle 3 s ein Abschuss, erledigt jeden Knopf), `schwach` (alle 8 s), `kaempfer` (wie stark, zerstört und legt lahm, scannt und überfliegt aber nie – so hing M7), `untaetig`. Jeder muss das Missionsende in 300 s erreichen. Befehle an `+`-Gruppen werden jetzt richtig gelesen.
- `tools/nachbau.js` ist Prüfstufe `nachbau` in `checks.sh` (auch mit `--fast`): spielt die geänderten Neubau-Missionen (nur 30_waves.js geändert: die berührten Missionen; andere Datei in src/: alle Neubau-Missionen M1 bis zur letzten). **Jede Fundmeldung ohne `abgleich.gewollt`-Eintrag macht die Stufe rot.** `gewollt` nur nach Silvios Entscheidung setzen.
- `tools/kennwerte.js <alt> <neu>` vergleicht messbare Werte (Wendigkeit, Höchsttempo der Spielerschiffe) und markiert alles, was sich um mehr als ein Fünftel geändert hat. Strahldauer der Lucifer kommt beim Bau von F216 Punkt 1 dazu.
- Der statische Teil des Abgleichs (Vergleich mit der .fs2-Datei) bleibt ein Bericht und ist nicht rot: er meldet je Mission 20 bis 50 Abweichungen, die meisten gewollt (verkürzte Zeiten); sie alle einzeln zu entscheiden wäre unverhältnismäßig.
- Jede Lieferung nennt: was ungeprüft bleibt (Gefühl, Aussehen), und jede offene Meldung in ganzen Sätzen mit ihrer Auswirkung im Spiel.

Stand v589 mit allen Neubau-Missionen (MISSIONEN=alle): 22 Meldungen in M2–M4, M6–M13, M15 (M1, M5, M14 sauber). Darunter: M7 endet nie, wenn nicht gescannt wird; M8 endet beim starken Spieler nie (Asmodeus 1 nur Triebwerk aus, „Cover the Elysium“ erscheint nie); M10 endet beim untätigen Spieler nie. Liste: `MISSIONEN=alle node tools/nachbau.js hlp_shooter_v589_logic.html`.

## F227 — M7 Plotstopper: Container zerstört vor dem ersten Scan (22.12.2026), v600, Urteil offen

- „Habe einen Plotstopper in M7 gefunden. Wenn alle Frachtcontainer zerstört wurden bevor auch nur einer gescannt wurde, gehts mit der Mission nicht mehr weiter.“
- Entschieden (Silvio, Karte 22.12.2026 19:34): „Mission läuft weiter“. Der Scan-Auftrag wird rot, die Falle löst trotzdem aus, die Wächter müssen weiter zerstört werden. Kommt in den nächsten Bau (Thread mit den nächsten 5 Missionen ab M26, Silvio 22.12.2026 19:35). **Dazu eine neue Prüfung, die so etwas vorher aufzeigt:** jede Mission mit Scan-Auftrag wird im Nachbau auch gespielt, wenn alle scanbaren Ziele vor dem ersten Scan zerstört werden; sie muss trotzdem enden oder weiterlaufen (gegen die jetzige Fassung rot).

- **Gebaut v599:** Auslöser `gescannt` kennt `ohneRest` (zu wenige Schiffe übrig, um n je zu erreichen) und `vorhandene`; neuer Auslöser `keineFracht` (keine der Kennungen hat ein lebendes Schiff); `soll:'auto'` am Scan-Knopf zählt die gesehenen Kennungen. M7: Falle (umbenennen, kette, AJ1) löst mit `ohneRest` auch ohne n Scans aus, bei `keineFracht` nach 5 s wird der Scan-Auftrag rot (`merken lost`), die Wächter bleiben. **Neue Prüfung:** Spieler `zerstoerer` in `tools/abgleich.js` (nur Missionen mit Scan-Auftrag, ein Lauf): zerstört jedes Scanziel jede Sekunde, scannt nie. Gegen v597 rot (Mission endet nicht), gegen v599 grün (Ende bei 68 s). Auch alle anderen Scan-Missionen laufen jetzt damit.
- **v600:** `zerstoerer` zerstört nur noch, was der Spieler wirklich treffen kann (eigene Schiffe nimmt sein Feuer nie mit, Unverwundbares scannt er), weiter rot gegen v598. **Zweiter Spieler `verlust`:** je ein Lauf je eigenem Schlüsselschiff, das 2 s nach seiner Ankunft verloren geht; gegen eine absichtlich kaputte M26 rot. Fund: M13 endete nie, wenn die Pinnacle früh fällt (Transporter warteten ewig). Jetzt: Auftrag rot, Transporter springen ab, Mission endet.

## F234 — Items abschaffen, Punktverlust beim Tod, Supportschiffe in Spielernähe (23.12.2026), v610, M10 abgenommen, Testlauf ab M13 und Rufpreise offen

**Silvio, 23.12.2026, zu v607:** „Game Over und Rücksetzung zum Start der Mission klappt. Punkteanzeige sieht auch gut aus“. Noch ohne Urteil: Rufpreise, Schwierigkeit ohne Reparatur-Items.

**Silvios Testlauf v607, M1 bis M12 (Practice Log, 23.12.2026):** 30.560 Punkte verdient, 13 Tode, 2 gerufene Leviathan, Stand 15.893. Tode: M3 1, M7 1, M8 2, M9 2, M10 7, sonst keine. Punktestand nach M9 16.150, nach M10 10.760. Auffällig nur M10 (7 Tode in 2:40, meist Geschützfeuer; Ramses und alle vier Turtles verloren).

- **M10 (Silvio, 23.12.2026):** „Ja, die Flügelmänner fallen dort wie die Fliegen, weshalb man dort schnell allein dasteht“. Nachgemessen (9 Läufe v607): alle drei Flügelmänner sind nach 10 bis 26 s tot, die Mission dauerte bei Silvio 160 s. Schaden an ihnen: Ramses knapp die Hälfte, sonst Aries, Turtles, Taranis. Original hat auch nur Alpha und keinen Ersatz. **Gebaut in v608 (Karten: „Ersatzstaffeln wie in M29“, „Ja, drei Staffeln“):** je drei Valkyries, die beim Spieler bleiben; die erste 3 s nach dem Verlust der Flügelmänner, die zweite sobald die Waffen der Ramses aus sind (oder sie zerstört ist), die dritte mit der ersten Rama-Welle. Keine mehr, wenn Ramses und Depot entschieden sind. Gemessen: Flügelmänner im Feld bis rund 118 s statt 26 s. Direkt nacheinander geschickt fielen sie alle in 50 s.
  - **Silvio zu v608:** „Ja, nee da kommt gar nix. Bin binnen weniger Sekunden wieder allein Im Feld und kann zusehen wie ich die Waffen der Ramses allein zerstört bekomme“. Nachgestellt mit einem Spieler, der zur Ramses fliegt: nach 15 bis 20 s allein, die zweite Staffel hing an genau den Waffen, die er allein ausschalten musste. **Gebaut in v609 (Karte „Ja, Beta ab Start und Nachschub“), Urteil offen:** vier Valkyries Beta ab Start, bei weniger als drei eigenen Jägern drei neue (höchstens sechsmal), alle greifen die Ramses an. Gemessen: meist 2 bis 5 Jäger da, Waffen der Ramses nach 16 bis 42 s aus.
  - **Silvio zu v609:** „Das Problem ist nicht die Ramses, sondern die Frachter.“ Stimmt, nachgemessen nach echtem Schützen: die vier Turtles machten in den ersten 30 s rund 345 bis 387 Schaden an den Flügelmännern (Ramses 222 bis 408) und am Spieler doppelt so viel wie die Ramses. Im Original sind sie neutral, und neutrale Frachter feuern nach Silvios Regel (16.12.2026) nie; das fehlte in M10. **Gebaut in v610, M10 abgenommen (Silvio, 23.12.2026: „So passt es.“):** `silent:true` für die Turtles (M10) und die sieben Frachter/Transporter in M16 (Gemini, Taurus, ebenfalls neutral). Dazu ein globaler Fehler: Frachter, die nur andocken (`dockTo` ohne Befehl), fragten `silent`/`holdFire` nie ab; jetzt in `holdsFire` (50_combat.js) für alle Schiffe. Prüfung: fieldsim „F234 neutral freighters never fire“. Gemessen: Schaden am Spieler in M10 rund ein Drittel, kein Tod in drei Läufen (vorher bis zu 2). Folge in M16, noch von Silvio zu beurteilen: ohne ihr Feuer hielten die Flügelmänner im Test alle Gemini-Frachter ohne den Spieler auf, die Mission wird leichter.
- **Anzeige M5, behoben in v608:** Plato fällt (1:26) und der Knopf geht automatisch auf Fehlschlag (rot +0), 5 s später macht die Mission daraus Teilerfolg (gelb +500), wenn die Kapsel durch ist. Punkte stimmen, das rote +0 war verfrüht. Jetzt wartet es global, solange die Mission noch auf Teilerfolg entscheiden kann.

**Gebaut in v606** (Silvios Go 23.12.2026: „ja das passt, du hast mein Go“):

- Reparatur- und Lebens-Items, Leben und die Wartezeit am Missionsende sind entfernt. Start mit 0 Punkten.
- Zielpunkte (`mlogPayObjectives`, 70_ui.js): Haupt 1000, Neben/Bonus 500, Teilerfolg halb, Fehlschlag 0; Anzeige in der Leiste neben SCORE (grün, gelb, rot), nacheinander, ohne Zielnamen (v607; in v606 stand sie auf dem Spielfeld, ohne Silvios Entscheidung: „Wo haben wir beschlossen, dass die Punkteanzeigen auf dem Spielfeld dargestellt werden?“). Ändert die Mission ein Ergebnis später, werden die Punkte berichtigt.
- Tod: −1000 (`DEATH_COST`), unter 1000 Game Over, danach dieselbe Mission mit dem Punktestand von ihrem Beginn (`restartMission`). Übungsmodus: Tod kostet nichts.
- Rufpreis = Datenblatt-Hülle (Fenris 340, Leviathan 839, Orion 34.483), Rückgabe = Resthülle.
- Abzüge −900, entkommene Gegner und entkommene Frachter gestrichen. Asteroiden und Schiffe/Kisten mit Schutzauftrag geben keine Punkte. Das Protokoll nennt die echten Punkte. FS2-Waffen bleiben nach einem Tod freigeschaltet (`scoreTop`).
- **Dabei gefunden, M10:** Fiel der Elysium, blieb die lahmgelegte Ramses unzerstörbar stehen und die Mission endete nie (auch in v605, je nach Zufall). Ein solches Wrack hält das Ende nicht mehr auf.
- Nachgerechnet M1 bis M30 (`tools/punkte.js`): Zielpunkte stimmen in allen Läufen, keine Abzüge mehr. Nicht prüfbar im Nachbau: ob Silvio ohne Reparatur-Items zu oft stirbt.
- Testschalter: `&pts=N` = Start mit N Punkten; `&ui=1` startet jetzt mit 50.000.
- Noch offen, eigener Punkt: Supportschiffe in Spielernähe (Frage nach den Folgen), Nachbrenner und Täuschkörper auf dem freien Platz in der Leiste.

Silvios Worte (23.12.2026):

- „Abkehr von aufsammelbaren Leben und Health-Items: Stattdessen verliert der Spieler massiv Punkte wenn er stirbt. Reparatur-Items entfallen komplett. Lebens-Items entfallen komplett. Der Spieler ist nicht mehr gezwungen, bei Missionsende, zuwarten bis auf dem Feld befindliche Items despawnen oder sie aufzusammeln, damit er in die nächste Mission kommt, denn dies führt auch immer zu Wartezeiten und möglichen Frustmomenten.“
- „Supportschiffe kommen nicht immer an einer festen Position ins Spielfeld: Bisher kommen gerufene Schiffe meist oben links aufs Spielfeld. Was wäre der Impact, wenn sie immer in der Nähe des Spielers erscheinen mit Sicherheitsabstand evtl.?“ (Teil 2 ist nur eine Frage, kein Bauauftrag.)
- Silvio, 23.12.2026: „Items bleiben bisher solange auf dem Feld liegen, bis der Spieler sie aufsammelt oder sie despawnen. Es gibt eine Regel, die besagt, dass der Spieler erst zur nächsten Mission springt, bis das letzte Item vom Feld ist.“ (stimmt, gilt für alle Missionen: `ITEMS.length>0` am Ende der Wellenlogik in 60_effects.js; fällt mit den Items weg)
- Silvio, 23.12.2026: „Game Over gäbe es dann nur noch, wenn der Spieler nicht mehr genug Punkte hat, um respawnen zu können.“
- Silvio, 23.12.2026: „Bevor ich die Frage nach den Punktekosten beanworten kann, bräuchten wir eine Prüfung wieviele Punkte jede Mission im einzelnen gibt und welche Ziele wieviele Punkte geben als Aufschlüsselung so detailiert wie möglich. Dabei könnten wir auch gleich Fehler bei der Punktevergabe suchen, finden und beheben.“ Nur bis einschließlich M30 („weiter ist der Neubau ja noch nicht“).
- **Prüfung gemacht (v605, nichts am Spiel geändert):** Werkzeug `tools/punkte.js`, Bericht `/mnt/project-files/punkte/Punkte-M1-M30.md`. Punkte = selbst abgeschossene Hülle (Schild beim Tod des Schiffs), Scan 200, Kaperung 250/100, Asteroid 40, Aufträge 0, eigenes Missionsschiff verloren −900.
- **Gefundene Fehler, noch zu beheben:** (1) Rufpreis `allyCost` rechnet mit der alten HULL-Tabelle, `allyRefunds` mit der Datenblatt-Hülle: Fenris kostet 840, bringt heil 340 zurück; Orion kostet 5455, bringt mit halber Hülle alles zurück. (2) Container unter Schutzauftrag geben beim Abschuss Punkte (M3, M18). (3) −900 pauschal (`GUARD_PENALTY`), auch für jedes Watchdog in M26 und für Halkins (M12) und Nelson (M13), die in allen Läufen fallen. (4) Abzüge für entkommene Gegner (`fleePenalty`, `ESCAPE_PENALTY`) lösen nie aus, weil Schiffe mit Befehl in 60_effects.js vorher aus der Liste gehen. (5) `plogKill` nennt im Protokoll die alten festen Werte (`e.pts`) statt der gutgeschriebenen.
- Zu beachten: in FS2 hängen Waffen am aktuellen Punktestand (`weaponOpen`), ein Punktverlust würde sie wieder sperren.
- Silvio, 23.12.2026: „Die Fehler müssen natürlich behoben werden. Aber wie machen wir das mit den Punkten? Erreichte Ziele sollten definitiv Punkte geben“. **Entschieden (Karte, 23.12.2026): Hauptziel 1000, Neben- und Bonusziel je 500**, Teilerfolg die Hälfte, Fehlschlag 0, global für alle Missionen.
- Silvio, 23.12.2026: „Hier bin ich geneigt 1000 Punkte je Tod zu sagen, aber ohne Startguthaben für den Spieler, denn M1 und M2 sind relativ einfache Missionen, die die Flügelmänner und die Orff praktisch alleine schaffen.“ Also: Tod −1000, Start mit 0, unter 1000 Punkten ist der Tod Game Over (in M1 also schon der erste).
- Silvio, 23.12.2026: „Die 900 Punkte sind vermutlich ein alter Wert aus einer sehr viel früheren Fassung“ (stimmt, schon in v103). Vorschlag: beide Abzüge (verlorene eigene, entkommene Schiffe) streichen, die Zielpunkte übernehmen das; Go steht aus.
- Silvio, 23.12.2026, Anzeige: „Ich mag deine Idee mit der Anzeige +1000 (am besten in grün), +500 (in grün, wenn es ein Neben-/Bonusziel war oder in gelb, wenn es nur ein Teilerfolg war) und ein rotes +0, wenn es ein Fehlschlag war.“ Teilerfolg bei Neben-/Bonusziel: +250 gelb.
- Silvio, 23.12.2026, weitere Punkte (sein Wortlaut): „1. Wäre es dann besser, wenn der Spieler an den Anfang der Mission zurück geworfen wird, in der er Game Over gegangen ist? Bestenfalls mit der Punktzahl, die er zu Beginn dieser Mission hatte? 2. Supportschiffe sollten immer die Stärke ihrer Hüllenpunkte kosten. Damit will ich vermeiden, dass der Spieler mit Kanonen (einer Orion) auf Spatzen (ein nerviges Jägergeschwader) schießt. 3. Nein, das macht keinen Sinn. Ich wurde gebeten Nachbrenner und Täuschkörper mit einzufügen. Dafür könnten wir den Platz später nutzen. 4. Ja, Asteroiden müssen gelegentlich abgeschossen werden, um bspw. die Galatea anfangs zu schützen, sie sollten aber keine Punkte geben oder allerhöchstens 5 pro Stein. 5. Waffenfreischaltung ist ein schwieriges Thema... Ja, ich möchte, dass der Spieler seine Freischaltungen behält, aber die Missionen geben es doch eh vor, oder nicht?“
- Umsetzung dazu: Game Over = Neustart derselben Mission mit dem Punktestand von ihrem Beginn; Rufpreis = Datenblatt-Hülle, Rückgabe = Resthülle; Lebensanzeige entfällt, Platz bleibt frei (später Nachbrenner und Täuschkörper, eigener Punkt); Asteroiden 0 Punkte; Freischaltungen: FS1/STR nach Mission, FS2 heute noch nach Punkten (`unlock` in 56_banks.js, 70_ui.js, 30_waves.js), einmal Freigeschaltetes bleibt, beim FS2-Neubau nach Mission (GRUNDREGELN 8).
- Silvio, 23.12.2026, zu Zielen, die die Flügelmänner allein schaffen: „die Arbeit der Flügelmänner wird dem Spieler gutgeschrieben, aber den Spieler selbst bekommt dann keine Punkte für Abschüsse, daher ist das vertretbar“. Also: Zielpunkte immer, Abschusspunkte nur für eigene Treffer.
- Zerstörer sind KEIN Punkteproblem (Silvio: allein „praktisch nicht machbar“, nachgemessen im Nachbau mit Dauerfeuer, höchstens 120 s): Anteil des Spielers M21 rund 4.000, M29 rund 7.700, M30 rund 1.900. Keine Obergrenze nötig.

## F233 — M29: Omegas drehten vor dem Absprung (23.12.2026), v605, Urteil offen

- „In M29 machen die beiden Omegas aus irgend einem Grund nochmal eine Drehung bevor sie herauswarpen.“
- Ursache: nach dem letzten Wegpunkt fliegen sie noch 3 s weiter, der Knoten liegt aber nah am Feldrand, und die Randregel ließ sie umkehren (Omega 1 um 89, Omega 2 um 177 Grad).
- Behoben für alle Schiffe mit Absprung nach dem letzten Wegpunkt: würde der Rand sie wenden, springen sie sofort. Nur M29 war betroffen (M3, M4, M8, M9, M20, M27, M28 mitgeprüft).
- Neue Prüfung `drehung` in tools/abgleich.js, gegen v604 rot.

## F232 — M28: Omegas schneller am Knoten, kürzere Pausen (23.12.2026), v604, Urteil offen

- „M28: Die Omega Transporter dürfen gerne schneller zum Knoten fliegen und die Pausen zwischen Gegnerwelle zerstört und neuer Gegnerwelle dürfen auch etwas kürzer werden, denn sonst entstehen unnötige Wartezeiten.“
- Tempo ist global, deshalb kürzerer Weg: alles außer Lucifer und Knoten steht 296 m weiter rechts. Mission ca. 131 statt 181 s.
- Jede Welle kommt 3 s nach der Zerstörung der vorigen, spätestens nach der Uhr (Indra 10 s, Rama und Arjuna abwechselnd 7 s). Vorher bis 16 s leeres Feld. Indra jetzt 7 statt 5 Wellen, weil sie schneller nachrücken.
- Je 4 Läufe: starker Spieler 4 Erfolge, schwacher 1, untätiger 1 (sonst Teilerfolg).

## F231 — Silvios Test v602: M26, M29, M30 (23.12.2026), v603, Urteil offen

- „Was heißt Bomber tragen keine echten Bomben?“ Beantwortet: Nephilim und Shaitan tragen bei uns nur Raketen (MX-50, Synaptic, Phoenix), im Original meist Bomben. Ob das global geändert wird, ist weiter seine Entscheidung (Karte offen).
- „M26: Die Rettungskapseln starten nicht von der Fighterbay der Arcadia sondern von ihrem unteren Ausleger. Zudem ist die Typhon zu langsam bis sie bei der Faustus ist.“
  - Der Arcadia fehlten die Anflugwege der Fighterbay, ersatzweise galt die Bauchmitte. Jetzt aus dem Originalmodell (`$bay01` bis `$bay06`) mit tools/pof/mkbays.py. Die Station wird von vorn gezeigt, die Öffnung zeigt also zum Betrachter: die Kapsel kommt links der Mitte nach vorn heraus (`bayFront`), global für jeden so gezeigten Rumpf.
  - Neue Prüfung `startdeck` in tools/abgleich.js: wer Kapseln startet oder aufnimmt, braucht diese Modelldaten. Gegen die alten Daten rot.
  - Hope: Tempo ist global, deshalb kürzere Strecke (535 bis 824 m statt 350 bis 714 m): ca. 85 statt 107 s, und sie hält näher an der Faustus. Gegnerwellen entsprechend früher.
- „M30: Ich bin mir nicht mehr sicher was die Entscheidung war ob Gladiator mit dabei sein soll oder nicht, aber sie sollte schon auch abspringen, wenn die Mission endet.“ Sie bleibt (sein Wunsch vom 1.12.) und springt 12 s nach der Bastion ab, auch wenn die Bastion fällt.
- „Der Kampf gegen die Anvil ist deutlich zu schwer, weil man irgendwann alleine da steht und alle Flügelmänner gefallen sind.“
  - M29: Alpha, Beta und Gamma werden je zweimal ersetzt (Alpha, sobald sie weg ist; Beta und Gamma, sobald weniger als fünf Begleitjäger übrig sind). Aries und Virgo wie im Original je 3 Wellen (vorher 7), alle 32 s; Leo 4 statt 6. Untätiger Spieler verliert die Omegas weiterhin.
- Im echten Spiel mit Modellen nicht angesehen, nur im Nachbau mit Umrissen.

## F230 — M26 bis M30 Bild für Bild durchgesehen (23.12.2026), v602, Urteil offen

- „Wieso fliegen die Escape Pods so ultra lahmarschig und wieso hat die Station bereits Schaden obwohl die Lucifer erst reinwarpt?“ / „In diesen Missionen läuft soviel falsch, dass ich schon wieder keinen Bock mehr habe.“
- Global: Rettungskapseln fliegen mit dem vollen Tempo ihres Datenblatts (vorher wie Großschiffe mit dem Missionsfaktor gebremst, 9 statt 77 m/s). Betrifft auch M5, M22; dort nachgemessen, Ergebnisse wie vorher.
- Global: Ein Schiff mit einem Fahrbefehl bekommt nach dem Abdocken keine Querfahrt mehr dazu. In M28 schob sie die Omegas waagerecht am Sprungknoten vorbei aus dem Feld, das zählte trotzdem als geschafft. Nur M28 war betroffen (M1 bis M30 durchsucht). Neue Prüfung `vorbei` in tools/abgleich.js, gegen v601 rot (229 und 246 m vorbei).
- Rote Zielklammern fehlten an Zenith, Benedict, Anvil und Tantalus, obwohl sie rote Knöpfe haben. Ergänzt.
- M26: Station startet mit voller Hülle (Original 31 %), Lucifer warpt nach 5 s ein, die Station fällt bei ca. 58 s. Zwei Karna zusätzlich bei 24 s, Krishna und Asura nach der Uhr. Je 7 Läufe: starker Spieler 7, schwacher 3, untätiger 1 Erfolg.
- M27: Zenith startet näher am Knoten (X 1000 statt 591), mehr Begleiter, Wellen nach der Uhr solange sie lebt; entwaffnet halten sich die Flügelmänner 40 s zurück, dann greifen sie sie an. Benedict kommt bei 60 s (Original 190) oder sobald die Zenith weg ist; die Flügelmänner nehmen sich zuerst ihre Thoth vor. Untätiger Spieler: 55 bis 127 s. Delta kommt bis zu dreimal, damit der Spieler nicht allein ist.
- M28: Alles außer Lucifer und Knoten steht 400 m weiter rechts, weil die Elysium 5,8 m/s fährt; Mission ca. 181 s. Indra ab 3 s statt 23 s. Starker Spieler schafft beide Omegas, untätiger keinen.
- M29: Aries, Virgo alle 20 s, solange die Anvil lebt, Leo sechsmal alle 22 s. 157 s; untätiger Spieler verliert die Omegas.
- M30: alle Wellen nach der Uhr über die ganze Fahrt (182 s). Die Bastion kommt weiter auch bei untätigem Spieler durch (ca. 55 bis 65 % Hülle): mehr Bomber ändern daran kaum etwas, solange sie keine echten Bomben tragen (offene Entscheidung in F228).
- Im echten Spiel mit Modellen nicht angesehen, nur im Nachbau mit Umrissen.

## F229 — M26: Station war ein Aten statt der Arcadia (23.12.2026), v601, Urteil offen

- „In M26 war die Installation ein Aten Kreuzer. Wieso hast du dazu nichts gesagt?“ / „wieso übersiehst du sowas offensichtliches?“
- Ursache: Der Arcadia-Rumpf fehlte in der Zuordnung eigener Großkampfschiffe (`ALLY_ID`), das Spiel nahm dann stillschweigend den Aten. Betraf v599 und v600, nur M26. Jetzt `ter_arcadia` ohne Sonderwerte.
- Mit der echten Station (34 483 Hülle) galt in v601 der Entwurf: 31 % Hülle, sie fiel durch die Lucifer nach ca. 36 s (seit v602 volle Hülle, siehe F230). Die v599/v600-Angabe „volle Hülle“ beruhte auf dem Aten. Die Hope startet jetzt 350/850 und fährt nach 714/850, sonst steckte sie in der Station.
- Gemessen je 3 Läufe: starker Spieler 3 von 3, schwacher 1 von 3, untätiger 0 von 3; Mission 94 bis 107 s.
- Neue Prüfung `rumpf` in tools/abgleich.js (Stufe `nachbau`): das Modell im Feld muss das der Mission sein. Gegen v600 rot.

## F228 — FS1 Runde 6: M26 bis M30 neu gebaut (22.12.2026), v600, Urteil offen

**Prüfung durch Opus (v600), Silvio: „Da du mit Sonnet wieder Scheiße gebaut hast, darf Opus deinen Bau jetzt nochmal prüfen“.** Was hier steht, geht den v599-Angaben darunter vor.
- Das Abgleichwerkzeug verglich M24 bis M30 mit den falschen Originaldateien (`abgleich.datei` fehlte); viele Befehle stimmten deshalb nicht. Jetzt gelten in M26 bis M30 die Befehle des Originals, erfundene Wellen in M26 sind weg.
- Global: Bomber mit dem Befehl, ein Subsystem auszuschalten, werfen keine Bomben auf das Schiff (Zenith starb sonst in 8 s). Bewacher bleiben bei ihrem Schützling; zwei Staffeln, die sich gegenseitig bewachen, treiben nicht mehr aus dem Feld. Schiffe mit festgelegtem Ziel (`fireOnly`) schießen auch ihre Raketen nur dorthin (Lucifer traf die Aquilae Communications). Neues Feld `unhurt` (nimmt keinen Schaden bis `freigeben`), `allyNahe` kennt `wer`.
- M26: Kapseln unverwundbar bis 10 s nach dem Fall der Station, Bomber kommen alle 20 s nach der Uhr. Messwerte und Station siehe F229.
- M27: Altair-Knoten steht im Feld, Alpha/Beta/Gamma schalten Kommunikation und Waffen der Zenith aus wie im Original, 50 bis 78 s. Gelingt auch bei untätigem Spieler.
- M28: Lucifer ganz im Feld und frei vom Knoten, feuert nicht und wird ignoriert; fällt die Rosetta vor dem Transfer, endet die Mission bald statt nach 3 Minuten.
- M29: Omegas überlappen nicht mehr, Aries und Virgo starten aus der Anvil und kommen nicht mehr, sobald sie zerstört ist.
- M30: alles nach links gerückt, Arjuna/Indra/Bheema starten aus der Tantalus; Bastion kommt auch bei untätigem Spieler durch (ca. 74 % Hülle).
- **Offene Entscheidung (Silvio):** In den Originalen tragen Nephilim und Shaitan meist echte Bomben, bei uns nur Raketen. Deshalb ist die Bastion kaum in Gefahr. Probe: Bastion dann ca. 63 % bei untätigem Spieler, M25 und M26 werden spürbar schwerer. Global, betrifft abgenommene Missionen, nicht geändert.
- Im echten Spiel mit Modellen nicht angesehen (Server aus der Cloud nicht erreichbar).
- `warpsim` 26-30 meldet Tempo-Sprünge beim Ein- und Ausspringen (Manticore 1,66 auf 2,28, Flügelmänner beim Absprung auf 0). Gleiche Art in der abgenommenen M25, also allgemein und nicht aus dieser Runde; nicht geändert.

**Stand v599 (Sonnet), überholt wo oben anders:**

- Grundlage: `Runde6-Entwurf.md` (Entscheidungen im Gedächtnis `fs3-runde6-entwurf`), Silvios Go 22.12.2026 20:21. Keine Nummernverschiebung, alte Blöcke M26 bis M30 ersetzt; Gladiator in M30 bleibt wie entworfen.
- **Silvio-Regeln dieser Runde:** M26 Hope warpt mit dem Spieler am Start ein, Kapseln fliegen sofort zu ihr; fällt die Hope vor der Ankunft, ist die Mission verloren; keine Isis; M27 Benedict mit rotem Bonusknopf, keine Zusatzknöpfe Zenith communications / Anvil Weapons; M28 Lucifer feuert mit keinem Geschütz und kein eigenes Schiff greift sie an; M30 Tantalus jagt die Bastion, keine Sonderwerte.
- **Gemessene Abweichungen vom Entwurf (im Spiel, Schiffstempo gilt global):**
  - M26: Station (Arcadia) mit **voller Hülle** statt 31 %: die Lucifer erledigt sie auch so nach ca. 22 s, mit 31 % fiel sie schon bei 12 s, vor den letzten Kapseln. Die Lucifer warpt dafür 5 s nach Start ein. Zusätzliche Jägerwellen (Karna, Krishna je dreimal) vor den Bombern, weil die Hope (3,4 m/s) rund 150 s braucht, die Zeiten aber auf ein Drittel gekürzt sind; Jäger jagen unsere Jäger und Kapseln, Bomber die Station.
  - M30: Bastion startet 826 m vor dem Knoten statt 1646 m (Orion fährt ca. 2,5 m/s, der Wirbel öffnet 350 m vor dem Bug); Lauf rund 3 Minuten. Gegner stehen davor, Tantalus springt oben rechts ein.
  - M28: Indra erste Welle nach 32 s (Entwurf 23 s), Arjuna- und Rama-Wellen mit 6 s Abstand (Entwurf 1 s), sonst fallen beide Omega.
- Prüfstand siehe Commit v599; Nachbau mit vier Spielern, Lageplan und Leerlauf siehe Antwort an Silvio. Offene Hinweise: Leerlauf am Anfang von M26, M28 (Lucifer / Bomber kommen erst nach der Hälfte der Zeit); M29 `rolls without turning` bei der Anvil.

## F226 — Asteroiden: Staubexplosion statt Druckwelle (22.12.2026), v597, Urteil offen

- „Noch ein Punkt für die To-Do-Liste. Asteroiden haben denselben Druckwellen-Effekt wie Schiffe. Dafür brauchen wir aber einen anderen, denn es explodieren ja keine Komponenten in einem Stein. Vielmehr sollte es wie eine Staubexplosion aussehen.“
- Look (Silvio, Karte 22.12.2026): „Staub mit kurzem Blitz“. Gebaut in `dustBlast()` (`src/63_fxanim.js`), aufgerufen aus `triggerExpl` für `asteroid`: kurzer Blitz mit Funken, Wolke aus den FS-Rauchbildern in zwei Brauntönen, Staubstreifen, kantige Brocken mit Staubspur, keine Druckwelle, kein Feuerball. Die erste Fassung (v596, glatte Gradienten) war Silvio „ein grau-brauner matschiger Fleck“; er will Effekte künftig als Bild sehen, bevor gebaut wird. `&dustfx=0` bringt die alte Schiffsexplosion zurück. Bild geprüft (Platzhalter-Hintergrund, kein echtes Spiel).

## F225 — Warptunnel vereinzelt nicht zu sehen (22.12.2026), v596, Urteil offen

- „Ich hab immer wieder den Eindruck, dass vereinzelt Warptunnel nicht angezeigt werden, kann aber keine spezifische Mission daran festmachen. Vielleicht liegt es hier und da mal daran, dass zuviel los ist.“
  - Gezählt (v595, M9, M11, M13, M16, M18, M22, M24, M25, je bis 130 s): jeder Sprung ruft das Zeichnen seines Tunnels auf, auch bei viel Betrieb. Es fehlt also kein Aufruf.
  - Ursache (gerechnet, noch nicht im Spiel angesehen): `f3dWarp()` (`src/59_field3d.js`) neigt die Scheibe um einen festen Winkel zur Bildmitte (`WARP_OVAL` 0,35). Die Kamera sieht perspektivisch, der Blickwinkel ändert sich zum Bildrand hin. Zeigt die Öffnung nach außen, schrumpft die Breite von 35 % (Mitte) auf 1 % bei etwa 62 % des Wegs zum Rand; zwischen 38 und 88 % bleibt sie unter 15 %. Betrifft links wie rechts, abhängig von der Flugrichtung.
  - Beheben: die Neigung am Blickstrahl zur Scheibe messen; wo sie schmaler als `WARP_OVAL` würde, so nachdrehen, dass sie 0,35 behält, sonst unverändert (gerechnet dann überall mindestens 0,35). Prüfung: Breite über das ganze Bild, beide Richtungen, gegen die alte Rechnung rot.
  - Gebaut v596: `warpLean()` (`src/59_field3d.js`) dreht die Scheibe um ihre Achse, bis der Blickstrahl sie überall im selben Winkel trifft wie in der Bildmitte. Prüfstufe `warpneigung` (`warpneigung.js`): 468 Lagen, schmalste Breite 0,350; gegen die feste Neigung 0,001 und rot. Im echten Spiel noch nicht angesehen.

## F219 — FS1 Runde 4 neu gebaut (M16 bis M20), v591, 19.12.2026, Urteil offen

Entwurf: `/mnt/project-files/umbau/neubau/Runde4-Entwurf.md`, Silvios Go 19.12.2026 19:12 („Ja, jetzt bauen“). Zuordnung: M16 Where Eagles Dare (sm2-04a), M17 Tenderizer (sm2-05a), M18 Shell Game (sm2-06a), M19 Enter the Dragon (sm2-07a), M20 Playing Judas (sm2-08a). Keine Nummernverschiebung.

Silvios Entscheidungen (19.12.2026):
- M18: Die Falle wie im Original: Container 3 und 4 sprengen sich samt Dobbs und Stern beim Andocken (Ausnahme von Regel 1). Die Eva bleibt als Kulisse im Feld (unverwundbar, feuert nicht) und springt beim ersten Containerabwurf ab (Annahme). Epsilon kommt automatisch am Start (Verstärkung des Originals).
- M17: Die Cerberus-Wachgeschütze sind erst unsere und werden nach dem ersten Scan feindlich und feuern.
- M19: Kein Containerknopf (wie Original). Delta kommt automatisch nach 15 s, der Bonus „ohne Delta“ entfällt. Arjuna 1 liegt unter 20 % Hülle still und ist durch uns nicht zu zerstören; die Charon springt neben Alpha 1 ein.
- M20: Spieler links Mitte, allein; nur 3 Manticore; er bleibt unentdeckt, bis er einen Treffer landet (Tarnung wie bisher); die Dragon hat terranische Waffen; die Mission endet von selbst, sobald alle Scanknöpfe entschieden sind.
- Grundsatz (16:39): Der Spieler springt nicht selbst ab; der Absprung im Knoten galt nur für The Great Hunt.
- Nachbau-Meldungen (Karten 19.12.2026): M16, M17 und M20 enden nicht, wenn der Spieler nichts tut oder nie scannt; gewollt wie bei M7 („Spieler muss tätig werden“). M11: Die Taranis bleibt gelb markiert, solange ihre Waffen laufen (Entwaffnen offen); gewollt.

Neue oder geänderte allgemeine Bausteine:
- Wirkung `abwerfen`: ein Frachter lässt seine Fracht dort fallen, wo er ist.
- Feindliche Transporter kennen `dockLater` (Andocken erst per Ereignis `andocken`).
- Eigene Schiffe auf dem Schutzweg (Wachgeschütze, Frachter) können `scan:true` tragen.
- Ein überlaufendes Wachgeschütz wird wirklich ein feindliches Wachgeschütz (vorher blieb es stillschweigend unseres).
- Eine Skriptsprengung eines eigenen Schiffs zählt nicht als Schutzverlust.
- Ein Container, an dem noch ein Transporter andocken soll, wird nicht als zurückgelassen gewertet.

Werkzeuge: Der Nachbau-Spieler schießt ein Schiff, das gekapert werden soll, nicht mehr mit einem Schlag tot, sondern nur bis zur Hüllgrenze, wie es das Spiel bei echtem Feuer tut (vorher starb Arjuna 1 in M19 im Nachbau, was im Spiel nicht geht). Die Rammprüfung in `ramsim` hing an der alten M17 (Mauler) und prüft das Muster jetzt an einem eigenen Beispiel.

Gemessen im Nachbau (vier Spieler): M18 56 bis 63 s, M19 36 bis 78 s, M20 136 s. M19: läuft die Charon quer durchs Depot zum Spieler, geht sie oft verloren (Arjuna-1-Knopf in 4 von 8 Läufen grün).

## F218 — Silvios Test v590 (19.12.2026, 16:19), gebaut in v591, Urteil offen

Silvios Worte:

- „M3: Die Omega dockt auch an dem Container, wenn man ihn nicht scannt."
- „M5: Der Vasudanische Kreuzer ist etwas zu nah an der Plato, weshalb sich meine Flügelmänner zu nah heran wagen und vom Kreuzer und den Shivanern zerstört werden. Wenn der Kreuzer einfach nur etwas weiter rechts reinwarpen würde, wäre das schon hilfreich."
- „M8: Die Omega dockt auch an der Asmodeus an, wenn man die Container nicht gescannt hat."
- „M11: Der Weg, den die Halkins mit der Taranis bis zum Sprungknoten zurücklegen muss, ist leider extrem lang. Da wäre es besser schon bei Missionsstart die Taranis näher am Sprungknoten zu positionieren."
- „M13: Die GTFr Nelson despawnt bei Missionsende einfach statt herauszuwarpen. In 3 von 3 Tests passiert."
- „M13: Zwischen 1:00 und 1:20 kommen etwas wenig Gegner und gegen Ende könnten auch noch 1 bis 2 Wellen mehr kommen."
- „M15: Die beiden Cain und Lilith Kreuzer haben leider keine Eigennamen."

Gut laut Silvio (v590): eigene Schiffswendigkeit „optimal", Lucifer-Strahlen „einwandfrei", M7 auch ohne alle Scans zu schaffen, M8 „problemlos machbar", M15 „lässt sich angenehm spielen".

Gebaut in v591 (mit Runde 4, Silvio 16:22: nicht einzeln bauen):

- M3: Die Omega dockt erst an, wenn der Container gescannt ist (`dockLater`, Andocken per Ereignis nach dem Scan). Ein überflüssiger Abflugbefehl der Omega beim Tod der Plato ist weg (der Orff-Zweig schickt sie schon fort).
- M5: Der vasudanische Kreuzer springt weiter rechts ein.
- M8: Die Omega dockt erst nach den Scans an der Asmodeus an.
- M11: Alle Schiffe der Mission stehen 300 Rasterpunkte (rund 2,5 km) weiter rechts, der Knoten bleibt, wo er war. Gemessen: Mission 121 bis 149 s, Kaperung in 5 von 8 Läufen (vorher 2 von 4, Mission bis 260 s). Wird die Halkins zerstört, zählt das spätere Verschwinden der Taranis nicht mehr als zweiter Fehlschlag.
- M13: Die Nelson springt am Ende ab statt zu verschwinden; drei Zusatzwellen (eine zwischen 1:00 und 1:20, zwei gegen Ende).
- M15: Die Kreuzer heißen SC Hellions 1 (Lilith) und SC Hellions 2 (Cain).

## F216 — Silvios Test v589, Teil 1 (18.12.2026, 01:05), gebaut in v590, Urteil offen

**v590 (18.12.2026):** Silvio-Karten „Ja, wie vor dem Umbau“ (Spielerschiff wendet mit shipStats.turn, nur Spieler) und „Einflug in den Hangar“ (M13, neue Wirkung `landen`, a2 'I1+I2>P1', Pinnacle bei 20 s). Dazu Lucifer-Strahl aus hullBeamSheet, Halkins-Rolle, M11 Wellen RA8-12, M7 Abflug nach Jagd, M8 escortSpares beachtet disarmOpen, M12 hinweisAus, M15 kürzer. Werkzeug: abgleich ruft drawFieldBanner (sonst unsichtbare Hauptaufträge; Gegenprobe v589 M8 rot). Die 16 Restmeldungen (M2, M3, M4, M6, M7, M9, M10, M11, M15) hat Silvio am 18.12. mit „Ja, passt“ entschieden, als `gewollt` eingetragen. Nicht prüfbar aus der Cloud: Fluggefühl, Aussehen Halkins-Andocken, Pi-Sprungwirbel im echten Spiel.

Silvios Worte (er testet weiter, „heute nicht mehr“). Protokoll: practice log v589 vom 18.12.2026 00:05.

1. „Die Lucifer Beams feuern viel zu kurz. Da kann was mit deinen Tabellenwerten nicht stimmen. Auch der Schaden ist zu gering, kann aber auch daran liegen, dass sie zu kurz feuert.“
2. „Irgendwas stimmt auch mit dem Flugmodell des Spielerschiffs nicht. Selbst in der Valkyrie ist es für mich unmöglich Scorpions effektiv abzuschießen, da die mich ausmanövrieren. Da war das Flugverhalten von vor dem Umbau deutlich besser.“ Und: „Mein größtes Problem ist das Verhalten meines eigenen Schiffes, denn ich kann mich nicht mehr auf der Stelle drehen und werde so von beinahe jedem kleinen Schiff ausmanövriert, was Dogfights sehr frustrierend macht.“
3. M11: „Bei der Kaperung der Taranis kommt es zu langen Wartezeiten, weil keine Wellen mehr kommen, sobald die Halkings angedockt hat und zum Sprungknoten fliegt.“
4. M11: „Zudem ist der Andockpunkt der Halkins falsch. Normalerweise dreht sie sich auf den Rücken, sodass sie mit dem Bauch an den bauch der Taranis andockt.“
5. M11: „Als die Halkins mit der taranis abgeflogen war, kam nochmal eine Scorpion-Welle, die auch direkt wieder rausgewarpt ist.“
6. M13: „In M13 fliegen die Transporter viel zu nah und viel zu aufgereiht beieinander. Zudem taucht Pi ohne Warp-Effekt einfach auf.“
7. M13: „Wenn die Pinnacle auftaucht, fliegen die Frachter einfach weiter ihre Route ab. Haben die keine Aufgabe? So entsteht einfach nur eine endlos lange Wartezeit, bis die Transporter endlich mal abfliegen. Es wäre doch viel besser, wenn die nach und nach an der Pinnacle andocken und man sie solange beschützen muss vor weiteren Angriffen.“
8. M15: „In M15 entsteht eine kleine, unnötige Wartezeit zwischen Absprung der Galatea und dem Spielerwarpout.“
9. M7 (18.12., 14:28): „In M7 hab ich das Problem, dass wenn ich einen oder mehr Frachtcontainer nicht rechtzeitig scannen konnte, die mich jagenden Shivaner es mir unmöglich machen die Mission abzuschließen, da sie nicht nach einer Minute wieder abfliegen und die Mission so nicht abschließbar ist.“
**Befund zu 2 (tools/kennwerte.js, v524 vor dem Umbau gegen v589):** Das Spielerschiff wendet heute rund viermal langsamer: Apollo 974 → 229 Grad je Sekunde, Valkyrie 974 → 210, Hercules 802 → 183, Athena 802 → 163. Ursache: seit v525 nimmt das Spielerschiff die Wendigkeit aus dem Datenblatt (`sheetPlayer`), vorher hatte es einen eigenen, viel höheren Wert. Noch nicht behoben.

10. Werkzeug (18.12., 14:36): „Die Prüfung ob sich Missionen immer beenden lassen funktioniert also auch nicht.“ Befund dazu: Das Hängen von M7/M8 bei untätigem Spieler (nur der Spieler scannt) stand seit v585 in meinen Notizen, wurde aber weder Silvio gesagt noch behoben. Die Prüfung muss einen Lauf haben, in dem der Spieler kämpft, aber nicht alles scannt, und „endet nie“ immer als Fehler melden.

Noch nichts untersucht oder gebaut.

## F215 — FS1 Runde 3 neu gebaut (M10 bis M15), v588/v589, 17.12.2026, Urteil offen

Grundlage `/mnt/project-files/umbau/neubau/Runde3-Entwurf.md`, Fragen 1–9 von Silvio entschieden (17.12. 20:20). Alte Missionen 10–17 entfernt, alle späteren um 2 gerückt (`CYCLES`, `fieldsim.js`, `wpnsim.js`, Dante ab 59, TAG-C ab 65).

**Neu, global:**
- `dockTow:'N1'` (+ `dockTowVk`): ein Schiff mit `dockHold` schleppt sein Ziel nach dem Andocken zum Knoten, beide springen zusammen (`tickTow`). Die Kaperungssperre bleibt beim Schleppen (15 % Hülle).
- `disarmOpen`: ein offener Auftrag auf ein weiteres Subsystem eines zu lähmenden Schiffs (Disarm) ist auch Arbeit für unsere Jäger, nach dem Triebwerk (vorher blieb M11 ohne Spieler stehen; löst auch den alten M8-Fund „A1 nur Triebwerk aus“).
- Kaperungssperre gilt nur gegen unser Feuer: eine dritte feindliche Fraktion (feud) darf das Schiff zerstören (M10: Taranis gegen Ramses).
- Auslöser `wegEnde` (are-waypoints-done), `befehl` an mehrere Kennungen mit `+`, `feldFrei` mit `ohneKisten`, `navProof` erreicht Großkampfschiffe, Missionsfeld `start` (Spielerstart).
- Abgleich-Werkzeug: Absturz bei fehlendem Schiff behoben; Disable-Aufträge mit `engines+weapons` nimmt der Spieler-Nachbau ganz.

**Gemessen (Nachbau):**
- M10: Kaperung klappt (Spieler legt nach 25 s lahm: Elysium kapert bei 43 s); Abgleich: 1 von 3 Auftragsläufen grün, 2x zerstört die Taranis die Ramses vorher. Untätiger Spieler: Ramses fällt (Fehlschlag), Mission endet nicht, solange Shivaner im Feld sind.
- M11: Flügelmänner legen die Taranis in 6–11 s lahm und entwaffnen sie. Halkins kommt am Knoten (Original), braucht ~55 s bis zur Taranis, Schleppen ~2 Min; Mission 4:45. Starker Spieler (1 Abschuss/2–3 s) gewinnt, mittlerer (1/4 s) verliert die Halkins. **ENTSCHIEDEN 17.12. (Karte, Silvio): Halkins springt neben der Taranis ein (nächster Bau, gebündelt mit den übrigen Runde-3-Fragen).**
- M12: `beamMul` gibt es seit GRUNDREGELN 3 nicht mehr; die Lucifer braucht mit Blattwerten 7,5 Min, bis alle sechs Ziele weg sind (Ptolemy springt nach ~33 s ab). **ENTSCHIEDEN 17.12. (Karte, Silvio): auf etwa 3 Min kürzen (Ziele kommen angeschlagen, Ablauf und Knöpfe gleich), nächster Bau.**
- M13: Transporter ~2:50 bis zum Treffpunkt, Pinnacle ~4:30 bis zu ihrem Absprung, Mission ~8 Min (Frage 10). Die drei Konvoi-Spuren liegen 25 Raster übereinander statt auf einer Linie. **ENTSCHIEDEN 17.12. (Karte, Silvio): auf etwa 3 bis 4 Min kürzen (Konvoi und Pinnacle überlappen, kürzere Wege; Schiffe und Knöpfe wie Original), nächster Bau.**
- M14: untätiger Spieler gewinnt voll in ~38 s (Ravage, Delta, Flügelmänner räumen ab); Selbstzerstörung unter 8 % geprüft (8 s später, Ravage springt ab, Ende). **ENTSCHIEDEN 17.12. (Karte, Silvio): mehr Angreifer nahe der Asimov, untätiger Spieler höchstens Teilerfolg, nächster Bau.**
- M15: starker Spieler ~70 s; untätiger Spieler: Flügelmänner fallen, die Shivaner kreisen um ihn, Mission endet erst mit Spielerende.
- warpsim 4–15: dieselben Fundarten wie v587 (Andockschiffe beschleunigen nach dem Einsprung, Stopps beim Absprung), keine neue Art.

**v589 (17.12.2026, Silvios vier Karten):** M11 Halkins springt neben der Taranis ein (x 330/y 300 statt am Knoten), Mission gemessen ~4:10 statt 4:45. M12: Ziele der Lucifer kommen angeschlagen (Station/Orion 30 %, Taranis 40 %, Halkins/Faustus 50 %), Ende gemessen 3:02. M13: Konvoi startet 100 Raster weiter rechts, Treffpunkt 100 Raster früher, Pinnacle 3 s nach Iota, fährt nur bis x 460, Transporter fliegen 5 s nach ihr weiter; Ende gemessen 2:51 (untätig, ein Iota verloren = Teilerfolg; starker Spieler alle drei durch). M14: neue Gegner XB (3 Shaitan auf die Asimov, s 16), XF (4 Scorpion auf Spieler/Flügelmänner, s 18), XB2 (2 Shaitan auf Spomer/Stull/Asimov, 2 s nach dem Transporter); Asimov verloren nach der Evakuierung = Teilerfolg (wie M5 Plato). Gemessen: untätig 5x Fehlschlag/1x Teilerfolg, starker Spieler Erfolg (~35 s). Abgleich-Restmeldungen: M11 Fehltext Halkins (wie v588), M12 Hinweisknopf 'Hold out!' nie grün (Hinweis, kein Auftrag), M13 Befehle an '+'-Gruppen 'nie im Feld' (Werkzeug liest '+' bei befehl nicht) und Iota-Knopf im Werkzeug-Auftragslauf nur Teilerfolg.

## F214 — Silvios Test von v585, 17.12.2026, v586 gebaut, Urteil offen

Silvios Worte:
- „M5: Plato wird wie gewünscht zerstört. Escape Pod fliegt aber über den Sprungknoten hinaus statt darin raus zu warpen.“
- „M6: Hat ein außerordentlich gutes Balancing. […] Allerdings würde ich mir wünschen, dass die Asteroiden etwas größer gezeichnet werden, denn sie sind schon etwas arg klein. Doppelt so groß?“
- „M7: […] Leider wird der Spieler nicht lang genug gejagt, wenn die Shivaner die Jagd eröffnen, weshalb der Call in Support-Knopf nicht viel Sinn macht. Wollen wir den Spieler wieder eine Minute lang gejagt werden lassen?“ (Claude: ja)
- „M8: Leider viel zu große Gegenwehr, sodass der Spieler alle verbleibenden Leben hier verlieren wird. […] der ML-16 [kann] nichts gegen Shivanische Schilde ausrichten […]. Mein Rat […] wäre hier einen Kreuzer hinzuzufügen, der die Jäger und das Feuer der Frachter auf sich lenkt.“
- „M9: Beim ersten mal Laden der Mission hat es sehr lange gedauert bis Frachter, Station und Container angezeigt wurde. Zudem fliegen die Frachter extrem dicht beieinander.“
- „M9: Die Theta-Frachter haben doch auch Geschütze. Es wäre sinnvoll, wenn sie sich auch wehren würden.“

Gebaut in v586:
- M5: Kapsel H1 fährt mit `cross` + `toNode:'N1'` (Kapseln sind Typ container, `bef` greift dort nicht) und springt im Knoten ab.
- Asteroiden global doppelt so groß: `AST_R` 32 statt 16 (Zeichnung, Trefferbox, Rammen), Explosion mit.
- M7: Mission endet erst, wenn die Jagd (ab Arjuna 1) 60 s lief UND der Auftrag erledigt ist (`done`/`hunted`/`over`); die Arjuna-Wellen laufen bis dahin weiter. Nachbau: Jagd 30–92 s.
- M8: eigener Kreuzer GTC Leviathan (CR, `stay`, jagt A2+A1). Fenris starb im Nachbau nach 30 s am Frachterfeuer, Leviathan hält durch. Scorpions E1 fallen jetzt in ~10 s statt >30 s. Frachterfeuer trifft den Spieler weiter, wenn er direkt danebensteht.
- M9: Ladebalken gibt erst auf, wenn 30 s nichts mehr geladen wurde (vorher nach 30 s insgesamt; beim ersten Laden ohne Zwischenspeicher reichte das nicht). Frachter auseinandergezogen (versetzt, ~25 Raster Abstand).
- Global: eigene Frachter/Transporter aus der Missionszeile bekamen ihre Geschütze nie (`gunT` fehlte) und schossen nie; `allyFire` richtet sie jetzt ein. M9: weil die Thetas jetzt mitkämpfen, waren die vier Schlusswellen zu früh weg -> SH5–SH18.

Nachtrag v587 (17.12.2026), Silvio zu v586: „M8: Die Mission ist nach wie vor zu schwer, weil der Frachter zum einen den Spieler ständig unter Beschuss nimmt und zum anderen ist die Mission nicht gewinnbar, da die reinwarpenden Shivaner den Frachter unter Beschuss nehmen und zerstören, sobald er entwaffnet und dessen Antriebe zerstört wurden.“
- Karte „Ja, sie greifen die Elysium an“ (nach Messung: Elysium verliert ~10 % Hülle, der Kreuzer erledigt die Shivaner, 5 von 5 Läufen Erfolg): S1–S4 jagen T1+T2, `opfer` entfällt.
- Karte „Frachtergeschütze überall schwächer“ (global): Geschütze und Flak feindlicher Frachter treffen Spieler und unsere Jäger/Bomber mit `frtK` = Balancefaktor desselben Schiffs auf Gegnerseite (Apollo 0,34). Gemessen direkt neben den zwei Asmodeus ohne Jäger: 458 statt 201 Schaden in 20 s.

Nachtrag 17.12.2026 19:01, Silvio zu v587: „Ok, Elysium hat überlebt. Eine Bitte nur für den nächsten bau (nicht jetzt direkt bauen). Die Leviathan braucht einen GTA typischen Namen, der noch nicht vergeben ist“. Vorschlag: GTC Hyperion (in fs1/, str/, fs2/ und den Missionen nicht vergeben). OFFEN, mit dem nächsten Bau.

Nachtrag 17.12.2026 19:06, Silvio: „Noch ein kleiner Fehler in M4: GTT Intelligence feuert auf Rasputin und den feindlichen Omega-Transporter. Trifft zwar nicht, aber macht trotzdem keinen Sinn. Bitte beim nächsten bau mit beheben. Noch nichts bauen.“ Ursache (Vermutung): seit v586 feuern eigene Transporter (gunT), und die Zielwahl der Geschütze (`gunTarget`, mine) prüft `escortSpares` nicht. OFFEN, mit dem nächsten Bau.

Nachtrag 17.12.2026 19:11, Silvio: „In M6 kann der Spieler zum Missionsstart ruhig etwas näher an der Galatea spawnen. Auch für den nächsten Bau“. OFFEN, mit dem nächsten Bau.

Nachtrag 17.12.2026 19:13, Silvio: „In M7 fehlt der Hold Out Button. Auch für den nächsten Bau“. Vorlage: `hinweis` „Hold out!“ mit `zu:'*'` wie in der alten M14 (30_waves.js, `da L1`); in M7 ab Arjuna 1, bis die Jagd vorbei ist. OFFEN, mit dem nächsten Bau.

Nachtrag 17.12.2026 19:16, Silvio: „M9: Das könnte auch was Generelles sein, aber wenn Frachter bereits einen blauen Protect Rahmen haben, dann müssen daran angedockte Frachtcontainer nicht zusätzlich auch einen haben. Für den nächsten Bau.“ Vorhaben: global – Fracht (`ride`) zeichnet keinen Auftragsrahmen, wenn ihr Träger denselben Auftrag trägt. OFFEN, mit dem nächsten Bau.

Nachtrag 17.12.2026 19:20, Silvio: „M9: Noch eine Bitte. Irgendwann warpen die Shivaner nur noch vor dem Konvoi ein, weshalb die Kiste des ersten Konvois so gut wie keine Chance hat anzukommen.“ Ursache: SH1–SH18 springen alle bei T2 mit `atBack:-83` ein (vor dem Konvoi). Vorhaben: Einsprungstellen wechseln (hinter, neben, vor; bei verschiedenen Frachtern). OFFEN, mit dem nächsten Bau.


**v588 (17.12.2026): alle sechs Nachträge gebaut** — M8-Kreuzer heißt GTC Hyperion; eigene Geschütze schonen Schiffe, die gekapert oder nur lahmgelegt werden sollen (`gunsSpare`, global, M4 Intelligence); M6 Startpunkt näher an der Galatea (Missionsfeld `start`); M7 Knopf „Hold out!“ ab AJ1 bis die Jagd vorbei ist (neue Wirkung `hinweisAus`); angedockte Fracht ohne eigenen Rahmen, wenn ihr Träger dieselbe Marke trägt (global, `drawMissionMark`); M9 Zusatzwellen SH1–SH18 wechseln hinter, neben und vor dem Konvoi. Urteil offen.

## F213 — FS1 Runde 2 neu gebaut (M6 bis M9), v585, 17.12.2026, Urteil offen

Entwurf und alle Entscheidungen: `/mnt/project-files/umbau/neubau/Runde2-Entwurf.md` (Silvio, 17.12.2026: „dann darf Opus bauen. Go“). Alte M10 „Betrayal“ bleibt stehen, die Nummern werden in Runde 3 entschieden.

- **M6** (Faktor 0,34): Galatea fährt zum Knoten, 160 Felsen, Startkreise frei (`rockFree`), Indra in Wellen zu zwei Shaitan ab 5 s, bis sie springt (14 Wellen). Nachbau: untätiger Spieler Teilerfolg (Felsen bringen sie unter 50 %), wer Felsen schießt (`ROCKS=2`), Erfolg.
- **M7** (Faktor 0,19): 12 Container, 4 Wächter (ohne Schild wie im Original), nach 8 Scans platzen genau diese 8 nacheinander (`kette`), die 4 übrigen heißen R1–R4 (`umbenennen`) und sind der Hauptauftrag; Ende erst, wenn die Falle (Arjuna) zugeschnappt ist. Taranis unverwundbar (`unhurt`), sie kam vorher weit rechts von ihrem Platz ins Feld (Haltestelle eines Kreuzers schob sie hinaus) – Schiffe mit Missionsbefehl behalten jetzt ihr x. Werkzeug: untätiger Spieler endet nie (nur der Spieler scannt, Regel 13.12.), Knopf „Call support“ wird nie grün (Hinweisknopf).
- **M8** (kein Original, `abgleich:{ohne:true}`): zwei Asmodeus, A1 trägt im zweiten Container die Prototypen; beschossen fliehen beide mit einem Viertel Tempo nach rechts (`vk`), keine Uhr mehr. Bonus „Destroy the other freighter“. Fluchtpunkt x 700: bei 790 drehte der Randschutz sie vorher ab, sie kam nie an und die Mission hing. Untätiger Spieler: die Flügelmänner sterben, bevor sie einen Frachter treffen, niemand flieht, die Mission endet nicht (nur der Spieler scannt). **Befund:** die Flügelmänner sterben in 5–10 s am Feuer der Asmodeus (ohne Frachterfeuer nach ~20 s an den Scorpions). Noch nicht mit Silvio besprochen.
- **M9** (Faktor 0,10, Originalstärke): Konvoi in voller Fahrt, Verrat von Pi und Mu nach Omicrons Warnung (~108 s), Konvoi springt ~145 s. Danach zusätzliche Shivanerwellen SH1–SH4 (Leerlauf-Regel). Nachbau: sehr starker Spieler Teilerfolg, mittlerer Spieler (alle 4 s ein Abschuss) Fehlschlag.
- **Globale Regel (Silvio, Karte 17.12.2026, „Jägerwaffen anteilig wie Bomben“):** foeK gilt jetzt für alle feindlichen Waffen gegen unsere Schiffe größer als Bomber (`08_sheet_apply.js`). Messung M1–M5: gleiche Ergebnisse, nur in M5 hielt die Plato beim untätigen Spieler öfter durch. Silvio: „Die Plato muss ja sterben, also wie wäre es mit einer zusätzlichen Bomberstaffel?“ → M5 Bomberwellen U8–U15 zu drei Shaitan, bis sie fällt (Hauptknopf damit nie grün, als gewollt markiert mit Silvios Satz; Nachbau: stirbt in fast allen Läufen; in einem Lauf blieb die Mission offen, weil die Taurus lebte und die Plato ohne Navigation im Knoten stand – alter Fall aus v573).
- `warpsim` 6–9: M8 T1 „stop“ (schon in v584), M9 Andromeda „stop“ beim Absprung am Missionsende (Art F132). `fieldsim`: Szenarien von M6–M9 auf die neuen Missionen umgeschrieben; „fs2Blue“ (M6) war schon in v584 rot.

## F200 — FS2 Runde 2 (M61 bis M66), v522, 14.12.2026, Urteil offen

Nach `fs2/Runde2-Entwurf.md`. Alte Missionen 61 bis 66 (Shivaner-Zyklus) sind ersetzt; der Shivaner-Zyklus beginnt jetzt bei 67 (`CYCLES`, `shipsim` liest die Grenze jetzt aus `CYCLES`). Die Missionen laufen im NTF-Zyklus (`fac:'ntf'`, Gegner tragen `fac:'shivan'` je Einheit).

**Nebel:** schwere Strahlen (nur diese) finden jetzt Großkampfschiffe ohne Aufschaltung (`gasLargeSight`, `50_combat.js`, in `beamTargets` für beide Seiten). Jäger-Strahlen bleiben blind.

**Neu im Code:** Zähler `heil` (lebt noch oder ist heil gesprungen, `countSafe`); Auslöser `allyNahe` (Schiff oder Spieler nahe an einer Kennung, Fracht ausgenommen); Wirkungen `fokus` (`'id:Liste'`, Geschütze an neue Ziele binden), `rammen` (`'id:Tempo'`, Rammkurs eines Gegners, ohne Triebwerke geht es nicht), `schonen` (unsere Schiffe lassen sie in Ruhe), `freigeben` löscht jetzt auch `spare`; Feindzweig von `put` reicht `beamMul` und `subMul` weiter; Verbündeter `colossus_story` (Colossus ohne 60-s-Uhr, bleibt) und `ter_enif` (Enif-Station).

**Annahmen (mit Silvio nicht besprochen):**
- M62: heißt „Painting Madness" (Silvio). Khenmu und Heisenberg kommen mit 85 % und 80 % Hülle (Entwurf sagt nur „beschädigt"). Ravana: Hülle 15-fach, Strahlen 3-fach, Untergrenze nicht gebaut (wie vereinbart zuerst messen). Ihre Geschütze liegen erst auf der Delacroix, dann auf der Champion, danach frei.
- M64: Mannheim und Calypso docken nicht an die Station an (das Modell hat keine Andockpunkte), sie liegen daneben und springen nach 30 s bzw. 60 s ab. Fluchtkapseln starten aus der Station bei unter 20 % Hülle, solange die Colossus fehlt; sie haben keinen eigenen Auftrag.
- M65: Der Konvoi springt im Capella-Knoten ab (Gasschürfer und Triton haben keine Andockpunkte, also keine Hauler und kein Ablösen des Containers). Die Colossus kommt oben ins Feld, wenn der Konvoi durch ist; 5 s später endet die Mission. Die Sentry Guns liegen unsichtbar im Feld und erwachen, wenn ein eigenes Schiff nahe kommt; beim Missionsende werden die übrigen Kulisse.
- M66: Majestic und Refute schweigen, bis sie getroffen werden; Rampart und Bomber schonen sie bis zum Fall des Jägergeleits und wieder unter 28 % Hülle (`schonen`). Repulse kommt, wenn beide unter 30 % sind; die Colossus 15 s später, 3 s danach rammt die Repulse sie (ohne Triebwerke nicht).

**Gemessen** (`fieldsim`, je realistischer und untätiger Spieler): alle sechs enden im Nachbau, außer wenn der untätige Spieler nichts tut (M61 bis M64 enden auch dann; M63 und M66 warten dann auf den Spieler, weil die Ravana bzw. die Kreuzer nur er erledigen kann). M65: auch der untätige Spieler bringt den Konvoi durch (Hülle dann zwischen 55 und 80 %), ein Verlust war im Nachbau nicht zu erzwingen. `warpsim` 61 bis 66: nur die bekannten „stop"-Meldungen (F132).
**Nicht im echten Spiel angesehen:** Colossus am oberen Rand, Beams im Nebel, Sprungknoten Capella.

## F148 — Besprechung vor der Mission und Auftragsknöpfe in der Leiste (v365, 25.11.2026)

Angestoßen von Deathblack Shiv im Forum (25.11.2026): die Missionsziele vor
dem Einsprung nennen, vor dem Start eine Taste oder einen Klick verlangen,
und bei neuen Zielen eine Meldung geben. Silvio dazu: „I had that before and
wasn't too happy with it, because the screen got clustered with objectives,
but I see to it, because, yes, without looking at the pause screen it's hard
to understand the real goal."

**Das lange Gespräch dazu, mit allem, was dabei verworfen wurde:**

- Verworfen: eine verschwindende Textzeile bei neuen Zielen — „Was, wenn der
  Spieler gerade nicht auf die neu aufkommenden Befehle achten kann? Ich
  suche eine Lösung, die alle Eventualitäten abdeckt, ohne das Spielfeld mit
  Texteinblendungen zuzukleistern, denn das war überhaupt erst der Grund,
  weshalb wir uns von diesen Einblendungen verabschiedet hatten."
- Verworfen: pulsender Auftragsrahmen, der beim Anvisieren verstummt —
  „wenn man das Schiff beim Durchschalten ausversehen anvisiert hatte,
  verliert sich der Hinweis, dass ein neues Ziel da ist."
- Verworfen: Pausebildschirm als Quittung mit Markierung am Pause-Knopf.
- Verworfen: alles Neue nur als Bonus zu bauen und die Mission bei einer
  echten Lagewende anzuhalten — „Das ist auch nicht die Lösung."
- Verworfen: drei farbige Marken ohne Worte — „woher weiß der Spieler dann
  was zerstört werden muss oder was beschützt werden muss? Das ist unnötig
  fummelig für ein Spiel das sich so schnell spielt wie FS3."

**Silvios Lösung (25.11.2026, mit bearbeitetem Bildschirmfoto der Leiste):**
Hülle/Schilde/Energie, Leben, PRIMARY und SECONDARY werden gestaucht; der
darunter frei werdende Streifen trägt die Aufträge. „Also würde ich
vorschlagen, jeden Befehl zu einem Button mit entsprechender Optik zu
machen, den der Spieler sogar anklicken kann und dann automatisch das
betreffende Ziel und ggf. Subsystem anvisiert. Wenn zum Beispiel mehrere
Escape Pods beschützt werden müssen, könnte dastehen ‚Protect Escape Pods
(1/4)' und sobald alle entkommen sind, also 4/4 erreicht sind, blinkt der
Text grün (für voller Erfolg), bei 1, 2 oder 3 von 4 gelb (für Teilerfolg)
oder wenn alle verloren gegangen sind rot (für Objective verfehlt)."

**v369 (Silvio, 26.11.2026):** Ein Auftragsknopf ist nur so breit, wie sein
eigener Text ihn braucht, und wird nicht über den ganzen Streifen gezogen.
Dazu trägt jeder einen deutlich sichtbaren, langsam schwellenden Leuchtring
(„damit er nicht zu leicht übersehen wird"); die Knöpfe schwellen leicht
versetzt, damit sie nicht im Gleichtakt pochen. Passen sie zusammen nicht in
den Streifen, teilen sie ihn nach Textlänge auf.

**Weitere Festlegungen aus demselben Gespräch:**

- **Besprechungstexte beschreiben unsere Mission, nicht die Vorlage** — „weil
  wir schon starke Anpassungen vorgenommen haben." Jeder Satz wird an den
  Einheiten und Ereignissen der Mission nachgelesen, bevor er geschrieben
  wird. Der erste Text für M28 (v365/v366) behauptete zweierlei Falsches
  und musste in v367 ersetzt werden (Silvio, 26.11.2026): „Die Escape Pods
  kommen aus der Station, nicht aus der Faustus und die Hope springt nie
  weg, sondern bleibt bei Missionsabschluss im Feld."
**Wie ein Besprechungstext geschrieben wird** (Silvio, 26.11.2026, nach drei
verworfenen Fassungen für M28 — „Wenn ich jeden Text 3 mal korrigieren muss,
bevor er endlich mal halbwegs stimmt, release ich FS3 auch in 5 Jahren
nicht"):

1. **Drei, vier kurze Sätze, nicht mehr.**
2. **Was passiert und was auf dem Spiel steht. Sonst nichts.**
3. **Keine Positionen, keine Richtungen, keine Zeitangaben, keine Mechanik** —
   „The Hope comes in across the field" wurde genau dafür verworfen: „Den
   Spieler interessiert es nicht wo die Hope auftaucht, nur dass sie
   irgendwann auftaucht."
4. **Ein Schiff wird nur genannt, wenn der Spieler mit ihm etwas tun muss.**
5. **Sachsprache wie in einem Einsatzbefehl, keine Umschreibungen** —
   „Freespace ist immer noch eine militärische Simulation, also sollte FS3
   nicht anfangen blumige Umschreibungen zu nutzen." „burning down" wurde
   dafür verworfen, richtig ist „is attacking".
6. **Mehrzahl beachten:** „evacuating by Escape Pods", nicht „by escape pod".

**Jeder Besprechungstext wird Silvio erst im Chat gezeigt und dort
abgenommen, bevor er in einen Bau wandert.** Eine Textkorrektur darf keinen
Bauzyklus kosten.

- **Kein Komma vor „and"** in englischen Texten (Silvio, 26.11.2026: „vor
  einem ‚and' steht kein Komma in der normalen Rechtschreibung also lass
  den Blödsinn"). Gilt für alles Englische: Besprechungen, Aufträge,
  Protokollzeilen und die Kommentare im Code.
- **Die Beschriftungen der Knöpfe bleiben kurz** (Silvios Wahl B gegen
  schrumpfende Schrift): „Die Texte immer kurz halten."
- **Während der Besprechung läuft die Missionsuhr nicht.**
- **Bonusziele, die erst im Gefecht entstehen, stehen nicht in der
  Besprechung** — sie erscheinen in dem Moment, in dem ihr Auslöser greift.
- **Noch zu tun:** alle bisherigen Missionen durchgehen, damit die Knöpfe
  überall richtig stehen und wirken, und jeder Mission ihren
  Besprechungstext geben. Silvio: „Wir werden auch nochmal alle bisherigen
  Missionen durchgehen müssen."

**Gebaut in v365, zuerst nur an M28** als härtester Fall (vier
Rettungskapseln, also ein Ziel mit Zähler und allen drei Farben).

**v366:** Die Besprechung wird über einen Knopf mit der Aufschrift ACCEPT
verlassen, nicht über eine blaue Textzeile (Silvio, 25.11.2026: „mach
bitte einen Button und nicht einfach nur einen blauen Text. Der Button
sollte Accept als Text haben, mehr nicht"). Ein Klick daneben wird wie
bei jedem anderen Fenster geschluckt; Eingabe und Leertaste wirken wie
der Knopf.

## F152 — M25: eine Sonne liegt vor Vasuda Prime (gemeldet 27.11.2026, offen)

Silvio, 27.11.2026, mit Bildschirmfoto: „Die Lucifer schießt dort auf Vasuda
Prime, aber aus irgend einem Grund ist es möglich, dass eine Sonne davor
liegt was natürlich nicht passieren darf."

Auf dem Bild steht die Sonne rechts unten **vor** dem Planeten, der
Bombardementstrahl der Lucifer läuft über sie hinweg.

**Ursache (v380 nachgewiesen):** `placePlanet` sortierte alle Himmelskörper
nach Größe, und gezeichnet wird in dieser Reihenfolge — eine Sonne, die
breiter ist als der Planet, landete damit **vor** ihm. Ihr Platz wird
ohnehin gewürfelt und kann den des Planeten treffen.

**Gebaut (v380):** Der Planet, den eine Mission setzt, ist das Motiv der
Szene. Er wird jetzt **als Letztes gezeichnet**, also vor allem anderen am
Himmel, und eine Sonne, die seine Scheibe überdeckt, wird auf die
gegenüberliegende Seite gesetzt. Das Licht folgt ihr von selbst. Eine Sonne,
die ihn gar nicht berührt, bleibt unangetastet.

## F153 — Aufträge werden nicht gezählt oder geben keine farbige Rückmeldung (gemeldet 27.11.2026, offen)

Silvio, 27.11.2026: „Hier und da kommt es noch vor, dass Ziele einfach nicht
gezählt werden oder einfach nur keine farbige Rückmeldung geben ob sie nun
erreicht oder verfehlt wurden."

Keine Mission genannt. **Zwei Ursachen sind im Code nachgewiesen, eine
dritte ist eine Vermutung:**

1. **Nicht gezählt, weil kein Zähler da ist.** Diese Aufträge nennen eine
   Gruppe, zeigen aber keinen Stand: M2 `Vasudan fighters` (E1+E2+E3+E4+S1),
   M3 `Fighters` (E1+E2+E3), M5 `Destroy 1 fighter` (S0+S1+X1), M15
   `Fighters` (L1+L2). Alle vorhandenen Zähler gehen dagegen auf — geprüft,
   keiner verlangt mehr Kennungen, als die Mission hat.
2. **Keine Farbe, weil der Abzug alles abräumt.** Nachgewiesen an F150: wenn
   ein Auftrag bis zum Missionsende kein Ergebnis bekommen hat, setzt
   `abzug` sein Ereignis auf „erledigt" (`for(const x of EV) x.done = true`)
   und der Auftrag bleibt für immer offen — also ohne Grün oder Rot. Das
   trifft jeden Auftrag, dessen Ergebnis an einem Ereignis hängt, das nicht
   mehr eintritt.
3. **Vermutung:** M7s drei Geschütztürme tragen eine einzige Kennung, ein
   Zähler könnte dort höchstens 1 ergeben (F149, Runde 2). Deshalb steht
   dort keiner — das kann wie ein fehlender Zähler aussehen.

**Gebaut (v380), beides:**

- **Kein Auftrag endet mehr farblos.** Beim Abzug bekommt jeder noch offene
  Auftrag sein Ergebnis (`mlogCloseOpen`, aufgerufen **vor** dem Abräumen
  der Ereignisse): hat er einen Zähler, entscheidet der — alle grün, einige
  gelb, keiner rot. Sonst entscheidet die Auftragsmarke des Ziels: ein zu
  beschützendes Schiff muss noch stehen oder heil draußen sein, ein zu
  zerstörendes weg, ein lahmzulegendes sein Subsystem verloren haben.
- **Zähler, die Schiffe zählen statt Kennungen** (`abschuss`,
  `countShipsDown`). Die vier Gruppenaufträge nennen Staffeln: M2 sind
  dreizehn Jäger in fünf Staffeln, M3 sieben, M15 sieben. Ein Zähler über
  Kennungen hätte „0/5" gezeigt, während zehn Jäger schon abgeschossen
  waren. Grundlage ist `EV_PLAN`, die Sollstärke jeder Kennung aus der
  Missionsliste; eine Kennung, die noch nicht eingesprungen ist, zählt
  nichts. M5s Bonus („eine von vier Unbekannten abschießen") passt damit
  genau zu seinem Auslöser `anzahlUnter`.

**Geprüft:** zwei neue Szenarien („F152 v380", „F153 v380"), gegen v379
gestellt beide rot; dazu die Szenarien von M2, M3, M5, M15 und M25 und alle
Auftragsszenarien aus F148 bis F151, alle grün.

## F151 — Auftragsknöpfe tragen die Farbe ihres Auftrags, Texte gekürzt (v379, 26.11.2026, Urteil offen)

Silvio, 26.11.2026, zu abgeschnittenen Knopftexten („Die sind zu lang"):
„Protection-Orders haben einen blauen Rahmen um die zu beschützenden
Schiffe. Disabling-Orders einen gelben. Destruction-Orders einen roten.
Vielleicht sollten wir die Buttons genauso zeichnen? Dann weiß man, dass
etwas zu beschützen, zerstören oder lahmzulegen ist."

**So gebaut:** Die Farbe des Knopfes kommt aus **derselben Stelle wie die
Klammern am Schiff** (`missionMark` und `MARK_COL` in `72_target.js`), nicht
aus einer zweiten Liste — Knopf und Klammer können also nicht auseinander
laufen. Ein Ziel ohne eigene Auftragsmarke bekommt die Farbe seiner Seite:
Gegner rot, eigene blau.

**Stärke:** Silvio hat drei Abstufungen im Bild gesehen. Zu dezent war der
dünne Rahmen allein, zu extrem die voll ausgefüllte Farbfläche mit farbiger
Schrift. Genommen: Rahmen 1,6 Punkt in der Auftragsfarbe, ein leichter
Farbschleier über der Fläche (`OBJ_COL_WASH` 0,10), **Schrift bleibt weiß**.
Ein erledigter Auftrag behält Grün oder Rot seines Ergebnisses.

**Texte gekürzt,** weil die Farbe das Verb trägt: aus „Protect the Halkins"
wird `Halkins`, aus „Disable the Taranis" `Taranis engines`. Betroffen sind
**M1 bis M15**. Vorher wurden in M15 drei Knöpfe nebeneinander abgeschnitten
(sie brauchten 423 Punkte, die Leiste gibt 371 her).

**Ausnahme Scannen:** Ein Scan ist keiner der drei Aufträge, und Rot hieße
dort „zerstören". Solche Aufträge behalten ihr Verb („Scan cargo") und
schalten die Farbe mit `col:'none'` bzw. `zielCol:'none'` ab (F89: ein
Scanziel bekommt auch am Schiff keinen Auftragsrahmen).

**Geprüft:** `./checks.sh --fast` grün (dabei fiel `hudsim` zuerst aus, weil
neue Funktionen in seiner Namensliste fehlten — sie stehen jetzt drin), zwei
neue Szenarien („F151 v379 M11", „F151 v379 M15"), gegen v374 gestellt beide
rot. Eines davon prüft auch, dass **kein Knopftext mehr abgeschnitten** wird.

## F150 — M15: die Nelson fuhr nach rechts aus dem Feld, ihr Auftrag wurde nie grün (v374, 26.11.2026)

Silvio, 26.11.2026: „Die GTFR Nelson fliegt in M15 nach rechts aus dem
Spielfeld. Ob mit Warp oder nicht, konnte ich nicht sehen, aber mir schien
ihr Beschützerauftrag wurde nie grün, wenn sie entkam. Es macht aber auch
keinen Sinn, dass sie das einzige Schiff ist, welches nach rechts entkommen
will. Sinnvoller für diese Mission wäre es, wenn alle Iota-Transporter nach
und nach abfliegen und die Nelson mit der Pinnacle rauswarpt, oder?"

**Ursache, im Spiel nachgemessen** (`fieldsim`, M15): Die Nelson fuhr mit
`cross:0.15` quer über das Feld und brauchte **39 Sekunden**, bis sie den
rechten Weltrand wirklich hinter sich hatte — erst dort wird `EV_LEFT`
gesetzt und erst dann kann ihr `verlaesst`-Ereignis feuern. Die Mission war
vorher zu Ende: `abzug` setzt **alle** noch offenen Ereignisse auf
„erledigt" (`for(const x of EV) x.done = true`), also auch ihr `nebenOk`.
Ihr Auftrag blieb damit für immer offen. Gemessen: Abzug bei Schritt 3702,
Weltrand erst bei 3887.

**Gebaut (v374):** Die Nelson fährt nicht mehr quer, sie steht bei den
Transportern und **springt am Missionsende mit der Pinnacle ab** (Wirkung
`raus` auf N1 und P1). Ihr `verlaesst` feuert damit sofort beim Absprung,
drei Sekunden vor dem Abzug. Die drei Transporter fliegen schon vorher
nacheinander ab: sie docken an der Pinnacle an (`dockHold`, Aufschrift
TRANSFER) und springen danach einzeln weg — daran ist nichts geändert.

## Eigenheiten der Missionsstränge (Silvio, v234)

Zu beachten beim Nachbau der FS1-, ST:R- und FS2-Missionen. **Die
Missionsdateien dienen nur zur Orientierung** — keine 1:1-Übersetzung, kein
Funk.

**Silvios Worte:**

> Wir brauchen für jeden Arc vermutlich eigene Waffen. Für den Random Arc
> kommen weitere hinzu wie jetzt schon die Dante und die Sidhe.
>
> Im FS1-Arc gibt es anfangs keine Schilde für Jäger und Bomber. Details dazu
> sollten sich in den Missionsfiles finden.
>
> In FS2 in der zweiten Mission versteckt sich die Iceni innerhalb der
> Boadicea. Die Boadicea fällt durch Beschuss langsam auseinander, wodurch
> die Iceni zum Vorschein kommt und dann flieht.
>
> Aufgrund der Anforderung von 100 Missionen insgesamt müssen wir manche ggf.
> aufteilen. Ich hoffe, dass du kreativ genug bist, mir dabei helfen zu
> können ohne Missionen zu bauen, die bei Fehlschlägen oder anderen
> Ereignissen, dann nie mehr enden können.

**In den Dateien nachgelesen, Stand v234:**

| Eigenheit | Befund in den Dateien |
|---|---|
| Waffen je Strang | Die Missionsdateien nennen die Bewaffnung jedes Schiffes selbst (`+Primary Banks:`). FS1: „ML-16 Laser", „Vasudan Light Laser". FS2: „Subach HL-7". Die Waffenliste eines Strangs ist also **aus den Missionen ablesbar** — eine `weapons.tbl` ist dafür nicht nötig. |
| keine Schilde (FS1) | `no-shields` steht pro Schiff, nicht pro Mission, und **durchgehend** — nicht nur anfangs: SM1-01 19 Schiffe, SM1-07 40, SM2-01 13, SM3-08 2, SM3-09 23. Es nimmt ab, verschwindet aber nie. Welche Klassen betroffen sind, ist noch nicht ausgewertet. |
| Iceni in der Boadicea | Steht in `fs2/SM1-02.fs2` — die einzige FS2-Datei, in der „Boadicea" vorkommt. |

**Das Modell der Boadicea** ist einer der acht noch fehlenden Rümpfe.

- Status: eingetragen, noch nicht umgesetzt

### Waffen und Beams je Strang — noch nichts gebaut

**Silvio, v235:** „Wir brauchen für jeden Arc vermutlich eigene Waffen. Für
den Random Arc kommen weitere hinzu wie jetzt schon die Dante und die Sidhe."
— „Für die neuen Waffen braucht es zudem neue Einträge für unsere bisherigen
Waffen." — „Beams existieren in FS1 nur auf der Lucifer. In STR nur auf der
Hades. Hast du das mit berücksichtigt bei den Waffenmounts für die FS1 und
STR-Arks?"

**Antwort: nein, nichts davon ist berücksichtigt.** Es gibt bisher überhaupt
nichts strangabhängiges im Spiel.

- **Waffen** stehen in `PRIMARIES` und der Sekundärliste (`70_ui.js`) als
  **eine** Liste, ohne ein Feld dafür, in welchem Strang eine Waffe
  verfügbar ist. Die bisherigen Einträge brauchen also ein solches Feld, bevor
  strangeigene Waffen dazukommen können — genau Silvios Punkt.
- **Beams — hier hatte ich mich geirrt, und die Berichtigung ist wichtig.**
  Ich hatte Silvio gesagt, eine Regel pro Strang gebe es nicht. **Es gibt
  sie.** `ERA_RULES` (`30_waves.js`) kennt genau das:

  ```js
  fs1: {noBeams:true, shieldWave:9, avengerWave:8, shivanShieldPen:0.25},
  str: {noBeams:true, shieldWave:0},
  fs2: {noBeams:false, shieldWave:0}
  ```

  und `initBeams()` (`50_combat.js:3028`) liest sie:
  `if(eraRule('noBeams') && !e.keepBeams) return;`

  Auch Silvios zweiter Punkt steht schon da: `shieldWave:9` heißt, dass die
  Flotte in FS1 erst ab Welle 9 Schilde hat — „Im FS1-Arc gibt es anfangs
  keine Schilde für Jäger und Bomber."

  **Behoben in v237** (siehe unten). **Drei Lücken, Stand v236:**

  1. **`keepBeams` wird nirgends gesetzt** — nur gelesen. Die Ausnahme für die
     Lucifer steht im Kommentar und in der Bedingung, aber **kein Schiff
     bekommt sie je.** In einer FS1-Welle hätte die Lucifer also keine Beams.
     `grep -rn "keepBeams" src/` gibt genau zwei Treffer, beide in derselben
     Funktion.
  2. **Für ST:R fehlt die Hades-Ausnahme.** `str` hat `noBeams:true` ohne
     jede Ausnahme; Silvio: „In STR nur auf der Hades."
  3. **Die geschriebenen Missionen setzen keine Ära.** `currentEra` steht auf
     `'fs2'` und wird nur im Übungsmodus (`?fs1=`) auf `'fs1'` gesetzt. Alle
     80 Missionen laufen damit als FS2 — die ganze Maschinerie liegt brach.
     Eine Mission braucht also ein Feld für ihren Strang.

**Die Waffentabellen liegen jetzt im Repo:** FSPort in
`fs1/tables/tables/weapons.tbl`, FS2-Retail in
`fs2/tables/weapons_retail.tbl`, dazu die Änderungstabellen von ST:R
(`str/tables/str-shivan-wep.tbm`) und der MediaVPs. Welche Waffe in welchem
Strang vorkommt, lässt sich aber auch direkt aus den Missionsdateien ablesen
(`+Primary Banks:`), was genauer ist als die Tabelle: es sagt, was wirklich
geflogen wird.

- Status: eingetragen, nichts gebaut. Gehört zum Nachbau der Missionen.


### Jumpnodes — Silvio erinnern, wenn es soweit ist

**Silvio, v237:** „Ich frage mich, ob wir die Freespace-typischen Jumpnodes
(runde Gittergrafik im HUD) einfügen sollen? Das sind keine physischen
Objekte, sondern wurden in Freespace immer nur angezeigt, um zu signalisieren
wo die System-Ein- und -aussprungpunkte sind." — **„Einverstanden. Erinnere
mich später bitte nochmal dran, wenn es dann soweit ist."**

Also: **entschieden ja, zurückgestellt.** Reine Anzeige, ein Gitterring im
Feld an den Ein- und Aussprungstellen, kein Modell und kein physisches
Objekt. Dran denken, wenn die ersten Missionen stehen — Silvio hat
ausdrücklich darum gebeten, erinnert zu werden.

### Missionen müssen auf jedem Weg enden können

Silvios Sorge, und sie ist berechtigt: **F13 war genau dieser Fehler.** In M68
saß eine Verlustschranke (`lostMax:0`) auf allen drei Ereignissen, die den
Nachschub abstellen und die Shivaner abziehen. Der Verlust der Setekh sperrte
damit alle drei dauerhaft — der Nachschub hörte nie auf und die Mission hatte
überhaupt kein Ende mehr.

Bei 100 Missionen ist das von Hand nicht mehr zu überblicken. Es braucht eine
Prüfung, die für **jede** Mission nachweist, dass von jedem erreichbaren
Zustand aus ein Ende erreichbar bleibt — auch nach einem Fehlschlag, auch nach
dem Verlust eines Schützlings. Die Prüfung liest `SCRIPT_WAVES` als Daten und
braucht **keinen Browser**, läuft also in Sekunden statt in Stunden.

- Status: vorgeschlagen, Silvios Entscheidung


## F140 — Die Art des Schiffes entscheidet, nicht die Länge (v350, 24.11.2026, Urteil offen)

Silvio nach v349, in seinen Worten:

> Du hast aber gesagt, dass Triton-Frachter von der Änderung im Flugverhalten
> aufgrund ihrer Größe nicht betroffen sind, was so nicht meine Absicht war.
> Diese sind keine Kreuzer oder größer, sondern halt relativ große Frachter.
> Sie sollten sich also ebenfalls wie kleinere Schiffe verhalten, dazu sollten
> ihre Frachtcontainer, ich glaube TRI-TR, und die Mesonenbombe (sie ist dazu
> gedacht von der Triton transportiert werden zu können) wie die kleinen
> Frachtcontainer an den Andockpunkten ihrer Trägerfrachter verhalten. Auch
> betrifft dies Elysium-Transporter und viele andere Schiffe.

> Wenn es soweit ist, machen wir vorher eine Liste mit den Schiffen, die noch
> angepasst werden müssen.

**Was daran falsch ist.** F139 (v349) nimmt als Marke die Länge des kürzesten
Kreuzers (`flyCrLen`, 190 m). Damit fallen gerade die großen Nichtkämpfer
heraus — die Triton mit 310 m fliegt weiter wie ein Großkampfschiff, obwohl
sie ein Frachter ist. Gemeint ist: **Frachter, Transporter, Fracht und
Rettungskapseln verhalten sich wie kleine Schiffe, egal wie lang sie sind**;
erst Kreuzer, Korvetten, Zerstörer, Juggernauts und Installationen nicht.

**Die Liste, die Silvio vor dem Bauen sehen wollte (24.11.2026).** Betroffen
sind vier Arten: Frachter, Transporter, Fracht und Rettungskapseln. Davon
flogen seit v349 schon alle wie kleine Schiffe außer diesen fünf, die wegen
ihrer Länge herausfielen:

| Rumpf | Art | Länge (Tabelle) |
|---|---|---|
| Dis (`frdis`) | Frachter | 317 m |
| Triton (`frtriton`) | Frachter | 313 m |
| TC-Meson, die Mesonenbombe (`fcmeson`) | Fracht | 372 m |
| TC-TRI, der Triton-Container (`fctctri`) | Fracht | 249 m |
| SAC3, shivanischer Container (`fcsac3`) | Fracht | 243 m |

Silvios Vermutung „TRI-TR" war fast richtig: der Container heißt **TC-TRI**
(`tools/pof/buildmodels.py` nennt die Modelldatei `TC-TRI.pof`).

**Silvios Entscheidung dazu (24.11.2026):** Die drei weiteren Nichtkämpfer
kommen mit — die Gas-Miner Anuket, Rahu und Zephyrus (211–347 m), das
Lazarettschiff Hippocrates (420 m) und das Forschungsschiff Imhotep (201 m).
Vorgeschlagen war, sie draußen zu lassen; Silvio: „ja, diese 3 sollen
mitkommen."

**So ist es gebaut (v350).**

- `FLY_KIND` in `src/31_dock.js` nennt die Arten, die wie kleine Schiffe
  fliegen: Jäger, Bomber, Rettungskapseln, Hilfsschiffe, Frachter,
  Transporter, Fracht, Gas-Miner, Lazarett- und Forschungsschiffe. Kreuzer,
  Korvetten, Zerstörer, Juggernauts, Installationen, Geschütztürme und die
  beiden Aufklärer (Charybdis, Setekh) behalten F24/F101.
- **Die Längenmarke bleibt als zweiter Weg hinein**: wer kürzer ist als der
  kürzeste Kreuzer, fliegt weiter wie ein Jäger, auch wenn seine Art nicht in
  `FLY_KIND` steht. Sonst hätte die Charybdis (181 m) verloren, was sie seit
  v349 hat. Silvio hat nach dem Umfang *nach oben* gefragt, nicht nach einer
  Einschränkung.
- **Fracht am Andockpunkt:** Triton, Dis, TC-Meson, TC-TRI und SAC3 hatten in
  `hlp_mounts_final.json` nur alte, von Hand gesetzte Einträge (`dx`/`dy`/
  `ang`) und **keine** Modelldaten (`p`/`hm`) — genau die Falle aus F125. Mit
  `tools/pof/mkdocks.py` aus MVPS 5.0.2 nachgezogen; damit greift für sie der
  gemeinsame Ablauf (`dkSeat`) wie bei den kleinen Containern.
- **Geprüft:** `docksim` hat einen neuen Teil „F140 — who flies like a small
  ship" (zehn Rümpfe müssen mitkommen, sieben nicht, acht dürfen nichts
  verlieren). Gegen v349 gestellt: dort fallen genau die zehn neuen durch.

**Im Spiel ist noch nichts davon zu sehen.** Die Regel greift dort, wo ein
Schiff quer durchs Feld zu einem Sprungknoten zieht (`toNode`, F136), und
keine der abgenommenen Missionen schickt einen Frachter dieser Größe dorthin.
Sichtbar wird es ab M27, und sobald eine Mission die Mesonenbombe oder den
TC-TRI auf einer Triton tragen lässt.

**Offen geblieben:** Der **Anflug beim Andocken** steht weiter bei 30 m
(`DK_FLY_LEN`). Trägt man die Art-Regel dorthin, werden zwei Andock-Prüfungen
rot, und beide zu Recht (die Ma'at fährt über ihren Container, die Elysium
verliert ihr Wenden) — deshalb unverändert, bis Silvio es anders will.

## F139 — Rümpfe kleiner als ein Kreuzer fliegen wie Jäger (v349, 23.11.2026, Urteil offen)

Silvio nach v347:

> Ich würde vorschlagen, dass alle Schiffe kleiner als Kreuzer sich wie Jäger
> im Flug verhalten

und auf die Frage nach dem Umfang:

> Wir müssen eh alle Missionen bzw. alle kleineren Schiffe dafür anfassen.

`flyLikeFighter(o)` in `31_dock.js`: wahr für jeden Rumpf, der kürzer ist als
der **kürzeste Kreuzer**. Die Marke wird aus den Rümpfen selbst gelesen
(`flyCrLen`, zurzeit 190 m) und nicht hingeschrieben, damit sie stimmt, wenn
ein Rumpf dazukommt. Die Querfahrt steuert damit über `dkFly` — dieselbe
Steuerung, die der Anflug beim Andocken seit v327 nutzt: das Schiff schaut,
wohin es fliegt, und dreht sich in seinen Kurs, statt die Lage umzuschalten.
Ab Kreuzerlänge bleibt es bei F24/F101.

Im Spiel nachgemessen: alle sechs Konvoischiffe von M26 legen sich jetzt
gleichmäßig in ihren Kurs (Schräglage 0,447 als Sinus, also rund 27 Grad);
die Triton mit 310 m bleibt außen vor, Satis und Container sind dabei.

**Der Anflug beim Andocken bleibt vorerst bei 30 m** (`DK_FLY_LEN`). Trägt man
die neue Marke dorthin, werden zwei Andock-Prüfungen rot, und beide zu Recht:

- **Prüffall 13** von `docksim` (F99, eine Ma'at holt einen VAC4 — ein
  Paar, das die Prüfung sich selbst baut, keine Mission): „never over it at
  a height where they touch" — 206 Schritte lang fährt die Ma'at auf dem
  neuen Kurs über ihren Container hinweg, auf einer Höhe, auf der sich die
  beiden berühren.
- **Prüffall 14** von `docksim` (F101, eine Elysium dockt an einer Aten an):
  „she turns round visibly before she slides in" — die Elysium (32 m) dreht
  sich dann nicht mehr sichtbar um, sondern steuert wie ein Jäger. „Fliegt
  nie rückwärts" und „schwebt in der Lage des Ziels ein" bleiben dabei grün;
  nur das Umdrehen entfällt.

**Die Nummern der Prüffälle sind nicht die Nummern der Missionen.** Am
23.11.2026 wurde „Prüffall 13" als „M13" gelesen und Silvio falsch berichtet,
in M13 fahre eine Ma'at über ihren Container — in M13 gibt es gar keine Ma'at
(dort fliegen Athena, Cain, Basilisk, Scorpio, Valkyrie und eine Chronos).
Eine Ma'at dockt in **M18** an Container an, dazu in der Testmission 91 und
in M26. Die betroffenen Missionen sind also M18 und M26.

Das Erste ist ein echter Fehler, das Zweite eine Prüfung, die das alte
Verhalten festhält. Beides ist Silvios Entscheidung, nicht Claudes.

## F139 — Schiffe kleiner als Kreuzer sollen wie Jäger fliegen (offen)

Silvio nach v347:

> Ich würde vorschlagen, dass alle Schiffe kleiner als Kreuzer sich wie Jäger
> im Flug verhalten

Heute dreht sich ein Frachter oder Transporter auf Querfahrt nur so weit, wie
F24 es verlangt (er schaut in seine Fahrtrichtung), und ein Rumpf unter 30 m
fliegt nur **beim Andocken** wie ein Jäger (F125, v327). Der Vorschlag geht
weiter: jede Klasse unter dem Kreuzer — Frachter, Transporter,
Rettungskapseln, Fracht — soll sich im Flug wie ein Jäger verhalten.

**Noch nicht gebaut, weil der Umfang zu klären ist:** die Änderung trifft
alle Missionen, auch die 25 abgenommenen, und sie berührt das Andocken
(31_dock.js) und die Querfahrt. Silvio ist gefragt, ob es überall gelten soll
oder zuerst nur in M26.

## F134 — Das Protokoll nennt kein Schiff (v340, 21.11.2026, Urteil offen)

Silvio, 21.11.2026: „Im Log steht ‚Escaped‘ als Erfolg. Aber nicht welcher
Transporter es geschafft hat. Gleiches Problem betrifft frühere Missionen,
auch bei anderen Objectives. Man kann oft nur raten welches Schiff oder Ziel
diesen Log-Eintrag erzeugt hat.“

Befund: Für ein durchgekommenes eigenes Schiff gab es überhaupt keinen
Protokolleintrag — nur den schwebenden Text „ESCAPED“ über dem Schiff
selbst. Verluste waren schon benannt (`plogAllyLost`), entkommene Gegner auch
(„X is through“).

Gebaut: an jeder Stelle, an der eines unserer Schiffe das Feld verlässt,
schreibt das Protokoll jetzt den Namen — `tickCrossGuards` (querende Schiffe:
„X escaped / delivered / rescued / left empty“), Rettungskapseln in einem
Hangar („X aboard“), eigene Großkampfschiffe beim Aussprung („X jumped out“)
und am Ende einer Querung auf Zeit („X is through“).

Die Kapseln in M25 heißen deshalb „Escape pod 1“ bis „4“ und nicht alle
gleich. **Offen:** ob das für Silvio reicht oder ob auch Auftragszeilen
(`zielerfuellt` und Verwandte) das auslösende Schiff nennen sollen — deren
Text schreibt bisher die Mission.

## F135 — M17 und M18 versehentlich gelöscht (v338 bis v340, behoben in v341)

Silvio, 21.11.2026: „Ich habe gerade einen neuen Durchlauf gestartet und
stelle fest, dass ich ab Mission 17 wieder bei den alten Missionen war".

Ursache, im Code nachgesehen: Beim Entfernen der alten Mission 25 („The
Escape", v338) wurde nicht nur deren Block gelöscht, sondern alles bis zur
nächsten **Nummer, nach der gesucht wurde** — und zwischen der alten Mission
25 und Mission 26 standen in der Datei **M17 „La Ruota della Fortuna" und
M18 „Where Eagles Dare"**. Die Missionsliste ist nicht nach Nummern sortiert;
geprüft wurde nur, wo Mission 25 anfängt und wo das nächste `]},` steht —
und das war das Ende von M18, nicht das von Mission 25. Keine Prüfstufe hat
es gemeldet: eine **fehlende** Nummer fällt keiner von ihnen auf, nur eine
doppelte wäre (siehe den offenen Punkt zur Prüfung doppelter
Missionsnummern) überhaupt Thema gewesen.

Behoben in v341: beide Missionen sind Zeichen für Zeichen aus dem Stand vor
v338 wiederhergestellt (verglichen, identisch). `fieldsim` läuft für beide
durch, `warpsim` meldet für M17/M18 genau dieselben vier Punkte wie v337 —
also nichts Neues.

**Lehre für die nächste Sitzung:** Vor und nach dem Entfernen einer Mission
die vollständige Nummernliste vergleichen:
`grep -oE "^ *[0-9]+: *\{" src/30_waves.js | tr -d ' :{' | sort -n`
Es darf genau eine Nummer verschwinden.

**Nachtrag v342 (21.11.2026).** Silvio zum Bombardementstrahl: „Der
Planetenstrahl der Lucifer hat das Problem, dass er einfach nur leicht
dünner und dicker werdend wabert. Es fehlt etwas, das optisch darauf
hinweist, dass er ein Strahl ist. Dezente Unregelmäßigkeiten im Strahl, die
vom Ursprung zum Planeten hin gehen und immer undeutlicher werden
vielleicht.“

Gebaut: sieben hellere Knoten laufen vom Geschütz zum Planeten und verblassen
unterwegs; Abstand und Länge sind ungleich, damit kein Takt entsteht
(`drawBombard` in `20_render.js`).

**Nachtrag v343 (21.11.2026).** Silvio nach v341: „Mir fällt auf, dass in M24
und allen anderen betroffenen Missionen immer noch nur Escaped oder No Cargo
und so weiter steht.“ Auf Nachfrage: gemeint ist die Zeitleiste im
**Pausebildschirm**.

Befund: Seit v340 steht dort ein Name — aber in M24 heißen alle fünf
Rettungskapseln „Escape pod“, also stand fünfmal dasselbe da. Und mehrere
Ereignisse schrieben überhaupt nichts in die Zeitleiste, sondern nur den
schwebenden Text ins Feld.

Gebaut:

- **Gleichnamige Schiffe einer Mission werden durchnummeriert** (`LBL_TOT`,
  `LBL_IDX` in `30_waves.js`). Erst wird gezählt, dann vergeben, damit auch
  das erste eine Nummer bekommt. M24 liest sich jetzt „ESCAPE POD 1 rescued
  … ESCAPE POD 5 lost“. Keine Mission musste dafür angefasst werden.
- Benannte Einträge dazu, wo es keine gab: „X found no cargo“, „X left
  behind“, „X escaped“ (Gegner über den rechten Rand), „X captured“.

**Offen:** Die Auftragszeilen (`zielerfuellt` und Verwandte) nennen weiter
nur den Text, den die Mission schreibt — ob dort auch das auslösende Schiff
stehen soll, hat Silvio noch nicht entschieden.

**Nachtrag v344 (21.11.2026).** Silvio schickte ein Bild des
Pausebildschirms: unter LOG stand weiterhin nur „RESCUED“, zweimal
untereinander.

Befund: Es gibt **zwei** Protokolle, und v340/v343 hatten das falsche
getroffen. `plogEvent` füllt die Zeitleiste des Wellenberichts am Ende.
Das LOG im Pausebildschirm dagegen füllt `mlogLine`, und gespeist wird es
allein aus den schwebenden Feldtexten (`drawSubMsgs`, Filter
`SUB_MSG_LOG`) — also aus „RESCUED“, „ESCAPED“, „NO CARGO“ und
Verwandten, die den Namen des Schiffs nie trugen.

Gebaut: Eine Feldmeldung kann jetzt eine eigene, ausführlichere Zeile fürs
Log mitführen (`logTxt`). Im Feld steht weiter der kurze Text — dort ist
das Schiff ja direkt darunter —, im Log steht der Name davor: „ESCAPE POD 1
RESCUED“, „PVF SATIS ESCAPED“, „GTF URSA FOUND NO CARGO“, „VC 3 LEFT
BEHIND“. In M24 nachgesehen, das Log liest sich jetzt so.

## F144 — Vorspann vor dem Startbildschirm (25.11.2026, v354)

Silvios Wunsch vom 25.11.2026: „Für FS3 würde ich gerne einen Title-Screen
einbauen, der vor dem Ladebalken spielt“, mit dem Hard-Light-Banner und
dem Logo von Series Resurrecta — „Mobius fragte einst, ‚Is FS3 coming out
with a "development hosted by SR" label?‘ und ich halte das für eine tolle
Idee.“ Dazu: „Mein Wunsch wäre, dass wir den Hintergrund, den wir bereits
beim Startbildschirm verwenden auch beim Title-Screen verwenden, zusammen
mit wandernden Planeten und Sternen. Während der Title-Screen läuft, könnte
im Hintergrund ja bereits der Ladebalken laufen und erst sichtbar werden,
wenn der Title-Screen durchgelaufen ist.“ Überspringen: „Ja, sicher ist
sicher.“

So gebaut (`src/67_intro.js`):

- Der Ablauf liegt in `INTRO_T`, in Millisekunden ab dem ersten Bild:
  „Developed for“ 0,45–1,45 s ein, Banner 1,6–2,8 s ein, beides 4,3–5,2 s
  aus, Series Resurrecta 5,4–6,6 s ein und 10,2–11,3 s aus, Ende bei 11,4 s.
  Das Lichtband startet mit dem Logo und braucht knapp eine Sekunde je
  Durchlauf, dann 0,6 s Pause — in Silvios Entwurf abgenommen.
- **`GS` bleibt dabei `'title'`.** Der Vorspann ist eine Auflage auf dem
  Startbildschirm, kein eigener Spielzustand: `drawIntro()` nimmt das Bild,
  bevor `drawTitle()` drankommt. Damit bleiben die Zeilen, auf die `shipsim`
  festgelegt ist (`rollBodies`, `tickStars`), unangetastet, und Nebel,
  Sterne und Planeten laufen ohne Zutun weiter.
- **Das Lichtband** wird auf einer Hilfsfläche gezeichnet, mit
  `destination-in` auf die Form des Logos beschnitten und mit `lighter`
  aufgelegt. Deshalb leuchten nur Logo und Schriftzug auf, nie das Schwarz
  daneben.
- **Die Schrift im Bild war zu hell.** Ein weißes Lichtband kann reines Weiß
  nicht aufhellen; „SERIES RESURRECTA“ ist deshalb ein leicht abgetöntes
  Weiß, damit der Durchlauf sichtbar wird.
- **Die beiden Bilder liegen als base64 in der Quelle**, wie die
  Explosionsbilder in `63_fxanim.js`. Sie gehören zu keinem Modell und zu
  keinem Sprite, also gibt es für sie keinen Ordner auf dem Server und
  `build_game.py` bleibt unverändert.
- **v356: der Vorspann liegt in `loader.html` und läuft als Erstes.** Silvios
  Vorgabe vom 25.11.2026: „Während der Title-Screen läuft, könnte im
  Hintergrund ja bereits der Ladebalken laufen und erst sichtbar werden,
  wenn der Title-Screen durchgelaufen ist." In v354 und v355 wurde das im
  Spiel versucht — beides falsch, und Silvio hat es zu Recht
  zurückgewiesen. Der Grund: Den Balken stellt die **Ladeseite** auf, lange
  bevor es das Spiel gibt; ein Vorspann im Spiel kann ihm nicht zuvorkommen.
  Also gehört der Vorspann in die Ladeseite. Dort läuft er ab dem ersten
  Augenblick, `#box` mit dem Balken bleibt versteckt, und das Spiel wird
  erst übergeben, wenn der Vorspann durch ist (`start()` prüft jetzt auch
  `introDone`). Ist der Vorspann vorbei und noch etwas zu laden, erscheint
  der Balken und läuft zu Ende.
- **Der Himmel in der Ladeseite ist selbst gezeichnet** (`#sky`, ein
  Canvas). Silvio, 25.11.2026: „es fehlt das Hintergrundbild sowohl beim
  Intro als auch während der Ladebalken läuft. Nur die Sterne sind im Intro
  zu sehen. Beim Ladebalken wird der Hintergrund sogar komplett schwarz,
  ohne Sterne." Seit **v357** zeichnet die Ladeseite deshalb dasselbe Bild
  wie der Startbildschirm:
  - **Nebel:** einer der zwölf Hintergründe aus `nebulae/` neben der Seite.
    Die liegen als Dateien auf dem Server (`build.sh` kopiert sie), sind
    aber einige Megabyte groß, also wird der Nebel nebenher geholt und
    eingeblendet, wenn er da ist — der Vorspann wartet nicht auf ihn.
  - **Planeten:** `build_game.py` legt der Ladeseite die beiden **kleinsten**
    Planetenbilder bei (`loader_bodies`, Platzhalter `@@PLANETS@@`); sie
    treiben langsam durchs Bild. Klein deshalb, weil sie in der Seite
    stecken und die Seite sofort da sein muss. Ein Planet, der als JPEG
    ohne Alpha gespeichert ist, wird über seinen Kreis (`cx`, `cy`, `r`)
    ausgeschnitten — genau wie im Spiel.
  - **Derselbe Schleier** wie auf dem Startbildschirm liegt darüber.
- **Der Ladekasten des Spiels ist nicht mehr schwarz hinterlegt** (v357).
  Er lag als schwarze Fläche über allem; dahinter zeichnet das Spiel zu
  diesem Zeitpunkt längst seinen eigenen Himmel. Jetzt sitzt der Balken auf
  dem Hintergrund statt auf Schwarz.
- **Die Fassung im Spiel bleibt als Rückfall** für die Logikdatei, die ohne
  Ladeseite geöffnet wird. Die Ladeseite setzt `window.FS3_INTRO_PLAYED`,
  bevor sie übergibt; `introOn()` liest das und hält sich dann heraus.
- **Nicht mehr gültig (v355):**
  In v354 war es umgekehrt versucht worden, und das war falsch: Silvio,
  25.11.2026: „Der Ladebalken ist das erste was man sieht, dann springt der
  Hintergrund rein, dann der Ladebalken weg und das HLP Logobanner, gefolgt
  vom SR-Logo und Text rein, danach direkt wieder der Ladebalken.“ Der Grund
  steckt in der Reihenfolge: Den Balken stellt `loader.html` auf, **bevor es
  das Spiel überhaupt gibt**; das Spiel kann vorher nichts zeichnen. Ein
  Vorspann, der den Balken beiseiteschiebt, lässt ihn danach zwangsläufig
  wiederkommen. `drawIntro()` wartet deshalb, solange `window.FS3_LOADBOX`
  oder `F3D_BOX` steht, und beginnt erst, wenn `f3dLoadBoxShow()` beide
  weggeräumt hat. Ergebnis: ein Balken von Anfang bis Ende, danach der
  Vorspann, danach der Startbildschirm.
- **Was damit nicht geht:** der Vorspann kann nicht vor dem Balken laufen,
  solange er im Spiel liegt. Dafür müsste er in `loader.html` nachgebaut
  werden — dort gibt es aber weder Sterne noch Planeten, der Hintergrund
  wäre schlicht schwarz.
- Klick, Tipp und jede Taste springen in den Startbildschirm. Der Vorspann
  läuft einmal je Seitenaufruf; vom Spielende zurück zum Titel kommt er
  nicht wieder.

## F145 — Tastenliste auf dem Startbildschirm nur auf Tastendruck (25.11.2026, v354)

Silvio, 25.11.2026: „Zudem würde ich mir wünschen, dass die Keybind-Anzeige
im Startbildschirm nur auf Knopfdruck erscheint, da sie meiner Ansicht nach
zuviel Platz einnimmt.“

Gebaut: die Tafel hängt an `titleCtls` in `src/70_ui.js` und ist beim
Start aus. An ihrer Stelle steht eine Zeile „C - CONTROLS“; **C** blendet
die Tafel ein und wieder aus. Inhalt und Aufbau der Tafel sind unverändert,
sie kommt weiterhin aus der Tastentabelle.

## F159 - Verstärkung rufen und die Reaktionsschiffe (v390, 28.11.2026, Urteil offen)

**Von Silvios M31-Läufen nicht mitgeprüft:** M31 hat kein verbündetes
Großkampfschiff im Feld (Verbündete sind die Ursa des Spielers, eine
Hercules, eine Ulysses und die zwei Elysium-Transporter), die Sperre greift
dort also nicht. Beurteilt wird sie in einer der Missionen aus der Liste
unten.

Silvio, 28.11.2026, nach einem Lauf, in dem er sich "von 10 Leben auf 0
innerhalb einer Mission" gebracht hat: ruft er am Anfang der Kampagne eine
Leviathan oder Fenris, schickt der Gegner Reaktionsbomber - und gegen
shivanische Bomber mit Schilden kommt er mit ML-16 und D-Advanced nicht
durch. Seine zwei Regeln, wörtlich:

> "wenn die Mission eh einen verbündeten Kreuzer oder Zerstörer enthält,
> soll es von Anfang an der Mission schon nicht möglich sein, ein
> Unterstützungsschiff zu rufen."
>
> "Wenn es möglich ist, ein Unterstützungsschiff zu rufen, sollten die
> Reaktionsschiffe abspringen, sobald sie das Unterstützungsschiff zerstört
> haben."

**Regel 1.** `allyReady()` machte das Menü schon zu, **sobald** ein
verbündetes Großkampfschiff im Feld stand - die Lücke war die Zeit davor,
wenn es erst später einspringt. Jetzt liest `missionHasCapitalAlly()` die
Einheitenliste der Mission und setzt `waveNoSupport` beim Missionsaufbau.
Ein Schiff zählt, wann immer es kommt, **und auch dann, wenn der Spieler es
beschützen soll** - die frühere Ausnahme für Beschuetzer-Schiffe fällt
damit weg (Claude hatte vorgeschlagen, sie zu behalten; Silvio hat anders
entschieden). Betroffen sind M1, M5, M6, M14, M15, M16, M17, M19, M24, M27,
M28 und M30.

**Regel 2.** Die Reaktionsbomber tragen jetzt eine Marke (`capAns`). Steht
kein gerufenes Großkampfschiff mehr im Feld, drehen sie nach zwei Sekunden
ab und springen, und was von ihnen noch in der Warteschlange steht, kommt
gar nicht erst. Gemessen: vorher trieben sie noch gut zwanzig Sekunden im
Feld und gingen in dieser Zeit auf den Spieler.

**Was offen bleibt, mit Silvios Zustimmung.** M7 und M8 haben kein
verbündetes Großkampfschiff, dort kann also weiter gerufen werden, und
beide liegen vor der Avenger (die bei Originalmission 8 öffnet) und
schicken shivanische Reaktionsbomber - M7 fordert sogar selbst zum Rufen
auf. Silvio, 28.11.2026: **"M7 und M8 müssen nicht dicht gemacht werden."**

**M23 bleibt ausdrücklich offen** und hat dafür eine eigene Prüfung: dort
ist das Rufen der Kern der Mission (Silvio, 19.11.2026: "der Spieler ist
gezwungen, sich Verstärkung zu rufen").

**Eine Falle beim Bauen:** `const CAP_ANSWER_HOME = 2*TICK_HZ;` auf oberster
Ebene in `40_world.js` bricht das Laden ("Cannot access 'TICK_HZ' before
initialization"). Die Sekundenzahl steht deshalb als Zahl da und wird erst
beim Gebrauch mit `TICK_HZ` multipliziert.

## F167 — Fraktionslogo in der Besprechung (2.12.2026; FS1 abgenommen, STR und FS2 Urteil offen)

Silvios Idee vom 2.12.2026: „in den Fenstern, in denen die Briefingtexte
angezeigt werden, das GTA-Logo anzeigen? Nur für den FS1-Ark. Für STR und FS2
gäbe es eigene Logos. So weiß der Spieler in welchem Abschnitt er sich
befindet." Auf die Frage nach der Platzierung hat er **„Als blasses
Wasserzeichen im Hintergrund"** gewählt.

Gebaut in v405 und am 2.12.2026 abgenommen (Silvio: „Größe und Darstellung sehen einwandfrei aus“). Die beiden Werte darunter sind damit festgelegt und werden nicht ohne Anlass geändert.

Gebaut in v405:

- Die Logos stehen in `src/67_logos.js` als `BRIEF_LOGO_DATA`, eingebettet
  wie die Effektbilder in `63_fxanim.js` — **nicht** als Datei im Ordner
  `icons/` auf dem Server, damit kein Upload nötig ist. Das GTA-Logo kam von
  Silvio (1920×1080 mit Alphakanal), zugeschnitten auf den Inhalt und auf 460
  Punkte Breite mit 64 Farben gebracht: rund 7 kB.
- Der Schlüssel ist die **Ära der Mission** (`era:'fs1'`; eine Mission ohne
  `era` ist FS2). `briefSet()` führt sie in `briefDef` mit, `drawBriefing()`
  holt das Bild dazu. Ein Strang ohne Eintrag zeigt kein Wasserzeichen, also
  laufen STR und FS2 bis zu ihren Logos unverändert weiter.
- Gezeichnet wird es nach dem Rahmen und **vor** jedem Text, geclippt auf den
  Körper des Fensters (ohne Kopfzeile), zentriert, 78 % der Fensterbreite
  (`BRIEF_LOGO_WIDE`) und mit 13 % Deckkraft (`BRIEF_LOGO_ALPHA`). Beide
  Werte stehen oben in `67_logos.js` und sind mit einer Zahl zu ändern.
- Geladen wird wie die HUD-Symbole: bleibt das Bild aus, zeichnet die
  Besprechung einfach keines. Deshalb bricht keine Prüfstufe.

Ein neues Logo dazuzunehmen ist **eine Zeile** in `BRIEF_LOGO_DATA` mit dem
Ära-Schlüssel des Strangs.


**Nachtrag v406: alle drei Stränge haben ihr Logo.** Silvio hat am 2.12.2026
das **GTI**-Logo (Phönix über dem Globus) für Silent Threat: Reborn und das
**GTVA**-Logo für FS2 nachgereicht. Zwei Dinge dabei:

- **Der Schlüssel ist die `era` der Mission — und die kennt alle drei
  Stränge schon.** `ERA_RULES` in `30_waves.js` hat `fs1`, `str` und `fs2`;
  eine STR-Mission trägt also `era:'str'` und bekommt ihr Emblem, ohne dass
  etwas dazukommt. Am 2.12.2026 wurde Silvio zunächst das Gegenteil gesagt
  (STR laufe unter FS1-Regeln und brauche ein Extrafeld) — **das war nicht
  im Code nachgelesen und ist falsch.** STR hat eigene Regeln: keine
  Strahlen außer auf der Hades, und **keine** FS1-Schildregel. Das Feld
  `arc:'<Schlüssel>'` bleibt als Ausweichweg für eine Mission, die unter den
  Regeln des einen Strangs läuft und zum anderen gehört; gebraucht wird es
  im Regelfall nicht.
- **Das Emblem wird jetzt in Breite und Höhe eingepasst** (`BRIEF_LOGO_WIDE`
  und neu `BRIEF_LOGO_HIGH`). GTA 2,2:1, GTI 1,9:1, GTVA 1,8:1 — auf die
  Breite allein gerechnet wären die beiden neuen oben und unten
  angeschnitten. Für das GTA ändert sich dadurch nichts.

## F166 — Dieselbe fehlende Bemalung bei elf weiteren Rümpfen (2.12.2026, Urteil offen)

Nach F165 hat Silvio am 2.12.2026 gebeten, alle Rümpfe zu prüfen. **Geprüft
wurden alle 126 Rümpfe aus `HULLS`**, und zwar an den fertigen Modellen auf
dem Dev-Server: für jeden Rumpf `models/<key>/full.bin.gz` geholt, den Kopf
gelesen und jedes Teil gemeldet, dessen `kind` nicht `tex` ist (Skript im
eingebauten Browser, gleiche Herkunft wie das Spiel).

Cockpitglas (`*-trans`) und Pilotenkanzeln (`Tercoc01`, `Tckpt`, `vaspilot`,
`TerranCockpit1b` …) stehen **absichtlich** auf `glass`/`flat` und sind kein
Fehler. Übrig blieben zwölf Rümpfe:

| Rumpf | fehlende Textur | Teile | wo sichtbar |
|---|---|---|---|
| boartemis (Artemis) | `Artemis-Debris` | 7 | Trümmer |
| boathena (Athena) | `AthenaDead` | 4 | Trümmer |
| bomedusa (Medusa) | `medudebris` | 7 | Trümmer |
| boosiris (Osiris) | `HTL-Osiris-Debris` | 9 | Trümmer |
| fierinyes (Erinyes) | `ErinyesDead` | 5 | Trümmer |
| fihercmk2 (Hercules Mk II) | `Herc2-Debris` | 9 | Trümmer |
| fimyrmidon (Myrmidon) | `MyrmDead` | 4 | Trümmer |
| fipegasus (Pegasus) | `PegasusDead` | 4 | Trümmer |
| fiperseus (Perseus) | `PerseusDead` | 4 | Trümmer |
| **coiceni (Iceni)** | `SoupTurrets1` | **17** | **lebender Rumpf** (Geschütztürme) |
| **dehatshepsut (Hatshepsut)** | `CapVTile5` | **6** | **lebender Rumpf** |
| fiares (Ares) | `Ares-debris` | 6 | Trümmer — **nicht behoben**, siehe unten |

**Ursache, anders als bei F165:** diese elf Texturen liegen sehr wohl in den
MediaVPs 5.0.2, nur in Ordnern, die beim ersten Modellbau offenbar nicht
mitgelesen wurden (`mv_assets`, `mv_assets_t_maps1/2/3/4`,
`mv_assets_v_maps1`). `buildmodels.py` nimmt nur auf, was in `maps` steht,
also fielen sie durch.

**`Ares-debris` gibt es in MVPS 5.0.2 nirgends** (alle vierzehn Maps-Ordner
geprüft, dazu die FS2-Originaldaten). Die Trümmer der Ares bleiben deshalb
grau. Fällt erst auf, wenn eine Ares abgeschossen wird — im FS1-Strang
kommt sie nicht vor.

**So gebaut:** die echten Texturen aus den MediaVPs geholt, für die übrigen
Texturnamen jedes Modells leere Platzhalter angelegt (`skin` in
`buildfull201.py` ist nur eine **Namensmenge**, der Inhalt einer Map spielt
dort keine Rolle) und `buildfull201.py` neu laufen lassen. Welche Namen einen
Platzhalter bekommen durften, wurde **nicht geraten**, sondern am Server
nachgesehen: für jede Textur jedes Modells geprüft, ob ihre `.webp` dort
schon liegt. Ohne das hätte ein fehlender Platzhalter den ganzen Rumpf auf
`flat` gesetzt.

**Geprüft:**

- Nach dem Neubau trägt kein Teil mehr `flat` oder `glass` außer den
  Cockpit- und Glasflächen, die es tragen sollen.
- **Die Modelle sind dieselben geblieben:** Länge, Höhe und Tiefe aller elf
  stimmen mit `hlp_outlines.json` auf die zweite Nachkommastelle überein. Es
  wurde also kein anderes Modell untergeschoben.

**Nebenbefund, noch nicht untersucht:** sechs Rümpfe haben auf dem Server
**gar keine Modelldatei** (`full.bin.gz` gibt 404): `fiangel`, `inastbase`,
`incheops`, `inpolaris`, `inpolarispylon`, `scimhotep`. Ob sie überhaupt je
im Feld stehen, ist offen.

**Geliefert als** `truemmer_texturen_F166.zip` (49 Dateien, 7 MB), zu
entpacken in `/home/belisarius/fs3-build`. Kein Codebau, die Spielversion
bleibt v404.

## F169 — Die Waffen des STR-Strangs (3.12.2026)

**Silvios Festlegung:** „Ich würde nur die Waffen nehmen, die eine Mission
auch wirklich braucht" und „Gerne alle auf einmal einbauen statt in 3
verschiedenen Bauzyklen".

**Woher die Liste kommt:** aus dem Block `+Weaponry Pool:` der 18
Missionsdateien in `str/`. Das ist, was der Spieler dort in die Hand bekommt.
Davon kannte FS3 sechs noch nicht. Die Werte stehen in
`fs1/tables/tables/weapons.tbl`, derselben Quelle wie bei F21, und werden
eins zu eins übernommen (d = Damage, v = Velocity, w = Fire Wait,
l = Lifetime, e = Energy Consumed, a = Armor Factor, s = Shield Factor,
u = Subsystem Factor).

| Waffe | ab STR-Mission (Spieler / Rechner) | Besonderheit |
|---|---|---|
| Flail | 1 / 10 | Schildwaffe, sehr schnell, kaum Rumpfschaden |
| Leech Cannon | 1 / 4 | siehe unten |
| Disruptor | 1 / 6 | Puncture-Flag: Rumpfschaden auf ein Viertel, deshalb `a` = 0,5 × 0,25 = 0,125 |
| S-Breaker | 5 / 8 | reine Schildwaffe (`a` = 0), wie die Circe |
| Cluster Bomb | 7 / 10 | Spawn-Waffe: zerspringt in **acht** Kinder, Mechanik wie beim Infyrno |
| EM Pulse | 7 / 10 | EMP-Flag, Mechanik wie beim EMP Adv. |

**Die Leech Cannon.** Im Original saugt sie dem Gegner die Energie ab
(`esuck`, `$Leech Weapon: 20`, `$Leech Afterburner: 15`), sodass Nachbrenner,
Schilde und Energiewaffen ausfallen. FS3 hat für Gegner keine
Energieverwaltung. Silvios Entscheidung (3.12.2026): Möglichkeit A — der
Getroffene setzt mit dem Feuern aus, und das baut sich bei Dauerfeuer auf —
**und** zusätzlich „dann darf sie gerne auch Schilde unten halten", also
Sperre der Schildaufladung, solange sie auf ihm liegt.

**Dabei korrigiert:** Am 3.12.2026 wurde Silvio behauptet, Gegnerschilde
lüden sich nicht wieder auf. Das ist falsch, und er hat es im Spiel anders
beobachtet. Der Kommentar bei `awardPts` in `src/40_world.js`, aus dem der
Schluss gezogen wurde, handelt von der Punktevergabe, nicht von der
Schildmechanik. Tatsächlich setzt der Schild nach einem Treffer kurz aus
(`shDelay`) und lädt sich dann mit `shRe` je Schritt wieder bis `maxSh` auf
(`src/60_effects.js`). **Vor einer Aussage über das Spiel die Stelle selbst
lesen, nicht einen Kommentar in der Nähe.**

**Freischaltung im STR-Strang.** `fs1Out()` misst bisher gegen `missionOrig`
und liest das Feld `fs1:{p,c}`. Die FS1-Zeitpunkte passen für STR nicht: die
Banshee stünde mit `fs1:{p:21}` in der ersten STR-Mission gesperrt da,
obwohl der Originalvorrat von `str01` sie enthält. Deshalb bekommt jede
Waffe des Strangs ein eigenes Feld `str:{p,c}`, und `fs1Arms()`/`fs1Out()`
wählen das Feld nach der Ära. Die Zeitpunkte sind aus den Missionsdateien
ausgelesen: `p` ist die erste Mission, in der die Waffe im Waffenvorrat
steht, `c` die erste, in der ein Schiff des Rechners sie trägt.

**Nachtrag v408 (3.12.2026): gebaut und geprüft.**

- `src/56_banks.js`: die sechs neuen Waffen, das Feld `str:{p,c}` an allen
  vierzehn FS1-Waffen, `armsStrand()`/`armsHas()`/`armsDates()` statt des
  festen Vergleichs auf `'fs1'`, und `leechHit()`.
- `src/60_effects.js`: der Aufruf von `leechHit()` am Treffer des Spielers.
- **Eine Waffe eines anderen Strangs ist jetzt gesperrt, nicht frei.** Ohne
  diese Prüfung in `fs1Out()` hätte eine STR-Waffe, die kein `fs1`-Datum
  trägt, als „immer verfügbar" gegolten und wäre in den FS1-Missionen
  aufgetaucht. Waffen ohne Strang (die shivanischen Laser, das FS2-Arsenal)
  bleiben wie bisher frei.
- **Der Hornet-Schwarm wirkt bei Gegnern noch nicht sichtbar.** Die Mechanik
  liest `swarm` für Spieler und Rechner aus derselben Zeile, aber
  `fs1AiLoadout()` nimmt je Schiff die **erste** passende Sekundärwaffe aus
  `FS1_FITS`: der Basilisk trägt damit die Phoenix und nicht die Hornet, die
  Medusa als Bomber die Tsunami. Zurzeit führt also kein Gegner eine Hornet.
  Sobald einer sie führt, feuert er vier.
- Geprüft: `./checks.sh --fast` grün (14 Stufen), `wpnsim` mit 33 neuen
  Prüfpunkten zu F168 und F169 grün. Gegenprobe gegen eine absichtlich
  kaputt gemachte v408 (Schwarm raus, Leech-Aufruf raus, Strangsperre raus):
  fünf Prüfpunkte fallen durch, darunter alle drei neuen. Dazu die
  `fieldsim`-Szenarien „FS1 sounds", „FS1 M29 … her radio room dies first"
  (Medusa) und „F162 M33: with the player sitting out" (Basilisk, misst die
  Schwierigkeit bei untätigem Spieler) — alle grün und mit unveränderten
  Werten, die Balance der abgenommenen Missionen steht also.


## F175 — Fracht aus der falschen Ära (4.12.2026, gebaut in v424)

**Silvio, 4.12.2026**, mit Bild der SFr Lalitha in M41: „Wieso hat die SFR
Lalitha einen FS2-Ära Frachtcontainer? Wir sind nicht im FS-Strang. Wofür
habe ich den Objekten vor MONATEN schon Ära-Flags gegeben, wenn du sie
einfach überall wo es nur geht ignorierst?“

**Nachgesehen:** M41 (C5, C8 auf den Asmodeus) und M43 (X1 bis X3) nutzten
`fcsac3`, in `hlp_mounts_final.json` nur für `fs2` eingetragen. Ursache: in
`missions_read.py` steht für die SAC 2 des Originals die SAC 3 als Ersatz,
und das ist ohne Blick auf die Ära übernommen worden. Genau so war es schon
in M21 (F124, v324); die damals vorgeschlagene Prüfung wurde nie gebaut.

**Gebaut (v424):** alle fünf Container sind `fcsc5` (SC 5, für fs1, fs2 und
str eingetragen, im Original str07 selbst als Shivaner-Fracht). `swtest`
prüft jetzt jede Einheit mit eigenem Rumpf gegen die Ära ihrer Mission; die
Prüfung schlägt gegen v423 mit genau diesen fünf Containern fehl. Sie gilt
für Missionen mit eigener Ära (fs1, str). Die alten FS2-Wellen ohne Ära
nutzen an sieben Stellen Rümpfe ohne fs2-Flag (Cerberus in M50 und M58,
Lucifer in M69, M71, M72, M74, M75); sie werden ohnehin ersetzt.

**Anubis in M35:** M35 nutzt die PVF Anubis (`fianubis`), eingetragen war
sie nur für `fs1`. Das Original `str/str01.fs2` setzt selbst drei PVF Anubis
ein. Silvio, 4.12.2026 (Auswahlkarte): „Anubis bekommt das STR-Flag“ — in
v424 eingetragen.

## F201 — Silvios Kritik an FS2 Runde 2 (14.12.2026, wörtlich)

Noch nichts behoben. Vor dem Bau die Originaldateien (`fs2/`) zu Ankunftsorten, Warp-Positionen, Bahnen, Waffenlisten und Gegnerzahlen selbst nachlesen und Abweichungen mit Silvio besprechen.

- Ravana: „Die vorderen Beams der Ravana haben die falschen Sounds."
- M61: „Muss ich mehr testen, bevor ich was dazu sagen kann."
- M62: „Der Spieler hat hier leider sehr wenig zu tun, da irgendwann keine Jäger und Bomber mehr kommen."
- M63: „Wieso hat der Spieler hier nur läppische Harpoons? Die Ravana als auch ihre Subsysteme lassen sich nicht als Ziel aufschalten. Waffen und Navigation habe ich ausgeschalten, indem ich einfach solange geschossen habe, bis ich die richtigen Subsysteme ausgeschaltet habe. Die Buttons dafür sind aber nicht grün geworden."
- M64: „Viel zu wenig gegner. Wenn die Colossus dann mal endlich auftaucht, ist schon alles erledigt."
- M65: „Absolutes chaos bei den Flugbahnen und der Wegfindung der Gasminer. In der Originalmission warpt die Parapet am Sprungknoten rein und nicht hinter dem Konvoi. Auch die gegnerischen Kreuzer warpen durch den Sprungknoten rein und fahren dann in Richtung Konvoi."
- M66: „In dieser Mission geht einfach alles schief. Die Rampart ist nicht zu retten und die Repulse explodiert sobald die Colossus reinwarpt, weil sie auf derselben Bahn liegt."
- Allgemein: Silvio zweifelt, dass die Originaldateien über Namen und Schiffsarten hinaus geprüft werden; dieselben Fehler wie in früheren Missionen kehren wieder.
- Stand 14.12.: M66 behoben in v523 (Repulse jetzt unten im Feld, die Colossus kommt oben und berührt sie nicht beim Einwarpen; gemessen: Repulse fällt nach 25 s, Colossus 96 %, Rampart überlebt mit 14 %). Übrige Punkte offen.
- Stand 14.12. später (v523, gebaut, Urteil offen): M63 Cyclops als erste Sekundärwaffe; Nebel-Aufschalten und Wirkungsring zählen bei Großkampfschiffen ab der Hüllenkante (Ravana lag zu weit weg); Subsystem-Knöpfe werden nach dem Subsystem beurteilt, nicht nach der Marke des Schiffs (Ravana ist rot markiert, deshalb blieben sie offen). M65: Parapet und Theta am Sprungknoten, Maelstrom springt am Knoten ein und fährt auf den Konvoi zu (oberhalb seiner Bahn), Konvoi mit faceRight. M62: acht weitere Wellen Jäger/Bomber in Kette. M64: Staffeln auf 5 bis 7 Schiffe, Colossus springt 3 s nach Ankunft der letzten Staffel ein. Offen: Ravana-Beamsounds (Silvio muss sagen, welcher Sound), M66 Rampart nicht belegt, M65 Konvoi-Wegfindung im echten Spiel ungeprüft, M61 wartet auf Tests.
- Stand 14.12. v524: M64 Colossus kommt, solange die Gegnerkreuzer da sind (8 s nach Conquest und Dauntless, oder mit der letzten Staffel, wenn die Hawkwood noch lebt); Staffeln kommen auch nach der Colossus weiter. Silvio: "ES SIND KEINE GEGNERKREUZER MEHR DA WENN DIE COLOSSUS KOMMT".
- Silvio 14.12. 17:03 (Info vorab, Gespräch folgt): „Die Repulse fährt unten von links nach rechts während die Colossus oben schwebt. Sie kann sie nie treffen. Darum werden wir allen Schiffen das Flugverhalten von Kleinschiffen geben. Sprich dahin wo die Nase zeigt wird geflogen, aber das ist bei weitem nicht der einzige Kritikpunkt." Das Gespräch über Spielmechanik und das Verhalten von Großkampfschiffen steht aus; bis dahin nicht bauen.

## F207 Balance Hülle/Schild (v544)

Silvio 16.12.2026: „wir müssen die Hüllen anpassen, aber das darf nicht je nach Mission geschehen, sondern muss global festgelegt sein“, „es muss weiterhin von Schiff zu Schiff abhängen, nicht je Klasse“, „du kannst nicht nur die Hülle runter rechnen, denn wir haben auch noch die Schilde“, „Anubis könnte 3 Sekunden vertragen, aber 7 Sekunden für die Fenris ist deutlich zu wenig“. Auf Vorschlag gebaut (Silvio „in Ordnung“): `balFactor()` in `src/08_sheet_apply.js`, Zeit T = 3 s · (t/t_Anubis)^p, p so, dass die Fenris N s hält; t = (Hülle+Schild)/17. Beispiel N=30: Apollo 4,3 s, Osiris 7,3, Bast 10,7, Elysium 16, Isis 21, Fenris 30. v549: Silvio wählte nach zwei Läufen (30 „zu zäh“) per Karte **20** – fest eingebaut, Schalter entfernt (Anubis 3 s, Apollo 4,1, Bast 8,6, Elysium 12, Isis 15, Fenris 20, Leviathan 49). v550: Silvio (Karte) „Ja, unsere Seite zäher“ – Spieler und eigene Jäger/Bomber behalten den Tabellenwert (`balFactorFor`), in GRUNDREGELN 3 eingetragen. Prüfmission 88 (Wellen Anubis, Seth/Horus, Osiris, Bast/Elysium/Isis stehend, Fenris). Spielerschiff bleibt beim Tabellenwert. Urteil offen.

## F246 — M17: Kamikaze-Jäger ohne Rammstoß und ohne gelben Rahmen, v628, 25.12.2026, Urteil offen

**Silvio, 25.12.2026:** „Kannst du mal bitte bei M17 schauen ob die Kamikaze-Bomber überhaupt Schaden an der Galatea machen und warum sie beim Anflug keine gelben Rahmen mehr bekommen?“ Karte dazu: „Ja, wie im Original“.

**Ursache (nachgemessen).** Im Neubau v591 (F219) ging bei Cancer (Anubis) und Taurus (Seth) die Kennzeichnung als Rammer verloren, ihr Befehl stand auf `none`: kein Rammstoß, kein gelber Rahmen, sie jagten nur Spieler und Flügelmänner. Auch mit Rammen kostete ein Treffer nur 10 Hülle von 34483, weil der alte Anteil bei 500 Hülle gedeckelt ist (`impactBase`). `tools/abgleich.js` hatte den fehlenden Befehl gemeldet, zwischen Doppelmeldungen aber unbemerkt.

**Gebaut (global):**
- Einheitenfeld `kami:N` = `+Kamikaze Damage` der .fs2. Wer es trägt, rammt (`ramsOnContact`), wartet auf keinen Angriffsplatz und richtet N im Maßstab der Datenblätter an (`kamiDmg`). Orion: Anubis 4000 = 4 %, Seth 6000 = 6 %, Mauler 40000 = 40 % (vorher 34 %).
- Kamikaze zünden den Nachbrenner erst auf den letzten 400 m des Originals, im Kartenmaßstab (`kamiSprint`, wie `aibig.cpp`). Mit Nachbrenner ab Einsprung schlugen sie nach 2 s ein und waren nicht aufzuhalten (vgl. F117), jetzt nach etwa 4 s.
- `tools/abgleich.js` vergleicht Kamikaze-Schaden mit dem Original und zählt den gleichen Befehl mehrerer Schiffe einer Staffel nur einmal.

**Nachbau M17:** Abschuss alle 1,5 s: kein Einschlag; alle 3 s: ein Einschlag, Galatea bei rund 92 %; alle 5 s: sechs Einschläge, rund 63 %.

STR und FS2 tragen `kami` noch nicht (dort im Original: str08, str17, SM1-10); kommt mit deren Neubau.

## F239 — Abschlussbildschirm nach M32 und Startmenü mit Auswahl, v627, 24.12.2026, Design abgenommen, Logo für das Endlosspiel offen

- Silvio: „Missionsende von M32 …, wo das Freespace 1 Logo eingeblendet und dezent aber schön animiert werden soll mit dem Glückwunschtext zum Abschluss des Arks, den Statistiken zum Ark (abgeschossene Schiffe (jede Schiffsklasse aufgezählt), gestorbene Tode, erfüllte Ziele, verfehlte Ziele) und der Auswahl ob man den Ark nochmal spielen möchte, in den STR-Ark oder den FS2-Ark oder das Endlosspiel übergehen möchte. … Ebenso hätte ich im Startmenü gerne die Auswahl“. Vorschauen in `/mnt/project-files/abschluss/`.
- Alles in `src/69_ark.js`. STR, FS2 und Endlosspiel sind gesperrt („COMING SOON“): `ARK_OPEN`. Beim Öffnen braucht `arkStart()` die erste Mission des Arks. Per `&m=NN` bleiben alle Missionen erreichbar.
- Sieg: FREESPACE 1 COMPLETE, Knopf REPLAY FREESPACE 1 (ab M1). Niederlage (Lucifer erreicht Sol): THE LUCIFER HAS REACHED SOL, zerbrochenes Logo mit flackernder Glut, zusätzlich RETRY GOOD LUCK (nur M32, Punkte, Abschüsse und Ziele vom Missionsbeginn, Tode bleiben). Beide Knöpfe und die Texte von Silvio festgelegt; im Spieltext „FREESPACE 1“ immer ausgeschrieben.
- Annahmen, noch zu beurteilen: ein Abschuss zählt für den Spieler bei letztem Treffer oder ab 30 % des Schadens; Container, Geschütztürme und Rettungskapseln zählen nicht als Schiffe; Teilerfolge stehen in einer eigenen Zeile, wenn es welche gab.
- Der erste Klick auf dem Bildschirm holt nur den Rest der Einblendung nach vorn, damit ein Schuss aus dem Gefecht nichts auslöst.
- Ansehen ohne M32: `&arkend=win` und `&arkend=lost` (Beispielzahlen).
- Offen: Emblem für das Endlosspiel (Silvio überlegt, bis dahin ein Unendlich-Zeichen); Spielstände werden im Browser noch nicht gespeichert, die Zahlen gelten für einen Durchlauf ohne Neuladen.
- **Silvio, 25.12.2026 (v627, M32 mit 64 Schüssen, 0 Raketen):** „Ich bin mir ziemlich sicher, dass ich keine Lucifer abgeschossen habe“. Stimmt: sein Anteil waren 14 Punkte, die Ursas haben die Reaktoren zerstört. Ursache: für die Lucifer galt eine Ausnahme, nach der jeder Treffer des Spielers als Abschuss zählte. v629: sie zählt wie jedes Schiff, also nur wenn er den letzten Reaktor zerstört oder mindestens 30 % des Schadens an den Reaktoren macht; Treffer auf den Rumpf zählen nicht.
- **Silvio, 25.12.2026 (v630, Bilder abgenommen: „sieht gut aus“):** „Im Endscreen fehlen übrigens Punkte, benötigte Zeit und gerufene Unterstützung aufgezählt nach Art“ und „Du kannst auch die erreichten, teilweise erreichten und verfehlten Objectives mit anzeigen, je nach Mission. Vielleicht indem du links Buttons machst“. Links stehen SCORE und TIME; die drei Zielzeilen sind Knöpfe und zeigen rechts die Missionen mit ihren Zielen (Seiten per Knopf oder Mausrad, zweiter Klick oder SHIPS DESTROYED zurück). Unten rechts SUPPORT CALLED nach Schiffsklasse. Zeit und Tode zählen auch gescheiterte Versuche mit, gerufene Schiffe wie Punkte und Abschüsse nicht (Annahme).
- Prüfungen: `fieldsim` „F239 …“ (sieben Szenarien).

## F249 – Strahl bricht hinter dem Ziel ab (27.12.2026), v652, Urteil offen

Silvio, mit Bild aus M26: „Haben irgendwelche unserer vergangenen Änderungen bewirkt, dass die Beamstrahlen nach Austritt aus ihrem ziel wieder plötzlich abbrechen?“

- Nachgestellt mit echten Modellen: der vordere Strahl der Lucifer durch die Aquilae Installation endete bei x = 109 von 800, genau wie in seinem Bild. In v645 genauso (x = 140), also nicht durch v646 bis v651 entstanden; ältere Fassungen nicht nachgemessen.
- Ursache: der Turm sitzt weit vorn, die Station liegt tief, der Strahl läuft deshalb schräg vom Betrachter weg. Seine Länge endet an der Tiefengrenze der Kamera (Rest aus F189, v471), und die lag hier mitten im Bild.
- Behoben für alle Strahlen in `f3dBeamEnds`: ab dieser Grenze läuft er in gleicher Tiefe auf derselben Bildlinie weiter bis über den Rand, ohne Knick. Prüfung `fieldsim` „F249 …“, gegen v651 rot.

## F248 – Silvios Test v650 (27.12.2026), v651, Urteil offen

Silvios Worte:
- „M7 und M11 kann ich bestätigen. Ich habe jedoch nur eine Stiletto auf die Taranis geschossen und sie hat mehr als ein Viertel ihrer Hülle verloren. Soviel Schaden machen Stilettos eigentlich nicht, da sie reine Antisubsystem-Waffen sind.“
- „M27 passt vom Warp-In der Benedict auch. Allerdings machen die Bomben wirklich extrem viel Schaden an ihr.“
- „M21: Hier finde ich, dass der Schaden passt.“
- „M13: Ja, alle Schiffe fliegen geordnet in den Hangar. Gegen Ende gibts etwas zu viel Zeit ohne etwas zu tun, das müssten wir vielleicht ausbessern, indem Wellen erscheinen, solange noch nicht alle Schiffe, die andocken können und noch leben, noch nicht im Hangar sind.“
- „M22: Ja, die Kapseln warpen jetzt richtig raus.“
- „M23: Hier habe ich noch weiteres Feedback erhalten, aber das machen wir dann in einem neuen Thread, weil wir das erst durchgehen müssen, bevor du was baust.“
- „M24: Spielerbewaffnung passt nun. Allerdings machen Gegnerbomben so gut wie keinen Schaden an verbündeten Schiffen. Ob wir das jetzt direkt angehen sollten, weiß ich nicht, denn das eröffnet eine neue Balancing-Hölle.“
- „M26: Blauer Rahmen bleibt um die Kapseln egal welchen Hangar sie anfliegen, perfekt. Andere Ungereimtheit: Briefing sagt, die Lucifer attackiert bereits die Aquilae Installation, tatsächlich warpt sie aber erst kurz nach dem Spieler ein. Besser wäre, wenn sie von Beginn an schon da wäre, ohne Warp-In, und die Station schon etwas Schaden (~10 - 15%) genommen hätte.“
- „M31: Delta Bomber starten korrekt aus dem Hangar der Bastion.“

Gebaut in v651:
- **Stiletto (global, FS1):** Hülle 0,01 und Schild 0 wie in der FS1-Tabelle (`fs1f`), an Subsystemen unverändert. Taranis: 22 % der Hülle je Treffer, jetzt unter 0,1 %. Auch die der Flügelmänner. Gegnerische Stilettos nicht angefasst (in M1 bis M32 trägt sie kein Gegner als Bombe).
- **Bomben und Raketen an Schiffen zwischen Bomber und Zerstörer (zwei Karten, 27.12.2026, beide „Ja“):** gleicher Anteil der Hülle wie im Original (`foeK` in `damageEnemy`). Unsere Kreuzer haben seit F207 nur rund 9 % ihrer Tabellenhülle, unsere Waffen aber vollen Schaden: eine Tsunami oder Harbinger zerstörte die Benedict sofort. Jetzt Tsunami 17 %, Harbinger 36 %, Phoenix knapp 2 %. Subsystemschaden voll, Zerstörer (Eva, Anvil) und Strahlenwaffen/Geschütze unverändert. Löst die Festlegung aus F210 ab, dass eigene Bomben vollen Schaden machen. Gilt in allen Strängen.
- **M13:** nach jeder abgeschossenen Endwelle kommt 3 s später die nächste, bis alle Transporter im Hangar sind (fünf zusätzliche Dreierstaffeln). Leerlauf mit starkem Spieler: 31 s, jetzt höchstens 3 s; Missionsdauer gleich (rund 130 s).
- **M26:** Lucifer steht von Beginn an da, Station startet mit 87 % (Original: 31 %). Alle vier Kapseln sind bis Sekunde 16 gestartet, die Station fällt um Sekunde 39.
- Prüfungen: vier `fieldsim`-Szenarien „F248 …“, alle gegen v650 rot. M1 bis M32 mit dem Nachbau gespielt.

**M24, Gegnerbomben, nur untersucht, nichts geändert:** Shaitan und Nephilim tragen bei uns in jeder Mission nur Raketen (MX-50 oder ihr Nachfolger, Synaptic) statt Bomben, weil die Grundbewaffnung aus der Schiffstabelle genommen wird. In den Originalmissionen bekommen sie oft eigene Bomben („Unknown Bomb“, „Unknown Megabomb“, Harbinger): M5 bis M7-Bereich (sm1-05a, 06a, 09a), sm2-03a, sm2-10a, sm3-01a (M24), sm3-02a (M25), sm3-05a (M28), sm3-07a (M30). Dieselbe Entscheidung ist seit F228 offen. Empfehlung: eigener Thread, je Mission die Bomben des Originals einsetzen und Mission für Mission nachmessen.

## F247 – Silvios Test v630, elf Punkte (25.12.2026)

Silvios Worte:
1. „M7: Die Taranis scheint extrem langsam aus dem Subraumwirbel heraus zu fliegen, weshalb der Wirbel sehr lange offen zu bleiben scheint.“
2. „M11: Gleiches Problem mit der Taranis“
3. „M13: Die Transporter könnten etwas schneller, aber geordneter in den Hangar der Pinnacle fliegen. Ich will nicht, dass die gesamte Dockingprozedur schneller geht, damit die Mission schneller vorbei ist, sondern, dass es besser aussieht, denn manche Schiffe fliegen seltsame Pfade wie bspw der letzte Isis Transporter (PVT Omega 2). Und warum die 3 Pi-Frachter beständig nach rechts fliegen, macht irgendwie keinen Sinn.“
4. „M22: Die Escape Pods fliegen nach rechts aus dem Hangar der Galatea und snappen kurz vorm Warpout plötzlich nach links.“
5. „M23: Der Planetenbombardement-Strahl der Lucifer sieht zu zweidimensional aus.“
6. „M24: Wieso hab ich da eine D-Advanced als Primärwaffe? Und wo kommen die PVT Mu her? Warum fliegen die dahin, wo die Flüchtlingskonvois alle her kommen? Gleiche Frage für die Theta Frachter.“
7. „M26: Je nachdem welche Fighterbay die Escape Pods anfliegen, verschiebt sich der blaue Rahmen um sie herum, sodass er sehr weit von der Kapsel entfernt angezeigt wird.“
8. „M27: Das Warp-Phänomen der Taranis ist auch hier bei der Benedict zu sehen. Das scheint einige Schiffe zu betreffen.“
9. „M29: Wie wenig Schaden machen Harbinger und Tsunami-Bomben bitte an der Anvil?“
10. „M31: Früher kamen die Delta-Bomber aus dem Hangar der Bastion statt einfach nur ins Feld zu warpen.“

**Gebaut in v631 (Urteil offen), alles global gelöst:**
- **M7, M11, M27:** Feindliche Schiffe glitten beim Einsprung immer nach links, auch wenn sie nach rechts schauen, und schoben sich so in den eigenen Wirbel zurück. Jetzt gleiten sie in Nasenrichtung (`warpGlide`).
- **M13:** Die Wirkung `landen` ordnet die Transporter in eine Reihe (`landFly`): nächster zuerst, alle durch dieselbe Bucht auf der sichtbaren Seite, in Bögen. Gemessen: der letzte ist nach gut 2 Minuten an Bord wie vorher. Pi bleibt bei der Pinnacle und springt mit ihr ab (im Original fahren beide zusammen; bei uns steht sie).
- **M22:** Kapseln fliegen geradeaus weiter und springen so ab. Global: Kapseln, deren Bucht in die falsche Richtung zeigt, fliegen einen Bogen statt umzuklappen.
- **M23:** Strahl als runde Säule mit weichem Rand, umlaufenden Plasmafäden, die zum Planeten hin enger werden, Einschlag liegt auf der Oberfläche.
- **M24:** Ursache D-Advanced: Missionen ohne eigene Angabe nahmen die Standardwaffen des Rumpfs statt der aus der Originalmission. Tabelle `FS1_START_GUNS` (nur Primärwaffen; geändert in M21, M22, M24 bis M30). Mu und Theta fliegen auch im Original nach Vasuda (Funk: Mu hilft beim Gegenangriff, Theta bringt Nachschub). Silvio (Karte, 25.12.2026): bleiben, Satz im Briefing: „Theta wing and Mu wing are headed the other way to support the Vasudan counterattack.“
- **M26:** Auftragsrahmen und TAG-Rahmen sitzen am gezeichneten Schiff, auch in der Tiefe eines Hangars.
- **M29:** Eine Bombe trifft ihr Ziel im Original zweimal, Einschlag und Druckwelle mit je vollem Schaden (FreeSpace-Quelltext `weapon_hit`, `shockwave_move`). Bei uns fehlte die Welle am getroffenen Schiff. Jetzt nimmt eine Harbinger der Anvil 5,3 % Hülle statt 2,7 %, eine Tsunami 2,5 % statt 1,25 %. Gilt für Spieler und Flügelmänner in allen Missionen; die Reaktoren der Lucifer (M32) sind ausgenommen. **Offen für Silvio:** gegnerische Bomben treffen weiter nur einmal.
- **M21:** Mit den stärkeren Bomben zerstörten die Flügelmänner im Nachbau die Eva ohne den Spieler. v631 halbierte deshalb ungefragt die Medusas je Welle; Silvio (25.12.2026): „Ich habe nicht gesagt, dass du die Bomber in M21 reduzieren sollst. Das hätte ich gerne erstmal selbst getestet.“ v632 hat wieder sechs je Welle wie v630. Nichts an M21 ändern, bis er sie beurteilt hat.
- **M31:** Delta startet aus der Fighterbay der Bastion (`from:` gilt jetzt auch für Jäger und Bomber). Epsilon in M26 trug diese Angabe schon und startet jetzt aus der Hope.
- `warpsim` M13 meldet drei Tempowechsel bei Jägern (Manticore, Anubis), genauso schon in v630, nicht angefasst.
- `fieldsim` „v190 …“ verlangte bisher ausdrücklich, dass das getroffene Schiff die Welle nicht spürt; mit F247 umgedreht. `onlyBombs` dort und „F238 M31“ (`orderDone`: der Knopf „Sol node“ ist beim Absprung noch offen) sind in v630 genauso rot, nicht durch F247. „F238 M31“ läuft mit Zeichnen in der Cloud über 9 Minuten; mit stillgelegtem `draw` nach dem Schließen der Besprechung wenige Sekunden.
- Prüfungen: `fieldsim`-Szenarien „F247 …“, jede gegen v630 rot.
- **M23, Strahl und Einschlag (Silvio, 25.12.2026, nach v632), gebaut in v633, von Silvio abgenommen (25.12.2026: „es sieht wirklich wunderbar aus“):** „M23: Der Strahl der Lucifer könnte ein paar Partikel vertragen und der Impact-Effekt sollte etwas überarbeitet werden, denn der pulsiert gleichmäßig mit dem Strahl was seltsam aussieht. Mach mir da gerne erstmal Vorschläge mit Vorschau“. Zwei Vorschläge als Video in `/mnt/project-files/bilder/m23-einschlag/` (A Funkenregen, B Feuersturm; beide mit Partikeln am Strahl und eigener Unruhe im Einschlag), Zeichencode dort in `entwurf-zeichencode.js`. Silvio wählte **B Feuersturm** (Karte, 25.12.2026). Gebaut als `bombardSparks` und `bombardStrike` in `20_render.js`, rein aus `spawnT` gerechnet; Zeichenaufwand gemessen 8 % über v632. Prüfung `fieldsim` „F247 M23 …“, gegen v632 rot.
- **M23, Einschlag langsamer, gebaut in v634, Urteil offen:** Anregung von Nightblue Knightmare („going down with the FPS, in particular with the shock wave“). Druckwelle ein Drittel des Tempos, Rauch halb, Explosionen etwas langsamer, Bilder überblendet. Silvio zum Video (25.12.2026): „Dein Video ist wunderbar, nur die Partikel, die vom Einschlag hochkommen, könnten auch etwas langsamer fliegen“; sie fliegen jetzt halb so schnell.
- **M23, zweites Feedback von Knightmare (25.12.2026), in v635 aufgegangen („Noch nix bauen, sondern, wenn möglich, erstmal zeigen“):** „For the shockwave, make them slower. Like really slow. If it becomes too obvious, spawn 2, the 2nd should start a few sec after the 1st […] the explosions in front can still be slowed by ~1/3, maybe even half. Sparks can also be slowed down“. Entwurf: Wellen rund 25 s, zweite gut 4 s nach der ersten, Ring je Bild auf den richtigen Radius gestreckt; vordere Explosionen und Funken gut 40 % langsamer, Funken am Strahl ein Drittel. Video und `noch-langsamer-entwurf.patch` (passt auf v634) in `/mnt/project-files/bilder/m23-einschlag/`.
- **M23, dritter Entwurf (Silvio, 25.12.2026, „Erst zeigen“), gebaut in v635, Urteil offen:** „Ich glaube an den Explosionen müssen wir noch etwas arbeiten, damit sie wirklich wie Explosionen auf der Planetenoberfläche wirken und der Staub sieht mir noch zu drübergelegt aus. Zudem würde ich vorschlagen, dass der Laser zwischen drin immer einige Sekunden ausgeht, sodass nur die restlichen Effekte ohne neue Schockwellen zu sehen sind und der Staub sich für einen Moment legt bis der Laser wieder feuert.“ Entwurf: 17 s Feuer, 9 s Pause; Staub in Farbe und Licht des Planetenbilds, flach mit Schatten; Explosionen als flache Kuppeln, die den Boden beleuchten; enthält auch die langsamen Wellen aus dem Entwurf davor. Video `F-Feuerpausen.mp4` und `feuerpausen-entwurf.patch` (passt auf v634) in `/mnt/project-files/bilder/m23-einschlag/`. Silvio zum Video: „Oh my godness ja, das muss ich ingame sehen, aber ich muss auch noch die Sounds suchen, die den Strahl begleiten“. (Sounds: siehe v636.) Ablauf in `20_render.js` (`BM_CYC`, `BM_ON`, `BM_CHARGE`): Aufladen 2,2 s, Feuer 17 s, Pause 9 s einschließlich Aufladen.
- **M23, Sounds für den Planetenstrahl (gefunden 25.12.2026, eingebaut in v636):** Silvio nannte die Deneb-III-Mod als Quelle. Dort feuert die Lucifer in `DenebIII-3.fs2` (Ereignis „Lucifer attacking planet“) aus turret18/19 die eigene Waffe `UberBeam`; die Klänge sind aber Standardklänge aus FS2: 184 `BS_up_3.wav` (Aufladen, 5,4 s lang, Aufladezeit 3 s), 125 `beam_shot2.wav` (Abschuss, 3,6 s), 178 `BS_LRed.wav` (Schleife, 2,8 s), 188 `BS_dwn_2.wav` (Ausklingen, 3,1 s). Dazu 88 `boom_2.wav` für Treffer an Schiffen. Aufladen, Schleife und Ausklingen sind byteweise dieselben Dateien wie unsere `beam_lucifer_charge/loop/down` (Prüfsumme gegen `sounds_mine` verglichen) und schon im Spiel; nur `beam_shot2` fehlt und müsste auf den Server. Dateien: `C:\Desktop Portals\fs modding tools\FS2 Original VPs\data\sounds\8b22k`.
- **M23, Aufladeeffekt (Silvio, 25.12.2026: „Dann müsstest du aber auch einen Chargeeffekt einfügen. Die Frage ist, ob man den überhaupt hinter der Lucifer sieht?“), Entwurf gezeigt, Silvio: „das gefällt mir, ja“, gebaut in v636, Urteil offen:** im echten Spiel (v635) nachgesehen: das vorhandene Leuchten (Radius `wf*6,5`) liegt vollständig hinter dem Rumpf. Entwurf gezeigt (`bilder/m23-einschlag/G-Aufladen-Vergleich.png`): Aufladen 3 s, Radius `wf*(12+22*ch)` in drei Lagen (#ff5a18 0,75; #ff9a48 ×0,62; #fff0d0 ×0,42), 150 Funken aus bis zu `wf*36`. Zeiten der Mod (Tabelle): Aufladen 3 s, Feuer 10 s, Ausklingen 3 s, Abstand 25–35 s; gebaut als 3 s / 17 s / 3 s mit allen vier Sounds (`bmStage` in `20_render.js`, `sndBombard` in `12_audio.js`, eigene Pegel `bomb_*`). `beam_shot2.mp3` liegt nicht im Repo, sondern in `/mnt/project-files/sounds-v636/`; fehlt sie auf dem Server, bleibt nur der Abschuss stumm.
- **M23, Leistung (Nightblue Knightmare über Silvio, 25.12.2026, mit v635): „Looks perfect now but the performance on my end is down to ~4 FPS … It starts normally but goes down quickly. And it doesnt recover when the effect is over/going into the next cycle“.** Silvios eigenes Log (v636): kein Ruckler durch den Strahl. Verdacht, nicht nachgestellt: v635 legte den Feuerschein mit `color-dodge` und `multiply` auf das ganze Bild, zweimal bis dreimal je Bild, auch in der Feuerpause; das Spiel nutzt solche Modi sonst nirgends, und manche Rechner müssen dafür das ganze Bild zurücklesen. v637: Feuerschein wird einmal vorberechnet (`bmLand` in `20_render.js`) und nur noch addiert, neue Prüfung `readsNothingBack` (rot gegen v636). In Firefox mit Software-Grafik in der Cloud war der Einbruch nicht zu sehen (v634, v636, v637 etwa gleich). Knightmares Log mit v636 (21:35): bis 1:24 kein einziger Ruckler, dann schlagartig 170 bis 250 ms Zeichenzeit je Bild (Rechnen nur 2 bis 4 ms), und es bleibt auch in M24 bei rund 130 ms, obwohl dort kein Strahl gezeichnet wird. Das passt dazu, dass sein Browser das Spielbild dauerhaft von der Grafikkarte auf den Prozessor umstellt; bewiesen ist es nicht. **Ursache in echtem Firefox 162 nachgestellt (Knightmare: Firefox, GTX 970):** Firefox nimmt eine Zeichenfläche dauerhaft von der Grafikkarte, wenn über mehrere Bilder zu viel Neues auf einmal kommt (Einstellung `gfx.canvas.accelerated.profile-cache-miss-ratio`; mit abgeschalteter Grenze bleibt sie auf der Karte). In der Cloud passiert es schon beim Missionsstart, auch mit v634; der Feuerschein aus v635 war also nicht der einzige Auslöser und als Auslöser nicht belegt. **v638:** dauert das Zeichnen in Firefox über 24 Bilder im Schnitt mehr als 45 ms, legt das Spiel eine neue Zeichenfläche auf (`surfaceTick`, `freshSurface` in `20_render.js`; Maus bleibt an `CVS`, gezeichnet wird auf `SURF`), höchstens alle 5 s, und hört auf, wenn es nicht hilft. Im Firefox der Cloud danach wieder auf der Karte, 3 ms statt über 100 ms je Bild im Spielcode. Andere Browser unverändert. Prüfung „F247 a canvas Firefox has taken off the card is replaced“. Im Log steht dann „new canvas, drawing took … ms“. Offen: Bestätigung von Knightmare mit v638. Fällt v637 bei ihm noch ein: Browser neu starten lassen, Grafikbeschleunigung im Browser prüfen.
- **M23, Leistung, zweite Runde (v639, 25.12.2026).** Knightmares Protokolle (Firefox, GTX 970, startet Firefox vor jedem Durchlauf neu): v637 mindestens 200 lange Bilder, noch bis zum Missionsende um 20 Bilder/s; v638 146, längstes 150 ms, kein Zusammenbruch auf 4 Bilder/s mehr. Das Zeichnen selbst dauert dort nur 10 bis 19 ms, der Rest liegt außerhalb des Spielcodes (Browser/Grafikkarte). v638 erkannte das nicht, weil es nur das Zeichnen maß. v639: Strahl als ein vorgemaltes Bild statt 18 bildlanger Verläufe je Bild, Windungen als Balken statt 660 Striche, Kante des Planeten nur noch beschnitten, wenn eine Welle darüber reicht, unsichtbar schwache Teile entfallen (rund 1.350 auf 800 Zeichenvorgänge). Bild im Vergleich zu v638 praktisch gleich. In Firefox in der Cloud (ohne Grafikkarte) kostet der Effekt etwa ein Viertel bis ein Drittel weniger. Wechsel der Zeichenfläche richtet sich nach der ganzen Bilddauer (ab 40 ms im Schnitt). Protokoll nennt jetzt die Bildrate alle 5 s und jeden Wechsel. **Auf Knightmares Rechner noch nicht bestätigt.** Nebenbei: Prüfung „F222 M23: the planet beam …“ schlug seit v635 fehl, weil sie in eine Feuerpause sah; sie sieht jetzt während des Feuerns hin, Erwartung unverändert.
- **M23, Leistung, dritte Runde (v640, 25.12.2026). Silvio mit seinem eigenen Firefox-Protokoll zu v639: „Das ist der Firefox-Log von mir und selbst ich hab Lags“.** Bildrate dort 58 bis 60 in den Pausen, 48 bis 53 während der Strahl feuert, dazu ein einzelnes Bild mit 150 ms bei 0:19. v640: Glut, Wellen, Staub und Explosionen werden auf drei kleine eigene Flächen gemalt; je Bild wird höchstens eine erneuert, frühestens alle 80 ms, Funken und Strahl laufen weiter in jedem Bild. In Firefox in der Cloud (ohne Grafikkarte) kostet der Effekt gegenüber v638 rund 60 % weniger. Aussehen verglichen: nahezu gleich, der Staub minimal dunkler. Der einzelne Ruckler von 150 ms (auch bei Knightmare mit v638, bei 0:25) liegt außerhalb des Spielcodes und ist **nicht geklärt**; das Protokoll nennt dafür jetzt auch Laden, Feuern und Ausgehen des Strahls. **Im Spiel noch nicht bestätigt.**
- **M23, Leistung, vierte Runde (v641, 25.12.2026). Silvio zu v640: „Ich habe keine Ahnung was du gemacht hast, aber so schlimm wie jetzt war die Performance noch nie“** (Firefox, 9 bis 15 Bilder/s ab der ersten Sekunde, auch in M24 noch 18; Zeichnen 51 bis 111 ms). In echtem Firefox nachgestellt: Firefox nimmt eine Zeichenfläche dauerhaft von der Grafikkarte, sobald mehr als 30 % ihrer Bilder „schlecht“ waren (Quelltext DrawTargetWebgl.cpp, UsageProfile: zu viel Neues im Bild, oder eine Überblendung, die auf der Karte nicht geht). Das passiert leicht beim Laden der Mission. Die Rettung aus v638 (neue Fläche) hatte v639 kaputtgemacht: Sie richtete sich nach der ganzen Bilddauer, hielt langsames Laden für den Ausfall und gab danach für immer auf. v641: richtet sich nur nach der Zeichenzeit (ab 35 ms im Schnitt über 12 Bilder), versucht es nach 1, 2, 4 … höchstens 20 s erneut und gibt nie auf. Nachstellung mit erzwungenem Ausfall: v640 bleibt bei rund 65 bis 80 ms, v641 fällt auf 5 ms zurück. Die drei kleinen Flächen aus v640 lösen den Ausfall im Test nicht aus und bleiben. Der Einbruch auf 4 Bilder/s bei Knightmare (v635/v636) passt zur alten Überblendung, die in jedem Bild als „schlecht“ zählte. **Bei Silvio noch nicht bestätigt.** Lehre: Leistungsänderungen für Firefox immer in echtem Firefox ab Missionsstart messen, mit Blick auf die Zeichenzeit, nicht nur den Effekt allein.
- **M23, Leistung, fünfte Runde (v642, 25.12.2026). Silvio zu v641 (Firefox): „Leichte Ruckler habe ich leider nach wie vor vernommen“** (Protokoll: 60 Bilder/s, zeitweise 52; je einmal 67, 117 und 67 ms). Gefunden:
  - **Alter Fehler in allen Missionen und Browsern, seit es die Treffer-Funken gibt (F190):** Die Farbe mancher Funken (`hotOf()` liefert `rgb(...)`) wurde als Hex gelesen, der Funke warf einen Fehler, und der eine Fehler schaltete das gesammelte Zeichnen der Effekte (F104) für die ganze Sitzung ab; in jedem Bild mit so einem Funken blieben die restlichen Partikel ungezeichnet. Behoben (`spkRGB`), das Protokoll nennt so etwas jetzt.
  - Das gesammelte Zeichnen ist in **Firefox** teuer (50 bis 120 ms je Bild gemessen, ohne 3 bis 5), dort jetzt von Anfang an aus (`&fxgl=2` erzwingt es). In Chrome bleibt es jetzt an, wie in v304/v305 gedacht.
  - Einzelner Ruckler um 0:14 bis 0:25 (110 bis 150 ms): vermutlich die erste Druckwelle, deren Bild (2048 × 1792) dann erst auf die Grafikkarte kam. Bei Silvio kostete ein ähnlich großes Bild früher 119 ms (v301); in der Cloud nicht messbar, also **nicht bewiesen**. Explosionen und Druckwelle werden jetzt wie Rauch und Raketenspur im dunklen ersten Bild übergeben, ebenso alles, was der erste Strahl braucht.
  - Protokoll: neue Zeile „frames over 25 ms“ je 5 s. Szenario „F247 v642 …“ (fällt auf v641 durch). M21 und M23 in echtem Firefox gelaufen.
- **M23, Leistung, sechste Runde (v643, 25.12.2026). Nightblue Knightmare zu v641 (Firefox, GTX 970): „This one was relatively smooth. Cant say for sure, but the last log may have been better“.** Protokoll: 57 bis 60 Bilder/s am Anfang und am Ende, dazwischen 27 bis 41, solange gekämpft wird, auch in den Feuerpausen des Strahls; Spielcode nur 8 ms, 42 ms außerhalb. Verdacht, **nicht bewiesen**: Die 3D-Schiffe werden im Kampf fünf- bis sechsmal je Bild aus der 3D-Fläche ins Spielbild kopiert (am Anfang zweimal), und Firefox zieht dafür jedes Mal die ganze Fläche. Auf der Cloud-Maschine ohne Grafikkarte nicht zu entscheiden. v643 bringt deshalb nur einen Messmodus, `&mess=1`: lässt je drei Sekunden einen Teil weg (3D-Kopie, 3D ganz, Schärfe, Planetenstrahl, Effekte), das Protokoll nennt die Bildrate je Teil und die Bildgröße. Ohne den Schalter spielt v643 wie v642. **Nächster Schritt:** Knightmares Messprotokoll auswerten; bestätigt es die Kopie, alle Schiffe eines Bildes in einem Zug zeichnen und einmal kopieren.
  - **Silvios eigener Messlauf v643 (Firefox, 1200x750, 25.12.2026):** meist 60 Bilder/s. Ganz normal gezeichnet 51 bis 60 (tiefster Wert um 0:36), ohne 3D-Kopie und ohne 3D durchgehend 60, andere Teile 55 bis 60. Passt zum Verdacht, ist bei ihm aber zu knapp für einen Beweis; Knightmares Messlauf steht aus.
  - **Der einzelne Ruckler (117 ms, 0:17) ist in v643 noch da**, außerhalb des Spielcodes, und fiel in ein Stück ohne Effekte (`nofx`, 0:15 bis 0:18). Das in v642 vermutete erste Laden der Druckwelle war also wahrscheinlich nicht die Ursache. Ursache offen.
  - **Knightmares Protokoll v644 (Firefox, 1200x750, 26.12.2026, ohne `&mess=1`, er hat nicht geschossen):** 41 37 29 21 22 29 28 24 20 22 29 24 21 22 22 22 19 21 25 34 60 Bilder/s, deutlich schlechter als v641 (57 60 53 41 34 27 ...). Auffällig: in v641 lief das gesammelte Zeichnen der Effekte am Anfang noch und fiel aus, als ein Treffer-Funke es abschaltete; seit v642 ist es in Firefox von Beginn an aus, und schon die ersten 5 s sind langsam. **Verdacht (nicht bewiesen): v642 hat es für ihn verschlechtert**, die Messung dafür kam aus der Cloud ohne echte Grafikkarte. Dagegen spricht: auch die Spielrechnung selbst brauchte viermal so lange (9,4 statt 2,3 ms je langem Bild), sein Rechner kann also zusätzlich beschäftigt gewesen sein.
  - **v645:** der Messlauf `&mess=1` vergleicht jetzt auch `gl` (gesammelte Effekte) direkt neben `all` im selben Gefecht, und jedes Protokoll nennt die eigene Rechenzeit je Bild. Normales Spiel unverändert. Szenario „F247 v645“ (gegen v644 rot), in echtem Firefox gelaufen. Ergebnis (Knightmare, 26.12.): `all` 23 bis 56 Bilder/s, `gl` 9 bis 46 und damit viel langsamer. v642 war also richtig, mein Verdacht dagegen falsch. Auch ohne 3D-Schiffe, ohne 3D-Kopie, mit kleinerer Auflösung, ohne Strahl und ohne Effekte blieb es bei rund 25 bis 40.
  - **v646, siebte Runde, Ursache belegt:** in echtem Firefox wurden die Aufrufe an den Grafiktreiber mitgezählt. Jede eigene Zeichenfläche, von der gezeichnet wird (Leuchtpunkte, Sterne, Rauch, Explosionen), übergibt Firefox **in jedem Bild neu** an die Grafikkarte: in M23 rund 90 Bilder und 40 MB je Bild. Fertige Bilder gehen jetzt als Bitmap hinüber (`cardPic()`, `61_glow.js`, nur Firefox) und bleiben dort. Dazu sind Farbverläufe, ausgeschnittene Formen und drehende Umrisse des Gefechts (Schiffsklammern, Funken, Trümmer, Raketen, Hüllenbalken, Haltering) vorab gemalte Bilder; einzeln gemessen kosten sie in Firefox rund das 40-Fache eines Bildes. Aussehen im Bildvergleich gleich. Dieselbe Szene (ohne 3D, Software-Grafik): v645 145 ms, v646 75 ms je Bild; übertragene Menge 300 auf 22 MB/s. Szenario „F247 v646“ (gegen v645 rot). **Auf Knightmares und Silvios Rechner noch nicht gemessen, Urteil offen.** Der einzelne Ruckler von rund 117 ms in Firefox ist weiter ungeklärt.
  - **Protokolle v646 von Silvio (26.12.2026):** Brave durchgehend 60. Firefox im ganzen Kampf 60 (v643 noch 54 bis 60), aber die ersten 5 s schlechter: 48 Bilder/s, 50 langsame Bilder (v643: 4), Hänger 63 und 81 ms in Sekunde 1 und 2, jeweils direkt nach „new glow sprite x24“.
  - **v647:** mit der ersten Explosion entstanden zwei Dutzend neue Leuchtfarben auf einmal; seit v646 wurde jede davon auf der Grafikkarte gemalt, zurückgelesen und als Bitmap neu übergeben. Jetzt malt sie in Firefox der Prozessor (`stillCanvas()`), die Farben stehen in `GLOW_WARM`, und Leuchtfarben und Effektbögen gehen schon im Titelbild hinüber (`titleWarm()`). In echtem Firefox gemessen: Herstellen der Bitmaps 172 auf 28 ms. Der Anlaufruckler selbst ist in der Cloud **nicht nachstellbar**; ob es daran lag oder am kalten Start des Browsers (Knightmares v645 hat dieselbe Form, 42 1 ...), zeigt erst sein Protokoll. Es nennt jetzt die langsamen Bilder der ersten 10 s je Sekunde. Szenario „F247 v647“ (gegen v646 rot). Urteil offen.
  - **Protokoll v647 von Silvio (Firefox, 26.12.2026):** Start sauber (1 langsames Bild statt 50), im Kampf 58 bis 60 Bilder/s. Ob das der Lauf nach dem Neustart von Firefox war, ist nicht bekannt. Ein einzelner Hänger von 133 ms bei 0:21. Vergleich aller Protokolle: höchstens einer dieser Art je Lauf bei Silvio, zu wechselnder Zeit (0:14, 0:17, 0:19, 0:21, in v646 keiner), eigene Rechenzeit des Spiels dabei unter 5 ms, kein gemeinsames Ereignis. Vermutung, nicht belegt: Aufräumpause von Firefox. Zurückgestellt, solange es niemanden stört. Offen: Knightmares Protokoll ab v646.
  - **Protokoll v647 von Knightmare (Firefox, 26.12.2026, 03:04):** durchgehend 16 bis 22 Bilder/s, von der ersten Sekunde an, ebenso am ruhigen Anfang von M24 ohne ein einziges Partikel (21; in v641, v644 und v645 dort 56 bis 58). Also kein Kampfproblem mehr, sondern ein gleichbleibender Aufwand von rund 45 ms je Bild, davon 5 bis 13 ms eigene Rechenzeit. Ursache offen: entweder v646/v647 auf seinem Rechner, oder sein Browser oder Rechner war in dem Moment gebremst.
  - **v648:** Messlauf `&mess=1` vergleicht jetzt `all`, `empty` (schwarzes Bild, das Spiel läuft darunter weiter), `oldpics` (Übergabe wie vor v646), `no3d`, `lowres`, `nofx`; `gl`, `nocopy`, `nobeam` sind entfallen (beantwortet). Jedes Protokoll nennt Grafikkarte, eine Testrechnung und die Kernzahl. Lesart: `empty` auch langsam = Browser oder Rechner; `oldpics` schneller als `all` = v646 schadet ihm. Normales Spiel unverändert. Szenario „F247 v648“ (gegen v647 rot), ersetzt „F247 v645“. In echtem Firefox gelaufen.
  - **Protokolle v648 von Silvio (Firefox, 26.12.2026, 14:11 ohne und 14:13 mit `&mess=1`):** Kampf durchgehend 60. Messlauf: `all` 53 60 60 60 60 60, `oldpics` 53 47 45 40 50 60, damit ist v646 auf echter Grafikkarte belegt. **Der Anlaufruckler ist nicht weg:** 39 langsame Bilder in Sekunde 2 und 3 (nach v647 war er in einem Lauf verschwunden), im zweiten Lauf 17. Danach sauber, kein Hänger über 50 ms im normalen Lauf. v647 hat ihn also nicht zuverlässig behoben, Ursache offen; passt zu Arbeit, die Firefox nach dem Start nur einmal macht (Vermutung). Mit Knightmares Messlauf v648 zusammen angehen.
  - **Messlauf v648 von Knightmare (Firefox, GTX 970, 26.12.2026, 23:52):** `all` 57 42 33 40 39 43, `empty` 60 durchgehend, `oldpics` 25 26 19 16 23 38, `no3d` 60 50 40 55 56, `lowres` 41 31 35 39 35, `nofx` 44 41 49 43 42. Rechensumme 42 ms (Silvio 17 ms). Also: Browser und Rechner sind in Ordnung, v646 hat seine Bildrate etwa verdoppelt, die Schärfe macht nichts aus. Es zählt die Zahl der Befehle an die Grafikkarte. Die 3D-Schiffe kosten bei ihm 10 bis 15 Bilder/s, Effekte weniger.
  - **v649 (Urteil offen):** gezählt in einem Gefecht von M23: rund 1900 WebGL-Befehle je Bild, jetzt rund 800. Die vier Puffer jedes Schiffsteils stecken in einem Objekt der Karte (`f3dPartBind`, `vaoX`), nichts wird im selben Schiff zweimal gesetzt. Funken schalten die Mischart nicht mehr einzeln um (140 auf 53 Wechsel je Bild). Aussehen in echtem Firefox Bildpunkt für Bildpunkt mit v648 verglichen: gleich. **Wie viel das bei ihm bringt, ist nicht belegt:** auf der gerechneten Grafik der Cloud war kein Unterschied messbar. Deshalb misst `&mess=1` jetzt `all`, `oldgl` (Schiffe wie vor v649), `no3d`, `nocopy`, `nofx`, `nohud` (ohne Leiste). Szenarien „F247 v649“ (gegen v648 rot).
  - **Messlauf v649 von Knightmare (27.12.2026, 01:26):** ab der ersten Sekunde 22 bis 29 Bilder/s, alle Teile gleich (`all` 26 22 19 22 21 22, `oldgl` 27 22 20 21 20 29, `no3d` 29 27 24 25 24, `nocopy`, `nofx`, `nohud` ebenso). Wie bei v647, anders als bei v648 (Start mit 57). v649 hat ihm also nichts gebracht; ein Zustand, der nicht am Bildinhalt hängt, bremst ihn an manchen Abenden. Gebeten um zwei Läufe direkt nacheinander, Edge und Firefox. Erst danach weiterbauen. `empty` fehlt in v649 und gehört in den nächsten Messlauf wieder hinein.
  - Silvio, 27.12.2026, 01:29: „du sagst jedes mal, dass du es im echten Firefox nachstellst, nur um mir dann immer zu sagen, dass du es nicht nachvollziehen konntest“. Der Firefox in der Cloud hat keine Grafikkarte: er belegt nur, was gezeichnet wird und dass das Bild gleich bleibt, nie die Geschwindigkeit. So auch sagen.
  - **Knightmare in Edge, v649 (27.12.2026, 02:13, GTX 970):** 47 bis 60 Bilder/s, „It has a couple stutter frames but apart from that its smooth in edge“. Derselbe PC in Firefox 47 Minuten vorher 19 bis 29. Also liegt es an Firefox, nicht am PC; die genaue Ursache in Firefox ist unbekannt. Entscheidung bei Silvio (Karte 27.12.): Hinweis auf Chrome/Edge bei langsamem Firefox oder weiter an Firefox arbeiten.
  - **Recherche Firefox gegen Edge/Brave (27.12.2026, Frage von Silvio: „Was macht Brave und Edge besser, rein technisch gesehen, als Firefox?“).** Belegt aus Mozillas Fehlerliste und Quelltext: (1) Firefox schickt jeden 2D-Zeichenschritt einzeln an die Karte (`DrawQuad`), das Bündeln ist nur als Wunsch eingetragen und nicht gebaut (Bug 1953693). Chromium (Edge, Brave) fasst gleichartige Schritte zusammen (Skia `onCombineIfPossible`). (2) Jede Kopie der 3D-Schiffe ins 2D-Bild löst in Firefox eine neue Aufnahme mit Warten aus, Chromium verwendet sie wieder (Bug 2038926, offen; verwandt 1163426, 1938053). Wir kopieren 3 bis 5 Mal je Bild. **Nicht belegt:** dass genau das Knightmares langsame Abende erklärt; in seinem Lauf v649 brachte `nocopy` nichts. Vermutung überfüllter Bilderspeicher (Grenze 256 MB) nicht belegt.
  - Silvio, 27.12.2026, 02:25: „wenn es das allein nicht erklärt, warum suchst du dann nicht weiter, anstatt gleich zu schlussfolgern?“ Karte mit dem Umbau zurückgezogen.
  - **v650 (von Knightmare bestätigt): die Ladeseite malte neben dem Spiel weiter.** Seit v359 malt `loader.html` den Himmel des Titels. Das Spiel ersetzt die Seite mit `document.open()`, die Browser behalten dabei aber `requestAnimationFrame`. Der Himmel (Hintergrund 3000 x 1500, sechs Sternflächen, Planeten, Verläufe) wurde deshalb in jedem Bild des Spiels ein zweites Mal unsichtbar gemalt, in allen Missionen und allen Browsern. Belegt in Firefox 162 und Chromium: die Schleife lief weiter. In Firefox ohne Grafikkarte fraß sie 18 bis 23 ms je Bild auf dem Hauptfaden, nach der Änderung 0. Passt zu Knightmares Protokollen: Zeit fast ganz unter „elsewhere“ (nicht `draw`), gleich egal welcher Teil des Spiels wegbleibt, auch im ruhigen M24. Der Wechsel zwischen guten und schlechten Abenden passt dazu, dass Firefox eine Zeichenfläche dauerhaft von der Karte nimmt (hier die der Ladeseite); das ist **Vermutung**, sein Lauf mit v650 ist die Bestätigung. Edge behält Zeichenflächen auf der Karte. **Warum es nie auffiel:** alle Messungen in der Cloud starteten das Spiel ohne Ladeseite. Lehre: Tempo immer über die echte Ladeseite prüfen.
    Dazu: Hintergrund und Planeten, die die Ladeseite als Zeichenfläche übergibt, gehen jetzt auch als fertiges Bild an die Karte (`cardPic`). Neue Prüfstufe `ladeseite` (`loadersim.js`, gegen die alte Ladeseite rot).
  - Knightmare, 27.12.2026, 02:47, v650 in Firefox: „Its good / Same as the Edge one“. Sein Protokoll (M23, normales Spiel): 31 bis 60 Bilder/s, meist 40 bis 55 (v649: 19 bis 29, das war allerdings der Messlauf; Edge v649: 47 bis 60). Schwächste Stelle weiter die dichte Schlacht um 1:25 bis 1:30, größter Einzelruckler 217 ms bei 0:16.
  - Zurückgestellt: das ganze Feld selbst über eine WebGL-Fläche zeichnen (nur, falls v650 nicht reicht).
  - **Nächste Kandidaten, falls es nicht reicht:** jede 3D-Kopie ins Bild kostet einzeln (in der Cloud gemessen, 4 bis 5 je Bild: Schiffsgruppen, Spieler, Zielbild); die Leiste malt jedes Bild rund 40 Texte neu.
- **Aufnahme-Modus v644 (25.12.2026). Silvio: „Ich würde den Effekt gerne mal aufzeichnen mit OBS. Kannst du mir dafür eine Version dieser Mission mit einem unsichtbaren Spieler und ohne Gegner, nur mit der Lucifer und ohne Statusbar oben machen?“** Gebaut als Adress-Schalter `&m=23&film=1` (`FILM`, `filmStrip` in `30_waves.js`): nur Lucifer und ihr Schuss, keine Flüchtlinge, keine Besprechung, keine Leiste, kein Mauszeiger, endet nicht. Pfeiltasten bewegen die Kamera, Übersicht, Vollbild, Ton und Pause gehen weiter. Ohne den Schalter ist die Mission unverändert. Prüfung: Szenario „F247 v644“ (gegen v643 rot). In echtem Firefox und in Chromium angesehen. Urteil offen.
