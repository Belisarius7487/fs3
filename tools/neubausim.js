// Play-through of a rebuilt mission in the headless game (GRUNDREGELN 10):
// the player stands in his corner and shoots down one enemy small craft every
// K seconds (a strong player), the wingmen fight by their orders. Prints the
// timeline (ships per id when it changes), the idle gaps over 5 seconds, the
// end time and the result of every button.
//   node tools/neubausim.js <logic.html> <mission> [killEvery=3] [maxSeconds=400] [mode]
// Every run also watches how the ships move (WATCH: rolls, jumps, snaps,
// stuck, off the field, capital ships touching at their start).
// env SCAN=n: the player also finishes one scan every n seconds
// env ROCKS=n: the player also shoots the rock nearest to a protected ship every n seconds
// mode 'idle': the player shoots nothing (does the mission survive an idle player?)
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const [logic, mission, kArg, maxArg, mode] = process.argv.slice(2);
const K = Number(kArg || 3), MAXS = Number(maxArg || 400);
let html = fs.readFileSync(logic, 'utf8');
const rd = f => JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')));
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst MOUNTS=' + rd('hlp_mounts_final.json') + ';\n');
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst OUTLINES=' + rd('hlp_outlines.json') + ';\n');
const tmp = path.join(os.tmpdir(), 'neubausim_' + process.pid + '.html');
fs.writeFileSync(tmp, html);
const fsrc = fs.readFileSync(path.join(__dirname, '..', 'fieldsim.js'), 'utf8');
const HELPERS = fsrc.slice(fsrc.indexOf('const HELPERS = `') + 17, fsrc.indexOf('};`;', fsrc.indexOf('const HELPERS')) + 2);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto('file://' + tmp + '?m=' + mission + (process.env.BAL ? '&bal=' + process.env.BAL : ''));
  await page.waitForTimeout(300);
  await page.evaluate(HELPERS + '\nFS.fakeImages(); launchGame();');
  await page.waitForTimeout(200);
  const out = await page.evaluate(({SCANS, ROCKS, K, MAXS, idle, spare, TYPESON, TRACK, PROV_EVERY, DIST, PAT, PROV, GLUE, PROBE}) => {
    const log = []; let last = '', idleRun = 0, idleMax = 0, idleAt = 0, endT = -1;
    const snap = () => {
      const c = {};
      for(const e of enemies){ if(e.scenery || e.type === 'asteroid' || e.type === 'container') continue; const k = (e.uid || e.type) + (e.warp > 0 ? '~' : ''); c[k] = (c[k] || 0) + 1; }
      const a = {};
      for(const e of allies){ const k = (e.uid || e.type); a[k] = (a[k] || 0) + 1; if(e.maxHp && (e.type === 'ally' || e.type === 'protect')) a[k + '%'] = Math.round(100*e.hp/e.maxHp/10)*10; }
      return {c, a};
    };
    { const _ef = evFire; evFire = function(ev){ if(ev.w === 'befehl' && ev.wa) log.push('  [befehl ' + ev.wa + ' -> ' + JSON.stringify(ev.bef).slice(0,40) + ' n=' + byId(ev.wa).length + ' at ' + (spawnT/TICK_HZ).toFixed(1) + ' s]'); return _ef.apply(this, arguments); }; }
    const SEEN_AIM = new Set();
    const hitBy = {}; const _hh = hullHit;
    hullHit = function(x, y, a){ if((x-player.x)**2 + (y-player.y)**2 > 3600) return _hh.apply(this, arguments); let b = null, bd = 1e18; for(const o of enemies.concat(allies)){ const d = (o.x-x)**2 + (o.y-y)**2; if(d < bd){ bd = d; b = o; } } const k = b ? (b.uid||b.type) + (allies.includes(b) ? '(ours)' : '') : '?'; hitBy[k] = (hitBy[k]||0)+1; return _hh.apply(this, arguments); };
    // Movement watcher (Silvio 16.12.2026: the Fenris rolled after her
    // warp-in): flags what a player would see as wrong - a roll without a
    // turn, a jump in place or heading, a ship stuck on her way, a ship off
    // the field without a jump, capital ships touching where they start.
    const W = [], wst = new Map(), seen = new Set(), FB = ordField(), FIRST = new Set();
    const wname = o => (o.uid || o.type) + '(' + o.img + ')';
    const wnote = (t, o, txt) => { const k = wname(o) + txt.split(' ')[0]; if(seen.has(k)) return; seen.add(k); W.push(t.toFixed(1) + ' s  ' + wname(o) + ': ' + txt); };
    const watch = (t) => {
      for(const o of enemies.concat(allies)){
        if(o.dead || o.scenery || o.type === 'asteroid' || o.rollT != null) { wst.delete(o); continue; }
        const inWarp = (o.warp > 0 || o.warpOut > 0);
        let w = wst.get(o);
        if(!w){ w = {x:o.x, y:o.y, a:o.ang||0, h:o.head||0, r:o.frRollP||0, born:t, hist:[], still:0}; wst.set(o, w); }
        if(inWarp){ w.x = o.x; w.y = o.y; w.a = o.ang||0; w.h = o.head||0; w.r = o.frRollP||0; w.born = t; w.hist = []; continue; }
        if(!FIRST.has(o) && !ordSmall(o) && typeof halfW === 'function'){
          FIRST.add(o);
          for(const q of enemies.concat(allies)) if(q !== o && FIRST.has(q) && !ordSmall(q) && !q.dead && !q.scenery && q.type !== 'asteroid' && q.type !== 'container' && o.type !== 'container'
            && Math.abs(q.x - o.x) < halfW(q) + halfW(o) && Math.abs(q.y - o.y) < halfH(q) + halfH(o) && t - (wst.get(q) || {born:t}).born < 1)
            wnote(t, o, 'starts touching ' + wname(q));
        }
        const flies = typeof ordFlies === 'function' && ordFlies(o);
        const step = Math.hypot(o.x - w.x, o.y - w.y);
        const vmax = Math.max(o.spd || 0, 0.5) * (ordSmall(o) ? 4 : 3) + 0.5;
        if(flies && step > vmax*3) wnote(t, o, 'jumps ' + Math.round(step) + ' units in one step (max ' + vmax.toFixed(1) + ')');
        const da = Math.abs(ordWrap((o.ang||0) - w.a));
        if(flies && !ordSmall(o) && da > Math.max(0.15, (o.turn || 0.01)*6) && (o.frRollP||0) === w.r) wnote(t, o, 'snaps ' + Math.round(da*57.3) + ' degrees in one step');
        w.hist.push(o.head||0); if(w.hist.length > 300) w.hist.shift();
        const r = o.frRollP || 0;
        if(r !== w.r && Math.abs(r) > Math.abs(w.r) && !ordSmall(o) && !o.rideId){   // cargo riding a freighter rolls with her
          const dh = Math.abs(ordWrap((o.head||0) - w.hist[0]));
          // a roll is the mirror of a turn through the vertical; without
          // much of a turn it is a fault (the Fenris after her warp-in)
          if(dh < Math.PI/4) wnote(t, o, 'rolls ' + (t - w.born < 6 ? Math.round(t - w.born) + ' s after arriving ' : '') + 'without turning (heading changed ' + Math.round(dh*57.3) + ' degrees in the last 3 s)');
        }
        // stuck: she should move (a waypoint still ahead, a target beyond her
        // stand-off) and does not
        let should = false;
        if(flies && o.bef && ordEngines(o) && !ordSmall(o)){
          if(o.bef.t === 'wp' && o.bef.p && (o.bef.loop || (o.wpI || 0) < o.bef.p.length)) should = true;
          if(o.bef.t === 'chase'){ const tg = ordTarget(o); if(tg && Math.hypot(tg.x - o.x, tg.y - o.y) > (ordHalfLen(o) + ordHalfLen(tg) + ORD_STANDOFF_M*SHEET_UPM)*1.2) should = true; }
        }
        if(should){
          if(step < 0.02) w.still++; else w.still = 0;
          if(w.still > 1000) wnote(t, o, 'stuck for 10 s with order ' + o.bef.t);
        } else w.still = 0;
        const mg = 0.03*MW;   // a little over the edge is not yet seen as leaving
        // small craft fly the whole world as the player does (v212), the rest the mission field
        const bx = ordSmall(o) ? {x0:WX0, x1:WX1, y0:WY0, y1:WY1} : FB;
        if(!o.warpOut && (o.x < bx.x0 - mg || o.x > bx.x1 + mg || o.y < bx.y0 - mg || o.y > bx.y1 + mg)) wnote(t, o, 'off the field without a jump at ' + Math.round(o.x) + ',' + Math.round(o.y));
        w.x = o.x; w.y = o.y; w.a = o.ang||0; w.h = o.head||0; w.r = r;
      }
    };
    for(let s = 0; s < MAXS; s++){
      if(PROV && s === 2) for(const e of enemies) e.holdFire = false;
      for(let i = 0; i < 100; i++){
        if(GLUE && byId(GLUE).some(u => !u.dead && !(u.warp > 0))){ const u = byId(GLUE).find(q => !q.dead && !(q.warp > 0)); player.x = u.x + 60; player.y = u.y; player.hp = player.maxHp; } else if(PAT){ if(i === 0 && s === 0){ player.x = PAT[0]*FIELD_K; player.y = PAT[1]*FIELD_K; } } else { player.x = 60; player.y = HUD_H + 60; player.hp = player.maxHp; player.sh = player.maxSh; }
        if(typeof briefOpen !== 'undefined' && briefOpen) briefClose();
        // F238 (M31): a node opened for the player is flown to eight seconds later, as abgleich does
        if(!idle && typeof playerJumpNode !== 'undefined' && playerJumpNode){
          if(window._ndT == null) window._ndT = spawnT;
          const nd = jnById(playerJumpNode);
          if(nd && spawnT - window._ndT > 8*TICK_HZ){ player.x = nd.x*FIELD_K; player.y = nd.y*FIELD_K; }
        }
        update(); watch(s + i/100);
        // as abgleich does: a mid-mission main objective only registers while the bar is drawn
        if(i % 25 === 0 && typeof drawFieldBanner === "function"){ try { drawFieldBanner(); } catch(e){} }
      }
      // SCAN=n: every n seconds the player finishes the scan of one more scan
      // target, the one nearest the top left (FS1 round 2, M7 and M8)
      if(SCANS && s % SCANS === SCANS - 1){
        let b = null, bd = 1e18;
        for(const e of enemies.concat(allies)) if(e.scan && !e.scanned && !e.dead && !(e.warp > 0)){ const d = (e.x - 60)**2 + (e.y - HUD_H - 60)**2 + (e.y)*(e.y)*0.01; if(d < bd){ bd = d; b = e; } }
        if(b){ b.scanned = true; if(b.uid) noteScanned(b.uid); log.push('  [scanned ' + b.uid + ' at ' + s + ' s]'); }
      }
      // ROCKS=n: every n seconds the player also shoots the rock nearest to a
      // ship under protection (FS1 round 2, M6)
      if(ROCKS && s % ROCKS === ROCKS - 1){
        let b = null, bd = 1e18;
        const prot = allies.filter(a => !a.dead && objMark(a) === 'protect');
        for(const e of enemies) if(e.type === 'asteroid' && !e.dead) for(const a of prot){ const d = (e.x - a.x)**2 + (e.y - a.y)**2; if(d < bd){ bd = d; b = e; } }
        if(b) b.hp = 0;
      }
      if(!idle && s % K === K - 1){
        // the strong player: the nearest enemy small craft that is on the field goes down
        let best = null, bd = 1e18;
        for(const e of enemies) if((e.type === 'fighter' || e.type === 'bomber') && !(e.warp > 0) && !e.invuln){
          const d = (e.x - 60)**2 + (e.y - HUD_H - 60)**2; if(d < bd){ bd = d; best = e; }
        }
        // a ship to be taken (capture): the strong player shoots her engines out, never the hull
        if(!best) for(const e of enemies) if(e.type === 'freighter' && e.subs && !e.dead && subOK(e, 'engines')){
          for(const x of e.subs) if(x.id === 'engines' || x.id === 'weapons'){ x.dead = true; x.hp = 0; }   // engines+weapons (M8)
          best = null; break;
        }
        // no small craft left: the strong player goes for a freighter (mode 'spare' leaves them)
        if(!best && !spare) for(const e of enemies) if((e.type === 'freighter' || e.type === 'transport' || e.mark === 'destroy') && !e.subs && e.type !== 'fighter' && e.type !== 'bomber' && e.type !== 'container' && !(e.warp > 0) && !e.invuln){
          const d = (e.x - 60)**2 + (e.y - HUD_H - 60)**2; if(d < bd){ bd = d; best = e; }
        }
        if(best && (best.type === 'fighter' || best.type === 'bomber')) best.hp = (best.captureLock && !PREY_HIT) ? Math.min(best.hp, best.maxHp * DISABLE_HULL_FLOOR) : 0;   // the game holds a ship to be taken at the floor
        else if(best) damageEnemy(best, 1e6, best.x, best.y, true, 'laser', null);
      }
      if(s === MAXS - 2 && TYPESON) log.push(enemies.map(e => e.uid + ':sh' + e.maxSh + ':hold' + e.holdFire + ':subs' + (e.subs ? e.subs.map(x => x.id + x.dead).join('/') : '-')).join(' '));
      // allies that aim at a ship whose engines are dead (Silvio 16.12.: they must not)
      for(const a of allies){ if(a.dead || a.type === 'asteroid' || !(a.type === 'fighter' || a.type === 'bomber') || a.side !== 'ally') continue;
        let t = null; try { t = smallTarget(a); } catch(e){}
        if(t && t !== a && t.uid && hasSubsystems(t) && !subOK(t, 'engines') && enemies.includes(t) && !SEEN_AIM.has(a.uid + '>' + t.uid)){ SEEN_AIM.add(a.uid + '>' + t.uid); log.push('  AIMS-AT-DISABLED s' + s + ' ' + a.uid + ' -> ' + t.uid + ' (' + (t.type) + ')'); } }
      if(DIST){ const [ia, ib] = DIST.split(','); const A = byId(ia)[0], B = byId(ib)[0]; if(A && B && s % (Number(PROV_EVERY)||10) === 0) log.push('  dist ' + ia + '-' + ib + ' s' + s + ' ' + Math.round(Math.hypot(A.x-B.x, A.y-B.y)) + ' hpA ' + Math.round(A.hp) + ' hpB ' + Math.round(B.hp) + ' engB ' + JSON.stringify((B.subs||[]).filter(q=>q.id==='engines').map(q=>Math.round(q.hp)+(q.dead?'X':''))) + ' cl ' + B.captureLock); }
      if(DIST === 'NEAR'){ const P = byId('P1')[0]; if(P){ if(P._lh === undefined) P._lh = P.hp; if(P.hp < P._lh - 0.5){ const near = enemies.filter(e => !e.dead && e.type !== 'asteroid' && Math.hypot(e.x-P.x, e.y-P.y) < 1800).map(e => (e.uid||e.type) + '@' + Math.round(Math.hypot(e.x-P.x, e.y-P.y))); log.push('  P1 -' + Math.round(P._lh - P.hp) + ' at s' + s + ' hp' + Math.round(P.hp) + ' near ' + near.join(' ')); } P._lh = P.hp; } }
      if(TRACK && s % (Number(PROV_EVERY)||10) === 0){ for(const t of allies.concat(enemies).filter(e => e.uid === TRACK)) log.push((enemies.includes(t)?'E ':'A ') + '  track ' + t.uid + ' s' + s + ' x' + Math.round(t.x) + ' y' + Math.round(t.y) + ' v' + (t.v||0).toFixed(2) + ' h' + (t.head*57.3).toFixed(0) + ' a' + ((t.ang||0)*57.3).toFixed(0) + (t.flip?'F':'') + ' wp' + t.wpI + ' edge' + (t._edge||0) + ' bef ' + JSON.stringify(t.bef) + ' warp' + t.warp + ' out' + t.warpOut + ' hp' + Math.round(t.hp) + '/' + Math.round(t.maxHp||0) + ' type ' + t.type + ' dockTo ' + t.dockTo + ' landOn ' + t.landOn + ' aimed ' + t.landAimed + ' carrier ' + t.carrier + ' launch ' + t.launchFrom + ' ride ' + t.rideId + ' drone ' + t.drone + ' crossing ' + t.crossing + ' rollT ' + t.rollT + ' LOCK ' + t.captureLock + ' cap ' + t.captured + ' eng ' + (typeof subOK==='function'&&hasSubsystems(t)?subOK(t,'engines'):'-') + ' tx' + Math.round(t.x) + ' ORD ' + JSON.stringify(ORD_DEFS[TRACK]||null).slice(0,60) + ' spawnT ' + spawnT + ' TGT ' + (t._tgt ? (t._tgt.uid || t._tgt.type) : '-') + ' ordT ' + (typeof ordTarget==='function' && ordTarget(t) ? ordTarget(t).uid : '-')); }
      if(PAT && s % 5 === 4) log.push('  points ' + Math.round(score) + ' player hp ' + Math.round(player.hp) + '/' + Math.round(player.maxHp) + ' sh ' + Math.round(player.sh||0) + ' at ' + Math.round(player.x/FIELD_K) + ',' + Math.round(player.y/FIELD_K) + ' s' + (s+1));
      const sn = snap(), key = JSON.stringify(sn);
      if(key !== last){ log.push(s + 1 + ' s  foes ' + JSON.stringify(sn.c) + '  ours ' + JSON.stringify(sn.a)); last = key; }
      const nFoe = Object.keys(sn.c).length;
      if(nFoe === 0 && !waveOver){ idleRun++; if(idleRun > idleMax){ idleMax = idleRun; idleAt = s + 1 - idleRun + 1; } } else idleRun = 0;
      if(waveOver){ endT = s + 1; break; }
    }
    const dbg = (typeof EV !== 'undefined' ? EV.filter(e => !e.done).map(e => e.t + ':' + e.a + '>' + e.w + (e.wa||e.a2||'')) : []).slice(0, 40);
    log.push('HITS ' + JSON.stringify(hitBy));
    log.push('WATCH ' + (W.length ? W.length + ' finding(s):\n  ' + W.slice(0, 30).join('\n  ') : 'nothing odd'));
    // the mission did not end: what still holds the wave open
    if(endT < 0) try { log.push('  HOLDS: queue ' + queueHolds() + ', threats ' + liveThreatCount() + ', crossing ' + crossPending() + ', events ' + evPending() + ', runners ' + escPending() + ', node ' + nodeJumpPending() + ', clock ' + missionTimerLeft() + ', left ' + enemies.filter(e => !e.dead).map(e => (e.uid || e.type) + (e.scenery ? '(s)' : '')).join(' ') + ' | ours ' + allies.filter(a => !a.dead).map(a => a.uid || a.type).join(' ')); } catch(e){ log.push('  HOLDS: ' + e); }
    if(PROBE){ try { log.push("PROBE " + JSON.stringify(eval(PROBE))); } catch(e){ log.push("PROBE error " + e.message); } }
    return {dbg, log, idleMax, idleAt, endT, objs: MLOG.objs.map(o => (o.side || 'main') + ': ' + o.txt + ' = ' + o.st), lines: MLOG.log.map(l => l.txt)};
  }, {SCANS: Number(process.env.SCAN || 0), ROCKS: Number(process.env.ROCKS || 0), K, MAXS, idle: mode === 'idle', spare: mode === 'spare', TYPESON: !!process.env.TYPES, TRACK: process.env.TRACK || '', PROV_EVERY: process.env.EVERY || 10, DIST: process.env.DIST || '', PROV: !!process.env.PROVOKE, GLUE: process.env.GLUE || '', PROBE: process.env.PROBE || '', PAT: process.env.PAT ? process.env.PAT.split(',').map(Number) : null});
  console.log(out.log.join('\n'));
  if(process.env.DBG) console.log('OPEN EVENTS', out.dbg.join(' | '));
  console.log('\nEND at', out.endT, 's   longest empty field:', out.idleMax, 's (from ' + out.idleAt + ' s)');
  console.log('BUTTONS:\n  ' + out.objs.join('\n  '));
  console.log('LOG:\n  ' + out.lines.slice(-14).join('\n  '));
  if(errs.length) console.log('page errors:\n  ' + errs.slice(0, 4).join('\n  '));
  await browser.close(); fs.unlinkSync(tmp);
})();
