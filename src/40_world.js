// ── ENEMY FACTORY ────────────────────────────────────────────
// spr and yWant come from the spawn queue for wings, so every ship of one
// wing is the same hull and they arrive stacked.
// ── GROESSE UND ZAEHIGKEIT AUS DER RUMPFLAENGE ───────────────
// Bis v80 wurde die Zielbreite in JEDEM Typzweig fest verdrahtet. Genau
// das war die Ursache dafuer, dass ein 32-Meter-Elysium so breit gezeichnet
// wurde wie ein 320-Meter-Schiff: die Groesse haengt am Typ, und der Typ
// sagt nichts ueber die Ausmasse. Die FreeSpace-Aufnahmen sind alle etwa
// gleich gross, die Bildbreite sagt also ebenfalls nichts.
//
// Neu sind Rumpf, Rolle und Groesse drei getrennte Dinge:
//   welches Sprite  -> der Schluessel
//   welches Verhalten, welche Panzerung -> der Typzweig
//   wie breit, wie zaeh -> diese beiden Kurven, aus der kanonischen Laenge
//
// Breite: 2.880 * Laenge^0.641, Boden 26, Deckel 400.
// Verankert an zwei Werten, die der Autor nach Augenmass gesetzt hatte und
// die dadurch unveraendert bleiben: Fenris 253 m -> 100, Orion 2030 m -> 380.
// Jaeger, Bomber und Rettungskapseln sind ausgenommen. Sie sind bewusst
// mehrfach zu gross gezeichnet, sonst waere auf 800x500 nichts steuerbar;
// eine Kurve, die sie einschliesst, kann es rechnerisch nicht geben.
// v235: the seven hulls the original missions need. Their lengths are
// NOT from the wiki like the rest - they are measured from each model's
// own bounding box, longest axis, which is the only source there is for
// them. fiangel 21, scimhotep 201, inkarnak 5296, inpolaris and
// inpolarispylon 1000 (both stand upright, so their height is their
// longest side), incheops 2055, inastbase 1568. The NTF Boadicea of
// FS2 SM1-02 is the same model as the Terran asteroid base and uses
// inastbase - she has no key of her own.
const HULL_LEN = {boamun:30,boartemis:36,boartemisdh:36,boathena:20,bobakha:18,boboanerges:34,bomedusa:36,bonahema:37.4,bonephilim:53,boosiris:40,bosekhmet:23,boseraphim:57.9,boshaitan:28,botaurvi:30,boursa:41,bozeus:20,cacharybdis:181,casetekh:190,codeimos:717,coiceni:998,comoloch:724,cosobek:608,craeolus:272,craten:230,crcain:190,crfenris:253,crleviathan:253,crlilith:190,crmentu:322,crrakshasa:349,dedemon:2139,dehatshepsut:2126,dehecate:2174,deorionleft:2030,deorionright:2030,deravana:2346,detyphon:2153,ephermes:14,epra:23,fcmeson:372,fcsac2:27,fcsac3:243,fcsc5:20,fctac1:58,fctc2:35,fctctri:249,fctsc2:35,fcttc1:26,fcvac4:25,fcvac5:53,fcvc3:12,fiaeshma:30,fianubis:23,fiapollo:21,fiares:20,fiastaroth:21,fibasilisk:21.5,fidragon:12.6,fierinyes:17,fiherc:20,fihercmk2:17,fihorus:26,filoki:20,fimanticore:15.5,fimara:17.8,fimyrmidon:16,fipegasus:19,fiperseus:17,fiptah:17,fiscorpion:17.3,fiserapis:14,fiseth:20,fitauret:17.5,fitoth:17,fiulysses:16,fivalyrie:21,frasmodeus:123,frbast:38,frbes:56,frchronos:164,frdis:317,frmaat:56,frmephisto:54,frposeidon:67,frsatis:107,frtriton:313,gmanuket:347,gmrahu:211,gmzephyrus:240,inarcadia:3792,incommnode:748,inknossos45deg:4732,inknossosfront:4732,inpharos:40,fiangel:21,scimhotep:201,inkarnak:5296,inpolaris:1000,inpolarispylon:1000,inabydos:313,incheops:2055,inastbase:1568,mehippocrates:420,ntfcodeimos:717,ntfcraeolus:272,ntfcrfenris:253,ntfcrleviathan:253,ntfdehecate:2174,ntfdeorion:2030,scfaustus:162,sdcolossus:6166,sdhades:3404,sdlucifer:2777,sdsathanas:5978,sgalastor:13,sgankh:10,sgbelial:22,sgcerberus:9,sgmjolnir:108,sgtrident:11,sgwatchdog:9,sucentaur:26,suhygeia:32,sunephthys:34,suscarab:27,suphidias:10,trargo:171,trazrael:46,trelysium:32,trisis:27};
// Diese drei Wiki-Seiten fuehren keine Laenge, die Werte sind geschaetzt.
const HULL_LEN_EST = ['gmzephyrus','inpharos','mehippocrates'];
// v275 (F89): suphidias, the Phidias repair drone, is 16.5 m in her model but
// drawn at 10 m (Silvio: no larger than a fighter, "mach 10 Meter").

const SIZE_K = 2.880, SIZE_E = 0.641, SIZE_MAX = 400;
// Kreuzer eine Stufe groesser. Bei 100 Bildpunkten Breite trug die
// Rumpfanzeige nur sieben Bloecke; mit dem Zuschlag sind es neun, und
// der Abstand zur Korvette mit 195 bleibt deutlich.
const SIZE_CLASS_MUL = {cr: 1.18};
// Der Boden war 26 und damit falsch. Die Jaeger sind mit 60 Bildpunkten
// von der Kurve ausgenommen, aber die Kurve erreicht 60 erst bei 114 m -
// alles darunter waere KLEINER gezeichnet worden als ein Jaeger. Eine
// 27-Meter-Isis ist laenger als ein 21-Meter-Apollo und war 26 gegen 60.
// Das ist keine Stauchung, das ist verkehrt herum.
// Der Boden folgt deshalb der Jaegergroesse: ein Rumpf von Jaegerlaenge
// (20 m) ist mindestens so breit wie ein Jaeger, kuerzere schrumpfen mit
// derselben Kurve mit, laengere bleiben bei 60, bis die Hauptkurve sie
// bei 114 m ueberholt.
const SIZE_REF_L = 20, SIZE_REF_W = 60;
// Sonderfall. Begrenzt durch die Quelldatei te-sd-colossus-bonus.png mit
// 1670x560; bei MAX_RES 3 waeren 1670/3 = 556 die schaerfste moegliche
// Breite. Achtung: SPRITE_PX["sd"] steht im Packer auf 1152, das
// Eingebettete ist also heruntergerechnet. Volle Schaerfe erst, wenn der
// Deckel auf 1670 steht.
// Die Manticore fuellt bei gleicher Breite mehr Flaeche als die uebrigen
// Jaeger und wirkt dadurch massiger. Zehn Prozent schmaler.
// The Sathanas is as long as the Colossus and drawn as large (v178, Silvio:
// she was capped at the Lucifer's 400).
const SIZE_FIXED = {sdcolossus: 556, sdsathanas: 540, fimanticore: 50};
// Drawn other than its length gives, by Silvio's eye and nothing else.
// inpharos: the buoys, smaller by a third (v166). fidragon: the Dragon is
// a genuinely short fighter at 12.6 m - the wiki figure is right, he
// checked - and at 47 units she came out the smallest fighter in the game
// and too hard to hit (v232: "sie ist so halt sehr schwer zu treffen, daher
// sollte sie etwa ein Drittel groesser werden"). At 1.33 she is 63, between
// the Myrmidon and the Perseus. The length table stays true; the exception
// stands here where it can be read as one.
// F184 (Silvio, 10.12.2026, M46: "Die muss mindestens 3 mal, wenn nicht
// sogar 4 mal so groß werden"): the Abydos four times her length.
const SIZE_KEY_MUL = {inpharos: 0.67, fidragon: 1.33, inabydos: 4};
const SIZE_CLASS_FIXED = {fi: 60, bo: 65, ep: 60};
// Eigener Boden je Klasse, wo der Jaegerboden nicht passt. Ein
// Geschuetzturm ist kein Schiff und wird nicht mit einem Jaeger verglichen.
const SIZE_CLASS_MIN = {sg: 30};

// Die NTF-Praefixregel schlaegt bis hierher durch: ntfdeorion traegt seine
// Klasse an Stelle 3 bis 5, nicht am Anfang.
function hullClass(key){
  if(!key) return '';
  return (key.indexOf('ntf')===0) ? key.substr(3,2) : key.substr(0,2);
}
// v208: real size. The length in metres times SIZE_UPM (10_core.js); the
// Myrmidon of 16 m stays at the 60 units every fighter had. Only the
// buoys keep their own factor (Silvio, v166). The curve below is kept as
// hullWidthOld(): it is what the hulls were drawn at until v207, and the
// missions are scaled by how much larger their ships have become.
function hullWidth(key, raw){
  const L = HULL_LEN[key];
  if(!L) return 100;                       // unknown: a cruiser of old
  // F176 (Silvio, 4.12.2026: "Größe der Frachter ist nicht einheitlich ...
  // weil die Frachter unterschiedlich groß gezeichnet werden, statt sich
  // immer am Originalmodell zu orientieren"; card: "Ja, ein Maßstab für
  // diese drei"): freighters, transports and cargo containers share one
  // scale, true to their models' lengths among themselves. The two-scale
  // rule below drew a 27 m transport at 3.75 px a metre and a 313 m Triton
  // at 0.8, so a container fitted one freighter and not the next. 1.8 px a
  // metre of model length puts the Chronos (134 m model) at 241 px, the
  // size the Faustus is drawn at (242), a ship of her length in the tables.
  // Fighters and warships keep their scale.
  // raw (the mission area) keeps the old reckoning, so no layout moves.
  // The length is the model's own (m3d.len, what the game draws), not the
  // table value: the two differ by up to a half (SC 5: 13.5 m model, 20 in
  // the table, which is its depth).
  if(!raw && FREIGHT_SCALE[hullClass(key)]){
    const _m = (typeof MOUNTS !== 'undefined' && MOUNTS) ? MOUNTS[key] : null;
    const _L = (_m && _m.m3d && _m.m3d.len) || L;
    return _L*FREIGHT_PPM*(SIZE_KEY_MUL[key] || 1)*(FREIGHT_KEY_MUL[key] || 1);
  }
  // v209 preview: two scales - up to CAP_L0 metres true to fighters, the
  // rest of a hull counts CAP_K
  const Lc = L <= CAP_L0 ? L : CAP_L0 + (L - CAP_L0)*CAP_K;
  // F52 (v256): freighters and cargo containers are drawn smaller - the
  // two-scale rule left them almost as large as the cruisers. raw: without
  // that factor, for the mission area (worldForWave), so no mission's
  // layout moves because its freighters shrank.
  const cm = raw ? 1 : (SIZE_DRAW_CLASS_MUL[hullClass(key)] || 1);
  return Lc*SIZE_UPM*(SIZE_KEY_MUL[key] || 1)*cm;
}
const SIZE_DRAW_CLASS_MUL = {fr: 0.7, fc: 0.7};   // F176: no longer reached for fr, fc
const FREIGHT_SCALE = {fr: 1, tr: 1, fc: 1};
const FREIGHT_PPM = 1.8;
// F177 test (Silvio, 8.12.2026): Isis, Elysium, Bast, Mephisto, Ma'at were
// too small to meet. The three crates they carry (SC 5, VC 3, VAC 4) grow
// to the length of the TSC 2 (34.54 m, the measure); each carrier grows by
// the mean factor of the crates it carries, so the fit stays as it is.
// Ma'at (VC 3 and VAC 4) is the exception: 2.09 made docksim fail (3 steps over
// the VAC 4 at touching height), 1.6 passes (1.8 fails).
// 34.54 / model length: SC 5 13.51 -> 2.557, VC 3 12.32 -> 2.803,
// VAC 4 24.95 -> 1.384. Applies to the drawn size only (not raw).
const FREIGHT_KEY_MUL = {trazrael: 2, fcsc5: 2.557, fcvc3: 2.803, fcvac4: 1.384, frmephisto: 2.557, frbast: 2.68, trisis: 2.68, frmaat: 1.6, trelysium: 2.248};
const CAP_L0 = 40, CAP_K = 0.2;
function hullWidthOld(key){
  if(SIZE_FIXED[key]!=null) return SIZE_FIXED[key];
  const c = hullClass(key);
  if(SIZE_CLASS_FIXED[c]!=null) return SIZE_CLASS_FIXED[c];
  const L = HULL_LEN[key];
  if(!L) return 100;                       // unbekannt: Kreuzerbreite
  const curve = SIZE_K*Math.pow(L, SIZE_E);
  const floor = (SIZE_CLASS_MIN[c] != null)
    ? SIZE_CLASS_MIN[c]
    : Math.min(SIZE_REF_W, SIZE_REF_W*Math.pow(L/SIZE_REF_L, SIZE_E));
  const mul = (SIZE_CLASS_MUL[c] || 1) * (SIZE_KEY_MUL[key] || 1);
  return Math.round(Math.min(SIZE_MAX, Math.max(floor, curve)*mul));
}
// Zielbreite geteilt durch die tatsaechliche Spritebreite. Kein Deckel
// mehr davor: der Deckel war die fest verdrahtete Zielbreite.
// Breite eines Jaegers oder Bombers. Klassenwert, sofern kein eigener
// Eintrag in SIZE_FIXED steht - dort stehen die Ruempfe, deren Sprite bei
// gleicher Breite mehr Flaeche fuellt als der Rest.
function smallWidth(key, klasse){
  // v208: real size for fighters and bombers too
  if(HULL_LEN[key]) return hullWidth(key);
  return SIZE_CLASS_FIXED[klasse];
}
// v208: mission area and world for a wave (worldSet in 10_core.js). k: how
// many times larger than in v207 the largest ship of the mission is drawn
// now - the mission's places are scaled by it, so its ships keep their
// distances to one another. need: the longest ship of the mission or on
// call (the Colossus), which the world must hold.
// The ship the play field is cut for - the largest there will ever be.
const COLOSSUS_HULL = 'sdcolossus';
function worldForWave(q){
  // Silvio, 17.11.2026: "Ich habe in der Vergangenheit immer wieder gesagt,
  // dass die Spielflaeche die gesamte nutzbare Flaeche sein muss. Ob man sie
  // wirklich voll ausnutzt in einer Mission, ist unerheblich. [...] Ich
  // moechte zum Beispiel nicht, dass sich das Scale der Schiffe von Mission
  // zu Mission unterscheidet, weil die Spielflaeche ploetzlich eine andere
  // Groesse hat."
  //
  // So the field is ONE size for every mission, and the mission decides how
  // much of it to use - not the other way round. It is cut for the largest
  // ship there will ever be, the Colossus: she is drawn 4745 wide and needs
  // her run-up into the vortex clear on either side, which the margin of
  // worldSet() provides. Nothing about the wave is read any more.
  //
  // Before this (up to v319) k came from the longest hull of the mission,
  // and the field ran from 1000 (M19 once the Galatea only jumped in later)
  // to 7338. Every mission's distances scaled with it, and a hull wider than
  // its mission's field was squeezed to fit: the Galatea was drawn at 1000
  // instead of 1643 in M19, 61% of her size (F118/F119).
  const need = hullWidth(COLOSSUS_HULL, true);
  const k = need/Math.max(1, hullWidthOld(COLOSSUS_HULL));
  worldSet(k, need);
}
// No hull is drawn longer than the mission area is wide (Silvio, v232:
// "Warum die Colossus nicht einfach nur so gross ins Spielfeld setzen wie
// das Spielfeld breit ist? Sie ist ein riesiges Schiff, da sie ein
// Juggernaut ist, aber man muss sie nicht groesser als unbedingt noetig
// darstellen"). It is also the rule the game had until v208: SIZE_FIXED
// held 556 for her, and hullWidth() stopped reading that table.
//
// Only a hull that is merely ON CALL ever reaches the limit. A mission's
// own ships set FIELD_K - k is their drawn width over their old one - so MW
// is always at least as wide as the longest of them. The Colossus is
// looked up with mission=false and so sets nothing, which is why the world
// had to hold room for her through every mission she could be called into,
// and why the radar showed an area twice the size of the mission (F15).
//
// mw: the mission area to measure against, for the one caller that knows a
// new one before MW has been set (worldForWave).
function hullWidthIn(key, mw){
  const w = hullWidth(key), lim = (mw != null ? mw : MW);
  return lim > 0 ? Math.min(w, lim) : w;
}
function hullScale(key, fallback){
  const img = IMGS[key];
  if(!img || !img.width) return fallback||0.5;
  // Massgeblich ist die groessere Seite. Sonst wird ein Sprite, das hoeher
  // als breit ist, viel zu gross gezeichnet: 30 Bildpunkte Breite sind bei
  // einem hochkant stehenden Geschuetzturm 90 Bildpunkte Hoehe.
  // Bei Schiffen ist die groessere Seite die Breite, dort aendert sich nichts.
  return hullWidthIn(key)/Math.max(img.width, img.height||img.width);
}

// Zaehigkeit aus derselben Laenge. Verankert an den zwei am besten
// eingespielten Werten des Spiels, Fenris 1120 und Deimos 2500, woraus
// sich 15.73 * Laenge^0.771 ergibt. Gegenprobe an den uebrigen
// Kampfschiffen: Moloch 101 %, Aeolus 106 %, Hecate 90 %, Orion 86 %.
// Die Balance war also laengst laengenbasiert, sie stand nur in einer
// Tabelle aus sechs Klassennamen, in der man das nicht sehen konnte.
// Der Faktor ist die Panzerung und haengt zu Recht an der Rolle: ein
// Frachter und ein Kreuzer gleicher Laenge sind gleich gross, aber nicht
// gleich gepanzert.
const NC_K = 15.73, NC_E = 0.771, NC_ARMOR = 2.6;   // F182 (8.12.2026): was 0.65, doubled twice - freighters, transports and containers died too fast
function hullPoints(key, fallback){
  const L = HULL_LEN[key];
  if(!L) return fallback;
  return Math.max(40, Math.round(NC_K*Math.pow(L, NC_E)*NC_ARMOR));
}

function mkEnemy(type, spr0, yWant){
  const y=(yWant!=null)?yWant:(60*FIELD_K+Math.random()*(MH-120*FIELD_K));
  if(typeRole(type)==='fi'){
    const pool=poolFor(type);
    const spr=spr0||rnd(pool);
    const img=IMGS[spr];
    const _fw=smallWidth(spr,'fi');
    const sc=img?_fw/Math.max(img.width,img.height||img.width):0.5;
    // One roll only: the vortex and the ship that comes out of it have to
    // agree on where the hole is.
    const ax=ambushX();
    const st=smallStats(spr,'fighter');
    return {type:'fighter',img:spr,faction:typeFac(type),
      pts:100,x:ax,y,warpX:ax,warpY:y,hp:st.hp,maxHp:st.hp,sh:st.sh,maxSh:st.sh,shRe:st.re,shDelay:0,shHit:0,minY:WY0+22,maxY:WY1-22,
      vx:-(0.9+Math.random()*0.9),vy:0,ang:0,
      head:Math.PI, spd:aiSpd(spr)||EFIGHTER_SPD, turn:aiTurn(spr)||EFIGHTER_TURN,   // v212: FS speed and turn, as the demo
      role:'stand', passT:0, orbit:(Math.random()<0.5?-1:1),
      prefD:90+Math.random()*130,
      fT:(60+Math.random()*60)|0,fR:(85+Math.random()*60)|0,
      dead:false,sc,warp:100};}
  if(typeRole(type)==='bo'){
    const pool=poolFor(type);
    const spr=spr0||rnd(pool);
    const img=IMGS[spr];
    const _bw=smallWidth(spr,'bo');
    const sc=img?_bw/Math.max(img.width,img.height||img.width):0.5;
    const axb=ambushX();
    const st=smallStats(spr,'bomber');
    return {type:'bomber',img:spr,faction:typeFac(type),
      pts:150,x:axb,y,warpX:axb,warpY:y,hp:st.hp,maxHp:st.hp,sh:st.sh,maxSh:st.sh,shRe:st.re,shDelay:0,shHit:0,minY:WY0+22,maxY:WY1-22,
      vx:-(0.5+Math.random()*0.6),vy:0,ang:0,
      head:Math.PI, spd:aiSpd(spr)||EBOMBER_SPD, turn:aiTurn(spr)||EBOMBER_TURN,     // v212: FS speed and turn, as the demo
      role:'stand', passT:0, orbit:(Math.random()<0.5?-1:1),
      prefD:200+Math.random()*140,
      fT:(15+Math.random()*20)|0,fR:(12+Math.random()*4)|0,
      dead:false,sc,warp:140};}
  if(typeRole(type)==='cr'){
    const pool=poolFor(type);
    // The queue may name the hull. Endless waves pass nothing and keep
    // rolling from the pool as before; a scripted wave needs the Cain the
    // mission actually uses.
    const spr=spr0||rnd(pool);
    const img=IMGS[spr];
    const sc=hullScale(spr,0.7);
    const cr={type:'cruiser',img:spr,faction:typeFac(type),
      // Cruisers screen the heavier ships, so they take the forward band.
      // This used to be the rearmost of the three.
      pts:400,x:MW-20*FIELD_K,y,warpX:MW-20*FIELD_K,warpY:y,targetX:Math.min(MW-118*FIELD_K-Math.random()*40, MW-(img ? img.width*sc*0.5 : 0)-12*FIELD_K),hp:capHull(HULL.cruiser*capHullF(spr)),maxHp:capHull(HULL.cruiser*capHullF(spr)),
      vy:(Math.random()<.5?1:-1)*(0.25+Math.random()*0.3),
      minY:HUD_H+60*FIELD_K,maxY:MH-60*FIELD_K,fT:80,fR:70,pat:0,dead:false,sc,warp:190};
    initBeams(cr);return cr;}
  if(typeRole(type)==='co'){
    const pool=poolFor(type);
    const spr=spr0 || rnd(pool);
    const img=IMGS[spr];
    const sc=hullScale(spr,0.9);
    const ent={type:'corvette',img:spr,faction:typeFac(type),
      pts:600,x:MW-20*FIELD_K,y,warpX:MW-20*FIELD_K,warpY:y,
      // Corvettes sit behind the cruisers now. W-74 hiess: die aeussere
      // Haelfte eines 195 Bildpunkte breiten Rumpfs lag ausserhalb des
      // Feldes, waehrend das verbuendete Gegenstueck ganz zu sehen war.
      targetX:Math.min(MW-150*FIELD_K-Math.random()*34, MW-(img ? img.width*sc*0.5 : 0)-12*FIELD_K),  // v208: whole hull inside the mission area
      hp:capHull(HULL.corvette*capHullF(spr)),maxHp:capHull(HULL.corvette*capHullF(spr)),
      vy:(Math.random()<.5?1:-1)*(0.2+Math.random()*0.3),
      minY:HUD_H+60*FIELD_K,maxY:MH-60*FIELD_K,fT:80,fR:70,pat:0,dead:false,sc,warp:220};
    initBeams(ent); return ent;
  }
  if(type==='iceni'){
    // Bosch's flagship. Corvette class hull, but a flagship, and the one
    // capital in the game with a name of its own in the HUD.
    const spr='coiceni';
    const img=IMGS[spr];
    const sc=hullScale(spr,0.95);
    const tough=Math.pow(1+ICENI_GROWTH, icenEscapes);
    const hp=capHull(Math.round(ICENI_HULL*tough));
    const ent={type:'corvette',iceni:true,label:'NTF Iceni',img:spr,faction:'ntf',
      pts:900,x:MW-20*FIELD_K,y,warpX:MW-20*FIELD_K,warpY:y,
      // From her width, so the whole hull is on screen. A fixed distance
      // from the edge left the stern of a ship this size outside.
      targetX:MW-(img ? img.width*sc*0.5 : 150)-12-Math.random()*34,
      hp:hp,maxHp:hp,
      vy:(Math.random()<.5?1:-1)*(0.2+Math.random()*0.3),
      minY:HUD_H+60*FIELD_K,maxY:MH-60*FIELD_K,fT:70,fR:70,pat:0,dead:false,sc,warp:200};
    // Four anti capital and five anti fighter beams, exactly as her mount
    // data states. She is a flagship and outguns any destroyer; the room
    // for that is bought with a longer deadline, not with a smaller
    // battery.
    initBeams(ent);
    return ent;
  }
  if(typeRole(type)==='de'){
    const pool=poolFor(type);
    const spr=spr0 || rnd(pool);
    const img=IMGS[spr];
    const sc=hullScale(spr,2.0);
    const ent={type:'destroyer',img:spr,faction:typeFac(type),
      pts:1200,x:MW-80*FIELD_K,y,warpX:MW-80*FIELD_K,warpY:y,
      targetX:Math.min(MW-230*FIELD_K-Math.random()*34, MW-(img ? img.width*sc*0.5 : 0)-12*FIELD_K),
      hp:capHull(HULL.destroyer*capHullF(spr)),maxHp:capHull(HULL.destroyer*capHullF(spr)),
      vy:(Math.random()<.5?1:-1)*(0.15+Math.random()*0.2),
      minY:HUD_H+46*FIELD_K,maxY:MH-46*FIELD_K,fT:100,fR:80,pat:0,dead:false,sc,warp:260};
    initBeams(ent); return ent;
  }
  // ── NON-COMBATANTS ──────────────────────────────────────
  // They live in enemies[] like everything else, so bullets, masks,
  // explosions and wreckage need no special case. What they do not have
  // is subsystems: hasSubsystems() covers cruisers upward, and a hull
  // this small dies long before a system could be shot off it.
  if(type==='freighter'){
    const spr=spr0||'frbast';
    const img=IMGS[spr];
    // Breite und Zaehigkeit kommen jetzt aus der Laenge. Vorher war jeder
    // Frachter 105 Bildpunkte breit und hatte 420 Rumpf, vom 27-Meter-Isis
    // bis zum 313-Meter-Triton.
    const sc=hullScale(spr,0.75);
    const _fh=hullPoints(spr,HULL.freighter);
    return {type:'freighter',img:spr,faction:'vasudan',
      pts:250,x:MW+40*FIELD_K,y,warpX:MW+40*FIELD_K,warpY:y,
      hp:_fh,maxHp:_fh,
      // Drifts across at walking pace until it is shot at. FS1 freighters
      // run the moment they take a hit rather than at a hull threshold,
      // so the trigger is damage, not a percentage.
      vx:-0.30,vy:0,ang:0,head:Math.PI,fleeing:false,
      minY:HUD_H+40*FIELD_K,maxY:MH-40*FIELD_K,dead:false,sc,warp:150};
  }
  if(type==='container'){
    const spr=spr0||'fcvc3';
    const img=IMGS[spr];
    const sc=hullScale(spr,0.5);
    const _ch=hullPoints(spr,HULL.container);
    return {type:'container',img:spr,faction:'vasudan',
      pts:40,x:MW+30*FIELD_K,y,warpX:MW+30*FIELD_K,warpY:y,
      hp:_ch,maxHp:_ch,
      vx:0,vy:0,ang:0,head:Math.PI,
      dead:false,sc,warp:120};
  }
  if(type==='sentry'){
    const spr=spr0||'sgtrident';
    const img=IMGS[spr];
    // Breite aus der Laenge. Rumpf bewusst NICHT aus der Kurve: ein
    // Sperrgeschuetz feuert, ist also kein Nichtkaempfer, und Welle 7 soll
    // nicht nebenbei leichter werden, solange offen ist, ob sie zu hart ist.
    // Kleine Sperrgeschuetze folgen dem Jaegerboden nach unten.
    const sc=hullScale(spr,0.25);
    return {type:'sentry',img:spr,faction:'shivan',
      pts:180,x:MW-60*FIELD_K,y,warpX:MW-60*FIELD_K,warpY:y,
      hp:HULL.sentry,maxHp:HULL.sentry,
      // A gun platform holds station. It has no drive, so vx stays at
      // zero and the update never moves it: the player has to come.
      vx:0,vy:0,ang:0,head:Math.PI,
      fT:(40+Math.random()*40)|0,fR:(70+Math.random()*40)|0,
      dead:false,sc,warp:140};
  }
  if(typeRole(type)==='in'){
    const spr=spr0 || rnd(INSTALLATIONS);
    const img=IMGS[spr];
    const sc=hullScale(spr,1.0);
    const ent={type:'station',img:spr,faction:typeFac(type),
      pts:1500,x:MW*0.80,y:MH*0.5,warpX:MW*0.80,warpY:MH*0.5,
      targetX:null,
      hp:capHull(HULL.station),maxHp:capHull(HULL.station),
      vx:0,vy:0,minY:MH*0.5,maxY:MH*0.5,
      fT:90,fR:80,pat:0,dead:false,sc,warp:0,warpMax:1,station:true};
    initSubsystems(ent); initBeams(ent); return ent;
  }
  if(type==='ast'){
    const sc=0.35+Math.random()*0.3;
    const ast={type:'asteroid',img:null,pts:60,x:MW+30*FIELD_K,y,hp:HULL.asteroid,maxHp:HULL.asteroid,
      vx:astStill?0:-(1+Math.random()*2.5), vy:astStill?0:(Math.random()-.5)*1.5,
      rot:Math.random()*Math.PI*2,rotS:(Math.random()-.5)*0.06,sc,dead:false};
    // In the escort wave the belt is not scenery, it is the threat. The
    // rocks are put on a course for the ship under protection, otherwise
    // defending her is luck rather than flying.
    if(astAim){
      let g=null;
      for(const o of allies) if(o.guard && !o.dead){ g=o; break; }
      if(g){
        const sp=1.4+Math.random()*1.1;
        const dx=g.x-ast.x, dy=g.y-ast.y, L=Math.hypot(dx,dy)||1;
        ast.vx=dx/L*sp; ast.vy=dy/L*sp;
      }
    }
    return ast;}
  if(type==='boss_ntf'){
    bossAlive=true;
    const spr=rnd(ROLES.ntf_super);
    const img=IMGS[spr];
    const sc=hullScale(spr,1.0);
    const bn={type:'boss',img:spr,faction:'ntf',pts:3000,
      // A ship this size holds station. The drift belonged to a cruiser.
      x:MW-80*FIELD_K,y:MH/2,hp:capHull(HULL.boss_ntf),maxHp:capHull(HULL.boss_ntf),vy:0,minY:HUD_H+100*FIELD_K,maxY:MH-100*FIELD_K,
      fT:120,fR:50,pat:0,phase:1,targetX:MW-200*FIELD_K,dead:false,sc,warp:300,
      warpX:MW-80*FIELD_K,warpY:MH/2};
    initBeams(bn);return bn;}
  if(type==='boss_sh'){
    bossAlive=true;
    // A mission may name the hull (the Lucifer, v169).
    const spr=spr0||rnd(ROLES.shivan_super);
    const img=IMGS[spr];
    const sc=hullScale(spr,1.1);
    // Marker used below to find the arms, since only she has them.
    const bs={type:'boss',img:spr,faction:'shivan',pts:4000,
      x:MW-80*FIELD_K,y:MH/2,hp:capHull(HULL.boss_sh),maxHp:capHull(HULL.boss_sh),vy:0,minY:HUD_H+110*FIELD_K,maxY:MH-110*FIELD_K,
      fT:100,fR:45,pat:0,phase:1,targetX:MW-220*FIELD_K,dead:false,sc,warp:320,
      warpX:MW-80*FIELD_K,warpY:MH/2};
    initBeams(bs);return bs;}
}

// ── DAMAGE ───────────────────────────────────────────────────
// The only path by which an enemy takes damage. Shields absorb first,
// only the remainder reaches the hull.
// fromPlayer records who did the work. Tickets are handed out on the
// player's share of the damage rather than on the killing blow, because a
// destroyer rarely dies to the player's last bolt and a last hit rule
// would make calling an escort actively harmful.
// kind is 'bolt', 'sec' or 'beam' and only matters to the Lucifer's shield.
// DMG_F: the FS2 factors of the round that is landing ({a, s, u}: hull,
// shield, subsystem), set by the player's hit code around the call
// (v186). Without it a hit counts the same everywhere, as before.
let DMG_F = null;
// F208: the bolt being applied (its vx/vy), so a subsystem lying under the
// spot where it struck the hull can be found (subAt). null otherwise.
let HIT_DIR = null;
// ── POINTS (v202, Silvio) ────────────────────────────────────
// The player earns what he does himself: every point of hull he takes off
// an enemy is a point, the moment it comes off. Shield he shoots down is
// written to the ship and paid when she dies - whoever finishes her - so
// a shield cannot be farmed by waiting for it to come back (variant 2).
// What the escorts and the wingmen destroy earns him nothing. Objectives,
// scans and captures keep their own bonus.
let SCORE_FRAC = 0;
function awardPts(n){
  if(!(n > 0)) return;
  SCORE_FRAC += n;
  const w = Math.floor(SCORE_FRAC);
  if(w > 0){ score += w; SCORE_FRAC -= w; }
}
// Her shield points, once, as she dies.
function payShieldPts(e){
  if(!e || e._shPaid) return;
  e._shPaid = true;
  awardPts(e.shPts || 0);
}
// The lowest a ship's hull is held at while a lock is on (no points below it).
// v253: a prey's own side gets past the capture lock (PREY_HIT, set
// around their hits on her in the bolt loop).
let PREY_HIT = false, PREY_ON = false;
function hullLockFloor(e){
  return (e.defectLock || (e.captureLock && !PREY_HIT) || e.keepAlive || (e.scanLock && !e.scanned) ||
          (e.disableTgt && !e.disableMet)) ? e.maxHp * DISABLE_HULL_FLOOR : 0;
}
function damageEnemy(e, dmg, hx, hy, fromPlayer, kind, src){
  if(!e || e.dead) return;
  // FS1 round 2 (M7, Silvio 17.12.2026: the Taranis is invulnerable as in the
  // original): hits do nothing, but unlike invuln she is no scenery - she
  // still flies her order and fights
  if(e.unhurt){ e.wasHit = true; if(e.uid && typeof EV_HIT !== 'undefined') EV_HIT[e.uid] = true; return; }
  // v249: fired on - a runner that waits for it sets off (escHit).
  e.wasHit = true;
  if(fromPlayer && e.holdFire && !e.silent) e.holdFire = false;   // provoked: she fires back from now on
  if(e.uid && typeof EV_HIT !== 'undefined') EV_HIT[e.uid] = true;
  if(fromPlayer) e.pDmg = (e.pDmg||0) + dmg;
  // A hit on one of theirs gives the Mara away (M78, v177).
  if(fromPlayer && !e.scenery && !e.invuln) blowCover();
  if(e.type==='fighter' || e.type==='bomber') e.jinkReq = true;   // it jinks (flySmall)
  // The Lucifer in subspace (v170): no shield, and nothing reaches her but
  // through a reactor. The hull bar reads the reactors still standing;
  // the last one going takes her with it.
  if(e.reactorOnly){
    const r = reactorAt(e, hx, hy, kind==='sec' ? LUCI_REACTOR_R_SEC : 0);
    if(!r){ if(hx!=null && Math.random()<0.3) spawnFireball(hx, hy, 4, 6); return; }
    if(fromPlayer && r.hp > 0) awardPts(Math.min(dmg, r.hp));
    r.hp -= dmg;
    if(hx!=null) addShieldFlare(e, hx, hy, 1.4);
    if(r.hp <= 0){
      r.dead = true;
      const p = reactorPos(e, r);
      spawnFireball(p.x, p.y, 60, 50);
      spawnShock(p.x, p.y, 140, 2.0, 0.015);
      spawnDebris(p.x, p.y, 22, 255,220,120, 255,120,0, true);
      addShake(5, 24);
      SUB_MSGS.push({x:p.x, y:p.y-26, txt:'REACTOR DESTROYED', life:170, ml:170, ally:true, tone:'good'});
      const left = e.reactors.filter(function(q){ return !q.dead; }).length;
      e.hp = left ? Math.max(1, Math.round(e.maxHp*left/e.reactors.length)) : 0;
      if(!left) luciFinale(e);
    }
    return;
  }
  if(e.bShield > 0){
    // Scenery with a shield (the Lucifer in passing, v169): it flares, and
    // nothing gets through, not even at a reactor.
    if(e.invuln){ if(hx!=null) addShieldFlare(e, hx, hy, 1); return; }
    // A reactor is a hole in the shield rather than something under it.
    // Covering its own weak point would make it not a weak point.
    const r = reactorAt(e, hx, hy);
    if(r){
      r.hp -= dmg;
      if(hx!=null) addShieldFlare(e, hx, hy, 1.4);
      if(r.hp <= 0){
        r.dead = true;
        e.bShield = Math.max(0, e.bShield - e.bShieldMax*LUCI_REACTOR_CUT);
        const p = reactorPos(e, r);
        spawnFireball(p.x, p.y, 46, 40);
        spawnDebris(p.x, p.y, 16, 255,220,120, 255,120,0, true);
      }
      return;                       // never reaches the hull
    }
    e.bShield = Math.max(0, e.bShield - dmg*(SHIELD_MULT[kind||'bolt']||0.10));
    if(hx!=null) addShieldFlare(e, hx, hy, 1);
    return;                         // hull is untouchable while it stands
  }
  // Under the shield, or with no shield at all: a hit on a subsystem takes
  // it apart at full rate and still bleeds half into the hull, so working
  // on one is a trade rather than time thrown away.
  const F = DMG_F;
  if(F){
    // A FS2 round: what lands on a subsystem counts with its subsystem
    // factor, the bleed into the hull is carried back to the plain figure.
    if(e.subs && F.u > 0 && subAt(e, hx, hy)) dmg = subHit(e, dmg*F.u, hx, hy) / F.u;
    if(e.sh > 0){
      const pen = shieldPen(e, kind);
      const shd = dmg*F.s*pen;
      e.shDelay = SMALL_SH_DELAY;
      e.shHit = SH_FLASH; f3dShieldHit(e, hx, hy);
      // A shield the round cannot touch stops it whole (Stiletto, FS2).
      if(shd <= 0 || pen < 1){
        if(fromPlayer && shd > 0) e.shPts = (e.shPts||0) + Math.min(e.sh, shd);
        e.sh = Math.max(0, e.sh - shd); return;
      }
      const absorbed = Math.min(e.sh, shd);
      if(fromPlayer) e.shPts = (e.shPts||0) + absorbed;
      e.sh -= absorbed;
      dmg *= (shd - absorbed)/shd;    // what is left of the round
      if(dmg <= 0) return;
    }
    dmg *= F.a;
    if(dmg <= 0) return;              // Circe, Akheton: nothing on the hull
  } else {
  if(e.subs) dmg = subHit(e, dmg, hx, hy);
  if(e.sh > 0){
    const pen = shieldPen(e, kind);
    if(pen < 1){
      // Deflected. The shield gives up its fraction and the round carries
      // nothing through, however heavy it was. Without the early return a
      // strong hit would still spill onto the hull and the rule would only
      // slow the fleet down instead of stopping it.
      if(fromPlayer) e.shPts = (e.shPts||0) + Math.min(e.sh, dmg*pen);
      e.sh = Math.max(0, e.sh - dmg*pen);
      e.shDelay = SMALL_SH_DELAY;
      e.shHit = SH_FLASH; f3dShieldHit(e, hx, hy);
      return;
    }
    const absorbed = Math.min(e.sh, dmg);
    if(fromPlayer) e.shPts = (e.shPts||0) + absorbed;
    e.sh -= absorbed;
    e.shDelay = SMALL_SH_DELAY;
    e.shHit = SH_FLASH; f3dShieldHit(e, hx, hy);
    dmg -= absorbed;
    if(dmg <= 0) return;
  }
  }
  if(e.invuln) return;      // Station, die nicht fallen soll
  if(e.rollT!=null) return; // bricht schon auseinander
  // The plating: see hullMul() in 55_arms.js.
  const _hd = dmg * hullMul(e, src || (kind==='beam' ? 'beam' : ''));
  // the hull that really comes off, down to a lock's floor at the most
  if(fromPlayer) awardPts(Math.max(0, Math.min(_hd, e.hp - hullLockFloor(e))));
  e.hp -= _hd;
  dmgHit(e, hx, hy, _hd);          // what it leaves on the hull (v180)
  // A ship that is to be taken does not start to break up: the lock
  // below holds her hull instead.
  if(e.hp <= 0 && !e.dead && (!e.captureLock || PREY_HIT) && !e.keepAlive && startDeathRoll(e)){
    // Sie stirbt nicht sofort: erst der Todeskampf (v183, alle grossen Schiffe).
    return;
  }
  // Der Riegel. Greift nur, solange der Auftrag noch offen ist - sobald
  // Waffen und Antrieb hin sind, faellt er weg und das Schiff laesst sich
  // normal fertigmachen.
  // Sprungfaehigkeit gerade verloren? Einmalig melden.
  if(!e.navMsgDone && e.flee && hasSubsystems(e) && !subOK(e,'navigation')){
    e.navMsgDone = true;
    SUB_MSGS.push({x:e.x, y:e.y-30, txt:'TARGET CANNOT JUMP', life:170, ml:170, ally:true});
  }
  // Ein Schiff, das ueberlaufen soll, kann vorher nicht sterben - sonst
  // haengt die Pointe der Welle am Zufall des Gefechts.
  // captureLock: a ship that is to be taken cannot be destroyed first.
  // scanLock: a scan target that is to be scanned before it may die.
  if(e.defectLock || (e.captureLock && !PREY_HIT) || e.keepAlive || (e.scanLock && !e.scanned)){
    const dfl = e.maxHp * DISABLE_HULL_FLOOR;
    if(e.hp < dfl) e.hp = dfl;
  }
  if(e.disableTgt && !e.disableMet){
    const floor = e.maxHp * DISABLE_HULL_FLOOR;
    if(e.hp < floor) e.hp = floor;
    if(!subOK(e,'weapons') && !subOK(e,'engines')) e.disableMet = true;
  }
}

// One reading for hull condition everywhere: the player's bar in the HUD
// and every capital ship's bar on the field. Class and faction used to
// decide the colour, which meant a full destroyer and a dying one looked
// identical and only the length differed.
function hullCol(r){
  if(r > 0.60) return '#00dd55';
  if(r > 0.35) return '#d8dd00';
  if(r > 0.15) return '#ff9900';
  return '#ff2a1a';
}
// Below this the bar pulses, because a ship this close to dying is worth
// noticing whether it is yours or theirs.
const HULL_CRIT = 0.15;

// ── SHIELD BUBBLE ───────────────────────────────────────────────
// SH_FLASH is how long one flare lasts, in simulation steps.
// At 100 Hz, 30 steps is roughly a third of a second.
const SH_FLASH = 30;

// Draws a shield bubble around a point. frac is the remaining
// shield strength from 0 to 1, hit the remaining flare time.
function shieldBubble(cx, cy, rx, ry, frac, hit, col, ang){
  if(hit <= 0 || frac <= 0) return;
  const t = hit/SH_FLASH;                 // 1 right after the hit, 0 at the end
  const base = 0.35 + 0.65*frac;          // a weak shield glows dimmer
  const a = ang || 0;                     // the bubble hugs the hull, so it turns with it
  ctx.save();

  // Fill
  const g = ctx.createRadialGradient(cx, cy, Math.min(rx,ry)*0.25, cx, cy, Math.max(rx,ry));
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.72, col.replace('COL', String(0.18*t*base)));
  g.addColorStop(1, col.replace('COL', String(0.55*t*base)));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, a, 0, Math.PI*2); ctx.fill();

  // Glowing rim
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = col.replace('COL', String(0.95*t*base));
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, a, 0, Math.PI*2); ctx.stroke();

  // Bright inner rim right after the hit
  if(t > 0.45){
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.9*(t-0.45)/0.55) + ')';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx*0.97, ry*0.97, a, 0, Math.PI*2); ctx.stroke();
  }

  // Outward travelling pressure wave
  const ex = rx*(1 + (1-t)*0.35), ey = ry*(1 + (1-t)*0.35);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col.replace('COL', String(0.5*t*t*base));
  ctx.beginPath(); ctx.ellipse(cx, cy, ex, ey, a, 0, Math.PI*2); ctx.stroke();

  ctx.restore();
}

// Small ships: the shield flares along the hull's own outline when hit,
// in the colour of the side - Vasudan yellow orange, Terran blue white,
// Shivan red white. The skin is the sprite's silhouette, blurred outward
// in the side's colour with a white rim just outside the edge and the
// inside left almost clear, so the hull stays readable. Built once per
// hull and side, at a small size (sprites are large, drawn small).
const HULL_SH = {};
const HULL_SH_W = 170;
function hullShieldCol(fac){
  if(fac==='shivan') return {glow:'#ff3b24', rim:'#fff0ea'};
  if(fac==='vasudan' || fac==='hol') return {glow:'#ffa21f', rim:'#fff4d2'};
  return {glow:'#48a6ff', rim:'#ffffff'};
}
function hullShieldSkin(key, fac){
  const col = hullShieldCol(fac), id = key+'|'+col.glow;
  if(HULL_SH[id] !== undefined) return HULL_SH[id];
  const img = IMGS[key];
  if(!img || !img.width) return null;
  const s = Math.min(1, HULL_SH_W/img.width), P = 14;
  const iw = Math.max(1, Math.round(img.width*s)), ih = Math.max(1, Math.round(img.height*s));
  const w = iw+P*2, h = ih+P*2;
  const mk = function(){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  try{
    // Silhouette in the glow colour, and in white.
    const sil = mk(), sc = sil.getContext('2d');
    sc.drawImage(img, P, P, iw, ih);
    sc.globalCompositeOperation = 'source-in'; sc.fillStyle = col.glow; sc.fillRect(0, 0, w, h);
    const wht = mk(), wc = wht.getContext('2d');
    wc.drawImage(img, P, P, iw, ih);
    wc.globalCompositeOperation = 'source-in'; wc.fillStyle = col.rim; wc.fillRect(0, 0, w, h);
    const out = mk(), oc = out.getContext('2d');
    oc.shadowColor = col.glow;
    for(let p=0;p<3;p++){ oc.shadowBlur = 3 + p*4; oc.drawImage(sil, 0, 0); }
    oc.shadowBlur = 0;
    // The rim: the white silhouette nudged a little in every direction.
    for(let k=0;k<8;k++){
      const r = k*Math.PI/4;
      oc.drawImage(wht, Math.round(Math.cos(r)*1.6), Math.round(Math.sin(r)*1.6));
    }
    // The inside nearly clear again.
    oc.globalCompositeOperation = 'destination-out';
    oc.globalAlpha = 0.82; oc.drawImage(sil, 0, 0);
    HULL_SH[id] = {cv:out, s:s, P:P, w:w, h:h};
  }catch(ex){ HULL_SH[id] = null; }
  return HULL_SH[id];
}
// Draws it; false if there is no skin (then the old bubble is drawn).
function hullShield(key, fac, x, y, sc, flip, ang, frac, hit){
  const k = hullShieldSkin(key, fac);
  if(!k) return false;
  const t = hit/SH_FLASH, base = 0.35 + 0.65*frac;
  const f = sc/k.s;                       // skin pixels to screen
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, 1.25*t*base);
  ctx.translate(x|0, y|0);
  if(ang) ctx.rotate(ang);
  if(flip) ctx.scale(-1, 1);
  // A touch larger right after the hit, settling onto the hull.
  const g = 1 + 0.06*t;
  ctx.drawImage(k.cv, -k.w*f*g/2, -k.h*f*g/2, k.w*f*g, k.h*f*g);
  ctx.restore();
  return true;
}

// The shield is the ship's own outline, not an ellipse laid over it. The
// sprite is drawn into an offscreen canvas, filled with the shield colour
// through source-in so only its solid pixels survive, then blurred outward
function addShieldFlare(e, x, y, str){
  if(!e.shieldFlares) e.shieldFlares = [];
  if(e.shieldFlares.length > 14) e.shieldFlares.shift();
  // Stored relative to the hull so the flare travels with the ship.
  e.shieldFlares.push({lx:x-e.x, ly:y-e.y, life:34, ml:34, str:str||1});
  // v205: on her model the flare lies on her shield bubble
  if(e.bShield > 0) f3dShieldHit(e, x, y);
}

function drawLuciShield(e){
  if(!(e.bShield > 0)) return;
  // v205/v206: drawn from her model, her shield IS her shield mesh
  // (f3dShDraw, 59_field3d.js).
  // F103 stage 4 (v313): there is no second way any more. The skin that used
  // to be laid around her and the flares cut out of it were both made from
  // her sprite. Only the flares' own clocks still run here.
  if(e.shieldFlares) for(let i=e.shieldFlares.length-1;i>=0;i--) if(--e.shieldFlares[i].life <= 0) e.shieldFlares.splice(i,1);
}

// Reactors are only worth marking while the shield is up, since after that
// there is nothing left for them to do.
function drawReactors(e){
  if(!e.reactors || !(e.bShield > 0 || e.reactorOnly)) return;
  const pulse = 0.5 + 0.5*Math.sin(fc*0.16);
  for(const r of e.reactors){
    if(r.dead) continue;
    const p0 = reactorPos(e, r), vp = hullPt(e, p0.x, p0.y);
    const hr = Math.max(0, r.hp/r.maxHp);
    ctx.save();
    camScreen();                         // v209: on the screen, on her model
    ctx.translate(w2sX(vp.x)|0, w2sY(vp.y)|0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55 + 0.45*pulse;
    ctx.strokeStyle = hullCol(hr);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0,0,9,0,Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0,0,4,0,Math.PI*2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

// One glyph per system, so five of them can be told apart without a word
// on screen. They are learned in a wave or two and cost no space at all.
// ── RUMPFANZEIGE ─────────────────────────────────────────────
// Drei Zeilen dicht am Rumpf: Name, Bloecke, Subsysteme. Die Blockzahl
// haengt an der Breite des Schiffs - ein Aten traegt keine acht Bloecke
// plus fuenf Symbole, ohne breiter zu werden als er selbst.
const HB_SEG_W = 12, HB_SEG_GAP = 3, HB_SEG_H = 5;
function hullSegCount(bw){
  const n = Math.floor((bw + HB_SEG_GAP) / (HB_SEG_W + HB_SEG_GAP));
  return Math.max(3, Math.min(10, n));
}
// ── HULL BAND ────────────────────────────────────────────────
// One narrow band with slanted ends, like the plates of the interface.
// Calm by default: half transparent. A hit brings it up to full for
// HB_HOT steps and it settles again; a ship close to death stays full
// and pulses. Hits are noticed from the hull (or shield) going down, so
// every source of damage counts, enemy and allied alike.
const HB_H = 4, HB_SLANT = 3, HB_CALM = 0.5, HB_HOT = 200;
// Green through yellow to red, smoothly rather than in steps.
function hullBandCol(r){
  const g=[60,224,106], y=[255,204,68], d=[255,74,51];
  const t = Math.max(0, Math.min(1, r));
  const a = t>0.5 ? y : d, b = t>0.5 ? g : y, k = t>0.5 ? (t-0.5)*2 : t*2;
  return 'rgb('+Math.round(a[0]+(b[0]-a[0])*k)+','+Math.round(a[1]+(b[1]-a[1])*k)+','
        +Math.round(a[2]+(b[2]-a[2])*k)+')';
}
function hullBandPath(x, y, w){
  ctx.beginPath();
  ctx.moveTo(x+HB_SLANT, y); ctx.lineTo(x+w, y);
  ctx.lineTo(x+w-HB_SLANT, y+HB_H); ctx.lineTo(x, y+HB_H);
  ctx.closePath();
}
function drawHullBlocks(e, bx, by, bw, ratio, showShield){
  if(e.invuln) return;
  const cur = showShield ? e.bShield : e.hp;
  if(e._hbLast!=null && cur < e._hbLast) e._hbHit = fc;
  e._hbLast = cur;
  const hot = (e._hbHit!=null) ? Math.max(0, 1-(fc-e._hbHit)/HB_HOT) : 0;
  const crit = (ratio<=HULL_CRIT && !showShield);
  let a = crit ? 1 : HB_CALM + (1-HB_CALM)*hot;
  e._hbAlpha = a;
  // v209: drawn on the screen in a fixed size, placed through the camera
  // (w2sX/w2sY) - readable at any zoom. Its width follows her outline.
  ctx.save();
  camScreen();
  const ex = w2sX(e.x);
  by = w2sY(by + 6) - 6;
  const w = Math.max(24, Math.round(bw*CAM.z)), x0 = Math.round(ex - w/2), y = Math.round(by);
  ctx.globalAlpha = a;
  hullBandPath(x0, y, w);
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill();
  // The fill, clipped to the band so the slant holds at both ends.
  ctx.save();
  hullBandPath(x0, y, w); ctx.clip();
  if(crit) ctx.globalAlpha = 0.55 + 0.45*Math.sin(fc*0.22);
  ctx.fillStyle = showShield ? '#6fd8ff' : hullBandCol(ratio);
  ctx.fillRect(x0, y, Math.max(0, Math.min(1, ratio))*w, HB_H);
  ctx.restore();
  // The edge says the side, as before: blue ours, red theirs.
  hullBandPath(x0-0.5, y-0.5, w+1);
  ctx.lineWidth = 1;
  ctx.strokeStyle = (e.side==='ally') ? 'rgba(120,190,255,0.7)' : 'rgba(255,110,90,0.7)';
  ctx.stroke();

  // F89 (Silvio, 23.10.2026): the row of subsystem symbols over the bar is
  // gone from the field; the target view in the bar shows them once the
  // ship is targeted.

  // Name. Aus derselben Quelle wie die Auftragszeile.
  const nm = e.label || shipName(e.img, '');
  if(nm){
    ctx.save();
    ctx.font = thLabel(9);
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = (e.side==='ally') ? '#9fd0ff' : '#ffb0a0';
    ctx.fillText(nm, ex|0, by-19);
    ctx.restore();
  }
  ctx.restore();
}

const SUB_CORNERS = [[-1,-1],[1,-1],[1,1],[-1,1]];
// The hull stays clear (Silvio, v185): the marks are off until the player
// asks for them with the middle mouse button, and off again with the next
// press. Then every live subsystem gets four corner brackets in its
// condition colour (variant H), and the one the player is lining up on
// is named.
let subMarksOn = false;
function toggleSubMarks(){ subMarksOn = !subMarksOn; }
// The name over a bracket.
function drawSubName(s, p){
  ctx.save();
  camScreen();
  ctx.font=thLabel(9);
  ctx.textAlign='center'; ctx.textBaseline='bottom';
  ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,0.75)'; ctx.lineJoin='round';
  ctx.strokeText(s.label,p.x,p.y-13);
  ctx.fillStyle=hullCol(s.hp/s.maxHp);
  ctx.fillText(s.label,p.x,p.y-13);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}
// Two names at most: the subsystem picked as the target (S, Shift+S, V) and
// the one the reticle is nearest to.
//
// Before v217 there was one name, and it was shown only if that subsystem
// was within 120 world units of the player AND within 31 degrees of where
// her nose pointed. The cone made it come and go with the smallest turn, and
// the 120 were never scaled when the field grew, while the hulls grew to
// thousands of units - on a Ravana the subsystems lie hundreds apart, so
// "within 120" meant almost inside her. Every other bracket stayed unnamed,
// so which green bracket was which had to be guessed (Silvio, v216).
//
// Now the picked one carries its name wherever the player is and wherever
// she looks - she always knows what she is shooting at - and the reticle
// names whatever it is held over.
function drawSubsystems(e){
  if(!e.subs || !subMarksOn) return;
  let near=null, nearD=SUB_NAME_PX*SUB_NAME_PX, nearP=null;
  let pick=null, pickP=null;
  // Where the player is looking. With the pointer off the screen (mouseHold)
  // her own place stands in for it.
  const scr = (typeof MOUSE !== 'undefined') && MOUSE.scr;
  const rx = scr ? MOUSE.sx : w2sX(player.x), ry = scr ? MOUSE.sy : w2sY(player.y);
  for(const s of e.subs){
    if(s.dead) continue;                    // gone is gone, nothing is drawn
    const p=subPos(e,s);
    const hr=Math.max(0,s.hp/s.maxHp);
    // v209: on the screen, where her model shows the subsystem
    const vp=hullPt(e,p.x,p.y), sp={x:w2sX(vp.x), y:w2sY(vp.y)};
    ctx.save();
    camScreen();
    ctx.translate(sp.x|0,sp.y|0);
    ctx.globalAlpha=0.85;
    ctx.strokeStyle=hullCol(hr); ctx.lineWidth=1.3;
    // The marks follow the real hit area, or a subsystem enlarged by hand
    // would be shown wrong.
    const rr=Math.max(7, Math.min(20, subRadius(e, s)*0.55*CAM.z));
    const a=rr*0.8, b=rr*0.35;
    for(const c of SUB_CORNERS){
      ctx.beginPath(); ctx.moveTo(c[0]*a, c[1]*(a-b)); ctx.lineTo(c[0]*a, c[1]*a); ctx.lineTo(c[0]*(a-b), c[1]*a); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha=1;
    if(GS==='playing'){
      if(typeof TGT !== 'undefined' && TGT.e === e && TGT.sub === s){ pick=s; pickP=sp; }
      const dx=sp.x-rx, dy=sp.y-ry, d2=dx*dx+dy*dy;
      if(d2<nearD){ nearD=d2; near=s; nearP=sp; }
    }
  }
  // F89 (Silvio, 23.10.2026): no subsystem names on the field; the bar
  // marks the targeted one among its icons.
}

// F89 (Silvio, 23.10.2026): no text at the ships any more. What happened
// is seen on the field (scan ring, tag, explosion, hull bar, the icons in
// the bar); the results go to the log in the pause screen. The messages are
// still made where they were and run out here, unseen.
const SUB_MSG_LOG = /^(RESCUED|DELIVERED|ESCAPED|LEFT EMPTY|CARGO LEFT BEHIND|TARGET ESCAPED|NO CARGO)\b/;
function drawSubMsgs(){
  for(let i=SUB_MSGS.length-1;i>=0;i--){
    const m=SUB_MSGS[i];
    // F134 (Silvio, 21.11.2026): in the field the ship is right there under
    // the text, in the log it is not - so a message may carry a fuller line
    // for the log, with the name of the ship it belongs to.
    if(!m._seen){ m._seen = true;
      if(m.logTxt || SUB_MSG_LOG.test(String(m.txt||'')))
        mlogLine(m.logTxt || m.txt, m.tone==='bad'?'bad':(m.tone==='good'?'good':'info')); }
    if(--m.life<=0){ SUB_MSGS.splice(i,1); continue; }
  }
}

function drawShield(e){
  if(!e.maxSh || e.shHit <= 0 || e.sh <= 0) return;
  if(f3dOn(e)) return;            // v205: on her model (f3dShDraw)
  const img = IMGS[e.img]; if(!img) return;
  if(hullShield(e.img, e.faction, e.x, e.y, e.sc, e.flip, e.ang||0, e.sh/e.maxSh, e.shHit)) return;
  const col = e.faction==='shivan' ? 'rgba(255,110,70,COL)' : 'rgba(90,190,255,COL)';
  shieldBubble(e.x, e.y, img.width*e.sc*0.66, img.height*e.sc*0.78,
               e.sh/e.maxSh, e.shHit, col, e.ang||0);
}

// The player's own hull is one small sprite among dozens once a wave is
// running. This ring makes it findable. It sits at the hold radius, so it
// also tells the truth about where pointer movement starts, and the bright
// arc marks the nose so heading is readable without studying the sprite.
const HOLD_RING_MIN = 14;
function drawHoldRing(){
  // v209: on the screen - the hold radius through the camera, the strokes
  // in screen pixels, never smaller than HOLD_RING_MIN
  const r = Math.max(HOLD_RING_MIN, (player.holdR || HOLD_R_MIN)*CAM.z);
  const pulse = 0.5 + 0.5*Math.sin(fc*0.06);
  ctx.save();
  camScreen();
  ctx.translate(w2sX(player.x)|0, w2sY(player.y)|0);
  ctx.globalCompositeOperation = 'lighter';
  // Soft halo underneath, so the ring survives a bright nebula.
  const g = ctx.createRadialGradient(0,0,r*0.70,0,0,r*1.14);
  g.addColorStop(0,   'rgba(120,215,255,0)');
  g.addColorStop(0.65,'rgba(120,215,255,'+(0.10+0.06*pulse).toFixed(3)+')');
  g.addColorStop(1,   'rgba(120,215,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0,0,r*1.14,0,Math.PI*2); ctx.fill();
  // Dashed and slowly rotating, so it never reads as a shield bubble.
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(150,225,255,'+(0.55+0.25*pulse).toFixed(3)+')';
  ctx.setLineDash([7,6]);
  ctx.lineDashOffset = -fc*0.25;
  ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.rotate(player.head||0);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = 'rgba(215,245,255,0.95)';
  ctx.beginPath(); ctx.arc(0,0,r,-0.30,0.30); ctx.stroke();
  ctx.restore();
}

function drawPlayerShield(){
  if(player.shHit <= 0 || player.sh <= 0) return;
  if(f3dPlayerOn()) return;       // v205: on her model (f3dShDraw)
  const img = IMGS[player.ship]; if(!img) return;
  const sc = playerSc();
  const pf = (shipStats(player.ship).fac) || 'terran';
  if(hullShield(player.ship, pf, player.x, player.y, sc, player.flip, player.ang||0,
                player.sh/player.maxSh, player.shHit)) return;
  shieldBubble(player.x, player.y, img.width*sc*0.72, img.height*sc*0.85,
               player.sh/player.maxSh, player.shHit, 'rgba(120,215,255,COL)', player.ang||0);
}

// ── STATION KEEPING ───────────────────────────────────────────
// Capital ships are wide. A destroyer covers almost half the play field,
// so two of them picking a random height will overlap most of the time.
// On arrival each one claims the emptiest lane it can find, and while on
// station a weak force keeps them from drifting into one another.

const CAPITAL_GAP = 1.15;   // required clearance as a multiple of half heights
const SEPARATE_FORCE = 0.10;

// Nothing should ever slide off the top or bottom edge. The old per class
// margins were fixed numbers that ignored how tall a sprite actually is,
// so large hulls hung into the HUD or off the bottom.
function clampToField(o, half){
  // v212: not small craft - they fly the whole world as the player does
  // (they stopped at an invisible wall above and below the mission area,
  // Silvio); flySmall() keeps them inside the world
  if(o.type === 'fighter' || o.type === 'bomber' || o.small) return;
  // F202 (GRUNDREGELN 2): no wall for a ship on the new model - she turns
  // away from the edge herself (ordEdge).
  if(o._ord) return;
  const hh = (half != null) ? half : halfH(o);
  const top = HUD_H + hh, bot = MH - hh;
  if(top >= bot){ o.y = (HUD_H + MH)*0.5; return; }   // taller than the field
  if(o.y < top){ o.y = top; if(o.vy < 0) o.vy = -o.vy; }
  else if(o.y > bot){ o.y = bot; if(o.vy > 0) o.vy = -o.vy; }
}

function isCapital(o){
  return o.type==='cruiser' || o.type==='corvette'
      || o.type==='destroyer' || o.type==='boss';
}

// Half the rendered height, used as the ship's vertical footprint.
// Der sichtbare Teil eines Sprites, ohne den durchsichtigen Rand um das
// Schiff herum. Ein Bild ist immer groesser als das Schiff darin, und wer
// gegen das Bild prueft, laesst durchsichtige Ecken zusammenstossen - dann
// explodiert etwas, das sich auf dem Schirm sichtbar nicht beruehrt hat.
// Gerechnet wird aus der Maske, die fuer die Trefferabfrage ohnehin gebaut
// wird, und das Ergebnis wird gemerkt: einmal je Sprite, nicht je Schritt.
const SPR_BOX = {};
function spriteBox(key, flip){
  const bk = key;
  if(flip && typeof F3D_VIEW !== 'undefined' && F3D_VIEW[key] && typeof MASKS3D !== 'undefined' && MASKS3D[key+'#f']) key = key+'#f';   // v461
  if(SPR_BOX[key] !== undefined) return SPR_BOX[key];
  const img = IMGS[bk];
  if(!img || !img.width) return (SPR_BOX[key] = null);
  // Faellt die Maske aus, gilt das ganze Bild - lieber zu grosszuegig als
  // gar keine Pruefung.
  let box = {cx:0, cy:0, hw:img.width*0.5, hh:img.height*0.5};
  const m3 = (typeof MASKS3D !== 'undefined') ? MASKS3D[key] : null;
  const m = m3 || getMask(bk);
  const ky = (m && m.ky) || 1;
  if(m){
    let x0=m.w, y0=m.h, x1=-1, y1=-1;
    for(let y=0;y<m.h;y++){
      for(let x=0;x<m.w;x++){
        if(!m.bits[y*m.w+x]) continue;
        if(x<x0) x0=x;
        if(x>x1) x1=x;
        if(y<y0) y0=y;
        if(y>y1) y1=y;
      }
    }
    if(x1>=x0 && y1>=y0){
      // Die Maske ist verkleinert, also zurueck auf Bildmass rechnen.
      const fx = img.width/m.w, fy = img.height*ky/m.h;
      const bx0 = x0*fx, bx1 = (x1+1)*fx;
      const by0 = y0*fy, by1 = (y1+1)*fy;
      box = {cx:(bx0+bx1)/2 - img.width/2,
             cy:(by0+by1)/2 - img.height*ky/2,
             hw:(bx1-bx0)/2, hh:(by1-by0)/2};
    }
  }
  return (SPR_BOX[key] = box);
}
// Der sichtbare Rumpf eines Schiffs in Weltkoordinaten. Der Mittelpunkt des
// Rumpfes ist nicht der Mittelpunkt des Bildes, deshalb wird er mitgefuehrt.
function hullBox(o){
  const b = spriteBox(o.img, o.flip), sc = o.sc || 1;
  if(!b) return {cx:o.x, cy:o.y, hw:40*sc, hh:20*sc};
  const s = (o.flip ? -1 : 1)*(o.turnC != null ? o.turnC : 1), q = Math.abs(o.turnSq || 1);   // v214: turnC
  return {cx:o.x + b.cx*sc*s, cy:o.y + b.cy*sc, hw:b.hw*sc*q, hh:b.hh*sc};
}
// Beruehren sich zwei Rumpfe? Waagerecht und senkrecht getrennt geprueft:
// ein Kreis laesst ein Schiff hoch ueber einem anderen explodieren, weil
// der Abstand dort auch klein ist. overlap ist, wie tief sie ineinander
// stehen muessen, damit es als Treffer gilt und nicht als Streifschuss.
function hullsTouch(a, b, overlap){
  const A = hullBox(a), B = hullBox(b);
  return Math.abs(A.cx-B.cx) < A.hw+B.hw-overlap
      && Math.abs(A.cy-B.cy) < A.hh+B.hh-overlap;
}
// Wie tief zwei Rumpfe ineinander stehen, in Punkten, je Achse. Negativ
// heisst: sie stehen auseinander.
function hullDepth(a, b){
  const A = hullBox(a), B = hullBox(b);
  return {x:A.hw+B.hw - Math.abs(A.cx-B.cx),
          y:A.hh+B.hh - Math.abs(A.cy-B.cy),
          hw:A.hw, hh:A.hh};
}
// Steckt a wirklich in b? Ein Rechteck um ein Schiff, das nicht
// rechteckig ist, stoesst mit seinen Ecken zusammen, lange bevor die
// Schiffe sich beruehren - fuer einen Rammstoss ist Beruehrung deshalb die
// falsche Frage. Gemessen wird an der Groesse des Angreifers: share=1 heisst,
// er muss um seine eigene halbe Laenge im Ziel stehen.
function hullsBite(a, b, share){
  const d = hullDepth(a, b);
  return d.x > d.hw*share && d.y > d.hh*share;
}
function halfH(o){
  const img = IMGS[o.img];
  return img ? img.height*o.sc*0.5 : 30;
}
function halfW(o){
  const img = IMGS[o.img];
  return img ? img.width*o.sc*0.5 : 40;
}

// Every capital ship currently on the field, both sides.
// Two capitals sharing screen space must keep at least this much vertical
// distance regardless of how small they are.
const CAPITAL_MIN_GAP = 70;

function capitalsOnField(exclude){
  const out=[];
  for(const o of enemies) if(o!==exclude && !o.dead && isCapital(o)) out.push(o);
  for(const o of allies)  if(o!==exclude && !o.dead && isCapital(o)) out.push(o);
  return out;
}

// Pick the height with the largest clearance to everyone else.
function assignStation(e){
  if(!isCapital(e)) return;
  const others = capitalsOnField(e);
  const hh = halfH(e);
  const lo = Math.max(e.minY!=null ? e.minY : HUD_H+60, HUD_H+hh);
  const hi = Math.min(e.maxY!=null ? e.maxY : MH-60*FIELD_K,     MH-hh);
  if(lo >= hi){ e.y = (HUD_H+MH)*0.5; e.warpY = e.y; return; }
  if(!others.length){ e.y = lo + Math.random()*(hi-lo); e.warpY = e.y; return; }

  let bestY = e.y, bestScore = -Infinity;
  const steps = 24;
  for(let i=0;i<=steps;i++){
    const cy = lo + (hi-lo)*(i/steps);
    let worst = Infinity;
    for(const o of others){
      // horizontal overlap only matters if they share screen space
      const dxNeed = halfW(e)+halfW(o);
      const dxHave = Math.abs((e.targetX!=null?e.targetX:e.x) - o.x);
      const overlapX = Math.max(0, 1 - dxHave/dxNeed);
      if(overlapX <= 0) continue;
      // A hard floor on top of the proportional gap, so two ships whose
      // bands nearly touch still end up in clearly separate lanes instead
      // of one hovering permanently in front of the other.
      const need = Math.max((halfH(e)+halfH(o))*CAPITAL_GAP, CAPITAL_MIN_GAP);
      worst = Math.min(worst, Math.abs(cy-o.y) - need*overlapX);
    }
    if(worst === Infinity) worst = 1000;      // nobody in the way at all
    // a little noise so repeated waves do not always use the same lane
    const score = worst + Math.random()*6;
    if(score > bestScore){ bestScore = score; bestY = cy; }
  }
  e.y = bestY; e.warpY = bestY;
}

// Gentle mutual push so drifting ships do not slide into each other.
function separateCapitals(){
  const list = capitalsOnField(null);
  for(let i=0;i<list.length;i++){
    for(let j=i+1;j<list.length;j++){
      const a=list[i], b=list[j];
      if(a.warp>0 || b.warp>0 || a.warpOut>0 || b.warpOut>0) continue;
      // F202 (GRUNDREGELN 5): crossing capital ships pass in front of or
      // behind one another; nobody is pushed aside.
      if(a._ord || b._ord) continue;
      if(a.rollT!=null || b.rollT!=null) continue;   // a dying ship just drifts (v183)
      if(a.colossus || b.colossus) continue;   // she does not give way
      // STR round 4 (M53): the Hope on her ram course does not give way either.
      if(a.ramFoe || b.ramFoe) continue;
      // Nor does a juggernaut: the other one moves, all of it (v178, the
      // Sathanas in M77 was shoved off her line).
      if(a.type==='boss' || b.type==='boss'){
        if(a.type==='boss' && b.type==='boss') continue;
        const big = a.type==='boss' ? a : b, sm = (big===a) ? b : a;
        const nX = halfW(a)+halfW(b);
        if(Math.abs(a.x-b.x) > nX) continue;
        const nY = (halfH(a)+halfH(b))*CAPITAL_GAP;
        let d = sm.y - big.y;
        if(Math.abs(d) >= nY) continue;
        if(d === 0) d = 0.1;
        sm.y += (d>0 ? 1 : -1)*(nY-Math.abs(d))*SEPARATE_FORCE;
        if(sm.minY!=null) sm.y = Math.max(sm.minY, Math.min(sm.maxY, sm.y));
        capSteer(sm, d>0 ? 1 : -1);
        continue;
      }
      // Ein Rammkurs weicht nicht aus, und sein Ziel darf nicht
      // weggedrueckt werden - der Aufprall ist der Sinn der Sache.
      if(a.capRam || b.capRam) continue;

      const needX = halfW(a)+halfW(b);
      if(Math.abs(a.x-b.x) > needX) continue;      // not sharing screen space

      const needY = (halfH(a)+halfH(b))*CAPITAL_GAP;
      let dy = b.y-a.y;
      if(Math.abs(dy) >= needY) continue;
      if(dy === 0) dy = (Math.random()<0.5?-1:1)*0.1;

      const push = (needY-Math.abs(dy))*SEPARATE_FORCE*0.5;
      const dir = dy>0 ? 1 : -1;
      // heavier ships give way less
      let wa = halfH(a), wb = halfH(b);
      // v211: a ship on her lane (capLane) keeps it; the one that stands
      // gives way, all of it
      const la = !!(a._lane && !a._lane.stand), lb = !!(b._lane && !b._lane.stand);
      if(la && !lb){ wa = 1; wb = 0; } else if(lb && !la){ wa = 0; wb = 1; }
      const tot = wa+wb;
      a.y -= push*dir*(wb/tot)*2;
      b.y += push*dir*(wa/tot)*2;

      if(a.minY!=null) a.y = Math.max(a.minY, Math.min(a.maxY, a.y));
      if(b.minY!=null) b.y = Math.max(b.minY, Math.min(b.maxY, b.y));

      // steer their patrol away from each other as well - by turning
      // their drift round, not by flipping it on the spot (capDrift)
      capSteer(a, -dir); capSteer(b, dir);
    }
  }
}

// ── VASUDAN PRESENCE ──────────────────────────────────────
// They were only ever visible if the player called them. Two ways in that
// do not require making them enemies, which would make no sense: an escort
// job, and unprompted reinforcement in the two hardest waves.
let guardWanted = false, guardSpawned = false, guardLost = false;
let reinfAt = 0, reinfDone = false;
// Sie kommt angeschlagen an, aber nicht halbtot: 0.45 waren 2925 von 6500
// gegen zwei Bomberstaffeln, und Bomber sind gegen Grosskampfschiffe
// gebaut. 0.70 sind 4550 und damit eine Aufgabe statt einer Verlustmeldung.
const GUARD_HULL_FRAC = 0.70;
const GUARD_PENALTY = 900;
// Ein entkommener Gegner kostet, was er wert gewesen waere, noch einmal.
const ESCAPE_PENALTY = 1.0;
// Fahrt eines querenden Schuetzlings, Bildpunkte je Schritt. Bei 100
// Schritten je Sekunde sind 0.42 rund 42 px/s, also gut 20 Sekunden fuer
// die 880 Bildpunkte von links aussen bis rechts hinaus. Lange genug, um
// ihn verlieren zu koennen, kurz genug, um nicht zu warten.
const PROTECT_CROSS_SPD = 0.42;
// Set per wave, so one escort job can differ from the next.
let guardClass = 'cruiser', guardFrac = GUARD_HULL_FRAC, guardReward = 'cruiser';
let astAim = false;
// An escort that crosses a belt rather than holding a station. The wave
// ends when she is through, not when the field is empty, so there is no
// pile of rocks left to count down.
// She used to run to x=860, sixty pixels past the right edge, and a
// destroyer is wide: her bow left the field long before that and she kept
// taking hits out there where nothing could be done about it. The end of
// the crossing is now derived from her own width, so she jumps out while
// she is still whole on screen.
const TRANS_EDGE_PAD = 12;
const AST_STREAM_MEAN = 110;     // steps between rocks, on average
const AST_STREAM_JIT  = 30;
let transitSecs = 0, guardGone = false, astStreamCd = 0;

// The jump between waves. Nothing used to leave the field, it was simply
// deleted on the frame the next wave began. Three beats replace that:
// the field empties itself, the player jumps out, the player arrives.
// The vortex is the same 75 frame sheet every other ship warps through.
const TRANS_CLEAR = 80;    // a beat before the jump (nothing is pushed since v185)
const TRANS_OUT   = 140;   // vortex opens, the ship goes into it
const TRANS_IN    = 130;   // vortex opens again, the ship comes out
let arriveT = 0;           // counts down through the arrival beat
let transFog = 1;          // modifier haze fades with the background

// True while the player is in the middle of a jump and not flying.
function inJump(){
  return arriveT>0 || (waveOver && waveCd>0 && waveCd<=TRANS_OUT);
}
// Scale multiplier for the hull as it goes into or comes out of a vortex.
// Wie dunkel das Feld gerade ist, 0 bis 1. Die Blende selbst und der
// Modifikator-Dunst lesen beide hier, damit die zwei nicht wieder
// auseinanderlaufen koennen.
function jumpDark(){
  if(!(arriveT>0 || (waveOver && waveCd>0 && waveCd<=TRANS_OUT))) return 0;
  const near = (arriveT>0) ? (arriveT/TRANS_IN) : (1-(waveCd/TRANS_OUT));
  return near>0.55 ? (near-0.55)/0.45 : 0;
}

function jumpScale(){
  if(arriveT>0)  return Math.max(0.05, 1-(arriveT/TRANS_IN));
  if(waveOver && waveCd>0 && waveCd<=TRANS_OUT) return Math.max(0.05, waveCd/TRANS_OUT);
  return 1;
}
const REINF_SIZE = 3;

function spawnGuardShip(){
  let a;
  if(guardClass==='destroyer'){
    a = mkAlly('ter_orion');
  } else if(guardClass==='corvette'){
    a = Math.random()<0.5 ? mkAlly('vas_sobek') : mkAlly('ter_deimos');
  } else {
    a = mkAlly('vas_aten') || mkAlly('vas_mentu');
  }
  if(!a) return;
  a.guard = true;
  initSubsystems(a);
  a.hp = Math.round(a.maxHp*guardFrac);
  assignStation(a);
  if(transitSecs>0){
    // Speed is derived from the crossing time, so the clock and what the
    // player sees are the same thing: her position is the progress bar.
    a.transit  = true;
    const gImg = IMGS[a.img];
    const gHalf = gImg ? gImg.width*a.sc*0.5 : 120;
    a.transitEnd = MW - gHalf - TRANS_EDGE_PAD;
    a.transitV = (a.transitEnd - a.x) / (transitSecs*TICK_HZ);
  }
  allies.push(a);
  guardSpawned = true;
}

function spawnVasReinforcement(){
  const pool = ROLES.ally_vas_fighters;
  if(!pool || !pool.length) return;
  const spr = pool[(Math.random()*pool.length)|0];
  const mid = HUD_H+80*FIELD_K + Math.random()*(MH-HUD_H-160*FIELD_K);
  for(let i=0;i<REINF_SIZE;i++){
    const y = Math.max(HUD_H+26, Math.min(MH-26, mid + (i-1)*WING_SPACING));
    const a = mkAllySmall('fighter', 'vasudan', spr, y);
    a.warp = 70 + i*WING_STAGGER; a.warpMax = a.warp;
    allies.push(a);
  }
}

function updateVasudan(){
  if(guardWanted && !guardSpawned && spawnT > 40) spawnGuardShip();

  // The field was fought over before the player got here. Wrecks of the
  // faction he is about to meet, drifting in from the right.
  // No fixed allotment: while the escort is under way the belt keeps
  // feeding rocks at an irregular interval, so there is never a last one
  // to count towards.
  if(transitSecs>0 && !waveOver && guardSpawned && !guardGone){
    if(--astStreamCd<=0){
      astStreamCd = AST_STREAM_MEAN + ((Math.random()*2-1)*AST_STREAM_JIT)|0;
      const _a = mkEnemy('ast', null, HUD_H+30+Math.random()*(MH-HUD_H-60));
      if(_a){ _a.side='enemy'; _a.warpMax=1; enemies.push(_a); }
    }
  }

  if(waveMod==='astfield' && spawnT===30) seedStaticField(10);

  if(waveMod==='wreckfield' && spawnT===30){
    const pool = (currentFaction==='shivan')
      ? ROLES.shivan_fighters.concat(ROLES.shivan_bombers)
      : ROLES.ntf_fighters.concat(ROLES.ntf_bombers);
    seedWreckField(14, pool, 0.30);
  }

  // The storm comes in bursts. Between them the sensors are fine, which
  // is what makes the blackout worth reacting to rather than enduring.
  if(waveMod==='emp'){
    if(empOut>0){ empOut--; }
    else if(empWarn>0){
      // Der Sturm kuendigt sich an: 1.5 s bernsteinfarbene Entladungen im
      // Dunst. Ohne sie war der Ausfall reines Pech.
      if(--empWarn<=0){
        empOut = 300; empNext = 1200+((Math.random()*600)|0)-EMP_WARN;
        // No radio through the storm. A menu left open would let the call
        // go out anyway, so it is shut on the spot.
        if(callMenu) setCallMenu(false);
      }
    }
    else if(--empNext<=0){ empWarn = EMP_WARN; }
    if(empWarn>0) tickEmpBolts();
    else if(empBolts.length) empBolts.length = 0;
  }
  if(reinfAt && !reinfDone && spawnT > reinfAt){ reinfDone = true; spawnVasReinforcement(); }
}

// ── SUPPORT TICKETS ───────────────────────────────────────
// A ticket is a class ticket, not a named ship: holding a destroyer
// ticket lets you pick any of the destroyers in the menu. Tickets survive
// losing a life and are cleared on game over.
let tickets = {cruiser:0, corvette:0, destroyer:0, colossus:0};
// M25: set as soon as the player has called in a ship of her own of
// cruiser class or larger. Every support ticket is that or bigger, so
// one called escort is enough. Cleared when a wave starts.
let CALLED_CAP = false;
// F136 (v345): the mission's jump nodes. Scenery only - drawn under every
// hull, never a target, never hit. A mission sets it, worldForWave does not
// read it: the play field stays one size for every mission (F119).
let MISSION_NODES = [];
const TICKET_START = {cruiser:1, corvette:0, destroyer:0, colossus:0};
const TICKET_ORDER = ['cruiser','corvette','destroyer','colossus'];
const TICKET_ABBR  = {cruiser:'CR', corvette:'CV', destroyer:'DE', colossus:'CO'};
// Icons are looked up first and the letters are the fallback, the same way
// the lives symbols work. Drop ticket_cruiser.png and friends into the
// icons folder and they appear without a code change.
const TICKET_ICON  = {cruiser:'ticket_cruiser', corvette:'ticket_corvette',
                      destroyer:'ticket_destroyer', colossus:'ticket_colossus',
                      repair:'item_repair'};
// Repair is not a ticket and never appears in the counters, it only needs
// to be drawn and named on the field.
const REPAIR_COL = '#44ff88';

// Share of a hull the player has to have removed personally.
const TICKET_SHARE = {cruiser:0.40, corvette:0.30, destroyer:0.20, boss:0.20};
// Five of ten waves carry no capital ship at all, so bombers cover the gap.
const BOMBER_TICKET_CHANCE = 0.08;

// Hull repair. Calling a support ship and holding still for it works in
// FreeSpace because there are quiet minutes between events. There are none
// here, so repair is a pickup: the cost is flying to it under fire.
const REPAIR_DROP_BOMBER = 0.25;
const REPAIR_DROP_FIGHTER = 0.10;
const REPAIR_PCT = 0.20;      // share of maximum hull restored

// Extra lives. Raised once the grace window came out and a single wave
// could take a life in seconds. Measured across the eleven blueprints
// this is one spare roughly every three waves, against one every five
// and a half before.
const LIFE_DROP_BOMBER = 0.05;
const LIFE_DROP_FIGHTER = 0.016;
const LIVES_MAX = 20;

let ITEMS = [];
const ITEM_LIFE = 20*100;      // twenty seconds before it is gone
const ITEM_DRIFT = -0.45;
const ITEM_R = 15;             // pickup radius on top of the ship's own size
// The magnet. Within MAGNET_R of the ship a pickup is caught and from then
// on flies to it, gaining MAGNET_PULL per step up to MAGNET_MAX - faster
// than any hull flies, so a caught pickup always arrives.
const MAGNET_R    = 120;
const MAGNET_PULL = 0.45;
const MAGNET_MAX  = 7.5;
// Pickups used to drift off the left edge and vanish long before their
// timer ran out, so one dropped on the left was often unreachable through
// no fault of the player. They now bounce inside the field and disappear
// on the timer alone.
const ITEM_MARGIN = 20;

function spawnTicket(x, y, kind){
  ITEMS.push({x:x, y:y, kind:kind, life:ITEM_LIFE, ml:ITEM_LIFE,
              vy:(Math.random()-0.5)*0.35});
}

// Called the moment an enemy dies, from both kill paths.
function maybeDropTicket(e){
  if(!e) return;
  if(e.type==='fighter'){
    if(Math.random() < REPAIR_DROP_FIGHTER) spawnTicket(e.x, e.y, 'repair');
    // Independent roll, as it already is for bombers. Chaining it behind
    // the repair roll quietly cost it a tenth of its chance.
    if(Math.random() < LIFE_DROP_FIGHTER) spawnTicket(e.x, e.y, 'life');
    return;
  }
  if(e.type==='bomber'){
    // Independent rolls: a bomber is the best source of repairs and the
    // only source of tickets in the waves without capital ships. The life
    // roll is separate again so it is not crowded out by the others.
    if(Math.random() < REPAIR_DROP_BOMBER) spawnTicket(e.x, e.y, 'repair');
    if(Math.random() < LIFE_DROP_BOMBER) spawnTicket(e.x, e.y, 'life');
    return;
  }
  // v202: no support tickets any more - support is paid for in points
  // (allyCost). Repairs and lives still drop.
}

function updateItems(){
  const pr = (IMGS[player.ship] ? IMGS[player.ship].height*playerSc()*0.5 : 16) + ITEM_R;
  for(let i=ITEMS.length-1;i>=0;i--){
    const it=ITEMS[i];
    if(it.vx==null) it.vx=ITEM_DRIFT;
    if(GS==='playing' && player.hp>0){
      const mdx=player.x-it.x, mdy=player.y-it.y, md=Math.hypot(mdx,mdy);
      if(md < MAGNET_R) it.caught = true;
      if(it.caught && md > 0){
        it.vx += mdx/md*MAGNET_PULL; it.vy += mdy/md*MAGNET_PULL;
        const ms=Math.hypot(it.vx, it.vy);
        if(ms > MAGNET_MAX){ it.vx=it.vx/ms*MAGNET_MAX; it.vy=it.vy/ms*MAGNET_MAX; }
      }
    }
    it.x += it.vx; it.y += it.vy;
    if(it.x<WX0+ITEM_MARGIN){ it.x=WX0+ITEM_MARGIN; it.vx=Math.abs(it.vx); }
    else if(it.x>WX1-ITEM_MARGIN){ it.x=WX1-ITEM_MARGIN; it.vx=-Math.abs(it.vx); }
    if(it.y<WY0+16){ it.y=WY0+16; it.vy=Math.abs(it.vy); }
    else if(it.y>WY1-16){ it.y=WY1-16; it.vy=-Math.abs(it.vy); }
    if(--it.life<=0){ ITEMS.splice(i,1); continue; }
    if(GS==='playing' && player.hp>0){
      const dx=it.x-player.x, dy=it.y-player.y;
      if(dx*dx+dy*dy < pr*pr){
        // What was collected lights up where it lands, in the bar. A
        // pickup that changes nothing still shows, dimmed.
        if(it.kind==='repair'){
          plogPick('repair');
          barPulse('hull', player.hp >= player.maxHp);
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp*REPAIR_PCT);
        } else if(it.kind==='life'){
          plogPick('life', lives >= LIVES_MAX);
          barPulse('lives', lives >= LIVES_MAX);
          lives = Math.min(LIVES_MAX, lives+1);
        } else {
          tickets[it.kind] = (tickets[it.kind]||0) + 1;
          STATS.ticketsEarned++;
          ticketFlash = 90; ticketFlashKind = it.kind;
          barPulse('ticket:'+it.kind);
        }
        ITEMS.splice(i,1);
      }
    }
  }
}
let ticketFlash = 0, ticketFlashKind = null;
let TICKET_MSGS = [];
const TICKET_NAME = {cruiser:'CRUISER TICKET', corvette:'CORVETTE TICKET',
                     destroyer:'DESTROYER TICKET', colossus:'COLOSSUS TICKET',
                     repair:'HULL REPAIR', life:'EXTRA LIFE'};

// F89: the ticket texts ("+1 ...") are gone; the score box in the bar
// carries the count.
function drawTicketMsgs(){
  for(let i=TICKET_MSGS.length-1;i>=0;i--) if(--TICKET_MSGS[i].life<=0) TICKET_MSGS.splice(i,1);
}


// Traces the sprite's own alpha edge instead of drawing a box around it.
// The shadow follows the silhouette, so repeated draws build a rim that
// sits on the visible outline and leaves the transparent area alone.
function drawGlowIcon(ico, x, y, w, h, col, strength){
  ctx.save();
  ctx.shadowColor = col;
  ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  for(let p=0;p<3;p++){
    ctx.shadowBlur = ecoBlur((3 + p*3) * strength);
    ctx.drawImage(ico, x, y, w, h);
  }
  ctx.shadowBlur = 0;
  ctx.drawImage(ico, x, y, w, h);      // clean copy on top
  ctx.restore();
}

function drawItems(){
  for(const it of ITEMS){
    const t=it.life/it.ml;
    // Blink out over the last three seconds so an expiring ticket is
    // obviously about to be lost.
    if(it.life<300 && fc%20<8) continue;
    const pulse=0.6+0.4*Math.sin(fc*0.12);
    // v209: on the screen in a fixed size, placed through the camera
    const isx=w2sX(it.x)|0, isy=w2sY(it.y)|0;
    ctx.save();
    camScreen();
    ctx.translate(isx, isy);
    ctx.globalCompositeOperation='lighter';
    try{
      const rep=(it.kind==='repair');
      const g=ctx.createRadialGradient(0,0,0,0,0,20);
      g.addColorStop(0,(rep?'rgba(70,255,140,':'rgba(120,235,255,')+(0.55*pulse).toFixed(2)+')');
      g.addColorStop(1,rep?'rgba(70,255,140,0)':'rgba(120,235,255,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,20,0,Math.PI*2); ctx.fill();
    }catch(ex){}
    ctx.restore();
    ctx.save();
    camScreen();
    ctx.translate(isx, isy);
    // A life pickup wears the same symbol as the lives counter.
    let icoKey=TICKET_ICON[it.kind];
    if(it.kind==='life'){
      icoKey = isBomberHull(player.ship)
               ? 'bomberlives' : 'fighterlives';
    }
    const ico=ICONS[icoKey];
    if(ico){
      const hh=18, ww=Math.max(1,Math.round(ico.width*(hh/ico.height)));
      drawGlowIcon(ico, -ww/2, -hh/2, ww, hh, REPAIR_COL, 0.55+0.75*pulse);
    } else if(it.kind==='life'){
      ctx.strokeStyle='rgba(90,255,160,'+(0.75+0.25*pulse).toFixed(2)+')';
      ctx.lineWidth=1.6;
      ctx.strokeRect(-10,-8,20,16);
      ctx.fillStyle=REPAIR_COL;
      ctx.font=thValue(10, true);
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('1UP',0,1);
    } else if(it.kind==='repair'){
      // A cross rather than letters: it has to be told apart from the
      // tickets at a glance while something is shooting at you.
      ctx.strokeStyle='rgba(90,255,160,'+(0.75+0.25*pulse).toFixed(2)+')';
      ctx.lineWidth=1.6;
      ctx.strokeRect(-10,-10,20,20);
      ctx.fillStyle=REPAIR_COL;
      ctx.fillRect(-6,-2,12,4);
      ctx.fillRect(-2,-6,4,12);
    } else {
      ctx.strokeStyle='rgba(150,235,255,'+(0.7+0.3*pulse).toFixed(2)+')';
      ctx.lineWidth=1.6;
      ctx.strokeRect(-11,-8,22,16);
      ctx.fillStyle='#bfefff';
      ctx.font=thValue(10, true);
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(TICKET_ABBR[it.kind]||'??',0,1);
    }
    ctx.restore();
    ctx.textAlign='left'; ctx.textBaseline='top';
  }
}

// ── ESCORTS ───────────────────────────────────────────────
// At most one escort is ever deployed. The next call only
// unlocks once the current ship has been destroyed.

// One entry per actual ship class. Picking at random from a pool meant you
// never knew what you were calling, and the Hecate could never turn up at
// all because the escort pool only held the Orion.
// The Vasudan fleet is GTVA (GV) in the FS2 era and was Parliamentary (PV)
// before it - the same rule shipName() uses for what flies on the field
// (v192, Silvio: why PVD?).
function allyLabel(d){
  return (typeof currentEra !== 'undefined' && (currentEra === 'fs1' || currentEra === 'str')) ? String(d.label).replace(/^GV/, 'PV') : d.label;
}
const ALLY_DEFS = {
  ter_fenris:     {cls:'cruiser',   fac:'terran',  spr:'crfenris',     label:'GTC Fenris', era:['fs1','str','fs2']},
  ter_leviathan:  {cls:'cruiser',   fac:'terran',  spr:'crleviathan',  label:'GTC Leviathan', era:['fs1','str','fs2']},
  ter_aeolus:     {cls:'cruiser',   fac:'terran',  spr:'craeolus',     label:'GTC Aeolus', era:['fs2']},
  ter_deimos:     {cls:'corvette',  fac:'terran',  spr:'codeimos',     label:'GTCv Deimos', era:['fs2']},
  // Mission use only: the science vessel (the Plato, FS1 M5).
  ter_faustus:    {cls:'cruiser',   fac:'terran',  spr:'scfaustus',    label:'GTSC Faustus'},
  ter_orion:      {cls:'destroyer', fac:'terran',  spr:'deorionright', label:'GTD Orion', era:['fs1','str','fs2']},
  ter_hecate:     {cls:'destroyer', fac:'terran',  spr:'dehecate',     label:'GTD Hecate', era:['fs2']},
  vas_aten:       {cls:'cruiser',   fac:'vasudan', spr:'craten',       label:'GVC Aten', era:['fs1','str','fs2']},
  vas_mentu:      {cls:'cruiser',   fac:'vasudan', spr:'crmentu',      label:'GVC Mentu', era:['fs2']},
  vas_sobek:      {cls:'corvette',  fac:'vasudan', spr:'cosobek',      label:'GVCv Sobek', era:['fs2']},
  vas_typhon:     {cls:'destroyer', fac:'vasudan', spr:'detyphon',     label:'GVD Typhon', era:['fs1','str','fs2']},
  vas_hatshepsut: {cls:'destroyer', fac:'vasudan', spr:'dehatshepsut', label:'GVD Hatshepsut', era:['fs2']},
  // Kept as class destroyer on purpose: hull, weapons, targeting and
  // explosions all key off the class, and she needs none of that changed.
  // Only her placement and her deadline are special.
  // Joint Terran and Vasudan project, so she belongs to neither column.
  colossus:       {cls:'destroyer', fac:'gtva',    spr:'sdcolossus',   label:'GTVA Colossus',
                   ticket:'colossus', colossus:true, era:['fs2']},
  // FS2 round 2 (M64): the Enif station the rebels besiege. A station of
  // the Arcadia type, tougher than a Tombaugh.
  ter_enif:       {cls:'destroyer', fac:'terran',  spr:'inarcadia',    label:'GTI Enif Station',
                   stay:true, hullMul:1.35},
  // FS2 round 2 (M66): the Colossus of a written mission - in the field
  // for as long as the mission lasts, no clock (Silvio, 14.12.2026).
  colossus_story: {cls:'destroyer', fac:'gtva', spr:'sdcolossus', label:'GTVA Colossus',
                   colossus:true, noClock:true, stay:true, era:['fs2']},
  // Mission use only, never on the call menu (not in ALLY_ORDER): an NTF
  // Deimos coming over, still in NTF markings.
  ntf_deimos:     {cls:'corvette',  fac:'terran',  spr:'ntfcodeimos',  label:'NTF Deimos'},
  // FS2 round 1 (M60): the NTC Trinity, an NTF Fenris.
  ntf_fenris:     {cls:'cruiser',   fac:'terran',  spr:'ntfcrfenris',  label:'NTC Trinity'},
  // Mission use only: a gun platform. One heavy beam against capital
  // ships, no drive and no subsystems. Cruiser class for hull and
  // targeting, so bombers and beams treat her as a capital ship.
  ter_mjolnir:    {cls:'cruiser',   fac:'terran',  spr:'sgmjolnir',    label:'GTSG Mjolnir',
                   platform:true},
  // Mission use only: the AWACS. Cruiser class for hull and targeting.
  // awacs: in a nebula our anti-fighter beams find what is inside her
  // sensor circle (Silvio, Shivan cycle).
  ter_charybdis:  {cls:'cruiser',   fac:'terran',  spr:'cacharybdis',  label:'GTA Charybdis',
                   awacs:true, hullMul:0.3},     // v172: was 0.5, still too tough
  // Mission use only: the other AWACS. jammer: while she lives the Shivans
  // cannot call reinforcements, and answer with subspace bombs (v169).
  ter_setekh:     {cls:'cruiser',   fac:'terran',  spr:'casetekh',     label:'GTA Setekh',
                   jammer:true, hullMul:0.75},
  // Mission use only (FS1 M14, Tombaugh, v257): the captured Taranis, her
  // weapons dead; the Halkins that towed her (a freighter, cruiser class so
  // the Lucifer's heavy beams take her); the station itself, which stays
  // put and does not jump at the end of the wave.
  ter_taranis:    {cls:'cruiser',   fac:'terran',  spr:'crcain',       label:'SC Taranis', noFire:true},
  ter_halkins:    {cls:'cruiser',   fac:'terran',  spr:'frchronos',    label:'GTFr Halkins', noFire:true},
  ter_tombaugh:   {cls:'destroyer', fac:'terran',  spr:'inarcadia',    label:'Tombaugh Station',
                   stay:true, hullMul:1.5},
  // F229 (M26): an Arcadia installation of a rebuilt mission, straight from the
  // data sheet, no hull factor of its own.
  ter_arcadia:    {cls:'destroyer', fac:'terran',  spr:'inarcadia',    label:'GTI Arcadia',
                   stay:true},
  // M28 (F142): the Aquilae installation the Lucifer burns down. Tougher
  // than Tombaugh on purpose - Silvio, 24.11.2026: "So schnell schafft es
  // nicht mal die Lucifer die Station zu zerstoeren", so she has to hold
  // while all four pods get away.
  ter_aquilae:    {cls:'destroyer', fac:'terran',  spr:'inarcadia',    label:'Aquilae Installation',
                   stay:true, hullMul:1.35},
  // F173 (STR round 1), mission use only: the Vasudan science cruiser of
  // the Deneb convoy (M36), and the two asteroid bases - the Vasudan Cheops
  // (M36) and the wrecked Terran Talus complex (M39). The bases are scenery
  // the missions keep hidden from every sensor, so neither side fights over
  // them; they stay put and do not jump.
  // Silvio, 3.12.2026: "die Chensit wird angegriffen also soll sie sich
  // verdammt noch mal auch wehren" - she fires back.
  vas_imhotep:    {cls:'cruiser',   fac:'vasudan', spr:'scimhotep',    label:'PVSC Imhotep'},
  vas_cheops:     {cls:'destroyer', fac:'vasudan', spr:'incheops',     label:'PVI Cheops',
                   stay:true, noFire:true},
  ter_talus:      {cls:'destroyer', fac:'terran',  spr:'inastbase',    label:'Talus',
                   stay:true, noFire:true},
  // STR round 3 (Bad Blood, Silvio 10.12.2026): Black Wolf's Vasudan station.
  // Armed, so she fights back; she has no fighter bay and does not jump.
  vas_abydos:     {cls:'destroyer', fac:'vasudan', spr:'inabydos',     label:'PVI Abydos',
                   stay:true},
  // STR round 4 (Blood of the Innocents): the PVI Karnak, the Vasudan
  // station Egyptos. Armed (twenty-one turrets and seventeen missile
  // turrets from the FS1 table), no fighter bay in play, does not jump.
  vas_karnak:     {cls:'destroyer', fac:'vasudan', spr:'inkarnak',     label:'PVI Karnak',
                   stay:true},
  // Mission use only: the Iceni on our side of a fight (M70).
  ntf_iceni:      {cls:'corvette',  fac:'terran',  spr:'coiceni',      label:'NTF Iceni'}
};
const COLOSSUS_TIME = 60;     // seconds on station before she jumps out
const COLOSSUS_HULL_MULT = 3; // she is not meant to be destructible in a minute
// Terran down the left column, Vasudan down the right.
const ALLY_ORDER = ['ter_fenris','ter_leviathan','ter_aeolus','ter_deimos','ter_orion','ter_hecate',
                    'vas_aten','vas_mentu','vas_sobek','vas_typhon','vas_hatshepsut'];
const ALLY_KEYS  = ['1','2','3','4','5','6','Q','W','E','R','T'];
const ALLY_TER_N = 6;      // how many entries fill the left column
// The Colossus sits on her own full width row below the two columns.
const ALLY_SPECIAL = 'colossus';
// v194: G (GTVA), not C - C opens and closes the support window, so as a
// call key it only ever closed the window.
const ALLY_SPECIAL_KEY = 'G';
// Which support factions answer in the current cycle. The Hammer of Light
// cycle is fought on the Vasudan side, so no Terran fleet is on call. A
// later cycle switches its own factions back on by setting these.
const ALLY_FAC_ON = {terran:false, vasudan:true, gtva:true};
function allyFacOn(fac){
  // F55 (v256): the whole FS1 strand calls only Terran support, whatever
  // cycle the mission number falls into (missions 4+ still sit in the old
  // Hammer of Light cycle, whose call columns are Vasudan).
  if(typeof currentEra !== 'undefined' && (currentEra === 'fs1' || currentEra === 'str')) return fac === 'terran';
  return ALLY_FAC_ON[fac] !== false;
}
// v237, Silvio: "Im FS1-Block kommen auch nur FS1-Aera Schiffe vor. Die
// Sathanas und Hecate zum Beispiel existieren da noch gar nicht. Das ist
// auch wichtig fuer den rufbaren Support dann." Which arc an entry belongs
// to is the era field on ALLY_DEFS; it was read off the original mission
// files, not guessed. No field means every era.
function eraAllows(d){
  if(!d || !d.era) return true;
  const e = (typeof currentEra !== 'undefined') ? currentEra : 'fs2';
  return d.era.indexOf(e) >= 0;
}
// One column per active faction, in ALLY_ORDER order. With a single
// faction on call the menu is one column wide instead of leaving a gap.
function callCols(){
  const cols=[];
  for(const fac of ['terran','vasudan']){
    if(!allyFacOn(fac)) continue;
    // With fleet tabs (Shivan cycle) the menu shows the one open tab.
    if(cycleTabs() && fac!==callTab) continue;
    const col=[];
    for(let i=0;i<ALLY_ORDER.length;i++){
      const d=ALLY_DEFS[ALLY_ORDER[i]];
      if(d && d.fac===fac && eraAllows(d)) col.push({id:ALLY_ORDER[i], d:d, key:ALLY_KEYS[i]});
    }
    if(col.length) cols.push(col);
  }
  return cols;
}

// Which ticket a menu entry spends.
function allyTicket(id){
  const d=ALLY_DEFS[id]; if(!d) return null;
  return d.ticket || d.cls;
}
// Three of a class make one of the next. Over a long run the cruiser
// tickets pile up far faster than they can be spent, and this gives the
// surplus somewhere to go instead of sitting in the counter.
const REFINE_COST = 3;
const REFINE_UP = {cruiser:'corvette', corvette:'destroyer', destroyer:'colossus'};
// v202: gone with the tickets.
function canRefine(kind){ return false; }
function refineTicket(kind){
  if(!canRefine(kind)) return false;
  tickets[kind] -= REFINE_COST;
  const up = REFINE_UP[kind];
  tickets[up] = (tickets[up]||0) + 1;
  plogRefine(kind, REFINE_COST, up);
  ticketFlash = 90; ticketFlashKind = up;
  barPulse('ticket:'+up);
  return true;
}

// v202 (Silvio): a ship is called with points - as many as her hull. What
// she still has when the wave is won comes back (allyRefunds).
function allyCost(id){
  const d = ALLY_DEFS[id]; if(!d) return Infinity;
  return Math.round(allyHull(d));
}
function allyAffordable(id){
  return !!ALLY_DEFS[id] && score >= allyCost(id);
}
// The hull the called ships still have, back as points as the wave is won.
function allyRefunds(){
  for(const a of allies){
    if(!a.callCost || a._refunded || a.dead || !(a.hp > 0)) continue;
    a._refunded = true;
    const back = Math.min(a.callCost, Math.round(a.hp));
    if(back <= 0) continue;
    score += back;
    SUB_MSGS.push({x:a.x, y:a.y-40, txt:'+'+back+' RETURNED', life:200, ml:200, ally:true, tone:'good'});
    if(typeof plogEvent === 'function') plogEvent(plogName(a)+' returned: +'+back, 'good');
  }
}

let allyCd = 0;            // lockout after losing an escort
let callMenu = false;      // is the call menu open?

// Only capital escorts count towards the one at a time rule. Fighter and
// bomber wings launched by a destroyer are not a called escort.
function allyReady(){
  if(GS!=='playing' || allyCd>0) return false;
  // No support can be called into subspace (Silvio, v170), nor behind
  // the second portal (M78, v178).
  if(typeof subspaceOn==='function' && subspaceOn()) return false;
  if(waveNoSupport) return false;
  // The guarded cruiser is not a called escort. Blocking the call would
  // stop the player defending the very ship the wave is about.
  // callsOk: a mission ship that does not stand in for a called escort.
  for(const a of allies) if(!a.small && !a.guard && !a.callsOk) return false;
  return true;
}
// Anything at all to spend?
// v202: anything the points can pay for
function anyTicket(){
  for(const id in ALLY_DEFS) if(allyFacOn(ALLY_DEFS[id].fac) && allyAffordable(id)) return true;
  return false;
}

// What an escort's hull is, for the ship and for the support menu alike.
function allyHull(d){
  return capHull(HULL[d.cls]*(d.colossus?COLOSSUS_HULL_MULT:1)*(d.hullMul||1)*capHullF(d.spr));
}
function mkAlly(id){
  const d = ALLY_DEFS[id]; if(!d) return null;
  CALLED_CAP = true;      // M25: the Lucifer's beams wake on this
  const spr = d.spr; if(!spr) return null;
  const img = IMGS[spr];
  const geo = {
    cruiser:  {w:100, tx:120, warp:190, mar:60},
    corvette: {w:130, tx:145, warp:220, mar:60},
    destroyer:{w:380, tx:210, warp:260, mar:80}
  }[d.cls];
  // War dieselbe fest verdrahtete Tabelle wie in mkEnemy. Zwei Kopien
  // derselben Kurve laufen auseinander, siehe Handoff Abschnitt 11.
  const sc = hullScale(spr, 0.8);
  let y = HUD_H + geo.mar*FIELD_K + Math.random()*(MH-HUD_H-geo.mar*2*FIELD_K);
  // The Colossus spans the whole field and hugs the top edge, so neither
  // the random height nor the class scale apply to her.
  let cx = geo.tx*FIELD_K, colSc = sc;
  if(d.colossus && img){
    // War W/img.width, also volle Feldbreite von 800 Bildpunkten. Bei
    // einer eingebetteten Breite von 1152 sind das 2,08fache
    // Hochskalierung - der Colossus war damit das weichste Objekt im
    // Spiel. 556 ist schaerfer UND kleiner.
    colSc = hullWidthIn('sdcolossus')/img.width;
    y = HUD_H + img.height*colSc*0.5 + 6;
    cx = MW/2;
  }
  const a = {
    type:d.cls, side:'ally', id:id, label:allyLabel(d),
    img:spr, faction:d.fac,
    x:cx, y:y, warpX:cx, warpY:y, targetX:cx,
    // hullMul: a lighter hull than the class gives (the Charybdis, v166).
    // capHullF: the FS2 ratio within the class (v188).
    hp:allyHull(d),
    maxHp:allyHull(d),
    vy:d.colossus?0:(Math.random()<.5?1:-1)*(0.2+Math.random()*0.25),
    minY:d.colossus?y:HUD_H+geo.mar*FIELD_K, maxY:d.colossus?y:MH-geo.mar*FIELD_K,
    fT:60, fR:70, pat:0, dead:false, sc:colSc, ang:0,
    warp:geo.warp, warpMax:geo.warp,
    colossus:!!d.colossus,
    lifeT:(d.colossus && !d.noClock)?COLOSSUS_TIME*TICK_HZ:0,
    flip: needsFlip(spr, false)     // escorts face right
  };
  // A platform is already in place and does not move.
  if(d.platform){ a.platform = true; a.vy = 0; a.minY = a.y; a.maxY = a.y;
                  a.warp = 0; a.warpMax = 1; }
  if(d.awacs) a.awacs = true;
  if(d.noFire) a.noFire = true;
  if(d.stay){ a.stay = true; a.vy = 0; a.minY = a.y; a.maxY = a.y; }
  if(d.jammer) a.jammer = true;
  initBeams(a);
  initWeapons(a);
  return a;
}

// Escorts that are fighters or bombers live in the same list as the
// capital ships, so beams, bolts and the draw order pick them up without
// changes. The small flag keeps them out of the escort bookkeeping.
const ALLY_WING_SIZE = 3;
const ALLY_WING_MAX  = 2;      // wings a destroyer keeps in the air at once
const ALLY_WING_CD   = 900;    // steps between launches

// Enemy answer to a called capital ship. Not endless: a fixed number of
// bomber wings per wave, and only while fewer than two are already up.
// Cut back twice over. Three wings of three was nine extra bombers drawn
// by a single support call, and a cruiser cannot survive that however the
// focus limit spreads them.
const CAP_BOMBER_WAVES = 2;
const CAP_BOMBER_SIZE  = 2;
const CAP_BOMBER_DELAY = 700;
let capBomberLeft = CAP_BOMBER_WAVES;
let capBomberCd = 0;

function countAllySmall(){
  let n=0; for(const a of allies) if(a.small && !a.dead && !a.drone) n++; return n;   // v275: repair drones are not a wing
}
function countEnemyBombers(){
  let n=0; for(const e of enemies) if(e.type==='bomber' && !e.dead) n++; return n;
}
function hasAllyCapital(){
  for(const a of allies) if(!a.small && !a.dead && !a.warpOut) return true;
  return false;
}

// One escort fighter or bomber. Same flight model as the enemy small
// craft, only the side differs.
function mkAllySmall(kind, fac, spr, y){
  const img = IMGS[spr];
  // The same scale as everyone else. This line was the rule from before
  // v208 - a fixed 65 px for every bomber and 60 for every fighter,
  // whatever its length - and it was the last one left: enemy small craft
  // (mkEnemy, smallWidth) and the player (playerSc, hullScale) have both
  // been on real length since v208. So an allied Osiris of 40 m came out at
  // 65 units against the 150 of the enemy one beside her, and an allied
  // Osiris was the same size as an allied Bakha of 18 m (Silvio, v232:
  // "gegnerische Osiris Bomber sind relativ gross wohingegen verbuendete
  // Osiris Bomber laecherlich klein zu sein scheinen").
  const _w = smallWidth(spr, kind === 'bomber' ? 'bo' : 'fi');
  const sc = img ? _w/Math.max(img.width, img.height||img.width) : 0.5;
  const bomber = kind==='bomber';
  const st = smallStats(spr, kind);
  const a = {
    type:kind, side:'ally', small:true, img:spr, faction:fac,
    x:-10, y:y, warpX:-10, warpY:y,
    hp:st.hp, maxHp:st.hp,
    sh:st.sh, maxSh:st.sh, shRe:st.re,
    shDelay:0, shHit:0, minY:WY0+22, maxY:WY1-22,
    vx:0, vy:0, ang:0, head:0,
    spd: aiSpd(spr) || (bomber?EBOMBER_SPD:EFIGHTER_SPD),   // v212: FS speed and turn, as the demo
    turn: aiTurn(spr) || (bomber?EBOMBER_TURN:EFIGHTER_TURN),
    role:'stand', passT:0, orbit:(Math.random()<0.5?-1:1),
    prefD: bomber?(200+Math.random()*140):(90+Math.random()*130),
    fT:(40+Math.random()*40)|0, fR:(85+Math.random()*60)|0,
    dead:false, sc:sc, flip:false, warp:90, warpMax:90
  };
  // v241 (F23): before the fleet has shields (FS1, mission 9) our fighters
  // and bombers fly without, like the player.
  if(typeof eraShieldsOff === 'function' && eraShieldsOff()){ a.maxSh = 0; a.sh = 0; }
  const p = poseFor(a.head, a.flip); a.ang=p.ang; a.flip=p.flip;
  initWeapons(a);
  initSecAmmo(a);
  return a;
}

// A destroyer launches fighters to cover the player and bombers to go
// after enemy capital ships.
// F143 (Silvio, 25.11.2026, M28): "wenn die Faustus rauswarpt, warpt immer
// noch kurz eine Jaegerstaffel hinter ihr rein und direkt wieder raus."
// A destroyer scrambled a wing into a field that held nothing to fight -
// in M28 the Lucifer is invulnerable, so she is not a reason either - and
// the withdrawal a second later sent it straight back out. Nobody
// scrambles fighters against an empty sky.
function worthScrambling(){
  for(const e of enemies){
    if(e.dead || e.scenery || e.invuln || e.warpOut>0 || e.withdrawn) continue;
    if(e.type==='asteroid') continue;
    return true;
  }
  return false;
}
function launchAllyWing(host){
  if(!worthScrambling()) return;
  const vas = host.faction==='vasudan';
  const wantBomber = enemies.some(isLargeShip);
  const pool = allySmallPool(wantBomber, vas);   // F60/F62 (v258)
  if(!pool || !pool.length) return;
  const spr = pool[(Math.random()*pool.length)|0];
  const mid = Math.max(HUD_H+60, Math.min(MH-60, host.y));
  for(let i=0;i<ALLY_WING_SIZE;i++){
    const y = Math.max(HUD_H+26, Math.min(MH-26, mid + (i-1)*WING_SPACING));
    const a = mkAllySmall(wantBomber?'bomber':'fighter', host.faction, spr, y);
    a.warp = 60 + i*WING_STAGGER; a.warpMax = a.warp;
    allies.push(a);
  }
}

// Enemy bombers sent in answer to a called capital ship.
function sendCapBombers(){
  // v263 (F83): from the mission's foe (scriptFoe), else the cycle's.
  const type = 'bo_' + FAC_TAG[(typeof missionFoe !== 'undefined' && missionFoe) || currentFaction];
  const pool = poolFor(type);
  if(!pool || !pool.length) return;
  const spr = pool[(Math.random()*pool.length)|0];
  const wid = ++wingSeq;
  const mid = HUD_H+60 + Math.random()*(H-HUD_H-120);
  for(let i=0;i<CAP_BOMBER_SIZE;i++){
    // capAns: marked as the answer to a called ship, so they can be sent
    // home again when that ship is gone (F159).
    spawnQ.push({time: spawnT + 30 + i*WING_STAGGER, type: type, spr: spr, wing: wid,
                 capAns: true,
                 y: Math.max(HUD_H+26, Math.min(H-26, mid + (i-1)*WING_SPACING))});
  }
  spawnQ.sort(function(a,b){ return a.time-b.time; });
}

// The enemy answer to a called capital ship used to be a pure addition:
// the player paid a ticket and got extra bombers for it, while the enemy
// paid nothing for having capital ships. Rather than take the enemy
// reinforcement away, the defender now scrambles as well. Both sides
// escalate, which is also what a fleet would actually do about bombers
// closing on a warship.
const INTERCEPT_SIZE = 3;
const INTERCEPT_DELAY = 90;     // scramble time, so the bombers are seen first

function sendInterceptors(host){
  if(!worthScrambling()) return;      // F143: not into an empty field
  const vas = host.faction==='vasudan';
  // v241 (F23): the fighters of the era, not always the FS2 ones.
  const pool = allySmallPool(false, vas);   // F60/F62 (v258)
  if(!pool || !pool.length) return;
  const spr = pool[(Math.random()*pool.length)|0];
  const mid = Math.max(HUD_H+60, Math.min(MH-60, host.y));
  for(let i=0;i<INTERCEPT_SIZE;i++){
    const y = Math.max(HUD_H+26, Math.min(MH-26, mid + (i-1)*WING_SPACING));
    const a = mkAllySmall('fighter', host.faction, spr, y);
    a.warp = INTERCEPT_DELAY + i*WING_STAGGER; a.warpMax = a.warp;
    // Scrambled against bombers, so that is what they go after first.
    a.intercept = true;
    allies.push(a);
  }
}

// A boss with a working radio is never left alone for long. The wing is
// pushed through the ordinary spawn queue, so the wave's own cap on
// simultaneous small craft still applies and the field cannot be flooded.
const BOSS_CALL_GAP = 260;        // pause after the last of them dies
const BOSS_CALL_FI = 4;
const BOSS_CALL_BO = 3;

function liveEnemySmall(){
  let n=0;
  for(const e of enemies) if((e.type==='fighter'||e.type==='bomber') && !e.dead) n++;
  for(const s of spawnQ) if(WING_TYPES[s.type]) n++;   // queued counts as called
  return n;
}

function bossCallWing(boss, type, size){
  const pool = poolFor(type);
  if(!pool || !pool.length) return;
  const spr = pool[(Math.random()*pool.length)|0];
  const wid = ++wingSeq;
  const half = (size-1)*WING_SPACING*0.5;
  const lo = HUD_H+26+half, hi = H-26-half;
  const mid = (lo>=hi) ? (HUD_H+H)/2 : lo + Math.random()*(hi-lo);
  for(let k=0;k<size;k++){
    spawnQ.push({time: spawnT + 20 + k*WING_STAGGER, type: type, spr: spr, wing: wid,
                 y: mid - half + k*WING_SPACING});
  }
  spawnQ.sort(function(a,b){ return a.time-b.time; });
}

function updateBossCalls(){
  // F202 (GRUNDREGELN 5, 7, 8): ships come only by the mission's own
  // chains, never by a call of their own; communication has no effect.
  return;
  // Jammed, nobody calls (v169).
  if(jammerAlive()) return;
  for(const e of enemies){
    if(e.type!=='boss' || e.dead || e.warp>0 || e.warpOut>0) continue;
    // A boss that is scenery in this mission (the Lucifer passing by) sends
    // nothing of her own; the mission brings her wings.
    if(e.invuln) continue;
    if(!subOK(e,'communication')) continue;      // the radio room is the way out
    if(e.callCd>0){ e.callCd--; continue; }
    if(liveEnemySmall()>0) continue;             // the last wing is still up
    const sfx = '_' + FAC_TAG[e.faction];
    bossCallWing(e, 'fi'+sfx, BOSS_CALL_FI);
    // Bombers only when there is something worth sending them against.
    if(hasAllyCapital()) bossCallWing(e, 'bo'+sfx, BOSS_CALL_BO);
    e.callCd = BOSS_CALL_GAP;
  }
}

// v241 (F23): in the FS1 strand the mission's own capital ships are part of
// the story the mission tells; only a ship the player called brings the
// enemy's answer. Mission ships carry an id (uid), called ones do not.
function capResponseHost(a){
  if(a.small || a.dead || a.warpOut) return false;
  // A test bench that says so (noAnswer, e.g. &m=95) calls no Shivan
  // answer down: it is there to show something, not to start a fight.
  if(typeof SCRIPT_WAVES !== 'undefined' && SCRIPT_WAVES[wave] && SCRIPT_WAVES[wave].noAnswer) return false;
  return !(fs1Arms() && a.uid);
}
// F159 (Silvio, 28.11.2026): "wenn es möglich ist, ein Unterstützungsschiff
// zu rufen, sollten die Reaktionsschiffe abspringen, sobald sie das
// Unterstützungsschiff zerstört haben." Their reason for being here goes
// with it. Until now they stayed and went hunting the player, and at the
// start of the campaign he has nothing that gets through a shielded
// bomber - Silvio took himself from ten lives to none that way.
const CAP_ANSWER_HOME_S = 2;          // a breath, then they turn and jump
let capAnswerHomeT = 0;
function capAnswerGoHome(){
  // Something they came for is still out there: nothing to do.
  if(allies.some(capResponseHost)){ capAnswerHomeT = 0; return; }
  let any = false;
  for(const e of enemies) if(e.capAns && !e.dead && !(e.warpOut>0)){ any = true; break; }
  if(!any){ capAnswerHomeT = 0; return; }
  if(++capAnswerHomeT < CAP_ANSWER_HOME_S*TICK_HZ) return;
  capAnswerHomeT = 0;
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(!e.capAns || e.dead || e.warpOut>0) continue;
    // Still inside its vortex: it simply does not arrive, the same way a
    // withdrawal handles one (M80, v177).
    if(e.warp>0){ enemies.splice(i,1); continue; }
    e.fleeFree = true; e.keepAlive = false; e.escaping = 0; e.fleeT = 0;
    e.withdrawn = true;
    e.warpOut = e.warpMax = 70;
    e.warpX = e.x; e.warpY = e.y;
  }
  // Nothing of theirs still queued turns up afterwards either.
  for(let i=spawnQ.length-1;i>=0;i--) if(spawnQ[i].capAns) spawnQ.splice(i,1);
}

function updateCapResponse(){
  // F202 (GRUNDREGELN 5, 7, 8): ships come only by the mission's own
  // chains, never by a call of their own; communication has no effect.
  return;
  capAnswerGoHome();
  if(typeof missionNoCapAnswer !== 'undefined' && missionNoCapAnswer) return;   // FS2 round 1: only what the mission scripts
  if(capBomberCd>0){ capBomberCd--; return; }
  if(capBomberLeft<=0) return;
  if(!allies.some(capResponseHost)) return;
  if(jammerAlive()) return;           // the Setekh has the radio (v169)
  if(countEnemyBombers()>=2) return;
  // Somebody has to make the call. With a capital ship on the field it is
  // theirs, and a wrecked radio room ends the answer.
  let anyCap=false, anyRadio=false;
  for(const o of enemies){
    if(!hasSubsystems(o) || o.dead || o.warp>0) continue;
    anyCap=true;
    if(subOK(o,'communication')) anyRadio=true;
  }
  if(anyCap && !anyRadio) return;
  sendCapBombers();
  // Whoever was called is the one that scrambles the screen.
  for(const a of allies){
    if(capResponseHost(a) && !a.noWings && subOK(a,'communication')){ sendInterceptors(a); break; }
  }
  capBomberLeft--;
  capBomberCd = CAP_BOMBER_DELAY;
}

function callAlly(id){
  if(!allyReady()) return false;
  // Gated here rather than in the menu: the key handler and any future
  // caller come through this function too.
  const cdef = ALLY_DEFS[id];
  if(!cdef || !allyFacOn(cdef.fac)) return false;
  // v239: and not a ship the era does not have. v238 filtered the menu
  // columns and the world's reservation but not this gate, and the Colossus
  // is drawn outside the columns on her own key - so she stood in an FS1
  // menu and answered the G key (Silvio: "Das Rufmenü zeigt ... die GTVA
  // Colossus"). The comment above says why the gate belongs here; I put the
  // filter everywhere except here.
  if(!eraAllows(cdef)) return false;
  // A fleet whose tab is shut does not answer, and with tabs only the tab
  // on show takes a key.
  if(cycleTabs() && cdef.fac!=='gtva' && (!callTabOpen(cdef.fac) || cdef.fac!==callTab)) return false;
  if(!allyAffordable(id)) return false;
  const a = mkAlly(id);
  if(!a) return false;
  initSubsystems(a);
  const cost = allyCost(id);
  score -= cost; a.callCost = cost;
  // F149: the support hint in the objective bar has done its job.
  if(typeof rufHintDone === 'function') rufHintDone();
  STATS.escortsCalled++;
  plogCall(a, cost);
  if(!a.colossus) assignStation(a);   // she has one station and it is the top
  allies.push(a);
  setCallMenu(false);
  // The enemy notices. First answer comes after a short delay rather than
  // on the same step, so the escort is at least through its jump in.
  capBomberCd = Math.max(capBomberCd, CAP_BOMBER_DELAY);
  return true;
}

// Escorts fire to the right. Their shots live in the same
// list as the player's, so they hit the same targets.
// Closest worthwhile target for a turret.
// Non-combatants: cargo containers, escape pods (both spawn as type
// container) and freighters. Freighters have no entry in WPN and never fire;
// should one ever get guns, it drops out of this rule on its own.
// Only the player may damage these. Allied weapons never pick them as a
// target and allied fire passes through them.
// F210: the mission's order on a ship (destroy, disable, protect ...),
// kept per id in EV_MARK by the mission loader.
function objMark(o){
  return (o && o.uid && typeof EV_MARK !== 'undefined' && EV_MARK) ? (EV_MARK[o.uid] || null) : null;
}
// F210: marked to disable and her engines still run - our ships may work
// her engines (the capture lock still holds her hull).
function disableOpen(o){
  return objMark(o) === 'disable' && typeof subOK === 'function' && (subOK(o, 'engines') || !!disarmOpen(o));
}
// F215 (M11 First Strike: wingmen took the Taranis' engines and then left
// her guns alone, so without the player the mission stood still): an open
// order on another subsystem of a ship marked to disable (Disarm the
// Taranis) is work for our ships too, after her engines. Returns that
// subsystem's id or null.
function disarmOpen(o){
  if(!o || !o.uid || !o.subs || typeof MLOG === 'undefined' || !MLOG.objs) return null;
  for(const m of MLOG.objs){
    if(m.st !== 'open' || !m.sub) continue;
    if(String(m.zu||'').split('+').indexOf(o.uid) < 0) continue;
    const _w = String(m.sub).split('+');
    for(const s of o.subs) if(s.id !== 'engines' && _w.indexOf(s.id) >= 0 && !s.dead) return s.id;
  }
  return null;
}
function playerOnly(o){
  if(!o) return false;
  // Marked with a TAG it is fair game for our ships too (v170, M67).
  if(o.tagT > 0) return false;
  if(o.type==='container') return true;
  // F210 (Silvio 16.12.2026: "Es kommt doch auf den Auftrag an. Die Bast hat
  // den Destroy-Auftrag. Also sollen meine Fluegelmaenner darauf losgehen."):
  // a freighter the mission marks to destroy or disable is fair game for
  // our ships too, armed or not.
  const _mk = (typeof objMark === 'function') ? objMark(o) : null;
  if(_mk === 'destroy' || _mk === 'disable') return false;
  // v203: a freighter that fights back is fair game for the escorts too
  return o.type==='freighter' && !freighterArmed(o);
}

// F37 (v251): a ship the player may hit that still reads as neutral -
// pink, left out of the hostile targeting keys and without the red marks.
// In the FS1 strand a freighter is the enemy: the Bast (no guns) was pink
// and could not be picked with the hostile key (Silvio, v250).
function neutralLike(o){
  // F174 (M43): the unknown ships read neutral until the cover is blown.
  if(typeof waveCoverNeutral !== 'undefined' && waveCoverNeutral && coverHolds() &&
     enemies.indexOf(o) >= 0) return true;
  if(!playerOnly(o)) return false;
  return !(o.type === 'freighter' && typeof currentEra !== 'undefined' && currentEra === 'fs1');
}

// Ships the escorts leave alone because the mission wants them whole:
// scanned first, disabled, or boarded (the Faustus, the Arcadia). Before
// v162 only scan targets were spared, so escorts shot at ships that were
// only to be disabled and taken. noTarget also covers what is taken.
function escortSpares(o){
  // v202: a ship we have taken is ours - nobody of ours fires on her while
  // she jumps out (the Deimos, M38).
  // v253: spare - left alone until somebody fires on her (Shieldbreaker:
  // the player decides when the freighters run).
  // F210 (Silvio: "Bei einem Disable-Auftrag koennen sie genauso versuchen
  // es zu disablen"): a ship to be taken that the mission marks to disable
  // is fair game while her engines still run; the lock keeps her hull.
  return !!(o.noTarget || (o.captureLock && !disableOpen(o)) || o.captured || (o.disableTgt && !o.disableMet) ||
            (o.spare && !o.wasHit) ||
            (o.scanLock && !o.scanned) ||
            // F210: a freighter or transport with dead engines that is to be
            // taken is left alone by every ship of ours
            ((o.type==='freighter' || o.type==='transport') && typeof hasSubsystems === 'function' &&
             hasSubsystems(o) && !subOK(o, 'engines') && !!(o.captured || o.disableTgt || objMark(o) === 'disable') &&
             // F217 (M8): unless an order on her guns is still open (F215 disarmOpen) -
             // the Asmodeus 1 kept her guns and the mission waited for them forever
             !(objMark(o) === 'disable' && !o.captured && disarmOpen(o))));
}
// F214 (Silvio 17.12.2026, M4: "GTT Intelligence feuert auf Rasputin und den
// feindlichen Omega-Transporter ... macht trotzdem keinen Sinn"): the turrets
// of our ships cannot aim at an engine, so a ship that is to be taken or only
// disabled is no target for them at all - nor is anything the escorts spare.
function gunsSpare(o){
  return !!(escortSpares(o) || playerOnly(o) || o.captureLock || o.disableTgt || objMark(o) === 'disable');
}
function nearestEnemy(x, y){
  let best=null, bd=Infinity;
  for(const o of enemies){
    if(o.dead || o.warp>0 || o.type==='asteroid') continue;
    if(o.hidden) continue;          // F174 (M44): in the EMP field, on no sensor
    // Eine unverwundbare Station ist Kulisse: auf sie zu halten sieht aus
    // wie ein Fehler und haelt die Geschuetze von echten Zielen ab.
    // F66 (v258): except a shield that is there to be seen flaring.
    if(o.invuln && !o.shieldShow) continue;
    // Fracht, die gescannt oder abgeholt werden soll, ist kein Ziel -
    // sonst raeumen die eigenen Verbuendeten den Auftrag weg.
    if(escortSpares(o) || playerOnly(o)) continue;
    const d=(o.x-x)**2 + (o.y-y)**2;
    if(d<bd){ bd=d; best=o; }
  }
  return best;
}

function allyFire(a){
  hullTraitsOnce(a);
  // F59 (v258): a ship of ours with dead weapons (the captured Taranis)
  // fires nothing at all, flak included.
  if(a.noFire) return;
  // The flak gun is its own gun on its own clock, not one of the barrels
  // taking a turn, so it fires whether or not the main guns have a target.
  flakFire(a, true);
  if(!subOK(a,'weapons')) return;
  const aScat = subOK(a,'sensors') ? 1 : 4;
  const cfg = WPN[a.type] || WPN.cruiser;
  const pts = entMounts(a,'primary');
  // Silvio 17.12.2026 (M9: "Die Theta-Frachter haben doch auch Geschuetze"):
  // ours that came in by the mission's own unit line (freighters, transports)
  // never had their guns set up and so never fired.
  if(pts && pts.length && !a.gunT && (a.type !== 'freighter' || freighterArmed(a))) initWeapons(a);
  if(!pts || !pts.length || !a.gunT) return;
  for(let i=0;i<pts.length && i<a.gunT.length;i++){
    if(--a.gunT[i] <= 0){
      // Each mount carries its own gun (57_turrets.js) at its own beat.
      const g0 = capGun(a, i);
      // F202 (GRUNDREGELN 4): the weapon's sheet record (57x_guns.js).
      const g = gunShot(g0), _gz = gunZ(g0);
      a.gunT[i] = gunWait(g0, (rndR(cfg.rate) * g.rate * corneredMult(a))|0);
      // A bomb on its way in comes first (point defence).
      const tg = ((_gz === 'A' || _gz === 'K') ? pdTarget(a, pts[i], true) : null) || gunTarget(a, _gz, pts[i], gunRange(g0));
      if(!tg) continue;                 // kein Ziel, kein Schuss
      // v201: the escorts' turrets too only fire into the half they face,
      // and turn to their target
      const _am = mountsFor(a.img), _ad = _am && _am.primary ? _am.primary[i] : null;
      if(_ad && _ad.n3 && typeof mountCanAim === 'function' && !mountCanAim(a, _ad, pts[i].x, pts[i].y, tg.x, tg.y)){
        a.gunT[i] = 12 + (Math.random()*18|0); continue;
      }
      if(_ad && typeof f3dAim === 'function') f3dAim(a, _ad.ti, tg.x, tg.y);
      // Aimed where the target will be, not where it is (M35, v159).
      // Turrets cover the full circle.
      // v263 (F82): from where the turret is seen, aimed from there.
      const _sp = capSeenPt(a, pts[i].x, pts[i].y, _ad);
      const ang = leadAngle(_sp.x, _sp.y, tg, pSpd(g.aspd)*TEMPO_K)
                + (Math.random()-0.5)*0.06*aScat*g.scat;
      sndCapShot(pts[i].x, pts[i].y, g.snd, !!g.big);   // F42
      capGunShot(a, _sp.x, _sp.y, ang, g, true, false,
                 (_ad && typeof mountHid === 'function' && mountHid(a, _ad)) ? a : null, _ad);
    }
  }
}

function updateAllies(){
  if(allyCd>0) allyCd--;
  for(let i=allies.length-1;i>=0;i--){
    const a = allies[i];
    // An ally that is due to go over cannot die first. Enemy fire on
    // allies does not pass through damageEnemy(), so the lock that sits
    // there never reached them.
    if(a.defectLock){
      const dfl = a.maxHp * DISABLE_HULL_FLOOR;
      if(a.hp < dfl) a.hp = dfl;
    }
    // Held above a sliver while the mission needs her (noKill, v169).
    if(a.keepAlive && a.hp < a.maxHp*0.05) a.hp = a.maxHp*0.05;
    // FS1 round 6 (M26): untouchable, but no scenery - she keeps the hull she
    // came with until 'freigeben' (damageEnemy() does the same for theirs).
    if(a.unhurt){ if(a._uhp == null) a._uhp = a.hp; else if(a.hp < a._uhp) a.hp = a._uhp; }
    // F174 (M40): 'beschossen' for one of ours too. Enemy fire on allies
    // never passes through damageEnemy(), where EV_HIT is set, so a hit is
    // read off her hull here - the science cruisers lose their drive with
    // the first shot that lands (Silvio, 4.12.2026).
    if(a.uid && a._hpSeen != null && a.hp < a._hpSeen) EV_HIT[a.uid] = true;
    a._hpSeen = a.hp;
    // In her death roll: adrift, nothing else (v183).
    if(a.rollT!=null){ a.hp = 1; continue; }
    if(a.hp<=0 && !a.dead && startDeathRoll(a)){
      // v199 (Silvio, M69): a protected ship in her death roll is lost
      // already. Counted now, so the mission clock running out during the
      // roll can no longer call her 'jumped out'.
      if(a.guard && !a.protCounted){ a.protCounted = true; protLost++; guardLost = true; }
      continue;
    }
    if(a.hp<=0 && !a.dead){
      a.dead = true;
      triggerExpl(a.x, a.y, a.type, a.faction==='vasudan' ? 'vasudan' : 'terran', a);
      allies.splice(i,1);
      plogAllyLost(a);
      if(a.guard){ plogLoss('protected ship lost', a);
        if(!a.protCounted) protLost++;
        guardLost = true; guardGone = true; score = Math.max(0, score-GUARD_PENALTY);
        // The Orff coming through decides whether the Vasudan ace shows up
        // in the wave after this one.
        if(FS1_MODE && wave===1) CAMP.orffOk = false; }
      // Losing a wing member must not lock out the next escort call.
      else if(!a.small) allyCd = 240;   // roughly two seconds of lockout
      continue;
    }
    if(a.warp>0){
      a.warp--;
      // Out of the vortex inside the field, where the flight model keeps it.
      if(a.warp<=0 && a.small){ const b = shipBound(a);
        a.x = Math.max(WX0+b, Math.min(WX1-b, a.x)); a.y = Math.max(WY0+b, Math.min(WY1-b, a.y)); }
      if(a.small){ const wp=poseFor(a.head,a.flip); a.ang=wp.ang; a.flip=wp.flip; }
      continue;
    }

    // Once the wave is over the escort jumps out in good order
    // instead of simply vanishing.
    // A gun platform has no jump drive. It stays until the field goes
    // dark and the next wave clears it away.
    if(waveOver && !a.warpOut && !a.platform && !a.stay){ a.warpOut = a.warpMax; a.warpX = a.x; a.warpY = a.y; }
    if(a.warpOut > 0){
      capTurnSettle(a);     // not half way round into her own vortex
      a.warpOut--;
      // Jumped out: she left. Without this 'vernichtet' read her as
      // destroyed the moment she was gone.
      if(a.warpOut <= 0){ if(a.uid) EV_LEFT[a.uid] = true;
                          // F134: say in the log who jumped out. F136: a
                          // ship that jumped out inside a node is already
                          // in the log by name, so it is not said twice.
                          if(typeof plogEvent === 'function' && !a.jumpLogged) plogEvent(plogName(a)+' jumped out', 'good');
                          if(a.guard) guardGone = true; allies.splice(i,1); }
      continue;                       // no firing while jumping out
    }

    // F130 (M24): a pod coming out of a hangar flies her bay path outwards.
    // Checked before landOn (F142, M28): a pod that launches out of one ship
    // and lands in another has both, and the launch comes first.
    if(a.launchFrom){ podLaunch(a); continue; }
    // F89 (v268): an escape pod on its way into a hangar flies itself.
    // F142 (M28): her hangar may not be in the field yet - the Hope only
    // warps in once the last pod is away. Until she is there (and out of
    // her own vortex) the pod simply keeps crossing; podLandAim turns her
    // onto the approach the moment she can see it.
    if(a.landOn){
      const lt = podHangar(a);
      if(lt){
        if(!a.landAimed) podLandAim(a, lt);
        if(podFly(a)) allies.splice(i,1);
        continue;
      }
    }
    // v275 (F89): a repair drone flies its own job (64_repair.js).
    if(a.drone){ if(droneTick(a)) allies.splice(i,1); continue; }
    // F202 (GRUNDREGELN 5): every ship flies by her order (32_orders.js).
    if(a.warp > 0 && !a._ord && ORD_TYPES[a.type]) ordInit(a);   // F209
    if(ordFlies(a)){ ordAlly(a); if(a.dead) allies.splice(i,1); continue; }
    if(a.small){
      // F163: inside the node she is gone, the same jump the escorts make
      // (F136). She flew here on the pseudo waypoint nodeRunPoint gives her.
      if(!a.warpOut && !a.guard && !a.drone && typeof nodeJumpPending === 'function' &&
         nodeJumpPending() && !liveThreatCount() && typeof jnAt === 'function' &&
         jnAt(a.x, a.y, playerJumpNode, JN_IN)){
        a.warpMax = a.warpMax > 1 ? a.warpMax : 70;
        a.warpOut = a.warpMax; a.warpX = a.x; a.warpY = a.y;
        continue;
      }
      // Same flight model as the enemy small craft.
      const tg = flySmall(a);
      // In disguise our wingmen fly along and keep their guns quiet (M78).
      if(a.disguised && coverHolds()) continue;
      if(--a.fT<=0) smallFire(a, tg);
      turretTick(a, false);
      // F164: secCfg is the wing's own loadout where a mission gave it one.
      fireSecondaries(a, a.secCfg || WPN[a.type]);
      continue;
    }
    // Her deadline runs whatever happens. A ship of that class does not
    // loiter in a skirmish, and left standing she would simply erase the
    // rest of the campaign.
    if(a.colossus && a.lifeT>0 && --a.lifeT<=0 && !a.warpOut){
      a.warpOut=a.warpMax; a.warpX=a.x; a.warpY=a.y;
    }
    if(a.transit && subOK(a,'engines')){
      // F160: once she has opened her vortex inside a node her place stands
      // still and only the picture drives into it (F136). A ship that runs
      // out at the field edge keeps her old behaviour - she is leaving the
      // field anyway, and every accepted mission with a timed crossing was
      // judged with it.
      if(!a.nodeStop) a.x += a.transitV;
      // transitV is negative on a crossing to the left.
      const _there = (a.transitV >= 0) ? (a.x >= a.transitEnd) : (a.x <= a.transitEnd);
      // F160 (M32): a capital ship bound for a jump node jumps out inside
      // it, the same way the small escorts do (F136, M26). Before this only
      // ships that cross at a speed could reach a node - tickCrossGuards
      // skips anyone without a crossing, and a ship on a clock has none - so
      // the Bastion drove straight past her node and left at the field edge.
      // The node is read at her own height: a timed crossing moves her in x
      // alone, so a mission puts the node on her line.
      // What has to land in the node is the vortex, not her hull: it opens
      // a long way ahead of her bow (fsOutLead - about a thousand units on an
      // Orion), so she jumps while she is still short of the node and her
      // run-up carries her into it. Judged by her hull instead, her tunnel
      // sat behind the node (Silvio, 1.12.2026: "Die Galatea warpt auch zu
      // spaet, sodass ihr Warptunnel hinter dem Jumppoint und nicht darin,
      // wie es sein sollte, liegt."). Measured against the node's middle, so
      // the vortex sits in it rather than on its rim.
      let _inNode = false;
      if(a.toNode && typeof jnById === 'function'){
        const _n = jnById(a.toNode);
        if(_n){
          const _lead = (typeof fsOutLead === 'function') ? fsOutLead(a) : 0;
          const _vx = a.x + (a.transitV < 0 ? -_lead : _lead);
          _inNode = (a.transitV < 0) ? (_vx <= _n.x*FIELD_K) : (_vx >= _n.x*FIELD_K);
        }
      }
      if((_there || _inNode) && !a.warpOut){
        if(_inNode) a.nodeStop = true;
        a.warpOut = a.warpMax; a.warpX = a.x; a.warpY = a.y;
        // She has left, as far as the mission's events are concerned.
        if(a.uid) EV_LEFT[a.uid] = true;
        // F134: the log names her, not just the fact that someone is through
        if(typeof plogEvent === 'function')
          plogEvent(plogName(a) + (_inNode ? ' is through the ' + _n_label(a.toNode)
                                           : ' is through'), 'good');
        // The job is done the moment she engages her drive. The belt stops
        // feeding rocks at her while she is on her way out.
        if(a.guard){
          guardGone = true;
          // And she counts as one who got through. A guard that crosses on
          // a clock (crossSecs) leaves this way, while the ones that cross
          // at a speed are counted in tickCrossGuards - so her escape was
          // worth nothing: in M9 the Aten came through, protSaved stayed 0,
          // and with both Bast lost the banner read OBJECTIVE FAILED
          // instead of PARTIAL SUCCESS, and the "X OF Y" never had her in
          // either number (Silvio, v219). protCounted is the same flag the
          // loss side uses, so she cannot be counted twice or both ways.
          if(!a.protCounted){ a.protCounted = true; protSaved++; }
        }
      }
    }
    // v211: warships and freighters on their lanes (capLane), the rest stands
    if(CAP_VEL_TYPE[a.type] || CAP_VEL[String(a.img||'').replace(/^ntf/,'')]) capLane(a, 1);
    else a.vy = 0;
    a.y = Math.max(a.minY, Math.min(a.maxY, a.y));
    allyFire(a);
    updateBeams(a);
    // Destroyers put wings into the fight of their own accord.
    // noWings: the mission hands out the allied fighters itself - no
    // launches and no interceptor scramble from this ship.
    if(a.type==='destroyer' && !a.noWings){
      if(a.wingCd==null) a.wingCd = 120;
      if(a.wingCd>0) a.wingCd--;
      else if(countAllySmall() < ALLY_WING_MAX*ALLY_WING_SIZE && subOK(a,'communication')){
        launchAllyWing(a); a.wingCd = ALLY_WING_CD;
      }
    }
  }
  updateCapResponse();
  updateBossCalls();
  updateVasudan();
  updateItems();
  if(ticketFlash>0) ticketFlash--;
}

// A capital ship with a deadline. It fights normally until the clock runs
// out, then jumps out and is gone. Letting one go costs score and nothing
// else: tying a life to a timer would punish the player for being pinned
// down by fighters at the wrong moment.
// Losing a capital ship that was almost dead has to hurt more than a few
// asteroids can repair. A cruiser is worth 400 on the kill, so 1000 lost
// is a clear net loss rather than an inconvenience.
const FLEE_PENALTY = {cruiser:1000, corvette:2000, destroyer:4000, boss:8000};
function fleePenalty(e){
  if(e && e.fleeFree) return 0;      // an escape the mission intends
  return (e && FLEE_PENALTY[e.type]) || 1000;
}

// How long a ship keeps station once its guns are gone, before it gives up
// and jumps. Bigger ships are slower to decide and cost more when they go.
// Der Boss stand hier mit 35 Sekunden drin. Damit konnte eine Sathanas
// verschwinden, weil Streufeuer nebenbei ihr Geschuetzleitsystem erwischt
// hatte - aus Sicht des Spielers verschwand sie mit halb vollem Balken,
// und das war keine Entscheidung, sondern ein Unfall. Ein Boss ist der
// Hoehepunkt des Durchgangs und bleibt jetzt, bis er zerstoert ist.
const DISARM_FLEE = {cruiser:12, corvette:18, destroyer:25};
// Weapons gone means the ship has no reason left to stay. The clock only
// starts once, and an existing deadline is never overwritten: a Runner
// wave ship keeps the shorter of the two.
function checkDisarmFlee(e){
  // F202 (GRUNDREGELN 5 and 7): only her order moves a ship; losing her
  // weapons silences her guns and nothing more.
  return;
  // noFlee is set on the target of a disable job. Fleeing when disarmed is
  // right for a warship that has lost its guns; it is wrong when losing
  // the guns is half of what the player was asked to do.
  if(!e.subs || e.fleeT>0 || e.warpOut>0 || e.disarmed || e.noFlee) return;
  if(subOK(e,'weapons')) return;
  e.disarmed = true;
  if(e.type==='boss'){
    // Ohne Fluchtuhr waere die Entwaffnung eines Bosses unsichtbar: er
    // hoert einfach auf zu schiessen. Die Meldung macht aus einem
    // Nebeneffekt eine sichtbare Leistung.
    notice('BOSS DISARMED', 'good');
    return;
  }
  e.fleeT = (DISARM_FLEE[e.type]||15)*TICK_HZ;
}

function runFlee(e, i){
  checkDisarmFlee(e);
  if(e.warpOut>0){
    capTurnSettle(e);       // not half way round into her own vortex
    e.warpOut--;
    if(e.warpOut<=0){
      // Withdrawn by the mission ('abzug'): not an escape.
      if(e.withdrawn){ enemies.splice(i,1); return true; }
      plogLoss('jumped out', e);
      score = Math.max(0, score-fleePenalty(e));
      fleeEscaped++;
      if(e.iceni) icenEscapes++;      // she will be back, and heavier
      enemies.splice(i,1);
    }
    return true;                    // no firing while jumping out
  }
  // F89: where her clock started, so the corners can count it down
  if(e.fleeT>0 && !(e.fleeT0>=e.fleeT)) e.fleeT0 = e.fleeT;
  if(e.fleeT>0){
    // With the jump drive gone the clock keeps running and buys nothing.
    if(!subOK(e,'navigation')) return false;
    e.fleeT--;
    if(e.fleeT<=0){
      if(e.uid) EV_FLED[e.uid] = true;     // she jumps on her deadline
      e.warpMax = e.warpMax > 1 ? e.warpMax : 160;
      e.warpOut = e.warpMax;
      e.warpX = e.x; e.warpY = e.y;
    }
  }
  return false;
}

// Every capital ship still counting down. Two can run at once, and one
// notice drawn over another is worse than none.
function fleeingEnemies(){
  const out=[];
  for(const e of enemies) if(e.fleeT>0 && !e.dead && !(e.warp>0)) out.push(e);
  out.sort(function(a,b){ return a.fleeT-b.fleeT; });   // most urgent on top
  return out;
}
function fleeingEnemy(){
  const l=fleeingEnemies();
  return l.length ? l[0] : null;
}

// Safety net: enemies killed by escort beams are not
// are not picked up by the projectile loops.
function reapEnemies(){
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(e.rollT!=null) continue;
    if(e.hp<=0 && !e.dead && !e.rolled && startDeathRoll(e)) continue;
    if(e.hp<=0 && !e.dead){
      e.dead = true; payShieldPts(e); statKill(e.type); plogKill(e);
      maybeDropTicket(e);
      triggerExpl(e.x, e.y, e.type, e.faction||'ntf', e);
      if(e.type==='boss'){ bossAlive=false; bossSlain=true; }
      enemies.splice(i,1);
    }
  }
}

// ── ASTEROID IMPACTS ─────────────────────────────────────────
// A rock is neither friend nor foe, it is terrain in motion. It damages
// whatever it touches on every side and breaks apart doing so, which is
// why it needs no grace window: one impact, one payment, gone.
// The damage is a share of the target's own hull rather than a flat
// figure. That keeps a collision survivable for a fighter, as it is in
// FreeSpace, while a steady stream still wears a capital ship down.
const AST_SC_MIN = 0.35, AST_SC_MAX = 0.65;    // as rolled in mkEnemy
// Radius of a rock per unit of its scale, for drawing, hits and rams alike.
// Silvio 17.12.2026: "etwas arg klein. Doppelt so gross?" - was 16.
const AST_R = 32;
const AST_PCT_MIN = 0.035, AST_PCT_MAX = 0.075;

function astRamDmg(a, maxHp){
  const t = Math.max(0, Math.min(1, (a.sc-AST_SC_MIN)/(AST_SC_MAX-AST_SC_MIN)));
  return Math.max(1, Math.round((maxHp||100)*(AST_PCT_MIN+(AST_PCT_MAX-AST_PCT_MIN)*t)));
}

function astBreaks(a){
  spawnFireball(a.x, a.y, 52*a.sc+14, 26);
  spawnDebris(a.x, a.y, 10, 190,175,150, 120,100,80, false);
}

// F104 (v291): the rock as a shot for the hull tests, one object reused
const AST_PROBE = {x:0, y:0, w:0, h:0, vx:0, vy:0};
function astProbe(a, r){
  AST_PROBE.x = a.x; AST_PROBE.y = a.y; AST_PROBE.w = AST_PROBE.h = r*2;
  AST_PROBE.vx = a.vx; AST_PROBE.vy = a.vy;
  return AST_PROBE;
}
function updateAsteroidImpacts(){
  let pb = null;      // F104 (v291): the player's box once per step, not per rock
  for(let i=enemies.length-1;i>=0;i--){
    const a = enemies[i];
    if(a.type!=='asteroid' || a.dead) continue;
    const r = AST_R*a.sc;
    // F104 (v291): one probe for all rocks, filled only when a box is touched
    let struck = false;

    if(GS==='playing' && player.hp>0){
      if(!pb) pb = pBox();
      if(overlap(a.x-r,a.y-r,r*2,r*2,pb[0],pb[1],pb[2],pb[3]) && bulletOnPlayer(astProbe(a, r))){
        pb = null;    // she may be thrown back (playerDie)
        const d = astRamDmg(a, player.maxHp);
        plogSrc('rock');
        if(player.sh>0){
          const abs = Math.min(player.sh, d);
          player.sh -= abs; player.shDelay = 90; player.shHit = SH_FLASH;
          shieldHit(a.x, a.y);
          if(d>abs){ player.hp -= d-abs; hullHit(a.x, a.y); }
        } else { player.hp -= d; hullHit(a.x, a.y); }
        struck = true;
        if(player.hp<=0) playerDie();
      }
    }
    if(!struck) for(const t of allies){
      if(t.dead || t.warp>0 || t.warpOut>0) continue;
      const tb = eBox(t);
      if(overlap(a.x-r,a.y-r,r*2,r*2,tb[0],tb[1],tb[2],tb[3]) && bulletOnHull(t, astProbe(a, r))){
        t.hp -= astRamDmg(a, t.maxHp); hullHit(a.x, a.y);
        struck = true; break;
      }
    }
    if(!struck) for(const t of enemies){
      if(t===a || t.type==='asteroid' || t.dead || t.warp>0) continue;
      const tb = eBox(t);
      if(overlap(a.x-r,a.y-r,r*2,r*2,tb[0],tb[1],tb[2],tb[3]) && bulletOnHull(t, astProbe(a, r))){
        damageEnemy(t, astRamDmg(a, t.maxHp), a.x, a.y, false, 'bolt');
        struck = true; break;
      }
    }
    if(struck){ astBreaks(a); enemies.splice(i,1); }
  }
}

// ── WRECKAGE ─────────────────────────────────────────────────
// Debris is not rock. Every piece is a real cut out of the hull it came
// from, drawn from the parent sprite with a source rectangle, so no new
// artwork is needed and a Shivan wreck still looks Shivan.
// Pieces live in their own list, never in enemies: a wave ends on
// !spawnQ.length && !enemies.length, and wreckage must not hold that up.
// A modifier is a condition laid over an existing archetype, not a new
// wave. Eleven blueprints times five states is what keeps the second
// cycle from being the first one again with bigger numbers.
const MOD_NONE = '';
const MOD_LIST = ['nebula','wreckfield','emp','ambush','astfield'];
const MOD_LABEL = {nebula:'NEBULA', wreckfield:'DEBRIS FIELD',
                   emp:'EMP STORM', ambush:'AMBUSH',
                   astfield:'ASTEROID FIELD'};
const MOD_FIRST_WAVE = 6;      // nothing before this, the player needs a base
const MOD_CHANCE = 0.45;
// Not every cloud is the same cloud. A tint is drawn with the modifier so
// two nebula waves in one run do not look like the same place twice.
const NEB_TINTS = [
  {core:'38,52,78',  edge:'26,38,62',  bank:'74,96,140'},   // blue grey
  {core:'62,40,72',  edge:'44,26,54',  bank:'126,84,146'},  // violet
  {core:'70,52,34',  edge:'50,36,22',  bank:'150,112,66'},  // ochre
  {core:'30,62,58',  edge:'19,44,42',  bank:'70,140,128'},  // green teal
  {core:'74,38,38',  edge:'52,24,24',  bank:'150,76,72'},   // rust
  {core:'44,44,52',  edge:'30,30,38',  bank:'104,104,120'}  // ash
];
let nebTint = NEB_TINTS[0];
let waveMod = MOD_NONE, lastMod = MOD_NONE;
let empOut = 0, empNext = 0;   // blackout left, and ticks to the next one
const EMP_WARN = 150;          // 1.5 s Lichtbogen, bevor die Sensoren gehen
let empWarn = 0;
// Jeder Bogen hat seine eigene Lebensdauer. Vorher haben alle an einer
// gemeinsamen Uhr (fc/6) gehangen und im Gleichtakt gewechselt, was den
// statischen Eindruck gemacht hat.
let empBolts = [];

function rollWaveMod(n){
  if(n < MOD_FIRST_WAVE) return MOD_NONE;
  if(Math.random() >= MOD_CHANCE) return MOD_NONE;
  // Never the same one twice running, or it reads as a permanent rule.
  const pool = MOD_LIST.filter(function(m){ return m!==lastMod; });
  return pool[(Math.random()*pool.length)|0];
}

// An EMP storm no longer happens in clear space: it is a nebula
// phenomenon, so the emp modifier brings the haze with it. Everything
// that used to ask for the nebula by name asks this instead.
function nebulaOn(){ return waveMod==='nebula' || waveMod==='emp'; }

// Sight and lock range. The nebula is the reason this is a function.
function fireRange(){ return nebulaOn() ? 240*TEMPO_K : EFIRE_RANGE; }   // v209: TEMPO_K

let debris = [];
const DEBRIS_MAX = 90;           // broken capital ships leave a lot (v183)
const DEBRIS_HP  = 70;                      // metal, not stone
const DEB_PCT_MIN = 0.025, DEB_PCT_MAX = 0.08;
const DEB_SMALL_PX = 30;                    // below this a piece stops splitting

// Normally small craft arrive at the right edge. Under an ambush a share
// of them tears a hole well inside the field instead, which the
// Reference Bible describes: a subspace hole opens in front of the pilot
// and ships come out of it. The vortex animation already covers it.
function ambushX(){
  if(waveMod==='ambush' && Math.random()<0.40) return MW*(0.30+Math.random()*0.28);
  return MW-10;
}

// ── SUBSPACE BOMB RAIDS ───────────────────────────────────────
// Vortices open in empty space and ordnance comes out of them with no ship
// attached. The reference material has it that bombs cannot carry a
// subspace drive of their own, only ships can. That rule is dropped here
// on purpose and on the owner's call, and both sides can do it.
let BOMB_PORTALS = [];
let bombRaidLeft = 0, bombRaidCd = 0;
const BOMB_RAID_MAX = 2;            // hoechstens zwei Angriffe je Welle
const BOMB_RAID_FIRST_WAVE = 3;     // die ersten zwei Wellen bleiben sauber
const BOMB_RAID_FIRST = 400;        // fruehester Angriff, in Schritten
const BOMB_RAID_JIT = 500;
const BOMB_RAID_GAP = 700, BOMB_RAID_GAP_JIT = 700;
// Waren 120 Schritte, bei Auswurf nach 60 % also nur 0.72 s Vorlauf - eher
// Blitzlicht als Warnung. 300 bei 65 % ergibt 1.95 s offenes Loch, bevor
// die erste Bombe kommt, und gut eine Sekunde zum Schliessen danach.
const PORTAL_LIFE = 300;
const PORTAL_BOMBS = 2;             // je Loch
const PORTAL_MIN = 2, PORTAL_MAX = 3;
const PORTAL_X_MIN = 0.55, PORTAL_X_MAX = 0.75;
const PORTAL_STAGGER = 22;          // Versatz zwischen zwei Loechern

function launchBombRaid(){
  const holes = PORTAL_MIN + ((Math.random()*(PORTAL_MAX-PORTAL_MIN+1))|0);
  for(let i=0;i<holes;i++){
    BOMB_PORTALS.push({
      x: MW*(PORTAL_X_MIN+Math.random()*(PORTAL_X_MAX-PORTAL_X_MIN)),
      y: HUD_H+50+Math.random()*(MH-HUD_H-100),
      // Versetzt, damit die Salve rollt statt als eine Wand anzukommen,
      // die man entweder ganz raeumt oder gar nicht.
      t: -i*PORTAL_STAGGER, max: PORTAL_LIFE, fired:false
    });
  }
  bombRaidLeft--;
  bombRaidCd = BOMB_RAID_GAP + ((Math.random()*BOMB_RAID_GAP_JIT)|0);
}

// Gleiche Werte wie eine abgefeuerte Bombe: 26 Schaden, 1 Trefferpunkt,
// also mit einem Schuss zu raeumen, und langsam genug zum Ausweichen.
function portalBomb(x, y, ang, tgt){
  eBullets.push({
    x:x, y:y,
    vx:Math.cos(ang)*pSpd(1.7)*TEMPO_K, vy:Math.sin(ang)*pSpd(1.7)*TEMPO_K,      // v212: pSpd
    w:15, h:15, big:false, faction:currentFaction,
    kind:'bomb', dmg:tgt ? SSB_DMG : 26, hom:true, turn:tgt ? 0.02 : 0.013, spd:pSpd(1.7)*TEMPO_K,
    life:tgt ? 900 : 560, hp:1, tgt:tgt||null
  });
}
// ── SETEKH (v169) ───────────────────────────────────────────
// While a jammer of ours lives the Shivans call no reinforcements; they
// send subspace bombs at her instead. Each comes out of a small vortex
// far from her (Silvio: not right beside her) - at least SSB_MIN_D away,
// mostly at the edge of the field - which shows a good second before the
// bomb is through, and the bomb then has several seconds to fly.
const SSB_MIN_D = 350;
const SSB_GAP = [420, 650];      // steps between two volleys
const SSB_DMG = 160;             // one bomb is a real dent in an AWACS
let ssbOn = false, ssbCd = 0;
function jammerAlive(){
  // Jamming from the moment she comes out of her jump in.
  for(const a of allies) if(a.jammer && !a.dead && !(a.warpOut>0)) return a;
  return null;
}
function ssbSpot(j){
  for(let k=0;k<30;k++){
    let x, y;
    const side = Math.random();
    if(side < 0.5){ x = MW - 30 - Math.random()*90;  y = HUD_H + 40 + Math.random()*(MH-HUD_H-80); }
    else if(side < 0.75){ x = MW*0.35 + Math.random()*MW*0.6; y = HUD_H + 40 + Math.random()*40; }
    else { x = MW*0.35 + Math.random()*MW*0.6; y = MH - 40 - Math.random()*40; }
    if(Math.hypot(x-j.x, y-j.y) >= SSB_MIN_D) return {x:x, y:y};
  }
  return {x: MW-40, y: (j.y < MH/2) ? MH-60 : HUD_H+60};
}
function tickSetekhBombs(){
  if(!ssbOn || waveOver || inJump()) return;
  const j = jammerAlive(); if(!j) return;
  if(--ssbCd > 0) return;
  ssbCd = SSB_GAP[0] + ((Math.random()*(SSB_GAP[1]-SSB_GAP[0]))|0);
  const n = 1 + (Math.random() < 0.45 ? 1 : 0);
  for(let i=0;i<n;i++){
    const s = ssbSpot(j);
    BOMB_PORTALS.push({x:s.x, y:s.y, t:-i*PORTAL_STAGGER*3, max:PORTAL_LIFE, fired:false, tgt:j, n:1});
  }
}

function updateBombPortals(){
  tickSetekhBombs();
  // Kein Angriff waehrend des Uebergangs und nicht im Raeumtakt: eine
  // uebrige Bombe wuerde dem Spieler durch den Sprung folgen.
  if(bombRaidLeft>0 && !waveOver && !inJump()){
    if(--bombRaidCd<=0) launchBombRaid();
  }
  for(let i=BOMB_PORTALS.length-1;i>=0;i--){
    const p=BOMB_PORTALS[i];
    p.t++;
    if(p.t<0) continue;
    // Die Last kommt durch, wenn das Loch am weitesten offen ist, nicht
    // waehrend es sich noch oeffnet.
    if(!p.fired && p.t>=p.max*0.65){
      p.fired=true;
      if(p.tgt){
        // A Setekh volley: one bomb, straight at her.
        if(!p.tgt.dead) portalBomb(p.x, p.y, Math.atan2(p.tgt.y-p.y, p.tgt.x-p.x), p.tgt);
      } else
      for(let b=0;b<PORTAL_BOMBS;b++){
        const ang = Math.atan2(player.y-p.y, player.x-p.x)
                  + (b-(PORTAL_BOMBS-1)/2)*0.22;
        portalBomb(p.x, p.y, ang);
      }
    }
    if(p.t>=p.max) BOMB_PORTALS.splice(i,1);
  }
}

// Dasselbe Frame-Blatt und dieselbe Auf/Halte/Zu-Kurve wie beim Wirbel
// eines Schiffs, auf etwa halber Groesse: was durchkommt ist Munition,
// kein Rumpf.
function drawBombPortals(){
  if(!BOMB_PORTALS.length) return;
  if(!WARP_IMG || !WARP_IMG.complete || !WARP_IMG.naturalWidth) return;
  for(const p of BOMB_PORTALS){
    if(p.t<0) continue;
    const el=p.t, mW=p.max, p1=mW*0.40, p2=mW*0.60;
    let wS, wA;
    if(el<p1){ const t1=el/p1; wS=0.05+0.95*t1; wA=t1; }
    else if(el<p2){ wS=1.0; wA=1.0; }
    else { const t3=(el-p2)/(mW-p2); wS=1.0-t3*0.85; wA=Math.max(0,1.0-t3); }
    let wF=Math.floor(el/mW*WARP_FRAMES);
    if(wF<0) wF=0; if(wF>WARP_FRAMES-1) wF=WARP_FRAMES-1;
    const WS=70;
    ctx.save();
    ctx.globalAlpha=wA;
    ctx.translate(p.x|0,p.y|0);
    ctx.scale(wS,wS);
    drawWarpFrame(warpSeed(p), WS, false);
    ctx.restore();
    ctx.globalAlpha=1;
  }
}
