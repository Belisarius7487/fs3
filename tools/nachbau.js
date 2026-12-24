// Stage "nachbau" of checks.sh (Silvio 18.12.2026: "die Auslieferung muss auf
// festem Grund stehen"). Plays every changed rebuilt mission with the four
// players of tools/abgleich.js (strong, weak, fighter-without-buttons, idle)
// and fails on every finding of its Nachbau-Pruefung that Silvio has not
// marked as wanted (abgleich.gewollt in the mission). A mission that does not
// end for one of the four players is such a finding.
//
//   node tools/nachbau.js <logic.html>             changed missions (git diff against origin/main)
//   MISSIONEN=7,11 node tools/nachbau.js <logic>   these missions
//   MISSIONEN=alle node tools/nachbau.js <logic>   every rebuilt mission
//
// Which missions: a rebuilt mission is one with an abgleich field. If only
// src/30_waves.js changed, the missions whose block has a changed line;
// if any other file under src/ changed, every rebuilt mission (a global change
// can break any of them).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const logic = process.argv[2];
if(!logic){ console.log('usage: node tools/nachbau.js <logic.html>'); process.exit(1); }

const WAVES = path.join(ROOT, 'src', '30_waves.js');
const lines = fs.readFileSync(WAVES, 'utf8').split('\n');
// mission blocks: "  N:{name:" up to the next one
const blocks = [];
lines.forEach((l, i) => { const m = l.match(/^ {1,3}(\d+): ?\{name:/); if(m) blocks.push({n: Number(m[1]), from: i + 1}); });
blocks.forEach((b, i) => { b.to = i + 1 < blocks.length ? blocks[i + 1].from - 1 : lines.length; });
const marked = blocks.filter(b => lines.slice(b.from - 1, b.to).some(l => /\babgleich:\{/.test(l)) && b.n < 85);
// every FS1 mission up to the last one with a marking is rebuilt (M1 carries none)
const lastFs1 = Math.max(...marked.filter(b => /era:'fs1'/.test(lines[b.from - 1])).map(b => b.n));
const rebuilt = blocks.filter(b => marked.includes(b) || (/era:'fs1'/.test(lines[b.from - 1]) && b.n <= lastFs1));

function changed(){
  let base = 'origin/main';
  try { cp.execSync('git rev-parse --verify origin/main', {cwd: ROOT, stdio: 'ignore'}); } catch(e){ return {all: true, why: 'no origin/main'}; }
  const files = cp.execSync('git diff --name-only ' + base + ' -- src', {cwd: ROOT}).toString().trim().split('\n').filter(Boolean);
  if(!files.length) return {list: [], why: 'nothing changed under src/'};
  if(files.some(f => f !== 'src/30_waves.js')) return {all: true, why: 'global change: ' + files.filter(f => f !== 'src/30_waves.js').join(', ')};
  const diff = cp.execSync('git diff -U0 ' + base + ' -- src/30_waves.js', {cwd: ROOT}).toString();
  const touched = new Set();
  for(const m of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)){
    const a = Number(m[1]), n = m[2] === undefined ? 1 : Number(m[2]);
    for(let l = a; l <= a + Math.max(n, 1) - 1; l++) for(const b of rebuilt) if(l >= b.from && l <= b.to) touched.add(b.n);
  }
  return {list: [...touched].sort((x, y) => x - y), why: 'changed mission blocks'};
}

let list, why;
const env = process.env.MISSIONEN;
if(env === 'alle'){ list = rebuilt.map(b => b.n); why = 'MISSIONEN=alle'; }
else if(env){ list = env.split(',').map(Number); why = 'MISSIONEN=' + env; }
else { const c = changed(); why = c.why; list = c.all ? rebuilt.map(b => b.n) : c.list; }
list = [...new Set(list)].sort((x, y) => x - y);
console.log('nachbau: ' + (list.length ? 'missions ' + list.join(', ') : 'no rebuilt mission to play') + ' (' + why + ')');

let findings = 0;
for(const m of list){
  const r = cp.spawnSync('node', [path.join(__dirname, 'abgleich.js'), logic, String(m), 'nur=pruefung', 'laeufe=1'],
                         {cwd: ROOT, encoding: 'utf8', timeout: 20*60*1000});
  const out = (r.stdout || '') + (r.stderr || '');
  const ende = (out.match(/^NACHBAU.*$/m) || [''])[0];
  const pr = out.match(/^PRUEFUNG: ([0-9]+) Fund/m);
  const n = pr ? Number(pr[1]) : (/^PRUEFUNG: nichts gefunden/m.test(out) ? 0 : 1);
  findings += n;
  console.log('  M' + m + ': ' + (n ? 'FAIL ' + n + ' Fund(e)' : 'ok') + '  ' + ende.replace(/^NACHBAU \(\d+ Laeufe\): /, ''));
  // how the objectives came out over the runs: compare two versions with it
  console.log('    ' + (out.match(/^\s*Knoepfe: .*$/m) || [''])[0].trim());
  if(n){
    const body = out.split(/^PRUEFUNG: /m)[1] || out.slice(-600);
    for(const l of body.split('\n').slice(1).filter(x => /^\s+\[/.test(x))) console.log('    ' + l.trim().slice(0, 400));
    if(!pr) console.log('    ' + out.trim().split('\n').slice(-3).join(' | ').slice(0, 400));
  }
}
console.log(findings ? findings + ' findings without Silvio\'s decision (mark wanted ones in abgleich.gewollt only after he decided)' : 'nachbau: every mission ends for all four players, no open findings');
process.exit(findings ? 1 : 0);
