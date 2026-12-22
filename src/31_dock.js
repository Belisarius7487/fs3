// ── DOCKING FROM THE MODELS (F99, v283) ─────────────────────────────
// Decided by Silvio (24.10.2026): docking is never solved per mission or
// per ship. Every dock runs on the dock data of the FreeSpace models
// (tools/pof/mkdocks.py -> MOUNTS[hull].docks) and through one procedure:
//   go    she drives up - forwards, turning visibly - until she holds just
//         clear of the target, straight over or under its dock point; a
//         ship whose dock faces the same way as the target's rolls half
//         round on the way (the Halkins under the Taranis, F51)
//   in    she slides in, slowly and straight along the dock path (the
//         Chronos rises into the container, the Poseidon sinks onto it)
//   on    in contact: loading/boarding (dockHold) and the rest as before
// A container waits the way up its freighter needs it (dkPlanFor), and
// from the moment she slides in it is drawn with her, in her depth, so her
// arms and end blocks lie in front of it or behind it as they really are
// (f3dCargoHost, 59_field3d.js). Where the two touch comes from the height
// maps of both hulls: nothing goes through anything (dkMeet).
//
// Coordinates of a dock (mkdocks.py): shares of half the model's length,
// x along her length as the sprite faces, y down, d towards the viewer;
// half her length in the field is img.width*sc/2 (dkHalf).

const DK_SLIDE = 0.33;            // sliding in along the path, per step (0.6 DOCK_SPD)
const DK_MARGIN = 6;              // air left before she slides in
// F125 (v326, Silvio, 18.11.2026: "etwas zu nah an der Dragon ... ein, zwei
// Pixel Abstand waeren nicht schlimm"): two hulls docked keep a little air
// between them. Cargo still sits on its dock, where it belongs (F97).
const DK_AIR = 6;
// F125 (v328, Silvio, 18.11.2026: "Ich vermute, dass dies ein Problem der
// Perspektive ist"). He is right. The docking distance is worked out in the
// flat side view, but the field draws a real perspective (F3D_FOV): what
// sticks out of the plane towards the viewer is drawn larger and pushed
// outwards from the middle of the picture. A hull that reaches far out of
// the plane therefore covers more of the picture than her side view says -
// the Dragon is 9.4 m deep and only 4.9 m tall, almost twice as deep as she
// is high. So the air between two hulls grows with how far the two of them
// reach out of the plane. It is their models' own number, not a guess.
const DK_PERSP = 0.5;
// How far she reaches out of the plane beyond her own side view: only that
// part of her can cover what the side view says is still free. A hull no
// deeper than she is tall (almost all of them) adds nothing.
// Only a hull of fighter size counts: there her depth is of the same order
// as the whole picture she makes, so what swings out of the plane really
// covers her neighbour. On a cruiser the dock sits on a hull many times
// larger, and M11 and M13 are judged and stay as they are.
function dkOut(o){
  const m = mountsFor(o.img);
  if(!m || !m.m3d || !m.m3d.len || !dkFlies(o)) return 0;
  return Math.max(0, dkHalf(o)*(m.m3d.size[2] - m.m3d.size[1])/m.m3d.len);
}
const DK_DEPTH_STEPS = 80;        // a container goes into her depth (0.8 s)

function dkList(o){ const m = o && mountsFor(o.img); return (m && m.docks) || []; }
// Has this hull dock data from its model (the new form)?
function dkHas(o){ const l = dkList(o); return !!(l.length && l[0].p && l[0].hm); }
function dkHalf(o){ const img = IMGS[o.img]; return img ? img.width*o.sc*0.5 : 30; }
function dkIsCargo(d){ return /cargo/i.test((d && d.n) || ''); }
// A dock facing straight into or out of the picture (the Faustus' port and
// starboard docks) cannot be reached in a side view.
function dkInPlane(d){ return !!(d && d.v && Math.abs(d.v[2]) < 0.7); }
// Which of her docks a ship uses: a container is taken on her cargo dock,
// a ship is met with her first other dock.
function dkPick(o, toCargo){
  const L = dkList(o);
  if(o.type === 'container' || L.length < 2) return 0;
  let i = toCargo ? L.findIndex(function(d){ return dkIsCargo(d) && dkInPlane(d); }) : -1;
  if(i < 0) i = L.findIndex(function(d){ return !dkIsCargo(d) && dkInPlane(d); });
  if(i < 0) i = L.findIndex(dkInPlane);
  return i < 0 ? 0 : i;
}
// Cargo riding from the start (ride/slot): slot n is her n-th cargo dock,
// those on the side towards the viewer first (the Asmodeus has two on
// each side; one behind the other would hide).
function dkRideIndex(f, slot, c){
  const L = dkList(f), near = [], far = [];
  // F177 (v432): the side the container's own dock lies on in the picture's
  // depth decides which of her docks it meets (the SAC 2's dock lies at
  // z -0.20, so on the Asmodeus it takes the docks at z -0.25, not +0.25).
  const cd = c && dkList(c)[0], cz = (cd && cd.p && cd.p[2] < 0) ? -1 : 1;
  L.forEach(function(d, i){ if(dkIsCargo(d) && dkInPlane(d)) (d.p[2]*cz >= 0 ? near : far).push(i); });
  const all = near.concat(far);
  return all.length ? all[Math.min(slot || 0, all.length - 1)] : dkPick(f, true);
}
// Is she drawn facing right (the 3D model's yaw, f3dMat)?
function dkRight(o, flip){ return (spriteFacing(o.img) === 'right') !== !!(flip == null ? o.flip : flip); }
// Dock i of o in the field: position, depth (towards the viewer, relative
// to her middle) and the way it faces. r: her roll (1, or -1 rolled half
// round); flip: her heading if it is not the present one.
// Shortest way round from one angle to another.
function dkAngDiff(to, from){
  let d = to - from;
  while(d >  Math.PI) d -= Math.PI*2;
  while(d < -Math.PI) d += Math.PI*2;
  return d;
}
const DK_TURN = Math.PI/DOCK_ROLL_STEPS;   // F125: same rate as her half roll
// F125 (v327, Silvio, 18.11.2026: "Sie soll sich auf dem Spielfeld bewegen
// als waere sie ein Jaeger, sprich auch beim Anflug drehen und ausrichten
// koennen"). A hull of fighter size does just that on her way in: she looks
// the way she is going and turns into it, the same poseFor every fighter
// uses. Larger hulls keep the heading they had (F24, F101).
const DK_FLY_LEN = 30;     // metres - fighter size (the Elysium, 32 m, is not one)
function dkFlies(o){
  const L = (typeof HULL_LEN !== 'undefined') ? HULL_LEN[o.img] : null;
  return L != null && L < DK_FLY_LEN;
}
// F139 (v349, Silvio, 23.11.2026: "Ich wuerde vorschlagen, dass alle Schiffe
// kleiner als Kreuzer sich wie Jaeger im Flug verhalten"). This is the mark
// for FLYING, not for the dock approach: the approach still goes by
// DK_FLY_LEN above, because carrying it over there makes the Ma'at pass over
// her container (docksim 13) and takes the Elysium's turn-round away
// (docksim 14, F101) - Silvio's call, not mine.
// The mark is the shortest cruiser there is, read from the hulls themselves
// so it stays true when one is added.
let FLY_CR_LEN = 0;
function flyCrLen(){
  if(FLY_CR_LEN || typeof HULL_LEN === 'undefined') return FLY_CR_LEN || 194;
  let m = 0;
  for(const k in HULL_LEN) if(hullClass(k) === 'cr' && HULL_LEN[k] > 0)
    m = (m === 0) ? HULL_LEN[k] : Math.min(m, HULL_LEN[k]);
  FLY_CR_LEN = m || 194;
  return FLY_CR_LEN;
}
// F140 (v350, Silvio, 23.11.2026): the KIND of ship decides, not her length.
// "Diese sind keine Kreuzer oder groesser, sondern halt relativ grosse
// Frachter. Sie sollten sich also ebenfalls wie kleinere Schiffe verhalten."
// So freighters, transports, cargo and escape pods behave like small ships
// however long they are - the Triton is 313 m and still a freighter. Silvio,
// 24.11.2026, takes the remaining non-combatants in as well: the gas miners,
// the Hippocrates and the Imhotep/Faustus. Warships (cruiser, corvette,
// destroyer, juggernaut), installations, sentry guns and the AWACS hulls
// keep the heading they had (F24, F101).
const FLY_KIND = {fi:1, bo:1, ep:1, su:1, fr:1, tr:1, fc:1, gm:1, me:1, sc:1};
// She looks where she is going and turns into her course. The length mark
// stays as a SECOND way in, so nothing that has flown like a fighter since
// v349 loses it (the Charybdis at 181 m is the only one it still carries).
function flyLikeFighter(o){
  if(FLY_KIND[hullClass(o.img)]) return true;
  const L = (typeof HULL_LEN !== 'undefined') ? HULL_LEN[o.img] : null;
  return L != null && L < flyCrLen();
}
// F156 (v386): once she is off the dock and bound for a jump node, dkFly
// steers her - it turns her heading a step at a time and sets her picture
// from it every step (F139/F140). A faceTurn on top of that is a second
// hand on the same wheel, and the two fight: dkFly has her facing her
// course within a step, the mirror turn keeps squashing her through it and
// then flips her back when it runs out, which starts the whole thing
// again. Silvio, 28.11.2026: "mitten in der Drehung schauen sie ploetzlich
// wieder nach rechts, nur um dann direkt nach links zu snappen." Measured
// in v385: the turn restarted once, crossed the mirror twice and held her
// squashed for 149 steps. A hull that does not fly like a fighter keeps
// the mirror turn - nothing else steers her.
function dkSteersHerself(o){
  // v430 (F177, Elysium M14): a freighter or transport that runs on frSteer
  // (tickCrossGuards, escape) steers herself too, node or not - the mirror
  // turn on top of frSteer turned her a second time.
  return !!o && flyLikeFighter(o) && (!!o.toNode || (typeof frFlies === 'function' && frFlies(o)));
}
// What she is to do with her nose the moment she leaves a dock. One that
// steers herself reads her heading back out of the pose she is drawn in
// and turns from there; everyone else keeps the mirror turn.
// The read-back is the other half of F156 and the reason she snapped:
// while she sat alongside, the docking flow turned her picture and left
// her heading where it last was. Measured in v385: drawn facing right
// (ang 0.00, not mirrored) with a heading of 3.14 - a half turn apart. So
// dkFly thought her nose was already where it had to go and put her round
// in one step. Read back out of ang and the mirror flag, she turns the
// whole way at her own rate (DK_TURN), which is what F24 asks for.
function dkCastOffTurn(o){
  if(!o) return;
  if(dkSteersHerself(o)){ o.head = (o.ang || 0) + (o.flip ? Math.PI : 0); return; }
  faceTurn(o, o.crossing < 0);
}
// Steer her heading towards want, a step at a time, and draw her from it.
// True once she is there.
function dkFly(o, want){
  if(o.head == null) o.head = (o.ang || 0) + (o.flip ? Math.PI : 0);
  const off = dkAngDiff(want, o.head);
  const rate = (typeof frFlies === 'function' && frFlies(o)) ? frTurn(o) : DK_TURN;   // F177
  o.head += (Math.abs(off) <= rate ? off : (off > 0 ? rate : -rate));
  frPose(o);
  return Math.abs(dkAngDiff(want, o.head)) <= 1e-3;
}
// F177 (Silvio, 5.12.2026): freighters and transports fly "wie die Jaeger im
// Spiel (Nase immer in Flugrichtung, Kurven in jede Richtung, auch nach oben
// und unten, nur langsamer und mit weiteren Boegen - genau so". Their turn
// rate comes from FreeSpace as the fighters' does (aiTurn): ships.tbl
// $Rotation time, first value, seconds (FS1/FSPort table; Argo, Triton and
// Dis are not in our tables and take the value of their kind).
const FR_ROT = {frposeidon: 15, frchronos: 25, frbast: 25, frmaat: 25, frsatis: 25, frmephisto: 25, frasmodeus: 25, trelysium: 4, trazrael: 4, trisis: 4};
const FR_ROT_KIND = {fr: 25, tr: 4};
const FR_MIN_FWD = 0.4;
function frTurn(o){
  const r = FR_ROT[o.img] || FR_ROT_KIND[hullClass(o.img)];
  return r ? AI_TURN_ANCHOR*4.0/r : DK_TURN;
}
function frFlies(o){ return !!o && !!FR_ROT_KIND[hullClass(o.img)]; }
// Draw her from her heading. Past the vertical poseFor mirrors her, so her
// belly stays down - for a fighter (f3dTurnRoll rolls the picture) and for
// a freighter. A mirrored side view is the hull rolled half round her
// length, so a freighter (and the cargo on her, carryCargo) takes that half
// roll as frRollP and rolls back out of it at her own rate: no snap of her
// hull or of the container on her dock (F177, M3: 16 px at the flip).
function frPose(o){
  const was = !!o.flip, ps = poseFor(o.head, o.flip);
  o.ang = ps.ang; o.flip = ps.flip;
  if(frFlies(o) && o.flip !== was){
    let p = (o.frRollP || 0) + 1;
    if(p > 1) p -= 2;
    o.frRollP = p;
  }
  rollSync(o);
}
// Once a step for every ship (tickCarry): the roll out of a mirrored pose
// goes on at her own rate whatever she is doing - flying, sliding in to
// dock or lying docked.
function frRollStep(o){
  if(!o.frRollP) return;
  // F205: a ship of the new flight model rolls the half turn in the time
  // she takes to turn a quarter (sheet turn rate): a Deimos about 12 s
  const st = (frFlies(o) ? frTurn(o) : (o._ord && o.turn > 0) ? 2*o.turn : DK_TURN)/Math.PI;
  o.frRollP = Math.abs(o.frRollP) <= st ? 0 : o.frRollP - Math.sign(o.frRollP)*st;
  rollSync(o);
}
// rollC from both rolls: the half roll of a dock (rollV, F51) and the one
// out of a mirrored pose (frRollP)
function rollSync(o){
  // F216: once both rolls are done she lies upright again. Returning without a
  // word left rollC at the last half roll - a ship given her heading at the
  // start (bef.h, F209) stayed drawn on her back for good (M11 Taranis).
  if(o.rollV == null && !o.frRollP){ if(o.rollC != null) o.rollC = 1; return; }
  o.rollC = Math.cos(Math.PI*((o.rollV || 0) + (o.frRollP || 0)));
}
// One step towards (tx, ty): turn the nose at her own rate, then move along
// the nose - never sideways. Off her course she slows down, but never below
// FR_MIN_FWD of her speed: like a fighter she keeps going and comes round
// in a wide curve (Silvio, F177: "nur langsamer und mit weiteren Boegen").
// Close to the point she slows enough that her curve still reaches it
// instead of circling it. Returns the distance left.
function frSteer(o, tx, ty, spd){
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  // F220 (M20, Silvio 19.12.2026: "Die Mephisto-Frachter warpen komplett
  // waagerecht nach links aus, selbst sie schraeg liegen"): her vortex is set
  // where her nose points as the jump begins (fsWarp). From then on she holds
  // that course - she went on turning towards her exit, cargo and all.
  if(o.warpOut > 0) return d;
  if(d < 0.5){ o.x = tx; o.y = ty; return 0; }
  const want = Math.atan2(dy, dx);
  if(o.head == null) o.head = (o.ang || 0) + (o.flip ? Math.PI : 0);
  const rate = frFlies(o) ? frTurn(o) : DK_TURN;
  const off0 = dkAngDiff(want, o.head);
  o.head += (Math.abs(off0) <= rate ? off0 : (off0 > 0 ? rate : -rate));
  frPose(o);
  const off = Math.abs(dkAngDiff(want, o.head));
  let v = Math.min(d, spd*Math.max(FR_MIN_FWD, Math.cos(Math.min(off, Math.PI/2))));
  // her circle through the point (chord d = 2 R sin off): slower if it
  // would be too wide to reach it
  const sn = Math.sin(off);
  if(sn > 1e-3) v = Math.min(v, rate*d/(2*sn));
  o.x += Math.cos(o.head)*v; o.y += Math.sin(o.head)*v;
  return Math.hypot(tx - o.x, ty - o.y);
}
function dkPose(o, i, r, flip, noAng, angAt){
  const d = dkList(o)[i], H = dkHalf(o);
  const sx = (flip != null) ? ((flip ? -1 : 1)) : (o.flip ? -1 : 1)*(o.turnC != null ? o.turnC : 1);
  if(r == null) r = (o.rollC != null ? o.rollC : 1);
  const ds = (dkRight(o, flip) ? -1 : 1)*r;
  let px = d.p[0]*H*sx, py = d.p[1]*H*r, vx = d.v[0]*sx, vy = d.v[1]*r;
  // F125 (v325): a hull drawn at a free angle carries her dock round with
  // her - a fighter keeps the angle she had when she was disabled, and is
  // never turned to suit the ship coming for her (Silvio, 18.11.2026).
  // mountPos does the same for the gun mounts. noAng: dkMeet measures the
  // two height maps in the upright frame, which is right because both
  // hulls of a pair end up turned by the same angle.
  const a = noAng ? 0 : (angAt != null ? angAt : (o.ang || 0));
  if(a){
    const ca = Math.cos(a), sa = Math.sin(a);
    const qx = px*ca - py*sa, qy = px*sa + py*ca;
    const wx = vx*ca - vy*sa, wy = vx*sa + vy*ca;
    px = qx; py = qy; vx = wx; vy = wy;
  }
  return {x: o.x + px, y: o.y + py, z: d.p[2]*H*ds,
          vx: vx, vy: vy, sx: sx, r: r, ds: ds, d: d, H: H};
}
function dkGrid(d){
  const hm = d && d.hm;
  if(!hm) return null;
  if(!hm._g) hm._g = String(hm.g).split(',').map(function(s){ return s === '' ? null : (+s)/1000; });
  return hm;
}
// How far the hull reaches out beyond the dock's plane (field units).
function dkClear(o, i){ const d = dkList(o)[i]; return (d && d.clear || 0)*dkHalf(o); }
// How A and B meet, docked face to face: the gap between their two dock
// points - the least at which no cell of A's height map meets one of B's
// (a container that fits sits on her dock, gap 0; one too long for the
// Chronos' deck rests on her end blocks) - and, for a container, how much
// thinner than its model it is drawn towards the viewer.
// Why thinner: the side view shows a container's length and height, never
// its depth. The Poseidon's arms hold it from both sides (Silvio, F97); a
// container wider than the room between them is drawn only as deep as
// that room, as F97 did with a fixed share (v281) - here the room is
// measured on her model. A wall is a row of her hull reaching out beyond
// DK_WALL of the container's height, inside its length; low bumps on a
// deck (the Bast) are no walls, the container rests on them.
const DK_CLIP_M = 2;     // F177: metres of a container's ends that may lie in her hull
const DK_WALL = 0.3;
function dkMeet(A, iA, rA, fA, B, iB, rB, thinOk){
  const PA = dkPose(A, iA, rA, fA, true), PB = dkPose(B, iB, rB, null, true);
  const ga = dkGrid(PA.d), gb = dkGrid(PB.d);
  if(!ga || !gb) return {gap: 0, thin: 1};
  // the common line along both dock planes in the picture
  let tx = -PB.vy, ty = PB.vx; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
  const ka = (ga.uv[0]*PA.sx*tx + ga.uv[1]*PA.r*ty), kb = (gb.uv[0]*PB.sx*tx + gb.uv[1]*PB.r*ty);
  if(Math.abs(kb) < 0.3 || Math.abs(gb.wd) < 0.3) return {gap: 0, thin: 1};   // not face to face
  const ca = ga.c*PA.H, cb = gb.c*PB.H;
  const wa = ga.wd*PA.ds, wb = gb.wd*PB.ds;
  // B's extent along the line and across (depth), field units
  let s0 = 1e9, s1 = -1e9, half = 0;
  for(let r = 0; r < gb.nw; r++) for(let c = 0; c < gb.nu; c++){
    if(gb._g[r*gb.nu + c] == null) continue;
    const sv = (c + gb.u0)*cb*kb, dv = Math.abs((r + gb.w0)*cb*wb);
    if(sv < s0) s0 = sv; if(sv > s1) s1 = sv; if(dv > half) half = dv;
  }
  let thin = 1;
  if(thinOk && half > 0){
    const wall = DK_WALL*dkDepthOf(B, iB);
    let near = 1e9, mid = false;
    for(let r = 0; r < ga.nw; r++){
      const dep = (r + ga.w0)*ca*wa;
      let isWall = false;
      for(let c = 0; c < ga.nu && !isWall; c++){
        const ha = ga._g[r*ga.nu + c], sv = (c + ga.u0)*ca*ka;
        if(ha != null && ha*PA.H > wall && sv >= s0 - ca && sv <= s1 + ca) isWall = true;
      }
      if(!isWall) continue;
      if(Math.abs(dep) < ca) mid = true;
      near = Math.min(near, Math.abs(dep) - ca);
    }
    if(!mid && near < half) thin = Math.max(0.05, near/half);
  }
  // F177 (Silvio, 5.12.2026: "In Freespace passen sie ja auch"; the TAC 1
  // lies lengthwise on the Chronos): FreeSpace puts the two dock points on
  // each other and keeps nothing apart. The TAC 1 is 58 m, the Chronos'
  // deck between her end blocks 55 m - its ends lie a metre or two in her
  // blocks there. So at a container the last DK_CLIP_M metres of each of
  // its ends may lie in her hull; anything more still holds it off.
  let e0 = -1e9, e1 = 1e9;
  if(thinOk && s1 > s0){
    const mb = mountsFor(B.img), Lb = mb && mb.m3d && mb.m3d.len;
    const cl = Lb ? DK_CLIP_M*dkHalf(B)/(Lb/2) : 0;
    if(cl > 0 && s1 - s0 > 4*cl){ e0 = s0 + cl; e1 = s1 - cl; }
  }
  let gap = -1e9;
  for(let r = 0; r < ga.nw; r++){
    const dep = (r + ga.w0)*ca*wa;                    // depth of this row
    const jb = Math.round(dep/thin/(cb*wb)) - gb.w0;
    if(jb < 0 || jb >= gb.nw) continue;
    for(let c = 0; c < ga.nu; c++){
      const ha = ga._g[r*ga.nu + c];
      if(ha == null) continue;
      const sv = (c + ga.u0)*ca*ka;                    // along the line
      if(sv < e0 || sv > e1) continue;                 // its ends (F177)
      const ib = Math.round(sv/(cb*kb)) - gb.u0;
      if(ib < 0 || ib >= gb.nu) continue;
      const hb = gb._g[jb*gb.nu + ib];
      if(hb == null) continue;
      const g = ha*PA.H + hb*PB.H;
      if(g > gap) gap = g;
    }
  }
  return {gap: Math.max(0, gap), thin: thin};
}
// A hull's own height along the way its dock faces (field units): a
// container stands this tall off her dock.
function dkDepthOf(o, i){
  const m = mountsFor(o.img), d = dkList(o)[i];
  if(!m || !m.m3d || !d) return 0;
  const sz = m.m3d.size, k = dkHalf(o)/(m.m3d.len/2);
  return (Math.abs(d.v[1]) >= Math.abs(d.v[0]) ? sz[1] : sz[0])*k;
}
// Must she roll half round to meet this dock? Her dock and the target's
// must face each other.
function dkMustRoll(A, iA, B, iB){
  const a = dkList(A)[iA], b = dkPose(B, iB);
  if(!a) return false;
  // F216 (Silvio 18.12.2026, M11: the Halkins docked upright instead of on
  // her back): rollC also carries a half roll out of a mirrored pose that is
  // still running (frRollP) and ends upright - read only the dock roll.
  const ay = a.v[1]*(A.rollV != null ? Math.cos(Math.PI*A.rollV) : 1);
  return Math.abs(b.vy) >= Math.abs(b.vx) && ay*b.vy > 0;
}
// Before a container ever moves: which of a group lie upside down, so that
// every freighter coming for the group finds one the way up she needs it
// (the Poseidon holds a VC3 under her keel, the Chronos and the Ma'at on
// their decks). Each freighter that needs one takes the nearest still free.
let DK_PLAN = {wave: null, g: {}};
function dkNeedsUpsideDown(dkey, ckey){
  const dm = MOUNTS[dkey], cm = MOUNTS[ckey];
  if(!dm || !cm || !dm.docks || !cm.docks || !cm.docks[0] || !cm.docks[0].v) return false;
  const i = dm.docks.findIndex(function(d){ return dkIsCargo(d) && dkInPlane(d); });
  const a = dm.docks[i < 0 ? 0 : i];
  return !!(a && a.v && a.v[1]*cm.docks[0].v[1] > 0);
}
function dkPlanFor(gid){
  const w = (typeof wave !== 'undefined') ? wave : 0;
  if(DK_PLAN.wave !== w) DK_PLAN = {wave: w, g: {}};
  if(DK_PLAN.g[gid]) return DK_PLAN.g[gid];
  const def = (typeof SCRIPT_WAVES !== 'undefined') ? SCRIPT_WAVES[w] : null, us = (def && def.u) || [];
  const conts = us.filter(function(u){ return u.id === gid && u.c === 'fc'; });
  const plan = {n: 0, flip: conts.map(function(){ return false; })};
  for(const u of us){
    if(u.dockTo !== gid || !u.spr) continue;
    let best = -1, bd = 1e18;
    conts.forEach(function(c, j){
      if(plan.flip[j] || !dkNeedsUpsideDown(u.spr, c.spr)) return;
      const d = Math.pow((c.x||0) - (u.x||0), 2) + Math.pow((c.y||0) - (u.y||0), 2);
      if(d < bd){ bd = d; best = j; }
    });
    if(best >= 0) plan.flip[best] = true;
  }
  return DK_PLAN.g[gid] = plan;
}
// A container as it is placed: upside down if its plan says so.
function dkPlaceCargo(e, uid){
  if(!e || e.type !== 'container' || !uid || !dkHas(e)) return;
  // F177 (v433): while a container rides, it lies the way its carrier needs
  // (tickRiders); freed, it is NOT turned for the freighter that will fetch
  // it - she rolls to meet it (Silvio, 6.12.2026, dkMustRoll).
  const plan = dkPlanFor(uid), j = plan.n++;
  if(plan.flip[j]){ e.rollV = 1; e.rollC = -1; }
}
// Where carried cargo sits: its dock on hers, as far off as their two
// hulls let it (dkMeet). Also its depth against her middle (c._seatZ)
// and how thin it is drawn between her arms (c._thin).
// Pairs whose carrier reaches INTO the cargo: the seat moves in by this share
// of the cargo's length, measured from the model pictures (Silvio, FRED view
// of the Dis, 13.12.2026: her arms run into the SAC 3's open rear end).
const DK_SEAT_IN = {'frdis|fcsac3': 0.10};
function dkSeat(f, c, iA){
  if(iA == null) iA = (f._dk && f._dk.t === c) ? f._dk.iA : dkPick(f, true);
  if(c._gapFor !== f || c._gapI !== iA){
    c._gapFor = f; c._gapI = iA;
    const mt = dkMeet(f, iA, null, null, c, 0, null, true);
    c._gap = mt.gap; c._thin = mt.thin;
  }
  const A = dkPose(f, iA), C = dkPose(c, 0);
  const _in = DK_SEAT_IN[f.img + '|' + c.img];
  let gp = c._gap;
  if(_in){ const ci = IMGS[c.img]; if(ci) gp -= _in*ci.width*c.sc; }
  const px = A.x + A.vx*gp, py = A.y + A.vy*gp;
  c._seatZ = A.z - C.z;
  return {x: px - (C.x - c.x), y: py - (C.y - c.y)};
}
// One step of her way to the dock. True once she is in contact.
function dkApproach(e, t){
  const toC = t.type === 'container';
  let k = e._dk;
  if(!k || k.t !== t){
    k = e._dk = {t: t, iA: dkPick(e, toC), iB: dkPick(t, false), ph: 'go'};
    // the way she flies to it: towards it, from the side she comes from
    // (nothing flies backwards, F24)
    k.left = t.x < e.x;
    // F101 (v285, Silvio: the Elysium jumped out backwards with the Ramses):
    // the way she faces once docked. At a container, the way she came. At a
    // ship, the way that ship faces - docked ships jump together through
    // the larger one's vortex (tickDockWarp), so both must face its way. If
    // that is not the way she came, she turns round at her standoff before
    // she slides in (below). The target's own turn, if it is in one, counts.
    k.wantLeft = toC ? k.left : !dkRight(t, t._face ? t._face.want : null);
    k.flip = needsFlip(e.img, k.wantLeft);
    k.roll = dkMustRoll(e, k.iA, t, k.iB);
    const r0 = (e.rollC != null ? e.rollC : 1);
    k.rEnd = k.roll ? -r0 : r0;
    const mt = dkMeet(e, k.iA, k.rEnd, k.flip, t, k.iB, null, toC);
    k.gap = mt.gap + (toC ? 0 : DK_AIR + DK_PERSP*(dkOut(e) + dkOut(t))); k.thin = mt.thin;
    k.stand = Math.max(k.gap, dkClear(e, k.iA) + dkClear(t, k.iB)) + DK_MARGIN;
    // F176 (Silvio, 4.12.2026: "Der chronos, der an der ratna andocken
    // soll, fliegt, obwohl seine Schnauze nach links ausgerichtet ist,
    // senkrecht nach unten"): on her way to a SHIP the kind decides (F140),
    // not the length - she turns into her course. To a container the old
    // rule stays (docksim 13, 14).
    k.fly = dkFlies(e) || flyLikeFighter(e);   // F177: to cargo as well
    // F125 (v327): docked she lies the way the target lies - same angle,
    // nose the same way. Her standoff is worked out from that pose, not
    // from the one she is turning through, so it does not wander while
    // she turns.
    k.ang = t.ang || 0;
    if(k.fly){
      // to a container she keeps the way she came (k.wantLeft), so her
      // last leg runs along her nose and she needs no turn at the end
      if(!toC) k.flip = !!t.flip;
      if(e.head == null) e.head = (e.ang || 0) + (e.flip ? Math.PI : 0);
    } else {
      const goFlip = needsFlip(e.img, k.left);
      if(!!e.flip !== goFlip){
        // F96: one seen arriving turns; one there from the start is set
        if(!(e.warpMax > 1) && !e._dockFaced){ e.flip = goFlip; }
        else faceTurn(e, k.left);
      }
    }
    e._dockFaced = true;
  }
  // her half roll (v254, F51), now wherever the two docks face the same way
  if(k.roll && (e.rollV == null || e.rollV < 1)){
    if(e.rollV == null) e.rollV = 0;
    e.rollV = Math.min(1, e.rollV + 1/DOCK_ROLL_STEPS);
    rollSync(e);
  }
  // F125 (v325/v326, Silvio, 18.11.2026): the target lies where it was left
  // and is never turned; the ship coming for it turns into its angle, a
  // little each step so the turn is seen. v326: only once she is at her
  // standoff (k.atStand), with her other turn and her roll - she flew the
  // whole way already lying in the docked angle before ("statt sich erst
  // dann in Position auszurichten, wenn sie bei der Dragon angekommen
  // ist"). A target lying upright leaves her exactly as she was.
  const B = dkPose(t, k.iB), A = dkPose(e, k.iA, k.rEnd, k.flip, false, k.ang);
  const ox = A.x - e.x, oy = A.y - e.y;
  if(k.ph === 'go'){
    const hx = B.x + B.vx*k.stand - ox, hy = B.y + B.vy*k.stand - oy;
    const dx = hx - e.x, dy = hy - e.y, L = Math.hypot(dx, dy);
    if(k.best == null || L < k.best - 0.05){ k.best = L; k.stall = 0; } else k.stall++;
    if(L > 1 && !(L <= DOCK_NEAR && k.stall > 60)){
      // lengthwise over the target, but not yet at her height: height
      // first, so she never sweeps through it
      const over = Math.abs(e.x - t.x) < dkHalf(e) + dkHalf(t) + DK_MARGIN;
      // F173: dockSpd - an approach on the mission's own pace (M35: the
      // Aries must give the player time to catch her on her way in). In
      // mission units per step like a runner's escape, so it scales with the
      // field and the trip takes the same time in any of them.
      const _ds = e.dockSpd ? e.dockSpd*FIELD_K : DOCK_SPD;
      let mx = Math.max(-_ds*1.6, Math.min(_ds*1.6, dx));
      const my = Math.max(-_ds, Math.min(_ds, dy));
      if(over && Math.abs(dy) > 2) mx = 0;
      // F177: one that flies like a fighter moves along her nose, never
      // sideways - the Chronos of M40 slid down while her nose turned.
      // Not yet at her standoff height, she first makes for a point at that
      // height beside the target, so her curve never cuts across it; from
      // there she follows the line at that height to her standoff. Over
      // it already (set there at the start), she rises straight as before.
      if(k.fly){   // v428: also from over the target - she curves out beside it, never rises straight (Silvio, 6.12.2026, Azrael M40)
        if(k.wDone == null) k.wDone = Math.abs(dy) <= 2;
        let tx = hx, ty = hy;
        if(!k.wDone){
          const side = (e.x < t.x) ? -1 : 1, reach = dkHalf(e) + dkHalf(t) + DK_MARGIN*3;
          tx = t.x + side*reach;
          if(Math.hypot(tx - e.x, ty - e.y) < 8) k.wDone = true;
        }
        if(k.wDone){
          // a point a little ahead on the line, so she settles onto it
          const ahead = 30;
          if(Math.abs(hx - e.x) > ahead) tx = e.x + Math.sign(hx - e.x)*ahead;
        }
        frSteer(e, tx, ty, _ds*1.6);
        return false;
      }
      e.x += mx; e.y += my;
      return false;
    }
    // on the spot before she turns: the last bit of the way is still forwards
    if(L <= 1){ e.x = hx; e.y = hy; }        // held off the spot (field edge): slides from where she is
    // F101 (v285): at her standoff she turns, visibly, to the way she will
    // face docked - only now, so she never flies backwards on her way here
    k.atStand = true;
    if(k.fly){
      // on the spot, into the way the target lies - she held her course
      // the whole way here
      if(!dkFly(e, k.ang + (k.flip ? Math.PI : 0))) return false;
    } else {
      if(!e._face && !!e.flip !== k.flip) faceTurn(e, k.wantLeft);
      const aOff = dkAngDiff(k.ang, e.ang || 0);
      if(Math.abs(aOff) > 1e-3){
        e.ang = (e.ang || 0) + (Math.abs(aOff) <= DK_TURN ? aOff : (aOff > 0 ? DK_TURN : -DK_TURN));
        return false;
      }
    }
    if((k.roll && e.rollV < 1) || e._face) return false;   // turned and rolled first
    k.ph = 'in';
  }
  if(k.ph === 'in'){
    // from now on it is drawn with her, in her depth (f3dCargoHost)
    if(toC){ t._inBy = e; t._dz = Math.min(1, (t._dz || 0) + 1/DK_DEPTH_STEPS); t._seatZ = A.z - B.z;
             t._thin = k.thin; t._gapFor = e; t._gapI = k.iA; t._gap = k.gap; }
    const cx = B.x + B.vx*k.gap - ox, cy = B.y + B.vy*k.gap - oy;
    const dx = cx - e.x, dy = cy - e.y, L = Math.hypot(dx, dy);
    if(L > DK_SLIDE){ e.x += dx/L*DK_SLIDE; e.y += dy/L*DK_SLIDE; return false; }
    e.x = cx; e.y = cy;
    if(toC && t._dz < 1) return false;
    k.ph = 'on';
  }
  return true;
}
// Casting off (abdocken): she slides back out along the dock path before
// she turns and goes (tickCrossGuards).
function dkCastOff(u){
  const k = u._dk;
  if(!k || k.ph !== 'on' || !k.t) return false;
  const B = dkPose(k.t, k.iB);
  u._dkOut = {vx: B.vx, vy: B.vy, left: Math.max(0, k.stand - k.gap)};
  return true;
}
function dkCastOffStep(a){
  const o = a._dkOut;
  if(!o) return false;
  const s = Math.min(DK_SLIDE, o.left);
  a.x += o.vx*s; a.y += o.vy*s; o.left -= s;
  if(o.left <= 0){ a._dkOut = null; dkCastOffTurn(a); }
  return true;
}
// For the checks (docksim): how a freighter of key dk and a container of
// key ck at scale big meet - the gap, the container's height, whether she
// must roll and whether the container lies upside down.
function dkPairInfo(dk, ck, big){
  const f = {img: dk, x: 0, y: 0, sc: 1, flip: false}, c = {img: ck, type: 'container', x: 0, y: 0, sc: big || 1, flip: false};
  const ifr = IMGS[dk], ic = IMGS[ck];
  if(ifr && typeof hullWidth === 'function') f.sc = hullWidth(dk)/ifr.width;
  if(ic && typeof hullWidth === 'function') c.sc = hullWidth(ck)/ic.width*(big || 1);
  const up = dkNeedsUpsideDown(dk, ck);
  if(up){ c.rollV = 1; c.rollC = -1; }
  const iA = dkPick(f, true), mt = dkMeet(f, iA, null, null, c, 0, null, true);
  return {gap: mt.gap, thin: mt.thin, height: dkDepthOf(c, 0), upsideDown: up,
          roll: dkMustRoll(f, iA, c, 0)};
}
