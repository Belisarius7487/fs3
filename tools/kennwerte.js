// Compares measurable values between two builds, so a change in how the game
// feels is seen before Silvio flies it (Silvio 18.12.2026, point 3 of "fester
// Grund"). It does not say right or wrong: it lists the values side by side
// and marks every one that moved by more than a fifth.
//
//   node tools/kennwerte.js <old logic.html> <new logic.html>
//
// Measured in the game itself (headless, values read off the living objects):
//   player ships: turn rate (degrees a second) and top speed, after one step
//   so the data sheets have been put on (sheetPlayer)
const fs = require('fs'), path = require('path'), os = require('os');
const {chromium} = require('playwright');
const ROOT = path.join(__dirname, '..');
const [oldL, newL] = process.argv.slice(2);
if(!oldL || !newL){ console.log('usage: node tools/kennwerte.js <old logic.html> <new logic.html>'); process.exit(1); }
const SHIPS = ['fiapollo', 'fivalyrie', 'fiherc', 'boathena'];

function page(html){
  const rd = f => JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  html = html.replace(/<script([^>]*)>/, '<script$1>\nconst MOUNTS=' + rd('hlp_mounts_final.json') + ';\n');
  html = html.replace(/<script([^>]*)>/, '<script$1>\nconst OUTLINES=' + rd('hlp_outlines.json') + ';\n');
  const tmp = path.join(os.tmpdir(), 'kennwerte_' + process.pid + '_' + Math.random().toString(36).slice(2) + '.html');
  fs.writeFileSync(tmp, html); return tmp;
}
const fsrc = fs.readFileSync(path.join(ROOT, 'fieldsim.js'), 'utf8');
const HELPERS = fsrc.slice(fsrc.indexOf('const HELPERS = `') + 17, fsrc.indexOf('};`;', fsrc.indexOf('const HELPERS')) + 2);

async function measure(browser, logic){
  const tmp = page(fs.readFileSync(logic, 'utf8'));
  const p = await browser.newPage({viewport: {width: 1280, height: 720}});
  await p.goto('file://' + tmp + '?m=1'); await p.waitForTimeout(300);
  await p.evaluate(HELPERS + '\nFS.fakeImages(); launchGame();'); await p.waitForTimeout(200);
  const r = await p.evaluate(SHIPS => {
    const out = {};
    for(const k of SHIPS){
      try {
        applyShip(k); FS.step(2);
        const hz = typeof TICK_HZ !== 'undefined' ? TICK_HZ : 60;
        const upm = typeof SHEET_UPM !== 'undefined' ? SHEET_UPM : 1;
        // top speed only where the build has metres (SHEET_UPM); older builds count in field units
        out[k] = {turn: +((player.turn || 0)*hz*180/Math.PI).toFixed(1), spd: typeof SHEET_UPM !== 'undefined' ? +((player.spd || 0)*hz/upm).toFixed(1) : undefined};
      } catch(e){ out[k] = {err: String(e.message).slice(0, 60)}; }
    }
    return out;
  }, SHIPS);
  await p.close(); fs.unlinkSync(tmp); return r;
}

(async () => {
  const b = await chromium.launch();
  const A = await measure(b, oldL), B = await measure(b, newL);
  await b.close();
  console.log('value                      ' + path.basename(oldL).padEnd(30) + path.basename(newL));
  let moved = 0;
  for(const k of SHIPS) for(const f of ['turn', 'spd']){
    const a = A[k] && A[k][f], c = B[k] && B[k][f];
    const big = a && c && Math.abs(c - a)/Math.abs(a) > 0.2;
    if(big) moved++;
    const name = (k + ' ' + (f === 'turn' ? 'turn deg/s' : 'top speed')).padEnd(27);
    console.log(name + String(a === undefined ? (A[k] && A[k].err) : a).padEnd(30) + String(c === undefined ? (B[k] && B[k].err) : c) + (big ? '   <-- moved ' + Math.round(100*(c - a)/a) + ' %' : ''));
  }
  console.log(moved ? moved + ' value(s) moved by more than a fifth' : 'no value moved by more than a fifth');
})();
