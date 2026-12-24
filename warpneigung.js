// F225: the warp disc must show its width (about WARP_OVAL of its height) across the
// whole screen, in both ways through it. Measures the lean the game itself computes
// (warpLean, src/59_field3d.js): the apparent width of the disc is |n . ray| with n
// the disc's normal. Run against the version before v596 (fixed lean) it must fail.
const fs = require('fs'), path = require('path');
const logic = process.argv[2] || fs.readdirSync('.').filter(f => /^hlp_shooter_v\d+_logic\.html$/.test(f)).sort((a, b) => parseInt(a.slice(13)) - parseInt(b.slice(13))).pop();
const src = fs.readFileSync(logic, 'utf8');
const m = src.match(/function warpLean\([\s\S]*?\n\}\n/);
if(!m){ console.log('warpneigung: FEHLER - warpLean nicht gefunden in ' + logic); process.exit(1); }
const WARP_OVAL = (src.match(/const WARP_OVAL = ([0-9.]+)/) || [])[1]; 
const warpLean = new Function('WARP_OVAL', m[0] + '\nreturn warpLean;')(parseFloat(WARP_OVAL));
let worst = 9, bad = 0, n = 0;
const D = 5900;
for(let px = -3800; px <= 3800; px += 200) for(const py of [-1500, 0, 1500]) for(const fx of [1, -1]) for(const fy of [0, 0.4]){
  const al = warpLean(px, py, fx, fy, 0, 0, 0, D);
  const nl = Math.hypot(fx, fy), wx = fx/nl, wy = -fy/nl, s = Math.sin(al), c = Math.cos(al);
  const rx = px, ry = -py, rz = -D, rl = Math.hypot(rx, ry, rz);
  const w = Math.abs((wx*s*rx + wy*s*ry + c*rz)/rl);
  worst = Math.min(worst, w); n++;
  if(w < parseFloat(WARP_OVAL) - 0.02) bad++;
}
// F245: the lean must also move smoothly as a ship flies past (it flipped by up
// to 140 degrees at the edge of the screen). Step 5 world units, same sweep.
let jump = 0;
for(const py of [-1500, 0, 1500]) for(const [fx, fy] of [[1, 0], [-1, 0], [1, 0.4], [-1, 0.4], [0, 1], [0, -1], [0.7, -0.7]]){
  let prev = null;
  for(let px = -4500; px <= 4500; px += 5){
    const al = warpLean(px, py, fx, fy, 0, 0, 0, D);
    if(prev !== null) jump = Math.max(jump, Math.abs(al - prev));
    prev = al;
  }
}
if(jump > 0.05){ console.log('warpneigung: FEHLER - Neigung springt um ' + jump.toFixed(3) + ' rad'); process.exit(1); }
console.log('warpneigung: groesster Sprung ' + jump.toFixed(4) + ' rad ok');
console.log('warpneigung: ' + n + ' Lagen, schmalste Breite ' + worst.toFixed(3) + ' (Soll ' + WARP_OVAL + ')', bad ? 'FEHLER: ' + bad + ' zu schmal' : 'ok');
process.exit(bad ? 1 : 0);
