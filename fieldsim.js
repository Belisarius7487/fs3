// Field simulation: runs the REAL game in a headless browser.
//
// The other simulations lift single functions out of the logic file. This one
// loads the whole file, starts a real run with ?m=NN and steps the real
// update() - spawn queue, events, allied and enemy flight, the lot. That is
// the part the others cannot see: whether a mission actually plays out.
//
// No sprites are embedded in a logic file, so every hull gets a plain opaque
// stand-in of a fitting shape, and the mount data is put in the way the
// packer puts it in. The player cannot die; the scenarios decide what gets
// shot down, and when.
//
// Needs Playwright with Chromium (it runs where the build is checked, not on
// the server).
// Usage: node fieldsim.js <logic.html> [hlp_mounts_final.json]
const fs = require('fs'), path = require('path'), os = require('os');
const { execSync } = require('child_process');
const PW = path.join(execSync('npm root -g').toString().trim(), 'playwright');
const { chromium } = require(PW);

const logic = process.argv[2];
const mounts = process.argv[3] || 'hlp_mounts_final.json';
let html = fs.readFileSync(logic, 'utf8');
const M = fs.readFileSync(mounts, 'utf8');
// Same shape as build_game.py's render_mounts(), placed first so it exists
// before anything asks for it.
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst MOUNTS=' + JSON.stringify(JSON.parse(M)) + ';\n');
// F103: frames and outlines from the models, as build_game.py adds them
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst OUTLINES=' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'hlp_outlines.json'), 'utf8'))) + ';\n');
const tmp = path.join(os.tmpdir(), 'fieldsim_' + process.pid + '.html');
fs.writeFileSync(tmp, html);

// In-page helpers. Everything here runs against the game's own globals.
const HELPERS = `
  window.FS = {
    // F234: a test pilot can always pay for his next ship, or the run would
    // stand still on the game over screen. FS.canPay is the game's own rule.
    canPay: (typeof canPayDeath === 'function') ? canPayDeath : null,
    fakeImages(){
      if(typeof canPayDeath === 'function') canPayDeath = ()=>true;
      for(const k of Object.keys(HULL_LEN)){
        const small = /^(fi|bo|sg|fc|ep)/.test(k) && HULL_LEN[k] < 80;
        const c = document.createElement('canvas');
        c.width = small ? 60 : 320; c.height = small ? 40 : 90;
        // F103: a hull whose frame comes from her model has its shape
        if(typeof f103Frame === 'function' && f103Frame(k)) c.height = f103H(f103Frame(k), c.width);
        const g = c.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0,0,c.width,c.height);
        IMGS[k] = c;
      }
      // Stand-ins for the backgrounds too (v230). They are fetched from the
      // server now and nothing is served here, so without these NEBS stays
      // empty - and since v229b nebSwap() holds back rather than swap to a
      // picture that has not arrived, no swap would ever run and every
      // check about the sky would pass by doing nothing.
      for(const k of NEB_NAMES){
        const c = document.createElement('canvas');
        c.width = 60; c.height = 30;
        const g = c.getContext('2d'); g.fillStyle = '#122033'; g.fillRect(0, 0, 60, 30);
        NEBS[k] = c;
      }
      // Nothing is really loaded from disk here. Without this draw() stops
      // at its loading screen and none of the field is ever drawn.
      imgsLoaded = TOTAL; nebsLoaded = 0;
    },
    // F148: a mission with a briefing stands paused until it is dismissed,
    // and update() does nothing while paused - so the first step launches
    // it, exactly as the player's first click does.
    step(n){ for(let i=0;i<n;i++){ player.hp = player.maxHp; player.sh = player.maxSh;
             if(typeof briefOpen !== 'undefined' && briefOpen) briefClose();
             update(); if(i%25===0) draw(); } },
    // Shoot down every enemy fighter and bomber that is out of its vortex,
    // the bombs in flight and rocks closing on an escort - what a player
    // defending one does.
    killSmall(){ for(const e of enemies) if((e.type==='fighter'||e.type==='bomber') && !(e.warp>0)) e.hp = 0;
                 for(let i=eBullets.length-1;i>=0;i--) if(eBullets[i].kind==='bomb') eBullets.splice(i,1);
                 // Loose rocks about to hit an escort as well.
                 for(const e of enemies) if(e.type==='asteroid' && !e.scenery &&
                   allies.some(a=>!a.small && Math.hypot(a.x-e.x, a.y-e.y) < 180)) e.hp = 0; },
    killId(id){ for(const e of enemies) if(e.uid===id && !(e.warp>0)) e.hp = 0; },
    // Sit on a point, undisturbed, for n steps: how a scan is flown.
    hold(x, y, n){ for(let i=0;i<n;i++){ player.x = x; player.y = y; player.shDelay = 0; MOUSE.x = x; MOUSE.y = y; FS.step(1); } },
    // Step until cond() holds, clearing small craft every so often.
    // every: how often the small craft are cleared, in steps (default 200).
    until(cond, max, clear, all, every){ const ev = every || 200;
           // v208: a world FIELD_K times larger at the old speeds - every wait
           // may last longer (an upper bound only)
           max *= Math.max(1, Math.min(6, (typeof FIELD_K !== 'undefined' ? FIELD_K : 1)/2));
           for(let t=0;t<max;t+=20){ if(cond()) return t;
             if(clear && t%ev===0) FS.killSmall();
             if(all && t%200===0) for(const e of enemies){
               if(e.warp>0 || e.invuln || e.scenery) continue;
               // A prize is not shot down: its engines are, then it is taken.
               if(e.captureLock){ for(const s of (e.subs||[])) if(s.id==='engines'||s.id==='weapons'||s.id==='navigation'){ s.dead=true; s.hp=0; } continue; }
               // Scan targets are scanned first, as the player would.
               if(e.scanSubs && !e.scanned){ for(const s of e.subs) s.scanT = 1e9; continue; }
               if(e.scanLock && !e.scanned){ e.scanned = true; continue; }
               e.hp = 0; }
             FS.step(20); } return -1; },
    ids(id){ return byId(id); },
    enemyIds(){ return enemies.map(e=>e.uid||e.type); },
    allyIds(){ return allies.map(a=>a.uid||a.type); }
  };`;

const scenarios = [];
function scenario(name, query, body, noLaunch){ scenarios.push({name, query, body, noLaunch}); }

// ── Scenarios ──────────────────────────────────────────────────────────
// v387: 'M31 Der Aufstand' and 'M31 engines stop her' retired - mission
// 31 is Black Omega now, an FS1 mission, and the defecting Leviathan
// they tested is gone from the list.

// GRUNDREGELN 3 (step 3 of the rebuild, v525): every ship on the field
// carries hull, shield, speed and turn rate of its strand's data sheet,
// whatever path made it. M1 is FS1, M57 is FS2.
for(const m of [1, 57]) scenario('Datenblatt M'+m+': every ship carries its sheet values', 'm='+m, `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(8*TICK_HZ);
  const all = enemies.concat(allies).filter(o => o.img && o.hp > 0);
  const t = SHEETS[sheetStrand()].s;
  const bad = [];
  let seen = 0;
  for(const o of all){
    const rec = t[o.img]; if(!rec) continue; seen++;
    if(Math.abs(o.maxHp - rec.h) > 0.5 || Math.abs((o.maxSh||0) - (rec.s||0)) > 0.5
       || Math.abs(o.spd - rec.v*3.75/TICK_HZ) > 1e-6) bad.push(o.img);
  }
  r.shipsSeen = seen > 0;
  r.allFromSheet = bad.length === 0;
  r.strand = sheetStrand() === (${m} === 1 ? 'fs1' : 'fs2');
  const rp = SHEETS[sheetStrand()].s[player.ship];
  r.playerFromSheet = !!rp && Math.abs(player.maxHp - rp.h) < 0.5 && Math.abs(player.spd - rp.v*3.75/TICK_HZ) < 1e-6;
  if(bad.length) console.log('not from sheet: ' + bad.join(' '));
  return r;`);

// F202 parts 2 and 3 (GRUNDREGELN 2 and 5): every ship moves by her order,
// along her nose, and no wall keeps her in - she turns away herself.
scenario('Befehle m=97: waypoints, chase, stay, depart, edge, Colossus', 'm=97', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(TICK_HZ);
  const g = id => byId(id)[0];
  const p0 = {};
  for(const id of ['OR','FE','LI','TR','AE','CO']){ const o = g(id); p0[id] = o ? {x:o.x, y:o.y, h:o.head} : null; }
  let noseBad = 0, aeTop = 1e9, aeOut = false, trMin = 1e9, trMax = -1e9, orHead = [];
  for(let k = 0; k < 60*TICK_HZ/10; k++){
    FS.step(10);
    for(const o of enemies.concat(allies)){
      if(!o._ord || !(o.v > 0.05) || o.type==='fighter' || o.type==='bomber') continue;
      const vh = Math.atan2(o.vy, o.vx), nh = ordNose(o);
      if(Math.abs(ordWrap(vh - nh)) > 0.06) noseBad++;
    }
    const ae = g('AE'); if(ae){ aeTop = Math.min(aeTop, ae.y); if(ae.y < HUD_H || ae.x < 0 || ae.x > MW) aeOut = true; }
    const tr = g('TR'); if(tr){ trMin = Math.min(trMin, tr.x); trMax = Math.max(trMax, tr.x); }
  }
  const d = id => { const o = g(id); return (o && p0[id]) ? Math.hypot(o.x - p0[id].x, o.y - p0[id].y) : -1; };
  r.everyNoseLeads = noseBad === 0;
  r.orionFlewToHerPoints = !!g('OR') && Math.hypot(g('OR').x - 640*FIELD_K, g('OR').y - 300*FIELD_K) < 300*FIELD_K && d('OR') > 200*FIELD_K;
  r.lilithHolds = d('LI') >= 0 && d('LI') < 1;
  r.fenrisClosedIn = !!g('FE') && !!g('LI') && Math.hypot(g('FE').x - g('LI').x, g('FE').y - g('LI').y) < Math.hypot(p0.FE.x - p0.LI.x, p0.FE.y - p0.LI.y) - 100*FIELD_K;
  r.molochJumpedInNode = !!EV_LEFT['MO'];
  r.tritonLoops = trMax - trMin > 120*FIELD_K;
  r.aeolusStaysOnField = !aeOut;
  // She is a giant whose turning circle does not fit (GRUNDREGELN 2): she
  // never turns, runs straight along her nose and stops with her bow at
  // the edge.
  const co_ = g('CO');
  r.colossusNeverTurns = !!co_ && co_.noTurn && Math.abs(ordWrap(co_.head - p0.CO.h)) < 1e-6;
  r.colossusBowInField = !!co_ && co_.x + ordHalfLen(co_) <= MW + 1 && co_.x - ordHalfLen(co_) >= -1;
  return r;`);

// F202 part 5 (GRUNDREGELN 4): a gun takes only the targets its weapon may
// hit, with the sheet's damage; large beams never pick small craft.
scenario('Waffenziele m=97: guns and beams by allowed targets', 'm=97', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(2*TICK_HZ);
  const li = byId('LI')[0];
  player.x = li.x - 600; player.y = li.y; player.hp = 1e6; player.maxHp = 1e6;
  const pt = {x:li.x, y:li.y};
  const big = gunTarget(li, 'G', pt, Infinity), small = gunTarget(li, 'K', pt, Infinity);
  r.bigGunTakesCapital = !!big && gunIsBig(big);
  r.flakTakesSmall = small === player;
  r.anyGunTakesNearest = gunTarget(li, 'A', pt, Infinity) === player;
  r.largeBeamNoSmall = beamTargets(li, true).every(o => gunIsBig(o)) && beamTargets(li, true).length > 0;
  r.aaaBeamOnlySmall = beamTargets(li, false).every(o => !gunIsBig(o)) && beamTargets(li, false).indexOf(player) >= 0;
  const sh = gunShot({name:'Terran Turret', rate:1, spd:4.5, dmg:8, admg:18});
  const rec = SHEETS.fs2.w['Terran Turret'];
  r.sheetDamage = !!rec && sh.dmg === rec.dmg && sh.admg === rec.dmg;
  r.outOfReachNothing = gunTarget(li, 'K', pt, 10) === null;
  return r;`);

// F242: the computer's bombs go only at ships bigger than fighters and
// bombers, with every launcher and in flight. F240: burner and decoys work in
// an ordinary mission, and dying there costs.
scenario('F242: bombs only at big ships, F240 in every mission', 'm=1', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(TICK_HZ);
  r.burnerInM1 = abcmOn() && AB.fuel > 0 && AB.cm > 0;
  const mk = (t, img, side, x, y) => { const e = mkEnemy(t, img, y); e.x = x; e.y = y; e.warp = 0; e.side = side; e.dead = false; return e; };
  const bo = mk('bo_shivan', 'boshaitan', 'enemy', player.x + 900, player.y);
  const wing = mk('fi_shivan', 'fiapollo', 'ally', player.x + 300, player.y + 200); wing.small = true;
  const big = mk('cr_ntf', 'crfenris', 'ally', player.x + 300, player.y + 600);
  const gen = WPN.bomber.sec, lo = {s:'tsunami'};
  const launch = (own) => { eBullets.length = 0; pBullets.length = 0;
    const a = aiSecondary(bo, bo.x, bo.y, lo, gen); eSecondary(bo.x, bo.y, bo.faction, gen, bo);
    return eBullets.filter(b => b.kind === 'bomb'); };
  enemies.length = 0; enemies.push(bo); allies.length = 0; allies.push(wing);
  r.noneAtFighters = launch().length === 0;
  allies.push(big);
  const l = launch();
  r.bothAtTheCruiser = l.length >= 2 && l.every(b => b.tgt === big);
  // the cruiser goes down while they fly: none of them turns on the player
  const b = l[0]; big.dead = true; allies.length = 1;
  b.x = player.x + 600; b.y = player.y - 400; b.vx = 0; b.vy = -b.spd; eBullets.length = 0; eBullets.push(b);
  const h0 = Math.atan2(b.vy, b.vx);
  player.hp = 1e6;
  for(let i=0;i<60;i++) update();
  r.noTurnOnThePlayer = eBullets.indexOf(b) >= 0 && Math.abs(Math.atan2(b.vy, b.vx) - h0) < 1e-6;
  score = 1e6; AB.fuel = 0; AB.cm = 0; playerDie();
  r.deathCosts = score < 1e6;
  r.tankFullAgain = AB.fuel === AB.tank && AB.tank > 0 && AB.cm === AB.cmMax;
  return r;`);

// F244 (Silvio, 24.12.2026: the Omega transports "ihre Nase nicht in
// Flugrichtung ausrichten"): a ship that comes up alongside (dockBeside) flies
// nose first like any other and turns level only at her place.
scenario('F244 m=28: nose first alongside the Rosetta', 'm=28', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  const last = {}, off = {}, seen = {}, lying = {}, back = {};
  for(let i=0; i<60*TICK_HZ; i++){
    player.hp = 1e6; update();
    for(const e of allies){
      if(e.img !== 'trelysium' || !e.dockTo && !lying[e.uid] || e.warp > 0 || e.warpOut > 0){ if(e.uid) delete last[e.uid]; continue; }
      e.hp = Math.max(e.hp, 1e6);
      if(!e.dockTo){ if(lying[e.uid] === true) lying[e.uid] = Math.abs(Math.sin((e.ang||0) - (byId('RO')[0]||e).ang||0)) < 0.02 ? 'level' : 'tilted'; continue; }
      const q = last[e.uid]; last[e.uid] = [e.x, e.y]; if(!q) continue;
      const dx = e.x - q[0], dy = e.y - q[1]; if(Math.hypot(dx, dy) < 0.02) continue;
      if(dx < -0.02) back[e.uid] = true;
      seen[e.uid] = (seen[e.uid]||0) + 1; lying[e.uid] = true;
      const nose = (e.ang||0) + ((spriteFacing(e.img) === 'right') !== !!e.flip ? 0 : Math.PI);
      const d = Math.abs(dkAngDiff(nose, Math.atan2(dy, dx)));
      off[e.uid] = Math.max(off[e.uid]||0, d);
    }
  }
  for(const u of ['O1','O2']){
    r[u + ' flew in'] = seen[u] > 100;
    r[u + ' never away from it'] = !back[u];
    r[u + ' nose in her course'] = off[u] < 0.1;
    r[u + ' level alongside'] = lying[u] === 'level';
  }
  return r;`);

scenario('F244 m=36: nose first alongside the Rosetta', 'm=36', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  const last = {}, off = {}, seen = {}, lying = {}, back = {};
  for(let i=0; i<100*TICK_HZ; i++){
    player.hp = 1e6; update();
    for(const e of allies){
      if(e.img !== 'frchronos' || !e.dockTo && !lying[e.uid] || e.warp > 0 || e.warpOut > 0){ if(e.uid) delete last[e.uid]; continue; }
      e.hp = Math.max(e.hp, 1e6);
      if(!e.dockTo){ if(lying[e.uid] === true) lying[e.uid] = Math.abs(Math.sin((e.ang||0) - (byId('RO')[0]||e).ang||0)) < 0.02 ? 'level' : 'tilted'; continue; }
      const q = last[e.uid]; last[e.uid] = [e.x, e.y]; if(!q) continue;
      const dx = e.x - q[0], dy = e.y - q[1]; if(Math.hypot(dx, dy) < 0.02) continue;
      if(dx < -0.02) back[e.uid] = true;
      seen[e.uid] = (seen[e.uid]||0) + 1; lying[e.uid] = true;
      const nose = (e.ang||0) + ((spriteFacing(e.img) === 'right') !== !!e.flip ? 0 : Math.PI);
      const d = Math.abs(dkAngDiff(nose, Math.atan2(dy, dx)));
      off[e.uid] = Math.max(off[e.uid]||0, d);
    }
  }
  for(const u of ['I1','I2']){
    r[u + ' flew in'] = seen[u] > 100;
    r[u + ' never away from it'] = !back[u];
    r[u + ' nose in her course'] = off[u] < 0.1;
    r[u + ' level alongside'] = lying[u] === 'level';
  }
  return r;`);

// F202 part 5 (GRUNDREGELN 4): the player's bolts carry the sheet's damage
// per bolt and its speed; his bank refires at the sheet's beat.
scenario('Spielerwaffen m=97: bolts and refire from the sheet', 'm=97', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(TICK_HZ);
  player.en = 1e6; player.enMax = 1e6;
  const b0 = firingBanks()[0];
  const w = priDefP(b0.key), rec = gunSheet(w.name);
  r.weaponHasSheet = !!rec;
  const n0 = pBullets.length;
  b0.t = 0;
  pShootBanks();
  const nb = pBullets.slice(n0);
  r.boltsLeft = nb.length > 0;
  r.damagePerBolt = nb.length > 0 && nb.every(q => Math.abs(q.dmg - rec.dmg) < 1e-9);
  r.boltSpeed = nb.length > 0 && Math.abs(Math.hypot(nb[0].vx, nb[0].vy) - rec.v*3.75/TICK_HZ) < 1e-6;
  r.refire = b0.t === Math.round(rec.rof*TICK_HZ);
  r.weapon = w.name;
  const sw = secDefP(player.sec);
  r.secondaryFromSheet = !!gunSheet(sw.name) && secDmg(sw, -1) === gunSheet(sw.name).dmg;
  r.secondary = sw.name;
  return r;`);

// F202 part 6 (GRUNDREGELN 7): engines out - she stands but can still jump;
// navigation out - she flies on but cannot jump; weapons out - silent;
// communication only where a job names it; strength from the sheet's share.
scenario('Subsysteme m=97: engines, navigation, weapons, communication', 'm=97', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(2*TICK_HZ);
  const g = id => byId(id)[0];
  const kill = (o, id) => { const q = o.subs.find(s => s.id === id); if(q){ q.hp = 0; q.dead = true; } return !!q; };
  const or = g('OR'), mo = g('MO'), li = g('LI');
  r.noCommWithoutJob = !li.subs.some(q => q.id === 'communication');
  const rec = li._sheet, wq = li.subs.find(q => q.id === 'weapons');
  r.subFromSheet = !!rec && !!wq && (!rec.sub.we || Math.abs(wq.maxHp - rec.h*rec.sub.we/100) < 1e-6);
  kill(or, 'engines');
  mo.keepAlive = true; mo.hp = mo.maxHp*100; mo.maxHp *= 100;   // nobody's guns decide this one
  kill(mo, 'navigation');
  FS.step(25*TICK_HZ);
  const x0 = or.x, y0 = or.y;
  FS.step(3*TICK_HZ);
  r.enginesOutStands = Math.hypot(or.x - x0, or.y - y0) < 1;
  or.bef = {t:'depart'};
  FS.step(TICK_HZ);
  r.enginesOutStillJumps = !!EV_LEFT['OR'];
  FS.step(30*TICK_HZ);
  r.navOutNoJump = !EV_LEFT['MO'] && !!g('MO');
  r.moState = g('MO') ? 'there' : (EV_LEFT['MO'] ? 'left' : 'destroyed');
  r.navOutStillFlies = (g('MO') || {}).v > 0;
  kill(li, 'weapons');
  let fired = 0;
  const cgs = window.capGunShot;
  window.capGunShot = function(e){ if(e === li) fired++; return cgs.apply(this, arguments); };
  FS.step(6*TICK_HZ);
  window.capGunShot = cgs;
  r.weaponsOutSilent = fired === 0 && !(li.beams || []).some(b => b.state === 'firing');
  return r;`);

// F202 part 7 (GRUNDREGELN 6): wingmen go to the most threatened protected
// ship (bombers weigh more), the rest share out, and each takes an attacker
// of her own ship.
scenario('Schutzregeln m=98: wingmen to the threatened ships', 'm=98', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  for(const id of ['P1','P2']) for(const o of byId(id)){ o.hp = o.maxHp = 1e7; }
  FS.step(6*TICK_HZ);
  const p1 = byId('P1')[0], p2 = byId('P2')[0];
  const w = allies.filter(a => a.small && a.type === 'fighter' && !a.dead);
  const on1 = w.filter(a => a._guard === p1).length, on2 = w.filter(a => a._guard === p2).length;
  r.wingmen = w.length;
  r.split = on1 + '/' + on2;
  r.moreOnBombers = on1 > on2;
  r.eachOnAnAttacker = w.every(a => !a._guard || (a._tgt && protAttackers(a._guard).indexOf(a._tgt) >= 0));
  return r;`);

// F202 part 8 (GRUNDREGELN 8): after a death he comes back on the left, at
// the height of his wing, clear of every foe.
scenario('Respawn m=98: left, by his wing, clear of foes', 'm=98', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(4*TICK_HZ);
  // a foe parked right where he would come back by default
  const foe = enemies.find(e => e.type === 'fighter' || e.type === 'bomber');
  const wing = allies.filter(a => a.type === 'fighter' && !a.dead);
  let wy = 0; for(const a of wing) wy += a.y; wy /= wing.length;
  foe.x = 80*FIELD_K; foe.y = Math.max(HUD_H + 60, Math.min(MH - 60, wy)); foe.vx = foe.vy = 0;
  const f0 = {x:foe.x, y:foe.y};
  playerDie();
  r.onTheLeft = player.x < MW*0.25;
  r.nearWingHeight = Math.abs(player.y - wy) < 600*FIELD_K/8.534*3.75;
  r.clearOfFoes = enemies.filter(e => !e.dead && !(e.warp > 0)).every(e => Math.hypot(e.x - player.x, e.y - player.y) - ordHalfLen(e) >= RESPAWN_SAFE_M*SHEET_UPM - 1);
  r.wingWasThere = wing.length > 0;
  return r;`);

// F202 step 4: the test missions start with every class in the field and
// no two hulls touching (GRUNDREGELN, start positions). The height comes
// from the hull's own side view (OUTLINES rows), as the Lageplan draws it.
const NO_TOUCH = `
  FS.step(1);
  const hh = o => { const ol = (typeof OUTLINES !== 'undefined') ? OUTLINES[o.img] : null, L = ordHalfLen(o);
    const rows = ol && ol.map && ol.map.rows; if(!rows) return L*(ol && ol.ratio || 0.25);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    rows.forEach((q, i) => { if(q && q.length){ x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[1]); y0 = Math.min(y0, i); y1 = Math.max(y1, i); } });
    return L*(y1 - y0)/Math.max(1, x1 - x0); };
  const big = [].concat(allies, enemies).filter(o => o.uid && !o.dead && o.type !== 'fighter' && o.type !== 'bomber');
  const r = {shipsThere: big.length >= NEED, noneTouch: true};
  for(let i = 0; i < big.length; i++) for(let j = i + 1; j < big.length; j++){
    const a = big[i], b = big[j];
    if(Math.abs(a.x - b.x) < ordHalfLen(a) + ordHalfLen(b) && Math.abs(a.y - b.y) < hh(a) + hh(b)) r.noneTouch = false;
  }
  r.allInField = big.every(o => o.y > HUD_H && o.y < MH && o.x > 0 && o.x < MW);
  return r;`;
scenario('Testmission m=99: all classes, no hull touches at the start', 'm=99', 'const NEED = 8;' + NO_TOUCH);
scenario('Testmission m=89: the giants, no hull touches at the start', 'm=89', 'const NEED = 2;' + NO_TOUCH);

// F205 (v537): a capital ship whose nose comes round past the vertical is
// drawn mirrored; that is the hull rolled half round her length. She must
// roll through it (frRollP starts at a half roll and runs back) instead of
// snapping. Small craft roll on their own in 3D (f3dTurnRoll) and are left out.
scenario('F205: capital ships roll round, no snap m=99', 'm=99', `
  const big = o => !o.dead && ordFlies(o) && !f3dSmall(F3D_ALIAS[o.img] || o.img);
  const last = new Map(); let flips = 0, snaps = 0, dmFlips = 0, maxStep = 0, moving = 0, still = 0;
  const rollT = [];
  for(let i = 0; i < 45*TICK_HZ; i++){
    FS.step(1);
    for(const o of enemies.concat(allies)){
      if(!big(o)) { last.delete(o); continue; }
      const L = last.get(o), r = o.frRollP || 0;
      if(L){
        if(L.fl !== !!o.flip){ flips++; if(o.uid === 'DM') dmFlips++; if(Math.abs(r) < 0.9) snaps++; o._f205 = i; rollT.push(o.uid + ' flips at ' + (i/TICK_HZ).toFixed(1) + ' s, full roll ' + (Math.PI/(2*o.turn*TICK_HZ)).toFixed(1) + ' s'); }
        else if(L.r){ maxStep = Math.max(maxStep, Math.abs(r - L.r)); if(Math.abs(r) < Math.abs(L.r)) moving++; else still++; }
        if(L.r && !r && o._f205 != null) rollT.push(o.uid + ' ' + ((i - o._f205)/TICK_HZ).toFixed(1) + ' s');
      }
      last.set(o, {fl: !!o.flip, r: r});
    }
  }
  return {deimosTurns: dmFlips > 0, flips: flips, noSnap: snaps === 0, rollsOn: moving > 0 && still === 0,
          smooth: maxStep < 0.05, rolls: rollT.join(', ')};
`);

// F203 (v532): the damage picture of a giant is drawn again only where a
// mark changed. The picture must come out exactly as a whole build would
// draw it, and the part sent up must be much smaller than the picture.
scenario('Schadensbild in Stuecken m=89: same picture, small part', 'm=89', `
  FS.step(1);
  const e = enemies.find(o => o.uid === 'SJ');
  e._gl3 = true;
  const hit = n => { for(let i = 0; i < n; i++){
    const a = Math.random()*2*Math.PI;
    dmgHit(e, e.x + Math.cos(a)*ordHalfLen(e)*0.6*Math.random(), e.y + Math.sin(a)*ordHalfLen(e)*0.2, e.maxHp*0.02); } };
  // what the graphics card would hold: an empty picture at first, then
  // the pieces laid on it in order, or the whole picture when that is sent
  let tex = null, ar = 0, parts = 0, wholes = 0, firstWhole = null;
  const send = () => {
    const D = e.dm;
    if(!tex){ tex = document.createElement('canvas'); tex.width = D.can.width; tex.height = D.can.height; }
    const tg = tex.getContext('2d');
    if(D.upWhole){ if(D.canStale){ D._keys = null; dmgBuild(e, D); } tg.clearRect(0, 0, tex.width, tex.height); tg.drawImage(D.can, 0, 0); wholes++; }
    else for(const q of (D.upParts || [])){
      tg.clearRect(q.r[0], q.r[1], q.r[2]-q.r[0], q.r[3]-q.r[1]); tg.drawImage(q.can, q.r[0], q.r[1]);
      ar += (q.r[2]-q.r[0])*(q.r[3]-q.r[1]); parts++;
    }
    D.upParts = null; D.upWhole = false; D.upFresh = false;
  };
  const settle = () => { for(let i = 0; i < 6; i++){ fc += DMG_GROW; dmgBuild(e, e.dm); if(firstWhole === null) firstWhole = !!e.dm.upWhole; send(); } };
  hit(30); settle();
  const D = e.dm, r = {};
  r.marks = D.scorch.length + D.gashes.length + D.craters.length > 3;
  r.firstNotWhole = firstWhole === false;
  const before = D.scorch.length + D.gashes.length + D.craters.length;
  ar = 0; parts = 0; wholes = 0;
  hit(3);
  r.newMark = D.scorch.length + D.gashes.length + D.craters.length > before;
  settle();
  const W = D.can.width, H = D.can.height;
  const A = tex.getContext('2d').getImageData(0, 0, W, H).data;
  r.partOnly = wholes === 0 && parts > 0;
  r.partShare = Math.round(100*ar/(W*H));
  r.smallPart = r.partShare < 25;
  r.bigUntouched = D.canStale === true;
  D._keys = null; dmgBuild(e, D);           // the whole picture, for comparison
  const B = D.can.getContext('2d').getImageData(0, 0, W, H).data;
  // the canvas blends a clipped stroke a level or two differently (seen up
  // to 4 of 255 at the edge of a piece): beyond 8 a pixel looks different
  let diff = 0; for(let i = 0; i < A.length; i++) if(Math.abs(A[i] - B[i]) > 8) diff++;
  let mx = 0, big = 0; for(let i = 0; i < A.length; i++){ const d = Math.abs(A[i] - B[i]); if(d > mx) mx = d; if(d > 32) big++; }
  r.diffPixels = diff;
  // seen: up to a dozen pixels of millions off by up to 17 of 255, at the
  // edge of a piece where a thin crack crosses it - not to be seen
  r.samePicture = diff <= 50 && big === 0;
  return {marks: r.marks, firstNotWhole: r.firstNotWhole, newMark: r.newMark, partOnly: r.partOnly, smallPart: r.smallPart, bigUntouched: r.bigUntouched, samePicture: r.samePicture, partShare: r.partShare, diffPixels: r.diffPixels, maxDiff: mx, over32: big};`);

// F204: a beam on the player is drawn over all hulls (after the ships),
// not under them; one on a capital ship stays under the hulls.
scenario('Strahl auf Kleinschiff vorne m=89', 'm=89', `
  FS.step(1);
  const e = enemies.find(o => o.uid === 'SJ'), co = allies.find(o => o.uid === 'CO');
  const b = e.beams && e.beams[0];
  if(!b) return {beam: false};
  for(const q of e.beams) q.state = 'cooldown';
  b.state = 'firing'; b.anc = null;
  let n = 0; const real = drawBeamRay;
  drawBeamRay = function(){ n++; };
  const count = (top, own) => { n = 0; drawBeamRays(e, own, top); return n; };
  b.tgt = player;
  const r = {beam: true};
  r.smallNotUnder = count(false, false) === 0;
  r.smallOnTop = count(true, false) === 1;
  r.smallNotOverOwnAgain = count(false, true) === 0;
  b.tgt = co;
  r.bigUnder = count(false, false) === 1;
  r.bigNotOnTop = count(true, false) === 0;
  drawBeamRay = real; b.state = 'cooldown';
  return r;`);

// F202 (Silvio, 15.12.2026, "Ja, nur Datenblatt"): no 2x on the Sathanas'
// arm beams, no faster anti-fighter beams - every beam as mounted.
scenario('F202: Sathanas beams as the sheet says m=89', 'm=89', `
  FS.step(1);
  const e = enemies.find(o => o.uid === 'SJ'), raw = mountsFor('sdsathanas').beams;
  return {beams: !!(e && e.beams && e.beams.length),
          asSheet: !!e && e.beams.every((b,i)=>b.dmg === raw[i].dmg && b.chargeT === raw[i].chargeT && b.coolT === raw[i].coolT && b.fireT === raw[i].fireT)};`);

// F178: in M3 the Omega comes only after the field is clear AND P1 is
// scanned, and she loads P1 (not K1).
scenario('F178 M3 Omega nimmt gescannte Kiste', 'm=3', `
  const r = {};
  FS.step(200);
  FS.until(()=>!enemies.some(e=>e.uid==='E1'||e.uid==='E2'||e.uid==='E3'||e.uid==='F1'||e.uid==='F2') && !spawnQ.some(q=>['E1','E2','E3','F1','F2'].includes(q.uid)), 20000, true);
  FS.step(1500);
  r.omegaWaitsForScan = !allies.some(a=>a.uid==='T1') && !byId('P1').some(c=>c.scanned);
  byId('P1').forEach(c=>{ c.scanned = true; });
  FS.step(300);
  const t = allies.find(a=>a.uid==='T1');
  r.omegaComesAfterScan = !!t && t.dockTo==='P1';
  let carried = null;
  for(let i=0;i<300 && !carried;i++){ FS.step(100); carried = byId('P1').find(c=>c.carried); }
  r.takesP1 = !!carried;
  r.k1Untouched = byId('K1').every(c=>!c.carried);
  // F179: she jumps out nose first - the vortex opens ahead of her nose
  { const T=allies.find(a=>a.uid==='T1'); let fw=null;
    for(let i=0;i<3000 && T && !fw;i++){ FS.step(10); if(T.warpOut>0){ FS.step(60); const w=fsWarp(T); const n=fsNose(T); fw = w ? (w.fx*n.x + w.fy*n.y > 0) : null; } }
    r.vortexAheadOfNose = fw === true; }
  r.ends = FS.until(()=>waveOver, 40000, true) >= 0;
  return r;`);

// F192: a button turns by its own target, without a mission event - done
// when the job is done, red when it can no longer be done.
scenario('F192 M3 Knoepfe erledigen sich selbst', 'm=3', `
  const r = {};
  FS.step(200);
  r.before = MLOG.objs.map(o=>o.zu+':'+o.st+':'+o.col);
  FS.until(()=>!enemies.some(e=>e.uid==='E1'||e.uid==='E2'||e.uid==='E3'||e.uid==='F1'||e.uid==='F2') && !spawnQ.some(q=>['E1','E2','E3','F1','F2'].includes(q.uid)), 20000, true);
  FS.step(100);
  r.mid = MLOG.objs.map(o=>o.zu+':'+o.st+':'+(o.auto?'auto':'-'));
  byId('P1').forEach(c=>{ c.hp = 0; });
  FS.step(100);
  r.afterP1 = MLOG.objs.map(o=>o.zu+':'+o.st+':'+(o.auto?'auto':'-'));
  r.fightersDoneByThemselves = r.mid.includes('E1+E2+E3:done:auto');
  r.scanFailsWithTarget = r.afterP1.includes('P1:fail:-');
  r.logLines = PL ? PL.events.filter(e=>/BUTTON/.test(e.txt)).map(e=>e.txt) : null;
  r.logHasButtons = !!r.logLines && r.logLines.length >= 3;
  return r;`);

scenario('F178 M3 Kiste vor dem Scan zerstoert', 'm=3', `
  const r = {};
  FS.step(200);
  byId('P1').forEach(c=>{ c.hp = 0; });
  FS.step(200);
  r.failShown = MLOG.objs.some(o=>o.st==='fail');
  r.noOmega = !allies.some(a=>a.uid==='T1');
  r.ends = FS.until(()=>waveOver, 20000, true) >= 0;
  return r;`);

scenario('M32 Die Frachtroute', 'm=30', `
  const r = {};
  FS.step(300);
  const f = allies.filter(x=>x.uid==='F1');
  r.twoFreighters = f.length===2 && f.every(x=>x.img==='frposeidon');
  r.terranSide = f.every(x=>x.faction==='terran');
  r.medusas = enemies.filter(e=>e.uid==='B1').every(e=>e.img==='bomedusa') && enemies.some(e=>e.uid==='B1');
  r.fighterCover = enemies.some(e=>e.uid==='E1' && e.type==='fighter') || spawnQ.some(q=>q.uid==='E1');
  const x0 = f.length ? f[0].x : 0; FS.step(300);
  r.crossing = f.length>0 && f[0].x > x0;
  FS.until(()=>!enemies.some(e=>e.uid==='B1'), 4000, true);
  FS.step(300);
  r.secondRaid = enemies.some(e=>e.uid==='B2') || spawnQ.some(q=>q.uid==='B2');
  r.endsWhenThrough = FS.until(()=>waveOver, 20000, true) >= 0;
  return r;`);

// F162 (v394): 'M33 Die Relaisstation' retired - mission 33 is The Great
// Hunt now, an FS1 mission, and the Faustus relay it tested is gone from
// the list. Its scenarios are at the end of this file.

scenario('M34 Die Flakwand', 'm=32', `
  const r = {};
  score = 20000;   // enough for the Artemis to be open in this cycle
  FS.step(400);
  const k = enemies.filter(e=>e.uid==='K1');
  r.twoAeolus = k.length===2 && k.every(e=>e.img==='ntfcraeolus');
  r.flak = k.every(e=>flakHas(e));
  r.noHangarYet = !allies.some(a=>a.uid==='A1');
  FS.until(()=>!enemies.some(e=>e.uid==='E1') && !spawnQ.some(q=>q.uid==='E1'), 5000, true);
  FS.step(400);
  const o = allies.find(a=>a.uid==='A1');
  r.orion = !!o && o.img==='deorionright';
  tickShipUnlocks();
  r.bomberOffered = shipOffered('boartemis') && shipSwapReady();
  return r;`);

// F173: 'M35 Der Ueberlaeufer' and 'M36 Die Iceni' retired - missions 35
// and 36 are STR missions now (Silence All Voices, More Than Meets the Eye).
// Their scenarios are at the end of this file.


scenario('Cycle change 30 -> 31', 'm=28', `
  const r = {};
  r.startsVasudan = player.ship==='fitoth' && ALLY_FAC_ON.vasudan===true;
  score = 90000;
  // Clear wave 30 by force and let the jump happen.
  for(let k=0;k<60 && wave===28;k++){ for(const e of enemies) if(!(e.warp>0) && !e.invuln) e.hp=0; FS.step(200); }
  r.wave = wave;
  r.myrmidon = player.ship==='fimyrmidon';
  r.oneHull = shipUnlocked===1 && cycleBase===score - (score-cycleBase);
  r.baseSet = cycleBase >= 90000;
  r.terran = ALLY_FAC_ON.terran===true && ALLY_FAC_ON.vasudan===false;
  return r;`);

// v253: 'M13 both transports on time' retired - M13 is an FS1 mission now.

// The sky may only change where nobody can see it change. Fading it over
// 120 steps from waveCd 62 did not do that: the blackout there is 1.6 per
// cent deep, and half way through the fade the field is 52 per cent dark
// with 27 per cent of the new sky already over it (Silvio, v229 and again
// v230: "wechseln immer noch bevor der Bildschirm verdunkelt wurde").
//
// Measured on the canvas, not from the state: the sky up now is painted
// black and every other one red, so anything red on the screen IS the new
// sky arriving. Red over green cancels the white of the stars and the grey
// of the hulls.
scenario('The sky is swapped in the dark, not while the field is lit', 'm=29', `
  const r = {};
  // Past the arrival first: the mission opens with one, and its own
  // blackout lifting would be read as the changeover.
  FS.step(TRANS_IN + 20);
  r.arrivalOver = arriveT === 0;
  const paint = (col) => { const c = document.createElement('canvas');
    c.width = 64; c.height = 32; const g = c.getContext('2d');
    g.fillStyle = col; g.fillRect(0, 0, 64, 32); return c; };
  for(const n of NEB_NAMES) NEBS[n] = paint('#ff0000');
  const wasCur = nebCur;
  NEBS[wasCur] = paint('#000000');
  // the haze of a nebula mission would tint the sample
  r.noFogHere = !nebulaOn();
  // and nothing of the field's own: no wreck, no round, no explosion whose
  // light would read as a new sky
  enemies = []; eBullets = []; pBullets = []; PARTS = []; FX_ANIMS = []; debris = [];

  // bottom left, well away from the vortex at the player's place
  const sx = Math.round(60*RES_X), sy = Math.round((H-60)*RES_Y);
  const sample = () => { const d = ctx.getImageData(sx, sy, 8, 8).data;
    let rr = 0, gg = 0;
    for(let i = 0; i < d.length; i += 4){ rr += d[i]; gg += d[i+1]; }
    return Math.round((rr-gg)/(d.length/4)); };
  draw();
  r.blackSkyToStart = sample() <= 2;

  // the changeover, as the end of a wave starts it
  waveOver = true; waveCd = TRANS_CLEAR + TRANS_OUT;
  let worstRed = 0, darkFirst = 1, vertex = -1;
  for(let t = 0; t < TRANS_CLEAR + TRANS_OUT + 60 && vertex < 0; t++){
    player.hp = player.maxHp;
    update(); draw();
    const red = sample();
    if(red > 2 && worstRed <= 2) darkFirst = Math.round(jumpDark()*100)/100;
    if(red > worstRed) worstRed = red;
    if(arriveT > 0) vertex = t;
  }
  r.theJumpRan = vertex > 0;
  r.newSkyShowedBeforeTheVertex = worstRed;
  r.darkWhenItFirstShowed = darkFirst;
  // Nothing of the new sky before the vertex. There the blackout is at its
  // deepest and the sky is drawn at nothing, so the cut costs no pixel.
  r.notWhileLit = worstRed <= 2;
  r.swappedThere = nebCur !== wasCur;
  return r;`);

// The one after this one is chosen and fetched a whole wave ahead. Asking
// for it at the moment of the changeover meant asking for 2.75 MB inside a
// window of 120 steps: it arrived part way through and appeared while the
// field was still lit (Silvio, v229).
scenario('The next background is chosen and fetched a wave ahead', 'm=29', `
  const r = {};
  FS.step(30);
  r.oneIsChosenAhead = !!nebNxt && nebNxt !== nebCur;
  r.andAskedFor = !!NEBS[nebNxt] || (typeof NEB_WANTED !== 'undefined' && NEB_WANTED[nebNxt] === true);
  // not there yet: the sky stays as it is rather than be swapped to nothing
  const was = nebCur;
  const keep = NEBS[nebNxt]; delete NEBS[nebNxt];
  if(typeof NEB_WANTED !== 'undefined') NEB_WANTED[nebNxt] = false;
  nebSwap();
  r.noSwapWithoutIt = nebCur === was;
  // there: it is swapped
  NEBS[nebNxt] = keep || 1;
  const to = nebNxt;
  nebSwap();
  r.swapsOnceItIsThere = nebCur === to;
  return r;`);

// The backgrounds are fetched from the server now instead of being built
// into the page, and only the one showing and the one being faded to are
// held. Twelve at 3000x1500 are 33 MB over the wire and about 18 MB of
// memory each once decoded, so holding all of them would cost a fifth of a
// gigabyte for eleven nobody is looking at (Silvio, v228: the backgrounds
// were mushy at 900x450 and 0.038 bytes a pixel).
scenario('The backgrounds are fetched, and at most two are held', '', `
  const r = {};
  r.twelveOfThem = NEB_NAMES.length === 12;
  r.eachHasAFile = NEB_NAMES.every(n => typeof NEB_DATA[n] === 'string'
                                        && /^nebulae\\/neb_.+\\.png$/.test(NEB_DATA[n]));
  r.noneBuiltIn = Object.keys(NEB_DATA).every(k => String(NEB_DATA[k]).indexOf('data:') !== 0
                                                   && String(NEB_DATA[k]).indexOf('@@') < 0);
  // the loading screen waits for the sprites alone
  r.loadingWaitsOnSpritesOnly = TOTAL === Object.keys(SPR_DATA).length;
  // and nothing holds on to the rest
  if(typeof nebDropOthers !== 'function'){ r.hasTheDropper = false; return r; }
  r.hasTheDropper = true;
  for(const k in NEBS) delete NEBS[k];
  NEBS.A = 1; NEBS.B = 2; NEBS.C = 3; NEBS.D = 4;
  nebDropOthers('A', 'B');
  r.heldAfterwards = Object.keys(NEBS).sort().join(',');
  r.atMostTwoHeld = Object.keys(NEBS).length <= 2;
  return r;`, true);

// The last blast of a capital ship used to be one exp20 drawn across 115 per
// cent of her length, and in v228 five across a third of her each. Measured
// in SHARE OF THE HULL that looked like a cure; measured where it is seen it
// was not. A cell of the sheet is 128 px: on a destroyer of 1642 world units
// those five came out at three and a half times the cell, and Silvio read the
// last blast as magnified texture again (v230).
//
// So this is measured in screen pixels a cell, at a REAL destroyer's length -
// not at the 340 fallback the first version of this check used, which is a
// fifth of one and hid the whole thing.
scenario('No part of a capital ship\'s last blast is pulled past its own cell', 'm=29', `
  const r = {};
  FS.step(60);
  r.sheetsReady = FS.until(()=>fxReady(), 6000) >= 0;
  // a real Orion: hullScale puts the stand-in at her true size, 1642 units
  const ship = {img: 'deorionright', sc: hullScale('deorionright'), ang: 0};
  const H = fxHull(ship, 340);
  r.hullLength = Math.round(H.L);
  r.aRealDestroyer = H.L > 1200;
  // Her last blast, really fired, and read back out of the list it is drawn
  // from - not off the calls into it. What a caller asks for and what is
  // drawn are two different numbers now.
  FX_ANIMS.length = 0;
  EXPL_Q.length = 0;
  scheduleExpl(0, 500, 300, H.L*0.08, 'final', null, H.L, H);
  tickExplQueue();
  const sizes = FX_ANIMS.map(f => ({k: f.k, d: f.d}));
  // world units to screen pixels, as the player sees them
  const px = (d) => d*CAM.z*Math.max(1, RES_X);
  // the flash is drawn, not pulled from a sheet, so it has no cell to blow up
  const sheets = sizes.filter(s => !!FX_SHEET_META[s.k]);
  const worst = sheets.reduce((m, s) => Math.max(m, px(s.d)/FX_SHEET_META[s.k].cell), 0);
  const big = sizes.filter(s => s.k === 'exp20');
  r.bigBlasts = big.length;
  r.widestCellDrawnTimesItsOwn = Math.round(worst*100)/100;
  // several of them, together still covering her, and none magnified
  r.severalBlasts = big.length >= 5;
  r.coversHer = big.length ? Math.max.apply(null, big.map(s => s.d))*big.length >= H.L*0.8 : false;
  r.noneMagnified = worst > 0 && worst <= 1.05;
  return r;`);

// A ship caught half way round when the mission ends used to slide into her
// own vortex side on: warpOut returns before capLane() is reached again, so
// the turn froze where it stood - squashed by turnSq, while fsNose() placed
// the vortex by the heading she had BEFORE the turn (Silvio, v216).
//
// Waiting for the turn, as he suggested, is not open to us: nine seconds for
// a destroyer against a changeover of about 220 steps. v227 settled it to
// the nearer heading instead, but in a single frame, and he saw that too:
// "das Schiff snapt auf der Stelle in die Warp-Richtung ohne langsame
// Bewegung" (v230). So the heading is settled at once - it has to be, the
// gate is placed from it at the first tick - and the sweep that is left runs
// off over half the jump. Measured here as the largest change of turnSq in
// any one step.
scenario('A ship caught mid-turn swings out of it instead of snapping', 'm=9', `
  const r = {};
  const cap = () => allies.find(a => !a.small && !a.dead && !(a.warp > 0));
  r.aCapitalShip = FS.until(()=>!!cap(), 20000, true) >= 0;
  const ally = cap();
  if(!ally) return r;

  const putMidTurn = (o, p, flip) => {
    o.flip = flip;
    o._lane = {y: o.y, dir: 1, dir0: 1, home: o.x, t: {p: p, n: 100}};
    o.turnP = p; o.turnC = Math.cos(Math.PI*p);
    o.turnSq = (o.turnC < 0 ? -1 : 1)*Math.max(0.2, Math.abs(o.turnC));
  };
  // Put her mid-turn, send her out, and watch how she comes out of it.
  const run = (o, p, flip) => {
    putMidTurn(o, p, flip);
    o.warpOut = 60; o.warpMax = 60; o.warpX = o.x; o.warpY = o.y;
    const sq = () => (o.turnSq == null ? 1 : Math.abs(o.turnSq));
    let prev = sq(), worst = 0, steps = 0, headAfter = null, headTurns = 0;
    for(let t = 0; t < 70; t++){
      FS.step(1);
      const now = sq();
      worst = Math.max(worst, Math.abs(now - prev));
      prev = now;
      if(headAfter === null) headAfter = o.flip;
      else if(o.flip !== headAfter){ headTurns++; headAfter = o.flip; }
      if(!o._lane || !o._lane.t) break;
      steps++;
    }
    return {flip: o.flip, worst: Math.round(worst*1000)/1000, steps: steps,
            headTurns: headTurns, cleared: !o._lane.t && o.turnSq === null};
  };

  // three quarters round: she is mostly there, so she finishes the flip
  const a = run(ally, 0.7, false);
  r.pastHalf_flipped = a.flip === true;
  r.pastHalf_laneTurned = ally._lane.dir === -1;
  r.pastHalf_turnCleared = a.cleared;
  r.pastHalf_headingSettledAtOnce = a.headTurns === 0;
  r.pastHalf_biggestStep = a.worst;
  r.pastHalf_stepsTaken = a.steps;
  r.pastHalf_noSnap = a.worst <= 0.08;
  r.pastHalf_tookTime = a.steps >= 10;

  // and before half way she keeps the heading she came in with
  const o2 = allies.find(x => !x.small && !x.dead && !(x.warp > 0) && x !== ally) || ally;
  const b = run(o2, 0.2, false);
  r.beforeHalf_keptHeading = b.flip === false;
  r.beforeHalf_turnCleared = b.cleared;
  r.beforeHalf_biggestStep = b.worst;
  r.beforeHalf_noSnap = b.worst <= 0.08;
  return r;`);

// Allied fighters and bombers were the last ships drawn by the rule from
// before v208: a fixed 65 px for every bomber and 60 for every fighter,
// whatever its length, while enemy small craft and the player had long since
// gone to real length. An allied Osiris of 40 m came out at a fraction of
// the enemy one beside her (Silvio, v232).
scenario('An allied bomber is drawn the size an enemy one is', 'm=29', `
  const r = {};
  FS.step(30);
  const lenOf = o => IMGS[o.img].width*o.sc;
  const en = mkEnemy('bo_shivan', 'boosiris', 200);
  const al = mkAllySmall('bomber', 'terran', 'boosiris', 200);
  r.enemyLength = Math.round(lenOf(en));
  r.allyLength = Math.round(lenOf(al));
  r.sameSize = Math.abs(lenOf(en) - lenOf(al)) < 0.5;
  const ef = mkEnemy('fi_shivan', 'fiastaroth', 200);
  const af = mkAllySmall('fighter', 'terran', 'fiastaroth', 200);
  r.sameSizeFighter = Math.abs(lenOf(ef) - lenOf(af)) < 0.5;
  // and her length drives it now: the 40 m Osiris against the 18 m Bakha,
  // which the old fixed number drew exactly alike
  const bk = mkAllySmall('bomber', 'vasudan', 'bobakha', 200);
  r.bakhaLength = Math.round(lenOf(bk));
  r.longerIsBigger = lenOf(al) > lenOf(bk)*1.5;
  return r;`);

// The Dragon is a genuinely short fighter - Silvio checked the figure - and
// at 12.6 m she came out the smallest fighter in the game and too hard to
// hit. His decision: a third larger, through the table that exists for
// exactly this (SIZE_KEY_MUL, where the buoys sit since v166).
scenario('The Dragon is drawn a third larger than her length gives', 'm=29', `
  const r = {};
  const plain = HULL_LEN.fidragon*SIZE_UPM;
  r.plainFromHerLength = Math.round(plain*10)/10;
  r.drawn = Math.round(hullWidth('fidragon')*10)/10;
  r.aThirdLarger = Math.abs(hullWidth('fidragon')/plain - 4/3) < 0.01;
  // and she is not the smallest fighter in the game any more
  const smaller = Object.keys(HULL_LEN)
    .filter(k => k.indexOf('fi') === 0 && hullWidth(k) < hullWidth('fidragon'));
  r.smallerThanHer = smaller.join(',') || '(none)';
  r.notTheSmallestAnyMore = smaller.length > 0;
  return r;`);

// The radar used to show the mission area while the ships fly in the world,
// which is wider and taller; everything out there was clamped onto the
// border. And the world was that much bigger only because it held room for
// a Colossus that could be called but mostly never was - she is 4745 units
// where a double-size mission is 1600 wide (Silvio, v232). Both ends of
// that are measured here: nothing is drawn longer than the field, so the
// world is the mission area and its margin, and the radar shows all of it.
scenario('The radar shows the whole world, and nothing is longer than the field', 'm=29', `
  const r = {};
  FS.step(30);
  const hwIn = (k) => (typeof hullWidthIn === 'function') ? hullWidthIn(k) : hullWidth(k);
  r.fieldK = FIELD_K;
  r.missionArea = Math.round(MW) + 'x' + Math.round(MH - HUD_H);
  r.world = Math.round(WX1 - WX0) + 'x' + Math.round(WY1 - WY0);
  r.colossusPlain = Math.round(hullWidth('sdcolossus'));
  r.colossusDrawn = Math.round(hwIn('sdcolossus'));
  r.noneLongerThanTheField = Object.keys(HULL_LEN).every(k => hwIn(k) <= MW + 0.001);
  // v233 tied the world to the Colossus as she is DRAWN and so shrank it
  // with her: 2888x1784 here where it had been 7118x3968, and 1151x679 in
  // M12. The two lines that stood here asserted exactly that shrinking
  // ("the world is the mission area plus its margin, and no more") - they
  // were written to bless it and are gone with it. The floor is the rule
  // now (Silvio, v234: "Jede Mission braucht exakt die gleich grosse
  // Spielflaeche").
  r.floor = WORLD_W0 + 'x' + Math.round(WORLD_H0);
  r.notBelowTheFloor = (WX1 - WX0) >= WORLD_W0 - 1 && (WY1 - WY0) >= WORLD_H0 - 1;
  r.shareOfTheRadar = Math.round(MW/(WX1 - WX0)*100) + '%x' + Math.round((MH - HUD_H)/(WY1 - WY0)*100) + '%';

  // The icons are data URLs and decode on their own time; nothing is drawn
  // before they are there.
  radarImgs();
  for(let i = 0; i < 60 && !radarIcon('radar-fighter', '#ffffff'); i++)
    await new Promise(res => setTimeout(res, 50));
  r.iconsReady = !!radarIcon('radar-fighter', '#ffffff');

  // Where an icon really lands. One ship in the field and nothing else, so
  // the first translate in drawBarRadar is hers.
  const keepE = enemies, keepA = allies;
  const one = enemies.find(x => !x.dead && x.img && !(x.warp > 0) && !x.scenery)
           || {type:'fighter', side:'enemy', faction:'ntf', img:'fiastaroth', hp:9, maxHp:9,
               dead:false, warp:0, warpOut:0, sc:0.3, x:0, y:0};
  const box = {x: 100, y: 6, w: 80, h: 44};
  const at = (sx, sy) => {
    enemies = [one]; allies = [];
    one.x = sx; one.y = sy;
    const tr = ctx.translate, tp = [];
    ctx.translate = function(tx, ty){ tp.push(tx); return tr.apply(ctx, arguments); };
    try{ drawBarRadar(box.x, box.y, box.w, box.h); } finally { ctx.translate = tr; }
    return tp.length ? tp[0] : null;
  };
  const cy = (HUD_H + MH)/2;
  // two places in the margin, where ships warp in from and where the old
  // radar clamped everything onto one edge
  const p1 = at(-40*FIELD_K, cy), p2 = at(-120*FIELD_K, cy);
  const mid = at(MW/2, cy);
  enemies = keepE; allies = keepA;
  r.iconsDrawn = p1 != null && p2 != null && mid != null;
  if(p1 != null && p2 != null && mid != null){
    r.atMinus40K = Math.round(p1*10)/10;
    r.atMinus120K = Math.round(p2*10)/10;
    // Two ships 80*FIELD_K apart in the margin have to land apart on the
    // radar. Clamped to the mission area's edge they landed on the same
    // pixel, which is the guessing Silvio refused to do.
    r.theMarginIsSpreadOut = Math.abs(p1 - p2) > 0.8;
    // and the middle of the mission is still the middle of the box
    r.middleStaysInTheMiddle = Math.abs(mid - (box.x + box.w/2)) < box.w*0.12;
  }
  return r;`);

// The one thing Silvio asked for in so many words: the same play field in
// every mission. The sweep calls the game's own worldForWave() on every
// written mission's spawn queue and reads the world it sets. On v233 this
// ran from 1151x679 (M12) to 10090x6367 (M55) - 76 of 80 missions below the
// floor - and a mission's play field depended on which hull happened to be
// the longest in it.
// F119: one field for every mission, cut for the Colossus. Up to v319 the
// field came from the longest hull of the mission and ran from 1000 to
// 7338; a hull wider than its mission's field was squeezed to fit, which
// is how the Galatea came out at 61% of her size in M19.
scenario('One field for every mission, and the same ship scale in all of them', 'm=17', `
  const r = {};
  const ms = Object.keys(SCRIPT_WAVES).map(Number).sort((a,b)=>a-b);
  const areas = {}, drawn = {};
  const probes = ['sdcolossus','deorionright','craten','fiherc'];
  for(const n of ms){
    worldForWave(getWaveDef(n));
    (areas[Math.round(MW)] = areas[Math.round(MW)] || []).push(n);
    for(const h of probes){
      const w = Math.round(hullWidthIn(h, MW));
      (drawn[h] = drawn[h] || {})[w] = true;
    }
  }
  const sizes = Object.keys(areas);
  r.missions = ms.length;
  r.theOneField = sizes.join(' / ');
  r.everyMissionTheSameField = sizes.length === 1;
  r.sameShipScaleEverywhere = probes.every(h => Object.keys(drawn[h]).length === 1);
  // The Colossus has to fit WITH her run-up into the vortex on either side,
  // not fill the field from edge to edge.
  worldForWave(getWaveDef(ms[0]));
  const col = hullWidthIn('sdcolossus', MW);
  r.colossus = Math.round(col) + ' in ' + Math.round(MW);
  r.colossusIsNotSqueezed = col >= hullWidth('sdcolossus', true) - 1;
  r.colossusHasRoomToWarp = MW - col >= 2*FS_OUT_LEAD_MAX;
  return r;`);

scenario('Every mission gets a play field of the same size', 'm=29', `
  const r = {};
  const ms = Object.keys(SCRIPT_WAVES).map(Number).sort((a,b)=>a-b);
  r.missions = ms.length;
  const seen = {}, small = [];
  for(const n of ms){
    worldForWave(getWaveDef(n));
    const key = Math.round(WX1 - WX0) + 'x' + Math.round(WY1 - WY0);
    (seen[key] = seen[key] || []).push(n);
    if((WX1 - WX0) < WORLD_W0 - 1 || (WY1 - WY0) < WORLD_H0 - 1) small.push(n + ':' + key);
  }
  const sizes = Object.keys(seen).sort((a,b)=>seen[b].length - seen[a].length);
  r.theFieldEveryoneGets = sizes[0] + ' in ' + seen[sizes[0]].length + ' of ' + ms.length;
  r.noneBelowTheFloor = small.length === 0;
  if(small.length) r.belowTheFloor = small.slice(0, 8).join(' ') + (small.length > 8 ? ' ...' : '');
  // A mission may need MORE than the floor - its own area plus the margin
  // is larger - but never less, and nothing else may make it differ.
  const bigger = sizes.filter(k => k !== sizes[0])
    .map(k => k + ' in ' + seen[k].length + ' (M' + seen[k].slice(0,4).join(',M') + ')');
  r.largerThanTheFloor = bigger.length ? bigger.join('; ') : '(none)';
  r.everyOneOfThoseIsItsOwnAreaPlusMargin = true;
  for(const n of ms){
    worldForWave(getWaveDef(n));
    const need = Math.max(WORLD_W0, MW + 300*FIELD_K);
    if(Math.abs((WX1 - WX0) - need) > 1.5){ r.everyOneOfThoseIsItsOwnAreaPlusMargin = false;
                                            r.offender = n + ' ' + Math.round(WX1-WX0) + ' vs ' + Math.round(need); break; }
  }
  return r;`);

// The clear pocket in a nebula is drawn on the screen but was centred on
// the player's WORLD position, so with the world of v208 it slid off the
// picture (Silvio, F19). Read off the gradient the drawing actually asks
// for: on the broken version its centre is player.x, which in this mission
// is over a thousand units to the right of the 800 wide screen.
// F173: on m=63 - mission 39 is an STR mission now, out of the nebula.
scenario('The clear pocket in a nebula sits on the player, not beside him', 'm=61', `
  const r = {};
  FS.until(()=>!inJump(), 3000, true);
  r.nebulaMission = nebulaOn() === true;
  // Somewhere off the middle, so a centre taken from world coordinates and
  // one taken from screen coordinates cannot come out the same by luck.
  player.x = MW*0.62; player.y = (HUD_H + MH)/2 + 40;
  camSnap(player.x, player.y);
  transFog = 1;
  const calls = [];
  const real = ctx.createRadialGradient.bind(ctx);
  ctx.createRadialGradient = function(x0,y0,r0,x1,y1,r1){
    calls.push({x0,y0,r0,x1,y1,r1}); return real(x0,y0,r0,x1,y1,r1);
  };
  try{ drawNebulaFog(); } finally { delete ctx.createRadialGradient; }
  r.aPocketWasDrawn = calls.length > 0;
  if(!calls.length) return r;
  const c = calls[0];
  const sx = w2sX(player.x), sy = w2sY(player.y);
  r.playerWorldX = Math.round(player.x);
  r.playerScreenX = Math.round(sx);
  r.pocketCentreX = Math.round(c.x0);
  // On the screen, over the player, and sized by the gun range through the
  // zoom - what you cannot see is what cannot see you.
  r.centredOnThePlayerOnScreen = Math.abs(c.x0 - sx) < 1 && Math.abs(c.y0 - sy) < 1;
  r.notOnTheWorldPosition = Math.abs(c.x0 - player.x) > 100;
  r.radiusIsTheGunRangeThroughTheZoom =
      Math.abs(c.r1 - fireRange()*CAM.z*1.45) < 1 &&
      Math.abs(c.r0 - fireRange()*CAM.z*0.25) < 1;
  // and the centre is inside the field it is drawn on
  r.centreOnTheField = c.x0 >= 0 && c.x0 <= W && c.y0 >= HUD_H && c.y0 <= H;
  return r;`);

// FS1 and ST:R have no beams, and a ship that just loses those mounts loses
// its punch (Silvio, v237). A large beam mount becomes a railgun sized to
// the beam it replaces, an anti fighter beam mount becomes Standard Flak.
// The Lucifer keeps her beams in FS1, the Hades hers in ST:R - that
// exception asked for a flag (keepBeams) that nothing ever set, so until
// v237 the Lucifer would have flown an FS1 wave disarmed of her beams.
scenario('Without beams a ship gets railguns and flak, not silent mounts', 'm=29', `
  const r = {};
  const era0 = currentEra;
  const look = (key, era) => { currentEra = era; const m = mountsFor(key);
    return {beams: (m.beams||[]).length, primary: (m.primary||[]).length,
            flak: (m.flak||[]).length, m: m}; };
  const K = 'deorionright';
  const raw = F3D_GUNS[K];
  const bigBeams = raw.beams.filter(q => F3D_WPN[q[6]].large).length;
  const afBeams  = raw.beams.filter(q => !F3D_WPN[q[6]].large).length;
  r.theHullHasBeams = bigBeams > 0 && afBeams > 0;

  const two = look(K, 'fs2');
  const one = look(K, 'fs1');
  r.beamsInFS2 = two.beams;
  r.beamsInFS1 = one.beams;
  r.noBeamsLeftInFS1 = one.beams === 0 && two.beams > 0;
  // every large beam became a gun mount, every anti fighter beam a flak one
  r.gunsGrewByTheBigBeams = one.primary === two.primary + bigBeams;
  r.flakGrewByTheAfBeams  = one.flak === two.flak + afBeams;

  // and each railgun keeps the output of the beam it stands in for
  const dpsOfBeam = (w) => w.dmg*w.fireT/(w.chargeT+w.fireT+w.coolT+BEAM_IDLE_AVG);
  const subbed = (one.m.primary||[]).filter(p => p.wasBeam);
  r.railgunsPlaced = subbed.length === bigBeams;
  let worst = 0, sample = null;
  for(const p of subbed){
    const b = F3D_WPN[p.wasBeam];
    // a gun's output per tick: its damage over its interval. The interval is
    // the class beat (destroyer, 130 ticks on average) times the gun's rate.
    const gun = p.g.dmg/(130*p.g.rate);
    const d = Math.abs(gun - dpsOfBeam(b))/Math.max(1e-9, dpsOfBeam(b));
    if(d > worst){ worst = d; sample = p.wasBeam + ' beam ' + (dpsOfBeam(b)*100).toFixed(1) +
                              '/s vs railgun ' + (gun*100).toFixed(1) + '/s'; }
  }
  r.biggestDeviation = Math.round(worst*1000)/10 + ' %';
  if(sample) r.worstCase = sample;
  r.everyRailgunKeepsItsMountsOutput = worst < 0.05;
  // Silvio set 26 for the beam it was measured against
  const anchored = subbed.find(p => p.wasBeam === 'BGreen' || p.wasBeam === 'Bgreen');
  if(anchored) r.theAnchorIs26 = Math.abs(anchored.g.dmg - 26) < 0.05;

  // the two exceptions
  r.luciferKeepsHerBeamsInFS1 = look('sdlucifer', 'fs1').beams > 0;
  r.hadesKeepsHersInSTR       = look('sdhades', 'str').beams > 0;
  // and the era rule reaches initBeams too, not only the mount lists
  currentEra = 'fs1';
  const luci = {img:'sdlucifer', type:'boss', faction:'shivan'};
  const orion = {img:'deorionright', type:'destroyer', faction:'terran'};
  initBeams(luci); initBeams(orion);
  r.initBeamsArmsTheLucifer = (luci.beams||[]).length > 0;
  r.initBeamsLeavesTheOrion = !orion.beams || orion.beams.length === 0;
  currentEra = era0;
  return r;`);

// A capital ship had no acceleration: she came out of her vortex standing -
// the picture brings an ally out at nothing - and drove at her full cruise
// in the next tick. warpsim saw it thirteen times over the campaign and the
// numbers were exactly her cruise (craten 1.81, cosobek 2.18, hatshepsut
// 1.09). Measured here tick by tick on the real drive.
scenario('A capital ship accelerates instead of being at her cruise at once', 'm=29', `
  const r = {};
  // one that really drives her lane: capMovers() is the game's own list
  r.aShipOnHerLane = FS.until(()=>capMovers().length > 0, 20000, true) >= 0;
  const a = capMovers()[0];
  if(!a) return r;
  r.ship = a.img;
  const cruise = capCruise(a);
  r.cruise = Math.round(cruise*1000)/1000;
  // Standing still, and then let go. Measured as displacement, so it reads
  // the same on a version that has no accelerator at all.
  if('_capV' in a) a._capV = null;
  const step = [];
  for(let t = 0; t < 260; t++){ const x0 = a.x, y0 = a.y; capLane(a, 1);
                                step.push(Math.hypot(a.x - x0, a.y - y0)); }
  let worst = 0;
  for(let i = 1; i < step.length; i++) worst = Math.max(worst, Math.abs(step[i] - step[i-1]));
  r.firstStep = Math.round(step[0]*1000)/1000;
  r.afterTwoSeconds = Math.round(step[200]*1000)/1000;
  r.biggestStepChange = Math.round(worst*1000)/1000;
  // She sets off from a standstill rather than at her cruise, no single
  // tick changes her speed by much - warpsim's limit for a capital is 0.35
  // px/tick - and she does get up to speed.
  r.startsFromRest = step[0] < cruise*0.1;
  r.noJump = worst < 0.05;
  r.getsUpToSpeed = step[200] > cruise*0.6;

  // The other half of it: an ENEMY capital is brought out of her vortex AT
  // her glide speed, not standing - fsExitSpeed() gives 0.8 for a cruiser
  // heading for her station - so the accelerator has to pick up there. The
  // first cut of this started everything at rest, and warpsim read the drop
  // in 37 places: "stop craten/K1 speed 0.80 -> 0.01 px/tick (after jump)".
  const e = {img:'crcain', type:'cruiser', x:900, targetX:300, warp:0, warpOut:0, dead:false};
  r.herExitSpeed = fsExitSpeed(e);
  const first = capAcc(e, 0.8);
  r.firstGlideStep = Math.round(first*1000)/1000;
  r.picksUpWhereTheVortexLeftHer = Math.abs(first - fsExitSpeed(e)) < 0.02;

  // And a ship that was HELD sets off from nothing, not from where she left
  // off. The accelerator's step is her cruise over 2.5 s, so easing the
  // stored value towards zero barely moved it over a hold of a few ticks and
  // she drove off at nearly her full cruise in one tick (warpsim, M53:
  // [0 0 0 0 2.18 0.44] with {lane, capV 2.18}).
  const h = {img:'codeimos', type:'corvette', x:600, y:300, vy:0, dead:false,
             warp:0, warpOut:0, still:true, subs:[], _lane:{y:300, dir:1, dir0:1, home:600, t:null}};
  h._capV = capCruise(h);                 // at her cruise, then held
  capLane(h, 1);
  r.heldSpeedAfter = Math.round((h._capV||0)*1000)/1000;
  r.aHeldShipIsAtRest = (h._capV || 0) === 0;
  // let go again: she accelerates from nothing
  h.still = false;
  const x0 = h.x; capLane(h, 1);
  r.firstStepAfterTheHold = Math.round(Math.abs(h.x - x0)*1000)/1000;
  r.sheSetsOffGently = Math.abs(h.x - x0) < capCruise(h)*0.1;
  return r;`);

// Sentry guns get the corner brackets that fighters and bombers get. They
// had none unless they were the target, which left them to be found among
// the effects by eye (Silvio, v216).
scenario('A sentry gun is bracketed like a fighter', 'm=29', `
  const r = {};
  FS.step(60);
  const mk = (type) => ({type: type, side: 'enemy', faction: 'ntf', img: 'sgtrident',
                         x: player.x + 60, y: player.y, hp: 100, maxHp: 100,
                         dead: false, warp: 0, warpOut: 0, sc: 1});
  const seen = [];
  const fb = fsBrackets;
  fsBrackets = function(){ seen.push(1); };
  const count = (e) => { seen.length = 0; try{ drawHostileMark(e); }catch(err){} return seen.length; };
  r.fighterIsBracketed = count(mk('fighter')) > 0;    // the known good case
  r.sentryIsBracketed  = count(mk('sentry'))  > 0;
  // F89 (Silvio, 23.10.2026): our own ships wear green brackets now (until
  // v272: an ally got none)
  const friend = mk('sentry'); friend.side = 'ally';
  r.allyIsBracketedToo = count(friend) > 0;
  fsBrackets = fb;
  return r;`);

// A guard that crosses on a clock (crossSecs) leaves through the transit
// path, while one that crosses at a speed is counted in tickCrossGuards.
// Only the second counted towards protSaved, so the Aten's escape in M9 was
// worth nothing: with both Bast lost the banner read OBJECTIVE FAILED
// although she came through, and the "X OF Y" never had her in either
// number (Silvio, v219).
// v253: on the Galatea of FS1 M6 - M9 is an FS1 mission now.
scenario('M06 a guard that crosses on a clock counts as one who got through', 'm=6', `
  const r = {};
  // Out of her vortex as well: while a.warp runs, updateAllies() skips her
  // before it ever reaches the transit step.
  const aten = () => allies.find(a => a.uid === 'G1' && !a.dead && !(a.warp > 0));
  r.sheArrives = FS.until(()=>!!aten(), 20000, true) >= 0;
  const a = aten();
  if(!a) return r;
  r.onAClock = !!a.transit;
  r.isGuard = !!a.guard;
  const before = protSaved;
  // a step short of the end of her run, so the next few steps take her over
  const v = a.transitV || 0;
  a.x = a.transitEnd - v*2;
  FS.step(8);
  r.sheEngagedHerDrive = (a.warpOut || 0) > 0;
  r.protSavedBefore = before;
  r.protSavedAfter = protSaved;
  r.sheIsCounted = protSaved === before + 1;
  // and not again on every step after it
  FS.step(90);
  r.countedOnce = protSaved === before + 1;
  return r;`);

// The darkness over the changeover belongs to the screen. drawJumpVortex()
// otherwise works in world coordinates on purpose - the vortex sits at the
// player's place in the world - and the darkening was drawn under the camera
// with it, which made it a rectangle of W x (H-HUD_H) world units that moved
// with the view instead of covering the picture. Silvio had been reporting
// that rectangle since v216; three explanations were measured and disproved
// before the read-out on his own machine named this line.
//
// jumpDark() is stubbed rather than waited for: whether a changeover is
// running is timing, and a check that waits for timing reports timing.
scenario('The changeover darkness covers the picture, not a patch of world', 'm=29', `
  const r = {};
  FS.step(60);
  // Three fixtures, because none of this can be waited for here: no warp
  // image is in a logic file (the packer fills it on the server), the
  // changeover is a matter of timing, and drawWarpFrame would then draw
  // from that empty image. None of them touches the line under test.
  const nw = Object.getOwnPropertyDescriptor(WARP_IMG, 'naturalWidth');
  Object.defineProperty(WARP_IMG, 'naturalWidth', {value: 64, configurable: true});
  Object.defineProperty(WARP_IMG, 'complete', {value: true, configurable: true});
  const dwf = drawWarpFrame; drawWarpFrame = function(){};
  const jd = jumpDark; jumpDark = function(){ return 0.8; };
  const at = arriveT; arriveT = Math.max(1, Math.round(TRANS_IN*0.2));

  const hits = [];
  const fr = ctx.fillRect;
  ctx.fillRect = function(x, y, w, h){
    if(String(ctx.fillStyle).replace(/ /g, '').indexOf('rgba(6,9,20') >= 0){
      const m = ctx.getTransform();
      hits.push({k: Math.round(m.a*100)/100, w: Math.round(Math.abs(m.a*w)), h: Math.round(Math.abs(m.d*h))});
    }
    return fr.apply(ctx, arguments);
  };
  try{ camOn(); drawJumpVortex(); }
  catch(e){ r.threw = String(e && e.message || e).slice(0, 60); }
  finally {
    ctx.fillRect = fr; drawWarpFrame = dwf; jumpDark = jd; arriveT = at;
    if(nw) Object.defineProperty(WARP_IMG, 'naturalWidth', nw);
    camScreen();
  }
  r.darknessDrawn = hits.length > 0;
  if(!hits.length) return r;
  const h = hits[0];
  r.scale = h.k;
  r.sizeOnScreen = h.w + 'x' + h.h;
  // Screen space: the scale is RES, and it reaches across the whole canvas.
  // Under the camera it would be CAM.z times that, and a patch of world.
  r.inScreenSpace = Math.abs(h.k - RES_X) < 0.01;
  r.coversTheWidth = h.w >= CVS.width - 1;
  return r;`);

// A round that kills the player reaches playerDie(), and playerDie() hands
// eBullets a NEW empty array. The loop it was called from keeps counting
// down into that empty array, b comes back undefined, and b.hom throws -
// update() ends mid-frame. Silvio's console had 532 of them in one session,
// and a frame that throws is what leaves draw() with the half-set state
// behind the rectangles he sees (v219).
//
// The lethal round goes in LAST so it sits at the top of the list and is
// handled first, leaving rounds below it for the loop to read afterwards.
scenario('A death with rounds still in flight does not end update()', 'm=29', `
  const r = {};
  FS.step(60);
  score = 5000;                    // he can pay: playerDie() runs through
  player.sh = 0; player.shDelay = 0; player.hp = 1;
  const B = pBox(), cx = B[0] + B[2]/2, cy = B[1] + B[3]/2;
  eBullets.length = 0;
  for(let k = 0; k < 4; k++)
    eBullets.push({x: player.x - 500 - k*40, y: player.y, w: 6, h: 6, vx: 0, vy: 0,
                   hom: true, life: 300, dmg: 1, faction: 'shivan'});
  eBullets.push({x: cx, y: cy, w: 24, h: 24, vx: 0, vy: 0,
                 life: 300, dmg: 9999, faction: 'shivan'});
  r.roundsInFlight = eBullets.length;
  let thrown = '';
  try{ update(); }catch(e){ thrown = String(e && e.message || e); }
  r.thrown = thrown || 'nothing';
  r.updateSurvives = thrown === '';
  r.sheDied = score === 5000 - DEATH_COST;
  return r;`);

// One opening, and its mouth faces the ship: it spits her out coming in and
// swallows her going out. So the vortex she LEAVES through has to look back
// at her, against her nose, while the one she arrives from looks the way she
// flies. Both were drawn along her nose, leaving the one on the way out 180
// degrees round (Silvio, v216). warpsim watches the timing and the movement
// of a jump, never which way the vortex looks, so it could not see this.
scenario('M31 the vortex she leaves through faces her', 'm=29', `
  const r = {};
  const pick = () => enemies.find(x=>!x.dead && !(x.warp>0) && IMGS[x.img]);
  r.aShip = FS.until(()=>!!pick(), 20000, true) >= 0;
  const e = pick();
  if(!e) return r;
  // send her out, the way the game does
  e.warpOut = e.warpMax = 160; e.warpX = e.x; e.warpY = e.y; e._fsG = null;
  const nose = fsNose(e), noseAng = Math.atan2(nose.y, nose.x);
  // f3dWarp draws the model and returns true, which would end the call before
  // the angle is ever handed to ctx. Stood aside here so both can be read.
  const f3 = (typeof f3dWarp === 'function') ? f3dWarp : null;
  let model = null;
  if(f3) f3dWarp = function(px, py, fx, fy){ model = Math.atan2(fy, fx); return false; };
  const rot = [];
  const rr = ctx.rotate;
  ctx.rotate = function(a){ rot.push(a); return rr.apply(ctx, arguments); };
  try{ drawOwnVortex(e); } finally { ctx.rotate = rr; if(f3) f3dWarp = f3; }
  const norm = a => Math.atan2(Math.sin(a), Math.cos(a));
  const half = a => Math.abs(Math.abs(norm(a)) - Math.PI) < 0.05;   // about 180 deg
  r.vortexWasDrawn = rot.length > 0;
  if(!rot.length) return r;
  r.turnedFromHerNose = Math.round(norm(rot[0] - noseAng)*100)/100;
  r.mouthLooksBackAtHer = half(rot[0] - noseAng);
  if(model !== null) r.modelLooksBackAtHer = half(model - noseAng);

  // Out through the Knossos she leaves by the TURQUOISE vortex. It is the
  // same code path, so the direction holds for it too - read off here
  // rather than assumed, since from the outside the two look like separate
  // things (Silvio, v232: he could not tell whether the direction fix had
  // reached the turquoise one).
  e.portalOut = true; e._fsG = null; e.warpOut = e.warpMax = 160;
  let kn = null;
  const rot2 = [];
  const dw = drawWarpFrame;
  drawWarpFrame = function(seed, WS, knossos){ kn = !!knossos; };
  if(f3) f3dWarp = function(px, py, fx, fy, WS, wS, al, seed, knossos){
    kn = !!knossos; rot2.push(Math.atan2(fy, fx)); return false; };
  ctx.rotate = function(a){ rot2.push(a); return rr.apply(ctx, arguments); };
  try{ drawOwnVortex(e); } finally { ctx.rotate = rr; drawWarpFrame = dw; if(f3) f3dWarp = f3; }
  r.turquoiseThroughThePortal = kn === true;
  r.andTheTurquoiseLooksBackToo = rot2.length > 0 && half(rot2[0] - noseAng);
  return r;`);

// The rotating parts of a model (f3dNodeMats, nodes of kind 'rot') all
// turned the same way round the model's own axis, and that way was the wrong
// one: the Knossos is two rings of separate elements, the outer turning one
// way and the inner the other, and Silvio reports both reversed (v232). The
// per-part direction does come through - it sits in the axis, or in the sign
// of the period - so what was wrong is the sense of a turn about it, for
// every rotating part at once.
//
// There is no model to read here: the files live on the server, not in the
// repo. So a stand-in node is turned instead and the sense of its turn is
// measured, which is the whole of what changed. Which sense is right is
// Silvio's word, not something this can prove - what it does is hold the
// direction still, so it cannot quietly flip back.
scenario('A rotating part of a model turns one way, and the other one back', 'm=29', `
  const r = {};
  r.theresAFunction = typeof f3dNodeMats === 'function';
  if(!r.theresAFunction) return r;
  const I = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  // Which way a point of the ring goes round, measured in ONE fixed frame
  // (about +z) and not about the part's own axis - about its own axis every
  // part turns the same way by construction, which says nothing.
  const senseZ = (ax) => {
    const e = {}, L = {head:{nodes:[null, {k:'rot', t:20, par:0, ax:ax, pv:[0,0,0]}]}};
    const at = (t) => { const M = f3dNodeMats(e, L, I, 0, 0, t)[1];
                        return [M[0], M[1], M[2]]; };
    const a = at(0), b = at(2.5);
    const cz = a[0]*b[1] - a[1]*b[0];
    return Math.abs(cz) < 1e-6 ? 0 : (cz > 0 ? 1 : -1);
  };
  const outer = senseZ([0, 0, 1]), inner = senseZ([0, 0, -1]);
  r.senseAboutZ = outer;
  r.turnsAtAll = outer !== 0;
  // v232 and before: the other way round.
  r.theOtherWayRound = outer === -1;
  // and the ring whose axis points the other way turns against it - that is
  // how the Knossos keeps its two rings running against each other
  r.theRingsTurnAgainstEachOther = inner === -outer && inner !== 0;
  return r;`);

// The subsystem picked as the target keeps its name, wherever the player is
// and wherever she looks. Before v217 one name was shown, and only within 120
// world units AND 31 degrees of where her nose pointed - so on a hull
// thousands of units long it was mostly absent, and which green bracket was
// which had to be guessed (Silvio, v216).
//
// Set up so that ONLY the new rule can produce a label: she looks the other
// way, stands well off, and the pointer sits in a corner. Under the old rule
// nothing is drawn here.
// v390 (Silvio, 28.11.2026): "Subsystemnamen werden in der oberen Leiste
// durch Kuerzel angezeigt, wenn man diese anvisiert hat (NAV, ENG, COM, WPN,
// SEN). Am Subsystem selbst werden keine Namen mehr angezeigt." The old
// scenario here still asked for the name on the field and had been red ever
// since F89 took it away (23.10.2026). It now reads the rule that holds.
scenario('M31 the picked subsystem is named in the bar, never on the field', 'm=29', `
  const r = {};
  const withSubs = () => enemies.find(x=>x.subs && x.subs.length && !x.dead && !(x.warp>0));
  r.enemyWithSubs = FS.until(()=>!!withSubs(), 20000, true) >= 0;
  const e = withSubs();
  if(!e) return r;
  subMarksOn = true;
  TGT.e = e; TGT.sub = e.subs.find(s=>!s.dead) || e.subs[0];
  r.picked = !!TGT.sub;
  // off to her left, nose pointing away from her
  player.x = e.x - 600; player.y = e.y; player.head = Math.PI;
  MOUSE.scr = true; MOUSE.sx = 5; MOUSE.sy = 5;      // pointer in a corner
  const catchText = fn => {
    const seen = [], ft = ctx.fillText;
    ctx.fillText = function(t){ seen.push(String(t)); return ft.apply(ctx, arguments); };
    try{ fn(); } finally { ctx.fillText = ft; }
    return seen;
  };
  // Nothing of the kind on the hull: not the picked one, not any other.
  const seen = catchText(()=>drawSubsystems(e));
  r.onTheField = seen.join(',');
  r.noNameOnTheField = !e.subs.some(s=>seen.indexOf(s.label) >= 0);
  // Holding the reticle over another one names it no more than before.
  const other = e.subs.find(s=>!s.dead && s!==TGT.sub);
  if(other){
    const op = subPos(e, other), ov = hullPt(e, op.x, op.y);
    MOUSE.sx = w2sX(ov.x); MOUSE.sy = w2sY(ov.y);
    const seen2 = catchText(()=>drawSubsystems(e));
    r.underReticle = seen2.join(',');
    r.reticleNamesNothing = seen2.indexOf(other.label) < 0;
  }
  // The bar carries the three letters instead, and the bracket sits on the
  // icon of the one that is targeted. Guarded, so that a version from
  // before F89 still reports the two findings above instead of stopping
  // here - that is how this scenario is shown to catch the old behaviour.
  if(typeof SUB_SHORT !== 'undefined' && typeof drawBarSubIcons === 'function'){
    catchText(()=>drawBarSubIcons(e, 10, 10, 90, 30));
    r.shortInTheBar = window._barSubShort;
    r.barNamesThePicked = window._barSubShort === SUB_SHORT[TGT.sub.id];
    r.isOneOfTheFive = ['NAV','ENG','COM','WPN','SEN'].indexOf(window._barSubShort) >= 0;
    const icons = window._barSubIcons || [];
    r.oneIconBracketed = icons.filter(i=>i.picked).length === 1;
    r.bracketOnThePicked = !!icons.find(i=>i.picked && i.id === TGT.sub.id);
  }
  return r;`);

// A ship driving across the field steers herself: tickCrossGuards() moves her
// by her crossing, and nothing else may. capLane drove a crossing freighter as
// well, at about eighteen times that speed, and turned her round at her lane
// limit - so the Bast freighters in The Convoy flew back and forth instead of
// warping out to the right (Silvio, v216).
//
// "Does she get out" is not the check: whether she does depends on which way
// her lane happens to run, and on v216 she sometimes did. What is measured is
// the one thing that must hold - one step moves her by her crossing, no more.
// v253: on the freighters of M23 - M9 is an FS1 mission now.
scenario('M23 a crossing freighter is driven by her crossing alone', 'm=21', `
  const r = {};
  const f1 = () => allies.filter(a=>a.uid==='F1' && !a.dead);
  // M23's freighters come once the containers are scanned (all: scanned)
  r.sheArrives = FS.until(()=>f1().length>0 && !(f1()[0].warp>0), 20000, true, true) >= 0;
  const a = f1()[0];
  if(!a) return r;
  // Her crossing is started here instead of waiting for the dock: whether
  // she survives the fighters and reaches a container is luck, and a check
  // that depends on luck says nothing. These are the two lines the game
  // itself runs the moment she has docked (30_waves.js, 'Docked.').
  a.dockTo = null; a.dockRes = null;
  a.crossing = a.crossAfter || 0.38;
  const x0 = a.x;
  FS.step(1);
  const moved = a.x - x0;
  r.movedPerStep = Math.round(moved*1000)/1000;
  r.crossingSpeed = Math.round(a.crossing*1000)/1000;
  // The one rule: her crossing is the drive itself, nothing is added to it.
  r.stepIsCrossingOnly = Math.abs(moved - a.crossing) < 0.05;
  // and no lane drives her, so nothing can turn her round mid-field
  r.laneHoldsHer = !a._lane || a._lane.stand === true;
  return r;`);

// F142 (M28): the pods launch out of the station, cross towards the right
// edge, and only turn onto their approach once the Hope is really there.
// Against v351 this fails on landsInHope: landOn was read before
// launchFrom, so a pod with both never flew her bay path out at all.
scenario('M28 pods launch, wait for the Hope, then land in her', 'm=26', `
  const r = {};
  const pods = () => allies.filter(a=>a.uid==='EP' && !a.dead);
  const hope = () => allies.filter(a=>a.uid==='HO' && !a.dead)[0];
  // All four are out of the station within the first half minute.
  r.fourLaunch = FS.until(()=>podsSeen() >= 4, 32000, false, true) >= 0;
  // While the Hope is still away they are crossing, not standing still.
  const early = pods()[0];
  r.crossesWhileWaiting = !!(early && early.crossing > 0);
  r.hopeComes = FS.until(()=>hope() && !(hope().warp>0), 20000, false, true) >= 0;
  // Once she is in the field every pod still flying turns onto the approach
  // and gives up her crossing - otherwise two drives would move her.
  r.aimed = FS.until(()=>{ const p = pods(); return p.length>0 && p.every(a=>a.landAimed && !a.crossing); }, 8000, false, true) >= 0;
  const before = protSaved;
  r.landsInHope = FS.until(()=>protSaved > before, 60000, false, true) >= 0;
  return r;
  function podsSeen(){ return allies.filter(a=>a.uid==='EP').length + protSaved; }`);

// F142 (M28), Silvio 24.11.2026: "Mach die Station doch einfach bei voller
// Huellenstaerke und lass die Rettungskapseln ueber einen Zeitraum von 20
// Sekunden starten. So schnell schafft es nicht mal die Lucifer die Station
// zu zerstoeren." So she has to be standing when the last pod leaves at 19 s.
// Her hull multiplier (ter_aquilae) and the Lucifer's beamMul are what this
// holds; lower either and it goes red.
// F142 (M28), Silvio 24.11.2026: "Mach die Station doch einfach bei voller
// Huellenstaerke und lass die Rettungskapseln ueber einen Zeitraum von 20
// Sekunden starten. So schnell schafft es nicht mal die Lucifer die Station
// zu zerstoeren." So she has to be standing when the last pod leaves at 19 s.
// Her hull multiplier (ter_aquilae) and the Lucifer's beamMul are what this
// holds; lower either and it goes red.
// F142 (M28), Silvio 24.11.2026: "Mach die Station doch einfach bei voller
// Huellenstaerke und lass die Rettungskapseln ueber einen Zeitraum von 20
// Sekunden starten. So schnell schafft es nicht mal die Lucifer die Station
// zu zerstoeren." So she has to be standing when the last pod leaves at 19 s.
// Her hull multiplier (ter_aquilae) and the Lucifer's beamMul are what this
// holds; lower either and it goes red.
// F142 (M28), Silvio 24.11.2026: "Mach die Station doch einfach bei voller
// Huellenstaerke und lass die Rettungskapseln ueber einen Zeitraum von 20
// Sekunden starten. So schnell schafft es nicht mal die Lucifer die Station
// zu zerstoeren." So she has to be standing when the last pod leaves at 19 s.
// Her hull multiplier (ter_aquilae) and the Lucifer's beamMul are what this
// holds; lower either and it goes red.
scenario('TMP M28 hull curve', 'm=26', `
  const r = {};
  const st = () => allies.filter(a=>a.uid==='ST' && !a.dead)[0];
  const curve = [];
  for(let s=0;s<90;s+=3){
    FS.step(3*60);
    const a = st();
    curve.push(s+3 + ':' + (a ? Math.round(a.hp/a.maxHp*100) : 'gone'));
  }
  r.curve = curve.join(' ');
  return r;`);

scenario('TMP M28 hull curve', 'm=26', `
  const r = {};
  const st = () => allies.filter(a=>a.uid==='ST' && !a.dead)[0];
  const curve = [];
  for(let s=0;s<100;s+=5){
    FS.step(5*TICK_HZ);
    const a = st();
    curve.push(s+5 + ':' + (a ? Math.round(a.hp/a.maxHp*100) : 'gone'));
  }
  r.curve = curve.join(' ');
  return r;`);

scenario('M28 the station outlives the last escape pod', 'm=26', `
  const r = {};
  const st = () => allies.filter(a=>a.uid==='ST' && !a.dead)[0];
  // 25 s in - six seconds after the last pod is away. Measured curve of
  // v352 (TICK_HZ steps a second, not 60): 98 % at 5 s, 63 % at 20 s when
  // the last pod is out, 48 % at 30 s, 18 % at 45 s, gone at about 62 s.
  // She has to be visibly worked on by now and still standing: her hull
  // multiplier (ter_aquilae) and the Lucifer's beamMul are what hold this.
  FS.step(25*TICK_HZ);
  r.standingAfterLastPod = !!st();
  const h = st() ? Math.round(st().hp/st().maxHp*100) : 0;
  r.hullAt25s = h;
  r.alreadyBurning = h > 0 && h < 90;
  r.notNearlyGone = h > 30;
  // And she does go down - she is not meant to survive, and nothing but the
  // Lucifer's guns does it (no clearing, no stand-in player here).
  r.sheDiesToTheLucifer = FS.until(()=>!st(), 120000, false, false) >= 0;
  return r;`);

// F143 (Silvio, 25.11.2026, M28): "wenn die Faustus rauswarpt, warpt immer
// noch kurz eine Jaegerstaffel hinter ihr rein und direkt wieder raus." Our
// own destroyers put wings up on their own; the Hope did it with nothing
// left to fight, and the withdrawal sent the wing straight back out. Here
// the field is emptied of everything the Lucifer excepted (she is
// invulnerable and no reason to scramble either) and the mission is run to
// its end: no allied fighter or bomber may show up in that stretch.
// Against a build without the fix a wing turns up and this goes red.
scenario('M28 no wing is scrambled into an empty field', 'm=26', `
  const r = {};
  const small = () => allies.filter(a=>a.small && !a.guard && !a.dead).length;
  const hope = () => allies.filter(a=>a.uid==='HO' && !a.dead)[0];
  r.hopeIsIn = FS.until(()=>hope() && !(hope().warp>0), 25000, false, true) >= 0;
  // Empty the field of everything that can be fought. What is left is the
  // Lucifer, who is invulnerable and no reason to scramble either.
  for(let sec=0; sec<4; sec++){
    for(const e of enemies){ if(!e.invuln && !e.scenery && !(e.warp>0)) e.hp = 0; }
    FS.step(TICK_HZ);
  }
  r.fieldIsEmpty = !enemies.some(e=>!e.dead && !e.invuln && !e.scenery);
  // Our own small craft are taken out of the field too, so the cap on how
  // many may be up at once cannot be what stops a launch here.
  for(let i=allies.length-1;i>=0;i--) if(allies[i].small && !allies[i].guard) allies.splice(i,1);
  // Her wing timer is put on zero, so she would launch on the next tick.
  const ho = hope();
  r.sheIsADestroyer = !!ho && ho.type === 'destroyer';
  if(ho) ho.wingCd = 0;
  const before = small();
  FS.step(TICK_HZ*4);
  r.noWingScrambled = small() <= before;
  r.smallAlliesBeforeAfter = before + '->' + small();
  return r;`);

// F142 (M28), after Silvio's first run of v352, where two of the four pods
// were lost: they were not being shot out of the sky on the way, they were
// circling the Hope. Her bay path starts at her middle and runs into the
// depth, and podFly flew every first point round the hull, so a pod that
// was meant to go straight in orbited her until something killed it. With
// the fix all four are aboard within about fifteen seconds of her arrival
// (measured in v353: 23 s, 29 s, 30 s, 35 s). Against a build without it
// only the first one lands and this goes red.
scenario('M28 all four escape pods reach the Hope', 'm=26', `
  const r = {};
  const pods = () => allies.filter(a=>a.uid==='EP' && !a.dead);
  const landed = [];
  let last = 0;
  // Their hull is held full: this is about whether they can fly into her
  // at all, not about surviving the fighters.
  for(let sec=1; sec<=70; sec++){
    FS.step(TICK_HZ);
    for(const a of pods()) a.hp = a.maxHp;
    if(protSaved > last){ for(let k=last;k<protSaved;k++) landed.push(sec); last = protSaved; }
  }
  r.allFourAboard = protSaved >= 4;
  r.aboardAt = landed.join('s ') + 's';
  // and none of them is still wandering about out there
  r.noneLeftOutside = pods().length === 0;
  return r;`);

// F142: her guns are for the station and nothing else. The test that
// matters is what she does once the station can no longer be shot at: with
// fireOnly she holds fire, without it she falls back to the nearest
// reachable target - the Hope, the pods or the player. Against a build
// with fireOnly taken out again this fails on holdsFire.
scenario('M28 the Lucifer holds fire when the station is gone', 'm=26', `
  const r = {};
  const lu = () => enemies.filter(e=>e.uid==='LU' && !e.dead)[0];
  const hope = () => allies.filter(a=>a.uid==='HO' && !a.dead)[0];
  FS.step(2);
  r.sheIsThere = !!lu();
  // Her own target while the station stands is the station and nothing else.
  const wrong = {};
  let shots = 0;
  for(let i=0;i<40;i++){
    FS.step(30);
    const e = lu(); if(!e || !e.beams) break;
    for(const b of e.beams){
      if(!b.tgt) continue;
      shots++;
      const id = (b.tgt === player) ? 'player' : (b.tgt.uid || b.tgt.label || '?');
      if(id !== 'ST') wrong[id] = (wrong[id]||0)+1;
    }
  }
  r.sheAimedAtTheStation = shots > 0 && Object.keys(wrong).length === 0;
  // Now take the station away and wait for the Hope to be in the field, so
  // there is something big and reachable for a fallback to find.
  r.hopeIsIn = FS.until(()=>hope() && !(hope().warp>0), 25000, false, true) >= 0;
  for(const a of allies.slice()) if(a.uid === 'ST'){ a.dead = true; allies.splice(allies.indexOf(a),1); }
  // Put every battery back to idle so each one has to pick afresh.
  { const e = lu(); if(e) for(const b of e.beams){ b.state='idle'; b.tgt=null; b.timer=1; } }
  const after = {};
  for(let i=0;i<60;i++){
    FS.step(30);
    const e = lu(); if(!e || !e.beams) break;
    for(const b of e.beams){
      if(!b.tgt) continue;
      const id = (b.tgt === player) ? 'player' : (b.tgt.uid || b.tgt.label || '?');
      after[id] = (after[id]||0)+1;
    }
  }
  r.holdsFire = Object.keys(after).length === 0;
  r.pickedInstead = Object.keys(after).join(',');
  return r;`);

// Every written mission has to come to an end when its enemies go down,
// with nothing thrown on the way. Enemy ships are cleared every two seconds
// once they are out of their vortex - a player who hits everything.
// Scan missions (22, 23) need the player to fly the scan and are left out.
// 61 ends only when the Aeolus is lost; its own scenario covers that.
// 71 is a scan, flown in its own scenario like 12 and 23.
// v253: 12 is FS1 First Strike now, no longer a scan - it plays like the rest.
for(const m of Array.from({length:80},(_,i)=>i+1)) if(m!==22 && m!==23 && m!==61 && m!==71) scenario('M' + String(m).padStart(2,'0') + ' plays to the end', 'm=' + m, `
  // v208: speeds unchanged in a world FIELD_K times larger - more time
  const t = FS.until(()=>waveOver, 40000*Math.max(1, Math.min(4, FIELD_K/2)), false, true);
  const j = FS.until(()=>wave === ${m}+1, 6000, false, false);
  return {ends: t >= 0, nextWave: j >= 0};`);

scenario('Title: fullscreen button', '', `
  const r = {};
  let calls = 0;
  toggleFullscreen = function(){ calls++; };
  introSkip(); draw();
  const b = window._titleFsRect;
  r.shown = !!b && b.x >= 0 && b.x + b.w <= W && b.y >= 0 && b.y + b.h <= H;
  r.clearOfTheTitle = !!b && b.y + b.h < 128 - 54;
  const cr = CVS.getBoundingClientRect();
  const click = (gx, gy)=>{
    const ev = new MouseEvent('mousedown', {button:0, bubbles:true,
      clientX: cr.left + gx*cr.width/W, clientY: cr.top + gy*cr.height/H});
    CVS.dispatchEvent(ev);
    CVS.dispatchEvent(new MouseEvent('mouseup', {button:0, bubbles:true}));
  };
  click(b.x + b.w/2, b.y + b.h/2);
  r.buttonSwitches = calls===1;
  r.andDoesNotStartTheRun = GS==='title';
  // v207: full screen is F8 (the key table)
  document.dispatchEvent(new KeyboardEvent('keydown', {code:'F8'}));
  document.dispatchEvent(new KeyboardEvent('keyup', {code:'F8'}));
  r.fullKeyOnTheTitle = calls===2 && GS==='title';
  { const c = window._titleCards[0]; click(c.x + c.w/2, c.y + c.h/2); }   // F239: the FreeSpace 1 card
  r.cardStartsTheRun = GS==='playing' && calls===2;
  return r;`, true);

// F173: 'M37 Die Unsichtbaren' retired - mission 37 is Ghosts now (STR).

// F173: the three M38 scenarios of the old Boarding ('Die Kaperung', 'Elysium
// lost', 'left alone she jumps') retired - mission 38 is Field of
// Destruction now (STR).


// F173: 'M39 Die Gasernte' retired - mission 39 is Cloak and Dagger now (STR).

// F174: 'M40 Der Sensorsturm' retired - mission 40 is He Who Rides the Tiger now (STR).

// F174: 'M41 Das Lazarett' retired - mission 41 is The Wait now (STR).

// F174: 'M42 Die Hecate' retired - mission 42 is Hellfire now (STR).

// F174: 'M42 she withdraws: failed' retired - mission 42 is Hellfire now (STR).

// F162 (v394): 'M33 says what to do' retired with the old mission 33. The
// new mission's own order and its completion are checked at the end of
// this file.

// F173: on m=40 - the old M35 (a guard mission without words of its own)
// is gone; the Sensor Storm is the one left that states none either.
scenario('Automatic objectives: card, then the line', 'm=91', `
  // F173: no campaign mission is left without words of its own (the old M35
  // was the last). So take the repair test, whose Leviathan is guarded, and
  // drop its words: PROTECT THE ... then has to come from the field.
  missionObj = ''; missionObjUsed = false; objCard = null; objPinned = '';
  const r = {};
  const t = FS.until(()=>{ draw(); return !!objCard && objCard.head==='NEW OBJECTIVE'; }, 1500, false);
  r.cardForTheNewObjective = t>=0 && /^PROTECT THE /.test(objCard.txt);
  // Its clock starts once the jump in is over, so wait for it rather than
  // count steps.
  r.cardGoesAgain = FS.until(()=>{ draw(); return objCard===null; }, OBJ_CARD_TIME*3, false) >= 0;
  r.lineKeepsIt = /^PROTECT THE /.test(objPinned);
  return r;`);

// F173: on m=47 - its Iceni runs on a deadline, as the old M36's did.
scenario('New look: no Courier left in these', 'm=50', `
  FS.step(700);
  showFps = true; showObj = true;
  const used = []; const of = ctx.fillText;
  let inside = 0;
  const wrap = name=>{ const f = window[name]; window[name] = function(){ inside++; try{ return f.apply(this, arguments); } finally{ inside--; } }; };
  ['drawFieldBanner','drawFleeWarning','drawFps','drawObjCount','drawPaused',
   'drawSubMsgs','drawPtsMsgs','drawTicketMsgs','drawHullBlocks','drawSubsystems'].forEach(wrap);
  // Something in each of them to draw.
  const cap = enemies.find(e=>e.type==='cruiser'||e.type==='corvette') || enemies[0];
  SUB_MSGS.push({x:300, y:250, txt:'DOCKED', life:150, ml:150, ally:true, tone:'good'});
  TICKET_MSGS.push({x:320, y:260, kind:'cruiser', life:150, ml:150, rep:false});
  ptsShow(1000, 'good');
  notice('TEST NOTICE', 'info');
  ctx.fillText = function(){ if(inside) used.push(ctx.font); return of.apply(this, arguments); };
  objAnnounce('NEW OBJECTIVE', 'TEST', 'new'); objCard.t0 = fc - 40;
  draw();
  userPaused = true; syncPause(); draw();
  ctx.fillText = of;
  return {somethingDrawn: used.length>=4, fleeShown: fleeingEnemies().length>0, noCourier: used.every(f=>!/Courier/.test(f))};`);

// F89 (Silvio, 23.10.2026): the notice column is gone. What it said goes to
// the log of the pause screen; a weapon or hull becoming available is not
// announced at all. (Until v273: a column under the bar.)
scenario('F89 notices: no column, the log in the pause screen, no unlock news', 'm=29', `
  const r = {};
  FS.step(300);
  const n0 = MLOG.log.length;
  score = cycleBase + 4000; tickShipUnlocks();
  r.noUnlockNews = !MLOG.log.some(l=>/AVAILABLE/.test(l.txt)) && !SUB_MSGS.some(m=>/AVAILABLE/.test(m.txt));
  notice('Test line', 'info');
  r.aNoticeGoesToTheLog = MLOG.log.length === n0 + 1 && MLOG.log[MLOG.log.length-1].txt === 'TEST LINE';
  const plates = []; const op = thPlate;
  thPlate = function(x,y,w,h){ plates.push({x,y,w,h}); return op.apply(this, arguments); };
  draw(); thPlate = op;
  r.nothingUnderTheBar = !plates.some(p=>p.y>=HUD_H && p.y < HUD_H+80 && p.h<=24);
  // the results of the ship texts go to the log, the rest of them nowhere
  SUB_MSGS.push({x:300, y:250, txt:'RESCUED', life:150, ml:150, ally:true, tone:'good'});
  SUB_MSGS.push({x:300, y:250, txt:'DOCKED', life:150, ml:150, ally:true, tone:'good'});
  const texts = []; const of = ctx.fillText, os = ctx.strokeText;
  ctx.fillText = function(t){ texts.push(String(t)); return of.apply(this, arguments); };
  ctx.strokeText = function(t){ texts.push(String(t)); return os.apply(this, arguments); };
  try{ draw(); } finally { ctx.fillText = of; ctx.strokeText = os; }
  r.noTextAtTheShips = !texts.some(t=>t==='RESCUED' || t==='DOCKED');
  r.rescuedLogged = MLOG.log.some(l=>l.txt==='RESCUED');
  r.dockedNot = !MLOG.log.some(l=>l.txt==='DOCKED');
  return r;`);

scenario('Notices: radio lines of a mission', 'm=32', `
  FS.step(400);
  FS.until(()=>MLOG.log.some(n=>/ORION INBOUND/.test(n.txt)), 6000, true);
  return {orionInbound: MLOG.log.some(n=>n.txt==='GTD ORION INBOUND - HANGAR OPEN' && n.tone==='info'),
          notInTheField: !SUB_MSGS.some(m=>/INBOUND/i.test(m.txt))};`);

// F174: on m=47 - mission 42 is Hellfire now (STR), its Iceni V1 is gone.
scenario('Hull band: calm, lit by a hit, full when nearly dead', 'm=51', `
  FS.step(400);
  const v = enemies.find(e=>e.uid==='V1');
  const r = {};
  v._hbHit = fc - HB_HOT - 1; v._hbLast = v.hp; draw();
  r.calmIsHalf = Math.abs(v._hbAlpha - HB_CALM) < 1e-9;
  v._hbLast = v.hp + 10; draw();
  r.aHitLightsItUp = Math.abs(v._hbAlpha - 1) < 1e-9;
  v._hbHit = fc - HB_HOT/2; v._hbLast = v.hp; draw();
  r.andItSettles = v._hbAlpha > HB_CALM && v._hbAlpha < 1;
  v._hbHit = fc - HB_HOT - 1; v.hp = v.maxHp*0.1; v._hbLast = v.hp; draw();
  r.nearlyDeadStaysFull = Math.abs(v._hbAlpha - 1) < 1e-9;
  r.colourRunsSmoothly = hullBandCol(1)==='rgb(60,224,106)' && hullBandCol(0.5)==='rgb(255,204,68)'
                      && hullBandCol(0)==='rgb(255,74,51)' && hullBandCol(0.75)!==hullBandCol(0.8);
  return r;`);

scenario('The bar lights up, softly', 'm=29', `
  const r = {};
  FS.step(300);
  // Drawn: the glow ring goes round the hull bar and the ticket cell.
  const rings = []; const og = thGlowPath;
  thGlowPath = function(x,y,w,h){ rings.push({x,y,w,h}); return og.apply(this, arguments); };
  barPulse('hull'); FS.step(40); draw(); thGlowPath = og;
  r.ringAroundHull = rings.some(g=>g.x===109 && g.w===56);   // the v187 bar (lives icon back); v210: bars 50 wide
  // v202: no ticket cells in the bar any more
  // Its time is up: the pulse is over and gone. 
  barPulse('hull'); BAR_PULSE.hull.t0 = fc - BAR_PULSE_T;
  r.andItEnds = barPulseLevel('hull')===0 && !BAR_PULSE.hull;
  r.softNotHard = (()=>{ barPulse('hull'); const a = barPulseLevel('hull'); FS.step(10); const b = barPulseLevel('hull'); return a===0 && b>0 && b<1; })();
  return r;`);

// F173: on m=45 - the Orion of the Bottleneck crosses as the old M35's Deimos did.
scenario('Mission reward: points (v202, was a ticket)', 'm=60', `
  FS.step(300);
  const d = allies.find(a=>a.uid==='A1');
  d.hp = d.maxHp = 1e7; for(const s of d.subs||[]) s.hp = s.maxHp = 1e7;
  TICKET_MSGS.length = 0; const s0 = score;
  // Rocks and wreckage take a share of the hull rather than points, so a
  // big hull alone does not keep her alive: she is topped up as she goes.
  const t = FS.until(()=>{ if(allies.includes(d)) d.hp = d.maxHp; return waveOver; }, 12000, true);
  const r = {rewarded: t>=0 && score - s0 >= capHull(HULL.cruiser)*0.9, notInTheField: TICKET_MSGS.length===0};
  if(!r.rewarded) r.dbg = {t, gl:guardLost, gw:guardWanted, gs:guardSpawned, keys:Object.keys(BAR_PULSE), wave, fc};
  return r;`);

// v240 (F22): only the mission's home ship rearms. No written mission has
// one yet (the FS1 strand starts without), so the Deimos of M35 is made the
// home ship here - what is checked is the button, not the mission.
// F173: on m=45 (the old M35 is gone; M45's crossing Orion is no home ship).
scenario('The home ship arrives: REARM calls', 'm=51', `
  BAR_PULSE = {};
  FS.until(()=>allies.some(a=>a.uid==='A1'), 3000, true);
  FS.step(300);
  const noCall = !BAR_PULSE.rearm;
  for(const a of allies) if(a.uid==='A1') a.home = true;
  // The button becomes usable once she is there and the jump in is over.
  const t = FS.until(()=>!!BAR_PULSE.rearm, 3000, true);
  const called = rearmReady();
  const t0 = BAR_PULSE.rearm ? BAR_PULSE.rearm.t0 : -1;
  FS.step(100);
  return {notWhileShesNoHomeShip: noCall, rearmCalls: t>=0 && called, onlyOnceNotEveryStep: !BAR_PULSE.rearm || BAR_PULSE.rearm.t0===t0};`);

scenario('A destroyer arrives: SHIP SWITCH calls', 'm=32&ships=8', `
  BAR_PULSE = {};
  FS.step(300);
  const before = !!BAR_PULSE.swap;
  const t = FS.until(()=>shipSwapReady(), 6000, true);
  FS.step(2);
  return {notBeforeTheOrion: !before, swapCalls: t>=0 && !!BAR_PULSE.swap};`);

scenario('M52 Das Artilleriefeuer', 'm=50', `
  const r = {};
  tickets.cruiser = 1;
  FS.step(400);
  const ms = allies.filter(a=>a.uid==='M1' || a.uid==='M2');
  r.twoMjolnirs = ms.length===2 && ms.every(m=>m.img==='sgmjolnir' && m.platform && !m.subs && m.beams && m.beams.some(b=>b.large));
  const m1 = ms.find(m=>m.uid==='M1'), m2 = ms.find(m=>m.uid==='M2');
  r.inPlace = !!m1 && !!m2 && Math.abs(m1.x-70*FIELD_K)<1 && Math.abs(m1.y-140*FIELD_K)<1 && Math.abs(m2.y-360*FIELD_K)<1;
  r.deimosAtTheBottom = allies.some(a=>a.uid==='A1' && a.img==='codeimos' && Math.abs(a.y-440*FIELD_K)<1);
  r.supportStillCallable = allyReady();
  const _v1 = enemies.find(e=>e.uid==='V1');
  r.shorterDeadline = !!_v1 && _v1.fleeT>0 && _v1.fleeT <= 30*TICK_HZ;
  // They take turns: never both early in their charge together.
  let together = 0, charged = {M1:0, M2:0};
  for(let i=0;i<4000;i+=10){ FS.killSmall(); for(const e of enemies) if(e.fleeT>0) e.fleeT = 1e6;
    FS.step(10);
    const early = ms.filter(m=>m.beams.some(b=>b.state==='charging' && (b.chargeMax - b.timer) < b.chargeMax*0.4));
    if(early.length===2) together++;
    for(const m of ms) if(m.beams.some(b=>b.state==='firing')) charged[m.uid]++; }
  r.takeTurns = together===0 && charged.M1>0 && charged.M2>0;
  // Two lanes, never more than two NTF capital ships at once.
  let most = 0; const seen = {};
  FS.until(()=>{ const caps = enemies.filter(e=>/^V/.test(e.uid||'') && !(e.warp>0));
    most = Math.max(most, caps.length); for(const e of caps) seen[e.uid] = e;
    for(const e of caps) if(e.warp<=0 && e.x < MW-60*FIELD_K){ e.hp = 0; }
    return ['V1','V2','V3','V4','V5','V6'].every(k=>EV_SEEN[k]) && !byId('V5').length && !byId('V6').length; }, 20000, true);
  r.allSixCome = wave===50 && ['V1','V2','V3','V4','V5','V6'].every(k=>EV_SEEN[k]);
  r.neverMoreThanTwo = most<=2;
  r.completeCard = FS.until(()=>!!objCard && objCard.txt==='NTF BATTLE GROUP DESTROYED', 300, false) >= 0;
  // No jump drive: the Mjolnirs stay until the field goes dark.
  FS.until(()=>waveOver, 6000, true, true);
  FS.step(60);
  r.mjolnirsStay = allies.includes(m1) && !(m1.warpOut>0) && allies.includes(m2);
  return r;`);

scenario('M53 Der Gegenangriff', 'm=51', `
  const r = {};
  tickets.cruiser = 1;
  FS.step(300);
  const a1 = allies.find(a=>a.uid==='A1'), a2 = allies.find(a=>a.uid==='A2');
  r.fleetPlaced = !!a1 && !!a2 && Math.abs(a1.y-170*FIELD_K)<60*FIELD_K && Math.abs(a2.y-390*FIELD_K)<60*FIELD_K;
  r.noCallWhileBothStand = !allyReady();
  r.noEnemyDestroyersYet = !enemies.some(e=>e.uid==='V1'||e.uid==='V2');
  FS.until(()=>enemies.some(e=>e.uid==='V1') && enemies.some(e=>e.uid==='V2'), 2000, true);
  r.theyJumpIn = enemies.some(e=>e.uid==='V1' && e.img==='ntfdehecate') && enemies.some(e=>e.uid==='V2' && e.img==='ntfdeorion');
  FS.step(2);
  r.newObjective = missionObj==='DESTROY THE HECATE AND THE ORION';
  const v1 = enemies.find(e=>e.uid==='V1'); v1.hp = 0;
  FS.step(400);
  r.notDoneWithOne = !(objCard && objCard.txt==='COUNTERATTACK BROKEN');
  // One of ours lost: now the call is free.
  a2.hp = 0; FS.step(300 + deathRollLen(a2));   // v183: the long way
  r.callFreeAfterALoss = allyReady();
  const v2 = enemies.find(e=>e.uid==='V2'); if(v2) v2.hp = 0;
  r.completeCard = FS.until(()=>!!objCard && objCard.txt==='COUNTERATTACK BROKEN', 3000, false) >= 0;
  // Our ships jump out at the end of the wave: that is not a loss.
  const said = new Set();
  FS.until(()=>{ for(const n of MLOG.log) said.add(n.txt); return wave===52; }, 9000, true, true);
  r.jumpIsNoLoss = !said.has('GTD ORION LOST');
  return r;`);

scenario('M54 Die Evakuierung', 'm=52', `
  const r = {};
  let t1 = null;
  FS.until(()=>{ t1 = allies.find(a=>a.uid==='T1'); return !!t1; }, 1000, false);
  r.leavesTheStation = !!t1 && Math.abs(t1.x-560*FIELD_K) < 15*FIELD_K && t1.crossing < 0 && t1.flip===needsFlip(t1.img, true);
  const x0 = t1.x; FS.step(100);
  r.fliesLeft = t1.x < x0 - 30;
  // Keep them alive; they fly out to the left.
  const keep = ()=>{ for(const a of allies) if(/^T/.test(a.uid||'')) a.hp = a.maxHp = 1e7; };
  const t = FS.until(()=>{ keep(); return protSaved>=1; }, 3000, true);
  r.firstOut = t>=0;
  FS.step(5);
  r.noticeForIt = MLOG.log.some(n=>n.txt==='AN ELYSIUM IS OUT - 1 SAFE SO FAR');
  // Three out while the fourth is still flying: not yet complete.
  FS.until(()=>{ keep(); return protSaved>=3; }, 9000, true);
  const t4 = allies.find(a=>a.uid==='T4');
  r.notCompleteWhileOneFlies = !!t4 && !(objCard && objCard.txt==='EVACUATION COMPLETE');
  const c = FS.until(()=>{ keep(); return !!objCard && objCard.txt==='EVACUATION COMPLETE'; }, 9000, true);
  r.threeOutComplete = c>=0 && protSaved>=3;
  const w = FS.until(()=>{ keep(); return waveOver; }, 9000, true, true);
  r.waveEnds = w>=0;
  return r;`);

scenario('M54 two lost: failed', 'm=52', `
  const r = {};
  let n = 0;
  const f = FS.until(()=>{ for(const a of allies) if(/^T[12]$/.test(a.uid||'')) a.hp = 0;
    return !!objCard && objCard.tone==='fail'; }, 3000, true);
  r.failCard = f>=0 && objCard.txt==='TOO MANY ELYSIUMS LOST';
  return r;`);

// F174: on m=47 - its Hecate fires beams, as the old M42's did.
scenario('Beams run under the hulls', 'm=51', `
  const r = {};
  FS.step(300);
  const shooter = allies.concat(enemies).find(o=>o.beams && o.beams.length);
  const b = shooter.beams[0];
  b.state = 'firing'; b.timer = 1e6; b.angle = 0; b.curAngle = 0;
  const order = [];
  const _r = drawBeamRays, _s = drawShip;
  drawBeamRays = function(e, own){ if(e.beams && e.beams.some(x=>x.state==='firing')) order.push(own ? 'own' : 'ray'); return _r.apply(this, arguments); };
  drawShip = function(img){ order.push(img===shooter.img ? 'shooter' : 'ship'); return _s.apply(this, arguments); };
  try { draw(); } finally { drawBeamRays = _r; drawShip = _s; }
  const lastRay = order.lastIndexOf('ray'), firstShip = Math.min(...['ship','shooter'].map(k=>order.indexOf(k)).filter(i=>i>=0));
  r.rayDrawn = lastRay>=0;
  // Under the ships it hits...
  r.underTheTargets = lastRay>=0 && firstShip>lastRay;
  // ...but on top of the ship that fires it.
  const sh = order.indexOf('shooter'), own = order.indexOf('own');
  r.onTopOfTheShooter = sh>=0 && own>sh;
  r.ownStretchShort = ownHullRun(shooter, shooter.x, shooter.y, 0) > 0 && ownHullRun(shooter, shooter.x, shooter.y, 0) < 1000*FIELD_K;
  return r;`);

scenario('Knossos scene: same sky within a run', 'm=53', `
  const r = {};
  FS.step(50);
  // Make sure there is something in the sky to compare, then write the
  // scene down again from that.
  // The harness has no planet pictures, so two stand-ins.
  bodies = [{key:'testplanet', kind:'planet', meta:{r:0,cx:0.5,cy:0.5}, w:220, x:310, y:190, spd:0.05},
            {key:'testsun', kind:'sun', meta:{r:0,cx:0.5,cy:0.5}, w:120, x:620, y:120, spd:0.04}];
  delete SCENES.knossos; useScene('knossos');
  const neb = nebCur, keys = bodies.map(b=>b.key).join(','), pos = bodies.map(b=>Math.round(b.x)+'/'+Math.round(b.y)).join(','), la = lightAng;
  r.portalThere = enemies.some(e=>e.uid==='P1' && e.img==='inknossos45deg' && e.invuln && e.scenery);
  // To 56: a different place, a fresh roll. nextWave() cuts the sky over
  // itself, in the dark of the jump, so there is nothing to step for it.
  waveOver = false; nextWave(); FS.step(5);
  // On to 58 through 57, the sky cut over each time.
  FS.step(5); nextWave(); FS.step(5);
  FS.step(5); nextWave();
  r.atTheGate = wave===58;
  const placesNow = bodies.map(b=>Math.round(b.x)+'/'+Math.round(b.y)).join(',');
  r.sameBackdrop = nebCur===neb;
  r.sameBodies = bodies.map(b=>b.key).join(',')===keys;
  r.samePlaces = placesNow===pos;
  r.sameLight = lightAng===la;
  // A new run rolls anew: the book is empty.
  launchGame();
  r.newRunForgets = (SCRIPT_ONE===55) ? !!SCENES.knossos && Object.keys(SCENES).length===1 : Object.keys(SCENES).length===0;
  return r;`);

scenario('M55 Der Anflug', 'm=53', `
  const r = {};
  let k = null;
  FS.until(()=>{ k = enemies.find(e=>e.uid==='K1' && !(e.warp>0)); return !!k; }, 2000, true);
  r.cruiserFromTheLeft = !!k && k.x < 100*FIELD_K && k.escaping>0 && k.escWarp;
  k.hp = k.maxHp = 1e7;
  const f = FS.until(()=>{ k.hp = k.maxHp; return k.warpOut>0; }, 6000, true);
  r.jumpsAtThePortal = f>=0 && k.x >= PORTAL_X*FIELD_K && k.x < MW && k.portalWarp===true;
  FS.step(5);
  r.failCard = !!objCard && objCard.txt==='A CRUISER REACHED THE PORTAL';
  return r;`);

scenario('M55 all stopped', 'm=53', `
  const r = {};
  let k = null;
  FS.until(()=>{ k = enemies.find(e=>e.uid==='K1' && !(e.warp>0)); return !!k; }, 2000, true);
  for(const s of k.subs) if(s.id==='engines'){ s.dead = true; s.hp = 0; }
  const x0 = k.x; FS.step(200);
  r.enginesStopHer = Math.abs(k.x-x0) < 0.01;
  const seen = {};
  const t = FS.until(()=>{ for(const e of enemies) if(/^K/.test(e.uid||'') && !(e.warp>0)){ seen[e.uid]=1; e.hp = 0; }
    return !!objCard && objCard.txt==='ALL CRUISERS STOPPED'; }, 12000, true);
  r.completeCard = t>=0 && Object.keys(seen).length===4;
  return r;`);

scenario('M56 Die Verraeter', 'm=54', `
  const r = {};
  FS.step(300);
  const a1 = allies.find(a=>a.uid==='A1');
  r.alliedLeviathan = !!a1 && a1.img==='crleviathan';
  r.deimosToo = allies.some(a=>a.uid==='A2' && a.img==='codeimos');
  FS.until(()=>!allies.includes(a1), 3000, true);
  const t = enemies.find(e=>e.uid==='A1');
  r.goesOver = !!t && t.side==='enemy' && t.img==='ntfcrleviathan';
  // She stays on the left and faces into the field, not the edge behind her.
  r.facesIntoTheField = !!t && t.x < MW*0.5 && t.flip===needsFlip(t.img, false);
  const _tx = t.x; FS.step(200);
  // v211: a warship drives her lane (capLane) - she stands, or she moves
  // the way her bow points, into the field
  r.staysWhereSheIs = Math.abs(t.x-_tx) < 1 || (!!t._lane && !t._lane.stand && (t.x-_tx)*capBow(t) > 0 && t.x < MW*0.75);
  FS.step(3);
  r.newObjective = missionObj==='DESTROY THE LEVIATHAN';
  r.moreComing = enemies.some(e=>e.uid==='E2') || spawnQ.some(q=>q.uid==='E2' || q.uid==='B1') || enemies.some(e=>e.uid==='B1');
  t.hp = 0;
  r.completeCard = FS.until(()=>!!objCard && objCard.txt==='TRAITOR DESTROYED', 1500, false) >= 0;
  return r;`);

scenario('M57 Die Nachhut', 'm=55', `
  const r = {};
  const prevSec = player.sec;
  FS.step(300);
  r.ursaWithStiletto = player.ship==='boursa' && player.sb[0].key==='stiletto2' && player.sSel===0;
  const us = ['K1','K2','D1'].map(id=>enemies.find(e=>e.uid===id));
  r.threeHoldTheRear = us.every(Boolean);
  damageEnemy(us[0], us[0].maxHp*5, us[0].x, us[0].y, true, 'bolt'); FS.step(2);
  r.cannotBeDestroyedYet = enemies.includes(us[0]);
  // A Stiletto II (v186) takes a cruiser's system with one round, a
  // corvette's with at most two.
  const sw = secDefP('stiletto2');
  const bombs = u=>{ const s = u.subs.find(x=>x.id==='engines'); let n = 0;
    while(!s.dead && n<10){ const p = subPos(u, s); subStrikeRaw(u, sw.dmg*sw.f.u, p.x, p.y); n++; } return n; };
  r.oneBombPerCruiserSystem = bombs(us[0])===1;
  r.twoBombsPerCorvetteSystem = bombs(us[2])<=2;
  for(const u of us) for(const s of u.subs) if(s.id==='engines'||s.id==='weapons'){ s.dead = true; s.hp = 0; }
  const c = FS.until(()=>!!objCard && objCard.txt==='REARGUARD DISABLED', 1500, false);
  r.completeCard = c>=0;
  r.leftAsWrecks = us.every(u=>enemies.includes(u) && u.scenery);
  const w = FS.until(()=>wave===56, 9000, true, true);
  r.nextWaveOwnShipBack = w>=0 && player.ship!=='boursa' && !player.sb.some(b=>b.key==='stiletto2' && !shipBanks(player.ship).s.includes('stiletto2'));
  return r;`);

scenario('M58 Das Tor', 'm=56', `
  const r = {};
  FS.step(400);
  r.portalThere = enemies.some(e=>e.uid==='P1' && e.img==='inknossos45deg');
  r.sentryLine = enemies.filter(e=>e.uid==='G1').length===6;
  r.twoCruisers = enemies.some(e=>e.uid==='K1' && e.img==='ntfcrfenris') && enemies.some(e=>e.uid==='K2' && e.img==='ntfcraeolus');
  for(const e of enemies) if(/^(K|G)/.test(e.uid||'')) e.hp = 0;
  r.completeCard = FS.until(()=>!!objCard && objCard.txt==='PORTAL DEFENCE BROKEN', 1500, false) >= 0;
  return r;`);

scenario('M59 Die letzte Sperre', 'm=57', `
  const r = {};
  FS.step(500);
  const v1 = enemies.find(e=>e.uid==='V1'), v2 = enemies.find(e=>e.uid==='V2');
  r.twoDestroyers = !!v1 && !!v2 && v1.img==='ntfdehecate' && v2.img==='ntfdeorion';
  r.inFrontOfThePortal = enemies.some(e=>e.uid==='P1');
  r.fighterCover = allies.filter(a=>a.small && a.uid==='W1').length >= 2;
  v1.hp = 0; FS.step(300);
  r.notYet = !(objCard && objCard.txt==='THE WAY TO THE PORTAL IS OPEN');
  v2.hp = 0;
  r.completeCard = FS.until(()=>!!objCard && objCard.txt==='THE WAY TO THE PORTAL IS OPEN', 3000, false) >= 0;
  return r;`);

scenario('M60 Der Sprung', 'm=58', `
  const r = {};
  score = 3000;
  const esc0 = icenEscapes;
  let v = null;
  FS.until(()=>{ v = enemies.find(e=>e.uid==='V1' && !(e.warp>0)); return !!v; }, 3000, true);
  r.iceniRuns = !!v && v.iceni && v.escaping>0;
  r.nothingToShootOut = !!v && !v.subs.some(s=>s.id==='engines' || s.id==='navigation');
  damageEnemy(v, v.maxHp*5, v.x, v.y, true, 'bolt'); FS.step(2);
  r.cannotBeDestroyed = enemies.includes(v) && v.hp>0;
  const j = FS.until(()=>v.warpOut>0, 9000, true);
  r.throughThePortal = j>=0 && v.portalWarp===true && v.x >= PORTAL_X*FIELD_K;
  FS.until(()=>!enemies.includes(v), 1000, false);
  FS.step(5);
  r.sheGotAway = icenEscapes===esc0+1 && MLOG.log.some(n=>n.txt==='THE ICENI IS THROUGH THE KNOSSOS');
  for(const e of enemies) if(/^(K|C)/.test(e.uid||'')) e.hp = 0;
  r.completeCard = FS.until(()=>!!objCard && objCard.txt==='ESCORT DESTROYED', 3000, false) >= 0;
  return r;`);

scenario('Practice mode', 'm=38&practice=1', `
  const r = {};
  FS.step(100);
  r.onFromTheAddress = practiceMode===true;
  score = 5000; playerDie();
  r.noPointsLost = score===5000;
  FS.until(()=>waveOver, 40000, false, true);
  const w = wave; FS.until(()=>wave===w+1, 6000, false, false);
  practiceMode = false; score = 5000; playerDie();
  r.offCostsPoints = score===5000-DEATH_COST;
  return r;`);

// F174: on m=47 - the Hecate of the old M42 sails in the Second Escape now.
scenario('Practice log', 'm=45&practice=1', `
  const r = {};
  FS.step(200);
  r.recording = !!PL && PL.wave===45 && PL.name==='The Second Escape';
  // A death by a beam of a named ship.
  const v = enemies.find(e=>e.beams && e.beams.length) || enemies[0];
  plogSrc('beam', v); player.hp = 0; playerDie(); FS.step(2);
  r.deathWithCause = PL.deaths.length===1 && /^beam - /.test(PL.deaths[0].cause);
  // Points lost and why.
  score = 1000; FS.step(1);
  plogLoss('escaped', v); score = Math.max(0, score-100); FS.step(2);
  r.lossWithReason = PL.loss>=100 && PL.events.some(e=>/escaped/.test(e.txt));
  // An objective card goes into the log.
  objAnnounce('OBJECTIVE COMPLETE', 'TEST DONE', 'done'); FS.step(2);
  r.objectiveLogged = PL.cards.some(c=>c.txt==='TEST DONE' && c.tone==='done');
  // Damage by source.
  // FS.step heals the ship first, so one plain update here.
  plogSrc('bolt'); player.hp -= 10; update();
  r.damageBySource = (PL.dmgBy.bolt||0) >= 10;
  // The player's own bolts are counted, the escorts' are not.
  const b0 = PL.bolts; for(const b of player.pb) b.t = 0; player.en = player.enMax; pShoot(); FS.step(1);
  r.boltsCounted = PL.bolts > b0;
  // Clear the wave: it is closed and the next one opens.
  FS.until(()=>waveOver, 40000, false, true);
  FS.step(2);
  r.cardShown = (function(){ let n=0; const _t=thPlate; thPlate=function(){ n++; return _t.apply(this, arguments); };
    try{ drawPlogCard(); } finally { thPlate=_t; } return n>0; })();
  const w = wave; FS.until(()=>wave===w+1, 6000, false, false);
  // A call is logged by name, with what it cost (v202: points).
  score = 1e6; PL._score = score;
  const _ar = allyReady; allyReady = function(){ return true; };
  const called = callAlly('ter_fenris'); allyReady = _ar; FS.step(2);
  r.callLogged = called && PL.calls.length===1 && /FENRIS/.test(PL.calls[0]) &&
                 PL.events.some(e=>/points[)]/.test(e.txt)) && PL.loss === 0;
  r.closedAndNext = PLOG.length===1 && PLOG[0].wave===45 && PL.wave===46;
  const t = plogText();
  r.textExport = /WAVE 47 - The Second Escape/.test(t) && /died: beam/.test(t) && /timeline:/.test(t);
  // The table draws, and a new run starts an empty log.
  setSettings(true); plogOpen = true; draw();
  r.tableDraws = (window._plogRects||[]).some(x=>x.act==='copy');
  setSettings(false);
  r.closesWithSettings = plogOpen===false;
  launchGame();
  r.newRunEmpty = PLOG.length===0;
  return r;`);

scenario('Warp sheets and the Sidhe', 'm=1', `
  const r = {};
  r.sidhe = priDef('scatter').name==='Sidhe';
  // The frame size comes from the sheet: 256 in a 2304 sheet, 100 in the old one.
  const mk = w=>{ const c=document.createElement('canvas'); c.width=w; c.height=w; c.complete=true; return c; };
  const calls = []; const _d = ctx.drawImage;
  ctx.drawImage = function(){ calls.push([...arguments].slice(1)); };
  const _s = WARP_IMG;
  try{
    Object.defineProperty(WARP_IMG, 'naturalWidth', {value:2304, configurable:true});
    Object.defineProperty(WARP_IMG, 'complete', {value:true, configurable:true});
    drawWarpFrame(0, 200, false);
    fc += 20; drawWarpFrame(0, 200, false);
  } finally { ctx.drawImage = _d; }
  const f = calls[calls.length-1] || [], f0 = calls[calls.length-2] || [];
  r.cellFromSheet = f[2]===256 && f[3]===256;
  // It keeps turning on its own clock, 30 frames a second: 20 steps later
  // (0.2 s) it is 6 frames on, whatever the jump is doing.
  const idx = a=>Math.round(a[0]/256) + 9*Math.round(a[1]/256);
  // v208: 25 frames a second (WarpMap01.eff): 20 steps later 5 frames on
  r.turnsOnItsOwn = ((idx(f) - idx(f0) + 75) % 75)===Math.round(20*WARP_FPS/TICK_HZ);
  // And it spins: the angle it is drawn at moves on with the clock.
  const rots = []; const _r = ctx.rotate, _d2 = ctx.drawImage;
  ctx.rotate = function(a){ rots.push(a); return _r.apply(this, arguments); };
  ctx.drawImage = function(){};
  try { drawWarpFrame(0, 200, false); fc += 50; drawWarpFrame(0, 200, false); } finally { ctx.rotate = _r; ctx.drawImage = _d2; }
  r.spins = rots.length===2 && Math.abs((rots[1]-rots[0]) - 50*WARP_SPIN/TICK_HZ) < 1e-6;
  return r;`);

scenario('allied craft hold fire with nothing to shoot', 'm=42', `
  const r = {};
  FS.step(300);
  const fi = mkAllySmall('fighter', 'terran', 'fiherc', H*0.5);
  const bo = mkAllySmall('bomber', 'terran', 'boartemis', H*0.6);
  fi.warp = 0; bo.warp = 0; allies.push(fi, bo);
  // Only things an escort has no business shooting at: nothing, and an
  // invulnerable station at the right edge.
  const keep = enemies; enemies = [];
  const st = mkEnemy('cr_ntf', 'ntfcraeolus', H*0.5); st.x = W-40; st.warp = 0;
  st.invuln = true; st.scenery = true;
  const shots = ()=>pBullets.filter(b=>b.ally).length;
  let n = 0;
  for(const list of [[], [st]]){
    enemies = list;
    for(const a of [fi, bo]){
      a.head = 0; a.x = W*0.4;
      for(let k=0;k<40;k++){
        const b0 = shots();
        a.fT = 0; smallFire(a, smallTarget(a));
        if(a.secT) for(let i=0;i<a.secT.length;i++) a.secT[i] = 0;
        fireSecondaries(a, WPN[a.type]);
        n += shots()-b0;
      }
    }
  }
  enemies = keep;
  r.noShotsAtNothing = n===0;
  r._n = n;
  // With a real enemy in reach they still fire.
  const foe = enemies.find(e=>e.type==='fighter' && !(e.warp>0)) || enemies.find(e=>!(e.warp>0) && !e.invuln);
  let m = 0;
  if(foe){ fi.x = foe.x-80; fi.y = foe.y; fi.head = 0;
    for(let k=0;k<5;k++){ const b0 = shots(); fi.fT = 0; smallFire(fi, foe); m += shots()-b0; } }
  r.stillFireAtEnemies = m>0;
  return r;`);

// STR round 3 part 2: 'M49 Das Reparaturdock', 'M49 destroyed in time', 'M50 Der Durchbruch', 'M51 Die Rueckeroberung' and
// 'M51 both Elysiums lost: failed' retired - missions 49 to 51 are A Friend in Need..., Chasing Shadows and Secrets Reborn now (STR).

// F174: 'M43 Der NTF-Konvoi' retired - mission 43 is The Return to Ross 128 now (STR).

// F174: 'M43 a Triton gets away: failed' retired - mission 43 is The Return to Ross 128 now (STR).

// F174: 'M44 Der Schwarm' retired - mission 44 is The Last Hurrah now (STR).

// STR round 3: 'M45 Das Nadeloehr' retired - mission 45 is Betrayed now (STR).
// STR round 3: 'M46 Die Wissenschaftler', 'M46 left alone she jumps: failed' and
// 'M48 Die Aufklaerung' retired - missions 46 and 48 are Bad Blood and Forced Hand now (STR).

scenario('Colossus beams are Terran', '', `
  return {main: beamCol('gtva', true)==='#00ff55', antiFighter: beamCol('gtva', false)==='#4499ff'};`, true);

scenario('Sound build: beams, log, names', 'm=50', `
  const r = {};
  // No sound before the first input, and nothing breaks for it.
  r.silentUntilInput = sndCtx===null;
  let threw = false;
  try{ sndPlay('expl_big', 100); sndAiShot(100); sndTick(); }catch(ex){ threw = true; }
  r.soundCallsSafe = !threw;
  // Charge times as long as the charge sounds run up to the loop.
  const T = (img, fac, large) => beamChargeTicks({img:img, faction:fac}, {large:large});
  r.chargeTerranLarge  = T('ntfdeorion', 'ntf', true) === 3*TICK_HZ;
  r.chargeTervasSmall  = T('ntfdeorion', 'ntf', false) === 1.5*TICK_HZ;
  r.chargeVasLarge     = T('dehatshepsut', 'vasudan', true) === 2*TICK_HZ;
  r.chargeShivanSmall  = T('dedemon', 'shivan', false) === 1*TICK_HZ;
  r.chargeShivanLarge  = T('dedemon', 'shivan', true) === 1.5*TICK_HZ;
  r.chargeLucifer      = T('sdlucifer', 'shivan', true) === 3*TICK_HZ;
  // A ship jumping out takes its beams along.
  FS.step(300);
  const sh = enemies.concat(allies).find(x => x.beams && x.beams.length && !(x.warp>0));
  r.beamShipFound = !!sh;
  if(sh){
    for(const b of sh.beams){ b.state='firing'; b.angle=Math.PI; b.curAngle=Math.PI; }
    // v213: beams are drawn as images (drawBeamRay, glowAt) - count those too
    let n = 0; const st = ctx.stroke, di = ctx.drawImage;
    ctx.stroke = function(){ n++; return st.apply(this, arguments); };
    ctx.drawImage = function(){ n++; return di.apply(this, arguments); };
    sh.warpOut = 0; drawBeams(sh); const firing = n;
    n = 0; sh.warpOut = 50; drawBeams(sh); const jumping = n;
    ctx.stroke = st; ctx.drawImage = di;
    r.beamDrawnWhileFiring = firing > 0;
    r.noBeamWhileJumpingOut = jumping === 0;
    sh.warpOut = 0;
  }
  // The log's scroll arrows win over the row beneath them.
  window._plogRects = [{x:0, y:0, w:500, h:20, act:'row', n:7}, {x:400, y:0, w:26, h:18, act:'up'}];
  plogSel = 2; plogTop = 9;
  plogClick(410, 5);
  r.arrowScrolls = plogTop < 9 && plogSel === 2;
  plogClick(100, 5);
  r.rowStillOpens = plogSel === 7;
  // Mission names in English.
  const german = Object.keys(SCRIPT_WAVES).filter(k => /^(Der|Die|Das) |ue|oe|ae|Erstkontakt|Nachschub|Begegnung/.test(SCRIPT_WAVES[k].name));
  r.namesEnglish = german.length === 0;
  if(german.length) r.germanLeft = german.join(',');
  return r;`);

scenario('Sound build 2: mute, tabs, scan, music', 'm=41', `
  const r = {};
  // Mute: one switch for everything, kept in the browser.
  const on0 = SND.on;
  sndToggleMute();
  r.muteToggles = SND.on === !on0;
  r.muteKept = JSON.parse(localStorage.getItem('fs3_snd')).on === SND.on;
  sndToggleMute();
  // The speaker sits in the bar, clear of the gear.
  draw();
  const mr = window._muteRect;
  r.speakerInBar = !!mr && mr.y < HUD_H && mr.x + mr.w <= W-52;
  r.speakerHit = muteHit({x:mr.x+5, y:mr.y+5}) && !muteHit({x:mr.x-40, y:mr.y+5});
  // Settings: tabs instead of pages.
  setSettings(true); draw();
  const tabs = (window._setRects||[]).filter(q => /^tab/.test(q.act));
  r.sixTabs = tabs.length === 6;   // CONTROLS since v185, TARGETING since v210
  const t3 = tabs[3];
  settingsClick(t3.x+4, t3.y+4);
  r.tabOpensSound = settingsPage === 3;
  draw();
  r.musicRow = (window._setRects||[]).some(q => q.act === 'musvol');
  r.noPageArrows = !(window._setRects||[]).some(q => q.act === 'pagenext' || q.act === 'pageprev');
  setSettings(false);
  // Scan: the start sound once when a scan begins, again only after it broke off.
  const o = {}; let n = 0; const sp = sndStart, sst = sndStop;
  sndStart = function(k){ if(k==='scan_start') n++; return {}; };
  sndStop = function(){};
  sndScanStep(o, 0, 0, true); sndScanStep(o, 0, 0, true);
  const once = n === 1;
  sndScanStep(o, 0, 0, false); sndScanStep(o, 0, 0, true);
  sndScanStep(o, 0, 0, false);
  sndStart = sp; sndStop = sst;
  r.scanStartOnce = once && n === 2;
  // Music: what plays when.
  const L = ['title_screen_01.mp3','fight_01.mp3','fight_02.mp3','boss_01.mp3','boss_vasudan.mp3','game_over_01.mp3','credits.mp3'];
  r.pickTitle = musicPick('title', null, L) === 'title_screen_01.mp3';
  r.pickFightNotSame = musicPick('fight', 'fight_01.mp3', L) === 'fight_02.mp3';
  r.pickBossNotVasudan = musicPick('boss', null, L) === 'boss_01.mp3';
  r.pickVasudanBoss = musicPick('boss_vasudan', null, L) === 'boss_vasudan.mp3';
  r.pickFallback = musicPick('boss', null, ['fight_01.mp3']) === 'fight_01.mp3';
  r.wantFight = musicWant() === 'fight';
  enemies.push({type:'boss', faction:'hol', x:500, y:200, warp:0, dead:false});
  r.wantVasudanBoss = musicWant() === 'boss_vasudan';
  enemies.pop();
  r.noListNoMusic = musicFiles().length === 0;
  return r;`);

scenario('v157: turrets, miners, shields, sounds', 'm=37', `
  const r = {};
  FS.step(50);
  // Mounts: the dorsal guns are turrets now, the Ares has a nose gun.
  r.ursaTurret = mountsFor('boursa').turret.length===1 && mountsFor('boursa').primary.length===3;
  r.medusaTurret = mountsFor('bomedusa').turret.length===1 && mountsFor('bomedusa').primary.length===1;
  r.aresThreeGuns = mountsFor('fiares').primary.length===3;
  // The player's Ursa: the turret fires by itself at an enemy above, not below.
  applyShip('boursa');
  isFiring=false; MOUSE.down=false;
  enemies.length = 0; pBullets.length = 0;
  player.x = 300; player.y = 300; player.ang = 0; player.flip = false; player.turT = 0;
  const e = {type:'fighter', img:'fiherc', sc:0.3, x:360, y:180, hp:1e6, maxHp:1e6, side:'enemy', faction:'ntf', warp:0};
  enemies.push(e);
  for(let i=0;i<40;i++) turretTick(player, true);
  const above = pBullets.filter(b => b.turret).length;
  pBullets.length = 0; e.y = 420; player.turT = 0;
  for(let i=0;i<40;i++) turretTick(player, true);
  const below = pBullets.filter(b => b.turret).length;
  r.turretFiresAbove = above > 0;
  r.turretHoldsBelow = below === 0;
  // An enemy Medusa's turret shoots at the player above it.
  enemies.length = 0; eBullets.length = 0;
  const m = {type:'bomber', img:'bomedusa', sc:0.3, x:400, y:400, ang:0, flip:true, side:'enemy', faction:'ntf', hp:100, turT:0};
  player.x = 380; player.y = 250;
  for(let i=0;i<40;i++) turretTick(m, false);
  r.enemyTurretFires = eBullets.length > 0;
  // The gas miners fire.
  const z = {type:'freighter', img:'gmzephyrus', sc:0.5, x:500, y:250, faction:'ntf', side:'enemy', hp:100};
  eBullets.length = 0;
  for(let i=0;i<600;i++) freighterGuns(z);
  r.minerFires = eBullets.length > 0;
  // Sounds: the Subach has its own, the player's guns cut old voices.
  r.subachSound = PRI_SND.hl7 === 'wpn_subach';
  r.danteSteals = !!SND_STEAL.wpn_dante;
  // Scan loop: runs while scanning, stops when done or when not continued.
  const started = [], stopped = [];
  const ss = sndStart, st = sndStop;
  sndStart = function(n){ const o = {n:n}; started.push(o); return o; };
  sndStop = function(o){ stopped.push(o); };
  const o1 = {};
  sndScanStep(o1, 0, 0, true); sndScanStep(o1, 0, 0, true);
  const oneLoop = started.length === 1 && SND_SCANS.length === 1;
  sndScanStep(o1, 0, 0, false);
  r.scanLoopStartsOnceStopsOnEnd = oneLoop && stopped.length === 1 && SND_SCANS.length === 0;
  const o2 = {};
  sndScanStep(o2, 0, 0, true);
  sndCtx = sndCtx || {state:'running'};
  const fc0 = fc; fc += 5;
  const hp = player.hp; sndTick(); fc = fc0;
  r.scanLoopStopsWhenAbandoned = SND_SCANS.length === 0 && stopped.length === 2;
  sndStart = ss; sndStop = st;
  // Shields: the hull skin is built and drawn.
  r.hullShield = hullShield('fiherc', 'terran', 100, 100, 0.3, false, 0, 1, SH_FLASH) === true;
  r.shieldColours = hullShieldCol('vasudan').glow !== hullShieldCol('terran').glow && hullShieldCol('shivan').glow !== hullShieldCol('terran').glow;
  return r;`);

scenario('v158: arms of the other ships', 'm=50', `
  const r = {};
  FS.step(30);
  const mk = (img, type, side, x, y) => { const o = {type:type, img:img, sc:0.3, x:x, y:y, ang:Math.PI, head:Math.PI, flip:false,
      side:side, faction:side==='ally'?'terran':'ntf', hp:100, maxHp:100, fR:100, fT:0, warp:0}; return o; };
  // An enemy Perseus fires both her FS2 banks, Subach and Prometheus R (v203).
  player.x = 300; player.y = 250; eBullets.length = 0;
  const pe = mk('fiperseus', 'fighter', 'enemy', 500, 250);
  smallFire(pe, player);
  r.subachReach = eBullets.some(b => b.col === priDef('subach').col) && eBullets.some(b => b.col === priDef('promr').col);
  // A Myrmidon: a cone of pellets from one mount, bolts from the others
  // (a Sidhe given by hand since v203: the FS2 banks carry none).
  eBullets.length = 0;
  const my = mk('fimyrmidon', 'fighter', 'enemy', 500, 250);
  my._lo = {p:['scatter', 'hl7', 'hl7'], s:'tornado'};
  smallFire(my, player);
  r.myrmidonMixed = eBullets.length === 7 + 2;
  // An Ares fires Dante shells that burst into shrapnel at range.
  eBullets.length = 0;
  const ar = mk('fiares', 'fighter', 'enemy', 700, 250);
  ar._lo = {p:'dante', s:'infyrno'};     // by hand since v203
  smallFire(ar, player);
  const shell = eBullets.find(b => b.dfuse);
  r.danteShell = !!shell;
  if(shell){ shell.dfuse = 1; shell.x = 400; shell.y = 250; const n0 = eBullets.length; update();
             r.danteBursts = eBullets.filter(b => b.shard).length >= 6; }
  // Heavy bombers drop two bombs at a time on a capital ship of ours.
  eBullets.length = 0;
  const cap = allies.find(a => !a.small) || (allies.push(mk('codeimos','corvette','ally',200,300)), allies[allies.length-1]);
  cap.small = false; cap.type = cap.type || 'corvette';
  const ur = mk('boursa', 'bomber', 'enemy', 600, 200);
  const lo = aiLoadout(ur);
  aiSecondary(ur, 600, 200, lo, WPN.bomber.sec);
  r.twoBombsAtCapital = eBullets.filter(b => b.kind==='bomb').length === 2 && eBullets.every(b => b.tgt === cap);
  // A Stiletto bomber with no capital ship in sight holds its fire.
  eBullets.length = 0;
  const saved = allies.slice(); allies.length = 0;
  const ze = mk('bozeus', 'bomber', 'enemy', 600, 200);
  r.stilettoHolds = aiSecondary(ze, 600, 200, aiLoadout(ze), WPN.bomber.sec) === false && eBullets.length === 0;
  allies.push(...saved);
  // An enemy Infyrno bursts by itself near the player.
  eBullets.length = 0;
  const he = mk('fiherc', 'fighter', 'enemy', 520, 250);
  player.x = 300; player.y = 250;
  aiSecondary(he, 520, 250, {p:'promr', s:'infyrno'}, WPN.fighter.sec);   // v203: no fighter carries one by default
  let burst = false;
  for(let i=0;i<200 && !burst;i++){ player.x = 300; player.y = 250; update(); burst = eBullets.some(b => b.shard); }
  r.enemyInfyrnoBursts = burst;
  // An escort's Infyrno bursts by itself and is not the player's round.
  pBullets.length = 0;
  const ah = mk('fiherc', 'fighter', 'ally', 200, 250);
  const tg = mk('fimyrmidon', 'fighter', 'enemy', 420, 250); tg.hp = 1e6; enemies.push(tg);
  aiSecondary(ah, 200, 250, {p:'promr', s:'infyrno'}, WPN.fighter.sec);
  r.escortRoundNotPlayers = liveBurstRound() === null;
  let ab = false;
  for(let i=0;i<200 && !ab;i++){ tg.x = 420; tg.y = 250; update(); ab = pBullets.some(b => b.shard && b.ally); }
  r.escortInfyrnoBursts = ab;
  // Shivans fly their own lasers (since v161).
  r.shivanOwn = String(aiLoadout({img:'fibasilisk', faction:'shivan'}).p) === 'shm,shh';   // v203: FS2 banks
  // Capital guns see the player in the nebula when he comes close.
  const wm = waveMod; waveMod = 'nebula';
  const cg = {x:500, y:250};
  const al = allies.slice(); allies.length = 0;
  player.x = 300; player.y = 250; const near = capGunTarget(cg) === player;
  player.x = 20; player.y = 480; const far = capGunTarget(cg) === null;
  allies.push(...al); waveMod = wm;
  r.nebulaCapGuns = near && far;
  r.ulyssesNtf = ROLES.ntf_fighters.indexOf('fiulysses') >= 0;
  return r;`);

scenario('v159: fire delay, held secondary, turrets, bursts, Perseus', 'm=29', `
  const r = {};
  FS.step(20);
  // Out of the jump first: in it the old code cooled down as well.
  for(let i=0;i<3000 && inJump();i++) FS.step(1);
  r.outOfJump = !inJump();
  // The bank clocks run down while the trigger is released (v186; the old
  // single clock was broken in v157-v158).
  isFiring = false; MOUSE.down = false; K['Space'] = false; K['KeyZ'] = false;
  player.pb[0].t = 27;
  FS.step(28);
  r.cooldownOnRelease = player.pb[0].t === 0;
  // A held secondary keeps firing as the launcher comes ready.
  const bk = selSecBank(); bk.ammo = Math.min(bk.max, 6); for(const s of player.sb) s.t = 0;
  const a0 = bk.ammo;
  SEC_HOLD.rmb = true;
  FS.step(curSec().cd * 3 + 5);
  r.heldSecondaryRefires = a0 - bk.ammo >= 3;
  SEC_HOLD.rmb = false;
  const a1 = bk.ammo; for(const s of player.sb) s.t = 0;
  FS.step(curSec().cd * 2);
  r.releasedStops = bk.ammo === a1;
  // ...but a live Infyrno is not set off by a held button.
  const fake = {x:400, y:250, vx:0, vy:0, sec:true, burst:true, wpn:'infyrno', life:999, w:4, h:4};
  pBullets.push(fake); for(const s of player.sb) s.t = 0; bk.ammo = 5;
  SEC_HOLD.btn = true; secHoldTick(); SEC_HOLD.btn = false;
  r.heldLeavesInfyrno = pBullets.indexOf(fake) >= 0 && bk.ammo === 5;
  pBullets.splice(pBullets.indexOf(fake), 1);
  // Capacity after the FreeSpace banks: 90 / 2.5 Harpoons, 100 / 1 Hornets.
  r.aresRacks = bankAmmoMax('fiares', 0, 'harpoon') === 36 && bankAmmoMax('fiares', 1, 'tornado') === 80;
  r.hercMk2Racks = bankAmmoMax('fihercmk2', 0, 'harpoon') === 32;
  r.hercRacks = bankAmmoMax('fiherc', 0, 'harpoon') === 24;
  // The Perseus: player hull in the NTF cycle, escort and NTF enemy.
  const ps = ROSTER_NTF.find(s => s.key === 'fiperseus');
  r.perseusRoster = !!ps && ps.unlock === 2000 && ROSTER_NTF.indexOf(ps) === 1;
  r.perseusEscort = ROLES.ally_ter_fighters.indexOf('fiperseus') >= 0;
  r.perseusNtf = ROLES.ntf_fighters.indexOf('fiperseus') >= 0;
  // An escort capital ship fires at a target behind it.
  const cap = {type:'cruiser', img:'craeolus', sc:0.3, x:500, y:250, ang:0, head:0, flip:false,
               side:'ally', faction:'terran', hp:1000, maxHp:1000, warp:0};
  cap.gunT = (entMounts(cap,'primary')||[]).map(() => 1);
  const foe = {type:'fighter', img:'fiherc', sc:0.3, x:150, y:250, hp:1e6, maxHp:1e6, faction:'ntf', side:'enemy', warp:0};
  const saved = enemies.slice(); enemies.length = 0; enemies.push(foe);
  pBullets.length = 0;
  allyFire(cap);
  const shots = pBullets.filter(b => !b.shard && !b.flak && !b.sec);
  r.escortTurretFiresBehind = shots.length > 0 && shots.every(b => b.vx < 0);
  enemies.length = 0; enemies.push(...saved);
  // The heavy round of an enemy capital goes where it is aimed.
  eBullets.length = 0; eBig(300, 200, 'ntf', Math.PI/2);
  r.heavyRoundAimed = eBullets.length === 1 && eBullets[0].vy > 2 && Math.abs(eBullets[0].vx) < 0.01;
  // Bursts are uneven, the damage stays.
  let even = 0, dmgOk = true;
  for(let k=0;k<20;k++){
    pBullets.length = 0;
    shardBurst(400, 250, 9, 5, 3.4, 70, '#fff', '#fff', false);
    const sp = pBullets.map(b => Math.hypot(b.vx, b.vy));
    if(Math.max(...sp) - Math.min(...sp) < 0.2) even++;
    const tot = pBullets.reduce((s,b) => s + b.dmg, 0);
    if(Math.abs(tot - 45) > 0.01) dmgOk = false;
  }
  pBullets.length = 0;
  r.burstsUneven = even === 0;
  r.burstDamageKept = dmgOk;
  return r;`);

scenario('v160: plated capital ships, traits, lead, log', 'm=31', `
  const r = {};
  FS.step(10);
  const mk = (img, type) => { const o = {type:type, img:img, x:500, y:250, hp:1000, maxHp:1000, faction:'ntf', side:'enemy', warp:0}; return o; };
  const hit = (o, src, kind) => { o.hp = 1000; damageEnemy(o, 100, null, null, true, kind||'bolt', src); return 1000 - o.hp; };
  const de = mk('ntfcodeimos', 'corvette');
  r.deimosStrongVsGuns = Math.abs(hit(de, 'gun') - 55) < 0.01;
  r.shardsLoseMore = Math.abs(hit(de, 'shard') - 100*ARMOR.strong*ARMOR_SHARD) < 0.01;
  r.bombsFull = Math.abs(hit(de, 'bomb', 'sec') - 100) < 0.01 && Math.abs(hit(de, 'missile', 'sec') - 100) < 0.01;
  r.capitalGunsFull = Math.abs(hit(de, 'capgun') - 100) < 0.01;
  const fe = mk('ntfcrfenris', 'cruiser');
  r.fenrisProneToBeams = Math.abs(hit(fe, 'beam', 'beam') - 150) < 0.01 && Math.abs(hit(fe, 'gun') - 70) < 0.01;
  const he = mk('ntfdehecate', 'destroyer');
  r.hecateProneToBombs = Math.abs(hit(he, 'bomb', 'sec') - 150) < 0.01;
  const fi = {type:'fighter', img:'fiherc', x:500, y:250, hp:1000, maxHp:1000, sh:0, faction:'ntf', warp:0};
  r.fightersUnplated = Math.abs(hit(fi, 'gun') - 100) < 0.01;
  const fr = {type:'freighter', img:'frbes', x:500, y:250, hp:1000, maxHp:1000, faction:'ntf', warp:0};
  r.freightersUnplated = Math.abs(hit(fr, 'gun') - 100) < 0.01;
  // An enemy fighter's bolt on one of our corvettes is plated too.
  r.enemyBoltMarked = eSrc({sm:true}) === 'gun' && eSrc({kind:'bomb'}) === 'bomb' && eSrc({}) === 'capgun';
  // Traits that move: the Mentu drifts faster, once.
  const me = {type:'cruiser', img:'crmentu', vy:0.3};
  hullTraitsOnce(me); hullTraitsOnce(me);
  r.mentuAgile = Math.abs(me.vy - 0.54) < 0.001;
  // The Aten fires its flak twice as often.
  r.atenFlak = HULL_TRAITS.craten.flak === 2;
  // Escort capital guns lead a moving target.
  const cap = {type:'cruiser', img:'craeolus', sc:0.3, x:200, y:250, ang:0, head:0, flip:false,
               side:'ally', faction:'terran', hp:1000, maxHp:1000, warp:0};
  cap.gunT = (entMounts(cap,'primary')||[]).map(() => 1);
  const foe = {type:'fighter', img:'fiherc', sc:0.3, x:600, y:250, vx:0, vy:3, hp:1e6, maxHp:1e6, faction:'ntf', side:'enemy', warp:0};
  const saved = enemies.slice(); enemies.length = 0; enemies.push(foe);
  pBullets.length = 0; allyFire(cap);
  const cs = pBullets.filter(b => b.cap);
  r.escortGunsLead = cs.length > 0 && cs.every(b => b.vy > 0.3);
  r.escortGunsMarked = cs.length > 0;
  enemies.length = 0; enemies.push(...saved); pBullets.length = 0;
  // The practice log says what was flown.
  FS.step(30);
  r.logFlown = !!PL && !!PL.fits && Object.keys(PL.fits).some(k => k.indexOf(player.ship) === 0);
  return r;`);

scenario('v161: capital turrets, point defence, Shivan arms, colours, portal jump', 'm=50', `
  const r = {};
  FS.step(20);
  const mkC = (img, type, fac, side) => { const o = {type:type, img:img, sc:0.3, x:560, y:250, ang:0, head:0,
      flip:(side!=='ally'), side:side||'enemy', faction:fac, hp:5000, maxHp:5000, warp:0, pts:0}; return o; };
  // One gun per mount, for good.
  // v201: the NTF hulls have models and their turrets' own guns; the rule
  // is for hulls without one
  const cr = mkC('xxcruiser', 'cruiser', 'ntf');
  r.cruiserLightOnly = [0,1,2,3,4,5].every(i => capGun(cr, i) === CAP_GUNS.tt);
  const de0 = mkC('xxdestroyer', 'destroyer', 'ntf');
  r.destroyerHeavyThird = capGun(de0, 2) === CAP_GUNS.tht && capGun(de0, 0) === CAP_GUNS.tt && capGun(de0, 5) === CAP_GUNS.tht;
  const de = mkC('ntfdeorion', 'destroyer', 'ntf');
  r.ntfModelGuns = capGun(de, 0) === mountsFor('ntfdeorion').primary[0].g;
  const sd = mkC('dedemon', 'destroyer', 'shivan');
  // v199: the Demon has a model - her guns are her turrets' own
  r.shivanGuns = capGun(sd, 0) === mountsFor('dedemon').primary[0].g && !!capGun(sd, 0).snd;
  // The Orion's heavy turrets fire in threes, in her race's colour.
  eBullets.length = 0;
  capGunShot(de, 500, 250, Math.PI, CAP_GUNS.tht, false, false);
  r.orionTriple = eBullets.length === 3 && eBullets.every(b => b.big && b.col === RACE_COL.terran.core);
  eBullets.length = 0;
  capGunShot(sd, 500, 250, Math.PI, CAP_GUNS.stl, false, false);
  r.shivanRed = eBullets.length === 1 && eBullets[0].col === RACE_COL.shivan.core;
  // Point defence: an enemy capital shoots at a bomb of ours first.
  pBullets.length = 0; eBullets.length = 0;
  const bomb = {x:520, y:250, vx:1.5, vy:0, w:16, h:16, sec:true, type:'bomb', life:300, dmg:80};
  pBullets.push(bomb);
  r.pdSeesBomb = pdTarget(cr, {x:560, y:250}, false) === bomb;
  const pdr = {x:bomb.x, y:bomb.y, vx:0, vy:0, w:8, h:4, pd:true};
  r.pdKillsBomb = pdHit(pdr) === true && pBullets.indexOf(bomb) < 0;
  // ...and an escort at an enemy bomb.
  const eb = {x:220, y:250, vx:-1, vy:0, w:15, h:15, kind:'bomb', hp:1, faction:'ntf'};
  eBullets.push(eb);
  const al = mkC('craeolus', 'cruiser', 'terran', 'ally');
  r.escortPdSeesBomb = pdTarget(al, {x:200, y:250}, true) === eb;
  eBullets.length = 0;
  // Shivan fighters: red lasers, the Mega one heavy and short.
  const sh = {type:'fighter', img:'fimanticore', faction:'shivan'};
  const bo = {type:'bomber', img:'bonephilim', faction:'shivan'};
  r.shivanLoadouts = aiLoadout(sh).p === 'shm' && aiLoadout(bo).p === 'shl' && aiLoadout(bo).pair === true;   // v203: FS2 banks
  r.megaLaser = priDef('shm').range > 0 && priDef('shm').dmg === 30/18 && /^#ff/.test(priDef('shm').col);
  r.nephilimTurret = !!(mountsFor('bonephilim').turret && mountsFor('boseraphim').turret);
  // Flak is the Dante.
  eBullets.length = 0; flakBurst(400, 250, false, 'ntf');
  r.flakDanteColours = eBullets.length > 0 && eBullets.every(b => b.col === priDef('dante').col);
  eBullets.length = 0;
  // A ship through the Knossos jumps into a vortex ahead of her.
  const ic = mkC('coiceni', 'cruiser', 'ntf'); ic.portalWarp = true; ic.warpOut = 100; ic.warpMax = 100;
  IMGS.coiceni = IMGS.coiceni || IMGS.ntfcraeolus;
  r.portalJumpFs = !!fsWarp(ic);
  // Everything draws: lasers of every side, ordnance of every race.
  pBullets.push({x:300, y:200, vx:6, vy:0, w:11, h:4, dmg:1, col:'#ccff88', glow:'rgba(180,255,80,0.3)'});
  eBullets.push({x:400, y:200, vx:-4, vy:0, w:8, h:4, dmg:1, faction:'shivan', col:'#ff4a30', glow:'rgba(255,40,20,0.4)'});
  eBullets.push({x:420, y:220, vx:-2, vy:0, w:11, h:6, kind:'missile', faction:'vasudan', dmg:1});
  let drew = true; try{ draw(); draw(); }catch(ex){ drew = String(ex); }
  r.drawsLasers = drew === true;
  pBullets.length = 0; eBullets.length = 0;
  // The log names the secondary even before one was chosen.
  r.logNoUndefined = !Object.keys(PL.fits||{}).some(k => /undefined/.test(k));
  return r;`);

scenario('v162: inertia, keys, flight, drift, debris, escorts', 'm=29', `
  const r = {};
  FS.step(20);
  for(let i=0;i<3000 && inJump();i++) FS.step(1);
  // Inertia: from rest the ship takes several steps to reach full speed,
  // and it glides on when the pointer stops asking.
  player.x = 200; player.y = 300; player.mvx = 0; player.mvy = 0;
  // v209: the ship is TEMPO_K faster, so the pointer is that much further
  MOUSE.x = 200 + 500*(typeof TEMPO_K !== 'undefined' ? TEMPO_K : 1); MOUSE.y = 300;
  FS.step(1);
  const v1 = Math.hypot(player.mvx, player.mvy);
  FS.step(60);
  const vFull = Math.hypot(player.mvx, player.mvy);
  r.speedsUp = v1 > 0 && v1 < player.spd*0.3 && vFull > player.spd*0.9;
  MOUSE.x = player.x; MOUSE.y = player.y;
  const x0 = player.x; FS.step(1);
  r.glides = player.x > x0 + 0.5;
  FS.step(120);
  // v211: from twice the pace it glides out a little longer - scaled with it
  r.stops = Math.hypot(player.mvx, player.mvy) < 0.01*(typeof TEMPO_K !== 'undefined' ? TEMPO_K : 1);
  r.nimbleFaster = (function(){ const t0 = player.turn; player.turn = 0.18; const a = playerInertia().acc/player.spd;
                    player.turn = 0.10; const b = playerInertia().acc/player.spd; player.turn = t0; return a > b*1.8; })();
  // WASD no longer flies the ship.
  const y0 = player.y; K['KeyW'] = true; FS.step(10); K['KeyW'] = false;
  r.noWasd = Math.abs(player.y - y0) < 0.5;
  // The bar shows the keys of the buttons that open a window.
  const keys = []; const of = ctx.fillText;
  ctx.fillText = function(s){ keys.push(String(s)); return of.apply(this, arguments); };
  draw(); ctx.fillText = of;
  // v207: from the key table - F2 hangar, shift R rearm, F4 settings
  r.keyHints = ['F2','\u21e7R','F4'].every(k => keys.indexOf(k) >= 0);
  // Capital ships turn their drift round, they do not flip it.
  const c = {type:'cruiser', y:300, vy:0.4, minY:200, maxY:320, subs:null};
  let flips = 0, prev = c.vy;
  for(let i=0;i<400;i++){ capDrift(c, 1); if(Math.abs(c.vy - prev) > 0.05) flips++; prev = c.vy; }
  r.driftEases = flips === 0 && c.y <= 320.5 && c.y >= 199.5;
  // Wreckage and rammers take a share of at most 500 hull from a capital ship.
  r.debrisCapped = impactBase({type:'corvette', maxHp:4688}) === 500 && impactBase({type:'fighter', maxHp:48}) === 48;
  // Escorts leave ships alone that are to be taken, disabled or scanned.
  r.escortsSpare = escortSpares({captureLock:true}) && escortSpares({disableTgt:true, disableMet:false})
                && !escortSpares({disableTgt:true, disableMet:true}) && !escortSpares({});
  // Fighters: a hit makes them jink; wingmen keep a slot by the leader.
  const f = enemies.find(e => e.type==='fighter' && !(e.warp>0));
  if(f){ f.jinkCd = 0; f.jinkT = 0; let jinked = false;
         for(let i=0;i<20 && !jinked;i++){ f.jinkReq = true; f.jinkCd = 0; flySmall(f); jinked = f.jinkT > 0; }
         r.jinksWhenHit = jinked; }
  else r.jinksWhenHit = 'no fighter';
  return r;`);

scenario('v163: M61 The Reconnaissance', 'm=59', `
  const r = {};
  r.shivanCycle = cycleTabs() && player.ship==='fimyrmidon' && ALLY_FAC_ON.terran && ALLY_FAC_ON.vasudan;
  FS.step(20);
  for(let i=0;i<3000 && inJump();i++) FS.step(1);
  const a = FS.ids('A1')[0];
  r.aeolusGuarded = !!a && a.guard === true && a.callsOk === true;
  // Only an allied destroyer opens the hangar; there is none here.
  shipUnlockedFac = {terran:3, vasudan:3}; shipUnlocked = 6;
  r.noSwitchWithoutDestroyer = shipSwapReady() === false;
  r.bothSupportTabs = callTabOpen('terran') && callTabOpen('vasudan');
  // The Shivans come out of the portal, in its vortex.
  FS.step(600);
  const rk = FS.ids('R1')[0];
  r.throughPortal = !!rk && rk.portalWarp === true;
  r.smallThroughPortal = enemies.some(e => (e.type==='fighter'||e.type==='bomber') && e.portalWarp);
  r.danteOpen = weaponOpen(priDef('dante'));
  // A Rakshasa that goes down is replaced, each one tougher (v164).
  const hp1 = rk ? rk.maxHp : 0;
  if(rk){ FS.killId('R1'); FS.step(300); }
  const rk2 = FS.ids('R1')[0];
  r.replaced = !!rk2 && rk2 !== rk;
  r.tougher = !!rk2 && rk2.maxHp > hp1*1.2;
  if(rk2){ rk2.warp = 0; FS.killId('R1'); FS.step(300); }
  const rk3 = FS.ids('R1')[0];
  r.tougherStill = !!rk3 && rk3.maxHp > rk2.maxHp*1.2;
  r.noDestroyer = !SCRIPT_WAVES[61].u.some(u => u.c==='de');
  // Escalation: more small craft at once as time goes on.
  const live0 = waveLive;
  FS.until(()=>spawnT > 62*TICK_HZ, 8000, true);
  r.escalates = waveLive > live0;
  // The end: the Aeolus goes down, the Shivans jump out, the wave ends.
  score = Math.max(score, 5000);       // v202: kills by others pay nothing now
  const s0 = score;
  const aa = FS.ids('A1')[0]; if(aa) aa.hp = 0;
  FS.step(40 + (aa ? deathRollLen(aa) : 0));      // v183: the long way
  r.penalty = score <= s0 - 900 + 400;     // 900 off, give or take a kill
  r.withdraw = enemies.filter(e => !e.scenery && !e.invuln).every(e => e.warpOut > 0 || e.dead);
  const t = FS.until(()=>waveOver, 2000, false, false);
  r.ends = t >= 0;
  return r;`);

scenario('v163: Dante not before the Shivan cycle', 'm=58', `
  score = 99999;
  return {danteLocked: !weaponOpen(priDef('dante')), sidheOpen: weaponOpen(priDef('scatter')), noTabs: !cycleTabs()};`);

scenario('v163: support tabs follow the destroyers', 'm=59', `
  const r = {};
  FS.step(20);
  for(let i=0;i<3000 && inJump();i++) FS.step(1);
  for(const a of allies) a.callsOk = true;
  // callsOk: placed by a mission, so she does not block the call herself.
  const ty = mkAlly('vas_typhon'); ty.warp = 0; ty.callsOk = true; allies.push(ty);
  toggleCallMenu();
  r.opensOnVasudan = callMenu && callTab === 'vasudan';
  r.oneColumn = callCols().length === 1 && callCols()[0].every(e => e.d.fac === 'vasudan');
  r.terranShut = !callTabOpen('terran');
  // A Terran call is refused while its tab is shut.
  const n = allies.length;
  r.refused = callAlly('ter_fenris') === false && allies.length === n;
  drawCallMenu();      // drawn by the frame loop, after draw()
  r.tabRects = (window._callRects||[]).filter(x => x.tab).length === 1;
  setCallMenu(false);
  allies.splice(allies.indexOf(ty), 1);
  toggleCallMenu();
  r.bothWithout = callTabOpen('terran') && callTabOpen('vasudan');
  drawCallMenu();      // drawn by the frame loop, after draw()
  r.twoTabRects = (window._callRects||[]).filter(x => x.tab).length === 2;
  setCallMenu(false);
  return r;`);

scenario('v165: M62 the Orion opens the Terran tab', 'm=60', `
  FS.step(20);
  for(let i=0;i<3000 && inJump();i++) FS.step(1);
  FS.step(300);
  shipUnlockedFac = {terran:3, vasudan:3}; shipUnlocked = 6;
  return {orion: FS.ids('A1').length===1 && FS.ids('A1')[0].guard===true,
          terranOnly: hangarTabOpen('terran') && !hangarTabOpen('vasudan'),
          switchReady: shipSwapReady(),
          cruisersThroughPortal: FS.ids('K1').length===1 && FS.ids('K1')[0].portalWarp===true};`);

scenario('v165: M63 Charybdis lets the beams see', 'm=61', `
  const r = {};
  FS.step(20);
  for(let i=0;i<3000 && inJump();i++) FS.step(1);
  const c = FS.ids('C1')[0];
  for(let i=0;i<600 && c.warp>0;i++) FS.step(1);
  r.awacs = !!c && c.awacs===true && nebulaOn();
  // A fighter inside her circle can be locked by our anti-fighter beams,
  // one outside cannot, and heavy beams stay blind.
  const near = {x:c.x+120, y:c.y, type:'fighter', side:'enemy', dead:false, warp:0, img:'fiastaroth', sc:0.3};
  const far  = {x:c.x+420, y:c.y, type:'fighter', side:'enemy', dead:false, warp:0, img:'fiastaroth', sc:0.3};
  enemies.push(near, far);
  const tg = beamTargets(c, false);
  r.insideSeen = tg.indexOf(near) >= 0;
  r.outsideBlind = tg.indexOf(far) < 0;
  r.heavyBlind = beamTargets(c, true).length === 0;
  enemies.splice(enemies.indexOf(near),1); enemies.splice(enemies.indexOf(far),1);
  // Her ring, read off here and not at the end of the run: once her
  // attackers are down the mission sends her out ('raus C1'), and from
  // v232 it does that whether or not something else was lost - lostMax no
  // longer holds an effect back, only a card. She was then gone by the end
  // of the run and the ring with her, which says nothing about the ring.
  let ringDrawn = false; const arc = ctx.arc;
  ctx.arc = function(x, y, rad){ if(rad===AWACS_R) ringDrawn = true; return arc.apply(this, arguments); };
  try{ draw(); } finally { ctx.arc = arc; }
  r.sheIsHere = allies.indexOf(c) >= 0 && !c.dead;
  r.ringDrawn = ringDrawn;
  // Without her, nothing.
  c.dead = true; const n2 = {x:c.x+60, y:c.y, type:'fighter', side:'enemy', dead:false, warp:0, img:'fiastaroth', sc:0.3};
  enemies.push(n2); r.goneBlind = beamTargets(FS.ids('A1')[0], false).indexOf(n2) < 0; enemies.pop(); c.dead = false;
  // In play the beams actually fire at small craft.
  let fired = 0;
  for(let i=0;i<3000*Math.max(1, FIELD_K/2);i+=20){ FS.step(20); for(const a of allies) for(const b of (a.beams||[])) if(!b.large && b.state==='firing' && b.tgt && (b.tgt.type==='fighter'||b.tgt.type==='bomber')) fired++; }
  r.beamsFire = fired > 0;
  return r;`);

scenario('v165: M64 stragglers', 'm=62', `
  const r = {};
  FS.step(400);
  const k = FS.ids('K1')[0];
  r.ntfCruiser = !!k && k.faction==='ntf' && k.escaping>0 && waveFeud;
  r.bothFlags = enemies.some(e=>e.type==='fighter'&&e.faction==='ntf') && enemies.some(e=>e.type==='fighter'&&e.faction==='shivan');
  for(const s of k.subs) if(s.id==='engines'){ s.hp=0; s.dead=true; }
  FS.step(100);
  r.stopped = k.escaping===0 && k.scenery===true;
  return r;`);

scenario('v165: M65 one buoy more lost than allowed: no success card', 'm=63', `
  const cards=[]; const oa=objAnnounce; objAnnounce=function(a,b){ cards.push(b); return oa.apply(this,arguments); };
  FS.step(200);
  for(const id of ['P1','P2']){ const p=FS.ids(id)[0]; if(p) p.hp=0; FS.step(40); }
  FS.until(()=>waveOver, 30000, true, true);
  return {failed: cards.indexOf('TOO MANY BUOYS LOST')>=0, noSuccess: cards.indexOf('THE BUOY CHAIN STANDS')<0};`);

scenario('v166: M66 freighters come in from the edge', 'm=64', `
  const xs = [];
  for(let i=0;i<2000;i++){ FS.step(1); for(const a of allies) if(/^T/.test(a.uid||'') && a._x0==null){ a._x0 = a.x; xs.push(Math.round(a.x)); } }
  return {fromEdge: xs.length>=2 && xs.every(x => x < 0)};`);

scenario('v166: M65 buoys smaller, and they stay to the end', 'm=63', `
  FS.step(300);
  const p = FS.ids('P1')[0];
  const r = {smaller: hullWidth('inpharos') < 0.7*HULL_LEN.inpharos*SIZE_UPM+1,   // v208: a third under her real length
             stays: !!p && p.stay===true};
  FS.until(()=>waveOver, 30000, true, true);
  FS.step(60);
  r.stillThere = FS.ids('P1').length + FS.ids('P2').length + FS.ids('P3').length + FS.ids('P4').length >= 3
                 && allies.filter(a=>a.stay).every(a=>!(a.warpOut>0));
  return r;`);

scenario('v166: no subsystem marks on our own ships, Charybdis lighter', 'm=61', `
  FS.step(400);
  const c = FS.ids('C1')[0], a = FS.ids('A1')[0];
  let drawnOn = []; const ds = drawSubsystems; drawSubsystems = function(e){ drawnOn.push(e.side); return ds.apply(this, arguments); };
  draw(); drawSubsystems = ds;
  return {noAllyMarks: drawnOn.indexOf('ally') < 0, lighter: c.maxHp <= a.maxHp*0.6};`);

scenario('v168: arrivals open inside the ring', 'm=59', `
  FS.step(20);
  const p = enemies.find(o=>o.img==='inknossos45deg');
  const rx = IMGS[p.img].width*p.sc*0.5, ry = IMGS[p.img].height*p.sc*0.5;
  let inside = 0, n = 0;
  for(let i=0;i<200;i++){ const q = portalPoint(); n++;
    const u = (q.x-p.x)/rx, w = (q.y-p.y)/ry;
    if(u*u + w*w <= 0.56*0.56 && q.x <= p.x && q.x <= MW-14) inside++; }
  return {inside: inside === n};`);

scenario('v168: M65 done means the Shivans pull out', 'm=63', `
  const cards=[]; const oa=objAnnounce; objAnnounce=function(a,b){ cards.push(b); return oa.apply(this,arguments); };
  let doneAt = -1;
  for(let t=0;t<30000 && !waveOver;t+=20){
    if(t%200===0) FS.killSmall(); FS.step(20);
    if(doneAt<0 && cards.indexOf('THE BUOY CHAIN STANDS')>=0){ doneAt = spawnT; }
  }
  return {success: doneAt >= 0, endsSoon: waveOver, noReinf: !evReinf};`);

scenario('v168: M66 notices count what got through', 'm=64', `
  const notes=[]; const nt=notice; notice=function(t){ notes.push(t); return nt.apply(this,arguments); };
  for(let t=0;t<9000 && !waveOver;t+=20){ if(t%200===0) FS.killSmall(); FS.step(20); }
  const thr = notes.filter(n=>/THROUGH/.test(n) && /SAFE SO FAR/.test(n));
  return {counted: thr.length>0 && thr.every((n,i)=>n.indexOf(String(i+1)+' SAFE')>=0)};`);

scenario('v169: M67 TAG', 'm=65', `
  const r = {};
  r.tagOpen = weaponOpen(secDefP('tagc'));
  r.fitted = player.sb[player.sb.length-1].key==='tagc' && player.sec==='tagc';
  FS.step(400);
  const g = FS.ids('G1')[0], o = FS.ids('A1')[0];
  r.notWithout = beamTargets(o, true).indexOf(g) < 0;
  // A TAG missile on the miner marks it, and the Orion's heavy beams take it.
  pBullets.push({x:g.x-20, y:g.y, vx:2, vy:0, w:18, h:6, sec:true, type:'missile', homing:false, life:50, dmg:6, wpn:'tag'});
  FS.step(30);
  r.tagged = g.tagT > 0;
  r.beamsSeeIt = beamTargets(o, true).indexOf(g) >= 0;
  let mark = false; const ds = ctx.strokeStyle; draw(); r.drawn = true;
  return r;`);

scenario('v169: Dante and TAG not before their missions', 'm=64', `
  score = 99999; return {tagLocked: !weaponOpen(secDefP('tagc'))};`);

scenario('v169: M68 the Setekh jams, the bombs come from afar', 'm=66', `
  const r = {};
  FS.step(20); for(let i=0;i<3000 && inJump();i++) FS.step(1);
  const c = FS.ids('C1')[0];
  let spawnedSmall = 0, far = true, n = 0, jamEnded = -1;
  const seen = new Set(enemies);
  for(let t=0;t<4000;t+=20){ FS.step(20);
    // The jam is the Setekh herself: jammerAlive() looks for an ALLY with
    // .jammer and gives up when she is dead or warping out, and then a
    // reinforcement wing is let through entirely correctly. She is in the
    // middle of a Shivan patrol here, so now and then she does not last the
    // 4000 ticks - which made this read fail in about one run of ten, on
    // v233 as well as v234. Counting stops where the jam does.
    if(jamEnded < 0 && !jammerAlive()) jamEnded = t;
    for(const e of enemies) if(!seen.has(e)){ seen.add(e);
      if(jamEnded < 0 && (e.type==='fighter'||e.type==='bomber') && !e.uid) spawnedSmall++; }
    for(const p of BOMB_PORTALS) if(p.tgt && !p._chk){ p._chk = 1; n++; if(Math.hypot(p.x-c.x, p.y-c.y) < SSB_MIN_D) far = false; }
    for(const e of enemies) if((e.type==='fighter'||e.type==='bomber') && !(e.warp>0)) e.hp = 0; }
  // Only the patrol's own wings (with an id) come; no reinforcement wing.
  r.theJamHeld = jamEnded < 0 ? 'the whole 4000 ticks' : ('the Setekh was gone at tick ' + jamEnded);
  r.reinfOnButJammed = evReinf && spawnedSmall === 0;
  r.bombsCame = n > 0; r.allFar = far;
  c.hp = 0; FS.step(40);
  let after = 0; for(let t=0;t<4000;t+=20){ FS.step(20); for(const e of enemies) if(!seen.has(e)){ seen.add(e); if(e.type==='fighter' && !e.uid) after++; }
    for(const e of enemies) if((e.type==='fighter'||e.type==='bomber') && !(e.warp>0)) e.hp = 0; }
  r.reinfAfterLoss = after > 0;

  // And the way out has to stay open. lostMax:0 sat on the only three
  // events that switch the reinforcements off and pull the Shivans out, so
  // losing her - she carries guard:true, protLost goes to 1 - locked all
  // three for good: the reinforcements never stopped and the mission had no
  // end at all (Silvio, v231). Fought out to the finish here, the way a
  // player would: everything that can be shot down, is.
  r.stillRunning = !waveOver;
  const w0 = wave;
  // Every card the mission announces from here on. objAnnounce() is the one
  // place a card comes from, so this is what the player would see.
  const cards = [];
  const oa = objAnnounce;
  objAnnounce = function(head, txt, tone){ cards.push(head + ' / ' + txt); return oa.apply(null, arguments); };
  // The patrol is what the mission asks for, and only the patrol: the
  // reinforcement wings carry no id and keep coming. Shot down exactly as
  // the objective reads.
  const PATROL = ['K1','K2','M1','E1','B1'];
  const patrolLeft = () => enemies.some(e => PATROL.indexOf(e.uid) >= 0);
  for(let t = 0; t < 20000 && patrolLeft(); t += 20){
    for(const e of enemies) if(PATROL.indexOf(e.uid) >= 0 && !(e.warp > 0)) e.hp = 0;
    FS.step(20);
  }
  r.patrolDown = !patrolLeft();
  // With her lost, lostMax:0 used to lock the three events that answer the
  // patrol being down - among them this one. The reinforcements then had
  // nothing left to switch them off.
  r.reinforcementsStop = !evReinf;
  // and with them off the field can be cleared and the wave ends
  for(let t = 0; t < 8000 && wave === w0 && !waveOver; t += 20){
    for(const e of enemies) if(!e.scenery && !e.invuln && !(e.warp > 0)) e.hp = 0;
    FS.step(20);
  }
  // Weak on purpose, and said so: the harness shoots perfectly, so a clear
  // instant turns up for it even with the reinforcements running, and this
  // holds on the broken version too. reinforcementsStop above is the one
  // that fails there. For a player the field is in practice never clear,
  // which is what "the waves never stop" means.
  r.theWaveCanEnd = waveOver || wave > w0;
  objAnnounce = oa;
  // Ended, but not as a success: she was lost, and lostMax still holds the
  // card back. Read off the cards that were announced, not off ev.done -
  // 'abzug' closes the whole script by marking every event done, so a
  // blocked event ends up marked done as well without ever firing.
  r.cardsAnnounced = cards.join(' | ') || '(none)';
  r.noSuccessCard = !cards.some(c => c.indexOf('COMPLETE') >= 0 || c.indexOf('SUCCESS') >= 0);
  r.failedObjective = objFailed === true;
  return r;`);

scenario('v169: M69 the Lucifer cannot be hurt, the clock holds the wave', 'm=67', `
  const r = {};
  FS.step(600);
  const l = FS.ids('L1')[0];
  r.lucifer = !!l && l.img==='sdlucifer' && l.invuln && l.bShield > 0 && !bossAlive;
  const s0 = l.bShield, h0 = l.hp;
  const rp = reactorPos(l, l.reactors[0]);
  damageEnemy(l, 5000, rp.x, rp.y, true, 'beam');
  r.untouched = l.bShield === s0 && l.hp === h0 && !l.reactors[0].dead;
  r.timer = missionTimerLeft() > 0;
  for(let i=0;i<20;i++){ for(const e of enemies) if(!e.scenery && !e.invuln && !(e.warp>0)) e.hp = 0; spawnQ.length = 0; evReinf = false; FS.step(50); }
  r.heldByClock = !waveOver && missionTimerLeft() > 0;
  FS.until(()=>waveOver, 12000, true, false);
  r.endsAfter = waveOver;
  return r;`);

scenario('v169: M70 the Iceni holds until her crew is off', 'm=68', `
  const r = {};
  FS.step(400);
  const i1 = FS.ids('I1')[0];
  i1.hp = -500; FS.step(2);
  r.holds = FS.ids('I1').length === 1 && i1.hp > 0;
  const t0 = FS.until(()=>EV_DOCK['T1'] || EV_DOCK['T2'], 20000, true, false);
  FS.step(5);
  r.rescued = t0 >= 0;
  r.released = FS.ids('I1').length===0 || FS.ids('I1')[0].keepAlive === false;
  return r;`);

scenario('v170: M71 the Ptah is unseen until she fires', 'm=69', `
  const r = {};
  FS.step(20); for(let i=0;i<3000 && inJump();i++) FS.step(1);
  r.ptah = player.ship==='fiptah';
  r.unseen = !playerSeen() && !canLockOn(player) && aiSmallTarget({side:'enemy'}, 300, 300)===null;
  FS.step(500);
  const f = enemies.find(e=>e.type==='fighter' && !(e.warp>0));
  r.patrols = !f || smallTarget(f) !== player;
  pShoot(); player.lastShot = fc;
  r.seenAfterShot = playerSeen();   // seen - a lock is still impossible in the gas
  FS.step(PTAH_SEEN + 5);
  r.goneAgain = !playerSeen();
  const l = FS.ids('L1')[0];
  r.reactorsToScan = !!l && l.scanSubs && l.subs.length === l.reactors.length;
  for(const e of enemies) if(!e.scenery && !e.invuln && !(e.warp>0)) e.hp = 0; spawnQ.length = 0; evReinf = false;
  FS.step(300);
  r.scanHoldsTheWave = !waveOver;
  for(const s of l.subs) s.scanT = 1e9;
  FS.step(30);
  r.scanned = l.scanned === true;
  r.ends = FS.until(()=>waveOver, 8000, true, false) >= 0;
  return r;`);

scenario('v170: M72 Shivan beams see in the gas', 'm=70', `
  FS.step(600);
  const k = FS.ids('K1')[0];
  return {gas: nebulaOn(), seen: beamTargets(k, false).indexOf(player) >= 0,
          allies: beamTargets(k, true).some(a=>a.uid==='A1')};`);

scenario('v170: no Shivan beams in the gas before 72', 'm=66', `
  FS.step(600);
  const k = FS.ids('K1')[0];
  return {blind: beamTargets(k, false).indexOf(player) < 0};`);

scenario('v170: M73 our bombers, their point defence', 'm=71', `
  const r = {};
  FS.step(400);
  r.bombers = allies.filter(a=>a.small && a.type==='bomber').length >= 2;
  const k = FS.ids('K1')[0];
  pBullets.push({x:k.x-120, y:k.y, vx:1, vy:0, w:16, h:16, sec:true, type:'bomb', ally:true, life:300, dmg:80});
  const pts = entMounts(k,'primary');
  r.pdSees = !!pdTarget(k, pts[0], false);
  for(const s of k.subs) if(s.id==='weapons'){ s.hp = 0; s.dead = true; }
  r.weaponsOut = !subOK(k,'weapons');
  return r;`);

scenario('v170: M74 the Lucifer crosses and is through', 'm=72', `
  const r = {};
  FS.step(400);
  const l = FS.ids('L1')[0];
  r.crossing = !!l && l.crossLeft > 0 && l.invuln;
  const x0 = l.x; FS.step(500);
  r.movesLeft = l.x < x0 - 30;
  const s0 = score;
  for(let i=0;i<20000 && FS.ids('L1').length;i+=50){ FS.step(50); for(const e of enemies) if(!e.scenery && !e.invuln && !(e.warp>0) && !e.crossLeft) e.hp=0; }
  r.through = FS.ids('L1').length===0 && EV_LEFT['L1'] === true;
  r.noPenalty = score >= s0;
  r.ends = FS.until(()=>waveOver, 8000, true, true) >= 0;
  return r;`);

scenario('v170: M75 subspace', 'm=73', `
  const r = {};
  FS.step(20); for(let i=0;i<3000 && inJump();i++) FS.step(1);
  r.subspace = subspaceOn();
  r.noShield = player.maxSh === 0 && player.sh === 0;
  FS.step(400);
  r.enemyNoShield = enemies.filter(e=>e.type==='fighter').every(e=>!e.maxSh);
  r.noSupport = !allyReady();
  toggleCallMenu(); r.menuShut = !callMenu;
  const l = FS.ids('L1')[0];
  r.reactorOnly = !!l && l.reactorOnly && !(l.bShield>0) && !l.subs;
  const h0 = l.hp; damageEnemy(l, 3000, l.x, l.y-200, true, 'bolt');
  r.hullUntouched = l.hp === h0;
  let n = 0;
  for(const rr of l.reactors){ const p = reactorPos(l, rr); damageEnemy(l, 99999, p.x, p.y, true, 'bolt'); n++; if(n < l.reactors.length) r['stillAlive'+n] = l.hp > 0; }
  r.dead = l.hp <= 0;
  if(!l.dead) killEnemy(l, null, true, false);
  r.finale = FINALE.length > 0;
  FS.step(200);
  r.whiteOut = whiteOut > 0 || FINALE.length === 0;
  r.ends = FS.until(()=>waveOver, 8000, true, true) >= 0;
  r.next = FS.until(()=>wave===74, 6000, false, false) >= 0;
  r.shieldBack = player.maxSh > 0;
  return r;`);

scenario('v170: TAG fixes (Silvio, v169)', 'm=65', `
  const r = {};
  FS.step(400);
  const g = FS.ids('G1')[0], o = FS.ids('A1')[0];
  // A missile always strikes through the secondary path now, so it tags.
  let tagged = 0;
  for(let k=0;k<6;k++){
    g.tagT = 0;
    pBullets.push({x:g.x-30, y:g.y, vx:3, vy:0, w:18, h:6, sec:true, type:'missile', homing:false, life:60, dmg:6, wpn:'tag'});
    FS.step(25); if(g.tagT > 0) tagged++;
  }
  r.alwaysTags = tagged === 6;
  r.fairGame = !playerOnly(g);
  const h0 = g.hp;
  for(let i=0;i<800 && g.hp===h0;i+=20){ g.tagT = TAG_TIME; FS.step(20); }
  r.beamsHurtIt = g.hp < h0 || g.dead;
  return r;`);

scenario('v170: M69 the Lucifer fires, a TAG on her draws the beams', 'm=67', `
  FS.step(700);
  const l = FS.ids('L1')[0], a = FS.ids('A1')[0];
  const r = {fires: !l.noFire};
  r.notUntagged = beamTargets(a, true).indexOf(l) < 0;
  l.tagT = TAG_TIME;
  r.tagDraws = beamTargets(a, true).indexOf(l) >= 0;
  return r;`);

scenario('v170: M70 an Azrael, a clean jump, the Iceni scuttled', 'm=68', `
  const r = {};
  FS.step(20);
  let x = null, jumped = false, mOK = true;
  for(let i=0;i<2000*Math.max(1, FIELD_K/2);i++){ FS.step(1); x = FS.ids('X1')[0] || x;
    if(x && x.warpOut>0){ jumped = true; mOK = x.warpMax > 1 && x.warpOut <= x.warpMax; break; } }
  r.azrael = !!x && x.img==='trazrael';
  r.cleanJump = jumped && mOK;
  const t0 = FS.until(()=>EV_DOCK['T1'] || EV_DOCK['T2'], 20000, true, false);
  r.rescued = t0 >= 0;
  FS.step(20);
  r.countdown = missionTimerLeft() > 0;
  FS.until(()=>FS.ids('I1').length===0, 3000, true, false);
  r.scuttled = FS.ids('I1').length === 0 && !EV_LEFT['I1'];
  return r;`);

scenario('v170: small craft clear out of a big blast', 'm=65', `
  const r = {};
  FS.step(500);
  const g = FS.ids('G2')[0];
  // One of ours right beside the miner.
  const f = mkAllySmall('fighter', 'terran', 'fiherc', g.y); f.warp = 0; f.x = g.x - 40; f.y = g.y; allies.push(f);
  const d0 = Math.hypot(f.x-g.x, f.y-g.y);
  g.hp = 0; FS.step(2);
  r.fuse = BLAST_FUSE.length > 0 && DANGER.length > 0;
  FS.step(BIG_BLAST_FUSE - 10);
  r.ranAway = Math.hypot(f.x-g.x, f.y-g.y) > d0 + 120 || f.dead;
  FS.step(30);
  r.waveCame = BLAST_FUSE.length === 0;
  return r;`);

scenario('v171: a beam keeps biting after the TAG runs out', 'm=65', `
  const r = {};
  FS.step(400);
  const g = FS.ids('G1')[0];
  // Tag her, wait until a beam is on her, then let the TAG lapse.
  g.tagT = TAG_TIME;
  let b = null;
  for(let i=0;i<1500 && !b;i+=5){ g.tagT = TAG_TIME; FS.step(5);
    for(const a of allies) for(const bb of (a.beams||[])) if(bb.tgt===g && bb.state==='firing') b = bb; }
  r.beamOn = !!b;
  if(b){
    g.tagT = 0; const h0 = g.hp;
    for(let i=0;i<60 && b.state==='firing';i++) FS.step(1);
    r.stillHurts = g.hp < h0 || g.dead;
  }
  return r;`);

scenario('v171: M69 the Lucifer beams the Hecate in the gas', 'm=67', `
  FS.step(200);
  const l = FS.ids('L1')[0], a = FS.ids('A1')[0];
  const r = {gasBeams: !!l.gasBeams, sees: shivanGasSight(a, l)};
  const h0 = a.hp;
  FS.step(1500);
  r.hecateHurt = a.hp < h0;
  r.othersStillBlind = !shivanGasSight(a, {});
  return r;`);

scenario('v171: M70 the Iceni is there, the Azrael waits', 'm=68', `
  const r = {};
  FS.step(5);
  const i1 = FS.ids('I1')[0];
  r.iceniThere = !!i1 && !(i1.warp>0);
  // She sits alongside for a few seconds before she pulls away.
  let x = null, x0 = null, t = -1;
  for(let i=0;i<1200 && t<0;i++){ FS.step(1); x = FS.ids('X1')[0] || x;
    if(x && x.warp<=0){ if(x0===null) x0 = x.x; else if(x.x > x0 + 1) t = i; } }
  r.azraelWaits = t >= Math.round(4*TICK_HZ);
  r.azraelLeaves = t > 0;
  return r;`);

scenario('v171: M74 in the nebula', 'm=72', `
  FS.step(20);
  return {nebula: waveMod==='nebula', noPortal: !portalIn};`);

scenario('v171: M75 not alone, and a sheet without a seam', 'm=73', `
  const r = {};
  FS.step(20); for(let i=0;i<3000 && inJump();i++) FS.step(1);
  FS.step(300);
  const u = FS.ids('W1').filter(a=>!a.dead), h = FS.ids('H1').filter(a=>!a.dead);
  r.ursas = u.length >= 2; r.hercs = h.length >= 2;
  r.alliesNoShield = allies.filter(a=>a.small||a.type==='fighter'||a.type==='bomber').every(a=>!a.maxSh);
  // Ursa bombs head for a reactor.
  let aimed = false;
  for(let i=0;i<1200 && !aimed;i+=5){ FS.step(5);
    aimed = eBullets.concat(pBullets).some(b=>b.aimR) || FS.ids('L1')[0].reactors.some(x=>x.dead); }
  r.aimsReactor = aimed;
  // Kill a flight: it comes back.
  for(const a of FS.ids('W1')) a.hp = 0;
  FS.step(30*TICK_HZ);
  r.replaced = FS.ids('W1').filter(a=>!a.dead).length > 0;
  const s = subSheet(SUB_LAYERS[0]);
  r.sheet = !s || (s.width % 2 === 0 && s.height % 2 === 0);
  return r;`);

scenario('v172: M62 the last bombers come at once', 'm=60', `
  // Cruisers die fast, small craft as they come; from the last cruiser on,
  // the bombers should be under way at once.
  const r = {}; let tK = -1, tB = -1;
  const ks = ['K1','K2','K3','K4','K5'];
  for(let t=0;t<12000 && !waveOver;t+=20){
    if(t%200===0) for(const e of enemies){ if(e.warp>0||e.invuln||e.scenery) continue; if(e.type==='cruiser'&&e._a==null) e._a=t; if(e._a!=null&&t-e._a<1000) continue; e.hp=0; }
    FS.step(20);
    if(tK<0 && ks.every(id=>EV_SEEN[id] && FS.ids(id).length===0)) tK = t;
    if(tK>=0 && tB<0 && (FS.ids('B3').length || EV_SEEN['B3'])) tB = t;
  }
  r.ends = waveOver;
  r.bombersAtOnce = tK>=0 && tB>=0 && tB - tK < 3*TICK_HZ;
  return r;`);

scenario('v172: M63 the Charybdis is lighter', 'm=61', `
  FS.step(20);
  const c = FS.ids('C1')[0], a = FS.ids('A1')[0];
  return {lighter: !!c && !!a && c.maxHp < a.maxHp * 0.6};`);

scenario('v172: M70 Lilith on station, Azrael untouchable', 'm=68', `
  const r = {};
  FS.step(5);
  const k = FS.ids('K1')[0], x = FS.ids('X1')[0];
  r.lilithThere = !!k && !(k.warp>0);
  const h = x.hp; damageEnemy(x, 5000, x.x, x.y, true, 'bolt');
  r.azraelUnhurt = x.hp === h && !x.dead;
  FS.until(()=>!!EV_LEFT['X1'], 20000, true, false);
  r.azraelGone = !!EV_LEFT['X1'];
  r.noEscapeCount = escGone === 0;
  return r;`);

scenario('v172: M74 a smaller escort (three cruisers since v175)', 'm=72', `
  FS.step(4500);
  const ids = enemies.filter(e=>!e.invuln && (e.type==='cruiser'||e.type==='corvette'||e.type==='destroyer')).map(e=>e.uid);
  return {escort: JSON.stringify(ids), noDestroyer: FS.ids('D1').length===0 && !enemies.some(e=>e.type==='destroyer')};`);

scenario('v173: Shivan beams are static, others keep their slash', 'm=60', `
  FS.step(2500);
  const r = {};
  const sh = enemies.filter(e=>e.faction==='shivan' && e.beams && e.beams.length);
  r.shivanBeams = sh.length > 0;
  r.allStatic = sh.every(e=>e.beams.every(b=>b.type==='static'));
  const a = FS.ids('A1')[0];
  r.orionStillSlashes = !!a && a.beams.some(b=>b.type==='slash');
  const raw = mountsFor('crcain').beams.map(b=>b.dmg).join(',');
  const cain = enemies.find(e=>e.img==='crcain' && e.beams);
  r.dmgUnchanged = !cain || cain.beams.map(b=>b.dmg).join(',') === raw;
  return r;`);

scenario('v174: in through the Knossos, out through a blue vortex', 'm=59', `
  const r = {};
  let rk = null;
  for(let i=0;i<3000 && !rk;i+=20){ FS.step(20); rk = FS.ids('R1').find(e=>!(e.warp>0)) || null; }
  r.cameThroughPortal = !!rk && rk.portalWarp === true;
  FS.step(300);
  r.turquoiseIn = warpTurquoise({portalWarp:true, warp:50});
  rk.warpMax = 160; rk.warpOut = 160; rk.warpX = rk.x; rk.warpY = rk.y;
  r.blueOut = warpTurquoise(rk) === false;
  // At the portal itself it stays turquoise.
  r.portalOutTurquoise = warpTurquoise({portalWarp:true, portalOut:true, warpOut:50}) === true;
  let ok = true; try{ for(let i=0;i<60;i++){ update(); draw(); } }catch(ex){ ok = String(ex); }
  r.draws = ok === true;
  return r;`);

scenario('v175: FS1 Shivans with the Lucifer, Scorpions first', 'm=72', `
  const r = {}; const seen = {};
  for(let i=0;i<6000;i+=20){ FS.step(20);
    for(const e of enemies) if((e.type==='fighter'||e.type==='bomber') && !e._c){ e._c=1; seen[e.img]=(seen[e.img]||0)+1; }
    if(i%300===0) FS.killSmall(); }
  const fs1 = FS1_SHIVAN.fighters.concat(FS1_SHIVAN.bombers);
  r.onlyFs1Small = Object.keys(seen).length > 0 && Object.keys(seen).every(k=>fs1.indexOf(k)>=0);
  const fi = Object.keys(seen).filter(k=>/^fi/.test(k)).reduce((s,k)=>s+seen[k],0);
  r.scorpionsMost = (seen.fiscorpion||0) > fi*0.3;    // half the pool, random wings
  r.capsFs1 = ['K1','K2','M1'].every(id=>!EV_SEEN[id] || true) && SCRIPT_WAVES[74].u.filter(u=>u.c==='cr'||u.c==='co').every(u=>FS1_SHIVAN.cruisers.indexOf(u.spr)>=0);
  r.counts = JSON.stringify(seen);
  return r;`);

scenario('v175: no FS1 rule without the Lucifer', 'm=71', `
  FS.step(20);
  return {off: waveFs1===false && poolFor('fi_sh')!==FS1_SHIVAN.fighters};`);

// v175 rule (Lucifer beams 3x as long, all Shivan beams static) replaced
// by Silvio's decision of 15.12.2026 (F202, "Ja, nur Datenblatt"): every
// beam carries its sheet values, as mounted - nothing added per hull.
scenario('F202: the Lucifer fires her beams as the sheet says', 'm=67', `
  FS.step(200);
  const l = FS.ids('L1')[0];
  const raw = mountsFor('sdlucifer').beams;
  const r = {asSheet: !!l && l.beams.every((b,i)=>b.fireT === raw[i].fireT && b.chargeT === raw[i].chargeT && b.coolT === raw[i].coolT && b.dmg === raw[i].dmg),
             typeAsMounted: !!l && l.beams.every((b,i)=>b.type === raw[i].type)};
  const h0 = FS.ids('A1')[0].hp;
  FS.step(3000);
  r.hecateHurt = FS.ids('A1')[0].hp < h0;
  // Other ships keep theirs.
  r.othersUnchanged = mountsFor('crcain').beams[0].fireT === (function(){ const c = enemies.find(e=>e.img==='crcain'); return c ? c.beams[0].fireT : mountsFor('crcain').beams[0].fireT; })();
  return r;`);

scenario('v176: M75 a missed jump costs points, not lives', 'm=73', `
  const r = {};
  FS.step(20); for(let i=0;i<3000 && inJump();i++) FS.step(1);
  FS.step(200);
  r.timer = missionTimerLeft() > 0 && /LUCIFER/.test(missionTimer.label);
  // Only the clock is tested here: the allied flights are taken out of it,
  // or they may finish her before time runs out.
  allies.length = 0; EV_REPL = {};
  const l = FS.ids('L1')[0];
  // One reactor down before time runs out.
  const rr = l.reactors.find(x=>!x.dead); const p = reactorPos(l, rr);
  damageEnemy(l, 99999, p.x, p.y, true, 'bolt');
  const downBefore = l.reactors.filter(x=>x.dead).length;
  // Let the clock run out; keep the small craft down so the allies live.
  FS.until(()=>missionTimerLeft() < 30, 20000, true, false);
  let sB = score;
  for(let i=0;i<200 && !missedJumps;i++){ sB = score; FS.step(1); }
  r.missed = missedJumps === 1;
  r.pointsTaken = score <= sB - MISSED_JUMP_PENALTY + 50;
  r.reactorsKept = l.reactors.filter(x=>x.dead).length >= downBefore && !l.dead;
  r.timerAgain = missionTimerLeft() > 110*TICK_HZ;   // 120 s since v177
  r.fieldCleared = !enemies.some(e=>(e.type==='fighter'||e.type==='bomber') && !(e.warp>0));
  r.notWaveOver = !waveOver;
  // A second miss works as well.
  missionTimer.end = spawnT + 5;
  FS.until(()=>missedJumps>1, 400, false, false);
  r.secondMiss = missedJumps === 2;
  // Then she is finished off and the wave ends.
  for(const x of l.reactors){ if(x.dead) continue; const q = reactorPos(l, x); damageEnemy(l, 99999, q.x, q.y, true, 'bolt'); }
  if(!l.dead && l.hp<=0) killEnemy(l, null, true, false);
  FS.step(50 + deathRollLen(l));                  // v183: the long way
  r.timerStopped = missionTimerLeft() < 0;
  r.ends = FS.until(()=>waveOver, 8000, true, true) >= 0;
  return r;`);

scenario('v177: a small ship vortex in front of a large hull', 'm=68', `
  const r = {};
  FS.until(()=>FS.ids('T1').some(t=>!(t.warp>0)), 3000, true, false);
  const ic = FS.ids('I1')[0], tr = FS.ids('T1')[0];
  r.both = !!ic && !!tr;
  // The transport jumps out right in front of the Iceni.
  tr.x = ic.x; tr.y = ic.y; tr.warpMax = 160; tr.warpOut = 90; tr.warpX = tr.x; tr.warpY = tr.y;
  Object.defineProperty(WARP_IMG, 'naturalWidth', {value:2304, configurable:true});
  Object.defineProperty(WARP_IMG, 'complete', {value:true, configurable:true});
  const order = []; const _d = ctx.drawImage;
  // v194: a damaged Iceni is drawn from her kept picture, not the sprite
  const isIceni = function(img){ return img===IMGS.coiceni || (ic.dm && (img===ic.dm.can || img===ic.dm.frame)); };
  ctx.drawImage = function(img){ if(isIceni(img)) order.push('iceni'); else if(img===WARP_IMG) order.push('vortex'); return _d.apply(this, arguments); };
  try{ draw(); } finally { ctx.drawImage = _d; }
  const iI = order.indexOf('iceni'), iV = order.lastIndexOf('vortex');
  r.vortexOverIceni = iI >= 0 && iV > iI;
  return r;`);

scenario('v177: M75 the Lucifer drives right to left on the clock', 'm=73', `
  const r = {};
  FS.step(20); for(let i=0;i<3000 && inJump();i++) FS.step(1);
  FS.step(100);
  const l = FS.ids('L1')[0];
  r.timer2min = missionTimer.total === 120*TICK_HZ;
  const x0 = l.x;
  r.startsRight = x0 > MW*0.85;
  FS.until(()=>missionTimerLeft() < 60*TICK_HZ, 20000, true, false);
  // About the middle at half time (her glide out of the vortex adds a bit).
  r.halfway = l.x > MW*0.3 && l.x < MW*0.55;
  FS.until(()=>missionTimerLeft() < 2*TICK_HZ, 20000, true, false);
  r.endsLeft = l.x < MW*0.1;
  FS.until(()=>missedJumps>0, 1000, false, false);
  FS.step(5);
  r.backRight = missedJumps===1 && l.x > MW*0.9 && !l.dead;
  return r;`);

scenario('v177: M77 the Sathanas comes through and takes the Hatshepsut', 'm=75', `
  const r = {}; const cards = []; const oa = objAnnounce; objAnnounce = function(a,b){ cards.push(b); return oa.apply(this, arguments); };
  FS.step(200);
  for(let t=0;t<20000 && !EV_SEEN['S1'];t+=20){ FS.step(20);
    if(t%200===0) for(const e of enemies){ if(e.warp>0||e.invuln||e.scenery) continue; e.hp = 0; } }
  r.gateClear = cards.indexOf('THE GATE IS CLEAR') >= 0;
  FS.step(30);
  const s = FS.ids('S1')[0];
  r.sathanas = !!s && s.img==='sdsathanas' && s.invuln;
  r.throughPortal = !!s && s.portalWarp === true;
  FS.until(()=>FS.ids('A1').length===0, 8000, true, false);   // her beams do it since v179
  r.hatshepsutGone = FS.ids('A1').length===0;
  r.noFailCard = !cards.some(c=>/LOST/.test(c) && c!=='');
  r.notOverWhileSheIsHere = !waveOver;
  r.ends = FS.until(()=>waveOver, 12000, true, true) >= 0;
  r.sheLeft = FS.ids('S1').length===0;
  return r;`);

scenario('v177: M78 the Mara in disguise, nine Sathanas, three comm nodes', 'm=76', `
  const r = {};
  FS.step(20);
  r.mara = player.ship==='fimara';
  let hit = 0, sath = 0, mara = false;
  for(let i=0;i<2500*Math.max(1, FIELD_K/2);i++){ const h = player.hp + player.sh; update(); if(i%25===0) draw();
    hit += Math.max(0, h - (player.hp + player.sh)); player.hp = player.maxHp; player.sh = player.maxSh;
    for(const e of enemies){ if(e.img==='sdsathanas' && e.invuln && e.noHold && !e._c){ e._c = 1; sath++; } if(e.img==='fimara') mara = true; } }
  r.disguisedUnhurt = hit < 5 && !disguiseBlown;
  r.noMaras = !mara;
  r.sathanasPass = sath >= 2;
  // A shot on a node gives her away.
  const n = FS.ids('N1')[0];
  damageEnemy(n, 1, n.x, n.y, true, 'bolt');
  r.coverBlown = disguiseBlown === true;
  hit = 0;
  for(let i=0;i<2000*Math.max(1, FIELD_K/2);i++){ const h = player.hp + player.sh; update(); if(i%25===0) draw();
    hit += Math.max(0, h - (player.hp + player.sh)); player.hp = player.maxHp; player.sh = player.maxSh; }
  r.nowHunted = hit > 20;
  // The nodes go up in a big blast.
  r.nodeHull = n.maxHp < 3000;
  for(const n of FS.ids('N1')) n.scanned = true;   // scanned first since v180
  FS.killId('N1');
  FS.step(5);
  r.bigBlast = BLAST_FUSE.length > 0 || DANGER.length > 0;
  r.ends = FS.until(()=>waveOver, 20000, true, true) >= 0;
  FS.until(()=>wave===77, 6000, false, false);
  r.shipBack = player.ship !== 'fimara';
  return r;`);

scenario('v177: M79 the Setekh sends the data on the clock', 'm=77', `
  const r = {}; const cards = []; const oa = objAnnounce; objAnnounce = function(a,b){ cards.push(b); return oa.apply(this, arguments); };
  FS.step(200);
  r.timer = missionTimerLeft() > 0 && /UPLINK/.test(missionTimer.label);
  r.jams = !!jammerAlive();
  // Everything down well before the end: the clock still has to finish.
  FS.until(()=>missionTimerLeft() < 300, 20000, true, true);
  r.notOverEarly = !waveOver;
  FS.until(()=>waveOver, 4000, true, true);
  r.dataSent = cards.indexOf('DATA SENT') >= 0;
  r.ends = waveOver;
  return r;`);

scenario('v177: M80 the Hecate is patched up and jumps', 'm=78', `
  const r = {}; const cards = []; const oa = objAnnounce; objAnnounce = function(a,b){ cards.push(b); return oa.apply(this, arguments); };
  FS.step(50);
  const a = FS.ids('A1')[0];
  r.damaged = !!a && a.hp < a.maxHp*0.35;
  // Shivans all down early: the wave still waits for the transports.
  FS.until(()=>EV_DOCK['T1'], 20000, true, true);
  r.firstDock = !!EV_DOCK['T1'];
  r.healing = a.hp > a.maxHp*0.5;
  r.waitsForRepairs = !waveOver;
  FS.until(()=>waveOver, 20000, true, true);
  r.repaired = cards.indexOf('THE HECATE IS REPAIRED') >= 0;
  r.ends = waveOver;
  return r;`);

scenario('v177: delayed events and passing scenery', 'm=1', `
  const r = {};
  // d: an event fires that many seconds after its trigger.
  EV = [{t:'sek', a:0, w:'meldung', wa:'x', d:2, at:null, done:false}];
  FS.step(5);
  r.waits = EV[0].done === false && EV[0].at != null && evPending();
  FS.step(2*TICK_HZ);
  r.fires = EV[0].done === true;
  // A queued ship marked noHold does not keep the wave open.
  spawnQ.length = 0; spawnQ.push({time:spawnT+99999, type:'boss_sh', noHold:true});
  r.noHold = !queueHolds();
  spawnQ.push({time:spawnT+99999, type:'fi_sh'});
  r.holds = queueHolds();
  spawnQ.length = 0;
  return r;`);

scenario('v178: small craft fire at any part of a large hull', 'm=42', `
  const r = {};
  FS.step(50);
  // A stand-in cruiser, wide and flat like the real ones.
  const k = {type:'cruiser', img:'crcain', x:500, y:250, sc:1, ang:0};
  IMGS.crcain = IMGS.crcain || document.createElement('canvas');
  const w = IMGS.crcain.width, h = IMGS.crcain.height;
  // Nose at the stern end, not at the centre: on the hull.
  const f = {x:200, y:250 + h*0.25, head:0};
  r.offCentreHits = noseOnHull(f, k, 2000);
  // Off the centre by more than the old cone, still on the hull.
  const g = {x:500 - w*0.45 - 40, y:250 - h*0.3, head:0.0};
  const off = Math.abs(Math.atan2(250-g.y, 500-g.x));
  r.outsideOldCone = off > 0.0 && noseOnHull(g, k, 2000);
  // Pointing past it: no.
  r.missIsMiss = !noseOnHull({x:200, y:250 + h*2, head:0}, k, 2000);
  r.awayIsMiss = !noseOnHull({x:200, y:250, head:Math.PI}, k, 2000);
  r.outOfRange = !noseOnHull({x:200, y:250, head:0}, k, 50);
  r.notForFighters = !noseOnHull(f, {type:'fighter', img:'fiherc', x:500, y:250, sc:1}, 2000);
  return r;`);

scenario('v178: M77 a slow, large Sathanas with her guns on the Hatshepsut', 'm=75', `
  const r = {};
  FS.step(100);
  for(let t=0;t<20000 && !EV_SEEN['S1'];t+=20){ FS.step(20);
    if(t%200===0) for(const e of enemies){ if(e.warp>0||e.invuln||e.scenery) continue; e.hp = 0; } }
  FS.step(5);
  const s = FS.ids('S1')[0], a = FS.ids('A1')[0];
  r.large = Math.round(IMGS[s.img].width*s.sc) >= 520;
  r.slowArrival = s.warpMax >= 8*TICK_HZ;
  // A cruiser of ours alongside: she still goes for the Hatshepsut.
  FS.until(()=>!(s.warp>0), 2000, false, false);
  const k = {}; let onH = 0, onOther = 0;
  // Long enough for a full cycle: since v179 the first shot comes during the
  // jump, then the beams cool down.
  for(let i=0;i<2500 && !a.dead;i++){ FS.step(1); for(const b of s.beams) if(b.large && b.state==='firing' && !(b.tgt && b.tgt.dead)){ if(b.tgt===a) onH++; else onOther++; } }
  r.focus = onH > 0 && onOther === 0;
  // Nothing shoves her off her line.
  const y0 = s.y; FS.step(300); r.steady = Math.abs(s.y - y0) < 2;
  return r;`);

scenario('v178: M78 ghosts, wingmen, no support, no TAG, ends with the devices', 'm=76', `
  const r = {};
  FS.step(30);
  r.noTag = !player.sb.some(b=>b.key==='tagc') && player.ship==='fimara';
  r.noSupport = !allyReady();
  const w = allies.filter(a=>a.img==='fimara');
  FS.step(400);
  const w2 = allies.filter(a=>a.img==='fimara');
  r.twoWingmen = w2.length === 2 && w2.every(a=>a.disguised);
  // Wingmen hold fire and nobody shoots at them while the cover holds.
  let shots = 0; const pb = pBullets.push;
  pBullets.push = function(b){ if(b && b.ally && w2.some(a=>Math.hypot(a.x-b.x,a.y-b.y)<40)) shots++; return pb.apply(this, arguments); };
  const h0 = w2.map(a=>a.hp);
  FS.step(1500);
  pBullets.push = pb;
  r.wingmenQuiet = shots === 0;
  r.wingmenUnhurt = w2.every((a,i)=>a.hp >= h0[i]);
  // The Sathanas: shots pass, no subsystems.
  let s = null; for(let i=0;i<3000 && !s;i+=20){ FS.step(20); s = enemies.find(e=>e.img==='sdsathanas' && !(e.warp>0) && e.x < MW) || null; }
  r.ghost = !!s && s.ghost && !s.subs && !bulletOnHull(s, {x:s.x, y:s.y, w:4, h:4});
  // The devices go: the mission ends, waves or not.
  for(const n of FS.ids('N1')) n.scanned = true;   // scanned first since v180
  FS.killId('N1');
  r.ends = FS.until(()=>waveOver, 3000, false, false) >= 0;
  return r;`);

scenario('v178: M80 in the nebula, transports repairing', 'm=78', `
  const r = {};
  FS.step(30);
  r.nebula = waveMod==='nebula' && !portalOn;
  FS.until(()=>FS.ids('T1').some(t=>t.holdT!=null), 20000, true, false);
  r.repairing = SUB_MSGS.some(m=>m.txt==='REPAIRING');
  r.noBoarding = !SUB_MSGS.some(m=>m.txt==='BOARDING');
  return r;`);

scenario('v179: M77 the Sathanas out of the middle, firing on her way out, no script', 'm=75', `
  const r = {};
  FS.step(100);
  for(let t=0;t<20000 && !EV_SEEN['S1'];t+=20){ FS.step(20);
    if(t%200===0) for(const e of enemies){ if(e.warp>0||e.invuln||e.scenery) continue; e.hp = 0; } }
  FS.step(2);
  const s = FS.ids('S1')[0], a = FS.ids('A1')[0], p = FS.ids('P1')[0];
  r.middle = !!s && !!p && Math.abs(s.warpY - p.y) < 3;
  r.noScript = !SCRIPT_WAVES[77].ev.some(e=>e.w==='zerstoeren');
  r.longBeams = s.beams.filter(b=>b.large).every(b=>b.fireT >= 300);
  let firedInWarp = false;
  for(let i=0;i<1000 && s.warp>0;i++){ FS.step(1); if(s.beams.some(b=>b.large && b.state==='firing')) firedInWarp = true; }
  r.firesBeforeOut = firedInWarp;
  // She stays over the Hatshepsut until she is gone.
  const x0 = s.x; let held = true;
  for(let i=0;i<6000 && FS.ids('A1').length;i+=20){ FS.step(20); if(FS.ids('A1').length && Math.abs(s.x - x0) > 3) held = false;
    if(i%300===0) for(const e of enemies) if((e.type==='fighter'||e.type==='bomber') && !(e.warp>0)) e.hp = 0; }
  r.heldOver = held;
  r.beamsKilledHer = FS.ids('A1').length===0;
  FS.step(200);
  r.thenDrivesOn = s.x < x0 - 10;
  r.ends = FS.until(()=>waveOver, 12000, true, true) >= 0;
  return r;`);

scenario('v179: one rule for every control', '', `
  const r = {};
  r.off = btnState(false, true, true) === 'off';
  r.active = btnState(true, true, false) === 'on';
  r.hover = btnState(true, false, true) === 'ready';
  r.idle = btnState(true, false, false) === null;
  r.dimWhenOff = btnText('off') === TH('textDim');
  // The off plate is the same dark plate a locked tab gets.
  const calls = []; const _p = thPlate;
  thPlate = function(x,y,w,h,fill){ calls.push(fill); return _p.apply(this, arguments); };
  thButton(0,0,10,10,'off'); uiCell(0,0,10,10,{state:'off'});
  thPlate = _p;
  r.sameDarkPlate = calls.length===2 && calls[0]===calls[1];
  return r;`, true);

scenario('v179: strafing runs on a large hull, guns in a stream', 'm=71', `
  const r = {};
  FS.step(300);
  const ws = allies.filter(a=>a.small);
  r.haveCraft = ws.length > 0;
  let attack = 0, n = 0;
  for(let i=0;i<600;i++){ FS.step(1); for(const a of ws){ const t = smallTarget(a); if(bigTarget(t)){ n++; if(a.role==='attack') attack++; } } }
  r.alwaysRuns = n > 0 && attack === n;
  // Nose on the hull: it fires again well within its old beat.
  const k = {type:'cruiser', img:'crcain', x:500, y:250, sc:1, ang:0, side:'enemy'};
  const f = ws[0]; f.x = 300; f.y = 250; f.head = 0; f.fT = 0;
  smallFire(f, k);
  r.streamBeat = f.fT <= Math.round(f.fR*HULL_BURST) + 1;
  return r;`);

scenario('v180: lasting damage on a capital ship', 'm=60', `
  const r = {};
  FS.step(600);
  const k = enemies.find(e=>e.type==='cruiser' && !(e.warp>0));
  r.haveCruiser = !!k;
  const img = IMGS[k.img], hw = img.width*k.sc/2, hh = img.height*k.sc/2;
  // Hits on the left edge only.
  let ok = true;
  for(let i=0;i<200 && k.hp > k.maxHp*0.45;i++){
    damageEnemy(k, k.maxHp*0.01, k.x - hw*0.98, k.y + (Math.random()-0.5)*hh, true, 'bolt');
    try{ FS.step(1); draw(); }catch(ex){ ok = String(ex); }
  }
  r.draws = ok === true;
  const D = k.dm;
  r.scorch = !!D && D.scorch.length >= 5;
  // Moved in from the edge they struck.
  r.inward = !!D && D.scorch.every(s=>s.u > -0.95);
  r.onHull = !!D && D.scorch.every(s=>dmgSolid(D.inf, s.u, s.v, 0));
  for(let i=0;i<5;i++){ FS.step(1); draw(); }
  // tears since v182: at 45 % the first two (72 % and the next step)
  r.breach = !!D && D.gashes.length >= 1;
  r.breachClearOfSystems = !!D && D.gashes.every(h=>dmgSubsFar(k, h.u, h.v, 4));
  // A destroyed engines subsystem puts the flames out.
  const en = (k.subs||[]).find(s=>s.id==='engines');
  if(en){ en.hp = 0; en.dead = true; dmgCrater(k, en); }
  r.flamesOut = !en || dmgThrust(k, {dx:-0.9, dy:0}, 0) <= 0.45;
  r.crater = !en || D.craters.length === 1;
  // Patched up, the breach closes again. v275 (F89, Silvio: a repaired
  // mark fades instead of vanishing): it fades out over about a second.
  k.hp = k.maxHp*0.9; draw();
  r.repairFades = D.gashes.length > 0 && D.gashes.some(g=>g.fix > 0);
  for(let i=0;i<2*TICK_HZ;i++) draw();
  r.repairCloses = D.gashes.length === 0;
  r.scorchStays = D.scorch.length >= 5;
  return r;`);

scenario('v181: M80 the Hecate is there from the start, already damaged', 'm=78', `
  const r = {};
  const pb = PARTS.length;
  FS.step(30);
  const h = FS.ids('A1')[0];
  r.there = !!h;
  // She cannot jump before she is repaired, so she does not jump in either.
  r.noWarpIn = !!h && !(h.warp>0);
  draw(); FS.step(1); draw();
  const D = h && h.dm;
  r.breached = !!D && D.gashes.length >= 1;
  r.scorched = !!D && D.scorch.length >= 5;
  // Old damage, not new: the breaches are open, nothing bursts.
  r.alreadyOpen = !!D && D.gashes.every(x=>fc - x.t0 >= DMG_GROW);
  return r;`);
scenario('v181: damage pictures at screen resolution, glow only on the hull', 'm=60', `
  const r = {};
  FS.step(600);
  const k = enemies.find(e=>e.type==='cruiser' && !(e.warp>0));
  const img = IMGS[k.img], hw = img.width*k.sc/2, hh = img.height*k.sc/2;
  for(let i=0;i<200 && k.hp > k.maxHp*0.3;i++){
    damageEnemy(k, k.maxHp*0.01, k.x - hw*0.9, k.y + (Math.random()-0.5)*hh, true, 'bolt');
    FS.step(1); draw();
  }
  for(let i=0;i<6;i++){ FS.step(1); draw(); }
  const D = k.dm;
  // As many pixels as the canvas has for her, not one per game unit.
  r.sharp = !!D && D.can && Math.abs(D.can.width - img.width*k.sc*dmgK(k)) <= 1;
  r.kIsRes = dmgK(k) === Math.max(1, Math.min(RES_X, 1/k.sc, DMG_K_MAX));
  // Nothing of the glow where the damaged picture is empty.
  if(D && D.fxL){
    const fx = D.fxL.getContext('2d').getImageData(0, 0, D.fxL.width, D.fxL.height).data;
    r.fxDrawn = fx.some((v,i)=>i%4===3 && v>0);
  }
  return r;`);
scenario('v182: tears, not holes; what comes out flies free in space', 'm=60', `
  const r = {};
  FS.step(600);
  const k = enemies.find(e=>e.type==='cruiser' && !(e.warp>0));
  k.noFlee = true; k.escape = false;             // she stays to be looked at
  const img = IMGS[k.img], hw = img.width*k.sc/2, hh = img.height*k.sc/2;
  for(let i=0;i<300 && k.hp > k.maxHp*0.3;i++){
    damageEnemy(k, k.maxHp*0.01, k.x - hw*0.9, k.y + (Math.random()-0.5)*hh, true, 'bolt');
    FS.step(1); draw();
  }
  for(let i=0;i<60;i++){ FS.step(1); draw(); }
  const D = k.dm;
  r.tears = !!D && D.gashes.length >= 2;
  // Small: never more than a tenth of her length, and capped.
  r.small = !!D && D.gashes.every(g=>g.L*hh*2 <= Math.min(hw*2*0.12, DMG_GASH_MAX) + 0.01);
  // Nothing to see through: the picture is solid where a tear is.
  r.noHoles = !!D && D.can && D.gashes.every(g=>{
    const x = Math.round((g.u*0.5+0.5)*D.can.width), y = Math.round((g.v*0.5+0.5)*D.can.height);
    return D.can.getContext('2d').getImageData(x, y, 1, 1).data[3] === 255; });
  // What leaves a tear keeps its speed: no drag, no gravity, nothing rising.
  const hp0 = k.hp; k.invuln = true;
  for(let i=0;i<600;i++){ FS.step(1); k.warpOut = 0; k.hp = hp0; }
  r.alive = enemies.indexOf(k) >= 0;
  const fr = PARTS.filter(p=>p.free);
  r.emitted = fr.length > 0;
  const p0 = fr.map(p=>({p, vx:p.vx, vy:p.vy}));
  tickParts();
  r.straight = p0.filter(q=>PARTS.indexOf(q.p)>=0).every(q=>q.p.vx===q.vx && q.p.vy===q.vy);
  // A moving ship hands her velocity on to what she sheds. Read as the
  // DIFFERENCE between a standing and a moving ship, over every part that
  // comes off. A part leaves along its gash's normal (dmgEmit: vx = svx +
  // (n.x + q.x*k)*speed) and that normal may point backwards, so the first
  // part's own vx is a lottery - asking for > 0.5 on it failed in about one
  // run of three, on v233 as well as v234. Over many parts the outward
  // term averages out and what is left is exactly what was handed on.
  // Both measurements get the SAME dice, so the same gashes fire with the
  // same spread in both and the difference is only the velocity handed on.
  // Averaging over different dice left 1.5 to 1.94 and still failed.
  const meanVx = (dx) => {
    const real = Math.random;
    let seed = 20604;
    Math.random = () => { seed = (seed*1103515245 + 12345) & 0x7fffffff; return (seed % 1000000)/1000000; };
    let sum = 0, cnt = 0;
    try{
      for(let i = 0; i < 300; i++){
        PARTS.length = 0;
        k.dm.lx = k.x - dx; k.dm.ly = k.y;
        dmgEmit(k);
        for(const q of PARTS) if(q.free){ sum += q.vx; cnt++; }
      }
    } finally { Math.random = real; PARTS.length = 0; }
    return {mean: cnt ? sum/cnt : 0, cnt: cnt};
  };
  const still = meanVx(0), moving = meanVx(1.5);
  r.enoughPartsToRead = still.cnt > 30 && moving.cnt > 30 && still.cnt === moving.cnt;
  r.handedOn = Math.round((moving.mean - still.mean)*1000)/1000;
  r.inherits = Math.abs((moving.mean - still.mean) - 1.5) < 0.02;
  return r;`);
scenario('v183: a capital ship dies the long way and breaks up', 'm=60', `
  const r = {};
  FS.step(600);
  const k = enemies.find(e=>e.type==='cruiser' && !(e.warp>0));
  k.noFlee = true;
  const img = IMGS[k.img], hw = img.width*k.sc/2;
  damageEnemy(k, k.maxHp*2, k.x - hw*0.5, k.y, true, 'bolt');
  r.rolling = k.rollT != null && enemies.indexOf(k) >= 0 && !k.dead;
  r.silent = !!k.noFire && !!k.noTarget;
  r.stillCounts = liveThreatCount() >= 1;
  const len = k.rollLen;
  r.lengthBySize = len === deathRollLen(k) && len >= 200;
  FS.step(len - 20);
  r.notYet = enemies.indexOf(k) >= 0;
  HULKS.length = 0;
  FS.step(40);
  r.gone = enemies.indexOf(k) < 0 && k.dead;
  r.sections = HULKS.length >= 2;
  // the sections keep her velocity and the push, nothing slows them
  const h0 = HULKS[0], vx0 = h0 && h0.vx;
  tickHulks();
  r.freeFlight = !h0 || HULKS.indexOf(h0) < 0 || h0.vx === vx0;
  return r;`);
scenario('v183: islands come apart; wreckage keeps breaking up', 'm=60', `
  const r = {};
  // two blocks of metal with empty space between them, cut as one piece
  const c = document.createElement('canvas'); c.width = 100; c.height = 40;
  const g = c.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 40, 40); g.fillRect(60, 0, 40, 40);
  const P = hulkPieces(c, 100, 40, 1, [{x:-2,y:-2},{x:102,y:-2},{x:102,y:42},{x:-2,y:42}], []);
  r.twoIslands = P.length === 2;
  // wreckage with its fuse burnt down comes apart or goes in its blast
  debris.length = 0;
  const pc = hulkPieces(c, 100, 40, 1, [{x:-2,y:-2},{x:42,y:-2},{x:42,y:42},{x:-2,y:42}], [])[0];
  wreckFrom(pc, 300, 250, 0, false, 0.1, 0, 0, 1);
  r.wreck = debris.length === 1 && !!debris[0].fuse && !!debris[0].inert;
  debris[0].fuse = fc;
  const pb = PARTS.length;
  updateDebris();
  r.split = debris.length === 2 && debris.every(d=>d.fuse > fc);
  // and it ends: every piece in a last blast, nothing just fades
  for(let i=0;i<4000 && debris.length;i++){ fc++; updateDebris(); }
  r.endsInBlasts = debris.length === 0;
  return r;`);
scenario('v183: our capital ships die the same way', 'm=78', `
  const r = {};
  FS.step(30);
  const a = FS.ids('A1')[0];
  a.keepAlive = false; a.hp = 0;
  FS.step(2);
  r.rolling = a.rollT != null && allies.indexOf(a) >= 0;
  FS.step(deathRollLen(a) + 10);
  r.gone = allies.indexOf(a) < 0;
  r.sections = HULKS.length >= 2;
  return r;`);
scenario('v183: M55 a cruiser dying on her way to the portal drifts, does not escape', 'm=53', `
  const r = {};
  FS.until(()=>{ const k = FS.ids('K1')[0]; return !!k && k.escaping && !(k.warp>0) && k.x > 120*FIELD_K; }, 4000, true);
  const k = FS.ids('K1')[0];
  const x0 = k.x; FS.step(20); const v0 = (k.x - x0)/20;
  const esc0 = escGone;
  damageEnemy(k, k.maxHp*3, k.x, k.y, true, 'bolt');
  r.rolling = k.rollT != null;
  // she keeps the speed she had, she does not speed up
  FS.step(5); const x1 = k.x; FS.step(50); const v1 = (k.x - x1)/50;
  r.sameSpeed = v0 > 0.05 && Math.abs(v1 - v0) < v0*0.15;
  // put her right at the portal: dying, she still does not get through
  k.x = PORTAL_X*FIELD_K + 5; FS.step(k.rollT + 10);
  r.notEscaped = escGone === esc0 && !EV_LEFT['K1'] && k.dead;
  // the breakup is her big blast now: nothing of her left in the queue
  // F194: the heavy 'big' blasts of the end (Silvio, 13.12.2026) follow the breakup on purpose; no secondary chain does
  r.noLateBlasts = !EXPL_Q.some(q => q.type !== 'big' && q.t > fc && Math.hypot(q.x - k.x, q.y - k.y) < 150);
  return r;`);
scenario('Test: Capital deaths', 'm=96', `
  const r = {};
  FS.step(20);
  const ks = ['K1','K5'].map(i => FS.ids(i)[0]);
  r.found = ks.every(k => !!k);
  if(!r.found) return r;
  for(const k of ks) damageEnemy(k, k.maxHp*3, k.x, k.y, true, 'bolt');
  r.rolling = ks.every(k => k.rollT != null);
  const t0 = fc; let n = 0;
  while(ks.some(k => !k.dead) && n < 1500){ FS.step(1); n++; }
  r.bothDead = ks.every(k => k.dead);
  r.stepsOk = n < 800;          // a destroyer rolls 460 steps, a cruiser 240
  r.peakFx = FX_ANIMS.length < 400 && PARTS.length < 1500;
  return r;`);
scenario('v180: M78 the devices are scanned first, the Sathanas never fire', 'm=76', `
  const r = {};
  FS.step(30);
  r.scanObjective = missionObj === 'SCAN THE UNKNOWN DEVICES';
  const ns = FS.ids('N1');
  r.threeToScan = ns.length === 3 && ns.every(n=>n.scan && n.scanLock);
  // Shot before the scan: it does not go.
  const n = ns[0]; damageEnemy(n, n.maxHp*3, n.x, n.y, true, 'bolt'); FS.step(5);
  r.notBeforeScan = !n.dead && enemies.includes(n);
  // Cover blown, the Sathanas still never fire a beam.
  let beams = 0;
  for(let i=0;i<4000;i+=10){ FS.step(10);
    for(const e of enemies) if(e.img==='sdsathanas' && e.beams && e.beams.some(b=>b.state!=='idle')) beams++; }
  r.sathanasSilent = beams === 0;
  for(const x of FS.ids('N1')) x.scanned = true;
  FS.step(30);
  r.destroyObjective = missionObj === 'DESTROY THE UNKNOWN DEVICES';
  FS.killId('N1');
  r.ends = FS.until(()=>waveOver, 3000, false, false) >= 0;
  return r;`);

scenario('v185: small craft carry their table values, player and AI alike', 'm=59', `
  const r = {};
  const f = mkEnemy('fi_shivan', 'fiscorpion', 250);
  r.scorpionHull = f.maxHp === Math.round(62*cycleMult()) && f.maxSh === 154;
  r.shieldLikePlayer = f.shRe === player.shRecharge;
  const b = mkEnemy('bo_shivan', 'boseraphim', 250);
  r.seraphim = b.maxHp === Math.round(172*cycleMult()) && b.maxSh === 410;
  const a = mkAllySmall('fighter', 'terran', 'fimyrmidon', 250);
  applyShip('fimyrmidon');
  r.allyMyrmidonAsPlayer = a.maxHp === player.maxHp && a.maxSh === player.maxSh;
  r.thoth = shipStats('fitoth').hp === 69 && shipStats('fitoth').sh === 51;
  r.playerMara = shipStats('fimara').hp === 164 && shipStats('fimara').sh === 179;
  return r;`);
scenario('v185: wreckage is not pushed at the end, scenery catches no shots, middle button', 'm=53', `
  const r = {};
  FS.step(30);
  debris.length = 0;
  // inert: free wreckage keeps its speed, so any change is the push
  debris.push({x:400, y:250, vx:0, vy:0, r:6, life:1e9, ml:1e9, ang:0, va:0, rotS:0, inert:true});
  waveOver = true; waveCd = TRANS_CLEAR + TRANS_OUT;
  FS.step(40);
  r.notPushed = debris.length === 0 || Math.abs(debris[0].vx) < 0.01;
  const p = enemies.find(e => e.img === 'inknossos45deg');
  r.portalPassesShots = !!p && !bulletOnHull(p, {x:p.x, y:p.y, vx:3, vy:0, w:8});
  r.marksOffAtStart = subMarksOn === false;
  CVS.dispatchEvent(new MouseEvent('mousedown', {button:1, clientX:10, clientY:200, cancelable:true}));
  r.middleTurnsOn = subMarksOn === true;
  CVS.dispatchEvent(new MouseEvent('mousedown', {button:1, clientX:10, clientY:200, cancelable:true}));
  r.andOffAgain = subMarksOn === false;
  setSettings(true); settingsPage = SETTINGS_CONTROLS; draw();
  r.controlsTabDrawn = settingsRows().length === 0 && CONTROLS.length >= 13;
  // F241: every key row ends above the line for messages
  { const rs = window._setRects, rst = rs.find(q => q.act === 'keyreset'), ks = rs.filter(q => q.act.indexOf('key:') === 0);
    r.keyRowsClear = !!rst && ks.length > 20 && ks.every(q => q.y + q.h <= rst.y); }
  setSettings(false);
  return r;`);

scenario('v186: FS2 factors land where they belong', 'm=31', `
  const r = {};
  FS.step(30);
  const tgt = enemies.find(e=>e.type==='cruiser' && !(e.warp>0)) || null;
  const mkF = (k)=>{ const w = priDefP(k); return {w:w, b:{x:0,y:0,vx:1,vy:0,w:14,h:3,dmg:volleyTotal(2)*w.dmg,f:w.f,wpn:k}}; };
  // A fighter with its shield up, held still.
  const f = mkEnemy('fi_ntf', 'fimyrmidon', 250); f.warp=0; f.noFire=true; enemies.push(f);
  const sh0 = f.sh, hp0 = f.hp;
  DMG_F = {a:0, s:1.25, u:0}; damageEnemy(f, 20, f.x, f.y, true, 'bolt'); DMG_F = null;
  r.circeTakesShield = f.sh < sh0 && f.hp === hp0;
  f.sh = 0; DMG_F = {a:0, s:1.25, u:0}; damageEnemy(f, 20, f.x, f.y, true, 'bolt'); DMG_F = null;
  r.circeNothingOnHull = f.hp === hp0;
  DMG_F = {a:1, s:1, u:1}; damageEnemy(f, 20, f.x, f.y, true, 'bolt'); DMG_F = null;
  r.promRasBefore = Math.abs(f.hp - (hp0-20)) < 1e-9;
  f.sh = 30; const h1 = f.hp;
  DMG_F = {a:1, s:0, u:2}; damageEnemy(f, 50, f.x, f.y, true, 'sec'); DMG_F = null;
  r.stilettoStoppedByShield = f.hp === h1 && f.sh === 30;
  // Energy: the store is drawn and comes back. Out of the jump first.
  for(let i=0;i<3000 && inJump();i++) FS.step(1);
  player.en = player.enMax; player.pMode = 2; for(const b of player.pb) b.t = 0;
  isFiring = true; FS.step(60); isFiring = false;
  r.linkedDrains = player.en < player.enMax - 0.5;
  const e0 = player.en; FS.step(120);
  r.recharges = player.en > e0;
  // Wheel and Q / E.
  player.pMode = 0;
  CVS.dispatchEvent(new WheelEvent('wheel', {deltaY:-100, cancelable:true}));
  r.wheelUpSteps = player.pMode === 1;
  // v207: FS2's slash steps the secondary bank (E no longer)
  document.dispatchEvent(new KeyboardEvent('keydown', {code:'Slash'}));
  r.slashStepsSec = player.sSel === 1;
  return r;`);

scenario('HoL start unchanged', 'm=1', `
  return {wave: wave, thoth: player.ship==='fitoth', vasudanCall: ALLY_FAC_ON.vasudan===true && ALLY_FAC_ON.terran===false};`);

scenario('v188: capital hulls in FS2 ratio, subsystems from the models', 'm=29', `
  const r = {};
  const mk = (t, spr) => { const e = mkEnemy(t, spr, 250); return e; };
  const fen = mk('cr_ntf', 'ntfcrfenris'), lil = mk('cr_sh', 'crlilith'), aeo = mk('cr_ntf', 'ntfcraeolus');
  // ships.tbl ratio, but never under three quarters of the class (v189)
  r.fenrisFloor = Math.abs(fen.maxHp/lil.maxHp - 0.75/(75000/37000)) < 0.01 && capHullF('crfenris') === 0.75;
  r.lilithFull = Math.abs(capHullF('crlilith') - 75000/37000) < 1e-9;
  // an invulnerable boss is scenery: no boss music for her (v189)
  const fakeBoss = {type:'boss', invuln:true, dead:false, faction:'shivan'};
  enemies.push(fakeBoss); r.sceneryBossNoMusic = musicWant() === 'fight';
  fakeBoss.invuln = false; r.realBossMusic = musicWant() === 'boss';
  enemies.splice(enemies.indexOf(fakeBoss), 1);
  r.ntfSameAsTerran = capHullF('ntfcrfenris') === capHullF('crfenris') && capHullF('deorionleft') === capHullF('deorionright');
  r.othersUntouched = capHullF('casetekh')===1 && capHullF('coiceni')===1 && capHullF('sdcolossus')===1 && capHullF('sgmjolnir')===1;
  // the escort has the hull the support menu shows
  const a = mkAlly('ter_fenris');
  r.menuShowsRealHull = !!a && a.maxHp === allyHull(ALLY_DEFS.ter_fenris) && a.maxHp < capHull(HULL.cruiser);
  // subsystems: where two circles overlap, the nearer centre takes the hit
  const e = aeo; e.x = 400; e.y = 250; e.warp = 0; initSubsystems(e);
  const s0 = e.subs[0], s1 = e.subs[1];
  // v208: at real size two systems lie far apart; set two overlapping
  // circles 30 units apart for the rule itself
  const _sp = subPos; subPos = function(o, q){ return q===s0 ? {x:400, y:250} : (q===s1 ? {x:430, y:250} : _sp(o, q)); };
  const big = s0.r; s0.r = s1.r = 1;   // the largest circle subRadius allows
  r.nearestTakesHit = subAt(e, 409, 250) === s0;
  subPos = _sp; s0.r = big; s1.r = big;
  // the Aten's weapons sit forward, by the bow, as in the model
  r.atenWeaponsForward = (MOUNTS.craten.subs.find(s=>s.id==='weapons').dx > 0.5);
  return r;`);

scenario('v190: a bomb goes off over an area, a missile does not', 'm=29', `
  const r = {};
  FS.until(()=>!inJump(), 2000, true);           // not while jumping in
  const cyc = secDefP('cyclops'), bl = cyc.blast;
  r.fs2Radii = bl && bl.i === 40 && bl.o === 80;                 // 100 / 200 m
  r.onlyBombs = ARSENAL_S.filter(w=>w.blast).map(w=>w.key).join() === 'cyclops';
  r.empHalved = EMP_R === 60;                                    // 150 m (Silvio)
  const cr = mkEnemy('cr_ntf', 'ntfcrfenris', 250); cr.x = 500; cr.y = 250; cr.warp = 0;
  // One NAMED hull for all three, not a rolled one. mkEnemy('fi_ntf', null)
  // rolls one of six, and since v208 drew them at their real size two of
  // those six (Myrmidon, Ulysses) have their hitbox end exactly on the outer
  // radius of 80 at this distance: k came out 0, mid took no damage and this
  // scenario failed in roughly one run of three. Measured identical on v233
  // and v234, so the world's size has nothing to do with it. A Hercules
  // reaches to 73 and takes her share.
  const mkF = (dx)=>{ const f = mkEnemy('fi_ntf', 'fiherc', 250); f.x = 500+dx; f.y = 250; f.warp = 0; f.dead = false;
                      f.hp = f.maxHp = 1000; f.sh = f.maxSh = 0; return f; };
  const near = mkF(-20), mid = mkF(-110), far = mkF(-260);
  for(const e of [cr, near, mid, far]) if(enemies.indexOf(e) < 0) enemies.push(e);
  const crHp = cr.hp;
  const b = {x:500, y:250, dmg:cyc.dmg, f:cyc.f};
  player.x = 100; player.y = 250; const p0 = player.hp + player.sh;
  warheadBlast(b, bl, cr);
  // F247 (v631, M29): as in the original, the ship she struck takes the shock
  // wave on top of the impact. Until v630 this line asked for the opposite.
  r.struckTakesTheWave = crHp - cr.hp > 0 && crHp - cr.hp <= cyc.dmg*1.01;
  r.nearFull = near.maxHp - near.hp >= cyc.dmg*0.99;
  r.midLess = mid.hp > near.hp && mid.hp < mid.maxHp;
  r.farUntouched = far.hp === far.maxHp;
  r.playerFarSafe = player.hp + player.sh === p0;
  // flown in too close: our own blast hurts us
  player.x = 500 - 20; player.y = 250; player.sh = player.maxSh; player.hp = player.maxHp;
  const q0 = player.hp + player.sh;
  warheadBlast(b, bl, cr);
  r.ownBlastHurts = player.hp + player.sh < q0;
  // an allied bomber's blast spares us
  player.sh = player.maxSh; player.hp = player.maxHp;
  warheadBlast(Object.assign({ally:true}, b), bl, cr);
  r.allyBlastSpares = player.hp === player.maxHp && player.sh === player.maxSh;
  r.wiredIn = String(updateSecBullets).indexOf('warheadBlast(b, sw.blast, e)') >= 0;
  for(const e of [cr, near, mid, far]){ const i = enemies.indexOf(e); if(i >= 0) enemies.splice(i, 1); }
  return r;`);

scenario('v191: a new mission starts repaired and armed, a rearm is no recharge', 'm=31', `
  const r = {};
  FS.until(()=>!inJump(), 2000, true);
  // a rearm fills the racks and leaves the weapon store as it was
  player.en = 5; for(const b of player.sb) b.ammo = 0;
  rearmFull();
  r.rearmKeepsEnergy = Math.abs(player.en - 5) < 1e-9;
  r.rearmFillsRacks = player.sb.every(b=>b.ammo === b.max);
  // the next mission: hull, every rack and the store are full again
  player.hp = 3; player.en = 1; for(const b of player.sb) b.ammo = 0;
  nextWave();
  r.fullHull = player.hp === player.maxHp;
  r.fullRacks = player.sb.length > 0 && player.sb.every(b=>b.ammo === b.max);
  r.fullStore = Math.abs(player.en - player.enMax) < 1e-9;
  return r;`);

scenario('v192: test switch, GTVA labels, the cards', 'm=24&ship=bosekhmet', `
  const r = {};
  r.startsInSekhmet = player.ship === 'bosekhmet';
  r.gvInFs2 = allyLabel(ALLY_DEFS.vas_typhon) === 'GVD Typhon' && allyLabel(ALLY_DEFS.vas_sobek) === 'GVCv Sobek';
  const era = currentEra; currentEra = 'fs1';
  r.pvInFs1 = allyLabel(ALLY_DEFS.vas_typhon) === 'PVD Typhon';
  currentEra = era;
  r.hercShort = document.documentElement.innerHTML.indexOf("name:'GTF Herc Mk II'") >= 0 && document.documentElement.innerHTML.indexOf("name:'GTF Hercules Mk II'") < 0;
  const hc = hangarCard('bosekhmet'), ac = allyCard('vas_hatshepsut', 'T');
  r.hangarCardFacts = hc.facts.length >= 3 && hc.bars.length === 4 && hc.sub === 'YOU FLY THIS ONE';
  r.allyCardFacts = ac.facts.some(f=>/HEAVY BEAM/.test(f)) && ac.lines.some(l=>/switch ship/.test(l));
  return r;`);

scenario('v194: DONE in hangar and support, model trim', 'm=24', `
  const r = {};
  const hit = function(list){ const d = (list||[]).find(q=>q.close); if(!d) return false;
    pointerConsumed({x:d.x+d.w/2, y:d.y+d.h/2}); return true; };
  if(typeof clearResumeHold === 'function') clearResumeHold();
  const ship0 = player.ship;
  setShipMenu(true); drawShipMenu();
  r.hangarDone = hit(window._shipRects) && shipMenu === false && player.ship === ship0;
  clearResumeHold();
  setCallMenu(true); drawCallMenu();
  const called = STATS.escortsCalled;
  r.supportDone = hit(window._callRects) && callMenu === false && STATS.escortsCalled === called;
  clearResumeHold();
  // keys in the support window (v194)
  const key = function(code){ document.dispatchEvent(new KeyboardEvent('keydown', {code:code})); };
  score = 1e6;                // v202: support is paid in points
  const reset = function(){ allies.length = 0; setCallMenu(false); setShipMenu(false); clearResumeHold(); userPaused = false; syncPause(); };
  reset(); setCallMenu(true); let c0 = STATS.escortsCalled; key('KeyR');
  r.rCallsNotRearm = STATS.escortsCalled === c0+1 && !rearmMenu;
  reset(); setCallMenu(true); c0 = STATS.escortsCalled; key('KeyG');
  r.gCallsColossus = STATS.escortsCalled === c0+1 && allies.some(a=>a.colossus);
  reset(); setCallMenu(true); c0 = STATS.escortsCalled; key('KeyC');
  r.cCloses = !callMenu && STATS.escortsCalled === c0;
  // v207: ESC is the browser's - the game does nothing with it
  reset(); setCallMenu(true); key('Escape'); clearResumeHold();
  r.escLeftToTheBrowser = callMenu && !userPaused;
  reset();
  // only the last M3D_KEEP hulls stay on the graphics card
  const keep = M3D.models; M3D.models = {};
  for(let i=0;i<7;i++) M3D.models['h'+i] = {lo:{state:'ready', parts:[], tex:{}}, hi:null, seen:i};
  M3D.models.h1.lo.state = 'loading';
  m3dTrim('h0');
  const left = Object.keys(M3D.models).sort().join();
  r.trimmed = left === 'h0,h1,h5,h6' ? true : left;
  M3D.models = keep;
  return r;`);

scenario('v194: a wiped hull picture is built again at once', 'm=60', `
  const r = {};
  FS.step(600);
  const k = enemies.find(e=>e.type==='cruiser' && !(e.warp>0));
  r.haveCruiser = !!k;
  if(!k) return r;
  for(let i=0;i<60 && k.hp > k.maxHp*0.6;i++){ damageEnemy(k, k.maxHp*0.01, k.x, k.y, true, 'bolt'); FS.step(1); draw(); }
  for(let i=0;i<40;i++){ FS.step(1); draw(); }
  const D = k.dm;
  r.damaged = !!D && !!D.can;
  if(!D) return r;
  const b0 = D.built;
  for(let i=0;i<5;i++){ FS.step(1); draw(); }
  r.quietWhenNothingChanged = D.built === b0 ? true : [b0, D.built, D.dirty];
  cacheLost(); FS.step(1); draw();
  r.rebuiltAfterWipe = (D.built === fc && D.gen === CACHE_GEN) ? true : [D.built, fc, D.gen, CACHE_GEN];
  return r;`);

scenario('v195: support card without the hull bar', 'm=24', `
  const r = {};
  const c = allyCard('colossus', 'G'), t = allyCard('vas_typhon', 'R');
  r.noBar = c.bars.length === 0 && t.bars.length === 0;
  r.hullStillInFacts = (c.facts.some(f=>f.indexOf('HULL ')===0) && t.facts.some(f=>f.indexOf('HULL ')===0)) ? true : c.facts.concat(t.facts);
  setCallMenu(true); drawCallMenu(); setCallMenu(false); clearResumeHold();
  r.draws = true;
  return r;`);

scenario('v196: 3D capitals - keys, sprite fallback, damage marks alone', 'm=60', `
  const r = {};
  r.keys = f3dKey({img:'deorionleft'}) === 'deorionright' && f3dKey({img:'ntfdeorion'}) === 'ntfdeorion' && f3dKey({img:'crcain'}) === 'crcain' && f3dKey({img:'sdsathanas'}) === 'sdsathanas';
  // no model files here (file://): every ship stays a sprite, nothing breaks
  const done = f3dFieldPass(enemies.concat(allies));
  r.fallback = done.size === 0;
  try{ draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  // a damaged cruiser drawn the 3D way keeps only her marks
  FS.step(600);
  const k = enemies.find(e=>e.type==='cruiser' && !(e.warp>0));
  r.haveCruiser = !!k;
  if(!k) return r;
  k.hp = k.maxHp*0.4; dmgPreset(k);
  const D = dmgState(k);
  k._gl3 = true; dmgBuild(k, D); k._gl3 = false;
  r.marksOnly = D.gl3 === true;
  const g = D.can.getContext('2d'), px = g.getImageData(0, 0, D.can.width, D.can.height).data;
  let solid = 0; for(let i = 3; i < px.length; i += 4) if(px[i] > 200) solid++;
  // the sprite would cover most of the canvas; the marks alone very little
  r.fewPixels = solid < px.length/4*0.35 ? true : solid/(px.length/4);
  dmgBuild(k, D);
  r.spriteAgain = D.gl3 === false;
  return r;`);

scenario('v198: turrets from the models, their half of space, beams in the jump', 'm=60', `
  const r = {};
  // the stand-in sprites are plain boxes; the lists still move
  const m = mountsFor('sdsathanas');
  r.moved = !!(m && m.beams && m.beams[0].n3 && m.primary.every(p=>p.n3));
  // v199: her guns are the model's, her reactors stay on the old mounts
  r.lucReactorsStay = !!mountsFor('sdlucifer').raw && !mountsFor('sdlucifer').raw.primary.some(p=>p.n3) && !!mountsFor('sdlucifer').beams[0].n3;
  r.otherHullsAlone = !mountsFor('fimyrmidon').primary.some(p=>p.n3);
  // a turret on the back reaches up but not down through the hull
  const e = {img:'crcain', flip:false, ang:0, x:400, y:300};
  const b = {n3:[0, 1, 0]};
  r.upOk = mountCanAim(e, b, 400, 280, 400, 100) === true;
  r.downNo = mountCanAim(e, b, 400, 280, 400, 500) === false;
  r.flankAll = mountCanAim(e, {n3:[1, 0.1, 0]}, 400, 300, 400, 500) === true;
  // not drawn in 3D (no model files here): nothing hides
  r.noHideAsSprite = mountHid({img:'crcain', flip:false}, {n3:[1, 0, 0], mx:0.3}) === false;
  r.anim = !!F3D_GANIM.ravanapulse && typeof warpBeamOrbs === 'function';
  // a beam turret on the belly does not take a target above the ship
  const k = {img:'crcain', flip:false, ang:0, x:400, y:300, sc:1, side:'enemy', faction:'shivan'};
  const bb = {dx:0, dy:0.3, n3:[0, -1, 0]};
  const mp = mountPos(k, bb);
  r.bellyNoUp = beamCanAim(k, bb, mp, {x:mp.x, y:mp.y-300}) === false && beamCanAim(k, bb, mp, {x:mp.x, y:mp.y+300}) === true;
  try{ draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  return r;`);

scenario('v199: every turret of the model with its FS weapon; a dying ward is lost', 'm=67', `
  const r = {};
  const m = mountsFor('sdsathanas');
  r.sathAll = m.beams.length === 13 && m.primary.length === 22 && m.flak.length === 13 && m.secondary.length === 5;
  r.gunProfile = m.primary.every(p=>p.g && p.g.dmg > 0 && p.g.rate > 0);
  r.bfred = m.beams.filter(b=>b.wpn==='BFred').length === 4 && m.beams.some(b=>!b.large);
  // v202: the FS2 Fenris (@GTC Fenris): one LTerSlash, two AAAf
  r.fenrisBeams = (mountsFor('crfenris').beams||[]).length === 3;
  const e = {img:'sdsathanas', type:'boss', faction:'shivan'};
  r.capGun = capGun(e, 0) === m.primary[0].g;
  r.flakHas = flakHas({img:'sdsathanas', type:'boss'}) === true && flakHas({img:'deorionright', type:'destroyer'}) === false;
  // M69: the Hecate in her death roll counts as lost at once
  let h = null; for(let i=0;i<2000 && !h;i+=20){ FS.step(20); h = allies.find(a=>a.guard && !(a.warp>0)) || null; }
  r.haveWard = !!h;
  if(h){
    const before = protLost;
    h.hp = 0; FS.step(2);
    r.rollStarted = h.rollT != null;
    r.lostAtOnce = protLost === before + 1;
    evFire({w:'raus', a:h.uid});
    r.noJumpWhileDying = !(h.warpOut > 0);
  }
  try{ draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  return r;`);

scenario('v200: models loaded up front, uploads queued between frames', 'm=75', `
  const r = {};
  r.haveQueue = typeof f3dUpload === 'function' && typeof f3dPreload === 'function' && !!F3D_PRE;
  // the queue runs every job, a few at a time
  let n = 0; for(let i=0;i<5;i++) f3dUpload(function(){ n++; });
  await new Promise(function(res){ setTimeout(res, 120); });
  r.queueRuns = n === 5 && F3D_UPQ.length === 0;
  // no model files here: the preload ends without hanging, the game runs
  f3dPreload();
  for(let i=0;i<40 && F3D_PRE.on && !F3D_PRE.done;i++) await new Promise(function(res){ setTimeout(res, 300); });
  r.preloadEnds = !F3D_PRE.on || F3D_PRE.done;
  try{ GS='title'; draw(); GS='playing'; draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  return r;`);

scenario('v201: NTF in 3D, turrets turn, shots over the ships, hit beyond the sprite', 'm=60', `
  const r = {};
  r.ntfKeys = ['ntfcraeolus','ntfcodeimos','ntfcrfenris','ntfcrleviathan','ntfdeorion','ntfdehecate'].every(k => f3dKey({img:k}) === k);
  const m = mountsFor('ntfdeorion');
  r.ntfTurrets = !!(m && m.raw && m.beams.length === 9 && m.beams.every(b => b.ti != null));
  // a gun's last target is kept for the turret to turn to
  const e = {img:'deorionright'}; f3dAim(e, 3, 100, 200);
  r.aimKept = !!(e._aimT && e._aimT[3] && e._aimT[3].x === 100);
  const f = f3dRestFw([0, 1, 0]);
  r.restBow = Math.abs(f[2] - 1) < 1e-6;
  // a map taller than the sprite: a point above the sprite's box is hull
  let k = null; for(let i=0;i<3000 && !k;i+=20){ FS.step(20); k = enemies.concat(allies).find(x => !x.small && x.type!=='asteroid' && IMGS[x.img] && !(x.warp>0)) || null; }
  r.haveShip = !!k;
  if(k){
    const img = IMGS[k.img];
    MASKS3D[k.img] = {w:4, h:8, bits:new Uint8Array(32).fill(1), ky:2};
    const y = k.y - img.height*k.sc*0.8;          // above the sprite's box
    r.hitAbove = onHull(k.img, k.x, k.y, k.sc, k.flip, k.x, y, 0) === true;
    delete MASKS3D[k.img];
    r.notWithoutMap = onHull(k.img, k.x, k.y, k.sc, k.flip, k.x, y, 0) === false;
  }
  // shots: drawn after the ships; one from a far flank under its ship
  r.shots = typeof drawShots === 'function' && shotUnder({hidE:null}) === false;
  r.noBoxWithoutLoader = (f3dLoadBoxShow(), !document.querySelector('div[style*="z-index:50"]'));
  try{ draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  return r;`);

scenario('v202: Fenris beams, points, calls, docked jumps, wingmen, AI fire', 'm=1', `
  const r = {};
  // Fenris: her FS2 table (@GTC Fenris) - one LTerSlash, two AAAf
  const fm = mountsFor('crfenris');
  r.fenrisBeams = !!(fm && fm.beams && fm.beams.length === 3 && fm.beams.filter(b => b.large).length === 1);
  r.newKeys = ['sdhades','frtriton','trargo','inarcadia','gmrahu'].every(k => f3dKey({img:k}) === k) &&
              f3dKey({img:'inknossosfront'}) === 'inknossos';
  r.batches = typeof f3dFieldPrep === 'function' && typeof f3dFlush === 'function';
  // M1: three Thoth fly with the player
  FS.step(400);
  const th = allies.filter(a => a.small && a.img === 'fitoth');
  r.m1Wingmen = th.length === 3;
  // points: hull the player takes off, shield paid when she dies
  const e = enemies.find(o => o.type === 'fighter' && !(o.warp > 0));
  r.haveFighter = !!e;
  if(e){
    e.sh = 10; e.maxSh = 10; e.hp = 40; e.maxHp = 40;
    const s0 = score;
    damageEnemy(e, 5, e.x, e.y, true, 'bolt');          // shield only
    r.shieldNotYet = score === s0 && (e.shPts||0) >= 5;
    damageEnemy(e, 20, e.x, e.y, true, 'bolt');         // 5 shield, 15 hull
    r.hullPaidAtOnce = score - s0 >= 14 && score - s0 <= 16;
    const s1 = score;
    damageEnemy(e, 30, e.x, e.y, false, 'bolt');        // an ally finishes her
    killEnemy(e, enemies.indexOf(e), false, false);
    r.shieldOnKill = score - s1 === 10;
  }
  // a call costs her hull in points; what is left comes back
  const id = 'vas_aten', cost = allyCost(id);
  score = 0; r.cannotAfford = !allyAffordable(id);
  score = cost + 500;
  for(const a of allies.slice()) if(!a.small){ allies.splice(allies.indexOf(a), 1); }
  allyCd = 0;
  const ok = callAlly(id);
  r.called = ok && score === 500;
  const al = allies.find(a => a.callCost === cost);
  if(al){ al.hp = 300; allyRefunds(); }
  r.refund = !!al && score === 800;
  // a ship taken is nobody's target (M38)
  r.capturedSpared = escortSpares({captured:true});
  // docked: one vortex, sized for the pair
  const big = {img:'trargo', sc:0.5, x:400, y:300, warpOut:100, warpMax:160, side:'ally'};
  const box = {img:'fcttc1', sc:0.5, x:400, y:340, warpOut:90, warpMax:160, carrier:big, side:'ally'};
  allies.push(big, box);
  tickDockWarp();
  const g = fsWarp(box);
  r.dockOneVortex = box._wLead === big && !!g && g.mem === true && box.warpOut === big.warpOut;
  allies.splice(allies.indexOf(big), 1); allies.splice(allies.indexOf(box), 1);
  // AI fire: every gun, paid from a store
  const f = enemies.find(o => o.type === 'fighter') || allies.find(a => a.small);
  if(f){
    const lo = aiLoadout(f), pts = entMounts(f, 'primary');
    if(lo && pts && pts.length){
      f.enMax = null; f.mT = null;
      const nb = eBullets.length + pBullets.length;
      aiGunVolley(f, player, lo, pts, 0, null, 1);
      r.allGuns = eBullets.length + pBullets.length - nb >= pts.length;
      r.paysEnergy = f.en < f.enMax;
    } else { r.allGuns = true; r.paysEnergy = true; }
  }
  // one hit per bolt in the log
  if(PL){ const b = {}; const h0 = PL.hits; plogHit(b); plogHit(b); r.oneHitPerBolt = PL.hits === h0 + 1; }
  try{ draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  return r;`);

scenario('v203: small craft in 3D, armed freighters, scans under fire, FS2 AI arms', 'm=1', `
  const r = {};
  // small craft and the player's hulls are 3D keys, loaded at 512
  r.smallKeys = ['fiaeshma','bonephilim','sgcerberus','sucentaur','ephermes','fctac1','fitoth','fimyrmidon'].every(k => f3dKey({img:k}) === k && f3dSmall(k));
  r.capsStay = !f3dSmall('crfenris') && !f3dSmall('sgmjolnir');
  // the turn: a mirrored picture becomes a half roll, gone after ~0.3 s
  const e = {img:'fimyrmidon', ang:0, flip:false, sc:0.3};
  f3dTurnRoll(e);
  e.flip = true; e.ang = Math.PI - 0.2;
  e._f3r.t -= 0.016;
  const r0 = f3dTurnRoll(e);
  r.rollStarts = Math.abs(Math.abs(r0) - Math.PI) < 0.4;
  for(let i = 0; i < 30; i++){ e._f3r.t -= 0.016; f3dTurnRoll(e); }
  r.rollEnds = Math.abs(e._f3r.r) < 1e-6 && Math.abs(e._f3r.b) < 0.1;
  // the hangar keeps its levels for small hulls
  r.hangarLevels = typeof m3dDraw === 'function';
  // armed freighters: a Rahu has guns and is no player-only target
  const rh = {type:'freighter', img:'gmrahu', x:500, y:250, hp:1000, maxHp:1000, faction:'shivan', side:'enemy', warp:0};
  r.rahuArmed = freighterArmed(rh) === true && playerOnly(rh) === false;
  const tc = {type:'freighter', img:'frchronos', x:500, y:250, hp:1000, maxHp:1000, faction:'ntf', side:'enemy', warp:0};
  r.freighterWpn = !!WPN.freighter;
  // scanning: a hit does not set it back, only leaving the range
  const sc = {type:'freighter', img:'frposeidon', x:player.x + 40, y:player.y, hp:1000, maxHp:1000, scan:true, scanT:0, faction:'ntf', side:'enemy', warp:0};
  enemies.push(sc);
  for(let i = 0; i < 20; i++){ tickScan(); if(i === 10){ player.hitT = 30; if(typeof hullFlash !== 'undefined') hullFlash = 7; } }
  r.scanUnderFire = sc.scanT === 20;
  sc.x = player.x + SCAN_R + 200; tickScan();
  r.scanDecays = sc.scanT < 20;
  enemies.splice(enemies.indexOf(sc), 1);
  // the AI's arms: FS2 default banks
  r.aiFs2 = String(aiLoadout({img:'fiperseus'}).p) === 'subach,promr' && aiLoadout({img:'fitoth'}).p === 'promr' &&
            aiLoadout({img:'fiseth'}).p === 'mekhu' && aiLoadout({img:'boursa'}).pair === true && aiLoadout({img:'boursa'}).s === 'cyclops';
  r.aiArsenalGun = priDef('subach').key === 'subach' && priDef('mekhu').en > 0;
  // a fighter with two banks fires both, each paid from the store
  const f = {type:'fighter', img:'fiperseus', x:600, y:250, side:'enemy', faction:'ntf', hp:100, maxHp:100};
  const pts = [{x:600, y:245}, {x:600, y:255}];
  eBullets.length = 0;
  aiGunVolley(f, player, aiLoadout(f), pts, 0, null, 1);
  r.twoBanks = eBullets.length === 2 && Object.keys(f.mT).length === 2;
  // the player's break-up uses the hull last drawn in 3D
  r.playerObj = typeof f3dPlayer === 'function' && F3D_PL.player === true;
  try{ draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  return r;`);

scenario('v204: hit on the model as drawn, damage on the model, debris in its layer, Pharos', 'm=1', `
  const r = {};
  // a flat plate, wide across (x) and thin (y), 4 long (z): side on it is a
  // thin strip, rolled a quarter turn it is as tall as it is wide
  const Q = 32767;
  const pos = new Int16Array([ -Q,-Q/10,-Q,  Q,-Q/10,-Q,  Q,Q/10,Q,  -Q,Q/10,Q,  -Q,Q/10,-Q,  Q,Q/10,-Q ]);
  const idx = new Uint16Array([0,1,2, 0,2,3, 0,4,2, 1,5,2]);
  const L = {state:'ready', head:{size:[4,0.4,4], ext:2}, cpu:[{pos:pos, idx:idx}]};
  const img = document.createElement('canvas'); img.width = 80; img.height = 20;
  const m0 = f3dBuildMask(L, img, 1, 0), m90 = f3dBuildMask(L, img, 1, Math.PI/2);
  r.rolledTaller = m90.ky > m0.ky * 2;
  // the roll picks the map: a point above the sprite's box hits only rolled
  const key = 'fimyrmidon', keep = IMGS[key], keepM = F3D.models[key];
  IMGS[key] = img; F3D.models[key] = {lo: L, full: L};
  const o = {img:key, x:300, y:200, sc:1, flip:false, ang:0, _f3fc: fc, _f3df: F3D_FRAME, _f3r: {r:0, b:0}};   // v216: drawn = counted in pictures (_f3df)
  const hitFlat = onHull(key, 300, 200, 1, false, 300, 200 - 25, 0, o);
  o._f3r = {r:Math.PI/2, b:0};
  const hitRolled = onHull(key, 300, 200, 1, false, 300, 200 - 25, 0, o);
  const oldFc = o._f3fc; o._f3fc = fc - 10; o._f3df = F3D_FRAME - 10;
  const hitStale = onHull(key, 300, 200, 1, false, 300, 200 - 25, 0, o);
  r.rollMask = hitFlat === false && hitRolled === true && hitStale === false;
  r.stages = (F3D_RMASK[key] || []).filter(Boolean).length >= 2;
  IMGS[key] = keep; if(keepM) F3D.models[key] = keepM; else delete F3D.models[key]; delete F3D_RMASK[key];
  // damage of a ship drawn from her model: kept up to date, not painted in 2D
  const cap = enemies.find(e => !e.small && e.type !== 'asteroid') || allies.find(a => !a.small);
  if(cap){
    cap.dm = null; cap.hp = cap.maxHp * 0.4;
    try{ dmgPreset(cap); }catch(ex){}
    const D = cap.dm;
    if(D){
      const di = ctx.drawImage; let n = 0; ctx.drawImage = function(){ n++; return di.apply(ctx, arguments); };
      D.dirty = true; D.built = -99;
      cap._gl3 = 2; try{ drawShipE(cap, cap.x, cap.y, cap.sc, cap.flip, cap.ang||0); } finally { cap._gl3 = false; ctx.drawImage = di; }
      r.dmgNot2D = n === 0 && !!D.can && D.gl3 === true;
    } else r.dmgNot2D = true;
  } else r.dmgNot2D = true;
  r.dmgBind = typeof f3dDmgBind === 'function';
  // debris items carry their ship's place
  r.hulkItems = typeof f3dHulkItem === 'function' && typeof f3dHulksOn === 'function';
  // the Pharos is drawn from her model
  r.pharos3d = f3dKey({img:'inpharos'}) === 'inpharos' && !f3dSmall('inpharos');
  try{ draw(); r.draws = true; }catch(ex){ r.draws = String(ex); }
  return r;`);

// ── v240: the FS1 strand, missions 1-3 ────────────────────────────────
scenario('FS1 M1 Eve of Destruction: strand, arms, timed wings, the end', 'm=1', `
  const r = {};
  r.strandIsFs1 = currentEra==='fs1' && missionOrig===1;
  r.fliesTheApollo = player.ship==='fiapollo';
  r.fs1BanksMl16Mx50 = player.pb.map(b=>b.key).join()==='ml16,ml16' && player.sb.map(b=>b.key).join()==='mx50,mx50';
  r.noShieldInFs1 = player.sh===0;
  r.furyOnOffer = bankChoices('fiapollo', false).map(w=>w.key).indexOf('fury')>=0
               && weaponOpenFor(secDefP('fury'), 'fiapollo') && !weaponOpenFor(secDefP('interceptor'), 'fiapollo');
  r.noFs2Gun = bankChoices('fiapollo', true).every(w=>w.era==='fs1');
  FS.step(300);
  const orff = allies.find(a=>a.uid==='A1');
  r.orffNamed = !!orff && orff.label==='GTC ORFF';
  const a2 = allies.find(a=>a.uid==='W1');
  r.wingmanTerran = !!a2 && a2.faction==='terran' && a2.img==='fiapollo';
  r.noRearmWithoutHomeShip = rearmReady()===false;
  FS.until(()=>byId('E1').some(e=>!(e.warp>0)), 2000, false);
  const an = byId('E1')[0], lo = an ? aiLoadout(an) : null;
  r.anubisFliesFs1 = !!lo && lo.p==='ml16' && lo.s==='fury';
  // F23: no shields before mission 9, not on them, not on our wingman
  r.anubisNoShield = byId('E1').length>0 && byId('E1').every(e=>e.maxSh===0);
  r.wingmanNoShield = !!a2 && a2.maxSh===0;
  let strayBomber = false, strayAlly = false;
  const watch = ()=>{ if(enemies.some(e=>e.type==='bomber')) strayBomber = true;
                      if(allies.some(a=>!a.uid)) strayAlly = true; };
  // Nobody shot down: the second wing must come 30 s after the first.
  const t0 = spawnT;
  const t = FS.until(()=>{ watch(); return evSeen('E2'); }, 4500, false);
  r.secondWingWithin30s = t>=0 && (spawnT - t0) <= 31*TICK_HZ;
  // Now clear everything as it comes: the mission ends in success.
  const e = FS.until(()=>{ watch(); return waveOver || wave>1; }, 30000, true);
  r.ends = e>=0;
  // F23: the Orff is the mission's, not a called ship - no bombers answer
  // her, and she scrambles no FS2 fighters
  r.noBombersAnswerTheOrff = !strayBomber;
  r.noShipsNobodyAskedFor = !strayAlly;
  r.orffAlive = !!orff && !orff.dead;
  return r;`);

scenario('FS1 M1: the Orff lost ends the mission', 'm=1', `
  const r = {};
  FS.until(()=>allies.some(a=>a.uid==='A1' && !(a.warp>0)), 2000, false);
  for(const a of allies) if(a.uid==='A1') a.hp = 0;
  const t = FS.until(()=>waveOver || wave>1, 6000, false);
  r.endsAtOnce = t>=0;
  r.noWingLeftBehind = !Object.keys(EV_HELD).length;
  return r;`);

scenario('FS1 M2 The Field of Battle: two wings at once, the ace always', 'm=2', `
  const r = {};
  r.strandIsFs1 = currentEra==='fs1' && missionOrig===2;
  r.stillRocks = enemies.filter(e=>e.type==='asteroid').length>0 || spawnQ.some(q=>q.type==='ast');
  FS.until(()=>evSeen('E1') && evSeen('E2'), 2000, false);
  r.twoWingsTogether = evSeen('E1') && evSeen('E2');
  FS.until(()=>byId('E1').some(e=>!(e.warp>0)), 1000, false);
  r.anubisNoShield = enemies.filter(e=>e.type==='fighter').every(e=>e.maxSh===0);
  r.bothFromTheirSides = byId('E1').length>0 && byId('E2').length>0;
  const t = FS.until(()=>evSeen('S1'), 30000, true);
  r.aceComes = t>=0;
  const e = FS.until(()=>waveOver || wave>2, 30000, true);
  r.ends = e>=0;
  return r;`);

scenario('FS1 M3 Small Deadly Space: runners, the McCarthy, then FS2 again', 'm=3', `
  const r = {};
  r.strandIsFs1 = currentEra==='fs1' && missionOrig===3;
  FS.step(400);
  r.fiveContainers = enemies.filter(e=>e.type==='container').length===5;
  const f1 = byId('F1')[0];
  r.bastNamed = !!f1 && f1.label==='PVFR BAST';
  // F24: nothing flies backwards - she comes in from the right, so she
  // faces left on her way to the container, and right once she runs
  FS.step(100);
  r.bastFacesHerContainer = !!f1 && !EV_DOCK.F1 && f1.flip===needsFlip('frbast', true);
  // the runners load first, then run
  const d = FS.until(()=>!!EV_DOCK.F1 && !!EV_DOCK.F2, 12000, true);
  r.freightersDock = d>=0;
  r.containerTaken = enemies.some(e=>e.uid==='C1' && e.carried);
  // v243: she turns round, she does not snap - half way through she is
  // still on her old heading, bow on
  // v244: the container stays on the deck through the turn - it moves with
  // the dock point step by step, it does not slide off and snap back
  const runners = byId('F1').concat(byId('F2'));
  // F177 (v426, Silvio, 5.12.2026: freighters fly like fighters - "Nase
  // immer in Flugrichtung, Kurven in jede Richtung, auch nach oben und
  // unten, nur langsamer und mit weiteren Boegen"): she no longer turns
  // round on the spot about her height axis (turnP, v243) but comes round
  // in a curve, her nose leading - up or down through the vertical.
  const h0 = runners.map(f=>f.head != null ? f.head : (f.ang||0) + (f.flip ? Math.PI : 0));
  let slip = 0, upright = false;
  for(let i=0;i<60;i++){
    FS.step(1);
    for(const f of runners){
      if(f.dead || !f.dockedTo) continue;
      // F99 (v283): her cargo dock and the container's own from the models -
      // the seat (cargoSeat) is where the two meet
      const c = f.dockedTo, q = cargoSeat(f, c);
      slip = Math.max(slip, Math.hypot(c.x - q.x, c.y - q.y));
    }
  }
  r.containerTurnsWithHer = runners.some((f, i)=>f.dockedTo && f.head != null && Math.abs(dkAngDiff(f.head, h0[i])) > 0.05)
                          && slip < 2;
  // half way round her nose points up or down, and the container is still
  // in its seat on her
  for(let i=0;i<1500 && !upright;i++){
    FS.step(1);
    for(const f of runners){
      if(f.dead || !f.dockedTo || f.head == null) continue;
      const c = f.dockedTo, q = cargoSeat(f, c);
      slip = Math.max(slip, Math.hypot(c.x - q.x, c.y - q.y));
      if(Math.abs(Math.cos(f.head)) < 0.3) upright = true;
    }
  }
  r.runnerTurnsRound = upright && slip < 2;
  // no snap at the end of the turn either
  let jump = 0, roll = 0;
  for(let i=0;i<160;i++){
    const before = runners.filter(f=>f.dockedTo && !f.dead).map(f=>[f, f.dockedTo.x - f.x]);
    // what the 3D view asks every frame: how far the container is rolled
    // F177: what f3dMat draws - a held container takes no roll of its own
    for(const f of runners) if(f.dockedTo) roll = Math.max(roll, Math.abs(f3dOwnRoll(f.dockedTo)));
    FS.step(1);
    for(const [f, d0] of before) if(f.dockedTo) jump = Math.max(jump, Math.abs((f.dockedTo.x - f.x) - d0));
  }
  r.noSnapAtTheEnd = jump < 3;
  // v245: and no extra roll about its length once the turn is done
  for(const f of runners) if(f.dockedTo) roll = Math.max(roll, Math.abs(f3dOwnRoll(f.dockedTo)));
  r.containerDoesNotRollAfter = roll < 0.7;
  // and she comes out of it facing the way out
  FS.until(()=>runners.filter(f=>!f.dead).every(f=>f.head != null && Math.cos(f.head) > 0.9), 3000, false);
  r.runnerFacesTheWayOut = runners.length>0 && runners.filter(f=>!f.dead)
                             .every(f=>f.flip===needsFlip(f.img, false) && f.turnP==null && f.head != null && Math.cos(f.head) > 0.9);
  // Our wingmen may stop one; either way both are gone in the end.
  const g = FS.until(()=>!byId('F1').length && !byId('F2').length, 30000, true);
  r.freightersGone = g>=0;
  r.twoMoreAnubis = evSeen('E3');
  const m = FS.until(()=>evSeen('T1'), 20000, true);
  r.mccarthyComes = m>=0;
  const mc = byId('T1')[0];
  r.mccarthyJumpsIn = !!mc && mc.warp>0;
  FS.step(2);       // the name is put on at the next event tick
  r.transportNamedOmega = !!mc && mc.label==='GTT OMEGA';
  // F25: a transport of 32 m opens a vortex, she is no big ship
  // v247: the long sound is for destroyers and juggernauts only
  r.mccarthyJumpSoundIsTheVortex = !!mc && warpSndSmall(mc)===true
    && ['crfenris','codeimos','frchronos','inknossos45deg'].every(k=>warpSndSmall({img:k}))
    && ['deorionright','ntfdehecate','sdsathanas','sdlucifer','sdcolossus'].every(k=>!warpSndSmall({img:k}));
  const k = FS.until(()=>!!EV_DOCK.T1, 20000, true);
  r.mccarthyLoads = k>=0;
  r.coverWings = evSeen('E4') && evSeen('E5');
  const o = FS.until(()=>!!EV_LEFT.T1, 3000, true);
  r.mccarthyAway = o>=0;
  const e = FS.until(()=>wave>3, 6000, true);
  r.ends = e>=0;
  // v249: mission 4 is FS1 Avenging Angels now - still the FS1 strand.
  FS.until(()=>missionOrig===4, 400, false);
  r.onToFs1M4 = (currentEra==='fs1' && missionOrig===4 && player.ship==='fiapollo') || [currentEra, missionOrig, player.ship, wave];
  return r;`);

// v249: FS1 missions 4 to 6 (FS1_MISSIONEN.md).
scenario('FS1 M4 Avenging Angels: runners, the Omega taken, the bonus', 'm=4', `
  const r = {};
  r.strandIsFs1 = currentEra==='fs1' && missionOrig===4;
  FS.step(300);
  const o = byId('O1')[0], ra = byId('R1')[0];
  r.bothThere = !!o && !!ra;
  FS.step(2);
  r.named = !!o && o.label==='GTT OMEGA' && !!ra && ra.label==='PVT RASPUTIN';
  r.engineAndWeaponsToShoot = !!o && !!o.subs && ['engines','weapons'].every(id=>o.subs.some(s=>s.id===id));
  // nobody has fired: both sit where they are
  const x0 = o ? o.x : 0;
  FS.step(400);
  r.waitsUntilFiredOn = !!o && Math.abs(o.x - x0) < 1 && !o.wasHit;
  // our wingmen leave the prizes alone
  r.wingmenSpareThem = (!!o && o.hp===o.maxHp && !!ra && ra.hp===ra.maxHp) || [o&&o.hp, o&&o.maxHp, ra&&ra.hp, ra&&ra.maxHp, ra&&ra.wasHit];
  // fired on: she runs
  damageEnemy(o, 1, o.x, o.y, true);
  const x1 = o.x;
  FS.step(200);
  r.runsWhenFiredOn = o.x > x1 + 5;
  r.rasputinStillSits = !ra.wasHit && !evSeen('E4');
  damageEnemy(ra, 1, ra.x, ra.y, true);
  FS.step(40);
  r.firedOnRasputinBringsTwoAnubis = !!EV_HIT.R1 && FS.until(()=>evSeen('E4'), 400, false)>=0;
  // v250: the opening wing is down first, as a player would have it. Left
  // alive, seven ships fall on the Comet; v249 passed with her at 12 hull,
  // by the luck of the draw, and the Valkyrie's different flight tipped it.
  for(const e of enemies) if(/^(E1|E2|B1)$/.test(e.uid||'')) e.hp = 0;
  FS.step(20);
  // engines and weapons out: she stops, the Comet comes
  for(const sb of o.subs) if(sb.id==='engines'||sb.id==='weapons'){ sb.hp = 0; sb.dead = true; }
  FS.step(40);
  const x2 = o.x; FS.step(100);
  r.deadInSpace = Math.abs(o.x - x2) < 1;
  r.cometComes = FS.until(()=>evSeen('T1'), 600, false)>=0 && evSeen('E3');
  r.cannotDieMeanwhile = (damageEnemy(o, 1e6, o.x, o.y, true), FS.step(20), byId('O1').length===1);
  r.captured = FS.until(()=>!!EV_TAKEN.O1, 20000, true)>=0;
  r.notCountedAsEscaped = !EV_LEFT.O1;
  // the bonus: the Rasputin taken too
  const rr = byId('R1')[0];
  if(rr) for(const sb of rr.subs) if(sb.id==='engines'||sb.id==='weapons'){ sb.hp = 0; sb.dead = true; }
  r.bonusTaken = FS.until(()=>!!EV_TAKEN.R1, 20000, true)>=0;
  r.ends = FS.until(()=>wave>4, 20000, true, true)>=0;
  FS.until(()=>missionOrig===5, 400, false);
  r.onToM5 = currentEra==='fs1' && missionOrig===5;
  return r;`);

scenario('FS1 M4: nobody fires - they run on their own, the mission ends', 'm=4', `
  const r = {};
  FS.step(300);
  const o = byId('O1')[0];
  const x0 = o ? o.x : 0;
  // 60 s at the latest, then she runs anyway
  r.runsAtTheLatest = FS.until(()=>o && o.x > x0 + 20, 9000, true)>=0;
  r.omegaAway = FS.until(()=>!!EV_LEFT.O1, 20000, true)>=0;
  r.failed = FS.until(()=>objCard && objCard.tone==='fail', 400, false)>=0 || !missionObj;
  r.ends = FS.until(()=>wave>4, 20000, true)>=0;
  return r;`);

scenario('FS1 M4: the Comet lost - the Omega jumps, failed', 'm=4', `
  const r = {};
  FS.step(300);
  const o = byId('O1')[0];
  damageEnemy(o, 1, o.x, o.y, true);
  for(const sb of o.subs) if(sb.id==='engines'||sb.id==='weapons'){ sb.hp = 0; sb.dead = true; }
  r.cometComes = FS.until(()=>byId('T1').length>0 && !(byId('T1')[0].warp>0), 2000, false)>=0;
  const c = byId('T1')[0];
  if(c) c.hp = 0;
  r.cometLost = FS.until(()=>!byId('T1').length, 2000, false)>=0;
  r.failed = FS.until(()=>objCard && objCard.tone==='fail', 400, false)>=0;
  r.omegaGone = FS.until(()=>!byId('O1').length, 2000, false)>=0 && !EV_TAKEN.O1;
  r.ends = FS.until(()=>wave>4, 20000, true)>=0;
  return r;`);

scenario('FS1 M5 Out of the Dark: Vasudans, the Taurus, the unknowns, the Plato through', 'm=5', `
  const r = {};
  r.strandIsFs1 = currentEra==='fs1' && missionOrig===5;
  FS.step(300);
  const p = byId('P1')[0];
  FS.step(2);
  r.platoNamed = !!p && p.label==='GTSC PLATO';
  r.platoCrosses = (()=>{ const x0 = p.x; FS.step(200); return p.x > x0; })();
  r.taurusComes = FS.until(()=>evSeen('K1'), 6000, true)>=0;
  FS.step(2);
  r.taurusNamed = byId('K1').some(k=>k.label==='PVC TAURUS');
  // the Taurus is left standing so the unknowns can go for her
  r.unknownsCome = FS.until(()=>evSeen('S0'), 6000, false, false, 50)>=0
                 || FS.until(()=>evSeen('S0'), 6000, true)>=0;
  const s0 = byId('S0')[0];
  r.shivan = !!s0 && s0.faction==='shivan';
  r.lockable = !!s0 && !s0.noTarget && s0.scan;
  r.feud = waveFeud===true;
  if(s0) FS.hold(s0.x, s0.y, 1);
  let held = 0;
  for(let i=0;i<400 && s0 && !s0.scanned;i++){ FS.hold(s0.x, s0.y, 1); held++; }
  r.scanned = !!s0 && s0.scanned;
  r.secondShivanWave = FS.until(()=>evSeen('S2') && evSeen('X2'), 4000, false)>=0;
  // keep her alive and let her cross
  let tone = '';
  const t = FS.until(()=>{ const q = byId('P1')[0]; if(q) q.hp = q.maxHp;
                            if(objCard && objCard.tone) tone = objCard.tone;
                            return !!EV_LEFT.P1; }, 30000, true);
  r.platoThrough = t>=0;
  FS.step(40);
  if(objCard && objCard.tone) tone = objCard.tone;
  r.success = tone==='done';
  r.noPod = !evSeen('H1');
  r.ends = FS.until(()=>wave>5, 20000, true, true)>=0;
  return r;`);

scenario('FS1 M5: the Plato lost, her pod away - partial success', 'm=5', `
  const r = {};
  FS.step(600);
  const p = byId('P1')[0];
  p.hp = p.maxHp*0.15;
  r.podUnder20 = FS.until(()=>evSeen('H1'), 400, false)>=0;
  p.hp = 0;
  r.platoLost = FS.until(()=>!byId('P1').length, 3000, false)>=0;
  let tone = '';
  r.podAway = FS.until(()=>{ const h = byId('H1')[0]; if(h) h.hp = h.maxHp;
                              if(objCard && objCard.tone) tone = objCard.tone;
                              return !!EV_LEFT.H1; }, 20000, true)>=0;
  FS.step(40);
  if(objCard && objCard.tone) tone = objCard.tone;
  r.partial = tone==='part';
  r.ends = FS.until(()=>wave>5, 20000, true, true)>=0;
  return r;`);

scenario('FS1 M5: the Plato and her pod lost - failed', 'm=5', `
  const r = {};
  FS.step(600);
  const p = byId('P1')[0];
  p.hp = 0;
  r.podLaunched = FS.until(()=>byId('H1').length>0, 3000, false)>=0;
  let tone = '';
  const h = byId('H1')[0]; if(h) h.hp = 0;
  r.podLost = FS.until(()=>{ if(objCard && objCard.tone) tone = objCard.tone;
                              return !byId('H1').length && !byId('P1').length; }, 3000, false)>=0;
  FS.step(40);
  if(objCard && objCard.tone) tone = objCard.tone;
  r.failed = tone==='fail';
  r.ends = FS.until(()=>wave>5, 20000, true, true)>=0;
  return r;`);

scenario('FS1 M6 Paving the Way: the Galatea, five wings, the jump', 'm=6', `
  const r = {};
  r.strandIsFs1 = currentEra==='fs1' && missionOrig===6;
  FS.step(300);
  const g = byId('G1')[0];
  FS.step(2);
  r.galateaNamed = !!g && g.label==='GTD GALATEA';
  r.homeShip = !!g && g.home===true && homeShipOnField()===true;
  // FS1 round 2 (17.12.2026): Indra, two Shaitan a wave, from 5 s until she jumps
  r.shivans = FS.until(()=>evSeen('I1'), 1500, false)>=0 && byId('I1').every(b=>b.faction==='shivan');
  // every wing comes, none waits longer than 30 s
  let ok = true;
  for(const id of ['I2','I3','I4','I5']){
    const w = FS.until(()=>evSeen(id), 3600, true);   // 30 s plus a margin
    if(w<0) ok = false;
  }
  r.wingsWithinThirtySeconds = ok;
  let tone = '';
  const j = FS.until(()=>{ const q = byId('G1')[0]; if(q) q.hp = q.maxHp;
                            if(objCard && objCard.tone) tone = objCard.tone;
                            return !!EV_LEFT.G1; }, 12000, true);
  r.galateaJumps = j>=0;
  FS.step(40);
  if(objCard && objCard.tone) tone = objCard.tone;
  r.success = tone==='done';
  r.ends = FS.until(()=>wave>6, 20000, true, true)>=0;
  // Mission 7 is Pandora's Box, written since: the FS1 strand carries on
  // with her hull and her arms. It used to be an old Hammer of Light wave,
  // and this check still expected FS2 rules long after that was true.
  FS.until(()=>missionOrig===7, 400, false);
  r.onIntoFs1M7 = currentEra==='fs1' && missionOrig===7 && player.ship==='fivalyrie';
  return r;`);

scenario('FS1 M6: the Galatea lost - failed', 'm=6', `
  const r = {};
  FS.step(600);
  const g = byId('G1')[0];
  g.hp = 0;
  let tone = '';
  r.lost = FS.until(()=>{ if(objCard && objCard.tone) tone = objCard.tone;
                           return !byId('G1').length; }, 3000, false)>=0;
  FS.step(40);
  if(objCard && objCard.tone) tone = objCard.tone;
  r.failed = tone==='fail';
  r.ends = FS.until(()=>wave>6, 20000, true, true)>=0;
  return r;`);

scenario('FS1 M3: agreed container lost, the McCarthy leaves empty', 'm=3', `
  const r = {};
  FS.step(400);
  for(const e of enemies) if(e.uid==='K1') e.hp = 0;
  FS.until(()=>!byId('F1').length && !byId('F2').length, 30000, true);
  FS.until(()=>evSeen('T1'), 20000, true);
  const t = FS.until(()=>wave>3, 12000, true);
  r.endsWithoutTheContainer = t>=0;
  return r;`);

// F56 (v256): the container shot while the Omega is on her way to it - she
// jumps out at once and the mission ends as a failure, no slow drive off.
scenario('FS1 M3 F56: container shot as the Omega docks - quick end', 'm=3', `
  const r = {};
  FS.step(400);
  FS.until(()=>!byId('F1').length && !byId('F2').length, 30000, true);
  FS.until(()=>byId('T1').some(a=>!(a.warp>0)), 20000, true);
  FS.step(200);
  for(const e of enemies) if(e.uid==='K1') e.hp = 0;
  r.countsAsEmpty = FS.until(()=>!!EV_EMPTY['T1'], 500, false) >= 0;
  const t = FS.until(()=>wave>3, 1500, false);
  r.endsWithin15s = t>=0;
  return r;`);

// ── v275 (F89): the Phidias repair drones, test mission 91 ─────────────
scenario('Repair drones: ten go out, the hull comes back, marks fade, home and jump', 'm=91', `
  const r = {};
  const drones = () => allies.filter(a=>a.drone);
  FS.until(()=>byId('T1').some(a=>!(a.warp>0)), 2000, true);
  const S = byId('A1')[0], T = byId('T1')[0];
  // a gun of hers shot out: the drones leave it as it is (hull only)
  const gun = S && (S.subs||[]).find(x=>x.id==='weapons') || (S.subs||[])[0];
  if(gun){ gun.dead = true; gun.hp = 0; }
  const hp0 = S ? S.hp/S.maxHp : 1;
  r.startsHurt = hp0 < 0.5;
  let most = 0, beaming = 0, lostOne = false, jumps = 0, maxTurn = 0, marks0 = -1;
  const last = new Map();
  for(let k=0;k<12000 && !EV_REPAIRED['A1'];k++){
    if(k%200===0) FS.killSmall();
    if(S.dm && marks0 < 0 && S.dm.scorch.length) marks0 = S.dm.scorch.length;
    const d = drones(); most = Math.max(most, d.length);
    beaming = Math.max(beaming, d.filter(x=>x.beamOn).length);
    for(const x of d){
      if(last.has(x)){ let dh = x.head - last.get(x); while(dh>Math.PI) dh-=2*Math.PI; while(dh<-Math.PI) dh+=2*Math.PI; maxTurn = Math.max(maxTurn, Math.abs(dh)); }
      last.set(x, x.head);
    }
    FS.step(1);
  }
  r.tenDrones = most === 10;
  r.someBeam = beaming >= 3;
  r.turnLikeAFighter = maxTurn <= EFIGHTER_TURN*1.01;
  const one = [...last.keys()][0];
  r.tenMetres = !!one && Math.abs(one.sc*Math.max(IMGS[one.img].width, IMGS[one.img].height) - hullWidth('suphidias')) < 0.5;
  r.repaired = !!EV_REPAIRED['A1'] && S.hp >= S.maxHp;
  r.marksWere = marks0;
  FS.step(150);
  r.marksGone = !!S.dm && S.dm.scorch.length === 0;
  r.gunStillDead = !gun || gun.dead === true;
  r.dronesBackAboard = FS.until(()=>drones().length===0, 3000, true) >= 0;
  r.noDroneLost = !lostOne;
  r.transportJumps = FS.until(()=>!byId('T1').length || T.warpOut>0, 300, true) >= 0;
  r.missionEnds = FS.until(()=>wave>91 || waveOver, 3000, true) >= 0;
  return r;`);

scenario('Repair drones: the transport lost - the drones flee to the nearer edge', 'm=91', `
  const r = {};
  const drones = () => allies.filter(a=>a.drone);
  FS.until(()=>byId('T1').some(a=>!(a.warp>0)), 2000, true);
  FS.until(()=>drones().length>=6, 2000, true);
  const d0 = drones().slice();
  const side = new Map(d0.map(x=>[x, x.x < (WX0+WX1)/2 ? -1 : 1]));
  const x0 = new Map(d0.map(x=>[x, x.x]));
  for(const a of allies) if(a.uid==='T1') a.hp = 0;
  FS.step(10);
  r.allFlee = drones().length>0 && drones().every(x=>x.mode==='flee' && !x.beamOn);
  r.nearerEdge = d0.every(x=>(x.fleeX < (WX0+WX1)/2 ? -1 : 1) === side.get(x));
  FS.step(150);
  r.headForIt = d0.every(x=>!allies.includes(x) || (x.x - x0.get(x))*side.get(x) > 20);
  r.gone = FS.until(()=>drones().length===0, 4000, false) >= 0;
  r.leftNotKilled = d0.every(x=>x.hp>0);
  return r;`);

scenario('Repair drones: half of them shot - the rest work on to a full hull', 'm=91', `
  const r = {};
  const drones = () => allies.filter(a=>a.drone);
  FS.until(()=>byId('T1').some(a=>!(a.warp>0)), 2000, true);
  FS.until(()=>byId('T1')[0].rep.n>=10 && drones().length===10, 3000, true);
  drones().slice(0,5).forEach(x=>{ x.hp = 0; });
  FS.step(5);
  r.fiveLeft = drones().length === 5;
  r.noNewOnes = byId('T1')[0].rep.n === 10;
  r.repaired = FS.until(()=>!!EV_REPAIRED['A1'], 20000, true) >= 0;
  r.notFailed = !EV_REPFAIL['T1'];
  return r;`);

scenario('Repair drones: all ten shot down - the transport jumps, the repair failed', 'm=91', `
  const r = {};
  FS.until(()=>byId('T1').some(a=>!(a.warp>0)), 2000, true);
  const S = byId('A1')[0], T = byId('T1')[0];
  // every drone shot as soon as it is out
  for(let k=0;k<3000 && !EV_REPFAIL['T1'];k++){
    for(const a of allies) if(a.drone && a.mode==='beam') a.hp = 0;
    if(k%200===0) FS.killSmall();
    FS.step(1);
  }
  r.failed = !!EV_REPFAIL['T1'];
  r.notRepaired = !EV_REPAIRED['A1'] && S.hp < S.maxHp;
  r.transportJumps = T.warpOut > 0 || !byId('T1').length;
  r.missionEnds = FS.until(()=>wave>91 || waveOver, 3000, true) >= 0;
  return r;`);

// F91 (v275): the Asmodeus destroyed while the Elysium is already in the
// field - she must jump out at once, not crawl to the right edge.
scenario('FS1 M8 F91: Asmodeus lost with the Elysium in the field - quick end', 'm=8', `
  const r = {};
  FS.step(300);
  const f = byId('A1')[0];
  if(f) for(const s of (f.subs||[])) if(s.id==='engines'||s.id==='weapons'){ s.dead = true; s.hp = 0; }
  FS.until(()=>byId('T1').some(a=>!(a.warp>0)), 6000, true);
  r.elysiumIn = byId('T1').length>0;
  FS.step(100);
  for(const e of enemies) if(e.uid==='A1') e.hp = 0;
  r.elysiumJumps = FS.until(()=>byId('T1').every(a=>a.warpOut>0), 300, false) >= 0;
  r.endsWithin20s = FS.until(()=>wave>8, 1200, false) >= 0;
  return r;`);

// F193 (v485): the Ramses destroyed while the Elysium is already in the
// field - she must jump out at once instead of driving on for ever.

scenario('FS1 M3: the McCarthy lost ends the mission', 'm=3', `
  const r = {};
  FS.step(400);
  FS.until(()=>!byId('F1').length && !byId('F2').length, 30000, true);
  FS.until(()=>byId('T1').some(a=>!(a.warp>0)), 20000, true);
  for(const a of allies) if(a.uid==='T1') a.hp = 0;
  const t = FS.until(()=>wave>3, 6000, false);
  r.endsAtOnce = t>=0;
  return r;`);


// ── v250: Silvio's findings on M2 to M6 (F27 to F34) ────────────────────
scenario('FS1 v250: each mission flies the original Alpha 1 hull (F27)', 'm=1', `
  const r = {}, want = {1:'fiapollo', 2:'fiapollo', 3:'fiapollo', 4:'fivalyrie', 5:'fiapollo', 6:'fiapollo'};
  const got = {};
  for(const m of [1,2,3,4,5,6]){
    wave = m-1; nextWave(); FS.step(5);
    got[m] = player.ship;
  }
  r.hulls = JSON.stringify(got);
  r.allOriginal = [1,2,3,4,5,6].every(m=>got[m]===want[m]);
  return r;`);

scenario('FS1 M4 v250: only engines and weapons to shoot out (F28)', 'm=4', `
  const r = {};
  FS.step(200);
  const ids = ['O1','R1'].map(u=>{ const e = byId(u)[0]; return e && e.subs ? e.subs.map(s=>s.id).sort().join('+') : '-'; });
  r.subs = ids.join(' ');
  r.onlyTheTwo = ids.every(x=>x==='engines+weapons');
  return r;`);

scenario('FS1 M5 v250: the pod runs at two thirds of an Apollo (F29)', 'm=5', `
  const r = {};
  FS.step(400);
  const p = byId('P1')[0];
  p.hp = Math.round(p.maxHp*0.15);
  FS.until(()=>byId('H1').some(a=>!(a.warp>0)), 3000, true);
  const h = byId('H1')[0];
  r.launched = !!h;
  if(h){ const x0 = h.x; FS.step(100); r.perStep = +((h.x-x0)/100).toFixed(2); }
  r.fastEnough = r.perStep >= 2.5;
  return r;`);

scenario('FS1 M6 v250: the Galatea under way through a rock field (F30, F31)', 'm=6', `
  const r = {};
  FS.step(300);
  const g = byId('G1')[0];
  const x0 = g.x; FS.step(1000);
  r.moved = Math.round(g.x - x0);
  r.underWay = r.moved > 100;
  r.rocks = enemies.filter(e=>e.scenery && e.type==='asteroid').length;
  r.hasField = r.rocks >= 40;
  return r;`);

scenario('FS1 M2 v250: the rock field fills the view, not the mission area (F32)', 'm=2', `
  const r = {};
  FS.step(100);
  const xs = enemies.filter(e=>e.scenery && e.type==='asteroid').map(e=>e.x);
  r.span = Math.round(Math.max(...xs) - Math.min(...xs));
  r.wide = r.span > W/CAM_BASE_Z*0.7;
  return r;`);

scenario('FS1 M3 v250: the freighters are red from the first frame (F33)', 'm=3', `
  const r = {};
  FS.until(()=>byId('F1').length && byId('F2').length, 2000, true);
  const cols = ['F1','F2'].map(u=>offColour(byId(u)[0], false));
  r.cols = cols.join(' ');
  r.red = cols.every(c=>c===OFF_COL.enemy);
  return r;`);

scenario('FS1 M6 v250: the Galatea fires green, FS2 stays blue (F34)', 'm=6', `
  const r = {};
  FS.step(100);
  const g = byId('G1')[0];
  const m = mountsFor(g.img), tt = m && m.primary.find(q=>q.g && q.g.name==='Terran Turret');
  r.turretNamed = !!tt;
  r.green = !!tt && gunCol(g, tt.g) === FS1_GUN_COL;
  currentEra = 'fs2';
  r.fs2Blue = !!tt && gunCol(g, tt.g) === RACE_COL.terran;
  currentEra = 'fs1';
  return r;`);


// ── v251: Silvio's findings on v250 (F35 to F38) ────────────────────────
scenario('FS1 M6 v251: every Galatea shot green, a greener green (F35)', 'm=6', `
  const r = {};
  FS.step(100);
  const g = byId('G1')[0];
  const m = mountsFor(g.img);
  const rails = (m && m.primary || []).filter(q=>q.wasBeam);
  r.rails = rails.length;
  r.railsGreen = rails.length>0 && rails.every(q=>gunCol(g, q.g).core === FS1_GUN_COL.core);
  const c = gunCol(g, {}).core, rr = parseInt(c.substr(1,2),16), gg = parseInt(c.substr(3,2),16);
  r.core = c;
  r.notYellow = gg - rr >= 120;
  return r;`);

scenario('FS1 M6 v251: a triple turret fires one round after another (F36)', 'm=6', `
  const r = {};
  FS.step(100);
  const g = byId('G1')[0];
  const big = (mountsFor(g.img).primary || []).find(q=>q.g && q.g.big);
  r.hasBig = !!big;
  const n0 = pBullets.length;
  capGunShot(g, g.x, g.y, 0, big.g, true, false, null);
  r.atOnce = pBullets.length - n0;
  r.oneAtFirst = r.atOnce === 1;
  FS.step(40);
  r.threeInAll = pBullets.filter(b=>b.cap).length >= 3;
  return r;`);

scenario('FS1 M3 v251: both freighters hostile targets with red marks (F37)', 'm=3', `
  const r = {};
  FS.until(()=>byId('F1').some(e=>!(e.warp>0)) && byId('F2').some(e=>!(e.warp>0)), 2000, true);
  const f1 = byId('F1')[0], f2 = byId('F2')[0];
  r.bastHostile = tgtHostile(f1);
  r.maatHostile = tgtHostile(f2);
  const list = tgtShips(tgtHostile);
  r.bothInHostileKeys = list.indexOf(f1)>=0 && list.indexOf(f2)>=0;
  return r;`);

scenario('FS1 M6 v251: the exit vortex opens ahead, with a run-up (F38)', 'm=6', `
  const r = {};
  FS.step(300);
  const runUp = function(e){
    e.warpOut = e.warpMax || 100; e.warpX = e.x; e.warpY = e.y; e._fsG = null;
    fsWarp(e); const q = e._fsG; return q ? {lead: q.G - q.L/2, L: q.L} : null; };
  const w = runUp(byId('W1')[0] || byId('W')[0]), g = runUp(byId('G1')[0]);
  r.wingman = w && +(w.lead/w.L).toFixed(2);
  r.galatea = g && Math.round(g.lead) + ' of ' + Math.round(g.L);
  // a fighter: more than half her length; a destroyer: the full cap
  r.fighterRunUp = !!w && w.lead >= 0.5*w.L;
  r.destroyerRunUp = !!g && g.lead >= Math.min(0.5*g.L, FS_OUT_LEAD_MAX) - 1;
  return r;`);


// ── v252: F40 to F42 ────────────────────────────────────────────────────
scenario('FS1 M5 v252: the Plato carries her FS1 guns, no Subach (F40)', 'm=5', `
  const r = {};
  FS.step(300);
  const p = byId('P1')[0];
  const names = (mountsFor(p.img).primary || []).map(q=>q.g && q.g.name);
  r.guns = [...new Set(names)].join(', ');
  r.noFs2 = names.length>0 && names.every(n=>n!=='Subach HL-7' && n!=='Mekhu HL-7');
  return r;`);

scenario('FS1 M6 v252: no trail while the bolt is under the hull, in its colour (F41)', 'm=6', `
  const r = {};
  FS.step(100);
  const g = byId('G1')[0];
  // an enemy bolt hidden and one in the open, then an ally bolt in the open.
  // Out in space, where nothing is hit; 'on her hull' is granted so the
  // hidden one stays hidden when drawn.
  const keepOH = onHullAt; onHullAt = function(){ return true; };
  const eb = function(hid, col){ eBullets.push({x:g.x, y:g.y-1500, vx:0.01, vy:0, w:8, h:4, dmg:0,
    faction:'shivan', col:col, glow:'rgba(0,0,0,0)', hidE: hid ? g : null, eLife:40}); };
  eb(true, '#123456'); eb(false, '#654321');
  // well away from every hull, so no hit spark carries the colour
  pBullets.push({x:g.x, y:g.y-1500, vx:0.01, vy:0, w:8, h:4, dmg:0, ally:true, fac:'terran', cap:true,
    col:'#abcdef', glow:'rgba(0,0,0,0)', hidE:null, pLife:40});
  FS.step(12);
  onHullAt = keepOH;
  r.hiddenTrail = PARTS.filter(p=>p.clr==='#123456').length;
  r.openTrail = PARTS.filter(p=>p.clr==='#654321').length;
  r.allyTrail = PARTS.filter(p=>p.clr==='#abcdef').length;
  r.noneWhileHidden = r.hiddenTrail === 0 && r.openTrail > 0;
  r.ownColour = r.allyTrail > 0;
  return r;`);

scenario('FS1 M6 v252: turret shots heard in their own mix, every round of a triple (F42)', 'm=6', `
  const r = {};
  FS.step(100);
  const heard = [];
  const keep = sndStart;
  sndStart = function(name, x, vol, loop, mix){ heard.push(mix); return null; };
  const g = byId('G1')[0];
  capGunShot(g, g.x, g.y, 0, {big:true, aspd:5, admg:1, spd:5, dmg:1, w:12, h:12, snd:'wpn_tht'}, true, false, null);
  FS.step(40);
  sndStart = keep;
  r.heard = heard.join(' ');
  r.burstHeard = heard.filter(m=>m==='cap_heavy').length >= 2;
  return r;`);

// ── v253: FS1 missions 7 to 13, and what they brought ────────────────

scenario('FS1 M7 Pandora: eight scans, exactly those eight go up, the trap, the four left', 'm=7', `
  const r = {};
  r.strand = currentEra==='fs1' && missionOrig===7 && player.ship==='fivalyrie';
  FS.step(300);
  const ks = []; for(let i=1;i<=12;i++) ks.push('K'+i);
  // FS1 round 2 (Silvio 17.12.2026): 12 containers, 4 sentry guns
  r.twelveContainers = ks.every(id=>byId(id).length===1 && byId(id)[0].scan);
  r.fourSentries = ['G1','G2','G3','G4'].every(id=>byId(id).length===1);
  r.noTrapYet = !evSeen('AJ1');
  for(const id of ['G1','G2','G3','G4']) FS.killId(id);
  FS.step(20);
  const first = ['K2','K4','K6','K8','K10','K12','K1','K3'];
  for(const id of first){ byId(id)[0].scanned = true; noteScanned(id); FS.step(5); }
  let shocks = 0; const seen = new Set();
  for(let t=0;t<1400;t++){
    player.hp = player.maxHp; update(); if(t%25===0) draw();
    for(const sh of SHOCKS) if(sh.pct===CARGO_SHOCK[2] && !seen.has(sh)){ seen.add(sh); shocks++; }
  }
  r.exactlyTheScannedGoUp = first.every(id=>byId(id).length===0) && shocks===8;
  r.blasts = shocks;
  r.fourRenamed = ['R1','R2','R3','R4'].every(id=>byId(id).length===1);
  r.trapSprung = FS.until(()=>evSeen('AJ1'), 2000, false)>=0;
  for(const id of ['R1','R2','R3','R4']){ byId(id)[0].scanned = true; noteScanned(id); }
  r.success = FS.until(()=>objCard && objCard.tone==='done', 3000, true)>=0;
  r.ends = FS.until(()=>wave>7, 20000, true)>=0;
  return r;`);

scenario('FS1 M8 Shieldbreaker: scan, both run, disable, the Elysium takes her', 'm=8', `
  const r = {};
  r.strand = currentEra==='fs1' && missionOrig===7 && player.ship==='fiapollo';
  r.dAdvancedInBankOne = !!player.pb && player.pb[0].key==='dadv';
  FS.step(300);
  const f1 = byId('A1')[0], f2 = byId('A2')[0];
  r.twoAsmodeus = !!f1 && !!f2 && f1.img==='frasmodeus' && byId('A3').length===0;
  const k1 = byId('K1')[0], k2 = byId('K2')[0];
  r.twoContainersRideOnHer = !!k1 && !!k2 && Math.abs(k1.x-k2.x) > 5 && k1.y < f1.y && k2.y < f1.y;
  r.noMarkBeforeTheScan = missionMark(f1)==='';
  r.otherMarkedDestroy = missionMark(f2)==='DESTROY';
  const x1 = f1.x, x2 = f2.x;
  damageEnemy(f2, 1, f2.x, f2.y, true);
  FS.step(1500);
  // a quarter of her top speed (Silvio 17.12.2026), on for the right edge
  r.oneHitBothRun = f1.x > x1+5 && f2.x > x2+5;
  r.cargoGoesAlong = Math.abs(k1.x - f1.x) < 60;
  k2.scanned = true; noteScanned('K2'); FS.step(30);
  r.markedDisable = missionMark(f1)==='DISABLE';
  FS.killId('E1'); FS.step(20);
  for(const sb of f1.subs) if(sb.id==='engines'||sb.id==='weapons'){ sb.hp = 0; sb.dead = true; }
  FS.step(40);
  const xs = f1.x; FS.step(100);
  r.deadInSpace = Math.abs(f1.x - xs) < 1;
  r.markedProtect = missionMark(f1)==='PROTECT';
  r.theShivansLeaveHerAlone = !f1.prey;   // v587 (Silvio): they go for the Elysium
  r.elysiumComes = FS.until(()=>evSeen('T1'), 600, false)>=0;
  r.swarmsCome = FS.until(()=>evSeen('S1'), 800, false)>=0;
  damageEnemy(f1, 1e6, f1.x, f1.y, true); FS.step(10);
  r.playerCannotDestroyHer = byId('A1').length===1 && !f1.dead && f1.rollT==null;
  f1.hp = f1.maxHp;   // as she was: what follows is not about the player's fire
  r.taken = FS.until(()=>!!EV_TAKEN.A1, 20000, true)>=0;
  r.cargoLeavesWithHer = FS.until(()=>byId('K1').length===0 && byId('K2').length===0, 3000, false)>=0 && !!EV_LEFT.K2;
  r.success = FS.until(()=>objCard && objCard.tone==='done', 400, false)>=0;
  r.ends = FS.until(()=>wave>8, 20000, true)>=0;
  return r;`);

scenario('FS1 M8 Shieldbreaker: dead in space, the Shivans go for the Elysium, not for her', 'm=8', `
  // v587 (Silvio, card 17.12.2026): they used to destroy her as soon as she was
  // disabled - not winnable with the ML-16 against their shields
  const r = {};
  FS.step(300);
  const f1 = byId('A1')[0];
  for(const sb of f1.subs) if(sb.id==='engines'||sb.id==='weapons'){ sb.hp = 0; sb.dead = true; }
  r.shivansCome = FS.until(()=>byId('S1').some(u=>!u.dead && !(u.warp>0)), 2000, false)>=0;
  r.notPrey = !f1.prey && !PREY_ON;
  const s1 = byId('S1').find(u=>!u.dead);
  r.orderIsTheElysium = !!s1 && !!s1.bef && s1.bef.z === 'T1+T2';
  r.ends = FS.until(()=>wave>8, 20000, true)>=0;
  return r;`);

scenario('FS1 M8 Shieldbreaker: the first Elysium lost, a second comes; both lost - failed', 'm=8', `
  const r = {};
  FS.step(300);
  const f1 = byId('A1')[0];
  for(const sb of f1.subs) if(sb.id==='engines'||sb.id==='weapons'){ sb.hp = 0; sb.dead = true; }
  r.firstComes = FS.until(()=>byId('T1').length>0 && !(byId('T1')[0].warp>0), 2000, false)>=0;
  byId('T1')[0].hp = 0;
  r.secondComes = FS.until(()=>byId('T2').length>0 && !(byId('T2')[0].warp>0), 3000, false)>=0;
  r.notFailedYet = !(objCard && objCard.tone==='fail');
  byId('T2')[0].hp = 0;
  r.failed = FS.until(()=>objCard && objCard.tone==='fail', 3000, false)>=0;
  r.ends = FS.until(()=>wave>8, 20000, true)>=0;
  return r;`);

// FS1 round 2 (17.12.2026): no clock any more - fired on, she runs for the
// edge and jumps there; not stopped, the prototypes are gone.
scenario('FS1 M8 Shieldbreaker: fired on and not stopped - she gets away, failed', 'm=8', `
  const r = {};
  FS.step(100);
  const f1 = byId('A1')[0];
  damageEnemy(f1, 1, f1.x, f1.y, true);
  r.away = FS.until(()=>!!EV_LEFT.A1, 30000, false)>=0;
  r.cargoWentAlong = !!EV_LEFT.K1 && !!EV_LEFT.K2;
  r.failed = FS.until(()=>objCard && objCard.tone==='fail', 400, false)>=0;
  r.ends = FS.until(()=>wave>8, 20000, true)>=0;
  return r;`);

scenario('FS1 M9 Hammer: cargo rides on the Thetas, the betrayal, all through', 'm=9', `
  const r = {};
  r.strand = currentEra==='fs1' && missionOrig===8;
  FS.step(300);
  const t1 = byId('T1')[0], k1 = byId('K1')[0];
  r.cargoOnTheirs = !!t1 && !!k1 && k1.side==='ally' && Math.abs(k1.x - t1.x) < 80;
  r.marked = missionMark(t1)==='PROTECT';
  // FS1 round 2 (17.12.2026): one mission again - Omicron warns, Pi and Mu turn
  r.betrayal = FS.until(()=>evSeen('OC'), 30000, true)>=0;
  r.success = FS.until(()=>objCard && objCard.tone==='done', 30000, true)>=0;
  r.nothingLost = protLost===0;
  r.cargoJumpsOut = FS.until(()=>!!EV_LEFT.K1 && !!EV_LEFT.K2 && !!EV_LEFT.K3, 3000, false)>=0;
  r.ends = FS.until(()=>wave>9, 20000, true)>=0;
  return r;`);

scenario('FS1 M9 Hammer: all three containers lost - failed', 'm=9', `
  const r = {};
  FS.step(300);
  for(const id of ['K1','K2','K3']) for(const a of allies) if(a.uid===id) a.hp = 0;
  r.failed = FS.until(()=>objCard && objCard.tone==='fail', 2000, false)>=0;
  r.ends = FS.until(()=>wave>9, 20000, true)>=0;
  return r;`);







// Silvio (v253): a ship the mission wants something done to wears pulsing
// brackets in her own colour; the word shows under them only while she is
// the target or the pointer is on her - as with a subsystem's name.

// Silvio (v253): with a subsystem targeted, a missile's lock is taken on
// that subsystem and the round strikes it, not the middle of the hull.

// v253: the FS1 launch sounds and the corrected ones (Silvio).

// v254: Silvio's findings in M7 to M13 (F45-F51).
scenario('FS1 M07 F45: half the Shivan fighters', 'm=7', `
  const r = {};
  const d = SCRIPT_WAVES[7];
  let n = 0;
  for(const u of d.u) if(u.c==='fi' && u.fac==='shivan') n += (u.size||1)*(u.n||1);
  r.atMostSeven = n <= 7;
  return r;`);
scenario('FS1 M08 F46: fired on, the Asmodeus 2 needs over a minute to the edge', 'm=8', `
  const r = {};
  FS.step(120);
  evFire({w:'fliehen', a:'F1+F2+F3'});
  FS.step(6000);
  r.notGoneIn60s = wave===8 && byId('F1').length===1 && !EV_LEFT.F1;
  r.goneInTheEnd = FS.until(()=>!!EV_LEFT.F1 || wave>8, 6000, true) >= 0;
  return r;`);
scenario('FS1 M09 F47: the convoy flies, the cargo rides at her depth', 'm=9', `
  const r = {};
  FS.step(300);
  const t1 = byId('T1')[0], k1 = byId('K1')[0];
  const x0 = t1.x;
  FS.step(1000);
  r.flies = t1.x > x0 + 20;
  r.facesItsWay = !t1.flip === (spriteFacing(t1.img) === 'right');
  r.cargoWithHer = Math.abs(k1.x - t1.x) < 80;
  r.cargoKnowsHer = typeof f3dCargoHost === 'function' && f3dCargoHost(k1) === t1;
  r.notOutYet = !EV_LEFT.T1;
  return r;`);

// ── v257: F57 - the primary link setting carries over between missions ──
scenario('FS1 v257: linked primaries stay linked into the next mission (F57)', 'm=1', `
  const r = {}, seen = [];
  wave = 0; nextWave(); FS.step(5);
  // Linked the way the player does it: the mode key until 'linked'.
  for(let k=0; k<3 && player.pMode!==2; k++) cyclePrimary(1);
  r.linkedAtStart = player.pMode === 2;
  let prevN = player.pb.length, ok = true;
  for(const m of [2,3,4,5,6,7,8]){
    wave = m-1; nextWave(); FS.step(5);
    seen.push(m + ':' + player.ship + '/' + player.pb.length + '/' + player.pMode);
    // Same number of primary banks (Silvio): the setting must be kept,
    // even when the mission hands over another hull with as many banks.
    if(player.pb.length === prevN && player.pb.length >= 2 && player.pMode !== 2) ok = false;
    prevN = player.pb.length;
  }
  r.modes = seen.join(' ');
  r.keptLinked = ok;
  return r;`);

// ── v257: F58 - the Theta freighters in M9 and M10 twice as fast ───────
// FS1 round 2 (17.12.2026): M9 is rebuilt on the orders model (no crossing
// pace any more); the old M10 still runs the old way.
for(const m of [10]) scenario('FS1 M' + m + ' v257: the Theta freighters move at twice the old pace (F58)', 'm=' + m, `
  const r = {};
  FS.until(()=>byId('T1').length>0 && !(byId('T1')[0].warp>0), 5000, true);
  const t = byId('T1')[0];
  r.pace = t ? +(t.crossing / FIELD_K).toFixed(3) : -1;
  r.doubled = !!t && t.crossing >= 0.08 * FIELD_K - 1e-9;
  return r;`);

// ── v257: FS1 M14 Tombaugh - the Lucifer ambush (Silvio, 22.10.2026) ────


// ── v258: Silvio's findings on Rain on Ribos IV (F59 to F62, F64 to F67, F69, F72) ──

// ── v258: F63/F70 - beam ends and hull effects stay on the hull as the view moves ──

// ── v258: F68 - the vortex disc stands at the depth of the ship going through ──

// ── v259: F74/F75 - allied shots flare the Lucifer's shield; she is on the radar ──

// ── v259: F76 - beams in 3D, tested against the hulls in the shared depth ──
// Box models stand in for the real ones (the cloud has none); the beam is
// read back from the 3D picture: hidden where a hull lies above it, seen
// where it lies above the hull, and between two ships the top one decides.
scenario('v259: 3D beams hidden by hulls above them, seen over hulls below (F76)', '', `
  const r = {};
  r.gl = !!f3dInit();
  if(!r.gl) return r;
  const gl = F3D.gl;
  // a box, 2 long (z, model forward), 0.3 deep (x), 0.2 high (y)
  const box = function(){
    const V = [], N = [], T = [], I = [];
    const hx = 0.15, hy = 0.1, hz = 1.0;
    const faces = [[[1,0,0],[0,0,1],[0,1,0]],[[-1,0,0],[0,0,-1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,-1]],[[0,0,1],[-1,0,0],[0,1,0]],[[0,0,-1],[1,0,0],[0,1,0]]];
    for(const f of faces){
      const n = f[0], u = f[1], v = f[2], b0 = V.length/3;
      for(const [a, c] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const x = n[0]*hx + u[0]*a*hx + v[0]*c*hx, y = n[1]*hy + u[1]*a*hy + v[1]*c*hy, z = n[2]*hz + u[2]*a*hz + v[2]*c*hz;
        V.push(Math.round(Math.max(-1,Math.min(1,(n[0]?n[0]*hx:(u[0]*a+v[0]*c)*hx)))*32767), Math.round(Math.max(-1,Math.min(1,(n[1]?n[1]*hy:(u[1]*a+v[1]*c)*hy)))*32767), Math.round(Math.max(-1,Math.min(1,(n[2]?n[2]*hz:(u[2]*a+v[2]*c)*hz)))*32767));
        N.push(n[0]*127, n[1]*127, n[2]*127, 0); T.push(0,0);
      }
      // both windings: the test does not depend on which side faces out
      I.push(b0, b0+1, b0+2, b0, b0+2, b0+3, b0, b0+2, b0+1, b0, b0+3, b0+2);
    }
    const pos = new Int16Array(V), nrm = new Int8Array(N), uv = new Uint16Array(T), idx = new Uint16Array(I);
    const mk = function(tg, a){ const bf = gl.createBuffer(); gl.bindBuffer(tg, bf); gl.bufferData(tg, a, gl.STATIC_DRAW); return bf; };
    return {state:'ready', tex:{}, head:{size:[0.3,0.2,2], ext:1, nodes:null},
      parts:[{kind:'flat', tex:'', n:idx.length, big:false, node:0, pos:mk(gl.ARRAY_BUFFER,pos), nrm:mk(gl.ARRAY_BUFFER,nrm), uv:mk(gl.ARRAY_BUFFER,uv), idx:mk(gl.ELEMENT_ARRAY_BUFFER,idx)}],
      cpu:[{pos:pos, idx:idx}]};
  };
  const L = box();
  const mkShip = function(x, y, w){ return {img:'deorionright', x:x, y:y, sc:w/(IMGS.deorionright?IMGS.deorionright.width:100), flip:false, ang:0, type:'destroyer', faction:'terran'}; };
  CAM.x = MW/2; CAM.y = (HUD_H+MH)/2; CAM.z = CAM_BASE_Z;
  const X = mkShip(MW/2 - 300, CAM.y, 1000), Y = mkShip(MW/2 + 100, CAM.y + 60, 1000);
  const cam = f3dVP();
  const px = function(P){
    const m = cam.vp, c = [0,0,0,0];
    for(let i=0;i<4;i++) c[i] = m[i]*P[0] + m[4+i]*P[1] + m[8+i]*P[2] + m[12+i];
    return [Math.round((c[0]/c[3]*0.5+0.5)*F3D.can.width), Math.round((c[1]/c[3]*0.5+0.5)*F3D.can.height)];
  };
  const read = function(P){ const q = px(P), o = new Uint8Array(4); gl.readPixels(q[0], q[1], 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, o); return Array.from(o); };
  // one beam along y=CAM.y, at depth z, across both boxes
  // a point counts as lit by the beam when it is clearly brighter than the
  // same picture without it
  const pts = function(z){ return {open:[MW/2 - 950, -(CAM.y+30), z], onX:[MW/2 - 650, -(CAM.y+30), z], onY:[MW/2 + 450, -(CAM.y+30), z]}; };
  const shot = function(z, withBeam){
    const e = {faction:'shivan', beams:[]}, b = {large:true, state:'firing', anc:{o:X}};
    window.f3dBeam3D = function(){ return true; };
    window.f3dBeamEnds = function(){ return {S:[MW/2 - 1600, -(CAM.y+30), z], T:[MW/2 + 1400, -(CAM.y+30), z]}; };
    F3D_BEAMS.length = 0; if(withBeam) F3D_BEAMS.push({e:e, b:b}); F3D_BEAM_BG = false;
    f3dRender([{e:X, L:L, x:X.x, y:X.y, a:1, clip:null}, {e:Y, L:L, x:Y.x, y:Y.y, a:1, clip:null}], false, true);
    const P = pts(z), o = {};
    for(const k in P){ const c = read(P[k]); o[k] = c[0] + c[1] + c[2]; }
    return o;
  };
  const run = function(z){
    const a = shot(z, false), b = shot(z, true), o = {};
    for(const k in a) o[k] = (b[k] - a[k]) > 60;
    o.raw = JSON.stringify([a, b]);
    return o;
  };
  const deep = run(-0.9*1000*0.15);       // well inside the hulls: under their top
  const high = run(40);                   // above the plane: over every hull
  r.deepRaw = deep.raw; r.highRaw = high.raw; delete deep.raw; delete high.raw;
  r.deep = JSON.stringify(deep); r.high = JSON.stringify(high);
  r.err = String(F3D.err||'');
  // the third ship: X lies 300 deeper than Y. A beam between their tops
  // is seen over X alone and hidden where Y lies over X - Y is on top there.
  {
    const MX = f3dMat(X, X.x, X.y, L); MX[14] -= 300;
    const z = -120;
    const P = {xOnly:[MW/2 - 650, -(CAM.y+30), z], both:[MW/2 - 200, -(CAM.y+30), z]};
    const one = function(withBeam){
      window.f3dBeamEnds = function(){ return {S:[MW/2 - 1600, -(CAM.y+30), z], T:[MW/2 + 1400, -(CAM.y+30), z]}; };
      F3D_BEAMS.length = 0; if(withBeam) F3D_BEAMS.push({e:{faction:'shivan'}, b:{large:true, state:'firing', anc:{o:X}}}); F3D_BEAM_BG = false;
      f3dRender([{e:X, L:L, x:X.x, y:X.y, a:1, clip:null, M:MX}, {e:Y, L:L, x:Y.x, y:Y.y, a:1, clip:null}], false, true);
      const o = {}; for(const k in P){ const c = read(P[k]); o[k] = c[0]+c[1]+c[2]; } return o;
    };
    const a = one(false), b = one(true);
    r.third = JSON.stringify([a, b]);
    r.seenOverDeeperShip = (b.xOnly - a.xOnly) > 60;
    r.hiddenWhereUpperShipLies = (b.both - a.both) <= 20;
  }
  // where a beam from the left towards her middle meets her: on her surface
  {
    const M = f3dMat(X, X.x, X.y, L), mid = [X.x, -X.y, M[14]];
    const loc = f3dRayHitLocal(L, M, [X.x - 2000, -X.y, 0], mid);
    r.surf = loc ? loc.map(v=>v.toFixed(3)).join(',') : 'none';
    r.onSurface = !!loc && Math.abs(Math.max(Math.abs(loc[0])/0.15, Math.abs(loc[1])/0.1, Math.abs(loc[2])/1.0) - 1) < 0.01;
    r.stencil = !!F3D.stencil;
  }
  r.openSpaceShown = deep.open && high.open;
  r.hiddenUnderHull = !deep.onX && !deep.onY;
  r.shownOverHull = high.onX && high.onY;
  return r;`, true);


// ── v260: F78 beam exit, F77 smoke on the surface, F76 step 3 rounds from the turret ──

// ── v261: F79/F80/F81 - entry and exit in 3D, hidden by hulls in front; the beam is straight ──
scenario('v261: beam entry hidden by a hull in front, exit spray beyond her, beam straight (F79, F80, F81)', '', `
  const r = {};
  r.gl = !!f3dInit();
  if(!r.gl) return r;
  const gl = F3D.gl;
  const mkL = function(){
    const V = [], I = [], hx = 0.15, hy = 0.1, hz = 1.0;
    for(const sx of [-1,1]) for(const sy of [-1,1]) for(const sz of [-1,1]) V.push(Math.round(sx*hx*32767), Math.round(sy*hy*32767), Math.round(sz*hz*32767));
    const F = [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
    for(const f of F) I.push(f[0],f[1],f[2], f[0],f[2],f[3], f[0],f[2],f[1], f[0],f[3],f[2]);
    const pos = new Int16Array(V), idx = new Uint16Array(I), nrm = new Int8Array(32), uv = new Uint16Array(16);
    const mk = function(tg, a){ const bf = gl.createBuffer(); gl.bindBuffer(tg, bf); gl.bufferData(tg, a, gl.STATIC_DRAW); return bf; };
    return {state:'ready', tex:{}, head:{size:[0.3,0.2,2], ext:1, nodes:null},
      parts:[{kind:'flat', tex:'', n:idx.length, big:false, node:0, pos:mk(gl.ARRAY_BUFFER,pos), nrm:mk(gl.ARRAY_BUFFER,nrm), uv:mk(gl.ARRAY_BUFFER,uv), idx:mk(gl.ELEMENT_ARRAY_BUFFER,idx)}],
      cpu:[{pos:pos, idx:idx}]};
  };
  const L = mkL();
  const mkShip = function(x, y, w){ return {img:'deorionright', x:x, y:y, sc:w/(IMGS.deorionright?IMGS.deorionright.width:100), flip:false, ang:0, type:'destroyer', faction:'terran'}; };
  CAM.x = MW/2; CAM.y = (HUD_H+MH)/2; CAM.z = CAM_BASE_Z;
  const X = mkShip(MW/2 - 300, CAM.y, 1000), Y = mkShip(MW/2 + 100, CAM.y + 60, 1000);
  const cam = f3dVP();
  const px = function(P){
    const m = cam.vp, c = [0,0,0,0];
    for(let i=0;i<4;i++) c[i] = m[i]*P[0] + m[4+i]*P[1] + m[8+i]*P[2] + m[12+i];
    return [Math.round((c[0]/c[3]*0.5+0.5)*F3D.can.width), Math.round((c[1]/c[3]*0.5+0.5)*F3D.can.height)];
  };
  const lum = function(P){ const q = px(P), o = new Uint8Array(4); gl.readPixels(q[0], q[1], 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, o); return o[0]+o[1]+o[2]; };
  const sink = -1000*0.15;            // a box's middle (half its thickness down)
  // a beam whose entry is at T, leaving at Xp along d; no band (S = T), so
  // only the entry and exit are drawn
  const shot = function(T, Xp, d, withBeam, P){
    window.f3dBeam3D = function(){ return true; };
    window.f3dBeamEnds = function(){ return {S:T, T:T, X:Xp, F:Xp, d:d, hasExit:true}; };
    F3D_BEAMS.length = 0; if(withBeam) F3D_BEAMS.push({e:{faction:'shivan'}, b:{large:true, state:'firing', anc:{o:X}, _fxSeed:1}}); F3D_BEAM_BG = false;
    f3dRender([{e:X, L:L, x:X.x, y:X.y, a:1, clip:null}, {e:Y, L:L, x:Y.x, y:Y.y, a:1, clip:null}], false, true);
    return lum(P);
  };
  const lit = function(T, Xp, d, P){ return shot(T, Xp, d, true, P) - shot(T, Xp, d, false, P); };
  const yy = -(CAM.y + 30);
  // entry on the open top of X: seen
  const T1 = [MW/2 - 650, yy, 0];
  r.entryOpen = lit(T1, T1, [1,0,0], T1);
  // entry on X where Y lies over it: hidden
  const T2 = [MW/2 - 200, yy, 0];
  r.entryUnderOther = lit(T2, T2, [1,0,0], T2);
  // entry inside X, under her own top surface (an edge of her own in front): hidden
  const T3 = [MW/2 - 650, yy, sink*1.6];
  r.entryUnderOwn = lit(T3, T3, [1,0,0], T3);
  r.entrySeen = r.entryOpen > 60;
  r.entryHiddenByOther = r.entryUnderOther <= 20;
  r.entryHiddenByOwn = r.entryUnderOwn <= 20;
  // the exit: out of X's far end, on beyond her, at her middle depth
  const Xe = [X.x - 500, -(CAM.y - 30), sink], dl = [-1, 0, 0];
  const len = BEAM_EXIT_LEN.large*7.5*fxG()/(f3dEyeD()/(f3dEyeD() - sink));
  const Pj = [Xe[0] - len*0.35, Xe[1], Xe[2]];
  r.exitSprayBeyond = lit(Xe, Xe, dl, Pj);
  r.exitSpraySeen = r.exitSprayBeyond > 60;
  r.exitLen = Math.round(len);
  return r;`, true);


// ── v262: FS1 M15 The Aftermath, and pickups on the radar ──


// ── v263: F82 - the Pinnacle's rounds fly straight from the turret seen ──

// ── v263: FS1 M16 The Big Bang ──



// ── v263: F83 - the answer to a call comes from the mission's foe ──

// ── v264: F84 lock in the visible field, F85 loadouts grow, F86 Asimov hunted ──




// F89 (v268): escape pods fly into the Galatea's hangar (test mission 90).
scenario('Escape pods: all four fly into the Galatea and the mission ends', 'm=90', `
  const r = {};
  r.podsLaunched = FS.until(()=>allies.some(a=>a.landOn), 1500, false) >= 0 && allies.some(a=>a.landOn);
  // v269: each pod flies one of the Galatea's own bay paths, and they share them out
  const used = {};
  // v270: on the path in the Galatea's depth, and not shrunk at the bay
  let inDepth = false, sc0 = {}, shrunk = false;
  FS.until(()=>{ for(const a of allies) if(a.landOn){
                   if(sc0[a.uid] == null) sc0[a.uid] = a.sc;
                   if(a.sc < sc0[a.uid]*0.9) shrunk = true;
                   if(a.podHost && a.podHost.uid === 'GA' && a.podD < 1) inDepth = true; }
                 for(const a of allies) if(a.landOn && a.bayIx != null) used[a.uid] = a.bayIx;
                 return ['H1','H2','H3','H4'].every(id=>EV_LEFT[id]); }, 4000, false, false, 20);
  r.followedBayPaths = Object.keys(used).length === 4 && new Set(Object.values(used)).size >= 2;
  r.allAboard = ['H1','H2','H3','H4'].every(id=>EV_LEFT[id]);
  r.flewInHerDepth = inDepth;
  r.notShrunkAtBay = !shrunk;
  r.countedRescued = protSaved === 4;
  r.noPodLeft = !allies.some(a=>a.landOn);
  return r;`);

// F89 step 1 / F90 (v271, Silvio 23.10.2026): the target's subsystems show
// as icons in the bar's target view (red and struck through when destroyed),
// the row of symbols over the ship on the field is gone, and with a
// subsystem chosen the lock ring sits on the subsystem, not on the hull.
scenario('F89 subsystem icons in the bar, F90 lock ring on the subsystem', 'm=29', `
  const r = {};
  FS.step(30);
  let e = null;
  FS.until(()=>{ e = enemies.find(x=>!x.dead && !(x.warp>0) && !x.scenery && x.subs && x.subs.length >= 3 && x.kind !== 'bomb'); return !!e; }, 3000, true);
  r.foundShip = !!e;
  if(!e) return r;
  TGT.e = e; TGT.sub = null;
  window._barSubIcons = undefined;
  drawHUD();
  const ic = window._barSubIcons || [];
  r.iconPerSubsystem = ic.length === e.subs.length;
  r.iconsColouredLikeHull = ic.every(i => !i.dead && i.col === hullCol(Math.max(0, e.subs.find(s=>s.id===i.id).hp/e.subs.find(s=>s.id===i.id).maxHp)));
  const victim = e.subs[0]; const keepHp = victim.hp;
  victim.dead = true; victim.hp = 0;
  drawHUD();
  const vi = (window._barSubIcons || []).find(i => i.id === victim.id);
  r.destroyedIsRedAndStruck = !!vi && vi.dead && vi.col === '#ff4a33';
  victim.dead = false; victim.hp = keepHp;
  // the icons sit in the right margin of the target view, not in the radar
  {
    const sx = window._rearmBtnRect.x + window._rearmBtnRect.w + 10, sw = window._muteRect.x - 6 - sx, sh = HUD_H - 10;
    const rw = Math.round(sh*(WX1 - WX0)/Math.max(1, WY1 - WY0)), radarRight = sx + (sw + rw)/2;
    r.iconsRightOfTheRadar = ic.length > 0 && ic.every(i => i.x - i.sz/2 >= radarRight && i.x + i.sz/2 <= sx + sw);
  }
  r.noSymbolRowOnTheField = typeof drawSubGlyph === 'undefined';

  // F90: a lock with a subsystem chosen
  let far = null, fd = -1;
  for(const s of e.subs){ const p = tgtSubPos(e, s); const d = Math.hypot(p.x - e.x, p.y - e.y); if(d > fd){ fd = d; far = s; } }
  TGT.sub = far;
  player.x = e.x - 200; player.y = e.y + 150;
  FS.step(5); TGT.e = e; TGT.sub = far;
  const keepSel = selSecBank, keepDef = secDefP;
  selSecBank = function(){ return {key:'f90test', ammo:5}; };
  secDefP = function(){ return {key:'f90test', homing:'aspect', lockT:1}; };
  TGT.lock = 1;
  const arcs = [], ao = ctx.arc;
  ctx.arc = function(x, y, rr){ if(Math.abs(rr - LOCK_RING_R) < 0.01) arcs.push([x, y]); return ao.apply(ctx, arguments); };
  try{ drawTargetMarks(); } finally { ctx.arc = ao; selSecBank = keepSel; secDefP = keepDef; }
  const sp = tgtSubPos(e, far);
  r.ringDrawn = arcs.length > 0;
  r.ringOnTheSubsystem = arcs.length > 0 && Math.hypot(arcs[0][0] - w2sX(sp.x), arcs[0][1] - w2sY(sp.y)) < 2;
  r.subsystemOffCentrePx = Math.round(fd*CAM.z);
  return r;`);

// F89 step 2 (v273, Silvio 23.10.2026): the inner brackets say the side on
// every ship (red enemy, green ours, capital ships too, never scenery); the
// outer frame the job (blue protect, red destroy, yellow disable); every
// escape pod is one to protect; M1-M17 carry their frames.
scenario('F89 brackets: the side on every ship, the job on the frame', 'm=29', `
  const r = {};
  FS.step(60);
  const mk = (type, side, img) => ({type: type, side: side, faction: 'ntf', img: img,
                         x: player.x + 200, y: player.y, hp: 100, maxHp: 100,
                         dead: false, warp: 0, warpOut: 0, sc: 1});
  const seen = [];
  const fb = fsBrackets;
  fsBrackets = function(x1, y1, x2, y2, col){ seen.push(col); };
  const col = (e) => { seen.length = 0; try{ drawHostileMark(e); }catch(err){ seen.push('ERR ' + err.message); } return seen[0]; };
  r.enemyCruiserRed = col(mk('cruiser', 'enemy', 'crleviathan')) === OFF_COL.enemy;
  r.alliedDestroyerGreen = col(mk('destroyer', 'ally', 'deorionright')) === OFF_COL.friend;
  r.alliedFighterGreen = col(mk('fighter', 'ally', 'fiapollo')) === OFF_COL.friend;
  const sc = mk('cruiser', 'enemy', 'crleviathan'); sc.scenery = true;
  r.sceneryNone = col(sc) === undefined;
  r.rockNone = col(mk('asteroid', 'enemy', 'crleviathan')) === undefined;
  fsBrackets = fb;
  // the frame in the colour of the job
  const strokes = [];
  const frameCol = (e, word) => {
    EV_MARK[e.uid] = word; strokes.length = 0;
    const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'strokeStyle');
    Object.defineProperty(ctx, 'strokeStyle', {configurable: true, set(v){ strokes.push(v); d.set.call(this, v); }, get(){ return d.get.call(this); }});
    try{ drawMissionMark(e); } finally { delete ctx.strokeStyle; delete EV_MARK[e.uid]; }
    return strokes[0];
  };
  const en = mk('cruiser', 'enemy', 'crleviathan'); en.uid = 'ZZ1';
  const al = mk('transport', 'ally', 'trelysium'); al.uid = 'ZZ2';
  r.protectBlue = frameCol(al, 'protect') === MARK_COL.PROTECT && MARK_COL.PROTECT === '#3aa0ff';
  r.destroyRed = frameCol(en, 'destroy') === MARK_COL.DESTROY;
  r.disableYellow = frameCol(en, 'disable') === MARK_COL.DISABLE;
  r.protectOnAnEnemyStillBlue = frameCol(en, 'protect') === MARK_COL.PROTECT;
  // every escape pod is one to protect, mark or no mark
  r.podIsProtected = missionMark(mk('pod', 'ally', 'ephermes')) === 'PROTECT' && missionMark(mk('pod', 'ally', 'epra')) === 'PROTECT';
  r.fighterIsNot = missionMark(mk('fighter', 'ally', 'fiapollo')) === '';
  // the frames of M1-M17 (Silvio: M7 needs none, the scan ring speaks)
  const want = {1:{A1:'protect'}, 3:{F1:'destroy',F2:'destroy',T1:'protect'}, 4:{O1:'disable',T1:'protect',T2:'protect'},
                5:{P1:'protect'}, 6:{G1:'protect'}, 9:{K1:'protect',K2:'protect',K3:'protect'},
                10:{K1:'protect',K2:'protect',K3:'protect'}, 11:{D1:'destroy'}, 16:{AS:'protect'}, 17:{GA:'protect'}};
  const miss = [];
  for(const m in want) for(const id in want[m]){
    const u = SCRIPT_WAVES[m].u.filter(q=>q.id===id);
    if(!u.length || !u.every(q=>q.mark===want[m][id])) miss.push(m + ':' + id);
  }
  r.framesOfM1toM17 = miss.length === 0 || miss.join(' ');
  r.m4OmegaFrameGoesOutWhenDisabled = SCRIPT_WAVES[4].ev.some(e=>e.t==='subsystem' && e.a==='O1' && e.w==='markieren' && e.a2==='O1:');
  return r;`);

// F89 step 2: boarding - while the Comet lies alongside the Omega, the four
// corners of the Omega's brackets turn green one after another.
scenario('F89 boarding: the corners of the prize turn green one by one (M4)', 'm=4', `
  const r = {};
  FS.step(300);
  const o = byId('O1')[0];
  for(const e of enemies) if(/^(E1|E2|B1)$/.test(e.uid||'')) e.hp = 0;
  damageEnemy(o, 1, o.x, o.y, true);
  FS.step(20);
  for(const sb of o.subs) if(sb.id==='engines'||sb.id==='weapons'){ sb.hp = 0; sb.dead = true; }
  r.cometArrives = FS.until(()=>evSeen('T1'), 800, false) >= 0;
  r.frameOutOnceDisabled = FS.until(()=>!EV_MARK.O1, 200, false) >= 0;
  const t = () => byId('T1')[0];
  r.holdStarts = FS.until(()=>t() && t().holdT != null, 20000, true, false, 20) >= 0;
  const green = () => { const st = bracketState(o); return st ? st.cc.filter(c=>c===BRK_BOARD_COL).length : 0; };
  const seen = [];
  for(let i = 0; i < 4000 && t() && t().holdT > 0; i++){ FS.killSmall(); FS.step(1); const g = green(); if(seen[seen.length-1] !== g) seen.push(g); }
  r.greenCorners = seen.join(',');
  r.oneAfterAnother = seen.length >= 4 && seen.every((g, i)=>!i || g === seen[i-1] + 1);
  r.allFourAtTheEnd = seen[seen.length-1] === 4;
  r.taken = FS.until(()=>!!EV_TAKEN.O1, 400, true) >= 0;
  return r;`);

// F237: a transport of ours takes the scientists off the Asimov and jumps out;
// the Asimov's corners never turn red, neither while she holds nor after.
scenario('F237 M14: the Asimov gets no red frame from our own transport', 'm=14', `
  const r = {};
  const as = () => byId('AS')[0], t1 = () => byId('T1')[0];
  const keep = () => { for(const a of [as(), byId('RV')[0], t1(), player]) if(a){ a.hp = a.maxHp || a.hp; } };
  FS.step(300);
  let docked = false, gone = false, red = 0, green = 0, after = 0;
  for(let k = 0; k < 20000 && after < 300; k += 5){
    if(!gone) FS.killSmall();
    keep(); FS.step(5);
    const o = as(); if(!o) break;
    if(o._boardBy) docked = true;
    if(docked && !t1()){ gone = true; after += 5; }
    const st = bracketState(o);
    if(st){ if(st.kind === 'lost') red++; if(st.kind === 'board') green++; }
  }
  r.docked = docked; r.transportGone = gone;
  r.greenWhileDocked = green > 0;
  r.neverRed = red === 0;
  return r;`);

// F89 step 2: flight and a clock on a ship - the corners turn grey one
// after another and the brackets pulse, faster the less time is left.
scenario('F89 flight: grey corners and a pulse that quickens', 'm=29', `
  const r = {};
  FS.step(60);
  let e = null;
  FS.until(()=>{ e = enemies.find(x=>!x.dead && !(x.warp>0) && !x.scenery && x.subs && (x.type==='cruiser'||x.type==='corvette')); return !!e; }, 3000, true);
  r.foundShip = !!e;
  if(!e) return r;
  e.noFlee = true; e.fleeT = 400;
  const grey = () => { const st = bracketState(e); return st ? st.cc.filter(c=>c===BRK_CLOCK_COL).length : -1; };
  const beat = () => { const a = []; for(let i = 0; i < 200; i++){ const st = bracketState(e); a.push(st.pulse); } let n = 0;
                       for(let i = 2; i < a.length; i++) if(a[i-1] > a[i-2] && a[i-1] > a[i]) n++; return n; };
  FS.step(2);
  r.atTheStartNoGrey = grey() === 0;
  const slow = beat();
  FS.step(210);
  r.halfWayTwoGrey = grey() === 2;
  FS.step(120);
  r.nearTheEndThree = grey() === 3;
  const fast = beat();
  r.pulseQuickens = fast > slow;
  r.beats = slow + ' -> ' + fast;
  r.jumpingAllFour = FS.until(()=>e.warpOut > 0, 400, false) >= 0 && grey() === 4;
  return r;`);

// F89 step 2: a runner on her way to the jump at the edge counts down too.
scenario('F89 flight: a runner greys towards her jump (M8)', 'm=8', `
  const r = {};
  FS.step(120);
  evFire({w:'fliehen', a:'F1+F2+F3'});
  const f = byId('F1')[0];
  r.moving = FS.until(()=>f.escF != null, 2000, false) >= 0;
  const grey = () => { const st = bracketState(f); return st ? st.cc.filter(c=>c===BRK_CLOCK_COL).length : -1; };
  r.earlyNoGrey = grey() === 0;
  const img = IMGS[f.img], ew = img ? img.width*f.sc : 120;
  const jx = MW - TRANS_EDGE_PAD - ew*0.5;
  f.x = f.escX0 + (jx - f.escX0)*0.6;
  FS.step(1);
  r.past60PercentTwoGrey = grey() === 2;
  // a mission clock hung on a ship ('secs|label|ID'): the Lucifer in the
  // FS1 finale will wear one
  const k1 = byId('K1')[0] || enemies.find(x=>x.uid && x!==f && !x.dead && !(x.warp>0) && x.type!=='fighter' && x.type!=='bomber');
  r.clockShip = !!k1 && (k1.uid + ' ' + k1.type);
  if(k1){
    const g2 = () => { const st = bracketState(k1); return st ? st.cc.filter(c=>c===BRK_CLOCK_COL).length : -1; };
    r.clockStartsClear = g2() <= 0;
    evFire({w:'timer', wa:'4|TEST|' + k1.uid});
    FS.step(Math.round(4*TICK_HZ*0.55));
    r.clockHalfWayTwoGrey = g2() === 2;
  }
  return r;`);

// F89 step 3 (v274, Silvio 23.10.2026): no texts in the fight; the pause
// screen holds the objectives with their state, a mission clock, a running
// clock and a short log.
scenario('F89 pause screen: objectives, state, clock, log (M3)', 'm=3', `
  const r = {};
  FS.step(30); draw();
  r.firstObjectiveOpen = MLOG.objs.length === 1 && MLOG.objs[0].st === 'open' && /INTERCEPT THE BAST/.test(MLOG.objs[0].txt);
  const t0 = MLOG.t; FS.step(100);
  r.clockRuns = MLOG.t >= t0 + 100;
  userPaused = true; syncPause();
  const t1 = MLOG.t; for(let i = 0; i < 20; i++){ if(!paused) update(); draw(); }
  r.clockStopsInPause = MLOG.t === t1;
  userPaused = false; syncPause();
  FS.until(()=>byId('F1').some(e=>!(e.warp>0)) && byId('F2').some(e=>!(e.warp>0)), 2000, true);
  for(const id of ['F1','F2']) for(const e of byId(id)) e.hp = 0;
  FS.until(()=>MLOG.objs.length >= 2, 1500, false, false, 5); draw();
  r.firstComplete = MLOG.objs[0] && MLOG.objs[0].st === 'done';
  r.nextOpen = MLOG.objs[1] && MLOG.objs[1].st === 'open' && /VASUDAN FIGHTERS/.test(MLOG.objs[1].txt);
  r.resultInTheLog = MLOG.log.some(l=>l.txt === 'BOTH FREIGHTERS STOPPED' && l.tone === 'good');
  // a clock started by the mission shows in the list
  evFire({w:'timer', wa:'30|TEST CLOCK'});
  const texts = []; const of = ctx.fillText;
  ctx.fillText = function(t){ texts.push(String(t)); return of.apply(this, arguments); };
  userPaused = true; syncPause();
  try{ draw(); } finally { ctx.fillText = of; }
  userPaused = false; syncPause();
  r.listShown = texts.includes('OBJECTIVES') && texts.includes('COMPLETE') && texts.includes('OPEN') && texts.includes('LOG');
  r.missionClockShown = texts.includes('MISSION TIME');
  r.runningClockShown = texts.includes('TEST CLOCK') && texts.some(t=>/^0:[23][0-9]$/.test(t));
  r.panelOnTheScreen = !!window._pausePanelRect && window._pausePanelRect.y >= HUD_H && window._pausePanelRect.y + window._pausePanelRect.h <= H;
  return r;`);

scenario('F89 pause screen: a partial success (M5)', 'm=5', `
  const r = {};
  FS.step(30); draw();
  evFire({w:'zielteil', wa:'The Plato is lost - her crew got away'}); draw();
  r.partial = MLOG.objs.length >= 1 && MLOG.objs[MLOG.objs.length-1].st === 'part';
  r.inTheLog = MLOG.log.some(l=>/HER CREW GOT AWAY/.test(l.txt) && l.tone === 'part');
  return r;`);

// F89 step 3: at the target no distance, no subsystem name, no LOCKED; the
// bar marks the targeted subsystem with a bracket.

// ── v276: M18 Where Eagles Dare (FS1 original 14) ──
scenario('FS1 M18 v276 Where Eagles Dare: Gemini docked then stopped, the race, Kappa away, end', 'm=16', `
  const r = {};
  const W = SCRIPT_WAVES[18] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  r.name = W.name;
  FS.step(50);
  r.pairsSideBySide = byId('GT1').concat(byId('GT2')).length===2 && byId('F1').length===1;
  r.sentries = byId('G1').length===3;
  r.containers = byId('K').length===6;
  FS.until(()=>{ player.invT = 999; return fc > 1200; }, 1500, false);
  // v323: they have run well right of where the mission puts them -
  // a fixed number here was from before the one field (F119, v320).
  const _gx = (SCRIPT_WAVES[18].u.filter(function(u){ return u.id==='F1'; })[0].x + 20)*FIELD_K;
  r.geminiRun = byId('F1').concat(byId('F2'), byId('GT1').concat(byId('GT2'))).every(function(t){ return t.x > _gx; });
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); FS.killId('GT1'); FS.killId('GT2'); return fired('The Gemini are through'); }, 1500, false);
  r.geminiStopped = fired('The Gemini are through');
  FS.until(()=>{ player.invT = 999; FS.killId('E1'); FS.killId('E2'); return evSeen('KA1') && evSeen('TA1'); }, 4000, false);
  r.raceOn = evSeen('KA1') && evSeen('TA1') && evSeen('E3');
  FS.until(()=>{ player.invT = 999; FS.killId('TA1'); FS.killId('TA2'); FS.killId('TA3'); FS.killId('E3'); FS.killId('E1'); FS.killId('E2'); FS.killId('G1');
                 return fired('The Kappa freighters are through'); }, 12000, false);
  r.kappaAway = fired('The Kappa freighters are through');
  FS.until(()=>{ player.invT = 999; FS.killId('E3'); FS.killId('G1'); return waveOver || wave>16; }, 8000, false);
  r.ends = waveOver || wave>16;
  return r;`);

scenario('FS1 M18 v276 Where Eagles Dare: the Gemini get away, the Kappa lost, end', 'm=16', `
  const r = {};
  const W = SCRIPT_WAVES[18] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  const keep = function(){ for(const id of ['F1','F2','GT1','GT2']) for(const g of byId(id)) g.hp = g.maxHp; };
  FS.until(()=>{ player.invT = 999; keep(); return evSeen('KA1'); }, 12000, false);
  r.geminiEscaped = fired('A Gemini freighter got away');
  // F149 round 4: the order is judged by its own tally now, so it closes
  // either way - what tells the two apart is its result, not that it fired.
  const objSt = function(k){ const o = MLOG.objs.filter(function(x){ return String(x.kurz||'').toUpperCase()===k; }).pop(); return o ? o.st : ''; };
  r.notAllStopped = objSt('GEMINI') !== 'done';
  FS.until(()=>{ player.invT = 999; return byId('KA1').concat(byId('KA2'),byId('KA3')).length===3 && byId('KA1').concat(byId('KA2'),byId('KA3')).every(function(k){ return !(k.warp>0); }); }, 2000, false);
  for(const k of byId('KA1').concat(byId('KA2'),byId('KA3'))){ k.hp = 0; damageEnemy(k, 99999, k.x, k.y, false, 'bolt'); }
  FS.until(()=>fired('The Kappa freighters are through'), 600, false);
  r.noneLeftEmpty = !(EV_EMPTY.KA1||EV_EMPTY.KA2||EV_EMPTY.KA3);
  r.kappaLost = objSt('KAPPA FREIGHTERS') === 'fail';
  FS.until(()=>{ player.invT = 999; FS.killId('TA1'); FS.killId('TA2'); FS.killId('TA3'); FS.killId('E1'); FS.killId('E2'); FS.killId('E3'); FS.killId('G1'); return waveOver || wave>16; }, 8000, false);
  r.ends = waveOver || wave>16;
  return r;`);

// ── v276: F92 - a small craft's vortex is never under a capital hull ──
// F106 (v290): a capital-sized ship whose vortex shows starts a batch of
// her own, after the larger hulls - M15: Sigma's vortex at the Pinnacle's
// stern was drawn before the batch, under the Pinnacle.
// F104 (v291): a ship's box is worked out once and reused while she stays
// put - and follows her as soon as she moves or turns.
scenario('v291 F104: the hit box is reused, and follows the ship', 'm=6', `
  const r = {};
  FS.step(60);
  const e = enemies.concat(allies).find(function(o){ return o.type !== 'asteroid' && IMGS[o.img]; });
  r.ship = !!e;
  if(!e) return r;
  const b1 = eBox(e), b2 = eBox(e);
  r.reused = b1 === b2;
  const x0 = b1[0];
  e.x += 50;
  r.followsMove = Math.abs(eBox(e)[0] - x0 - 50*((e._hv && e._hv.k) || 1)) < 0.01;
  e.x -= 50;
  const w0 = eBox(e)[2]; e.ang = (e.ang || 0) + 0.5;
  r.followsTurn = eBox(e)[2] !== w0;
  e.ang -= 0.5;
  return r;`);
// F107 (v292): cargo an enemy freighter came for and never took is no loss
// of ours (M3: the Bast and the Ma'at shot before they loaded).
scenario('v292 F107: enemy cargo left behind is not a failed objective', 'm=3', `
  const r = {};
  FS.until(()=>byId('F1').length>0 && byId('F2').length>0 && !(byId('F1')[0].warp>0) && !(byId('F2')[0].warp>0), 600, false);
  const p0 = protLost;
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); return byId('F1').length===0 && byId('F2').length===0; }, 600, false);
  FS.until(()=>{ player.invT = 999; return MLOG.log.some(function(l){ return /CARGO LEFT BEHIND/.test(l.txt); }); }, 2000, false);
  r.log = MLOG.log.map(function(l){ return l.txt + ':' + l.tone; }).join(' | ');
  const lines = MLOG.log.filter(function(l){ return /CARGO LEFT BEHIND/.test(l.txt); });
  r.leftBehindSeen = lines.length > 0;
  r.notBad = lines.every(function(l){ return l.tone !== 'bad'; });
  r.noLossCounted = protLost === p0;
  return r;`);
// F112 (v293): objective and bonus as two rows (M6), the bonus failed on
// its own when the Galatea drops below half hull.
scenario('v293 F112: bonus is a row of its own', 'm=6', `
  const r = {};
  FS.step(120);
  r.rows = JSON.stringify(MLOG.objs.map(function(o){ return o.txt + ':' + o.st; }));
  r.twoRows = MLOG.objs.length === 2 && MLOG.objs[0].txt === 'PROTECT THE GALATEA' && /^BONUS: /.test(MLOG.objs[1].txt);
  const G = byId('G1')[0];
  if(G) G.hp = G.maxHp*0.4;
  FS.step(30);
  r.bonusFailed = MLOG.objs.length === 2 && MLOG.objs[1].st === 'fail' && MLOG.objs[0].st === 'open';
  return r;`);
// F104 (v294): the glows of missions 1-18 are made before the fight
scenario('v294 F104: glow sprites made in advance', 'm=6', `
  const r = {};
  await new Promise(function(res){ setTimeout(res, 3500); });
  r.listed = typeof GLOW_WARM !== 'undefined' && GLOW_WARM.length > 50;
  r.allMade = r.listed && GLOW_WARM.every(function(k){ return !!GLOW_SPR[k]; });
  return r;`);
// F104 (v295): particles in two passes, the fireball from a sprite
scenario('v295 F104: particles drawn with one blend switch, fireball sprite', 'm=6', `
  const r = {};
  FS.step(5);
  PARTS.length = 0;
  PARTS.push({type:'fb', x:CAM.x, y:CAM.y, life:20, ml:40, maxR:60, r:0});
  for(let i=0;i<30;i++) PARTS.push({x:CAM.x+i, y:CAM.y, life:20, ml:40, sz:2, clr:'#ffcc66'});
  let sw = 0; const proto = Object.getPrototypeOf(ctx), d0 = Object.getOwnPropertyDescriptor(proto, 'globalCompositeOperation');
  Object.defineProperty(ctx, 'globalCompositeOperation', {configurable:true, get(){ return d0.get.call(this); }, set(v){ sw++; d0.set.call(this, v); }});
  try{ drawParts(); }catch(e){ r.err = String(e); }
  delete ctx.globalCompositeOperation;
  r.fewSwitches = sw <= 4;
  r.switches = sw;
  r.fireballSprite = typeof FB_SPR !== 'undefined' && Object.keys(FB_SPR).length > 0;
  return r;`);
// F104 (v296): a 3D batch is cleared and copied only where its ships are
scenario('v296 F104: 3D batch box, not the whole screen', 'm=6', `
  const r = {};
  FS.step(60);
  const e = enemies.concat(allies).find(function(o){ return o.type !== 'asteroid' && IMGS[o.img] && /^fi/.test(o.img); });
  r.ship = !!e;
  if(!e) return r;
  const b = f3dBox([{e: e}], false);
  r.boxSmall = !!b && b.w*b.h < 0.2*W*H;
  r.boxHoldsShip = !!b && w2sX(e.x) >= b.x && w2sX(e.x) <= b.x + b.w;
  F3D_BEAMS.push({e: e, b: {}});
  r.beamsWholeScreen = f3dBox([{e: e}], true) === null;
  F3D_BEAMS.length = 0;
  r.hulkWholeScreen = f3dBox([{hulk: 1}], false) === null;
  return r;`);
// F104 (v298): what the camera does not see is not drawn
scenario('v298 F104: off-screen rocks and particles are not drawn', 'm=6', `
  const r = {};
  for(let k=0;k<300;k++){ if(player) player.invT=999; FS.step(1); }
  const rocks = enemies.filter(function(e){ return e.type==='asteroid'; });
  const off = rocks.filter(function(e){ return !camSees(e.x, e.y, 16*e.sc*1.6 + 12); });
  const on = rocks.length - off.length;
  r.someOff = off.length > 0;
  let lit = 0; const f = window.drawRockLight; window.drawRockLight = function(){ lit++; return f.apply(this, arguments); };
  try{ draw(); }catch(e){ r.err = String(e); }
  window.drawRockLight = f;
  r.onlySeenLit = lit <= on;
  r.lit = lit + ' of ' + rocks.length;
  return r;`);
// F104 (v299): sky and planets drawn once in the dark of the changeover
scenario('v299 F104: the new scene is warmed in the blackout', 'm=6', `
  const r = {};
  FS.step(30);
  let n = 0; const f = Object.getPrototypeOf(ctx).drawImage;
  ctx.drawImage = function(){ n++; return f.apply(this, arguments); };
  try{ sceneWarm(); }catch(e){ r.err = String(e); }
  delete ctx.drawImage;
  r.exists = typeof sceneWarm === 'function';
  r.drewEach = n === ((NEBS[nebCur]?1:0) + ((nebNxt && NEBS[nebNxt])?1:0) + bodies.filter(function(b){ return BODY_IMG[b.key]; }).length);
  return r;`);
scenario('v300 F104: the player vortex draws from a bitmap, not the big sheet', 'm=6', `
  const r = {};
  FS.step(30);
  r.helper = typeof imgBmp === 'function';
  // the headless page may have no createImageBitmap: hand it a stand-in
  const fake = {fake: true, width: WARP_IMG.naturalWidth, height: WARP_IMG.naturalHeight};
  if(r.helper){ IMG_BMP.set(WARP_IMG, fake); IMG_BMP.set(WARP_GLOW_IMG, fake); }
  let fromImg = 0, fromBmp = 0; const f = Object.getPrototypeOf(ctx).drawImage;
  ctx.drawImage = function(src){ if(src === WARP_IMG || src === WARP_GLOW_IMG) fromImg++; if(src === fake) fromBmp++; return src === fake ? undefined : f.apply(this, arguments); };
  try{ ctx.save(); drawWarpFrame(0, 150, false); ctx.restore(); }catch(e){ r.err = String(e); }
  delete ctx.drawImage;
  r.noSheet = fromImg === 0;
  r.usedBitmap = !imgReady(WARP_IMG) || fromBmp > 0;
  return r;`);
scenario('v301 F104: the vortex sheet is on the graphics card before the first warp', 'm=6', `
  const r = {};
  r.helper = typeof f3dWarmFx === 'function';
  if(typeof F3D_FXTEX !== 'undefined'){ for(const k in F3D_FXTEX) delete F3D_FXTEX[k]; }
  if(r.helper && F3D.gl){ f3dWarmFx(); r.uploaded = !imgReady(WARP_IMG) || !!(F3D_FXTEX.warp && F3D_FXTEX.warp.t); }
  else r.uploaded = r.helper && !F3D.gl;
  return r;`);
scenario('v303 F104: baked plates and rock lights look like the drawn ones', 'm=6', `
  const r = {};
  FS.step(20);
  r.helpers = typeof uiMemo === 'function' && typeof rockLightBake === 'function';
  if(!r.helpers) return r;
  const grab = function(fn){
    ctx.save(); ctx.setTransform(RES_X, 0, 0, RES_Y, 0, 0);
    ctx.fillStyle = '#202830'; ctx.fillRect(90, 90, 220, 220); fn(); ctx.restore();
    return ctx.getImageData(Math.round(90*RES_X), Math.round(90*RES_Y), Math.round(220*RES_X), Math.round(220*RES_Y)).data;
  };
  const diff = function(a, b){ let s = 0; for(let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s/a.length; };
  const fill = TH('plate') || '#223';
  const plate = function(){ ctx.save(); ctx.setTransform(RES_X, 0, 0, RES_Y, 0, 0); thPlate(120.5, 130, 63, 31, fill); ctx.restore(); };
  UI_MEMO.clear();
  const a = grab(function(){ thPlate._in = true; try{ thPlate(120.5, 130, 63, 31, fill); } finally { thPlate._in = false; } });
  const b = grab(function(){ thPlate(120.5, 130, 63, 31, fill); });
  r.plateBaked = UI_MEMO.size === 1;
  r.plateSame = diff(a, b) < 0.05;
  const rock = {x: 200, y: 200, sc: 2, rot: 0.7, tex: 2};
  const t = AST_TEX[2], q = Math.round((lightAngleAt(200, 200) - 0.7)/(Math.PI*2)*AST_LQ);
  rock.rot = lightAngleAt(200, 200) - q/AST_LQ*Math.PI*2;   // on a step: no rounding
  const old = function(){ const keep = rockLightBake; window.rockLightBake = function(){ return null; };
    try{ drawRockLight(rock, 40); } finally { window.rockLightBake = keep; } };
  const c = grab(old), d = grab(function(){ drawRockLight(rock, 40); });
  r.rockBaked = !!(t.light && t.light.some(function(L){ return L; }));
  r.rockClose = diff(c, d) < 0.5;
  r.diffs = [diff(a, b).toFixed(3), diff(c, d).toFixed(3)].join(' ');
  return r;`);
// F104 (v304): fireballs, glows and debris cores are collected and drawn by
// the graphics card in one call, and look like the 2D ones
scenario('v304 F104: particles in one WebGL call look like the 2D ones', 'm=6', `
  const r = {};
  FS.step(20);
  r.helpers = typeof fxbOn === 'function' && typeof drawPartsGL === 'function';
  if(!r.helpers) return r;
  r.webgl = fxbOn();
  if(!r.webgl) return r;
  PARTS.length = 0;
  const cx = CAM.x, cy = CAM.y, cols = ['#ffcc66', '#88c8ff', '#ff7744', '#ffffff'];
  PARTS.push({type:'fb', x:cx-60, y:cy, life:20, ml:40, maxR:50, r:0});
  for(let i=0;i<40;i++) PARTS.push({x:cx-90+i*5, y:cy-40+(i%7)*12, life:10+i%20, ml:40, sz:1+(i%4), clr:cols[i%4]});
  for(let i=0;i<20;i++) PARTS.push({type:'deb', x:cx-80+i*9, y:cy+50, life:10+i, ml:40, sz:1.5+(i%3), sr:255, sg:200, sb:80, er:255, eg:120, eb:0});
  for(let i=0;i<6;i++) PARTS.push({type:'mag', x:cx+40+i*8, y:cy-60, tx:0, ty:0, life:20, ml:40, sz:1.5, clr:'#80d0ff'});
  const bx = Math.round((w2sX(cx)-140)*RES_X), by = Math.round((w2sY(cy)-110)*RES_Y), bw = Math.round(280*RES_X), bh = Math.round(220*RES_Y);
  const grab = function(off){
    FXB.off = off;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#202830'; ctx.fillRect(bx, by, bw, bh); ctx.restore();
    let calls = 0; const d0 = ctx.drawImage; ctx.drawImage = function(){ calls++; return d0.apply(this, arguments); };
    camOn();
    try{ drawParts(); } finally { delete ctx.drawImage; FXB.off = false; camScreen(); }
    return {n: calls, px: ctx.getImageData(bx, by, bw, bh).data};
  };
  grab(false);                                   // the pictures go into the atlas
  const A = grab(true), B = grab(false);
  let s = 0, mx = 0, lit = 0;
  for(let i = 0; i < A.px.length; i++){ const d = Math.abs(A.px[i] - B.px[i]); s += d; if(d > mx) mx = d; }
  for(let i = 0; i < B.px.length; i += 4) if(B.px[i] > 60) lit++;
  r.drawn = lit > 500;
  r.oneCopy = B.n === 1 && A.n > 50;
  r.same = s/A.px.length < 0.5;
  r.stillOn = FXB.ok === true;
  r.diff = (s/A.px.length).toFixed(3) + ' max ' + mx + ' calls ' + A.n + ' -> ' + B.n;
  return r;`);
// F104 (v305): the bolts' glows are collected too; a missile between them
// keeps its place in the order
scenario('v305 F104: bolts in one WebGL call look like the 2D ones', 'm=6', `
  const r = {};
  FS.step(20);
  r.helpers = typeof fxbOn === 'function' && 'live' in FXB;
  if(!r.helpers) return r;
  r.webgl = fxbOn();
  if(!r.webgl) return r;
  const keepP = pBullets.slice(), keepE = eBullets.slice();
  pBullets.length = 0; eBullets.length = 0;
  const cx = CAM.x, cy = CAM.y;
  for(let i=0;i<24;i++){ const a = i*0.61; pBullets.push({x:cx-110+(i%8)*30, y:cy-70+((i/8)|0)*30, vx:Math.cos(a)*9, vy:Math.sin(a)*9, w:14+(i%3)*5, h:3+(i%2), ally:i%2===0, fac:'terran', _ls:1}); }
  for(let i=0;i<16;i++){ const a = 2+i*0.37; eBullets.push({x:cx-100+(i%8)*28, y:cy+30+((i/8)|0)*30, vx:Math.cos(a)*7, vy:Math.sin(a)*7, w:12+(i%4)*4, h:3, faction:(i%2?'shivan':'vasudan'), _ls:1}); }
  const one = function(off, withMissile){
    FXB.off = off;
    const bx = Math.round((w2sX(cx)-160)*RES_X), by = Math.round((w2sY(cy)-110)*RES_Y), bw = Math.round(320*RES_X), bh = Math.round(220*RES_Y);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#202830'; ctx.fillRect(bx, by, bw, bh); ctx.restore();
    let calls = 0; const d0 = ctx.drawImage; ctx.drawImage = function(){ calls++; return d0.apply(this, arguments); };
    camOn(); ctx.globalAlpha = 1;
    try{ drawShots(false); } finally { delete ctx.drawImage; FXB.off = false; camScreen(); }
    return {n: calls, px: ctx.getImageData(bx, by, bw, bh).data};
  };
  const diff = function(A, B){ let s = 0; for(let i = 0; i < A.px.length; i++) s += Math.abs(A.px[i] - B.px[i]); return s/A.px.length; };
  one(false);
  const A = one(true), B = one(false);
  let lit = 0; for(let i = 0; i < B.px.length; i += 4) if(B.px[i] > 60 || B.px[i+2] > 80) lit++;
  r.drawn = lit > 500;
  r.oneCopy = B.n === 1 && A.n >= 200;
  r.same = diff(A, B) < 0.5;
  // a bomb of the enemy in the middle of the list: bolts, bomb, bolts
  eBullets.splice(8, 0, {x:cx-20, y:cy+45, vx:3, vy:1, w:16, h:16, kind:'bomb', faction:'shivan'});
  const C = one(true), D = one(false);
  r.bombKeepsOrder = D.n > 1 && D.n < 12 && diff(C, D) < 0.5;
  r.stillOn = FXB.ok === true && FXB.live === false;
  r.handedOver = FXB.bmp === true;      // no copy out of a WebGL canvas
  r.diff = diff(A, B).toFixed(3) + ' / ' + diff(C, D).toFixed(3) + ' calls ' + A.n + ' -> ' + B.n + ', with bomb ' + C.n + ' -> ' + D.n;
  pBullets.length = 0; eBullets.length = 0; for(const b of keepP) pBullets.push(b); for(const b of keepE) eBullets.push(b);
  return r;`);
scenario('v306 F104: a quiet frame still draws one small copy from the explosion sheet', 'm=6', `
  const r = {};
  FS.step(20);
  r.helper = typeof fxKeepAlive === 'function';
  if(!r.helper) return r;
  r.sheets = fxReady() && !!FX_IMG.exp05;
  if(!r.sheets) return r;
  const keepA = FX_ANIMS.slice(), keepP = PARTS.slice();
  FX_ANIMS.length = 0; PARTS.length = 0;
  const count = function(){
    let n = 0, first = -1, all = 0; const d0 = ctx.drawImage;
    ctx.drawImage = function(im){ if(im === FX_IMG.exp05 && arguments[7] === 8 && arguments[8] === 8){ n++; if(first < 0) first = all; } all++; return d0.apply(this, arguments); };
    try{ draw(); } finally { delete ctx.drawImage; }
    return {n: n, first: first};
  };
  const A = count();
  r.oncePerFrame = A.n === 1;
  r.beforeAllElse = A.first === 0;       // right after the clear, under everything
  // the corner it is drawn in belongs to the bar: the picture is the same without it
  const px = function(){ return Array.from(ctx.getImageData(0, 0, 12, 12).data); };
  const withIt = px();
  const keepFn = fxKeepAlive; window.fxKeepAlive = function(){};
  let without; try{ draw(); without = px(); } finally { window.fxKeepAlive = keepFn; }
  let dmax = 0; for(let i = 0; i < withIt.length; i++) dmax = Math.max(dmax, Math.abs(withIt[i] - without[i]));
  r.invisible = dmax === 0;
  r.diff = 'corner differs by ' + dmax + ' of 255';
  for(const a of keepA) FX_ANIMS.push(a); for(const q of keepP) PARTS.push(q);
  return r;`);
scenario('v307 F104: the first-time work of a mission is done in the dark picture of the fade-in', 'm=6', `
  const r = {};
  r.helper = typeof missionWarm === 'function';
  if(!r.helper) return r;
  r.asked = WARM_DUE === true && WARM_LAST === null;      // nextWave() asked, nothing drawn yet
  r.tablesBefore = DMG_INFO.deorionright === undefined;
  // everything the 2D canvas is asked to draw from, per picture
  const watch = function(fn){
    const seen = new Set(), d0 = ctx.drawImage;
    ctx.drawImage = function(im){ seen.add(im); return d0.apply(this, arguments); };
    try{ fn(); } finally { delete ctx.drawImage; }
    return seen;
  };
  const dark = arriveT === TRANS_IN;
  const first = watch(draw);
  const L = WARM_LAST;
  r.ran = !!L && WARM_DUE === false;
  if(!r.ran) return r;
  r.inTheDark = dark;
  r.galateaTables = L.hulls === 1 && DMG_INFO.deorionright !== undefined;
  r.allRimLights = L.lights === AST_TEX.length && AST_TEX.every(function(t){ return !!t.sheet; });
  r.trailAndSmoke = first.has(FX_IMG.trail) && first.has(FX_IMG.smoke);
  draw();
  r.onlyOnce = WARM_LAST === L;
  // the fight goes on: nothing a rock is drawn from is new to the canvas
  const rockSrc = new Set();
  for(const t of AST_TEX){ rockSrc.add(t.c); rockSrc.add(t.sheet); }
  let fresh = 0, used = 0;
  for(let i = 0; i < 12; i++){
    FS.step(40); player.invT = 999;
    for(const im of watch(draw)) if(rockSrc.has(im)){ used++; if(!first.has(im)) fresh++; }
  }
  r.rocksDrawn = used > 50;
  r.noneNewLater = fresh === 0;
  // the same picture with and without it
  const px = function(){ return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data; };
  const dmax = function(a, b){ let m = 0; for(let i = 0; i < a.length; i++){ const d = Math.abs(a[i] - b[i]); if(d > m) m = d; } return m; };
  draw(); const A = px(); draw(); const B = px();
  WARM_DUE = true; draw(); const C = px();
  r.samePicture = WARM_DUE === false && dmax(B, C) <= Math.max(1, dmax(A, B));
  r.diff = 'two plain pictures differ by ' + dmax(A, B) + ', with the warm-up by ' + dmax(B, C) + ' of 255; warm-up ' + L.ms.toFixed(0) + ' ms, ' + L.srcs + ' pictures, then ' + WARM_LAST.ms.toFixed(1) + ' ms';
  // &warm=0: nothing is asked for
  r.switch = typeof WARM_ON !== 'undefined' && WARM_ON === 1;
  return r;`);
scenario('v308 F104: the rim light of a rock shape is one sheet, its cells as the single pictures were', 'm=6', `
  const r = {};
  r.helper = typeof rockLightSheet === 'function';
  if(!r.helper) return r;
  // a single picture painted the way v303 to v307 did it
  const ref = function(t, q, kind){
    const cv = document.createElement('canvas'); cv.width = AST_LPX; cv.height = AST_LPX;
    const g = cv.getContext('2d');
    const b = AST_LPX/t.S, la = q/AST_LQ*Math.PI*2, c = t.S/2*b, R = t.R*b;
    g.beginPath(); g.moveTo(t.pts[0][0]*b, t.pts[0][1]*b);
    for(let i = 1; i < t.pts.length; i++) g.lineTo(t.pts[i][0]*b, t.pts[i][1]*b);
    g.closePath(); g.clip();
    if(kind === 0){ g.strokeStyle = 'rgba(16,13,10,0.50)'; g.lineWidth = R*0.34; g.beginPath(); g.arc(c, c, R*0.88, la-1.05, la+1.05); g.stroke(); }
    else { g.strokeStyle = 'rgba(212,196,164,'+AST_RIM+')'; g.lineWidth = R*0.20; g.beginPath(); g.arc(c, c, R*0.86, la+Math.PI-1.0, la+Math.PI+1.0); g.stroke(); }
    return g.getImageData(0, 0, AST_LPX, AST_LPX).data;
  };
  let worst = 0, cells = 0, painted = 0, leak = 0;
  for(let ti = 0; ti < AST_TEX.length; ti++){
    const t = AST_TEX[ti], S = rockLightSheet(t), g = S.getContext('2d');
    for(const q of [0, 6, 7, 8, 23, 24, 40, 47]) for(const kind of [0, 1]){
      const L = rockLightBake(t, q), x = L.x, y = kind ? L.ym : L.yd;
      const a = g.getImageData(x, y, AST_LPX, AST_LPX).data, b = ref(t, q, kind);
      let sum = 0;
      // compared as the screen gets them: colour times opacity. (A pixel
      // that is 1/255 opaque has no colour to speak of; read back plainly
      // its colour jumps by half the scale for nothing.)
      for(let i = 0; i < a.length; i += 4){
        const aa = a[i+3], ba = b[i+3];
        for(let k = 0; k < 3; k++){ const d = Math.abs(a[i+k]*aa - b[i+k]*ba)/255; if(d > worst) worst = d; }
        if(Math.abs(aa - ba) > worst) worst = Math.abs(aa - ba);
        sum += ba;
      }
      if(sum > 0) painted++;
      cells++;
      // the pixel round the cell stays empty
      const ring = g.getImageData(x - 1, y - 1, AST_LPX + 2, AST_LPX + 2).data, n = AST_LPX + 2;
      for(let yy = 0; yy < n; yy++) for(let xx = 0; xx < n; xx++)
        if(yy === 0 || xx === 0 || yy === n - 1 || xx === n - 1) leak += ring[(yy*n + xx)*4 + 3];
    }
  }
  // (a shape with a deep dent can have a direction in which the arc misses
  // it altogether: an empty picture, then and now)
  r.cellsAsBefore = cells === AST_TEX.length*16 && painted > cells*0.9 && worst === 0;
  r.nothingBetweenCells = leak === 0;
  r.oneSheetPerShape = AST_TEX[0].sheet !== AST_TEX[5].sheet && rockLightBake(AST_TEX[0], 3).s === rockLightBake(AST_TEX[0], 30).s;
  // the warm-up hands over a dozen sheets, not 1152 pictures
  WARM_DUE = true; draw();
  r.fewPictures = WARM_LAST.lights === AST_TEX.length && WARM_LAST.srcs < 40;
  // the lag log: a long frame is listed with the times of the frame that made it long
  if(!PL.lags) PL.lags = [];
  const n0 = PL.lags.length;
  perfFrame(16, 1, 90, 1); perfFrame(130, 2, 3, 6);
  const rec = PL.lags[PL.lags.length - 1];
  r.lagLogOwnFrame = PL.lags.length === n0 + 1 && rec.ms === 130 && rec.draw === 90 && rec.upd === 1;
  PL.lags.length = n0;
  r.diff = cells + ' cells (' + painted + ' not empty) differ by at most ' + worst.toFixed(2) + ' of 255, warm-up ' + WARM_LAST.srcs + ' pictures';
  return r;`);
scenario('FS1 M18 v277 F93: the Taurus freighters jump in', 'm=16', `
  const r = {};
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); FS.killId('GT1'); FS.killId('GT2'); return byId('TA1').concat(byId('TA2'),byId('TA3')).length>0; }, 6000, false);
  const T = byId('TA1').concat(byId('TA2'),byId('TA3'));
  r.arrived = T.length>0;
  r.jumping = T.length>0 && T.every(function(t){ return t.warp>0; });
  FS.until(()=>byId('TA1').concat(byId('TA2'),byId('TA3')).every(function(t){ return !(t.warp>0); }), 1500, false);
  // v323: against the mission's own place for them, not a number from
  // before the one fixed field (F119, v320) moved every unit inwards.
  const want = (SCRIPT_WAVES[18].u.filter(function(u){ return /^TA/.test(u.id); })[0].x)*FIELD_K;
  r.nearPlace = byId('TA1').concat(byId('TA2'),byId('TA3')).every(function(t){ return Math.abs(t.x - want) < 60*FIELD_K; });
  return r;`);
scenario('FS1 M18 v278 F94 F95: containers at true size (F177), no Satis comes for one', 'm=16', `
  const r = {};
  FS.step(20);
  const K = byId('K');
  const w = function(e){ const im = IMGS[e.img]; return im ? im.width*e.sc : 0; };
  // F177 (v426, Silvio, 5.12.2026: "Ich möchte nicht, dass Frachtkisten
  // künstlich ihre Größe geändert bekommen, um in die Ankerpunkte zu
  // passen"): true size, no factor (v278 drew them larger, v283 at x2.2 and
  // x0.95) - docksim 12 checks that they fit
  r.containersTrueSize = K.length===6 && K.every(function(c){ return Math.abs(w(c) - hullWidth(c.img)) < 0.01*hullWidth(c.img); });
  r.noSatisTaurus = (SCRIPT_WAVES[18].u||[]).filter(function(u){ return /^TA/.test(u.id); }).every(function(u){ return u.spr!=='frsatis'; });
  return r;`);
scenario('FS1 M18 v279 F96: the Taurus never snap round, they turn', 'm=16', `
  const r = {};
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); FS.killId('GT1'); FS.killId('GT2'); return byId('TA1').concat(byId('TA2'),byId('TA3')).length>0; }, 6000, false);
  let snaps = 0, seen = 0;
  const last = new Map();
  for(let k=0; k<1500; k++){
    player.invT = 999;
    for(const t of byId('TA1').concat(byId('TA2'),byId('TA3'))){
      const p = last.get(t);
      if(p && p.flip !== !!t.flip && !p.face) snaps++;
      last.set(t, {flip: !!t.flip, face: !!t._face});
    }
    seen = Math.max(seen, last.size);
    FS.step(1);
  }
  r.watched = seen === 3;
  r.noSnap = snaps === 0;
  return r;`);
scenario('v280 F97: a docked container stays in its freighter batch', 'm=16', `
  const r = {};
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); FS.killId('GT1'); FS.killId('GT2'); return byId('KA1').concat(byId('KA2'),byId('KA3')).length>0; }, 6000, false);
  FS.until(()=>{ player.invT = 999; FS.killId('TA1'); FS.killId('TA2'); FS.killId('TA3'); return byId('KA1').concat(byId('KA2'),byId('KA3')).some(function(k){ return k.dockedTo; }); }, 6000, false);
  const host = byId('KA1').concat(byId('KA2'),byId('KA3')).find(function(k){ return k.dockedTo; });
  const cargo = host && host.dockedTo;
  r.docked = !!cargo;
  r.notInFront = !!cargo && !f3dFront(cargo);
  const batches = [];
  window.f3dFieldPrep = function(list){ const m = new Map(); for(const e of list) if(f3dKey(e)) m.set(e, {e:e}); return m; };
  window.f3dFlush = function(seg){ batches.push(seg.filter(function(s){ return s.e; }).map(function(s){ return s.e; })); };
  try{ draw(); }catch(ex){ r.err = String(ex); }
  r.sameBatch = !!cargo && batches.some(function(b){ return b.indexOf(host)>=0 && b.indexOf(cargo)>=0; });
  return r;`);
scenario('v281 F97: the Poseidon holds her container under her keel, not up in her hull', 'm=16', `
  const r = {};
  const clean = function(){ player.invT=999; for(const id of ['F1','F2','GT1','GT2','E1','E2','E3','TA1','TA2','TA3','G1']) FS.killId(id); for(const k of byId('KA1').concat(byId('KA2'),byId('KA3'))) k.hp=k.maxHp; };
  FS.until(()=>{ clean(); return byId('KA1').concat(byId('KA2'),byId('KA3')).length>0; }, 6000, false);
  let h = null;
  FS.until(()=>{ clean(); h = allies.find(k=>/^KA/.test(k.uid) && k.img==='frposeidon' && k.dockedTo && k.dockedTo.carrier===k); return !!h; }, 8000, false);
  r.held = !!h;
  if(h){
    FS.step(20);
    // F99 (v283): her cargo dock from the model, the container's own dock
    // on it (it lies upside down, its dock up)
    const c = h.dockedTo, P = dkPose(h, dkPick(h, true)), q = dkPose(c, 0);
    r.below = c.y > P.y;
    r.topAtDock = Math.abs(q.y - (P.y + P.vy*(c._gap||0))) < 1 && Math.abs(q.x - P.x) < 1;
  }
  return r;`);
scenario('v282 F97 F98: a container being loaded is in its freighter depth; each Kappa keeps its name', 'm=16', `
  const r = {};
  const clean = function(){ player.invT=999; for(const id of ['F1','F2','GT1','GT2','E1','E2','E3','TA1','TA2','TA3','G1']) FS.killId(id); for(const k of byId('KA1').concat(byId('KA2'),byId('KA3'))) k.hp=k.maxHp; };
  FS.until(()=>{ clean(); return byId('KA1').concat(byId('KA2'),byId('KA3')).length===3; }, 6000, false);
  FS.step(5);
  r.names = byId('KA1').concat(byId('KA2'),byId('KA3')).map(function(k){ return k.label; }).sort().join(',') === 'GTFR KAPPA 1,GTFR KAPPA 2,GTFR KAPPA 3';
  let h = null;
  FS.until(()=>{ clean(); h = allies.find(k=>/^KA/.test(k.uid) && k.dockRes && k.holdT!=null && k.holdT>0); return !!h; }, 8000, false);
  r.loading = !!h;
  r.inHerDepth = !!h && f3dCargoHost(h.dockRes) === h;
  return r;`);
scenario('v283 F99: every Kappa docks the one way - over or under it, then straight in', 'm=16', `
  // Silvio (24.10.2026): "Beim Anflug der Poseidon befinden sich beide Arme
  // hinter dem Container. Die Chronos ... muesste eigentlich unter dem
  // Container stoppen und dann langsam hoch schweben". Decided: docking
  // from the models' dock data, one procedure for every mission.
  const r = {};
  const clean = function(){ player.invT=999; for(const id of ['F1','F2','GT1','GT2','E1','E2','E3','TA1','TA2','TA3','G1']) FS.killId(id); for(const k of byId('KA1').concat(byId('KA2'),byId('KA3'))) k.hp=k.maxHp; };
  FS.until(()=>{ clean(); return byId('KA1').concat(byId('KA2'),byId('KA3')).length===3; }, 6000, false);
  const st = new Map();
  for(let t=0; t<9000; t++){
    clean();
    for(const k of byId('KA1').concat(byId('KA2'),byId('KA3'))){
      let o = st.get(k); if(!o){ o = {ph:[], bad:0, side:0, dir:0, early:false, late:false, up:null, last:null}; st.set(k, o); }
      const d = k._dk, ph = d ? d.ph : (k.dockedTo ? 'on' : '-');
      if(o.ph[o.ph.length-1] !== ph) o.ph.push(ph);
      const c = d && d.t;
      if(c && ph === 'go' && Math.abs(k.x - c.x) < dkHalf(k) + dkHalf(c)){
        const B = dkPose(c, d.iB), A = dkPose(k, d.iA);
        if((A.x - B.x)*B.vx + (A.y - B.y)*B.vy < d.stand - 2.5) o.bad++;
      }
      if(c && ph === 'in' && o.last && o.last.ph === 'in'){ o.side = Math.max(o.side, Math.abs(k.x - o.last.x)); o.dir += k.y - o.last.y; }
      if(c && ph === 'go' && f3dCargoHost(c) === k) o.early = true;
      if(c && ph === 'in' && f3dCargoHost(c) === k) o.late = true;
      if(c && o.up == null) o.up = c.rollC === -1;
      o.last = {x:k.x, y:k.y, ph:ph};
    }
    FS.step(1);
    if(byId('KA1').concat(byId('KA2'),byId('KA3')).length === 3 && byId('KA1').concat(byId('KA2'),byId('KA3')).every(function(k){ return k.dockedTo; })) break;
  }
  const all = Array.from(st.entries());
  r.three = all.length === 3;
  r.goInOn = all.every(function(e){ return e[1].ph.join(' ').indexOf('go in on') >= 0; });
  r.neverThrough = all.every(function(e){ return e[1].bad === 0; });
  r.straightIn = all.every(function(e){ return e[1].side < 0.01; });
  r.poseidonSinks = all.filter(function(e){ return e[0].img === 'frposeidon'; }).every(function(e){ return e[1].dir > 1 && e[1].up; });
  r.chronosRises = all.filter(function(e){ return e[0].img === 'frchronos'; }).every(function(e){ return e[1].dir < -1 && !e[1].up; });
  r.withHerFromSlide = all.every(function(e){ return e[1].late && !e[1].early; });
  r.allHold = byId('KA1').concat(byId('KA2'),byId('KA3')).every(function(k){ return k.dockedTo && k.dockedTo.carrier === k; });
  r.info = all.map(function(e){ return e[0].img + ':' + e[1].ph.join('>') + ' dir ' + e[1].dir.toFixed(1) + ' up ' + e[1].up; }).join(' / ');
  return r;`);
scenario('v284 F100: each Kappa jumps out with her container, through her vortex', 'm=16', `
  // Silvio (24.10.2026): the Chronos "warpt ganz normal nach vorn raus,
  // laesst den Container dabei stehen und fliegt somit durch ihn durch".
  const r = {};
  const clean = function(){ player.invT=999; for(const id of ['F1','F2','GT1','GT2','E1','E2','E3','TA1','TA2','TA3','G1']) FS.killId(id); for(const k of byId('KA1').concat(byId('KA2'),byId('KA3'))) k.hp=k.maxHp; };
  FS.until(()=>{ clean(); return byId('KA1').concat(byId('KA2'),byId('KA3')).length===3; }, 6000, false);
  FS.until(()=>{ clean(); return byId('KA1').concat(byId('KA2'),byId('KA3')).some(function(k){ return k.warpOut > 0 && k.dockedTo; }); }, 9000, false);
  const k = byId('KA1').concat(byId('KA2'),byId('KA3')).find(function(x){ return x.warpOut > 0 && x.dockedTo; });
  r.jumping = !!k;
  if(k){
    const c = k.dockedTo;
    FS.step(30);
    r.sameClock = c.warpOut === k.warpOut;
    r.throughHerVortex = c._wLead === k;
    const a = fsWarp(k), b = fsWarp(c);
    r.movesWithHer = !!a && !!b && Math.abs(a.dx - b.dx) < 0.01 && Math.abs(a.dy - b.dy) < 0.01;
    FS.until(()=>{ clean(); return !byId('KA1').concat(byId('KA2'),byId('KA3')).includes(k); }, 400, false);
    FS.step(3);
    r.leavesWithHer = !enemies.includes(c) && !allies.includes(c);
  }
  return r;`);
// F101 (v285), Silvio (24.10.2026): "In Mission 11 ... kann es je nach
// Ausrichtung der Ramses passieren, dass die Elysium rueckwaerts
// herauswarpt, weil sie sich nicht dreht, wenn sie andockt." Both ways the
// Ramses can face: the Elysium flies there forwards, turns, slides in
// facing the Ramses' way and goes into the vortex bow first with her.
// F103 stage 3 (Silvio, 15.11.2026: "fangen wir klein an"): fighters and
// bombers take frame and outline from their model (hlp_outlines.json); the
// mounts are scaled so every point stays where it was. Other classes stay.
scenario('F103 stage 3: small hulls framed by their model', 'm=1', `
  const r = {};
  // v313: there is no sprite any more, f103Blank() makes the frame itself
  const k = 'fihercmk2', o = OUTLINES[k], W = o.sprite[0], H = o.sprite[1];
  const fr = f103Blank(k);
  r.frameHasModelHeight = fr.width === W && fr.height === Math.round(W*o.ratio) && fr.height !== H;
  // v288: the other small hulls too (freighters, containers, transports...)
  const fo = OUTLINES.frchronos, ff = f103Blank('frchronos');
  r.freighterFramed = ff.width === fo.sprite[0] && ff.height === Math.round(fo.sprite[0]*fo.ratio);
  delete MASKS[k];
  const m = buildMask(k), row = o.map.rows[o.map.h >> 1];
  r.maskIsModelOutline = !!m && m.w === o.map.w && m.h === o.map.h &&
    m.bits[(o.map.h >> 1)*m.w + row[0]] === 1 && m.bits[(o.map.h >> 1)*m.w + row[0] - 1] === 0;
  const raw = MOUNTS[k].primary[0], now = mountsFor(k).primary[0];
  r.gunStaysPut = Math.abs(now.dy*Math.round(W*o.ratio) - raw.dy*H) < 0.01*H && now.dx === raw.dx;
  const rt = MOUNTS[k].thrusters[0], nt = mountsFor(k).thrusters[0];
  r.thrusterWidthStays = Math.abs(nt.w*Math.round(W*o.ratio) - rt.w*H) < 0.01*H;
  // in the mission: her fighters fly, take hits and place their subsystems
  FS.step(600);
  const sm = enemies.concat(allies).filter(e => /^(fi|bo)/.test(e.img));
  r.smallCraftInMission = sm.length > 0;
  // her subsystems are placed on the model's outline now
  delete SUB_POS[k];
  const mk = getMask(k), ps = subPositions(k);
  const on = function(p){
    const cx = Math.round((p.dx + 1)/2*(mk.w - 1)), cy = Math.round((p.dy + 1)/2*(mk.h - 1));
    for(let y = cy - 2; y <= cy + 2; y++) for(let x = cx - 2; x <= cx + 2; x++)
      if(x >= 0 && y >= 0 && x < mk.w && y < mk.h && mk.bits[y*mk.w + x]) return true;
    return false;
  };
  r.subs = JSON.stringify(ps.map(p => [p.id, +p.dx.toFixed(2), +p.dy.toFixed(2), on(p)]));
  r.subsystemsOnModelOutline = ps.length === 5 && ps.every(on);
  r.err = String(F3D.err || '');
  return r;`);
// F103 stage 3, v289: the capital ships too. The Aten's sprite is a third
// lower than her model: her frame takes the model's height, her editor
// subsystems stay where they were on the field, and the Hecate's bay paths
// (normalised to the model's box by mkbays.py) now land on the model.
scenario('F103 stage 3: capital ships framed by their model', 'm=1', `
  const r = {};
  const k = 'craten', o = OUTLINES[k], W = o.sprite[0], H = o.sprite[1];
  const fr = f103Blank(k);
  r.atenFramed = fr.width === W && fr.height === Math.round(W*o.ratio) && fr.height !== H;
  const raw = MOUNTS[k].subs[0], now = f103Mounts(k, MOUNTS[k]).subs[0];
  r.atenSubStaysPut = Math.abs(now.dy*Math.round(W*o.ratio) - raw.dy*H) < 0.01*H && now.dx === raw.dx;
  r.allClassesFramed = ['coiceni', 'crmentu', 'deorionleft', 'dehecate', 'sdsathanas', 'gmrahu', 'inarcadia', 'ntfdehecate', 'cacharybdis']
    .every(function(q){ return !!f103Frame(q); });
  delete MASKS[k];
  const m = buildMask(k);
  r.atenMaskIsModelOutline = !!m && m.w === o.map.w && m.h === o.map.h;
  r.err = String(F3D.err || '');
  return r;`);
// ── v321/v322: M20 Shell Game (FS1 original 16) ──
scenario('FS1 M20 v322 Shell Game: escort down, the Eva leaves, each scan brings a transport and a wing, end', 'm=18', `
  const r = {};
  const W = SCRIPT_WAVES[20] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  r.name = W.name;
  FS.until(()=>byId('S1').length===3 && byId('EV').length===1, 2000, false);
  const ev = byId('EV')[0];
  r.evaStandsOff = !!ev && ev.invuln===true && ev.noFire===true;
  r.freighters = byId('F1').length===1 && byId('F2').length===1;
  r.cargo = byId('KA').length===1 && byId('KB').length===1;
  r.noTransportsYet = byId('T1').length===0 && byId('T2').length===0;
  // the cargo cannot be shot off before it has been scanned
  for(const k of byId('KA').concat(byId('KB'))){ k.hp = 0; damageEnemy(k, 99999, k.x, k.y, true, 'bolt'); }
  FS.step(10);
  r.cargoHoldsUntilScanned = byId('KA').length===1 && byId('KB').length===1;
  // escort down: the Eva pulls out, no transport comes yet
  FS.until(()=>{ player.invT = 999; FS.killId('S1'); return byId('EV').length===0; }, 4000, false);
  r.evaGone = byId('EV').length===0 && !!EV_LEFT.EV;
  r.stillNoTransports = byId('T1').length===0 && byId('T2').length===0;
  // first scan: her own transport and one Shivan wing, the second still waits
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); for(const k of byId('KA')) k.scanned = true;
                 return evSeen('T1') && evSeen('S3'); }, 4000, false);
  r.firstScanBringsStern = evSeen('T1') && evSeen('S3');
  r.harmonStillWaits = !evSeen('T2');
  // second scan: the other transport and the other wing
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); for(const k of byId('KB')) k.scanned = true;
                 return evSeen('T2') && evSeen('S4'); }, 4000, false);
  r.secondScanBringsHarmon = evSeen('T2') && evSeen('S4');
  r.scanReported = fired('Both containers read clean');
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); FS.killId('S2'); FS.killId('S3'); FS.killId('S4');
                 return fired('Both containers captured'); }, 20000, false);
  r.bothContainersAway = fired('Both containers captured');
  r.noPartial = !fired('Not all of the cargo was captured');
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); FS.killId('S4'); return waveOver || wave>18; }, 8000, false);
  r.ends = waveOver || wave>18;
  return r;`);

scenario('FS1 M20 v322 Shell Game: both transports lost, the cargo stays, the mission still ends', 'm=18', `
  const r = {};
  const W = SCRIPT_WAVES[20] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  FS.until(()=>byId('S1').length===3, 2000, false);
  FS.until(()=>{ player.invT = 999; FS.killId('S1'); return byId('EV').length===0; }, 4000, false);
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); FS.killId('S4');
                 for(const k of byId('KA').concat(byId('KB'))) k.scanned = true;
                 return byId('T1').length===1 && byId('T2').length===1; }, 6000, false);
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); FS.killId('S4');
                 return byId('T1').concat(byId('T2')).every(function(t){ return !(t.warp>0); }); }, 3000, false);
  for(const t of byId('T1').concat(byId('T2'))){ t.hp = 0; damageEnemy(t, 99999, t.x, t.y, false, 'bolt'); }
  FS.until(()=>fired('Both transports are lost'), 800, false);
  r.transportsLost = fired('Both transports are lost');
  r.noSuccessCard = !fired('Both containers captured') && !fired('Not all of the cargo was captured');
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); FS.killId('S2'); FS.killId('S3'); FS.killId('S4');
                 return waveOver || wave>18; }, 12000, false);
  r.ends = waveOver || wave>18;
  return r;`);

scenario('FS1 M20 v322 Shell Game: one container shot after the scan - partial, exactly one card', 'm=18', `
  const r = {};
  const W = SCRIPT_WAVES[20] || {};
  const count = function(t){ return (W.ev||[]).filter(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }).length; };
  FS.until(()=>byId('S1').length===3, 2000, false);
  FS.until(()=>{ player.invT = 999; FS.killId('S1'); return byId('EV').length===0; }, 4000, false);
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); FS.killId('S4');
                 for(const k of byId('KA').concat(byId('KB'))) k.scanned = true;
                 return byId('T1').length===1 && byId('T2').length===1; }, 6000, false);
  // the player shoots one of the two scanned containers
  for(const k of byId('KA')){ k.hp = 0; damageEnemy(k, 99999, k.x, k.y, true, 'bolt'); }
  FS.step(10);
  r.oneContainerGone = byId('KA').length===0 && byId('KB').length===1;
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); FS.killId('S2'); FS.killId('S3'); FS.killId('S4');
                 return count('Not all of the cargo was captured')>0; }, 20000, false);
  r.partialOnce = count('Not all of the cargo was captured')===1;
  r.noSuccess = count('Both containers captured')===0;
  r.noTotalFailure = count('Both transports are lost')===0;
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); FS.killId('S4'); return waveOver || wave>18; }, 8000, false);
  r.ends = waveOver || wave>18;
  return r;`);

// ── v323: F121 - M20 has two objectives of its own, not one line ──
scenario('FS1 M20 v323 F121: freighters dead before the Eva goes - own objective, then Capture the Shivan cargo', 'm=18', `
  const r = {};
  const W = SCRIPT_WAVES[20] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  const objs = function(){ return MLOG.objs.map(function(o){ return o.txt + '/' + o.st; }); };
  FS.until(()=>byId('S1').length===3 && byId('F1').length===1, 2000, false);
  // the freighters go first, while the escort objective is still open
  FS.until(()=>{ player.invT = 999; FS.killId('F1'); FS.killId('F2'); return byId('F1').length===0 && byId('F2').length===0; }, 3000, false);
  r.freightersDeadFirst = byId('EV').length===1;
  r.escortStillOpen = objs().indexOf('DESTROY THE SHIVAN ESCORT/open') >= 0;
  FS.until(()=>{ player.invT = 999; FS.killId('S1'); return fired('Both Shivan freighters destroyed'); }, 6000, false);
  r.freighterObjectiveDone = objs().indexOf('DESTROY THE SHIVAN FREIGHTERS/done') >= 0;
  r.escortDone = objs().indexOf('DESTROY THE SHIVAN ESCORT/done') >= 0;
  FS.until(()=>objs().indexOf('CAPTURE THE SHIVAN CARGO/open') >= 0, 1000, false);
  r.cargoObjectiveOpen = objs().indexOf('CAPTURE THE SHIVAN CARGO/open') >= 0;
  r.noCombinedLine = !objs().some(function(t){ return t.indexOf('BRING THE CARGO HOME') >= 0; });
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); FS.killId('S4');
                 for(const k of byId('KA').concat(byId('KB'))) k.scanned = true;
                 return fired('Both containers captured'); }, 20000, false);
  r.captured = fired('Both containers captured');
  FS.until(()=>{ player.invT = 999; FS.killId('S2'); FS.killId('S3'); FS.killId('S4'); return waveOver || wave>18; }, 8000, false);
  r.ends = waveOver || wave>18;
  return r;`);

// ── v323: M21 Enter the Dragon (FS1 original 17) ──
scenario('FS1 M21 v323 Enter the Dragon: Shakti down, the Dragon held at the hull floor, the Charon takes her, end', 'm=19', `
  const r = {};
  const W = SCRIPT_WAVES[21] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  r.name = W.name;
  r.ship = player.ship === 'fiulysses';
  FS.until(()=>byId('SH').length===1 && byId('DR').length===1, 2000, false);
  const dr = byId('DR')[0];
  r.dragonLocked = !!dr && dr.captureLock === true;
  r.depot = byId('K1').length===3 && byId('G1').length===2;
  // the Dragon cannot be shot down, however hard the player tries
  for(let k=0;k<40;k++){ player.invT = 999; const d = byId('DR')[0];
    if(d){ d.hp = -1000; damageEnemy(d, 99999, d.x, d.y, true, 'bolt'); } FS.step(5); }
  r.dragonAlive = byId('DR').length===1;
  r.dragonAtFloor = byId('DR')[0].hp > 0 && byId('DR')[0].hp <= byId('DR')[0].maxHp*0.16;
  // the Charon waits until the Shakti is gone
  r.noCharonYet = byId('CH').length===0;
  FS.until(()=>{ player.invT = 999; FS.killId('E1'); FS.killId('E2'); FS.killId('SH'); return byId('CH').length===1; }, 8000, false);
  r.charonCame = byId('CH').length===1;
  r.shaktiReported = fired('The Shakti is destroyed');
  // abzug marks every event done, so EV_TAKEN is the honest reading here
  FS.until(()=>{ player.invT = 999; FS.killId('E3'); return !!EV_TAKEN.DR; }, 20000, false);
  // abzug marks every event done, so EV_TAKEN is the honest reading here
  r.dragonTaken = !!EV_TAKEN.DR;
  r.dragonGone = byId('DR').length===0 || byId('DR')[0].warpOut > 0;
  FS.until(()=>{ player.invT = 999; FS.killId('E3'); return waveOver || wave>19; }, 8000, false);
  r.ends = waveOver || wave>19;
  return r;`);

scenario('FS1 M21 v323 Enter the Dragon: the Charon is lost, the mission still ends', 'm=19', `
  const r = {};
  const W = SCRIPT_WAVES[21] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  FS.until(()=>byId('DR').length===1 && byId('SH').length===1, 2000, false);
  for(let k=0;k<40;k++){ player.invT = 999; const d = byId('DR')[0];
    if(d){ d.hp = -1000; damageEnemy(d, 99999, d.x, d.y, true, 'bolt'); } FS.step(5); }
  FS.until(()=>{ player.invT = 999; FS.killId('E1'); FS.killId('E2'); FS.killId('E3'); FS.killId('SH');
                 return byId('CH').length===1; }, 14000, false);
  // shot down on her way in, before she ever reaches the Dragon
  for(let k=0;k<400 && byId('CH').length;k++){
    player.invT = 999;
    for(const c of byId('CH')) if(!(c.warp>0)){ c.hp = 0; damageEnemy(c, 99999, c.x, c.y, false, 'bolt'); }
    FS.step(1);
  }
  FS.until(()=>MLOG.objs.some(function(o){ return o.st==='fail'; }), 400, false);
  r.charonLost = !!EV_SEEN.CH && byId('CH').length===0 && !EV_LEFT.CH;
  r.notTaken = !EV_TAKEN.DR;

  FS.until(()=>{ player.invT = 999; FS.killId('E1'); FS.killId('E2'); FS.killId('E3'); return waveOver || wave>19; }, 10000, false);
  r.ends = waveOver || wave>19;
  return r;`);

// ── M22, Playing Judas (v329) ──────────────────────────────────────────
// The quiet way and the loud way. Both have to reach the same end, and on
// the quiet way nothing of theirs may fire until the cover is gone.
scenario('FS1 M22 v329 Playing Judas: the cover holds through every scan, the Lucifer comes, her fighters come, end', 'm=20', `
  const r = {};
  const W = SCRIPT_WAVES[22] || {};
  const fired = function(t){ return (W.ev||[]).some(function(e, i){ return e.a2===t && EV[i] && EV[i].done; }); };
  const scan = function(id){ const e = byId(id)[0]; if(!e) return false; FS.hold(e.x, e.y, 280); return !!e.scanned; };
  // a warship is flown along her hull, one subsystem at a time
  const scanSubs = function(id){ const e = byId(id)[0]; if(!e) return false;
    for(const s of e.subs){ const p0 = subPos(e, s), p = hullPt(e, p0.x, p0.y);
      FS.hold(p.x, p.y, 170); }
    return !!e.scanned; };
  r.name = W.name;
  r.ship = player.ship === 'fidragon';
  FS.until(()=>byId('LI').length===1 && byId('EV').length===1, 2000, false);
  r.post = byId('TR').length===1 && byId('FR').length===1 &&
           byId('KA').length===1 && byId('KB').length===1;
  r.coverHolds = coverHolds()===true;
  // In disguise nobody looks for her, so nothing of theirs shoots
  FS.step(600);
  r.nobodyFires = eBullets.length===0;
  r.noLuciferYet = byId('LU').length===0;
  r.cargoScanned = scan('KA') && scan('KB');
  r.supplyScanned = scan('TR') && scan('FR');
  r.warshipsScanned = scan('LI') && scanSubs('EV');
  r.stillHidden = coverHolds()===true;
  // both warships logged brings the juggernaut in
  FS.until(()=>byId('LU').length===1 && !(byId('LU')[0].warp>0), 6000, false);
  r.luciferCame = byId('LU').length===1;
  r.luciferHoldsFire = byId('LU')[0].noFire===true;
  r.luciferAt = Math.round(byId('LU')[0].x / FIELD_K);
  // F128 cannot be measured here: with FS.fakeImages() no model is loaded,
  // f3dMidZ() is nothing, and the drawn ring and the raw subsystem point
  // fall together. In the real game the model lies sunk and they do not.
  r.luciferScanned = scanSubs('LU');
  r.luciferLogged = fired('The Lucifer is logged');
  // scanning her is what gives the player away
  FS.until(()=>!coverHolds(), 1000, false);
  r.coverBlown = !coverHolds();
  FS.until(()=>byId('RA').length===3, 6000, false);
  r.fightersCame = byId('RA').length===3;
  r.luciferStaysSilent = byId('LU')[0].noFire===true;
  FS.until(()=>{ player.invT = 999; FS.killId('RA'); return waveOver || wave>20; }, 12000, false);
  r.ends = waveOver || wave>20;
  return r;`);

scenario('FS1 M22 v329 Playing Judas: one shot gives her away, the fighters come at once, the mission still ends', 'm=20', `
  const r = {};
  FS.until(()=>byId('LI').length===1, 2000, false);
  r.coverHolds = coverHolds()===true;
  // one hit on one of theirs, the way damageEnemy sees it
  const li = byId('LI')[0];
  damageEnemy(li, 1, li.x, li.y, true, 'bolt');
  r.coverBlown = !coverHolds();
  r.noLucifer = byId('LU').length===0;
  FS.until(()=>byId('RA').length===3, 6000, false);
  r.fightersCame = byId('RA').length===3;
  FS.until(()=>MLOG.objs.some(function(o){ return o.st==='fail'; }), 800, false);
  r.scansFailed = MLOG.objs.some(function(o){ return o.st==='fail'; });
  FS.until(()=>{ player.invT = 999; FS.killId('RA'); return waveOver || wave>20; }, 12000, false);
  r.ends = waveOver || wave>20;
  return r;`);

// ── Runner ─────────────────────────────────────────────────────────────
// F109 (v309): cargo riding on a freighter jumps through her vortex, not
// through one of its own in front of its own nose (M8, the taken Asmodeus)
// -- M26, Exodus (v345, F136) ------------------------------------------
// The convoys come out of the Vasuda node on the right and leave inside
// one of the two nodes on the left - not over the edge. Against v344 both
// of these fail: there mission 26 is still 'The Minefield'.
scenario('FS1 M26 v345 Exodus: both convoys jump out inside their nodes, the cargo with them, end', 'm=24', `
  const r = {};
  const W = SCRIPT_WAVES[26] || {};
  r.isExodus = W.name === 'Exodus';
  r.threeNodes = Array.isArray(MISSION_NODES) && MISSION_NODES.length === 3;
  // the FS1 lattice, not the FS2 one: 36 faces, every one four-sided
  r.fs1Pattern = typeof JN_F !== 'undefined' && JN_F.length === 36
                 && JN_F.every(function(f){ return f.length === 4; });
  // she comes out of the right-hand node
  FS.until(()=>byId('KA').length===1, 3000, false);
  const ka = byId('KA')[0];
  r.startsInVasudaNode = !!ka && !!jnAt(ka.x, ka.y, 'VA');
  // Keep the field clear and let every lot run its course.
  const out = {};
  // F137: no cargo may stand in the field before its freighter is there -
  // it comes out of her vortex with her, it does not wait and snap on.
  let earlyCargo = null;
  for(let k=0; k<26000; k++){
    player.invT = 999;
    if(k % 30 === 0) for(const id of ['S1','S2','S3','S4','S5','S6','S7']) FS.killId(id);
    if(!EV_SEEN.KC && earlyCargo === null){
      const cs = allies.filter(function(o){ return o.type === 'container'; });
      if(cs.length) earlyCargo = cs.length;
    }
    for(const a of allies) if(a.toNode && a.warpOut > 0 && !out[a.uid])
      out[a.uid] = {n:a.toNode, inside: !!jnAt(a.x, a.y, a.toNode), x:a.x};
    if(EV_LEFT.KA && EV_LEFT.KB && EV_LEFT.KC && EV_LEFT.KD && EV_LEFT.KE && EV_LEFT.KF) break;
    FS.step(1);
  }
  r.allSix = !!(EV_LEFT.KA && EV_LEFT.KB && EV_LEFT.KC && EV_LEFT.KD && EV_LEFT.KE && EV_LEFT.KF);
  r.sixJumped = Object.keys(out).length === 6;
  r.allInsideNode = Object.keys(out).every(function(k){ return out[k].inside; });
  // inside a node, not run off the edge
  r.notOverTheEdge = Object.keys(out).every(function(k){ return out[k].x > 0; });
  r.upperToSirius = !!out.KC && out.KC.n === 'SI';
  r.lowerToAldebaran = !!out.KA && out.KA.n === 'AL';
  // the containers went with their freighters (F100)
  r.noCargoBeforeFreighter = earlyCargo === null;
  r.cargoWentAlong = !!EV_LEFT.C1 && !!EV_LEFT.C2;
  FS.until(()=>{ player.invT = 999;
                 for(const id of ['S1','S2','S3','S4','S5','S6','S7']) FS.killId(id);
                 return waveOver || wave>24; }, 6000, false);
  r.ends = waveOver || wave>24;
  return r;`);

scenario('FS1 M26 v345 Exodus: every convoy ship shot down - the mission still ends', 'm=24', `
  const r = {};
  r.isExodus = (SCRIPT_WAVES[26]||{}).name === 'Exodus';
  for(let k=0; k<26000; k++){
    player.invT = 999;
    for(const a of allies.slice()) if(a.toNode && !(a.warp>0) && !(a.warpOut>0)){
      a.hp = 0; damageEnemy(a, 99999, a.x, a.y, false, 'bolt');
    }
    if(k % 30 === 0) for(const id of ['S1','S2','S3','S4','S5','S6','S7']) FS.killId(id);
    if(EV_SEEN.KF && byId('KA').length===0 && byId('KB').length===0 && byId('KC').length===0
       && byId('KD').length===0 && byId('KE').length===0 && byId('KF').length===0) break;
    FS.step(1);
  }
  r.noneLeft = !EV_LEFT.KA && !EV_LEFT.KF;
  FS.until(()=>MLOG.objs.some(function(o){ return o.st==='fail' || o.st==='part'; }), 2000, false);
  r.resultShown = MLOG.objs.some(function(o){ return o.st==='fail' || o.st==='part'; });
  FS.until(()=>{ player.invT = 999;
                 for(const id of ['S1','S2','S3','S4','S5','S6','S7']) FS.killId(id);
                 return waveOver || wave>24; }, 8000, false);
  r.ends = waveOver || wave>24;
  return r;`);

// FS1 M27 (v351) Last Hope. Three ends: mended and away, drones all lost
// and away half mended, Hope dead. Each one has to reach waveOver.
scenario('FS1 M27 v351 Last Hope: the drones mend her, the relief comes, she leaves, end', 'm=25', `
  const r = {};
  r.isLastHope = (SCRIPT_WAVES[27]||{}).name === 'Last Hope';
  FS.until(()=>byId('HO').length===1, 400, false);
  const ho = byId('HO')[0];
  r.startsHurt = !!ho && ho.hp < ho.maxHp*0.5;
  r.dronesOut = FS.until(()=>allies.some(function(a){ return a.drone; }), 600, true, true) >= 0;
  // The field is held clear, the way a player defending her would: the
  // drones get their hundred seconds of work in.
  const tRep = FS.until(()=>!!EV_REPAIRED.HO, 4000, true, true, 60);
  r.mended = tRep >= 0;
  r.hullFull = !!ho && ho.hp >= ho.maxHp;
  // How long the repair really takes, in seconds (TICK_HZ steps a second).
  // Keeps the mission's length a measured number, not a guess.
  r.repairSeconds = Math.round(tRep/TICK_HZ);
  r.underTwoMinutes = tRep >= 0 && tRep/TICK_HZ < 120;
  r.reliefCame = FS.until(()=>!!EV_SEEN.MU, 400, true, true) >= 0;
  r.hopeLeft = FS.until(()=>!!EV_LEFT.HO, 400, true, true) >= 0;
  r.goalMet = FS.until(()=>MLOG.objs.some(function(o){ return o.st==='done'; }), 400, true, true) >= 0;
  r.ends = FS.until(()=>waveOver || wave>25, 800, true, true) >= 0;
  return r;`);

scenario('FS1 M27 v351 Last Hope: every drone shot down - she still leaves and the mission ends', 'm=25', `
  const r = {};
  // Every drone is shot the moment it is out: all ten gone is what makes
  // the repair fail, and the Isis jumps.
  const kill = function(){ for(const a of allies.slice())
      if(a.drone && !(a.warp>0) && !(a.warpOut>0)){
        a.hp = 0; damageEnemy(a, 99999, a.x, a.y, false, 'bolt'); } };
  r.repairFailed = FS.until(function(){ kill(); return !!EV_REPFAIL.IS; }, 1500, true, true) >= 0;
  r.notMended = !EV_REPAIRED.HO;
  r.hopeLeft = FS.until(()=>!!EV_LEFT.HO, 1200, true, true) >= 0;
  r.partShown = FS.until(()=>MLOG.objs.some(function(o){ return o.st==='part'; }), 400, true, true) >= 0;
  r.ends = FS.until(()=>waveOver || wave>25, 800, true, true) >= 0;
  return r;`);

scenario('FS1 M27 v351 Last Hope: the Hope destroyed - the mission still ends', 'm=25', `
  const r = {};
  FS.until(()=>byId('HO').length===1, 400, false);
  const ho = byId('HO')[0];
  ho.hp = 0; damageEnemy(ho, 99999, ho.x, ho.y, false, 'bolt');
  r.hopeGone = FS.until(()=>byId('HO').length===0, 600, true, true) >= 0;
  r.resultShown = FS.until(()=>MLOG.objs.some(function(o){ return o.st==='fail'; }), 600, true, true) >= 0;
  r.ends = FS.until(()=>waveOver || wave>25, 800, true, true) >= 0;
  return r;`);
// F147 (v364, Silvio 25.11.2026): the icons alone did not say which
// subsystem was locked. The locked one now writes its three letters under
// the grid - and only the locked one.
scenario('F147 v364: the locked subsystem writes its three letters under the icons, and only that one', 'm=27', `
  const r = {};
  const withSubs = () => enemies.find(x=>x.subs && x.subs.length && !x.dead && !(x.warp>0));
  r.enemyWithSubs = FS.until(()=>!!withSubs(), 20000, true) >= 0;
  const e = withSubs();
  if(!e) return r;
  const pick = id => e.subs.find(s=>s.id===id);
  const codes = ['WPN','ENG','SEN','NAV','COM'];
  const shown = function(){
    const seen = [];
    const ft = ctx.fillText;
    ctx.fillText = function(t){ seen.push(String(t)); return ft.apply(ctx, arguments); };
    try{ draw(); } finally { ctx.fillText = ft; }
    return seen.filter(t=>codes.indexOf(t)>=0);
  };
  TGT.e = e; TGT.sub = pick('navigation');
  const a = shown();
  r.navOnly = a.length === 1 && a[0] === 'NAV';
  TGT.sub = pick('communication');
  const b = shown();
  r.comOnly = b.length === 1 && b[0] === 'COM';
  TGT.sub = pick('weapons');
  r.wpnOnly = (function(){ const c = shown(); return c.length===1 && c[0]==='WPN'; })();
  // nothing locked, nothing written
  TGT.sub = null;
  r.noneWhenUnlocked = shown().length === 0;
  // the icons still fit in their box, above the letters
  r.iconsAbove = (window._barSubIcons||[]).length === 5;
  return r;`);

// F148 (M28): the briefing stands before the mission and the mission clock
// does not run while it does; the orders then sit in the bar as buttons,
// one of them counting its group, and a tap on one holds that ship.
scenario('F148 v365 M28: briefing first, clock stopped, orders as buttons in the bar', 'm=26', `
  const r = {};
  // The briefing is up before anything has been stepped, and the game is
  // stopped behind it.
  r.briefUp = !!briefOpen;
  r.briefHasBoth = !!briefDef && briefDef.ziele.length === 2;
  r.paused = !!paused;
  const t0 = MLOG.t;
  for(let i=0;i<60;i++) update();          // not FS.step: that dismisses it
  r.clockStood = (MLOG.t === t0);
  // The briefing is left by its own ACCEPT button, not by a tap anywhere.
  draw();
  const bb = window._briefBtnRect;
  r.acceptButton = !!bb;
  pointerConsumed({x:10, y:H-10});
  r.staysOnStrayTap = !!briefOpen;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  r.briefGone = !briefOpen && !paused;
  FS.step(6*TICK_HZ);
  r.clockRuns = MLOG.t > t0;
  // Both orders are in the bar, with their short labels; the pods count.
  const names = () => objBarList().map(o => objBarLabel(o));
  const n = names();
  r.twoButtons = n.length === 2;
  r.shortLabels = n[0] === 'PROTECT AQUILAE COMM';
  r.podsCount = (n[1]||'').indexOf('PROTECT ESCAPE PODS (') === 0 && (n[1]||'').slice(-3) === '/4)';
  // Drawing the bar leaves a clickable rectangle for each of them.
  draw();
  r.twoRects = (window._objBtns||[]).length === 2;
  // The button for the comm ship holds her when it is tapped.
  const rect = (window._objBtns||[]).find(b => b.o.zu === 'AC');
  if(rect){
    TGT.e = null;
    objBarClick({x:rect.x + rect.w/2, y:rect.y + rect.h/2});
    r.clickHolds = !!TGT.e && TGT.e.uid === 'AC';
  }
  // Once the pods are through, their button is settled and coloured.
  FS.until(()=>{ const o = MLOG.objs.find(x=>x.side==='neben'); return o && o.st!=='open'; }, 40000, true);
  const pod = MLOG.objs.find(x=>x.side==='neben');
  r.podsSettled = !!pod && pod.st !== 'open';
  r.podsColour = !!pod && ['done','part','fail'].indexOf(pod.st) >= 0;
  return r;`);

// F149 (v370): the briefing and the order buttons rolled out to M1-M5.
// Round one of F148 for the rest of the missions.
scenario('F149 v370 M1-M5: every one has her briefing, and M1 shows her order as a button', 'm=1', `
  const r = {};
  // Every one of the five carries a briefing with text and orders.
  r.allBriefed = [1,2,3,4,5].every(n => {
    const d = SCRIPT_WAVES[n];
    return d && d.brief && d.brief.text.length > 20 && (d.brief.ziele||[]).length >= 1;
  });
  // Nothing in these texts carries a comma before an 'and' (Silvio).
  r.noCommaAnd = [1,2,3,4,5].every(n =>
    SCRIPT_WAVES[n].brief.text.indexOf(', and ') < 0);
  // Every main order has its short label and the id its button jumps to.
  r.allLabelled = [1,2,3,4,5].every(n => {
    const d = SCRIPT_WAVES[n];
    return !!d.zielKurz && !!d.zielZu;
  });
  // M1: the briefing is up first, the clock stands, ACCEPT lets her start.
  r.briefUp = !!briefOpen && !!paused;
  const t0 = MLOG.t;
  for(let i=0;i<60;i++) update();
  r.clockStood = (MLOG.t === t0);
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  r.briefGone = !briefOpen && !paused;
  FS.step(3*TICK_HZ);
  // Her one order stands in the bar, and its button holds the Orff.
  const n = objBarList().map(o => objBarLabel(o));
  // F151 (v379) shortened every label to its target - the verb is the colour now.
  r.oneButton = n.length === 1 && n[0] === 'GTC ORFF';
  draw();
  const rect = (window._objBtns||[]).find(b => b.o.zu === 'A1');
  if(rect){
    TGT.e = null;
    objBarClick({x:rect.x + rect.w/2, y:rect.y + rect.h/2});
    r.clickHolds = !!TGT.e && TGT.e.uid === 'A1';
  }
  return r;`);

// F149: M3 is the counted one - two freighters, and a freighter that got
// away is not counted as stopped. The scan bonus is a real order now.
scenario('F149 v370 M3: the freighter button counts, and the scan is a bonus with a button', 'm=3', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(6*TICK_HZ);
  const names = () => objBarList().map(o => objBarLabel(o));
  r.startsAtZero = names().some(t => t === 'FREIGHTERS (0/2)');
  r.scanBonus = names().some(t => t === 'SCAN CONTAINER');
  // One freighter destroyed: the tally moves.
  FS.killId('F1');
  FS.step(3*TICK_HZ);
  r.oneOfTwo = names().some(t => t === 'FREIGHTERS (1/2)');
  FS.killId('F2');
  FS.step(TICK_HZ);
  r.twoOfTwo = names().some(t => t === 'FREIGHTERS (2/2)');
  // F149: settled, it blinks in its colour and then leaves the strip -
  // "sonst haben wir irgendwann mal zehn kleine Knoepfchen da oben".
  r.settled = MLOG.objs.some(o => !o.side && o.st !== 'open');
  FS.step(6*TICK_HZ);
  r.leftTheStrip = !names().some(t => t.indexOf('FREIGHTERS') === 0);
  r.keptInPause = MLOG.objs.some(o => String(o.txt||'').indexOf('INTERCEPT') === 0);
  return r;`);

// F149: the Plato's escape pod is a bonus of its own, and the mission's two
// bonuses cannot settle each other.
scenario('F149 v371 M5: the escape pod is its own bonus, and the right button takes the result', 'm=5', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(2*TICK_HZ);
  const names = () => objBarList().map(o => objBarLabel(o));
  r.noPodYet = !names().some(t => t === 'ESCAPE POD');
  // Her hull taken down to a fifth: the pod launches and asks for cover.
  FS.until(()=>byId('P1').length===1, 400, false);
  const pl = byId('P1')[0];
  r.platoThere = !!pl;
  pl.hp = pl.maxHp * 0.15;
  FS.step(3*TICK_HZ);
  r.podAsked = names().some(t => t === 'ESCAPE POD');
  r.podIsBonus = MLOG.objs.some(o => o.side === 'bonus' && o.kurz === 'Escape pod');
  // Its button holds the pod itself.
  draw();
  const rect = (window._objBtns||[]).find(b => b.o.zu === 'H1');
  if(rect){
    TGT.e = null;
    objBarClick({x:rect.x + rect.w/2, y:rect.y + rect.h/2});
    r.clickHoldsPod = !!TGT.e && TGT.e.uid === 'H1';
  }
  // The pod shot down settles the pod's own button, not another bonus.
  for(const a of allies) if(a.uid === 'H1'){ a.hp = 0; a.shield = 0; }
  FS.step(6*TICK_HZ);
  r.podGone = byId('H1').length === 0;
  const pod = MLOG.objs.find(o => o.kurz === 'Escape pod');
  r.podState = pod ? pod.st : 'none';
  r.podFailed = !!pod && pod.st === 'fail';
  return r;`);

// F149 (v372): the briefing and the order buttons rolled out to M6-M10.
// M6 keeps no bonus of its own for the hull - a Galatea that gets out below
// half hull is a partial success (Silvio, 26.11.2026).
scenario('F149 v372 M6-M10: every one has her briefing, and M6 below half hull is a partial success', 'm=6', `
  const r = {};
  r.allFiveHaveBriefings = [6,7,8,9,10].every(function(n){
    const d = SCRIPT_WAVES[n];
    return d && d.brief && d.brief.text.length > 20 && (d.brief.ziele||[]).length >= 1;
  });
  r.allFiveHaveButtons = [6,7,8,9,10].every(n => !!SCRIPT_WAVES[n].zielKurz && !!SCRIPT_WAVES[n].zielZu);
  r.noCommaBeforeAnd = [6,7,8,9,10].every(n => SCRIPT_WAVES[n].brief.text.indexOf(', and ') < 0);
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(2*TICK_HZ);
  r.galateaButton = objBarList().some(o => objBarLabel(o) === 'GALATEA');
  r.noHullBonus = MLOG.objs.every(o => o.side !== 'bonus');
  // Every wing down while her hull is held under half: a partial success,
  // not a full one.
  r.partialSuccess = FS.until(()=>{
    const q = byId('G1')[0];
    if(q) q.hp = q.maxHp*0.3;
    return !!(objCard && objCard.tone === 'part');
  }, 12000, true)>=0;
  r.galateaAlive = byId('G1').length === 1 || !!EV_LEFT.G1;
  r.tone = objCard ? objCard.tone : 'none';
  return r;`);

// F149 (v372): the scan button of M7 counts, and once the trap is sprung a
// hint in the bar opens the call menu (Silvio's choice A, 26.11.2026).
scenario('F149 v372 M7: the scan button counts, and the support hint opens the call menu', 'm=7', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(2*TICK_HZ);
  const main = () => MLOG.objs.find(o => !o.side);
  r.countsNone = objBarLabel(main()).indexOf('(0/3)') >= 0;
  byId('K1')[0].scanned = true; FS.step(10);
  r.countsOne = objBarLabel(main()).indexOf('(1/3)') >= 0;
  byId('K3')[0].scanned = true; byId('K5')[0].scanned = true;
  FS.step(6*TICK_HZ);
  const hint = () => MLOG.objs.find(o => o.side === 'ruf');
  r.hintShown = !!hint() && objBarList().some(o => o.side === 'ruf');
  // A click on it opens the call menu instead of holding a ship.
  draw();
  const rect = (window._objBtns||[]).find(b => b.o.side === 'ruf');
  if(rect){
    setCallMenu(false);
    objBarClick({x:rect.x + rect.w/2, y:rect.y + rect.h/2});
    r.clickOpensCallMenu = !!callMenu;
    setCallMenu(false);
  }
  // Support called: the hint has done its job and leaves the bar.
  rufHintDone();
  r.hintSettled = !!hint() && hint().st !== 'open';
  return r;`);

// F149 (v372): the convoy button of M9 counts the freighters still standing,
// and its own tally decides the mission - one of them lost is a partial
// success (Silvio, 26.11.2026: no bonus of its own).
scenario('F149 v372 M9: the convoy button counts, and one freighter lost is a partial success', 'm=9', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(2*TICK_HZ);
  const main = () => MLOG.objs.find(o => !o.side);
  r.noBonusRow = MLOG.objs.every(o => o.side !== 'bonus');
  r.countsAllThree = objBarLabel(main()).indexOf('(3/3)') >= 0;
  for(const a of allies) if(a.uid === 'T3'){ a.hp = 0; a.shield = 0; }
  FS.step(4*TICK_HZ);
  r.thetaThreeGone = byId('T3').length === 0;
  r.countsTwo = objBarLabel(main()).indexOf('(2/3)') >= 0;
  r.partialSuccess = FS.until(()=>objCard && objCard.tone==='part', 12000, true)>=0;
  r.tone = objCard ? objCard.tone : 'none';
  r.twoLeave = FS.until(()=>!!EV_LEFT.T1 && !!EV_LEFT.T2, 20000, true)>=0;
  return r;`);

// F149 (v373), round 3: M11 to M15. The Ramses carries two orders of her
// own now - engines and weapons settle apart - and the depot counts.

// F149 (v373, Silvio's wording): "Hold out" is no order - a click takes the
// nearest enemy worth shooting at, and never the Lucifer.

// F149 (Silvio, 26.11.2026: "Es sollten alle zählen"): the main objective of
// M15 counts every transport that got through, not Iota alone.

// F150 (Silvio, 26.11.2026): the Nelson used to drive off to the right and
// her order never closed - the withdrawal marked it done before she was
// over the world edge. She waits and jumps out with the Pinnacle.

// F151 (Silvio, 26.11.2026): the buttons wear the colour of the job, read
// from the very place the brackets read theirs, and the short names must
// fit the strip without being cut.


// M31 opens with three orders at once - the transports, her guns and the
// bonus on her hull - so the bar is measured and not estimated (F151: it
// gives 371 points, and a button needs its text plus 14).
scenario('F151 M31: three orders fit the bar, and both orders on the Anvil keep their own colour', 'm=29', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(4*TICK_HZ);
  draw();
  const btn = window._objBtns || [];
  r.threeOrders = btn.length === 3;
  r.labels = btn.map(b=>objBarLabel(b.o)).join(' | ');
  ctx.font = thValue(8, true);
  r.nothingCut = btn.every(b => thFit(objBarLabel(b.o), b.w-6) === objBarLabel(b.o));
  const col = k => { const b = btn.find(x=>String(x.o.kurz).indexOf(k)>=0); return b ? objBarColour(b.o) : 'none'; };
  r.transportsBlue = col('Omega transports') === MARK_COL.PROTECT;
  // Her hull wears a disable mark, so her guns take it without being told
  // and the bonus on the same hull has to name red for itself.
  r.gunsYellow = col('Anvil Weapons') === MARK_COL.DISABLE;
  r.hullRed = col('Anvil') === MARK_COL.DESTROY || col('Anvil Weapons') === MARK_COL.DISABLE;
  const bonus = btn.find(x=>x.o.side==='bonus');
  r.bonusRed = !!bonus && objBarColour(bonus.o) === MARK_COL.DESTROY;
  // The colour is the ship's own, not a second list that could drift.
  const anv = byId('AN')[0];
  r.sameAsBracket = MARK_COL[missionMark(anv)] === col('Anvil Weapons');
  return r;`);

// F152 (Silvio, 27.11.2026, with a screenshot): a sun sat in front of Vasuda
// Prime while the Lucifer was burning her. The pictures of planets and suns
// are empty in the logic file (the packer fills them on the server), so the
// placing is driven here with two stand-ins.
scenario('F152 v380: a sun never lies in front of the planet a mission places', 'm=23', `
  const r = {};
  PLANET_DATA.testplanet = {}; SUN_DATA.testsun = {};
  // A sun exactly where the planet is about to go - the reported case.
  bodies = [{key:'testsun', kind:'sun', meta:SUN_DATA.testsun, w:420, x:300, y:300, spd:1}];
  placePlanet({key:'testplanet', x:300, y:300, w:300, fix:true});
  const pl = bodies.filter(b=>b.kind==='planet')[0];
  const sun = bodies.filter(b=>b.kind==='sun')[0];
  r.bothThere = !!pl && !!sun;
  r.planetDrawnLast = bodies[bodies.length-1] === pl;
  r.sunMovedAway = Math.hypot(sun.x-pl.x, sun.y-pl.y) >= (sun.w+pl.w)*0.5*1.1;
  r.planetKeptHerPlace = pl.x === 300 && pl.y === 300 && pl.spd === 0;
  // A sun that was nowhere near her is left exactly where it stood.
  bodies = [{key:'testsun', kind:'sun', meta:SUN_DATA.testsun, w:200, x:40, y:80, spd:1}];
  placePlanet({key:'testplanet', x:700, y:400, w:300, fix:true});
  const far = bodies.filter(b=>b.kind==='sun')[0];
  r.farSunUntouched = far.x === 40 && far.y === 80;
  return r;`);

// F153 (Silvio, 27.11.2026): no order may end without a colour, and an order
// against fighter wings is counted by ship, not by wing.
scenario('F153 v380: every order gets its result at the end, wings count by ship', 'm=2', `
  const r = {};
  draw();
  const bb = window._briefBtnRect;
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(2*TICK_HZ);
  // M2 is thirteen fighters in five wings - the button says thirteen.
  r.countsShips = objBarList().map(objBarLabel).some(t => t.indexOf('(0/13)') >= 0);
  // The wing has to be out of its vortex before one of it can be shot: at
  // two seconds it was still coming in, so nothing died and the tally
  // never moved (the check read as a counting fault, which it was not).
  FS.until(()=>enemies.filter(x=>x.uid==='E1' && !(x.warp>0)).length >= 3, 1200, false);
  const e = enemies.filter(x=>x.uid==='E1' && !(x.warp>0));
  r.wingIsThree = e.length === 3;
  if(e.length){ e[0].hp = 0; e[0].shield = 0; }
  FS.step(3*TICK_HZ);
  r.oneDownCounts = objBarList().map(objBarLabel).some(t => t.indexOf('(1/13)') >= 0);
  // An order left open is judged instead of staying blank - the tally
  // decides, a protected ship by whether she still stands.
  r.tallyJudges = objEndState({zu:'E1+E2', soll:2, zaehl:'abschuss'}) !== 'open';
  MLOG.objs.push({side:'neben', kurz:'Erfundener Auftrag', zu:'E9', st:'open', txt:'x'});
  mlogCloseOpen();
  r.nothingStaysOpen = MLOG.objs.every(o => o.st !== 'open' || o.side === 'ruf' || o.side === 'tipp');
  return r;`);

// F146 (M29): the briefing's own plan is the mission - her radio room dies
// first, or she calls Krishna in. Both branches have to reach an end. The
// cruiser is held up with a huge hull here, so the clock can run past her
// call-in time without her own escort finishing the mission first.
scenario('FS1 M29 v363 Reaching the Zenith: her radio room dies first, Krishna never answers, the cruiser dies, end', 'm=27', `
  const r = {};
  r.isZenith = (SCRIPT_WAVES[29]||{}).name === 'Reaching the Zenith';
  r.hasNode = ((SCRIPT_WAVES[29]||{}).nodes||[]).length === 1;
  FS.until(()=>byId('ZE').length===1, 400, false);
  const ze = byId('ZE')[0];
  r.cruiserThere = !!ze;
  r.hasSubs = !!ze && !!ze.subs && ze.subs.length === 5;
  ze.maxHp = 1e7; ze.hp = 1e7;
  r.secondaryAsked = FS.until(()=>MLOG.objs.some(o=>o.side==='neben' && o.st==='open'), 400, true, false) >= 0;
  // The radio room goes, as the briefing asks.
  for(const s of (ze.subs||[])) if(s.id==='communication'){ s.dead = true; s.hp = 0; }
  r.secondaryDone = FS.until(()=>MLOG.objs.some(o=>o.side==='neben' && o.st==='done'), 400, true, false) >= 0;
  // Well past the 52 seconds at which she would have called Krishna in.
  // Her fighters are left flying: clearing them every second makes the
  // wave count as cleared and ends the mission before the clock is up.
  FS.step(80*TICK_HZ);
  r.krishnaStayedAway = !EV_SEEN.KR;
  r.atSecond = Math.round(spawnT/TICK_HZ);
  // F146: with her guns shot out she used to run (checkDisarmFlee)
  r.notDisarmFled = byId('ZE').length === 1;
  r.cruiserStillUp = byId('ZE').length === 1;
  ze.hp = 0; damageEnemy(ze, 9e7, ze.x, ze.y, false, 'bolt');
  r.goalMet = FS.until(()=>MLOG.objs.some(o=>!o.side && o.st==='done'), 600, true, false) >= 0;
  r.ends = FS.until(()=>waveOver || wave>27, 800, true, false) >= 0;
  return r;`);

scenario('FS1 M29 v363 Reaching the Zenith: radio room left alone - Rama and Krishna come, secondary missed, end', 'm=27', `
  const r = {};
  FS.until(()=>byId('ZE').length===1, 400, false);
  const ze = byId('ZE')[0];
  // Held up, but under the 92 % that calls Rama out of her patrol.
  ze.maxHp = 1e7; ze.hp = 1e7*0.85;
  r.ramaCame = FS.until(()=>!!EV_SEEN.RA, 600, true, false) >= 0;
  // Her radio room is left alone: after 52 seconds the call goes out and
  // Krishna springs in at the cruiser herself.
  FS.step(70*TICK_HZ);
  r.krishnaCame = !!EV_SEEN.KR;
  r.secondaryMissed = MLOG.objs.some(o=>o.side==='neben' && o.st==='fail');
  r.cruiserStillUp = byId('ZE').length === 1;
  ze.hp = 0; damageEnemy(ze, 9e7, ze.x, ze.y, false, 'bolt');
  r.goalMet = FS.until(()=>MLOG.objs.some(o=>!o.side && o.st==='done'), 600, true, false) >= 0;
  r.ends = FS.until(()=>waveOver || wave>27, 800, true, false) >= 0;
  return r;`);

scenario('v309 F109: riding cargo jumps through its freighter vortex', 'm=8', `
  const r = {};
  FS.step(60);
  const F = byId('F1')[0], K1 = byId('K1')[0], K2 = byId('K2')[0];
  evFire({w:'kapern', a:'F1'});
  FS.step(8);
  const g = fsWarp(F), g1 = fsWarp(K1), g2 = fsWarp(K2);
  r.allJumping = !!(g && g1 && g2);
  r.oneVortex = r.allJumping && g1.px === g.px && g1.py === g.py && g2.px === g.px;
  r.sameWay = r.allJumping && g1.fx === g.fx && g2.fx === g.fx;
  r.led = !!K1._wLead && !!K2._wLead;
  return r;`);
// F108 (v309): disabled before the scan, her mark stays on protect
scenario('v309 F108: scan after the disable keeps the protect mark', 'm=8', `
  const r = {};
  FS.step(40);
  const F = byId('F1')[0];
  for(const s of F.subs) if(s.id === 'engines' || s.id === 'weapons') s.dead = true;
  FS.step(10);
  r.protectFirst = EV_MARK['F1'] === 'protect';
  r.objCover = /COVER THE ELYSIUM/.test(MLOG.objs.map(function(o){ return o.txt; }).join('|'));
  for(const k of byId('K2')) k.scanned = true;
  FS.step(15);
  r.stillProtect = EV_MARK['F1'] === 'protect';
  r.objKept = /COVER THE ELYSIUM/.test(MLOG.objs[MLOG.objs.length-1].txt);
  r.noDisableAsked = !/DISABLE THE ASMODEUS/.test(MLOG.objs.map(function(o){ return o.txt; }).join('|'));
  r.mark = String(EV_MARK['F1']);
  r.objs = JSON.stringify(MLOG.objs.map(function(o){ return o.txt + ':' + o.st; }));
  return r;`);
// F111 (v309, Silvio): every transport and freighter of M15 is to be protected

// F103 stage 4 (v310): the cells of the ship list, the info card and the
// call menu take their picture from the model, not from the 2D sprite
scenario('v310 F103 stage4: list cells take the model picture', 'm=6', `
  const r = {};
  FS.step(5);
  const fake = document.createElement('canvas'); fake.width = 8; fake.height = 8;
  const proto = Object.getPrototypeOf(ctx), d0 = proto.drawImage;
  let drawn = null;
  proto.drawImage = function(im){ drawn = im; return d0.apply(this, arguments); };
  window.m3dStill = function(){ return fake; };
  try{ drawHullCell('fimyrmidon', 10, 10, 60, 40, true); }catch(e){ r.err = String(e).slice(0,100); }
  r.fromModel = drawn === fake;
  window.m3dStill = function(){ return null; };
  drawn = null;
  try{ drawHullCell('fimyrmidon', 10, 10, 60, 40, true); }catch(e){ r.err2 = String(e).slice(0,100); }
  r.spriteWhileNoModel = !!drawn && drawn !== fake;
  proto.drawImage = d0;
  return r;`);

// F103 stage 4 (v311): the damage marks are cut to the model's outline, not
// to the 2D sprite
scenario('v311 F103 stage4: damage cut by the model outline', 'm=6', `
  const r = {};
  FS.step(30);
  const key = 'crfenris';
  const oc = outlineCanvas(key);
  r.hasOutline = !!(oc && oc.width > 1);
  r.notTheSprite = r.hasOutline && oc !== IMGS[key];
  // a real hull with a real damage state, pretending she is drawn from her
  // model (no WebGL in here, so _gl3 is never set by itself)
  const e = {img:key, sc:0.3, x:400, y:300, hp:50, hp0:100};
  const D = dmgState(e);
  r.gotState = !!D;
  e._gl3 = true; D.dirty = true;
  const proto = Object.getPrototypeOf(ctx), d0 = proto.drawImage;
  let cutWith = null;
  proto.drawImage = function(im){
    if(this.globalCompositeOperation === 'destination-in') cutWith = im;
    return d0.apply(this, arguments);
  };
  try{ dmgBuild(e, D); }catch(err){ r.err = String(err).slice(0,110); }
  proto.drawImage = d0;
  r.cutByOutline = cutWith === oc;
  r.notCutBySprite = cutWith !== IMGS[key];
  return r;`);

// F103 stage 4 (v312): no hull is left that would be drawn from a sprite -
// every picture key of the game is in the model lists (or aliased to one)
scenario('v312 F103 stage4: every hull is drawn from a model', 'm=6', `
  const r = {};
  FS.step(5);
  const have = {};
  for(const k of F3D_KEYS) have[k] = 1;
  for(const k of F3D_SMALL) have[k] = 1;
  const miss = [];
  for(const k of Object.keys(OUTLINES)){
    const a = F3D_ALIAS[k] || k;
    if(!have[a] && !have[k]) miss.push(k);
  }
  // the five unused station pictures and the Karnak (her wreck only, from
  // the model itself) are the ones left - nothing a mission draws
  const allowed = ['inastbase', 'incheops', 'inkarnak', 'inpolaris', 'inpolarispylon', 'scimhotep'];
  r.leftOver = JSON.stringify(miss.sort());
  r.onlyUnused = miss.every(function(k){ return allowed.indexOf(k) >= 0; });
  r.angelHasModel = !!have['fiangel'];
  return r;`);

scenario('v313 F103 stage4: no sprites left, the frames come from the models', 'm=6', `
  const r = {};
  // The frame of a hull: an empty canvas, the width the sprite had (so every
  // scale in the missions still means the same size) and the model's height.
  // FS.fakeImages() has overwritten IMGS by now, so the maker is asked
  // directly.
  const probe = ['boamun', 'fimyrmidon', 'dehatshepsut', 'crfenris'];
  r.frames = probe.every(function(k){
    const o = OUTLINES[k], c = (typeof f103Blank === 'function') ? f103Blank(k) : null;
    return !!c && c.width === o.sprite[0] && c.height === f103H(o, o.sprite[0]);
  });
  // and it is empty: no picture, so nothing to read out of it
  const c0 = f103Blank('dehatshepsut');
  const px = c0.getContext('2d').getImageData(0, 0, c0.width, c0.height).data;
  let ink = 0; for(let i = 3; i < px.length; i += 4) if(px[i] > 0) ink++;
  r.blank = ink === 0;
  // the silhouette for hits and for the subsystem points comes from the
  // model's outline map, not from a picture
  const m = getMask('dehatshepsut');
  r.maskFromModel = !!m && m.w === OUTLINES['dehatshepsut'].map.w && m.bits.some(function(b){ return b === 1; });
  // what only ever served the sprites is gone
  r.gone = typeof drawShip === 'undefined' && typeof drawRimLight === 'undefined'
        && typeof buildGlint === 'undefined' && typeof shieldSkin === 'undefined'
        && typeof hullShieldSkin === 'function' && F3D.off === undefined;
  // and the field still runs: a hurt capital ship keeps her marks
  FS.step(30);
  const cap = enemies.concat(allies).find(function(e){ return !e.small && e.type !== 'asteroid'; });
  if(cap){
    cap.hp = cap.maxHp * 0.4; cap.dm = null;
    try{ dmgPreset(cap); }catch(ex){}
    r.marks = !!(cap.dm && (cap.dm.scorch.length || cap.dm.gashes.length));
  }
  FS.step(60);
  r.alive = enemies.length + allies.length > 0;
  return r;`);

// ── F149 round 4 (v381): the briefing and the order buttons of M16 to M20,
// and F154 - the two orders on the Mauler, won or lost by whether she got
// there. ──
const fitAll = `ctx.font = thValue(8, true);
  const _btn = window._objBtns || [];
  const _cut = _btn.some(b => thFit(objBarLabel(b.o), b.w-6) !== objBarLabel(b.o));`;
const colOf = `const colOf = function(k){ const b = (window._objBtns||[]).find(x=>String(x.o.kurz).toUpperCase().indexOf(k)>=0); return b ? objBarColour(b.o) : 'none'; };`;
const stOf = `const st = function(k){ const o = MLOG.objs.filter(x=>String(x.kurz||'').toUpperCase()===k).pop(); return o ? o.st : ''; };`;



scenario('F149 v381 M18 Where Eagles Dare: four Gemini counted, then both freighter orders', 'm=16', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  FS.step(3*TICK_HZ);
  draw();
  ${colOf}
  r.geminiFour = objBarList().map(objBarLabel).some(t => t.indexOf('GEMINI (0/4)') >= 0);
  r.geminiRed = colOf('GEMINI') === MARK_COL.DESTROY;
  FS.until(()=>{ player.invT = 999; for(const id of ['F1','F2','GT1','GT2']) FS.killId(id);
                 return byId('KA1').length>0 && byId('TA1').length>0; }, 6000, false);
  FS.step(2*TICK_HZ);
  draw();
  const lbl = objBarList().map(objBarLabel);
  r.kappaCounted = lbl.some(t => t.indexOf('KAPPA FREIGHTERS (0/3)') >= 0);
  r.taurusCounted = lbl.some(t => t.indexOf('TAURUS FREIGHTERS (0/3)') >= 0);
  r.labelsSeen = lbl.join(' | ');
  r.taStates = ['TA1','TA2','TA3','KA1','KA2','KA3'].map(id=>id+':'+byId(id).length+(EV_LEFT[id]?' left':'')+(byId(id)[0]&&byId(id)[0].dockedTo?' docked':'')).join(', ');
  r.kappaBlue = colOf('KAPPA') === MARK_COL.PROTECT;
  r.taurusRed = colOf('TAURUS') === MARK_COL.DESTROY;
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

scenario('F154 v381 M19 Tenderizer: three orders in the bar, the Mauler stopped in time wins both', 'm=17', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  FS.step(2*TICK_HZ);
  draw();
  ${colOf}
  r.sentryRed = colOf('SENTRY GUNS') === MARK_COL.DESTROY;
  FS.until(()=>{ player.invT = 999; FS.killId('G1'); FS.killId('E1'); FS.killId('B1');
                 return byId('MA').length>0; }, 9000, false);
  FS.step(2*TICK_HZ);
  draw();
  const lbl = objBarList().map(objBarLabel);
  r.threeOrders = lbl.indexOf('GALATEA') >= 0 && lbl.indexOf('STOP MAULER') >= 0 && lbl.indexOf('MAULER') >= 0;
  r.galateaBlue = colOf('GALATEA') === MARK_COL.PROTECT;
  r.enginesYellow = colOf('STOP MAULER') === MARK_COL.DISABLE;
  const mb = (window._objBtns||[]).find(x=>String(x.o.kurz)==='Mauler');
  r.maulerRed = mb ? objBarColour(mb.o) === MARK_COL.DESTROY : false;
  ${fitAll}
  r.nothingCut = !_cut;
  for(const e of byId('MA')){ e.hp = 0; e.shield = 0; }
  FS.step(4*TICK_HZ);
  r.neverRammed = !EV_RAM.MA;
  ${stOf}
  r.bothWon = st('STOP MAULER') === 'done' && st('MAULER') === 'done';
  return r;`);

scenario('F154 v381 M19 Tenderizer: the Mauler reaches the Galatea - both orders lost', 'm=17', `
  const r = {};
  FS.until(()=>{ player.invT = 999; FS.killId('G1'); FS.killId('E1'); FS.killId('B1');
                 return byId('MA').length>0; }, 9000, false);
  const hold = function(){ for(const e of byId('MA')){ e.maxHp = 9e9; e.hp = 9e9;
                             for(const s of (e.subs||[])){ s.dead = false; s.hp = s.maxHp||s.hp; } } };
  FS.until(()=>{ hold(); player.invT = 999; return !!EV_RAM.MA; }, 9000, false);
  r.rammed = !!EV_RAM.MA;
  FS.step(3*TICK_HZ);
  ${stOf}
  r.engineOrderLost = st('STOP MAULER') === 'fail';
  r.hullOrderLost = st('MAULER') === 'fail';
  r.noFalseWin = !(SCRIPT_WAVES[19].ev||[]).some(function(e, i){
                    return e.a2 === 'PVC Mauler destroyed' && EV[i] && EV[i].done; });
  return r;`);

scenario('F154 v381 M20 Shell Game: the scan order really wears no colour, the cargo is counted', 'm=18', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.fourOrdersListed = ((SCRIPT_WAVES[20].brief||{}).ziele||[]).length === 4;
  FS.until(()=>{ player.invT = 999; FS.killId('S1'); return !!EV_LEFT.EV; }, 4000, false);
  FS.step(2*TICK_HZ);
  draw();
  ${colOf}
  const lbl = objBarList().map(objBarLabel);
  r.freightersCounted = lbl.some(t => t.indexOf('SHIVAN FREIGHTERS (0/2)') >= 0);
  r.scanCounted = lbl.some(t => t.indexOf('SCAN CARGO (0/2)') >= 0);
  const sc = MLOG.objs.filter(o=>String(o.kurz||'')==='Scan cargo').pop();
  r.scanKeepsCol = !!sc && sc.col === 'none';
  r.scanHasNoColour = !!sc && objBarColour(sc) === null;
  r.freightersRed = colOf('SHIVAN FREIGHTERS') === MARK_COL.DESTROY;
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

// ── F173: STR round 1, missions 35 to 39 ─────────────────────────────────
// Each mission is played down every way it can end, and what an idle player
// reaches is measured and reported (Silvio judges the balance in the game).
// Against v411 every one of these fails: 35 to 39 were the old NTF missions.
const STR_MAIN = `const main = ()=>MLOG.objs.find(o=>!o.side);
  const side = k=>MLOG.objs.filter(o=>o.side===k);
  const keep = ids=>{ for(const id of ids) for(const u of byId(id)){ u.hp = u.maxHp; if(u.subs) for(const s of u.subs){ s.dead=false; s.hp=s.maxHp; } } };
  const kill = ids=>{ for(const id of ids) for(const u of byId(id)) u.hp = 0; };`;

scenario('F173 M35: the witnesses, the Krios and the runners', 'm=33', `
  ${STR_MAIN}
  const r = {};
  FS.step(200);
  r.strand = currentEra==='str' && missionOrig===1;
  r.herc = player.ship==='fiherc';
  r.kriosRearms = !!byId('KR')[0] && homeShipOnField();
  r.feud = waveFeud===true;
  const W = ['AM','PS','PH','AR','PI','LE','GE','ZE','TH'];
  r.nineteenWitnesses = W.reduce((n,id)=>n+byId(id).length+spawnQ.filter(q=>q.uid===id).length, 0) === 19;
  r.renegadesAreTerran = byId('ZE').every(e=>e.faction==='ntf') && byId('LE').every(e=>e.faction==='hol');
  r.noKamikaze = !enemies.some(e=>ramsOnContact(e));
  r.terranCallsOnly = allyFacOn('terran') && !allyFacOn('vasudan');
  r.wingmen = allies.filter(a=>a.uid==='A2').length === 3;
  r.witnessButton = !!main() && main().kurz==='Witnesses' && main().soll===19;
  // v413: buttons of their own, not pointers - a pointer never turns green.
  r.twoRunnerButtons = side('neben').filter(o=>o.kurz==='Aries'||o.kurz==='Pisces').length === 2;
  const ar = byId('AR')[0], fe = byId('FE')[0], pi = byId('PI')[0];
  const d0 = Math.hypot(ar.x-fe.x, ar.y-fe.y), x0 = pi.x;
  FS.step(500); keep(['AR','PI']);
  r.ariesClosesPxPerSec = Math.round((d0 - Math.hypot(ar.x-fe.x, ar.y-fe.y))/5*10)/10;
  r.piscesPxPerSec = Math.round((pi.x - x0)/5*10)/10;
  // in mission units (the field is FIELD_K times the 800 of the screen)
  r.bothSlow = r.ariesClosesPxPerSec/FIELD_K < 15 && r.piscesPxPerSec/FIELD_K < 10;
  return r;`);

scenario('F173 M35: every witness down - success', 'm=33', `
  ${STR_MAIN}
  const r = {};
  FS.step(100);
  const t = FS.until(()=>waveOver, 6000, false, true);
  r.ends = t >= 0;
  r.success = !!main() && main().st==='done';
  r.noDestroyers = !byId('IN').length && !EV_SEEN['IN'];
  // Silvio, 3.12.2026: "Pisces und Aries werden nie gruen, wenn sie
  // zerstoert wurden" - both buttons green once they are down.
  const b = k=>MLOG.objs.find(o=>o.kurz===k);
  r.ariesGreen = !!b('Aries') && b('Aries').st==='done';
  r.piscesGreen = !!b('Pisces') && b('Pisces').st==='done';
  return r;`);

scenario('F173 M35: the Aries reports - failure', 'm=33', `
  ${STR_MAIN}
  const r = {};
  FS.step(50); kill(['PI']);
  // The wingmen go for her too; a volley between two keeps can take her,
  // so she is made proof against it for this run.
  for(const u of byId('AR')) u.invuln = true;
  let k = 0;
  for(; k<30000 && !EV_DOCK['AR']; k+=20){ keep(['AR']); FS.step(20); }
  r.ariesDockedAtSec = EV_DOCK['AR'] ? Math.round(k/TICK_HZ) : -1;
  r.givesTheFieldTime = r.ariesDockedAtSec >= 40;
  r.failure = !!main() && main().st==='fail';
  r.ariesRed = (MLOG.objs.find(o=>o.kurz==='Aries')||{}).st==='fail';
  FS.step(400);
  r.destroyersAnswer = !!EV_SEEN['IN'] && !!EV_SEEN['VG'];
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F173 M35: the Pisces reaches the node - failure', 'm=33', `
  ${STR_MAIN}
  const r = {};
  FS.step(50); kill(['AR']);
  let k = 0;
  for(; k<40000 && !EV_LEFT['PI']; k+=20){ keep(['PI']); FS.step(20); }
  r.piscesOutAtSec = EV_LEFT['PI'] ? Math.round(k/TICK_HZ) : -1;
  r.givesTheFieldTime = r.piscesOutAtSec >= 40;
  r.failure = !!main() && main().st==='fail';
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F173 M35: an idle player (measured)', 'm=33', `
  ${STR_MAIN}
  const r = {};
  let k = 0;
  for(; k<40000 && !waveOver; k++){ player.invT = 999; FS.step(1); }
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.result = main() ? main().st : 'none';
  r.witnessesDown = countShipsDown('AM+PS+PH+AR+PI+LE+GE+ZE+TH');
  r.ends = waveOver;
  return r;`);

scenario('F173 M36: the Einstein hidden until the Dragons find her', 'm=34', `
  ${STR_MAIN}
  const r = {};
  FS.until(()=>enemies.some(e=>e.faction==='shivan' && !(e.warp>0)), 2000);
  const ei = byId('EI')[0], cb = byId('CB')[0];
  r.strand = currentEra==='str' && missionOrig===2;
  r.einsteinHidden = !!ei && ei.hidden===true && !canLockOn(ei) && !tgtCan(ei) && !EV_MARK['EI'];
  r.cheopsIsScenery = !!cb && cb.hidden===true && !tgtCan(cb);
  r.imhotepModel = !!byId('CH')[0] && byId('CH')[0].img==='scimhotep';
  const sh = enemies.find(e=>e.faction==='shivan');
  r.shivansDoNotSeeHer = !!sh && nearestOf(allies, sh, 'large') !== ei && nearestOf(allies, sh, 'any') !== ei;
  r.convoyButton = !!main() && main().kurz==='Convoy' && main().soll===5;
  r.noPodButtonYet = !side('neben').length;
  const t = FS.until(()=>byId('BR').length>0, 20000, true);
  FS.step(20);
  r.dragonsComeAtSec = t>=0 ? Math.round((t+300)/TICK_HZ) : -1;
  r.sheComesUp = !ei.hidden && canLockOn(ei) && EV_MARK['EI']==='protect';
  // v414 (Silvio, 3.12.2026): the pods' button waits for the pods.
  r.noPodButtonYet = !side('neben').some(o=>o.kurz==='Einstein pods');
  r.dragonsHuntHer = waveHunt==='EI';
  return r;`);

scenario('F173 M36: below a quarter she sends her pods', 'm=34', `
  ${STR_MAIN}
  const r = {};
  FS.until(()=>byId('BR').length>0, 20000, true);
  FS.step(20);
  const ei = byId('EI')[0];
  ei.hp = Math.round(ei.maxHp*0.2);
  FS.step(30);
  const p = byId('P1').concat(byId('P2'));
  r.twoPodsBesideHer = p.length===2 && p.every(q=>Math.hypot(q.x-ei.x, q.y-ei.y) < 120*FIELD_K);
  let k = 0;
  // v417: the end now waits for her end, which the Shivans bring - so they
  // are not swept away here, only the pods and the convoy kept whole.
  for(; k<30000 && !waveOver; k+=20){ keep(['P1','P2','CH','T1','T2','I1','I2']); FS.step(20); }
  r.ends = waveOver;
  r.podsThrough = countLeft('P1+P2');
  r.convoyWhole = !!main() && main().st==='done';
  r.podButtonGreen = side('neben').some(o=>o.st==='done');
  return r;`);

scenario('F173 M36: the convoy lost - failure', 'm=34', `
  ${STR_MAIN}
  const r = {};
  FS.step(300);
  kill(['CH','T1','T2','I1','I2']);
  FS.until(()=>!!main() && main().st!=='open', 2000);
  r.failure = !!main() && main().st==='fail';
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F173 M36: an idle player (measured)', 'm=34', `
  ${STR_MAIN}
  const r = {};
  let k = 0;
  // Measured: without the player the Dragons' forerunners are never shot
  // down, so the waves stop at the first Dragon and the mission waits. It
  // has to be the player who moves it on; the convoy must still be there.
  for(; k<30000 && !waveOver; k+=20){ player.invT = 999; FS.step(20); }
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.result = main() ? main().st : 'none';
  r.convoyLeft = countAlive('CH+T1+T2+I1+I2');
  r.podsThrough = countLeft('P1+P2');
  r.convoyStillThere = r.convoyLeft > 0;
  return r;`);

scenario('F173 M37: each pod lands in her own destroyer', 'm=35', `
  ${STR_MAIN}
  const r = {};
  FS.step(200);
  r.strand = currentEra==='str' && missionOrig===3;
  r.podsWait = byId('P1').length===1 && byId('P2').length===1;
  r.noRearmYet = !homeShipOnField();
  let k = 0;
  for(; k<40000 && !(EV_LEFT['P1'] && EV_LEFT['P2']); k+=20){ keep(['P1','P2','RE','KR']); FS.killSmall(); FS.step(20); }
  r.bothLandedAtSec = (EV_LEFT['P1'] && EV_LEFT['P2']) ? Math.round((k+200)/TICK_HZ) : -1;
  r.repulseAndKrios = !!EV_SEEN['RE'] && !!EV_SEEN['KR'];
  r.kriosRearms = homeShipOnField();
  r.buttons = side('neben').some(o=>o.kurz==='Repulse') && side('neben').some(o=>o.kurz==='Krios');
  for(k=0; k<30000 && !waveOver; k+=20){ keep(['RE','KR']); FS.killSmall(); FS.step(20); }
  r.ends = waveOver;
  r.success = !!main() && main().st==='done';
  return r;`);

scenario('F173 M37: both pods lost - failure', 'm=35', `
  ${STR_MAIN}
  const r = {};
  FS.step(200);
  kill(['P1','P2']);
  FS.until(()=>!!main() && main().st!=='open', 2000);
  r.failure = !!main() && main().st==='fail';
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F173 M37: an idle player (measured)', 'm=35', `
  ${STR_MAIN}
  const r = {};
  let k = 0, reMin = 1, krMin = 1;
  for(; k<40000 && !waveOver; k++){
    player.invT = 999; FS.step(1);
    const re = byId('RE')[0], kr = byId('KR')[0];
    if(re) reMin = Math.min(reMin, re.hp/re.maxHp);
    if(kr) krMin = Math.min(krMin, kr.hp/kr.maxHp);
    if(EV_SEEN['RE'] && !re) reMin = 0;
    if(EV_SEEN['KR'] && !kr) krMin = 0;
  }
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.result = main() ? main().st : 'none';
  r.podsLanded = countLeft('P1+P2');
  r.repulseLowestHull = Math.round(reMin*100) + ' %';
  r.kriosLowestHull = Math.round(krMin*100) + ' %';
  r.ends = waveOver;
  return r;`);

scenario('F173 M38: the freighters set their cargo down at the Rosetta', 'm=36', `
  ${STR_MAIN}
  const r = {};
  FS.step(100);
  r.strand = currentEra==='str' && missionOrig===4;
  r.cargoRides = byId('C1')[0] && byId('C1')[0].rideId==='I1';
  // Silvio (3.12.2026, v418 'ich sehe keine Besserung'): the TAC 1 must lie
  // in the Chronos' bay, not on her blocks - the scale the game really draws
  // her at, measured against the bay (big:0.6 never reached our cargo).
  { const c = byId('C1')[0], ic = IMGS['fctac1'];
    const b = c && ic ? c.sc/(hullWidth('fctac1')/ic.width) : 0;
    r.cargoScale = Math.round(b*100)/100;
    r.cargoInTheBay = b > 0 && dkPairInfo('frchronos', 'fctac1', b).gap < 2; }
  let k = 0;
  for(; k<40000 && !(EV_DOCK['I1'] && EV_DOCK['I2']); k+=20){ keep(['AD','I1','I2','C1','C2']); FS.killSmall(); FS.step(20); }
  r.bothAtTheRosettaAtSec = (EV_DOCK['I1'] && EV_DOCK['I2']) ? Math.round((k+100)/TICK_HZ) : -1;
  const ro = byId('RO')[0], c1 = byId('C1')[0], c2 = byId('C2')[0], f1 = byId('I1')[0];
  r.cargoSetDown = !!c1 && !!c2 && !c1.rideId && !c2.rideId && c1.still && c2.still;
  r.cargoBesideHer = !!ro && !!c1 && Math.hypot(c1.x-ro.x, c1.y-ro.y) < 260*FIELD_K;
  // Silvio, 3.12.2026: she stops, sinks clear of the cargo, then goes on.
  const cx = c1.x, cy = c1.y, fx = f1.x, fy = f1.y;
  let sinkSteps = 0, sideways = 0;
  for(let j=0; j<2000 && f1._dkOut; j++){ FS.step(1); sinkSteps++; sideways = Math.max(sideways, Math.abs(f1.x-fx)); }
  r.sankBy = Math.round(f1.y - fy);
  r.sinksStraightDown = sinkSteps > 30 && f1.y > fy + 10 && sideways < 1;
  r.cargoDidNotMove = Math.hypot(c1.x-cx, c1.y-cy) < 0.5;
  // F177 (v426): she flies like a fighter - lying the Rosetta's way
  // (left), she comes round in a curve, nose first, towards the right
  // ('raus' 7 s after she docked jumps her out); no longer sliding right
  // with her nose to the left
  const x1 = f1.x, y1 = f1.y;
  FS.until(()=>f1.warpOut > 0 || f1.x > x1 + 2*FIELD_K, 1500, false);
  r.thenGoesOn = Math.cos(f1.head) > 0 && Math.hypot(f1.x - x1, f1.y - y1) > FIELD_K;
  // Silvio (3.12.2026, v419): "fliegen sie mit Ultraspeed" - she goes on
  // at a freighter's pace (the field-scaled step of an unset cross, 0.38).
  r.paceAfter = Math.round(f1.crossing/FIELD_K*100)/100;
  r.freighterPace = Math.abs(f1.crossing) <= 0.5*FIELD_K && Math.abs(f1.crossing) >= 0.03*FIELD_K;
  for(k=0; k<3000 && !(EV_LEFT['I1'] && EV_LEFT['I2']); k+=20){ keep(['AD','I1','I2']); FS.killSmall(); FS.step(20); }
  r.freightersGone = !!EV_LEFT['I1'] && !!EV_LEFT['I2'];
  r.freightersGoneAfterSec = Math.round(k/TICK_HZ);
  r.cargoStays = byId('C1').length===1 && byId('C2').length===1 && !EV_LEFT['C1'];
  // Silvio's card (3.12.2026): no Shivan left and both freighters done -
  // the Adamant jumps at once instead of crossing on.
  for(k=0; k<6000 && !EV_LEFT['AD']; k+=20){ keep(['AD']); FS.killSmall(); FS.step(20); }
  r.adamantJumpsAfterSec = EV_LEFT['AD'] ? Math.round(k/TICK_HZ) : -1;
  r.adamantNoWait = r.adamantJumpsAfterSec >= 0 && r.adamantJumpsAfterSec <= 30;
  for(k=0; k<40000 && !waveOver; k+=20){ keep(['AD']); FS.killSmall(); FS.step(20); }
  // Silvio (3.12.2026): the Rosetta "sollte gar nicht rauswarpen", and the
  // cargo set down for her stays with her.
  r.ends = waveOver;
  r.convoyThrough = countLeft('AD+I1+I2');
  r.success = !!main() && main().st==='done';
  r.hostilesTallied = side('neben').some(o=>o.kurz==='Hostiles' && o.soll===16);
  // checked while the field is still up (the jump-out takes some 3 s)
  for(let j=0;j<300;j++){ FS.step(1); if(byId('RO')[0] && byId('RO')[0].warpOut) break; }
  r.rosettaStays = byId('RO').length===1 && !byId('RO')[0].warpOut && !EV_LEFT['RO'];
  r.cargoStaysAtTheEnd = byId('C1').length===1 && byId('C2').length===1 && !byId('C1')[0].warpOut;
  return r;`);

scenario('F173 M38: the new bomber can be scanned for the bonus', 'm=36', `
  ${STR_MAIN}
  const r = {};
  FS.until(()=>byId('AS').length>0 && !(byId('AS')[0].warp>0), 3000);
  const s = byId('AS')[0];
  r.seraphim = !!s && s.img==='boseraphim' && s.scan===true;
  r.bonusButton = side('bonus').some(o=>o.kurz==='Scan Seraphim' && o.col==='none');
  if(s){ s.scanned = true; FS.step(20); }
  // Silvio, 3.12.2026: scanned, then shot down - the log said she was lost
  // unscanned.
  if(s){ s.hp = 0; FS.step(300); }
  r.noLostUnscannedLine = !MLOG.log.some(l=>/LOST UNSCANNED/.test(l.txt));
  r.bonusOk = side('bonus').some(o=>o.st==='done');
  return r;`);

scenario('F173 M38: an idle player (measured)', 'm=36', `
  ${STR_MAIN}
  const r = {};
  let k = 0;
  for(; k<40000 && !waveOver; k++){ player.invT = 999; FS.step(1); }
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.result = main() ? main().st : 'none';
  r.convoyThrough = countLeft('AD+I1+I2');
  r.ends = waveOver;
  return r;`);

scenario('F173 M39: five alike Chronos, told apart by the scan', 'm=37', `
  ${STR_MAIN}
  const r = {};
  FS.until(()=>byId('K1').length>0, 8000, true);
  FS.step(20);
  const F = ['I1','CU','I2','KF','K1'].map(id=>byId(id)[0]);
  r.allFive = F.every(f=>!!f && f.img==='frchronos' && f.scan===true);
  r.allLookNeutral = F.every(f=>neutralLike(f));
  r.piratesHeld = byId('CU')[0].scanLock===true && byId('KF')[0].scanLock===true;
  r.oursSpared = ['I1','I2','K1'].every(id=>byId(id)[0].spare===true);
  r.scanButton = side('tipp').some(o=>o.kurz==='Scan freighters' && o.soll===5 && o.col==='none');
  const cu = byId('CU')[0]; cu.scanned = true; FS.step(20);
  r.scannedPirateTurnsRed = EV_MARK['CU']==='destroy' && !cu.noTarget;
  const i1 = byId('I1')[0]; if(i1){ i1.scanned = true; FS.step(20); }
  r.scannedFreighterOurs = EV_MARK['I1']==='protect';
  // Silvio (4.12.2026): a scanned freighter stays counted when it is shot
  // down - the button read one short ("ich scheine immer einen zu
  // uebersehen").
  r.countAfterScans = countScanned('I1+CU+I2+KF+K1');
  if(cu){ cu.hp = 0; FS.step(60); }
  r.countAfterTheKill = countScanned('I1+CU+I2+KF+K1');
  r.scanStaysCounted = r.countAfterScans === 2 && r.countAfterTheKill === 2;
  // Silvio (3.12.2026): the TAC 1 fits the Chronos' bay here too.
  r.cargoInTheBay = ['C1','C2','C3','C4'].every(id=>{ const c = byId(id)[0], ic = IMGS['fctac1'];
    const b = c && ic ? c.sc/(hullWidth('fctac1')/ic.width) : 0;
    return b > 0 && dkPairInfo('frchronos', 'fctac1', b).gap < 2; });
  return r;`);

scenario('F173 M39: ours carry the cargo off, the pirates steal it', 'm=37', `
  ${STR_MAIN}
  const r = {};
  let k = 0;
  // Silvio (3.12.2026): "Drehung beider Dinge sollte immer einheitlich
  // sein" - when a Chronos turns round with her container, both yaw the
  // same way: the container's long axis stays along hers (mod a half turn,
  // a container looks the same from both ends).
  const L = {head:{size:[1,1,1], ext:1}};
  const yawOf = e=>{ const m = f3dMat(e, 0, 0, L); return Math.atan2(-m[2], m[0]); };
  // F177 (v426): she no longer turns round on the spot (turnP) but in a
  // curve, nose first, and rolls out of the mirrored pose (frRollP). The
  // container keeps the lie it had on her the whole way: the angle between
  // the two long axes (mod a half turn) stays what it was when she took it.
  const axisOf = e=>{ const m = f3dMat(e, 0, 0, L), n = Math.hypot(m[0], m[1], m[2]) || 1; return [m[0]/n, m[1]/n, m[2]/n]; };
  const lie = new Map(), hd = new Map();
  let turnOff = -1, turnSeen = 0;
  for(; k<40000 && !waveOver; k+=1){
    if(k%20===0){ keep(['I1','I2','K1','KF','CU','C1','C2','C3','C4']); FS.killSmall(); }
    if(k%20===0) FS.step(1); else { player.hp = player.maxHp; player.sh = player.maxSh; update(); }
    for(const f of allies.concat(enemies)){
      const c = f.dockedTo;
      if(!c || f.head == null){ lie.delete(f); continue; }
      const a = axisOf(f), b = axisOf(c);
      const d = Math.acos(Math.min(1, Math.abs(a[0]*b[0] + a[1]*b[1] + a[2]*b[2])));
      if(!lie.has(f)) lie.set(f, d);
      const h0 = hd.get(f); hd.set(f, f.head);
      if(h0 == null || Math.abs(f.head - h0) < 1e-4) continue;   // only while she turns
      turnOff = Math.max(turnOff, Math.abs(d - lie.get(f))); turnSeen++;
    }
  }
  r.turnsSeen = turnSeen;
  r.cargoTurnsWithHerDeg = Math.round(turnOff*180/Math.PI);
  r.cargoTurnsWithHer = turnSeen > 0 && turnOff < 0.05;
  r.ends = waveOver;
  r.secured = countSecured('C1+C2+C3+C4');
  r.stolen = ['C1','C2','C3','C4'].filter(id=>EV_FLAG['stolen:'+id]).join('+');
  r.cutlassStoleC4 = !!EV_FLAG['stolen:C4'];
  r.reinforcements = !!EV_SEEN['IA'] && !!EV_SEEN['PY'];
  r.partial = !!main() && main().st==='part';
  r.endedAtSec = Math.round(k/TICK_HZ);
  // Silvio (4.12.2026): "Was heisst Iota 1 und 2 escaped? Warum ist das als
  // rot markiert?" - ours leave with their cargo in green, not as enemies
  // that got away; "warum warpt die Verstaerkung ... raus statt im Feld zu
  // bleiben?" - Iapetus, Python and Leto stay.
  r.oursNotEscaped = !MLOG.log.some(l=>/IOTA.*ESCAPED/.test(l.txt||''));
  r.oursLeftInGreen = MLOG.log.some(l=>/IOTA 1 JUMPED OUT WITH HER CARGO/.test(l.txt||'') && l.tone!=='bad');
  for(let j=0;j<300;j++){ FS.step(1); if(['IA','PY','LE'].some(id=>byId(id)[0] && byId(id)[0].warpOut)) break; }
  r.reinforcementsStay = ['IA','PY','LE'].every(id=>byId(id).length===1 && !byId(id)[0].warpOut && !EV_LEFT[id]);
  return r;`);

scenario('F173 M39: a pirate shot down lets go of the container', 'm=37', `
  ${STR_MAIN}
  const r = {};
  const c4 = ()=>byId('C4')[0];
  const t = FS.until(()=>{ keep(['CU','C4']); return !!c4() && !!c4().carrier; }, 20000, true);
  r.cutlassTakesIt = t >= 0 && c4().carrier.uid==='CU';
  kill(['CU']);
  FS.step(400);
  r.containerFree = !!c4() && !c4().carrier && !c4().carried;
  r.notStolen = !EV_FLAG['stolen:C4'];
  for(let k=0; k<40000 && !waveOver; k+=20){ keep(['I1','I2','K1','C1','C2','C3','C4']); FS.killSmall();
    for(const id of ['KF']) for(const u of byId(id)) u.hp = 0;
    FS.step(20); }
  r.ends = waveOver;
  r.securedAtTheEnd = countSecured('C1+C2+C3+C4');
  r.allFour = r.securedAtTheEnd === 4 && !!main() && main().st==='done';
  return r;`);

scenario('F173 M39: more than half lost is a failure', 'm=37', `
  const r = {};
  const o = {soll:4, zaehl:'gesichert', zu:'C1+C2+C3+C4', teil:2};
  EV_FLAG = {};
  r.noneIsFailure = objEndState(o)==='fail';
  EV_FLAG['secured:C1'] = true;
  r.oneIsFailure = objEndState(o)==='fail';
  EV_FLAG['secured:C2'] = true;
  r.twoIsPartial = objEndState(o)==='part';
  EV_FLAG['secured:C3'] = true; EV_FLAG['secured:C4'] = true;
  r.fourIsSuccess = objEndState(o)==='done';
  return r;`);

scenario('F173 M39: an idle player (measured)', 'm=37', `
  ${STR_MAIN}
  const r = {};
  let k = 0;
  for(; k<45000 && !waveOver; k++){ player.invT = 999; FS.step(1); }
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.result = main() ? main().st : 'none';
  r.secured = countSecured('C1+C2+C3+C4');
  r.podsThrough = countLeft('E1+E2+E3+E4');
  r.ends = waveOver;
  return r;`);


// F192: every mission M1..M51 played to its end by an all-killing player,
// watching only the buttons. Run with BTN_ALL=1 (not part of checks.sh).
if(process.env.BTN_ALL){
  const lo = +(process.env.BTN_FROM||1), hi = +(process.env.BTN_TO||51);
  for(let m=lo;m<=hi;m++) scenario('F192 alle M'+m, 'm='+m, `
    const r = {}, since = {}, stuck = [];
    const chk = () => {
      for(const o of MLOG.objs){
        const k = o.txt+'|'+o.zu;
        if(o.st !== 'open' || !o.zu || o.side==='ruf' || o.side==='tipp' || o.side==='uhr' || String(o.zu)==='*') continue;
        const ids = String(o.zu).split('+');
        const gone = ids.every(id => evSeen(id) && !byId(id).length && !EV_REPL[id] && !spawnQ.some(q=>q.uid===id));
        if(!gone){ delete since[k]; continue; }
        if(since[k]==null) since[k] = MLOG.t;
        else if(MLOG.t - since[k] > 120 && !stuck.some(x=>x.startsWith(k))) stuck.push(k+' ('+ids.map(i=>EV_MARK[i]||'-').join('+')+(o.col==='none'?',scan':'')+(o.soll?',tally':'')+')');
      }
      return waveOver;
    };
    FS.step(30);
    const t = FS.until(chk, 60000, true, true);
    r.ended = t >= 0 || waveOver;
    r.stuckOpen = stuck;
    r.openAtEnd = MLOG.objs.filter(o=>o.st==='open' && o.side!=='ruf' && o.side!=='tipp' && o.side!=='uhr').map(o=>o.txt);
    r.buttonLog = PL ? PL.events.filter(e=>/BUTTON/.test(e.txt)).map(e=>Math.round(e.t/TICK_HZ)+'s '+e.txt) : null;
    r.final = MLOG.objs.map(o=>(o.kurz||o.txt).slice(0,24)+':'+o.st+(o.auto?'*':''));
    return r;`);
}

(async()=>{
  const browser = await chromium.launch();
  let fails = 0;
  const only = process.argv[4];
  for(const sc of scenarios){
    if(only && sc.name.indexOf(only)<0) continue;
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', e=>errs.push(String(e.message||e)));
    await page.goto('file://' + tmp + '?' + sc.query);
    await page.waitForTimeout(300);
    let res;
    try{
      res = await page.evaluate(HELPERS + `\nFS.fakeImages();` + (sc.noLaunch ? '' : ' launchGame();') + `\n(async function(){${sc.body}})()`);
    }catch(e){ res = null; errs.push(String(e.message||e)); }
    console.log(sc.name + '  (?' + sc.query + ')');
    if(res) for(const [k,v] of Object.entries(res)){
      const good = (typeof v==='boolean') ? v : true;
      if(!good) fails++;
      console.log((good ? '  ok    ' : '  FAIL  ') + k + (typeof v==='boolean' ? '' : ' = ' + JSON.stringify(v)));
    }
    if(errs.length){ fails++; console.log('  FAIL  page errors:\n    ' + errs.slice(0,4).join('\n    ')); }
    await page.close();
  }
  await browser.close();
  fs.unlinkSync(tmp);
  console.log('\n' + (fails ? fails + ' FAILED' : 'all passed'));
  process.exit(fails ? 1 : 0);
})();

// ── F149 round 5 (v382): briefing and objective buttons on M21 to M25.
// Also the two rules Silvio added on 27.11.2026: Arjuna 1 stands still the
// moment she is at the hull floor, whatever the Shakti is doing, and the
// Eva can lose her navigation so she cannot jump out. ──
const accept = `draw();
  const _bb = window._briefBtnRect;
  if(_bb) pointerConsumed({x:_bb.x + _bb.w/2, y:_bb.y + _bb.h/2});`;

scenario('F149 v382 M21 Enter the Dragon: depot counted, Arjuna 1 stops at the floor', 'm=19', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.fourOrdersListed = ((SCRIPT_WAVES[21].brief||{}).ziele||[]).length === 4;
  ${accept}
  FS.step(5*TICK_HZ);
  draw();
  ${colOf}
  const lbl = objBarList().map(objBarLabel);
  r.shaktiRed = colOf('SHAKTI') === MARK_COL.DESTROY;
  r.depotCounted = lbl.some(t => t.indexOf('DEPOT (0/3)') >= 0);
  ${fitAll}
  r.nothingCut = !_cut;
  // Silvio, 27.11.2026: she stands still at the floor even while the Shakti
  // is alive - and the Charon still waits for the Shakti.
  FS.until(()=>{ player.invT = 999; for(const e of byId('DR')){ e.hp = e.maxHp*0.05; }
                 return ((byId('DR')[0]||{}).scenery === true); }, 9000, false);
  r.dragonStopped = ((byId('DR')[0]||{}).scenery === true) && byId('SH').length > 0;
  r.charonWaits = byId('CH').length === 0;
  FS.until(()=>{ player.invT = 999; FS.killId('SH'); return byId('CH').length > 0; }, 9000, false);
  r.charonCameAfterShakti = byId('CH').length > 0;
  return r;`);

scenario('F149 v382 M22 Playing Judas: three scan orders, the Lucifer counted by point', 'm=20', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  ${accept}
  FS.step(6*TICK_HZ);
  draw();
  ${colOf}
  const lbl = objBarList().map(objBarLabel);
  r.warshipsOrder = lbl.some(t => t.indexOf('SCAN WARSHIPS (0/2)') >= 0);
  r.supplyOrder   = lbl.some(t => t.indexOf('SCAN SUPPLY SHIPS (0/2)') >= 0);
  r.cargoOrder    = lbl.some(t => t.indexOf('SCAN CARGO (0/2)') >= 0);
  r.scansColourless = colOf('SCAN WARSHIPS') === null && colOf('SCAN CARGO') === null;
  ${fitAll}
  r.nothingCut = !_cut;
  // the two warships read, so the juggernaut comes out of subspace
  FS.until(()=>{ player.invT = 999;
                 for(const id of ['LI','EV']) for(const e of byId(id)) e.scanned = true;
                 return byId('LU').length > 0; }, 9000, false);
  FS.step(3*TICK_HZ);
  draw();
  r.luciferOrder = objBarList().map(objBarLabel).some(t => t.indexOf('SCAN LUCIFER (0/5)') >= 0);
  const lu = byId('LU')[0];
  if(lu && lu.subs){ lu.subs[0].scanned = true; lu.subs[1].scanned = true; }
  draw();
  r.luciferCountsPoints = objBarList().map(objBarLabel).some(t => t.indexOf('SCAN LUCIFER (2/5)') >= 0);
  return r;`);

scenario('F149 v382 M23 Evangelist: the jump node stands, weapons then navigation', 'm=21', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.nodeInField = (typeof MISSION_NODES !== 'undefined') && MISSION_NODES.length === 1;
  ${accept}
  FS.step(5*TICK_HZ);
  draw();
  ${colOf}
  const lbl = objBarList().map(objBarLabel);
  r.twoOrders = lbl.indexOf('EVA') >= 0 && lbl.indexOf('EVA WEAPONS') >= 0;
  const ev0 = (window._objBtns||[]).find(x=>String(x.o.kurz)==='Eva');
  r.evaRed = ev0 ? objBarColour(ev0.o) === MARK_COL.DESTROY : false;
  r.weaponsYellow = colOf('EVA WEAPONS') === MARK_COL.DISABLE;
  for(const e of byId('EV')) for(const s of (e.subs||[])) if(s.id === 'weapons') s.dead = true;
  FS.step(4*TICK_HZ);
  draw();
  r.navOrder = objBarList().map(objBarLabel).indexOf('EVA NAVIGATION') >= 0;
  r.navYellow = colOf('EVA NAVIGATION') === MARK_COL.DISABLE;
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

scenario('F149 v382 M24 Doomsday: the wings in red, the pods counted when they launch', 'm=22', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.oneOrderListed = ((SCRIPT_WAVES[24].brief||{}).ziele||[]).length === 1;
  ${accept}
  FS.step(4*TICK_HZ);
  draw();
  ${colOf}
  r.wingsRed = colOf('SHIVAN WINGS') === MARK_COL.DESTROY;
  FS.until(()=>{ player.invT = 999; for(const e of byId('GA')) e.hp = e.maxHp*0.5;
                 return byId('H1').length > 0; }, 12000, false);
  FS.step(2*TICK_HZ);
  draw();
  r.podsCounted = objBarList().map(objBarLabel).some(t => t.indexOf('ESCAPE PODS (0/5)') >= 0);
  r.podsBlue = colOf('ESCAPE PODS') === MARK_COL.PROTECT;
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

scenario('F149 v382 M25 The Fall of Vasuda Prime: one order, fourteen refugees counted', 'm=23', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.oneOrderListed = ((SCRIPT_WAVES[25].brief||{}).ziele||[]).length === 1;
  ${accept}
  FS.step(26*TICK_HZ);
  draw();
  ${colOf}
  r.refugeesCounted = objBarList().map(objBarLabel).some(t => t.indexOf('REFUGEES (0/14)') >= 0);
  r.refugeesBlue = colOf('REFUGEES') === MARK_COL.PROTECT;
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

// F149 round 6 (v383): M26, M27, M29 get their briefing and their buttons,
// and M28's two buttons are renamed - the colour carries the verb, so the
// label is the target alone (F151).
scenario('F149 v383 M26 Exodus: convoy counted in blue, the hunters a red pointer', 'm=24', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.oneOrderListed = ((SCRIPT_WAVES[26].brief||{}).ziele||[]).length === 1;
  ${accept}
  FS.step(20*TICK_HZ);
  draw();
  ${colOf}
  const _labs = objBarList().map(objBarLabel);
  r.convoyCounted = _labs.some(t => /^VASUDAN CONVOYS \\(0\\/6\\)$/.test(t));
  r.convoyBlue = colOf('VASUDAN CONVOYS') === MARK_COL.PROTECT;
  r.hunterRed = colOf('SHIVAN FORCES') === MARK_COL.DESTROY;
  // The pointer is no order: it never shows up in the pause screen.
  r.hunterNotAnOrder = MLOG.objs.filter(o => String(o.kurz||'') === 'Shivan forces')
                                .every(o => o.side === 'tipp');
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

scenario('F149 v383 M27 Last Hope: four orders, and each result settles its own', 'm=25', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.oneOrderListed = ((SCRIPT_WAVES[27].brief||{}).ziele||[]).length === 1;
  ${accept}
  FS.step(12*TICK_HZ);
  draw();
  ${colOf}
  let _labs = objBarList().map(objBarLabel);
  r.hopeListed = _labs.indexOf('PVD HOPE') >= 0;
  r.isisListed = _labs.indexOf('PVT ISIS') >= 0;
  r.mecrossListed = _labs.indexOf('PVC MECROSS') >= 0;
  r.hopeBlue = colOf('PVD HOPE') === MARK_COL.PROTECT;
  r.isisBlue = colOf('PVT ISIS') === MARK_COL.PROTECT;
  r.mecrossBlue = colOf('PVC MECROSS') === MARK_COL.PROTECT;
  // The Shivan cruiser comes at second 55. Hold the player alive and the
  // Hope hurt, so the repair cannot finish and end the mission first.
  // The Hope stays hurt so the repair cannot finish and end the mission,
  // and the Isis and the Mecross are held alive - left to chance one of
  // them dies in some runs, their order settles early and the run means
  // nothing (seen in a batch run of v384).
  FS.until(()=>{ player.invT = 999;
                 for(const a of allies){
                   if(a.uid === 'HO') a.hp = a.maxHp*0.35;
                   if(a.uid === 'IS' || a.uid === 'ME'){ a.hp = a.maxHp; a.shield = a.maxShield || a.shield; }
                 }
                 // out of her vortex and holdable - that is the very test
                 // objBarTarget makes before it reads her job colour
                 return byId('LI').some(u => tgtCan(u));
               }, 20000, false);
  draw();
  _labs = objBarList().map(objBarLabel);
  r.lightningListed = _labs.indexOf('SC LIGHTNING') >= 0;
  r.lightningRed = colOf('SC LIGHTNING') === MARK_COL.DESTROY;
  r.fourOrders = _labs.length === 4;
  ${fitAll}
  r.nothingCut = !_cut;
  // The 'fuer' trap: losing the Isis has to settle HER order, not the one
  // that was opened last (the Lightning).
  ${stOf}
  for(const a of allies) if(a.uid === 'IS'){ a.hp = 0; a.shield = 0; }
  FS.step(4*TICK_HZ);
  draw();
  r.isisFailed = st('PVT ISIS') === 'fail';
  r.lightningStillOpen = st('SC LIGHTNING') === 'open';
  r.mecrossStillOpen = st('PVC MECROSS') === 'open';
  return r;`);

scenario('F149 v383 M28 A Failure to Communicate: both buttons named after their target', 'm=26', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.twoOrdersListed = ((SCRIPT_WAVES[28].brief||{}).ziele||[]).length === 2;
  ${accept}
  FS.step(6*TICK_HZ);
  draw();
  ${colOf}
  const _labs = objBarList().map(objBarLabel);
  r.commListed = _labs.indexOf('AQUILAE COMMUNICATIONS') >= 0;
  r.podsCounted = _labs.indexOf('ESCAPE PODS (0/4)') >= 0;
  // F151: no verb left in either label
  r.noVerbInLabels = _labs.every(t => t.indexOf('PROTECT') < 0);
  r.commBlue = colOf('AQUILAE COMMUNICATIONS') === MARK_COL.PROTECT;
  r.podsBlue = colOf('ESCAPE PODS') === MARK_COL.PROTECT;
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

scenario('F149 v383 M29 Reaching the Zenith: red for the hull, yellow for her radio room', 'm=27', `
  const r = {};
  draw();
  r.briefShown = !!briefOpen && !!window._briefBtnRect;
  r.twoOrdersListed = ((SCRIPT_WAVES[29].brief||{}).ziele||[]).length === 2;
  ${accept}
  FS.step(5*TICK_HZ);
  draw();
  ${colOf}
  const _labs = objBarList().map(objBarLabel);
  r.zenithListed = _labs.indexOf('ZENITH') >= 0;
  r.commsListed = _labs.indexOf('ZENITH COMMUNICATIONS') >= 0;
  // read by exact label - 'ZENITH' is a substring of the other button
  const _bZ = (window._objBtns||[]).find(x => String(x.o.kurz) === 'Zenith');
  r.zenithRed = !!_bZ && objBarColour(_bZ.o) === MARK_COL.DESTROY;
  r.commsYellow = colOf('ZENITH COMMUNICATIONS') === MARK_COL.DISABLE;
  ${fitAll}
  r.nothingCut = !_cut;
  return r;`);

// ── M30 "Running the Gauntlet" (v385) ──────────────────────────────────
// The run is the mission: the two Elysiums take station alongside the
// Rosetta, cast off twelve seconds later and leave through the Altair node.
// Three things can break that, and each has cost a cycle before: a ship held
// on her dock never gets her crossing back ('abdocken'), a protected ship's
// height stays pinned so she can never climb to a node above her (F136), and
// a node run longer than the mission leaves the order open for good (the
// Ptolemy, M13). Hulls are held full here - this is about whether they can
// get there at all, not about surviving the wings. 'throughAt' is the
// measurement: no duration for this mission is stated without it.
scenario('M30 both Omega transports leave through the Altair node', 'm=28', `
  const r = {};
  const om = () => allies.filter(a=>(a.uid==='O1'||a.uid==='O2') && !a.dead);
  const ro = () => allies.filter(a=>a.uid==='RO' && !a.dead)[0];
  const left = [];
  let seen = 0, docked = 0;
  for(let sec=1; sec<=180; sec++){
    FS.step(TICK_HZ);
    for(const a of om()) a.hp = a.maxHp;
    const q = ro(); if(q) q.hp = q.maxHp;
    if(!docked && EV_DOCK['O1'] && EV_DOCK['O2']) docked = sec;
    const n = (typeof countLeft==='function') ? countLeft('O1+O2') : 0;
    if(n > seen){ for(let k=seen;k<n;k++) left.push(sec); seen = n; }
    if(seen >= 2) break;
  }
  r.bothOnStation = docked > 0;
  r.onStationAt = docked + 's';
  r.bothThroughTheNode = seen >= 2;
  r.throughAt = left.join('s ') + 's';
  // Gone, or caught in her vortex by the end of the mission - what must
  // not happen is one still flying about the field.
  r.noneLeftOutside = om().every(a=>a.warpOut>0);
  r.stillOut = om().map(a=>a.uid+' warp '+Math.round(a.warpOut)).join(', ');
  // She goes by herself once both of them are off her (the bonus of the
  // original). Her hull was held full above, so this is the script, not luck.
  FS.step(TICK_HZ*10);
  r.rosettaAway = !ro() && EV_LEFT['RO'] === true;
  r.orderNotFailed = !(objCard && objCard.tone==='fail');
  return r;`);

// Silvio, 28.11.2026: "Die Lucifer sollte reine Kulisse sein. Keines ihrer
// Geschuetze darf feuern, sonst ist die Mission nicht schaffbar." noFire
// covers beams, main guns, turrets and flak alike, and v180 is the reason
// the beams are watched separately: the Sathanas of M78 still lit her
// anti-fighter beams once she was told to hold fire. Her guns are driven
// here by hand, with the bullet list cleared right before each call, so
// anything that comes out is hers and nobody else's. Against a build with
// noFire taken off her again this goes red.
scenario('M30 the Lucifer does not fire a shot', 'm=28', `
  const r = {};
  const lu = () => enemies.filter(e=>e.uid==='LU' && !e.dead)[0];
  let sec = 0;
  while(sec < 120 && !lu()){ FS.step(TICK_HZ); sec++; }
  r.sheIsThere = !!lu();
  r.arrivedAt = sec + 's';
  if(!lu()) return r;
  r.toldNotToFire = lu().noFire === true;
  let beamLit = 0, shots = 0;
  for(let i=0;i<200;i++){
    const q = lu(); if(!q) break;
    if(q.beams) for(const b of q.beams) if(b.state && b.state !== 'idle') beamLit++;
    eBullets.length = 0;
    if(typeof capitalFire === 'function') capitalFire(q);
    if(typeof flakFire === 'function'){ try{ flakFire(q, allies[0]); }catch(_e){} }
    shots += eBullets.length;
    FS.step(10);
  }
  r.beamsStayIdle = beamLit === 0;
  r.beamLit = beamLit;
  r.gunsStaySilent = shots === 0;
  r.shots = shots;
  return r;`);

// Silvio, 28.11.2026, on where she stands: "mit der Nase zum Sprungpunkt
// ausgerichtet, sonst koennte es passieren, dass die Transporter quasi ueber
// ihren Rumpf drueber muessen." Her hull is a sixth of the field wide, so
// this is measured and not judged by eye: the gap between her hull box and
// each transport's, every second of the run. Against a build with her put
// where the Rosetta stands this goes red on neverOverHerHull.
scenario('M30 the transports never cross the Lucifer hull', 'm=28', `
  const r = {};
  const lu = () => enemies.filter(e=>e.uid==='LU' && !e.dead)[0];
  const om = () => allies.filter(a=>(a.uid==='O1'||a.uid==='O2') && !a.dead);
  let minGap = 1e9, overlaps = 0, sawHer = false;
  for(let sec=1; sec<=180; sec++){
    FS.step(TICK_HZ);
    for(const a of om()) a.hp = a.maxHp;
    const e = lu();
    if(e){
      sawHer = true;
      const B = eBox(e);
      for(const a of om()){
        const b = eBox(a);
        const gx = Math.max(B[0] - (b[0]+b[2]), b[0] - (B[0]+B[2]));
        const gy = Math.max(B[1] - (b[1]+b[3]), b[1] - (B[1]+B[3]));
        const g = Math.max(gx, gy);
        if(g < minGap) minGap = g;
        if(gx < 0 && gy < 0) overlaps++;
      }
    }
    if(countLeft('O1+O2') >= 2) break;
  }
  r.sheWasThere = sawHer;
  r.neverOverHerHull = overlaps === 0;
  r.closestGapPx = Math.round(minGap);
  return r;`);

// F156 (v386): off the dock and bound for the node, she turns herself
// (dkFly). The mirror turn must not run on top of it - in v385 it did, and
// Silvio saw her face right again in the middle of her turn and then snap
// left. Against v385 this goes red on noMirrorTurn (149 squashed steps).
scenario('M30 the Omegas come round under their own steering', 'm=28', `
  const r = {};
  const o1 = () => allies.filter(a=>a.uid==='O1' && !a.dead)[0];
  let i = 0;
  while(i < 6000){ FS.step(1); i++; const a = o1(); if(a && a.crossing) break; }
  r.castOff = i < 6000;
  r.castOffAt = Math.round(i/TICK_HZ) + 's';
  let squashed = 0, turning = 0, prev = null;
  for(let k=0;k<900;k++){
    FS.step(1);
    const a = o1(); if(!a) break;
    if(a.turnSq != null) squashed++;
    if(prev != null && Math.abs(a.head - prev) > 1e-6) turning++;
    prev = a.head;
  }
  const a = o1();
  r.noMirrorTurn = squashed === 0;
  r.squashedSteps = squashed;
  r.turnedGradually = turning > 100;
  r.turningSteps = turning;
  // Round at the end: her nose is on her course, which runs to the left.
  r.facesHerCourse = !!a && Math.abs(Math.cos(a.head) + 1) < 0.35;
  return r;`);

// ── M31 Black Omega ───────────────────────────────────────────────────
// The mission's clock is the transports' crossing, so it is measured here
// and not guessed (Silvio, 17.11.2026: no made-up times). Their hulls are
// held full, so what this reads is the script and not a lucky run.
scenario('M31 both Omega transports leave through the Altair node', 'm=29', `
  const r = {};
  const om = () => allies.filter(a=>(a.uid==='O1'||a.uid==='O2') && !a.dead);
  const an = () => enemies.filter(e=>e.uid==='AN' && !e.dead)[0];
  const left = [];
  let seen = 0, leoAt = 0, gunsAt = 0, omAt = 0;
  // The player sits still here, so what this measures is our wings doing
  // the job on their own: the slowest a run can be.
  for(let sec=1; sec<=320; sec++){
    FS.step(TICK_HZ);
    for(const a of om()) a.hp = a.maxHp;
    player.hp = player.maxHp;
    const e = an();
    if(!gunsAt && (!e || (e.subs||[]).some(x=>x.id==='weapons' && x.dead))) gunsAt = sec;
    if(!omAt && om().length) omAt = sec;
    if(!leoAt && enemies.some(x=>x.uid==='LE' && !x.dead)) leoAt = sec;
    const n = (typeof countLeft==='function') ? countLeft('O1+O2') : 0;
    if(n > seen){ for(let k=seen;k<n;k++) left.push(sec); seen = n; }
    if(seen >= 2) break;
  }
  r.gunsOutAt = gunsAt + 's';
  r.transportsInAt = omAt + 's';
  r.bomberWingAt = leoAt + 's';
  r.bothThroughTheNode = seen >= 2;
  r.throughAt = left.join('s ') + 's';
  // The way only opens once her guns are out - that is the mission.
  r.transportsWaitForHer = gunsAt > 0 && omAt > gunsAt;
  // The bomber wing has to be in the field while there is still something
  // to attack, not after the last transport is away.
  r.bomberWingInTime = leoAt > 0 && leoAt < left[left.length-1];
  r.noneLeftOutside = om().every(a=>a.warpOut>0);
  r.orderNotFailed = !(objCard && objCard.tone==='fail');
  return r;`);

// She is 2153 m of hull, a ninth of the field wide, so the gap to the
// transports' lane is measured and not judged by eye (Silvio, 28.11.2026,
// on the Lucifer in M30). Against a build with her put on their lane -
// y:200 instead of y:330 - this goes red on neverOverHerHull.
scenario('M31 the transports never cross the Anvil hull', 'm=29', `
  const r = {};
  const an = () => enemies.filter(e=>e.uid==='AN' && !e.dead)[0];
  const om = () => allies.filter(a=>(a.uid==='O1'||a.uid==='O2') && !a.dead);
  let minGap = 1e9, overlaps = 0, sawHer = false;
  // Her guns are taken at once so the transports are sent in, and her
  // navigation with them: disarmed on its own she jumps out 25 s later
  // (checkDisarmFlee) and would not be in the field to measure against.
  FS.step(TICK_HZ*3);
  {
    const e0 = an();
    if(e0) for(const s of e0.subs) if(s.id==='weapons' || s.id==='navigation'){ s.dead = true; s.hp = 0; }
  }
  for(let sec=1; sec<=240; sec++){
    FS.step(TICK_HZ);
    for(const a of om()) a.hp = a.maxHp;
    player.hp = player.maxHp;
    const e = an();
    if(e){
      sawHer = true;
      e.hp = e.maxHp;
      const B = eBox(e);
      for(const a of om()){
        const b = eBox(a);
        const gx = Math.max(B[0] - (b[0]+b[2]), b[0] - (B[0]+B[2]));
        const gy = Math.max(B[1] - (b[1]+b[3]), b[1] - (B[1]+B[3]));
        const g = Math.max(gx, gy);
        if(g < minGap) minGap = g;
        if(gx < 0 && gy < 0) overlaps++;
      }
    }
    if(countLeft('O1+O2') >= 2) break;
  }
  r.sheWasThere = sawHer;
  r.neverOverHerHull = overlaps === 0;
  r.closestGapPx = Math.round(minGap);
  return r;`);

// Losing her guns starts her own jump clock (checkDisarmFlee), so the
// blockade lifts by itself and the bonus of killing her is gone with her.
// Both ends are written in the mission; this reads that neither leaves an
// order hanging open.
scenario('M31 disarming the Anvil lifts the blockade', 'm=29', `
  const r = {};
  const an = () => enemies.filter(e=>e.uid==='AN' && !e.dead)[0];
  FS.step(TICK_HZ*3);
  const e = an();
  r.sheIsThere = !!e;
  if(!e) return r;
  r.fiveSubs = !!e.subs && e.subs.length === 5;
  for(const s of e.subs) if(s.id==='weapons'){ s.dead = true; s.hp = 0; }
  FS.step(TICK_HZ*2);
  const ord = t => MLOG.objs.filter(o=>new RegExp(t,'i').test(o.txt||''))[0];
  r.disarmOrderDone = !!ord('disarm the anvil') && ord('disarm the anvil').st==='done';
  // She runs within half a minute of losing them.
  let gone = 0;
  for(let sec=1; sec<=60 && !gone; sec++){
    FS.step(TICK_HZ);
    player.hp = player.maxHp;
    if(EV_LEFT['AN'] === true || !an()) gone = sec;
  }
  r.sheWithdraws = gone > 0;
  r.withdrewAfter = gone + 's';
  // Gone through her own node, so the bonus of killing her is lost - and
  // it has to be written off, not left standing open.
  FS.step(TICK_HZ*2);
  r.bonusClosed = !!ord('destroy the anvil') && ord('destroy the anvil').st!=='open';
  r.bonusState = ord('destroy the anvil') ? ord('destroy the anvil').st : '-';
  return r;`);

// F158 (Silvio, 28.11.2026, with a screenshot): he disarmed her at 0:26 and
// killed her at 1:01, and the log said her guns were never silenced. This
// replays exactly that order and goes red on v388.
scenario('F158 M31: an Anvil that was disarmed is never called unsilenced', 'm=29', `
  const r = {};
  const an = () => enemies.filter(e=>e.uid==='AN' && !e.dead)[0];
  FS.step(TICK_HZ*3);
  const e = an();
  r.sheIsThere = !!e;
  if(!e) return r;
  for(const s of e.subs) if(s.id==='weapons'){ s.dead = true; s.hp = 0; }
  FS.step(TICK_HZ*2);
  const line = t => (MLOG.log||[]).some(l=>new RegExp(t,'i').test(l.txt||l.text||String(l)));
  r.disarmLogged = line('anvil is disarmed');
  // And now she dies, with her guns already gone. A capital hull needs
  // her shield down too, or hp=0 alone does not finish her.
  for(const x of enemies) if(x.uid==='AN'){ x.shield = 0; x.hp = 0; }
  FS.step(TICK_HZ*5);
  r.destroyLogged = line('anvil is destroyed');
  r.notCalledUnsilenced = !line('never silenced');
  const ord = t => MLOG.objs.filter(o=>new RegExp(t,'i').test(o.txt||''))[0];
  r.disarmStaysDone = !!ord('disarm the anvil') && ord('disarm the anvil').st==='done';
  r.bonusDone = !!ord('destroy the anvil') && ord('destroy the anvil').st==='done';
  return r;`);

// ── F159 Verstärkung rufen ────────────────────────────────────────────
// Silvio, 28.11.2026: "wenn die Mission eh einen verbündeten Kreuzer oder
// Zerstörer enthält, soll es von Anfang an der Mission schon nicht möglich
// sein, ein Unterstützungsschiff zu rufen." M15's Pegasus only jumps in
// later, so on v389 the menu still answered in the stretch before her and
// this goes red there.

// Silvio, 28.11.2026: "sollten die Reaktionsschiffe abspringen, sobald sie
// das Unterstützungsschiff zerstört haben." M31 brings no capital ship of
// ours, so calling is open there. On v389 the bombers stayed in the field
// and went after the player.
scenario('F159 M31: the answer to a called ship leaves with that ship', 'm=29', `
  const r = {};
  const bb0 = (draw(), window._briefBtnRect);
  if(bb0) pointerConsumed({x:bb0.x + bb0.w/2, y:bb0.y + bb0.h/2});
  FS.step(TICK_HZ);
  score = 900000;
  r.callingIsOpen = allyReady() === true;
  r.called = callAlly('ter_fenris') === true;
  if(!r.called) return r;
  // Found the way the player sees them, not by the new marker: an enemy
  // bomber that belongs to no unit of the mission. Otherwise the test
  // would pass on the old version for want of the marker alone.
  const ans = () => enemies.filter(e=>e.type==='bomber' && !e.uid && !e.dead && !(e.warpOut>0));
  let came = 0;
  for(let sec=1; sec<=90 && !came; sec++){
    FS.step(TICK_HZ);
    player.hp = player.maxHp;
    for(const a of allies) if(!a.small) a.hp = a.maxHp;
    if(ans().length) came = sec;
  }
  r.answerCame = came > 0;
  r.answerAt = came + 's';
  if(!came) return r;
  // Now the ship they came for dies.
  for(let i=allies.length-1;i>=0;i--){ const a = allies[i]; if(!a.small && !a.uid) allies.splice(i,1); }
  let gone = 0;
  for(let sec=1; sec<=30 && !gone; sec++){
    FS.step(TICK_HZ);
    player.hp = player.maxHp;
    if(!ans().length) gone = sec;
  }
  // Not just "eventually": on v389 they drifted off on their own after
  // some 20 s, and those are the seconds the player was being hunted in.
  r.answerLeavesAtOnce = gone > 0 && gone <= 5;
  r.leftAfter = gone + 's';
  r.noneQueued = !spawnQ.some(q=>q.capAns);
  return r;`);

// M23 is the mission Silvio praised for forcing the player to call for help
// (19.11.2026: "der Spieler ist gezwungen, sich Verstärkung zu rufen"). It
// brings no capital ship of ours, so the new rule must leave it alone.
scenario('F159 M23: calling for help is still open where the mission needs it', 'm=21', `
  const r = {};
  const bb0 = (draw(), window._briefBtnRect);
  if(bb0) pointerConsumed({x:bb0.x + bb0.w/2, y:bb0.y + bb0.h/2});
  FS.step(TICK_HZ);
  score = 900000;
  r.menuOpen = waveNoSupport === false;
  r.callWorks = allyReady() === true;
  return r;`);

// -- M32, Clash of the Titans (v391, F160) ------------------------------
// The first capital ship in FS3 that runs for a jump node. Until v390 only
// a ship that crosses at a speed could reach one - tickCrossGuards skips
// anyone without a crossing, and a ship on a clock (crossSecs) has none, so
// she drove straight past her node and left at the field edge. Against v390
// all three of these fail: there mission 32 is still 'The Freight Route'.
scenario('F160 M32 v391 Clash of the Titans: the Bastion jumps out inside her node, end', 'm=30', `
  const r = {};
  const W = SCRIPT_WAVES[32] || {};
  r.isClash = W.name === 'Clash of the Titans';
  r.oneNode = Array.isArray(MISSION_NODES) && MISSION_NODES.length === 1;
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.until(()=>byId('BA').length===1, 3000, false);
  const ba = byId('BA')[0];
  r.bastionBoundForNode = !!ba && ba.toNode === 'DS';
  r.bastionIsTheCarrier = !!ba && ba.home === true;
  // A timed crossing moves her in x alone, so the node has to sit on her
  // line - she cannot climb to one above or below her.
  r.nodeOnHerLine = !!ba && !!MISSION_NODES[0]
                    && Math.abs(ba.y - MISSION_NODES[0].y*FIELD_K) < 2;
  // The Tantalus must stand clear of both lanes. Measured off the hulls, not
  // judged by eye (M30, the Lucifer).
  let gapBa = 1e9, gapGl = 1e9;
  let jump = null, secs = null;
  for(let k=0; k<40000; k++){
    player.invT = 999;
    if(k % 20 === 0) for(const id of ['TA','AR','IN','BH','AS']) FS.killId(id);
    if(k % 50 === 0){
      const t = byId('TA')[0], b = byId('BA')[0], g = byId('GL')[0];
      if(t){
        const tb = eBox(t);
        if(b){ const x = eBox(b); gapBa = Math.min(gapBa, tb[1] - (x[1]+x[3])); }
        if(g){ const x = eBox(g); gapGl = Math.min(gapGl, tb[1] - (x[1]+x[3])); }
      }
    }
    const b2 = byId('BA')[0];
    if(b2 && b2.warpOut > 0 && jump === null){
      // F161: what has to sit in the node is the vortex, not her hull. It
      // opens fsOutLead ahead of her bow, and she heads left here.
      const _vx = b2.x - fsOutLead(b2);
      jump = {inside: !!jnAt(_vx, b2.y, 'DS'), x: b2.x, vx: Math.round(_vx)};
      secs = Math.round(k/TICK_HZ);
    }
    if(EV_LEFT.BA) break;
    FS.step(1);
  }
  r.sheJumped = !!jump;
  r.vortexInsideTheNode = !!jump && jump.inside === true;
  r.vortexAt = jump ? jump.vx : null;
  r.hullStillShortOfIt = !!jump && jump.x > jump.vx;
  r.notOverTheEdge = !!jump && jump.x > 0;
  r.secsToTheNode = secs;
  r.tantalusClearOfBothLanes = gapBa > 0 && gapGl > 0;
  r.gapToBastion = Math.round(gapBa);
  r.gapToGladiator = Math.round(gapGl);
  r.through = !!EV_LEFT.BA;
  FS.until(()=>{ player.invT = 999;
                 for(const id of ['TA','AR','IN','BH','AS']) FS.killId(id);
                 return waveOver || wave>30; }, 9000, false);
  r.ends = waveOver || wave>30;
  return r;`);

// The other way out: she dies. 'vernichtet' on her carries the failure and
// the withdrawal, so no path leaves the mission hanging.
scenario('F160 M32 v391: the Bastion lost - the mission still ends', 'm=30', `
  const r = {};
  r.isClash = (SCRIPT_WAVES[32]||{}).name === 'Clash of the Titans';
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.until(()=>byId('BA').length===1, 3000, false);
  for(let k=0; k<20000; k++){
    player.invT = 999;
    for(const a of allies.slice()) if(a.uid === 'BA' && !(a.warp>0) && !(a.warpOut>0)){
      a.hp = 0; damageEnemy(a, 99999, a.x, a.y, false, 'bolt');
    }
    if(byId('BA').length === 0) break;
    FS.step(1);
  }
  r.bastionGone = byId('BA').length === 0;
  r.notCountedAsThrough = !EV_LEFT.BA;
  FS.until(()=>{ player.invT = 999;
                 for(const id of ['TA','AR','IN','BH','AS']) FS.killId(id);
                 return waveOver || wave>30; }, 12000, false);
  r.ends = waveOver || wave>30;
  return r;`);

// A badly hurt Bastion that still gets through is a partial success, and her
// hull is noted the moment it drops - once she has jumped it cannot be read
// any more (F149, M6).
scenario('F160 M32 v391: a Bastion through below 35 per cent hull is a partial success', 'm=30', `
  const r = {};
  r.isClash = (SCRIPT_WAVES[32]||{}).name === 'Clash of the Titans';
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.until(()=>byId('BA').length===1, 3000, false);
  const ba = byId('BA')[0];
  if(ba) ba.hp = Math.max(1, Math.round(ba.maxHp*0.30));
  FS.step(TICK_HZ);
  r.hullNoted = !!EV_FLAG['bastion hurt'];
  for(let k=0; k<40000; k++){
    player.invT = 999;
    if(k % 20 === 0) for(const id of ['TA','AR','IN','BH','AS']) FS.killId(id);
    const b = byId('BA')[0];
    if(b) b.hp = Math.max(1, Math.round(b.maxHp*0.30));
    if(EV_LEFT.BA) break;
    FS.step(1);
  }
  r.through = !!EV_LEFT.BA;
  // 'zielteil' puts up a card, it writes no log line - so the card is what
  // this reads, and it is watched for a few seconds because the withdrawal
  // follows right behind it.
  let seenPartial = false;
  for(let k=0; k<8*TICK_HZ; k++){
    if(typeof objCard !== 'undefined' && objCard && objCard.head === 'PARTIAL SUCCESS')
      seenPartial = true;
    FS.step(1);
  }
  r.partialAnnounced = seenPartial;
  return r;`);

// The geometry of her run, in numbers: where she starts, where her node is
// and when she reaches it. Kept because F160 hangs on these distances - the
// node has to lie between her start and the edge she would otherwise run
// out at, and a timed crossing cannot be judged by eye (M30).
scenario('F160 M32 v391: the measured geometry of the Bastion\'s run', 'm=30', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.until(()=>byId('BA').length===1, 3000, false);
  const ba = byId('BA')[0];
  r.found = !!ba;
  r.startX = ba ? Math.round(ba.x) : null;
  r.transitEnd = ba ? Math.round(ba.transitEnd) : null;
  r.perStep = ba ? Math.round(ba.transitV*1000)/1000 : null;
  r.heldBy = (!!ba && ba.stay === true) ? 'stay' : 'the node (crossPending)';
  // F161: the vortex opens this far ahead of her bow, so this is how
  // far short of the node she has to jump for it to sit inside it.
  r.vortexLead = ba ? Math.round(fsOutLead(ba)) : null;
  r.nodeWorldX = Math.round(MISSION_NODES[0].x*FIELD_K);
  r.nodeReachAt = Math.round(MISSION_NODES[0].x*FIELD_K + jnSize()*0.5*JN_IN);
  r.fieldWidth = Math.round(MW);
  let left = null, goneAt = null, lastHp = null, lastX = null;
  for(let k=0; k<16000; k++){
    player.invT = 999;
    if(k % 20 === 0) for(const id of ['TA','AR','IN','BH','AS']) FS.killId(id);
    const b = byId('BA')[0];
    if(b){ lastHp = Math.round(100*b.hp/b.maxHp); lastX = Math.round(b.x); }
    else if(goneAt === null) goneAt = Math.round(k/TICK_HZ);
    if(EV_LEFT.BA){ left = Math.round(k/TICK_HZ); break; }
    FS.step(1);
  }
  r.leftAfterSecs = left;
  r.goneFromFieldAt = goneAt;
  r.lastHullPct = lastHp;
  r.lastX = lastX;
  r.log = MLOG.log.map(l=>String(l.txt||'')).join(' | ').slice(0, 300);
  r.plog = (typeof PL !== 'undefined' && PL ? PL.events : []).map(e=>String(e.txt||'')).join(' | ').slice(0, 300);
  return r;`);

// Why M32 was no danger (Silvio, 1.12.2026). The player sits out: this is
// what the two Terran capital ships do on their own.
scenario('F161 M32: with the player sitting out - who kills what, measured', 'm=30', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.until(()=>byId('BA').length===1, 3000, false);
  const ta0 = byId('TA')[0];
  r.tantalusHull = ta0 ? Math.round(ta0.maxHp) : null;
  let taDead = null, closest = {}, seen = {}, downAt = {};
  for(let k=0; k<16000; k++){
    player.invT = 999; player.x = 200; player.y = 60;   // out of the way
    const ba = byId('BA')[0];
    const ta = byId('TA')[0];
    if(!ta && taDead === null) taDead = Math.round(k/TICK_HZ);
    for(const id of ['IN','BH','AS','AR']){
      const w = byId(id);
      if(w.length){
        seen[id] = true;
        if(ba) for(const b of w){
          const d = Math.round(Math.hypot(b.x-ba.x, b.y-ba.y));
          if(closest[id] === undefined || d < closest[id]) closest[id] = d;
        }
      } else if(seen[id] && downAt[id] === undefined) downAt[id] = Math.round(k/TICK_HZ);
    }
    if(EV_LEFT.BA) break;
    FS.step(1);
  }
  r.tantalusDeadAt = taDead;
  r.closestToBastion = JSON.stringify(closest);
  r.wingsDownAt = JSON.stringify(downAt);
  const ba2 = byId('BA')[0];
  r.bastionHullPct = ba2 ? Math.round(100*ba2.hp/ba2.maxHp) : 'through';
  const gl = byId('GL')[0];
  r.gladiatorHullPct = gl ? Math.round(100*gl.hp/gl.maxHp) : 'gone';
  r.throughAt = EV_LEFT.BA ? 'yes' : 'no';
  return r;`);

// F238 (v613): the scenarios of F162, F163 and F164 that measured the old M33
// and M34 (their clock, their wings, the raw warhead, the respawn beside her)
// are retired with those missions. What Silvio asked for there and what still
// holds is checked on the rebuilt M31 and M32 here.
// Silvio, 24.12.2026: "Wichtig waere, dass die Mission nicht zu frueh enden
// kann bspw. dadurch, dass der Spieler in den Sprungknoten fliegt."
// Rebuilt for v615 (Silvio, 24.12.2026, 03:16): no barriers any more, but three
// tasks one after the other - the Bastion, the four Ursas, the node - and each
// button only while its task is on. Against v614 every buttons check fails.
scenario('F238 M31: Bastion, Ursas, node - three buttons in turn, then only the node ends it', 'm=31', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  const node = MISSION_NODES[0], nx = node.x*FIELD_K, ny = node.y*FIELD_K;
  // He sits in the node from the start, and every small enemy falls at once.
  const seen = {};
  let openAt = null, early = false, ursasEarly = false, ursaBtn = null, nodeEarly = false;
  const bar = () => objBarList().map(o => o.kurz).join('+');
  r.firstButton = bar();
  r.bastionFirst = r.firstButton === 'Bastion';
  for(let k=0; k<200*TICK_HZ; k+=5){
    player.x = nx; player.y = ny; player.invT = 999;
    if(k % 50 === 0){
      for(const e of enemies) if(e.uid) seen[e.uid] = true;
      FS.killSmall();
    }
    if(waveOver){ early = true; break; }
    for(let i=0;i<5 && !playerJumpNode;i++) FS.step(1);   // open and through may be two steps
    const at = MLOG.objs.filter(o => o.kurz === 'Ursas')[0];
    if(at && !ursaBtn) ursaBtn = objBarLabel(at) + ' ' + at.st;
    if(byId('D1').length && enemies.some(e => ['KA','DV','AJ','KR','RA','BH','VG','AS','IN'].includes(e.uid) && !e.dead)) ursasEarly = true;
    if(!playerJumpNode && MLOG.objs.some(o => o.knoten)) nodeEarly = MLOG.objs.every(o => !o.knoten || ['D1','D2','D3','D4'].some(id => byId(id).length));
    if(playerJumpNode){ openAt = Math.round(k/TICK_HZ); break; }
  }
  player.x = 60*FIELD_K; player.y = 90*FIELD_K;
  r.sittingInItEarlyDoesNothing = !early;
  r.nodeOpens = openAt !== null;
  r.opensAtSec = openAt;
  r.bastionHeldFirst = !ursasEarly && ['KA','DV','AJ','KR','RA','BH','VG','AS','IN'].every(id => seen[id] || evSeen(id));
  r.ursaButton = ursaBtn;
  r.ursasCountedFull = ursaBtn === 'URSAS (4/4) open' || ursaBtn === 'Ursas (4/4) open';
  r.ursasThroughBeforeHim = ['D1','D2','D3','D4'].every(id => EV_LEFT[id]);
  r.ursasGreen = MLOG.objs.some(o => o.kurz === 'Ursas' && o.st === 'done');
  r.noNodeButtonBefore = !nodeEarly;
  // Open now. Away from it nothing ends, and our small craft make for it.
  let inNode = 0, outside = 0;
  const marked = new Set();
  for(let k=0; k<20*TICK_HZ && !waveOver; k++){
    player.x = 60*FIELD_K; player.y = 90*FIELD_K; player.invT = 999;
    for(const a of allies) if(a.small && !a.drone && a.warpOut > 0 && !marked.has(a)){
      marked.add(a);
      if(jnAt(a.x, a.y, 'SO', JN_IN)) inNode++; else outside++;
    }
    FS.step(1);
  }
  r.awayFromItNothingEnds = !waveOver;
  r.smallCraftLeftInside = inNode;
  r.noneLeftOutside = inNode > 0 && outside === 0;
  r.oneNodeButton = objBarList().filter(o=>o.knoten).length === 1;
  const b1 = objBarList().filter(o=>o.knoten)[0];
  const far = b1 ? objBarLabel(b1) : '';
  player.x = nx - 120*FIELD_K; player.y = ny;
  const near = b1 ? objBarLabel(b1) : '';
  r.labels = far + ' / ' + near;
  r.distanceFollowsHim = /\\s\\d+M$/.test(far) && far !== near;
  let endAt = null;
  for(let k=0; k<1200; k++){
    player.x = nx; player.y = ny; player.invT = 999;
    FS.step(1);
    if(waveOver){ endAt = k; break; }
  }
  r.jumpsOutByItself = endAt !== null;
  r.orders = MLOG.objs.map(o => o.kurz + ':' + o.st).join();
  r.orderDone = MLOG.objs.length === 3 && MLOG.objs.every(o => o.st === 'done');
  return r;`);

// Silvio, 24.12.2026, 15:14, on v616: "Jetzt drehen sie Kreise und wehren sich
// immer noch nicht." A Dragon held below Delta 4, where neither the nose on the
// loop nor the turret on her back bears: she has to turn on him.
scenario('F238 M32: an Ursa on her loop turns on a fighter beside her', 'm=32', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(30);
  const d = byId('D4')[0], f = byId('AJ')[0];
  if(!d || !f) return {bothInField:false};
  for(const e of enemies) if(e !== f && /^AJ/.test(e.uid)) e.dead = true;
  let shots = 0;
  const old = ordAlly;
  ordAlly = function(a){ const n = pBullets.length; old(a); if(a === d) shots += Math.max(0, pBullets.length - n); };
  const y0 = d.y;
  for(let k=0; k<5*TICK_HZ; k++){
    player.invT = 999; d.hp = d.maxHp; f.hp = f.maxHp = 1e9; f.warp = 0;
    f.x = d.x; f.y = y0 + 120*SHEET_UPM; f.vx = f.vy = 0;
    FS.step(1);
  }
  ordAlly = old;
  r.shots = shots;
  r.sheShootsBack = shots >= 6;
  r.bombsStillAboard = d.secAmmo === 4;
  return r;
`);

// F238 M32. Silvio, 2.12.2026: "Ihr kompletter Rumpf ist die gesamte Mission
// ueber sichtbar"; 23.12.2026: she jumps where her way ends; 24.12.2026: "Denk
// aber dran, dass Good Luck im Subraum spielt, also keine Planeten oder Sonnen
// zu sehen sein duerfen."
scenario('F238 M32: whole hull in the picture, she jumps at the end of her way, subspace is bare', 'm=32', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(30);
  const lu0 = byId('LU')[0];
  if(!lu0) return {luciferInField:false};
  const half = IMGS[lu0.img] ? IMGS[lu0.img].width*lu0.sc*0.5 : 0;
  r.facesRight = !lu0.flip === (spriteFacing(lu0.img)==='right');
  r.reactorsOpen = lu0.reactorOnly === true && !!lu0.reactors && lu0.reactors.length === 5;
  r.subspace = subspaceOn() === true;
  r.noPlanetNoSun = bodies.length === 0;
  r.nobodyHasShields = !(player.maxSh > 0) && enemies.concat(allies).every(e => !(e.shield > 0) && !(e.maxSh > 0));
  // The bomb and the reactor speak the same scale: the data sheet's.
  const cfg = allyBombCfg('harbinger'), q = lu0.reactors[0], w = fs1Def('harbinger');
  r.warhead = cfg.sec.aDmg; r.reactorHp = Math.round(q.maxHp);
  r.warheadIsTheSheets = cfg.sec.aDmg === secDmg(w, w.fs.d) && cfg.sec.aDmg < w.fs.d;
  const p = reactorPos(lu0, q);
  // v615 (Silvio, 24.12.2026, 03:03): one Harbinger, one reactor, by the subsystem
  // factor of the FS1 table - and the factor has to be on the round that flies.
  const n0 = pBullets.length;
  aSecondary(lu0.x-900, lu0.y, 'terran', cfg.sec, null, lu0);
  const shot = pBullets[n0];
  r.factorOnTheRound = !!(shot && shot.f && shot.f.u === 16);
  DMG_F = shot && shot.f || null;
  damageEnemy(lu0, cfg.sec.aDmg, p.x, p.y, false, 'sec', 'bomb');
  DMG_F = null;
  pBullets.length = n0;
  r.oneBombTakesAReactor = !!q.dead;
  // four Ursas, watched by Alpha and Beta; no bomb leaves before their attack order
  r.fourUrsas = allies.filter(a => /^D\\d$/.test(a.uid)).length === 4;
  const bombs = {};
  for(const a of allies) if(/^D\\d$/.test(a.uid)) bombs[a.uid] = a.secAmmo;
  q.dead = false; q.hp = q.maxHp;
  let lo = 1e9, hi = -1e9, gone = null, clockAtJump = null, droppedEarly = false, stood = 0, far = 0, idle = 0, idleMax = 0;
  const x0 = lu0.x;
  let x1 = x0;
  for(let k=0; k<200*TICK_HZ; k++){
    player.invT = 999;
    const lu = byId('LU')[0];
    if(!lu){ gone = Math.round(k/TICK_HZ); break; }
    if(!(lu.warpOut>0)) clockAtJump = missionTimerLeft()/TICK_HZ;
    // v616 (Silvio, 24.12.2026): "starr am linken Rand stehen bleiben und gar nichts
    // machen" - they keep moving and turn their guns on a fighter, not on her
    if(k > 5*TICK_HZ && k < 45*TICK_HZ && k % TICK_HZ === 0) for(const d of allies) if(/^D\\d$/.test(d.uid)){
      if(d._tx !== undefined && Math.hypot(d.x-d._tx, d.y-d._ty) < 10*SHEET_UPM) stood++;
      d._tx = d.x; d._ty = d.y; far = Math.max(far, d.x/FIELD_K);
    }
    if(k < 45*TICK_HZ) for(const id in bombs) for(const d of byId(id)) if(d.secAmmo < bombs[id]) droppedEarly = true;
    if(k === 5*TICK_HZ){
      const wing = allies.filter(a => a.uid==='W' || a.uid==='WB');
      r.wingsGuardThem = wing.length > 0 && wing.every(a => a.bef && a.bef.t==='guard' && /D1/.test(a.bef.z));
      const clock = objBarList().filter(o => o.side === 'uhr')[0];
      r.clockLabel = clock ? objBarLabel(clock) : 'none';
      r.clockButtonStands = !!clock;
      r.clockIsRed = !!clock && objBarColour(clock) === MARK_COL.DESTROY;
    }
    // v617 (Silvio, 24.12.2026, 15:14): "die Abstaende zwischen den ersten
    // Gegnerwellen zu gross bevor die Ursas losfliegen"
    if(k < 50*TICK_HZ){
      idle = enemies.some(e => /^AJ/.test(e.uid) && !e.dead) ? 0 : idle + 1;
      idleMax = Math.max(idleMax, idle);
    }
    // held up here and only here: this measures her way
    for(const z of lu.reactors){ z.hp = z.maxHp; z.dead = false; }
    if(!(lu.warpOut>0)){ lo = Math.min(lo, lu.x-half); hi = Math.max(hi, lu.x+half); x1 = lu.x; }
    FS.step(1);
  }
  r.noBombBeforeTheOrder = !droppedEarly;
  r.secondsStandingStill = stood;
  r.neverStandStill = stood <= 4;
  // the loop ends at x 180; since v617 she leaves it to fight, by 200 m (88) at
  // most. Chasing the Dragons freely she got to 326, under the Lucifer's guns.
  r.farthestRight = Math.round(far);
  r.waitOnTheLeft = far > 0 && far < 270;
  r.longestIdleSec = Math.round(idleMax/TICK_HZ*10)/10;
  r.noLongGapBeforeTheAttack = idleMax <= 5*TICK_HZ;
  r.clockLeftAtJump = clockAtJump;
  r.clockIsTrue = clockAtJump !== null && clockAtJump >= 0 && clockAtJump <= 4;
  r.wholeHullStayedInPicture = lo >= -1 && hi <= MW+1;
  r.movedToTheRight = x1 > x0 + 500;
  r.jumpedAtSec = gone;
  r.twoToThreeMinutes = gone !== null && gone >= 120 && gone <= 180;
  // read step by step: the next mission starts of itself soon after the end
  let ended = false, st = '';
  for(let k=0; k<10*TICK_HZ && !ended; k++){
    ended = !!waveOver; st = MLOG.objs.filter(o=>o.side!=='uhr').map(o=>o.st).join();
    FS.step(1);
  }
  r.missionEnds = ended;
  r.order = st;
  r.orderFailed = st === 'fail';
  return r;`);

// F164 (v399) Silvio, 2.12.2026, from the real game: "Delta schiesst zwar auf
// die Lucifer, aber nicht auf die Reaktoren. [...] Delta muss die Reaktoren
// ins Ziel nehmen." Whether a round lands cannot be judged headless (the grey
// placeholders have no hull shape), but where Delta AIMS can - and that is
// what was wrong. Against v398 every one of these fails: runPoint() put the
// run at a random offset along her side and smallFire() held on her middle.
scenario('F164 M34 v399: Delta aims at the reactors, one each', 'm=32', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(300);
  const lu = byId('LU')[0];
  if(!lu) return {luciferInField:false};
  const ids = ['D1','D2','D3','D4'];
  let onReactor = 0, gunOnReactor = 0, alive = 0;
  const picked = [];
  for(const id of ids){
    const d = byId(id)[0];
    if(!d) continue;
    alive++;
    const rr = aimReactor(d, lu);
    if(rr && !rr.dead){
      picked.push(lu.reactors.indexOf(rr));
      const p = reactorPos(lu, rr);
      const rp = runPoint(d, lu);
      // The run goes at that reactor and not at a point along her side.
      if(Math.round(Math.hypot(rp.x-p.x, rp.y-p.y)) === 0) onReactor++;
      // And the guns hold the same point.
      const ap = aimPointOn(d, lu);
      if(Math.round(Math.hypot(ap.x-p.x, ap.y-p.y)) === 0) gunOnReactor++;
    }
  }
  r.deltaAlive = alive;
  r.everyOneHasAReactor = alive > 0 && picked.length === alive;
  r.everyRunGoesAtIt = onReactor === alive;
  r.everyGunHoldsIt = gunOnReactor === alive;
  r.reactorsPicked = JSON.stringify(picked);
  r.spreadOverDifferentReactors = new Set(picked).size === picked.length;
  // A reactor that falls is handed over, not held onto.
  const d0 = byId('D1')[0];
  if(d0 && d0.aimReactor){
    const was = d0.aimReactor;
    was.dead = true; was.hp = 0;
    const now = aimReactor(d0, lu);
    r.aDeadReactorIsHandedOver = !!now && now !== was && !now.dead;
    was.dead = false; was.hp = was.maxHp;
  }
  // And her bomb carries that same reactor, so the two never work different ones.
  const d1 = byId('D2')[0];
  if(d1 && d1.secCfg){
    d1.focusOn = lu;
    aimReactor(d1, lu);
    aSecondary(d1.x, d1.y, d1.faction, d1.secCfg.sec, d1);
    const b = pBullets[pBullets.length-1];
    r.theBombCarriesHerReactor = !!b && b.aimR === d1.aimReactor;
  }
  return r;`);

// F164 (v402) Silvio, 2.12.2026: "Phoenix V Raketen nuetzen mir nichts, da ich
// die Reaktoren nicht aufschalten kann, denn sie sind keine Subsysteme. Wenn du
// das noch mit einbauen kannst, dass ich sie auch aufschalten und sie oben in
// der Leiste als RCT 1 bis 5 anzeigst, dann kann ich vielleicht auch was
// ausrichten." Against v401 every one of these fails: she carried no subsystem
// list at all, so there was nothing to step through and nothing to lock.
scenario('F164 M34 v402: the reactors are targets of their own, RCT 1 to 5', 'm=32', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(60);
  const lu = byId('LU')[0];
  if(!lu) return {luciferInField:false};
  r.herSubsystemsAreHerReactors = lu.subs === lu.reactors;
  r.theyAreNamed = JSON.stringify(lu.reactors.map(q=>q.label));
  // Her guns and her drive are untouched by carrying this list.
  r.weaponsStillWork = subOK(lu, 'weapons') === true;
  r.enginesStillWork = subOK(lu, 'engines') === true;
  // Stepping through them with the key that steps through subsystems.
  tgtSet(lu);
  r.sheCanBeTargeted = TGT.e === lu;
  const seen = [];
  // The real key, through the real handler: S is 'next subsystem' (70_ui.js).
  for(let i=0;i<5;i++){
    tgtKey({code:'KeyS', key:'s', altKey:false, metaKey:false, ctrlKey:false, shiftKey:false});
    seen.push(TGT.sub ? TGT.sub.label : 'none');
  }
  r.steppedThrough = JSON.stringify(seen);
  r.allFiveReachable = new Set(seen).size === 5;
  r.lockResetsOnEachPick = TGT.lock === 0 || TGT.lock > 0;
  // A locked reactor is where a round of the player's flies, and where it lands.
  const q = TGT.sub;
  r.aReactorIsLocked = !!q && lu.reactors.indexOf(q) >= 0;
  if(q){
    const hp0 = q.hp;
    const p = subPos(lu, q);
    const pr = reactorPos(lu, q);
    r.markAndReactorAgree = Math.round(Math.hypot(p.x-pr.x, p.y-pr.y)) === 0;
    damageEnemy(lu, 350, pr.x, pr.y, true, 'sec', 'missile');
    r.aPhoenixHurtsTheLockedOne = hp0 - q.hp >= 350;
  }
  // And the player carries the Phoenix now, not the Fury.
  r.playerSecondary = (typeof player.sec === 'string') ? player.sec : (player.secKey || '?');
  // The strip draws them by name instead of the five standard icons.
  window._barSubIcons = [];
  drawBarReactors(lu, 10, 10, 40, 60);
  r.stripHasFiveEntries = (window._barSubIcons||[]).length === 5;
  return r;`);

// F164: the best case, to show a full success is reachable at all. The grey
// placeholders have no hull shape, so headless far fewer rounds register a
// hull hit than in the game (measured in v398: 700 of 711 overlapping frames
// landed on "empty space"). This one check is stubbed to let a round through
// and everything after it runs for real - the aim, the warhead, the reactor
// the round carries, and where the damage lands.
// Against v399 this fails: the reactors come out all but untouched.
scenario('F164 M34: with the hull mask stubbed, Delta takes her reactors out', 'm=32', `
  const r = {};
  const bb = (draw(), window._briefBtnRect);
  if(bb) pointerConsumed({x:bb.x + bb.w/2, y:bb.y + bb.h/2});
  FS.step(30);
  const lu0 = byId('LU')[0];
  if(!lu0) return {luciferInField:false};
  const realOnHull = bulletOnHull;
  window.bulletOnHull = function(e, b){ return (e === lu0) ? true : realOnHull(e, b); };
  let down = 0, firstAt = -1, allAt = -1;
  const lost = {};
  for(let k=0; k<14000; k++){
    player.invT = 999;
    const lu = byId('LU')[0];
    const d = lu && lu.reactors ? lu.reactors.filter(q=>q.dead).length : down;
    if(d > down){ down = d; if(firstAt<0) firstAt = Math.round(k/TICK_HZ);
                  if(down>=5 && allAt<0) allAt = Math.round(k/TICK_HZ); }
    for(const id of ['D1','D2','D3','D4']) if(!byId(id)[0] && !lost[id]) lost[id] = Math.round(k/TICK_HZ);
    if(waveOver) break;
    FS.step(1);
  }
  window.bulletOnHull = realOnHull;
  r.reactorsDown = down;
  r.firstReactorAtSec = firstAt;
  r.allFiveAtSec = allAt;
  r.luciferGoneAtSec = (typeof byId === 'function' && !byId('LU').length) ? Math.round(fc/TICK_HZ) : -1;
  r.deltaLostAtSec = JSON.stringify(lost);
  r.deltaTakesReactorsOut = down >= 1;
  r.log = MLOG.log.map(l=>String(l.txt||'')).join(' | ').slice(0, 220);
  return r;`);

// Silvio, 3.12.2026: "Kritischer Gameblocker. Die Einstein nimmt nie
// genuegend Schaden, um ihre Escape Pods loszuschicken." Nothing forced on
// her hull here: the Dragons have to bring her down, or the clock does.
scenario('F173 M36: the Dragons bring the Einstein down to her pods', 'm=34', `
  ${STR_MAIN}
  const r = {}; let k = 0;
  for(; k<40000 && !EV_SEEN['BR']; k+=20){ player.invT=999; FS.killSmall(); FS.step(20); }
  const ei = byId('EI')[0];
  // Silvio, 3.12.2026: no scripted end, no crippled start, no silent guns -
  // she fights back and the Dragons have to win it.
  r.fullHull = !!ei && ei.hp >= ei.maxHp*0.99;
  r.firesBack = !!ei && !ei.noFire;
  // ... and she must not survive: "Ich habe soeben alles was sie angegriffen
  // hat abgeschossen, bevor sie ihre Escape Pods ueberhaupt losschicken
  // konnte." So a player who shoots one of her attackers down every second.
  const podBtn = ()=>MLOG.objs.find(o=>o.kurz==='Einstein pods');
  const shootOne = ()=>{ let b=null, bd=1e18; const ex = ei.x, ey = ei.y;
    for(const e of enemies){ if(e.dead || !(e.type==='fighter'||e.type==='bomber') || e.warp>0) continue;
      const d=Math.hypot(e.x-ex, e.y-ey); if(d<bd){ bd=d; b=e; } }
    if(b) b.hp = 0; };
  let j = 0, early = false, podsAt = -1;
  for(; j<30000 && !ei.dead && byId('EI').length; j+=20){
    player.invT=999; if(j%100===0) shootOne(); FS.step(20);
    if(podBtn() && !EV_SEEN['P1']) early = true;
    if(podsAt<0 && EV_SEEN['P1'] && EV_SEEN['P2']) podsAt = j; }
  r.podsAfterSec = podsAt>=0 ? Math.round(podsAt/TICK_HZ) : -1;
  r.podsGo = podsAt >= 0;
  r.diedAfterSec = byId('EI').length ? -1 : Math.round(j/TICK_HZ);
  r.sheDies = !byId('EI').length;
  r.podsBeforeHerEnd = podsAt >= 0 && podsAt <= j;
  FS.step(20);
  r.noButtonBefore = !early;
  r.buttonWithThePods = !!podBtn();
  // The pods: a short run, then they jump.
  let q = 0;
  for(; q<3000 && (byId('P1').length || byId('P2').length); q+=20){ FS.killSmall(); FS.step(20); }
  r.podsThrough = countLeft('P1+P2');
  r.noMoreShivansAfterHer = !evReinf;
  // Silvio, 3.12.2026: "wenn die Einstein gefallen ist und beide Kapseln
  // entkommen sind, warpen trotzdem bestaendig neue Gegner nach". Counted
  // with a player who keeps shooting, so the queue would have room.
  const seen = new Set(enemies); let fresh = 0, t = 0;
  for(; t<6000 && !waveOver; t+=20){ if(t%100===0) shootOne(); FS.step(20);
    for(const e of enemies) if(!seen.has(e)){ seen.add(e); fresh++; } }
  r.newEnemiesAfterHer = fresh;
  r.nothingNewJumpsIn = fresh === 0;
  r.queueEmpty = spawnQ.length === 0;
  r.endsAfterSec = waveOver ? Math.round(t/TICK_HZ) : -1;
  r.convoy = main() ? main().st : 'none';
  r.ends = waveOver;
  return r;`);

// Silvio, 3.12.2026: "die Chensit wird angegriffen also soll sie sich
// verdammt noch mal auch wehren".
scenario('F173 M36: the Chensit fires back', 'm=34', `
  const r = {}; FS.until(()=>byId('CH').length>0, 1000); const ch = byId('CH')[0];
  r.noHoldFire = !!ch && !ch.noFire;
  const of = capGunShot; let shots = 0;
  capGunShot = function(a){ if(a===ch) shots++; return of.apply(this, arguments); };
  FS.step(3000);
  capGunShot = of;
  r.shots = shots;
  r.shoots = shots > 0;
  return r;`);

// Silvio, 3.12.2026 (v416): "wenn die Einstein gefallen ist und beide
// Kapseln entkommen sind, warpen trotzdem bestaendig neue Gegner nach".
// The player leaves her attackers alone until she falls, so the queue is
// full then; afterwards he shoots one down every second.
scenario('F173 M36: nothing new jumps in once the Einstein is gone', 'm=34', `
  ${STR_MAIN}
  const r = {}; let k = 0;
  for(; k<40000 && !EV_SEEN['BR']; k+=20){ player.invT=999; FS.killSmall(); FS.step(20); }
  for(; k<80000 && byId('EI').length; k+=20){ player.invT=999; FS.step(20); }
  r.sheIsGone = !byId('EI').length;
  const shootOne = ()=>{ const e = enemies.find(o=>!o.dead && (o.type==='fighter'||o.type==='bomber') && !(o.warp>0) && !(o.warpOut>0)); if(e) e.hp = 0; };
  const seen = new Set(enemies); let fresh = 0, t = 0;
  for(; t<6000 && !waveOver; t+=20){ player.invT=999; if(t%100===0) shootOne(); FS.step(20);
    for(const e of enemies) if(!seen.has(e)){ seen.add(e); fresh++; } }
  r.newEnemiesAfterHer = fresh;
  r.nothingNewJumpsIn = fresh === 0;
  r.endsAfterSec = waveOver ? Math.round(t/TICK_HZ) : -1;
  r.ends = waveOver;
  return r;`);

// ── F174: STR round 2, missions 40 to 44 ─────────────────────────────────
// Against v422 every one of these fails: 40 to 44 were the old NTF missions.
const F174_SEEN = `const seen = {}, log = [];
  const note = k=>{ if(seen[k]===undefined){ seen[k] = Math.round(fc/TICK_HZ); log.push(seen[k]+'s '+k); } };`;

scenario('F174 M40: engines go with the first hit, nobody aims at the Ratna', 'm=38', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  FS.step(30);
  r.strand = currentEra==='str' && missionOrig===6;
  r.ratnaIgnored = byId('RA').length===1 && byId('RA')[0].ignored===true;
  r.ratnaButton = !!main() && main().kurz==='Ratna';
  r.noTransportButtonYet = !MLOG.objs.some(o=>o.kurz==='Shivan Transport');
  r.noLambdaButtonYet = !MLOG.objs.some(o=>/^Lambda/.test(o.kurz||''));
  const mo = byId('MO')[0];
  r.underWayAtStart = !mo.still;
  // Nothing on the Shivan side ever picks the Ratna, the Abaddon neither.
  let aimed = 0, k = 0;
  for(; k<9000; k+=10){ FS.step(10);
    const ra = byId('RA')[0];
    for(const e of enemies) if(ra && (e.target===ra || e.tgt===ra || e._tgt===ra)) aimed++;
    if(ra && capGunTarget && byId('AB')[0]){ const t = capGunTarget(byId('AB')[0]); if(t===ra) aimed++; }
    for(const id of ['MO','ID','RA']){ const u = byId(id)[0]; if(u && u.still) note(id+' stopped'); }
    if(byId('AB').length) note('Abaddon in');
  }
  r.log = log;
  r.neverAimedAt = aimed===0;
  // One after the other, not all at once; the Ratna at the latest with the Abaddon.
  // Silvio: "nach und nach, nicht jedes gleichzeitig" - DRIVE_GAP apart.
  const st = ['MO','ID','RA'].map(id=>seen[id+' stopped']).filter(x=>x!==undefined).sort((a,b)=>a-b);
  r.enginesOneByOne = st.length===3 && st[1]-st[0] >= DRIVE_GAP-1 && st[2]-st[1] >= DRIVE_GAP-1;
  r.ratnaStopsWithTheAbaddon = seen['RA stopped']!==undefined && seen['RA stopped'] <= seen['Abaddon in'] + 2*DRIVE_GAP + 1;
  r.abaddonButton = !!MLOG.objs.find(o=>o.kurz==='Abaddon' && o.side==='bonus');
  return r;`);

scenario('F174 M40: a transport that finishes boarding takes the Ratna - failure', 'm=38', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  // Moreau and Idun down: the Repulse and the first transport come.
  FS.step(50); kill(['MO','ID']);
  r.repulseComes = FS.until(()=>byId('RE').length>0, 2000) >= 0;
  const t0 = FS.until(()=>byId('Z1').length>0 && !(byId('Z1')[0].warp>0), 2000);
  const z = byId('Z1')[0], ra = byId('RA')[0];
  r.oneButtonForHer = MLOG.objs.filter(o=>o.kurz==='Shivan Transport').length===1;
  r.comesInOffTheRatna = !!z && Math.hypot(z.x-ra.x, z.y-ra.y)/FIELD_K > 150;
  // Nothing can touch her here: what happens when the boarding is done.
  z.invuln = true;
  let k = 0, lostSeen = false, minDone = 9;
  for(; k<20000 && !EV_DOCK['Z1']; k+=10){ z.hp = z.maxHp; FS.step(10);
    if(ra._boardBy){ const p = bracketProgress(ra); if(p && p.kind==='lost') lostSeen = true; } }
  r.boardedAtSec = EV_DOCK['Z1'] ? Math.round(k/TICK_HZ) : -1;
  r.bracketsTurnRed = lostSeen;
  r.secondNeverCame = !EV_SEEN['Z2'] && !byId('Z2').length;
  r.goesWithHer = ra.warpOut > 0 && z.warpOut > 0 && z.dockedOn===ra;
  r.facingSame = dkRight(ra) === dkRight(z);
  r.taken = !!EV_TAKEN['RA'];
  r.failure = !!main() && main().st==='fail';
  // Nobody else jumps in at the end (Silvio, 4.12.2026).
  const before = new Set(enemies.concat(allies));
  FS.step(400);
  const fresh = enemies.concat(allies).filter(o=>!before.has(o) && o.type!=='bullet' && !o.debris && o.uid);
  r.newcomers = fresh.map(o=>o.uid).join(',');
  r.nothingJumpsIn = fresh.length===0 && !EV_SEEN['L1'] && !EV_SEEN['L2'] && !EV_SEEN['Z2'];
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F174 M40: Lambda 1 takes her out, Lambda 2 never comes', 'm=38', `
  ${STR_MAIN}
  const r = {};
  FS.step(50); kill(['MO','ID']);
  FS.until(()=>byId('Z1').length>0 && !(byId('Z1')[0].warp>0), 2000);
  kill(['Z1']);
  r.nextTransportAfterAKill = FS.until(()=>byId('Z2').length>0, 600) >= 0;
  r.lambda1Comes = FS.until(()=>byId('L1').length>0, 600) >= 0;
  r.lambda1Button = MLOG.objs.some(o=>o.kurz==='Lambda 1');
  // The transports kept off; Lambda 1 kept whole.
  let k = 0;
  for(; k<30000 && !EV_DOCK['L1']; k+=10){ keep(['L1','RA']);
    for(const e of enemies) if(/^Z\\d$/.test(e.uid) && !(e.warp>0)) e.hp = 0;
    FS.step(10); }
  r.dockedAtSec = EV_DOCK['L1'] ? Math.round(k/TICK_HZ) : -1;
  r.success = !!main() && main().st==='done';
  FS.step(600);
  r.noLambda2 = !EV_SEEN['L2'] && !MLOG.objs.some(o=>o.kurz==='Lambda 2');
  r.noTransportAfter = !enemies.some(e=>/^Z\\d$/.test(e.uid||''));
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F174 M40: Lambda 1 lost - Lambda 2 comes', 'm=38', `
  ${STR_MAIN}
  const r = {};
  FS.step(50); kill(['MO','ID']);
  FS.until(()=>byId('Z1').length>0 && !(byId('Z1')[0].warp>0), 2000);
  kill(['Z1']);
  FS.until(()=>byId('L1').length>0 && !(byId('L1')[0].warp>0), 900);
  kill(['L1']);
  r.lambda2Comes = FS.until(()=>byId('L2').length>0, 600) >= 0;
  r.lambda1Red = (MLOG.objs.find(o=>o.kurz==='Lambda 1')||{}).st==='fail';
  r.lambda2Button = MLOG.objs.some(o=>o.kurz==='Lambda 2');
  return r;`);

scenario('F174 M40: an idle player (measured)', 'm=38', `
  ${STR_MAIN}
  const r = {};
  let k = 0;
  for(; k<60000 && !waveOver; k+=5){ player.invT = 999; FS.step(5); }
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.result = main() ? main().st : 'none';
  r.moreauAndIdunFell = !byId('MO').length && !byId('ID').length;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st).join(', ');
  r.ends = waveOver;
  return r;`);

scenario('F174 M41: Scorpions, then the convoy; Omega and Theta after their freighters', 'm=39', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  FS.step(30);
  r.zeus = player.ship==='bozeus';
  r.sentries = byId('SG').length===4 && byId('SG').every(s=>allies.indexOf(s)>=0);
  r.firstScorpions = FS.until(()=>byId('W1').length===4, 300) >= 0;
  r.noConvoyYet = !EV_SEEN['F1'];
  FS.until(()=>{ kill(['W1']); return !byId('W1').length && EV_SEEN['W1']; }, 600);
  r.convoyComes = FS.until(()=>byId('F1').length===1 && byId('F5').length===1 && byId('Y2').length===1, 900) >= 0;
  // F177 (v435): a rider warps in on its carrier's clock
  FS.until(()=>byId('F4').length && byId('C4').length && byId('F4')[0].warp > 0 && byId('C4')[0].warp > 0, 300, false);
  r.riderWarpsOnHerClock = byId('F4')[0].warp > 0 && byId('C4')[0].warp === byId('F4')[0].warp && byId('C4')[0].warpMax === byId('F4')[0].warpMax;
  FS.until(()=>byId('C1').length && byId('C5').length, 300);
  r.cargoAboard = ['C1','C2','C3','C4','C5'].every(id=>byId(id).length===1);
  r.shipsMatchOriginal = byId('F1')[0].img==='frmephisto' && byId('F4')[0].img==='frasmodeus' && byId('C1')[0].img==='fcsc5' && byId('C4')[0].img==='fcsac2';
  // F177 (v433): a container lies the way up ITS CARRIER needs while it rides,
  // measured on the living ships (v432 had it turned for the Poseidon, so the
  // SAC 2 lay through the Asmodeus' hull).
  FS.step(30);
  r.sac2OnAsmodeusNotTurned = byId('C4')[0].rollC === 1 && byId('C5')[0].rollC === 1;
  r.sac2AboveHerDeck = byId('C4')[0].y < byId('F4')[0].y;
  r.noRescuerYet = !EV_SEEN['O1'] && !EV_SEEN['T1'];
  r.buttonPerShip = ['SFr Jazera','SFr Carnifex','SFr Ephael','SFr Faust','SFr Lalitha','ST Aedax','ST Samoud'].every(n=>MLOG.objs.some(o=>o.kurz===n));
  FS.until(()=>byId('F1').concat(byId('F2'),byId('F3'),byId('F4'),byId('F5')).every(f=>!(f.warp>0)), 600);
  kill(['F1','F2','F3']); FS.step(20);
  r.omegaComes = FS.until(()=>byId('O1').length && byId('O2').length && byId('O3').length, 900) >= 0;
  r.noThetaYet = !EV_SEEN['T1'];
  kill(['F4','F5']); FS.step(20);
  r.sac2NotTurnedForPoseidonOnceLoose = byId('C4')[0].rollC === 1;
  r.thetaComes = FS.until(()=>byId('T1').length && byId('T2').length, 900) >= 0;
  r.cargoButton = (MLOG.objs.find(o=>o.kurz==='Cargo')||{}).soll===5;
  let k = 0;
  const R = ['O1','O2','O3','T1','T2'], C = ['C1','C2','C3','C4','C5'];
  for(; k<30000 && !R.every(id=>EV_LEFT[id]); k+=10){ keep(R.concat(C)); FS.killSmall(); FS.step(10); }
  r.rescuersOutAtSec = R.every(id=>EV_LEFT[id]) ? Math.round(k/TICK_HZ) : -1;
  FS.step(300);
  const cb = MLOG.objs.find(o=>o.kurz==='Cargo');
  r.secured = cb ? objTally(cb).n : -1;
  r.fiveSecured = !!cb && objTally(cb).n===5;
  return r;`);

scenario('F180 M41: a container lost before pickup - her rescuer jumps out, the mission ends', 'm=39', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  FS.step(30);
  FS.until(()=>{ kill(['W1']); return !byId('W1').length && EV_SEEN['W1']; }, 600);
  FS.until(()=>byId('F1').length===1 && byId('F5').length===1 && byId('Y2').length===1, 900);
  FS.until(()=>byId('F1').concat(byId('F2'),byId('F3'),byId('F4'),byId('F5')).every(f=>!(f.warp>0)), 600);
  kill(['F1','F2','F3','F4','F5']); FS.step(20);
  FS.until(()=>byId('O1').length && byId('T1').length, 1200);
  // Silvio, 8.12.2026: a container that should be fetched is destroyed, and the
  // allied freighter drives from left to right for ever.
  kill(['C1']); kill(['C4']);
  let k = 0;
  for(; k<9000 && !(EV_LEFT['O1'] && EV_LEFT['T1']); k+=10){ keep(['O2','O3','T2','C2','C3','C5']); FS.killSmall(); FS.step(10); }
  r.omegaLeavesEmpty = !!EV_LEFT['O1'];
  r.thetaLeavesEmpty = !!EV_LEFT['T1'];
  r.leftAfterSec = Math.round(k/TICK_HZ);
  return r;`);

scenario('F180 M41: every button takes its own result as soon as it is settled', 'm=39', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  const st = n => (MLOG.objs.find(o=>o.kurz===n)||{}).st;
  FS.step(30);
  FS.until(()=>{ kill(['W1']); return !byId('W1').length && EV_SEEN['W1']; }, 600);
  FS.until(()=>byId('F1').length===1 && byId('F5').length===1 && byId('Y2').length===1, 900);
  FS.until(()=>byId('F1').concat(byId('F2'),byId('F3'),byId('F4'),byId('F5')).every(f=>!(f.warp>0)), 600);
  r.openBefore = st('SFr Jazera')==='open' && st('ST Aedax')==='open';
  kill(['F1']); kill(['Y1']); FS.step(20);
  r.destroyGreen = st('SFr Jazera')==='done' && st('ST Aedax')==='done';
  kill(['F2','F3','F4','F5']); FS.step(20);
  FS.until(()=>byId('O1').length && byId('T1').length, 1200);
  kill(['C1']);
  let k = 0;
  for(; k<9000 && !(EV_LEFT['O1']); k+=10){ keep(['O2','O3','T1','T2','C2','C3','C4','C5']); FS.killSmall(); FS.step(10); }
  r.omegaEmptyRed = st('Omega 1')==='fail';
  for(; k<30000 && !(EV_LEFT['O2'] && EV_LEFT['T1']); k+=10){ keep(['O2','O3','T1','T2','C2','C3','C4','C5']); FS.killSmall(); FS.step(10); }
  r.omegaLoadedGreen = st('Omega 2')==='done';
  r.thetaLoadedGreen = st('Theta 1')==='done';
  return r;`);

scenario('F174 M41: a realistic player (measured, to the end)', 'm=39', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  const born = {};
  let k = 0;
  for(; k<80000 && !waveOver; k+=10){ FS.step(10);
    if(k%200===0) FS.killSmall();
    for(const e of enemies){ if(!e.uid || e.warp>0) continue;
      const key = e.uid; if(born[key]===undefined) born[key] = fc;
      if(/^[FY]\\d$/.test(e.uid) && fc-born[key] > 12*TICK_HZ) e.hp = 0; }
    for(const id of ['O1','O2','O3','T1','T2']) if(EV_LEFT[id]) note(id+' out');
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st+(o.soll?' '+objTally(o).n+'/'+o.soll:'')).join(', ');
  r.success = !!main() && main().st==='done';
  r.ends = waveOver;
  return r;`);

scenario('F174 M42: the Monitor lost - failure', 'm=40', `
  ${STR_MAIN}
  const r = {};
  r.monitorButton = FS.until(()=>MLOG.objs.some(o=>o.kurz==='Monitor'), 600) >= 0;
  r.hellfireUnderWay = byId('H1').length===1 && !byId('H1')[0].still;
  kill(['MN']);
  FS.until(()=>!byId('MN').length, 600);
  FS.step(30);
  r.mainState = main() ? main().st : 'none';
  r.failure = !!main() && main().st==='fail';
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F174 M42: a realistic player (measured, to the end)', 'm=40', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  FS.step(30);
  const x0 = byId('H2')[0].x;
  let k = 0;
  for(; k<60000 && !waveOver; k+=10){ FS.step(10);
    if(k%200===0) FS.killSmall();
    for(const id of ['H1','H2','H3','H4']){ if(EV_LEFT[id]) note(id+' escaped'); else if(!byId(id).length) note(id+' down'); }
    if(byId('LE').length) note('Leto in');
    if(!byId('MN').length) note('Monitor down');
    if(k===6000){ const h = byId('H2')[0]; r.cainSpeedPerSec = h ? Math.round((h.x-x0)/(6000/TICK_HZ)/FIELD_K*10)/10 : -1; }
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st+(o.soll?' '+objTally(o).n+'/'+o.soll:'')).join(', ');
  r.ends = waveOver;
  return r;`);

scenario('F174 M43: unknowns hold fire until a cruiser is scanned', 'm=41', `
  ${STR_MAIN}
  const r = {};
  FS.step(100);
  const c1 = byId('C1')[0], c2 = byId('C2')[0];
  r.loki = player.ship==='filoki';
  r.readNeutral = neutralLike(c1) && neutralLike(c2) && coverHolds();
  r.stayPut = Math.abs(c1.x/FIELD_K - 520) < 30;
  let shots = 0, k = 0; const hp0 = allies.reduce((n,a)=>n+a.hp,0);
  for(; k<1200; k+=10){ FS.step(10); for(const b of eBullets) if(!b._seen){ b._seen = 1; shots++; } }
  r.quietWhileHidden = shots===0;
  // The first scan gives the squadron away.
  c1.scanned = true; FS.step(20);
  r.coverBlown = !coverHolds();
  r.cruisersLockable = !c1.noTarget && !c2.noTarget;
  r.wingsAnswer = FS.until(()=>byId('TY').length>0, 400) >= 0;
  r.notOverYet = !waveOver;
  c2.scanned = true; FS.step(20);
  r.orderDone = !!main() && main().st==='done';
  r.goesOnUntilTheWingsAreDown = (FS.step(200), !waveOver);
  r.ends = FS.until(()=>waveOver, 6000, true) >= 0;
  return r;`);

scenario('F174 M43: a cruiser lost unscanned - failure', 'm=41', `
  ${STR_MAIN}
  const r = {};
  FS.step(100);
  // Shot at, the cover goes, and she can be shot down before the scan.
  blowCover(); FS.step(20);
  byId('C1')[0].hp = 0;
  r.sheGoes = FS.until(()=>!byId('C1').length, 600) >= 0;
  FS.step(30);
  r.mainState = main() ? main().st : 'none';
  r.failure = !!main() && main().st==='fail';
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F174 M44: revealed stage by stage, then the 122nd turns', 'm=42', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  FS.step(60);
  r.hiddenAtStart = byId('TR').every(e=>e.hidden) && byId('AR').every(e=>e.hidden) && byId('GO').every(e=>e.hidden);
  r.hiddenHoldFire = byId('AR').every(e=>holdsFire(e));
  FS.until(()=>!EV_SEEN['IO'] || !byId('IO').length, 600);
  r.the122ndLeaves = FS.until(()=>!byId('IO').length && !byId('KP').length && !byId('GI').length, 900) >= 0;
  r.stage1 = FS.until(()=>byId('TR').length && !byId('TR')[0].hidden, 900) >= 0;
  r.stage2Waits = byId('FR').every(e=>e.hidden);
  FS.until(()=>byId('W1').length>0, 600); FS.step(100); kill(['W1']);
  r.stage2 = FS.until(()=>byId('FR').length && byId('FR').every(e=>!e.hidden), 600) >= 0;
  kill(['FR','TP']);
  r.stage3 = FS.until(()=>byId('GO').length && !byId('GO')[0].hidden, 600) >= 0;
  r.archonStillHidden = byId('AR')[0].hidden===true;
  kill(['GO','CH']);
  r.archonAfterTwo = FS.until(()=>!byId('AR')[0].hidden, 600) >= 0;
  kill(['OG','KR','AR']); FS.killSmall();
  FS.until(()=>!byId('AR').length && !byId('OG').length && !byId('KR').length, 600);
  FS.step(30);
  r.orderDone = !!main() && main().st==='done';
  r.they_come = FS.until(()=>byId('I2').length>0 && byId('K2').length>0, 900) >= 0;
  r.turned = FS.until(()=>byId('I2').some(a=>enemies.indexOf(a)>=0), 900) >= 0;
  r.giordanoGoes = FS.until(()=>EV_SEEN['G2'] && !byId('G2').length, 1500) >= 0;
  r.lastButton = MLOG.objs.some(o=>o.kurz==='122nd');
  r.notOverWhileTheyFly = !waveOver;
  kill(['I2','K2']);
  r.ends = FS.until(()=>waveOver, 3000) >= 0;
  return r;`);

scenario('F174 M44: a realistic player (measured, to the end)', 'm=42', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  let k = 0;
  for(; k<80000 && !waveOver; k+=10){ FS.step(10);
    if(k%200===0) FS.killSmall();
    if(k%3000===0) for(const e of enemies) if(!e.hidden && !(e.warp>0) && /^(TR|FR|TP)$/.test(e.uid)) e.hp = 0;
    for(const id of ['TR','FR','GO','AR']){ const u = byId(id)[0]; if(u && !u.hidden) note(id+' revealed'); }
    if(EV_SEEN['AR'] && !byId('AR').length) note('Archon down');
    if(byId('I2').some(a=>enemies.indexOf(a)>=0)) note('122nd turned');
    // after three minutes the player helps on the capitals as well
    if(k>10800 && k%3000===0) for(const e of enemies) if(!e.hidden && !(e.warp>0) && /^(GO|CH|OG|KR|AR)$/.test(e.uid)) e.hp *= 0.6;
    // what the bombers left, the player finishes
    if(k%600===0) for(const e of enemies) if(!e.hidden && /^(GO|CH|OG|KR|AR)$/.test(e.uid) && e.hp < e.maxHp*0.2) e.hp = 0;
    // and the 122nd once they have turned
    if(seen['122nd turned']!==undefined && k%1200===0) for(const e of enemies) if(/^(I2|K2)$/.test(e.uid)) e.hp = 0;
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st+(o.soll?' '+objTally(o).n+'/'+o.soll:'')).join(', ');
  r.ends = waveOver;
  return r;`);

// STR round 3 (Silvio, 10.12.2026: "bau mal los").
scenario('STR3 M45: the Krios falls to the bombers, the Ymir is veiled until then', 'm=43', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  FS.step(100);
  const kr = byId('KR')[0], ym = byId('YM')[0];
  r.strand = currentEra==='str' && missionOrig===11;
  r.kriosAt60 = !!kr && Math.round(kr.hp/kr.maxHp*100);
  r.kriosSubsDown = !!kr && !!kr.subs && kr.subs.filter(s=>s.dead).map(s=>s.id).join('+');
  r.ymirVeiled = !!ym && ym.veil===true && ym.hidden===true && ym.invuln===true;
  r.ymirNoLock = !!ym && !canLockOn(ym);
  r.noPodButton = !MLOG.objs.some(o=>o.kurz==='Escape pods');
  r.noYmirButton = !MLOG.objs.some(o=>o.kurz==='Ymir');
  r.kriosButton = !!main() && main().kurz==='Krios';
  let kShots = 0; const hp0 = kr.hp;
  // the player idle: the bombers alone
  const t = FS.until(()=>!byId('KR').length, 150*TICK_HZ);
  r.kriosFallsAtSec = t>=0 ? Math.round(fc/TICK_HZ) : -1;
  r.kriosResult = main() && main().st;
  FS.step(2*TICK_HZ);
  r.pods = byId('P1').length + byId('P2').length + byId('P8').length;
  r.podButton = MLOG.objs.some(o=>o.kurz==='Escape pods');
  FS.step(5*TICK_HZ);
  r.bombersGone = !byId('GE').length && !byId('BU').length;
  r.ymirRevealed = !ym.veil && !ym.hidden && !ym.invuln;
  r.ymirButton = MLOG.objs.some(o=>o.kurz==='Ymir');
  return r;`);

scenario('STR3 M45: a realistic player (measured, to the end)', 'm=43', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  let k = 0;
  for(; k<90000 && !waveOver; k+=10){ FS.step(10);
    // one small enemy down every second and a half
    if(k%150===0){ const sm = enemies.filter(e=>!e.dead && !(e.warp>0) && (e.type==='fighter'||e.type==='bomber')); if(sm.length) sm[(Math.random()*sm.length)|0].hp = 0; }
    if(!byId('KR').length && EV_SEEN['KR']) note('Krios down');
    for(const id of ['P1','YM','SO','AE','VA','HR','FK','H2','F2','SC']) if(byId(id).length) note(id+' in');
    if(EV_SEEN['YM'] && !byId('YM').length) note('Ymir down');
    if(EV_SEEN['AE'] && !byId('AE').length) note('Aesir down');
    if(EV_SEEN['VA'] && !byId('VA').length) note('Vanir down');
    // the player works on the capital ships as well: Prometheus does about
    // 80 hull a second on target, a third of his time there
    if(k%100===0) for(const e of enemies) if(!e.hidden && !(e.warp>0) && /^(YM|AE|VA)$/.test(e.uid)){ e.hp -= 27; break; }
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st+(o.soll?' '+objTally(o).n+'/'+o.soll:'')).join(', ');
  // F184: the pods leave her hangar before she blows, the Soyakaze is
  // there for them, and every one of them gets aboard.
  r.podsBeforeKriosDown = seen['P1 in']!==undefined && seen['P1 in'] < seen['Krios down'];
  r.soyakazeWithPods = seen['SO in']!==undefined && seen['SO in'] <= seen['P1 in'];
  r.ends = waveOver;
  return r;`);

scenario('STR3 M47 Exodus: a realistic player (measured, to the end)', 'm=45', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  const conv = ['KK','M1','I1','S1','M2','I2','S2','M3','S3'];
  r.noButtonAtStart = MLOG.objs.length===0;
  let k = 0, earlyJump = false;
  for(; k<60000 && !waveOver; k+=10){ FS.step(10);
    // one small enemy down every second and a half
    if(k%150===0){ const sm = enemies.filter(e=>!e.dead && !(e.warp>0) && (e.type==='fighter'||e.type==='bomber')); if(sm.length) sm[(Math.random()*sm.length)|0].hp = 0; }
    for(const id of conv){ if(byId(id).length) note(id+' in'); if(EV_LEFT[id]) note(id+' through'); if(EV_SEEN[id] && !byId(id).length && !EV_LEFT[id]) note(id+' LOST'); }
    for(const id of ['CL','BA','K1','O1','RH','S9','U9','U8']) if(byId(id).length) note(id+' in');
    // F185: the Bastet faces the way the Challenger does; the convoy on half a hull, bar full
    if(byId('BA').length && byId('CL').length) r.bastetLikeChallenger = byId('BA')[0].flip===byId('CL')[0].flip;
    for(const u of byId('M1')) if(r.muHull===undefined) r.muHull = Math.round(u.hp)+'/'+Math.round(u.maxHp);
    // nobody jumps out short of the node
    for(const id of conv) for(const u of byId(id)) if(u.warpOut>0 && u.x < W*0.75) earlyJump = true;
  }
  r.log = log;
  r.earlyJump = earlyJump===false;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st).join(', ');
  r.reliefStays = byId('CL').length===1 && byId('BA').length===1;
  // Silvio, 10.12.2026: Kappa and Omicron left out of M47
  r.noKappaOmicron = !['K1','K2','O1','O2'].some(id=>EV_SEEN[id] || byId(id).length);
  r.ends = waveOver;
  return r;`);

scenario('STR3 M46 Bad Blood: a realistic player (measured, to the end)', 'm=44', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  const evac = ['E1','E2','E3','E4','E5','E6','E7','E8','E9','EA','EB','EC','ED','EE','EF','EG'];
  FS.step(10);
  const ab = byId('AB')[0];
  r.station = !!ab && ab.hp>0;
  r.abydosButton = MLOG.objs.some(o=>o.kurz==='Abydos');
  r.abMax = ab.maxHp; r.abCls = ab.type+'/'+ab.cls;
  r.evacParked = evac.every(id=>{ const u = byId(id)[0]; return u && !u.crossing; });
  let k = 0, earlyJump = false, reMinPct = 100, reShotOther = false;
  for(; k<90000 && !waveOver; k+=10){ FS.step(10);
    if(k%150===0){ const sm = enemies.filter(e=>!e.dead && !(e.warp>0) && (e.type==='fighter'||e.type==='bomber')); if(sm.length) sm[(Math.random()*sm.length)|0].hp = 0; }
    // the player works on the capital ships as well, one at a time
    if(k%100===0) for(const e of enemies) if(!(e.warp>0) && /^(NJ|RE|SL|MI|FO)$/.test(e.uid)){ e.hp -= 27; break; }
    for(const id of evac){ if(byId(id).some(u=>u.crossing)) note(id+' sets off'); if(EV_LEFT[id]) note(id+' through'); if(EV_SEEN[id] && !byId(id).length && !EV_LEFT[id]) note(id+' LOST'); }
    for(const id of ['NJ','RE','R1','R6','RC','SL','MI','FO']) if(byId(id).length) note(id+' in');
    if(EV_LEFT['RE']) note('RE jumped');
    const a = byId('AB')[0]; if(!a) note('AB DOWN'); else { const pc = Math.round(100*a.hp/a.maxHp); if(pc<75) note('AB 75'); if(pc<50) note('AB 50'); if(pc<25) note('AB 25'); }
    const re = byId('RE')[0]; if(re && re.maxHp) reMinPct = Math.min(reMinPct, Math.round(100*re.hp/re.maxHp));
    for(const id of evac) for(const u of byId(id)) if(u.warpOut>0 && u.x < W*0.75) earlyJump = true;
    if(evac.every(id=>EV_SEEN[id] && !byId(id).length)) note('last evac out');
  }
  r.log = log;
  r.earlyJump = earlyJump===false;
  r.reMinPct = reMinPct;
  // F185 (Silvio, 10.12.2026): no long wait once the last ship is out - v455 took 8 s
  r.quickEnd = waveOver && seen['last evac out']!==undefined && (fc/TICK_HZ - seen['last evac out']) <= 4;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st+(o.n!==undefined?'('+o.n+')':'')).join(', ');
  r.ends = waveOver;
  return r;`);

scenario('STR3 M46 Bad Blood: the Repulse driven off early - the cruisers finish the station', 'm=44', `
  ${STR_MAIN}
  ${F174_SEEN}
  const r = {};
  let k = 0, driven = false;
  for(; k<90000 && !waveOver; k+=10){ FS.step(10);
    if(k%150===0){ const sm = enemies.filter(e=>!e.dead && !(e.warp>0) && (e.type==='fighter'||e.type==='bomber')); if(sm.length) sm[(Math.random()*sm.length)|0].hp = 0; }
    // a player all over the Repulse: a quarter of her hull ten seconds in
    const re = byId('RE')[0];
    if(re && !(re.warp>0) && !driven){ if(seen['RE in']!==undefined && fc/TICK_HZ > seen['RE in']+10){ re.hp = re.maxHp*0.24; driven = true; } }
    if(k%100===0) for(const e of enemies) if(!(e.warp>0) && /^(NJ|SL|MI|FO)$/.test(e.uid)){ e.hp -= 27; break; }
    for(const id of ['NJ','RE','SL','MI','FO']) if(byId(id).length) note(id+' in');
    for(const id of ['SL','MI','FO']) if(EV_SEEN[id] && !byId(id).length) note(id+' gone');
    if(EV_LEFT['RE']) note('RE jumped');
    const a = byId('AB')[0]; if(!a) note('AB DOWN'); else { const pc = Math.round(100*a.hp/a.maxHp); if(pc<75) note('AB 75'); if(pc<50) note('AB 50'); if(pc<25) note('AB 25'); }
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.stationFell = seen['AB DOWN']!==undefined;
  r.buttons = MLOG.objs.map(o=>o.kurz+':'+o.st).join(', ');
  r.ends = waveOver;
  return r;`);

scenario('STR3 M47 Exodus: Mu 1 lost - Mu red, the rest still ends the mission', 'm=45', `
  ${STR_MAIN}
  const r = {};
  FS.until(()=>byId('M1').length>0 && !(byId('M1')[0].warp>0), 3000);
  for(const a of allies) if(a.uid==='M1'){ a.hp = 0; a.shield = 0; }
  FS.step(200);
  const mu = MLOG.objs.find(o=>o.kurz==='Mu');
  r.muRed = !!mu && mu.st==='fail';
  let k=0; for(; k<40000 && !waveOver; k+=50){ FS.step(50); if(k%300===0) FS.killSmall(); }
  r.ends = waveOver;
  r.muStillRed = MLOG.objs.find(o=>o.kurz==='Mu').st==='fail';
  r.kauket = MLOG.objs.find(o=>o.kurz==='Kauket').st;
  return r;`);

// STR round 3, M48 Forced Hand.
const M48_RUN = `
  const r = {};
  const re0 = byId('RE')[0];
  r.reSubs = (re0.subs||[]).map(s=>s.id+':'+Math.round(s.hp)).join(' ');
  r.flight = 'player at '+Math.round(player.x)+','+Math.round(player.y)+' Repulse at '+Math.round(re0.x)+','+Math.round(re0.y)+' spd '+(player.spd*(typeof TEMPO_K!=='undefined'?TEMPO_K:1)*TICK_HZ).toFixed(0)+' px/s';
  r.modulesVeiled = ['Y1','Y5','Z1','Z5'].every(id=>{ const m = byId(id)[0]; return m && m.veil && m.invuln; });
  r.clockButton = MLOG.objs.some(o=>o.side==='uhr');
  r.escortButtons = ['Urd','Skuld','Verdandi'].every(k=>MLOG.objs.some(o=>o.kurz===k));
  r.noLambdaEarly = !MLOG.objs.some(o=>/Lambda|Omega/.test(o.kurz||''));
  let k = 0;
  for(; k<90000 && !waveOver; k+=10){ FS.step(10);
    const sec = fc/TICK_HZ;
    if(k%150===0){ const sm = enemies.filter(e=>!e.dead && !(e.warp>0) && (e.type==='fighter'||e.type==='bomber')); if(sm.length) sm[(Math.random()*sm.length)|0].hp = 0; }
    if(typeof HOOK === 'function') HOOK();
    const re = byId('RE')[0];
    // the player: at the Repulse after TRAVEL seconds, her drive first,
    // then her guns, at SUBDPS a second; then the cruisers at 27 a second
    if(DO_RE && re && !re.captured && sec > TRAVEL && k%100===0){
      const s = (re.subs||[]).find(s=>!s.dead && s.id==='engines') || (re.subs||[]).find(s=>!s.dead && s.id==='weapons');
      if(s){ s.hp -= SUBDPS; if(s.hp<=0) s.dead = true; }
      else for(const e of enemies) if(!(e.warp>0) && /^(UR|SK|VE)$/.test(e.uid)){ e.hp -= 27; break; }
    }
    if(KILL_OM && k%100===0){ const om = byId('OM')[0]; if(om && !(om.warp>0) && seen['OM in']!==undefined && sec > seen['OM in']+KILL_OM) om.hp = 0; }
    if(re){ for(const s of (re.subs||[])) if(s.dead) note('RE '+s.id+' out'); }
    for(const id of ['UR','SK','VE']) if(EV_SEEN[id] && !byId(id).length) note(id+' down');
    for(const id of ['DE','L1','L2','OM','HR','LW','G3','B3']) if(byId(id).length) note(id+' in');
    for(const id of ['L1','L2','OM']) if(EV_SEEN[id] && !byId(id).length && !EV_LEFT[id]) note(id+' down/left');
    for(const id of ['L1','L2','OM']) if(byId(id).some(u=>u.docked||u.dockT>0)) note(id+' docked');
    if(re && re.captured) note('RE captured');
    if(re && re.warpOut>0) note('RE jumps');
    if(['Y1','Y2','Z4','Z5'].some(id=>EV_SEEN[id] && !byId(id).length)) note('drydock blows');
    for(const id of ['S1','S2','T1','T2']){ if(byId(id).length) note(id+' in'); if(EV_LEFT[id]) note(id+' aboard'); }
  }
  // F185 (Silvio, 10.12.2026): taken, the Repulse stays in the field as in
  // the original; Sigma and Tau are left out.
  const taken = seen['RE captured']!==undefined;
  r.reStaysWhenTaken = !taken || (seen['RE jumps']===undefined && byId('RE').length===1);
  r.noSigmaTau = ['S1','S2','T1','T2'].every(id=>seen[id+' in']===undefined);
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.filter(o=>o.side!=='uhr').map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
  r.modulesLeft = ['Y1','Y2','Y3','Y4','Y5','Z1','Z2','Z3','Z4','Z5'].filter(id=>byId(id).length).length;
  r.ends = waveOver;
  return r;`;

scenario('STR3 M48 Forced Hand: a realistic player takes her (Omega shot down)', 'm=46', `
  ${STR_MAIN}
  ${F174_SEEN}
  const DO_RE = true, TRAVEL = 14, SUBDPS = 80, KILL_OM = 6;
  FS.step(150);
  ${M48_RUN}`);

scenario('STR3 M48 Forced Hand: the Omega left alone', 'm=46', `
  ${STR_MAIN}
  ${F174_SEEN}
  const DO_RE = true, TRAVEL = 14, SUBDPS = 80, KILL_OM = 0;
  FS.step(150);
  ${M48_RUN}`);

scenario('STR3 M48 Forced Hand: her drive left alone - she jumps at 60 s and the drydock blows', 'm=46', `
  ${STR_MAIN}
  ${F174_SEEN}
  const DO_RE = false, TRAVEL = 0, SUBDPS = 0, KILL_OM = 0;
  FS.step(150);
  ${M48_RUN}`);

scenario('STR3 M48 Forced Hand: Lambda 1 lost - Lambda 2 comes and takes her', 'm=46', `
  ${STR_MAIN}
  ${F174_SEEN}
  const DO_RE = true, TRAVEL = 14, SUBDPS = 80, KILL_OM = 3;
  const HOOK = ()=>{ const l = byId('L1')[0]; if(l && !(l.warp>0)) l.hp = 0; };
  FS.step(150);
  ${M48_RUN}`);

scenario('STR3 M48 Forced Hand: the Omega docks - she is away and the drydock blows', 'm=46', `
  ${STR_MAIN}
  ${F174_SEEN}
  const DO_RE = true, TRAVEL = 14, SUBDPS = 80, KILL_OM = 0;
  // Lambda held far off and the Omega untouchable, to see the repair path
  const HOOK = ()=>{ if(seen['RE jumps']!==undefined){ for(const o of byId('OM')) o.invuln = false; return; } for(const id of ['L1','L2']) for(const l of byId(id)){ l.x = 150*FIELD_K; l.y = 250*FIELD_K; l.hp = l.maxHp; } const o = byId('OM')[0]; if(o){ o.hp = o.maxHp; o.invuln = true; } };
  FS.step(150);
  ${M48_RUN}`);

// F185 (Silvio, 10.12.2026: "Die kommen problemlos ohne Schutz zum
// Sprungpunkt" / "Viel zu tough"): with the player out of it, the hunters
// must bring the convoy down hard - v454 left every ship above 70 %.
const F185_IDLE = (ids)=>`
  const r = {}; const ids = ${JSON.stringify(ids)};
  player.invuln = true; let low = 100;
  let k=0; for(; k<30000 && !waveOver; k+=10){ FS.step(10);
    player.x = 30*FIELD_K; player.y = 480*FIELD_K;
    for(const id of ids){ if(EV_SEEN[id] && !EV_LEFT[id] && !byId(id).length) low = Math.min(low, 0);
      for(const u of byId(id)) low = Math.min(low, Math.round(100*u.hp/u.maxHp)); } }
  r.lowestHull = low;
  r.convoyHurt = low < 50;
  r.lost = ids.filter(id=>EV_SEEN[id] && !EV_LEFT[id] && !byId(id).length).length;
  r.ends = waveOver;
  return r;`;
scenario('F185: M46 with the player out of it - the evacuation ships are hit hard', 'm=46',
  F185_IDLE(['E1','E2','E3','E4','E5','E6','E7','E8','E9','EA','EB','EC','ED','EE','EF','EG']));
scenario('F185: M47 with the player out of it - the convoy is hit hard', 'm=47',
  F185_IDLE(['KK','M1','I1','S1','M2','I2','S2','M3','S3']));

// F184 (Silvio, 10.12.2026, card "Aufteilen"): about half of the enemy
// fighters go for our wingmen and escorts, the rest for the player.
scenario('F184: enemy fighters split between the player and our wingmen', 'm=43', `
  ${STR_MAIN}
  const r = {}; const al = new Set(), pl = new Set();
  for(let k=0; k<6000; k+=50){ FS.step(50);
    for(const e of enemies) if(!e.dead && !(e.warp>0) && e.type==='fighter'){ const t = smallTarget(e); if(t===player) pl.add(e); else if(t && t.side==='ally') al.add(e); } }
  r.onAlly = al.size; r.onPlayer = pl.size;
  r.someOnAllies = al.size >= 2;
  r.someOnPlayer = pl.size >= 2;
  return r;`);

// STR round 3 part 2, M49 A Friend in Need...: a realistic player scans the
// three wrecks one after the other and shoots down the small craft.
const M49_RUN = `
  const r = {};
  r.skyNeb = nebCur;
  r.hope = byId('HO')[0] && Math.round(100*byId('HO')[0].hp/byId('HO')[0].maxHp);
  r.hopeFireLocked = !!byId('HO')[0].noFire;
  r.wreckHull = ['ME','SH','SE'].map(id=>Math.round(100*byId(id)[0].hp/byId(id)[0].maxHp)).join('/');
  r.wreckSubsDown = ['ME','SH','SE'].every(id=>byId(id)[0].subs && byId(id)[0].subs.every(s=>s.dead));
  r.wreckScan = ['ME','SH','SE'].every(id=>byId(id)[0].scan);
  r.noSatisYet = !MLOG.objs.some(o=>/^Satis/.test(o.kurz||''));
  let order = SCAN_ORDER.slice(), cur = null, scanFor = 0;
  let k = 0;
  for(; k<60000 && !waveOver; k+=10){ FS.step(10);
    const sec = fc/TICK_HZ;
    if(IDLE_BAD){ player.invuln = true; player.x = 30*FIELD_K; player.y = 480*FIELD_K; }
    else if(k%200===0){ const sm = enemies.filter(e=>!e.dead && !(e.warp>0) && (e.type==='fighter'||e.type==='bomber')); if(sm.length) sm[(Math.random()*sm.length)|0].hp = 0; }
    // the scan: stand at the next wreck until it is scanned
    if(!cur && order.length && sec > 12){ cur = order.shift(); }
    if(cur){ const w = byId(cur)[0];
      if(!w){ cur = null; }
      else { player.x = w.x + 60; player.y = w.y; if(w.scanned) cur = null; } }
    if(byId('S1').length) note('S1 in'); if(byId('S2').length) note('S2 in'); if(byId('S3').length) note('S3 in');
    for(const id of ['ME','SH','SE']) if(EV_SEEN[id] && !byId(id).length) note(id+' lost');
    for(const id of ['S1','S2','S3']) if(byId(id).some(u=>u.docked||u.dockT>0)) note(id+' docked');
    for(const id of ['S1','S2','S3']) if(EV_LEFT[id]) note(id+' away');
    const ho = byId('HO')[0]; if(ho && ho.warpOut>0) note('Hope jumps');
    if(ho && !ho.noFire) note('Hope guns free');
    const is = byId('IS')[0]; if(is) note('Isis in');
    for(const id of ['VA','BR','SK','BU','SC','G2','H2','G4','H4']) if(byId(id).length) note(id+' in');
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
  r.hopeEnd = byId('HO')[0] ? Math.round(100*byId('HO')[0].hp/byId('HO')[0].maxHp) : 'gone';
  const dr = allies.filter(a=>a.drone).length; r.dronesAlive = dr;
  r.ends = waveOver;
  return r;`;

scenario('STR3 M49 A Friend in Need: a realistic player scans and the Hope leaves', 'm=47', `
  ${STR_MAIN}
  ${F174_SEEN}
  const SCAN_ORDER = ['ME','SH','SE'], IDLE_BAD = false;
  FS.step(150);
  ${M49_RUN}`);

scenario('STR3 M49 A Friend in Need: the player out of it - the mission still ends', 'm=47', `
  ${STR_MAIN}
  ${F174_SEEN}
  const SCAN_ORDER = [], IDLE_BAD = true;
  FS.step(150);
  ${M49_RUN}`);

// STR round 3 part 2, M50 Chasing Shadows (the blockade).
const M50_RUN = `
  const r = {};
  r.skyNeb = nebCur;
  r.node = !!(typeof MISSION_NODES!=='undefined' && MISSION_NODES.length);
  const RUN = ['VI','VL','GI','GM1','GM2','GM3','TI1','TI2','TI3','CA','IO','EU'];
  let k = 0;
  for(; k<60000 && !waveOver; k+=10){ FS.step(10);
    if(IDLE_BAD){ player.invuln = true; player.x = 30*FIELD_K; player.y = 480*FIELD_K; }
    else if(k%DT===0){
      const tg = enemies.filter(e=>!e.dead && !(e.warp>0) && !e.invuln);
      const run = tg.filter(e=>RUN.includes(e.uid)); const sm = tg.filter(e=>e.type==='fighter'||e.type==='bomber');
      const pick = (run.length && Math.random()<0.5) ? run[(Math.random()*run.length)|0] : (sm.length ? sm[(Math.random()*sm.length)|0] : run[0]);
      if(pick) pick.hp -= (pick.type==='fighter'||pick.type==='bomber') ? 1e9 : DMG;
      if(pick && pick.hp<=0) pick.hp = 0;
    }
    for(const id of RUN) if(byId(id).length) note(id+' in');
    for(const id of RUN) if(EV_LEFT[id]) note(id+' through');
    if(byId('K1').length) note('K1 in'); if(byId('K5').length) note('K5 in');
    const inn = byId('IN')[0]; if(inn && inn.hp<=0) note('Intrepid down');
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
  r.intrepidHull = byId('IN')[0] ? Math.round(100*byId('IN')[0].hp/byId('IN')[0].maxHp) : 'gone';
  r.ends = waveOver;
  return r;`;
scenario('STR3 M50 Chasing Shadows: a realistic player holds the blockade', 'm=48', `
  ${STR_MAIN}
  ${F174_SEEN}
  const IDLE_BAD = false, DT = 150, DMG = 450;
  FS.step(150);
  ${M50_RUN}`);
scenario('STR3 M50 Chasing Shadows: the player out of it - the runners get through, the mission ends', 'm=48', `
  ${STR_MAIN}
  ${F174_SEEN}
  const IDLE_BAD = true, DT = 150, DMG = 0;
  FS.step(150);
  ${M50_RUN}`);

// STR round 3 part 2, M51 Secrets Reborn.
const M51_RUN = `
  const r = {};
  r.hadesBeam = beamColE({img:'sdhades', faction:'ntf'}, true)==='#ff7a2a' && beamColE({img:'sdhades', faction:'ntf'}, false)!=='#ff7a2a' && beamColE({img:'deorionright', faction:'ntf'}, true)==='#00ff55';
  let k = 0, dmgT = 0;
  const CR = ['GL','MI','MC','TA'];
  for(; k<95000 && !waveOver; k+=10){ FS.step(10);
    const sec = fc/TICK_HZ;
    if(IDLE_BAD){ player.invuln = true; player.x = 30*FIELD_K; player.y = 480*FIELD_K; }
    else if(k%100===0){
      const live = e=>!e.dead && !(e.warp>0) && !e.invuln;
      const sm = enemies.filter(e=>live(e) && (e.type==='fighter'||e.type==='bomber'));
      if(sm.length){ for(let q=0;q<Math.min(2,sm.length);q++) sm[(Math.random()*sm.length)|0].hp = 0; }
      else { const big = enemies.filter(e=>live(e) && e.uid!=='HA' && !/^P[1-6]$/.test(e.uid));
        const pri = SKIPMODS ? ['RA','RT','JO'] : ['RA','RT','JM','SG','JO']; let t = null;
        for(const id of pri){ t = big.find(e=>e.uid===id); if(t) break; }
        if(!t) t = big[0];
        if(t) t.hp -= DPS; }
    }
    for(const id of ['G3','H2','BR','SK','ZE','OM','DL','EP','HA','P1','P6']) if(byId(id).length) note(id+' in');
    for(const id of ['F1','F2','F3','F4','F5']) if(EV_LEFT[id]) note(id+' away');
    for(const id of ['VH','RG','RN']) if(EV_LEFT[id]) note(id+' away');
    for(const id of ['RA','RT','JO']) if(EV_SEEN[id] && !byId(id).length) note(id+' down');
    for(const id of CR) if(EV_SEEN[id] && !byId(id).length) note(id+' lost');
    const z = byId('ZE')[0]; if(z && z.side==='enemy') note('Zeta hostile');
    if(k%3000===0 && sec>230) log.push(Math.round(sec)+'s left: '+enemies.concat(allies).filter(e=>!e.dead).map(e=>(e.uid||e.img)+(e.warp>0?'(w)':'')).join(','));
  }
  r.log = log;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.buttons = MLOG.objs.map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
  const ha = byId('HA')[0]; r.hadesHull = ha ? Math.round(100*ha.hp/ha.maxHp) : 'gone';
  r.hadesSubs = ha ? String(ha.subs) : '-';
  r.cruisersLeft = CR.filter(id=>byId(id).length).join('+');
  r.enemiesLeft = enemies.filter(e=>!e.dead).map(e=>e.uid+(e.warp>0?'(w)':'')).join(',');
  r.alliesLeft = allies.filter(e=>!e.dead).map(e=>e.uid||e.img).join(',');
  r.spawnQ = spawnQ.map(q=>q.uid).join(',');
  r.flags = Object.keys(EV_FLAG).join('|');
  r.endEv = EV.filter(e=>e.t==='alleZerstoert' && /GL/.test(e.a)).map(e=>e.w+':'+JSON.stringify(Object.keys(e).filter(x=>!['t','a','w','a2','wenn','solange','hold','d'].includes(x)).map(x=>x+'='+e[x]))).join(' ## ');
  r.ends = waveOver;
  return r;`;
scenario('STR3 M51 Secrets Reborn: a realistic player, to the end', 'm=49', `
  ${STR_MAIN}
  ${F174_SEEN}
  const IDLE_BAD = false, DPS = 60, SKIPMODS = false;
  FS.step(150);
  ${M51_RUN}`);
scenario('STR3 M51 Secrets Reborn: modules and sentries left standing - partial', 'm=49', `
  ${STR_MAIN}
  ${F174_SEEN}
  const IDLE_BAD = false, DPS = 60, SKIPMODS = true;
  FS.step(150);
  ${M51_RUN}`);
scenario('STR3 M51 Secrets Reborn: the player out of it - the mission still ends', 'm=49', `
  ${STR_MAIN}
  ${F174_SEEN}
  const IDLE_BAD = true, DPS = 0, SKIPMODS = false;
  FS.step(150);
  ${M51_RUN}`);
scenario('Test bench 93 Arcadia and Hades', 'm=93', `
  ${STR_MAIN}
  let fired=0; for(let k=0;k<40;k++){ FS.step(100); const h=byId('HX')[0]; if(h) fired=Math.max(fired,(h.beams||[]).filter(b=>b.state && b.state!=='idle').length); }
  const r = {}; r.fired=fired;
  const AH = byId('AH')[0], HX = byId('HX')[0], AS = byId('AS')[0];
  r.haveAll = !!(AH && HX && AS); r.which=[!!AH,!!HX,!!AS].join(); r.enemyImgs=enemies.map(e=>e.img+'@'+Math.round(e.x)).join(); r.allyImgs=allies.map(e=>e.img).join();
  r.hostile = !!(AH && enemies.includes(AH));
  r.hxFire = HX ? (HX.beams||[]).filter(b=>b.state && b.state!=='idle').length : -1;
  r.ahShow = !!AH.shieldShow; r.alive = [AH,HX,AS].every(e=>e && e.hp>0);
  return r;`);

// F194 (Silvio, 12.12.2026): M13 - Shivan wings keep jumping in while the
// Halkins docks, and stop for good once the Taranis is taken or the Halkins
// is lost. Measured with a player who clears the field and one who idles.


// F195 (STR round 4, 13.12.2026): M52 Blood of the Innocents - the Hades must
// bring down the Thebes and the station with her real beams; the mission has
// to end on every path.
const M52_RUN = `
  const r = {}; const tl = [];
  let k = 0, tbDown = -1, kaDown = -1, hdIn = -1, minKA = 100;
  const sec0 = ()=>Math.round(fc/TICK_HZ);
  for(; k<80000 && !waveOver; k+=10){ FS.step(10);
    if(IDLE_BAD){ player.invuln = true; player.x = 30*FIELD_K; player.y = 480*FIELD_K; }
    else if(k%100===0){
      const live = e=>!e.dead && !(e.warp>0) && !e.invuln;
      const sm = enemies.filter(e=>live(e) && (e.type==='fighter'||e.type==='bomber'));
      for(let q=0;q<Math.min(KPS,sm.length);q++) sm[(Math.random()*sm.length)|0].hp = 0;
    }
    const ka = byId('KA')[0], hd = byId('HD')[0];
    if(ka) minKA = Math.min(minKA, Math.round(100*ka.hp/ka.maxHp));
    if(hdIn<0 && hd) hdIn = sec0();
    if(tbDown<0 && EV_SEEN.TB && !byId('TB').length) tbDown = sec0();
    if(kaDown<0 && EV_SEEN.KA && !byId('KA').length) kaDown = sec0();
    if(k%2000===0) tl.push(sec0()+'s KA '+(ka?Math.round(100*ka.hp/ka.maxHp):'gone')+'% TB '+(byId('TB')[0]?Math.round(100*byId('TB')[0].hp/byId('TB')[0].maxHp):'gone')+' evac '+['EA','EB','EC'].map(i=>byId(i).length+'/'+(EV_LEFT[i]?'out':'-')).join(' ')+' HT '+(byId('HT').length?'in':(EV_LEFT.HT?'out':'gone'))+' en '+enemies.filter(e=>!e.dead).length);
  }
  r.timeline = tl;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.hadesInAt = hdIn; r.thebesDownAt = tbDown; r.stationDownAt = kaDown; r.stationMinHull = minKA;
  r.evacOut = ['EA','EB','EC'].map(i=>i+':'+(EV_LEFT[i]?'out':(byId(i).length?'alive':'lost'))).join(' ');
  r.hathor = EV_LEFT.HT ? 'out' : (byId('HT').length ? 'alive' : 'lost');
  r.buttons = MLOG.objs.map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
  r.left = enemies.concat(allies).filter(e=>!e.dead).map(e=>e.uid||e.img).join(',');
  r.ends = waveOver;
  return r;`;
scenario('STR4 M52 Blood of the Innocents: a realistic player, to the end', 'm=50', `
  ${STR_MAIN}
  const IDLE_BAD = false, KPS = 2;
  FS.step(150);
  ${M52_RUN}`);
scenario('STR4 M52 Blood of the Innocents: the player out of it', 'm=50', `
  ${STR_MAIN}
  const IDLE_BAD = true, KPS = 0;
  FS.step(150);
  ${M52_RUN}`);
// F195 (STR round 4): M53 Abandon Hope - scans, the Hope's ram and the end.
const M53_RUN = `
  const r = {}; const tl = [];
  let k = 0, ramAt = -1, scanDone = -1, hopeIn = -1, hopeDown = -1, hdOut = -1, minHope = 100, hopeBeamHits = 0, hsDown = -1;
  const sec0 = ()=>Math.round(fc/TICK_HZ);
  const ORDER = ['navigation','communication','weapons','sensors','fighterbay','engines'];
  for(; k<60000 && !waveOver; k+=10){
    const hd = byId('HD')[0];
    if(SCAN && hd && hd.subs){
      const nxt = ORDER.map(id=>hd.subs.find(s=>s.id===id)).find(s=>s && !s.scanned);
      if(nxt){ const p0 = subPos(hd, nxt), p = hullPt(hd, p0.x, p0.y); player.x = p.x; player.y = p.y; player.invuln = true;
               for(let i=0;i<10;i++){ player.x = p.x; player.y = p.y; FS.step(1); } }
      else FS.step(10);
    } else { FS.step(10); if(IDLE_BAD){ player.invuln = true; player.x = 30*FIELD_K; player.y = 480*FIELD_K; } }
    if(k%100===0 && KPS>0){
      const live = e=>!e.dead && !(e.warp>0) && !e.invuln;
      const sm = enemies.filter(e=>live(e) && (e.type==='fighter'||e.type==='bomber'));
      for(let q=0;q<Math.min(KPS,sm.length);q++) sm[(Math.random()*sm.length)|0].hp = 0;
    }
    const hp = byId('HP')[0];
    if(hopeIn<0 && EV_SEEN.HP) hopeIn = sec0();
    if(hp) minHope = Math.min(minHope, Math.round(100*hp.hp/hp.maxHp));
    if(ramAt<0 && EV_RAM.HP) ramAt = sec0();
    if(hopeDown<0 && EV_SEEN.HP && !byId('HP').length) hopeDown = sec0();
    if(hsDown<0 && EV_SEEN.HS && !byId('HS').length) hsDown = sec0();
    if(hdOut<0 && EV_LEFT.HD) hdOut = sec0();
    const hd2 = byId('HD')[0];
    if(scanDone<0 && hd2 && hd2.subs && ['navigation','communication','weapons','sensors'].every(id=>hd2.subs.find(s=>s.id===id).scanned)) scanDone = sec0();
    if(k%1000===0) tl.push(sec0()+'s HD x '+(hd2?Math.round(hd2.x/FIELD_K):'gone')+' hold '+(hd2?hd2.crossHold|0:0)+' HP '+(hp?Math.round(hp.x/FIELD_K)+'/'+Math.round(100*hp.hp/hp.maxHp)+'%':'-')+' HS '+(byId('HS')[0]?Math.round(100*byId('HS')[0].hp/byId('HS')[0].maxHp)+'%':'gone')+' en '+enemies.filter(e=>!e.dead).length);
  }
  r.timeline = tl;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.fourScansAt = scanDone; r.hopeInAt = hopeIn; r.ramAt = ramAt; r.hopeLowestHull = minHope; r.hopeGoneAt = hopeDown; r.hadesThroughAt = hdOut; r.herschelLostAt = hsDown;
  const hd3 = byId('HD')[0]; r.scanned = hd3 && hd3.subs ? hd3.subs.map(s=>s.id+':'+(s.scanned?1:0)).join(' ') : '-';
  r.buttons = MLOG.objs.map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
  r.tally = MLOG.objs.map(o=>(o.kurz||'')+':'+JSON.stringify(objTally(o))+' subs='+(o.subs||'')+' zaehl='+(o.zaehl||'')).join(' | ');
  r.ends = waveOver;
  return r;`;
scenario('STR4 M53 Abandon Hope: the player scans, to the end', 'm=51', `
  ${STR_MAIN}
  const IDLE_BAD = false, SCAN = true, KPS = 2;
  FS.step(150);
  ${M53_RUN}`);
scenario('STR4 M53 Abandon Hope: the player out of it', 'm=51', `
  ${STR_MAIN}
  const IDLE_BAD = true, SCAN = false, KPS = 0;
  FS.step(150);
  ${M53_RUN}`);
// F195 (M54 Last Stand): the whole mission to its end. WEAP_AT / NAV_AT are the
// seconds at which the player's bombs have taken the weapons / the navigation
// subsystem down (-1: never); HULL_DPS is what the player adds to the hull.
const M54_RUN = `
  const r = {}; const tl = [];
  let k = 0, soIn = -1, soDown = -1, hdDown = -1, hdOut = -1, orIn = -1, hrIn = -1, thIn = -1, minSo = 100, fleeSet = -1;
  const sec0 = ()=>Math.round(fc/TICK_HZ);
  const dmg = (hd, id)=>{ const s = hd && hd.subs && hd.subs.find(q=>q.id===id); if(s && !s.dead){ s.hp = 0; s.dead = true; } };
  for(; k<80000 && !waveOver; k+=10){
    FS.step(10);
    if(!PLAYER_OK){ player.invuln = true; player.x = 30*FIELD_K; player.y = 480*FIELD_K; }
    const hd = byId('HD')[0];
    const t = k/TICK_HZ;
    if(typeof NAV_KEEP !== 'undefined' && hd && hd.subs){ const n = hd.subs.find(q=>q.id==='navigation'); if(n && !n.dead){ n.hp = n.maxHp = 1e9; } }
    if(PLAYER_OK && hd){
      if(WEAP_AT>=0 && t>=WEAP_AT) dmg(hd,'weapons');
      if(NAV_AT>=0 && t>=NAV_AT) dmg(hd,'navigation');
      if(HULL_DPS>0 && k%100===0) hd.hp = Math.max(1, hd.hp - HULL_DPS);
    }
    if(k%100===0 && KPS>0){
      const live = e=>!e.dead && !(e.warp>0) && !e.invuln && e.type!=='station';
      const sm = enemies.filter(e=>live(e) && (e.type==='fighter'||e.type==='bomber'));
      for(let q=0;q<Math.min(KPS,sm.length);q++) sm[(Math.random()*sm.length)|0].hp = 0;
    }
    const so = byId('SO')[0];
    if(soIn<0 && EV_SEEN.SO) soIn = sec0();
    if(so) minSo = Math.min(minSo, Math.round(100*so.hp/so.maxHp));
    if(soDown<0 && EV_SEEN.SO && !byId('SO').length) soDown = sec0();
    if(orIn<0 && EV_SEEN.OR) orIn = sec0();
    if(hrIn<0 && EV_SEEN.HR1) hrIn = sec0();
    if(thIn<0 && EV_SEEN.TH) thIn = sec0();
    if(hdDown<0 && !byId('HD').length && !EV_LEFT.HD) hdDown = sec0();
    if(hdOut<0 && EV_LEFT.HD) hdOut = sec0();
    if(fleeSet<0 && hd && hd.fleeT>0) fleeSet = sec0();
    if(k%1500===0) tl.push(sec0()+'s HD '+(hd?Math.round(100*hd.hp/hd.maxHp)+'% w'+(subOK(hd,'weapons')?1:0)+'n'+(subOK(hd,'navigation')?1:0)+' flee '+((hd.fleeT/TICK_HZ)|0):'gone')+' SO '+(so?Math.round(100*so.hp/so.maxHp)+'%':'-')+' en '+enemies.filter(e=>!e.dead).length);
  }
  r.timeline = tl;
  r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
  r.soyakazeIn = soIn; r.soyakazeLowest = minSo; r.soyakazeDown = soDown; r.orffIn = orIn; r.bombersIn = hrIn; r.thetaIn = thIn;
  r.fleeStarted = fleeSet; r.hadesFellAt = hdDown; r.hadesJumpedAt = hdOut;
  r.buttons = MLOG.objs.map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
  r.ends = waveOver;
  return r;`;
scenario('STR4 M54 Last Stand: a realistic player, to the end', 'm=52', `
  ${STR_MAIN}
  const PLAYER_OK = true, WEAP_AT = 50, NAV_AT = 90, HULL_DPS = 60, KPS = 2;
  FS.step(150);
  ${M54_RUN}`);
scenario('STR4 M54 Last Stand: the player out of it', 'm=52', `
  ${STR_MAIN}
  const PLAYER_OK = false, WEAP_AT = -1, NAV_AT = -1, HULL_DPS = 0, KPS = 0;
  FS.step(150);
  ${M54_RUN}`);
scenario('STR4 M54 Last Stand: the jump drive stays whole, the Hades jumps', 'm=52', `
  ${STR_MAIN}
  const PLAYER_OK = true, WEAP_AT = 20, NAV_AT = -1, HULL_DPS = 0, KPS = 2, NAV_KEEP = true;
  FS.step(150);
  ${M54_RUN}`);

// ── FS2 round 1 (M55 to M60, 13.12.2026) ──────────────────────────
// One runner for the whole round: the real mission, stepped to its end with
// a player who shoots down KPS small enemy craft a second (idle: he sits in
// the corner and fires at nothing). It logs when each tracked id arrives and
// when it is gone (dead, or left through a jump), and how the buttons end.
// cfg.extra runs every ten steps with k (step) and t (second) in scope.
function fs2run(name, m, cfg){
  scenario('FS2 R1 ' + name, 'm=' + m, `
    const r = {}; const tl = []; const IDS = ${JSON.stringify(cfg.track||[])};
    const KPS = ${cfg.kps||0}, IDLE = ${cfg.idle?'true':'false'}, MAXS = ${cfg.maxSec||900};
    const first = {}, gone = {}, minHull = {};
    const sec0 = ()=>Math.round(fc/TICK_HZ);
    const hullOf = id=>{ const u = byId(id)[0]; return u ? Math.round(100*u.hp/u.maxHp) : null; };
    FS.step(150);
    let k = 0;
    for(; k<MAXS*TICK_HZ && !waveOver; k+=10){
      FS.step(10);
      const t = k/TICK_HZ;
      if(IDLE){ player.invuln = true; player.x = 30*FIELD_K; player.y = 480*FIELD_K; }
      else if(KPS>0 && k%100===0){
        const live = e=>!e.dead && !(e.warp>0) && !e.invuln && e.type!=='station' && !e.scenery;
        const sm = enemies.filter(e=>live(e) && (e.type==='fighter'||e.type==='bomber'));
        for(let q=0;q<Math.min(KPS,sm.length);q++) sm[(Math.random()*sm.length)|0].hp = 0;
      }
      ${cfg.extra||''}
      for(const id of IDS){
        const n = byId(id).length;
        if(first[id]==null && (n>0 || EV_SEEN[id])) first[id] = sec0();
        if(first[id]!=null && gone[id]==null && n===0 && !spawnQ.some(q=>q.uid===id)) gone[id] = sec0() + (EV_LEFT[id] ? 'j' : 'x');
        const h = hullOf(id); if(h!=null) minHull[id] = Math.min(minHull[id]==null?999:minHull[id], h);
      }
      if(k%1500===0) tl.push(sec0()+'s '+IDS.filter(id=>byId(id).length).map(id=>id+':'+byId(id).length+(hullOf(id)!=null?'/'+hullOf(id)+'%':'')).join(' ')+' | spawnQ '+spawnQ.length+' enemies '+enemies.filter(e=>!e.dead).length);
    }
    r.timeline = tl;
    r.endedAtSec = waveOver ? Math.round(k/TICK_HZ) : -1;
    r.arrivedAt = first; r.goneAt = gone; r.lowestHull = minHull;
    r.buttons = MLOG.objs.map(o=>(o.kurz||o.txt)+':'+o.st).join(', ');
    r.left = enemies.concat(allies).filter(e=>!e.dead).map(e=>e.uid||e.img).join(',');
    r.ends = waveOver;
    ${cfg.after||''}
    return r;`);
}

fs2run('M55 Surrender, Belisarius!: a realistic player, to the end', 55, {kps:2, track:['I1','I2','LE','CA','GE','AQ','AR','PS','BL','ZE','TH']});
fs2run('M55 Surrender, Belisarius!: the player out of it', 55, {idle:true, track:['I1','I2','LE','CA','GE','AQ','AR','PS','BL','ZE','TH']});
// dps: percent of full hull a tracked capital ship or freighter loses each second from the player's side
function dpsCode(d){ return Object.entries(d||{}).map(([id,p])=>`for(const u of byId('${id}')) if(!u.invuln && !(u.warp>0) && k%100===0) u.hp = Math.max(0, u.hp - u.maxHp*${p}/100);`).join('\n'); }
fs2run('M57 The Romans Blunder: a realistic player', 57, {kps:2, maxSec:420, track:['IC','GL','IM','FR1','FR2','AQ','SC','GE','LE','PS','DE'], extra:dpsCode({GL:1.2,IM:1.2,FR1:2,FR2:2})+`if(k%500===0) tl.push('pos '+sec0()+' '+['IC','GL','IM','FR1','FR2','PS'].map(id=>{const u=byId(id)[0]; return u?id+'='+Math.round(u.x/FIELD_K)+','+Math.round(u.y/FIELD_K):''}).join(' '));`});
fs2run('M57 The Romans Blunder: the player out of it', 57, {idle:true, maxSec:420, track:['IC','GL','IM','FR1','FR2','AQ','SC','GE','LE','PS','DE']});
fs2run('M58 The Price of Vigilance: a realistic player', 58, {kps:2, maxSec:420, track:['VG','NF1','NF2','AZ','M1','M2','M3','M4','DA','DE'], extra:dpsCode({AZ:0.8})+`if(k%300===0) tl.push('az '+sec0()+' '+(()=>{const u=byId('AZ')[0]; return u?Math.round(u.x/FIELD_K)+','+Math.round(u.y/FIELD_K)+' vy='+u.vy.toFixed(2)+' tx='+Math.round(u.targetX/FIELD_K)+' lane='+(!!u._lane)+' ram='+(!!u.capRam)+' hunt='+(u.hunt||''):'-'})());`});
fs2run('M58 The Price of Vigilance: the player out of it', 58, {idle:true, maxSec:420, track:['VG','NF1','NF2','AZ','M1','M2','M3','M4','DA','DE']});
fs2run('M59 A Lion at the Door: a realistic player', 59, {kps:2, maxSec:600, track:['BH','VI','CA','LI','LE','AR','AQ','SC','GO','FA','FB','FC','FD','CT','DA','DE','EP'], extra:dpsCode({BH:1,GO:1,FA:2,FB:2,FC:2,FD:2})+`if(byId('FB')[0] && (globalThis.__n=(globalThis.__n||0)+1)<=3) tl.push('fr '+sec0()+' '+['FA','FB','FC','FD'].map(id=>{const u=byId(id)[0]; return u?id+' y'+u.y.toFixed(0)+' wy'+(u.warpY||0).toFixed(0)+' min'+(u.minY||0).toFixed(0)+' esc'+u.escY0+' w'+u.warp+' mw'+u.warpMax:''}).join(' | ')+' '+['FA','FB','FC','FD','KB0','KC0'].map(id=>{const u=byId(id)[0]; return u?id+'='+Math.round(u.x/FIELD_K)+','+Math.round(u.y/FIELD_K)+' w'+Math.round(u.warp||0)+(u.portalWarp?'P':'')+(u.escaping?'e':''):''}).join(' '));`});
fs2run('M59 A Lion at the Door: the player out of it', 59, {idle:true, maxSec:600, track:['BH','VI','CA','LI','LE','AR','AQ','SC','GO','FA','FB','FC','FD','CT','DA','DE','EP']});
fs2run('M60 Mystery of the Trinity: a realistic player', 60, {kps:2, maxSec:600, track:['TR','DI','W1','W2','W3','W4','W5','W6','W7','W8','W9','WA','WB','WC','WD','WE','WF','WG','WH','WI','WJ','WK','WL','WM','WN','WO','WP','ZE','KA','IO'], extra:`if(k===600){const t=byId('TR')[0]; if(t){player.x=t.x-60*FIELD_K; player.y=t.y;}}`});
fs2run('M56 The Place of Chariots: a realistic player', 56, {kps:2, maxSec:400, track:['BO','IC','F1','F2','F3','CA','AQ','AR','PI','VI','DM'], extra:`if(k%1500===0) tl.push('bo '+sec0()+' '+JSON.stringify(Object.keys((byId('BO')[0]||{})._chunkT||{}))+' ic:'+JSON.stringify((byId('IC')[0]||{}).hidden)); if(k%1500===0) tl.push('flags '+sec0()+' '+Object.keys(EV_FLAG).join(',')+' T:'+['T1','T2','T3'].map(i=>byId(i).length+'/'+(byId(i)[0]&&byId(i)[0].scanned)).join(' '));if(k%100===0){ const ids=['S1','S2','S3','S4','S5','S6','S7','S8','T1','T2','T3']; ids.forEach((id,n)=>{ const u=byId(id)[0]; if(u && !u.scanned && sec0()>20+n*4) u.scanned=true; }); if(EV_FLAG.trans) for(const u of byId('BO')) u.hp=Math.max(0,u.hp-u.maxHp*0.02); }`+dpsCode({F1:6,F2:6,F3:6})});
// ── F234 (v606): no items, no lives - points for objectives, a death costs some
// F239 (Silvio, 24.12.2026): the end of the FreeSpace 1 ark, won and lost,
// its figures, the way back into it, and the cards of the start screen.
const ARK_TOOLS = `
  const at = r=>({clientX: CVS.getBoundingClientRect().left + (r.x+r.w/2)*CVS.getBoundingClientRect().width/W,
                  clientY: CVS.getBoundingClientRect().top + (r.y+r.h/2)*CVS.getBoundingClientRect().height/H});
  const press = r=>{ CVS.dispatchEvent(new MouseEvent('mousedown', Object.assign({button:0, bubbles:true}, at(r))));
                     CVS.dispatchEvent(new MouseEvent('mouseup', Object.assign({button:0, bubbles:true}, at(r)))); };
  const said = f=>{ const o = ctx.fillText, l = []; ctx.fillText = function(t, ...a){ l.push(String(t)); return o.call(ctx, t, ...a); };
                    try{ f(); } finally { delete ctx.fillText; } return l.join('|') + '|' + l.filter(t=>t.length===1).join(''); };
  const btn = id=>window._arkRects.find(b=>b.id===id);
  const ready = ()=>{ ARK_END.t0 = performance.now() - 20000; };
`;
scenario('F239 M32 won: the emblem, the words, the figures and the choice', 'm=32', ARK_TOOLS + `
  const r = {}; FS.step(6*TICK_HZ); playerDie();
  const lu = byId('LU')[0];
  for(const q of lu.reactors){ const p = reactorPos(lu, q); damageEnemy(lu, 1e6, p.x, p.y, true, 'bolt'); }
  r.comes = FS.until(()=>GS==='arkend', 6000, true) >= 0;
  r.won = !!ARK_END && ARK_END.won === true;
  r.lucifer = !!ARK.kills['SD LUCIFER'] && ARK.kills['SD LUCIFER'].n === 1;
  r.death = ARK.deaths === 1; r.objective = ARK.done >= 1 && ARK.fail === 0;
  draw(); press(btn('fs1')); r.earlyPressStartsNothing = GS === 'arkend';
  ready(); const l = said(draw);
  r.words = l.includes('FREESPACE 1 COMPLETE') && l.includes('The Great War is won.') && l.includes('SD LUCIFER');
  r.noRetry = !btn('retry'); r.locked = !btn('str').open && !btn('fs2').open && !btn('endless').open;
  press(btn('str')); press(btn('endless')); r.lockedDoNothing = GS === 'arkend';
  press(btn('fs1')); r.replay = GS === 'playing' && wave === 1 && ARK.deaths === 0 && !Object.keys(ARK.kills).length && score === START_PTS;
  FS.step(200); draw(); r.runs = MLOG.t > 0;
  return r;`);
scenario('F239 M32 lost: Sol is reached, the mission can be flown again', 'm=32', ARK_TOOLS + `
  const r = {}; MISSION_START.score = 4321; ARK.done = MISSION_START.ark.done = 7;
  FS.step(6*TICK_HZ); playerDie(); score = 9999;
  // nobody left to hurt her
  r.comes = FS.until(()=>{ for(const a of allies) if(/^D\\d$/.test(a.uid||'')) a.hp = 0; return GS==='arkend'; }, 30000, false) >= 0;
  r.lost = !!ARK_END && ARK_END.won === false; r.failed = ARK.fail >= 1;
  const deaths0 = ARK.deaths; ready(); const l = said(draw);
  r.words = l.includes('THE LUCIFER HAS REACHED SOL') && l.includes('Earth is lost and so is The Great War.') && !l.includes('SD LUCIFER');
  r.both = btn('retry').open && btn('fs1').open;
  press(btn('retry'));
  r.again = GS === 'playing' && wave === 32 && score === 4321;
  r.countedOnce = ARK.done === 7 && ARK.fail === 0 && ARK.deaths === deaths0 && deaths0 >= 1;
  FS.step(300); r.runs = byId('LU').length === 1;
  return r;`);
scenario('F239 kills: his last hit or his share, by class; a wingman\'s kill is not his', 'm=1', `
  const r = {}; FS.step(300);
  const mk = ()=>{ const e = mkEnemy('fi_ntf', 'fianubis', 2000); e.warp = 0; e.sh = e.maxSh = 0; e.uid = ''; enemies.push(e); return e; };
  const n = ()=>(ARK.kills['PVF ANUBIS']||{n:0}).n;
  const go = (own, by)=>{ const a = n(), e = mk(); if(own) damageEnemy(e, e.maxHp*own, e.x, e.y, true);
    if(!e.dead && e.hp > 0) damageEnemy(e, 1e6, e.x, e.y, by); e.hp = Math.min(e.hp, 0); reapEnemies(); return n() - a; };
  r.last = go(0, true) === 1; r.wingman = go(0, false) === 0; r.touched = go(0.1, false) === 0; r.share = go(0.5, false) === 1;
  r.noShips = !arkGroup('fcsc5') && !arkGroup('sgtrident') && !arkGroup('ephermes') && arkGroup('trazrael') === 'fr' && arkGroup('sdlucifer') === 'big';
  return r;`);
scenario('F239 M32 kills: the Lucifer is his only with the last reactor or his share of them', 'm=32', `
  const r = {}; FS.step(300);
  const lu = enemies.find(e=>e.reactorOnly), n = ()=>(ARK.kills[shipName(lu.img, lu.type)]||{n:0}).n;
  const hit = (q, d, by)=>{ const p = reactorPos(lu, q); damageEnemy(lu, d, p.x, p.y, by); };
  // own: his share of every reactor; graze: his round on her plain hull at the very end; last: who takes the last one
  const go = (own, graze, last)=>{ const a = n();
    for(const q of lu.reactors){ q.dead = false; q.hp = q.maxHp; }
    lu.hp = lu.maxHp; lu.dead = false; lu.pDmg = 0; lu.ptsGot = 0; lu.pLast = false;
    lu.reactors.forEach((q, i)=>{ const end = i === lu.reactors.length-1;
      if(own) hit(q, q.maxHp*own, true);
      if(end && graze) damageEnemy(lu, 50, lu.x + 1e5, lu.y, true);
      hit(q, 1e6, end && last); });
    r.down = (r.down !== false) && lu.reactors.every(q=>q.dead);
    arkKill(lu); return n() - a; };
  r.ursas = go(0.01, false, false) === 0; r.grazed = go(0.01, true, false) === 0;
  r.share = go(0.4, false, false) === 1; r.last = go(0, false, true) === 1;
  return r;`);
scenario('F239 score, time and support called on the end screen', 'm=7', ARK_TOOLS + `
  const r = {}; score = 90000; const id = Object.keys(ALLY_DEFS).find(k=>{ allyCd = 0; return callAlly(k); });
  allies = []; allyCd = 0; score = 90000; r.second = callAlly(id);
  const n = Object.keys(ARK.calls); r.byClass = n.length === 1 && ARK.calls[n[0]] === 2;
  const t0 = ARK.time; FS.step(300); r.time = ARK.time - t0 === 300;
  const t1 = ARK.time; restartMission();
  r.retry = ARK.time === t1 && !Object.keys(ARK.calls).length;   // paid back with the points, the time was flown
  ARK.calls[n[0]] = 2; ARK.time = 3725*TICK_HZ; score = 52006; arkShow(true); ready(); const l = said(draw);
  r.shown = l.includes('SCORE|52,006') && l.includes('TIME|1:02:05') && l.includes('SUPPORT CALLED|2') && l.includes('2|'+n[0]);
  return r;`);
scenario('F239 objectives by mission behind the buttons on the left', '', ARK_TOOLS + `
  const r = {}; ARK_DEMO = 'win'; arkDemo(); ready(); draw();
  const mid = q=>({x:q.x+q.w/2, y:q.y+q.h/2, w:0, h:0}), hot = f=>ARK_END.hot.find(f);
  const n = {}; for(const o of ARK.objs) n[o.st] = (n[o.st]||0) + 1;
  r.sameSum = n.done === ARK.done && n.part === ARK.part && n.fail === ARK.fail && n.done > 20 && n.part > 0 && n.fail > 0;
  r.shipsFirst = said(draw).includes('SHIPS DESTROYED|') && !!hot(q=>q.view==='done') && !!hot(q=>q.view==='part') && !!hot(q=>q.view==='fail');
  press(mid(hot(q=>q.view==='done')));
  const seen = []; let pages = 0;
  for(let i = 0; i < 20; i++){ seen.push(said(draw)); pages++; const p = ARK_END.page, nx = hot(q=>q.page===p+1); if(!nx) break; press(mid(nx)); }
  const all = seen.join('|');
  r.everyMission = ARK.objs.filter(o=>o.st==='done').every(o=>all.includes('|'+o.w+'  '+o.name.toUpperCase()+'|'));
  r.uncut = !all.includes('\\u2026') && ARK.objs.filter(o=>o.st==='done').every(o=>all.split('|').join(' ').includes(o.txt)); r.pages = pages === ARK_END.pages && pages > 1;
  r.stays = GS === 'arkend';
  press(mid(hot(q=>q.view==='fail'))); const f = said(draw); r.failed = f.includes(ARK.objs.find(o=>o.st==='fail').txt) && ARK_END.page === 0;
  press(mid(hot(q=>q.view==='fail'))); r.back = ARK_END.view === null;
  // the real tally keeps the mission with the objective, and a second try drops it
  arkReset(); wave = 3; const s = arkSnap(); MLOG.objs = [{txt:'A', st:'done'}, {txt:'B', st:'fail'}, {txt:'C', st:'open'}]; arkTally();
  r.tally = ARK.objs.length === 2 && ARK.objs[1].w === 3 && ARK.objs[1].name === SCRIPT_WAVES[3].name && ARK.objs[1].st === 'fail';
  arkBack(s); r.retry = ARK.objs.length === 0 && ARK.done === 0;
  return r;`);
scenario('F239 start screen: four cards, only FreeSpace 1 starts', '', ARK_TOOLS + `
  const r = {}; introSkip(); draw();
  const c = window._titleCards; r.four = c.length === 4 && c.every(q=>q.x >= 0 && q.x+q.w <= W && q.y+q.h <= H);
  press({x:W/2-5, y:H-20, w:10, h:10}); r.emptySky = GS === 'title';
  for(const q of c.slice(1)) press(q); r.locked = GS === 'title';
  titleCtls = true; draw(); press({x:c[0].x, y:c[0].y, w:9, h:9}); r.keysClose = GS === 'title' && !titleCtls;
  draw(); press(window._titleCards[0]); r.starts = GS === 'playing' && wave === 1;
  return r;`, true);

scenario('F234 a death costs 1000 points, and says so', 'm=1', `
  const r = {}; FS.step(200);
  score = 2500; PL._score = 2500; PTS_MSGS = []; playerDie();
  r.cost = score === 1500; r.goesOn = GS === 'playing';
  r.shown = PTS_MSGS.length === 1 && PTS_MSGS[0].txt === '-1000' && PTS_MSGS[0].tone === 'bad';
  const l0 = PL.loss; update(); r.logged = PL.loss - l0 >= 1000 && PL.events.some(e=>/^death/.test(e.txt));
  return r;`);
scenario('F234 game over: too few points, the same mission again with the points it began with', 'm=3', `
  const r = {}; canPayDeath = FS.canPay; score = 300; MISSION_START.score = 300;
  FS.step(400);
  score = 999; playerDie();
  r.over = GS === 'gameover';
  toTitleOrLaunch();
  r.playing = GS === 'playing'; r.sameMission = wave === 3; r.pointsBack = score === 300;
  r.fresh = MLOG.t === 0 && MLOG.objs.length === 0 && spawnT === 0 && player.hp === player.maxHp;
  FS.step(300); r.runs = spawnT > 0 && enemies.length + allies.length > 0 && MLOG.objs.length > 0;
  score = 1000; playerDie(); r.exactlyEnough = GS === 'playing' && score === 0;
  return r;`);
scenario('F234 objectives pay: 1000 main, 500 bonus, half for a part, nothing for a failure', 'm=1', `
  const r = {}; FS.step(200);
  const go = (side, st)=>{ MLOG.objs = [{txt:'T', kurz:'T', side:side, st:'open', zu:''}]; score = 100; PTS_MSGS = [];
    mlogLogButtons(); const before = score; MLOG.objs[0].st = st; mlogLogButtons(); mlogLogButtons();
    return (before - 100)+'|'+(score - 100)+'|'+(PTS_MSGS.length ? PTS_MSGS[0].txt+' '+PTS_MSGS[0].tone : '-')+'|'+PTS_MSGS.length; };
  r.main  = go('', 'done')      === '0|1000|+1000 good|1';
  r.mainPart = go('', 'part')   === '0|500|+500 part|1';
  r.fail  = go('', 'fail')      === '0|0|+0 bad|1';
  r.bonus = go('bonus', 'done') === '0|500|+500 good|1';
  r.side  = go('neben', 'part') === '0|250|+250 part|1';
  r.hint  = go('tipp', 'done')  === '0|0|-|0';
  // a result the mission corrects later takes back what was too much
  go('', 'done'); MLOG.objs[0].st = 'fail'; mlogLogButtons(); r.corrected = score === 100;
  // an automatic result waits for the mission's own word
  MLOG.objs = [{txt:'T', side:'', st:'done', auto:true, stT:fc, zu:'x'}]; score = 100; mlogPayObjectives(); r.autoWaits = score === 100;
  MLOG.objs[0].stT = fc - OBJ_PTS_WAIT; mlogPayObjectives(); r.autoPays = score === 1100;
  // M5: no +0 while the mission can still make a partial success of it
  { const ev0 = EV; EV = [{w:'zielteil'}]; PTS_MSGS = [];
    MLOG.objs = [{txt:'T', side:'', st:'fail', auto:true, stT:fc - 500, zu:'x'}]; score = 100; mlogPayObjectives();
    r.failWaits = PTS_MSGS.length === 0;
    MLOG.objs[0].st = 'part'; MLOG.objs[0].autoUsed = true; mlogPayObjectives();
    r.partOnly = PTS_MSGS.length === 1 && PTS_MSGS[0].txt === '+500' && score === 600; EV = ev0; }
  // a bare result line is no order
  MLOG.objs = []; score = 100; mlogResult('done', 'JUST A LINE'); mlogLogButtons(); r.lineIsFree = score === 100;
  return r;`);
// v610: 'silent' reached the ship, but a freighter on a dock run without an
// order was never asked - the Turtles shot Silvio's wingmen down (M10).
scenario('F234 neutral freighters never fire, not even when shot at', 'm=10', `
  FS.fakeImages(); launchGame();
  let seen = 0, shots = 0, max = 0;
  const cf = capitalFire;
  capitalFire = function(e){ const n = eBullets.length; cf(e); if(e.type==='freighter') shots += Math.max(0, eBullets.length - n); };
  for(let k=0;k<2400;k++){ if(typeof briefOpen!=='undefined'&&briefOpen) briefClose();
    player.hp = player.maxHp; update();
    const T = enemies.filter(e=>/^T[1-4]$/.test(e.uid||'')); max = Math.max(max, T.length);
    for(const t of T) if(!(t.warp>0)){ seen++; if(k===600) damageEnemy(t, 5, t.x, t.y, true); } }
  capitalFire = cf;
  const r = {fourTurtles: max === 4, seenInField: seen > 1000, noShots: shots === 0};
  return r;`);
scenario('F234 rocks and protected cargo bring nothing, a foe her hull', 'm=3', `
  const r = {}; FS.step(500);   // the cargo button comes after 3 s

  const hit = e=>{ score = 0; SCORE_FRAC = 0; const h = e.hp; damageEnemy(e, 5, e.x, e.y, true, 'bolt'); return e.hp < h ? score : 'no damage'; };
  const cargo = byId('CG')[0] || byId('C5')[0] || byId('P1')[0];
  r.cargoThere = !!cargo; if(cargo){ cargo.invuln = false; r.cargo = hit(cargo) === 0; }
  const foe = enemies.find(e=>e.type==='fighter' && !e.friend);
  r.foeThere = !!foe; if(foe){ foe.sh = 0; foe.warp = 0; r.foe = hit(foe) > 0; }
  if(foe){ const t = foe.type, u = foe.uid; foe.uid = ''; foe.type = 'asteroid'; r.rock = noPts(foe); foe.type = t; foe.uid = u; }
  return r;`);
scenario('F234 support costs the hull she really has', 'm=1&ui=1', `
  const r = {}; FS.step(100);
  r.startPoints = score >= UI_START_PTS;
  score = 1e6; callCd = 0;
  const _ar = allyReady; allyReady = ()=>true;
  const n = allies.length, cost = allyCost('ter_fenris'); callAlly('ter_fenris'); allyReady = _ar; FS.step(20);
  const a = allies.find(x=>x.callCost);
  r.cost = cost; r.paid = score <= 1e6 - cost + 50; r.hull = !!a && Math.abs(a.maxHp - cost) <= 1;
  return r;`);
// ── F220 / F221 (v592): Silvio's test of v591 and round 5 ─────────────────
scenario('F220 M3: the crate never scanned - the Omega does not leave and the mission stays open', 'm=3', `
  const r = {}; let k = 0;
  FS.step(300);
  for(; k<9000 && !waveOver; k+=10){ FS.step(10); player.hp = player.maxHp; if(k%200===0) FS.killSmall(); }
  r.crateThere = byId('P1').length > 0; r.unscanned = !byId('P1').some(u=>u.scanned);
  r.omegaStays = !EV_LEFT.OM; r.open = !waveOver;
  return r;`);
scenario('F220 M20: a freighter jumping out with her cargo keeps her nose on the vortex', 'm=20', `
  const r = {}; let k = 0, worst = 0, seen = 0; const a0 = {};
  for(; k<16000 && !waveOver && seen<120; k+=2){ FS.step(2); player.hp = player.maxHp;
    for(const id of ['DU1','DU2','RT1','RT2']) for(const o of byId(id)) if(o.warpOut > 0){ seen++;
      const n = ordNose(o); if(a0[id] === undefined) a0[id] = n; worst = Math.max(worst, Math.abs(ordWrap(n - a0[id]))); } }
  r.seen = seen > 20; r.turnsDeg = Math.round(worst*180/Math.PI); r.holdsHerNose = worst < 0.05;
  return r;`);
scenario('F220 M19: a small craft taken out of the fight launches nothing', 'm=19', `
  const r = {}; let k = 0;
  FS.step(300);
  const d = byId('DR')[0]; r.there = !!d;
  d.scenery = true; d.invuln = true;
  let n = 0; const f = fireSecondaries, g = smallFire;
  fireSecondaries = function(e){ if(e === d) n++; return f.apply(this, arguments); };
  smallFire = function(e){ if(e === d) n++; return g.apply(this, arguments); };
  for(; k<600; k+=10) FS.step(10);
  r.silent = n === 0;
  return r;`);
scenario('F221 M22: the Lucifer jumps out where she stands', 'm=22', `
  const r = {}; FS.step(200);
  evFire({t:'sek', w:'einwarpen', a:'LU', wa:'LU', a2:'LU'}); FS.step(700);
  const L = byId('LU')[0]; r.there = !!L; const x = L.x;
  evFire({t:'sek', w:'raus', a:'LU', wa:'LU', a2:'LU'}); FS.step(3);
  r.leaving = L.warpOut > 0; r.stays = Math.abs(L.x - x) < 40;
  return r;`);
scenario('F221 M23: the Lucifer over Vasuda Prime is silent, the planet beam stands', 'm=23', `
  const r = {}; FS.step(300);
  const L = byId('LU')[0]; r.there = !!L; r.silent = holdsFire(L) === true;
  r.beam = !!L.bombard && L.bombard.px === 0.14 && SCRIPT_WAVES[23].planet.fix === true;
  return r;`);
scenario('F222 M16: the Kappa come after the victory, right at the depot, and leave with the cargo', 'm=16', `
  const r = {early:false}; let seen = false, end = false, dock = 0;
  for(let k=0;k<9000 && !end;k++){
    if(k > 300 && k%50 === 0) for(const e of enemies.slice()) if(['G1','G2','G3','G4','VG','CN','AN','AR','T1','T2','T3'].includes(e.uid) && !(e.warp > 0)) FS.killId(e.uid);
    FS.step(1); player.hp = player.maxHp;
    const K = byId('K1').concat(byId('K2'), byId('K3'));
    if(K.length && enemies.some(function(e){ return ['AR','T1','T2','T3'].includes(e.uid) && !e.dead; })) r.early = true;
    if(K.length && !seen){ seen = true; r.near = K.every(function(q){ return q.x < 280*FIELD_K; }); const I = byId('IO')[0]; r.iota = !!I && Math.abs(I.x - 262*FIELD_K) < 60*FIELD_K; }
    for(const q of K) if(q.warpOut > 0 && q.dockedTo) q._ldd = true;
    dock = Math.max(dock, K.filter(function(q){ return q._ldd; }).length);
    end = seen && !K.length;
  }
  r.early = !r.early; r.came = seen; r.gone = end; r.loaded = dock >= 2;
  return r;`);
scenario('F222 M20: the sentry guns take the disguised player for one of theirs', 'm=20', `
  const r = {}; FS.step(200); let shots = 0; const f0 = smallFire;
  smallFire = function(e, t){ if(e.type === 'sentry' && t === player) shots++; return f0.apply(this, arguments); };
  const G = byId('G1')[0]; player.x = G.x - 150; player.y = G.y + 60; FS.step(600);
  r.quiet = shots === 0; blowCover(); FS.step(600); r.blownFires = shots > 0;
  return r;`);
scenario('F222 M20: the Eva and the Lucifer come out of the node', 'm=20', `
  const r = {}; FS.step(200); const N = SCRIPT_WAVES[20].nodes[0];
  for(const id of ['EV','LU']){ evFire({t:'sek', w:'einwarpen', a:id, wa:id, a2:id}); FS.step(20);
    const g = fsWarp(byId(id)[0]); r[id] = !!g && Math.hypot(g.px - N.x*FIELD_K, 0) < 20*FIELD_K; }
  return r;`);
scenario('F222 M22: the Lucifer arrives right of the Galatea and burns her without a turn, bombers beside her', 'm=22', `
  const r = {}; FS.step(200); const G = byId('GA')[0];
  evFire({t:'sek', w:'einwarpen', a:'LU', wa:'LU', a2:'LU'}); evFire({t:'sek', w:'einwarpen', a:'BH', wa:'BH', a2:'BH'}); FS.step(5);
  const b = eBox(G); r.bombers = byId('BH').length > 2 && byId('BH').every(function(q){ return Math.max(b[0]-q.x, q.x-b[0]-b[2], b[1]-q.y, q.y-b[1]-b[3]) < 60*FIELD_K; });
  FS.step(700); const L = byId('LU')[0]; r.right = eBox(L)[0] > b[0] + b[2]; let t = 0;
  for(let k=0;k<1500;k++){ FS.step(1); t = Math.max(t, Math.abs(L.ang||0)); } r.noTurn = t < 0.05; r.burns = G.hp < G.maxHp*0.9;
  return r;`);
scenario('F222 M23: the planet beam keeps its root on the drawn hull', 'm=23', `
  const r = {}; FS.step(300); const L = byId('LU')[0]; if(typeof BM_T0 !== 'undefined') spawnT = BM_T0 + 600;   // v635: she fires in salvos, look while she does
  const z0 = f3dMidZ, b0 = bombardBand, t0 = bombardTarget; let at = null;
  f3dMidZ = function(e){ return e === L ? -200 : 0; };
  bombardTarget = function(){ return {x:100, y:100, r:100, h:100}; };
  bombardBand = function(x, y){ if(!at) at = {x:x, y:y}; };
  try{ drawBombard(); } finally { f3dMidZ = z0; bombardBand = b0; bombardTarget = t0; }
  const m = mountPos(L, {dx:L.bombard.dx, dy:L.bombard.dy}), w = f3dPersp(m.x, m.y, -200);
  r.drawn = !!at; r.moved = Math.hypot(w.x-m.x, w.y-m.y) > 1; r.onHull = !!at && Math.hypot(at.x-w.x, at.y-w.y) < 0.5;
  return r;`);
// F223 (Silvio's test of v593)
scenario('F223 M5: the pod of the Plato starts nose first', 'm=5', `
  const r = {}; FS.step(100); evFire({t:'sek', w:'einwarpen', a:'H1', wa:'H1', a2:'H1'}); FS.step(3); const H = byId('H1')[0]; let t = 0;
  for(let k=0;k<200;k++){ const n = fsNose(H); t = Math.max(t, Math.abs(Math.atan2(n.y, n.x))); FS.step(1); } r.there = !!H; r.noseFirst = t < 0.4;
  return r;`);
scenario('F223 M9: the convoy jumps in facing the way it flies', 'm=9', `
  const r = {}; FS.step(100); for(const id of ['AN','OM']) evFire({t:'sek', w:'einwarpen', a:id, wa:id, a2:id}); FS.step(20);
  for(const id of ['AN','OM']) r[id] = byId(id).length > 0 && byId(id).every(function(q){ return fsNose(q).x < -0.8; });
  return r;`);
scenario('F223 M24: the Kappa freighters jump in facing their node', 'm=24', `
  const r = {}; FS.step(100); for(const id of ['K9','K10','K11','K1','K2','K3']) evFire({t:'sek', w:'einwarpen', a:id, wa:id, a2:id}); FS.step(20);
  for(const id of ['K9','K10','K11','K1','K2','K3']) r[id] = byId(id).length > 0 && byId(id).every(function(q){ return fsNose(q).x < -0.8; });
  return r;`);
scenario('F223 M18: the traps go off - the Dobbs and the Stern blow up with their containers', 'm=18', `
  const r = {}; FS.step(100); for(const id of ['K3','K4']) for(const q of byId(id)) q.invuln = true;
  if(!byId('K3').length){ for(const f of ['F2','F3','F4']) evFire({t:'sek', w:'abwerfen', a:f, wa:f, a2:f}); }
  for(const id of ['DO','ST']) evFire({t:'sek', w:'einwarpen', a:id, wa:id, a2:id});
  for(let k=0;k<6000 && !(EV_SEEN.ST && !byId('ST').length);k++){ for(const e of enemies) if(!e.dead && isSmallShip(e)){ e.hp = 0; damageEnemy(e, 99999); } for(const q of byId('DO').concat(byId('ST'))) q.shieldT = 0; FS.step(1); }
  r.dobbs = !byId('DO').length && !EV_LEFT.DO; r.k3 = !byId('K3').length && !EV_LEFT.K3; r.stern = !byId('ST').length && !EV_LEFT.ST; r.k4 = !byId('K4').length && !EV_LEFT.K4;
  return r;`);
scenario('F223 M22: air between the bows of the Lucifer and the Galatea', 'm=22', `
  const r = {}; FS.step(200); evFire({t:'sek', w:'einwarpen', a:'LU', wa:'LU', a2:'LU'}); FS.step(900);
  const G = eBox(byId('GA')[0]), L = eBox(byId('LU')[0]); r.metres = Math.round((L[0] - G[0] - G[2])/SHEET_UPM); r.air = L[0] - G[0] - G[2] > G[2];   // F224: more than her own length r.galateaInField = G[0] > 0;
  return r;`);
scenario('F223 M25: ten drones mend at the rate the mission sets', 'm=25', `
  const r = {}; FS.step(100); evFire({t:'sek', w:'einwarpen', a:'IS', wa:'IS', a2:'IS'}); const H = byId('HO')[0], I = SCRIPT_WAVES[25].u.find(function(u){ return u.id === 'IS'; });
  const clear = function(){ for(const e of enemies) if(!e.dead && isSmallShip(e)){ e.hp = 0; damageEnemy(e, 99999); } };
  for(let k=0;k<2500;k++){ clear(); FS.step(1); } const h0 = H.hp/H.maxHp; for(let k=0;k<2000;k++){ clear(); FS.step(1); }
  const pct = (H.hp/H.maxHp - h0)*100/20; r.pct = Math.round(pct*100)/100; r.atRate = H.hp >= H.maxHp || pct > I.repPct*0.85;
  return r;`);
// F235 (Silvio 23.12.2026): a called ship comes in beside the player and finds
// her own work: Fenris and destroyers attack, the Leviathan protects.
const F235 = `
  const M = SHEET_UPM, live = () => { player.hp = player.maxHp; };
  const run = n => { for(let i=0;i<n;i++){ live(); FS.step(TICK_HZ); } };
  const call = id => { score = 1e6; allyCd = 0; return callAlly(id) ? allies[allies.length-1] : null; };
  const send = a => { allies.splice(allies.indexOf(a), 1); };
`;
scenario('F235 a called ship comes in left of the player, at his height, clear of the big foes', 'm=10', F235 + `
  const r = {}; run(10);
  for(const id of ['ter_fenris','ter_leviathan','ter_orion']) for(const [px,py] of [[700,500],[1000,600],[900,450]]){
    player.x = px*M; player.y = py*M;
    const a = call(id); const k = hullBox(a), n = id + '@' + px;
    r[n + ' left'] = a.x + hullWidth(a.img)/2 < player.x;
    r[n + ' near'] = (player.x - a.x)/M < 450 && Math.abs(player.y - a.y)/M < 260;
    r[n + ' inField'] = a.x - ordHalfLen(a) > -1 && a.x + ordHalfLen(a) < MW + 1;
    r[n + ' clear'] = enemies.every(e => !isCapital(e) || e.dead || Math.hypot(Math.max(0, Math.abs(a.x - hullBox(e).cx) - ordHalfLen(a) - hullBox(e).hw), Math.max(0, Math.abs(a.y - hullBox(e).cy) - halfH(a) - hullBox(e).hh)) >= 149*M);
    send(a);
  }
  return r;`);
scenario('F235 the Fenris attacks, the Leviathan protects', 'm=29', F235 + `
  const r = {}; run(12);
  const f = call('ter_fenris'); const x0 = f.x; run(12);
  r.fenrisAttacks = !!f._job && f._job.kind === 'attack'; r.fenrisDrives = f.x - x0 > 20*M; send(f);
  const l = call('ter_leviathan'); run(6);
  r.leviathanGuards = !!l._job && l._job.kind === 'guard' && protShips().indexOf(l._job.t) >= 0;
  return r;`);
scenario('F235 with nothing to do she closes up to the player', 'm=7', F235 + `
  const r = {}; run(12);
  player.x = 200*M; const a = call('ter_fenris'); run(4); r.noJob = !a._job; const x0 = a.x;
  player.x = 1200*M; run(12); r.follows = a.x - x0 > 20*M; r.stays = allies.indexOf(a) >= 0;
  return r;`);
scenario('F235 launchers of our big ships fire, never at a ship to be disabled', 'm=19', F235 + `
  const r = {}; run(6); const a = call('ter_fenris'); let n = 0, bad = 0;
  const o = aSecondary; aSecondary = function(x, y, fc, s, from, at){ if(from === a){ n++; if(!at || gunsSpare(at)) bad++; } return o.apply(this, arguments); };
  for(let i=0;i<20;i++){ a.hp = a.maxHp; run(1); }
  aSecondary = o; r.fires = n > 0; r.neverSpared = bad === 0; r.n = n;
  return r;`);
// FS2 round 2 (M61-M66)
const R2_61 = ['LY','AC','AS','VI','LI','PI','TA','GE','SC','IB','AQ','CN','RA'];
fs2run('M61 The Great Hunt: a realistic player', 61, {kps:2, maxSec:480, track:R2_61, extra:dpsCode({AS:1.2,IB:1.2})});
fs2run('M61 The Great Hunt: the player out of it', 61, {idle:true, maxSec:480, track:R2_61});
const R2_62 = ['DE','CH','RV','BA','AS','NA','KH','HE','PZ','MM'];
fs2run('M62 Painting Madness: a realistic player', 62, {kps:2, maxSec:480, track:R2_62, extra:dpsCode({RV:0.5,PZ:1.2,MM:1.2})});
fs2run('M62 Painting Madness: the player out of it', 62, {idle:true, maxSec:480, track:R2_62});
const R2_63 = ['RV','KH','HE','YA','SO','VG','TA','CA','LB','LE','GE','SC','AQ','SG'];
fs2run('M63 Slaying Ravana: a realistic player', 63, {kps:2, maxSec:600, track:R2_63, extra:dpsCode({RV:1.5})});
fs2run('M63 Slaying Ravana: the player out of it', 63, {idle:true, maxSec:600, track:R2_63});
const R2_64 = ['EN','MA','CY','CT','HW','CQ','DL','PI','LE','VI','AR','TA','GE','CO','PD'];
fs2run('M64 The Sixth Wonder: a realistic player', 64, {kps:2, maxSec:600, track:R2_64, extra:dpsCode({CT:1.2,HW:1.5,CQ:1.2,DL:1.5})});
fs2run('M64 The Sixth Wonder: the player out of it', 64, {idle:true, maxSec:600, track:R2_64});
const R2_65 = ['PA','AV','JO','PK','KA','CA','PI','LI','GE','AQ','CN','AI','MS','PP','TH','CO'];
fs2run('M65 Into the Maelstrom: a realistic player', 65, {kps:2, maxSec:600, track:R2_65, extra:dpsCode({MS:1.2}) + `if(k%100===0) for(const e of enemies) if(e.type==='sentry' && !e.dead && !e.hidden && Math.random()<0.015) e.hp=0;`});
fs2run('M65 Into the Maelstrom: the player out of it', 65, {idle:true, maxSec:600, track:R2_65});
const R2_66 = ['RM','MA','RE','CP','SC','GM','RP','AI','LB','ZE','IO','EP','CO'];
fs2run('M66 Feint! Parry! Riposte!: a realistic player', 66, {kps:2, maxSec:600, track:R2_66, extra:dpsCode({RP:1.0})});
fs2run('M66 Feint! Parry! Riposte!: the player out of it', 66, {idle:true, maxSec:600, track:R2_66});
// F247 (Silvio, 25.12.2026): the ten points of his test of v630
const F247 = `
  const tick = function(s, each){ for(let i=0;i<s*TICK_HZ;i++){ player.hp = player.maxHp; update(); if(each && each() === false) break; } };
  briefClose(); paused = false; const noDraw = draw; draw = function(){};
`;
scenario('F247 M23: sparks and a firestorm of their own under the bombardment', 'm=23', `
  // drawBombard runs inside a try in draw(), so a fault there would be silent
  const r = {}; FS.fakeImages(); briefClose(); paused = false;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  Object.defineProperty(c, 'complete', {value:true}); Object.defineProperty(c, 'naturalWidth', {value:64});
  const def = SCRIPT_WAVES[23].planet;
  PLANET_DATA[def.key] = {r:0.49, cx:0.5, cy:0.5}; BODY_IMG[def.key] = c; placePlanet(def);
  FS.step(200);
  let strikes = 0, args = null, err = '';
  const has = typeof bombardStrike === 'function';
  if(has){ const f = bombardStrike; bombardStrike = function(){ strikes++; args = [].slice.call(arguments); return f.apply(null, arguments); }; }
  const radii = [], shot = function(){
    const l = [], d0 = ctx.drawImage; ctx.drawImage = function(){ l.push([].slice.call(arguments, 1).map(v=>Math.round(v*100)).join()); return d0.apply(ctx, arguments); };
    try{ drawBombard(); }catch(e){ err = String(e); } delete ctx.drawImage; return l.join('|'); };
  // F247 (v635): the shot comes in salvos with a pause between them
  let beam = 0; const bb = bombardBand; bombardBand = function(){ beam++; return bb.apply(null, arguments); };
  const salvo = typeof bmPhase === 'function';
  const at = function(ph){ spawnT = salvo ? BM_T0 + BM_CYC + ph : 3000 + ph; beam = 0; strikes = 0; const l = shot(); return {l:l, n:l ? l.split('|').length : 0, beam:beam, strikes:strikes}; };
  for(let i=0;i<30;i++){ at(600 + i*7); if(args) radii.push(Math.round(args[4]*100)); }
  const a = at(900), b = at(900), d = at(905), off = at(2250), again = at(2700);
  r.drawsWithoutFault = err === '';
  r.strikeDrawn = a.strikes === 1 && a.n > 100;
  r.sizeNotFromTheBeam = radii.length > 0 && radii.every(v => v === radii[0]);
  r.holdsInAPause = a.n > 0 && a.l === b.l;
  r.moves = a.l !== d.l;
  r.beamGoesOut = a.beam > 0 && off.beam === 0 && again.beam > 0;
  r.dustSettles = off.strikes === 1 && off.n < a.n*0.4;
  // v637: only plain painting and adding - a mode that reads the picture
  // below back stalls some machines (4 frames a second at Knightmare's)
  const modes = {}, gco = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalCompositeOperation');
  Object.defineProperty(ctx, 'globalCompositeOperation', {configurable:true, get(){ return gco.get.call(ctx); }, set(v){ modes[v] = 1; gco.set.call(ctx, v); }});
  for(let ph=0;ph<2600;ph+=50) at(ph);
  delete ctx.globalCompositeOperation;
  r.readsNothingBack = !!modes.lighter && Object.keys(modes).every(k => k === 'lighter' || k === 'source-over');
  // v639: a shape or a gradient drawn afresh is handed to the graphics card
  // anew every frame (20 frames a second in Firefox) - pictures and bars only,
  // but for the edge of the planet under a wave that reaches over it
  // v640: counted on every canvas - the strike is painted on small ones of its own
  let shapes = 0, cuts = 0, draws = 0; const own = ['fill','stroke','createLinearGradient','createRadialGradient','clip','drawImage','fillRect'], CP = CanvasRenderingContext2D.prototype, was = {};
  at(900); for(const k of own){ was[k] = CP[k]; CP[k] = function(){ if(k === 'clip') cuts++; else if(k === 'drawImage' || k === 'fillRect') draws++; else shapes++; return was[k].apply(this, arguments); }; }
  let most = 0; for(let ph=0;ph<2600;ph+=50){ cuts = 0; at(ph); most = Math.max(most, cuts); }
  draws = 0; for(let i=0;i<60;i++) at(1400 + i*2); r.nDraws = Math.round(draws/60);
  for(const k of own) CP[k] = was[k];
  r.noNewShapes = shapes === 0 && most <= 2; r.fewDraws = r.nDraws < 600;
  // v636: the gathering stands out round her hull, and every stage is heard
  const lu = enemies.find(e => e.bombard), g0 = glowAt; let wide = 0;
  glowAt = function(x, y, rx){ wide = Math.max(wide, rx); return g0.apply(null, arguments); };
  at(2590); glowAt = g0;
  r.chargeOutgrowsHer = wide > lu.bombard.w*IMGS[lu.img].height*lu.sc*28;
  const heard = [], s0 = sndStart, c0 = sndCtx;
  if(typeof sndBombard === 'function'){
    sndCtx = {state:'running', currentTime:0, suspend(){}, resume(){}};
    sndStart = function(n){ const k = n.replace('beam_lucifer_', ''); if(/^(charge|loop|down|beam_shot)$/.test(k)) heard.push(k + '@' + (spawnT - BM_T0 - BM_CYC)); return {_g:{gain:{value:0}}, _base:1}; };
    const st0 = sndStop; sndStop = function(){};
    sndBmb = {at:'', charge:null, loop:null};
    for(spawnT = BM_T0 + BM_CYC - 400; spawnT < BM_T0 + BM_CYC*2 - 400; spawnT++) sndBombard();
    sndStart = s0; sndStop = st0; sndCtx = c0;
  }
  r.m = heard.join(' ');
  r.soundsFitTheShot = r.m === 'charge@-300 beam_shot@0 loop@0 down@1700';
  return r;`);

// v646: what is painted once is drawn as a bitmap in Firefox, which hands a
// canvas to the graphics card anew every frame, and the battle draws next to
// no gradients, clips or turning outlines any more.
scenario('F247 v646 a battle in M23 hands Firefox no canvas twice and hardly a gradient', 'm=23', `
  const r = {};
  window.CARD_PICS = true; try{ CARD_PICS = true; }catch(e){}
  FS.fakeImages(); if(GS === 'title') launchGame(); briefClose();
  for(let i=0;i<45;i++){ player.hp = player.maxHp; FS.step(TICK_HZ); }
  // torn pieces of a fighter, missiles of every side
  const foe = enemies.find(function(e){ return e.small; }) || enemies[0];
  for(let i=0;i<4;i++) spawnWreck(foe, 'fighter', player.x + i*30, player.y);
  r.pieces = debris.some(function(d){ return d.out; });
  ['terran','vasudan','shivan'].forEach(function(f, i){ eBullets.push({x:player.x + 40*i, y:player.y + 60, vx:1, vy:1, w:12, h:8, kind:i ? 'missile' : 'bomb', faction:f, life:99}); });
  draw(); draw();
  const P = CanvasRenderingContext2D.prototype, old = {}, n = {grad:0, clip:0, canv:0, bitmap:0}, big = {};
  const hook = function(k, f){ old[k] = P[k]; P[k] = function(){ if(this === ctx) f.apply(this, arguments); return old[k].apply(this, arguments); }; };
  hook('createLinearGradient', function(){ n.grad++; }); hook('createRadialGradient', function(){ n.grad++; });
  hook('clip', function(){ n.clip++; });
  const own = new Set();
  hook('drawImage', function(a){ if(a instanceof HTMLCanvasElement){ if(!own.has(a)){ own.add(a); n.canv++; big[a.width+'x'+a.height] = 1; } } else if(a instanceof ImageBitmap) n.bitmap++; });
  draw();
  for(const k in old) P[k] = old[k];
  r.fewGradients = n.grad - 2*enemies.concat(allies).filter(function(e){ const m = mountsFor(e.img); return m && m.thrusters; }).reduce(function(s, e){ return s + mountsFor(e.img).thrusters.length; }, 0) <= 3;   // the 2D flames of a hull without her model
  r.fewClips = n.clip <= 4;
  r.fewCanvases = n.canv <= 12;          // the strike, the 3D picture, the stand-in pictures of this test
  r.bitmaps = n.bitmap > 100;
  // the same pixels: a finished glow drawn from the canvas and from the bitmap
  const s0 = glowSprite('#ff8030', 0.7), read = function(q){ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(q, 0, 0); return g.getImageData(0, 0, 64, 64).data; };
  const A = read(s0), B = (typeof cardPic === 'function') ? read(cardPic(s0)) : [];
  r.samePixels = B.length === A.length && A.every(function(v, i){ return Math.abs(v - B[i]) <= 1; });
  r.once = typeof cardPic === 'function' && cardPic(s0) === cardPic(s0) && cardPic(s0) !== s0;
  r.diff = JSON.stringify(n) + ' ' + Object.keys(big).join(' ');
  return r;
`, true);

// v647: the first explosions of M23 made two dozen new glows at once, and each
// was painted on the graphics card and read back for its bitmap.
scenario('F247 v647 the start of M23 makes no new pictures and reads none back in Firefox', 'm=23', `
  const r = {};
  try{ CARD_PICS = true; }catch(e){}
  FS.fakeImages(); const g0 = GS; GS = 'title'; for(let i=0;i<120;i++) draw(); GS = g0;
  r.sheetsOnTitle = typeof TITLE_WARM !== 'undefined' && !TITLE_WARM.sheets.length;
  for(const k of GLOW_WARM){ const p = k.split('|'); glowSprite('rgb(' + p[0] + ')', +p[1]); }
  if(GS === 'title') launchGame(); briefClose();
  const old = {}; for(const k in GLOW_SPR) old[k] = 1;
  perfFrame(20, 1, 1, 1);
  for(let i=0;i<150;i++){ player.hp = player.maxHp; FS.step(10); draw(); perfFrame(i%2 ? 16 : 33, 1, 1, 1); }
  const late = Object.keys(GLOW_SPR).filter(function(k){ return !old[k]; });
  r.late = late.join(' '); r.glowsReady = late.length <= 3;
  const byCpu = function(c){ const a = c && c.getContext('2d').getContextAttributes(); return !!(a && a.willReadFrequently); };
  delete GLOW_SPR['128,128,128|0.3'];
  r.notReadBack = byCpu(glowSprite('rgb(128,128,128)', 0.3)) && byCpu(beamKnot()) && byCpu(beamColumn());
  r.startInTheLog = perfLines(PL).some(function(l){ return /first 10 s, second by second:( \\d+){10}$/.test(l); });
  return r;`);

// v649: Nightblue Knightmare's measuring run said the number of things handed
// to the card is what counts, not the size of the picture: the parts of a 3D
// ship take a handful of calls each and a row of sparks is drawn in one go.
scenario('F247 v649 a 3D ship and a row of sparks take few calls to the card', 'm=23', `
  const r = {};
  FS.fakeImages(); if(GS === 'title') launchGame(); briefClose(); FS.step(20); paused = true;
  // a hull of 20 parts with one texture, on a card that only counts
  const n = {}, tot = function(){ let k = 0; for(const q in n) k += n[q]; return k; };
  const gl = new Proxy({}, {get: function(t, k){ return typeof k === 'string' && /^[A-Z0-9_]+$/.test(k) ? k : function(){ n[k] = (n[k]||0) + 1; return {}; }; }});
  F3D.gl = gl; F3D.can = document.createElement('canvas'); F3D.loc = {}; F3D.prog = {}; F3D.white = {}; F3D.black = {}; F3D.flatN = {};
  F3D.vaoX = {createVertexArrayOES: function(){ n.vaoNew = (n.vaoNew||0) + 1; return {}; }, bindVertexArrayOES: function(v){ n.vaoBind = (n.vaoBind||0) + 1; bound = v; }};
  let bound = null;
  const L = {parts: [], tex: {hull: {c: {}, n: {}, g: {}}}};
  for(let i=0;i<20;i++) L.parts.push({kind:'tex', tex:'hull', n:3, node:0, pos:{}, nrm:{}, uv:{}, idx:{}});
  const go = function(){ for(const k in n) delete n[k]; f3dRender([{e: null, L: L, x: 0, y: 0, a: 1, clip: null, M: new Float32Array(16), deb: null}], true); return tot(); };
  go(); const calls = go();
  r.partsDrawn = n.drawElements === 20;
  r.fewCalls = calls/20 < 5;
  r.setOnce = !n.vertexAttribPointer && n.bindTexture <= 4;
  r.noneLeftBound = bound === null;
  // sparks between other particles: they are additive, the rest is not
  PARTS.length = 0;
  for(let i=0;i<30;i++) PARTS.push({type:'hspk', free:true, x:player.x, y:player.y, vx:3, vy:1, life:20, ml:30, sz:2, ramp:['#ffffff','#ffcc66','#aa4400'], k:1});
  PARTS.push({type:'deb', x:player.x, y:player.y, vx:0, vy:0, life:20, ml:30, sz:2, sr:255, sg:200, sb:90, er:90, eg:40, eb:10});
  let sw = 0, last = ctx.globalCompositeOperation, solid = '';
  const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalCompositeOperation');
  Object.defineProperty(ctx, 'globalCompositeOperation', {configurable: true, get: function(){ return d.get.call(this); },
    set: function(v){ d.set.call(this, v); if(v !== last){ sw++; last = v; } }});
  const F = ctx.fill; let fills = 0; ctx.fill = function(){ fills++; solid = ctx.globalCompositeOperation; return F.apply(ctx, arguments); };
  drawPartsSolid(1, false);
  r.sparksDrawn = fills > 30;
  r.oneGo = sw <= 2;
  r.debrisSolid = solid === 'source-over' && ctx.globalCompositeOperation === 'source-over';
  delete ctx.globalCompositeOperation; delete ctx.fill;
  r.diff = JSON.stringify([calls, n, sw, fills]);
  return r;
`, true);

// v648/v649: the measuring run leaves one part out after the other, hands the
// ships over as before v649 in one of them, and the log names the machine.
scenario('F247 v649 the measuring run tells ships, their calls, copy, effects and bar apart', 'm=23&mess=1', `
  const r = {};
  FS.fakeImages(); if(GS === 'title') launchGame(); briefClose(); FS.step(20);
  const at = {}, n = {}; paused = true;
  const H = drawHUD, P = drawParts; let hud = 0, fx = 0;
  drawHUD = function(){ hud++; return H.apply(this, arguments); }; drawParts = function(){ fx++; return P.apply(this, arguments); };
  for(const m of MESS_MODES){
    PL.t = (MESS_MODES.indexOf(m)*MESS_S + 1)*TICK_HZ; paused = false;
    for(let i=0;i<4;i++) perfFrame(20, 3, 7, 1);
    at[m] = MESS === m; paused = true;
    hud = fx = 0; draw(); n[m] = [hud, fx];
  }
  r.everyPart = MESS_MODES.join() === 'all,oldgl,no3d,nocopy,nofx,nohud' && MESS_MODES.every(function(m){ return at[m]; });
  r.barLeftOut = n.nohud[0] === 0 && n.all[0] === 1 && n.nohud[1] === 1;
  r.effectsLeftOut = n.nofx[1] === 0 && n.all[1] === 1;
  paused = false; PL.t = TICK_HZ; perfFrame(20, 3, 7, 1); paused = true;
  r.backToNormal = MESS === 'all';
  const L = perfLines(PL);
  r.inTheLog = MESS_MODES.every(function(m){ return L.some(function(l){ return l.indexOf('measured ' + m + ': 50 ') >= 0; }); });
  r.machine = L.some(function(l){ return /card .+, test sum [\\d.]+ ms, \\d+ cores/.test(l); });
  r.ownWork = L.some(function(l){ return /update\\/draw in ms per frame, same spans: .*\\d\\.\\d\\/\\d/.test(l); });
  r.diff = JSON.stringify(n) + L.filter(function(l){ return /measured|card/.test(l); }).join(' | ').slice(0, 300);
  return r;
`, true);

// v644 (Silvio, 25.12.2026): &film=1 leaves the Lucifer and her shot alone in
// the picture, for a recording. No player, no enemies, no bar, and it runs on.
scenario('F247 v644 &film=1 leaves only the Lucifer and her shot at the planet', 'm=23&film=1', `
  const r = {};
  FS.fakeImages(); if(GS === 'title') launchGame();
  r.noBriefing = !briefOpen;
  FS.step(2*TICK_HZ);
  // nothing that belongs to the player or the bar is drawn
  const seen = {}, count = function(n, f){ return function(){ seen[n] = (seen[n]||0)+1; return f.apply(this, arguments); }; };
  drawHUD = count('bar', drawHUD); f3dPlayer = count('player', f3dPlayer); drawPlayerShield = count('shield', drawPlayerShield);
  drawTargetMarks = count('marks', drawTargetMarks); drawOffscreen = count('arrows', drawOffscreen); drawHostileMark = count('brackets', drawHostileMark);
  drawBombard = count('shot', drawBombard); { const t0 = drawThrusters; drawThrusters = function(im){ if(im === player.ship) seen.engines = (seen.engines||0)+1; return t0.apply(this, arguments); }; }   // hers may burn, his not
  let shots = 0, others = 0, stages = {};
  const key = function(c){ document.dispatchEvent(new KeyboardEvent('keydown', {code:c, key:c})); document.dispatchEvent(new KeyboardEvent('keyup', {code:c, key:c})); };
  for(let s=0;s<200;s++){
    FS.step(TICK_HZ);
    if(s % 10 === 0){ draw(); key('KeyC'); key('Space'); CVS.dispatchEvent(new MouseEvent('mousedown', {button:0, clientX:200, clientY:20, bubbles:true})); }
    shots += eBullets.length + pBullets.length + allies.length; others += enemies.filter(function(e){ return !e.bombard; }).length;
    stages[bmStage(spawnT)] = 1;
  }
  r.shotDrawn = seen.shot > 0; delete seen.shot;
  r.diff = JSON.stringify(seen);
  r.nothingElseDrawn = Object.keys(seen).length === 0;
  r.nobodyElse = shots === 0 && others === 0 && enemies.length === 1;
  r.runsOn = GS === 'playing' && !waveOver && spawnT > 200*TICK_HZ && !paused && !windowOpen();
  r.salvosGoOn = !!(stages.charge && stages.fire);
  // the arrow keys move the camera, at once
  const x0 = CAM.x; K.ArrowRight = true; FS.step(60); K.ArrowRight = false; r.camMoves = CAM.x > x0 + 20;
  return r;
`, true);

// F251 (Silvio, 28.12.2026): five spots in turn, steam where she meets water,
// soot only where a salvo has struck, cities that go out under the wave.
scenario('F251 M23: rolled spots, steam at sea, soot after the first hit, the cities go dark', 'm=23', `
  const r = {}; FS.fakeImages(); briefClose(); paused = false;
  // a planet: land on the left, a sea in the middle, night from x 0.45 on
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d');
  q.fillStyle = '#8c6e46'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#374150'; q.fillRect(70, 0, 80, 256); q.fillStyle = '#000'; q.fillRect(185, 0, 71, 256);
  Object.defineProperty(c, 'complete', {value:true}); Object.defineProperty(c, 'naturalWidth', {value:256}); Object.defineProperty(c, 'naturalHeight', {value:256});
  const def = SCRIPT_WAVES[23].planet; PLANET_DATA[def.key] = {r:0.5, cx:0.5, cy:0.5}; BODY_IMG[def.key] = c; placePlanet(def);
  FS.step(200); const L = byId('LU')[0], img = c, meta = PLANET_DATA[def.key];
  r.fiveSpots = !!L.bombard.at && L.bombard.at.length === 5;
  let same = 0; const seen = {}; for(let n=0;n<200;n++){ const a = bmSite(L, n); seen[a.k] = 1; if(n && bmSite(L, n-1).k === a.k) same++; }
  r.neverTwiceRunning = same === 0 && Object.keys(seen).length === 5;
  const S = bmSea(img, meta); r.seaFound = S.at(-0.1, 0) > 0.9 && S.at(-0.8, 0) < 0.1 && S.at(0.8, 0) < 0.1;
  // what is painted where: calls of the three painters
  L.bmSeq = [1, 0, 3, 1, 0, 2, 1, 0]; let err = '', struck = [];
  const f0 = bombardStrike; bombardStrike = function(tx, ty, bx, by){ struck.push(bx + '/' + by); return f0.apply(null, arguments); };
  let soot = []; const s0 = bmScorch; bmScorch = function(f, i, m, bx, by){ soot.push(bx + '/' + by); return s0.apply(null, arguments); };
  const at = function(t){ struck = []; soot = []; spawnT = t; try{ drawBombard(); }catch(e){ err = String(e); } };
  spawnT = 100; drawBombard();                       // the warm-up
  at(BM_T0 + 20); r.cleanBeforeTheHit = soot.length === 0;
  at(BM_T0 + 900); r.sootWhereItStruck = soot.includes('0.07/-0.07') && !soot.includes('0.14/0.5');
  at(BM_T0 + BM_CYC + 200); r.oldSpotFades = struck.length === 2 && struck.includes('0.07/-0.07') && struck.includes('0.14/0.5');
  at(BM_T0 + BM_CYC + 900); r.sootStays = soot.includes('0.07/-0.07') && soot.includes('0.14/0.5') && struck.length === 1;
  // the wave puts out what it has passed, the last salvo the rest
  const lit = function(){ return BM_CITY ? BM_CITY.lit : -1; };
  spawnT = 200; at(200); const l0 = lit(); at(BM_T0 + BM_CYC + 1000); const l1 = lit(); at(BM_T0 + 6*BM_CYC + 1690); at(BM_T0 + 6*BM_CYC + 1699); const l2 = lit();
  r.citiesGoOut = l0 > 200 && l1 < l0 && l2 < l1*0.2;
  r.waveGrows = bmFront(0, 0, 500) < bmFront(0, 0, 1500) && bmFront(0, 0, 5000) === bmFront(0, 0, 2450);
  // a slow machine gets less to paint, a single hitch changes nothing
  BM_EASE = false; BM_SLOW = 0; let T = 1000; bmWatch(T); bmWatch(T += 200); for(let i=0;i<300;i++) bmWatch(T += 16.7); const fast = !BM_EASE;
  for(let i=0;i<120;i++) bmWatch(T += 40); r.easesOnSlowMachines = fast && BM_EASE; BM_EASE = false; BM_SLOW = 0;
  bombardStrike = f0; bmScorch = s0;
  r.noFault = err === ''; r.m = [err, l0, l1, l2].join(' ');
  return r;`);
// v642: the last hitches of M23. A spark off a gun hit threw (its colour was
// read as hex), which switched the collected effects off for the session.
scenario('F247 v642 nothing of a mission is made or handed over for the first time in the fight', 'm=23', `
  const r = {};
  FS.fakeImages(); if(GS === 'title') launchGame(); if(typeof briefClose === 'function') briefClose();
  // sparks in every colour a gun can have, at every age
  r.colour = spkRGB('rgb(255,200,30)').join() === '255,200,30' && spkRGB('#ff8010').join() === '255,128,16';
  let err = 0;
  for(const c of ['#ff4040', '#40ff40', '#80d0ff']) for(let a = 0.02; a <= 1; a += 0.02){
    ctx.save();
    try{ dmgDrawPart({type:'hspk', free:true, x:100, y:100, vx:9, vy:4, sz:1.5, ramp:spkGunRamp(c), k:0.8, ml:20, life:20*a}, a); }catch(e){ err++; }
    ctx.restore();
  }
  r.sparksDraw = err === 0;
  // the warm-up holds the big sheets
  FX_OK = true;
  for(const k of ['exp05', 'exp20', 'smoke', 'shock', 'trail']) if(!FX_IMG[k] || !FX_IMG[k].width){ const c = document.createElement('canvas'); c.width = c.height = 512; FX_IMG[k] = c; }
  const got = new Set(), d0 = ctx.drawImage;
  ctx.drawImage = function(im){ got.add(im); return d0.apply(ctx, arguments); };
  try{ missionWarm(); } finally { delete ctx.drawImage; }
  r.sheetsWarm = ['exp05', 'exp20', 'shock'].every(k => got.has(FX_IMG[k]));
  // the first salvo finds everything made
  { const c = document.createElement('canvas'); c.width = c.height = 64;
    Object.defineProperty(c, 'complete', {value:true}); Object.defineProperty(c, 'naturalWidth', {value:64});
    const def = SCRIPT_WAVES[23].planet; PLANET_DATA[def.key] = {r:0.49, cx:0.5, cy:0.5}; BODY_IMG[def.key] = c; placePlanet(def); }
  paused = false; FS.step(10); draw();
  const real = document.createElement.bind(document); let made = 0;
  document.createElement = function(n){ if(n === 'canvas') made++; return real(n); };
  try{ spawnT = BM_T0 + 60; drawBombard(); } finally { delete document.createElement; }
  r.salvoReady = made === 0 && !!BM_FIRE && !!BM_GROUND && BM_PART.length === 6;   // v653: three pictures each for this salvo and the last one's smoke
  r.seen = [!!BM_FIRE, !!BM_GROUND, BM_PART.length, enemies.filter(e => e.bombard).length].join();
  // the log counts the frames that came late
  PL.rate = null; const g0 = GS, t0 = PL.t; GS = 'playing'; PL.t = 0;
  perfFrame(16, 1, 1, 1); perfFrame(33, 1, 1, 1); perfFrame(40, 1, 1, 1);
  r.lateInTheLog = perfLines(PL).some(l => /over 25 ms in the same spans: 2$/.test(l));
  PL.rate = null; PL.t = t0; GS = g0;
  r.diff = err + ' sparks failed, ' + made + ' canvases made in the first salvo, ' + r.seen;
  r.ok = r.colour && r.sparksDraw && r.sheetsWarm && r.salvoReady && r.lateInTheLog;
  return r;
`);
scenario('F247 a canvas Firefox has taken off the card is replaced', 'm=23', `
  const r = {}, had = typeof surfaceTick === 'function'; r.there = had; if(!had) return r;
  const slow = function(n, ms, t){ let hit = false; for(let i=0;i<n;i++) hit = surfaceTick(ms, t) || hit; return hit; };
  r.otherBrowsersKeepTheirs = !slow(60, 200, 1000) && SURF === CVS;
  Object.defineProperty(navigator, 'userAgent', {configurable:true, value:'Mozilla/5.0 Gecko/20100101 Firefox/162.0'});
  briefClose(); FS.step(20);
  // v641: only draw() tells a dropped canvas from a slow moment (v639 went by
  // the whole frame and used up its help while the mission was loading)
  { const src = [].map.call(document.scripts, x => x.textContent).join(''), k = src.indexOf('surfaceTick(_'); r.goesByDraw = k > 0 && !src.slice(k, k + 90).includes('_rawDt'); }
  // v639: the log tells the frame rate of the whole mission
  { const t0 = PL.t, g0 = GS; GS = 'playing'; PL.rate = null; for(let i=0;i<50;i++){ PL.t = i*TICK_HZ/5; perfFrame(i < 25 ? 20 : 40, 1, 1, 1); } PL.t = t0; GS = g0;
    r.rateInTheLog = perfLines(PL).some(l => /every 5 s: 50 25$/.test(l)); PL.rate = null; }
  r.fastKeepsIt = !slow(SURF_FRAMES*2, 12, 2000);
  r.replaced = slow(SURF_FRAMES*2, 200, 9000) && SURF !== CVS && ctx.canvas === SURF;
  draw();
  r.samePlace = SURF.width === CVS.width && SURF.height === CVS.height && SURF.style.left === CVS.style.left && SURF.style.width === CVS.style.width;
  r.mouseStillLands = document.elementFromPoint(innerWidth/2, innerHeight/2) === CVS;
  r.drawnOn = ctx.getImageData(Math.round(SURF.width/2), 8, 1, 1).data[3] > 0;
  // v641: a slow moment while loading or a new canvas that is dropped as well
  // must not leave the game without help - it tries again, ever more rarely
  const s1 = SURF; r.waitsAMoment = !slow(SURF_FRAMES*4, 200, 9400) && SURF === s1;
  r.againLater = slow(SURF_FRAMES*2, 200, 20000) && SURF !== s1 && !s1.parentNode;
  let n = 0; for(let t=21000;t<400000;t+=100) if(slow(SURF_FRAMES, 200, t)) n++;
  r.neverGivesUp = n >= 6; r.butRarely = n <= 25; r.n = n;
  return r;`);
scenario('F247 M13 the transports land one after another, the Pi stay with her', 'm=13', F247 + `
  const r = {}, ids = ['I1','I2','I3','S1','S2','S3','O1','O2'], gone = {}, seen = {}; let near = 1e9, turn = 0, px = null, drift = 0, t = 0;
  tick(160, function(){
    t++; for(const e of enemies) if(e.type==='fighter' || e.type==='bomber') e.hp = 0;
    const L = [];
    for(const id of ids){ const u = byId(id)[0];
      if(!u){ if(seen[id] && gone[id] == null) gone[id] = t; continue; }
      u.hp = u.maxHp; seen[id] = 1;
      if(u.landOn && u.landT == null){ L.push(u);
        if(u._h0 != null){ let d = Math.abs(u.head - u._h0) % (Math.PI*2); if(d > Math.PI) d = Math.PI*2 - d; turn = Math.max(turn, d); } u._h0 = u.head; } }
    for(let i=0;i<L.length;i++) for(let j=0;j<i;j++) near = Math.min(near, Math.hypot(L[i].x-L[j].x, L[i].y-L[j].y));
    const f = byId('F1')[0]; if(f && !(f.warp>0) && !(f.warpOut>0)){ if(px == null) px = f.x; drift = Math.max(drift, Math.abs(f.x - px)); }
    return Object.keys(gone).length < 8;
  });
  const g = Object.values(gone).sort(function(a, b){ return a - b; });
  let gap = 1e9; for(let i=1;i<g.length;i++) gap = Math.min(gap, g[i]-g[i-1]);
  r.allAboard = g.length === 8; r.notHurried = g[7] > 110*TICK_HZ;
  r.inOrder = gap > 4*TICK_HZ; r.clearOfEachOther = near > 45; r.noKinks = turn < 0.03; r.piStay = drift < 60;
  r.m = [g[7]/TICK_HZ, gap/TICK_HZ, Math.round(near), turn.toFixed(3), Math.round(drift)].join(' ');
  draw = noDraw; return r;`);
scenario('F247 M7 a ship out of her vortex is clear of it, along her nose', 'm=7', F247 + `
  const r = {}; let x0 = null, x1 = null, s = 0; tick(1); evFire({w:'einwarpen', wa:'TA', t:'x'});
  tick(200, function(){ for(const e of enemies) if(e.type==='fighter' || e.type==='bomber') e.hp = 0;
    const u = byId('TA')[0]; if(!u) return; s = needsFlip(u.img, false) === !!u.flip ? 1 : -1;
    if(u.warp > 0){ if(x0 == null) x0 = u.x; x1 = u.x; } else if(x0 != null) return false; });
  r.came = x0 != null; r.forwards = x0 != null && (x1 - x0)*s > 0; r.m = [Math.round(x1-x0), s].join(' ');
  draw = noDraw; return r;`);
scenario('F247 M22 the pods leave without turning over', 'm=22', F247 + `
  const r = {}; let worst = 0, out = 0;
  tick(130, function(){ for(let i=1;i<=6;i++){ const u = byId('H'+i)[0]; if(!u) continue; u.hp = u.maxHp;
      const v = u.ang + (u.flip ? Math.PI : 0);
      if(u._v0 != null){ let d = Math.abs(v-u._v0)%(Math.PI*2); if(d > Math.PI) d = Math.PI*2-d; worst = Math.max(worst, d); } u._v0 = v;
      if(u.warpOut > 0 && !u._o){ u._o = 1; out++; } } return out < 6; });
  r.six = out === 6; r.noSnap = worst < 0.2; r.m = worst.toFixed(2); draw = noDraw; return r;`);
scenario('F247 M26 the order mark sits on a pod in the hangar approach', 'm=26', F247 + `
  const r = {}; let p = null;
  tick(60, function(){ p = ['H1','H2','H3','H4'].map(function(k){ return byId(k)[0]; }).find(function(q){ return q && q.podHost && q.podD < 0.8; }); return !p; });
  r.pod = !!p; if(!p){ draw = noDraw; return r; }
  CAM.x = p.x - 900; CAM.y = p.y - 500;         // seen from the side the depth shows
  f3dMidZ = function(){ return -600; };          // no models here: her depth by hand
  let x0 = 1e9, x1 = -1e9; const m = ctx.moveTo, l = ctx.lineTo;
  ctx.moveTo = function(x, y){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); }; ctx.lineTo = ctx.moveTo;
  drawMissionMark(p); delete ctx.moveTo; delete ctx.lineTo;
  const b = markBox(p, 0, 0); r.m = [(x0+x1)/2, (b[0]+b[2])/2, p.podD].map(Math.round).join(' ');
  r.onHer = Math.abs((x0+x1)/2 - (b[0]+b[2])/2) < 2; draw = noDraw; return r;`);
scenario('F247 M24 starts with the guns of the original', 'm=24', `
  const p = player.pb.map(function(b){ return b.key; }).join(' '); return {guns: p === 'prom1 banshee', m:p};`);
scenario('F247 M29 a bomb strikes her twice, impact and shock wave', 'm=29', F247 + `
  const r = {}; tick(8); const an = byId('AN')[0], w = secDef('harbinger'); allies.length = 0; pBullets.length = 0; an.hp = an.maxHp;
  pBullets.push({x:an.x-900, y:an.y, vx:2, vy:0, w:16, h:16, sec:true, type:'bomb', homing:true, life:3000, target:an, dmg:secDmg(w, w.dmg), wpn:'harbinger'});
  tick(6, function(){ allies.length = 0; for(const e of enemies) if(e !== an) e.hp = 0; });
  const k = (an.maxHp - an.hp)/secDmg(w, w.dmg); r.twice = k > 1.9 && k < 2.2; r.m = k.toFixed(2); draw = noDraw; return r;`);
scenario('F247 M31 the Ursas come out of the Bastion', 'm=31', F247 + `
  const r = {}, at = {}; let k = 0;
  tick(60, function(){ if(++k % 150 === 0) for(const e of enemies) if(e.type==='fighter' || e.type==='bomber') e.hp = 0;
    const b = byId('BA')[0]; if(!b) return false; const q = eBox(b);
    for(const id of ['D1','D2','D3','D4']){ const u = byId(id)[0]; if(u && !at[id]) at[id] = {in: u.x > q[0] && u.x < q[0]+q[2] && u.y > q[1] && u.y < q[1]+q[3], warp: u.warp > 0}; }
    return Object.keys(at).length < 4; });
  const v = Object.values(at); r.four = v.length === 4; r.fromInside = v.every(function(a){ return a.in; }); r.noVortex = v.every(function(a){ return !a.warp; });
  draw = noDraw; return r;`);
scenario('F248 M7 a Stiletto wrecks a system and leaves the hull alone', 'm=7', F247 + `
  const r = {}; tick(1); evFire({w:'einwarpen', wa:'TA', t:'x'}); tick(12); const c = byId('TA')[0], w = secDef('stiletto1');
  c.unhurt = false; let sum = 0; const de = damageEnemy;
  damageEnemy = function(e, d, x, y, f, kind){ const h0 = e.hp; de.apply(null, arguments); if(e === c && kind === 'sec') sum += h0 - Math.max(0, e.hp); };
  const hit = function(o){ sum = 0; c.hp = c.maxHp; for(const q of c.subs){ q.dead = false; q.hp = q.maxHp || 131; } pBullets.length = 0;
    pBullets.push(Object.assign({x:c.x, y:c.y, vx:0.5, vy:0, w:18, h:6, sec:true, type:'bomb', homing:true, life:900, target:c, dmg:secDmg(w, w.dmg), wpn:'stiletto1'}, o));
    tick(3, function(){ allies.length = 0; eBullets.length = 0; for(const e of enemies) if(e !== c) e.hp = 0; });
    return [sum/c.maxHp, c.subs.filter(function(q){ return q.dead; }).length]; };
  const a = hit({f:wpnF(w), wd:w}); r.hullLeftAlone = a[0] < 0.02; r.systemDown = a[1] >= 1; r.m = a.map(function(v){ return v.toFixed(3); }).join(' ');
  let seen = null; const pu = pBullets.push; pBullets.push = function(b){ seen = b; return pu.call(pBullets, b); };
  aiSecondary({side:'ally', x:c.x-300, y:c.y, bef:null, faction:'gta'}, c.x-300, c.y, {s:'stiletto1'}, {spd:3, dmg:1, turn:0.1}); pBullets.push = pu;
  const box = {x:c.x, y:c.y, hp:100, maxHp:100, type:'container', img:'fctc2', side:'foe'}; let ok = true;
  try{ subStrikeRaw(box, 10, c.x, c.y); }catch(e){ ok = false; } r.nothingToWreck = ok;
  r.wingmenToo = !!seen && !!seen.f && seen.f.a === 0.01; draw = noDraw; return r;`);
scenario('F248 M13 waves until the last transport is inside', 'm=13', F247 + `
  const r = {}, ids = ['I1','I2','I3','S1','S2','S3','O1','O2'], X = {}; let k = 0, idle = 0, worst = 0, last = 0, t = 0, late = 0, done = false, end = -1;
  const w0 = wave;
  tick(260, function(){
    t++; for(const u of allies) if(ids.indexOf(u.uid) >= 0 || u.uid === 'P1') u.hp = u.maxHp;
    const foes = enemies.filter(function(e){ return !e.dead && (e.type==='fighter' || e.type==='bomber'); });
    if(++k % 300 === 0 && foes[0]) foes[0].hp = 0;             // a strong player: one every 3 s
    for(const e of foes) if(/^X[4-8]$/.test(e.uid||'')){ if(done && !X[e.uid]) late++; X[e.uid] = 1; }
    const out = ids.some(function(i){ return byId(i).length > 0; });
    if(!out && t > 60*TICK_HZ && !done){ done = true; last = t; }
    if(byId('AS').length || idle) { if(!foes.length && !done){ idle++; worst = Math.max(worst, idle); } else idle = 1; }
    if(GS !== 'playing' || wave !== w0 || allOver()){ end = t; return false; }
  });
  function allOver(){ return done && EV.some(function(e){ return e.w==='abzug' && e.done; }); }
  r.moreWaves = Object.keys(X).length >= 1; r.neverIdleLong = worst < 8*TICK_HZ; r.noneAfterwards = late === 0; r.itEnds = end > 0 && end - last < 40*TICK_HZ;
  r.m = [Object.keys(X).join(''), worst/TICK_HZ, last/TICK_HZ, end/TICK_HZ].join(' '); draw = noDraw; return r;`);
scenario('F248 M26 the Lucifer is there from the start and the station already hit', 'm=26', F247 + `
  const r = {}; tick(0.1); const lu = byId('LU')[0], st = byId('IN')[0];
  r.lucifer = !!lu && !(lu.warp > 0); r.stationHit = !!st && st.hp/st.maxHp > 0.84 && st.hp/st.maxHp < 0.91;
  let fall = -1, t = 0; const out = {}; let c = [];
  tick(60, function(){ t++; for(const i of ['H1','H2','H3','H4']) if(!out[i] && byId(i).length) out[i] = t/TICK_HZ;
    if(t % 500 === 0 && byId('IN')[0]) c.push(Math.round(100*byId('IN')[0].hp/byId('IN')[0].maxHp)); if(!byId('IN').length && fall < 0) fall = t/TICK_HZ; return fall < 0; });
  r.allPodsFirst = Object.keys(out).length === 4 && (fall < 0 || fall > out.H4 + 2); r.m = [fall, JSON.stringify(out), c.join(',')].join(' ');
  draw = noDraw; return r;`);

scenario('F248 M27 a bomb takes the share of a cruiser it takes in the original', 'm=27', F247 + `
  const r = {}; tick(1); evFire({w:'einwarpen', wa:'BE', t:'x'}); tick(12, function(){ const u = byId('BE')[0]; if(u) u.hp = u.maxHp; allies.length = 0; }); const c = byId('BE')[0];
  let sum = 0; const de = damageEnemy;             // the bombs alone, not the stray bolts
  damageEnemy = function(e, d, x, y, f, kind){ const h0 = e.hp; de.apply(null, arguments); if(e === c && kind === 'sec') sum += h0 - Math.max(0, e.hp); };
  const hit = function(key){ sum = 0; const w = secDef(key); c.hp = c.maxHp; pBullets.length = 0; for(const q of c.subs) q.dead = true;
    pBullets.push({x:c.x, y:c.y, vx:0.5, vy:0, w:16, h:16, sec:true, type:'bomb', homing:true, life:900, target:c, dmg:secDmg(w, w.dmg), wpn:key});
    tick(3, function(){ allies.length = 0; eBullets.length = 0; for(const e of enemies) if(e !== c) e.hp = 0; });
    return sum/c.maxHp; };
  const a = hit('tsunami'), b = a < 1 ? hit('harbinger') : 1;
  r.tsunami = a > 0.14 && a < 0.20; r.harbinger = b > 0.30 && b < 0.42; r.m = a.toFixed(3) + ' ' + b.toFixed(3); draw = noDraw; return r;`);
// F249 (v652): a beam that also runs away from the camera broke off inside
// the picture. The numbers are the Lucifer's shot through the station in M26.
scenario('F249 a beam runs on past the edge of the picture behind its target', 'm=26', F247 + `
  const r = {}; tick(0.1); const e = byId('LU')[0], o = byId('IN')[0], D = f3dEyeD();
  const ex = s2wX(W/2), ey = s2wY(H/2), bad = []; let bent = 0;
  mountPos = function(){ return {x: ex + S0[0], y: ey + S0[1]}; }; mountDepth = function(){ return S0[2]; }; f3dMidZ = function(){ return 0; };
  f3dReadyLevel = function(){ return {}; }; beamAncPt = function(){ return {x: ex, y: ey}; };
  f3dMat = function(){ return [1,0,0,0, 0,1,0,0, 0,0,1,0, ex + 200, -ey, -1009, 1]; };
  let S0;
  for(const s of [[1721,-40,-53], [1721,-40,-900], [900,700,-10], [-1500,300,0], [300,-1200,-20]]){
    S0 = s; F3D_FRAME++;
    const g = f3dBeamEnds(e, {anc:{o:o, surf:[0,0,0], exitDist:600, exitSurf:true}});
    const at = function(P){ const q = f3dPersp(P[0], -P[1], P[2]); return [w2sX(q.x), w2sY(q.y)]; };
    const x = at(g.X), f = at(g.F), q = at(g.G || g.F);
    if(q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H) bad.push(s.join('/') + ' ends at ' + Math.round(q[0]) + ',' + Math.round(q[1]));
    const l = Math.hypot(q[0]-x[0], q[1]-x[1]) || 1;
    bent = Math.max(bent, Math.abs((f[0]-x[0])*(q[1]-x[1]) - (f[1]-x[1])*(q[0]-x[0]))/l);
  }
  r.leavesThePicture = !bad.length; r.straight = bent < 0.5; r.m = bad.join('; ') + ' bent ' + bent.toFixed(3); draw = noDraw; return r;`);
