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

## Lage — als Erstes lesen (Stand 5.12.2026, v426, **M1 bis M39 abgenommen** (STR-Runde 1, F173, am 4.12.2026);
Besprechungen und Auftragsknöpfe in allen Missionen abgenommen; offen an
Urteilen: F159. **Der FS1-Strang ist damit abgeschlossen.** „The End"
(`fs1/sm3-10a.fs2`) wird **nicht** gebaut — Silvio, 2.12.2026: „The End ist
eine Cutscene in Freespace 1 ohne Handlung, nur Erzählung und darum ist der
FS1 Strang mit M34 abgeschlossen". **Der STR-Strang läuft: M35 bis M39 abgenommen (v422), Runde 2
(M40 bis M44, F174) ist in v423 gebaut und wartet auf Silvios Urteil. Vor jedem Entwurf die Prüfliste in CLAUDE.md, Abschnitt 8, lesen.**)

**Diese Übersicht wird bei jeder Änderung mitgeführt** (Silvio,
16.11.2026: „Bitte Änderungen in Zukunft immer so hinterlegen, dass sie in
einem neuen Chat direkt bemerkt werden“). Wer hier etwas einträgt, trägt
es auch unten in den Abschnitt des Punktes ein — und umgekehrt.

**Gebaut und ausgeliefert, Silvios Urteil fehlt noch:**

| Punkt | Worum es geht | gebaut in |
|---|---|---|
| F177 | **Frachter und Transporter bewegen sich nicht wie voll bewegliche Schiffe, Kisten zu klein für die Poseidon — STR-Bau gestoppt** (Silvio, 5.12.2026, nach dem Test von M40 in v425, mit zwei Bildern: „M40 gerade getestet und du hast es leider absolut nicht verstanden. Der Azrael Transporter bspw. gewegt sich nach wie vor mit ein und derselben Ausrichtung statt sich wie ein voll bewegliches Schiff zu verhalten. Der Chronos bewegt sich auch viel zu seltsam. Die Frachtkisten der Shivaner sind nach wie vor viel zu klein für die Poseidons. Ich bin es ehrlich gesagt leid sowas Mission für Mission anmerken zu müssen. So kommen wir nicht weiter. Du baust nichts mehr am STR-Strang bis wir keine Lösung, die ich ingame nachsehen kann gefunden haben. Zur Not müssen wir eben alle Kleinschiffe und Container ingame nebeneinanderstellen, damit wir das endlich gelöst bekommen.“). Auf die Rückfrage, ob sie wie Jäger fliegen sollen (5.12.2026): „so fliegen sollen wie die Jäger im Spiel (Nase immer in Flugrichtung, Kurven in jede Richtung, auch nach oben und unten, nur langsamer und mit weiteren Bögen - genau so. Frachtkisten, wenn sie welche andocken und wenn sie damit fliegen dürfen nicht anfangen sich anders zu verhalten (seltsame Drehungen, die das Schiff gar nicht macht oder falsch angedockt sein). Die Größen der Frachtkisten müssen auch stimmen, damit sie nicht zu groß sind, um in die Ankerpunkte zu passen und auch nicht zu klein, sodass man sie kaum sieht“. Zur Größe der Kisten (5.12.2026, mit zwei Bildern der SAC 2 aus FRED2): „Ich habe gerade in FRED2 nachgesehen, die SC 5 ist recht klein. Die SAC 2 eignet sich besser um vom Poseidon transportiert zu werden. Ich möchte nicht, dass Frachtkisten künstlich ihre Größe geändert bekommen, um in die Ankerpunkte zu passen. In Freespace passen sie ja auch.“ Die SAC 2 gibt es im Spiel noch nicht (kein Eintrag in `hlp_mounts_final.json`, kein Modell). Silvio wählte auf der Karte „Nein, erst besprechen“ statt sofort eine Vergleichsansicht zu bauen, nach der Besprechung „ja“ zur Vergleichsansicht als eigener Testschalter. **v426 (gebaut, Urteil fehlt):** Testschalter `&m=92` (keine Mission, keine Gegner): alle Frachter, Transporter und Kisten von FS1 und STR in wahrer Größe nebeneinander, zwei Reihen mit jedem Paar, das die Missionen andocken, und eine Runde, auf der Frachter mit Kiste endlos Kurven fliegen. SAC 2 neu (Modell als ZIP `models/fcsac2/…`, Länge 27,35 m). Alle Größenfaktoren von v425 an Kisten entfernt (M18, M38, M39). Frachter und Transporter steuern überall wie Jäger (`frSteer`, `31_dock.js`): Drehrate aus ships.tbl ($Rotation time), Nase in Flugrichtung, nie seitwärts, langsamer in engen Kurven, aber nie unter 40 % (weite Bögen statt Drehen auf der Stelle); auch beim Anflug an eine Kiste (erst auf Höhe neben der Kiste, dann auf der Linie zum Andockpunkt) und auf der Flucht. Beim Umklappen über die Senkrechte rollt der Frachter samt Kiste eine halbe Rolle zurück statt zu springen (`frPose`, `frRollP`; vorher sprang die Kiste 16 px); die Kiste dreht und rollt mit ihr als ein Körper (`carryCargo`). Silvio aus FRED (5.12.2026): „sie liegt längs“ und mit Bild der Chronos von oben: „laut FRED müsste es passen“. Nachgemessen: zwischen den Endblöcken der Chronos 55 m, TAC 1 58 m; FreeSpace setzt die Andockpunkte aufeinander, die Enden ragen 1–2 m in die Blöcke. v426: an einer Kiste dürfen die letzten 2 m jedes Endes im Rumpf liegen (`DK_CLIP_M`, `dkMeet`), die TAC 1 liegt in wahrer Größe längs (docksim 0,8 von 50,1). Prüfungen, die die alte Wende auf der Stelle (`turnP`) oder die alten Größenfaktoren erwarteten, sind auf Silvios neue Regel umgestellt (fieldsim FS1 M3, FS1 M13 F53, FS1 M18 v278, F173 M38, F173 M39); jede fällt in v425 durch. Weiter rot wie schon in v425: FS1 M14 (shieldDrawn, reactorsHidden), FS1 M16 (playerHurt), M23 (sheArrives). **Tragliste (Silvio, 5.12.2026, nach v426 in `&m=92`, Screenshot mit Farbpunkten):** „Bitte nichts weiter bauen bis ich es sage, denn ich mache gerade eine Liste der Container […] Manche sind nämlich einfach zu klein oder zu groß. Beispiel: Ein Bast wird niemals einen SAC 2 tragen können“. Gelesen und von ihm bestätigt: SC 5 tragen Isis, Elysium, Mephisto, Bast; VC 3 Isis, Elysium, Bast, Ma'at; VAC 4 Elysium, Ma'at; SAC 2 Poseidon, Asmodeus; TC 2 und TSC 2 Poseidon, Chronos; TAC 1 nur Chronos. „Satis: Trägt nie Container. […] Azrael: ist ein Transporter und kann das auch nicht.“ Damit gelten nicht mehr: Poseidon mit SC 5, VC 3 oder VAC 4; Chronos mit VC 3 oder VAC 4; Asmodeus mit SC 5 (betrifft u. a. M8, M18, M43). **Kein Bau, bis Silvio es sagt** | v426 |
| F176 | **M41 komplett umbauen; Container und Frachter verhalten sich falsch, auch in früheren Missionen** (Silvio, 4.12.2026, mit Bild vom Pausenfenster von M41 in v424: „M41 müssen wir komplett umbauen, denn die Mission ist viel zu kompliziert und verlangt dem Spieler viel zu viel ab für eine Mission. Zudem stimmen etliche Punkte nicht, wie bspw. das Verhalten der Shivanischen Frachtcontainer, das Flugverhalten der Frachter, was auch vorherige Missionen betrifft und ich bin drauf und dran den gesamten STR-Strang einzustampfen. Du hast so ziemlich alles ignoriert was ich mir gewünscht hatte.“). Auf die Rückfrage (4.12.2026): „Größe der Frachter ist nicht einheitlich. manche sind zu groß, manche zu klein. Shivanische Frachtkisten sind für Shivanische Frachter passend, aber für Terranische zu klein, weil die Frachter unterschiedlich groß gezeichnet werden, statt sich immer am Originalmodell zu orientieren. Frachter fliegen nicht wie Kleinschiffe, sondern einfach immer noch starr gerade aus. Der chronos, der an der ratna andocken soll, fliegt, obwohl seine Schnauze nach links ausgerichtet ist, senkrecht nach unten und so vieles mehr was wieder etliche Bauzyklen brauchen wird, um es zu fixen und ich kann einfach nicht mehr. Du sollst mir das Leben leichter machen und nicht massiv schwerer.“ **Gebaut in v425: ein Maßstab für Frachter, Transporter und Container (Silvios Wahl), Drehen beim Andocken, Flucht zum Sprungknoten, Einspringen mit der Nase voran. Offen: Umbau von M41 (Plan folgt) und die SC-5-Kiste, die in der Poseidon verschwindet** | v425 |
| F175 | **Fracht aus der falschen Ära in M41 und M43** (Silvio, 4.12.2026, mit Bild der SFr Lalitha: „Wieso hat die SFR Lalitha einen FS2-Ära Frachtcontainer? Wir sind nicht im FS-Strang. Wofür habe ich den Objekten vor MONATEN schon Ära-Flags gegeben, wenn du sie einfach überall wo es nur geht ignorierst?“). Derselbe Fehler wie F124 in M21. Behoben mit `fcsc5`; dazu prüft `swtest` jetzt die Ära-Angaben jedes Rumpfes. Die Anubis bekam auf Silvios Wahl das STR-Flag | v424 |
| F174 | **STR-Runde 2: M40 bis M44** nach `str06` bis `str10`. Entwurf `/mnt/project-files/str/Runde2-Entwurf.md`, von Silvio am 4.12.2026 freigegeben („dann können wir denke ich bauen“). Seine Vorgaben wörtlich im Abschnitt F174. Gebaut, im Nachbau bis zum Ende gespielt; was dabei angepasst wurde und was gemessen ist, steht im Abschnitt F174 | v423 |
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
| — | Eine Prüfung, die eine doppelt belegte Missionsnummer von selbst meldet (siehe Nachtrag v333 unter F129). Angeboten am 19.11.2026, Silvios Entscheidung fehlt noch |
| F132 | `warpsim` meldet bei jedem absprungenden Jäger einen „stop“ (Tempo fällt beim Aussprung schlagartig auf null). Das ist vermutlich genau das gewollte Verhalten — beim Absprung bleibt die Position stehen und nur das Bild fährt in den Wirbel —, also prüft `warpsim` hier wohl das Falsche. Besteht schon in v333 (M19, abgenommen); am 19.11.2026 beim Bau von M24 aufgefallen. **23.11.2026 (v345):** dieselbe Prüfung meldet jetzt auch den umgekehrten Fall — bei den sechs Konvoischiffen von M26 springt das **Bild** im ersten Bild des Wirbels um rund 5 Bildpunkte vor (2,56 → 5,12). Der Rumpf steht dabei still (im Spiel nachgemessen: Querfahrt gesperrt, Bahnantrieb 0). Es ist also wieder das Bild, das mit Anlauf in den Wirbel fährt, und nicht das Schiff . **28.11.2026 (v385):** dieselbe Prüfung meldet einen dritten Fall — ein Transporter, der zum Andocken einspringt, steht im Wirbel still und fährt beim Schließen schlagartig auf 0,88 Bildpunkte je Schritt an (M30: Omega 1 und Omega 2). **28.11.2026 (v388):** in M31 melden dieselben beiden Transporter beim **Absprung** den Fall aus M26 (2,13 → 4,27 Bildpunkte je Schritt), und die drei eigenen Staffeln den Fall aus M19 (Tempo fällt beim Aussprung auf null). Nichts davon ist neu, es sind dieselben zwei Muster. **28.11.2026 (v391):** in M32 melden dieselbe Prüfung drei Fälle des Musters aus M19 (Tempo fällt beim Aussprung auf null) — ein Ulysses-Flügelmann, die Ursa und ein Medusa-Bomber. Die Bastion und die Gladiator, beide auf Zeitfahrt, melden nichts; der neue Absprung im Knoten (F160) ist also sauber. **Das ist nicht neu:** M8 („Shieldbreaker", längst abgenommen) meldet für ihre Elysium genau dasselbe. **1.12.2026 (v394):** in M33 meldet dieselbe Prüfung fünf Fälle, alle aus denselben zwei Mustern — die Lucifer (still, Absprung in den Sol-Knoten), ein Thoth und der Flügelmann mit dem Muster aus M26 (das Bild fährt mit Anlauf in den Wirbel), zwei von der Bastion aufgestellte Kleinschiffe mit dem Muster aus M19 (Tempo fällt beim Aussprung auf null). Nichts davon ist neu. **2.12.2026 (v398):** in M34 meldet dieselbe Prüfung drei
Fälle, alle aus dem Muster von M19 (Tempo fällt beim Aussprung schlagartig) —
ein Thoth und zwei Ursa. Die Lucifer selbst, die dort auf einer Zeitfahrt
nach rechts fährt und am Bildrand herauswarpt, meldet nichts. Ursache
(Vermutung, im Code noch nicht nachgewiesen): der Andockablauf fährt mit festem Tempo los, während eine Querfahrt mit dem sich öffnenden Wirbel anläuft |
| F131 | `fieldsim`-Szenario `onlyBombs` ist rot: es erwartet, dass nur die Cyclops eine Sprengwirkung im Umkreis hat, und findet eine weitere Waffe. Besteht schon in v333, hat mit M24 nichts zu tun; am 19.11.2026 beim Bau von M24 aufgefallen. **Die Mission 31, in der es spielt, ist nur die Bühne** — es baut seine Schiffe selbst, der Austausch gegen „Black Omega" in v388 ändert daran nichts |
| — | `fieldsim`-Szenario „v202: Fenris beams, points, calls, docked jumps, wingmen, AI fire" (`m=1`) ist in fünf Punkten rot. **Besteht wortgleich schon in v389**, also vor F159; es stammt aus v202, von vor dem Neubau der Mission 1 als FS1-Mission. Am 28.11.2026 aufgefallen. Noch nicht untersucht |

**Ältere Abschnitte** — alles, was oben in der Lage keinen Eintrag hat, auch die abgenommenen Punkte F168, F170, F171, F172, F173 — stehen seit dem 5.12.2026 in `archiv/OFFENE_FEHLER_ARCHIV.md`. Sie sind Historie und werden nur gelesen, wenn ein Punkt ausdrücklich darauf verweist (Silvio, 5.12.2026: aufräumen, damit jede Sitzung weniger einlesen muss).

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

## Wichtig für die Reihenfolge (Silvio, v225)

**Alle Missionen müssen ohnehin von Grund auf neu gebaut werden.** Nach der
Erweiterung des Spielfelds wurden sie nur **hochskaliert**. Dadurch gibt es
Missionen mit langen Wartezeiten, weil Eskortziele jetzt viel weiter fliegen
müssen.

**Folge für die Arbeit:** Fehler in Missionen und Auftragsauswertung zu
beheben bringt derzeit wenig — diese Missionen verschwinden ohnehin. Vorrang
haben Fehler in der **Mechanik und Darstellung**, die den Neubau überleben.

Der Neubau selbst ist ein eigener, großer Punkt und noch nicht geplant.
Dabei zu bedenken: Flugzeiten und Wartezeiten gehören nicht hochskaliert,
sondern neu bemessen.

---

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

### FS1-Bewaffnung: Railguns statt Beams (gebaut in v237)

**Silvio, v237:** „Was wir jetzt erstmal brauchen sind die Waffendaten für die
Schiffe, die alle in FS1 und STR vorkommen, denn diese sollen, mit kleineren
Ausnahmen, auch die FS1 Waffen bekommen. Strahlenwaffen waren in FS1 bei den
Terranern und Vasudanern meistens nur Terran (Huge) Turrets, bei den
Vasudanern halt nur gelb eingefärbt. Viele Mods für FS1 machen es aber so,
dass sie diese Mounts stattdessen mit Railguns ersetzen, damit die großen
Schiffe ihren Punch nicht verlieren und immer noch ordentlich austeilen
können." — „Antijägerbeams brauchen einen Ersatz, der gut gegen Jäger/Bomber
geeignet ist."

**Was schon da war:** `CAP_GUNS` ist aus den FS1-Zahlen gebaut, die Takte
stimmen genau (Terran Turret 1,0 s, Huge Turret 3,0 s, Shivan Turret Laser
1,2 s, Megafunk 3,4 s). Dazu gibt es in `59_field3d.js` eine Tabelle
(`F3D_WPN`, 41 Einträge), die **FreeSpace-Waffennamen** auf FS3-Werte
abbildet, und die Mount-Daten jedes Rumpfes nennen pro Geschütz den
Waffennamen. „Terran Huge Turret" und „Vasudan Huge Turret" haben identische
Werte — nur die Farbe trennt sie (`RACE_COL`, Vasudaner gelb), genau wie
Silvio sagt.

**Nachgemessen, was ein Mount austeilt** (Schaden je Sekunde):

| | |
|---|---|
| großer Beam BGreen | 9,9 |
| Terran Huge Turret | 5,9 |
| Terran Turret | 6,2 |
| Antijägerbeam AAAf | 2,8 |
| Standard Flak | ~15, als Wand aus 8 Splittern |

Ein Huge Turret statt eines Beams verliert also **40 %** der Wirkung dieses
Mounts — Silvios „Punch"-Einwand ist damit belegt.

**Seine Entscheidungen:** Railgun-Schaden **26**, Geschoss sichtbar und eher
etwas langsamer („wenn es etwas langsamer fliegt, wird der Nachteil gegenüber
späteren Beams auch deutlich, weshalb diese später dann auf Großkampfschiffe
gemountet wurden"), Streuung **1,5** als Mitte zwischen Huge Turret (3) und
der Präzision einer Railgun.

**Was ich dabei gefunden habe und was es geändert hat:** Die Beams sind nicht
**eine** Waffe. Über die Tabelle gemessen reichen sie von **1,0** Schaden je
Sekunde (LTerSlash) bis **35,8** (BFred) — Faktor 36. Eine einzige Railgun für
alle hätte ein schwaches Streichbeam-Mount auf das Vierfache gehoben und ein
schweres auf ein Viertel gesenkt. Silvios 26 sind deshalb der **Anker** (sie
waren am BGreen gemessen), und jedes Mount behält seinen **eigenen** Wert: der
Schaden skaliert mit dem Schaden je Sekunde des Beams, den die Railgun
ersetzt. Grösste Abweichung über alle Mounts: **1,2 %**.

**Gebaut:**

- `F3D_WPN.Railgun`: Takt 2,0 s (der Fire Wait der FS1-Railgun), Schaden 26
  am Anker, Geschosstempo **5,5** (schneller als jeder FS1-Turm mit 4,5,
  deutlich langsamer als das Bordgeschütz des Spielers mit 8, mit sichtbarer
  Flugzeit), Streuung 1,5, schweres Geschoss.
- In einer Ära ohne Beams wird jedes **große** Beam-Mount zu einer Railgun und
  jedes **Antijäger**-Beam-Mount zu Standard Flak — der FS1-Antwort auf Jäger.
- `ERA_BEAM_KEEP = {fs1: ['sdlucifer'], str: ['sdhades']}` und
  `eraKeepsBeams()`. Damit greift die Ausnahme wirklich: `keepBeams` wurde in
  `initBeams()` gelesen und **nirgends gesetzt**.
- Der Mount-Zwischenspeicher trägt jetzt die Ära im Schlüssel, sonst würden
  die Listen der ersten Mission für alle späteren ausgegeben.

**Prüfung:** `fieldsim`-Szenario „Without beams a ship gets railguns and flak,
not silent mounts". Gegen eine Kopie ohne die Ersetzung vier rote
Zusicherungen, gegen eine Kopie mit der alten toten Flag-Prüfung meldet es,
dass die Lucifer in FS1 ohne Beams dastünde.

**Offen, bewusst nicht entschieden:** Standard Flak teilt etwa **fünfmal** so
viel aus wie der Antijägerbeam, den sie ersetzt — aber als Splitterwand, die
treffen muss, nicht als sicher treffender Strahl. Ob das sich richtig
anfühlt, ist eine Frage für den Browser, nicht für eine Zahl. Silvio sieht es
sich an.

### Nur Schiffe der Ära — auch im rufbaren Support (gebaut in v238)

**Silvio, v238:** „Im FS1-Block kommen auch nur FS1-Ära Schiffe vor. Die
Sathanas und Hecate zum Beispiel existieren da noch gar nicht. Das ist auch
wichtig für den rufbaren Support dann."

**Nachgelesen, Stand v237:** `ALLY_DEFS` hatte **kein** Ära-Feld. In einer
FS1-Mission hätte das Rufmenü Hecate, Aeolus, Deimos, Sobek, Hatshepsut und
die Colossus angeboten — alle FS2. Dazu: `eraPool()` war definiert und wurde
**nirgends aufgerufen**; `ERA_POOLS.fs1` lag seit seiner Entstehung brach,
weil `ROLES` nach Fraktion benannt ist (`ntf_fighters`) und `ERA_POOLS` nach
Rasse (`ter_fighters`) — die zwei Benennungen trafen nie aufeinander. Dasselbe
Muster wie bei `keepBeams`.

**Aus den Originalmissionen gemessen**, Zahl der Schiffe in den Missionen des
Strangs (Klassennamen ohne `#Name`-Zusatz, PV- und GV-Schreibweise
zusammengeführt):

| rufbar | FS1 | ST:R | FS2 |
|---|---|---|---|
| GTC Fenris | 4 | 15 | 7 |
| GTC Leviathan | 1 | 17 | 8 |
| GTD Orion | 7 | 13 | 6 |
| PVC/GVC Aten | 8 | 11 | – |
| PVD/GVD Typhon | 6 | 3 | 1 |
| GTC Aeolus | – | – | 16 |
| GTCv Deimos | – | – | 18 |
| GTD Hecate | – | – | 4 |
| GVC Mentu | – | – | 5 |
| GVCv Sobek | – | – | 11 |
| GVD Hatshepsut | – | – | 3 |
| GTVA Colossus | – | – | 6 |

Silvios Beispiele bestätigt: **Sathanas 44 Schiffe in FS2, keines in FS1 oder
ST:R. Hecate 4 in FS2, keines davor. Die Hades nur in ST:R** (6 Schiffe).

**Zwei Vorbehalte, die benannt sein müssen:**

1. Die Liste sagt, **was die Missionen eines Strangs benutzen**, nicht was in
   der Ära existiert. Für FS1 ist das dasselbe — was es nicht gibt, kann nicht
   vorkommen. Für FS2 nicht: die **Aten** kommt in FS2-Missionen **gar nicht**
   vor, existiert dort aber. Deshalb filtert FS2 nichts.
2. Die **GVC Mentu** ist ein Entwurf der FS1-Zeit, kommt aber nur in
   FS2-Missionen vor. Sie steht daher auf `fs2`. Wenn sie in FS1 rufbar sein
   soll, ist das eine Entscheidung für Silvio, keine Messung.

**Gebaut:**

- `ALLY_DEFS` trägt je Eintrag ein `era`-Feld, `eraAllows()` prüft es. Kein
  Feld heißt jede Ära. Der Filter greift im Rufmenü (`callCols`) **und** bei
  der Platzreservierung der Welt — sonst hielte eine FS1-Mission Platz für
  eine Colossus frei, die es nicht gibt.
- `eraPool()` ist angeschlossen: `poolFor()` fragt zuerst die Ära.
  `ERA_POOL_FAC` bildet die Fraktionsnamen auf die Rassennamen ab. In FS1 und
  ST:R ist der terranisch markierte Gegner die GTI-Rebellion in terranischen
  Rümpfen, also zeigt der NTF-Pool auf den terranischen.
- `ERA_POOLS.fs1` um die **GTF Loki** ergänzt (sie kommt in FS1 vor und
  fehlte), Zerstörer- und Super-Listen dazu, und ein **neuer `str`-Pool**:
  Seraphim, Zeus und die GTF Angel kommen dort dazu. **Die str-Listen sind
  nicht die fs1-Listen plus Zusätze** — die Lucifer ist am Ende von FS1
  zerstört und steht deshalb nicht darin.

**Prüfung:** `callsim`, Abschnitt „Support per era". Gegen eine Kopie ohne den
Filter drei rote Zusicherungen. Dabei kam heraus, dass `callsim` in einem
Überlauftest das Etikett der Aten überschrieb und danach den **falschen** Wert
zurückschrieb (`PVC Aten` statt `GVC Aten`) — behoben, und die neue Prüfung
hängt an den Kennungen, nicht an Etiketten.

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

### Die drei Familien der `warpsim`-Befunde

`warpsim` war **nie** ganz sauber. Auf v232 waren es 84 Befunde über alle 60
Missionen, und sie zerfielen in genau drei Familien. Silvio hat auf Vorlage
hin **alle drei** zur Behebung freigegeben (v232).

**Familie 1 — „pop" nach dem Sprung (23 Befunde, nur Jäger).** Ein Messfehler
der Prüfung, nicht des Spiels. `pop` verglich die Änderung des sichtbaren
Rumpfes mit der Geschwindigkeit **entlang der Nase** — und rechnete damit
weder die **Drehung** noch den **Bildrand** mit. Ein Jäger dreht sofort nach
der Ankunft, und am Bildrand ändert seitliches Ziehen sehr schnell, wie viel
von ihm im Bild liegt.

**Behoben in v233** (in `warpsim.js`, also ohne Spieländerung): gemessen wird
jetzt nur noch, **was der Trichterschnitt verdeckt** (`visCut`), gegen die
**eigene Bewegung des Schiffes quer zum Schnitt**. Der Bildrand spielt keine
Rolle mehr.

Dabei zwei Dinge gelernt, die festgehalten gehören:

- Meine erste Fassung berechnete die Toleranz aus dem **Abstand zum
  Schnitt** — und der springt mit, wenn der Schnitt springt. Die Prüfung
  hätte sich selbst entschuldigt. Aufgefallen nur, weil sie gegen eine
  absichtlich kaputte Kopie gestellt wurde (Schnitt springt 60 Punkte).
- **Nach** dem Sprung gibt es überhaupt keinen Schnitt: `fsPostClip()`
  existiert im Spiel nicht, `warpsim` hat nur vorsichtshalber danach
  gefragt. Alle 23 Befunde „after jump in" waren also ausnahmslos Bildrand
  und Drehung — nichts.

**Familie 3 — „stop" aus dem Stand (13 Befunde, Großkampfschiffe).** Ein
echter Fehler: keine Beschleunigung. Die Zahlen waren genau ihre
Marschgeschwindigkeit (`craten` 1,81 = 25 × `SMALL_SPD_ANCHOR` × `TEMPO_K`,
`cosobek` 2,18, `dehatshepsut` 1,09). Dazu passt, dass `fsExitSpeed()` für
einen Verbündeten **0** zurückgibt: das Bild bringt sie stehend aus dem
Strudel, und die Fahrt setzte sie im nächsten Bild auf voll.

**Behoben in v233:** neu `capAcc(o, want)` in `57_turrets.js`, 2,5 Sekunden
von 0 auf Marsch und ebenso zurück. **Alles**, womit ein Großkampfschiff
fährt, geht dadurch — die Fahrt zur Station, die Bahn, das Nachlaufen in der
Kehre —, damit nicht zwei Stellen verschiedene Geschwindigkeiten haben. Der
Schritt ist ihre eigene Marschgeschwindigkeit geteilt durch die Zeit, also
beschleunigt ein langsamer Rumpf sanft und ein schneller zügig, und beide
brauchen dieselben Sekunden.

Gemessen: erster Schritt 0,003 statt 0,725 (volle Marschgeschwindigkeit),
größte Änderung je Schritt 0,003 gegen die Grenze 0,35 von `warpsim`.

**Familie 4 — „pop" am Weltrand (1 Befund, v233) — geklärt, kein Spielfehler.**
Nach der kleineren Welt aus v233 meldete `warpsim` in M22:

```
pop  detyphon/V1  +524px of hull at once (1211 -> 1735) (after jump in)
```

**Nachgemessen, nicht vermutet** (`probe_world.js`, beide Fassungen, dieselbe
Mission):

| | v232 | v233 |
|---|---|---|
| `WX0` (linker Weltrand) | −1797 | **−660** |
| Typhon landet bei x | −181 | −181 |
| ihre Länge | 1735 | 1735 |

Ihr Trichter steht **0,6 ihrer Länge hinter ihr**, also bei −1222. Und
`fsWarp()` klemmt ihn in die Welt:

```js
const px = Math.max(WX0, Math.min(WX1, at.x + sg*f.x*G));
```

Auf v232 lag −1222 noch innerhalb der Welt — **und zwar nur zufällig**, weil
die Welt damals Platz für den Colossus freihielt. Auf v233 wird der Trichter
auf −660 gezogen, der Schnitt liegt 562 Einheiten zu nah an ihr, und so viel
Rumpf bleibt bis zum Ende des Sprungs dahinter liegen. Das sind die 524.

**Es ist aber nichts, was ein Spieler sehen kann, und das ist beweisbar:**
Der Schnitt wird höchstens auf den **Weltrand** gezogen. Der Rumpf, den er
dadurch zusätzlich verdeckt, liegt damit immer **jenseits des Weltrandes** —
und `camClamp()` hält `CAM.x` mindestens `WX0 + camHalfW`, der linkeste je
sichtbare Punkt ist also genau `WX0`. Die Klemmung kann nur Rumpf verstecken,
der ohnehin außer Sicht ist.

**Folge für die Prüfung, nicht für das Spiel:** `warpsim` meldet keinen „pop"
mehr, wenn der Schnitt am Weltrand hängt — mit der Begründung oben im
Quelltext. Das ist bewusst eine **enge, begründete Ausnahme** und keine
angehobene Schwelle. Gegengeprüft an der kaputten Kopie (Schnitt springt 60
Punkte mitten im Feld): die fällt weiter durch.

**Nebenbefund für den Missionsneubau:** Die Typhon in M22 landet **außerhalb
des Missionsgebiets** (x = −181) und ragt mit 1735 Einheiten weit über den
Weltrand hinaus. Das ist einer der hochskalierten Platzwerte — in einem Feld
von 800 Breite hieß x = −40 „gleich links draußen", bei vierfachem Feld sind
es −181. Beim Neubau gehört sie ins Feld.

**Familie 5 — der eine Befund, der auf v233 übrig blieb (M53) — behoben.**
`warpsim` meldete über alle 60 Missionen genau einen:

```
stop  codeimos/A2   speed 2.18 -> 0.44 px/tick (jump out)
      [0 0 0 0 2.18 0.44]  {lane, capV 2.18}
```

**Zwei Reproduktionsversuche von Hand waren glatt** — die Deimos auf
Marschfahrt (2,176 → 2,177 → 2,178 → … → 2,22) und stehend (0 → 0 → 0,01 →
0,02) —, also musste die Prüfung selbst sagen, was vorher war. Sie schreibt
jetzt den **Anlauf** (die letzten sechs Geschwindigkeiten) und bei
Großkampfschiffen **womit das Schiff beschäftigt war** neben den Befund. Das
gab die Antwort in einem Lauf: vier Takte still, ein Takt mit genau ihrer
Marschgeschwindigkeit, und dabei `{lane, capV 2.18}`.

**Ursache, und sie war in dem, was ich gerade gebaut hatte:** Bei einem
Halt rief `capLane()` `capAcc(o, 0)` — die Geschwindigkeit sollte
auslaufen. Der Schritt des Beschleunigers ist aber ihre Marschgeschwindigkeit
geteilt durch 2,5 Sekunden, also 0,0087 je Takt. Über einen Halt von vier
Takten bewegt das **nichts**: `capV` stand noch bei 2,17, und in dem Moment,
in dem die Bahn frei wurde, fuhr sie in **einem** Takt mit fast voller
Marschgeschwindigkeit los. Danach begann ihr Sprung hinaus, und dessen
Verlauf startet bei der **geglätteten** Geschwindigkeit (`_fvx`), die nach
vier Takten Stillstand noch bei 0,44 lag — das ist der gemeldete Sprung.

**Behoben in v233:** neu `capHalt(o)`. Steht ein Großkampfschiff, hält es
oder hat es keine Bahn, dann ist seine Geschwindigkeit **null** — nicht „läuft
langsam aus". Es ist die ehrliche Buchführung: Das Spiel bewegt es in diesen
Takten gar nicht. Beim Losfahren beschleunigt es dann aus dem Stand.

Gegengeprüft an einer Kopie mit dem alten Auslaufen: dort hält sie 2,167 und
fährt mit 2,176 in einem Takt los — der Befund. Mit `capHalt`: 0 und 0,009.

**Der abrupte Halt selbst bleibt**, wie das Spiel ihn immer gemacht hat: ein
Halt setzt ein Großkampfschiff auf der Stelle still, statt es zu bremsen. Das
ist eine eigene Sache und keine, die man beim Richtigstellen der Buchführung
mitändert.

**Familie 2 — „stop" beim Übergang (48 Befunde, nur Jäger) — offen, und auf
v233 nicht mehr zu sehen.** Auf v233 melden alle 60 Missionen keinen einzigen
davon mehr, **obwohl ich sie nicht angefasst habe.** Vermutlich hat die
Beschleunigungsrampe der Großkampfschiffe auch die Jäger beruhigt, die hinter
ihnen aus dem Strudel kommen — **sicher ist das nicht**, und deshalb bleibt
der Punkt offen, bis er gemessen ist. Eine Zahl, die besser aussieht, ist
keine Erklärung.

Der alte Text dazu, weil er die Lage beschreibt:
Beim Verlassen des Strudels geht der Jäger vom Bremsverlauf des Sprungs auf
das Flugmodell über, und dabei gibt es einen Knick: erlaubt sind 0,6
Bildpunkte je Takt Änderung, gemessen werden **0,71**.

**Warum nicht in v233 mitgebaut:** Es ist ein Zehntel Bildpunkt je Takt, und
die Ursache sitzt in einer Kurve, die sich **absichtlich in jedem Takt neu
anpasst** — `fsWarp()` rechnet `drift` aus der bisher geflogenen Strecke und
leitet daraus `v`, `Dk` und `c` ab, damit das Schiff am Ende des Sprungs
„ohne Halt weiterfliegt". Daran zu drehen, ohne vorher gemessen zu haben,
wie der Verlauf wirklich aussieht, riskiert das Aussehen jedes Einsprungs im
Spiel für ein Zehntel Bildpunkt. **Deshalb zuerst messen, dann bauen** — und
die Schwelle wird dabei nicht angehoben, das wäre das Anpassen einer
Erwartung an ein kaputtes Ergebnis.

**Und der eigentliche Schutz fehlt noch:** eine **Grundlinie** der
akzeptierten Befunde, je Eintrag mit Begründung, gegen die `warpsim` selbst
vergleicht. Solange die nicht steht, muss ein Mensch nach jedem Lauf
entscheiden, ob ein Befund neu ist — und genau so rutscht einer durch. Sie
wird erst angelegt, **wenn Familie 2 behoben ist**: eine Grundlinie, die
Rauschen festschreibt, das gleich darauf verschwindet, wäre schon beim
Anlegen veraltet.

---

### `warpsim`-Befunde in FS1 M1 bis M4 (gefunden v250, schon in v249)

Mit dem schnelleren `warpsim` erstmals gesehen, auf v249 und v250 dieselben:
- M1, M2, M3: der Flügelmann W1 bremst im Moment des Aussprungs ab.
- M3: die Omega steht nach dem Einsprung still, bevor sie anfährt.
- M14 (v257): ebenso der Transporter Ptolemy nach dem Einsprung, bevor er
  zum Andocken anfährt. Dieselbe Art wie bei der Omega, nicht neu.
- M14 (v258): die verbündeten Jäger (Valkyrie, Apollo) bremsen im Moment
  des Aussprungs am Missionsende — dieselbe Art wie W1 in M1 bis M3. In
  v257 sah `warpsim` das nicht, weil die Welle dort in seinem Lauf nicht
  endete.
- M4: Comet und Intelligence 1 stehen nach dem Einsprung still, bevor sie
  zum Andocken anfahren; dazu „wave did not end" (die Prüfung schießt die
  Subsysteme anders ab als ein Spieler — noch nicht untersucht).

Nicht von v250 verursacht. Silvio hat keinen davon gemeldet.
- Status: offen, zu prüfen

## Rümpfe, die FS3 für die Originalmissionen noch fehlen

Beim Lesen der Originalmissionen (`missions_read.py --klassen`): von den
**3844 Schiffen** in den 83 Missionen der drei Stränge sind **99 %** von
einer Klasse, die FS3 schon zeichnet. Silvio hat die zwölf offenen Klassen
alle entschieden (v233). Drei brauchen gar kein Modell, eine brauchen wir
nicht:

| Klasse | Entscheidung |
|---|---|
| SAC 2 | die SAC 3 steht dafür ein |
| SSG Rahu | „Das ist die SG Rahu. Volition hat hierbei einen Klassifizierungsfehler begangen und nie behoben. Das hab ich für FS3 gemacht, weil es ein Gasminer ist und keine Sentry Gun." → `gmrahu` |
| GTDr Amazon Advanced | „Ist das gleiche Modell wie die GTFr Chronos." |
| Karnak Reactor | liegt **innen** in der PVI Karnak, und in Stationen fliegen wir nicht hinein. **Mission str16 wird umgestaltet** statt der Rumpf gebaut. |

**Acht Rümpfe fehlen wirklich.** Silvio zieht die Modelle; bis sie da sind,
können die betroffenen Missionen nicht nachgebaut werden:

| Rumpf | Schiffe | gebraucht für | Quelle |
|---|---|---|---|
| GTI Polaris Extension | 23 | str13, str15 | ST:R |
| GTF Angel | 4 | str05 | ST:R |
| GTI Polaris Pylon | 3 | str13, str15 | ST:R |
| PVSC Imhotep | 1 | str02 | ST:R |
| PVI Karnak | 1 | str16 | ST:R |
| Terran Asteroid Base | 1 | str05 | ST:R |
| Vasudan Asteroid Base | 1 | str02 | ST:R |
| NTF Boadicea | 1 | FS2 SM1-02 | FS2 |

Die Boadicea ist der **Asteroid, in dem sich die Iceni versteckt** (zweite
FS2-Mission). Silvio: „Das Modell heißt Boadicea, wobei der Name ingame nie
fällt."

**Betroffen sind damit sechs Missionen** — str02, str05, str13, str15, str16
und FS2 SM1-02. Alle anderen 77 können aus dem heutigen Bestand gebaut
werden.

### Die Modelldateien der acht Rümpfe — aufgelöst (v234)

Silvio hat die FSPort-Grundtabelle nachgeliefert (`fs1/tables/tables/ships.tbl`,
128 Einträge). Damit sind **sieben der acht** Rümpfe auf eine Modelldatei
zurückgeführt — nicht geraten, sondern aus der Zeile `$POF file:` des
jeweiligen Eintrags gelesen:

| Rumpf | Modelldatei | Paket |
|---|---|---|
| GTF Angel | `Angel.pof` | `fsport-mediavps-4.7.2/mv_fsport_47x/data/models` |
| PVSC Imhotep | `imhotep.pof` | dasselbe |
| PVI Karnak | `karnak.pof` | dasselbe |
| GTI Polaris Extension | `dock01-terran.pof` | dasselbe |
| GTI Polaris Pylon | `dock02-terran.pof` | dasselbe |
| Vasudan Asteroid Base | `cheops.pof` | dasselbe |
| Terran Asteroid Base | `Base2R-01.pof` | **`MVPS-473/MV_Assets_T_2/data/models`** |
| NTF Boadicea | noch offen | braucht die FS2-Grundtabelle |

**Zwei Berichtigungen meiner früheren Aussagen:**

- Die fünf FS1-Rümpfe kommen **nicht aus ST:R**, wie oben in der Quellenspalte
  steht, sondern aus **FSPort**. Der entpackte ST:R-Ordner enthält nur Wracks,
  die Shivaner-Leiche und einen unsichtbaren Marker — keine Stationen. ST:R
  benutzt FSPorts Modelle mit.
- Die Terran Asteroid Base ist ein **FS2**-Modell (`Base2R-01`), nicht ein
  FS1-Modell. Ich hatte sie vorher fälschlich `navbuoy-terran.pof` zugeordnet;
  das war ein Lesefehler — jene Zeile gehört zum Terran NavBuoy.

**Ein Widerspruch, der Silvios Entscheidung braucht:** Die Tabelle gibt der
**GTDr Amazon Advanced** das Modell `Drone02.pof`. Silvio hatte gesagt, sie
sei „das gleiche Modell wie die GTFr Chronos" (das wäre `Chronos.pof`
beziehungsweise `freighter03`). Da sie eine *Drohne* ist (GTDr), passt
`Drone02.pof` zur Tabelle. Ein Modell wird für sie so oder so nicht neu
gebaut — es geht nur darum, welches Aussehen sie bekommt.

**Mechanismus, der vorher nicht festgehalten war:** MediaVPs ersetzen
Modelle **unter demselben Dateinamen**. Die Grundtabelle liefert also nur den
Namen; welche Fassung man bekommt, entscheidet der Ordner, in dem gesucht
wird. Belegt an den 118 vorhandenen Rümpfen: `HULLS` in `buildmodels.py`
nennt Retail-Namen (`Capital2V-01`, `Capital02`, `Corvette2R-01`,
`Fighter2V-03`) und holt sie aus `MV_Assets_V` beziehungsweise
`MV_Assets_S`. Silvios Sorge, über die Retail-Tabelle Retail-Modelle zu
bekommen, trifft daher nicht zu.

**Für neue Rümpfe bleibt es bei MVPS 4.7.3.** Silvio hat inzwischen auch
MVPS 5.0.2, davon ist aber nur `MV_Effects_1` entpackt — und die 118
vorhandenen Rümpfe stammen aus 4.7.3. Mischen würde heißen, dass die neuen
anders aussehen als die alten.

Die Zuordnung steht in der Tabelle `HULL` in `missions_read.py`, mit Silvios
Begründung je Zeile. Das Skript prüft **jeden** Rumpfnamen gegen `HULL_LEN`
im Spiel und schlägt an, wenn einer fehlt — die Tabelle kann also nicht
veralten, und ein neu dazukommender Rumpf wird dort eingetragen, nicht
geraten.

---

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


## F176 — M41 umbauen; Größe und Flug der Frachter (4.12.2026, offen)

Silvios Worte stehen in der Lage-Tabelle. **Im echten Spiel nachgesehen
(v424, Dev-Server, 4.12.2026):**

1. **Größe:** gezeichnete Bildpunkte je Meter Originallänge, aus
   `hullWidth()` im laufenden Spiel: Transporter 3,4 bis 3,75 (Isis,
   Elysium, Azrael), kleine Container 2,6 (SC 5, TAC 1 …), Mephisto 2,1,
   Poseidon 1,8, Asmodeus 1,2, Chronos 1,0, Triton und Dis 0,8. Ursache: die
   Zwei-Stufen-Regel (bis 40 m volle Länge, darüber zählt nur ein Fünftel,
   `CAP_L0`/`CAP_K`) und der Faktor 0,7 nur für Frachter und Container
   (`SIZE_DRAW_CLASS_MUL`), nicht für Transporter. Ein Schiff wird also
   umso kleiner gezeichnet, je größer es im Original ist — die Größen
   untereinander stimmen nicht.
2. **Chronos an der Ratna (M40):** schaut nach links und gleitet 60
   Messschritte lang senkrecht nach unten, ohne sich zu drehen. Ursache:
   beim Andocken dreht und fliegt nur, was kürzer als 30 m ist
   (`dkFlies`, `DK_FLY_LEN`). F140 (Art statt Länge) ist dort nie
   angekommen.
3. **Frachter fliegen starr (M41):** Mephisto und Azrael der Konvois fahren
   auf gleicher Höhe schnurgerade, Winkel 0, kein Kurven. F140 wirkt auf
   diesen Wegen (Flucht, Querfahrt) nicht.

Diese drei betreffen jede Mission mit Frachtern, nicht nur Runde 2.

**Silvios Entscheidung (Auswahlkarte, 4.12.2026):** „Ja, ein Maßstab für
diese drei" — Frachter, Transporter und Container bekommen einen
gemeinsamen Maßstab nach der Länge des Originalmodells; Jäger und
Kriegsschiffe bleiben, wie sie sind.

**Gebaut in v425 (Teil 1: Größe, Andocken, Flug; der Umbau von M41 kommt
erst nach Silvios Freigabe des Plans):**

- **Ein Maßstab:** `hullWidth()` (`src/40_world.js`) zeichnet Frachter,
  Transporter und Container mit 1,8 Bildpunkten je Meter der
  Modelllänge (`MOUNTS[..].m3d.len`, sonst `HULL_LEN`), Schalter
  `FREIGHT_SCALE`/`FREIGHT_PPM`. Bei 1,8 ist die Chronos (134 m) 241
  Bildpunkte lang, so lang wie die Faustus. Beispiele: Mephisto 88,
  Poseidon 90, Asmodeus 201, SC 5 24, TAC 1 104, Azrael 83.
- **Andocken:** wer wie ein kleines Schiff fliegt (F140), dreht sich auch
  beim Anflug zum Andockpunkt (`dkApproach`, `src/31_dock.js`). Im echten
  Spiel nachgemessen (M40, Dev-Server mit eingespieltem Code): die Chronos
  kommt mit der Nase nach links, dreht auf Kurs, fliegt mit der Nase voran
  hinunter zur Ratna und dreht dort in die Andocklage.
- **Flucht zum Sprungknoten:** Frachter und Transporter, die fliehen,
  steuern den Sprungknoten der Mission an und drehen dabei wie ein
  kleines Schiff (`tickEscapers`, `src/30_waves.js`), statt auf gleicher
  Höhe nach rechts zu schieben.
- **Aus dem Sprung:** feindliche Frachter rutschten beim Einspringen
  immer nach links, auch wenn ihre Nase nach rechts zeigte — sie kamen
  rückwärts aus dem Wirbel (im echten Spiel gesehen, `warpsim` meldete es
  für alle Mephistos von M41). Jetzt entlang der Nase (`60_effects.js`).
- Angepasst, damit alles passt: M41 F5 und F8 Mephisto statt Asmodeus
  (SC 5 passte maßstabsgetreu nicht in die Asmodeus-Bucht); TAC 1 auf der
  Chronos in M38/M39 `big:0.85`; M18-Container `fcvc3` und `fcvac4` mit
  `big`, damit sie so groß bleiben wie vorher.

**Noch offen, im echten Spiel gesehen:** an der Poseidon verschwindet die
shivanische Kiste SC 5 ganz im Rumpf. Maßstabsgetreu ist sie 13,5 m lang,
die Poseidon 50 m; ihr Frachtanker liegt mitten im Rumpf. Bild:
`/mnt/project-files/str/bilder_v425/m41_poseidon_kiste_verdeckt.jpg`.
Gehört in den Plan für die neue M41.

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

## F174 — STR-Runde 2: M40 bis M44 (4.12.2026, gebaut in v423, Silvios Urteil fehlt)

Entwurf: `/mnt/project-files/str/Runde2-Entwurf.md` (Projektordner, nicht im
Repo). Freigegeben von Silvio am 4.12.2026: „dann jönnen wir denke ich bauen“.
Die alten NTF-Missionen 40 bis 44 („The Sensor Storm“, „The Hospital Ship“,
„The Hecate“, „The NTF Convoy“ und die 44) weichen dem STR-Strang, wie in
Runde 1 die alten 35 bis 39.

**Silvios Vorgaben zum Entwurf, wörtlich (4.12.2026):**

M40: „SD Abaddon: Muss die Ratna komplett ignorieren. Sie darf alle andere
angreifen, aber ihre Geschütze dürfen der Ratna nichts anhaben, weil die Ratna
das Schlüsselelement dieser Mission ist.“ — „GTSC Ratna: Muss von allen
Schiffen ignoriert werden. Niemand darf sie angreifen. Sie wird vermutlich eh
einige Querschläger abbekommen, aber hoffentlich überlebt sie dies.“ —
„Azrael-Transporter: Nur wenn einer abgeschossen wird, bevor er seine
Boarding-Operation der Ratna beenden konnte, darf der nächste reinwarpen.
Diese müssen wie kleine Jäger fliegen und nicht einfach starr nur nach links
oder rechts schauen. So wie es Vasudanische Transporter bereits tun. Wichtig,
sie dürfen nicht unmittelbar bei der Ratna hineinwarpen, sonst hat der
Spieler keine Zeit zu reagieren, sie dürfen aber auch nicht zu weit weg
reinwarpen.“ — „Ratna-Boarding: [...] Bei der Ratna muss es umgekehrt laufen.
Schafft es ein Azrael-Transporter abzudocken, ändern sich die Klammern nach
und nach von grün zu rot und sind alle rot, warpt der angedockte Azrael mit
der ratna raus. Bitte drauf achten, dass beide gleich ausgerichtet sind.“ —
„Lambda-Transporter: Nur wenn Lambda 1 abgeschossen wurde, kommt Lambda 2
herein. Achte bitte auch darauf, dass Schiffe, die plottechnisch gar nicht
mehr auftauchen sollten, gegen Ende der Mission doch nochmal kurz rein- und
wieder raus warpen. Das hatten wir leider schon zu häufig.“ — „Repulse: Sie
darf nicht erst gegen Ende einspringen, sondern sollte einspringen, sobald
Moreau und Idun gefallen sind.“ — „Damit Moreau und Idun wirklich fallen, das
muss passieren, müssen genügend Kräfte auf sie einwirken. [...] Es darf zu
keinem Zeitpunkt zu Wartezeiten kommen.“ — „Wenn Beta fällt, springt Epsilon
mit 4 Apollos rein.“ — Knöpfe: „Shivan Transports rot, je Azrael ein neuer
Button, sonst weiß der Spieler ja gleich wie viele er abwehren muss“; „Lambda
2 blau [...] (wenn Lambda 2 nicht gebraucht wird, taucht dieser Button auch nie
auf und erfährt keine Wertung)“. — „Die 3 Science Cruiser in M40 müssen aber
auch irgendwann stehen bleiben und dürfen nicht einfach weiterfahren. Dafür
könnten wir deren Engine-Subsysteme gescriptet ausfallen lassen, aber nach
und nach, nicht jedes gleichzeitig.“ — „Du könntest sie auch einfach ausfallen
lassen, sobald die ersten Schüsse auf ihnen landen.“

M41: „Theta sollte erst einspringen, wenn die jeweiligen Shivanischen
Frachter erledigt sind. Lass nach den ersten 4 Scorpions noch eine weitere
Welle Scorpions reinwarpen, sobald die erste vernichtet wurde.“ — Aufträge
„Destroy the Shivan convoys“ und „Recover the cargo“: „Das sollten 2 Aufträge
sein.“ — Knöpfe Convoy 1 bis 3, Maus, Cargo (0/8), Genma (0/4), Theta je
Konvoi.

M42: „Passt soweit alles, außer dass es selbstverständlich ein Fehlschlag
ist, wenn die Monitor fällt.“ — M43: „Ich glaube das passt soweit alles.“

M44: der Verrat als letzter Kampf (Auswahlkarte, 4.12.2026: „Verrat als
letzter Kampf“). Verborgene Schiffe sind sichtbar, aber ohne Klammer und
nicht erfassbar, bis ihre Stufe aufgedeckt wird.

**Gebaut in v423.** Neu im Code (alles für alle Missionen nutzbar):
- `ignored` an einer Einheit: niemand zielt auf sie, keine Geschütze, keine
  Strahlen (M40 Ratna). Querschläger treffen sie trotzdem.
- Auslöser `beschossen` gilt jetzt auch für unsere Schiffe; Wirkung
  `antriebAus` schießt den Antrieb ab. Mehrere Schiffe verlieren ihn
  nacheinander, mindestens 6 Sekunden auseinander (`DRIVE_GAP`, Silvio:
  „nach und nach, nicht jedes gleichzeitig").
- `dockTake`: wer fertig angedockt hat, springt mit dem Schiff ab, an dem er
  hängt. Beim Entern durch den Gegner laufen die Klammern von grün nach rot.
  Während des Enterns dreht sich der Transporter in die Richtung des
  Geenterten, damit beide gleich ausgerichtet abspringen.
- `loose`: Fracht bleibt stehen, wenn ihr Frachter fällt („CARGO ADRIFT"),
  und kann von unseren Frachtern geholt werden. Springt der Frachter mit ihr
  ab, zählt sie nicht als gesichert.
- `hidden` an Gegnern: sichtbar, aber ohne Klammer und still, bis
  `aufdecken` (M44). `coverNeutral`: unbekannte Schiffe wirken neutral, bis
  die Tarnung auffliegt (M43).
- Mephisto: Andockdaten aus dem Modell neu erzeugt (vier Frachtplätze),
  gilt für jede Mission mit Mephisto.

**Im Nachbau angepasst (nicht im Entwurf, bitte beurteilen):**
- M40: die Azrael-Transporter haben das Dreifache ihres Rumpfes. Mit 196
  Rumpfpunkten fielen sie anderthalb Sekunden nach dem ersten Treffer, bevor
  der Spieler etwas tun konnte.
- M41: die Theta-Frachter springen links ein, wo die Konvois hereinkommen
  und meist fallen. Vom Knoten aus brauchten sie über eine Minute bis zur
  Fracht. Die Mission endet, wenn alle Thetas weg sind (mit Fracht oder
  zerstört) und die Liliths gefallen sind; vorher hielt eine Fracht ohne
  Theta die Mission für immer offen.
- M42: Beta und Delta (je 2 statt 4 Bomber) springen nach 20 und 50
  Sekunden ein. Acht Bomber von Beginn an hatten alle vier Kreuzer nach 18
  Sekunden versenkt. Die Monitor hat das 2,5-Fache ihres Rumpfes: sie fiel
  sonst nach 42 Sekunden, und ihr Verlust ist ein Fehlschlag.
- M43: der Auftrag ist mit dem zweiten Scan erfüllt, die Mission läuft aber
  weiter, bis die Jäger (Scald, Geri, Tyr, Hrid) gefallen sind — Zeit für die
  Bonus-Scans. Vorher endete sie sofort und beide Boni waren verfehlt. Die
  Kreuzer stehen jetzt still (`still`), sie trieben nach rechts.

- M41: die Konvois springen bei x 110 bis 130 ein statt am Rand (x 40 bis
  60); `warpsim` sah sie dort nach dem Sprung ruckartig wachsen.

**Gemessen im Nachbau (v423):** M40 ohne Spieler endet nach 191 bis 209 s
als Erfolg (Moreau und Idun fallen von selbst, Repulse kommt, Lambda 1
dockt) — ein untätiger Spieler gewinnt also, Silvio möge die Schwierigkeit
im Spiel beurteilen. M41 mit Spieler: 102 bis 116 s, Fracht je nach Lauf
6/8 bis 8/8 (Thetas fallen im Kampf). M42 mit Spieler: 53 bis 56 s, alle
vier Kreuzer versenkt, Monitor überlebt. M44 mit Spieler: 137 bis 143 s bis
zum Ende des Verrats. `warpsim` 40–44: nur Fälle der Art „stop" beim
Absprung, wie in Runde 1 (13 Stück bei 35–39). Zwei alte Szenarien
(„Hull band" und „Beams run under the hulls") schlugen schon in v422 fehl
und tun es unverändert; sie liegen jetzt auf M47.
