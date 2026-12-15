# Datenblätter FS1

Erzeugt von `tools/datenblaetter.py` aus den Originaltabellen im Repo. **Entwurf, Umrechnungsfaktoren und Zielarten noch nicht von Silvio abgenommen.**

Zeichengröße in Metern = Breite, wie das Spiel das Schiff heute zeichnet (nicht maßstabsgetreu). Spielfeld: 1821 m breit.

Umrechnung: Tempo ×1.934, Wendigkeit ×2.037, Hülle, Schild und Schaden ×0.345 (ein gemeinsamer Faktor). Die Originalwerte stehen daneben.

## Schiffe und Stationen

| Schlüssel | Schiff | Klasse | Zeichengröße m | Hülle (Orig.) | Schild | Tempo m/s (Orig.) | Wendigkeit rad/s | Waffenenergie | Standardbewaffnung |
|---|---|---|---|---|---|---|---|---|---|
| boathena | GTB Athena | Bomber | 20.0 | 86.2 (250.0) | 172.4 | 116.1 (60.0) | 2.844 | 100.0 | Avenger, Flail, Phoenix V, Stiletto |
| bomedusa | GTB Medusa | Bomber | 36.0 | 120.7 (350.0) | 241.4 | 96.7 (50.0) | 2.56 | 100.0 | Avenger, Hornet, MX-50, Tsunami; Türme: Avenger×1 |
| boursa | GTB Ursa | Bomber | 40.2 | 189.7 (550.0) | 293.1 | 87.0 (45.0) | 2.327 | 150.0 | Avenger, Avenger, MX-50, Synaptic, Tsunami; Türme: Banshee×1 |
| boamun | PVB Amun | Bomber | 30.0 | 215.5 (625.0) | 275.9 | 77.4 (40.0) | 2.133 | 100.0 | Banshee, Avenger, Tsunami, Synaptic, Synaptic; Türme: Banshee×2 |
| boosiris | PVB Osiris | Bomber | 40.0 | 206.9 (600.0) | 206.9 | 96.7 (50.0) | 2.56 | 100.0 | Avenger, Synaptic, Stiletto, Phoenix V; Türme: Prometheus×2 |
| bonephilim | SB Nephilim | Bomber | 42.6 | 172.4 (500.0) | 551.7 | 116.1 (60.0) | 2.133 | 100.0 | Shivan Light Laser, MX-50#Shivan, Synaptic#Shivan, Phoenix V#Shivan, MX-50#Shivan; Türme: Shivan Light Laser×2 |
| boshaitan | SB Shaitan | Bomber | 28.0 | 137.9 (400.0) | 344.8 | 116.1 (60.0) | 3.2 | 100.0 | Shivan Light Laser, Shivan Heavy Laser, MX-50#Shivan |
| fcsac2 | SAC 2 | Fracht | 13.1 | 413.8 (1200.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcsc5 | SC 5 | Fracht | 16.6 | 103.4 (300.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fctac1 | TAC 1 | Fracht | 27.8 | 413.8 (1200.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fctc2 | TC 2 | Fracht | 16.6 | 103.4 (300.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fctsc2 | TSC 2 | Fracht | 16.6 | 206.9 (600.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcttc1 | TTC 1 | Fracht | 12.5 | 275.9 (800.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcvac4 | VAC 4 | Fracht | 16.6 | 413.8 (1200.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcvc3 | VC 3 | Fracht | 16.6 | 103.4 (300.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| suphidias | GTDr Phidias | Frachter | 10.0 | 51.7 (150.0) | 0.0 | 106.4 (55.0) | 5.12 | 50.0 | Türme: RepairBeam×3 |
| frchronos | GTFr Chronos | Frachter | 64.2 | 3448.3 (10000.0) | 0.0 | 77.4 (40.0) | 0.512 | 0.0 | Türme: Avenger×1 |
| frposeidon | GTFr Poseidon | Frachter | 24.1 | 689.7 (2000.0) | 0.0 | 96.7 (50.0) | 0.853 | 0.0 | Türme: Avenger×4 |
| frbast | PVFr Bast | Frachter | 38.3 | 689.7 (2000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 |  |
| frmaat | PVFr Ma'at | Frachter | 45.5 | 1551.7 (4500.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Avenger×1, Vasudan Turret×2 |
| frsatis | PVFr Satis | Frachter | 46.6 | 1724.1 (5000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Vasudan Turret×5 |
| frasmodeus | SFr Asmodeus | Frachter | 53.6 | 2758.6 (8000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Disruptor×1, Shivan Heavy Laser×1, Shivan Light Laser×2 |
| frmephisto | SFr Mephisto | Frachter | 60.2 | 1724.1 (5000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Shivan Light Laser×4 |
| sgcerberus | GTSG Cerberus | Geschützturm | 9.0 | 51.7 (150.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Avenger×2 |
| sgwatchdog | GTSG Watchdog | Geschützturm | 9.0 | 6.9 (20.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Terran Turret×2 |
| sgankh | PVSG Ankh | Geschützturm | 10.0 | 6.9 (20.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Vasudan Turret×2 |
| sgtrident | SSG Trident | Geschützturm | 11.0 | 34.5 (100.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Shivan Heavy Laser×2 |
| fiangel | GTF Angel | Jäger | 21.0 | 69.0 (200.0) | 69.0 | 125.7 (65.0) | 3.2 | 100.0 | ML-16 Laser, Fury |
| fiapollo | GTF Apollo | Jäger | 21.0 | 82.8 (240.0) | 120.7 | 116.1 (60.0) | 4.0 | 100.0 | Avenger, ML-16 Laser, MX-50, MX-50 |
| fiherc | GTF Hercules | Jäger | 20.0 | 86.2 (250.0) | 206.9 | 96.7 (50.0) | 3.2 | 150.0 | Avenger, Disruptor, Interceptor, Fury |
| fiulysses | GTF Ulysses | Jäger | 16.0 | 62.1 (180.0) | 131.0 | 135.4 (70.0) | 4.267 | 80.0 | Avenger, ML-16 Laser, MX-50 |
| fivalyrie | GTF Valkyrie | Jäger | 21.0 | 69.0 (200.0) | 69.0 | 164.4 (85.0) | 3.657 | 100.0 | ML-16 Laser, Prometheus, MX-50 |
| fianubis | PVF Anubis | Jäger | 23.0 | 55.2 (160.0) | 69.0 | 145.1 (75.0) | 4.267 | 100.0 | ML-16 Laser, Fury |
| fihorus | PVF Horus | Jäger | 26.0 | 41.4 (120.0) | 69.0 | 174.1 (90.0) | 3.657 | 100.0 | Avenger, Flail, MX-50, Phoenix V |
| fiseth | PVF Seth | Jäger | 20.0 | 96.6 (280.0) | 200.0 | 106.4 (55.0) | 3.2 | 100.0 | ML-16 Laser, Avenger, MX-50, Stiletto |
| fitoth | PVF Thoth | Jäger | 17.0 | 69.0 (200.0) | 69.0 | 125.7 (65.0) | 4.741 | 150.0 | Prometheus, Interceptor |
| fibasilisk | SF Basilisk | Jäger | 21.5 | 34.5 (100.0) | 327.6 | 125.7 (65.0) | 3.657 | 150.0 | Shivan Mega Laser, Shivan Heavy Laser, Phoenix V#Shivan, Hornet#Shivan |
| fidragon | SF Dragon | Jäger | 16.8 | 34.5 (100.0) | 241.4 | 145.1 (75.0) | 5.12 | 100.0 | Shivan Heavy Laser, Shivan Heavy Laser, Interceptor#Shivan |
| fimanticore | SF Manticore | Jäger | 15.5 | 34.5 (100.0) | 172.4 | 168.3 (87.0) | 4.0 | 100.0 | Shivan Mega Laser, Interceptor#Shivan, MX-50#Shivan |
| fiscorpion | SF Scorpion | Jäger | 17.3 | 62.1 (180.0) | 206.9 | 135.4 (70.0) | 6.4 | 100.0 | Shivan Light Laser, Shivan Heavy Laser, MX-50#Shivan |
| crfenris | GTC Fenris | Kreuzer | 82.6 | 2758.6 (8000.0) | 0.0 | 38.7 (20.0) | 0.32 | 100.0 | Türme: Fusion Mortar×1, Terran Turret×8 |
| crleviathan | GTC Leviathan | Kreuzer | 82.6 | 12069.0 (35000.0) | 0.0 | 19.3 (10.0) | 0.16 | 100.0 | Türme: FighterKiller×1, Terran Turret×8 |
| scfaustus | GTSC Faustus | Kreuzer | 64.4 | 1034.5 (3000.0) | 0.0 | 48.4 (25.0) | 0.107 | 100.0 | Türme: ML-16 Laser×4, Terran Turret Weak×2 |
| craten | PVC Aten | Kreuzer | 78.0 | 6206.9 (18000.0) | 0.0 | 48.4 (25.0) | 0.116 | 100.0 | Türme: Avenger×2, Vasudan Turret×4 |
| crcain | SC Cain | Kreuzer | 70.0 | 6896.6 (20000.0) | 0.0 | 58.0 (30.0) | 0.183 | 100.0 | Türme: FighterKiller#Shivan×2, Shivan Heavy Laser×3, Shivan Light Laser×4 |
| crlilith | SC Lilith | Kreuzer | 70.0 | 25862.1 (75000.0) | 0.0 | 38.7 (20.0) | 0.116 | 100.0 | Türme: Shivan Cluster×2, Shivan Heavy Laser×1, Shivan Turret Laser×6 |
| ephermes | GTEP Hermes | Rettungskapsel | 14.0 | 69.0 (200.0) | 34.5 | 77.4 (40.0) | 3.2 | 50.0 |  |
| epra | PVEP Ra | Rettungskapsel | 23.0 | 69.0 (200.0) | 34.5 | 77.4 (40.0) | 3.2 | 50.0 |  |
| sucentaur | GTS Centaur | Sonstiges | 26.0 | 172.4 (500.0) | 172.4 | 135.4 (70.0) | 4.267 | 0.0 |  |
| suscarab | PVS Scarab | Sonstiges | 27.0 | 172.4 (500.0) | 172.4 | 135.4 (70.0) | 4.267 | 0.0 |  |
| inarcadia | GTI Arcadia | Station | 790.4 | 34482.8 (100000.0) | 0.0 | 0.0 (0.0) | None | 100.0 | Türme: FighterKiller×5, Terran Turret×19 |
| inpolaris | GTI Polaris Extension | Station | 232.0 | 1724.1 (5000.0) | 0.0 | 0.0 (0.0) | None | 0.0 |  |
| inpolarispylon | GTI Polaris Pylon | Station | 232.0 | 1724.1 (5000.0) | 0.0 | 0.0 (0.0) | None | 0.0 |  |
| inkarnak | PVI Karnak | Station | 1091.2 | 68965.5 (200000.0) | 0.0 | 0.0 (0.0) | None | 100.0 | Türme: FighterKiller×17, Vasudan Turret×21 |
| inpharos | Terran NavBuoy | Station | 26.8 | 34.5 (100.0) | 0.0 | 0.0 (0.0) | None | 0.0 |  |
| trelysium | GTT Elysium | Transporter | 22.7 | 1206.9 (3500.0) | 0.0 | 77.4 (40.0) | 3.2 | 0.0 | Türme: ML-16 Laser×1 |
| trisis | PVT Isis | Transporter | 25.9 | 1724.1 (5000.0) | 0.0 | 67.7 (35.0) | 3.2 | 0.0 | Türme: Avenger×2 |
| trazrael | ST Azrael | Transporter | 44.2 | 689.7 (2000.0) | 0.0 | 106.4 (55.0) | 3.2 | 0.0 | Türme: Shivan Light Laser×3 |
| deorionleft | GTD Orion | Zerstörer | 438.0 | 34482.8 (100000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: Terran Huge Turret×15, Terran Turret×11 |
| deorionright | GTD Orion | Zerstörer | 438.0 | 34482.8 (100000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: Terran Huge Turret×15, Terran Turret×11 |
| detyphon | PVD Typhon | Zerstörer | 462.6 | 41379.3 (120000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: FighterKiller×6, Vasudan Huge Turret×5, Vasudan Turret×4 |
| dedemon | SD Demon | Zerstörer | 459.8 | 34482.8 (100000.0) | 0.0 | 38.7 (20.0) | 0.064 | 100.0 | Türme: FighterKiller#Shivan×5, Shivan Megafunk Turret×3, Shivan Turret Laser×18 |
| sdlucifer | SD Lucifer | Zerstörer | 587.4 | 275862.1 (800000.0) | 275862.1 | 29.0 (15.0) | 0.064 | 100.0 | Türme: FighterKiller#Shivan×2, SSLBeam×2, Shivan Cluster×2, Shivan Turret Laser×11 |

\* Schild laut Tabelle vorhanden, nach Grundregel 3 aber 0 (Großkampfschiffe ohne Schilde, Lucifer ausgenommen).

## Waffen

| Waffe | Art | Schaden (Orig.) | Tempo m/s | Reichweite m | Feuerpause s | Energie | Zielarten (Vorschlag) |
|---|---|---|---|---|---|---|---|
| Akheton SDG | Geschoss | 10.3 (30.0) | 967.1 | 1451.0 | 0.35 | 1.6 | alle |
| Avenger | Geschoss | 5.5 (16.0) | 1015.5 | 1929.0 | 0.25 | 0.3 | alle |
| Banshee | Geschoss | 9.0 (26.0) | 1257.2 | 1886.0 | 0.4 | 1.6 | alle |
| Barracuda | Rakete | 344.8 (1000.0) | 193.4 | 5803.0 | 10.0 | 0.0 | Großkampfschiffe, Stationen |
| Cluster Baby | Geschoss | 12.1 (35.0) | 338.5 | 2031.0 | 0.5 | 0.0 | alle |
| Cluster Baby Weak | Geschoss | 10.3 (30.0) | 338.5 | 2708.0 | 0.5 | 0.0 | alle |
| Cluster Bomb | Geschoss | 20.7 (60.0) | 309.5 | 1547.0 | 5.0 | 0.0 | alle |
| Cluster Bomb Baby | Geschoss | 12.1 (35.0) | 483.6 | 145.0 | 0.5 | 0.0 | alle |
| Cluster Bomb#Shivan | Geschoss | 20.7 (60.0) | 309.5 | 1547.0 | 5.0 | 0.0 | alle |
| D-Advanced | Geschoss | 8.6 (25.0) | 1112.2 | 1668.0 | 0.6 | 0.75 | alle |
| D-Missile | Rakete | 0.3 (1.0) | 154.7 | 2321.0 | 5.0 | 0.0 | Großkampfschiffe, Stationen |
| D-Missile#Shivan | Rakete | 0.3 (1.0) | 154.7 | 2321.0 | 5.0 | 0.0 | Großkampfschiffe, Stationen |
| Debug Laser | Geschoss | 3.8 (11.0) | 406.2 | 1219.0 | 0.2 | 0.0 | alle |
| Disruptor | Geschoss | 5.2 (15.0) | 918.8 | 1240.0 | 0.3 | 0.25 | alle |
| EM Pulse | Geschoss | 15.5 (45.0) | 483.6 | 2418.0 | 2.0 | 0.0 | alle |
| EM Pulse#Shivan | Geschoss | 15.5 (45.0) | 483.6 | 2418.0 | 2.0 | 0.0 | alle |
| Enemy MX-50 | Geschoss | 5.2 (15.0) | 290.1 | 3482.0 | 0.75 | 0.0 | alle |
| Enemy MX-50#Shivan | Geschoss | 5.2 (15.0) | 290.1 | 3482.0 | 0.75 | 0.0 | alle |
| Fang | Geschoss | 6.9 (20.0) | 580.3 | 1015.0 | 0.35 | 0.0 | alle |
| FighterKiller | Geschoss | 34.5 (100.0) | 367.5 | 1838.0 | 8.0 | 0.0 | Kreuzer und größer |
| FighterKiller#Shivan | Geschoss | 34.5 (100.0) | 367.5 | 1838.0 | 8.0 | 0.0 | Kreuzer und größer |
| Flail | Geschoss | 1.0 (3.0) | 1934.2 | 2321.0 | 0.15 | 0.1 | alle |
| Fury | Geschoss | 10.3 (30.0) | 580.3 | 1741.0 | 0.3 | 0.0 | alle |
| Fury#Shivan | Geschoss | 10.3 (30.0) | 580.3 | 1741.0 | 0.3 | 0.0 | alle |
| Fusion Mortar | Geschoss | 27.6 (80.0) | 193.4 | 3868.0 | 1.0 | 0.0 | Großkampfschiffe, Stationen |
| Harbinger | Rakete | 1103.4 (3200.0) | 96.7 | 2901.0 | 30.0 | 0.0 | Großkampfschiffe, Stationen |
| Harbinger#End | Rakete | 1103.4 (3200.0) | 174.1 | 3482.0 | 10.0 | 0.0 | Großkampfschiffe, Stationen |
| Harbinger#Shivan | Rakete | 1103.4 (3200.0) | 96.7 | 2901.0 | 30.0 | 0.0 | Großkampfschiffe, Stationen |
| Havoc | Geschoss | 20.7 (60.0) | 386.8 | 2321.0 | 1.0 | 0.0 | alle |
| Hornet | Geschoss | 8.6 (25.0) | 367.5 | 2573.0 | 2.0 | 0.0 | alle |
| Hornet#Shivan | Geschoss | 8.6 (25.0) | 367.5 | 2573.0 | 2.0 | 0.0 | alle |
| Hornet#Weak | Geschoss | 5.2 (15.0) | 367.5 | 2205.0 | 2.0 | 0.0 | alle |
| Hornet#Weak#Shivan | Geschoss | 5.2 (15.0) | 367.5 | 2205.0 | 2.0 | 0.0 | alle |
| Interceptor | Geschoss | 51.7 (150.0) | 483.6 | 2418.0 | 2.0 | 0.0 | alle |
| Interceptor#Shivan | Geschoss | 51.7 (150.0) | 483.6 | 2418.0 | 2.0 | 0.0 | alle |
| Interceptor#Weak | Geschoss | 20.7 (60.0) | 483.6 | 2418.0 | 3.0 | 0.0 | alle |
| Interceptor#Weak#Shivan | Geschoss | 20.7 (60.0) | 483.6 | 2418.0 | 3.0 | 0.0 | alle |
| Leech Cannon | Geschoss | 0.3 (1.0) | 870.4 | 1741.0 | 0.3 | 0.4 | alle |
| LRSSLBeam | Strahl | 293.1 (850.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| ML-16 Laser | Geschoss | 1.7 (5.0) | 870.4 | 1741.0 | 0.2 | 0.2 | alle |
| MX-50 | Geschoss | 8.6 (25.0) | 290.1 | 2901.0 | 0.75 | 0.0 | alle |
| MX-50#Shivan | Geschoss | 8.6 (25.0) | 290.1 | 2901.0 | 0.75 | 0.0 | alle |
| Phoenix V | Geschoss | 120.7 (350.0) | 338.5 | 3385.0 | 5.0 | 0.0 | Bomber und größer |
| Phoenix V#Shivan | Geschoss | 120.7 (350.0) | 338.5 | 3385.0 | 5.0 | 0.0 | Bomber und größer |
| Prometheus | Geschoss | 6.9 (20.0) | 870.4 | 1741.0 | 0.3 | 0.4 | alle |
| Prometheus A | Geschoss | 10.3 (30.0) | 1450.7 | 2901.0 | 0.35 | 1.0 | alle |
| Prometheus R | Geschoss | 6.2 (18.0) | 870.4 | 1741.0 | 0.45 | 0.6 | alle |
| Railgun | Geschoss | 10.3 (30.0) | 1934.2 | 2901.0 | 2.0 | 5.0 | alle |
| RepairBeam | Strahl | 0.0 (0.0) | None | None | 3.0 | 0.3 | eigene Schiffe (Reparatur) |
| S-Breaker | Geschoss | 13.8 (40.0) | 773.7 | 3095.0 | 0.3 | 0.2 | alle |
| S_Cluster Baby | Geschoss | 12.1 (35.0) | 338.5 | 2031.0 | 0.5 | 0.0 | alle |
| S_Cluster Baby Weak | Geschoss | 10.3 (30.0) | 338.5 | 2708.0 | 0.5 | 0.0 | alle |
| S_Cluster Bomb Baby | Geschoss | 12.1 (35.0) | 483.6 | 145.0 | 0.5 | 0.0 | alle |
| Serkr | Rakete | 689.7 (2000.0) | 183.8 | 4594.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Serkr#short | Rakete | 689.7 (2000.0) | 183.8 | 2894.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Shivan Cluster | Rakete | 20.7 (60.0) | 174.1 | 870.0 | 20.0 | 0.0 | Kreuzer und größer |
| Shivan Heavy Laser | Geschoss | 5.2 (15.0) | 918.8 | 1838.0 | 0.5 | 0.4 | alle |
| Shivan Light Laser | Geschoss | 2.8 (8.0) | 870.4 | 1741.0 | 0.3 | 0.3 | alle |
| Shivan Mega Laser | Geschoss | 10.3 (30.0) | 773.7 | 1161.0 | 0.75 | 0.9 | alle |
| Shivan Megafunk Turret | Geschoss | 44.8 (130.0) | 232.1 | 2785.0 | 3.4 | 0.3 | Kreuzer und größer |
| Shivan Super Laser | Geschoss | 5172.4 (15000.0) | 1934.2 | 58027.0 | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| Shivan Turret Laser | Geschoss | 20.7 (60.0) | 483.6 | 2418.0 | 1.2 | 0.3 | Kreuzer und größer |
| Shivan Uber Laser | Geschoss | 25.9 (75.0) | 1160.5 | 2321.0 | 1.0 | 1.2 | alle |
| Shivan Weak Turret Laser | Geschoss | 6.9 (20.0) | 677.0 | 3385.0 | 0.7 | 0.3 | Kreuzer und größer |
| Shrapnel | Geschoss | 3.4 (10.0) | 338.5 | 338.0 | 0.5 | 0.0 | alle |
| SSLBeam | Strahl | 293.1 (850.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| Standard Flak | Geschoss | 10.3 (30.0) | 1354.0 | 2031.0 | 0.15 | 0.0 | Kleinschiffe |
| Stiletto | Rakete | 267.2 (775.0) | 290.1 | 4352.0 | 2.0 | 0.0 | Großkampfschiffe, Stationen |
| Stiletto#Shivan | Rakete | 267.2 (775.0) | 290.1 | 4352.0 | 2.0 | 0.0 | Großkampfschiffe, Stationen |
| Swarmer | Geschoss | 20.7 (60.0) | 483.6 | 2418.0 | 15.0 | 0.0 | Kreuzer und größer |
| Synaptic | Rakete | 20.7 (60.0) | 174.1 | 435.0 | 5.0 | 0.0 | alle |
| Synaptic#Shivan | Rakete | 20.7 (60.0) | 174.1 | 435.0 | 5.0 | 0.0 | alle |
| Terran Huge Turret | Geschoss | 34.5 (100.0) | 338.5 | 4062.0 | 3.0 | 0.3 | Kreuzer und größer |
| Terran Turret | Geschoss | 12.1 (35.0) | 531.9 | 2660.0 | 1.0 | 0.3 | Kreuzer und größer |
| Terran Turret Weak | Geschoss | 12.1 (35.0) | 531.9 | 2660.0 | 1.0 | 0.3 | Kreuzer und größer |
| Training | Geschoss | 1.7 (5.0) | 386.8 | 1547.0 | 0.5 | 0.3 | alle |
| Tsunami | Rakete | 517.2 (1500.0) | 116.1 | 2901.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Tsunami#Shivan | Rakete | 517.2 (1500.0) | 116.1 | 2901.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Type One | Geschoss | None (None) | 58.0 | None | 0.5 | None | alle |
| UD-1 Volz | Geschoss | 5.2 (15.0) | 870.4 | 1741.0 | 0.3 | 0.5 | alle |
| Unknown Bomb | Rakete | 517.2 (1500.0) | 116.1 | 2901.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Unknown Megabomb | Rakete | 1103.4 (3200.0) | 96.7 | 2901.0 | 30.0 | 0.0 | Großkampfschiffe, Stationen |
| Vasudan Flux Cannon | Geschoss | 172.4 (500.0) | 154.7 | 2321.0 | 5.0 | 0.0 | Großkampfschiffe, Stationen |
| Vasudan Huge Turret | Geschoss | 34.5 (100.0) | 338.5 | 4062.0 | 3.0 | 0.3 | Kreuzer und größer |
| Vasudan Light Laser | Geschoss | 1.7 (5.0) | 580.3 | 1741.0 | 0.5 | 0.3 | alle |
| Vasudan Turret | Geschoss | 12.1 (35.0) | 531.9 | 2660.0 | 1.0 | 0.3 | Kreuzer und größer |
| Vasudan Turret Weak | Geschoss | 12.1 (35.0) | 531.9 | 2660.0 | 1.0 | 0.3 | Kreuzer und größer |
| VLL-9 Laser | Geschoss | 3.4 (10.0) | 580.3 | 1741.0 | 0.5 | 0.3 | alle |

## Lücken (nicht in den Tabellen gefunden, Silvio fragen)

- keine
