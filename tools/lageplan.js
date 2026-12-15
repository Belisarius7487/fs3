// Situation map (Lageplan) of a mission, drawn from the same data the game
// reads (not part of the game). Field in proportion, every ship as an
// outline at its drawn length (data sheet), a nose arrow, side colour,
// order routes and jump nodes.
//   node tools/lageplan.js <logic.html> <mission> <out-prefix> [sec,sec,...]
// One PNG per second given (default 0): <out-prefix>_<sec>s.png. Second 0 is
// the start position; later ones come from running the mission headless
// with the player standing idle in his corner.
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const [logic, mission, outp, secArg] = process.argv.slice(2);
const secs = (secArg || '0').split(',').map(Number);
let html = fs.readFileSync(logic, 'utf8');
const rd = f => JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')));
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst MOUNTS=' + rd('hlp_mounts_final.json') + ';\n');
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst OUTLINES=' + rd('hlp_outlines.json') + ';\n');
const tmp = path.join(os.tmpdir(), 'lageplan_' + process.pid + '.html');
fs.writeFileSync(tmp, html);
const fsrc = fs.readFileSync(path.join(__dirname, '..', 'fieldsim.js'), 'utf8');
const HELPERS = fsrc.slice(fsrc.indexOf('const HELPERS = `') + 17, fsrc.indexOf('};`;', fsrc.indexOf('const HELPERS')) + 2);

// Runs in the page: draws the map on its own canvas and returns a data URL.
const TICK_HZ_N = 100;   // game steps per second (TICK_HZ)
const DRAW = `(function(sec){
  const W = 1600, f = ordField(), k = W/(f.x1 - f.x0), H = Math.round((f.y1 - f.y0)*k);
  const pad = 40, cv = document.createElement('canvas');
  cv.width = W + 2*pad; cv.height = H + 2*pad + 30;
  const c = cv.getContext('2d');
  const X = x => pad + (x - f.x0)*k, Y = y => pad + (y - f.y0)*k;
  c.fillStyle = '#0b0f17'; c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = '#5a6478'; c.lineWidth = 2; c.strokeRect(pad, pad, W, H);
  c.font = '15px sans-serif'; c.fillStyle = '#c8d0e0';
  const mm = Math.round((f.x1 - f.x0)/SHEET_UPM), hm = Math.round((f.y1 - f.y0)/SHEET_UPM);
  c.fillText(((SCRIPT_WAVES[wave]||{}).name || '') + '   field ' + mm + ' m x ' + hm + ' m   second ' + sec, pad, cv.height - 12);
  // jump nodes
  for(const n of (MISSION_NODES || [])){
    const r = jnSize()*0.5*k;
    c.strokeStyle = '#00ff00'; c.setLineDash([6, 5]); c.lineWidth = 2;
    c.beginPath(); c.arc(X(n.x*FIELD_K), Y(n.y*FIELD_K), r, 0, 2*Math.PI); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#7fff7f'; c.fillText(n.label || n.id, X(n.x*FIELD_K) - r, Y(n.y*FIELD_K) - r - 6);
  }
  const ships = [].concat(allies.map(o => [o, 'ally']), enemies.map(o => [o, 'foe']));
  if(player && !player.dead) ships.push([player, 'player']);
  const COL = {ally:'#4fd27a', foe:'#ff5a5a', player:'#ffffff'};
  // routes first, under the hulls
  for(const [o, s] of ships){
    const b = o.bef || (o.uid && ORD_DEFS[o.uid]);
    if(!b) continue;
    c.strokeStyle = COL[s]; c.globalAlpha = 0.55; c.lineWidth = 2; c.setLineDash([10, 6]);
    c.beginPath(); c.moveTo(X(o.x), Y(o.y));
    if(b.t === 'wp' && b.p) for(const q of b.p.slice(o.wpI || 0)) c.lineTo(X(q[0]*FIELD_K), Y(q[1]*FIELD_K));
    else if(b.t === 'depart'){ const n = (MISSION_NODES||[]).find(n => n.id === b.node); if(n) c.lineTo(X(n.x*FIELD_K), Y(n.y*FIELD_K)); }
    else if(b.z){ const t = [].concat(allies, enemies).find(t => t.uid === b.z && !t.dead) || (b.z && player && b.z === 'player' ? player : null);
      if(t) c.lineTo(X(t.x), Y(t.y)); }
    c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  // hulls, largest first so small craft stay on top (small ships in front)
  ships.sort((a, b) => ordHalfLen(b[0]) - ordHalfLen(a[0]));
  for(const [o, s] of ships){
    const L = ordHalfLen(o)*2*k, ol = (typeof OUTLINES !== 'undefined') ? OUTLINES[o.img] : null;
    const ratio = ol && ol.ratio ? ol.ratio : 0.25;
    const h = Math.max(3, L*ratio);
    const hd = (o.head != null) ? o.head : ordNose(o);
    c.save(); c.translate(X(o.x), Y(o.y)); c.rotate(hd);
    if(Math.cos(hd) < 0) c.scale(1, -1);   // the game mirrors a hull that flies left, it does not turn it upside down
    c.strokeStyle = COL[s]; c.lineWidth = 2;
    c.fillStyle = s === 'foe' ? 'rgba(255,90,90,0.12)' : 'rgba(79,210,122,0.12)';
    const big = L > 14;
    if(big){
      const rows = ol && ol.map && ol.map.rows;
      c.beginPath();
      if(rows){
        // the model's own side view (silhouette rows), nose to +x
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        rows.forEach((r, i) => { if(r && r.length){ x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[1]); y0 = Math.min(y0, i); y1 = Math.max(y1, i); } });
        const sc = L/Math.max(1, x1 - x0), cx = (x0 + x1)/2, cy = (y0 + y1)/2, m = (typeof spriteFacing === 'function' ? spriteFacing(o.img) : ol.facing) === 'left' ? -1 : 1;
        const R = [], Lf = [];
        rows.forEach((r, i) => { if(r && r.length){ R.push([(r[1] - cx)*sc*m, (i - cy)*sc]); Lf.push([(r[0] - cx)*sc*m, (i - cy)*sc]); } });
        const pts = R.concat(Lf.reverse());
        pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
      } else {
        c.moveTo(-L/2, -h/2); c.lineTo(L/2 - h/2, -h/2); c.lineTo(L/2, 0);
        c.lineTo(L/2 - h/2, h/2); c.lineTo(-L/2, h/2);
      }
      c.closePath(); c.fill(); c.stroke();
    }
    // nose arrow
    const a0 = big ? L/2 : 4, a1 = a0 + Math.max(18, Math.min(60, L*0.15));
    c.beginPath(); c.moveTo(a0, 0); c.lineTo(a1, 0); c.stroke();
    c.beginPath(); c.moveTo(a1, 0); c.lineTo(a1 - 8, -5); c.lineTo(a1 - 8, 5); c.closePath(); c.fillStyle = COL[s]; c.fill();
    if(!big){ c.beginPath(); c.arc(0, 0, 4, 0, 2*Math.PI); c.fill(); }
    c.restore();
    const lab = s === 'player' ? 'You' : (o.label || o.name || o.uid || '');
    if(big || o === ships.find(x => x[0].uid === o.uid)[0]){
      c.fillStyle = COL[s]; c.font = big ? '15px sans-serif' : '12px sans-serif';
      c.fillText(lab, X(o.x) - c.measureText(lab).width/2, Y(o.y) - (big ? h/2 + 8 : 10));
    }
  }
  return cv.toDataURL('image/png');
})`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto('file://' + tmp + '?m=' + mission);
  await page.waitForTimeout(300);
  await page.evaluate(HELPERS + '\nFS.fakeImages(); launchGame();');
  await page.waitForTimeout(200);
  let t = 0;
  for(const s of secs.sort((a, b) => a - b)){
    // park the player in the top left corner, harmless, as in the idle test
    await page.evaluate(n => { for(let i = 0; i < n; i++){ if(player){ player.x = 60; player.y = HUD_H + 60; player.hp = player.maxHp; } if(typeof briefOpen !== 'undefined' && briefOpen) briefClose(); update(); } }, Math.max(1, Math.round((s - t)*TICK_HZ_N)));
    t = s;
    const url = await page.evaluate(DRAW + '(' + s + ')');
    const out = outp + '_' + s + 's.png';
    fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote ' + out);
  }
  if(errs.length) console.log('page errors:\n  ' + errs.slice(0, 4).join('\n  '));
  await browser.close(); fs.unlinkSync(tmp);
})();
