// Balance probe (Silvio 16.12.2026, F210): every ship bigger than a bomber
// against every bomb, capital gun and beam of its strand, read from the
// living game (applySheet, hullMul, foeK). For each pair it compares how many
// hits she takes to fall in the original tables with how many she takes in
// the game from the hostile side and from our side.
//   node tools/balanzprobe.js <logic.html> [out.md]
// Prints a summary per strand; with out.md it writes the full table there.
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const [logic, outMd] = process.argv.slice(2);
let html = fs.readFileSync(logic, 'utf8');
const rd = f => JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')));
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst MOUNTS=' + rd('hlp_mounts_final.json') + ';\n');
html = html.replace(/<script([^>]*)>/, '<script$1>\nconst OUTLINES=' + rd('hlp_outlines.json') + ';\n');
const tmp = path.join(os.tmpdir(), 'balanzprobe_' + process.pid + '.html');
fs.writeFileSync(tmp, html);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto('file://' + tmp);
  await page.waitForTimeout(300);
  const res = await page.evaluate(() => {
    const SRC = {Bombe: 'bomb', Geschoss: 'capgun', Strahl: 'beam'};
    const out = {};
    for(const strand of ['fs1', 'str', 'fs2']){
      currentEra = strand;
      const T = SHEETS[strand];
      const rows = [];
      for(const key in T.s){
        const rec = T.s[key];
        if(rec.c === 'fi' || rec.c === 'bo' || !(rec.h > 0)) continue;
        const o = {img: key, side: 'ally', hp: 1, maxHp: 1};
        applySheet(o);
        const ws = [];
        for(const wn in T.w){
          const w = T.w[wn], src = SRC[w.k];
          if(!src || !(w.dmg > 0) || w.z === 'K' || w.z === 'R') continue;
          const hm = hullMul(o, src), fk = (typeof foeK === 'function') ? foeK(o, src) : 1;
          const orig = rec.h / w.dmg;
          const foe = o.maxHp / (w.dmg * hm * fk);
          const ours = o.maxHp / (w.dmg * hm);
          ws.push({w: wn, k: w.k, orig, foe, ours, plated: hm !== 1});
        }
        rows.push({key, n: rec.n, c: rec.c, h: rec.h, hg: o.maxHp, ws});
      }
      out[strand] = rows;
    }
    return out;
  });
  await browser.close();
  fs.unlinkSync(tmp);
  if(errs.length) console.log('PAGE ERRORS', errs.slice(0, 3));
  const f1 = x => x >= 10 ? Math.round(x) : Math.round(x*10)/10;
  let md = '# Balance-Probe: Schiffe größer als Bomber gegen Bomben, Geschütze und Strahlen\n\n' +
    'Treffer bis zum Untergang: **Original** (Tabelle), **Gegner** (Waffen der Gegenseite im Spiel), **Wir** (Waffen unserer Seite und des Spielers im Spiel). ' +
    'Gegner = Original heißt: das Verhältnis aus den Tabellen ist erhalten. Panzerung (eigene Werte einzelner Rümpfe) ist mit * markiert.\n';
  let bad = 0;
  for(const strand in res){
    const rows = res[strand];
    let pairs = 0, dev = 0, worst = 0, plated = 0;
    for(const r of rows) for(const p of r.ws){
      pairs++;
      if(p.plated){ plated++; continue; }
      const d = Math.abs(p.foe/p.orig - 1);
      if(d > 0.01) dev++;
      if(d > worst) worst = d;
    }
    bad += dev;
    console.log(strand.toUpperCase() + ': ' + rows.length + ' ships, ' + pairs + ' ship-weapon pairs, hostile hits = original in ' + (pairs - plated - dev) + ' of ' + (pairs - plated) +
      ' (worst deviation ' + Math.round(worst*1000)/10 + ' %), ' + plated + ' pairs with own plating');
    md += '\n## ' + strand.toUpperCase() + '\n\n| Schiff | Hülle Original | Hülle Spiel | Waffe | Original | Gegner | Wir |\n|---|---|---|---|---|---|---|\n';
    for(const r of rows){
      // three weapons per ship in the table: the strongest bomb, gun and beam
      const pick = {};
      for(const p of r.ws){ const b = pick[p.k]; if(!b || p.orig < b.orig) pick[p.k] = p; }
      let first = true;
      for(const k of ['Bombe', 'Geschoss', 'Strahl']){
        const p = pick[k]; if(!p) continue;
        md += '| ' + (first ? r.n : '') + ' | ' + (first ? f1(r.h) : '') + ' | ' + (first ? f1(r.hg) : '') + ' | ' + p.w + (p.plated ? '*' : '') +
          ' | ' + f1(p.orig) + ' | ' + f1(p.foe) + ' | ' + f1(p.ours) + ' |\n';
        first = false;
      }
    }
  }
  if(outMd){ fs.writeFileSync(outMd, md); console.log('table: ' + outMd); }
  console.log(bad ? 'DEVIATIONS: ' + bad : 'ALL HOSTILE PAIRS AS IN THE ORIGINAL');
})();
