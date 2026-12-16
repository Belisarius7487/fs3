// Play-through of a rebuilt mission in the headless game (GRUNDREGELN 10):
// the player stands in his corner and shoots down one enemy small craft every
// K seconds (a strong player), the wingmen fight by their orders. Prints the
// timeline (ships per id when it changes), the idle gaps over 5 seconds, the
// end time and the result of every button.
//   node tools/neubausim.js <logic.html> <mission> [killEvery=3] [maxSeconds=400] [mode]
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
  const out = await page.evaluate(({K, MAXS, idle, spare, TYPESON, TRACK, PAT, PROV}) => {
    const log = []; let last = '', idleRun = 0, idleMax = 0, idleAt = 0, endT = -1;
    const snap = () => {
      const c = {};
      for(const e of enemies){ if(e.scenery || e.type === 'asteroid' || e.type === 'container') continue; const k = (e.uid || e.type) + (e.warp > 0 ? '~' : ''); c[k] = (c[k] || 0) + 1; }
      const a = {};
      for(const e of allies){ const k = (e.uid || e.type); a[k] = (a[k] || 0) + 1; if(e.maxHp && (e.type === 'ally' || e.type === 'protect')) a[k + '%'] = Math.round(100*e.hp/e.maxHp/10)*10; }
      return {c, a};
    };
    const hitBy = {}; const _hh = hullHit;
    hullHit = function(x, y, a){ if((x-player.x)**2 + (y-player.y)**2 > 3600) return _hh.apply(this, arguments); let b = null, bd = 1e18; for(const o of enemies.concat(allies)){ const d = (o.x-x)**2 + (o.y-y)**2; if(d < bd){ bd = d; b = o; } } const k = b ? (b.uid||b.type) + (allies.includes(b) ? '(ours)' : '') : '?'; hitBy[k] = (hitBy[k]||0)+1; return _hh.apply(this, arguments); };
    for(let s = 0; s < MAXS; s++){
      if(PROV && s === 2) for(const e of enemies) e.holdFire = false;
      for(let i = 0; i < 100; i++){
        if(PAT){ if(i === 0 && s === 0){ player.x = PAT[0]*FIELD_K; player.y = PAT[1]*FIELD_K; } } else { player.x = 60; player.y = HUD_H + 60; player.hp = player.maxHp; player.sh = player.maxSh; }
        if(typeof briefOpen !== 'undefined' && briefOpen) briefClose();
        update();
      }
      if(!idle && s % K === K - 1){
        // the strong player: the nearest enemy small craft that is on the field goes down
        let best = null, bd = 1e18;
        for(const e of enemies) if((e.type === 'fighter' || e.type === 'bomber') && !(e.warp > 0) && !e.invuln){
          const d = (e.x - 60)**2 + (e.y - HUD_H - 60)**2; if(d < bd){ bd = d; best = e; }
        }
        // a ship to be taken (capture): the strong player shoots her engines out, never the hull
        if(!best) for(const e of enemies) if(e.type === 'freighter' && e.subs && !e.dead && subOK(e, 'engines')){
          for(const x of e.subs) if(x.id === 'engines'){ x.dead = true; x.hp = 0; }
          best = null; break;
        }
        // no small craft left: the strong player goes for a freighter (mode 'spare' leaves them)
        if(!best && !spare) for(const e of enemies) if((e.type === 'freighter' || e.type === 'transport' || e.mark === 'destroy') && !e.subs && e.type !== 'fighter' && e.type !== 'bomber' && e.type !== 'container' && !(e.warp > 0) && !e.invuln){
          const d = (e.x - 60)**2 + (e.y - HUD_H - 60)**2; if(d < bd){ bd = d; best = e; }
        }
        if(best && (best.type === 'fighter' || best.type === 'bomber')) best.hp = 0;
        else if(best) damageEnemy(best, 1e6, best.x, best.y, true, 'laser', null);
      }
      if(s === MAXS - 2 && TYPESON) log.push(enemies.map(e => e.uid + ':sh' + e.maxSh + ':hold' + e.holdFire + ':subs' + (e.subs ? e.subs.map(x => x.id + x.dead).join('/') : '-')).join(' '));
      if(TRACK && s % 10 === 0){ const t = allies.concat(enemies).find(e => e.uid === TRACK); if(t) log.push('  track ' + t.uid + ' s' + s + ' x' + Math.round(t.x) + ' y' + Math.round(t.y) + ' v' + (t.v||0).toFixed(2) + ' bef ' + JSON.stringify(t.bef) + ' warp' + t.warp + ' out' + t.warpOut + ' hp' + Math.round(t.hp) + ' type ' + t.type + ' dockTo ' + t.dockTo + ' land ' + t.land + ' carrier ' + t.carrier + ' launch ' + t.launchFrom + ' ride ' + t.rideId + ' drone ' + t.drone + ' crossing ' + t.crossing + ' rollT ' + t.rollT); }
      if(PAT && s % 5 === 4) log.push('  lives ' + lives + ' player hp ' + Math.round(player.hp) + '/' + Math.round(player.maxHp) + ' sh ' + Math.round(player.sh||0) + ' at ' + Math.round(player.x/FIELD_K) + ',' + Math.round(player.y/FIELD_K) + ' s' + (s+1));
      const sn = snap(), key = JSON.stringify(sn);
      if(key !== last){ log.push(s + 1 + ' s  foes ' + JSON.stringify(sn.c) + '  ours ' + JSON.stringify(sn.a)); last = key; }
      const nFoe = Object.keys(sn.c).length;
      if(nFoe === 0 && !waveOver){ idleRun++; if(idleRun > idleMax){ idleMax = idleRun; idleAt = s + 1 - idleRun + 1; } } else idleRun = 0;
      if(waveOver){ endT = s + 1; break; }
    }
    const dbg = (typeof EV !== 'undefined' ? EV.filter(e => !e.done).map(e => e.t + ':' + e.a + '>' + e.w + (e.wa||e.a2||'')) : []).slice(0, 40);
    log.push('HITS ' + JSON.stringify(hitBy));
    return {dbg, log, idleMax, idleAt, endT, objs: MLOG.objs.map(o => (o.side || 'main') + ': ' + o.txt + ' = ' + o.st), lines: MLOG.log.map(l => l.txt)};
  }, {K, MAXS, idle: mode === 'idle', spare: mode === 'spare', TYPESON: !!process.env.TYPES, TRACK: process.env.TRACK || '', PROV: !!process.env.PROVOKE, PAT: process.env.PAT ? process.env.PAT.split(',').map(Number) : null});
  console.log(out.log.join('\n'));
  if(process.env.DBG) console.log('OPEN EVENTS', out.dbg.join(' | '));
  console.log('\nEND at', out.endT, 's   longest empty field:', out.idleMax, 's (from ' + out.idleAt + ' s)');
  console.log('BUTTONS:\n  ' + out.objs.join('\n  '));
  console.log('LOG:\n  ' + out.lines.slice(-14).join('\n  '));
  if(errs.length) console.log('page errors:\n  ' + errs.slice(0, 4).join('\n  '));
  await browser.close(); fs.unlinkSync(tmp);
})();
