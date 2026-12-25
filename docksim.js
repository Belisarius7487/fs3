// Docking simulation. Pulls the REAL functions out of the logic file and
// runs them against a minimal world. Only the ship objects, the death of an
// ally and the tick order are stand-ins; every docking rule is the game's.
// Usage: node docksim.js hlp_shooter_v102_logic.html hlp_mounts_final.json
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'hlp_shooter_v102_logic.html', 'utf8');
const src = html.match(/<script[^>]*>([\s\S]*)<\/script>/)[1];
const MOUNTS = JSON.parse(fs.readFileSync(process.argv[3] || 'hlp_mounts_final.json', 'utf8'));

// Brace matching that skips strings and comments.
function block(from){
  let i = src.indexOf('{', from), d = 0;
  for(; i < src.length; i++){
    const ch = src[i], nx = src[i+1];
    if(ch === '/' && nx === '/'){ i = src.indexOf('\n', i); continue; }
    if(ch === '/' && nx === '*'){ i = src.indexOf('*/', i) + 1; continue; }
    if(ch === '"' || ch === "'" || ch === '`'){
      const q = ch; i++;
      while(src[i] !== q){ if(src[i] === '\\') i++; i++; }
      continue;
    }
    if(ch === '{') d++;
    else if(ch === '}'){ d--; if(d === 0) return i + 1; }
  }
  throw new Error('unbalanced at ' + from);
}
function fn(name){
  const at = src.indexOf('function ' + name + '(');
  if(at < 0) throw new Error('missing function ' + name);
  return src.slice(at, block(at));
}
function constObj(name){
  const at = src.indexOf('const ' + name + ' =');
  return src.slice(at, block(at)) + ';';
}

const NAMES = ['dockPoint','dockPointN','tickRiders','dockOffset','unitAlive','idPending','cargoLost','cargoOurs','claimCargo',
  'leaveEmpty','cargoStillWanted','carryCargo','cargoDockUp','cargoSeat','dropCargo','tickCarry','tickDocking',
  'tickCrossGuards','killEnemy','byId','evSeen','mountsFor','f103Mounts','hullClass',
  'liveThreatCount','scriptUnitsResolved','spriteFacing','needsFlip','faceTurn','tickFaceTurns',
  // F99 (v283): docking from the models' dock data (31_dock.js)
  'dkList','dkHas','dkHalf','dkIsCargo','dkInPlane','dkPick','dkRideIndex','dkRight','dkAngDiff','dkPose','dkGrid',
  'dkClear','dkMeet','dkOut','dkFlies','dkFly','poseFor','dkDepthOf','dkMustRoll','dkNeedsUpsideDown','dkPlanFor','dkPlaceCargo','dkSeat',
  'dkApproach','dkCastOff','dkCastOffStep','dkPairInfo',
  // F156 (v386): what she does with her nose when she leaves a dock
  'dkSteersHerself','dkCastOffTurn',
  // F140 (v350): the kind of ship decides who flies like a small one
  'flyCrLen','flyLikeFighter',
  // F177: freighters steer like fighters
  'frTurn','frFlies','frSteer','frPose','rollSync','frRollStep'];
// their constants, as the game has them
const DK_CONSTS = (src.match(/^(?:const|let) (?:DK_\w+|FLY_\w+|FR_\w+|AI_TURN_ANCHOR|DOCK_ROLL_STEPS|FACE_TURN_STEPS|KEEP_UPRIGHT|FLIP_HYST)\b.*$/mg) || []).join('\n');

const world = `
let wave=0, enemies=[], allies=[], SUB_MSGS=[], EV_DOCK={}, EV_SEEN={}, EV_HELD={}, EV_LEFT={}, EV_TAKEN={}, EV_EMPTY={}, spawnQ=[];
let protSaved=0, protLost=0, guardLost=false, guardGone=false, crossDone=0, crossTotal=0;
let score=0, bossAlive=false, bossSlain=false, expl=0;
const W=800, H=500, HUD_H=44, DOCK_SPD=0.55, DOCK_NEAR=22;
const MW=W, MH=H, FIELD_K=1, TEMPO_K=1, CAM_BASE_Z=1, WX0=0, WX1=W, WY0=54, WY1=H, SIZE_UPM=3.75, FIELD_CX=W/2, FIELD_CY=(54+H)/2; const CAM={x:W/2, y:(54+H)/2, z:1, zt:1, over:false}; function camSees(){ return true; } function camHalfW(){ return W/2; } function camHalfH(){ return (H-54)/2; } function w2sX(x){ return x; } function w2sY(y){ return y; } function s2wX(x){ return x; } function s2wY(y){ return y; } function camFollow(){} function camSnap(){} function mouseTick(){} function worldSet(){} function worldForWave(){} function mouseAt(p){ if(typeof MOUSE!=="undefined"){ MOUSE.x=p.x; MOUSE.y=p.y; } } function mouseHold(){ if(typeof MOUSE!=='undefined' && typeof player!=='undefined'){ MOUSE.x=player.x; MOUSE.y=player.y; } }  // v208: the world is the old field in the sims; v209: tempo and zoom 1
const MOUNTS = ${JSON.stringify(MOUNTS)};
const IMGS = { frbast:{width:60,height:26}, fcvc3:{width:30,height:22}, frasmodeus:{width:80,height:30},
  trisis:{width:60,height:24}, dehatshepsut:{width:391,height:150} };
function statKill(){} function maybeDropTicket(){} function payShieldPts(){}
// The practice log is not what is tested here.
function plogKill(){} function arkKill(){} function arkCall(){} function plogRearm(){} function plogSec(){} function plogHit(){} function plogPick(){} function plogSrc(){} function plogLoss(){} function plogEvent(){} function plogName(){ return ''; } function plogAllyLost(){} function plogDeath(){} function plogSync(){}
function triggerExpl(){ expl++; }
// The long death of a capital ship (v183) is not what is tested here: they go at once.
function startDeathRoll(){ return false; }
${DK_CONSTS}
${NAMES.map(fn).join('\n')}
${constObj('SCRIPT_WAVES')}
${constObj('HULL_LEN')}
`;
const TICK_HZ = 100;
const api = new Function('TICK_HZ', world + `
return { get enemies(){return enemies;}, set enemies(v){enemies=v;},
  get allies(){return allies;}, set allies(v){allies=v;},
  get protSaved(){return protSaved;}, get protLost(){return protLost;},
  get expl(){return expl;}, SUB_MSGS, EV_SEEN, EV_HELD, EV_LEFT, EV_TAKEN, spawnQ,
  reset(){ enemies=[]; allies=[]; SUB_MSGS.length=0; for(const k in EV_DOCK) delete EV_DOCK[k]; for(const k in EV_EMPTY) delete EV_EMPTY[k];
    for(const k in EV_SEEN) delete EV_SEEN[k]; for(const k in EV_HELD) delete EV_HELD[k];
    for(const k in EV_LEFT) delete EV_LEFT[k]; for(const k in EV_TAKEN) delete EV_TAKEN[k];
    spawnQ.length=0; protSaved=0; protLost=0; guardLost=false; expl=0; },
  tickDocking, tickCrossGuards, tickCarry, killEnemy, dockPoint, cargoSeat, liveThreatCount,
  dockPointN, dkRideIndex, dkSeat, dkHas, dkPose, dkPairInfo, dkPlanFor, dkPick, dkPlaceCargo, needsFlip, IMGS,
  dkAngDiff, DOCK_ROLL_STEPS, mountsFor, dkOut, DK_AIR, flyLikeFighter, flyCrLen,
  hullClassFn: hullClass, setWave(w){ wave = w; DK_PLAN = {wave: null, g: {}}; },
  scriptUnitsResolved, SCRIPT_WAVES };`)(TICK_HZ);

// ── Stand-ins ─────────────────────────────────────────────────
let uidc = 0;
function freighter(uid, x, y, dockTo, side){
  const o = {uid, type:'freighter', img:'frbast', x, y, sc:1, flip:false, warp:0, dead:false,
    guard:true, dockTo, crossAfter:0.38, hp:100, maxHp:100, _n:++uidc};
  api.EV_SEEN[uid] = true;
  (side === 'enemy' ? api.enemies : api.allies).push(o); return o;
}
function container(uid, x, y, side){
  const o = {uid, type:'container', img:'fcvc3', x, y, sc:1, flip:side==='enemy', warp:0,
    dead:false, guard:side!=='enemy', pickup:true, hp:60, maxHp:60, pts:40, _n:++uidc};
  api.EV_SEEN[uid] = true;
  (side === 'enemy' ? api.enemies : api.allies).push(o); return o;
}
// Mirrors the death branch of updateAllies(): splice, and count a guard.
function allyDies(a){
  a.dead = true; a.hp = 0;
  const i = api.allies.indexOf(a); if(i >= 0) api.allies.splice(i, 1);
  if(a.guard){ /* updateAllies: protLost++ */ api._lostByGuard = (api._lostByGuard||0) + 1; }
}
// tick order as in update(): docking ... crossing ... movement, then carry
let shared = 0, lag = 0;
function step(){
  api.tickDocking();
  api.tickCrossGuards();
  api.tickCarry();
  // no two freighters on one container, ever
  const seen = new Map();
  for(const f of api.enemies.concat(api.allies)){
    const c = f.dockedTo || f.dockRes;
    if(!c) continue;
    if(seen.has(c)) shared++;
    seen.set(c, f);
  }
  // carried cargo sits in its seat at her dock point, with no lag after
  // moving. F97 (v281): the seat, not the container's own dock point - the
  // container is turned to meet hers, as in FreeSpace (Silvio).
  for(const f of api.allies) if(f.dockedTo && !f.dockedTo.dead){
    const a = api.cargoSeat(f, f.dockedTo), b = f.dockedTo;
    lag = Math.max(lag, Math.hypot(a.x-b.x, a.y-b.y));
  }
}
function run(n, hook){ for(let t = 0; t < n; t++){ if(hook) hook(t); step(); } }
const lost = () => api.protLost + (api._lostByGuard||0);
let pass = 0, fail = 0;
function check(name, ok, info){
  console.log((ok ? '  ok    ' : '  FAIL  ') + name + (info ? '   (' + info + ')' : ''));
  ok ? pass++ : fail++;
}
function begin(title){ api.reset(); api._lostByGuard = 0; shared = 0; lag = 0; console.log('\n' + title); }
const msgs = t => api.SUB_MSGS.filter(m => m.txt === t).length;

// ── 1. Equal numbers ──────────────────────────────────────────
begin('1  two freighters, two containers');
container('C1', 150, 180); container('C1', 170, 320);
freighter('F1', -40, 200, 'C1'); freighter('F1', -40, 300, 'C1');
run(6000);
check('both delivered', api.protSaved === 2 && msgs('DELIVERED') === 2, 'saved ' + api.protSaved);
check('nothing lost', lost() === 0);
check('never two on one container', shared === 0);
check('cargo sits exactly on the dock point', lag < 0.01, 'max gap ' + lag.toFixed(4) + ' px');

// ── 2. More freighters than containers ────────────────────────
begin('2  three freighters, two containers');
container('C1', 150, 180); container('C1', 170, 320);
freighter('F1', -40, 200, 'C1'); freighter('F1', -60, 250, 'C1'); freighter('F1', -80, 300, 'C1');
run(6000);
check('two delivered, one left empty', api.protSaved === 2 && msgs('LEFT EMPTY') === 1,
      'saved ' + api.protSaved + ', empty ' + msgs('LEFT EMPTY'));
check('never two on one container', shared === 0);
check('wave not held (no freighter left)', api.allies.length === 0, api.allies.length + ' left');

// ── 3. More containers than freighters ────────────────────────
begin('3  two freighters, three containers (raw, without the count fix)');
container('C1', 150, 150); container('C1', 170, 250); container('C1', 190, 350);
freighter('F1', -40, 200, 'C1'); freighter('F1', -40, 300, 'C1');
run(6000);
check('two delivered', api.protSaved === 2);
check('third one left behind and counted once', msgs('CARGO LEFT BEHIND') === 1 && lost() === 1);
check('left-behind container is scenery, no longer a guard',
      api.allies.every(c => c.scenery && !c.guard));
check('result would read PARTIAL 2/3', api.protSaved === 2 && lost() === 1);

// ── 4. Carrier dies with cargo ────────────────────────────────
begin('4  carrier destroyed while carrying');
const c4 = container('C1', 150, 200); const f4 = freighter('F1', -40, 250, 'C1');
run(6000, t => { if(f4.dockedTo && f4.x > 400 && !f4.dead) allyDies(f4); });
check('cargo destroyed with it', c4.dead && api.allies.indexOf(c4) < 0 && api.expl === 1);
check('counted once (the freighter), not twice', lost() === 1, 'lost ' + lost());
check('not reported as left behind', msgs('CARGO LEFT BEHIND') === 0);

// ── 5. Cargo dies before docking (allied container) ───────────
begin('5  allied container destroyed before docking');
const c5 = container('C1', 300, 180); container('C1', 320, 320);
const f5 = freighter('F1', -40, 200, 'C1'); freighter('F1', -40, 300, 'C1');
run(6000, t => { if(t === 100) allyDies(f5.dockRes); });
check('its freighter leaves empty, does not take the other', msgs('LEFT EMPTY') === 1 && api.protSaved === 1,
      'saved ' + api.protSaved);
check('never two on one container', shared === 0);
check('counted once', lost() === 1, 'lost ' + lost());

// ── 5b. Enemy container shot by the player ───────────────────
begin('5b scanned enemy container shot before pickup');
const c5b = container('C1', 300, 200, 'enemy'); container('C1', 320, 330, 'enemy');
freighter('F1', -40, 200, 'C1'); freighter('F1', -40, 300, 'C1');
run(6000, t => { if(t === 100) api.killEnemy(c5b, null, true, false); });
check('one delivered, one empty', api.protSaved === 1 && msgs('LEFT EMPTY') === 1);
check('counted once', lost() === 1, 'lost ' + lost());
check('no enemy container holds the wave', api.liveThreatCount() === 0, 'threats ' + api.liveThreatCount());

// ── 6. Freighter dies on the way ──────────────────────────────
begin('6  freighter destroyed before docking');
container('C1', 300, 200); const f6 = freighter('F1', -40, 250, 'C1');
run(6000, t => { if(t === 100) allyDies(f6); });
check('container released as left behind', msgs('CARGO LEFT BEHIND') === 1);
check('counted once (the freighter), not twice', lost() === 1, 'lost ' + lost());

// ── 7. Freighter arrives before its container ─────────────────
begin('7  freighter in the field, container still queued');
freighter('F1', -40, 250, 'C1'); api.EV_SEEN['C1'] = true;
api.spawnQ.push({uid:'C1', type:'protect', spr:'fcvc3'});
run(50);
check('waits instead of leaving empty', msgs('LEFT EMPTY') === 0 && msgs('NO CARGO') === 0);

// ── 8. Freighters held back for an event ─────────────────────
begin('8  freighters held for an event');
container('C1', 300, 200, 'enemy');
api.EV_HELD['F1'] = [{uid:'F1', type:'protect', dockTo:'C1'}];
run(50);
check('container is not declared left behind', msgs('CARGO LEFT BEHIND') === 0);

// ── 9. M027: three transports, one destroyer ──────────────────
begin('9  transports docking at a destroyer one after another');
const d9 = {uid:'A1', type:'destroyer', img:'dehatshepsut', x:520, y:300, sc:1, flip:false,
            warp:0, dead:false, hp:2000, maxHp:6500};
api.allies.push(d9); api.EV_SEEN['A1'] = true;
const ts = [];
let docks = 0, gap = 0;
run(9000, t => {
  if(t === 0 || (ts.length && ts.length < 3 && ts[ts.length-1].crossing && ts.length === docks))
    ts.push(Object.assign(freighter('T' + (ts.length+1), -40, 200, 'A1'), {img:'trisis', guard:true}));
  const last = ts[ts.length-1];
  if(last && last.crossing && !last._c){ last._c = 1; docks++;
    const a = api.dockPoint(last), b = api.dockPoint(d9); gap = Math.max(gap, Math.hypot(a.x-b.x, a.y-b.y)); }
});
check('all three docked', docks === 3, docks + ' docked');
check('dock points meet', gap <= 1.01, 'gap ' + gap.toFixed(2) + ' px');
check('nothing reported as cargo', msgs('NO CARGO') === 0 && msgs('LEFT EMPTY') === 0);

// ── 10. Freighter count from the mission data ─────────────────
begin('10 freighter count follows the containers');
const cnt = (m, id) => api.scriptUnitsResolved(api.SCRIPT_WAVES[m]).find(u => u.id === id);
// v253: M9 is an FS1 mission now. M3 rebuilt 15.12.2026: only the Ma'at fetches a
// container (Cargo 5); the Bast runs at once without one, as in the original.
check('M003: one container, one freighter', cnt(3, 'F2').n === 1 && cnt(3, 'C5').pickup);
// The rule on a def of its own, so it no longer hangs on one mission:
// "The Pickup" carried this case until v333, where mission 23 became the
// FS1 mission "Evangelist" and the old one was dropped. Three containers,
// two freighters written by hand - the resolver has to send three.
const pickDef = {u:[{id:'C1', c:'fc', n:3, spr:'fcvc3', scan:true},
                    {id:'F1', c:'fr', n:2, spr:'frbast', side:'ally', dockTo:'C1'}]};
const pickRes = api.scriptUnitsResolved(pickDef);
check('three containers, now three freighters',
      pickRes.find(u => u.id === 'F1').n === 3 && pickRes.find(u => u.id === 'C1').pickup,
      'was ' + pickRes.find(u => u.id === 'F1').n);
// Until v351 this read mission 27, where three Isis docked at a destroyer;
// that number is the FS1 mission "Last Hope" now and the old one was
// dropped, so the case stands on a def of its own like the one above. A
// transport sent to dock at a SHIP, not to fetch cargo, stays a single
// ship and must not be turned into a pickup.
const repDef = {u:[{id:'A1', c:'de', n:1, spr:'dehatshepsut', side:'ally'},
                   {id:'T1', c:'tr', n:1, spr:'trisis', side:'ally', dockTo:'A1'}]};
const repRes = api.scriptUnitsResolved(repDef);
check('transport docking at a ship stays one, and is no pickup',
      repRes.find(u => u.id === 'T1').n === 1 && !repRes.find(u => u.id === 'A1').pickup,
      'n ' + repRes.find(u => u.id === 'T1').n);
check('mission data itself untouched', pickDef.u.find(u => u.id === 'F1').n === 2);

// ── 11. Cargo riding on a freighter (v253, Shieldbreaker) ─────
begin('11 cargo rides on its freighter, dies or leaves with her');
function rider(uid, ride, slot, side){
  const o = container(uid, 0, 0, side); o.rideId = ride; o.rideSlot = slot; o.pickup = false; return o;
}
{
  const f = freighter('F1', 300, 250, null, 'enemy'); f.img = 'frasmodeus'; f.dockTo = null;
  const a = rider('K1', 'F1', 0, 'enemy'), b = rider('K2', 'F1', 1, 'enemy');
  run(1);
  // F99 (v283): with the models' dock data a rider sits on her cargo dock
  // for its slot (dkRideIndex: those towards the viewer first), dock on
  // dock (dkSeat) - no longer on her first dock point of the old,
  // hand-placed list. Its own dock lies on hers, out the way hers faces.
  const seatOk = (c, slot) => { const s = api.dkSeat(f, c, api.dkRideIndex(f, slot, c)); return Math.abs(c.x - s.x) < 0.01 && Math.abs(c.y - s.y) < 0.01; };
  const onLine = (c, slot) => { const P = api.dkPose(f, api.dkRideIndex(f, slot, c)), q = api.dkPose(c, 0);
    return Math.abs((q.x - P.x)*P.vy - (q.y - P.y)*P.vx) < 0.5; };
  check('first rider on her first cargo dock, above her', seatOk(a, 0) && onLine(a, 0) && a.y < f.y, a.x.toFixed(1) + ',' + a.y.toFixed(1));
  check('second rider on her second dock point', Math.abs(b.x - a.x) > 20, 'gap ' + Math.abs(b.x - a.x).toFixed(1));
  f.x += 50; run(1);
  check('riders move with her, no lag', seatOk(a, 0) && onLine(a, 0));
  // she is destroyed: the cargo goes up with her
  f.dead = true; api.enemies.splice(api.enemies.indexOf(f), 1);
  const e0 = api.expl; run(1);
  check('destroyed: both riders go up', a.dead && b.dead && api.expl - e0 === 2, 'expl ' + (api.expl - e0));
  check('destroyed: not counted as left', !api.EV_LEFT.K1 && !api.EV_LEFT.K2);
}
{
  const f = freighter('F2', 300, 250, null, 'enemy'); f.img = 'frasmodeus'; f.dockTo = null;
  const a = rider('K3', 'F2', 0, 'enemy');
  run(1);
  f.warpOut = 50; f.warpMax = 160; run(1);
  check('her jump: the rider jumps on the same clock', a.warpOut === 50);
  api.EV_LEFT.F2 = true; f.dead = true; api.enemies.splice(api.enemies.indexOf(f), 1);
  const e0 = api.expl; run(1);
  check('jumped out: rider leaves with her, no blast', a.dead && api.expl === e0 && api.EV_LEFT.K3 && api.enemies.indexOf(a) < 0);
}
{
  const f = freighter('T1', 300, 250, null, 'ally'); f.img = 'frasmodeus'; f.dockTo = null;
  const a = rider('K4', 'T1', 0, 'ally');
  run(1);
  const s4 = api.dkSeat(f, a, api.dkRideIndex(f, 0, a));
  check('a rider of ours sits on her too', Math.abs(a.x - s4.x) < 0.01 && Math.abs(a.y - s4.y) < 0.01);
}

// ── 12. F99 (v283): every dock of missions 1-20 against the real hulls ──
// Silvio (24.10.2026): docking from the models' own dock data, for every
// mission. A container must sit on its freighter's dock - between the
// Poseidon's arms, between the Chronos' end blocks - not rest on top of
// them: what keeps it off her dock (dkMeet, from both hulls' height maps)
// may be at most half its own height. Sizes as the game draws them.
begin('12 F99: every container fits its freighter (missions 1-20)');
const SIZE = new Function('hullClass', 'MOUNTS', [
  (src.match(/^const HULL_LEN = .*$/m) || [''])[0], (src.match(/^const SIZE_KEY_MUL = .*$/m) || [''])[0],
  (src.match(/^const SIZE_DRAW_CLASS_MUL = .*$/m) || [''])[0], (src.match(/^const CAP_L0 = .*$/m) || [''])[0],
  // F176: the common scale of freighters, transports and containers
  (src.match(/^const FREIGHT_SCALE = .*$/m) || [''])[0], (src.match(/^const FREIGHT_PPM = .*$/m) || [''])[0], (src.match(/^const FREIGHT_KEY_MUL = .*$/m) || [''])[0],
  'const SIZE_UPM = 3.75;', fn('hullWidth'), 'return hullWidth;'].join('\n'));
const realWidth = SIZE(api.hullClassFn, MOUNTS);
function realSized(k){ if(!api.IMGS[k] || !api.IMGS[k]._real) api.IMGS[k] = {width: realWidth(k), height: realWidth(k)/3, _real: true}; }
const pairs = new Map();
for(let m = 1; m <= 99; m++){   // every written mission (was 1-20; the STR arc reaches 52)
  const d = api.SCRIPT_WAVES[m]; if(!d) continue;
  for(const u of d.u){
    if(!u.dockTo || u.dockBeside != null || !u.spr) continue;
    for(const t of d.u.filter(x => x.id === u.dockTo && x.c === 'fc' && x.spr))
      pairs.set(u.spr + '|' + t.spr + '|' + (t.big || 1), {m, f: u.spr, c: t.spr, big: t.big || 1});
  }
  for(const u of d.u){
    if(!u.ride || !u.spr) continue;
    const f = d.u.find(x => x.id === u.ride && x.spr);
    if(f) pairs.set(f.spr + '|' + u.spr + '|' + (u.big || 1), {m, f: f.spr, c: u.spr, big: u.big || 1, ride: true});
  }
}
for(const q of pairs.values()){
  realSized(q.f); realSized(q.c);
  if(!api.dkHas({img: q.f}) || !api.dkHas({img: q.c})){ check('M' + q.m + ' ' + q.f + ' + ' + q.c + ': dock data from the models', false, 'run tools/pof/mkdocks.py'); continue; }
  const r = api.dkPairInfo(q.f, q.c, q.big);
  // the largest it may be, for the message (from small up: the first that no longer sits)
  let lo = 0;
  for(let b = 0.05; b <= 6; b += 0.05){ const x = api.dkPairInfo(q.f, q.c, b); if(x.gap <= 0.5*x.height) lo = b; else break; }
  check('M' + q.m + ' ' + q.f + ' + ' + q.c + (q.big !== 1 ? ' x' + q.big : '') + (q.ride ? ' (rides)' : '') + ': sits on her dock',
        r.gap <= 0.5*r.height, 'off her dock ' + r.gap.toFixed(1) + ' of ' + r.height.toFixed(1) + (r.upsideDown ? ', upside down' : '') +
        (r.thin < 1 ? ', drawn ' + Math.round(r.thin*100) + '% deep' : '') +
        ', at most x' + lo.toFixed(2));
}

// ── 13. F99 (v283): the approach, phase by phase ──────────────────
// Silvio (24.10.2026, F99): the Chronos stops under the container and
// rises into it; the Poseidon's arms must not lie behind it on the way.
// She drives up only at a height where nothing touches, then slides in
// straight along the dock path; from the slide on the container is drawn
// with her (f3dCargoHost reads _inBy).
function approach(fkey, ckey, big, fromLeft){
  begin('13 F99: ' + fkey + ' takes a ' + ckey + (big !== 1 ? ' x' + big : ''));
  realSized(fkey); realSized(ckey);
  api.SCRIPT_WAVES[99] = {u: [{id: 'C9', c: 'fc', spr: ckey, x: 500, y: 300, big: big},
                              {id: 'F9', c: 'fr', spr: fkey, x: fromLeft ? 100 : 900, y: 300, dockTo: 'C9'}]};
  api.setWave(99);
  const c = container('C9', 500, 300); c.img = ckey; c.sc = big; c.flip = false; c.uid = 'C9';
  api.dkPlaceCargo(c, 'C9');
  const f = freighter('F9', fromLeft ? 100 : 900, 300, 'C9'); f.img = fkey; f.crossAfter = 0;
  f.flip = api.needsFlip(fkey, !fromLeft); f.dockHold = 300; f.holdT = null;
  const fw = api.IMGS[fkey].width/2, cw = api.IMGS[ckey].width*big/2;
  let phases = [], bad = 0, slideDx = 0, slideDir = 0, inByEarly = false, inByLate = false, last = null;
  for(let t = 0; t < 12000 && !f.dockedTo; t++){
    const k = f._dk, ph = k ? k.ph : '-';
    if(phases[phases.length-1] !== ph) phases.push(ph);
    // lengthwise over it: at least her standoff away along the dock's way
    if(k && ph === 'go' && Math.abs(f.x - c.x) < fw + cw){
      const B = api.dkPose(c, k.iB), A = api.dkPose(f, k.iA);
      const sep = (A.x - B.x)*B.vx + (A.y - B.y)*B.vy;
      if(sep < k.stand - 2.5) bad++;
    }
    if(ph === 'in' && last && last.ph === 'in'){ slideDx = Math.max(slideDx, Math.abs(f.x - last.x)); slideDir += f.y - last.y; }
    if(ph === 'go' && c._inBy) inByEarly = true;
    if(ph === 'in' && c._inBy === f) inByLate = true;
    last = {x: f.x, y: f.y, ph: ph};
    step();
  }
  check('she docks: go, then in, then on', phases.join(' ').indexOf('go in on') >= 0 && !!f.dockedTo, phases.join(' '));
  check('never over it at a height where they touch', bad === 0, bad + ' steps');
  check('the slide is straight along the dock path', slideDx < 0.01, 'sideways ' + slideDx.toFixed(3));
  check('drawn with her from the slide on, not before', inByLate && !inByEarly);
  return {slideDir, f, c};
}
let a1 = approach('frchronos', 'fcvc3', 1, true);
check('the Chronos rises into it', a1.slideDir < -1, 'moved ' + a1.slideDir.toFixed(1));
// F100 (v284, Silvio: she jumped and left her container standing): the
// cargo she carries jumps on her clock, and leaves with her - no blast
{
  const f = a1.f, c = a1.c, e0 = api.expl;
  f.warpOut = f.warpMax = 160; step(); f.warpOut--; step();
  check('her jump: the container jumps on the same clock', c.warpOut === f.warpOut && c.warpMax === f.warpMax, 'container ' + c.warpOut + ', she ' + f.warpOut);
  f.dead = true; api.allies.splice(api.allies.indexOf(f), 1); step();
  check('jumped out: the container leaves with her, no blast', c.dead && api.expl === e0 && api.allies.indexOf(c) < 0 && api.enemies.indexOf(c) < 0);
}
let a2 = approach('frposeidon', 'fcvc3', 1, true);
check('the Poseidon sinks onto it, the container upside down', a2.slideDir > 1 && a2.c.rollC === -1,
      'moved ' + a2.slideDir.toFixed(1) + ', container ' + (a2.c.rollC === -1 ? 'upside down' : 'upright') + (a2.f._dk && a2.f._dk.roll ? ', she rolled' : ''));
let a3 = approach('frmaat', 'fcvac4', 1, false);
check('the Ma\'at rises into it', a3.slideDir < -1, 'moved ' + a3.slideDir.toFixed(1));

// ── 14. F101 (v285): a ship docks facing the way of the ship it docks to ──
// Silvio (24.10.2026, M11): "the Elysium warps out backwards, because she
// does not turn when she docks". Docked ships jump together through the
// larger one's vortex (tickDockWarp), so she must face the Ramses' way. She
// flies there forwards, turns visibly at her standoff, then slides in -
// whichever side she comes from and whichever way the Ramses faces.
function shipDock(dkey, tkey, fromLeft, tRight){
  begin('14 F101: ' + dkey + ' docks at a ' + tkey + ' facing ' + (tRight ? 'right' : 'left') +
        ', she comes from the ' + (fromLeft ? 'left' : 'right'));
  realSized(dkey); realSized(tkey);
  const facesRight = o => !!o.flip === api.needsFlip(o.img, false);
  const t = {uid:'R9', type:'cruiser', img:tkey, x:500, y:300, sc:1, flip:api.needsFlip(tkey, !tRight),
             warp:0, dead:false, hp:500, maxHp:500, _n:++uidc};
  api.EV_SEEN.R9 = true; api.enemies.push(t);
  const f = freighter('T9', fromLeft ? 100 : 900, 300, 'R9'); f.img = dkey; f.crossAfter = 0;
  f.flip = api.needsFlip(dkey, !fromLeft); f.warpMax = 160; f.dockHold = 300; f.holdT = null;
  const turnFirst = facesRight(f) !== tRight;
  let phases = [], back = 0, turned = false, inFace = null, last = null;
  // F176: a ship that flies like a small ship (F140) turns by her heading
  // (dkFly), not by the mirror turn - visibly, if it is spread over many
  // steps and none of them snaps.
  let headTurn = 0, headSnap = false, h0 = null;
  for(let s = 0; s < 12000; s++){
    const k = f._dk, ph = k ? k.ph : '-';
    if(phases[phases.length-1] !== ph) phases.push(ph);
    if(ph === 'on') break;
    if(f.turnP != null && f.turnP > 0 && f.turnP < 1) turned = true;
    if(f.head != null){
      if(h0 != null){ let d = f.head - h0; while(d > Math.PI) d -= 2*Math.PI; while(d < -Math.PI) d += 2*Math.PI;
                      if(Math.abs(d) > 0.5) headSnap = true; headTurn += Math.abs(d); }
      h0 = f.head;
    }
    // a step along her length against the way she faces (not mid-turn)
    if(last && f.turnP == null && Math.abs(f.x - last.x) > 0.01 && (f.x > last.x) !== facesRight(f)) back++;
    if(ph === 'in' && inFace == null) inFace = facesRight(f);
    last = {x: f.x};
    step();
  }
  check('she docks: go, then in, then on', phases.join(' ').indexOf('go in on') >= 0, phases.join(' '));
  check('she never flies backwards', back === 0, back + ' steps');
  check('she slides in facing the ' + tkey + '\'s way', inFace === tRight, 'faces ' + (inFace ? 'right' : 'left'));
  check('docked, both face the same way', facesRight(f) === facesRight(t));
  check('a little air is left between the two hulls', !!f._dk && f._dk.gap >= 2 - 1e-9,
        'gap ' + (f._dk ? f._dk.gap.toFixed(2) : '-'));
  if(turnFirst) check('she turns round visibly before she slides in', turned || (headTurn > 2.5 && !headSnap),
                      turned ? 'mirror turn' : ('heading turned ' + headTurn.toFixed(2) + (headSnap ? ', snapped' : '')));
}
for(const fromLeft of [true, false]) for(const tRight of [false, true]) shipDock('trelysium', 'craten', fromLeft, tRight);

// F125 (v325, Silvio, 18.11.2026): a fighter lies at the angle she had when
// she was disabled. She is never turned to suit the ship coming for her -
// the ship coming for her turns into her angle, and turns visibly.
function angledDock(dkey, tkey, deg, fromLeft){
  begin('15 F125: ' + dkey + ' docks at a ' + tkey + ' lying at ' + deg + ' degrees');
  realSized(dkey); realSized(tkey);
  const ang = deg*Math.PI/180;
  const t = {uid:'A9', type:'fighter', img:tkey, x:500, y:300, sc:1, flip:false, ang:ang,
             warp:0, dead:false, hp:50, maxHp:50, small:true, _n:++uidc};
  api.EV_SEEN.A9 = true; api.enemies.push(t);
  const f = freighter('S9', fromLeft ? 150 : 850, 300, 'A9'); f.img = dkey; f.crossAfter = 0;
  f.flip = api.needsFlip(dkey, !fromLeft); f.warpMax = 160; f.dockHold = 300; f.holdT = null;
  check('both hulls carry dock data from their models', api.dkHas(f) && api.dkHas(t),
        'she ' + api.dkHas(f) + ', it ' + api.dkHas(t));
  let phases = [], biggest = 0, moves = 0, tMoved = false, last = (f.ang || 0) + (f.flip ? Math.PI : 0);
  let flySteps = 0, flyBad = 0, lastP = null, lastFarAt = null;
  for(let s = 0; s < 12000; s++){
    const k = f._dk, ph = k ? k.ph : '-';
    if(phases[phases.length-1] !== ph) phases.push(ph);
    if(ph === 'on') break;
    // v327: on her way in she looks the way she is going, like a fighter
    if(ph === 'go' && lastP && !k.atStand){
      const vx = f.x - lastP.x, vy = f.y - lastP.y, vl = Math.hypot(vx, vy);
      if(vl > 0.05){
        const h = (f.ang || 0) + (f.flip ? Math.PI : 0);
        const dot = (Math.cos(h)*vx + Math.sin(h)*vy)/vl;
        flySteps++; if(dot < 0.9) flyBad++;
      }
    }
    lastP = {x: f.x, y: f.y};
    // her heading, not the raw angle: a hull flying left is drawn mirrored
    // (poseFor), which moves the angle by 180 degrees without moving the
    // picture - measuring the raw angle would read that as a jump
    const now = f.ang || 0;
    const head = now + (f.flip ? Math.PI : 0);
    const d = Math.abs(api.dkAngDiff(head, last));
    if(d > 1e-6){ moves++; if(d > biggest) biggest = d; }
    // the last moment she is not yet lying the way she will lie docked
    if(Math.abs(api.dkAngDiff(ang, now)) > 5*Math.PI/180) lastFarAt = Math.hypot(f.x - t.x, f.y - t.y);
    last = head;
    if(Math.abs((t.ang || 0) - ang) > 1e-9) tMoved = true;
    step();
  }
  const DK_TURN = Math.PI/api.DOCK_ROLL_STEPS;
  check('she docks: go, then in, then on', phases.join(' ').indexOf('go in on') >= 0, phases.join(' '));
  check('the one lying there is never turned', !tMoved);
  check('docked, she lies at its angle', Math.abs(api.dkAngDiff(ang, f.ang || 0)) < 1e-3,
        'she ' + ((f.ang || 0)*180/Math.PI).toFixed(1) + ' deg, it ' + deg);
  check('she turns there a step at a time, not in one jump', moves > 5 && biggest <= DK_TURN + 1e-6,
        moves + ' steps, largest ' + (biggest*180/Math.PI).toFixed(2) + ' deg');
  // v326 (Silvio): not straight out of her vortex - she flies there first
  // and turns when she is there.
  {
    const k = f._dk;
    const reach = api.IMGS[dkey].width/2 + api.IMGS[tkey].width/2 + (k ? k.stand : 0) + 12;
    check('she takes the docked angle only once she is there',
          lastFarAt != null && lastFarAt <= reach,
          'still free ' + (lastFarAt == null ? 'never' : lastFarAt.toFixed(0)) + ' away, there is ' + reach.toFixed(0));
    check('a little air is left between the two hulls', k && k.gap >= 2 - 1e-9,
          'gap ' + (k ? k.gap.toFixed(2) : '-'));
    // v328: the Dragon reaches far out of the picture plane (9.4 m deep,
    // 4.9 m tall) and the perspective draws that over her neighbour, so
    // she is given more room than the flat side view asks for.
    check('the hull deeper than she is tall gets room for the perspective',
          k && api.dkOut(t) > 0 && api.dkOut(f) === 0 && k.gap > api.DK_AIR + 1,
          'out it ' + (api.dkOut(t)).toFixed(1) + ', out she ' + (api.dkOut(f)).toFixed(1) +
          ', gap ' + (k ? k.gap.toFixed(2) : '-') + ' vs plain ' + api.DK_AIR);
    check('she flies like a fighter: she looks the way she is going',
          k && k.fly && flySteps > 50 && flyBad/flySteps < 0.2,
          'fly ' + (k && k.fly) + ', ' + flyBad + ' of ' + flySteps + ' steps off course');
  }
  // Their two docks end up on each other - worked out here from the model
  // data and the angle the hull is drawn at, not with dkPose, so that this
  // catches a dock that is not carried round with its hull.
  const k = f._dk;
  if(k){
    const where = (o, i) => {
      const d = api.mountsFor(o.img).docks[i], H = api.IMGS[o.img].width*o.sc*0.5;
      const sx = (o.flip ? -1 : 1)*(o.turnC != null ? o.turnC : 1), r = (o.rollC != null ? o.rollC : 1);
      const px = d.p[0]*H*sx, py = d.p[1]*H*r, a = o.ang || 0, ca = Math.cos(a), sa = Math.sin(a);
      return {x: o.x + px*ca - py*sa, y: o.y + px*sa + py*ca};
    };
    const A = where(f, k.iA), B = where(t, k.iB);
    const sep = Math.hypot(A.x - B.x, A.y - B.y);
    check('their two docks meet on the drawn hulls', Math.abs(sep - k.gap) < 1.5,
          'apart ' + sep.toFixed(2) + ', gap ' + k.gap.toFixed(2));
  }
}
for(const fromLeft of [true, false]) for(const deg of [-35, 20]) angledDock('sucentaur', 'fidragon', deg, fromLeft);

// ── F140: the kind of ship decides, not her length ────────────
// Silvio, 23.11.2026: the Triton is a freighter, not a warship, so she
// flies like a small ship although she is longer than a cruiser. With the
// v349 rule (length only) every hull below fails.
console.log('\nF140 - who flies like a small ship');
for(const k of ['frtriton','frdis','fcmeson','fctctri','fcsac3',
                'gmanuket','gmrahu','gmzephyrus','mehippocrates','scimhotep'])
  check(k + ' flies like a small ship', api.flyLikeFighter({img:k}) === true);
// Warships, installations and the AWACS hulls keep the heading they had.
for(const k of ['crlilith','craeolus','codeimos','dehecate','sdcolossus','inarcadia','casetekh'])
  check(k + ' keeps her heading', api.flyLikeFighter({img:k}) === false);
// Nothing that flew like a fighter since v349 loses it.
for(const k of ['fiherc','boursa','epra','suphidias','frbast','trelysium','fcvc3','cacharybdis'])
  check(k + ' still flies like a small ship', api.flyLikeFighter({img:k}) === true);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
