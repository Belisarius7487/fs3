// ── AFTERBURNER AND COUNTERMEASURES (F240) ────────────────────
// Tried on the bench &m=87 first, in every mission since v624 (Silvio,
// 24.12.2026: "so kann es erstmal eingebaut werden"). Values: ships.tbl through the data sheet (ab: top speed in m/s,
// tank, burn and recovery a second; cm: decoys aboard).
// Missile speed: stays as it was. v618 had the data sheet's speed on a switch;
// Silvio, 24.12.2026: with it there is no time to react, "Egal ob fuer
// Nachbrenner oder Decoys".
const AB_MIN_FUEL = 10;          // FSO: least fuel to light it
const DEC_WAIT = 0.5;             // s between two decoys ($Fire Wait)
const DEC_LIFE = [1, 2];          // s ($Lifetime Min / Max)
const DEC_BACK = 30;              // m/s, thrown backward ($Velocity)
const DEC_RAD = 300;              // m, FSO MAX_CMEASURE_TRACK_DIST
const DEC_CHANCE = {heat:1/3, aspect:1/2};   // FSO: 1 / default seeker strength
const DEC_AI_P = 0.5;             // a computer pilot answers every second missile
const AB_AI_CONE = 0.72;         // rad: the target ahead (FSO: dot over 0.75)
const AB_EDGE = 80;              // m: no burn along or into the edge of the field
const AB_AI_START = 0.35;        // share of the tank she waits for
let AB = {on:false, btn:false, fuel:0, tank:0, cm:0, cmMax:0, cmT:0, key:'', warnT:0, fail:false};
let DECOYS = [];

function abcmOn(){
  return GS === 'playing';
}
function abRec(o){ const r = sheetOf(o === player ? player.ship : o.img); return r && r.ab ? r.ab : null; }
function abStep(v){ return v*SHEET_UPM/TICK_HZ; }                 // sheet m/s -> units a step
function abScale(){ return SHEETS[sheetStrand()].f.tempo_spiel_m_s_je_original_m_s; }
function abRefill(){
  const r = sheetOf(player.ship), a = r && r.ab;
  AB.on = false; AB.tank = AB.fuel = a ? a[1] : 0;
  AB.cm = AB.cmMax = (r && r.cm) || 0; AB.cmT = 0;
}

// ── the player ──
function abTick(){
  if(!abcmOn()){ if(AB.key){ AB.on = false; AB.key = ''; DECOYS = []; abSound(); } return; }
  const key = wave + '|' + player.ship;
  if(AB.key !== key){ AB.key = key; DECOYS = []; abRefill(); }
  const def = SCRIPT_WAVES[wave];
  // the bench names the missile a wing carries, so all three kinds are seen
  if(def && def.arms) for(const e of enemies) if(e.uid && def.arms[e.uid] && e._armT !== def.arms[e.uid]){
    const lo = aiLoadout(e); if(lo){ e._lo = Object.assign({}, lo, {s:def.arms[e.uid]}); e._armT = def.arms[e.uid]; } }
  const a = abRec(player), held = (bindHeld('burner') || AB.btn) && !inJump();
  if(!held) AB.fail = false;
  const was = AB.on;
  if(!a || !held || AB.fuel <= 0) AB.on = false;
  else if(!AB.on && !AB.fail && AB.fuel >= AB_MIN_FUEL) AB.on = true;
  if(held && !AB.on && !AB.fail){ AB.fail = true; sndStart('aburn_fail', player.x, 1, false, 'aburn_on', player.y); }
  if(AB.on && !was) sndStart('aburn_on', player.x, 1, false, 'aburn_on', player.y);
  if(a){
    if(AB.on) AB.fuel = Math.max(0, AB.fuel - a[2]/TICK_HZ);
    else AB.fuel = Math.min(a[1], AB.fuel + a[3]/TICK_HZ);
  }
  if(AB.cmT > 0) AB.cmT--;
  if(AB.warnT > 0) AB.warnT--;
  abSound();
  mslTick();
}
// Her top speed now, units a step.
function playerTop(){ const a = AB.on ? abRec(player) : null; return a ? abStep(a[0]) : (player.spd || 3); }
let abLoop = null;
function abSound(){
  if(AB.on && !abLoop) abLoop = sndStart('aburn_loop', player.x, 1, true, 'aburn_loop', player.y);
  else if(!AB.on && abLoop){ sndStop(abLoop); abLoop = null; }
}
// Does she burn? (flame, 50_combat.js and 59_field3d.js)
function abBurns(e){ return !!e && ((e === player || e.player) ? AB.on : !!e._abOn); }

// ── decoys ──
function cmPlayer(){
  if(!abcmOn() || inJump() || AB.cmT > 0) return;
  AB.cmT = Math.round(DEC_WAIT*TICK_HZ);
  if(AB.cm <= 0){ sndPlay('sec_empty', player.x); return; }
  AB.cm--; cmDrop(player, 'us');
}
function cmDrop(o, side){
  const h = o.head || 0, a = h + Math.PI + (Math.random() - 0.5)*0.8, v = abStep(DEC_BACK*abScale());
  const img = IMGS[o === player ? player.ship : o.img], r = img ? img.width*(o === player ? playerSc() : o.sc)*0.5 : 20;
  const mx = o === player ? (o.mvx || 0) : (o.vx || 0), my = o === player ? (o.mvy || 0) : (o.vy || 0);
  DECOYS.push({x:o.x - Math.cos(h)*r, y:o.y - Math.sin(h)*r, vx:mx + Math.cos(a)*v, vy:my + Math.sin(a)*v,
    side:side, kind:'bomb', life:Math.round((DEC_LIFE[0] + Math.random()*(DEC_LIFE[1] - DEC_LIFE[0]))*TICK_HZ), dead:false});
  sndStart('cm_launch', o.x, 1, false, 'cm_launch', o.y);
}
// kind 'bomb' above: tgtDrawn() then takes its plain place, it has no hull.

function mslHoming(b){ return b.hom || b.homing; }
function mslKind(b){ const w = secDef(b.wpn); return w && w.homing === 'heat' ? 'heat' : 'aspect'; }
function mslIsBomb(b){ return b.kind === 'bomb' || b.type === 'bomb'; }
function mslAngle(b, o){
  let d = Math.atan2(o.y - b.y, o.x - b.x) - Math.atan2(b.vy, b.vx);
  while(d > Math.PI) d -= Math.PI*2; while(d < -Math.PI) d += Math.PI*2;
  return Math.abs(d);
}
// How far off her nose a missile lies, 0..PI.
function mslAngleFrom(e, b){
  let q = Math.atan2(b.y - e.y, b.x - e.x) - (e.head || 0);
  while(q > Math.PI) q -= Math.PI*2; while(q < -Math.PI) q += Math.PI*2;
  return Math.abs(q);
}
function mslTick(){
  for(let i = DECOYS.length - 1; i >= 0; i--){
    const c = DECOYS[i];
    c.x += c.vx; c.y += c.vy; c.vx *= 0.985; c.vy *= 0.985;
    if(--c.life <= 0 || c.dead){ c.dead = true; DECOYS.splice(i, 1); }
  }
  const R = DEC_RAD*abScale()*SHEET_UPM;
  for(let pass = 0; pass < 2; pass++){
    const foe = pass === 0, list = foe ? eBullets : pBullets, against = foe ? 'us' : 'them';
    for(const b of list){
      if(foe ? !b.kind : !b.sec) continue;
      if(mslIsBomb(b)) continue;
      if(!mslHoming(b)) continue;
      if(b.dec && b.dec.dead){ b.dec = null; b.lost = mslKind(b) === 'aspect'; }
      if(b.dec){
        if(Math.hypot(b.dec.x - b.x, b.dec.y - b.y) < Math.max(30, Math.hypot(b.vx, b.vy)*1.5)){
          b.dec.dead = true; b.life = 1; if(!foe) spawnFireball(b.x, b.y, 12, 16);
        }
        continue;
      }
      if(b.lost) continue;
      // one throw for every decoy that comes near her
      for(const c of DECOYS){
        if(c.dead || c.side !== against || (b.cmSeen && b.cmSeen.indexOf(c) >= 0)) continue;
        if(Math.hypot(c.x - b.x, c.y - b.y) > R || mslAngle(b, c) > Math.PI/2) continue;
        (b.cmSeen = b.cmSeen || []).push(c);
        if(Math.random() < DEC_CHANCE[mslKind(b)]){ b.dec = c; b.tn = null; break; }
      }
      if(b.dec || !b.tn || b.tn.dead) continue;
      // she comes at somebody: warn the player, let a computer pilot answer
      const d = Math.hypot(b.tn.x - b.x, b.tn.y - b.y), t = d/(Math.hypot(b.vx, b.vy) || 1);
      if(b.tn === player){
        if(!b.warned && mslAngle(b, player) < Math.PI/2){
          b.warned = true;
          if(AB.warnT <= 0){ AB.warnT = Math.round(0.4*TICK_HZ); sndStart('msl_warn', player.x, 1, false, 'msl_warn', player.y); }
        }
      } else if(t < 2*TICK_HZ && ordSmall(b.tn)){
        // the nearest one counts: a new step starts the comparison afresh
        if(b.tn._mslT !== fc || t < b.tn._mslN){ b.tn._mslB = b; b.tn._mslN = t; }
        b.tn._mslT = fc;
        if(!b.cmAsk){ b.cmAsk = true; if(Math.random() < DEC_AI_P) b.tn._cmWant = true; }
      }
    }
  }
  for(const l of [enemies, allies]) for(const o of l){
    if(!o._cmWant) continue;
    if(o.dead || o.warp > 0 || o.warpOut > 0){ o._cmWant = false; continue; }
    if(o._cm == null){ const r = sheetOf(o.img); o._cm = (r && r.cm) || 0; }
    if(o._cmT != null && fc - o._cmT < DEC_WAIT*TICK_HZ) continue;
    o._cmWant = false;
    if(o._cm > 0){ o._cm--; o._cmT = fc; cmDrop(o, l === enemies ? 'them' : 'us'); }
  }
}
// The aim of a hostile round. to: whom the old rule picked, null for none.
// undefined: the old rule stands. null: she flies straight on.
function mslGuide(b, to){
  if(!abcmOn() || mslIsBomb(b)) return undefined;
  if(b.dec && !b.dec.dead) return b.dec;
  if(b.lost) return null;
  b.tn = to || null;
  return undefined;
}

// ── computer pilots ──
// The missile she runs from (F240, v622): the one that reaches her first, while
// it is within two seconds. Bombers too (Silvio, 24.12.2026); only a ship on a
// ramming course keeps to it.
function abThreat(e){
  if(!abcmOn() || e._mslT == null || fc - e._mslT >= 20 || !e._mslB) return null;
  if(ramsOnContact(e)) return null;
  return e._mslB;
}
// The ship of ours she has orders to guard, and whether she is too far off.
function abWard(e){ const g = e._guard; return e.bef && e.bef.t === 'guard' && g && g !== player && !g.dead ? g : null; }
function abStray(e, g){ return Math.hypot(e.x - g.x, e.y - g.y) > GUARD_STAY_R*fireRange(); }
// Which way: away from it, on the side her nose is on already. Measured before
// this, a third of these burns went straight into the missile.
function abFlee(e, b){
  const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy) || 1, h = e.head || 0;
  let s = (Math.cos(h)*-dy + Math.sin(h)*dx) >= 0 ? 1 : -1, k = 0.8, q = 0.6;
  // too far from the ship she guards: aside, on that ship's side (M24)
  const g = abWard(e);
  if(g && abStray(e, g)){ s = ((g.x - e.x)*-dy + (g.y - e.y)*dx) >= 0 ? 1 : -1; k = 0.3; q = 0.95; }
  let x = dx/d*k - dy/d*s*q, y = dy/d*k + dx/d*s*q;
  // with the edge ahead she runs along it and back in, not into it
  const a = abRec(e), run = (a ? abStep(a[0]) : e.spd)*TICK_HZ*1.6;
  if(e.x + x*run < WX0 && x < 0.5) x = 0.5; else if(e.x + x*run > WX1 && x > -0.5) x = -0.5;
  if(e.y + y*run < WY0 && y < 0.5) y = 0.5; else if(e.y + y*run > WY1 && y > -0.5) y = -0.5;
  return {x:x, y:y};
}
const KAMI_BURN_M = 400;               // metres of the original, on the scale of the mission's map
function kamiSprint(e, t){
  if(!t || t === e || t.dead || t.pseudo) return false;
  return Math.hypot(t.x - e.x, t.y - e.y) - ordHalfLen(t) < KAMI_BURN_M*MAP_K*SHEET_UPM;
}
// Factor on the speed of a small craft in flySmall. She lights it only to
// get away from a missile or to get her target into the reach of her guns
// (Silvio, 24.12.2026, as in FreeSpace: "um schneller an ihr Ziel zu kommen,
// bspw. um in Waffenreichweite zu kommen"; ai_chase and ai_big_chase burn while
// the target is ahead and out of weapon range). Fighters and bombers alike.
// The reach is fireRange(), the one they really open fire at. Never near the
// edge of the field.
function abAi(e, d, off, t){
  if(!abcmOn()) return 1;
  const a = abRec(e);
  if(!a || !e._sheet || !(e._sheet.v > 0)) return 1;
  if(e._ab == null) e._ab = a[1];
  const v = abStep(a[0]), h = e.head || 0, run = v*TICK_HZ*1.2;
  const px = e.x + Math.cos(h)*run, py = e.y + Math.sin(h)*run;
  let edge = px < WX0 || px > WX1 || py < WY0 || py > WY1;
  // hard by the edge only with the nose well inward
  const m = AB_EDGE*SHEET_UPM, cx = Math.cos(h), cy = Math.sin(h);
  if((e.x < WX0 + m && cx < 0.4) || (e.x > WX1 - m && cx > -0.4) ||
     (e.y < WY0 + m && cy < 0.4) || (e.y > WY1 - m && cy > -0.4)) edge = true;
  e._abEdge = edge;                    // she sheds the extra speed at once there
  const ms = abThreat(e), chased = !!ms && mslAngleFrom(e, ms) > Math.PI/3;   // never into it
  // On guard she burns back to her ship, never farther away from it (M24).
  const g = abWard(e), back = !!g && abStray(e, g);
  const homeward = !back || Math.cos(h)*(g.x - e.x) + Math.sin(h)*(g.y - e.y) > 0;
  // F246: a kamikaze saves it for the last stretch, as in the original (aibig.cpp:
  // full speed, burner under 400 m) - lit at 700 m they struck two seconds after
  // their arrival and nobody could stop them (F117).
  const far = e.kami ? kamiSprint(e, t) : !!t && t !== e && !t.dead && (!t.pseudo || back) && homeward && d > fireRange() && Math.abs(off) < 0.5 && mslAngleFrom(e, t) < AB_AI_CONE;
  const want = !edge && (chased || (far && !ms)) && (typeof subOK !== 'function' || !e.subs || subOK(e, 'engines'));
  if(!want || e._ab <= 0) e._abOn = false;
  else if(!e._abOn && e._ab >= a[1]*AB_AI_START) e._abOn = true;
  if(e._abOn) e._ab = Math.max(0, e._ab - a[2]/TICK_HZ);
  else e._ab = Math.min(a[1], e._ab + a[3]/TICK_HZ);
  return e._abOn ? a[0]/e._sheet.v : 1;
}

// ── picture ──
function cmDraw(){
  if(!DECOYS.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for(const c of DECOYS){
    if(!camSees(c.x, c.y, 60)) continue;
    const f = 0.65 + 0.35*Math.sin(fc*0.9 + c.x), r = 20*f*Math.min(1, c.life/25);
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(1, r));
    g.addColorStop(0, 'rgba(255,255,235,1)'); g.addColorStop(0.3, 'rgba(255,214,120,0.8)'); g.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(1, r), 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
// The free place in the bar (F234): the tank above, the decoys below. Both
// can be pressed (touch): the tank is held, the decoys are a tap.
function abBar(x, h, lab){
  window._abRect = window._cmRect = null;
  if(!abcmOn()) return;
  const a = abRec(player), w = 35, half = (h/2)|0;
  lab('BURNER', x, 7);
  ctx.fillStyle = TH('edgeDark'); ctx.fillRect(x, 12, w, 5);
  const k = a ? AB.fuel/a[1] : 0;
  ctx.fillStyle = !a ? TH('textDim') : (AB.on ? '#ffe9a0' : (AB.fuel < AB_MIN_FUEL ? '#ff5a44' : '#ff9a3a'));
  ctx.fillRect(x, 12, (w*k)|0, 5);
  thBevel(x, 12, w, 5);
  lab('DECOY', x, half + 9);
  ctx.fillStyle = AB.cm > 0 ? TH('textBright') : '#ff5a44'; ctx.font = thValue(9, true); ctx.textAlign = 'right';
  ctx.fillText(String(AB.cm), x + w + 2, half + 9); ctx.textAlign = 'left';
  window._abRect = {x:x - 3, y:0, w:w + 6, h:half};
  window._cmRect = {x:x - 3, y:half, w:w + 6, h:h - half};
}
function abBarPress(p){
  const hit = function(r){ return r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; };
  if(hit(window._abRect)){ AB.btn = true; return true; }
  if(hit(window._cmRect)){ cmPlayer(); return true; }
  return false;
}
