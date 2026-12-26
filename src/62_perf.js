// ── LAG LOG (v214, Silvio) ──────────────────────────────────────
// Short, noticeable hitches at no fixed moment. The practice log now keeps
// what happened when: models and textures being loaded, ships warping in
// and out, explosions, damage pictures being built, new glow sprites - and
// every frame that took far too long, with what happened in the second
// before it. Shown in the practice log text (plogText) under "lags".
const PERF_LAG_MS = 50;           // a frame longer than this counts as a lag
const PERF_LOOK_MS = 1000;        // what happened this long before it is listed with it
const PERF_SLOW_MS = 25;          // a frame longer than this is counted with the rate (v642)
const PERF_START_S = 10;          // the first seconds one by one
const PERF_RATE_S = 5;            // the frame rate is noted for so many seconds each
const PERF_EV_MAX = 300;          // recent events kept
let PERF_EV = [];
let PERF_PREV = null;             // update and draw times of the frame before
function perfNow(){ return (typeof performance !== 'undefined') ? performance.now() : Date.now(); }
// never lets an error out: it is called from the loaders, and a throw
// there left a model "loading" for good (the field test caught it)
function perfNote(txt){
  try{
    PERF_EV.push({ms: perfNow(), t: (typeof PL !== 'undefined' && PL) ? PL.t : 0, txt: txt});
    if(PERF_EV.length > PERF_EV_MAX) PERF_EV.splice(0, PERF_EV.length - PERF_EV_MAX);
  }catch(e){}
}
// Called once per frame by the main loop: the frame's length and how much
// of it went to the steps (update) and to drawing.
function perfFrame(dt, updMs, drawMs, steps){
  // F104 (v308): dt is the distance to the frame BEFORE this one, so what
  // made it long is that frame's update and draw, not this one's. Listed
  // with this frame's times a costly frame of the game read as "elsewhere".
  const pv = PERF_PREV; PERF_PREV = {upd: updMs, draw: drawMs};
  if(pv){ updMs = pv.upd; drawMs = pv.draw; }
  if(typeof GS !== 'undefined' && GS !== 'playing') return;
  if(typeof paused !== 'undefined' && paused) return;
  // v639: the frame rate of the whole mission, 5 s to a value - the list below
  // ends after 40 frames and says nothing about 30 frames a second
  if(dt > 0 && typeof PL !== 'undefined' && PL && PL.t >= 0){
    const k = Math.floor(PL.t/(TICK_HZ*PERF_RATE_S)), q = PL.rate = PL.rate || [];
    const v = q[k] = q[k] || [0, 0, 0, 0, 0]; v[0]++; v[1] += dt; if(dt > PERF_SLOW_MS) v[2]++;
    v[3] += updMs || 0; v[4] += drawMs || 0;
    // v647: the start second by second, that is where Firefox still stuttered
    const t1 = Math.floor(PL.t/TICK_HZ);
    if(t1 < PERF_START_S){ const z = PL.start = PL.start || []; z[t1] = (z[t1] || 0) + (dt > PERF_SLOW_MS ? 1 : 0); }
  }
  messTick(dt);
  if(!(dt > PERF_LAG_MS)) return;
  const now = perfNow();
  const recent = PERF_EV.filter(function(e){ return now - e.ms <= PERF_LOOK_MS + dt; })
                        .map(function(e){ return e.txt; });
  // the same kind of event many times: counted, not listed one by one
  const cnt = {};
  for(const r of recent) cnt[r] = (cnt[r] || 0) + 1;
  const what = Object.keys(cnt).map(function(k){ return cnt[k] > 1 ? k + ' x' + cnt[k] : k; });
  const rec = {t: (typeof PL !== 'undefined' && PL) ? PL.t : 0, ms: Math.round(dt), upd: Math.round(updMs),
               draw: Math.round(drawMs), steps: steps, what: what,
               parts: (typeof PARTS !== 'undefined') ? PARTS.length : 0,
               bolts: ((typeof pBullets !== 'undefined') ? pBullets.length : 0) + ((typeof eBullets !== 'undefined') ? eBullets.length : 0)};
  if(typeof PL !== 'undefined' && PL){ (PL.lags = PL.lags || []).push(rec); if(PL.lags.length > 200) PL.lags.shift(); }
}
// Once per step: ships starting to warp in or out (no hook needed in the
// many places that start a warp).
function perfTick(){
  const scan = function(list){
    for(const e of list){
      if(!e || e.small) continue;
      if(e.warp > 0 && !e._pwI){ e._pwI = true; perfNote('warp in ' + (e.img || e.type)); }
      if(e.warpOut > 0 && !e._pwO){ e._pwO = true; perfNote('warp out ' + (e.img || e.type)); }
    }
  };
  if(typeof enemies !== 'undefined') scan(enemies);
  if(typeof allies !== 'undefined') scan(allies);
}
// ── MEASURING RUN (v643, &mess=1) ───────────────────────────────
// Nightblue Knightmare (Firefox, GTX 970): 27 to 40 frames a second while the
// fight lasts, the time spent outside the game's code. What takes it only shows
// on his machine: the mission leaves out one part after the other, a few
// seconds each and in turn, and the log lists the frame rate of every part.
// Ships or effects vanish for those moments, that is what it is for.
//   all: as always. nocopy: the 3D ships are drawn but not put into the
//   picture. no3d: not drawn at all.
//   nobeam: no planet beam. nofx: no particles, shots, explosions.
// v645: gl - the collected effects (65_fxgl.js), looks the same. In his v641
// log the rate held at 57 to 60 while they were on and fell when a spark had
// switched them off; since v642 they are off in Firefox and it began at 41.
// It stands beside 'all', so the two are measured in the same fight.
const MESS_ON = (typeof urlNum === 'function') ? urlNum('mess', 0, 0, 1) : 0;
// v648 (Knightmare, v647: 22 frames a second from the first second to the last,
// in an empty scene too): gl, nocopy and nobeam have had their answer and gave
// way to two others.
//   empty: nothing but black, the game goes on underneath. As slow as 'all'
//   means the browser or the machine is slow, not the picture.
//   oldpics: pictures handed over as before v646.
// v649: his answer - empty held 60, so browser and machine are fine, oldpics
// had half the rate of 'all', the sharpness made no difference, the 3D ships
// took 10 to 15 frames. What is asked now:
//   oldgl: the ships' parts handed to the card as before v649 (f3dPartBind).
//   nocopy again: with the pictures out of the way it can show.
//   nohud: without the bar at the top.
const MESS_MODES = ['all', 'oldgl', 'no3d', 'nocopy', 'nofx', 'nohud'];
const MESS_S = 3;                 // seconds each
const MESS_SKIP = 0.6;            // the first moment of a part does not count
let MESS = 'all';
// What the game runs on, for the log: a graphics card's name shows when the
// browser paints without one, the fixed sum shows a slowed down processor.
let MACHINE = null;
function machineLine(){
  if(MACHINE) return MACHINE;
  let card = '?', ms = 0;
  try{
    const gl = F3D.gl, x = gl && gl.getExtension('WEBGL_debug_renderer_info');
    if(gl) card = String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER)).slice(0, 90);
  }catch(e){}
  for(let n = 0; n < 3; n++){                        // the best of three: the first is not compiled yet
    const t0 = perfNow(); let a = 1;
    for(let i = 0; i < 2000000; i++) a = (a*16807) % 2147483647;
    const t = perfNow() - t0; if(a > 0 && (!n || t < ms)) ms = t;
  }
  return (MACHINE = 'card ' + card + ', test sum ' + ms.toFixed(1) + ' ms, ' +
    ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || '?') + ' cores');
}
function messTick(dt){
  if(!MESS_ON || typeof PL === 'undefined' || !PL || !(PL.t >= 0)) return;
  const s = PL.t/TICK_HZ, m = MESS_MODES[Math.floor(s/MESS_S) % MESS_MODES.length];
  if(m !== MESS){ MESS = m; return; }
  if(s % MESS_S < MESS_SKIP || !(dt > 0)) return;
  const q = PL.mess = PL.mess || {}, v = q[m] = q[m] || [], k = Math.floor(s/MESS_S/MESS_MODES.length);
  const w = v[k] = v[k] || [0, 0]; w[0]++; w[1] += dt;
}
// The lines for one wave of the practice log.
function perfLines(r){
  const L = [];
  const lags = r.lags || [];
  if(typeof CVS !== 'undefined' && CVS.width) L.push('  picture ' + CVS.width + 'x' + CVS.height + ', ' + ((typeof navigator !== 'undefined' && /(Firefox|Chrome|Safari)\/\d+/.exec(navigator.userAgent)) || ['?'])[0]);
  if(typeof CVS !== 'undefined' && CVS.width) L.push('  ' + machineLine());
  if(r.mess) for(const m of MESS_MODES) if(r.mess[m]) L.push('  measured ' + m + ': ' +
    Array.from(r.mess[m], function(v){ return v && v[1] > 0 ? Math.round(v[0]*1000/v[1]) : '-'; }).join(' ') + ' frames per second');
  if(r.rate && r.rate.length) L.push('  frames per second, every ' + PERF_RATE_S + ' s: ' +
    Array.from(r.rate, function(v){ return v && v[1] > 0 ? Math.round(v[0]*1000/v[1]) : '-'; }).join(' '));
  if(r.rate && r.rate.length) L.push('  frames over ' + PERF_SLOW_MS + ' ms in the same spans: ' +
    Array.from(r.rate, function(v){ return v ? v[2] : '-'; }).join(' '));
  if(r.start) L.push('  of those in the first ' + PERF_START_S + ' s, second by second: ' + Array.from(r.start, function(v){ return v || 0; }).join(' '));
  // v645: the game's own work per frame, to tell a busy machine from a costly picture
  if(r.rate && r.rate.length) L.push('  update/draw in ms per frame, same spans: ' +
    Array.from(r.rate, function(v){ return v && v[0] ? (v[3]/v[0]).toFixed(1) + '/' + (v[4]/v[0]).toFixed(1) : '-'; }).join(' '));
  if(r.mess && r.mess.gl) L.push('  collected effects ' + (typeof FXB !== 'undefined' && FXB.ok ? 'worked, ' + FXB.flushes + ' pictures' : 'did not work'));
  if(r.fresh) L.push('  new canvas: ' + r.fresh.join(', '));
  L.push('  lags (frames over ' + PERF_LAG_MS + ' ms): ' + lags.length +
         (lags.length ? ', longest ' + Math.max.apply(null, lags.map(function(x){ return x.ms; })) + ' ms' : ''));
  for(const g of lags.slice(0, 40)){
    // elsewhere: time the game's own code did not use - the browser,
    // garbage collection, the graphics card (texture uploads)
    L.push('    ' + plogTime(g.t) + '  ' + g.ms + ' ms (update ' + g.upd + ' / draw ' + g.draw + ' / elsewhere ' + Math.max(0, g.ms - g.upd - g.draw) + ', ' + g.steps + ' steps, ' +
           g.parts + ' particles, ' + g.bolts + ' rounds)' + (g.what.length ? '  after: ' + g.what.join('; ') : '  after: nothing logged'));
  }
  if(lags.length > 40) L.push('    ... ' + (lags.length - 40) + ' more');
  return L;
}
