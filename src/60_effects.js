// ── HIT EFFECTS ──────────────────────────────────────────
// Both of these make the sparks at the point of impact, and they are
// called wherever anything is hit - an enemy, a rammed asteroid, the player.
// They used to set a full-screen flash as well, which is why the screen lit
// up when the player HIT something. Taken out in v220 (Silvio); see draw()
// in 70_ui.js.
// F190 (Silvio 11.12.2026): the hit sparks were "viel zu weich und schwammig
// und zu uebertrieben". v472-v475 tried straight strokes ("billige Striche").
// v476: real sparks. Each one is a hard glowing point with a short tail of
// motion blur; it leaves fast, brakes, and cools as it goes - white, yellow,
// orange, a dull red, out. Sizes, speeds and lifetimes all differ; a few
// larger embers glow on after the rest. Thrown back off the struck surface
// where the shot's heading is known. A beam hit is its own thing: a steady
// white-hot point that spits a stream of sparks and drops molten embers.
// &hitfx=0 brings the old look back; the bench &m=95 shows both.
// F194: capital ships die harder - more and longer secondaries in the roll,
// a staggered chain of big blasts at the breakup. &capfx=0 brings the old
// look back; the bench &m=95 shows it (an Orion burns up there).
const CAPFX = (typeof urlNum === 'function') ? urlNum('capfx', 1, 0, 1) === 1 : true;
const HITFX_NEW = (typeof urlNum === 'function') ? urlNum('hitfx', 1, 0, 1) === 1 : true;
// Heat ramps, hot to cold. Each step is a glow colour too (glowAt caches one
// sprite per colour), so they stay a short fixed list.
const SPK_HOT  = ['#fffaf0','#ffe9a0','#ffc24a','#ff8a1e','#e04a12','#7a1c08'];
const SPK_COLD = ['#f4fbff','#c4ecff','#7fd0ff','#3c96ff','#1f52c8','#0c2366'];
const SPK_RGB = {};
// v642: hotOf() answers 'rgb(r,g,b)', not '#rrggbb'. Read as hex that was no
// colour at all, the gradient of the spark threw - and one such error switched
// the collected effects off for the whole session (drawParts()).
function spkRGB(h){
  if(SPK_RGB[h]) return SPK_RGB[h];
  const m = /^rgba?\(([^)]*)\)/.exec(h);
  return (SPK_RGB[h] = m ? m[1].split(',').slice(0, 3).map(Number)
                         : [parseInt(h.substr(1,2),16), parseInt(h.substr(3,2),16), parseInt(h.substr(5,2),16)]);
}
// A ramp from a gun's colour: white, its hot centre, the colour, darker.
const SPK_GUN = {};
function spkGunRamp(col){
  if(SPK_GUN[col]) return SPK_GUN[col];
  const c = spkRGB(col.length === 7 ? col : '#ffffff'), hx = function(k){
    const f = function(v){ v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); };
    return '#' + f(c[0]*k) + f(c[1]*k) + f(c[2]*k); };
  return (SPK_GUN[col] = ['#ffffff', hotOf(col), col, hx(0.7), hx(0.42), hx(0.2)]);
}
// One spark. spd is in screen pixels a step (times fxG, so a burst looks
// the same at every zoom), dr the braking per step, life in steps, sz its
// thickness in screen pixels, ramp its heat colours, k how fast it cools
// (above 1: hot only briefly), fl whether it flickers.
function spark(x, y, ang, spd, dr, life, sz, ramp, k, fl){
  const G = fxG();
  PARTS.push({type:'hspk', free:true, x:x, y:y, vx:Math.cos(ang)*spd*G, vy:Math.sin(ang)*spd*G,
              dr:dr, life:life|0, ml:life|0, sz:sz, ramp:ramp, k:k, fl:fl});
}
// The point of impact itself: a hard white core and a tight bloom, a few
// steps long.
function sparkFlash(x, y, sz, ramp, life){
  PARTS.push({type:'hspk', free:true, x:x, y:y, vx:0, vy:0, dr:0, life:life||4, ml:life||4, sz:sz, ramp:ramp, k:1, flash:true});
}
// A burst. dir: heading the sparks are thrown along (null: all round),
// cone: half its width. n sparks of which some are slow long embers.
function sparkBurst(x, y, dir, cone, n, ramp, o){
  o = o || {};
  const vmax = o.v || 6, emb = o.emb == null ? 2 : o.emb;
  for(let i=0;i<n;i++){
    const a = (dir == null || Math.random() < 0.15) ? Math.random()*Math.PI*2
            : dir + (Math.random() + Math.random() - 1)*cone;      // more of them near the middle
    const r = Math.random();
    spark(x, y, a, vmax*(0.25 + 0.75*r*r), 0.86 + Math.random()*0.06,
          6 + Math.random()*16, 0.7 + Math.random()*0.7, ramp, 1.3 + Math.random()*0.8, Math.random() < 0.4);
  }
  for(let i=0;i<emb;i++){
    const a = dir == null ? Math.random()*Math.PI*2 : dir + (Math.random()-0.5)*cone*1.4;
    spark(x, y, a, vmax*(0.15 + Math.random()*0.2), 0.93 + Math.random()*0.03,
          30 + Math.random()*25, 1.3 + Math.random()*0.6, ramp, 0.7, true);
  }
}
// Back off the surface: the reverse of the shot's heading.
function spkBack(ang){ return (ang == null || isNaN(ang)) ? null : ang + Math.PI; }
function hullHitNew(x, y, ang){
  sparkFlash(x, y, 2.6, SPK_HOT, 4);
  sparkBurst(x, y, spkBack(ang), 1.1, 16, SPK_HOT, {v:9, emb:3});
}
function shieldHitNew(x, y, ang){
  // Energy, not metal: colder, quicker, no embers.
  sparkFlash(x, y, 2.8, SPK_COLD, 5);
  sparkBurst(x, y, spkBack(ang), 1.4, 14, SPK_COLD, {v:9, emb:0});
}
function laserHitNew(x, y, col, ang){
  const ramp = col ? spkGunRamp(col) : SPK_HOT;
  sparkFlash(x, y, 2.4, ramp, 4);
  sparkBurst(x, y, spkBack(ang), 1.0, 12, ramp, {v:8, emb:1});
}
// Called every step a beam holds on a hull: a steady white-hot point that
// flickers, a stream of fast sparks spat back along the beam (forward from
// the exit wound), and now and then a slow molten ember.
function beamHitNew(x, y, ang, large, exit){
  const dir = exit ? ang : ang + Math.PI, L = large ? 1.5 : 1;
  sparkFlash(x, y, (large ? 3.6 : 2.6)*(0.85 + Math.random()*0.3), SPK_HOT, 2);
  // F190 (v483, Silvio: "Früher haben Beamtreffer auch einen kurzeitigen
  // Glow-Effekt auf der getroffenen Hülle erzeugt. Den vermisse ich noch"):
  // the plating glows where the beam holds it - a soft heat that swells
  // and dies away, laid anew every few steps so it breathes while the beam
  // burns and fades out once it stops.
  if(fc % 3 === 0)
    PARTS.push({type:'hspk', free:true, x:x, y:y, vx:0, vy:0, dr:0, life:16, ml:16,
                sz:(large ? 26 : 18)*(0.85 + Math.random()*0.3), ramp:SPK_HOT, k:0.8, heat:true});
  const n = (large ? 2 : 1) + (Math.random() < 0.5 ? 1 : 0);
  for(let i=0;i<n;i++)
    spark(x, y, dir + (Math.random() + Math.random() - 1)*0.6, (4 + Math.random()*4)*L, 0.88 + Math.random()*0.05,
          8 + Math.random()*12, 0.6 + Math.random()*0.6, SPK_HOT, 1.6, Math.random() < 0.5);
  if(Math.random() < (large ? 0.35 : 0.2))
    spark(x, y, dir + (Math.random()-0.5)*1.6, (1 + Math.random()*1.5)*L, 0.95, 35 + Math.random()*25, 1.4 + Math.random()*0.5, SPK_HOT, 0.6, true);
}
// F190: the sparks of a blast (and of a missile or bomb striking) - the
// same sparks as a hit, many more and thrown all round; a big blast throws
// them further. A blue blast cools through blue.
function sparkDebris(x, y, n, r, g, b, fast){
  const ramp = (b > r) ? SPK_COLD : SPK_HOT, G = fxG();
  const vmax = (fast ? 7 : 4.5) + Math.min(8, n*0.06);
  for(let i=0;i<n;i++){
    const a = Math.random()*Math.PI*2, q = Math.random(), ox = (Math.random()-0.5)*6*G, oy = (Math.random()-0.5)*6*G;
    if(Math.random() < 0.2)            // embers: slow, large, long
      spark(x+ox, y+oy, a, vmax*(0.12 + Math.random()*0.2), 0.95 + Math.random()*0.02,
            40 + Math.random()*40, 1.3 + Math.random()*0.8, ramp, 0.6, true);
    else
      spark(x+ox, y+oy, a, vmax*(0.3 + 0.7*q*q), 0.88 + Math.random()*0.06,
            12 + Math.random()*28, 0.7 + Math.random()*0.8, ramp, 1.2 + Math.random()*0.8, Math.random() < 0.4);
  }
}
function shieldHit(x, y, ang) {
  f3dShieldHit(F3D_PL, x, y);     // v205: the hit on her shield mesh
  if(HITFX_NEW) return shieldHitNew(x, y, ang);
  shieldHitOld(x, y);
}
function shieldHitOld(x, y) {
  // Schild-Funken: blau-cyan, konzentriert um Hitpunkt
  for(var i=0;i<14;i++){
    var a=Math.random()*Math.PI*2, spd=0.5+Math.random()*1.8;
    PARTS.push({x:x,y:y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,
      life:45,ml:45,sz:Math.random()<0.4?5:3,
      clr:['#44aaff','#88ccff','#aaddff','#ffffff'][Math.floor(Math.random()*4)]});
  }
}

function hullHit(x, y, ang) {
  if(HITFX_NEW) return hullHitNew(x, y, ang);
  hullHitOld(x, y);
}
function hullHitOld(x, y) {
  // Hull sparks: orange yellow, sharp
  for(var i=0;i<14;i++){
    var a=Math.random()*Math.PI*2, spd=0.8+Math.random()*2.5;
    PARTS.push({x:x,y:y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,
      life:50,ml:50,sz:Math.random()<0.4?5:3,
      clr:['#ffaa00','#ffdd00','#ff6600','#ffffff'][Math.floor(Math.random()*4)]});
  }
}

function laserHit(x, y, col, ang) {
  if(HITFX_NEW) return laserHitNew(x, y, col, ang);
  laserHitOld(x, y, col);
}
function laserHitOld(x, y, col) {
  // Laser-Einschlag: helle Funken, in the colour of the gun when it has one.
  var pal = col ? ['#ffffff', col, hotOf(col), col] : ['#ffffaa','#ffff66','#ffffff','#aaff88'];
  for(var i=0;i<14;i++){
    var a=Math.random()*Math.PI*2, spd=0.8+Math.random()*3.5;
    PARTS.push({x:x,y:y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,
      life:35,ml:35,sz:Math.random()<0.35?4:2,
      clr:pal[Math.floor(Math.random()*4)]});
  }
  // Heller Zentralblitz
  PARTS.push({x:x,y:y,vx:0,vy:0,life:12,ml:12,sz:8,clr:'#ffffff'});
}


function secMount(){
  const flip=player.flip||false;
  const pts=mountList(player.ship,player.x,player.y,playerSc(),flip,'secondary',player.ang||0);
  return (pts&&pts.length) ? pts[0] : {x:player.x+28,y:player.y};
}

// The one Infyrno in the air, if there is one.
function liveBurstRound(){
  for(const b of pBullets) if(b.sec && b.burst && !b.ally) return b;
  return null;
}
function burstRound(b){
  const wp=b.wd || secDef(b.wpn);
  sndPlay(wp.children ? 'clusterboom' : 'burst_infyrno', b.x);
  if(wp.children){
    // Infyrno (v187, weapons.tbl): the round spawns its "Cluster Bomb
    // Baby" warheads - short-lived heat seekers fanned out over the half
    // ahead, each with the table's damage, speed and lifetime.
    for(let k=0;k<wp.children;k++){
      const a=Math.atan2(b.vy, b.vx) + (k/(wp.children-1)-0.5)*Math.PI;
      pBullets.push({x:b.x, y:b.y, vx:Math.cos(a)*wp.childSpd*TEMPO_K, vy:Math.sin(a)*wp.childSpd*TEMPO_K, w:8, h:3,
        sec:true, type:'missile', homing:true, life:wp.childLife, maxSpd:wp.childSpd, turn:0.5,
        dmg:wp.childDmg, f:wpnF(wp), wd:CLUSTER_CHILD, wpn:'cluster_child', burst:false, ally:b.ally});
    }
    spawnFireball(b.x, b.y, 22, 18);
  } else
  shardBurst(b.x, b.y, wp.shards, wp.shardDmg, wp.shardSpd, wp.shardRange,
             '#ffb066', 'rgba(255,140,50,0.34)', b.ally);
  spawnRing(b.x, b.y, 54, 24, 3, 255,140,40);
  const i=pBullets.indexOf(b);
  if(i>=0) pBullets.splice(i,1);
}
// Who the missiles of one Tornado salvo go for: the nearest n targets that
// can be locked, one each. With fewer targets than missiles they double
// up from the nearest. Nothing lockable at all gives nulls, and the
// missiles fly straight until something turns up.
function swarmTargets(x, y, n){
  const list = [];
  for(const e of enemies){
    if(e.dead || !canLockOn(e)) continue;
    list.push({e:e, d:Math.hypot(e.x-x, e.y-y)});
  }
  list.sort(function(a,b){ return a.d-b.d; });
  const out = [];
  for(let k=0;k<n;k++) out.push(list.length ? list[k%list.length].e : null);
  return out;
}
// A swarm missile whose target is gone looks again: first for the nearest
// target none of its own salvo is flying at, then for the nearest at all.
function swarmRetarget(b){
  const taken = [];
  for(const o of pBullets)
    if(o!==b && o.salvo===b.salvo && o.target) taken.push(o.target);
  let free=null, fd=Infinity, any=null, ad=Infinity;
  for(const e of enemies){
    if(e.dead || !canLockOn(e)) continue;
    const d = Math.hypot(e.x-b.x, e.y-b.y);
    if(d<ad){ ad=d; any=e; }
    if(taken.indexOf(e)<0 && d<fd){ fd=d; free=e; }
  }
  return free || any;
}
// A target is still worth flying at while it is on the field, alive and
// lockable. The lock rule is the one every seeker uses.
function swarmHolds(t){
  return !!t && !t.dead && enemies.indexOf(t)>=0 && canLockOn(t);
}
// ── SWARM WEAVE (F171, v410) ─────────────────────────────────
// Silvio, 3.12.2026, on the Hornet in M33: "Leider fliegen alle 4 Raketen
// exakt denselben Kurs ohne jede Abweichung sodass es aussieht wie eine
// grosse Rakete anstatt 4." The fan only spreads the launch heading, and
// the steering pulls all four back onto the same line within a few steps.
// So a swarm round weaves: its heading swings about the course it is
// steered on, and the four of a salvo start at different points of that
// swing, which is what makes them read as four. The amplitude is an angle,
// so the weave holds its shape whatever the round's speed.
// Both rails call this, the player's and the computer's, right after the
// steering has had its say - never instead of it, or the round would stop
// following its target.
// F172 (v411, Silvio 3.12.2026 on the first attempt): "Das sieht einfach
// furchtbar aus ... Ja, die Raketen schlingern in FreeSpace, verlieren aber
// nicht ihre Treffergenauigkeit, sondern sollten einfach nur etwas zufaellig
// wirkende Kurven fliegen, die aber nicht nach Spasmen aussehen." So three
// things changed against v410:
//   - the swing is well under half of what it was (0.25 rad, measured at
//     68 degrees a second of course change against the first attempt's 650)
//   - two swings of different length run at once and every round of a salvo
//     runs them a little faster or slower than its neighbours, so the course
//     reads as a drift and not as a metronome
//   - the swing fades out over the last stretch to the target, so the round
//     comes in straight and hits what it was aimed at
const SWARM_WEAVE = 0.25, SWARM_WEAVE_STEP = Math.PI*2/90, SWARM_SPREAD = 11;
const SWARM_CALM = 110;            // within this of its target it flies straight
function swarmWeave(b, tx, ty){
  if(b.wv === undefined || b.wv === null) return;
  b.wv += SWARM_WEAVE_STEP*(b.wvR || 1);
  const s = Math.hypot(b.vx, b.vy);
  if(!s) return;
  let amp = SWARM_WEAVE;
  if(tx !== undefined && tx !== null){
    const d = Math.hypot(tx-b.x, ty-b.y);
    if(d < SWARM_CALM) amp *= d/SWARM_CALM;
  }
  // What goes onto the heading is the CHANGE of the swing since the last
  // step, not the swing itself. The first attempt added the whole swing
  // every step, onto a heading that already carried the step before - so
  // it piled up instead of swinging, the round spun off its course and
  // turned some 650 degrees a second. That is what Silvio saw as spasms.
  const w = Math.sin(b.wv)*0.7 + Math.sin(b.wv*0.41 + 1.7)*0.3;
  const d = (w - (b.wvL === undefined ? w : b.wvL))*amp;
  b.wvL = w;
  const a = Math.atan2(b.vy, b.vx) + d;
  b.vx = Math.cos(a)*s; b.vy = Math.sin(a)*s;
}
// Where the k-th round of a swarm of n leaves the rail, at which point of
// the swing it starts and how fast it runs it: side by side across the line
// of fire, so they do not all come out of one spot and do not swing as one.
function swarmSeat(k, n, ang){
  const off = (n > 1) ? (k/(n-1) - 0.5) : 0;
  return {dx:-Math.sin(ang)*off*SWARM_SPREAD, dy:Math.cos(ang)*off*SWARM_SPREAD,
          wv:(k/n)*Math.PI*2, wvR:0.82 + k*0.12};
}
let swarmSalvo = 0;
// What an Infyrno releases: no warhead tricks of its own.
const CLUSTER_CHILD = {key:'cluster_child', name:'Infyrno', cls:'missile'};
// An aspect seeker locks on at launch: the nearest lockable target ahead,
// failing that the nearest at all. It keeps that target (v186).
// bigFirst: Trebuchet, Cyclops, Stiletto II look among the capital ships
// first and take a fighter only when there is none (v189).
function aspectTarget(x, y, head, bigFirst){
  if(bigFirst){
    const big = aspectTarget(x, y, head, false, true);
    if(big) return big;
  }
  const onlyBig = arguments[4] === true;
  let best=null, bd=Infinity, any=null, ad=Infinity;
  for(const e of enemies){
    if(e.dead || !canLockOn(e)) continue;
    if(onlyBig && !isLargeShip(e)) continue;
    const d=Math.hypot(e.x-x, e.y-y);
    if(d<ad){ ad=d; any=e; }
    let off=Math.atan2(e.y-y, e.x-x)-head;
    while(off>Math.PI) off-=Math.PI*2; while(off<-Math.PI) off+=Math.PI*2;
    if(Math.abs(off)<1.2 && d<bd){ bd=d; best=e; }
  }
  return best || any;
}
function fireSecondary(){
  // While one is up, the button belongs to it. That is what makes the
  // control unambiguous without a key of its own, and it is why only one
  // may be in the air at a time.
  const up=liveBurstRound();
  if(up){ burstRound(up); return; }
  // The selected bank (v186): each has its own rack.
  const bank=selSecBank();
  // Empty rack: the click of a launcher with nothing in it.
  if(!bank || bank.ammo<=0){ if(!bank || !(bank.t>0)) sndPlay('sec_empty', player.x); return; }
  if(bank.t>0) return;             // F243: each bank its own clock (bankTick), as in FreeSpace
  bank.ammo--;
  player.lastShot = fc;            // a Ptah that fires is seen (v170)
  plogSec();
  // One rail for both kinds: what differs is in the table, not here.
  const wp=secDefP(bank.key), bomb=(wp.cls==='bomb');
  const sp=secMount(), sa=player.head||0;
  bank.t=bank.cd=wp.cd;
  syncLegacyWeapons();
  sndPlay(wp.snd || ('sec_'+wp.key), player.x);
  // v210: an aspect seeker takes the target it holds a lock on (TGT,
  // 72_target.js) and its subsystem; without a lock it flies straight
  // (FS2). A heat seeker takes the player's target if it lies in its cone,
  // else the nearest heat source there (heatAcquire).
  const lockOn = (wp.homing==='aspect' && typeof tgtLocked==='function' && tgtLocked()) ? TGT.e : null;
  const lockSub = lockOn ? TGT.sub : null;
  if(wp.swarm){
    const id=++swarmSalvo;
    for(let k=0;k<wp.swarm;k++){
      const a=sa+(wp.swarm>1 ? (k/(wp.swarm-1)-0.5)*wp.fan : 0);
      const st=swarmSeat(k, wp.swarm, sa);     // F171: its seat on the rail and its swing
      pBullets.push({x:sp.x+st.dx, y:sp.y+st.dy,
        vx:Math.cos(a)*wp.spd*TEMPO_K, vy:Math.sin(a)*wp.spd*TEMPO_K,
        w:12, h:4, sec:true, type:'missile', homing:true, life:wp.life,
        maxSpd:wp.spd, turn:wp.turn, f:wpnF(wp), wd:wp, aspect:true, wv:st.wv, wvR:st.wvR,
        target:lockOn, sub:lockSub, swarm:true, salvo:id, dmg:secDmg(wp, wp.dmg), wpn:wp.key, burst:false});   // F202
    }
    return;
  }
  const aspect = wp.homing==='aspect', heat = wp.homing==='heat';
  let hTgt = null, hSub = null;
  if(heat && TGT.e && TGT.e.kind!=='bomb' && enemies.indexOf(TGT.e)>=0 && heatSees(sp.x, sp.y, sa, wp.cone, TGT.e)){ hTgt = TGT.e; hSub = TGT.sub; }
  pBullets.push({x:sp.x, y:sp.y,
    vx:Math.cos(sa)*wp.spd*TEMPO_K, vy:Math.sin(sa)*wp.spd*TEMPO_K,      // v209: TEMPO_K
    w:bomb?16:18, h:bomb?16:6, sec:true,
    type:bomb?'bomb':'missile', homing:!!wp.homing, aspect:aspect, heat:heat, cone:wp.cone, life:wp.life,
    maxSpd:wp.spd, turn:wp.turn, f:wpnF(wp), wd:wp,
    target:aspect ? lockOn : hTgt, sub:aspect ? lockSub : hSub, dmg:secDmg(wp, wp.dmg), wpn:wp.key, burst:!!wp.burst});   // F202
}

// Held secondary button: the next round leaves as soon as the launcher is
// ready. A live Infyrno is left alone - the same button sets it off, and a
// held button would do that the moment it left the rail. Setting it off
// takes a fresh press.
// Two holders: the right mouse button, and the SEC button in the bar
// (left click or finger). Letting go of one leaves the other.
const SEC_HOLD = {rmb:false, btn:false, key:false};   // v207: key = the secondary fire key held
function secHoldTick(){
  if(!(SEC_HOLD.rmb || SEC_HOLD.btn || SEC_HOLD.key) || GS!=='playing') return;
  const bank=selSecBank();
  if(!bank || bank.t>0 || bank.ammo<=0 || liveBurstRound()) return;
  fireSecondary();
}
function updateSecBullets(){
  secHoldTick();
  for(var i=pBullets.length-1;i>=0;i--){
    var b=pBullets[i];
    if(!b) break;        // the list can be emptied from inside - see below
    if(!b.sec) continue;
    b.life--;
    if(b.auto && b.burst && (b.life<=0 || aiBurstCheck(b, b.x, b.y, secDef(b.wpn).shardRange))){ burstRound(b); continue; }
    // The player's Infyrno also goes off at the end of its flight, as in
    // FS2, rather than vanishing unspent (v187).
    if(b.burst && b.life<=0 && b.wd && b.wd.children){ burstRound(b); continue; }
    if(b.life<=0){pBullets.splice(i,1);continue;}
    // Missile: mild homing onto the nearest enemy
    if(b.homing){
      var nearest=null,minD=Infinity;
      if(b.heat){
        // v210: a heat seeker keeps what is in its cone, else takes the
        // nearest heat source there; nothing in it - straight on
        if(!(b.target && !b.target.dead && enemies.indexOf(b.target)>=0 && canLockOn(b.target) &&
             heatSees(b.x, b.y, Math.atan2(b.vy, b.vx), b.cone, b.target))){ b.target = heatAcquire(b); b.sub = null; }
        nearest=b.target;
      } else if(b.aspect){
        // An aspect lock holds its one target; lost, it flies on straight.
        if(b.target && !b.target.dead && enemies.indexOf(b.target)>=0 && canLockOn(b.target)) nearest=b.target;
      } else if(b.ally && b.target && !b.target.dead && enemies.indexOf(b.target)>=0){
        nearest=b.target;               // an escort's bomb stays on its capital ship
      } else {
      // A heat seeker that is slow to turn (Stiletto II) takes the nearest
      // capital ship when there is one (v189).
      var bigOnly = !!(b.wd && b.wd.bigFirst && !b.ally);
      for(var pass=0; pass<2 && !nearest; pass++){
        for(var j=0;j<enemies.length;j++){
          if(!canLockOn(enemies[j])) continue;   // stealth hulls cannot be held
          if(b.ally && playerOnly(enemies[j])) continue;
          if(b.ally && b.type==='bomb' && !bombWorthy(enemies[j])) continue;   // F242
          // v249: and through a ship that is to be taken (FS1 M4)
          if(b.ally && ((enemies[j].captureLock && !disableOpen(enemies[j])) || enemies[j].captured)) continue;   // F210: not while there is a disable order to work
          if(pass===0 && bigOnly && !isLargeShip(enemies[j])) continue;
          var d=Math.hypot(enemies[j].x-b.x,enemies[j].y-b.y);
          if(d<minD){minD=d;nearest=enemies[j];}
        }
        if(!bigOnly) break;
      }
      }
      if(b.dec) nearest=b.dec; else if(b.lost) nearest=null;   // F240: fooled by a decoy
      // v210: never back over its own tail - a target more than a quarter
      // turn off its flight is not followed (Silvio: missiles flew away
      // backwards); the aspect seeker keeps it and follows when it is ahead
      if(nearest && !b.ally){
        var hoff=Math.atan2(nearest.y-b.y, nearest.x-b.x)-Math.atan2(b.vy, b.vx);
        while(hoff>Math.PI) hoff-=Math.PI*2; while(hoff<-Math.PI) hoff+=Math.PI*2;
        if(Math.abs(hoff)>Math.PI/2) nearest=null;
      }
      if(nearest!==b.dec) b.tn=nearest;   // F240: whom she comes at
      if(nearest){
        // On the Lucifer in subspace only a reactor counts: aim at one (v171).
        // v210: where her hull is drawn (tgtDrawn), at the chosen subsystem
        var dp=(typeof tgtDrawn==='function') ? tgtDrawn(nearest) : nearest;
        var aimX=dp.x, aimY=dp.y;
        if(b.sub && !b.sub.dead && nearest.subs && nearest.subs.indexOf(b.sub)>=0){ var sq=tgtSubPos(nearest, b.sub); aimX=sq.x; aimY=sq.y; }
        if(nearest.reactorOnly){
          // F164 (v402): a reactor the player locked is a subsystem of hers
          // now, so the round flies at THAT one and not at whichever happens
          // to be nearest.
          if(b.sub && !b.sub.dead && nearest.reactors && nearest.reactors.indexOf(b.sub) >= 0) b.aimR = b.sub;
          if(!b.aimR || b.aimR.dead) b.aimR = nearestReactor(nearest, b.x, b.y);
          if(b.aimR){ var rp=reactorPos(nearest, b.aimR); if(typeof hullPt==='function') rp=hullPt(nearest, rp.x, rp.y); aimX=rp.x; aimY=rp.y; }
        }
        var ang=Math.atan2(aimY-b.y,aimX-b.x);
        // v209: both in v207 units, the round flies TEMPO_K faster
        var turnRate=(b.turn||(b.type==='missile'?0.18:0.06))*TEMPO_K; // Bombs turn far more slowly
        var maxSpd=pSpd(b.maxSpd||(b.type==='missile'?5.5:3.0))*TEMPO_K;   // v212: pSpd
        b.vx+=(Math.cos(ang)*turnRate);
        b.vy+=(Math.sin(ang)*turnRate);
        var spd=Math.hypot(b.vx,b.vy);
        if(spd>maxSpd){b.vx=b.vx/spd*maxSpd;b.vy=b.vy/spd*maxSpd;}
        b.wvX=aimX; b.wvY=aimY;    // F172: where the weave has to calm down
      }
      // F171: after the steering, never instead of it.
      swarmWeave(b, b.wvX, b.wvY);
    }
    b.x+=b.vx; b.y+=b.vy;
    // Trail-Partikel
    if(b.type==='missile' && fc%2===0){
      // Behind the missile, whichever way it flies (v187).
      var tv=Math.hypot(b.vx,b.vy)||1, tk=0.5+Math.random()*1.5;
      PARTS.push({x:b.x-b.vx*2,y:b.y-b.vy*2+(Math.random()-0.5)*3,
        vx:-b.vx/tv*tk,vy:-b.vy/tv*tk+(Math.random()-0.5)*0.8,
        life:30,ml:30,sz:Math.random()<0.4?5:3,
        clr:Math.random()<0.5?'#ff6600':'#ffaa33'});
    }
    if(b.burst && fc%2===0){
      PARTS.push({x:b.x-b.vx*2, y:b.y+(Math.random()-0.5)*3,
        vx:-b.vx*0.2, vy:(Math.random()-0.5)*0.5,
        life:22, ml:22, sz:2+Math.random()*2,
        clr:Math.random()<0.5?'#ffb066':'#ff7722'});
    }
    if(b.type==='bomb' && fc%3===0){
      PARTS.push({x:b.x-b.vx*3,y:b.y+(Math.random()-0.5)*5,
        vx:-0.3-Math.random(),vy:(Math.random()-0.5)*0.6,
        life:55,ml:55,sz:6+Math.random()*7,
        clr:Math.random()<0.5?'rgba(80,80,90,0.6)':'rgba(60,60,70,0.4)'});
    }
    if(b.x>WX1+20||b.x<WX0-20||b.y<WY0-80||b.y>WY1+20){pBullets.splice(i,1);continue;}
    // Collision
    var hit=false;
    for(var j=enemies.length-1;j>=0;j--){
      var e=enemies[j];
      var er=eBox(e);
      if(overlap(b.x-b.w/2,b.y-b.h/2,b.w,b.h,er[0],er[1],er[2],er[3])){
        if(!bulletOnHull(e,b)) continue;   // impact landed on empty space
        if(b.ally && playerOnly(e)) continue;   // allied fire passes through
        // v249: and through a ship that is to be taken (FS1 M4)
        if(b.ally && ((e.captureLock && !disableOpen(e)) || e.captured)) continue;   // F210: not while there is a disable order to work
        e.shotAt=true;
        // v210: the point of her outline under the shot (hullUnPt)
        const _hp=hullUnPt(e,b.x,b.y);
        let hx=_hp.x, hy=_hp.y;
        // v253 (Silvio): a round sent at a chosen subsystem strikes that
        // subsystem, not whatever part of the hull it touched first.
        if(b.sub && b.target===e && !b.sub.dead && e.subs && e.subs.indexOf(b.sub)>=0){
          const _sp=subPos(e, b.sub); hx=_sp.x; hy=_sp.y;
        }
        // F164 (v400, Silvio 2.12.2026: "Delta feuert seine Bomben zwar ab,
        // aber trifft immer noch keine Reaktoren, bzw. wenn, dann zufaellig").
        // The same rule as the line above, for a reactor: a round sent at one
        // strikes it, not whatever part of the hull it touched first. On a
        // 2203-unit hull that first touch is almost never the reactor the
        // bomber flew its run at - only a run straight down onto one at her
        // edge ever landed, which is what "by chance" was.
        if(b.aimR && b.target===e && !b.aimR.dead && e.reactors && e.reactors.indexOf(b.aimR)>=0){
          const _rp=reactorPos(e, b.aimR); hx=_rp.x; hy=_rp.y;
        }
        // A subsystem warhead spends itself inside and leaves only the
        // bleed for the hull. On a ship with nothing to wreck it behaves
        // like any other bomb rather than being wasted.
        const sw=b.wd || (b.wpn?secDef(b.wpn):null);
        const ss=(b.type==='bomb')?'bomb':'missile';
        if(b.f){
          // FS2 round (v186): a subsystem warhead puts its subsystem share
          // into the nearest system, the hull only gets its armour share.
          if(sw && sw.subs){ subStrikeRaw(e, b.dmg*b.f.u, hx, hy); DMG_F={a:b.f.a, s:b.f.s, u:0}; }
          else DMG_F=b.f;
          damageEnemy(e,b.dmg,hx,hy,!b.ally,'sec',ss);
          DMG_F=null;
        }
        else if(sw && sw.subs) damageEnemy(e,subStrike(e,b.dmg,hx,hy),hx,hy,!b.ally,'sec',ss);
        else              damageEnemy(e,b.dmg,hx,hy,!b.ally,'sec',ss);
        if(sw && sw.emp) empBurst(b.x, b.y);
        // TAG: the ship is marked for our beams (v169).
        if(sw && sw.tag && !e.dead){
          if(!(e.tagT>0)) SUB_MSGS.push({x:e.x, y:e.y-30, txt:'TAGGED', life:120, ml:120, ally:true, tone:'good'});
          e.tagT = TAG_TIME;
        }
        if(b.burst){
          burstRound(b);
          hit=true;
          if(e.hp<=0&&!e.dead){ killEnemy(e, j, true, false); }
          break;
        }
        const vh=hullPt(e, hx, hy);       // v209: the blast on her model (v210: = the shot)
        if(b.type==='bomb'){
          sndPlay((sw && sw.hitSnd) || 'sec_cyclops_hit', b.x);   // v253: hitSnd, the FS1 impact (clusterboom)
          spawnFireball(vh.x,vh.y,45,40);
          spawnRing(vh.x,vh.y,(sw && sw.blast) ? sw.blast.o : 70,30,4,255,120,0);
          spawnDebris(vh.x,vh.y,25,255,180,50,200,60,0,true);
          spawnSmoke(vh.x,vh.y,8);
        } else {
          sndPlay((sw && sw.hitSnd) || (b.f ? 'fs_boom' : 'missile_explosion'), b.x);   // FS2 round: boom_2 (v187)
          spawnFireball(vh.x,vh.y,20,22);
          spawnDebris(vh.x,vh.y,10,255,220,100,255,100,0,true);
        }
        pBullets.splice(i,1);hit=true;
        if(e.hp<=0&&!e.dead){ killEnemy(e, j, true, false); }
        if(sw && sw.blast) warheadBlast(b, sw.blast, e);   // v190
        break;
      }
    }
    if(hit) continue;
  }
}


// ── EXPLOSIONSSYSTEM ─────────────────────────────────────────
const EXPL_Q = []; // Delayed secondary detonations

// Helper: RGB interpolation for gradients
function lerpRGB(r1,g1,b1,r2,g2,b2,t){
  return 'rgb('+Math.round(r1+(r2-r1)*t)+','+
                Math.round(g1+(g2-g1)*t)+','+
                Math.round(b1+(b2-b1)*t)+')';
}

// Erweiterte Partikel: sq=Quadrat, ring=Schockwelle, fb=Fireball-Disc
function spawnFireball(x, y, maxR, dur) {
  // v216: the FS animation (Exp05, 63_fxanim.js) once its sheet is loaded;
  // it plays a little longer than the drawn fireball lasted
  if(typeof fxReady === 'function' && fxReady()){
    fxFire('exp05', x, y, maxR*FX_FB_K, Math.max(24, Math.min(150, dur*1.6)));
    return;
  }
  PARTS.push({type:'fb', x:x, y:y, r:0, maxR:maxR, life:dur, ml:dur});
}
function spawnRing(x, y, maxR, dur, lw, r1,g1,b1) {
  // F194: the big rings are the FS shockwave picture now (&wavefx=3)
  if(typeof WAVEFXS !== 'undefined' && WAVEFXS && maxR >= 50 && typeof fxReady === 'function' && fxReady()){
    spawnShockVis(x, y, maxR*1.15, Math.max(24, dur*1.4));
    return;
  }
  PARTS.push({type:'ring', x:x, y:y, r:2, maxR:maxR, life:dur, ml:dur,
    lw:lw||2, cr:r1||255, cg:g1||180, cb:b1||50,
    sh: (typeof WAVEFX !== 'undefined' && WAVEFX && maxR>=50) ? waveShape(0.7) : null});
}
function spawnDebris(x, y, n, r1,g1,b1, r2,g2,b2, fast) {
  if(HITFX_NEW) return sparkDebris(x, y, n, r2, g2, b2, fast);   // F190
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2;
    var spd=fast?(3+Math.random()*7):(1.5+Math.random()*4);
    var t=Math.random(); // start color variation
    var sr=Math.round(r1+(r2-r1)*t), sg=Math.round(g1+(g2-g1)*t), sb=Math.round(b1+(b2-b1)*t);
    PARTS.push({type:'deb',
      x:x+(Math.random()-0.5)*8, y:y+(Math.random()-0.5)*8,
      vx:Math.cos(a)*spd, vy:Math.sin(a)*spd,
      life:40+Math.random()*60, ml:0,
      sz:1+Math.random()*3,
      sr:sr,sg:sg,sb:sb,          // Startfarbe (hell)
      er:Math.round(r2*0.3),eg:Math.round(g2*0.1),eb:0}); // Endfarbe (dunkel)
  }
}
function spawnSmoke(x, y, n) {
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2;
    var spd=0.3+Math.random()*1.2;
    PARTS.push({type:'smoke',
      x:x+(Math.random()-0.5)*20, y:y+(Math.random()-0.5)*20,
      vx:Math.cos(a)*spd, vy:Math.sin(a)*spd-0.3,
      life:80+Math.random()*80, ml:0,
      sz:8+Math.random()*14,
      v:40+Math.random()*30}); // Grau-Wert
  }
}

// snd: the sound of a final blast (expl_medium or expl_big).
// While a ship that has rolled breaks up (v183) her class profile runs
// as usual, but its chain of secondaries already happened in the roll: only
// the final blast is kept, and it comes now, with the breakup.
let EXPL_NOW = false;
// H (v227): her hull, as fxHull() gives it - length, beam and the cosine and
// sine of her heading. The final needs it to lay its blasts along her, and
// by the time it goes off she is no longer there to ask.
function scheduleExpl(delay, x, y, r, type, snd, L, H) {
  if(EXPL_NOW){ if(type==='big' && CAPFX){ /* F194: keeps its delay and its sound */ } else { if(type!=='final') return; delay = 0; snd = null; } }
  EXPL_Q.push({t:fc+delay, x:x, y:y, r:r, type:type, snd:snd, L:L||0, H:H||null});   // v216: L, her length
}

// r: reach of the wave, pct: share of the player's hull it takes at full
// strength. A destroyer's own wave is 260 and 0.040 for comparison.
const BIG_BLAST = {
  scfaustus:  {r:300, force:5.0, pct:0.070, shake:12},
  incommnode: {r:320, force:5.2, pct:0.080, shake:14},
  gmanuket:   {r:380, force:6.0, pct:0.100, shake:16},
  gmrahu:     {r:380, force:6.0, pct:0.100, shake:16},
  gmzephyrus: {r:400, force:6.4, pct:0.110, shake:16}
};
const BIG_BLAST_FUSE = 150;
let BLAST_FUSE = [];
const SUB_DRIFT_X0 = 0.95, SUB_DRIFT_X1 = 0.05;   // M75, share of the field width
const SUB_DRIFT_EXIT_V = 1.5;   // px a step she comes out of her vortex with
function tickBlastFuses(){
  for(let i=BLAST_FUSE.length-1;i>=0;i--){
    const f = BLAST_FUSE[i];
    if(--f.t > 0) continue;
    BLAST_FUSE.splice(i,1);
    spawnShock(f.x, f.y, f.bb.r, f.bb.force, f.bb.pct);
    spawnFireball(f.x, f.y, 90, 70);
    addShake(f.bb.shake, f.bb.shake*3);
    sndPlay('expl_big', f.x, 1, f.y);
  }
}
function triggerExpl(x, y, shipType, faction, src) {
  if(typeof perfNote === 'function') perfNote('explosion ' + ((src && src.img) || shipType));   // v214
  sndExpl(x, shipType, src, y);
  EXPL_NOW = !!(src && src.rolled);
  try{ triggerExplBody(x, y, shipType, faction, src); } finally { EXPL_NOW = false; }
}
// v263 (M16, The Big Bang): the Asimov's end. Wider and harder than any
// capital ship's own blast wave: a share of maximum hull to everything
// it reaches, the player included.
const BIG_BANG = [600, 6.0, 0.25];   // radius in world units, like every blast wave
function triggerExplBody(x, y, shipType, faction, src) {
  if(src && src.bigBang && !src._banged){
    src._banged = true;
    spawnShock(x, y, BIG_BANG[0], BIG_BANG[1], BIG_BANG[2]);
    addShake(18, 70);
  }
  // The branch chain below has no else. Any type that is not in it dies
  // silently, with no fireball, no ring and no debris - which is what the
  // non-combatants did when they were first added. They borrow the
  // profile that matches their size rather than each getting a copy of
  // the same block. Remapped before spawnWreck so the wreck code sees a
  // type it knows as well.
  if(shipType==='freighter')      shipType='corvette';
  else if(shipType==='sentry')    shipType='bomber';
  else if(shipType==='container') shipType='fighter';
  // Wreckage is spawned here rather than at each of the five death sites,
  // so nothing is forgotten when a sixth one is added.
  // A capital ship that has rolled breaks into sections of her own picture
  // instead of shedding random plates (v183).
  // v202: a ship drawn from her model breaks into her model's debris
  if(src && !(typeof f3dBreakup === 'function' && f3dBreakup(src)) &&
     !(src.rolled && dmgBreakup(src))) spawnWreck(src, shipType, x, y);
  // Hulls the mount data calls out for a big blast radius. The class
  // profile below still runs; this is the extra wave on top of it.
  if(src && BIG_BLAST[src.img]){
    // She goes critical first (v170): a second and a half of burning, so
    // small craft can clear out, then the wave.
    const bb = BIG_BLAST[src.img];
    BLAST_FUSE.push({x:x, y:y, bb:bb, t:BIG_BLAST_FUSE});
    addDanger(x, y, bb.r, BIG_BLAST_FUSE + SHOCK_LIFE + 10);
    for(let k=1;k<=4;k++) scheduleExpl(k*30, x+(Math.random()-0.5)*50, y+(Math.random()-0.5)*30, 22, 'mini');
  }
  var isShiv = faction==='shivan';
  // Fraktions-Farbpalette
  var r1=255,g1=isShiv?80:200,b1=isShiv?0:50;
  var r2=255,g2=isShiv?20:120,b2=0;

  // v216: with the FS animations a capital ship's blast runs along her own
  // hull and is sized to her (fxCapBlast); the drawn profiles below stay
  // for the tests and as long as the sheets are not loaded
  if(FX_CAP_CFG[shipType] && src && !src.player && typeof fxReady === 'function' && fxReady()){
    fxCapBlast(x, y, shipType, src, r1,g1,b1, r2,g2,b2);
    return;
  }
  if(shipType==='asteroid' && DUSTFX){
    // F226: a rock has no components to blow up - dust instead of the ship blast
    dustBlast(x, y, (src && src.sc) ? AST_R*src.sc : AST_R);
  } else if(shipType==='fighter'||shipType==='asteroid') {
    // v216: the fireball as wide as twice her hull (FS Exp05)
    spawnFireball(x,y,(src && typeof fxHull === 'function') ? Math.max(40, fxHull(src, 30).L*0.8) : 40,50);
    spawnRing(x,y,65,35,3,r1,g1,b1);
    spawnDebris(x,y,22,r1,g1,b1,r2,g2,b2,true);
    spawnSmoke(x,y,7);

  } else if(shipType==='bomber') {
    spawnFireball(x,y,(src && typeof fxHull === 'function') ? Math.max(36, fxHull(src, 40).L*0.8) : 36,45);
    spawnRing(x,y,60,30,3,r1,g1,b1);
    spawnDebris(x,y,28,r1,g1,b1,r2,g2,b2,true);
    spawnSmoke(x,y,8);
    scheduleExpl(12, x+20,y-8,  20,'mini');
    scheduleExpl(22, x-15,y+12, 18,'mini');

  } else if(shipType==='cruiser') {
    spawnFireball(x,y,58,70);
    spawnRing(x,y,95,45,3,r1,g1,b1);
    spawnRing(x,y,60,60,2,r2,g2,b2);
    spawnRing(x,y,150,70,5,255,235,190);
    spawnRing(x,y,210,95,3,255,245,215);
    spawnDebris(x,y,85,r1,g1,b1,r2,g2,b2,true);
    spawnSmoke(x,y,30);
    spawnShock(x,y,165,3.4,0.030);
    addShake(8,32);
    for(var i=0;i<6;i++) {
      scheduleExpl(10+i*20, x+(Math.random()-0.5)*100, y+(Math.random()-0.5)*40,
        22+Math.random()*10, 'mini');
    }
    scheduleExpl(140, x, y, 40, 'final', 'expl_medium');

  } else if(shipType==='corvette') {
    // Corvettes are much larger than cruisers, so this runs longer
    spawnFireball(x,y,68,80);
    spawnRing(x,y,110,50,4,r1,g1,b1);
    spawnRing(x,y,72,66,3,r2,g2,b2);
    spawnRing(x,y,185,80,6,255,235,190);
    spawnRing(x,y,260,110,4,255,245,215);
    spawnDebris(x,y,100,r1,g1,b1,r2,g2,b2,true);
    spawnSmoke(x,y,36);
    spawnShock(x,y,205,4.0,0.035);
    addShake(10,38);
    for(var i=0;i<8;i++) {
      scheduleExpl(8+i*20, x+(Math.random()-0.5)*150, y+(Math.random()-0.5)*50,
        24+Math.random()*14, i%3===0 ? 'medium' : 'mini');
    }
    scheduleExpl(180, x, y, 52, 'final', 'expl_medium');

  } else if(shipType==='destroyer') {
    // Destroyers come apart along their whole length
    spawnFireball(x,y,76,88);
    spawnRing(x,y,125,55,4,r1,g1,b1);
    spawnRing(x,y,85,72,3,r2,g2,b2);
    spawnRing(x,y,55,92,2,255,255,200);
    spawnRing(x,y,235,95,7,255,240,205);
    spawnRing(x,y,330,130,5,255,248,225);
    spawnDebris(x,y,120,r1,g1,b1,r2,g2,b2,true);
    spawnSmoke(x,y,44);
    spawnShock(x,y,260,4.8,0.040);
    addShake(13,46);
    for(var i=0;i<11;i++) {
      scheduleExpl(8+i*21, x+(Math.random()-0.5)*260, y+(Math.random()-0.5)*70,
        26+Math.random()*20, i%3===0 ? 'medium' : 'mini');
    }
    scheduleExpl(230, x, y, 58, 'final', 'expl_big');

  } else if(shipType==='boss') {
    // Hauptexplosion
    spawnFireball(x,y,80,90);
    spawnRing(x,y,120,55,5,r1,g1,b1);
    spawnRing(x,y,80,75,3,r2,g2,b2);
    spawnRing(x,y,50,95,2,255,255,200);
    spawnRing(x,y,380,150,6,255,250,230);
    spawnDebris(x,y,130,r1,g1,b1,r2,g2,b2,true);
    spawnSmoke(x,y,48);
    spawnShock(x,y,300,5.4,0.045);
    addShake(16,60);
    // Many staggered secondary detonations
    var spread = shipType==='boss' ? 120 : 80;
    for(var i=0;i<8;i++) {
      scheduleExpl(8+i*22,
        x+(Math.random()-0.5)*spread, y+(Math.random()-0.5)*spread*0.5,
        30+Math.random()*25, 'medium');
    }
    // Abschlussexplosion
    scheduleExpl(200, x, y, 60, 'final', 'expl_big');
  }
}

// v216: the capital ship classes - what each keeps of the old profile (the
// wave, the shake, the count and timing of the secondaries, the final and
// its sound); the sizes now come from her hull.
const FX_CAP_CFG = {
  cruiser:   {n:6,  gap:20, fin:140, snd:'expl_medium', shock:[165,3.4,0.030], shake:[8,32],  deb:85,  smk:5, med:6},
  corvette:  {n:8,  gap:20, fin:180, snd:'expl_medium', shock:[205,4.0,0.035], shake:[10,38], deb:100, smk:6, med:3},
  destroyer: {n:11, gap:21, fin:230, snd:'expl_big',    shock:[260,4.8,0.040], shake:[13,46], deb:120, smk:8, med:3},
  boss:      {n:8,  gap:22, fin:200, snd:'expl_big',    shock:[300,5.4,0.045], shake:[16,60], deb:130, smk:8, med:1}
};
const FX_CAP_LEN = {cruiser:150, corvette:220, destroyer:340, boss:300};
function fxCapBlast(x, y, shipType, src, r1,g1,b1, r2,g2,b2){
  const C = FX_CAP_CFG[shipType], H = fxHull(src, FX_CAP_LEN[shipType]);
  // F194: smaller and more blasts on destroyers, bosses and installations
  const sk = (CAPFX && typeof capSizeK === 'function') ? capSizeK(src) : 1;
  H.sk = sk;
  const rnd = function(a, b){ return a + Math.random()*(b - a); };
  // the first bursts, along her hull
  for(let k = 0, kn = Math.round(3/sk); k < kn; k++){
    const p = fxOnHull(H, x, y, rnd(-0.35, 0.35), rnd(-0.3, 0.3));
    fxFire('exp05', p.x, p.y, H.L*rnd(0.18, 0.28)*sk, rnd(90, 130));
  }
  spawnRing(x, y, H.L*0.45, 50, 4, r1,g1,b1);
  // debris and smoke from the whole length of her
  for(let k = 0; k < 4; k++){
    const p = fxOnHull(H, x, y, -0.375 + k*0.25, 0);
    spawnDebris(p.x, p.y, (C.deb/4)|0, r1,g1,b1, r2,g2,b2, true);
  }
  for(let k = 0; k < C.smk; k++){
    const p = fxOnHull(H, x, y, rnd(-0.45, 0.45), rnd(-0.4, 0.4)), a = Math.random()*Math.PI*2, sp = 0.2 + Math.random()*0.6;
    PARTS.push({type:'smoke', x:p.x, y:p.y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp, life:150 + Math.random()*90, ml:0,
                sz:H.B*(0.35 + Math.random()*0.35), v:50});
  }
  // the game side stays as it was: the wave and the shake
  spawnShock(x, y, C.shock[0], C.shock[1], C.shock[2]);
  addShake(C.shake[0], C.shake[1]);
  // secondaries all along her, then the final
  if(CAPFX){
    // F194: half as many again, bigger, more of them heavy, all inside the
    // old time to the final (so nothing a mission waits on moves)
    const n2 = Math.round(C.n*1.6/sk), gap2 = Math.max(6, Math.floor(C.fin*0.85/n2));
    for(let i = 0; i < n2; i++){
      const p = fxOnHull(H, x, y, rnd(-0.45, 0.45), rnd(-0.35, 0.35));
      scheduleExpl(8 + Math.round(C.fin*0.85*Math.pow(i/n2, 1.7)), p.x, p.y, H.L*rnd(0.06, 0.11)*sk, (i % 2 === 0) ? 'medium' : 'mini');
    }
    // the big ones, staggered along her from one end to the other
    const nb = Math.round(({cruiser:2, corvette:3, destroyer:4, boss:5}[shipType] || 3)/Math.sqrt(sk)), dir = Math.random() < 0.5 ? 1 : -1;
    for(let j = 0; j < nb; j++){
      const t = dir*(-0.36 + 0.72*(j + 0.5)/nb) + rnd(-0.04, 0.04);
      const p = fxOnHull(H, x, y, t, rnd(-0.25, 0.25));
      scheduleExpl(Math.round(C.fin*0.3) + j*Math.max(12, Math.floor(C.fin*0.55/nb)), p.x, p.y, H.L*rnd(0.10, 0.15)*sk, 'big', 'expl_medium');
    }
  } else for(let i = 0; i < C.n; i++){
    const p = fxOnHull(H, x, y, rnd(-0.45, 0.45), rnd(-0.35, 0.35));
    scheduleExpl(8 + i*C.gap, p.x, p.y, H.L*rnd(0.05, 0.09), (i % C.med === 0) ? 'medium' : 'mini');
  }
  scheduleExpl(C.fin, x, y, H.L*0.08, 'final', C.snd, H.L, H);
}

function tickExplQueue() {
  for(var i=EXPL_Q.length-1;i>=0;i--) {
    if(fc>=EXPL_Q[i].t) {
      var e=EXPL_Q[i];
      if(e.type==='big') sndPlay(e.snd || 'expl_medium', e.x, 0.9, e.y);
      else if(e.type!=='final' && e.type!=='flm') sndPlay('expl_secondary', e.x, 0.8, e.y);
      // the final of a rolled ship is silent: her big sound came with the breakup
      else if(e.snd !== null) sndPlay(e.snd || 'expl_medium', e.x, 1, e.y);
      if(e.type==='mini') {
        spawnFireball(e.x,e.y,e.r,22);
        spawnDebris(e.x,e.y,8,255,180,50,200,60,0,true);
      } else if(e.type==='medium') {
        spawnFireball(e.x,e.y,e.r,35);
        spawnRing(e.x,e.y,e.r*2,25,2,255,150,30);
        spawnDebris(e.x,e.y,15,255,180,50,200,60,0,true);
        spawnSmoke(e.x,e.y,5);
      } else if(e.type==='flm') {
        // F194: one flame of the final's wall on a big hull, lit a little later than its neighbours
        fxFire('exp20', e.x, e.y, e.r, 150 + (Math.random()*40|0));
      } else if(e.type==='big') {
        // F194: one of the heavy blasts that run through a capital ship's end
        const w = Math.min(e.r*2.4, (typeof fxCellWorld === 'function') ? fxCellWorld('exp20') : e.r*2.4);
        if(typeof fxReady === 'function' && fxReady()){
          fxFire('exp20', e.x, e.y, w, 100 + (Math.random()*40|0));
          fxFlash(e.x, e.y, e.r*1.3, 36);
        } else spawnFireball(e.x, e.y, e.r*1.4, 50);
        spawnRing(e.x, e.y, e.r*3.2, 42, 4, 255, 225, 170);
        spawnDebris(e.x, e.y, 16, 255,200,90, 255,110,20, true);
        sparkBurst(e.x, e.y, null, 0, 24, SPK_HOT, {v:10, emb:4});
        spawnSmoke(e.x, e.y, 4);
        addShake(3 + Math.min(5, e.r/30), 14);
      } else if(e.type==='final') {
        // v216 (Silvio: C with the flash of B): the big FS blast about as
        // wide as she was, a white flash and a wide ring over it
        if(e.L > 0 && typeof fxReady === 'function' && fxReady()){
          // One blast as wide as she was drew a 128 px cell of exp20 across
          // the whole length of a destroyer, and that is where the mush came
          // from (Silvio, v226). v228 broke it into five of a third of her
          // each, which took it from eleven times the cell to three and a
          // half - and he still read it as magnified texture (v230).
          //
          // So the pieces are no longer measured against the hull but
          // against the sheet: none is drawn wider than its own cell
          // (fxCellWorld), and however many of them her length takes is how
          // many there are - nine for an Orion where there were five.
          //
          // The flash and the ring stay as wide as they were. They are drawn
          // rather than pulled from a sheet, so size costs them nothing, and
          // they are what carries the size of the thing.
          const H = e.H;
          if(H){
            // a third of her at the most, so a cruiser keeps the look she
            // had: on her the cell was never the limit
            const fsk = H.sk || 1;
            const w = Math.min(e.L*0.35, fxCellWorld('exp20'))*fsk*(fsk < 1 ? 0.7 : 1);
            const N = Math.max(5, Math.min(fsk < 1 ? 40 : 24, Math.ceil(e.L*0.9/w)));
            for(let k = 0; k < N; k++){
              const t = -0.45 + (k + 0.5)*(0.9/N);
              const p = fxOnHull(H, e.x, e.y, t + (Math.random()-0.5)*0.04, (Math.random()-0.5)*0.35);
              // never above w: that is the line between a picture and a
              // magnified texture
              if(fsk < 1){
                // F194: on a big hull the wall is smaller flames, lit one after the other
                EXPL_Q.push({t:fc + 1 + ((Math.random()*Math.min(60, e.L*0.12))|0), x:p.x, y:p.y, r:w*(0.75 + Math.random()*0.25), type:'flm', snd:null, L:0, H:null});
              } else
              fxFire('exp20', p.x, p.y, w*(0.75 + Math.random()*0.25), 170 + (Math.random()*50|0));
            }
            // a little finer texture over the seams between them
            const w5 = Math.min(e.L*0.16, fxCellWorld('exp05'))*fsk;
            for(let k = 0, kn = Math.round(3/fsk); k < kn; k++){
              const p = fxOnHull(H, e.x, e.y, (Math.random()-0.5)*0.6, (Math.random()-0.5)*0.4);
              fxFire('exp05', p.x, p.y, w5*(0.7 + Math.random()*0.3), 120);
            }
          } else {
            // no hull to lay them along (an older caller): as before
            fxFire('exp20', e.x, e.y, e.L*1.15, 210);
          }
          const rsk = H ? (0.5 + 0.5*(H.sk||1)) : 1;
          fxFlash(e.x, e.y, e.L*0.55*rsk*(H ? (H.sk||1) : 1), 70);
          spawnRing(e.x,e.y,e.L*0.95*rsk,70,6,255,236,200);
        }
        spawnFireball(e.x,e.y,e.r*1.5,50);
        spawnRing(e.x,e.y,e.r*3,45,6,255,255,180);
        spawnDebris(e.x,e.y,30,255,255,200,255,100,0,true);
      }
      EXPL_Q.splice(i,1);
    }
  }
}

// ── COLLISION ────────────────────────────────────────────────
function overlap(ax,ay,aw,ah,bx,by,bw,bh){return ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by;}
// A rotated sprite covers more of the screen than its own width and
// height. Both coarse boxes therefore have to grow with the hull angle,
// or a round aimed at a vertical nose is thrown away before the alpha
// mask is ever asked. This box may only ever be too large, never too
// small: it is a filter, the mask decides the actual hit.
function rotExtent(pw, ph, ang){
  if(!ang) return [pw, ph];
  const c=Math.abs(Math.cos(ang)), s=Math.abs(Math.sin(ang));
  return [pw*c+ph*s, pw*s+ph*c];
}
// F104 (v291): the box is kept on the ship and reused while nothing it
// depends on has changed (step, place, angle, scale, turn, camera). It was
// worked out afresh for every pair of shot and ship, two new arrays each
// time - a third of all the memory the game took per second (M6), and the
// clean-ups of that memory were the stutter. The array returned is the
// ship's own: read it, do not change it.
function eBox(e){
  const f = (typeof fc !== 'undefined') ? fc : 0, a = e.ang || 0;
  const cx = (typeof CAM !== 'undefined') ? CAM.x : 0, cy = (typeof CAM !== 'undefined') ? CAM.y : 0, cz = (typeof CAM !== 'undefined') ? CAM.z : 0;
  // the key in a typed array: plain fields would box each number anew
  let c = e._eb;
  const ts = e.turnSq == null ? -9 : e.turnSq;
  if(c){
    const k = c.k;
    if(k[0] === f && k[1] === e.x && k[2] === e.y && k[3] === a && k[4] === e.sc && k[5] === ts &&
       k[6] === cx && k[7] === cy && k[8] === cz && c.img === e.img) return c.b;
  } else c = e._eb = {k: new Float64Array(9), b: new Float64Array(4), img: null};
  const k = c.k;
  k[0] = f; k[1] = e.x; k[2] = e.y; k[3] = a; k[4] = e.sc; k[5] = ts; k[6] = cx; k[7] = cy; k[8] = cz; c.img = e.img;
  const b = c.b;
  if(e.type==='asteroid'){ const r=AST_R*e.sc; b[0]=e.x-r; b[1]=e.y-r; b[2]=b[3]=r*2; return b; }
  const img=IMGS[e.img];
  if(!img){ b[0]=e.x-20; b[1]=e.y-20; b[2]=b[3]=40; return b; }
  // rotExtent() without its array (v211: turnSq)
  const pw = img.width*e.sc*(e.turnSq?Math.abs(e.turnSq):1), ph = img.height*e.sc;
  let w = pw, h = ph;
  if(a){ const ca=Math.abs(Math.cos(a)), sa=Math.abs(Math.sin(a)); w = pw*ca+ph*sa; h = pw*sa+ph*ca; }
  // v210: where her hull is drawn (hullView), the box around that
  const v=(typeof hullView==='function')?hullView(e):null;
  if(v){ const vx=v.cx+(e.x-v.cx)*v.k, vy=v.cy+(e.y-v.cy)*v.k; w*=v.k; h*=v.k; b[0]=vx-w*.5; b[1]=vy-h*.5; b[2]=w; b[3]=h; return b; }
  b[0]=e.x-w*.5; b[1]=e.y-h*.5; b[2]=w; b[3]=h; return b;   // full extent, the mask handles the detail
}
function pBox(){
  if(FILM) return[-1e6,-1e6,1,1];          // v644: nobody there to be hit
  const img=IMGS[player.ship];
  if(!img) return[player.x-20,player.y-14,40,28];
  const sc=playerSc();
  const bx=rotExtent(img.width*sc, img.height*sc, player.ang||0);
  return[player.x-bx[0]*.5,player.y-bx[1]*.5,bx[0],bx[1]];}

// F234: can he pay for another ship?
function canPayDeath(){ return score >= DEATH_COST; }
function playerDie(){STATS.livesLost++; ARK.deaths++; player.mvx=0; player.mvy=0;
  plogDeath();
  triggerExpl(player.x,player.y,'cruiser','terran',{img:player.ship,sc:playerSc(),player:true});
  // Im Uebungsmodus kostet der Tod nichts. Die Explosion, der Rueckwurf
  // an den Rand und der Schild laufen unveraendert, damit sich der Fehler
  // trotzdem wie einer anfuehlt.
  abRefill();                      // F240: a full tank and all decoys
  if(!practiceMode && !(SCRIPT_WAVES[wave] && SCRIPT_WAVES[wave].freeDeath)){   // the bench costs nothing
    if(!canPayDeath()){GS='gameover';gameOverAt=performance.now();return;}
    plogLoss('death'); score = Math.max(0, score - DEATH_COST);
    ptsShow(-DEATH_COST, 'bad');
  }
  player.hp=player.maxHp;
  // F164 (v404): where he comes back. A mission that names a ship puts him
  // back beside it, far enough out not to land inside the fight that killed
  // him but close enough to be of use. Without that he comes back at the
  // left edge, as every mission did before.
  const _rp = respawnPoint();
  player.x=_rp.x;player.y=_rp.y;eBullets=[];
  // Was player.sh=100. In an era without shields that handed back
  // something the player is not supposed to have yet.
  resetPlayerShield();
  if(PL){ PL._hp = player.hp; PL._sh = player.sh; }}   // the refill is no repair


// F202 (GRUNDREGELN 8): the player comes back on his own side, the left, at
// the height of his wing - or, with no wing left, of the ship of the most
// important open job - and clear of every foe. Candidates are tried from
// that height outwards; the first one that keeps RESPAWN_SAFE_M from all
// foes wins, else the one that keeps the most.
const RESPAWN_SAFE_M = 400;
const RESPAWN_X = 80;                 // grid points from the left edge
function respawnHeight(){
  const wing = allies.filter(function(a){
    return (a.type === 'fighter' || a.type === 'bomber') && !a.dead && !(a.warp > 0) && !(a.warpOut > 0) && !a.drone;
  });
  if(wing.length){ let y = 0; for(const a of wing) y += a.y; return y/wing.length; }
  const o = (typeof mlogOpen === 'function') ? mlogOpen() : null;
  if(o && o.zu){
    for(const id of String(o.zu).split('+'))
      for(const t of byId(id)) if(!t.dead && t.y != null) return t.y;
  }
  return null;
}
function respawnPoint(){
  const f = ordField();
  const y0 = respawnHeight();
  const yc = (y0 == null) ? (f.y0 + f.y1)/2 : Math.max(f.y0 + 60, Math.min(f.y1 - 60, y0));
  const foes = enemies.filter(function(e){ return !e.dead && !(e.warp > 0) && e.type !== 'asteroid' && e.type !== 'container'; });
  const clear = function(x, y){
    let m = Infinity;
    for(const e of foes) m = Math.min(m, Math.hypot(e.x - x, e.y - y) - ordHalfLen(e));
    return m;
  };
  const safe = RESPAWN_SAFE_M*SHEET_UPM;
  let best = null, bm = -Infinity;
  const step = 40*FIELD_K;
  for(let k = 0; k <= 12; k++){
    for(const sg of (k ? [1, -1] : [1])){
      const y = yc + sg*k*step;
      if(y < f.y0 + 60 || y > f.y1 - 60) continue;
      for(const gx of [RESPAWN_X, RESPAWN_X*0.5, RESPAWN_X*2]){
        const x = gx*FIELD_K, m = clear(x, y);
        if(m >= safe) return {x:x, y:y};
        if(m > bm){ bm = m; best = {x:x, y:y}; }
      }
    }
  }
  return best || {x:RESPAWN_X*FIELD_K, y:yc};
}

function launchGame(){
  var btn=document.getElementById('launchBtn');
  if(btn) btn.style.display='none';
  document.body.classList.add('nocursor');
  shipUnlocked=UI_SHIPS; shipSwapWave=-1; shipMenu=false;
  score=0;scoreTop=0;wave=(FS1_MODE?fs1First()-1:(ARK_REPLAY?(+ARK_REPLAY)-1:(SCRIPT_ONE?SCRIPT_ONE-1:0)));fc=0;currentFaction='ntf';icenEscapes=0;runTime=0;SCENES={};PLOG=[];PL=null;plogSel=-1;plogTop=0;
  statsReset(); arkReset();
  // Tickets are cleared here and nowhere else: they survive losing a life
  // and are lost on game over.
  tickets={cruiser:TICKET_START.cruiser, corvette:TICKET_START.corvette,
           destroyer:TICKET_START.destroyer, colossus:TICKET_START.colossus};
  // ?ui=1: points to call with from the start (v202: support costs points;
  // the hangar needs a destroyer, the rearm panel a corvette)
  score += START_PTS;
  SCORE_FRAC = 0;
  ticketFlash=0;TICKET_MSGS=[];SUB_MSGS=[];PTS_MSGS=[];BAR_PULSE={};forcedPrev='';armsNow='std';PMODE_PREF=null;
  player={x:80,y:H/2,ang:0,head:0,aimAng:0,flip:false,vx:0,vy:0,
          hp:100,maxHp:100,sh:100,maxSh:100,
          shRecharge:0.22,shDelay:0,
          fT:0,fR:28,
          spd:PLAYER_SPD_FIGHTER*TEMPO_K, turn:PLAYER_TURN, baseHp:100,
          // The player scales too, otherwise a later cycle is only longer
          // rather than harder.
          hullMult:1,
          ship:PLAYER_SHIPS[0].key,
          secAmmo:0,secMax:0,
          secType:'missile'};
  // The cycle of the first wave decides the fleet. FS1 has its own.
  if(FS1_MODE || TEST_MODE) applyShip(PLAYER_SHIPS[0].key);
  else enterCycle(cycleAt(wave+1));
  testShip();
  // Without this the ship would set off towards wherever the launch button
  // was pressed, which since the speed cap is a visible drive across the field.
  mouseHold();
  runTime=0;
  pBullets=[];eBullets=[];enemies=[];allies=[];allyCd=0;callMenu=false;shipMenu=false;userPaused=false;paused=false;PARTS=[];if(typeof FX_ANIMS!=='undefined')FX_ANIMS=[];
  resumeHold=false; sndAllOff();
  bossAlive=false;bossSlain=false;shakeT=0;shakeMag=0;campReset();rollBodies();nextWave();GS='playing';
}
window.launchGame=launchGame;

// F234 (Silvio, 23.12.2026): after a game over the same mission starts again,
// with the points the player had as it began. What he has unlocked stays.
let MISSION_START = null;      // set by nextWave()
function restartMission(){
  const m = MISSION_START;
  if(!m){ launchGame(); return; }
  plogEnd();                   // the failed try keeps its line in the log
  arkBack(m.ark);              // F239
  score = m.score; SCORE_FRAC = m.frac; icenEscapes = m.iceni; CAMP = Object.assign({}, m.camp);
  wave = m.wave - 1;
  pBullets=[]; PARTS=[]; if(typeof FX_ANIMS!=='undefined') FX_ANIMS=[];
  SUB_MSGS=[]; TICKET_MSGS=[]; PTS_MSGS=[]; BAR_PULSE={};
  shipMenu=false; userPaused=false; paused=false; resumeHold=false;
  shakeT=0; shakeMag=0;
  document.body.classList.add('nocursor');
  sndAllOff();
  nextWave(); GS='playing';
}

function nextWave(){
  plogEnd();              // the wave that just finished goes into the log
  wave++;waveOver=false;waveCd=0;bossAlive=false;bossSlain=false;
  MISSION_START = {wave:wave, score:score, frac:SCORE_FRAC, iceni:icenEscapes, camp:Object.assign({}, CAMP), ark:arkSnap()};   // F234
  // A hull lent for the last mission goes back first.
  releaseShip();
  // Crossing into the next cycle hands over the fleet.
  if(!FS1_MODE && !TEST_MODE){ const _c = cycleAt(wave); if(_c!==cycleNow) enterCycle(_c); }
  // Shields work again outside subspace (v170).
  if(player._maxShSave!=null){ player.maxSh = player._maxShSave; player._maxShSave = null; resetPlayerShield(); }
  FINALE = []; whiteOut = 0; DANGER = []; BLAST_FUSE = [];
  // Die verbuendete Staffel wird nach dem Wellenaufbau gestellt, weil
  // getWaveDef ihre Zahl erst dort setzt.
  window._allyWingDue = true;
  // Scheitel der Dunkelheit: near = 1, Schwaerzung 92 %. Zusammen mit der
  // Deckkraft in drawBodies() und drawNebula() bleibt vom Wechsel nichts
  // uebrig: beide zeichnen hier gar nichts.
  rollBodies();
  nebSwap();
  if(typeof sceneWarm === 'function') sceneWarm();   // F104 (v299): in the dark
  if(typeof missionWarmAsk === 'function') missionWarmAsk();   // F104 (v307): the rest, in the next picture
  // Second half of the jump: the ship comes out at the field edge.
  arriveT = TRANS_IN; transFog = 0;
  player.x = 80; player.y = H/2; mouseHold();
  // Leeren VOR getWaveDef, damit eine Welle ohne eigenen Titel nicht den
  // der vorigen erbt. buildFS1Wave setzt ihn gleich danach.
  waveTitle=''; titleT=0;
  objWasSet=false; objDoneT=0; objFailed=false; objSeenOnce=false;
  missionObj=''; missionObjMeta=null; missionObjUsed=false; objCard=null; objPinned='';
  briefOpen=false; briefDef=null;        // F148: cleared, then set by the mission
  scanUnderFire=false; portalOn=false; portalIn=false; waveFs1=false;
  practiceTickets();
  protSaved=0; protLost=0;
  crossDone=0; crossTotal=0; commsCut=false; commsSeen=false;
  enemies=[];eBullets=[];allies=[];debris=[];HULKS=[];if(typeof F3D_HULKS!=='undefined')F3D_HULKS=[];empOut=0;allyCd=0;callMenu=false;shipMenu=false;userPaused=false;paused=false;spawnQ=getWaveDef(wave);spawnT=0;
  // v240 (F21): the strand of the mission decides the arsenal, and that is
  // only known once the mission is built. A mission of the FS1 strand sets
  // off fully armed with the weapons of its original, as every FS1 sortie
  // did; crossing from one strand into another refits the hull too.
  {
    const _arms = fs1Arms() ? 'fs1' : 'std';
    if(!forcedPrev && (_arms === 'fs1' || _arms !== armsNow) && player.ship) applyLoadout();
    armsNow = _arms;
  }
  // v208: the world of this mission, the player at its left edge as before,
  // the camera on her
  worldForWave(spawnQ);
  player.x = 80*FIELD_K; player.y = MH/2; mouseHold();
  // F214 (Silvio 17.12.2026, M6: "kann der Spieler zum Missionsstart ruhig
  // etwas naeher an der Galatea spawnen"): a mission may name the player's
  // start on the grid, start:[x, y] - the place of Alpha 1 in the original.
  {
    const _sd = (typeof SCRIPT_WAVES !== 'undefined' && !FS1_MODE && !TEST_MODE) ? SCRIPT_WAVES[wave] : null;
    if(_sd && Array.isArray(_sd.start)){ player.x = _sd.start[0]*FIELD_K; player.y = _sd.start[1]*FIELD_K; }
  }
  camSnap(player.x, player.y);
  plogStart();
  mlogReset();          // F89: the pause screen's list starts over
  for(let i=0;i<allyWingWanted;i++){
    const a = mkAllySmall('fighter','terran',
                          rnd(allySmallPool(false, false)),
                          MH*(0.34+0.14*i));
    if(a) allies.push(a);
  }
  // Every mission starts with the ship as it left the hangar (v191,
  // Silvio): full hull, every rack full, the weapon store charged. Since
  // v186 the racks live in the banks; secAmmo alone filled nothing.
  // In the campaign the roster grows as the briefings hand it over; the
  // newest unlocked hull is assigned and the switch button stays hidden.
  if(FS1_MODE){
    const un = fs1ShipsUpTo(wave);
    if(un.length && player.ship!==un[un.length-1]) applyShip(un[un.length-1]);
  }
  player.secAmmo=player.secMax;
  // Refill what is fitted - a mission may have handed out its own rack
  // (M57 Stiletto, M67 TAG-C), so the fit itself is left alone.
  for(const sb of (player.sb||[])){ sb.ammo=sb.max; sb.t=0; }
  if(player.enMax>0) player.en=player.enMax;
  abRefill();                      // F240: a full tank and all decoys
  // Before the prototypes come through, nobody in the fleet has a shield.
  // maxSh is left standing so the HUD bar keeps its geometry and simply
  // reads empty, which is the correct picture rather than a missing one.
  resetPlayerShield();
  // Keep the player level with the capital ships as the cycles go up.
  const pm=cycleMult();
  if(pm!==player.hullMult){
    const frac=player.hp/player.maxHp;
    player.maxHp=Math.round((player.baseHp||100)*pm);
    player.hp=Math.round(player.maxHp*frac);
    player.hullMult=pm;
  }
  player.hp=player.maxHp;
  capBomberLeft=CAP_BOMBER_WAVES;capBomberCd=0;}

// ── UPDATE ───────────────────────────────────────────────────
function update(){
  // The title screen is not a still picture: the stars and the bodies keep
  // moving there, so that much of the update runs before anything else.
  if(GS==='title'){ fc++; tickStars(); tickNebula(); return; }
  if(GS==='arkend'){ fc++; tickStars(); tickNebula(); return; }   // F239
  sndTick();                          // freezes the sound while paused
  if(paused) return;                  // covers the settings panel too
  fc++;tickStars();dmgEmitAll();tickParts();if(typeof tickFxAnims==='function')tickFxAnims();if(typeof tickDust==='function')tickDust();if(typeof chargeTick==='function')chargeTick();if(typeof perfTick==='function')perfTick();tickHulks();if(typeof f3dTickHulks==='function')f3dTickHulks();tickNebula();tickFinale();tickDanger();tickBlastFuses();
  plogTick();
  // Der Abbau stand unter "if(GS!=='playing')return;". Nach einem Game
  // Over lief update() also nie mehr bis dorthin, waehrend draw() den
  // Versatz weiter anlegte: der Schirm ruettelte bis zum naechsten Start.
  // Hier oben laeuft der Ruettler der Todesexplosion sauber aus.
  if(shakeT>0 && --shakeT<=0) shakeMag=0;
  tickScan();
  tickSubScan();
  if(typeof tickCapBursts==='function') tickCapBursts();   // F36: triple rounds
  tickDefectors();
  tickDocking();
  if(typeof repairTick==='function') repairTick();   // v275 (F89): Phidias drones
  tickCapRam();
  tickAllyRam();
  tickDeathRoll();
  tickEscapers();
  tickCrossGuards();
  tickLoops();                 // F177: the round of the test bench &m=92
  tickComms();
  tickRamming();
  tickEvents();
  if(score > scoreTop) scoreTop = score;
  tickShipUnlocks();
  tickWeaponUnlocks();
  tickBarAttention();
  if(arriveT>0) arriveT--;
  // Clearing beat: nothing is pushed any more (v185). Rocks, wreckage and
  // hull sections used to be shoved off to the left here, which looked
  // like a wind in space (Silvio). They now drift on as they were and are
  // cleared by nextWave(), in the dark of the jump.
  // Der Dunst fiel mit 0.018 je Schritt durch den Raeumtakt und war damit
  // rund 1.6 s vor der Blende weg: der Nebel loeste sich bei vollem Licht
  // auf. Jetzt haengt er an der Blende - soviel Dunst wie Licht. Es ist
  // dieselbe Kurve, aus der die Dunkelheit gezeichnet wird.
  if(waveOver || arriveT>0){
    transFog = Math.min(transFog+0.05, 1-jumpDark());
    // Der Hintergrund wurde hier angestossen, 62 Schritte vor dem
    // Scheitel, und loeste sich im noch hellen Bild auf. Er wird jetzt im
    // Scheitel geschnitten, in nextWave(), neben rollBodies().
  } else {
    transFog = Math.min(1, transFog+0.05);
  }
  if(GS!=='playing')return;
  sheetTick(); sheetPlayer();   // GRUNDREGELN 3: values from the data sheet
  shvTick();                    // F259: the Shivans on our hulls
  abTick();                     // F240: afterburner, decoys, missile warnings
  if(!callMenu) runTime++;
  if(typeof tgtTick==='function') tgtTick();   // v210: the player's target and lock
  // Locked: the ship is committed to the jump. Everything else on the
  // field keeps running, so a wave still finishes cleanly around it.
  if(inJump()){
    player.fT = Math.max(player.fT, 4);
    mouseHold();
  }
  if(FILM){ mouseHold(); isFiring = false; MOUSE.down = false; player.hp = player.maxHp; }   // v644
  // The pointer is destination and aiming reference at once: the ship
  // flies towards it and the nose points at it. The whole field is open,
  // because enemy fighters do not stay on their half either.
  mouseTick();
  const pImg=IMGS[player.ship];
  // A hull that can rotate needs a margin that survives any heading, so
  // the wider of the two sprite extents counts, not the height alone.
  const pHalf=pImg ? Math.max(pImg.width,pImg.height)*playerSc()*0.5 : 16;
  const xMin=WX0+pHalf, xMax=WX1-pHalf;
  const yTop=WY0+pHalf, yBot=WY1-pHalf;
  if(inJump()){ player.vx=0; player.vy=0; }
  const targetX=Math.max(xMin,Math.min(xMax,MOUSE.x));
  const targetY=Math.max(yTop,Math.min(yBot,MOUSE.y));
  // Hold radius: inside it the pointer only turns the ship. Past it the
  // speed ramps up over HOLD_BAND instead of switching on at full, and
  // because the ship never closes the gap the offset vector below is
  // always well defined. That is what replaced the pointer speed tracking.
  const pPrevX=player.x, pPrevY=player.y;
  const holdR=Math.max(HOLD_R_MIN, pHalf*HOLD_R_MULT);
  player.holdR=holdR;          // drawn as a ring, so it has to leave update()
  const toX=targetX-player.x, toY=targetY-player.y;
  const toD=Math.sqrt(toX*toX+toY*toY);
  // Inertia (v162): the ship no longer jumps to the speed it wants. It
  // speeds up and slows down at the rate of its class and glides a little
  // (playerInertia). What it wants is what the pointer asked for before:
  // nothing inside the hold ring, full speed beyond the band - and no more
  // than it can still brake from before it reaches the ring, so it does not
  // overshoot the pointer.
  const IN = playerInertia();
  let dvx=0, dvy=0;
  if(toD>holdR){
    const over=toD-holdR;
    const want=Math.min(player.spd*Math.min(1, over/HOLD_BAND), Math.sqrt(2*IN.brake*over));
    // F210 (Silvio 16.12.2026: circling the pointer round the ring moved the
    // ship sideways while she turned): she flies along her nose, as every
    // ship does (GRUNDREGELN), not straight at the pointer. The further the
    // nose is off the pointer, the less she pushes; past 90 degrees she only
    // turns.
    const hd=player.head||0, off=Math.cos(Math.atan2(toY,toX)-hd);
    const push=want*Math.max(0, off);
    dvx=Math.cos(hd)*push; dvy=Math.sin(hd)*push;
  }
  // F240: burning she goes full ahead along her nose, wherever the pointer is
  const top=playerTop();
  if(AB.on){ const hd=player.head||0; dvx=Math.cos(hd)*top; dvy=Math.sin(hd)*top; }
  // The arrow keys still fly the ship. WASD no longer does: S opens the
  // settings, and A, D, W were half a control scheme (Silvio).
  const kx=(K['ArrowRight']?1:0)-(K['ArrowLeft']?1:0), ky=(K['ArrowDown']?1:0)-(K['ArrowUp']?1:0);
  if(kx||ky){ const kl=Math.hypot(kx,ky); dvx=kx/kl*top; dvy=ky/kl*top; }
  if(inJump()){ dvx=0; dvy=0; player.mvx=0; player.mvy=0; }
  player.mvx=player.mvx||0; player.mvy=player.mvy||0;
  {
    const ddx=dvx-player.mvx, ddy=dvy-player.mvy, dd=Math.hypot(ddx,ddy);
    const rate=(dvx*dvx+dvy*dvy > player.mvx*player.mvx+player.mvy*player.mvy) ? IN.acc : IN.brake;
    if(dd>0){ const st=Math.min(dd, rate); player.mvx+=ddx/dd*st; player.mvy+=ddy/dd*st; }
  }
  player.x+=player.mvx; player.y+=player.mvy;
  // The edge of the field stops the ship and its drift with it.
  if(player.x<xMin){ player.x=xMin; if(player.mvx<0) player.mvx=0; }
  if(player.x>xMax){ player.x=xMax; if(player.mvx>0) player.mvx=0; }
  if(player.y<yTop){ player.y=yTop; if(player.mvy<0) player.mvy=0; }
  if(player.y>yBot){ player.y=yBot; if(player.mvy>0) player.mvy=0; }
  // v208: the camera follows once she leaves the middle of the picture,
  // and the pointer is a place in the world again for the aim below
  camFollow(player.x, player.y);
  // v644: filming, the camera has no rest zone and no way beyond its edge
  if(FILM){ CAM.x = player.x; CAM.y = player.y; camClamp(); player.x = CAM.x; player.y = CAM.y; }
  mouseTick();
  // Movement record, used by enemy gunners to lead their shots.
  player.vx=player.x-pPrevX; player.vy=player.y-pPrevY;
  // Heading: at the pointer while there is a pointer to speak of, else
  // along the keyboard course. Failing both the last commanded direction
  // is kept, so a turn always runs to the end.
  const aimDX=MOUSE.x-player.x, aimDY=MOUSE.y-player.y;
  if(aimDX*aimDX+aimDY*aimDY > AIM_DEAD*AIM_DEAD){
    player.aimAng=Math.atan2(aimDY,aimDX);
  } else if(K['ArrowUp']||K['ArrowDown']||K['ArrowLeft']||K['ArrowRight']){
    const mvX=player.vx, mvY=player.vy;
    if(mvX*mvX+mvY*mvY > 0.25) player.aimAng=Math.atan2(mvY,mvX);
  }
  let dAng=player.aimAng-player.head;
  while(dAng> Math.PI) dAng-=Math.PI*2;
  while(dAng<-Math.PI) dAng+=Math.PI*2;
  player.head+=Math.max(-(player.turn||PLAYER_TURN),Math.min(player.turn||PLAYER_TURN,dAng));
  if(player.head> Math.PI) player.head-=Math.PI*2;
  else if(player.head<-Math.PI) player.head+=Math.PI*2;
  // head is where the ship points and shoots, ang and flip are only how it
  // gets drawn. Everything downstream reads ang and flip.
  const pPose=poseFor(player.head, player.flip);
  player.ang=pPose.ang; player.flip=pPose.flip;
  // Banks (v186): each runs its own clock and pays from the weapon store.
  bankTick();
  if(!inJump()&&(isFiring||MOUSE.down||bindHeld('firePri'))){ if(pShootBanks()) player.lastShot=fc; }
  // The dorsal gun of Ursa and Medusa. It must stay below the else-if above:
  // wedged between the two it swallowed the cooldown on release (v157-v158).
  if(!inJump()) turretTick(player, true);
  // Schild-Aufladung
  if(player.shHit>0){player.shHit--;}
  if(player.shDelay>0){player.shDelay--;}
  else if(!eraShieldsOff() && player.sh<player.maxSh){
    player.sh=Math.min(player.maxSh,player.sh+player.shRecharge);
  }

  updateAllies();
  separateCapitals();
  for(const o of enemies) if(o.img) clampToField(o);
  for(const o of allies)  if(o.img) clampToField(o);
  tickCarry();
  if(typeof tickTow === 'function') tickTow();
  tickDockWarp();
  reapEnemies();
  updateAsteroidImpacts();
  updateDebris();
  updateShocks();
  updatePushes();
  updateBombPortals();
  tickScorch(enemies);
  if(allies.length) tickScorch(allies);
  updateSecBullets();
  tickExplQueue();
  MLOG.t++;             // F89: the mission clock in the pause screen
  ARK.time++;           // F239: flown in the whole ark, failed tries included
  if(MLOG.t % 10 === 0 && typeof mlogAutoSettle === 'function') mlogAutoSettle();   // F192
  if(!waveOver){
    spawnT++;
    while(spawnQ.length&&spawnQ[0].time<=spawnT){
      // Hold back fighters and bombers while the field is already full.
      // Asteroids and capital ships are never delayed: the first are
      // scenery, the second set the shape of the engagement.
      const _nx=spawnQ[0];
      // Wings wait for an empty field instead of for a clock. The old
      // schedule released them on spec.pause regardless of what was still
      // alive, so a slow fight stacked three wings and a fast one left the
      // player waiting at an empty screen. Members of the wing that is
      // already out share its id and are let through, otherwise a
      // formation would block itself after its own first ship.
      if(WING_TYPES[_nx.type] && gateWings && _nx.wing && _nx.wing!==gateWing
         && liveSmallCount()>0){
        for(const s of spawnQ) if(s.wing===_nx.wing) s.time=spawnT+GATE_RETRY;
        spawnQ.sort(function(a,b){ return a.time-b.time; });
        continue;
      }
      if(WING_TYPES[_nx.type] && liveSmallCount()>=smallCap()){
        // Defer the whole wing, not just its leader, or a formation would
        // arrive in pieces once the cap bites.
        if(_nx.wing){
          for(const s of spawnQ) if(s.wing===_nx.wing) s.time=spawnT+LIVE_SMALL_RETRY;
        } else { _nx.time=spawnT+LIVE_SMALL_RETRY; }
        spawnQ.sort(function(a,b){ return a.time-b.time; });
        continue;
      }
      const _sp=spawnQ.shift();
      // v208: the queue is written in the old 800 x 500 field (missions,
      // reinforcements, replacements); its places are scaled to the
      // mission area here, once. _k: already in world units.
      // The scripted crossings (a ship driving across the field on the
      // clock, convoys, runners making for the edge or the portal) keep
      // their duration: their speed is scaled too.
      if(!_sp._k){ if(_sp.x!=null) _sp.x*=FIELD_K; if(_sp.y!=null) _sp.y*=FIELD_K;
                   if(_sp.crossLeft) _sp.crossLeft*=FIELD_K; if(_sp.cross) _sp.cross*=FIELD_K; if(_sp.holdCross) _sp.holdCross*=FIELD_K;
                   if(_sp.escape) _sp.escape*=FIELD_K; if(_sp.pinY!=null) _sp.pinY*=FIELD_K; if(_sp.stopX!=null) _sp.stopX*=FIELD_K; _sp._k=1;
                   // F32 (v250): spread:1 - a rock field as wide as the
                   // camera's view, not just the mission area, centred on it
                   // and kept clear of the player's start.
                   if(_sp.spread && _sp.type==='ast'){
                     const _fw = Math.max(MW*0.9, W/CAM_BASE_Z*0.95),
                           _fh = Math.max((MH-HUD_H)*0.9, (H-HUD_H)/CAM_BASE_Z*0.95);
                     for(let _t=0; _t<20; _t++){
                       _sp.x = MW/2 + (Math.random()-0.5)*_fw;
                       _sp.y = (HUD_H+MH)/2 + (Math.random()-0.5)*_fh;
                       // FS1 round 2 (M6): the original field leaves room round the
                       // waypoint and the node (astFree, grid circles)
                       const _free = !astFree || astFree.every(function(c){ return Math.hypot(_sp.x-c[0]*FIELD_K, _sp.y-c[1]*FIELD_K) > c[2]*FIELD_K; });
                       if(_free && Math.hypot(_sp.x-80*FIELD_K, _sp.y-MH/2) > 260) break;
                     }
                   } }
      if(WING_TYPES[_sp.type] && _sp.wing) gateWing=_sp.wing;
      // A defector is not an enemy yet, so it never goes through mkEnemy.
      if(_sp.type==='defector'){ spawnDefector(_sp.y, _sp.spr); continue; }
      // A protected non-combatant goes into allies, not enemies. Same hull
      // out of mkEnemy, but from there the ally paths handle it: enemy
      // bolts already test against allies, and updateAllies() already
      // counts it as lost when something carrying guard dies.
      if(_sp.type==='protect'){ spawnProtected(_sp); continue; }
      // Verbuendetes Grosskampfschiff aus ALLY_DEFS.
      if(_sp.type==='ally'){
        const _a = mkAlly(_sp.allyId);
        // initSubsystems fehlte hier seit v90: verbuendete
        // Grosskampfschiffe in geschriebenen Wellen hatten keine.
        if(_a) initSubsystems(_a);
        // A place the mission gives. Allied capital ships do not drive
        // anywhere in x, so x is simply where she stands.
        if(_a && _sp.x!=null){ _a.x=_sp.x; _a.warpX=_sp.x; _a.targetX=_sp.x; }
        if(_a && _sp.y!=null){ _a.y=_sp.y; _a.warpY=_sp.y;
                               if(_a.platform){ _a.minY=_sp.y; _a.maxY=_sp.y; } }
        if(_a && _a.platform) _a.subs = null;
        if(_a && _sp.callsOk) _a.callsOk = true;
        // home: the ship the player launched from in the original mission.
        // Only she rearms him (F22, Silvio 14.10.2026).
        if(_a && _sp.home) _a.home = true;
        // noKill: held above a sliver of hull until the mission lets go
        // ('freigeben') - the Iceni until her crew is off (v169).
        if(_a && _sp.noKill) _a.keepAlive = true;
        // v263 (M16): hurt - she starts with this share of her hull (the
        // Asimov at 92 %); bigBang - her end is a blast that hurts everything
        // near (BIG_BANG, triggerExplBody).
        if(_a && _sp.hurt) _a.hp = Math.max(1, Math.round(_a.maxHp*_sp.hurt));
        if(_a && _sp.bigBang) _a.bigBang = true;
        // Already there when the wave opens (the Iceni in 70): no jump in.
        if(_a && _sp.noWarp){ _a.warp = 0; }
        // F173 (M36): hidden from every sensor until 'aufdecken' - nobody
        // locks on, aims at or hits her; she shows no marker. Also the
        // asteroid bases, which are scenery for the whole mission.
        if(_a && _sp.hidden) _a.hidden = true;
        // F174 (M40, Silvio: "Muss von allen Schiffen ignoriert werden"):
        // no enemy picks her as a target; stray fire still lands.
        if(_a && _sp.ignored) _a.ignored = true;
        // STR round 3 (M45): the Krios with her weapons and engines shot out.
        // F184 (M45): every enemy bomber goes for her (allBombers)
        if(_a && _sp.allBombers) _a.allBombers = true;
        if(_a && _sp.subsDown && _a.subs){
          const _dn = String(_sp.subsDown).split('+');
          for(const _s of _a.subs) if(_dn.indexOf(_s.id) >= 0){ _s.hp = 0; _s.dead = true; }
        }
        // F173: no wings of her own (a science cruiser, a station).
        if(_a && _sp.noWings) _a.noWings = true;
        // F173 (M36): her guns silent - the Einstein is to fall, not to win.
        if(_a && _sp.noFire) _a.noFire = true;
        // STR round 3 (M49): a wreck of ours the player scans for survivors.
        if(_a && _sp.scan){ _a.scan = true; _a.noTarget = true; }
        // guard: a ship of ours the mission is about. Her loss costs
        // the loss like any escort job (M61, the Aeolus).
        if(_a && _sp.guard){ _a.guard = true; guardWanted = true; guardSpawned = true; }
        // beamDelay: seconds before her beams first look for a target,
        // so two platforms do not open up together.
        if(_a && _a.beams && _sp.beamDelay!=null)
          for(const _b of _a.beams){ _b.state='idle'; _b.timer = 30 + _sp.beamDelay*TICK_HZ; }
        if(_a && _sp.still){ _a.vy=0; _a.minY=_a.y; _a.maxY=_a.y; }
        // F160 (M32): she is running for this jump node and opens her vortex
        // inside it instead of at the field edge (updateAllies). A timed
        // crossing moves her in x alone, so the mission puts the node on her
        // line - her height is left exactly as the crossing set it.
        if(_a && _sp.toNode) _a.toNode = _sp.toNode;
        if(_a && _sp.crossSecs){
          // Fahrt aus der Querungszeit, damit Uhr und Bild dasselbe sagen:
          // ihre Position IST der Fortschrittsbalken.
          _a.guard = true;
          _a.transit = true;
          const _gi = IMGS[_a.img];
          const _gh = _gi ? _gi.width*_a.sc*0.5 : 120;
          // crossDir 'left': in from the right edge, out on the left.
          const _toLeft = (_sp.crossDir === 'left');
          // She warps in on screen, like every other capital ship, and
          // sets off once through. Starting half outside the edge with
          // no vortex read as popping into existence.
          _a.x = _toLeft ? MW - _gh - TRANS_EDGE_PAD : _gh + TRANS_EDGE_PAD;
          _a.warpX = _a.x;
          _a.transitEnd = _toLeft ? _gh + TRANS_EDGE_PAD : MW - _gh - TRANS_EDGE_PAD;
          _a.transitV = (_a.transitEnd - _a.x) / (_sp.crossSecs*TICK_HZ);
          _a.flip = needsFlip(_a.img, _toLeft);
          guardWanted = true; guardSpawned = true;
        }
        // M24: a standing capital ship may look the other way, so her bay
        // and her guns face where the mission needs them.
        if(_a && _sp.faceLeft) _a.flip = needsFlip(_a.img, true);
        // M24: stay - she never jumps out on her own when the field goes
        // quiet. Until now only installations were held that way.
        if(_a && _sp.stay) _a.stay = true;
        // STR round 4 (M53, Silvio 13.12.2026): the Hope drives into the Hades on
        // a ram course (tickAllyRam) and goes down with the blow.
        if(_a && _sp.ramFoe){ _a.ramFoe = _sp.ramFoe; _a.ramSpd = _sp.ramSpd || 1.2; _a.ramHold = _sp.ramHold || 14; }
        if(_a){ _a.uid=_sp.uid;if(_sp.lbl){_a.label=_sp.lbl;_a._lbl=true;} if(_sp.uid) EV_SEEN[_sp.uid]=true;
                _a.defectLock = evWillDefect(_sp.uid);
                if(_sp.defectRun) _a.defectRun = _sp.defectRun;
                if(_sp.noWings) _a.noWings = true;
                if(_sp.hpMul) { _a.hp=Math.round(_a.hp*_sp.hpMul); _a.maxHp=Math.max(_a.maxHp,_a.hp); }
                // hull: a lighter build, bar and all (v179, the Hatshepsut in 77).
                if(_sp.hullMul) { _a.hp=Math.max(1,Math.round(_a.hp*_sp.hullMul)); _a.maxHp=_a.hp; }
                allies.push(_a); }
        continue;
      }
      // Verbuendeter Jaeger.
      if(_sp.type==='allyfi' || _sp.type==='allybo'){
        const _bo = (_sp.type==='allybo');
        const _a = mkAllySmall(_bo ? 'bomber' : 'fighter', allyRace(),
                               _sp.spr || rnd(allySmallPool(_bo, !_bo && ((currentEra!=='fs1' && currentEra!=='str') || allyRace()==='vasudan'))), _sp.y);
        // Nobody carries a shield in subspace, ours neither (v171).
        if(_a && waveMod==='subspace'){ _a.maxSh = 0; _a.sh = 0; }
        if(_a && _sp.noShield){ _a.maxSh = 0; _a.sh = 0; _a.noShield = true; }
        if(_a && _sp.disguised) _a.disguised = true;
        if(_a && _sp.hurt) _a.hp = Math.max(1, Math.round(_a.maxHp*_sp.hurt));   // FS1 round 2 (M9): Rho comes in hurt
        // F164 (M34): Delta wing carries Harbingers, as the original says.
        if(_a && _sp.bomb && typeof allyBombCfg === 'function'){
          const _bc = allyBombCfg(_sp.bomb, _sp.bombCd);
          if(_bc){ _a.secCfg = _bc; _a.secAmmo = (_sp.bombs != null) ? _sp.bombs : 2; }
        }
        // F222 (M16, Iota): a place of her own in the mission - until now every
        // one of our fighters came in at the left edge, whatever x said. In the
        // right half of the field she faces the fight, to the left. The missions
        // outside round 4 and 5 (16-25) were judged with the wings coming in at
        // that edge, so their units carry no x.
        if(_a && _sp.x!=null){ _a.x=_sp.x; _a.warpX=_sp.x;
          if(_sp.x > MW/2 && !_sp.at){ _a.head=Math.PI; const _p=poseFor(_a.head,_a.flip); _a.ang=_p.ang; _a.flip=_p.flip; } }
        // F247 (Silvio, 25.12.2026, M31: "Frueher kamen die Delta-Bomber aus dem
        // Hangar der Bastion statt einfach nur ins Feld zu warpen"): out of the
        // bay, without a vortex - if her ship is there and out of her own.
        if(_a && _sp.from){ const _h = byId(_sp.from)[0];
          if(_h && !_h.dead && !(_h.warp > 0)){ _a.warp = 0; podLaunchSet(_a, _sp); } }
        if(_a){ _a.uid=_sp.uid;if(_sp.lbl){_a.label=_sp.lbl;_a._lbl=true;} if(_sp.uid) EV_SEEN[_sp.uid]=true;
                // Wer eine Korvette durchbringt, bekommt kein Kreuzerticket.
                guardReward = (_a.type==='destroyer') ? 'destroyer'
                            : (_a.type==='corvette') ? 'corvette' : 'cruiser';
                _a.defectLock = evWillDefect(_sp.uid); allies.push(_a); }
        continue;
      }
      const _e=mkEnemy(_sp.type, _sp.spr, _sp.y);
      if(_e && _sp.bombLoad) giveBombLoad(_e, _sp.bombLoad);   // F254
      if(_e && _sp.weakArms) _e.weakArms = true;   // F255
      if(_e && _sp.onlyHim) _e.onlyHim = true;
      if(_e && _sp.flee) _e.fleeT = _sp.flee*TICK_HZ;if(_e){_e.side='enemy';_e.flip=needsFlip(_e.img,true);if(_e.type==='fighter'||_e.type==='bomber'){const _p=poseFor(_e.head,_e.flip);_e.ang=_p.ang;_e.flip=_p.flip;}_e.warpMax=_e.warp||1;initWeapons(_e);initSecAmmo(_e);initLuciShield(_e);initSubsystems(_e);assignStation(_e);applySpawnOpts(_e,_sp);if((portalIn||_sp.viaPortal)&&!_sp.noWarp){if(_sp.viaPortal&&!(_e.warp>0)&&_e.type!=='asteroid'&&!_e.station){_e.warp=_e.warpMax=150;}portalArrive(_e);if(_sp.pinY!=null){_e.y=_sp.pinY;_e.warpY=_e.y;}}if(_sp.from){const _h=byId(_sp.from)[0];if(_h&&!_h.dead&&!(_h.warp>0)){_e.warp=0;podLaunchSet(_e,_sp);}}_e.uid=_sp.uid;if(_sp.lbl){_e.label=_sp.lbl;_e._lbl=true;}_e.wing=_sp.wing||0;if(_sp.uid)EV_SEEN[_sp.uid]=true;_e.hunter=(waveHunt&&Math.random()<(typeof waveHuntShare!=='undefined'?waveHuntShare:HUNT_SHARE));_e.rammer=!!_sp.rammer;if(_sp.kami)_e.kami=_sp.kami;_e.capAns=!!_sp.capAns;enemies.push(_e);}}
    // With a boss calling for more, the queue is never empty for long, but
    // the wave still ends the moment the boss itself dies, because its
    // calls stop with it.
    // On a crossing the rocks never stop, so an empty field is never
    // reached. The escort being through is the whole condition.
    // Three ways a wave can end now. A crossing ends when the escort is
    // through, a disable job when weapons and engines are gone, and
    // everything else when the field is clear. Scenery does not count as
    // clearing work: a standing asteroid field never leaves on its own and
    // would hold the wave open forever.
    if(FILM ? false : transitSecs>0 ? guardGone
       : (disableTarget ? disableDone()
          : (!queueHolds() && !liveThreatCount() && !crossPending() && !evPending() && !escPending()
             // F163: a node opened for the player holds the wave until he
             // has flown into it. Without this the wave ended the moment
             // the field went clear and pulled him out where he stood.
             && !nodeJumpPending()
             // A mission clock still running holds the wave (v169, M69).
             // Until it is stopped: the 'zeit' events must get their
             // step even when the field went clear in the last second (v177).
             && !(missionTimerLeft() >= 0)
             // So does a scan still to be flown, even on scenery (M71).
             && !enemies.some(function(o){ return o.scanSubs && !o.scanned && !o.dead; })))){
      // She made it: that is the whole objective of the wave.
      if(guardWanted && guardSpawned && !guardLost){
        guardWanted=false;
        // v202: points instead of a ticket - a hull's worth of her class
        const gp = capHull(HULL[guardReward] || HULL.cruiser);
        score += gp;
        SUB_MSGS.push({scr:1, x:W/2, y:H*0.3, txt:'ESCORT COMPLETE +'+gp, life:200, ml:200, ally:true, tone:'good'});
      }
      // v202: what the called ships still have comes back
      allyRefunds();
      waveOver=true;
      // The clearing beat stretches if escorts are still jumping out, the
      // jump itself always gets its full TRANS_OUT.
      // The longest jump among the escorts, not just the first one's.
      let _wmax = 0;
      for(const _al of allies) if(!_al.platform) _wmax = Math.max(_wmax, _al.warpMax||0);
      waveCd=Math.max(TRANS_CLEAR+TRANS_OUT, _wmax ? _wmax+TRANS_OUT : 0);
      // startNebFade() stand hier, volle 1.6 s bevor das Feld dunkel
      // wurde: der Hintergrund loeste sich sichtbar auf waehrend der
      // Spieler noch flog. Gestartet wird jetzt aus der Dunkelheit.
      }
  }else{
    if(--waveCd<=0){ mlogPayObjectives(true); arkTally(); if(arkFinale()) arkEnd(); else nextWave(); }
  }

  if(eBullets.length>120)eBullets.splice(0,eBullets.length-120);
  for(let i=eBullets.length-1;i>=0;i--){
    const b=eBullets[i];
    // The list can be emptied from inside this loop: a round that kills the
    // player reaches playerDie(), which hands eBullets a NEW empty array
    // (line ~676), and the Lucifer's missed jump empties it in place
    // (30_waves.js). The counter then points past the end, b is undefined,
    // and b.hom throws - which is what ended update() mid-frame and left
    // draw() with the half-set state behind Silvio's rectangle (v219,
    // 532 of them in one session). Everything below i is gone either way,
    // so the loop is done.
    if(!b) break;
    if(b.hom){
      if(--b.life<=0){ spawnFireball(b.x,b.y,12,16); eBullets.splice(i,1); continue; }
      // Guided rounds pick whichever friendly target is closest, so an
      // escort cannot simply be flown past. A Pegasus is not on the list:
      // with nothing to lock the round keeps its launch heading and
      // becomes an unguided shot.
      let tx=0, ty=0, bd=Infinity, to=null;
      // Ordnance launched at one ship stays on it (bombs at capital ships).
      const ht=b.tgt;
      if(ht && !ht.dead && ht!==player && allies.indexOf(ht)>=0 && !(ht.warpOut>0)){ tx=ht.x; ty=ht.y; bd=0; to=ht; }
      else if(b.subs){ const nt=aiCapTarget({side:'enemy'}, b.x, b.y); if(nt){ b.tgt=nt; tx=nt.x; ty=nt.y; bd=0; to=nt; } }
      // F242: a bomb whose ship is gone takes the next big one, never a fighter
      else if(b.kind==='bomb'){ const nt=aiBombTarget({side:'enemy'}, b.x, b.y); if(nt){ b.tgt=nt; tx=nt.x; ty=nt.y; bd=0; to=nt; } }
      if(bd>0 && b.kind!=='bomb' && canLockOn(player)){
        tx=player.x; ty=player.y; to=player;
        bd=(player.x-b.x)**2+(player.y-b.y)**2;
      }
      if(bd>0 && b.kind!=='bomb') for(const a of allies){
        if(a.dead || a.warp>0 || a.warpOut>0 || a.ignored) continue;   // F255
        if(!canLockOn(a)) continue;
        const d=(a.x-b.x)**2+(a.y-b.y)**2;
        if(d<bd){ bd=d; tx=a.x; ty=a.y; to=a; }
      }
      // With nothing to lock the round keeps its launch heading and
      // becomes an unguided shot. Only the steering is skipped here.
      // F240: a decoy she fell for, or a target she has passed
      { const g=mslGuide(b, to); if(g===null) bd=Infinity; else if(g){ tx=g.x; ty=g.y; bd=0; } }
      // Skipping the rest of the loop as well used to make it a phantom:
      // it passed through every hull, which is what a Pegasus pilot saw.
      if(bd<Infinity){
        const want=Math.atan2(ty-b.y, tx-b.x);
        let cur=Math.atan2(b.vy, b.vx);
        let d=want-cur;
        while(d> Math.PI) d-=Math.PI*2;
        while(d<-Math.PI) d+=Math.PI*2;
        cur += Math.max(-b.turn, Math.min(b.turn, d));
        b.vx=Math.cos(cur)*b.spd; b.vy=Math.sin(cur)*b.spd;
      }
      // F171/F172: the computer's swarm weaves as ours does, and calms down
      // on the run in to whatever it was steered at.
      swarmWeave(b, (bd<Infinity ? tx : undefined), (bd<Infinity ? ty : undefined));
      if(fc%3===0) spawnSmoke(b.x,b.y,1);
    }
    b.x+=b.vx;b.y+=b.vy;
    // Point defence: an enemy turret round that meets one of our bombs.
    if(b.pd && pdHit(b)){ eBullets.splice(i,1); continue; }
    // An enemy Infyrno bursts near its target or when it passes it.
    if(b.bst){
      if((b.life!=null && --b.life<=0) || aiBurstCheck(b, b.x, b.y, b.bst.range)){
        sndStart('burst_infyrno', b.x, 1, false, 'ai_sec', b.y);
        eShards(b.x, b.y, b.bst, b.faction); eBullets.splice(i,1); continue;
      }
    }
    // An enemy Dante bursts at range.
    if(b.dfuse && --b.dfuse<=0){ eShards(b.x, b.y, b.sh, b.faction); eBullets.splice(i,1); continue; }
    // A flak round bursts where its fuse runs out, and the shrapnel it
    // leaves is what the run has to cross.
    if(b.fuse && --b.fuse<=0){
      flakBurst(b.x, b.y, false, b.faction, b.fmul, b.frt);
      eBullets.splice(i,1); continue;
    }
    // Shrapnel gives out on its own rather than flying to the edge.
    if(b.eLife && --b.eLife<=0){ eBullets.splice(i,1); continue; }
    if(debrisEatsBolt(b)){ eBullets.splice(i,1); continue; }
    if(b.x<WX0-60||b.x>WX1+60||b.y<WY0-114||b.y>WY1+60){eBullets.splice(i,1);continue;}
    if(!b.kind && fc%4===0 && !b.hidE){   // F41: not under the far flank
      PARTS.push({x:b.x-b.vx*0.5, y:b.y-b.vy*0.5,
        vx:-b.vx*0.10, vy:-b.vy*0.10+(Math.random()-0.5)*0.2,
        life:(6+Math.random()*6)|0, ml:0, sz:0.8+Math.random(),
        clr: b.col || raceCol(b.faction).core});
    }
    // Crossfire between hostile factions. Same structural point as the
    // defector: a bolt can only hit what its loop actually looks at, and
    // this loop looked at the escorts and the player. The faction on the
    // bolt decides, so a Shivan round passes through Shivan hulls and
    // bites into Vasudan ones.
    // v253: and a ship of their own they want dead (prey, 'opfer').
    if((waveFeud && b.faction) || PREY_ON){
      let eaten=false;
      for(let fi=enemies.length-1;fi>=0;fi--){
        const o=enemies[fi];
        if(o.dead || o.warp>0 || o.warpOut>0 || o.scenery) continue;
        if(!o.prey){
          if(!waveFeud || !b.faction) continue;
          if(o.type==='asteroid' || playerOnly(o)) continue;
          if(!o.faction || o.faction===b.faction) continue;
        }
        const _ob=eBox(o), ox=_ob[0], oy=_ob[1], ow=_ob[2], oh=_ob[3];
        if(!overlap(b.x-b.w/2,b.y-b.h/2,b.w,b.h,ox,oy,ow,oh)) continue;
        if(!bulletOnHull(o,b)) continue;
        const _hp = hullUnPt(o, b.x, b.y);    // v210: her outline under the shot
        // v253: past the capture lock. F215 (M10, the Taranis after the
        // Ramses): the lock keeps a ship to be taken whole against our fire;
        // a hostile faction of her own enemies may still destroy her.
        PREY_HIT = !!o.prey || !!(waveFeud && b.faction && o.faction && b.faction !== o.faction);
        damageEnemy(o, b.dmg||(b.big?20:8), _hp.x, _hp.y, false, 'bolt', eSrc(b));
        if(PREY_HIT && o.hp<=0 && !o.dead) o.captureLock = false;
        PREY_HIT = false;
        hullHit(b.x, b.y, Math.atan2(b.vy, b.vx));   // v210: the shot is on her drawn hull
        if(b.kind==='bomb') bombBlast(b.x,b.y); else if(b.kind==='missile') sndPlay('missile_explosion', b.x);
        // No points and no pickups: the player did not earn this one.
        if(o.hp<=0 && !o.dead) killEnemy(o, fi, false, false);
        eBullets.splice(i,1);
        eaten=true;
        break;
      }
      if(eaten) continue;
    }

    // Escorts are legitimate targets too. Without this an enemy bolt flies
    // straight through a friendly cruiser and only the player can be hit,
    // which made escorts effectively invulnerable to gunfire.
    if(allies.length){
      let consumed=false;
      for(let ai=allies.length-1;ai>=0;ai--){
        const a=allies[ai];
        // F173: a hidden ship (the Einstein, M36) is not there for the
        // Shivans yet - their stray fire passes her by.
        if(a.dead || a.warp>0 || a.warpOut>0 || a.hidden) continue;
        const _ab=eBox(a), ax=_ab[0], ay=_ab[1], aw=_ab[2], ah=_ab[3];
        if(!overlap(b.x-b.w/2,b.y-b.h/2,b.w,b.h,ax,ay,aw,ah)) continue;
        if(!bulletOnHull(a,b)) continue;      // impact landed on empty space
        const _hp=hullUnPt(a, b.x, b.y), hx=_hp.x, hy=_hp.y;   // v210: her outline under the shot
        let adm=b.dmg||(b.big?20:8);
        if(b.subs && a.subs) adm=subStrike(a, adm, hx, hy);   // a Stiletto goes for the innards
        else if(a.subs) adm=subHit(a, adm, hx, hy);   // escorts have them too
        if(b.sh) eShards(b.x, b.y, b.sh, b.faction);
        const _ad = adm*hullMul(a, eSrc(b))*foeK(a, eSrc(b))*(b.frt ? frtK(a) : 1);   // F210: hostile bombs/guns in proportion
        if(!a.unhurt) a.hp-=_ad;   // F255: one heavy hit killed an untouchable pod before her hull was put back (M35)
                      // our capital ships are plated too
        if(!a.small) dmgHit(a, hx, hy, _ad);   // and they keep the marks (v180)
        if(a.small) a.jinkReq=true;
        const vh=hullPt(a, hx, hy);        // v209: the sparks on her model (v210: = the shot)
        hullHit(vh.x, vh.y, Math.atan2(b.vy, b.vx));
        if(!b.kind) laserSpark(vh.x, vh.y, b.col || raceCol(b.faction).core);
        if(b.kind==='bomb') bombBlast(b.x,b.y); else if(b.kind==='missile') sndPlay('missile_explosion', b.x);
        eBullets.splice(i,1);
        consumed=true;
        break;
      }
      if(consumed) continue;
    }

    {
      const[px,py,pw,ph]=pBox();
      if(overlap(b.x-b.w/2,b.y-b.h/2,b.w,b.h,px,py,pw,ph)){
        if(!bulletOnPlayer(b)) continue;   // impact landed on empty space
        const dmg=(b.dmg||(b.big?20:8))*(b.frt ? frtK(player) : 1);   // card 17.12.2026
        plogSrc(b.kind || (b.flak ? 'flak' : (b.big ? 'heavy bolt' : 'bolt')));
        if(!b.kind) laserSpark(b.x, b.y, b.col || raceCol(b.faction).core);
        if(b.sh) eShards(b.x, b.y, b.sh, b.faction);
        if(player.sh>0){
          const absorbed=Math.min(player.sh,dmg);
          player.sh-=absorbed; player.shDelay=90; player.shHit=SH_FLASH;
          shieldHit(b.x,b.y,Math.atan2(b.vy,b.vx));
          if(dmg>absorbed){player.hp-=dmg-absorbed;hullHit(b.x,b.y,Math.atan2(b.vy,b.vx));}
        } else {
          player.hp-=dmg; hullHit(b.x,b.y);
        }
        if(b.kind==='bomb') bombBlast(b.x,b.y); else if(b.kind==='missile') sndPlay('missile_explosion', b.x);
        eBullets.splice(i,1);if(player.hp<=0)playerDie();}}}

  for(let i=pBullets.length-1;i>=0;i--){
    const b=pBullets[i];
    // Same as the enemy rounds above: the Lucifer's missed jump empties
    // both lists in place (30_waves.js), and anything below i is gone.
    if(!b) break;
    b.x+=b.vx; if(b.vy) b.y+=b.vy;
    // A gun with a limited reach: the bolt gives out on its own. Without
    // pLife it runs to the edge, which is what every bolt used to do.
    // The fuse comes first: a round that bursts by itself has to do it
    // before the reach runs out, or it would simply vanish instead.
    if(b.fuse && --b.fuse<=0){
      if(b.flak) flakBurst(b.x, b.y, true, b.fac, b.fmul);
      else {
        const fw=priDef(b.wpn);
        if(fw.shards) sndPlay('burst_dante', b.x);
        shardBurst(b.x, b.y, fw.shards, b.dmg*fw.shardDmg,
                   fw.shardSpd, fw.shardRange, fw.col, fw.glow, b.ally);
      }
      pBullets.splice(i,1); continue;
    }
    if(b.pLife){ if(--b.pLife<=0){ pBullets.splice(i,1); continue; } }
    if(debrisEatsBolt(b)){ pBullets.splice(i,1); continue; }
    // Bolts can now travel in any direction, so the left edge needs a
    // bound too. Without it a shot fired backwards is never cleaned up.
    if(b.x>WX1+40||b.x<WX0-40||b.y<WY0-94||b.y>WY1+40){pBullets.splice(i,1);continue;}
    // Faint glowing trail behind every laser bolt
    // F41 (v252): not while the bolt is hidden under the far flank of her
    // ship - the specks are drawn over every hull and showed on her near
    // side; and in the bolt's own colour (an ally's were always light blue).
    if(!b.sec && fc%3===0 && !b.hidE){
      PARTS.push({x:b.x-b.vx*0.6, y:b.y-b.vy*0.6,
        vx:-b.vx*0.10, vy:-b.vy*0.10+(Math.random()-0.5)*0.25,
        life:(7+Math.random()*7)|0, ml:0, sz:0.9+Math.random()*1.1,
        clr: b.col || (b.ally ? (b.fac==='vasudan'?'#ffd257':'#7fc4ff') : '#ccff88')});
    }
    let hit=false;
    // Incoming bombs can be shot down
    for(let k=eBullets.length-1;k>=0;k--){
      const eb=eBullets[k];
      if(!eb.hp) continue;
      if(overlap(b.x-b.w/2,b.y-b.h/2,b.w,b.h,eb.x-eb.w/2,eb.y-eb.h/2,eb.w,eb.h)){
        if(eb.kind==='bomb'){ bombBlast(eb.x,eb.y); STATS.bombsShot++; }
        else { spawnFireball(eb.x,eb.y,18,20);
               spawnDebris(eb.x,eb.y,8,255,200,80,255,120,0,true); }
        STATS.hits++; plogHit(b);
        eBullets.splice(k,1); pBullets.splice(i,1); hit=true; break;
      }
    }
    if(hit) continue;
    // Missiles and bombs strike in updateSecBullets(), which knows what
    // they carry (a TAG, a Stiletto, a bomb's armour rule). Caught here
    // first, about half of them hit as a plain bolt (v170, Silvio: the TAG
    // that marked nothing).
    if(b.sec) continue;
    for(let j=enemies.length-1;j>=0;j--){
      const e=enemies[j];const _eb=eBox(e), ex=_eb[0], ey=_eb[1], ew=_eb[2], eh=_eb[3];
      if(overlap(b.x-b.w/2,b.y-b.h/2,b.w,b.h,ex,ey,ew,eh)){
        if(!bulletOnHull(e,b)) continue;   // impact landed on empty space
        if(b.ally && playerOnly(e)) continue;   // allied fire passes through
        // v249: and through a ship that is to be taken (FS1 M4)
        if(b.ally && ((e.captureLock && !disableOpen(e)) || e.captured)) continue;   // F210: not while there is a disable order to work
        if(b.f && !b.ally) sndPlay('fs_hit', b.x, 1, b.y);   // FS2 impact, hit_1 (v187)
        const _hp=hullUnPt(e,b.x,b.y);    // v210: her outline under the shot
        // F70 (v258): the flash of the hit stays on her hull as the view moves
        const _hf=(typeof hullFxBegin==='function')?hullFxBegin(e):null;
        try{
        laserHit(b.x,b.y,b.col,Math.atan2(b.vy,b.vx));   // v209: on her model (v210: the shot is on it)
        // F164 (v400): a bolt aimed at a reactor strikes it, as a bomb does.
        let _bx=_hp.x, _by=_hp.y;
        if(b.aimR && !b.aimR.dead && e.reactors && e.reactors.indexOf(b.aimR)>=0){
          const _rb=reactorPos(e, b.aimR); _bx=_rb.x; _by=_rb.y;
        }
        STATS.hits++;plogHit(b);e.shotAt=true;DMG_F=b.f||null;HIT_DIR=b;damageEnemy(e,(b.dmg||22),_bx,_by,!b.ally,'bolt',(b.cap||b.flak)?'capgun':(b.shard?'shard':'gun'));DMG_F=null;HIT_DIR=null;
        // F169: the Leech Cannon's own work, beside the damage (56_banks.js).
        if(b.wpn==='leech') leechHit(e);
        } finally { if(_hf) hullFxEnd(_hf); }
        if(b.flak){
          flakBurst(b.x, b.y, true, b.fac, b.fmul);
          pBullets.splice(i,1); hit=true;
        } else if(b.fuse!==undefined && b.fuse>0 && b.wpn){
          const fw=priDef(b.wpn);
          if(fw.shards) sndPlay('burst_dante', b.x);
          if(fw.shards) shardBurst(b.x, b.y, fw.shards, b.dmg*fw.shardDmg,
                                   fw.shardSpd, fw.shardRange, fw.col, fw.glow);
          pBullets.splice(i,1); hit=true;
        } else {
          pBullets.splice(i,1); hit=true;
        }
        if(e.hp<=0&&!e.dead){ killEnemy(e, j, true, true); }
        if(hit) break;
        continue;}}if(hit)continue;}

  assignAttackRoles(enemies);
  assignAttackRoles(allies);
  for(let i=enemies.length-1;i>=0;i--){
    const e=enemies[i];
    if(e.rollT!=null) continue;        // dying: adrift, see deathRollTick()
    // F202 (GRUNDREGELN 5): every ship flies by her order (32_orders.js).
    // F221: also one sent off by the mission ('raus', 'abzug') - she fell
    // through to the old boss path, which snapped the Lucifer of M22 260 m
    // sideways as her vortex opened.
    if((e._ordOut || e._ord) && e.warpOut>0){ if(--e.warpOut<=0) enemies.splice(i,1); continue; }
    // F209: her order (and the heading it gives) is set as she comes in
    if(e.warp > 0 && !e._ord && ORD_TYPES[e.type]) ordInit(e);
    if(e.launchFrom){ podLaunch(e); continue; }   // F259: out of a bay, as ours do (F130)
    if(ordFlies(e)){
      ordEnemy(e);
      if(e.dead){ enemies.splice(i,1); continue; }
      updateBeams(e);
      continue;
    }
    if(e.type==='fighter'||e.type==='bomber'){
      // Withdrawing ('abzug'): through its vortex and gone.
      if(e.warpOut>0){ e.warpOut--; if(e.warpOut<=0) enemies.splice(i,1); continue; }
      if(e.warp>0){
        e.warp--;
        warpGlide(e, 0.4);
        const wb=shipBound(e);
        e.y=Math.max(WY0+wb,Math.min(WY1-wb,e.y));
        const wp=poseFor(e.head, e.flip);
        e.ang=wp.ang; e.flip=wp.flip;
        continue;
      }
      if(e.shHit>0) e.shHit--;
      if(e.empT>0) e.empT--;
      if(e.shDelay>0) e.shDelay--;
      else if(e.maxSh && e.sh<e.maxSh) e.sh=Math.min(e.maxSh,e.sh+e.shRe);
      // v275 (F89): a repair drone flies its own job (64_repair.js).
      if(e.drone){ if(droneTick(e)) enemies.splice(i,1); continue; }
      const tgt=flySmall(e);
      // While the cover holds nobody out here is a target for them (M78).
      if(!coverHolds()){
        if(--e.fT<=0) smallFire(e,tgt);
        turretTick(e, false);
        fireSecondaries(e, WPN[e.type]);
      }
      // No exit to the left any more. They stay until they are destroyed.
    }
    else if(e.type==='freighter'){
      // F176 (v425): out of the vortex along her nose. The old drift was
      // always to the left, so a freighter facing right came out backwards.
      if(e.warp>0){
        e.warp--;
        warpGlide(e, 0.3);
        continue;
      }
      // Leaving after a dock: through the vortex, then gone.
      if(e.warpOut>0){ e.warpOut--; if(e.warpOut<=0) enemies.splice(i,1); continue; }
      // v203: armed as in FreeSpace (also on her way to a dock) - turrets, beams, flak, launchers
      if(freighterArmed(e) && !e.captured){
        if(e.beams === undefined){ e.beams = null; initBeams(e); }
        if(!e.gunT) initWeapons(e);
        capitalFire(e);
        if(e.beams && e.dockTo) updateBeams(e);   // the loop's own call is skipped then
      }
      // On its way to a dock tickDocking() does the driving, and a
      // transport with a job does not turn and run when shot at.
      if(e.dockTo) continue;
      // Being shot at, not damage, is what sends it running. The first
      // version asked whether the hull was below maximum, which a drifting
      // asteroid answers just as well as a laser: in the test the freighter
      // bolted every time it clipped a rock. shotAt is set only where a
      // bullet actually strikes.
      if(!e.fleeing && e.shotAt && !e.escaping && !e.still){ e.fleeing=true; e.vx=-1.9; }
      // F177: she turns towards the way she drifts or runs and flies along
      // her nose, like a fighter, instead of sliding backwards.
      if(e.vx && typeof frFlies === 'function' && frFlies(e)){
        if(e.frY0 == null){ e.frY0 = e.y; e.head = (e.ang || 0) + (e.flip ? Math.PI : 0); e._face = null; }
        frSteer(e, e.vx < 0 ? WX0 - 400 : WX1 + 400, e.frY0, Math.abs(e.vx));
        e.minY = e.y; e.maxY = e.y;
      } else e.x+=e.vx;
      if(e.x<WX0-140 || (e.x<-140*FIELD_K && !camSees(e.x, e.y, 300))){
        // It got away. The briefing for Small Deadly Space is explicit
        // that this is a defeat, so it is charged like one.
        if(e.runner){
          fleeEscaped++;
          plogLoss('runner escaped', e);
          if(STATS.runnersEscaped==null) STATS.runnersEscaped = 0;
          STATS.runnersEscaped++;
        }
        enemies.splice(i,1); continue;
      }
    }
    else if(e.type==='container'){
      if(e.warp>0){ e.warp--; continue; }
      // Nothing. A container drifts with the field and waits.
    }
    else if(e.type==='sentry'){
      if(e.warp>0){ e.warp--; continue; }
      // The platform cannot move, but it can turn. Facing the player is
      // what lets smallFire() clear its own bearing cone.
      // F222 (M20): a player in disguise, or a Ptah she cannot see, is no target.
      if(playerSeen()){
        e.head=Math.atan2(player.y-e.y, player.x-e.x);
        // F174 (M44): silent while hidden in the EMP field
        if(--e.fT<=0 && !holdsFire(e)) smallFire(e, player);
      }
    }
    else if(e.type==='asteroid'){
      e.x+=e.vx;e.y+=e.vy;e.rot+=e.rotS;
      if(e.y<WY0-34||e.y>WY1-20)e.vy*=-1;
      if(e.x<WX0-60){enemies.splice(i,1);continue;}}
    else if(e.type==='station'){
      // An armed installation fires until its guns are out or it is
      // taken. The unarmed ones are scenery or targets and stay quiet.
      // v203 (Silvio, as in FreeSpace): every installation with guns fires,
      // not only the ones a mission marks armed - scenery and the
      // untouchable ones excepted
      if((e.armed || (!e.invuln && !e.scenery && freighterArmed(e))) && !e.captured){
        if(e.beams === undefined){ e.beams = null; initBeams(e); }
        if(!e.gunT) initWeapons(e);
        capitalFire(e);
      }
    }
    else if(e.type==='corvette'||e.type==='destroyer'){
      if(e.warp>0){e.warp--;warpGlide(e, 0.2);continue;}
      if(runFlee(e,i)) continue;
      // Wie beim Kreuzer: ein Rammkurs faehrt seinen eigenen Kurs.
      if(!e.capRam){
        // v211: to her station, then on her lane (capLane)
        // through the accelerator as well, so the step from this glide to
        // her lane is not a jump either
        if(e.x>e.targetX && !e._lane) e.x=Math.max(e.targetX,e.x-capAcc(e,0.6));
        else capLane(e, 1);
      }
      e.y=Math.max(WY0+18,Math.min(WY1-18,e.y));
      if(e.x<WX0-300){enemies.splice(i,1);continue;}
      e.y=Math.max(e.minY,Math.min(e.maxY,e.y));
      capitalFire(e);
    }
    else if(e.type==='cruiser'){
      if(e.warp>0){
        e.warp--;
        warpGlide(e, 0.3);
        continue;
      }
      if(runFlee(e,i)) continue;
      // STR round 3 (M50): a hostile cruiser on a timed crossing to the right,
      // the same drive as the super destroyer's below.
      if(e.crossTimed){
        if(e.warpOut>0){ if(--e.warpOut<=0) enemies.splice(i,1); continue; }
        // STR round 4 (M53): rammed - her drive is out for a while, she
        // fires on but does not move.
        if(e.crossHold > 0){ e.crossHold--; capitalFire(e); updateBeams(e); continue; }
        e.x += e.crossV;
        if(e.x >= e.crossEnd){
          e.x = e.crossEnd;
          e.warpOut = e.warpMax = 220;
          e.warpX = e.x; e.warpY = e.y;
          if(e.uid) EV_LEFT[e.uid] = true;
          plogEvent(plogName(e)+' is through', 'bad');
          continue;
        }
        capitalFire(e);
        updateBeams(e);
        continue;
      }
      // Ein Rammkurs steuert sich selbst, in tickCapRam(). Die Fahrt zur
      // Kampfposition zog ihn unabhaengig davon 0.8 Punkte je Schritt nach
      // links, also schneller, als der Rammkurs in der Hoehe nachkam - so
      // zog er schraeg am Ziel vorbei. Und weil targetX dabei auf null
      // steht und Math.max(null, x) dasselbe ist wie Math.max(0, x), endete
      // die Fahrt bei x = 0: der linke Bildrand, an dem er hing.
      if(!e.capRam){
        // Zu Kampfposition gleiten
        if(e.x>e.targetX && !e._lane) e.x=Math.max(e.targetX,e.x-capAcc(e,0.8));
        else capLane(e, 1);                  // v211: on her lane
      }
      e.y=Math.max(WY0+18,Math.min(WY1-18,e.y));
      if(e.x<WX0-200){enemies.splice(i,1);continue;}
      e.y=Math.max(e.minY,Math.min(e.maxY,e.y));
      if(e.x>WX1+200){enemies.splice(i,1);continue;}
      capitalFire(e);}
    else if(e.type==='boss'){
      if(e.warp>0){
        e.warp--;
        warpGlide(e, (e.warpDrift!=null) ? e.warpDrift : 0.3);
        if(warpFiring(e)) updateBeams(e);
        continue;
      }
      // In subspace (M75) her place is set by the jump's clock: from
      // SUB_DRIFT_X0 to SUB_DRIFT_X1 of the field while the timer runs. A
      // new jump starts her at the right again.
      if(e.subDrift){
        const _tot = missionTimer.total||0, _left = missionTimerLeft();
        const _k = (_tot>0 && _left>=0) ? Math.min(1, 1 - _left/_tot) : 0;
        // From where she is when the drift starts (out of her vortex), so
        // nothing jumps; the clock decides where she is at the end.
        if(e.subX0==null){ e.subX0 = e.x; e.subK0 = Math.min(0.99, _k);
                           e.subV = SUB_DRIFT_EXIT_V; e.subOff = 0; }
        const _f = Math.max(0, (_k - e.subK0)/(1 - e.subK0));
        // The speed she comes out of her vortex with runs down gently
        // instead of stopping dead.
        if(e.subV > 0.01){ e.subOff += e.subV; e.subV *= 0.97; }
        e.x = e.subX0 + (MW*SUB_DRIFT_X1 - e.subX0)*_f - e.subOff;
        capitalFire(e);
        updateBeams(e);
        continue;
      }
      // Driving across and out (M74): no station, she just keeps going.
      // crossAfter: she holds where she is while that ship lives (the
      // Sathanas over the Hatshepsut, M77 v179), then drives on.
      if(e.crossLeft && e.crossAfter && byId(e.crossAfter).length){
        if(e.x < WX1+40) capitalFire(e);
        updateBeams(e);
        continue;
      }
      // F164 (M34): the timed crossing to the right. She fires the whole way
      // and opens her own vortex the moment she reaches the right edge, with
      // her hull still fully in the picture - the vortex itself sits ahead of
      // her bow, which is where she is going.
      if(e.crossTimed){
        // fsWarp draws the run-in; her own place stays put (F24). Nothing
        // else counts her down in the boss branch, so she does it here.
        if(e.warpOut>0){ if(--e.warpOut<=0) enemies.splice(i,1); continue; }
        // STR round 4 (M53): rammed - her drive is out for a while, she
        // fires on but does not move.
        if(e.crossHold > 0){ e.crossHold--; capitalFire(e); updateBeams(e); continue; }
        e.x += e.crossV;
        if(e.x >= e.crossEnd){
          e.x = e.crossEnd;
          e.warpOut = e.warpMax = 220;
          e.warpX = e.x; e.warpY = e.y;
          if(e.uid) EV_LEFT[e.uid] = true;
          plogEvent(plogName(e)+' is through', 'bad');
          continue;
        }
        capitalFire(e);
        updateBeams(e);
        continue;
      }
      if(e.crossLeft){
        e.x -= e.crossLeft;
        const _ci = IMGS[e.img], _hw = _ci ? _ci.width*e.sc*0.5 : 200;
        // crossWarp: she jumps out with her bow near the left edge, slowing
        // as she goes into the vortex (the Sathanas in 78).
        if(e.crossWarp){
          if(e.warpOut>0){
            e.x += e.crossLeft*0.6;
            if(--e.warpOut<=0){ enemies.splice(i,1); }
            continue;
          }
          if(e.x - _hw < MW*0.04){
            e.warpMax = 220; e.warpOut = 220;
            e.warpX = e.x - _hw*0.6; e.warpY = e.y;
            if(e.uid) EV_LEFT[e.uid] = true;
            continue;
          }
        }
        if(e.x < WX0-_hw || (e.x < -_hw && !camSees(e.x, e.y, _hw))){
          if(e.uid) EV_LEFT[e.uid] = true;
          plogEvent(plogName(e)+' is through', 'bad');
          enemies.splice(i,1); continue;
        }
        if(e.x < WX1+40) capitalFire(e);
        updateBeams(e);
        continue;
      }
      // Failsafe only while the boss is still stuck off screen right.
      // This counter used to run all the time and zeroed the hull in the
      // middle of a fight: 1800 steps was 30 seconds at 60 Hz,
      // seconds, but only 18 at 100 Hz.
      if(e.x > WX1+20){
        e.stuckTimer = (e.stuckTimer||0) + 1;
        if(e.stuckTimer > 900) e.x = e.targetX;   // place it instead of destroying it
      } else e.stuckTimer = 0;

      // Approach. The step needs a floor, otherwise the boss only
      // approaches its station asymptotically and never arrives.
      if(e.x - e.targetX > 1.5){
        e.x = Math.max(e.targetX, e.x - Math.max(0.25, Math.min(1.5,(e.x-e.targetX)*0.04)));
      } else {
        e.x = e.targetX;
      }

      // Bosses had no reason to consult this before, since nothing gave
      // them a deadline. Losing their guns does.
      if(runFlee(e,i)) continue;
      if(e.hp<e.maxHp*.5&&e.phase===1){ e.phase=2; e.fireBoost=0.62; }
      // v211: a boss holds her station - no more drifting up and down
      e.vy = 0;
      e.y=Math.max(e.minY,Math.min(e.maxY,e.y));

      // Fire as soon as the boss is on screen. This call used to sit in the
      // else branch of the approach and was therefore never reached.
      if(e.x < WX1+40) capitalFire(e);}
    updateBeams(e);
    // Ramming no longer costs anything, in either direction. Hulls pass
    // through one another, weapons are the only thing that does damage.
  }
  // Cleanup: ships that have escaped the play field
  for(let ci=enemies.length-1;ci>=0;ci--){
    const ce=enemies[ci];
    if(ce.x < WX0-400*FIELD_K || ce.x > WX1+600*FIELD_K || ce.y < WY0-454*FIELD_K || ce.y > WY1+400*FIELD_K){
      enemies.splice(ci,1);
    }
  }

}

// ── HIT SPARK BENCH (F190, &m=95) ─────────────────────────────
// Two Shivan cruisers fire their guns and beams at our Orion (fireOnly),
// so every hit lands on a real hull. Beside that the bench itself, at a
// steady beat: a Hornet from the Orion at the Cain (trail and impact) and
// a blast between the ships, fighter, bomber, fighter, cruiser in turn.
// &hitfx=0 shows the same with the old look.
let FXD_N = 0;
function fxDemoTick(){
  if(typeof wave === 'undefined' || wave !== 95 || paused) return;
  const dd = byId('DD')[0], c1 = byId('C1')[0], c2 = byId('C2')[0];
  if(!dd || !c1 || dd.dead || c1.dead) return;
  // F191: the target starts at a third of her hull, her damage drawn on her
  // (dmgPreset), and stays there
  if(!dd._fxHurt && dd.maxHp && typeof MASKS3D !== 'undefined' && MASKS3D[dd.img]){ dd._fxHurt = true; dd.keepAlive = true; dd.hp = dd.maxHp*0.35; dd.dm = null; if(dmgEligible(dd)) dmgPreset(dd); }
  if(dd.maxHp && dd.hp < dd.maxHp*0.3) dd.hp = dd.maxHp*0.3;
  // F194: the second Orion burns up once, a few seconds in (&capfx=0: the old death)
  const dx = byId('DX')[0];
  if(dx && !dx.dead && dx.rollT == null && !dx.rolled && !dx._fxBurn && fc > 400){
    dx._fxBurn = true; dx.hp = 1; if(typeof startDeathRoll === 'function') startDeathRoll(dx);
  }
  if(fc % 150 === 0){
    const wp = secDef('hornet1'), a = Math.atan2(c1.y - dd.y, c1.x - dd.x);
    pBullets.push({x:dd.x, y:dd.y, vx:Math.cos(a)*wp.spd*TEMPO_K, vy:Math.sin(a)*wp.spd*TEMPO_K, w:12, h:4,
      sec:true, type:'missile', homing:true, life:600, maxSpd:wp.spd, turn:wp.turn || 0.1, f:wpnF(wp), wd:wp,
      target:c1, dmg:wp.dmg, wpn:wp.key, burst:false, ally:true});
  }
  if(fc % 180 === 90 && c2){
    const t = 0.35 + Math.random()*0.3, x = dd.x + (c2.x - dd.x)*t, y = dd.y + (c2.y - dd.y)*t;
    triggerExpl(x, y, ['fighter','bomber','cruiser','destroyer'][(FXD_N++) % 4], 'shivan', null);
  }
}
