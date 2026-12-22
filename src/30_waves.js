// ── ERAS ─────────────────────────────────────────────────────
// Which hulls exist, and which rules hold, depends on when the campaign is
// set. Kept out of ROLES on purpose: the packer reads that block and takes
// everything in quotes for a ship key, so it tolerates no structure of its
// own. These are plain arrays and the packer never looks at them.
// v237 (Silvio: "Im FS1-Block kommen auch nur FS1-Aera Schiffe vor. Die
// Sathanas und Hecate zum Beispiel existieren da noch gar nicht."). Checked
// against the original mission files: every hull listed here really does fly
// in that arc's missions, and the GTF Loki was the only one missing. ST:R
// adds the Seraphim, the Zeus and the GTF Angel, and has no Lucifer - she is
// destroyed at the end of FS1, so the str lists are NOT the fs1 ones plus
// extras.
const ERA_POOLS = {
  fs1: {
    ter_fighters:   ['fiapollo','fivalyrie','fiulysses','fiherc','filoki'],
    ter_bombers:    ['boathena','bomedusa','boursa'],
    ter_cruisers:   ['crfenris','crleviathan'],
    ter_destroyers: ['deorionright'],
    vas_fighters:   ['fianubis','fihorus','fiseth','fitoth'],
    vas_bombers:    ['boamun','boosiris'],
    vas_cruisers:   ['craten'],
    vas_destroyers: ['detyphon'],
    sh_fighters:    ['fibasilisk','fidragon','fimanticore','fiscorpion'],
    sh_bombers:     ['boshaitan','bonephilim'],
    sh_cruisers:    ['crcain','crlilith'],
    sh_super:       ['sdlucifer']
  },
  str: {
    ter_fighters:   ['fiapollo','fivalyrie','fiulysses','fiherc','filoki','fiangel'],
    ter_bombers:    ['boathena','bomedusa','boursa','bozeus'],
    ter_cruisers:   ['crfenris','crleviathan'],
    ter_destroyers: ['deorionright'],
    vas_fighters:   ['fianubis','fihorus','fiseth','fitoth'],
    vas_bombers:    ['boamun','boosiris'],
    vas_cruisers:   ['craten'],
    vas_destroyers: ['detyphon'],
    sh_fighters:    ['fibasilisk','fidragon','fimanticore','fiscorpion'],
    sh_bombers:     ['boshaitan','bonephilim','boseraphim'],
    sh_cruisers:    ['crcain','crlilith']
  }
};
// ROLES is keyed by faction and role (ntf_fighters, shivan_fighters,
// ally_ter_fighters, ...), ERA_POOLS by race and role. The two namings never
// met, which is why eraPool() sat unused since it was written. In FS1 and
// ST:R the Terran-marked enemy is the GTI rebellion flying Terran hulls, so
// the NTF pool maps onto the Terran one.
const ERA_POOL_FAC = {ntf: 'ter', shivan: 'sh', ally_ter: 'ter', ally_vas: 'vas',
                      player: 'ter', hol: 'vas'};

// noBeams: FS1 has no beam weapons at all, the Lucifer excepted. That
// needs no replacement weapon - capitalFire() already fires conventional
// rounds from the gun mounts, quite separately from the beams. Skipping
// initBeams leaves the turrets doing exactly what they did.
// shieldWave: shields reach the fleet with the prototypes from The Hammer
// and the Anvil. Before that wave the player and his escorts fly without.
const ERA_RULES = {
  // shivanShieldPen: share of a primary hit that a Shivan shield actually
  // loses. At 0.25 a gun needs four times its damage to bring the shield
  // down and nothing reaches the hull until it is gone. That is the FS1
  // picture: the fleet's guns are useless against them and missiles are
  // the answer. Lifted at shieldWave, when the fleet catches up.
  // avengerWave: ab hier wirken Primaerwaffen normal gegen shivanische
  // Schilde. Eine Welle vor den Schilden, weil das Kommandobriefing von
  // The Hammer and the Anvil die Avenger-Kanone auf allen terranischen und
  // vasudanischen Schiffen meldet, ausdruecklich als wirksam dagegen.
  fs1: {noBeams:true, shieldWave:9, avengerWave:8, shivanShieldPen:0.25},
  str: {noBeams:true, shieldWave:0},
  fs2: {noBeams:false, shieldWave:0}
};

// Which hulls keep their beams in an era that otherwise has none (Silvio,
// v237: "Beams existieren in FS1 nur auf der Lucifer. In STR nur auf der
// Hades."). Until v236 initBeams() asked for a per-ship flag keepBeams that
// NOTHING ever set, so the Lucifer would have flown an FS1 wave without her
// beams. The flag stays as an escape hatch for a single ship in a mission;
// the rule for a whole era is this list.
const ERA_BEAM_KEEP = {fs1: ['sdlucifer'], str: ['sdhades']};
function eraKeepsBeams(key){
  const l = ERA_BEAM_KEEP[currentEra];
  return !!(l && key && l.indexOf(key) >= 0);
}
let currentEra = 'fs2';        // the endless mode is FS2 and stays so
let waveFeud = false;          // hostile factions fighting each other
// v240: a written mission names its strand (era:'fs1') and, for FS1, the
// number of its original in the FS1 campaign (orig). The era rules and the
// FS1 weapon unlocks (F21) count in original missions, not in waves: the
// FS3 numbering shifts wherever an original is split in two. 0 = not an
// FS1 mission of the strand (endless mode, practice, tests).
let missionOrig = 0;
let missionNoCapAnswer = false;  // FS2 round 1: no automatic bomber answer to a capital ship
let missionAllyFleet = null;   // FS2 round 1: the hulls our wings may fly (mission field allyFleet)
function eraWave(){ return missionOrig || wave; }
// v240: the race the player's own wingmen and charges belong to. In the
// FS1 strand the Vasudans are the enemy and the player flies with the
// Terrans; elsewhere a Hammer of Light mission puts him among Vasudans.
function allyRace(){
  // F173: STR is flown on the Terran side as well.
  if((currentEra === 'fs1' || currentEra === 'str') && missionOrig) return 'terran';
  return (currentFaction === 'hol') ? 'vasudan' : 'terran';
}

function eraRule(k){
  const r = ERA_RULES[currentEra];
  return r ? r[k] : undefined;
}
function eraPool(name){
  const p = ERA_POOLS[currentEra];
  return (p && p[name]) ? p[name] : null;
}
// F60/F62 (v258): the first original FS1 mission in which each small craft
// flies on our side (read from the fs1/ mission files, training left out).
// Before it, our wings do not fly her.
const FS1_ALLY_INTRO = {fiapollo:1, fivalyrie:4, fianubis:8, fiseth:8, boathena:10,
                        bomedusa:13, fiherc:15, fiulysses:17, fihorus:21, fitoth:21, boursa:26};
// Our fighters or bombers: in the FS1 strand only hulls of the era that
// have been introduced by this mission; otherwise the pool as before.
function allySmallPool(bomber, vas){
  const old = ROLES[(vas ? 'ally_vas_' : 'ally_ter_') + (bomber ? 'bombers' : 'fighters')];
  // FS2 round 1 (Silvio, 13.12.2026): a mission may name the hulls our wings
  // fly (allyFleet) - the Ares and the Erinyes are not in service yet in SM1.
  if(typeof missionAllyFleet !== 'undefined' && missionAllyFleet){
    const f = old.filter(function(k){ return missionAllyFleet.indexOf(k) >= 0; });
    if(f.length) return f;
  }
  if((currentEra !== 'fs1' && currentEra !== 'str') || !missionOrig) return old;
  const era = eraPool((vas ? 'vas_' : 'ter_') + (bomber ? 'bombers' : 'fighters')) || [];
  // F173: STR plays after the Great War - every hull of its era pool is
  // in service from the first mission on.
  if(currentEra === 'str') return era.length ? era : old;
  const ok = era.filter(function(k){ return FS1_ALLY_INTRO[k] && FS1_ALLY_INTRO[k] <= missionOrig; });
  if(ok.length) return ok;
  // A role nobody of ours flies yet: the Terran first of that role.
  return bomber ? ['boathena'] : ['fiapollo'];
}
// True while the fleet has not been given shields yet.
function eraShieldsOff(){
  const w = eraRule('shieldWave');
  return !!w && eraWave() < w;
}
// How much of a hit a shield really loses. One everywhere except against
// Shivan hulls in the early part of FS1, where a primary bolt mostly comes
// straight back off. Missiles, bombs and beams are exempt: they were the
// answer in the original and they stay the answer here.
function shieldPen(e, kind){
  const p = eraRule('shivanShieldPen');
  if(!p) return 1;
  const aw = eraRule('avengerWave');
  if(aw && eraWave() >= aw) return 1;     // the Avenger cannon arrives
  if(e.faction !== 'shivan') return 1;
  if(kind==='sec' || kind==='bomb' || kind==='beam') return 1;
  return p;
}

// The one place the player's shield is set. There were two, and only one
// of them knew about the era: dying in an FS1 wave handed the shield back
// at full, after which it never recharged because the recharge did know.
function resetPlayerShield(){
  player.sh = eraShieldsOff() ? 0 : player.maxSh;
}

// ── FS1 CAMPAIGN ─────────────────────────────────────────────
// Reached with ?fs1=1. The endless mode is untouched and still runs
// without the parameter.
// ?fs1=1 startet die Kampagne, ?fs1=7 startet sie bei Welle 7. Ohne den
// Sprungparameter waren die Wellen 8 bis 10 unerreichbar, weil vorher die
// Leben ausgehen.
const SCRIPT_MATCH = /[?&]m=(\d+)/.exec(location.search);
const SCRIPT_ONE = SCRIPT_MATCH ? (parseInt(SCRIPT_MATCH[1],10)||0) : 0;
const FS1_MATCH = /[?&]fs1=(\d+)/.exec(location.search);
const FS1_MODE  = !!FS1_MATCH;
const FS1_FIRST_RAW = FS1_MATCH ? (parseInt(FS1_MATCH[1],10)||1) : 1;
// FS1_PLAN steht weiter unten. Beim Laden darauf zuzugreifen wuerde das
// Skript stumm abbrechen - genau die Falle aus v79, siehe Handoff
// Abschnitt 11. Deshalb erst im Aufruf klemmen.
function fs1First(){
  return Math.max(1, Math.min(FS1_PLAN.length, FS1_FIRST_RAW));
}

// Uebungsmodus. Nur in der Kampagne: im Endlosmodus ist der Lebensverlust
// die einzige Uhr, die laeuft.
// Now in every mode, and ?practice=1 starts with it on. Lives are not
// lost - a test bench, not a way to play. (Until v201 it also topped up
// the support tickets; there are none since v202.)
let practiceMode = /[?&]practice=1/.test(location.search);
const PRACTICE_TICKETS = 10;
// v202: there are no tickets any more (support costs points); kept as a
// no-op for its callers.
function practiceTickets(){}

// What the player is allowed to fly, checked against the command briefings
// of Acts 1 and 2, where each of these is announced as new technology.
// The Hercules is deliberately late: three gun mounts in an early wave
// would walk straight through the Shivan shield rule.
const FS1_SHIPS = [
  {wave:1,  key:'fiapollo'},
  {wave:4,  key:'fivalyrie'},
  {wave:10, key:'boathena'},
  {wave:13, key:'bomedusa'},
  {wave:15, key:'fiherc'},
  {wave:17, key:'fiulysses'},
  {wave:24, key:'boursa'}
];
function fs1ShipsUpTo(w){
  const out=[];
  for(const s of FS1_SHIPS) if(w>=s.wave && IMGS[s.key]) out.push(s.key);   // F103 stage 4: the frames, not the sprites
  return out;
}

// Memory between waves. The original leans on it constantly: the Vasudan
// ace only turns up if the Orff came through, and First Strike has no
// subject at all if the Taranis was destroyed the wave before. Reset when
// a run starts, never mid-campaign.
let CAMP = {};
function campReset(){ CAMP = {orffOk:true, taranisAlive:true, cargoLost:0}; }

// A freighter that reaches the edge got away. The briefing for Small
// Deadly Space is explicit that this is a defeat - they bring back
// reinforcements - so it costs points, like a lost escort does.
const RUNNER_PENALTY = 200;

// Ein Laeufer soll gejagt und nicht abgeschossen werden. Aus der Laenge
// allein waere die Bast 169 Rumpf, also 1,1 s Spielerfeuer. Mit 2.5 sind
// es 423 und damit die 2,7 s, die der Endlosmodus seit je hat - und die
// Laengenunterschiede schlagen trotzdem durch:
//   Isis 27 m -> 325 (2,1 s) . Elysium 32 m -> 370 (2,4 s)
//   Bast 38 m -> 423 (2,7 s) . Maat 56 m -> 570 (3,6 s)
// Gerechnet gegen 44 Schaden je 28 Schritte, also 157 je Sekunde bei
// voller Trefferquote; auf ein fliehendes Ziel sitzt nicht jede Salve.
const RUNNER_HP_MUL = 2.5;

// mod:null statt MOD_NONE. Diese Tabelle wird beim Laden ausgewertet und
// steht weit vor der Deklaration von MOD_NONE; ein Zugriff darauf bricht
// das ganze Skript ab, noch bevor etwas gezeichnet wird. buildFS1Wave()
// setzt den Vorgabewert spaeter mit plan.mod || MOD_NONE.
const FS1_PLAN = [
  {n:1, name:'EVE OF DESTRUCTION', fac:'vasudan', mod:null,
   guard:{type:'cr_ntf', spr:'crfenris', fac:'terran', hp:1.0, still:true},
   wings:[['fianubis',2,0.40],['fianubis',2,0.30],['fianubis',3,0.35],
          ['fianubis',3,0.50],['fianubis',3,0]], noShield:true},

  {n:2, name:'THE FIELD OF BATTLE', fac:'vasudan', mod:'astfield',
   wings:[['fianubis',3,0],['fianubis',3,0],['fianubis',3,0],
          ['fianubis',3,0]], ace:'fiseth', noShield:true},

  {n:3, name:'SMALL DEADLY SPACE', fac:'vasudan', mod:null,
   wings:[['fianubis',3,0],['fianubis',2,0],['fianubis',3,0]],
   runners:[['frbast',2]], protect:[['fcvc3',3]], noShield:true},

  {n:4, name:'AVENGING ANGELS', fac:'vasudan', mod:null,
   wings:[['fiapollo',2,0,'renegade'],['fiapollo',2,0,'renegade'],
          ['fihorus',2,0],['boosiris',1,0],['fianubis',3,0]],
   runners:[['trisis',1],['trelysium',1]], noShield:true},

  {n:5, name:'OUT OF THE DARK, INTO THE NIGHT', fac:'vasudan', mod:null,
   feud:true,
   wings:[['fianubis',3,0],['fianubis',3,0],['boamun',2,0],
          ['fibasilisk',4,0,'shivan']],
   cap:{type:'cr_ntf', spr:'craten', fac:'vasudan'},
   protect:[['scfaustus',1]], noShield:true},

  {n:6, name:'PAVING THE WAY', fac:'shivan', mod:'astfield',
   guard:{type:'cr_ntf', spr:'deorionleft', fac:'terran', hp:1.0, still:true},
   wings:[['boshaitan',2,0,'shivan']], noShield:true},

  {n:7, name:"PANDORA'S BOX", fac:'shivan', mod:'ambush',
   wings:[['fibasilisk',1,0,'shivan'],['fibasilisk',3,0,'shivan'],
          ['fibasilisk',3,0,'shivan']],
   sentries:[['sgtrident',6]], scans:[['fcsc5',4]], noShield:true},

  {n:8, name:'THE HAMMER AND THE ANVIL', fac:'shivan', mod:null,
   wings:[['fibasilisk',2,0,'shivan'],['fibasilisk',4,0,'shivan'],
          ['fiscorpion',3,0,'shivan']],
   turncoats:[['fianubis',3],['fiseth',2]],
   protect:[['frposeidon',3]], noShield:true},

  {n:9, name:'THE DARKNESS AND THE LIGHT', fac:'vasudan', mod:null,
   wings:[['fiseth',3,0],['fiseth',3,0]],
   runners:[['frmaat',2]], scans:[['fcvc3',3]],
   cap:{type:'cr_ntf', spr:'crcain', fac:'shivan', leave:true}},

  {n:10, name:'FIRST STRIKE', fac:'shivan', mod:null,
   wings:[['fibasilisk',3,0,'shivan'],['fibasilisk',4,0,'shivan'],
          ['fiscorpion',2,0,'shivan']],
   cap:{type:'cr_ntf', spr:'crcain', fac:'shivan', disable:true, hp:1.6},
   protect:[['frchronos',1]]}
];

function buildFS1Wave(n){
  const plan = FS1_PLAN[(n-1) % FS1_PLAN.length];
  currentEra = 'fs1';
  missionOrig = 0;
  currentFaction = plan.fac==='shivan' ? 'shivan' : 'ntf';
  waveLive = 10;
  fleeTotal = 0; fleeEscaped = 0;
  guardWanted = false; guardSpawned = false; guardLost = false;
  guardClass = 'cruiser'; guardFrac = GUARD_HULL_FRAC; guardReward = 'cruiser';
  astAim = (plan.mod==='astfield'); transitSecs = 0; guardGone = false;
  astStreamCd = AST_STREAM_MEAN;
  empOut = 0; empWarn = 0; empNext = 0;
  BOMB_PORTALS = []; bombRaidLeft = 0; bombRaidCd = 99999;
  reinfAt = 0; reinfDone = true;
  gateWings = true; gateWing = 0;
  disableTarget = null;
  waveMod = plan.mod || MOD_NONE;
  waveFeud = !!plan.feud;
  // Der Titel stand bisher nur im Plan und wurde nirgends angezeigt.
  waveTitle = 'WAVE '+n+'   '+plan.name;
  titleT = TITLE_TIME;

  const q = [];
  let t = 60;

  // Everything that is simply standing there when the wave opens: cargo to
  // be protected or scanned, gun platforms guarding a depot.
  for(const [spr,cnt] of (plan.protect||[]))
    for(let k=0;k<cnt;k++)
      q.push({time:1, type:'protect', spr:spr, fac:'terran', noWarp:1,
              x:W*(0.28+0.10*k), y:H*(0.34+0.16*k)});
  for(const [spr,cnt] of (plan.scans||[]))
    for(let k=0;k<cnt;k++)
      q.push({time:1, type:'container', spr:spr, fac:plan.fac, scan:1,
              noWarp:1, x:W*(0.58+0.09*k), y:H*(0.40+0.16*k)});
  for(const [spr,cnt] of (plan.sentries||[]))
    for(let k=0;k<cnt;k++)
      q.push({time:1, type:'sentry', spr:spr, fac:plan.fac, noWarp:1,
              x:W*(0.80+0.06*(k%2)), y:H*(0.18+0.13*k)});

  // Freighters and transports crossing the field. Catching them before the
  // edge is the job; the ones that get through cost points.
  for(const [spr,cnt] of (plan.runners||[]))
    for(let k=0;k<cnt;k++){
      q.push({time:t, type:'freighter', spr:spr, fac:plan.fac, runner:1,
              hpMul:RUNNER_HP_MUL, y:H*(0.30+0.22*k)});
      fleeTotal++;
    }

  if(plan.guard)
    q.push({time:20, type:plan.guard.type, spr:plan.guard.spr,
            fac:plan.guard.fac, guard:1, still:plan.guard.still?1:0,
            noWarp:1, x:W*0.30, y:H*0.5});

  if(plan.cap)
    q.push({time:260, type:plan.cap.type, spr:plan.cap.spr, fac:plan.cap.fac,
            disable:plan.cap.disable?1:0, hpMul:plan.cap.hp||0,
            y:H*0.5});

  for(const w of (plan.wings||[])){
    const [spr,cnt,hp,fac] = w;
    const wid = ++wingSeq;
    const mid = HUD_H+80+Math.random()*(H-HUD_H-160);
    const half = (cnt-1)*WING_SPACING*0.5;
    for(let k=0;k<cnt;k++)
      q.push({time:t+k*WING_STAGGER, type:'fi_ntf', spr:spr, wing:wid,
              fac:fac||plan.fac, hpMul:hp||0,
              noShield:(plan.noShield && (fac||plan.fac)!=='shivan')?1:0,
              y:mid-half+k*WING_SPACING});
    t += 140;
  }

  // The ace only appears if the Orff came through the wave before. That
  // condition is in the original and it is the reason the campaign needs a
  // memory at all.
  if(plan.ace && CAMP.orffOk)
    q.push({time:t+120, type:'fi_ntf', spr:plan.ace, wing:++wingSeq,
            fac:plan.fac, noShield:1, y:H*0.5});

  // Ships that arrive as an escort and turn. The Hammer of Light joining
  // the convoy and then opening fire is the first of them.
  for(const [spr,cnt] of (plan.turncoats||[]))
    for(let k=0;k<cnt;k++)
      q.push({time:t+200+k*WING_STAGGER, type:'defector', spr:spr,
              y:H*(0.35+0.12*k)});

  return q.sort(function(a,b){ return a.time-b.time; });
}

// ── DEATH ────────────────────────────────────────────────────
// One place where an enemy dies. There were two, and they had already
// drifted apart: the primary bolt path dropped pickups, the secondary path
// did not. Adding the crossfire between hostile factions would have made a
// third copy, so they are folded together here first.
//   award  (v202: no longer pays - the player is paid for his damage as it
//          lands, damageEnemy). Kept for the death roll's bookkeeping.
//   drop   pickups fall. Only from a kill the player earned.
// v253 (Silvio, "spuerbar"): reach, push, share of the hull at the centre.
const CARGO_SHOCK = [200, 3.4, 0.13];
function killEnemy(e, idx, award, drop){
  if(!e || e.dead) return;
  // A capital ship dies the long way first and comes back here when she
  // breaks up (v183).
  if(!e.rolled && e.rollT == null && startDeathRoll(e)){ e.rollAward = award; e.rollDrop = drop; return; }
  if(e.rollT != null) return;
  e.dead = true;
  if(e.pickup) cargoLost(e);
  payShieldPts(e);              // v202: her shield, shot down by the player
  statKill(e.type);
  plogKill(e);
  if(drop) maybeDropTicket(e);
  triggerExpl(e.x, e.y, e.type, e.faction||'ntf', e);
  // v253: a blast wave that hurts (Pandora's Box): close by about a tenth
  // of the player's hull, and a hard push.
  if(e.shockDeath) spawnShock(e.x, e.y, CARGO_SHOCK[0], CARGO_SHOCK[1], CARGO_SHOCK[2]);
  if(e.type==='boss'){ bossAlive=false; bossSlain=true; }
  const k = (idx!=null && enemies[idx]===e) ? idx : enemies.indexOf(e);
  if(k>=0) enemies.splice(k,1);
}

// ── WING GATING ──────────────────────────────────────────────
// FreeSpace sends the next wing once the previous one is gone. Everything
// here is the bookkeeping for that; the decision itself sits in the queue
// loop in update().
let gateWings = true;      // false on a crossing, there is no clear field
let gateWing  = 0;         // id of the wing currently allowed out
const GATE_RETRY = 30;     // steps before asking again, a third of a second

// Scenery does not count as work. Without this a standing asteroid field
// would hold the wave open forever, because the end condition asks for an
// empty enemies[] and rocks that do not drift never leave it.
function liveThreatCount(){
  let n=0;
  // A ship in her death roll still counts: she is destroyed when she
  // breaks up (Silvio, v183).
  for(const e of enemies) if(!e.scenery && !e.dead) n++;
  return n;
}

// ── DISABLE INSTEAD OF DESTROY ───────────────────────────────
// First Strike asks for a cruiser to be left alive and useless rather than
// destroyed. That needs no new mechanic, only a different question at the
// end of the wave. Subsystems have been in since v40.
let disableTarget = null;
function disableDone(){
  const t = disableTarget;
  if(!t || t.dead) return true;              // destroyed also ends it
  return !subOK(t,'weapons') && !subOK(t,'engines');
}

// ── SCANNING ─────────────────────────────────────────────────
// Proximity plus dwell. No new control: fly close, stay there, a ring
// fills. Until v202 taking a hit stopped the fill; since v203 only leaving
// the range does, as in FreeSpace (Silvio: freighters fire back now).
const SCAN_R    = 110;     // px, a little over two ship lengths
const SCAN_TIME = 210;     // steps at 100 Hz, so 2.1 s of undisturbed dwell
const SCAN_DECAY = 2;      // lost per step when out of range or under fire
// Set by a mission (scanUnderFire) whose targets sit inside an escort's
// fire all the time: there a hit does not stop the fill, only leaving
// the range does. Cleared at every wave start.
let scanUnderFire = false;
function tickScan(){
  if(GS!=='playing') return;
  // STR round 3 (M49, the three wrecks): a ship of ours can be scanned too.
  for(const e of enemies.concat(allies)){
    if(!e.scan || e.scanned || e.dead) continue;
    const d = Math.hypot(player.x-e.x, player.y-e.y);
    // v203 (Silvio, as in FreeSpace): being hit does not stop a scan, only
    // leaving the range does
    if(d<=SCAN_R){
      e.scanT = (e.scanT||0)+1;
      sndScanStep(e, e.x, e.y, true);
      if(e.scanT>=SCAN_TIME){
        e.scanned = true;
        score += 200;
        if(e.uid && typeof noteScanned === 'function') noteScanned(e.uid);   // F173: stays counted
        sndScanStep(e, 0, 0, false);
        sndPlay('scan_done', e.x, 1, e.y);
        if(STATS.scans==null) STATS.scans=0;
        STATS.scans++;
        SUB_MSGS.push({x:e.x, y:e.y, txt:'SCAN COMPLETE',
                       life:200, ml:200, ally:true});
      }
    } else if(e.scanT>0){
      e.scanT = Math.max(0, e.scanT-SCAN_DECAY);
      if(e.scanT<=0) sndScanStep(e, 0, 0, false);
    }
  }
}
// The ring sits at the object, not at the player, so it reads as a
// property of the thing being scanned. Same visual language as the hold
// ring around the player: a soft arc that fills clockwise from the top.
// ── SUBSYSTEM SCAN ───────────────────────────────────────────
// A ship that is read system by system: hold within SUB_SCAN_R of one of
// its subsystems, undisturbed, until its ring fills. The nearest one in
// reach is the one being read. When all five are done, so is the ship.
const SUB_SCAN_R = 60, SUB_SCAN_TIME = 150;
function tickSubScan(){
  if(GS!=='playing') return;
  for(const e of enemies){
    if(!e.scanSubs || e.scanned || e.dead || e.warp>0) continue;
    let best = null, bd = SUB_SCAN_R;
    for(const s of e.subs){
      if(s.scanned) continue;
      // F128 (v331, Silvio 18.11.2026: "dass die Ringe der Subsysteme nur
      // in gewissen Positionen zum Spielerschiff scannbar sind"). The ring
      // is drawn on the hull as the camera shows it (drawSubScan ->
      // hullPt), while the range was measured at the raw subsystem point.
      // A capital ship's model lies sunk below the play plane, so the two
      // are far apart on a long hull and the player had to find the spot
      // the ring is not at. Measured where the ring is, as hits have been
      // since v210.
      const p = hullPt(e, subPos(e, s).x, subPos(e, s).y);
      const d = Math.hypot(player.x-p.x, player.y-p.y);
      if(d <= bd){ bd = d; best = s; }
    }
    for(const s of e.subs){
      if(s.scanned) continue;
      if(s===best){ s.scanT++; sndScanStep(s, e.x, e.y, true); }   // v203: hits do not stop it
      else if(s.scanT>0){ s.scanT = Math.max(0, s.scanT-SCAN_DECAY); if(s.scanT<=0) sndScanStep(s, 0, 0, false); }
      if(s.scanT >= SUB_SCAN_TIME){
        s.scanned = true; score += 100;
        sndScanStep(s, 0, 0, false);
        sndPlay('scan_done', e.x, 1, e.y);
        const p0 = subPos(e, s), p = hullPt(e, p0.x, p0.y);
        SUB_MSGS.push({x:p.x, y:p.y-18, txt:s.label+' SCANNED', life:170, ml:170,
                       ally:true, tone:'good'});
      }
    }
    if(e.subs.every(function(s){ return s.scanned; })){
      e.scanned = true; score += 500;
      if(e.uid && typeof noteScanned === 'function') noteScanned(e.uid);   // F173: stays counted
      if(STATS.scans==null) STATS.scans = 0;
      STATS.scans++;
    }
  }
}
function drawSubScan(e){
  const pulse = 0.5 + 0.5*Math.sin(fc*0.10);
  for(const s of e.subs){
    const p0 = subPos(e, s), vp = hullPt(e, p0.x, p0.y);
    ctx.save();
    camScreen();                         // v209: on the screen, on her model
    ctx.translate(w2sX(vp.x)|0, w2sY(vp.y)|0);
    ctx.lineWidth = 1.5;
    if(s.scanned){
      ctx.strokeStyle = 'rgba(77,255,136,0.85)';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI*2); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(127,214,255,'+(0.35+0.35*pulse).toFixed(2)+')';
      ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
      const t = Math.min(1, (s.scanT||0)/SUB_SCAN_TIME);
      if(t>0){
        ctx.strokeStyle = '#7fd6ff'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 12, -Math.PI/2, -Math.PI/2 + t*Math.PI*2); ctx.stroke();
      }
    }
    ctx.restore();
  }
}
function drawScanRing(e){
  if(e.scanSubs && !e.scanned){ drawSubScan(e); return; }
  if(!e.scan) return;
  const img = IMGS[e.img];
  // v209: on the screen, round her outline, the margin in pixels
  const r = (img ? Math.max(img.width,img.height)*e.sc*0.62 : 24)*CAM.z + 8;
  ctx.save();
  camScreen();
  ctx.translate(w2sX(e.x)|0, w2sY(e.y)|0);
  if(e.scanned){
    ctx.strokeStyle='rgba(90,255,170,0.55)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.stroke();
  } else {
    const t = Math.min(1, (e.scanT||0)/SCAN_TIME);
    ctx.strokeStyle='rgba(110,216,255,0.20)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.stroke();
    if(t>0){
      ctx.strokeStyle='rgba(110,216,255,0.95)'; ctx.lineWidth=3;
      ctx.beginPath();
      ctx.arc(0,0,r,-Math.PI/2,-Math.PI/2+Math.PI*2*t);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ── DEFECTORS ────────────────────────────────────────────────
// Allies are not protected by a side test. They are protected by living in
// allies[], and the player's bullet loop only ever looks at enemies[]. A
// ship that changes sides therefore has to be handed from one array to the
// other; a flag would change nothing, because nobody would look.
//
// What has to travel with it:
//   pts      mkAllySmall() does not set it. Without it score += e.pts on
//            the kill makes the score NaN for the rest of the run.
//   side     smallFire() reads it every shot, so the bullets swap to the
//            enemy list on their own once it is gone.
//   faction  triggerExpl() takes e.faction||'ntf' for the debris colour,
//            and 'terran' is not one it knows.
// The hand over runs backwards through the array, so the splice cannot
// skip an entry.
// A non-combatant on the friendly side. It sits where it is put and does
// nothing; the point is that it has to survive. guard:true hands it to the
// existing bookkeeping, which already fires GUARD_PENALTY on its death.
// Welcher Typzweig einen Schuetzling traegt. Frachtcontainer bleiben
// Container, alles andere laeuft ueber den Frachterzweig - der Rumpf kommt
// ohnehin aus der Laenge, es geht hier nur um das Verhalten.
function protectType(spr){
  const c = hullClass(spr);
  // Container und Rettungskapseln sind wehrlos und duenn. Ein Frachter
  // haelt etwas aus, eine Kapsel nicht - das ist der Punkt.
  return (c==='fc' || c==='ep') ? 'container' : 'freighter';
}
// The dock order of a protected ship, from a spawn record or (FS2 round 1,
// effect 'andocken') from the one she kept back in dockPlan.
function setDockOrder(a, sp){
  a.dockTo = sp.dockTo;
  // dockHold: seconds she stays docked before the dock counts, and
  // then jumps out instead of flying on.
  if(sp.dockHold) a.dockHold = Math.round(sp.dockHold*TICK_HZ);
  if(sp.jumpIfEmpty) a.jumpIfEmpty = true;   // F56 (v256), see leaveEmpty
  if(sp.dockLabel) a.dockLabel = sp.dockLabel;    // 'REPAIRING' (v178)
  if(sp.dockStay) a.dockStay = true;              // v257: held until 'abdocken'
  if(sp.dockBeside != null) a.dockBeside = sp.dockBeside;   // v262, see tickDocking
  if(sp.dockTake) a.dockTake = true;              // F174: takes her ship along
  if(sp.dockTow){ a.dockTow = sp.dockTow; a.dockTowVk = sp.dockTowVk || 0.5; }   // F215: tows her ship to a node
  a.crossAfter = sp.cross || 0.38;
  // Die Hoehe darf nicht gepinnt sein, sonst kommt er nie zum
  // Andockpunkt hoch.
  a.minY = HUD_H+20*FIELD_K; a.maxY = MH-20*FIELD_K;
}
// Where an order takes a ship first, as a field x: the jump node she leaves
// by or her first waypoint. null for an order without a fixed place.
function ordFirstX(b){
  if(!b) return null;
  if(b.t === 'depart' && b.node){ const n = jnById(b.node); return n ? n.x*FIELD_K : null; }
  if(b.t === 'wp' && b.p && b.p.length) return b.p[0][0]*FIELD_K;
  return null;
}
function spawnProtected(sp){
  const a = mkEnemy(sp.type==='protect' ? protectType(sp.spr) : sp.type, sp.spr, sp.y);
  if(!a) return;
  a.side = 'ally';
  a.uid = sp.uid;
  if(sp.lbl){ a.label = sp.lbl; a._lbl = true; }   // F98 (v282): her own name
  if(sp.uid) EV_SEEN[sp.uid] = true;
  if(sp.hurt) a.hp = Math.max(1, Math.round(a.maxHp*sp.hurt));   // FS1 round 2 (M9)
  a.faction = sp.fac || 'terran';
  if(sp.pickup) a.pickup = true;
  // FS1 round 4 (M17): the scan field was dropped on this path, so a
  // protected ship of ours could never be scanned.
  if(sp.scan) a.scan = true;
  a.guard = true;
  a.small = false;
  a.vx = 0; a.vy = 0;
  a.minY = a.y; a.maxY = a.y;      // updateAllies() nudges vy, so pin it
  // Ein Andockauftrag wird hier gesetzt: applySpawnOpts laeuft fuer
  // Schuetzlinge nicht, weil sie ueber diesen Weg entstehen.
  // FS2 round 1 (M55): dockLater keeps the order back until the effect
  // 'andocken' hands it over - the convoy waits for the Belisarius to fall.
  if(sp.stay) a.stay = true;
  if(sp.dockTo && sp.dockLater) a.dockPlan = sp;
  else if(sp.dockTo) setDockOrder(a, sp);
  // F173 (M38): a slower approach, so the convoy takes the crossing.
  if(sp.dockSpd) a.dockSpd = sp.dockSpd;
  // v253: cargo riding on a freighter of ours from the start (tickRiders)
  if(sp.ride){ a.rideId = sp.ride; a.rideSlot = sp.slot || 0; }
  // F173 (v419): drawn smaller (or larger) in this mission - our cargo
  // came this way and lost it, so the TAC 1 sat on the Chronos' blocks.
  if(sp.big) a.sc *= sp.big;
  // F136 (M26): she is running for this jump node and leaves inside it.
  // Her height must be free for that - spawnProtected pins minY/maxY to
  // the spawn height, and updateAllies clamps her back to it every step,
  // so without this she can never climb to a node above or below her.
  if(sp.toNode){
    a.toNode = sp.toNode;
    a.minY = HUD_H+20*FIELD_K; a.maxY = MH-20*FIELD_K;
  }
  if(sp.still){ a.vy = 0; a.minY = a.y; a.maxY = a.y; }
  // STR round 3 (Bad Blood, Silvio 10.12.2026: "machen sich die
  // Evakuierungsschiffe nach und nach auf den Weg zum Sprungknoten"): she
  // lies at the station, held where she is, and sets off at this crossing
  // speed when the mission says so ('losfahren').
  if(sp.holdCross){ a.holdCross = sp.holdCross; a.vy = 0; a.minY = a.y; a.maxY = a.y; }
  // F177 (v426): a round flown for ever, corner to corner (tickLoops) -
  // the test bench &m=92, where Silvio watches freighters turn with
  // their cargo. In mission units like x and y.
  if(sp.loop){
    a.loopPts = sp.loop.map(function(p){ return [p[0]*FIELD_K, p[1]*FIELD_K]; });
    a.loopI = 0; a.loopSpd = sp.loopSpd || 0.15;
    a.minY = HUD_H; a.maxY = MH;
  }
  // v275 (F89): a transport that sends Phidias drones to repair a ship.
  if(sp.repair && typeof repairSetup === 'function') repairSetup(a, sp);
  // An installation does not jump out at the end of the wave; it stays
  // where it is until the screen goes dark (the buoys, M65).
  if(hullClass(a.img)==='in') a.stay = true;
  // hp on the unit: a tougher (or weaker) charge than its length gives.
  if(sp.hpMul){ a.hp = Math.max(1, Math.round(a.hp*sp.hpMul)); a.maxHp = Math.max(a.maxHp, a.hp); }
  // F185 (Silvio, 10.12.2026, M47: "übertrieben zäh"): a lighter hull that
  // is her whole hull - the bar starts full, unlike hpMul above.
  if(sp.hullMul){ a.hp = Math.max(1, Math.round(a.hp*sp.hullMul)); a.maxHp = a.hp; }
  a.warp = 0; a.warpMax = 1;
  a.flip = needsFlip(a.img, false);
  if(sp.x != null) a.x = sp.x;
  // v240: jumps in where she is put instead of flying in from the edge
  // (the Omega, FS1 M3).
  if(sp.warpIn){ a.warp = a.warpMax = 160; a.warpX = a.x; a.warpY = a.y; }
  // v254 (F53, Silvio: the Chronos jumped in facing right and snapped round
  // to the left): a ship jumping in to dock comes out of her vortex already
  // facing her target, so the first step of her approach has nothing to
  // snap (tickDocking sets her heading there without a turn).
  if(sp.warpIn && sp.dockTo){
    const _t = byId(sp.dockTo)[0];
    if(_t){ a.flip = needsFlip(a.img, _t.x < a.x); a._dockFaced = true;
      // F177: her heading goes with the way she faces - left at pi, she
      // was mirrored round the moment her vortex closed (M13, the Halkins)
      a.ang = 0; a.head = (spriteFacing(a.img) === 'right') !== a.flip ? 0 : Math.PI; }
  }
  // F223 (Silvio, 22.12.2026, M24: "warpen nach rechts ausgerichtet rein,
  // müssen sich dann drehen"): a ship jumping in with an order to fly
  // somewhere comes out of her vortex on the side that first goal lies.
  if(sp.warpIn && !sp.dockTo && !sp.cross && sp.uid){
    const _gx = ordFirstX(ORD_DEFS[sp.uid]);
    if(_gx != null && Math.abs(_gx - a.x) > 1){
      a.flip = needsFlip(a.img, _gx < a.x);
      a.ang = 0; a.head = _gx < a.x ? Math.PI : 0;
    }
  }
  // F89 (v268): an escape pod that flies into the hangar of a ship with a
  // bay (land:'GA'), with a fighter's curves instead of a straight line.
  if(sp.land){
    a.landOn = sp.land;
    if(sp.bay) a.bay = sp.bay;
    a.minY = HUD_H+20*FIELD_K; a.maxY = MH-20*FIELD_K;
    a.spd = POD_SPEED; a.turn = POD_TURN; a.cs = 0;
    const _t = byId(sp.land)[0];
    a.head = _t ? Math.atan2(_t.y - a.y, _t.x - a.x) : Math.PI;
    a.head += (Math.random()*2-1)*0.9;      // each pod leaves at its own angle
    // F142 (M28): with her hangar already in the field she is aimed now, as
    // before. Without it she waits - podLandAim does it when the ship comes.
    if(_t) a.landAimed = true;
  }
  // F130 (M24): a pod launched out of a ship's fighter bay (from:'GA').
  // She sets her own place, heading and depth, so the plain cross spawn
  // below must leave her alone - her cross speed starts once she is clear.
  if(sp.from) podLaunchSet(a, sp);
  if(sp.cross && !sp.dockTo && !sp.from){
    a.crossing = sp.cross;         // Bildpunkte je Schritt
    // Below zero she flies out to the left and faces that way.
    a.flip = needsFlip(a.img, sp.cross < 0);
    // STR round 3 (M47, warpsim): her heading goes with the way she faces,
    // as for a ship jumping in to dock (F177) - a Satis or a Bast running
    // to the right came out of her vortex with her heading still to the
    // left and turned round on the spot.
    // F223 (Silvio, 22.12.2026, M5: the Plato's pod "macht eine interessante
    // Drehung"): every hull that crosses, not only freighters - a pod started
    // with her heading to the left and turned over while flying right.
    a.ang = 0; a.head = sp.cross < 0 ? Math.PI : 0;
    if(sp.x == null) a.x = (sp.cross < 0) ? MW+40*FIELD_K : -40*FIELD_K;
  }
  allies.push(a);
}

function spawnDefector(y, spr){
  const a = mkAllySmall('fighter', 'terran', spr || 'fiapollo', y);
  a.warp = 60; a.warpMax = 60;
  a.defectAt = 420;          // 4.2 s flying as an escort before it turns
  allies.push(a);
}
function defect(a){
  if(!a.small) return defectCap(a);
  const _i = allies.indexOf(a);
  if(_i >= 0) allies.splice(_i, 1);    // sonst steht es in beiden Listen
  a.side = 'enemy';
  a.defectLock = false;      // gewechselt, ab jetzt normal zu toeten
  a.faction = (currentFaction==='hol') ? 'hol' : 'renegade';
  a.pts = (a.type==='bomber') ? 150 : 100;
  a.defectAt = 0;
  a.small = true;
  enemies.push(a);
  SUB_MSGS.push({x:a.x, y:a.y, txt:'TURNING HOSTILE',
                 life:200, ml:200, ally:false});
}
// A capital ship going over. The allied object is built for the allied
// paths and the enemy paths expect other fields, so rather than convert
// it, it is rebuilt as an enemy of the same class exactly the way the
// spawn queue builds one. It keeps its place, its share of hull and its
// mission id, and in the NTF cycle it flies on as the NTF variant.
const DEFECT_MIN_HULL = 0.6;
function defectCap(a){
  const spr = (currentFaction==='ntf' && NTF_HULL[a.img]) || a.img;
  // FS1 round 4 (M17): a sentry gun has its own type; 'sg_<faction>' is
  // none, so mkEnemy gave nothing and the sentry silently stayed ours.
  const ty = (hullClass(spr) === 'sg') ? 'sentry' : hullClass(spr) + '_' + FAC_TAG[currentFaction];
  const e = mkEnemy(ty, spr, a.y);
  if(!e) return;
  const _i = allies.indexOf(a);
  if(_i >= 0) allies.splice(_i, 1);
  e.side = 'enemy';
  e.x = a.x; e.y = a.y; e.warpX = a.x; e.warpY = a.y;
  e.warp = 0; e.warpMax = 1;
  e.flip = needsFlip(e.img, true);
  // No assignStation(): that picks a free lane for a ship that arrives,
  // and a ship that changes sides keeps the place she is in.
  initWeapons(e); initSecAmmo(e); initLuciShield(e); initSubsystems(e);
  e.hp = Math.max(1, Math.round(e.maxHp * (a.maxHp ? a.hp/a.maxHp : 1)));
  e.uid = a.uid;
  // She turns with at least DEFECT_MIN_HULL of her hull. Held at the
  // lock's floor until the turn, she would otherwise go over as a wreck
  // that the allied wings finish before the player gets a shot in.
  e.hp = Math.max(e.hp, Math.round(e.maxHp*DEFECT_MIN_HULL));
  // defectRun: after the turn she makes for the right edge, facing where
  // she goes, and jumps out the moment she gets there. The same course
  // as any escaper, so killing her engines stops her.
  // She stays where she was and fights from there. Turned the usual
  // enemy way she would face the edge behind her; she faces into the
  // field instead, and does not drive off to an enemy station.
  if(!a.defectRun){
    e.targetX = e.x;
    e.flip = needsFlip(e.img, e.x > MW*0.5);
  }
  if(a.defectRun){
    e.escaping = a.defectRun;
    e.escWarp = true;
    e.noFlee = true;
    const _ri = IMGS[e.img];
    e.targetX = MW + (_ri ? _ri.width*e.sc : 120)*2;
    e.vx = 0;
    e.flip = needsFlip(e.img, false);
    escTotal++;
  }
  enemies.push(e);
  SUB_MSGS.push({x:e.x, y:e.y, txt:'TURNING HOSTILE',
                 life:200, ml:200, ally:false});
}
// Waagerechte Fahrt eines Schuetzlings. Verlaesst er rechts das Feld, ist
// er durchgebracht: er wird still entfernt, ohne guardLost zu setzen -
// sonst zaehlte der Erfolg als Verlust.
let crossDone = 0, crossTotal = 0;
// Ist noch ein Schuetzling unterwegs? Abgeschossene stehen nicht mehr in
// allies, die Welle haengt also nicht, wenn einer verloren geht.
// Steht noch ein Ereignis aus, das Schiffe ins Feld bringt oder die Seite
// wechselt? Dann ist die Welle nicht vorbei, auch wenn gerade nichts lebt.
function evPending(){
  for(const e of EV){
    if(e.done) continue;
    // hold (v257, Tombaugh): this event ends the mission, and until it
    // fires the wave stays open - the Lucifer is invulnerable and counts
    // for nothing, so an empty field would otherwise end it early.
    if(e.hold) return true;
    // A delayed event already on its way holds the wave (v177, M77).
    if(e.at!=null) return true;
    // So does a transport still on its way to her dock: the field may be
    // clear, the job is not done (v177, M80).
    if(e.t==='angedockt' && !EV_DOCK[e.a]){
      const dk = byId(e.a)[0];
      if(dk && dk.dockTo && byId(dk.dockTo).length>0) return true;
    }
    // Nachschub abzuschalten haelt keine Welle offen.
    if(e.w!=='einwarpen' && e.w!=='seite') continue;
    // Ein Ausloeser, dessen Ziel nie im Feld war oder schon weg ist, kann
    // nicht mehr feuern. Sonst haengt die Welle fuer immer.
    if(['zerstoert','vernichtet','alleZerstoert','verlaesst','anzahlUnter','rumpfUnter','subsystem'].indexOf(e.t)>=0){
      // Gone does not mean it cannot fire: 'alleZerstoert' fires exactly
      // then. Only a trigger that is not true now can never be again.
      // Checked before the event tick, the wave could end in the very
      // step the last ship died, and the next one never came.
      if(evIds(e.a).every(function(id){ return evSeen(id) && byId(id).length===0; })
         && !evTrig(e)) continue;
    }
    // Ein Andockauftrag, dessen Ziel nicht mehr existiert, kann nicht
    // mehr feuern. Sonst laeuft die Welle endlos weiter.
    if(e.t==='angedockt'){
      const dk = byId(e.a)[0];
      if(!dk) { if(evSeen(e.a)) continue; }
      else if(dk.dockTo && byId(dk.dockTo).length===0 && evSeen(dk.dockTo)) continue;
    }
    return true;
  }
  return false;
}
// Ist noch ein Fluechtling unterwegs? Dann laeuft die Welle, auch wenn
// sonst nichts mehr im Feld steht.
function escPending(){
  // A ship driving across (the Lucifer in 74) holds the wave until through.
  for(const e of enemies) if((e.escaping || e.crossLeft) && !e.dead && !e.noHold) return true;
  return false;
}
// Is anything still queued that the wave has to wait for? Scenery that
// passes by (noHold, the Sathanas in 78) is not (v177).
function queueHolds(){
  for(const q of spawnQ) if(!q.noHold) return true;
  return false;
}
// Is anything still queued that the wave has to wait for? Scenery that
// passes by (noHold, the Sathanas in 78) is not (v177).
function queueHolds(){
  for(const q of spawnQ) if(!q.noHold) return true;
  return false;
}
function crossPending(){
  for(const a of allies) if(a.crossing && !a.dead) return true;
  // F160 (M32): a capital ship on a timed crossing (crossSecs) carries no
  // crossing of her own, so she never held the wave open. Measured in v391:
  // with every Shivan wing down the field went clear and the mission ended
  // after 108 s while the Bastion was still 1073 short of her node, hull at
  // 88 % - she simply vanished, with no result either way. She holds it the
  // same way an escort on a speed does, but only while she is bound for a
  // node: a timed crossing without one ends at the field edge and is counted
  // there (updateAllies), which is what every accepted mission with a
  // crossing guard was judged on.
  for(const a of allies) if(a.transit && a.toNode && !a.dead && !(a.warpOut>0)) return true;
  return false;
}
// Gegner mit Fluchtkurs nach rechts. Erreichen sie den Rand, sind sie weg.
let escTotal = 0, escGone = 0;
// Sekundaerexplosionen auf einem sterbenden Grosskampfschiff. Es steht
// noch, es schiesst nicht mehr, und es reisst Stueck fuer Stueck auf.
// Grosskampfschiff auf Rammkurs. Es sucht sich das naechste verbuendete
// Grosskampfschiff, faehrt darauf zu und schlaegt ein.
// Weltkoordinaten des ersten Andockpunkts eines Schiffs.
function dockPoint(o){
  const m = mountsFor(o.img), img = IMGS[o.img];
  if(!m || !m.docks || !m.docks.length || !img) return {x:o.x, y:o.y};
  // F99 (v283): a hull with its model's dock data (31_dock.js)
  if(dkHas(o)){ const P = dkPose(o, dkPick(o, false)); return {x:P.x, y:P.y}; }
  const d = m.docks[0];
  // v244: in a turn the dock point swings round with the hull - turnC is
  // how far her length still lies across the picture (1 to -1).
  const s = (o.flip ? -1 : 1)*(o.turnC != null ? o.turnC : 1);
  // v254 (F51): rolled about her length (rollC, 1 to -1) it swings over
  // her keel the same way.
  return {x:o.x + (img.width*o.sc*0.5)*d.dx*s,
          y:o.y + (img.height*o.sc*0.5)*d.dy*(o.rollC != null ? o.rollC : 1)};
}
// Offset of a ship's first dock point from its centre.
function dockOffset(o){
  const p = dockPoint(o);
  return {x:p.x-o.x, y:p.y-o.y};
}
// Still in one of the two lists and not dead.
function unitAlive(o){
  return !!o && !o.dead && (allies.indexOf(o)>=0 || enemies.indexOf(o)>=0);
}
// Are ships of this id still on their way into the field?
function idPending(id){
  for(const q of spawnQ) if(q.uid===id) return true;
  return !!(EV_HELD[id] && EV_HELD[id].length);
}
// Counts one cargo run as lost, once. Every path that loses cargo goes
// through here, so a container can never be counted twice.
// F107 (v292): only cargo meant for one of ours is a loss. A container an
// enemy freighter came for (M3, M18: the Taurus) that he never got away
// with is a win, not a failed objective. Unclaimed cargo counts only when
// the mission gave it to us to guard. Returns whether it was counted.
function cargoOurs(c, by){
  const o = by || c.carrier || c.resBy;
  return o ? (o.side === 'ally' || allies.indexOf(o) >= 0) : !!c.guard;
}
function cargoLost(c, by){
  if(!c || c.lostCounted) return false;
  c.lostCounted = true;
  if(!cargoOurs(c, by)) return false;
  protLost++; guardLost = true;
  return true;
}
// One container per freighter. Nearest free one of the id, where free means
// alive, not carried, not left behind and not promised to a living freighter.
// byId() alone always answered with the first ship, which is how two
// freighters ended up fighting over one container.
function claimCargo(e){
  let best = null, bd = 1e18;
  for(const c of byId(e.dockTo)){
    if(c.type!=='container' || c.carried || c.stranded) continue;
    // F220 (M16): only a freighter of her own side keeps her off. An enemy on
    // his way there does not - she used to turn back at once with 'found no
    // cargo' while the container was still lying there. Whoever docks first has it.
    if(c.resBy && c.resBy!==e && unitAlive(c.resBy) && (c.resBy.side==='ally') === (e.side==='ally')) continue;
    let d = (c.x-e.x)*(c.x-e.x) + (c.y-e.y)*(c.y-e.y);
    // F99 (v283): one lying the way up she needs it first (dkPlanFor);
    // only if none is left does she roll for another
    if(dkHas(e) && dkHas(c) && dkMustRoll(e, dkPick(e, true), c, 0)) d += 1e12;
    if(d < bd){ bd = d; best = c; }
  }
  if(best){ best.resBy = e; e.dockRes = best; }
  return best;
}
// Decided: a freighter whose container is gone leaves empty. It does not
// look for another one, and it does not count as a delivery.
function leaveEmpty(e, wasCargo){
  if(e.dockRes && e.dockRes.resBy===e) e.dockRes.resBy = null;
  e.dockRes = null; e.dockTo = null;
  // An enemy transport whose ship is gone has nothing left to do here.
  // jumpIfEmpty: an allied one too, instead of a long drive across an
  // empty field (F56, v256: the Omega in FS1 M3).
  if((e.side!=='ally' || e.jumpIfEmpty) && e.dockHold && !(e.warpOut>0)){
    e.warpOut = e.warpMax = 120; e.warpX = e.x; e.warpY = e.y;
    if(e.uid) EV_LEFT[e.uid] = true;
  }
  // Left without what she came for ('leer').
  if(e.uid) EV_EMPTY[e.uid] = true;
  if(wasCargo){
    e.emptyRun = true;
    // F107 (v292): an enemy leaving empty is good news
    // F134: the log says which ship went away empty
    if(typeof plogEvent === 'function')
      plogEvent(plogName(e)+' found no cargo',
                (e.side==='ally' || allies.indexOf(e) >= 0) ? 'bad' : 'good');
    SUB_MSGS.push({x:e.x, y:e.y-28, txt:'NO CARGO', logTxt: plogName(e)+' FOUND NO CARGO', life:150, ml:150,
                   ally:false, tone:(e.side==='ally' || allies.indexOf(e) >= 0) ? 'bad' : 'good'});
  }
  if(e.crossAfter){ e.crossing = e.crossAfter; dkCastOffTurn(e); }
  if(e.escaping && !(typeof frFlies === 'function' && frFlies(e))) faceTurn(e, false);   // v430: frSteer turns her
}
// Is anybody still able to come for this container? A living freighter
// heading for its id without a claim on another one, or one still queued
// or held back for an event.
function cargoStillWanted(c){
  for(const o of enemies.concat(allies))
    if(!o.dead && o.dockTo===c.uid && (!o.dockRes || o.dockRes===c)) return true;
  // FS1 round 4 (M18, the Stern): a dock order held back for 'andocken'
  // (dockLater) still wants its container - it was stranded meanwhile.
  for(const o of enemies.concat(allies)) if(!o.dead && o.dockPlan && o.dockPlan.dockTo===c.uid) return true;
  for(const q of spawnQ) if(q.dockTo===c.uid) return true;
  for(const k in EV_HELD) for(const q of EV_HELD[k]) if(q.dockTo===c.uid) return true;
  return false;
}
// Moves carried cargo so that both dock points meet. Runs after all
// movement in the step, otherwise the cargo trails one step behind.
function carryCargo(e){
  const c = e.dockedTo;
  if(!c) return;
  if(!unitAlive(c)){
    // Shot off the carrier on the way: he arrives with nothing.
    e.dockedTo = null; e.hasCargo = false; e.emptyRun = true;
    cargoLost(c, e);
    return;
  }
  // F177: it turns and rolls with her as one body - the way it lay to her
  // when she took it (same angle, mirrored or not) is kept
  if(c._carryRel == null) c._carryRel = {flip: !!c.flip !== !!e.flip, dAng: (c.ang || 0) - (e.ang || 0)};
  c.flip = c._carryRel.flip ? !e.flip : !!e.flip;
  c.ang = (e.ang || 0) + c._carryRel.dAng;
  // lying the other way round on her, it rolls the other way about its own
  // length to roll with her
  c.frRollP = (c._carryRel.flip ? -1 : 1)*(e.frRollP || 0);
  rollSync(c);
  const st = cargoSeat(e, c);
  c.x = st.x; c.y = st.y;
  c.vx = 0; c.vy = 0; c.warpX = c.x; c.warpY = c.y;
  // F100 (v284, Silvio: the Chronos jumped and left her container standing,
  // her end block went through it): she jumps - the cargo goes through her
  // vortex with her, on her clock (tickDockWarp pairs them), as cargo
  // riding from the start always did (tickRiders)
  if(e.warpOut > 0){ c.warpMax = e.warpMax; c.warpOut = e.warpOut;
    // F173 (M39): carried off by a pirate it is stolen, not saved.
    if(e.thief && c.uid) EV_FLAG['stolen:'+c.uid] = true; }
}
// F97 (v281): where a held container sits - as in tickRiders, on the
// outside of her hull at her dock point: below a dock on her keel (the
// Poseidon's, between her arms), above one on her top. Its own dock point
// is not used: the container is turned to meet hers, as in FreeSpace (the
// VC3's is on its bottom, and it sat up inside the Poseidon's hull).
function cargoDockUp(e){
  if(dkHas(e)){ const P = dkPose(e, dkPick(e, true)); return P.vy < 0; }
  const m = mountsFor(e.img), d = m && m.docks && m.docks[0];
  const p = dockPoint(e);
  let up = d ? ((d.ang === 270) || (d.ang !== 90 && p.y < e.y)) : (p.y < e.y);
  if(e.rollC != null && e.rollC < 0) up = !up;
  return up;
}
function cargoSeat(e, c){
  // F99 (v283): both with their models' dock data - dock on dock, as far
  // off as the two hulls let it (31_dock.js)
  if(dkHas(e) && dkHas(c)) return dkSeat(e, c);
  const p = dockPoint(e), ci = IMGS[c.img];
  const hc = ci ? ci.height*c.sc*0.5 : 0;
  return {x:p.x, y:p.y + (cargoDockUp(e) ? -hc : hc)};
}
// Decided: cargo dies with its carrier. The carrier was already counted
// as lost, the cargo is not counted a second time.
function dropCargo(c){
  if(!c || c.dead) return;
  c.lostCounted = true;
  c.dead = true; c.hp = 0;
  triggerExpl(c.x, c.y, 'container', c.faction || 'vasudan', c);
  let k = allies.indexOf(c);  if(k>=0) allies.splice(k,1);
  k = enemies.indexOf(c);     if(k>=0) enemies.splice(k,1);
}
// v202: ships docked together jump through one vortex, as in FreeSpace
// (Silvio). A freighter and her cargo, a boarding party and her prize:
// while both are in the same jump, the larger one leads - her vortex is
// sized for the pair and the other one comes and goes through it on the
// same clock (fsWarp). A ship that jumps alone keeps her own vortex.
function dockPartner(e){
  if(e.carrier && unitAlive(e.carrier)) return e.carrier;
  if(e.dockedOn && unitAlive(e.dockedOn)) return e.dockedOn;
  // F109 (v309): cargo that rides on a freighter from the start (ride) is
  // in her jump as well. Without this it opened a vortex of its own, in
  // front of its own nose - which points the other way than hers, so the
  // containers of the captured Asmodeus jumped out backwards (M8, Silvio).
  if(e.rideId){
    const f = byId(e.rideId).find(function(o){ return !o.dead; });
    if(f) return f;
  }
  return null;
}
// F215: a ship in tow sits on her tug's dock and jumps with her.
function tickTow(){
  for(const list of [enemies, allies]) for(const o of list){
    const g = o.towBy;
    if(!g || o.dead) continue;
    if(g.dead || (allies.indexOf(g) < 0 && enemies.indexOf(g) < 0)){ o.towBy = null; continue; }
    if(g.warpOut > 0){
      if(!(o.warpOut > 0)){
        o.warpOut = o.warpMax = g.warpMax || 160; o.warpX = o.x; o.warpY = o.y;
        if(o.uid){ EV_LEFT[o.uid] = true; EV_TAKEN[o.uid] = true; }
        o.jumpLogged = true;
        if(typeof plogEvent === 'function') plogEvent(plogName(o) + ' jumped out with ' + plogName(g), 'good');
      }
      continue;
    }
    o.x = g.x + o.towDx; o.y = g.y + o.towDy; o.vx = 0; o.vy = 0;
  }
}
function tickDockWarp(){
  const all = enemies.concat(allies);
  for(const e of all){ e._wLead = null; e._wMem = null; }
  for(const m of all){
    const p = dockPartner(m);
    if(!p || m.dead) continue;
    const out = m.warpOut>0 && p.warpOut>0, inn = m.warp>0 && p.warp>0;
    if(!out && !inn) continue;
    const im = IMGS[m.img], ip = IMGS[p.img];
    const sm = im ? im.width*m.sc : 0, sp = ip ? ip.width*p.sc : 0;
    // F179: a carried container never leads, however wide she is drawn - the
    // vortex must open ahead of the carrier's nose, not the box's.
    const boxed = m.type==='container' && m.carrier===p;
    const lead = (boxed || sp >= sm) ? p : m, mem = lead === p ? m : p;
    if(mem._wLead || lead._wLead) continue;          // pairs only
    mem._wLead = lead; (lead._wMem || (lead._wMem = [])).push(mem);
    // the same clock: both come out / go in together
    mem.warpMax = lead.warpMax;
    if(out) mem.warpOut = lead.warpOut; else mem.warp = lead.warp;
  }
}
// v253: a dock point of a ship by its number (dockPoint is the first).
function dockPointN(o, n){
  const m = mountsFor(o.img), img = IMGS[o.img];
  if(!m || !m.docks || !m.docks[n] || !img) return dockPoint(o);
  if(dkHas(o)){ const P = dkPose(o, n); return {x:P.x, y:P.y, ang:P.vy < 0 ? 270 : 90}; }
  const d = m.docks[n];
  const s = (o.flip ? -1 : 1)*(o.turnC != null ? o.turnC : 1);
  return {x:o.x + (img.width*o.sc*0.5)*d.dx*s,
          y:o.y + (img.height*o.sc*0.5)*d.dy*(o.rollC != null ? o.rollC : 1), ang:d.ang};
}
// v253: cargo riding on a freighter from the start (ride/slot). It stays
// a ship of its own - it can be scanned - but sits on her dock point. She
// destroyed, it goes up with her; she gone, it goes with her.
function tickRiders(){
  for(const list of [enemies, allies]){
    for(let i=list.length-1;i>=0;i--){
      const c = list[i];
      if(!c.rideId || c.dead) continue;
      const f = byId(c.rideId).find(function(o){ return !o.dead; });
      if(!f){
        if(!c.rideSeen) continue;            // she has not arrived yet
        if(EV_LEFT[c.rideId] || EV_TAKEN[c.rideId] || c.warpOut > 0){
          // jumped out or taken: the cargo went with her - left, not lost
          c.dead = true; c.lostCounted = true; list.splice(i,1);
          if(c.uid) EV_LEFT[c.uid] = true;
          // F174 (M41): Shivan cargo that got away is not recovered.
          if(c.uid && c.loose) EV_FLAG['stolen:'+c.uid] = true;
        } else if(c.loose){
          // F174 (M41, Silvio: "Destroy every freighter and transport, but
          // leave the cargo intact"): her cargo stays standing where she
          // died, for our freighters to pick up.
          c.rideId = null; c.vx = 0; c.vy = 0; c.warpOut = 0;
          c.warpX = c.x; c.warpY = c.y; c.minY = c.y; c.maxY = c.y;
          c.still = true; c.scenery = false;
          SUB_MSGS.push({x:c.x, y:c.y-24, txt:'CARGO ADRIFT', life:170, ml:170, ally:true, tone:'good'});
        } else dropCargo(c);                 // destroyed: the cargo with her
        continue;
      }
      c.rideSeen = true;
      // F99 (v283): with the models' dock data it sits on her cargo dock as
      // a carried one does (31_dock.js), the way up its dock needs
      // F138 (Silvio, 23.11.2026: "die Frachtcontainer immer richtig
      // ausgerichtet an den Frachtern"): the cargo takes her carrier's
      // angle. It sat level while the freighter flew at a slant towards her
      // node, which looked wrong. dkPose carries a dock point round with
      // the hull's angle (F125), so the seat follows from this on its own.
      // The way she faces goes with the angle: with only the angle copied
      // the cargo's nose pointed the other way, and warpsim caught it - her
      // drawn cut sat 79 px off her own vortex and her motion read as
      // backwards, because both are measured along the nose.
      c.ang = f.ang || 0;
      c.flip = !!f.flip;
      c.frRollP = f.frRollP || 0;   // F177: rolls with her (frPose)
      if(dkHas(f) && dkHas(c)){
        // F177 (v433, Silvio, 6.12.2026, M41: the SAC 2 on the Asmodeus lay
        // through her hull): while it rides, the container lies the way up
        // ITS CARRIER needs - not the way the freighter that will fetch it
        // later needs (dkPlaceCargo had turned it for her).
        if(c._rideUp == null) c._rideUp = dkNeedsUpsideDown(f.img, c.img);
        c.rollV = c._rideUp ? 1 : 0;
        rollSync(c);
        const st = dkSeat(f, c, dkRideIndex(f, c.rideSlot, c));
        c.x = st.x; c.y = st.y; c.vx = 0; c.vy = 0;
        // F177 (v435, Silvio, 6.12.2026: the SAC 2 on the Asmodeus warped in at
        // another speed than she did): it comes in on HER clock.
        if(f.warp > 0){ c.warpMax = f.warpMax; c.warp = f.warp; c.warpDrift = f.warpDrift; }
        if(f.warpOut > 0){ c.warpMax = f.warpMax; c.warpOut = f.warpOut;
          // F174 (M41): it leaves with her - not recovered, even though
          // its own jump ends in EV_LEFT like a container carried home.
          if(c.uid && c.loose) EV_FLAG['stolen:'+c.uid] = true; }
        c.warpX = c.x; c.warpY = c.y;
        continue;
      }
      // Sits on her dock point, on the outside of her hull: above a dock
      // on her top, below one on her keel.
      const p = dockPointN(f, c.rideSlot), ci = IMGS[c.img];
      const hc = ci ? ci.height*c.sc*0.5 : 0;
      const up = (p.ang === 270) || (p.ang !== 90 && p.y < f.y);   // the way the dock faces
      c.x = p.x; c.y = p.y + (up ? -hc : hc);
      c.vx = 0; c.vy = 0;
      if(f.warpOut > 0){ c.warpMax = f.warpMax; c.warpOut = f.warpOut;
        if(c.uid && c.loose) EV_FLAG['stolen:'+c.uid] = true; }   // F174, as above
      c.warpX = c.x; c.warpY = c.y;
    }
  }
}
function tickCarry(){
  for(const e of enemies) if(e.frRollP) frRollStep(e);   // F177 (frPose)
  for(const e of allies) if(e.frRollP) frRollStep(e);
  tickRiders();
  for(const e of enemies.concat(allies)) if(e.dockedTo) carryCargo(e);
  for(const c of enemies.concat(allies)){
    if(!c.carrier || c.dead || unitAlive(c.carrier)) continue;
    // F100 (v284): she jumped out with it - it left with her, no blast
    if(c.warpOut > 0){
      c.dead = true; c.lostCounted = true;
      let k = enemies.indexOf(c); if(k>=0) enemies.splice(k,1);
      k = allies.indexOf(c); if(k>=0) allies.splice(k,1);
      if(c.uid) EV_LEFT[c.uid] = true;
      continue;
    }
    // F173 (M39): a pirate shot down with a container in tow lets go of it;
    // the container drifts free where she died and is still ours to save.
    if(c.carrier && c.carrier.thief){
      c.carrier = null; c.carried = false; c.resBy = null;
      c.vx = 0; c.vy = 0; c.warpOut = 0; c.warpX = c.x; c.warpY = c.y;
      c.minY = c.y; c.maxY = c.y;
      c.scenery = false; c.guard = true;
      continue;
    }
    dropCargo(c);
  }
}
// v243 (F24, Silvio: "sie drehen sich nicht, sondern ändern schlagartig
// ihre Ausrichtung"): a ship that has to face the other way turns round
// over FACE_TURN_STEPS, the way a capital ship turns in her lane
// (capTurnStep, 57_turrets.js): turnP yaws the model, turnSq narrows the
// picture, turnC carries the mounts, and the heading flips at the end.
const FACE_TURN_STEPS = 150;
function faceTurn(e, wantLeft){
  const want = needsFlip(e.img, wantLeft);
  if(e._face){ e._face.want = want; return; }
  if(!!e.flip === want) return;
  e._face = {p:0, want:want};
}
function tickFaceTurns(){
  for(const list of [enemies, allies]) for(const e of list){
    const f = e._face;
    if(!f) continue;
    // Asked to face the way she already faces: the turn is off.
    if(!!e.flip === f.want && f.p === 0){ e._face = null; continue; }
    f.p = Math.min(1, f.p + 1/FACE_TURN_STEPS);
    const c = Math.cos(Math.PI*f.p);
    e.turnP = f.p; e.turnSq = (c < 0 ? -1 : 1)*Math.max(0.12, Math.abs(c)); e.turnC = c;
    // v244 (Silvio: the container slid across the deck and snapped back):
    // the cargo on her deck turns with her, the same turn on the same clock.
    const cg = e.dockedTo;
    if(cg){ cg.turnP = e.turnP; cg.turnSq = e.turnSq; cg.turnC = e.turnC; }
    if(f.p >= 1){
      e.flip = !e.flip; e.turnP = null; e.turnSq = null; e.turnC = null;
      // A small hull whose picture flips gets a half roll about her length
      // in 3D (f3dTurnRoll, 59_field3d.js) - right for a fighter coming
      // round, wrong here: the container has just yawed round with her. Its
      // roll state starts afresh (v245, Silvio: it rolled once more after).
      if(cg){ cg.flip = !cg.flip; cg.turnP = null; cg.turnSq = null; cg.turnC = null; cg._f3r = null; }
      // Changed her mind while turning: she turns back from here.
      e._face = (!!e.flip === f.want) ? null : {p:0, want:f.want};
    }
  }
}
const DOCK_ROLL_STEPS = 220;    // v254 (F51): her half roll, 2.2 s
function tickDocking(){
  tickFaceTurns();
  const all = enemies.concat(allies);
  // Containers nobody can come for any more. This runs before the wave end
  // test, so an abandoned container never holds the wave open.
  for(const c of all){
    if(!c.pickup || c.carried || c.stranded || c.dead || c.warp>0) continue;
    if(cargoStillWanted(c)) continue;
    const ours = cargoOurs(c);     // F107: before guard is dropped
    c.stranded = true; c.scenery = true; c.guard = false;
    // A freighter that died on its way here was already counted as lost.
    if(c.resBy && c.resBy.dead) c.lostCounted = true;
    else if(!c.lostCounted){ c.lostCounted = true; if(ours){ protLost++; guardLost = true; } }
    c.resBy = null;
    // F134: name the cargo nobody came back for
    if(typeof plogEvent === 'function') plogEvent(plogName(c)+' left behind', 'bad');
    SUB_MSGS.push({x:c.x, y:c.y-24, txt:'CARGO LEFT BEHIND', logTxt: plogName(c)+' LEFT BEHIND', life:170, ml:170,
                   ally:false, tone:ours ? 'bad' : 'good'});
  }
  for(const e of all){
    if(!e.dockTo || e.dead || e.warp>0) continue;
    const group = byId(e.dockTo);
    let t = group[0];
    if(t && t.type==='container') e.wantsCargo = true;
    if(!t || t.type==='container'){
      if(e.dockRes){
        // Decided: his container is gone, he does not look for another.
        if(!unitAlive(e.dockRes) || e.dockRes.carried || e.dockRes.stranded){
          leaveEmpty(e, true); continue; }
        t = e.dockRes;
      } else if(t){
        t = claimCargo(e);
      }
      if(!t){
        // Containers of this id may still be arriving - then wait.
        if(idPending(e.dockTo) || !evSeen(e.dockTo)) continue;
        leaveEmpty(e, !!e.wantsCargo);
        continue;
      }
    }
    e.vx = 0; e.vy = 0;
    // F99 (v283, Silvio: "zukunftssicher"): both hulls with their models'
    // dock data - the one procedure for every mission (31_dock.js).
    if(e.dockBeside == null && dkHas(e) && dkHas(t)){
      if(!dkApproach(e, t)) continue;
    } else {
      // Hulls without model dock data, and dockBeside (no dock at all):
      // the way it was before v283.
      let p = dockPoint(t), o = dockOffset(e);
      // F97 (v281): a container is met at the side that will touch her dock
      // (its top when she holds it under her keel), so it does not jump into
      // its seat (cargoSeat) when she takes it.
      if(t.type === 'container'){
        const _ci = IMGS[t.img], _hc = _ci ? _ci.height*t.sc*0.5 : 0;
        p = {x:t.x, y:t.y + (cargoDockUp(e) ? _hc : -_hc)};
      }
      // v262 (The Aftermath): dockBeside - she does not dock but comes up
      // alongside the end of the target that faces her, dockBeside units
      // above (-) or below (+) its centre (mission units), and holds there. Several ships
      // meeting one destroyer then stand side by side instead of stacking
      // on her one dock point (the three transports at the Pinnacle).
      if(e.dockBeside != null){
        const _ti = IMGS[t.img], _ei = IMGS[e.img];
        const _th = _ti ? _ti.width*t.sc*0.5 : 60, _eh = _ei ? _ei.width*e.sc*0.5 : 30;
        const _sd = (e.x < t.x) ? -1 : 1;
        p = {x:t.x + _sd*(_th*0.8 + _eh + 12*FIELD_K), y:t.y + e.dockBeside*FIELD_K};
        o = {x:0, y:0};
      }
      const dx = (p.x-o.x) - e.x, dy = (p.y-o.y) - e.y;
      const L = Math.hypot(dx, dy);
      e.vx = 0; e.vy = 0;
      // The field clamp can keep him off the exact spot. If he stops getting
      // closer while near enough, he docks where he is.
      if(e.dockBest==null || L < e.dockBest-0.05){ e.dockBest = L; e.dockStall = 0; }
      else e.dockStall = (e.dockStall||0) + 1;
      if(!(L <= 1 || (L <= DOCK_NEAR && e.dockStall > 60))){
        // v242 (F24): a ship always faces the way it flies - nothing in
        // FreeSpace flies backwards. A runner was turned to her escape before
        // she had loaded, and came at her container tail first. On her first
        // step she is simply set that way; after that she turns (v243).
        if(Math.abs(dx) > 2 && !(typeof frFlies === 'function' && frFlies(e) && e.dockBeside == null)){
          // F96 (v279): set without a turn only for a ship there from the
          // start (no jump); one that was seen arriving turns.
          if(!e._dockFaced && !(e.warpMax > 1)){ e.flip = needsFlip(e.img, dx < 0); e._dockFaced = true; }
          else { e._dockFaced = true; faceTurn(e, dx < 0); }
        }
        // F173: dockSpd, as in dkApproach (31_dock.js)
        const _ds = e.dockSpd ? e.dockSpd*FIELD_K : DOCK_SPD;
        // v429 (F177, Silvio, 6.12.2026: in M40 the Azrael's "nose stays
        // stubbornly left" even flying from top right to bottom left): the
        // Azrael has no model dock data, so she docks on this old path,
        // which only mirrors left/right and slides. One that flies like a
        // fighter steers here too: nose first, at her own turn rate.
        if(typeof frFlies === 'function' && frFlies(e) && e.dockBeside == null){
          frSteer(e, p.x - o.x, p.y - o.y, _ds*1.6);
          continue;
        }
        const sx = _ds*1.6, sy = _ds;
        e.x += Math.max(-sx, Math.min(sx, dx));
        e.y += Math.max(-sy, Math.min(sy, dy));
        continue;
      }
    }
    // Boarding: she stays on the spot for dockHold steps before the
    // dock counts. Lost in that time, nothing was taken.
    if(e.dockHold>0){
      t._boardBy = e;          // F89: her corners turn green while this holds
      // F174 (M40, Silvio: "Bitte drauf achten, dass beide gleich
      // ausgerichtet sind"): one that will take her ship along turns, while
      // she holds on, to face the way that ship faces - they jump as one.
      if(e.dockTake && t.type !== 'container'){
        const _left = !dkRight(t);
        if(flyLikeFighter(e)) dkFly(e, (t.ang || 0) + (_left ? Math.PI : 0));   // F177: by kind (F140), not the 30 m mark - Azrael, Chronos, Elysium
        else if(!e._face && needsFlip(e.img, _left) !== !!e.flip) faceTurn(e, _left);
      }
      if(e.holdT==null){
        e.holdT = e.dockHold;
        SUB_MSGS.push({x:e.x, y:e.y-28, txt:e.dockLabel||'BOARDING', life:e.dockHold, ml:e.dockHold,
                       ally:true, tone:'good'});
      }
      if(--e.holdT > 0) continue;
    }
    // Docked.
    EV_DOCK[e.uid] = true;
    if(!e.dockHold)
      SUB_MSGS.push({x:e.x, y:e.y-28, txt:'DOCKED', life:150, ml:150,
                     ally:true, tone:'good'});
    if(t.type==='container'){
      e.dockedTo = t; t.carrier = e; t.resBy = e;
      t.carried = true; t.guard = false; t.scenery = true;
      e.hasCargo = true;
      carryCargo(e);
    } else e.dockedOn = t;          // v202: docked to a ship (tickDockWarp)
    e.dockTo = null; e.dockRes = null;
    // A boarding party leaves with its prize: a jump, not a drive on.
    // F215 (M11 First Strike, fs1/sm1-10a: the Halkins docks at the Taranis'
    // bridge and tows her to the jump node at 20 m/s): dockTow - she does
    // not jump on the spot, she flies to the node with her prize on the
    // dock (tickTow keeps it there) and both jump in it together.
    if(e.dockHold && e.dockTow && t.type !== 'container' && !t.dead){
      e.dockedOn = t; t.towBy = e; t.towDx = t.x - e.x; t.towDy = t.y - e.y;
      t.vx = 0; t.vy = 0; t.captured = true;   // the capture lock stays: the prize keeps 15 % hull
      e.bef = {t:'depart', node:e.dockTow, vk:e.dockTowVk || 0.5}; e.wpI = 0;
      if(e.uid) ORD_DEFS[e.uid] = JSON.parse(JSON.stringify(e.bef));
      if(typeof plogEvent === 'function') plogEvent(plogName(e) + ' has ' + plogName(t) + ' in tow', 'good');
      continue;
    }
    // F223 (M18): dockStay holds her here too - the Dobbs and the Stern jumped
    // out with their containers before the traps went off.
    if(e.dockHold && !e.dockStay){
      // F174 (M40): dockTake - the ship she holds on goes with her, both
      // through one vortex (tickDockWarp pairs them) and facing the same
      // way, as she came up alongside (F101). A Shivan transport makes off
      // with the Ratna, or one of our freighters takes her out (Silvio,
      // 4.12.2026: "warpt der angedockte Azrael mit der Ratna raus").
      if(e.dockTake && t.type !== 'container' && !t.dead){
        e.dockedOn = t;
        t.warpOut = t.warpMax = 160; t.warpX = t.x; t.warpY = t.y;
        t.still = true; t.vx = 0; t.vy = 0;
        const _ours = allies.indexOf(t) >= 0, _byFoe = allies.indexOf(e) < 0;
        if(t.uid){
          // Taken by the enemy she is lost to us, not through.
          if(_ours && _byFoe) EV_TAKEN[t.uid] = true;
          else EV_LEFT[t.uid] = true;
        }
        t.jumpLogged = true;     // said here, not again when she is through
        if(typeof plogEvent === 'function')
          plogEvent(plogName(t) + (_ours && _byFoe ? ' was taken by ' : ' jumped out with ') + plogName(e),
                    (_ours === _byFoe) ? 'bad' : 'good');
      }
      e.warpOut = e.warpMax = 160; e.warpX = e.x; e.warpY = e.y;
      // Left, not lost: 'vernichtet' must not read the jump as a kill.
      if(e.uid) EV_LEFT[e.uid] = true;
      if(e.side==='ally') protSaved++;
      continue;
    }
    // v257 (Tombaugh): she stays on her dock until the script lets her go.
    if(e.dockStay){ e.crossing = 0; continue; }
    // Load first, then leave - facing the way she leaves (F24), unless she
    // steers herself from here on (F156).
    if(e.crossAfter){ e.crossing = e.crossAfter; dkCastOffTurn(e); }
    if(e.escaping && !(typeof frFlies === 'function' && frFlies(e))) faceTurn(e, false);   // v430: frSteer turns her
  }
}
function tickCapRam(){
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(!e.capRam || e.dead || e.warp>0 || e.rollT!=null) continue;
    // No engines, no drive. A ram course is a drive like any other, so the
    // engine subsystem stops it too - it used to run past this check, and a
    // crippled capital ship kept closing in (M19: the Mauler).
    if(hasSubsystems(e) && !subOK(e,'engines')) continue;
    let t=null, bd=1e9;
    for(const a of allies){
      if(a.dead || a.small) continue;
      const d=(a.x-e.x)*(a.x-e.x)+(a.y-e.y)*(a.y-e.y);
      if(d<bd){ bd=d; t=a; }
    }
    // Ziel weg, waehrend er anflog: ohne Kurs und ohne Fluchterlaubnis
    // haengt er sonst bis zum Wellenende am Rand. Er gibt den Rammkurs auf
    // und verhaelt sich wieder wie ein gewoehnlicher Gegner.
    if(!t){ e.capRam = 0; e.noFlee = false; continue; }
    // Direkter Kurs, ohne Halteposition - er will nicht schiessen.
    e.targetX = null;
    const dx=t.x-e.x, dy=t.y-e.y, L=Math.hypot(dx,dy)||1;
    // capRam ist die Fahrt selbst, nicht mehr ein Anstupser auf die Fahrt
    // eines anderen: tickEnemies() laesst einen Rammkurs jetzt in Ruhe.
    e.x += dx/L*e.capRam;
    // Nie weiter als der Rest, sonst schwingt er ueber die Hoehe hinaus und
    // pendelt daran vorbei.
    const vy = dy/L*e.capRam*CAP_RAM_CLIMB;
    e.y += (Math.abs(vy) > Math.abs(dy)) ? dy : vy;
    if(hullsBite(e, t, CAP_RAM_BITE)){
      // F154: she got there. Noted before she is taken off the field, so a
      // mission can tell this apart from a kill made in time.
      if(e.uid != null && typeof EV_RAM !== 'undefined') EV_RAM[e.uid] = true;
      t.hp -= Math.max(1, Math.round((t.maxHp||100)*RAM_PCT_CAPITAL));
      hullHit(e.x, e.y);
      triggerExpl(e.x, e.y, 'destroyer', e.faction, e);
      spawnShock(e.x, e.y, 170, 3.0, 0.024);
      SUB_MSGS.push({x:e.x, y:e.y-40, txt:'IMPACT', life:150, ml:150, ally:false});
      e.dead = true; e.hp = 0;
      enemies.splice(i,1);
    }
  }
}
// STR round 4 (M53 Abandon Hope, Silvio 13.12.2026): a capital ship of ours on a
// ram course against a hostile one (ramFoe). Same drive and the same bite
// as the hostile ram (tickCapRam). The blow costs her her life and holds the
// target's drive for ramHold seconds (crossHold) - her impact does it, no
// script. Her own height and place are hers alone while she is on course.
function tickAllyRam(){
  for(const a of allies){
    if(!a.ramFoe || a.dead || a.hp<=0 || a.warp>0 || a.rollT!=null) continue;
    const t = byId(a.ramFoe)[0];
    if(!t || t.dead || t.warp>0) continue;
    a.targetX = null; a.vy = 0; a.minY = HUD_H+10; a.maxY = MH-10;
    // The course is kept in a place of its own and written back every step:
    // other movers of an allied hull (drift, lanes) must not add to it, or
    // the closing time is anyone's guess.
    if(a._rx == null){ a._rx = a.x; a._ry = a.y; }
    const dx=t.x-a._rx, dy=t.y-a._ry, L=Math.hypot(dx,dy)||1;
    // She eases up to her speed over three seconds: coming out of the jump at
    // full speed in one step was a lurch (warpsim, M53).
    a._rv = Math.min(a.ramSpd, (a._rv||0) + a.ramSpd/(3*TICK_HZ));
    a._rx += dx/L*a._rv;
    const vy = dy/L*a._rv*CAP_RAM_CLIMB;
    a._ry += (Math.abs(vy) > Math.abs(dy)) ? dy : vy;
    a.x = a._rx; a.y = a._ry;
    a.warpX = a.x; a.warpY = a.y;
    if(hullsBite(a, t, CAP_RAM_BITE)){
      if(a.uid != null && typeof EV_RAM !== 'undefined') EV_RAM[a.uid] = true;
      t.crossHold = Math.round(a.ramHold*TICK_HZ);
      hullHit(a.x, a.y);
      // No explosion of our own here: her hull breaking up does that (a second
      // one read as two Typhons blowing up, Silvio 13.12.2026).
      spawnShock(a.x, a.y, 170, 3.0, 0.024);
      SUB_MSGS.push({x:t.x, y:t.y-40, txt:'ENGINES DOWN', life:300, ml:300, ally:false});
      a.ramFoe = null; a.hp = 0;
    }
  }
}
function tickDeathRoll(){
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(e.rollT==null) continue;
    if(deathRollTick(e)){
      e.hp = 0;
      // Ueber killEnemy, nicht daneben: dort haengen Punkte, Statistik,
      // Ticketwurf und die Bossmarkierung.
      killEnemy(e, i, e.rollAward!==undefined ? e.rollAward : true, e.rollDrop!==undefined ? e.rollDrop : true);
    }
  }
  // Ours die the same way; updateAllies() takes them off once they break.
  for(const a of allies) if(a.rollT!=null && deathRollTick(a)) a.hp = 0;
}
// Set by a mission with the Knossos in it (portal). Where the runners
// jump: a little inside the right edge, at the ring.
let portalOn = false;
const PORTAL_X = 670;
// portalIn (v163): the enemy comes THROUGH the Knossos - every ship that
// warps in does so out of the portal, in its turquoise vortex, instead of
// at the edge (M61, Shivans from the far side).
let portalIn = false;
const PORTAL_Y = 275;          // the ring's height (P1 stands at y 275)
const PORTAL_SPREAD = 70;      // arrivals scatter this far above and below
// A point inside the visible half of the Knossos ring. Read off the
// portal on the field, so it follows the sprite; without one it falls
// back to the old spot at the ring.
function portalPoint(){
  const p = enemies.find(function(o){ return o.img==='inknossos45deg' && !o.dead; });
  const img = p && IMGS[p.img];
  if(!img) return {x: PORTAL_X*FIELD_K, y: (PORTAL_Y + (Math.random()*2-1)*PORTAL_SPREAD)*FIELD_K};
  const rx = img.width*p.sc*0.5, ry = img.height*p.sc*0.5;
  const r = 0.15 + Math.random()*0.40;                 // well inside the ring
  const a = Math.PI*(0.62 + Math.random()*0.76);       // the left half only
  return {x: Math.min(MW-14, p.x + Math.cos(a)*rx*r), y: p.y + Math.sin(a)*ry*r};
}
// The middle of the ring, for a ship too large to come out anywhere else
// (the Sathanas, M77 v179).
function portalMiddle(){
  const p = enemies.find(function(o){ return o.img==='inknossos45deg' && !o.dead; });
  const img = p && IMGS[p.img];
  if(!img) return {x: PORTAL_X*FIELD_K, y: PORTAL_Y*FIELD_K};
  return {x: Math.min(MW-14, p.x - img.width*p.sc*0.08), y: p.y};
}
function portalArrive(e){
  if(!e || e.type==='asteroid' || e.type==='station' || !(e.warp>0)) return;
  const img = IMGS[e.img];
  const L = img ? img.width*e.sc : 20;
  // The vortex of an arrival stands 0.6 of the hull behind the centre
  // (fsWarp). It opens INSIDE the half ring of the portal (Silvio, v168:
  // not on its rim), at a point picked in the visible half of the ring's
  // ellipse, and the ship comes out to the left of it.
  const v = e.portalMid ? portalMiddle() : portalPoint();
  e.x = v.x - L*0.6;
  e.y = Math.max(HUD_H+30, Math.min(MH-30, v.y));
  e.warpX = e.x; e.warpY = e.y;
  e.portalWarp = true;
  // A capital ship drives on to the left of where it came out. Its station
  // must lie beyond the drift of the jump itself (0.3 a tick), or the ship
  // reaches it inside the vortex and the picture jumps (warpsim).
  if(e.targetX!=null) e.targetX = Math.min(e.targetX, e.x - (e.warp||0)*0.3 - 60);
}
function tickEscapers(){
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(!e.escaping || e.dead || e.warp>0) continue;
    // Dying, she is adrift: no more running, and she cannot get away
    // (Silvio, v183: one counted as escaped though she broke up first).
    if(e.rollT!=null) continue;
    // v249: escHit - she sits until somebody fires at her (the Omega and
    // the Rasputin, FS1 M4). escDelay then is the latest she sets off.
    if(e.fleeOnly && !e.fleeGo){ e.wasHit = false; continue; }
    if(e.escHit && !e.wasHit){
      if(e.escHold>0){ e.escHold--; continue; }
      if(!e.escHitCap) continue;
    } else if(!e.escHit && e.escHold>0){ e.escHold--; continue; }
    // v240: a runner that is to take a container along loads first and
    // runs after (the Bast and the Ma'at, FS1 M3); tickDocking drives her.
    if(e.dockTo) continue;
    // Kein Antrieb, keine Fahrt. Das war der Sinn des Subsystems.
    if(hasSubsystems(e) && !subOK(e,'engines')) continue;
    // F176 (Silvio, 4.12.2026: "Frachter fliegen nicht wie Kleinschiffe,
    // sondern einfach immer noch starr gerade aus"): a runner that flies
    // like a small ship (F140) and has a jump node in her mission makes for
    // the node the way a fighter would - she turns into her course a step
    // at a time (dkFly) and flies along her nose. Before, every runner slid
    // to the right edge at one height, whatever she was.
    if(e.escLeft && e.escaping > 0) e.escaping = -e.escaping;
    const _en = (!portalOn && typeof flyLikeFighter === 'function' && flyLikeFighter(e) &&
                 typeof MISSION_NODES !== 'undefined' && MISSION_NODES && MISSION_NODES.length)
                ? ((e.toNode && jnById(e.toNode)) || MISSION_NODES[0]) : null;
    if(_en){
      if(e.escD0 == null){
        e.escD0 = Math.hypot(_en.x*FIELD_K - e.x, _en.y*FIELD_K - e.y);
        // her heading read back out of the pose she is drawn in (F156), and
        // no mirror turn on top - dkFly is the one hand on the wheel
        e._face = null; e.head = (e.ang || 0) + (e.flip ? Math.PI : 0);
      }
      e._face = null;
      frSteer(e, _en.x*FIELD_K, _en.y*FIELD_K, Math.abs(e.escaping));   // F177: along her nose
      e.minY = e.y; e.maxY = e.y; e.vy = 0;     // nothing else moves her height
    } else if(typeof frFlies === 'function' && frFlies(e)){
      // F177: no node - she still turns towards her way out and flies along
      // her nose (to the portal or the right edge, at the height she had)
      if(e.escY0 == null){ e.escY0 = e.y; e._face = null; e.head = (e.ang || 0) + (e.flip ? Math.PI : 0); }
      const _ex = e.escLeft ? WX0 - 400 : (portalOn ? PORTAL_X*FIELD_K + 400 : WX1 + 400);
      const _x0 = e.x;
      frSteer(e, _ex, e.escY0, Math.abs(e.escaping));
      if(e.escX0 == null) e.escX0 = _x0;
      e.minY = e.y; e.maxY = e.y; e.vy = 0;
    } else e.x += e.escaping;
    // Erst weg, wenn der Rumpf ganz draussen ist - nicht wenn die Mitte
    // den Rand erreicht und das Heck noch im Bild steht.
    const _ei = IMGS[e.img];
    const _ew = _ei ? _ei.width*e.sc : 120;
    // With the Knossos on the field they jump at the portal, through its
    // own vortex, instead of at the edge. F176: one bound for a node jumps
    // inside it.
    const _atJump = _en ? !!jnAt(e.x, e.y, _en.id, JN_IN)
                  : e.escLeft ? (e.x - _ew*0.5 <= TRANS_EDGE_PAD)
                  : portalOn ? (e.x >= PORTAL_X*FIELD_K) : (e.x + _ew*0.5 >= MW - TRANS_EDGE_PAD);
    // F89: how far a runner has come towards her jump, for her corners
    if(e.escWarp && _en){
      const _d = Math.hypot(_en.x*FIELD_K - e.x, _en.y*FIELD_K - e.y);
      e.escF = e.escD0 > 0 ? Math.max(0, Math.min(1, 1 - _d/e.escD0)) : 1;
      if(_atJump) e.escF = 1;
    } else if(e.escWarp){
      if(e.escX0 == null) e.escX0 = e.x - e.escaping;
      const _jx = e.escLeft ? TRANS_EDGE_PAD + _ew*0.5 : (portalOn ? PORTAL_X*FIELD_K : MW - TRANS_EDGE_PAD - _ew*0.5);
      if(e.escLeft) e.escF = (e.escX0 > _jx) ? Math.max(0, Math.min(1, (e.escX0 - e.x)/(e.escX0 - _jx))) : 1; else
      e.escF = (_jx > e.escX0) ? Math.max(0, Math.min(1, (e.x - e.escX0)/(_jx - e.escX0))) : 1;
      if(_atJump) e.escF = 1;
    }
    if(e.escWarp && _atJump){
      // F173 (Silvio, 4.12.2026, M39: "Was heisst Iota 1 und 2 escaped? Warum
      // ist das als rot markiert?"): a freighter of ours that only looks like
      // a stranger until her scan (friend) leaves with her cargo - that is
      // good news, and she is no enemy that got away.
      if(e.friend){
        plogEvent(plogName(e)+' jumped out with her cargo', 'good');
        e.escaping = 0;
        EV_LEFT[e.uid] = true;
        e.warpMax = e.warpMax > 1 ? e.warpMax : 160; e.warpOut = e.warpMax;
        e.warpX = e.x; e.warpY = e.y;
        SUB_MSGS.push({x:e.x, y:e.y, txt:'CARGO SAFE', logTxt: plogName(e)+' JUMPED OUT WITH HER CARGO',
                       life:170, ml:170, ally:true, tone:'good'});
        continue;
      }
      plogEvent(plogName(e)+((portalOn && !e.escLeft) ? ' reached the portal' : ' reached the edge'), 'bad');
      if(portalOn && !e.escLeft){ e.portalWarp = true; e.portalOut = true; }
      e.escaping = 0;
      if(!e.invuln) escGone++;
      EV_LEFT[e.uid] = true;
      // warpMax set as well: a ship placed without a vortex has warpMax 1,
      // and a jump timed against 1 drew a glaring, inside-out vortex (M70).
      e.warpMax = e.warpMax > 1 ? e.warpMax : 160; e.warpOut = e.warpMax;
      e.warpX = e.x; e.warpY = e.y;
      // An untouchable ship leaving is the story, not a miss (the Azrael).
      if(!e.invuln)
        SUB_MSGS.push({x:e.x, y:e.y, txt:'TARGET ESCAPED', logTxt: plogName(e)+' ESCAPED',
                       life:170, ml:170, ally:false, tone:'bad'});
      continue;
    }
    // Ganz draussen heisst: die linke Kante hat den rechten Rand passiert.
    if(e.x - _ew*0.5 > WX1 + 8 || (e.x - _ew*0.5 > MW + 8 && !camSees(e.x, e.y, _ew))){
      escGone++;
      EV_LEFT[e.uid] = true;
      plogLoss('escaped', e);
      // F134: name her, the same way a ship reaching the jump point is named
      if(typeof plogEvent === 'function') plogEvent(plogName(e)+' escaped', 'bad');
      score = Math.max(0, score - Math.round((e.pts||200)*ESCAPE_PENALTY));
      SUB_MSGS.push({x:Math.min(e.x, CAM.x+camHalfW()*0.8), y:e.y, txt:'TARGET ESCAPED',
                     logTxt: plogName(e)+' ESCAPED', life:170, ml:170,
                     ally:false, tone:'bad'});
      enemies.splice(i,1);
    }
  }
}
// ── ESCAPE PODS INTO A HANGAR (F89, v268, v269) ─────────────
// A pod launched with land:'GA' flies into that ship's fighter bay the way
// a fighter flies: limited turn rate that builds up, the path following the
// nose. Since v269 it flies FreeSpace's own approach to the bay ($bayNN in
// the model, exported into the mounts as 'bays' by tools/pof/mkbays.py):
// to the path's first point, then from point to point, and at the last one
// it is drawn in - smaller and gone - and counts as rescued. Pods take the
// ship's bays in turn. A ship without bay paths falls back to her belly.
const POD_SPEED  = 2.9;    // a step; the Hermes, two thirds of an Apollo (F29)
const POD_TURN   = 0.055;  // rad a step at most
const POD_IN_T   = 40;     // steps to be drawn into the bay
const POD_BAY    = [0.50, 0.86];   // fallback bay: share of the hull box from the bow
const POD_BELOW  = 70;     // fallback: the approach starts at least this far under it
const POD_TURN_IN = 3;     // turn rate multiplier on the path itself
const POD_CATCH  = 30;     // this close to a path point she takes the next
const POD_IN_DEPTH = 0.5;  // how much deeper into her she goes after the last point
// A point of a bay path in world units, placed like dockPoint() places a
// dock: with her facing, her turn and her roll.
function podBayPt(t, q){
  const img = IMGS[t.img]; if(!img) return {x:t.x, y:t.y};
  const s = (t.flip ? -1 : 1)*(t.turnC != null ? t.turnC : 1);
  return {x:t.x + (img.width*t.sc*0.5)*q[0]*s,
          y:t.y + (img.height*t.sc*0.5)*q[1]*(t.rollC != null ? t.rollC : 1)};
}
function podPaths(t){
  const m = (typeof mountsFor === 'function') ? mountsFor(t.img) : null;
  return (m && m.bays && m.bays.length) ? m.bays : null;
}
// Fallback without bay paths: the middle of her belly.
function podBay(a, t){
  const b = eBox(t), f = a.bay || POD_BAY;
  const u = t.flip ? f[0] : 1 - f[0];
  return {x:b[0] + b[2]*u, y:b[1] + b[3]*f[1]};
}
// Where to steer to reach (gx, gy) without crossing her hull: round the
// nearer end of it when the straight line would go through.
function podAround(a, t, gx, gy){
  const b = eBox(t), m = 30;
  let hit = false;
  for(let k=1;k<8 && !hit;k++){
    const x = a.x + (gx - a.x)*k/8, y = a.y + (gy - a.y)*k/8;
    hit = x > b[0]-m && x < b[0]+b[2]+m && y > b[1]-m && y < b[1]+b[3]+m;
  }
  if(!hit) return {x:gx, y:gy};
  const endX = (Math.abs(a.x - b[0]) < Math.abs(a.x - b[0] - b[2])) ? b[0] - 120 : b[0] + b[2] + 120;
  const yOut = (gy < b[1] || gy > b[1] + b[3]) ? gy : (a.y < b[1] + b[3]*0.5 ? b[1] - 120 : b[1] + b[3] + 120);
  return {x:endX, y:yOut};
}
// F142 (M28): the ship this pod is to land in, but only once she is really
// there to be flown into - in the field, alive, and out of her own vortex.
// Before that the pod has no hangar and keeps crossing; if the ship is
// killed she loses it again and crosses on out, which is her escape.
function podHangar(a){
  const t = byId(a.landOn)[0];
  if(!t || t.dead) return null;
  if(t.warp > 0 || t.warpOut > 0) return null;
  return t;
}
// F142: turn a crossing pod onto her approach. Her crossing has to go, or
// tickCrossGuards would keep driving her while podFly flies her as well.
function podLandAim(a, t){
  a.landAimed = true;
  a.crossing = 0;
  // F216: a transport sent in by 'landen' keeps her own speed and turn
  if(!a.landOwn || !(a.spd > 0)){ a.spd = POD_SPEED; a.turn = POD_TURN; a.cs = 0; }
  else { a.cs = 0; a.turn = Math.max(a.turn || 0, POD_TURN*0.5); }
  a.head = a.landOwn ? (a.head != null ? a.head : 0) : Math.atan2(t.y - a.y, t.x - a.x) + (Math.random()*2-1)*0.5;
}
// Returns true when the pod is inside and has to leave the list.
function podFly(a){
  const t = byId(a.landOn)[0];
  if(a.landT != null){
    if(a.podHost){
      // v270: on through the opening along the path's last stretch, slowing,
      // and deeper into her - not shrunk on the spot
      a.cs *= 0.96; a.x += Math.cos(a.head)*a.cs; a.y += Math.sin(a.head)*a.cs;
      a.podD -= POD_IN_DEPTH/POD_IN_T;
    } else {
      // no bay paths: drawn into the belly, smaller each step
      const p = t ? a._inPt() : {x:a.x, y:a.y};
      a.x += (p.x - a.x)*0.18; a.y += (p.y - a.y)*0.18;
      a.sc = a.sc0 * Math.max(0.05, 1 - (POD_IN_T - a.landT)/POD_IN_T);
    }
    if(--a.landT > 0) return false;
    if(a.uid) EV_LEFT[a.uid] = true;
    if(a.guard && !a.protCounted){ a.protCounted = true; protSaved++; }
    // F134: name her in the log instead of a bare line (F89 pods landing)
    if(typeof plogEvent === 'function') plogEvent(plogName(a) + ' aboard', 'good');
    return true;
  }
  let wx, wy, want = 1, turnK = 1;
  const goIn = function(fn){ a.landT = POD_IN_T; a.sc0 = a.sc; a.invuln = true; a._inPt = fn; };
  if(!t || t.dead || t.warp > 0){
    // nowhere to go yet: drift on slowly along the nose
    wx = Math.cos(a.head); wy = Math.sin(a.head); want = 0.35;
  } else {
    const P = podPaths(t);
    let g;
    if(P){
      if(a.bayIx == null){ t._bayNext = (t._bayNext || 0); a.bayIx = t._bayNext % P.length; t._bayNext++; a.bayStep = 0; }
      const path = P[a.bayIx], last = path.length - 1;
      const q = podBayPt(t, path[a.bayStep]);
      if(Math.hypot(q.x - a.x, q.y - a.y) < POD_CATCH*(a.bayStep ? 1 : 2)){
        if(a.bayStep >= last){ const ix = a.bayIx; goIn(function(){ return podBayPt(t, P[ix][P[ix].length-1]); }); return false; }
        a.bayStep++;
      }
      const q2 = podBayPt(t, path[a.bayStep]);
      // v270: from the path's second point on she flies in the ship's depth,
      // easing towards the depth the path has there (never in front of her
      // near side, so she leaves the play plane without a jump)
      if(a.bayStep){
        if(!a.podHost){ a.podHost = t; a.podD = 1; }
        a.podD += (Math.min(1, path[a.bayStep][2]) - a.podD)*0.06;
      }
      // on the path she follows it; on the way to its start she goes round
      // the hull rather than through it.
      // F142 (M28): unless that start lies inside the hull. An Orion's bay
      // path begins well off her side (x share 3.5) and is flown round her;
      // a Typhon's begins at her middle and runs into the depth instead, so
      // going round it means circling her for ever - the pods did exactly
      // that until v353. A point inside her box is flown at straight.
      const _in = (function(){ const b = eBox(t);
        return q2.x > b[0] && q2.x < b[0]+b[2] && q2.y > b[1] && q2.y < b[1]+b[3]; })();
      g = (a.bayStep || _in) ? q2 : podAround(a, t, q2.x, q2.y);
      if(a.bayStep){ turnK = POD_TURN_IN; want = 0.6; }
    } else {
      const p = podBay(a, t), bh = eBox(t)[3], low = Math.max(POD_BELOW, bh*0.35);
      const below = a.y > p.y + low*0.5 && Math.abs(a.x - p.x) < low*0.8;
      g = below ? p : podAround(a, t, p.x, p.y + low);
      if(below){
        want = 0.5; turnK = POD_TURN_IN;
        const edge = eBox(t), reach = Math.max(0, edge[1] + edge[3] - p.y) + POD_CATCH;
        if(Math.hypot(p.x - a.x, p.y - a.y) < reach){ goIn(function(){ return podBay(a, t); }); return false; }
      }
    }
    const dx = g.x - a.x, dy = g.y - a.y, d = Math.hypot(dx, dy) || 0.001;
    wx = dx/d; wy = dy/d;
  }
  let df = Math.atan2(wy, wx) - a.head;
  while(df >  Math.PI) df -= Math.PI*2;
  while(df < -Math.PI) df += Math.PI*2;
  const tr = a.turn*turnK, tw = Math.max(-tr, Math.min(tr, df));
  a.tv = a.tv || 0;
  a.tv += Math.max(-tr*FLY_TURN_ACC, Math.min(tr*FLY_TURN_ACC, tw - a.tv));
  a.head += a.tv;
  want *= 1 - 0.3*Math.min(1, Math.abs(df)/1.2);   // slower in a hard turn
  a.cs += Math.max(-a.spd*FLY_ACC, Math.min(a.spd*FLY_ACC, a.spd*want - a.cs));
  a.x += Math.cos(a.head)*a.cs; a.y += Math.sin(a.head)*a.cs;
  const ps = poseFor(a.head, a.flip); a.ang = ps.ang; a.flip = ps.flip;
  return false;
}

// ── ESCAPE PODS OUT OF A HANGAR (F130, M24) ─────────────────
// The mirror of podFly: a pod with from:'GA' starts INSIDE that ship's
// fighter bay, comes out of the opening along the path's last stretch -
// growing, speeding up and rising out of her depth - then follows the bay
// path outwards point by point. Once clear of the path's outermost point
// she is free and crosses the field with her own cross speed.
const POD_OUT_T = 40;      // steps to come out of the opening
function podLaunchSet(a, sp){
  a.launchFrom = sp.from;
  // crossing counts in world units a step; a mission's cross is scaled by
  // FIELD_K and far too fast for a pod, so take only its direction.
  a.crossOut   = (sp.cross < 0 ? -1 : 1)*POD_SPEED;
  a.spd = POD_SPEED; a.turn = POD_TURN; a.cs = POD_SPEED*0.15;
  a.outT = POD_OUT_T;
  a.invuln = true;                      // untouchable until she is out
  a.sc0 = a.sc; a.sc = a.sc0*0.05;
  a.minY = HUD_H+20*FIELD_K; a.maxY = MH-20*FIELD_K;
  const t = byId(sp.from)[0], P = t ? podPaths(t) : null;
  if(t && P){
    t._bayOut = (t._bayOut || 0);
    a.bayIx = t._bayOut % P.length; t._bayOut++;
    const path = P[a.bayIx], last = path.length - 1;
    a.bayStep = Math.max(0, last - 1);  // the point she heads for next
    const q = podBayPt(t, path[last]), q2 = podBayPt(t, path[a.bayStep]);
    a.x = q.x; a.y = q.y;
    a.head = Math.atan2(q2.y - q.y, q2.x - q.x);
    a.podHost = t; a.podD = Math.min(1, path[last][2]);
  } else if(t){
    const p = podBay(a, t);             // no bay paths: out of her belly
    a.x = p.x; a.y = p.y; a.bayIx = null;
    a.head = (a.crossOut < 0) ? Math.PI : 0;
  }
}
// She is clear: hand her over to the ordinary crossing flight.
function podFree(a){
  a.launchFrom = null; a.podHost = null; a.podD = 1;
  a.sc = a.sc0 || a.sc; a.invuln = false;
  // F184 (M45): already aimed at her landing (the Soyakaze is there), she
  // must not cross as well - the crossing pushed her one way and her
  // approach the other, and she hung in front of the hangar for good.
  a.crossing = (a.landOn && a.landAimed) ? 0 : a.crossOut;
  a.flip = needsFlip(a.img, a.crossOut < 0);
  const ps = poseFor(a.head, a.flip); a.ang = ps.ang;
  return false;
}
function podLaunch(a){
  const t = byId(a.launchFrom)[0];
  if(!t || t.dead || t.warp > 0) return podFree(a);
  const P = (a.bayIx != null) ? podPaths(t) : null;
  const path = P ? P[a.bayIx] : null;
  if(a.outT > 0){
    a.sc = a.sc0*Math.max(0.05, 1 - a.outT/POD_OUT_T);
    a.cs += (POD_SPEED*0.6 - a.cs)*0.08;
    a.x += Math.cos(a.head)*a.cs; a.y += Math.sin(a.head)*a.cs;
    // stay at the opening's depth: she is inside her at this point and
    // must not be drawn in front of the hull (Silvio, 19.11.2026)
    if(path) a.podD += (Math.min(1, path[path.length-1][2]) - a.podD)*0.08;
    if(--a.outT > 0) return false;
    a.sc = a.sc0; a.invuln = false;
    if(!path) return podFree(a);
    return false;
  }
  // backwards along the bay path, point by point
  // Over her hull she stays at the hangar's depth and is hidden by it;
  // she rises into the play plane only once she is past her, so she comes
  // out from behind her instead of through her (Silvio, 19.11.2026). The
  // bay path's own depth jumps to the play plane at its second point from
  // the inside, and that point still sits over the hull.
  const b = eBox(t), m = 30*FIELD_K;
  const clear = a.x < b[0]-m || a.x > b[0]+b[2]+m || a.y < b[1]-m || a.y > b[1]+b[3]+m;
  const wantD = clear ? 1 : Math.min(1, path[path.length-1][2]);
  a.podD += (wantD - a.podD)*0.06;
  // out in the play plane and clear of her hull: she is free. The path's
  // outermost point lies far outside the ship (the Orion's is twice her
  // half length out) and is only the approach point for landing.
  if(clear && a.podD >= 0.97) return podFree(a);
  const q = podBayPt(t, path[a.bayStep]);
  if(Math.hypot(q.x - a.x, q.y - a.y) < POD_CATCH){
    if(a.bayStep <= 0) return podFree(a);
    a.bayStep--;
  }
  const g = podBayPt(t, path[a.bayStep]);
  const dx = g.x - a.x, dy = g.y - a.y, d = Math.hypot(dx, dy) || 0.001;
  let df = Math.atan2(dy/d, dx/d) - a.head;
  while(df >  Math.PI) df -= Math.PI*2;
  while(df < -Math.PI) df += Math.PI*2;
  const tr = a.turn*POD_TURN_IN, tw = Math.max(-tr, Math.min(tr, df));
  a.tv = a.tv || 0;
  a.tv += Math.max(-tr*FLY_TURN_ACC, Math.min(tr*FLY_TURN_ACC, tw - a.tv));
  a.head += a.tv;
  a.cs += Math.max(-a.spd*FLY_ACC, Math.min(a.spd*FLY_ACC, a.spd*0.7 - a.cs));
  a.x += Math.cos(a.head)*a.cs; a.y += Math.sin(a.head)*a.cs;
  const ps = poseFor(a.head, a.flip); a.ang = ps.ang; a.flip = ps.flip;
  return false;
}

const JN_IN = 0.55;            // how far into a node a ship flies before she jumps
// F163: a mission whose node is open for the player does not end on its own.
// Silvio, 1.12.2026: "Ich war noch etliche hundert Meter vom Knoten entfernt
// und wurde automatisch rausgewarpt. Ich will, dass der automatische Warpout
// nur im Sol-Knoten passiert, damit der Spieler gezwungen wird, zum Knoten zu
// fliegen." That was not the node jump at all but the ordinary end of a wave:
// the field went clear, so the wave was over wherever he happened to be.
function nodeJumpPending(){ return !!playerJumpNode; }
// F163: where our own small craft go once nothing is left to fight (Silvio,
// same day: "Alle kleinen Schiffe sollten nachdem alle Gegner zerstoert
// wurden zum Sol-Knoten fliegen."). A pseudo waypoint, so the ordinary
// flight model carries them there and smallFire holds its fire on it.
function nodeRunPoint(){
  if(!playerJumpNode || typeof jnById !== 'function') return null;
  if(typeof liveThreatCount === 'function' && liveThreatCount()) return null;
  const n = jnById(playerJumpNode);
  return n ? {x:n.x*FIELD_K, y:n.y*FIELD_K, pseudo:true} : null;
}
// F163 (Silvio, 1.12.2026, M33): "Das Spielerschiff sollte nur im Jumppoint
// herauswarpen koennen." While this holds a node's id the player may leave
// through that node - and only there. It narrows the older rule that he
// cannot jump out at all (18.11.2026): he can, in a node, once a mission
// has opened it with 'absprung'.
let playerJumpNode = '';
function _n_label(id){
  const n = (typeof jnById === 'function') ? jnById(id) : null;
  return (n && n.label) ? n.label : 'jump node';
}
// F177 (v426, Silvio, 5.12.2026: freighters fly "wie die Jaeger im Spiel
// (Nase immer in Flugrichtung, Kurven in jede Richtung, auch nach oben und
// unten, nur langsamer und mit weiteren Boegen"): a ship with loopPts flies
// her round for ever, on frSteer like every freighter - at her own turn
// rate, along her nose. She makes for the next corner once she is within
// her turning circle of this one, so she takes it in a curve.
function tickLoops(){
  for(const a of allies){
    if(!a.loopPts || a.dead || a.warp > 0 || a.warpOut > 0 || a.rollT != null) continue;
    a.vx = 0; a.vy = 0;
    const p = a.loopPts[a.loopI % a.loopPts.length];
    const spd = a.loopSpd*FIELD_K, rate = frFlies(a) ? frTurn(a) : DK_TURN;
    const d = frSteer(a, p[0], p[1], spd);
    if(d < Math.max(spd/rate, 6*FIELD_K)) a.loopI = (a.loopI + 1) % a.loopPts.length;
  }
}
function tickCrossGuards(){
  for(const a of allies.slice()){
    if(!a.crossing || a.dead || allies.indexOf(a)<0) continue;
    // v250 (F29): in her death roll she is lost, not on her way - with the
    // pod at its real speed she rolled off the edge and counted as rescued.
    if(a.rollT != null) continue;
    // F136 (M26): she has opened her vortex inside a node. Her crossing
    // stays set - it is what keeps the lane drive off her (moveLocked) -
    // but she must not travel any further: her place stands still and only
    // the picture drives into the vortex.
    if(a.warpOut > 0) continue;
    if(dkCastOffStep(a)) continue;           // F99 (v283): off the dock first
    // Out of her vortex she is already under way, but only as fast as she
    // is out of it (M25, the refugees of Vasuda Prime jump in and then
    // run): no standing start in the portal and no jump in her speed when
    // it closes, which is what warpsim watches for.
    const wk = (a.warp > 0 && a.warpMax > 1) ? Math.max(0, 1 - a.warp/a.warpMax) : 1;
    // F177 (Silvio, 5.12.2026): a freighter or transport flies like a
    // fighter - nose first towards her node (or straight on to her edge),
    // turning at her FreeSpace rate and moving only along her nose.
    if(typeof frFlies === 'function' && frFlies(a) && !(a.warp > 0)){
      const _fn = (a.toNode && typeof jnById === 'function') ? jnById(a.toNode) : null;
      if(a.crY0 == null) a.crY0 = a.y;
      frSteer(a, _fn ? _fn.x*FIELD_K : (a.crossing < 0 ? WX0 - 400 : WX1 + 400),
                 _fn ? _fn.y*FIELD_K : a.crY0, Math.abs(a.crossing)*wk);
    } else {
      // F136 (M26): a ship bound for a jump node angles towards it while she
      // runs. The climb is held well under her forward step, so she is never
      // seen sliding sideways - she looks where she flies (F24).
      if(a.toNode && typeof jnById === 'function'){
        const _n = jnById(a.toNode);
        if(_n){
          const _step = Math.abs(a.crossing)*wk;
          const _dy = _n.y*FIELD_K - a.y;
          // F162 (Silvio, 1.12.2026: "Delta springt nicht heraus, sondern
          // verlaesst das Spielfeld einfach indem es rechts unten aus dem
          // Bildrand fliegt statt im Jumppoint rauszuwarpen"). The cap used to
          // be half the forward step for everyone, which is at most 45 degrees
          // halved: the Ursas of M33 start at height 139 and their node sits
          // at 430, so over the 470 raster points of their run they could gain
          // 236 of the 291 they need and passed above it. The cap is there so
          // a ship is never seen sliding sideways - and one that flies like a
          // fighter (F139/F140) turns into its course with dkFly, so it does
          // not slide. Those may climb the full step, 45 degrees; a larger
          // hull that keeps its heading (F24/F101) stays at half.
          const _lim = _step * ((typeof flyLikeFighter === 'function' && flyLikeFighter(a)) ? 1 : 0.5);
          const _vy = Math.max(-_lim, Math.min(_lim, _dy*0.03));
          a.y += _vy;
          // F139: a hull smaller than a cruiser flies this leg like a fighter -
          // she looks where she is going and turns into her course, with the
          // same steering the dock approach uses (dkFly, 31_dock.js). A larger
          // one keeps the heading she had (F24, F101).
          if(typeof flyLikeFighter === 'function' && flyLikeFighter(a) && typeof dkFly === 'function'){
            dkFly(a, Math.atan2(_vy, a.crossing));
          } else if(typeof poseFor === 'function'){
            a.head = Math.atan2(_vy, a.crossing);
            const _ps = poseFor(a.head, a.flip);
            a.ang = _ps.ang; a.flip = _ps.flip;
          }
        }
      }
      a.x += a.crossing * wk;
    }
    // Inside the sphere is enough, she need not meet its middle (Silvio,
    // 23.11.2026). She opens her vortex there; the ordinary allied tick
    // runs it down and takes her off the field, and her cargo goes with
    // her because EV_LEFT is set here (tickRiders, F100).
    if(a.toNode && !a.warpOut && typeof jnAt === 'function' && jnAt(a.x, a.y, a.toNode, JN_IN)){
      a.warpMax = a.warpMax > 1 ? a.warpMax : 160;
      a.warpOut = a.warpMax; a.warpX = a.x; a.warpY = a.y;
      a.jumpLogged = true;              // the allied tick must not say it twice
      crossDone++; if(!a.emptyRun) protSaved++;
      if(a.uid) EV_LEFT[a.uid] = true;
      const _nend = (hullClass(a.img)==='ep') ? 'RESCUED'
                    : ((a.dockedTo || a.hasCargo || a.dockTo) ? 'DELIVERED' : 'ESCAPED');
      SUB_MSGS.push({x:a.x, y:a.y, txt:_nend, logTxt: plogName(a)+' '+_nend,
                     life:150, ml:150, ally:true, tone:'good'});
      if(typeof plogEvent === 'function')
        plogEvent(plogName(a) + ((hullClass(a.img)==='ep') ? ' rescued'
                  : ((a.dockedTo || a.hasCargo || a.dockTo) ? ' delivered' : ' escaped'))
                  + ' through the ' + (_n_label(a.toNode)), 'good');
      continue;
    }
    if(a.crossing > 0 ? (a.x > WX1+60 || (a.x > MW+60 && !camSees(a.x, a.y, 200))) : (a.x < WX0-60 || (a.x < -60 && !camSees(a.x, a.y, 200)))){
      if(a.dockedTo){ a.dockedTo.dead = true;
        const _ci = allies.indexOf(a.dockedTo);
        if(_ci>=0) allies.splice(_ci,1);
        const _ce = enemies.indexOf(a.dockedTo);
        if(_ce>=0) enemies.splice(_ce,1); }
      crossDone++; if(!a.emptyRun) protSaved++;
      if(a.uid) EV_LEFT[a.uid] = true;
      { const _fi = allies.indexOf(a); if(_fi>=0) allies.splice(_fi,1); }
      const _end = (hullClass(a.img)==='ep') ? 'RESCUED'
                   : (a.emptyRun ? 'LEFT EMPTY'
                   // F110 (v293): only a ship that carried something delivered it
                   : ((a.dockedTo || a.hasCargo || a.dockTo) ? 'DELIVERED' : 'ESCAPED'));
      SUB_MSGS.push({x:a.x, y:a.y, txt:_end, logTxt: plogName(a)+' '+_end,
                     life:150, ml:150, ally:true, tone:'good'});
      // F134 (Silvio, 21.11.2026): the log said only "Escaped" and never
      // which ship it was. Every one of ours that gets through is named.
      if(typeof plogEvent === 'function')
        plogEvent(plogName(a) + ((hullClass(a.img)==='ep') ? ' rescued'
                   : (a.emptyRun ? ' left empty'
                   : ((a.dockedTo || a.hasCargo || a.dockTo) ? ' delivered' : ' escaped'))), 'good');
    }
  }
  // Sind alle durch, ist der Auftrag erfuellt und die Welle raeumt nur noch auf.
  if(crossTotal && crossDone >= crossTotal) guardGone = true;
}

// Ein lebendes Fuehrungsschiff mit heilem Funkraum genuegt. Zerstoerte
// zaehlen nicht mehr mit - wer die Typhon mit heilem Funkraum abschiesst,
// waehrend der der Hatshepsut schon hin ist, bekommt trotzdem keinen
// Nachschub mehr.
let commsCut = false;
function enemyRadioAlive(){
  for(const e of enemies){
    if(e.dead || e.warp>0) continue;
    if(!hasSubsystems(e)) continue;
    if(subOK(e,'communication')) return true;
  }
  return false;
}
let commsSeen = false;
// Lebt noch ein Grosskampfschiff? Ohne eines gibt es keinen Funkraum, der
// zerstoert sein koennte - dann ist die Welle vorbei und nicht der Funk.
function enemyCapAlive(){
  for(const e of enemies)
    if(!e.dead && e.warp<=0 && hasSubsystems(e)) return true;
  return false;
}
function tickComms(){
  // F202 (GRUNDREGELN 7): communication has no effect of its own - a cut
  // radio room no longer stops the enemy's reinforcements.
  return;
  if(commsCut) return;
  if(enemyRadioAlive()){ commsSeen = true; return; }
  if(!enemyCapAlive()) return;
  // Ohne vorher gesehenen heilen Funkraum gibt es nichts abzuschalten.
  // Einwarpende Schiffe zaehlen dabei nicht, sonst feuert die Meldung in
  // der Luecke zwischen Ankunft und fertigem Warp.
  if(!commsSeen) return;
  commsCut = true;
  // Staffeln, die noch nicht da sind, kommen nicht mehr.
  let weg = 0;
  for(let i=spawnQ.length-1;i>=0;i--){
    const t = spawnQ[i].type;
    if(t && WING_TYPES[t]){ spawnQ.splice(i,1); weg++; }
  }
  notice('ENEMY COMMS DOWN', 'good');
}

function tickDefectors(){
  if(GS!=='playing') return;
  for(let i=allies.length-1;i>=0;i--){
    const a = allies[i];
    if(!a.defectAt || a.dead) continue;
    if(--a.defectAt>0) continue;
    allies.splice(i,1);
    defect(a);
  }
}

// ── STANDING ASTEROID FIELD ──────────────────────────────────
// Rocks that turn but do not travel. Everything mkEnemy('ast') builds
// drifts left and is cleaned up at the edge; these are marked scenery so
// the wave end ignores them, and the clearing beat pushes them off at the
// end like any other loose object.
function seedStaticField(n){
  for(let i=0;i<n;i++){
    const y = HUD_H+40+Math.random()*(MH-HUD_H-80);
    const a = mkEnemy('ast', null, y);
    if(!a) continue;
    a.x = 90+Math.random()*(MW-180);
    a.vx = 0; a.vy = 0;
    a.rotS = (Math.random()-0.5)*0.02;
    a.scenery = true; a.side='enemy'; a.warpMax = 1;
    enemies.push(a);
  }
}

// ── SPAWN OPTIONS ────────────────────────────────────────────
// Anything a queue entry wants to say about the ship it produces, applied
// in one place after the ship exists. Keeping it here means mkEnemy keeps
// its eleven branches and none of them grow a parameter list.
function applySpawnOpts(e, sp){
  if(!e || !sp) return;
  // Anything already in place when the wave opens: cargo sitting at a
  // depot, a gun platform guarding it. In the test both warped in, which
  // reads as reinforcements arriving rather than as scenery that was
  // always there.
  if(sp.noWarp){ e.warp=0; e.warpMax=1; }
  // A fixed position on the field. Without it the non-combatants keep the
  // spawn x of a ship that is expected to fly in from the right, and a
  // container that never moves simply stays off screen.
  if(sp.x!=null){ e.x=sp.x; e.warpX=sp.x; }
  // A disable job wants the ship to stay put. checkDisarmFlee() starts a
  // twelve second clock the moment the weapons are gone, so in the test
  // the cruiser began its jump out halfway through the task.
  if(sp.scenery) e.scenery = true;
  if(sp.capRam){
    e.capRam = sp.capRam; e.noFlee = true;
    // Volle Hoehe: ein Rammkurs muss steigen und sinken koennen. still
    // gilt nur fuer das Ziel, nicht fuer den Angreifer.
    e.minY = HUD_H+10; e.maxY = MH-10;
  }
  // FS1 round 4 (M19, the Lorkonius): an enemy may keep her dock order back
  // for the effect 'andocken' too (dockLater), as our convoys can (M55).
  if(sp.dockTo && sp.dockLater) e.dockPlan = sp;
  else if(sp.dockTo) e.dockTo = sp.dockTo;
  if(sp.dockHold) e.dockHold = Math.round(sp.dockHold*TICK_HZ);
  if(sp.dockTake) e.dockTake = true;   // F174 (M40): makes off with her prize
  if(sp.dockTow){ e.dockTow = sp.dockTow; e.dockTowVk = sp.dockTowVk || 0.5; }   // F215
  // F174 (M41): her cargo stays standing where she dies (tickRiders).
  if(sp.loose) e.loose = true;
  // F174 (M44): in the EMP field - seen, but on no sensor and silent
  // until her stage is revealed ('aufdecken').
  if(sp.hidden) e.hidden = true;
  if(sp.noDraw) e.noDraw = true;
  // vyMul (M58): a calmer drift up and down for a capital ship that patrols
  if(sp.vyMul && e.vy) e.vy *= sp.vyMul;
  if(sp.cruiseMul) e.cruiseMul = sp.cruiseMul;
  // STR round 3 (M45, Silvio 10.12.2026, the Ymir): seen in the field from
  // the start, but no bracket, no radar icon, no lock and no damage until
  // 'aufdecken' - every ship ignores her (hidden does that part).
  if(sp.veil){ e.hidden = true; e.veil = true; e.invuln = true; }
  if(sp.pickup) e.pickup = true;
  // Kein Auf und Ab: ein Rammstoss auf ein schwebendes Ziel ist Zufall.
  // still gilt dem Ziel, nicht dem Angreifer - und stand bisher unter der
  // capRam-Zeile, hat ihr also die volle Hoehe wieder weggenommen. Ein
  // Rammkurs traf dadurch nur, wenn er zufaellig auf der Hoehe seines
  // Zieles erschien, und zog sonst am Ziel vorbei bis an den linken Rand.
  // A height the mission gives is kept. assignStation() picks a free
  // lane on its own, which is right for ships that simply arrive. Set
  // before still, which pins the ship to whatever height it has.
  if(sp.fixY && !sp.capRam){ e.y = sp.y; e.warpY = sp.y; }
  if(sp.still){
    e.vy = 0;
    if(!e.capRam){ e.minY = e.y; e.maxY = e.y; }
  }
  // Eine Station, die der Spieler halten soll, ist ein Ort und kein Ziel.
  // Unverwundbar heisst hier: sie nimmt keinen Schaden und zaehlt nicht
  // fuer das Wellenende - sonst waere jede Welle mit ihr unbeendbar.
  if(sp.invuln){ e.invuln = true; e.scenery = true;
    // Scenery is no boss fight.
    if(e.type==='boss') bossAlive = false; }
  // Halb ausserhalb des Feldes: eine Arcadia ist groesser als der Schirm,
  // und das soll man sehen.
  if(sp.edge){
    const _ii = IMGS[e.img];
    const _iw = _ii ? _ii.width*e.sc : 400;
    e.x = MW + _iw*(sp.edge-0.5); e.warpX = e.x;
  }
  // Waits this many seconds before it sets off (the Azrael at the Iceni).
  if(sp.escDelay) e.escHold = Math.round(sp.escDelay*TICK_HZ);
  if(sp.escHit){ e.escHit = true; e.escHitCap = !!sp.escDelay; }
  // fleeOnly (STR round 3, M51): she sits until the mission says 'fliehen' - a
  // hit does not send her off (Silvio, 11.12.2026: the Freki must not run when shot).
  if(sp.fleeOnly) e.fleeOnly = true;
  // v249: a transport with engines and weapons to shoot out (FS1 M4).
  if(sp.subs){ e.subsOn = true; initSubsystems(e); }
  // STR round 3 (M51, Silvio 10.12.2026): the Hades has no subsystems to
  // target and none to destroy.
  if(sp.noSubs) e.subs = null;
  // STR round 4 (M53): the Hades has a fighterbay to read as well. It is no
  // subsystem of the game's five, so it is added as a sixth scan point where
  // her model keeps the bay (the dock point of her mount data).
  if(sp.bayScan && e.subs){
    const _d0 = ((typeof mountsFor === 'function' && mountsFor(e.img)) || {}).docks;
    const _b = _d0 && _d0[0];
    e.subs.push({id:'fighterbay', label:'FIGHTERBAY', dx:_b ? (_b.dx != null ? _b.dx : 0.24) : 0.24,
                 dy:_b ? (_b.dy != null ? _b.dy : -0.06) : -0.06, r:null, hp:1, maxHp:1, dead:false});
  }
  // F28 (v250): subs:'engines+weapons' keeps only the systems the mission
  // wants shot out, so a transport shows just those (FS1 strand).
  if(typeof sp.subs === 'string' && e.subs){
    const keep = sp.subs.split('+');
    e.subs = e.subs.filter(function(s){ return keep.indexOf(s.id) >= 0; });
  }
  // v253: systems already shot out when she arrives (the Taranis in First
  // Strike: Salvage, the second half of a split mission).
  if(sp.subsDown && e.subs){
    const down = String(sp.subsDown).split('+');
    for(const s of e.subs) if(down.indexOf(s.id) >= 0){ s.hp = 0; s.dead = true; }
  }
  if(sp.escLeft) e.escLeft = true;   // M59: a runner of the portal leaves to the LEFT edge
  if(sp.escape){
    e.escaping = sp.escape;          // Bildpunkte je Schritt nach rechts
    e.noFlee = true;                 // sie springt nicht, sie faehrt
    // Weit hinter der Wegschwelle: die Fahrt stoppt bei targetX, und wenn
    // targetX davor liegt, parkt das Schiff ausserhalb des Bildes.
    const _si = IMGS[e.img];
    const _sw = _si ? _si.width*e.sc : 120;
    e.targetX = MW + _sw*2;
    e.vx = 0; e.vy = 0;    // gefahren wird ueber tickEscapers, nicht ueber vx
    e.flip = needsFlip(e.img, !!sp.escLeft);
  }
  if(sp.disable) e.noFlee = true;
  // A stationary ship placed with x stays at x. Without this the station
  // drive takes it to the class's usual spot at the right.
  if(sp.still && sp.x!=null && !sp.capRam) e.targetX = sp.x;
  // stopX (v258, F64): she jumps in at x and slows to a stop here.
  if(sp.stopX!=null) e.targetX = sp.stopX;
  // F126 (v329, Silvio 18.11.2026: "einen klitzekleinen Sprung nach
  // hinten, sobald ihr Warpin abgeschlossen ist"). A capital ship glides
  // out of her vortex at 0.3 a tick for as long as her vortex lasts, so
  // she needs that much room in front of her station: reaching it inside
  // the vortex, she runs past it and is pulled back when the vortex
  // closes. portalArrive() has held to this rule since v168; an ordinary
  // arrival never did, and the room a ship needs is her own vortex length
  // - a juggernaut's is the longest there is (320 ticks, 96 units).
  // So the arrival point is moved out, never the station.
  // A ship with a mission order (bef, orders.js) is driven by that order
  // and arrives where the mission put her (Taranis in M7 was pushed out by
  // the stock cruiser station and came in far right of her place).
  const _ordered = sp.uid && typeof ORD_DEFS !== 'undefined' && ORD_DEFS[sp.uid];
  if(e.targetX != null && !sp.capRam && !sp.escape && !e.escaping && !(_ordered && sp.x != null)){
    // The same room portalArrive() leaves: the glide itself and 60 units
    // on top, so she still has a stretch to slow down on.
    const glide = (e.warp || 0)*0.3 + 60;
    if(e.x - e.targetX < glide){ e.x = e.targetX + glide; e.warpX = e.x; }
  }
  // shieldShow (v258, F66): untouchable, but she may be locked and fired
  // on - every hit makes her shield flare and none gets through.
  if(sp.shieldShow) e.shieldShow = true;
  if(sp.noFlak) e.noFlak = true;
  // Holds fire: scenery that is there to be seen, not fought (M69).
  if(sp.noFire) e.noFire = true;
  // The Lucifer in subspace (v170): no shield, reactors only, nothing
  // else to shoot at on her.
  if(sp.reactorOnly && e.reactors){
    e.bShield = 0; e.reactorOnly = true; e.noTarget = false;
    for(const r of e.reactors){ r.hp = r.maxHp = LUCI_REACTOR_HP_SUB; }
    // F164 (v402, Silvio 2.12.2026): "Phoenix V Raketen nuetzen mir nichts,
    // da ich die Reaktoren nicht aufschalten kann, denn sie sind keine
    // Subsysteme. Wenn du das noch mit einbauen kannst, dass ich sie auch
    // aufschalten und sie oben in der Leiste als RCT 1 bis 5 anzeigst, dann
    // kann ich vielleicht auch was ausrichten." So her subsystem list IS her
    // reactors - the same objects, not copies, so one health is read and hurt
    // everywhere. Each gets a name of its own; none of them is one of the
    // five standard ids, and subOK() answers true for an id a hull does not
    // carry, so her guns and her drive are untouched by this.
    e.subs = e.reactors;
    for(let i=0;i<e.reactors.length;i++){
      e.reactors[i].id = 'rct'+(i+1);
      e.reactors[i].label = 'RCT '+(i+1);
    }
  }
  // Her reactors to be scanned (M71): they become her scan points.
  if(sp.scanReactors && e.reactors){
    e.subs = e.reactors.map(function(r, i){
      return {id:'reactor', label:'REACTOR '+(i+1), dx:r.dx, dy:r.dy, hp:1, maxHp:1, scanT:0, scanned:false};
    });
    e.scanSubs = true; e.noTarget = true;
  }
  // faceRight (F162, M33): the mirror of faceLeft on our own side (M24).
  // A hostile hull is turned to the left when it is set down, and the
  // departure vortex opens ahead of the bow (F160) - so a jump node to her
  // right would sit behind her stern. The Lucifer stands left of the Sol
  // node and looks at it.
  if(sp.faceRight) e.flip = needsFlip(e.img, false);
  // Drives straight across to the left and out (M74).
  if(sp.crossLeft){ e.crossLeft = sp.crossLeft; e.fleeFree = true; }
  if(sp.subDrift) e.subDrift = true;
  // F164 (M34): a timed crossing to the RIGHT for a hostile capital ship.
  // Our own side has had this since M32 (crossSecs/crossDir); a hostile one
  // could only drive left and without a clock (crossLeft). Her place comes
  // from the clock and not from a speed, so the two can never drift apart:
  // she sets off with her flank on the left edge and reaches the right edge
  // exactly as the time runs out. That is what keeps her whole hull in the
  // picture for the whole mission (Silvio, 2.12.2026: "Sie soll nirgendswo
  // aus dem Bild herausragen. Ihr kompletter Rumpf ist die gesamte Mission
  // ueber sichtbar." and "Timerdauer und ihre Geschwindigkeit sollten
  // passen, damit sie weder ueber den rechten Bildrand hinaus schiesst,
  // noch mitten in der Spielfeldmitte herauswarpt").
  if(sp.crossSecs){
    const _ti = IMGS[e.img];
    const _tw = _ti ? _ti.width*e.sc*0.5 : 200;
    e.x = (sp.crossFrom != null) ? sp.crossFrom*FIELD_K : _tw + TRANS_EDGE_PAD;   // crossFrom: M57, the Iceni starts part way
    e.warpX = e.x; e.warpY = e.y;
    e.crossEnd = MW - _tw - TRANS_EDGE_PAD;
    e.crossV = (e.crossEnd - e.x) / (sp.crossSecs*TICK_HZ);
    e.crossTimed = true;
    // Reaching Sol is her escape, and it costs us nothing extra - the
    // mission's own clock has already decided the outcome.
    e.fleeFree = true;
  }
  // noHold: a ship driving across that does not keep the wave going (the
  // nine Sathanas in 78). crossWarp: she jumps out near the left edge.
  if(sp.noHold) e.noHold = true;
  if(sp.crossWarp){ e.crossWarp = true; e.withdrawn = true; }
  // warpT: a slower arrival, in seconds - a juggernaut takes her time
  // coming out of the portal (v178, M77).
  if(sp.warpT){ e.warp = e.warpMax = Math.round(sp.warpT*TICK_HZ); e.warpDrift = 0.05; e.fireInWarp = true;
    // Her main guns start charging as she comes through, not at random.
    for(const b of (e.beams||[])) if(b.large && b.state==='idle') b.timer = 1; }
  if(sp.crossAfter) e.crossAfter = sp.crossAfter;
  if(sp.portalMid) e.portalMid = true;
  // beamFocus: her guns go for this ship first (the Hatshepsut, M77).
  if(sp.beamFocus) e.beamFocus = sp.beamFocus;
  // fireOnly (F142, M28): her guns are for the beamFocus list and for
  // nothing else. Without it a capital falls back to the nearest reachable
  // target, so the Lucifer at Aquilae would turn on the Hope as she warps
  // in - Silvio, 25.11.2026: "Die Lucifer sollte die Hope aber ignorieren
  // und sich nur auf die Station konzentrieren."
  if(sp.fireOnly) e.fireOnly = true;
  // beamMul (v257, Tombaugh): her beams hit this many times harder - the
  // Lucifer that wiped out a station and its fleet in one strike.
  if(sp.beamMul) e.beamMul = sp.beamMul;
  // bombard (M25): she burns a planet in the background, drawn under the
  // hulls. beamsWhenCalled: her own guns wake only once the player has
  // called in a capital ship.
  if(sp.bombard) e.bombard = sp.bombard;
  if(sp.beamsWhenCalled) e.beamsWhenCalled = true;
  // ghost: scenery shots pass through, no lock and no subsystems (M78).
  if(sp.ghost){ e.ghost = true; e.noTarget = true; e.subs = null; }
  if(sp.gasBeams) e.gasBeams = true;
  // Nobody carries a shield in subspace (Silvio).
  if(waveMod==='subspace' && e.maxSh){ e.maxSh = 0; e.sh = 0; }
  // A jump nobody can stop: there is no navigation subsystem to shoot.
  if(sp.navProof && e.subs) e.subs = e.subs.filter(function(s){ return s.id!=='navigation'; });
  // A run nobody can stop: no engines to shoot either.
  if(sp.engineProof && e.subs) e.subs = e.subs.filter(function(s){ return s.id!=='engines'; });
  // Held above her hull floor for the whole wave: she is not to die here.
  if(sp.noKill) e.keepAlive = true;
  if(sp.unhurt) e.unhurt = true;           // FS1 round 2 (M7): untouchable, not scenery
  if(sp.fleeFree) e.fleeFree = true;
  // F195 (M53, Silvio 13.12.2026): her guns and beams leave the player alone.
  if(sp.noPlayer) e.noPlayer = true;
  // Jumps as soon as it reaches the right edge instead of driving out.
  if(sp.escWarp) e.escWarp = true;
  // To be taken, not destroyed: held above the hull floor until the
  // capture happens or is called off ('kapern', 'freigeben').
  // v253: and she does not jump away when her guns are shot out - that is
  // how she is taken (the Taranis, the Ramses).
  if(sp.capture){ e.captureLock = true; e.noFlee = true;
    // F185 (M48): capture:'stay' - taken, she stays in the field as in the
    // original (the Repulse) instead of jumping away with her captors.
    if(sp.capture === 'stay') e.captureStay = true; }
  // Scanned before it may die: the scan is the point of it.
  if(sp.scanFirst) e.scanLock = true;
  // v253: cargo that rides on a freighter from the start (Shieldbreaker):
  // ride is the freighter's id, slot which of her dock points.
  if(sp.ride){ e.rideId = sp.ride; e.rideSlot = sp.slot || 0; }
  // F94 (v278): drawn larger in this mission (M18's containers next to
  // the GTA freighters, Silvio)
  if(sp.big) e.sc *= sp.big;
  // F99 (v283): a container waits the way up its freighter needs it
  // (upside down under a Poseidon's arms) - set before it is ever seen
  dkPlaceCargo(e, sp.uid || e.uid);
  // F96 (v279): like our own ships (F53), one that comes to dock leaves her
  // vortex already facing her target - else she snapped round on her first
  // step (the Taurus in M18). An escaper turns to her escape later, visibly.
  if(sp.dockTo){
    const _t = byId(sp.dockTo)[0];
    if(_t){ e.flip = needsFlip(e.img, _t.x < e.x); e._dockFaced = true;
      // same as for our own ships: her heading goes with the way she faces,
      // else a flier turns on the spot after her vortex closes (M56 Triton)
      if(sp.warpIn){ e.ang = 0; e.head = (spriteFacing(e.img) === 'right') !== e.flip ? 0 : Math.PI; } }
  }
  // v253: goes up with a blast wave that hurts (Pandora's Box, Silvio).
  if(sp.shock) e.shockDeath = true;
  // v253: our wingmen leave her alone until somebody fires on her.
  if(sp.spare) e.spare = true;
  if(sp.friend) e.friend = true;   // F173 (M39): one of ours until scanned
  // F173: a slower approach to her dock (M35); a pirate freighter (M39).
  if(sp.dockSpd) e.dockSpd = sp.dockSpd;
  if(sp.thief) e.thief = true;
  if(sp.unarmed) e.unarmed = true;
  // Scanned subsystem by subsystem, see tickSubScan().
  if(sp.scanSubs && e.subs){ e.scanSubs = true; e.noTarget = true;
    for(const s of e.subs){ s.scanT = 0; s.scanned = false; } }
  // Unshielded on purpose. Vasudan fighters carry none in the early part
  // of FS1, and the wave says so rather than the ship class deciding.
  if(sp.noShield){ e.maxSh = 0; e.sh = 0; e.noShield = true; }
  // neutral in the original file: silent until the player fires on her (Silvio, 16.12.2026)
  if(sp.holdFire || sp.silent) e.holdFire = true;
  if(sp.silent) e.silent = true;   // neutral in the original: never fires, even when hit (Silvio, 16.12.2026)
  // v241 (F23): before the fleets have shields (FS1, mission 9) no fighter
  // or bomber carries one - the Shivans excepted, theirs is the point.
  if(typeof eraShieldsOff === 'function' && eraShieldsOff() && e.faction!=='shivan' && (e.type==='fighter' || e.type==='bomber')){ e.maxSh = 0; e.sh = 0; }
  // A runner is counted, so the wave can tell how many got away.
  if(sp.runner) e.runner = true;
  // A ship that has lost its drive and is only there to be defended.
  if(sp.still){ e.vx = 0; e.vy = 0; e.still = true; }
  // v275 (F89): a transport that sends Phidias drones to repair a ship.
  if(sp.repair && typeof repairSetup === 'function') repairSetup(e, sp);
  // hull: a lighter or heavier build of the hull, bar and all (the comm
  // nodes in 78, v177) - unlike hp below, which is damage.
  if(sp.hullMul){
    e.hp = Math.max(1, Math.round(e.hp*sp.hullMul));
    e.maxHp = e.hp;
  }
  // F195 (M54): tougher subsystems only (the Hades' weapons and jump drive
  // must be bombed, not nibbled away by the wingmen). hullMul leaves them alone.
  if(sp.subMul && e.subs) for(const s of e.subs){ s.maxHp = Math.round(s.maxHp*sp.subMul); s.hp = s.maxHp; }
  // Damaged on arrival. maxHp is deliberately left alone so the hull bar
  // shows the ship as hurt rather than as small.
  if(sp.hpMul){
    e.hp = Math.max(1, Math.round(e.hp*sp.hpMul));
    // Above one the bar has to grow with the hull, or the ship arrives
    // reading as over full. Below one maxHp stays where it is on purpose,
    // so a damaged ship looks damaged rather than small. Subsystems are
    // laid out before this runs and keep their original size either way,
    // which is the point for a disable job: the same 492 points of system
    // work, but more hull to absorb what misses.
    if(sp.hpMul>1) e.maxHp = Math.max(e.maxHp, e.hp);
    // The shield has to come down with it. A fighter carries 48 hull and
    // 30 shield, so leaving the shield at full would make an hpMul of
    // 0.40 mean 63 % of the real toughness rather than 40 %. maxSh is
    // lowered as well, otherwise it simply recharges back to full within
    // three seconds and the whole thing is undone.
    if(e.maxSh){
      e.maxSh = Math.max(1, Math.round(e.maxSh*sp.hpMul));
      e.sh = e.maxSh;
    }
  }
  if(sp.fac) e.faction = sp.fac;
  // A fighter to be scanned stays a fighter you can lock (the unknowns,
  // FS1 M5); everything else is cargo and only scanned.
  if(sp.scan){ e.scan = true;
    if(e.type!=='fighter' && e.type!=='bomber') e.noTarget = true; }
  // Arrives with only this share of her hull; the bar shows the damage.
  if(sp.hurt) e.hp = Math.max(1, Math.round(e.maxHp*sp.hurt));
  // An installation that fights: its guns fire, and it has subsystems
  // to shoot them out. It never runs, it has nowhere to go.
  if(sp.armed){ e.armed = true; e.subsOn = true; e.noFlee = true; initSubsystems(e); }
  // Stays and fights on with her guns gone instead of running.
  if(sp.noFlee) e.noFlee = true;
  // Tiefenversatz fuer mehrere Grosskampfschiffe derselben Kennung.

  // Eigenes Hoehenband, damit mehrere Schiffe derselben Kennung nicht
  // durch dasselbe Feld wandern und aneinander abprallen.
  // Volle Hoehe fuer alle, aber versetzt gestartet und in wechselnder
  // Richtung: sie schweben aneinander vorbei statt uebereinander.
  // Tiefenversatz aus der eigenen Breite: er muss die Summe der halben
  // Breiten uebersteigen, sonst greift separateCapitals() dauernd ein und
  // die Schiffe schubsen sich gegenseitig aus ihrer Bahn. Teilen sie sich
  // keinen Bildraum, waehlt assignStation() die Hoehe frei - und alle
  // nutzen das ganze Feld.
  if(sp.capIndex){
    const _ci = IMGS[e.img];
    const _cw = _ci ? _ci.width*e.sc : 120;
    e.targetX = (e.targetX!=null ? e.targetX : e.x) - sp.capIndex*(_cw + 16);
  }
  if(sp.disable){
    disableTarget = e;
    e.disableTgt = true; e.disableMet = false;
    // Die Subsysteme stehen zu diesem Zeitpunkt schon, also werden sie
    // nachtraeglich umgesetzt statt initSubsystems zu verzweigen.
    if(e.subs){
      const dh = Math.max(30, Math.round(e.maxHp*DISABLE_SUB_FRAC));
      for(const s of e.subs){ s.hp = dh; s.maxHp = dh; }
    }
  }
}

// ── TEST WAVES ───────────────────────────────────────────────
// Reached with ?test=1 appended to the URL. Three short waves, each
// showing one group of the new systems, so a fault can be placed without
// guessing which of nine changes caused it.
//   1  arrival rule and damaged arrivals
//   2  non-combatants, scanning, standing asteroid field
//   3  defector and a cruiser that has to be disabled
// ?test=1 through ?test=4 all switch test mode on; the number chooses
// which of the four waves the run opens with, so the crossfire in wave 4
// does not have to be reached by playing the three before it.
// Review switches for the interface work, and for nothing else.
// ?ships=N opens N hulls from the start, ?ui=1 puts one ticket of every
// class in hand and ?wpn=1 opens every weapon, so any panel can be looked
// at without playing up to it first. None of them touches a rule the panel
// is being judged on.
const UI_SHIPS_MATCH = /[?&]ships=([1-9])/.exec(location.search);
// ?ship=<hull> starts in that hull, for testing (v192), e.g. &ship=bosekhmet.
const TEST_SHIP_MATCH = /[?&]ship=([a-z0-9]+)/.exec(location.search);
function testShip(){
  if(!TEST_SHIP_MATCH) return;
  const k = TEST_SHIP_MATCH[1];
  if(PLAYER_SHIPS.some(function(s){ return s.key === k; })) applyShip(k);
}
const UI_SHIPS   = UI_SHIPS_MATCH ? parseInt(UI_SHIPS_MATCH[1],10) : 1;
const UI_TICKETS = /[?&]ui=1/.test(location.search);
const UI_START_PTS = 20000;     // v202: what ?ui=1 starts with, to call support
// ?wpn=1 opens every weapon whatever the score. Separate from ?ui=1 on
// purpose, so the locked rows can still be looked at with ui alone.
const UI_WEAPONS = /[?&]wpn=1/.test(location.search);

// v208: test=5 is the test area (buildTestWave(5)), a free exercise that
// does not rotate with the other four.
const TEST_MATCH = /[?&]test=([1-5])/.exec(location.search);
const TEST_MODE  = !!TEST_MATCH;
const TEST_FIRST = TEST_MATCH ? parseInt(TEST_MATCH[1],10) : 1;

function testWing(q, t, type, spr, fac, count, wid, hpMul){
  const half=(count-1)*WING_SPACING*0.5;
  const mid=HUD_H+80+Math.random()*(H-HUD_H-160);
  for(let k=0;k<count;k++){
    q.push({time:t+k*WING_STAGGER, type:type, spr:spr, wing:wid, fac:fac,
            hpMul:hpMul||0, y:mid-half+k*WING_SPACING});
  }
}

function buildTestWave(n){
  // Everything getWaveDef normally sets has to be set here too, or the
  // previous wave leaves its state behind.
  currentEra = 'fs2';
  missionOrig = 0;
  waveFeud = false;
  currentFaction = 'ntf';
  waveLive = 8;
  fleeTotal = 0; fleeEscaped = 0;
  guardWanted = false; guardSpawned = false; guardLost = false;
  guardClass = 'cruiser'; guardFrac = GUARD_HULL_FRAC; guardReward = 'cruiser';
  astAim = false; transitSecs = 0; guardGone = false;
  astStreamCd = AST_STREAM_MEAN;
  empOut = 0; empWarn = 0; empNext = 0;
  BOMB_PORTALS = []; bombRaidLeft = 0; bombRaidCd = 99999;
  reinfAt = 0; reinfDone = true;
  gateWings = true; gateWing = 0;
  disableTarget = null;
  waveMod = MOD_NONE;
  const q = [];

  if(n===1){
    // Eve of Destruction in miniature: four wings of damaged Vasudan
    // fighters, arriving one after the other. Hull runs 30/40/35/50 % so
    // the wave gets harder without a single extra ship.
    testWing(q, 60,  'fi_ntf', 'fianubis', 'vasudan', 2, ++wingSeq, 0.40);
    testWing(q, 200, 'fi_ntf', 'fianubis', 'vasudan', 2, ++wingSeq, 0.30);
    testWing(q, 340, 'fi_ntf', 'fianubis', 'vasudan', 3, ++wingSeq, 0.35);
    testWing(q, 480, 'fi_ntf', 'fianubis', 'vasudan', 3, ++wingSeq, 0.50);
  }
  else if(n===2){
    // Small Deadly Space in miniature. One freighter that runs when hit,
    // three containers to scan, three sentry guns that cannot come to the
    // player, and a standing field to fly through.
    waveMod = 'astfield';
    // The freighter still flies in from the right: it is passing through,
    // which is why catching it is the job. Everything else belongs to the
    // depot and is standing there when the wave opens.
    q.push({time:40, type:'freighter', spr:'frbast', fac:'vasudan', y:H*0.35});
    q.push({time:1, type:'container', spr:'fcvc3', fac:'vasudan',
            x:W*0.62, y:H*0.50, scan:1, noWarp:1});
    q.push({time:1, type:'container', spr:'fcvc3', fac:'vasudan',
            x:W*0.72, y:H*0.66, scan:1, noWarp:1});
    q.push({time:1, type:'container', spr:'fcvc3', fac:'vasudan',
            x:W*0.58, y:H*0.80, scan:1, noWarp:1});
    q.push({time:1, type:'sentry', spr:'sgtrident', fac:'shivan',
            x:W*0.86, y:H*0.30, noWarp:1});
    q.push({time:1, type:'sentry', spr:'sgtrident', fac:'shivan',
            x:W*0.88, y:H*0.58, noWarp:1});
    q.push({time:1, type:'sentry', spr:'sgtrident', fac:'shivan',
            x:W*0.84, y:H*0.82, noWarp:1});
    testWing(q, 500, 'fi_ntf', 'fibasilisk', 'shivan', 2, ++wingSeq, 0);
  }
  else if(n===5){
    // v208: the test area (Silvio). A free exercise for the real sizes, the
    // camera, the overview and the markers at the edge: capital ships of
    // both sides and fighters, the Shivan wings coming in the middle of the
    // field again and again. Places in the old 800 x 500 field, scaled to
    // the mission area like every mission.
    currentFaction = 'shivan';
    waveLive = 12;
    gateWings = false;
    waveTitle = 'TEST AREA'; titleT = TITLE_TIME;
    // the two lines about a kilometre apart, the player behind her own
    q.push({time:1,  type:'ally', allyId:'ter_orion',  spr:'deorionright', x:W*0.30, y:H*0.30});
    q.push({time:1,  type:'ally', allyId:'ter_deimos', spr:'codeimos',     x:W*0.40, y:H*0.74});
    q.push({time:1,  type:'ally', allyId:'ter_aeolus', spr:'craeolus',     x:W*0.45, y:H*0.52});
    q.push({time:40, type:'de_sh', spr:'deravana', fac:'shivan', x:W*0.74, y:H*0.30});
    q.push({time:50, type:'co_sh', spr:'comoloch', fac:'shivan', x:W*0.66, y:H*0.76});
    q.push({time:60, type:'cr_sh', spr:'crcain',   fac:'shivan', x:W*0.58, y:H*0.46});
    q.push({time:70, type:'cr_sh', spr:'crlilith', fac:'shivan', x:W*0.60, y:H*0.60});
    const TA_FI = ['fidragon', 'fimanticore', 'fibasilisk', 'fiscorpion'], TA_BO = ['bonahema', 'boseraphim'];
    for(let k = 0; k < 24; k++){
      const bo = (k % 3 === 2), wid = ++wingSeq, t0 = 120 + k*1400;
      const spr = bo ? TA_BO[k % TA_BO.length] : TA_FI[k % TA_FI.length];
      const y0 = H*(0.25 + 0.5*Math.random());
      for(let i = 0; i < 3; i++)
        q.push({time:t0 + i*WING_STAGGER, type:bo ? 'bo_sh' : 'fi_sh', spr:spr, wing:wid, fac:'shivan',
                x:W*(0.42 + 0.10*Math.random()), y:y0 + (i-1)*WING_SPACING});
    }
  }
  else if(n===4){
    // Out of the Dark, Into the Night in miniature, and the only test for
    // the crossfire. Vasudans first, then the unknowns, who go for the
    // Vasudans rather than for the player. FS1 rules are on: the cruiser
    // has no beam, and only the Vasudans fly without a shield.
    currentEra = 'fs1';
    waveFeud = true;
    waveLive = 12;
    testWing(q, 60,  'fi_ntf', 'fianubis', 'vasudan', 3, ++wingSeq, 0);
    testWing(q, 90,  'fi_ntf', 'fihorus',  'vasudan', 3, ++wingSeq, 0);
    testWing(q, 400, 'fi_ntf', 'fibasilisk', 'shivan', 3, ++wingSeq, 0);
    // Gating off for this one: both sides have to be on the field at the
    // same time or there is nothing to watch.
    gateWings = false;
    // Only the Vasudans. The first version stripped the shields from
    // everything already in the queue, the Basilisks included, which turns
    // the whole point of FS1 upside down: Shivan shields are the shock,
    // and the fleet has no answer to them until The Hammer and the Anvil.
    for(const s of q) if(s.fac==='vasudan') s.noShield = 1;
    q.push({time:200, type:'cr_ntf', spr:'craten', fac:'vasudan', y:H*0.5});
  }
  else {
    // First Strike in miniature plus the ruse from The Hammer and the
    // Anvil. The escort turns, and the cruiser has to be left alive and
    // useless rather than destroyed.
    // Hull at 1.6 so there is room to miss. Subsystems keep their own
    // size, so the work is unchanged at 492 points while the hull grows
    // from 1120 to 1792: at half accuracy the Cain now finishes at 59 %
    // instead of 34 %, which is the difference between a task and a test
    // of marksmanship.
    q.push({time:60, type:'cr_ntf', spr:'crcain', fac:'shivan', y:H*0.5,
            disable:1, hpMul:1.6});
    q.push({time:120, type:'defector', y:H*0.4});
    testWing(q, 600, 'fi_ntf', 'fibasilisk', 'shivan', 2, ++wingSeq, 0);
  }
  return q.sort(function(a,b){ return a.time-b.time; });
}

let bossAlive=false,bossSlain=false;
// ── SMALL CRAFT VALUES (v185) ────────────────────────────────
// Hull and shield of every fighter and bomber, from the FreeSpace tables
// (FS2 ships.tbl; FSPort for the FS1 hulls; FS2 wins where a hull is in
// both). Scaled so the Myrmidon is 100/100: hull x100/290, shield x100/390.
// The player and the AI read the same row (Silvio: "ehrlich"). The hull
// grows with the cycle (cycleMult) for both; shields do not.
const SMALL_TBL = {
  // Terran fighters and bombers (FS2)
  fiulysses:[62,97],   fiherc:[86,154],    fihercmk2:[95,156],  fiares:[147,167],
  fierinyes:[112,128], filoki:[86,103],    fipegasus:[76,85],   fiperseus:[91,90],
  fimyrmidon:[100,100],
  boartemis:[95,179],  boartemisdh:[95,179], bomedusa:[121,179], boursa:[190,218],
  bozeus:[69,115],     boboanerges:[112,218],
  // Vasudan (FS2)
  fiseth:[97,149],     fihorus:[59,59],    fitoth:[69,51],      fiserapis:[76,51],
  fitauret:[103,136],  fiptah:[76,85],
  bosekhmet:[172,218], boosiris:[207,154], bobakha:[152,159],
  // Shivan (FS2). The Mara here is the AI's; the player's is SF Mara
  // (terrans), see EXTRA_SHIPS.
  fidragon:[34,179],   fibasilisk:[34,244], fimanticore:[34,128], fiaeshma:[43,218],
  fimara:[69,159],     fiastaroth:[34,115],
  bonephilim:[172,410], botaurvi:[207,256], bonahema:[103,231], boseraphim:[172,410],
  // FS1 hulls (FSPort)
  fiapollo:[83,90],    fivalyrie:[69,51],  boathena:[86,128],   fianubis:[55,51],
  boamun:[216,205],    fiscorpion:[62,154], boshaitan:[138,256]
};
// v211 (Silvio): speeds in the ratio of FreeSpace. $Max Velocity (m/s,
// ships.tbl, FSPort for the FS1 hulls). The Myrmidon is the anchor at the
// game speed she had (3.4 per step at TEMPO_K 1); every other hull gets her
// ratio to 75 m/s. The same for the player and the AI (Silvio: as in FS).
const SMALL_VEL = {
  fiulysses:70, fiherc:50, fihercmk2:55, fiares:50, fierinyes:65, filoki:75, fipegasus:90,
  fiperseus:80, fimyrmidon:75, boartemis:65, boartemisdh:65, bomedusa:50, boursa:45,
  bozeus:55, boboanerges:55,
  fiseth:55, fihorus:90, fitoth:65, fiserapis:75, fitauret:65, fiptah:90,
  bosekhmet:60, boosiris:50, bobakha:65,
  fidragon:75, fibasilisk:65, fimanticore:87, fiaeshma:68, fimara:70, fiastaroth:80,
  bonephilim:60, botaurvi:65, bonahema:90, boseraphim:60,
  fiapollo:60, fivalyrie:85, boathena:60, fianubis:75, boamun:40, fiscorpion:70, boshaitan:60
};
const SMALL_SPD_ANCHOR = 3.4/75;          // game speed per m/s (Myrmidon)
// v212: the AI flies like the demo - 88 % of the FS speed of its hull (the
// demo's Perseus and Hercules against the player's Myrmidon), and turns
// like the demo, 3.2 rad/s for the Myrmidon, every other hull after its FS
// pitch rotation time (ships.tbl $Rotation time, first value, seconds; the
// play plane is seen from the side, so a turn in it is a pitch).
const AI_SPD_K = 0.88;
const SMALL_ROT = {
  fiulysses:3.0, fiherc:4.0, fihercmk2:3.8, fiares:4.5, fierinyes:3.8, filoki:3.2, fipegasus:2.5,
  fiperseus:3.3, fimyrmidon:4.0, boartemis:5.0, boartemisdh:5.0, bomedusa:5.0, boursa:5.5,
  bozeus:4.0, boboanerges:5.5,
  fiseth:4.0, fihorus:3.4, fitoth:2.7, fiserapis:2.6, fitauret:4.1, fiptah:2.5,
  bosekhmet:4.0, boosiris:5.0, bobakha:4.2,
  fidragon:2.5, fibasilisk:3.5, fimanticore:3.2, fiaeshma:3.3, fimara:3.0, fiastaroth:3.4,
  bonephilim:6.0, botaurvi:6.0, bonahema:6.0, boseraphim:6.0,
  fiapollo:3.2, fivalyrie:3.5, boathena:4.5, fianubis:3.0, boamun:6.0, fiscorpion:2.0, boshaitan:4.0
};
const AI_TURN_ANCHOR = 3.2/100;           // rad per step (100 steps a second), Myrmidon
function aiSpd(key){ const s = smallSpd(key); return s ? s*AI_SPD_K : null; }
function aiTurn(key){ const r = SMALL_ROT[key]; return r ? AI_TURN_ANCHOR*4.0/r : null; }
// Top speed of a small craft in points per step, TEMPO_K included; null
// for a hull without a FS value (it keeps its old class speed).
function smallSpd(key){
  const v = SMALL_VEL[key];
  return v ? v*SMALL_SPD_ANCHOR*TEMPO_K : null;
}
// NPC shields come back like the player's: the same rate, the same quiet
// time after a hit (player.shRecharge, player.shDelay).
const SMALL_SH_RE = 0.22, SMALL_SH_DELAY = 90;
// One small craft's starting values. kind is 'fighter' or 'bomber'; a hull
// missing from the table keeps the old class values.
function smallStats(spr, kind){
  const v = SMALL_TBL[spr];
  if(!v) return {hp:capHull(HULL[kind]), sh:SHIELD[kind].max, re:SHIELD[kind].re};
  return {hp:capHull(v[0]), sh:v[1], re:SMALL_SH_RE};
}
// ── PLAYER SHIPS ─────────────────────────────────────────────
// Unlock order for the Hammer of Light cycle; the first entry is the
// starting ship. unlock is the score at which a hull becomes selectable
// during a run. Values come from the notes in the mount file:
// spd  top speed in px per logic step (fighter default 3.2)
// turn max heading change per logic step (default 0.14)
// hp   hull before cycle scaling, sh shield maximum (both = SMALL_TBL), sec secondary rounds
// fac decides which hangar hands the hull out. Only Vasudan hulls exist so
// far; a Terran list is added when a cycle needs one.
const PLAYER_SHIPS = [
  {key:'fitoth',    name:'GVF Thoth',   fac:'vasudan', unlock:0,     spd:3.5, turn:0.17, hp:69, sh:51, sec:20},
  {key:'fihorus',   name:'GVF Horus',   fac:'vasudan', unlock:4000,  spd:3.2, turn:0.17, hp:59, sh:59, sec:20},
  {key:'boosiris',  name:'GVB Osiris',  fac:'vasudan', unlock:9000,  spd:2.5, turn:0.10, hp:207, sh:154, sec:10},
  {key:'fiserapis', name:'GVF Serapis', fac:'vasudan', unlock:15000, spd:3.5, turn:0.17, hp:76, sh:51,  sec:20},
  {key:'fiseth',    name:'GVF Seth',    fac:'vasudan', unlock:22000, spd:2.5, turn:0.10, hp:97, sh:149, sec:20},
  {key:'bobakha',   name:'GVB Bakha',   fac:'vasudan', unlock:31000, spd:2.5, turn:0.12, hp:152, sh:159, sec:8},
  {key:'fitauret',  name:'GVF Tauret',  fac:'vasudan', unlock:43000, spd:2.9, turn:0.10, hp:103, sh:136, sec:20},
  {key:'bosekhmet', name:'GVB Sekhmet', fac:'vasudan', unlock:58000, spd:2.5, turn:0.12, hp:172, sh:218, sec:12}
];

// ── CYCLES ───────────────────────────────────────────────────
// A run is made of cycles of written missions, and each cycle brings its
// own fleet: the hulls the player flies, the order they open in, and who
// answers a support call. PLAYER_SHIPS above is the Hammer of Light roster
// and stays the one array everything reads - entering a cycle refills it
// in place, so no reader has to know that cycles exist.
//
// Inside a cycle, unlock counts the points scored SINCE the cycle began.
// Every cycle opens its roster from the bottom, whatever the run brought
// into it.
const ROSTER_HOL = PLAYER_SHIPS.slice();
const ROSTER_NTF = [
  {key:'fimyrmidon', name:'GTF Myrmidon',      fac:'terran', unlock:0,     spd:3.4, turn:0.16, hp:100, sh:100, sec:20},
  // Interceptor: fast and nimble, thin hull (v159, agreed with Silvio).
  {key:'fiperseus',  name:'GTF Perseus',       fac:'terran', unlock:2000,  spd:3.6, turn:0.18, hp:91, sh:90,  sec:20},
  {key:'fiherc',     name:'GTF Hercules',      fac:'terran', unlock:4000,  spd:3.0, turn:0.14, hp:86, sh:154, sec:20},
  {key:'boartemis',  name:'GTB Artemis',       fac:'terran', unlock:9000,  spd:2.6, turn:0.11, hp:95, sh:179, sec:10},
  // sec follows the FreeSpace banks, Hercules 120 = 20: Mk II 180 -> 30,
  // Ares 190 -> 32. Myrmidon and Erinyes keep 20 (testers, v159).
  {key:'fihercmk2',  name:'GTF Herc Mk II',fac:'terran', unlock:15000, spd:3.2, turn:0.16, hp:95, sh:156, sec:30},
  {key:'bomedusa',   name:'GTB Medusa',        fac:'terran', unlock:22000, spd:2.4, turn:0.10, hp:121, sh:179, sec:12},
  {key:'fierinyes',  name:'GTF Erinyes',       fac:'terran', unlock:31000, spd:2.8, turn:0.12, hp:112, sh:128, sec:20},
  {key:'boursa',     name:'GTB Ursa',          fac:'terran', unlock:43000, spd:2.3, turn:0.10, hp:190, sh:218, sec:14},
  {key:'fiares',     name:'GTF Ares',          fac:'terran', unlock:58000, spd:3.3, turn:0.15, hp:147, sh:167, sec:32}
];
// v240: the FS1 strand. Missions 1-3 of the original fly the Apollo and
// nothing else; further hulls join this list with the missions that bring
// them. hp/sh from SMALL_TBL, sec after the FS1 banks (40+40, Hercules
// 120 = 20), turn between the Perseus and the Myrmidon (rotation 3.2 s).
const ROSTER_FS1 = [
  {key:'fiapollo', name:'GTF Apollo', fac:'terran', unlock:0, spd:2.7, turn:0.17, hp:83, sh:90, sec:13}
];
// v211: the rosters show and fly the FS speed (SMALL_VEL, without TEMPO_K)
if(typeof SMALL_VEL !== 'undefined') for(const r of [ROSTER_HOL, ROSTER_NTF, ROSTER_FS1]) for(const s of r)
  if(SMALL_VEL[s.key]) s.spd = Math.round(SMALL_VEL[s.key]*SMALL_SPD_ANCHOR*100)/100;
// first: the first wave of the cycle. call: which support columns answer.
// tabs: both fleets at once, each on its own tab in the hangar and in the
// support menu (the Shivan cycle, v163). roster then holds the Terran hulls
// first and the Vasudan ones after them; each half unlocks on its own.
// v240: the FS1 strand opens the run. Its first three missions replace the
// old Hammer of Light missions 1-3, so the Hammer of Light cycle now starts
// at 4 - until the strand has replaced it altogether.
const CYCLES = [
  {first:1,  roster:ROSTER_FS1, call:{terran:true,  vasudan:false}},
  {first:4,  roster:ROSTER_HOL, call:{terran:false, vasudan:true}},
  // v388: the NTF cycle began at 31 while the Hammer of Light cycle ran to
  // 30. The FS1 strand has now reached 34 (Good Luck, its last mission), so
  // the boundary moves up with it - every new FS1 mission pushes it one
  // further.
  // F173: STR round 1 holds 35 to 39 now; it plays on the FS1 rail, so the
  // boundary moves on past it to 40.
  // F174: STR round 2 holds 40 to 44, so it moves on to 45.
  // STR round 3: Betrayed, Bad Blood, Exodus and Forced Hand hold 45 to 48,
  // so it moves on to 49.
  // STR round 3 part 2: A Friend in Need..., Chasing Shadows and Secrets
  // Reborn hold 49 to 51, so it moves on to 52.
  // STR round 4 (Blood of the Innocents, Abandon Hope, Last Stand) holds 52
  // to 54, so it moves on to 55.
  // FS1 rebuild round 3 (17.12.2026): Hammer and Anvil and First Strike are
  // one mission each now, so FS1 ends at 32 and everything after it moves
  // down by two.
  {first:53, roster:ROSTER_NTF, call:{terran:true,  vasudan:false}},
  {first:65, roster:ROSTER_NTF.concat(ROSTER_HOL), call:{terran:true, vasudan:true}, tabs:true}
];
let cycleNow  = null;   // the CYCLES entry the run is in
let cycleBase = 0;      // score when it began; hull unlocks count from here
// With tabs, how many hulls of each fleet are open, counted down that
// fleet's own list. shipUnlocked is then their sum.
let shipUnlockedFac = {terran:1, vasudan:1};
function cycleTabs(){ return !!(cycleNow && cycleNow.tabs); }
// Roster indices of one fleet, in its unlock order.
function facShips(fac){
  const out = [];
  for(let i=0;i<PLAYER_SHIPS.length;i++) if(PLAYER_SHIPS[i].fac===fac) out.push(i);
  return out;
}
// Is this roster entry open? Without tabs the roster opens from the top;
// with tabs each fleet opens from the top of its own half.
function shipIsOpen(i){
  if(!cycleTabs()) return i < shipUnlocked;
  const s = PLAYER_SHIPS[i]; if(!s) return false;
  return facShips(s.fac).indexOf(i) < (shipUnlockedFac[s.fac]||0);
}
function cycleAt(n){
  let c = CYCLES[0];
  for(const x of CYCLES) if(n >= x.first) c = x;
  return c;
}
// Puts the run into a cycle: its roster, its support columns, and its
// first hull, fresh. The hull the player had belongs to the old fleet.
function enterCycle(c){
  cycleNow  = c;
  cycleBase = score;
  PLAYER_SHIPS.length = 0;
  for(const s of c.roster) PLAYER_SHIPS.push(s);
  for(const k in c.call) ALLY_FAC_ON[k] = c.call[k];
  shipUnlocked = Math.max(1, Math.min(UI_SHIPS, PLAYER_SHIPS.length));
  if(c.tabs){
    shipUnlockedFac = {terran:0, vasudan:0};
    for(const f in shipUnlockedFac)
      shipUnlockedFac[f] = Math.max(1, Math.min(UI_SHIPS, facShips(f).length));
    shipUnlocked = shipUnlockedFac.terran + shipUnlockedFac.vasudan;
  }
  shipSwapWave = -1;
  applyShip(PLAYER_SHIPS[0].key);
}

// ── WAVE ARCHETYPES ──────────────────────────────────────────
// A wave is described by what it is, not by a pile of numbers. fi and bo
// count wings, not ships. live is how many small craft may be up at once
// and pause is the gap between wings, both in the wave rather than in a
// global formula, because a quiet wave and a swarm need opposite values.
// caps lists capital ships in arrival order; flee gives one of them a
// deadline in seconds after which it jumps out.
//
// Twenty wave cycle: nine waves per campaign and a single boss to close
// it, instead of a boss every six waves.
// The Shivan half runs the same shapes one step harder.
const WAVE_LIVE_SHIVAN = 1;   // extra simultaneous small craft
const WAVE_TIER_WINGS = 1;    // extra wings per completed cycle
const WAVE_TIER_LIVE  = 1;    // extra simultaneous per completed cycle

let waveLive = 5;             // cap for the wave being fought
// Von der Komposition angeforderte verbuendete Jaeger. Sie teilen das
// Strahlenfeuer: beamTargets() sammelt fuer einen gegnerischen Kleinstrahl
// den Spieler UND alle kleinen Verbuendeten.
let allyWingWanted = 0;
// Der Auftrag, der gerade gilt. Lag bisher nur als lokale Variable in
// getWaveDef - ein Ereignis muss ihn wechseln koennen.
let waveObj = 'clear';
// Kennung, auf die gegnerische Jaeger es abgesehen haben. Ohne sie zielen
// sie ausschliesslich auf den Spieler, und ein Schuetzling ist nie in
// Gefahr. HUNT_SHARE ist der Anteil der Jaeger, der auf das Ziel geht -
// nicht alle, sonst steht der Spieler unbehelligt daneben.
// F134: how often a name occurs in this mission, and how many of them have
// been handed out. Ships of one name are numbered through.
let LBL_TOT = {}, LBL_IDX = {};
let waveHunt = '';
// Stehendes Feld: die Brocken drehen sich, aber treiben nicht. Ein Gebiet,
// durch das man fliegt, statt eines Stroms, der vorbeizieht.
let astStill = false;
let astFree = null;           // FS1 round 2 (M6): [[x,y,r],...] grid circles the rock field leaves clear
// Hat der Auftrag in dieser Welle ueberhaupt schon einmal gegolten?
let objSeenOnce = false;
const HUNT_SHARE = 0.5;
// v263 (F86): a mission may send more of them (huntShare: The Big Bang,
// every fighter after the Asimov).
let waveHuntShare = HUNT_SHARE;
// F164 (v404, Silvio 2.12.2026): "Das Problem ist auch, dass ich, wenn ich
// sterbe, zu weit weg spawne und dann schon auf dem Weg zur Lucifer
// abgeschossen werde ohne je wieder in die Naehe ihrer Reaktoren zu kommen."
// A mission may name the ship the player comes back beside; without one he
// comes back at the left edge as he always has.
let waveRespawn = '';
let fleeTotal = 0, fleeEscaped = 0;

// ── STATISTIK ─────────────────────────────────────────────────
// Vorbereitung fuer die Medaillen. Bewusst allgemein gehalten: welche
// Errungenschaften es geben wird, steht noch nicht fest, aber diese Zahlen
// lassen sich nachtraeglich nicht rekonstruieren. Sie zaehlen nur
// innerhalb eines Durchgangs; ob sie ihn ueberdauern, ist eine spaetere
// Entscheidung und beruehrt das Zaehlen nicht.
const STATS_ZERO = {
  shots:0, hits:0,          // fuer die Trefferquote
  killFighter:0, killBomber:0, killCruiser:0, killCorvette:0,
  killDestroyer:0, killBoss:0, killAsteroid:0,
  // Counted separately from warships. Several FS1 and FS2 medals hang on
  // what happened to the freighters and the cargo, and a number that was
  // never counted cannot be recovered afterwards.
  killFreighter:0, killContainer:0, killSentry:0,
  scans:0,
  bombsShot:0,              // abgefangene Bomben
  escortsCalled:0,
  livesLost:0,
  subsKilled:0,
  ticketsEarned:0
};
let STATS = Object.assign({}, STATS_ZERO);
function statsReset(){ STATS = Object.assign({}, STATS_ZERO); }
function statKill(type){
  const m = {fighter:'killFighter', bomber:'killBomber', cruiser:'killCruiser',
             corvette:'killCorvette', destroyer:'killDestroyer',
             boss:'killBoss', asteroid:'killAsteroid',
             freighter:'killFreighter', container:'killContainer',
             sentry:'killSentry'};
  const k = m[type];
  if(k) STATS[k]++;
}

// The Iceni gets away in FreeSpace 2, repeatedly, and that is the point of
// her. Every escape here makes the next meeting harder, which turns one
// wave into a thread running through the whole run without a line of text.
const ICENI_HULL = 3500;
const ICENI_GROWTH = 0.15;      // hull added per previous escape
let icenEscapes = 0;

// Laenge der handgesetzten Folge. Muss zu WAVE_SEQ passen; wird nur fuer
// das Huellenwachstum je Zyklus gebraucht (cycleMult).
const WAVE_CYCLE = 20;

// ── DREI ACHSEN STATT EINER ZEILE ────────────────────────────
// Bis v81 stand eine Welle in einer Zeile, und in dieser Zeile steckten
// drei verschiedene Dinge:
//
//   {name:'Asteroid Escort', fi:5, ast:0, caps:[], live:3, pause:520,
//    guard:'destroyer', guardFrac:1.00, astAim:1, transit:50}
//
// fi/bo/ast/caps/live/pause sagen, WER KOMMT. guard und guardFrac sagen,
// WAS ZU TUN IST. astAim und transit sind die Mechanik dieses Auftrags.
// Weil sie verschweisst waren, liessen sich elf Zeilen nicht rekombinieren
// und elf Wellen fuehlten sich an wie eine: alle hatten denselben Auftrag,
// naemlich das Feld leerraeumen.
//
// Getrennt ergeben 17 Kompositionen mal 9 Auftraege 153 Felder, von denen
// rund ein Viertel unvertraeglich ist. Was bleibt, traegt 100 Wellen ohne
// Wiederholung - und Modifikatoren und Fraktionen sind darin noch nicht
// mitgezaehlt.

// ── ACHSE 1: KOMPOSITION ── wer kommt, sonst nichts ──────────
//   fi/bo   Staffeln, nicht Schiffe. Eine Staffel sind drei bis vier.
//   ast     Brocken, Kulisse
//   sg      Sperrgeschuetze. Zaehlen NICHT gegen live (WING_TYPES kennt
//           sie nicht), halten die Welle aber offen, bis sie fallen.
//   live    wie viele Jaeger und Bomber gleichzeitig im Feld stehen
//   pause   Abstand zwischen zwei Staffeln
const COMPOS = {
  patrol:    {name:'Patrol',          fi:2, bo:0, ast:0,  sg:0, caps:[],           live:3, pause:600},
  belt:      {name:'Asteroid Belt',   fi:2, bo:0, ast:10, sg:0, caps:[],           live:4, pause:600},
  bomberrun: {name:'Bomber Run',      fi:1, bo:2, ast:0,  sg:0, caps:[],           live:4, pause:700},
  crpatrol:  {name:'Cruiser Patrol',  fi:2, bo:0, ast:3,  sg:0, caps:['cr'],       live:4, pause:600},
  heavy:     {name:'Heavy Patrol',    fi:5, bo:0, ast:0,  sg:0, caps:[],           live:3, pause:520},
  swarm:     {name:'Swarm',           fi:5, bo:0, ast:0,  sg:0, caps:[],           live:5, pause:300},
  push:      {name:'Push',            fi:2, bo:1, ast:0,  sg:0, caps:['cr','co'],  live:4, pause:600},
  flagship:  {name:'Flagship',        fi:2, bo:0, ast:2,  sg:0, caps:['cr'],       live:4, pause:600, iceni:1},
  siege:     {name:'Siege',           fi:3, bo:2, ast:0,  sg:0, caps:['co','de'],  live:5, pause:500, reinf:2600},
  bomberwing:{name:'Bomber Wing',     fi:1, bo:4, ast:0,  sg:0, caps:[],           live:4, pause:500},
  bosswave:  {name:'Boss',            fi:3, bo:2, ast:0,  sg:0, caps:['boss'],     live:5, pause:600, reinf:3000},

  // ── neu in v82 ──
  // Drei leichte Traeger fuer Grosskampfschiffe. Lahmlegen hatte vorher nur
  // vier Traeger, und drei davon waren schwere Wellen; jetzt sind es sieben
  // mit einer Spanne von 8,9 bis 45 Sekunden statt nur "schwer".
  lonecr:    {name:'Lone Cruiser',    fi:1, bo:0, ast:0,  sg:0, caps:['cr'],       live:3, pause:600},
  loneco:    {name:'Lone Corvette',   fi:1, bo:0, ast:0,  sg:0, caps:['co'],       live:3, pause:600},
  // Die einzige Komposition ohne gegnerische Jaeger. Sie war in der ersten
  // Fassung ein Lebensfresser: das Waffensystem eines Zerstoerers hat
  // 0.10*6500 = 650 Trefferpunkte, also 4,1 s Dauerfeuer auf ein Ziel von
  // 24 px Radius, waehrend zwei Antijaegerstrahlen bei 1,4 je Schritt in
  // 1,43 s Kontakt toeten. Drei Dinge retten sie:
  //   - die Brocken beschaedigen auch Gegner (updateAsteroidImpacts prueft
  //     Spieler, Verbuendete UND Gegner), und astRamDmg rechnet 3,5 bis
  //     7,5 PROZENT von maxHp: dreizehn Volltreffer legen ihn allein um
  //   - capitalFire ruft eSmall mit ang=null und schiesst damit stur nach
  //     links, also in die eigene Fahrtrichtung - von hinten steht man
  //     ausserhalb der Salven
  //   - beamTargets sammelt fuer einen Kleinstrahl den Spieler UND alle
  //     kleinen Verbuendeten, die gerufene Staffel teilt das Feuer wirklich
  crossing:  {name:'Silent Crossing', fi:0, bo:0, ast:14, sg:0, caps:['de'],       live:3, pause:600,
              slowCap:1, allyWing:3},
  // Sperrgeschuetze stehen ausserhalb des live-Deckels: zusaetzlicher Druck
  // ohne Bremse.
  gunline:   {name:'Gun Line',        fi:2, bo:0, ast:0,  sg:6, caps:[],           live:4, pause:600},
  // Ersetzt belt als eigenstaendige Welle. Zehn Brocken allein sind 400 von
  // 946 Trefferpunkten, also 2,5 Sekunden Streu; mit vier Geschuetzen
  // dazwischen werden sie Deckung statt Ziel.
  minefield: {name:'Minefield',       fi:1, bo:0, ast:10, sg:4, caps:[],           live:3, pause:600},
  // Frachter und Container hat der Endlosmodus nie gesehen. Traegt Laeufer
  // abfangen, Fracht scannen und Schuetzling schuetzen auf einmal.
  convoy:    {name:'Convoy',          fi:3, bo:0, ast:0,  sg:0, caps:[],           live:5, pause:520,
              cargo:2}
};

// ── ACHSE 2: AUFTRAG ── was zu tun ist ───────────────────────
// Genau einer je Welle. Der Grund ist die Anzeige und nicht die Mechanik:
// bei rund 90 Sekunden je Welle geht ein zweiter Hinweis unter.
const OBJ = {
  clear:   {t:'[ CLEAR THE FIELD ]'},
  guard:   {t:null, cls:'destroyer'},   // Text kommt aus objectiveText()
  transit: {t:null, cls:'destroyer', secs:50, aim:1},
  runner:  {t:null, flee:40, ships:[['frposeidon',2]]},
  scan:    {t:null, cargo:3},
  disable: {t:null},
  protect: {t:null, ships:[['frposeidon',2]]},
  feud:    {t:'[ THREE WAY FIGHT ]'},
  boss:    {t:null}
};

// ── VERTRAEGLICHKEITSMATRIX ──────────────────────────────────
// 17 Kompositionen mal 9 Auftraege. Jedes Nein hat einen mechanischen
// Grund, keinen Geschmack:
//   - Lahmlegen braucht ein Ziel mit Subsystemen. hasSubsystems() gilt nur
//     fuer Grosskampfschiffe.
//   - Auf einer Querung muss gateWings aus sein, sonst blockiert die erste
//     Staffel sich selbst. Ohne Schleuse kommen die Staffeln nach Uhr, und
//     bei fuenf Staffeln steht dann alles gleichzeitig im Bild.
//   - Laeufer brauchen freie Bahn nach links; zehn stehende Brocken
//     verstopfen sie.
//   - Ein Boss ist das Ereignis der Welle. Ein zweites Kopfthema daneben
//     wird nicht gelesen.
const ALL_K = Object.keys(COMPOS);
const OBJ_OK = {
  clear:   ALL_K,
  guard:   ALL_K.filter(function(k){ return k!=='bosswave'; }),
  transit: ['patrol','belt','bomberrun','crpatrol','push','flagship',
            'bomberwing','lonecr','loneco','gunline','minefield','convoy'],
  runner:  ['patrol','bomberrun','crpatrol','heavy','push','flagship','siege',
            'bomberwing','lonecr','loneco','gunline','convoy'],
  scan:    ['patrol','belt','bomberrun','crpatrol','heavy','push','flagship',
            'bomberwing','lonecr','loneco','gunline','minefield','convoy'],
  disable: ['crpatrol','push','flagship','siege','lonecr','loneco','crossing'],
  protect: ['patrol','belt','bomberrun','crpatrol','heavy','push','flagship',
            'bomberwing','lonecr','loneco','gunline','minefield','convoy'],
  feud:    ['belt','bomberrun','crpatrol','heavy','swarm','push','flagship',
            'siege','bomberwing','gunline','minefield','convoy'],
  boss:    ['bosswave']
};
function objFits(k, o){ return (OBJ_OK[o]||[]).indexOf(k) >= 0; }

// ── HANDGESETZTE FOLGE ───────────────────────────────────────
// Die ersten zwanzig Wellen sind geschrieben und nicht gewuerfelt. Der
// Grund ist nicht technisch: wer zwanzig Minuten hineinschaut, sieht genau
// diesen Abschnitt und sonst nichts, und der soll bei jedem gleich gut
// sein. Ab Welle 21 ist Abwechslung mehr wert als Kontrolle.
//   f: Fraktion. 'hol' ist der Hammer of Light und kommt erst mit v83;
//      bis dahin faellt er auf die NTF zurueck, siehe factionOf().
const WAVE_SEQ = [
  {k:'patrol',    o:'clear',   f:'ntf'},     //  1  Einstieg
  {k:'minefield', o:'clear',   f:'ntf'},     //  2  Wendigkeit
  {k:'bomberrun', o:'guard',   f:'ntf'},     //  3  Tempo
  {k:'lonecr',    o:'runner',  f:'ntf'},     //  4  erstes Grosskampfschiff, als Jagd
  {k:'convoy',    o:'scan',    f:'hol'},     //  5  Verweilen unter Feuer
  {k:'swarm',     o:'feud',    f:'hol'},     //  6  Kurvenkampf
  {k:'gunline',   o:'clear',   f:'shivan'},  //  7  Reichweite, Deckung
  {k:'heavy',     o:'clear',   f:'shivan'},  //  8  Rumpf, Dauerfeuer
  {k:'loneco',    o:'guard',   f:'shivan'},  //  9  Eskorte gegen eine Korvette
  {k:'bomberwing',o:'protect', f:'ntf'},     // 10  vor dem Abwurf abfangen
  {k:'flagship',  o:'runner',  f:'ntf'},     // 11  Burst, 40-Sekunden-Frist
  {k:'belt',      o:'clear',   f:'hol'},     // 12
  {k:'crpatrol',  o:'scan',    f:'hol'},     // 13  neben einem Kreuzer
  {k:'crossing',  o:'disable', f:'shivan'},  // 14  Ausdauer
  {k:'push',      o:'clear',   f:'shivan'},  // 15  gemischt, schwer
  {k:'bosswave',  o:'boss',    f:'ntf'},     // 16  im Fenster 12 bis 18
  {k:'patrol',    o:'clear',   f:'hol'},     // 17  Verschnaufen
  {k:'minefield', o:'protect', f:'hol'},     // 18  Sicht, Naehe
  {k:'siege',     o:'clear',   f:'shivan'},  // 19  Heavy Bomber
  {k:'convoy',    o:'transit', f:'shivan'}   // 20  Platzhalter: wird mit
                                             //     v83 die vasudanische
                                             //     Bosskomposition
];
const SEQ_LEN = WAVE_SEQ.length;

// ── BOSSFENSTER ──────────────────────────────────────────────
// Alle elf Wellen ein Boss ist ein Kalender, kein Ereignis. Der Abstand
// wird stattdessen gewuerfelt: irgendwo zwischen 12 und 18 Wellen nach dem
// letzten. Auf 100 Wellen sind das rund sechs Bosse.
const BOSS_GAP_MIN = 12, BOSS_GAP_MAX = 18;
let lastBossWave = 0, nextBossWave = 0;
function rollNextBoss(from){
  nextBossWave = from + BOSS_GAP_MIN
               + ((Math.random()*(BOSS_GAP_MAX-BOSS_GAP_MIN+1))|0);
}

// Fraktion. Der Hammer of Light kommt mit v83; bis dahin faellt er auf die
// NTF zurueck, damit die Folge schon in ihrer endgueltigen Form dasteht.
function factionOf(f){ return f; }      // hol ist ab v88 eine eigene Fraktion

// Ab Welle 21 gewuerfelt. Eine Komposition und ein Auftrag, die beide zur
// Matrix passen und nicht die der Vorwelle sind.
let lastK = '', lastO = '';
function rollWave(n){
  const bossDue = (n >= nextBossWave);
  if(bossDue){ lastBossWave = n; rollNextBoss(n); return {k:'bosswave', o:'boss'}; }
  const objs = Object.keys(OBJ).filter(function(o){ return o!=='boss' && o!==lastO; });
  for(let tries=0; tries<40; tries++){
    const o = objs[(Math.random()*objs.length)|0];
    const ks = OBJ_OK[o].filter(function(k){ return k!=='bosswave' && k!==lastK; });
    if(!ks.length) continue;
    return {k: ks[(Math.random()*ks.length)|0], o: o};
  }
  return {k:'patrol', o:'clear'};      // Rueckfall, darf nie gebraucht werden
}

// ── HAMMER OF LIGHT ──────────────────────────────────────────
// Zwoelf der dreissig geschriebenen Missionen. Die uebrigen achtzehn
// brauchen Klassen oder Verhalten, die noch nicht gebaut sind:
// Installationen, Frachter mit Ladung, Andocken, Kollisionsangriffe,
// Zielvorliebe, nach rechts entkommende Gegner, Zustand ueber Wellen.
//
// Einheit: {id, c:Kategorie, n:Anzahl (bei fi/bo Staffeln), spr:Rumpf,
//           side:'ally', t:Sekunde, x, y, hp:Faktor, wait:true}
// wait heisst: kommt nur, wenn ein Ereignis es einwarpen laesst.
const SCRIPT_WAVES = {
  // F89 (v268): test only, reached with &m=90 - escape pods flying into the
  // Galatea's hangar. Not part of the campaign (nothing leads from 80 to 90).
  90:{name:'Test: Escape Pods', era:'fs1', orig:5, ship:'fiapollo', fac:'shivan', o:'clear', live:6,
      ziel:'Cover the escape pods', u:[
       {id:'GA', c:'de', n:1, spr:'deorionright', side:'ally', x:170, y:300, still:true,
        home:true, label:'GTD Galatea'},
       {id:'P1', c:'cr', n:1, spr:'scfaustus', side:'ally', x:610, y:170, still:true, hurt:0.3,
        label:'GTSC Plato'},
       {id:'H1', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, at:'P1', land:'GA', label:'Escape pod'},
       {id:'H2', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, at:'P1', land:'GA', label:'Escape pod'},
       {id:'H3', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, at:'P1', land:'GA', label:'Escape pod'},
       {id:'H4', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, at:'P1', land:'GA', label:'Escape pod'}
     ], ev:[
       {t:'da', a:'P1', d:3,  w:'einwarpen', a2:'H1'},
       {t:'da', a:'P1', d:6,  w:'einwarpen', a2:'H2'},
       {t:'da', a:'P1', d:9,  w:'einwarpen', a2:'H3'},
       {t:'da', a:'P1', d:12, w:'einwarpen', a2:'H4'},
       {t:'verlaesst', a:'H1+H2+H3+H4', w:'zielerfuellt', a2:'All pods aboard', hold:true},
       {t:'verlaesst', a:'H1+H2+H3+H4', w:'abzug', a2:''},
       {t:'vernichtet', a:'H1+H2+H3+H4', w:'zielverfehlt', a2:'The pods are lost'},
       {t:'vernichtet', a:'H1+H2+H3+H4', w:'abzug', a2:''}
     ]},
  // v275 (F89): test mission for the Phidias repair drones (&m=91). A
  // damaged Leviathan, a transport that sends ten drones to patch her up,
  // and a Shivan wing that goes for them. Not part of any campaign.
  91:{name:'Test: Repair Drones', fac:'shivan', o:'clear', live:6,
      ziel:'Cover the repair of the Leviathan', u:[
       {id:'A1', c:'cr', n:1, spr:'crleviathan', side:'ally', x:470, y:250, still:true, hurt:0.35,
        guard:true, label:'GTC Leviathan'},
       {id:'T1', c:'tr', n:1, spr:'trelysium', side:'ally', x:150, y:420, warpIn:true, still:true, t:2,
        repair:'A1', repPct:2.5, label:'GTT Elysium'},
       {id:'E1', c:'fi', n:1, size:3, t:14}
     ], ev:[
       {t:'repariert', a:'A1', w:'zielerfuellt', a2:'The Leviathan is repaired'},
       {t:'reparaturGescheitert', a:'T1', w:'zielverfehlt', a2:'All drones lost'},
       {t:'vernichtet', a:'A1', w:'zielverfehlt', a2:'The Leviathan is lost'},
       {t:'vernichtet', a:'A1', w:'abzug', a2:''},
       {t:'vernichtet', a:'T1', w:'zielverfehlt', a2:'The Elysium is lost'},
       // a few seconds for her drones to make for the edge
       {t:'vernichtet', a:'T1', d:6, w:'abzug', a2:'', hold:true},
       {t:'verlaesst', a:'T1', w:'abzug', a2:'', hold:true}
     ]},
  // F177 (v426, Silvio, 5.12.2026: "Zur Not muessen wir eben alle
  // Kleinschiffe und Container ingame nebeneinanderstellen"): test bench
  // only, reached with &m=92. Every freighter, transport and container of
  // the FS1 and STR strands at its true size (the model's length, 1.8 px a
  // metre, no factor): one row of freighters, one of transports and loose
  // containers, two rows of every pair the missions dock (cargo riding on
  // its freighter), and a round flown for ever by freighters with their
  // cargo (tickLoops). No enemies, nothing to win.
  // era 'str': our ships with an id call no Shivan bombers down on
  // themselves there (capResponseHost), so the bench stays quiet.
  // Test bench for the Arcadia hit map and the Hades beams (Silvio,
  // 11.12.2026), reached with &m=93. A hostile Arcadia that can be hit but
  // never dies (shieldShow with invuln), an allied Arcadia the Hades fires
  // at without pause, and our own cruiser beside her. Nothing to win.
  93:{name:'Test: Arcadia and Hades', era:'str', orig:15, ship:'fiherc', pri:['prom1','banshee'],
      sec:'hornet1', fac:'shivan', o:'clear', live:6, neb:'BeAquilae', sky:'beaq',
      ziel:'Look them over', u:[
       {id:'AH', c:'in', n:1, spr:'inarcadia', fac:'ntf', invuln:true, shieldShow:true, noFire:true, still:true, noWarp:true, x:330, y:380, label:'Arcadia (hit me)'},
       {id:'AS', c:'in', n:1, spr:'inarcadia', ally:'ter_tombaugh', side:'ally', invuln:true, noFire:true, still:true, noWarp:true, x:250, y:150, label:'Arcadia (target)'},
       {id:'HX', c:'sd', n:1, spr:'sdhades', fac:'ntf', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:640, y:200,
        beamFocus:'AS', fireOnly:true, label:'GTD Hades'}
      ], ev:[
       {t:'vernichtet', a:'AS', w:'abzug', a2:'', hold:true}
      ]},

  // Test bench for the hit sparks (F190, Silvio, 11.12.2026), reached with
  // &m=95. A Cain and a Lilith fire guns and beams at our Orion only
  // (fireOnly); fxDemoTick (60_effects.js) adds a missile and a blast at a
  // steady beat. Nothing to win; nothing fires at the player.
  95:{name:'Test: Hit sparks', noAnswer:true, orig:15, ship:'fiherc', pri:['prom1','banshee'],
      sec:'hornet1', fac:'shivan', o:'clear', live:4, neb:'BeAquilae', sky:'beaq',
      ziel:'Look them over', u:[
       {id:'DD', c:'de', n:1, spr:'deorionright', side:'ally', invuln:true, noFire:true, still:true, noWarp:true, x:300, y:260, label:'GTD Orion (target)'},
       {id:'C1', c:'cr', n:1, spr:'crcain', fac:'shivan', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:450, y:180,
        beamFocus:'DD', fireOnly:true, label:'Cain'},
       {id:'C2', c:'cr', n:1, spr:'crlilith', fac:'shivan', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:450, y:340,
        beamFocus:'DD', fireOnly:true, label:'Lilith'},
       // F194: a second Orion that is left to burn up 4 s in (fxDemoTick)
       {id:'DX', c:'de', n:1, spr:'deorionright', side:'ally', noFire:true, still:true, noWarp:true, x:300, y:80, label:'GTD Orion (burns)'}
      ], ev:[
       {t:'vernichtet', a:'DD', w:'abzug', a2:'', hold:true}
      ]},

  // Bench for the order flight model (F202, GRUNDREGELN 5), &m=97: every
  // ship moves by her order alone. Orion on waypoints, Fenris chasing the
  // Lilith, Lilith holding, Moloch departing through the node, Triton on a
  // loop, an Aeolus sent at a point beyond the top edge (she must turn away
  // in time instead of leaving) and the Colossus, which cannot move.
  97:{name:'Test: Orders', ship:'fimyrmidon', pri:['subach'], sec:'harpoon', fac:'shivan', o:'clear', live:12,
      ziel:'Watch them', nodes:[{id:'N1', x:760, y:120, label:'Test Node'}], u:[
       {id:'OR', c:'de', n:1, spr:'deorionright', side:'ally', noWarp:true, x:120, y:420, label:'GTD Orion',
        bef:{t:'wp', p:[[420,380],[640,300]]}},
       {id:'FE', c:'cr', n:1, spr:'crfenris', side:'ally', noWarp:true, x:150, y:180, label:'GTC Fenris',
        bef:{t:'chase', z:'LI'}},
       {id:'LI', c:'cr', n:1, spr:'crlilith', fac:'shivan', noWarp:true, x:650, y:200, label:'SC Lilith', bef:{t:'stay'}},
       {id:'MO', c:'co', n:1, spr:'comoloch', fac:'shivan', noWarp:true, x:520, y:120, label:'SCv Moloch',
        bef:{t:'depart', node:'N1'}},
       {id:'TR', c:'fr', n:1, spr:'frtriton', fac:'shivan', noWarp:true, x:400, y:250, label:'Triton',
        bef:{t:'wp', p:[[600,250],[400,250]], loop:true}},
       {id:'AE', c:'cr', n:1, spr:'craeolus', side:'ally', noWarp:true, x:300, y:300, label:'GTCv Aeolus',
        bef:{t:'wp', p:[[300,-400]]}},
       {id:'CO', c:'de', n:1, spr:'sdcolossus', ally:'colossus_story', side:'ally', noWarp:true, x:400, y:470, label:'GTVA Colossus',
        bef:{t:'wp', p:[[700,470]]}}
      ], ev:[]},

  // Bench for the protection rules (F202, GRUNDREGELN 6), &m=98: four
  // wingmen, two blue-marked transports standing still; three bombers go
  // for P1, two fighters for P2. Most of the wingmen should be on P1.
  98:{name:'Test: Protect', ship:'fimyrmidon', pri:['subach'], sec:'harpoon', fac:'shivan', o:'clear', live:12,
      ziel:'Watch them', u:[
       {id:'W1', c:'fi', n:1, size:4, spr:'fimyrmidon', side:'ally', y:280, label:'Alpha'},
       {id:'P1', mark:'protect', c:'fr', n:1, spr:'frtriton', side:'ally', noWarp:true, x:300, y:150, label:'Triton 1', bef:{t:'stay'}},
       {id:'P2', mark:'protect', c:'fr', n:1, spr:'frtriton', side:'ally', noWarp:true, x:300, y:400, label:'Triton 2', bef:{t:'stay'}},
       {id:'EB', c:'bo', n:1, size:3, spr:'boseraphim', fac:'shivan', x:620, y:150, bef:{t:'chase', z:'P1'}},
       {id:'EF', c:'fi', n:1, size:2, spr:'fimanticore', fac:'shivan', x:620, y:400, bef:{t:'chase', z:'P2'}}
      ], ev:[]},

  // Test mission "All classes" (F202 step 4, Silvio approved the draft
  // 15.12.2026), &m=99: every class but the giants flies and fights by the
  // new rules from the data sheets. Everything is in the field from the
  // start, no two hulls touch. Not part of the campaign; deliberately not
  // balanced. The giants have their own bench, &m=89: Colossus, Sathanas and
  // Arcadia together are taller than the field.
  99:{name:'Test: All classes', ship:'fimyrmidon', pri:['subach'], sec:'harpoon', fac:'shivan', o:'clear', live:12,
      ziel:'Watch the rules', nodes:[{id:'N1', x:770, y:200, label:'Test Node'}],
      zielKurz:'Cargo 1', zielZu:'CG', u:[
       {id:'W1', c:'fi', n:1, size:3, spr:'fimyrmidon', side:'ally', y:200, label:'Alpha'},
       {id:'CG', mark:'protect', c:'fr', n:1, spr:'frtriton', side:'ally', noWarp:true, x:110, y:200, label:'Cargo 1',
        bef:{t:'depart', node:'N1'}},
       {id:'FE', c:'cr', n:1, spr:'crfenris', side:'ally', noWarp:true, x:300, y:160, label:'GTC Fenris',
        bef:{t:'chase', z:'CA'}},
       {id:'DM', c:'co', n:1, spr:'codeimos', side:'ally', noWarp:true, x:360, y:280, label:'GTCv Deimos',
        bef:{t:'wp', p:[[660,170]]}},
       {id:'OR', c:'de', n:1, spr:'deorionright', side:'ally', noWarp:true, x:150, y:110, label:'GTD Orion',
        bef:{t:'stay'}},
       {id:'ST', c:'in', n:1, spr:'inarcadia', ally:'ter_tombaugh', side:'ally', still:true, noWarp:true, x:130, y:372, label:'Arcadia'},
       {id:'EF', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', x:700, y:110, bef:{t:'chase', z:'W1'}},
       {id:'EB', c:'bo', n:1, size:2, spr:'boseraphim', fac:'shivan', x:720, y:280, bef:{t:'chase', z:'CG'}},
       {id:'CA', c:'cr', n:1, spr:'crcain', fac:'shivan', noWarp:true, x:560, y:130, label:'SC Cain',
        bef:{t:'wp', p:[[480,-300]]}},
       {id:'MO', c:'co', n:1, spr:'comoloch', fac:'shivan', noWarp:true, x:620, y:300, label:'SCv Moloch',
        bef:{t:'wp', p:[[260,190]]}},
       {id:'DE', mark:'destroy', c:'de', n:1, spr:'dedemon', fac:'shivan', noWarp:true, x:660, y:425, label:'SD Demon',
        bef:{t:'chase', z:'OR'}}
      ], ev:[
       {t:'sek', a:0, w:'nebenziel', a2:'Destroy the SD Demon', kurz:'SD Demon', zu:'DE'},
       {t:'vernichtet', a:'DE', w:'nebenOk', a2:'The Demon is down'},
       {t:'verlaesst', a:'CG', w:'zielerfuellt', a2:'Cargo 1 is through'},
       {t:'vernichtet', a:'CG', w:'zielverfehlt', a2:'Cargo 1 is lost'},
       // the mission ends once both buttons are decided (GRUNDREGELN)
       {t:'vernichtet', a:'DE', wenn:{t:'verlaesst', a:'CG'}, w:'abzug', a2:''},
       {t:'vernichtet', a:'DE', wenn:{t:'vernichtet', a:'CG'}, w:'abzug', a2:''},
       {t:'verlaesst', a:'CG', wenn:{t:'vernichtet', a:'DE'}, w:'abzug', a2:''},
       {t:'vernichtet', a:'CG', wenn:{t:'vernichtet', a:'DE'}, w:'abzug', a2:''}
      ]},

  // Test bench for the giants (F202 step 4), &m=89: the Colossus runs
  // straight along the bottom and never turns, the Sathanas has no order
  // and stands and fights above her. A few fighters on each side.
  // Test bench for the hull/shield balance trial (Silvio, 16.12.2026),
  // reached with &m=88 (Silvio chose 20 s for the Fenris under an
  // Apollo with two ML-16, Anubis always 3 s). Wave after wave: Anubis,
  // Seth and Horus, Osiris bombers, then a Bast, an Elysium and an Isis that
  // stand still (engines can be disabled), last a Fenris.
  88:{name:'Test: Balance', era:'fs1', orig:1, ship:'fiapollo', fac:'shivan', o:'clear', live:30,
      ziel:'Shoot them all', u:[
       {id:'B1', c:'fi', n:1, size:1, spr:'fianubis', fac:'hol', wait:true, noShield:true, x:600, y:230, bef:{t:'chase', z:'player'}},
       {id:'B1', c:'fi', n:1, size:1, spr:'fianubis', fac:'hol', wait:true, noShield:true, x:620, y:250, bef:{t:'chase', z:'player'}},
       {id:'B1', c:'fi', n:1, size:1, spr:'fianubis', fac:'hol', wait:true, noShield:true, x:600, y:270, bef:{t:'chase', z:'player'}},
       {id:'B2', c:'fi', n:1, size:1, spr:'fiseth', fac:'hol', wait:true, noShield:true, x:600, y:220, bef:{t:'chase', z:'player'}},
       {id:'B2', c:'fi', n:1, size:1, spr:'fiseth', fac:'hol', wait:true, noShield:true, x:620, y:240, bef:{t:'chase', z:'player'}},
       {id:'B2', c:'fi', n:1, size:1, spr:'fihorus', fac:'hol', wait:true, noShield:true, x:600, y:260, bef:{t:'chase', z:'player'}},
       {id:'B2', c:'fi', n:1, size:1, spr:'fihorus', fac:'hol', wait:true, noShield:true, x:620, y:280, bef:{t:'chase', z:'player'}},
       {id:'B3', c:'bo', n:1, size:1, spr:'boosiris', fac:'hol', wait:true, noShield:true, x:620, y:235, bef:{t:'chase', z:'player'}},
       {id:'B3', c:'bo', n:1, size:1, spr:'boosiris', fac:'hol', wait:true, noShield:true, x:620, y:265, bef:{t:'chase', z:'player'}},
       {id:'B4', c:'fr', n:1, spr:'frbast', fac:'hol', wait:true, t:2, x:520, y:160, silent:true, noFlee:true, label:'PVFr Bast', bef:{t:'stay'}},
       {id:'B4', c:'tr', n:1, spr:'trelysium', fac:'hol', wait:true, t:2, x:600, y:250, silent:true, noFlee:true, label:'GTT Elysium', bef:{t:'stay'}},
       {id:'B4', c:'tr', n:1, spr:'trisis', fac:'hol', wait:true, t:2, x:520, y:340, silent:true, noFlee:true, label:'PVT Isis', bef:{t:'stay'}},
       {id:'B5', c:'cr', n:1, spr:'crfenris', fac:'hol', wait:true, silent:true, noShield:true, x:620, y:250, noFlee:true, label:'GTC Fenris', bef:{t:'stay', h:0}}
      ], ev:[
       {t:'sek', a:3, w:'einwarpen', a2:'B1'},
       {t:'alleZerstoert', a:'B1', d:3, w:'einwarpen', a2:'B2'},
       {t:'alleZerstoert', a:'B2', d:3, w:'einwarpen', a2:'B3'},
       {t:'alleZerstoert', a:'B3', d:3, w:'einwarpen', a2:'B4'},
       {t:'alleZerstoert', a:'B4', d:3, w:'einwarpen', a2:'B5'},
       {t:'vernichtet', a:'B5', w:'zielerfuellt', a2:'All down'},
       {t:'vernichtet', a:'B5', w:'abzug', a2:''}
      ]},

  89:{name:'Test: Giants', ship:'fimyrmidon', pri:['subach'], sec:'harpoon', fac:'shivan', o:'clear', live:12,
      ziel:'Watch the rules', u:[
       {id:'W1', c:'fi', n:1, size:3, spr:'fimyrmidon', side:'ally', y:250, label:'Alpha'},
       {id:'CO', c:'de', n:1, spr:'sdcolossus', ally:'colossus_story', side:'ally', noWarp:true, x:300, y:402, label:'GTVA Colossus',
        bef:{t:'wp', p:[[760,402]]}},
       {id:'SJ', c:'sd', n:1, spr:'sdsathanas', fac:'shivan', noWarp:true, still:true, x:500, y:152, label:'SJ Sathanas',
        bef:{t:'none'}},
       {id:'EF', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', x:720, y:320, bef:{t:'chase', z:'W1'}}
      ], ev:[]},

  // Test bench for capital ship deaths (F194, Silvio, 13.12.2026), reached
  // with &m=96. Ten capital ships in two rows, each with a sliver of hull and
  // no shield, that ignore the player and do not fire: one or two shots and
  // each goes down the long way. Nothing to win.
  96:{name:'Test: Capital deaths', orig:15, ship:'fiherc', pri:['prom1','banshee'],
      sec:'hornet1', fac:'shivan', o:'clear', live:12, neb:'BeAquilae', sky:'beaq',
      ziel:'Shoot them', u:[
       {id:'K1', c:'de', n:1, spr:'deorionright', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:520, y:50, label:'Orion'},
       {id:'K2', c:'de', n:1, spr:'dedemon', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:520, y:125, label:'Demon'},
       {id:'K3', c:'de', n:1, spr:'deravana', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:520, y:200, label:'Ravana'},
       {id:'K4', c:'de', n:1, spr:'detyphon', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:520, y:275, label:'Typhon'},
       {id:'K5', c:'cr', n:1, spr:'crcain', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:520, y:350, label:'Cain'},
       {id:'K6', c:'cr', n:1, spr:'crlilith', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:850, y:50, label:'Lilith'},
       {id:'K7', c:'cr', n:1, spr:'crrakshasa', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:850, y:125, label:'Rakshasa'},
       {id:'K8', c:'cr', n:1, spr:'craeolus', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:850, y:200, label:'Aeolus'},
       {id:'K9', c:'de', n:1, spr:'dehecate', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:850, y:275, label:'Hecate'},
       {id:'K10', c:'de', n:1, spr:'dehatshepsut', fac:'shivan', noPlayer:true, noFire:true, noShield:true, hurt:0.03, still:true, noWarp:true, x:850, y:350, label:'Hatshepsut'}
      ], ev:[]},

  // Test bench for the beam turrets with a barrel (F188, Silvio, 11.12.2026),
  // reached with &m=94: the Orion, Hippocrates, Cain, Lilith and Demon each
  // fire at the allied Arcadia without pause, as the Hades does in m=93.
  // Nothing fires at the player's hull; nothing to win.
  94:{name:'Test: Barrel beams', orig:15, ship:'fiherc', pri:['prom1','banshee'],
      sec:'hornet1', fac:'shivan', o:'clear', live:8, neb:'BeAquilae', sky:'beaq',
      ziel:'Look them over', u:[
       {id:'AS', c:'in', n:1, spr:'inarcadia', ally:'ter_tombaugh', side:'ally', invuln:true, noFire:true, still:true, noWarp:true, x:250, y:150, label:'Arcadia (target)'},
       {id:'T1', c:'de', n:1, spr:'deorionright', fac:'ntf', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:640, y:200,
        beamFocus:'AS', fireOnly:true, label:'GTD Orion'},
       {id:'T2', c:'cr', n:1, spr:'mehippocrates', fac:'ntf', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:560, y:60,
        beamFocus:'AS', fireOnly:true, label:'Hippocrates'},
       {id:'T3', c:'cr', n:1, spr:'crcain', fac:'shivan', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:560, y:330,
        beamFocus:'AS', fireOnly:true, label:'Cain'},
       {id:'T4', c:'cr', n:1, spr:'crlilith', fac:'shivan', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:760, y:320,
        beamFocus:'AS', fireOnly:true, label:'Lilith'},
       {id:'T5', c:'de', n:1, spr:'dedemon', fac:'shivan', invuln:true, shieldShow:true, noSubs:true, still:true, noWarp:true, x:760, y:80,
        beamFocus:'AS', fireOnly:true, label:'Demon'}
      ], ev:[
       {t:'vernichtet', a:'AS', w:'abzug', a2:'', hold:true}
      ]},

  92:{name:'Test: Freighters and Cargo', era:'str', orig:18, ship:'filoki', pri:['prom1','avenger'],
      sec:'hornet1', fac:'shivan', o:'clear', live:6,
      ziel:'Look them over', u:[
       {id:'S1', c:'fr', n:1, spr:'frposeidon', side:'ally', x:115.3, y:195, label:"GTFr Poseidon"},
       {id:'S2', c:'fr', n:1, spr:'frchronos', side:'ally', x:138.7, y:195, label:"GTFr Chronos"},
       {id:'S3', c:'fr', n:1, spr:'frbast', side:'ally', x:159.9, y:195, label:"PVFr Bast"},
       {id:'S4', c:'fr', n:1, spr:'frmaat', side:'ally', x:173.3, y:195, label:"PVFr Ma'at"},
       {id:'S5', c:'fr', n:1, spr:'frsatis', side:'ally', x:193.8, y:195, label:"PVFr Satis"},
       {id:'S6', c:'fr', n:1, spr:'frmephisto', side:'ally', x:213.3, y:195, label:"SFr Mephisto"},
       {id:'S7', c:'fr', n:1, spr:'frasmodeus', side:'ally', x:234.2, y:195, label:"SFr Asmodeus"},
       {id:'S8', c:'tr', n:1, spr:'trelysium', side:'ally', x:112.2, y:222, label:"GTT Elysium"},
       {id:'S9', c:'tr', n:1, spr:'trisis', side:'ally', x:120.6, y:222, label:"PVT Isis"},
       {id:'S10', c:'tr', n:1, spr:'trazrael', side:'ally', x:131.5, y:222, label:"ST Azrael"},
       {id:'S11', c:'fc', n:1, spr:'fcsc5', side:'ally', x:141.8, y:222, label:"SC 5"},
       {id:'S12', c:'fc', n:1, spr:'fcvc3', side:'ally', x:148.5, y:222, label:"VC 3"},
       {id:'S13', c:'fc', n:1, spr:'fcvac4', side:'ally', x:156.4, y:222, label:"VAC 4"},
       {id:'S14', c:'fc', n:1, spr:'fcsac2', side:'ally', x:166.0, y:222, label:"SAC 2"},
       {id:'S15', c:'fc', n:1, spr:'fctc2', side:'ally', x:176.5, y:222, label:"TC 2"},
       {id:'S16', c:'fc', n:1, spr:'fctsc2', side:'ally', x:187.8, y:222, label:"TSC 2"},
       {id:'S17', c:'fc', n:1, spr:'fctac1', side:'ally', x:201.5, y:222, label:"TAC 1"},
       {id:'D18', c:'fr', n:1, spr:'frposeidon', side:'ally', x:115.3, y:250, label:"GTFr Poseidon"},
       {id:'D18K', c:'fc', n:1, spr:'fcsac2', side:'ally', ride:'D18', label:"SAC 2"},
       {id:'D19', c:'fr', n:1, spr:'frposeidon', side:'ally', x:131.9, y:250, label:"GTFr Poseidon"},
       {id:'D19K', c:'fc', n:1, spr:'fcsc5', side:'ally', ride:'D19', label:"SC 5"},
       {id:'D20', c:'fr', n:1, spr:'frposeidon', side:'ally', x:148.4, y:250, label:"GTFr Poseidon"},
       {id:'D20K', c:'fc', n:1, spr:'fcvc3', side:'ally', ride:'D20', label:"VC 3"},
       {id:'D21', c:'fr', n:1, spr:'frposeidon', side:'ally', x:165.0, y:250, label:"GTFr Poseidon"},
       {id:'D21K', c:'fc', n:1, spr:'fcvac4', side:'ally', ride:'D21', label:"VAC 4"},
       {id:'D22', c:'fr', n:1, spr:'frposeidon', side:'ally', x:181.6, y:250, label:"GTFr Poseidon"},
       {id:'D22K', c:'fc', n:1, spr:'fctsc2', side:'ally', ride:'D22', label:"TSC 2"},
       {id:'D23', c:'fr', n:1, spr:'frchronos', side:'ally', x:207.0, y:250, label:"GTFr Chronos"},
       {id:'D23K', c:'fc', n:1, spr:'fctac1', side:'ally', ride:'D23', label:"TAC 1"},
       {id:'D24', c:'fr', n:1, spr:'frchronos', side:'ally', x:241.2, y:250, label:"GTFr Chronos"},
       {id:'D24K', c:'fc', n:1, spr:'fcvc3', side:'ally', ride:'D24', label:"VC 3"},
       {id:'D25', c:'fr', n:1, spr:'frchronos', side:'ally', x:275.5, y:250, label:"GTFr Chronos"},
       {id:'D25K', c:'fc', n:1, spr:'fcvac4', side:'ally', ride:'D25', label:"VAC 4"},
       {id:'D26', c:'fr', n:1, spr:'frmaat', side:'ally', x:116.3, y:275, label:"PVFr Ma'at"},
       {id:'D26K', c:'fc', n:1, spr:'fcvac4', side:'ally', ride:'D26', label:"VAC 4"},
       {id:'D27', c:'fr', n:1, spr:'frmaat', side:'ally', x:134.8, y:275, label:"PVFr Ma'at"},
       {id:'D27K', c:'fc', n:1, spr:'fcvc3', side:'ally', ride:'D27', label:"VC 3"},
       {id:'D28', c:'fr', n:1, spr:'frbast', side:'ally', x:150.2, y:275, label:"PVFr Bast"},
       {id:'D28K', c:'fc', n:1, spr:'fcvc3', side:'ally', ride:'D28', label:"VC 3"},
       {id:'D29', c:'fr', n:1, spr:'frmephisto', side:'ally', x:164.5, y:275, label:"SFr Mephisto"},
       {id:'D29K', c:'fc', n:1, spr:'fcsc5', side:'ally', ride:'D29', label:"SC 5"},
       {id:'D30', c:'fr', n:1, spr:'frasmodeus', side:'ally', x:187.4, y:275, label:"SFr Asmodeus"},
       {id:'D30K', c:'fc', n:1, spr:'fcsc5', side:'ally', ride:'D30', label:"SC 5"},
       {id:'D31', c:'tr', n:1, spr:'trelysium', side:'ally', x:207.4, y:275, label:"GTT Elysium"},
       {id:'D31K', c:'fc', n:1, spr:'fcsc5', side:'ally', ride:'D31', label:"SC 5"},
       {id:'D32', c:'tr', n:1, spr:'trelysium', side:'ally', x:217.8, y:275, label:"GTT Elysium"},
       {id:'D32K', c:'fc', n:1, spr:'fcvc3', side:'ally', ride:'D32', label:"VC 3"},
       {id:'L33', c:'fr', n:1, spr:'frposeidon', side:'ally', x:110.0, y:300.0, loop:[[330,300],[330,380],[110,380],[110,300]], label:"GTFr Poseidon"},
       {id:'L33K', c:'fc', n:1, spr:'fcsac2', side:'ally', ride:'L33', label:"SAC 2"},
       {id:'L34', c:'fr', n:1, spr:'frchronos', side:'ally', x:164.5, y:300.0, loop:[[330,300],[330,380],[110,380],[110,300]], label:"GTFr Chronos"},
       {id:'L34K', c:'fc', n:1, spr:'fctac1', side:'ally', ride:'L34', label:"TAC 1"},
       {id:'L35', c:'fr', n:1, spr:'frmaat', side:'ally', x:219.1, y:300.0, loop:[[330,300],[330,380],[110,380],[110,300]], label:"PVFr Ma'at"},
       {id:'L35K', c:'fc', n:1, spr:'fcvac4', side:'ally', ride:'L35', label:"VAC 4"},
       {id:'L36', c:'fr', n:1, spr:'frbast', side:'ally', x:273.6, y:300.0, loop:[[330,300],[330,380],[110,380],[110,300]], label:"PVFr Bast"},
       {id:'L36K', c:'fc', n:1, spr:'fcvc3', side:'ally', ride:'L36', label:"VC 3"},
       {id:'L37', c:'fr', n:1, spr:'frmephisto', side:'ally', x:328.2, y:300.0, loop:[[330,300],[330,380],[110,380],[110,300]], label:"SFr Mephisto"},
       {id:'L37K', c:'fc', n:1, spr:'fcsc5', side:'ally', ride:'L37', label:"SC 5"},
       {id:'L38', c:'fr', n:1, spr:'frasmodeus', side:'ally', x:330.0, y:352.7, loop:[[330,380],[110,380],[110,300],[330,300]], label:"SFr Asmodeus"},
       {id:'L38K', c:'fc', n:1, spr:'fcsc5', side:'ally', ride:'L38', label:"SC 5"},
       {id:'L39', c:'fr', n:1, spr:'frchronos', side:'ally', x:302.7, y:380.0, loop:[[110,380],[110,300],[330,300],[330,380]], label:"GTFr Chronos"},
       {id:'L39K', c:'fc', n:1, spr:'fcvac4', side:'ally', ride:'L39', label:"VAC 4"},
       {id:'L40', c:'tr', n:1, spr:'trelysium', side:'ally', x:248.2, y:380.0, loop:[[110,380],[110,300],[330,300],[330,380]], label:"GTT Elysium"},
       {id:'L40K', c:'fc', n:1, spr:'fcsc5', side:'ally', ride:'L40', label:"SC 5"},
       {id:'L41', c:'fr', n:1, spr:'frsatis', side:'ally', x:193.6, y:380.0, loop:[[110,380],[110,300],[330,300],[330,380]], label:"PVFr Satis"},
       {id:'L42', c:'tr', n:1, spr:'trazrael', side:'ally', x:139.1, y:380.0, loop:[[110,380],[110,300],[330,300],[330,380]], label:"ST Azrael"},
       {id:'L43', c:'tr', n:1, spr:'trisis', side:'ally', x:110.0, y:354.5, loop:[[110,300],[330,300],[330,380],[110,380]], label:"PVT Isis"}
     ], ev:[
       // held open for as long as Silvio looks: nothing here ever falls
       {t:'vernichtet', a:'S1', w:'abzug', a2:'', hold:true}
     ]},
  // ── FS1 STRAND (v240) ──────────────────────────────────────
  // The FS1 campaign, as drafted with Silvio (FS1_MISSIONEN.md). era: the
  // strand, orig: the number of the original in the FS1 campaign - the
  // FS1 rules and weapon dates count in it (F21). Wings come when the one
  // before is down, at the latest 30 s after it arrived ('da' with d).
  // Their enemy are the Vasudans of the war, tagged 'hol' for their hulls
  // and colours; ramsOnContact() keeps the Hammer of Light's doctrine off
  // them. No home ship in these three: no rearm (F22).

  // Eve of Destruction (fs1/sm1-01a), rebuilt 15.12.2026 from the original
  // file by the global rules (GRUNDREGELN, Silvio's draft of round 1):
  // positions from tools/abbildung.py (factor 1.0), orders and trigger chains
  // from the file, the seconds n new. The Orff stands still (no order);
  // five Anubis wings come one after the other, Leo (the original's Hard
  // wing) always; the Delta wing arrives when the last of them is down.
  // A wing that jumps out on its own clock counts as gone like a destroyed
  // one (Silvio, 15.12.2026). No Distress Beacon: there is no model for it.
  1: {name:'Eve of Destruction', era:'fs1', orig:1, ship:'fiapollo', fac:'hol', o:'clear', live:20,
      ziel:'Protect the GTC Orff',
      zielKurz:'GTC Orff', zielZu:'A1',
      brief:{text:'Vasudan fighters are attacking the GTC Orff. We are her only escort. '+
                  'Protect the Cruiser.',
             ziele:['Protect the GTC Orff']}, u:[
       {id:'A1', c:'cr', n:1, spr:'crfenris', side:'ally', label:'GTC Orff', x:155.9, y:248.4, noShield:true, mark:'protect', noWarp:true, bef:{t:'stay', h:0}},
       {id:'W1', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', label:'Alpha 2', y:248.4, noShield:true, bef:{t:'wp', p:[[207.7,248.3],[344.3,248.3],[440.4,248.3],[582.7,248.3]]}},
       {id:'V', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:683.5, y:284.3, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'V', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:694.0, y:301.7, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:457.3, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:444.2, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:383.3, y:204.1, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:398.3, y:211.7, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'AR3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:391.1, y:219.6, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:732.5, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:728.4, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'PI3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:710.7, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'LE', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:147.1, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'LE', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:170.9, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'LE', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:197.6, y:248.4, noShield:true, bef:{t:'chase', z:'A1'}},
       {id:'DE', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:248.4, noShield:true, bef:{t:'guard', z:'A1'}},
       {id:'DE', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:248.4, noShield:true, bef:{t:'guard', z:'A1'}}
     ], ev:[
       // the chain: n in seconds (original in the draft)
       {t:'sek', a:5, w:'einwarpen', a2:'V'},
       {t:'anzahlUnter', a:'V', b:2, d:4, w:'einwarpen', a2:'CN'},
       {t:'sek', a:36, w:'einwarpen', a2:'CN'},
       {t:'anzahlUnter', a:'CN', b:2, d:5, w:'einwarpen', a2:'AR'},
       {t:'anzahlUnter', a:'CN', b:2, d:5, w:'einwarpen', a2:'AR3'},
       {t:'sek', a:90, w:'einwarpen', a2:'AR'},
       {t:'sek', a:90, w:'einwarpen', a2:'AR3'},
       {t:'alleZerstoert', a:'AR+AR3', d:4, w:'einwarpen', a2:'PI'},
       {t:'alleZerstoert', a:'AR+AR3', d:4, w:'einwarpen', a2:'PI3'},
       {t:'anzahlUnter', a:'AR+AR3', b:3, d:4, w:'einwarpen', a2:'LE'},
       {t:'alleZerstoert', a:'PI+PI3+LE', d:4, w:'einwarpen', a2:'DE'},
       // the wings that are still there jump out on their clock
       {t:'sek', a:90, w:'raus', a2:'V'},
       {t:'sek', a:135, w:'raus', a2:'CN'},
       {t:'sek', a:180, w:'raus', a2:'AR'},
       {t:'sek', a:180, w:'raus', a2:'AR3'},
       // Alpha 2 flies her path until the first Vasudans arrive, then hunts
       {t:'da', a:'V', w:'befehl', wa:'W1', bef:{t:'none'}},
       // one Anubis of the later wings goes for the player while he is healthy
       {t:'spielerUeber', b:80, wenn:{t:'da', a:'AR3'}, w:'befehl', wa:'AR3', bef:{t:'chase', z:'player'}},
       {t:'spielerUeber', b:60, wenn:{t:'da', a:'PI3'}, w:'befehl', wa:'PI3', bef:{t:'chase', z:'player'}},
       // the second button, once the first Vasudans are here
       {t:'da', a:'V', w:'nebenziel', a2:'Destroy the Vasudan fighters',
        kurz:'Vasudan fighters', zu:'V+CN+AR+AR3+PI+PI3+LE', soll:13, zaehl:'abschuss'},
       {t:'alleZerstoert', a:'V+CN+AR+AR3+PI+PI3+LE', w:'nebenEnde', a2:'', fuer:'Vasudan fighters'},
       // the ends - order counts: an 'abzug' closes every later event
       {t:'da', a:'DE', w:'zielerfuellt', a2:'The Orff is safe'},
       // over once both buttons are decided: the Delta is here and the
       // Vasudans are all down or gone (whichever comes last)
       {t:'da', a:'DE', wenn:{t:'alleZerstoert', a:'V+CN+AR+AR3+PI+PI3+LE'}, w:'abzug', a2:''},
       {t:'alleZerstoert', a:'V+CN+AR+AR3+PI+PI3+LE', wenn:{t:'da', a:'DE'}, w:'abzug', a2:''},
       {t:'vernichtet', a:'A1', w:'zielverfehlt', a2:'GTC Orff destroyed'},
       {t:'vernichtet', a:'A1', w:'abzug', a2:''}
     ]},

  // The Field of Battle (fs1/sm1-02a), rebuilt 15.12.2026 from the original
  // file by the global rules: the twelve Anubis stand silent (play dead) in
  // their four places, as spread in height as the original has them
  // (factor 0.23); a wing wakes when one of ours comes near and hunts Alpha.
  // The ace comes when nine of the twelve are down (the Hard condition of the
  // original always holds, Silvio 15.12.2026).
  2: {name:'The Field of Battle', era:'fs1', orig:2, mass:0.23, ship:'fiapollo', fac:'hol', o:'clear', live:20, stillRocks:true,
      // comparison with the original file (tools/abgleich.js)
      abgleich:{gewollt:{'pruefung:befehl:8':'Silvio 18.12.2026: Ja, passt', 'pruefung:befehl:10':'Silvio 18.12.2026: Ja, passt'}, namen:{R1:'-', W:'Alpha 2+Alpha 3', W4:'Alpha 4', AC:'Ace'}},
      ziel:'Destroy all Vasudan fighters',
      zielKurz:'Vasudan fighters', zielZu:'AR+CN+PI+VI',
      zielSoll:12, zielZaehl:'abschuss',
      brief:{text:'Vasudan fighters are hiding inside the asteroid field. '+
                  'Sweep the area and destroy them all.',
             ziele:['Destroy all Vasudan fighters']}, u:[
       {id:'R1', c:'ast', n:70, spread:1},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:205.4, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:205.4, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'W4', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:205.4, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:435.0, y:464.3, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:432.3, y:464.3, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:441.0, y:464.3, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', x:592.0, y:41.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', x:598.1, y:41.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', x:598.8, y:41.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', x:350.0, y:252.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', x:372.2, y:252.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', x:373.5, y:252.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', x:738.7, y:329.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', x:736.7, y:329.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', x:746.1, y:329.4, noShield:true, noWarp:true, holdFire:true, bef:{t:'stay'}},
       {id:'AC', c:'fi', n:1, size:1, spr:'fiseth', wait:true, label:'Vasudan ace', x:436.4, y:270.7, noShield:true, spare:true, bef:{t:'stay'}}
     ], ev:[
       // a wing wakes when one of ours is within 1250 m of the original
       // (290 m here) and goes for Alpha
       {t:'allyNahe', a:'AR', b:127, w:'befehl', wa:'AR', bef:{t:'chase', z:'player+W+W4'}},
       {t:'allyNahe', a:'AR', b:127, w:'merken', a2:'awake'},
       {t:'allyNahe', a:'CN', b:127, w:'befehl', wa:'CN', bef:{t:'chase', z:'player+W+W4'}},
       {t:'allyNahe', a:'CN', b:127, w:'merken', a2:'awake'},
       {t:'allyNahe', a:'PI', b:127, w:'befehl', wa:'PI', bef:{t:'chase', z:'player+W+W4'}},
       {t:'allyNahe', a:'PI', b:127, w:'merken', a2:'awake'},
       {t:'allyNahe', a:'VI', b:127, w:'befehl', wa:'VI', bef:{t:'chase', z:'player+W+W4'}},
       {t:'allyNahe', a:'VI', b:127, w:'merken', a2:'awake'},
       // nobody found anything after 54 s: Alpha 4 leads the way to Cancer
       {t:'sek', a:54, solange:{t:'gemerkt', a:'awake'}, w:'befehl', wa:'W4', bef:{t:'chase', z:'CN'}},
       // the ace: nine of twelve down; he hunts Alpha 1 once he is near
       {t:'anzahlUnter', a:'AR+CN+PI+VI', b:4, w:'einwarpen', a2:'AC'},
       {t:'nahe', a:'AC', b:127, w:'befehl', wa:'AC', bef:{t:'chase', z:'player'}},
       {t:'da', a:'AC', w:'bonus', a2:'Shoot down the Vasudan ace',
        kurz:'The ace', zu:'AC'},
       {t:'vernichtet', a:'AC', w:'bonusOk', a2:'The ace is down', fuer:'The ace'},
       {t:'alleZerstoert', a:'AR+CN+PI+VI', w:'zielerfuellt', a2:'All Vasudans destroyed'},
       // over when both buttons are decided
       {t:'alleZerstoert', a:'AR+CN+PI+VI+AC', w:'abzug', a2:''}
     ]},

  // Small Deadly Space (fs1/sm1-03a), rebuilt 15.12.2026 from the original
  // file by the global rules (factor 0.57): two Vasudan freighters go for
  // the containers, the Omega comes for the prototype once the field is
  // clear, Scorpio hunts her and the Orff ends it.
  3: {name:'Small Deadly Space', era:'fs1', orig:3, mass:0.57, ship:'fiapollo', fac:'hol', o:'clear', live:30,
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 19.12.2026: einfach enden darf die Mission nicht, wenn die Kiste noch da, aber nicht gescannt ist',
                       'pruefung:ende:kaempfer':'Silvio 19.12.2026: einfach enden darf die Mission nicht, wenn die Kiste noch da, aber nicht gescannt ist',
                       'pruefung:knopf:DESTROY THE SECOND WAVE':'Silvio 18.12.2026: Ja, passt'}, namen:{W1:'Alpha 2', CG:'Cargo 3+Cargo 4+Cargo 6+Cargo 7+Cargo 8+Cargo 9', C5:'Cargo 5', P1:'Cargo 2', C1:'Cargo 1',
                       SC:'Scorpio 1+Scorpio 2', S3:'Scorpio 3', SC2:'Scorpio#2', SC3:'Scorpio#3', SC4:'Scorpio#4',
                       SC5:'Scorpio#5', SC6:'Scorpio#6', SC7:'Scorpio#7', SC8:'Scorpio#8'}},
      ziel:'Secure the area', zielKurz:'Secure area',
      brief:{text:'Vasudans are raiding our cargo depots and try to steal what\'s ours. '+
                  'Destroy any strike craft you encounter and keep our cargo safe.\n'+
                  'The GTT Omega will then warp in and recover the most important freight. '+
                  'Cover her until she leaves.',
             ziele:['Secure the area','Destroy the freighters','Protect the cargo','Find the weapon prototype']}, u:[
       {id:'W1', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:189.8, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:189.8, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:189.8, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'DE', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:254.0, noShield:true, bef:{t:'none'}},
       {id:'DE', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:254.0, noShield:true, bef:{t:'none'}},
       {id:'CG', c:'fc', n:1, spr:'fcvc3', x:732.1, y:254.0, noShield:true, noWarp:true},
       {id:'CG', c:'fc', n:1, spr:'fcvc3', x:592.1, y:254.0, noShield:true, noWarp:true},
       {id:'CG', c:'fc', n:1, spr:'fcvc3', x:648.1, y:254.0, noShield:true, noWarp:true},
       {id:'CG', c:'fc', n:1, spr:'fcvc3', x:676.1, y:254.0, noShield:true, noWarp:true},
       {id:'CG', c:'fc', n:1, spr:'fcvac4', x:536.1, y:254.0, noShield:true, noWarp:true},
       {id:'CG', c:'fc', n:1, spr:'fcvc3', x:564.1, y:254.0, noShield:true, noWarp:true},
       {id:'C5', c:'fc', n:1, spr:'fcvc3', x:620.1, y:254.0, noShield:true, noWarp:true},
       {id:'P1', c:'fc', n:1, spr:'fcvac4', x:704.1, y:254.0, noShield:true, scan:true, noWarp:true},
       {id:'C1', c:'fc', n:1, spr:'fcvc3', x:654.4, y:225.5, noShield:true, noWarp:true},
       {id:'F2', silent:true, mark:'destroy', c:'fr', n:1, spr:'frmaat', t:2, x:628.7, y:236.0, noShield:true, dockTo:'C5', escape:0.25, escWarp:true, escHit:true, escDelay:25, label:'PVFr Ma\'at'},
       {id:'F1', silent:true, mark:'destroy', c:'fr', n:1, spr:'frbast', t:2, x:611.6, y:217.7, noShield:true, label:'PVFr Bast', bef:{t:'wp', p:[[652.5,312.4],[649.4,279.0],[606.4,179.3]], dep:45}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:613.3, y:254.0, noShield:true, noWarp:true, bef:{t:'guard', z:'F1'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:619.0, y:254.0, noShield:true, noWarp:true, bef:{t:'guard', z:'F1'}},
       {id:'AR3', c:'fi', n:1, size:1, spr:'fianubis', x:629.1, y:254.0, noShield:true, noWarp:true, bef:{t:'guard', z:'F1'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', x:682.1, y:174.4, noShield:true, noWarp:true, bef:{t:'wp', p:[[591.0,253.5],[578.3,254.0],[681.5,179.8],[698.2,254.0]]}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', x:680.8, y:174.4, noShield:true, noWarp:true, bef:{t:'wp', p:[[591.0,253.5],[578.3,254.0],[681.5,179.8],[698.2,254.0]]}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:688.0, y:240.6, noShield:true, bef:{t:'guard', z:'F2'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:700.4, y:240.6, noShield:true, bef:{t:'guard', z:'F2'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:541.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:551.1, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'OM', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, label:'GTT Omega', x:450.5, y:254.0, noShield:true, warpIn:true, dockTo:'P1', dockLater:true, dockHold:8, dockLabel:'LOADING', jumpIfEmpty:true, mark:'protect'},
       {id:'SC', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC4', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC4', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC4', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC5', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC5', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC5', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC6', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC6', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC6', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC7', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC7', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC7', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC8', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:764.0, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC8', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:759.4, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'SC8', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:254.0, noShield:true, bef:{t:'chase', z:'player+W1+EP+DE'}},
       {id:'OF', mark:'protect', c:'cr', n:1, spr:'crfenris', side:'ally', wait:true, label:'GTC Orff', x:761.7, y:254.0, noShield:true, stay:true, bef:{t:'wp', p:[[591.0,253.5],[578.3,254.0],[681.5,179.8],[698.2,254.0]]}}
     ], ev:[
       {t:'sek', a:11, w:'befehl', wa:'W1', bef:{t:'chase', z:'AR'}},
       {t:'sek', a:11, w:'befehl', wa:'EP', bef:{t:'chase', z:'CN'}},
       // Cancer follows its path first, then hunts any of ours
       {t:'sek', a:30, w:'befehl', wa:'CN', bef:{t:'chase', z:'player+W1+EP+DE'}},
       // buttons
       {t:'sek', a:3, w:'nebenziel', a2:'Destroy the freighters', kurz:'Freighters', zu:'F1+F2', soll:2, zaehl:'vernichtet'},
       {t:'anzahlUnter', a:'F1+F2', b:1, w:'nebenEnde', a2:'', fuer:'Freighters'},
       {t:'sek', a:3, w:'nebenziel', a2:'Protect the cargo', kurz:'Cargo', zu:'CG+C5+P1', col:'protect'},
       {t:'anzahlUnter', a:'CG+C5+P1', b:8, w:'nebenFail', a2:'Cargo lost', fuer:'Cargo'},
       {t:'sek', a:4, w:'bonus', a2:'Find the weapon prototype', kurz:'Prototype', zu:'P1', col:'none'},
       {t:'gescannt', a:'P1', w:'bonusOk', a2:'Weapon prototype found', fuer:'Prototype'},
       // Virgo comes when one Aries is down or a freighter is hurt
       {t:'anzahlUnter', a:'AR', b:2, w:'einwarpen', a2:'VI'},
       {t:'rumpfUnter', a:'F2', b:70, w:'einwarpen', a2:'VI'},
       {t:'rumpfUnter', a:'F1', b:80, w:'einwarpen', a2:'VI'},
       {t:'da', a:'VI', w:'merken', a2:'virgo'},
       // Pisces 5 s after a freighter jumped out
       {t:'verlaesst', a:'F1', d:5, w:'einwarpen', a2:'PI'},
       {t:'verlaesst', a:'F2', d:5, w:'einwarpen', a2:'PI'},
       {t:'da', a:'PI', w:'nebenziel', a2:'Destroy the second wave', kurz:'Second wave', zu:'PI', soll:2, zaehl:'abschuss'},
       {t:'alleZerstoert', a:'PI', w:'nebenEnde', a2:'', fuer:'Second wave'},
       // the Omega: field clear and both freighters gone
       {t:'vernichtet', a:'F1+F2', wenn:{t:'alleZerstoert', a:'AR+AR3+CN+VI'}, d:2, w:'einwarpen', a2:'OM'},
       {t:'alleZerstoert', a:'PI', wenn:[{t:'alleZerstoert', a:'AR+AR3+CN+VI'},{t:'anzahlUnter', a:'F1+F2', b:1}], d:2, w:'einwarpen', a2:'OM'},
       {t:'anzahlUnter', a:'F1+F2', b:1, wenn:[{t:'alleZerstoert', a:'AR+AR3+CN+VI'},{t:'alleZerstoert', a:'PI'}], d:2, w:'einwarpen', a2:'OM'},
       // F218 (Silvio 19.12.2026: "Die Omega dockt auch an dem Container, wenn man ihn nicht scannt"):
       // she docks only once the prototype is scanned (F178). F220 (Silvio 19.12.2026: "einfach enden darf die
       // Mission nicht, wenn die Kiste noch da, aber nicht gescannt ist"): she waits for the scan, however long;
       // only with the prototype shot unscanned does she leave empty
       {t:'gescannt', a:'P1', w:'andocken', a2:'OM'},
       {t:'da', a:'OM', wenn:{t:'gescannt', a:'P1'}, w:'andocken', a2:'OM'},
       {t:'vernichtet', a:'P1', solange:{t:'gescannt', a:'P1'}, w:'bonusFail', a2:'Prototype lost', fuer:'Prototype'},
       {t:'vernichtet', a:'P1', solange:{t:'gescannt', a:'P1'}, w:'andocken', a2:'OM'},   // nothing there any more: she jumps out empty (jumpIfEmpty)
       {t:'da', a:'OM', wenn:{t:'vernichtet', a:'P1'}, solange:{t:'gescannt', a:'P1'}, w:'andocken', a2:'OM'},   // nothing there any more: she jumps out empty (jumpIfEmpty)
       // Scorpio: 6 s after she docks, unless the Orff is there already
       {t:'da', a:'OM', d:3, solange:{t:'da', a:'OF'}, w:'einwarpen', a2:'SC'},
       {t:'da', a:'OM', d:3, solange:{t:'da', a:'OF'}, w:'einwarpen', a2:'S3'},
       {t:'anzahlUnter', a:'SC+S3', b:2, w:'einwarpen', a2:'SC2'},
       {t:'anzahlUnter', a:'SC2', b:2, w:'einwarpen', a2:'SC3'},
       {t:'anzahlUnter', a:'SC3', b:2, w:'einwarpen', a2:'SC4'},
       // more waves while the Omega is still loading (no idle time)
       {t:'anzahlUnter', a:'SC4', b:2, solange:{t:'verlaesst', a:'OM'}, w:'einwarpen', a2:'SC5'},
       {t:'anzahlUnter', a:'SC5', b:2, solange:{t:'verlaesst', a:'OM'}, w:'einwarpen', a2:'SC6'},
       {t:'anzahlUnter', a:'SC6', b:2, solange:{t:'verlaesst', a:'OM'}, w:'einwarpen', a2:'SC7'},
       {t:'anzahlUnter', a:'SC7', b:2, solange:{t:'verlaesst', a:'OM'}, w:'einwarpen', a2:'SC8'},
       // the Orff 4 s after Scorpio 3 is down
       {t:'vernichtet', a:'S3', d:4, w:'einwarpen', a2:'OF'},
       {t:'da', a:'OF', w:'befehl', wa:'SC', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'SC2', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'SC3', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'SC4', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'SC5', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'SC6', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'SC7', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'SC8', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', w:'befehl', wa:'S3', bef:{t:'chase', z:'OF'}},
       {t:'da', a:'OF', d:4, w:'raus', a2:'EP'},
       {t:'da', a:'OF', w:'zielerfuellt', a2:'The area is secure'},
       // end: Orff here, Omega gone, all buttons decided
       // the containers stay as scenery once the Omega has gone or fallen
       {t:'verlaesst', a:'OM', w:'kulisse', a2:'CG'},
       {t:'verlaesst', a:'OM', w:'kulisse', a2:'C1'},
       {t:'verlaesst', a:'OM', w:'kulisse', a2:'P1'},
       {t:'verlaesst', a:'OM', w:'kulisse', a2:'C5'},
       {t:'verlaesst', a:'OM', wenn:[{t:'da', a:'OF'}], w:'abzug', a2:''},
       {t:'da', a:'OF', wenn:[{t:'verlaesst', a:'OM'}], w:'abzug', a2:''},
       {t:'vernichtet', a:'OM', w:'zielverfehlt', a2:'GTT Omega destroyed'},
       {t:'vernichtet', a:'OM', w:'kulisse', a2:'CG'},
       {t:'vernichtet', a:'OM', w:'kulisse', a2:'C1'},
       {t:'vernichtet', a:'OM', w:'kulisse', a2:'P1'},
       {t:'vernichtet', a:'OM', w:'kulisse', a2:'C5'},
       {t:'vernichtet', a:'OM', w:'abzug', a2:''},
       {t:'vernichtet', a:'OF', w:'zielverfehlt', a2:'GTC Orff destroyed'},
       {t:'vernichtet', a:'OF', w:'abzug', a2:''}
     ]},

  // Avenging Angels (fs1/sm1-04a), rebuilt 15.12.2026 from the original file
  // by the global rules (factor 0.27): the Omega and the Rasputin fly the
  // freighter path and run when hurt; a disabled Omega (engines) is taken by
  // the Comet, a disabled Rasputin by Intelligence (bonus).
  4: {name:'Avenging Angels', era:'fs1', orig:4, mass:0.27, ship:'fivalyrie', fac:'hol', o:'clear', live:30,
      abgleich:{gewollt:{'pruefung:befehl:27':'Silvio 18.12.2026: Ja, passt'}, namen:{VA:'-', WA:'Alpha 2+Alpha 3', WB:'Beta', TA:'Traitors Alpha', TB:'Traitors Beta', HR:'Aries 1+Aries 2', OS:'Aries 3',
                       T2:'GT Intelligence 1', T2E:'GT Intelligence 2'}},
      ziel:'Disable the Omega', zielKurz:'Omega', zielZu:'O1',
      brief:{text:'The GTT Omega is transporting defected Terran personnel and is to be taken '+
                  'intact. Disable her so she cannot run. '+
                  'The GTT Comet will board her. Cover the Comet until the Omega is ours.\n'+
                  'Intelligence assumes a Vasudan transport in the area. If you encounter it, '+
                  'try to disable it as well.',
             ziele:['Disable the Omega','Cover the Comet']}, u:[
       {id:'WA', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:262.3, noShield:true, bef:{t:'chase', z:'TA+TB+AR+HR+OS+CN+VA'}},
       {id:'WA', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:243.6, noShield:true, bef:{t:'chase', z:'TA+TB+AR+HR+OS+CN+VA'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:166.0, noShield:true, bef:{t:'chase', z:'TA+TB+AR+HR+OS+CN+VA'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:175.8, noShield:true, bef:{t:'chase', z:'TA+TB+AR+HR+OS+CN+VA'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:157.3, noShield:true, bef:{t:'chase', z:'TA+TB+AR+HR+OS+CN+VA'}},
       {id:'O1', silent:true, c:'tr', n:1, spr:'trelysium', x:745.0, y:303.3, noShield:true, mark:'disable', subs:'engines', capture:true, label:'GTT Omega', bef:{t:'none'}},
       {id:'R1', silent:true, c:'tr', n:1, spr:'trisis', x:503.3, y:284.5, noShield:true, subs:'engines', capture:true, hurt:0.5, label:'PVT Rasputin', mark:'disable', bef:{t:'none'}},   // F211 (Silvio 17.12.2026: no yellow frame, wingmen ignored the disable job)
       {id:'TA', c:'fi', n:1, size:1, spr:'fiapollo', x:764.0, y:317.1, noShield:true, bef:{t:'guard', z:'O1'}},
       {id:'TA', c:'fi', n:1, size:1, spr:'fiapollo', x:755.8, y:310.9, noShield:true, bef:{t:'guard', z:'O1'}},
       {id:'TB', c:'fi', n:1, size:1, spr:'fiapollo', x:738.0, y:297.6, noShield:true, bef:{t:'chase', z:'player+WA+WB'}},
       {id:'TB', c:'fi', n:1, size:1, spr:'fiapollo', x:728.5, y:290.6, noShield:true, bef:{t:'chase', z:'player+WA+WB'}},
       {id:'HR', c:'fi', n:1, size:1, spr:'fihorus', x:505.0, y:281.7, noShield:true, bef:{t:'guard', z:'R1'}},
       {id:'HR', c:'fi', n:1, size:1, spr:'fihorus', x:486.6, y:288.1, noShield:true, bef:{t:'guard', z:'R1'}},
       {id:'OS', c:'bo', n:1, size:1, spr:'boosiris', x:489.0, y:285.3, noShield:true, bef:{t:'chase', z:'player+WA+WB+EPS+DL'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:538.6, y:330.2, noShield:true, bef:{t:'chase', z:'WB'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:531.9, y:330.2, noShield:true, bef:{t:'chase', z:'WB'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:520.5, y:330.2, noShield:true, bef:{t:'chase', z:'WB'}},
       // F211 (Silvio 17.12.2026, card: idle time while the Omega makes for the Rasputin): one more Anubis wing
       // when she sets off (not in the original)
       {id:'VA', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:740.0, y:230.0, noShield:true, bef:{t:'chase', z:'player+WA+WB'}},
       {id:'VA', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:746.0, y:223.0, noShield:true, bef:{t:'chase', z:'player+WA+WB'}},
       {id:'VA', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:752.0, y:236.0, noShield:true, bef:{t:'chase', z:'player+WA+WB'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:739.5, y:330.2, noShield:true, bef:{t:'chase', z:'O1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:744.0, y:330.2, noShield:true, bef:{t:'chase', z:'O1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:733.1, y:330.2, noShield:true, bef:{t:'chase', z:'O1'}},
       {id:'EPS', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, bef:{t:'guard', z:'player'}},
       {id:'EPS', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, bef:{t:'guard', z:'player'}},
       {id:'EPS', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, bef:{t:'guard', z:'player'}},
       {id:'EPS', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, bef:{t:'guard', z:'player'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, y:330.2, noShield:true, bef:{t:'guard', z:'player'}},
       {id:'T1', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, label:'GTT Comet', x:694.3, y:330.2, noShield:true, mark:'protect', warpIn:true, dockTo:'O1', dockHold:20, dockLabel:'BOARDING'},
       {id:'T2', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, label:'GTT Intelligence', x:679.2, y:330.2, noShield:true, mark:'protect', warpIn:true, dockTo:'R1', dockHold:8, dockLabel:'BOARDING'},
       {id:'T2E', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, y:318.8, noShield:true, bef:{t:'guard', z:'T2'}},
       {id:'F1', silent:true, c:'fr', n:1, spr:'frbast', x:518.9, y:270.8, noShield:true, t:2, label:'PVFr Bast', mark:'destroy', bef:{t:'wp', p:[[572.6,330.4],[625.7,330.4],[653.8,330.4]], weiter:true}},
       {id:'F2', silent:true, c:'fr', n:1, spr:'frmaat', x:515.9, y:283.5, noShield:true, t:2, label:'PVFr Ma\'at', mark:'destroy', bef:{t:'wp', p:[[572.6,355.4],[625.7,355.4],[653.8,355.4]], weiter:true}}   // F211 (Silvio 17.12.2026: Bast and Ma'at flew on top of each other) - her path 25 grid points below the Bast's
     ], ev:[
       // F210: the freighter path drops [553.3,330.4]: in the original it lies to
       // the side, on our line it was a step back and made every ship on it turn about
       // the Omega sets off at 12 s, the Rasputin at 20 s (the original 0 and 8, but the
       // compressed field would give the player no time to get there)
       {t:'sek', a:12, w:'einwarpen', a2:'VA'},
       {t:'sek', a:12, w:'befehl', wa:'O1', bef:{t:'wp', p:[[572.6,330.4],[625.7,330.4],[653.8,330.4],[626.6,300.5],[627.9,319.0],[588.0,330.4],[508.5,337.0],[453.2,346.6]], dep:3}},
       {t:'sek', a:20, w:'befehl', wa:'R1', bef:{t:'wp', p:[[572.6,330.4],[625.7,330.4],[653.8,330.4],[626.6,300.5],[627.9,319.0],[588.0,330.4],[508.5,337.0],[453.2,346.6]], dep:3}},
       // hull under 60: the Omega runs path 1 at once, the Rasputin 2 s later on path 2
       {t:'rumpfUnter', a:'O1', b:60, w:'befehl', wa:'O1', bef:{t:'wp', p:[[626.6,300.5],[627.9,319.0],[588.0,330.4],[508.5,337.0],[453.2,346.6]], dep:3}},
       {t:'rumpfUnter', a:'O1', b:60, d:2, w:'befehl', wa:'R1', bef:{t:'wp', p:[[567.8,295.2],[545.4,308.4],[562.0,330.4],[612.5,343.1],[673.1,348.4]], dep:3}},
       // F210: the freighters fly their path once and wait at its end; they
       // jump 8 and 12 s after the Rasputin is gone - destroyed, fled or taken
       // (the original: destroyed-or-departed; a taken Rasputin left them
       // circling to the end of the mission)
       {t:'zerstoert', a:'R1', d:8, w:'raus', a2:'F1'},
       {t:'zerstoert', a:'R1', d:12, w:'raus', a2:'F2'},
       {t:'verlaesst', a:'R1', d:8, w:'raus', a2:'F1'},
       {t:'verlaesst', a:'R1', d:12, w:'raus', a2:'F2'},
       {t:'angedockt', a:'T2', d:8, w:'raus', a2:'F1'},
       {t:'angedockt', a:'T2', d:12, w:'raus', a2:'F2'},
       // buttons
       {t:'da', a:'R1', w:'bonus', a2:'Disable the Rasputin as well', kurz:'Rasputin', zu:'R1', col:'disable'},   // F211 (Silvio 17.12.2026: red button for a disable job)
       // F211 (Silvio 17.12.2026: "Mach sie zu einem legitimen Ziel fuer unserer Fluegelmaenner und gib ihr einen Destroy-Knopf")
       // and 01:45: "mach einfach einen Freighters (0/2) Button und beide Frachter zu legitimen Zielen"
       {t:'da', a:'F1+F2', w:'bonus', a2:'Destroy the freighters', kurz:'Freighters', zu:'F1+F2', soll:2, zaehl:'vernichtet', col:'destroy'},
       {t:'alleZerstoert', a:'F1+F2', w:'bonusEnde', a2:'', fuer:'Freighters'},
       {t:'sek', a:3, w:'nebenziel', a2:'Destroy the hostiles', kurz:'Hostiles', zu:'TA+TB+HR+OS+CN+VA', soll:13, zaehl:'abschuss'},
       // Cancer once the Rasputin is hurt or gone
       {t:'rumpfUnter', a:'R1', b:70, w:'einwarpen', a2:'CN'},
       {t:'zerstoert', a:'R1', w:'einwarpen', a2:'CN'},
       // F211 (Silvio 17.12.2026: "die letzten 3 Hostiles sind nie eingesprungen und dadurch wurde dies ein Partial
       // Success"): as in the original (has-departed Rasputin) Cancer also comes once the Rasputin is gone any way,
       // and the mission ends only after them
       {t:'gemerkt', a:'rasDone', w:'einwarpen', a2:'CN'},
       // F211 (Silvio 17.12.2026: "Lass sie kommen, wenn der Transporter, der sie kapern soll, reinwarpt"):
       // Cancer comes with the GT Intelligence
       {t:'da', a:'T2', w:'einwarpen', a2:'CN'},
       // our reinforcements
       {t:'vernichtet', a:'WA', d:4, w:'einwarpen', a2:'EPS'},
       {t:'anzahlUnter', a:'WA+WB', b:3, w:'einwarpen', a2:'DL'},
       // the Omega dead in space: the Comet 3 s later, Virgo 6 s after she is here
       {t:'subsystem', a:'O1', b:'engines', d:3, w:'einwarpen', a2:'T1'},
       {t:'subsystem', a:'O1', b:'engines', w:'markieren', a2:'O1:'},
       // F211 (Silvio 17.12.2026: the Rasputin kept her disable mark after she was disabled) - as the Omega
       {t:'subsystem', a:'R1', b:'engines', w:'markieren', a2:'R1:'},
       {t:'da', a:'T1', w:'ziel', a2:'Cover the Comet', kurz:'Comet', zu:'T1'},
       {t:'da', a:'T1', d:6, w:'einwarpen', a2:'VI'},
       {t:'angedockt', a:'T1', w:'kapern', a2:'O1'},
       {t:'angedockt', a:'T1', d:4, w:'befehl', wa:'TB', bef:{t:'chase', z:'O1'}},
       {t:'angedockt', a:'T1', w:'zielerfuellt', a2:'GTT Omega captured'},
       {t:'vernichtet', a:'T1', w:'freigeben', a2:'O1'},
       {t:'vernichtet', a:'T1', w:'zielverfehlt', a2:'GTT Comet destroyed'},
       {t:'vernichtet', a:'T1', d:3, w:'raus', a2:'O1'},
       {t:'verlaesst', a:'O1', solange:{t:'angedockt', a:'T1'}, w:'zielverfehlt', a2:'The Omega got away'},
       {t:'vernichtet', a:'O1', w:'zielverfehlt', a2:'GTT Omega destroyed'},
       // Rasputin disabled and alive: Intelligence 5 s later
       {t:'subsystem', a:'R1', b:'engines', d:5, w:'einwarpen', a2:'T2'},
       {t:'subsystem', a:'R1', b:'engines', d:5, w:'einwarpen', a2:'T2E'},
       {t:'angedockt', a:'T2', w:'kapern', a2:'R1'},
       {t:'verlaesst', a:'T2', wenn:{t:'angedockt', a:'T2'}, w:'bonusOk', a2:'PVT Rasputin captured', fuer:'Rasputin'},
       {t:'vernichtet', a:'T2', w:'bonusFail', a2:'GT Intelligence destroyed', fuer:'Rasputin'},
       {t:'vernichtet', a:'T2', w:'freigeben', a2:'R1'},
       {t:'vernichtet', a:'T2', d:3, w:'raus', a2:'R1'},
       {t:'zerstoert', a:'R1', solange:{t:'angedockt', a:'T2'}, w:'bonusFail', a2:'The Rasputin is lost', fuer:'Rasputin'},
       // end: Omega settled (captured, gone or destroyed) and the Rasputin settled
       // F211: the mission ends once both stories are closed, whichever way:
       // the Omega (taken and away, destroyed or gone) and the Rasputin
       // (destroyed, escaped or taken away). Before, an escaped Rasputin
       // left the mission open for ever.
       {t:'verlaesst', a:'T1', w:'merken', a2:'omegaDone'},
       {t:'vernichtet', a:'O1', w:'merken', a2:'omegaDone'},
       {t:'verlaesst', a:'O1', w:'merken', a2:'omegaDone'},
       {t:'zerstoert', a:'R1', w:'merken', a2:'rasDone'},
       {t:'verlaesst', a:'R1', w:'merken', a2:'rasDone'},
       {t:'verlaesst', a:'T2', w:'merken', a2:'rasDone'},
       {t:'verlaesst', a:'R1', solange:{t:'angedockt', a:'T2'}, w:'bonusFail', a2:'The Rasputin got away', fuer:'Rasputin'},
       {t:'gemerkt', a:'omegaDone', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'gemerkt', a:'rasDone'}], w:'nebenEnde', a2:'', fuer:'Hostiles'},
       {t:'gemerkt', a:'omegaDone', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'gemerkt', a:'rasDone'}], w:'abzug', a2:''},
       {t:'verlaesst', a:'T1', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'zerstoert', a:'R1'}], w:'nebenEnde', a2:'', fuer:'Hostiles'},
       {t:'verlaesst', a:'T1', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'zerstoert', a:'R1'}], w:'abzug', a2:''},
       {t:'zerstoert', a:'R1', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'verlaesst', a:'T1'}], w:'nebenEnde', a2:'', fuer:'Hostiles'},
       {t:'zerstoert', a:'R1', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'verlaesst', a:'T1'}], w:'abzug', a2:''},
       {t:'zerstoert', a:'O1', solange:{t:'angedockt', a:'T1'}, wenn:[{t:'alleZerstoert', a:'CN'}, {t:'zerstoert', a:'R1'}], w:'abzug', a2:''},
       {t:'zerstoert', a:'R1', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'zerstoert', a:'O1'}], solange:{t:'angedockt', a:'T1'}, w:'abzug', a2:''},
       // the Rasputin taken by Intelligence counts as settled too (she is no longer 'destroyed')
       {t:'verlaesst', a:'T2', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'verlaesst', a:'T1'}], w:'nebenEnde', a2:'', fuer:'Hostiles'},
       {t:'verlaesst', a:'T2', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'verlaesst', a:'T1'}], w:'abzug', a2:''},
       {t:'verlaesst', a:'T1', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'verlaesst', a:'T2'}], w:'nebenEnde', a2:'', fuer:'Hostiles'},
       {t:'verlaesst', a:'T1', wenn:[{t:'alleZerstoert', a:'CN'}, {t:'verlaesst', a:'T2'}], w:'abzug', a2:''}
     ]},

  // Out of the Dark, Into the Night (fs1/sm1-05a), rebuilt 15.12.2026 from
  // the original file by the global rules (factor 0.16, height limited at
  // the field edge): the Plato flies to the jump node; two Vasudan wings and
  // the Taurus, then the Shivan unknowns. No scripted deaths: the Plato
  // falls only to the Shivans; under 20 % hull the Hermes starts.
  5: {name:'Out of the Dark, Into the Night', era:'fs1', orig:5, mass:0.16, feud:true, ship:'fiapollo', fac:'hol', o:'clear', live:30,
      abgleich:{namen:{W:'Alpha 2+Alpha 3+Alpha 4', AR:'Aries 1+Aries 2+Aries 4', AO:'Aries 3', VI:'Virgo 1+Virgo 2+Virgo 4+Virgo 5', VO:'Virgo 3',
                       US:'Unknown', US2:'Unknown 5', U7:'Unknown 7', U6:'Unknown 6+Unknown 8', US3:'-', US4:'-', U8:'-', U9:'-', U10:'-', U11:'-', U12:'-', U13:'-', U14:'-', U15:'-', H1:'Plato Escape'},
                gewollt:{'pruefung:knopf:PROTECT THE PLATO':'Silvio 17.12.2026: "Die Plato muss ja sterben" - at best a partial success'}},
      nodes:[{id:'N1', x:763, y:261, label:'Ribos Jump Node'}],
      ziel:'Protect the Plato', zielKurz:'Plato', zielZu:'P1',
      brief:{text:'Our job is to protect the science vessel GTSC Plato crossing this sector.\n'+
                  'Vasudans have ambushed this place before, so we are sent in to escort '+
                  'her through.',
             ziele:['Protect the Plato']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:257.7, noShield:true, noWarp:true, bef:{t:'guard', z:'P1'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:263.7, noShield:true, noWarp:true, bef:{t:'guard', z:'P1'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:260.8, noShield:true, noWarp:true, bef:{t:'guard', z:'P1'}},
       {id:'P1', c:'cr', n:1, spr:'scfaustus', side:'ally', label:'GTSC Plato', x:59.7, y:260.9, noShield:true, mark:'protect', noWarp:true, bef:{t:'depart', node:'N1'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:194.3, y:232.7, noShield:true, noWarp:true, bef:{t:'chase', z:'player+W+DL+P1'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:200.9, y:231.5, noShield:true, noWarp:true, bef:{t:'chase', z:'player+W+DL+P1'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:194.6, y:232.7, noShield:true, noWarp:true, bef:{t:'chase', z:'player+W+DL+P1'}},
       {id:'AO', c:'bo', n:1, size:1, spr:'boosiris', x:198.3, y:231.5, noShield:true, noWarp:true, bef:{t:'chase', z:'P1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', x:261.7, y:23.9, noShield:true, noWarp:true, bef:{t:'chase', z:'player+W+DL+P1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', x:257.3, y:23.9, noShield:true, noWarp:true, bef:{t:'chase', z:'player+W+DL+P1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', x:270.2, y:23.9, noShield:true, noWarp:true, bef:{t:'chase', z:'player+W+DL+P1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fianubis', x:261.9, y:23.9, noShield:true, noWarp:true, bef:{t:'chase', z:'player+W+DL+P1'}},
       {id:'VO', c:'bo', n:1, size:1, spr:'boosiris', x:263.0, y:23.9, noShield:true, noWarp:true, bef:{t:'chase', z:'P1'}},
       {id:'KA', c:'cr', n:1, spr:'craten', wait:true, label:'PVC Taurus', x:400.0, y:23.9, noShield:true, bef:{t:'chase', z:'P1'}},
       {id:'US', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, x:333.2, y:23.9, fac:'shivan', bef:{t:'chase', z:'VI+VO+KA'}},
       {id:'US', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, x:319.0, y:23.9, fac:'shivan', bef:{t:'chase', z:'VI+VO+KA'}},
       {id:'US', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, x:323.8, y:23.9, fac:'shivan', bef:{t:'chase', z:'VI+VO+KA'}},
       {id:'U4', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, x:342.6, y:23.9, fac:'shivan', bef:{t:'chase', z:'KA'}},   // F210: Unknown 4 in the original only chases the Taurus
       {id:'US2', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U7', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U6', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U6', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       // Silvio 17.12.2026: the Plato has to die - with the fighter weapons now scaled
       // like the bombs (FS1 round 2) bomber wings until she falls, not in the original
       {id:'U8', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U8', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U8', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U9', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U9', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U9', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U10', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U10', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U10', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U11', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U11', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U11', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U12', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U12', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U12', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U13', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U13', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U13', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U14', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U14', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U14', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U15', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U15', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       {id:'U15', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, fac:'shivan', at:'P1', atBack:120, bef:{t:'chase', z:'P1'}},
       // F210: more Shivans for the Taurus while she lives (not in the original, which blows her up by script)
       {id:'US3', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, x:333.2, y:23.9, fac:'shivan', bef:{t:'chase', z:'KA'}},
       {id:'US3', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, x:319.0, y:23.9, fac:'shivan', bef:{t:'chase', z:'KA'}},
       {id:'US3', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, x:342.6, y:23.9, fac:'shivan', bef:{t:'chase', z:'KA'}},
       // F210: more Shivans for the Taurus while she lives (not in the original, which blows her up by script)
       {id:'US4', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, x:333.2, y:23.9, fac:'shivan', bef:{t:'chase', z:'KA'}},
       {id:'US4', c:'fi', n:1, size:1, spr:'fiscorpion', wait:true, x:319.0, y:23.9, fac:'shivan', bef:{t:'chase', z:'KA'}},
       {id:'US4', c:'bo', n:1, size:1, spr:'boshaitan', wait:true, x:342.6, y:23.9, fac:'shivan', bef:{t:'chase', z:'KA'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, at:'P1', noShield:true, bef:{t:'guard', z:'P1'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, at:'P1', noShield:true, bef:{t:'guard', z:'P1'}},
       {id:'H1', c:'ep', n:1, spr:'ephermes', side:'ally', cross:2.9, toNode:'N1', wait:true, at:'P1', noShield:true, label:'Escape pod', mark:'protect'}   // Silvio 17.12.2026: she flew past the node instead of jumping in it
     ], ev:[
       // the Taurus 6 s after Virgo
       {t:'sek', a:6, w:'einwarpen', a2:'KA'},
       // first Virgo ship down: the unknowns are to be identified
       {t:'anzahlUnter', a:'VI+VO', b:5, w:'nebenziel', a2:'Identify the unknowns', kurz:'Unknowns', zu:'US+U4', col:'none'},
       {t:'nahe', a:'US+U4', b:22, w:'nebenOk', a2:'Unknowns identified', fuer:'Unknowns'},
       {t:'nahe', a:'US2+U7+U6+U8+U9+U10+U11+U12+U13+U14+U15', b:22, w:'nebenOk', a2:'Unknowns identified', fuer:'Unknowns'},
       {t:'nahe', a:'US3+US4', b:22, w:'nebenOk', a2:'Unknowns identified', fuer:'Unknowns'},
       // first unknowns 5 s after the Taurus arrives (original 13), one more 2 s later
       {t:'da', a:'KA', d:5, w:'einwarpen', a2:'US'},
       {t:'da', a:'KA', d:7, w:'einwarpen', a2:'U4'},
       {t:'da', a:'US', w:'bonus', a2:'Destroy an unknown', kurz:'Unknown', zu:'US+U4+US2+U7+U6+U8+U9+U10+U11+U12+U13+U14+U15+US3+US4', soll:1, zaehl:'abschuss'},
       {t:'anzahlUnter', a:'US+U4', b:4, solange:[{t:'abgesprungen', a:'US'}, {t:'abgesprungen', a:'U4'}], w:'bonusOk', a2:'An unknown is down', fuer:'Unknown'},
       // (not once Unknown 6-8 have jumped out after the Plato, see below)
       {t:'anzahlUnter', a:'US2+U7+U6+U8', b:6, solange:[{t:'abgesprungen', a:'U7'}, {t:'abgesprungen', a:'U6'}, {t:'abgesprungen', a:'U8'}], w:'bonusOk', a2:'An unknown is down', fuer:'Unknown'},
       {t:'vernichtet', a:'US2', w:'bonusOk', a2:'An unknown is down', fuer:'Unknown'},
       {t:'anzahlUnter', a:'US3', b:3, solange:{t:'abgesprungen', a:'US3'}, w:'bonusOk', a2:'An unknown is down', fuer:'Unknown'},
       {t:'anzahlUnter', a:'US4', b:3, solange:{t:'abgesprungen', a:'US4'}, w:'bonusOk', a2:'An unknown is down', fuer:'Unknown'},
       // F210: the Taurus still alive when the Shivans are gone - more come for her (idle rule: waves go on until the event)
       {t:'alleZerstoert', a:'US+U4', solange:{t:'vernichtet', a:'KA'}, d:3, w:'einwarpen', a2:'US3'},
       {t:'alleZerstoert', a:'US3', solange:{t:'vernichtet', a:'KA'}, d:3, w:'einwarpen', a2:'US4'},
       // second wave around the Plato once the Shivans have destroyed the Taurus (F210, Silvio: "Im Original ist es aber so,
       // dass die Shivaner erst die Taurus zerstoeren und danach erst auf die Plato losgehen"; original 25 s, here 3 s: idle limit)
       {t:'vernichtet', a:'KA', d:3, w:'einwarpen', a2:'US2'},
       {t:'vernichtet', a:'KA', d:3, w:'einwarpen', a2:'U7'},
       // F211 (Silvio 17.12.2026 to v574: "nach der Plato blieb mehr als einer uebrig"): as in the original the
       // first unknowns jump out 5-6 s after the Taurus is destroyed - and the extra wings for her (US3/US4) too
       {t:'vernichtet', a:'KA', d:5, w:'raus', a2:'US'},
       {t:'vernichtet', a:'KA', d:6, w:'raus', a2:'U4'},
       {t:'vernichtet', a:'KA', d:6, w:'raus', a2:'US3'},
       {t:'vernichtet', a:'KA', d:6, w:'raus', a2:'US4'},
       {t:'vernichtet', a:'KA', d:3, w:'einwarpen', a2:'U6'},
       // F211 (Silvio 17.12.2026: "An der Plato sollen sie festhalten, aber warum muessen die danach auf eine
       // wehrlose Fluchtkapsel losgehen?"): as in the original, Unknown 6-8 jump out 2 s after the Plato is
       // destroyed and Unknown 5 goes for Alpha 1 (original goals: ai-chase Plato, then Alpha 1)
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U7'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U6'},
       {t:'da', a:'U6', d:8, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U8'},
       {t:'alleZerstoert', a:'U8', d:2, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U9'},
       {t:'alleZerstoert', a:'U9', d:2, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U10'},
       {t:'alleZerstoert', a:'U10', d:2, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U11'},
       {t:'alleZerstoert', a:'U11', d:2, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U12'},
       {t:'alleZerstoert', a:'U12', d:2, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U13'},
       {t:'alleZerstoert', a:'U13', d:2, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U14'},
       {t:'alleZerstoert', a:'U14', d:2, solange:{t:'vernichtet', a:'P1'}, w:'einwarpen', a2:'U15'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U8'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U9'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U10'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U11'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U12'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U13'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U14'},
       {t:'vernichtet', a:'P1', d:2, w:'raus', a2:'U15'},
       {t:'vernichtet', a:'P1', w:'befehl', wa:'US2', bef:{t:'chase', z:'player'}},
       // Delta when half of Alpha is down and no unknown has come yet
       {t:'anzahlUnter', a:'W', b:2, solange:{t:'da', a:'US'}, w:'einwarpen', a2:'DL'},
       // under 20 % hull or gone: the pod starts
       {t:'rumpfUnter', a:'P1', b:20, w:'einwarpen', a2:'H1'},
       {t:'vernichtet', a:'P1', w:'einwarpen', a2:'H1'},
       {t:'da', a:'H1', w:'bonus', a2:'Protect the escape pod', kurz:'Escape pod', zu:'H1', col:'protect'},
       // F210 (Silvio 16.12.2026: "Besser waere, wenn sie direkt den Schutzauftrag fuer die Kapsel erhalten und
       // wahrnehmen, sobald die Kapsel startet."): Alpha and Delta guard the pod from her launch on
       {t:'da', a:'H1', w:'befehl', wa:'W', bef:{t:'guard', z:'H1'}},
       {t:'da', a:'H1', w:'befehl', wa:'DL', bef:{t:'guard', z:'H1'}},
       {t:'verlaesst', a:'H1', w:'bonusOk', a2:'The escape pod is away', fuer:'Escape pod'},
       {t:'vernichtet', a:'H1', w:'bonusFail', a2:'The escape pod is lost', fuer:'Escape pod'},
       // the ends - order counts: an 'abzug' closes every later event
       {t:'verlaesst', a:'P1', w:'zielerfuellt', a2:'The Plato is through'},
       {t:'verlaesst', a:'P1', w:'nebenEnde', a2:'', fuer:'Unknowns'},
       {t:'verlaesst', a:'P1', w:'abzug', a2:''},
       // F211 (Silvio 16.12.2026, card "Erfolg"): the Shivans took out her
       // navigation, she stands in the node and cannot jump (GRUNDREGELN 7).
       // Once the Taurus is gone and no foe is left, she has held out.
       {t:'feldFrei', b:5, wenn:[{t:'subsystem', a:'P1', b:'navigation'}, {t:'alleZerstoert', a:'KA'}], w:'zielerfuellt', a2:'The Plato holds out'},
       {t:'feldFrei', b:5, wenn:[{t:'subsystem', a:'P1', b:'navigation'}, {t:'alleZerstoert', a:'KA'}], w:'nebenEnde', a2:'', fuer:'Unknowns'},
       {t:'feldFrei', b:5, wenn:[{t:'subsystem', a:'P1', b:'navigation'}, {t:'alleZerstoert', a:'KA'}], w:'abzug', a2:''},
       {t:'alleZerstoert', a:'P1', solange:{t:'da', a:'H1'}, w:'zielverfehlt', a2:'The Plato is lost'},
       {t:'vernichtet', a:'P1+H1', w:'zielverfehlt', a2:'The Plato and her pod are lost'},
       {t:'vernichtet', a:'P1+H1', w:'abzug', a2:''},
       {t:'vernichtet', a:'P1', wenn:{t:'verlaesst', a:'H1'}, w:'zielteil', a2:'The Plato is lost - her crew got away'},
       {t:'vernichtet', a:'P1', wenn:{t:'verlaesst', a:'H1'}, w:'abzug', a2:''},
       {t:'verlaesst', a:'H1', wenn:{t:'vernichtet', a:'P1'}, w:'zielteil', a2:'The Plato is lost - her crew got away'},
       {t:'verlaesst', a:'H1', wenn:{t:'vernichtet', a:'P1'}, w:'abzug', a2:''}
     ]},

  // Paving the Way (fs1/sm1-06a), rebuilt 17.12.2026 from the original file
  // by the global rules (factor 0.34): the Galatea runs her waypoint once
  // through the rock field and jumps 6 s after its end. Indra (two Shaitan)
  // comes 5 s after the start (original: 1300 m short of the waypoint;
  // Silvio 17.12.2026) and wave after wave until she is gone (Silvio,
  // card "Bomber in Wellen": idle rule). Rocks doubled to about 160 (Silvio).
  6: {name:'Paving the Way', era:'fs1', orig:6, mass:0.34, ship:'fiapollo', fac:'hol', o:'clear', live:20,
      // F214: the player starts where Alpha 1 does in the original, beside the Galatea
      start:[96.3, 104.2],
      stillRocks:true,
      // the original field leaves room round the waypoint and the node, and
      // it begins ahead of her start
      rockFree:[[35.1,122.5,70],[569.1,127.5,60],[655.6,154.3,80]],
      nodes:[{id:'N1', x:655.6, y:154.3, label:'Beta Cygni Jump Node'}],
      abgleich:{gewollt:{'pruefung:knopf:PROTECT THE GALATEA':'Silvio 18.12.2026: Spieler laesst die Galatea die Shivaner erledigen und nimmt die Asteroiden'}, namen:{R1:'-', W:'Alpha 2', G1:'Galatea', I1:'Indra', I2:'-', I3:'-', I4:'-', I5:'-', I6:'-', I7:'-', I8:'-', I9:'-', I10:'-', I11:'-', I12:'-', I13:'-', I14:'-'}},
      ziel:'Protect the Galatea',
      zielKurz:'Galatea', zielZu:'G1',
      brief:{text:'The Galatea needs to traverse an asteroid field for her new assignment. '+
                  'It\'s also possible that the unknowns will try to attack her. '+
                  'Keep her safe from rocks and attacks.',
             ziele:['Protect the Galatea']}, u:[
       {id:'R1', c:'ast', n:160, spread:1},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:104.6, noShield:true, bef:{t:'guard', z:'G1'}},
       {id:'G1', c:'de', n:1, spr:'deorionright', side:'ally', home:true, label:'GTD Galatea', x:35.1, y:122.5, noShield:true, noWarp:true, mark:'protect',
        bef:{t:'wp', p:[[569.1,127.5]], dep:6}},
       // Indra in waves of two, each in at her side (original: near the Galatea, 2500 m)
       {id:'I1', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I2', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I3', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I4', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I5', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I6', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I7', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I8', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I9', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I10', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I11', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I12', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I13', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}},
       {id:'I14', c:'bo', n:1, size:2, spr:'boshaitan', fac:'shivan', wait:true, at:'G1', atBack:-150, atSide:330, bef:{t:'chase', z:'G1'}}
     ], ev:[
       {t:'sek', a:5, w:'einwarpen', a2:'I1'},
       // the next wave 2 s after the last is down, while she is still here
       {t:'alleZerstoert', a:'I1', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I2'},
       {t:'alleZerstoert', a:'I2', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I3'},
       {t:'alleZerstoert', a:'I3', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I4'},
       {t:'alleZerstoert', a:'I4', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I5'},
       {t:'alleZerstoert', a:'I5', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I6'},
       {t:'alleZerstoert', a:'I6', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I7'},
       {t:'alleZerstoert', a:'I7', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I8'},
       {t:'alleZerstoert', a:'I8', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I9'},
       {t:'alleZerstoert', a:'I9', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I10'},
       {t:'alleZerstoert', a:'I10', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I11'},
       {t:'alleZerstoert', a:'I11', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I12'},
       {t:'alleZerstoert', a:'I12', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I13'},
       {t:'alleZerstoert', a:'I13', d:2, solange:{t:'verlaesst', a:'G1'}, w:'einwarpen', a2:'I14'},
       // F149 (Silvio, 26.11.2026): no button of her own for the hull. Out
       // below half hull is a partial success; noted the moment it happens,
       // her hull cannot be read once she has jumped. Order counts: the
       // 'abzug' under the partial closes the full success that follows it.
       {t:'rumpfUnter', a:'G1', b:50, w:'merken', a2:'badly hurt'},
       {t:'verlaesst', a:'G1', wenn:{t:'gemerkt', a:'badly hurt'},
        w:'zielteil', a2:'The Galatea is through - badly damaged'},
       {t:'verlaesst', a:'G1', wenn:{t:'gemerkt', a:'badly hurt'}, w:'abzug', a2:''},
       {t:'verlaesst', a:'G1', w:'zielerfuellt', a2:'The Galatea has jumped'},
       {t:'verlaesst', a:'G1', w:'abzug', a2:''},
       {t:'vernichtet', a:'G1', w:'zielverfehlt', a2:'GTD Galatea destroyed'},
       {t:'vernichtet', a:'G1', w:'abzug', a2:''}
     ]},

  // Pandora's Box (fs1/sm1-07a), rebuilt 17.12.2026 from the original file by
  // the global rules (factor 0.19). Silvio 17.12.2026: 12 containers (original
  // 29), 4 sentry guns (original 6). Once the player has scanned 8, exactly
  // those 8 go up one after another (the one scripted blast of the round,
  // allowed by Silvio) and the trap springs: Arjuna wave after wave, Rama,
  // Krishna and the Taranis (invulnerable as in the original, Silvio). The 4
  // left are the main order. The sentry button stays open to the end.
  7: {name:"Pandora's Box", era:'fs1', orig:7, mass:0.19, ship:'fivalyrie', fac:'hol', o:'clear', live:30,
      abgleich:{gewollt:{'pruefung:knopf:CALL SUPPORT (C + 1/2/3)':'Silvio 18.12.2026: kein Selbstlaeufer', 'pruefung:ende:kaempfer':'Silvio 18.12.2026: Spieler muss scannen, keine Selbstlaeufer', 'pruefung:ende:untaetig':'Silvio 18.12.2026: Spieler muss scannen, keine Selbstlaeufer'}, namen:{W:'Alpha 2+Alpha 3', W4:'Alpha 4', K1:'-', K2:'-', K3:'-', K4:'-', K5:'-', K6:'-', K7:'-', K8:'-', K9:'-', K10:'-', K11:'-', K12:'-',
                       G1:'Sentry 1', G2:'Sentry 2', G3:'Sentry 3', G4:'Sentry 4', AJ1:'Arjuna 1+Arjuna 2+Arjuna 3+Arjuna 4', AJ2:'-', AJ3:'-', AJ4:'-', AJ5:'-', AJ6:'-', AJ7:'-', AJ8:'-',
                       RA:'Rama', KR:'Krishna', TA:'Taranis', D5:'Arjuna 5', D6:'Arjuna 6'}},
      brief:{text:'We have located a Shivan cargo depot. Intelligence needs to know what '+
                  'they are storing there, so you have to scan some of these containers.\n'+
                  'The depot is defended by sentry guns. Take them out.',
             ziele:['Scan the cargo', 'Destroy the sentry guns']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:290.3, noShield:true, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:275.4, noShield:true, bef:{t:'none'}},
       {id:'W4', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:283.1, noShield:true, bef:{t:'none'}},
       {id:'K1', c:'fc', n:1, spr:'fcsac2', fac:'shivan', scan:true, shock:true, x:605.3, y:215.5},
       {id:'K2', c:'fc', n:1, spr:'fcsac2', fac:'shivan', scan:true, shock:true, x:621.3, y:215.5},
       {id:'K3', c:'fc', n:1, spr:'fcsac2', fac:'shivan', scan:true, shock:true, x:637.3, y:215.5},
       {id:'K4', c:'fc', n:1, spr:'fcsac2', fac:'shivan', scan:true, shock:true, x:671.3, y:215.5},
       {id:'K5', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:612.8, y:232.8},
       {id:'K6', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:638.0, y:232.8},
       {id:'K7', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:662.6, y:232.8},
       {id:'K8', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:621.0, y:245.2},
       {id:'K9', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:637.7, y:245.2},
       {id:'K10', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:653.9, y:245.2},
       {id:'K11', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:630.0, y:257.3},
       {id:'K12', c:'fc', n:1, spr:'fcsc5', fac:'shivan', scan:true, shock:true, x:645.6, y:257.3},
       {id:'G1', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:529.1, y:252.2},
       {id:'G2', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:529.1, y:262.8},
       {id:'G3', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:569.5, y:252.2},
       {id:'G4', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:569.5, y:262.8},
       {id:'AJ1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ8', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ8', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ8', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'AJ8', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atBack:-124, bef:{t:'chase', z:'W4+W+player'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:523.3, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:523.3, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:523.3, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:523.3, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:759.4, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:759.4, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:759.4, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:759.4, y:288.2, bef:{t:'guard', z:'TA'}},
       {id:'TA', c:'cr', n:1, spr:'crcain', fac:'shivan', wait:true, unhurt:true, noShield:true, label:'SC Taranis', x:511.6, y:288.2, bef:{t:'wp', p:[[535.3,288.2],[588.0,288.2],[644.2,288.2]], h:0}},
       {id:'D5', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:280.4, y:288.2, bef:{t:'wp', p:[[483.0,269.8]]}},
       {id:'D6', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:364.1, y:288.2, bef:{t:'wp', p:[[548.9,313.7]]}}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the sentry guns', kurz:'Sentry guns', zu:'G1+G2+G3+G4', soll:4, zaehl:'vernichtet'},
       {t:'sek', a:1, w:'nebenziel', a2:'Scan the cargo', kurz:'Scan the cargo', col:'none', zu:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12+R1+R2+R3+R4', soll:12, zaehl:'gescannt'},
       {t:'alleZerstoert', a:'G1+G2+G3+G4', w:'nebenOk', a2:'The sentry guns are down', fuer:'Sentry guns'},
       // Silvio 17.12.2026 (cards): the trap springs once the player has scanned 8 containers;
       // exactly those 8 go up, one a second in the order he scanned them. The 4 left take
       // the ids R1-R4 for the main order
       {t:'gescannt', a:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12', n:8, w:'umbenennen', a2:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12>R'},
       {t:'gescannt', a:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12', n:8, w:'kette', a2:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12'},
       // Arjuna 5 s after the chain starts (original 13), ahead of Alpha 1, wave after wave
       {t:'gescannt', a:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12', n:8, d:5, w:'einwarpen', a2:'AJ1'},
       {t:'alleZerstoert', a:'AJ1', d:2, solange:{t:'gemerkt', a:'hunted'}, w:'einwarpen', a2:'AJ2'},
       {t:'alleZerstoert', a:'AJ2', d:2, solange:{t:'gemerkt', a:'hunted'}, w:'einwarpen', a2:'AJ3'},
       {t:'alleZerstoert', a:'AJ3', d:2, solange:{t:'gemerkt', a:'hunted'}, w:'einwarpen', a2:'AJ4'},
       {t:'alleZerstoert', a:'AJ4', d:2, solange:{t:'gemerkt', a:'hunted'}, w:'einwarpen', a2:'AJ5'},
       {t:'alleZerstoert', a:'AJ5', d:2, solange:{t:'gemerkt', a:'hunted'}, w:'einwarpen', a2:'AJ6'},
       {t:'alleZerstoert', a:'AJ6', d:2, solange:{t:'gemerkt', a:'hunted'}, w:'einwarpen', a2:'AJ7'},
       {t:'alleZerstoert', a:'AJ7', d:2, solange:{t:'gemerkt', a:'hunted'}, w:'einwarpen', a2:'AJ8'},
       {t:'da', a:'AJ1', w:'rufHinweis', a2:'Call support (C + 1/2/3)'},
       // F214 (Silvio 17.12.2026: "In M7 fehlt der Hold Out Button"): while the hunt runs
       {t:'da', a:'AJ1', w:'hinweis', a2:'Hold out!', zu:'*'},
       // the trap 3 s after Arjuna (original 6): the main order; Rama and Krishna 2 s later (original 3),
       // the Taranis 3 s after Krishna (original 5)
       {t:'da', a:'AJ1', d:3, w:'ziel', a2:'Scan the remaining cargo', kurz:'Scan the remaining cargo', col:'none', zu:'R1+R2+R3+R4', soll:4, zaehl:'gescannt'},
       {t:'da', a:'AJ1', d:5, w:'einwarpen', a2:'RA'},
       {t:'da', a:'AJ1', d:5, w:'einwarpen', a2:'KR'},
       {t:'da', a:'KR', d:3, w:'einwarpen', a2:'TA'},
       {t:'da', a:'TA', d:20, w:'befehl', wa:'TA', bef:{t:'chase', z:'W4+W+player'}},
       // the Dragons when Alpha comes near the depot (original 5500 m and 3700 m from its middle)
       {t:'nahe', a:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12', b:431, w:'einwarpen', a2:'D5'},
       {t:'nahe', a:'K1+K2+K3+K4+K5+K6+K7+K8+K9+K10+K11+K12', b:284, w:'einwarpen', a2:'D6'},
       {t:'da', a:'D5', d:5, w:'raus', a2:'D5'},
       {t:'da', a:'D6', d:5, w:'raus', a2:'D6'},
       // the ends - order counts: an 'abzug' closes every later event
       {t:'gescannt', a:'R1+R2+R3+R4', wenn:[{t:'da', a:'AJ1'}], d:4, w:'merken', a2:'done'},
       {t:'gescannt', a:'R1+R2+R3+R4', wenn:[{t:'da', a:'AJ1'}], d:4, w:'zielerfuellt', a2:'The remaining cargo is scanned'},
       {t:'vernichtet', a:'R1', solange:{t:'gemerkt', a:'done'}, w:'merken', a2:'lost'},
       {t:'vernichtet', a:'R2', solange:{t:'gemerkt', a:'done'}, w:'merken', a2:'lost'},
       {t:'vernichtet', a:'R3', solange:{t:'gemerkt', a:'done'}, w:'merken', a2:'lost'},
       {t:'vernichtet', a:'R4', solange:{t:'gemerkt', a:'done'}, w:'merken', a2:'lost'},
       {t:'gemerkt', a:'lost', w:'merken', a2:'done'},
       {t:'gemerkt', a:'lost', w:'zielverfehlt', a2:'Cargo destroyed before it was scanned'},
       // Silvio 17.12.2026: the Shivans hunt the player for a full minute before the
       // mission may end, so calling support makes sense; the Arjuna waves go on till then
       {t:'da', a:'AJ1', d:60, w:'merken', a2:'hunted'},
       // F216 (Silvio 18.12.2026: "die mich jagenden Shivaner ... nicht nach einer Minute wieder
       // abfliegen und die Mission so nicht abschliessbar ist"): after that minute no more waves
       // come and the hunters leave, so the cargo still to scan can be flown to in peace
       {t:'gemerkt', a:'hunted', w:'befehl', wa:'AJ1+AJ2+AJ3+AJ4+AJ5+AJ6+AJ7+AJ8+RA+KR+TA', bef:{t:'depart'}},
       {t:'gemerkt', a:'hunted', w:'hinweisAus', a2:'Hold out!'},
       {t:'gemerkt', a:'done', wenn:[{t:'gemerkt', a:'hunted'}], w:'merken', a2:'over'},
       {t:'gemerkt', a:'over', w:'nebenEnde', a2:'', fuer:'Scan the cargo'},
       {t:'gemerkt', a:'over', w:'nebenEnde', a2:'', fuer:'Sentry guns'},
       {t:'gemerkt', a:'over', d:1, w:'abzug', a2:''}
     ]},

  // Shieldbreaker - not in FS1 (Silvio, 15.10.2026), kept and rebuilt
  // 17.12.2026 by the global rules (Silvio: two freighters, not three). The
  // debriefing of Pandora's Box and the briefing of The Hammer and the Anvil
  // say a task force took Shivan shield prototypes in Ikeya; this is that
  // raid. The prototypes sit in the second container of the Asmodeus 1. Fire
  // on either freighter and both run for the edge at a quarter of their top
  // speed (Silvio 17.12.: the table speed is only the top speed). Wingmen go
  // by the order on the target (rule 16.12.): the Asmodeus 2 at once, the
  // Asmodeus 1 only for her engines once she is marked. Disabled, an Elysium
  // comes to take her, the Asmodeus 2 jumps out and Shivan fighters
  // go for the Elysium (v587, Silvio). A second Elysium if the first is lost.
  // No original file: abgleich has nothing to compare against.
  8: {name:'Shieldbreaker', era:'fs1', orig:7, ship:'fiapollo', pri:'dadv', fac:'hol', o:'clear', live:8,
      abgleich:{ohne:true},
      ziel:'Scan the cargo - find the shield prototypes',
      zielKurz:'Scan cargo', zielCol:'none', zielZu:'K1+K2+K3+K4',
      brief:{text:'Two Shivan freighters are moving cargo under light escort. '+
                  'One of them carries shield prototypes and we want them intact.\n'+
                  'Scan the containers to find them, then disable that freighter so it '+
                  'can\'t escape. The GTT Elysium will dock and capture it.',
             ziele:['Scan the cargo - find the shield prototypes',
                    'Disable the freighter that carries them',
                    'Cover the Elysium']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:280.3, noShield:true, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:265.4, noShield:true, bef:{t:'none'}},
       {id:'A1', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', x:237.1, y:272.0, subs:'engines+weapons', capture:true,
        label:'SFr Asmodeus 1', bef:{t:'stay'}},
       {id:'A2', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', x:276.6, y:223.7, mark:'destroy',
        label:'SFr Asmodeus 2', bef:{t:'stay'}},
       {id:'K1', c:'fc', n:1, spr:'fcsac2', fac:'shivan', ride:'A1', slot:0, scan:true},
       {id:'K2', c:'fc', n:1, spr:'fcsac2', fac:'shivan', ride:'A1', slot:1, scan:true, scanFirst:true},
       {id:'K3', c:'fc', n:1, spr:'fcsac2', fac:'shivan', ride:'A2', slot:0, scan:true},
       {id:'K4', c:'fc', n:1, spr:'fcsac2', fac:'shivan', ride:'A2', slot:1, scan:true},
       // Silvio 17.12.2026: "einen Kreuzer hinzuzufuegen, der die Jaeger und das Feuer der
       // Frachter auf sich lenkt" - the ML-16 does nothing against Shivan shields
       {id:'CR', c:'cr', n:1, spr:'crleviathan', side:'ally', label:'GTC Hyperion', x:170.0, y:248.0, noShield:true, noWarp:true, stay:true,
        bef:{t:'chase', z:'A2+A1'}},
       {id:'E1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:262.0, y:255.0, bef:{t:'guard', z:'A1'}},
       {id:'E1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:300.0, y:212.0, bef:{t:'guard', z:'A2'}},
       {id:'T1', c:'tr', n:1, spr:'trelysium', side:'ally', x:191.0, y:272.0, warpIn:true, noShield:true,
        dockTo:'A1', dockHold:12, dockLabel:'BOARDING', wait:true, mark:'protect', label:'GTT Elysium 1', jumpIfEmpty:true},
       {id:'T2', c:'tr', n:1, spr:'trelysium', side:'ally', x:191.0, y:272.0, warpIn:true, noShield:true,
        dockTo:'A1', dockHold:12, dockLabel:'BOARDING', wait:true, mark:'protect', label:'GTT Elysium 2', jumpIfEmpty:true},
       {id:'S1', c:'fi', n:1, size:2, spr:'fiscorpion', fac:'shivan', wait:true, at:'A1', atBack:120, bef:{t:'chase', z:'T1+T2'}},
       {id:'S2', c:'fi', n:1, size:2, spr:'fiscorpion', fac:'shivan', wait:true, at:'A1', atBack:120, bef:{t:'chase', z:'T1+T2'}},
       {id:'S3', c:'fi', n:1, size:2, spr:'fiscorpion', fac:'shivan', wait:true, at:'A1', atBack:120, bef:{t:'chase', z:'T1+T2'}},
       {id:'S4', c:'fi', n:1, size:2, spr:'fiscorpion', fac:'shivan', wait:true, at:'A1', atBack:120, bef:{t:'chase', z:'T1+T2'}}
     ], ev:[
       {t:'sek', a:3, w:'einwarpen', a2:'E1'},
       // the bonus: the other freighter (Silvio 17.12.: one freighter, no counter)
       {t:'sek', a:4, w:'bonus', a2:'Destroy the other freighter', kurz:'Destroy the other freighter', zu:'A2'},
       {t:'vernichtet', a:'A2', w:'bonusOk', a2:'The Asmodeus 2 is destroyed', fuer:'Destroy the other freighter'},
       {t:'verlaesst', a:'A2', w:'bonusFail', a2:'The Asmodeus 2 got away', fuer:'Destroy the other freighter'},
       // fire on one and both run for the right edge, at a quarter of their speed
       {t:'beschossen', a:'A1', w:'merken', a2:'run'},
       {t:'beschossen', a:'A2', w:'merken', a2:'run'},
       {t:'gemerkt', a:'run', w:'befehl', wa:'A1', bef:{t:'wp', p:[[700.0,272.0]], dep:1, vk:0.25}},
       {t:'gemerkt', a:'run', w:'befehl', wa:'A2', bef:{t:'wp', p:[[700.0,223.7]], dep:1, vk:0.25}},
       // the scans
       {t:'gescannt', a:'K2', w:'meldung', a2:'Shield prototypes found'},
       // F108 (v309, Silvio): disabled before the scan, these two must not come
       {t:'gescannt', a:'K2', w:'ziel', a2:'Disable the Asmodeus 1 - engines and weapons',
        // F217 (nachbau): the order names both, so the button does - before, the
        // engines alone were asked for and the mission waited for her guns forever
        kurz:'Asmodeus 1', zu:'A1', sub:'engines+weapons',
        solange:{t:'subsystem', a:'A1', b:'engines+weapons'}},
       {t:'gescannt', a:'K2', w:'markieren', a2:'A1:disable',
        solange:{t:'subsystem', a:'A1', b:'engines+weapons'}},
       {t:'gescannt', a:'K1', w:'meldung', a2:'Container scanned - nothing'},
       {t:'gescannt', a:'K3', w:'meldung', a2:'Container scanned - nothing'},
       {t:'gescannt', a:'K4', w:'meldung', a2:'Container scanned - nothing'},
       // dead in space: the Elysium, the Asmodeus 2 jumps out (Silvio, choice A)
       // and the Shivans come for the Elysium (v587)
       // F218 (Silvio 19.12.2026: "Die Omega dockt auch an der Asmodeus an, wenn man die Container nicht gescannt hat"):
       // the Elysium and everything after her wait for both, dead in space and the prototypes found
       {t:'subsystem', a:'A1', b:'engines+weapons', wenn:{t:'gescannt', a:'K2'}, w:'merken', a2:'take'},
       {t:'gescannt', a:'K2', wenn:{t:'subsystem', a:'A1', b:'engines+weapons'}, w:'merken', a2:'take'},
       {t:'gemerkt', a:'take', w:'einwarpen', a2:'T1'},
       {t:'gemerkt', a:'take', w:'ziel', a2:'Cover the Elysium until the Asmodeus is taken',
        kurz:'Elysium', zu:'T1+T2'},
       {t:'gemerkt', a:'take', w:'markieren', a2:'A1:protect'},
       // Silvio 17.12.2026: the Shivans destroyed her as soon as she was dead in space -
       // not winnable with the ML-16 against their shields; they go for the Elysium now
       {t:'gemerkt', a:'take', w:'raus', a2:'A2'},
       {t:'gemerkt', a:'take', d:3, w:'einwarpen', a2:'S1'},
       {t:'alleZerstoert', a:'S1', w:'einwarpen', a2:'S2'},
       {t:'da', a:'S1', d:15, w:'einwarpen', a2:'S2'},
       {t:'alleZerstoert', a:'S2', w:'einwarpen', a2:'S3'},
       {t:'da', a:'S2', d:15, w:'einwarpen', a2:'S3'},
       {t:'alleZerstoert', a:'S3', w:'einwarpen', a2:'S4'},
       {t:'da', a:'S3', d:15, w:'einwarpen', a2:'S4'},
       // the first Elysium lost: a second one
       {t:'vernichtet', a:'T1', w:'einwarpen', a2:'T2'},
       {t:'vernichtet', a:'T1', w:'meldung', a2:'Elysium 1 lost - a second one is on her way'},
       // the ends - order counts: an 'abzug' closes every later event
       {t:'angedockt', a:'T1', w:'kapern', a2:'A1'},
       {t:'angedockt', a:'T2', w:'kapern', a2:'A1'},
       {t:'genommen', a:'A1', w:'zielerfuellt', a2:'Asmodeus taken - the prototypes are ours'},
       {t:'genommen', a:'A1', w:'abzug', a2:''},
       {t:'vernichtet', a:'T1+T2', w:'zielverfehlt', a2:'Both Elysiums lost'},
       {t:'vernichtet', a:'T1+T2', w:'abzug', a2:''},
       {t:'vernichtet', a:'A1', w:'zielverfehlt', a2:'The prototypes went up with the Asmodeus'},
       {t:'vernichtet', a:'A1', w:'abzug', a2:''},
       {t:'verlaesst', a:'A1', w:'zielverfehlt', a2:'The prototypes got away'},
       {t:'verlaesst', a:'A1', w:'abzug', a2:''}
     ]},

  // The Hammer and the Anvil (fs1/sm1-08a), rebuilt 17.12.2026 from the
  // original file by the global rules (factor 0.10), one mission again as in
  // the original (Silvio 17.12.2026). The Theta convoy runs at half speed (the
  // original's cap) for the Ribos node past the Cygni installation. Shivan
  // waves in the original chain and strength (Silvio: "Originalstaerke"), the
  // Vasudan Andromeda flight and hostile Aries and Cancer (Silvio, card), then
  // Pi and Mu of the Hammer of Light come as escorts and turn on the cargo
  // after Omicron's warning. The convoy decides the end.
  9: {name:'The Hammer and the Anvil', era:'fs1', orig:8, mass:0.10, feud:true, ship:'fivalyrie', fac:'hol', o:'clear', live:30,
      nodes:[{id:'N1', x:764.0, y:233.8, label:'Ribos Jump Node'}],
      abgleich:{gewollt:{'pruefung:knopf:PROTECT THE THETA FREIGHTERS AND THEIR CARGO':'Silvio 18.12.2026: haengt davon ab, wie gut der Spieler verteidigt', 'pruefung:befehl:12':'Silvio 18.12.2026: Ja, passt', 'pruefung:befehl:13':'Silvio 18.12.2026: Ja, passt'}, namen:{W:'Alpha 2+Alpha 3', WB:'Beta', ST:'Cygni Installation', T1:'Theta 1', T2:'Theta 2', T3:'Theta 3',
                       K1:'Cargo Alpha', K2:'Cargo Beta', K3:'Cargo Gamma', KR:'Krishna', KR2:'-', AJ:'Arjuna', AJ2:'-',
                       AN:'Andromeda', OM:'Omega 1', OM2:'Omega 2', OM3:'Omega 3', RH:'Rho', AR:'Aries', CN:'Cancer',
                       VS:'Vishnu', RA:'Rama', RA2:'-', DU1:'Durga', DU2:'-', DU3:'-', DU4:'-', PI:'Pi', MU:'Mu', OC:'Omicron', SH1:'-', SH2:'-', SH3:'-', SH4:'-', SH5:'-', SH6:'-', SH7:'-', SH8:'-', SH9:'-', SH10:'-', SH11:'-', SH12:'-', SH13:'-', SH14:'-', SH15:'-', SH16:'-', SH17:'-', SH18:'-'}},
      ziel:'Protect the Theta freighters and their cargo',
      zielKurz:'Convoy', zielZu:'K1+K2+K3', zielSoll:3, zielZaehl:'durch',
      brief:{text:'The Theta freighters are carrying the captured shield technology and we '+
                  'expect Shivans to ambush the convoy.\n'+
                  'Keep the freighters safe until they make the jump.',
             ziele:['Protect the Theta freighters and their cargo']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:238.4, noShield:true, bef:{t:'guard', z:'K2'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:238.4, noShield:true, bef:{t:'guard', z:'K2'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:234.0, noShield:true, bef:{t:'guard', z:'K3'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:234.0, noShield:true, bef:{t:'guard', z:'K3'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:234.0, noShield:true, bef:{t:'guard', z:'K3'}},
       {id:'ST', c:'in', n:1, spr:'inarcadia', ally:'ter_tombaugh', side:'ally', still:true, noWarp:true, noFire:true, x:93.3, y:235.1, label:'Cygni Installation'},
       // Silvio 17.12.2026: "die Frachter fliegen extrem dicht beieinander" - spread out
       {id:'T1', c:'fr', n:1, spr:'frposeidon', side:'ally', x:140.0, y:236.2, noShield:true, noWarp:true, mark:'protect', label:'GTFr Theta 1', bef:{t:'depart', node:'N1', h:0}},
       {id:'K1', c:'fc', n:1, spr:'fctsc2', side:'ally', ride:'T1', noShield:true, mark:'protect', label:'Cargo Alpha'},
       {id:'T2', c:'fr', n:1, spr:'frposeidon', side:'ally', x:115.0, y:254.0, noShield:true, noWarp:true, mark:'protect', label:'GTFr Theta 2', bef:{t:'depart', node:'N1', h:0}},
       {id:'K2', c:'fc', n:1, spr:'fctsc2', side:'ally', ride:'T2', noShield:true, mark:'protect', label:'Cargo Beta'},
       {id:'T3', c:'fr', n:1, spr:'frposeidon', side:'ally', x:90.0, y:218.0, noShield:true, noWarp:true, mark:'protect', label:'GTFr Theta 3', bef:{t:'depart', node:'N1', h:0}},
       {id:'K3', c:'fc', n:1, spr:'fctsc2', side:'ally', ride:'T3', noShield:true, mark:'protect', label:'Cargo Gamma'},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-48, bef:{t:'chase', z:'K3+K2+K1'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:209.9, y:234.0, bef:{t:'none'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:206.2, y:234.0, bef:{t:'none'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:209.9, y:234.0, bef:{t:'none'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:206.2, y:234.0, bef:{t:'none'}},
       {id:'AN', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, hurt:0.34, x:570.4, y:189.9, noShield:true, label:'PVFr Andromeda', bef:{t:'wp', p:[[97.0,233.8]], dep:3, h:3.1416}},
       {id:'OM', c:'tr', n:1, spr:'trisis', side:'ally', wait:true, warpIn:true, hurt:0.34, x:565.2, y:177.9, noShield:true, label:'PVT Omega 1', bef:{t:'wp', p:[[97.0,233.8]], dep:3, h:3.1416}},
       {id:'OM2', c:'tr', n:1, spr:'trisis', side:'ally', wait:true, warpIn:true, hurt:0.12, x:561.6, y:201.9, noShield:true, label:'PVT Omega 2', bef:{t:'wp', p:[[97.0,233.8]], dep:3, h:3.1416}},
       {id:'OM3', c:'tr', n:1, spr:'trisis', side:'ally', wait:true, warpIn:true, hurt:0.29, x:588.8, y:189.9, noShield:true, label:'PVT Omega 3', bef:{t:'wp', p:[[97.0,233.8]], dep:3, h:3.1416}},
       {id:'RH', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, hurt:0.31, y:189.9, noShield:true, bef:{t:'guard', z:'AN'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:586.8, y:189.9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:582.3, y:189.9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:584.8, y:189.9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:587.3, y:189.9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, at:'OM2', atSide:9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fiseth', wait:true, at:'OM2', atSide:9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, at:'OM2', atSide:9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fiseth', wait:true, at:'OM2', atSide:9, noShield:true, bef:{t:'chase', z:'AN'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atSide:53, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atSide:53, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:57, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:57, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:57, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:57, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:57, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:57, bef:{t:'chase', z:'K1+K2+K3'}},
       {id:'DU1', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU1', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU1', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU1', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'DU4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'T2', atBack:-83, bef:{t:'none'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, at:'T2', atBack:-20, noShield:true, bef:{t:'guard', z:'T3'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, at:'T2', atBack:-20, noShield:true, bef:{t:'guard', z:'T3'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, at:'T2', atBack:-20, noShield:true, bef:{t:'guard', z:'T3'}},
       {id:'MU', c:'fi', n:1, size:1, spr:'fiseth', side:'ally', wait:true, at:'T2', atBack:-20, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'MU', c:'fi', n:1, size:1, spr:'fiseth', side:'ally', wait:true, at:'T2', atBack:-20, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'OC', c:'fi', n:1, size:1, spr:'fiseth', side:'ally', wait:true, at:'PI', atSide:26, noShield:true, bef:{t:'guard', z:'T2'}},
       // F214 (Silvio 17.12.2026: "Irgendwann warpen die Shivaner nur noch vor dem Konvoi ein"):
       // the waves take turns behind, beside and ahead of the convoy, at different freighters
       // Not in the original (rule 8, idle time): after the betrayal the convoy
       // still has about half a minute to the node - Shivan wings until it is through
       {id:'SH1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH8', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH8', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH8', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH9', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH9', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH9', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH10', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH10', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH10', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH11', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH11', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH11', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH12', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH12', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH12', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH13', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH13', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH13', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH14', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH14', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH14', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atSide:60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH15', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH15', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH15', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH16', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH16', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH16', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T2', atBack:83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH17', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH17', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH17', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T1', atSide:-60, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH18', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH18', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}},
       {id:'SH18', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'T3', atBack:-83, bef:{t:'chase', z:'T1+T2+T3'}}
     ], ev:[
       // Krishna 5 s after the start (original 20), the second four when two are left
       {t:'sek', a:5, w:'einwarpen', a2:'KR'},
       {t:'anzahlUnter', a:'KR', b:3, w:'einwarpen', a2:'KR2'},
       // Arjuna at 20 s (original 60), the second two when one is left
       {t:'sek', a:20, w:'einwarpen', a2:'AJ'},
       {t:'anzahlUnter', a:'AJ', b:2, w:'einwarpen', a2:'AJ2'},
       // Arjuna all down +3 s (original 7) or 20 s after Arjuna came (original 50): the Andromeda group
       {t:'alleZerstoert', a:'AJ+AJ2', d:3, w:'einwarpen', a2:'AN'},
       {t:'da', a:'AJ', d:20, w:'einwarpen', a2:'AN'},
       {t:'da', a:'AN', w:'einwarpen', a2:'OM'},
       {t:'da', a:'AN', w:'einwarpen', a2:'OM2'},
       {t:'da', a:'AN', w:'einwarpen', a2:'OM3'},
       {t:'da', a:'AN', w:'einwarpen', a2:'RH'},
       // Aries 15 s after her (original 45), Cancer 4 s after Aries (original 13); both
       // hostile (Silvio 17.12.2026), after the Andromeda against anyone
       {t:'da', a:'AN', d:15, w:'einwarpen', a2:'AR'},
       {t:'da', a:'AR', d:4, w:'einwarpen', a2:'CN'},
       {t:'vernichtet', a:'AN', w:'befehl', wa:'AR', bef:{t:'none'}},
       {t:'vernichtet', a:'AN', w:'befehl', wa:'CN', bef:{t:'none'}},
       {t:'verlaesst', a:'AN', w:'befehl', wa:'AR', bef:{t:'none'}},
       {t:'verlaesst', a:'AN', w:'befehl', wa:'CN', bef:{t:'none'}},
       // Vishnu: 35 s after the Andromeda (original 110) and the player within 300 m of Cancer (original 3000)
       {t:'da', a:'AN', d:35, w:'merken', a2:'vishnuTime'},
       {t:'nahe', a:'CN', b:132, wenn:{t:'gemerkt', a:'vishnuTime'}, w:'einwarpen', a2:'VS'},
       // Rama: Krishna all down +8 s (original 27) or 55 s after Krishna came (original 160)
       {t:'alleZerstoert', a:'KR+KR2', d:8, w:'einwarpen', a2:'RA'},
       {t:'da', a:'KR', d:55, w:'einwarpen', a2:'RA'},
       {t:'anzahlUnter', a:'RA', b:3, w:'einwarpen', a2:'RA2'},
       // Durga: Rama all down +5 s (original 25) or 60 s after Rama came (original 220), while Pi is not
       // here; four waves of four, each when the one before is down
       {t:'alleZerstoert', a:'RA+RA2', d:5, solange:{t:'da', a:'PI'}, w:'einwarpen', a2:'DU1'},
       {t:'da', a:'RA', d:60, solange:{t:'da', a:'PI'}, w:'einwarpen', a2:'DU1'},
       {t:'alleZerstoert', a:'DU1', d:2, solange:{t:'da', a:'PI'}, w:'einwarpen', a2:'DU2'},
       {t:'alleZerstoert', a:'DU2', d:2, solange:{t:'da', a:'PI'}, w:'einwarpen', a2:'DU3'},
       {t:'alleZerstoert', a:'DU3', d:2, solange:{t:'da', a:'PI'}, w:'einwarpen', a2:'DU4'},
       // Pi and Mu: Durga all down +5 s (original 25) or 50 s after Durga came (original 150)
       {t:'alleZerstoert', a:'DU1+DU2+DU3+DU4', d:5, w:'einwarpen', a2:'PI'},
       {t:'da', a:'DU1', d:50, w:'einwarpen', a2:'PI'},
       {t:'da', a:'PI', w:'einwarpen', a2:'MU'},
       // Omicron 12 s after Pi (original 35), always (no carry-over from M6)
       {t:'da', a:'PI', d:12, w:'einwarpen', a2:'OC'},
       // the betrayal 2 s after Omicron (original 6): Pi and Mu go for the cargo
       {t:'da', a:'OC', d:2, w:'seite', a2:'PI'},
       {t:'da', a:'OC', d:2, w:'seite', a2:'MU'},
       {t:'da', a:'OC', d:2, w:'befehl', wa:'PI', bef:{t:'chase', z:'K1+K2+K3'}},
       {t:'da', a:'OC', d:2, w:'befehl', wa:'MU', bef:{t:'chase', z:'K1+K2+K3'}},
       // Omicron leaves when a freighter leaves
       {t:'verlaesst', a:'T1', w:'raus', a2:'OC'},
       {t:'verlaesst', a:'T2', w:'raus', a2:'OC'},
       {t:'verlaesst', a:'T3', w:'raus', a2:'OC'},
       // the convoy: a freighter with her cargo counts as one ship (the cargo goes up with
       // her and jumps with her). Each settled (through or lost) is noted; all three settled
       // decide the button (all through = success, some = partial, none = failure)
       // rule 8: no idle field after the betrayal while the convoy still runs
       {t:'alleZerstoert', a:'PI+MU', d:3, w:'einwarpen', a2:'SH1'},
       {t:'alleZerstoert', a:'SH1', d:2, w:'einwarpen', a2:'SH2'},
       {t:'alleZerstoert', a:'SH2', d:2, w:'einwarpen', a2:'SH3'},
       {t:'alleZerstoert', a:'SH3', d:2, w:'einwarpen', a2:'SH4'},
       // v586: the Theta freighters fire back now (Silvio 17.12.2026), the four waves
       // were gone long before the convoy reached the node - more of them
       {t:'alleZerstoert', a:'SH4', d:2, w:'einwarpen', a2:'SH5'},
       {t:'alleZerstoert', a:'SH5', d:2, w:'einwarpen', a2:'SH6'},
       {t:'alleZerstoert', a:'SH6', d:2, w:'einwarpen', a2:'SH7'},
       {t:'alleZerstoert', a:'SH7', d:2, w:'einwarpen', a2:'SH8'},
       {t:'alleZerstoert', a:'SH8', d:2, w:'einwarpen', a2:'SH9'},
       {t:'alleZerstoert', a:'SH9', d:2, w:'einwarpen', a2:'SH10'},
       {t:'alleZerstoert', a:'SH10', d:2, w:'einwarpen', a2:'SH11'},
       {t:'alleZerstoert', a:'SH11', d:2, w:'einwarpen', a2:'SH12'},
       {t:'alleZerstoert', a:'SH12', d:2, w:'einwarpen', a2:'SH13'},
       {t:'alleZerstoert', a:'SH13', d:2, w:'einwarpen', a2:'SH14'},
       {t:'alleZerstoert', a:'SH14', d:2, w:'einwarpen', a2:'SH15'},
       {t:'alleZerstoert', a:'SH15', d:2, w:'einwarpen', a2:'SH16'},
       {t:'alleZerstoert', a:'SH16', d:2, w:'einwarpen', a2:'SH17'},
       {t:'alleZerstoert', a:'SH17', d:2, w:'einwarpen', a2:'SH18'},
       {t:'verlaesst', a:'K1', w:'merken', a2:'t1'},
       {t:'vernichtet', a:'K1', w:'merken', a2:'t1'},
       {t:'verlaesst', a:'K2', w:'merken', a2:'t2'},
       {t:'vernichtet', a:'K2', w:'merken', a2:'t2'},
       {t:'verlaesst', a:'K3', w:'merken', a2:'t3'},
       {t:'vernichtet', a:'K3', w:'merken', a2:'t3'},
       {t:'gemerkt', a:'t1', wenn:[{t:'gemerkt', a:'t2'}, {t:'gemerkt', a:'t3'}], w:'zielEnde', a2:'The convoy is decided'},
       {t:'gemerkt', a:'t1', wenn:[{t:'gemerkt', a:'t2'}, {t:'gemerkt', a:'t3'}], w:'abzug', a2:''}
     ]},
  // FS1 rebuild round 3 (F215): The Darkness and the Light (fs1/sm1-09a), factor 0.44.
  // Silvio 17.12.2026 (question 2: the old version with the transport): the Ramses is
  // to be disabled and boarded by a transport; the Taranis' script that blows the
  // Ramses up is gone, the Taranis may be fired on (her hull holds as in the old
  // version - she is the target of First Strike). 16 containers and 4 Satis as in
  // the original (question 3): each Satis takes one container and jumps with it, and
  // a container gone that way counts for the depot like a destroyed one.
  10:{name:'The Darkness and the Light', era:'fs1', orig:9, mass:0.44, feud:true, ship:'fivalyrie', fac:'hol', o:'clear', live:30,
      start:[46.7, 343.7],
      abgleich:{gewollt:{'pruefung:knopf:CAPTURE THE RAMSES':'Silvio 18.12.2026: Fluegelmaenner schuetzen die Frachter', 'pruefung:befehl:9':'Silvio 18.12.2026: passt', 'pruefung:ende:untaetig':'Silvio 18.12.2026: Kisten muessen zerstoert werden'}, namen:{W:'Alpha 2+Alpha 3+Alpha 4', R1:'Ramses', D1:'Cargo 1', D2:'Cargo 2', D3:'Cargo 3', D4:'Cargo 4', D5:'Cargo 5', D6:'Cargo 6',
                       D7:'Cargo 7', D8:'Cargo 8', D9:'Cargo 9', D10:'Cargo 10', D11:'Cargo 11', D12:'Cargo 12', D13:'Cargo 13', D14:'Cargo 14',
                       D15:'Cargo 15', D16:'Cargo 16', T1:'Turtle 1', T2:'Turtle 2', T3:'Turtle 3', T4:'Turtle 4', AR:'Aries', VG:'Virgo', VG2:'-',
                       TA:'Taranis', RA:'Rama', RA2:'-', RA3:'-', RA4:'-', IN:'Indra', IN2:'-', IN3:'-', OM:'-'}},
      ziel:'Capture the Ramses',
      zielKurz:'Ramses', zielZu:'R1', zielCol:'disable', zielSub:'engines+weapons',
      brief:{text:'The Vasudans established a supply depot in this sector. We are ordered to destroy it. '+
                  'The PVC Ramses is guarding the depot and intelligence wants to interrogate her crew: '+
                  'disable her engines and weapons, a transport will board her.\n'+
                  'Shivan forces have been spotted in this area as well, so be quick.',
             ziele:['Capture the Ramses', 'Destroy the depot']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:343.7, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:331.0, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:356.0, bef:{t:'none'}},
       {id:'R1', c:'cr', n:1, spr:'craten', x:611.5, y:294.5, noShield:true, subs:'engines+weapons', capture:true, mark:'disable', label:'PVC Ramses',
        bef:{t:'wp', p:[[488.3,295.2],[637.6,295.2],[759.6,295.2],[609.5,295.2]], loop:true, h:-3.10}},
       {id:'D1', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:739.6, y:343.7},
       {id:'D2', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:729.6, y:343.7},
       {id:'D3', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:719.6, y:343.7},
       {id:'D4', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:709.6, y:343.7},
       {id:'D5', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:699.6, y:343.7},
       {id:'D6', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:673.3, y:343.7},
       {id:'D7', c:'fc', n:1, spr:'fcvac4', mark:'destroy', noShield:true, x:662.4, y:310.4},
       {id:'D8', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:650.3, y:343.7},
       {id:'D9', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:635.6, y:343.7},
       {id:'D10', c:'fc', n:1, spr:'fcvac4', mark:'destroy', noShield:true, x:629.0, y:310.4},
       {id:'D11', c:'fc', n:1, spr:'fcvac4', mark:'destroy', noShield:true, x:625.4, y:411.4},
       {id:'D12', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:619.0, y:310.4},
       {id:'D13', c:'fc', n:1, spr:'fcvac4', mark:'destroy', noShield:true, x:611.6, y:343.7},
       {id:'D14', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:595.7, y:343.7},
       {id:'D15', c:'fc', n:1, spr:'fcvac4', mark:'destroy', noShield:true, x:585.7, y:310.4},
       {id:'D16', c:'fc', n:1, spr:'fcvc3', mark:'destroy', noShield:true, x:577.3, y:343.7},
       {id:'T1', c:'fr', n:1, spr:'frsatis', x:665.3, y:264.5, noShield:true, mark:'destroy', dockTo:'D12', escape:0.25, escWarp:true, label:'PVFr Turtle 1'},
       {id:'T2', c:'fr', n:1, spr:'frsatis', x:613.5, y:264.5, noShield:true, mark:'destroy', dockTo:'D15', escape:0.25, escWarp:true, label:'PVFr Turtle 2'},
       {id:'T3', c:'fr', n:1, spr:'frsatis', x:728.7, y:264.5, noShield:true, mark:'destroy', dockTo:'D7', escape:0.25, escWarp:true, label:'PVFr Turtle 3'},
       {id:'T4', c:'fr', n:1, spr:'frsatis', x:690.0, y:264.5, noShield:true, mark:'destroy', dockTo:'D10', escape:0.25, escWarp:true, label:'PVFr Turtle 4'},
       // Aries fly the fighter patrol until the player comes within 880 m (original 2000) of cargo 11
       {id:'AR', c:'fi', n:1, size:1, spr:'fiseth', x:618.7, y:399.7, noShield:true, bef:{t:'wp', p:[[540.5,400],[499.2,400],[736.2,400],[764.2,400]], loop:true}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fiseth', x:612.0, y:390.0, noShield:true, bef:{t:'wp', p:[[540.5,400],[499.2,400],[736.2,400],[764.2,400]], loop:true}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fiseth', x:612.0, y:409.0, noShield:true, bef:{t:'wp', p:[[540.5,400],[499.2,400],[736.2,400],[764.2,400]], loop:true}},
       {id:'VG', c:'fi', n:1, size:1, spr:'fianubis', wait:true, at:'R1', atSide:22, bef:{t:'guard', z:'R1'}},
       {id:'VG', c:'fi', n:1, size:1, spr:'fianubis', wait:true, at:'R1', atSide:22, bef:{t:'guard', z:'R1'}},
       {id:'VG2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, at:'R1', atSide:22, bef:{t:'guard', z:'R1'}},
       {id:'VG2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, at:'R1', atSide:22, bef:{t:'guard', z:'R1'}},
       {id:'TA', c:'cr', n:1, spr:'crcain', fac:'shivan', x:687.3, y:94.3, noShield:true, noKill:true, navProof:true, label:'SC Taranis', bef:{t:'chase', z:'R1', h:2.38}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:701.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:710.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:701.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:710.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:701.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:710.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:701.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:710.1, y:248.5, bef:{t:'chase', z:'R1+AR+player+W'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN3', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN3', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN3', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       {id:'IN3', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'R1', atSide:-30, bef:{t:'chase', z:'R1'}},
       // Silvio 17.12.2026 (question 2): the old version's transport boards the Ramses
       {id:'OM', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:520.0, y:300.0, noShield:true,
        dockTo:'R1', dockHold:12, dockLabel:'BOARDING', jumpIfEmpty:true, mark:'protect', label:'GTT Elysium'}
     ], ev:[
       // the buttons: the Ramses is the main order (above), the depot and the freighters
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the depot', kurz:'Depot', zu:'D1+D2+D3+D4+D5+D6+D7+D8+D9+D10+D11+D12+D13+D14+D15+D16', soll:16, zaehl:'weg'},
       {t:'alleZerstoert', a:'D1+D2+D3+D4+D5+D6+D7+D8+D9+D10+D11+D12+D13+D14+D15+D16', w:'nebenEnde', a2:'The depot is gone', fuer:'Depot'},
       {t:'alleZerstoert', a:'D1+D2+D3+D4+D5+D6+D7+D8+D9+D10+D11+D12+D13+D14+D15+D16', w:'merken', a2:'depot'},
       // bonus (original: 24 % of the freighters, one of the four)
       {t:'sek', a:1, w:'bonus', a2:'Destroy a freighter', kurz:'Freighter', zu:'T1+T2+T3+T4', soll:1, zaehl:'vernichtet'},
       {t:'vernichtet', a:'T1', w:'bonusOk', a2:'A Satis destroyed', fuer:'Freighter'},
       {t:'vernichtet', a:'T2', w:'bonusOk', a2:'A Satis destroyed', fuer:'Freighter'},
       {t:'vernichtet', a:'T3', w:'bonusOk', a2:'A Satis destroyed', fuer:'Freighter'},
       {t:'vernichtet', a:'T4', w:'bonusOk', a2:'A Satis destroyed', fuer:'Freighter'},
       {t:'verlaesst', a:'T1+T2+T3+T4', w:'bonusFail', a2:'The freighters got away', fuer:'Freighter'},
       // HoL Engage: the player within 880 m of cargo 11 (original 2000)
       {t:'nahe', a:'D11', b:386, w:'befehl', wa:'AR', bef:{t:'chase', z:'player+W'}},
       {t:'beschossen', a:'AR', w:'befehl', wa:'AR', bef:{t:'chase', z:'player+W'}},
       // Virgo: Aries down (75 %) or 40 s (original 120), near the Ramses; two waves
       {t:'alleZerstoert', a:'AR', w:'einwarpen', a2:'VG'},
       {t:'sek', a:40, w:'einwarpen', a2:'VG'},
       {t:'alleZerstoert', a:'VG', d:2, w:'einwarpen', a2:'VG2'},
       // Rama 70 s after the start (original 208), four waves
       {t:'sek', a:70, w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'RA', d:2, w:'einwarpen', a2:'RA2'},
       {t:'alleZerstoert', a:'RA2', d:2, w:'einwarpen', a2:'RA3'},
       {t:'alleZerstoert', a:'RA3', d:2, w:'einwarpen', a2:'RA4'},
       // Indra: the depot gone +4 s (original 6), the Ramses alive and the Taranis 6 s here; three waves
       {t:'gemerkt', a:'depot', d:4, solange:{t:'alleZerstoert', a:'R1'}, w:'einwarpen', a2:'IN'},
       {t:'alleZerstoert', a:'IN', d:2, solange:{t:'alleZerstoert', a:'R1'}, w:'einwarpen', a2:'IN2'},
       {t:'alleZerstoert', a:'IN2', d:2, solange:{t:'alleZerstoert', a:'R1'}, w:'einwarpen', a2:'IN3'},
       // the Ramses dead in space: the transport (old version)
       {t:'subsystem', a:'R1', b:'engines+weapons', w:'markieren', a2:'R1:'},
       {t:'subsystem', a:'R1', b:'engines+weapons', w:'einwarpen', a2:'OM'},
       {t:'da', a:'OM', w:'nebenziel', a2:'Protect the Elysium', kurz:'Elysium', zu:'OM'},
       {t:'angedockt', a:'OM', w:'kapern', a2:'R1'},
       {t:'angedockt', a:'OM', w:'nebenOk', a2:'The Ramses is boarded', fuer:'Elysium'},
       {t:'vernichtet', a:'OM', w:'nebenFail', a2:'GTT Elysium destroyed', fuer:'Elysium'},
       // the transport lost: the Ramses can no longer be taken
       {t:'vernichtet', a:'OM', w:'zielverfehlt', a2:'The Ramses cannot be taken'},
       {t:'vernichtet', a:'OM', w:'merken', a2:'ramses'},
       {t:'genommen', a:'R1', w:'zielerfuellt', a2:'PVC Ramses captured'},
       {t:'genommen', a:'R1', w:'merken', a2:'ramses'},
       {t:'vernichtet', a:'R1', w:'zielverfehlt', a2:'The Ramses is lost'},
       {t:'vernichtet', a:'R1', w:'merken', a2:'ramses'},
       // the Taranis leaves 8 s after the Ramses (original), Indra with her
       {t:'gemerkt', a:'ramses', d:8, w:'befehl', wa:'TA', bef:{t:'depart'}},
       {t:'gemerkt', a:'ramses', d:8, w:'befehl', wa:'IN', bef:{t:'depart'}},
       {t:'gemerkt', a:'ramses', d:8, w:'befehl', wa:'IN2', bef:{t:'depart'}},
       {t:'gemerkt', a:'ramses', d:8, w:'befehl', wa:'IN3', bef:{t:'depart'}},
       // the end: the Ramses settled, the depot gone and no enemy left
       {t:'feldFrei', b:3, ohneKisten:true, wenn:{t:'gemerkt', a:'ramses'}, w:'abzug', a2:''}
     ]},

  // FS1 rebuild round 3 (F215): First Strike (fs1/sm1-10a) as one mission (Silvio 17.12.2026),
  // factor 0.16. The Taranis makes for the jump node; disabled and disarmed, Omega 1 and
  // Omega 2 try to board her and fail (question 4: as in the original), then the Halkins
  // comes, docks at her bridge and tows her to the node (dockTow). Addition against the
  // original's dead end: both Omegas lost also starts the Halkins' clock.
  11:{name:'First Strike', era:'fs1', orig:10, mass:0.16, ship:'boathena', fac:'hol', o:'clear', live:30,
      start:[189.7, 251.1],
      nodes:[{id:'N1', x:764.0, y:255.3, label:'Beta Cygni Jump Node'}],
      abgleich:{gewollt:{'pruefung:schonen':'Silvio 18.12.2026: Spieler soll taetig werden', 'pruefung:marke:TA':'Silvio 19.12.2026: gelb bleibt, solange die Waffen laufen (Disarm offen)', 'pruefung:knopf:GTFR HALKINS DESTROYED':'Silvio 18.12.2026: Spieler soll taetig werden'}, namen:{W:'Alpha 2+Alpha 3+Alpha 4', WB:'Beta', WG:'Gamma', TA:'Taranis', IN:'Indra', AJ:'Arjuna', KR:'Krishna', KR2:'-', KR3:'-',
                       O1:'Omega 1', O2:'Omega 2', DL:'Delta', H1:'Halkins', RA:'Rama', RA2:'-', RA3:'-', RA4:'-', RA5:'-', RA6:'-', RA7:'-', RA8:'-', RA9:'-', RA10:'-', RA11:'-', RA12:'-',
                       VS:'Vishnu', VS2:'-', VS3:'-', VS4:'-', VS5:'-', VS6:'-', VS7:'-'}},
      brief:{text:'The Taranis\' appearance caught us by surprise, but also offers a great opportunity for our '+
                  'intelligence service. The plan is to capture the Shivan cruiser. Therefore this ship needs to be '+
                  'disarmed and disabled, not destroyed. The ship is escorted by a fighter complement.\n'+
                  'Once she is helpless, transports will come in to dock. Keep them safe.',
             ziele:['Disable the Taranis', 'Disarm the Taranis', 'Capture the Taranis']}, u:[
       {id:'W', c:'bo', n:1, size:1, spr:'boathena', side:'ally', y:263.0, bef:{t:'none'}},
       {id:'W', c:'bo', n:1, size:1, spr:'boathena', side:'ally', y:241.0, bef:{t:'none'}},
       {id:'W', c:'bo', n:1, size:1, spr:'boathena', side:'ally', y:272.0, bef:{t:'none'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, y:253.2, bef:{t:'guard', z:'player'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, y:263.0, bef:{t:'guard', z:'player'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, y:243.0, bef:{t:'guard', z:'player'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, y:272.0, bef:{t:'guard', z:'player'}},
       {id:'WG', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:247.1, bef:{t:'none'}},
       {id:'WG', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:237.0, bef:{t:'none'}},
       {id:'WG', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:257.0, bef:{t:'none'}},
       {id:'WG', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:227.0, bef:{t:'none'}},
       {id:'TA', c:'cr', n:1, spr:'crcain', fac:'shivan', x:565.7, y:256.8, noShield:true, hurt:0.98, subs:'engines+weapons', capture:true, mark:'disable', label:'SC Taranis', bef:{t:'depart', node:'N1', h:0}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:569.9, y:240.0, bef:{t:'guard', z:'TA'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:567.6, y:272.0, hurt:0.98, bef:{t:'guard', z:'TA'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:562.9, y:230.0, hurt:0.98, bef:{t:'guard', z:'TA'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:557.6, y:282.0, hurt:0.89, bef:{t:'guard', z:'TA'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:555.6, y:226.0, bef:{t:'guard', z:'TA'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-25, bef:{t:'chase', z:'player+W+WB+WG'}},
       // Omega 1 and 2: dock on top of her and give up (original); then they fly to the node
       {id:'O1', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:545.4, y:240.0, noShield:true, dockTo:'TA', dockStay:true, cross:0.3, toNode:'N1', mark:'protect', label:'GTT Omega 1'},
       {id:'O2', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:532.0, y:226.0, noShield:true, dockTo:'TA', dockLater:true, dockStay:true, cross:0.3, toNode:'N1', mark:'protect', label:'GTT Omega 2'},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, y:215.0, bef:{t:'guard', z:'player'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, y:205.0, bef:{t:'guard', z:'player'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, y:225.0, bef:{t:'guard', z:'player'}},
       // the Halkins jumps in at the node, docks at the bridge and tows her there (20 of her 40 m/s)
       {id:'H1', c:'fr', n:1, spr:'frchronos', side:'ally', wait:true, warpIn:true, x:630.0, y:300.0, noShield:true, dockTo:'TA', dockHold:10, dockLabel:'DOCKING', dockTow:'N1', dockTowVk:0.5, mark:'protect', label:'GTFr Halkins'},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA5', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA5', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA5', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA5', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA6', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA6', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA6', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA6', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA7', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA7', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA7', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA7', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA'}},
       {id:'VS2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA2'}},
       {id:'VS2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA2'}},
       {id:'VS3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA3'}},
       {id:'VS3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA3'}},
       {id:'VS4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA4'}},
       {id:'VS4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA4'}},
       {id:'VS5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA5'}},
       {id:'VS5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA5'}},
       {id:'VS6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA6'}},
       {id:'VS6', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA6'}},
       {id:'VS7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA7'}},
       {id:'VS7', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'TA', atBack:-35, bef:{t:'guard', z:'RA7'}},
       // F216 (Silvio 18.12.2026: no waves while the Halkins tows) - five more pairs
       {id:'RA8', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA8', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA9', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA9', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA10', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA10', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA11', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA11', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA12', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
       {id:'RA12', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'TA', atBack:-20, bef:{t:'chase', z:'TA'}},
     ], ev:[
       // Beta at 5 s, Gamma at 9 s
       {t:'sek', a:5, w:'einwarpen', a2:'WB'},
       {t:'sek', a:9, w:'einwarpen', a2:'WG'},
       // the two subsystem orders (secondary in the original)
       {t:'sek', a:1, w:'nebenziel', a2:'Disable the Taranis', kurz:'Taranis engines', zu:'TA', sub:'engines'},
       {t:'sek', a:1, w:'nebenziel', a2:'Disarm the Taranis', kurz:'Taranis weapons', zu:'TA', sub:'weapons'},
       {t:'subsystem', a:'TA', b:'engines', w:'nebenOk', a2:'The Taranis is disabled', fuer:'Taranis engines'},
       {t:'subsystem', a:'TA', b:'weapons', w:'nebenOk', a2:'The Taranis is disarmed', fuer:'Taranis weapons'},
       {t:'vernichtet', a:'TA', w:'nebenFail', a2:'', fuer:'Taranis engines'},
       {t:'vernichtet', a:'TA', w:'nebenFail', a2:'', fuer:'Taranis weapons'},
       // Krishna: half of Indra and Arjuna down, while she is not helpless; three waves; they leave when she is
       {t:'anzahlUnter', a:'IN+AJ', b:3, solange:[{t:'subsystem', a:'TA', b:'engines+weapons'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'KR'},
       {t:'alleZerstoert', a:'KR', d:2, solange:[{t:'subsystem', a:'TA', b:'engines+weapons'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'KR2'},
       {t:'alleZerstoert', a:'KR2', d:2, solange:[{t:'subsystem', a:'TA', b:'engines+weapons'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'KR3'},
       {t:'subsystem', a:'TA', b:'engines+weapons', d:3, w:'befehl', wa:'KR', bef:{t:'depart'}},
       {t:'subsystem', a:'TA', b:'engines+weapons', d:3, w:'befehl', wa:'KR2', bef:{t:'depart'}},
       {t:'subsystem', a:'TA', b:'engines+weapons', d:3, w:'befehl', wa:'KR3', bef:{t:'depart'}},
       // helpless: Omega 1 4 s later (original 10), Delta with her; Omega 2 with her, near her
       {t:'subsystem', a:'TA', b:'engines+weapons', w:'markieren', a2:'TA:'},
       {t:'subsystem', a:'TA', b:'engines+weapons', d:4, w:'einwarpen', a2:'O1'},
       {t:'da', a:'O1', w:'einwarpen', a2:'O2'},
       {t:'da', a:'O1', w:'einwarpen', a2:'DL'},
       {t:'da', a:'O1', w:'ziel', a2:'Capture the Taranis', kurz:'Capture the Taranis', zu:'O1+O2+H1', col:'protect'},
       // Omega 1 fails at once and leaves; then Omega 2 docks, drills 10 s (original 30), fails and leaves
       {t:'angedockt', a:'O1', d:1, w:'abdocken', a2:'O1'},
       {t:'angedockt', a:'O1', d:3, w:'andocken', a2:'O2'},
       {t:'vernichtet', a:'O1', w:'andocken', a2:'O2'},
       {t:'angedockt', a:'O2', d:10, w:'abdocken', a2:'O2'},
       {t:'angedockt', a:'O2', d:10, w:'merken', a2:'o2fail'},
       // addition (the original hangs here): both Omegas lost start the same clock
       {t:'vernichtet', a:'O2', w:'merken', a2:'o2fail'},
       // Rama with Omega 1 docked +3 s (original 9), seven waves; Vishnu 2 s after each (original 4)
       {t:'angedockt', a:'O1', d:3, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'RA', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA2'},
       {t:'alleZerstoert', a:'RA2', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA3'},
       {t:'alleZerstoert', a:'RA3', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA4'},
       {t:'alleZerstoert', a:'RA4', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA5'},
       {t:'alleZerstoert', a:'RA5', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA6'},
       {t:'alleZerstoert', a:'RA6', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA7'},
       {t:'alleZerstoert', a:'RA7', d:6, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA8'},
       {t:'alleZerstoert', a:'RA8', d:6, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA9'},
       {t:'alleZerstoert', a:'RA9', d:6, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA10'},
       {t:'alleZerstoert', a:'RA10', d:6, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA11'},
       {t:'alleZerstoert', a:'RA11', d:6, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'RA12'},
       {t:'da', a:'RA', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'VS'},
       {t:'da', a:'RA2', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'VS2'},
       {t:'da', a:'RA3', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'VS3'},
       {t:'da', a:'RA4', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'VS4'},
       {t:'da', a:'RA5', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'VS5'},
       {t:'da', a:'RA6', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'VS6'},
       {t:'da', a:'RA7', d:2, solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'VS7'},
       // the Halkins: 20 s (original 60) after Omega 2 gave up, she helpless and Indra and Arjuna down
       {t:'gemerkt', a:'o2fail', d:20, wenn:[{t:'subsystem', a:'TA', b:'engines+weapons'}, {t:'alleZerstoert', a:'IN+AJ'}], solange:[{t:'alleZerstoert', a:'TA'}, {t:'genommen', a:'TA'}], w:'einwarpen', a2:'H1'},
       // the results
       {t:'genommen', a:'TA', w:'zielerfuellt', a2:'The Taranis is ours'},
       {t:'vernichtet', a:'TA', w:'zielverfehlt', a2:'The Taranis is destroyed'},
       {t:'vernichtet', a:'H1', w:'zielverfehlt', a2:'GTFr Halkins destroyed'},
       {t:'verlaesst', a:'TA', solange:[{t:'genommen', a:'TA'}, {t:'vernichtet', a:'H1'}], w:'zielverfehlt', a2:'The Taranis got away'},
       // the end: she is gone either way, or her tug is
       {t:'alleZerstoert', a:'TA', d:3, w:'abzug', a2:''},
       {t:'vernichtet', a:'H1', d:5, w:'abzug', a2:''}
     ]},

  // FS1 rebuild round 3 (F215): Rain on Ribos IV - not an FS1 mission (Silvio
  // 22.10.2026: the briefing of FS1 mission 11 only tells it). The version
  // Silvio took (v257/v258) on the round 1-2 rules: the transport Ptolemy docks
  // at the captured Taranis; after two Shivan waves she casts off and jumps 15 s
  // later, and the Lucifer jumps in. Her beams go down the list (Taranis,
  // Halkins, both Faustus, the Orion that comes to fight her, the station);
  // when all six are gone she jumps out and the mission ends. Nothing is
  // killed by script.
  12:{name:'Rain on Ribos IV', era:'fs1', orig:10, ship:'fivalyrie', pri:['avenger','avenger'], fac:'hol', o:'clear', live:6,
      abgleich:{ohne:true},
      // Silvio 17.12.2026 (card): about 3 minutes. Since F216 her beams carry the
      // sheet's 3 s and damage, which alone brings it there (no damaged targets needed).
      planet:{x:200, y:190, w:400},
      ziel:'Cover the transport until she gets away',
      zielKurz:'Ptolemy', zielZu:'T1',
      brief:{text:'The Shivans took notice of our capturing of the SC Taranis. The transport '+
                  'Ptolemy is inbound to recover vital data from the Shivan cruiser and must '+
                  'be protected at all cost.',
             ziele:['Cover the transport until she gets away']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:280.0, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:292.0, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:268.0, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:304.0, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:256.0, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:316.0, noShield:true, bef:{t:'guard', z:'T1'}},
       {id:'ST', c:'in', n:1, spr:'inarcadia', ally:'ter_tombaugh', side:'ally', still:true, noWarp:true, noFire:true, stay:true, x:184.0, y:167.0, label:'Tombaugh Station'},
       {id:'R1', c:'cr', n:1, spr:'crcain', ally:'ter_taranis', side:'ally', still:true, noWarp:true, stay:true, noShield:true, x:401.0, y:297.0, label:'SC Taranis'},
       {id:'H1', c:'fr', n:1, spr:'frchronos', ally:'ter_halkins', side:'ally', still:true, noWarp:true, stay:true, noShield:true, x:323.0, y:384.0, label:'GTFr Halkins'},
       {id:'F1', c:'cr', n:1, spr:'scfaustus', side:'ally', still:true, noWarp:true, stay:true, x:349.0, y:149.0, label:'GTSC Faustus 1'},
       {id:'F2', c:'cr', n:1, spr:'scfaustus', side:'ally', still:true, noWarp:true, stay:true, x:219.0, y:419.0, label:'GTSC Faustus 2'},
       {id:'T1', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:271.0, y:297.0, noShield:true,
        dockTo:'R1', dockStay:true, cross:-0.45, mark:'protect', label:'GTT Ptolemy'},
       {id:'E1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:720.0, y:270.0, bef:{t:'chase', z:'T1'}},
       {id:'E1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:724.0, y:282.0, bef:{t:'chase', z:'T1'}},
       {id:'E1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:724.0, y:258.0, bef:{t:'chase', z:'T1'}},
       {id:'E1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:728.0, y:294.0, bef:{t:'chase', z:'T1'}},
       {id:'E2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:720.0, y:330.0, bef:{t:'chase', z:'T1'}},
       {id:'E2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:724.0, y:342.0, bef:{t:'chase', z:'T1'}},
       {id:'E2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:724.0, y:318.0, bef:{t:'chase', z:'T1'}},
       {id:'E2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:728.0, y:354.0, bef:{t:'chase', z:'T1'}},
       {id:'B2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:740.0, y:230.0, bef:{t:'chase', z:'T1'}},
       {id:'B2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:744.0, y:242.0, bef:{t:'chase', z:'T1'}},
       // Her beams go down this list in order (beamFocus): Orion last but one, the station last.
       {id:'L1', c:'sd', n:1, spr:'sdlucifer', fac:'shivan', invuln:true, shieldShow:true, wait:true, x:690.0, y:280.0,
        beamFocus:'R1>H1>F1>F2>O1>ST', bef:{t:'none'}, label:'SD Lucifer'},
       {id:'O1', c:'de', n:1, spr:'deorionright', side:'ally', wait:true, still:true, noWarp:true, stay:true, x:132.0, y:314.0, label:'GTD Myrmidon'}
     ], ev:[
       {t:'sek', a:1, w:'einwarpen', a2:'T1'},
       {t:'sek', a:5, w:'einwarpen', a2:'E1'},
       {t:'alleZerstoert', a:'E1', w:'einwarpen', a2:'E2'},
       {t:'alleZerstoert', a:'E1', w:'einwarpen', a2:'B2'},
       {t:'da', a:'E1', d:30, w:'einwarpen', a2:'E2'},
       {t:'da', a:'E1', d:30, w:'einwarpen', a2:'B2'},
       // after the second wave the transport casts off - and the Lucifer comes
       {t:'alleZerstoert', a:'E2+B2', w:'abdocken', a2:'T1'},
       {t:'alleZerstoert', a:'E2+B2', w:'einwarpen', a2:'L1'},
       {t:'da', a:'E2', d:30, w:'abdocken', a2:'T1'},
       {t:'da', a:'E2', d:30, w:'einwarpen', a2:'L1'},
       {t:'da', a:'L1', w:'hinweis', a2:'Hold out!', zu:'*'},
       {t:'da', a:'L1', d:3, w:'nachschub', a2:'shivan'},
       {t:'da', a:'L1', d:10, w:'einwarpen', a2:'O1'},
       {t:'da', a:'L1', d:15, w:'raus', a2:'T1'},
       {t:'verlaesst', a:'T1', w:'zielerfuellt', a2:'The transport got away'},
       {t:'vernichtet', a:'T1', w:'zielverfehlt', a2:'GTT Ptolemy destroyed'},
       // the end: everything she came for is gone; her jump first, then the withdrawal
       {t:'alleZerstoert', a:'R1+H1+F1+F2+O1+ST', w:'raus', a2:'L1'},
       // F217 (nachbau): the hint leaves the bar once there is nothing left to hold out for
       {t:'alleZerstoert', a:'R1+H1+F1+F2+O1+ST', w:'hinweisAus', a2:'Hold out!'},
       {t:'alleZerstoert', a:'R1+H1+F1+F2+O1+ST', d:6, w:'abzug', a2:'', hold:true}
     ]},
  // FS1 rebuild round 3 (F215): The Aftermath (fs1/sm2-01a), factor 0.06.
  // Alpha takes the refugee transports Iota, Sigma and Omega along their paths
  // to the meeting point; Manticores go for the wrecked Nelson, then Shaitans and
  // Basilisks for the transports. The Pinnacle jumps in 10 s after Iota is
  // there; 17 s after her the transports, Pi and Omega fly on and jump with her.
  // Bheema and Asura are the last fighters. Buttons as in the original only
  // (Silvio 17.12.2026, question 5): Iota (3/3) and the fighters (0/8).
  // The three lanes are spread apart (the original flies them on one line).
  13:{name:'The Aftermath', era:'fs1', orig:11, mass:0.06, ship:'fivalyrie', pri:['avenger','avenger'], fac:'hol', o:'clear', live:30,
      start:[135.1, 258.0],
      abgleich:{namen:{W:'Alpha 2+Alpha 3', WB:'Beta', WE:'Epsilon', I1:'Iota 1', I2:'Iota 2', I3:'Iota 3', S1:'Sigma 1', S2:'Sigma 2', S3:'Sigma 3',
                       O1:'Omega 1', O2:'Omega 2', N1:'GTFr Nelson', X1:'-', X2:'-', X3:'-', V1:'Vishnu 1', VI:'Vishnu 2+Vishnu 3', IN:'Indra', IN2:'-', KR:'Krishna', KR2:'-',
                       AJ:'Arjuna', AJ2:'-', RA:'Rama', RA2:'-', P1:'PVD Pinnacle', KA:'Kappa', F1:'Pi 1', F2:'Pi 2', F3:'Pi 3', KH:'Kho', BH:'Bheema', AS:'Asura'}},
      ziel:'Escort Iota to meet with the Pinnacle',
      zielKurz:'Iota', zielZu:'I1+I2+I3', zielSoll:3, zielZaehl:'durch',
      brief:{text:'Transports are carrying refugees out of Tombaugh station. The Vasudan '+
                  'destroyer PVD Pinnacle will take them aboard as soon as she has arrived. '+
                  'Hostile forces have been spotted all over the system, and our convoy will '+
                  'be attacked by Shivan fighters.',
             ziele:['Escort Iota to meet with the Pinnacle', 'Destroy all remaining fighters']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:244.0, bef:{t:'guard', z:'I1+I2+I3'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:236.0, bef:{t:'guard', z:'I1+I2+I3'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:262.0, bef:{t:'guard', z:'S1+S2+S3'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:276.0, bef:{t:'guard', z:'S1+S2+S3'}},
       {id:'WE', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', y:300.0, bef:{t:'guard', z:'O1+O2'}},
       {id:'WE', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', y:314.0, bef:{t:'guard', z:'O1+O2'}},
       {id:'I1', c:'tr', n:1, spr:'trelysium', side:'ally', x:235.0, y:232.0, noShield:true, mark:'protect', label:'GTT Iota 1', bef:{t:'wp', p:[[312.0,232.0],[395.0,232.0]], h:0}},
       {id:'I2', c:'tr', n:1, spr:'trelysium', side:'ally', x:195.0, y:246.0, noShield:true, mark:'protect', label:'GTT Iota 2', bef:{t:'wp', p:[[272.0,246.0],[355.0,246.0]], h:0}},
       {id:'I3', c:'tr', n:1, spr:'trelysium', side:'ally', x:155.0, y:234.0, noShield:true, mark:'protect', label:'GTT Iota 3', bef:{t:'wp', p:[[232.0,234.0],[315.0,234.0]], h:0}},
       {id:'S1', c:'tr', n:1, spr:'trelysium', side:'ally', x:225.0, y:264.0, noShield:true, label:'GTT Sigma 1', bef:{t:'wp', p:[[302.0,264.0],[385.0,264.0]], h:0}},
       {id:'S2', c:'tr', n:1, spr:'trisis', side:'ally', x:185.0, y:278.0, noShield:true, label:'PVT Sigma 2', bef:{t:'wp', p:[[262.0,278.0],[345.0,278.0]], h:0}},
       {id:'S3', c:'tr', n:1, spr:'trelysium', side:'ally', x:150.0, y:260.0, noShield:true, label:'GTT Sigma 3', bef:{t:'wp', p:[[227.0,260.0],[310.0,260.0]], h:0}},
       {id:'O1', c:'tr', n:1, spr:'trisis', side:'ally', x:215.0, y:294.0, noShield:true, label:'PVT Omega 1', bef:{t:'wp', p:[[292.0,294.0],[375.0,294.0]], h:0}},
       {id:'O2', c:'tr', n:1, spr:'trisis', side:'ally', x:175.0, y:308.0, noShield:true, label:'PVT Omega 2', bef:{t:'wp', p:[[252.0,308.0],[335.0,308.0]], h:0}},
       {id:'N1', c:'fr', n:1, spr:'frchronos', side:'ally', x:266.2, y:239.1, noShield:true, hurt:0.04, label:'GTFr Nelson', bef:{t:'none'}},
       {id:'V1', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:276.0, y:232.0, bef:{t:'chase', z:'N1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:278.0, y:240.0, bef:{t:'chase', z:'N1'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:278.0, y:226.0, bef:{t:'chase', z:'N1'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'S1', atBack:70, bef:{t:'chase', z:'S1+S2+S3+I1+I2+I3'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'S1', atBack:70, bef:{t:'chase', z:'S1+S2+S3+I1+I2+I3'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'S1', atBack:70, bef:{t:'chase', z:'S1+S2+S3+I1+I2+I3'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'S1', atBack:70, bef:{t:'chase', z:'S1+S2+S3+I1+I2+I3'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'S1', atBack:70, bef:{t:'chase', z:'S1+S2+S3+I1+I2+I3'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'S1', atBack:70, bef:{t:'chase', z:'S1+S2+S3+I1+I2+I3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, at:'O1', atBack:60, bef:{t:'chase', z:'O1+O2+S1+S2+S3+I1+I2+I3'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'I1', atBack:80, bef:{t:'chase', z:'I1+I2+I3'}},
       {id:'P1', c:'de', n:1, spr:'detyphon', noShield:true, side:'ally', wait:true, warpIn:true, x:330.0, y:185.0, stay:true, label:'PVD Pinnacle', bef:{t:'none'}},
       {id:'KA', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, y:215.0, bef:{t:'guard', z:'P1'}},
       {id:'KA', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, y:221.0, bef:{t:'guard', z:'P1'}},
       {id:'KA', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, y:227.0, bef:{t:'guard', z:'P1'}},
       {id:'F1', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, x:382.0, y:128.0, noShield:true, label:'PVFr Pi 1', bef:{t:'wp', p:[[676.0,128.0]], h:0}},
       {id:'F2', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, x:352.0, y:128.0, noShield:true, label:'PVFr Pi 2', bef:{t:'wp', p:[[646.0,128.0]], h:0}},
       {id:'F3', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, x:322.0, y:128.0, noShield:true, label:'PVFr Pi 3', bef:{t:'wp', p:[[616.0,128.0]], h:0}},
       {id:'KH', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, y:118.0, bef:{t:'guard', z:'F1+F2+F3'}},
       {id:'KH', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, y:122.0, bef:{t:'guard', z:'F1+F2+F3'}},
       {id:'KH', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, y:134.0, bef:{t:'guard', z:'F1+F2+F3'}},
       {id:'KH', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, y:138.0, bef:{t:'guard', z:'F1+F2+F3'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:477.0, y:240.0, bef:{t:'chase', z:'P1+S1+S2+S3+O1+O2'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:480.0, y:248.0, bef:{t:'chase', z:'P1+S1+S2+S3+O1+O2'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:483.0, y:256.0, bef:{t:'chase', z:'P1+S1+S2+S3+O1+O2'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:486.0, y:264.0, bef:{t:'chase', z:'P1+S1+S2+S3+O1+O2'}},
       {id:'AS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:467.0, y:290.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3'}},
       {id:'AS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:470.0, y:298.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3'}},
       {id:'AS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:473.0, y:306.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3'}},
       {id:'AS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:476.0, y:314.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3'}},
       // F218 (Silvio 19.12.2026): more fighters between 1:00 and 1:20 and one or two waves more at the end
       {id:'X1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:470.0, y:190.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:473.0, y:198.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:476.0, y:206.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:470.0, y:330.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:473.0, y:338.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:476.0, y:346.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:470.0, y:200.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:473.0, y:208.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
       {id:'X3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:476.0, y:216.0, bef:{t:'chase', z:'P1+O1+O2+I1+I2+I3+S1+S2+S3'}},
     ], ev:[
       // Vishnu 5 s after the start, for the Nelson; they leave 15 s after she is gone
       {t:'sek', a:5, w:'einwarpen', a2:'V1'},
       {t:'sek', a:5, w:'einwarpen', a2:'VI'},
       {t:'vernichtet', a:'N1', d:15, w:'befehl', wa:'V1', bef:{t:'depart'}},
       {t:'vernichtet', a:'N1', d:15, w:'befehl', wa:'VI', bef:{t:'depart'}},
       // Indra 15 s (original 45) after Vishnu 1 is down, or 10 s (original 30) after she left
       {t:'vernichtet', a:'V1', d:15, w:'einwarpen', a2:'IN'},
       {t:'abgesprungen', a:'V1', d:10, w:'einwarpen', a2:'IN'},
       {t:'alleZerstoert', a:'IN', w:'einwarpen', a2:'IN2'},
       {t:'da', a:'IN', d:5, w:'einwarpen', a2:'KR'},
       {t:'alleZerstoert', a:'KR', w:'einwarpen', a2:'KR2'},
       {t:'da', a:'IN', d:10, w:'einwarpen', a2:'AJ'},
       {t:'alleZerstoert', a:'AJ', w:'einwarpen', a2:'AJ2'},
       // Rama 2 s after Indra is down, not once the Pinnacle is there
       {t:'alleZerstoert', a:'IN+IN2', d:2, solange:{t:'da', a:'P1'}, w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'RA', solange:{t:'da', a:'P1'}, w:'einwarpen', a2:'RA2'},
       // the Pinnacle 3 s (original 10) after Iota is at the meeting point; Bheema 5 s after Iota is there
       // (addition: with Iota lost she comes for Sigma and Omega)
       // F216: the Pinnacle comes early, ahead of the convoy, so the transports can fly
       // into her while the waves go on (before, they waited at the meeting point)
       {t:'sek', a:20, w:'einwarpen', a2:'P1'},
       {t:'da', a:'P1', d:20, w:'einwarpen', a2:'BH'},
       {t:'da', a:'BH', d:35, w:'einwarpen', a2:'AS'},
       {t:'da', a:'BH', d:18, w:'einwarpen', a2:'X1'},
       {t:'alleZerstoert', a:'AS', wenn:{t:'da', a:'AS'}, d:3, w:'einwarpen', a2:'X2'},
       {t:'alleZerstoert', a:'X2', wenn:{t:'da', a:'X2'}, d:3, w:'einwarpen', a2:'X3'},
       {t:'da', a:'BH', w:'nebenziel', a2:'Destroy all remaining fighters', kurz:'Fighters', zu:'BH+AS', soll:8, zaehl:'abschuss'},
       {t:'alleZerstoert', a:'BH+AS', wenn:{t:'da', a:'AS'}, w:'nebenEnde', a2:'The fighters are down', fuer:'Fighters'},
       {t:'da', a:'P1', d:3, w:'einwarpen', a2:'KA'},
       {t:'da', a:'P1', d:7, w:'einwarpen', a2:'F1'},
       {t:'da', a:'P1', d:7, w:'einwarpen', a2:'F2'},
       {t:'da', a:'P1', d:7, w:'einwarpen', a2:'F3'},
       {t:'da', a:'F1+F2+F3', d:4, w:'einwarpen', a2:'KH'},
       // F216: the Shivan waves no longer leave when the Pinnacle comes - the transports
       // are to be covered until they are inside her; Rama still stays away once she is there
       // F216 (Silvio 18.12.2026: "viel besser, wenn die nach und nach an der Pinnacle andocken
       // und man sie solange beschuetzen muss"): 3 s after the Pinnacle the transports fly into
       // her hangar one after another, the nearest first, while the last fighters come
       {t:'da', a:'P1', d:2, w:'landen', a2:'S2+O2>P1'},
       {t:'da', a:'P1', d:3, w:'landen', a2:'I1+O1>P1'},
       {t:'da', a:'P1', d:4, w:'landen', a2:'S1+I2>P1'},
       {t:'da', a:'P1', d:5, w:'landen', a2:'S3+I3>P1'},
       {t:'alleZerstoert', a:'I1+I2+I3+S1+S2+S3+O1+O2', wenn:{t:'da', a:'P1'}, d:1, w:'befehl', wa:'F1+F2+F3+N1', bef:{t:'depart'}},
       {t:'alleZerstoert', a:'O1+O2', wenn:{t:'da', a:'P1'}, w:'befehl', wa:'WE', bef:{t:'depart'}},
       // the result: Iota through, or lost
       {t:'alleZerstoert', a:'I1+I2+I3', w:'zielEnde', a2:'Iota is through'},
       // the end: all transports gone and the last fighters down, or the Pinnacle gone 30 s
       {t:'alleZerstoert', a:'BH+AS+X1+X2+X3+I1+I2+I3+S1+S2+S3+O1+O2', wenn:[{t:'da', a:'AS'}, {t:'da', a:'X3'}], d:3, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'P1+I1+I2+I3+S1+S2+S3+O1+O2', wenn:{t:'da', a:'P1'}, d:30, w:'abzug', a2:'', hold:true}
     ]},
  // FS1 rebuild round 3 (F215): The Big Bang (fs1/sm2-02a), factor 0.11.
  // The science cruiser Asimov and the cruiser Ravage under Scorpions and
  // Shaitans. Rama, Vishnu and Indra down: the Spomer docks at the Asimov and
  // takes the scientists off; Krishna and Bheema come after her. Lost, the
  // Stull comes instead. Silvio 17.12.2026 (question 6): below 8 % hull the
  // Asimov blows herself up 8 s later, as in the original - the one scripted
  // death he allowed. The two ships are moved apart so they do not touch.
  14:{name:'The Big Bang', era:'fs1', orig:12, mass:0.11, ship:'fiapollo', fac:'hol', o:'clear', live:30,
      start:[35.1, 251.3],
      abgleich:{namen:{W:'Alpha 2+Alpha 3', WB:'Beta', DL:'Delta', AS:'GTSC Asimov', RV:'GTC Ravage', RA:'Rama', VI:'Vishnu', IN:'Indra',
                       T1:'GTT Spomer', T2:'GTT Stull', KR:'Krishna', BH:'Bheema', XB:'-', XF:'-', XB2:'-'}},
      ziel:'Save the Asimov',
      zielKurz:'Asimov', zielZu:'AS',
      brief:{text:'The science cruiser GTSC Asimov is under attack by Shivan forces. Her '+
                  'scientists and their research can\'t be replaced. Clear the Shivans out '+
                  'so a transport can dock and take them off. If the Asimov\'s hull gives way '+
                  'her crew will self destruct her and sacrifice themselves along with the '+
                  'research to prevent it from falling into enemy hands.\n'+
                  'The GTC Ravage will provide fire support. Keep her safe.',
             ziele:['Save the Asimov', 'Save the Ravage']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:244.0, hurt:0.8, bef:{t:'guard', z:'AS+RV'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:258.0, hurt:0.8, bef:{t:'guard', z:'AS+RV'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:236.0, bef:{t:'guard', z:'AS+RV'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:266.0, bef:{t:'guard', z:'AS+RV'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:245.0, hurt:0.36, bef:{t:'guard', z:'AS+RV'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:257.0, hurt:0.45, bef:{t:'guard', z:'AS+RV'}},
       {id:'AS', c:'cr', n:1, spr:'scfaustus', noShield:true, side:'ally', x:323.6, y:228.0, hurt:0.92, bigBang:true, stay:true, noWarp:true, mark:'protect', label:'GTSC Asimov', bef:{t:'none'}},
       {id:'RV', c:'cr', n:1, spr:'crfenris', noShield:true, side:'ally', x:310.4, y:264.0, stay:true, hurt:0.57, mark:'protect', label:'GTC Ravage', bef:{t:'wp', p:[[333.3,264.0]], h:0}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:318.0, y:290.0, bef:{t:'chase', z:'RV'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:321.2, y:296.0, bef:{t:'chase', z:'RV'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:324.5, y:302.0, bef:{t:'chase', z:'RV'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:352.0, y:251.3, bef:{t:'guard', z:'IN'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:355.5, y:257.3, bef:{t:'guard', z:'IN'}},
       {id:'VI', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:359.0, y:245.3, bef:{t:'guard', z:'IN'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:355.0, y:210.0, bef:{t:'chase', z:'RV+AS'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:358.3, y:216.0, bef:{t:'chase', z:'RV+AS'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:361.6, y:204.0, bef:{t:'chase', z:'RV+AS'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:364.0, y:222.0, bef:{t:'chase', z:'RV+AS'}},
       {id:'T1', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:331.1, y:180.0, noShield:true,
        dockTo:'AS', dockHold:10, dockLabel:'EVACUATING', mark:'protect', label:'GTT Spomer'},
       {id:'T2', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:326.3, y:180.0, noShield:true,
        dockTo:'AS', dockHold:10, dockLabel:'EVACUATING', mark:'protect', label:'GTT Stull'},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:253.0, y:251.3, bef:{t:'guard', z:'BH'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:255.5, y:257.3, bef:{t:'guard', z:'BH'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:258.0, y:245.3, bef:{t:'guard', z:'BH'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:244.0, y:251.3, bef:{t:'chase', z:'T1+T2+AS+RV'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:247.0, y:259.3, bef:{t:'chase', z:'T1+T2+AS+RV'}},
       // Silvio 17.12.2026 (card): more attackers near the Asimov - an idle player gets a partial success at best
       {id:'XB', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'AS', atBack:40, bef:{t:'chase', z:'AS'}},
       {id:'XB', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'AS', atBack:40, bef:{t:'chase', z:'AS'}},
       {id:'XB', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'AS', atBack:40, bef:{t:'chase', z:'AS'}},
       {id:'XF', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'AS', atBack:-40, bef:{t:'chase', z:'player+W+WB+DL'}},
       {id:'XF', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'AS', atBack:-40, bef:{t:'chase', z:'player+W+WB+DL'}},
       {id:'XF', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'AS', atBack:-40, bef:{t:'chase', z:'player+W+WB+DL'}},
       {id:'XF', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, at:'AS', atBack:-40, bef:{t:'chase', z:'player+W+WB+DL'}},
       {id:'XB2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'AS', atBack:40, bef:{t:'chase', z:'T1+T2+AS'}},
       {id:'XB2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, at:'AS', atBack:40, bef:{t:'chase', z:'T1+T2+AS'}}
     ], ev:[
       {t:'sek', a:4, w:'einwarpen', a2:'WB'},
       {t:'sek', a:8, w:'einwarpen', a2:'VI'},
       {t:'sek', a:16, w:'einwarpen', a2:'XB'},
       {t:'sek', a:18, w:'einwarpen', a2:'XF'},
       {t:'da', a:'T1', d:2, w:'einwarpen', a2:'XB2'},
       {t:'da', a:'T2', d:2, w:'einwarpen', a2:'XB2'},
       {t:'sek', a:1, w:'nebenziel', a2:'Save the Ravage', kurz:'Ravage', zu:'RV'},
       {t:'vernichtet', a:'RV', w:'nebenFail', a2:'GTC Ravage destroyed', fuer:'Ravage'},
       // the self destruct (Silvio, question 6): below 8 %, 8 s later
       {t:'rumpfUnter', a:'AS', b:8, d:8, w:'zerstoeren', a2:'AS'},
       {t:'vernichtet', a:'AS', solange:{t:'gemerkt', a:'evac'}, w:'zielverfehlt', a2:'The scientists are dead'},
       // the scientists already off when she goes (as M5: Plato lost, crew away)
       {t:'vernichtet', a:'AS', wenn:{t:'gemerkt', a:'evac'}, w:'zielteil', a2:'The Asimov is lost - her scientists got away'},
       // Rama, Vishnu and Indra down: the Spomer 5 s (original 15) later; Krishna 4 s (original 10) after her, Bheema 2 s after Krishna
       {t:'alleZerstoert', a:'RA+VI+IN', wenn:{t:'da', a:'VI'}, d:5, solange:{t:'vernichtet', a:'AS'}, w:'einwarpen', a2:'T1'},
       {t:'da', a:'T1', d:4, w:'einwarpen', a2:'KR'},
       {t:'da', a:'KR', d:2, w:'einwarpen', a2:'BH'},
       // the Stull 5 s (original 15) after the Spomer is lost before she is done
       {t:'vernichtet', a:'T1', d:5, solange:[{t:'gemerkt', a:'evac'}, {t:'vernichtet', a:'AS'}], w:'einwarpen', a2:'T2'},
       {t:'angedockt', a:'T1', w:'merken', a2:'evac'},
       {t:'angedockt', a:'T2', w:'merken', a2:'evac'},
       {t:'vernichtet', a:'T1+T2', solange:{t:'gemerkt', a:'evac'}, w:'zielverfehlt', a2:'Spomer and Stull destroyed'},
       // the Asimov lost: the Ravage pulls out
       {t:'vernichtet', a:'AS', d:5, w:'befehl', wa:'RV', bef:{t:'depart'}},
       // the end: the scientists off and every Shivan down
       {t:'alleZerstoert', a:'RA+VI+IN+KR+BH+XB+XF+XB2', wenn:[{t:'gemerkt', a:'evac'}, {t:'da', a:'BH'}, {t:'da', a:'XB2'}], solange:{t:'vernichtet', a:'AS'}, w:'zielerfuellt', a2:'The scientists are safe'},
       {t:'alleZerstoert', a:'RA+VI+IN+KR+BH+XB+XF+XB2', wenn:[{t:'gemerkt', a:'evac'}, {t:'da', a:'BH'}, {t:'da', a:'XB2'}], solange:{t:'vernichtet', a:'RV'}, w:'nebenOk', a2:'The Ravage held', fuer:'Ravage'},
       {t:'alleZerstoert', a:'RA+VI+IN+KR+BH+XB+XF+XB2', wenn:[{t:'gemerkt', a:'evac'}, {t:'da', a:'BH'}, {t:'da', a:'XB2'}], d:3, w:'abzug', a2:'', hold:true},
       // ... or the Asimov is gone (or both transports) and no Shivan is left, or the Ravage is gone too
       {t:'alleZerstoert', a:'RA+VI+IN+KR+BH+XB+XF+XB2', wenn:{t:'vernichtet', a:'AS'}, d:3, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'RV', wenn:{t:'vernichtet', a:'AS'}, d:3, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'RA+VI+IN+KR+BH+XB+XF+XB2', wenn:[{t:'vernichtet', a:'T1'}, {t:'vernichtet', a:'T2'}], d:3, w:'abzug', a2:'', hold:true}
     ]},
  // FS1 rebuild round 3 (F215): La Ruota della Fortuna (fs1/sm2-03a), factor 0.31.
  // Alpha comes for a Hammer of Light outpost, but the Shivans are already
  // fighting it. Asura down: Vishnu; Vishnu down: Krishna and the Galatea (the
  // home ship); after her Arjuna and the cruisers Lilith and Cain, Rama once the
  // Lilith is hit. Buttons as in the original (Silvio 17.12.2026, question 7):
  // Shivans and Galatea, none for the outpost. The Karnak's debris stays as
  // scenery (Silvio 17.12.2026, not in the original).
  15:{name:'La Ruota della Fortuna', era:'fs1', orig:13, mass:0.31, feud:true, ship:'fiapollo', fac:'hol', o:'clear', live:30,
      start:[74.7, 234.4],
      wreck3d:{key:'inkarnak', n:5},
      abgleich:{gewollt:{'pruefung:befehl:12':'Silvio 18.12.2026: Schutzmassnahme bleibt, auch wenn sie nie ausloest'}, namen:{W:'Alpha 2+Alpha 3+Alpha 4', WB:'Beta', WG:'Gamma', MA:'Maltusa', LE:'Leo 1', AR:'Aries 3', SN:'Sentry 1+Sentry 2+Sentry 3+Sentry 4',
                       DU:'Durga', IN:'Indra', AU:'Asura', VS:'Vishnu', GA:'GTD Galatea', KR:'Krishna', AJ:'Arjuna', AJ2:'-',
                       LI:'Hellions 1', CA:'Hellions 2', RA:'Rama', DE:'Delta'}},
      ziel:'Eliminate the Shivan presence',
      zielKurz:'Shivans', zielZu:'DU+IN+AU+VS+KR+AJ+AJ2+LI+CA+RA', zielSoll:27, zielZaehl:'abschuss',
      brief:{text:'A small Hammer of Light base of operations has been detected in the Antares '+
                  'system. Destroy all Hammer of Light ships.',
             ziele:['Eliminate the Shivan presence', 'Save the Galatea\'s hull']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:239.0, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:247.4, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', y:251.7, bef:{t:'none'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:222.3, bef:{t:'guard', z:'WG'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', y:230.0, bef:{t:'guard', z:'WG'}},
       {id:'WG', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', y:209.2, bef:{t:'none'}},
       {id:'WG', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', y:223.0, bef:{t:'none'}},
       {id:'MA', c:'cr', n:1, spr:'craten', noShield:true, x:572.6, y:240.5, noWarp:true, label:'PVC Maltusa', bef:{t:'stay'}},
       {id:'LE', c:'bo', n:1, size:1, spr:'boosiris', x:457.9, y:290.2, bef:{t:'none'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', x:485.0, y:280.6, bef:{t:'none'}},
       {id:'SN', c:'sg', n:1, spr:'sgankh', noShield:true, x:525.8, y:301.9},
       {id:'SN', c:'sg', n:1, spr:'sgankh', noShield:true, x:500.5, y:309.8},
       {id:'SN', c:'sg', n:1, spr:'sgankh', noShield:true, x:473.9, y:196.0},
       {id:'SN', c:'sg', n:1, spr:'sgankh', noShield:true, x:448.4, y:203.0},
       {id:'DU', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:447.0, y:297.3, hurt:0.98, bef:{t:'none'}},
       {id:'DU', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:448.2, y:290.3, hurt:0.98, bef:{t:'none'}},
       {id:'DU', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:422.3, y:231.6, hurt:0.98, bef:{t:'none'}},
       {id:'DU', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', x:437.0, y:263.3, hurt:0.98, bef:{t:'none'}},
       {id:'IN', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', x:420.6, y:237.2, hurt:0.75, bef:{t:'none'}},
       {id:'IN', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', x:478.5, y:282.5, hurt:0.75, bef:{t:'none'}},
       {id:'AU', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:521.8, y:251.1, hurt:0.75, bef:{t:'none'}},
       {id:'AU', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', x:516.8, y:233.9, hurt:0.75, bef:{t:'none'}},
       {id:'AU', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', x:549.9, y:275.0, hurt:0.50, bef:{t:'none'}},
       {id:'AU', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', x:540.8, y:212.0, hurt:0.50, bef:{t:'none'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:51.5, y:264.3, bef:{t:'chase', z:'WB'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:60.8, y:262.6, bef:{t:'chase', z:'WB'}},
       {id:'GA', c:'de', n:1, spr:'deorionright', noShield:true, side:'ally', wait:true, warpIn:true, x:272.2, y:301.7, home:true, stay:true, mark:'protect', label:'GTD Galatea', bef:{t:'stay'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:390.2, y:262.0, bef:{t:'chase', z:'WG'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:364.8, y:262.0, bef:{t:'chase', z:'WG'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:384.7, y:262.0, bef:{t:'chase', z:'WG'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:429.6, y:265.3, bef:{t:'none'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:413.3, y:265.3, bef:{t:'none'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:452.6, y:265.3, bef:{t:'none'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:429.6, y:265.3, bef:{t:'none'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:413.3, y:265.3, bef:{t:'none'}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:452.6, y:265.3, bef:{t:'none'}},
       {id:'LI', c:'cr', n:1, spr:'crlilith', noShield:true, fac:'shivan', wait:true, warpIn:true, x:665.6, y:301.7, label:'SC Hellions 1', bef:{t:'chase', z:'GA'}},
       {id:'CA', c:'cr', n:1, spr:'crcain', noShield:true, fac:'shivan', wait:true, warpIn:true, x:764.0, y:330.0, label:'SC Hellions 2', bef:{t:'chase', z:'GA'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:406.0, y:350.0, bef:{t:'chase', z:'GA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:422.2, y:350.0, bef:{t:'chase', z:'GA'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:312.8, y:350.0, bef:{t:'chase', z:'GA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:332.1, y:350.0, bef:{t:'chase', z:'GA'}},
       {id:'DE', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, y:345.0, bef:{t:'chase', z:'CA+LI'}},
       {id:'DE', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, y:352.0, bef:{t:'chase', z:'CA+LI'}},
       {id:'DE', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:352.0, bef:{t:'chase', z:'CA+LI'}},
       {id:'DE', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', wait:true, warpIn:true, y:352.0, bef:{t:'chase', z:'CA+LI'}},
     ], ev:[
       // Asura down: Vishnu 4 s later at the player; Vishnu down: Krishna 3 s and the Galatea 7 s later
       {t:'alleZerstoert', a:'AU', d:4, w:'einwarpen', a2:'VS'},
       {t:'alleZerstoert', a:'VS', wenn:{t:'da', a:'VS'}, d:3, w:'einwarpen', a2:'KR'},
       {t:'alleZerstoert', a:'VS', wenn:{t:'da', a:'VS'}, d:7, w:'einwarpen', a2:'GA'},
       {t:'da', a:'GA', w:'nebenziel', a2:'Save the Galatea\'s hull', kurz:'Galatea', zu:'GA'},
       {t:'rumpfUnter', a:'GA', b:50, w:'nebenFail', a2:'The Galatea is below half hull', fuer:'Galatea'},
       {t:'da', a:'GA', d:6, w:'einwarpen', a2:'LI'},
       {t:'da', a:'GA', d:6, w:'einwarpen', a2:'CA'},
       {t:'da', a:'GA', d:10, w:'einwarpen', a2:'AJ'},
       {t:'alleZerstoert', a:'AJ', wenn:{t:'da', a:'AJ'}, w:'einwarpen', a2:'AJ2'},
       {t:'da', a:'GA', d:36, solange:{t:'alleZerstoert', a:'LI+CA'}, w:'einwarpen', a2:'DE'},
       // the Lilith hit: Nephilims and Scorpions go for the Galatea
       {t:'rumpfUnter', a:'LI', b:90, w:'einwarpen', a2:'RA'},
       // the Galatea leaves: the Hellions, Arjuna, Krishna and Rama gone (+3 s), or her hull below 20 %
       {t:'alleZerstoert', a:'LI+CA+AJ+AJ2+KR+RA', wenn:[{t:'da', a:'AJ2'}, {t:'da', a:'LI'}], d:3, w:'befehl', wa:'GA', bef:{t:'depart'}},
       {t:'rumpfUnter', a:'GA', b:20, w:'befehl', wa:'GA', bef:{t:'depart'}},
       // the results
       {t:'alleZerstoert', a:'DU+IN+AU+VS+KR+AJ+AJ2+LI+CA+RA', wenn:[{t:'da', a:'AJ2'}, {t:'da', a:'LI'}], solange:{t:'vernichtet', a:'GA'}, w:'zielerfuellt', a2:'The Shivans are gone'},
       {t:'alleZerstoert', a:'DU+IN+AU+VS+KR+AJ+AJ2+LI+CA+RA', wenn:[{t:'da', a:'AJ2'}, {t:'da', a:'LI'}], solange:{t:'rumpfUnter', a:'GA', b:50}, w:'nebenOk', a2:'The Galatea held', fuer:'Galatea'},
       {t:'vernichtet', a:'GA', w:'zielverfehlt', a2:'The Galatea is lost'},
       // the end: the Galatea gone, either way
       {t:'alleZerstoert', a:'GA', wenn:{t:'da', a:'GA'}, w:'abzug', a2:'', hold:true}
     ]},

  // M25 "The Fall of Vasuda Prime" - the FS1 cutscene played as a mission
  // (Silvio, 20./21.11.2026). The Lucifer burns the planet with a beam
  // past her far flank while refugee ships climb out of Vasuda Prime and
  // run for the jump point; Shivan fighters hunt them down. She cannot be
  // fought: invulnerable, and her own main guns stay cold until the
  // player calls in a capital ship of his own (beamsWhenCalled).
  // neb/planet fix: this one scene needs its own sky, and the planet must
  // hold still so the bombardment always strikes the same spot.
  // The first twenty seconds carry no refugee, so the player can take the
  // scene in before he has anyone to cover (Silvio, 21.11.2026).
  23:{name:'The Fall of Vasuda Prime', era:'fs1', orig:21, ship:'fiherc', pri:['prom1','banshee'],
      fac:'hol', o:'clear', live:30,
      abgleich:{ohne:true},
      neb:'Vasuda',
      planet:{key:'VasudaPrime-03B', x:700, y:300, w:260, fix:true},
      // F149 round 5: Silvio's own words, 27.11.2026.
      ziel:'Cover the refugee ships out of Vasuda Prime',
      zielKurz:'Refugees', zielZu:'T1+T2+T3', zielSoll:14, zielZaehl:'gerettet',
      brief:{text:'The Lucifer has taken position in orbit above Vasuda Prime bombarding it '+
                  'relentlessly. Vasudans are scrambling Transports and Escape Pods to '+
                  'rescue as many as possible. Cover the refugees until they are clear.',
             ziele:['Cover the refugee ships out of Vasuda Prime']}, u:[
       {id:'LU', c:'sd', n:1, spr:'sdlucifer', fac:'shivan', invuln:true, shieldShow:true,
        x:175, y:200, still:true, noWarp:true, noHold:true,
        beamsWhenCalled:true,
        // dx/dy is the mount Silvio marked on her side view, dead on one
        // of her two beam points; px/py the spot on the planet, in shares
        // of its radius from the middle.
        bombard:{dx:0.353, dy:0.087, px:0.14, py:0.50, w:0.022},
        label:'SD Lucifer'},
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:40.0, y:280.0, bef:{t:'guard', z:'T1+T2+T3'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:36.0, y:292.0, bef:{t:'guard', z:'T1+T2+T3'}},
       // Three lifts out of the atmosphere. cross below zero: they come in
       // at the right edge, out of the planet's quarter, and run left.
       {id:'T1', mark:'protect', c:'tr', n:1, spr:'trisis',  side:'ally', noShield:true, warpIn:true, t:5, x:248, y:150, cross:-0.12, label:'PVT Isis'},
       {id:'T1', mark:'protect', c:'tr', n:1, spr:'trisis',  side:'ally', noShield:true, warpIn:true, t:9, x:252, y:250, cross:-0.12, label:'PVT Anhur'},
       {id:'T1', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', noShield:true, warpIn:true, t:13, x:246, y:330, cross:-0.12, label:'PVF Satis'},
       {id:'T1', mark:'protect', c:'ep', n:1, spr:'epra',    side:'ally', noShield:true, warpIn:true, t:17, x:256, y:195, cross:-0.18, label:'Escape pod 1'},
       {id:'T1', mark:'protect', c:'tr', n:1, spr:'trisis',  side:'ally', noShield:true, warpIn:true, t:21, x:250, y:290, cross:-0.12, label:'PVT Nekhbet'},
       {id:'T2', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', noShield:true, warpIn:true, t:29, x:262, y:165, cross:-0.12, label:'PVF Nekhen'},
       {id:'T2', mark:'protect', c:'tr', n:1, spr:'trisis',  side:'ally', noShield:true, warpIn:true, t:33, x:258, y:310, cross:-0.12, label:'PVT Sokar'},
       {id:'T2', mark:'protect', c:'ep', n:1, spr:'epra',    side:'ally', noShield:true, warpIn:true, t:37, x:266, y:225, cross:-0.18, label:'Escape pod 2'},
       {id:'T2', mark:'protect', c:'tr', n:1, spr:'trisis',  side:'ally', noShield:true, warpIn:true, t:41, x:260, y:345, cross:-0.12, label:'PVT Khonsu'},
       {id:'T2', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', noShield:true, warpIn:true, t:45, x:264, y:185, cross:-0.12, label:'PVF Sekhmet'},
       {id:'T3', mark:'protect', c:'tr', n:1, spr:'trisis',  side:'ally', noShield:true, warpIn:true, t:54, x:272, y:265, cross:-0.12, label:'PVT Wadjet'},
       {id:'T3', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', noShield:true, warpIn:true, t:58, x:276, y:340, cross:-0.12, label:'PVF Hathor'},
       {id:'T3', mark:'protect', c:'ep', n:1, spr:'epra',    side:'ally', noShield:true, warpIn:true, t:62, x:270, y:160, cross:-0.18, label:'Escape pod 3'},
       {id:'T3', mark:'protect', c:'ep', n:1, spr:'epra',    side:'ally', noShield:true, warpIn:true, t:66, x:274, y:300, cross:-0.18, label:'Escape pod 4'},
       // Half as many again as in the approved version: her silent guns no longer
       // cost refugees (F221), so the count saved stays where it was.
       // The hunters come in beside the convoy, so their run starts at
       // once instead of being flown in from the edge.
       {id:'S1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:7, x:300, y:206, bef:{t:'chase', z:'T1'}},
       {id:'S1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:7, x:304, y:218, bef:{t:'chase', z:'T1'}},
       {id:'S1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:7, x:286, y:218, bef:{t:'chase', z:'T1'}},
       {id:'S1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:7, x:300, y:230, bef:{t:'chase', z:'T1'}},
       {id:'S1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:7, x:304, y:242, bef:{t:'chase', z:'T1'}},
       {id:'S1', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:7, x:286, y:242, bef:{t:'chase', z:'T1'}},
       {id:'S2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:14, x:305, y:296, bef:{t:'chase', z:'T1'}},
       {id:'S2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:14, x:309, y:308, bef:{t:'chase', z:'T1'}},
       {id:'S2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:14, x:291, y:308, bef:{t:'chase', z:'T1'}},
       {id:'S2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:14, x:305, y:320, bef:{t:'chase', z:'T1'}},
       {id:'S2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:14, x:309, y:332, bef:{t:'chase', z:'T1'}},
       {id:'S2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:14, x:291, y:332, bef:{t:'chase', z:'T1'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:30, x:310, y:226, bef:{t:'chase', z:'T2'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:30, x:314, y:238, bef:{t:'chase', z:'T2'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:30, x:296, y:238, bef:{t:'chase', z:'T2'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:30, x:310, y:250, bef:{t:'chase', z:'T2'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:30, x:314, y:262, bef:{t:'chase', z:'T2'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:30, x:296, y:262, bef:{t:'chase', z:'T2'}},
       {id:'S3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:30, x:310, y:274, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:312, y:156, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:294, y:156, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:316, y:168, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:312, y:180, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:294, y:180, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:316, y:192, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:312, y:204, bef:{t:'chase', z:'T2'}},
       {id:'S4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:36, x:294, y:204, bef:{t:'chase', z:'T2'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:316, y:294, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:320, y:306, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:302, y:306, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:316, y:318, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:320, y:330, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:302, y:330, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:316, y:342, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:320, y:354, bef:{t:'chase', z:'T3'}},
       {id:'S5', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', t:55, x:302, y:354, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:318, y:234, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:322, y:246, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:304, y:246, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:318, y:258, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:322, y:270, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:304, y:270, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:318, y:282, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:322, y:294, bef:{t:'chase', z:'T3'}},
       {id:'S6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', t:61, x:304, y:294, bef:{t:'chase', z:'T3'}}
     ], ev:[
       // a lift that is gone: its hunters go for the next one
       {t:'alleZerstoert', a:'T1', w:'befehl', wa:'S1+S2', bef:{t:'chase', z:'T2+T3'}},
       {t:'alleZerstoert', a:'T2', w:'befehl', wa:'S1+S2+S3+S4', bef:{t:'chase', z:'T3'}},
       // 14 ships lift off, every one is either saved or lost - so the two
       // results cover every run between them and never both fire: four or
       // more away means at most ten lost, eleven lost means at most three
       // away. 'gerettet' waits until nobody is still under way.
       {t:'gerettet', a:4,  w:'zielerfuellt', a2:'Refugees escaped Vasuda Prime'},
       {t:'verloren', a:11, w:'zielverfehlt', a2:'Vasuda Prime burned with them'},
       // The end hangs on the lifts, not on the Lucifer - she never dies
       // and never leaves. Every lift is seen before this can hold, so it
       // cannot fire in a gap between two of them.
       {t:'alleZerstoert', a:'T1+T2+T3', w:'nachschub', a2:'aus'},
       {t:'alleZerstoert', a:'T1+T2+T3', d:6, w:'abzug', a2:'', hold:true}
     ]},

  // FS1 rebuild round 4 (F219): Where Eagles Dare (fs1/sm2-04a), factor 0.12.
  // A Hammer of Light depot: three Ankh sentry guns, Seths, three containers.
  // Four transports and freighters (Gemini) wait there and run for the Vasuda
  // node once one of us comes near. Gemini gone: Anubis (Aries), then three
  // Hammer of Light freighters (Taurus) for the containers, and our own
  // freighters (Kappa, with Iota) for the same containers. Buttons as in the
  // original goals (Silvio 19.12.2026, as for Aftermath).
  16:{name:'Where Eagles Dare', era:'fs1', orig:14, mass:0.12, ship:'fivalyrie', fac:'hol', o:'clear', live:30,
      start:[47.4, 256.2],
      nodes:[{id:'VA', x:718.4, y:252.7, label:'Vasuda Prime Jump Node'}],
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 19.12.2026: Spieler muss taetig werden (wie M7)'}, namen:{W:'Alpha 2+Alpha 3', WB:'Beta', G1:'Gemini 1', G2:'Gemini 2', G3:'Gemini 3', G4:'Gemini 4',
                       C5:'C-05B', C1:'C-01B', C2:'C-02A', C3:'C-03A', VG:'Virgo', CN:'Cancer', AN:'PVSG Ankh 01+PVSG Ankh 02+PVSG Ankh 03',
                       AR:'Aries', T1:'Taurus 1', T2:'Taurus 2', T3:'Taurus 3', IO:'Iota', K1:'Kappa 1', K2:'Kappa 2', K3:'Kappa 3'}},
      ziel:'Clear the area of all hostile ships',
      zielKurz:'Hostiles', zielZu:'VG+CN+AN', zielSoll:8, zielZaehl:'abschuss',
      brief:{text:'We\'ve located a Hammer of Light supply depot. Transports and freighters '+
                  'are loading there and must not get away. Clear the area of all hostile ships. '+
                  'More Hammer of Light freighters are expected to come for the cargo and have to be stopped.',
             ziele:['Clear the area of all hostile ships', 'Destroy the Gemini transports', 'Secure the area']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:41.3, y:245.6, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:42.2, y:265.4, bef:{t:'none'}},
       // two more wingmen than the original, three Virgo, two Cancer and four Aries instead of 4/3/6 (F220: nobody survived it)
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:36.0, y:227.0, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:36.0, y:305.0, bef:{t:'none'}},
       {id:'WB', c:'bo', n:1, size:1, spr:'boathena', side:'ally', x:35.1, y:274.2, bef:{t:'chase', z:'G1+G2+G3+G4'}},
       {id:'WB', c:'bo', n:1, size:1, spr:'boathena', side:'ally', x:30.7, y:283.0, bef:{t:'chase', z:'G1+G2+G3+G4'}},
       {id:'WB', c:'bo', n:1, size:1, spr:'boathena', side:'ally', x:39.5, y:291.7, bef:{t:'chase', z:'G1+G2+G3+G4'}},
       {id:'G1', c:'tr', n:1, spr:'trisis', noShield:true, mark:'destroy', x:166.9, y:232.5, label:'PVT Gemini 1', bef:{t:'stay'}},
       {id:'G2', c:'fr', n:1, spr:'frsatis', noShield:true, mark:'destroy', x:175.6, y:252.7, label:'PVFr Gemini 2', bef:{t:'stay'}},
       {id:'G3', c:'fr', n:1, spr:'frmaat', noShield:true, mark:'destroy', x:177.8, y:280.8, label:'PVFr Gemini 3', bef:{t:'stay'}},
       {id:'C5', c:'fc', n:1, spr:'fcvac4', noShield:true, ride:'G3', slot:0},
       {id:'G4', c:'tr', n:1, spr:'trisis', noShield:true, mark:'destroy', x:158.1, y:261.0, label:'PVT Gemini 4', bef:{t:'stay'}},
       {id:'C1', c:'fc', n:1, spr:'fcvac4', noShield:true, noWarp:true, x:188.8, y:225.9},
       {id:'C2', c:'fc', n:1, spr:'fcvc3', noShield:true, noWarp:true, x:199.8, y:252.2},
       {id:'C3', c:'fc', n:1, spr:'fcvc3', noShield:true, noWarp:true, x:199.8, y:278.6},
       {id:'VG', c:'fi', n:1, size:1, spr:'fiseth', x:192.3, y:243.4, bef:{t:'wp', p:[[185.3,252.7],[170.8,257.9],[170.4,269.8],[185.3,278.6],[199.8,250.9],[201.5,234.7]], loop:true}},
       {id:'VG', c:'fi', n:1, size:1, spr:'fiseth', x:195.4, y:254.4, bef:{t:'wp', p:[[185.3,252.7],[170.8,257.9],[170.4,269.8],[185.3,278.6],[199.8,250.9],[201.5,234.7]], loop:true}},
       {id:'VG', c:'fi', n:1, size:1, spr:'fiseth', x:192.3, y:265.4, bef:{t:'wp', p:[[185.3,252.7],[170.8,257.9],[170.4,269.8],[185.3,278.6],[199.8,250.9],[201.5,234.7]], loop:true}},
       {id:'AN', c:'sg', n:1, spr:'sgankh', noShield:true, x:171.2, y:239.5},
       {id:'AN', c:'sg', n:1, spr:'sgankh', noShield:true, x:201.1, y:266.3},
       {id:'AN', c:'sg', n:1, spr:'sgankh', noShield:true, x:716.2, y:234.7},
       {id:'CN', c:'fi', n:1, size:1, spr:'fiseth', wait:true, at:'G2', atBack:-30, bef:{t:'guard', z:'G1+G2+G3+G4'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fiseth', wait:true, at:'G2', atBack:-30, bef:{t:'guard', z:'G1+G2+G3+G4'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:727.1, y:234.7, bef:{t:'guard', z:'T1+T2+T3'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:727.1, y:243.4, bef:{t:'guard', z:'T1+T2+T3'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:727.1, y:252.2, bef:{t:'guard', z:'T1+T2+T3'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:727.1, y:261.0, bef:{t:'guard', z:'T1+T2+T3'}},
       {id:'T1', c:'fr', n:1, spr:'frmaat', noShield:true, wait:true, warpIn:true, mark:'destroy', x:732.4, y:225.9, dockTo:'C2', escape:0.25, escWarp:true, label:'PVFr Taurus 1'},
       {id:'T2', c:'fr', n:1, spr:'frsatis', noShield:true, wait:true, warpIn:true, mark:'destroy', x:730.7, y:252.7, dockTo:'C1', escape:0.25, escWarp:true, label:'PVFr Taurus 2'},
       {id:'T3', c:'fr', n:1, spr:'frmaat', noShield:true, wait:true, warpIn:true, mark:'destroy', x:734.6, y:279.4, dockTo:'C3', escape:0.25, escWarp:true, label:'PVFr Taurus 3'},
       {id:'IO', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, warpIn:true, x:262.0, y:238.0, bef:{t:'guard', z:'K1+K2+K3'}},
       {id:'K1', c:'fr', n:1, spr:'frposeidon', side:'ally', wait:true, warpIn:true, noShield:true, x:250.0, y:252.2,
        dockTo:'C2', dockHold:4, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTFr Kappa 1'},
       {id:'K2', c:'fr', n:1, spr:'frchronos', side:'ally', wait:true, warpIn:true, noShield:true, x:240.0, y:225.9,
        dockTo:'C1', dockHold:4, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTFr Kappa 2'},
       {id:'K3', c:'fr', n:1, spr:'frposeidon', side:'ally', wait:true, warpIn:true, noShield:true, x:250.0, y:278.6,
        dockTo:'C3', dockHold:4, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTFr Kappa 3'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Gemini transports', kurz:'Gemini', zu:'G1+G2+G3+G4', soll:4, zaehl:'vernichtet'},
       // one of us 117 m (original 1000) from the depot: Virgo guards the Gemini, the Gemini run for the node
       {t:'allyNahe', a:'C1', b:60, w:'merken', a2:'seen'},
       {t:'beschossen', a:'G1+G2+G3+G4+VG+AN', w:'merken', a2:'seen'},
       {t:'gemerkt', a:'seen', w:'befehl', wa:'VG', bef:{t:'guard', z:'G1+G2+G3+G4'}},
       {t:'gemerkt', a:'seen', w:'befehl', wa:'G1+G2+G3+G4', bef:{t:'depart', node:'VA'}},
       {t:'alleZerstoert', a:'VG', w:'einwarpen', a2:'CN'},
       {t:'alleZerstoert', a:'G1+G2+G3+G4', w:'nebenEnde', a2:'', fuer:'Gemini'},
       // F220: the waves no longer pile up - Cancer once Virgo is down, Aries and Iota once the depot's guard is down too.
       // Gemini gone: Aries 5 s (original 20) later, Taurus 3 s after them. F222 (Silvio, 22.12.2026): Iota and the
       // Kappa only once every hostile is gone, right at the depot - at the node they shot the Taurus down at once
       {t:'alleZerstoert', a:'G1+G2+G3+G4+VG+CN', d:5, w:'einwarpen', a2:'AR'},
       {t:'da', a:'AR', d:3, w:'einwarpen', a2:'T1'},
       {t:'da', a:'AR', d:3, w:'einwarpen', a2:'T2'},
       {t:'da', a:'AR', d:3, w:'einwarpen', a2:'T3'},
       {t:'alleZerstoert', a:'VG+CN+AN+AR+T1+T2+T3', wenn:[{t:'da', a:'CN'}, {t:'da', a:'T1'}], d:1, w:'einwarpen', a2:'IO', hold:true},
       {t:'alleZerstoert', a:'VG+CN+AN+AR+T1+T2+T3', wenn:[{t:'da', a:'CN'}, {t:'da', a:'T1'}], d:1, w:'einwarpen', a2:'K1', hold:true},
       {t:'alleZerstoert', a:'VG+CN+AN+AR+T1+T2+T3', wenn:[{t:'da', a:'CN'}, {t:'da', a:'T1'}], d:1, w:'einwarpen', a2:'K2', hold:true},
       {t:'alleZerstoert', a:'VG+CN+AN+AR+T1+T2+T3', wenn:[{t:'da', a:'CN'}, {t:'da', a:'T1'}], d:1, w:'einwarpen', a2:'K3', hold:true},
       {t:'da', a:'T1', w:'befehl', wa:'WB', bef:{t:'chase', z:'T1+T2+T3'}},
       {t:'da', a:'AR', w:'ziel', a2:'Secure the area', kurz:'Secure area', zu:'AR+T1+T2+T3', soll:7, zaehl:'abschuss'},
       // the results
       {t:'alleZerstoert', a:'VG+CN+AN', wenn:[{t:'da', a:'CN'}, {t:'alleZerstoert', a:'G1+G2+G3+G4'}], w:'zielerfuellt', a2:'The depot is clear'},
       {t:'alleZerstoert', a:'AR+T1+T2+T3', wenn:{t:'da', a:'T1'}, w:'zielEnde', a2:'The area is secure'},
       // the end: the Kappa are out with the cargo
       {t:'alleZerstoert', a:'K1+K2+K3', wenn:{t:'da', a:'K3'}, d:1, w:'abzug', a2:'', hold:true}
     ]},

  // Exodus (fs1/sm3-01a), rebuilt for round 5 (F221), factor 0.232. Convoys
  // between three nodes, part after part as in the original. The Sirius node
  // stands above the line, as far off it as in the original (Silvio, 19.12.2026).
  // Two to three times the original's Shivans: with its numbers the wingmen
  // alone brought every ship through without the player firing a shot.
  24:{name:'Exodus', era:'fs1', orig:22, mass:0.232, ship:'fiherc', fac:'hol', o:'clear', live:30,
      start:[93.1, 344.4],
      nodes:[{id:'VA', x:591.0, y:423.5, label:'Vasuda Jump Node'},
             {id:'SI', x:350.0, y:85.4, label:'Sirius Jump Node'},
             {id:'AL', x:153.2, y:423.5, label:'Aldebaran Jump Node'}],
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 22.12.2026: Spieler muss taetig werden (wie M19, M21)'}, namen:{W:'Alpha 2+Alpha 3+Alpha 4', DL:'Delta', EP:'Epsilon', IN:'Indra', KL:'Kali', KL2:'Kali#2', RH:'Rho', AS:'Asura',
                       PI:'Pi 1+Pi 2+Pi 4', PI3:'Pi 3', MU:'Mu', AJ:'Arjuna', KR:'Krishna', KR2:'Krishna#2', KR3:'Krishna#3', BH:'Bheema',
                       BH2:'Bheema#2', BH3:'Bheema#3', OM:'Omicron', CA:'Cain', AB:'Abel', VS:'Vishnu 1', ME:'Mecross', IO:'Iota',
                       RA:'Rama 1+Rama 2+Rama 3+Rama 4+Rama 5', ZE:'Zeta', CK5:'VC 3 16', CK6:'VAC 4 17', CK2:'VAC 4 61', CK3:'VAC 4 60',
                       CTH1:'Cargo 1', CTH2:'Cargo 2', CTH3:'Cargo 3', K1:'Kappa 1', K2:'Kappa 2', K3:'Kappa 3', K4:'Kappa 4', K5:'Kappa 5',
                       K6:'Kappa 6', K9:'Kappa 9', K10:'Kappa 10', K11:'Kappa 11', TH1:'Theta 1', TH2:'Theta 2', TH3:'Theta 3', PH1:'Phi 1',
                       PH2:'Phi 2', PH3:'Phi 3', PH4:'Phi 4', PH5:'Phi 5', PH6:'Phi 6', PH7:'Phi 7'}},
      ziel:'Protect the convoy', zielKurz:'Convoy', zielZu:'K4+K5+K6+K9+K10+K11+K1+K2+K3+TH1+TH2+TH3', zielSoll:12, zielZaehl:'durch',
      brief:{text:'Vasuda Prime has fallen and only a few ships made it out in one piece. '+
                  'Those who made it are being hunted by the Shivans ever since and it\'s our '+
                  'job to keep them safe.\n'+
                  'We\'re sending you to Alpha Centauri where refugee convoys will arrive from '+
                  'Vasuda and either head off to Aldebaran or to Sirius. Protect these few '+
                  'survivors at all costs.',
             ziele:['Protect the convoy']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:94.0, y:333.4, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:84.3, y:355.4, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:80.8, y:329.1, bef:{t:'none'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:48.7, y:337.8, bef:{t:'none'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:35.1, y:351.0, bef:{t:'none'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:88.3, y:333.4, bef:{t:'none'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:79.0, y:344.4, bef:{t:'none'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:88.7, y:355.4, bef:{t:'none'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:74.6, y:366.4, bef:{t:'none'}},
       // first convoy, in the field from the start: one for the Aldebaran node, two with cargo for the Sirius node
       {id:'K4', c:'fr', n:1, spr:'frsatis', side:'ally', x:584.4, y:392.7, noShield:true, mark:'protect', label:'PVFr Kappa 4', bef:{t:'depart', node:'AL'}},
       {id:'K5', c:'fr', n:1, spr:'frbast', side:'ally', x:602.0, y:423.5, noShield:true, mark:'protect', label:'PVFr Kappa 5', bef:{t:'depart', node:'SI'}},
       {id:'CK5', c:'fc', n:1, spr:'fcvc3', side:'ally', x:602.0, y:423.5, noShield:true, ride:'K5'},
       {id:'K6', c:'fr', n:1, spr:'frmaat', side:'ally', x:613.0, y:456.4, noShield:true, mark:'protect', label:'PVFr Kappa 6', bef:{t:'depart', node:'SI'}},
       {id:'CK6', c:'fc', n:1, spr:'fcvac4', side:'ally', x:613.0, y:456.4, noShield:true, ride:'K6'},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:401.8, y:414.7, bef:{t:'chase', z:'K4'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:410.8, y:439.7, bef:{t:'chase', z:'K4'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:392.8, y:439.7, bef:{t:'chase', z:'K4'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:403.1, y:432.2, bef:{t:'chase', z:'K4'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:412.1, y:407.2, bef:{t:'chase', z:'K4'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:394.1, y:457.2, bef:{t:'chase', z:'K4'}},
       {id:'KL', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:628.8, y:397.1, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:637.8, y:422.1, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:619.8, y:372.1, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:626.2, y:441.0, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:635.2, y:466.0, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:617.2, y:466.0, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:628.8, y:397.1, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:637.8, y:372.1, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:619.8, y:422.1, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:626.2, y:441.0, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:635.2, y:466.0, bef:{t:'chase', z:'K5+K6'}},
       {id:'KL2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:617.2, y:416.0, bef:{t:'chase', z:'K5+K6'}},
       // the battered Vasudan fighters, each with the hull she has in the original
       {id:'PH1', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, x:693.3, y:397.1, hurt:0.93, label:'Phi 1', bef:{t:'depart', node:'SI'}},
       {id:'PH2', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, x:689.8, y:414.7, hurt:0.63, label:'Phi 2', bef:{t:'depart', node:'SI'}},
       {id:'PH3', c:'fi', n:1, size:1, spr:'fiseth', side:'ally', wait:true, warpIn:true, x:693.8, y:432.2, hurt:0.09, label:'Phi 3', bef:{t:'depart', node:'SI'}},
       {id:'PH4', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:683.7, y:449.8, hurt:0.63, label:'Phi 4', bef:{t:'depart', node:'SI'}},
       {id:'PH5', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:686.3, y:405.9, hurt:0.36, label:'Phi 5', bef:{t:'depart', node:'SI'}},
       {id:'PH6', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:676.7, y:423.5, hurt:0.12, label:'Phi 6', bef:{t:'depart', node:'SI'}},
       {id:'PH7', c:'fi', n:1, size:1, spr:'fiseth', side:'ally', wait:true, warpIn:true, x:679.3, y:441.0, hurt:0.83, label:'Phi 7', bef:{t:'depart', node:'SI'}},
       {id:'K9', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, x:581.8, y:392.7, noShield:true, mark:'protect', label:'PVFr Kappa 9', bef:{t:'depart', node:'AL'}},
       {id:'K10', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, x:587.1, y:454.2, noShield:true, mark:'protect', label:'PVFr Kappa 10', bef:{t:'depart', node:'AL'}},
       {id:'K11', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, x:577.0, y:423.5, noShield:true, mark:'protect', label:'PVFr Kappa 11', bef:{t:'depart', node:'AL'}},
       {id:'RH', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, x:686.3, y:414.7, hurt:0.76, bef:{t:'guard', z:'K11'}},
       {id:'RH', c:'fi', n:1, size:1, spr:'fianubis', side:'ally', wait:true, warpIn:true, x:677.5, y:432.2, hurt:0.34, bef:{t:'guard', z:'K11'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:381.6, y:410.3, bef:{t:'none'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:390.6, y:435.3, bef:{t:'none'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:366.6, y:436.6, bef:{t:'none'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:357.6, y:461.6, bef:{t:'none'}},
       {id:'AS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:368.8, y:423.5, bef:{t:'none'}},
       {id:'AS', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:377.8, y:398.5, bef:{t:'none'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:292.4, y:403.7, bef:{t:'guard', z:'MU'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:289.8, y:416.9, bef:{t:'guard', z:'MU'}},
       {id:'PI3', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:290.7, y:430.1, bef:{t:'guard', z:'MU'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:284.5, y:443.2, bef:{t:'guard', z:'MU'}},
       {id:'MU', c:'tr', n:1, spr:'trisis', side:'ally', wait:true, warpIn:true, x:358.3, y:392.7, noShield:true, hurt:0.83, label:'PVT Mu', bef:{t:'depart', node:'VA'}},
       {id:'MU', c:'tr', n:1, spr:'trisis', side:'ally', wait:true, warpIn:true, x:347.8, y:423.5, noShield:true, hurt:0.77, label:'PVT Mu', bef:{t:'depart', node:'VA'}},
       {id:'MU', c:'tr', n:1, spr:'trisis', side:'ally', wait:true, warpIn:true, x:349.1, y:454.2, noShield:true, hurt:0.87, label:'PVT Mu', bef:{t:'depart', node:'VA'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:533.1, y:403.7, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:524.1, y:428.7, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:542.1, y:428.7, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:528.7, y:416.9, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:519.7, y:391.9, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:537.7, y:441.9, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:528.7, y:430.1, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:519.7, y:455.1, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:537.7, y:405.1, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:538.3, y:443.2, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:529.3, y:468.2, bef:{t:'chase', z:'MU'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:547.3, y:468.2, bef:{t:'chase', z:'MU'}},
       {id:'K1', c:'fr', n:1, spr:'frsatis', side:'ally', wait:true, warpIn:true, x:602.4, y:390.5, noShield:true, mark:'protect', label:'PVFr Kappa 1', bef:{t:'depart', node:'AL'}},
       {id:'K2', c:'fr', n:1, spr:'frmaat', side:'ally', wait:true, warpIn:true, x:595.4, y:423.5, noShield:true, mark:'protect', label:'PVFr Kappa 2', bef:{t:'depart', node:'AL'}},
       {id:'CK2', c:'fc', n:1, spr:'fcvac4', side:'ally', wait:true, warpIn:true, x:595.4, y:423.5, noShield:true, ride:'K2'},
       {id:'K3', c:'fr', n:1, spr:'frmaat', side:'ally', wait:true, warpIn:true, x:603.8, y:458.6, noShield:true, mark:'protect', label:'PVFr Kappa 3', bef:{t:'depart', node:'AL'}},
       {id:'CK3', c:'fc', n:1, spr:'fcvac4', side:'ally', wait:true, warpIn:true, x:603.8, y:458.6, noShield:true, ride:'K3'},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:373.2, y:414.7, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:364.2, y:389.7, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:378.5, y:432.2, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:387.5, y:457.2, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:373.7, y:423.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:364.7, y:448.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:373.2, y:414.7, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:382.2, y:389.7, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:378.5, y:432.2, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:369.5, y:457.2, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:373.7, y:423.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:382.7, y:448.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:373.2, y:414.7, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:364.2, y:389.7, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:378.5, y:432.2, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:387.5, y:457.2, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:373.7, y:423.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:364.7, y:448.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'TH1', c:'fr', n:1, spr:'frposeidon', side:'ally', wait:true, warpIn:true, x:165.5, y:388.3, noShield:true, mark:'protect', label:'GTFr Theta 1', bef:{t:'depart', node:'VA'}},
       {id:'CTH1', c:'fc', n:1, spr:'fctc2', side:'ally', wait:true, warpIn:true, x:165.5, y:388.3, noShield:true, ride:'TH1'},
       {id:'TH2', c:'fr', n:1, spr:'frposeidon', side:'ally', wait:true, warpIn:true, x:148.0, y:423.5, noShield:true, mark:'protect', label:'GTFr Theta 2', bef:{t:'depart', node:'VA'}},
       {id:'CTH2', c:'fc', n:1, spr:'fctc2', side:'ally', wait:true, warpIn:true, x:148.0, y:423.5, noShield:true, ride:'TH2'},
       {id:'TH3', c:'fr', n:1, spr:'frposeidon', side:'ally', wait:true, warpIn:true, x:157.6, y:458.6, noShield:true, mark:'protect', label:'GTFr Theta 3', bef:{t:'depart', node:'VA'}},
       {id:'CTH3', c:'fc', n:1, spr:'fctc2', side:'ally', wait:true, warpIn:true, x:157.6, y:458.6, noShield:true, ride:'TH3'},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:447.4, y:412.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:456.4, y:387.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:452.3, y:423.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:443.3, y:448.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:456.2, y:434.4, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:465.2, y:459.4, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:447.4, y:412.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:438.4, y:387.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:452.3, y:423.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:461.3, y:448.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:456.2, y:434.4, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH2', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:447.2, y:459.4, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:447.4, y:412.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:456.4, y:387.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:452.3, y:423.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:443.3, y:448.5, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:456.2, y:434.4, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'BH3', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:465.2, y:459.4, bef:{t:'chase', z:'TH1+TH2+TH3'}},
       {id:'OM', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:318.3, y:416.9, bef:{t:'depart', node:'VA'}},
       {id:'OM', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, warpIn:true, x:310.4, y:430.1, bef:{t:'depart', node:'VA'}},
       {id:'CA', c:'cr', n:1, spr:'crcain', fac:'shivan', wait:true, warpIn:true, x:670.9, y:405.9, noShield:true, hurt:0.63, mark:'destroy', label:'SC Cain', bef:{t:'depart', node:'SI'}},
       {id:'AB', c:'cr', n:1, spr:'crcain', fac:'shivan', wait:true, warpIn:true, x:764.0, y:405.9, noShield:true, hurt:0.53, mark:'destroy', label:'SC Abel', bef:{t:'depart', node:'SI'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:716.6, y:397.1, bef:{t:'guard', z:'CA+AB'}},
       {id:'ME', c:'cr', n:1, spr:'craten', side:'ally', wait:true, warpIn:true, x:348.6, y:405.9, noShield:true, mark:'protect', stay:true, label:'PVC Mecross', bef:{t:'wp', p:[[439.1,405.9],[535.7,405.9]]}},
       {id:'IO', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:378.5, y:383.9, bef:{t:'guard', z:'ME'}},
       {id:'IO', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:369.7, y:436.6, bef:{t:'guard', z:'ME'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:595.9, y:383.9, hurt:0.24, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:586.9, y:358.9, hurt:0.24, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:602.9, y:397.1, hurt:1, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, x:611.9, y:422.1, hurt:1, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:604.2, y:414.7, hurt:0.69, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:595.2, y:439.7, hurt:0.69, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:613.2, y:389.7, hurt:0.69, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:609.5, y:430.1, hurt:0.93, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:600.5, y:455.1, hurt:0.93, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:597.2, y:445.4, hurt:0.84, bef:{t:'chase', z:'ME'}},
       {id:'RA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:606.2, y:470.4, hurt:0.84, bef:{t:'chase', z:'ME'}},
       {id:'ZE', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:103.6, y:397.1, bef:{t:'guard', z:'ME'}},
       {id:'ZE', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:95.7, y:410.3, bef:{t:'guard', z:'ME'}},
       {id:'ZE', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:103.6, y:423.5, bef:{t:'guard', z:'ME'}},
       {id:'ZE', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:94.4, y:436.6, bef:{t:'guard', z:'ME'}}
     ], ev:[
       {t:'sek', a:4, w:'einwarpen', a2:'IN'},
       {t:'sek', a:10, w:'einwarpen', a2:'KL'},
       {t:'alleZerstoert', a:'KL', d:1, w:'einwarpen', a2:'KL2'},
       {t:'alleZerstoert', a:'W', d:5, w:'einwarpen', a2:'EP'},
       // the parts follow in the original's order; each comes as its trigger there fires or
       // as soon as the attackers of the part before are gone, so nobody waits out a crossing
       {t:'alleZerstoert', a:'IN+KL+KL2', d:2, w:'einwarpen', a2:'PH3'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:3, w:'einwarpen', a2:'PH1'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:4, w:'einwarpen', a2:'PH2'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:4, w:'einwarpen', a2:'PH4'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:5, w:'einwarpen', a2:'PH5'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:6, w:'einwarpen', a2:'PH7'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:7, w:'einwarpen', a2:'PH6'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:2, w:'einwarpen', a2:'K9'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:4, w:'einwarpen', a2:'K11'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:6, w:'einwarpen', a2:'K10'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:2, w:'einwarpen', a2:'RH'},
       {t:'alleZerstoert', a:'IN+KL+KL2', d:4, w:'einwarpen', a2:'AS'},
       // the way back: Mu with Pi, hunted by Arjuna
       {t:'alleZerstoert', a:'AS', d:2, w:'einwarpen', a2:'PI'},
       {t:'alleZerstoert', a:'AS', d:2, w:'einwarpen', a2:'PI3'},
       {t:'alleZerstoert', a:'AS', d:2, w:'einwarpen', a2:'MU'},
       {t:'da', a:'MU', d:3, w:'einwarpen', a2:'AJ'},
       {t:'alleZerstoert', a:'MU', w:'befehl', wa:'PI+PI3', bef:{t:'depart', node:'VA'}},
       {t:'alleZerstoert', a:'AJ', d:2, w:'einwarpen', a2:'K1'},
       {t:'alleZerstoert', a:'AJ', d:2, w:'einwarpen', a2:'K2'},
       {t:'alleZerstoert', a:'AJ', d:2, w:'einwarpen', a2:'CK2'},
       {t:'alleZerstoert', a:'AJ', d:2, w:'einwarpen', a2:'K3'},
       {t:'alleZerstoert', a:'AJ', d:2, w:'einwarpen', a2:'CK3'},
       {t:'da', a:'K1', d:3, w:'einwarpen', a2:'KR'},
       {t:'alleZerstoert', a:'KR', d:1, w:'einwarpen', a2:'KR2'},
       {t:'alleZerstoert', a:'KR2', d:1, w:'einwarpen', a2:'KR3'},
       {t:'alleZerstoert', a:'KR3', d:2, w:'einwarpen', a2:'TH1'},
       {t:'alleZerstoert', a:'KR3', d:2, w:'einwarpen', a2:'CTH1'},
       {t:'alleZerstoert', a:'KR3', d:2, w:'einwarpen', a2:'TH2'},
       {t:'alleZerstoert', a:'KR3', d:2, w:'einwarpen', a2:'CTH2'},
       {t:'alleZerstoert', a:'KR3', d:2, w:'einwarpen', a2:'TH3'},
       {t:'alleZerstoert', a:'KR3', d:2, w:'einwarpen', a2:'CTH3'},
       {t:'da', a:'TH1', d:3, w:'einwarpen', a2:'BH'},
       {t:'alleZerstoert', a:'BH', d:1, w:'einwarpen', a2:'BH2'},
       {t:'alleZerstoert', a:'BH2', d:1, w:'einwarpen', a2:'BH3'},
       {t:'alleZerstoert', a:'BH3', d:2, w:'einwarpen', a2:'OM'},
       {t:'rumpfUnter', a:'PI3', b:75, w:'merken', a2:'pi3'},
       {t:'da', a:'OM', d:2, w:'einwarpen', a2:'CA'},
       {t:'da', a:'OM', d:4, w:'einwarpen', a2:'AB'},
       {t:'da', a:'AB', wenn:{t:'gemerkt', a:'pi3'}, w:'einwarpen', a2:'VS'},
       {t:'da', a:'CA', w:'nebenziel', a2:'Destroy the SC Cain', kurz:'SC Cain', zu:'CA'},
       {t:'da', a:'AB', w:'nebenziel', a2:'Destroy the SC Abel', kurz:'SC Abel', zu:'AB'},
       {t:'vernichtet', a:'CA', w:'nebenOk', a2:'The SC Cain is destroyed', fuer:'SC Cain'},
       {t:'verlaesst', a:'CA', w:'nebenFail', a2:'The SC Cain got away', fuer:'SC Cain'},
       {t:'verlaesst', a:'CA', w:'merken', a2:'got away'},
       {t:'vernichtet', a:'AB', w:'nebenOk', a2:'The SC Abel is destroyed', fuer:'SC Abel'},
       {t:'verlaesst', a:'AB', w:'nebenFail', a2:'The SC Abel got away', fuer:'SC Abel'},
       {t:'verlaesst', a:'AB', w:'merken', a2:'got away'},
       {t:'alleZerstoert', a:'K4+K5+K6+K9+K10+K11+K1+K2+K3+TH1+TH2+TH3', w:'zielEnde', a2:''},
       // both cruisers destroyed: the Mecross; one of them away: she never comes and the mission ends
       {t:'alleZerstoert', a:'CA+AB', d:2, solange:{t:'gemerkt', a:'got away'}, w:'einwarpen', a2:'ME'},
       {t:'da', a:'ME', w:'einwarpen', a2:'IO'},
       {t:'alleZerstoert', a:'CA+AB', d:3, wenn:[{t:'gemerkt', a:'got away'}, {t:'alleZerstoert', a:'K4+K5+K6+K9+K10+K11+K1+K2+K3+TH1+TH2+TH3'}], w:'abzug', a2:'', hold:true},
       {t:'da', a:'ME', w:'nebenziel', a2:'Protect the PVC Mecross', kurz:'Mecross', zu:'ME'},
       {t:'vernichtet', a:'ME', w:'nebenFail', a2:'The PVC Mecross is lost', fuer:'Mecross'},
       {t:'da', a:'ME', d:3, w:'einwarpen', a2:'RA'},
       {t:'da', a:'RA', w:'nebenziel', a2:'Secure the area until relief arrives', kurz:'Secure area', zu:'RA', col:'destroy', soll:11, zaehl:'abschuss'},
       {t:'alleZerstoert', a:'RA', d:3, w:'einwarpen', a2:'ZE'},
       {t:'da', a:'ZE', w:'nebenOk', a2:'The area is secure', fuer:'Secure area'},
       {t:'da', a:'ZE', solange:{t:'vernichtet', a:'ME'}, w:'nebenOk', a2:'The PVC Mecross is safe', fuer:'Mecross'},
       {t:'da', a:'ZE', d:3, wenn:{t:'alleZerstoert', a:'K4+K5+K6+K9+K10+K11+K1+K2+K3+TH1+TH2+TH3'}, w:'abzug', a2:'', hold:true}
     ]},

  // Last Hope (fs1/sm3-02a), rebuilt for round 5 (F221), factor 0.191. The
  // Hope waits with 36 % hull and no guns; wave after wave comes for her until
  // the Thoths take over. Phidias drones instead of the docked Isis.
  25:{name:'Last Hope', era:'fs1', orig:23, mass:0.191, ship:'fivalyrie', fac:'hol', o:'clear', live:30,
      start:[42.6, 196.0],
      nodes:[{id:'AN', x:613.4, y:223.2, label:'Antares Jump Node'}],
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 22.12.2026: Spieler muss taetig werden (wie M19, M21)'}, namen:{HO:'Hope', W:'Alpha 2+Alpha 3+Alpha 4', WB:'Beta', EP:'Epsilon', PI:'Pi', IN:'Indra', IN2:'Indra#2', AJ:'Arjuna',
                       AS:'Asura', AS2:'Asura#2', BH:'Bheema', KR:'Krishna', LI:'Lightning', TH:'Thunder', VS:'Vishnu', ME:'Mecross',
                       DU:'Durga 1+Durga 2+Durga 3', DU4:'Durga 4', KA:'Kali', KA2:'Kali#2', RA:'Rama', RA2:'Rama#2', MU:'Mu', RO:'Rho',
                       IS:'Isis Repair', BH2:'Bheema', KR2:'Krishna', IN3:'Indra', DU5:'Durga', KA3:'Kali', RA3:'Rama', BH3:'Bheema', KR3:'Krishna', KA4:'Kali', RA4:'Rama', BH4:'Bheema', KR4:'Krishna'}},
      ziel:'Protect the PVD Hope', zielKurz:'Hope', zielZu:'HO',
      brief:{text:'The PVD Hope escaped Antares, but got badly beaten and is now holding '+
                  'position awaiting urgent repairs. A Vasudan transport is sending repair '+
                  'drones to patch her up. Shivan forces are pursing her to finish her off. '+
                  'Cover the Hope and the drones until the repairs are done.',
             ziele:['Protect the PVD Hope', 'Protect the repair transport']}, u:[
       {id:'HO', c:'de', n:1, spr:'detyphon', side:'ally', x:656.0, y:310.2, noShield:true, noWarp:true, stay:true, hurt:0.36, subsDown:'weapons', mark:'protect', label:'PVD Hope', bef:{t:'stay'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:37.3, y:182.0, bef:{t:'guard', z:'HO'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:42.6, y:210.1, bef:{t:'guard', z:'HO'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:35.1, y:217.1, bef:{t:'guard', z:'HO'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:47.0, y:234.7, bef:{t:'guard', z:'HO'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:41.3, y:245.6, bef:{t:'guard', z:'HO'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:48.3, y:256.6, bef:{t:'guard', z:'HO'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:39.5, y:267.6, bef:{t:'guard', z:'HO'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:61.5, y:177.6, bef:{t:'guard', z:'HO'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:65.9, y:188.5, bef:{t:'guard', z:'HO'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:65.9, y:203.5, bef:{t:'guard', z:'HO'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:61.5, y:214.5, bef:{t:'guard', z:'HO'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, at:'HO', atSide:45, bef:{t:'none'}},
       {id:'PI', c:'fi', n:1, size:1, spr:'fihorus', side:'ally', wait:true, at:'HO', atSide:45, bef:{t:'none'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:625.7, y:186.8, bef:{t:'chase', z:'HO'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:614.7, y:200.0, bef:{t:'chase', z:'HO'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:644.6, y:195.6, bef:{t:'chase', z:'HO'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:625.7, y:186.8, bef:{t:'chase', z:'HO'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:614.7, y:200.0, bef:{t:'chase', z:'HO'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:644.6, y:195.6, bef:{t:'chase', z:'HO'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:594.5, y:212.7, bef:{t:'guard', z:'AS+AS2'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:591.0, y:225.9, bef:{t:'chase', z:'HO'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:606.0, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'AS2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:591.0, y:225.9, bef:{t:'chase', z:'HO'}},
       {id:'AS2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:606.0, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:623.1, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:631.0, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:628.8, y:228.1, bef:{t:'chase', z:'HO'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:627.9, y:199.5, bef:{t:'guard', z:'BH'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:620.0, y:234.7, bef:{t:'guard', z:'BH'}},
       {id:'LI', c:'cr', n:1, spr:'crcain', fac:'shivan', wait:true, warpIn:true, x:576.1, y:223.2, noShield:true, label:'SC Lightning', bef:{t:'chase', z:'HO'}},
       {id:'TH', c:'cr', n:1, spr:'crcain', fac:'shivan', wait:true, warpIn:true, x:764.0, y:199.1, noShield:true, label:'SC Thunder', bef:{t:'chase', z:'HO'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:732.0, y:230.3, bef:{t:'guard', z:'TH'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:736.4, y:243.4, bef:{t:'guard', z:'TH'}},
       {id:'ME', c:'cr', n:1, spr:'craten', side:'ally', wait:true, warpIn:true, x:670.1, y:182.0, noShield:true, label:'PVC Mecross', bef:{t:'chase', z:'TH'}},
       {id:'DU', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:722.3, y:223.2, bef:{t:'chase', z:'HO'}},
       {id:'DU', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:718.8, y:212.7, bef:{t:'chase', z:'HO'}},
       {id:'DU', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:715.7, y:234.7, bef:{t:'chase', z:'HO'}},
       {id:'DU4', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:718.8, y:245.6, bef:{t:'chase', z:'HO'}},
       {id:'KA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:559.9, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'KA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:544.9, y:225.9, bef:{t:'chase', z:'HO'}},
       {id:'KA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:548.4, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'KA', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:555.9, y:234.7, bef:{t:'chase', z:'HO'}},
       {id:'KA2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:559.9, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'KA2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:544.9, y:225.9, bef:{t:'chase', z:'HO'}},
       {id:'KA2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:548.4, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'KA2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:555.9, y:234.7, bef:{t:'chase', z:'HO'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:559.9, y:199.5, bef:{t:'guard', z:'KA+KA2'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:530.0, y:223.2, bef:{t:'guard', z:'KA+KA2'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:559.9, y:199.5, bef:{t:'guard', z:'KA+KA2'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:530.0, y:223.2, bef:{t:'guard', z:'KA+KA2'}},
       // F223 (Silvio, 22.12.2026: "Ruhig mehr gegnerwellen"): these come one after the other for as long as
       // the drones still work on her - none once she is repaired or the Isis is lost
       {id:'BH2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:623.1, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:631.0, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:628.8, y:228.1, bef:{t:'chase', z:'HO'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:627.9, y:199.5, bef:{t:'guard', z:'BH2'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:620.0, y:234.7, bef:{t:'guard', z:'BH2'}},
       {id:'IN3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:625.7, y:186.8, bef:{t:'chase', z:'HO'}},
       {id:'IN3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:614.7, y:200.0, bef:{t:'chase', z:'HO'}},
       {id:'IN3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:644.6, y:195.6, bef:{t:'chase', z:'HO'}},
       {id:'DU5', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:722.3, y:223.2, bef:{t:'chase', z:'HO'}},
       {id:'DU5', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:718.8, y:212.7, bef:{t:'chase', z:'HO'}},
       {id:'DU5', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', wait:true, x:715.7, y:234.7, bef:{t:'chase', z:'HO'}},
       {id:'KA3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:559.9, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'KA3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:544.9, y:225.9, bef:{t:'chase', z:'HO'}},
       {id:'KA3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:548.4, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'KA3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:555.9, y:234.7, bef:{t:'chase', z:'HO'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:559.9, y:199.5, bef:{t:'guard', z:'KA3'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:530.0, y:223.2, bef:{t:'guard', z:'KA3'}},
       {id:'BH3', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:623.1, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'BH3', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:631.0, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'BH3', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:628.8, y:228.1, bef:{t:'chase', z:'HO'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:627.9, y:199.5, bef:{t:'guard', z:'BH3'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:620.0, y:234.7, bef:{t:'guard', z:'BH3'}},
       {id:'KA4', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:559.9, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'KA4', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:544.9, y:225.9, bef:{t:'chase', z:'HO'}},
       {id:'KA4', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:548.4, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'KA4', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, x:555.9, y:234.7, bef:{t:'chase', z:'HO'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:559.9, y:199.5, bef:{t:'guard', z:'KA4'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', wait:true, x:530.0, y:223.2, bef:{t:'guard', z:'KA4'}},
       {id:'BH4', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:623.1, y:217.1, bef:{t:'chase', z:'HO'}},
       {id:'BH4', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:631.0, y:208.3, bef:{t:'chase', z:'HO'}},
       {id:'BH4', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', wait:true, x:628.8, y:228.1, bef:{t:'chase', z:'HO'}},
       {id:'KR4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:627.9, y:199.5, bef:{t:'guard', z:'BH4'}},
       {id:'KR4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:620.0, y:234.7, bef:{t:'guard', z:'BH4'}},
       {id:'MU', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:460.2, y:212.7, bef:{t:'guard', z:'HO'}},
       {id:'MU', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:463.7, y:223.2, bef:{t:'guard', z:'HO'}},
       {id:'MU', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:454.9, y:233.8, bef:{t:'guard', z:'HO'}},
       {id:'MU', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:471.2, y:244.3, bef:{t:'guard', z:'HO'}},
       {id:'RO', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:478.6, y:212.7, bef:{t:'guard', z:'HO'}},
       {id:'RO', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:486.1, y:223.2, bef:{t:'guard', z:'HO'}},
       {id:'RO', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:469.8, y:233.8, bef:{t:'guard', z:'HO'}},
       {id:'RO', c:'fi', n:1, size:1, spr:'fitoth', side:'ally', wait:true, warpIn:true, x:475.1, y:244.3, bef:{t:'guard', z:'HO'}},
       // ten Phidias drones as in the approved version (Silvio, 19.12.2026)
       {id:'IS', c:'tr', n:1, spr:'trisis', side:'ally', wait:true, warpIn:true, x:631.0, y:223.2, noShield:true, mark:'protect', still:true, repair:'HO', repPct:1.1, label:'PVT Isis'}
     ], ev:[
       {t:'sek', a:3, w:'einwarpen', a2:'IN'},
       {t:'sek', a:8, w:'einwarpen', a2:'PI'},
       {t:'alleZerstoert', a:'IN', d:1, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'IN2'},
       {t:'alleZerstoert', a:'IN+IN2', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'AJ'},
       {t:'alleZerstoert', a:'IN+IN2', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'AS'},
       {t:'alleZerstoert', a:'AS', d:1, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'AS2'},
       {t:'alleZerstoert', a:'AS+AS2', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'BH'},
       {t:'alleZerstoert', a:'AS+AS2', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'KR'},
       {t:'alleZerstoert', a:'BH+KR', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'LI'},
       {t:'alleZerstoert', a:'LI', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'TH'},
       {t:'da', a:'TH', d:1, w:'einwarpen', a2:'VS'},
       {t:'da', a:'TH', d:3, w:'einwarpen', a2:'ME'},
       {t:'alleZerstoert', a:'TH', d:5, w:'befehl', wa:'ME', bef:{t:'depart'}},
       {t:'alleZerstoert', a:'TH', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'DU'},
       {t:'da', a:'DU', wenn:{t:'alleZerstoert', a:'PI'}, w:'einwarpen', a2:'DU4'},
       {t:'alleZerstoert', a:'DU', d:2, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'KA'},
       {t:'alleZerstoert', a:'KA', d:1, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'KA2'},
       {t:'da', a:'KA', w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'RA', d:1, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'RA2'},
       // the repair transport: 120 s in, with a fast player at the latest with Durga
       {t:'sek', a:120, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'IS'},
       {t:'da', a:'DU', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'IS'},
       {t:'da', a:'IS', w:'nebenziel', a2:'Protect the PVT Isis', kurz:'PVT Isis', zu:'IS'},
       {t:'vernichtet', a:'IS', w:'nebenFail', a2:'The PVT Isis is lost', fuer:'PVT Isis'},
       {t:'repariert', a:'HO', w:'nebenOk', a2:'The repairs are done', fuer:'PVT Isis'},
       // F223: the drones' work is over, one way or the other
       {t:'repariert', a:'HO', w:'merken', a2:'fertig'},
       {t:'vernichtet', a:'IS', w:'merken', a2:'fertig'},
       {t:'reparaturGescheitert', a:'IS', w:'merken', a2:'fertig'},
       {t:'alleZerstoert', a:'KA+KA2+RA+RA2', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'BH2'},
       {t:'alleZerstoert', a:'KA+KA2+RA+RA2', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'KR2'},
       {t:'alleZerstoert', a:'BH2+KR2', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'IN3'},
       {t:'alleZerstoert', a:'BH2+KR2', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'DU5'},
       {t:'alleZerstoert', a:'IN3+DU5', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'KA3'},
       {t:'alleZerstoert', a:'IN3+DU5', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'RA3'},
       {t:'alleZerstoert', a:'KA3+RA3', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'BH3'},
       {t:'alleZerstoert', a:'KA3+RA3', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'KR3'},
       {t:'alleZerstoert', a:'BH3+KR3', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'KA4'},
       {t:'alleZerstoert', a:'BH3+KR3', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'RA4'},
       {t:'alleZerstoert', a:'KA4+RA4', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'BH4'},
       {t:'alleZerstoert', a:'KA4+RA4', d:1, solange:[{t:'vernichtet', a:'HO'}, {t:'gemerkt', a:'fertig'}], w:'einwarpen', a2:'KR4'},
       // the Vasudan guard arrives: she is safe, the end hangs on it as in the original
       {t:'gemerkt', a:'fertig', d:4, wenn:{t:'alleZerstoert', a:'KA+KA2+RA+RA2'}, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'MU'},
       {t:'feldFrei', b:4, wenn:{t:'alleZerstoert', a:'KA+KA2+RA+RA2'}, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'MU'},
       {t:'gemerkt', a:'fertig', d:4, wenn:{t:'alleZerstoert', a:'KA+KA2+RA+RA2'}, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'RO'},
       {t:'feldFrei', b:4, wenn:{t:'alleZerstoert', a:'KA+KA2+RA+RA2'}, solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'RO'},
       {t:'da', a:'MU', solange:{t:'vernichtet', a:'IS'}, w:'nebenOk', a2:'The PVT Isis came through', fuer:'PVT Isis'},
       {t:'da', a:'MU', w:'zielerfuellt', a2:'The Hope is safe'},
       {t:'da', a:'MU', d:3, w:'abzug', a2:'', hold:true},
       {t:'vernichtet', a:'HO', w:'zielverfehlt', a2:'The Hope is lost'},
       {t:'vernichtet', a:'HO', d:5, w:'abzug', a2:'', hold:true}
     ]},

  // A Failure to Communicate (fs1/sm3-03a). The Lucifer stands over the
  // Aquilae installation and burns it down; the crew gets out in escape
  // pods while the Aquilae Communications, the Faustus that carries the
  // sector's traffic, has to hold. Shivans come in waves - Dragons out of
  // the Lucifer, then Basilisks, then Shaitan bombers that go for the
  // Faustus. In the original a Vasudan destroyer takes position at the end
  // and Alpha is sent home; here the Hope out of M27 warps in at the right
  // edge once the last pod is away, and the pods land in her bay.
  // Silvio, 24./25.11.2026: the station starts at full hull ("So schnell
  // schafft es nicht mal die Lucifer die Station zu zerstoeren"), the four
  // pods launch spread over twenty seconds and not when she is already
  // dead, the Hope comes as soon as the last one is out, and the Lucifer
  // ignores the Hope and keeps to the station (fireOnly).
  // Left out of the original: the four Watchdog sentry guns around the
  // station - every gun platform in the game so far is hostile, and a 9 m
  // allied one is a dot nobody sees. Replaces the old mission 28.
  26:{name:'A Failure to Communicate', era:'fs1', orig:24, ship:'fivalyrie',
      pri:['prom1','banshee'], fac:'hol', o:'clear', live:7,
      // While the pods are out the Shivans are after them, not the player.
      hunt:'EP', huntShare:0.6,
      ziel:'Protect the Faustus Science vessel',
      // F148: the short label on its button, and the ship the button jumps
      // to. The words themselves are read once, in the briefing. F151: the
      // colour carries the verb, so the button is named after its target
      // alone - and the name is the one on her hull in the field.
      zielKurz:'Aquilae Communications', zielZu:'AC',
      // The briefing describes OUR mission, not the original's (Silvio,
      // 25.11.2026): what stands in this field and what is asked here.
      // Silvio's own words, 28.11.2026.
      brief:{text:'The SD Lucifer is attacking the Aquilae installation and given our inability '+
                  'to punch through the superdestroyer\'s shields, the station is likely to be '+
                  'going down.\n'+
                  'The crew is evacuating by Escape Pods. Close to the station the Aquilae '+
                  'Communications vessel has taken position. It must survive along with the '+
                  'Escape Pods.\n'+
                  'The PVD Hope is on its way, but no ETA can be given.',
             ziele:['Protect the Faustus Science vessel',
                    'Get the escape pods aboard the Hope']}, u:[
       // The station: her own entry (ter_aquilae) carries the name and a
       // hull four times a Tombaugh's, so she lasts past the last pod.
       // She is not an order - she cannot be saved.
       {id:'ST', c:'in', n:1, spr:'inarcadia', ally:'ter_aquilae', side:'ally',
        x:200, y:170, still:true, noWarp:true},
       // The real mission: the sector's comm ship, below the station.
       {id:'AC', mark:'protect', c:'cr', n:1, spr:'scfaustus', side:'ally',
        x:230, y:420, still:true, noWarp:true, guard:true,
        label:'Aquilae Communications'},
       {id:'A1', c:'fi', n:2, size:3, spr:'fivalyrie', side:'ally'},
       // She cannot be fought: invulnerable, hits only flare her shield,
       // and her guns are for the station and nothing else (fireOnly).
       {id:'LU', c:'sd', n:1, spr:'sdlucifer', fac:'shivan', invuln:true,
        shieldShow:true, x:700, y:120, still:true, noWarp:true, noHold:true,
        beamFocus:'ST', fireOnly:true, beamMul:15, label:'SD Lucifer'},
       // The pods: out of the station's belly, one every five seconds, then
       // across the field to the right - where the Hope comes in. All four
       // share the id EP so the Shivans hunt whichever is still flying;
       // their own outcome is counted ('gerettet'), not read off the id.
       // x/y only matter if the station is gone before one of them is due.
       {id:'EP', c:'ep', n:1, spr:'ephermes', side:'ally', t:4,  from:'ST',
        cross:2.9, land:'HO', x:260, y:265, hp:2, label:'Escape pod'},
       {id:'EP', c:'ep', n:1, spr:'ephermes', side:'ally', t:9,  from:'ST',
        cross:2.9, land:'HO', x:260, y:265, hp:2, label:'Escape pod'},
       {id:'EP', c:'ep', n:1, spr:'ephermes', side:'ally', t:14, from:'ST',
        cross:2.9, land:'HO', x:260, y:265, hp:2, label:'Escape pod'},
       {id:'EP', c:'ep', n:1, spr:'ephermes', side:'ally', t:19, from:'ST',
        cross:2.9, land:'HO', x:260, y:265, hp:2, label:'Escape pod'},
       // stay: she holds her place once she is in, so a quiet moment
       // between two waves cannot send her off with the pods still out.
       {id:'HO', c:'de', n:1, spr:'detyphon', side:'ally', x:620, y:420,
        wait:true, still:true, stay:true, label:'PVD Hope'},
       // The waves jump in beside the pods' track, not at the edge, so
       // their run starts at once (M24).
       {id:'DE', c:'fi', n:2, size:2, spr:'fidragon',  fac:'shivan', wait:true,
        x:480, y:300, label:'SF Deva'},
       {id:'KA', c:'fi', n:3, size:3, spr:'fibasilisk', fac:'shivan', wait:true,
        x:520, y:230, label:'SF Karna'},
       {id:'AS', c:'bo', n:3, size:3, spr:'boshaitan', fac:'shivan', wait:true,
        x:340, y:470, label:'SB Asura'}
     ], ev:[
       // F148: the pods are a group, so their button carries the tally -
       // "Protect Escape Pods (1/4)" - and jumps to whichever is flying.
       {t:'sek', a:3, w:'nebenziel', a2:'Get the escape pods aboard the Hope',
        kurz:'Escape Pods', zu:'EP', soll:4, zaehl:'gerettet'},
       {t:'sek', a:8, w:'einwarpen', a2:'DE'},
       // The last pod leaves at 19 s - Silvio: the Hope comes as soon as
       // she is out, at the right edge.
       {t:'sek', a:20, w:'einwarpen', a2:'HO'},
       {t:'vernichtet', a:'ST', w:'meldung', a2:'the Aquilae installation is gone'},
       {t:'gerettet', a:4, w:'nebenOk', a2:'All four escape pods aboard the Hope'},
       // The waves, each with a brake far behind what a good player needs
       // so the real trigger is what fires (M24).
       {t:'alleZerstoert', a:'DE', w:'einwarpen', a2:'KA'},
       {t:'da', a:'DE', d:45, w:'einwarpen', a2:'KA'},
       {t:'alleZerstoert', a:'KA', w:'einwarpen', a2:'AS'},
       {t:'da', a:'KA', d:50, w:'einwarpen', a2:'AS'},
       // The bombers are here for the comm ship.
       {t:'da', a:'AS', w:'jagd', a2:'AC'},
       // The ends - order counts: an 'abzug' closes every later event.
       // F148: whatever became of the pods is settled by now - their
       // button takes green, yellow or red from its own tally.
       {t:'alleZerstoert', a:'AS', w:'nebenEnde', a2:'The escape pods are accounted for'},
       {t:'vernichtet', a:'AC', w:'nebenEnde', a2:'The escape pods are accounted for'},
       {t:'alleZerstoert', a:'AS', w:'zielerfuellt', a2:'Aquilae Communications holds'},
       {t:'alleZerstoert', a:'AS', w:'nachschub', a2:'aus'},
       {t:'alleZerstoert', a:'AS', d:4, w:'raus', a2:'LU'},
       {t:'alleZerstoert', a:'AS', d:9, w:'abzug', a2:'', hold:true},
       {t:'vernichtet', a:'AC', w:'zielverfehlt', a2:'Aquilae Communications destroyed'},
       {t:'vernichtet', a:'AC', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'AC', d:6, w:'abzug', a2:'', hold:true}
     ]},

  // Reaching the Zenith (fs1/sm3-04a). The road to Altair runs through the
  // Deneb jump node, and the only thing guarding it is the Shivan cruiser
  // Zenith with her two patrol wings. The briefing's own plan is the
  // mission: silence her radio room first, or she keeps calling wings in.
  // That is not scripted - a capital ship with a live communication
  // subsystem scrambles interceptors by itself (sendInterceptors in
  // 40_world.js) - so the subsystem is a real choice, and Krishna on top
  // of it. Silvio, 25.11.2026: destroying her is the primary order, and
  // "wir sind schon ziemlich am Ende des FS1 Strangs, also koennen ruhig
  // auch ein paar mehr Gegner da sein" - hence live:9, a second Arjuna
  // wave, and the late wings springing in at the cruiser herself (at:'ZE')
  // instead of at the edge, where their approach would be dead time.
  // Alpha flies the Ulysses she flies in the original. No rearm: no carrier
  // of ours is in the original's field (F22). The old mission 29 ("The
  // Blockade") is gone - it sat behind this one in the list and would have
  // overwritten it without a word (see F129).
  27:{name:'Reaching the Zenith', era:'fs1', orig:25, ship:'fiulysses',
      pri:['prom1','banshee'], fac:'hol', o:'clear', live:9,
      ziel:'Destroy the Zenith',
      zielKurz:'Zenith', zielZu:'ZE',
      // Silvio's own words, 28.11.2026.
      brief:{text:'The way to Altair runs through this jump node and the Shivan cruiser Zenith '+
                  'is holding it. Destroy her. As long as her Comms system is operational, '+
                  'she\'s likely to call in additional waves, so shut it down.',
             ziele:['Destroy the Zenith',
                    'Disable her Communication subsystem']},
      nodes:[{id:'AL', x:772, y:266, label:'Altair Jump Node'}], u:[
       {id:'BE', c:'bo', n:1, size:2, spr:'bomedusa', side:'ally'},
       {id:'GA', c:'fi', n:1, size:2, spr:'fiherc', side:'ally'},
       // noFlee: a warship that loses her guns runs after 15 seconds
       // (checkDisarmFlee). The briefing's own fallback is to shoot her
       // weapons out, so without this the mission can be made unwinnable
       // by doing what the briefing asks. Measured in fieldsim: she jumped
       // out around second 44 of a run and the order could never be met.
       {id:'ZE', mark:'destroy', c:'cr', n:1, spr:'crlilith', fac:'shivan',
        still:true, noFlee:true, x:600, y:266, label:'SC Zenith'},
       {id:'AR', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan',
        t:4, x:556, y:212, label:'SF Arjuna'},
       {id:'A2', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan',
        t:34, x:560, y:322, label:'SF Arjuna'},
       {id:'RA', c:'fi', n:1, size:2, spr:'fidragon', fac:'shivan',
        wait:true, at:'ZE', label:'SF Rama'},
       {id:'KR', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan',
        wait:true, at:'ZE', label:'SF Krishna'}
     ], ev:[
       // F151: two orders on one hull - she is marked DESTROY, so this one
       // has to state its own colour, or the button would come out red.
       {t:'sek', a:3, w:'nebenziel', a2:'Disable her Communication subsystem',
        kurz:'Zenith communications', zu:'ZE', sub:'communication', col:'disable'},
       {t:'subsystem', a:'ZE', b:'communication', w:'nebenOk', a2:'The Zenith is cut off'},
       {t:'subsystem', a:'ZE', b:'communication', d:1, w:'meldung',
        a2:'Her radio room is gone - no more wings will answer her'},
       // Rama is already on patrol with her, so she comes either way
       {t:'rumpfUnter', a:'ZE', b:92, w:'meldung', a2:'Shivan superiority fighters closing in'},
       {t:'rumpfUnter', a:'ZE', b:92, d:1, w:'einwarpen', a2:'RA'},
       // Krishna answers the call - only while there is a call to answer
       {t:'sek', a:52, solange:{t:'subsystem', a:'ZE', b:'communication'},
        w:'meldung', a2:'The Zenith is calling for reinforcements'},
       {t:'sek', a:52, d:3, solange:{t:'subsystem', a:'ZE', b:'communication'},
        w:'einwarpen', a2:'KR'},
       // Krishna out of the node proves the call went through, so that is
       // where the secondary order is missed - not at her death, where a
       // 'solange' guard could not tell the two cases apart any more (the
       // subsystem trigger reads false once the ship itself is gone).
       {t:'da', a:'KR', w:'nebenFail', a2:'Her call got out - Krishna is answering it'},
       {t:'vernichtet', a:'ZE', w:'zielerfuellt', a2:'The Zenith is destroyed - the way to Altair is open'},
       {t:'vernichtet', a:'ZE', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'ZE', d:2, w:'abzug', a2:''}
     ]},

  // Running the Gauntlet (fs1/sm3-05a). The scientists who are to read the
  // records found on Altair IV sit aboard the science cruiser Rosetta. Two
  // Elysium transports take them off her and carry them out through the
  // Altair node, and that run is the mission: the original's primary order
  // is one transport through, its secondary both, and both is what our one
  // tally says in green (zielEnde: all through green, one yellow, none
  // red). The bonus of the original is the Rosetta's own survival.
  // The gauntlet itself is the Lucifer standing off and launching wing
  // after wing. She is scenery and nothing else here - Silvio, 28.11.2026:
  // "Die Lucifer sollte reine Kulisse sein. Keines ihrer Geschuetze darf
  // feuern, sonst ist die Mission nicht schaffbar." (invuln, noFire). She
  // comes in at the top right with her nose towards the node, his own
  // layout, so the transports' run never has to cross her hull.
  // Left out: two of the original's four allied wings, its twenty Arjuna
  // waves, and whether the Zenith of M29 survived (the original reads that
  // from the last mission, a state we do not carry).
  // The old mission 30 ("The Boss") is gone: it sat behind this one in the
  // list and would have overwritten it without a word (F129).
  // Accepted by Silvio on 28.11.2026 (v386): "jetzt funktioniert es
  // problemlos. Mission damit abgenommen".
  28:{name:'Running the Gauntlet', era:'fs1', orig:26, ship:'fiulysses',
      pri:['prom1','banshee'], fac:'hol', o:'clear', live:8,
      // The Shivans are after the Rosetta while the transfer runs and after
      // the transports once they are under way ('jagd' below).
      hunt:'RO', huntShare:0.7,
      ziel:'Escort the Omega transports to the Altair jump node',
      // F149: both ids count, so the button reads 2/2. 'durch' counts the
      // ids that left the field in one piece, which is what a jump out
      // through the node is (F136); 'uebrig' would fall on every success.
      zielKurz:'Omega transports', zielZu:'O1+O2',
      zielSoll:2, zielZaehl:'durch',
      // Named rather than taken from the ship: the transports are not in
      // the field for the first stretch of the mission, so there is no
      // protect mark for the button to read and it came out the wrong
      // colour (measured in v388).
      zielCol:'protect',
      // Silvio's own words, 28.11.2026.
      brief:{text:'The Rosetta is carrying the scientists sent to examine the records found '+
                  'on Altair IV. Two transports, Omega 1 and Omega 2, will take them aboard.\n'+
                  'Oversee the transfer, then escort both transports to the Altair jump node.\n'+
                  'We are deep in conquered Vasudan space and the SD Lucifer is somewhere in '+
                  'this system as well, so stay vigilant.',
             ziele:['Escort the Omega transports to the Altair jump node',
                    'Protect the Rosetta until she departs']},
      nodes:[{id:'AL', x:40, y:140, label:'Altair Jump Node'}], u:[
       // Alpha flies the Ulysses of the original and Gamma comes along. No
       // Beta bombers: the only capital ship in this field cannot be shot
       // at, so a bomber wing would have nothing here to put a bomb into.
       {id:'A1', c:'fi', n:1, size:3, spr:'fiulysses', side:'ally'},
       {id:'GA', c:'fi', n:1, size:2, spr:'fiherc', side:'ally'},
       // stay: a cruiser of ours jumps out by herself as soon as the field
       // looks clear, and between two waves it does (M24). She leaves on
       // the script's word ('raus' below), not on her own.
       {id:'RO', mark:'protect', c:'cr', n:1, spr:'scfaustus', side:'ally',
        x:560, y:350, still:true, stay:true, noWarp:true, guard:true,
        label:'GTSC Rosetta'},
       // They come out of their vortex beside her and take station
       // alongside: dockBeside, up at the end of her that faces them, one
       // above and one below her centre. The Faustus has a single dock
       // point in the picture plane, so two ships on it would stand in the
       // same place. dockStay holds them there until 'abdocken'; from then
       // on cross with toNode is their run for the node.
       {id:'O1', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally',
        warpIn:true, t:5, x:490, y:300, dockTo:'RO', dockBeside:-10,
        dockStay:true, cross:-0.25, toNode:'AL', label:'GTT Omega 1'},
       {id:'O2', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally',
        warpIn:true, t:8, x:490, y:410, dockTo:'RO', dockBeside:10,
        dockStay:true, cross:-0.25, toNode:'AL', label:'GTT Omega 2'},
       // The bombers of the original's Indra wing, in beside the Rosetta so
       // their run starts at once instead of being flown in (M24/M26).
       {id:'AS', c:'bo', n:1, size:3, spr:'boshaitan', fac:'shivan', t:10,
        x:660, y:400, label:'SB Asura'},
       {id:'LU', c:'sd', n:1, spr:'sdlucifer', fac:'shivan', invuln:true,
        noFire:true, shieldShow:true, still:true, wait:true,
        x:660, y:120, label:'SD Lucifer'},
       // Her wings, in at her side, one lot after the other.
       {id:'RA', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan',
        wait:true, at:'LU', label:'SF Rama'},
       {id:'AR', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan',
        wait:true, at:'LU', label:'SF Arjuna'},
       {id:'VI', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan',
        wait:true, at:'LU', label:'SF Vishnu'}
     ], ev:[
       // F148: the bonus of the original - she has to live until she goes.
       {t:'sek', a:3, w:'bonus', a2:'Protect the Rosetta until she departs',
        kurz:'Rosetta', zu:'RO'},
       // Each transport casts off once her own transfer is done, counted
       // from the moment she made her station, so one that never gets there
       // cannot hold up the other. A whole science team goes across, and the
       // transfer is the mission's first half: measured in v385 both are on
       // station around second eighteen.
       {t:'angedockt', a:'O1', d:30, w:'abdocken', a2:'O1'},
       {t:'angedockt', a:'O2', d:30, w:'abdocken', a2:'O2'},
       // Under way now, so the hunt moves off the Rosetta and onto them -
       // one id at a time, byId takes no '+'.
       {t:'angedockt', a:'O1', d:31, w:'jagd', a2:'O1'},
       {t:'verlaesst', a:'O1', w:'jagd', a2:'O2'},
       {t:'vernichtet', a:'O1', w:'jagd', a2:'O2'},
       // The Lucifer comes with the run, her wings behind her.
       {t:'angedockt', a:'O1', d:20, w:'einwarpen', a2:'LU'},
       {t:'da', a:'LU', d:4, w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'RA', w:'einwarpen', a2:'AR'},
       {t:'da', a:'RA', d:35, w:'einwarpen', a2:'AR'},
       {t:'alleZerstoert', a:'AR', w:'einwarpen', a2:'VI'},
       {t:'da', a:'AR', d:40, w:'einwarpen', a2:'VI'},
       // The Rosetta goes once both of them are off her. Held by 'wenn'
       // until the second one has made her station too, so she cannot
       // leave with a transport still alongside.
       {t:'angedockt', a:'O1', d:36, wenn:{t:'angedockt', a:'O2'},
        w:'raus', a2:'RO'},
       {t:'verlaesst', a:'RO', w:'bonusOk', a2:'The Rosetta is away'},
       {t:'vernichtet', a:'RO', w:'bonusFail', a2:'The Rosetta is lost'},
       // The end: both transports are off the field, through the node or
       // dead - anzahlUnter reads either case, so no path leaves the
       // mission hanging. If the Rosetta dies before the transfer, the
       // transports still run for the node (leaveEmpty), and this fires
       // all the same. The second 'raus' on her is the net for a run in
       // which her own one never came up.
       {t:'anzahlUnter', a:'O1+O2', b:1, w:'raus', a2:'RO'},
       {t:'anzahlUnter', a:'O1+O2', b:1, w:'zielEnde',
        a2:'The Omega transports are accounted for'},
       {t:'anzahlUnter', a:'O1+O2', b:1, w:'nachschub', a2:'aus'},
       {t:'anzahlUnter', a:'O1+O2', b:1, d:3, w:'raus', a2:'LU'},
       {t:'anzahlUnter', a:'O1+O2', b:1, d:8, w:'abzug', a2:'', hold:true}
     ]},

  // Black Omega (fs1/sm3-06a). The records from Altair IV are on their way
  // home aboard the two Omega transports of M30 and the Hammer of Light
  // destroyer Anvil holds the Altair node against them. Silvio's briefing
  // names one fighter wing and one bomber wing, so the original's second
  // fighter wing (Horus) is left out and the Thoth wing flies four instead
  // of three (Silvio, 28.11.2026).
  // The player flies the Ursa with Harbingers, both of which this mission
  // is the first to hand him: harbinger opens at original 26 (56_banks.js)
  // and boursa at 26 as well (FS1_ALLY_INTRO).
  // Read in the code, not assumed: a capital ship never shoots at a
  // transport - her guns skip anything that is not a fighter, a bomber or
  // a large ship (50_combat.js, nearestOf and the gun pick above it). So
  // the Anvil is the danger to our wings and the Osiris wing is the danger
  // to the transports, which is what the original's briefing says too.
  29:{name:'Black Omega', era:'fs1', orig:27, ship:'boursa', sec:'harbinger',
      fac:'hol', o:'clear', live:7,
      // No mission-wide hunt: the Thoth wing defends her ship until the
      // Osiris wing is in the field, then 'jagd' puts most of them on the
      // transports.
      huntShare:0.75,
      ziel:'Escort Omega 1 and Omega 2 to the node',
      // 'durch' counts the ids that left the field in one piece, which is
      // what a jump out through the node is (F136, M30). 'uebrig' would
      // fall on every success.
      zielKurz:'Omega transports', zielZu:'O1+O2',
      zielSoll:2, zielZaehl:'durch',
      // Named rather than taken from the ship: the transports are not in
      // the field for the first stretch of the mission, so there is no
      // protect mark for the button to read and it came out the wrong
      // colour (measured in v388).
      zielCol:'protect',
      // Silvio's own words, 28.11.2026.
      brief:{text:'The records from Altair IV have been partially deciphered and need to be '+
                  'transported to Terran space. Omega 1 and Omega 2 are carrying them and '+
                  'need to be escorted.\n'+
                  'The Hammer of Light flagship, the PVD Anvil is blocking the way to the '+
                  'Altair jump node and is escorted by a fighter wing.\n'+
                  'Along with this wing a bomber wing is flying with her and poses the '+
                  'biggest threat for our transports.\n'+
                  'Alpha wing, you will be flying the Ursa bomber and carry Harbinger bombs '+
                  'in this operation. Silence the Anvil\'s guns then bring both transports '+
                  'through the node.',
             ziele:['Escort Omega 1 and Omega 2 to the node',
                    'Disarm the Anvil',
                    'Destroy the Anvil']},
      // The same node M30 ran for, in the same place.
      nodes:[{id:'AL', x:40, y:140, label:'Altair Jump Node'}], u:[
       // Alpha is the player's own wing, Gamma covers her bombing run and
       // Beta stays with the transports, as the original's briefing has it.
       {id:'A1', c:'bo', n:1, size:3, spr:'boursa', side:'ally'},
       {id:'GA', c:'fi', n:1, size:2, spr:'fiherc', side:'ally'},
       {id:'BE', c:'fi', n:1, size:3, spr:'fiulysses', side:'ally'},
       // In the order Silvio's briefing gives: silence her guns, THEN bring
       // the transports through. They hold off the field until the way is
       // clear and come in through their own vortex - measured in v388, a
       // run that starts at the first second is over in 26 s and the Anvil
       // can be ignored altogether, which makes both orders on her
       // pointless.
       {id:'O1', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally',
        wait:true, warpIn:true, x:740, y:230, cross:-0.25, toNode:'AL',
        label:'GTT Omega 1'},
       {id:'O2', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally',
        wait:true, warpIn:true, x:740, y:330, cross:-0.25, toNode:'AL',
        label:'GTT Omega 2'},
       // She stands between their run and the node, clear of their lane.
       // 2153 m of hull is 251 raster points long, so her centre has to sit
       // well below it - measured with the simulator, not judged by eye
       // (M30).
       {id:'AN', mark:'disable', c:'de', n:1, spr:'detyphon',
        still:true, x:230, y:330, label:'PVD Anvil'},
       // 'at' is only read for ships of ours (buildScripted passes it in
       // the ally branch alone), so her wing is placed by hand, beside her
       // and off the transports' lane.
       {id:'AR', c:'fi', n:1, size:4, spr:'fitoth', x:330, y:360,
        label:'PVF Aries'},
       {id:'LE', c:'bo', n:1, size:2, spr:'boosiris', wait:true, label:'PVB Leo'}
     ], ev:[
       // Her guns are an order of their own. The hull wears a disable mark,
       // so this button takes the mark's colour without being told (F151).
       {t:'sek', a:2, w:'nebenziel', a2:'Disarm the Anvil',
        kurz:'Anvil Weapons', zu:'AN', sub:'weapons'},
       {t:'subsystem', a:'AN', b:'weapons', w:'nebenOk', a2:'The Anvil is disarmed',
        fuer:'Disarm the Anvil'},
       // F158: held as a flag the moment it happens. The 'subsystem'
       // trigger reads the ship back with byId() and answers false once
       // there is no ship left, so in the second she dies the guard below
       // would stand open and call a disarmed Anvil never silenced -
       // which is what Silvio saw on 28.11.2026.
       {t:'subsystem', a:'AN', b:'weapons', w:'merken', a2:'anvil disarmed'},
       // The second order on the same hull: killing her is the bonus of the
       // original, and it needs its colour named because her mark says
       // disable (F153). 'fuer' carries the full text - 'Anvil' on its own
       // would match the order above as well (F151).
       {t:'sek', a:2, w:'bonus', a2:'Destroy the Anvil',
        kurz:'Anvil', zu:'AN', col:'destroy'},
       {t:'vernichtet', a:'AN', w:'bonusOk', a2:'The Anvil is destroyed',
        fuer:'Destroy the Anvil'},
       // Losing her guns starts her jump clock by itself (checkDisarmFlee):
       // a destroyer runs 25 s after she is disarmed, and with her the
       // blockade. The bonus is gone then - 'vernichtet' does not count a
       // ship that got away - so that end is written here too.
       {t:'verlaesst', a:'AN', w:'bonusFail', a2:'The Anvil withdrew',
        fuer:'Destroy the Anvil'},
       // Bombed down with her turrets still firing: the disarm order is
       // missed, and it is said so. Guarded on the remembered flag, not on
       // her subsystems - see F158 above.
       {t:'vernichtet', a:'AN', solange:{t:'gemerkt', a:'anvil disarmed'},
        w:'nebenFail', a2:'Her guns were never silenced', fuer:'Disarm the Anvil'},
       // The way is clear: either her guns are out or she is dead. Both
       // ends send the transports in, five seconds apart so they do not
       // fly the same line stacked on each other.
       {t:'subsystem', a:'AN', b:'weapons', d:3, w:'einwarpen', a2:'O1'},
       {t:'subsystem', a:'AN', b:'weapons', d:8, w:'einwarpen', a2:'O2'},
       {t:'vernichtet', a:'AN', d:3, w:'einwarpen', a2:'O1'},
       {t:'vernichtet', a:'AN', d:8, w:'einwarpen', a2:'O2'},
       // The net, far beyond what a run needs (measured below): without it
       // a player who never gets through her guns would sit in a mission
       // that cannot end. Far out on purpose - a time net that fires early
       // takes the real trigger's place and the mission looks broken
       // (Silvio, 19.11.2026).
       {t:'sek', a:300, w:'einwarpen', a2:'O1'},
       {t:'sek', a:305, w:'einwarpen', a2:'O2'},
       // The bomber wing comes in on the transports once they are under
       // way. 'jagd' takes one id, byId takes no '+', so it moves on when
       // the first transport is gone either way.
       {t:'da', a:'O1', d:12, w:'einwarpen', a2:'LE'},
       {t:'da', a:'LE', d:2, w:'jagd', a2:'O1'},
       {t:'verlaesst', a:'O1', w:'jagd', a2:'O2'},
       {t:'vernichtet', a:'O1', w:'jagd', a2:'O2'},
       // The end: no transport left in the field, through the node or dead
       // - anzahlUnter reads either case, so no path leaves the mission
       // hanging.
       {t:'anzahlUnter', a:'O1+O2', b:1, w:'zielEnde',
        a2:'The Omega transports are accounted for'},
       {t:'anzahlUnter', a:'O1+O2', b:1, w:'nachschub', a2:'aus'},
       {t:'anzahlUnter', a:'O1+O2', b:1, d:3, w:'raus', a2:'AN'},
       {t:'anzahlUnter', a:'O1+O2', b:1, d:8, w:'abzug', a2:'', hold:true}
     ]},

  // Clash of the Titans (fs1/sm3-07a). The Lucifer stands ready to jump for
  // Delta Serpentis, and from there she reaches Sol. The Altair records give
  // the alliance a way to track a capital ship into subspace, where her
  // shields are no use - so the Bastion has to follow her through the node,
  // and the Shivan destroyer Tantalus holds it. The original has 31 ships in
  // twelve wings; here it is the Bastion, the cruiser Gladiator, one Shivan
  // fighter wing and three bomber wings on the two capital ships. Silvio,
  // 28.11.2026: "Der Spieler hat 2 Grosskampfschiffe im Feld, darum sollte
  // mindestens eine weitere Shivanische Bomberwelle ankommen, damit die
  // Bastion, die Gladiator und der Spieler wirklich in Bedraengnis kommen
  // koennen." Replaces the old mission 32.
  30:{name:'Clash of the Titans', era:'fs1', orig:28, ship:'fiulysses',
      fac:'hol', o:'clear', live:8,
      ziel:'Escort the Bastion to the jump node',
      zielKurz:'Bastion', zielZu:'BA',
      // Silvio's own words, 28.11.2026, with two words put back in order at
      // his request ("Deine Version passt").
      brief:{text:'The Lucifer is en route to Delta Serpentis. From there it\'s just one '+
                  'more jump for her to Sol. The Altair records showed us that ships can '+
                  'be tracked into subspace and in subspace shields don\'t work.\n'+
                  'So the Bastion must reach the Lucifer before she makes the jump to Sol. '+
                  'Escort her to the jump node and keep anything thrown in her way off her.',
             ziele:['Escort the Bastion to the jump node',
                    'Destroy the Tantalus']},
      // F160: the node sits on the Bastion's own line. A timed crossing
      // (crossSecs) moves her in x alone - she cannot climb to a node above
      // or below her the way the small escorts do.
      nodes:[{id:'DS', x:150, y:230, label:'Delta Serpentis Jump Node'}], u:[
       // F160 (v391): the first capital ship in FS3 to run for a jump node.
       // She comes in at the right edge and jumps out inside the node.
       // Measured in v392: she comes in at 5993 and jumps at 2601, where her
       // vortex opens on the node's middle 1321 ahead of her bow - 66 % of
       // her crossing, so 160 s of crossing puts her through at about 105 s.
       // The node is her only way out: while she is bound for one she holds
       // the mission open (crossPending), so a player who clears the field
       // early waits for her instead of ending the mission with her still in
       // open space.
       {id:'BA', mark:'protect', c:'de', n:1, spr:'deorionleft', side:'ally',
        guard:true, home:true, crossSecs:160, crossDir:'left',
        y:230, toNode:'DS', label:'GTD Bastion'},
       // Her close cover, on her own lane below the Bastion's. No node of her
       // own: the mission is over the moment the Bastion is through, and a
       // capital ship of ours may be left standing (Silvio, 25.11.2026, M28).
       // F161 (Silvio, 1.12.2026): "Die Gladiator sollte schon angeschlagen
       // sein." She comes in at half her hull, so the bombers can really
       // take her and the Shivans are not facing two fresh capital ships.
       // Nothing has to explain it: she is named in no briefing text and
       // carries no order of her own (Silvio, same day).
       {id:'GL', c:'cr', n:1, spr:'crfenris', side:'ally', hurt:0.5,
        crossSecs:160, crossDir:'left', y:330, label:'GTC Gladiator'},
       {id:'W1', c:'fi', n:1, size:2, spr:'fiulysses', side:'ally', label:'Alpha 2'},
       // She holds the node, well clear of both lanes. F161 (Silvio,
       // 1.12.2026): "Die Tantalus sollte sich auf jeden Fall nur auf die
       // Bastion konzentrieren und auch mehr aushalten." fireOnly with
       // beamFocus puts every one of her guns on the Bastion and on nothing
       // else - not the Gladiator, not the player (F142) - and hullMul is
       // the heavier build. Measured in v392 with the player sitting out: at
       // her class hull she was finished after 39 s by the two Terran ships
       // alone, at 2.4 times it she holds out 77 s and takes the Bastion
       // down to 9 % on her own. The bonus stays winnable, because a player
       // who helps against her shortens that considerably.
       {id:'TA', c:'de', n:1, spr:'dedemon', fac:'shivan', still:true,
        hullMul:2.4, beamFocus:'BA', fireOnly:true,
        x:260, y:440, label:'SD Tantalus'},
       {id:'AR', c:'fi', n:1, size:3, spr:'fibasilisk', fac:'shivan', t:5,
        label:'Arjuna'},
       // Three bomber wings, each one jumping in right on top of the Bastion
       // (Silvio, 1.12.2026: "Die feindlichen Bomber sollten auch direkt bei
       // Bastion reinspringen"). Measured in v392 from the field edge: each
       // wing lived about seven seconds and never closed to within 900 of
       // her, so not one bomb was ever thrown. Their places are her measured
       // positions at their own second - she comes in at 5993 and makes 32
       // world units a second, which is x 627 at 20 s, 532 at 45 s and 438
       // at 70 s in field units. Just below her lane, not on top of her.
       // Three to a wing, not two: measured, they now come within 27 to 135
       // of her and their bombs land.
       {id:'IN', c:'bo', n:1, size:3, spr:'bonephilim', fac:'shivan', wait:true,
        x:627, y:280, label:'Indra'},
       {id:'BH', c:'bo', n:1, size:3, spr:'bonephilim', fac:'shivan', wait:true,
        x:532, y:280, label:'Bheema'},
       {id:'AS', c:'bo', n:1, size:3, spr:'boshaitan', fac:'shivan', wait:true,
        x:438, y:280, label:'Asura'}
     ], ev:[
       // The bonus of the original. She wears no mark, so the button takes the
       // red of an enemy without being told (F151).
       {t:'sek', a:2, w:'bonus', a2:'Destroy the Tantalus', kurz:'Tantalus', zu:'TA'},
       {t:'vernichtet', a:'TA', w:'bonusOk', a2:'The Tantalus is destroyed',
        fuer:'Destroy the Tantalus'},
       // The bombers come in one wing at a time and go straight for a capital
       // ship, not for the player (Silvio, 19.11.2026: distance does more
       // than numbers).
       // Timed against her run, not guessed: she is through at about 105 s,
       // so the last wing still has half a minute on her.
       {t:'sek', a:20, w:'einwarpen', a2:'IN'},
       {t:'da', a:'IN', d:2, w:'jagd', a2:'BA'},
       {t:'sek', a:45, w:'einwarpen', a2:'BH'},
       {t:'da', a:'BH', d:2, w:'jagd', a2:'BA'},
       {t:'sek', a:70, w:'einwarpen', a2:'AS'},
       {t:'da', a:'AS', d:2, w:'jagd', a2:'GL'},
       // F149 (Silvio, 26.11.2026, M6): no button of its own for the hull. A
       // Bastion that gets through badly hurt is a partial success. Her hull
       // cannot be read once she has jumped, so the drop is noted the moment
       // it happens. The original asks for 35 % in its own briefing text.
       // Order counts: the 'abzug' under the partial closes the full success
       // that follows it.
       {t:'rumpfUnter', a:'BA', b:35, w:'merken', a2:'bastion hurt'},
       {t:'verlaesst', a:'BA', w:'nachschub', a2:'aus'},
       {t:'verlaesst', a:'BA', wenn:{t:'gemerkt', a:'bastion hurt'},
        w:'zielteil', a2:'The Bastion is through - badly damaged'},
       {t:'verlaesst', a:'BA', wenn:{t:'gemerkt', a:'bastion hurt'}, w:'abzug', a2:''},
       {t:'verlaesst', a:'BA', w:'zielerfuellt', a2:'The Bastion has jumped'},
       {t:'verlaesst', a:'BA', w:'abzug', a2:''},
       // The other end: she dies and the mission is lost. Both ways out are
       // written, so no path leaves it hanging.
       {t:'vernichtet', a:'BA', w:'zielverfehlt', a2:'GTD Bastion destroyed'},
       {t:'vernichtet', a:'BA', w:'abzug', a2:''},
       // Her drive carries her, and a bomber wing can take it out: without
       // engines she stops where she stands and can never reach the node. She
       // holds the mission open while she is bound for one (crossPending), so
       // that way out has to be written or nothing ends it.
       {t:'subsystem', a:'BA', b:'engines', w:'zielverfehlt',
        a2:'The Bastion is crippled short of the node'},
       {t:'subsystem', a:'BA', b:'engines', d:3, w:'abzug', a2:''},
       // The net, far beyond what her run needs - she is through at about
       // 104 s. Far out on purpose: a time net that fires early takes the
       // real trigger's place and the mission looks broken (Silvio,
       // 19.11.2026).
       {t:'sek', a:400, w:'abzug', a2:''}
     ]},

  // The Great Hunt (fs1/sm3-08a), the second last FS1 mission. Delta
  // Serpentis: the Lucifer is powering up for the jump to Sol, the Bastion
  // cannot close the distance, so four Ursas with Harbinger bombs are
  // launched and the player flies cover for them to the Sol node.
  // From the original: the PVD Prophecy (Hammer of Light, no shields), who
  // jumps in the moment Alpha 1 comes within 4500 m of the node, and the
  // chain of Shivan wings - eleven of them, each one on the death of the
  // one before, about 44 fighters, three Dragons in three waves at the end.
  // Silvio, 1.12.2026, on the first draft: "Ebenso bin ich mir unsicher ob
  // die paar Gegnerwellen wirklich ausreichend sind fuer die vorletzte
  // Mission" - four wings became nine with 31 fighters.
  // And: "Bitte nicht alle Shivanischen Staffeln auf die Bomber jagen. Die
  // Jaeger sollten ruhig versuchen alle Kleinschiffe anzugreifen, aber nicht
  // exklusiv die Bomber." So this mission carries no hunt and no jagd.
  31:{name:'The Great Hunt', era:'fs1', orig:29, ship:'fiherc',
      // Silvio, 1.12.2026: "Mit einer Avenger und einer D-Advanced komm ich
      // nicht weit. Entweder 2 Avenger oder Prometheus und Banshee." The
      // second, as M25 to M27 carry it.
      pri:['prom1','banshee'],
      fac:'hol', o:'clear', live:8,
      // Silvio, 1.12.2026: "Bitte nicht alle Shivanischen Staffeln auf die
      // Bomber jagen. Die Jaeger sollten ruhig versuchen alle Kleinschiffe
      // anzugreifen, aber nicht exklusiv die Bomber." A share of each wing
      // takes the order ('jagd' below sets it once the bombers are away),
      // the rest fly at whatever is nearest. Measured in v394 with no order
      // at all and the player sitting out: all four bombers came through
      // untouched, which is no mission.
      huntShare:0.5,
      ziel:'Escort the Harbinger bombers to the jump node',
      // F149: 'durch' counts the ids that left the field in one piece,
      // which is what a jump out through the node is (F136). Four ids, so
      // the button reads 0/4 - one id with four ships could only ever show
      // 0/1. 'uebrig' would fall on every success instead of rising.
      zielKurz:'Harbinger bombers', zielZu:'D1+D2+D3+D4',
      zielSoll:4, zielZaehl:'durch',
      // Named rather than read off the ship: they are not in the field for
      // the first stretch, so there is no protect mark for the button to
      // read yet and it would come out the wrong colour (M30, v388).
      zielCol:'protect',
      // Silvio's own words, 1.12.2026, word for word.
      brief:{text:'The Lucifer is in Delta Serpentis and powering up for the jump to Sol. '+
                  'The Bastion cannot close the distance in time and is too damaged from '+
                  'her previous engagement.\n'+
                  'Therefore we send a Wing of Ursa bombers and you will fly cover, so they '+
                  'can make it through in time.\n'+
                  'The Shivans throw everything at us they have in order to stop us from '+
                  'going after the Lucifer.',
             ziele:['Escort the Harbinger bombers to the jump node']},
      nodes:[{id:'SO', x:700, y:430, label:'Sol Jump Node'}], u:[
       // Silvio, 1.12.2026: "Verbuendete Grosskampfschiffe sollten oben
       // links positioniert werden." She stands: the original's point is
       // that she cannot keep up, so she never runs for the node herself.
       // stay, because one of ours jumps out by herself the moment the
       // field looks clear and an invulnerable Lucifer does not count (M24)
       // - she is the mission's home ship and has to be there for a rearm.
       // hurt because the briefing says so: "too damaged from her previous
       // engagement", which is where M32 leaves her. She stays in the field
       // at the end, as the Hope does in M28 (Silvio, 25.11.2026).
       {id:'BA', c:'de', n:1, spr:'deorionright', side:'ally', guard:true,
        home:true, still:true, stay:true, hurt:0.5, x:190, y:130,
        label:'GTD Bastion'},
       {id:'A2', c:'fi', n:1, size:2, spr:'fiherc', side:'ally', label:'Alpha 2'},
       // The four Ursas of the original's Delta wing, out of the Bastion's
       // fighter bay one after the other (from:, F130/M24) and then across
       // the field to the node. Why they launch late and not at the first
       // second: a run for the node takes about half a minute whatever
       // cross says (measured for M30), so bombers sent off at once would
       // be through before the second wing is in the field and the whole
       // chain would never be seen. The original launches them mid mission
       // too: "We're launching four Ursas armed with Harbinger bombs."
       {id:'D1', mark:'protect', c:'tr', n:1, spr:'boursa', side:'ally',
        t:35, from:'BA', cross:0.25, toNode:'SO', label:'GTB Delta 1'},
       {id:'D2', mark:'protect', c:'tr', n:1, spr:'boursa', side:'ally',
        t:42, from:'BA', cross:0.25, toNode:'SO', label:'GTB Delta 2'},
       {id:'D3', mark:'protect', c:'tr', n:1, spr:'boursa', side:'ally',
        t:49, from:'BA', cross:0.25, toNode:'SO', label:'GTB Delta 3'},
       {id:'D4', mark:'protect', c:'tr', n:1, spr:'boursa', side:'ally',
        t:56, from:'BA', cross:0.25, toNode:'SO', label:'GTB Delta 4'},
       // "We are readying four Thoths to help provide cover." They come
       // when the bombers are under way, not before.
       {id:'VI', c:'fi', n:1, size:3, spr:'fitoth', side:'ally', wait:true,
        label:'Virgo'},
       // Scenery, and the reason the mission exists. noFire so not one of
       // her guns goes off (Silvio, 28.11.2026, M30), no shieldShow so
       // nothing of ours shoots at her and she counts for nothing at the
       // end. faceRight (F162): a hostile hull is turned to the left when
       // it is set down, and the departure vortex opens ahead of the bow
       // (F160) - the node is to her right, so she has to look at it.
       // fac (v257): in an FS1 mission that runs under 'hol' the boss type
       // would come out as boss_hol and nothing at all would be set down -
       // measured in v394, she was simply missing from the field.
       {id:'LU', c:'sd', n:1, spr:'sdlucifer', fac:'shivan', invuln:true,
        noFire:true, still:true, noWarp:true, faceRight:true, x:512, y:430,
        label:'SD Lucifer'},
       // Silvio, 1.12.2026: "Oben rechts sollte die Prophecy ins Feld
       // springen und das Feuer auf die Grosskampfschiffe der Terraner und
       // den Jaegern eroeffnen. Die Ursa-Bomber sollten nicht
       // hauptsaechlich unter Feuer genommen werden, weil die sind
       // essentiell fuer die Folgemission."
       // Read in the code, not assumed: in FS1 nothing carries a beam but
       // the Lucifer (initBeams), so she fights with her gun mounts - and
       // those take the nearest ally that is NOT small, which a protected
       // bomber is not either (spawnProtected sets small false). Measured
       // in v394 without fireOnly she had the Ursas in her sights the
       // moment they came down the lane. So her list is fireOnly: her main
       // guns hold on the Bastion (the only large ship on it) and her
       // anti-fighter turrets keep to the Thoths and the wingmen (F142,
       // the same list both read). The bombers are on no list of hers.
       {id:'PR', c:'de', n:1, spr:'detyphon', still:true, wait:true,
        x:640, y:120, beamFocus:'BA>VI>A2', fireOnly:true,
        label:'PVD Prophecy'},
       // The Shivan chain, with the original's wing names. Karna and Deva
       // stand in the field from the start, in close so their attack begins
       // at once instead of being flown in (M24, Silvio, 19.11.2026:
       // distance does more than numbers). The later wings come down in the
       // right half and low, on the bombers' lane and out of the Bastion's
       // reach: measured in v394 with the player sitting out, wings set down
       // in the middle were taken apart by her guns in about twelve seconds
       // each and not one bomber was ever touched.
       {id:'KA', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan',
        x:430, y:200, label:'Karna'},
       {id:'DV', c:'fi', n:1, size:3, spr:'fibasilisk', fac:'shivan',
        wait:true, x:400, y:320, label:'Deva'},
       {id:'AJ', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan',
        wait:true, x:520, y:250, label:'Arjuna'},
       {id:'KR', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan',
        wait:true, x:560, y:380, label:'Krishna'},
       {id:'RA', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan',
        wait:true, x:480, y:420, label:'Rama'},
       {id:'BH', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan',
        wait:true, x:600, y:300, label:'Bheema'},
       {id:'AS', c:'fi', n:1, size:3, spr:'fibasilisk', fac:'shivan',
        wait:true, x:620, y:400, label:'Asura'},
       // Indra, Durga, Kali and Genma stand on the bombers' lane at the
       // second their own bomber is on it - the lane was measured in v394
       // (a bomber is at 268,139 after five seconds of her run and at
       // 446,198 after eleven), and these are places on it far enough from
       // the Bastion that her guns do not simply clear them away.
       {id:'IN', c:'fi', n:1, size:4, spr:'fiscorpion', fac:'shivan',
        wait:true, x:450, y:210, label:'Indra'},
       {id:'KL', c:'fi', n:1, size:3, spr:'fidragon', fac:'shivan',
        wait:true, x:580, y:290, label:'Kali'},
       {id:'DU', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan',
        wait:true, x:520, y:250, label:'Durga'},
       {id:'GE', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan',
        wait:true, x:650, y:340, label:'Genma'}
     ], ev:[
       // She is leaving the system, which is the whole premise. Silvio,
       // 1.12.2026: "die Lucifer dort dann nach den bereits festgelegten 25
       // Sekunden dort reinspringen."
       {t:'sek', a:25, w:'raus', a2:'LU'},
       // Each wing on the death of the one before, with a time as the
       // fallback so a single survivor cannot stall the chain (M30's
       // idiom). live:8 holds how many of them fly at once.
       {t:'sek', a:12, w:'einwarpen', a2:'DV'},
       {t:'alleZerstoert', a:'KA', w:'einwarpen', a2:'AJ'},
       {t:'da', a:'DV', d:34, w:'einwarpen', a2:'AJ'},
       {t:'alleZerstoert', a:'DV', w:'einwarpen', a2:'KR'},
       {t:'da', a:'AJ', d:34, w:'einwarpen', a2:'KR'},
       {t:'alleZerstoert', a:'AJ', w:'einwarpen', a2:'RA'},
       {t:'da', a:'KR', d:34, w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'KR', w:'einwarpen', a2:'BH'},
       {t:'da', a:'RA', d:34, w:'einwarpen', a2:'BH'},
       {t:'alleZerstoert', a:'RA', w:'einwarpen', a2:'AS'},
       {t:'da', a:'BH', d:34, w:'einwarpen', a2:'AS'},

       // The last four wings hang on the bombers and not on the kill chain:
       // measured in v394, our own side wiped all nine wings by second 50
       // and the run from 35 to 78 was flown through an empty field - with
       // the player sitting out all four came through untouched, which is
       // the benchmark F161 set (an idle player gets a partial success at
       // most). Each of them comes down on the lane at the second its
       // bomber is on it.
       {t:'da', a:'D1', d:5,  w:'einwarpen', a2:'IN'},
       {t:'da', a:'D2', d:4,  w:'einwarpen', a2:'DU'},
       {t:'da', a:'D3', d:4,  w:'einwarpen', a2:'KL'},
       {t:'da', a:'D4', d:3,  w:'einwarpen', a2:'GE'},
       // The order moves along the wing: byId takes no '+', so one bomber at
       // a time (M30). Once hers is gone the hunters fall back to whatever
       // is nearest, which is why it is handed on.
       // Set at the first second, not when the bombers launch: the order
       // is rolled per ship as it is set down (hunter), so a wing already in
       // the field when it comes keeps none. Measured in v394 that way:
       // three of nine wings had hunters and all four bombers came through
       // with the player sitting out.
       {t:'sek', a:1, w:'jagd', a2:'D1'},
       {t:'verlaesst', a:'D1', w:'jagd', a2:'D2'},
       {t:'vernichtet', a:'D1', w:'jagd', a2:'D2'},
       {t:'verlaesst', a:'D2', w:'jagd', a2:'D3'},
       {t:'vernichtet', a:'D2', w:'jagd', a2:'D3'},
       {t:'verlaesst', a:'D3', w:'jagd', a2:'D4'},
       {t:'vernichtet', a:'D3', w:'jagd', a2:'D4'},
       // The Thoths once the first bombers are away.
       {t:'da', a:'D1', d:6, w:'einwarpen', a2:'VI'},
       // In the original she arrives when Alpha 1 is near the node, which
       // here is the last stretch of the bombers' run.
       {t:'da', a:'D1', d:8, w:'einwarpen', a2:'PR'},
       // Her order. A Hercules does not kill a destroyer, a weapons
       // subsystem it can - and that is what takes her off the Bastion.
       // col: her own mark is the red of an enemy, this order is a disable
       // (F151), so it names its colour itself.
       {t:'da', a:'PR', d:2, w:'nebenziel', a2:'Take out the Prophecy\'s weapons',
        kurz:'Prophecy weapons', zu:'PR', col:'disable'},
       {t:'subsystem', a:'PR', b:'weapons', w:'nebenOk',
        a2:'The Prophecy is disarmed', fuer:'Prophecy weapons'},
       // The end: every bomber is off the field, through the node or dead -
       // anzahlUnter reads either case, so no path leaves the mission
       // hanging. It only fires once all four have been in the field and
       // nothing of theirs is still queued.
       {t:'anzahlUnter', a:'D1+D2+D3+D4', b:1, w:'zielEnde',
        a2:'The Harbinger bombers are accounted for'},
       {t:'anzahlUnter', a:'D1+D2+D3+D4', b:1, w:'nachschub', a2:'aus'},
       // F163 (Silvio, 1.12.2026): "Der Spieler sollte erst nachdem die Ursas
       // alle durch den Knoten gesprungen sind, am Knoten abspringen koennen
       // [...] daher sollte der Button erst auftauchen, wenn die Ursas raus
       // sind." So the mission does not withdraw here: the field stays as it
       // is, the Prophecy stays with it, and he has to fly the last stretch
       // himself. The jump ends it when he reaches the node.
       {t:'anzahlUnter', a:'D1+D2+D3+D4', b:1, d:2, w:'absprung', a2:'SO',
        kurz:'Sol node', knoten:'SO'},
       // The net, far beyond what the run needs - a time net that fires
       // early takes the real trigger's place and the mission looks broken
       // (Silvio, 19.11.2026). It is the only way out of a run in which the
       // player never flies to his node.
       {t:'sek', a:420, w:'abzug', a2:''}
     ]},

  // FS1 rebuild round 4 (F219): Tenderizer (fs1/sm2-05a), factor 0.27.
  // Alpha and Beta patrol ahead of the Galatea. Six Cerberus sentry guns
  // stand ours until the first one is scanned: they were reprogrammed and
  // turn on us (Silvio 19.12.2026, card). Anubis pairs come and go; the field
  // clear, the Galatea jumps in and runs for the Beta Aquilae node under
  // Osiris bombers, Anubis and Seths, at last the cruiser Mauler rams her.
  17:{name:'Tenderizer', era:'fs1', orig:15, mass:0.27, ship:'fiherc', fac:'hol', o:'clear', live:30,
      start:[283.2, 228.5],
      nodes:[{id:'BA', x:644.2, y:279.0, label:'Beta Aquilae Jump Node'}],
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 19.12.2026: Spieler muss taetig werden (wie M7)', 'pruefung:ende:kaempfer':'Silvio 19.12.2026: Spieler muss taetig werden (wie M7)'}, namen:{W:'Alpha 2+Alpha 3', WB:'Beta', S1:'GTSG Cerberus 11', S2:'GTSG Cerberus 13', S3:'GTSG Cerberus 17',
                       S4:'GTSG Cerberus 12', S5:'GTSG Cerberus 14', S6:'GTSG Cerberus 18', AR:'Aries', LE:'Leo', GE:'Gemini',
                       LB:'Libra', LB2:'Libra#2', GA:'Galatea', SC:'Scorpio', SC2:'Scorpio#2', VI:'Virgo', VI2:'Virgo#2',
                       CN:'Cancer', CN2:'Cancer#2', CN3:'Cancer#3', TA:'Taurus', TA2:'Taurus#2', TA3:'Taurus#3', MA:'Mauler'}},
      ziel:'Inspect the sentry guns',
      zielKurz:'Scan sentry guns', zielCol:'none', zielZu:'S1+S2+S3+S4+S5+S6',
      brief:{text:'You\'re scouting ahead of the Galatea. Hammer of Light fanatics are desperate '+
                  'and will likely try to ambush her. Inspect the sentry guns in the area, then '+
                  'protect the Galatea until she jumps out.',
             ziele:['Inspect the sentry guns', 'Protect the Galatea until she jumps out']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:269.2, y:217.1, bef:{t:'wp', p:[[299.5,225.9],[551.9,225.9]]}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:272.2, y:241.2, bef:{t:'wp', p:[[299.5,247.8],[551.9,247.8]]}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', x:197.6, y:337.8, bef:{t:'wp', p:[[214.7,363.3],[278.4,363.3],[356.5,363.3],[434.7,363.3],[526.0,363.3]], loop:true}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', x:180.0, y:351.0, bef:{t:'wp', p:[[214.7,375.2],[278.4,375.2],[356.5,375.2],[434.7,375.2],[526.0,375.2]], loop:true}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', x:177.0, y:324.7, bef:{t:'wp', p:[[214.7,351.0],[278.4,351.0],[356.5,351.0],[434.7,351.0],[526.0,351.0]], loop:true}},
       {id:'S1', c:'sg', n:1, spr:'sgcerberus', side:'ally', noShield:true, scan:true, x:568.6, y:164.8, label:'GTSG Cerberus 11'},
       {id:'S2', c:'sg', n:1, spr:'sgcerberus', side:'ally', noShield:true, scan:true, x:586.2, y:182.0, label:'GTSG Cerberus 13'},
       {id:'S3', c:'sg', n:1, spr:'sgcerberus', side:'ally', noShield:true, scan:true, x:555.5, y:184.2, label:'GTSG Cerberus 17'},
       {id:'S4', c:'sg', n:1, spr:'sgcerberus', side:'ally', noShield:true, scan:true, x:577.4, y:441.0, label:'GTSG Cerberus 12'},
       {id:'S5', c:'sg', n:1, spr:'sgcerberus', side:'ally', noShield:true, scan:true, x:559.9, y:458.6, label:'GTSG Cerberus 14'},
       {id:'S6', c:'sg', n:1, spr:'sgcerberus', side:'ally', noShield:true, scan:true, x:584.0, y:471.8, label:'GTSG Cerberus 18'},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:491.8, y:269.8, bef:{t:'chase', z:'player+W'}},
       {id:'AR', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:491.8, y:287.3, bef:{t:'chase', z:'player+W'}},
       {id:'LE', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:423.3, y:269.8, bef:{t:'chase', z:'WB'}},
       {id:'LE', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:423.3, y:287.3, bef:{t:'chase', z:'WB'}},
       {id:'GE', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:408.8, y:313.7, bef:{t:'chase', z:'WB'}},
       {id:'GE', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:408.8, y:331.3, bef:{t:'chase', z:'WB'}},
       {id:'LB', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:470.7, y:252.2, bef:{t:'chase', z:'W'}},
       {id:'LB', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:470.7, y:269.8, bef:{t:'chase', z:'W'}},
       {id:'LB2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:470.7, y:252.2, bef:{t:'chase', z:'W'}},
       {id:'LB2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:470.7, y:269.8, bef:{t:'chase', z:'W'}},
       {id:'GA', c:'de', n:1, spr:'deorionright', noShield:true, side:'ally', wait:true, warpIn:true, x:155.0, y:279.0, home:true, stay:true, mark:'protect', label:'GTD Galatea',
        bef:{t:'wp', p:[[525.2,279.0],[566.4,279.0]]}},
       {id:'SC', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:252.2, bef:{t:'chase', z:'GA'}},
       {id:'SC', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:265.4, bef:{t:'chase', z:'GA'}},
       {id:'SC', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:283.0, bef:{t:'chase', z:'GA'}},
       {id:'SC', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:296.1, bef:{t:'chase', z:'GA'}},
       {id:'SC2', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:252.2, bef:{t:'chase', z:'GA'}},
       {id:'SC2', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:265.4, bef:{t:'chase', z:'GA'}},
       {id:'SC2', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:283.0, bef:{t:'chase', z:'GA'}},
       {id:'SC2', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:488.7, y:296.1, bef:{t:'chase', z:'GA'}},
       {id:'VI', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:425.9, y:313.7, bef:{t:'chase', z:'GA'}},
       {id:'VI', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:425.9, y:331.3, bef:{t:'chase', z:'GA'}},
       {id:'VI2', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:425.9, y:313.7, bef:{t:'chase', z:'GA'}},
       {id:'VI2', c:'bo', n:1, size:1, spr:'boosiris', wait:true, x:425.9, y:331.3, bef:{t:'chase', z:'GA'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:503.2, y:269.8, bef:{t:'none'}},
       {id:'CN', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:503.2, y:287.3, bef:{t:'none'}},
       {id:'CN2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:503.2, y:269.8, bef:{t:'none'}},
       {id:'CN2', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:503.2, y:287.3, bef:{t:'none'}},
       {id:'CN3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:503.2, y:269.8, bef:{t:'none'}},
       {id:'CN3', c:'fi', n:1, size:1, spr:'fianubis', wait:true, x:503.2, y:287.3, bef:{t:'none'}},
       {id:'TA', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:261.0, bef:{t:'none'}},
       {id:'TA', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:279.0, bef:{t:'none'}},
       {id:'TA', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:296.1, bef:{t:'none'}},
       {id:'TA2', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:261.0, bef:{t:'none'}},
       {id:'TA2', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:279.0, bef:{t:'none'}},
       {id:'TA2', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:296.1, bef:{t:'none'}},
       {id:'TA3', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:261.0, bef:{t:'none'}},
       {id:'TA3', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:279.0, bef:{t:'none'}},
       {id:'TA3', c:'fi', n:1, size:1, spr:'fiseth', wait:true, x:523.0, y:296.1, bef:{t:'none'}},
       {id:'MA', c:'cr', n:1, spr:'craten', noShield:true, wait:true, warpIn:true, x:558.5, y:59.0, mark:'destroy', label:'PVC Mauler', bef:{t:'ram', z:'GA'}}
     ], ev:[
       // the first sentry gun scanned: all six were reprogrammed and turn on us
       {t:'gescannt', a:'S1', w:'merken', a2:'hack'}, {t:'gescannt', a:'S2', w:'merken', a2:'hack'},
       {t:'gescannt', a:'S3', w:'merken', a2:'hack'}, {t:'gescannt', a:'S4', w:'merken', a2:'hack'},
       {t:'gescannt', a:'S5', w:'merken', a2:'hack'}, {t:'gescannt', a:'S6', w:'merken', a2:'hack'},
       {t:'gemerkt', a:'hack', w:'zielerfuellt', a2:'Someone reprogrammed the sentries'},
       {t:'gemerkt', a:'hack', w:'seite', a2:'S1'}, {t:'gemerkt', a:'hack', w:'seite', a2:'S2'},
       {t:'gemerkt', a:'hack', w:'seite', a2:'S3'}, {t:'gemerkt', a:'hack', w:'seite', a2:'S4'},
       {t:'gemerkt', a:'hack', w:'seite', a2:'S5'}, {t:'gemerkt', a:'hack', w:'seite', a2:'S6'},
       {t:'gemerkt', a:'hack', d:1, w:'befehl', wa:'W+WB', bef:{t:'none'}},
       // the ambush: Aries 3 s (original 5) after the scan, Leo 3 s after them, Gemini 5 s (original 8), Libra 3 s after Leo
       {t:'gemerkt', a:'hack', d:3, w:'einwarpen', a2:'AR'},
       {t:'da', a:'AR', d:3, w:'einwarpen', a2:'LE'},
       {t:'da', a:'AR', d:5, w:'einwarpen', a2:'GE'},
       {t:'da', a:'LE', d:3, w:'einwarpen', a2:'LB'},
       {t:'alleZerstoert', a:'LB', wenn:{t:'da', a:'LB'}, w:'einwarpen', a2:'LB2'},
       {t:'da', a:'AR', d:20, w:'befehl', wa:'AR', bef:{t:'depart'}},
       {t:'da', a:'LE', d:25, w:'befehl', wa:'LE', bef:{t:'depart'}},
       {t:'da', a:'GE', d:20, w:'befehl', wa:'GE', bef:{t:'depart'}},
       // the area clear (sentries, Anubis gone): the Galatea 5 s (original 4 + 15) later
       {t:'alleZerstoert', a:'S1+S2+S3+S4+S5+S6+AR+LE+GE+LB+LB2', wenn:{t:'da', a:'LB2'}, d:5, w:'einwarpen', a2:'GA'},
       {t:'da', a:'GA', w:'ziel', a2:'Protect the Galatea until she jumps out', kurz:'Galatea', zu:'GA'},
       {t:'da', a:'GA', w:'befehl', wa:'W+WB', bef:{t:'guard', z:'GA'}},
       {t:'da', a:'GA', d:5, w:'einwarpen', a2:'SC'},
       {t:'alleZerstoert', a:'SC', wenn:{t:'da', a:'SC'}, w:'einwarpen', a2:'SC2'},
       {t:'da', a:'GA', d:10, w:'einwarpen', a2:'VI'},
       {t:'alleZerstoert', a:'VI', wenn:{t:'da', a:'VI'}, w:'einwarpen', a2:'VI2'},
       {t:'anzahlUnter', a:'VI', b:2, wenn:{t:'da', a:'VI'}, w:'einwarpen', a2:'CN'},
       {t:'alleZerstoert', a:'CN', wenn:{t:'da', a:'CN'}, w:'einwarpen', a2:'CN2'},
       {t:'alleZerstoert', a:'CN2', wenn:{t:'da', a:'CN2'}, w:'einwarpen', a2:'CN3'},
       {t:'da', a:'CN', d:3, w:'einwarpen', a2:'TA'},
       {t:'alleZerstoert', a:'TA', wenn:{t:'da', a:'TA'}, w:'einwarpen', a2:'TA2'},
       {t:'alleZerstoert', a:'TA2', wenn:{t:'da', a:'TA2'}, w:'einwarpen', a2:'TA3'},
       // Cancer down (all three waves): the Mauler 5 s (original 15) later, on a ram course
       {t:'alleZerstoert', a:'CN+CN2+CN3', wenn:{t:'da', a:'CN3'}, d:5, w:'einwarpen', a2:'MA'},
       // the Galatea jumps on the spot 6 s (original 23) after the last of the bombers, Cancer and the Mauler
       {t:'alleZerstoert', a:'SC+SC2+VI+VI2+CN+CN2+CN3+MA', wenn:[{t:'da', a:'SC2'}, {t:'da', a:'VI2'}, {t:'da', a:'MA'}], d:6, w:'raus', a2:'GA'},   // departure location hyperspace in the original
       {t:'rumpfUnter', a:'GA', b:50, w:'merken', a2:'weak'},
       {t:'verlaesst', a:'GA', solange:{t:'gemerkt', a:'weak'}, w:'zielerfuellt', a2:'The Galatea jumped out'},
       {t:'verlaesst', a:'GA', wenn:{t:'gemerkt', a:'weak'}, w:'zielteil', a2:'The Galatea jumped out badly damaged'},
       {t:'vernichtet', a:'GA', w:'zielverfehlt', a2:'The Galatea is lost'},
       // the end: the Galatea gone, either way
       {t:'alleZerstoert', a:'GA', wenn:{t:'da', a:'GA'}, d:2, w:'abzug', a2:'', hold:true}
     ]},

  // FS1 rebuild round 4 (F219): Shell Game (fs1/sm2-06a), factor 0.28.
  // Four Shivan freighters and two Azrael transports by the SD Eva. The
  // freighters drop their cargo (abwerfen) and run for the Vega node, the
  // Eva jumps out at the first drop (Silvio 19.12.2026: scenery a little
  // longer). Scorpion wings jump in beside us. Arjuna and Bheema down and no
  // container lost: Harmon and Marcos take the two SC 5. Dobbs and Stern dock
  // at the SAC 2 and are blown up with them, as in the original (Silvio
  // 19.12.2026, exception to rule 4). Epsilon comes on its own (Silvio
  // 19.12.2026: mission reinforcements arrive by themselves).
  18:{name:'Shell Game', era:'fs1', orig:16, mass:0.28, ship:'fiherc', fac:'hol', o:'clear', live:30,
      start:[97.0,442.3],
      nodes:[{id:'VG', x:490.0, y:52.4, label:'Vega Jump Node'}],
      abgleich:{namen:{W:'Alpha 2+Alpha 3', WB:'Beta', DL:'Delta', EP:'Epsilon', EV:'Eva',
                       F1:'Lucifuge', F2:'Moloch', F3:'Ashtaroth', F4:'Ba\'al',
                       K1:'Shivan Cargo 1', K2:'Shivan Cargo 2', K3:'Shivan Cargo 3', K4:'Shivan Cargo 4',
                       LG:'Legion', BL:'Belial', RA:'Rama', KR:'Krishna', AJ:'Arjuna', BH:'Bheema',
                       HA:'GTT Harmon', MA:'GTT Marcos', DO:'GTT Dobbs', ST:'GTT Stern'}},
      brief:{text:'Shivan freighters and transports are gathering in this system. Destroy the '+
                  'transports and the freighters. The freighters will drop their cargo; Intelligence '+
                  'wants it intact, so don\'t fire on the containers. Our transports will come in to collect them.',
             ziele:['Destroy the Shivan transports', 'Destroy the Shivan freighters', 'Protect the Shivan cargo']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:77.7, y:446.3, bef:{t:'none'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:69.4, y:453.3, bef:{t:'none'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', x:123.8, y:436.2, bef:{t:'chase', z:'LG'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', x:112.8, y:441.0, bef:{t:'chase', z:'LG'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', x:95.7, y:447.2, bef:{t:'chase', z:'LG'}},
       {id:'DL', c:'bo', n:1, size:1, spr:'boathena', side:'ally', x:80.8, y:363.7, bef:{t:'chase', z:'BL+LG'}},
       {id:'DL', c:'bo', n:1, size:1, spr:'boathena', side:'ally', x:72.9, y:363.7, bef:{t:'chase', z:'BL+LG'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:49.2, y:363.7, bef:{t:'guard', z:'player'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:43.0, y:370.8, bef:{t:'guard', z:'player'}},
       {id:'EP', c:'fi', n:1, size:1, spr:'fivalyrie', side:'ally', x:35.1, y:357.6, bef:{t:'guard', z:'player'}},
       // the Eva: scenery, never fires and cannot be touched
       {id:'EV', c:'de', n:1, spr:'dedemon', fac:'shivan', invuln:true, noFire:true, noShield:true, still:true, x:709.6, y:256.2, label:'SD Eva'},
       {id:'F1', c:'fr', n:1, spr:'frmephisto', fac:'shivan', noShield:true, mark:'destroy', loose:true, x:764.0, y:443.7, bef:{t:'stay'}, label:'SFr Lucifuge'},
       {id:'F2', c:'fr', n:1, spr:'frmephisto', fac:'shivan', noShield:true, mark:'destroy', loose:true, x:743.8, y:401.5, bef:{t:'stay'}, label:'SFr Moloch'},
       {id:'F3', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', noShield:true, mark:'destroy', loose:true, x:702.6, y:427.9, bef:{t:'stay'}, label:'SFr Ashtaroth'},
       {id:'F4', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', noShield:true, mark:'destroy', loose:true, x:753.5, y:366.4, bef:{t:'stay'}, label:'SFr Ba\'al'},
       {id:'K1', c:'fc', n:1, spr:'fcsc5', fac:'shivan', noShield:true, mark:'protect', ride:'F1', loose:true, label:'Shivan Cargo 1'},
       {id:'K2', c:'fc', n:1, spr:'fcsc5', fac:'shivan', noShield:true, mark:'protect', ride:'F2', loose:true, label:'Shivan Cargo 2'},
       {id:'K3', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, mark:'protect', ride:'F3', loose:true, label:'Shivan Cargo 3'},
       {id:'K4', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, mark:'protect', ride:'F4', loose:true, label:'Shivan Cargo 4'},
       {id:'LG', c:'tr', n:1, spr:'trazrael', fac:'shivan', noShield:true, mark:'destroy', x:578.3, y:351.9, bef:{t:'wp', p:[[505.0,94.1]]}, label:'ST Legion'},
       {id:'BL', c:'tr', n:1, spr:'trazrael', fac:'shivan', noShield:true, mark:'destroy', x:565.6, y:331.3, bef:{t:'wp', p:[[474.2,94.1]]}, label:'ST Belial'},
       {id:'RA', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan', wait:true, at:'WB', atSide:-40, bef:{t:'chase', z:'WB'}},
       {id:'KR', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan', wait:true, at:'W', atSide:-40, bef:{t:'chase', z:'W'}},
       {id:'AJ', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan', wait:true, at:'player', atSide:-40},
       {id:'BH', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan', wait:true, at:'WB', atSide:40},
       {id:'HA', c:'tr', n:1, spr:'trelysium', side:'ally', noShield:true, wait:true, warpIn:true, x:715.7, y:467.4,
        dockTo:'K1', dockHold:5, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTT Harmon'},
       {id:'MA', c:'tr', n:1, spr:'trelysium', side:'ally', noShield:true, wait:true, warpIn:true, x:695.5, y:379.6,
        dockTo:'K2', dockHold:5, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTT Marcos'},
       {id:'DO', c:'tr', n:1, spr:'trelysium', side:'ally', noShield:true, wait:true, warpIn:true, x:654.3, y:427.9,
        dockTo:'K3', dockHold:2, dockLabel:'LOADING', dockStay:true, jumpIfEmpty:true, label:'GTT Dobbs'},
       {id:'ST', c:'tr', n:1, spr:'trelysium', side:'ally', noShield:true, wait:true, warpIn:true, x:705.2, y:340.0,
        dockTo:'K4', dockHold:2, dockLabel:'LOADING', dockStay:true, dockLater:true, jumpIfEmpty:true, label:'GTT Stern'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Legion', kurz:'Legion', zu:'LG', col:'destroy'},
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Belial', kurz:'Belial', zu:'BL', col:'destroy'},
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Shivan freighters', kurz:'Freighters', zu:'F1+F2+F3+F4', soll:4, zaehl:'vernichtet', col:'destroy'},
       // Rama 5 s (original 15 after the chatter) beside Beta, Krishna 4 s (original 11) after Rama beside Alpha
       {t:'sek', a:5, w:'einwarpen', a2:'RA'},
       {t:'da', a:'RA', d:4, w:'einwarpen', a2:'KR'},
       {t:'da', a:'RA', d:1, w:'befehl', wa:'WB', bef:{t:'chase', z:'RA'}},
       {t:'da', a:'KR', d:1, w:'befehl', wa:'W', bef:{t:'chase', z:'KR'}},
       // the drops: after 10 s (original 30) or 2 s after Rama / Krishna; the Asmodeus 3 s after the Mephisto
       {t:'sek', a:10, w:'merken', a2:'dropL'},
       {t:'alleZerstoert', a:'RA', wenn:{t:'da', a:'RA'}, d:2, w:'merken', a2:'dropL'},
       {t:'sek', a:10, w:'merken', a2:'dropM'},
       {t:'alleZerstoert', a:'KR', wenn:{t:'da', a:'KR'}, d:2, w:'merken', a2:'dropM'},
       {t:'gemerkt', a:'dropL', w:'abwerfen', a2:'F1'},
       {t:'gemerkt', a:'dropL', d:3, w:'abwerfen', a2:'F3'},
       {t:'gemerkt', a:'dropM', w:'abwerfen', a2:'F2'},
       {t:'gemerkt', a:'dropM', d:3, w:'abwerfen', a2:'F4'},
       {t:'gemerkt', a:'dropL', d:2, w:'befehl', wa:'F1', bef:{t:'depart', node:'VG'}},
       {t:'gemerkt', a:'dropL', d:5, w:'befehl', wa:'F3', bef:{t:'depart', node:'VG'}},
       {t:'gemerkt', a:'dropM', d:2, w:'befehl', wa:'F2', bef:{t:'depart', node:'VG'}},
       {t:'gemerkt', a:'dropM', d:5, w:'befehl', wa:'F4', bef:{t:'depart', node:'VG'}},
       {t:'gemerkt', a:'dropL', w:'raus', a2:'EV'},
       {t:'gemerkt', a:'dropM', w:'raus', a2:'EV'},
       // the transports turn on Alpha and Beta 3 s after the first drop
       {t:'gemerkt', a:'dropL', d:3, w:'befehl', wa:'LG', bef:{t:'chase', z:'player+W'}},
       {t:'gemerkt', a:'dropL', d:3, w:'befehl', wa:'BL', bef:{t:'chase', z:'WB'}},
       {t:'alleZerstoert', a:'KR', wenn:[{t:'da', a:'KR'}, {t:'gemerkt', a:'dropL'}], w:'befehl', wa:'W', bef:{t:'chase', z:'F1+F2+F3+F4'}},
       // the cargo button 3 s (original 7) after the first drop
       {t:'gemerkt', a:'dropL', d:3, w:'ziel', a2:'Protect the Shivan cargo', kurz:'Shivan cargo', zu:'K1+K2+K3+K4', soll:4, zaehl:'gesichert'},
       {t:'vernichtet', a:'K1', w:'merken', a2:'cargoLost'}, {t:'vernichtet', a:'K2', w:'merken', a2:'cargoLost'},
       {t:'vernichtet', a:'K3', w:'merken', a2:'cargoLost'}, {t:'vernichtet', a:'K4', w:'merken', a2:'cargoLost'},
       // Arjuna 5 s (original 16) after the Legion, Bheema 6 s (original 18) after the Belial
       {t:'vernichtet', a:'LG', w:'nebenOk', a2:'The Legion is destroyed', fuer:'Legion'},
       {t:'vernichtet', a:'BL', w:'nebenOk', a2:'The Belial is destroyed', fuer:'Belial'},
       {t:'vernichtet', a:'LG', d:5, w:'einwarpen', a2:'AJ'},
       {t:'vernichtet', a:'BL', d:6, w:'einwarpen', a2:'BH'},
       {t:'alleZerstoert', a:'F1+F2+F3+F4', w:'nebenEnde', a2:'', fuer:'Freighters'},
       // our transports: Arjuna and Bheema down and no container lost
       {t:'alleZerstoert', a:'AJ+BH', wenn:[{t:'da', a:'AJ'}, {t:'da', a:'BH'}], solange:{t:'gemerkt', a:'cargoLost'}, d:3, w:'einwarpen', a2:'HA'},
       {t:'da', a:'HA', d:2, w:'einwarpen', a2:'MA'},
       // Dobbs 3 s after Marcos (original: 2 s after Marcos left - shortened, rule 4)
       {t:'da', a:'MA', d:3, w:'einwarpen', a2:'DO'},
       {t:'da', a:'DO', d:1, w:'einwarpen', a2:'ST'},
       {t:'angedockt', a:'HA', w:'merken', a2:'secured:K1'},
       {t:'angedockt', a:'MA', w:'merken', a2:'secured:K2'},
       {t:'angedockt', a:'DO', w:'merken', a2:'secured:K3'},
       {t:'angedockt', a:'ST', w:'merken', a2:'secured:K4'},
       // the traps (Silvio 19.12.2026: as in the original)
       {t:'angedockt', a:'DO', d:4, w:'zerstoeren', a2:'K3'},
       {t:'angedockt', a:'DO', d:4, w:'zerstoeren', a2:'DO'},
       {t:'alleZerstoert', a:'DO', wenn:{t:'da', a:'DO'}, d:3, w:'andocken', a2:'ST'},
       {t:'angedockt', a:'ST', d:5, w:'zerstoeren', a2:'K4'},
       {t:'angedockt', a:'ST', d:5, w:'zerstoeren', a2:'ST'},
       // the cargo settled: Stern gone, or a container lost before Harmon came
       {t:'alleZerstoert', a:'ST', wenn:{t:'da', a:'ST'}, d:2, w:'merken', a2:'cargoEnd'},
       {t:'gemerkt', a:'cargoLost', solange:{t:'da', a:'HA'}, w:'merken', a2:'cargoEnd'},
       // the end
       {t:'alleZerstoert', a:'LG+BL+F1+F2+F3+F4+RA+KR+AJ+BH', wenn:[{t:'da', a:'AJ'}, {t:'da', a:'BH'}, {t:'gemerkt', a:'cargoEnd'}], w:'zielEnde', a2:'The cargo operation is over'},
       {t:'alleZerstoert', a:'LG+BL+F1+F2+F3+F4+RA+KR+AJ+BH', wenn:[{t:'da', a:'AJ'}, {t:'da', a:'BH'}, {t:'gemerkt', a:'cargoEnd'}], d:3, w:'abzug', a2:'', hold:true}
     ]},


  // FS1 rebuild round 4 (F219): Enter the Dragon (fs1/sm2-07a), factor 0.49.
  // A Shivan repair depot in Deneb: the cruiser Shakti, sentry guns, cargo,
  // damaged fighters and the Dragon Arjuna 1. Alpha disables Arjuna 1 (no
  // subsystems on a fighter: under 20 % hull she is dead in space and held
  // there, Silvio 19.12.2026), the Charon takes her; Beta's Medusas go for
  // the Shakti. Delta comes on its own after 15 s (Silvio 19.12.2026), no
  // bonus. The Morkali casts off and leaves, the Lorkonius swaps Cargo 5 for
  // Cargo 1 and leaves. No cargo button (as the original).
  19:{name:'Enter the Dragon', era:'fs1', orig:17, mass:0.49, ship:'fiulysses', pri:'dadv', fac:'hol', o:'clear', live:30,
      start:[61.5,233.8],
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 22.12.2026: Spieler muss taetig werden (wie M7, M16, M17, M20)'}, namen:{W:'Alpha 2+Alpha 3', WB:'Beta', DL:'Delta', CH:'Charon', SH:'Shakti', DR:'Arjuna 1',
                       RA:'Rama', VS:'Vishnu', IN:'Indra 1', IN2:'Indra 2',
                       K1:'Cargo 1', K2:'Cargo 2', K3:'Cargo 3', K4:'Cargo 4', K5:'Cargo 5',
                       G1:'Sentry 1', G2:'Sentry 2', G3:'Sentry 3', G4:'Sentry 4', G5:'Sentry 5', G6:'Sentry 6',
                       MK:'Morkali', LK:'Lorkonius'}},
      ziel:'Destroy the cruiser Shakti',
      zielKurz:'Shakti', zielZu:'SH',
      brief:{text:'For our upcoming operation we need to capture a Shivan fighter. This fighter is designated '+
                  'Arjuna 1, a Dragon class fighter, guarding a Shivan repair depot in Deneb. The Shivan cruiser '+
                  'Shakti is guarding the area as well. Destroy the Shakti and disable Arjuna 1. The GTS Charon '+
                  'will then come in and take the fighter.',
             ziele:['Destroy the Shakti', 'Disable and capture Arjuna 1']}, u:[
       {id:'W', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:53.1, y:245.6, bef:{t:'guard', z:'WB'}},
       {id:'W', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:35.6, y:223.7, bef:{t:'guard', z:'WB'}},
       {id:'WB', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:61.5, y:212.7, bef:{t:'chase', z:'SH'}},
       {id:'WB', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:49.2, y:203.9, bef:{t:'chase', z:'SH'}},
       {id:'WB', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:35.1, y:195.1, bef:{t:'chase', z:'SH'}},
       {id:'SH', c:'cr', n:1, spr:'crcain', fac:'shivan', noShield:true, still:true, mark:'destroy', x:668.7, y:233.8, label:'SC Shakti'},
       // damaged and held at the capture floor; under 20 % dead in space (kulisse)
       {id:'DR', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', hurt:0.6, capture:true, mark:'disable', x:653.8, y:223.2, bef:{t:'guard', z:'SH'}, label:'SF Arjuna 1'},
       {id:'RA', c:'fi', n:1, size:2, spr:'fibasilisk', fac:'shivan', x:635.4, y:223.7, bef:{t:'guard', z:'SH'}},
       {id:'VS', c:'fi', n:1, size:1, spr:'fiscorpion', fac:'shivan', hurt:0.57, x:573.9, y:144.6, bef:{t:'guard', z:'SH'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', hurt:0.36, x:729.8, y:243.4, bef:{t:'guard', z:'SH'}},
       {id:'IN2', c:'bo', n:1, size:1, spr:'boshaitan', fac:'shivan', hurt:0.75, x:750.4, y:225.9, bef:{t:'guard', z:'SH'}},
       {id:'G1', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:636.3, y:190.7},
       {id:'G2', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:636.3, y:278.6},
       {id:'G3', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:707.8, y:190.7},
       {id:'G4', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:710.0, y:278.6},
       {id:'G5', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:674.9, y:138.9},
       {id:'G6', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:675.8, y:325.1},
       {id:'K1', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, noWarp:true, x:573.9, y:261.0},
       {id:'K2', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, noWarp:true, x:762.3, y:366.8},
       {id:'K3', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, noWarp:true, x:750.9, y:199.5},
       {id:'K4', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, noWarp:true, x:511.6, y:190.3},
       {id:'MK', c:'tr', n:1, spr:'trazrael', fac:'shivan', noShield:true, x:735.5, y:269.8, bef:{t:'stay'}, label:'ST Morkali'},
       {id:'LK', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', noShield:true, x:597.2, y:296.1, bef:{t:'wp', p:[[527.8,296.1]]},
        dockTo:'K1', dockLater:true, dockHold:3, escape:0.2, escWarp:true, label:'SFr Lorkonius'},
       {id:'K5', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, ride:'LK', loose:true, label:'Cargo 5'},
       {id:'DL', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', wait:true, warpIn:true, at:'DR', atBack:120, bef:{t:'chase', z:'DR+SH'}},
       {id:'CH', c:'tr', n:1, spr:'sucentaur', side:'ally', mark:'protect', wait:true, warpIn:true, at:'player', atBack:-40,
        dockTo:'DR', dockHold:4, dockLabel:'SECURING', jumpIfEmpty:true, label:'GTS Charon'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Disable and capture Arjuna 1', kurz:'Arjuna 1', zu:'DR', col:'disable'},
       // Delta on its own after 15 s (original 45, from then on callable), or as the Shakti dies
       {t:'sek', a:15, w:'einwarpen', a2:'DL'},
       {t:'vernichtet', a:'SH', w:'einwarpen', a2:'DL'},
       // the Morkali casts off after 20 s (original 64) and leaves
       {t:'sek', a:20, w:'befehl', wa:'MK', bef:{t:'depart'}},
       // the Lorkonius: sets Cargo 5 down, takes Cargo 1 and leaves
       {t:'wegEnde', a:'LK', d:2, w:'abwerfen', a2:'LK'},
       {t:'wegEnde', a:'LK', d:4, w:'andocken', a2:'LK'},
       // Arjuna 1 under 20 %: dead in space, held there (Silvio 19.12.2026)
       {t:'rumpfUnter', a:'DR', b:20, w:'kulisse', a2:'DR'},
       {t:'rumpfUnter', a:'DR', b:20, w:'merken', a2:'dis'},
       {t:'gemerkt', a:'dis', w:'befehl', wa:'W', bef:{t:'chase', z:'SH'}},
       {t:'gemerkt', a:'dis', w:'befehl', wa:'DL', bef:{t:'chase', z:'SH'}},
       // the Charon 4 s (original 10) after, beside Alpha 1
       {t:'gemerkt', a:'dis', d:4, w:'einwarpen', a2:'CH'},
       {t:'angedockt', a:'CH', w:'kapern', a2:'DR'},
       {t:'genommen', a:'DR', w:'nebenOk', a2:'Arjuna 1 is ours', fuer:'Arjuna 1'},
       {t:'vernichtet', a:'CH', solange:{t:'genommen', a:'DR'}, w:'nebenFail', a2:'The Charon is lost', fuer:'Arjuna 1'},
       {t:'vernichtet', a:'CH', solange:{t:'genommen', a:'DR'}, w:'merken', a2:'chLost'},
       {t:'verlaesst', a:'CH', solange:{t:'genommen', a:'DR'}, w:'nebenFail', a2:'The Charon left without Arjuna 1', fuer:'Arjuna 1'},
       {t:'verlaesst', a:'CH', solange:{t:'genommen', a:'DR'}, w:'merken', a2:'chLost'},
       {t:'genommen', a:'DR', w:'merken', a2:'drDone'},
       {t:'gemerkt', a:'chLost', w:'merken', a2:'drDone'},
       // Shakti down: Beta leaves 5 s later; Delta 2 s (original 8) after both are settled
       {t:'vernichtet', a:'SH', w:'zielerfuellt', a2:'The Shakti is destroyed'},
       {t:'vernichtet', a:'SH', d:5, w:'befehl', wa:'WB', bef:{t:'depart'}},
       {t:'vernichtet', a:'SH', wenn:{t:'gemerkt', a:'drDone'}, d:2, w:'befehl', wa:'DL', bef:{t:'depart'}},
       // the end: both buttons settled
       {t:'vernichtet', a:'SH', wenn:{t:'gemerkt', a:'drDone'}, d:4, w:'abzug', a2:'', hold:true}
     ]},

  // FS1 rebuild round 4 (F219): Playing Judas (fs1/sm2-08a), factor 0.12.
  // The player alone in the captured Dragon, with Terran weapons (Silvio
  // 19.12.2026), at a Shivan staging point by a Vega node. Unseen as long as
  // he does not hit one of theirs (disguise; no distance rule, Silvio
  // 19.12.2026). Kali, Durga, Ratri, Genma and the Eva arrive one after the
  // other and leave by the escape vector; the Durgas and Ratris take the
  // cargo. Last the Lucifer, invulnerable and silent, scanned point by
  // point. Found out with the Lucifer in the field: three Manticores
  // (original six, halved by Silvio 19.12.2026) beside her. The mission ends
  // by itself once all scan buttons are settled (Silvio 19.12.2026).
  20:{name:'Playing Judas', era:'fs1', orig:18, mass:0.12, ship:'fidragon', pri:['avenger','prom1'], sec:'interceptor',
      fac:'hol', o:'clear', live:30, disguise:true, noSupport:true,
      start:[35.1,252.2],
      nodes:[{id:'VG', x:458.0, y:252.2, label:'Vega Jump Node'}],
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 19.12.2026: Spieler muss taetig werden (wie M7)', 'pruefung:ende:kaempfer':'Silvio 19.12.2026: Spieler muss taetig werden (wie M7)'}, namen:{AJ1:'Arjuna 1', AJ2:'Arjuna 2', AJ3:'Arjuna 3', G1:'Sentry 1', G2:'Sentry 2', G3:'Sentry 3', G4:'Sentry 4',
                       C1:'Cargo 1', C2:'Cargo 2', C3:'Cargo 3', C4:'Cargo 4', KA1:'Kali 1', KA2:'Kali 2', KA3:'Kali 3',
                       DU1:'Durga 1', DU2:'Durga 2', RT1:'Ratri 1', RT2:'Ratri 2', GE1:'Genma 1', GE2:'Genma 2',
                       EV:'Eva', LU:'Lucifer', RA:'Rama'}},
      brief:{text:'The Shivan fighter captured in our last operation has been fitted with a Terran cockpit and '+
                  'Terran weapons. Fly it into a major Shivan staging point and scan their warships and supply '+
                  'ships. The Shivans will take you for one of their own as long as you hold your fire. Once you '+
                  'fire, your cover is blown.',
             ziele:['Scan the Shivan warships', 'Scan the Shivan supply ships', 'Scan the Shivan cargo']}, u:[
       {id:'AJ1', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', x:315.3, y:203.9, bef:{t:'wp', p:[[315.3,203.9],[430.3,203.9],[430.3,252.2],[315.3,252.2]], loop:true}},
       {id:'AJ2', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', x:426.8, y:304.9, bef:{t:'wp', p:[[426.8,304.9],[333.7,304.9],[333.7,269.8],[426.8,269.8]], loop:true}},
       {id:'AJ3', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', x:373.2, y:173.2, bef:{t:'wp', p:[[373.2,173.2],[483.0,173.2],[483.0,331.3],[373.2,331.3]], loop:true}},
       // F222: cargo and sentry guns stand above and below the lane of the Eva and the Lucifer,
       // whose vortex (not their middle) opens in the node
       {id:'G1', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:252.0, y:168.0},
       {id:'G2', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:265.2, y:350.0},
       {id:'G3', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:449.2, y:172.0},
       {id:'G4', c:'sg', n:1, spr:'sgtrident', fac:'shivan', noShield:true, x:466.3, y:340.0},
       {id:'C1', c:'fc', n:1, spr:'fcsc5', fac:'shivan', noShield:true, noWarp:true, scan:true, x:417.6, y:166.0, label:'Cargo 1'},
       {id:'C2', c:'fc', n:1, spr:'fcsc5', fac:'shivan', noShield:true, noWarp:true, scan:true, x:395.2, y:350.0, label:'Cargo 2'},
       {id:'C3', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, noWarp:true, scan:true, x:364.5, y:140.0, label:'Cargo 3'},
       {id:'C4', c:'fc', n:1, spr:'fcsac2', fac:'shivan', noShield:true, noWarp:true, scan:true, x:342.5, y:376.0, label:'Cargo 4'},
       {id:'KA1', c:'tr', n:1, spr:'trazrael', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:483.0, y:225.9, bef:{t:'wp', p:[[265.7,225.9]], dep:0}, label:'ST Kali 1'},
       {id:'KA2', c:'tr', n:1, spr:'trazrael', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:496.2, y:252.2, bef:{t:'wp', p:[[265.7,252.2]], dep:0}, label:'ST Kali 2'},
       {id:'KA3', c:'tr', n:1, spr:'trazrael', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:483.0, y:278.6, bef:{t:'wp', p:[[265.7,278.6]], dep:0}, label:'ST Kali 3'},
       {id:'DU1', c:'fr', n:1, spr:'frmephisto', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:491.8, y:212.7,
        dockTo:'C1', dockHold:3, escape:0.12, escWarp:true, label:'SFr Durga 1'},
       {id:'DU2', c:'fr', n:1, spr:'frmephisto', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:491.8, y:291.7,
        dockTo:'C2', dockHold:3, escape:0.12, escWarp:true, label:'SFr Durga 2'},
       {id:'RT1', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:496.2, y:203.9,
        dockTo:'C3', dockHold:3, escape:0.15, escWarp:true, label:'SFr Ratri 1'},
       {id:'RT2', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:496.2, y:300.5,
        dockTo:'C4', dockHold:3, escape:0.15, escWarp:true, label:'SFr Ratri 2'},
       {id:'GE1', c:'cr', n:1, spr:'crlilith', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:505.0, y:217.1, bef:{t:'wp', p:[[265.7,217.1]], dep:0}, label:'SC Genma 1'},
       {id:'GE2', c:'cr', n:1, spr:'crlilith', fac:'shivan', noShield:true, scan:true, wait:true, warpIn:true, x:505.0, y:291.7, bef:{t:'wp', p:[[265.7,291.7]], dep:0}, label:'SC Genma 2'},
       {id:'EV', c:'de', n:1, spr:'dedemon', fac:'shivan', noShield:true, scanSubs:true, wait:true, warpIn:true, x:336.4, y:265.4, bef:{t:'wp', p:[[265.7,265.4]]}, label:'SD Eva'},
       {id:'LU', c:'sd', n:1, spr:'sdlucifer', fac:'shivan', invuln:true, noFire:true, shieldShow:true, scanSubs:true, still:true, wait:true, x:284.9, y:252.2, label:'SD Lucifer'},
       {id:'RA', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', wait:true, at:'LU', atSide:80, bef:{t:'chase', z:'player'}}
     ], ev:[
       {t:'sek', a:1, w:'bonus', a2:'Scan the Shivan cargo', kurz:'Scan cargo', zu:'C1+C2+C3+C4', soll:4, zaehl:'gescannt', col:'none'},
       // the arrivals, the original clocks (60, 98, 82, 64, 88 s) shortened to 15, 25, 20, 20, 20 s
       {t:'sek', a:15, w:'einwarpen', a2:'KA1'}, {t:'sek', a:15, w:'einwarpen', a2:'KA2'}, {t:'sek', a:15, w:'einwarpen', a2:'KA3'},
       {t:'da', a:'KA1', w:'nebenziel', a2:'Scan the Shivan supply ships', kurz:'Scan supply ships', zu:'KA1+KA2+KA3+DU1+DU2+RT1+RT2', soll:7, zaehl:'gescannt', col:'none'},
       {t:'da', a:'KA1', d:25, w:'einwarpen', a2:'DU1'}, {t:'da', a:'KA1', d:25, w:'einwarpen', a2:'DU2'},
       {t:'da', a:'DU1', d:20, w:'einwarpen', a2:'RT1'}, {t:'da', a:'DU1', d:20, w:'einwarpen', a2:'RT2'},
       {t:'da', a:'RT1', d:20, w:'einwarpen', a2:'GE1'}, {t:'da', a:'RT1', d:20, w:'einwarpen', a2:'GE2'},
       {t:'da', a:'GE1', w:'ziel', a2:'Scan the Shivan warships', kurz:'Scan warships', zu:'LU+EV+GE1+GE2', soll:4, zaehl:'gescannt', col:'none'},
       {t:'da', a:'GE1', d:20, w:'einwarpen', a2:'EV'},
       // the Liliths jump 30 s after their arrival, wherever they are (their slow run to the escape vector held the end)
       {t:'da', a:'GE1', d:30, w:'raus', a2:'GE1'}, {t:'da', a:'GE2', d:30, w:'raus', a2:'GE2'},
       // the Eva jumps 20 s (original 60) after her arrival, the Lucifer comes 4 s (original 12) later
       {t:'da', a:'EV', d:20, w:'raus', a2:'EV'},
       {t:'alleZerstoert', a:'EV', wenn:{t:'da', a:'EV'}, d:4, w:'einwarpen', a2:'LU'},
       // found out: three Manticores beside the Lucifer, once she is in the field
       {t:'aufgeflogen', wenn:{t:'da', a:'LU'}, w:'einwarpen', a2:'RA'},
       {t:'da', a:'LU', wenn:{t:'aufgeflogen'}, w:'einwarpen', a2:'RA'},
       // the end: the Lucifer read and every other ship scanned or gone
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, w:'nebenEnde', a2:'', fuer:'Scan supply ships'},
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, w:'bonusEnde', a2:'', fuer:'Scan cargo'},
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, d:1, w:'zielEnde', a2:'The staging point is logged'},
       // the sentry guns have nowhere to jump to: scenery, so the wave can close
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, d:2, w:'kulisse', a2:'G1'},
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, d:2, w:'kulisse', a2:'G2'},
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, d:2, w:'kulisse', a2:'G3'},
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, d:2, w:'kulisse', a2:'G4'},
       {t:'gescannt', a:'LU', wenn:{t:'alleZerstoert', a:'KA1+KA2+KA3+DU1+DU2+RT1+RT2+GE1+GE2+EV'}, d:3, w:'abzug', a2:'', hold:true}
     ]},

  // Evangelist (fs1/sm2-09a), rebuilt for round 5 (F221) after the draft
  // Runde5-Entwurf.md, factor 0.575. The Eva stands before the Deneb node;
  // Alpha flies Medusas at her, Beta covers them, Gamma takes her guns.
  // Without the Raja (she comes only after a failed Playing Judas). The one
  // button of the original; the Eva moved in until all of her is on the field.
  21:{name:'Evangelist', era:'fs1', orig:19, mass:0.575, ship:'bomedusa', fac:'hol', o:'clear', live:30,
      start:[81.7, 412.9],
      nodes:[{id:'VA', x:746.5, y:412.9, label:'Deneb-Vasuda Jump Node'}],
      abgleich:{gewollt:{'pruefung:ende:untaetig':'Silvio 22.12.2026: Spieler muss taetig werden (wie M7, M16, M17, M20)'}, namen:{W:'Alpha 2+Alpha 3', WB:'Beta', WG:'Gamma', EV:'Eva', AJ:'Arjuna', KR:'Krishna', KR2:'Krishna#2', KR3:'Krishna#3', KR4:'Krishna#4'}},
      ziel:'Destroy the SD Eva', zielKurz:'Eva', zielZu:'EV',
      brief:{text:'The Shivan destroyer Eva holds the Deneb jump node to Vasuda Prime. You '+
                  'lead the Medusa bombers sent to destroy her. With the Lucifer in the system '+
                  'as well, we cannot tolerate the presence of another Shivan capital ship.',
             ziele:['Destroy the SD Eva']}, u:[
       // Six Medusas, four Ulysses and two Hercules in six waves (Silvio, 22.12.2026):
       // with the two, two and two of the original every wingman was gone in 20 s and
       // she stood at 80 % after three minutes. A wave follows as the last one is gone.
       {id:'W', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:42.2, y:357.6, bef:{t:'chase', z:'EV'}},
       {id:'W', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:42.2, y:379.6, bef:{t:'chase', z:'EV'}},
       {id:'W', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:42.2, y:401.5, bef:{t:'chase', z:'EV'}},
       {id:'W', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:42.2, y:424.3, bef:{t:'chase', z:'EV'}},
       {id:'W', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:42.2, y:446.3, bef:{t:'chase', z:'EV'}},
       {id:'W', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:42.2, y:468.3, bef:{t:'chase', z:'EV'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:88.3, y:370.8, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:88.3, y:397.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:88.3, y:428.7, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', x:88.3, y:455.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       // Gamma goes for her guns; with them out the order is spent (ordTarget) and she takes anybody
       {id:'WG', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:72.5, y:383.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'WG', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:72.5, y:441.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'W2', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:357.6, bef:{t:'chase', z:'EV'}},
       {id:'W2', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:379.6, bef:{t:'chase', z:'EV'}},
       {id:'W2', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:401.5, bef:{t:'chase', z:'EV'}},
       {id:'W2', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:424.3, bef:{t:'chase', z:'EV'}},
       {id:'W2', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:446.3, bef:{t:'chase', z:'EV'}},
       {id:'W2', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:468.3, bef:{t:'chase', z:'EV'}},
       {id:'WB2', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:370.8, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB2', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:397.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB2', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:428.7, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB2', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:455.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WG2', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:383.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'WG2', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:441.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'W3', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:357.6, bef:{t:'chase', z:'EV'}},
       {id:'W3', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:379.6, bef:{t:'chase', z:'EV'}},
       {id:'W3', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:401.5, bef:{t:'chase', z:'EV'}},
       {id:'W3', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:424.3, bef:{t:'chase', z:'EV'}},
       {id:'W3', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:446.3, bef:{t:'chase', z:'EV'}},
       {id:'W3', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:468.3, bef:{t:'chase', z:'EV'}},
       {id:'WB3', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:370.8, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB3', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:397.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB3', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:428.7, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB3', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:455.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WG3', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:383.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'WG3', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:441.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'W4', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:357.6, bef:{t:'chase', z:'EV'}},
       {id:'W4', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:379.6, bef:{t:'chase', z:'EV'}},
       {id:'W4', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:401.5, bef:{t:'chase', z:'EV'}},
       {id:'W4', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:424.3, bef:{t:'chase', z:'EV'}},
       {id:'W4', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:446.3, bef:{t:'chase', z:'EV'}},
       {id:'W4', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:468.3, bef:{t:'chase', z:'EV'}},
       {id:'WB4', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:370.8, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB4', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:397.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB4', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:428.7, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB4', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:455.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WG4', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:383.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'WG4', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:441.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'W5', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:357.6, bef:{t:'chase', z:'EV'}},
       {id:'W5', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:379.6, bef:{t:'chase', z:'EV'}},
       {id:'W5', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:401.5, bef:{t:'chase', z:'EV'}},
       {id:'W5', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:424.3, bef:{t:'chase', z:'EV'}},
       {id:'W5', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:446.3, bef:{t:'chase', z:'EV'}},
       {id:'W5', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:468.3, bef:{t:'chase', z:'EV'}},
       {id:'WB5', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:370.8, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB5', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:397.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB5', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:428.7, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB5', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:455.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WG5', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:383.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'WG5', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:441.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'W6', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:357.6, bef:{t:'chase', z:'EV'}},
       {id:'W6', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:379.6, bef:{t:'chase', z:'EV'}},
       {id:'W6', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:401.5, bef:{t:'chase', z:'EV'}},
       {id:'W6', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:424.3, bef:{t:'chase', z:'EV'}},
       {id:'W6', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:446.3, bef:{t:'chase', z:'EV'}},
       {id:'W6', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', wait:true, warpIn:true, x:42.2, y:468.3, bef:{t:'chase', z:'EV'}},
       {id:'WB6', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:370.8, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB6', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:397.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB6', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:428.7, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WB6', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, warpIn:true, x:88.3, y:455.1, bef:{t:'guard', z:'player+W+W2+W3+W4+W5+W6'}},
       {id:'WG6', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:383.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'WG6', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', wait:true, warpIn:true, x:72.5, y:441.9, bef:{t:'chase', z:'EV', sub:'weapons'}},
       {id:'EV', c:'de', n:1, spr:'dedemon', fac:'shivan', x:691.6, y:412.9, noShield:true, noWarp:true, noFlee:true, stay:true, mark:'destroy', label:'SD Eva', bef:{t:'stay'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', x:476.4, y:92.8, bef:{t:'none'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fidragon', fac:'shivan', x:485.2, y:151.2, bef:{t:'none'}},
       // out of her hangar, four waves, as long as she lives
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}},
       {id:'KR4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, at:'EV', atBack:-60, bef:{t:'guard', z:'EV'}}
     ], ev:[
       {t:'sek', a:1, w:'einwarpen', a2:'KR'},
       {t:'alleZerstoert', a:'KR', solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'KR2'},
       {t:'alleZerstoert', a:'KR2', solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'KR3'},
       {t:'alleZerstoert', a:'KR3', solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'KR4'},
       {t:'alleZerstoert', a:'W', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'W2'},
       {t:'alleZerstoert', a:'W2', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'W3'},
       {t:'alleZerstoert', a:'W3', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'W4'},
       {t:'alleZerstoert', a:'W4', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'W5'},
       {t:'alleZerstoert', a:'W5', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'W6'},
       {t:'alleZerstoert', a:'WB', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WB2'},
       {t:'alleZerstoert', a:'WB2', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WB3'},
       {t:'alleZerstoert', a:'WB3', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WB4'},
       {t:'alleZerstoert', a:'WB4', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WB5'},
       {t:'alleZerstoert', a:'WB5', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WB6'},
       {t:'alleZerstoert', a:'WG', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WG2'},
       {t:'alleZerstoert', a:'WG2', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WG3'},
       {t:'alleZerstoert', a:'WG3', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WG4'},
       {t:'alleZerstoert', a:'WG4', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WG5'},
       {t:'alleZerstoert', a:'WG5', d:2, solange:{t:'vernichtet', a:'EV'}, w:'einwarpen', a2:'WG6'},
       // the end: only her death ends it (no jump, no clock)
       {t:'vernichtet', a:'EV', w:'zielerfuellt', a2:'The Eva is destroyed'},
       {t:'vernichtet', a:'EV', d:3, w:'abzug', a2:'', hold:true}
     ]},
  // Doomsday (fs1/sm2-10a), rebuilt for round 5 (F221), factor 0.459. The
  // Galatea dies here, by fire alone (Silvio, 19.12.2026: no scuttling), and
  // the mission never ends before that. "Defend Galatea" is a hint, no order.
  22:{name:'Doomsday', era:'fs1', orig:20, mass:0.459, ship:'bomedusa', fac:'hol', o:'clear', live:30,
      start:[92.9, 191.2],
      abgleich:{namen:{GA:'Galatea', LU:'Lucifer', W:'Alpha 2', WG:'Gamma', WB:'Beta', DL:'Delta', IN:'Indra', AJ:'Arjuna', BH:'Bheema', BH2:'Bheema#2',
                       RA:'Rama', RA2:'Rama#2', RA3:'Rama', RA4:'Rama', RA5:'Rama', RA6:'Rama', RA7:'Rama', RA8:'Rama', RA9:'Rama', RA10:'Rama',
                       RA11:'Rama', RA12:'Rama', AS:'Asura', AS2:'Asura#2', AS3:'Asura#3', AS4:'Asura#4', KR:'Krishna',
                       H1:'Escape 1', H2:'Escape 2', H3:'Escape 3', H4:'Escape 4', H5:'Escape 5', H6:'Escape 6'}},
      brief:{text:'The Galatea is under heavy attack from Shivan fighters and bombers and '+
                  'unlikely to survive. The crew is preparing to disembark through escape '+
                  'pods. The Lucifer has been spotted in the area as well, so be prepared '+
                  'for anything.',
             ziele:['Defend the Galatea', 'Cover the escape pods']}, u:[
       {id:'GA', c:'de', n:1, spr:'deorionright', side:'ally', x:204.0, y:182.8, home:true, stay:true, noWarp:true, noShield:true, label:'GTD Galatea', bef:{t:'stay'}},   // F223/F224: 200 left of the original's place, room between her bow and the Lucifer's
       {id:'W', c:'bo', n:1, size:1, spr:'bomedusa', side:'ally', x:78.4, y:189.9, bef:{t:'guard', z:'GA'}},
       {id:'WG', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:58.2, y:225.0, bef:{t:'guard', z:'GA'}},
       {id:'WG', c:'fi', n:1, size:1, spr:'fiherc', side:'ally', x:73.1, y:234.7, bef:{t:'guard', z:'GA'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, at:'GA', atSide:45, bef:{t:'guard', z:'GA'}},
       {id:'WB', c:'fi', n:1, size:1, spr:'fiulysses', side:'ally', wait:true, at:'GA', atSide:45, bef:{t:'guard', z:'GA'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, at:'GA', atSide:45, bef:{t:'none'}},
       {id:'DL', c:'fi', n:1, size:1, spr:'fiapollo', side:'ally', wait:true, at:'GA', atSide:45, bef:{t:'none'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', x:292.7, y:225.0, bef:{t:'chase', z:'GA'}},
       {id:'IN', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', x:270.3, y:243.4, bef:{t:'chase', z:'GA'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', x:321.2, y:225.0, bef:{t:'guard', z:'IN+BH+BH2'}},
       {id:'AJ', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', x:308.0, y:239.0, bef:{t:'guard', z:'IN+BH+BH2'}},
       // F222 (Silvio, 22.12.2026): the bombers come in right beside the Galatea, three times the original's
       // number - far out none of them got a bomb away, and her own guns cut a pair down in two seconds
       {id:'BH', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:62, atBack:20, bef:{t:'chase', z:'GA'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:-2, bef:{t:'chase', z:'GA'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:42, bef:{t:'chase', z:'GA'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:62, atBack:-30, bef:{t:'chase', z:'GA'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:-52, bef:{t:'chase', z:'GA'}},
       {id:'BH', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:-8, bef:{t:'chase', z:'GA'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-62, atBack:20, bef:{t:'chase', z:'GA'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:-2, bef:{t:'chase', z:'GA'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:42, bef:{t:'chase', z:'GA'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-62, atBack:-30, bef:{t:'chase', z:'GA'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:-52, bef:{t:'chase', z:'GA'}},
       {id:'BH2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:-8, bef:{t:'chase', z:'GA'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'guard', z:'BH+BH2+AS+AS2+AS3+AS4'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'guard', z:'BH+BH2+AS+AS2+AS3+AS4'}},
       {id:'RA', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'guard', z:'BH+BH2+AS+AS2+AS3+AS4'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'guard', z:'BH+BH2+AS+AS2+AS3+AS4'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'guard', z:'BH+BH2+AS+AS2+AS3+AS4'}},
       {id:'RA2', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'guard', z:'BH+BH2+AS+AS2+AS3+AS4'}},
       // more Rama waves than the original's two, so the field is never empty while the Lucifer burns her
       {id:'RA3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA3', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA4', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA5', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA5', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA5', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA6', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA7', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA7', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA7', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA8', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA8', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA8', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA9', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA9', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA9', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA10', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA10', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA10', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA11', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA11', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA11', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'RA12', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:764.0, y:456.0, bef:{t:'chase', z:'GA'}},
       {id:'RA12', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:728.9, y:445.4, bef:{t:'chase', z:'GA'}},
       {id:'RA12', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:738.6, y:467.4, bef:{t:'chase', z:'GA'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:62, atBack:20, bef:{t:'chase', z:'GA'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:-2, bef:{t:'chase', z:'GA'}},
       {id:'AS', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:42, bef:{t:'chase', z:'GA'}},
       {id:'AS2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-62, atBack:20, bef:{t:'chase', z:'GA'}},
       {id:'AS2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:-2, bef:{t:'chase', z:'GA'}},
       {id:'AS2', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:42, bef:{t:'chase', z:'GA'}},
       {id:'AS3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:62, atBack:20, bef:{t:'chase', z:'GA'}},
       {id:'AS3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:-2, bef:{t:'chase', z:'GA'}},
       {id:'AS3', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:71, atBack:42, bef:{t:'chase', z:'GA'}},
       {id:'AS4', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-62, atBack:20, bef:{t:'chase', z:'GA'}},
       {id:'AS4', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:-2, bef:{t:'chase', z:'GA'}},
       {id:'AS4', c:'bo', n:1, size:1, spr:'bonephilim', fac:'shivan', wait:true, at:'GA', atSide:-71, atBack:42, bef:{t:'chase', z:'GA'}},
       {id:'H1', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, from:'GA', cross:-2.9, mark:'protect', label:'Escape 1'},
       {id:'H2', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, from:'GA', cross:-2.9, mark:'protect', label:'Escape 2'},
       {id:'H3', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, from:'GA', cross:-2.9, mark:'protect', label:'Escape 3'},
       {id:'H4', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, from:'GA', cross:-2.9, mark:'protect', label:'Escape 4'},
       {id:'H5', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, from:'GA', cross:-2.9, mark:'protect', label:'Escape 5'},
       {id:'H6', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, from:'GA', cross:-2.9, mark:'protect', label:'Escape 6'},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:78.6, y:217.1, bef:{t:'chase', z:'H1+H2+H3+H4+H5+H6'}},
       {id:'KR', c:'fi', n:1, size:1, spr:'fimanticore', fac:'shivan', wait:true, x:35.1, y:232.9, bef:{t:'chase', z:'H1+H2+H3+H4+H5+H6'}},
       // F222: right of her, nose to her already, so she burns her without a turn
       {id:'LU', c:'sd', n:1, spr:'sdlucifer', fac:'shivan', wait:true, warpIn:true, x:660.0, y:182.8, invuln:true, shieldShow:true, beamFocus:'GA', label:'SD Lucifer', bef:{t:'chase', z:'GA'}}
     ], ev:[
       {t:'sek', a:1, w:'hinweis', a2:'Defend Galatea', zu:'GA', col:'none'},
       {t:'sek', a:2, w:'einwarpen', a2:'WB'},
       {t:'alleZerstoert', a:'WB', d:8, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'DL'},
       {t:'sek', a:80, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'DL'},
       {t:'sek', a:15, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'BH'},
       {t:'sek', a:18, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA'},
       // nothing left to fight: the next wave comes at once
       {t:'alleZerstoert', a:'IN+AJ', d:2, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'BH'},
       {t:'alleZerstoert', a:'IN+AJ', d:3, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'BH', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'BH2'},
       {t:'alleZerstoert', a:'RA', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA2'},
       {t:'sek', a:50, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'AS'},
       {t:'alleZerstoert', a:'KR', d:2, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'AS'},
       {t:'alleZerstoert', a:'AS3', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA3'},
       {t:'alleZerstoert', a:'RA3', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA4'},
       {t:'alleZerstoert', a:'RA4', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA5'},
       {t:'alleZerstoert', a:'RA5', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA6'},
       {t:'alleZerstoert', a:'RA6', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA7'},
       {t:'alleZerstoert', a:'RA7', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA8'},
       {t:'alleZerstoert', a:'RA8', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA9'},
       {t:'alleZerstoert', a:'RA9', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA10'},
       {t:'alleZerstoert', a:'RA10', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA11'},
       {t:'alleZerstoert', a:'RA11', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'RA12'},
       {t:'alleZerstoert', a:'AS', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'AS2'},
       {t:'alleZerstoert', a:'AS2', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'AS3'},
       {t:'alleZerstoert', a:'AS3', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'AS4'},
       {t:'alleZerstoert', a:'IN+BH+BH2', solange:{t:'vernichtet', a:'GA'}, w:'befehl', wa:'AJ', bef:{t:'chase', z:'GA'}},
       {t:'alleZerstoert', a:'BH+BH2+AS+AS2+AS3+AS4', solange:{t:'vernichtet', a:'GA'}, w:'befehl', wa:'RA+RA2', bef:{t:'chase', z:'GA'}},
       // the crew leaves: 3 s after Bheema and Rama, or with her hull under 75 %, whichever is first (Silvio, 22.12.2026)
       {t:'rumpfUnter', a:'GA', b:75, w:'merken', a2:'evac'},
       {t:'alleZerstoert', a:'BH+BH2+RA+RA2', d:3, w:'merken', a2:'evac'},
       {t:'gemerkt', a:'evac', solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'H1'},
       {t:'gemerkt', a:'evac', d:1.5, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'H2'},
       {t:'gemerkt', a:'evac', d:7, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'H3'},
       {t:'gemerkt', a:'evac', d:8.5, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'H4'},
       {t:'gemerkt', a:'evac', d:10, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'H5'},
       {t:'gemerkt', a:'evac', d:14, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'H6'},
       {t:'da', a:'H1', w:'ziel', a2:'Cover the escape pods', kurz:'Escape pods', zu:'H1+H2+H3+H4+H5+H6', soll:6, zaehl:'durch'},
       {t:'da', a:'H1', d:4, w:'einwarpen', a2:'KR'},
       // clear of her, each pod jumps out on her own
       {t:'da', a:'H1', d:8, w:'raus', a2:'H1'},
       {t:'da', a:'H2', d:8, w:'raus', a2:'H2'},
       {t:'da', a:'H3', d:8, w:'raus', a2:'H3'},
       {t:'da', a:'H4', d:8, w:'raus', a2:'H4'},
       {t:'da', a:'H5', d:8, w:'raus', a2:'H5'},
       {t:'da', a:'H6', d:8, w:'raus', a2:'H6'},
       {t:'alleZerstoert', a:'H1+H2+H3+H4+H5+H6', w:'befehl', wa:'KR', bef:{t:'chase', z:'GA'}},
       // the Lucifer 9 s after Escape 5, only while the Galatea lives
       {t:'da', a:'H5', d:9, solange:{t:'vernichtet', a:'GA'}, w:'einwarpen', a2:'LU'},
       // the Galatea is gone: the bombers leave, the Lucifer 6 s later
       {t:'vernichtet', a:'GA', w:'hinweisAus', a2:'Defend Galatea'},
       {t:'vernichtet', a:'GA', w:'befehl', wa:'IN+BH+BH2+AS+AS2+AS3+AS4', bef:{t:'depart'}},
       {t:'vernichtet', a:'GA', d:6, w:'raus', a2:'LU'},
       // the end: never before she is destroyed (Silvio, 20.12.2026), and only with the pods decided
       {t:'alleZerstoert', a:'H1+H2+H3+H4+H5+H6', w:'zielEnde', a2:''},
       {t:'alleZerstoert', a:'H1+H2+H3+H4+H5+H6', wenn:{t:'vernichtet', a:'GA'}, d:8, w:'abzug', a2:'', hold:true},
       // pods still in her hangar when she goes are lost with her
       {t:'vernichtet', a:'GA', d:20, w:'abzug', a2:'', hold:true}
     ]},

  // Good Luck (fs1/sm3-09a), the LAST FS1 mission. The alliance has followed
  // the Lucifer into the subspace corridor to Sol. Her shields do not work
  // there and her five reactors lie open - the only chance there will be.
  // Delta wing carries the Harbinger bombs; the player flies cover.
  // From the original: Alpha (Hercules), Beta (Ulysses), Delta (four Ursa),
  // Epsilon (Vasudan Thoth), the Dragons of Arjuna and the endless Manticore
  // wings of Deva out of her fighter bay, and a clock of about ten minutes.
  // Silvio, 2.12.2026: "Der Spieler fliegt die Hercules und muss die Ursas
  // schuetzen waehrend Shivanische Jaeger bestaendig alles angreifen."
  32:{name:'Good Luck', era:'fs1', orig:30, ship:'fiherc',
      pri:['prom1','banshee'],
      // The moving tunnel, built for the old mission 75: two noise layers
      // across the picture, dark towards the walls. It replaces the sky
      // outright, so no star, no planet and no sun is drawn (Silvio,
      // 2.12.2026: "Es duerfen keine Sonnen und keine Planeten im
      // Hintergrund auftauchen"). Nobody carries a shield in here and no
      // reinforcement can be called - both hang on this one word.
      // The cycle faction, as every wave in this stretch carries (swtest
      // checks it); the Shivan hulls each name 'shivan' for themselves, the
      // way M33 does, and the endless supply names it too.
      fac:'hol', o:'clear', mod:'subspace',
      // Silvio, 2.12.2026: "Die Anzahl gegnerischer Jaeger ist uebrigens ein
      // Witz. Wir sind hier im Finale." - so it went to 14, the hard cap for
      // small ships (LIVE_SMALL_MAX). Measured in the game it was too much
      // the other way: "Delta killt die ersten 4 Reaktoren, bevor sie von der
      // Lucifer und den Shivanischen Jaegern ausgeschaltet werden, daher
      // wuerde ich vorschlagen, dass wir die Gegnerzahl doch lieber
      // halbieren, denn ich habe keine Chance durchzukommen, wenn Delta
      // einmal weg ist." Halved, and the four wings and the running supply
      // stay as they are - only how many stand in the field at once changes.
      live:7,
      // They go for everything, not only the bombers (Silvio, as above).
      // A share is still held on Delta: measured for M33 with no order at
      // all, all four bombers came through untouched, which is no mission.
      huntShare:0.4,
      // Silvio, 2.12.2026, after playing v401 with Fury and Interceptor (30
      // and 150 damage against a reactor of 4000): the heaviest FS1 fighter
      // missile, so his own fire is worth something once he can lock one.
      sec:'phoenix',
      // Silvio, 2.12.2026, after dying in the campaign: he came back at the
      // left edge while she was already three quarters of the way to the
      // right, and was shot down on the way over without ever reaching her
      // reactors again. So he comes back beside her instead.
      respawn:'LU',
      ziel:'Destroy the Lucifer\'s reactors',
      // F164: counted by reactor. 'vernichtet' would sit on 0/5 until the
      // last one took her with it, because she is one single id.
      zielKurz:'Reactors', zielZu:'LU', zielSoll:5, zielZaehl:'reaktoren',
      zielCol:'destroy',
      brief:{text:'The Lucifer is in the subspace corridor to Sol. Her shields do not '+
                  'work here and her reactors are open.\n'+
                  'Delta wing carries the bombs that can finish her. Keep them alive '+
                  'long enough to deliver.\n'+
                  'If she reaches Sol, Earth is lost.',
             ziele:['Destroy the Lucifer\'s reactors',
                    'Keep Delta wing alive']}, u:[
       // The Lucifer on her timed crossing to the right (F164). She is
       // already in the field when we come through - noWarp - standing in
       // the left half, her bow to the right, at half the field's height
       // with the same room above and below. crossSecs puts her place on
       // the mission's clock: flank on the left edge at the first second,
       // bow on the right edge as the time runs out, the whole hull in the
       // picture the whole way. reactorOnly: no shield, nothing to shoot at
       // on her but the five reactors, and the last one takes her with it.
       {id:'LU', c:'sd', n:1, spr:'sdlucifer', fac:'shivan',
        reactorOnly:true, crossSecs:120, noWarp:true, faceRight:true,
        y:277, label:'SD Lucifer'},
       // Delta wing, the four Ursa of the original, "armed with Harbinger
       // bombs" as the original's own briefing puts it (F164): four each but
       // Four each, one every ten seconds - Silvio's own numbers (2.12.2026:
       // "Es muss also sowohl an der Nachladezeit der Harbinger Bomben
       // geschraubt werden (max. 10 Sekunden mein Rat)"), because at 35
       // seconds they were shot down long before their third bomb and the
       // fifth reactor never fell. Measured consequence, reported to him: all
       // sixteen bombs are away inside half a minute and Delta can finish her
       // on its own - he kept four per bomber all the same ("Nein, nimmst du
       // nicht", to cutting it to two). Two reactors' worth per bomber, and
       // size:1 because n counts WINGS and not ships - without it each of the
       // four was a wing of three or four Ursa, so Delta came to twelve to
       // sixteen bombers with two Harbingers each and she died in five
       // seconds (measured in v400).
       // one Harbinger takes a reactor with it. Five reactors and eight
       // bombs, so losing a bomber costs margin and not the mission - which
       // is what the player is in the field for. Each one its own id so
       // the button can read 4/4 and fall as they go (F151: a counter counts
       // ids, so one id with four ships could only ever show 0/1).
       {id:'D1', mark:'protect', c:'bo', n:1, size:1, spr:'boursa', side:'ally',
        bomb:'harbinger', bombs:4, bombCd:10, y:180, label:'GTB Delta 1'},
       {id:'D2', mark:'protect', c:'bo', n:1, size:1, spr:'boursa', side:'ally',
        bomb:'harbinger', bombs:4, bombCd:10, y:250, label:'GTB Delta 2'},
       {id:'D3', mark:'protect', c:'bo', n:1, size:1, spr:'boursa', side:'ally',
        bomb:'harbinger', bombs:4, bombCd:10, y:320, label:'GTB Delta 3'},
       {id:'D4', mark:'protect', c:'bo', n:1, size:1, spr:'boursa', side:'ally',
        bomb:'harbinger', bombs:4, bombCd:10, y:390, label:'GTB Delta 4'},
       // The rest of the escort, at the original's own strength: Alpha, Beta
       // and Epsilon fly four apiece there, and with half of each every
       // allied ship was dead in every run (measured in v402: ten of ten,
       // every time) while Silvio went down ten times - which only the
       // practice mode forgives, the campaign ends at four. Fifteen friendly
       // craft against seven at a time spread the fire the way the original
       // does, and the escort lasting longer is what keeps Delta alive long
       // enough for its third bomb.
       {id:'A2', c:'fi', n:1, size:3, spr:'fiherc',    side:'ally', label:'Alpha 2'},
       {id:'B1', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', label:'Beta 1'},
       {id:'E1', c:'fi', n:1, size:4, spr:'fitoth',    side:'ally', label:'Epsilon 1'},
       // Four Shivan wings of four out of her fighter bay instead of two of
       // three, each one replaced when it falls, and endless supply on top -
       // the original sends Deva in 99 waves.
       {id:'R1', c:'fi', n:1, size:4, spr:'fidragon',    fac:'shivan',
        replace:1, label:'Arjuna 1'},
       {id:'R2', c:'fi', n:1, size:4, spr:'fidragon',    fac:'shivan',
        t:30, replace:1, label:'Arjuna 2'},
       {id:'V1', c:'fi', n:1, size:4, spr:'fimanticore', fac:'shivan',
        t:12, replace:1, label:'Deva 1'},
       {id:'V2', c:'fi', n:1, size:4, spr:'fimanticore', fac:'shivan',
        t:45, replace:1, label:'Deva 2'}
     ], ev:[
       // The clock, and the same clock as a button of its own (F164).
       {t:'sek', a:1, w:'timer', a2:'120|LUCIFER REACHES SOL'},
       {t:'sek', a:1, w:'uhrKnopf', a2:'Lucifer reaches Sol', col:'destroy'},
       {t:'sek', a:1, w:'nebenziel', a2:'Keep Delta wing alive',
        kurz:'Delta', zu:'D1+D2+D3+D4', soll:4, zaehl:'uebrig', col:'protect'},
       {t:'sek', a:3, w:'nachschub', a2:'shivan'},
       // Her reactors are gone, and with the last one she is. The main
       // objective counts itself out: all five green, some of them yellow,
       // none of them red.
       {t:'vernichtet', a:'LU', w:'timerStopp', a2:''},
       {t:'vernichtet', a:'LU', w:'zielEnde', a2:'The Lucifer is destroyed'},
       {t:'vernichtet', a:'LU', w:'nebenEnde', a2:''},
       {t:'vernichtet', a:'LU', d:2, w:'abzug', a2:''},
       // She is through: her vortex opens at the right edge as the time runs
       // out. Both ways out of the mission are written, because either can
       // come first by a second.
       {t:'verlaesst', a:'LU', w:'timerStopp', a2:''},
       {t:'verlaesst', a:'LU', w:'zielEnde', a2:'The Lucifer has reached Sol'},
       {t:'verlaesst', a:'LU', w:'nebenEnde', a2:''},
       {t:'verlaesst', a:'LU', d:2, w:'abzug', a2:''},
       {t:'zeit', a:0, w:'zielEnde', a2:'The Lucifer has reached Sol'},
       {t:'zeit', a:0, w:'nebenEnde', a2:''},
       {t:'zeit', a:0, d:2, w:'abzug', a2:''},
       // The net, far beyond anything the mission needs - a time net that
       // fires early takes the real trigger's place (Silvio, 19.11.2026).
       {t:'sek', a:400, w:'abzug', a2:''}
     ]},

  // ── SILENT THREAT: REBORN, ROUND 1 (F173) ─────────────────
  // str01 to str05 one to one as missions 35 to 39 (Silvio, 3.12.2026).
  // Played on the Terran side after the Great War: the strand keeps the FS1
  // arsenal and adds its own guns (armsStrand), and the era rules of 'str'
  // apply (no beams but the Hades', shields for everybody). No radio
  // messages; what FS3 cannot do is named in the round's draft as a
  // simplification (/mnt/project-files/str/Runde1-Entwurf.md). The cycle
  // faction is still 'hol' here (swtest checks it); the Shivans and the
  // renegade Terrans name their own faction on the unit, as in M33 and M34.

  // Silence All Voices (str/str01). Terran pilots fired on their Vasudan
  // allies at Outpost Fermi, and the GTI sends the Krios wings to leave no
  // witness. One transport makes for the Fermi station to report, the other
  // for the Deneb node; either one getting through ends it. The Vasudan
  // wings and the renegade Terrans are at each other's throats (feud) -
  // Silvio, 3.12.2026: "Leo und Gemini sollten auf Zeta und Theta losgehen
  // und Zeta und Theta auf Leo und Gemini". No clock (Silvio, same day:
  // "Braucht keinen Timer").
  33:{name:'Silence All Voices', era:'str', orig:1, ship:'fiherc', pri:['prom1','banshee'],
      sec:'hornet1', fac:'hol', o:'clear', live:14, feud:true,
      nodes:[{id:'DN', x:783, y:277, label:'Deneb Jump Node'}],
      ziel:'Eliminate all witnesses',
      // F153: counted by ship - nineteen of them on nine ids.
      zielKurz:'Witnesses', zielZu:'AM+PS+PH+AR+PI+LE+GE+ZE+TH',
      zielSoll:19, zielZaehl:'abschuss', zielCol:'destroy',
      // Silvio's own words, 3.12.2026.
      brief:{text:'During the Shivan attack on Outpost Fermi, Terran pilots fired on their '+
                  'Vasudan allies. If the Vasudan Empire learns of it, the fragile alliance '+
                  'will collapse.\n'+
                  'Destroy every ship in the area. No ship may report the incident or leave '+
                  'the system.\n'+
                  'The Fermi communications terminal is to remain intact.',
             ziele:['Eliminate all witnesses']}, u:[
       // The Krios, in the field from the first second: she rearms him.
       {id:'KR', c:'de', n:1, spr:'deorionright', side:'ally', home:true, noWarp:true, still:true,
        noWings:true, x:110, y:420, label:'GTD Krios'},
       {id:'FE', c:'cr', n:1, spr:'scfaustus', side:'ally', noWarp:true, still:true,
        x:200, y:150, label:'Fermi Communications'},
       // Silvio, 3.12.2026: "Der Spieler fliegt nie nur allein".
       {id:'A2', c:'fi', n:1, size:3, spr:'fiherc', side:'ally', label:'Alpha'},
       {id:'B1', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', t:6, label:'Beta'},
       // The witnesses, all in the field when the mission opens.
       {id:'AM', c:'cr', n:1, spr:'craten', noWarp:true, noFlee:true, x:610, y:390, label:'PVC Amhep'},
       {id:'PS', c:'fr', n:1, spr:'frsatis', still:true, noFlee:true, x:470, y:465, label:'PVFr Psi'},
       {id:'PH', c:'fr', n:1, spr:'frmaat',  still:true, noFlee:true, x:520, y:100, label:'PVFr Phi'},
       // Slow, so the player can still catch them (Silvio, 3.12.2026: "Die
       // beiden Isis Transporter duerfen nicht zu schnell fliegen"). The
       // Aries holds at the station for a while before the report is out.
       {id:'AR', mark:'destroy', c:'tr', n:1, spr:'trisis', x:700, y:210, dockTo:'FE',
        dockHold:10, dockLabel:'TRANSMITTING', dockSpd:0.07, noFlee:true, label:'PVT Aries'},
       {id:'PI', mark:'destroy', c:'tr', n:1, spr:'trisis', x:430, y:290, escape:0.07,
        escWarp:true, label:'PVT Pisces'},
       {id:'LE', c:'fi', n:1, size:4, spr:'fianubis', x:600, y:190, label:'Leo'},
       {id:'GE', c:'fi', n:1, size:3, spr:'fitoth',   x:640, y:300, label:'Gemini'},
       {id:'ZE', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', x:420, y:180, label:'Zeta'},
       {id:'TH', c:'fi', n:1, size:4, spr:'fiapollo',  fac:'ntf', x:420, y:380, label:'Theta'},
       // The Vasudan destroyers that answer the report.
       {id:'IN', c:'de', n:1, spr:'detyphon', wait:true, noFire:true, x:620, y:150, label:'PVD Intrepid'},
       {id:'VG', c:'de', n:1, spr:'detyphon', wait:true, noFire:true, x:620, y:410, label:'PVD Vanguard'}
     ], ev:[
       // The two runners, each a button of her own that turns green once
       // she is shot down (Silvio, 3.12.2026: "Pisces und Aries werden nie
       // gruen, wenn sie zerstoert wurden" - as pointers they never could).
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Aries', kurz:'Aries', zu:'AR', col:'destroy'},
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Pisces', kurz:'Pisces', zu:'PI', col:'destroy'},
       {t:'vernichtet', a:'AR', w:'nebenOk', a2:'', fuer:'Aries'},
       {t:'vernichtet', a:'PI', w:'nebenOk', a2:'', fuer:'Pisces'},
       {t:'angedockt', a:'AR', w:'nebenFail', a2:'', fuer:'Aries'},
       {t:'verlaesst', a:'PI', w:'nebenFail', a2:'', fuer:'Pisces'},
       // Every witness down. A runner that got away left the field, so it
       // can never read as destroyed and this cannot fire after a report.
       {t:'vernichtet', a:'AM+PS+PH+AR+PI+LE+GE+ZE+TH', w:'zielerfuellt', a2:'No witness is left'},
       {t:'vernichtet', a:'AM+PS+PH+AR+PI+LE+GE+ZE+TH', d:3, w:'abzug', a2:'', hold:true},
       // The report is out: the Aries held at the station long enough.
       {t:'angedockt', a:'AR', w:'zielverfehlt', a2:'The Aries reported the incident'},
       {t:'angedockt', a:'AR', w:'einwarpen', a2:'IN'},
       {t:'angedockt', a:'AR', w:'einwarpen', a2:'VG'},
       {t:'angedockt', a:'AR', d:8, w:'abzug', a2:''},
       // ... or the Pisces reached the node.
       {t:'verlaesst', a:'PI', w:'zielverfehlt', a2:'The Pisces escaped to report the incident'},
       {t:'verlaesst', a:'PI', w:'einwarpen', a2:'IN'},
       {t:'verlaesst', a:'PI', w:'einwarpen', a2:'VG'},
       {t:'verlaesst', a:'PI', d:8, w:'abzug', a2:''},
       // The net, far beyond anything the mission needs (Silvio, 19.11.2026).
       {t:'sek', a:400, w:'abzug', a2:''}
     ]},

  // More Than Meets the Eye (str/str02). Shivans fall on a Vasudan science
  // convoy in the Deneb asteroid belt, beside the Cheops base. The Terran
  // science cruiser Einstein lies hidden there, off every sensor; when the
  // Dragons find her she comes up (aufdecken), cannot be saved, sends her
  // two pods away and dies. She has no hangar, so the pods start beside her.
  34:{name:'More Than Meets the Eye', era:'str', orig:2, ship:'fivalyrie', pri:['prom1','banshee'],
      sec:'interceptor', fac:'hol', o:'clear', live:6, stillRocks:true,
      // Silvio, 3.12.2026: "Die Einstein nimmt nie genuegend Schaden, um ihre
      // Escape Pods loszuschicken" - the Dragons flew past her. Once she is
      // up (jagd EI) every fighter in the field goes for her, twelve Dragons
      // among them ("Erhoehe doch einfach die Gegnerzahl").
      huntShare:1,
      ziel:'Defend the Vasudan science convoy',
      zielKurz:'Convoy', zielZu:'CH+T1+T2+I1+I2', zielSoll:5, zielZaehl:'uebrig', zielCol:'protect',
      brief:{text:'Shivan fighters have attacked a Vasudan science convoy in the Deneb asteroid '+
                  'belt. The convoy carries classified research and expects them to return.\n'+
                  'Terran Command has placed the highest priority on its protection. Defend the convoy.',
             ziele:['Defend the Vasudan science convoy']}, u:[
       {id:'R1', c:'ast', n:30, spread:1},
       // Scenery: the Vasudan asteroid base, kept off every sensor.
       {id:'CB', c:'in', n:1, spr:'incheops', side:'ally', hidden:true, still:true, noWarp:true,
        noWings:true, x:110, y:300, label:'PVI Cheops'},
       {id:'A2', c:'fi', n:1, size:2, spr:'fivalyrie', side:'ally', label:'Alpha'},
       {id:'CH', mark:'protect', c:'cr', n:1, spr:'scimhotep', side:'ally', still:true, noWarp:true,
        noWings:true, x:340, y:280, label:'PVSC Chensit'},
       {id:'T1', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', x:300, y:150, label:'PVFr Theta 1'},
       {id:'T2', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', x:300, y:410, label:'PVFr Theta 2'},
       {id:'I1', mark:'protect', c:'fr', n:1, spr:'frmaat', side:'ally', x:450, y:190, label:'PVFr Iota 1'},
       {id:'I2', mark:'protect', c:'fr', n:1, spr:'frmaat', side:'ally', x:450, y:370, label:'PVFr Iota 2'},
       {id:'K1', c:'fc', n:1, spr:'fcvc3',  side:'ally', ride:'T1', label:'Cargo VC3'},
       {id:'K2', c:'fc', n:1, spr:'fcvc3',  side:'ally', ride:'T2', label:'Cargo VC3'},
       {id:'K3', c:'fc', n:1, spr:'fcvac4', side:'ally', ride:'I1', label:'Cargo VAC4'},
       {id:'K4', c:'fc', n:1, spr:'fcvac4', side:'ally', ride:'I2', label:'Cargo VAC4'},
       // Hidden from every sensor until the Dragons come for her (F173).
       // She fights back like any armed ship (Silvio, 3.12.2026: "Kein Schiff
       // bleibt reglos stehen, wenn es angegriffen wird"); it takes the
       // Dragons in numbers to bring her down.
       {id:'EI', c:'cr', n:1, spr:'scfaustus', side:'ally', hidden:true, still:true, noWarp:true,
        noWings:true, x:630, y:130, label:'GTSC Einstein'},
       // Her two pods, released beside her below a quarter of her hull.
       {id:'P1', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, at:'EI', cross:0.45,
        label:'Einstein Pod 1'},
       {id:'P2', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, at:'EI', cross:0.45,
        label:'Einstein Pod 2'},
       {id:'V1', c:'fi', n:1, size:3, spr:'fiscorpion',  fac:'shivan', t:3, x:700, y:220, label:'Vishnu'},
       {id:'K5', c:'fi', n:1, size:3, spr:'fibasilisk',  fac:'shivan', t:3, x:700, y:360, label:'Krishna'},
       {id:'D1', c:'fi', n:1, size:3, spr:'fiscorpion',  fac:'shivan', wait:true, label:'Durga'},
       {id:'RA', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', wait:true, label:'Rama'},
       {id:'IN', c:'bo', n:1, size:3, spr:'boshaitan',   fac:'shivan', wait:true, label:'Indra'},
       {id:'AJ', c:'fi', n:1, size:3, spr:'fiscorpion',  fac:'shivan', wait:true, label:'Arjuna'},
       {id:'BR', c:'fi', n:1, size:4, spr:'fidragon',    fac:'shivan', wait:true, x:720, y:120, label:'Brahma'},
       {id:'SU', c:'fi', n:1, size:4, spr:'fidragon',    fac:'shivan', wait:true, x:720, y:200, label:'Surya'},
       {id:'SH', c:'fi', n:1, size:4, spr:'fidragon',    fac:'shivan', wait:true, x:720, y:280, label:'Shiva'},
       // Bombers with the Dragons: fighter guns alone could not bring her
       // down while she fought back (measured: 44 % left).
       {id:'NE', c:'bo', n:1, size:3, spr:'boshaitan',   fac:'shivan', wait:true, x:720, y:90, label:'Nergal'}
     ], ev:[
       // Three waves on the convoy, each at the latest half a minute after
       // the one before.
       {t:'alleZerstoert', a:'V1+K5', w:'einwarpen', a2:'D1'},
       {t:'da', a:'V1+K5', d:35, w:'einwarpen', a2:'D1'},
       {t:'da', a:'D1', d:12, w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'D1+RA', w:'einwarpen', a2:'IN'},
       {t:'alleZerstoert', a:'D1+RA', w:'einwarpen', a2:'AJ'},
       {t:'da', a:'RA', d:35, w:'einwarpen', a2:'IN'},
       {t:'da', a:'RA', d:35, w:'einwarpen', a2:'AJ'},
       // The Dragons find the Einstein: she comes up on the sensors and
       // gets her bracket.
       {t:'alleZerstoert', a:'IN+AJ', w:'einwarpen', a2:'BR'},
       {t:'da', a:'IN+AJ', d:40, w:'einwarpen', a2:'BR'},
       {t:'da', a:'BR', w:'aufdecken', a2:'EI'},
       {t:'da', a:'BR', w:'markieren', a2:'EI:protect'},
       {t:'da', a:'BR', w:'jagd', a2:'EI'},
       // Silvio, 3.12.2026: she must send her pods and must not survive, and
       // no scripted end ("Shivaner kommen, bis sie faellt"). From the
       // Dragons on, Shivan wings keep jumping in, every one hunting her,
       // until she is destroyed.
       {t:'da', a:'BR', w:'nachschub', a2:'shivan'},
       // ... and more of them at once: measured, a player shooting one down
       // every second kept her alive for over five minutes with six.
       {t:'da', a:'BR', w:'mehr', a2:'4'},
       {t:'vernichtet', a:'EI', w:'nachschub', a2:'ende'},
       // The pods' button comes with the pods, not before (Silvio,
       // 3.12.2026: "taucht schon lange vor ihrem Erscheinen im Feld auf").
       {t:'da', a:'P1', w:'nebenziel', a2:'Protect the Einstein\'s escape pods',
        kurz:'Einstein pods', zu:'P1+P2', soll:2, zaehl:'durch', col:'protect'},
       // A short run clear of her, then they jump: a few seconds to cover
       // them, no long crawl to the edge (Silvio: "im Schneckentempo").
       {t:'da', a:'P1', d:10, w:'raus', a2:'P1'},
       {t:'da', a:'P2', d:10, w:'raus', a2:'P2'},
       {t:'da', a:'BR', d:10, w:'einwarpen', a2:'SU'},
       {t:'da', a:'SU', d:10, w:'einwarpen', a2:'SH'},
       {t:'da', a:'BR', d:5, w:'einwarpen', a2:'NE'},
       // Below a quarter of her hull the pods go; killed outright, they come
       // out of her wreck. Her end comes from the fight, never a script
       // (Silvio, 3.12.2026: "es macht doch keinen Sinn eine Explosion zu
       // scripten").
       {t:'rumpfUnter', a:'EI', b:25, w:'einwarpen', a2:'P1'},
       {t:'rumpfUnter', a:'EI', b:25, w:'einwarpen', a2:'P2'},
       {t:'vernichtet', a:'EI', w:'einwarpen', a2:'P1'},
       {t:'vernichtet', a:'EI', w:'einwarpen', a2:'P2'},
       // The end comes with her end (Silvio, 3.12.2026: "wenn die Einstein
       // gefallen ist und beide Kapseln entkommen sind, warpen trotzdem
       // bestaendig neue Gegner nach"). Nothing more jumps in; her pods jump
       // ten seconds after they come out, so fourteen seconds later they are
       // through and judged, and the Shivans still here withdraw. Nothing
       // waiting jumps in after her ('nachschub ende'). The button judges
       // the convoy.
       {t:'vernichtet', a:'EI', d:14, w:'zielEnde', a2:'The Shivan attack is over'},
       {t:'vernichtet', a:'EI', d:14, w:'nebenEnde', a2:''},
       {t:'vernichtet', a:'EI', d:17, w:'abzug', a2:'', hold:true},
       // The whole convoy lost: over at once.
       {t:'vernichtet', a:'CH+T1+T2+I1+I2', w:'zielverfehlt', a2:'The convoy was destroyed'},
       {t:'vernichtet', a:'CH+T1+T2+I1+I2', d:3, w:'abzug', a2:''},
       // The net only: her fight can run long (measured up to five minutes).
       {t:'sek', a:600, w:'abzug', a2:''}
     ]},

  // Ghosts (str/str03). The Einstein's two pods are stranded at a remote
  // point in Deneb and the Shivans hunt them. The Repulse and the Krios jump
  // in shortly one after the other and each takes one pod into her hangar
  // (Silvio, 3.12.2026); then Shivan bombers go for both destroyers. Unlike
  // the original the two destroyers take real damage.
  35:{name:'Ghosts', era:'str', orig:3, ship:'fivalyrie', pri:['prom1','banshee'],
      sec:'interceptor', fac:'hol', o:'clear', live:6, hunt:'P1', huntShare:0.6,
      ziel:'Defend the escape pods',
      zielKurz:'Escape pods', zielZu:'P1+P2', zielSoll:2, zielZaehl:'durch', zielCol:'protect',
      brief:{text:'The Einstein\'s escape pods have jumped to a remote point in Deneb. Their drives '+
                  'were single use, so they cannot leave on their own.\n'+
                  'Guard the pods until a recovery craft arrives. Defend the recovery ship.',
             ziele:['Defend the escape pods', 'Defend the recovery craft']}, u:[
       // Each pod waits where it is until her destroyer is in the field
       // (podLandAim), then flies into her hangar.
       {id:'P1', mark:'protect', c:'ep', n:1, spr:'ephermes', side:'ally', x:430, y:220, land:'RE',
        label:'Einstein Pod 1'},
       {id:'P2', mark:'protect', c:'ep', n:1, spr:'ephermes', side:'ally', x:460, y:330, land:'KR',
        label:'Einstein Pod 2'},
       {id:'A2', c:'fi', n:1, size:2, spr:'fivalyrie', side:'ally', label:'Alpha'},
       {id:'B1', c:'fi', n:1, size:3, spr:'fiulysses', side:'ally', label:'Beta'},
       {id:'K1', c:'fi', n:1, size:3, spr:'fiscorpion',  fac:'shivan', t:3, x:720, y:260, label:'Krishna'},
       {id:'V1', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', wait:true, label:'Vishnu'},
       {id:'AJ', c:'fi', n:1, size:3, spr:'fidragon',    fac:'shivan', wait:true, label:'Arjuna'},
       {id:'RE', mark:'protect', c:'de', n:1, spr:'deorionright', side:'ally', wait:true, noWings:true,
        x:200, y:150, label:'GTD Repulse'},
       // The Krios rearms him once she is there.
       {id:'KR', mark:'protect', c:'de', n:1, spr:'deorionright', side:'ally', wait:true, noWings:true,
        home:true, x:220, y:410, label:'GTD Krios'},
       {id:'AS', c:'bo', n:1, size:2, spr:'bonephilim', fac:'shivan', wait:true, label:'Asura'},
       {id:'IN', c:'bo', n:1, size:2, spr:'bonephilim', fac:'shivan', wait:true, label:'Indra'},
       {id:'DU', c:'fi', n:1, size:3, spr:'fibasilisk', fac:'shivan', wait:true, label:'Durga'}
     ], ev:[
       {t:'alleZerstoert', a:'K1', w:'einwarpen', a2:'V1'},
       {t:'da', a:'K1', d:30, w:'einwarpen', a2:'V1'},
       // After the second wave the two destroyers, a few seconds apart, and
       // the third wave with them.
       {t:'alleZerstoert', a:'V1', w:'einwarpen', a2:'RE'},
       {t:'da', a:'V1', d:30, w:'einwarpen', a2:'RE'},
       {t:'da', a:'RE', d:6, w:'einwarpen', a2:'KR'},
       {t:'da', a:'RE', d:3, w:'einwarpen', a2:'AJ'},
       {t:'da', a:'RE', w:'nebenziel', a2:'Defend the Repulse', kurz:'Repulse', zu:'RE', col:'protect'},
       {t:'da', a:'KR', w:'nebenziel', a2:'Defend the Krios', kurz:'Krios', zu:'KR', col:'protect'},
       // Then the bombers, on the destroyers.
       {t:'alleZerstoert', a:'AJ', w:'einwarpen', a2:'AS'},
       {t:'alleZerstoert', a:'AJ', w:'einwarpen', a2:'IN'},
       {t:'alleZerstoert', a:'AJ', w:'einwarpen', a2:'DU'},
       {t:'da', a:'AJ', d:30, w:'einwarpen', a2:'AS'},
       {t:'da', a:'AJ', d:30, w:'einwarpen', a2:'IN'},
       {t:'da', a:'AJ', d:30, w:'einwarpen', a2:'DU'},
       {t:'da', a:'AS', w:'jagd', a2:'RE'},
       // The last bomber wave down and both pods aboard (or lost): the end,
       // judged on the pods. Without the second condition a quick player
       // ended it while the pods were still on their way into the hangars.
       {t:'alleZerstoert', a:'AS+IN+DU', wenn:{t:'alleZerstoert', a:'P1+P2'},
        w:'zielEnde', a2:'The Shivan attack is over'},
       {t:'alleZerstoert', a:'AS+IN+DU', wenn:{t:'alleZerstoert', a:'P1+P2'}, w:'nebenEnde', a2:''},
       {t:'alleZerstoert', a:'AS+IN+DU', wenn:{t:'alleZerstoert', a:'P1+P2'}, d:3, w:'abzug', a2:'', hold:true},
       // Both pods lost: over at once.
       {t:'vernichtet', a:'P1+P2', w:'zielverfehlt', a2:'The escape pods were destroyed'},
       {t:'vernichtet', a:'P1+P2', w:'nebenEnde', a2:''},
       {t:'vernichtet', a:'P1+P2', d:3, w:'abzug', a2:''},
       {t:'sek', a:400, w:'abzug', a2:''}
     ]},

  // Field of Destruction (str/str04). The cruiser Adamant and two freighters
  // cross an asteroid field to a secret transfer point, where the science
  // vessel Rosetta waits. There the freighters set their containers down
  // (new, F173 - Silvio, 3.12.2026: "Warum koennen die Chronos ihre
  // Frachtcontainer nicht bei der Rosetta abstossen? Aufnehmen koennen sie
  // sie ja schon.") and all three jump out. The Shivans bring a bomber
  // nobody has seen before, the Seraphim.
  36:{name:'Field of Destruction', era:'str', orig:4, ship:'fivalyrie', pri:['prom1','banshee'],
      sec:'fury', fac:'hol', o:'clear', live:7, stillRocks:true, hunt:'AD', huntShare:0.5,
      ziel:'Escort the convoy',
      zielKurz:'Convoy', zielZu:'AD+I1+I2', zielSoll:3, zielZaehl:'durch', zielCol:'protect',
      brief:{text:'A convoy of the cruiser Adamant and two freighters carries research and supplies '+
                  'to a secret transfer point inside an asteroid field.\n'+
                  'Escort the convoy until it reaches the transfer point. Intelligence suspects '+
                  'Shivan remnants are hiding in the field. Destroy any that threaten the convoy.',
             ziele:['Escort the convoy', 'Destroy all hostiles']}, u:[
       {id:'R1', c:'ast', n:45, spread:1},
       // The cruiser crosses on the clock and jumps at the right edge.
       {id:'AD', mark:'protect', c:'cr', n:1, spr:'crfenris', side:'ally', crossSecs:110, noWings:true,
        y:400, label:'GTC Adamant'},
       // The freighters come up beside the Rosetta, one above and one below
       // her end, and hold there until they have set their cargo down; then
       // they go on to the right edge at a freighter's pace (the usual 0.38;
       // cross:2.5 in v418 was scaled with the field and flew off, Silvio).
       {id:'I1', mark:'protect', c:'fr', n:1, spr:'frchronos', side:'ally', x:60, y:180,
        dockTo:'RO', dockBeside:-40, dockStay:true, dockSpd:0.05, label:'GTFr Iota 1'},
       {id:'I2', mark:'protect', c:'fr', n:1, spr:'frchronos', side:'ally', x:60, y:280,
        dockTo:'RO', dockBeside:40, dockStay:true, dockSpd:0.05, label:'GTFr Iota 2'},
       // F177: true size, no factor (Silvio, 5.12.2026).
       {id:'C1', c:'fc', n:1, spr:'fctac1', side:'ally', ride:'I1', label:'Cargo'},
       {id:'C2', c:'fc', n:1, spr:'fctac1', side:'ally', ride:'I2', label:'Cargo'},
       // Without a bracket: she is the meeting point, not a charge.
       // stay: she does not jump out at the end (Silvio, 3.12.2026: "sollte gar
       // nicht rauswarpen" - the supplies were set down for her).
       {id:'RO', c:'cr', n:1, spr:'scfaustus', side:'ally', still:true, stay:true, noWarp:true, noWings:true,
        x:650, y:170, label:'GTSC Rosetta'},
       {id:'A2', c:'fi', n:1, size:3, spr:'fivalyrie', side:'ally', label:'Alpha'},
       {id:'B1', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', label:'Beta'},
       {id:'E1', c:'fi', n:1, size:4, spr:'fiapollo',  side:'ally', wait:true, label:'Epsilon'},
       {id:'V1', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan', t:4, x:700, y:320, label:'Vishnu'},
       // One Seraphim of Arjuna on her own, for the bonus scan.
       {id:'AS', c:'bo', n:1, size:1, spr:'boseraphim', fac:'shivan', t:6, x:720, y:420, scan:true,
        label:'Arjuna 1'},
       {id:'AR', c:'bo', n:1, size:3, spr:'boseraphim', fac:'shivan', t:6, x:720, y:440, label:'Arjuna'},
       {id:'IN', c:'bo', n:1, size:4, spr:'boseraphim', fac:'shivan', wait:true, label:'Indra'},
       {id:'RA', c:'fi', n:1, size:4, spr:'fiscorpion', fac:'shivan', wait:true, label:'Rama'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy all hostiles',
        kurz:'Hostiles', zu:'V1+AS+AR+IN+RA', soll:16, zaehl:'abschuss', col:'destroy'},
       {t:'da', a:'AS', w:'bonus', a2:'Scan the new Shivan bomber', kurz:'Scan Seraphim', zu:'AS', col:'none'},
       {t:'gescannt', a:'AS', w:'bonusOk', a2:'The Seraphim is scanned'},
       // The scan is noted: 'gescannt' asks the living ship, so once she was
       // shot down after her scan she read as unscanned and the log said she
       // was lost unscanned (Silvio, 3.12.2026).
       {t:'gescannt', a:'AS', w:'merken', a2:'seraphim scanned'},
       {t:'vernichtet', a:'AS', solange:{t:'gemerkt', a:'seraphim scanned'}, w:'bonusFail', a2:'The Seraphim was lost unscanned'},
       // The second wave, at the latest forty seconds after the first.
       {t:'alleZerstoert', a:'V1+AS+AR', w:'einwarpen', a2:'IN'},
       {t:'alleZerstoert', a:'V1+AS+AR', w:'einwarpen', a2:'RA'},
       {t:'da', a:'V1+AS+AR', d:40, w:'einwarpen', a2:'IN'},
       {t:'da', a:'V1+AS+AR', d:40, w:'einwarpen', a2:'RA'},
       // The Adamant badly hit: Epsilon jumps in.
       {t:'rumpfUnter', a:'AD', b:50, w:'einwarpen', a2:'E1'},
       // At the Rosetta: the cargo set down - she stops, sinks clear of it
       // and goes on to the edge of the field ('absetzen').
       {t:'angedockt', a:'I1', w:'absetzen', a2:'I1'},
       {t:'angedockt', a:'I2', w:'absetzen', a2:'I2'},
       // Under way again she jumps out soon, as the pods do (Silvio,
       // 3.12.2026: nothing crawls minutes long to the edge).
       {t:'angedockt', a:'I1', w:'raus', a2:'I1', d:7},
       {t:'angedockt', a:'I2', w:'raus', a2:'I2', d:7},
       // Silvio, 3.12.2026 (card): once both freighters are done and no
       // Shivan is left, the Adamant jumps at once instead of crossing on.
       {t:'alleZerstoert', a:'V1+AS+AR+IN+RA', wenn:{t:'alleZerstoert', a:'I1+I2'}, w:'raus', a2:'AD'},
       // The end: all three through or lost, and no Shivan left.
       {t:'alleZerstoert', a:'AD+I1+I2', wenn:{t:'alleZerstoert', a:'V1+AS+AR+IN+RA'},
        w:'zielEnde', a2:'The convoy reached the transfer point'},
       {t:'alleZerstoert', a:'AD+I1+I2', wenn:{t:'alleZerstoert', a:'V1+AS+AR+IN+RA'},
        w:'nebenEnde', a2:''},
       {t:'alleZerstoert', a:'AD+I1+I2', wenn:{t:'alleZerstoert', a:'V1+AS+AR+IN+RA'},
        d:3, w:'abzug', a2:'', hold:true},
       {t:'sek', a:400, w:'abzug', a2:''}
     ]},

  // Cloak and Dagger (str/str05). Pirates have wrecked the Talus weapons
  // complex. Four containers of research are left beside the battered Leto;
  // five identical Chronos jump in for them, and two are pirates - the
  // Cutlass tug and a fake Kappa. Only a scan tells them apart (Silvio,
  // 3.12.2026: "Alle 5 Chronos-Frachter muessen gescannt werden"), so they
  // come out of their jump far enough off to be scanned and, where need be,
  // shot down in time. A pirate shot down with a container in tow lets go
  // of it (F173). Escape pods leave the station, and the Shivans join in.
  // Iapetus and Python end it; every container still standing then is safe.
  37:{name:'Cloak and Dagger', era:'str', orig:5, ship:'fivalyrie', pri:['prom1','avenger'],
      sec:'hornet1', fac:'hol', o:'clear', live:6,
      ziel:'Secure the cargo',
      // F173: safe = carried off by one of ours, or still standing when the
      // reinforcements arrive. Two of four is a partial success; more than
      // half lost is a failure (Silvio, 3.12.2026).
      zielKurz:'Cargo', zielZu:'C1+C2+C3+C4', zielSoll:4, zielZaehl:'gesichert', zielTeil:2,
      zielCol:'protect',
      brief:{text:'Pirate raiders have struck the Talus weapons research complex. A containment '+
                  'breach crippled the station and destroyed nearly every ship in the area.\n'+
                  'Four containers of critical weapons research survived. Freighters are on their '+
                  'way to recover them. Secure the cargo until reinforcements arrive.',
             ziele:['Secure the cargo', 'Protect the escape pods']}, u:[
       // Scenery: the wrecked complex, off every sensor.
       {id:'TA', c:'in', n:1, spr:'inastbase', side:'ally', hidden:true, still:true, noWarp:true,
        noWings:true, x:120, y:250, label:'Talus'},
       {id:'A2', c:'fi', n:1, size:3, spr:'fivalyrie', side:'ally', label:'Alpha'},
       {id:'LE', c:'cr', n:1, spr:'crleviathan', side:'ally', still:true, stay:true, noWarp:true, noWings:true,
        hurt:0.35, x:330, y:450, label:'GTC Leto'},
       {id:'C1', mark:'protect', c:'fc', n:1, spr:'fctac1', side:'ally', x:280, y:140, label:'Cargo 01'},
       {id:'C2', mark:'protect', c:'fc', n:1, spr:'fctac1', side:'ally', x:330, y:220, label:'Cargo 02'},
       {id:'C3', mark:'protect', c:'fc', n:1, spr:'fctac1', side:'ally', x:280, y:300, label:'Cargo 03'},
       {id:'C4', mark:'protect', c:'fc', n:1, spr:'fctac1', side:'ally', x:330, y:370, label:'Cargo 04'},
       {id:'RY', c:'fi', n:1, size:3, spr:'fiapollo', fac:'ntf', t:4,  x:700, y:180, label:'Ryu'},
       {id:'ZN', c:'fi', n:1, size:3, spr:'fiangel',  fac:'ntf', t:10, x:700, y:360, label:'Zen'},
       // The five Chronos, alike until scanned. Ours carry their container
       // off and jump at the right edge; the pirates do the same with ours.
       // Each comes out of her jump at the right, well away from the cargo.
       {id:'I1', c:'fr', n:1, spr:'frchronos', fac:'ntf', t:18, warpIn:true, x:730, y:130, scan:true, noFire:true, unarmed:true,
        spare:true, friend:true, fleeFree:true, dockTo:'C1', dockSpd:0.1, escape:0.35, escWarp:true, label:'GTFr Iota 1'},
       {id:'CU', c:'fr', n:1, spr:'frchronos', fac:'ntf', t:26, warpIn:true, x:730, y:400, scan:true, noFire:true, unarmed:true,
        scanFirst:true, thief:true, dockTo:'C4', dockSpd:0.1, escape:0.3, escWarp:true, label:'Cutlass 1'},
       {id:'I2', c:'fr', n:1, spr:'frchronos', fac:'ntf', t:34, warpIn:true, x:730, y:200, scan:true, noFire:true, unarmed:true,
        spare:true, friend:true, fleeFree:true, dockTo:'C2', dockSpd:0.1, escape:0.35, escWarp:true, label:'GTFr Iota 2'},
       {id:'KF', c:'fr', n:1, spr:'frchronos', fac:'ntf', t:42, warpIn:true, x:730, y:300, scan:true, noFire:true, unarmed:true,
        scanFirst:true, thief:true, dockTo:'C3', dockSpd:0.1, escape:0.3, escWarp:true, label:'GTFr Kappa'},
       {id:'K1', c:'fr', n:1, spr:'frchronos', fac:'ntf', t:54, warpIn:true, x:730, y:250, scan:true, noFire:true, unarmed:true,
        spare:true, friend:true, fleeFree:true, dockTo:'C3', dockSpd:0.1, escape:0.35, escWarp:true, label:'GTFr Kappa'},
       {id:'AJ', c:'fi', n:1, size:3, spr:'fiscorpion', fac:'shivan', t:30, x:720, y:450, label:'Arjuna'},
       {id:'BH', c:'bo', n:1, size:2, spr:'boseraphim', fac:'shivan', t:36, x:720, y:90, label:'Bheema'},
       // The pods leave the station for the right edge.
       {id:'E1', mark:'protect', c:'ep', n:1, spr:'ephermes', side:'ally', t:30, x:200, y:170, cross:0.4, label:'Escape Pod 01'},
       {id:'E2', mark:'protect', c:'ep', n:1, spr:'ephermes', side:'ally', t:33, x:200, y:230, cross:0.4, label:'Escape Pod 02'},
       {id:'E3', mark:'protect', c:'ep', n:1, spr:'ephermes', side:'ally', t:36, x:200, y:290, cross:0.4, label:'Escape Pod 03'},
       {id:'E4', mark:'protect', c:'ep', n:1, spr:'ephermes', side:'ally', t:39, x:200, y:350, cross:0.4, label:'Escape Pod 04'},
       {id:'IA', c:'cr', n:1, spr:'crfenris', side:'ally', wait:true, stay:true, noWings:true, x:520, y:150, label:'GTC Iapetus'},
       {id:'PY', c:'cr', n:1, spr:'crfenris', side:'ally', wait:true, stay:true, noWings:true, x:520, y:390, label:'GTC Python'}
     ], ev:[
       // The scan button: no order of its own, no colour (F151).
       {t:'da', a:'I1', w:'hinweis', a2:'Scan the freighters', kurz:'Scan freighters',
        zu:'I1+CU+I2+KF+K1', soll:5, zaehl:'gescannt', col:'none'},
       {t:'da', a:'E1', w:'nebenziel', a2:'Protect the escape pods',
        kurz:'Escape pods', zu:'E1+E2+E3+E4', soll:4, zaehl:'durch', col:'protect'},
       {t:'da', a:'AJ', w:'jagd', a2:'E1'},
       // A scan tells them apart: ours get their bracket, the pirates turn
       // red and may be locked.
       {t:'gescannt', a:'I1', w:'markieren', a2:'I1:protect'},
       {t:'gescannt', a:'I2', w:'markieren', a2:'I2:protect'},
       {t:'gescannt', a:'K1', w:'markieren', a2:'K1:protect'},
       {t:'gescannt', a:'CU', w:'aufdecken', a2:'CU'},
       {t:'gescannt', a:'CU', w:'markieren', a2:'CU:destroy'},
       {t:'gescannt', a:'KF', w:'aufdecken', a2:'KF'},
       {t:'gescannt', a:'KF', w:'markieren', a2:'KF:destroy'},
       // Every freighter gone, every pirate and Shivan down, the pods away
       // or lost: the reinforcements arrive and the cargo still there is safe.
       {t:'alleZerstoert', a:'I1+CU+I2+KF+K1+RY+ZN+AJ+BH+E1+E2+E3+E4', w:'einwarpen', a2:'IA'},
       {t:'alleZerstoert', a:'I1+CU+I2+KF+K1+RY+ZN+AJ+BH+E1+E2+E3+E4', w:'einwarpen', a2:'PY'},
       {t:'da', a:'IA', d:4, w:'sichern', a2:'C1+C2+C3+C4'},
       {t:'da', a:'IA', d:4, w:'zielEnde', a2:'The reinforcements have arrived'},
       {t:'da', a:'IA', d:4, w:'nebenEnde', a2:''},
       {t:'da', a:'IA', d:7, w:'abzug', a2:'', hold:true},
       {t:'sek', a:420, w:'abzug', a2:''}
     ]},

  // ── SILENT THREAT: REBORN, ROUND 2 (F174) ─────────────────
  // str06 to str10 one to one as missions 40 to 44 (draft approved by
  // Silvio, 4.12.2026: /mnt/project-files/str/Runde2-Entwurf.md). The same
  // rules as round 1: no radio, no scripted outcome, every armed ship fights
  // back, the player never flies alone, nothing waits without a reason.

  // He Who Rides the Tiger (str/str06). A routine GTI escort: three science
  // vessels carry the research of a classified project to the node. The
  // Shivans break loose, the Moreau and the Idun are lost, the Ratna is left
  // without her drive. The Abaddon sends transports to take her; one of our
  // freighters takes her out instead.
  38:{name:'He Who Rides the Tiger', era:'str', orig:6, ship:'fivalyrie', pri:['prom1','banshee'],
      sec:'hornet1', fac:'hol', o:'clear', live:8, huntShare:0.7,
      ziel:'Escort science convoy',
      zielKurz:'Ratna', zielZu:'RA', zielCol:'protect',
      // Silvio's own words, 4.12.2026.
      brief:{text:'The GTI is escorting three science vessels carrying the research of a classified '+
                  'project to the jump node. Shivan resistance in this system is scattered and weak. '+
                  'This should be a routine escort. The research aboard these ships must be '+
                  'protected at all costs.',
             ziele:['Escort science convoy']}, u:[
       // The convoy crosses on the clock; each loses her engines to the
       // first shot that lands on her (Silvio, 4.12.2026).
       {id:'MO', mark:'protect', c:'cr', n:1, spr:'scfaustus', side:'ally', crossSecs:300, noWings:true,
        y:170, label:'GTSC Moreau'},
       {id:'ID', mark:'protect', c:'cr', n:1, spr:'scfaustus', side:'ally', crossSecs:300, noWings:true,
        y:270, label:'GTSC Idun'},
       // Silvio, 4.12.2026: "Muss von allen Schiffen ignoriert werden.
       // Niemand darf sie angreifen." Stray fire may still find her.
       {id:'RA', mark:'protect', c:'cr', n:1, spr:'scfaustus', side:'ally', crossSecs:300, noWings:true,
        ignored:true, y:370, label:'GTSC Ratna'},
       {id:'A2', c:'fi', n:1, size:3, spr:'fivalyrie', side:'ally', label:'Alpha'},
       {id:'B1', c:'fi', n:1, size:3, spr:'fiherc', side:'ally', label:'Beta'},
       // Silvio: "Wenn Beta faellt, springt Epsilon mit 4 Apollos rein."
       {id:'E1', c:'fi', n:1, size:4, spr:'fiapollo', side:'ally', wait:true, label:'Epsilon'},
       // The freed Shivans, wave after wave without a pause.
       {id:'S1', c:'fi', n:1, size:3, spr:'fiscorpion',  fac:'shivan', t:4, x:700, y:190, label:'Krishna'},
       {id:'S2', c:'fi', n:1, size:3, spr:'fibasilisk',  fac:'shivan', t:4, x:700, y:330, label:'Vishnu'},
       {id:'S3', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', wait:true, label:'Rama'},
       {id:'S4', c:'bo', n:1, size:3, spr:'boshaitan',   fac:'shivan', wait:true, label:'Indra'},
       {id:'S5', c:'fi', n:1, size:3, spr:'fiscorpion',  fac:'shivan', wait:true, label:'Durga'},
       {id:'S6', c:'bo', n:1, size:3, spr:'boshaitan',   fac:'shivan', wait:true, label:'Arjuna'},
       // She attacks everybody but the Ratna (Silvio: "ihre Geschuetze
       // duerfen der Ratna nichts anhaben").
       {id:'AB', c:'de', n:1, spr:'dedemon', fac:'shivan', wait:true, still:true, noFlee:true,
        x:690, y:260, label:'SD Abaddon'},
       // One at a time, the next only once one is shot down before she is
       // done (Silvio). hp:3 - at 196 she went down in a second and a
       // half to the first gun that found her, before the player could. They come out of their jump well off the Ratna, not
       // on top of her. Each makes off with her when her boarding is done.
       {id:'Z1', c:'tr', n:1, spr:'trazrael', fac:'shivan', wait:true, warpIn:true, hp:3, x:470, y:120,
        dockTo:'RA', dockHold:15, dockTake:true, dockLabel:'BOARDING', noFlee:true, label:'ST Aedax'},
       {id:'Z2', c:'tr', n:1, spr:'trazrael', fac:'shivan', wait:true, warpIn:true, hp:3, x:470, y:440,
        dockTo:'RA', dockHold:15, dockTake:true, dockLabel:'BOARDING', noFlee:true, label:'ST Samoud'},
       {id:'Z3', c:'tr', n:1, spr:'trazrael', fac:'shivan', wait:true, warpIn:true, hp:3, x:500, y:160,
        dockTo:'RA', dockHold:15, dockTake:true, dockLabel:'BOARDING', noFlee:true, label:'ST Onorab'},
       {id:'Z4', c:'tr', n:1, spr:'trazrael', fac:'shivan', wait:true, warpIn:true, hp:3, x:500, y:400,
        dockTo:'RA', dockHold:15, dockTake:true, dockLabel:'BOARDING', noFlee:true, label:'ST Parvati'},
       // Silvio: the Repulse comes once the Moreau and the Idun are lost.
       {id:'RE', c:'de', n:1, spr:'deorionright', side:'ally', wait:true, stay:true, noWings:true,
        x:150, y:440, label:'GTD Repulse'},
       {id:'KA', c:'bo', n:1, size:4, spr:'boursa', side:'ally', wait:true, label:'Kappa'},
       // Lambda 2 only if Lambda 1 is shot down (Silvio).
       {id:'L1', mark:'protect', c:'fr', n:1, spr:'frchronos', side:'ally', wait:true, warpIn:true,
        x:110, y:110, dockTo:'RA', dockHold:12, dockTake:true, dockLabel:'DOCKING', label:'GTFr Lambda 1'},
       {id:'L2', mark:'protect', c:'fr', n:1, spr:'frchronos', side:'ally', wait:true, warpIn:true,
        x:110, y:110, dockTo:'RA', dockHold:12, dockTake:true, dockLabel:'DOCKING', label:'GTFr Lambda 2'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Protect the Idun', kurz:'Idun', zu:'ID', col:'protect'},
       {t:'sek', a:1, w:'nebenziel', a2:'Protect the Moreau', kurz:'Moreau', zu:'MO', col:'protect'},
       {t:'vernichtet', a:'ID', w:'nebenFail', a2:'The Idun was destroyed', fuer:'Idun'},
       {t:'vernichtet', a:'MO', w:'nebenFail', a2:'The Moreau was destroyed', fuer:'Moreau'},
       // The drives go one by one, with the first shot that lands. The
       // Ratna, whom nobody aims at, at the latest when the Abaddon comes.
       {t:'beschossen', a:'MO', w:'antriebAus', a2:'MO'},
       {t:'beschossen', a:'ID', w:'antriebAus', a2:'ID'},
       {t:'beschossen', a:'RA', w:'antriebAus', a2:'RA'},
       {t:'da', a:'AB', w:'antriebAus', a2:'RA'},
       // The Shivans go for the Moreau first, then the Idun.
       {t:'sek', a:1, w:'jagd', a2:'MO'},
       {t:'vernichtet', a:'MO', w:'jagd', a2:'ID'},
       // Waves without a pause: the next when the last is down, at the
       // latest half a minute after it came.
       {t:'alleZerstoert', a:'S1+S2', w:'einwarpen', a2:'S3'},
       {t:'alleZerstoert', a:'S1+S2', w:'einwarpen', a2:'S4'},
       {t:'da', a:'S1+S2', d:30, w:'einwarpen', a2:'S3'},
       {t:'da', a:'S1+S2', d:30, w:'einwarpen', a2:'S4'},
       {t:'alleZerstoert', a:'S3+S4', w:'einwarpen', a2:'S5'},
       {t:'alleZerstoert', a:'S3+S4', w:'einwarpen', a2:'S6'},
       {t:'da', a:'S3+S4', d:30, w:'einwarpen', a2:'S5'},
       {t:'da', a:'S3+S4', d:30, w:'einwarpen', a2:'S6'},
       // The Abaddon early, and the Shivans keep coming from then on.
       {t:'da', a:'S1', d:20, w:'einwarpen', a2:'AB'},
       {t:'da', a:'AB', w:'bonus', a2:'Destroy the Abaddon', kurz:'Abaddon', zu:'AB', col:'destroy'},
       {t:'vernichtet', a:'AB', w:'bonusOk', a2:'The Abaddon is destroyed'},
       {t:'da', a:'AB', d:10, w:'nachschub', a2:'shivan'},
       {t:'vernichtet', a:'B1', w:'einwarpen', a2:'E1'},
       // Both lost: the Repulse and Kappa, and the first boarding party.
       {t:'vernichtet', a:'MO+ID', w:'einwarpen', a2:'RE'},
       {t:'vernichtet', a:'MO+ID', w:'einwarpen', a2:'KA'},
       {t:'vernichtet', a:'MO+ID', d:3, w:'einwarpen', a2:'Z1'},
       {t:'vernichtet', a:'MO+ID', w:'jagd', a2:''},
       // A button for each transport as she comes (Silvio: "sonst weiss der
       // Spieler ja gleich wie viele er abwehren muss").
       {t:'da', a:'Z1', w:'nebenziel', a2:'Destroy Shivan transport 1', kurz:'Shivan Transport', zu:'Z1', col:'destroy'},
       {t:'da', a:'Z2', w:'nebenziel', a2:'Destroy Shivan transport 2', kurz:'Shivan Transport', zu:'Z2', col:'destroy'},
       {t:'da', a:'Z3', w:'nebenziel', a2:'Destroy Shivan transport 3', kurz:'Shivan Transport', zu:'Z3', col:'destroy'},
       {t:'da', a:'Z4', w:'nebenziel', a2:'Destroy Shivan transport 4', kurz:'Shivan Transport', zu:'Z4', col:'destroy'},
       {t:'vernichtet', a:'Z1', w:'nebenOk', a2:'', fuer:'TRANSPORT 1'},
       {t:'vernichtet', a:'Z2', w:'nebenOk', a2:'', fuer:'TRANSPORT 2'},
       {t:'vernichtet', a:'Z3', w:'nebenOk', a2:'', fuer:'TRANSPORT 3'},
       {t:'vernichtet', a:'Z4', w:'nebenOk', a2:'', fuer:'TRANSPORT 4'},
       // The next one only once this one is shot down before she is done.
       {t:'vernichtet', a:'Z1', w:'einwarpen', a2:'Z2'},
       {t:'vernichtet', a:'Z2', w:'einwarpen', a2:'Z3'},
       {t:'vernichtet', a:'Z3', w:'einwarpen', a2:'Z4'},
       // With the second transport comes Lambda 1.
       {t:'vernichtet', a:'Z1', w:'einwarpen', a2:'L1'},
       {t:'da', a:'L1', w:'nebenziel', a2:'Protect Lambda 1', kurz:'Lambda 1', zu:'L1', col:'protect'},
       {t:'angedockt', a:'L1', w:'nebenOk', a2:'', fuer:'Lambda 1'},
       {t:'vernichtet', a:'L1', w:'nebenFail', a2:'Lambda 1 was destroyed', fuer:'Lambda 1'},
       {t:'vernichtet', a:'L1', w:'einwarpen', a2:'L2'},
       {t:'da', a:'L2', w:'nebenziel', a2:'Protect Lambda 2', kurz:'Lambda 2', zu:'L2', col:'protect'},
       {t:'angedockt', a:'L2', w:'nebenOk', a2:'', fuer:'Lambda 2'},
       {t:'vernichtet', a:'L2', w:'nebenFail', a2:'Lambda 2 was destroyed', fuer:'Lambda 2'},
       // The Ratna out with a Lambda: success. Nothing comes after it -
       // abzug drops every ship still held back, so neither a transport nor
       // Lambda 2 jumps in at the end (Silvio, 4.12.2026).
       {t:'angedockt', a:'L1', w:'zielerfuellt', a2:'The Ratna is safe'},
       {t:'angedockt', a:'L2', w:'zielerfuellt', a2:'The Ratna is safe'},
       {t:'angedockt', a:'L1', w:'nachschub', a2:'ende'},
       {t:'angedockt', a:'L2', w:'nachschub', a2:'ende'},
       {t:'angedockt', a:'L1', d:4, w:'abzug', a2:'', hold:true},
       {t:'angedockt', a:'L2', d:4, w:'abzug', a2:'', hold:true},
       // Taken or lost: failure.
       {t:'angedockt', a:'Z1', w:'zielverfehlt', a2:'The Shivans took the Ratna'},
       {t:'angedockt', a:'Z2', w:'zielverfehlt', a2:'The Shivans took the Ratna'},
       {t:'angedockt', a:'Z3', w:'zielverfehlt', a2:'The Shivans took the Ratna'},
       {t:'angedockt', a:'Z4', w:'zielverfehlt', a2:'The Shivans took the Ratna'},
       {t:'angedockt', a:'Z1', w:'nachschub', a2:'ende'},
       {t:'angedockt', a:'Z2', w:'nachschub', a2:'ende'},
       {t:'angedockt', a:'Z3', w:'nachschub', a2:'ende'},
       {t:'angedockt', a:'Z4', w:'nachschub', a2:'ende'},
       {t:'angedockt', a:'Z1', d:4, w:'abzug', a2:''},
       {t:'angedockt', a:'Z2', d:4, w:'abzug', a2:''},
       {t:'angedockt', a:'Z3', d:4, w:'abzug', a2:''},
       {t:'angedockt', a:'Z4', d:4, w:'abzug', a2:''},
       {t:'vernichtet', a:'RA', w:'zielverfehlt', a2:'The Ratna was destroyed'},
       {t:'vernichtet', a:'RA', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'RA', d:4, w:'abzug', a2:''},
       // The net only.
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // The Wait (str/str07). The Shivans run a supply convoy to their fleet
  // through the Ikeya node; the GTI lies in wait. One convoy (Silvio,
  // 6.12.2026, /mnt/project-files/str/M41-neu-Entwurf-v2.md): as in the
  // original the SC 5 of the Mephistos are fetched by Elysiums (Omega), the
  // SAC 2 of the Asmodeus by Poseidons (Theta).
  39:{name:'The Wait', era:'str', orig:7, ship:'bozeus', pri:['prom1','banshee'],
      sec:'tsunami', fac:'hol', o:'clear', live:8,
      nodes:[{id:'IK', x:783, y:277, label:'Ikeya Jump Node'}],
      ziel:'Destroy the Shivan convoy',
      brief:{text:'The Shivans are running a supply convoy to their fleet through this jump node.\n'+
                  'Destroy the freighters and transports but leave their cargo intact.\n'+
                  'Our freighters will recover the cargo for analysis.',
             ziele:['Destroy the Shivan convoy', 'Recover the cargo']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'bozeus', side:'ally', label:'Alpha'},
       {id:'B1', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', label:'Beta'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', side:'ally', x:690, y:180, label:'Cerberus'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', side:'ally', x:720, y:240, label:'Cerberus'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', side:'ally', x:720, y:310, label:'Cerberus'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', side:'ally', x:690, y:370, label:'Cerberus'},
       {id:'W1', c:'fi', n:1, size:4, spr:'fiscorpion', fac:'shivan', t:3, x:600, y:270, label:'Scorpion'},
       // The convoy: three Mephistos with an SC 5 each, two Asmodeus with a
       // SAC 2 each, two Azrael. The cargo stays where its freighter dies.
       {id:'F1', c:'fr', n:1, spr:'frmephisto', fac:'shivan', wait:true, warpIn:true, x:130, y:190,
        escape:0.12, escWarp:true, loose:true, label:'SFr Jazera'},
       {id:'F2', c:'fr', n:1, spr:'frmephisto', fac:'shivan', wait:true, warpIn:true, x:130, y:270,
        escape:0.12, escWarp:true, loose:true, label:'SFr Carnifex'},
       {id:'F3', c:'fr', n:1, spr:'frmephisto', fac:'shivan', wait:true, warpIn:true, x:130, y:350,
        escape:0.12, escWarp:true, loose:true, label:'SFr Ephael'},
       {id:'F4', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', wait:true, warpIn:true, x:130, y:230,
        escape:0.12, escWarp:true, loose:true, label:'SFr Faust'},
       {id:'F5', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', wait:true, warpIn:true, x:130, y:310,
        escape:0.12, escWarp:true, loose:true, label:'SFr Lalitha'},
       {id:'C1', c:'fc', n:1, spr:'fcsc5',  fac:'shivan', wait:true, ride:'F1', loose:true, label:'Jazera Cargo'},
       {id:'C2', c:'fc', n:1, spr:'fcsc5',  fac:'shivan', wait:true, ride:'F2', loose:true, label:'Carnifex Cargo'},
       {id:'C3', c:'fc', n:1, spr:'fcsc5',  fac:'shivan', wait:true, ride:'F3', loose:true, label:'Ephael Cargo'},
       {id:'C4', c:'fc', n:1, spr:'fcsac2', fac:'shivan', wait:true, ride:'F4', loose:true, label:'Faust Cargo'},
       {id:'C5', c:'fc', n:1, spr:'fcsac2', fac:'shivan', wait:true, ride:'F5', loose:true, label:'Lalitha Cargo'},
       {id:'Y1', c:'tr', n:1, spr:'trazrael', fac:'shivan', wait:true, warpIn:true, x:110, y:210,
        escape:0.15, escWarp:true, label:'ST Aedax'},
       {id:'Y2', c:'tr', n:1, spr:'trazrael', fac:'shivan', wait:true, warpIn:true, x:110, y:330,
        escape:0.15, escWarp:true, label:'ST Samoud'},
       {id:'E1', c:'fi', n:1, size:4, spr:'fimanticore', fac:'shivan', wait:true, label:'Manticore'},
       // Our recovery ships: Elysiums for the SC 5, Poseidons for the SAC 2.
       {id:'O1', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:260, y:140,
        dockTo:'C1', dockHold:12, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTT Omega 1'},
       {id:'O2', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:270, y:280,
        dockTo:'C2', dockHold:12, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTT Omega 2'},
       {id:'O3', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', wait:true, warpIn:true, x:260, y:420,
        dockTo:'C3', dockHold:12, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTT Omega 3'},
       {id:'T1', mark:'protect', c:'fr', n:1, spr:'frposeidon', side:'ally', wait:true, warpIn:true, x:250, y:200,
        dockTo:'C4', dockHold:12, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTFr Theta 1'},
       {id:'T2', mark:'protect', c:'fr', n:1, spr:'frposeidon', side:'ally', wait:true, warpIn:true, x:250, y:360,
        dockTo:'C5', dockHold:12, dockLabel:'LOADING', jumpIfEmpty:true, label:'GTFr Theta 2'}
     ], ev:[
       // The convoy once the Scorpions are down.
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'F1'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'F2'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'F3'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'F4'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'F5'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'C1'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'C2'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'C3'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'C4'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'C5'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'Y1'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'Y2'},
       {t:'alleZerstoert', a:'W1', d:3, w:'einwarpen', a2:'E1'},
       // One button per ship, each when it is in the field.
       {t:'da', a:'F1', w:'nebenziel', a2:'Destroy SFr Jazera', kurz:'SFr Jazera', zu:'F1', col:'destroy'},
       {t:'da', a:'F2', w:'nebenziel', a2:'Destroy SFr Carnifex', kurz:'SFr Carnifex', zu:'F2', col:'destroy'},
       {t:'da', a:'F3', w:'nebenziel', a2:'Destroy SFr Ephael', kurz:'SFr Ephael', zu:'F3', col:'destroy'},
       {t:'da', a:'F4', w:'nebenziel', a2:'Destroy SFr Faust', kurz:'SFr Faust', zu:'F4', col:'destroy'},
       {t:'da', a:'F5', w:'nebenziel', a2:'Destroy SFr Lalitha', kurz:'SFr Lalitha', zu:'F5', col:'destroy'},
       {t:'da', a:'Y1', w:'nebenziel', a2:'Destroy ST Aedax', kurz:'ST Aedax', zu:'Y1', col:'destroy'},
       {t:'da', a:'Y2', w:'nebenziel', a2:'Destroy ST Samoud', kurz:'ST Samoud', zu:'Y2', col:'destroy'},
       // Our recovery ships once their freighters are done.
       {t:'alleZerstoert', a:'F1+F2+F3', w:'einwarpen', a2:'O1'},
       {t:'alleZerstoert', a:'F1+F2+F3', w:'einwarpen', a2:'O2'},
       {t:'alleZerstoert', a:'F1+F2+F3', w:'einwarpen', a2:'O3'},
       {t:'alleZerstoert', a:'F4+F5', w:'einwarpen', a2:'T1'},
       {t:'alleZerstoert', a:'F4+F5', w:'einwarpen', a2:'T2'},
       {t:'da', a:'O1', w:'nebenziel', a2:'Protect Omega 1', kurz:'Omega 1', zu:'O1', col:'protect'},
       {t:'da', a:'O2', w:'nebenziel', a2:'Protect Omega 2', kurz:'Omega 2', zu:'O2', col:'protect'},
       {t:'da', a:'O3', w:'nebenziel', a2:'Protect Omega 3', kurz:'Omega 3', zu:'O3', col:'protect'},
       {t:'da', a:'T1', w:'nebenziel', a2:'Protect Theta 1', kurz:'Theta 1', zu:'T1', col:'protect'},
       {t:'da', a:'T2', w:'nebenziel', a2:'Protect Theta 2', kurz:'Theta 2', zu:'T2', col:'protect'},
       // The cargo button with the first container left standing.
       {t:'vernichtet', a:'F1', w:'nebenziel', a2:'Recover the cargo', kurz:'Cargo',
        zu:'C1+C2+C3+C4+C5', soll:5, zaehl:'gesichert', col:'protect'},
       {t:'vernichtet', a:'F2', w:'nebenziel', a2:'Recover the cargo', kurz:'Cargo',
        zu:'C1+C2+C3+C4+C5', soll:5, zaehl:'gesichert', col:'protect'},
       {t:'vernichtet', a:'F3', w:'nebenziel', a2:'Recover the cargo', kurz:'Cargo',
        zu:'C1+C2+C3+C4+C5', soll:5, zaehl:'gesichert', col:'protect'},
       {t:'vernichtet', a:'F4', w:'nebenziel', a2:'Recover the cargo', kurz:'Cargo',
        zu:'C1+C2+C3+C4+C5', soll:5, zaehl:'gesichert', col:'protect'},
       {t:'vernichtet', a:'F5', w:'nebenziel', a2:'Recover the cargo', kurz:'Cargo',
        zu:'C1+C2+C3+C4+C5', soll:5, zaehl:'gesichert', col:'protect'},
       // A recovery ship with her container aboard jumps soon.
       {t:'angedockt', a:'O1', d:6, w:'raus', a2:'O1'},
       {t:'angedockt', a:'O2', d:6, w:'raus', a2:'O2'},
       {t:'angedockt', a:'O3', d:6, w:'raus', a2:'O3'},
       {t:'angedockt', a:'T1', d:6, w:'raus', a2:'T1'},
       {t:'angedockt', a:'T2', d:6, w:'raus', a2:'T2'},
       // A convoy ship that got away spoils the order.
       {t:'verlaesst', a:'F1', w:'merken', a2:'convoy escaped'},
       {t:'verlaesst', a:'F2', w:'merken', a2:'convoy escaped'},
       {t:'verlaesst', a:'F3', w:'merken', a2:'convoy escaped'},
       {t:'verlaesst', a:'F4', w:'merken', a2:'convoy escaped'},
       {t:'verlaesst', a:'F5', w:'merken', a2:'convoy escaped'},
       {t:'verlaesst', a:'Y1', w:'merken', a2:'convoy escaped'},
       {t:'verlaesst', a:'Y2', w:'merken', a2:'convoy escaped'},
       {t:'gemerkt', a:'convoy escaped', w:'zielteil', a2:'A convoy ship got away'},
       // F180 (Silvio, 8.12.2026: none of the buttons turned green): every button
       // takes its own result. Convoy ships: green when destroyed, red when one
       // gets away. Recovery ships: green when they leave with their container,
       // red when they are lost or leave empty.
       {t:'vernichtet', a:'F1', w:'nebenOk', a2:'', fuer:'SFr Jazera'},
       {t:'verlaesst', a:'F1', w:'nebenFail', a2:'', fuer:'SFr Jazera'},
       {t:'vernichtet', a:'F2', w:'nebenOk', a2:'', fuer:'SFr Carnifex'},
       {t:'verlaesst', a:'F2', w:'nebenFail', a2:'', fuer:'SFr Carnifex'},
       {t:'vernichtet', a:'F3', w:'nebenOk', a2:'', fuer:'SFr Ephael'},
       {t:'verlaesst', a:'F3', w:'nebenFail', a2:'', fuer:'SFr Ephael'},
       {t:'vernichtet', a:'F4', w:'nebenOk', a2:'', fuer:'SFr Faust'},
       {t:'verlaesst', a:'F4', w:'nebenFail', a2:'', fuer:'SFr Faust'},
       {t:'vernichtet', a:'F5', w:'nebenOk', a2:'', fuer:'SFr Lalitha'},
       {t:'verlaesst', a:'F5', w:'nebenFail', a2:'', fuer:'SFr Lalitha'},
       {t:'vernichtet', a:'Y1', w:'nebenOk', a2:'', fuer:'ST Aedax'},
       {t:'verlaesst', a:'Y1', w:'nebenFail', a2:'', fuer:'ST Aedax'},
       {t:'vernichtet', a:'Y2', w:'nebenOk', a2:'', fuer:'ST Samoud'},
       {t:'verlaesst', a:'Y2', w:'nebenFail', a2:'', fuer:'ST Samoud'},
       {t:'angedockt', a:'O1', w:'merken', a2:'O1 loaded'},
       {t:'verlaesst', a:'O1', wenn:{t:'gemerkt', a:'O1 loaded'}, w:'nebenOk', a2:'', fuer:'Omega 1'},
       {t:'leer', a:'O1', w:'nebenFail', a2:'', fuer:'Omega 1'},
       {t:'vernichtet', a:'O1', w:'nebenFail', a2:'', fuer:'Omega 1'},
       {t:'angedockt', a:'O2', w:'merken', a2:'O2 loaded'},
       {t:'verlaesst', a:'O2', wenn:{t:'gemerkt', a:'O2 loaded'}, w:'nebenOk', a2:'', fuer:'Omega 2'},
       {t:'leer', a:'O2', w:'nebenFail', a2:'', fuer:'Omega 2'},
       {t:'vernichtet', a:'O2', w:'nebenFail', a2:'', fuer:'Omega 2'},
       {t:'angedockt', a:'O3', w:'merken', a2:'O3 loaded'},
       {t:'verlaesst', a:'O3', wenn:{t:'gemerkt', a:'O3 loaded'}, w:'nebenOk', a2:'', fuer:'Omega 3'},
       {t:'leer', a:'O3', w:'nebenFail', a2:'', fuer:'Omega 3'},
       {t:'vernichtet', a:'O3', w:'nebenFail', a2:'', fuer:'Omega 3'},
       {t:'angedockt', a:'T1', w:'merken', a2:'T1 loaded'},
       {t:'verlaesst', a:'T1', wenn:{t:'gemerkt', a:'T1 loaded'}, w:'nebenOk', a2:'', fuer:'Theta 1'},
       {t:'leer', a:'T1', w:'nebenFail', a2:'', fuer:'Theta 1'},
       {t:'vernichtet', a:'T1', w:'nebenFail', a2:'', fuer:'Theta 1'},
       {t:'angedockt', a:'T2', w:'merken', a2:'T2 loaded'},
       {t:'verlaesst', a:'T2', wenn:{t:'gemerkt', a:'T2 loaded'}, w:'nebenOk', a2:'', fuer:'Theta 2'},
       {t:'leer', a:'T2', w:'nebenFail', a2:'', fuer:'Theta 2'},
       {t:'vernichtet', a:'T2', w:'nebenFail', a2:'', fuer:'Theta 2'},
       // The end: every convoy ship down or gone, every recovery ship out
       // with her container or lost.
       {t:'alleZerstoert', a:'F1+F2+F3+F4+F5+Y1+Y2', wenn:{t:'alleZerstoert', a:'O1+O2+O3+T1+T2'},
        solange:{t:'gemerkt', a:'convoy escaped'}, w:'zielerfuellt', a2:'The convoy was destroyed'},
       {t:'alleZerstoert', a:'F1+F2+F3+F4+F5+Y1+Y2', wenn:{t:'alleZerstoert', a:'O1+O2+O3+T1+T2'},
        d:1, w:'nebenEnde', a2:''},
       {t:'alleZerstoert', a:'F1+F2+F3+F4+F5+Y1+Y2', wenn:{t:'alleZerstoert', a:'O1+O2+O3+T1+T2'},
        d:3, w:'abzug', a2:'', hold:true},
       {t:'sek', a:1200, w:'abzug', a2:''}
     ]},

  // Hellfire (str/str08). A Shivan cruiser group, Hellfire, makes for the
  // Ikeya node to rejoin the main fleet. Beta and Delta bomb the cruisers,
  // Alpha and Gamma keep the fighters off them. The Monitor is there from
  // the start and is attacked; the Leto comes later.
  40:{name:'Hellfire', era:'str', orig:8, ship:'fiherc', pri:['prom1','avenger'],
      sec:'hornet1', fac:'hol', o:'clear', live:8,
      nodes:[{id:'IK', x:783, y:277, label:'Ikeya Jump Node'}],
      ziel:'Destroy Hellfire',
      zielKurz:'Hellfire', zielZu:'H1+H2+H3+H4', zielSoll:4, zielZaehl:'vernichtet', zielCol:'destroy',
      brief:{text:'A Shivan cruiser group designated Hellfire is heading to the Ikeya jump node to '+
                  'rejoin the main Shivan fleet.\n'+
                  'Our bombers will destroy as many of the cruisers as possible before they reach it.\n'+
                  'Fighter wings will keep the Shivan fighters off the bombers.',
             ziele:['Destroy Hellfire', 'Defend the Monitor']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fiherc', side:'ally', label:'Alpha'},
       {id:'GA', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', label:'Gamma'},
       // The bombers come in one wing after the other: eight of them from
       // the first second took the four cruisers in eighteen seconds.
       {id:'BE', c:'bo', n:1, size:2, spr:'bozeus', side:'ally', wait:true, label:'Beta'},
       {id:'DE', c:'bo', n:1, size:2, spr:'bomedusa', side:'ally', wait:true, label:'Delta'},
       // Silvio, 4.12.2026: "selbstverstaendlich ein Fehlschlag ..., wenn
       // die Monitor faellt".
       // hp:2.5 - at the plain Leviathan's hull the cruisers sank her in
       // forty seconds, before the bombers had done their work.
       {id:'MN', mark:'protect', c:'cr', n:1, spr:'crleviathan', side:'ally', still:true, stay:true,
        noWarp:true, noWings:true, x:380, y:440, hp:2.5, label:'GTC Monitor'},
       // The cruisers, under way to the node from the first second.
       {id:'H1', c:'cr', n:1, spr:'crlilith', fac:'shivan', noWarp:true, x:150, y:150, escape:0.05,
        escWarp:true, label:'SC Hellfire 1'},
       {id:'H2', c:'cr', n:1, spr:'crcain', fac:'shivan', noWarp:true, x:110, y:240, escape:0.05,
        escWarp:true, label:'SC Hellfire 2'},
       {id:'H3', c:'cr', n:1, spr:'crcain', fac:'shivan', noWarp:true, x:150, y:330, escape:0.05,
        escWarp:true, label:'SC Hellfire 3'},
       {id:'H4', c:'cr', n:1, spr:'crcain', fac:'shivan', noWarp:true, x:90, y:410, escape:0.05,
        escWarp:true, label:'SC Hellfire 4'},
       {id:'W1', c:'fi', n:1, size:4, spr:'fiscorpion',  fac:'shivan', t:3, x:250, y:260, label:'Agni'},
       {id:'W2', c:'fi', n:1, size:3, spr:'fibasilisk',  fac:'shivan', wait:true, label:'Varuna'},
       {id:'W3', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', wait:true, label:'Yama'},
       {id:'LE', c:'cr', n:1, spr:'crleviathan', side:'ally', wait:true, stay:true, noWings:true,
        x:560, y:150, label:'GTC Leto'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Defend the Monitor', kurz:'Monitor', zu:'MN', col:'protect'},
       {t:'sek', a:20, w:'einwarpen', a2:'BE'},
       {t:'sek', a:50, w:'einwarpen', a2:'DE'},
       {t:'da', a:'W1', w:'nebenziel', a2:'Destroy the Shivan fighters', kurz:'Fighters',
        zu:'W1+W2+W3', soll:10, zaehl:'abschuss', col:'destroy'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'W2'},
       {t:'da', a:'W1', d:40, w:'einwarpen', a2:'W2'},
       {t:'alleZerstoert', a:'W2', w:'einwarpen', a2:'W3'},
       {t:'da', a:'W2', d:40, w:'einwarpen', a2:'W3'},
       // Two of the four gone: the Leto.
       {t:'anzahlUnter', a:'H1+H2+H3+H4', b:3, w:'einwarpen', a2:'LE'},
       {t:'vernichtet', a:'MN', w:'zielverfehlt', a2:'The Monitor was destroyed'},
       {t:'vernichtet', a:'MN', w:'nebenEnde', a2:''},
       {t:'vernichtet', a:'MN', d:3, w:'abzug', a2:''},
       // Every cruiser down or through, and no more fighters coming: the
       // order is judged by its tally.
       {t:'alleZerstoert', a:'H1+H2+H3+H4', wenn:{t:'alleZerstoert', a:'W3'},
        w:'zielEnde', a2:'Hellfire has been dealt with'},
       {t:'alleZerstoert', a:'H1+H2+H3+H4', wenn:{t:'alleZerstoert', a:'W3'}, w:'nebenEnde', a2:''},
       {t:'alleZerstoert', a:'H1+H2+H3+H4', wenn:{t:'alleZerstoert', a:'W3'}, d:3, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // The Return to Ross 128 (str/str09). Lokis scout a nexus of Shivan
  // activity, out of contact with Command. They find unknown Terran
  // cruisers, a transport and Poseidons recovering Shivan cargo. FS3 has no
  // stealth: the Lokis fly in the open, and the unknown ships read neutral
  // and hold their fire (disguise, as in M78, the other way round) until
  // the first cruiser is scanned or one of them is hit.
  41:{name:'The Return to Ross 128', era:'str', orig:9, ship:'filoki', pri:['prom1','avenger'],
      sec:'hornet1', fac:'hol', o:'clear', live:10, disguise:true, coverNeutral:true,
      ziel:'Scan the targets of opportunity',
      zielKurz:'Scan cruisers', zielZu:'C1+C2', zielSoll:2, zielZaehl:'gescannt', zielCol:'none',
      brief:{text:'Our squadron is scouting ahead of the main thrust into Ross 128, near the site of '+
                  'the original Shivan attack.\n'+
                  'Our communications network there was destroyed. You will be on your own.\n'+
                  'Scan everything you find and bring the data home.',
             ziele:['Scan the targets of opportunity']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'filoki', side:'ally', disguised:true, label:'Alpha'},
       {id:'B1', c:'fi', n:1, size:3, spr:'filoki', side:'ally', disguised:true, label:'Beta'},
       // The unknown ships. Neutral until the cover is blown; the cruisers
       // fight back from then on like any armed ship.
       {id:'C1', c:'cr', n:1, spr:'crleviathan', fac:'ntf', noWarp:true, noFlee:true, scan:true, still:true,
        x:520, y:170, label:'Unknown Cruiser 1'},
       {id:'C2', c:'cr', n:1, spr:'crleviathan', fac:'ntf', noWarp:true, noFlee:true, scan:true, still:true,
        x:600, y:380, label:'Unknown Cruiser 2'},
       {id:'TE', c:'tr', n:1, spr:'trelysium', fac:'ntf', still:true, noFlee:true, x:420, y:280,
        label:'GTT Teloron'},
       {id:'LA', c:'tr', n:1, spr:'trazrael', fac:'shivan', still:true, noFlee:true, scan:true,
        x:680, y:270, label:'ST Lakshmi'},
       {id:'K1', c:'fr', n:1, spr:'frposeidon', fac:'ntf', still:true, noFlee:true, x:640, y:150, label:'Kappa 1'},
       {id:'K2', c:'fr', n:1, spr:'frposeidon', fac:'ntf', still:true, noFlee:true, x:700, y:200, label:'Kappa 2'},
       {id:'K3', c:'fr', n:1, spr:'frposeidon', fac:'ntf', still:true, noFlee:true, x:700, y:340, label:'Kappa 3'},
       {id:'X1', c:'fc', n:1, spr:'fcsac2', fac:'shivan', ride:'K1', scan:true, label:'Shivan Cargo 1'},
       {id:'X2', c:'fc', n:1, spr:'fcsac2', fac:'shivan', ride:'K2', scan:true, label:'Shivan Cargo 2'},
       {id:'X3', c:'fc', n:1, spr:'fcsac2', fac:'shivan', ride:'K3', scan:true, label:'Shivan Cargo 3'},
       {id:'SC', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', x:460, y:130, label:'Scald'},
       {id:'GE', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', x:480, y:420, label:'Geri'},
       {id:'TY', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, label:'Tyr'},
       {id:'HR', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, label:'Hrid'}
     ], ev:[
       {t:'sek', a:1, w:'bonus', a2:'Scan the Lakshmi', kurz:'Scan Lakshmi', zu:'LA', col:'none'},
       {t:'sek', a:1, w:'bonus', a2:'Scan the cargo', kurz:'Scan cargo', zu:'X1+X2+X3',
        soll:3, zaehl:'gescannt', col:'none'},
       {t:'gescannt', a:'LA', w:'bonusOk', a2:'The Lakshmi is scanned', fuer:'Scan Lakshmi'},
       // The first cruiser scanned gives the squadron away.
       {t:'gescannt', a:'C1', w:'auffliegen', a2:''},
       {t:'gescannt', a:'C2', w:'auffliegen', a2:''},
       {t:'aufgeflogen', w:'aufdecken', a2:'C1', a:''},
       {t:'aufgeflogen', w:'aufdecken', a2:'C2', a:''},
       {t:'aufgeflogen', w:'aufdecken', a2:'TE', a:''},
       {t:'aufgeflogen', d:2, w:'einwarpen', a2:'TY', a:''},
       {t:'aufgeflogen', d:8, w:'einwarpen', a2:'HR', a:''},
       // A scan counts even if the cruiser falls afterwards.
       {t:'gescannt', a:'C1', w:'merken', a2:'c1 scanned'},
       {t:'gescannt', a:'C2', w:'merken', a2:'c2 scanned'},
       {t:'gemerkt', a:'c1 scanned', wenn:{t:'gemerkt', a:'c2 scanned'},
        w:'zielerfuellt', a2:'Both cruisers are scanned'},
       // The order is done with the second scan, but the mission goes on
       // until the wings that answer the blown cover are down: time for
       // the bonus scans, and a fight to get out of.
       {t:'gemerkt', a:'c1 scanned', wenn:{t:'gemerkt', a:'c2 scanned'}, w:'merken', a2:'both scanned'},
       {t:'alleZerstoert', a:'TY+HR+SC+GE', wenn:{t:'gemerkt', a:'both scanned'}, d:3, w:'abzug', a2:'', hold:true},
       {t:'vernichtet', a:'C1', solange:{t:'gemerkt', a:'c1 scanned'}, w:'zielverfehlt',
        a2:'A cruiser was lost unscanned'},
       {t:'vernichtet', a:'C2', solange:{t:'gemerkt', a:'c2 scanned'}, w:'zielverfehlt',
        a2:'A cruiser was lost unscanned'},
       {t:'vernichtet', a:'C1', solange:{t:'gemerkt', a:'c1 scanned'}, d:3, w:'abzug', a2:''},
       {t:'vernichtet', a:'C2', solange:{t:'gemerkt', a:'c2 scanned'}, d:3, w:'abzug', a2:''},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // The Last Hurrah (str/str10). The 122nd and the Giordano have saturated
  // the Archon's hiding place with the new EMP missile. The Shivans stand
  // there, seen but on no sensor (hidden), and are revealed stage by stage.
  // Once the Archon and her cruisers are down, the 122nd comes back and
  // turns on the squadron: the last fight (Silvio, 4.12.2026, card).
  42:{name:'The Last Hurrah', era:'str', orig:10, ship:'fiherc', pri:['prom1','avenger'],
      sec:'hornet1', fac:'hol', o:'clear', live:8,
      ziel:'Destroy the Archon and her escort',
      zielKurz:'Archon', zielZu:'AR', zielCol:'destroy',
      brief:{text:'Allied forces hunted down the last remaining Shivan forces in Ross 128. To finish them, we must '+
                  'destroy their command ship, the SD Archon, and her escort.\n'+
                  'The 122nd squadron has saturated the area with the new EMP missile. Enemy ships '+
                  'won\'t be able to fire for some time, but will regain defensive capabilities over time.\n'+
                  'Destroy the Archon and every ship that guards her.',
             ziele:['Destroy the Archon and her escort']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fiherc', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:4, spr:'fiapollo', side:'ally', label:'Beta'},
       {id:'GA', c:'fi', n:1, size:3, spr:'fivalyrie', side:'ally', label:'Gamma'},
       // The 122nd and the Giordano are finishing up as the squadron comes.
       {id:'IO', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', label:'Iota'},
       {id:'KP', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', label:'Kappa'},
       {id:'GI', c:'cr', n:1, spr:'scfaustus', side:'ally', noWarp:true, noWings:true, x:200, y:420,
        label:'GTSC Giordano'},
       // Stage 1: the sentry guns, hidden in the EMP field, and fighters.
       {id:'TR', c:'sg', n:1, spr:'sgtrident', fac:'shivan', hidden:true, still:true, x:430, y:170},
       {id:'TR', c:'sg', n:1, spr:'sgtrident', fac:'shivan', hidden:true, still:true, x:470, y:380},
       {id:'TR', c:'sg', n:1, spr:'sgtrident', fac:'shivan', hidden:true, still:true, x:520, y:240},
       {id:'TR', c:'sg', n:1, spr:'sgtrident', fac:'shivan', hidden:true, still:true, x:520, y:320},
       {id:'W1', c:'fi', n:1, size:4, spr:'fiscorpion', fac:'shivan', wait:true, label:'Brahma'},
       // Stage 2: freighters and transports.
       {id:'FR', c:'fr', n:1, spr:'frmephisto', fac:'shivan', hidden:true, still:true, x:600, y:130, label:'SFr Hiranya'},
       {id:'FR', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', hidden:true, still:true, x:640, y:430, label:'SFr Kali'},
       {id:'TP', c:'tr', n:1, spr:'trazrael', fac:'shivan', hidden:true, still:true, x:580, y:210, label:'ST Ravana'},
       {id:'TP', c:'tr', n:1, spr:'trazrael', fac:'shivan', hidden:true, still:true, x:580, y:350, label:'ST Kumbha'},
       {id:'W2', c:'fi', n:1, size:3, spr:'fibasilisk', fac:'shivan', wait:true, label:'Durja'},
       // Stage 3: the four cruisers.
       {id:'GO', c:'cr', n:1, spr:'crcain',   fac:'shivan', hidden:true, still:true, noWarp:true, noFlee:true,
        x:650, y:180, label:'SC Golem'},
       {id:'CH', c:'cr', n:1, spr:'crcain',   fac:'shivan', hidden:true, still:true, noWarp:true, noFlee:true,
        x:690, y:290, label:'SC Chimera'},
       {id:'OG', c:'cr', n:1, spr:'crcain',   fac:'shivan', hidden:true, still:true, noWarp:true, noFlee:true,
        x:650, y:400, label:'SC Ogre'},
       {id:'KR', c:'cr', n:1, spr:'crlilith', fac:'shivan', hidden:true, still:true, noWarp:true, noFlee:true,
        x:560, y:280, label:'SC Kraken'},
       {id:'W3', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', wait:true, label:'Surya'},
       // Stage 4: the Archon.
       {id:'AR', c:'de', n:1, spr:'dedemon', fac:'shivan', hidden:true, still:true, noWarp:true, noFlee:true,
        x:740, y:270, label:'SD Archon'},
       // The bombers, with the cruisers; a wing shot down comes once more.
       {id:'DE', c:'bo', n:1, size:4, spr:'bomedusa', side:'ally', wait:true, label:'Delta'},
       {id:'EP', c:'bo', n:1, size:3, spr:'boursa', side:'ally', wait:true, label:'Epsilon'},
       {id:'D2', c:'bo', n:1, size:4, spr:'bomedusa', side:'ally', wait:true, label:'Delta'},
       {id:'P2', c:'bo', n:1, size:3, spr:'boursa', side:'ally', wait:true, label:'Epsilon'},
       // The betrayal: the 122nd comes back and turns.
       {id:'I2', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', wait:true, label:'Iota'},
       {id:'K2', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', wait:true, label:'Kappa'},
       {id:'G2', c:'cr', n:1, spr:'scfaustus', side:'ally', wait:true, noWings:true, x:200, y:420,
        label:'GTSC Giordano'}
     ], ev:[
       // The 122nd and the Giordano leave as the squadron arrives.
       {t:'sek', a:4, w:'raus', a2:'IO'},
       {t:'sek', a:4, w:'raus', a2:'KP'},
       {t:'sek', a:5, w:'raus', a2:'GI'},
       // Stage 1: the EMP wears off on the small ships.
       {t:'sek', a:10, w:'aufdecken', a2:'TR'},
       {t:'sek', a:10, w:'einwarpen', a2:'W1'},
       {t:'da', a:'W1', w:'nebenziel', a2:'Destroy the Shivan fighters', kurz:'Fighters',
        zu:'W1+W2+W3', soll:10, zaehl:'abschuss', col:'destroy'},
       // Stage 2 once the fighters of stage 1 are down.
       {t:'alleZerstoert', a:'W1', w:'aufdecken', a2:'FR'},
       {t:'alleZerstoert', a:'W1', w:'aufdecken', a2:'TP'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'W2'},
       {t:'alleZerstoert', a:'W1', w:'nebenziel', a2:'Destroy the freighters and transports',
        kurz:'Freighters', zu:'FR+TP', soll:4, zaehl:'abschuss', col:'destroy'},
       // Stage 3 once those are down: the cruisers, and our bombers.
       {t:'alleZerstoert', a:'FR+TP', w:'aufdecken', a2:'GO'},
       {t:'alleZerstoert', a:'FR+TP', w:'aufdecken', a2:'CH'},
       {t:'alleZerstoert', a:'FR+TP', w:'aufdecken', a2:'OG'},
       {t:'alleZerstoert', a:'FR+TP', w:'aufdecken', a2:'KR'},
       {t:'alleZerstoert', a:'FR+TP', w:'einwarpen', a2:'W3'},
       {t:'alleZerstoert', a:'FR+TP', d:3, w:'einwarpen', a2:'DE'},
       {t:'alleZerstoert', a:'FR+TP', d:5, w:'einwarpen', a2:'EP'},
       {t:'alleZerstoert', a:'FR+TP', w:'nebenziel', a2:'Destroy the cruisers', kurz:'Cruisers',
        zu:'GO+CH+OG+KR', soll:4, zaehl:'vernichtet', col:'destroy'},
       {t:'vernichtet', a:'DE', w:'einwarpen', a2:'D2'},
       {t:'vernichtet', a:'EP', w:'einwarpen', a2:'P2'},
       // Stage 4 once two of the cruisers are down.
       {t:'anzahlUnter', a:'GO+CH+OG+KR', b:3, w:'aufdecken', a2:'AR'},
       // The Archon and her cruisers down: the betrayal.
       {t:'alleZerstoert', a:'AR+GO+CH+OG+KR', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'AR+GO+CH+OG+KR', w:'zielerfuellt', a2:'The Archon and her escort are destroyed'},
       {t:'alleZerstoert', a:'AR+GO+CH+OG+KR', d:4, w:'einwarpen', a2:'I2'},
       {t:'alleZerstoert', a:'AR+GO+CH+OG+KR', d:4, w:'einwarpen', a2:'K2'},
       {t:'alleZerstoert', a:'AR+GO+CH+OG+KR', d:4, w:'einwarpen', a2:'G2'},
       {t:'da', a:'I2+K2', d:4, w:'seite', a2:'I2'},
       {t:'da', a:'I2+K2', d:4, w:'seite', a2:'K2'},
       {t:'da', a:'I2+K2', d:4, w:'nebenziel', a2:'Destroy the 122nd', kurz:'122nd', zu:'I2+K2',
        soll:8, zaehl:'abschuss', col:'destroy'},
       {t:'da', a:'G2', d:5, w:'raus', a2:'G2'},
       // The last fight over: the end.
       {t:'alleZerstoert', a:'I2+K2', w:'nebenEnde', a2:''},
       {t:'alleZerstoert', a:'I2+K2', d:3, w:'abzug', a2:'', hold:true},
       {t:'sek', a:1200, w:'abzug', a2:''}
     ]},

  // Betrayed (str/str11). Back from the Shivans, the squadron finds the
  // Krios under attack by GTI bombers, her weapons and engines gone. She
  // falls and sends her eight pods. The GTSC Ymir, a jammer kept off every
  // sensor, comes up once she is gone; with her down the call goes out,
  // the Soyakaze comes and the GTI cruisers Aesir and Vanir with her.
  // Silvio, 10.12.2026: the Krios stands in the field from the first second
  // at 60 % hull, already under fire; no stealth fighters; the Ymir is seen
  // from the start but has no bracket and no radar icon, cannot be locked
  // and every ship ignores her until the Krios has fallen.
  43:{name:'Betrayed', era:'str', orig:11, ship:'fiherc', pri:['prom1','banshee'],
      sec:'interceptor', fac:'hol', o:'clear', live:10,
      ziel:'Defend the Krios',
      zielKurz:'Krios', zielZu:'KR', zielCol:'protect',
      brief:{text:'The GTD Krios is under attack by GTI bombers. Her weapons and engines are offline.\n'+
                  'Defend the Krios and protect her escape pods.',
             ziele:['Defend the Krios', 'Protect the escape pods']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fiherc', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', label:'Beta'},
       {id:'GA', c:'bo', n:1, size:3, spr:'bozeus', side:'ally', label:'Gamma'},
       {id:'DE', c:'bo', n:1, size:3, spr:'bomedusa', side:'ally', label:'Delta'},
       {id:'EP', c:'bo', n:1, size:3, spr:'boursa', side:'ally', label:'Epsilon'},
       // Weapons and engines out (original): she cannot fight back, and her
       // end comes from the eight bombers alone, never a script.
       {id:'KR', c:'de', n:1, spr:'deorionright', side:'ally', still:true, noWarp:true, noWings:true,
        stay:true, hurt:0.6, subsDown:'weapons+engines', allBombers:true, x:250, y:300, label:'GTD Krios'},
       {id:'GE', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', t:1, x:430, y:200, label:'Geri'},
       {id:'BU', c:'bo', n:1, size:4, spr:'boursa',   fac:'ntf', t:1, x:430, y:400, label:'Buri'},
       // Measured: eight bombers take a fifth of her hull before our wings
       // have them down, so more come, a pair of wings at a time, until
       // she falls (draft: "Wenn nicht, kommen mehr Bomber").
       {id:'G2', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:440, y:170, label:'Geri'},
       {id:'B2', c:'bo', n:1, size:4, spr:'boursa',   fac:'ntf', wait:true, x:440, y:410, label:'Buri'},
       {id:'G3', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:400, y:190, label:'Geri'},
       {id:'B3', c:'bo', n:1, size:4, spr:'boursa',   fac:'ntf', wait:true, x:400, y:430, label:'Buri'},
       {id:'G4', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:420, y:170, label:'Geri'},
       {id:'B4', c:'bo', n:1, size:4, spr:'boursa',   fac:'ntf', wait:true, x:420, y:410, label:'Buri'},
       {id:'G5', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:440, y:190, label:'Geri'},
       {id:'B5', c:'bo', n:1, size:4, spr:'boursa',   fac:'ntf', wait:true, x:440, y:430, label:'Buri'},
       {id:'G6', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:400, y:170, label:'Geri'},
       {id:'B6', c:'bo', n:1, size:4, spr:'boursa',   fac:'ntf', wait:true, x:400, y:410, label:'Buri'},
       {id:'G7', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:420, y:190, label:'Geri'},
       {id:'B7', c:'bo', n:1, size:4, spr:'boursa',   fac:'ntf', wait:true, x:420, y:430, label:'Buri'},
       {id:'BR', c:'fi', n:1, size:4, spr:'filoki',   fac:'ntf', t:2, x:620, y:180, label:'Bragi'},
       {id:'SK', c:'fi', n:1, size:4, spr:'filoki',   fac:'ntf', t:2, x:620, y:380, label:'Skadi'},
       // The jammer: in the field from the start, off every sensor, silent
       // and untouchable until she is revealed (veil).
       {id:'YM', c:'cr', n:1, spr:'scfaustus', fac:'ntf', hidden:true, veil:true, still:true,
        noWarp:true, noFlee:true, x:690, y:110, label:'GTSC Ymir'},
       {id:'HR', c:'fi', n:1, size:4, spr:'fiherc', fac:'ntf', wait:true, x:700, y:160, label:'Hrid'},
       {id:'H2', c:'fi', n:1, size:4, spr:'fiherc', fac:'ntf', wait:true, x:700, y:160, label:'Hrid'},
       {id:'FK', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, label:'Freki'},
       {id:'F2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, label:'Freki'},
       // Her eight pods, out of her wreck.
       {id:'P1', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 1'},
       {id:'P2', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 2'},
       {id:'P3', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 3'},
       {id:'P4', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 4'},
       {id:'P5', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 5'},
       {id:'P6', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 6'},
       {id:'P7', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 7'},
       {id:'P8', c:'ep', n:1, spr:'ephermes', side:'ally', mark:'protect', wait:true, from:'KR', cross:-2.9, land:'SO', label:'Krios Pod 8'},
       // The call goes out once the jammer is down.
       {id:'SO', c:'de', n:1, spr:'deorionright', side:'ally', wait:true, still:true, stay:true, noWings:true,
        x:170, y:150, label:'GTD Soyakaze'},
       {id:'SI', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Sigma'},
       {id:'TA', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', wait:true, label:'Tau'},
       {id:'AE', c:'cr', n:1, spr:'crleviathan', fac:'ntf', wait:true, still:true, noFlee:true,
        x:640, y:200, label:'GTC Aesir'},
       {id:'VA', c:'cr', n:1, spr:'crleviathan', fac:'ntf', wait:true, still:true, noFlee:true,
        x:640, y:380, label:'GTC Vanir'},
       {id:'SC', c:'fi', n:1, size:4, spr:'fiherc', fac:'ntf', wait:true, label:'Scald'}
     ], ev:[
       {t:'alleZerstoert', a:'GE+BU', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G2'},
       {t:'da', a:'GE', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G2'},
       {t:'alleZerstoert', a:'GE+BU', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B2'},
       {t:'da', a:'GE', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B2'},
       {t:'alleZerstoert', a:'G2+B2', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G3'},
       {t:'da', a:'G2', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G3'},
       {t:'alleZerstoert', a:'G2+B2', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B3'},
       {t:'da', a:'G2', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B3'},
       {t:'alleZerstoert', a:'G3+B3', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G4'},
       {t:'da', a:'G3', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G4'},
       {t:'alleZerstoert', a:'G3+B3', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B4'},
       {t:'da', a:'G3', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B4'},
       {t:'alleZerstoert', a:'G4+B4', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G5'},
       {t:'da', a:'G4', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G5'},
       {t:'alleZerstoert', a:'G4+B4', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B5'},
       {t:'da', a:'G4', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B5'},
       {t:'alleZerstoert', a:'G5+B5', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G6'},
       {t:'da', a:'G5', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G6'},
       {t:'alleZerstoert', a:'G5+B5', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B6'},
       {t:'da', a:'G5', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B6'},
       {t:'alleZerstoert', a:'G6+B6', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G7'},
       {t:'da', a:'G6', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'G7'},
       {t:'alleZerstoert', a:'G6+B6', solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B7'},
       {t:'da', a:'G6', d:12, solange:{t:'vernichtet', a:'KR'}, w:'einwarpen', a2:'B7'},
       // Still standing when the last bombers come: every wing goes for her
       // and more keep coming until she falls (as the Einstein in M36) -
       // a strong player must not be able to keep her alive for ever.
       {t:'da', a:'G7', solange:{t:'vernichtet', a:'KR'}, w:'nachschub', a2:'ntf'},
       {t:'da', a:'G7', solange:{t:'vernichtet', a:'KR'}, w:'jagd', a2:'KR'},
       {t:'vernichtet', a:'KR', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'KR', w:'jagd', a2:''},
       // The Krios falls: her pods go, the bombers leave.
       {t:'vernichtet', a:'KR', w:'zielteil', a2:'The Krios was lost'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'GE'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'BU'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'G2'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'B2'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'G3'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'B3'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'G4'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'B4'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'G5'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'B5'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'G6'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'B6'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'G7'},
       {t:'vernichtet', a:'KR', d:1, w:'raus', a2:'B7'},
       // The pods' button comes with the pods: all through green, some
       // yellow, none red.
       // Silvio (F184): the pods leave her hangar before she blows, as in
       // the original ("Krios hurt"), and the Soyakaze comes for them.
       {t:'rumpfUnter', a:'KR', b:25, w:'einwarpen', a2:'SO'},
       {t:'rumpfUnter', a:'KR', b:22, w:'einwarpen', a2:'P1'},
       {t:'rumpfUnter', a:'KR', b:22, d:1.2, w:'einwarpen', a2:'P2'},
       {t:'rumpfUnter', a:'KR', b:22, d:2.4, w:'einwarpen', a2:'P3'},
       {t:'rumpfUnter', a:'KR', b:22, d:3.6, w:'einwarpen', a2:'P4'},
       {t:'rumpfUnter', a:'KR', b:22, d:4.8, w:'einwarpen', a2:'P5'},
       {t:'rumpfUnter', a:'KR', b:22, d:6, w:'einwarpen', a2:'P6'},
       {t:'rumpfUnter', a:'KR', b:22, d:7.2, w:'einwarpen', a2:'P7'},
       {t:'rumpfUnter', a:'KR', b:22, d:8.4, w:'einwarpen', a2:'P8'},
       {t:'da', a:'P1', w:'nebenziel', a2:'Protect the escape pods', kurz:'Escape pods',
        zu:'P1+P2+P3+P4+P5+P6+P7+P8', soll:8, zaehl:'gerettet', col:'protect'},
       {t:'alleZerstoert', a:'P1+P2+P3+P4+P5+P6+P7+P8', w:'nebenEnde', a2:'', fuer:'Escape pods'},
       // Shortly after: the Ymir comes up, order and button at once.
       {t:'vernichtet', a:'KR', d:5, w:'aufdecken', a2:'YM'},
       {t:'vernichtet', a:'KR', d:5, w:'markieren', a2:'YM:destroy'},
       {t:'vernichtet', a:'KR', d:5, w:'nebenziel', a2:'Destroy the science vessel', kurz:'Ymir',
        zu:'YM', col:'destroy'},
       {t:'vernichtet', a:'KR', d:5, w:'einwarpen', a2:'HR'},
       {t:'alleZerstoert', a:'HR', solange:{t:'vernichtet', a:'AE+VA'}, w:'einwarpen', a2:'H2'},
       // Half of Hrid and Skadi down: Freki.
       {t:'anzahlUnter', a:'HR+SK', b:5, w:'einwarpen', a2:'FK'},
       {t:'alleZerstoert', a:'FK', solange:{t:'vernichtet', a:'AE+VA'}, w:'einwarpen', a2:'F2'},
       // The jammer down: the call goes out.
       {t:'vernichtet', a:'YM', w:'nebenOk', a2:'The Ymir is destroyed', fuer:'Ymir'},
       {t:'vernichtet', a:'YM', d:4, w:'einwarpen', a2:'SI'},
       {t:'vernichtet', a:'YM', d:4, w:'einwarpen', a2:'TA'},
       {t:'vernichtet', a:'YM', d:10, w:'einwarpen', a2:'AE'},
       {t:'vernichtet', a:'YM', d:10, w:'einwarpen', a2:'VA'},
       {t:'vernichtet', a:'YM', d:11, w:'einwarpen', a2:'SC'},
       {t:'da', a:'AE', w:'nebenziel', a2:'Destroy the Aesir', kurz:'Aesir', zu:'AE', col:'destroy'},
       {t:'da', a:'VA', w:'nebenziel', a2:'Destroy the Vanir', kurz:'Vanir', zu:'VA', col:'destroy'},
       {t:'vernichtet', a:'AE', w:'nebenOk', a2:'The Aesir is destroyed', fuer:'Aesir'},
       {t:'vernichtet', a:'VA', w:'nebenOk', a2:'The Vanir is destroyed', fuer:'Vanir'},
       // Ymir, pods and both cruisers done: the end. Nothing comes after.
       {t:'vernichtet', a:'AE+VA', wenn:{t:'alleZerstoert', a:'P1+P2+P3+P4+P5+P6+P7+P8'},
        w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'AE+VA', wenn:{t:'alleZerstoert', a:'P1+P2+P3+P4+P5+P6+P7+P8'},
        d:3, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // Exodus (str/str12). After the Repulse struck the Abydos (Bad Blood),
  // a convoy of diplomats, officers and refugees runs for the rendezvous;
  // the rebels read our fleet communications and attack. Silvio,
  // 10.12.2026: the convoy jumps in one ship after another and makes for
  // the jump node across the field; the Challenger and the Bastet jump in
  // at that node as the first convoy ship reaches it. Every convoy ship
  // jumps out at the node and not before. While convoy ships are still in
  // the field the rebels keep coming, the next wing when the one before is
  // down. The original makes the Kauket and Alpha 2 to 4 invulnerable by
  // script when their hull runs low; that is left out (no script tricks).
  45:{name:'Exodus', era:'str', orig:12, ship:'fivalyrie', pri:['prom1','banshee'],
      fac:'hol', o:'clear', live:8, hunt:'KK+M1+I1+S1+M2+I2+S2+M3+S3', huntShare:0.9,
      nodes:[{id:'JN', x:783, y:277, label:'Jump Node'}],
      brief:{text:'The GTD Repulse has destroyed the Vasudan diplomatic outpost Abydos. The surviving '+
                  'diplomats and refugees are moving to a secure rendezvous point in Delta Serpentis. '+
                  'The rebels have access to our fleet communications. Expect attacks. Escort the '+
                  'convoy until the GTC Challenger and the PVC Bastet arrive.',
             ziele:['Escort the convoy', 'Protect the freighters']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fivalyrie', side:'ally', label:'Alpha'},
       // The convoy, one ship after another from the left, each for the
       // node across the field.
       {id:'KK', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', hullMul:0.5, warpIn:true, t:3,
        x:40, y:250, cross:0.30, toNode:'JN', label:'PVFr Kauket'},
       {id:'M1', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, warpIn:true, t:11,
        x:40, y:170, cross:0.30, toNode:'JN', label:'PVT Mu 1'},
       {id:'I1', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', hullMul:0.5, warpIn:true, t:19,
        x:40, y:380, cross:0.30, toNode:'JN', label:'GTT Iota 1'},
       {id:'S1', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', hullMul:0.5, warpIn:true, t:27,
        x:40, y:300, cross:0.30, toNode:'JN', label:'PVFr Sigma 1'},
       {id:'C1', mark:'protect', c:'fc', n:1, spr:'fcvc3', side:'ally', hullMul:0.5, ride:'S1',
        warpIn:true, t:27, x:40, y:300, label:'Cargo VC3'},
       {id:'M2', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, warpIn:true, t:35,
        x:40, y:200, cross:0.30, toNode:'JN', label:'PVT Mu 2'},
       {id:'I2', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', hullMul:0.5, warpIn:true, t:43,
        x:40, y:340, cross:0.30, toNode:'JN', label:'GTT Iota 2'},
       {id:'S2', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', hullMul:0.5, warpIn:true, t:51,
        x:40, y:240, cross:0.30, toNode:'JN', label:'PVFr Sigma 2'},
       {id:'C2', mark:'protect', c:'fc', n:1, spr:'fcvc3', side:'ally', hullMul:0.5, ride:'S2',
        warpIn:true, t:51, x:40, y:240, label:'Cargo VC3'},
       {id:'M3', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, warpIn:true, t:59,
        x:40, y:410, cross:0.30, toNode:'JN', label:'PVT Mu 3'},
       {id:'S3', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', hullMul:0.5, warpIn:true, t:67,
        x:40, y:160, cross:0.30, toNode:'JN', label:'PVFr Sigma 3'},
       {id:'C3', mark:'protect', c:'fc', n:1, spr:'fcvc3', side:'ally', hullMul:0.5, ride:'S3',
        warpIn:true, t:67, x:40, y:160, label:'Cargo VC3'},
       // The relief at the node.
       {id:'CL', c:'cr', n:1, spr:'crfenris', side:'ally', wait:true, still:true, stay:true, noWings:true, faceLeft:true,
        x:690, y:150, label:'GTC Challenger'},
       {id:'BA', c:'cr', n:1, spr:'craten', side:'ally', wait:true, still:true, stay:true, noWings:true, faceLeft:true,
        x:690, y:410, label:'PVC Bastet'},
       // Kappa 1/2 and Omicron 1/2 of the original left out (Silvio, 10.12.2026).
       {id:'RH', c:'fi', n:1, size:3, spr:'fiseth', side:'ally', wait:true, label:'Rho'},
       // The rebels: a wing at a time, the next once the one before is down,
       // for as long as convoy ships are in the field. Three times round the
       // six wings of the original.
       {id:'SC', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', t:5, x:260, y:200, label:'Scald'},
       {id:'BR', c:'fi', n:1, size:3, spr:'fivalyrie', fac:'ntf', t:9, x:300, y:330, label:'Bragi'},
       {id:'HR', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:380, y:180, label:'Hrid'},
       {id:'GE', c:'fi', n:1, size:2, spr:'fivalyrie', fac:'ntf', wait:true, x:340, y:380, label:'Geri'},
       {id:'RO', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:420, y:260, label:'Roskva'},
       {id:'BU', c:'bo', n:1, size:3, spr:'bozeus', fac:'ntf', wait:true, x:300, y:150, label:'Buri'},
       {id:'S9', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:260, y:380, label:'Scald'},
       {id:'R9', c:'fi', n:1, size:3, spr:'fivalyrie', fac:'ntf', wait:true, x:360, y:220, label:'Bragi'},
       {id:'H9', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:330, y:330, label:'Hrid'},
       {id:'G9', c:'fi', n:1, size:2, spr:'fivalyrie', fac:'ntf', wait:true, x:420, y:190, label:'Geri'},
       {id:'O9', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:280, y:260, label:'Roskva'},
       {id:'U9', c:'bo', n:1, size:3, spr:'bozeus', fac:'ntf', wait:true, x:380, y:400, label:'Buri'},
       {id:'S8', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:300, y:210, label:'Scald'},
       {id:'R8', c:'fi', n:1, size:3, spr:'fivalyrie', fac:'ntf', wait:true, x:340, y:350, label:'Bragi'},
       {id:'H8', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:400, y:170, label:'Hrid'},
       {id:'G8', c:'fi', n:1, size:2, spr:'fivalyrie', fac:'ntf', wait:true, x:360, y:390, label:'Geri'},
       {id:'O8', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:430, y:270, label:'Roskva'},
       {id:'U8', c:'bo', n:1, size:3, spr:'bozeus', fac:'ntf', wait:true, x:280, y:320, label:'Buri'}
     ], ev:[
       // F185 (Silvio, 10.12.2026: "Viel zu tough"): the hunters (hunt at
       // the top) go for the nearest convoy ship, not only the newest.
       {t:'da', a:'KK', w:'ziel', a2:'Escort the convoy', kurz:'Kauket', zu:'KK', col:'protect'},
       // A button for each, as it jumps in (Silvio: Kauket, Mu, Iota; Sigma
       // an order of its own).
       {t:'da', a:'M1', w:'nebenziel', a2:'Protect Mu', kurz:'Mu', zu:'M1+M2+M3', col:'protect'},
       {t:'da', a:'I1', w:'nebenziel', a2:'Protect Iota', kurz:'Iota', zu:'I1+I2', col:'protect'},
       {t:'da', a:'S1', w:'nebenziel', a2:'Protect the freighters', kurz:'Sigma', zu:'S1+S2+S3', col:'protect'},
       // The first convoy ship at the node: the relief jumps in there.
       {t:'verlaesst', a:'KK', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'M1', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'I1', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'S1', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'M2', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'I2', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'S2', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'M3', w:'einwarpen', a2:'CL'},
       {t:'verlaesst', a:'S3', w:'einwarpen', a2:'CL'},
       {t:'da', a:'CL', d:1, w:'einwarpen', a2:'BA'},
       {t:'da', a:'CL', d:3, w:'einwarpen', a2:'RH'},
       {t:'da', a:'CL', w:'nebenziel', a2:'Protect the Challenger', kurz:'Challenger', zu:'CL', col:'protect'},
       // The rebels, one wing after the other while the convoy is out.
       // F185: two wings in the field at a time, each the next but one.
       {t:'alleZerstoert', a:'SC', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'HR'},
       {t:'alleZerstoert', a:'BR', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'GE'},
       {t:'alleZerstoert', a:'HR', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'RO'},
       {t:'alleZerstoert', a:'GE', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'BU'},
       {t:'alleZerstoert', a:'RO', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'S9'},
       {t:'alleZerstoert', a:'BU', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'R9'},
       {t:'alleZerstoert', a:'S9', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'H9'},
       {t:'alleZerstoert', a:'R9', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'G9'},
       {t:'alleZerstoert', a:'H9', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'O9'},
       {t:'alleZerstoert', a:'G9', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'U9'},
       {t:'alleZerstoert', a:'O9', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'S8'},
       {t:'alleZerstoert', a:'U9', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'R8'},
       {t:'alleZerstoert', a:'S8', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'H8'},
       {t:'alleZerstoert', a:'R8', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'G8'},
       {t:'alleZerstoert', a:'H8', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'O8'},
       {t:'alleZerstoert', a:'G8', solange:{t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3'}, w:'einwarpen', a2:'U8'},
       // One of Kauket, Mu or Iota lost: its button goes red.
       {t:'vernichtet', a:'KK', w:'zielverfehlt', a2:'The Kauket was destroyed'},
       {t:'vernichtet', a:'M1', w:'nebenFail', a2:'PVT Mu 1 was destroyed', fuer:'Mu'},
       {t:'vernichtet', a:'M2', w:'nebenFail', a2:'PVT Mu 2 was destroyed', fuer:'Mu'},
       {t:'vernichtet', a:'M3', w:'nebenFail', a2:'PVT Mu 3 was destroyed', fuer:'Mu'},
       {t:'vernichtet', a:'I1', w:'nebenFail', a2:'GTT Iota 1 was destroyed', fuer:'Iota'},
       {t:'vernichtet', a:'I2', w:'nebenFail', a2:'GTT Iota 2 was destroyed', fuer:'Iota'},
       // Through: each group judged as it has gone.
       {t:'verlaesst', a:'KK', w:'zielerfuellt', a2:'The Kauket reached the jump node'},
       {t:'verlaesst', a:'M1+M2+M3', w:'nebenOk', a2:'Mu reached the jump node', fuer:'Mu'},
       {t:'verlaesst', a:'I1+I2', w:'nebenOk', a2:'Iota reached the jump node', fuer:'Iota'},
       // No convoy ship left in the field: the end. Nothing more comes.
       {t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'KK+M1+I1+S1+M2+I2+S2+M3+S3', d:3, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // Bad Blood (no original; Silvio, 10.12.2026). The STR campaign only
  // tells it: the Repulse strikes the diplomatic installations at Delta
  // Serpentis IV and the Vasudan embassy's orbital annex is destroyed.
  // Silvio: the player tries to hold the station, fails and saves as many
  // diplomatic ships as he can. A vanguard jumps in first and the
  // evacuation ships set off one by one for the jump node. With the
  // vanguard gone the Repulse comes and fires on the station alone; her
  // fighters keep coming while the station lives. She cannot be destroyed:
  // she has no subsystems to shoot out and jumps at a quarter of her hull,
  // and then three cruisers carry on. The station is Black Wolf's GVI
  // Abydos ("Don't care. Do what you want with it").
  44:{name:'Bad Blood', era:'str', orig:11, ship:'fiherc', pri:['prom1','banshee'],
      sec:'interceptor', fac:'hol', o:'clear', live:10, hunt:'E1+E2+E3+E4+E5+E6+E7+E8+E9+EA+EB+EC+ED+EE+EF+EG',
      nodes:[{id:'JN', x:783, y:277, label:'Jump Node'}],
      ziel:'Defend the station',
      zielKurz:'Abydos', zielZu:'AB', zielCol:'protect',
      brief:{text:'The GTD Repulse has turned against the GTA and is closing on the Vasudan station Abydos '+
                  'in Delta Serpentis.\n'+
                  'Evacuation ships are leaving the station for the jump node. Defend the station and '+
                  'protect the evacuation ships until they have jumped out.',
             ziele:['Defend the station', 'Protect the evacuation ships']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'fiherc', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:3, spr:'fivalyrie', side:'ally', label:'Beta'},
       // The station: armed, she fights back; she falls at the end.
       {id:'AB', c:'in', n:1, spr:'inabydos', side:'ally', still:true, noWarp:true, noWings:true,
        stay:true, hullMul:0.35, x:200, y:280, label:'PVI Abydos'},
       // Sixteen evacuation ships at the station, each set off on her own
       // for the node. One Bast carries a VC 3, the other three fly empty.
       {id:'E1', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:360, y:280, holdCross:0.30,
        toNode:'JN', label:'PVT Isis 1'},
       {id:'E2', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', hullMul:0.5, x:350, y:320, holdCross:0.30,
        toNode:'JN', label:'PVFr Satis 1'},
       {id:'E3', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', hullMul:0.5, x:350, y:240, holdCross:0.30,
        toNode:'JN', label:'GTT Elysium 1'},
       {id:'E4', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', hullMul:0.5, x:323, y:356, holdCross:0.30,
        toNode:'JN', label:'PVFr Bast 1'},
       {id:'CV', mark:'protect', c:'fc', n:1, spr:'fcvc3', side:'ally', ride:'E4', label:'Cargo VC3'},
       {id:'E5', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:323, y:204, holdCross:0.30,
        toNode:'JN', label:'PVT Isis 2'},
       {id:'E6', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', hullMul:0.5, x:280, y:382, holdCross:0.30,
        toNode:'JN', label:'GTT Elysium 2'},
       {id:'E7', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', hullMul:0.5, x:280, y:178, holdCross:0.30,
        toNode:'JN', label:'PVFr Bast 2'},
       {id:'E8', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', hullMul:0.5, x:228, y:164, holdCross:0.30,
        toNode:'JN', label:'PVFr Satis 2'},
       {id:'E9', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:318, y:280, holdCross:0.30,
        toNode:'JN', label:'PVT Isis 3'},
       {id:'EA', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', hullMul:0.5, x:313, y:305, holdCross:0.30,
        toNode:'JN', label:'GTT Elysium 3'},
       {id:'EB', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', hullMul:0.5, x:313, y:255, holdCross:0.30,
        toNode:'JN', label:'PVFr Bast 3'},
       {id:'EC', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:297, y:328, holdCross:0.30,
        toNode:'JN', label:'PVT Isis 4'},
       {id:'ED', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', hullMul:0.5, x:297, y:232, holdCross:0.30,
        toNode:'JN', label:'PVFr Satis 3'},
       {id:'EE', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', hullMul:0.5, x:272, y:347, holdCross:0.30,
        toNode:'JN', label:'GTT Elysium 4'},
       {id:'EF', mark:'protect', c:'fr', n:1, spr:'frbast', side:'ally', hullMul:0.5, x:272, y:213, holdCross:0.30,
        toNode:'JN', label:'PVFr Bast 4'},
       {id:'EG', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:240, y:201, holdCross:0.30,
        toNode:'JN', label:'PVT Isis 5'},
       // The vanguard: Lokis for Alpha and Beta, bombers for the station.
       {id:'LK', c:'fi', n:1, size:4, spr:'filoki',   fac:'ntf', t:3, x:560, y:170, label:'Loki'},
       {id:'L2', c:'fi', n:1, size:4, spr:'filoki',   fac:'ntf', t:4, x:560, y:390, label:'Loki'},
       {id:'MD', c:'bo', n:1, size:3, spr:'bomedusa', fac:'ntf', t:5, x:470, y:220, label:'Medusa'},
       {id:'UR', c:'bo', n:1, size:3, spr:'boursa',   fac:'ntf', t:5, x:470, y:340, label:'Ursa'},
       {id:'NJ', c:'cr', n:1, spr:'crfenris', fac:'ntf', t:4, still:true, noFlee:true, x:600, y:130,
        label:'GTC Njord'},
       // The Repulse: on the station alone, nothing to shoot out of her, and
       // she jumps at a quarter of her hull.
       {id:'RE', c:'de', n:1, spr:'deorionright', fac:'ntf', wait:true, still:true, noFlee:true,
        subs:'none', beamFocus:'AB', fireOnly:true, hullMul:1.5,
        x:480, y:290, label:'GTD Repulse'},
       {id:'R1', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:480, y:180, label:'Hercules'},
       {id:'R2', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:510, y:240, label:'Ulysses'},
       {id:'R3', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:540, y:300, label:'Hercules'},
       {id:'R4', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:480, y:360, label:'Ulysses'},
       {id:'R5', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:510, y:180, label:'Hercules'},
       {id:'R6', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:540, y:240, label:'Ulysses'},
       {id:'R7', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:480, y:300, label:'Hercules'},
       {id:'R8', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:510, y:360, label:'Ulysses'},
       {id:'R9', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:540, y:180, label:'Hercules'},
       {id:'RA', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:480, y:240, label:'Ulysses'},
       {id:'RB', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:510, y:300, label:'Hercules'},
       {id:'RC', c:'fi', n:1, size:3, spr:'fiulysses', fac:'ntf', wait:true, x:540, y:360, label:'Ulysses'},
       // With the Repulse gone and the station still up: three cruisers.
       {id:'SL', c:'cr', n:1, spr:'crleviathan', fac:'ntf', wait:true, still:true, noFlee:true, beamFocus:'AB',
        x:370, y:140, label:'GTC Sleipnir'},
       {id:'MI', c:'cr', n:1, spr:'crleviathan', fac:'ntf', wait:true, still:true, noFlee:true, beamFocus:'AB',
        x:410, y:280, label:'GTC Mimir'},
       {id:'FO', c:'cr', n:1, spr:'crleviathan', fac:'ntf', wait:true, still:true, noFlee:true, beamFocus:'AB',
        x:370, y:420, label:'GTC Forseti'},
       // The cruisers alone cannot finish the station (measured): bombers
       // come with them and keep coming while she lives (Silvio's rule:
       // more attackers, as for the Krios in M45).
       {id:'BM', c:'bo', n:1, size:3, spr:'bomedusa', fac:'ntf', wait:true, x:420, y:200, label:'Medusa'},
       {id:'BU', c:'bo', n:1, size:3, spr:'boursa',   fac:'ntf', wait:true, x:420, y:360, label:'Ursa'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Protect the evacuation ships', kurz:'Evacuation ships',
        zu:'E1+E2+E3+E4+E5+E6+E7+E8+E9+EA+EB+EC+ED+EE+EF+EG', soll:16, zaehl:'durch', col:'protect'},
       // The vanguard is in: the evacuation ships set off one by one.
       {t:'da', a:'LK', d:2, w:'losfahren', a2:'E1'},
       {t:'da', a:'LK', d:6, w:'losfahren', a2:'E2'},
       {t:'da', a:'LK', d:10, w:'losfahren', a2:'E3'},
       {t:'da', a:'LK', d:14, w:'losfahren', a2:'E4'},
       {t:'da', a:'LK', d:18, w:'losfahren', a2:'E5'},
       {t:'da', a:'LK', d:22, w:'losfahren', a2:'E6'},
       {t:'da', a:'LK', d:26, w:'losfahren', a2:'E7'},
       {t:'da', a:'LK', d:30, w:'losfahren', a2:'E8'},
       {t:'da', a:'LK', d:34, w:'losfahren', a2:'E9'},
       {t:'da', a:'LK', d:38, w:'losfahren', a2:'EA'},
       {t:'da', a:'LK', d:42, w:'losfahren', a2:'EB'},
       {t:'da', a:'LK', d:46, w:'losfahren', a2:'EC'},
       {t:'da', a:'LK', d:50, w:'losfahren', a2:'ED'},
       {t:'da', a:'LK', d:54, w:'losfahren', a2:'EE'},
       {t:'da', a:'LK', d:58, w:'losfahren', a2:'EF'},
       {t:'da', a:'LK', d:62, w:'losfahren', a2:'EG'},
       {t:'da', a:'NJ', w:'nebenziel', a2:'Destroy the Njord', kurz:'Njord', zu:'NJ', col:'destroy'},
       {t:'vernichtet', a:'NJ', w:'nebenOk', a2:'The Njord is destroyed', fuer:'Njord'},
       // The vanguard down: the Repulse and her first fighters.
       {t:'alleZerstoert', a:'LK+L2+MD+UR+NJ', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'RE'},
       {t:'alleZerstoert', a:'LK+L2+MD+UR+NJ', solange:{t:'vernichtet', a:'AB'}, d:3, w:'einwarpen', a2:'R1'},
       // Her fighters, the next wing when the one before is down, while the
       // station lives.
       {t:'alleZerstoert', a:'R1', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R2'},
       {t:'alleZerstoert', a:'R2', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R3'},
       {t:'alleZerstoert', a:'R3', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R4'},
       {t:'alleZerstoert', a:'R4', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R5'},
       {t:'alleZerstoert', a:'R5', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R6'},
       {t:'alleZerstoert', a:'R6', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R7'},
       {t:'alleZerstoert', a:'R7', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R8'},
       {t:'alleZerstoert', a:'R8', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'R9'},
       {t:'alleZerstoert', a:'R9', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'RA'},
       {t:'alleZerstoert', a:'RA', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'RB'},
       {t:'alleZerstoert', a:'RB', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'RC'},
       // A quarter of her hull: she jumps. The station still up: the cruisers.
       {t:'rumpfUnter', a:'RE', b:25, w:'raus', a2:'RE'},
       {t:'verlaesst', a:'RE', solange:{t:'vernichtet', a:'AB'}, w:'einwarpen', a2:'SL'},
       {t:'verlaesst', a:'RE', solange:{t:'vernichtet', a:'AB'}, d:1, w:'einwarpen', a2:'MI'},
       {t:'verlaesst', a:'RE', solange:{t:'vernichtet', a:'AB'}, d:2, w:'einwarpen', a2:'FO'},
       {t:'verlaesst', a:'RE', solange:{t:'vernichtet', a:'AB'}, d:2, w:'einwarpen', a2:'BM'},
       {t:'verlaesst', a:'RE', solange:{t:'vernichtet', a:'AB'}, d:3, w:'einwarpen', a2:'BU'},
       {t:'da', a:'BU', solange:{t:'vernichtet', a:'AB'}, w:'nachschub', a2:'ntf'},
       {t:'da', a:'BU', solange:{t:'vernichtet', a:'AB'}, w:'jagd', a2:'AB+E1+E2+E3+E4+E5+E6+E7+E8+E9+EA+EB+EC+ED+EE+EF+EG'},
       {t:'da', a:'SL', w:'nebenziel', a2:'Destroy the Sleipnir', kurz:'Sleipnir', zu:'SL', col:'destroy'},
       {t:'da', a:'MI', w:'nebenziel', a2:'Destroy the Mimir', kurz:'Mimir', zu:'MI', col:'destroy'},
       {t:'da', a:'FO', w:'nebenziel', a2:'Destroy the Forseti', kurz:'Forseti', zu:'FO', col:'destroy'},
       {t:'vernichtet', a:'SL', w:'nebenOk', a2:'The Sleipnir is destroyed', fuer:'Sleipnir'},
       {t:'vernichtet', a:'MI', w:'nebenOk', a2:'The Mimir is destroyed', fuer:'Mimir'},
       {t:'vernichtet', a:'FO', w:'nebenOk', a2:'The Forseti is destroyed', fuer:'Forseti'},
       // The station falls (not a failure, Silvio): nothing more comes, and
       // the Repulse, still here, has done her work and jumps.
       {t:'vernichtet', a:'AB', w:'zielteil', a2:'The Abydos was destroyed'},
       {t:'vernichtet', a:'AB', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'AB', w:'jagd', a2:'E1+E2+E3+E4+E5+E6+E7+E8+E9+EA+EB+EC+ED+EE+EF+EG'},
       {t:'vernichtet', a:'AB', d:2, w:'raus', a2:'RE'},
       // So do the cruisers, if they came: their work is done.
       {t:'vernichtet', a:'AB', d:2, w:'raus', a2:'SL'},
       {t:'vernichtet', a:'AB', d:2, w:'raus', a2:'MI'},
       {t:'vernichtet', a:'AB', d:2, w:'raus', a2:'FO'},
       {t:'alleZerstoert', a:'E1+E2+E3+E4+E5+E6+E7+E8+E9+EA+EB+EC+ED+EE+EF+EG', w:'nebenEnde', a2:'', fuer:'Evacuation ships'},
       // The end: the station gone, the Repulse gone with her (she jumps two
       // seconds after the station) and no evacuation ship left under way.
       // F185 (Silvio, 10.12.2026: the player's jump took long after the last
       // ship was out): two seconds, not eight.
       {t:'vernichtet', a:'AB', wenn:{t:'alleZerstoert', a:'E1+E2+E3+E4+E5+E6+E7+E8+E9+EA+EB+EC+ED+EE+EF+EG'}, d:2,
        w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // Forced Hand (str/str13). The Allies want the Repulse back. A strike
  // force draws her three cruisers, Alpha (bombers) goes for her drive and
  // her guns, and the marines of Lambda board her. An enemy transport
  // (Omega) brings technicians: if she docks, the Repulse has her drive
  // back and is away, and the drydock, rigged to blow, goes with her
  // leaving. FS3 has no stealth: Alpha is seen as she arrives, so a clock
  // runs from the start - sixty seconds, then the Repulse jumps unless her
  // drive is out (Silvio, 10.12.2026).
  46:{name:'Forced Hand', era:'str', orig:13, ship:'bozeus', pri:['prom1','disruptor'],
      sec:'phoenix', fac:'hol', o:'clear', live:10,
      ziel:'Disable the Repulse',
      zielKurz:'Repulse', zielZu:'RE', zielCol:'disable',
      brief:{text:'Intelligence has located the GTD Repulse guarding a drydock in a remote corner of '+
                  'Delta Serpentis.\n'+
                  'A strike force will draw the attention of the Repulse and her escort. Alpha wing will '+
                  'arrive on the far side of the engagement zone and approach her directly.\n'+
                  'Disable and disarm the Repulse so that transports can board and capture her. Also '+
                  'destroy her escort.',
             ziele:['Destroy the escort', 'Disable the Repulse', 'Disarm the Repulse',
                    'Capture the Repulse']}, u:[
       {id:'A2', c:'bo', n:1, size:3, spr:'bozeus', side:'ally', label:'Alpha'},
       // The strike force: it draws the cruisers; Iota and Kappa go once the
       // three are down.
       {id:'IO', c:'fi', n:1, size:5, spr:'fiherc', side:'ally', label:'Iota'},
       {id:'KA', c:'fi', n:1, size:5, spr:'fiseth', side:'ally', label:'Kappa'},
       {id:'AD', c:'cr', n:1, spr:'crfenris', side:'ally', still:true, noWarp:true, noWings:true, stay:true,
        x:170, y:120, label:'GTC Adamant'},
       {id:'KD', c:'cr', n:1, spr:'craten', side:'ally', still:true, noWarp:true, noWings:true, stay:true,
        x:170, y:380, label:'PVC Kadesh'},
       // With the Repulse disabled: four more wings.
       {id:'DE', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Delta'},
       {id:'EP', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Epsilon'},
       {id:'ZE', c:'bo', n:1, size:4, spr:'boathena', side:'ally', wait:true, label:'Zeta'},
       {id:'TH', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Theta'},
       // The Repulse at the drydock: to be taken, so nothing of ours destroys
       // her (capture); she fights back until her weapons are out.
       {id:'RE', mark:'disable', c:'de', n:1, spr:'deorionright', fac:'ntf', still:true, noWarp:true, noFlee:true,
        capture:'stay', subs:'engines+weapons', x:580, y:250, label:'GTD Repulse'},
       // Her escort.
       {id:'UR', c:'cr', n:1, spr:'crfenris', fac:'ntf', still:true, noWarp:true, noFlee:true, x:390, y:130, label:'GTC Urd'},
       {id:'SK', c:'cr', n:1, spr:'crleviathan', fac:'ntf', still:true, noWarp:true, noFlee:true, x:350, y:250, label:'GTC Skuld'},
       {id:'VE', c:'cr', n:1, spr:'crfenris', fac:'ntf', still:true, noWarp:true, noFlee:true, x:390, y:370, label:'GTC Verdandi'},
       {id:'VH', c:'cr', n:1, spr:'scfaustus', fac:'ntf', still:true, noWarp:true, noFlee:true, x:740, y:250, label:'GTSC Valhalla'},
       // Bragi and Skadi (stealth fighters in the original; FS3 has none).
       {id:'BR', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', t:2, x:500, y:170, label:'Bragi'},
       {id:'SA', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', t:2, x:500, y:330, label:'Skadi'},
       // Alpha is seen as she arrives: Geri and Buri, three waves each.
       {id:'G1', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', t:6, x:470, y:140, label:'Geri'},
       {id:'G2', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, x:470, y:140, label:'Geri'},
       {id:'G3', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, x:470, y:140, label:'Geri'},
       {id:'B1', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', t:8, x:470, y:360, label:'Buri'},
       {id:'B2', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, x:470, y:360, label:'Buri'},
       {id:'B3', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, x:470, y:360, label:'Buri'},
       {id:'HR', c:'fi', n:1, size:4, spr:'fiherc', fac:'ntf', wait:true, x:700, y:200, label:'Hrid'},
       // Two transports with her crew leave at once.
       {id:'H1', c:'tr', n:1, spr:'trelysium', fac:'ntf', x:700, y:200, label:'GTT Hauler 1'},
       {id:'H2', c:'tr', n:1, spr:'trelysium', fac:'ntf', x:700, y:300, label:'GTT Hauler 2'},
       // The marines. Lambda 2 only if Lambda 1 is lost.
       {id:'L1', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', x:430, y:250, warpIn:true,
        dockTo:'RE', dockHold:8, dockLabel:'BOARDING', wait:true, label:'GTT Lambda 1'},
       {id:'L2', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', x:430, y:270, warpIn:true,
        dockTo:'RE', dockHold:8, dockLabel:'BOARDING', wait:true, label:'GTT Lambda 2'},
       // The technicians: docked, they get her drive back and she is away.
       {id:'OM', mark:'destroy', c:'tr', n:1, spr:'trelysium', fac:'ntf', x:780, y:250, warpIn:true,
        dockTo:'RE', dockHold:4, dockLabel:'REPAIRING', wait:true, label:'GTT Omega'},
       // After the boarding.
       // Sigma and Tau of the original left out (Silvio, 10.12.2026).
       {id:'LW', c:'cr', n:1, spr:'crleviathan', side:'ally', wait:true, still:true, stay:true, noWings:true,
        x:300, y:250, label:'GTC Lone Wolf'},
       // The drydock, ten modules in two rows of five (Silvio: instead of
       // twenty), one pylon at the end of each row as in the original. Pure
       // scenery (veil: no bracket, no radar, nobody's target, unhurt).
       {id:'Y1', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:514.8, y:160, label:'GTI Drydock A-01'},
       {id:'Y2', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:555.6, y:160, label:'GTI Drydock A-02'},
       {id:'Y3', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:596.4, y:160, label:'GTI Drydock A-03'},
       {id:'Y4', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:637.2, y:160, label:'GTI Drydock A-04'},
       {id:'Y5', c:'in', n:1, spr:'inpolarispylon', fac:'ntf', veil:true, x:661.6, y:160, label:'GTI Drydock A-05'},
       {id:'Z1', c:'in', n:1, spr:'inpolarispylon', fac:'ntf', veil:true, x:498.4, y:340, label:'GTI Drydock B-01'},
       {id:'Z2', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:522.8, y:340, label:'GTI Drydock B-02'},
       {id:'Z3', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:563.6, y:340, label:'GTI Drydock B-03'},
       {id:'Z4', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:604.4, y:340, label:'GTI Drydock B-04'},
       {id:'Z5', c:'in', n:1, spr:'inpolaris', fac:'ntf', veil:true, x:645.2, y:340, label:'GTI Drydock B-05'}
     ], ev:[
       // The clock from the start: Alpha is seen as she arrives (Silvio).
       {t:'sek', a:1, w:'timer', a2:'60|REPULSE JUMPS|RE'},
       {t:'sek', a:1, w:'uhrKnopf', a2:'Repulse jumps', col:'destroy'},
       // The drydock is scenery: it holds nothing open at the end.
       {t:'sek', a:1, w:'kulisse', a2:'Y1'},
       {t:'sek', a:1, w:'kulisse', a2:'Y2'},
       {t:'sek', a:1, w:'kulisse', a2:'Y3'},
       {t:'sek', a:1, w:'kulisse', a2:'Y4'},
       {t:'sek', a:1, w:'kulisse', a2:'Y5'},
       {t:'sek', a:1, w:'kulisse', a2:'Z1'},
       {t:'sek', a:1, w:'kulisse', a2:'Z2'},
       {t:'sek', a:1, w:'kulisse', a2:'Z3'},
       {t:'sek', a:1, w:'kulisse', a2:'Z4'},
       {t:'sek', a:1, w:'kulisse', a2:'Z5'},
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Urd', kurz:'Urd', zu:'UR', col:'destroy'},
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Skuld', kurz:'Skuld', zu:'SK', col:'destroy'},
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Verdandi', kurz:'Verdandi', zu:'VE', col:'destroy'},
       {t:'vernichtet', a:'UR', w:'nebenOk', a2:'The Urd is destroyed', fuer:'Urd'},
       {t:'vernichtet', a:'SK', w:'nebenOk', a2:'The Skuld is destroyed', fuer:'Skuld'},
       {t:'vernichtet', a:'VE', w:'nebenOk', a2:'The Verdandi is destroyed', fuer:'Verdandi'},
       {t:'sek', a:3, w:'raus', a2:'H1'},
       {t:'sek', a:4, w:'raus', a2:'H2'},
       // Geri and Buri, the next wave when the one before is down.
       {t:'alleZerstoert', a:'G1', w:'einwarpen', a2:'G2'},
       {t:'alleZerstoert', a:'G2', w:'einwarpen', a2:'G3'},
       {t:'alleZerstoert', a:'B1', w:'einwarpen', a2:'B2'},
       {t:'alleZerstoert', a:'B2', w:'einwarpen', a2:'B3'},
       // Her drive is out: the clock stops, the next order, and the wings.
       {t:'subsystem', a:'RE', b:'engines', w:'timerStopp', a2:''},
       {t:'subsystem', a:'RE', b:'engines', w:'zielerfuellt', a2:'The Repulse is disabled'},
       {t:'subsystem', a:'RE', b:'engines', w:'ziel', a2:'Disarm the Repulse', kurz:'Repulse', zu:'RE', col:'disable'},
       {t:'subsystem', a:'RE', b:'engines', d:2, w:'einwarpen', a2:'DE'},
       {t:'subsystem', a:'RE', b:'engines', d:3, w:'einwarpen', a2:'EP'},
       {t:'subsystem', a:'RE', b:'engines', d:4, w:'einwarpen', a2:'ZE'},
       {t:'subsystem', a:'RE', b:'engines', d:5, w:'einwarpen', a2:'TH'},
       {t:'subsystem', a:'RE', b:'engines+weapons', w:'zielerfuellt', a2:'The Repulse is disarmed'},
       {t:'subsystem', a:'RE', b:'engines+weapons', w:'ziel', a2:'Capture the Repulse', kurz:'Repulse', zu:'RE', col:'protect'},
       // Her escort down: Iota and Kappa go.
       {t:'vernichtet', a:'UR+SK+VE', d:2, w:'raus', a2:'IO'},
       {t:'vernichtet', a:'UR+SK+VE', d:3, w:'raus', a2:'KA'},
       // Disabled, disarmed and her escort down: Lambda, and shortly after her
       // the Omega with Hrid, unless the Repulse is already taken.
       {t:'subsystem', a:'RE', b:'engines+weapons', wenn:{t:'vernichtet', a:'UR+SK+VE'}, w:'einwarpen', a2:'L1'},
       {t:'da', a:'L1', w:'nebenziel', a2:'Protect Lambda 1', kurz:'Lambda 1', zu:'L1', col:'protect'},
       {t:'da', a:'L1', d:8, solange:{t:'genommen', a:'RE'}, w:'einwarpen', a2:'OM'},
       {t:'da', a:'L1', d:8, solange:{t:'genommen', a:'RE'}, w:'einwarpen', a2:'HR'},
       {t:'da', a:'OM', w:'nebenziel', a2:'Destroy the Omega', kurz:'Omega', zu:'OM', col:'destroy'},
       {t:'vernichtet', a:'OM', w:'nebenOk', a2:'The Omega is destroyed', fuer:'Omega'},
       // Lambda 1 lost: Lambda 2.
       {t:'vernichtet', a:'L1', w:'nebenFail', a2:'Lambda 1 is lost', fuer:'Lambda 1'},
       {t:'vernichtet', a:'L1', solange:{t:'genommen', a:'RE'}, d:3, w:'einwarpen', a2:'L2'},
       {t:'da', a:'L2', w:'nebenziel', a2:'Protect Lambda 2', kurz:'Lambda 2', zu:'L2', col:'protect'},
       {t:'vernichtet', a:'L2', w:'nebenFail', a2:'Lambda 2 is lost', fuer:'Lambda 2'},
       // Boarded: she is ours and away with her captors.
       {t:'angedockt', a:'L1', solange:{t:'angedockt', a:'OM'}, w:'kapern', a2:'RE'},
       {t:'angedockt', a:'L1', solange:{t:'angedockt', a:'OM'}, w:'nebenOk', a2:'Lambda 1 is through', fuer:'Lambda 1'},
       {t:'angedockt', a:'L2', solange:{t:'angedockt', a:'OM'}, w:'kapern', a2:'RE'},
       {t:'angedockt', a:'L2', solange:{t:'angedockt', a:'OM'}, w:'nebenOk', a2:'Lambda 2 is through', fuer:'Lambda 2'},
       {t:'genommen', a:'RE', w:'timerStopp', a2:''},
       {t:'genommen', a:'RE', w:'zielerfuellt', a2:'The Repulse is captured'},
       // The Omega too late: she turns back, her order is met.
       {t:'genommen', a:'RE', wenn:{t:'da', a:'OM'}, solange:{t:'vernichtet', a:'OM'}, w:'nebenOk', a2:'The Omega came too late', fuer:'Omega'},
       {t:'genommen', a:'RE', d:1, w:'raus', a2:'OM'},
       {t:'genommen', a:'RE', d:5, w:'einwarpen', a2:'LW'},
       {t:'genommen', a:'RE', w:'nachschub', a2:'ende'},
       {t:'genommen', a:'RE', d:12, w:'abzug', a2:'', hold:true},
       // Both boarding parties lost: she cannot be taken.
       {t:'vernichtet', a:'L1+L2', solange:{t:'genommen', a:'RE'}, w:'zielverfehlt', a2:'The boarding parties are lost'},
       {t:'vernichtet', a:'L1+L2', solange:{t:'genommen', a:'RE'}, d:4, w:'abzug', a2:'', hold:true},
       // She gets away - the clock runs out with her drive still up, or the
       // Omega docks and gets it back. The drydock was rigged to blow if she
       // escaped (Silvio, 10.12.2026: the lore, the one exception).
       {t:'zeit', a:0, w:'zielverfehlt', a2:'The Repulse got away'},
       {t:'zeit', a:0, d:1, w:'raus', a2:'RE'},
       {t:'zeit', a:0, d:4, w:'zerstoeren', a2:'Y1'},
       {t:'zeit', a:0, d:4, w:'zerstoeren', a2:'Y2'},
       {t:'zeit', a:0, d:5, w:'zerstoeren', a2:'Y3'},
       {t:'zeit', a:0, d:5, w:'zerstoeren', a2:'Y4'},
       {t:'zeit', a:0, d:6, w:'zerstoeren', a2:'Y5'},
       {t:'zeit', a:0, d:6, w:'zerstoeren', a2:'Z1'},
       {t:'zeit', a:0, d:7, w:'zerstoeren', a2:'Z2'},
       {t:'zeit', a:0, d:7, w:'zerstoeren', a2:'Z3'},
       {t:'zeit', a:0, d:8, w:'zerstoeren', a2:'Z4'},
       {t:'zeit', a:0, d:8, w:'zerstoeren', a2:'Z5'},
       {t:'zeit', a:0, w:'nachschub', a2:'ende'},
       {t:'zeit', a:0, d:12, w:'abzug', a2:'', hold:true},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, w:'zielverfehlt', a2:'The Repulse got away'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:1, w:'raus', a2:'RE'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, w:'nebenFail', a2:'The Omega docked', fuer:'Omega'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:2, w:'raus', a2:'OM'},
       // Nothing left to board: the marines turn back.
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:3, w:'raus', a2:'L1'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:3, w:'raus', a2:'L2'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:4, w:'zerstoeren', a2:'Y1'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:4, w:'zerstoeren', a2:'Y2'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:5, w:'zerstoeren', a2:'Y3'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:5, w:'zerstoeren', a2:'Y4'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:6, w:'zerstoeren', a2:'Y5'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:6, w:'zerstoeren', a2:'Z1'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:7, w:'zerstoeren', a2:'Z2'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:7, w:'zerstoeren', a2:'Z3'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:8, w:'zerstoeren', a2:'Z4'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:8, w:'zerstoeren', a2:'Z5'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, w:'nachschub', a2:'ende'},
       {t:'angedockt', a:'OM', solange:{t:'genommen', a:'RE'}, d:12, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // A Friend in Need... (str/str14, first half; Silvio split the original,
  // 10.12.2026). The PVD Hope is wrecked at the Beta Aquilae blockade, her
  // guns locked until her repair begins. A Vasudan Isis sends fifteen
  // drones to mend her, three cruiser hulks drift near her with survivors
  // aboard: scan one and a Satis jumps in to take them off. The Hope jumps
  // out once every wreck is settled - saved or lost. Silvio, 11.12.2026:
  // the Aten wrecks hold 10 to 25 % hull with every system shot out; one
  // Isis; fifteen drones; the same sky as Chasing Shadows (sky 'beaq').
  47:{name:'A Friend in Need...', era:'str', orig:14, ship:'fiulysses', pri:['prom1','banshee'],
      fac:'hol', o:'clear', live:10, neb:'BeAquilae', sky:'beaq',
      hunt:'HO+IS', huntShare:0.5,
      ziel:'Protect the PVD Hope',
      zielKurz:'Hope', zielZu:'HO', zielCol:'protect',
      brief:{text:'Vasudan forces at the Beta Aquilae jump node blockade have called for reinforcements. '+
                  'The PVD Hope has taken heavy damage and three cruisers are adrift.\n'+
                  'Protect the Hope while repair drones restore her. Scan the wrecks for survivors and '+
                  'oversee their rescue.',
             ziele:['Protect the PVD Hope', 'Oversee rescue operation']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fiulysses', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', label:'Beta'},
       // Silvio, 11.12.2026: the three Vasudan wings start with three each.
       {id:'GA', c:'fi', n:1, size:3, spr:'fihorus', side:'ally', label:'Gamma'},
       {id:'DE', c:'bo', n:1, size:3, spr:'boosiris', side:'ally', label:'Delta'},
       {id:'EP', c:'fi', n:1, size:3, spr:'fiseth', side:'ally', label:'Epsilon'},
       // The Hope: guns locked until the drones are at work (feuerFrei).
       {id:'HO', mark:'protect', c:'de', n:1, spr:'detyphon', side:'ally', x:250, y:265, still:true,
        noWarp:true, stay:true, hurt:0.3, noFire:true, label:'PVD Hope'},
       // The wrecks: 10 to 25 % hull, every system out.
       {id:'ME', mark:'protect', c:'cr', n:1, spr:'craten', side:'ally', x:170, y:135, still:true,
        noWarp:true, stay:true, noWings:true, hurt:0.10, scan:true,
        subsDown:'weapons+sensors+navigation+communication+engines', label:'PVC Memphis'},
       {id:'SH', mark:'protect', c:'cr', n:1, spr:'craten', side:'ally', x:150, y:395, still:true,
        noWarp:true, stay:true, noWings:true, hurt:0.17, scan:true,
        subsDown:'weapons+sensors+navigation+communication+engines', label:'PVC Shaduf'},
       {id:'SE', mark:'protect', c:'cr', n:1, spr:'craten', side:'ally', x:380, y:100, still:true,
        noWarp:true, stay:true, noWings:true, hurt:0.25, scan:true,
        subsDown:'weapons+sensors+navigation+communication+engines', label:'PVC Senet'},
       // One Satis per wreck, once it is scanned; she leaves with the
       // survivors, or at once if the wreck is gone before she docks.
       {id:'S1', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', x:420, y:150, warpIn:true, wait:true,
        dockTo:'ME', dockHold:10, dockLabel:'RESCUING', jumpIfEmpty:true, label:'PVFr Satis 1'},
       {id:'S2', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', x:420, y:360, warpIn:true, wait:true,
        dockTo:'SH', dockHold:10, dockLabel:'RESCUING', jumpIfEmpty:true, label:'PVFr Satis 2'},
       {id:'S3', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', x:470, y:110, warpIn:true, wait:true,
        dockTo:'SE', dockHold:10, dockLabel:'RESCUING', jumpIfEmpty:true, label:'PVFr Satis 3'},
       // The Isis and her fifteen drones.
       {id:'IS', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', x:330, y:410, warpIn:true,
        still:true, t:4, repair:'HO', repPct:1.4, repDrones:15, label:'PVT Isis'},
       // Fighters: Geri and Hrid in turn, Scald once.
       {id:'G1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:8, x:560, y:170, label:'Geri'},
       {id:'G2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'G3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'G4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'H1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:22, x:560, y:340, label:'Hrid'},
       {id:'H2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:340, label:'Hrid'},
       {id:'H3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:340, label:'Hrid'},
       {id:'H4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:340, label:'Hrid'},
       {id:'SC', c:'fi', n:1, size:4, spr:'fivalyrie', fac:'ntf', wait:true, x:600, y:250, label:'Scald'},
       // Bombers, one wing at a time.
       {id:'VA', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:620, y:200, label:'Vargi'},
       {id:'BR', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:620, y:320, label:'Bragi'},
       {id:'SK', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:620, y:260, label:'Skadi'},
       {id:'BU', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:640, y:290, label:'Buri'}
     ], ev:[
       // Buttons from the start: the Hope, the Isis and the three wrecks.
       {t:'sek', a:1, w:'nebenziel', a2:'Protect the PVD Isis', kurz:'Isis', zu:'IS', col:'protect'},
       {t:'sek', a:1, w:'nebenziel', a2:'Rescue the Memphis survivors', kurz:'Memphis', zu:'ME', col:'protect'},
       {t:'sek', a:1, w:'nebenziel', a2:'Rescue the Shaduf survivors', kurz:'Shaduf', zu:'SH', col:'protect'},
       {t:'sek', a:1, w:'nebenziel', a2:'Rescue the Senet survivors', kurz:'Senet', zu:'SE', col:'protect'},
       {t:'vernichtet', a:'IS', w:'nebenFail', a2:'The PVT Isis is lost', fuer:'Isis'},
       // The Hope fires once the drones are at work.
       {t:'da', a:'IS', d:12, w:'feuerFrei', a2:'HO'},
       // A scanned wreck brings her Satis.
       {t:'gescannt', a:'ME', w:'einwarpen', a2:'S1'},
       {t:'gescannt', a:'SH', w:'einwarpen', a2:'S2'},
       {t:'gescannt', a:'SE', w:'einwarpen', a2:'S3'},
       {t:'da', a:'S1', w:'nebenziel', a2:'Protect the Satis 1', kurz:'Satis 1', zu:'S1', col:'protect'},
       {t:'da', a:'S2', w:'nebenziel', a2:'Protect the Satis 2', kurz:'Satis 2', zu:'S2', col:'protect'},
       {t:'da', a:'S3', w:'nebenziel', a2:'Protect the Satis 3', kurz:'Satis 3', zu:'S3', col:'protect'},
       {t:'vernichtet', a:'S1', w:'nebenFail', a2:'The Satis 1 is lost', fuer:'Satis 1'},
       {t:'vernichtet', a:'S2', w:'nebenFail', a2:'The Satis 2 is lost', fuer:'Satis 2'},
       {t:'vernichtet', a:'S3', w:'nebenFail', a2:'The Satis 3 is lost', fuer:'Satis 3'},
       // A wreck settled: her survivors off (the Satis away) or the wreck lost.
       {t:'verlaesst', a:'S1', w:'nebenOk', a2:'The Memphis survivors are saved', fuer:'Memphis'},
       {t:'verlaesst', a:'S2', w:'nebenOk', a2:'The Shaduf survivors are saved', fuer:'Shaduf'},
       {t:'verlaesst', a:'S3', w:'nebenOk', a2:'The Senet survivors are saved', fuer:'Senet'},
       {t:'vernichtet', a:'ME', w:'nebenFail', a2:'The Memphis is lost', fuer:'Memphis'},
       {t:'vernichtet', a:'SH', w:'nebenFail', a2:'The Shaduf is lost', fuer:'Shaduf'},
       {t:'vernichtet', a:'SE', w:'nebenFail', a2:'The Senet is lost', fuer:'Senet'},
       {t:'verlaesst', a:'S1', w:'merken', a2:'w1'},
       {t:'vernichtet', a:'ME', w:'merken', a2:'w1'},
       {t:'verlaesst', a:'S2', w:'merken', a2:'w2'},
       {t:'vernichtet', a:'SH', w:'merken', a2:'w2'},
       {t:'verlaesst', a:'S3', w:'merken', a2:'w3'},
       {t:'vernichtet', a:'SE', w:'merken', a2:'w3'},
       {t:'gemerkt', a:'w1', wenn:{t:'gemerkt', a:'w2'}, w:'merken', a2:'w12'},
       {t:'gemerkt', a:'w12', wenn:{t:'gemerkt', a:'w3'}, w:'merken', a2:'wall'},
       // Fighters: two chains and Scald, for as long as the Hope is there.
       {t:'alleZerstoert', a:'G1', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'G2'},
       {t:'alleZerstoert', a:'G2', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'G3'},
       {t:'alleZerstoert', a:'G3', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'G4'},
       {t:'alleZerstoert', a:'H1', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'H2'},
       {t:'alleZerstoert', a:'H2', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'H3'},
       {t:'alleZerstoert', a:'H3', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'H4'},
       {t:'alleZerstoert', a:'G1', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'SC'},
       // Bombers: each wing when the one before is down, a button as it comes.
       {t:'sek', a:40, w:'einwarpen', a2:'VA'},
       {t:'alleZerstoert', a:'VA', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'BR'},
       {t:'alleZerstoert', a:'BR', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'SK'},
       {t:'alleZerstoert', a:'SK', solange:{t:'vernichtet', a:'HO'}, w:'einwarpen', a2:'BU'},
       {t:'da', a:'VA', w:'nebenziel', a2:'Destroy Vargi', kurz:'Vargi', zu:'VA', col:'destroy'},
       {t:'da', a:'BR', w:'nebenziel', a2:'Destroy Bragi', kurz:'Bragi', zu:'BR', col:'destroy'},
       {t:'da', a:'SK', w:'nebenziel', a2:'Destroy Skadi', kurz:'Skadi', zu:'SK', col:'destroy'},
       {t:'da', a:'BU', w:'nebenziel', a2:'Destroy Buri', kurz:'Buri', zu:'BU', col:'destroy'},
       {t:'vernichtet', a:'VA', w:'nebenOk', a2:'Vargi is destroyed', fuer:'Vargi'},
       {t:'vernichtet', a:'BR', w:'nebenOk', a2:'Bragi is destroyed', fuer:'Bragi'},
       {t:'vernichtet', a:'SK', w:'nebenOk', a2:'Skadi is destroyed', fuer:'Skadi'},
       {t:'vernichtet', a:'BU', w:'nebenOk', a2:'Buri is destroyed', fuer:'Buri'},
       // Nothing named left to send: open reinforcements while she stays.
       {t:'alleZerstoert', a:'H4+SC+BU', solange:{t:'vernichtet', a:'HO'}, w:'nachschub', a2:'ntf'},
       // Reinforcements of ours: Delta and Epsilon were in from the start; a
       // second Beta-size help is not in the original.
       // Every wreck settled: the Hope jumps.
       {t:'gemerkt', a:'wall', w:'raus', a2:'HO'},
       // Every survivor saved: the order is met; a wreck lost on the way makes
       // it a partial success (an idle player must not get the full one).
       {t:'verlaesst', a:'S1', w:'merken', a2:'sv1'},
       {t:'verlaesst', a:'S2', w:'merken', a2:'sv2'},
       {t:'verlaesst', a:'S3', w:'merken', a2:'sv3'},
       {t:'gemerkt', a:'sv1', wenn:{t:'gemerkt', a:'sv2'}, w:'merken', a2:'sv12'},
       {t:'gemerkt', a:'sv12', wenn:{t:'gemerkt', a:'sv3'}, w:'merken', a2:'svall'},
       {t:'verlaesst', a:'HO', wenn:{t:'gemerkt', a:'svall'}, w:'zielerfuellt', a2:'The Hope is away and the survivors are saved'},
       {t:'verlaesst', a:'HO', solange:{t:'gemerkt', a:'svall'}, w:'zielteil', a2:'The Hope is away but survivors were lost'},
       {t:'verlaesst', a:'HO', w:'nachschub', a2:'aus'},
       {t:'verlaesst', a:'HO', d:6, w:'abzug', a2:'', hold:true},
       {t:'vernichtet', a:'HO', w:'zielverfehlt', a2:'The Hope is lost'},
       {t:'vernichtet', a:'HO', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'HO', d:6, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // Chasing Shadows (str/str14, second half; Silvio, 10.12.2026). Rogue GTI
  // ships try to leave Beta Aquilae through the blockade of the GTD
  // Intrepid and the GTSC Hinton, group after group, normal speed
  // (Silvio: not rushing). Same sky and same place as A Friend in Need.
  48:{name:'Chasing Shadows', era:'str', orig:14, ship:'fihercmk2', pri:['prom1','banshee'],
      fac:'hol', o:'clear', live:12, neb:'BeAquilae', sky:'beaq',
      nodes:[{id:'JN', x:783, y:277, label:'Jump Node'}],
      ziel:'Maintain the blockade',
      zielKurz:'Blockade runners', zielZu:'VI+VL+GI+GM1+GM2+GM3+TI1+TI2+TI3+CA+IO+EU',
      zielSoll:12, zielZaehl:'vernichtet', zielCol:'destroy',
      brief:{text:'Rogue GTI ships are attempting to leave Beta Aquilae through our blockade. The GTD '+
                  'Intrepid has taken position at the jump node.\n'+
                  'Hold the blockade. Destroy every ship that tries to pass.',
             ziele:['Maintain the blockade']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fiherc', side:'ally', label:'Alpha'},
       {id:'DE', c:'bo', n:1, size:4, spr:'boathena', side:'ally', label:'Delta'},
       // The blockade.
       {id:'IN', mark:'protect', c:'de', n:1, spr:'deorionleft', side:'ally', still:true, stay:true, noWings:true,
        x:700, y:200, warpIn:true, t:1, label:'GTD Intrepid'},
       {id:'HI', c:'cr', n:1, spr:'scfaustus', side:'ally', still:true, stay:true, noWings:true,
        x:690, y:350, warpIn:true, t:3, label:'GTSC Hinton'},
       // Kappa, five waves of four, the first 35 s after the Intrepid.
       {id:'K1', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Kappa'},
       {id:'K2', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Kappa'},
       {id:'K3', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Kappa'},
       {id:'K4', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Kappa'},
       {id:'K5', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Kappa'},
       // The runners, a group at a time from the left, each for the node.
       {id:'VI', mark:'destroy', c:'cr', n:1, spr:'crleviathan', fac:'ntf', hullMul:5, faceRight:true, t:6, x:60, y:240,
        crossSecs:60, label:'GTC Vidar'},
       {id:'VL', mark:'destroy', c:'cr', n:1, spr:'crfenris', fac:'ntf', hullMul:5, faceRight:true, wait:true, x:60, y:170,
        crossSecs:60, label:'GTC Vali'},
       {id:'GI', mark:'destroy', c:'cr', n:1, spr:'scfaustus', fac:'ntf', hullMul:5, faceRight:true, wait:true, x:60, y:330,
        crossSecs:60, label:'GTSC Giordano'},
       {id:'GM1', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', wait:true, x:50, y:150, warpIn:true,
        escape:0.2, escWarp:true, label:'GTFr Ganymede 1'},
       {id:'GM2', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', wait:true, x:50, y:250, warpIn:true,
        escape:0.2, escWarp:true, label:'GTFr Ganymede 2'},
       {id:'GM3', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', wait:true, x:50, y:350, warpIn:true,
        escape:0.2, escWarp:true, label:'GTFr Ganymede 3'},
       {id:'GK1', c:'fc', n:1, spr:'fctac1', fac:'ntf', wait:true, ride:'GM1', label:'TAC 1'},
       {id:'GK2', c:'fc', n:1, spr:'fctac1', fac:'ntf', wait:true, ride:'GM2', label:'TAC 1'},
       {id:'GK3', c:'fc', n:1, spr:'fctac1', fac:'ntf', wait:true, ride:'GM3', label:'TAC 1'},
       {id:'TI1', mark:'destroy', c:'fr', n:1, spr:'frposeidon', fac:'ntf', wait:true, x:50, y:160, warpIn:true,
        escape:0.2, escWarp:true, label:'GTFr Titan 1'},
       {id:'TI2', mark:'destroy', c:'fr', n:1, spr:'frposeidon', fac:'ntf', wait:true, x:50, y:260, warpIn:true,
        escape:0.2, escWarp:true, label:'GTFr Titan 2'},
       {id:'TI3', mark:'destroy', c:'fr', n:1, spr:'frposeidon', fac:'ntf', wait:true, x:50, y:360, warpIn:true,
        escape:0.2, escWarp:true, label:'GTFr Titan 3'},
       {id:'TK1', c:'fc', n:1, spr:'fctsc2', fac:'ntf', wait:true, ride:'TI1', label:'TSC 2'},
       {id:'TK2', c:'fc', n:1, spr:'fctsc2', fac:'ntf', wait:true, ride:'TI2', label:'TSC 2'},
       {id:'TK3', c:'fc', n:1, spr:'fctsc2', fac:'ntf', wait:true, ride:'TI3', label:'TSC 2'},
       {id:'CA', mark:'destroy', c:'tr', n:3, spr:'trelysium', fac:'ntf', wait:true, x:50, y:200, warpIn:true,
        escape:0.22, escWarp:true, label:'GTT Callisto'},
       {id:'IO', mark:'destroy', c:'tr', n:3, spr:'trelysium', fac:'ntf', wait:true, x:50, y:300, warpIn:true,
        escape:0.22, escWarp:true, label:'GTT Io'},
       {id:'EU', mark:'destroy', c:'tr', n:3, spr:'trelysium', fac:'ntf', wait:true, x:50, y:250, warpIn:true,
        escape:0.22, escWarp:true, label:'GTT Europa'},
       // Escorts: fighters and bombers with each group.
       {id:'SK', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', t:10, x:90, y:200, label:'Skadi'},
       {id:'GE', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:90, y:300, label:'Geri'},
       {id:'SD', c:'fi', n:1, size:4, spr:'fivalyrie', fac:'ntf', wait:true, x:90, y:250, label:'Scald'},
       {id:'VG', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:90, y:180, label:'Vargi'},
       {id:'BI', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:90, y:320, label:'Buri'}
     ], ev:[
       {t:'da', a:'IN', w:'nebenziel', a2:'Protect the GTD Intrepid', kurz:'Intrepid', zu:'IN', col:'protect'},
       {t:'vernichtet', a:'IN', w:'nebenFail', a2:'The Intrepid is lost', fuer:'Intrepid'},
       {t:'verlaesst', a:'IN', w:'nebenOk', a2:'The Intrepid held', fuer:'Intrepid'},
       // Kappa: five waves, the first 35 s after the Intrepid, each when the
       // one before is down.
       {t:'da', a:'IN', d:35, w:'einwarpen', a2:'K1'},
       {t:'alleZerstoert', a:'K1', wenn:{t:'da', a:'K1'}, w:'einwarpen', a2:'K2'},
       {t:'alleZerstoert', a:'K2', w:'einwarpen', a2:'K3'},
       {t:'alleZerstoert', a:'K3', w:'einwarpen', a2:'K4'},
       {t:'alleZerstoert', a:'K4', w:'einwarpen', a2:'K5'},
       // The runners come in turn, 20 s apart, a button each as they do.
       {t:'sek', a:20, w:'einwarpen', a2:'VL'},
       {t:'sek', a:20, w:'einwarpen', a2:'GI'},
       {t:'sek', a:40, w:'einwarpen', a2:'GM1'},
       {t:'sek', a:40, w:'einwarpen', a2:'GM2'},
       {t:'sek', a:40, w:'einwarpen', a2:'GM3'},
       {t:'sek', a:40, w:'einwarpen', a2:'GK1'},
       {t:'sek', a:40, w:'einwarpen', a2:'GK2'},
       {t:'sek', a:40, w:'einwarpen', a2:'GK3'},
       {t:'sek', a:60, w:'einwarpen', a2:'TI1'},
       {t:'sek', a:60, w:'einwarpen', a2:'TI2'},
       {t:'sek', a:60, w:'einwarpen', a2:'TI3'},
       {t:'sek', a:60, w:'einwarpen', a2:'TK1'},
       {t:'sek', a:60, w:'einwarpen', a2:'TK2'},
       {t:'sek', a:60, w:'einwarpen', a2:'TK3'},
       {t:'sek', a:80, w:'einwarpen', a2:'CA'},
       {t:'sek', a:95, w:'einwarpen', a2:'IO'},
       {t:'sek', a:110, w:'einwarpen', a2:'EU'},
       {t:'sek', a:25, w:'einwarpen', a2:'GE'},
       {t:'sek', a:45, w:'einwarpen', a2:'SD'},
       {t:'sek', a:65, w:'einwarpen', a2:'VG'},
       {t:'sek', a:85, w:'einwarpen', a2:'BI'},
       {t:'da', a:'VI', w:'nebenziel', a2:'Destroy the Vidar', kurz:'Vidar', zu:'VI', col:'destroy'},
       {t:'da', a:'VL', w:'nebenziel', a2:'Destroy the Vali', kurz:'Vali', zu:'VL', col:'destroy'},
       {t:'da', a:'GI', w:'nebenziel', a2:'Destroy the Giordano', kurz:'Giordano', zu:'GI', col:'destroy'},
       {t:'da', a:'GM1', w:'nebenziel', a2:'Destroy the Ganymede', kurz:'Ganymede', zu:'GM1+GM2+GM3', col:'destroy'},
       {t:'da', a:'TI1', w:'nebenziel', a2:'Destroy the Titan', kurz:'Titan', zu:'TI1+TI2+TI3', col:'destroy'},
       {t:'da', a:'CA', w:'nebenziel', a2:'Destroy the Callisto', kurz:'Callisto', zu:'CA', col:'destroy'},
       {t:'da', a:'IO', w:'nebenziel', a2:'Destroy the Io', kurz:'Io', zu:'IO', col:'destroy'},
       {t:'da', a:'EU', w:'nebenziel', a2:'Destroy the Europa', kurz:'Europa', zu:'EU', col:'destroy'},
       {t:'vernichtet', a:'VI', w:'nebenOk', a2:'The Vidar is destroyed', fuer:'Vidar'},
       {t:'vernichtet', a:'VL', w:'nebenOk', a2:'The Vali is destroyed', fuer:'Vali'},
       {t:'vernichtet', a:'GI', w:'nebenOk', a2:'The Giordano is destroyed', fuer:'Giordano'},
       {t:'vernichtet', a:'GM1+GM2+GM3', w:'nebenOk', a2:'The Ganymede is destroyed', fuer:'Ganymede'},
       {t:'vernichtet', a:'TI1+TI2+TI3', w:'nebenOk', a2:'The Titan is destroyed', fuer:'Titan'},
       {t:'vernichtet', a:'CA', w:'nebenOk', a2:'The Callisto is destroyed', fuer:'Callisto'},
       {t:'vernichtet', a:'IO', w:'nebenOk', a2:'The Io is destroyed', fuer:'Io'},
       {t:'vernichtet', a:'EU', w:'nebenOk', a2:'The Europa is destroyed', fuer:'Europa'},
       // No runner left in the field: the end. Nothing more comes.
       {t:'alleZerstoert', a:'VI+VL+GI+GM1+GM2+GM3+TI1+TI2+TI3+CA+IO+EU', w:'zielEnde', a2:'The blockade held'},
       {t:'alleZerstoert', a:'VI+VL+GI+GM1+GM2+GM3+TI1+TI2+TI3+CA+IO+EU', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'VI+VL+GI+GM1+GM2+GM3+TI1+TI2+TI3+CA+IO+EU', d:3, w:'abzug', a2:'', hold:true},
       // The Intrepid lost: nothing holds the blockade.
       {t:'vernichtet', a:'IN', w:'zielverfehlt', a2:'The Intrepid is lost'},
       {t:'vernichtet', a:'IN', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'IN', d:6, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // Secrets Reborn (str/str15). The Soyakaze strikes the Jotunheim, the GTI
  // base of operations at Beta Aquilae. Fighters and the two cruisers
  // first, then the station with her six drydock modules and nine sentry
  // guns. Zeta, our own bombers, turn traitor. When the Jotunheim falls the
  // GTD Hades jumps in and shoots down the four allied cruisers with her
  // beams - orange-white from this mission on (Silvio, 11.12.2026). Nothing
  // is blown up by script; the cruisers fight on and the Hades has to
  // beat them.
  49:{name:'Secrets Reborn', era:'str', orig:15, ship:'fiherc', pri:['prom1','banshee'],
      fac:'hol', o:'clear', live:12, neb:'BeAquilae', sky:'beaq',
      ziel:'Destroy the Jotunheim',
      zielKurz:'Jotunheim', zielZu:'JO+JM', zielSoll:7, zielZaehl:'abschuss', zielCol:'destroy',
      brief:{text:'The GTD Soyakaze has been ordered to destroy the Jotunheim, the GTI base of operations '+
                  'in Beta Aquilae. GTI conducts its most secret research at this facility.\n'+
                  'Alpha, Beta and Gamma will destroy the fighter screen. Allied cruisers will support '+
                  'the assault. Zeta and Omicron will then attack the installation. Alpha, Beta and '+
                  'Gamma stay on station to provide cover.\n'+
                  'The Jotunheim is the primary target.',
             ziele:['Destroy the Jotunheim', 'Destroy the Jotunheim fighters', 'Destroy the Jotunheim cruisers',
                    'Destroy the Freki cargo', 'Destroy the science cruisers']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fiherc', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', label:'Beta'},
       {id:'GA', c:'fi', n:1, size:4, spr:'fiherc', side:'ally', label:'Gamma'},
       // Delta and Epsilon when Alpha and Beta are half gone.
       {id:'DL', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', wait:true, label:'Delta'},
       {id:'EP', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Epsilon'},
       // The bombers: Zeta turns traitor, Omicron stays.
       {id:'ZE', c:'bo', n:1, size:4, spr:'bomedusa', side:'ally', wait:true, label:'Zeta'},
       {id:'OM', c:'bo', n:1, size:4, spr:'boosiris', side:'ally', wait:true, label:'Omicron'},
       // The four cruisers, in from the start (Silvio, 10.12.2026: the
       // station is tough).
       {id:'GL', mark:'protect', c:'cr', n:1, spr:'crfenris', side:'ally', still:true, stay:true, noWings:true,
        x:300, y:130, label:'GTC Gladiator'},
       {id:'MI', mark:'protect', c:'cr', n:1, spr:'crfenris', side:'ally', still:true, stay:true, noWings:true,
        x:300, y:380, label:'GTC Minotaur'},
       {id:'MC', mark:'protect', c:'cr', n:1, spr:'craten', side:'ally', still:true, stay:true, noWings:true,
        x:200, y:210, label:'PVC Mecross'},
       {id:'TA', mark:'protect', c:'cr', n:1, spr:'craten', side:'ally', still:true, stay:true, noWings:true,
        x:200, y:310, label:'PVC Tatenen'},
       // The Jotunheim: the station, six drydock modules, nine sentries.
       {id:'JO', mark:'destroy', c:'in', n:1, spr:'inarcadia', fac:'ntf', x:600, y:250, label:'Jotunheim'},
       {id:'JM', c:'in', n:1, spr:'inpolaris', fac:'ntf', hullMul:0.4, x:520, y:150, label:'GTI Drydock A-01'},
       {id:'JM', c:'in', n:1, spr:'inpolaris', fac:'ntf', hullMul:0.4, x:570, y:150, label:'GTI Drydock A-02'},
       {id:'JM', c:'in', n:1, spr:'inpolarispylon', fac:'ntf', hullMul:0.4, x:620, y:150, label:'GTI Drydock A-03'},
       {id:'JM', c:'in', n:1, spr:'inpolaris', fac:'ntf', hullMul:0.4, x:520, y:350, label:'GTI Drydock B-01'},
       {id:'JM', c:'in', n:1, spr:'inpolaris', fac:'ntf', hullMul:0.4, x:570, y:350, label:'GTI Drydock B-02'},
       {id:'JM', c:'in', n:1, spr:'inpolarispylon', fac:'ntf', hullMul:0.4, x:620, y:350, label:'GTI Drydock B-03'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:560, y:200, label:'Sentry A-1'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:600, y:190, label:'Sentry A-2'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:640, y:200, label:'Sentry A-3'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:670, y:230, label:'Sentry A-4'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:670, y:270, label:'Sentry A-5'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:640, y:300, label:'Sentry B-1'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:600, y:310, label:'Sentry B-2'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:560, y:300, label:'Sentry B-3'},
       {id:'SG', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:530, y:250, label:'Sentry B-4'},
       // Her two cruisers and the three science ships.
       {id:'RA', mark:'destroy', c:'cr', n:1, spr:'crleviathan', fac:'ntf', still:true, noWarp:true, noFlee:true,
        x:450, y:180, label:'GTC Randgrith'},
       {id:'RT', mark:'destroy', c:'cr', n:1, spr:'crleviathan', fac:'ntf', still:true, noWarp:true, noFlee:true,
        x:450, y:330, label:'GTC Rathgrith'},
       {id:'VH', c:'cr', n:1, spr:'scfaustus', fac:'ntf', still:true, noWarp:true, x:700, y:130, label:'GTSC Valhalla'},
       {id:'RG', c:'cr', n:1, spr:'scfaustus', fac:'ntf', still:true, noWarp:true, x:730, y:250, label:'GTSC Ragnarok'},
       {id:'RN', c:'cr', n:1, spr:'scfaustus', fac:'ntf', still:true, noWarp:true, x:700, y:380, label:'GTSC Ratna'},
       // Freki: five Chronos with TAC 1, parked until stage 1 is done.
       {id:'F1', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', x:680, y:180, escape:0.2, escWarp:true,
        escHit:true, fleeOnly:true, label:'GTFr Freki 1'},
       {id:'F2', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', x:690, y:215, escape:0.2, escWarp:true,
        escHit:true, fleeOnly:true, label:'GTFr Freki 2'},
       {id:'F3', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', x:700, y:250, escape:0.2, escWarp:true,
        escHit:true, fleeOnly:true, label:'GTFr Freki 3'},
       {id:'F4', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', x:690, y:285, escape:0.2, escWarp:true,
        escHit:true, fleeOnly:true, label:'GTFr Freki 4'},
       {id:'F5', mark:'destroy', c:'fr', n:1, spr:'frchronos', fac:'ntf', x:680, y:320, escape:0.2, escWarp:true,
        escHit:true, fleeOnly:true, label:'GTFr Freki 5'},
       {id:'K1', c:'fc', n:1, spr:'fctac1', fac:'ntf', ride:'F1', label:'TAC 1'},
       {id:'K2', c:'fc', n:1, spr:'fctac1', fac:'ntf', ride:'F2', label:'TAC 1'},
       {id:'K3', c:'fc', n:1, spr:'fctac1', fac:'ntf', ride:'F3', label:'TAC 1'},
       {id:'K4', c:'fc', n:1, spr:'fctac1', fac:'ntf', ride:'F4', label:'TAC 1'},
       {id:'K5', c:'fc', n:1, spr:'fctac1', fac:'ntf', ride:'F5', label:'TAC 1'},
       // Fighters: Geri (3 waves of 4), Hrid (2 waves), then Bragi and Skadi.
       {id:'G1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:4, x:560, y:170, label:'Geri'},
       {id:'G2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'G3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'H1', c:'fi', n:1, size:4, spr:'fivalyrie', fac:'ntf', t:8, x:560, y:330, label:'Hrid'},
       {id:'H2', c:'fi', n:1, size:4, spr:'fivalyrie', fac:'ntf', wait:true, x:560, y:330, label:'Hrid'},
       {id:'BR', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:200, label:'Bragi'},
       {id:'SK', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:300, label:'Skadi'},
       // Six escape pods when the Jotunheim falls, the Hades after her.
       {id:'P1', c:'fr', n:1, spr:'ephermes', fac:'ntf', wait:true, x:590, y:225, escape:0.3, escWarp:true, label:'Escape pod'},
       {id:'P2', c:'fr', n:1, spr:'ephermes', fac:'ntf', wait:true, x:600, y:240, escape:0.3, escWarp:true, label:'Escape pod'},
       {id:'P3', c:'fr', n:1, spr:'ephermes', fac:'ntf', wait:true, x:610, y:255, escape:0.3, escWarp:true, label:'Escape pod'},
       {id:'P4', c:'fr', n:1, spr:'ephermes', fac:'ntf', wait:true, x:600, y:270, escape:0.3, escWarp:true, label:'Escape pod'},
       {id:'P5', c:'fr', n:1, spr:'ephermes', fac:'ntf', wait:true, x:590, y:285, escape:0.3, escWarp:true, label:'Escape pod'},
       {id:'P6', c:'fr', n:1, spr:'ephermes', fac:'ntf', wait:true, x:580, y:250, escape:0.3, escWarp:true, label:'Escape pod'},
       {id:'HA', mark:'destroy', c:'sd', n:1, spr:'sdhades', fac:'ntf', wait:true, noSubs:true, noWarp:false,
        x:760, y:250, beamFocus:'TA>MC>MI>GL', label:'GTD Hades'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Jotunheim cruisers', kurz:'Cruisers', zu:'RA+RT', col:'destroy', soll:2, zaehl:'vernichtet'},
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy the Jotunheim sentries', kurz:'Sentries', zu:'SG', col:'destroy', soll:9, zaehl:'abschuss'},
       {t:'sek', a:1, w:'bonus', a2:'Destroy the science cruisers', kurz:'Science Vessels', zu:'VH+RG+RN', col:'destroy', soll:3, zaehl:'vernichtet'},
       {t:'sek', a:1, w:'bonus', a2:'Destroy the Freki cargo', kurz:'Cargo', zu:'F1+F2+F3+F4+F5', col:'destroy', soll:5, zaehl:'vernichtet'},
       // The bonus orders: destroyed, or any one of them away is lost.
       {t:'vernichtet', a:'VH+RG+RN', w:'bonusOk', a2:'The science cruisers are destroyed', fuer:'Science Vessels'},
       {t:'verlaesst', a:'VH', w:'bonusFail', a2:'A science cruiser got away', fuer:'Science Vessels'},
       {t:'verlaesst', a:'RG', w:'bonusFail', a2:'A science cruiser got away', fuer:'Science Vessels'},
       {t:'verlaesst', a:'RN', w:'bonusFail', a2:'A science cruiser got away', fuer:'Science Vessels'},
       {t:'vernichtet', a:'F1+F2+F3+F4+F5', w:'bonusOk', a2:'The Freki cargo is destroyed', fuer:'Cargo'},
       {t:'verlaesst', a:'F1', w:'bonusFail', a2:'A Freki got away', fuer:'Cargo'},
       {t:'verlaesst', a:'F2', w:'bonusFail', a2:'A Freki got away', fuer:'Cargo'},
       {t:'verlaesst', a:'F3', w:'bonusFail', a2:'A Freki got away', fuer:'Cargo'},
       {t:'verlaesst', a:'F4', w:'bonusFail', a2:'A Freki got away', fuer:'Cargo'},
       {t:'verlaesst', a:'F5', w:'bonusFail', a2:'A Freki got away', fuer:'Cargo'},
       // Geri and Hrid in turn; stage 1 is done when all of them are down.
       {t:'alleZerstoert', a:'G1', w:'einwarpen', a2:'G2'},
       {t:'alleZerstoert', a:'G2', w:'einwarpen', a2:'G3'},
       {t:'alleZerstoert', a:'H1', w:'einwarpen', a2:'H2'},
       {t:'alleZerstoert', a:'G3+H2', w:'merken', a2:'stage 1'},
       // Stage 1 done: the Freki set off 5 s apart, the bombers 15 s later,
       // Bragi and Skadi with them.
       {t:'gemerkt', a:'stage 1', w:'fliehen', a2:'F1'},
       {t:'gemerkt', a:'stage 1', d:5, w:'fliehen', a2:'F2'},
       {t:'gemerkt', a:'stage 1', d:10, w:'fliehen', a2:'F3'},
       {t:'gemerkt', a:'stage 1', d:15, w:'fliehen', a2:'F4'},
       {t:'gemerkt', a:'stage 1', d:20, w:'fliehen', a2:'F5'},
       {t:'gemerkt', a:'stage 1', d:15, w:'einwarpen', a2:'ZE'},
       {t:'gemerkt', a:'stage 1', d:15, w:'einwarpen', a2:'OM'},
       {t:'gemerkt', a:'stage 1', d:15, w:'einwarpen', a2:'BR'},
       {t:'gemerkt', a:'stage 1', d:25, w:'einwarpen', a2:'SK'},
       {t:'alleZerstoert', a:'BR', w:'nachschub', a2:'ntf'},
       // Alpha and Beta half gone: Delta and Epsilon.
       {t:'anzahlUnter', a:'BE', b:3, w:'einwarpen', a2:'DL'},
       {t:'anzahlUnter', a:'BE', b:3, d:4, w:'einwarpen', a2:'EP'},
       // Stage 2 (fighters and both cruisers down): the science ships leave.
       {t:'alleZerstoert', a:'RA+RT', wenn:{t:'gemerkt', a:'stage 1'}, w:'raus', a2:'VH'},
       {t:'alleZerstoert', a:'RA+RT', wenn:{t:'gemerkt', a:'stage 1'}, d:3, w:'raus', a2:'RG'},
       {t:'alleZerstoert', a:'RA+RT', wenn:{t:'gemerkt', a:'stage 1'}, d:6, w:'raus', a2:'RN'},
       // The Jotunheim falls: six pods one after the other, the Hades 19 s on.
       {t:'vernichtet', a:'JO', w:'einwarpen', a2:'P1'},
       {t:'vernichtet', a:'JO', d:2, w:'einwarpen', a2:'P2'},
       {t:'vernichtet', a:'JO', d:4, w:'einwarpen', a2:'P3'},
       {t:'vernichtet', a:'JO', d:6, w:'einwarpen', a2:'P4'},
       {t:'vernichtet', a:'JO', d:8, w:'einwarpen', a2:'P5'},
       {t:'vernichtet', a:'JO', d:10, w:'einwarpen', a2:'P6'},
       {t:'vernichtet', a:'JO', d:19, w:'einwarpen', a2:'HA'},
       {t:'da', a:'HA', w:'nebenziel', a2:'Destroy the Hades', kurz:'Hades', zu:'HA', col:'destroy'},
       // Zeta turns 5 s after the Hades arrives.
       {t:'da', a:'ZE', w:'nebenziel', a2:'Destroy Zeta', kurz:'Zeta', zu:'ZE', col:'destroy', wenn:{t:'da', a:'HA'}},
       {t:'da', a:'HA', d:5, w:'seite', a2:'ZE'},
       // The Hades came: remembered, she may be gone from the field by the end.
       {t:'da', a:'HA', w:'merken', a2:'hades came'},
       // Her cruisers lost - the mission is over. The Hades done for first
       // ends it as well, so nothing hangs.
       {t:'alleZerstoert', a:'GL+MI+MC+TA', w:'nachschub', a2:'ende'},
       // What of the Jotunheim still stands does not hold the mission open
       // (Silvio: it ends when the Hades has the cruisers).
       // The main order is judged by its own tally first (all seven down:
       // success, some: partial), then the rest is scenery.
       {t:'alleZerstoert', a:'GL+MI+MC+TA', wenn:{t:'gemerkt', a:'hades came'}, w:'zielEnde', a2:'The Jotunheim'},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', w:'nebenEnde', a2:'Sentries', fuer:'Sentries'},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', w:'nebenEnde', a2:'Cruisers', fuer:'Cruisers'},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', d:1, w:'kulisse', a2:'JO'},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', d:1, w:'kulisse', a2:'JM'},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', d:1, w:'kulisse', a2:'SG'},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', wenn:{t:'gemerkt', a:'hades came'}, d:4, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', solange:{t:'gemerkt', a:'hades came'}, w:'zielverfehlt', a2:'The allied cruisers are lost'},
       {t:'alleZerstoert', a:'GL+MI+MC+TA', solange:{t:'gemerkt', a:'hades came'}, d:4, w:'abzug', a2:'', hold:true},
       {t:'vernichtet', a:'HA', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'HA', d:4, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // Abandon Hope (str/str17). The GTD Hades drives alone for the Deneb jump
  // node. Alpha 1 reads her system by system while the Herschel relays the
  // scans. The PVD Hope comes out of the jump behind her and rams her: the
  // blow costs the Hope her life and holds the Hades' drive for a while
  // (Silvio, 13.12.2026); nothing is scripted to explode.
  51:{name:'Abandon Hope', era:'str', orig:17, ship:'fiulysses', pri:['prom1','banshee'],
      sec:'interceptor', fac:'hol', o:'clear', live:6, allyShare:0.85,
      nodes:[{id:'JN', x:783, y:277, label:'Deneb Jump Node'}],
      ziel:'Scan navigation, communication, weapons and sensors',
      zielKurz:'Subsystems', zielZu:'HD', zielSoll:4, zielZaehl:'subs', zielCol:'none',
      zielSubs:'navigation+communication+weapons+sensors',
      brief:{text:'The GTD Hades has been located near the Deneb jump node, traveling without escort. We cannot risk a direct attack until we know her strengths and weaknesses.\n'+
                  'Alpha 1 will scan her navigation, communication, weapons and sensors subsystems. Fighterbay and engine data are also valuable. The GTSC Herschel will relay your data to Command.\n'+
                  'The Hades will leave the system soon. Work fast.',
             ziele:['Scan navigation, communication, weapons and sensors', 'Defend the Herschel', 'Scan the fighterbay', 'Scan any engine']}, u:[
       {id:'BE', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', label:'Beta'},
       {id:'GA', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', label:'Gamma'},
       // Delta when half of Beta and Gamma is gone, Epsilon at two thirds.
       {id:'DL', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Delta'},
       {id:'EP', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Epsilon'},
       // More help for the player (Silvio, 13.12.2026): Zeta at the first losses, Eta on the clock.
       {id:'ZE', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Zeta'},
       {id:'ET', c:'fi', n:1, size:4, spr:'fivalyrie', side:'ally', wait:true, label:'Eta'},
       // The Herschel stays behind, down in the left corner.
       {id:'HS', mark:'protect', c:'cr', n:1, spr:'scfaustus', side:'ally', still:true, stay:true, noWings:true, hullMul:2, ignored:true,
        x:70, y:470, label:'GTSC Herschel'},
       // The Hades on her timed crossing to the Deneb jump node. Nothing of her
       // can be destroyed: she is read system by system (navigation,
       // communication, weapons and sensors; the fighterbay and an engine are
       // the bonus), and her beams stay whole.
       {id:'HD', c:'sd', n:1, spr:'sdhades', fac:'ntf', invuln:true, shieldShow:true, scanSubs:true, bayScan:true,
        crossSecs:140, noWarp:true, faceRight:true, noPlayer:true, y:277, label:'GTD Hades'},
       {id:'GE1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:14, x:560, y:170, label:'Geri'},
       {id:'GE2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE5', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE6', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE7', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE8', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE9', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'GE10', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:170, label:'Geri'},
       {id:'BU1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:20, x:560, y:380, label:'Buri'},
       {id:'BU2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU5', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU6', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU7', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU8', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU9', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'BU10', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:380, label:'Buri'},
       {id:'SN1', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:250, label:'Sneak'},
       {id:'SN2', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:250, label:'Sneak'},
       {id:'SN3', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:250, label:'Sneak'},
       {id:'SN4', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:250, label:'Sneak'},
       {id:'SN5', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:250, label:'Sneak'},
       // The Hope: out of the jump behind the Hades, she drives into her.
       {id:'HP', c:'de', n:1, spr:'detyphon', side:'ally', wait:true, still:true, stay:true, noWings:true,
        ramFoe:'HD', ramSpd:1.08, ramHold:14, x:60, y:277, label:'PVD Hope'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Defend the Herschel', kurz:'Herschel', zu:'HS', col:'protect'},
       {t:'sek', a:1, w:'bonus', a2:'Scan the fighterbay', kurz:'Fighterbay', zu:'HD', sub:'fighterbay', col:'none'},
       {t:'sek', a:1, w:'bonus', a2:'Scan any engine', kurz:'Engine', zu:'HD', sub:'engines', col:'none'},
       {t:'gescannt', a:'HD', b:'fighterbay', w:'bonusOk', a2:'The fighterbay is scanned', fuer:'Fighterbay'},
       {t:'gescannt', a:'HD', b:'engines', w:'bonusOk', a2:'The engine is scanned', fuer:'Engine'},
       // Geri and Buri: wave after wave from the Hades, ten each.
       {t:'alleZerstoert', a:'GE1', w:'einwarpen', a2:'GE2'},
       {t:'alleZerstoert', a:'GE2', w:'einwarpen', a2:'GE3'},
       {t:'alleZerstoert', a:'GE3', w:'einwarpen', a2:'GE4'},
       {t:'alleZerstoert', a:'GE4', w:'einwarpen', a2:'GE5'},
       {t:'alleZerstoert', a:'GE5', w:'einwarpen', a2:'GE6'},
       {t:'alleZerstoert', a:'GE6', w:'einwarpen', a2:'GE7'},
       {t:'alleZerstoert', a:'GE7', w:'einwarpen', a2:'GE8'},
       {t:'alleZerstoert', a:'GE8', w:'einwarpen', a2:'GE9'},
       {t:'alleZerstoert', a:'GE9', w:'einwarpen', a2:'GE10'},
       {t:'alleZerstoert', a:'BU1', w:'einwarpen', a2:'BU2'},
       {t:'alleZerstoert', a:'BU2', w:'einwarpen', a2:'BU3'},
       {t:'alleZerstoert', a:'BU3', w:'einwarpen', a2:'BU4'},
       {t:'alleZerstoert', a:'BU4', w:'einwarpen', a2:'BU5'},
       {t:'alleZerstoert', a:'BU5', w:'einwarpen', a2:'BU6'},
       {t:'alleZerstoert', a:'BU6', w:'einwarpen', a2:'BU7'},
       {t:'alleZerstoert', a:'BU7', w:'einwarpen', a2:'BU8'},
       {t:'alleZerstoert', a:'BU8', w:'einwarpen', a2:'BU9'},
       {t:'alleZerstoert', a:'BU9', w:'einwarpen', a2:'BU10'},
       // Half of Beta and Gamma gone: Delta. Two thirds: Epsilon.
       {t:'anzahlUnter', a:'BE+GA', b:7, w:'einwarpen', a2:'DL'},
       {t:'anzahlUnter', a:'BE+GA', b:5, w:'einwarpen', a2:'EP'},
       {t:'anzahlUnter', a:'BE+GA', b:3, w:'einwarpen', a2:'ZE'},
       {t:'sek', a:45, w:'einwarpen', a2:'ET'},
       // The Sneak bombers come when the Hades is near the node, five waves for the Herschel.
       {t:'sek', a:77, w:'einwarpen', a2:'SN1'},
       {t:'alleZerstoert', a:'SN1', w:'einwarpen', a2:'SN2'},
       {t:'alleZerstoert', a:'SN2', w:'einwarpen', a2:'SN3'},
       {t:'alleZerstoert', a:'SN3', w:'einwarpen', a2:'SN4'},
       {t:'alleZerstoert', a:'SN4', w:'einwarpen', a2:'SN5'},
       {t:'da', a:'SN1', w:'jagd', a2:'HS'},
       {t:'da', a:'SN2', w:'jagd', a2:'HS'},
       {t:'da', a:'SN3', w:'jagd', a2:'HS'},
       {t:'da', a:'SN4', w:'jagd', a2:'HS'},
       {t:'da', a:'SN5', w:'jagd', a2:'HS'},
       // The Hope jumps in behind the Hades, a good distance back, and drives
       // into her. Her blow holds the Hades' drive; the Hades does not take her
       // as a target for the beams while she comes (measured).
       {t:'sek', a:100, w:'einwarpen', a2:'HP'},
       {t:'da', a:'HP', w:'nebenziel', a2:'Protect the PVD Hope', kurz:'Hope', zu:'HP', col:'protect'},
       {t:'gerammt', a:'HP', w:'nebenOk', a2:'The Hope has done her work', fuer:'Hope'},
       // The Hades is through the node: the scans are judged, the end follows.
       // The scans are judged the moment the fourth is done (Silvio, 13.12.2026), or when she leaves.
       {t:'gescannt', a:'HD', b:'navigation+communication+weapons+sensors', w:'zielEnde', a2:'The scans'},
       {t:'verlaesst', a:'HD', w:'zielEnde', a2:'The scans', einmal:true},
       {t:'verlaesst', a:'HD', w:'nachschub', a2:'ende'},
       {t:'verlaesst', a:'HD', d:2, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // Last Stand (str/str18). The GTD Hades lies damaged in an old cargo depot at
  // Deneb III. Her weapons first, then the Soyakaze; her jump drive after that.
  // She falls to damage, nothing is blown up by script (Silvio, 13.12.2026).
  52:{name:'Last Stand', era:'str', orig:18, ship:'bozeus', pri:['prom1','banshee'],
      sec:'tsunami', fac:'hol', o:'clear', live:14,
      nodes:[{id:'JN', x:783, y:277, label:'Deneb Jump Node'}],
      ziel:'Destroy the Hades',
      zielKurz:'Hades', zielZu:'HD', zielSoll:1, zielZaehl:'vernichtet', zielCol:'destroy',
      brief:{text:'The GTD Hades has been tracked to an abandoned cargo depot at Deneb III. Her engines are offline. This may be our only chance to destroy her.\n'+
                  'Alpha will use Tsunami bombs on the Hades\'s weapons subsystem. Beta will cover. The GTD Soyakaze will engage as soon as her jump drives are recharged. The Hades will charge her subspace drive as soon as her weapons subsystem has been destroyed, so you have to destroy her navigation subsystem as well.\n'+
                  'The Soyakaze cannot win until her weapons are silenced.',
             ziele:['Destroy the Hades\'s weapons subsystem', 'Destroy the Hades\'s navigation subsystem', 'Destroy the Hades', 'Defend the Soyakaze']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'bozeus', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', t:8, label:'Beta'},
       // Delta, Epsilon after the Soyakaze; Theta when the Hades launches bombers.
       {id:'DL', c:'fi', n:1, size:4, spr:'boursa', side:'ally', wait:true, label:'Delta'},
       {id:'EP', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', wait:true, label:'Epsilon'},
       {id:'TH', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', wait:true, label:'Theta'},
       // The Soyakaze comes once the Hades' weapons are down.
       {id:'SO', mark:'protect', c:'de', n:1, spr:'deorionright', side:'ally', wait:true, still:true, stay:true, noWings:true,
        x:120, y:277, label:'GTD Soyakaze'},
       // The Orff and her wings once the Hades is under 45 % (30 s later).
       {id:'OR', mark:'protect', c:'cr', n:1, spr:'crfenris', side:'ally', wait:true, stay:true, x:120, y:130, label:'GTC Orff'},
       {id:'IO', c:'fi', n:1, size:4, spr:'boursa', side:'ally', wait:true, label:'Iota'},
       {id:'KP', c:'fi', n:1, size:4, spr:'boursa', side:'ally', wait:true, label:'Kappa'},
       {id:'PI', c:'fi', n:1, size:4, spr:'fiseth', side:'ally', wait:true, label:'Pi'},
       {id:'RH', c:'fi', n:1, size:4, spr:'fihorus', side:'ally', wait:true, label:'Rho'},
       // The old wreck in the depot.
       {id:'DR', c:'de', n:1, spr:'deorionleft', side:'ally', still:true, stay:true, noWarp:true, noWings:true, noFire:true,
        ignored:true, hurt:0.1, subsDown:'weapons+engines+sensors+navigation+communication', x:420, y:455, label:'GTD Orion (wreck)'},
       // The Hades: damaged, engines out, holding in the depot.
       {id:'HD', mark:'destroy', c:'sd', n:1, spr:'sdhades', fac:'ntf', still:true, noWarp:true, hurt:0.78, subsDown:'engines', hullMul:3, subMul:3,
        x:560, y:277, label:'GTD Hades'},
       {id:'CE', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:470, y:180, label:'Cerberus'},
       {id:'CE', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:520, y:150, label:'Cerberus'},
       {id:'CE', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:600, y:160, label:'Cerberus'},
       {id:'CE', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:650, y:200, label:'Cerberus'},
       {id:'CE', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:650, y:350, label:'Cerberus'},
       {id:'CE', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:600, y:400, label:'Cerberus'},
       {id:'CE', c:'sg', n:1, spr:'sgcerberus', fac:'ntf', x:500, y:380, label:'Cerberus'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:480, y:230, label:'TTC 1'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:520, y:330, label:'TTC 1'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:540, y:215, label:'TTC 1'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:590, y:345, label:'TTC 1'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:610, y:210, label:'TTC 1'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:640, y:300, label:'TTC 1'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:450, y:330, label:'TTC 1'},
       {id:'TT', c:'fc', n:1, spr:'fcttc1', side:'ally', ignored:true, still:true, x:560, y:430, label:'TTC 1'},
       {id:'BR1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:30, x:420, y:170, label:'Bragi'},
       {id:'BR2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR5', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR6', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR7', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR8', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR9', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'BR10', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:170, label:'Bragi'},
       {id:'SK1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:45, x:420, y:390, label:'Skadi'},
       {id:'SK2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK5', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK6', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK7', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK8', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK9', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'SK10', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:420, y:390, label:'Skadi'},
       {id:'GE1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE5', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE6', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE7', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE8', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE9', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'GE10', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:210, label:'Geri'},
       {id:'BU1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU5', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU6', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU7', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU8', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU9', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'BU10', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:430, y:350, label:'Buri'},
       {id:'HR1', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR2', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR3', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR4', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR5', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR6', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR7', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR8', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR9', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HR10', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ1', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ2', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ3', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ4', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ5', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ6', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ7', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ8', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ9', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HQ10', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW1', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW2', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW3', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW4', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW5', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW6', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW7', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW8', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW9', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'},
       {id:'HW10', c:'fi', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:277, label:'Hrid'}
     ], ev:[
       // The orders: the weapons first, then the jump drive; the Hades herself last.
       {t:'sek', a:1, w:'nebenziel', a2:"Destroy the Hades's weapons subsystem", kurz:'Weapons', zu:'HD', sub:'weapons', col:'destroy'},
       {t:'sek', a:1, w:'nebenziel', a2:"Destroy the Hades's navigation subsystem", kurz:'Navigation', zu:'HD', sub:'navigation', col:'destroy'},
       {t:'subsystem', a:'HD', b:'weapons', w:'nebenOk', a2:'The weapons are silenced', fuer:'Weapons'},
       {t:'subsystem', a:'HD', b:'navigation', w:'nebenOk', a2:'The jump drive is down', fuer:'Navigation'},
       // Her weapons down: the Soyakaze jumps in and the Hades charges her jump drive.
       {t:'subsystem', a:'HD', b:'weapons', w:'einwarpen', a2:'SO'},
       {t:'subsystem', a:'HD', b:'weapons', w:'fluchtUhr', a2:'HD:150'},
       {t:'da', a:'SO', w:'nebenziel', a2:'Defend the Soyakaze', kurz:'Soyakaze', zu:'SO', col:'protect'},
       {t:'da', a:'SO', w:'jagd', a2:'SO'},
       {t:'da', a:'SO', d:10, w:'einwarpen', a2:'HR1'},
       {t:'da', a:'SO', d:30, w:'einwarpen', a2:'DL'},
       {t:'da', a:'SO', d:30, w:'einwarpen', a2:'EP'},
       {t:'da', a:'SO', d:30, w:'einwarpen', a2:'GE1'},
       {t:'da', a:'SO', d:30, w:'einwarpen', a2:'BU1'},
       {t:'da', a:'HR1', w:'einwarpen', a2:'TH'},
       {t:'da', a:'HR1', w:'nebenziel', a2:'Destroy the Hades bombers', kurz:'Bombers', zu:'HR1+HR2+HR3+HR4+HR5+HR6+HR7+HR8+HR9+HR10+HQ1+HQ2+HQ3+HQ4+HQ5+HQ6+HQ7+HQ8+HQ9+HQ10+HW1+HW2+HW3+HW4+HW5+HW6+HW7+HW8+HW9+HW10', col:'destroy'},
       {t:'alleZerstoert', a:'BR1', w:'einwarpen', a2:'BR2'},
       {t:'alleZerstoert', a:'BR2', w:'einwarpen', a2:'BR3'},
       {t:'alleZerstoert', a:'BR3', w:'einwarpen', a2:'BR4'},
       {t:'alleZerstoert', a:'BR4', w:'einwarpen', a2:'BR5'},
       {t:'alleZerstoert', a:'BR5', w:'einwarpen', a2:'BR6'},
       {t:'alleZerstoert', a:'BR6', w:'einwarpen', a2:'BR7'},
       {t:'alleZerstoert', a:'BR7', w:'einwarpen', a2:'BR8'},
       {t:'alleZerstoert', a:'BR8', w:'einwarpen', a2:'BR9'},
       {t:'alleZerstoert', a:'BR9', w:'einwarpen', a2:'BR10'},
       {t:'alleZerstoert', a:'SK1', w:'einwarpen', a2:'SK2'},
       {t:'alleZerstoert', a:'SK2', w:'einwarpen', a2:'SK3'},
       {t:'alleZerstoert', a:'SK3', w:'einwarpen', a2:'SK4'},
       {t:'alleZerstoert', a:'SK4', w:'einwarpen', a2:'SK5'},
       {t:'alleZerstoert', a:'SK5', w:'einwarpen', a2:'SK6'},
       {t:'alleZerstoert', a:'SK6', w:'einwarpen', a2:'SK7'},
       {t:'alleZerstoert', a:'SK7', w:'einwarpen', a2:'SK8'},
       {t:'alleZerstoert', a:'SK8', w:'einwarpen', a2:'SK9'},
       {t:'alleZerstoert', a:'SK9', w:'einwarpen', a2:'SK10'},
       {t:'alleZerstoert', a:'GE1', w:'einwarpen', a2:'GE2'},
       {t:'alleZerstoert', a:'GE2', w:'einwarpen', a2:'GE3'},
       {t:'alleZerstoert', a:'GE3', w:'einwarpen', a2:'GE4'},
       {t:'alleZerstoert', a:'GE4', w:'einwarpen', a2:'GE5'},
       {t:'alleZerstoert', a:'GE5', w:'einwarpen', a2:'GE6'},
       {t:'alleZerstoert', a:'GE6', w:'einwarpen', a2:'GE7'},
       {t:'alleZerstoert', a:'GE7', w:'einwarpen', a2:'GE8'},
       {t:'alleZerstoert', a:'GE8', w:'einwarpen', a2:'GE9'},
       {t:'alleZerstoert', a:'GE9', w:'einwarpen', a2:'GE10'},
       {t:'alleZerstoert', a:'BU1', w:'einwarpen', a2:'BU2'},
       {t:'alleZerstoert', a:'BU2', w:'einwarpen', a2:'BU3'},
       {t:'alleZerstoert', a:'BU3', w:'einwarpen', a2:'BU4'},
       {t:'alleZerstoert', a:'BU4', w:'einwarpen', a2:'BU5'},
       {t:'alleZerstoert', a:'BU5', w:'einwarpen', a2:'BU6'},
       {t:'alleZerstoert', a:'BU6', w:'einwarpen', a2:'BU7'},
       {t:'alleZerstoert', a:'BU7', w:'einwarpen', a2:'BU8'},
       {t:'alleZerstoert', a:'BU8', w:'einwarpen', a2:'BU9'},
       {t:'alleZerstoert', a:'BU9', w:'einwarpen', a2:'BU10'},
       {t:'alleZerstoert', a:'HR1', w:'einwarpen', a2:'HR2'},
       {t:'alleZerstoert', a:'HR2', w:'einwarpen', a2:'HR3'},
       {t:'alleZerstoert', a:'HR3', w:'einwarpen', a2:'HR4'},
       {t:'alleZerstoert', a:'HR4', w:'einwarpen', a2:'HR5'},
       {t:'alleZerstoert', a:'HR5', w:'einwarpen', a2:'HR6'},
       {t:'alleZerstoert', a:'HR6', w:'einwarpen', a2:'HR7'},
       {t:'alleZerstoert', a:'HR7', w:'einwarpen', a2:'HR8'},
       {t:'alleZerstoert', a:'HR8', w:'einwarpen', a2:'HR9'},
       {t:'alleZerstoert', a:'HR9', w:'einwarpen', a2:'HR10'},
       {t:'alleZerstoert', a:'HQ1', w:'einwarpen', a2:'HQ2'},
       {t:'alleZerstoert', a:'HQ2', w:'einwarpen', a2:'HQ3'},
       {t:'alleZerstoert', a:'HQ3', w:'einwarpen', a2:'HQ4'},
       {t:'alleZerstoert', a:'HQ4', w:'einwarpen', a2:'HQ5'},
       {t:'alleZerstoert', a:'HQ5', w:'einwarpen', a2:'HQ6'},
       {t:'alleZerstoert', a:'HQ6', w:'einwarpen', a2:'HQ7'},
       {t:'alleZerstoert', a:'HQ7', w:'einwarpen', a2:'HQ8'},
       {t:'alleZerstoert', a:'HQ8', w:'einwarpen', a2:'HQ9'},
       {t:'alleZerstoert', a:'HQ9', w:'einwarpen', a2:'HQ10'},
       {t:'da', a:'SO', d:40, w:'einwarpen', a2:'HQ1'},
       {t:'alleZerstoert', a:'HW1', w:'einwarpen', a2:'HW2'},
       {t:'alleZerstoert', a:'HW2', w:'einwarpen', a2:'HW3'},
       {t:'alleZerstoert', a:'HW3', w:'einwarpen', a2:'HW4'},
       {t:'alleZerstoert', a:'HW4', w:'einwarpen', a2:'HW5'},
       {t:'alleZerstoert', a:'HW5', w:'einwarpen', a2:'HW6'},
       {t:'alleZerstoert', a:'HW6', w:'einwarpen', a2:'HW7'},
       {t:'alleZerstoert', a:'HW7', w:'einwarpen', a2:'HW8'},
       {t:'alleZerstoert', a:'HW8', w:'einwarpen', a2:'HW9'},
       {t:'alleZerstoert', a:'HW9', w:'einwarpen', a2:'HW10'},
       {t:'da', a:'SO', d:70, w:'einwarpen', a2:'HW1'},
       // The Hades under 45 %: the Orff comes 30 s later.
       {t:'rumpfUnter', a:'HD', b:45, d:30, w:'einwarpen', a2:'OR'},
       {t:'rumpfUnter', a:'HD', b:45, d:30, w:'einwarpen', a2:'IO'},
       {t:'rumpfUnter', a:'HD', b:45, d:30, w:'einwarpen', a2:'KP'},
       {t:'rumpfUnter', a:'HD', b:45, d:30, w:'einwarpen', a2:'PI'},
       {t:'rumpfUnter', a:'HD', b:45, d:30, w:'einwarpen', a2:'RH'},
       {t:'da', a:'OR', w:'nebenziel', a2:'Defend the GTC Orff', kurz:'Orff', zu:'OR', col:'protect'},
       // The Soyakaze lost: her order is failed, the Hades is still to be stopped.
       {t:'vernichtet', a:'SO', w:'nebenFail', a2:'The Soyakaze is lost', fuer:'Soyakaze'},
       {t:'vernichtet', a:'OR', w:'nebenFail', a2:'The Orff is lost', fuer:'Orff'},
       // The Hades falls: no more reinforcements, the rest of the field fights on.
       {t:'vernichtet', a:'HD', w:'zielEnde', a2:'The Hades is destroyed'},
       {t:'vernichtet', a:'HD', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'HD', wenn:{t:'da', a:'SO'}, w:'nebenOk', a2:'The Soyakaze held', fuer:'Soyakaze'},
       {t:'vernichtet', a:'HD', wenn:{t:'da', a:'OR'}, w:'nebenOk', a2:'The Orff held', fuer:'Orff'},
       {t:'vernichtet', a:'HD', w:'nebenOk', a2:'The bombers are no more', fuer:'Bombers'},
       // She jumps: the end is failed, nothing stays behind.
       {t:'verlaesst', a:'HD', w:'zielEnde', a2:'The Hades escaped'},
       {t:'verlaesst', a:'HD', w:'nachschub', a2:'ende'},
       {t:'verlaesst', a:'HD', d:2, w:'abzug', a2:''},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},

  // ── NTF CYCLE ─────────────────────────────────────────────
  // Waves 49 to 60 (F173/F174 and STR round 3: the STR strand holds 35 to 48 now). The player
  // flies Terran hulls from here on, see CYCLES.

  // The old missions 31 to 34 are gone: Black Omega, Clash of the Titans,
  // The Great Hunt and Good Luck hold those numbers now (F129). The old 35
  // to 39 ("The Defector", "The Iceni", "The Unseen", "The Boarding", "The
  // Gas Harvest") are gone as well - the STR strand holds them (F173). Left
  // in the list behind the new entries they would have overwritten them
  // without a word. F174: so are 40 to 44 ("The Sensor Storm", "The
  // Hospital Ship", "The Hecate", "The NTF Convoy", "The Swarm"), for STR
  // round 2. STR round 3 holds 45 to 48 ("The Bottleneck", "The
  // Scientists", "The Second Escape", "The Reconnaissance" are gone).


  // Blood of the Innocents (str/str16). The GTD Hades falls on the Vasudan
  // station Egyptos (a PVI Karnak). She cannot be held: the evacuation
  // transports and the PVC Hathor are what can be saved. The Hades shoots
  // with her real beams, nothing is blown up by script (Silvio, 13.12.2026);
  // Sneak is an ordinary bomber on the station.
  50:{name:'Blood of the Innocents', era:'str', orig:16, ship:'fivalyrie', pri:['prom1','banshee'],
      sec:'interceptor', fac:'hol', o:'clear', live:10, hunt:'EA+EB+EC+HT+TB',
      nodes:[{id:'JN', x:783, y:277, label:'Jump Node'}],
      ziel:'Protect the evacuation transports',
      zielKurz:'Evacuation', zielZu:'EA+EB+EC', zielSoll:3, zielZaehl:'durch', zielCol:'protect',
      brief:{text:'The PVI Egyptos is under attack. Multiple GTI fighter and bomber wings are converging on the station.\n'+
                  'Alpha and Beta will reinforce the station\'s defenders. Cover the evacuation transports and the PVC Hathor.\n'+
                  'Intelligence has no information on GTI strength. If the station cannot hold, evacuation will begin.',
             ziele:['Protect the evacuation transports', 'Protect the PVC Hathor', 'Protect the PVC Thebes']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fivalyrie', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:4, spr:'fiulysses', side:'ally', label:'Beta'},
       {id:'EP', c:'fi', n:1, size:3, spr:'fiseth', side:'ally', label:'Epsilon'},
       // Delta (Horus) when a third of the defenders is gone, Theta (Ursa) after the Hades.
       {id:'DL', c:'fi', n:1, size:4, spr:'fihorus', side:'ally', wait:true, label:'Delta'},
       {id:'TH', c:'bo', n:1, size:4, spr:'boursa', side:'ally', wait:true, label:'Theta'},
       // The station Egyptos, six Ankh sentries, the two Aten cruisers beside her.
       {id:'KA', c:'in', n:1, spr:'inkarnak', side:'ally', still:true, noWarp:true, noWings:true, stay:true,
        hullMul:0.35, x:200, y:275, label:'PVI Egyptos'},
       {id:'SG', c:'sg', n:1, spr:'sgankh', side:'ally', x:330, y:200, label:'Ankh 1'},
       {id:'SG', c:'sg', n:1, spr:'sgankh', side:'ally', x:330, y:350, label:'Ankh 2'},
       {id:'SG', c:'sg', n:1, spr:'sgankh', side:'ally', x:250, y:150, label:'Ankh 3'},
       {id:'SG', c:'sg', n:1, spr:'sgankh', side:'ally', x:250, y:400, label:'Ankh 4'},
       {id:'SG', c:'sg', n:1, spr:'sgankh', side:'ally', x:140, y:170, label:'Ankh 5'},
       {id:'SG', c:'sg', n:1, spr:'sgankh', side:'ally', x:140, y:380, label:'Ankh 6'},
       {id:'HT', mark:'protect', c:'cr', n:1, spr:'craten', side:'ally', still:true, stay:true, noWings:true,
        x:300, y:250, label:'PVC Hathor'},
       {id:'TB', mark:'protect', c:'cr', n:1, spr:'craten', side:'ally', still:true, stay:true, noWings:true, hullMul:0.9,
        x:470, y:275, label:'PVC Thebes'},
       {id:'EA', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:360, y:225, holdCross:0.10,
        toNode:'JN', label:'PVT Isis A1'},
       {id:'EA', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:360, y:255, holdCross:0.10,
        toNode:'JN', label:'PVT Isis A2'},
       {id:'EB', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:345, y:300, holdCross:0.10,
        toNode:'JN', label:'PVT Isis B1'},
       {id:'EB', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:345, y:330, holdCross:0.10,
        toNode:'JN', label:'PVT Isis B2'},
       {id:'EC', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:335, y:180, holdCross:0.10,
        toNode:'JN', label:'PVT Isis C1'},
       {id:'EC', mark:'protect', c:'tr', n:1, spr:'trisis', side:'ally', hullMul:0.5, x:335, y:360, holdCross:0.10,
        toNode:'JN', label:'PVT Isis C2'},
       // The enemy: cruisers, Geri and Buri from the start.
       {id:'BK', mark:'destroy', c:'cr', n:1, spr:'crleviathan', fac:'ntf', t:20, still:true, noFlee:true, x:560, y:170, label:'GTC Berserker'},
       {id:'MJ', mark:'destroy', c:'cr', n:1, spr:'crleviathan', fac:'ntf', t:35, still:true, noFlee:true, x:560, y:360, label:'GTC Mjolnir'},
       {id:'G1', c:'fi', n:1, size:2, spr:'filoki', fac:'ntf', t:3, x:560, y:170, label:'Geri'},
       {id:'B1', c:'bo', n:1, size:3, spr:'bozeus', fac:'ntf', t:6, x:560, y:330, label:'Buri'},
       {id:'BR1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:10, x:560, y:200, label:'Bragi'},
       {id:'BR2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:200, label:'Bragi'},
       {id:'BR3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:200, label:'Bragi'},
       {id:'BR4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:200, label:'Bragi'},
       {id:'TY1', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', t:14, x:560, y:300, label:'Tyr'},
       {id:'TY2', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:560, y:300, label:'Tyr'},
       {id:'TY3', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:560, y:300, label:'Tyr'},
       {id:'TY4', c:'bo', n:1, size:4, spr:'bomedusa', fac:'ntf', wait:true, x:560, y:300, label:'Tyr'},
       {id:'SK1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', t:22, x:560, y:250, label:'Skadi'},
       {id:'SK2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:250, label:'Skadi'},
       {id:'SK3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:250, label:'Skadi'},
       {id:'SK4', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:250, label:'Skadi'},
       {id:'SN', c:'bo', n:1, size:1, spr:'bozeus', fac:'ntf', t:40, x:560, y:275, label:'Sneak'},
       // Roskva comes when the Hathor leaves and hunts her.
       {id:'RO', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, x:560, y:200, label:'Roskva'},
       {id:'RL', c:'fi', n:1, size:1, spr:'filoki', fac:'ntf', wait:true, x:560, y:210, label:'Roskva Loki'},
       {id:'SC1', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:180, label:'Scald'},
       {id:'SC2', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:180, label:'Scald'},
       {id:'SC3', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, x:560, y:180, label:'Scald'},
       {id:'HR1', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:330, label:'Hrid'},
       {id:'HR2', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:330, label:'Hrid'},
       {id:'HR3', c:'bo', n:1, size:4, spr:'bozeus', fac:'ntf', wait:true, x:560, y:330, label:'Hrid'},
       {id:'TZ1', c:'fi', n:1, size:2, spr:'filoki', fac:'ntf', wait:true, x:560, y:260, label:'Thiazi'},
       {id:'TZ2', c:'fi', n:1, size:2, spr:'filoki', fac:'ntf', wait:true, x:560, y:260, label:'Thiazi'},
       // The Hades: no subsystem to shoot at, nothing to destroy. Her beams go
       // for the Thebes first and then for the station.
       {id:'HD', c:'sd', n:1, spr:'sdhades', fac:'ntf', wait:true, invuln:true, shieldShow:true, noSubs:true,
        x:700, y:275, beamFocus:'TB>KA', label:'GTD Hades'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Protect the PVC Hathor', kurz:'Hathor', zu:'HT', col:'protect'},
       {t:'sek', a:1, w:'nebenziel', a2:'Protect the PVC Thebes', kurz:'Thebes', zu:'TB', col:'protect'},
       // The evacuation groups set off in turn: on the clock or as the station weakens.
       {t:'sek', a:4, w:'losfahren', a2:'EA'},
       {t:'rumpfUnter', a:'KA', b:80, w:'losfahren', a2:'EA'},
       {t:'sek', a:38, w:'losfahren', a2:'EB'},
       {t:'rumpfUnter', a:'KA', b:60, w:'losfahren', a2:'EB'},
       {t:'sek', a:70, w:'losfahren', a2:'EC'},
       {t:'rumpfUnter', a:'KA', b:40, w:'losfahren', a2:'EC'},
       {t:'da', a:'EA', w:'nebenziel', a2:'Protect evacuation group A', kurz:'Evac A', zu:'EA', col:'protect'},
       {t:'da', a:'EB', d:34, w:'nebenziel', a2:'Protect evacuation group B', kurz:'Evac B', zu:'EB', col:'protect'},
       {t:'da', a:'EC', d:66, w:'nebenziel', a2:'Protect evacuation group C', kurz:'Evac C', zu:'EC', col:'protect'},
       {t:'da', a:'BK', w:'nebenziel', a2:'Destroy the Berserker', kurz:'Berserker', zu:'BK', col:'destroy'},
       {t:'da', a:'MJ', w:'nebenziel', a2:'Destroy the Mjolnir', kurz:'Mjolnir', zu:'MJ', col:'destroy'},
       {t:'vernichtet', a:'BK', w:'nebenOk', a2:'The Berserker is destroyed', fuer:'Berserker'},
       {t:'vernichtet', a:'MJ', w:'nebenOk', a2:'The Mjolnir is destroyed', fuer:'Mjolnir'},
       // Delta when a third of Alpha, Beta and Epsilon is gone.
       {t:'anzahlUnter', a:'BE', b:3, w:'einwarpen', a2:'DL'},
       // Fighters and bombers in waves, the next when the one before is down.
       {t:'alleZerstoert', a:'BR1', w:'einwarpen', a2:'BR2'},
       {t:'alleZerstoert', a:'BR2', w:'einwarpen', a2:'BR3'},
       {t:'alleZerstoert', a:'BR3', w:'einwarpen', a2:'BR4'},
       {t:'alleZerstoert', a:'TY1', w:'einwarpen', a2:'TY2'},
       {t:'alleZerstoert', a:'TY2', w:'einwarpen', a2:'TY3'},
       {t:'alleZerstoert', a:'TY3', w:'einwarpen', a2:'TY4'},
       {t:'alleZerstoert', a:'SK1', w:'einwarpen', a2:'SK2'},
       {t:'alleZerstoert', a:'SK2', w:'einwarpen', a2:'SK3'},
       {t:'alleZerstoert', a:'SK3', w:'einwarpen', a2:'SK4'},
       {t:'sek', a:20, w:'jagd', a2:'KA'},
       // More GTI wings keep coming until the station is gone.
       {t:'sek', a:30, w:'nachschub', a2:'ntf'},
       // The Hathor is sent off after the last group: Roskva hunts her, and
       // the three reinforcement wings come in behind.
       {t:'sek', a:90, w:'raus', a2:'HT'},
       {t:'verlaesst', a:'HT', w:'einwarpen', a2:'RO'},
       {t:'verlaesst', a:'HT', d:1, w:'einwarpen', a2:'RL'},
       {t:'verlaesst', a:'HT', w:'jagd', a2:'HT'},
       {t:'vernichtet', a:'HT', w:'einwarpen', a2:'SC1'},
       {t:'verlaesst', a:'HT', d:20, w:'einwarpen', a2:'SC1'},
       {t:'verlaesst', a:'HT', d:20, w:'einwarpen', a2:'HR1'},
       {t:'verlaesst', a:'HT', d:30, w:'einwarpen', a2:'TZ1'},
       {t:'alleZerstoert', a:'SC1', w:'einwarpen', a2:'SC2'},
       {t:'alleZerstoert', a:'SC2', w:'einwarpen', a2:'SC3'},
       {t:'alleZerstoert', a:'HR1', w:'einwarpen', a2:'HR2'},
       {t:'alleZerstoert', a:'HR2', w:'einwarpen', a2:'HR3'},
       {t:'alleZerstoert', a:'TZ1', w:'einwarpen', a2:'TZ2'},
       // The Hades: the station below forty percent, or ninety seconds in.
       {t:'rumpfUnter', a:'KA', b:40, w:'einwarpen', a2:'HD'},
       {t:'sek', a:100, w:'einwarpen', a2:'HD'},
       {t:'da', a:'HD', d:3, w:'einwarpen', a2:'TH'},
       {t:'da', a:'HD', d:18, w:'einwarpen', a2:'TH'},
       // The station falls: nothing more comes, the hunters turn on the
       // evacuation ships, the Hades has done her work and jumps.
       {t:'vernichtet', a:'KA', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'KA', w:'jagd', a2:'EA+EB+EC+HT'},
       {t:'vernichtet', a:'KA', d:3, w:'raus', a2:'HD'},
       {t:'vernichtet', a:'KA', d:3, w:'raus', a2:'BK'},
       {t:'vernichtet', a:'KA', d:3, w:'raus', a2:'MJ'},
       {t:'vernichtet', a:'KA', w:'zielteil', a2:'The Egyptos was destroyed'},
       {t:'alleZerstoert', a:'EA+EB+EC', w:'nebenEnde', a2:'', fuer:'Evac A'},
       // The end: the station gone, the Hades gone and no evacuation ship under way.
       {t:'vernichtet', a:'KA', wenn:{t:'alleZerstoert', a:'EA+EB+EC'}, d:2, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'EA+EB+EC', wenn:{t:'vernichtet', a:'KA'}, d:2, w:'abzug', a2:'', hold:true},
       {t:'sek', a:900, w:'abzug', a2:''}
     ]},


  // ── FS2 ROUND 1 BEGIN
  // FS2 round 1: M55 to M60 (fs2/SM1-01 to SM1-05 plus the extra mission M58).
  // The old hand-written NTF missions 55 to 60 are gone; the NTF cycle now
  // opens with the shivan stage at 61 until the next round replaces that too.
  // Surrender, Belisarius! (fs2/SM1-01). The Satis convoy has no jump drives:
  // five waves of Hercules, then the Psamtik and the damaged Belisarius. The
  // Psamtik's beams are the showcase and the one scripted exception (Silvio,
  // 13.12.2026): the Belisarius goes down under them. Only then the convoy
  // docks and jumps with her.
  53:{name:'Surrender, Belisarius!', noCapAnswer:true, allyFleet:['fimyrmidon','bomedusa'], ship:'fimyrmidon', fac:'ntf', o:'clear', live:6, hunt:'I1+I2',
      planet:{x:610, y:230, w:380},
      ziel:'Protect Iota',
      zielKurz:'Iota', zielZu:'I1+I2', zielSoll:2, zielZaehl:'uebrig', zielCol:'protect',
      brief:{text:'We are ordered to protect a Vasudan refugee convoy near Cygnus Prime. The transports have no jump drives.\n'+
                  'You will escort the Satis transports until relief arrives. Expect rebel fighter waves.',
             ziele:['Protect Iota']}, u:[
       {id:'A2', c:'fi', n:1, size:1, spr:'fimyrmidon', side:'ally', label:'Alpha'},
       {id:'EP', c:'fi', n:1, size:2, spr:'fiserapis', side:'ally', label:'Epsilon'},
       // The convoy waits for the Psamtik and for the Belisarius to fall.
       {id:'I1', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', still:true, stay:true, x:150, y:215, label:'GVFr Iota 1'},
       {id:'I2', mark:'protect', c:'fr', n:1, spr:'frsatis', side:'ally', still:true, stay:true, x:150, y:335, label:'GVFr Iota 2'},
       // Five Hercules waves, each a few seconds after the last is down.
       {id:'LE', c:'fi', n:1, size:2, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:250, y:200, label:'Leo'},
       {id:'CA', c:'fi', n:1, size:2, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:250, y:350, label:'Cancer'},
       {id:'GE', c:'fi', n:1, size:2, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:270, y:235, label:'Gemini'},
       {id:'AQ', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:270, y:315, label:'Aquarius'},
       {id:'AR', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:250, y:275, label:'Aries'},
       // The Psamtik cannot die: her beams are the point of the mission.
       {id:'PS', c:'de', n:1, spr:'dehatshepsut', side:'ally', wait:true, warpIn:true, noKill:true, still:true, stay:true,
        beamFocus:'BL', fireOnly:true, x:340, y:275, label:'GVD Psamtik'},
       {id:'BL', mark:'destroy', c:'co', n:1, spr:'ntfcodeimos', fac:'ntf', wait:true, hurt:0.35, noFlee:true,
        label:'GTCv Belisarius'},
       // Zeta and Theta come out of the Psamtik once the Belisarius is down.
       {id:'ZE', c:'fi', n:1, size:4, spr:'fiserapis', side:'ally', wait:true, at:'PS', label:'Zeta'},
       {id:'TH', c:'fi', n:1, size:4, spr:'fiserapis', side:'ally', wait:true, at:'PS', label:'Theta'}
     ], ev:[
       {t:'sek', a:12, w:'einwarpen', a2:'LE'},
       {t:'alleZerstoert', a:'LE', d:6, w:'einwarpen', a2:'CA'},
       {t:'alleZerstoert', a:'CA', d:6, w:'einwarpen', a2:'GE'},
       {t:'alleZerstoert', a:'GE', d:6, w:'einwarpen', a2:'AQ'},
       {t:'alleZerstoert', a:'AQ', d:6, w:'einwarpen', a2:'AR'},
       // The Psamtik first, the Belisarius a few seconds behind her.
       {t:'alleZerstoert', a:'AR', d:5, w:'einwarpen', a2:'PS'},
       {t:'alleZerstoert', a:'AR', d:11, w:'einwarpen', a2:'BL'},
       // The Psamtik's beams hold on the Belisarius; eight seconds after the
       // first hit she is done (the original's self-destruct).
       {t:'beschossen', a:'BL', d:8, w:'zerstoeren', a2:'BL'},
       {t:'vernichtet', a:'BL', w:'einwarpen', a2:'ZE'},
       {t:'vernichtet', a:'BL', w:'einwarpen', a2:'TH'},
       // The end: the Belisarius is down (the convoy has no drives and stays), or
       // both transports are lost.
       {t:'alleZerstoert', a:'I1+I2', w:'zielEnde', a2:'The convoy', einmal:true},
       {t:'vernichtet', a:'BL', d:4, w:'zielEnde', a2:'The convoy', einmal:true},
       {t:'vernichtet', a:'BL', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'BL', d:6, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'I1+I2', d:3, w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'I1+I2', d:6, w:'abzug', a2:'', hold:true}
     ]},

  // The Romans Blunder (fs2/SM1-03). The Iceni cannot be caught: she is through
  // the Sirius node ten seconds in. Her two cruisers follow, then the two
  // Capricorn freighters with a container each; all of them make for the node.
  // Cruisers and freighters are two orders, each judged by how many escape
  // (Silvio, 13.12.2026). The Psamtik comes once the cruisers are here.
  55:{name:'The Romans Blunder', noCapAnswer:true, allyFleet:['fimyrmidon','bomedusa'], ship:'fimyrmidon', fac:'ntf', o:'clear', live:8, neb:'Sirius',
      nodes:[{id:'JN', x:783, y:277, label:'Sirius Jump Node'}],
      ziel:'Destroy the cruisers',
      zielKurz:'Cruisers', zielZu:'GL+IM', zielSoll:2, zielZaehl:'vernichtet', zielCol:'destroy',
      brief:{text:'Intelligence has tracked Admiral Bosch\'s command frigate NTF Iceni to the Sirius jump node. Alpha and Beta will destroy her before she escapes Deneb.\n'+
                  'Her escorts and freighters will cover her.',
             ziele:['Destroy the cruisers', 'Destroy the freighters']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'fimyrmidon', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:3, spr:'fimyrmidon', side:'ally', label:'Beta'},
       // The Iceni: out of reach, ten seconds from the node.
       {id:'IC', c:'cr', n:1, spr:'coiceni', fac:'ntf', crossFrom:675, y:277, faceRight:true, toNode:'JN', crossSecs:10.5,
        noWarp:true, noFlee:true, noKill:true, engineProof:true, navProof:true, label:'NTF Iceni'},
       // The cruisers follow her, one behind the other.
       {id:'GL', c:'cr', n:1, spr:'ntfcrfenris', fac:'ntf', wait:true, faceRight:true, noFlee:true,
        crossSecs:80, y:150, label:'GTC Glorious'},
       {id:'IM', c:'cr', n:1, spr:'ntfcrleviathan', fac:'ntf', wait:true, faceRight:true, noFlee:true,
        crossSecs:80, y:390, label:'GTC Impervious'},
       // The Capricorn freighters, a container each (TC-TRI on the Triton, TC 2 on the Poseidon).
       {id:'FR1', c:'fr', n:1, spr:'frtriton', fac:'ntf', wait:true, warpIn:true, x:70, y:245,
        escape:0.12, escWarp:true, label:'GTFr Capricorn 1'},
       {id:'FR2', c:'fr', n:1, spr:'frposeidon', fac:'ntf', wait:true, warpIn:true, x:70, y:315,
        escape:0.12, escWarp:true, label:'GTFr Capricorn 2'},
       {id:'CT1', c:'fc', n:1, spr:'fctctri', fac:'ntf', wait:true, ride:'FR1', label:'TC-TRI'},
       {id:'CT2', c:'fc', n:1, spr:'fctc2', fac:'ntf', wait:true, ride:'FR2', label:'TC 2'},
       // The fighters: Aquarius with the Glorious, Scorpio with the Impervious,
       // Gemini with the first freighter, Leo when a third of Gemini is gone.
       {id:'AQ', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, warpIn:true, x:110, y:150, label:'Aquarius'},
       {id:'SC', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, warpIn:true, x:110, y:390, label:'Scorpio'},
       {id:'GE', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, warpIn:true, x:110, y:245, label:'Gemini'},
       {id:'LE', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, warpIn:true, x:110, y:315, label:'Leo'},
       // The Psamtik arrives when the cruisers are here; Delta launches from her.
       {id:'PS', c:'de', n:1, spr:'dehatshepsut', side:'ally', wait:true, warpIn:true, still:true, noKill:true,
        x:200, y:465, label:'GVD Psamtik'},
       {id:'DE', c:'fi', n:1, size:4, spr:'fitauret', side:'ally', wait:true, at:'PS', label:'Delta'}
     ], ev:[
       {t:'verlaesst', a:'IC', d:3, w:'einwarpen', a2:'GL'},
       {t:'verlaesst', a:'IC', d:9, w:'einwarpen', a2:'IM'},
       {t:'da', a:'GL', d:2, w:'einwarpen', a2:'AQ'},
       {t:'da', a:'IM', d:2, w:'einwarpen', a2:'SC'},
       {t:'da', a:'GL+IM', w:'einwarpen', a2:'PS'},
       {t:'da', a:'PS', d:3, w:'einwarpen', a2:'DE'},
       // The freighters ten seconds after the cruisers, with their cargo.
       {t:'da', a:'GL+IM', d:10, w:'einwarpen', a2:'FR1'},
       {t:'da', a:'GL+IM', d:10, w:'einwarpen', a2:'FR2'},
       {t:'da', a:'GL+IM', d:10, w:'einwarpen', a2:'CT1'},
       {t:'da', a:'GL+IM', d:10, w:'einwarpen', a2:'CT2'},
       {t:'da', a:'FR1', d:2, w:'einwarpen', a2:'GE'},
       {t:'anzahlUnter', a:'GE', b:3, w:'einwarpen', a2:'LE'},
       // The orders and their buttons, each when its ship is in the field.
       {t:'da', a:'FR1+FR2', w:'nebenziel', a2:'Destroy the freighters', kurz:'Freighters',
        zu:'FR1+FR2', soll:2, zaehl:'vernichtet', col:'destroy'},
       {t:'da', a:'AQ', w:'nebenziel', a2:'Destroy Aquarius', kurz:'Aquarius', zu:'AQ', col:'destroy'},
       {t:'da', a:'SC', w:'nebenziel', a2:'Destroy Scorpio', kurz:'Scorpio', zu:'SC', col:'destroy'},
       {t:'da', a:'GE', w:'nebenziel', a2:'Destroy Gemini', kurz:'Gemini', zu:'GE', col:'destroy'},
       {t:'da', a:'LE', w:'nebenziel', a2:'Destroy Leo', kurz:'Leo', zu:'LE', col:'destroy'},
       // Each order is judged on its own: none escapes - success, one - partial, both - failed.
       {t:'alleZerstoert', a:'GL+IM', w:'zielEnde', a2:'The cruisers'},
       {t:'alleZerstoert', a:'FR1+FR2', w:'nebenEnde', a2:'Destroy the freighters'},
       // The end: every cruiser and freighter destroyed or gone. Nothing more comes.
       {t:'alleZerstoert', a:'GL+IM+FR1+FR2', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'GL+IM+FR1+FR2', d:3, w:'abzug', a2:'', hold:true}
     ]},
  // The Price of Vigilance (extra mission, Silvio 13.12.2026): the GTC Vigilant
  // hunts NTF fighters near the Knossos portal, an Azazel (Rakshasa) comes
  // through and holds its fire on her alone until she falls. Then the Dahshor
  // jumps in. The mission ends with the Azazel.
  56:{name:'The Price of Vigilance', noCapAnswer:true, allyFleet:['fimyrmidon','bomedusa'], ship:'fimyrmidon', fac:'ntf', o:'clear', live:8, scene:'knossos',
      portal:true, portalIn:true, hunt:'VG',
      ziel:'Protect the Vigilant',
      zielKurz:'Vigilant', zielZu:'VG', zielCol:'protect',
      brief:{text:'The GTC Vigilant is pursuing a group of NTF fighters and requested assistance. Alpha will support her and destroy anything that poses a threat to her.\n'+
                  'This is a remote location, so further support will take time to arrive.',
             ziele:['Protect the Vigilant', 'Destroy the NTF fighters']}, u:[
       {id:'P1', c:'in', n:1, spr:'inknossos45deg', invuln:true, edge:0.5, y:275},
       {id:'A2', c:'fi', n:1, size:2, spr:'fimyrmidon', side:'ally', label:'Alpha'},
       {id:'VG', c:'cr', n:1, spr:'craeolus', side:'ally', x:600, y:270, still:true, stay:true, hurt:0.45,
        callsOk:true, label:'GTC Vigilant'},
       {id:'NF1', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', x:400, y:200, label:'NTF fighters 1'},
       {id:'NF2', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', x:430, y:350, label:'NTF fighters 2'},
       // The Azazel: through the portal, all her guns on the Vigilant.
       {id:'AZ', c:'cr', n:1, spr:'crrakshasa', fac:'shivan', wait:true, noFlee:true, viaPortal:true,
        beamFocus:'VG', fireOnly:true, hullMul:2, vyMul:0.35, cruiseMul:0.4, label:'Azazel'},
       // Her escort, then the supply: every squad through the portal.
       {id:'M1', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Shivan fighters'},
       {id:'M2', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Shivan fighters'},
       {id:'M3', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Shivan fighters'},
       {id:'M4', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Shivan fighters'},
       {id:'M5', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Shivan fighters'},
       {id:'M6', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Shivan fighters'},
       // The Dahshor after the Vigilant is lost; Delta launches from her.
       {id:'DA', c:'co', n:1, spr:'cosobek', side:'ally', wait:true, warpIn:true, still:true, stay:true,
        x:260, y:200, label:'GVCv Dahshor'},
       {id:'DE', c:'fi', n:1, size:4, spr:'fiserapis', side:'ally', wait:true, at:'DA', label:'Delta'}
     ], ev:[
       {t:'da', a:'NF1', w:'nebenziel', a2:'Destroy the NTF fighters', kurz:'NTF fighters',
        zu:'NF1+NF2', soll:6, zaehl:'abschuss', col:'destroy'},
       {t:'alleZerstoert', a:'NF1+NF2', w:'nebenEnde', a2:'Destroy the NTF fighters'},
       // The fighters gone: the Azazel and her escort.
       {t:'alleZerstoert', a:'NF1+NF2', d:3, w:'einwarpen', a2:'AZ'},
       {t:'alleZerstoert', a:'NF1+NF2', d:5, w:'einwarpen', a2:'M1'},
       {t:'alleZerstoert', a:'NF1+NF2', d:5, w:'einwarpen', a2:'M2'},
       {t:'da', a:'AZ', w:'nebenziel', a2:'Destroy the Azazel', kurz:'Azazel', zu:'AZ', col:'destroy'},
       {t:'da', a:'M1', w:'nebenziel', a2:'Destroy the Shivan fighters', kurz:'Shivan fighters', zu:'M1+M2+M3+M4+M5+M6', col:'destroy'},
       // Supply for as long as she lives: each squad comes when the one before is gone.
       {t:'vernichtet', a:'M1+M2', d:6, w:'einwarpen', a2:'M3'},
       {t:'vernichtet', a:'M3', d:6, w:'einwarpen', a2:'M4'},
       {t:'vernichtet', a:'M4', d:6, w:'einwarpen', a2:'M5'},
       {t:'vernichtet', a:'M5', d:6, w:'einwarpen', a2:'M6'},
       // The Vigilant falls: the Azazel is free to fire at anyone; the Dahshor arrives.
       {t:'vernichtet', a:'VG', w:'zielverfehlt', a2:'The Vigilant is lost'},
       {t:'vernichtet', a:'VG', w:'fokusAus', a2:'AZ'},
       {t:'vernichtet', a:'VG', w:'jagd', a2:'A2+DA'},
       {t:'vernichtet', a:'VG', d:4, w:'einwarpen', a2:'DA'},
       {t:'da', a:'DA', d:3, w:'einwarpen', a2:'DE'},
       // The end: the Azazel is destroyed. Nothing more comes.
       {t:'vernichtet', a:'AZ', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'AZ', d:3, w:'abzug', a2:'', hold:true}
     ]},
  // The Place of Chariots (SM1-02): a hidden NTF depot in the Deneb belt. The
  // freighters are destroyed and the containers scanned by the player; then
  // everything goes for the Boadicea, a fake asteroid built round the Iceni.
  // Pieces of the shell break away under fire in stages (no script decides the
  // outcome) and the Iceni lies free - and cannot be stopped.
  54:{name:'The Place of Chariots', noCapAnswer:true, allyFleet:['fimyrmidon','bomedusa'], ship:'fimyrmidon', fac:'ntf', o:'clear', live:8,
      ziel:'Scan the containers', zielKurz:'Scan containers', zielZu:'S1+S2+S3+S4+S5+S6+S7+S8',
      zielSoll:8, zielZaehl:'gescannt', zielCol:'none',
      brief:{text:'Command has located a hidden NTF depot in the Deneb asteroid belt. It is heavily fortified and we need to know what kind of cargo it is, so you have to scan it before freighters can dock and move it out.',
             ziele:['Scan the containers', 'Destroy the freighters', 'Destroy the sentry guns']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'fimyrmidon', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:3, spr:'fimyrmidon', side:'ally', label:'Beta'},
       // The Boadicea with the Iceni inside her.
       {id:'BO', c:'in', n:1, spr:'inastbase', fac:'ntf', x:680, y:275, still:true, noFlee:true, noWarp:true, label:'Boadicea'},
       {id:'IC', c:'ic', n:1, x:680, y:301, still:true, hidden:true, noDraw:true, big:0.6, invuln:true, noTarget:true, noKill:true, engineProof:true,
        navProof:true, fleeFree:true, label:'NTF Iceni'},
       // The cargo: eight containers stay, three go with the freighters.
       {id:'S1', c:'fc', n:1, spr:'fctc2',  scan:true, x:300, y:150},
       {id:'S2', c:'fc', n:1, spr:'fctc2',  scan:true, x:350, y:230},
       {id:'S3', c:'fc', n:1, spr:'fctc2',  scan:true, x:300, y:400},
       {id:'S4', c:'fc', n:1, spr:'fctac1', scan:true, x:420, y:130},
       {id:'S5', c:'fc', n:1, spr:'fctac1', scan:true, x:440, y:210},
       {id:'S6', c:'fc', n:1, spr:'fctac1', scan:true, x:440, y:340},
       {id:'S7', c:'fc', n:1, spr:'fctac1', scan:true, x:420, y:420},
       {id:'S8', c:'fc', n:1, spr:'fctac1', scan:true, x:360, y:320},
       {id:'T1', c:'fc', n:1, spr:'fctctri', scan:true, x:500, y:275},
       {id:'T2', c:'fc', n:1, spr:'fctc2',  scan:true, x:470, y:190},
       {id:'T3', c:'fc', n:1, spr:'fctc2',  scan:true, x:470, y:360},
       {id:'F1', c:'fr', n:1, spr:'frtriton',   fac:'ntf', warpIn:true, t:2, x:40, y:275, dockTo:'T1', escape:0.2, label:'GTFr Capricorn 1'},
       {id:'F2', c:'fr', n:1, spr:'frposeidon', fac:'ntf', warpIn:true, t:2, x:60, y:190, dockTo:'T2', escape:0.2, label:'GTFr Capricorn 2'},
       {id:'F3', c:'fr', n:1, spr:'frposeidon', fac:'ntf', warpIn:true, t:2, x:60, y:360, dockTo:'T3', escape:0.2, label:'GTFr Capricorn 3'},
       {id:'G1', c:'sg', n:1, spr:'sgalastor', fac:'ntf', x:440, y:130},
       {id:'G2', c:'sg', n:1, spr:'sgalastor', fac:'ntf', x:440, y:420},
       {id:'G3', c:'sg', n:1, spr:'sgalastor', fac:'ntf', x:540, y:225},
       {id:'G4', c:'sg', n:1, spr:'sgalastor', fac:'ntf', x:540, y:325},
       // The fighters: Cancer from the start, the rest one after the other.
       {id:'CA', c:'fi', n:1, size:2, spr:'fiherc', fac:'ntf', label:'Cancer'},
       {id:'AQ', c:'fi', n:1, size:2, spr:'filoki', fac:'ntf', wait:true, label:'Aquarius'},
       {id:'AR', c:'fi', n:1, size:2, spr:'filoki', fac:'ntf', wait:true, label:'Aries'},
       {id:'PI', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, label:'Pisces'},
       {id:'VI', c:'fi', n:1, size:3, spr:'filoki', fac:'ntf', wait:true, label:'Virgo'},
       {id:'DM', c:'bo', n:1, size:2, spr:'bomedusa', side:'ally', wait:true, warpIn:true, label:'Delta'}
     ], ev:[
       {t:'da', a:'F1', w:'nebenziel', a2:'Destroy Capricorn 1', kurz:'Capricorn 1', zu:'F1', col:'destroy'},
       {t:'da', a:'F2', w:'nebenziel', a2:'Destroy Capricorn 2', kurz:'Capricorn 2', zu:'F2', col:'destroy'},
       {t:'da', a:'F3', w:'nebenziel', a2:'Destroy Capricorn 3', kurz:'Capricorn 3', zu:'F3', col:'destroy'},
       {t:'da', a:'G1', w:'nebenziel', a2:'Destroy the sentry guns', kurz:'Sentry guns',
        zu:'G1+G2+G3+G4', soll:4, zaehl:'vernichtet', col:'destroy'},
       {t:'alleZerstoert', a:'G1+G2+G3+G4', w:'nebenEnde', a2:'Destroy the sentry guns'},
       // Fighters keep coming until the cargo is dealt with.
       {t:'vernichtet', a:'CA', d:8, w:'einwarpen', a2:'AQ', solange:[{t:'gemerkt', a:'trans'}]},
       {t:'vernichtet', a:'AQ', d:8, w:'einwarpen', a2:'AR', solange:[{t:'gemerkt', a:'trans'}]},
       {t:'vernichtet', a:'AR', d:8, w:'einwarpen', a2:'PI', solange:[{t:'gemerkt', a:'trans'}]},
       {t:'vernichtet', a:'PI', d:8, w:'einwarpen', a2:'VI', solange:[{t:'gemerkt', a:'trans'}]},
       // The cargo is settled when the stationary containers are scanned and each
       // carried one is scanned or gone.
       {t:'gescannt', a:'S1+S2+S3+S4+S5+S6+S7+S8', w:'merken', a2:'sOK'},
       {t:'gescannt', a:'T1', w:'merken', a2:'T1ok'}, {t:'alleZerstoert', a:'T1', w:'merken', a2:'T1ok'},
       {t:'gescannt', a:'T2', w:'merken', a2:'T2ok'}, {t:'alleZerstoert', a:'T2', w:'merken', a2:'T2ok'},
       {t:'gescannt', a:'T3', w:'merken', a2:'T3ok'}, {t:'alleZerstoert', a:'T3', w:'merken', a2:'T3ok'},
       {t:'gemerkt', a:'T1ok', wenn:{t:'gemerkt', a:'T2ok'}, w:'merken', a2:'tA'},
       {t:'gemerkt', a:'tA', wenn:{t:'gemerkt', a:'T3ok'}, w:'merken', a2:'tOK'},
       {t:'gemerkt', a:'sOK', wenn:{t:'gemerkt', a:'tOK'}, w:'merken', a2:'cOK'},
       {t:'alleZerstoert', a:'F1+F2+F3', wenn:{t:'gemerkt', a:'cOK'}, w:'merken', a2:'trans'},
       // The transition: no more fighters, the bombers come, the Boadicea gets a button.
       {t:'gemerkt', a:'trans', d:3, w:'einwarpen', a2:'DM'},
       {t:'gemerkt', a:'trans', w:'zielerfuellt', a2:'The cargo is known'},
       {t:'gemerkt', a:'trans', w:'nebenziel', a2:'Destroy the Boadicea', kurz:'Boadicea', zu:'BO', col:'destroy'},
       {t:'sek', a:0.5, w:'innenAus', a2:'BO'},
       // The shell breaks away at once under fire.
       {t:'rumpfUnter', a:'BO', b:25, w:'brocken', a2:'BO'},
       // At the last stage the Iceni is bare: she runs and jumps a few seconds later.
       {t:'rumpfUnter', a:'BO', b:25, w:'aufdecken', a2:'IC'},
       {t:'rumpfUnter', a:'BO', b:25, w:'nebenOk', a2:'Destroy the Boadicea', fuer:'Boadicea'},
       {t:'rumpfUnter', a:'BO', b:25, d:2, w:'fluchtUhr', a2:'IC:6'},
       {t:'verlaesst', a:'IC', w:'merken', a2:'icgone'},
       {t:'verlaesst', a:'IC', w:'nachschub', a2:'ende'},
       {t:'verlaesst', a:'IC', d:1, w:'zerstoeren', a2:'BO'},   // Silvio 13.12.2026: what is left of the station blows up
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S1'},
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S2'},
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S3'},
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S4'},
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S5'},
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S6'},
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S7'},
       {t:'verlaesst', a:'IC', d:2, w:'kulisse', a2:'S8'},
       {t:'verlaesst', a:'IC', d:10, w:'abzug', a2:'', hold:true}
     ]},

  // A Lion at the Door (SM1-04): the Shivan depot at the portal. Everything the
  // Shivans send comes out of the portal. Carthage and Dahshor arrive once the
  // first waves are down; then the late waves and the freighters.
  57:{name:'A Lion at the Door', noCapAnswer:true, allyFleet:['fimyrmidon','fihercmk2','bomedusa'], ship:'fihercmk2', fac:'ntf', o:'clear', live:8, scene:'knossos',
      portal:true, portalIn:true,
      ziel:'Neutralize all hostiles',
      zielKurz:'Hostiles', zielZu:'BH+VI+CA+LI+LE+AR+AQ+SC+GO+FA+FB+FC+FD', zielCol:'destroy',
      brief:{text:'The GTC Vigilant discovered an ancient structure in Gamma Draconis and was soon destroyed by Shivans emerging from this structure, which appears to be some kind of portal.\n'+
                  'We sent in the GVCv Dahshor and the GTD Carthage to secure the area, but the Shivans already established a presence here.',
             ziele:['Neutralize all hostiles', 'Protect Carthage', 'Protect Dahshor']}, u:[
       {id:'P1', c:'in', n:1, spr:'inknossos45deg', invuln:true, edge:0.5, y:275},
       {id:'A2', c:'fi', n:1, size:2, spr:'fihercmk2', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:3, spr:'fihercmk2', side:'ally', label:'Beta'},
       {id:'BH', c:'cr', n:1, spr:'crrakshasa', fac:'shivan', t:1, noFlee:true, viaPortal:true, label:'Behemoth'},
       {id:'VI', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', t:3, viaPortal:true, label:'Virgo'},
       {id:'CA', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Cancer'},
       {id:'LI', c:'fi', n:1, size:3, spr:'fiastaroth', fac:'shivan', wait:true, viaPortal:true, label:'Libra'},
       {id:'LE', c:'fi', n:1, size:3, spr:'fiastaroth', fac:'shivan', wait:true, viaPortal:true, label:'Leo'},
       {id:'AR', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, viaPortal:true, label:'Aries'},
       {id:'AQ', c:'fi', n:1, size:4, spr:'fiastaroth', fac:'shivan', wait:true, viaPortal:true, label:'Aquarius'},
       {id:'SC', c:'bo', n:1, size:3, spr:'boseraphim', fac:'shivan', wait:true, viaPortal:true, label:'Scorpio'},
       {id:'GO', c:'cr', n:1, spr:'crcain', fac:'shivan', wait:true, noFlee:true, viaPortal:true, label:'Goliath'},
       // The freighters, each with the cargo of the original.
       {id:'FA', c:'tr', n:1, spr:'trazrael', fac:'shivan', wait:true, warpIn:true, viaPortal:true, escape:0.12, escWarp:true, escLeft:true, pinY:210, label:'Semyaza'},
       {id:'FB', c:'fr', n:1, spr:'frmephisto', fac:'shivan', wait:true, warpIn:true, viaPortal:true, escape:0.12, escWarp:true, escLeft:true, pinY:260, label:'Maul'},
       {id:'FC', c:'fr', n:1, spr:'frasmodeus', fac:'shivan', wait:true, warpIn:true, viaPortal:true, escape:0.12, escWarp:true, escLeft:true, pinY:310, label:'Neqael'},
       {id:'FD', c:'fr', n:1, spr:'frdis', fac:'shivan', wait:true, warpIn:true, viaPortal:true, escape:0.12, escWarp:true, escLeft:true, pinY:355, label:'Baraqel'},
       {id:'KB0', c:'fc', n:1, spr:'fcsc5', fac:'shivan', wait:true, warpIn:true, ride:'FB', slot:0},
       {id:'KB1', c:'fc', n:1, spr:'fcsc5', fac:'shivan', wait:true, warpIn:true, ride:'FB', slot:1},
       {id:'KB2', c:'fc', n:1, spr:'fcsc5', fac:'shivan', wait:true, warpIn:true, ride:'FB', slot:2},
       {id:'KB3', c:'fc', n:1, spr:'fcsc5', fac:'shivan', wait:true, warpIn:true, ride:'FB', slot:3},
       {id:'KC0', c:'fc', n:1, spr:'fcsac2', fac:'shivan', wait:true, warpIn:true, ride:'FC', slot:0},
       {id:'KC1', c:'fc', n:1, spr:'fcsac2', fac:'shivan', wait:true, warpIn:true, ride:'FC', slot:1},
       {id:'KC2', c:'fc', n:1, spr:'fcsac2', fac:'shivan', wait:true, warpIn:true, ride:'FC', slot:2},
       {id:'KD0', c:'fc', n:1, spr:'fcsac3', fac:'shivan', wait:true, warpIn:true, ride:'FD', slot:0},
       // Ours: the Carthage and the Dahshor, with Delta and Epsilon.
       {id:'CT', c:'de', n:1, spr:'deorionright', side:'ally', wait:true, warpIn:true, still:true, stay:true,
        x:200, y:340, label:'GTD Carthage'},
       {id:'DA', c:'co', n:1, spr:'cosobek', side:'ally', still:true, stay:true,
        x:300, y:190, label:'GVCv Dahshor'},
       {id:'DE', c:'fi', n:1, size:3, spr:'fimyrmidon', side:'ally', wait:true, at:'CT', label:'Delta'},
       {id:'EP', c:'fi', n:1, size:3, spr:'fiserapis', side:'ally', label:'Epsilon'}
     ], ev:[
       {t:'da', a:'BH', w:'nebenziel', a2:'Destroy the Behemoth', kurz:'Behemoth', zu:'BH', col:'destroy'},
       {t:'da', a:'FA', w:'nebenziel', a2:'Destroy Semyaza', kurz:'Semyaza', zu:'FA', col:'destroy'},
       {t:'da', a:'FB', w:'nebenziel', a2:'Destroy Maul', kurz:'Maul', zu:'FB', col:'destroy'},
       {t:'da', a:'FC', w:'nebenziel', a2:'Destroy Neqael', kurz:'Neqael', zu:'FC', col:'destroy'},
       {t:'da', a:'FD', w:'nebenziel', a2:'Destroy Baraqel', kurz:'Baraqel', zu:'FD', col:'destroy'},
       // Cancer once Virgo is mostly gone, or at the latest after a while.
       {t:'anzahlUnter', a:'VI', b:2, w:'einwarpen', a2:'CA'},
       // Libra and Leo after the Behemoth, Virgo and Cancer.
       {t:'vernichtet', a:'BH+VI+CA', d:4, w:'einwarpen', a2:'LI'},
       {t:'vernichtet', a:'BH+VI+CA', d:8, w:'einwarpen', a2:'LE'},
       // The Carthage once Libra and Leo are down; the Dahshor is there from the start.
       {t:'vernichtet', a:'LI+LE', d:3, w:'einwarpen', a2:'CT'},
       {t:'da', a:'CT', d:3, w:'einwarpen', a2:'DE'},
       {t:'da', a:'CT', w:'nebenziel', a2:'Protect Carthage', kurz:'Carthage', zu:'CT', col:'protect'},
       {t:'da', a:'DA', w:'nebenziel', a2:'Protect Dahshor', kurz:'Dahshor', zu:'DA', col:'protect'},
       {t:'vernichtet', a:'CT', w:'nebenFail', a2:'Protect Carthage', fuer:'Carthage'},
       {t:'vernichtet', a:'DA', w:'nebenFail', a2:'Protect Dahshor', fuer:'Dahshor'},
       // The late waves and the freighters.
       {t:'da', a:'CT', d:10, w:'einwarpen', a2:'AR'},
       {t:'vernichtet', a:'AR', d:5, w:'einwarpen', a2:'AQ'},
       {t:'da', a:'CT', d:14, w:'einwarpen', a2:'FA'},
       {t:'da', a:'CT', d:17, w:'einwarpen', a2:'FB'},
       {t:'da', a:'CT', d:20, w:'einwarpen', a2:'FC'},
       {t:'da', a:'CT', d:23, w:'einwarpen', a2:'FD'},
       {t:'da', a:'FB', w:'einwarpen', a2:'KB0'},
       {t:'da', a:'FB', w:'einwarpen', a2:'KB1'},
       {t:'da', a:'FB', w:'einwarpen', a2:'KB2'},
       {t:'da', a:'FB', w:'einwarpen', a2:'KB3'},
       {t:'da', a:'FC', w:'einwarpen', a2:'KC0'},
       {t:'da', a:'FC', w:'einwarpen', a2:'KC1'},
       {t:'da', a:'FC', w:'einwarpen', a2:'KC2'},
       {t:'da', a:'FD', w:'einwarpen', a2:'KD0'},
       {t:'vernichtet', a:'AQ', d:4, w:'einwarpen', a2:'SC'},
       {t:'vernichtet', a:'SC', d:6, w:'einwarpen', a2:'GO'},
       // The end: every hostile destroyed or gone. Nothing more comes.
       {t:'alleZerstoert', a:'BH+VI+CA+LI+LE+AR+AQ+SC+GO+FA+FB+FC+FD', w:'nebenOk', a2:'Protect Carthage', fuer:'Carthage'},
       {t:'alleZerstoert', a:'BH+VI+CA+LI+LE+AR+AQ+SC+GO+FA+FB+FC+FD', w:'nebenOk', a2:'Protect Dahshor', fuer:'Dahshor'},
       {t:'alleZerstoert', a:'BH+VI+CA+LI+LE+AR+AQ+SC+GO+FA+FB+FC+FD', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'BH+VI+CA+LI+LE+AR+AQ+SC+GO+FA+FB+FC+FD', d:3, w:'abzug', a2:'', hold:true}
     ]},
  // Mystery of the Trinity (SM1-05): the NTC Trinity and the NTT Discovery lie
  // in the nebula behind the portal. Near the Trinity the Shivans come through
  // in wave after wave, fighters first and then bombers, until both are lost.
  // Not winnable (as in the original).
  58:{name:'Mystery of the Trinity', noCapAnswer:true, allyFleet:['fimyrmidon','fihercmk2','bomedusa'], ship:'fihercmk2', fac:'ntf', o:'clear', live:16, mod:'nebula',
      nodes:[{id:'JN', x:20, y:275, label:'Jump Node'}], hunt:'TR+DI',
      ziel:'Patrol the nebula', zielKurz:'Patrol Nebula', zielZu:'TR', zielCol:'none',
      brief:{text:'We send you through the knossos portal to scout the area. Fight off any Shivan encounters and report back what you found.',
             ziele:['Patrol the nebula', 'Protect the Trinity', 'Protect the Discovery']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'fihercmk2', side:'ally', label:'Alpha'},
       {id:'ZE', c:'fi', n:1, size:3, spr:'fihercmk2', side:'ally', label:'Zeta'},
       {id:'KA', c:'fi', n:1, size:3, spr:'fihercmk2', side:'ally', label:'Kappa'},
       {id:'IO', c:'fi', n:1, size:3, spr:'fihercmk2', side:'ally', label:'Iota'},
       {id:'TR', c:'cr', n:1, spr:'ntfcrfenris', side:'ally', x:560, y:250, still:true, stay:true, hurt:0.2, label:'NTC Trinity'},
       {id:'DI', c:'tr', n:1, spr:'trelysium', side:'ally', x:556, y:268, still:true, stay:true, hurt:0.5, label:'NTT Discovery'},
       {id:'W1', c:'fi', n:1, size:4, spr:'fimanticore', fac:'shivan', wait:true, warpIn:true, x:470, y:170, label:'Wave 1'},
       {id:'W2', c:'fi', n:1, size:4, spr:'fimanticore', fac:'shivan', wait:true, warpIn:true, x:650, y:350, label:'Wave 2'},
       {id:'W3', c:'fi', n:1, size:4, spr:'fidragon', fac:'shivan', wait:true, warpIn:true, x:480, y:340, label:'Wave 3'},
       {id:'W4', c:'bo', n:1, size:5, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:640, y:180, label:'Wave 4'},
       {id:'W5', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:560, y:400, label:'Wave 5'},
       {id:'W6', c:'bo', n:1, size:5, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:560, y:130, label:'Wave 6'},
       {id:'W7', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:470, y:170, label:'Wave 7'},
       {id:'W8', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:650, y:350, label:'Wave 8'},
       {id:'W9', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:480, y:340, label:'Wave 9'},
       {id:'WA', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:640, y:180, label:'Wave 10'},
       {id:'WB', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:560, y:400, label:'Wave 11'},
       {id:'WC', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:560, y:130, label:'Wave 12'},
       {id:'WD', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:470, y:170, label:'Wave 13'},
       {id:'WE', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:650, y:350, label:'Wave 14'},
       {id:'WF', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:480, y:340, label:'Wave 15'},
       {id:'WG', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:640, y:180, label:'Wave 16'},
       {id:'WH', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:560, y:400, label:'Wave 17'},
       {id:'WI', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:560, y:130, label:'Wave 18'},
       {id:'WJ', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:470, y:170, label:'Wave 19'},
       {id:'WK', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:650, y:350, label:'Wave 20'},
       {id:'WL', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:480, y:340, label:'Wave 21'},
       {id:'WM', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:640, y:180, label:'Wave 22'},
       {id:'WN', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:560, y:400, label:'Wave 23'},
       {id:'WO', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:560, y:130, label:'Wave 24'},
       {id:'WP', c:'bo', n:1, size:6, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:470, y:170, label:'Wave 25'}
     ], ev:[
       // The Trinity found: the patrol is done and the two ships get their orders.
       {t:'nahe', a:'TR', w:'zielerfuellt', a2:'Trinity found'},
       {t:'nahe', a:'TR', w:'nebenziel', a2:'Protect the Trinity', kurz:'Trinity', zu:'TR', col:'protect'},
       {t:'nahe', a:'TR', w:'nebenziel', a2:'Protect the Discovery', kurz:'Discovery', zu:'DI', col:'protect'},
       {t:'vernichtet', a:'TR', w:'nebenFail', a2:'Protect the Trinity', fuer:'Trinity'},
       {t:'vernichtet', a:'DI', w:'nebenFail', a2:'Protect the Discovery', fuer:'Discovery'},
       // Wave after wave until both are lost.
       {t:'nahe', a:'TR', d:2, w:'einwarpen', a2:'W1'},
       {t:'da', a:'W1', d:6, w:'einwarpen', a2:'W2'},
       {t:'da', a:'W2', d:6, w:'einwarpen', a2:'W3'},
       {t:'da', a:'W3', d:6, w:'einwarpen', a2:'W4'},
       {t:'da', a:'W4', d:6, w:'einwarpen', a2:'W5'},
       {t:'da', a:'W5', d:6, w:'einwarpen', a2:'W6'},
       {t:'da', a:'W6', d:6, w:'einwarpen', a2:'W7'},
       {t:'da', a:'W7', d:6, w:'einwarpen', a2:'W8'},
       {t:'da', a:'W8', d:6, w:'einwarpen', a2:'W9'},
       {t:'da', a:'W9', d:6, w:'einwarpen', a2:'WA'},
       {t:'da', a:'WA', d:6, w:'einwarpen', a2:'WB'},
       {t:'da', a:'WB', d:6, w:'einwarpen', a2:'WC'},
       {t:'da', a:'WC', d:6, w:'einwarpen', a2:'WD'},
       {t:'da', a:'WD', d:6, w:'einwarpen', a2:'WE'},
       {t:'da', a:'WE', d:6, w:'einwarpen', a2:'WF'},
       {t:'da', a:'WF', d:6, w:'einwarpen', a2:'WG'},
       {t:'da', a:'WG', d:6, w:'einwarpen', a2:'WH'},
       {t:'da', a:'WH', d:6, w:'einwarpen', a2:'WI'},
       {t:'da', a:'WI', d:6, w:'einwarpen', a2:'WJ'},
       {t:'da', a:'WJ', d:6, w:'einwarpen', a2:'WK'},
       {t:'da', a:'WK', d:6, w:'einwarpen', a2:'WL'},
       {t:'da', a:'WL', d:6, w:'einwarpen', a2:'WM'},
       {t:'da', a:'WM', d:6, w:'einwarpen', a2:'WN'},
       {t:'da', a:'WN', d:6, w:'einwarpen', a2:'WO'},
       {t:'da', a:'WO', d:6, w:'einwarpen', a2:'WP'},
       // The end: both lost. Nothing more comes.
       {t:'alleZerstoert', a:'TR+DI', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'TR+DI', d:3, w:'abzug', a2:'', hold:true}
     ]},
  // ── FS2 ROUND 1 END

  // ── FS2 ROUND 2 (M61-M66) ──────────────────────────────────────────
  // The Great Hunt (fs2/SM1-06). The corvettes Lysander and Actium hunt two
  // Shivan cruisers in the nebula. When the Iblis is nearly down a Ravana
  // jumps in and burns the Lysander; the Actium turns away and jumps. Nothing
  // is blown up by script: the Ravana's beams are held on the Lysander and
  // she is too strong to stop (Silvio, 14.12.2026).
  59:{name:'The Great Hunt', noCapAnswer:true, allyFleet:['fihercmk2','bomedusa'], ship:'fihercmk2', fac:'ntf', o:'clear', live:10, mod:'nebula',
      hunt:'LY+AC',
      ziel:'Protect Actium and Lysander',
      zielKurz:'Corvettes', zielZu:'LY+AC', zielSoll:2, zielZaehl:'heil', zielCol:'protect',
      brief:{text:'The GTCv Lysander and GTCv Actium have crossed the subspace portal into the nebula to hunt two Shivan cruisers. Alpha will provide fighter cover.\n'+
                  'Eliminate all hostile fighters and bombers first and then assist the corvettes against the cruisers. If either corvette is lost you will withdraw immediately.',
             ziele:['Protect Actium and Lysander', 'Destroy Asuras', 'Destroy the Shivan fighters']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'fihercmk2', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:3, spr:'fihercmk2', side:'ally', label:'Beta'},
       {id:'LY', mark:'protect', c:'co', n:1, spr:'codeimos', side:'ally', x:250, y:215, still:true, noWarp:true, stay:true, label:'GTCv Lysander'},
       {id:'AC', mark:'protect', c:'co', n:1, spr:'codeimos', side:'ally', x:250, y:335, still:true, noWarp:true, stay:true, label:'GTCv Actium'},
       // The first cruiser lies in the gas, her fighters round her.
       {id:'AS', mark:'destroy', c:'cr', n:1, spr:'crlilith', fac:'shivan', x:470, y:275, still:true, noWarp:true, noFlee:true, label:'Asuras'},
       {id:'VI', c:'fi', n:1, size:3, spr:'fibasilisk', fac:'shivan', x:400, y:190, label:'Virgo'},
       {id:'LI', c:'fi', n:1, size:3, spr:'fiastaroth', fac:'shivan', x:400, y:360, label:'Libra'},
       {id:'PI', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', x:520, y:230, label:'Pisces'},
       {id:'TA', c:'fi', n:1, size:3, spr:'fiastaroth', fac:'shivan', x:520, y:330, label:'Taurus'},
       // Once the Asuras is down.
       {id:'GE', c:'fi', n:1, size:2, spr:'fiastaroth', fac:'shivan', wait:true, warpIn:true, x:560, y:200, label:'Gemini'},
       {id:'SC', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, warpIn:true, x:560, y:350, label:'Scorpio'},
       // The second cruiser, her bombers and a last fighter wing.
       {id:'IB', mark:'destroy', c:'cr', n:1, spr:'crrakshasa', fac:'shivan', wait:true, x:560, y:275, still:true, noFlee:true, label:'Iblis'},
       {id:'AQ', c:'bo', n:1, size:2, spr:'boseraphim', fac:'shivan', wait:true, warpIn:true, x:600, y:200, label:'Aquarius'},
       {id:'CN', c:'fi', n:1, size:3, spr:'fimara', fac:'shivan', wait:true, warpIn:true, x:600, y:350, label:'Cancer'},
       // The Ravana: her guns are for the Lysander alone, nothing stops her.
       {id:'RA', c:'de', n:1, spr:'deravana', fac:'shivan', wait:true, x:650, y:275, still:true, noFlee:true, noKill:true,
        hullMul:8, beamMul:4, beamFocus:'LY', fireOnly:true, label:'Ravana'}
     ], ev:[
       {t:'da', a:'AS', w:'nebenziel', a2:'Destroy Asuras', kurz:'Asuras', zu:'AS', col:'destroy'},
       {t:'da', a:'VI', w:'nebenziel', a2:'Destroy Virgo', kurz:'Virgo', zu:'VI', col:'destroy'},
       {t:'da', a:'LI', w:'nebenziel', a2:'Destroy Libra', kurz:'Libra', zu:'LI', col:'destroy'},
       {t:'da', a:'PI', w:'nebenziel', a2:'Destroy Pisces', kurz:'Pisces', zu:'PI', col:'destroy'},
       {t:'da', a:'TA', w:'nebenziel', a2:'Destroy Taurus', kurz:'Taurus', zu:'TA', col:'destroy'},
       {t:'da', a:'GE', w:'nebenziel', a2:'Destroy Gemini', kurz:'Gemini', zu:'GE', col:'destroy'},
       {t:'da', a:'SC', w:'nebenziel', a2:'Destroy Scorpio', kurz:'Scorpio', zu:'SC', col:'destroy'},
       {t:'da', a:'IB', w:'nebenziel', a2:'Destroy Iblis', kurz:'Iblis', zu:'IB', col:'destroy'},
       {t:'da', a:'AQ', w:'nebenziel', a2:'Destroy Aquarius', kurz:'Aquarius', zu:'AQ', col:'destroy'},
       {t:'da', a:'CN', w:'nebenziel', a2:'Destroy Cancer', kurz:'Cancer', zu:'CN', col:'destroy'},
       // The Asuras falls: two more wings.
       {t:'vernichtet', a:'AS', d:6, w:'einwarpen', a2:'GE'},
       {t:'vernichtet', a:'AS', d:6, w:'einwarpen', a2:'SC'},
       // Cruiser, fighters and Libra gone: the corvettes press on and the Iblis comes.
       {t:'alleZerstoert', a:'AS+VI+LI', d:6, w:'einwarpen', a2:'IB'},
       {t:'alleZerstoert', a:'AS+VI+LI', d:9, w:'einwarpen', a2:'AQ'},
       {t:'alleZerstoert', a:'GE', wenn:{t:'da', a:'IB'}, w:'einwarpen', a2:'CN'},
       {t:'da', a:'IB', d:2, wenn:{t:'alleZerstoert', a:'GE'}, solange:{t:'da', a:'CN'}, w:'einwarpen', a2:'CN'},
       // The Ravana comes when the Iblis is nearly down - or down.
       {t:'rumpfUnter', a:'IB', b:30, w:'einwarpen', a2:'RA'},
       {t:'vernichtet', a:'IB', solange:{t:'da', a:'RA'}, w:'einwarpen', a2:'RA'},
       // The Lysander is lost: the Ravana is free, the Actium turns away.
       {t:'vernichtet', a:'LY', w:'fokusAus', a2:'RA'},
       {t:'da', a:'RA', wenn:{t:'vernichtet', a:'LY'}, w:'fokusAus', a2:'RA'},
       {t:'vernichtet', a:'LY', wenn:{t:'da', a:'RA'}, d:3, w:'raus', a2:'AC'},
       {t:'da', a:'RA', d:3, wenn:{t:'vernichtet', a:'LY'}, w:'raus', a2:'AC'},
       // The end: the Actium is away or both are lost. Nothing more comes.
       {t:'verlaesst', a:'AC', w:'zielEnde', a2:'The corvettes', einmal:true},
       {t:'verlaesst', a:'AC', w:'nachschub', a2:'ende'},
       {t:'verlaesst', a:'AC', d:3, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'LY+AC', w:'zielEnde', a2:'The corvettes', einmal:true},
       {t:'alleZerstoert', a:'LY+AC', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'LY+AC', d:3, w:'abzug', a2:'', hold:true}
     ]},

  // Painting Madness (new, Silvio 14.12.2026). The GTD
  // Delacroix and the GTC Champion jump in with the player. The Ravana is too
  // strong: her beams are held on the Delacroix first and the Champion next.
  // When the Delacroix is down the damaged Khenmu and Heisenberg come and
  // pull back at 40 and 50 percent of their hull; the mission ends when both
  // have gone. A Lilith and a Rakshasa follow the Ravana in when she is hurt.
  60:{name:'Painting Madness', noCapAnswer:true, allyFleet:['fihercmk2','bomedusa'], ship:'fihercmk2', fac:'ntf', o:'clear', live:12, mod:'nebula',
      ziel:'Protect Delacroix', zielKurz:'Delacroix', zielZu:'DE', zielCol:'protect',
      brief:{text:'Alpha wing is sortied to destroy the Shivan destroyer Ravana. The GTD Delacroix and the GTC Champion will support the attack. Additional support is on its way.',
             ziele:['Protect Delacroix', 'Protect Champion', 'Destroy Ravana']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'fihercmk2', side:'ally', label:'Alpha'},
       {id:'BE', c:'bo', n:1, size:4, spr:'bomedusa', side:'ally', label:'Beta'},
       {id:'DE', mark:'protect', c:'de', n:1, spr:'deorionright', side:'ally', warpIn:true, x:230, y:200, still:true, stay:true, label:'GTD Delacroix'},
       {id:'CH', mark:'protect', c:'cr', n:1, spr:'crleviathan', side:'ally', warpIn:true, x:240, y:360, still:true, stay:true, label:'GTC Champion'},
       {id:'RV', mark:'destroy', c:'de', n:1, spr:'deravana', fac:'shivan', x:560, y:280, still:true, noWarp:true, noFlee:true,
        hullMul:15, beamMul:3, beamFocus:'DE', fireOnly:true, subMul:60, label:'Ravana'},
       // Her escort: two fighter wings and a bomber wing.
       {id:'BA', c:'fi', n:1, size:3, spr:'fibasilisk', fac:'shivan', x:450, y:180, label:'Virgo'},
       {id:'AS', c:'fi', n:1, size:3, spr:'fiastaroth', fac:'shivan', x:450, y:380, label:'Libra'},
       {id:'NA', c:'bo', n:1, size:3, spr:'bonahema', fac:'shivan', x:480, y:280, label:'Aquarius'},
       // More of them keep coming while the Ravana lives, a wave when the one before is down (Silvio, 14.12.2026: the player had nothing to do).
       {id:'F1', c:'fi', n:1, size:4, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:470, y:200, label:'Wave 1'},
       {id:'N1', c:'bo', n:1, size:3, spr:'bonahema', fac:'shivan', wait:true, warpIn:true, x:480, y:340, label:'Wave 2'},
       {id:'F2', c:'fi', n:1, size:4, spr:'fimara', fac:'shivan', wait:true, warpIn:true, x:470, y:260, label:'Wave 3'},
       {id:'N2', c:'bo', n:1, size:4, spr:'bonephilim', fac:'shivan', wait:true, warpIn:true, x:480, y:310, label:'Wave 4'},
       {id:'F3', c:'fi', n:1, size:4, spr:'fimanticore', fac:'shivan', wait:true, warpIn:true, x:470, y:230, label:'Wave 5'},
       {id:'N3', c:'bo', n:1, size:4, spr:'bonahema', fac:'shivan', wait:true, warpIn:true, x:480, y:290, label:'Wave 6'},
       {id:'F4', c:'fi', n:1, size:4, spr:'fiastaroth', fac:'shivan', wait:true, warpIn:true, x:470, y:330, label:'Wave 7'},
       {id:'N4', c:'bo', n:1, size:4, spr:'bonephilim', fac:'shivan', wait:true, warpIn:true, x:480, y:220, label:'Wave 8'},
       // The damaged ships that follow.
       {id:'KH', mark:'protect', c:'co', n:1, spr:'cosobek', side:'ally', wait:true, warpIn:true, hurt:0.85, x:250, y:260, still:true, stay:true, label:'GVCv Khenmu'},
       {id:'HE', mark:'protect', c:'cr', n:1, spr:'crleviathan', side:'ally', wait:true, warpIn:true, hurt:0.8, x:230, y:330, still:true, stay:true, label:'GTC Heisenberg'},
       // The two cruisers that come when the Ravana is hurt.
       {id:'PZ', mark:'destroy', c:'cr', n:1, spr:'crlilith', fac:'shivan', wait:true, x:520, y:200, still:true, noFlee:true, label:'Pazuzu'},
       {id:'MM', mark:'destroy', c:'cr', n:1, spr:'crrakshasa', fac:'shivan', wait:true, x:520, y:360, still:true, noFlee:true, label:'Mammon'}
     ], ev:[
       {t:'da', a:'CH', w:'nebenziel', a2:'Protect Champion', kurz:'Champion', zu:'CH', col:'protect'},
       {t:'da', a:'RV', w:'nebenziel', a2:'Destroy Ravana', kurz:'Ravana', zu:'RV', col:'destroy'},
       {t:'da', a:'BA', w:'nebenziel', a2:'Destroy Virgo', kurz:'Virgo', zu:'BA', col:'destroy'},
       {t:'da', a:'AS', w:'nebenziel', a2:'Destroy Libra', kurz:'Libra', zu:'AS', col:'destroy'},
       {t:'da', a:'NA', w:'nebenziel', a2:'Destroy Aquarius', kurz:'Aquarius', zu:'NA', col:'destroy'},
       {t:'da', a:'PZ', w:'nebenziel', a2:'Destroy Pazuzu', kurz:'Pazuzu', zu:'PZ', col:'destroy'},
       {t:'da', a:'MM', w:'nebenziel', a2:'Destroy Mammon', kurz:'Mammon', zu:'MM', col:'destroy'},
       {t:'vernichtet', a:'DE', w:'zielverfehlt', a2:'The Delacroix is lost'},
       {t:'vernichtet', a:'CH', w:'nebenFail', a2:'Protect Champion', fuer:'Champion'},
       // Both lost: the Ravana is free for the ships that come.
       // The Delacroix first, then the Champion, then anyone.
       {t:'vernichtet', a:'DE', w:'fokus', a2:'RV:CH'},
       {t:'alleZerstoert', a:'DE+CH', w:'fokusAus', a2:'RV'},
       // The Delacroix is down: the other two jump in.
       {t:'vernichtet', a:'DE', d:3, w:'einwarpen', a2:'KH'},
       {t:'vernichtet', a:'DE', d:7, w:'einwarpen', a2:'HE'},
       {t:'alleZerstoert', a:'BA+AS+NA', d:3, w:'einwarpen', a2:'F1'},
       {t:'alleZerstoert', a:'F1', d:3, w:'einwarpen', a2:'N1'},
       {t:'alleZerstoert', a:'N1', d:3, w:'einwarpen', a2:'F2'},
       {t:'alleZerstoert', a:'F2', d:3, w:'einwarpen', a2:'N2'},
       {t:'alleZerstoert', a:'N2', d:3, w:'einwarpen', a2:'F3'},
       {t:'alleZerstoert', a:'F3', d:3, w:'einwarpen', a2:'N3'},
       {t:'alleZerstoert', a:'N3', d:3, w:'einwarpen', a2:'F4'},
       {t:'alleZerstoert', a:'F4', d:3, w:'einwarpen', a2:'N4'},
       // They pull back before they are lost.
       {t:'rumpfUnter', a:'KH', b:40, w:'raus', a2:'KH'},
       {t:'rumpfUnter', a:'HE', b:50, w:'raus', a2:'HE'},
       // The Ravana is hurt: the cruisers jump in.
       {t:'rumpfUnter', a:'RV', b:75, w:'einwarpen', a2:'PZ'},
       {t:'rumpfUnter', a:'RV', b:60, w:'einwarpen', a2:'MM'},
       // The end: Khenmu and Heisenberg have both gone. Nothing more comes.
       // The Champion is lost as well (the Ravana's guns are on her next).
       {t:'anzahlUnter', a:'KH+HE', b:1, wenn:{t:'vernichtet', a:'CH'}, w:'nachschub', a2:'ende'},
       {t:'anzahlUnter', a:'KH+HE', b:1, wenn:{t:'vernichtet', a:'CH'}, d:4, w:'abzug', a2:'', hold:true},
       {t:'vernichtet', a:'CH', wenn:{t:'anzahlUnter', a:'KH+HE', b:1}, w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'CH', wenn:{t:'anzahlUnter', a:'KH+HE', b:1}, d:4, w:'abzug', a2:'', hold:true}
     ]},

  // Slaying Ravana (fs2/SM1-07). Alpha flies the Boanerges with Cyclops
  // torpedoes. The Ravana is hit by waves of allied ships that come one after
  // the other, each when the one before is lost. The player must get close or
  // her flak catches the torpedoes. Silvio, 14.12.2026: her subsystems can be
  // destroyed here, the weapons first.
  61:{name:'Slaying Ravana', noCapAnswer:true, allyFleet:['fihercmk2','bomedusa'], ship:'boboanerges', sec:'cyclops', fac:'ntf', o:'clear', live:12, mod:'nebula',
      ziel:'Destroy Ravana',
      zielKurz:'Ravana', zielZu:'RV', zielCol:'destroy',
      brief:{text:'The allied attack against the Shivan destroyer Ravana has stalled. Alpha will fly the GTB Boanerges with Cyclops torpedoes. Get close to the target or its flak will intercept your torpedoes. Destroy the Ravana to secure the jump node between the nebula and Gamma Draconis.',
             ziele:['Destroy Ravana', 'Weapon Subsystem', 'Navigation Subsystem']}, u:[
       {id:'A2', c:'bo', n:1, size:3, spr:'boboanerges', side:'ally', label:'Alpha'},
       {id:'EP', c:'fi', n:1, size:3, spr:'fiserapis', side:'ally', hurt:0.68, label:'Epsilon'},
       {id:'KH', c:'co', n:1, spr:'cosobek', side:'ally', x:230, y:230, still:true, noWarp:true, stay:true, hurt:0.63, label:'GVCv Khenmu'},
       {id:'RV', mark:'destroy', c:'de', n:1, spr:'deravana', fac:'shivan', x:580, y:280, still:true, noWarp:true, noFlee:true, hurt:0.96, hullMul:2.5, beamMul:2, label:'Ravana'},
       {id:'VG', c:'fi', n:1, size:4, spr:'fimara', fac:'shivan', x:470, y:190, label:'Virgo'},
       {id:'TA', c:'fi', n:1, size:2, spr:'fibasilisk', fac:'shivan', x:470, y:370, label:'Taurus'},
       {id:'CA', c:'fi', n:1, size:3, spr:'fimanticore', fac:'shivan', wait:true, warpIn:true, x:520, y:220, label:'Cancer'},
       {id:'LB', c:'fi', n:1, size:2, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:520, y:340, label:'Libra'},
       {id:'LE', c:'fi', n:1, size:2, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:540, y:260, label:'Leo'},
       {id:'GE', c:'fi', n:1, size:2, spr:'fimara', fac:'shivan', wait:true, warpIn:true, x:540, y:300, label:'Gemini'},
       {id:'SC', c:'fi', n:1, size:4, spr:'fimanticore', fac:'shivan', wait:true, warpIn:true, x:560, y:180, label:'Scorpio'},
       {id:'AQ', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:560, y:380, label:'Aquarius'},
       {id:'SG', c:'fi', n:1, size:1, spr:'fibasilisk', fac:'shivan', wait:true, warpIn:true, x:560, y:240, label:'Sagittarius'},
       // The allied ships that come one after another.
       {id:'HE', c:'cr', n:1, spr:'crleviathan', side:'ally', wait:true, warpIn:true, hurt:0.45, x:230, y:330, still:true, stay:true, label:'GTC Heisenberg'},
       {id:'YA', c:'co', n:1, spr:'codeimos', side:'ally', wait:true, warpIn:true, x:230, y:180, still:true, stay:true, label:'GTCv Yakiba'},
       {id:'SO', c:'cr', n:1, spr:'crmentu', side:'ally', wait:true, warpIn:true, x:230, y:380, still:true, stay:true, label:'GVC Somtus'}
     ], ev:[
       {t:'da', a:'RV', w:'nebenziel', a2:'Weapon subsystem', kurz:'Weapons', zu:'RV', sub:'weapons', col:'disable'},
       {t:'da', a:'RV', w:'nebenziel', a2:'Navigation subsystem', kurz:'Navigation', zu:'RV', sub:'navigation', col:'disable'},
       {t:'da', a:'VG', w:'nebenziel', a2:'Destroy Virgo', kurz:'Virgo', zu:'VG', col:'destroy'},
       {t:'da', a:'TA', w:'nebenziel', a2:'Destroy Taurus', kurz:'Taurus', zu:'TA', col:'destroy'},
       {t:'da', a:'CA', w:'nebenziel', a2:'Destroy Cancer', kurz:'Cancer', zu:'CA', col:'destroy'},
       {t:'da', a:'LB', w:'nebenziel', a2:'Destroy Libra', kurz:'Libra', zu:'LB', col:'destroy'},
       {t:'da', a:'LE', w:'nebenziel', a2:'Destroy Leo', kurz:'Leo', zu:'LE', col:'destroy'},
       {t:'da', a:'GE', w:'nebenziel', a2:'Destroy Gemini', kurz:'Gemini', zu:'GE', col:'destroy'},
       {t:'da', a:'SC', w:'nebenziel', a2:'Destroy Scorpio', kurz:'Scorpio', zu:'SC', col:'destroy'},
       {t:'da', a:'AQ', w:'nebenziel', a2:'Destroy Aquarius', kurz:'Aquarius', zu:'AQ', col:'destroy'},
       {t:'da', a:'SG', w:'nebenziel', a2:'Destroy Sagittarius', kurz:'Sagittarius', zu:'SG', col:'destroy'},
       // Fighter waves, each when two thirds of the one before are down.
       {t:'anzahlUnter', a:'VG', b:2, w:'einwarpen', a2:'CA'},
       {t:'alleZerstoert', a:'CA', d:3, w:'einwarpen', a2:'LB'},
       {t:'alleZerstoert', a:'LB', d:3, w:'einwarpen', a2:'LE'},
       {t:'alleZerstoert', a:'LE', d:3, w:'einwarpen', a2:'GE'},
       {t:'alleZerstoert', a:'LE', d:10, w:'einwarpen', a2:'SC'},
       {t:'rumpfUnter', a:'RV', b:70, wenn:{t:'alleZerstoert', a:'TA'}, w:'einwarpen', a2:'AQ'},
       {t:'rumpfUnter', a:'RV', b:40, w:'einwarpen', a2:'SG'},
       // The allied ships, each when the one before is lost.
       {t:'vernichtet', a:'KH', d:6, w:'einwarpen', a2:'HE'},
       {t:'vernichtet', a:'KH', d:18, w:'einwarpen', a2:'YA'},
       {t:'vernichtet', a:'YA', d:10, w:'einwarpen', a2:'SO'},
       // The end: the Ravana is down. Nothing more comes.
       {t:'vernichtet', a:'RV', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'RV', d:5, w:'abzug', a2:'', hold:true}
     ]},

  // The Sixth Wonder (fs2/SM1-08). The rebels besiege the Enif station. The
  // Cato beams her, fighters and bombers come in waves, each when the one
  // before is down. When the last wave falls the Colossus jumps in. The two
  // transports are not docked to the station (her model has no dock data): they
  // lie beside her and jump away by themselves.
  62:{name:'The Sixth Wonder', noCapAnswer:true, allyFleet:['fiperseus','bomedusa'], ship:'fiperseus', fac:'ntf', o:'clear', live:12, hunt:'EN',
      ziel:'Protect Enif Station',
      zielKurz:'Enif Station', zielZu:'EN', zielCol:'protect',
      brief:{text:'Enif Station is under attack by rebel forces. The civilian evacuation is under way. Defend the station with Alpha and destroy the fighters and warships besieging it. Intercept all bomber warheads before they reach the base. Allied reinforcements will arrive as soon as resources allow.',
             ziele:['Protect Enif Station', 'Protect Transports']}, u:[
       {id:'A2', c:'fi', n:1, size:2, spr:'fiperseus', side:'ally', label:'Alpha'},
       {id:'BE', c:'fi', n:1, size:3, spr:'fiperseus', side:'ally', label:'Beta'},
       {id:'EP', c:'fi', n:1, size:1, spr:'fiserapis', side:'ally', label:'Epsilon'},
       {id:'EN', mark:'protect', c:'in', n:1, spr:'inarcadia', ally:'ter_enif', side:'ally', hurt:0.82, x:200, y:275, still:true, noWarp:true},
       {id:'MA', mark:'protect', c:'tr', n:1, spr:'trelysium', side:'ally', x:250, y:195, still:true, noWarp:true, label:'GTT Mannheim'},
       {id:'CY', mark:'protect', c:'fr', n:1, spr:'frtriton', side:'ally', x:250, y:355, still:true, noWarp:true, label:'GTFr Calypso'},
       // The besiegers.
       {id:'CT', mark:'destroy', c:'cr', n:1, spr:'ntfcrleviathan', fac:'ntf', x:470, y:235, still:true, noWarp:true, noFlee:true,
        beamFocus:'EN', fireOnly:true, label:'NTC Cato'},
       {id:'PI', c:'fi', n:1, size:5, spr:'fiherc', fac:'ntf', hurt:0.56, x:420, y:200, label:'Pisces'},
       {id:'LE', c:'bo', n:1, size:5, spr:'bozeus', fac:'ntf', wait:true, warpIn:true, x:520, y:200, label:'Leo'},
       {id:'VI', c:'bo', n:1, size:5, spr:'bozeus', fac:'ntf', wait:true, warpIn:true, x:520, y:340, label:'Virgo'},
       {id:'AR', c:'bo', n:1, size:5, spr:'bozeus', fac:'ntf', wait:true, warpIn:true, x:540, y:260, label:'Aries'},
       {id:'TA', c:'fi', n:1, size:7, spr:'filoki', fac:'ntf', wait:true, warpIn:true, x:540, y:300, label:'Taurus'},
       {id:'GE', c:'bo', n:1, size:5, spr:'bozeus', fac:'ntf', wait:true, warpIn:true, x:520, y:240, label:'Gemini'},
       {id:'HW', mark:'destroy', c:'co', n:1, spr:'ntfcodeimos', fac:'ntf', wait:true, hurt:0.63, x:480, y:320, still:true, noFlee:true, label:'NTCv Hawkwood'},
       {id:'CQ', mark:'destroy', c:'cr', n:1, spr:'ntfcrleviathan', fac:'ntf', wait:true, x:500, y:200, still:true, noFlee:true, label:'NTC Conquest'},
       {id:'DL', mark:'destroy', c:'co', n:1, spr:'ntfcodeimos', fac:'ntf', wait:true, x:500, y:350, still:true, noFlee:true, label:'NTCv Dauntless'},
       // The Colossus when the last wave is down; the pods when the station is nearly gone.
       {id:'CO', c:'de', n:1, spr:'sdcolossus', ally:'colossus_story', side:'ally', wait:true, warpIn:true, label:'GTVA Colossus'},
       {id:'PD', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, t:0,  from:'EN', cross:2.9, x:200, y:275, hp:2, label:'Escape pod'},
       {id:'PD', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, t:3,  from:'EN', cross:2.9, x:200, y:275, hp:2, label:'Escape pod'},
       {id:'PD', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, t:6,  from:'EN', cross:2.9, x:200, y:275, hp:2, label:'Escape pod'},
       {id:'PD', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, t:9,  from:'EN', cross:2.9, x:200, y:275, hp:2, label:'Escape pod'},
       {id:'PD', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, t:12, from:'EN', cross:2.9, x:200, y:275, hp:2, label:'Escape pod'},
       {id:'PD', c:'ep', n:1, spr:'ephermes', side:'ally', wait:true, t:15, from:'EN', cross:2.9, x:200, y:275, hp:2, label:'Escape pod'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Protect Transports', kurz:'Transports', zu:'MA+CY', soll:2, zaehl:'heil', col:'protect'},
       {t:'da', a:'CT', w:'nebenziel', a2:'Destroy Cato', kurz:'Cato', zu:'CT', col:'destroy'},
       {t:'da', a:'PI', w:'nebenziel', a2:'Destroy Pisces', kurz:'Pisces', zu:'PI', col:'destroy'},
       {t:'da', a:'LE', w:'nebenziel', a2:'Destroy Leo', kurz:'Leo', zu:'LE', col:'destroy'},
       {t:'da', a:'VI', w:'nebenziel', a2:'Destroy Virgo', kurz:'Virgo', zu:'VI', col:'destroy'},
       {t:'da', a:'AR', w:'nebenziel', a2:'Destroy Aries', kurz:'Aries', zu:'AR', col:'destroy'},
       {t:'da', a:'TA', w:'nebenziel', a2:'Destroy Taurus', kurz:'Taurus', zu:'TA', col:'destroy'},
       {t:'da', a:'GE', w:'nebenziel', a2:'Destroy Gemini', kurz:'Gemini', zu:'GE', col:'destroy'},
       {t:'da', a:'HW', w:'nebenziel', a2:'Destroy Hawkwood', kurz:'Hawkwood', zu:'HW', col:'destroy'},
       {t:'da', a:'CQ', w:'nebenziel', a2:'Destroy Conquest', kurz:'Conquest', zu:'CQ', col:'destroy'},
       {t:'da', a:'DL', w:'nebenziel', a2:'Destroy Dauntless', kurz:'Dauntless', zu:'DL', col:'destroy'},
       // The transports go on their own.
       {t:'sek', a:30, w:'raus', a2:'CY'},
       {t:'sek', a:60, w:'raus', a2:'MA'},
       // The waves, each when the one before is down - and only while the Colossus is not here.
       {t:'alleZerstoert', a:'PI', d:10, solange:{t:'da', a:'CO'}, w:'einwarpen', a2:'LE'},
       {t:'alleZerstoert', a:'LE', d:30, solange:{t:'da', a:'CO'}, w:'einwarpen', a2:'VI'},
       {t:'alleZerstoert', a:'VI', d:15, w:'einwarpen', a2:'AR'},
       {t:'alleZerstoert', a:'AR', d:8, w:'einwarpen', a2:'TA'},
       {t:'alleZerstoert', a:'TA', d:10, w:'einwarpen', a2:'GE'},
       // The Cato falls: the Hawkwood. The Hawkwood falls before the Colossus
       // is here: the Conquest and the Dauntless.
       {t:'vernichtet', a:'CT', d:10, w:'einwarpen', a2:'HW'},
       {t:'vernichtet', a:'HW', solange:{t:'da', a:'CO'}, w:'einwarpen', a2:'CQ'},
       {t:'vernichtet', a:'HW', solange:{t:'da', a:'CO'}, w:'einwarpen', a2:'DL'},
       // The Colossus comes while the rebel cruisers are still there (Silvio, 14.12.2026): 8 s after the Conquest, or with the last wave if the Hawkwood still lives - if the station still stands.
       {t:'da', a:'CQ', d:8, w:'einwarpen', a2:'CO'},
       {t:'da', a:'TA', d:3, solange:{t:'vernichtet', a:'HW'}, w:'einwarpen', a2:'CO'},
       // The station nearly gone and no Colossus yet: the pods.
       {t:'rumpfUnter', a:'EN', b:20, solange:{t:'da', a:'CO'}, w:'einwarpen', a2:'PD'},
       // The end. The station is lost: the cruisers are not stopped.
       {t:'vernichtet', a:'EN', w:'zielverfehlt', a2:'Enif Station is lost'},
       {t:'vernichtet', a:'EN', w:'nachschub', a2:'ende'},
       {t:'vernichtet', a:'EN', d:8, w:'abzug', a2:'', hold:true},
       // Or the Colossus is here and every rebel cruiser that came is down.
       {t:'alleZerstoert', a:'CT+HW', wenn:{t:'da', a:'CO'}, solange:{t:'da', a:'CQ'}, w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'CT+HW', d:3, wenn:{t:'da', a:'CO'}, solange:{t:'da', a:'CQ'}, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'CT+HW+CQ+DL', wenn:{t:'da', a:'CO'}, w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'CT+HW+CQ+DL', d:3, wenn:{t:'da', a:'CO'}, w:'abzug', a2:'', hold:true}
     ]},

  // Into the Maelstrom (fs2/SM1-09). A supply convoy crosses the asteroid field
  // to the Capella node. Eleven sentry guns lie in the field and wake when
  // somebody comes close; shooting one brings fighters and bombers. The
  // Maelstrom shows up and beams the convoy. The convoy ships jump in the node
  // (their model has no dock data, so no haulers); the Colossus comes in at the
  // top when the last of them is through, and the mission ends five seconds later.
  63:{name:'Into the Maelstrom', noCapAnswer:true, allyFleet:['fiperseus','bomedusa'], ship:'fiperseus', fac:'ntf', o:'clear', live:12,
      nodes:[{id:'CP', x:770, y:275, label:'Capella Node'}], hunt:'PA+AV+JO',
      ziel:'Protect the convoy',
      zielKurz:'Convoy', zielZu:'PA+AV+JO', zielSoll:3, zielZaehl:'heil', zielCol:'protect',
      brief:{text:'A supply convoy must cross the asteroid field to the Capella jump node where the GTVA Colossus will meet it. Rebel forces are active in the area. Escort the Parracombe, Avila and Jooyun.',
             ziele:['Protect the convoy', 'Destroy the sentry guns', 'Destroy enemy fighters', 'Destroy enemy bombers']}, u:[
       {id:'R1', c:'ast', n:40, spread:1},
       {id:'A2', c:'fi', n:1, size:3, spr:'fiperseus', side:'ally', label:'Alpha'},
       // The convoy, left to right.
       {id:'PA', mark:'protect', c:'fr', n:1, spr:'frtriton', side:'ally', faceRight:true, x:60, y:225, cross:0.12, toNode:'CP', hullMul:0.4, label:'GTFr Parracombe'},
       {id:'PK', c:'fc', n:1, spr:'fctctri', side:'ally', ride:'PA', label:'TC-TRI'},
       {id:'AV', mark:'protect', c:'fr', n:1, spr:'gmzephyrus', side:'ally', faceRight:true, x:40, y:275, cross:0.12, toNode:'CP', hullMul:0.4, label:'GTG Avila'},
       {id:'JO', mark:'protect', c:'fr', n:1, spr:'gmanuket', side:'ally', faceRight:true, x:60, y:325, cross:0.12, toNode:'CP', hullMul:0.4, label:'GVG Jooyun'},
       {id:'KA', c:'fi', n:1, size:4, spr:'fiserapis', side:'ally', label:'Kappa'},
       // The sentry guns, asleep until somebody comes close.
       {id:'S1', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:230, y:180},
       {id:'S2', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:250, y:380},
       {id:'S3', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:300, y:270},
       {id:'S4', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:340, y:200},
       {id:'S5', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:360, y:350},
       {id:'S6', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:400, y:290},
       {id:'S7', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:450, y:170},
       {id:'S8', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:470, y:380},
       {id:'S9', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:520, y:260},
       {id:'S14', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:600, y:200},
       {id:'S17', mark:'destroy', c:'sg', n:1, spr:'sgalastor', fac:'ntf', hidden:true, x:620, y:340},
       // The rebel waves: each comes with a gun that falls.
       {id:'CA', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', x:380, y:230, label:'Capricorn'},
       {id:'PI', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:420, y:200, label:'Pisces'},
       {id:'LI', c:'bo', n:1, size:3, spr:'bomedusa', fac:'ntf', wait:true, warpIn:true, x:420, y:340, label:'Libra'},
       {id:'GE', c:'bo', n:1, size:3, spr:'bomedusa', fac:'ntf', wait:true, warpIn:true, x:520, y:200, label:'Gemini'},
       {id:'AQ', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:520, y:340, label:'Aquarius'},
       {id:'CN', c:'bo', n:1, size:3, spr:'bomedusa', fac:'ntf', wait:true, warpIn:true, x:600, y:260, label:'Cancer'},
       {id:'AI', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', wait:true, warpIn:true, x:620, y:300, label:'Aries'},
       {id:'MS', mark:'destroy', c:'cr', n:1, spr:'ntfcrfenris', fac:'ntf', wait:true, warpIn:true, x:750, y:185, noFlee:true, beamFocus:'PA>AV>JO', fireOnly:true, hullMul:3, beamMul:7, label:'NTC Maelstrom'},
       // Parapet and Theta come with her.
       {id:'PP', c:'co', n:1, spr:'codeimos', side:'ally', wait:true, warpIn:true, x:740, y:215, still:true, stay:true, label:'GTCv Parapet'},
       {id:'TH', c:'fi', n:1, size:3, spr:'fiperseus', side:'ally', wait:true, y:240, label:'Theta'},
       {id:'CO', c:'de', n:1, spr:'sdcolossus', ally:'colossus_story', side:'ally', wait:true, warpIn:true, label:'GTVA Colossus'}
     ], ev:[
       {t:'sek', a:1, w:'nebenziel', a2:'Destroy all sentry guns', kurz:'Sentry guns', zu:'S1+S2+S3+S4+S5+S6+S7+S8+S9+S14+S17', soll:11, zaehl:'vernichtet', col:'destroy'},
       {t:'da', a:'CA', w:'nebenziel', a2:'Destroy Capricorn', kurz:'Capricorn', zu:'CA', col:'destroy'},
       {t:'da', a:'PI', w:'nebenziel', a2:'Destroy Pisces', kurz:'Pisces', zu:'PI', col:'destroy'},
       {t:'da', a:'LI', w:'nebenziel', a2:'Destroy Libra', kurz:'Libra', zu:'LI', col:'destroy'},
       {t:'da', a:'GE', w:'nebenziel', a2:'Destroy Gemini', kurz:'Gemini', zu:'GE', col:'destroy'},
       {t:'da', a:'AQ', w:'nebenziel', a2:'Destroy Aquarius', kurz:'Aquarius', zu:'AQ', col:'destroy'},
       {t:'da', a:'CN', w:'nebenziel', a2:'Destroy Cancer', kurz:'Cancer', zu:'CN', col:'destroy'},
       {t:'da', a:'AI', w:'nebenziel', a2:'Destroy Aries', kurz:'Aries', zu:'AI', col:'destroy'},
       {t:'da', a:'MS', w:'nebenziel', a2:'Destroy Maelstrom', kurz:'Maelstrom', zu:'MS', col:'destroy'},
       // The guns wake when somebody comes close.
       {t:'allyNahe', a:'S1', b:70, w:'aufdecken', a2:'S1'}, {t:'allyNahe', a:'S2', b:70, w:'aufdecken', a2:'S2'},
       {t:'allyNahe', a:'S3', b:70, w:'aufdecken', a2:'S3'}, {t:'allyNahe', a:'S4', b:70, w:'aufdecken', a2:'S4'},
       {t:'allyNahe', a:'S5', b:70, w:'aufdecken', a2:'S5'}, {t:'allyNahe', a:'S6', b:70, w:'aufdecken', a2:'S6'},
       {t:'allyNahe', a:'S7', b:70, w:'aufdecken', a2:'S7'}, {t:'allyNahe', a:'S8', b:70, w:'aufdecken', a2:'S8'},
       {t:'allyNahe', a:'S9', b:70, w:'aufdecken', a2:'S9'}, {t:'allyNahe', a:'S14', b:70, w:'aufdecken', a2:'S14'},
       {t:'allyNahe', a:'S17', b:70, w:'aufdecken', a2:'S17'},
       // A gun that falls calls a wave.
       {t:'anzahlUnter', a:'S1+S2+S3+S4+S5+S6', b:6, w:'einwarpen', a2:'PI'},
       {t:'anzahlUnter', a:'S1+S2+S3+S4+S5+S6', b:6, d:4, w:'einwarpen', a2:'LI'},
       {t:'anzahlUnter', a:'S7+S8+S9', b:3, w:'einwarpen', a2:'GE'},
       {t:'anzahlUnter', a:'S7+S8+S9', b:3, d:4, w:'einwarpen', a2:'AQ'},
       {t:'anzahlUnter', a:'S14+S17', b:2, w:'einwarpen', a2:'CN'},
       {t:'anzahlUnter', a:'S14+S17', b:2, d:4, w:'einwarpen', a2:'AI'},
       // The Maelstrom comes when somebody gets close to the far guns; the beams are for the convoy.
       {t:'allyNahe', a:'S9', b:110, w:'einwarpen', a2:'MS'},
       {t:'da', a:'MS', w:'einwarpen', a2:'PP'},
       {t:'da', a:'MS', d:3, w:'einwarpen', a2:'TH'},
       // The Colossus when the convoy is through (or what is left of it).
       {t:'verlaesst', a:'PA+AV+JO', d:2, w:'einwarpen', a2:'CO'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'zielEnde', a2:'The convoy', einmal:true},
       // The end: five seconds after the Colossus is in, or the convoy is lost.
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S1'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S2'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S3'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S4'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S5'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S6'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S7'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S8'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S9'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S14'},
       {t:'da', a:'CO', d:5, w:'kulisse', a2:'S17'},
       {t:'da', a:'CO', d:5, w:'zielEnde', a2:'The convoy', einmal:true},
       {t:'da', a:'CO', d:5, w:'nachschub', a2:'ende'},
       {t:'da', a:'CO', d:8, w:'abzug', a2:'', hold:true},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S1'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S2'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S3'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S4'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S5'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S6'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S7'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S8'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S9'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S14'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'kulisse', a2:'S17'},
       {t:'alleZerstoert', a:'PA+AV+JO', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'PA+AV+JO', d:5, w:'abzug', a2:'', hold:true}
     ]},

  // Feint! Parry! Riposte! (fs2/SM1-10). A feint to lure the rebel destroyer
  // Repulse into a trap. Two rebel cruisers lie behind a fighter screen. The
  // Rampart and the bombers hold off the cruisers until the screen is down and
  // leave them again at the bottom of their hull; when both are low the
  // Repulse jumps in, then the Colossus, and the Repulse rams her. Without
  // engines she cannot (Silvio, 14.12.2026).
  64:{name:'Feint! Parry! Riposte!', noCapAnswer:true, allyFleet:['fiperseus','bomedusa'], ship:'fiperseus', fac:'ntf', o:'clear', live:14,
      hunt:'RM',
      ziel:'Destroy fighter escort',
      zielKurz:'Fighter escort', zielZu:'CP+SC+GM', zielSoll:12, zielZaehl:'abschuss', zielCol:'destroy',
      brief:{text:'The Alliance will take the Colossus on the offensive. We will lure Rear Admiral Koth into a trap by attacking two rebel cruisers and their fighter escort. Destroy the escort first so the Rampart and our bombers can strike. Do not destroy the cruisers before the Repulse arrives.',
             ziele:['Destroy fighter escort', 'Defend the Rampart', 'Destroy Koth\'s battle group']}, u:[
       {id:'A2', c:'fi', n:1, size:3, spr:'fiperseus', side:'ally', label:'Alpha'},
       {id:'RM', mark:'protect', c:'cr', n:1, spr:'crleviathan', side:'ally', x:200, y:275, still:true, noWarp:true, stay:true, label:'GTC Rampart'},
       {id:'EP', c:'fi', n:1, size:3, spr:'fiperseus', side:'ally', wait:true, warpIn:true, label:'Epsilon'},
       {id:'ZE', c:'bo', n:1, size:2, spr:'bomedusa', side:'ally', wait:true, warpIn:true, label:'Zeta'},
       {id:'IO', c:'bo', n:1, size:2, spr:'bomedusa', side:'ally', wait:true, warpIn:true, label:'Iota'},
       // The cruisers hold their fire until somebody hits them; ours leave them alone until the screen is down.
       {id:'MA', mark:'destroy', c:'cr', n:1, spr:'ntfcrfenris', fac:'ntf', x:500, y:200, still:true, noWarp:true, noFlee:true, noFire:true, spare:true, label:'NTC Majestic'},
       {id:'RE', mark:'destroy', c:'cr', n:1, spr:'ntfcrfenris', fac:'ntf', x:500, y:350, still:true, noWarp:true, noFlee:true, noFire:true, spare:true, label:'NTC Refute'},
       {id:'CP', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', x:430, y:200, label:'Capricorn'},
       {id:'SC', c:'fi', n:1, size:6, spr:'fiherc', fac:'ntf', x:450, y:275, label:'Scorpio'},
       {id:'GM', c:'fi', n:1, size:3, spr:'fiherc', fac:'ntf', x:430, y:350, label:'Gemini'},
       // The trap.
       {id:'RP', mark:'destroy', c:'de', n:1, spr:'ntfdeorion', fac:'ntf', wait:true, x:600, y:450, still:true, noFlee:true, label:'NTD Repulse'},
       {id:'AI', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, warpIn:true, x:560, y:250, label:'Aries'},
       {id:'LB', c:'fi', n:1, size:4, spr:'filoki', fac:'ntf', wait:true, warpIn:true, x:560, y:300, label:'Libra'},
       {id:'CO', c:'de', n:1, spr:'sdcolossus', ally:'colossus_story', side:'ally', wait:true, warpIn:true, label:'GTVA Colossus'}
     ], ev:[
       {t:'da', a:'RM', w:'nebenziel', a2:'Defend the Rampart', kurz:'Rampart', zu:'RM', col:'protect'},
       {t:'da', a:'MA', w:'nebenziel', a2:'Destroy Majestic', kurz:'Majestic', zu:'MA', col:'destroy'},
       {t:'da', a:'RE', w:'nebenziel', a2:'Destroy Refute', kurz:'Refute', zu:'RE', col:'destroy'},
       {t:'da', a:'CP', w:'nebenziel', a2:'Destroy Capricorn', kurz:'Capricorn', zu:'CP', col:'destroy'},
       {t:'da', a:'SC', w:'nebenziel', a2:'Destroy Scorpio', kurz:'Scorpio', zu:'SC', col:'destroy'},
       {t:'da', a:'GM', w:'nebenziel', a2:'Destroy Gemini', kurz:'Gemini', zu:'GM', col:'destroy'},
       {t:'da', a:'RP', w:'nebenziel', a2:'Destroy Repulse', kurz:'Repulse', zu:'RP', col:'destroy'},
       {t:'da', a:'CO', w:'nebenziel', a2:'Repulse engines', kurz:'Repulse engines', zu:'RP', sub:'engines', col:'disable'},
       {t:'da', a:'AI', w:'nebenziel', a2:'Destroy Aries', kurz:'Aries', zu:'AI', col:'destroy'},
       {t:'da', a:'LB', w:'nebenziel', a2:'Destroy Libra', kurz:'Libra', zu:'LB', col:'destroy'},
       // The cruisers fire once they are hit.
       {t:'beschossen', a:'MA', w:'feuerFrei', a2:'MA'},
       {t:'beschossen', a:'MA', w:'feuerFrei', a2:'RE'},
       {t:'beschossen', a:'RE', w:'feuerFrei', a2:'RE'},
       {t:'beschossen', a:'RE', w:'feuerFrei', a2:'MA'},
       // Epsilon: Alpha's wingmen are down, or Libra is here.
       {t:'anzahlUnter', a:'A2', b:1, w:'einwarpen', a2:'EP'},
       {t:'da', a:'LB', w:'einwarpen', a2:'EP'},
       // The screen is down: the bombers come and the cruisers are free to hit.
       {t:'alleZerstoert', a:'CP+SC+GM', w:'freigeben', a2:'MA'},
       {t:'alleZerstoert', a:'CP+SC+GM', w:'freigeben', a2:'RE'},
       {t:'alleZerstoert', a:'CP+SC+GM', d:2, w:'einwarpen', a2:'ZE'},
       {t:'alleZerstoert', a:'CP+SC+GM', d:4, w:'einwarpen', a2:'IO'},
       // At the bottom of their hull our ships leave them alone.
       {t:'rumpfUnter', a:'MA', b:28, w:'schonen', a2:'MA'},
       {t:'rumpfUnter', a:'RE', b:28, w:'schonen', a2:'RE'},
       // Both low: the Repulse jumps in. (Or one is gone.)
       {t:'rumpfUnter', a:'MA', b:30, wenn:{t:'rumpfUnter', a:'RE', b:30}, w:'einwarpen', a2:'RP'},
       {t:'vernichtet', a:'MA', solange:{t:'da', a:'RP'}, w:'einwarpen', a2:'RP'},
       {t:'vernichtet', a:'RE', solange:{t:'da', a:'RP'}, w:'einwarpen', a2:'RP'},
       {t:'da', a:'RP', d:22, w:'einwarpen', a2:'AI'},
       {t:'alleZerstoert', a:'AI', d:12, w:'einwarpen', a2:'LB'},
       // Fifteen seconds later the Colossus; the Repulse goes for her.
       {t:'da', a:'RP', d:15, w:'einwarpen', a2:'CO'},
       {t:'da', a:'CO', d:3, w:'rammen', a2:'RP:1.0'},
       // The end: Majestic Refute and Repulse are down. Nothing more comes.
       {t:'alleZerstoert', a:'MA+RE+RP', w:'nachschub', a2:'ende'},
       {t:'alleZerstoert', a:'MA+RE+RP', d:4, w:'abzug', a2:'', hold:true}
     ]},

  // ── FS2 ROUND 2 END

  // ── SHIVAN CYCLE (67-) ─────────────────────────────────────────
  // ── BLOCK B: THE LUCIFER (67-75) ─────────────────────────────
  65:{name:'The Gas Miners', fac:'shivan', o:'clear', live:5, mod:'nebula', giveSec:'tag',
      ziel:'DESTROY THE GAS MINERS', u:[
       // Rahu miners are hard to grind down with guns. TAG them and the
       // Orion's beams find them in the gas. The Deimos is there to rearm.
       // A miner goes up with a very big blast - keep clear.
       // v188: as in M62, the Orion keeps the hull she had (x1.2).
       {id:'A1', c:'de', n:1, spr:'deorionright', side:'ally', x:130, y:250, still:true,
        guard:true, callsOk:true, hp:1.2},
       {id:'A2', c:'co', n:1, spr:'codeimos', side:'ally', x:230, y:440, still:true, callsOk:true},
       {id:'G1', c:'fr', n:1, spr:'gmrahu', x:520, y:150, still:true, hp:3},
       {id:'G2', c:'fr', n:1, spr:'gmrahu', x:650, y:260, still:true, hp:3},
       {id:'G3', c:'fr', n:1, spr:'gmrahu', x:540, y:380, still:true, hp:3},
       {id:'G4', c:'fr', n:1, spr:'gmrahu', x:700, y:440, still:true, hp:3},
       {id:'E1', c:'fi', n:2},
       {id:'B1', c:'bo', n:1, wait:true},
       {id:'B2', c:'bo', n:1, wait:true}
     ], ev:[
       {t:'sek', a:3,  w:'meldung', a2:'tag the miners - the orion beams what is tagged'},
       {t:'sek', a:6,  w:'nachschub', a2:'an'},
       {t:'sek', a:20, w:'einwarpen', a2:'B1'},
       {t:'sek', a:45, w:'einwarpen', a2:'B2'},
       {t:'vernichtet', a:'G1+G2+G3+G4', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'G1+G2+G3+G4', w:'zielerfuellt', a2:'GAS MINERS DESTROYED'},
       {t:'vernichtet', a:'A1', w:'zielverfehlt', a2:'GTD ORION LOST'}
     ]},

  66:{name:'Radio Silence', fac:'shivan', o:'clear', live:5, mod:'nebula', ssBombs:true, hunt:'C1',
      ziel:'PROTECT THE SETEKH', u:[
       // The Setekh jams the Shivans: no reinforcements while she lives.
       // They answer with subspace bombs, out of vortices far from her.
       {id:'C1', c:'cr', n:1, spr:'casetekh', side:'ally', x:200, y:260, still:true,
        guard:true, callsOk:true},
       {id:'A1', c:'cr', n:1, spr:'crfenris', side:'ally', x:110, y:410, still:true, callsOk:true},
       // What is here stays here; there is no more of it while she jams.
       // Far over on the right: in the gas their gunners cannot see her
       // from there, and the bombs are the threat to her.
       {id:'K1', c:'cr', n:1, spr:'crcain',   x:690, y:150, still:true, noFlee:true},
       {id:'K2', c:'cr', n:1, spr:'crlilith', x:700, y:390, still:true, noFlee:true},
       {id:'M1', c:'co', n:1, spr:'comoloch', x:730, y:270, still:true, noFlee:true},
       // v185: 4+2 -> 3+1. Shivan bombers now carry 410 shield; while the
       // patrol stands, the subspace bombs keep falling on the Setekh.
       {id:'E1', c:'fi', n:3},
       {id:'B1', c:'bo', n:1}
     ], ev:[
       {t:'sek', a:3, w:'meldung', a2:'the setekh is jamming them - no reinforcements'},
       // Only bites if she is lost: then the Shivans call for help again.
       {t:'sek', a:3, w:'nachschub', a2:'an'},
       {t:'alleZerstoert', a:'K1+K2+M1+E1+B1', w:'zielerfuellt', a2:'THE PATROL IS DOWN', lostMax:0},
       {t:'alleZerstoert', a:'K1+K2+M1+E1+B1', w:'nachschub', a2:'aus', lostMax:0},
       {t:'alleZerstoert', a:'K1+K2+M1+E1+B1', w:'abzug', a2:'', lostMax:0},
       {t:'vernichtet', a:'C1', w:'zielverfehlt', a2:'GTA SETEKH LOST'},
       {t:'vernichtet', a:'C1', w:'meldung', a2:'jamming is down - shivan reinforcements inbound'}
     ]},

  67:{name:'The Shadow', fac:'shivan', o:'clear', live:5, mod:'nebula', hunt:'A1', fs1:true,
      ziel:'COVER THE HECATE UNTIL SHE JUMPS', u:[
       // The Lucifer comes out of the gas. Her shield makes her untouchable;
       // the Hecate charges her jump drive while the Lucifer's fighters and
       // bombers go for her.
       // She fires (Silvio): her gunners see what comes within 460 points
       // in the gas, so the Hecate holds back at the far edge.
       // And her beams find the Hecate in the gas (Silvio, v171).
       {id:'L1', c:'sd', n:1, spr:'sdlucifer', invuln:true, gasBeams:true, y:250},
       {id:'A1', c:'de', n:1, spr:'dehecate', side:'ally', x:100, y:260, still:true,
        guard:true, callsOk:true},
       {id:'E1', c:'fi', n:2},
       {id:'B1', c:'bo', n:1, wait:true},
       {id:'B2', c:'bo', n:2, wait:true}
     ], ev:[
       {t:'sek', a:1,  w:'timer', a2:'80|HECATE JUMP DRIVE'},
       {t:'sek', a:2,  w:'meldung', a2:'the lucifer - her shield cannot be broken'},
       {t:'sek', a:5,  w:'nachschub', a2:'an'},
       {t:'sek', a:15, w:'einwarpen', a2:'B1'},
       {t:'sek', a:30, w:'mehr', a2:'1'},
       {t:'sek', a:45, w:'einwarpen', a2:'B2'},
       {t:'sek', a:55, w:'mehr', a2:'1'},
       {t:'zeit', a:0, w:'zielerfuellt', a2:'THE HECATE JUMPED OUT', lostMax:0},
       {t:'zeit', a:0, w:'raus', a2:'A1', lostMax:0},
       {t:'zeit', a:0, w:'abzug', a2:'', lostMax:0},
       {t:'zeit', a:0, w:'timerStopp', a2:''},
       {t:'vernichtet', a:'A1', w:'zielverfehlt', a2:'GTD HECATE LOST'},
       {t:'vernichtet', a:'A1', w:'timerStopp', a2:''},
       {t:'vernichtet', a:'A1', w:'abzug', a2:''}
     ]},

  68:{name:'The Iceni', fac:'shivan', o:'clear', live:5, mod:'nebula', hunt:'I1',
      ziel:'PROTECT THE ICENI UNTIL HER CREW IS OFF', u:[
       // As in FS2: a Shivan transport pulls away from the Iceni as we
       // arrive, and the Shivans turn on her. She holds until our transport
       // has docked and taken her crew off; after that she is theirs.
       {id:'I1', c:'co', n:1, spr:'coiceni', side:'ally', x:430, y:270, still:true,
        noKill:true, callsOk:true, noWarp:true},
       // Untouchable (Silvio): she gets away, that is the story.
       {id:'X1', c:'fr', n:1, spr:'trazrael', x:500, y:215, escape:0.45, escWarp:true, escDelay:5,
        invuln:true},
       {id:'T1', c:'tr', n:1, spr:'trelysium', side:'ally', x:-40, y:330,
        dockTo:'I1', dockHold:8, wait:true},
       {id:'T2', c:'tr', n:1, spr:'trelysium', side:'ally', x:-40, y:200,
        dockTo:'I1', dockHold:8, wait:true},
       {id:'E1', c:'fi', n:2},
       {id:'B1', c:'bo', n:1, wait:true},
       // On station when we arrive, not jumping in late (Silvio, v171).
       {id:'K1', c:'cr', n:1, spr:'crlilith', x:600, y:120, noWarp:true, noFlee:true}
     ], ev:[
       {t:'sek', a:5,  w:'meldung', a2:'a shivan azrael is pulling away from the iceni'},
       {t:'sek', a:6,  w:'einwarpen', a2:'T1'},
       {t:'sek', a:6,  w:'nachschub', a2:'an'},
       {t:'sek', a:18, w:'einwarpen', a2:'B1'},
       {t:'angedockt', a:'T1', w:'zielerfuellt', a2:'ICENI CREW RESCUED'},
       {t:'angedockt', a:'T1', w:'freigeben', a2:'I1'},
       {t:'angedockt', a:'T1', w:'nachschub', a2:'aus'},
       // Not left to the Shivans: she is scuttled (Silvio).
       {t:'angedockt', a:'T1', w:'timer', a2:'8|ICENI SELF-DESTRUCT'},
       {t:'angedockt', a:'T2', w:'timer', a2:'8|ICENI SELF-DESTRUCT'},
       {t:'zeit', a:0, w:'zerstoeren', a2:'I1'},
       {t:'zeit', a:0, w:'meldung', a2:'the iceni is gone'},
       {t:'zeit', a:0, w:'timerStopp', a2:''},
       {t:'vernichtet', a:'T1', w:'einwarpen', a2:'T2'},
       {t:'vernichtet', a:'T1', w:'meldung', a2:'second transport inbound'},
       {t:'angedockt', a:'T2', w:'zielerfuellt', a2:'ICENI CREW RESCUED'},
       {t:'angedockt', a:'T2', w:'freigeben', a2:'I1'},
       {t:'angedockt', a:'T2', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'T2', w:'zielverfehlt', a2:'BOTH TRANSPORTS LOST'},
       {t:'vernichtet', a:'T2', w:'freigeben', a2:'I1'},
       {t:'vernichtet', a:'T2', w:'nachschub', a2:'aus'}
     ]},

  69:{name:'The Reactor Scan', fac:'shivan', o:'clear', live:5, mod:'nebula', ship:'fiptah', fs1:true,
      ziel:'SCAN THE LUCIFER REACTORS - STAY UNSEEN', u:[
       // In a Ptah: nothing sees her unless she fires, and then for a few
       // seconds. Fly in close to each of the Lucifer's reactors and hold.
       {id:'L1', c:'sd', n:1, spr:'sdlucifer', invuln:true, scanReactors:true, y:250},
       {id:'K1', c:'cr', n:1, spr:'crcain',   x:440, y:130, still:true, noFlee:true},
       {id:'K2', c:'cr', n:1, spr:'crlilith', x:460, y:410, still:true, noFlee:true},
       {id:'E1', c:'fi', n:2}
     ], ev:[
       {t:'sek', a:2, w:'meldung', a2:'in the ptah nobody sees you - until you fire'},
       {t:'sek', a:6, w:'nachschub', a2:'an'},
       {t:'gescannt', a:'L1', w:'zielerfuellt', a2:'REACTORS SCANNED'},
       {t:'gescannt', a:'L1', w:'abzug', a2:''}
     ]},

  70:{name:'The Escort', fac:'shivan', o:'clear', live:5, mod:'nebula', giveSec:'tag', hunt:'A1', fs1:true,
      ziel:'DESTROY THE ESCORT OF THE LUCIFER', u:[
       // Her escort cruisers, TAG them for the Hatshepsut's beams. From here
       // on the Shivan beams find their targets in the gas as well.
       {id:'L1', c:'sd', n:1, spr:'sdlucifer', invuln:true, noFire:true, y:250},
       {id:'A1', c:'de', n:1, spr:'dehatshepsut', side:'ally', x:130, y:260, still:true,
        guard:true, callsOk:true},
       // FS1 cruisers only with the Lucifer (Silvio, v175).
       {id:'K1', c:'cr', n:1, spr:'crcain',     x:480, y:120, still:true, noFlee:true},
       {id:'K2', c:'cr', n:1, spr:'crlilith',   x:520, y:400, still:true, noFlee:true},
       {id:'K3', c:'cr', n:1, spr:'crcain',     x:420, y:260, still:true, noFlee:true, wait:true},
       {id:'K4', c:'cr', n:1, spr:'crlilith',   x:560, y:300, still:true, noFlee:true, wait:true},
       {id:'E1', c:'fi', n:2},
       {id:'B1', c:'bo', n:1, wait:true}
     ], ev:[
       {t:'sek', a:2,  w:'meldung', a2:'shivan beams find their targets in the nebula now'},
       {t:'sek', a:5,  w:'nachschub', a2:'an'},
       {t:'sek', a:20, w:'einwarpen', a2:'B1'},
       {t:'vernichtet', a:'K1+K2', w:'einwarpen', a2:'K3'},
       {t:'vernichtet', a:'K1+K2', w:'einwarpen', a2:'K4'},
       {t:'vernichtet', a:'K1+K2+K3+K4', w:'zielerfuellt', a2:'HER ESCORT IS DOWN', lostMax:0},
       {t:'vernichtet', a:'K1+K2+K3+K4', w:'abzug', a2:''},
       {t:'vernichtet', a:'A1', w:'zielverfehlt', a2:'GVD HATSHEPSUT LOST'}
     ]},

  71:{name:'The Bomber Run', fac:'shivan', o:'clear', live:5, mod:'nebula', hunt:'W1',
      ziel:'GET THE BOMBERS TO THE CRUISERS', u:[
       // Our bombers go for two cruisers. Their point defence shoots the
       // bombs down - until the weapons subsystem is out.
       {id:'W1', c:'bo', n:2, side:'ally', y:260},
       {id:'W2', c:'bo', n:2, side:'ally', y:300, wait:true},
       {id:'K1', c:'cr', n:1, spr:'crlilith',   x:600, y:170, still:true, noFlee:true},
       {id:'K2', c:'cr', n:1, spr:'crrakshasa', x:650, y:370, still:true, noFlee:true},
       {id:'E1', c:'fi', n:2}
     ], ev:[
       {t:'sek', a:2, w:'meldung', a2:'their point defence stops the bombs - take out their weapons'},
       {t:'sek', a:6, w:'nachschub', a2:'an'},
       {t:'alleZerstoert', a:'W1', w:'einwarpen', a2:'W2'},
       {t:'alleZerstoert', a:'W1', w:'jagd', a2:'W2'},
       {t:'alleZerstoert', a:'W1', w:'meldung', a2:'second bomber wing inbound'},
       {t:'vernichtet', a:'K1+K2', w:'zielerfuellt', a2:'BOTH CRUISERS DESTROYED'},
       {t:'vernichtet', a:'K1+K2', w:'abzug', a2:''}
     ]},

  72:{name:'The Breakthrough', fac:'shivan', o:'clear', live:6, mod:'nebula', fs1:true,
      ziel:'DESTROY HER ESCORT BEFORE SHE IS THROUGH', u:[
       // In the nebula (Silvio). The Lucifer crosses from right to left,
       // slowly, and nothing stops her. What counts is how much of her
       // escort is left behind.
       // Escort cut to two cruisers and a corvette, and she drives a little
       // slower: with the Demon as well it could not be done (Silvio, v171).
       {id:'L1', c:'sd', n:1, spr:'sdlucifer', invuln:true, crossLeft:0.10, y:250},
       // FS1 cruisers only (Silvio, v175): the Moloch is a third cruiser.
       {id:'K1', c:'cr', n:1, spr:'crcain',     x:520, y:110, noFlee:true},
       {id:'K2', c:'cr', n:1, spr:'crlilith',   x:560, y:420, noFlee:true},
       {id:'M1', c:'cr', n:1, spr:'crcain',     t:10, noFlee:true},
       {id:'E1', c:'fi', n:2}
     ], ev:[
       {t:'sek', a:2,  w:'meldung', a2:'the lucifer cannot be stopped - hit her escort'},
       {t:'sek', a:5,  w:'nachschub', a2:'an'},
       {t:'sek', a:30, w:'mehr', a2:'1'},
       {t:'sek', a:60, w:'mehr', a2:'1'},
       {t:'vernichtet', a:'K1+K2+M1', w:'zielerfuellt', a2:'HER ESCORT IS DESTROYED'},
       {t:'verlaesst', a:'L1', w:'meldung', a2:'the lucifer is through'},
       {t:'verlaesst', a:'L1', w:'abzug', a2:''}
     ]},

  73:{name:'Subspace', fac:'shivan', o:'clear', live:5, mod:'subspace', fs1:true,
      ziel:'DESTROY THE LUCIFER REACTORS', u:[
       // Boss. In subspace no shield works - not hers, not ours - and no
       // support answers. Only her reactors can be hurt; the last one takes
       // her with it.
       // She drives from right to left on the jump's clock (Silvio, v177):
       // half off the right edge at the start, half off the left when time
       // runs out and she drops out of subspace.
       {id:'L1', c:'sd', n:1, spr:'sdlucifer', reactorOnly:true, subDrift:true, x:760, y:250},
       // Not alone (Silvio): Ursas that go for her reactors, Hercules that
       // keep her fighters off them. A flight that is lost is replaced.
       {id:'W1', c:'bo', n:2, spr:'boursa', side:'ally', y:220, replace:1},
       {id:'H1', c:'fi', n:2, spr:'fiherc', side:'ally', y:300, replace:1},
       {id:'E1', c:'fi', n:2}
     ], ev:[
       {t:'sek', a:1, w:'timer', a2:'120|LUCIFER LEAVES SUBSPACE'},
       {t:'sek', a:2, w:'meldung', a2:'no shields and no support in subspace'},
       {t:'sek', a:4, w:'meldung', a2:'only her reactors can be hit - the ursas go for them'},
       // Time up: she drops out, we catch her next jump (Silvio, v176).
       {t:'zeit', a:0, w:'neuerAnlauf', a2:'120|LUCIFER LEAVES SUBSPACE', again:true},
       {t:'vernichtet', a:'L1', w:'timerStopp', a2:''},
       {t:'vernichtet', a:'L1', w:'zielerfuellt', a2:'THE LUCIFER IS DESTROYED'},
       {t:'vernichtet', a:'L1', w:'abzug', a2:''}
     ]},

  // ── SHIVAN CYCLE, BLOCK C: THE SATHANAS (M76-M86) ────────────
  74:{name:'Breathing Space', fac:'shivan', o:'clear', live:4, mod:'nebula',
      ziel:'CLEAR OUT THE STRAGGLERS', u:[
       // After the Lucifer: scattered Shivans in the gas, a damaged
       // Cain among them. A quiet mission between two storms.
       {id:'K1', c:'cr', n:1, spr:'crcain', x:560, y:300, still:true, hurt:0.45, noFlee:true},
       {id:'E1', c:'fi', n:2},
       {id:'E2', c:'fi', n:1, wait:true},
       {id:'B1', c:'bo', n:1, wait:true}
     ], ev:[
       {t:'sek', a:2,  w:'meldung', a2:'only stragglers left - clear them out'},
       {t:'alleZerstoert', a:'E1', w:'einwarpen', a2:'E2'},
       {t:'sek', a:25, w:'einwarpen', a2:'B1'}
     ]},

  75:{name:'The Second Gate', fac:'shivan', o:'clear', live:5, mod:'nebula',
      portal:true, hunt:'A1',
      ziel:'CLEAR THE SECOND PORTAL', u:[
       // A second Knossos in the nebula, guarded. With the Hatshepsut we
       // clear it - and then a Sathanas comes through and takes her apart.
       {id:'P1', c:'in', n:1, spr:'inknossos45deg', invuln:true, edge:0.5, y:275},
       // A lighter Hatshepsut than in a stand-up fight: once the Sathanas
       // is on her, it is over in half a minute.
       {id:'A1', c:'de', n:1, spr:'dehatshepsut', side:'ally', x:150, y:420, still:true,
        callsOk:true, hull:0.55},
       {id:'K1', c:'cr', n:1, spr:'crcain',     x:560, y:130, noFlee:true},
       {id:'K2', c:'cr', n:1, spr:'crlilith',   x:590, y:410, noFlee:true},
       {id:'V1', c:'co', n:1, spr:'comoloch',   t:20, noFlee:true, viaPortal:true},
       {id:'K3', c:'cr', n:1, spr:'crrakshasa', wait:true, noFlee:true, viaPortal:true},
       {id:'E1', c:'fi', n:2},
       {id:'B1', c:'bo', n:1, wait:true},
       // The juggernaut: untouchable, through the portal, then on into
       // the gas. noHold: she does not keep the wave going.
       // v178 (Silvio): slow out of the portal (warpT, seconds), not pushed
       // aside by anything, and her guns on the Hatshepsut (beamFocus).
       // v179: out of the middle of the portal, firing once a third of her
       // is through; her main beams hold on three times as long, and she
       // stays put over the Hatshepsut until she is gone - no script.
       {id:'S1', c:'sd', n:1, spr:'sdsathanas', invuln:true, viaPortal:true, crossLeft:0.25,
        wait:true, warpT:9, beamFocus:'A1', crossAfter:'A1', portalMid:true}
     ], ev:[
       {t:'sek', a:2,  w:'meldung', a2:'a second knossos portal - shivan ships guard it'},
       {t:'sek', a:5,  w:'nachschub', a2:'an'},
       {t:'sek', a:30, w:'einwarpen', a2:'B1'},
       {t:'vernichtet', a:'K1', w:'einwarpen', a2:'K3'},
       {t:'vernichtet', a:'K1+K2+K3+V1', w:'zielerfuellt', a2:'THE GATE IS CLEAR'},
       {t:'vernichtet', a:'K1+K2+K3+V1', w:'nachschub', a2:'aus'},
       // Then the Sathanas (d: seconds after the trigger).
       {t:'vernichtet', a:'K1+K2+K3+V1', w:'einwarpen', a2:'S1', d:3},
       {t:'vernichtet', a:'K1+K2+K3+V1', w:'meldung', a2:'something huge is coming through the portal', d:3},
       {t:'vernichtet', a:'A1', w:'meldung', a2:'a sathanas - the hatshepsut is lost'},
       {t:'vernichtet', a:'A1', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'A1', w:'abzug', a2:''}
     ]},

  76:{name:'Beyond the Gate', fac:'shivan', o:'clear', live:5, scene:'beyond2',
      ship:'fimara', disguise:true, noMara:true, noSupport:true,
      ziel:'SCAN THE UNKNOWN DEVICES', u:[
       // Through the second portal, in a captured Mara: no nebula here.
       // The Shivans take her for one of theirs until she fires on one of
       // them. Nine Sathanas pass, one after another, on their way to the
       // portal - untouchable, and they pay her no attention. They drive in
       // from the right and jump out at the left edge. ghost: shots pass
       // through them, and no subsystems are shown (Silvio, v178).
       // Two wingmen in Maras as in FS2, in disguise as well.
       // Scanned first, then destroyed (Silvio, v180): until scanned they
       // cannot be destroyed. One id for all three, so one scan trigger.
       {id:'N1', c:'in', n:1, spr:'incommnode', x:520, y:150, hull:0.1, scan:true, scanFirst:true},
       {id:'N1', c:'in', n:1, spr:'incommnode', x:660, y:300, hull:0.1, scan:true, scanFirst:true},
       {id:'N1', c:'in', n:1, spr:'incommnode', x:500, y:430, hull:0.1, scan:true, scanFirst:true},
       {id:'S1', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:200, t:2},
       {id:'S2', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:360, t:14},
       {id:'S3', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:240, t:26},
       {id:'S4', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:380, t:38},
       {id:'S5', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:180, t:50},
       {id:'S6', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:330, t:62},
       {id:'S7', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:220, t:74},
       {id:'S8', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:370, t:86},
       {id:'S9', c:'sd', n:1, spr:'sdsathanas', invuln:true, noFire:true, noHold:true, ghost:true, crossLeft:0.7, crossWarp:true, x:1000, y:260, t:98},
       {id:'W1', c:'fi', n:1, spr:'fimara', side:'ally', size:2, disguised:true, y:300},
       {id:'E1', c:'fi', n:2},
       {id:'B1', c:'bo', n:1, wait:true}
     ], ev:[
       {t:'sek', a:2,  w:'meldung', a2:'they take the mara for one of their own - until you fire'},
       {t:'sek', a:5,  w:'meldung', a2:'nine sathanas - more juggernauts than anyone feared'},
       {t:'sek', a:5,  w:'nachschub', a2:'an'},
       {t:'sek', a:40, w:'einwarpen', a2:'B1'},
       // Done when the devices are: whatever is still out there leaves
       // (Silvio, v178).
       {t:'gescannt', a:'N1', w:'ziel', a2:'DESTROY THE UNKNOWN DEVICES'},
       {t:'vernichtet', a:'N1', w:'zielerfuellt', a2:'UNKNOWN DEVICES DESTROYED'},
       {t:'vernichtet', a:'N1', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'N1', w:'abzug', a2:''}
     ]},

  77:{name:'Data Uplink', fac:'shivan', o:'clear', live:5, mod:'nebula', ssBombs:true, hunt:'C1',
      ziel:'PROTECT THE SETEKH UNTIL THE DATA IS SENT', u:[
       // Back in the gas, the Setekh sends what was seen beyond the portal.
       // She jams them - no reinforcements of their own - but what was
       // already sent comes in waves, and subspace bombs come for her.
       {id:'C1', c:'cr', n:1, spr:'casetekh', side:'ally', x:180, y:260, still:true,
        guard:true, callsOk:true},
       {id:'E1', c:'fi', n:2},
       {id:'E2', c:'fi', n:2, wait:true},
       {id:'E3', c:'fi', n:3, wait:true},
       {id:'B1', c:'bo', n:1, wait:true},
       {id:'B2', c:'bo', n:2, wait:true},
       {id:'K1', c:'cr', n:1, spr:'crrakshasa', wait:true, noFlee:true}
     ], ev:[
       {t:'sek', a:1,  w:'timer', a2:'90|DATA UPLINK'},
       {t:'sek', a:2,  w:'meldung', a2:'the setekh sends the data - keep her alive'},
       {t:'sek', a:15, w:'einwarpen', a2:'B1'},
       {t:'sek', a:25, w:'einwarpen', a2:'E2'},
       {t:'sek', a:40, w:'einwarpen', a2:'K1'},
       {t:'sek', a:50, w:'einwarpen', a2:'B2'},
       {t:'sek', a:65, w:'einwarpen', a2:'E3'},
       {t:'zeit', a:0, w:'zielerfuellt', a2:'DATA SENT', lostMax:0},
       {t:'zeit', a:0, w:'raus', a2:'C1', lostMax:0},
       {t:'zeit', a:0, w:'abzug', a2:'', lostMax:0},
       {t:'zeit', a:0, w:'timerStopp', a2:''},
       {t:'vernichtet', a:'C1', w:'zielverfehlt', a2:'GTA SETEKH LOST'},
       {t:'vernichtet', a:'C1', w:'timerStopp', a2:''},
       {t:'vernichtet', a:'C1', w:'abzug', a2:''}
     ]},

  78:{name:'Emergency Repairs', fac:'shivan', o:'clear', live:5, mod:'nebula', hunt:'A1',
      ziel:'PROTECT THE HECATE UNTIL SHE IS REPAIRED', u:[
       // In the nebula, as in FS2 (Silvio, v178): a damaged Hecate that
       // wants out of the gas is patched up by transports; each that docks
       // puts a quarter of her hull back. After the third she can jump.
       // Already on station when the mission opens: she cannot jump until
       // she is repaired, so she does not jump in either (Silvio, v180).
       {id:'A1', c:'de', n:1, spr:'dehecate', side:'ally', x:200, y:270, still:true,
        hp:0.30, guard:true, callsOk:true, noWarp:true},
       // Each transport holds on for a while, and the next is a little
       // behind: the repair takes a minute and a half or so.
       {id:'T1', c:'tr', n:1, spr:'trelysium', side:'ally', x:-40, y:380, dockTo:'A1', dockHold:12, t:8, dockLabel:'REPAIRING'},
       {id:'T2', c:'tr', n:1, spr:'trelysium', side:'ally', x:-40, y:150, dockTo:'A1', dockHold:12, wait:true, dockLabel:'REPAIRING'},
       {id:'T3', c:'tr', n:1, spr:'trelysium', side:'ally', x:-40, y:380, dockTo:'A1', dockHold:12, wait:true, dockLabel:'REPAIRING'},
       {id:'K1', c:'cr', n:1, spr:'crcain', t:10, noFlee:true},
       {id:'K2', c:'cr', n:1, spr:'crlilith', wait:true, noFlee:true},
       {id:'E1', c:'fi', n:2},
       {id:'B1', c:'bo', n:1, wait:true},
       {id:'B2', c:'bo', n:2, wait:true},
       {id:'B3', c:'bo', n:2, wait:true}
     ], ev:[
       {t:'sek', a:2,  w:'meldung', a2:'the hecate is badly hit - transports are on their way'},
       {t:'sek', a:5,  w:'nachschub', a2:'an'},
       {t:'sek', a:20, w:'einwarpen', a2:'B1'},
       {t:'sek', a:30, w:'einwarpen', a2:'K2'},
       {t:'sek', a:45, w:'einwarpen', a2:'B2'},
       {t:'sek', a:60, w:'einwarpen', a2:'B3'},
       {t:'angedockt', a:'T1', w:'heilen', a2:'A1'},
       {t:'angedockt', a:'T1', w:'einwarpen', a2:'T2', d:10},
       {t:'angedockt', a:'T2', w:'heilen', a2:'A1'},
       {t:'angedockt', a:'T2', w:'einwarpen', a2:'T3', d:10},
       {t:'angedockt', a:'T3', w:'heilen', a2:'A1'},
       {t:'vernichtet', a:'T1', w:'einwarpen', a2:'T2'},
       {t:'vernichtet', a:'T2', w:'einwarpen', a2:'T3'},
       {t:'angedockt', a:'T3', w:'zielerfuellt', a2:'THE HECATE IS REPAIRED', lostMax:0},
       {t:'angedockt', a:'T3', w:'raus', a2:'A1', lostMax:0},
       {t:'angedockt', a:'T3', w:'nachschub', a2:'aus', lostMax:0},
       {t:'angedockt', a:'T3', w:'abzug', a2:'', lostMax:0},
       {t:'vernichtet', a:'T3', w:'zielverfehlt', a2:'THE LAST TRANSPORT IS LOST'},
       {t:'vernichtet', a:'T3', w:'nachschub', a2:'aus'},
       {t:'vernichtet', a:'A1', w:'zielverfehlt', a2:'GTD HECATE LOST'},
       {t:'vernichtet', a:'A1', w:'abzug', a2:''}
     ]}
};
// Die Ereignisliste benutzt a fuer das Ziel des Ausloesers und a2 fuer das
// Ziel der Wirkung. buildScripted() erwartet w/a - hier umbenennen, damit
// die Missionen lesbar bleiben.
for(const k in SCRIPT_WAVES){
  const d = SCRIPT_WAVES[k];
  if(!d.ev) continue;
  // F210: an explicit wa (the rebuilt M1-M5 write 'befehl' with wa) stays;
  // it used to be overwritten with a, so no 'befehl' reached its ship.
  for(const e of d.ev){ if(e.wa === undefined) e.wa = (e.a2!==undefined) ? e.a2 : e.a; }
}

// ── GESCHRIEBENE WELLEN ──────────────────────────────────────
// Der Wellenplan aus v82 wuerfelt aus Komposition, Auftrag und
// Modifikator. Das traegt Abwechslung, aber keine Handlung: eine Staffel,
// die erst ueberlaeuft, nachdem die letzte feindliche gefallen ist, laesst
// sich als Tripel nicht ausdruecken.
//
// Eine geschriebene Welle nennt ihre Schiffe beim Namen, gibt ihnen eine
// Seite, einen Ort und eine Zeit - und eine Folge von Ereignissen. Beide
// Arten laufen nebeneinander: getWaveDef() nimmt eine geschriebene Welle,
// wenn es eine gibt, und wuerfelt sonst weiter wie bisher.
//
// Die acht Ausloeser und sieben Wirkungen sind nicht geraten. Sie sind
// ausgezaehlt aus dreissig geschriebenen Missionen; was dort nicht
// vorkam, steht hier nicht.

// Verbuendete Grosskampfschiffe laufen ueber ALLY_DEFS, nicht ueber
// mkEnemy. Diese Tabelle uebersetzt den Rumpf in die Kennung.
const ALLY_ID = {
  craten:'vas_aten', crmentu:'vas_mentu', cosobek:'vas_sobek',
  detyphon:'vas_typhon', dehatshepsut:'vas_hatshepsut',
  crfenris:'ter_fenris', crleviathan:'ter_leviathan', craeolus:'ter_aeolus',
  codeimos:'ter_deimos', deorionright:'ter_orion', scfaustus:'ter_faustus', dehecate:'ter_hecate',
  // M24: the mirrored Orion was missing here, so an ally with spr:
  // 'deorionleft' fell back to 'vas_aten' and came out as a Vasudan
  // cruiser. The 3D field draws both from the same model (F3D_ALIAS).
  deorionleft:'ter_orion',
  ntfcodeimos:'ntf_deimos', ntfcrfenris:'ntf_fenris', sgmjolnir:'ter_mjolnir', cacharybdis:'ter_charybdis',
  casetekh:'ter_setekh', coiceni:'ntf_iceni',
  // F173 (STR round 1)
  scimhotep:'vas_imhotep', incheops:'vas_cheops', inastbase:'ter_talus',
  // STR round 3 (Bad Blood)
  inabydos:'vas_abydos',
  // STR round 4 (Blood of the Innocents)
  inkarnak:'vas_karnak'
};
// The NTF variant of a Terran capital hull. A ship that goes over to the
// NTF flies on as this: same class, same size, NTF markings.
const NTF_HULL = {
  crleviathan:'ntfcrleviathan', crfenris:'ntfcrfenris', craeolus:'ntfcraeolus',
  codeimos:'ntfcodeimos', deorionright:'ntfdeorion', deorionleft:'ntfdeorion',
  dehecate:'ntfdehecate'
};
// Kategorien, die keinen Fraktionszusatz tragen.
// ROLES wird vom Packer erzeugt und kennt keine Installationen.
const INSTALLATIONS = ['inarcadia','incommnode','inpharos'];
const CAT_FIX = {sg:'sentry', fc:'container', fr:'freighter', tr:'freighter',
                 ast:'ast', ep:'container', ic:'iceni'};
const CAT_FAC = {fi:1, bo:1, cr:1, co:1, de:1, in:1};

// ── Zustand der benannten Einheiten ──────────────────────────
// Ein Ausloeser wie "X zerstoert" braucht zwei Auskuenfte: war X jemals
// da, und ist es jetzt weg. Ohne das Erste feuert jeder Ausloeser
// sofort, weil zu Wellenbeginn nichts existiert.
let EV = [], EV_HELD = {}, EV_SEEN = {}, EV_LEFT = {}, EV_GONE = {}, EV_DOCK = {}, EV_EMPTY = {};
// v275 (F89): repaired by Phidias drones (ship id) / the repair given up (transport id)
let EV_REPAIRED = {}, EV_REPFAIL = {};
// EV_TAKEN: captured ('kapern'). EV_FLED: jumped out on a deadline.
// Neither is a kill, and 'vernichtet' asks for a kill.
let EV_TAKEN = {}, EV_FLED = {};
// F174 (M40): antriebAus one ship after the other, DRIVE_GAP seconds apart.
let DRIVE_Q = [], DRIVE_NEXT = 0;
const DRIVE_GAP = 6;
// EV_HIT (v249): ships that have taken a hit - the 'beschossen' trigger.
let EV_HIT = {};
// Letzter bekannter Ort je Kennung. Wer nach dem Tod eines Schiffs
// eingewarpt wird, soll dort erscheinen und nicht am Bildrand.
let EV_POS = {};
// v240: a name the mission gives a ship ('GTC Orff'), shown wherever the
// game names her. Set on the ship the first time the event tick sees her.
let EV_LABEL = {};
// v253: the mission mark of each unit (drawMissionMark, 72_target.js)
let EV_MARK = {};
let EV_PLAN = {};
// F149 (v372): a note a mission writes to itself ('merken') and reads back
// later ('gemerkt'). It is for a state that is gone by the time the mission
// is judged - the Galatea's hull is no longer on the field once she has
// jumped, so the drop below half has to be kept.
let EV_FLAG = {};
// FS1 round 2 (M7): the ids in the order their scans were finished, and the
// chain of blasts the effect 'kette' set going ([{id, at}], spawnT)
let EV_SCANSEQ = [];
let EV_CHAIN = [];
// F154 (Silvio, 27.11.2026: "Wenn sie die Galatea rammt, dann nicht, auch
// wenn sie dabei zerstoert wurde"): the id of a capital ship that reached
// her target and struck. She dies in the blast, so 'vernichtet' alone
// cannot tell a kill in time from a kill on impact.
let EV_RAM = {};
// F211 (M5): ticks the field has been free of foes, none queued either
let FIELD_FREE_T = 0;
// F215 (M10): the same, with cargo containers not counted - a depot left
// standing is no foe that keeps a mission open (feldFrei with ohneKisten)
let FIELD_FREE_K = 0;
let evReinf = false, evReinfCd = 0;
// v257: the faction a 'nachschub' names ('shivan'), else the wave's own.
let evReinfFac = '';
// The mission's clock (v169): 'timer' starts it ("seconds|LABEL"),
// 'zeit' fires when it runs out, 'timerStopp' takes it down.
let missionTimer = {end:0, label:''};
const MISSED_JUMP_PENALTY = 1000;  // the Lucifer got out of one jump (M75)
let missedJumps = 0;
function missionTimerLeft(){
  if(!missionTimer.end || GS!=='playing') return -1;
  return Math.max(0, missionTimer.end - spawnT);
}
// replace (v164): a unit that comes back when destroyed, its hull times
// the given factor each time - M61's Rakshasas. id -> {u, mul, hp}.
let EV_REPL = {};
const EV_REINF_GAP = 520;      // 5,2 s zwischen zwei Nachschubstaffeln
// The gap actually used; 'mehr' shortens it as a mission escalates.
let evReinfGap = EV_REINF_GAP;
const EV_REINF_GAP_MIN = 240;

function evReset(){
  EV = []; EV_HELD = {}; EV_SEEN = {}; EV_LEFT = {}; EV_GONE = {}; EV_DOCK = {}; EV_EMPTY = {}; EV_POS = {};
  if(typeof DK_PLAN !== 'undefined') DK_PLAN = {wave: null, g: {}};   // F99: containers placed afresh
  EV_REPAIRED = {}; EV_REPFAIL = {};
  DRIVE_Q = []; DRIVE_NEXT = 0;
  EV_TAKEN = {}; EV_FLED = {}; EV_REPL = {}; EV_HIT = {}; EV_LABEL = {}; EV_MARK = {}; EV_PLAN = {}; EV_FLAG = {}; EV_RAM = {}; EV_SCANSEQ = []; EV_CHAIN = []; FIELD_FREE_T = 0; FIELD_FREE_K = 0; PREY_ON = false;
  missionTimer = {end:0, label:''}; missedJumps = 0;
  evReinf = false; evReinfCd = 0; evReinfGap = EV_REINF_GAP; evReinfFac = '';
}
function byId(id){
  const out = [];
  for(const e of enemies) if(e.uid===id && !e.dead) out.push(e);
  for(const a of allies)  if(a.uid===id && !a.dead) out.push(a);
  return out;
}
// v323: wenn and solange may each name one trigger or a list of them.
// wenn: every one of them has to hold. solange: any one of them holds the
// event back. One condition each was not enough for M20, where the end of
// the mission depends on the cargo, the transports and the freighters at
// the same time.
function evTrigAll(c){
  if(!Array.isArray(c)) return evTrig(c);
  for(const x of c) if(!evTrig(x)) return false;
  return true;
}
function evTrigAny(c){
  if(!Array.isArray(c)) return evTrig(c);
  for(const x of c) if(evTrig(x)) return true;
  return false;
}
function evSeen(id){ return !!EV_SEEN[id]; }
// F153 (Silvio, 27.11.2026): how many ships of these ids are down,
// counted by ship and not by id - the honest number for an order against
// fighter wings. An id that has not warped in yet counts nothing; once it
// is there, whatever is missing from its planned strength was shot down.
function countShipsDown(ids){
  let n = 0;
  for(const id of String(ids||'').split('+')){
    if(!id || !EV_SEEN[id]) continue;
    n += Math.max(0, (EV_PLAN[id]||0) - byId(id).length);
  }
  return n;
}
// F149: how many of these ids are destroyed - read exactly as the
// 'vernichtet' trigger reads it, so a counted destroy objective and its
// trigger cannot drift apart. A ship that got away is not counted.
function countDestroyed(ids){
  let n = 0;
  for(const id of String(ids||'').split('+'))
    if(id && evSeen(id) && byId(id).length===0
       && !EV_LEFT[id] && !EV_FLED[id] && !EV_TAKEN[id]) n++;
  return n;
}
// F149: how many of the ids are still in the field, and how many of them
// are scanned. Both read the same way countDestroyed does, so a button's
// tally never counts ships of another group.
function countAlive(ids){
  let n = 0;
  for(const id of String(ids||'').split('+')) if(id && byId(id).length > 0) n++;
  return n;
}
// F149: how many of the ids made it out of the field in one piece - a
// convoy button that has to stay at (0/3) until the transports are through
// and must not fall back when one of them jumps out successfully.
function countLeft(ids){
  let n = 0;
  for(const id of String(ids||'').split('+'))
    if(id && (EV_LEFT[id] || EV_FLED[id])) n++;
  return n;
}
// FS2 round 2 (M61): how many of the ids are safe - still in the field or
// gone through a jump in one piece. A pair of corvettes where one falls and
// the other escapes then reads 1 of 2 (a partial success), where 'uebrig'
// would drop with the jump.
function countSafe(ids){
  let n = 0;
  for(const id of String(ids||'').split('+'))
    if(id && (byId(id).length > 0 || EV_LEFT[id] || EV_FLED[id])) n++;
  return n;
}
// F173 (M39): how many containers are safe - carried off by one of our
// freighters (not by a pirate), or still standing when the reinforcements
// arrived ('sichern').
function countSecured(ids){
  let n = 0;
  for(const id of String(ids||'').split('+')){
    if(!id) continue;
    if(EV_FLAG['secured:'+id] || (EV_LEFT[id] && !EV_FLAG['stolen:'+id])) n++;
  }
  return n;
}
function countScanned(ids){
  let n = 0;
  for(const id of String(ids||'').split('+')){
    if(!id || !evSeen(id)) continue;
    if(noteScanned(id)) n++;
  }
  return n;
}
// F173 (Silvio, 4.12.2026, M39: "ich scheine immer einen zu uebersehen" -
// "ja, sonst machts ja keinen Sinn"): a scan once done stays counted. The
// count asked the living ships only, so a scanned pirate shot down or one
// of ours gone at the edge fell out of it and the button read one short.
// noteScanned keeps the scan in EV_FLAG (cleared with each wave) the
// moment every ship of the id is read; tickScan notes it as it finishes.
function noteScanned(id){
  if(!id) return false;
  if(EV_FLAG['scanned:'+id]) return true;
  const us = byId(id);
  if(us.length > 0 && us.every(function(u){ return u.scanned; })){ EV_FLAG['scanned:'+id] = true; EV_SCANSEQ.push(id); return true; }
  return false;
}
// F149 round 5: how many scan points of these ids are read. A hull that is
// read system by system (scanSubs) is done when all five of its points are
// in, so its button counts the points and not the ship - a single ship
// would stand at (0/1) through the whole job.
function countSubScanned(ids, only){
  let n = 0;
  // STR round 4 (M53): only these scan points count (navigation, communication,
  // weapons and sensors of the Hades; the fighterbay and the engine are bonuses).
  const want = only ? String(only).split('+') : null;
  for(const id of String(ids||'').split('+')){
    if(!id || !evSeen(id)) continue;
    for(const u of byId(id)){
      if(!u.subs) continue;
      if(u.scanned && !want){ n += u.subs.length; continue; }
      for(const s of u.subs) if((s.scanned || u.scanned) && (!want || want.indexOf(s.id) >= 0)) n++;
    }
  }
  return n;
}
// F164 (M34): the reactors already shot out on a reactorOnly hull. Once she
// is gone her reactors are gone with her, so a destroyed hull counts as all
// of them - otherwise the button would fall back to 0/5 at the very moment
// the order was finished.
function countReactorsDown(ids){
  let n = 0;
  for(const id of evIds(ids)){
    if(!id || !evSeen(id)) continue;
    const list = byId(id);
    if(!list.length){ n += LUCI_REACTORS; continue; }
    for(const u of list){
      if(!u.reactors) continue;
      for(const r of u.reactors) if(r.dead) n++;
    }
  }
  return n;
}
// A trigger may name several ids joined with '+'.
function evIds(a){ return String(a||'').split('+'); }
// FS1 round 2 (M7): the first n of these ids the player finished scanning,
// in that order (all of them without n)
function evScanFirst(pool, n){
  for(const id of pool) if(evSeen(id)) noteScanned(id);
  const l = EV_SCANSEQ.filter(function(id){ return pool.indexOf(id) >= 0; });
  return n ? l.slice(0, n) : l;
}
// Ist fuer diese Kennung ein Seitenwechsel vorgesehen? Dann bekommt sie
// den Rumpfriegel, sonst haengt die Pointe der Welle am Zufall.
function evWillDefect(id){
  if(!id) return false;
  for(const e of EV) if(e.w==='seite' && (e.wa||e.a)===id) return true;
  return false;
}

// ── Ausloeser ────────────────────────────────────────────────
function evTrig(ev){
  switch(ev.t){
    case 'sek':          return spawnT >= (ev.a||0)*TICK_HZ;
    case 'zeit':         return missionTimer.end > 0 && spawnT >= missionTimer.end;
    case 'zerstoert':    return evSeen(ev.a) && byId(ev.a).length===0 && !EV_LEFT[ev.a] && !EV_TAKEN[ev.a];
    // Destroyed and nothing else: not left, not fled on a deadline, not
    // taken. 'zerstoert' stays as it was, because written missions rely
    // on it firing for a ship that jumped out.
    // Several ids joined with '+': every one of them.
    case 'vernichtet':   return evIds(ev.a).every(function(id){
                                return evSeen(id) && byId(id).length===0
                                  && !EV_LEFT[id] && !EV_FLED[id] && !EV_TAKEN[id]; });
    case 'alleZerstoert':return evIds(ev.a).every(function(id){
                                return evSeen(id) && byId(id).length===0; });
    // Protected ships through, and protected ships lost, this wave.
    // Only once nobody is still under way: 'three are out' while a
    // fourth is in the field reads as if she did not count.
    case 'gerettet':     return protSaved >= (ev.a||1) && !crossPending()
                                && !spawnQ.some(function(q){ return q.type==='protect'; });
    case 'verloren':     return protLost  >= (ev.a||1);
    // v253: several ids with '+', all of them gone (the three containers).
    case 'verlaesst':    return evIds(ev.a).every(function(id){ return !!EV_LEFT[id] || !!EV_FLED[id]; });
    case 'angedockt':    return !!EV_DOCK[ev.a];
    // F56 (v256): her dock target was gone and she left without it.
    case 'leer':         return !!EV_EMPTY[ev.a];
    // v275 (F89): the drones have brought her hull back to full (ship id),
    // or all ten were lost first and the transport jumps (transport id).
    case 'repariert':    return evIds(ev.a).every(function(id){ return !!EV_REPAIRED[id]; });
    case 'reparaturGescheitert': return !!EV_REPFAIL[ev.a];
    // v253: taken by us (kapern), every id with '+'.
    case 'genommen':     return evIds(ev.a).every(function(id){ return !!EV_TAKEN[id]; });
    // v249: somebody has fired on her and hit (the Rasputin, FS1 M4).
    case 'beschossen':   return !!EV_HIT[ev.a];
    // FS2 round 1 (M60): the player is within b raster points (default 120)
    // of a ship with this id - he has found her.
    case 'nahe': {
      const _r = (ev.b || 120)*FIELD_K;
      // F210 (Silvio 16.12.2026: "ich bin welchen drueber geflogen und der hat
      // nicht gezaehlt"): several ids with '+' - byId() knows only one.
      return GS==='playing' && evIds(ev.a).some(function(id){ return byId(id).some(function(u){ return !u.dead && Math.hypot(u.x-player.x, u.y-player.y) < _r; }); });
    }
    // FS1 rebuild (M1): the player's hull is above b percent (the original
    // sends a wing for him only while he is healthy).
    // FS1 rebuild: how many ships of these ids have jumped out (b, default 1).
    // F215 (M13 Aftermath, fs1/sm2-01a: are-waypoints-done): a ship of these
    // ids has flown the last point of her waypoint order.
    case 'wegEnde': return evIds(ev.a).some(function(id){ return byId(id).some(function(u){
      return !u.dead && u.bef && u.bef.t === 'wp' && !u.bef.loop && u.bef.p && u.wpI >= u.bef.p.length; }); });
    case 'abgesprungen': return evIds(ev.a).reduce(function(n, id){ return n + (EV_GONE[id]||0); }, 0) >= (ev.b || 1);
    case 'spielerUeber': return GS==='playing' && player.maxHp > 0 && (player.hp/player.maxHp)*100 > (ev.b || 50);
    // v329 (M22): the player's cover in a disguise mission is gone - by a
    // hit on one of theirs (blowCover) or by an auffliegen effect. Both
    // ways into the fight run through this one trigger.
    // FS2 round 2 (M65): any ship of ours - or the player - is within b raster
    // points of a ship with this id (the sentry guns that wake when somebody
    // comes close).
    case 'allyNahe': {
      const _r = (ev.b || 70)*FIELD_K;
      return byId(ev.a).some(function(u){
        if(u.dead) return false;
        if(GS==='playing' && Math.hypot(u.x-player.x, u.y-player.y) < _r) return true;
        return allies.some(function(o){ return !o.dead && !(o.warp>0) && o.type!=='container' && !o.ride && Math.hypot(u.x-o.x, u.y-o.y) < _r; });
      });
    }
    case 'aufgeflogen':  return waveDisguise && disguiseBlown;
    // v240: on the field, or was. With d: "at the latest N seconds after
    // she arrived" - the FS1 wings that come when the last one is down,
    // or after 30 s if it is not (Silvio, FS1_MISSIONEN.md).
    case 'da':           return evIds(ev.a).every(function(id){ return evSeen(id); });
    case 'anzahlUnter': {
      // Erst wenn nichts mehr fuer diese Kennung in der Warteschlange
      // steht. Sonst feuert der Ausloeser, waehrend noch eingesetzt wird:
      // der erste Container ist einer, und einer ist weniger als drei.
      // v240: several ids joined with '+' count together, once every one
      // of them has been on the field.
      const ids = evIds(ev.a);
      let left = 0;
      for(const id of ids){
        if(!evSeen(id)) return false;
        for(const q of spawnQ) if(q.uid===id) return false;
        left += byId(id).length;
      }
      return left < (ev.b||1);
    }
    case 'rumpfUnter': {
      const u = byId(ev.a)[0];
      return !!u && u.maxHp && (u.hp/u.maxHp)*100 < (ev.b||50);
    }
    case 'subsystem': {
      // Several ships joined with '+': on every one of them. Several
      // systems joined with '+': all of them have to be down.
      return evIds(ev.a).every(function(uid){
        const su = byId(uid)[0];
        if(!su || !hasSubsystems(su)) return false;
        return String(ev.b || 'communication').split('+')
                 .every(function(id){ return !subOK(su, id); });
      });
    }
    // Ships that got away this wave (ran off the field or jumped).
    case 'entkommen':    return escGone >= (ev.a||1);
    case 'gescannt': {
      // FS1 round 2 (M7, Silvio 17.12.2026: the trap springs after 8 scans):
      // n - at least n of these ids are scanned, scans once done count on
      if(ev.n) return evIds(ev.a).filter(function(id){ return evSeen(id) && noteScanned(id); }).length >= ev.n;
      // Every ship of this id has been scanned - by any kind of scan.
      // v253: several ids joined with '+', all of them (Pandora's Box).
      return evIds(ev.a).every(function(id){
        if(!evSeen(id)) return false;
        for(const q of spawnQ) if(q.uid===id) return false;
        const us = byId(id);
        // b: only these scan points of a hull read system by system (M53).
        if(ev.b) return us.length>0 && us.every(function(u){ return u.scanned || (u.subs && String(ev.b).split('+').every(function(sid){ return u.subs.some(function(s){ return s.id===sid && s.scanned; }); })); });
        return us.length>0 && us.every(function(u){ return u.scanned; });
      });
    }
    // F149: a note the mission wrote earlier with 'merken'.
    case 'gemerkt':      return !!EV_FLAG[ev.a];
    // F154: this capital ship reached her target on a ram course and struck.
    case 'gerammt':      return evIds(ev.a).every(function(id){ return !!EV_RAM[id]; });
    // F211 (Silvio 16.12.2026, M5: the Plato stuck in the node without her
    // navigation counts as a success): no foe left on the field and none
    // queued, for b seconds (default 5).
    case 'feldFrei':     return (ev.ohneKisten ? FIELD_FREE_K : FIELD_FREE_T) >= (ev.b || 5)*TICK_HZ;
    case 'erfuellt':
      // Zu Wellenbeginn ist noch nichts im Feld, und "nichts zu tun" sieht
      // aus wie "erledigt". Erst wenn der Auftrag einmal bestanden hat.
      if(!objSeenOnce) return false;
      if(spawnQ.length) return false;
      return !objectiveText();
  }
  return false;
}

// ── Wirkungen ────────────────────────────────────────────────
// F148: the extra fields an objective may carry for its button in the bar
// - a short label, the id (and subsystem) the button jumps to, and a tally
// against a target count. All optional; an objective without them is shown
// by its own words and is not clickable.
function evMeta(ev){
  return {kurz:ev.kurz||'', zu:ev.zu||'', sub:ev.sub||'',
          soll:ev.soll||0, zaehl:ev.zaehl||'', col:ev.col||'',
          knoten:ev.knoten||'', teil:ev.teil||0, subs:ev.subs||''};
}
function evFire(ev){
  // Ausloeser und Wirkung koennen verschiedene Ziele haben. wa ist das
  // Ziel der Wirkung, a das des Ausloesers.
  const arg = (ev.wa!==undefined && ev.wa!==null) ? ev.wa : ev.a;
  switch(ev.w){
    case 'einwarpen': {
      const held = EV_HELD[arg];
      // Wer am Ort eines anderen Schiffs starten soll, uebernimmt dessen
      // letzte Position - leicht gestreut, damit sie nicht stapeln.
      const src = (held && held[0] && held[0].at) ? EV_POS[held[0].at] : null;
      if(held){ for(const q of held){
                  q.time = spawnT + (q.delay||0);
                  // v208: a place on the field already (world units)
                  if(src){ q.x = src[0] + (Math.random()*2-1)*26;
                           q.y = src[1] + (Math.random()*2-1)*22; q._k = 1;
                           // F211 (Silvio, M5: the second Shivan wave behind the
                           // Plato, not in front of her escape pod): atBack grid
                           // points behind the ship, against her nose
                           if(q.atBack && src[2] != null){ q.x -= Math.cos(src[2])*q.atBack*FIELD_K; q.y -= Math.sin(src[2])*q.atBack*FIELD_K; }
                           // FS1 round 2 ('near ship X at distance d' of the original): atSide grid
                           // points across her nose, + to her right (below a ship heading right)
                           if(q.atSide && src[2] != null){ q.x -= Math.sin(src[2])*q.atSide*FIELD_K; q.y += Math.cos(src[2])*q.atSide*FIELD_K; } }
                  spawnQ.push(q); }
                delete EV_HELD[arg];
                spawnQ.sort(function(a,b){ return a.time-b.time; }); }
      break;
    }
    // FS1 rebuild: a new order (GRUNDREGELN 5) for every ship of this id, the
    // order itself in ev.bef - also for a ship that is not on the field yet.
    case 'befehl':
      // F215: several ids with '+' (the Aftermath convoy leaves wing by wing)
      if(ev.bef) for(const _id of String(arg||'').split('+')){
        ORD_DEFS[_id] = JSON.parse(JSON.stringify(ev.bef));
        for(const u of byId(_id)){ u.bef = JSON.parse(JSON.stringify(ev.bef)); u.wpI = 0; u._edge = false;
          // F208: a new order wakes a ship that played dead (holdFire)
          if(u.holdFire && !u.silent) u.holdFire = false; }
      }
      break;
    case 'auftrag':
      waveObj = arg;
      // Der Banner liest den Zustand des Feldes; die Erfolgsmeldung des
      // alten Auftrags soll den neuen nicht ueberdecken.
      objWasSet = false; objDoneT = 0; objFailed = false;
      break;
    case 'seite':
      for(const u of byId(arg)) if(u.side!=='enemy') defect(u);
      break;
    case 'raus':
      // a ship in her death roll does not jump any more (v199)
      for(const u of byId(arg)){ if(u.rollT != null) continue; if(!(u.warpOut > 0)) EV_GONE[arg] = (EV_GONE[arg]||0) + 1; u.warpMax = u.warpMax > 1 ? u.warpMax : 100; u.warpOut = u.warpMax; EV_LEFT[arg] = true; }
      break;
    case 'antriebAus':
      // Silvio, 4.12.2026: "nach und nach, nicht jedes gleichzeitig" - a
      // second ship hit within DRIVE_GAP seconds of the last loses hers
      // when the gap is up (tickEvents works the queue).
      if(spawnT < DRIVE_NEXT){ if(DRIVE_Q.indexOf(arg) < 0) DRIVE_Q.push(arg); break; }
      DRIVE_NEXT = spawnT + DRIVE_GAP*TICK_HZ;
      // F174 (M40, Silvio, 4.12.2026: "Dafuer koennten wir deren
      // Engine-Subsysteme gescriptet ausfallen lassen" - "sobald die ersten
      // Schuesse auf ihnen landen"): her engines are knocked out where she
      // is. With an engine subsystem it goes the way a shot-out one goes
      // (crater, fire, ENGINES DESTROYED); without one she is simply held.
      for(const u of byId(arg)){
        if(u.dead || u.warpOut > 0) continue;
        let done = false;
        if(u.subs) for(const sb of u.subs){
          if(sb.id !== 'engines' || sb.dead) continue;
          sb.hp = 0; sb.dead = true; done = true;
          if(typeof dmgCrater === 'function') dmgCrater(u, sb);
          const sp = subPos(u, sb);
          spawnFireball(sp.x, sp.y, 34, 28);
          SUB_MSGS.push({x:sp.x, y:sp.y, txt:sb.label+' DESTROYED', life:300, ml:300, ally:(u.side==='ally')});
        }
        if(!done) SUB_MSGS.push({x:u.x, y:u.y-40, txt:'ENGINES DOWN', life:300, ml:300, ally:(u.side==='ally')});
        u.transit = false; u.crossing = 0; u.escaping = 0; u.vx = 0; u.vy = 0;
        u.still = true; u.minY = u.y; u.maxY = u.y;
        if(typeof plogEvent === 'function') plogEvent(plogName(u)+' lost her engines', 'bad');
      }
      break;
    case 'heilen': {
      // Docking repair missions: each transport that makes it in sets the
      // hull a step higher. Defend badly and the wait gets longer.
      const ht = byId(arg)[0];
      if(ht){ ht.hp = Math.min(ht.maxHp, ht.hp + ht.maxHp*0.25);
              SUB_MSGS.push({x:ht.x, y:ht.y-40, txt:'HULL REPAIRED',
                             life:150, ml:150, ally:true, tone:'good'});
              if(ht.hp >= ht.maxHp*0.999){
                ht.warpMax = ht.warpMax > 1 ? ht.warpMax : 100; ht.warpOut = ht.warpMax;
                // An enemy repaired and gone has left, not been destroyed.
                if(ht.side!=='ally' && ht.uid){ EV_FLED[ht.uid] = true; ht.fleeFree = false; }
                SUB_MSGS.push({x:ht.x, y:ht.y-56, txt:'REPAIRS COMPLETE',
                               life:180, ml:180, ally:true, tone:'good'}); } }
      break;
    }
    case 'jagd':
      waveHunt = arg || '';
      // Die Zuweisung gilt fuer neue Schiffe; die im Feld werden
      // nachgezogen, sonst wirkt der Wechsel erst nach der naechsten Welle.
      for(const o of enemies)
        if(o.type==='fighter'||o.type==='bomber') o.hunter = Math.random()<waveHuntShare;
      break;
    case 'nachschub':
      evReinf = (arg !== 'aus' && arg !== 'ende');
      // v257 (Tombaugh): a faction instead of 'an' - the Lucifer's Shivans
      // in an FS1 mission that runs in the Hammer of Light cycle.
      evReinfFac = FAC_TAG[arg] ? arg : '';
      // F173 (M36, Silvio, 3.12.2026: "wenn die Einstein gefallen ist ...
      // warpen trotzdem bestaendig neue Gegner nach"): 'ende' also drops
      // every hostile still waiting to jump in, queued or held back. 'aus'
      // only stops new wings, and what was queued kept coming as the
      // player made room. Ours (escape pods and the like) still come.
      if(arg === 'ende'){
        const ours = q=>q.type==='ally' || q.type==='protect' || q.type==='allyfi' || q.type==='allybo';
        for(let i=spawnQ.length-1;i>=0;i--) if(!ours(spawnQ[i])) spawnQ.splice(i,1);
        for(const k in EV_HELD){
          EV_HELD[k] = EV_HELD[k].filter(ours);
          if(!EV_HELD[k].length) delete EV_HELD[k];
        }
      }
      break;
    case 'meldung':
      // {saved}: how many protected ships are through so far. "Second
      // freighter is through" named the slot in the convoy, and read wrong
      // once the first had been lost (Silvio, M66).
      notice(String(arg||'').replace('{saved}', protSaved).toUpperCase(), 'info');
      break;
    case 'ende':
      for(let i=spawnQ.length-1;i>=0;i--) spawnQ.splice(i,1);
      evReinf = false;
      break;
    case 'kapern':
      // Taken. She stops fighting and jumps away with her captors - no
      // escape penalty, and her points go to the player as for a kill.
      for(const u of byId(arg)){
        if(u.side==='ally') continue;
        // An installation does not jump. Taken, it stays where it is,
        // stops fighting and becomes part of the scenery.
        if(u.type==='station' || u.captureStay){
          u.captureLock = false; u.captured = true; u.noFire = true;
          u.invuln = true; u.scenery = true; u.noTarget = true;
          u.faction = 'terran';
          EV_TAKEN[arg] = true;
          score += u.pts || 0;
          if(typeof plogEvent === 'function') plogEvent(plogName(u)+' captured', 'good');   // F134
          SUB_MSGS.push({x:u.x, y:u.y-60, txt:'CAPTURED', life:200, ml:200,
                         ally:true, tone:'good'});
          continue;
        }
        u.captureLock = false; u.captured = true; u.fleeFree = true;
        // v323: a ship stopped dead in space (kulisse) before she was
        // taken is scenery, and scenery does not jump - the Dragon of M21
        // stayed lying in the field after her captors had her. Taken, she
        // is a ship again.
        u.scenery = false; u.invuln = false; u.noTarget = false;
        u.escaping = 0; u.fleeT = 0;
        u.warpMax = u.warpMax > 1 ? u.warpMax : 160; u.warpOut = u.warpMax;
        u.warpX = u.x; u.warpY = u.y;
        EV_TAKEN[arg] = true;
        score += u.pts || 0;
        if(typeof plogEvent === 'function') plogEvent(plogName(u)+' captured', 'good');   // F134
        SUB_MSGS.push({x:u.x, y:u.y-40, txt:'CAPTURED', life:200, ml:200,
                       ally:true, tone:'good'});
      }
      break;
    case 'ziel':
      // The mission's own objective, in words. Announced by a card and
      // kept in the line under the bar.
      missionObj = String(arg || '').toUpperCase();
      missionObjMeta = evMeta(ev);          // F148: what its button needs
      missionObjUsed = true;
      break;
    case 'zielerfuellt':
    case 'zielverfehlt':
      missionObj = '';
      missionObjUsed = true;
      objAnnounce(ev.w==='zielerfuellt' ? 'OBJECTIVE COMPLETE' : 'OBJECTIVE FAILED',
                  String(arg || '').toUpperCase(),
                  ev.w==='zielerfuellt' ? 'done' : 'fail');
      if(ev.w==='zielerfuellt' && typeof mlogKeepBonus === 'function') mlogKeepBonus();
      break;
    // F112 (v293): a bonus or a second objective of its own, beside the
    // main one (keep:true - a bonus that is won with the main objective)
    case 'bonus':      objMeta(evMeta(ev)); mlogSide('bonus', arg, ev.keep); break;
    // F149: 'fuer' names the objective a result is meant for, so a mission
    // with two of them open cannot settle the wrong one.
    case 'bonusOk':    mlogSideResult('bonus', 'done', arg, ev.fuer); break;
    case 'bonusFail':  mlogSideResult('bonus', 'fail', arg, ev.fuer); break;
    case 'nebenziel':  objMeta(evMeta(ev)); mlogSide('neben', arg); break;
    case 'nebenOk':    mlogSideResult('neben', 'done', arg, ev.fuer); break;
    case 'nebenFail':  mlogSideResult('neben', 'fail', arg, ev.fuer); break;
    // F148 (Silvio, 25.11.2026): a counted objective is judged by its own
    // tally when the group is through - all of them green, some of them
    // yellow, none of them red. Written once here, for every mission.
    case 'nebenEnde':  mlogSideEnd('neben', arg, ev.fuer); break;
    // F211 (M4, Silvio 17.12.2026: "Freighters (0/2)"): the same for a bonus
    case 'bonusEnde':  mlogSideEnd('bonus', arg, ev.fuer); break;
    // F149: the same for the main objective of a mission - full, partial or
    // failed by its own tally (the convoy missions).
    // F149: write a note for later ('gemerkt' reads it). For a state that
    // is gone by the time the mission is judged.
    case 'merken':     EV_FLAG[String(arg||'')] = true; break;
    case 'zielEnde': {
      // einmal: only if the main order is still open (M53: judged at the last
      // scan, the withdrawal must not announce it a second time).
      if(ev.einmal && typeof mlogOpen === 'function' && !mlogOpen()) break;
      missionObj = '';
      missionObjUsed = true;
      const _st = (typeof mainTallyState === 'function') ? mainTallyState() : 'done';
      objAnnounce(_st==='done' ? 'OBJECTIVE COMPLETE'
                  : (_st==='part' ? 'PARTIAL SUCCESS' : 'OBJECTIVE FAILED'),
                  String(arg || '').toUpperCase(), _st);
      if(_st==='done' && typeof mlogKeepBonus === 'function') mlogKeepBonus();
      break;
    }
    // F149 (Silvio, 26.11.2026): a hint in the bar that reinforcements may
    // be called. Not an objective: a click opens the call menu and it goes
    // once support has been called.
    case 'rufHinweis': objMeta(evMeta(ev)); mlogSide('ruf', arg); break;
    // F149 (Silvio, 26.11.2026): a hint in the bar that is not an order and
    // has no result of its own - "Hold out!" while an invulnerable ship
    // burns the field down. A click targets whatever its 'zu' names, and it
    // stays out of the pause screen like the support hint.
    case 'hinweis':    objMeta(evMeta(ev)); mlogSide('tipp', arg); break;
    // F214 (M7, Silvio 17.12.2026: the Hold out button): a hint leaves the
    // bar again once what it pointed at is over. arg: its text, empty for all.
    // F216 (M13, Silvio 18.12.2026: "viel besser, wenn die nach und nach an der
    // Pinnacle andocken und man sie solange beschuetzen muss"): ships fly into
    // the hangar of a ship in the field, the way the escape pods do (podFly) -
    // a2 'I1+I2+I3>P1': who goes, and the ship whose bay takes them. They keep
    // their own speed and turn (landOwn); once inside they count as gone (EV_LEFT).
    case 'landen': {
      const _lp = String(arg||'').split('>'), _into = _lp[1] || '';
      if(_into) for(const _id of _lp[0].split('+')) for(const u of byId(_id)){
        if(u.dead || u.warp > 0 || u.warpOut > 0 || u.landOn) continue;
        u.landOn = _into; u.landAimed = false; u.landOwn = true;
        u.bayIx = null; u.cs = u.cs || 0;
        u.minY = HUD_H+20*FIELD_K; u.maxY = MH-20*FIELD_K;
      }
      break;
    }
    case 'hinweisAus': {
      const _t = String(arg||'').trim().toUpperCase();
      for(const o of MLOG.objs) if(o.side === 'tipp' && o.st === 'open' && (!_t || o.txt === _t)){ o.st = 'done'; o.stT = fc; }
      break;
    }
    // F164 (M34, Silvio 2.12.2026): the mission clock as a button of its own
    // in the bar, red, counting down. It is no order: it stays out of the
    // pause screen (the clock has its own row there) and leaves the bar the
    // moment the clock stops or runs out.
    case 'uhrKnopf':   objMeta(evMeta(ev)); mlogSide('uhr', arg); break;
    // v249: a partial success, in yellow (the Plato lost, her crew
    // away - FS1 M5).
    case 'zielteil':
      missionObj = '';
      missionObjUsed = true;
      objAnnounce('PARTIAL SUCCESS', String(arg || '').toUpperCase(), 'part');
      break;
    case 'feuerFrei':
      // STR round 3 (M49): the Hope's guns were locked until the repair
      // began (the original's turret-free-all).
      for(const u of byId(arg)) u.noFire = false;
      break;
    case 'losfahren':
      // STR round 3 (Bad Blood): a parked ship of ours (holdCross) sets off
      // for her node or her edge. Several ids with '+'.
      for(const id of String(arg||'').split('+')) for(const u of byId(id)){
        if(!u.holdCross || u.dead) continue;
        u.crossing = u.holdCross; u.holdCross = 0;
        if(u.toNode){ u.minY = HUD_H+20*FIELD_K; u.maxY = MH-20*FIELD_K; }
      }
      break;
    case 'fliehen':
      // v253: these ships run now, as if fired on (all three freighters
      // set off when one is hit, Shieldbreaker). Several ids with '+'.
      for(const id of String(arg||'').split('+')) for(const u of byId(id)){ u.wasHit = true; u.fleeGo = true; }
      break;
    case 'fluchtUhr': {
      // F195 (M54): a jump clock for a ship, 'id:seconds'. When it runs out the
      // ship jumps away; with her navigation destroyed the clock stands
      // still (runFlee), so the jump drive is what the player has to shoot.
      const _p = String(arg||'').split(':');
      for(const u of byId(_p[0])){ if(u.fleeT > 0 || u.warpOut > 0) continue; u.fleeT = (parseFloat(_p[1])||60)*TICK_HZ; }
      break;
    }
    case 'opfer':
      // v253: her own side wants her dead before we take her - their fire
      // now bites into her, past the capture lock (Shieldbreaker).
      for(const u of byId(arg)) u.prey = true;
      PREY_ON = true;
      break;
    case 'markieren':
      // v253: the mission mark of a ship changes. a2 is 'id:word' (word
      // disable, destroy or protect); 'id:' takes the mark off.
      { const mk = String(arg||'').split(':');
        if(mk[1]) EV_MARK[mk[0]] = mk[1]; else delete EV_MARK[mk[0]]; }
      break;
    // M56: a large piece of the Boadicea's shell breaks away. Rock-coloured
    // debris thrown out from her hull, more with each stage.
    case 'brocken':
      for(const u of byId(arg)){
        // Chunks of the shell break away stage by stage (drawn by the 3D
        // field, f3dChunkMat); dust and sparks go with them.
        const _k = u._chunkStage || 0; u._chunkStage = _k + 1;
        const _n = [8][_k] || 0;   // Silvio 13.12.2026: all parts break away at once
        const _t = ((typeof performance !== 'undefined') ? performance.now() : Date.now())/1000;
        u._chunkT = u._chunkT || {};
        u._chunkOrder = u._chunkOrder || [0,1,2,3,4,5,6,7].sort(function(){ return Math.random()-0.5; });
        for(let j=0;j<_n;j++) u._chunkT[u._chunkOrder[j]] = _t;
        for(let k=0;k<3;k++){
          const a = Math.random()*Math.PI*2, r = 150*FIELD_K*Math.random();
          spawnDebris(u.x+Math.cos(a)*r, u.y+Math.sin(a)*r, 70, 150,130,110, 90,80,70, true);
          spawnDebris(u.x+Math.cos(a)*r, u.y+Math.sin(a)*r, 25, 255,200,120, 160,100,50, true);
        }
        if(typeof spawnSmoke==='function') spawnSmoke(u.x, u.y, 12);
      }
      break;
    case 'innenAus':
      // M56: the Iceni is drawn INSIDE the Boadicea's shell (in its depth), the
      // model's own frigate is left out. When the shell breaks away she is
      // bare, and she jumps out like any ship (Silvio, 13.12.2026).
      for(const u of byId(arg)){ u._innerGone = true;
        for(const ic of byId('IC')){ ic.depthHost = u; ic.noDraw = false; } }
      break;
    case 'fokusAus':
      // FS2 round 1 (M58): the Azazel fired on the Vigilant alone; with her gone
      // she shoots at everything like any armed ship (fireOnly and beamFocus off).
      for(const id of String(arg||'').split('+')) for(const u of byId(id)){ u.fireOnly = false; u.beamFocus = ''; }
      break;
    case 'rammen': {
      // FS2 round 2 (M66): a hostile capital ship goes on a ram course for the
      // nearest big ship of ours ('id:speed'). Without engines she cannot.
      const _r = String(arg||'').split(':');
      for(const u of byId(_r[0])){ u.capRam = parseFloat(_r[1])||1.0; u.noFlee = true; u.targetX = null; u.still = false; }
      break;
    }
    case 'schonen':
      // FS2 round 2 (M66): our ships leave her alone from here on, whatever
      // hit her before (the trap cruisers at the bottom of their hull).
      for(const u of byId(arg)){ u.spare = true; u.wasHit = false; }
      break;
    case 'fokus': {
      // FS2 round 2 (M62): the ship's guns are tied to a new list, 'id:list'
      // (the Ravana goes for the Delacroix first, then the Champion).
      const _f = String(arg||'').split(':');
      for(const u of byId(_f[0])){ u.beamFocus = _f[1]||''; u.fireOnly = !!_f[1]; }
      break;
    }
    case 'andocken':
      // FS2 round 1 (M55): the convoy that was told to wait (dockLater) is
      // given its dock order now. Several ids with '+'.
      for(const id of String(arg||'').split('+')) for(const u of byId(id)){
        if(!u.dockPlan || u.dead) continue;
        setDockOrder(u, u.dockPlan); u.dockPlan = null;
      }
      break;
    case 'abdocken':
      // v257 (Tombaugh): a ship held on her dock (dockStay) casts off and
      // sets off the way she came; one still on her way in gives up the dock.
      for(const u of byId(arg)){
        u.dockStay = false; u.dockedOn = null; u.dockTo = null; u.dockRes = null;
        u.crossing = u.crossAfter || -0.38;
        // F99 (v283): she first slides back out along the dock path, then
        // turns and goes (dkCastOffStep in tickCrossGuards). F156: a hull
        // bound for a node turns herself from here on (dkSteersHerself).
        if(!dkCastOff(u)) dkCastOffTurn(u);
      }
      break;
    case 'freigeben':
      // The capture is off - her captors are gone. Now she can die. The
      // same for a ship that was only held alive (noKill).
      // FS2 round 2 (M66): also a ship the escorts were told to spare.
      for(const u of byId(arg)){ u.captureLock = false; u.keepAlive = false; u.spare = false; }
      break;
    case 'ruf':
      // From now on this ship no longer blocks the support call.
      for(const u of byId(arg)) u.callsOk = true;
      break;
    case 'timer': {
      const parts = String(arg||'').split('|');
      missionTimer = {end: spawnT + (parseFloat(parts[0])||60)*TICK_HZ,
                      total: (parseFloat(parts[0])||60)*TICK_HZ,
                      label: String(parts[1]||'TIME').toUpperCase(),
                      // F89: 'secs|label|ID' hangs the clock on a ship, whose
                      // corners then run grey like a flight
                      ship: parts[2] ? String(parts[2]).trim() : ''};
      break;
    }
    case 'neuerAnlauf': {
      // The Lucifer dropped out of subspace (M75, Silvio v176): she needs
      // several jumps to leave the nebula, so the fleet intercepts her next
      // one. A fresh start of the fight - her destroyed reactors stay
      // destroyed - for points, not lives. arg: 'seconds|timer label'.
      const parts = String(arg||'').split('|');
      score = Math.max(0, score - MISSED_JUMP_PENALTY);
      missedJumps++;
      plogEvent('the lucifer dropped out of subspace (-'+MISSED_JUMP_PENALTY+')', 'bad');
      notice('THE LUCIFER DROPPED OUT OF SUBSPACE - INTERCEPT HER NEXT JUMP', 'bad');
      // Into the next jump: a short white flash, the field cleared.
      whiteOut = Math.round(WHITEOUT_T*0.6);
      for(let i=enemies.length-1;i>=0;i--){
        const e = enemies[i];
        if(e.type==='fighter' || e.type==='bomber') enemies.splice(i,1);
      }
      eBullets.length = 0; pBullets.length = 0;
      player.hp = player.maxHp;
      player.x = MW*0.18; player.y = MH*0.5; player.vx = 0; player.vy = 0;
      // A ship that drifts on the clock starts again from the right.
      for(const e of enemies) if(e.subDrift){ e.subX0 = MW*SUB_DRIFT_X0; e.subK0 = 0; e.subV = 0; e.subOff = 0; }
      missionTimer = {end: spawnT + (parseFloat(parts[0])||150)*TICK_HZ,
                      total: (parseFloat(parts[0])||150)*TICK_HZ,
                      label: String(parts[1]||missionTimer.label||'TIME').toUpperCase()};
      break;
    }
    // FS1 round 2 (M7, Silvio 17.12.2026: "genau die 8 gescannten platzen"):
    // the scanned ones among these ids go up one a second, in the order the
    // player scanned them (a2: the ids, b: seconds between, default 1)
    case 'kette': {
      const pool = evIds(arg), gap = (ev.b || 1)*TICK_HZ;
      let k = 0;
      for(const id of evScanFirst(pool, ev.n)) if(byId(id).length)
        EV_CHAIN.push({id:id, at:spawnT + (++k)*gap});
      break;
    }
    // FS1 round 2 (M7): the ones of these ids still unscanned and alive take
    // the ids <prefix>1, <prefix>2 ... (a2 'K1+K2+...>R'), so the order for
    // the remaining cargo can name and count them
    case 'umbenennen': {
      // With the count n of its trigger: all but the first n scanned (two scans
      // finished in one step must not leave the order short of a ship).
      const pr = String(arg||'').split('>'), pool = evIds(pr[0]);
      const first = ev.n ? evScanFirst(pool, ev.n) : null;
      let k = 0;
      for(const id of pool){
        if(first ? first.indexOf(id) >= 0 : noteScanned(id)) continue;
        const l = byId(id).filter(function(u){ return !u.dead && (first || !u.scanned); });
        if(!l.length) continue;
        const nid = pr[1] + (++k);
        for(const u of l) u.uid = nid;
        EV_SEEN[nid] = true;
        if(EV_MARK[id]) EV_MARK[nid] = EV_MARK[id];
      }
      break;
    }
    case 'zerstoeren':
      // Blown up where she is (the Iceni's self-destruct, M70).
      for(const u of byId(arg)){
        u.keepAlive = false; u.captureLock = false; u.invuln = false;
        // FS1 round 4 (M18, Dobbs and Stern): a ship of ours blown up by the
        // mission is no loss the player let happen - no guard penalty.
        if(u.side === 'ally') u.guard = false;
        u.hp = 0;
        if(u.side !== 'ally'){ const k = enemies.indexOf(u); if(k>=0) killEnemy(u, k, false, false); }
      }
      break;
    case 'timerStopp':
      missionTimer = {end:0, label:''};
      break;
    case 'mehr':
      // The enemy escalates (v163, M61): one more small craft at a time
      // (or the number given) and the reinforcement wings come quicker.
      waveLive = Math.min(LIVE_SMALL_MAX, waveLive + (parseInt(arg,10) || 1));
      evReinfGap = Math.max(EV_REINF_GAP_MIN, Math.round(evReinfGap*0.8));
      break;
    case 'auffliegen':
      // Blows the player's cover from an event (M22): scanning what gives
      // her away does the same as a hit on one of theirs.
      blowCover();
      break;
    case 'abzug':

      // The enemy has what it came for and withdraws: everything still
      // here jumps out where it is. Nothing more comes, nothing held back
      // is sent in afterwards, and no jump costs points.
      for(let i=spawnQ.length-1;i>=0;i--) spawnQ.splice(i,1);
      evReinf = false;
      EV_HELD = {};
      EV_REPL = {};
      // F153: every order still open gets its result first. Marking the
      // events done below would otherwise take away the one chance it had
      // to turn green or red (F150, the Nelson).
      if(typeof mlogCloseOpen === 'function') mlogCloseOpen();
      // The script is over: nothing still waiting in it may hold the wave,
      // a mission clock included (v177).
      for(const x of EV) x.done = true;
      missionTimer = {end:0, label:''};
      for(let i=enemies.length-1;i>=0;i--){
        const e = enemies[i];
        if(e.dead || e.scenery || e.invuln || e.warpOut>0 || e.type==='asteroid') continue;
        // FS1 round 2 (M7): cargo standing in a depot has no drive to jump
        // with - it stays where it is, as scenery, and no longer holds the wave
        if(e.type==='container' && !e.rideId){ e.scenery = true; continue; }
        // Still coming out of its vortex: it simply does not arrive. Turned
        // round inside it, the hull popped up whole to jump out (v177, M80).
        if(e.warp>0){ if(e.uid) EV_LEFT[e.uid] = true; enemies.splice(i,1); continue; }
        e.fleeFree = true; e.keepAlive = false; e.escaping = 0; e.fleeT = 0;
        e.withdrawn = true;
        e.warpOut = e.warpMax = (e.type==='fighter'||e.type==='bomber') ? 70 : 160;
        e.warpX = e.x; e.warpY = e.y;
        if(e.uid) EV_LEFT[e.uid] = true;
      }
      // F143 (M28): our own small craft still inside their vortex do not
      // arrive either. A wing launched by one of our destroyers a moment
      // before the withdrawal used to pop out whole and jump straight back
      // out behind the ship it came from (Silvio, 25.11.2026).
      for(let i=allies.length-1;i>=0;i--){
        const a = allies[i];
        if(a.warp > 0 && a.small && !a.guard) allies.splice(i,1);
      }
      break;
    case 'absprung': {
      // F163 (Silvio, 1.12.2026): the player may now leave through this
      // node, and a hint button in the bar counts the distance down for him
      // (objBarLabel). 'tipp' keeps it out of the pause screen and out of
      // the order colours - it is no order (F149/F151).
      playerJumpNode = String(arg||'');
      const _jn = (typeof jnById === 'function') ? jnById(playerJumpNode) : null;
      objMeta(Object.assign(evMeta(ev), {knoten: playerJumpNode}));
      mlogSide('tipp', (_jn && _jn.label) ? _jn.label : 'jump node');
      break;
    }
    case 'aufdecken':
      // F173 (M36, the Einstein): she comes up on the sensors. From here on
      // she can be locked, aimed at and hit like any ship of ours. On a
      // scanned freighter (M39, the pirates) the lock comes free as well -
      // a scan target is cargo and cannot be locked until then.
      for(const u of byId(arg)){ u.hidden = false; u.noTarget = false; u.unarmed = false;
        // STR round 3 (M45): a veiled ship takes hits from here on.
        if(u.veil){ u.veil = false; u.invuln = false; } }
      break;
    case 'abwerfen':
      // FS1 round 4 (M18, jettison-cargo of the original): a freighter lets
      // go of the cargo she carries where she is. It stays a container of
      // its own - targetable, scannable, dockable - the way the cargo of a
      // 'loose' freighter stays standing where she died (tickRiders).
      for(const f of byId(arg)){
        for(const c of enemies.concat(allies)){
          const onHer = (c.rideId && c.rideId === f.uid) || c.carrier === f;
          if(!onHer || c.dead) continue;
          c.rideId = null; c.carrier = null; c.carried = false;
          c.vx = 0; c.vy = 0; c.warpOut = 0;
          c.warpX = c.x; c.warpY = c.y; c.minY = c.y; c.maxY = c.y;
          c.still = true; c.scenery = false;
          if(c.uid) EV_FLAG['abgeworfen:'+c.uid] = true;
          SUB_MSGS.push({x:c.x, y:c.y-24, txt:'CARGO DROPPED', life:170, ml:170, ally:true, tone:'good'});
        }
        if(f.dockedTo){ f.dockedTo = null; f.hasCargo = false; }
      }
      break;
    case 'absetzen':
      // F173 (M38): a freighter sets down the container she carries where
      // she is - at the Rosetta - and leaves it standing there. It is
      // delivered, so it no longer holds the wave open or counts as lost.
      for(const f of byId(arg)){
        for(const c of enemies.concat(allies)){
          const onHer = (c.rideId && c.rideId === f.uid) || c.carrier === f;
          if(!onHer || c.dead) continue;
          c.rideId = null; c.carrier = null; c.carried = false;
          c.vx = 0; c.vy = 0; c.still = true; c.minY = c.y; c.maxY = c.y;
          c.guard = false; c.scenery = true; c.lostCounted = true;
          c.warpOut = 0; c.warpX = c.x; c.warpY = c.y;
          if(c.uid) EV_FLAG['abgesetzt:'+c.uid] = true;
          c._setBy = f;
          // Silvio (3.12.2026): the cargo stays with the ship it was set
          // down for - it does not jump out at the end of the wave.
          c.stay = true;
          SUB_MSGS.push({x:c.x, y:c.y-24, txt:'CARGO DELIVERED', life:170, ml:170,
                         ally:true, tone:'good'});
        }
        if(f.dockedTo){ f.dockedTo = null; f.hasCargo = false; }
        // Silvio, 3.12.2026: "Hier waere es schoen, wenn die Frachter
        // anhalten und nach unten schweben, sodass die Kiste stehen bleibt wo
        // sie ist und der Frachter seine Fahrt nach Beendigung des Schwebens
        // nach unten wieder aufnimmt." She lets go where she stands, sinks
        // clear of it on the cast-off path (dkCastOffStep, straight down) and
        // only then goes on her way (crossAfter) to the edge of the field.
        if(f.side === 'ally' || allies.indexOf(f) >= 0){
          let h = 0;
          for(const c of enemies.concat(allies))
            if(c.uid && EV_FLAG['abgesetzt:'+c.uid] && c._setBy === f)
              h = Math.max(h, (dkHas(c) ? dkDepthOf(c, 0) : (IMGS[c.img] ? IMGS[c.img].height*c.sc : 30)));
          f.dockStay = false; f.dockedOn = null; f.dockTo = null; f.dockRes = null;
          f.vx = 0; f.vy = 0;
          // v420 (Silvio: "fliegen sie mit Ultraspeed"): she goes on at the
          // pace she came in at (dockSpd, scaled with the field as there).
          f.crossing = f.dockSpd ? f.dockSpd*FIELD_K : (f.crossAfter || 0.38);
          f._dkOut = {vx: 0, vy: 1, left: h*1.15 + 4};
        }
      }
      break;
    case 'sichern':
      // F173 (M39): the reinforcements are here - every container still
      // standing is safe now, as much as one our freighters carried off.
      for(const id of String(arg||'').split('+'))
        if(id && byId(id).length > 0) EV_FLAG['secured:'+id] = true;
      break;
    case 'kulisse':
      // Out of the fight: she stays, but no longer shoots and no longer
      // counts for the end of the wave (the NTF keeps her).
      for(const u of byId(arg)){
        u.captureLock = false; u.noFire = true; u.invuln = true;
        u.scenery = true; u.noTarget = true;
        // A runner stopped this way stays stopped and no longer holds the
        // wave open as an escape still under way (M64).
        u.escaping = 0;
      }
      break;
  }
}

// Ein Schiff im Anflug, das sein Ziel wirklich beruehrt, schlaegt ein.
// Geprueft wird gegen das Ziel, das es sich gesucht hat - nicht gegen
// alles, sonst rammt ein Bomber auf dem Rueckweg seinen eigenen Fluegelmann.
function tickRamming(){
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(e.dead || e.warp>0 || e.warpOut>0) continue;
    if(!ramsOnContact(e)) continue;
    if(e.role!=='attack' || e.passT>0) continue;
    const t = smallTarget(e);
    // Nur gegen verbuendete Grosskampfschiffe. Auf den Spieler zu stuerzen
    // waere kein Kamikaze, sondern ein unfairer Treffer ohne Vorwarnung.
    if(!t || t===e || t===player || t.small || t.side!=='ally') continue;
    // Gemessen wurde von Mitte zu Mitte. Ein Zerstoerer ist mehrere hundert
    // Punkte breit, also war der Abstand eines Bombers auf seinem Rumpf zur
    // Mitte des Schiffes nie unter 26 - der Bomber flog hinueber und nichts
    // geschah. Beruehrung heisst Rumpf an Rumpf, waagerecht und senkrecht
    // getrennt geprueft wie beim rammenden Grosskampfschiff.
    if(!hullsTouch(e, t, RAM_OVERLAP)) continue;
    const pct = (e.type==='bomber') ? RAM_PCT_BOMBER : RAM_PCT_FIGHTER;
    if(t===player){
      const dm = Math.max(1, Math.round(player.maxHp*pct));
      plogSrc('rammed', e);
      if(player.sh>0){ const abs=Math.min(player.sh,dm); player.sh-=abs;
        player.shDelay=90; player.shHit=SH_FLASH; shieldHit(e.x,e.y);
        if(dm>abs){ player.hp-=dm-abs; hullHit(e.x,e.y); } }
      else { player.hp-=dm; hullHit(e.x,e.y); }
      if(player.hp<=0) playerDie();
    } else {
      const dm = Math.max(1, Math.round(impactBase(t)*pct));
      t.hp -= dm; hullHit(e.x, e.y);
    }
    ramBlast(e);
    // Vom Feld nehmen, hier und sofort, genau wie tickCapRam() es mit
    // seinem Rammer tut. Die Aufraeumschleife raeumt ihn nicht mehr weg:
    // sie greift nur bei e.hp<=0 UND NICHT e.dead, und ramBlast setzt
    // beides. Blieb er stehen, war er ein Geist - ohne Winkel, nicht
    // abschiessbar, nicht mitgezaehlt, aber weiter fliegend und feuernd.
    enemies.splice(i, 1);
  }
}
// Eigene Explosion: da geht ein Schiff mit Bomben an Bord hoch. Groesser
// als der uebliche Bombertod, mit Ring und heller Mitte.
function ramBlast(e){
  // Korvettenprofil statt Bomberprofil: da geht Munition mit hoch.
  triggerExpl(e.x, e.y, 'corvette', e.faction, e);
  spawnShock(e.x, e.y, 118, 2.0, 0.015);
  addShake(4, 18);
  for(let k=0;k<26;k++){
    const a = Math.random()*Math.PI*2, s = 1.6+Math.random()*3.4;
    PARTS.push({x:e.x, y:e.y, vx:Math.cos(a)*s, vy:Math.sin(a)*s,
                life:(22+Math.random()*22)|0, ml:0, sz:1.4+Math.random()*1.8,
                clr:(k%3===0)?'#ffffff':'#ffcc44'});
  }
  // Beide Marken setzen und das Schiff dem Aufrufer zum Entfernen
  // ueberlassen: wer ramBlast ruft, nimmt es danach selbst aus enemies.
  e.dead = true; e.hp = 0;
}

// A replaced unit is sent in again once it has been destroyed - not when it
// jumped or was taken - and nothing of it is still on its way.
function tickReplace(){
  for(const id in EV_REPL){
    const r = EV_REPL[id];
    if(!evSeen(id) || byId(id).length || EV_LEFT[id] || EV_FLED[id] || EV_TAKEN[id]) continue;
    if(spawnQ.some(function(q){ return q.uid===id; })) continue;
    r.hp *= r.mul;
    const q = [];
    scriptUnit(Object.assign({}, r.u, {wait:false, t:0, hp:r.hp}), currentFaction, q);
    for(const e of q){ e.time = spawnT + 1; spawnQ.push(e); }
    spawnQ.sort(function(a,b){ return a.time-b.time; });
  }
}
// Which effects lostMax may hold back: the ones that announce an outcome.
// Everything else is machinery - a wave that ends, a ship that leaves,
// reinforcements that stop - and holding that back loses the mission's end
// (F13, M68). zielverfehlt is not in here either: a failure card after a
// failure is the point.
const EV_LOST_GUARDS = {zielerfuellt: true, meldung: true};
function tickEvents(){
  // F163 (Silvio, 1.12.2026): "erst wenn der Spieler im Knoten angekommen
  // ist, sollte der automatische Absprung passieren." No key and no click -
  // he flies in and he is gone, and the mission ends the way a withdrawal
  // ends it. His own vortex is the one every mission already draws for him
  // when it is over (drawJumpVortex), and it opens where he is standing:
  // inside the node.
  if(playerJumpNode && !waveOver && GS === 'playing' && player.hp > 0 &&
     typeof jnAt === 'function' && jnAt(player.x, player.y, playerJumpNode, JN_IN)){
    playerJumpNode = '';
    // The very same effect the script uses to end a mission ('abzug'), fired
    // here with no event behind it. Kept as one call and not as a copy of
    // its body: endsim reads out of the source which effect switches the
    // reinforcements off and clears the clock, and a body moved out of the
    // case is a body it can no longer see.
    evFire({w:'abzug'});
  }
  // TAG marks run down (v169).
  for(const e of enemies) if(e.tagT>0) e.tagT--;
  // F211: how long the field has been free of foes (trigger feldFrei)
  const _foe = enemies.some(function(e){ return !e.dead; })
            || spawnQ.some(function(q){ return q.type!=='protect' && q.type!=='allyfi' && q.type!=='allybo'; });
  FIELD_FREE_T = _foe ? 0 : FIELD_FREE_T + 1;
  const _foeK = enemies.some(function(e){ return !e.dead && e.type !== 'container'; })
            || spawnQ.some(function(q){ return q.type!=='protect' && q.type!=='allyfi' && q.type!=='allybo' && q.type!=='container'; });
  FIELD_FREE_K = _foeK ? 0 : FIELD_FREE_K + 1;
  // Ort mitschreiben, solange die Schiffe noch da sind.
  // F211: with the way her nose points, for an arrival behind her (atBack)
  const _nose = o => (o.head != null) ? o.head : (typeof ordNose === 'function') ? ordNose(o) : null;
  for(const e of enemies) if(e.uid) EV_POS[e.uid] = [e.x, e.y, _nose(e)];
  for(const a of allies)  if(a.uid) EV_POS[a.uid] = [a.x, a.y, _nose(a)];
  // FS1 round 2 (M7: Arjuna arrives ahead of Alpha 1): 'at' may name the player
  if(player && !player.dead && player.hp > 0) EV_POS.player = [player.x, player.y, (player.head != null) ? player.head : 0];
  for(const list of [enemies, allies]) for(const e of list)
    if(e.uid && !e._lbl && EV_LABEL[e.uid]){ e.label = EV_LABEL[e.uid]; e._lbl = true; }
  tickReplace();
  // FS1 round 2 (M7): the chain of blasts set going by 'kette'
  while(EV_CHAIN.length && spawnT >= EV_CHAIN[0].at) evFire({w:'zerstoeren', a:EV_CHAIN.shift().id});
  // F174 (M40): drives held back by antriebAus go one at a time.
  if(DRIVE_Q.length && spawnT >= DRIVE_NEXT) evFire({w:'antriebAus', a:DRIVE_Q.shift()});
  if(!EV.length && !evReinf) return;
  for(const ev of EV){
    if(ev.done) continue;
    // v240: a ship already sent in by another event is not sent in twice.
    // Without this the 'at the latest after 30 s' of a wing that came early
    // kept the mission open on an empty field until the 30 s were up.
    if(ev.w==='einwarpen' && !EV_HELD[(ev.wa!=null) ? ev.wa : ev.a]){ ev.done = true; continue; }
    // lostMax: only while no more protected ships than this are lost - a
    // success card must not follow a failure (M65).
    //
    // It guards the CARD, not the machinery. It used to guard every effect,
    // and in M68 that left the mission with no end at all: the Setekh
    // carries guard:true, so losing her put protLost at 1, and the only
    // events that switch the reinforcements off and pull the Shivans out
    // carry lostMax:0 - all three locked out for the rest of the mission.
    // The wave wants a clear field, the reinforcements never stop, so the
    // waves never stop either (Silvio, v231). Six missions carry lostMax on
    // such an effect (M63, M65, M68, M69, M79, M80); M68 is the one with no
    // other way out.
    if(ev.lostMax!=null && protLost > ev.lostMax && EV_LOST_GUARDS[ev.w]) continue;
    // d: fire this many seconds after the trigger came true (v177).
    if(ev.at==null){
      // v253: wenn - a second condition that must hold as well.
      // F108 (v309): solange - a condition that must NOT hold. It keeps an
      // event from firing once something else has already happened (M8: the
      // scan no longer asks for a disable on a freighter already dead in
      // space, which swapped her mission mark back to yellow).
      if(!evTrig(ev) || (ev.wenn && !evTrigAll(ev.wenn))) continue;
      if(ev.solange && evTrigAny(ev.solange)) continue;
      if(ev.d){ ev.at = spawnT + ev.d*TICK_HZ; continue; }
    } else if(spawnT < ev.at) continue;
    // F184 (M45, Silvio: bombers kept coming after the Krios had fallen):
    // a call that was already on its way (d) is cancelled if what its
    // solange guards against has happened in the meantime.
    else if(ev.w==='einwarpen' && ev.solange && evTrigAny(ev.solange)){ ev.done = true; continue; }
    ev.done = true;
    evFire(ev);
    // again: the event can fire once more later (the Lucifer's next jump).
    if(ev.again){ ev.done = false; ev.at = null; }
  }
  // Nachschub, solange ein Ereignis ihn eingeschaltet hat. Er haengt nicht
  // an der Uhr, sondern an dem Ereignis, das ihn wieder ausschaltet -
  // deshalb kann eine Welle nicht ablaufen, waehrend der Grund dafuer
  // noch im Feld steht.
  if(evReinf && !jammerAlive()){
    if(evReinfCd>0){ evReinfCd--; }
    else if(liveSmallCount() < smallCap()){
      evReinfCd = evReinfGap;
      const ty = 'fi_' + FAC_TAG[evReinfFac || currentFaction];
      const rp = poolFor(ty);
      const rh = rp ? rnd(rp) : '';     // eine Staffel, ein Rumpf
      const wid = ++wingSeq, sz = WING_MIN + ((Math.random()*(WING_MAX-WING_MIN+1))|0) + wingExtra(rh);
      const ry = H*(0.22+Math.random()*0.56);
      // Ein Drittel der Staffeln springt mitten ins Feld statt am Rand.
      const rx = (Math.random()<0.34) ? (W*0.45+Math.random()*W*0.4) : null;
      for(let k=0;k<sz;k++)
        spawnQ.push({time:spawnT+k*WING_STAGGER, type:ty, spr:rh, wing:wid,
                     x: rx!=null ? rx+(k-(sz-1)/2)*22 : null,
                     y:ry + (k-(sz-1)/2)*WING_SPACING*0.5});
    }
  }
}

// ── Aus einer geschriebenen Welle eine Warteschlange machen ──
function scriptUnit(u, fac, q){
  const n  = Math.max(1, u.n||1);
  const t0 = (u.t||0)*TICK_HZ + 1;
  const put = function(e){
    e.uid = u.id;
    // F98 (v282): each unit keeps its own name - one id shared by three
    // freighters gave all three the last name (Kappa 3)
    // F134: several of one name in a mission are numbered through.
    if(u.label){
      const _k = String(u.label).toUpperCase();
      e.lbl = (LBL_TOT[_k] > 1) ? (_k + ' ' + (LBL_IDX[_k] = (LBL_IDX[_k]||0) + 1)) : _k;
    }
    if(u.hp) e.hpMul = u.hp;
    if(u.hull) e.hullMul = u.hull;
    if(u.wait){ e.delay = e.time - t0; (EV_HELD[u.id]=EV_HELD[u.id]||[]).push(e); }
    else q.push(e);
  };
  const ally = (u.side === 'ally');

  if(CAT_FAC[u.c]){
    // fac on the unit: a third party in the field (M64, NTF stragglers in
    // a Shivan mission). With def.feud the two fight each other too.
    const ty = u.c + '_' + FAC_TAG[(!ally && u.fac) || fac];
    if(u.c==='fi' || u.c==='bo'){
      // n zaehlt Staffeln, nicht Schiffe.
      for(let w=0; w<n; w++){
        const wid = ++wingSeq;
        let sz  = WING_MIN + ((Math.random()*(WING_MAX-WING_MIN+1))|0);
        const yy  = (u.y!=null) ? u.y : H*(0.22+0.5*((w+0.5)/n));
        // Eine Staffel fliegt einen Rumpf. Der Wurf gehoert hierher und
        // nicht in mkEnemy, sonst bekommt jedes Schiff einen eigenen.
        const pool = ally
          ? (u.c==='bo' ? allySmallPool(true, false)
                        : allySmallPool(false, allyRace()==='vasudan'))
          : poolFor(ty);
        const hull = u.spr || (pool ? rnd(pool) : '');
        if(!ally) sz += wingExtra(hull);
        if(u.size) sz = u.size;          // an exact wing (the two Maras, M78)
        // Staffelabstand: 2,6 s waren im Spiel eine Pause, in der nichts
        // passiert. 1,1 s reichen, um sie als getrennte Staffeln zu lesen.
        for(let k=0;k<sz;k++)
          put({time:t0 + w*110 + k*WING_STAGGER,
               type: ally ? (u.c==='bo' ? 'allybo' : 'allyfi') : ty, spr:hull, wing:ally?0:wid,
               y: yy + (k-(sz-1)/2)*WING_SPACING*0.5, x:u.x, rammer:u.ram,
               disguised:u.disguised, scan:u.scan?1:0, scanFirst:u.scanFirst, hurt:u.hurt, noWarp:u.noWarp, noShield:u.noShield, holdFire:u.holdFire, silent:u.silent,
               // v323: a fighter can be a capture target too (M21, the
               // Dragon). capture was carried for capital ships and for
               // freighters, but not here, so the lock never reached her
               // and she was simply shot down.
               // F164 (M34): the wing's own bomb and how many of them it
               // carries. The field copy takes every key one by one, so one
               // left out never reaches the ship and nothing says so (F154).
               bomb:u.bomb, bombs:u.bombs, bombCd:u.bombCd,
               capture:u.capture, noFlee:u.noFlee,
               // F211 (M5): 'at' never reached a fighter or bomber, they came
               // in at the field edge. Only units that also name atBack get
               // it, so the approved missions (Delta in M5, K1, ZE, TH, DE)
               // keep arriving as before
               at:(u.atBack || u.atSide) ? u.at : undefined, atBack:u.atBack, atSide:u.atSide});
      }
    } else {
      // Mehrere Grosskampfschiffe derselben Kennung stehen sonst
      // uebereinander und blockieren sich. Versetzt in Tiefe und Hoehe:
      // hintereinander gestaffelt, jedes in seinem eigenen Hoehenband.
      for(let i=0;i<n;i++){
        const yy = (u.y!=null) ? u.y : H*(0.28+0.44*((i+0.5)/n));
        put(ally
          ? {time:t0+i*140, type:'ally', allyId:u.ally||ALLY_ID[u.spr]||'vas_aten', spr:u.spr,
             crossSecs:u.crossSecs, crossFrom:u.crossFrom, vyMul:u.vyMul, cruiseMul:u.cruiseMul, still:u.still,
             // F160 (M32): a capital ship may be bound for a jump node too.
             // The field copy takes every key one by one, so one left out
             // never reaches the ship and nothing says so (F154).
             toNode:u.toNode,
             crossDir:u.crossDir, defectRun:u.defectRun, noWings:u.noWings,
             faceLeft:u.faceLeft, stay:u.stay, ramFoe:u.ramFoe, ramSpd:u.ramSpd, ramHold:u.ramHold,
             x:u.x, y:u.y, callsOk:u.callsOk, beamDelay:u.beamDelay, guard:u.guard,
             noKill:u.noKill, navProof:u.navProof, noWarp:u.noWarp, home:u.home, hurt:u.hurt, bigBang:u.bigBang,
             // F173 (M36): off every sensor until 'aufdecken'
             hidden:u.hidden,
             // F174 (M40): nobody's target - the Ratna
             ignored:u.ignored,
             // STR round 3 (M45): the Krios with her weapons and engines out.
             subsDown:u.subsDown,
             // STR round 3 (M49): a wreck of ours the player has to scan.
             scan:u.scan?1:0,
             // STR round 3 (M46): a lighter build - the Abydos is a small
             // station, not a destroyer, whatever her class says.
             hullMul:u.hullMul,
             // F184 (M45): every enemy bomber goes for her, not two at a time
             allBombers:u.allBombers,
             // F173 (Silvio, 3.12.2026): the Einstein held off the Dragons
             // on her own; a science cruiser of ours may hold her fire.
             noFire:u.noFire}
          : {time:t0+i*140, type:ty, spr:u.spr||'', y:(u.c==='in'?(u.y!=null?u.y:H*0.5):yy),
             x:u.x, escape:u.escape, invuln:u.invuln, edge:u.edge, capRam:u.capRam,
             escWarp:u.escWarp, capture:u.capture, flee:u.flee, scanSubs:u.scanSubs, bayScan:u.bayScan,
             fleeFree:u.fleeFree, hurt:u.hurt, armed:u.armed, noFlee:u.noFlee,
             noKill:u.noKill, navProof:u.navProof, noWarp:u.noWarp, viaPortal:u.viaPortal, pinY:u.pinY, escLeft:u.escLeft,
             unhurt:u.unhurt,             // FS1 round 2 (M7): the Taranis
             shieldShow:u.shieldShow,     // v461: untouchable but may be hit (test bench m=93)
             scan:u.scan?1:0, scanFirst:u.scanFirst,
             still:u.still, noFlak:u.noFlak, fixY:(u.y!=null),
             // v321: a capital ship could not be told to hold her fire -
             // noFire was carried for a super destroyer (the Lucifer) but
             // dropped here, so the Eva in M20 would have opened up on the
             // player instead of standing off and leaving.
             noFire:u.noFire,
             // F161: three more that never reached a scripted capital ship,
             // the same trap as F154 and the noFire line above. hullMul is a
             // heavier build of the hull, beamFocus and fireOnly bind every
             // one of her guns to one ship (F142) - they were carried for a
             // super destroyer (the Lucifer in M28) but dropped here, so a
             // Demon could neither be made to hold out nor told whom to
             // shoot at.
             hullMul:u.hullMul, beamFocus:u.beamFocus, fireOnly:u.fireOnly,
             // F207: holdFire/silent reached freighters and super destroyers only
             holdFire:u.holdFire, silent:u.silent,
             // FS2 round 2: her beams hit harder (the Ravana in M61, M62)
             beamMul:u.beamMul, subMul:u.subMul,
             // F162 (M33): faceRight, the mirror of faceLeft above.
             faceRight:u.faceRight,
             // STR round 3 (M50): a timed crossing to the right for a hostile
             // cruiser too - without it she came in at the right edge.
             crossSecs:u.crossSecs, crossFrom:u.crossFrom, vyMul:u.vyMul, cruiseMul:u.cruiseMul,
             // F174 (M44): standing in the EMP field until revealed.
             hidden:u.hidden,
             // STR round 3 (M45, the Ymir): no bracket, no radar icon and
             // untouchable until revealed.
             veil:u.veil,
             subs:u.subs, subsDown:u.subsDown, escHit:u.escHit, escDelay:u.escDelay,
             capIndex:(n>1)? i : 0});
      }
    }
    return;
  }

  // A super destroyer by name (the Lucifer, v169). invuln makes her
  // scenery: her shield holds, she counts for nothing at the end.
  if(u.c==='sd'){
    // u.fac (v257): the Lucifer in an FS1 mission that runs under 'hol'.
    put({time:t0, type:'boss_'+FAC_TAG[u.fac||fac], spr:u.spr, y:(u.y!=null)?u.y:H*0.5, x:u.x,
         invuln:u.invuln, still:u.still, fixY:(u.y!=null), noFlee:true, noFire:u.noFire,
         // F126 (v329): her subsystems are scanned the way a cruiser's or
         // a destroyer's are. A juggernaut carries them like any other
         // capital ship (hasSubsystems), only this branch never passed
         // the job on, so scanSubs on her did nothing at all.
         scanSubs:u.scanSubs, bayScan:u.bayScan,
         // STR round 3 (M51, the Hades): no subsystem to target or destroy.
         noSubs:u.noSubs,
         // F195 (M54): she arrives damaged, tougher and with her engines out. The
         // same field-copy trap again: none of the three reached her.
         hullMul:u.hullMul, holdFire:u.holdFire, silent:u.silent, hurt:u.hurt, subsDown:u.subsDown, subMul:u.subMul, noPlayer:u.noPlayer, noShield:u.noShield,
         // M25 (Silvio, 21.11.2026: "warpt die Lucifer zu Missionsstart rein,
         // statt schon da zu stehen"): noWarp was never handed on in this
         // branch, so a super destroyer always came through a vortex.
         noWarp:u.noWarp,
         reactorOnly:u.reactorOnly, scanReactors:u.scanReactors, crossLeft:u.crossLeft,
         gasBeams:u.gasBeams, subDrift:u.subDrift, viaPortal:u.viaPortal, pinY:u.pinY, escLeft:u.escLeft,
         // F164 (M34): the timed crossing to the right. The field copy has
         // been the same trap three times already (F154, F160, F161) - a
         // field that is missing here never reaches the ship, without any
         // message at all.
         crossSecs:u.crossSecs, crossFrom:u.crossFrom, vyMul:u.vyMul, cruiseMul:u.cruiseMul,
         noHold:u.noHold, crossWarp:u.crossWarp, warpT:u.warpT, beamFocus:u.beamFocus, fireOnly:u.fireOnly, beamMul:u.beamMul, stopX:u.stopX, shieldShow:u.shieldShow,
         // F162 (M33): she looks at the Sol node instead of away from it.
         faceRight:u.faceRight,
         // M25: the planet she burns, and her guns held back until the
         // player calls in a capital ship. Dropped here, both did nothing.
         bombard:u.bombard, beamsWhenCalled:u.beamsWhenCalled,
         ghost:u.ghost, crossAfter:u.crossAfter, portalMid:u.portalMid});
    return;
  }
  if(u.c==='ic'){
    // flee: seconds until she jumps. navProof: no navigation subsystem,
    // so the jump cannot be stopped. fleeFree: her escape costs nothing.
    put({time:t0, type:'iceni', spr:'coiceni',
         y:(u.y!=null) ? u.y : H*0.5, x:u.x,
         flee:u.flee, navProof:u.navProof, fleeFree:u.fleeFree,
         still:u.still, fixY:(u.y!=null),
         hidden:u.hidden, noTarget:u.noTarget, noDraw:u.noDraw, big:u.big, invuln:u.invuln,
         escape:u.escape, escWarp:u.escWarp, noKill:u.noKill, engineProof:u.engineProof});
    return;
  }
  const fix = CAT_FIX[u.c];
  if(!fix) return;                     // Klasse noch nicht spawnbar
  for(let i=0;i<n;i++){
    // Brocken streuen ueber das ganze Feld, alles andere bleibt rechts.
    // STR round 3 (Silvio, 11.12.2026: the Elysiums of M50 jumped in exactly on
    // top of each other): a group of freighters or transports on one spot
    // is set side by side, so each hull has a place of its own.
    const _sp = (fix==='freighter' && n>1 && u.y!=null) ? (i-(n-1)/2)*36 : 0;
    const yy = (u.y!=null) ? u.y + _sp
             : (fix==='ast' ? HUD_H+24+Math.random()*(H-HUD_H-48)
                            : H*(0.18+0.64*((i+0.5)/n)));
    // A ship of ours that crosses comes in from the edge it starts at
    // (spawnProtected puts it there); a position in the field made it pop
    // up in the middle (M66).
    const xx = (u.x!=null) ? u.x + ((fix==='freighter' && n>1) ? -i*14 : 0)
             : (ally && u.cross ? null
             : (fix==='ast' ? W*0.18+Math.random()*W*0.78
                            : W*(0.52+0.30*Math.random())));
    // Geschuetze, Container und Brocken stehen seit Wellenbeginn im Feld -
    // sie muessen auch sofort da sein und nicht ueber Sekunden eintropfen.
    const stagger = 0;   // alles steht ab dem ersten Bild da
    if(ally && fix!=='ast')
      put({time:t0+i*70, type:'protect', spr:u.spr,
           fac:allyRace(), noWarp:1, warpIn:u.warpIn,
           x:xx, y:yy, cross:u.cross, at:u.at, atBack:u.atBack, dockTo:u.dockTo, dockHold:u.dockHold,
           dockLabel:u.dockLabel, jumpIfEmpty:u.jumpIfEmpty, dockStay:u.dockStay, dockBeside:u.dockBeside,
           dockLater:u.dockLater,                 // FS2 round 1 (M55): see effect 'andocken'
           stay:u.stay,                           // FS2 round 1: a transport without a jump drive stays
           pickup:u.pickup?1:0, ride:u.ride, slot:u.slot, land:u.land, bay:u.bay,
           from:u.from, toNode:u.toNode,          // F136 (M26)
           dockSpd:u.dockSpd,                     // F173: a slower approach
           dockTake:u.dockTake,                   // F174 (M40): takes the Ratna out
           dockTow:u.dockTow, dockTowVk:u.dockTowVk,   // F215 (M11): tows the Taranis to the node
           big:u.big,                             // F173 (v419): drawn smaller to fit a bay
           loop:u.loop, loopSpd:u.loopSpd,        // F177: the round of &m=92
           repair:u.repair, repPct:u.repPct, repDrones:u.repDrones,     // v275 (F89): Phidias drones
           holdCross:u.holdCross,                // STR round 3 (Bad Blood): parked until 'losfahren'
           hurt:u.hurt,                          // FS1 round 2 (M9): the Andromeda and Omega come in hurt
           scan:u.scan?1:0,                      // FS1 round 4 (M17): sentries of ours the player scans
           hullMul:u.hullMul});                  // F185 (M47): a lighter hull, the bar full
    else
      put({time:t0+i*stagger, type:fix, spr:u.spr||'', fac:u.fac||fac, noWarp:(fix!=='ast' && !u.warpIn)?1:0,   // F93 (v277): warpIn - a late one jumps in   // v253: u.fac, Shivan cargo in an HoL mission
           x:xx, y:yy, scan:u.scan?1:0, escape:u.escape, scanFirst:u.scanFirst,
           still:u.still, escWarp:u.escWarp, fleeFree:u.fleeFree, escDelay:u.escDelay,
           invuln:u.invuln, dockTo:u.dockTo, dockHold:u.dockHold, dockLabel:u.dockLabel,
           scenery:(fix==='ast')?1:0, spread:(fix==='ast')?u.spread:undefined, pickup:u.pickup?1:0,
           capture:u.capture, holdFire:u.holdFire, silent:u.silent, noFlee:u.noFlee, subs:u.subs, escHit:u.escHit, fleeOnly:u.fleeOnly,
           repair:u.repair, repPct:u.repPct, repDrones:u.repDrones,   // v275 (F89): Phidias drones
           ride:u.ride, slot:u.slot, shock:u.shock, subsDown:u.subsDown, spare:u.spare, friend:u.friend, big:u.big,
           // F173: a slower approach (M35, the Aries); a pirate posing as
           // one of our freighters - cargo she carries off is stolen (M39).
           dockSpd:u.dockSpd, thief:u.thief,
           dockLater:u.dockLater,                 // FS1 round 4 (M19): see effect 'andocken'
           // F174 (M40, M41): the Azrael that makes off with the Ratna; cargo
           // that stays where its freighter died; a Shivan ship standing in
           // the EMP field, seen but not on any sensor (M44).
           dockTake:u.dockTake, dockTow:u.dockTow, dockTowVk:u.dockTowVk, loose:u.loose, hidden:u.hidden,
           // F173 (M39): the Chronos hold their fire and read neutral until
           // a scan tells them apart.
           noFire:u.noFire, unarmed:u.unarmed,
           // M59: freighters and cargo come out of the portal, pinned to a lane
           viaPortal:u.viaPortal, pinY:u.pinY, escLeft:u.escLeft, warpIn:u.warpIn});
  }
}

// Freighters follow the containers: one per container, never set by hand.
// Containers someone is sent to fetch are marked as pickups, so one that is
// left behind can be released instead of holding the wave open.
function scriptUnitsResolved(def){
  const us = def.u || [];
  return us.map(function(u){
    const o = Object.assign({}, u);
    const tg = u.dockTo ? us.find(function(x){ return x.id===u.dockTo; }) : null;
    if(tg && tg.c==='fc') o.n = tg.n || 1;
    if(u.c==='fc' && us.some(function(x){ return x.dockTo===u.id; })) o.pickup = true;
    return o;
  });
}

// F159: does this mission bring a capital ship of ours at all - now, later,
// or as something the player has to protect? Read off the unit list, so a
// ship that only jumps in at the end counts from the first second.
const CAP_ALLY_CLASS = {cr:1, co:1, de:1, ju:1};
function missionHasCapitalAlly(def){
  for(const u of (def && def.u) || [])
    if(u.side === 'ally' && CAP_ALLY_CLASS[u.c]) return true;
  return false;
}

function buildScripted(def){
  const q = [];
  evReset();
  // v240: the strand of the mission. Without one it is FS2, as every
  // written mission was until now.
  currentEra  = def.era || 'fs2';
  // F210: the map scale of a rebuilt mission (1 for all others)
  MAP_K = def.mass || 1;
  // F173: STR counts its originals too - the strand's weapon dates
  // (armsStrand) and its era rules need it, and without it an STR mission
  // flew the endless-mode arsenal.
  missionOrig = (currentEra === 'fs1' || currentEra === 'str') ? (def.orig || 0) : 0;
  missionAllyFleet = def.allyFleet || null;
  missionNoCapAnswer = !!def.noCapAnswer;
  for(const u of (def.u||[])) if(u.label) EV_LABEL[u.id] = String(u.label).toUpperCase();
  // F202: each unit's order, read by uid when the ship first flies
  // (ordInit) - no field copy on the many spawn paths can lose it.
  ORD_DEFS = {};
  for(const u of (def.u||[])) if(u.bef && u.id) ORD_DEFS[u.id] = u.bef;
  for(const u of (def.u||[])) if(u.mark) EV_MARK[u.id] = u.mark;
  // F153: how many ships an id stands for, straight from the mission's
  // own list. A wing is one id but three or four fighters, so a tally
  // over ids would read (0/5) while ten of them are already down.
  for(const u of (def.u||[])) EV_PLAN[u.id] = (EV_PLAN[u.id]||0) + (u.n||1)*(u.size||1);
  currentFaction = def.fac;
  waveLive  = def.live || 4;
  waveObj   = def.o || 'clear';
  fleeTotal = 0; fleeEscaped = 0;
  guardWanted=false; guardSpawned=false; guardLost=false; guardGone=false;
  // Schleuse an: die naechste Staffel wartet auf ein freies Feld statt auf
  // die Uhr. Auf einer Querung muss sie aus sein, sonst blockiert die
  // erste Staffel sich selbst - dort gibt es kein freies Feld.
  // v240: the FS1 strand times its wings itself ("at the latest after
  // 30 s", two wings at once), so nothing may hold them back here.
  astAim=false; transitSecs=0; gateWings=!def.crossEnds && !def.feud && currentEra!=='fs1' && currentEra!=='str';   // two sides arrive together in a feud gateWing=0;
  disableTarget=null; waveFeud=!!def.feud;
  astStreamCd = AST_STREAM_MEAN;
  waveMod = def.mod || MOD_NONE;
  // A mission that states its objective in words speaks for itself for
  // the whole wave; the automatic result cards then stay quiet.
  missionObj = String(def.ziel || '').toUpperCase();
  // F148: the mission's own objective may name what its button needs.
  missionObjMeta = def.ziel ? {kurz:def.zielKurz||'', zu:def.zielZu||'', sub:def.zielSub||'', subs:def.zielSubs||'',
                               soll:def.zielSoll||0, zaehl:def.zielZaehl||'',
                               col:def.zielCol||'',
                               // F173 (M39): how many it takes for a partial
                               // success; fewer is a failure
                               teil:def.zielTeil||0} : null;
  briefSet(def);                      // F148: the briefing, if she has one
  if(def.ship) forceShip(def.ship, def.sec);
  if(def.pri) missionPri(def.pri);
  missionObjUsed = !!def.ziel || (def.ev||[]).some(function(e){ return /^ziel/.test(e.w); });
  if(nebulaOn()) nebTint = NEB_TINTS[(Math.random()*NEB_TINTS.length)|0];
  empOut=0; empWarn=0; empNext = waveMod==='emp' ? 1400 : 0;
  BOMB_PORTALS=[]; bombRaidLeft=0; reinfAt=0; reinfDone=true;
  crossDone=0; crossTotal=0; commsCut=false; commsSeen=false;

  escTotal = 0; escGone = 0;
  for(const u of (def.u||[])) if(u.escape) escTotal += (u.n||1);
  waveHunt = def.hunt || '';
  ALLY_SHARE_NOW = (def.allyShare != null) ? def.allyShare : ALLY_TARGET_SHARE;
  waveHuntShare = def.huntShare || HUNT_SHARE;
  waveRespawn = def.respawn || '';
  astStill = !!def.stillRocks;
  astFree = def.rockFree || null;
  // F88 (v267): the wreck keeps clear of where the big ships stand or jump in
  if(typeof f3dWreckAsk==='function') f3dWreckAsk(def.wreck3d, (def.u||[]).filter(function(u){
    return u.x!=null && u.y!=null && u.c!=='fi' && u.c!=='bo' && u.spr; }).map(function(u){
    return {x: u.x*FIELD_K, y: u.y*FIELD_K, r: hullWidth(u.spr)/2}; }));   // F87
  scanUnderFire = !!def.scanUnderFire;
  portalOn = !!def.portal;
  portalIn = !!def.portalIn;
  waveFs1 = !!def.fs1;
  waveNoMara = !!def.noMara;
  waveDisguise = !!def.disguise; disguiseBlown = false;
  waveCoverNeutral = !!def.coverNeutral;   // F174 (M43)
  // F159 (Silvio, 28.11.2026): "wenn die Mission eh einen verbündeten
  // Kreuzer oder Zerstörer enthält, soll es von Anfang an der Mission schon
  // nicht möglich sein, ein Unterstützungsschiff zu rufen." allyReady()
  // already shuts the menu while such a ship stands in the field; it did
  // not shut it in the stretch before one arrives, and that gap is what
  // let the player buy himself an answer he could not fight. A ship the
  // mission brings counts whenever it comes and whether or not it is one
  // the player has to protect.
  waveNoSupport = !!def.noSupport || missionHasCapitalAlly(def);
  // In subspace no shield works (v170): the player's comes back next wave.
  if(waveMod==='subspace' && player.maxSh){
    player._maxShSave = player.maxSh; player.maxSh = 0; player.sh = 0;
  }
  // Subspace bombs at our jammer (v169).
  ssbOn = !!def.ssBombs; ssbCd = 300;
  // A secondary the mission hands out (the TAG in 67): into the last
  // secondary bank, as a FS2 mission would fit it, with a full rack (v186).
  if(def.giveSec){
    const gk = arsenalKey(def.giveSec);
    if(missionSec(gk, true)) notice(secDefP(gk).name.toUpperCase()+' FITTED', 'info');
  }
  if(def.scene) useScene(def.scene);
  // sky (STR round 3, Silvio 11.12.2026: Chasing Shadows and A Friend in Need
  // are the same place): the planets, the sun and the light of a mission come
  // from a fixed seed, so two missions naming the same sky show the same one.
  if(def.sky && typeof rollBodies === 'function'){
    let h = 1779033703; const str = String(def.sky);
    for(let i = 0; i < str.length; i++){ h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    const keep = Math.random;
    let a = h >>> 0;
    Math.random = function(){
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try { usedBodies = []; prevBodies = []; rollBodies(); usedBodies = []; }
    finally { Math.random = keep; }
  }
  // neb (M25): a mission that needs one certain backdrop names it instead
  // of taking whatever was rolled.
  if(def.neb && typeof NEB_DATA !== 'undefined' && NEB_DATA[def.neb]){
    nebCur = def.neb;
    if(typeof NEBS !== 'undefined' && !NEBS[nebCur] && typeof nebLoad === 'function') nebLoad(nebCur);
  }
  if(def.planet) placePlanet(def.planet);     // F69 (v258)
  // nodes (F136, M26): jump nodes of the mission, pure scenery. A ship
  // jumps in or out anywhere inside one of them.
  MISSION_NODES = Array.isArray(def.nodes) ? def.nodes : [];
  // F163: no mission lets the player jump out until one says so.
  playerJumpNode = '';
  CALLED_CAP = false;                          // M25: no escort called yet
  // Ein stehendes Feld wird gesetzt, nicht gespeist. Sonst sammeln sich
  // unbewegliche Brocken ausserhalb des rechten Randes.
  // noRocks: a crossing without the belt feeding rocks into it.
  astStreamCd = (astStill || def.noRocks) ? 1e9 : AST_STREAM_MEAN;
  // Eine geschriebene Querung endet, wenn der Schuetzling drueben ist.
  transitSecs = def.crossEnds ? 1 : 0;
  // F134: ships that share a name are numbered, or the log says the same
  // thing five times over (the escape pods of M24). Counted first, so the
  // first of them is "ESCAPE POD 1" and not the only one without a number.
  LBL_TOT = {}; LBL_IDX = {};
  for(const u of scriptUnitsResolved(def)){
    if(!u.label) continue;
    const k = String(u.label).toUpperCase();
    LBL_TOT[k] = (LBL_TOT[k]||0) + Math.max(1, u.n||1);
  }
  for(const u of scriptUnitsResolved(def)){
    scriptUnit(u, def.fac, q);
    if(u.replace) EV_REPL[u.id] = {u:u, mul:u.replace, hp:u.hp||1};
  }
  EV = (def.ev||[]).map(function(e){
    return {t:e.t, a:e.a, b:e.b, w:e.w, wa:e.wa, bef:e.bef, lostMax:e.lostMax, again:e.again, d:e.d, wenn:e.wenn, solange:e.solange, hold:e.hold,
            // F148: what an objective's button in the bar needs. This copy
            // takes the fields one by one, so a new one has to be named
            // here or it never reaches the event that fires.
            // F154: col and fuer were missing from this copy, so neither
            // ever reached the event. A scan order came out red although
            // the mission set col:'none' (F151), and 'fuer' was ignored, so
            // a result always settled the objective opened last (F149) -
            // exactly the mix-up fuer was written to prevent.
            kurz:e.kurz, zu:e.zu, sub:e.sub, soll:e.soll, zaehl:e.zaehl, keep:e.keep,
            col:e.col, fuer:e.fuer, einmal:e.einmal,
            n:e.n,                                 // FS1 round 2 (M7): 'gescannt' with a count
            ohneKisten:e.ohneKisten,               // F215 (M10): feldFrei without the cargo
            // F163: the jump node a hint button counts down to.
            knoten:e.knoten,
            // F173: the count a partial success needs (evMeta)
            teil:e.teil,
            at:null, done:false}; });
  return q.sort(function(a,b){ return a.time-b.time; });
}

// v263 (F83, Silvio): who the enemy is in a written mission - the faction
// most of its hostile ships fly for, counted ship by ship. The answer to a
// called capital ship (sendCapBombers) comes from them, not from the
// cycle the mission runs under: Shivans in M15, the Hammer of Light where
// the Vasudans are the foe. '' outside a written mission.
let missionFoe = '';
function scriptFoe(def){
  const n = {};
  for(const u of (def.u||[])){
    if(u.side === 'ally' || u.c === 'ast' || u.c === 'fc' || u.c === 'sg' || u.invuln) continue;
    const f = u.fac || def.fac;
    if(!FAC_TAG[f]) continue;
    n[f] = (n[f] || 0) + (u.n || 1)*(u.size || 1);
  }
  let best = '', bn = 0;
  for(const f in n) if(n[f] > bn){ best = f; bn = n[f]; }
  return best;
}

function getWaveDef(n){
  missionFoe = '';
  // Test mode replaces the wave plan entirely. Without ?test=1 on the URL
  // none of this is reachable and the normal game is untouched.
  if(TEST_MODE) return buildTestWave(TEST_FIRST===5 ? 5 : ((n-2+TEST_FIRST)%4)+1);
  if(FS1_MODE)  return buildFS1Wave(n);
  // Written mission, if there is one for this wave. ?m=36 starts the run
  // at wave 36 (see launchGame) and it carries on from there; the dice
  // take over after the last written one.
  {
    const def = SCRIPT_WAVES[n];
    if(def){ missionFoe = scriptFoe(def); return buildScripted(def); }
  }
  // The dice are FS2, whatever the written mission before them was.
  currentEra = 'fs2'; missionOrig = 0; missionAllyFleet = null; missionNoCapAnswer = false;
  MAP_K = 1;

  // The generator is set up on the first wave the run actually plays,
  // which is not wave 1 when ?m= starts it further in.
  if(n===1 || n===SCRIPT_ONE){ lastBossWave = 0; rollNextBoss(Math.max(SEQ_LEN, n));
                              lastK=''; lastO=''; }

  let pick;
  if(n <= SEQ_LEN){
    pick = WAVE_SEQ[n-1];
    if(pick.o==='boss'){ lastBossWave = n; rollNextBoss(n); }
  } else {
    pick = rollWave(n);
  }
  lastK = pick.k; lastO = pick.o;

  const K = COMPOS[pick.k], o = pick.o, spec0 = OBJ[o] || OBJ.clear;
  const tier = Math.floor((n-1)/SEQ_LEN), t = tier;
  const fac = factionOf(pick.f || ((n%2) ? 'ntf' : 'shivan'));
  currentFaction = fac;
  const shivan = (fac === 'shivan');
  const sfx = shivan ? '_sh' : (fac === 'hol' ? '_hol' : '_ntf');

  waveLive = K.live + (shivan?WAVE_LIVE_SHIVAN:0) + t*WAVE_TIER_LIVE;
  fleeTotal = 0; fleeEscaped = 0;

  // ── Auftrag setzt die Flaggen, die Komposition keine davon ──
  guardWanted = (o==='guard' || o==='transit');
  guardSpawned = false; guardLost = false;
  guardClass  = spec0.cls || 'cruiser';
  guardFrac   = GUARD_HULL_FRAC;
  guardReward = guardClass;
  astAim      = !!spec0.aim;
  transitSecs = (o==='transit') ? (spec0.secs||50) : 0;
  // A crossing has no clear field to wait for: the rocks never stop, so
  // gating the wings there would hold back every wing after the first.
  gateWings = !transitSecs;
  gateWing = 0;
  disableTarget = null;
  guardGone   = false;
  astStreamCd = AST_STREAM_MEAN;
  waveFeud    = (o==='feud');
  waveObj     = o;
  waveHunt    = '';
  waveHuntShare = HUNT_SHARE;
  waveRespawn = '';
  astStill    = false;
  astFree     = null;
  waveTitle   = 'WAVE '+n+'   '+K.name.toUpperCase();
  titleT      = TITLE_TIME;

  waveMod = rollWaveMod(n);
  if(waveMod!==MOD_NONE) lastMod = waveMod;
  if(nebulaOn()) nebTint = NEB_TINTS[(Math.random()*NEB_TINTS.length)|0];
  empOut = 0; empWarn = 0;
  empNext = waveMod==='emp' ? (1200+((Math.random()*600)|0)-EMP_WARN) : 0;

  // Subraum-Bombenangriffe. Drei Einschraenkungen gegenueber v81:
  //   - nur in Wellen, in denen auch Bomber vorkommen. Sie sind eine
  //     Bomberwaffe und kein Naturereignis.
  //   - hoechstens zwei statt drei je Welle.
  //   - nie im Nebel: fireRange() deckelt dort auf 240, die Bomben kaemen
  //     gar nicht erst an.
  BOMB_PORTALS = [];
  const bombOk = (K.bo > 0) && (n >= BOMB_RAID_FIRST_WAVE) && !nebulaOn();
  bombRaidLeft = bombOk ? ((Math.random()*(BOMB_RAID_MAX+1))|0) : 0;
  bombRaidCd   = BOMB_RAID_FIRST + ((Math.random()*BOMB_RAID_JIT)|0);
  reinfAt = K.reinf || 0; reinfDone = false;

  const spec = {
    name:  K.name,
    fi:    K.fi + (K.fi?t*WAVE_TIER_WINGS:0)
           + ((K.iceni && o==='runner' && !shivan) ? icenEscapes : 0),
    bo:    K.bo + (K.bo?t*WAVE_TIER_WINGS:0),
    ast:   K.ast,
    caps:  K.caps.map(function(c){
      if(c==='cr' && K.iceni && o==='runner' && !shivan) return 'iceni';
      return c==='boss' ? 'boss'+sfx : c+sfx;
    }),
    pause: K.pause,
    flee:  (o==='runner' && K.caps.length) ? (spec0.flee||40) : 0,
    fiType:'fi'+sfx, boType:'bo'+sfx
  };
  const q = buildWave(spec);

  // ── Was die Komposition zusaetzlich ins Feld stellt ──────────
  // Sperrgeschuetze stehen von Anfang an da und warpen nicht ein.
  const sgPool = shivan ? ['sgtrident','sgbelial']
               : (fac==='hol' ? ['sgankh']
                              : ['sgwatchdog','sgcerberus','sgalastor']);
  for(let i=0;i<(K.sg||0);i++)
    q.push({time:1, type:'sentry', spr:sgPool[(Math.random()*sgPool.length)|0],
            fac:fac, noWarp:1,
            x:W*(0.62+0.13*(i%3)), y:H*(0.20+0.13*(i%5))});

  // Container stellt nur noch der Scanauftrag - und der stellt sie einmal.
  // Vorher brachte die Komposition zwei mit und der Auftrag drei dazu:
  // fuenf Stueck, teils hintereinander, und in Eskortenwellen standen sie
  // der Orion in der Bahn.

  // ── Was der Auftrag zusaetzlich ins Feld stellt ──────────────
  if(o==='scan'){
    const nsc = spec0.cargo||3;
    // Links der Mitte und weit auseinander: rechts kommen die Gegner
    // herein, und ein Container mit 69 Trefferpunkten stirbt an einem
    // Streifschuss. Senkrecht mindestens ein Viertel Feldhoehe Abstand,
    // waagerecht versetzt, damit keiner hinter einem anderen verschwindet.
    for(let i=0;i<nsc;i++)
      q.push({time:1, type:'container', spr:'fcvc3', fac:fac, scan:1,
              noWarp:1,
              x:W*(0.30+0.14*i),
              y:H*(0.24+(0.52/Math.max(1,nsc-1))*i)});
  }
  if(o==='protect'){
    // Leicht versetzt, damit zwei Frachter nicht als Block wirken.
    for(const pair of (spec0.ships||[]))
      for(let i=0;i<pair[1];i++){
        q.push({time:1+i*90, type:'protect', spr:pair[0], fac:'terran', noWarp:1,
                cross:PROTECT_CROSS_SPD, x:-40-i*70, y:H*(0.34+0.16*i)});
        crossTotal++;
      }
  }
  if(o==='runner' && !K.caps.length){
    // Ohne Grosskampfschiff traegt die Frist niemand, also fliehen Frachter.
    for(const pair of (spec0.ships||[]))
      for(let i=0;i<pair[1];i++){
        q.push({time:200+i*160, type:'freighter', spr:pair[0], fac:fac,
                runner:1, hpMul:RUNNER_HP_MUL, y:H*(0.30+0.22*i)});
        fleeTotal++;
      }
  }
  if(o==='disable'){
    // Das erste Grosskampfschiff der Welle wird das Ziel. buildWave setzt
    // sie in caps-Reihenfolge ganz nach vorn in die Schlange.
    for(const e of q) if(e.type && CAP_GAP[e.type.split('_')[0]]!==undefined){ e.disable=1; break; }
  }
  // Eine verbuendete Staffel, die das Feuer teilt. Nur wo die Komposition
  // sie ausdruecklich vorsieht - siehe crossing.
  if(K.allyWing) allyWingWanted = K.allyWing;
  else           allyWingWanted = 0;

  return q.sort(function(a,b){ return a.time-b.time; });
}

// Capital ships queue up in order. Small craft no longer inherit their
// timing from that queue: they arrive on the wave's own wing interval.
const SMALL_TYPES = {fi_ntf:1, fi_sh:1, bo_ntf:1, bo_sh:1, ast:1};
const WING_TYPES  = {fi_ntf:1, fi_sh:1, bo_ntf:1, bo_sh:1};

// FreeSpace sends wings, not a random assortment. Three or four of the
// same hull arrive together, stacked vertically, and keep their wing id so
// the live cap can hold back a whole wing instead of splitting it.
const WING_MIN = 3, WING_MAX = 4;
const WING_STAGGER = 14;     // steps between two ships of one wing
const WING_SPACING = 34;     // px between them on arrival
let wingSeq = 0;

// Der Hammer of Light fliegt vasudanische Ruempfe. ROLES wird vom Packer
// erzeugt, deshalb hier als Verweis statt dort als Eintrag - sonst muesste
// der Packer dieselbe Liste ein zweites Mal fuehren.
// Der Ptah ist ein Tarnjaeger. Er fliegt nicht in gewoehnlichen Staffeln,
// weder beim Hammer of Light noch bei den Vasudanern.
ROLES.hol_fighters   = ROLES.ally_vas_fighters.filter(function(k){ return k!=='fiptah'; });
ROLES.hol_bombers    = ROLES.ally_vas_bombers;
ROLES.hol_cruisers   = ROLES.ally_vas_cruisers;
ROLES.hol_corvette   = ROLES.ally_vas_corvette;
ROLES.hol_destroyers = ROLES.ally_vas_destroyers;

const FAC_SFX  = {ntf:'ntf', sh:'shivan', hol:'hol'};
// Rueckrichtung: Fraktion -> Kuerzel im Typnamen. Ohne sie fiel jede
// Stelle, die einen Typ selbst zusammensetzt, auf zwei Faelle zurueck.
const FAC_TAG  = {ntf:'ntf', shivan:'sh', hol:'hol', renegade:'ntf'};
const ROLE_KEY = {fi:'fighters', bo:'bombers', cr:'cruisers',
                  co:'corvette', de:'destroyers', boss:'super'};
function typeRole(t){ const i=t.indexOf('_'); return i<0 ? t : t.slice(0,i); }
function typeFac(t){ const i=t.indexOf('_'); return i<0 ? 'ntf' : (FAC_SFX[t.slice(i+1)]||'ntf'); }
// ── FS1 SHIVANS WITH THE LUCIFER (v175) ──────────────────────
// The Lucifer is an FS1 ship, so what flies with her is FS1 too (Silvio):
// the Scorpion first, in swarms, the other FS1 types less often. A mission
// asks for it with fs1:true. Roles FS1 had no Shivan hull for (corvettes)
// keep the normal pool.
let waveFs1 = false;
const FS1_SHIVAN = {
  fighters: ['fiscorpion','fiscorpion','fiscorpion','fibasilisk','fidragon','fimanticore'],
  bombers:  ['boshaitan','bonephilim'],
  cruisers: ['crcain','crlilith']
};
const FS1_SWARM_EXTRA = 1;       // a Scorpion wing is one ship larger
function wingExtra(hull){ return (waveFs1 && hull==='fiscorpion') ? FS1_SWARM_EXTRA : 0; }
// ── DISGUISE (M78, v177) ─────────────────────────────────────
// In a captured Mara the Shivans take the player for one of their own
// until she hits one of them. noMara: and none of theirs is a Mara there.
let waveDisguise = false, disguiseBlown = false, waveNoMara = false;
// F174 (M43): while the cover holds, their ships read neutral - pink, no
// red marks - the unknown Terran ships at Ross 128 have not shown what they
// are yet.
let waveCoverNeutral = false;
let waveNoSupport = false;       // no support answers (M78, v178)
// Still in disguise, ours included: nobody fires, nobody is shot at.
function coverHolds(){ return waveDisguise && !disguiseBlown; }
function blowCover(){
  if(!waveDisguise || disguiseBlown) return;
  disguiseBlown = true;
  notice('YOUR COVER IS BLOWN', 'bad');
  plogEvent('cover blown', 'bad');
}
function poolFor(type){
  const k = ROLE_KEY[typeRole(type)];
  // v237: the era comes first. Without it an FS1 mission's reinforcement
  // wings would be drawn from the FS2 pool - Hecates and Sathanas in a war
  // that has not met either.
  const ep = k ? eraPool((ERA_POOL_FAC[typeFac(type)] || '') + '_' + k) : null;
  if(ep && ep.length) return ep;
  if(k==='fighters' && waveNoMara && typeFac(type)==='shivan'){
    const p = (ROLES[typeFac(type)+'_'+k] || []).filter(function(x){ return x!=='fimara'; });
    return p.length ? p : null;
  }
  if(k && waveFs1 && typeFac(type)==='shivan' && FS1_SHIVAN[k]) return FS1_SHIVAN[k];
  return k ? (ROLES[typeFac(type)+'_'+k] || null) : null;
}

// Since small craft stopped leaving to the left, everything that arrives
// stays until it is shot down. The old schedule was written for ships that
// flew past, so it delivered them far too densely.
// The cap is the part that really prevents an overrun, because it responds
// to how the fight is actually going. Anything held back is not dropped,
// only pushed further down the queue. Its value comes from the wave plan.
const LIVE_SMALL_MAX = 14;
const LIVE_SMALL_RETRY = 40;      // steps to wait before trying again

function smallCap(){ return Math.min(LIVE_SMALL_MAX, waveLive); }
// Ships still in their warp vortex count: they are already committed.
function liveSmallCount(){
  let n=0;
  for(const e of enemies) if((e.type==='fighter'||e.type==='bomber') && !e.dead) n++;
  return n;
}
