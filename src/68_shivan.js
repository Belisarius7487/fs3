// ── A SHIVAN ON THE HULL (F259, M38) ──────────────────────────
// Silvio, 29.12.2026: "landeten Shivaner auf den Schiffen der verschiedenen
// Fluegelmaenner. Diese bekam man nur durch das Ausloesen des Nachbrenners
// wieder vom Schiff." As in str06: the live Shivan (shivanlive.pof of Silent
// Threat: Reborn) sits on the fighter and strikes its hull, and only the
// afterburner throws it off. The first blow falls one second after it has
// landed, the next every three: 12 %, 26 % and the rest. Shields do not help,
// it sits inside them. A pilot of ours lights her burner by herself after a
// moment; nobody is blown up by the script.
// Effect 'shivaner': the id of a wing (its first ship still there), or 'player'.
const SHV_KEY = 'shivanlive';
const SHV_LEN_M = 6.4;                 // drawn length; 2.5 m in the original, a speck on our field
const SHV_IN = 0.9;                    // s: it comes down onto the hull
const SHV_FIRST = 1, SHV_NEXT = 3;     // s to the first blow and between two
const SHV_BLOWS = [0.12, 0.26, 0.62];  // of the full hull: 12 %, 26 % and what is left
const SHV_AI_WAIT = [2.2, 4.6];        // s until a pilot of ours lights her burner
const SHV_AI_BURN = 1.4;               // s she burns for it
const SHV_SEAT_Z = -0.12;              // where on her back, in half lengths from the middle
let SHV = [];                          // {want, host, st:'wait'|'in'|'on'|'off', t, n, ...}
let SHV_WAVE = -1;

function shvSend(want){ SHV.push({want:String(want || 'player'), host:null, st:'wait', t:0, n:0, jab:0}); }
function shvHostOk(o){
  if(!o) return false;
  if(o === player) return GS === 'playing' && player.hp > 0 && !inJump();
  return !o.dead && o.hp > 0 && allies.indexOf(o) >= 0 && !(o.warp > 0) && !(o.warpOut > 0) && !o.launchFrom;
}
function shvFind(s){
  if(s.want === 'player') return shvHostOk(player) ? player : null;
  return byId(s.want).filter(shvHostOk)[0] || null;
}
function shvHint(on){
  if(on){ objMeta({kurz:'', zu:'', sub:'', soll:0, zaehl:'', col:'destroy'}); mlogSide('tipp', shvHintText()); }
  else for(const o of MLOG.objs) if(o.shv && o.st === 'open'){ o.st = 'done'; o.stT = fc; }
  if(on) for(const o of MLOG.objs) if(o.side === 'tipp' && o.st === 'open' && o.txt === shvHintText().toUpperCase()) o.shv = true;
}
function shvHintText(){ const k = typeof bindKey === 'function' ? bindKey('burner') : ''; return 'Afterburner' + (k ? ' (' + k + ')' : ''); }
function shvBurns(o){ return o === player ? AB.on : o._shvBurn > 0; }
function shvBlow(s){
  const o = s.host, d = o.maxHp*SHV_BLOWS[Math.min(s.n, SHV_BLOWS.length - 1)];
  s.n++; s.jab = 1;
  // where it claws at her: between its body and her middle, sparks away from her
  const cx = s.M ? s.M[12] : o.x, cy = s.M ? -s.M[13] : o.y - 12;
  hullHit((cx + o.x)/2, (cy + o.y)/2, Math.atan2(o.y - cy, o.x - cx));
  if(o === player){
    plogSrc('Shivan on the hull');
    player.hp -= d;                    // the sound of hull damage comes with it (12_audio.js)
    if(player.hp <= 0) playerDie();
  } else { sndPlay('hit_player', o.x); o.hp -= d; }
}
function shvOff(s){
  const o = s.host, h = o.head || 0, vx = o === player ? (o.mvx || 0) : (o.vx || 0), vy = o === player ? (o.mvy || 0) : (o.vy || 0);
  s.st = 'off'; s.t = 0; s.x = o.x; s.y = o.y; s.z = 0;
  // it keeps some of her way and falls behind, a little up and towards the eye
  const v = abStep(26*abScale());
  s.vx = vx*0.25 - Math.cos(h)*v; s.vy = vy*0.25 - Math.sin(h)*v - v*0.35; s.vz = v*0.25;
  s.ax = [0.8, 0.35*(Math.random() < 0.5 ? -1 : 1), 0.48]; s.w = 5.5 + Math.random()*2; s.a = 0;
  s.A0 = s.M ? f3dM3(s.M) : null;
  if(s.M){ s.x = s.M[12]; s.y = -s.M[13]; s.z = s.M[14]; }
  if(o === player) shvHint(false);
  s.host = null;
}
function shvTick(){
  if(SHV_WAVE !== wave){ SHV_WAVE = wave; SHV = []; }
  for(let i = SHV.length - 1; i >= 0; i--){
    const s = SHV[i];
    if(s.st === 'off'){
      s.t++; s.x += s.vx; s.y += s.vy; s.z += s.vz; s.a += s.w/TICK_HZ;
      if(s.t > 9*TICK_HZ || (s.t > TICK_HZ && !camSees(s.x, s.y, 80))) SHV.splice(i, 1);
      continue;
    }
    if(s.st === 'wait'){
      const o = waveOver ? null : shvFind(s);
      if(!o) continue;
      if(SHV.some(function(q){ return q.host === o; })) continue;
      s.host = o; s.st = 'in'; s.t = 0; o._shv = s; s.deaths = STATS.livesLost;
      s.rel = Math.round((SHV_AI_WAIT[0] + Math.random()*(SHV_AI_WAIT[1] - SHV_AI_WAIT[0]))*TICK_HZ);
      if(o === player) shvHint(true);
      continue;
    }
    const o = s.host;
    if(!shvHostOk(o) || waveOver || (o === player && STATS.livesLost !== s.deaths)){   // she is gone, and it with her
      if(o === player) shvHint(false);
      SHV.splice(i, 1); continue;
    }
    s.t++; s.jab *= 0.93;
    if(s.st === 'in'){ if(s.t >= SHV_IN*TICK_HZ){ s.st = 'on'; s.t = 0; } continue; }
    if(o !== player && s.t >= s.rel) o._shvBurn = Math.round(SHV_AI_BURN*TICK_HZ);
    if(o !== player && s.t >= s.rel && !abRec(o)){ shvOff(s); continue; }   // a hull without a burner shakes it off
    if(shvBurns(o)){ shvOff(s); continue; }
    if(s.t >= (SHV_FIRST + s.n*SHV_NEXT)*TICK_HZ) shvBlow(s);
  }
}

// ── picture ──
function shvModel(){ return SHV.length && typeof document !== 'undefined' ? f3dReadyLevel(SHV_KEY) : null; }
// the top of her hull over the seat, in her model's own units, once per model
function shvSeat(L){
  if(L._shvSeat) return L._shvSeat;
  const I = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  let y = null, z = SHV_SEAT_Z;
  for(const q of [SHV_SEAT_Z, 0, 0.12, -0.25]){
    const h = f3dRayHitsLocal(L, I, [0.004, 3, q], [0.004, -3, q], 1);
    if(h){ y = h.near[1]; z = q; break; }
  }
  const sz = L.head.size;
  return L._shvSeat = [0, y == null ? sz[1]/2/L.head.ext : y, z];
}
function shvMul(A, B){                 // 4x4, column-major
  const o = new Float32Array(16);
  for(let c = 0; c < 4; c++) for(let r = 0; r < 4; r++){ let v = 0; for(let k = 0; k < 4; k++) v += A[k*4+r]*B[c*4+k]; o[c*4+r] = v; }
  return o;
}
// The Shivan on this ship as an item for f3dRender, right after hers and in
// her depth: it leans, rolls and banks with her. M0: her matrix.
function shvItem(o, L, M0, a){
  const s = SHV.length && SHV.find(function(q){ return q.host === o && (q.st === 'in' || q.st === 'on'); });
  if(!s) return null;
  const S = shvModel(); if(!S) return null;
  const seat = shvSeat(L), mPer = 1/L.head.ext;              // her units per metre
  const k = SHV_LEN_M*mPer/(S.head.size[2]/S.head.ext);      // its units in hers
  const foot = 0.5*S.head.size[1]/S.head.ext*k*0.86;
  const now = f3dNow()/1000, f = s.st === 'in' ? 1 - Math.min(1, s.t/(SHV_IN*TICK_HZ)) : 0, e = f*f;
  const pitch = 0.10*Math.sin(now*5.1) + 0.55*s.jab - 2.6*e, yaw = 0.16*Math.sin(now*3.3) + 3.5*e;
  const R = f3dMulA(f3dAxisRot([0,1,0], yaw), f3dAxisRot([1,0,0], pitch));
  const T = [R[0]*k, R[1]*k, R[2]*k, 0, R[3]*k, R[4]*k, R[5]*k, 0, R[6]*k, R[7]*k, R[8]*k, 0,
             seat[0], seat[1] + foot + 2.6*e, seat[2] + 1.8*e, 1];
  s.M = shvMul(M0, T);
  return {e: null, L: S, M: s.M, a: a, clip: null, keepZ: true, host: o};
}
// The ones thrown off, tumbling away.
function shvDrawFree(){
  const S = shvModel(); if(!S) return;
  for(const s of SHV){
    if(s.st !== 'off' || !s.A0 || !camSees(s.x, s.y, 80)) continue;
    const A = f3dMulA(f3dAxisRot(f3dNorm(s.ax), s.a), s.A0);
    try{ f3dRender([{e: null, L: S, a: 1, clip: null, at: {x: s.x, y: s.y, r: 60},
      M: new Float32Array([A[0], A[1], A[2], 0, A[3], A[4], A[5], 0, A[6], A[7], A[8], 0, s.x, -s.y, s.z, 1])}]); }
    catch(er){ F3D.err = String(er && er.message || er); }
  }
}
