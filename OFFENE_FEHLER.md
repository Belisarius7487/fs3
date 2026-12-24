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
| F238 | **FS1 Runde 7 (M31 The Great Hunt, M32 Good Luck), v617.** M31 „passt soweit“ (24.12.2026), M32 Urteil offen. M31: drei Aufgaben nacheinander mit je einem Knopf (Bastion, Ursas (4/4), Sol node), keine Sperren mehr. M32: vier Ursas, Alpha und Beta begleiten sie, Angriff nach 50 s, eine Harbinger je Reaktor (global), rote Uhr. Messwerte und Entscheidungen in F238. |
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
| F239 | **Abschluss des FS1-Arks nach M32 und Auswahl im Hauptbildschirm** (Silvio, 24.12.2026, Idee, kein Bau-Go; vorher waren Nachbrenner und Countermeasures geplant): „Meine Idee war, dass wir im Hauptbildschirm später eine Auswahl haben, wo der Spieler auswählen kann ob er den FS1, den STR oder den FS2-Strang oder direkt das Endlosspiel beginnen will. Für das Ende der FS1-Finalmission würde ich mir wünschen, dass das FS1-Logo mit einem kleinen Glückwunschtext, den Statistiken aus diesem Strang für den einzelnen Spieler und die Auswahl kommt, womit er weitermachen möchte.“ |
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

## F238 — FS1 Runde 7: M31 The Great Hunt, M32 Good Luck (24.12.2026), v617, M32 Urteil offen

**Gültiger Stand v617** (Bau-Go Silvio, 24.12.2026, 03:18: „Ja, das passt. Ich will ins Bett gehen. Kannst du bauen, wenn der PC aus ist?“). Alles darunter ist Vorgeschichte.

- **M31:** (1) Bastion mit Alpha und Beta schützen, Knopf „Bastion“ (blau); die neun Staffeln der Originalmission kommen nacheinander, jede, sobald von den vorigen höchstens zwei Schiffe übrig sind. (2) 3 s nach dem letzten Abschuss starten die vier Ursas und fliegen ohne Halt zum Knoten, Knopf „Ursas (4/4)“ (blau, alle durch = Erfolg, einige = Teilerfolg, keine = Fehlschlag); Aries, Durga, Genma und Kali greifen sie an, die Prophecy springt daneben ein. (3) Erst wenn die Ursas durch oder zerstört sind, öffnet der Knoten, Knopf „Sol node“ ohne Farbe. Aries, Durga, Genma und jede der drei Kali-Wellen sind zwei statt drei Schiffe: mit drei brachte auch ein guter Prüfspieler kaum je alle vier durch.
- **M31 gemessen:** Ursas starten nach rund 40 bis 55 s, der Flug dauert rund 17 s, Missionsende nach 60 bis 85 s. Guter Prüfspieler (ein Abschuss alle 3 s) 5 von 5 Läufen alle vier Ursas durch, mittlerer (alle 6 s) zwei bis vier, untätiger zwei bis drei. Fliegt der Spieler nicht in den Knoten, endet die Mission nach 60 s als verfehlt. Die Bastion ist kaum in Gefahr (nie unter 95 %), das weiß Silvio.
- **M32:** vier Ursas warten links, werfen bis zum Angriffsbefehl (50 s) keine Bomben; Alpha und Beta begleiten sie, Epsilon den Spieler. Dragons nach der Uhr (seit v617 acht Wellen zu dritt alle 6 s, vorher drei zu neunt): kamen sie nach Abschuss, holte jeder Abschuss die nächste Welle schneller auf die Ursas und Helfen schadete. Manticores mit 15 s Pause (neues Einheitenfeld `repGap`). Rote Uhr „Lucifer reaches Sol“, 155 s, sie springt 2 bis 3 s vor Ablauf ab.
- **M32 gemessen:** Reaktoren fallen zwischen 53 und 65 s, Missionsende nach rund 70 s. Prüfspieler vor den Ursas mit Abschüssen: 12 von 12 gewonnen; ausweichend mit gezählten Treffern: 7 von 8 gewonnen, dabei meist ein bis drei eigene Tode. Wer direkt neben den Ursas bleibt, zieht das Feuer auf sie (1 von 12 Läufen verloren, meist überlebt eine Ursa weniger). Ein untätiger Spieler gewinnt meistens trotzdem (11 von 12). Mit 12 Dragons je Welle waren alle Flügelmänner nach 50 s tot und auch gute Läufe gingen verloren.
- **Silvio zu v615 (24.12.2026, 14:39):** „M31 passt soweit. In M32 machts keinen Sinn, dass die Ursas anfangs einfach starr am linken Rand stehen bleiben und gar nichts machen.“ Karte an ihn: kreisen und sich wehren (Nachbau: 11 von 12 gewonnen) oder ab Start langsam anfliegen (7 von 12, Dragons müssten weniger werden). Im Original haben sie den Befehl stillzustehen. Greifen sie sofort an, ist die Mission nach gut 12 s entschieden.
- **Silvio zu v616 (24.12.2026, 15:14):** „Jetzt drehen sie Kreise und wehren sich immer noch nicht. Zudem sind die Abstände zwischen den ersten Gegnerwellen zu groß bevor die Ursas losfliegen“ **Gebaut in v617, Urteil offen.** Ursache 1: in v616 zielten sie zwar auf Jäger, ihre festen Geschütze zeigten aber nur entlang der Schleife; nur auf 38 von 77 Annäherungen folgte binnen einer Sekunde ein Schuss. Jetzt dreht sich ein wartender Bomber auf den nächsten Jäger (bis 400 m, höchstens 200 m neben der Schleife) und beschießt ihn, danach zurück in die Schleife: Antwort auf 41 von 49. Patrouillen anderer Missionen bleiben unverändert. Ursache 2: drei große Wellen (0/20/38 s) waren nach wenigen Sekunden tot, bis zu 15 s ohne Gegner. Jetzt dieselben 24 Dragons in acht Wellen zu dritt alle 6 s, höchstens 5 s ohne Gegner. Gemessen: 19 von 24 Läufen gewonnen, wenn der Spieler vor den Ursas bleibt; dicht bei ihnen 5 von 10. Abweichung vom Original: acht statt drei Arjuna-Wellen.
- **Silvio zu v617 (24.12.2026, 15:53/15:54):** „Es ist schon beeindruckend schnell“, „Die 5 Reaktoren fallen in den ersten 15 Sekunden, sobald die Ursas ihre Bomben abfeuern“ **ENTSCHIEDEN (16:07): „Ich denke wir können es lassen wie es jetzt ist.“** Alle vier Ursas greifen weiter zusammen an, wie im Original. Nicht wieder vorschlagen.
- **ENTSCHIEDEN (Karte, 24.12.2026, 14:47): „Kreisen und sich wehren“. Gebaut in v616, Urteil offen.** Die Ursas fliegen links Schleifen (rund 240 m lang) und richten ihre Bordgeschütze bis zum Angriffsbefehl auf den nächsten Jäger; vorher zielten sie auch dann auf die Lucifer, wenn ein Jäger neben ihnen war. Dragons 8 statt 9 je Welle, weil die Schleifen sie etwas gefährdeter machen. Gemessen: 20 von 20 Läufen gewonnen, wenn der Spieler vor den Ursas bleibt, im Schnitt bleiben zwei bis drei Ursas. Bleibt er dicht bei ihnen, 6 von 10. M31 nachgemessen, gleiche Ergebnisse.
- **M32 offen:** Sind alle vier Ursas zerstört, läuft die Mission bis zum Absprung der Lucifer weiter (bis zu 85 s unter Feuer). Silvio gefragt.
- **Global geändert (v615):** Harbinger mit dem Subsystem-Faktor 16 der FS1-Tabelle, auch in M29 und für den Spieler (GRUNDREGELN 3, Ausnahme); M29 nachgespielt, gleiche Ausgänge. Bomber mit Missionsbomben werfen nur bei Angriffsbefehl. Ein Knopf mit Zähler `heil` gilt nicht mehr sofort als erfüllt.
- **`warpsim` 31-32:** 15 Tempofunde derselben bekannten Art wie in v613 (ein Schritt Stillstand beim Absprung, Manticore beim Einsprung), nicht geändert.
- **Prüfungen:** Szenarien „F238 M31/M32“ an den neuen Ablauf angepasst, an v614 fallen sie durch. Der Nachbau beurteilt den Uhrknopf nicht mehr (Anzeige, kein Auftrag).

### Vorgeschichte (v613, v614 und die Gespräche)

Entwurf mit allen Entscheidungen: `/mnt/project-files/umbau/neubau/Runde7-Entwurf.md`. Originale: `fs1/sm3-08a.fs2`, `fs1/sm3-09a.fs2`.

**Silvios Worte:** M31: „Wichtig wäre, dass die Mission nicht zu früh enden kann bspw. dadurch, dass der Spieler in den Sprungknoten fliegt.“ „Im Original war die Entfernung zum Sprungknoten und die Gefahren die sich bis dahin dem Spieler in den Weg stellten, das, was die Mission ausgemacht hat. [...] Ich will aber, dass die Mission packend bleibt.“ Zu den drei Sperren: „Müssen wir austesten. So rein vom Lesen her, würde ich sagen das passt. Wie es sich spielerisch dann verhält, sehen wir nach dem bau.“ M32: Alpha und Beta jagen nur die shivanischen Jäger; die Lucifer springt an ihrem Zielpunkt ab; keine Planeten oder Sonnen.

- **Silvio zu v613, M32 (24.12.2026, 01:47), gebaut in v614, Urteil offen:** „M32 ist unschaffbar, weil die Flügelmänner schneller abgeschossen werden als sie die Reaktoren zerstören können.“ Nachgemessen: alle 15 Begleiter waren nach 25 bis 40 s tot, rund zwei Drittel des Schadens kam von den Geschützen der Lucifer; Delta kam meist auf 0 bis 1 Reaktor. Schwache Türme wie im Original ändern daran fast nichts, Nachschub scheidet aus (in den Subraum kann nichts folgen, Silvio, v170). **v614: sechs statt vier Ursas ab Start.** Sieben Läufe ohne eingreifenden Spieler: viermal alle fünf Reaktoren nach 31 bis 37 s, dreimal blieb einer stehen. Fünf Ursas ließen meist ein bis vier Reaktoren übrig, acht siegten nach 33 s.
- **Silvio zu v614, M32 NICHT abgenommen (24.12.2026, 02:20):** „du hörst jetzt bitte auf irgendwelchen Blödsinn anzunehmen und auf gut Glück zu bauen. Wo ist der Timer? Wieviele Schiffe fliegen diese Mission im Original etc?“ Sein Protokoll: 9 Tode in 1:10, alle 17 Begleiter verloren, 48 Abschüsse, Schaden an ihm 429 durch Raketen und 398 durch Geschütze. **Nichts bauen, bis er über den Vergleich entschieden hat.** Nachgelesen in `fs1/sm3-09a.fs2` gegen v614:
  - Eigene: Original 16 (4 Hercules mit Spieler, 4 Ulysses, 4 Thoth, 4 Ursa), v614 18 (sechs Ursas, eigene Annahme, nicht gefragt).
  - Gegner: Original Lucifer, 3 Dragon in 3 Wellen mit 35 bis 45 s Pause, 3 Manticore in 99 Wellen mit 10 bis 20 s Pause. v614: Dragons nach 3 s, Manticores sofort ersetzt. Die Pausen fehlten im Entwurf und wurden Silvio nie genannt.
  - Raketen: Im Original hat keine Seite der Shivaner welche (Jäger ohne Sekundärwaffen, Raketentürme mit 0 Schuss). Die zwei Strahltürme der Lucifer sind leer, 11 Türme tragen den schwachen Laser.
  - Uhr: Original springt die Lucifer nach 617 s ab (8+8+8+179+240+120+54), Command sagt 7, 3 und 1 Minute an. v614 springt nach 155 s ab, ohne jede Anzeige.
  - Die alte abgenommene Fassung (F164, v404) hatte eine sichtbare Uhr als roten Knopf (120 s), höchstens 7 Gegner zugleich und Rückkehr neben der Lucifer. Alle drei fielen beim Neubau weg.
- **Silvio, 24.12.2026, 02:24, zu M32:** „Solange ständig was auf mich feuert, komm ich nicht dazu die Reaktoren auszuschalten, was ohnehin nicht meine Aufgabe als Spieler ist, sondern der Schutz meiner Bomber. Wie soll ich das schaffen?“ Also: Die Reaktoren sind Sache der Ursas, der Spieler schützt sie. An Probekopien gemessen (nichts gebaut), vier Ursas, der Prüfspieler schießt nie auf Reaktoren:
  - Originalpausen, keine Raketen, Lucifer normal bewaffnet: 0 von 3 Läufen gewonnen, alle Ursas tot nach 33 bis 44 s.
  - Dasselbe mit schwachen Lasern: 3 von 5 gewonnen, unabhängig davon, ob der Spieler schützt.
  - Der Schaden an den Ursas kommt dort zu über 90 % von den Geschützen der Lucifer. Dagegen kann der Spieler nichts tun.
  - Lucifer feuert nicht: 8 von 8 gewonnen nach 40 bis 46 s, alle vier Ursas überleben, auch bei untätigem Spieler und mit den Jägern aus v614. Dann ist es zu leicht und zu kurz.
- **Silvio, 24.12.2026, 02:35, zu M32:** „Schweigen die Geschütze der Lucifer von Anfang an, dann ist es zu leicht. Schweigen sie nicht, dann wird diese Mission ein Schlachtfest gegen meine Flügelmänner und mich. Und solange zusätzlich noch ihre Jäger gegen mich und meine Flügelmänner losgehen, wird dies ebenso ein Schlachtfest, weil ein Lasertreffer ausreicht, um meine Jäger, und zwei Lasertreffer gegen meine Bomber ausreichen, um sie auszuschalten“. Nachgemessen (nichts gebaut):
  - **Bombe:** Die Harbinger dieser Mission hat im Original den Faktor 20 gegen Subsysteme (3200 × 20 gegen 8680 je Reaktor), eine Bombe je Reaktor genügt also. Bei uns sind es seit v613 drei, zusammen 15 von 16 Bomben. Deshalb stehen die Ursas viel zu lange im Feuer. GRUNDREGELN 3 („in FS1 keine Schadensfaktoren“) steht dem entgegen, Silvio muss das entscheiden.
  - **Ein Treffer:** Im Nachbau hält eine Hercules 6 und eine Ursa 12 Treffer eines Lucifer-Lasers aus (Original 5 und 10), der Spieler 5. Die Treffer kommen so dicht, dass es wie einer wirkt. Seinen Befund im Spiel damit nicht als widerlegt behandeln.
  - **Probe mit Anflugphase:** Ursas warten links, Flügelmänner bleiben bei ihnen, die Jäger greifen die Ursas an, keine Raketen, eine Bombe je Reaktor, Lucifer normal bewaffnet. Angriff nach 70 s: alle sieben Hercules/Ulysses leben bis dahin, die Reaktoren fallen 4 bis 13 s nach dem Angriffsbefehl. Mit 3 Manticores gewinnt auch ein untätiger Spieler, mit 5 und sofortigem Nachschub verlor er einen von zwei Läufen, mit schützendem Spieler ein Lauf gewonnen. Jägerzahl noch auszumessen.
- **Regelprüfung und Messung M32 (24.12.2026, 03:00; Silvio: „verstößt etwas davon gegen unsere Regeln?“, dann „ich weiß es nicht“; nichts gebaut, Entscheidung offen):** Gemeinsam für alle Fassungen: vier Ursas, Lucifer und Jäger mit Standardbewaffnung samt Raketen, Manticores bleiben bei der Lucifer mit 15 s Pause, Dragons mit 8 s Pause, Angriff der Ursas nach 50 s (nur die Sekunden geändert, erlaubt).
  - Ganz nach Regeln (drei Bomben je Reaktor, Alpha/Beta jagen die Jäger): 0 von 2 gewonnen, alle Flügelmänner tot nach rund 25 s.
  - Nur eine Bombe je Reaktor: 4 von 4 gewonnen, Flügelmänner trotzdem nach rund 25 s tot.
  - Eine Bombe je Reaktor und Alpha/Beta begleiten die Ursas: 6 von 6 gewonnen (zwei davon mit 3, vier mit 6 Dragons je Welle), nach 60 s leben noch 2 bis 6 von 7. Epsilon fällt früh. Auch mit untätigem Spieler gewonnen, also noch zu leicht: über die Zahl der Dragons nachstellen.
  - Nötige Ausnahmen also zwei: Bombenfaktor gegen Subsysteme (global, betrifft M29 und M31 mit) und Begleitung statt Originalbefehl.
- **ENTSCHIEDEN M32 (Silvio, 24.12.2026, 03:03):** „Ok, dritte Fassung ist es dann.“ Also: vier Ursas, Lucifer und Jäger mit Standardbewaffnung samt Raketen, Angriff der Ursas nach 50 s, eine Harbinger je Reaktor (global, Ausnahme zu GRUNDREGELN 3), Alpha/Beta begleiten die Ursas (Ausnahme zu 5/6), Dragons-Zahl ausmessen, sichtbare Uhr. **Gebaut wird erst, wenn M31 besprochen ist.**
- **M31, Silvio dazu:** „Bevor du baust, müssen wir aber noch über M31 sprechen, denn es ist nicht klar welche Aufgabe der Spieler dort hat“. Nachgelesen: In v614 steht bis zum Ende der ersten Staffeln gar kein Knopf, danach nur „Sol node“ ohne Farbe, obwohl der Knoten noch gesperrt ist. Das Original hat drei Aufträge: „Escort the Bastion to the Jump Node“ (ab Start, entfällt nach der Zerstörung von Arjuna), „Reach the Subspace Node“ (ab dann) und die Anzeige „Escort Delta to Node“. **Die Auskunft an Silvio vom 23.12., das Original habe keinen Ursa-Auftrag, war falsch**, seine Entscheidung „ohne Knopf“ beruhte darauf.
- **M31 neuer Ablauf (24.12.2026, 03:16), noch kein Bau-Go:** Silvio: „Ich verstehe die Begrifflichkeit einer Sperre nicht bei einem Spielfeld unsere Größe. Die Bomber brauchen nicht lange von der Bastion zum Sprungknoten, also was für eine Sperre?“ Die Sperren entfallen (gut 1.400 m, rund 85 m/s, unter 20 s Flug). Vorschlag: (1) Bastion gegen die Wellen beschützen, Ursas noch im Hangar; (2) danach starten die vier Ursas und fliegen ohne Halt zum Knoten, die letzten Staffeln greifen sie an; (3) der Knoten öffnet für den Spieler erst, wenn die Ursas durch oder zerstört sind. Silvio dazu: „das passt schon eher“. Vorgeschlagene Knöpfe: Bastion (blau), Ursas (4/4) (blau, Gruppenregel), Sol node (ohne Farbe, erst wenn offen), noch nicht bestätigt.
- **M31:** Drei Sperren aus den Originalstaffeln, die Ursas rücken Stück für Stück nach, der Knoten öffnet erst nach der letzten. Gemessen: starker Spieler 116 bis 122 s, schwacher 123 bis 131 s, untätiger 196 bis 204 s (Auftrag verfehlt).
- **M32:** Die Lucifer springt nach 155 s ab (Auftrag verfehlt), wenn nicht alle fünf Reaktoren zerstört sind; ein treffender Spieler schafft es nach 112 bis 142 s, der schwache Prüfspieler (20 Schaden je s) schafft es nicht. Subraum: Tunnel, keine Sonne, kein Planet, keine Schilde (niemand).
- **Abweichungen vom Entwurf, durch Messung:** M31 shivanische Staffeln um je ein bis zwei Jäger kleiner und verlorene eigene Staffeln einmal ersetzt (die Flügelmänner waren sonst nach rund 35 s alle tot, wie M29); Epsilon wird ersetzt, solange eine Sperre steht (sonst endete die Mission bei einem untätigen Spieler nicht immer); Knoten 100 m weiter links, damit er ganz im Feld liegt; Prophecy tiefer, damit der Weg frei bleibt.
- **M32 Geschütze der Lucifer:** Der Entwurf nannte die schwachen Lasertürme der Originalmission. Das widerspricht GRUNDREGELN („kämpft immer mit seiner Standardbewaffnung“), gebaut ist die Standardbewaffnung. Für den Spieler bleibt gemessen etwa gleich viel Reaktorschaden übrig.
- **Global geändert:** Reaktor = 1,085 % der Hülle laut Tabelle statt fest 4000; Bomben eigener Bomber rechnen mit dem Datenblatt-Schaden; keine Schilde im Subraum; `abzug` schließt einen offenen Knoten; Ersatzstaffeln kommen beim Trägerschiff heraus.
- **Prüfungen:** neue Szenarien „F238 M31/M32“ in `fieldsim.js` ersetzen die von F162 bis F164, die Uhr, Staffeln und Rückkehrpunkt der alten Missionen maßen. Prüfspieler in `tools/abgleich.js` beschießt jetzt Reaktoren und fliegt in einen offenen Knoten.
- **`warpsim` 31-32 meldet Tempofunde** derselben Art wie bei M28 und M30 in v612: Manticore beim Einsprung, Typhon nach dem Einsprung, kleine Schiffe beim Absprung im Knoten. Nachgemessen: beim Absprung steht ein kleines Schiff genau einen Schritt (0,01 s) still, dann läuft es weiter in den Wirbel. Gemeinsamer Ablauf, nicht geändert.
- **Nicht gesehen:** die echten Modelle (Entwicklungsserver aus der Cloud nicht erreichbar).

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
