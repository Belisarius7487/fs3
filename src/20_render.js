// ── SURFACE KIT ───────────────────────────────────────────────
// One vocabulary of shapes for every panel in the game. A screen picks from
// this and adds nothing of its own, which is the only thing that keeps six
// screens looking like one interface.
//
// The chamfer is the signature: the top left and bottom right corner cut off
// at 45 degrees. Angular rather than rounded, because that is the register a
// FreeSpace interface is in, and it reads as a machined edge rather than a
// web card. Six points at row scale, twelve at panel scale.
function thChamferPath(x, y, w, h, c){
  if(c === undefined) c = 6;
  c = Math.min(c, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+c,   y);
  ctx.lineTo(x+w,   y);
  ctx.lineTo(x+w,   y+h-c);
  ctx.lineTo(x+w-c, y+h);
  ctx.lineTo(x,     y+h);
  ctx.lineTo(x,     y+c);
  ctx.closePath();
}
// A theme colour with an alpha put on it. The table stores 'rgb(r,g,b)',
// which cannot carry one.
function thRGBA(role, a){
  const c = TH(role);
  return c.indexOf('rgb(')===0 ? 'rgba('+c.slice(4,-1)+','+a+')' : c;
}
// Gloss: one shallow fall of light over the top of a plate, clipped to the
// plate's own outline. This is the sheen, and it is deliberately not the
// old box gradient - it covers the top third and then stops, so a stack of
// plates still reads as a list and not as a stack of boxes.
function thGloss(x, y, w, h, c){
  ctx.save();
  thChamferPath(x, y, w, h, c); ctx.clip();
  const gr = ctx.createLinearGradient(0, y, 0, y+Math.max(8, h*0.42));
  gr.addColorStop(0, 'rgba(255,255,255,0.075)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
  ctx.restore();
}
// The two cut faces of the chamfer, lit. The only place in this interface
// where a highlight sits on an edge, and what makes the corner read as
// milled rather than merely missing.
function thCutGlint(x, y, w, h, c, col){
  if(c === undefined) c = 6;
  ctx.save();
  ctx.strokeStyle = col || 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x+0.5, y+c+0.5);       ctx.lineTo(x+c+0.5, y+0.5);
  ctx.moveTo(x+w-c-0.5, y+h-0.5);   ctx.lineTo(x+w-0.5, y+h-c-0.5);
  ctx.stroke();
  ctx.restore();
}
// A flat plate: a dark outline all round, one bright hairline along the
// top, the gloss over its top third and the cut faces lit. Every surface
// in the game comes from here, which is why the sheen is applied once,
// in this function, and never per screen.
// F104 (v303): pieces of the interface that look the same frame after frame
// are drawn once into a small canvas and copied from there. The browser's
// graphics side was busy 85-98 % of each frame in Silvio's Brave trace (M6),
// and one plate of the bar cost it about 65 us a frame (measured). Baked at
// the same device pixels - same scale, same fraction of a pixel - and copied
// 1:1 to a whole pixel, so the copy is the picture it replaces. Only where
// nothing could tell the two apart: no rotation, full opacity, plain mixing.
const UI_MEMO = new Map();
function uiMemo(key, x, y, w, h, pad, draw){
  if(typeof document === 'undefined' || !ctx.getTransform) return false;
  if(ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over') return false;
  const T = ctx.getTransform();
  if(T.b || T.c || !(T.a > 0) || !(T.d > 0)) return false;
  const X0 = T.a*(x - pad) + T.e, Y0 = T.d*(y - pad) + T.f;
  const ix = Math.floor(X0), iy = Math.floor(Y0);
  const fx = X0 - ix, fy = Y0 - iy;
  const k = key + '|' + w + '|' + h + '|' + T.a + '|' + T.d + '|' + fx.toFixed(3) + '|' + fy.toFixed(3) + '|' +
            ctx.lineJoin + ctx.lineCap + ctx.miterLimit + '|' + ECO.scheme;
  let cv = UI_MEMO.get(k);
  if(!cv){
    cv = document.createElement('canvas');
    cv.width = Math.ceil((w + 2*pad)*T.a) + 2; cv.height = Math.ceil((h + 2*pad)*T.d) + 2;
    const g = cv.getContext('2d');
    g.lineJoin = ctx.lineJoin; g.lineCap = ctx.lineCap; g.miterLimit = ctx.miterLimit;
    g.setTransform(T.a, 0, 0, T.d, T.e - ix, T.f - iy);
    const keep = ctx; ctx = g;
    try{ draw(); } finally { ctx = keep; }
    if(UI_MEMO.size > 300) UI_MEMO.clear();
    UI_MEMO.set(k, cv);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cardPic(cv), ix, iy); ctx.restore();
  return true;
}
function thPlate(x, y, w, h, fill, c){
  if(c === undefined) c = 6;
  if(typeof fill === 'string' && !thPlate._in && typeof uiMemo === 'function'){
    thPlate._in = true;
    let ok = false;
    try{ ok = uiMemo('plate|' + fill + '|' + c, x, y, w, h, 2, function(){ thPlate(x, y, w, h, fill, c); }); }
    finally{ thPlate._in = false; }
    if(ok) return;
  }
  thChamferPath(x, y, w, h, c);
  ctx.fillStyle = fill;
  ctx.fill();
  thGloss(x, y, w, h, c);
  ctx.lineWidth = 1;
  ctx.strokeStyle = TH('edgeDark');
  thChamferPath(x+0.5, y+0.5, w-1, h-1, c);
  ctx.stroke();
  ctx.strokeStyle = TH('edgeLight');
  ctx.beginPath();
  ctx.moveTo(x+c+0.5, y+0.5); ctx.lineTo(x+w-0.5, y+0.5);
  ctx.stroke();
  thCutGlint(x, y, w, h, c);
}
// The theme's ring, following a chamfered outline instead of a rectangle.
// Emphasis in this interface is light, never a louder border.
function thGlowPath(x, y, w, h, c, k){
  const g = TH('glow'), s = (k === undefined) ? 1 : k;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.shadowColor = 'rgba('+g+','+(0.40*s)+')'; ctx.shadowBlur = 6;
  ctx.strokeStyle = 'rgba('+g+','+(0.65*s)+')';
  thChamferPath(x+0.5, y+0.5, w-1, h-1, c); ctx.stroke();
  ctx.shadowColor = 'rgba('+g+','+(0.20*s)+')'; ctx.shadowBlur = 14;
  thChamferPath(x+0.5, y+0.5, w-1, h-1, c); ctx.stroke();
  ctx.restore();
}
// Two short angles, on exactly the two corners the chamfer leaves square, so
// the ornament and the cut belong to the same figure instead of fighting for
// the same corner. This marks the one thing that is active, nothing else.
function thBrackets(x, y, w, h, col, len){
  const L = len || 8;
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x+w-L, y+0.5);   ctx.lineTo(x+w-0.5, y+0.5);   ctx.lineTo(x+w-0.5, y+L);
  ctx.moveTo(x+0.5, y+h-L);   ctx.lineTo(x+0.5, y+h-0.5);   ctx.lineTo(x+L, y+h-0.5);
  ctx.stroke();
  ctx.restore();
}
// A hairline with a short tick dropped at each given offset, like the scale
// on an instrument. Wherever figures stand in columns, this is what ties them
// to their headings without drawing a table grid.
function thScale(x, y, w, ticks, col){
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y+0.5); ctx.lineTo(x+w, y+0.5);
  for(let i=0;i<ticks.length;i++){
    ctx.moveTo(x+ticks[i]+0.5, y+0.5); ctx.lineTo(x+ticks[i]+0.5, y+4.5);
  }
  ctx.stroke();
  ctx.restore();
}
// Text that cannot leave its cell. Everything here sits in a fixed grid, so
// the one thing a string may not do is grow past the width it was given. Set
// the font first, then ask: what comes back fits, cut and closed with an
// ellipsis if it had to be. This is why a long label can no longer push its
// way out of a button.
function thFit(txt, maxW){
  txt = String(txt);
  if(!(maxW > 0)) return '';
  if(ctx.measureText(txt).width <= maxW) return txt;
  let s = txt;
  while(s.length > 1 && ctx.measureText(s+'\u2026').width > maxW) s = s.slice(0, -1);
  return s + '\u2026';
}
// A panel over the playfield, built from the kit: the sheet that dims the
// battle, the plate, the ring, and a rule under the header. The rule is two
// weights and stops short of the right edge - the one asymmetry in the whole
// vocabulary, so every panel has a reading direction.
function thFrame(x, y, w, h, headH){
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.fillRect(0, 0, W, H);
  thPlate(x, y, w, h, thRGBA('panelBack', 0.90), 12);
  thGlowPath(x, y, w, h, 12, 0.9);
  if(headH){
    const run = Math.round(w*0.34);
    ctx.lineWidth = 2; ctx.strokeStyle = TH('accentWarm');
    ctx.beginPath();
    ctx.moveTo(x+12, y+headH-1); ctx.lineTo(x+12+run, y+headH-1);
    ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = TH('edgeLight');
    ctx.beginPath();
    ctx.moveTo(x+12+run+10, y+headH-0.5); ctx.lineTo(x+w-12, y+headH-0.5);
    ctx.stroke();
  }
}

// Eine Stelle, an der die Weichzeichnung abgeschaltet wird. Sechs
// verstreute Abfragen waeren sechs Gelegenheiten, eine zu vergessen.
function ecoBlur(v){ return ECO.blur ? 0 : v; }

let MAX_RES = ECO.res;      // cap so 4K screens do not allocate absurd canvases
let RES_X = 1, RES_Y = 1;

// One scale for both axes. Two independent scales are what squashed the
// picture as soon as the logical canvas stopped matching the screen's
// ratio. The element is sized and centred here rather than in CSS, so
// getBoundingClientRect returns exactly the drawn area and every pointer
// conversion in the file keeps working unchanged.
// The fullscreen API only answers to a genuine user gesture, which is why
// this hangs off buttons rather than being applied automatically.
function isFullscreen(){
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function fullscreenAvailable(){
  const el = document.documentElement;
  return !!(el.requestFullscreen || el.webkitRequestFullscreen);
}
function toggleFullscreen(){
  try{
    if(isFullscreen()){
      if(document.exitFullscreen) document.exitFullscreen();
      else if(document.webkitExitFullscreen) document.webkitExitFullscreen();
    } else {
      const el = document.documentElement;
      if(el.requestFullscreen) el.requestFullscreen();
      else if(el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    }
  }catch(ex){}
  // The viewport changes a moment after the switch, not during it.
  setTimeout(applyResolution, 120);
  setTimeout(applyResolution, 500);
}

function applyResolution(){
  const availW = window.innerWidth  || 800;
  const availH = window.innerHeight || 500;
  const fit = Math.min(availW/W, availH/H);
  const cssW = Math.max(1, Math.round(W*fit));
  const cssH = Math.max(1, Math.round(H*fit));
  CVS.style.width  = cssW+'px';
  CVS.style.height = cssH+'px';
  CVS.style.left = Math.round((availW-cssW)/2)+'px';
  CVS.style.top  = Math.round((availH-cssH)/2)+'px';
  const dpr = window.devicePixelRatio || 1;
  const res = Math.max(1, Math.min(MAX_RES, cssW*dpr/W));
  RES_X = res; RES_Y = res;
  CVS.width  = Math.round(W*RES_X);
  CVS.height = Math.round(H*RES_Y);
  if(SURF !== CVS){
    for(const k of ['width', 'height', 'left', 'top']) SURF.style[k] = CVS.style[k];
    SURF.width = CVS.width; SURF.height = CVS.height;
  }
  ctx.setTransform(RES_X, 0, 0, RES_Y, 0, 0);
  ctx.imageSmoothingEnabled = true;
  if('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
}

// v638 (Nightblue Knightmare, 25.12.2026, Firefox: from full speed to 4
// frames a second within one frame, and slow ever after, in the next mission
// too). Firefox takes a canvas off the graphics card for good once more than
// three in ten of its frames were bad ones: too much it had not seen before
// (a mission being loaded) or a blend mode it cannot do on the card. A canvas
// once dropped never comes back, a new one starts on the card again.
// v641 (Silvio, 25.12.2026, v640: 9 to 15 frames a second from the first
// second on, "so schlimm wie jetzt war die Performance noch nie"): v639 went
// by the whole frame, took a slow moment while loading for a dropped canvas
// and gave up for good when the new one was no faster - and when the canvas
// really was dropped, nothing was left to help. A dropped canvas shows in
// draw() alone: 50 ms and more there, against 3 to 20. And it never gives up:
// a new canvas that is dropped too is replaced again, after 1, 2, 4 ... 20 s.
const SURF_SLOW_MS = 35, SURF_FRAMES = 12, SURF_WAIT = 1000, SURF_WAIT_MAX = 20000;
let SURF_N = 0, SURF_SUM = 0, SURF_AT = -1e9, SURF_GAP = SURF_WAIT, SURF_NEW = false;
function freshSurface(){
  const c = document.createElement('canvas');
  c.style.pointerEvents = 'none';
  c.addEventListener('contextlost', function(ev){ ev.preventDefault(); cacheLost(); }, false);
  c.addEventListener('contextrestored', function(){ cacheLost(); applyResolution(); }, false);
  const q = c.getContext('2d');
  if(!q) return false;
  const old = SURF;
  CVS.parentNode.insertBefore(c, CVS.nextSibling);
  if(old !== CVS){ old.width = old.height = 1; old.remove(); }
  SURF = c; ctx = q;
  applyResolution();
  return true;
}
// once a frame, before drawing: ms the frame before spent in draw()
function surfaceTick(ms, now){
  if(!/Firefox\//.test(navigator.userAgent)) return false;
  SURF_N++; SURF_SUM += ms;
  if(SURF_N < SURF_FRAMES) return false;
  const avg = SURF_SUM/SURF_N;
  SURF_N = 0; SURF_SUM = 0;
  if(SURF_NEW){ SURF_NEW = false; return false; }    // everything is handed to the card anew: does not count
  if(avg < SURF_SLOW_MS){ if(now - SURF_AT > 10000) SURF_GAP = SURF_WAIT; return false; }
  if(now - SURF_AT < SURF_GAP) return false;
  SURF_GAP = SURF_AT < 0 ? SURF_WAIT : Math.min(SURF_WAIT_MAX, SURF_GAP*2);
  SURF_AT = now; SURF_NEW = true;
  if(typeof perfNote === 'function') perfNote('new canvas, drawing took ' + Math.round(avg) + ' ms');
  if(typeof PL !== 'undefined' && PL) (PL.fresh = PL.fresh || []).push(plogTime(PL.t) + ' (drawing took ' + Math.round(avg) + ' ms)');
  return freshSurface();
}

// CVS.width = ... setzt die Transformation zurueck; applyResolution setzt
// sie unmittelbar danach wieder. Ein einziger Aufruf reicht also.
function ecoSetRes(v){
  ECO.res = v; MAX_RES = v; ecoSave(); applyResolution();
}

applyResolution();
window.addEventListener('resize', applyResolution);
// A toolbar sliding in or out changes the visual viewport without always
// firing a window resize, which would leave the canvas the wrong height.
if(window.visualViewport){
  window.visualViewport.addEventListener('resize', applyResolution);
  window.visualViewport.addEventListener('scroll', applyResolution);
}
document.addEventListener('fullscreenchange', function(){ setTimeout(applyResolution, 60); });
document.addEventListener('webkitfullscreenchange', function(){ setTimeout(applyResolution, 60); });
window.addEventListener('orientationchange', function(){ setTimeout(applyResolution, 150); });

// A 2D context is not guaranteed to survive. Chromium on Android drops
// the backing store when the GPU process runs short of memory and hands
// back a context reset to defaults: identity transform, empty save stack.
// Calling preventDefault on contextlost asks the browser to restore it,
// and applyResolution puts the device pixel scale back afterwards.
// Sprites and alpha masks are unaffected, they live outside the canvas.
let ctxRestores = 0, ctxNoticeUntil = 0;
// v194: the pictures kept between frames (a damaged hull) are canvases
// too, and the browser may wipe them blank in the same way when graphics
// memory runs short. A wiped picture would stay blank until her next hit
// (Silvio: the Hatshepsut's hull gone for seconds, her rim light still
// there). Every such loss counts up CACHE_GEN, and whoever keeps a picture
// rebuilds it when the count has moved.
let CACHE_GEN = 0;
function cacheLost(){
  if(typeof UI_MEMO !== 'undefined') UI_MEMO.clear();   // F104 (v303)
  CACHE_GEN++; }
function cacheCanvas(w, h){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  if(c.addEventListener){
    c.addEventListener('contextlost', function(ev){ ev.preventDefault(); cacheLost(); }, false);
    c.addEventListener('contextrestored', cacheLost, false);
  }
  return c;
}
CVS.addEventListener('contextlost', function(ev){ ev.preventDefault(); cacheLost(); }, false);
CVS.addEventListener('contextrestored', function(){
  cacheLost();
  ctxRestores++;
  ctxNoticeUntil = Date.now() + 6000;
  applyResolution();
}, false);
document.addEventListener('visibilitychange', function(){
  if(!document.hidden) applyResolution();
});

// Diagnostic only: shows for six seconds that a restore happened, so the
// event can be confirmed on a tablet without a console.
function drawCtxNotice(){
  if(!ctxNoticeUntil || Date.now() > ctxNoticeUntil) return;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#ffcc00';
  ctx.font = '10px Courier New';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('CTX RESTORED x' + ctxRestores, 6, H - 4);
  ctx.restore();
}
window.addEventListener('orientationchange', function(){ setTimeout(applyResolution, 120); });

// Filled by the packer from the icons folder. Left empty the HUD falls
// back to the symbols it draws itself, so the game still runs unpacked.
const ICON_DATA={};

// Hintergrundkoerper, vom Packer aus den Ordnern planets/ und suns/
// gefuellt. Format je Eintrag: {src, cx, cy, r}. Bei r > 0 ist das Bild
// ein JPEG ohne Alphakanal und die Scheibe wird beim Zeichnen als Kreis
// ausgeschnitten - der Alphakanal eines Planeten ist eine Kreisscheibe
// und damit nichts, was man speichern muesste. Bei r == 0 hat das Bild
// einen echten Alphakanal und wird unveraendert gezeichnet; das gilt fuer
// die Sonnen mit ihrer weichen Korona und fuer den Ringplaneten, dessen
// Ring ein Kreisschnitt abschneiden wuerde.
const PLANET_DATA={};
const SUN_DATA={};

// ── ASSET LOADING ─────────────────────────────────────────────
const IMGS={},NEBS={},ICONS={};
let imgsLoaded=0,nebsLoaded=0,iconsLoaded=0;
for(const [k,src] of Object.entries(ICON_DATA)){
  const img=new Image();img.onload=()=>{ICONS[k]=img;iconsLoaded++;};img.src=src;}
// F103 stage 3 (Silvio, 15.11.2026: "fangen wir klein an"; first fi/bo in
// v287, then the other small hulls in v288, the capital ships in v289): for these hull
// classes the frame and the outline come from the model (OUTLINES, injected
// by the packer from hlp_outlines.json), not from the sprite. The frame keeps
// the sprite's width (so every scale stays) and takes the model's height.
const F103_CLASSES = ['fi', 'bo', 'fr', 'fc', 'tr', 'su', 'sg', 'ep', 'sc', 'me',
                      'cr', 'co', 'de', 'ca', 'sd', 'gm', 'in', 'nt'];
function f103Frame(key){
  const o = (typeof OUTLINES !== 'undefined' && key) ? OUTLINES[key] : null;
  return (o && o.ratio && o.sprite && o.map && F103_CLASSES.indexOf(String(key).slice(0, 2)) >= 0) ? o : null;
}
// The frame's height for a given width
function f103H(o, w){ return Math.max(1, Math.round(w*o.ratio)); }
// F103 stage 4 (v313): the sprites are gone. IMGS[key] is an empty canvas
// in the model's frame. Everything that read a sprite for a measure keeps
// its value (hullScale, eBox, pBox, halfH, shipBound, mountList,
// updateItems, onHull): the width is the width the old sprite had, so every
// scale written into a mission still means the same size, and the height is
// the model's, exactly as f103Canvas() stretched it from v287 on. The hull
// itself is drawn from the model (59_field3d.js), the silhouette for hits
// and for the subsystem points comes from the model's outline map
// (buildMask below).
function f103Blank(k){
  const o = f103Frame(k);
  if(!o || !o.sprite || typeof document === 'undefined') return null;
  try{
    const c = document.createElement('canvas');
    c.width = Math.max(1, o.sprite[0]|0); c.height = f103H(o, c.width);
    return c;
  }catch(err){ return null; }
}
if(typeof OUTLINES !== 'undefined') for(const k of Object.keys(OUTLINES)){
  const c = f103Blank(k);
  if(c){ IMGS[k] = c; imgsLoaded++; }
}
// The backgrounds are fetched when they are wanted, not all at once (v229).
// Twelve of 3000x1500 are 33 MB over the wire, and once decoded a picture
// that size holds about 18 MB of memory whether it is on screen or not - so
// keeping all of them would cost a fifth of a gigabyte for eleven nobody is
// looking at. The one showing and the one being faded to are enough.
const NEB_WANTED={};
function nebLoad(name){
  const src = name && NEB_DATA[name];
  if(!src || NEBS[name] || NEB_WANTED[name]) return;
  NEB_WANTED[name] = true;
  const img = new Image();
  // F104 (v299): unpacked off the game's thread before it counts as here
  img.onload = function(){
    const done = function(){ NEBS[name] = img; nebsLoaded++; };
    if(img.decode) img.decode().then(done, done); else done();
  };
  // Let it be asked for again - a background that never arrives leaves the
  // field black, which is survivable, but one that failed once should not be
  // written off for the rest of the evening.
  img.onerror = function(){ NEB_WANTED[name] = false; };
  img.src = src;
}
// Everything but the one showing and the one coming. Called when a fade is
// done, so a long session does not end up holding all twelve.
function nebDropOthers(keep1, keep2){
  for(const k in NEBS){
    if(k === keep1 || k === keep2) continue;
    delete NEBS[k]; NEB_WANTED[k] = false;
    if(nebsLoaded > 0) nebsLoaded--;
  }
}
const BODY_IMG={};
// F104 (v299): decoded off the game's thread before use
function bodyLoaded(k, img){ const d = function(){ BODY_IMG[k] = img; }; if(img.decode) img.decode().then(d, d); else d(); }
for(const [k,b] of Object.entries(PLANET_DATA)){
  const img=new Image();img.onload=()=>bodyLoaded(k, img);img.src=b.src;}
for(const [k,b] of Object.entries(SUN_DATA)){
  const img=new Image();img.onload=()=>bodyLoaded(k, img);img.src=b.src;}
// The sprites alone (v229). The backgrounds come over the network now, and
// twelve of them at the size they want to be would hold the loading screen
// for a long time over anything but a fast line. They arrive while the title
// screen is up and drawNebula() simply draws nothing until one is there.
const TOTAL=imgsLoaded;   // F103 stage 4: the frames are there at once
const WARP_IMG=document.getElementById('warp_img');
// The vortex used to be an animated WebP. Whether a browser advances the
// frames of an image it is not showing is up to the browser, and it is
// one shared timeline for every vortex on the field either way. The same
// file is now baked into a frame sheet at build time and the frame is
// picked from each ship's own warp progress, so every vortex opens and
// closes with the ship that is coming through it.
// The size of one frame is read off the sheet: nine frames across, so
// a 2304 pixel sheet has 256 pixel frames and the old one 100.
const WARP_COLS=9, WARP_FRAMES=75;
// The Knossos vortex, turquoise. Same frame sheet layout as the normal
// one; should it ever be a single picture instead, it is drawn whole.
const KNOSSOS_WARP_IMG=document.getElementById('warp_knossos_img');
function knossosWarpOk(){
  return !!KNOSSOS_WARP_IMG && KNOSSOS_WARP_IMG.complete && KNOSSOS_WARP_IMG.naturalWidth>0;
}
// The glow behind the vortex, one per kind.
const WARP_GLOW_IMG=document.getElementById('warp_glow_img');
const KNOSSOS_GLOW_IMG=document.getElementById('warp_glow_knossos_img');
function imgReady(im){ return !!im && im.complete && im.naturalWidth>0; }
// F104 (v300): the vortex sheet is 2304 x 2304. Drawn straight from the
// <img> on the 2D canvas, the browser unpacks it on first use and may throw
// the unpacked copy away again - measured on Silvio's PC: 239 ms the first
// time, 116 ms again a moment later. Only the player's own jump draws it
// on the 2D canvas (every other vortex is drawn in 3D), which is why the
// hitches sat at the end of each mission. A bitmap made once, in the
// background, stays unpacked: 1-4 ms per draw.
const IMG_BMP = new Map();
function imgBmp(im){
  if(!imgReady(im)) return null;
  const b = IMG_BMP.get(im);
  if(b) return b === 'wait' ? null : b;
  if(typeof createImageBitmap !== 'function'){ IMG_BMP.set(im, 'wait'); return null; }
  IMG_BMP.set(im, 'wait');
  try{ createImageBitmap(im).then(function(bm){ IMG_BMP.set(im, bm); }, function(){}); }catch(e){}
  return null;
}
function warpBmpPrep(){
  for(const im of [WARP_IMG, WARP_GLOW_IMG, KNOSSOS_WARP_IMG, KNOSSOS_GLOW_IMG]){
    if(!im) continue;
    if(imgReady(im)) imgBmp(im);
    else if(im.addEventListener) im.addEventListener('load', function(){ imgBmp(im); }, {once: true});
  }
}
if(typeof document !== 'undefined') warpBmpPrep();
// One vortex frame at the current transform, centred, WS across, with
// its glow behind it. knossos: the turquoise one of the portal.
const WARP_GLOW_SIZE = 2.0;     // glow width as a multiple of the vortex
// The frames are a loop, played at its own pace from the vortex's own
// starting frame (seed), however long the vortex stays open.
// v208: 25, as the MediaVPs 5.0.2 play WarpMap01 (WarpMap01.eff)
const WARP_FPS = 25;
// Turn of the vortex, radians a second (1.6 is about a quarter turn).
const WARP_SPIN = 1.6;
// Ships come out of the vortex as in FreeSpace, through a side-on oval.
// ?warp=rund: the same with a round vortex; ?warp=alt: the old fade in
// at the centre of the vortex.
const WARP_STYLE = (function(){
  const m = /[?&]warp=(oval|rund|alt)/.exec(location.search);
  if(!m) return 'oval';
  return m[1]==='alt' ? '' : m[1];
})();
const WARP_OVAL = 0.35;   // width of the side-on vortex against its height
// Where ship and vortex are drawn during a FreeSpace style jump, or null
// for the old look. Picture only: the ship's place in the game is e.x/e.y.
//   warp in:  vortex opens, the ship comes out nose first and brakes down
//             to the speed it flies on at, ending with the jump
//   warp out: the ship keeps its speed and speeds up into the vortex
// Where the vortex stands and which way the nose points are fixed at the
// first tick of the jump, so the cut and the vortex stay together.
function fsNose(e){
  // The way the picture faces, turned by ang, then mirrored. Most
  // pictures face right, some big hulls face left.
  const s = (e.flip ? -1 : 1) * (spriteFacing(e.img)==='left' ? -1 : 1), a = e.ang||0;
  return {x: Math.cos(a)*s, y: Math.sin(a)*s};
}
// F247: the slow glide of a hostile ship while she comes out of her vortex,
// along her nose. It used to run to the left for every class but the
// freighter (F176): a cruiser facing right slid back into the vortex, her
// stern never cleared it, and it stood open until she had crept out at her
// own speed (Taranis in M7 and M11, Benedict in M27).
function warpGlide(e, v){ const f = fsNose(e); e.x += f.x*v; e.y += f.y*v; }
function fsSmall(e){ return e.small || e.type==='fighter' || e.type==='bomber'; }
// Where a ship ends up after the jump. Fighters and bombers are held
// inside the field once they fly (shipBound); one that jumps in on the
// edge is put there at once, so its picture comes out to that spot.
function fsLanding(e){
  if(!fsSmall(e)) return {x: e.x, y: e.y};
  const b = shipBound(e);
  return {x: Math.max(WX0+b, Math.min(WX1-b, e.x)), y: Math.max(WY0+b, Math.min(WY1-b, e.y))};
}
const FS_OUT_LEAD = 0.6;   // F38: run-up to the vortex when leaving, in her lengths
const FS_OUT_LEAD_MAX = 500;   // ... but no more than this, in world units
// F160: how far ahead of her own centre a ship's vortex opens when she
// leaves. fsWarp works the same figure out for its picture, and both read it
// from here, so where the vortex appears and where a ship decides to jump can
// never drift apart. On an Orion it is about a thousand world units - which
// is why the Bastion's tunnel sat behind her node as long as she jumped only
// once her hull was inside it (Silvio, 1.12.2026).
function fsOutLead(e){
  const img = IMGS[e.img];
  if(!img) return 0;
  const f = fsNose(e), L = img.width*e.sc;
  const x = fsGroupExt(e, f, L, img.height*e.sc);
  const span = x.front - x.back;
  return x.front + Math.max(0.1*span, Math.min(FS_OUT_LEAD*span, FS_OUT_LEAD_MAX));
}
function fsWarp(e){
  // A ship going through the Knossos jumps the same way, into a vortex
  // ahead of her; only its colour is the portal's (drawFsPortals).
  if(!WARP_STYLE || e.type==='asteroid') return null;
  if(!(e.warp>0) && !(e.warpOut>0)) return null;
  // v202: docked to a larger ship in the same jump - through her vortex,
  // moved as she is (tickDockWarp)
  const ld = e._wLead;
  if(ld && ld !== e && !ld._wLead){ const lg = fsWarp(ld); if(lg) return Object.assign({}, lg, {mem: true}); }
  const img = IMGS[e.img]; const mW = e.warpMax||100;
  if(!img || mW<=1) return null;
  const out = e.warpOut>0;
  const t = out ? (mW-e.warpOut)/mW : (mW-e.warp)/mW;
  let q = e._fsG;
  if(!q || q.out !== out){
    const f = fsNose(e), L = img.width*e.sc;
    // How far the ship - with what is docked to her - reaches ahead of and
    // behind her centre along the nose, and across it (v202).
    const x = fsGroupExt(e, f, L, img.height*e.sc);
    const span = x.front - x.back;
    // G: vortex to ship centre - beyond the stern by a tenth of the length
    // when coming; when leaving FS_OUT_LEAD lengths beyond the bow, so she
    // has a run-up into it as in FreeSpace (F38, v251 - it opened right at
    // her nose, a tenth of a length ahead)
    // The run-up is capped at FS_OUT_LEAD_MAX world units: on a destroyer
    // 0.6 lengths made her shoot into it at 29 px a tick (warpsim, M6).
    const G = out ? fsOutLead(e)
                  : -x.back + 0.1*span;
    const sg = out ? 1 : -1;               // ahead when leaving, behind when coming
    const at = out ? {x: e.x, y: e.y} : fsLanding(e);
    // On the screen edge at the most: what sticks out beyond it cannot be
    // seen, so nothing pops into view when the cut goes.
    // v208: in the world now, not on the screen (the camera moves)
    const px = Math.max(WX0, Math.min(WX1, at.x + sg*f.x*G));
    e._fsG = q = {out, fx: f.x, fy: f.y, L, G, D: out ? G - x.back : G + x.front, across: x.across,
                  px, py: at.y + sg*f.y*G,
                  x0: e.x, y0: e.y, lx: at.x, ly: at.y, e0: out ? mW-e.warpOut : mW-e.warp, v0: null};
  }
  const fx = q.fx, fy = q.fy, L = q.L, D = q.D;   // D: the whole way through
  const wS = t<0.30 ? 0.05+0.95*t/0.30 : (t<0.75 ? 1 : Math.max(0, 1-(t-0.75)/0.25));
  // Going out the picture leaves from where the jump began, whatever the
  // game still does with the ship meanwhile.
  let u, vis = true, bx = out ? q.x0 : e.x, by = out ? q.y0 : e.y;
  if(!out){
    const at = fsLanding(e); bx = at.x; by = at.y;
    // Speed wanted at the end, less what the game already moves the ship
    // during the jump - so it carries on without a stop.
    const el = mW - e.warp, dt = el - q.e0;
    const drift = dt > 0 ? ((at.x-q.lx)*fx + (at.y-q.ly)*fy)/dt : 0;
    const v = Math.max(0, fsExitSpeed(e) - drift);
    // Coming out takes the last three quarters of the jump, or less for a
    // fast, short ship: it has to leave at least as fast as it goes on.
    const Dk = Math.min(mW*0.75, v > 0 ? 1.4*D/v : 1e9);
    const c = Math.min(1.45*D, v*Dk);
    const k = 1 - (mW - el)/Dk; if(k<=0) vis = false;
    const w = 1 - Math.min(1, Math.max(0, k));
    u = -D*w*w*w - c*(w - w*w*w);
  } else {
    // Keeps the speed it had and speeds up from there.
    if(q.v0 == null) q.v0 = fsSmall(e)
      ? Math.max(0, (e._fvx1||0)*fx + (e._fvy1||0)*fy)
      : Math.max(0, (e._fvx||0)*fx + (e._fvy||0)*fy);
    const Dk = Math.min(mW*0.75, q.v0 > 0 ? 1.4*D/q.v0 : 1e9);
    const c = Math.min(1.45*D, q.v0*Dk);
    const k = Math.min(1, Math.max(0, (mW - e.warpOut)/Dk)); if(k>=1) vis = false;
    u = c*k + (D-c)*k*k*k;
  }
  return {out, fx, fy, px: q.px, py: q.py, wS, wA: Math.min(1, wS*1.4),
          dx: bx - e.x + fx*u, dy: by - e.y + fy*u, vis};
}
// Reach of a ship along her nose f (front ahead of her centre, back behind
// it, negative) and across it, with the ships docked to her that jump
// with her (v202). Alone: half her length either way.
function fsGroupExt(e, f, L, Hh){
  let front = L/2, back = -L/2, across = Hh/2;
  for(const m of (e._wMem || [])){
    const im = IMGS[m.img]; if(!im) continue;
    const r = Math.max(im.width, im.height)*m.sc/2;
    const ax = (m.x - e.x)*f.x + (m.y - e.y)*f.y, cx = -(m.x - e.x)*f.y + (m.y - e.y)*f.x;
    front = Math.max(front, ax + r); back = Math.min(back, ax - r);
    across = Math.max(across, Math.abs(cx) + r);
  }
  return {front, back, across};
}
// Speed along the nose a ship flies at right after coming in, in points
// a tick - the same numbers the game moves it by.
function fsExitSpeed(e){
  if(e.transit) return Math.abs(e.transitV||0);
  if(e.crossLeft) return e.crossLeft;     // the Lucifer driving across (M74)
  if(e.escaping) return Math.abs(e.escaping);
  // A fighter flies along its heading, which the picture only follows
  // roughly: what counts is the part along the nose.
  if(fsSmall(e)){ const f = fsNose(e), h = e.head||0;
    return (e.spd || 1.5)*Math.max(0, Math.cos(h)*f.x + Math.sin(h)*f.y); }
  if(allies.indexOf(e) >= 0 || e.targetX == null || !(e.x > e.targetX)) return 0;
  if(e.type==='cruiser') return 0.8;
  if(e.type==='corvette' || e.type==='destroyer') return 0.6;
  if(e.type==='boss') return Math.max(0.25, Math.min(1.5, (e.x-e.targetX)*0.04));
  return 0;
}
// Speed of a ship outside a jump, smoothed, so a jump out can start
// from it. Measured on the picture, per game tick.
function fsTrack(e){
  if(!WARP_STYLE || e.warp>0 || e.warpOut>0) return;
  e._fsG = null;
  if(e._lfc != null && fc > e._lfc){
    const n = fc - e._lfc;
    e._fvx = (e._fvx||0)*0.8 + 0.2*(e.x - e._lx)/n;
    e._fvy = (e._fvy||0)*0.8 + 0.2*(e.y - e._ly)/n;
    e._fvx1 = (e.x - e._lx)/n; e._fvy1 = (e.y - e._ly)/n;
  }
  e._lfc = fc; e._lx = e.x; e._ly = e.y;
}
// The vortex of a ship coming in lives on its own: it opens with the
// jump, stays open until the stern has passed it (also after the jump
// is over and the ship flies on) and only then closes.
let FS_PORTALS = [];
const FS_PORTAL_LINGER = 3;    // seconds after the jump before it closes anyway
function fsPortalOpen(e, g, WS){
  if(e._fsp) return;
  // F137 (v349): a ship that jumps as the member of a pair never opens a
  // vortex of her own - she comes through her carrier's, and fsWarp hands
  // her its geometry with mem set. On the FIRST frame of a jump the pair is
  // not tied yet (tickDockWarp runs after the spawn), and the cargo of M26
  // registered a vortex of its own 79 px off the one it then came out of
  // (warpsim). The lead is picked the same way tickDockWarp picks it.
  if(typeof dockPartner === 'function'){
    const pp = dockPartner(e);
    if(pp && !pp.dead && (pp.warp > 0 || pp.warpOut > 0)){
      const ie = IMGS[e.img], ip = IMGS[pp.img];
      const se = ie ? ie.width*e.sc : 0, sp = ip ? ip.width*pp.sc : 0;
      if(sp >= se) return;
    }
  }
  e._fsp = {e, px:g.px, py:g.py, fx:g.fx, fy:g.fy, WS, mW:e.warpMax||100,
            t0:fc - ((e.warpMax||100) - e.warp), closeT:-1};
  FS_PORTALS.push(e._fsp);
}
function fsPortalCleared(p){
  const e = p.e;
  if(e.dead || (enemies.indexOf(e)<0 && allies.indexOf(e)<0)) return true;
  const img = IMGS[e.img]; if(!img) return true;
  const g = (e.warp>0) ? fsWarp(e) : null;
  const cx = e.x + (g ? g.dx : 0), cy = e.y + (g ? g.dy : 0), L = img.width*e.sc;
  // Distance of the stern past the vortex, along the flight path.
  return ((cx - p.fx*L/2) - p.px)*p.fx + ((cy - p.fy*L/2) - p.py)*p.fy > 0;
}
const FS_PORTAL_MAX = 20;      // seconds after the jump, for a ship still moving out
// The ship still moving on along its nose (measured by fsTrack).
function fsPortalMoving(p){
  const e = p.e;
  return ((e._fvx||0)*p.fx + (e._fvy||0)*p.fy) > 0.05;
}
// F68 (v258): the depth of the ship a portal belongs to, kept once she is
// through (her model is no longer drawn then), so the disc does not move.
function portalZ(p){
  const z = (typeof f3dMidZ === 'function' && p.e) ? f3dMidZ(p.e) : 0;
  if(z) p.wz = z;
  return p.wz || 0;
}
// only: which portals to draw this call (each ship's own just before her,
// v177); without it, all of them.
function drawFsPortals(only){
  for(let i=FS_PORTALS.length-1; i>=0; i--){
    const p = FS_PORTALS[i], age = fc - p.t0;
    if(only && !only(p)) continue;
    if(p.closeT < 0 && age >= p.mW*0.75 && (fsPortalCleared(p) ||
       (age > p.mW + FS_PORTAL_LINGER*TICK_HZ && !fsPortalMoving(p)) ||
       age > p.mW + FS_PORTAL_MAX*TICK_HZ)) p.closeT = fc;
    let wS = Math.min(1, 0.05 + 0.95*age/(p.mW*0.30));
    if(p.closeT >= 0) wS = Math.min(wS, 1 - (fc - p.closeT)/(p.mW*0.25));
    if(wS <= 0){ FS_PORTALS.splice(i,1); if(p.e._fsp===p) p.e._fsp = null; continue; }
    // v208: the MediaVPs' warp model in 3D (f3dWarp); the picture of
    // before where there is no 3D
    if(WARP_STYLE==='oval' && typeof f3dWarp === 'function' &&
       f3dWarp(p.px, p.py, p.fx, p.fy, p.WS, wS, Math.min(1, wS*1.4), warpSeed(p.e), !!p.e.portalWarp, portalZ(p))) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, wS*1.4);
    ctx.translate(p.px|0, p.py|0);
    if(WARP_STYLE==='oval'){ ctx.rotate(Math.atan2(p.fy, p.fx)); ctx.scale(WARP_OVAL*wS, wS); }
    else ctx.scale(wS, wS);
    drawWarpFrame(warpSeed(p.e), p.WS, !!p.e.portalWarp);
    ctx.restore(); ctx.globalAlpha = 1;
  }
}
// Clip to the side of the vortex the ship is on: in front of it when
// coming out, behind it when going in.
function fsWarpClip(g){
  const B = 5000, sg = g.out ? -1 : 1, tx = -g.fy, ty = g.fx;
  ctx.beginPath();
  ctx.moveTo(g.px+tx*B, g.py+ty*B);
  ctx.lineTo(g.px+tx*B+g.fx*B*sg, g.py+ty*B+g.fy*B*sg);
  ctx.lineTo(g.px-tx*B+g.fx*B*sg, g.py-ty*B+g.fy*B*sg);
  ctx.lineTo(g.px-tx*B, g.py-ty*B);
  ctx.closePath();
  ctx.clip();
}
function warpSeed(o){
  if(o._wseed == null) o._wseed = Math.random()*WARP_FRAMES;
  return o._wseed;
}
// Through the Knossos: the turquoise vortex. Coming in, the arrival
// decides; going out, only a jump at the portal itself. A ship that came in
// through the portal and jumps out anywhere else leaves through a normal
// blue vortex (Silvio, v173: the Rakshasa in M61).
function warpTurquoise(e){
  return e.warpOut>0 ? !!e.portalOut : !!e.portalWarp;
}
function drawWarpFrame(seed, WS, knossos){
  const wF = Math.floor(fc*WARP_FPS/TICK_HZ + (seed||0)) % WARP_FRAMES;
  const sheet = (knossos && imgReady(KNOSSOS_WARP_IMG)) ? KNOSSOS_WARP_IMG : WARP_IMG;
  const glow  = (knossos && imgReady(KNOSSOS_GLOW_IMG)) ? KNOSSOS_GLOW_IMG : WARP_GLOW_IMG;
  if(imgReady(glow)){
    const G = WS*WARP_GLOW_SIZE, op = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(imgBmp(glow) || glow, -G/2, -G/2, G, G);
    ctx.globalCompositeOperation = op;
  }
  if(!imgReady(sheet)) return;
  // The vortex turns; the glow above stays level.
  ctx.save();
  ctx.rotate(fc*WARP_SPIN/TICK_HZ + (seed||0));
  // A single picture rather than a sheet is drawn whole.
  const src = imgBmp(sheet) || sheet;      // F104 (v300)
  if(sheet.naturalWidth < WARP_COLS*40) ctx.drawImage(src, -WS/2, -WS/2, WS, WS);
  else {
    const C = sheet.naturalWidth/WARP_COLS;
    ctx.drawImage(src, (wF%WARP_COLS)*C, ((wF/WARP_COLS)|0)*C, C, C, -WS/2, -WS/2, WS, WS);
  }
  ctx.restore();
}
const HULL_IMG=document.getElementById('hull_img');
const WARP_SIZE=120; // Rendered size of the vortex in px

function rnd(arr){return arr[Math.floor(Math.random()*arr.length)];}

// ── ALPHA MASKS ─────────────────────────────────────────
// Each sprite gets one downscaled map built once,
// recording only where the ship is opaque. That lets
// us restrict hits to visible hull rather than the
// bounding rectangle. Die Abfrage danach ist ein Feldzugriff.
// F103 stage 4 (v311): the hull's outline as a picture, built from the
// model's outline map (OUTLINES). It cuts the damage marks to the hull -
// the job the 2D sprite did until now (dmgBuild, dmgFx). One canvas per
// hull in the map's own size; it is stretched where it is used, with
// smoothing off, so the edge stays hard and nothing bleeds past the hull.
const OUTLINE_CAN = {};
function outlineCanvas(key){
  if(OUTLINE_CAN[key] !== undefined) return OUTLINE_CAN[key];
  const fo = (typeof f103Frame === 'function') ? f103Frame(key) : null;
  if(!fo || typeof document === 'undefined') return (OUTLINE_CAN[key] = null);
  try{
    const mw = fo.map.w, mh = fo.map.h, c = document.createElement('canvas');
    c.width = mw; c.height = mh;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    for(let y = 0; y < mh; y++){
      const r = fo.map.rows[y] || [];
      for(let i = 0; i + 1 < r.length; i += 2){
        const x0 = r[i], x1 = Math.min(mw, r[i+1]);
        if(x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
      }
    }
    return (OUTLINE_CAN[key] = c);
  }catch(err){ return (OUTLINE_CAN[key] = null); }
}
// Cut what is on ctx g to the hull's outline, over the box w x h.
function clipToHull(g, key, img, w, h){
  const oc = outlineCanvas(key);
  g.globalCompositeOperation = 'destination-in';
  const sm = g.imageSmoothingEnabled;
  if(oc) g.imageSmoothingEnabled = false;
  g.drawImage(oc || img, 0, 0, w, h);
  g.imageSmoothingEnabled = sm;
}

const MASKS = {};
const MASK_MAX = 256;    // largest edge length of a map
const MASK_MIN_A = 24;   // alpha threshold above which a point counts as hull

function buildMask(key){
  const img = IMGS[key];
  if(!img || !img.width) return null;
  // F103: the model's outline, already a map of the frame
  const fo = f103Frame(key);
  if(fo){
    const mw = fo.map.w, mh = fo.map.h, bits = new Uint8Array(mw*mh);
    for(let y = 0; y < mh; y++){
      const r = fo.map.rows[y] || [];
      for(let i = 0; i + 1 < r.length; i += 2) bits.fill(1, y*mw + r[i], y*mw + Math.min(mw, r[i+1]));
    }
    return (MASKS[key] = {w:mw, h:mh, bits:bits});
  }
  try{
    const f = Math.min(1, MASK_MAX/Math.max(img.width, img.height));
    const mw = Math.max(1, Math.round(img.width*f));
    const mh = Math.max(1, Math.round(img.height*f));
    const c = document.createElement('canvas');
    c.width = mw; c.height = mh;
    const g = c.getContext('2d', {willReadFrequently:true});
    g.drawImage(img, 0, 0, mw, mh);
    const d = g.getImageData(0, 0, mw, mh).data;
    const bits = new Uint8Array(mw*mh);
    for(let i=0, p=3; i<bits.length; i++, p+=4) bits[i] = d[p] > MASK_MIN_A ? 1 : 0;
    const m = {w:mw, h:mh, bits:bits};
    MASKS[key] = m;
    return m;
  }catch(err){
    MASKS[key] = false;   // failed once, do not retry
    return null;
  }
}

function getMask(key){
  const m = MASKS[key];
  if(m === false) return null;
  if(m) return m;
  return buildMask(key);
}

// Does this world point land on visible hull?
// cx,cy = ship centre, sc = scale, flip = mirrored
// o: the ship herself, when known (v204: her roll picks the map)
function onHull(key, cx, cy, sc, flip, wx, wy, ang, o){
  // v254 (F51): rolled half round her length, her outline is upside down
  if(o && o.rollC != null && o.rollC < 0) wy = 2*cy - wy;
  const img = IMGS[key];
  if(!img) return true;                 // with no image, behave as before
  // v201: a ship drawn from her model is hit where the model is, also
  // beyond the sprite's box (MASKS3D, ky: the map's height in sprite heights)
  // v204: a small craft on the outline of her model as it is drawn, rolled
  // and banked (f3dRollMask, 59_field3d.js)
  const mr = (o && typeof f3dRollMask === 'function') ? f3dRollMask(key, o) : null;
  const m3 = mr || ((typeof MASKS3D !== 'undefined') ? ((flip && typeof F3D_VIEW !== 'undefined' && F3D_VIEW[key] && MASKS3D[key+'#f']) || MASKS3D[key]) : null);   // v461: seen from another side
  const m = m3 || getMask(key);
  if(!m) return true;                   // no map available, do not block
  const pw = img.width*sc, ph = img.height*sc*(m.ky || 1);
  // Undo the ship rotation first, so the mask lookup happens in
  // sprite space no matter which way the hull is pointing.
  let ox = wx - cx, oy = wy - cy;
  if(ang){
    const ca = Math.cos(-ang), sa = Math.sin(-ang);
    const rx = ox*ca - oy*sa, ry = ox*sa + oy*ca;
    ox = rx; oy = ry;
  }
  // v211: a capital ship half way through her turn (capTurnStep) is
  // shorter across the picture, and mirrored past the middle of it
  if(o && o.turnSq) ox /= o.turnSq;
  let lx = ox / pw + 0.5;               // 0..1 across the sprite width
  const ly = oy / ph + 0.5;
  if(flip) lx = 1 - lx;
  if(lx < 0 || lx >= 1 || ly < 0 || ly >= 1) return false;
  const mx = (lx*m.w)|0, my = (ly*m.h)|0;
  return m.bits[my*m.w + mx] === 1;
}

// A bolt is elongated. Instead of just the centre point, nose, middle
// and tail are tested, or thin structures slip through. The probe runs
// along the round's own heading. Testing across its width instead, as
// this did before, let steeply incoming missiles miss narrow wings.
function probeAxis(b){
  const off = (b.w||8)*0.4;
  const vx = b.vx||0, vy = b.vy||0;
  const sp = Math.hypot(vx, vy);
  if(!sp) return [off, 0];
  return [vx/sp*off, vy/sp*off];
}

// v210: is this point of the plane on her hull as it is drawn?
function onHullAt(e, x, y){
  const p = (typeof hullUnPt === 'function') ? hullUnPt(e, x, y) : {x: x, y: y};
  return onHull(e.img, e.x, e.y, e.sc, e.flip, p.x, p.y, e.ang||0, e);
}
function bulletOnHull(e, b){
  if(e && e.ghost) return false;    // shots pass through (M78, v178)
  if(e.type === 'asteroid') return true;
  // Pure scenery - an installation that cannot be hurt, such as the
  // Arcadia or the Knossos portal in the background - catches no shots
  // (v185, Silvio). An installation that is a target is not invuln.
  // F74 (v259): unless her shield is there to be seen (shieldShow) - then
  // shots strike it and make it flare.
  if(e.invuln && e.scenery && !e.shieldShow) return false;
  const ea = e.ang || 0;
  const pr = probeAxis(b);
  // v210: against her hull as it is drawn (hullView, 59_field3d.js)
  const v = (typeof hullView === 'function') ? hullView(e) : null;
  let bx = b.x, by = b.y;
  if(v){ bx = v.cx + (bx - v.cx)/v.k; by = v.cy + (by - v.cy)/v.k; pr[0] /= v.k; pr[1] /= v.k; }
  return onHull(e.img, e.x, e.y, e.sc, e.flip, bx+pr[0], by+pr[1], ea, e)
      || onHull(e.img, e.x, e.y, e.sc, e.flip, bx,       by,       ea, e)
      || onHull(e.img, e.x, e.y, e.sc, e.flip, bx-pr[0], by-pr[1], ea, e);
}

function bulletOnPlayer(b){
  const sc = playerSc(), fl = player.flip || false;
  const pa = player.ang || 0;
  const pr = probeAxis(b);
  // v204: her model as it is drawn (F3D_PL, 59_field3d.js)
  const po = (typeof F3D_PL !== 'undefined' && F3D_PL.img === player.ship) ? F3D_PL : null;
  return onHull(player.ship, player.x, player.y, sc, fl, b.x+pr[0], b.y+pr[1], pa, po)
      || onHull(player.ship, player.x, player.y, sc, fl, b.x,       b.y,       pa, po)
      || onHull(player.ship, player.x, player.y, sc, fl, b.x-pr[0], b.y-pr[1], pa, po);
}

// ── DRAW SHIP ─────────────────────────────────────────────────
// F103 stage 4 (v313): the ships are drawn from their models
// (59_field3d.js). What follows the sprites here is gone with them:
// drawShip() (the sprite on the field), drawRimLight() (the light edge,
// subtracted from the sprite's silhouette a second time) and buildGlint()
// (the baked gloss map, read out of the sprite's pixels). All three were
// only ever reached when a ship was NOT drawn from her model, and with no
// sprite left there is nothing for them to draw.
const ECO_GLINT_GONE = true;   // kept as a marker for the eco settings

// ── NEBULA BACKGROUND ─────────────────────────────────────────
// v359: the loading page has drawn this very sky behind the title sequence
// and hands it over whole (window.FS3_SKY): the star layers, the nebula and
// the planets, finished and decoded. Taking them means nothing is fetched,
// rolled or drawn a second time, and the picture stays put when the bar
// appears and when the start screen comes up.
const FS3_SKY = (typeof window !== 'undefined' && window.FS3_SKY) ? window.FS3_SKY : null;
let nebCur = (FS3_SKY && FS3_SKY.nebName && NEB_NAMES.indexOf(FS3_SKY.nebName) >= 0)
             ? FS3_SKY.nebName : NEB_NAMES[0];
if(FS3_SKY && FS3_SKY.neb && !NEBS[nebCur]){ NEBS[nebCur] = FS3_SKY.neb; nebsLoaded++; }
let nebNxt=NEB_NAMES[1];
// The one after this one is chosen and fetched a whole wave ahead (v229b).
// Asking for it at the moment of the changeover was asking for 2.75 MB
// inside a window of a second or two: it arrived part way through and
// appeared while the field was still lit (Silvio, v229).
function nebPickNext(){
  const candidates = NEB_NAMES.filter(n => n !== nebCur);
  nebNxt = candidates[Math.floor(Math.random()*candidates.length)];
  nebLoad(nebNxt);
}
nebLoad(nebCur); nebPickNext();
// A cross fade of 120 steps was measured over the blackout it was supposed
// to hide in, and it does not fit: it began at waveCd 62, where jumpDark()
// is 0.016 - six per cent by the time the new sky is 3 of 255, and 52 per
// cent dark with 27 per cent of the new sky over it half way through. The
// window where the field is more than 80 per cent dark is about 25 steps
// wide. No fade fits in that, so there is none (Silvio, v229 and v230:
// "wechseln immer noch bevor der Bildschirm verdunkelt wurde").
//
// The sky is cut over in ONE frame, at the vertex of the blackout, where
// nextWave() swaps the planets for the same reason. Nothing of it is drawn
// there at all - see drawNebula().
function nebSwap(){
  // The next one was chosen and fetched a wave ago, so it is here. Should it
  // not be - a slow line, a first visit - this changeover keeps the sky it
  // has and the next one gets it. A background appearing in the light is
  // worse than one that changes a wave later (Silvio, v229).
  if(!nebNxt || nebNxt===nebCur) nebPickNext();
  if(!NEBS[nebNxt]){ nebLoad(nebNxt); return; }
  nebCur = nebNxt;
  nebPickNext();                    // the one for the wave after this
  nebDropOthers(nebCur, nebNxt);
}

// F104 (v299, Silvio: "Zwischen den Missionen färbt sich der Bildschirm kurz
// dunkel [...] Wäre das ein guter Moment?"): the new sky and planets are
// unpacked and handed to the graphics card at the vertex of the blackout,
// by drawing each once, all but invisibly. Before, the first picture after
// the fade-in did it (106 ms in drawing, then 100 ms frames - every browser).
function sceneWarm(){
  if(typeof ctx === 'undefined' || typeof document === 'undefined') return;
  const list = [];
  if(NEBS[nebCur]) list.push(NEBS[nebCur]);
  if(nebNxt && NEBS[nebNxt]) list.push(NEBS[nebNxt]);
  for(const b of (bodies || [])){ const im = BODY_IMG[b.key]; if(im) list.push(im); }
  ctx.save();
  try{
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.004; ctx.globalCompositeOperation = 'source-over';
    for(const im of list) ctx.drawImage(cardPic(im), 0, 0, 2, 2);
  }catch(e){}
  ctx.restore();
}
function tickNebula(){
  tickBodies();
}

// Die Bilder liegen in 900x450, das Feld ist 800x500. Ein
// drawImage(img,0,0,W,H) hat sie deshalb seit jeher um 25 % gestaucht.
// Bei Nebelschwaden faellt das nicht auf, bei einem Planeten sofort,
// deshalb wird jetzt seitenverhaeltnistreu gefuellt und der Ueberstand
// mittig beschnitten.
function drawNebFit(img, alpha){
  const sc = Math.max(W/img.width, H/img.height);
  const dw = img.width*sc, dh = img.height*sc;
  ctx.globalAlpha = alpha;
  ctx.drawImage(cardPic(img), (W-dw)/2, (H-dh)/2, dw, dh);   // v650: the loading page hands it over as a canvas
}

// ── SUBSPACE (v170) ─────────────────────────────────────────
// Seen from the side, the tunnel of FreeSpace is a band: Silvio's two noise
// textures run across it at two speeds, squeezed flat, darkened towards
// the walls at top and bottom, and dimmed so the shots stay readable.
// Speeds as in the approved probe (about 140 and 200 px/s).
const SUB_A_IMG = document.getElementById('subspace_a_img');
const SUB_B_IMG = document.getElementById('subspace_b_img');
const SUB_LAYERS = [
  {img:SUB_A_IMG, vx:1.4, vy:0.16, sw:0.8, sh:0.2, a:1.0,  op:'source-over'},
  {img:SUB_B_IMG, vx:2.0, vy:0.34, sw:0.8, sh:0.2, a:0.75, op:'lighter'}
];
// Each layer is built once into a canvas of 2 x 2 tiles - the texture, its
// mirror image across, down and both - at whole-pixel sizes. That sheet
// tiles without a seam and without an overlap (v171, Silvio: a faint line
// where tiles overlapped), and a canvas is not thrown away by the browser
// while the tab is in the background, which is where the flicker after
// switching tabs came from.
function subSheet(L){
  if(L.sheet) return L.sheet;
  if(!imgReady(L.img)) return null;
  const tw = Math.round(L.img.width*L.sw), th = Math.round(L.img.height*L.sh);
  const c = document.createElement('canvas');
  c.width = tw*2; c.height = th*2;
  const g = c.getContext('2d');
  for(let i=0;i<2;i++) for(let j=0;j<2;j++){
    g.save();
    g.translate(i*tw + (i ? tw : 0), j*th + (j ? th : 0));
    g.scale(i ? -1 : 1, j ? -1 : 1);
    g.drawImage(L.img, 0, 0, tw, th);
    g.restore();
  }
  L.sheet = c;
  return c;
}
function subspaceOn(){ return waveMod==='subspace'; }
function drawSubspace(){
  const top = HUD_H, h = H - HUD_H;
  ctx.fillStyle = '#03040c'; ctx.fillRect(0, top, W, h);
  for(const L of SUB_LAYERS){
    const s = subSheet(L);
    if(!s) continue;
    const sw = s.width, sh = s.height;
    const ox = -Math.floor((fc*L.vx) % sw), oy = -Math.floor((fc*L.vy) % sh);
    ctx.save();
    ctx.globalAlpha = L.a; ctx.globalCompositeOperation = L.op;
    for(let x = ox; x < W; x += sw)
      for(let y = top + oy - sh; y < H; y += sh)
        ctx.drawImage(s, x, y);
    ctx.restore();
  }
  // The tube's walls, and a general dimming for readability.
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.88)'); g.addColorStop(0.2, 'rgba(0,0,0,0.38)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.22)'); g.addColorStop(0.8, 'rgba(0,0,0,0.38)');
  g.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = g; ctx.fillRect(0, top, W, h);
}
function drawNebula(){
  // With the blackout at its deepest the veil still leaves 8 per cent
  // through, and the cut would flash in it - exactly what drawBodies()
  // found for the planets. So the sky goes away with the veil and comes
  // back out of it, and the frame the cut falls on draws no sky at all.
  // Only in a run: the blackout belongs to the jump between two waves, and
  // arriveT keeps counting down into the title screen, which would have
  // turned up there with no sky at all for two seconds.
  const a = (GS === 'playing' && typeof jumpDark === 'function') ? 1-jumpDark() : 1;
  if(a<=0.01) return;
  const imgA=NEBS[nebCur];
  if(imgA) drawNebFit(imgA, a);
  ctx.globalAlpha=1.0;
}

// ── HINTERGRUNDKOERPER ────────────────────────────────────────
// Null bis zwei Planeten, dazu mit einer gewissen Wahrscheinlichkeit eine
// Sonne. Sie ziehen sehr langsam von rechts nach links und werden beim
// Wellenwechsel zusammen mit dem Hintergrund im Dunkeln getauscht, damit
// der Wechsel nicht sichtbar springt.
const BODY_PLANET_MAX = 2;
const SUN_CHANCE = 0.40;
const PLANET_W_MIN = 150, PLANET_W_MAX = 420;
const SUN_W_MIN = 90, SUN_W_MAX = 900;
// Was groesser erscheint, steht naeher und zieht schneller. Damit ergibt
// sich die Tiefenstaffelung aus der Groesse allein.
const BODY_SPD_MIN = 0.03, BODY_SPD_MAX = 0.13;
// Zwei Bremsen gegen den Kontrastverlust: eine grosse, helle Sonne wuerde
// sonst die Geschosse schlucken, die auf hellem Grund stehen statt auf
// schwarzem.
const SUN_GLOW_MAX = 0.30;
const BODY_DIM_MAX = 0.35;

let bodies = [];

// ── LICHT ─────────────────────────────────────────────────────
// Die Sonne im Hintergrund ist die Lichtquelle, und zwar als Punktlicht:
// jedes Schiff bekommt seinen eigenen Winkel. Ein Jaeger dicht an einer
// grossen Sonne wird damit sichtbar anders angeleuchtet als einer am
// gegenueberliegenden Rand, und genau das verkauft den Effekt. In den
// rund sechs von zehn Wellen ohne Sonne gilt ein fester Ersatzwinkel, der
// die ganze Welle ueber steht; gewechselt wird er unter der Blende.
let lightAng = 0;
let lightSun = null;

function rollLight(){
  lightAng = Math.random()*Math.PI*2;
  lightSun = null;
  for(const b of bodies) if(b.kind==='sun'){ lightSun = b; break; }
}

// Richtung, in die das Licht laeuft. Die beleuchtete Seite liegt also
// entgegengesetzt, bei Winkel + PI.
function lightAngleAt(x, y){
  if(lightSun) return Math.atan2(y-lightSun.y, x-lightSun.x);
  return lightAng;
}

// Gezogen wurde bisher mit Zuruecklegen, also konnte derselbe Planet
// zweimal im selben Bild stehen. Bei 48 Grafiken und zwei Planeten sind
// das rund 2 % je Welle - selten genug, dass es lange nicht auffaellt,
// haeufig genug, dass es irgendwann auffaellt. usedBodies sperrt die
// Auswahl dieser Welle, prevBodies zusaetzlich die der vorherigen, damit
// auch ueber den Wechsel hinweg nichts unmittelbar wiederkehrt.
let usedBodies = [], prevBodies = [];

function makeBody(kind){
  const all = kind==='sun' ? Object.keys(SUN_DATA) : Object.keys(PLANET_DATA);
  if(!all.length) return null;
  let pool = all.filter(function(k){
    return usedBodies.indexOf(k)<0 && prevBodies.indexOf(k)<0;
  });
  // Notausgang, falls jemand den Ordner mit zwei Bildern fuellt: lieber
  // eine Wiederholung als gar kein Planet.
  if(!pool.length) pool = all.filter(function(k){ return usedBodies.indexOf(k)<0; });
  if(!pool.length) pool = all;
  const key = pool[(Math.random()*pool.length)|0];
  usedBodies.push(key);
  const meta = (kind==='sun' ? SUN_DATA : PLANET_DATA)[key];
  const wMin = kind==='sun' ? SUN_W_MIN : PLANET_W_MIN;
  const wMax = kind==='sun' ? SUN_W_MAX : PLANET_W_MAX;
  const w = wMin + Math.random()*(wMax-wMin);
  return {
    key:key, kind:kind, meta:meta, w:w,
    // Darf ueber den Rand hinausragen. Immer vollstaendig im Bild waere
    // die langweiligste aller Anordnungen.
    x: -w*0.3 + Math.random()*(W+w*0.6),
    y: HUD_H - w*0.25 + Math.random()*(H-HUD_H+w*0.5),
    spd: BODY_SPD_MIN + (w/SUN_W_MAX)*(BODY_SPD_MAX-BODY_SPD_MIN)
  };
}

// A planet a mission asks for (F69, v258: Ribos IV behind Tombaugh),
// standing in place of the rolled ones. p: {x, y, w} on the screen of the
// overview, x and y her middle.
function placePlanet(p){
  const all = Object.keys(PLANET_DATA);
  if(!all.length || !p) return;
  const had = bodies.filter(function(b){ return b.kind==='planet'; })[0];
  const key = (p.key && PLANET_DATA[p.key]) ? p.key : (had ? had.key : all[(Math.random()*all.length)|0]);
  const w = p.w || PLANET_W_MAX;
  bodies = bodies.filter(function(b){ return b.kind!=='planet'; });
  // fix (M25, Vasuda Prime): she holds her place on the screen instead of
  // drifting with the camera, so a beam aimed at her always strikes the
  // same spot. Speed 0 takes her out of the parallax in bodyPar().
  const pl = {key:key, kind:'planet', meta:PLANET_DATA[key], w:w, x:p.x, y:p.y,
              spd: p.fix ? 0 : BODY_SPD_MIN + (Math.min(w, SUN_W_MAX)/SUN_W_MAX)*(BODY_SPD_MAX-BODY_SPD_MIN)};
  // F152 (Silvio, 27.11.2026): a sun must never lie in front of the planet
  // a mission puts there - in M25 one sat on Vasuda Prime while the Lucifer
  // was burning her. The planet a mission asks for is the subject of the
  // scene, so two things hold: a sun that overlaps her disc moves to the
  // far side, and she is drawn after every other body, so nothing in the
  // sky can cover her. The light follows the sun's new place by itself,
  // because lightAngleAt reads her position.
  for(const b of bodies){
    if(b.kind !== 'sun') continue;
    const keep = (b.w + pl.w)*0.5*1.15;
    if(Math.hypot(b.x - pl.x, b.y - pl.y) >= keep) continue;
    b.x = (pl.x < W*0.5) ? Math.min(W + b.w*0.3, pl.x + keep)
                         : Math.max(-b.w*0.3, pl.x - keep);
    b.y = (pl.y < (HUD_H + H)*0.5) ? Math.min(H + b.w*0.25, pl.y + keep*0.5)
                                   : Math.max(HUD_H - b.w*0.25, pl.y - keep*0.5);
  }
  bodies.sort(function(a,b){ return a.w-b.w; });
  bodies.push(pl);
}

// A place that comes back within a run keeps its sky: the same backdrop,
// the same planets and suns where they stood the first time, the same
// light. The first mission of a scene takes whatever was rolled and
// writes it down; every later one puts it back. A new run starts empty.
let SCENES = {};
function useScene(key){
  const s = SCENES[key];
  if(!s){
    SCENES[key] = {neb: nebCur, light: lightAng,
                   bodies: bodies.map(function(b){ return Object.assign({}, b); })};
    return;
  }
  bodies = s.bodies.map(function(b){ return Object.assign({}, b); });
  lightAng = s.light; lightSun = null;
  for(const b of bodies) if(b.kind==='sun'){ lightSun = b; break; }
  nebCur = s.neb;
  // Only two are held, so the sky of a place seen before has most likely
  // been dropped since. Without this the scene came back with no sky.
  if(!NEBS[nebCur] && typeof nebLoad === 'function') nebLoad(nebCur);
}

function rollBodies(){
  prevBodies = usedBodies;
  usedBodies = [];
  const out=[];
  const n=(Math.random()*(BODY_PLANET_MAX+1))|0;
  for(let i=0;i<n;i++){ const b=makeBody('planet'); if(b) out.push(b); }
  if(Math.random()<SUN_CHANCE){ const b=makeBody('sun'); if(b) out.push(b); }
  // Klein zuerst zeichnen: der naehere Koerper verdeckt dann den ferneren.
  out.sort(function(a,b){ return a.w-b.w; });
  bodies=out;
  rollLight();
}

// The planets and the sun of the loading page, with the places and speeds
// they already had there. Their pictures come decoded, so none is fetched
// again; the data of each body is linked back from the game's own tables.
if(FS3_SKY && FS3_SKY.bodies && FS3_SKY.bodies.length){
  bodies = FS3_SKY.bodies.map(function(b){
    const meta = (b.kind === 'sun' ? SUN_DATA : PLANET_DATA)[b.key];
    const im = FS3_SKY.bodyImgs && FS3_SKY.bodyImgs[b.key];
    // drawBodies asks a picture for complete and naturalWidth; a canvas has
    // neither of its own, so they are stamped on before it is put in.
    if(im){
      if(!im.complete) im.complete = true;
      if(!im.naturalWidth) im.naturalWidth = im.width;
      if(!im.naturalHeight) im.naturalHeight = im.height;
      BODY_IMG[b.key] = im;
    }
    return {key: b.key, kind: b.kind, meta: meta, w: b.w, x: b.x, y: b.y, spd: b.spd};
  }).filter(function(b){ return !!b.meta; });
  usedBodies = bodies.map(function(b){ return b.key; });
}

function tickBodies(){
  // v210 (Silvio): in a wave the planets and suns have no motion of their
  // own; they move only with the camera (drawBodies). The title keeps it.
  if(GS==='playing') return;
  for(const b of bodies){
    b.x -= b.spd;
    if(b.x + b.w < -40){
      // In a wave the set is fixed and a body that leaves comes back round.
      // On the title there is no wave to end, so the same two planets would
      // circle for as long as anyone waits. There they are rolled anew.
      if(GS==='title'){ rollBodies(); return; }
      b.x = W + b.w*0.5 + Math.random()*200;
    }
  }
}

// v210: how far the camera has moved a body on the screen - a share of
// the camera's way from the middle of the world, as the stars have it
// (STAR_PAR), larger bodies (nearer, BODY_SPD) a larger share. Times
// CAM_BASE_Z, so the overview moves nothing.
const BODY_PAR = 0.05;
function bodyPar(b){
  if(GS!=='playing' || typeof CAM === 'undefined') return {x: 0, y: 0};
  const k = (b.spd/BODY_SPD_MAX)*BODY_PAR*CAM_BASE_Z;
  return {x: (CAM.x - MW/2)*k, y: (CAM.y - (HUD_H + MH)/2)*k};
}
function drawBodies(){
  if(!bodies.length) return;
  // Die verbleibenden 8 %, die die Blende offen laesst, wuerden den
  // Wechsel immer noch durchblitzen lassen. Also gehen die Koerper mit
  // der Blende ganz weg und kommen dahinter neu wieder.
  const bodyA = 1-jumpDark();
  if(bodyA <= 0.01) return;
  ctx.globalAlpha = bodyA;
  let dim = 0;
  for(const b of bodies){
    const img = BODY_IMG[b.key];
    if(!img || !img.complete || !img.naturalWidth) continue;
    const h = b.w*img.height/img.width;
    // v210: moved only by the camera, the larger (nearer) body more
    const bp = bodyPar(b);
    const bx = b.x - bp.x, by = b.y - bp.y;
    const x0 = bx - b.w/2, y0 = by - h/2;
    if(b.kind==='sun'){
      dim = Math.max(dim, Math.min(BODY_DIM_MAX, (b.w/SUN_W_MAX)*BODY_DIM_MAX));
      const gr = Math.min(SUN_GLOW_MAX, (b.w/SUN_W_MAX)*SUN_GLOW_MAX + 0.06);
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha *= gr;
      radSpot(radSprite('sun', 0.42/1.25, [[0,'rgba(255,224,160,1)'],[0.55,'rgba(255,180,90,0.35)'],[1,'rgba(255,150,60,0)']]), bx, by, b.w*1.25);
      ctx.restore();
    }
    ctx.save();
    if(b.meta.r>0){
      // JPEG ohne Alphakanal: die Scheibe wird als Kreis ausgeschnitten.
      // Radius eine Spur kleiner als gemessen, sonst steht der dunkle
      // Rand des Bildes als Saum ueber.
      const cx = x0 + b.meta.cx*b.w, cy = y0 + b.meta.cy*h;
      ctx.beginPath();
      ctx.arc(cx, cy, b.meta.r*b.w*0.995, 0, Math.PI*2);
      ctx.clip();
    }
    ctx.drawImage(cardPic(img), x0, y0, b.w, h);   // v650: as in drawNebFit()
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if(dim>0){
    ctx.fillStyle='rgba(4,6,12,'+(dim*bodyA).toFixed(3)+')';
    ctx.fillRect(0,0,W,H);
  }
}

// ── PLANET BOMBARDMENT (M25, Vasuda Prime) ────────────────────
// A capital ship carrying bombard:{dx,dy,px,py,w} fires past her own hull
// at the planet behind her. dx/dy is the mount on her picture, the same
// relative place the model data uses for guns and thrusters. px/py is the
// spot on the planet, in shares of its radius from its middle. Drawn
// before the ships, so her hull covers the root of it: the shot comes
// from her far side. White core, orange-red flanks, thinning towards the
// planet so it reads as reaching into the distance.
function bombardTarget(b){
  let pl = null;
  for(const o of bodies) if(o.kind==='planet'){ pl = o; break; }
  if(!pl) return null;
  const img = BODY_IMG[pl.key];
  if(!img || !img.complete || !img.naturalWidth) return null;
  const h = pl.w*img.height/img.width;
  const bp = bodyPar(pl);
  const r = (pl.meta && pl.meta.r > 0) ? pl.meta.r*pl.w : pl.w*0.5;
  return {x: pl.x - bp.x + (b.px||0)*r, y: pl.y - bp.y + (b.py||0)*r, r: r, h: h, img: img, meta: pl.meta};
}
// F247 (Silvio, 25.12.2026: "Der Planetenbombardement-Strahl der Lucifer
// sieht zu zweidimensional aus"). The shot is a round column seen from beside
// its near end: many thin shells laid over each other are brightest through
// its middle and run out softly at the edge.
// v639 (Nightblue Knightmare, Firefox: 20 frames a second while it fires):
// the shells are painted once, on a picture whose length is the shot and whose
// half height is BEAM_HALF of its near half width. A browser hands every shape
// it has not seen before to the graphics card anew, and 18 shells as long as
// the screen were 18 such pictures a frame. A picture it knows costs nothing.
const BEAM_HALF = 3.32, BEAM_THIN = 0.13;    // BEAM_THIN: far end to near end
let BEAM_COLUMN = null;
function beamColumn(){
  if(BEAM_COLUMN) return BEAM_COLUMN;
  const c = stillCanvas(1024, 512);
  const q = c.getContext('2d'), L = c.width, M = c.height/2, SH = 18;
  q.globalCompositeOperation = 'lighter';
  for(let i=0;i<SH;i++){
    const o = 1 - i/SH;                                  // 1 outside .. 0 inside
    const w = (0.22 + 3.1*Math.pow(o, 1.35))/BEAM_HALF*M;
    const col = 'rgba(255,' + Math.round(30 + 200*Math.pow(1-o, 1.25)) + ',' + Math.round(4 + 190*Math.pow(1-o, 2.6)) + ',';
    const a0 = 0.052 + 0.125*(1-o), a1 = 0.03 + 0.08*(1-o), g = q.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, col + a0.toFixed(3) + ')'); g.addColorStop(0.55, col + (a0*0.55 + a1*0.45).toFixed(3) + ')'); g.addColorStop(1, col + a1.toFixed(3) + ')');
    q.fillStyle = g; q.beginPath();
    q.moveTo(0, M - w); q.lineTo(L, M - w*BEAM_THIN); q.lineTo(L, M + w*BEAM_THIN); q.lineTo(0, M + w); q.closePath(); q.fill();
  }
  BEAM_COLUMN = c; return c;
}
// The column from the muzzle to the planet, w0 its near half width; run: how
// much of the way its head has gone.
function bombardBand(x0, y0, x1, y1, w0, run){
  const c = beamColumn(), len = Math.hypot(x1-x0, y1-y0), h = w0*BEAM_HALF;
  if(!(run > 0) || !(len > 0)) return;
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1-y0, x1-x0));
  ctx.drawImage(cardPic(c), 0, 0, c.width*run, c.height, 0, -h, len*run, h*2);
  ctx.restore();
}
// a knot of brighter plasma in it
let BEAM_KNOT = null;
function beamKnot(){
  if(BEAM_KNOT) return BEAM_KNOT;
  const c = stillCanvas(128, 128);
  const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,232,190,1)'); g.addColorStop(1, 'rgba(255,150,60,0)');
  q.fillStyle = g; q.fillRect(0, 0, 128, 128);
  BEAM_KNOT = c; return c;
}
// --- Jump node (F136, v345) -------------------------------------------
// The lattice is the real FS1 one, read out of the FreeSpace Port model
// subspacenode.pof: a sphere of two crossed bands, 36 four-sided faces on
// 84 points, scaled here to a unit sphere. FS2 uses a different model (44
// irregular facets) - FS1 missions must show the FS1 pattern.
// The model carries no texture at all and stores pure red on every face;
// the game draws the node itself, in pure green (Silvio, 23.11.2026).
const JN_V=[[-0.425,-0.884,0.113],[-0.425,-0.884,-0.113],[-0.283,-0.938,-0.199],[-0.283,-0.938,0.199],[0,-0.976,-0.199],[0,-0.976,0.199],[-0.884,-0.113,-0.425],[-0.884,0.113,-0.425],[-0.795,0.113,-0.571],[-0.795,-0.113,-0.571],[-0.571,-0.113,-0.795],[-0.571,0.113,-0.795],[-0.425,0.113,-0.884],[-0.425,-0.113,-0.884],[-0.571,-0.795,0.113],[-0.571,-0.795,-0.113],[-0.884,-0.113,0.425],[-0.884,0.113,0.425],[-0.938,0.199,0.283],[-0.938,-0.199,0.283],[-0.795,-0.113,0.571],[-0.795,0.113,0.571],[-0.425,-0.113,0.884],[-0.425,0.113,0.884],[-0.571,0.113,0.795],[-0.571,-0.113,0.795],[-0.283,-0.199,0.938],[-0.283,0.199,0.938],[-0.938,-0.199,-0.283],[-0.938,0.199,-0.283],[-0.976,-0.199,-0],[-0.976,0.199,-0],[-0.283,0.199,-0.938],[-0.283,-0.199,-0.938],[0,0.199,-0.976],[0,-0.199,-0.976],[-0.283,0.938,0.199],[-0.283,0.938,-0.199],[-0.425,0.884,-0.113],[-0.425,0.884,0.113],[0,0.976,0.199],[0,0.976,-0.199],[-0.571,0.795,-0.113],[-0.571,0.795,0.113],[-0,-0.199,0.976],[-0,0.199,0.976],[0.283,-0.938,-0.199],[0.283,-0.938,0.199],[0.425,-0.113,-0.884],[0.425,0.113,-0.884],[0.571,0.113,-0.795],[0.571,-0.113,-0.795],[0.283,-0.199,-0.938],[0.283,0.199,-0.938],[0.795,-0.113,-0.571],[0.795,0.113,-0.571],[0.884,0.113,-0.425],[0.884,-0.113,-0.425],[0.425,-0.884,-0.113],[0.425,-0.884,0.113],[0.571,-0.795,-0.113],[0.571,-0.795,0.113],[0.425,-0.113,0.884],[0.425,0.113,0.884],[0.283,0.199,0.938],[0.283,-0.199,0.938],[0.571,-0.113,0.795],[0.571,0.113,0.795],[0.884,-0.113,0.425],[0.884,0.113,0.425],[0.795,0.113,0.571],[0.795,-0.113,0.571],[0.938,0.199,-0.283],[0.938,-0.199,-0.283],[0.976,0.199,0],[0.976,-0.199,0],[0.283,0.938,0.199],[0.283,0.938,-0.199],[0.425,0.884,0.113],[0.425,0.884,-0.113],[0.571,0.795,0.113],[0.571,0.795,-0.113],[0.938,0.199,0.283],[0.938,-0.199,0.283]];
const JN_F=[[0,1,2,3],[3,2,4,5],[6,7,8,9],[10,11,12,13],[14,15,1,0],[16,17,18,19],[20,21,17,16],[22,23,24,25],[26,27,23,22],[28,29,7,6],[30,31,29,28],[13,12,32,33],[33,32,34,35],[36,37,38,39],[40,41,37,36],[39,38,42,43],[19,18,31,30],[44,45,27,26],[5,4,46,47],[48,49,50,51],[52,53,49,48],[54,55,56,57],[47,46,58,59],[59,58,60,61],[62,63,64,65],[66,67,63,62],[68,69,70,71],[35,34,53,52],[57,56,72,73],[73,72,74,75],[76,77,41,40],[78,79,77,76],[80,81,79,78],[65,64,45,44],[75,74,82,83],[83,82,69,68]];
// A fixed three-quarter view, so both bands read as a cage rather than
// collapsing edge-on into a line.
// FS2 node (subspacenode.pof of the original FS2 data, read 13.12.2026): 44
// irregular faces on 72 points, centred and scaled to a unit sphere. Used by
// every mission that is not FS1 or Silent Threat (Silvio: M60 still showed
// the FS1 cage).
const JN2_V=[[-0.144,0.804,0.246],[-0.073,0.861,0.086],[0.076,0.861,0.086],[0.147,0.804,0.246],[0.002,0.712,0.437],[-0.08,0.396,0.736],[0.091,0.396,0.736],[0.006,0.56,0.606],[-0.154,0.205,0.812],[0.165,0.205,0.812],[-0.199,-0.0,0.838],[0.211,-0.0,0.838],[0.476,-0.0,0.612],[0.749,0.396,-0.418],[0.664,0.396,-0.566],[0.595,0.56,-0.428],[0.853,0.205,-0.392],[0.898,-0.0,-0.366],[0.836,-0.0,-0.023],[0.693,0.205,-0.668],[0.693,-0.0,-0.721],[0.365,-0.0,-0.838],[0.358,0.804,-0.118],[0.45,0.712,-0.339],[0.212,0.804,-0.37],[0.109,0.861,-0.229],[0.184,0.861,-0.1],[-0.18,0.861,-0.1],[-0.106,0.861,-0.229],[-0.154,-0.205,0.812],[0.165,-0.205,0.812],[-0.08,-0.396,0.736],[0.091,-0.396,0.736],[0.006,-0.56,0.606],[0.147,-0.804,0.246],[0.076,-0.861,0.086],[-0.073,-0.861,0.086],[-0.144,-0.804,0.246],[0.002,-0.712,0.437],[0.853,-0.205,-0.392],[0.693,-0.205,-0.668],[0.749,-0.396,-0.418],[0.664,-0.396,-0.566],[0.595,-0.56,-0.428],[0.212,-0.804,-0.37],[0.45,-0.712,-0.339],[0.358,-0.804,-0.118],[0.184,-0.861,-0.1],[0.109,-0.861,-0.229],[-0.18,-0.861,-0.1],[-0.106,-0.861,-0.229],[-0.465,-0.0,0.612],[-0.208,0.804,-0.37],[-0.354,0.804,-0.118],[-0.446,0.712,-0.339],[-0.664,0.396,-0.559],[-0.749,0.396,-0.412],[-0.595,0.56,-0.421],[-0.836,-0.0,-0.016],[-0.898,-0.0,-0.359],[-0.853,0.205,-0.386],[-0.365,-0.0,-0.831],[-0.693,-0.0,-0.714],[-0.693,0.205,-0.662],[-0.354,-0.804,-0.118],[-0.208,-0.804,-0.37],[-0.446,-0.712,-0.339],[-0.853,-0.205,-0.386],[-0.693,-0.205,-0.662],[-0.664,-0.396,-0.559],[-0.749,-0.396,-0.412],[-0.595,-0.56,-0.421]];
const JN2_F=[[0,1,2,3],[0,4,3],[5,6,7],[8,5,6,9],[10,8,9,11],[9,11,12],[13,14,15],[16,17,18],[14,13,16,19],[19,16,17,20],[19,20,21],[22,23,24],[25,26,22,24],[27,1,2,26,25,28],[29,10,11,30],[11,30,12],[31,29,30,32],[31,33,32],[34,35,36,37],[34,38,37],[17,39,18],[20,17,39,40],[40,39,41,42],[20,40,21],[41,43,42],[44,45,46],[47,48,44,46],[48,47,35,36,49,50],[51,10,8],[52,28,27,53],[52,54,53],[55,56,57],[58,59,60],[61,62,63],[56,55,63,60],[60,63,62,59],[51,29,10],[64,49,50,65],[64,66,65],[58,67,59],[61,68,62],[59,62,68,67],[67,68,69,70],[69,71,70]];
const JN_AX = 0.50, JN_AY = 0.60;
const JN_COL = '0,255,0';
// Diameter: one and a half times an Orion's drawn height (Silvio,
// 23.11.2026: "Mach ihn etwa anderthalb mal so hoch wie eine Orion").
function jnSize(){
  const w = (typeof hullWidth === 'function') ? hullWidth('deorionright', true) : 1677;
  const o = (typeof OUTLINES !== 'undefined' && OUTLINES && OUTLINES['deorionright'])
            ? OUTLINES['deorionright'] : null;
  const ratio = (o && o.ratio) ? o.ratio : 0.3558;
  return w*ratio*1.5;
}
// The cage stands in the world with a real depth, so the camera sees it
// the way it sees a ship's model: f3dPersp moves a point at depth z onto
// the same rays as the 3D hulls (59_field3d.js). Move the camera and the
// near band slides across the far one (Silvio, 23.11.2026: a flat picture
// that does not shift with the camera is a waste).
function jnPt(p, cx, cy, r){
  const ca=Math.cos(JN_AX), sa=Math.sin(JN_AX), cb=Math.cos(JN_AY), sb=Math.sin(JN_AY);
  const x=p[0], y=p[1], z=p[2];
  const x2 = x*cb - z*sb, z1 = x*sb + z*cb;      // yaw
  const y2 = y*ca - z1*sa, z2 = y*sa + z1*ca;    // pitch
  const wx = cx + x2*r, wy = cy + y2*r, wz = z2*r;
  const q = (typeof f3dPersp === 'function') ? f3dPersp(wx, wy, wz) : {x: wx, y: wy};
  return [q.x, q.y, z2];                          // z2: -1 far, +1 near
}
// Scenery: drawn under everything, never targeted, never hit.
function drawJumpNodes(){
  const NS = (typeof MISSION_NODES !== 'undefined') ? MISSION_NODES : null;
  if(!NS || !NS.length) return;
  const r = jnSize()*0.5;
  const _fs2 = (typeof currentEra !== 'undefined') && currentEra !== 'fs1' && currentEra !== 'str';
  const _V = _fs2 ? JN2_V : JN_V, _F = _fs2 ? JN2_F : JN_F;
  ctx.save();
  ctx.lineJoin='round'; ctx.lineCap='round';
  for(const n of NS){
    if(n.hidden) continue;   // STR rebuild (M37): a place to jump at, nothing to see
    const cx = n.x*FIELD_K, cy = n.y*FIELD_K;
    for(let pass=0; pass<2; pass++){
      // first pass a wide soft halo, then the crisp line on top
      ctx.lineWidth = pass ? Math.max(1, 1.05*FIELD_K*0.35) : Math.max(2, 5.5*FIELD_K*0.35);
      for(const f of _F){
        const P = [];
        let dsum = 0;
        for(let i=0;i<f.length;i++){ const q = jnPt(_V[f[i]], cx, cy, r); P.push(q); dsum += q[2]; }
        // The far side of the cage is dimmer than the near side, so depth
        // reads even when the camera stands still.
        const d = dsum/f.length;                       // -1 far .. +1 near
        const dim = 0.62 + 0.38*(d*0.5 + 0.5);
        ctx.strokeStyle = 'rgba('+JN_COL+','+((pass ? 0.80 : 0.09)*dim).toFixed(3)+')';
        ctx.beginPath();
        for(let i=0;i<P.length;i++){ if(i) ctx.lineTo(P[i][0], P[i][1]); else ctx.moveTo(P[i][0], P[i][1]); }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
function jnById(id){
  const NS = (typeof MISSION_NODES !== 'undefined') ? MISSION_NODES : null;
  if(!NS) return null;
  for(const n of NS) if(n.id === id) return n;
  return null;
}
// Is this place inside one of the mission's nodes? Ships jump in and out
// anywhere within the sphere, they need not meet its middle (Silvio,
// 23.11.2026).
// f narrows the sphere: the exit uses 0.55 so a ship is seen flying into
// the cage instead of winking out the instant she touches its rim.
function jnAt(x, y, id, f){
  const NS = (typeof MISSION_NODES !== 'undefined') ? MISSION_NODES : null;
  if(!NS || !NS.length) return null;
  const r = jnSize()*0.5*(f || 1);
  for(const n of NS){
    if(id && n.id !== id) continue;
    if(Math.hypot(x - n.x*FIELD_K, y - n.y*FIELD_K) <= r) return n;
  }
  return null;
}

// F247 (Silvio, 25.12.2026, M23): sparks along the bombardment beam and a
// firestorm where it strikes. Everything here is a pure function of spawnT:
// nothing is stored, so a pause holds it and a new mission starts clean.
function bmHash(n){ const s = Math.sin(n*127.1 + 11.7)*43758.5453; return s - Math.floor(s); }
function bmNoise(x, k){
  const i = Math.floor(x), f = x - i, u = f*f*(3 - 2*f);
  return bmHash(i + k*57.3)*(1-u) + bmHash(i + 1 + k*57.3)*u;
}
// A streak of light in six heats, painted once: hot head at the right end,
// the tail runs out to the left.
const BM_STREAK = [];
function bmStreak(heat){
  const k = Math.max(0, Math.min(5, Math.round(heat*5)));
  if(BM_STREAK[k]) return BM_STREAK[k];
  const h = k/5, g = Math.round(90 + 160*h), b = Math.round(20 + 190*Math.pow(h, 2.2));
  const c = stillCanvas(64, 16);
  const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 60, 0);
  gr.addColorStop(0, 'rgba(255,'+Math.round(g*0.5)+',10,0)'); gr.addColorStop(1, 'rgba(255,'+g+','+b+',1)');
  q.fillStyle = gr;
  q.beginPath(); q.moveTo(0, 8); q.lineTo(56, 2); q.arc(56, 8, 6, -Math.PI/2, Math.PI/2); q.lineTo(0, 8); q.fill();
  BM_STREAK[k] = c; return c;
}
// vx/vy: the way of the tail behind the head
function bmSpark(x, y, vx, vy, sz, heat, al){
  if(al < 0.03) return;
  if(al > 0.4) glowAt(x, y, sz*2.9, sz*2.9, '#ff7a22', al*0.30, 0.4);
  const l = Math.hypot(vx, vy) + sz;
  ctx.save();
  ctx.globalAlpha = Math.min(1, al);
  ctx.translate(x, y); ctx.rotate(Math.atan2(vy, vx));
  ctx.drawImage(cardPic(bmStreak(heat)), -l, -sz*0.65, l + sz*0.5, sz*1.3);
  ctx.restore();
}
// The shot comes in salvos (Silvio, 25.12.2026: "dass der Laser zwischen drin
// immer einige Sekunden ausgeht ... und der Staub sich fuer einen Moment legt
// bis der Laser wieder feuert"). All in steps of spawnT: 17 s of fire, 9 s of
// silence. Whatever the fire throws up is born while it burns and lives out
// its own life after. Gathering and dying down take 3 s each, as the beam of
// the Deneb III mod does it (+Warmup, +Warmdown), so the sounds fit.
const BM_CYC = 2600, BM_ON = 1700, BM_T0 = 330, BM_RUN = 40, BM_OUT = 300, BM_CHARGE = 300;
function bmPhase(t){ return (((t - BM_T0) % BM_CYC) + BM_CYC) % BM_CYC; }
// F251: every salvo has a spot of its own, and what it threw up lives on there
// while the next one already burns elsewhere. BM_ONLY: the salvo being drawn,
// -1 for the shot itself.
let BM_ONLY = -1;
function bmSalvo(t){ return Math.floor((t - BM_T0)/BM_CYC); }
function bmFired(t){ if(t < BM_T0 || (BM_ONLY >= 0 && bmSalvo(t) !== BM_ONLY)) return false; const p = bmPhase(t); return p > BM_RUN && p < BM_ON; }
function bmPower(t){ if(t < BM_T0) return 0; const p = bmPhase(t); return p < BM_ON ? 1 : Math.max(0, 1 - (p - BM_ON)/BM_OUT); }
// what the gun is doing, for its sounds: 'charge', 'fire', 'out' or ''
function bmStage(t){
  const p = bmPhase(t);
  if(t >= BM_T0 - BM_CHARGE && p >= BM_CYC - BM_CHARGE) return 'charge';
  if(t < BM_T0) return '';
  return p < BM_ON ? 'fire' : p < BM_ON + BM_OUT ? 'out' : '';
}
// how hot the ground is: up in a moment, cooling for seconds
function bmHeat(t){
  const p = t - BM_T0 - Math.max(0, BM_ONLY)*BM_CYC;
  if(p < BM_RUN) return 0;
  return p < BM_ON ? 1 - Math.exp(-(p - BM_RUN)/170) : (1 - Math.exp(-(BM_ON - BM_RUN)/170))*Math.exp(-(p - BM_ON)/330);
}
// Which spot salvo n strikes: rolled (Silvio, 28.12.2026), never the same
// twice running. Kept on the ship, so a new mission rolls anew.
function bmSite(e, n){
  const b = e.bombard, A = b.at || [[b.px||0, b.py||0]], q = e.bmSeq || (e.bmSeq = []);
  while(q.length <= n){
    let k = Math.floor(Math.random()*A.length)%A.length;
    if(q.length && A.length > 1 && k === q[q.length-1]) k = (k + 1 + Math.floor(Math.random()*(A.length-1)))%A.length;
    q.push(k);
  }
  const c = A[q[Math.max(0, n)]]; return {px: c[0], py: c[1], k: q[Math.max(0, n)]};
}
// The planet's own colours, read once from her picture: dust thrown up from
// her ground has her colour and stands in her light, or it looks laid over
// her. at(x, y): brightness 0..255 at a spot, in shares of her radius.
let BM_GROUND = null;
function bmGround(img, meta){
  if(BM_GROUND && BM_GROUND.img === img) return BM_GROUND;
  const N = 48, o = {img: img, hue: [150, 104, 70], lum: null, sheets: []};
  try{
    const c = document.createElement('canvas'); c.width = c.height = N;
    const q = c.getContext('2d'), iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const mr = (meta && meta.r > 0) ? meta.r : 0.5, cx = (meta && meta.cx != null) ? meta.cx : 0.5, cy = (meta && meta.cy != null) ? meta.cy : 0.5;
    q.drawImage(img, (cx - mr)*iw, cy*ih - mr*iw, 2*mr*iw, 2*mr*iw, 0, 0, N, N);
    const d = q.getImageData(0, 0, N, N).data, l = [];
    let R = 0, G = 0, B = 0;
    for(let i=0;i<N*N;i++){ const k = i*4, w = d[k+3]/255; R += d[k]*w; G += d[k+1]*w; B += d[k+2]*w; l.push((d[k]*0.3 + d[k+1]*0.59 + d[k+2]*0.11)*w); }
    const sum = R + G + B;
    if(sum > N*N*6){ o.hue = [R/sum, G/sum, B/sum].map(function(v){ return v*330; }); o.lum = l; }
  }catch(e){}                                       // a picture that may not be read: her usual brown
  o.at = function(x, y){
    if(!o.lum) return 70;
    let s = 0, n = 0;
    const ix = Math.round((x*0.5 + 0.5)*(N-1)), iy = Math.round((y*0.5 + 0.5)*(N-1));
    for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++){ const u = ix + a, v = iy + b; if(u < 0 || v < 0 || u >= N || v >= N) continue; s += o.lum[v*N + u]; n++; }
    return n ? s/n : 70;
  };
  BM_GROUND = o; return o;
}
// The smoke sheet in the planet's colour at one of six brightnesses, a third
// of its size: a cloud seen from orbit has no crisp edge.
const BM_LUMS = [14, 32, 54, 80, 112, 150];
function bmDust(o, l){
  if(o.sheets[l]) return o.sheets[l];
  const im = FX_IMG.smoke, c = stillCanvas(Math.round(im.width/3), Math.round(im.height/3));
  const q = c.getContext('2d'), h = o.hue, k = BM_LUMS[l]/(h[0]*0.3 + h[1]*0.59 + h[2]*0.11);
  q.imageSmoothingQuality = 'high';
  q.drawImage(im, 0, 0, c.width, c.height);
  q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.86;
  q.fillStyle = 'rgb('+h.map(function(v){ return Math.min(255, Math.round(v*k)); }).join()+')';
  q.fillRect(0, 0, c.width, c.height);
  o.sheets[l] = c; return c;
}
// The blast sheet without its white: from orbit it is glowing gas, no flash bulb.
let BM_FIRE = null;
function bmFire(){
  if(BM_FIRE) return BM_FIRE;
  const im = FX_IMG.exp05, c = stillCanvas(im.width, im.height);
  const q = c.getContext('2d'); q.drawImage(im, 0, 0);
  q.globalCompositeOperation = 'multiply'; q.fillStyle = 'rgb(255,158,84)'; q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0);   // multiply fills what was see-through
  BM_FIRE = c; return c;
}

// F251 (Silvio, 28.12.2026): several strikes on the coast of Vasuda Prime.
// Where the shot meets water there is no fire and no dust but steam, foam and
// spray. Her sea is read once out of her picture: bluish and not black, the
// clouds over it closed up. at(x, y): 0 land .. 1 sea, lit(x, y): how much
// daylight falls there, both in shares of her radius from her middle.
let BM_SEA = null;
function bmSea(img, meta){
  if(BM_SEA && BM_SEA.img === img) return BM_SEA;
  const N = 128, o = {img: img, any: false, cv: null, at: function(){ return 0; }, lit: function(){ return 1; }};
  try{
    const c = document.createElement('canvas'); c.width = c.height = N;
    const q = c.getContext('2d', {willReadFrequently: true}), iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const mr = (meta && meta.r > 0) ? meta.r : 0.5, cx = (meta && meta.cx != null) ? meta.cx : 0.5, cy = (meta && meta.cy != null) ? meta.cy : 0.5;
    q.imageSmoothingQuality = 'high';
    q.drawImage(img, (cx - mr)*iw, cy*ih - mr*iw, 2*mr*iw, 2*mr*iw, 0, 0, N, N);
    const d = q.getImageData(0, 0, N, N).data;
    let w = new Float32Array(N*N); const day = new Float32Array(N*N);
    for(let i=0;i<N*N;i++){
      const r = d[i*4], g = d[i*4+1], b = d[i*4+2];
      w[i] = b > r*1.02 && r + g + b > 45 ? 1 : 0; day[i] = r*0.3 + g*0.59 + b*0.11;
      if(w[i]) o.any = true;
    }
    const run = function(a, R, f, z){                // one pass across, one down
      for(let pass=0;pass<2;pass++){
        const e = new Float32Array(N*N);
        for(let y=0;y<N;y++) for(let x=0;x<N;x++){
          let v = z, n = 0;
          for(let k=-R;k<=R;k++){ const X = pass ? x : x + k, Y = pass ? y + k : y; if(X < 0 || Y < 0 || X >= N || Y >= N) continue; v = f(v, a[Y*N + X]); n++; }
          e[y*N + x] = f === add ? v/n : v;
        }
        a = e;
      }
      return a;
    };
    const add = function(a, b){ return a + b; };
    w = run(run(run(w, 4, Math.max, 0), 4, Math.min, 1), 1, add, 0);
    const li = run(run(day, 5, Math.max, 0), 6, add, 0);
    const sun = run(day, 2, add, 0);
    const get = function(a, x, y){
      const X = Math.max(0, Math.min(N-1.001, (x*0.5 + 0.5)*N - 0.5)), Y = Math.max(0, Math.min(N-1.001, (y*0.5 + 0.5)*N - 0.5)), i = X|0, j = Y|0, u = X - i, v = Y - j;
      return (a[j*N+i]*(1-u) + a[j*N+i+1]*u)*(1-v) + (a[(j+1)*N+i]*(1-u) + a[(j+1)*N+i+1]*u)*v;
    };
    o.sun = function(x, y){ return Math.max(0, Math.min(1, (get(sun, x, y) - 5)/80)); };
    if(o.any){
      o.at = function(x, y){ return get(w, x, y); };
      o.lit = function(x, y){ return Math.max(0.12, Math.min(1, get(li, x, y)/92)); };
      const im = q.createImageData(N, N);
      for(let i=0;i<N*N;i++){ im.data[i*4] = im.data[i*4+1] = im.data[i*4+2] = 255; im.data[i*4+3] = Math.round(w[i]*255); }
      q.putImageData(im, 0, 0);
      o.cv = stillCanvas(N, N); o.cv.getContext('2d').drawImage(c, 0, 0);
    }
  }catch(e){}                                       // a picture that may not be read: all land
  BM_SEA = o; return o;
}
// The smoke sheet as steam, at one of six brightnesses of daylight.
const BM_STEAMS = [];
function bmSteam(v){
  const l = Math.max(0, Math.min(5, Math.round(v*5)));
  if(BM_STEAMS[l]) return BM_STEAMS[l];
  const im = FX_IMG.smoke, c = stillCanvas(Math.round(im.width/2), Math.round(im.height/2)), k = (52 + 196*l/5)/255;
  const q = c.getContext('2d');
  q.imageSmoothingQuality = 'high';
  q.drawImage(im, 0, 0, c.width, c.height);
  q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.86;
  q.fillStyle = 'rgb('+[250, 246, 238].map(function(h){ return Math.round(h*k); }).join()+')';
  q.fillRect(0, 0, c.width, c.height);
  BM_STEAMS[l] = c; return c;
}
let BM_SPRAY = null;
function bmSpray(){
  if(BM_SPRAY) return BM_SPRAY;
  const c = stillCanvas(64, 16), q = c.getContext('2d'), g = q.createLinearGradient(0, 0, 60, 0);
  g.addColorStop(0, 'rgba(190,215,230,0)'); g.addColorStop(1, 'rgba(238,246,250,1)');
  q.fillStyle = g; q.beginPath(); q.moveTo(0, 8); q.lineTo(56, 3); q.arc(56, 8, 5, -Math.PI/2, Math.PI/2); q.lineTo(0, 8); q.fill();
  BM_SPRAY = c; return c;
}
// The two layers of bombardStrike: BM_HALF planet radii to every side.
const BM_HALF = 0.62, BM_LN = 192;
const BM_SCORCH = {}, BM_LAND = {};
const BM_LIGHTS = {};
function bmScorch(flat, img, meta, bx, by, th){
  const site = bx + '|' + by, had = BM_SCORCH[site];
  if(had && had.img === img) return had;
  const c = stillCanvas(BM_LN, BM_LN);
  const q = c.getContext('2d'), K = BM_LN/(2*BM_HALF), H = bmHash;
  for(let i=0;i<18;i++){
    const a = H(i+300)*6.283, d = 0.16*Math.sqrt(H(i+310)), r = (0.06 + 0.08*H(i+320))*K;
    q.save(); q.translate((Math.cos(a)*d*flat + BM_HALF)*K, (Math.sin(a)*d + BM_HALF)*K); q.scale(flat*0.82, 1);
    const g = q.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(14,3,0,0.394)'); g.addColorStop(1, 'rgba(14,3,0,0)');
    q.fillStyle = g; q.beginPath(); q.arc(0, 0, r, 0, Math.PI*2); q.fill(); q.restore();
  }
  const sea = bmSea(img, meta);
  if(sea.cv){                                        // water does not scorch
    q.globalCompositeOperation = 'destination-out'; q.globalAlpha = 0.9;
    q.translate(BM_LN/2, BM_LN/2); q.rotate(-th); q.translate(-bx*K, -by*K); q.drawImage(sea.cv, -K, -K, 2*K, 2*K);
  }
  c.img = img; BM_SCORCH[site] = c; return c;
}
// The light of the fire on the land around it: what a colour dodge would add
// to the planet's picture there, worked out once and then simply added.
// v637 (Nightblue Knightmare, 25.12.2026: 4 frames a second in M23): v635
// dodged the picture itself, twice a frame. Such a blend mode has to read
// back what is already drawn, and some machines stall on that.
// [0]: the fire's heat, [1]: what the burning beam adds to it.
const BM_LA = 0.42, BM_LB = 0.493;
function bmLand(flat, img, meta, bx, by, th){
  const site = bx + '|' + by;
  if(BM_LAND[site] && BM_LAND[site].img === img) return BM_LAND[site];
  const N = BM_LN, o = {img: img, flat: flat, cv: null};
  try{
    const mk = function(){ const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d', {willReadFrequently: true}); };
    const K = N/(2*BM_HALF), d = mk(), l = mk();
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const mr = (meta && meta.r > 0) ? meta.r : 0.5, cx = (meta && meta.cx != null) ? meta.cx : 0.5, cy = (meta && meta.cy != null) ? meta.cy : 0.5;
    d.translate(N/2, N/2); d.rotate(-th); d.translate(-bx*K, -by*K); d.scale(K/(mr*iw), K/(mr*iw));
    d.drawImage(img, -cx*iw, -cy*ih, iw, ih);
    d.setTransform(1, 0, 0, 1, 0, 0); d.drawImage(bmScorch(flat, img, meta, bx, by, th), 0, 0);
    const D = d.getImageData(0, 0, N, N).data;
    const lit = function(beam){
      l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.fillStyle = '#000'; l.fillRect(0, 0, N, N);
      l.globalCompositeOperation = 'lighter';
      const put = function(col, r, al){ const w = r*flat*0.82*K, h = r*K; l.globalAlpha = al; l.drawImage(bmLight(col), N/2 - w, N/2 - h, w*2, h*2); };
      if(beam) put('255,140,84', 0.46, BM_LB);
      put('255,104,52', 0.24, BM_LA);
      return l.getImageData(0, 0, N, N).data;
    };
    const A = lit(false), B = lit(true);
    o.cv = [0, 1].map(function(k){
      const g = mk(), im = g.createImageData(N, N), q = im.data;
      for(let i=0;i<q.length;i+=4){
        for(let c=0;c<3;c++){
          const v = D[i+c], a = Math.min(255 - v, v*A[i+c]/(256 - A[i+c])), b = Math.min(255 - v, v*B[i+c]/(256 - B[i+c]));
          q[i+c] = k ? b - a : a;
        }
        q[i+3] = 255;
      }
      g.putImageData(im, 0, 0);
      const out = stillCanvas(N, N);
      out.getContext('2d').drawImage(g.canvas, 0, 0);
      return out;
    });
  }catch(e){}                                       // a picture that may not be read: no light on the land
  BM_LAND[site] = o; return o;
}
function bmLight(col){
  if(BM_LIGHTS[col]) return BM_LIGHTS[col];
  const c = stillCanvas(64, 64);
  const q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba('+col+',1)'); g.addColorStop(0.35, 'rgba('+col+',0.42)'); g.addColorStop(1, 'rgba('+col+',0)');
  q.fillStyle = g; q.fillRect(0, 0, 64, 64);
  BM_LIGHTS[col] = c; return c;
}
// one cell of a sheet painted by either of the two above, d wide about 0/0
function bmCell(sheet, k, f, d){
  const m = FX_SHEET_META[k], C = sheet.width/m.cols, i = Math.max(0, Math.min(m.n - 1, f|0));
  ctx.drawImage(cardPic(sheet), (i % m.cols)*C, ((i/m.cols)|0)*C, C, C, -d/2, -d/2, d, d);
}
// Sparks ride down the beam; half of them stray off it and cool.
function bombardSparks(m, dx, dy, nx, ny, w0, w1, per){
  for(let i=0;i<(BM_EASE ? 65 : 130);i++){
    const T = 320 + 290*bmHash(i), q = spawnT/T + bmHash(i+900), li = Math.floor(q), u = q - li, s0 = i*31 + li*7.7;
    if(!bmFired((li - bmHash(i+900))*T)) continue;
    const stray = bmHash(s0) < 0.5, side = bmHash(s0+5) < 0.5 ? -1 : 1;
    const at = function(uu){
      const ss = per(uu), a = bmHash(s0+1)*6.283 + uu*(3 + 5*bmHash(s0+2));
      let r = (w0 + (w1-w0)*ss)*(1.5 + 1.5*bmHash(s0+3));
      if(stray) r += w0*7*Math.pow(uu, 1.5)*(0.35 + bmHash(s0+4))*(1 - 0.55*ss);
      const o = (stray ? side*(0.75 + 0.25*Math.sin(a)) : Math.sin(a))*r;
      return [m.x + dx*ss + nx*o, m.y + dy*ss + ny*o, Math.cos(a)];
    };
    const p = at(u), o = at(Math.max(0, u - 0.012));
    const near = stray ? 1 : 0.35 + 0.65*(0.5 + 0.5*p[2]);
    const al = Math.min(1, u*14)*(stray ? Math.pow(1-u, 1.4) : Math.min(1, (1-u)*5))*near*(0.7 + 0.3*bmHash(Math.floor(spawnT/3) + i));
    bmSpark(p[0], p[1], (p[0]-o[0])*2.4, (p[1]-o[1])*2.4, w0*(0.16 + 0.21*bmHash(s0+6))*(1 - 0.72*per(u)), stray ? 1 - 0.75*u : 0.95, al);
  }
}
// The strike: scorched ground, patches of molten rock, blasts, waves over
// the ground, dust and sparks - each on a clock of its own, never on the
// beam's (Silvio: "der pulsiert gleichmaessig mit dem Strahl was seltsam
// aussieht"). R: the planet's radius in world units; bx/by: the spot in
// shares of it. Lengths below are shares of R, so the fire keeps its size on
// the planet at every zoom.
function bombardStrike(tx, ty, bx, by, R, img, meta){
  const rr = Math.min(0.97, Math.hypot(bx, by)), flat = Math.sqrt(1 - rr*rr), th = Math.atan2(by, bx);
  const c = Math.cos(th), s = Math.sin(th), t = spawnT, H = bmHash, heat = bmHeat(t), pw = bmSalvo(t) === BM_ONLY ? bmPower(t)*(bmPhase(t) > BM_RUN ? 1 : 0) : 0;
  // a point a/q along the ground and h above it
  const P = function(a, q, h){ return [tx + R*(c*a*flat - s*q + bx*h), ty + R*(s*a*flat + c*q + by*h)]; };
  const fl = 0.62 + 0.28*bmNoise(t*0.11, 1) + 0.22*bmNoise(t*0.031, 2);
  ctx.save();
  // Scorched ground and firelight cover BM_HALF planet radii to every side of
  // the strike, painted once and laid over the planet in one stroke each.
  // Only plain painting and adding here: no mode that reads the picture below.
  const layer = function(cv, mode, al){
    if(!(al > 0.01)) return;
    ctx.globalCompositeOperation = mode; ctx.globalAlpha = Math.min(1, al);
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(th); ctx.drawImage(cardPic(cv), -BM_HALF*R, -BM_HALF*R, 2*BM_HALF*R, 2*BM_HALF*R); ctx.restore();
    ctx.globalAlpha = 1;                             // the glows below take it as their measure
  };
  const L = bmLand(flat, img, meta, bx, by, th).cv;
  if(L){                                             // the embers' red reaches past the lit land
    glowAt(tx, ty, R*0.30*flat, R*0.30, '#c02808', 0.30*heat, 0, th);
    layer(L[0], 'lighter', heat*(0.7 + 0.3*fl));
    layer(L[1], 'lighter', 0.44/BM_LB*pw*fl);
  }
  bombardLayers(tx, ty, bx, by, R, img, meta);
  ctx.globalCompositeOperation = 'lighter';
  const sea = bmSea(img, meta);
  // slow, like the wave: at this size nothing falls fast (Silvio, 25.12.2026)
  for(let i=0;i<55;i++){
    const T = 435 + 600*H(i+700), q = t/T + H(i+710), li = Math.floor(q), u = q - li, s0 = i*13.7 + li*2.9, born = (li - H(i+710))*T;
    // some moments throw out a lot, others hardly any
    if(!bmFired(born) || bmNoise(born*0.006, 5) < 0.62*H(s0+8)) continue;
    const a = H(s0)*6.283, v = 0.07 + 0.36*Math.pow(H(s0+1), 2), hh = (0.10 + 0.55*H(s0+2))*(0.4 + v*1.8);
    const at = function(z){ return P(Math.cos(a)*v*z, Math.sin(a)*v*z, hh*3.2*z*(1-z)); };
    const p = at(u), o = at(Math.max(0, u - 0.035));
    if(sea.any && sea.at(bx + (at(0.35)[0]-tx)/R, by + (at(0.35)[1]-ty)/R) > 0.5){
      const sx = (p[0]-o[0])*1.2, sy = (p[1]-o[1])*1.2, sz = R*(0.0022 + 0.004*H(s0+3)), l = Math.hypot(sx, sy) + sz;
      ctx.save(); ctx.globalAlpha = 0.75*Math.min(1, u*20)*Math.pow(1-u, 0.9); ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(sy, sx));
      ctx.drawImage(cardPic(bmSpray()), -l, -sz*0.6, l + sz*0.5, sz*1.2); ctx.restore();
      continue;
    }
    bmSpark(p[0], p[1], (p[0]-o[0])*1.5, (p[1]-o[1])*1.5, R*(0.003 + 0.006*H(s0+3)), 1 - 0.85*u, Math.min(1, u*20)*Math.pow(1-u, 0.6));
  }
  // the spot itself, white hot under the beam, then an ember
  const j = tx + R*0.006*(bmNoise(t*0.2, 7) - 0.5), k = R*0.070*(0.8 + 0.4*fl);
  glowAt(tx, ty, R*0.22*flat, R*0.22, '#ff5a1a', 0.36*fl*heat, 0.2, th);
  if(pw > 0){
    glowAt(j, ty, k*flat, k, '#ffa040', 0.72*fl*pw, 0.6, th);
    glowAt(j, ty, R*0.034, R*0.034, '#fff0d0', 0.95*pw, 0.9);
  }
  ctx.restore();
}

// v640 (Silvio, 25.12.2026: "selbst ich hab Lags" - 48 to 53 frames a second
// in Firefox while she fires): the strike was some 400 pictures a frame. It
// moves slowly, so it is painted on three small canvases of its own, and the
// frame lays those three down. A frame paints one of them afresh at most, the
// one that waited longest and at least BM_STEP steps - so a machine that is
// slow already is not asked for more. Only what is missing or far off (a new
// mission, another size) is painted at once.
// part 0: embers and waves, 1: dust, 2: the light on it and the blasts.
// The canvases cover BM_REACH planet radii to every side of the strike.
const BM_REACH = 0.72, BM_STEP = 8;
const BM_PART = [];
let BM_TURN = -1, BM_FLIP = 0;
function bombardLayers(tx, ty, bx, by, R, img, meta){
  const px = (BM_EASE ? 0.5 : 0.8)*2*BM_REACH*R*((typeof CAM !== 'undefined' && CAM.z) ? CAM.z : 1)*RES_X;
  const n = Math.max(128, Math.min(640, Math.ceil(px/64)*64)), key = n + '|' + bx + '|' + by + '|' + CACHE_GEN + '|' + fxReady();
  const set = (BM_ONLY & 1)*3;                       // this salvo's three, the last one's still fade beside them
  const paint = function(k){
    let c = BM_PART[k];
    if(!c || c.width !== n){ c = BM_PART[k] = cacheCanvas(n, n); c.q = c.getContext('2d'); c.q.imageSmoothingQuality = 'high'; }
    const main = ctx; ctx = c.q;
    try{
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, n, n);
      ctx.setTransform(n/(2*BM_REACH), 0, 0, n/(2*BM_REACH), n/2, n/2);
      bombardPart(k - set, 0, 0, bx, by, 1, img, meta, spawnT);
    } finally { ctx = main; }
    c.key = key; c.img = img; c.t = spawnT;
  };
  // what is over is neither painted nor laid down: the fire's light and the
  // blasts soon after the shot, the waves when they have run out
  const past = spawnT - BM_T0 - Math.max(0, BM_ONLY)*BM_CYC, end = [BM_RUN + 420 + 2450, 1e9, BM_ON + 1000];
  let old = -1;
  for(let k=set;k<set+3;k++){
    if(past > end[k - set]) continue;
    const c = BM_PART[k], age = c ? spawnT - c.t : 0;
    if(!c || c.key !== key || c.img !== img || age < 0 || age > 60) paint(k);
    else if(age >= (BM_EASE ? 2*BM_STEP : BM_STEP) && (old < 0 || c.t < BM_PART[old].t)) old = k;
  }
  if(old >= 0 && BM_TURN !== spawnT){ BM_TURN = spawnT; paint(old); }
  ctx.globalAlpha = 1;
  for(let k=0;k<3;k++){
    if(past > end[k] || !BM_PART[set + k]) continue;
    ctx.globalCompositeOperation = k === 1 ? 'source-over' : 'lighter';
    ctx.drawImage(BM_PART[set + k], tx - BM_REACH*R, ty - BM_REACH*R, 2*BM_REACH*R, 2*BM_REACH*R);
  }
}
// The sea under the strike: boiling water round the spot, and the wave runs on
// over it as rings of broken foam instead of fire.
function bombardFoam(tx, ty, bx, by, R, sea, t, P, wave, seaP, rim){
  const H = bmHash, heat = bmHeat(t), foam = cardPic(bmLight('214,230,238'));
  ctx.save();
  // the fire's ring ends at the shore; a last shimmer of it stays on the water
  ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 0.93;
  ctx.drawImage(sea.cv, tx - (bx + 1)*R, ty - (by + 1)*R, 2*R, 2*R);
  ctx.globalCompositeOperation = 'lighter';
  const dab = function(p, rot, l, w, al){
    if(al < 0.012) return;
    ctx.globalAlpha = Math.min(1, al);
    ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(rot); ctx.drawImage(foam, -l, -w, 2*l, 2*w); ctx.restore();
  };
  const n0 = Math.floor((t - BM_T0)/BM_CYC);
  for(let j=0;j<4;j++){
    const k = j & 1, cy = n0 - (j >> 1), W = wave(cy, k);
    if(!W) continue;
    // the crest and three lower swells behind it
    for(let b=0;b<4;b++){
      const d0 = W.d*(1 - 0.115*b) - 0.006*b;
      if(d0 < 0.02) continue;
      const N = Math.round(24 + d0*240), fade = Math.min(1, W.u*12)*Math.pow(1 - W.u, 1.1)*[1.0, 0.5, 0.32, 0.2][b];
      for(let i=0;i<N;i++){
        const a = (i + 0.7*H(i + b*50))/N*6.283, d = d0*(1 + 0.05*(bmNoise(a*4 + cy*9, b + k*3) - 0.5) + 0.012*(H(i*3 + b) - 0.5));
        const p = P(Math.cos(a)*d, Math.sin(a)*d, 0), s = seaP(p);
        if(s < 0.35) continue;
        const e = P(Math.cos(a+0.03)*d, Math.sin(a+0.03)*d, 0), rot = Math.atan2(e[1]-p[1], e[0]-p[0]);
        const br = Math.pow(bmNoise(a*13 + b*7 + t*0.0016, 11 + b), 1.3)*1.5;
        dab(p, rot, R*(0.022 + 0.020*H(i + 7)), R*(0.0062 + 0.005*H(i + 9))*(b ? 0.8 : 1.25), fade*br*Math.min(1, (s - 0.35)*3)*sea.lit((p[0]-tx)/R + bx, (p[1]-ty)/R + by)*rim(p, R*0.02));
      }
    }
  }
  // boiling
  if(heat > 0.03) for(let i=0;i<90;i++){
    const T = 90 + 120*H(i + 1300), q = t/T + H(i + 1310), li = Math.floor(q), u = q - li, s0 = i*7.7 + li*3.9;
    const a = H(s0)*6.283, d = 0.17*Math.pow(H(s0 + 1), 0.75), p = P(Math.cos(a)*d, Math.sin(a)*d, 0);
    if(seaP(p) < 0.5) continue;
    const r = R*(0.005 + 0.014*H(s0 + 2))*(0.5 + u);
    dab(p, a, r*1.3, r, 0.42*heat*Math.sin(u*Math.PI)*(1 - d/0.20));
  }
  ctx.restore();
}
// Steam: it wells up where water boils, stands dense and white over the spot,
// is lit from the day side, throws its shadow on the sea and is carried off
// slowly by the wind long after the shot has died. part 1: the clouds,
// 2: the fire's light in them (into lit).
function bombardSteam(part, tx, ty, bx, by, R, sea, t, heat, P, seaP, rim, lit){
  const H = bmHash, M = FX_SHEET_META.smoke, N = BM_EASE ? 60 : 100, all = [];
  for(let i=0;i<N;i++){
    const T = 780 + 620*H(i + 1500), q = t/T + H(i + 1510), li = Math.floor(q), u = q - li, s0 = i*19 + li*6.3;
    if(!bmFired((li - H(i + 1510))*T)) continue;
    // born over water: a few tries, else this one stays away
    let g0 = null, a = 0, d = 0;
    for(let k=0;k<3 && !g0;k++){ a = H(s0 + k*2.7)*6.283; d = 0.012 + 0.135*Math.pow(H(s0 + k*2.7 + 1), 1.25); const g = P(Math.cos(a)*d, Math.sin(a)*d, 0); if(seaP(g) > 0.5) g0 = g; }
    if(!g0) continue;
    const core = 1 - d/0.15, ease = 1 - Math.exp(-2.4*u);
    // out from the spot, up towards us and off with the wind
    const o = d*(1 + 0.55*ease) + 0.03*ease, h = (0.035 + 0.075*core)*ease, wx = 0.085*u*u + 0.02*u, wy = -0.045*u*u;
    const g = P(Math.cos(a)*o, Math.sin(a)*o, 0), p = P(Math.cos(a)*o, Math.sin(a)*o, h);
    p[0] += wx*R; p[1] += wy*R; g[0] += wx*R; g[1] += wy*R;
    const r = R*(0.025 + 0.093*Math.sqrt(u))*(0.75 + 0.5*H(s0 + 5));
    all.push({p: p, g: g, r: r, u: u, a: Math.min(1, u*9)*Math.pow(1 - u, 1.15)*rim(p, r), core: core, rot: H(s0 + 3)*6.283 + u*(H(s0 + 4) - 0.5)*0.8, f: (0.12 + 0.68*u)*(M.n - 1), h: h, s: H(s0 + 8)});
  }
  if(part === 2){
    if(heat > 0.05) for(const o of all) if(o.core > 0.25 && o.u < 0.6) lit.push([o.p[0], o.p[1], o.r*0.85, 0.42*o.core*heat*o.a*(1 - o.u/0.6)]);
    return;
  }
  // only the body of a cloud is blended from one picture of the sheet to the
  // next; its shadow and its bright side are too soft to show the step
  const put = function(sheet, x, y, o, d, al, one){
    const f0 = Math.floor(o.f);
    if(al < 0.015) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot);
    if(one){ ctx.globalAlpha = al; bmCell(sheet, 'smoke', Math.round(o.f), d); }
    else for(let e=0;e<2;e++){ const v = al*(e ? o.f - f0 : 1 - o.f + f0); if(v < 0.015) continue; ctx.globalAlpha = v; bmCell(sheet, 'smoke', f0 + e, d); }
    ctx.restore();
  };
  ctx.globalCompositeOperation = 'source-over';
  const dark = bmDust(bmGround(sea.img), 0);
  if(!BM_EASE) for(const o of all) put(dark, o.g[0] + R*(0.012 + o.h*0.45), o.g[1] + R*(0.010 + o.h*0.25), o, o.r*2.5, 0.26*o.a, true);
  all.sort(function(m, n){ return m.h - n.h; });      // the tops last
  for(const o of all){
    const L = sea.lit((o.p[0]-tx)/R + bx, (o.p[1]-ty)/R + by);
    put(bmSteam(L*(0.62 + 0.18*o.s)), o.p[0], o.p[1], o, o.r*2.4, 0.66*o.a);
    put(bmSteam(L*(0.86 + 0.14*o.s)), o.p[0] - o.r*0.24, o.p[1] - o.r*0.16, o, o.r*1.55, 0.50*o.a, true);   // the side towards the sun
  }
  ctx.globalAlpha = 1;
}
function bombardPart(part, tx, ty, bx, by, R, img, meta, t){
  const rr = Math.min(0.97, Math.hypot(bx, by)), flat = Math.sqrt(1 - rr*rr), th = Math.atan2(by, bx);
  const c = Math.cos(th), s = Math.sin(th), H = bmHash, heat = bmHeat(t);
  // a point a/q along the ground and h above it
  const P = function(a, q, h){ return [tx + R*(c*a*flat - s*q + bx*h), ty + R*(s*a*flat + c*q + by*h)]; };
  // draws lying on the ground at a/q (h above it): fn sees 0/0 as that spot
  const lie = function(p, rot, fn){ ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(th); ctx.scale(flat*0.82, 1); if(rot) ctx.rotate(rot); fn(); ctx.restore(); };
  const sea = bmSea(img, meta), seaP = function(p){ return sea.any ? sea.at((p[0]-tx)/R + bx, (p[1]-ty)/R + by) : 0; };
  const G = bmGround(img, meta), ok = fxReady() && FX_IMG.smoke && FX_IMG.smoke.width;
  const lumAt = function(p){ const l = G.at((p[0]-tx)/R + bx, (p[1]-ty)/R + by)*1.22 + 5; let k = 0; while(k < 5 && BM_LUMS[k+1] < l) k++; return k; };
  ctx.save();
  // What lies on the ground ends where the planet ends: dust thins out towards
  // the edge (rim: the share of a cloud r wide at p that is left), and only a
  // wave that reaches over it is cut (v639: such a cut is a new shape for the
  // card with every move of the camera).
  const rim = function(p, r){ return Math.max(0, Math.min(1, (R*0.99 - Math.hypot(p[0] - tx + bx*R, p[1] - ty + by*R))/r)); };
  ctx.globalCompositeOperation = 'lighter';
  if(part === 0) for(let i=0;i<44;i++){
    const a = H(i+40)*6.283, d = 0.19*Math.pow(H(i+50), 0.8), p = P(Math.cos(a)*d, Math.sin(a)*d, 0);
    // the rim cools first
    const hot = Math.pow(heat, 0.6 + 5*d), v = Math.pow(bmNoise(t*(0.006 + 0.014*H(i+60)) + i*9, i), 1.4)*hot, r = R*(0.014 + 0.036*H(i+70));
    if(v > 0.03 && seaP(p) < 0.5) glowAt(p[0], p[1], r*flat*0.82, r, d < 0.08 && hot > 0.6 ? '#ffa040' : '#ff4a12', v, 0.35, th);
  }
  if(ok && part < 2){
    // Two waves to a salvo, the second a few seconds behind the first
    // (Nightblue Knightmare). At this pace a frame of the sheet stands for
    // half a second, so the ring is not left to step: each frame is stretched
    // until its ring lies where the wave is now, and one fades into the next.
    const D0 = function(cy, k){                       // how far wave k of salvo cy has come, and how strong it is
      const age = t - BM_T0 - cy*BM_CYC - BM_RUN - k*420, u = age/2450;
      if(cy < 0 || cy !== BM_ONLY || u <= 0 || u >= 1) return null;
      const wf = u*46, wi = Math.min(45, Math.floor(wf)), rr2 = FX_SHEET_META.shock.rr;
      return {d: (k ? 0.98 : 1.14)*(0.92 + 0.16*H(cy + k*20))*0.5*(rr2[wi]*(1 - wf + wi) + rr2[wi+1]*(wf - wi)), u: u};
    };
    const S = FX_SHEET_META.shock, n0 = Math.floor((t - BM_T0)/BM_CYC);
    for(let j=0;j<4;j++){
      const k = j & 1, cy = n0 - (j >> 1), age = t - BM_T0 - cy*BM_CYC - BM_RUN - k*420, u = age/2450;
      if(cy < 0 || cy !== BM_ONLY || u <= 0 || u >= 1) continue;
      const wa = 0.72*Math.min(1, u*14)*Math.pow(1-u, 0.9)*(age > BM_ON - BM_RUN - k*420 ? Math.sqrt(heat) : 1), wf = u*46, wi = Math.min(45, Math.floor(wf)), e1 = wf - wi;   // after frame 46 the ring no longer grows
      const rad = S.rr[wi]*(1 - e1) + S.rr[wi+1]*e1, D = R*(k ? 0.98 : 1.14)*(0.92 + 0.16*H(cy + k*20));
      if(part === 0){
        ctx.save();
        if(rr + D*rad*0.5/R > 0.97){ ctx.beginPath(); ctx.arc(tx - bx*R, ty - by*R, R*0.99, 0, Math.PI*2); ctx.clip(); }
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(tx, ty); ctx.rotate(th); ctx.scale(flat, 1); ctx.rotate(H(cy*2 + k)*6);
        for(let e=0;e<2;e++){
          ctx.globalAlpha = wa*(e ? e1 : 1 - e1);
          fxFrame('shock', wi + e, 0, 0, D*rad/S.rr[wi+e], 0);
        }
        ctx.restore();
        continue;
      }
      // the dust it drives before it
      for(let i=0;i<30;i++){
        const a = (i + H(i + cy*7 + k*3))/30*6.283, d = D/R*0.5*rad*(0.9 + 0.16*H(i+90)), p = P(Math.cos(a)*d, Math.sin(a)*d, 0), r = R*(0.035 + 0.06*u)*(0.7 + 0.6*H(i+95));
        const al = seaP(p) > 0.5 ? 0 : 0.34*Math.min(1, u*9)*Math.pow(1-u, 1.3)*rim(p, r*1.3);
        if(al < 0.004) continue;
        const sh = bmDust(G, Math.min(5, lumAt(p) + 1));
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al;
        lie(p, H(i+97)*6.283 + u, function(){ bmCell(sh, 'smoke', 5 + 6*H(i+99), r*2.6); });
      }
    }
    ctx.globalAlpha = 1;
    if(part === 0 && sea.cv) bombardFoam(tx, ty, bx, by, R, sea, t, P, D0, seaP, rim);
  }
  if(ok && part > 0){
    // Dust rolls outwards along the ground, slows, thins and settles. First
    // its shadow, then the cloud in the light that falls on that ground.
    const M = FX_SHEET_META.smoke, lit = [];
    for(let i=0;i<46;i++){
      const T = 520 + 420*H(i+500), q = t/T + H(i+510), li = Math.floor(q), u = q - li, s0 = i*17 + li*5.1;
      if(!bmFired((li - H(i+510))*T)) continue;
      const a = H(s0)*6.283, d = 0.03 + (0.10 + 0.21*H(s0+1))*(1 - Math.exp(-2.6*u))/0.926, h = 0.055*Math.sin(Math.min(1, u*1.3)*Math.PI)*H(s0+2);
      const g = P(Math.cos(a)*d, Math.sin(a)*d, 0), p = P(Math.cos(a)*d, Math.sin(a)*d, h), r = R*(0.035 + 0.115*Math.sqrt(u))*(0.7 + 0.6*H(s0+5));
      const al = Math.min(1, u*6)*Math.pow(1-u, 1.4)*rim(p, r*1.2), rot = H(s0+3)*6.283 + u*(H(s0+4) - 0.5)*0.9, f = (0.2 + 0.7*u)*(M.n - 1), f0 = Math.floor(f);
      if(sea.any && seaP(P(Math.cos(a)*(0.04 + 0.10*H(s0+1)), Math.sin(a)*(0.04 + 0.10*H(s0+1)), 0)) > 0.5) continue;   // steam there
      const born = P(Math.cos(a)*(0.08 + 0.12*H(s0+1)), Math.sin(a)*(0.08 + 0.12*H(s0+1)), 0), lv = lumAt(born), sh = bmDust(G, Math.min(5, lv + (H(s0+6) < 0.5 ? 1 : 0))), dk = bmDust(G, 0);
      if(al < 0.02) continue;
      if(part === 2){                                  // lit from within near the fire
        const near = Math.max(0, 1 - d/0.17);
        if(near > 0 && heat > 0.05) lit.push([p[0], p[1], r*0.8, 0.34*near*heat*al]);
        continue;
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.30*al; lie([g[0] + R*0.018, g[1] + R*0.022], rot, function(){ bmCell(dk, 'smoke', f0, r*2.5); });
      lie(p, rot, function(){
        for(let e=0;e<2;e++){ const v = 0.72*al*(e ? f - f0 : 1 - f + f0); if(v < 0.02) continue; ctx.globalAlpha = v; bmCell(sh, 'smoke', f0 + e, r*2.4); }
      });
      ctx.globalAlpha = 1;
    }
    if(sea.any) bombardSteam(part, tx, ty, bx, by, R, sea, t, heat, P, seaP, rim, lit);
    if(part === 1){ ctx.restore(); return; }
    ctx.globalCompositeOperation = 'lighter';        // all at once: every change of the blend mode costs the card
    for(const l of lit) glowAt(l[0], l[1], l[2]*flat, l[2], '#ff5a18', l[3], 0.15, th);
    // Blasts: gas that wells up out of the ground. It lies flat, swells into a
    // low dome towards us and lights the land around it.
    const fire = bmFire(), E = FX_SHEET_META.exp05, blast = [];
    ctx.globalCompositeOperation = 'lighter';
    for(let i=0;i<13;i++){
      const T = 230 + 260*H(i+600), q = t/T + H(i+610), li = Math.floor(q), u = q - li, s0 = i*23 + li*3.3;
      if(!bmFired((li - H(i+610))*T) || H(s0+9) < 0.2) continue;
      const a = H(s0)*6.283, d = 0.025 + 0.15*Math.sqrt(H(s0+1)), z = R*(0.045 + 0.10*Math.pow(H(s0+2), 2))*(1.15 - 2*d);
      blast.push({u:u, a:a, d:d, z:z, rot:H(s0+3)*6.283});
      // its light on the land: as bright as the land there
      const pl = P(Math.cos(a)*d, Math.sin(a)*d, 0), lw = z*2.4;
      if(seaP(pl) > 0.5){ blast.pop(); continue; }
      ctx.globalAlpha = Math.min(1, 0.58*Math.min(1, u*12)*Math.pow(1-u, 1.8)*(0.55 + BM_LUMS[lumAt(pl)]/300));
      lie(pl, 0, function(){ ctx.drawImage(cardPic(bmLight('200,66,10')), -lw, -lw, lw*2, lw*2); });
    }
    for(const o of blast){
      const u = o.u, a = o.a, d = o.d, z = o.z, rot = o.rot;
      const f = 4 + u*(E.n - 6), f0 = Math.floor(f), al = Math.min(1, u*9)*Math.min(1, (1-u)*2.2);
      ctx.globalCompositeOperation = 'lighter';
      for(let y=0;y<3;y++){                          // three slices make the dome, the upper ones smaller
        const p = P(Math.cos(a)*d, Math.sin(a)*d, y*0.20*z/R*Math.sqrt(u)*1.6);
        lie(p, rot + y*0.5, function(){
          for(let e=0;e<2;e++){ const v = (y ? 0.30 : 0.55)*al*(e ? f - f0 : 1 - f + f0); if(v < 0.03) continue; ctx.globalAlpha = v; bmCell(fire, 'exp05', f0 + e, z*2.2*(1 - 0.24*y)*(0.7 + 0.4*Math.sqrt(u))); }
        });
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// v642: everything a salvo is drawn from (dust and fire in her colours, the
// light on the land, the column) used to be made in the first picture of the
// first salvo. It is made once in the mission's first picture instead, on a
// scrap canvas nobody sees, with the clock set to the middle of a salvo.
let BM_WARMED = null;
function bombardWarm(e){
  const t0 = spawnT, main = ctx, seq = e.bmSeq, c = document.createElement('canvas'); c.width = c.height = 256;
  const n = (e.bombard.at || [0]).length;
  // every spot once (F251): each has its own soot and its own light on the land
  try{ ctx = c.getContext('2d'); e.bmSeq = []; for(let i=0;i<n;i++) e.bmSeq.push(i); for(let i=n-1;i>=0;i--){ spawnT = BM_T0 + i*BM_CYC + 900; drawBombard(); } }
  catch(err){} finally { ctx = main; spawnT = t0; e.bmSeq = seq; }
  if(BM_VEIL) BM_VEIL.t = BM_VEIL.t2 = 1e9;           // what the warm-up painted is not this mission's
  if(BM_CITY) BM_CITY.key = '';
}
// Silvio, 28.12.2026: "Achte aber bitte drauf, dass es auch fuer schlechtere
// Grafikkarten managable bleibt". A machine that falls below some 40 frames a
// second for three seconds on end gets the strike in smaller pictures, painted
// half as often, and fewer sparks and clouds. It stays so until the mission
// ends, so nothing flips to and fro. Counted between two pictures; a single
// long gap (another window, a hitch) says nothing.
let BM_EASE = false, BM_SLOW = 0, BM_LAST = 0;
function bmWatch(now){
  const d = now - BM_LAST; BM_LAST = now;
  if(!(d > 0) || d > 250) return;
  BM_SLOW = Math.max(0, BM_SLOW + (d > 25 ? d : -2*d));
  if(BM_SLOW > 3000) BM_EASE = true;
}
// What the bombardment does to the planet as a whole (F251): soot where a spot
// has been struck, never before; smoke that stays in the air and thickens with
// every salvo; and the cities on her night side, which go dark one after the
// other. cx/cy: her middle, R her radius, in world units.
const BM_LIT = 6;                                    // salvos until the last city is out
let BM_VEIL = null, BM_CITY = null;
function bmTown(img, meta){
  if(BM_CITY && BM_CITY.img === img) return BM_CITY;
  const sea = bmSea(img, meta), H = bmHash, o = {img: img, dots: [], glow: [], cv: null, key: ''};
  if(sea.sun) for(let i=0, n=0;i<900 && n<50;i++){
    const x = H(i*3 + 5000)*2 - 1, y = H(i*3 + 5001)*2 - 1, rr = Math.hypot(x, y);
    if(rr > 0.95 || sea.sun(x, y) > 0.02) continue;
    // a city, its suburbs, and a road or two leading out of it
    n++;
    const th = Math.atan2(y, x), fl = Math.sqrt(1 - rr*rr), big = 0.22 + 0.78*Math.pow(H(i + 5200), 3), el = 0.45 + 0.5*H(i + 5250), tu = H(i + 5260)*3.14, off = H(i + 5300)*BM_LIT, m = Math.round(5 + 48*big);
    const put = function(a, q, sz, al){
      const X = x + Math.cos(th)*a*fl - Math.sin(th)*q, Y = y + Math.sin(th)*a*fl + Math.cos(th)*q;
      if(al > 0.2 && Math.hypot(X, Y) < 0.975 && sea.sun(X, Y) < 0.03) o.dots.push([X, Y, sz, al, off + 0.10*H(o.dots.length + 5400)]);
    };
    for(let k=0;k<m;k++){ const a = H(i*61 + k*2 + 6000)*6.283, d = (0.012 + 0.062*big)*Math.pow(H(i*61 + k*2 + 6001), 1.3), u = Math.cos(a)*d, w = Math.sin(a)*d*el; put(u*Math.cos(tu) - w*Math.sin(tu), u*Math.sin(tu) + w*Math.cos(tu), H(k*3 + i) < 0.12*big ? 0.0021 : 0.0008, 0.16 + 0.74*Math.pow(H(k*5 + i + 6500), 2.5)); }
    o.glow.push([x, y, 0.02 + 0.055*big, 0.10 + 0.12*big, off + 0.05]);
    for(let j=0;j<2;j++){ const a = H(i*7 + j + 7000)*6.283, l = 0.05 + 0.10*H(i*7 + j + 7100); for(let k=1;k<14;k++){ if(H(i*31 + j*17 + k + 7200) < 0.35) continue; const z = l*k/14, w = 0.012*Math.sin(k*0.7 + i); put(Math.cos(a)*z - Math.sin(a)*w, Math.sin(a)*z + Math.cos(a)*w, 0.0008, 0.34*(1 - k/18)); } }
  }
  // only the part of her that has cities is kept as a picture
  o.box = [1, 1, -1, -1];
  for(const g of o.glow){ const z = g[2] + 0.17; o.box = [Math.min(o.box[0], g[0] - z), Math.min(o.box[1], g[1] - z), Math.max(o.box[2], g[0] + z), Math.max(o.box[3], g[1] + z)]; }
  o.box = o.box.map(function(v){ return Math.max(-1, Math.min(1, v)); });
  BM_CITY = o; return o;
}
// The front of wave k (0 or 1) of salvo n: how far it has come over the ground
// after age steps, in shares of her radius. bombardPart draws it from the same
// numbers. It only ever grows, and stays where it ran out.
function bmFront(n, k, age){
  const u = Math.max(0, Math.min(1, age/2450)), wf = Math.min(46, u*46), wi = Math.min(45, Math.floor(wf)), rr = FX_SHEET_META.shock.rr;
  return u > 0 ? (k ? 0.98 : 1.14)*(0.92 + 0.16*bmHash(n + k*20))*0.5*(rr[wi]*(1 - wf + wi) + rr[wi+1]*(wf - wi)) : 0;
}
// a finished picture that was painted once more: the bitmap made of it is stale
function bmFresh(c){ if(c._pic && c._pic !== c && c._pic.close) c._pic.close(); c._pic = null; }
function bombardSky(e, cx, cy, R, img, meta, t){
  const now = bmSalvo(t), sea = bmSea(img, meta), hits = {};
  // how far each salvo so far has got, 0..1, and what each spot has taken
  let sum = 0;
  for(let n=0;n<=now;n++){
    const v = Math.max(0, Math.min(1, (t - BM_T0 - n*BM_CYC - BM_RUN)/(BM_ON - BM_RUN)));
    if(!v) continue;
    const s = bmSite(e, n), h = hits[s.k] || (hits[s.k] = {px: s.px, py: s.py, v: 0, n: 0});
    h.v += v; sum += v;
  }
  ctx.save(); ctx.globalCompositeOperation = 'source-over';
  if(sea.sun && sum > 0){
    const N = 112; let V = BM_VEIL;
    if(!V || V.img !== img){
      V = BM_VEIL = {img: img, t: -1e9, t2: -1e9, cv: stillCanvas(N, N), all: stillCanvas(320, 320), sun: new Float32Array(N*N), nz: new Float32Array(N*N)};
      for(let j=0;j<N;j++) for(let i=0;i<N;i++){
        const x = (i + 0.5)/N*2 - 1, y = (j + 0.5)/N*2 - 1, r = Math.hypot(x, y), z = Math.sqrt(Math.max(0, 1 - r*r));
        V.sun[j*N+i] = r < 1 ? sea.sun(x, y)*Math.min(1, (1 - r)*28) : 0;
        // streaks of smoke, drawn out along her turning
        const f = function(q, k){ const u = x/(0.35 + 0.65*z)*q, w = y*q*2.1 + 0.7*bmNoise(x*3 + 9, k + 40), a = Math.floor(w), b = w - a, c = b*b*(3 - 2*b); return bmNoise(u + 50, a + k)*(1 - c) + bmNoise(u + 50, a + 1 + k)*c; };
        V.nz[j*N+i] = 0.55*f(2.6, 100) + 0.30*f(6, 200) + 0.15*f(13, 300);
      }
    }
    if(t - V.t > 100 || t < V.t){                      // it thickens slowly: once a second is plenty
      V.t = t;
      const q = V.cv.getContext('2d'), im = q.createImageData(N, N), d = im.data, all = 0.52*(1 - Math.exp(-sum/4)), L = Object.keys(hits).map(function(k){ return hits[k]; });
      for(let j=0;j<N;j++) for(let i=0;i<N;i++){
        const k = j*N + i, sn = V.sun[k]; if(sn <= 0) continue;
        const x = (i + 0.5)/N*2 - 1, y = (j + 0.5)/N*2 - 1, g = V.nz[k];
        let near = 0;
        for(const h of L){ const s = 0.10 + 0.20*(1 - Math.exp(-h.v)), D = (x-h.px)*(x-h.px) + (y-h.py)*(y-h.py); near += 0.26*Math.min(1, h.v)*Math.exp(-D/(2*s*s)); }
        const a = Math.min(0.74, (all + near)*(0.35 + 1.35*g))*Math.min(1, sn*6), b = 0.35 + 0.65*sn;
        d[k*4] = 88*b*(0.7 + 0.6*g); d[k*4+1] = 43*b*(0.7 + 0.5*g); d[k*4+2] = 27*b*(0.7 + 0.4*g); d[k*4+3] = 255*a;
      }
      V.cv.getContext('2d').putImageData(im, 0, 0);
    }
    // smoke and soot as one picture, so a frame lays down one and not six
    if(t - V.t2 > 40 || t < V.t2){
      V.t2 = t;
      const q = V.all.getContext('2d'), M = V.all.width/2;
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, 2*M, 2*M); q.imageSmoothingQuality = 'high'; q.drawImage(V.cv, 0, 0, 2*M, 2*M);
      for(const k in hits){
        const h = hits[k], rr = Math.min(0.97, Math.hypot(h.px, h.py)), th = Math.atan2(h.py, h.px);
        q.globalAlpha = 1 - Math.exp(-2.6*h.v);        // the first salvo burns it in slowly
        q.save(); q.translate(M + h.px*M, M + h.py*M); q.rotate(th);
        q.drawImage(bmScorch(Math.sqrt(1 - rr*rr), img, meta, h.px, h.py, th), -BM_HALF*M, -BM_HALF*M, 2*BM_HALF*M, 2*BM_HALF*M);
        q.restore();
      }
      bmFresh(V.all);
    }
    ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'low';   // soft as it is
    ctx.drawImage(cardPic(V.all), cx - R, cy - R, 2*R, 2*R);
  }
  const C = bmTown(img, meta);
  if(C.dots.length){
    const n = Math.max(256, Math.min(768, Math.ceil(2*R*((typeof CAM !== 'undefined' && CAM.z) ? CAM.z : 1)*RES_X/64)*64));
    // a wave that rolls over a city puts it out (Silvio, 28.12.2026)
    const W = []; let front = 0;
    for(let j=0;j<=now;j++){
      const w = bmFront(j, 0, t - BM_T0 - j*BM_CYC - BM_RUN); if(!(w > 0)) continue;
      const a = bmSite(e, j), q2 = Math.min(0.97, Math.hypot(a.px, a.py)), g = Math.atan2(a.py, a.px);
      W.push([a.px, a.py, Math.cos(g), Math.sin(g), Math.sqrt(1 - q2*q2), w]); front += Math.round(w*240);
    }
    // how far the nearest front still has to go to a spot: below 0 it has passed
    const ahead = function(x, y){ let m = 9; for(const w of W){ const dx = x - w[0], dy = y - w[1]; m = Math.min(m, Math.hypot((dx*w[2] + dy*w[3])/w[4], dy*w[2] - dx*w[3]) - w[5]); } return m; };
    const step = Math.floor(sum*240), key = n + '|' + step + '|' + front;
    // Painted anew only while something goes out, and twice a second at
    // most: every new painting has to be handed to the graphics card.
    if(C.key !== key && (!C.cv || C.n !== n || t - C.t >= 48 || t < C.t)){
      const B = C.box, w = Math.ceil((B[2] - B[0])*n/2), h = Math.ceil((B[3] - B[1])*n/2);
      C.key = key; C.t = t;
      if(!C.cv || C.n !== n){ C.cv = stillCanvas(w, h); C.n = n; }
      const q = C.cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, w, h); q.fillStyle = '#ffc887';
      q.setTransform(1, 0, 0, 1, -(B[0]*0.5 + 0.5)*n, -(B[1]*0.5 + 0.5)*n);
      C.lit = 0;
      for(const g of C.glow){                        // the haze of light over a city
        const far = ahead(g[0], g[1]), left = Math.min(g[4] - sum, far*3); if(left <= 0) continue;
        const z = g[2]*n*0.5; q.globalAlpha = g[3]*Math.min(1, left*12); C.lit++;
        q.drawImage(bmLight('255,150,70'), (g[0]*0.5 + 0.5)*n - z, (g[1]*0.5 + 0.5)*n - z, z*2, z*2);
      }
      for(const d of C.dots){
        if(d[4] <= sum) continue;
        const left = Math.min(d[4] - sum, ahead(d[0], d[1])*4);   // until this one is out
        if(left <= 0) continue;
        const fl = left < 0.10 ? (bmHash(step + front + d[4]*91) < 0.5 ? 0.15 : 0.9) : 1, z = Math.max(1, d[2]*n);
        q.globalAlpha = d[3]*fl*Math.min(1, n/768); q.fillRect((d[0]*0.5 + 0.5)*n - z/2, (d[1]*0.5 + 0.5)*n - z/2, z, z); C.lit++;
      }
      bmFresh(C.cv);
    }
    if(C.lit){
      const B = C.box;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'low';
      ctx.drawImage(cardPic(C.cv), cx + B[0]*R, cy + B[1]*R, C.cv.width*2*R/n, C.cv.height*2*R/n);
    }
  }
  ctx.restore();
}
function drawBombard(){
  if(GS !== 'playing' || typeof enemies === 'undefined') return;
  for(const e of enemies){
    const b = e.bombard;
    if(!b || e.dead) continue;
    const sn = Math.max(0, bmSalvo(spawnT)), t = bombardTarget(bmSite(e, sn));
    if(!t) continue;
    if(BM_WARMED !== e && (typeof fxReady !== 'function' || fxReady())){ BM_WARMED = e; BM_EASE = false; BM_SLOW = 0; bombardWarm(e); }
    if(typeof performance !== 'undefined') bmWatch(performance.now());
    const img = IMGS[e.img];
    if(!img) continue;
    // F222: the hull is drawn from her model below the play plane, so the
    // root goes to that depth too (hullPt) - or it slides along the hull
    // with the camera.
    const m0 = mountPos(e, {dx: b.dx||0, dy: b.dy||0});
    const m = (typeof hullPt === 'function') ? hullPt(e, m0.x, m0.y, 0) : m0;
    // The planet keeps to the screen, the mount lives in the world - so
    // the aiming point is carried into world units before drawing.
    const gx = (typeof s2wX === 'function') ? s2wX(t.x) : t.x;
    const gy = (typeof s2wY === 'function') ? s2wY(t.y) : t.y;
    // a salvo: its head runs to the planet, at the end it thins out and is gone
    const ph = bmPhase(spawnT), pw = bmPower(spawnT), run = Math.min(1, ph/BM_RUN);
    const tx = gx, ty = gy;
    // A slow swell, so the shot is alive without flickering.
    const pu = 0.88 + 0.12*Math.sin(spawnT*0.055);
    const wf = (b.w || 0.028)*img.height*e.sc, w0 = wf*pu*Math.pow(pw, 0.7);
    const w1 = w0*0.13;
    const dx = tx-m.x, dy = ty-m.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy/len, ny = dx/len;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Even steps along the shot crowd together on the picture towards the
    // planet: the far end lies BOMB_FAR times as deep as the near one.
    const BOMB_FAR = 6;
    const per = function(u){ return u*(1+BOMB_FAR)/(1 + BOMB_FAR*u); };
    // the ground first, so the shot stands in front of its own dust
    const PR = t.r/((typeof CAM !== 'undefined' && CAM.z) ? CAM.z : 1), here = bmSite(e, sn), mx = gx - here.px*PR, my = gy - here.py*PR;
    bombardSky(e, mx, my, PR, t.img, t.meta, spawnT);
    BM_FLIP ^= 1;
    for(const j of BM_FLIP ? [sn - 1, sn] : [sn, sn - 1]){
      const age = spawnT - BM_T0 - j*BM_CYC;
      if(j < 0 || age <= BM_RUN || age > BM_ON + 1450) continue;   // nothing of it in the air
      const a = bmSite(e, j);
      BM_ONLY = j;
      try{ bombardStrike(mx + a.px*PR, my + a.py*PR, a.px, a.py, PR, t.img, t.meta); } finally { BM_ONLY = -1; }
    }
    // pu stays out of the sparks: they have their own unrest
    bombardSparks(m, gx-m.x, gy-m.y, nx, ny, wf, wf*0.13, per);
    // Before a salvo the muzzle gathers. The gun sits behind her hull, so the
    // glow grows until it stands out round her (Silvio, 25.12.2026: "ob man
    // den ueberhaupt hinter der Lucifer sieht"), and sparks are drawn in from
    // all around. It is gone the moment the shot breaks loose.
    const ch = bmStage(spawnT) === 'charge' ? (ph - (BM_CYC - BM_CHARGE))/BM_CHARGE : 0;
    const gl = ch > 0 ? ch : (pw > 0 && ph < 30) ? 1 - ph/30 : 0;
    if(gl > 0){
      const gr = wf*(12 + 22*gl)*(0.9 + 0.1*Math.sin(spawnT*0.31));
      glowAt(m.x, m.y, gr, gr, '#ff5a18', 0.95*gl, 0.75);
      glowAt(m.x, m.y, gr*0.62, gr*0.62, '#ff9a48', gl*gl, 0.85);
      glowAt(m.x, m.y, gr*0.42, gr*0.42, '#fff0d0', gl*gl, 0.9);
    }
    if(ch > 0){
      for(let i=0;i<150;i++){
        const q = spawnT/(60 + 50*bmHash(i+800)) + bmHash(i+810), li = Math.floor(q), v = 1 - (q - li), a = bmHash(i*7 + li*3.1)*6.283, d = wf*(6 + 30*bmHash(i*5 + li))*v;
        const cx = Math.cos(a), cy = Math.sin(a);
        bmSpark(m.x + cx*d, m.y + cy*d, -cx*wf*1.3, -cy*wf*1.3, wf*0.32, 0.9, ch*Math.min(1, (1-v)*4));
      }
    }
    if(!(pw > 0)){ ctx.restore(); continue; }
    if(run < 1){                                     // a ball of light rides on its head
      const hx = m.x + dx*run, hy = m.y + dy*run, hw = (w0 + (w1-w0)*run)*5;
      glowAt(hx, hy, hw, hw, '#ff8a30', 0.95, 0.7);
    }
    bombardBand(m.x, m.y, tx, ty, w0, run);
    // Plasma winds round the column. Its near side passes in front, bright;
    // its far side goes round behind and is dim. The windings draw closer
    // together and thinner with the distance.
    const wind = spawnT*0.0035, N = 130;
    // Short turned bars, not strokes: a bar is a shape every card draws itself.
    ctx.save();
    const T0 = ctx.getTransform();
    for(let h=0;h<3;h++){
      let px = null, py = 0;
      for(let i=0;i<=N;i++){
        const u = Math.pow(i/N, 1.6), s = per(u), a = (u*5.5 - wind*4)*Math.PI*2 + h*Math.PI*2/3;
        if(s > run) break;
        const wr = (w0 + (w1-w0)*s)*(2.05 + 0.30*Math.sin(u*31 + h*2 - wind*9)), off = Math.sin(a)*wr;
        const x = m.x + dx*s + nx*off, y = m.y + dy*s + ny*off;
        if(px != null){
          const near = 0.5 + 0.5*Math.cos(a);              // 1 towards the viewer
          const al = (0.06 + 0.62*near*near)*(1 - 0.7*s);
          if(al < 0.10){ px = x; py = y; continue; }      // behind the column: not to be made out
          const l = Math.hypot(x-px, y-py) || 1, c = (x-px)/l, n = (y-py)/l;
          const lw = Math.max(0.6, (w0 + (w1-w0)*s)*(0.14 + 0.36*near));
          ctx.globalAlpha = al;
          ctx.fillStyle = 'rgb(255,'+Math.round(110+110*near)+','+Math.round(40+110*near)+')';
          ctx.setTransform(T0.a*c + T0.c*n, T0.b*c + T0.d*n, T0.c*c - T0.a*n, T0.d*c - T0.b*n, T0.a*px + T0.c*py + T0.e, T0.b*px + T0.d*py + T0.f);
          ctx.fillRect(0, -lw/2, l, lw);
        }
        px = x; py = y;
      }
    }
    ctx.restore();
    // Silvio, 21.11.2026: "Es fehlt etwas, das optisch darauf hinweist,
    // dass er ein Strahl ist. Dezente Unregelmaessigkeiten im Strahl, die
    // vom Ursprung zum Planeten hin gehen und immer undeutlicher werden."
    // Knots of brighter plasma run from the muzzle towards the planet and
    // fade as they go. Their spacing and length differ, so the run never
    // reads as a rhythm.
    const KN = 7;
    for(let i=0;i<KN;i++){
      const u = ((spawnT*0.0030 + i/KN + (i%3)*0.031) % 1);
      const ln = 0.055 + 0.035*((i*5)%3);
      const u0 = per(Math.max(0, u - ln*0.5)), u1 = per(Math.min(1, u + ln*0.5));
      if(u1 <= u0) continue;
      const fade = Math.pow(1-u, 1.2)*0.42;
      if(fade < 0.01 || (u0+u1)/2 > run) continue;
      // an egg of light inside the column, not a block across it
      const kx = m.x + dx*(u0+u1)/2, ky = m.y + dy*(u0+u1)/2, kl = len*(u1-u0)*0.75, kw = (w0 + (w1-w0)*(u0+u1)/2)*0.95;
      ctx.save();
      ctx.translate(kx, ky); ctx.rotate(Math.atan2(dy, dx)); ctx.globalAlpha = fade;
      ctx.drawImage(cardPic(beamKnot()), -kl, -kw, kl*2, kw*2);
      ctx.restore();
    }
    ctx.restore();
  }
}

// ── PALETTE ───────────────────────────────────────────────────
const P={
  pShot:'#ffffaa',eS:'#ff3300',eSB:'#ff9900',
  eA:'#ffff22',eB:'#ff8800',eC:'#ff2200',
  ui:'#00ff88',uiDk:'#004422',bHP:'#dd44ff',cr:'#ff9900',
};

// ── STARS ─────────────────────────────────────────────────────
const STARS=Array.from({length:120},()=>({
  x:Math.random()*W,y:Math.random()*H,
  spd:0.3+Math.random()*1.2,sz:Math.random()<0.06?2:1,
  clr:['#ffffff','#aaaaff','#ffcccc'][Math.floor(Math.random()*3)],
}));
// v210 (Silvio): in a wave the stars have no drift of their own - they
// move only with the camera (drawStars). The title keeps the drift.
function tickStars(){if(GS==='playing')return;for(const s of STARS){s.x-=s.spd;if(s.x<0){s.x=W;s.y=Math.random()*H;}}}
// v208: the stars move with the camera too, the near ones more (parallax),
// so flying across the large world can be seen against them.
const STAR_PAR = 0.05;
function drawStars(){
  // v213: three painted layers (starLayers, 61_glow.js), behind the planets
  const L = (typeof starLayers === 'function') ? starLayers() : [];
  const play = (typeof CAM !== 'undefined' && GS==='playing');
  const cx = play ? CAM.x : 0, cy = play ? CAM.y : 0;
  for(const l of L){
    // v209/v210: the camera's way times CAM_BASE_Z; on the title they drift
    let ox = -cx*CAM_BASE_Z*l.par*STAR_PAR, oy = -cy*CAM_BASE_Z*l.par*STAR_PAR;
    if(!play) ox -= ((typeof fc !== 'undefined') ? fc : 0)*0.35*l.par;
    ox = ((ox % W) + W) % W; oy = ((oy % H) + H) % H;
    for(const dx of [ox - W, ox]) for(const dy of [oy - H, oy]) ctx.drawImage(cardPic(l.c), dx, dy, W, H);
  }
}

// ── PARTICLES ─────────────────────────────────────────────────
let PARTS=[];
function boom(x,y,n,big){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,spd=big?1.5+Math.random()*4:0.5+Math.random()*2.5;
    const lf=(big?45+Math.random()*55:20+Math.random()*30)|0;
    PARTS.push({x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,life:lf,ml:lf,
      sz:big?(3+Math.random()*5|0):(2+Math.random()*3|0),
      clr:[P.eA,P.eB,P.eC,'#ffffff'][Math.floor(Math.random()*4)]});
  }
}
// F104 (v297): the cap as a test switch (&pmax=N) - is it the number of
// particles that makes Brave stutter? 650 stays the default.
const PARTS_MAX = (typeof urlNum === 'function') ? Math.round(urlNum('pmax', 650, 20, 2000)) : 650;
function tickParts(){
  // v215: 650 (900 before) - in the lag log the long frames came with ~900
  // particles, the time spent outside the game's code (drawing them on the
  // graphics card, each a soft additive glow since v213)
  if(PARTS.length>PARTS_MAX)PARTS.splice(0,PARTS.length-PARTS_MAX);
  for(var i=PARTS.length-1;i>=0;i--){
    var p=PARTS[i];
    if(p.ml===0) p.ml=p.life;
    if(p.type==='mag'){
      p.x+=(p.tx-p.x)*0.28; p.y+=(p.ty-p.y)*0.28;
    } else if(p.type==='fb'||p.type==='ring'){
      // static
    } else if(p.type==='hspk'){
      // F190: a spark brakes - it reads as thrown off, not as a bullet
      p.x+=p.vx; p.y+=p.vy; p.vx*=p.dr; p.vy*=p.dr;
    } else if(p.free){
      // In space: nothing slows it, nothing pulls it, nothing lifts it.
      p.x+=p.vx; p.y+=p.vy;
    } else {
      p.x+=p.vx||0; p.y+=p.vy||0;
      if(p.vx)p.vx*=0.96; if(p.vy)p.vy*=0.96;
      if(p.type==='smoke') p.y-=0.2; // Smoke drifts upward slightly
    }
    if(--p.life<=0)PARTS.splice(i,1);
  }
  if(typeof fxDemoTick==='function') fxDemoTick();
}
const FB_MIN_PX = 5;      // v209: a fireball is never smaller on the screen
// F104 (v295, Silvio: cheaper hit effects without looking worse): the
// same pictures, drawn in two passes - first every additive glow with the
// blend mode set once, then the solid parts (fireballs, rings, debris
// cores, smoke). Switching the blend mode for every single particle made
// the graphics card wait (Brave: hitches of 100-250 ms with 300-600
// particles). The fireball's gradient is painted once per strength into a
// sprite instead of anew for every fireball and frame.
const FB_SPR = {}, FB_N = 128;
function fbSprite(a){
  const k = Math.round(a*10);
  if(FB_SPR[k]) return FB_SPR[k];
  if(typeof document === 'undefined') return null;
  const aa = k/10, c = stillCanvas(FB_N, FB_N);
  const g = c.getContext('2d'), r = FB_N/2, gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0,'rgba(255,255,255,1)');
  gr.addColorStop(0.25,'rgba(255,240,100,'+aa+')');
  gr.addColorStop(0.55,'rgba(255,100,0,'+aa*0.85+')');
  gr.addColorStop(0.8,'rgba(180,30,0,'+aa*0.5+')');
  gr.addColorStop(1,'rgba(60,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, 0, Math.PI*2); g.fill();
  return (FB_SPR[k] = c);
}
// F104 (v298): is a particle where the camera sees it?
function partSeen(p){
  const m = Math.max(p.maxR || 0, (p.type === 'smoke' ? (p.sz || 4)*3 : 0)) + 60/Math.max(0.05, CAM.z);
  return camSees(p.x, p.y, m);
}
function drawParts(){
  // F104 (v304): collected and drawn by the graphics card in one call
  // (65_fxgl.js); this 2D path stays for a browser without WebGL
  if(typeof fxbOn === 'function' && fxbOn()){
    try{ drawPartsGL(); return; }catch(eg){ FXB.ok = false; if(typeof perfNote === 'function') perfNote('collected effects off: ' + eg); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
  ctx.save();
  // v209: sparks, debris and trails at their v207 size on the screen
  // (fxG), a fireball at least FB_MIN_PX across; smoke clouds keep the
  // size of their blast
  var G=fxG(), FBm=FB_MIN_PX/CAM.z, pi, p, a;
  // pass 0: fireballs under everything else, as the sparks lay over them
  for(pi=0;pi<PARTS.length;pi++){
    p=PARTS[pi];
    if(p.type!=='fb') continue;
    if(!p.ml||p.ml===0) p.ml=p.life;
    if(!partSeen(p)) continue;
    a=p.ml>0?Math.max(0,Math.min(1,p.life/p.ml)):1;
      var prog=1-(p.life/p.ml);
      var r=Math.max(2, FBm*(0.4+0.6*prog), p.maxR*(0.4+0.6*prog));
      var fs=fbSprite(a);
      ctx.globalAlpha=1;
      if(fs) ctx.drawImage(cardPic(fs), p.x-r, p.y-r, r*2, r*2);
      else { ctx.globalAlpha=a; ctx.fillStyle='rgba(255,150,0,0.8)'; ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill(); }
      p.r=r;
  }
  // pass 1: the glows, additive
  ctx.globalCompositeOperation='lighter';
  for(pi=0;pi<PARTS.length;pi++){
    p=PARTS[pi];
    if(!p.ml||p.ml===0) p.ml=p.life;
    if(!partSeen(p)) continue;
    a=p.ml>0?Math.max(0,Math.min(1,p.life/p.ml)):1;
    if(p.type==='mag'){
      // v213: a soft glow (61_glow.js) instead of stacked circles
      glowAdd(p.x, p.y, (p.sz||1.5)*2.6*G, (p.sz||1.5)*2.6*G, p.clr||'#ffffff', a, 0.8);
    } else if(p.type==='deb'){
      var tp=1-(p.life/p.ml), sz=Math.max(0.8,p.sz*(1-tp*0.4))*G;
      // v213: a soft glow round a small hot core, no hard ring
      glowAdd(p.x, p.y, sz*2.2, sz*2.2, lerpRGB(255,220,100,200,80,0,tp*0.7), a*0.6, 0);
    } else if(p.type!=='fb' && p.type!=='ring' && p.type!=='smoke' && !p.free){
      // v213: one soft glow with a white-hot heart, no rings
      var sz2=(p.sz||2)*G;
      if(a > 0.04) glowAdd(p.x, p.y, sz2*1.6, sz2*1.6, p.clr||'#ffffff', a, 0.7);   // v215: smaller, none when faded
    }
  }
  ctx.globalCompositeOperation='source-over';
  drawPartsSolid(G, false);
  ctx.restore(); // stellt globalAlpha, lineWidth, etc. wieder her
}
// pass 2: the solid parts. gl: the debris cores are already drawn
// (drawPartsGL), only rings, damage parts and smoke are left
function drawPartsSolid(G, gl){
  var pi, p, a;
  for(pi=0;pi<PARTS.length;pi++){
    p=PARTS[pi];
    if(p.type==='fb' || (gl && p.type==='deb')) continue;   // fireballs: pass 0
    if(gl && p.type!=='ring' && p.type!=='smoke' && !p.free) continue;
    if(!partSeen(p)) continue;
    a=p.ml>0?Math.max(0,Math.min(1,p.life/p.ml)):1;
    // F247 (v649): sparks lie next to each other in the list by the dozen and
    // are all additive. Each one switched the way of drawing four times, and
    // every switch ends what the card can draw in one go.
    if(p.type!=='hspk') ctx.globalCompositeOperation='source-over';
    if(p.type==='ring'){
      var rp=Math.pow(1-(p.life/p.ml),0.5);
      var rr=p.r+(p.maxR-p.r)*rp;
      ctx.globalAlpha=Math.min(1,a*1.2);
      ctx.strokeStyle='rgba('+p.cr+','+p.cg+','+p.cb+','+Math.min(1,a*1.2)+')';
      ctx.lineWidth=Math.max(0.5,p.lw*(1.5-rp))*G;
      ctx.beginPath();
      if(p.sh){
        var rn=Math.max(24,Math.min(64,(rr/4)|0)), rt=rp;
        for(var ri=0;ri<=rn;ri++){
          var ra=ri/rn*Math.PI*2, rq=waveXY(p.sh,ra,rr*waveR(p.sh,ra,rt));
          if(ri===0) ctx.moveTo(p.x+rq[0],p.y+rq[1]);
          else ctx.lineTo(p.x+rq[0],p.y+rq[1]);
        }
        ctx.closePath();
      } else ctx.arc(p.x,p.y,rr,0,Math.PI*2);
      ctx.stroke();
    } else if(p.type==='deb'){
      var tq=1-(p.life/p.ml), sq=Math.max(0.8,p.sz*(1-tq*0.4))*G;
      ctx.globalAlpha=a;
      ctx.fillStyle=lerpRGB(p.sr,p.sg,p.sb,p.er,p.eg,p.eb,tq);
      ctx.beginPath();ctx.arc(p.x,p.y,sq*0.55,0,Math.PI*2);ctx.fill();
    } else if(p.free){
      dmgDrawPart(p, a);
    } else if(p.type==='smoke'){
      var tp2=1-(p.life/p.ml);
      var v=p.v||50;
      // v216: an FS smoke cloud (ParticleSmoke01, 63_fxanim.js)
      if(typeof drawFxSmoke==='function' && drawFxSmoke(p, a, p.sz*(1+tp2*1.5))){ ctx.globalCompositeOperation='source-over'; continue; }
      ctx.globalAlpha=a*0.3;
      ctx.fillStyle='rgb('+v+','+v+','+v+')';
      var sr2=p.sz*(1+tp2*1.5);         // a cloud: as large as its blast
      ctx.beginPath();ctx.arc(p.x,p.y,sr2,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.globalCompositeOperation='source-over';
}
// F104 (v304): the same three passes as drawParts(), but fireballs, glows
// and debris cores are collected (fxbPut, 65_fxgl.js) and drawn in one
// call. Sizes, colours and strengths are those of the 2D path, line by
// line. Rings, damage parts and smoke follow in 2D, as before.
function drawPartsGL(){
  var G=fxG(), FBm=FB_MIN_PX/CAM.z, pi, p, a, n=PARTS.length, rest=0, DK=32/FXB_DISC_R;
  fxbBegin();
  for(pi=0;pi<n;pi++){
    p=PARTS[pi];
    if(!p.ml||p.ml===0) p.ml=p.life;
    if(p.type!=='fb') continue;
    if(!partSeen(p)) continue;
    a=p.ml>0?Math.max(0,Math.min(1,p.life/p.ml)):1;
    var prog=1-(p.life/p.ml);
    var r=Math.max(2, FBm*(0.4+0.6*prog), p.maxR*(0.4+0.6*prog));
    fxbPut(fbSprite(a), p.x, p.y, r, r, 0, 1, false);
    p.r=r;
  }
  for(pi=0;pi<n;pi++){
    p=PARTS[pi];
    if(!partSeen(p)) continue;
    if(p.type!=='fb' && p.type!=='deb' && (p.type==='ring' || p.type==='smoke' || p.free)) rest++;
    a=p.ml>0?Math.max(0,Math.min(1,p.life/p.ml)):1;
    if(p.type==='mag'){
      fxbGlow(p.x, p.y, (p.sz||1.5)*2.6*G, (p.sz||1.5)*2.6*G, p.clr||'#ffffff', a, 0.8);
    } else if(p.type==='deb'){
      var tp=1-(p.life/p.ml), sz=Math.max(0.8,p.sz*(1-tp*0.4))*G;
      fxbGlow(p.x, p.y, sz*2.2, sz*2.2, lerpRGB(255,220,100,200,80,0,tp*0.7), a*0.6, 0);
    } else if(p.type==='ring' || p.type==='smoke' || p.free){
      // 2D, below
    } else if(p.type!=='fb'){
      var sz2=(p.sz||2)*G;
      if(a > 0.04) fxbGlow(p.x, p.y, sz2*1.6, sz2*1.6, p.clr||'#ffffff', a, 0.7);
    }
  }
  for(pi=0;pi<n;pi++){
    p=PARTS[pi];
    if(p.type!=='deb' || !partSeen(p)) continue;
    a=p.ml>0?Math.max(0,Math.min(1,p.life/p.ml)):1;
    var tq=1-(p.life/p.ml), sq=Math.max(0.8,p.sz*(1-tq*0.4))*G*0.55*DK;
    fxbPut(FXB.disc, p.x, p.y, sq, sq, 0, a, false,
           Math.round(p.sr+(p.er-p.sr)*tq)/255, Math.round(p.sg+(p.eg-p.sg)*tq)/255, Math.round(p.sb+(p.eb-p.sb)*tq)/255);
  }
  fxbFlush();
  if(rest){
    ctx.save();
    drawPartsSolid(G, true);
    ctx.restore();
  }
}

let GS='title';
let paused=false;
// The pause flag has one owner. Panels and the pause button each state
// their own wish below and syncPause() derives the result. Assigning
// paused from several places is what let a panel sit on screen while the
// game kept running: whichever writer ran last won.
let userPaused=false;   // the pause button and the P key
// Every panel that covers the field, by name. A panel adds itself here and
// nowhere else.
//
// This used to be one line that named the panels one by one, and a new
// panel had to be written into it by hand. The rearm panel was not, so it
// opened over a game that carried on running underneath it. Asking whether
// ANY of them is open cannot be forgotten in the same way.
// F148: the briefing counts as a panel, so the game is stopped while it
// stands and the mission clock does not run.
let briefOpen = false;
function panelOpen(){
  return !!(shipMenu || callMenu || rearmMenu || settingsOpen || briefOpen);
}
// After a panel closes the game stays stopped until one more tap. However
// the panel was left - a choice made, ESC, a tap outside - the return to
// the fight is the player's to time, not the panel's.
let resumeHold = false;
function syncPause(){
  paused = !!(panelOpen() || resumeHold || userPaused);
}
// Called by every panel as it closes.
function holdResume(){
  if(GS==='playing') resumeHold = true;
  syncPause();
}
// Any tap or key lifts it, and that input does nothing else.
function clearResumeHold(){
  if(!resumeHold) return false;
  resumeHold = false;
  syncPause();
  if(GS==='playing'){ mouseHold(); }
  syncCursor();
  return true;
}

const K={};
const MOUSE={x:400,y:250,down:false,sx:400,sy:250,scr:false};
// F234 (Silvio, 23.12.2026): no lives any more. A death costs points, and a
// player who cannot pay for it is out: the mission starts over with the
// points he had as it began. Nobody starts with any.
const DEATH_COST = 1000;
let score=0,scoreTop=0,wave=0,fc=0;   // scoreTop: the most points of this run, what the FS2 weapon unlocks go by
// the star drift carries on from where the loading page left it
if(FS3_SKY && typeof FS3_SKY.fc === 'number') fc = FS3_SKY.fc;
// Elapsed time of the current run, in logic steps. Only counts while the
// game is actually running, so a long look at the call menu is not a way
// to a better time once there is a ranking.
let runTime=0;
function fmtTime(t){
  const s=Math.floor(t/TICK_HZ);
  const h=Math.floor(s/3600), m=Math.floor(s/60)%60, sec=s%60;
  const p=function(v){ return (v<10?'0':'')+v; };
  return h ? (h+':'+p(m)+':'+p(sec)) : (p(m)+':'+p(sec));
}
let currentFaction='ntf';
let shipUnlocked=1;     // how many PLAYER_SHIPS entries this run has unlocked
let shipSwapWave=-1;    // wave in which the free switch was spent
let shipMenu=false;     // is the ship menu open?
let gameOverAt=0;       // guards against restarting with the tap that died
let player={x:80,y:250,ang:0,head:0,aimAng:0,flip:false,vx:0,vy:0,
    hp:100,maxHp:100,sh:100,maxSh:100,
    shRecharge:0.22,shDelay:0,shHit:0,fT:0,fR:28,spd:3.2*TEMPO_K,
    ship:'fiherc',secAmmo:0,secMax:0,secType:'missile',
    pri:'prometheus',sec:'mx64'};
let pBullets=[],eBullets=[],enemies=[];
let spawnQ=[],spawnT=0,waveOver=false,waveCd=0;

// Capital ship arrival offsets, in steps after the wave starts. They keep
// their own rhythm regardless of what the small craft are doing.
const CAP_FIRST = 260;
// A boss needs a run up. Arriving with the first wing would rob the
// wave of any build, and the escort would be irrelevant.
const CAP_FIRST_BOSS = 900;
const CAP_GAP = {cr:520, co:640, de:760, boss:520};
const WING_FIRST = 90;      // first wing arrives promptly, the wave has to start

// Builds the queue from a wave spec. Fighter and bomber wings alternate on
// the wave's own interval, so a swarm really is dense and a patrol really
// is sparse, instead of both inheriting a span from the capital schedule.
function buildWave(spec){
  const q=[];
  let ct=(spec.caps[0]&&spec.caps[0].indexOf('boss')===0)?CAP_FIRST_BOSS:CAP_FIRST;
  for(let i=0;i<spec.caps.length;i++){
    const type=spec.caps[i];
    const kind=type.split('_')[0];
    const entry={time:ct, type:type};
    // Only the first capital of a Runner wave carries the deadline.
    if(spec.flee && i===0){ entry.flee=spec.flee; fleeTotal++; }
    q.push(entry);
    ct += CAP_GAP[kind] || 560;
  }

  // Wings, alternating fighters and bombers so a wave with both does not
  // deliver all its fighters first and all its bombers afterwards.
  const order=[];
  let fi=spec.fi, bo=spec.bo;
  while(fi>0 || bo>0){
    if(fi>0){ order.push(spec.fiType); fi--; }
    if(bo>0){ order.push(spec.boType); bo--; }
  }
  let wt=WING_FIRST;
  for(const type of order){
    const pool=poolFor(type)||[];
    const spr=pool.length ? pool[(Math.random()*pool.length)|0] : null;
    const wid=++wingSeq;
    const size=WING_MIN+((Math.random()*(WING_MAX-WING_MIN+1))|0);
    const half=(size-1)*WING_SPACING*0.5;
    const lo=HUD_H+26+half, hi=H-26-half;
    const mid=(lo>=hi)?(HUD_H+H)/2:lo+Math.random()*(hi-lo);
    for(let k=0;k<size;k++){
      q.push({time: wt + k*WING_STAGGER, type: type, spr: spr, wing: wid,
              y: mid - half + k*WING_SPACING});
    }
    wt += spec.pause;
  }

  // Asteroids are scenery and keep arriving singly across the whole wave.
  const astSpan=Math.max(wt, ct);
  for(let i=0;i<spec.ast;i++){
    q.push({time: Math.max(30, Math.round(60 + astSpan*(i/Math.max(1,spec.ast))
                                        + (Math.random()-0.5)*120)), type:'ast'});
  }
  return q.sort(function(a,b){ return a.time-b.time; });
}

// ── PERMANENT DAMAGE ON CAPITAL SHIPS (v180, reworked v182) ────
// What a capital ship has taken stays on her, in layers, none of them a
// hole to the stars (Silvio, v181: "huge shapeless holes, slapped on"):
//   scoring     small streaks of carbon where hits land, a little in from
//               the edge they struck, building up;
//   lights      window zones flicker and go dark as the hull goes down;
//   gashes      from 70 % down, several narrow tears along the plating,
//               each small: dark inside, frames showing across it, cracks
//               running off its ends, the lit edge catching the light. A
//               fresh one glows white-orange and cools to a few embers;
//   fire        glows inside the tears, more of it the lower the hull;
//   venting     now and then a tear spits a jet of burning gas; some bleed
//               air as white vapour; smoke and sparks come out of them.
//               All of it flies free in space: it leaves with the ship's
//               own velocity plus the push of the gas and then goes
//               straight on - no drag, no gravity, nothing rising. A ship
//               that turns or changes speed leaves it behind (Silvio, v182);
//   blasts      below 50 % small secondary explosions go off on the hull,
//               more often as she weakens;
//   arcs        below 30 % blue-white discharges jump across the tears;
//   craters     where a subsystem was destroyed: a charred pit, burning;
//   engines     a tear near a nozzle makes it sputter, a damaged engines
//               subsystem makes every flame unsteady, a destroyed one puts
//               them out to a faint afterglow.
// All of it is looks only. Hits are still tested against the undamaged
// shape, and tears keep their distance from subsystems.
// The lasting part is drawn once into a canvas per ship, at the screen's
// resolution, and redrawn only when it changes. The glow on the hull (hot
// edges, embers, fire in the tears, arcs) goes into a second, small canvas,
// refreshed every third frame and cut to the hull. Flame jets, vapour,
// smoke and sparks are free particles in space (dmgEmit).
const DMG_SCORCH_STEP = 0.03;     // share of the hull per new scoring mark
const DMG_GROW = 30;              // steps a mark or a tear takes to open
const DMG_LIGHTS_FROM = 0.80;     // windows start going dark below this
const DMG_GASH_FROM = 0.72, DMG_GASH_TO = 0.15;
const DMG_BLAST_BELOW = 0.50;     // secondary explosions below this
const DMG_ARCS_BELOW = 0.30;
const DMG_NEAR_ENGINE = 0.5;      // tear within this share of the half length
const DMG_K_MAX = 3;
const DMG_MARK_MAX = 6;           // largest scoring mark, game units
const DMG_GASH_MAX = 34;          // longest tear, game units: big hulls get more, not bigger              // finest damage picture, pixels per unit
const DMG_INFO = {};              // per sprite: solid grid, light zones, dark copy
function dmgEligible(e){
  if(!e || e.dead || !IMGS[e.img]) return false;
  return e.type==='cruiser' || e.type==='corvette' || e.type==='destroyer' ||
         e.type==='boss' || e.type==='station' || e.type==='ally' || !!e.platform ||
         (e.side==='ally' && !e.small && e.type!=='freighter' && e.type!=='transport');
}
function dmgSeed(n){ const x = Math.sin(n*12.9898)*43758.5453; return x - Math.floor(x); }
// One look at the sprite: where it is solid, where its lights are.
function dmgInfo(key){
  if(DMG_INFO[key] !== undefined) return DMG_INFO[key];
  const img = IMGS[key];
  try{
    const W = img.width, H = img.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', {willReadFrequently:true});
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, W, H), p = d.data;
    const GX = 48, GY = Math.max(8, Math.round(48*H/W));
    const solid = new Float32Array(GX*GY);
    const cnt = new Float32Array(GX*GY);
    // lights: bright, coloured pixels. Their dark copy is what a dead zone shows.
    const dark = g.createImageData(W, H), q = dark.data;
    const ZX = 10, ZY = Math.max(3, Math.round(10*H/W));
    const zl = new Int32Array(ZX*ZY);
    for(let y=0;y<H;y++) for(let x=0;x<W;x++){
      const i = (y*W+x)*4, a = p[i+3];
      const gi = Math.min(GY-1, (y*GY/H)|0)*GX + Math.min(GX-1, (x*GX/W)|0);
      cnt[gi]++; if(a > 150) solid[gi]++;
      const mx = Math.max(p[i],p[i+1],p[i+2]), mn = Math.min(p[i],p[i+1],p[i+2]);
      if(a > 150 && mx > 170 && mx-mn > 40){
        const lum = (p[i]+p[i+1]+p[i+2])/3;
        q[i]=lum*0.32; q[i+1]=lum*0.30; q[i+2]=lum*0.30; q[i+3]=a;
        zl[Math.min(ZY-1,(y*ZY/H)|0)*ZX + Math.min(ZX-1,(x*ZX/W)|0)]++;
      }
    }
    for(let i=0;i<solid.length;i++) solid[i] = cnt[i] ? solid[i]/cnt[i] : 0;
    // F191 (Silvio 11.12.2026: "wo ist eigentlich die Schadenszeichnung bei
    // Schiffen abgeblieben?"): since the 2D sprites went (F103) her picture
    // here is an empty canvas, nothing was solid and no mark or tear could
    // be placed. Her outline now comes from the hit map of her model
    // (MASKS3D, as onHull reads it; ky: the map's height in sprite heights).
    const m3 = (typeof MASKS3D !== 'undefined') ? MASKS3D[key] : null;
    if(m3 && m3.bits){
      const ky = m3.ky || 1;
      for(let gy=0;gy<GY;gy++) for(let gx=0;gx<GX;gx++){
        let on = 0, n = 0;
        for(let sy=0;sy<3;sy++) for(let sx=0;sx<3;sx++){
          const lx = (gx + (sx+0.5)/3)/GX, ly = ((gy + (sy+0.5)/3)/GY - 0.5)/ky + 0.5;
          n++;
          if(ly < 0 || ly >= 1) continue;
          if(m3.bits[((ly*m3.h)|0)*m3.w + ((lx*m3.w)|0)] === 1) on++;
        }
        solid[gy*GX+gx] = Math.max(solid[gy*GX+gx], on/n);
      }
    }
    const dc = document.createElement('canvas'); dc.width = W; dc.height = H;
    dc.getContext('2d').putImageData(dark, 0, 0);
    const zones = [];
    for(let i=0;i<zl.length;i++) if(zl[i] > 3)
      zones.push({sx:(i%ZX)*W/ZX, sy:((i/ZX)|0)*H/ZY, sw:W/ZX, sh:H/ZY, r:dmgSeed(i+W)});
    zones.sort(function(a,b){ return a.r-b.r; });
    const res = {GX:GX, GY:GY, solid:solid, dark:dc, zones:zones};
    // her model's hit map not built yet: ask again later instead of keeping
    // an outline with nothing in it
    if(!m3 && !solid.some(function(x){ return x >= 0.7; })) return res;
    DMG_INFO[key] = res;
  }catch(err){ DMG_INFO[key] = null; }
  return DMG_INFO[key];
}
// Solid at a point given in fractions of the half extents (-1..1)?
function dmgSolid(inf, u, v, grow){
  const gx = Math.round((u*0.5+0.5)*inf.GX - 0.5), gy = Math.round((v*0.5+0.5)*inf.GY - 0.5);
  for(let j=-grow;j<=grow;j++) for(let i=-grow;i<=grow;i++){
    const x = gx+i, y = gy+j;
    if(x<0||y<0||x>=inf.GX||y>=inf.GY) return false;
    if(inf.solid[y*inf.GX+x] < 0.7) return false;
  }
  return true;
}
function dmgState(e){
  if(e.dm){
    // F191: her outline was taken before her model's hit map was there
    if(DMG_INFO[e.img] === undefined){ const inf = dmgInfo(e.img); if(inf) e.dm.inf = inf; }
    return e.dm;
  }
  const inf = dmgInfo(e.img); if(!inf) return null;
  const img = IMGS[e.img], big = img.width*e.sc;
  e.dm = {inf:inf, scorch:[], gashes:[], craters:[], acc:0, dirty:true, dead:0, dying:[],
          maxScorch: Math.round(Math.max(10, Math.min(60, big/7))),
          nGash: big < 160 ? 3 : (big < 260 ? 4 : (big < 360 ? 5 : (big < 600 ? 7 : 9))),
          seed: (Math.random()*1e6)|0, can:null, frame:null, born:fc, nextBlast:0};
  return e.dm;
}
// World point to sprite fractions (dx,dy as the mounts use them).
function dmgLocal(e, x, y){
  const img = IMGS[e.img], hw = img.width*e.sc/2, hh = img.height*e.sc/2;
  let px = x-e.x, py = y-e.y; const a = -(e.ang||0);
  if(a){ const c=Math.cos(a), s=Math.sin(a); const qx=px*c-py*s; py=px*s+py*c; px=qx; }
  if(e.flip) px = -px;
  return {u: px/hw, v: py/hh, hw: hw, hh: hh};
}
function dmgPlane(e, u, v){
  const img = IMGS[e.img], hw = img.width*e.sc/2, hh = img.height*e.sc/2;
  let px = u*hw*(e.flip ? -1 : 1), py = v*hh; const a = e.ang||0;
  if(a){ const c=Math.cos(a), s=Math.sin(a); const qx=px*c-py*s; py=px*s+py*c; px=qx; }
  return {x: e.x+px, y: e.y+py};
}
function dmgWorld(e, u, v){
  const p = dmgPlane(e, u, v);
  // v209: damage effects go where her model is drawn (perspective)
  return (typeof hullPt === 'function') ? hullPt(e, p.x, p.y) : p;
}
// v260 (F77, Silvio: the smoke on the Orion still wandered with the view):
// the point of her surface the camera sees at (u, v) of her side view - a
// plane point and its depth, {x, y, z} - found on her model once (cache: an
// object to keep it in, the tear or crater itself) and carried with her.
// The middle of her depth was used before; the smoke then lay inside her
// and moved against her surface whenever the view moved. null without a
// model.
function dmgSurf(e, u, v, cache){
  if(typeof hullSurfPt !== 'function') return null;
  const p = dmgPlane(e, u, v);
  return hullSurfPt(e, p.x, p.y, cache);
}
// A hit on the hull: now and then it leaves a streak of scoring.
function dmgHit(e, hx, hy, amount){
  if(!dmgEligible(e) || !e.maxHp || hx==null) return;
  const D = dmgState(e); if(!D) return;
  D.acc += amount/e.maxHp;
  if(D.acc < DMG_SCORCH_STEP) return;
  D.acc -= DMG_SCORCH_STEP;
  const L = dmgLocal(e, hx, hy);
  // In from the edge it struck, by a sixth to a third of the hull's height.
  let px = L.u*L.hw, py = L.v*L.hh;
  const len = Math.hypot(px, py) || 1;
  const dir = Math.atan2(py, px);                 // the way the shot came in
  const depth = (0.15 + Math.random()*0.2) * L.hh*2;
  const k = Math.max(0, 1 - depth/len);
  px *= k; py *= k;
  px += (Math.random()-0.5)*L.hh*0.5; py += (Math.random()-0.5)*L.hh*0.3;
  let u = px/L.hw, v = py/L.hh;
  for(let i=0;i<8 && !dmgSolid(D.inf, u, v, 0);i++){ u *= 0.8; v *= 0.8; }
  if(!dmgSolid(D.inf, u, v, 0)) return;
  // Close to an old one: that one gets darker instead.
  for(const s of D.scorch){
    if(Math.hypot((s.u-u)*L.hw, (s.v-v)*L.hh) < Math.min(s.r*L.hh*2, DMG_MARK_MAX)*0.6){ s.a = Math.min(0.9, s.a+0.15); D.dirty = true; return; }
  }
  if(D.scorch.length >= D.maxScorch) return;
  D.scorch.push({u:u, v:v, r:0.07+Math.random()*0.05, len:1.8+Math.random()*1.6,
                 rot:dir + (Math.random()-0.5)*0.6, a:0.5+Math.random()*0.25, t0:fc, sd:Math.random()*99});
  D.dirty = true;
}
// A subsystem has gone: its crater.
function dmgCrater(e, s){
  if(!dmgEligible(e)) return;
  const D = dmgState(e); if(!D) return;
  const pts = [];
  for(let i=0;i<9;i++){ const a = i/9*Math.PI*2, r = 0.7 + 0.5*Math.random(); pts.push({x:Math.cos(a)*r, y:Math.sin(a)*r*0.75}); }
  D.craters.push({u:s.dx, v:s.dy, t0:fc, sd:Math.random()*99, id:s.id, pts:pts});
  D.dirty = true;
}
function dmgSubsFar(e, u, v, need){
  if(!e.subs) return true;
  const img = IMGS[e.img], hw = img.width*e.sc/2, hh = img.height*e.sc/2;
  for(const s of e.subs) if(Math.hypot((s.dx-u)*hw, (s.dy-v)*hh) < need) return false;
  return true;
}
// The shape of a tear: a narrow jagged slit along the plating, with the
// frames behind it showing across and cracks running off. Offsets are in
// hull heights, about the tear's centre.
function dmgGashShape(L, Wd, rot, sd){
  const n = 9, top = [], bot = [], mid = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  const R = function(x, y){ return {x: x*c - y*s, y: x*s + y*c}; };
  for(let i=0;i<n;i++){
    const t = i/(n-1)*2 - 1;
    const x = t*L/2;
    const cy = Wd*0.35*Math.sin(t*2.3 + sd) * (1 - t*t);
    const half = Wd/2 * Math.pow(Math.max(0, 1 - t*t), 0.55);
    const ja = (0.55 + 0.9*dmgSeed(sd + i*3.1)), jb = (0.55 + 0.9*dmgSeed(sd + i*5.7));
    top.push(R(x, cy - half*ja)); bot.push(R(x, cy + half*jb)); mid.push(R(x, cy));
  }
  // the frames: across the slit where it is wide enough
  const ribs = [];
  for(let i=2;i<n-2;i+=2) ribs.push({a: top[i], b: bot[i]});
  // cracks off the two ends and one off a side
  const cracks = [];
  for(const end of [0, n-1]){
    const p = mid[end], d = end ? 1 : -1;
    const a1 = rot + (d>0 ? 0 : Math.PI) + (dmgSeed(sd+end+11)-0.5)*1.2;
    const l1 = L*(0.15 + 0.2*dmgSeed(sd+end+13));
    const k = {x: p.x + Math.cos(a1)*l1*0.5 + (dmgSeed(sd+end+17)-0.5)*Wd*0.6, y: p.y + Math.sin(a1)*l1*0.5};
    cracks.push([p, k, {x: p.x + Math.cos(a1)*l1, y: p.y + Math.sin(a1)*l1}]);
  }
  const si = 3 + Math.floor(dmgSeed(sd+23)*3), sp = (dmgSeed(sd+29) < 0.5) ? top[si] : bot[si];
  const sa = rot + Math.PI/2 * (sp === top[si] ? -1 : 1) + (dmgSeed(sd+31)-0.5)*0.8;
  cracks.push([sp, {x: sp.x + Math.cos(sa)*Wd*1.4, y: sp.y + Math.sin(sa)*Wd*1.4}]);
  return {top: top, bot: bot, mid: mid, ribs: ribs, cracks: cracks};
}
// Where the next tear goes: a battered stretch of solid hull, clear of the
// subsystems and of the tears already there.
function dmgGashSite(e, D){
  const img = IMGS[e.img], w = img.width*e.sc, h = img.height*e.sc, hw = w/2, hh = h/2;
  const cand = D.scorch.map(function(s){ return {u:s.u, v:s.v}; });
  for(let i=0;i<60;i++) cand.push({u:Math.random()*1.7-0.85, v:Math.random()*1.3-0.65});
  for(let tries=0; tries<3; tries++){
    // a tear is narrow: a fifth to two fifths of the hull's height long,
    // never more than a tenth of her length
    const shrink = Math.pow(0.7, tries);
    const L = Math.min(h*(0.28 + 0.2*Math.random()), w*0.12, DMG_GASH_MAX*(0.75 + 0.25*Math.random())) * shrink;
    const Wd = L*(0.17 + 0.09*Math.random());
    const rot = (Math.random()-0.5)*0.9;        // mostly along the plating
    let best = null, bs = -1;
    for(const c of cand){
      // solid all along the slit, with a little to spare
      let ok = true;
      for(let j=-2;j<=2 && ok;j++){
        const x = (c.u*hw + Math.cos(rot)*L*0.55*j/2)/hw, y = (c.v*hh + Math.sin(rot)*L*0.55*j/2)/hh;
        if(!dmgSolid(D.inf, x, y, 0)) ok = false;
      }
      if(!ok) continue;
      if(!dmgSubsFar(e, c.u, c.v, L*0.5 + 4)) continue;
      if(D.gashes.some(function(g){ return Math.hypot((g.u-c.u)*hw, (g.v-c.v)*hh) < (g.L*h + L)*0.75; })) continue;
      let sc = 0; for(const s of D.scorch) if(Math.hypot((s.u-c.u)*hw, (s.v-c.v)*hh) < L*1.5) sc += s.a;
      sc += Math.random()*0.4;
      if(sc > bs){ bs = sc; best = c; }
    }
    if(best){
      const sd = Math.random()*99;
      const sh = dmgGashShape(L/h, Wd/h, rot, sd);
      // which way is out: away from the hull's long axis
      const nrm = {x: -Math.sin(rot), y: Math.cos(rot)};
      if(nrm.y*best.v < 0 || (Math.abs(best.v) < 0.05 && dmgSeed(sd) < 0.5)){ nrm.x = -nrm.x; nrm.y = -nrm.y; }
      return {u:best.u, v:best.v, L:L/h, Wd:Wd/h, rot:rot, sh:sh, n:nrm, t0:fc, sd:sd,
              vent: dmgSeed(sd+41) < 0.45, jetP: 3 + 4*dmgSeed(sd+43), jetPh: dmgSeed(sd+47)*9};
    }
  }
  return null;
}
// Per frame: lights, tears and the blasts follow the hull.
function dmgTick(e, D){
  const f = Math.max(0, Math.min(1, e.hp/e.maxHp));
  // lights
  // dying, every light goes at once
  const want = e.rollT != null ? D.inf.zones.length
             : Math.round(D.inf.zones.length * Math.max(0, Math.min(1, (DMG_LIGHTS_FROM-f)/0.6)) * 0.85);
  if(e.rollT != null && D.dead < want){ D.dead = want; D.dying.length = 0; D.dirty = true; }
  if(D.quiet && want > D.dead){ D.dead = want; D.dirty = true; }
  if(want > D.dead && !D.dying.length){ D.dying.push({i:D.dead, until:fc+45}); D.dead++; }
  if(want < D.dead){ D.dead = want; D.dirty = true; }
  for(let i=D.dying.length-1;i>=0;i--) if(fc >= D.dying[i].until){ D.dying.splice(i,1); D.dirty = true; }
  // tears
  const img = IMGS[e.img], h = img.height*e.sc;
  for(let k=0;k<D.nGash;k++){
    const thr = DMG_GASH_FROM - (DMG_GASH_FROM-DMG_GASH_TO)*(D.nGash>1 ? k/(D.nGash-1) : 0);
    const g = D.gashes[k];
    if(!g && f < thr && D.gashes.length===k){
      const ng = dmgGashSite(e, D);
      if(ng){ ng.thr = thr; D.gashes.push(ng); D.dirty = true;
        if(D.quiet){ ng.t0 = fc - TICK_HZ*20; continue; }   // there before we came
        const w = dmgWorld(e, ng.u, ng.v);
        spawnFireball(w.x, w.y, Math.max(8, ng.L*h*0.7), 18);
        spawnDebris(w.x, w.y, 6, 255,220,170, 200,120,60, false);
        sndPlay('expl_secondary', w.x, 0.45, w.y);
      } else { D.nGash = k; }
      break;
    }
    // patched up. v275 (F89): it fades out instead of vanishing at once
    if(g && f > g.thr + 0.08){
      g.fix = Math.min(1, (g.fix||0) + 1/TICK_HZ); D.dirty = true;
      if(g.fix >= 1){ D.gashes.splice(k); break; }
    }
  }
  // secondary explosions: small, somewhere on her, more often as she weakens
  if(f < DMG_BLAST_BELOW && !D.quiet && !(e.warp > 0) && !(e.warpOut > 0)){
    if(!D.nextBlast) D.nextBlast = fc + TICK_HZ*(1 + Math.random()*3);
    if(fc >= D.nextBlast){
      let u, v;
      if(D.gashes.length && Math.random() < 0.6){ const g = D.gashes[(Math.random()*D.gashes.length)|0]; u = g.u; v = g.v; }
      else { u = Math.random()*1.6-0.8; v = Math.random()*1.2-0.6; }
      if(dmgSolid(D.inf, u, v, 0)){
        const w = dmgWorld(e, u, v);
        spawnFireball(w.x, w.y, h*(0.12 + 0.12*Math.random()), 16);
        spawnDebris(w.x, w.y, 4, 255,230,180, 220,130,60, false);
        sndPlay('expl_secondary', w.x, 0.25, w.y);
      }
      D.nextBlast = fc + TICK_HZ*(1.2 + 6*f + Math.random()*2.5);
    }
  }
  // still opening or still darkening: keep the picture current
  for(const s of D.scorch) if(fc - s.t0 < DMG_GROW) D.dirty = true;
  for(const g of D.gashes) if(fc - g.t0 < DMG_GROW) D.dirty = true;
  for(const c of D.craters) if(fc - c.t0 < DMG_GROW) D.dirty = true;
  D.quiet = false;
}
// The damage a ship already has when she first appears: scoring over the
// hull, and (on the next tick) her lights and tears, all at once and without
// the bursts.
function dmgPreset(e){
  const D = dmgState(e); if(!D) return;
  const lost = 1 - Math.max(0, e.hp)/e.maxHp;
  const n = Math.round(lost/DMG_SCORCH_STEP);
  for(let i=0;i<n*3 && D.scorch.length<Math.min(n, D.maxScorch);i++){
    const u = Math.random()*1.7-0.85, v = Math.random()*1.4-0.7;
    if(!dmgSolid(D.inf, u, v, 0)) continue;
    D.scorch.push({u:u, v:v, r:0.05+Math.random()*0.05, len:1.8+Math.random()*1.6,
                   rot:Math.random()*Math.PI*2, a:0.35+Math.random()*0.25, t0:fc-DMG_GROW, sd:Math.random()*99});
  }
  D.quiet = true; D.dirty = true;
}
// A tear's outline as a path, its width opening over DMG_GROW steps.
function dmgGashPath(g, gs, w, h){
  const o = 0.25 + 0.75*Math.min(1, (fc - gs.t0)/DMG_GROW);
  const cx = (gs.u*0.5+0.5)*w, cy = (gs.v*0.5+0.5)*h, sh = gs.sh;
  const P = function(p, mp){ return {x: cx + (mp.x + (p.x-mp.x)*o)*h, y: cy + (mp.y + (p.y-mp.y)*o)*h}; };
  g.beginPath();
  for(let i=0;i<sh.top.length;i++){ const q = P(sh.top[i], sh.mid[i]); if(i===0) g.moveTo(q.x, q.y); else g.lineTo(q.x, q.y); }
  for(let i=sh.bot.length-1;i>=0;i--){ const q = P(sh.bot[i], sh.mid[i]); g.lineTo(q.x, q.y); }
  g.closePath();
  return P;
}
// The lasting picture: sprite, dark windows, scoring, tears, craters.
// F203 (v532): what a mark looks like now, and the box it covers (game
// units of the picture). A mark whose look is unchanged since the last
// build needs no redrawing.
function dmgMarkKey(m, kind){
  const gt = Math.min(1, (fc - m.t0)/DMG_GROW).toFixed(2);
  return kind + gt + '|' + (m.fix||0).toFixed(2) + '|' + (m.a||0).toFixed(2) + '|' + (m.fixed ? 1 : 0);
}
function dmgMarkBox(m, kind, w, h){
  const cx = (m.u*0.5+0.5)*w, cy = (m.v*0.5+0.5)*h;
  let r;
  if(kind === 's') r = Math.min(m.r*h, DMG_MARK_MAX)*((m.len||0) + 2);   // the streak runs r*len back, its splashes reach 1.7 r
  else if(kind === 'g'){
    // the soot, and the farthest point of the tear and its cracks
    let far = m.L*0.8;
    const sh = m.sh, seen = function(p){ if(p) far = Math.max(far, Math.hypot(p.x, p.y)); };
    if(sh){ sh.top.forEach(seen); sh.bot.forEach(seen); sh.mid.forEach(seen); for(const c of sh.cracks) c.forEach(seen); }
    r = far*h*1.05 + m.Wd*h*0.5;
  }
  else r = h*0.07*2.3;
  r += 2;
  return [cx - r, cy - r, cx + r, cy + r];
}
// F203 (v532, Silvio's lag log: a stutter each time the damage picture of
// the Sathanas or the Colossus was built): only the part of the picture
// where a mark changed is drawn again and sent to the graphics card, the
// rest stays as it is. Looks the same; a giant's picture is millions of
// pixels and went up whole up to four times a second.
const DMG_PART_MAX = 0.5;      // a change bigger than this share of the picture: build it whole
const DMG_PART_RECTS = 24;     // more separate pieces than this: build and send it whole
// Adds a box to a list of boxes, merging it with every box it overlaps.
function dmgRectAdd(list, r){
  let m = r.slice(), out = list.slice(), again = true;
  while(again){
    again = false;
    for(let i = out.length - 1; i >= 0; i--){
      const q = out[i];
      if(q[0] < m[2] && m[0] < q[2] && q[1] < m[3] && m[1] < q[3]){
        m = [Math.min(m[0], q[0]), Math.min(m[1], q[1]), Math.max(m[2], q[2]), Math.max(m[3], q[3])];
        out.splice(i, 1); again = true;
      }
    }
  }
  out.push(m);
  return out;
}
function dmgBuild(e, D){
  if(typeof perfNote === 'function') perfNote('damage picture ' + e.img);   // v214
  const img = IMGS[e.img], w = img.width*e.sc, h = img.height*e.sc;
  const k = dmgK(e), pw = Math.max(1, Math.round(w*k)), ph = Math.max(1, Math.round(h*k));
  const gl3 = !!e._gl3;
  // F203: her first marks need no whole picture either - the graphics card
  // gets an empty one and the pieces on it (a giant's first hit stalled)
  const fresh = gl3 && !D._keys && !(D.built >= 0) && !D.t3;
  let whole = !fresh && (!D.can || D.can.width!==pw || D.can.height!==ph || D.k !== k || !gl3 || D.gl3 !== gl3 ||
              !(D.built >= 0) || !D._keys);
  if(!D.can || D.can.width!==pw || D.can.height!==ph){
    D.can = cacheCanvas(pw, ph);
  }
  D.k = k;
  // v196: a ship drawn from her 3D model keeps only the marks here - no
  // sprite under them, no dark windows (they are the sprite's) - cut to
  // her outline at the end. The 3D hull lies under it on the field.
  D.gl3 = gl3;
  // what changed since the last build: one box per changed mark
  const keys = new Map(), boxes = [];
  const look = function(list, kind){
    for(const m of list){
      const key = dmgMarkKey(m, kind), box = dmgMarkBox(m, kind, w, h);
      keys.set(m, {key: key, box: box});
      const was = D._keys && D._keys.get(m);
      if(!was || was.key !== key){ boxes.push(box); if(was) boxes.push(was.box); }
    }
  };
  look(D.scorch, 's'); look(D.gashes, 'g'); look(D.craters, 'c');
  if(D._keys) D._keys.forEach(function(v, m){ if(!keys.has(m)) boxes.push(v.box); });   // a mark gone
  D._keys = keys;
  // in pixels, overlapping boxes merged
  let rects = [];
  if(!whole){
    for(const b of boxes){
      let r = [Math.max(0, Math.floor(b[0]*pw/w) - 1), Math.max(0, Math.floor(b[1]*ph/h) - 1),
               Math.min(pw, Math.ceil(b[2]*pw/w) + 1), Math.min(ph, Math.ceil(b[3]*ph/h) + 1)];
      if(r[2] <= r[0] || r[3] <= r[1]) continue;
      rects = dmgRectAdd(rects, r);
    }
    if(!rects.length){ D.dirty = false; D.built = fc; return; }   // nothing looks different
    let area = 0; for(const r of rects) area += (r[2]-r[0])*(r[3]-r[1]);
    if(area > DMG_PART_MAX*pw*ph || rects.length > DMG_PART_RECTS) whole = true;
  }
  if(whole){ D.upWhole = true; D.upParts = null; }
  else if(!D.upWhole){
    // F203: each piece is painted on a small canvas of its own and sent up
    // from there. The big picture is not touched: reading pieces back out
    // of it (v532) stalled every frame it happened in. It is painted whole
    // again the next time the whole picture is needed.
    const parts = (D.upParts || []).filter(function(q){
      return !rects.some(function(r){ return r[0] <= q.r[0] && r[1] <= q.r[1] && r[2] >= q.r[2] && r[3] >= q.r[3]; }); });
    for(const r of rects){
      const c = document.createElement('canvas');
      c.width = r[2] - r[0]; c.height = r[3] - r[1];
      const pg = c.getContext('2d');
      pg.setTransform(pw/w, 0, 0, ph/h, -r[0], -r[1]);
      dmgPaint(e, D, pg, img, w, h, k, gl3, [r[0]*w/pw, r[1]*h/ph, r[2]*w/pw, r[3]*h/ph]);
      parts.push({r: r, can: c});
    }
    if(parts.length > DMG_PART_RECTS) D.upWhole = true;
    if(fresh) D.upFresh = true;
    D.upParts = D.upWhole ? null : parts;
    D.canStale = true;
    D.dirty = false; D.built = fc;
    return;
  }
  // the whole picture
  D.canStale = false;
  const g = D.can.getContext('2d');
  g.save();
  g.setTransform(pw/w, 0, 0, ph/h, 0, 0);       // drawn in game units
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, w, h);
  dmgPaint(e, D, g, img, w, h, k, gl3, null);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.restore();
  D.dirty = false; D.built = fc;
}
// Paints the marks on g (set up in game units of the picture). only: a box
// [x0,y0,x1,y1] in those units - marks outside it are left out.
function dmgPaint(e, D, g, img, w, h, k, gl3, only){
  const away = function(m, kind){
    if(!only) return false;
    const b = dmgMarkBox(m, kind, w, h);
    return b[2] < only[0] || b[0] > only[2] || b[3] < only[1] || b[1] > only[3];
  };
  if(!gl3) g.drawImage(img, 0, 0, w, h);
  // dark windows
  const inf = D.inf, kx = w/img.width, ky = h/img.height;
  for(let i=0;i<D.dead && i<inf.zones.length && !gl3;i++){
    if(D.dying.some(function(d){ return d.i===i; })) continue;
    const z = inf.zones[i];
    g.drawImage(inf.dark, z.sx, z.sy, z.sw, z.sh, z.sx*kx, z.sy*ky, z.sw*kx, z.sh*ky);
  }
  // everything below only where there is hull
  g.globalCompositeOperation = gl3 ? 'source-over' : 'source-atop';
  // scoring: a streak of small splashes along the line the shot came in
  for(const s of D.scorch){
    if(away(s, 's')) continue;
    // a hit marks a few metres of plating, whatever the ship's size
    // v275 (F89): fix - how far a repair drone's beam has faded it (0..1)
    const gt = Math.min(1, (fc - s.t0)/DMG_GROW)*(1 - (s.fix||0)), r = Math.min(s.r*h, DMG_MARK_MAX);
    const cx = (s.u*0.5+0.5)*w, cy = (s.v*0.5+0.5)*h;
    g.save(); g.translate(cx, cy); g.rotate(s.rot);
    for(let j=0;j<4;j++){
      const t = j/3, rr = r*(1 - 0.55*t)*(0.8 + 0.4*dmgSeed(s.sd+j));
      g.fillStyle = 'rgba(14,10,8,'+(s.a*gt*(1 - 0.5*t)).toFixed(3)+')';
      g.beginPath();
      g.ellipse(-t*r*s.len, (dmgSeed(s.sd+j+5)-0.5)*r*0.6, rr*1.4, rr*0.6, (dmgSeed(s.sd+j+9)-0.5)*0.5, 0, Math.PI*2);
      g.fill();
    }
    // the pit where it struck
    g.fillStyle = 'rgba(4,3,2,'+(0.8*gt).toFixed(3)+')';
    g.beginPath(); g.arc(0, 0, Math.max(0.35, r*0.22), 0, Math.PI*2); g.fill();
    g.restore();
  }
  const unit = Math.max(0.35, 1/k);              // about one screen pixel
  // tears
  for(const gs of D.gashes){
    if(away(gs, 'g')) continue;
    // v275 (F89): faded by a repair beam or as the hull comes back
    const ga = gs.fixed ? 0 : 1 - (gs.fix||0);
    if(ga <= 0) continue;
    g.globalAlpha = ga;
    const cx = (gs.u*0.5+0.5)*w, cy = (gs.v*0.5+0.5)*h, L = gs.L*h, Wd = gs.Wd*h;
    // soot round it, stretched along it
    g.save(); g.translate(cx, cy); g.rotate(gs.rot); g.scale(1, (Wd*2.6)/(L*0.8));
    const gr = g.createRadialGradient(0, 0, L*0.15, 0, 0, L*0.8);
    gr.addColorStop(0, 'rgba(10,7,5,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, L*0.8, 0, Math.PI*2); g.fill();
    g.restore();
    // cracks running off it
    g.strokeStyle = 'rgba(12,9,7,0.9)'; g.lineWidth = unit; g.lineCap = 'round'; g.lineJoin = 'round';
    for(const cr of gs.sh.cracks){
      g.beginPath(); g.moveTo(cx+cr[0].x*h, cy+cr[0].y*h);
      for(let i=1;i<cr.length;i++) g.lineTo(cx+cr[i].x*h, cy+cr[i].y*h);
      g.stroke();
    }
    // the dark inside
    const P = dmgGashPath(g, gs, w, h);
    g.fillStyle = '#0b0908'; g.fill();
    // frames behind it, faintly lit
    g.strokeStyle = 'rgba(70,62,54,0.9)'; g.lineWidth = Math.max(unit, Wd*0.12);
    for(const rb of gs.sh.ribs){
      const mi = gs.sh.mid[gs.sh.ribs.indexOf(rb)*2+2];
      const a = P(rb.a, mi), b = P(rb.b, mi);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    // the torn lip: the upper edge catches the light, the lower is in shadow
    g.lineWidth = unit;
    g.strokeStyle = 'rgba(205,198,186,0.55)';
    g.beginPath();
    gs.sh.top.forEach(function(p, i){ const q = P(p, gs.sh.mid[i]); if(i) g.lineTo(q.x, q.y-unit*0.6); else g.moveTo(q.x, q.y-unit*0.6); });
    g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.7)';
    g.beginPath();
    gs.sh.bot.forEach(function(p, i){ const q = P(p, gs.sh.mid[i]); if(i) g.lineTo(q.x, q.y+unit*0.6); else g.moveTo(q.x, q.y+unit*0.6); });
    g.stroke();
  }
  g.globalAlpha = 1;
  // craters: a charred pit
  for(const c of D.craters){
    if(away(c, 'c')) continue;
    const gt = Math.min(1, (fc - c.t0)/DMG_GROW);
    const cx = (c.u*0.5+0.5)*w, cy = (c.v*0.5+0.5)*h, r = h*0.07*(0.4+0.6*gt);
    const gr = g.createRadialGradient(cx, cy, r*0.5, cx, cy, r*2.2);
    gr.addColorStop(0, 'rgba(10,7,5,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r*2.2, 0, Math.PI*2); g.fill();
    g.fillStyle = '#0b0908'; g.beginPath();
    c.pts.forEach(function(p, i){ if(i) g.lineTo(cx+p.x*r, cy+p.y*r); else g.moveTo(cx+p.x*r, cy+p.y*r); });
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(205,198,186,0.45)'; g.lineWidth = unit; g.stroke();
  }
  if(gl3) clipToHull(g, e.img, img, w, h);
}
function dmgK(e){
  return Math.max(1, Math.min(RES_X, 1/Math.max(0.05, e.sc), DMG_K_MAX));
}
// The ship, with what she has taken. Same transform as drawShip().
const DMG_REBUILD_STEPS = 25;   // v215: steps between two builds of one ship's damage picture
function drawShipE(e, cx, cy, scale, flipX, ang){
  // v211: in her turn (capTurnStep) the picture is narrowed about her middle
  if(e.turnSq && !drawShipE._in){
    ctx.save(); ctx.translate(cx, cy); if(ang) ctx.rotate(ang); ctx.scale(e.turnSq, 1); if(ang) ctx.rotate(-ang); ctx.translate(-cx, -cy);
    drawShipE._in = true;
    try{ drawShipE(e, cx, cy, scale, flipX, ang); } finally { drawShipE._in = false; ctx.restore(); }
    return;
  }
  // A ship that comes on already hurt (a mission sets her hull low) brings
  // her damage with her: marked and torn from the first frame, quietly.
  if(!e.dm && e.maxHp && e.hp < e.maxHp*0.95 && dmgEligible(e)) dmgPreset(e);
  const D = e.dm;
  if(!D || !dmgEligible(e) || (!D.scorch.length && !D.gashes.length && !D.craters.length && !D.dead && !D.dying.length)){
    if(D) dmgTick(e, D);
    return;   // F103 stage 4: undamaged, she is the model and nothing else

  }
  dmgTick(e, D);
  if(!!D.gl3 !== !!e._gl3){ D.dirty = true; D.built = -99; }   // drawn the other way last time (v196)
  // a kept picture was wiped somewhere: build hers again, now (v194)
  if(D.can && D.can.getContext('2d').isContextLost && D.can.getContext('2d').isContextLost()) cacheLost();
  if(D.gen !== CACHE_GEN){ D.gen = CACHE_GEN; D.dirty = true; D.built = -99; D.fBuilt = -1; D.fxT = -99; }
  // the screen resolution changed (window, fullscreen): rebuild at the new one
  if(D.can && D.k !== dmgK(e)) D.dirty = true;
  // v215 (Silvio's lag log: "damage picture" built 8-26 times a second per
  // capital ship in a fight, the lags fell outside the game's code - the
  // picture goes up to the graphics card each time): at most four times a
  // second; a new mark shows up to a quarter second later
  if(D.dirty && (fc - (D.built||-99) >= DMG_REBUILD_STEPS || !D.can || D.k !== dmgK(e))) dmgBuild(e, D);
  const img = IMGS[e.img];
  const w = img.width*scale, h = img.height*scale;
  // v204: drawn from her model, the marks lie on the model (f3dDmgBind,
  // 59_field3d.js); here only the pictures are kept up to date.
  // F103 stage 4 (v313): with the sprites gone this is the only way left.
  // What stood here - the damaged picture with the gloss laid over it and
  // the dying lights stamped out of it - needed the sprite's pixels.
  dmgFx(e, D, cx, cy, w, h, flipX, ang, true);
}
// One soft glow, drawn once and stamped: cheaper than a gradient a frame.
let DMG_GLOW = null;
function dmgGlow(){
  if(DMG_GLOW) return DMG_GLOW;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16,16,0,16,16,16);
  gr.addColorStop(0, 'rgba(255,215,140,1)'); gr.addColorStop(0.4, 'rgba(255,140,40,0.6)');
  gr.addColorStop(1, 'rgba(255,80,10,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return (DMG_GLOW = c);
}
function dmgStamp(g, x, y, r, a){
  if(a <= 0.01 || r <= 0.2) return;
  g.globalAlpha = Math.min(1, a);
  g.drawImage(dmgGlow(), x-r, y-r, r*2, r*2);
}
// The glow on the hull: one small canvas over the damaged stretch,
// refreshed every third frame and stamped every frame.
function dmgFx(e, D, cx, cy, w, h, flipX, ang, only){
  if(!D.gashes.length && !D.craters.length){ D.fxR = null; return; }
  const unit = Math.max(1, h/40);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const take = function(u, v, r){
    const x = (u*0.5+0.5)*w, y = (v*0.5+0.5)*h;
    x0 = Math.min(x0, x - r - unit*14); x1 = Math.max(x1, x + r + unit*4);
    y0 = Math.min(y0, y - r - unit*6); y1 = Math.max(y1, y + r + unit*4);
  };
  for(const gs of D.gashes) take(gs.u, gs.v, gs.L*h*0.7);
  for(const c of D.craters) take(c.u, c.v, h*0.12);
  x0 = Math.floor(x0); y0 = Math.floor(y0);
  const fw = Math.ceil(x1 - x0), fh = Math.ceil(y1 - y0);   // game units
  const k = D.k || 1, cw = Math.ceil(fw*k), ch = Math.ceil(fh*k);
  if(!D.fxL || D.fxL.width!==cw || D.fxL.height!==ch){
    D.fxL = cacheCanvas(cw, ch);
    D.fxT = -99;
  }
  const opening = D.gashes.some(function(gs){ return fc - gs.t0 < DMG_GROW; });
  if(fc - D.fxT >= 3 || opening){
    const gl = D.fxL.getContext('2d');
    gl.setTransform(1,0,0,1,0,0);
    gl.globalCompositeOperation = 'source-over'; gl.globalAlpha = 1;
    gl.clearRect(0, 0, cw, ch);
    gl.setTransform(cw/fw, 0, 0, ch/fh, -x0*cw/fw, -y0*ch/fh);
    dmgFxDraw(gl, e, D, w, h);
    // Glow only where there is hull: cut to the damaged picture.
    gl.globalAlpha = 1;
    if(D.gl3) clipToHull(gl, e.img, IMGS[e.img], w, h);
    else { gl.globalCompositeOperation = 'destination-in'; gl.drawImage(D.can, 0, 0, w, h); }
    gl.globalCompositeOperation = 'source-over'; gl.globalAlpha = 1;
    D.fxT = fc;
  }
  // where the layer lies in her box, for the model (v204)
  D.fxR = {x0: x0, y0: y0, fw: fw, fh: fh, w: w, h: h};
  if(only) return;
  ctx.save();
  ctx.translate(cx|0, cy|0);
  if(ang) ctx.rotate(ang);
  if(flipX) ctx.scale(-1, 1);
  ctx.drawImage(D.fxL, -w/2+x0, -h/2+y0, fw, fh);
  ctx.restore();
}
// On the hull: hot edges cooling to embers, fire inside the tears, arcs.
function dmgFxDraw(g, e, D, w, h){
  const t = fc/TICK_HZ, f = e.hp/e.maxHp;
  const px = Math.max(0.35, 1/(D.k||1));
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round'; g.lineJoin = 'round';
  for(const gs of D.gashes){
    const age = (fc - gs.t0)/TICK_HZ, heat = Math.exp(-age/2.5);
    const cx = (gs.u*0.5+0.5)*w, cy = (gs.v*0.5+0.5)*h, Wd = gs.Wd*h, L = gs.L*h;
    const P = dmgGashPath(g, gs, w, h);
    // fresh: the whole edge white-orange, cooling over a few seconds
    if(heat > 0.03){
      g.strokeStyle = 'rgba(255,'+(150+100*heat|0)+','+(60+170*heat|0)+','+(0.95*heat).toFixed(3)+')';
      g.lineWidth = px*2; g.stroke();
    }
    // later: a few stretches of the edge still glowing, wandering slowly
    const edge = gs.sh.top.concat(gs.sh.bot);
    for(let i=0;i<edge.length-1;i++){
      if(i === gs.sh.top.length-1) continue;
      const b = Math.pow(Math.max(0, Math.sin(i*1.9 + gs.sd + t*0.6)), 6) * 0.75;
      if(b < 0.05) continue;
      const mi = gs.sh.mid[i < gs.sh.top.length ? i : i - gs.sh.top.length];
      const mj = gs.sh.mid[(i+1) < gs.sh.top.length ? i+1 : i+1 - gs.sh.top.length];
      const a = P(edge[i], mi), c = P(edge[i+1], mj);
      g.strokeStyle = 'rgba(255,110,30,'+b.toFixed(3)+')'; g.lineWidth = px*1.5;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); g.stroke();
    }
    // fire inside: small tongues flickering along it, more as she weakens
    const nf = f < 0.3 ? 3 : (f < 0.55 ? 2 : 1);
    for(let j=0;j<nf;j++){
      const q = gs.sh.mid[2 + ((j*3 + (gs.sd|0)) % (gs.sh.mid.length-4))];
      const fl = 0.5 + 0.5*Math.sin(t*(9 + j*3) + gs.sd*3 + j) * dmgSeed(((fc/2)|0) + j + gs.sd);
      dmgStamp(g, cx + q.x*h, cy + q.y*h, Wd*(0.55 + 0.45*fl), 0.25 + 0.4*fl);
    }
    // below 30 %: discharges across the tear
    if(f < DMG_ARCS_BELOW && dmgSeed(((fc/3)|0) + gs.sd*7) > 0.72){
      const a = gs.sh.top[2 + ((fc/3|0) % 4)], b = gs.sh.bot[2 + ((fc/5|0) % 4)];
      g.strokeStyle = 'rgba(175,205,255,0.95)'; g.lineWidth = px*1.2;
      g.beginPath(); g.moveTo(cx + a.x*h, cy + a.y*h - Wd*0.6);
      for(let s=1;s<5;s++){
        const tt = s/5;
        g.lineTo(cx + (a.x + (b.x-a.x)*tt)*h + (dmgSeed(fc+s)-0.5)*Wd*1.4,
                 cy + (a.y + (b.y-a.y)*tt)*h + (dmgSeed(fc+s+7)-0.5)*Wd*1.4);
      }
      g.lineTo(cx + b.x*h, cy + b.y*h + Wd*0.6); g.stroke();
    }
  }
  for(const c of D.craters){
    const ccx = (c.u*0.5+0.5)*w, ccy = (c.v*0.5+0.5)*h, r = h*0.05;
    const fl = 0.5 + 0.5*Math.sin(t*7 + c.sd) * dmgSeed(((fc/2)|0) + c.sd);
    dmgStamp(g, ccx, ccy, r*(1 + 0.5*fl), 0.4 + 0.4*fl);
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
// What leaves a tear: flame, vapour, smoke and sparks, as free particles in
// space (Silvio, v182). Each starts with the ship's own velocity at that
// moment plus the push of the gas, then flies straight on - no drag, no
// gravity, nothing rising. Flying steadily, a plume stays with the ship;
// turning, speeding up or braking, she leaves it behind and it bends.
// Called once per tick for every ship that carries damage.
function dmgEmitAll(){
  for(let i=0;i<enemies.length;i++){ dmgTrack(enemies[i]); if(enemies[i].dm) dmgEmit(enemies[i]); }
  for(let i=0;i<allies.length;i++){ dmgTrack(allies[i]); if(allies[i].dm) dmgEmit(allies[i]); }
}
// Every big ship's velocity over the last tick, whether she is damaged or
// not: what a death roll starts from (v183).
function dmgTrack(e){
  if(e.small || e.type==='fighter' || e.type==='bomber' || e.type==='asteroid') return;
  let vx = (e._lx==null) ? 0 : e.x - e._lx, vy = (e._ly==null) ? 0 : e.y - e._ly;
  if(Math.abs(vx) > 30 || Math.abs(vy) > 30){ vx = 0; vy = 0; }
  e._vx = vx; e._vy = vy; e._lx = e.x; e._ly = e.y;
}
function dmgEmit(e){
  const D = e.dm;
  // the ship's velocity over the last tick
  let svx = (D.lx==null) ? 0 : e.x - D.lx, svy = (D.ly==null) ? 0 : e.y - D.ly;
  D.lx = e.x; D.ly = e.y;
  if(Math.abs(svx) > 30 || Math.abs(svy) > 30){ svx = 0; svy = 0; }   // a jump, not flight
  D.svx = svx; D.svy = svy;        // what a death roll starts from (v183)
  if(e.dead || e.warp > 0 || e.warpOut > 0 || !IMGS[e.img]) return;
  if(!D.gashes.length && !D.craters.length) return;
  // F70 (v258): what leaks from her stays on her as the view moves
  const _hf = (typeof hullFxBegin === 'function') ? hullFxBegin(e) : null;
  try{ dmgEmitAt(e, D, svx, svy); } finally { if(_hf) hullFxEnd(_hf); }
}
function dmgEmitAt(e, D, svx, svy){
  const f = Math.max(0, e.hp/e.maxHp), t = fc/TICK_HZ;
  const h = IMGS[e.img].height*e.sc;
  const fl = e.flip ? -1 : 1, ca = Math.cos(e.ang||0), sa = Math.sin(e.ang||0);
  const dirW = function(x, y){ x *= fl; return {x: x*ca - y*sa, y: x*sa + y*ca}; };
  // v260 (F77): the depth of the point it leaks from, when known
  let curZ = null;
  const push = function(o){ o.free = true; o.ml = o.life; if(curZ != null) o.hz = curZ; PARTS.push(o); };
  for(const gs of D.gashes){
    if(fc - gs.t0 < DMG_GROW) continue;
    const S3 = dmgSurf(e, gs.u, gs.v, gs);
    curZ = S3 ? S3.z : null;
    const at = S3 ? {x: S3.x, y: S3.y} : dmgWorld(e, gs.u, gs.v), n = dirW(gs.n.x, gs.n.y), q = {x: -n.y, y: n.x};
    const L = gs.L*h, Wd = gs.Wd*h, age = (fc - gs.t0)/TICK_HZ;
    const out = function(speed, spread){
      const k = (Math.random()-0.5)*spread;
      return {vx: svx + (n.x + q.x*k)*speed, vy: svy + (n.y + q.y*k)*speed};
    };
    // a jet of flame now and then, oftener as she weakens: burning gas
    // driven out, opening into a cone and gone in a moment
    const per = gs.jetP*(0.5 + f), ph = (t + gs.jetPh) % per;
    if(ph < 0.6 && (fc & 1) === 0){
      const env = Math.sin(ph/0.6*Math.PI);
      const v = out(L*0.07*(0.7 + 0.5*Math.random())*(0.5 + 0.5*env), 0.5);
      push({type:'dfl', x: at.x, y: at.y, vx: v.vx, vy: v.vy, life: 18 + (Math.random()*12|0),
            r0: Math.min(Wd*0.7, 5)*env + 0.6, r1: Math.min(Wd*(1.6 + 1.0*env), 12)});
    }
    // air bleeding out: strong at first, later in breaths
    if(gs.vent){
      const str = age < 12 ? 1 - age/14 : 0.3*Math.max(0, Math.sin(t*0.8 + gs.sd));
      if(str > 0.05 && fc % 3 === 0 && Math.random() < str + 0.2){
        const v = out(L*0.016*(0.7 + 0.6*Math.random()), 0.7);
        push({type:'dvap', x: at.x, y: at.y, vx: v.vx, vy: v.vy, life: 45 + (Math.random()*35|0),
              r0: Math.min(Wd*0.4, 2.5), r1: Math.min(Wd*(1.3 + 0.6*Math.random()), 9), al: 0.38*Math.min(1, str + 0.2)});
      }
    }
    // smoke from what burns inside, pushed out slowly
    if(fc % 12 === (gs.sd|0) % 12){
      const v = out(L*0.006*(0.6 + 0.8*Math.random()), 1.2);
      push({type:'dsmk', x: at.x, y: at.y, vx: v.vx, vy: v.vy, life: 90 + (Math.random()*50|0),
            r0: Math.min(Wd*0.5, 3), r1: Math.min(Wd*(1.4 + 0.8*Math.random()), 10), al: 0.24});
    }
    // sparks: a few bright flecks thrown out, now and then
    if(f < 0.6 && Math.random() < 0.025){
      for(let j=0;j<2+(Math.random()*3|0);j++){
        const v = out(L*(0.09 + 0.08*Math.random()), 1.6);
        push({type:'dspk', x: at.x, y: at.y, vx: v.vx, vy: v.vy, svx: svx, svy: svy,
              life: 25 + (Math.random()*25|0), w: Math.max(0.5, Wd*0.12)});
      }
    }
  }
  for(const c of D.craters){
    if(fc % 12 !== (c.sd|0) % 12) continue;
    const S3 = dmgSurf(e, c.u, c.v, c);
    curZ = S3 ? S3.z : null;
    const at = S3 ? {x: S3.x, y: S3.y} : dmgWorld(e, c.u, c.v), a = Math.random()*Math.PI*2, sp = Math.min(h*0.002, 0.25)*(0.5 + Math.random());
    push({type:'dsmk', x: at.x, y: at.y, vx: svx + Math.cos(a)*sp, vy: svy + Math.sin(a)*sp,
          life: 90 + (Math.random()*50|0), r0: Math.min(h*0.02, 3), r1: Math.min(h*0.06, 10), al: 0.24});
  }
}
function dmgDrawPart(p, a){
  if(p.type==='hspk'){
    // F190 (v476): a spark - hard hot core, tight bloom, a tail of motion
    // blur as long as its last few steps (so it shrinks to a point as it
    // brakes), coloured by its heat (a: life left, k: how fast it cools).
    const G = fxG(), R = p.ramp, n = R.length - 1;
    const h = Math.pow(a, p.k), fl = p.fl ? 0.65 + 0.35*Math.random() : 1;
    const ci = Math.min(n, Math.max(0, Math.round((1 - h)*n))), col = R[ci], hot = R[Math.max(0, ci - 1)];
    const al = Math.min(1, 0.2 + 1.1*h)*fl;
    if(al < 0.03) return;
    // F247 (v649): stays additive for the next one (drawPartsSolid sets it back)
    const a0 = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    if(p.heat){
      // F190 (v483): the glow of the plating under a beam - swells for a few
      // steps, then cools from yellow through orange
      const sw = Math.min(1, (1 - a)*5), r = p.sz*G*(0.6 + 0.4*sw);
      glowAt(p.x, p.y, r, r, R[2 + Math.min(2, (ci/2)|0)], 0.7*sw*Math.pow(a, 0.7), 0.6);
      return;
    }
    if(p.flash){
      const r = p.sz*G*(0.4 + 0.6*a);
      glowAt(p.x, p.y, r*3.2, r*3.2, R[1], al*0.55, 0.9);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = al; ctx.fillStyle = R[0];
      ctx.beginPath(); ctx.arc(p.x, p.y, r*0.55, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    const w = p.sz*G, tx = p.x - p.vx*3.2, ty = p.y - p.vy*3.2;
    if(Math.abs(tx - p.x) + Math.abs(ty - p.y) > w*0.8){
      // F247 (v646): a prepared strip instead of a gradient per spark, and
      // the round end at the head as half a disc (61_glow.js)
      const s = fadeStrip(col, 0, 0), ta = Math.atan2(ty - p.y, tx - p.x);
      if(s){
        ctx.save();
        ctx.globalAlpha *= al;
        ctx.translate(p.x, p.y); ctx.rotate(ta);
        ctx.drawImage(cardPic(s), 0, -w/2, Math.hypot(tx - p.x, ty - p.y), w);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, 0, w/2, Math.PI/2, Math.PI*1.5); ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = al; ctx.fillStyle = hot;
    ctx.beginPath(); ctx.arc(p.x, p.y, w*0.75, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = a0;
    glowAt(p.x, p.y, w*3, w*3, col, al*0.3, 0.6);
    return;
  }
  const k = 1 - a;                               // 0 new .. 1 gone
  const r = p.r0 + (p.r1 - p.r0)*Math.sqrt(k);
  if(p.type==='dfl'){
    // white-yellow at the start, orange, then a dull red as it thins
    ctx.globalCompositeOperation = 'lighter';
    dmgStamp(ctx, p.x, p.y, r, a*a*0.95);
    if(k < 0.35) dmgStamp(ctx, p.x, p.y, r*0.45, (0.35 - k)*2.4);
    ctx.globalCompositeOperation = 'source-over';
  } else if(p.type==='dvap'){
    ctx.globalAlpha = p.al*a;
    ctx.fillStyle = '#d8dee6';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI*2); ctx.fill();
  } else if(p.type==='dsmk'){
    ctx.globalAlpha = p.al*a*Math.min(1, k*8);
    ctx.fillStyle = '#3c3936';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI*2); ctx.fill();
  } else if(p.type==='dspk'){
    // a short streak along its path relative to the ship it left
    const rx = p.vx - p.svx, ry = p.vy - p.svy;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgb(255,'+(140 + 100*a|0)+',90)';
    ctx.lineWidth = p.w;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - rx*1.5, p.y - ry*1.5); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}
// ── DEATH OF A CAPITAL SHIP (v183, Silvio) ─────────────────────
// A capital ship no longer vanishes from one frame to the next:
//   death roll  her lights all go, her engines die, a chain of explosions
//               runs over her hull, faster and heavier, new tears open and
//               vent. She is out of control: she keeps the velocity she
//               had and turns ever so slightly. Two to six seconds by size.
//   breakup     the main blast breaks her along jagged fracture lines
//               into large sections of her own picture. Each keeps her
//               velocity, takes the push of the blast and her spin, and
//               drifts off turning; the broken edges glow and cool.
//   afterwards  the sections break up further in later explosions, down
//               to small wreckage. Nothing fades: a piece is gone when it
//               has flown off the field or blown apart.
// Only then does she count as destroyed: points, mission events, the end
// of the wave all wait for the breakup (Silvio).
// The sections are scenery: they do not ram and do not stop shots. The
// small wreckage they end in is the usual debris and does both.
const HULK_SPLIT_MIN = 46;        // a section smaller than this ends in a blast
let HULKS = [];
function deathRollLen(e){
  if(e.type==='cruiser') return 240;
  if(e.type==='corvette') return 330;
  if(e.type==='boss') return 600;
  if(e.type==='station') return 300;
  return 460;                      // destroyers, and allies of their size
}
// Can this ship die the long way?
function deathRollable(e){
  // Caught in a jump (in or out) she goes at once, as before: the vortex
  // has her, not the drift.
  return !!e && !e.small && !e.rolled && dmgEligible(e) && !!IMGS[e.img] &&
         !e.captureLock && !e.keepAlive && e.type!=='freighter' && e.type!=='transport' &&
         !(e.warp > 0) && !(e.warpOut > 0);
}
function startDeathRoll(e){
  if(e.rollT != null) return true;
  if(!deathRollable(e)) return false;
  const D = dmgState(e);
  const len = deathRollLen(e);
  e.rollT = len; e.rollLen = len;
  e.hp = 1; e.noFire = true; e.noTarget = true;
  // what she was doing when she died is what she keeps doing
  e.rvx = e._vx || 0; e.rvy = e._vy || 0;
  // F67 (v258): an installation does not turn or drift as it breaks up -
  // also one of ours, which is a destroyer by class (Tombaugh).
  const fixed = e.type==='station' || e.stay || (typeof hullClass==='function' && hullClass(e.img)==='in');
  if(fixed){ e.rvx = 0; e.rvy = 0; }
  // only a slight turn: she is out of control, not tumbling (Silvio)
  e.rspin = 0; e.rspinTo = (fixed ? 0 : (0.0002 + Math.random()*0.0003)) * (Math.random()<0.5 ? -1 : 1);
  e.rNext = 0;
  const img = IMGS[e.img];
  addDanger(e.x, e.y, img.width*e.sc*0.6, len + 60);
  return true;
}
// F194: blasts on a big hull are smaller and more numerous (Silvio, 13.12.2026:
// cruisers right, destroyers and installations too big). 1 = cruiser size.
function capSizeK(e){
  if(!e) return 1;
  const hc = (typeof hullClass === 'function' && e.img) ? hullClass(e.img) : '';
  if(e.type === 'boss') return 0.45;
  if(e.type === 'station' || hc === 'in') return 0.5;
  if(e.type === 'destroyer' || hc === 'de') return 0.6;
  if(e.type === 'corvette') return 0.9;
  return 1;
}
// One tick of the roll, for enemies and allies alike. True when she is
// done and has to go now.
function deathRollTick(e){
  if(e.rollT == null) return false;
  const D = dmgState(e);
  const img = IMGS[e.img], w = img.width*e.sc, h = img.height*e.sc;
  const k = 1 - e.rollT/e.rollLen;           // 0 at the start, 1 at the breakup
  // adrift: the last velocity, a turn building up
  e.rspin += (e.rspinTo - e.rspin)*0.01;
  e.x += e.rvx; e.y += e.rvy; e.ang = (e.ang||0) + e.rspin;
  e.hp = 1; e.noFire = true;
  // F70 (v258): her blasts and tears stay on her as the view moves
  const _hf = (typeof hullFxBegin === 'function') ? hullFxBegin(e) : null;
  // the chain of explosions: further apart at first, then one on another
  if(fc >= e.rNext){
    const cf = (typeof CAPFX !== 'undefined') && CAPFX;   // F194
    const sk = cf ? capSizeK(e) : 1, nbMax = Math.max(1, Math.round(1/sk));
    // big hulls: the number of blasts at a time builds up towards the end,
    // and the heavy ones come in the last half (Silvio, 13.12.2026)
    const nb = sk < 1 ? 1 + Math.round((nbMax - 1)*Math.max(0, Math.min(1, (k - 0.3)/0.6))) : 1;
    const BIGK = [0.55, 0.72, 0.88];
    const lite = PARTS.length > 450 || (typeof FX_ANIMS !== 'undefined' && FX_ANIMS.length > 170);
    for(let nn = 0; nn < nb; nn++){
    let u = 0, v = 0;
    for(let t=0;t<8;t++){ u = Math.random()*1.7-0.85; v = Math.random()*1.3-0.65; if(!D || dmgSolid(D.inf, u, v, 0)) break; }
    // v260 (F77): on her surface, at its depth
    const S3 = dmgSurf(e, u, v, null);
    const _h2 = (S3 && typeof hullFxBegin === 'function') ? hullFxBegin(e, S3.z) : null;
    const p = (S3 && _h2) ? f3dPersp(S3.x, S3.y, S3.z) : dmgWorld(e, u, v);
    const heavy = cf && sk < 1 && nn === 0 && (e._bigN || 0) < BIGK.length && k >= BIGK[e._bigN || 0];
    if(heavy) e._bigN = (e._bigN || 0) + 1;
    const r = h*(0.10 + 0.18*k + 0.12*Math.random())*(cf ? 1.3*sk : 1)*(heavy ? 1.9 : 1);
    spawnFireball(p.x, p.y, r, (16 + (k*14|0))*(cf ? 1.7 : 1));
    spawnDebris(p.x, p.y, 4 + (k*6|0), 255,225,170, 220,120,50, false);
    if(cf){
      // sparks with every blast; now and then a heavy one with a flash and
      // a ring, and a second blast beside it
      sparkBurst(p.x, p.y, null, 0, (10 + (k*14|0))*(lite ? 0.5 : 1)|0, SPK_HOT, {v:7 + 4*k, emb:2});
      if(heavy){
        fxFlash(p.x, p.y, r*1.2, 40);
        spawnRing(p.x, p.y, r*2.6, 44, 4, 255, 225, 170);
        sparkBurst(p.x, p.y, null, 0, 30, SPK_HOT, {v:11, emb:5});
        addShake(4 + 4*k, 16);
        sndPlay('expl_medium', p.x, 0.9, p.y);
      }
      if(!lite && Math.random() < 0.25 + 0.35*k){
        fxFlash(p.x, p.y, r*1.1, 30);
        spawnRing(p.x, p.y, r*2.4, 36, 3, 255, 225, 170);
        sparkBurst(p.x, p.y, null, 0, 22, SPK_HOT, {v:10, emb:4});
        if(k > 0.2) addShake(2 + 3*k, 10);
      }
      if(!lite && sk >= 1 && Math.random() < 0.55){
        const q = {x: p.x + (Math.random()-0.5)*r*1.4, y: p.y + (Math.random()-0.5)*r*1.0};
        spawnFireball(q.x, q.y, r*(0.5 + 0.4*Math.random()), 20 + (k*16|0));
        sparkBurst(q.x, q.y, null, 0, 8, SPK_HOT, {v:6, emb:1});
      }
    }
    if(_h2) hullFxEnd(_h2);
    sndDeath(p.x, 0.5 + 0.5*k, p.y);
    if(k > 0.5) addShake(1 + 3*k, 6);
    }
    e.rNext = fc + Math.max(cf ? 4 : 6, Math.round(TICK_HZ*(cf ? (sk < 1 ? 0.50 - 0.40*k : 0.30 - 0.23*k) : 0.45 - 0.36*k)*(0.6 + 0.8*Math.random())));
  }
  // new tears, venting
  if(D && fc % Math.round(TICK_HZ*0.55) === 0 && D.gashes.length < D.nGash + 4){
    const g = dmgGashSite(e, D);
    if(g){ g.thr = -1; g.vent = true; g.jetP = 2 + 2*Math.random(); D.gashes.push(g); D.dirty = true;
      const p = dmgWorld(e, g.u, g.v); spawnFireball(p.x, p.y, Math.max(8, g.L*h*0.8), 16); }
  }
  if(_hf) hullFxEnd(_hf);
  if(--e.rollT > 0) return false;
  e.rollT = null; e.rolled = true;
  return true;
}
// A world point from a point in the ship's picture (game units from the
// picture's centre).
function hulkWorld(x0, y0, ang, flip, lx, ly){
  const c = Math.cos(ang||0), s = Math.sin(ang||0), fx = flip ? -lx : lx;
  return {x: x0 + fx*c - ly*s, y: y0 + fx*s + ly*c};
}
// A jagged line from one side of a box to the other, used as a fracture.
function hulkCut(ax, ay, bx, by, jag, n){
  const pts = [], dx = bx-ax, dy = by-ay, L = Math.hypot(dx, dy) || 1, nx = -dy/L, ny = dx/L;
  let off = 0;
  for(let i=0;i<=n;i++){
    const t = i/n;
    if(i>0 && i<n) off = off*0.5 + (Math.random()-0.5)*jag;
    else off = 0;
    pts.push({x: ax + dx*t + nx*off, y: ay + dy*t + ny*off});
  }
  return pts;
}
// Sections from a source picture: the part inside poly (in the source's own
// game units, origin at its top left), with its broken edges glowing. What
// is not joined by metal comes apart: every island of the cut-out is a
// section of its own (Silvio, v183) - two parts with empty space between
// them do not fly on as one.
function hulkPieces(src, sw, sh, k, poly, cuts){
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for(const p of poly){ x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(sw, Math.ceil(x1)); y1 = Math.min(sh, Math.ceil(y1));
  const bw = x1-x0, bh = y1-y0;
  if(bw < 2 || bh < 2) return [];
  const cw = Math.max(1, Math.round(bw*k)), ch = Math.max(1, Math.round(bh*k));
  const can = document.createElement('canvas'); can.width = cw; can.height = ch;
  const g = can.getContext('2d', {willReadFrequently:true});
  g.setTransform(k, 0, 0, k, -x0*k, -y0*k);
  g.save();
  g.beginPath(); poly.forEach(function(p, i){ if(i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.closePath();
  g.clip();
  g.drawImage(src, 0, 0, src.width, src.height, 0, 0, sw, sh);
  g.restore();
  // the torn metal along the fracture: charred, and the glow on top of it
  const unit = Math.max(0.35, 1/k);
  g.globalCompositeOperation = 'source-atop';
  g.lineCap = 'round'; g.lineJoin = 'round';
  for(const c of cuts){
    g.strokeStyle = 'rgba(12,8,6,0.8)'; g.lineWidth = unit*4;
    g.beginPath(); c.forEach(function(p, i){ if(i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke();
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
  const glow = document.createElement('canvas'); glow.width = cw; glow.height = ch;
  const gg = glow.getContext('2d', {willReadFrequently:true});
  gg.setTransform(k, 0, 0, k, -x0*k, -y0*k);
  gg.lineCap = 'round'; gg.lineJoin = 'round';
  // each stretch of the break its own heat: torn metal does not glow evenly
  for(const c of cuts){
    for(let i=1;i<c.length;i++){
      const hot = 0.25 + 0.75*Math.pow(Math.random(), 1.5);
      gg.beginPath(); gg.moveTo(c[i-1].x, c[i-1].y); gg.lineTo(c[i].x, c[i].y);
      gg.strokeStyle = 'rgba(255,80,15,'+(0.45*hot).toFixed(3)+')'; gg.lineWidth = unit*(2.5 + 2.5*hot); gg.stroke();
      gg.strokeStyle = 'rgba(255,190,110,'+(0.9*hot).toFixed(3)+')'; gg.lineWidth = unit*(0.8 + 0.8*hot); gg.stroke();
    }
  }
  gg.setTransform(1, 0, 0, 1, 0, 0);
  gg.globalCompositeOperation = 'destination-in';
  gg.drawImage(can, 0, 0);
  gg.globalCompositeOperation = 'source-over';
  // the islands: joined pixels (diagonals count) of solid metal
  const img = g.getImageData(0, 0, cw, ch), a = img.data;
  const lab = new Int32Array(cw*ch), comps = [];
  const stack = [];
  for(let i=0;i<cw*ch;i++){
    if(lab[i] || a[i*4+3] < 60) continue;
    const id = comps.length + 1;
    let n = 0, mx0 = 1e9, my0 = 1e9, mx1 = -1, my1 = -1;
    stack.length = 0; stack.push(i); lab[i] = id;
    while(stack.length){
      const j = stack.pop(), x = j % cw, y = (j / cw)|0;
      n++; if(x<mx0) mx0=x; if(x>mx1) mx1=x; if(y<my0) my0=y; if(y>my1) my1=y;
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){
        const xx = x+dx, yy = y+dy;
        if(xx<0||yy<0||xx>=cw||yy>=ch) continue;
        const q = yy*cw+xx;
        if(!lab[q] && a[q*4+3] >= 60){ lab[q] = id; stack.push(q); }
      }
    }
    comps.push({id:id, n:n, x0:mx0, y0:my0, x1:mx1, y1:my1});
  }
  const total = comps.reduce(function(s, c){ return s + c.n; }, 0);
  // specks too small to see are not worth a section
  const keep = comps.filter(function(c){ return c.n >= Math.max(10*k*k, total*0.003); });
  const gd = gg.getImageData(0, 0, cw, ch).data;
  const out = [];
  for(const c of keep){
    const pw = c.x1 - c.x0 + 1, ph = c.y1 - c.y0 + 1;
    const pc = document.createElement('canvas'); pc.width = pw; pc.height = ph;
    const pl = document.createElement('canvas'); pl.width = pw; pl.height = ph;
    const id1 = pc.getContext('2d').createImageData(pw, ph), id2 = pl.getContext('2d').createImageData(pw, ph);
    for(let y=0;y<ph;y++) for(let x=0;x<pw;x++){
      const s = ((y+c.y0)*cw + (x+c.x0)), d = (y*pw + x)*4;
      // a pixel of the edge next to the island goes with it, so its rim stays whole
      if(lab[s] !== c.id && a[s*4+3] >= 60) continue;
      for(let q=0;q<4;q++){ id1.data[d+q] = a[s*4+q]; id2.data[d+q] = gd[s*4+q]; }
    }
    pc.getContext('2d').putImageData(id1, 0, 0); pl.getContext('2d').putImageData(id2, 0, 0);
    // in the source's game units
    const gx0 = x0 + c.x0/k, gy0 = y0 + c.y0/k, gw = pw/k, gh = ph/k;
    const cx = gx0 + gw/2, cy = gy0 + gh/2, edge = [];
    for(const cu of cuts) for(const p of cu)
      if(p.x>=gx0-1 && p.x<=gx0+gw+1 && p.y>=gy0-1 && p.y<=gy0+gh+1) edge.push({x: p.x-cx, y: p.y-cy});
    out.push({can:pc, glow:pl, w:gw, h:gh, k:k, cx:cx, cy:cy, edge:edge});
  }
  return out;
}
// She breaks. Called from triggerExpl() for a ship that has rolled.
function dmgBreakup(e){
  const img = IMGS[e.img]; if(!img) return false;
  const D = dmgState(e);
  if(D){ D.dead = D.inf.zones.length; D.dying.length = 0; D._keys = null; dmgBuild(e, D); }   // F203: whole, the pieces are not in it
  const src = (D && D.can) ? D.can : img;
  const w = img.width*e.sc, h = img.height*e.sc, k = D ? (D.k||dmgK(e)) : dmgK(e);
  const n = e.type==='cruiser' ? 2 + (Math.random()<0.5 ? 1 : 0)
          : e.type==='corvette' || e.type==='station' ? 3 + (Math.random()<0.5 ? 1 : 0)
          : 4 + (Math.random()<0.6 ? 1 : 0);
  // fractures across her length, preferring where she is torn already
  const xs = [];
  for(let i=1;i<n;i++){
    let x = w*(i/n) + (Math.random()-0.5)*w*0.10;
    if(D) for(const g of D.gashes){ const gx = (g.u*0.5+0.5)*w; if(Math.abs(gx - x) < w*0.08){ x = x*0.4 + gx*0.6; break; } }
    xs.push(x);
  }
  xs.sort(function(a, b){ return a-b; });
  const cuts = xs.map(function(x){
    const slant = (Math.random()-0.5)*h*0.6;
    return hulkCut(x - slant/2, -2, x + slant/2, h+2, h*0.16, 8);
  });
  const left = [{x:-2, y:-2}, {x:-2, y:h+2}], right = [{x:w+2, y:-2}, {x:w+2, y:h+2}];
  const svx = e.rvx||0, svy = e.rvy||0, spin = e.rspin||0;
  let made = 0;
  for(let i=0;i<n;i++){
    const L = i===0 ? left : cuts[i-1], R = i===n-1 ? right : cuts[i];
    const poly = L.concat(R.slice().reverse());
    const own = [];
    if(i>0) own.push(cuts[i-1]); if(i<n-1) own.push(cuts[i]);
    for(const pc of hulkPieces(src, w, h, k, poly, own)){
      const at = hulkWorld(e.x, e.y, e.ang, e.flip, pc.cx - w/2, pc.cy - h/2);
      // the blast pushes it away from her middle; heavier sections less
      const dx = at.x - e.x, dy = at.y - e.y, dl = Math.hypot(dx, dy) || 1;
      const mass = Math.min(1, Math.max(pc.w, pc.h)/300);
      const push = (0.10 + 0.22*Math.random())*(1 - 0.5*mass);
      pushHulk(pc, at.x, at.y, (e.ang||0), !!e.flip,
               svx + dx/dl*push - dy*spin, svy + dy/dl*push + dx*spin + (Math.random()-0.5)*0.06,
               spin + (Math.random()-0.5)*0.004*(1 - 0.6*mass), e.faction, 0);
      made++;
    }
  }
  return made > 0;
}
function pushHulk(pc, x, y, ang, flip, vx, vy, spin, fac, gen){
  HULKS.push({can:pc.can, glow:pc.glow, w:pc.w, h:pc.h, k:pc.k, edge:pc.edge,
              x:x, y:y, ang:ang, flip:flip, vx:vx, vy:vy, spin:spin, fac:fac, gen:gen,
              heat:1, born:fc, next: fc + Math.round(TICK_HZ*(1.8 + Math.random()*3.5 + gen*0.8))});
}
// Break a piece (a section or a bit of wreckage) in two along a jagged line
// across its longer side. Returns the new pieces with their world places and
// the point where it went.
function splitPiece(P){
  const alongX = P.w >= P.h;
  const t = 0.35 + Math.random()*0.3, jag = Math.min(P.h, P.w)*0.18;
  const cut = alongX
    ? hulkCut(P.w*t + (Math.random()-0.5)*P.h*0.4, -2, P.w*t + (Math.random()-0.5)*P.h*0.4, P.h+2, jag, 6)
    : hulkCut(-2, P.h*t + (Math.random()-0.5)*P.w*0.4, P.w+2, P.h*t + (Math.random()-0.5)*P.w*0.4, jag, 6);
  const A = alongX ? [{x:-2, y:-2}, {x:-2, y:P.h+2}] : [{x:-2, y:-2}, {x:P.w+2, y:-2}];
  const B = alongX ? [{x:P.w+2, y:-2}, {x:P.w+2, y:P.h+2}] : [{x:-2, y:P.h+2}, {x:P.w+2, y:P.h+2}];
  // what glows still glows on the halves: it is baked into them
  const src = document.createElement('canvas'); src.width = P.can.width; src.height = P.can.height;
  const sg = src.getContext('2d');
  sg.drawImage(P.can, 0, 0);
  if(P.glow && P.heat > 0){ sg.globalAlpha = P.heat; sg.globalCompositeOperation = 'lighter'; sg.drawImage(P.glow, 0, 0); }
  const mid = cut[(cut.length/2)|0];
  const blast = hulkWorld(P.x, P.y, P.ang, P.flip, mid.x - P.w/2, mid.y - P.h/2);
  const parts = [];
  for(const poly of [A.concat(cut.slice().reverse()), cut.concat(B.slice().reverse())])
    for(const pc of hulkPieces(src, P.w, P.h, P.k, poly, [cut])){
      pc.at = hulkWorld(P.x, P.y, P.ang, P.flip, pc.cx - P.w/2, pc.cy - P.h/2);
      parts.push(pc);
    }
  return {parts:parts, blast:blast};
}
// A section breaks in two at a later explosion; a small one ends in wreckage.
function hulkSplit(i){
  const Hk = HULKS[i], big = Math.max(Hk.w, Hk.h);
  const S = splitPiece(Hk);
  spawnFireball(S.blast.x, S.blast.y, big*0.35 + 6, 20);
  spawnDebris(S.blast.x, S.blast.y, 8, 255,220,170, 200,110,50, false);
  sndDeath(S.blast.x, 0.4, S.blast.y);
  HULKS.splice(i, 1);
  for(const pc of S.parts){
    const dx = pc.at.x - S.blast.x, dy = pc.at.y - S.blast.y, dl = Math.hypot(dx, dy) || 1;
    const push = 0.08 + 0.14*Math.random();
    const vx = Hk.vx + dx/dl*push - (pc.at.y - Hk.y)*Hk.spin, vy = Hk.vy + dy/dl*push + (pc.at.x - Hk.x)*Hk.spin;
    const spin = Hk.spin + (Math.random()-0.5)*0.006;
    // small enough: it becomes wreckage that can be hit and that rams
    if(Math.max(pc.w, pc.h) < HULK_SPLIT_MIN) wreckFrom(pc, pc.at.x, pc.at.y, Hk.ang, Hk.flip, vx, vy, spin*3, Hk.heat);
    else pushHulk(pc, pc.at.x, pc.at.y, Hk.ang, Hk.flip, vx, vy, spin, Hk.fac, Hk.gen + 1);
  }
}
// Wreckage from a broken ship: the usual debris, but cut from her own
// picture, flying free, and with a fuse - it goes on breaking up in small
// explosions until nothing is left (Silvio, v183).
function wreckFrom(pc, x, y, ang, flip, vx, vy, spin, heat){
  const c = pc.can;
  pushDebris({key:null, can:c, glow:pc.glow, sc:1/pc.k, gen:1, sw:c.width, sh:c.height, sx:0, sy:0,
    hp:DEBRIS_HP, maxHp:DEBRIS_HP, ang:ang, flip:flip, rotS:spin,
    x:x, y:y, vx:vx, vy:vy, out:null, heat:Math.max(0.3, heat||0), ember:0, inert:true,
    w:pc.w, h:pc.h, k:pc.k, fuse: fc + Math.round(TICK_HZ*(1.5 + Math.random()*4))});
}
const WRECK_MIN = 12;             // wreckage smaller than this goes in its last blast
// One of those pieces of wreckage comes apart (from updateDebris()).
function wreckSplit(i){
  const d = debris[i];
  if(Math.max(d.w, d.h) < WRECK_MIN){ breakDebris(i); return; }
  const P = {can:d.can, glow:d.glow, w:d.w, h:d.h, k:d.k, x:d.x, y:d.y, ang:d.ang, flip:d.flip, heat:d.heat};
  const S = splitPiece(P);
  spawnFireball(S.blast.x, S.blast.y, Math.max(d.w, d.h)*0.45 + 5, 18);
  spawnDebris(S.blast.x, S.blast.y, 6, 255,220,170, 200,110,50, false);
  sndDeath(S.blast.x, 0.25, S.blast.y);
  debris.splice(i, 1);
  for(const pc of S.parts){
    const dx = pc.at.x - S.blast.x, dy = pc.at.y - S.blast.y, dl = Math.hypot(dx, dy) || 1;
    const push = 0.15 + 0.25*Math.random();
    wreckFrom(pc, pc.at.x, pc.at.y, P.ang, P.flip, d.vx + dx/dl*push, d.vy + dy/dl*push,
              d.rotS + (Math.random()-0.5)*0.03, d.heat);
  }
}
function tickHulks(){
  for(let i=HULKS.length-1;i>=0;i--){
    const H = HULKS[i];
    H.x += H.vx; H.y += H.vy; H.ang += H.spin;          // nothing slows it
    if(H.heat > 0) H.heat = Math.max(0, H.heat - 1/(TICK_HZ*9));
    // gone only when it has flown off the field
    const span = Math.max(H.w, H.h);
    if(H.x < WX0-span-60 || H.x > WX1+span+60 || H.y < WY0-HUD_H-span-60 || H.y > WY1+span+60){ HULKS.splice(i, 1); continue; }
    // what still burns in it comes out at the broken edges
    if(H.edge.length && H.heat > 0.15 && fc % 5 === i % 5){
      const p = H.edge[(Math.random()*H.edge.length)|0];
      const at = hulkWorld(H.x, H.y, H.ang, H.flip, p.x, p.y);
      const a = Math.random()*Math.PI*2, sp = 0.08 + Math.random()*0.2;
      const hot = Math.random() < H.heat*0.6;
      PARTS.push({type: hot ? 'dfl' : 'dsmk', free:true, x:at.x, y:at.y,
                  vx: H.vx + Math.cos(a)*sp, vy: H.vy + Math.sin(a)*sp,
                  life: hot ? 20 : 110, ml: hot ? 20 : 110,
                  r0: hot ? 2 : 2.5, r1: hot ? 7 : 9, al: 0.22});
    }
    if(fc >= H.next) hulkSplit(i);
  }
}
function H_FIELD(){ return H; }
function drawHulks(){
  for(const Hk of HULKS){
    ctx.save();
    ctx.translate(Hk.x, Hk.y);
    ctx.rotate(Hk.ang);
    if(Hk.flip) ctx.scale(-1, 1);
    ctx.drawImage(Hk.can, -Hk.w/2, -Hk.h/2, Hk.w, Hk.h);
    if(Hk.heat > 0.02){
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, Hk.heat*1.1);
      ctx.drawImage(Hk.glow, -Hk.w/2, -Hk.h/2, Hk.w, Hk.h);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
}
// How a nozzle burns, given the damage (thruster t of ship e, index i).
function dmgThrust(e, t, i){
  if(!e) return 1;
  // dying: the engines are dead, a last cough now and then
  if(e.rollT != null) return dmgSeed(((fc/6)|0) + i*7) > 0.95 ? 0.25 : 0;
  let k = 1;
  const en = e.subs ? e.subs.find(function(s){ return s.id==='engines'; }) : null;
  if(en){
    if(en.dead){
      // out: a faint afterglow, and a spark now and then
      k = 0.10 + (dmgSeed(((fc/5)|0) + i*7) > 0.93 ? 0.35 : 0);
      return k;
    }
    const lost = 1 - Math.max(0, en.hp)/en.maxHp;
    if(lost > 0.05) k *= 1 - lost*0.65*dmgSeed(((fc/3)|0) + i*11);
  }
  const D = e.dm;
  if(D && D.gashes.length){
    for(const gs of D.gashes){
      if(Math.hypot(gs.u - t.dx, gs.v - t.dy) < DMG_NEAR_ENGINE*2){
        // sputtering: now low, now gone for a moment
        const r = dmgSeed(((fc/4)|0) + i*13 + gs.sd);
        k *= r < 0.22 ? 0.08 : (0.55 + 0.45*r);
        break;
      }
    }
  }
  return k;
}
