// ── ORDERS: ONE FLIGHT MODEL FOR EVERY SHIP ──────────────────
// GRUNDREGELN.md 2 and 5 (F202 parts 2 and 3). Where a ship goes is decided
// by her order alone, the order from the original mission file:
//   {t:'wp', p:[[x,y],...], loop:false}  fly the waypoints (grid points); dep:s jump s seconds after
//                                       vk:k on any order: at most k of her top speed
//                                       the last, weiter:true fly on along the nose (F211)
//   {t:'chase', z:'ID'}                  go after ship ID
//   {t:'stay'}                           hold where she is
//   {t:'none'}                           no order (the default)
//   {t:'depart', node:'ID'}              leave by jump, in that node or here
//   {t:'ram', z:'ID'}                    ram ship ID
//   {t:'guard', z:'ID'}                  protect ship ID (small craft: her attackers)
//   {t:'called', role:'attack'}          a ship the player called: finds her own job (F235)
// The behaviour of an order is the same for every ship. The class only acts
// through the sheet values: top speed, acceleration and braking time, turn
// rate and its run-up (inertia), fixed guns or turrets.
//
// Every ship flies along her nose: she turns towards where she wants to go
// and moves where she points. Near the field edge she turns away in time
// for her own turn rate; there is no wall. A ship whose turning circle does
// not fit the field never turns; one too long for any way across the field
// (the Colossus) stands. Only 'depart' takes a ship off the field, by jump.

const ORD_EDGE_K = 1.25;       // look-ahead: this many turning radii ...
const ORD_EDGE_PAD = 40;       // ... plus this many grid points of margin
const ORD_SLOW_TURN = 0.35;    // heading off by more than this (rad): she slows to turn
const ORD_TURN_MINV = 0.25;    // ... down to this share of her top speed
const ORD_ARRIVE_M = 40;       // a waypoint counts as reached within this many metres ...
const ORD_STANDOFF_M = 300;    // a turret ship on 'chase' stops this far off the target's hull
const ORD_OUT_STEPS = 220;     // length of a jump out, as the vortex of the other paths
let ORD_DEFS = {};             // uid -> order of the mission's unit (buildScripted)
const ORD_TYPES = {fighter:1, bomber:1, freighter:1, cruiser:1, corvette:1, destroyer:1, boss:1};

function ordWrap(a){ while(a > Math.PI) a -= 2*Math.PI; while(a < -Math.PI) a += 2*Math.PI; return a; }
function ordLeftHull(o){ return typeof spriteFacing === 'function' && spriteFacing(o.img) === 'left'; }
// Where her nose points, read from how she is drawn.
function ordNose(o){ return ordWrap((o.ang || 0) + ((!!o.flip !== ordLeftHull(o)) ? Math.PI : 0)); }
// How she is drawn for a heading: poseFor() works for a hull that faces
// right in its picture; a left-facing hull mirrors the flip.
// F205 (Silvio: the Deimos "dreht sich nicht auf die andere Seite, sondern
// snapt"): the mirrored picture is the hull rolled half round her length.
// A small craft rolls through it on her own (f3dTurnRoll); every other hull
// takes the half roll as frRollP, like a freighter (frPose, 31_dock.js), and
// rolls back out of it at her own turn rate (frRollStep). Mounts, beams and
// subsystems roll with her (rollC).
function ordPose(o){
  const L = ordLeftHull(o), was = !!o.flip;
  const p = poseFor(o.head, was !== L);
  o.ang = p.ang; o.flip = (p.flip !== L);
  if(o.flip !== was && !(typeof f3dSmall === 'function' && f3dSmall(F3D_ALIAS[o.img] || o.img))){
    let r = (o.frRollP || 0) + 1;
    if(r > 1) r -= 2;
    o.frRollP = r;
  }
  if(typeof rollSync === 'function') rollSync(o);
}
function ordField(){
  return {x0:0, x1:MW, y0:HUD_H, y1:MH};     // the same box clampToField used
}
// Half her drawn length (sheet: Zeichengroesse, game units).
function ordHalfLen(o){
  if(o._sheet && o._sheet.L) return o._sheet.L/2;
  return (typeof halfW === 'function') ? halfW(o) : 30;
}
function ordSmall(o){ return o.type === 'fighter' || o.type === 'bomber'; }
function ordEngines(o){ return !(typeof hasSubsystems === 'function' && hasSubsystems(o) && !subOK(o, 'engines')); }

// Does the new flight model drive her this step? Docking, cargo riding on a
// carrier, launching from a bay, repair drones, the death roll and the
// vortex phases keep their own drives.
function ordFlies(o){
  if(!o || o.dead || o.rollT != null) return false;
  // F255 (Silvio, 28.12.2026, M37: "stand einfach nur ewig rum"): an escape pod
  // is a container by type, so the way her mission gave her was never flown.
  if(!ORD_TYPES[o.type] && !(isEscapePod(o) && (o.bef || (o.uid && ORD_DEFS[o.uid])))) return false;
  if(o.warp > 0 || o.warpOut > 0) return false;
  if(o.dockTo || o.dockedTo || o.drone || o.rideId || o.carrier || o.launchFrom || o.land) return false;
  if(o.capRam || o.ramFoe) return false;
  if(o.towBy) return false;           // F215: in tow, the tug moves her
  return true;
}

function ordInit(o){
  if(o._ord) return;
  o._ord = true;
  if(!o.bef && o.uid && ORD_DEFS[o.uid]) o.bef = JSON.parse(JSON.stringify(ORD_DEFS[o.uid]));
  if(!o.bef) o.bef = {t:'none'};
  o.head = ordNose(o);
  // The order may give her heading at the start (the nose of the original file).
  // F209 (Silvio 16.12.2026: the Fenris rolled round her length after her
  // warp-in): that is her pose from the start, taken at once, not rolled into.
  if(o.bef.h != null && !ordSmall(o)){ o.head = o.bef.h; ordPose(o); o.frRollP = 0; if(typeof rollSync === 'function') rollSync(o); }
  o.om = 0;
  o.v = (o.bef.t === 'stay' || o.bef.t === 'none') && !ordSmall(o) ? 0 : (o.spd || 0)*0.5;
  o.wpI = 0;
  const f = ordField(), sp = o.spd || 0, tr = o.turn || 0;
  // Giant hulls: a full turning circle taller than the field - she keeps
  // her heading for the whole mission. Too long for the field at all - she
  // stands (GRUNDREGELN 2).
  o.noTurn = tr > 0 && sp > 0 && 2*sp/tr > (f.y1 - f.y0);
  o.noWay = 2*ordHalfLen(o) >= (f.x1 - f.x0)*0.9;
}

// The one drive: turn towards hd at her turn rate with its run-up, then
// move along the nose at a speed that runs towards vd with her
// acceleration or braking time.
function ordDrive(o, hd, vd, dist){
  const rec = o._sheet || {};
  if(o.noWay || !ordEngines(o)){ hd = o.head; vd = 0; }
  if(o.noTurn) hd = o.head;
  const sp = o.spd || 0, tr = o.turn || 0;
  // vk: the order caps her speed at this share of her top speed (FS1 round 2:
  // the sheet speed is only the most she can do - Silvio 17.12.2026, the
  // Theta convoy at half speed as in the original, the runners of M8)
  vd = Math.max(0, Math.min(o.bef && o.bef.vk ? sp*o.bef.vk : sp, vd));
  // A giant that cannot turn brakes so that her bow stops at the field
  // edge (GRUNDREGELN 2: straight on along her nose, or standing).
  if(o.noTurn && vd > 0){
    const de = ordEdgeAhead(o) - ordHalfLen(o);
    const dnr = sp / (Math.max(0.05, rec.b || 0.5)*TICK_HZ);
    vd = Math.min(vd, Math.sqrt(2*dnr*Math.max(0, de)));
  }
  // A ship that must turn hard slows down to turn tighter; without this a
  // slow-turning hull circles a point inside her turning circle for ever.
  const off = Math.abs(ordWrap(hd - o.head));
  if(off > ORD_SLOW_TURN) vd *= Math.max(ORD_TURN_MINV, Math.cos(Math.min(off, Math.PI/2)));
  // A point inside her turning circle: she slows until the circle through
  // it fits (radius d / 2 sin(off)); behind her she all but turns in place.
  if(dist > 0 && off > 0.02){
    const rNeed = off < Math.PI/2 ? dist/(2*Math.sin(off)) : dist*0.25;
    vd = Math.min(vd, tr*rNeed);
  }
  // turning, with the run-up of the turn damping (seconds to full rate)
  const al = tr / (Math.max(0.05, rec.dr || 0.1)*TICK_HZ);
  const diff = ordWrap(hd - o.head);
  const want = Math.sign(diff)*Math.min(tr, Math.sqrt(2*al*Math.abs(diff)));
  o.om += Math.max(-al, Math.min(al, want - (o.om || 0)));
  if(Math.abs(diff) < 1e-4 && Math.abs(o.om) <= al){ o.om = 0; o.head = hd; }
  else o.head = ordWrap(o.head + o.om);
  // speed: acceleration and braking times from the sheet
  const up = sp / (Math.max(0.05, rec.a || 0.5)*TICK_HZ);
  const dn = sp / (Math.max(0.05, rec.b || 0.5)*TICK_HZ);
  o.v = (o.v || 0) + Math.max(-dn, Math.min(up, vd - (o.v || 0)));
  if(o.v < 1e-4 && vd === 0) o.v = 0;
  o.x += Math.cos(o.head)*o.v;
  o.y += Math.sin(o.head)*o.v;
  o.vx = Math.cos(o.head)*o.v; o.vy = Math.sin(o.head)*o.v;
  ordPose(o);
}

// How far ahead along her nose the field ends, from her middle.
function ordEdgeAhead(o){
  const f = ordField(), c = Math.cos(o.head), n = Math.sin(o.head);
  let t = 1e12;
  if(c > 1e-6) t = Math.min(t, (f.x1 - o.x)/c); else if(c < -1e-6) t = Math.min(t, (f.x0 - o.x)/c);
  if(n > 1e-6) t = Math.min(t, (f.y1 - o.y)/n); else if(n < -1e-6) t = Math.min(t, (f.y0 - o.y)/n);
  return Math.max(0, t);
}

// GRUNDREGELN 2: no wall at the edge. If the ship would run out within her
// turning radius she turns back towards the middle of the field, early
// enough for her own turn rate.
function ordEdge(o, hd){
  if(!(o.v > 0) || o.noTurn) return hd;
  const f = ordField(), tr = o.turn || 0.001, rec = o._sheet || {};
  const cx = (f.x0 + f.x1)/2, cy = (f.y0 + f.y1)/2;
  const home = Math.atan2(cy - o.y, cx - o.x);
  // Once she has turned for the edge she holds that turn until her nose
  // points back into the field, or she would swing back out at once.
  if(o._edge){
    if(Math.abs(ordWrap(o.head - home)) < 0.5) o._edge = false;
    else return home;
  }
  // Turning radius, plus the way she makes while her turn runs up (turn
  // damping, twice: out of one turn and into the other).
  const R = o.v / tr;
  const look = R*ORD_EDGE_K + o.v*(rec.dr || 0.1)*TICK_HZ*2 + ordHalfLen(o)*0.5 + ORD_EDGE_PAD*FIELD_K;
  const px = o.x + Math.cos(o.head)*look, py = o.y + Math.sin(o.head)*look;
  if(px > f.x0 && px < f.x1 && py > f.y0 && py < f.y1) return hd;
  o._edge = true;
  return home;
}

function ordTarget(o){
  const z = o.bef && o.bef.z;
  if(!z) return null;
  // the player is not a unit with an id: 'player' names him (FS1 rebuild, M1)
  if(z === 'player') return (player && !player.dead && player.hp > 0) ? player : null;
  // several ids joined with '+' (a whole wing, the player included): the nearest of them
  if(z.indexOf('+') >= 0){
    let best = null, bd = 1e18;
    for(const id of z.split('+')){
      const l = id === 'player' ? [player] : byId(id);
      for(const t of l) if(t && !t.dead && t.hp > 0 && !(t.warp > 0)){
        const d = (t.x - o.x)*(t.x - o.x) + (t.y - o.y)*(t.y - o.y);
        if(d < bd){ bd = d; best = t; }
      }
    }
    return best;
  }
  const l = byId(z);
  for(const t of l) if(t && !t.dead && t.hp > 0 && !(t.warp > 0)){
    // F221: an order on a subsystem (bef.sub) is spent once that is knocked out
    if(o.bef.sub && t.subs && t.subs.some(function(s){ return s.id === o.bef.sub && s.dead; })) continue;
    return t;
  }
  return null;
}

function ordJumpOut(o){
  o.warpMax = o.warpMax > 1 ? o.warpMax : ORD_OUT_STEPS;
  o.warpOut = o.warpMax; o.warpX = o.x; o.warpY = o.y;
  o._ordOut = true;
  if(o.uid){ EV_LEFT[o.uid] = true; EV_GONE[o.uid] = (EV_GONE[o.uid]||0) + 1; }
  if(typeof plogEvent === 'function') plogEvent(plogName(o) + ' jumped out', o.side === 'ally' ? 'good' : 'bad');
}

// The ram: she runs straight at her target; hulls that bite are the blow
// (the same blow as tickCapRam), and it costs her her life.
function ordRamHit(o, t){
  if(!hullsBite(o, t, CAP_RAM_BITE)) return false;
  if(o.uid != null && typeof EV_RAM !== 'undefined') EV_RAM[o.uid] = true;
  t.hp -= kamiDmg(o) || Math.max(1, Math.round((t.maxHp || 100)*RAM_PCT_CAPITAL));
  hullHit(o.x, o.y);
  triggerExpl(o.x, o.y, 'destroyer', o.faction, o);
  spawnShock(o.x, o.y, 170, 3.0, 0.024);
  o.dead = true; o.hp = 0;
  return true;
}

// Moves her by her order. Returns the target a small craft fires at, or
// null. Small craft on 'chase' or without an order fight as fighters do
// (flySmall); everything else goes through ordDrive.
// F238 (Silvio, 24.12.2026: the Ursas "drehen Kreise und wehren sich immer noch
// nicht"): a bomber waiting on a loop for her attack order turns on any
// hostile small craft that comes near and fights it, no further off her loop
// than the leash. Patrols (fighters on a loop) keep to their round as before.
const LOOP_FOE_M = 400, LOOP_LEASH_M = 200, LOOP_PASS_M = 30;
function ordLoopFoe(o){
  if(!ordSmall(o) || !bombsHeld(o) || o.scenery || o.noFire || o.empT > 0) return null;
  const f = nearestOf(o.side === 'ally' ? enemies : allies, o, 'small');
  if(!f || f === o || Math.hypot(f.x - o.x, f.y - o.y) > LOOP_FOE_M*SHEET_UPM) return null;
  let dx = 1e9;                                   // to the nearest point of the loop
  for(const q of o.bef.p) dx = Math.min(dx, Math.hypot(q[0]*FIELD_K - o.x, q[1]*FIELD_K - o.y));
  if(dx > LOOP_LEASH_M*SHEET_UPM) return null;
  return f;
}

function ordMove(o){
  ordInit(o);
  const b = o.bef, sp = o.spd || 0;
  if(ordSmall(o) && (b.t === 'chase' || b.t === 'none' || b.t === 'guard')) return flySmall(o);
  let hd = o.head, vd = 0;
  if(b.t === 'wp' && b.p && b.p.length){
    if(o.wpI >= b.p.length) o.wpI = b.loop ? 0 : b.p.length;
    if(o.wpI < b.p.length){
      const q = b.p[o.wpI], tx = q[0]*FIELD_K, ty = q[1]*FIELD_K;
      const d = Math.hypot(tx - o.x, ty - o.y);
      const last = !b.loop && o.wpI === b.p.length - 1;
      const reach = Math.max(ORD_ARRIVE_M*SHEET_UPM, (o.v || 0)/Math.max(o.turn || 0.001, 1e-6)*0.6);
      if(d < reach){ o.wpI++; }
      hd = Math.atan2(ty - o.y, tx - o.x);
      vd = sp; o._dist = d;
      const f = b.loop ? ordLoopFoe(o) : null;
      if(f){
        // nose on him, so the guns bear; past him she flies straight on
        const fd = Math.hypot(f.x - o.x, f.y - o.y);
        hd = fd > LOOP_PASS_M*SHEET_UPM ? leadAngle(o.x, o.y, f, EBULLET_SPD) : o.head;
      }
      if(last && b.dep == null){
        // brake to stand on the last point
        const rec = o._sheet || {};
        const dn = sp / (Math.max(0.05, rec.b || 0.5)*TICK_HZ);
        vd = Math.min(sp, Math.sqrt(2*dn*Math.max(0, d - ORD_ARRIVE_M*SHEET_UPM*0.5)));
      }
    }
  } else if(b.t === 'chase' || b.t === 'ram' || b.t === 'guard'){
    const t = ordTarget(o);
    if(t){
      const d = Math.hypot(t.x - o.x, t.y - o.y);
      hd = Math.atan2(t.y - o.y, t.x - o.x);
      vd = sp; o._dist = d;
      if(b.t === 'chase' && d < ordHalfLen(o) + ordHalfLen(t) + ORD_STANDOFF_M*SHEET_UPM) vd = 0;
      if(b.t === 'ram' && ordRamHit(o, t)) return null;
    }
  } else if(b.t === 'called'){
    const c = callDrive(o);
    if(c){
      hd = c.hd; vd = c.vd; o._dist = c.d;
      // A giant that cannot turn does not run away from her job.
      if(o.noTurn && Math.abs(ordWrap(hd - o.head)) > Math.PI/2) vd = 0;
    }
  } else if(b.t === 'depart'){
    const n = (b.node && typeof jnById === 'function') ? jnById(b.node) : null;
    if(!n){ if(ordNavOK(o)) ordJumpOut(o); return null; }
    const nx = n.x*FIELD_K, ny = n.y*FIELD_K;
    hd = Math.atan2(ny - o.y, nx - o.x);
    vd = sp;
    // What has to land in the node is the vortex, which opens ahead of her
    // bow (fsOutLead), not her hull (F160).
    const lead = (typeof fsOutLead === 'function' && !ordSmall(o)) ? fsOutLead(o) : 0;
    // She jumps once her bow points at the node and the vortex, that far
    // ahead, falls inside it.
    const nr = (typeof jnSize === 'function' ? jnSize() : 0)*0.5*JN_IN;
    const dn = Math.hypot(nx - o.x, ny - o.y);
    if(ordNavOK(o) && (dn <= nr || (Math.abs(ordWrap(hd - o.head)) < 0.15 && dn <= lead + nr))){ ordJumpOut(o); return null; }
    ordDrive(o, hd, vd, dn);
    return null;
  }
  // dep: s seconds after the last waypoint she jumps out (freighters).
  // F210 (Silvio 16.12.2026: "Das macht keinen Sinn, dass die Bast einfach da
  // rumsteht"): she does not wait standing - she flies on along her nose,
  // turning away from the field edge in time, until she jumps.
  // F211 (Silvio 17.12.2026, M4: "Die Bast ... bleibt irgendwann einfach
  // stehen und macht nix"): 'weiter' without dep - she flies on the same way
  // until an event takes her off (her jump after the Rasputin).
  if(b.t === 'wp' && (b.dep != null || b.weiter) && !b.loop && b.p && o.wpI >= b.p.length){
    hd = o.head; vd = sp; o._dist = 1e9;
    o._depT = (o._depT || 0) + 1;
    // F233 (Silvio 23.12.2026, M29: "machen die beiden Omegas ... nochmal eine
    // Drehung bevor sie herauswarpen"): the field edge would turn her round
    // before the seconds are up - she jumps there and then instead.
    if(b.dep != null && ordNavOK(o) && (o._depT >= b.dep*TICK_HZ || ordEdge(o, hd) !== hd)){ ordJumpOut(o); return null; }
  }
  ordDrive(o, ordEdge(o, hd), vd, o._edge ? 0 : (o._dist || 0));
  o._dist = 0;
  return null;
}
// GRUNDREGELN 7: without navigation she cannot jump.
function ordNavOK(o){ return !(typeof hasSubsystems === 'function' && hasSubsystems(o) && !subOK(o, 'navigation')); }

// One step of a hostile ship on the new model: shields, drive, guns.
function ordEnemy(e){
  if(e.shHit > 0) e.shHit--;
  if(e.empT > 0) e.empT--;
  if(e.shDelay > 0) e.shDelay--;
  else if(e.maxSh && e.sh < e.maxSh) e.sh = Math.min(e.maxSh, e.sh + (e.shRe || SMALL_SH_RE));
  const tgt = ordMove(e);
  if(e.dead || e.warpOut > 0) return;
  if(ordSmall(e)){
    // F208: a craft that plays dead in the original (holdFire) fires
    // nothing, missiles included, until an order or the player wakes her.
    // F220 (M19): nor does one taken out of the fight (kulisse) - the disabled
    // Dragon went on launching missiles at the Charon.
    if(!coverHolds() && !e.holdFire && !e.silent && !e.scenery && !e.noFire){
      if(--e.fT <= 0) smallFire(e, tgt || smallTarget(e));
      turretTick(e, false);
      fireSecondaries(e, WPN[e.type]);
    }
  } else if((e.type !== 'freighter' || freighterArmed(e)) && !e.captured){
    if(e.beams === undefined){ e.beams = null; initBeams(e); }
    if(!e.gunT) initWeapons(e);
    if(!e.holdFire && !e.silent) capitalFire(e);
  }
}
// One step of one of ours on the new model.
function ordAlly(a){
  const tg = ordMove(a);
  if(a.dead || a.warpOut > 0) return;
  if(ordSmall(a)){
    if(a.disguised && coverHolds()) return;
    if(a.scenery || a.noFire) return;   // F220: out of the fight
    // F238 (Silvio, 24.12.2026: the waiting Ursas "machen gar nichts"): until her
    // attack order she turns her guns on whoever comes at her, not on the big ship
    const held = !tg && bombsHeld(a) ? nearestOf(enemies, a, 'small') : null;
    if(--a.fT <= 0) smallFire(a, tg || (held && held !== a ? held : null) || smallTarget(a));
    turretTick(a, false);
    fireSecondaries(a, a.secCfg || WPN[a.type]);
    return;
  }
  allyFire(a);
  updateBeams(a);
  // F235: the launchers of our big ships never fired, the foe's always did
  // (GRUNDREGELN 4: every capital ship fights with her standard weapons).
  if(!a.noFire && subOK(a, 'weapons')) fireSecondaries(a, WPN[a.type]);
}

// ── SHIPS THE PLAYER CALLS (F235, Silvio 23.12.2026) ─────────
// She jumps in to the left of the player, at his height, nose to the right,
// and then finds her own work: an attacker (Fenris, destroyers) goes for the
// ships marked to destroy, then for any other big foe; a protector
// (Leviathan) for the protected ship in the most danger. With no job of her
// kind she takes the other one, with none at all she closes up to the player.
// She keeps a job until it is done, so she does not swing between two.
// Ships marked to disable are never her target (gunsSpare).
const CALL_GAP_M = 60;         // clear water between her bow and the player
const CALL_FOE_M = 150;        // ... and to the hull of a hostile capital ship
const CALL_OWN_M = 10;         // ... and to any other big hull
const CALL_STEP_M = 25;        // grid of the search for a free place
const CALL_FOLLOW_M = 300;     // the player further off than this: she follows ...
const CALL_FOLLOW_STOP_M = 150;// ... until she is this close again (both from her hull)
const CALL_WARD_M = 80;        // a protector holds this far off her ward's hull
const CALL_REACH = 0.8;        // an attacker closes to this share of her guns' reach
const CALL_LOOK = 50;          // steps between two looks for work

function callStation(a){
  applySheet(a);
  const f = ordField(), U = SHEET_UPM, hl = ordHalfLen(a), hh = halfH(a);
  const x0 = f.x0 + hl, x1 = Math.max(x0, f.x1 - hl), y0 = f.y0 + hh, y1 = Math.max(y0, f.y1 - hh);
  const wx = Math.max(x0, Math.min(x1, player.x - CALL_GAP_M*U - hl));
  const wy = Math.max(y0, Math.min(y1, player.y));
  const list = [];
  for(const o of enemies.concat(allies)){
    if(o === a || o.dead || o.small || ordSmall(o) || o.warpOut > 0 || o.type === 'asteroid' || o.type === 'container') continue;
    const b = hullBox(o);
    list.push({b:b, need:(o.side !== 'ally' && isCapital(o) ? CALL_FOE_M : CALL_OWN_M)*U});
  }
  // Room left over at the tightest neighbour; 0 and more is a free place.
  const room = function(x, y){
    let m = 1e9;
    for(const q of list){
      const dx = Math.max(0, Math.abs(x - q.b.cx) - hl - q.b.hw), dy = Math.max(0, Math.abs(y - q.b.cy) - hh - q.b.hh);
      m = Math.min(m, Math.hypot(dx, dy) - q.need);
    }
    return m;
  };
  let bx = wx, by = wy;
  if(room(wx, wy) < 0){
    // The nearest free place: to the left before up or down, to the right
    // only when nothing else is free. None at all: the roomiest one.
    let bc = 1e12, br = -1e12, rx = wx, ry = wy;
    const st = CALL_STEP_M*U;
    const try1 = function(x, y){
      const r = room(x, y);
      if(r > br){ br = r; rx = x; ry = y; }
      if(r < 0) return;
      const c = (x <= wx ? wx - x : 3*(x - wx)) + 1.5*Math.abs(y - wy);
      if(c < bc){ bc = c; bx = x; by = y; }
    };
    for(let i = -Math.ceil((wx - x0)/st); i <= Math.ceil((x1 - wx)/st); i++)
      for(let j = -Math.ceil((wy - y0)/st); j <= Math.ceil((y1 - wy)/st); j++)
        try1(Math.max(x0, Math.min(x1, wx + i*st)), Math.max(y0, Math.min(y1, wy + j*st)));
    if(bc >= 1e12){ bx = rx; by = ry; }
  }
  a.x = a.warpX = a.targetX = bx; a.y = a.warpY = by; a.vy = 0;
  a.minY = y0; a.maxY = y1;
  const d = ALLY_DEFS[a.id];
  a.bef = {t: d && d.role ? 'called' : 'none', role: d && d.role};
}

// How near she has to come for all her guns to reach.
function callReach(o){
  let r = Infinity;
  const p = (mountsFor(o.img) || {}).primary || [];
  for(let i = 0; i < p.length; i++) r = Math.min(r, gunRange(capGun(o, i)));
  return r;
}
function callFoe(e){
  return !(e.dead || e.warp > 0 || e.warpOut > 0 || e.scenery || e.invuln || e.hidden || e.ignored || e.neutral ||
           ordSmall(e) || e.type === 'asteroid' || e.type === 'container' || neutralLike(e) || gunsSpare(e));
}
function callAttackJob(o){
  let best = null, bs = 1e18;
  for(const e of enemies){
    if(!callFoe(e)) continue;
    const marked = objMark(e) === 'destroy';
    if(!marked && !isCapital(e)) continue;
    const s = Math.hypot(e.x - o.x, e.y - o.y) + (marked ? 0 : 1e9);
    if(s < bs){ bs = s; best = e; }
  }
  return best;
}
function callThreat(p){
  let th = 0;
  for(const e of protAttackers(p)) th += protWeight(e);
  return th;
}
function callGuardJob(o){
  let best = null, bs = -1e18;
  for(const p of protShips()){
    if(p === o) continue;
    const s = callThreat(p)*1e9 - Math.hypot(p.x - o.x, p.y - o.y);
    if(s > bs){ bs = s; best = p; }
  }
  return best;
}
function callJob(o){
  const j = o._job, own = o.bef.role;
  const live = j && !j.t.dead && (j.kind === 'attack' ? enemies.indexOf(j.t) >= 0 && callFoe(j.t)
                                                      : protShips().indexOf(j.t) >= 0);
  // A ward nobody attacks is left for one in danger; anything else she finishes.
  if(live && j.kind === own && !(own === 'guard' && !callThreat(j.t))) return j;
  for(const kind of own === 'guard' ? ['guard', 'attack'] : ['attack', 'guard']){
    if(live && j.kind === kind && kind !== 'guard') return j;
    const t = kind === 'guard' ? callGuardJob(o) : callAttackJob(o);
    if(!t) continue;
    if(live && kind === 'guard' && j.kind === 'guard' && !callThreat(t)) return j;
    return {kind:kind, t:t};
  }
  return null;
}
// Where she steers this step: heading, wanted speed, distance. null: she holds.
function callDrive(o){
  if(o._jobT == null || --o._jobT <= 0){ o._job = callJob(o); o._jobT = CALL_LOOK; }
  const j = o._job, U = SHEET_UPM, hl = ordHalfLen(o);
  let t, near, far;
  if(j && !j.t.dead){
    t = j.t;
    const hulls = hl + ordHalfLen(t);
    near = j.kind === 'guard' ? hulls + CALL_WARD_M*U
         : Math.max(hulls + CALL_WARD_M*U, Math.min(hulls + ORD_STANDOFF_M*U, callReach(o)*CALL_REACH));
    far = near*1.1;
  } else {
    if(!player || player.dead || GS !== 'playing') return null;
    t = player; near = hl + CALL_FOLLOW_STOP_M*U; far = hl + CALL_FOLLOW_M*U;
  }
  const d = Math.hypot(t.x - o.x, t.y - o.y);
  if(d > far) o._callGo = true; else if(d < near) o._callGo = false;
  if(!o._callGo) return null;
  return {hd: Math.atan2(t.y - o.y, t.x - o.x), vd: o.spd || 0, d: d};
}

// ── WINGMEN AND PROTECTED SHIPS ──────────────────────────────
// GRUNDREGELN 6 (F202 part 7). Our small craft protect the ships the
// mission marks blue (PROTECT), actively: they go for the foes that attack
// such a ship, or close in on her, before those get their run in.
//   1. A 'guard' order from the original names her ship: that one.
//   2. Otherwise the most threatened protected ship; a bomber weighs far
//      more than a fighter.
//   3. Threatened alike: the wingmen share out evenly.
//   4. A wingman stays with her ship until no foe attacks it any more
//      (destroyed, jumped out or turned away), then chooses again.
// With no protected ship in danger she flies her own order.
const PROT_W_BOMBER = 5, PROT_W_FIGHTER = 1, PROT_W_CAPITAL = 3;
const PROT_NEAR_M = 700;       // a foe this close to a protected ship counts as attacking it

function protShips(){
  const out = [];
  for(const a of allies){
    if(a.dead || a.warp > 0 || a.warpOut > 0 || a.small) continue;
    if(missionMark(a) === MARK_WORDS.protect || a.guard) out.push(a);
  }
  return out;
}
// The foes attacking ship p: those that aim at her, and those that came
// close enough to start their run.
function protAttackers(p){
  const out = [];
  const near = PROT_NEAR_M*SHEET_UPM + ordHalfLen(p);
  for(const e of enemies){
    if(e.dead || e.warp > 0 || e.warpOut > 0 || e.scenery || e.type === 'asteroid' || e.type === 'container') continue;
    const at = e._tgt === p || (e.beams && e.beams.some(function(b){ return b.tgt === p; }));
    if(at || Math.hypot(e.x - p.x, e.y - p.y) < near) out.push(e);
  }
  return out;
}
function protWeight(e){
  if(e.type === 'bomber') return PROT_W_BOMBER;
  if(e.type === 'fighter') return PROT_W_FIGHTER;
  return gunIsBig(e) ? PROT_W_CAPITAL : PROT_W_FIGHTER;
}
// Picks her protected ship (rules 1 to 4) and returns the foe she goes for,
// or null when no protected ship is under attack.
function protTarget(w){
  if(w.side !== 'ally' || !ordSmall(w)) return null;
  const ships = protShips();
  // 1. her order names the ship
  if(w.bef && w.bef.t === 'guard'){
    const g = ordTarget(w);
    w._guard = g;
    if(g) return protPick(w, g);
    // F210 (M5): her ship is gone - she takes on the other blue ships
    // (the Plato's escape pod) by rules 2 to 4.
  }
  if(!ships.length){ w._guard = null; return null; }
  // 4. she keeps her ship while it is attacked
  if(w._guard && ships.indexOf(w._guard) >= 0){
    const t = protPick(w, w._guard);
    if(t) return t;
  }
  // 2 and 3: the threat on each ship, shared by the wingmen already on it
  let best = null, bs = 0;
  for(const p of ships){
    let th = 0;
    for(const e of protAttackers(p)) th += protWeight(e);
    if(!th) continue;
    let on = 0;
    for(const a of allies) if(a !== w && a._guard === p && !a.dead) on++;
    const sc = th/(on + 1);
    if(sc > bs){ bs = sc; best = p; }
  }
  w._guard = best;
  return best ? protPick(w, best) : null;
}
// Among the foes on her ship: a bomber before a fighter, the nearer first.
function protPick(w, p){
  let best = null, bs = -1;
  for(const e of protAttackers(p)){
    if(gunIsBig(e)) continue;              // a wingman does not dogfight a cruiser
    if(escortSpares(e)) continue;          // F240 (M4): nor a ship that is to be left alone - it sent her off after the nearest foe anywhere
    const d = Math.hypot(e.x - w.x, e.y - w.y);
    const s = protWeight(e)*1e6 - d;
    if(s > bs){ bs = s; best = e; }
  }
  return best;
}
