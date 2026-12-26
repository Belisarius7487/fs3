// ── SOFT LIGHT (v213, Silvio: effects package, part 1) ─────────────
// The glows were drawn as filled circles and ellipses stacked on top of
// each other - every layer had a hard edge, which showed as a visible
// ring of light against a dark or a bright background. Everything that
// glows now draws a pre-rendered soft sprite (a gaussian falloff, no edge)
// with additive light, cached per colour.
const GLOW_SPR = {}, GLOW_RGB = {}, GLOW_N = 64;
// a CSS colour as [r, g, b] (0..255), read once through a 1x1 canvas
function glowRGB(col){
  if(GLOW_RGB[col]) return GLOW_RGB[col];
  let rgb = [255, 255, 255];
  // v214: rgb()/rgba() strings are read directly and not kept - a colour
  // that changes every frame (glowing debris cooling down) filled the
  // store without end
  const q0 = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(col);
  if(q0) return [+q0[1]|0, +q0[2]|0, +q0[3]|0];
  if(Object.keys(GLOW_RGB).length > 400) for(const k in GLOW_RGB) delete GLOW_RGB[k];
  try{
    const m = /^#([0-9a-f]{6})$/i.exec(col);
    const q = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(col);   // its alpha is the caller's business
    if(m){ const v = parseInt(m[1], 16); rgb = [(v>>16)&255, (v>>8)&255, v&255]; }
    else if(q){ rgb = [+q[1]|0, +q[2]|0, +q[3]|0]; }
    else {
      const c = document.createElement('canvas'); c.width = c.height = 1;
      const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillStyle = col; g.fillRect(0, 0, 1, 1);
      const d = g.getImageData(0, 0, 1, 1).data; rgb = [d[0], d[1], d[2]];
    }
  }catch(e){}
  return (GLOW_RGB[col] = rgb);
}
// A round soft glow: white hot in the middle (hot 0..1), the colour round
// it, falling off to nothing at the edge.
// v214 (Silvio: short lags): the colour in steps of 16 and the white core
// in tenths - a few dozen sprites in all, instead of a new one for every
// shade (each one painted with a gradient: the hitch)
const GLOW_Q = 16;
function glowSprite(col, hot){
  const c0 = glowRGB(col), q = function(v){ return Math.min(255, Math.round(v/GLOW_Q)*GLOW_Q); };
  const R = q(c0[0]), G = q(c0[1]), B = q(c0[2]), h = Math.round((hot || 0)*10)/10;
  const k = R + ',' + G + ',' + B + '|' + h;
  if(GLOW_SPR[k]) return GLOW_SPR[k];
  if(typeof document === 'undefined') return null;
  if(typeof perfNote === 'function') perfNote('new glow sprite');
  const c = stillCanvas(GLOW_N, GLOW_N);
  const g = c.getContext('2d'), r = GLOW_N/2;
  const gr = g.createRadialGradient(r, r, 0, r, r, r);
  // a gaussian in steps: no step is visible as an edge
  for(let i = 0; i <= 10; i++){
    const t = i/10, f = Math.exp(-t*t*4.2)*(1 - t);           // reaches 0 at the rim
    const w = h*Math.exp(-t*t*40);                             // the white core
    const cr = Math.round(R + (255 - R)*w), cg = Math.round(G + (255 - G)*w), cb = Math.round(B + (255 - B)*w);
    gr.addColorStop(t, 'rgba(' + cr + ',' + cg + ',' + cb + ',' + Math.min(1, f + w*0.6).toFixed(3) + ')');
  }
  g.fillStyle = gr; g.fillRect(0, 0, GLOW_N, GLOW_N);
  return (GLOW_SPR[k] = c);
}
// F104 (v294, Silvio's lag log in Brave, M6: hitches of 60-250 ms right
// after "new glow sprite" - a new canvas, painted and handed to the graphics
// card in the middle of the fight). The glows the FS1 missions 1-18 use
// (collected by playing them headless) are made on the title screen, a few
// at a time, and each drawn once, invisibly, so the card has it already.
const GLOW_WARM = [
  '128,208,255|0', '144,208,255|0.7', '176,224,255|0.7', '192,240,255|0.5',
  '192,240,255|0.7', '192,80,32|0.7', '208,255,208|0.7', '208,255,208|1',
  '224,128,32|0', '224,128,48|0', '224,144,48|0', '224,160,48|0',
  '224,160,64|0', '240,160,64|0', '240,176,64|0', '240,176,80|0',
  '240,192,80|0', '240,208,80|0', '240,240,255|0.7', '240,240,255|1',
  '255,112,112|0', '255,112,64|0.7', '255,128,96|0.5', '255,128,96|0.7',
  '255,144,144|0.5', '255,144,144|0.7', '255,144,48|0', '255,160,64|0.7',
  '255,176,0|0.7', '255,176,48|0.7', '255,176,96|0.5', '255,176,96|0.7',
  '255,192,176|0.7', '255,192,176|1', '255,192,192|0.7', '255,192,192|1',
  '255,192,80|0.5', '255,192,80|0.7', '255,208,128|0.7', '255,208,176|0.5',
  '255,208,176|0.7', '255,208,208|0.7', '255,208,208|1', '255,208,80|0',
  '255,208,96|0', '255,208,96|0.7', '255,224,0|0.7', '255,224,160|0.7',
  '255,224,176|0.8', '255,224,208|0.7', '255,224,208|1', '255,224,224|0.7',
  '255,224,224|1', '255,224,96|0', '255,240,192|0.7', '255,240,192|1',
  '255,240,224|0.7', '255,240,224|1', '255,255,255|0.7', '255,32,16|0',
  '255,48,16|0', '255,48,16|0.5', '255,48,16|0.7', '255,64,48|0',
  '255,80,48|0.5', '255,80,48|0.7', '255,96,0|0.7', '32,224,32|0',
  '64,176,255|0.7', '64,64,64|0.7', '80,80,96|0.7', '96,255,96|0.5',
  '96,255,96|0.7',
  // v647: the 24 that came with the first explosions of M23, two hitches in
  // Silvio's Firefox, and those of the following minute
  '255,255,240|0.6', '128,32,16|0.6', '208,144,255|0', '208,160,255|0.5',
  '208,160,255|0.6', '208,160,255|0.7', '240,224,255|0.6', '240,224,255|0.7',
  '240,224,255|0.9', '240,224,255|1', '144,112,176|0.6', '96,64,112|0.6',
  '255,255,255|0.6', '176,144,112|0.6', '255,208,176|0.6', '112,96,64|0.6',
  '255,240,224|0.6', '255,240,224|0.9', '255,240,160|0.6', '255,240,160|0.9',
  '48,32,48|0.6', '48,48,32|0.6', '255,144,32|0.6', '255,192,80|0.6',
  '224,80,16|0.6', '16,48,16|0.6', '32,112,32|0.6', '64,176,64|0.6',
  '96,255,96|0.6', '208,255,208|0.6', '208,255,208|0.9', '16,32,96|0.6',
  '32,80,208|0.6', '64,144,255|0.6', '128,208,255|0.6', '192,240,255|0.6',
  '192,240,255|0.9', '240,255,255|0.6'
];
// v647: the effect sheets and the glows go onto the card while the title shows,
// a little in every picture. The warm-up of the mission handed over all of
// them in one picture, 20 megabytes, and the card was still busy with that
// when the fight had begun. Called by draw() after its clear: Firefox throws
// away what was drawn before it.
const TITLE_WARM = {n: 0, seen: {}, sheets: ['smoke', 'exp05', 'exp20', 'trail', 'shock']};
function titleWarm(){
  if(!CARD_PICS || !TITLE_WARM.sheets.length) return;
  const put = function(c){ ctx.drawImage(cardPic(c), 0, 0, 2, 2); };
  ctx.save();
  try{
    ctx.globalAlpha = 0.004;                        // 1/255: less and nothing is drawn
    let k = 0;
    for(const g in GLOW_SPR){ if(TITLE_WARM.seen[g]) continue; TITLE_WARM.seen[g] = 1; put(GLOW_SPR[g]); if(++k >= 6) break; }
    if(!k && ++TITLE_WARM.n % 5 === 0 && fxReady()){
      const im = FX_IMG[TITLE_WARM.sheets.shift()]; if(im && im.width) put(im);
    }
  }catch(e){ TITLE_WARM.sheets.length = 0; }
  ctx.restore();
}
function glowWarm(){
  if(typeof document === 'undefined' || typeof ctx === 'undefined') return;
  let i = 0;
  (function step(){
    try{
      for(let n = 0; n < 4 && i < GLOW_WARM.length; n++, i++){
        const p = GLOW_WARM[i].split('|'), s = glowSprite('rgb(' + p[0] + ')', +p[1]);
        if(s){ const a0 = ctx.globalAlpha; ctx.globalAlpha = 0.004; ctx.drawImage(cardPic(s), 0, 0, 1, 1); ctx.globalAlpha = a0; }
      }
    }catch(e){ i = GLOW_WARM.length; }
    if(i < GLOW_WARM.length) setTimeout(step, 40);
    else if(typeof fbSprite === 'function') try{   // v295: the fireballs too
      for(let k = 0; k <= 10; k++){ const f = fbSprite(k/10); if(f){ const a0 = ctx.globalAlpha; ctx.globalAlpha = 0.004; ctx.drawImage(cardPic(f), 0, 0, 1, 1); ctx.globalAlpha = a0; } }
    }catch(e){}
    if(i >= GLOW_WARM.length && typeof fxbWarm === 'function') fxbWarm();   // F104 (v304): and the collected effects
  })();
}
if(typeof window !== 'undefined' && typeof setTimeout !== 'undefined') setTimeout(glowWarm, 800);
// F104 (v295): one glow while the caller holds 'lighter' - no switching
function glowAdd(x, y, rx, ry, col, alpha, hot){
  if(!(rx > 0) || !(ry > 0) || !(alpha > 0)) return;
  const s = glowSprite(col, hot); if(!s) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(cardPic(s), x - rx, y - ry, rx*2, ry*2);
}
// ── A FINISHED PICTURE STAYS ON THE GRAPHICS CARD (F247, v646) ──
// The cause of the 20 to 40 frames a second Nightblue Knightmare had in
// Firefox. Whatever is painted once on a canvas of its own and drawn from
// then on - glows, stars, smoke, explosions, strips - Firefox hands to the
// card anew in every single frame: it cannot know that nobody paints on it
// any more. In a battle of M23 that was some 90 pictures and 40 megabytes a
// frame, seen in the calls of a real Firefox to the driver. A bitmap cannot
// change, so it is handed over once and stays. The pixels are the same.
// Only for a canvas that is finished; one that is painted again must be
// drawn as it is. Other browsers keep such canvases on the card by themselves.
// v647: and it is painted by the processor from the start. Painted on the card,
// making the bitmap has to read it back, and that waits until the card has
// done everything it was given before.
function stillCanvas(w, h){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  if(CARD_PICS) try{ c.getContext('2d', {willReadFrequently: true}); }catch(e){}   // getContext('2d') gives this one from now on
  return c;
}
let CARD_PICS = typeof navigator !== 'undefined' && /Firefox\//.test(navigator.userAgent || '');
function cardPic(c){
  if(!c || !CARD_PICS || !c.getContext) return c;    // an image or a bitmap already
  if(c._pic) return c._pic;
  if(!c.width || !c.height) return c;
  try{
    const o = new OffscreenCanvas(c.width, c.height);
    // kept by the processor: a canvas on the card would have to be read back
    o.getContext('2d', {willReadFrequently: true}).drawImage(c, 0, 0);
    c._pic = o.transferToImageBitmap();
  }catch(e){ c._pic = c; }                            // an old Firefox: as before
  return c._pic;
}

// ── PREPARED PICTURES INSTEAD OF GRADIENTS AND CLIPS (F247, v646) ──
// Firefox draws solid colours and pictures on the graphics card. A gradient,
// a shape cut out with clip() and an outline that turns are painted by the
// processor and sent to the card, every single one, every frame: measured in
// Firefox a gradient or a clip costs about 40 times as much as a picture.
// Anything drawn many times a frame is therefore painted once, here, and
// drawn as a picture from then on. The look is the same.
const FADE_SPR = {}, FADE_N = 64, FADE_NT = 12;   // the thin one short: shrunk, a browser would blur its rows
// a strip that runs from the colour at full strength to share `end` of it.
// dir: 0 to the right, 1 to the left, 2 down, 3 up (where it fades to)
// thin: for an upright or level hairline. An unturned picture is cut off at
// whole pixels, so the line would jump between one and two pixels as its ship
// moves. Only the middle half is painted; drawn twice as thick as the line,
// the smoothing between the rows gives the edges a stroke has.
function fadeStrip(col, end, dir, thin){
  const k = col + '|' + end + '|' + dir + (thin ? '|t' : '');
  if(FADE_SPR[k]) return FADE_SPR[k];
  if(typeof document === 'undefined') return null;
  const c = document.createElement('canvas'), up = dir > 1, N = thin ? FADE_NT : FADE_N;
  c.width = up ? 4 : N; c.height = up ? N : 4;
  const g = c.getContext('2d'), v = glowRGB(col), a = (dir & 1) ? N : 0, b = N - a;
  const gr = up ? g.createLinearGradient(0, a, 0, b) : g.createLinearGradient(a, 0, b, 0);
  const q = 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',';
  gr.addColorStop(0, q + '1)'); gr.addColorStop(1, q + end + ')');
  g.fillStyle = gr;
  if(thin && up) g.fillRect(1, 0, 2, N); else if(thin) g.fillRect(0, 1, N, 2);
  else g.fillRect(0, 0, c.width, c.height);
  return (FADE_SPR[k] = c);
}
// a round gradient: stops [[t, css colour]...] from the circle r0 (share of
// the radius) out to the rim. Drawn with radSpot(), its edge at radius r.
const RAD_SPR = {}, RAD_N = 128;
function radSprite(key, r0, stops){
  if(RAD_SPR[key]) return RAD_SPR[key];
  if(typeof document === 'undefined') return null;
  const c = stillCanvas(RAD_N, RAD_N);
  const g = c.getContext('2d'), m = RAD_N/2, gr = g.createRadialGradient(m, m, m*r0, m, m, m);
  for(const s of stops) gr.addColorStop(s[0], s[1]);
  g.fillStyle = gr; g.beginPath(); g.arc(m, m, m, 0, Math.PI*2); g.fill();
  return (RAD_SPR[key] = c);
}
function radSpot(spr, x, y, r){ if(spr) ctx.drawImage(cardPic(spr), x - r, y - r, r*2, r*2); }

// Draws one glow, centred, rx by ry (radii), turned by ang. Additive.
function glowAt(x, y, rx, ry, col, alpha, hot, ang){
  const s = glowSprite(col, hot); if(!s || !(rx > 0) || !(ry > 0) || !(alpha > 0)) return;
  const op = ctx.globalCompositeOperation, a0 = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a0*Math.min(1, alpha);
  if(ang){
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.drawImage(cardPic(s), -rx, -ry, rx*2, ry*2);
    ctx.restore();
  } else ctx.drawImage(cardPic(s), x - rx, y - ry, rx*2, ry*2);
  ctx.globalCompositeOperation = op; ctx.globalAlpha = a0;
}

// ── BEAMS (v213) ──
// A beam was three stroked lines (glow, mid, core) - flat, and with hard
// edges. Now its cross section is a soft profile (white core, coloured
// sheath, a wide faint halo), and light runs along it: bands of
// brightness that travel from the turret to the target, so it reads as
// energy streaming out rather than a painted stripe.
const BEAM_TEX = {}, BEAM_FLOW = {};
function beamTex(col){
  if(BEAM_TEX[col]) return BEAM_TEX[col];
  if(typeof document === 'undefined') return null;
  if(typeof perfNote === 'function') perfNote('new beam texture');
  const c = stillCanvas(4, 64);
  const g = c.getContext('2d'), [R, G, B] = glowRGB(col);
  const gr = g.createLinearGradient(0, 0, 0, 64);
  for(let i = 0; i <= 16; i++){
    const t = i/16, d = Math.abs(t - 0.5)*2;                   // 0 middle .. 1 edge
    const halo = Math.exp(-d*d*3.0)*(1 - d)*0.55, sheath = Math.exp(-d*d*18), core = Math.exp(-d*d*120);
    const w = Math.min(1, core*1.2);
    const r = Math.round(R + (255 - R)*w), gg = Math.round(G + (255 - G)*w), b = Math.round(B + (255 - B)*w);
    gr.addColorStop(t, 'rgba(' + r + ',' + gg + ',' + b + ',' + Math.min(1, halo + sheath*0.8 + core).toFixed(3) + ')');
  }
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  return (BEAM_TEX[col] = c);
}
// bands along the beam: a strip that repeats, soft light and dark
function beamFlow(col){
  if(BEAM_FLOW[col]) return BEAM_FLOW[col];
  if(typeof document === 'undefined') return null;
  const c = stillCanvas(128, 32);
  const g = c.getContext('2d'), [R, G, B] = glowRGB(col);
  for(let x = 0; x < 128; x++){
    const v = 0.5 + 0.30*Math.sin(x/128*Math.PI*2*3) + 0.20*Math.sin(x/128*Math.PI*2*7 + 1.3);
    const gr = g.createLinearGradient(0, 0, 0, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.5, 'rgba(' + Math.round(R*0.5 + 127) + ',' + Math.round(G*0.5 + 127) + ',' + Math.round(B*0.5 + 127) + ',' + (v*0.55).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x, 0, 1, 32);
  }
  return (BEAM_FLOW[col] = c);
}
// The ray from (x0,y0) at angle ang, len long, w wide (the sheath; the
// halo reaches about twice as far). t: time for the flow.
// fw: the width the light bands are spaced by - without the flicker, or
// they jumped every frame (Silvio: beams jumping back and forth). fade:
// the last stretch (world units) fades out, for the piece over her hull.
function drawBeamRay(x0, y0, ang, len, w, col, alpha, t, fw, fade){
  const tex = beamTex(col); if(!tex || !(len > 0)) return;
  ctx.save();
  ctx.translate(x0, y0); ctx.rotate(ang);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, alpha);
  const F = Math.max(0, Math.min(len, fade || 0)), L0 = len - F;
  const fb = (fw > 0) ? fw : w;
  // the body
  if(L0 > 0) ctx.drawImage(cardPic(tex), 0, -w*1.6, L0, w*3.2);
  // the faded end in a few pieces, from full down to nothing
  if(F > 0){
    const n = 6;
    for(let i = 0; i < n; i++){
      ctx.globalAlpha = Math.min(1, alpha)*(1 - (i + 0.5)/n);
      ctx.drawImage(cardPic(tex), L0 + F*i/n, -w*1.6, F/n + 0.5, w*3.2);
    }
  }
  // the flow, moving outward, steady spacing
  const fl = beamFlow(col);
  if(fl){
    const seg = fb*14, off = -((t*fb*0.9) % seg);
    ctx.globalAlpha = Math.min(1, alpha)*0.9;
    // v646: the bands are cut by drawing part of the strip, not with a clip
    const end = Math.max(0, L0 + F*0.5), sk = fl.width/seg;
    for(let x = off; x < end; x += seg){
      const a = Math.max(0, x), b = Math.min(end, x + seg);
      if(b - a > 0.01) ctx.drawImage(cardPic(fl), (a - x)*sk, 0, (b - a)*sk, fl.height, a, -w*0.9, b - a, w*1.8);
    }
  }
  ctx.restore();
}
// The orb at a beam turret: layered soft glows, a white-hot heart and a
// thin flare across it. r: its radius on the screen.
function drawBeamGlowOrb(x, y, r, col, alpha, ang){
  if(!(r > 0)) return;
  glowAt(x, y, r*3.2, r*3.2, col, alpha*0.45, 0);
  glowAt(x, y, r*1.6, r*1.6, col, alpha*0.9, 0.9);
  // the flare: long and thin, across the line of fire
  glowAt(x, y, r*4.5, r*0.28, col, alpha*0.55, 0.6, (ang || 0) + Math.PI/2);
  glowAt(x, y, r*2.6, r*0.22, col, alpha*0.35, 0.6, ang || 0);
}

// ── BEAM CHARGE PARTICLES (v213, Silvio) ──
// Light round the turret is drawn into the charge: each mote starts out
// slow and falls in ever faster, as if the charge were swallowing it.
// They hang on the turret (e, b), so they follow her when she moves or
// turns. Drawn as short streaks along their fall.
let CHARGE_PARTS = [];
const CHARGE_CAP = 260;
function chargeSpawn(e, b, g, large){
  if(CHARGE_PARTS.length >= CHARGE_CAP) return;
  const a = Math.random()*Math.PI*2;
  CHARGE_PARTS.push({e: e, b: b, a: a, r: (large ? 34 : 20)*(1 + Math.random()*1.2)*g, v: 0.05*g,
                     acc: (large ? 0.045 : 0.035)*g*(0.7 + Math.random()*0.6), g: g, large: large, prev: null});
}
function chargeTick(){
  for(let i = CHARGE_PARTS.length - 1; i >= 0; i--){
    const p = CHARGE_PARTS[i];
    if(!p.b || p.b.state !== 'charging' || p.e.dead || !(p.e.beams && p.e.beams.indexOf(p.b) >= 0)){ CHARGE_PARTS.splice(i, 1); continue; }
    p.prev = p.r;
    p.v += p.acc; p.acc *= 1.04;        // falls in ever faster
    p.r -= p.v;
    if(p.r <= 1.2*p.g) CHARGE_PARTS.splice(i, 1);
  }
}
function drawChargeParts(e, b){
  for(const p of CHARGE_PARTS){
    if(p.e !== e || (b && p.b !== b)) continue;
    const m = mountPosV(p.e, p.b), col = beamColE(p.e, p.b.large);
    const c = Math.cos(p.a), s = Math.sin(p.a), r1 = p.r, r0 = Math.max(p.r, (p.prev || p.r) + p.v*2.5);
    const near = 1 - Math.min(1, p.r/((p.large ? 60 : 36)*p.g));          // brighter as it nears
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.25 + 0.6*near;
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    ctx.lineWidth = (p.large ? 1.6 : 1.1)*p.g;
    ctx.beginPath(); ctx.moveTo(m.x + c*r0, m.y + s*r0); ctx.lineTo(m.x + c*r1, m.y + s*r1); ctx.stroke();
    ctx.restore();
    glowAt(m.x + c*r1, m.y + s*r1, (p.large ? 2.6 : 1.8)*p.g, (p.large ? 2.6 : 1.8)*p.g, col, 0.5 + 0.5*near, 0.8);
  }
}

// ── STARS (v213, Silvio) ──
// The stars were single pixels drawn after the planets, so they lay on
// top of them. Now they are three layers painted once - many faint ones,
// fewer brighter ones with a soft halo, a few large ones - drawn behind
// the planets and suns (drawStars before drawBodies), each layer moving
// with the camera by its own share (parallax), wrapped across the screen.
const STAR_LAYERS = [];
function starLayers(){
  if(STAR_LAYERS.length || typeof document === 'undefined') return STAR_LAYERS;
  // v359: the loading page painted these three before the game existed and
  // has been drawing them all along. Taking them keeps the star field as it
  // is - a fresh set would change its grain and its drift in plain sight.
  if(typeof FS3_SKY !== 'undefined' && FS3_SKY && FS3_SKY.stars && FS3_SKY.stars.length === 3){
    for(let i = 0; i < 3; i++) STAR_LAYERS.push({c: FS3_SKY.stars[i], par: FS3_SKY.par[i]});
    return STAR_LAYERS;
  }
  const spec = [{n: 520, s: [0.25, 0.55], b: [0.30, 0.70], par: 0.35},
                {n: 140, s: [0.45, 0.85], b: [0.55, 0.95], par: 0.7},
                {n: 14,  s: [0.8, 1.2],  b: [0.85, 1.0], par: 1.1}];
  const tints = [[255,255,255],[205,220,255],[255,236,214],[220,232,255],[255,250,235]];
  const k = (typeof RES_X !== 'undefined') ? Math.max(1, RES_X) : 1;
  for(const L of spec){
    const c = document.createElement('canvas'); c.width = Math.round(W*k); c.height = Math.round(H*k);
    const g = c.getContext('2d'); g.scale(k, k);
    for(let i = 0; i < L.n; i++){
      const x = Math.random()*W, y = Math.random()*H, sz = L.s[0] + Math.random()*(L.s[1] - L.s[0]);
      const br = L.b[0] + Math.random()*(L.b[1] - L.b[0]), t = tints[(Math.random()*tints.length)|0];
      const rgb = t[0] + ',' + t[1] + ',' + t[2];
      // each star wraps round the edges, so the tiles join
      for(const ox of [0, -W, W]) for(const oy of [0, -H, H]){
        const px = x + ox, py = y + oy;
        if(px < -8 || px > W + 8 || py < -8 || py > H + 8) continue;
        // a sharp point with a faint halo - not a soft blob
        const gr = g.createRadialGradient(px, py, 0, px, py, sz*2.2);
        gr.addColorStop(0, 'rgba(' + rgb + ',' + br.toFixed(3) + ')');
        gr.addColorStop(0.18, 'rgba(' + rgb + ',' + (br*0.85).toFixed(3) + ')');
        gr.addColorStop(0.32, 'rgba(' + rgb + ',' + (br*0.18).toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = gr; g.beginPath(); g.arc(px, py, sz*2.2, 0, Math.PI*2); g.fill();
      }
    }
    STAR_LAYERS.push({c: c, par: L.par});
  }
  return STAR_LAYERS;
}
