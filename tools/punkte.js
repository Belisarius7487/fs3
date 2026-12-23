// Where the points of a mission come from (F234, Silvio 23.12.2026).
// Plays missions with the players of tools/abgleich.js, but lets their kills
// and scans go through the real game (damageEnemy, tickScan), and books every
// change of the score to the ship and the function that caused it. Beside it
// the full value of every enemy that was in the field (hull + shield).
//
//   node tools/punkte.js <logic.html> <missions, e.g. 1-30,33> <out.json> [sek=400] [spieler=auftrag,schwach,untaetig]
//
// The score starts at a million so that no penalty is hidden by the floor at 0.
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const [logic, list, outFile, ...rest] = process.argv.slice(2);
const OPT = Object.fromEntries(rest.map(a => a.split('=')));
const MAXS = Number(OPT.sek || 400), SPIELER = (OPT.spieler || 'auftrag,schwach,untaetig').split(',');
const MISS = [].concat(...list.split(',').map(p => { const [a, b] = p.split('-').map(Number); return Array.from({length: (b || a) - a + 1}, (_, i) => a + i); }));

const AB = fs.readFileSync(path.join(__dirname, 'abgleich.js'), 'utf8');
const cut = (a, b) => { const i = AB.indexOf(a), j = AB.indexOf(b, i); if(i < 0 || j < 0) throw new Error('abgleich.js changed: ' + a); return AB.slice(i, j); };
function swap(s, a, b, n){ const k = s.split(a).length - 1; if(k !== n) throw new Error('expected ' + n + 'x in the source, found ' + k + ': ' + a); return s.split(a).join(b); }
let RUN = cut('function runInPage', '// The missions as written');
RUN = swap(RUN, 'if(best) best.hp = (best.captureLock && !PREY_HIT) ? Math.min(best.hp, best.maxHp * DISABLE_HULL_FLOOR) : 0;',
                'if(best) damageEnemy(best, 1e6, best.x, best.y, true, "laser", null);', 1);
RUN = swap(RUN, 'if(u.scan || u.scanSubs){ u.scanned = true; if(u.subs) for(const x of u.subs) x.scanned = true; }',
                'if(u.scan || u.scanSubs) PKT.scan(u);', 1);
RUN = swap(RUN, 'if(waveOver){ R.endT', 'PKT.watch(s); if(waveOver){ R.endT', 1);
RUN = swap(RUN, 'if(i % 25 === 0){', 'if(i % 10 === 0) PKT.watch(s); if(i % 25 === 0){', 1);
const rawWaves = new Function('require', cut('function rawWaves', 'const wantWa') + '; return rawWaves;')(require);
const fsrc = fs.readFileSync(path.join(ROOT, 'fieldsim.js'), 'utf8');
const HELPERS = fsrc.slice(fsrc.indexOf('const HELPERS = `') + 17, fsrc.indexOf('};`;', fsrc.indexOf('const HELPERS')) + 2);

// runs inside the page, before the mission is played
function hook(){
  const P = window.PKT = {book: [], ships: new Map(), cur: null, t: 0};
  const name = e => e ? (e.uid || e.type) : '';
  const wrap = (fn, set) => function(e){ const o = P.cur; P.cur = set ? e : o; try { return fn.apply(this, arguments); } finally { P.cur = o; } };
  damageEnemy = wrap(damageEnemy, true); payShieldPts = wrap(payShieldPts, true); runFlee = wrap(runFlee, true);
  { const _pl = plogLoss; plogLoss = function(why, who){ P.verlust = who || null; return _pl.apply(this, arguments); }; }
  P.scan = u => {
    const x = player.x, y = player.y;
    if(u.scanSubs && u.subs) for(const s of u.subs){ const q = subPos(u, s), p = hullPt(u, q.x, q.y); player.x = p.x; player.y = p.y; s.scanT = SUB_SCAN_TIME; P.cur = u; tickScan(); }
    else { player.x = u.x; player.y = u.y; u.scanT = SCAN_TIME; P.cur = u; tickScan(); }
    P.cur = null; player.x = x; player.y = y;
  };
  window.__pkt = d => {
    const st = (new Error().stack || '').split('\n').slice(2, 9).map(l => (l.match(/at (?:Object\.)?([\w$]+)/) || [])[1]);
    const art = st.includes('payShieldPts') ? 'schild' : st.includes('awardPts') ? 'huelle' : st.includes('tickScan') ? 'scan' : st.includes('fleePenalty') || st.includes('runFlee') ? 'abzug-sprung'
      : st.includes('allyRefunds') ? 'rueckgabe' : (st.find(Boolean) || '?');
    const wache = d === -GUARD_PENALTY && art === 'set';
    const c = wache ? P.verlust : P.cur; P.book.push({t: P.t, d, art: wache ? 'schuetzling verloren' : art, wer: name(c), lbl: c && c.label || '', typ: c && c.type || '', img: c && c.img || '', frei: !!(c && c.friend), ord: !!(c && c._ordOut)});
  };
  P.watch = s => {
    P.t = s + 1;
    for(const e of enemies){
      // the sheet (applySheet) sets hull and shield a step after she is there
      const old = P.ships.get(e);
      if(old){ if(!old.blatt && e._sheet !== undefined && !(e.pDmg > 0) && e.hp > 0) Object.assign(old, {blatt: true, hp: Math.round(e.hp), max: Math.round(e.maxHp), sh: Math.round(e.maxSh || 0)}); continue; }
      P.ships.set(e, {id: e.uid || '', lbl: e.label || '', typ: e.type, img: e.img || '', t: s, hp: Math.round(e.hp), max: Math.round(e.maxHp), sh: Math.round(e.maxSh || 0), pts: e.pts, blatt: false, mark: objMark(e) || '',
        fest: !!(e.invuln || e.unhurt || e.scenery), lock: !!(e.captureLock || e.disableTgt), friend: !!e.friend, defekt: !!e.defectLock, scan: !!e.scan, scanSubs: e.scanSubs && e.subs ? e.subs.length : 0, bSh: Math.round(e.bShieldMax || 0)});
    }
  };
}

(async () => {
  let html = fs.readFileSync(logic, 'utf8');
  const raw = rawWaves(html);
  html = swap(html, 'let score=0,lives=LIVES_START', 'let __sc=0; Object.defineProperty(window,"score",{configurable:true,get(){return __sc;},set(v){const d=v-__sc;__sc=v;if(d&&window.__pkt)window.__pkt(d);}});\nlet lives=LIVES_START', 1);
  const rd = f => JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  html = html.replace(/<script([^>]*)>/, '<script$1>\nconst MOUNTS=' + rd('hlp_mounts_final.json') + ';\nconst OUTLINES=' + rd('hlp_outlines.json') + ';\n');
  const tmp = path.join(os.tmpdir(), 'punkte_' + process.pid + '.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch(), res = {};
  for(const m of MISS){
    if(!raw[m]) continue;
    res[m] = {name: raw[m].name, era: raw[m].era || 'fs2', laeufe: {}};
    for(const mode of SPIELER){
      const page = await browser.newPage({viewport: {width: 1280, height: 720}});
      const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
      await page.addInitScript(() => { let a = 2654435761 >>> 0; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
      await page.goto('file://' + tmp + '?m=' + m); await page.waitForTimeout(300);
      await page.evaluate(HELPERS + '\nFS.fakeImages(); launchGame();'); await page.waitForTimeout(200);
      await page.evaluate('(' + hook + ')(); window.__pkt_on = window.__pkt; window.__pkt = null; score = 1000000; window.__pkt = window.__pkt_on;');
      try {
        const r = await page.evaluate('(() => { const R = (' + RUN + ')(' + JSON.stringify({MAXS, mode, weg: '', D: raw[m], STOER: ''}) + ');' +
          'return {endT: R.endT, objs: (MLOG.objs||[]).map(o => ({txt:o.txt, side:o.side||"main", st:o.st, zu:o.zu||"", sub:o.sub||""})), log: (MLOG.log||[]).map(l=>l.txt), book: PKT.book, ships: [...PKT.ships.values()], summe: score - 1000000, errs: R.errs.slice(0,3)}; })()');
        r.errs.push(...errs.slice(0, 3)); res[m].laeufe[mode] = r;
        console.log('M' + m + ' ' + raw[m].name + ' ' + mode + ': ' + r.summe + ' Punkte, Ende ' + r.endT + ' s' + (r.errs.length ? '  FEHLER ' + r.errs[0].slice(0, 150) : ''));
      } catch(e){ console.log('M' + m + ' ' + mode + ' ABBRUCH ' + String(e.message).slice(0, 200)); }
      await page.close();
    }
    fs.writeFileSync(outFile, JSON.stringify(res));
  }
  await browser.close(); fs.unlinkSync(tmp);
})();
