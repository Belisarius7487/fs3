# Datenblätter FS2 (und freier Bereich)

Erzeugt von `tools/datenblaetter.py` aus den Originaltabellen im Repo. **Entwurf, Umrechnungsfaktoren und Zielarten noch nicht von Silvio abgenommen.**

Zeichengröße in Metern = Breite, wie das Spiel das Schiff heute zeichnet (nicht maßstabsgetreu). Spielfeld: 1821 m breit.

Umrechnung: Tempo ×1.934, Wendigkeit ×2.037, Hülle, Schild und Schaden ×0.345 (ein gemeinsamer Faktor). Die Originalwerte stehen daneben.

## Schiffe und Stationen

| Schlüssel | Schiff | Klasse | Zeichengröße m | Hülle (Orig.) | Schild | Tempo m/s (Orig.) | Wendigkeit rad/s | Waffenenergie | Standardbewaffnung |
|---|---|---|---|---|---|---|---|---|---|
| boartemis | GTB Artemis | Bomber | 36.0 | 94.8 (275.0) | 241.4 | 125.7 (65.0) | 2.56 | 100.0 | Subach HL-7, Hornet, Cyclops#short, Cyclops#short |
| boartemisdh | GTB Artemis D.H. | Bomber | 36.0 | 94.8 (275.0) | 241.4 | 125.7 (65.0) | 2.56 | 100.0 | Subach HL-7, Hornet, Cyclops#short, Cyclops#short |
| boboanerges | GTB Boanerges | Bomber | 34.0 | 112.1 (325.0) | 293.1 | 106.4 (55.0) | 2.327 | 100.0 | Prometheus R, Hornet, Cyclops#short, Cyclops#short |
| bomedusa | GTB Medusa | Bomber | 36.0 | 120.7 (350.0) | 241.4 | 96.7 (50.0) | 2.56 | 100.0 | Prometheus R, Hornet, Cyclops#short, Cyclops#short; Türme: Prometheus R×1 |
| boursa | GTB Ursa | Bomber | 40.2 | 189.7 (550.0) | 293.1 | 87.0 (45.0) | 2.327 | 150.0 | Prometheus R, Prometheus R, Hornet, Piranha, Cyclops#short; Türme: UD-8 Kayser×1 |
| bozeus | GTB Zeus | Bomber | 20.0 | 69.0 (200.0) | 155.2 | 106.4 (55.0) | 3.2 | 100.0 | Prometheus R, Prometheus R, Trebuchet, Stiletto II, Piranha |
| bobakha | GVB Bakha | Bomber | 18.0 | 151.7 (440.0) | 213.8 | 125.7 (65.0) | 3.048 | 100.0 | Mekhu HL-7, Mekhu HL-7, Piranha, Stiletto II |
| boosiris | GVB Osiris | Bomber | 40.0 | 206.9 (600.0) | 206.9 | 96.7 (50.0) | 2.56 | 100.0 | Mekhu HL-7, Piranha, Stiletto II, Trebuchet; Türme: Prometheus R×2 |
| bosekhmet | GVB Sekhmet | Bomber | 23.0 | 172.4 (500.0) | 293.1 | 116.1 (60.0) | 3.2 | 100.0 | Prometheus R, Hornet, Piranha, Cyclops#short |
| bonahema | SB Nahema | Bomber | 37.4 | 103.4 (300.0) | 310.3 | 174.1 (90.0) | 2.133 | 100.0 | Shivan Light Laser, Shivan Heavy Laser, Piranha, Trebuchet, Piranha |
| bonephilim | SB Nephilim | Bomber | 42.6 | 172.4 (500.0) | 551.7 | 116.1 (60.0) | 2.133 | 100.0 | Shivan Light Laser, Rockeye, Piranha, Trebuchet, Rockeye; Türme: Shivan Light Laser×2 |
| boseraphim | SB Seraphim | Bomber | 43.6 | 172.4 (500.0) | 551.7 | 116.1 (60.0) | 2.133 | 100.0 | Shivan Light Laser, Shivan Light Laser, Shivan Light Laser, Rockeye, Piranha, Trebuchet, Rockeye; Türme: Shivan Light Laser×2 |
| botaurvi | SB Taurvi | Bomber | 30.0 | 206.9 (600.0) | 344.8 | 125.7 (65.0) | 2.133 | 100.0 | Shivan Light Laser, Shivan Heavy Laser, Piranha, Trebuchet |
| fcsac2 | SAC 2 | Fracht | 13.1 | 413.8 (1200.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcsac3 | SAC 3 | Fracht | 122.7 | 103.4 (300.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcsc5 | SC 5 | Fracht | 16.6 | 103.4 (300.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fctac1 | TAC 1 | Fracht | 27.8 | 413.8 (1200.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fctc2 | TC 2 | Fracht | 16.6 | 103.4 (300.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcmeson | TC-Meson Bomb | Fracht | 178.8 | 137.9 (400.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fctctri | TC-TRI | Fracht | 122.1 | 103.4 (300.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fctsc2 | TSC 2 | Fracht | 16.6 | 206.9 (600.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcttc1 | TTC 1 | Fracht | 12.5 | 275.9 (800.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcvac4 | VAC 4 | Fracht | 16.6 | 413.8 (1200.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| fcvac5 | VAC 5 | Fracht | 25.4 | 413.8 (1200.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| frposeidon | GTFR Poseidon | Frachter | 24.1 | 689.7 (2000.0) | 0.0 | 96.7 (50.0) | 0.853 | 0.0 | Türme: Subach HL-7×4 |
| frtriton | GTFR Triton | Frachter | 148.6 | 1724.1 (5000.0) | 0.0 | 58.0 (30.0) | 0.853 | 0.0 | Türme: Standard Flak×1, Subach HL-7×1 |
| frbes | GVFr Bes | Frachter | 26.9 | 1551.7 (4500.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Terran Turret×2 |
| frsatis | GVFr Satis | Frachter | 46.6 | 1724.1 (5000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Terran Turret×5 |
| frmaat | PVFR Ma'at | Frachter | 45.5 | 1551.7 (4500.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Mekhu HL-7×1, Terran Turret×2 |
| frasmodeus | SFr Asmodeus | Frachter | 53.6 | 2758.6 (8000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Shivan Heavy Laser×1, Shivan Light Laser×2, Standard Flak×1 |
| frdis | SFr Dis | Frachter | 127.4 | 1724.1 (5000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Shivan Light Laser×4 |
| frmephisto | SFr Mephisto | Frachter | 60.2 | 1724.1 (5000.0) | 0.0 | 96.7 (50.0) | 0.512 | 0.0 | Türme: Shivan Light Laser×4 |
| sgalastor | GTSG Alastor | Geschützturm | 13.0 | 86.2 (250.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Subach HL-7×2 |
| sgankh | GVSG Ankh | Geschützturm | 10.0 | 6.9 (20.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Terran Turret×2 |
| sgbelial | SSG Belial | Geschützturm | 22.0 | 55.2 (160.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Shivan Heavy Laser×4 |
| sgtrident | SSG Trident | Geschützturm | 11.0 | 34.5 (100.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 | Türme: Shivan Heavy Laser×2 |
| fiares | GTF Ares | Jäger | 20.0 | 146.6 (425.0) | 224.1 | 96.7 (50.0) | 2.844 | 180.0 | Subach HL-7, Prometheus R, Harpoon, Hornet |
| fierinyes | GTF Erinyes | Jäger | 17.0 | 112.1 (325.0) | 172.4 | 125.7 (65.0) | 3.368 | 150.0 | Subach HL-7, Prometheus R, Harpoon, Hornet |
| fiherc | GTF Hercules | Jäger | 20.0 | 86.2 (250.0) | 206.9 | 96.7 (50.0) | 3.2 | 150.0 | Subach HL-7, Prometheus R, Harpoon, Hornet |
| fihercmk2 | GTF Hercules Mark II | Jäger | 17.0 | 94.8 (275.0) | 210.3 | 106.4 (55.0) | 3.368 | 150.0 | Subach HL-7, Prometheus R, Harpoon, Hornet |
| filoki | GTF Loki | Jäger | 20.0 | 86.2 (250.0) | 137.9 | 145.1 (75.0) | 4.0 | 150.0 | Subach HL-7, Prometheus R, Harpoon |
| fimyrmidon | GTF Myrmidon | Jäger | 16.0 | 100.0 (290.0) | 134.5 | 145.1 (75.0) | 3.2 | 150.0 | Prometheus R, Subach HL-7, Rockeye, Tornado, Tempest |
| fipegasus | GTF Pegasus | Jäger | 19.0 | 75.9 (220.0) | 113.8 | 174.1 (90.0) | 5.12 | 150.0 | Subach HL-7, Harpoon, Hornet |
| fiperseus | GTF Perseus | Jäger | 17.0 | 91.4 (265.0) | 120.7 | 154.7 (80.0) | 3.879 | 150.0 | Subach HL-7, Prometheus R, Harpoon, Hornet |
| fiulysses | GTF Ulysses | Jäger | 16.0 | 62.1 (180.0) | 131.0 | 135.4 (70.0) | 4.267 | 80.0 | Subach HL-7, Prometheus R, Harpoon |
| fihorus | GVF Horus | Jäger | 26.0 | 58.6 (170.0) | 79.3 | 174.1 (90.0) | 3.765 | 100.0 | Mekhu HL-7, Morning Star, Rockeye, Trebuchet |
| fiptah | GVF Ptah | Jäger | 17.0 | 75.9 (220.0) | 113.8 | 174.1 (90.0) | 5.12 | 150.0 | Mekhu HL-7, Harpoon, Hornet |
| fiserapis | GVF Serapis | Jäger | 14.0 | 75.9 (220.0) | 69.0 | 145.1 (75.0) | 4.923 | 150.0 | Prometheus R, Akheton SDG, Harpoon, Harpoon |
| fiseth | GVF Seth | Jäger | 20.0 | 96.6 (280.0) | 200.0 | 106.4 (55.0) | 3.2 | 100.0 | Mekhu HL-7, Mekhu HL-7, Rockeye, Stiletto II |
| fitauret | GVF Tauret | Jäger | 17.5 | 103.4 (300.0) | 182.8 | 125.7 (65.0) | 3.122 | 100.0 | Mekhu HL-7, Mekhu HL-7, Rockeye, Rockeye |
| fitoth | GVF Thoth | Jäger | 17.0 | 69.0 (200.0) | 69.0 | 125.7 (65.0) | 4.741 | 150.0 | Prometheus R, Harpoon |
| fiaeshma | SF Aeshma | Jäger | 30.0 | 43.1 (125.0) | 293.1 | 131.5 (68.0) | 3.879 | 150.0 | Shivan Mega Laser, Shivan Heavy Laser, Trebuchet |
| fiastaroth | SF Astaroth | Jäger | 21.0 | 34.5 (100.0) | 155.2 | 154.7 (80.0) | 3.765 | 100.0 | Shivan Mega Laser, Harpoon, Rockeye |
| fibasilisk | SF Basilisk | Jäger | 21.5 | 34.5 (100.0) | 327.6 | 125.7 (65.0) | 3.657 | 150.0 | Shivan Mega Laser, Shivan Heavy Laser, Trebuchet, Hornet |
| fidragon | SF Dragon | Jäger | 16.8 | 34.5 (100.0) | 241.4 | 145.1 (75.0) | 5.12 | 100.0 | Shivan Heavy Laser, Shivan Heavy Laser, Harpoon |
| fimanticore | SF Manticore | Jäger | 15.5 | 34.5 (100.0) | 172.4 | 168.3 (87.0) | 4.0 | 100.0 | Shivan Mega Laser, Harpoon, Rockeye |
| fimara | SF Mara | Jäger | 17.8 | 69.0 (200.0) | 213.8 | 135.4 (70.0) | 4.267 | 150.0 | Shivan Mega Laser, Shivan Heavy Laser, Trebuchet, Hornet |
| codeimos | GTCv Deimos | Korvette | 175.4 | 27586.2 (80000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: AAAf×4, Piranha×2, Standard Flak×6, TerSlash×4, Terran Huge Turret×4, Terran Turret×6 |
| ntfcodeimos | GTCv Deimos | Korvette | 175.4 | 27586.2 (80000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: AAAf×4, Piranha×2, Standard Flak×6, TerSlash×4, Terran Huge Turret×4, Terran Turret×6 |
| cosobek | GVCv Sobek | Korvette | 153.6 | 27586.2 (80000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: AAAf×4, Standard Flak×5, Terran Huge Turret×3, Terran Turret×8, VSlash×2 |
| coiceni | NTF Iceni | Korvette | 231.6 | 31034.5 (90000.0) | 0.0 | 67.7 (35.0) | 0.128 | 100.0 | Türme: BGreen×3, MX-52×2, Piranha×2, Standard Flak×2, Terran Huge Turret×7, Terran Turret×9 |
| comoloch | SCv Moloch | Korvette | 176.8 | 27586.2 (80000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: Heavy Flak×1, MX-52×2, Piranha×1, SRed×3, Shivan Cluster×1, Shivan Turret Laser×5, Standard Flak×3 |
| craeolus | GTC Aeolus | Kreuzer | 86.4 | 13103.4 (38000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: AAAf×2, SGreen×2, Standard Flak×6, Terran Huge Turret×2 |
| ntfcraeolus | GTC Aeolus | Kreuzer | 86.4 | 13103.4 (38000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: AAAf×2, SGreen×2, Standard Flak×6, Terran Huge Turret×2 |
| crfenris | GTC Fenris | Kreuzer | 82.6 | 3448.3 (10000.0) | 0.0 | 38.7 (20.0) | 0.32 | 100.0 | Türme: AAAf×2, Fusion Mortar×1, LTerSlash×1, Terran Turret×5 |
| ntfcrfenris | GTC Fenris | Kreuzer | 82.6 | 3448.3 (10000.0) | 0.0 | 38.7 (20.0) | 0.32 | 100.0 | Türme: AAAf×2, Fusion Mortar×1, LTerSlash×1, Terran Turret×5 |
| crleviathan | GTC Leviathan | Kreuzer | 82.6 | 12069.0 (35000.0) | 0.0 | 19.3 (10.0) | 0.16 | 100.0 | Türme: AAAf×4, Fusion Mortar×1, SGreen×1, Terran Turret×3 |
| ntfcrleviathan | GTC Leviathan | Kreuzer | 82.6 | 12069.0 (35000.0) | 0.0 | 19.3 (10.0) | 0.16 | 100.0 | Türme: AAAf×4, Fusion Mortar×1, SGreen×1, Terran Turret×3 |
| mehippocrates | GTM Hippocrates | Kreuzer | 116.0 | 3448.3 (10000.0) | 0.0 | 38.7 (20.0) | 0.32 | 100.0 | Türme: AAAf×1, LTerSlash×1, Terran Turret×3 |
| scfaustus | GTSC Faustus | Kreuzer | 64.4 | 1034.5 (3000.0) | 0.0 | 48.4 (25.0) | 0.107 | 100.0 | Türme: Akheton SDG×1, Rockeye×1, Subach HL-7×3, Tempest×1, Terran Turret Weak×3 |
| sgmjolnir | GTSG Mjolnir | Kreuzer | 53.6 | 862.1 (2500.0) | 0.0 * | 0.0 (0.0) | 0.0 | 100.0 | Türme: MjolnirBeam×1 |
| craten | GVC Aten | Kreuzer | 78.0 | 6206.9 (18000.0) | 0.0 | 48.4 (25.0) | 0.116 | 100.0 | Türme: AAAf×2, Subach HL-7×2, Terran Turret×2 |
| crmentu | GVC Mentu | Kreuzer | 96.4 | 20689.7 (60000.0) | 0.0 | 67.7 (35.0) | 0.128 | 100.0 | Türme: AAAf×3, Standard Flak×3, Subach HL-7×1, Terran Huge Turret×2, Terran Turret×7 |
| crcain | SC Cain | Kreuzer | 70.0 | 6896.6 (20000.0) | 0.0 | 58.0 (30.0) | 0.183 | 100.0 | Türme: FighterKiller×2, SAAA×1, SRed×1, Shivan Heavy Laser×2, Shivan Light Laser×3 |
| crlilith | SC Lilith | Kreuzer | 70.0 | 25862.1 (75000.0) | 0.0 | 38.7 (20.0) | 0.116 | 100.0 | Türme: LRed×1, SAAA×1, Shivan Cluster×2, Shivan Turret Laser×5 |
| crrakshasa | SC Rakshasa | Kreuzer | 101.8 | 13793.1 (40000.0) | 0.0 | 38.7 (20.0) | 0.116 | 100.0 | Türme: SAAA×1, SRed×3, Shivan Heavy Laser×2, Shivan Turret Laser×8 |
| ephermes | GTEP Hermes | Rettungskapsel | 14.0 | 69.0 (200.0) | 34.5 | 77.4 (40.0) | 3.2 | 50.0 |  |
| epra | GVEP Ra | Rettungskapsel | 23.0 | 69.0 (200.0) | 34.5 | 77.4 (40.0) | 3.2 | 50.0 |  |
| cacharybdis | GTA Charybdis | Sonstiges | 68.2 | 3448.3 (10000.0) | 0.0 | 38.7 (20.0) | 0.128 | 100.0 | Türme: Akheton SDG×1, Subach HL-7×1, Terran Turret Weak×10 |
| gmzephyrus | GTG Zephyrus | Sonstiges | 80.0 | 3448.3 (10000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: Standard Flak×2, Subach HL-7×3, Terran Turret Weak×4 |
| suhygeia | GTS Hygeia | Sonstiges | 32.0 | 172.4 (500.0) | 172.4 | 135.4 (70.0) | 4.267 | 0.0 |  |
| casetekh | GVA Setekh | Sonstiges | 70.0 | 2758.6 (8000.0) | 0.0 | 38.7 (20.0) | 0.128 | 100.0 | Türme: Akheton SDG×1, Terran Turret Weak×5 |
| gmanuket | GVG Anuket | Sonstiges | 101.4 | 1379.3 (4000.0) | 0.0 | 58.0 (30.0) | 0.128 | 100.0 | Türme: Akheton SDG×1, Standard Flak×2, Subach HL-7×2, Terran Turret Weak×4 |
| sunephthys | GVS Nephthys | Sonstiges | 34.0 | 172.4 (500.0) | 172.4 | 135.4 (70.0) | 4.267 | 0.0 |  |
| gmrahu | SSG Rahu | Sonstiges | 74.2 | 5172.4 (15000.0) | 0.0 | 48.4 (25.0) | 0.128 | 100.0 | Türme: Shivan Heavy Laser×3 |
| inarcadia | GTI Arcadia | Station | 790.4 | 34482.8 (100000.0) | 0.0 | 0.0 (0.0) | 0.064 | 100.0 | Türme: FighterKiller×5, Terran Turret×19 |
| inpharos | GTNB Pharos | Station | 26.8 | 34.5 (100.0) | 0.0 | 0.0 (0.0) | 0.64 | 0.0 |  |
| inastbase | NTF Boadicea | Station | 345.6 | 62069.0 (180000.0) | 0.0 | 67.7 (35.0) | 0.128 | 100.0 | Türme: BGreen×3, MX-52×3, Piranha×4, Standard Flak×2, Terran Huge Turret×7, Terran Turret×21 |
| trargo | GTT Argo | Transporter | 82.1 | 4655.2 (13500.0) | 0.0 | 58.0 (30.0) | 3.2 | 0.0 | Türme: Terran Turret×2 |
| trelysium | GTT Elysium | Transporter | 22.7 | 1206.9 (3500.0) | 0.0 | 77.4 (40.0) | 3.2 | 0.0 | Türme: Subach HL-7×1 |
| trisis | GVT Isis | Transporter | 25.9 | 1724.1 (5000.0) | 0.0 | 67.7 (35.0) | 3.2 | 0.0 | Türme: Mekhu HL-7×2 |
| trazrael | ST Azrael | Transporter | 44.2 | 689.7 (2000.0) | 0.0 | 106.4 (55.0) | 3.2 | 0.0 | Türme: Shivan Light Laser×3 |
| dehecate | GTD Hecate | Zerstörer | 466.8 | 34482.8 (100000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: AAAf×6, BGreen×1, Heavy Flak×2, Long Range Flak×2, Standard Flak×6, TerSlash×4, Terran Huge Turret×1, Terran Turret×5 |
| ntfdehecate | GTD Hecate | Zerstörer | 466.8 | 34482.8 (100000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: AAAf×6, BGreen×1, Heavy Flak×2, Long Range Flak×2, Standard Flak×6, TerSlash×4, Terran Huge Turret×1, Terran Turret×5 |
| deorionleft | GTD Orion | Zerstörer | 438.0 | 34482.8 (100000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: AAAf×3, BGreen×3, TerSlash×3, Terran Huge Turret×12, Terran Turret×3 |
| deorionright | GTD Orion | Zerstörer | 438.0 | 34482.8 (100000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: AAAf×3, BGreen×3, TerSlash×3, Terran Huge Turret×12, Terran Turret×3 |
| ntfdeorion | GTD Orion | Zerstörer | 438.0 | 34482.8 (100000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: AAAf×3, BGreen×3, TerSlash×3, Terran Huge Turret×12, Terran Turret×3 |
| dehatshepsut | GVD Hatshepsut | Zerstörer | 457.2 | 46551.7 (135000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: AAAf×4, BVas×3, Fusion Mortar×5, SVas×1, Standard Flak×11, Terran Huge Turret×6 |
| detyphon | GVD Typhon | Zerstörer | 462.6 | 41379.3 (120000.0) | 0.0 | 29.0 (15.0) | 0.085 | 100.0 | Türme: AAAf×2, BVas×2, FighterKiller×4, Standard Flak×5, Terran Huge Turret×2 |
| dedemon | SD Demon | Zerstörer | 459.8 | 55172.4 (160000.0) | 0.0 | 38.7 (20.0) | 0.064 | 100.0 | Türme: FighterKiller×5, LRed×2, SAAA×2, SRed×1, Shivan Megafunk Turret×2, Shivan Turret Laser×10, Standard Flak×4 |
| deravana | SD Ravana | Zerstörer | 501.2 | 34482.8 (100000.0) | 0.0 | 38.7 (20.0) | 0.064 | 100.0 | Türme: FighterKiller×1, LRed×2, SAAA×2, SRed×2, Shivan Cluster×1, Shivan Turret Laser×17, Standard Flak×5 |
| sdcolossus | GTVA Colossus | Überschwer | 1265.2 | 344827.6 (1000000.0) | 0.0 | 48.4 (25.0) | 0.064 | 100.0 | Türme: AAAf×10, BGreen×6, MX-52×8, Piranha×2, Standard Flak×12, TerSlash×7, Terran Huge Turret×20, Terran Turret×8 |
| sdsathanas | SJ Sathanas | Überschwer | 1227.6 | 344827.6 (1000000.0) | 0.0 | 48.4 (25.0) | 0.064 | 100.0 | Türme: BFRed×4, LRed×1, Long Range Flak×2, Piranha×5, SAAA×8, Shivan Turret Laser×22, Standard Flak×11 |

\* Schild laut Tabelle vorhanden, nach Grundregel 3 aber 0 (Großkampfschiffe ohne Schilde, Lucifer ausgenommen).

## Waffen

| Waffe | Art | Schaden (Orig.) | Tempo m/s | Reichweite m | Feuerpause s | Energie | Zielarten (Vorschlag) |
|---|---|---|---|---|---|---|---|
| AAAf | Strahl | 4.8 (14.0) | None | None | 5.5 | 0.3 | Kleinschiffe |
| AAAh | Strahl | 4.8 (14.0) | None | None | 5.5 | 0.3 | Kleinschiffe |
| Akheton SDG | Geschoss | 10.3 (30.0) | 967.1 | 1451.0 | 0.35 | 1.6 | alle |
| BFGreen | Strahl | 655.2 (1900.0) | None | None | 35.0 | 0.3 | Großkampfschiffe, Stationen |
| BFRed | Strahl | 724.1 (2100.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| BGreen | Strahl | 413.8 (1200.0) | None | None | 30.0 | 0.3 | Großkampfschiffe, Stationen |
| BVas | Strahl | 379.3 (1100.0) | None | None | 24.0 | 0.3 | Großkampfschiffe, Stationen |
| Circe | Geschoss | 15.5 (45.0) | 870.4 | 2611.0 | 0.4 | 1.0 | alle |
| Cluster Baby | Geschoss | 20.7 (60.0) | 338.5 | 2031.0 | 0.5 | 0.0 | alle |
| Cluster Baby Weak | Geschoss | 10.3 (30.0) | 338.5 | 2708.0 | 0.5 | 0.0 | alle |
| Cluster Bomb Baby | Geschoss | 34.5 (100.0) | 483.6 | 145.0 | 0.5 | 0.0 | alle |
| Cyclops | Rakete | 689.7 (2000.0) | 183.8 | 4594.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Cyclops#short | Rakete | 689.7 (2000.0) | 145.1 | 3627.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| EMP Adv. | Geschoss | 15.5 (45.0) | 531.9 | 2660.0 | 2.0 | 0.0 | alle |
| Enemy MX-64 | Geschoss | 10.3 (30.0) | 290.1 | 3482.0 | 0.75 | 0.0 | alle |
| FighterKiller | Geschoss | 34.5 (100.0) | 367.5 | 1838.0 | 8.0 | 0.0 | Kreuzer und größer |
| Fusion Mortar | Geschoss | 27.6 (80.0) | 193.4 | 3868.0 | 1.0 | 0.0 | Großkampfschiffe, Stationen |
| Green Beam | Strahl | 69.0 (200.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| Harpoon | Geschoss | 34.5 (100.0) | 483.6 | 2418.0 | 2.0 | 0.0 | alle |
| Harpoon D | Geschoss | 24.1 (70.0) | 348.2 | 1741.0 | 3.5 | 0.0 | alle |
| Harpoon#Weak | Geschoss | 20.7 (60.0) | 483.6 | 2418.0 | 3.0 | 0.0 | alle |
| Heavy Flak | Geschoss | 17.2 (50.0) | 1450.7 | 2176.0 | 1.5 | 0.0 | Kleinschiffe |
| Helios | Rakete | 2344.8 (6800.0) | 125.7 | 3772.0 | 30.0 | 0.0 | Großkampfschiffe, Stationen |
| Hornet | Geschoss | 8.6 (25.0) | 367.5 | 2573.0 | 2.0 | 0.0 | alle |
| Hornet D | Geschoss | 6.2 (18.0) | 367.5 | 2573.0 | 2.0 | 0.0 | alle |
| Hornet#Weak | Geschoss | 5.2 (15.0) | 367.5 | 2205.0 | 2.0 | 0.0 | alle |
| Infyrno | Geschoss | 51.7 (150.0) | 232.1 | 1625.0 | 5.0 | 0.0 | alle |
| Infyrno D | Geschoss | 34.5 (100.0) | 319.1 | 2234.0 | 5.0 | 0.0 | alle |
| Lamprey | Geschoss | 4.8 (14.0) | 870.4 | 1741.0 | 0.3 | 1.2 | alle |
| Long Range Flak | Geschoss | 6.9 (20.0) | 1450.7 | 6093.0 | 0.5 | 0.0 | Kleinschiffe |
| LRBGreen | Strahl | 655.2 (1900.0) | None | None | 35.0 | 0.3 | Großkampfschiffe, Stationen |
| LRed | Strahl | 206.9 (600.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| LTerSlash | Strahl | 51.7 (150.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| Maxim | Geschoss | 6.9 (20.0) | 3481.6 | 6963.0 | 0.15 | 1.0 | alle |
| Maxim D | Geschoss | 6.9 (20.0) | 3481.6 | 5222.0 | 0.15 | 1.0 | alle |
| Mekhu HL-7 | Geschoss | 4.1 (12.0) | 938.1 | 1876.0 | 0.15 | 0.2 | alle |
| Mekhu HL-7D | Geschoss | 4.1 (12.0) | 938.1 | 1876.0 | 0.15 | 0.2 | alle |
| MjolnirBeam | Strahl | 258.6 (750.0) | None | None | 7.0 | 0.3 | Großkampfschiffe, Stationen |
| MjolnirBeam#home | Strahl | 137.9 (400.0) | None | None | 7.0 | 0.3 | Großkampfschiffe, Stationen |
| Morning Star | Geschoss | 2.4 (7.0) | 1934.2 | 3868.0 | 0.15 | 0.8 | alle |
| MorningStar D | Geschoss | 2.4 (7.0) | 1934.2 | 3868.0 | 0.17 | 0.8 | alle |
| MX-52 | Geschoss | 8.6 (25.0) | 290.1 | 2031.0 | 30.0 | 0.0 | Kreuzer und größer |
| Piranha | Geschoss | 34.5 (100.0) | 174.1 | 696.0 | 5.0 | 0.0 | alle |
| Prometheus D | Geschoss | 6.9 (20.0) | 870.4 | 1741.0 | 0.3 | 0.4 | alle |
| Prometheus R | Geschoss | 6.2 (18.0) | 870.4 | 1741.0 | 0.45 | 0.6 | alle |
| Prometheus S | Geschoss | 10.3 (30.0) | 1450.7 | 2901.0 | 0.35 | 1.0 | alle |
| Rebel Bomb | Rakete | 137.9 (400.0) | 183.8 | 4594.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Rockeye | Geschoss | 15.5 (45.0) | 367.5 | 3675.0 | 0.5 | 0.0 | alle |
| Rockeye D | Geschoss | 15.5 (45.0) | 367.5 | 3675.0 | 1.5 | 0.0 | alle |
| S-AAA-Weak | Strahl | 1.7 (5.0) | None | None | 5.0 | 0.3 | Kleinschiffe |
| SAAA | Strahl | 3.1 (9.0) | None | None | 5.0 | 0.3 | Kleinschiffe |
| SGreen | Strahl | 72.4 (210.0) | None | None | 45.0 | 0.3 | Großkampfschiffe, Stationen |
| Shivan Cluster | Geschoss | 20.7 (60.0) | 174.1 | 870.0 | 20.0 | 0.0 | Kreuzer und größer |
| Shivan Heavy Laser | Geschoss | 5.2 (15.0) | 918.8 | 1838.0 | 0.5 | 0.4 | alle |
| Shivan Light Laser | Geschoss | 2.8 (8.0) | 870.4 | 1741.0 | 0.3 | 0.3 | alle |
| Shivan Mega Laser | Geschoss | 10.3 (30.0) | 773.7 | 1161.0 | 0.75 | 0.9 | alle |
| Shivan Megafunk Turret | Geschoss | 44.8 (130.0) | 232.1 | 2785.0 | 3.4 | 0.3 | Kreuzer und größer |
| Shivan Super Laser | Geschoss | 5172.4 (15000.0) | 1934.2 | 58027.0 | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| Shivan Turret Laser | Geschoss | 20.7 (60.0) | 483.6 | 2418.0 | 1.2 | 0.3 | Kreuzer und größer |
| Shivan Weak Turret Laser | Geschoss | 6.9 (20.0) | 677.0 | 3385.0 | 0.7 | 0.3 | Kreuzer und größer |
| SRed | Strahl | 69.0 (200.0) | None | None | 25.0 | 0.3 | Großkampfschiffe, Stationen |
| Standard Flak | Geschoss | 10.3 (30.0) | 1354.0 | 2031.0 | 0.15 | 0.0 | Kleinschiffe |
| Stiletto II | Geschoss | 267.2 (775.0) | 425.5 | 10638.0 | 2.0 | 0.0 | Großkampfschiffe, Stationen |
| Subach HL-7 | Geschoss | 5.2 (15.0) | 870.4 | 1741.0 | 0.2 | 0.2 | alle |
| Subach HL-D | Geschoss | 5.2 (15.0) | 870.4 | 1741.0 | 0.2 | 0.2 | alle |
| SVas | Strahl | 120.7 (350.0) | None | None | 20.0 | 0.3 | Großkampfschiffe, Stationen |
| Swarmer | Geschoss | 20.7 (60.0) | 483.6 | 2418.0 | 15.0 | 0.0 | Kreuzer und größer |
| TAG-A | Geschoss | 0.3 (1.0) | 773.7 | 3868.0 | 3.0 | 0.0 | alle |
| TAG-B | Geschoss | 3.4 (10.0) | 628.6 | 3143.0 | 8.0 | 0.0 | alle |
| TAG-C | Geschoss | 3.4 (10.0) | 396.5 | 5155.0 | 8.0 | 0.0 | alle |
| Targeting Laser | Strahl | 0.0 (0.0) | None | None | 0.2 | 0.2 | alle |
| Tempest | Geschoss | 15.5 (45.0) | 696.3 | 1253.0 | 0.3 | 0.0 | alle |
| Tempest D | Geschoss | 14.5 (42.0) | 696.3 | 975.0 | 0.35 | 0.0 | alle |
| Terran Huge Turret | Geschoss | 34.5 (100.0) | 338.5 | 4062.0 | 3.0 | 0.3 | Kreuzer und größer |
| Terran Turret | Geschoss | 12.1 (35.0) | 531.9 | 2660.0 | 1.0 | 0.3 | Kreuzer und größer |
| Terran Turret Weak | Geschoss | 12.1 (35.0) | 531.9 | 2660.0 | 1.0 | 0.3 | Kreuzer und größer |
| TerSlash | Strahl | 120.7 (350.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |
| Tornado | Geschoss | 8.6 (25.0) | 444.9 | 3114.0 | 2.5 | 0.0 | alle |
| Tornado D | Geschoss | 6.9 (20.0) | 444.9 | 3114.0 | 3.0 | 0.0 | alle |
| Training | Geschoss | 1.7 (5.0) | 386.8 | 1547.0 | 0.5 | 0.3 | alle |
| Trebuchet | Geschoss | 120.7 (350.0) | 541.6 | 9748.0 | 6.0 | 0.0 | Großkampfschiffe, Stationen |
| Type One | Geschoss | None (None) | 58.0 | None | 0.5 | None | alle |
| UD-8 Kayser | Geschoss | 9.7 (28.0) | 1257.2 | 1886.0 | 0.25 | 1.2 | alle |
| UD-D Kayser | Geschoss | 9.7 (28.0) | 1257.2 | 1886.0 | 0.3 | 3.0 | alle |
| ULTRA Anti-Fighter Beam | Strahl | 10.3 (30.0) | None | None | 2.2 | 0.1 | Kleinschiffe |
| Unknown Bomb | Rakete | 517.2 (1500.0) | 116.1 | 2901.0 | 20.0 | 0.0 | Großkampfschiffe, Stationen |
| Unknown Megabomb | Rakete | 1103.4 (3200.0) | 96.7 | 2901.0 | 30.0 | 0.0 | Großkampfschiffe, Stationen |
| Vasudan Flux Cannon | Geschoss | 172.4 (500.0) | 154.7 | 2321.0 | 5.0 | 0.0 | Großkampfschiffe, Stationen |
| Vasudan Light Laser | Geschoss | 1.7 (5.0) | 580.3 | 1741.0 | 0.5 | 0.3 | alle |
| VSlash | Strahl | 258.6 (750.0) | None | None | 10.0 | 0.3 | Großkampfschiffe, Stationen |

## Lücken (nicht in den Tabellen gefunden, Silvio fragen)

- `frchronos` (GTFr Chronos): nicht in den Tabellen gefunden
- `inabydos` (GVI Abydos): nicht in den Tabellen gefunden
- `incommnode` (Unknown Device): nicht in den Tabellen gefunden
- `inkarnak` (PVI Karnak): nicht in den Tabellen gefunden
- `inknossos45deg` (ancients, kulisse): nicht in den Tabellen gefunden
- `inknossosfront` (ancients, kulisse): nicht in den Tabellen gefunden
- `inpolaris` (GTI Polaris Extension): nicht in den Tabellen gefunden
- `inpolarispylon` (GTI Polaris Pylon): nicht in den Tabellen gefunden
- `suphidias` (ohne Tabellenname): nicht in den Tabellen gefunden
