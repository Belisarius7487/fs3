// ── DRAW ─────────────────────────────────────────────────────
function draw(){
  // The scale transform used to be set once at startup. If the context is
  // lost and restored, or if a frame throws between save and restore, that
  // single setup is gone for good and every later frame draws unscaled into
  // the top left corner while the clear below misses the rest of the buffer.
  // Re-establishing both every frame turns that into one dropped frame.
  // restore() on an empty stack is defined as a no-op, so draining is safe.
  for(let i = 0; i < 8; i++) ctx.restore();
  // v208: the shake is part of the camera's base (camScreen), so the
  // field, the 3D ships and the overlays all shake together
  CAM_SHX = 0; CAM_SHY = 0;
  if(shakeT>0){
    const k = shakeMag*(shakeT>12?1:shakeT/12);
    CAM_SHX = (Math.random()-0.5)*k; CAM_SHY = (Math.random()-0.5)*k;
  }
  camScreen();
  // Nuclear reset: jeder Frame startet sauber
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  ctx.shadowBlur=0;
  ctx.shadowColor='transparent';
  ctx.lineWidth=1;
  ctx.setLineDash([]);
  if(DIAG_TRACE) diagTraceStart();
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  // F104 (v306): keeps the browser's graphics process from stalling once a second
  if(GS==='playing' && typeof fxKeepAlive==='function') fxKeepAlive();
  // F104 (v307): first-time work of a mission, in the dark picture of the fade-in
  if(GS==='playing' && typeof WARM_DUE !== 'undefined' && WARM_DUE) missionWarm();
  if(GS==='title' && typeof titleWarm==='function') titleWarm();   // v647
  if(GS==='playing' && subspaceOn()) drawSubspace();
  else { drawNebula(); drawStars(); drawBodies(); }   // v213: the stars behind the planets

  // v354: the title sequence runs over the same sky, before the start screen
  if(GS==='title' && typeof introOn==='function' && introOn()){ drawIntro(); return; }
  // v358 (Silvio): while the bar is still running the start screen must not
  // already invite a key - the game is not loaded yet and nothing happens.
  // Only the sky is shown under the bar.
  if(GS==='title' && typeof f3dBoxUp==='function' && f3dBoxUp()){
    // v359: the same veil the start screen lays over the sky, so it does not
    // darken all at once the moment the bar goes away.
    const lv = ctx.createLinearGradient(0, 0, 0, H);
    lv.addColorStop(0.00, 'rgba(0,0,8,0.20)');
    lv.addColorStop(0.45, 'rgba(0,0,8,0.42)');
    lv.addColorStop(1.00, 'rgba(0,0,8,0.78)');
    ctx.fillStyle = lv; ctx.fillRect(0, 0, W, H);
    if(typeof f3dPreloadBar==='function') try{ f3dPreloadBar(); }catch(ep){}
    return;
  }
  if(GS==='title' && ARK_DEMO){ arkDemo(); return; }
  if(GS==='title'){drawTitle(); if(typeof f3dPreloadBar==='function') try{ f3dPreloadBar(); }catch(ep){} return;}
  if(GS==='gameover'){drawGO();return;}
  if(GS==='arkend'){drawArkEnd();return;}

  const loaded=imgsLoaded+nebsLoaded;
  if(loaded<TOTAL){
    ctx.fillStyle=TH('text');ctx.font=thValue(16, false);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('Loading... '+loaded+'/'+TOTAL,W/2,H/2);return;}



  // v208: from here on the field is drawn through the camera (world units)
  camOn();
  // M25: the bombardment of a planet goes under the hulls, so the shot
  // leaves the ship on her far side.
  // F136 (M26): the jump nodes lie behind everything on the field, so a
  // ship warping out inside one is drawn in front of its cage.
  try{ if(typeof drawJumpNodes==='function') drawJumpNodes(); }catch(ej){}
  try{ if(typeof drawBombard==='function' && MESS !== 'nobeam') drawBombard(); }catch(eb){}
  // v201 (Silvio's layer order): the shots go over the ships now - capital
  // ships, then small craft, then shots. What a turret on the far flank
  // fires is drawn here, under the hulls, until it is clear of its ship.
  drawShots(true);

  // Warp vortex with a null check and try/catch
  // Sorted by footprint so capital ships sit behind fighters. Residual
  // overlap then reads as depth instead of two hulls clipping.
  const SHIPS_ON_FIELD = (allies.length ? enemies.concat(allies) : enemies.slice())
    .sort(function(a,b){
      const ia=IMGS[a.img], ib=IMGS[b.img];
      const fa=ia?ia.width*a.sc*ia.height*a.sc:0;
      const fb=ib?ib.width*b.sc*ib.height*b.sc:0;
      return fb-fa;
    });
  // F97 (v280): cargo held by a ship is drawn right after her, whatever its
  // own size - with her in one batch and her depth buffer, between her arms
  // (F47). A container drawn larger (F94) sorted ahead of its Poseidon.
  if(typeof f3dCargoHost === 'function'){
    const _held = SHIPS_ON_FIELD.filter(function(e){ const h = f3dCargoHost(e); return h && SHIPS_ON_FIELD.indexOf(h)>=0; });
    for(const c of _held){
      SHIPS_ON_FIELD.splice(SHIPS_ON_FIELD.indexOf(c), 1);
      SHIPS_ON_FIELD.splice(SHIPS_ON_FIELD.indexOf(f3dCargoHost(c))+1, 0, c);
    }
  }
  // Vortices of ships no longer on the field (a portal still closing).
  // F92 (v276): those of small craft are drawn after the hulls instead.
  const _onField = new Set(SHIPS_ON_FIELD);
  const _warpOk = !!(WARP_IMG&&WARP_IMG.complete&&WARP_IMG.naturalWidth>0);
  if(_warpOk){
    try{ drawFsPortals(function(p){ return !_onField.has(p.e) && !f3dFront(p.e); }); }catch(ep){ ctx.restore(); ctx.globalAlpha=1; }
  }

  // Beam rays under every hull: a ship lies on top of the beam that
  // hits it, which reads as the beam running through her.
  // v259 (F76): a beam between two ships drawn from their models is not
  // drawn here but in 3D with them (f3dBeamPass); this collects them.
  if(typeof f3dBeamFrame === 'function') f3dBeamFrame();
  for(const e of SHIPS_ON_FIELD){
    try{ drawBeamRays(e); }catch(eb){ ctx.restore(); }
  }
  ctx.globalAlpha=1;

  // Wreckage sits behind the ships: it is scenery that bites, not a unit.
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  drawDebris();

  // State-Reset vor Enemy-Render
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  // v196: capital ships with a 3D model are drawn from their model
  // (59_field3d.js), with their vortex and thrusters under them and their
  // damage, marks and bars on top. v202: in the loop's order - the 3D
  // ships between two sprite ships go in one batch, so a model is no
  // longer under every sprite (Typhon and Arcadia, M11).
  let F3D_DONE = null, _f3seg = [];
  try{ if(typeof f3dFieldPrep === 'function') F3D_DONE = f3dFieldPrep(SHIPS_ON_FIELD); }catch(e3){ F3D_DONE = null; }
  const _f3flush = function(){
    if(!_f3seg.length) return;
    try{ f3dFlush(_f3seg); }catch(ef){ ctx.restore(); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over'; }
    _f3seg = [];
  };
  // v204: the 3D debris of a ship that broke up keeps her place in this
  // order (Silvio: M11, the Typhon's pieces went behind the Arcadia)
  const _hk = (typeof f3dHulksOn === 'function' && f3dHulksOn()) ? F3D_HULKS.slice().sort(function(a,b){ return b.fp - a.fp; }) : [];
  let _hi = 0;
  const _fpOf = function(o){ const im = IMGS[o.img]; return im ? im.width*o.sc*im.height*o.sc : 0; };
  for(const e of SHIPS_ON_FIELD){
    if(_hi < _hk.length){
      const fpe = _fpOf(e);
      while(_hi < _hk.length && _hk[_hi].fp >= fpe) _f3seg.push({hulk: _hk[_hi++]});
    }
    const _f3 = F3D_DONE && F3D_DONE.get(e);
    if(_f3){
      // F92 (v276): a small craft starts a batch of its own, so her vortex
      // is not drawn under the capital hulls of the same batch.
      // F106 (v290): so does a ship whose vortex shows - else her vortex is
      // drawn before the batch and a larger hull of the same batch covers
      // it (M15: Sigma jumping out at the Pinnacle's stern).
      if(f3dFront(e) ? _f3seg.some(function(s){ return s.hulk || !f3dFront(s.e); })
                     : ((e.warp > 0 || e.warpOut > 0) && _f3seg.some(function(s){
                         // not away from what is docked to her: one jump, one batch (F97, F100)
                         return s.hulk || !(s.e === e.dockedTo || s.e === e.carrier || s.e.dockedTo === e || s.e.carrier === e); }))) _f3flush();
      _f3seg.push(_f3); continue;
    }
    _f3flush();
    try{ drawVortexOf(e); }catch(ev){ ctx.restore(); ctx.globalAlpha=1; }
    ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
    try{
    // Ship only visible once the vortex is fully open (phase 2 and 3)
    // wAlpha carries the fade in from the vortex. It used to be
    // wiped out one line later by globalAlpha=1,
    // which is why ships used to pop in.
    var wAlpha=1;
    // FreeSpace style: the hull slides through the vortex and is cut off
    // where it has not come through yet. Nothing else is drawn until the
    // jump is over.
    fsTrack(e);
    const fgs = fsWarp(e);
    if(fgs){
      if(!fgs.vis) continue;
      ctx.save();
      fsWarpClip(fgs);
      ctx.translate(fgs.dx, fgs.dy);
      drawThrusters(e.img,e.x|0,e.y|0,e.sc,e.flip,e.faction,fgs.out?1:0.6,e.ang||0,e);
      drawShipE(e,e.x|0,e.y|0,e.sc,e.flip,e.ang||0);
      ctx.restore();
      warpBeamOrbs(e, fgs);
      continue;
    }
    if(e.warp>0){
      var mWw=e.warpMax||100;
      var elW=mWw-e.warp;
      if(elW<mWw*0.40) continue;                 // vortex not open yet
      if(elW<mWw*0.60) wAlpha=(elW-mWw*0.40)/(mWw*0.20);
    } else if(e.warpOut>0){
      // Reversed sequence: vortex opens, ship disappears into it
      var mWo=e.warpMax||100;
      var elO=mWo-e.warpOut;
      if(elO>mWo*0.60) continue;                 // ship has gone through
      if(elO>mWo*0.40) wAlpha=1-(elO-mWo*0.40)/(mWo*0.20);
    }
    ctx.globalAlpha=wAlpha;
    // No damage blink. The hull bar already carries that information.
    if(e.type==='asteroid'){
      const r=AST_R*e.sc;
      // F104 (v298): nothing is drawn that the camera does not see - every
      // rock (with its clipped light) and ship used to be drawn wherever it
      // was, and the browser's graphics side was busy 70-95 % of the time
      // (Silvio's Brave trace, M6)
      if(!camSees(e.x, e.y, r*1.6 + 12)){ ctx.globalAlpha=1; continue; }
      if(e.tex==null) e.tex=(Math.random()*AST_VARIANTS)|0;
      const t=AST_TEX[e.tex];
      if(t){
        const d=r/t.R*t.S;
        ctx.save();
        ctx.translate(e.x|0,e.y|0); ctx.rotate(e.rot);
        ctx.drawImage(cardPic(t.c), -d/2, -d/2, d, d);
        ctx.restore();
        drawRockLight(e, r);
      }
    }else{
      { const im=IMGS[e.img], rr=im ? Math.max(im.width, im.height)*e.sc*0.9 + 80 : 240;
        if(!camSees(e.x, e.y, rr)){ ctx.globalAlpha=1; continue; } }   // F104 (v298)
      drawThrusters(e.img,e.x|0,e.y|0,e.sc,e.flip,e.faction,e.warp>0?0.35:1,e.ang||0,e);
      drawShipE(e,e.x|0,e.y|0,e.sc,e.flip,e.ang||0);
      drawShipTop(e);
    }
    ctx.globalAlpha=1;
    }catch(ee){ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}}
  while(_hi < _hk.length) _f3seg.push({hulk: _hk[_hi++]});
  _f3flush();
  // F92 (v276): closing vortices of small craft already gone, over the hulls.
  if(_warpOk){
    try{ drawFsPortals(function(p){ return !_onField.has(p.e) && f3dFront(p.e); }); }catch(ep){ ctx.restore(); ctx.globalAlpha=1; }
  }
  ctx.shadowBlur=0;ctx.shadowColor='transparent';
  // F204: beams on small ships, over every hull
  for(const e of SHIPS_ON_FIELD){
    try{ drawBeamRays(e, false, true); }catch(eb){ ctx.restore(); }
  }
  ctx.globalAlpha=1;
  if(MESS !== 'nofx') drawShots(false);
  try{ cmDraw(); }catch(ec){ ctx.restore(); }   // F240

  if(!FILM) try{                            // v644: no player to be seen
    drawHoldRing();
    {
      const _pf=player.flip||false;
      const _js=jumpScale();
      if(_js>=1){
        drawThrusters(player.ship,player.x|0,player.y|0,playerSc(),_pf,'terran',
          playerThrust(),
          player.ang||0);
      }
      // A Ptah nobody can see is drawn faint (v170). Not a Mara in
      // disguise: she is in plain sight, only taken for one of theirs.
      if(player.ship===PTAH_HULL && !playerSeen()) ctx.globalAlpha = 0.45 + 0.1*Math.sin(fc*0.1);
      // v203: her model (59_field3d.js). F103 stage 4 (v313): there is no
      // sprite to fall back on any more - until her model is there she is
      // not drawn.
      if(typeof f3dPlayer === 'function') f3dPlayer(player.ship,player.x|0,player.y|0,playerSc()*_js,_pf,player.ang||0);
      ctx.globalAlpha = 1;
      if(_js>=1) drawPlayerShield();
      if(SHV.length) shvDrawFree();     // F259
      drawJumpVortex();
    }
  }catch(ep2){ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
  // F63/F70 (v258): hull-bound effects drawn at her depth (hullFxView)
  if(typeof hullFxView==='function') hullFxView(true);
  try{ if(MESS !== 'nofx') drawParts(); }catch(ep){}
  try{ if(typeof drawFxAnims==='function' && MESS !== 'nofx') drawFxAnims(); }catch(ef){ ctx.restore(); }
  try{ if(typeof drawDust==='function') drawDust(); }catch(ed){ ctx.restore(); }   // F226   // v216: FS explosions
  if(typeof hullFxView==='function') hullFxView(false);
  // v275 (F89): the Phidias drones' repair beams, over the hull they work on
  try{ if(typeof drawRepairBeams==='function') drawRepairBeams(); }catch(er){ ctx.restore(); }
  if(FILM){                                 // v644: nothing over the field
    drawBombPortals(); drawShocks();
    camScreen(); drawNebulaFog();
    ctx.setTransform(RES_X, 0, 0, RES_Y, 0, 0);
    tickFps();
    if(paused) drawPaused();
    return;
  }
  // Fadenkreuz an Mausposition (v208: on the screen, where the pointer is)
  camScreen();
  const mx=(MOUSE.scr?MOUSE.sx:w2sX(MOUSE.x))|0,my=(MOUSE.scr?MOUSE.sy:w2sY(MOUSE.y))|0;
  ctx.strokeStyle=MOUSE.down?'rgba(255,255,100,0.9)':'rgba(0,255,136,0.7)';
  ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(mx-10,my);ctx.lineTo(mx+10,my);ctx.stroke();
  ctx.beginPath();ctx.moveTo(mx,my-10);ctx.lineTo(mx,my+10);ctx.stroke();
  ctx.beginPath();ctx.arc(mx,my,4,0,Math.PI*2);ctx.stroke();

  // The two full-screen flashes that used to sit here are gone (Silvio,
  // v220). They were set in hullHit() and shieldHit(), which also make the
  // sparks at the point of impact - and those are called wherever anything
  // is hit, an enemy or a rammed asteroid included. So the screen lit up
  // when the player HIT something, not only when she was hit, which is the
  // flickering he reported even in a fight he was taking no damage in.
  // Asked whether to keep it for her own hits alone, he chose to have it
  // out altogether. A hit still shows: the bars above, the sparks at the
  // point of impact, and the shield lighting up on her own hull.

  // HUD IMMER — State garantiert sauber
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  ctx.shadowBlur=0;
  // Haze and interference sit over ships and wreckage. Pickups and
  // messages go on top of them, so nothing is lost in the murk that the
  // player has no way to shoot at.
  // v208: what lies on the field through the camera, the haze and the
  // interference on the screen
  camOn();
  drawBombPortals();
  drawShocks();
  camScreen();
  drawNebulaFog();
  camOn();
  try{ drawAwacsRings(); }catch(ea){ ctx.restore(); }
  camScreen();
  drawEmpWarn();
  drawEmpFX();
  camOn();
  camScreen();
  drawTicketMsgs();
  drawSubMsgs();
  try{ drawTargetMarks(); }catch(et){}   // v210: brackets, lock, lead
  try{ drawOffscreen(); }catch(eo){}
  if(whiteOut>0){ ctx.fillStyle='rgba(255,250,235,'+Math.min(0.85, whiteOut/WHITEOUT_T).toFixed(3)+')';
                  ctx.fillRect(0, HUD_H, W, H-HUD_H); }
  // The shake must not reach the instruments, so the transform is put
  // back before the strip is drawn.
  ctx.setTransform(RES_X, 0, 0, RES_Y, 0, 0);
  if(MESS !== 'nohud') drawHUD();                        // measuring run (62_perf.js)
  drawPtsMsgs();                          // F234: in the bar
  // Blackout is drawn over the strip rather than skipping it, so the
  // instruments visibly fail instead of quietly disappearing.
  drawEmpHudGlitch();
  // F89: no countdown row - the corners of the ship run grey instead
  drawPlogCard();
  drawFieldBanner();
  tickFps();
  drawFps();
  drawObjCount();
  drawWaveTitle();
  drawSettings();
  drawBriefing();                         // F148
  // Opening the settings pauses the game, so without this the pause
  // notice printed straight across the panel it had just opened.
  if(paused && !settingsOpen && !briefOpen) drawPaused();
  drawDiag();
}

// ── DIAGNOSTIC READ-OUT (&diag=1) ────────────────────────────
// Off unless the address says so, and meant to be taken out again once the
// rectangles (F4) are understood.
//
// It exists because the numbers that would settle that question live in
// Silvio's browser, not here: it never happens in the check environment,
// and three explanations have been measured and disproved. Reading them out
// of the console was the obvious route and is closed to him - Chrome blocks
// pasting until a phrase is typed, and a one-line dump is not something to
// retype by hand. So the figures are drawn into the picture instead: he
// presses P when a rectangle shows, and photographs it.
//
// Screen space, top left under the bar, on a plate so it stays readable
// over a bright nebula.
const DIAG_ON = (typeof location !== 'undefined') && /[?&]diag=[12]/.test(location.search || '');
// &diag=2 also watches a frame as it is drawn and names whatever puts a
// large rectangle on the screen that does not cover it. That is the shape
// of Silvio's F4: measured off his marked screenshot it is about 800 wide
// and 460 high in WORLD units, which is to say a W x H rectangle drawn
// under the camera instead of on the screen. Every candidate read out of
// the code so far resets to screen space properly, so the one that does not
// has to name itself on his machine - it never happens here.
const DIAG_TRACE = (typeof location !== 'undefined') && /[?&]diag=2/.test(location.search || '');
let DIAG_HITS = [];
function diagTraceStart(){
  const CW = CVS.width, CH = CVS.height, area = CW*CH;
  DIAG_HITS = [];
  const fr = ctx.fillRect, di = ctx.drawImage;
  const note = (kind, x, y, w, h, what) => {
    const m = ctx.getTransform();
    const dx = m.a*x + m.c*y + m.e, dy = m.b*x + m.d*y + m.f;
    const dw = Math.abs(m.a*w), dh = Math.abs(m.d*h);
    if(dw*dh < area*0.03 || dw*dh > area*0.98) return;      // tiny, or the whole screen
    if(dx <= 1 && dy <= 1 && dx + dw >= CW - 1 && dy + dh >= CH - 1) return;
    const line = kind + ' ' + Math.round(dx) + ',' + Math.round(dy) + ' '
                 + Math.round(dw) + 'x' + Math.round(dh)
                 + ' k' + (Math.round(m.a*100)/100) + ' ' + String(what).slice(0, 22);
    if(DIAG_HITS.indexOf(line) < 0 && DIAG_HITS.length < 6) DIAG_HITS.push(line);
  };
  ctx.fillRect = function(x, y, w, h){ note('fill', x, y, w, h, ctx.fillStyle); return fr.apply(ctx, arguments); };
  ctx.drawImage = function(){ const a = arguments;
    if(a.length === 5) note('img', a[1], a[2], a[3], a[4], a[0] && (a[0].id || a[0].tagName));
    else if(a.length === 9) note('img', a[5], a[6], a[7], a[8], a[0] && (a[0].id || a[0].tagName));
    return di.apply(ctx, arguments); };
  ctx._diagOff = function(){ ctx.fillRect = fr; ctx.drawImage = di; ctx._diagOff = null; };
}
function drawDiag(){
  if(!DIAG_ON) return;
  const L = [];
  const n = v => (v == null ? '-' : (typeof v === 'number' ? Math.round(v*100)/100 : v));
  const sz = o => o ? (o.width + 'x' + o.height) : '-';
  try{
    L.push('W/H        ' + W + 'x' + H);
    L.push('canvas     ' + CVS.width + 'x' + CVS.height);
    L.push('css        ' + CVS.clientWidth + 'x' + CVS.clientHeight);
    L.push('window     ' + innerWidth + 'x' + innerHeight + '  dpr ' + n(devicePixelRatio));
    L.push('RES        ' + n(RES_X) + ' / ' + n(RES_Y) + '   ECOres ' + n(ECO && ECO.res));
    L.push('CAM        ' + n(CAM.x) + ',' + n(CAM.y) + '  z ' + n(CAM.z));
    L.push('shake      ' + n(CAM_SHX) + ',' + n(CAM_SHY));
    L.push('neb        dark ' + n(jumpDark())
           + '  cur ' + n(nebCur) + ' ' + sz(NEBS[nebCur])
           + '  nxt ' + n(nebNxt) + ' ' + sz(NEBS[nebNxt]));
    L.push('f3d        ok ' + (F3D.ok === null ? '?' : (F3D.ok ? 'Y' : 'n'))
           + '  can ' + sz(F3D.can)
           + (F3D.err ? ('  err ' + String(F3D.err).slice(0, 40)) : ''));
    L.push('state      ' + GS + '  wave ' + n(wave) + '  waveCd ' + n(waveCd)
           + '  mod ' + n(waveMod));
  }catch(e){ L.push('diag failed: ' + String(e && e.message || e).slice(0, 60)); }
  if(DIAG_TRACE){
    if(ctx._diagOff) ctx._diagOff();
    L.push('--- large rectangles that do not cover the screen ---');
    if(!DIAG_HITS.length) L.push('   none this frame');
    for(const h of DIAG_HITS) L.push('   ' + h);
  }

  ctx.save();
  camScreen();
  ctx.font = thValue(11);
  let w = 0;
  for(const t of L) w = Math.max(w, ctx.measureText(t).width);
  const x = 12, y = HUD_H + 12, pad = 8, lh = 14;
  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(x, y, w + pad*2, L.length*lh + pad*2);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w + pad*2, L.length*lh + pad*2);
  ctx.fillStyle = '#9fe8c0';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  for(let i = 0; i < L.length; i++) ctx.fillText(L[i], x + pad, y + pad + i*lh);
  ctx.restore();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
}

// Everything that goes on a ship after her hull: marks, hull bar, shields,
// subsystems and her own beams. The sprite loop and the 3D ships (v196)
// both use it.
// The shots of both sides (v201: out of draw()). under: only those fired
// from a far flank that are still over the ship that fired them.
function shotUnder(b){
  const e = b.hidE;
  if(!e) return false;
  if(e.dead || (allies.indexOf(e) < 0 && enemies.indexOf(e) < 0) ||
     !onHullAt(e, b.x, b.y)){ b.hidE = null; return false; }
  return true;
}
// v260 (F76 step 3): rounds still rising from a turret are drawn at their
// depth (shotsView, 57_turrets.js); b.x, b.y are where they are drawn
// while the shots are drawn, and shotUnder() tests that point.
function drawShots(under){
  if(typeof shotsView === 'function') shotsView(true);
  // F104 (v305): the bolts' glows are collected (drawLaser, FXB.live) and
  // drawn in one call. A missile or bomb is still drawn in 2D: what was
  // collected before it is put out first (fxbFlush), so the order on the
  // screen stays the order of the lists.
  const gl = typeof fxbOn === 'function' && fxbOn();
  if(gl){ fxbBegin(); FXB.live = true; }
  try{ drawShotsAt(under); } finally {
    if(gl){ FXB.live = false; try{ fxbFlush(); }catch(eg){ FXB.ok = false; } }
    if(typeof shotsView === 'function') shotsView(false);
  }
}
// The painted parts of missiles and bombs (F247, v646; why: 61_glow.js)
const ORD_PLUME = {};
let BOMB_BALL = null;
function ordPlume(col){                // the exhaust: a wedge, its tip at the left
  if(ORD_PLUME[col]) return ORD_PLUME[col];
  if(typeof document === 'undefined') return null;
  const c = stillCanvas(48, 12);
  const g = c.getContext('2d'), gr = g.createLinearGradient(64, 0, 0, 0);
  gr.addColorStop(0,'#ffffff'); gr.addColorStop(0.35, col); gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(48, 0); g.lineTo(0, 6); g.lineTo(48, 12); g.closePath(); g.fill();
  return (ORD_PLUME[col] = c);
}
function bombBall(){                   // lit from the upper left
  if(BOMB_BALL || typeof document === 'undefined') return BOMB_BALL;
  const c = stillCanvas(64, 64);
  const g = c.getContext('2d'), gr = g.createRadialGradient(22.4, 22.4, 0, 32, 32, 32);
  gr.addColorStop(0,'#445566'); gr.addColorStop(1,'#111122');
  g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 32, 0, Math.PI*2); g.fill();
  return (BOMB_BALL = c);
}
function drawShotsAt(under){
  for(const b of pBullets){
    if(shotUnder(b) !== under) continue;
    if(!camSees(b.x, b.y, 220)) continue;     // F104 (v298): off the screen
    if(!b.sec){
      // Laser: the weapon's own colours (v161: every side, every gun),
      // drawn with trail, core and sparks, see drawLaser().
      const rc = raceCol(b.fac);
      const aCore = b.col || (b.ally ? rc.core : '#ccff88');
      const aGlow = b.glow || (b.ally ? rc.glow : 'rgba(180,255,80,0.3)');
      drawLaser(b, aCore, aGlow, hotOf(aCore));
    } else if(b.sec){
      // The race's colour around the ordnance: an escort's by its side,
      // the player's by the hull he flies (Silvio, v161).
      const oc = raceCol(b.ally ? b.fac : shipFac(player.ship));
      if(typeof FXB !== 'undefined' && FXB.live) fxbFlush();   // F104 (v305): the bolts before it first
      if(b.type==='missile'){
        // v216: the FS trail behind it (drawTrail, 63_fxanim.js)
        if(typeof drawTrail==='function') try{ drawTrail(b, (b.w||10)*0.5*ordG()); }catch(et){}
        // Missile: metallic body plus engine glow, drawn along its flight
        // direction (Silvio, v187: it always pointed to the right).
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        { const G=ordG(); ctx.scale(G, G); }   // v209: see ordG()
        const hw=b.w/2;
        // Engine glow at the tail, in the race's colour
        ctx.fillStyle=oc.glow;
        ctx.beginPath();ctx.ellipse(-hw,0,7,5,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=oc.core;
        ctx.beginPath();ctx.ellipse(-hw,0,3,2,0,0,Math.PI*2);ctx.fill();
        // Body
        ctx.fillStyle='#aabbcc';
        ctx.fillRect(-hw+4,-2,b.w-6,4);
        // Nose
        ctx.fillStyle='#dd4422';
        ctx.beginPath();ctx.moveTo(hw,0);
        ctx.lineTo(hw-6,-2);ctx.lineTo(hw-6,2);
        ctx.closePath();ctx.fill();
        // Fins
        ctx.fillStyle='#8899aa';
        ctx.fillRect(-hw+4,-4,5,2);
        ctx.fillRect(-hw+4,2,5,2);
        ctx.restore();
      } else {
        // Bomb: dark sphere with a pulsing warning glow
        const pulse=0.5+0.5*Math.sin(fc*0.25);
        const br=b.w/2*ordG();          // v209: see ordG()
        // Outer warning ring, in the race's colour
        ctx.globalAlpha=0.3+pulse*0.5;
        ctx.strokeStyle=oc.core;
        ctx.lineWidth=2*ordG();
        ctx.beginPath();ctx.arc(b.x,b.y,br+(4+pulse*4)*ordG(),0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=1;
        // Bomb body
        radSpot(bombBall(), b.x, b.y, br);
        // Warn-Indikator (blinkt)
        ctx.fillStyle='rgba(255,'+(Math.floor(pulse*80))+',0,'+(0.6+pulse*0.4)+')';
        ctx.beginPath();ctx.arc(b.x,b.y,br*0.35,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ffffff';
        ctx.beginPath();ctx.arc(b.x-br*0.25,b.y-br*0.25,br*0.1,0,Math.PI*2);ctx.fill();
      }
    } else {
      }
  }

  for(const b of eBullets){
    if(shotUnder(b) !== under) continue;
    if(!camSees(b.x, b.y, 220)) continue;     // F104 (v298): off the screen
        const bx=b.x|0, by=b.y|0;
    if(b.kind){
      if(typeof FXB !== 'undefined' && FXB.live) fxbFlush();   // F104 (v305): the bolts before it first
      const ang=Math.atan2(b.vy,b.vx), G=ordG();   // v209: see ordG()
      // Missiles and bombs in the colour of the race (Silvio, v161):
      // Shivans red, Terrans - the NTF among them - blue, Vasudans yellow.
      const race=raceOf(b.faction);
      const shiv=race==='shivan', vas=race==='vasudan';
      const body=shiv?'#ffb0a0':(vas?'#ffe2a8':'#c8e4ff');
      const glow=shiv?'rgba(255,60,0,0.5)':(vas?'rgba(255,160,40,0.5)':'rgba(70,160,255,0.5)');

      // Halo underneath the ordnance so it never blends into a nebula.
      // Drawn unrotated and additively, then the body goes on top.
      // F190 (Silvio: the Cain's missiles looked unlike the Orion's): under the
      // new look a missile has no soft halo and sheds no soft sparks - the
      // motor sparks of trailFeed are the same for every side. Bombs keep it.
      const _soft = !(typeof HITFX_NEW !== 'undefined' && HITFX_NEW && b.kind !== 'bomb');
      const halo=(b.kind==='bomb'?2.6:1.9)*b.w*G*(0.92+0.08*Math.sin(fc*0.5));
      if(_soft){
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      try{
        radSpot(radSprite('ord|'+(shiv?'s':(vas?'v':'t')), 0, [
          [0, shiv?'rgba(255,190,150,0.85)':(vas?'rgba(255,225,160,0.85)':'rgba(190,220,255,0.85)')],
          [0.30, shiv?'rgba(255,90,40,0.45)':(vas?'rgba(255,150,40,0.45)':'rgba(70,150,255,0.45)')],
          [1,'rgba(0,0,0,0)']]), bx, by, halo);
      }catch(ex){}
      ctx.restore();
      }

      // v216: the FS trail behind a missile (drawTrail, 63_fxanim.js)
      if(b.kind!=='bomb' && typeof drawTrail==='function') try{ drawTrail(b, b.w*0.5*G); }catch(et){}
      // Glowing sparks shed along the flight path
      if(_soft && fc%2===0){
        const sa=ang+Math.PI+(Math.random()-0.5)*0.8;
        const sp=0.6+Math.random()*1.4;
        PARTS.push({x:bx,y:by,vx:Math.cos(sa)*sp,vy:Math.sin(sa)*sp,
          life:(12+Math.random()*12)|0, ml:0,
          sz:(b.kind==='bomb'?2.2:1.5)+Math.random(),
          clr: shiv ? (Math.random()<0.5?'#ffdd99':'#ff7744')
             : vas  ? (Math.random()<0.5?'#ffffff':'#ffc860')
                    : (Math.random()<0.5?'#ffffff':'#88c8ff')});
      }

      ctx.save();
      ctx.translate(bx,by); ctx.rotate(ang); ctx.scale(G, G);
      // Exhaust plume trailing behind
      ctx.globalAlpha=0.75;
      const fl=ordPlume(shiv?'#ff8844':(vas?'#ffb040':'#7ab8ff'));
      if(fl) ctx.drawImage(cardPic(fl), -b.w*1.6, -b.h*0.30, b.w*1.2, b.h*0.60);
      // Rumpf
      ctx.globalAlpha=0.35; ctx.fillStyle=glow;
      ctx.beginPath(); ctx.ellipse(0,0,b.w*0.95,b.h*0.95,0,0,Math.PI*2); ctx.fill();
      ctx.globalAlpha=1; ctx.fillStyle=body;
      if(b.kind==='bomb'){
        ctx.beginPath(); ctx.arc(0,0,b.w*0.42,0,Math.PI*2); ctx.fill();
        // White hot core so the bomb reads instantly against any background
        ctx.fillStyle='#ffffff';
        ctx.beginPath(); ctx.arc(0,0,b.w*0.20,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='#ffffff'; ctx.lineWidth=1.6;
        ctx.globalAlpha=0.6+0.4*Math.sin(fc*0.35);
        ctx.beginPath(); ctx.arc(0,0,b.w*0.62,0,Math.PI*2); ctx.stroke();
        // Second, expanding warning ring
        const rr=b.w*(0.62+0.5*((fc%40)/40));
        ctx.globalAlpha=0.38*(1-((fc%40)/40));
        ctx.beginPath(); ctx.arc(0,0,rr,0,Math.PI*2); ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(b.w*0.62,0);
        ctx.lineTo(-b.w*0.35,-b.h*0.58);
        ctx.lineTo(-b.w*0.35, b.h*0.58);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle='#ffffff';
        ctx.beginPath();
        ctx.moveTo(b.w*0.34,0);
        ctx.lineTo(-b.w*0.12,-b.h*0.26);
        ctx.lineTo(-b.w*0.12, b.h*0.26);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha=1;
      continue;
    }
    // Bolts: the weapon's colours (v161). A round without any (freighter
    // guns, a hull without a loadout) takes its race's colour.
    const rc=raceCol(b.faction);
    const eCore=b.col||rc.core, eGlow=b.glow||rc.glow;
    drawLaser(b, eCore, eGlow, hotOf(eCore));
  }
}
function drawShipTop(e){
  if(FILM) return;                          // v644
  // Dying (v183): no bar, no name, no marks - she is done with, and the
  // player can see at once that it is time for the next target (Silvio).
  const _dying = e.rollT!=null;
  if(!_dying){
  drawHostileMark(e);
  drawTagMark(e);
  drawMissionMark(e);   // v253: DISABLE / DESTROY / PROTECT
  drawScorch(e);
  drawShield(e);
  drawScanRing(e);
  }

  // Freighters count too: transports, miners and hospital ships are
  // often what a mission is about, and how much hull they have left is
  // what decides how hard to fight for them.
  if(!_dying && (e.type==='cruiser'||e.type==='corvette'||e.type==='destroyer'||
     e.type==='boss'||e.type==='station'||e.type==='freighter')){
    const hbImg=IMGS[e.img];if(hbImg){
      var bwMult=(e.type==='boss'?0.75:(e.type==='destroyer'?0.55:
                 (e.type==='freighter'?0.80:0.70)));
      const bw=hbImg.width*e.sc*bwMult;
      const bx=(e.x-bw*.5)|0,by=(e.y-hbImg.height*e.sc*.5-6)|0;
      ctx.globalAlpha=1;
      // While the shield holds, the hull bar would sit at full and say
      // nothing. Show the shield instead, so the bar always tracks what
      // is actually being shot at.
      var showShield=(e.bShield>0);
      var hpRatio=showShield?Math.max(0,e.bShield/e.bShieldMax)
                            :Math.max(0,e.hp/e.maxHp);
      // Fill says condition, outline says side. One meaning per
      // channel, so a glance at the colour is never ambiguous.
      drawHullBlocks(e, bx, by, bw, hpRatio, showShield);
    }}
  ctx.globalAlpha=1;
  if(e.rollT!=null){ /* dying: nothing on her any more */ }
  // F65 (v258): behind a shield nothing gets through, so her reactors
  // are no target and are not shown.
  else if(e.bShield>0){ drawLuciShield(e); if(!e.invuln) drawReactors(e); }
  // In subspace the Lucifer has no shield, only her reactors (v170).
  else if(e.reactorOnly) drawReactors(e);
  // Our own ships carry no subsystem marks: the enemy does not aim at
  // them, and the player has nothing to do with them (Silvio, v166).
  else if(e.side!=='ally') drawSubsystems(e);
  drawBeams(e);
}

// The pause screen (F89, Silvio 23.10.2026): what the fight no longer
// spells out - the objectives with their state (open, complete, failed,
// partial), a running mission clock, any clock the mission has started, and
// under them a short log of the mission's messages and results.
const MLOG_COL = {open:null, done:'#4dff88', fail:'#ff5533', part:'#ffcc44'};
const MLOG_WORD = {open:'OPEN', done:'COMPLETE', fail:'FAILED', part:'PARTIAL'};
const MLOG_TONE = {info:'#7fd6ff', good:'#4dff88', bad:'#ff5533', part:'#ffcc44'};
function mlogClock(steps){ const s = Math.max(0, Math.floor(steps/TICK_HZ)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
// ── F148: THE BRIEFING BEFORE THE MISSION (Silvio, 25.11.2026) ──
// The one place where the orders are read in words, before anything is
// flying. A mission says what stands there itself (brief: {text, ziele}),
// so nothing that only comes up later can be given away here. The game is
// stopped while it stands - briefOpen counts as a panel - so the mission
// clock does not run (Silvio: "Wichtig ist natuerlich, dass waehrend der
// Zeit zwischen den Missionen [...] die Zeit nicht weiterzaehlt").
let briefDef = null;
function briefSet(def){
  briefDef = (def && def.brief && (def.brief.text || (def.brief.ziele||[]).length))
    ? {name:String(def.name||''), text:String(def.brief.text||''),
       arc:String(def.arc||def.era||'fs2'),
       ziele:(def.brief.ziele||[]).map(function(z){ return String(z).toUpperCase(); })}
    : null;
  briefOpen = !!briefDef;
  syncPause();
}
function briefClose(){
  if(!briefOpen) return false;
  briefOpen = false;
  syncPause();
  if(GS==='playing') mouseHold();
  syncCursor();
  return true;
}
// Break a line at spaces to a given width, in the font already set.
function briefWrap(txt, w){
  const out = [];
  for(const para of String(txt||'').split('\n')){
    let line = '';
    for(const word of para.split(/\s+/)){
      if(!word) continue;
      const t = line ? line + ' ' + word : word;
      if(line && ctx.measureText(t).width > w){ out.push(line); line = word; }
      else line = t;
    }
    if(line) out.push(line);
  }
  return out;
}
function drawBriefing(){
  if(!briefOpen || !briefDef || GS!=='playing') return;
  const pw = 560, pad = 18, headH = 44, rowH = 20, lineH = 16;
  const btnW = 120, btnH = 26;
  ctx.font = thValue(12, false);
  const body = briefWrap(briefDef.text, pw - 2*pad);
  const nObj = briefDef.ziele.length;
  const ph = headH + 14 + body.length*lineH + 18 + 14 + nObj*rowH + 14 + btnH + 14;
  const px = ((W-pw)/2)|0, py = Math.max(HUD_H + 4, ((H-ph)/2)|0);
  thFrame(px, py, pw, ph, headH);
  window._briefPanelRect = {x:px, y:py, w:pw, h:ph};
  // F167: the faction emblem of this strand, faint behind everything the
  // panel says. Clipped to the panel's body so it never bleeds over the
  // header or out of the frame, and drawn before any text.
  const logo = BRIEF_LOGOS[briefDef.arc];
  if(logo && logo.width){
    const bodyY = py + headH, bodyH = ph - headH;
    // fitted to width and height alike, so no emblem is ever cut off
    const k = Math.min(pw * BRIEF_LOGO_WIDE / logo.width,
                       bodyH * BRIEF_LOGO_HIGH / logo.height);
    const lw = logo.width * k, lh = logo.height * k;
    ctx.save();
    ctx.beginPath(); ctx.rect(px, bodyY, pw, bodyH); ctx.clip();
    ctx.globalAlpha = BRIEF_LOGO_ALPHA;
    ctx.drawImage(logo, px + (pw - lw)/2, bodyY + (bodyH - lh)/2, lw, lh);
    ctx.restore();
  }
  const x0 = px + pad, x1 = px + pw - pad;
  ctx.textBaseline = 'middle';
  // header: BRIEFING and the mission's name
  ctx.textAlign = 'left'; ctx.fillStyle = TH('textBright'); ctx.font = thLabel(20);
  ctx.fillText('BRIEFING', x0, py + headH/2);
  const bwW = ctx.measureText('BRIEFING').width;
  if(briefDef.name){
    ctx.fillStyle = TH('accentWarm'); ctx.font = thValue(13, true);
    ctx.fillText(thFit(briefDef.name.toUpperCase(), x1 - (x0 + bwW + 14)), x0 + bwW + 14, py + headH/2 + 1);
  }
  // the situation, in our own words - not the original's
  let y = py + headH + 14;
  ctx.fillStyle = TH('text'); ctx.font = thValue(12, false);
  for(const ln of body){ ctx.fillText(ln, x0, y); y += lineH; }
  y += 18;
  ctx.fillStyle = TH('textDim'); ctx.font = thLabel(10);
  ctx.fillText('OBJECTIVES', x0, y); y += 14;
  for(const z of briefDef.ziele){
    const cy = y + rowH/2;
    ctx.strokeStyle = TH('text'); ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 0.5, cy - 4.5, 9, 9);
    ctx.fillStyle = TH('textBright'); ctx.font = thValue(12, true);
    ctx.fillText(thFit(z, x1 - (x0 + 18)), x0 + 18, cy);
    y += rowH;
  }
  // The button that starts the mission (Silvio, 25.11.2026: "mach bitte
  // einen Button und nicht einfach nur einen blauen Text").
  const bx = (px + (pw-btnW)/2)|0, by = (py + ph - 14 - btnH)|0;
  const st = btnState(true, false, hovering(bx, by, btnW, btnH));
  thButton(bx, by, btnW, btnH, st);
  ctx.textAlign = 'center'; ctx.fillStyle = btnText(st); ctx.font = thValue(13, true);
  ctx.fillText('ACCEPT', bx + btnW/2, by + btnH/2 + 0.5);
  ctx.textAlign = 'left';
  window._briefBtnRect = {x:bx, y:by, w:btnW, h:btnH};
}

// F181 (Silvio, 8.12.2026): the objectives list scrolls with the wheel when
// it is longer than the screen allows.
let pauseScroll = 0;
function drawPaused(){
  // sizes for a phone too: the whole canvas shrinks there (Silvio)
  const pw = 560, pad = 18, rowH = 21, headH = 44;
  // F149: the support hint and any other plain hint live in the bar only -
  // they are no objectives and have no result to show here.
  const objs = MLOG.objs.filter(function(o){ return o.side !== 'ruf' && o.side !== 'tipp' && o.side !== 'uhr'; });
  if(!objs.length){ const c = currentObjective(); if(c) objs.push({txt:String(c.txt).toUpperCase(), st:'open'}); }
  const tmr = missionTimerLeft();
  const LOG_ROWS = 6, log = MLOG.log.slice(-LOG_ROWS);
  // everything but the objective rows, to see how many fit on the screen
  const phFixed = headH + 20 + (tmr >= 0 ? rowH : 0) + 14 + 20 + Math.max(1, log.length)*rowH + 12 + 26;
  const maxRows = Math.max(3, Math.floor((H - (HUD_H + 4) - 8 - phFixed) / rowH));
  const nVis = Math.max(1, Math.min(objs.length, maxRows));
  const maxScroll = Math.max(0, objs.length - nVis);
  pauseScroll = Math.max(0, Math.min(maxScroll, pauseScroll|0));
  const nObj = nVis;
  const ph = phFixed + nObj*rowH;
  const px = ((W-pw)/2)|0, py = Math.max(HUD_H + 4, ((H-ph)/2)|0);
  thFrame(px, py, pw, ph, headH);
  window._pausePanelRect = {x:px, y:py, w:pw, h:ph};
  const x0 = px + pad, x1 = px + pw - pad;
  ctx.textBaseline = 'middle';
  // header: PAUSED, the mission, the mission clock
  ctx.textAlign = 'left'; ctx.fillStyle = TH('textBright'); ctx.font = thLabel(20);
  ctx.fillText('PAUSED', x0, py + headH/2);
  const pwW = ctx.measureText('PAUSED').width;
  const nm = (typeof SCRIPT_WAVES !== 'undefined' && SCRIPT_WAVES[wave] && SCRIPT_WAVES[wave].name) || '';
  ctx.textAlign = 'right'; ctx.fillStyle = TH('textBright'); ctx.font = thValue(18, true);
  const clk = mlogClock(MLOG.t); ctx.fillText(clk, x1, py + headH/2);
  const ckW = ctx.measureText(clk).width;
  ctx.fillStyle = TH('textDim'); ctx.font = thLabel(10);
  ctx.fillText('MISSION TIME', x1 - ckW - 8, py + headH/2 + 1);
  const mtW = ctx.measureText('MISSION TIME').width;
  if(nm){ ctx.textAlign = 'left'; ctx.fillStyle = TH('accentWarm'); ctx.font = thValue(13, true);
          ctx.fillText(thFit(nm.toUpperCase(), (x1 - ckW - mtW - 20) - (x0 + pwW + 14)), x0 + pwW + 14, py + headH/2 + 1); }
  // objectives
  let y = py + headH + 12;
  ctx.textAlign = 'left'; ctx.fillStyle = TH('textDim'); ctx.font = thLabel(10);
  ctx.fillText('OBJECTIVES', x0, y);
  if(maxScroll > 0){
    ctx.textAlign = 'right';
    ctx.fillText((pauseScroll > 0 ? '\u25B2 ' : '') + 'SCROLL ' + (pauseScroll + 1) + '-' + (pauseScroll + nVis) + ' OF ' + objs.length + (pauseScroll < maxScroll ? ' \u25BC' : ''), x1, y);
    ctx.textAlign = 'left';
  }
  y += 14;
  const wordW = 86;
  if(!objs.length){ ctx.fillStyle = TH('textDim'); ctx.font = thValue(12, false); ctx.fillText('NONE', x0 + 18, y + rowH/2); y += rowH; }
  const listTop = y;
  for(const o of objs.slice(pauseScroll, pauseScroll + nVis)){
    const c = MLOG_COL[o.st] || TH('text'), cy = y + rowH/2;
    if(o.st === 'open'){ ctx.strokeStyle = TH('text'); ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, cy - 4.5, 9, 9); }
    else { ctx.fillStyle = c; ctx.fillRect(x0, cy - 5, 10, 10); }
    ctx.textAlign = 'left'; ctx.fillStyle = o.st === 'open' ? TH('textBright') : TH('text'); ctx.font = thValue(12, o.st === 'open');
    ctx.fillText(thFit(o.txt, x1 - wordW - (x0 + 18) - 8), x0 + 18, cy);
    ctx.textAlign = 'right'; ctx.fillStyle = o.st === 'open' ? TH('textDim') : c; ctx.font = thLabel(10);
    ctx.fillText(MLOG_WORD[o.st] || '', x1, cy);
    y += rowH;
  }
  // F181: a scroll bar beside the list (track and thumb) when it scrolls
  if(maxScroll > 0){
    const trH = nVis*rowH, thH = Math.max(18, trH*nVis/objs.length);
    const thY = listTop + (trH - thH) * (pauseScroll / maxScroll);
    ctx.fillStyle = TH('edgeLight'); ctx.fillRect(x1 + 7, listTop, 3, trH);
    ctx.fillStyle = TH('accentWarm'); ctx.fillRect(x1 + 6, thY, 5, thH);
  }
  if(tmr >= 0){
    const cy = y + rowH/2;
    ctx.strokeStyle = '#7fd6ff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x0 + 4, cy, 4, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 + 4, cy); ctx.lineTo(x0 + 4, cy - 3); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#7fd6ff'; ctx.font = thValue(12, true);
    ctx.fillText(thFit(String(missionTimer.label || 'TIME'), x1 - wordW - (x0 + 18) - 8), x0 + 18, cy);
    ctx.textAlign = 'right'; ctx.font = thValue(13, true); ctx.fillText(mlogClock(tmr + TICK_HZ - 1), x1, cy);
    y += rowH;
  }
  // the log
  y += 12;
  ctx.strokeStyle = TH('edgeLight'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y - 6.5); ctx.lineTo(x1, y - 6.5); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = TH('textDim'); ctx.font = thLabel(10);
  ctx.fillText('LOG', x0, y + 6); y += 18;
  if(!log.length){ ctx.fillStyle = TH('textDim'); ctx.font = thValue(12, false); ctx.fillText('NOTHING YET', x0 + 54, y + rowH/2); y += rowH; }
  for(const l of log){
    const cy = y + rowH/2;
    ctx.textAlign = 'right'; ctx.fillStyle = TH('textDim'); ctx.font = thValue(11, false);
    ctx.fillText(mlogClock(l.t), x0 + 38, cy);
    ctx.fillStyle = MLOG_TONE[l.tone] || TH('accentWarm'); ctx.fillRect(x0 + 44, cy - 6, 2, 12);
    ctx.textAlign = 'left'; ctx.fillStyle = TH('text'); ctx.font = thValue(12, false);
    ctx.fillText(thFit(l.txt, x1 - (x0 + 54)), x0 + 54, cy);
    y += rowH;
  }
  // foot
  ctx.textAlign = 'center'; ctx.fillStyle = TH('textDim'); ctx.font = thValue(12, false);
  ctx.fillText(thFit('Press '+bindKey('pause')+' or tap to resume', pw - 2*pad), W/2, py + ph - 16);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
}

// The countdown used to live in the HUD bar, in the same strip as the
// escort status panel and only while no escort was deployed, so calling
// support hid the one piece of information with a deadline on it. On the
// top edge of the field it has no competition.
// The ticket grid now fills the whole strip the boss notice used to share,
// so it moves down here alongside the jump out countdown. The two can never
// appear together: only the Runner wave has a deadline and it has no boss.
// Alle 120 Eintraege der Mount-Datei tragen ihren Namen im Feld tags,
// vom GTSC Faustus bis zur VC 3. MOUNTS liegt ohnehin im Build, die
// Zielanzeige braucht also keine zweite Namenstabelle - und keine zweite
// Kopie, die auseinanderlaufen kann.
//
// Neun vasudanische Eintraege fuehren BEIDE Praefixe, weil das Schiff je
// nach Aera anders heisst: zu FS1- und ST:R-Zeiten Parlamentsflotte (PV),
// nach dem Beitritt zur GTVA Gemeinschaftsflotte (GV). Ungefiltert stuende
// im Bild "STOP 2 PVFR OR GVFR MA'AT".
// Betroffen: Osiris, Aten, Typhon, Horus, Seth, Thoth, Ma'at, Satis, Isis.
// Gewaehlt wird nach Praefix und nicht nach Position, damit ein Eintrag in
// der Reihenfolge "GVF or PVF" nicht die falsche Haelfte liefert.
const NAME_ALT = /^([A-Za-z]+) or ([A-Za-z]+) (.+)$/;
function shipName(key, fallback){
  const m = mountsFor(key);
  let t = m && m.tags && m.tags[0];
  if(!t) return (fallback || 'SHIP').toUpperCase();
  const a = NAME_ALT.exec(t);
  if(a){
    const want = (currentEra === 'fs2') ? 'GV' : 'PV';
    const pick = (a[1].indexOf(want) === 0) ? a[1]
               : ((a[2].indexOf(want) === 0) ? a[2] : a[1]);
    t = pick + ' ' + a[3];
  }
  return t.toUpperCase();
}

// Was der Spieler gerade zu tun hat, in der Reihenfolge, in der es
// dringend ist. Gelesen wird der Zustand des Feldes, nicht der Wellenplan:
// ein Ziel, das erledigt ist, verschwindet damit von selbst.
function objectiveText(){
  for(const a of allies)
    if(a.guard && !a.dead)
      return {txt:'[ PROTECT THE '+shipName(a.img, a.label || 'ESCORT')+' ]',
              col:'#ffbb22', ink:'#ffd257'};
  if(disableTarget && !disableTarget.dead && !disableDone())
    return {txt:'[ DISABLE THE '+shipName(disableTarget.img,'TARGET')+' ]',
            col:'#22bbff', ink:'#7fd6ff'};
  let nScan=0, nRun=0;
  for(const e of enemies){
    if(e.dead) continue;
    if(e.scan && !e.scanned) nScan++;
    if(e.runner) nRun++;
  }
  if(nScan)
    return {txt:'[ SCAN '+nScan+' CARGO ]', col:'#22bbff', ink:'#7fd6ff'};
  let nEsc=0;
  for(const e of enemies) if(e.escaping && !e.dead) nEsc++;
  if(nEsc)
    return {txt:'[ STOP '+nEsc+' RUNNER'+(nEsc>1?'S':'')+' ]',
            col:'#ffbb22', ink:'#ffd257'};
  if(nRun)
    return {txt:'[ STOP '+nRun+' FREIGHTER'+(nRun>1?'S':'')+' ]',
            col:'#ffbb22', ink:'#ffd257'};
  return null;
}

// Wie lange nach Erledigung eines Auftrags die Erfolgsmeldung steht.
const OBJ_DONE_TIME = 220;    // 2,2 s
let objWasSet = false, objDoneT = 0, objFailed = false;
// Gerettete und verlorene Schuetzlinge dieser Welle. Daraus entsteht der
// dritte Ausgang zwischen Erfolg und Fehlschlag.
let protSaved = 0, protLost = 0;

// Titel der laufenden Welle. Wird von buildFS1Wave gesetzt und in
// nextWave geleert, damit eine Welle ohne Titel nicht den vorigen erbt.
let waveTitle='', titleT=0;
const TITLE_TIME=300;      // 3 s bei 100 Schritten je Sekunde
function drawWaveTitle(){
  return;   // Wellenueberschrift abgeschaltet, siehe Kommentar oben
  /* eslint-disable no-unreachable */
  if(GS!=='playing' || !waveTitle || titleT<=0) return;
  if(!paused) titleT--;
  // Weicher Ausklang im letzten Drittel, damit er nicht abgeschnitten wirkt.
  const a = Math.min(1, titleT/(TITLE_TIME*0.34));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font='bold 15px Courier New';
  ctx.textAlign='center'; ctx.textBaseline='top';
  const tw=ctx.measureText(waveTitle).width;
  ctx.globalAlpha=a*0.66; ctx.fillStyle='#000';
  ctx.fillRect(((W-tw)/2-12)|0, (H*0.30)|0, (tw+24)|0, 24);
  ctx.globalAlpha=a;
  ctx.strokeStyle='#00aa44'; ctx.lineWidth=1;
  ctx.strokeRect(((W-tw)/2-12)|0, (H*0.30)|0, (tw+24)|0, 24);
  ctx.fillStyle='#00ee55';
  ctx.fillText(waveTitle, W/2, (H*0.30)|0+5);
  ctx.restore();
  /* eslint-enable no-unreachable */
}

const CHEV_FULL = 120;    // bis hierher voll sichtbar
const CHEV_FADE = 240;    // ab hier gar nicht mehr - Nebelsichtweite
// F89 (Silvio, 23.10.2026): the inner brackets say the side - red the
// enemy, green our own - on every ship now, the capital ships included,
// never on scenery or rocks. Their corners carry what is going on with her
// (bracketState, 72_target.js). The name stays from v211; it is no longer
// only for the hostile ones.
function drawHostileMark(e){
  if(!e || e === player || e.type === 'asteroid' || e.scenery) return;
  if(e.veil) return;               // STR round 3 (M45): the Ymir, until revealed
  if(e.dead || e.warp>0 || (e.behind && !e._past)) return;
  // jumping out: only a ship that fled keeps her (all grey) brackets
  if(e.warpOut>0 && !(e.fleeT0>0 || e.escF!=null)) return;
  let a = 1;
  if(nebulaOn()){
    let d = Math.hypot(e.x-player.x, e.y-player.y);
    if(typeof isLargeShip === 'function' && isLargeShip(e)){      // F201: from the edge of a big hull
      const b = eBox(e), ex = Math.max(b[0]-player.x, 0, player.x-(b[0]+b[2])), ey = Math.max(b[1]-player.y, 0, player.y-(b[1]+b[3]));
      d = Math.min(d, Math.hypot(ex, ey));
    }
    if(d >= CHEV_FADE) return;
    a = (d <= CHEV_FULL) ? 1 : (CHEV_FADE-d)/(CHEV_FADE-CHEV_FULL);
  }
  // The target has her own, larger ones (drawTargetMarks).
  if(e === TGT.e) return;
  const ally = e.side === 'ally' || allies.indexOf(e) >= 0;
  // On a run at one of our capital ships: yellow and blinking, as the
  // double chevron was - a bomber about to strike is to be told apart from
  // one that only passes. A run at the player stays red like any other.
  let run = false;
  if(!ally && ramsOnContact(e) && e.role==='attack' && e.passT<=0){
    const t = smallTarget(e);
    run = !!(t && t!==player && !t.small && t.side==='ally');
  }
  if(run && fc%24 >= 17) return;
  const st = bracketState(e);
  ctx.save();
  camScreen();
  ctx.globalAlpha = a;
  const bx = markBox(e, 2, 16);
  const col = run ? '#ffcc22' : offColour(e, ally);
  fsBrackets(bx[0], bx[1], bx[2], bx[3], col, 1.2, (run ? 1 : 0.8)*(st ? st.pulse : 1), st ? st.cc : null);
  ctx.restore();
}

// ── OBJECTIVES ───────────────────────────────────────────────
// Two parts. A card comes in at the top of the field whenever there is
// something new to know - a new objective, one met, one failed - and goes
// again after a couple of seconds. A line under the bar, on the left,
// keeps the current objective in view afterwards without covering the
// fight. Nothing blinks: the card arriving is the signal.
const OBJ_CARD_TIME = 230;    // steps a card stays, fades included
const OBJ_CARD_FADE = 18;     // steps to come in, and to go
const OBJ_TONE = {done:'#4dff88', fail:'#ff5533', part:'#ffcc44'};
let objCard = null;           // {head, txt, tone, t0}
let objPinned = '';           // the objective the last card announced
let missionObj = '';          // a mission's own objective, see 'ziel'
let missionObjMeta = null;    // F148: its short label, its id, its tally
let missionObjUsed = false;   // this wave speaks for itself
function objStrip(t){ return String(t||'').replace(/^\[\s*/, '').replace(/\s*\]$/, ''); }
function objAnnounce(head, txt, tone){
  objCard = {head:head, txt:txt, tone:tone, t0:fc};
  // F89: no card on the field any more; the pause screen keeps the list
  if(tone === 'new') mlogObjective(txt); else mlogResult(tone, txt);
}
// What the player is to do right now, or null. A mission's own words
// come first; otherwise whatever the field says.
function currentObjective(){
  if(missionObj) return {txt:missionObj, col:TH('accentWarm')};
  // A mission that speaks for itself is not talked over by the field:
  // between its own objectives there is nothing automatic to announce.
  if(missionObjUsed) return null;
  const ob = objectiveText();
  return ob ? {txt:objStrip(ob.txt), col:ob.col} : null;
}
function drawFieldBanner(){
  if(GS!=='playing') return;
  const ob = objectiveText();
  const prev = objPinned;
  // Bookkeeping of the automatic objectives, as before: while one stands
  // it counts as set, and when it goes it was met or failed.
  if(ob){ objWasSet = true; objSeenOnce = true; }
  else if(objWasSet){
    objWasSet = false; objDoneT = OBJ_DONE_TIME; objFailed = guardLost;
    if(!missionObjUsed){
      if(objFailed && protSaved>0)
        objAnnounce('PARTIAL SUCCESS', protSaved+' OF '+(protSaved+protLost)+' GOT THROUGH', 'part');
      else objAnnounce(objFailed ? 'OBJECTIVE FAILED' : 'OBJECTIVE COMPLETE',
                       prev || 'OBJECTIVE', objFailed ? 'fail' : 'done');
    }
  }
  if(objDoneT>0 && !paused) objDoneT--;
  const cur = currentObjective();
  if(cur){ if(cur.txt!==objPinned){ objPinned = cur.txt;
           objMeta(missionObjMeta);           // F148: what its button needs
           objAnnounce('NEW OBJECTIVE', cur.txt, 'new'); } }
  else objPinned = '';
  // A card waits for the jump in to finish: nobody reads it in the dark.
  if(objCard && arriveT>0) objCard.t0 = fc;
  // The line: the objective, or failing that what is left to do.
  let pin = cur;
  if(!pin){
    const bossInQ = spawnQ.some(function(s){ return s.type==='boss_ntf'||s.type==='boss_sh'; });
    if(bossInQ || bossAlive) pin = {txt:'BOSS FIGHT', col:'#ff5533'};
    else if(!queueHolds() && liveThreatCount()>0) pin = {txt:'CLEAR THE FIELD', col:'#ff5533'};
  }
  // While the card is announcing this very objective, the line waits.
  const cardAge = objCard ? fc - objCard.t0 : 1e9;
  const cardUp = objCard && cardAge < OBJ_CARD_TIME - OBJ_CARD_FADE;
  const lineUp = pin && arriveT<=0 && !(cardUp && objCard.tone==='new' && objCard.txt===pin.txt);
  // F89 (Silvio, 23.10.2026): no card, no line, no column in the fight -
  // the list is in the pause screen. The card still runs out unseen.
  if(objCard && fc - objCard.t0 >= OBJ_CARD_TIME) objCard = null;
  void lineUp;
}
// ── NOTICES ──────────────────────────────────────────────────
// What concerns the whole fight rather than one ship: a hull or weapon
// becoming available, a radio line from the mission, a refit. A small
// column under the objective line, never in the middle of the field.
// Newest on top, at most NOTICE_MAX, each for NOTICE_TIME steps. Steps
// of the game, so a pause holds them.
const NOTICE_TIME = 320, NOTICE_FADE = 40, NOTICE_IN = 10, NOTICE_MAX = 3;
const NOTICE_TONE = {unlock:null, info:'#7fd6ff', good:'#4dff88', bad:'#ff5533'};
let NOTICES = [];
// F89 (Silvio, 23.10.2026): the column is gone. What it said goes to the
// log in the pause screen; news of a weapon or hull becoming available is
// dropped altogether.
function notice(txt, tone){
  if(tone === 'unlock') return;
  mlogLine(String(txt), tone || 'info');
}
// ── MISSION LOG (F89): the objectives with their state, a clock and a
// short log - shown only in the pause screen ──
const MLOG_MAX = 40;
let MLOG = {objs:[], log:[], t:0};
function mlogReset(){ MLOG = {objs:[], log:[], t:0}; OBJ_META = null; }
// F148 (Silvio, 25.11.2026): an objective may carry what its button in the
// bar needs - a short label, the id the button jumps to, and a tally. The
// effect that files the objective sets this one step earlier, because the
// objective itself travels through objAnnounce as a plain string.
let OBJ_META = null;
function objMeta(m){ OBJ_META = (m && (m.kurz || m.zu || m.soll)) ? m : null; }
function objMetaTake(){ const m = OBJ_META; OBJ_META = null; return m || {}; }
function objMetaFields(m){
  // F154: col has to come along. It was read by objBarColour but dropped
  // here, so col:'none' never reached a button and every scan order was
  // coloured like a destroy order.
  // F163: the node a hint button counts the distance down to.
  return {kurz:m.kurz||'', zu:m.zu||'', sub:m.sub||'', soll:m.soll||0,
          zaehl:m.zaehl||'', col:m.col||'', knoten:m.knoten||'', teil:m.teil||0, subs:m.subs||'', frei:!!m.frei, stT:fc};
}
// The counters a button may show. Both tallies are the ones the triggers
// 'gerettet' and 'entkommen' already read; nothing new is counted here.
function objTally(o){
  if(!o || !o.soll) return null;
  let n;
  if(o.zaehl === 'gerettet') n = protSaved;
  else if(o.zaehl === 'entkommen') n = escGone;
  // F149: a counted destroy objective - how many of the ids the button
  // jumps to are destroyed.
  else if(o.zaehl === 'vernichtet' && typeof countDestroyed === 'function') n = countDestroyed(o.zu);
  // F149: 'uebrig' counts the ids still alive - a convoy button that starts
  // at (3/3) and drops as freighters die, instead of sitting at (0/3) until
  // they are through. 'gescannt' counts the ids already scanned.
  else if(o.zaehl === 'uebrig' && typeof countAlive === 'function') n = countAlive(o.zu);
  else if(o.zaehl === 'gescannt' && typeof countScanned === 'function') n = countScanned(o.zu);
  // F149: 'durch' counts the ids that left the field in one piece - an
  // escort button judged by how many of the convoy got away, where
  // 'uebrig' would drop again on every successful jump out.
  else if(o.zaehl === 'durch' && typeof countLeft === 'function') n = countLeft(o.zu);
  // F215 (M10): gone from the field, destroyed or jumped out - the depot of the
  // original counts a container a freighter took away like a destroyed one.
  else if(o.zaehl === 'weg' && typeof countDestroyed === 'function') n = countDestroyed(o.zu) + countLeft(o.zu);
  // FS2 round 2: 'heil' - still in the field or through in one piece.
  else if(o.zaehl === 'heil' && typeof countSafe === 'function') n = countSafe(o.zu);
  // F153: counted by ship, not by id - an order against fighter wings.
  else if(o.zaehl === 'abschuss' && typeof countShipsDown === 'function') n = countShipsDown(o.zu);
  // F149 round 5: counted by scan point, for a hull read system by system.
  else if(o.zaehl === 'subs' && typeof countSubScanned === 'function') n = countSubScanned(o.zu, o.subs);
  // F164 (M34): the reactors of a hull that can only be hurt through them.
  // Her hull bar already reads the reactors still standing, so a plain
  // 'vernichtet' would stay on 0/5 until the very last one took her with it.
  else if(o.zaehl === 'reaktoren' && typeof countReactorsDown === 'function') n = countReactorsDown(o.zu);
  // F173 (M39): containers safe from the pirates.
  else if(o.zaehl === 'gesichert' && typeof countSecured === 'function') n = countSecured(o.zu);
  else return null;
  return {n:Math.min(n|0, o.soll), soll:o.soll};
}
function mlogLine(txt, tone){
  txt = String(txt||'').trim(); if(!txt) return;
  MLOG.log.push({t:MLOG.t, txt:txt.toUpperCase(), tone:tone||'info'});
  if(MLOG.log.length > MLOG_MAX) MLOG.log.shift();
}
// F192: a button settled by its own target (o.auto) still takes the one result
// its mission writes for it, so a later event cannot land on the wrong button.
function objTakes(o){ return o.st === 'open' || (o.auto && !o.autoUsed); }
function mlogOpen(){ for(let i=MLOG.objs.length-1;i>=0;i--) if(objTakes(MLOG.objs[i]) && !MLOG.objs[i].side) return MLOG.objs[i]; return null; }
// F112 (v293, Silvio: "Statt zwei Objectives in eines zu packen, mach doch
// zwei draus"): a second objective beside the main one - a bonus
// ('bonus', listed as BONUS: ...) or a second task ('nebenziel'). Neither
// is closed by a new main objective; each takes its own result.
function mlogSide(kind, txt, keep){
  txt = String(txt||'').trim().toUpperCase(); const m = objMetaTake(); if(!txt) return;
  if(kind === 'bonus') txt = 'BONUS: ' + txt;
  for(const o of MLOG.objs) if(o.side === kind && o.txt === txt && o.st === 'open') return;
  MLOG.objs.push(Object.assign({txt:txt, st:'open', side:kind, keep:!!keep}, objMetaFields(m)));
}
// F148: the group is through - its tally decides. All of them is a full
// success, some of them a partial one, none of them a failure. Without a
// tally there is nothing to judge, so the objective is left as it stands.
function mlogSideEnd(kind, txt, fuer){
  // STR round 3: 'fuer' names the objective, as for mlogSideResult - with a
  // later one open (the Ymir, M45) the latest is not the one through.
  const want = String(fuer||'').trim().toUpperCase();
  for(let i=MLOG.objs.length-1;i>=0;i--){
    const o = MLOG.objs[i];
    if(o.side !== kind || !objTakes(o)) continue;
    if(want && String(o.kurz||'').toUpperCase() !== want
            && String(o.txt||'').toUpperCase().indexOf(want) < 0) continue;
    const c = objTally(o); if(!c) return;
    const st = (c.n >= c.soll) ? 'done' : (c.n > 0 ? 'part' : 'fail');
    o.st = st; o.stT = fc; o.autoUsed = true;
    if(txt) mlogLine(txt, st==='done'?'good':(st==='fail'?'bad':'part'));
    return;
  }
}
// F149: the same judgement for the main objective of a mission - its own
// tally decides when the mission is over. All of them a full success, some
// of them a partial one, none of them a failure. Without a tally there is
// nothing to judge and it counts as met.
function mainTallyState(){
  const o = mlogOpen(); if(!o) return 'done';
  const c = objTally(o); if(!c) return 'done';
  // F173: teil - the count a partial success needs (M39: more than half
  // of the cargo lost is a failure). Without it one is enough, as before.
  return (c.n >= c.soll) ? 'done' : (c.n >= Math.max(1, o.teil||0) ? 'part' : 'fail');
}
// F153 (Silvio, 27.11.2026): "Hier und da kommt es noch vor, dass Ziele
// einfach nicht gezaehlt werden oder einfach nur keine farbige Rueckmeldung
// geben ob sie nun erreicht oder verfehlt wurden." An order whose result
// hung on an event that never came stayed open for good, because the
// withdrawal marks every event as done (proved on the Nelson, F150). So
// every order still open when the mission ends is judged here instead.
function objEndState(o){
  const c = objTally(o);
  if(c) return (c.n >= c.soll) ? 'done' : (c.n >= Math.max(1, o.teil||0) ? 'part' : 'fail');
  const ids = String(o.zu||'').split('+').filter(Boolean);
  if(!ids.length) return 'done';
  let good = 0;
  for(const id of ids){
    const alive = (typeof byId === 'function') && byId(id).length > 0;
    const left  = (typeof EV_LEFT !== 'undefined') && (EV_LEFT[id] || EV_FLED[id]);
    const taken = (typeof EV_TAKEN !== 'undefined') && !!EV_TAKEN[id];
    let mark  = (typeof EV_MARK !== 'undefined') ? EV_MARK[id] : '';
    // F211: a button that names its job (col) judges unmarked ships by it - M3
    // "Protect the cargo" ended red with every crate whole (neutral crates
    // carry no mark of their own)
    if(!mark && (o.col === 'protect' || o.col === 'destroy' || o.col === 'disable')) mark = o.col;
    // F201: a button on one subsystem is judged by that subsystem, whatever mark the ship carries (the Ravana is marked for destruction).
    if(o.sub && o.col !== 'none') mark = 'disable';
    // F192: a scan is done when the scan is, not when the target is gone.
    if(o.col === 'none' && typeof noteScanned === 'function'){ if(noteScanned(id)) good++; continue; }
    if(mark === 'destroy'){ if(!alive && !left) good++; }
    else if(mark === 'disable'){
      const u = alive ? byId(id)[0] : null;
      const sb = (u && u.subs && o.sub) ? u.subs.filter(s=>s.id===o.sub)[0] : null;
      if(sb && (sb.dead || sb.hp <= 0)) good++;
    }
    else if(mark === 'protect'){ if(alive || left || taken) good++; }
    // No mark of its own: while she is still in the field her side says it,
    // and once she is gone there is nothing left to do about her.
    else if(alive){ if(byId(id)[0].side === 'ally') good++; }
    else good++;
  }
  return (good >= ids.length) ? 'done' : (good > 0 ? 'part' : 'fail');
}
// F192 (Silvio, 12.12.2026: "Objective-Buttons werden nicht immer als erledigt
// markiert, obwohl ihr Objective schon erledigt ist" - "Fail States muessen
// auch beruecksichtigt werden"): a button used to turn only when its mission
// wrote an event for it. Now its own target decides, every few steps, for
// every mission: done when the job is done, red when it can no longer be
// done. Only a definite answer settles it - a ship not seen yet, still on
// its way in or to be replaced leaves the button open, and a button with no
// mark of its own stays with its mission's events as before.
function objAutoState(o){
  // 'uebrig' counts the ships still alive: full at the start, so a full count
  // is not a result - those buttons are judged by their ships like the rest.
  // F238 (M31): 'heil' (alive or through) is full from the start just the same.
  const c = (o.zaehl === 'uebrig' || o.zaehl === 'heil') ? null : objTally(o);
  if(c && c.n >= c.soll) return 'done';
  const ids = String(o.zu||'').split('+').filter(Boolean);
  if(!ids.length) return null;
  let good = 0, bad = 0, gone = true;
  for(const id of ids){
    const us = byId(id);
    if(us.length) o.sideSeen = us[0].side;        // what she was, for a button without a mark
    if(!evSeen(id) || EV_REPL[id]) return null;
    if(spawnQ.some(function(q){ return q.uid === id; })) return null;
    if(us.length) gone = false;
  }
  // A counted button that is not full is judged by its count once nothing
  // of its ids is left that could still change it.
  if(c){
    if(!gone) return null;
    return (c.n >= Math.max(1, o.teil||0)) ? 'part' : 'fail';
  }
  for(const id of ids){
    const us = byId(id), alive = us.length > 0;
    const left = !!(EV_LEFT[id] || EV_FLED[id]), taken = !!EV_TAKEN[id];
    let mark = EV_MARK[id] || '';
    if(!mark && (o.col === 'protect' || o.col === 'destroy' || o.col === 'disable')) mark = o.col;   // F211: as objEndState
    if(!mark && o.col !== 'none') mark = (o.sideSeen === 'ally') ? 'protect' : 'destroy';   // as objEndState: gone and unmarked is done
    if(o.sub && o.col !== 'none') mark = 'disable';   // F201: see objEndState
    if(o.col === 'none'){                       // a scan
      if(noteScanned(id)) good++;
      else if(!alive) bad++;
      else return null;
    }
    else if(mark === 'destroy'){
      if(!alive && !left && !taken) good++;
      else if(left) bad++;
      else return null;
    }
    else if(mark === 'disable'){
      const sb = alive ? (us[0].subs && o.sub ? us[0].subs.filter(function(x){ return x.id === o.sub; })[0] : null) : null;
      if(sb && (sb.dead || sb.hp <= 0)) good++;
      else if(left || (!alive && !taken)) bad++;
      else return null;
    }
    else if(mark === 'protect'){
      if(left || taken) good++;
      else if(!alive) bad++;
      else return null;
    }
    else return null;
  }
  if(!bad) return 'done';
  return good ? 'part' : 'fail';
}
// F192: the play log carries the buttons too - when one appears and when it
// turns, with who turned it: its own target ("by target") or its mission
// ("by mission", the end of the mission included).
// F234 (Silvio, 23.12.2026): a reached objective gives points - the main one
// 1000, a second or bonus one 500, a partial success half, a failure none.
// The wingmen may have done it. What a button has paid is kept on it, so a
// result the mission corrects later is corrected in the points as well.
const OBJ_PTS_MAIN = 1000, OBJ_PTS_SIDE = 500;
function objPts(o){
  if(o.frei) return 0;                  // F259 (M38): a help for the player, not an order
  const full = o.side ? OBJ_PTS_SIDE : OBJ_PTS_MAIN;
  return o.st === 'done' ? full : (o.st === 'part' ? full/2 : 0);
}
// An automatic result waits half a second for the mission's own word (M6: the
// Galatea jumps, and only then does the mission say she was badly damaged).
const OBJ_PTS_WAIT = 50;
function mlogPayObjectives(now){
  for(const o of MLOG.objs){
    if(o.line || o.st === 'open' || o.paidSt === o.st) continue;
    if(o.side === 'ruf' || o.side === 'tipp' || o.side === 'uhr') continue;
    if(!now && o.auto && !o.autoUsed && fc - (o.stT||0) < OBJ_PTS_WAIT) continue;
    // An automatic failure of the main order is not final while the mission can
    // still call it a partial success (M5: the Plato is lost, her crew not yet).
    if(!now && o.auto && !o.autoUsed && !o.side && o.st === 'fail' && !waveOver &&
       EV.some(function(ev){ return ev.w === 'zielteil' && !ev.done; })) continue;
    if(o.frei){ o.paid = 0; o.paidSt = o.st; continue; }
    const p = objPts(o);
    score = Math.max(0, score + p - (o.paid||0));
    o.paid = p; o.paidSt = o.st;
    ptsShow(p, o.st === 'done' ? 'good' : (o.st === 'part' ? 'part' : 'bad'));
  }
}
// The points as they come and go, in the bar beside the word SCORE (Silvio,
// 23.12.2026: not on the field): green for a success, yellow for a partial
// one, a red +0 for a failure, red for a death. One after the other when
// several come at once, each a little shorter then.
const PTS_TIME = 250, PTS_TIME_MORE = 130, PTS_IN = 10, PTS_FADE = 30;
const PTS_COL = {good:'#4dff88', part:'#ffcc44', bad:'#ff5533'};
let PTS_MSGS = [];
function ptsShow(n, tone){
  PTS_MSGS.push({txt:(n < 0 ? '-' : '+')+Math.abs(n), tone:tone, t0:null});
}
function drawPtsMsgs(){
  const m = PTS_MSGS[0]; if(!m) return;
  if(m.t0 == null) m.t0 = fc;
  const age = fc - m.t0, T = PTS_MSGS.length > 1 ? PTS_TIME_MORE : PTS_TIME;
  if(age >= T){ PTS_MSGS.shift(); return; }
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, age/PTS_IN, (T-age)/PTS_FADE));
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PTS_COL[m.tone]; ctx.font = thValue(11, true);
  ctx.fillText(m.txt, 68, 9);
  ctx.restore();
}
function mlogLogButtons(){
  mlogPayObjectives();
  for(const o of MLOG.objs){
    if(o.side === 'ruf' || o.side === 'tipp' || o.side === 'uhr' || o.logSt === o.st) continue;
    const name = String(o.kurz || o.txt || '').toUpperCase();
    if(o.logSt == null) plogEvent('BUTTON '+name+' appears', 'info');
    if(o.st !== 'open') plogEvent('BUTTON '+name+' '+({done:'DONE',fail:'FAILED',part:'PARTIAL'}[o.st]||o.st)+
                                  (o.auto && !o.autoUsed ? ' (by target)' : ' (by mission)'),
                                  o.st === 'done' ? 'good' : 'bad');
    o.logSt = o.st;
  }
}
function mlogAutoSettle(){
  for(const o of MLOG.objs){
    if(o.st !== 'open' || !o.zu || o.side === 'ruf' || o.side === 'tipp' || o.side === 'uhr' || String(o.zu) === '*') continue;
    const st = objAutoState(o);
    if(st){ o.st = st; o.stT = fc; o.auto = true; }
  }
  // The wave is over (it ended on its own, with no result written for the
  // main order, M17): whatever is still open gets judged now.
  if(typeof waveOver !== 'undefined' && waveOver) mlogCloseOpen();
  mlogLogButtons();
}
function mlogCloseOpen(){
  for(const o of MLOG.objs){
    if(o.st !== 'open' || o.side === 'ruf' || o.side === 'tipp' || o.side === 'uhr') continue;
    o.st = objEndState(o); o.stT = fc;
  }
  mlogLogButtons();
}
// F149 (Silvio, 26.11.2026): the support hint is not an objective - it is a
// reminder that reinforcements may be called, and it leaves the bar as soon
// as the player has called one.
function rufHintDone(){
  for(const o of MLOG.objs) if(o.side === 'ruf' && o.st === 'open'){ o.st = 'done'; o.stT = fc; }
}
// F149: with two of them open at once, the latest is not always the one
// that was won. 'fuer' names the objective by its short label or its words;
// without it the latest open one is taken, as before.
function mlogSideResult(kind, st, txt, fuer){
  const want = String(fuer||'').trim().toUpperCase();
  for(let i=MLOG.objs.length-1;i>=0;i--){
    const o = MLOG.objs[i];
    if(o.side !== kind || !objTakes(o)) continue;
    if(want && String(o.kurz||'').toUpperCase() !== want
            && String(o.txt||'').toUpperCase().indexOf(want) < 0) continue;
    o.st = st; o.stT = fc; o.autoUsed = true; break;
  }
  if(txt) mlogLine(txt, st==='done'?'good':'bad');
}
// A bonus that only has to hold ("keep her above half hull") is won when
// the main objective is.
function mlogKeepBonus(){
  for(const o of MLOG.objs) if(o.side === 'bonus' && o.keep && o.st === 'open'){ o.st = 'done'; o.stT = fc; }
}
// a new objective; one still open is done with, as the mission moves on
// only once a step is taken
function mlogObjective(txt){
  txt = String(txt||'').trim().toUpperCase(); const m = objMetaTake(); if(!txt) return;
  const o = mlogOpen();
  if(o && o.txt === txt) return;
  if(o){ if(o.st === 'open'){ o.st = 'done'; o.stT = fc; } o.autoUsed = true; }   // F192: an auto result stands
  MLOG.objs.push(Object.assign({txt:txt, st:'open'}, objMetaFields(m)));
}
// a result: the open objective takes its state, the words go to the log
function mlogResult(st, txt){
  const o = mlogOpen();
  if(o){ o.st = st; o.stT = fc; o.autoUsed = true; }
  else if(txt) MLOG.objs.push({txt:String(txt).toUpperCase(), st:st, line:true});   // a line, no order of its own: no points
  if(txt && !(o && o.txt === String(txt).toUpperCase())) mlogLine(txt, st==='done'?'good':(st==='fail'?'bad':'part'));
}
function drawNotices(y0){
  for(let i=NOTICES.length-1;i>=0;i--) if(fc-NOTICES[i].t0 >= NOTICE_TIME) NOTICES.splice(i,1);
  let y = y0;
  for(const n of NOTICES){
    const age = fc - n.t0;
    let a = 1;
    if(age < NOTICE_IN) a = age/NOTICE_IN;
    else if(age > NOTICE_TIME-NOTICE_FADE) a = (NOTICE_TIME-age)/NOTICE_FADE;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = thValue(11, true);
    const txt = thFit(n.txt, 360);
    const pw = Math.round(ctx.measureText(txt).width + 24), ph = 18;
    thPlate(8, y, pw, ph, thRGBA('panelBack', 0.62), 4);
    // The mark on the left says what kind of news it is.
    ctx.fillStyle = NOTICE_TONE[n.tone] || TH('accentWarm');
    ctx.fillRect(13, y+4, 2, ph-8);
    ctx.fillStyle = TH('text'); ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillText(txt, 20, y+ph/2+1);
    ctx.restore();
    y += ph + 4;
  }
  ctx.textAlign='left'; ctx.textBaseline='top';
}
// The line under the bar: a plate from the kit, a small wedge in the
// objective's colour, the words.
function drawObjLine(pin){
  ctx.save();
  ctx.font = thValue(12, true);
  const txt = thFit(pin.txt, 380);
  const tw = ctx.measureText(txt).width;
  const px = 8, py = HUD_H+6, pw = Math.round(tw+32), ph = 20;
  thPlate(px, py, pw, ph, thRGBA('panelBack', 0.66), 5);
  ctx.fillStyle = pin.col;
  ctx.beginPath(); ctx.moveTo(px+10, py+6); ctx.lineTo(px+16, py+10); ctx.lineTo(px+10, py+14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = TH('textBright'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, px+23, py+ph/2+1);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}
// The card: comes down a few points as it fades in, stands, fades out.
// Below any jump-out countdowns, so the two never overlap.
function drawObjCard(){
  if(!objCard) return;
  const age = fc - objCard.t0;
  if(age >= OBJ_CARD_TIME){ objCard = null; return; }
  let a = 1;
  if(age < OBJ_CARD_FADE) a = age/OBJ_CARD_FADE;
  else if(age > OBJ_CARD_TIME-OBJ_CARD_FADE) a = (OBJ_CARD_TIME-age)/OBJ_CARD_FADE;
  if(arriveT>0) return;
  const col = objCard.tone==='new' ? TH('accentWarm') : OBJ_TONE[objCard.tone];
  ctx.save();
  ctx.font = thValue(16, true);
  const maxW = W-160;
  const txt = thFit(objCard.txt, maxW-40);
  const cw = Math.round(Math.max(280, Math.min(maxW, ctx.measureText(txt).width+56)));
  const ch = 54;
  const rows = Math.min(FLEE_ROWS, fleeingEnemies().length + (missionTimerLeft()>=0 ? 1 : 0));
  const cx = ((W-cw)/2)|0;
  const cy = (HUD_H + 12 + rows*26 - (1-a)*10)|0;
  ctx.globalAlpha = a;
  thPlate(cx, cy, cw, ch, thRGBA('panelBack', 0.80), 8);
  thGlowPath(cx, cy, cw, ch, 8, 0.8);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle = col; ctx.font = thLabel(10);
  ctx.fillText(objCard.head, W/2, cy+15);
  // A short rule in the card's colour under the heading.
  ctx.fillRect(W/2-22, cy+23, 44, 2);
  ctx.fillStyle = TH('textBright'); ctx.font = thValue(16, true);
  ctx.fillText(txt, W/2, cy+38);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}

// Stacked, most urgent at the top. Three at once is already more capital
// ships than any wave fields, so the list is capped there.
// Right aligned under the bar: the objective line and the notices own
// the left side, and a long objective reached into a centred plate.
const FLEE_ROWS = 3;
// ── OFFSCREEN INDICATORS (v208) ──────────────────────────────
// As in FreeSpace (hudtarget.cpp, HudGaugeOffscreen::
// renderOffscreenIndicator): at the edge of the picture, in the direction
// of a ship outside it, two small triangles pointing out of the picture
// with a gap between them, and her distance in metres beside them. Filled:
// she is ahead of the player's nose; outlined: behind it. Colours as FS:
// friend green, enemy red, neutral pink (here the non-combatants, which
// only the player may shoot), tagged yellow. In v208 for every capital ship
// and for enemy fighters and bombers within OFF_NEAR; from v209 (targeting
// and radar) for the target only, as in FS.
const OFF_NEAR = 2400;              // world units, about 640 m
const OFF_MARGIN = 9;               // from the edge of the field, screen px
const OFF_TRI_B = 7, OFF_TRI_H = 6; // triangle base and height, screen px
const OFF_COL = {friend:'#3ce06a', enemy:'#ff4a33', neutral:'#ff8cd0', tagged:'#ffe040'};
function offShows(e, ally){
  if(!e || e.dead || e.type==='asteroid' || !e.img) return false;
  if(e.warp>0 || e.hidden) return false;
  // v210: with a target only hers (as in FS)
  if(typeof TGT !== 'undefined' && TGT.e) return e === TGT.e;
  // small: fighters, bombers and whatever is no longer than one (sentry
  // guns, containers, pods)
  const small = e.type==='fighter' || e.type==='bomber' || e.small || (HULL_LEN[e.img] || 0) < 60;
  if(!small) return true;
  if(ally) return false;
  return Math.hypot(e.x - player.x, e.y - player.y) <= OFF_NEAR;
}
function offColour(e, ally){
  if(e.tagT > 0) return OFF_COL.tagged;
  if(ally) return OFF_COL.friend;
  // F33/F37: in the FS1 strand a freighter is the enemy, red from the
  // first frame; only the cargo stays pink (neutralLike, 40_world.js).
  if(typeof neutralLike === 'function' && neutralLike(e)) return OFF_COL.neutral;
  return OFF_COL.enemy;
}
function drawOffscreen(){
  if(GS!=='playing' || inJump()) return;
  const x0 = OFF_MARGIN, x1 = W - OFF_MARGIN, y0 = HUD_H + OFF_MARGIN, y1 = H - OFF_MARGIN;
  // the player's nose, for ahead and behind
  const ns = player.flip ? -1 : 1, nx = Math.cos(player.ang||0)*ns, ny = Math.sin(player.ang||0)*ns;
  ctx.save();
  ctx.font = thValue(9, true); ctx.lineWidth = 1; ctx.lineJoin = 'round';
  const list = [];
  for(const e of enemies) if(offShows(e, false)) list.push([e, false]);
  for(const a of allies) if(offShows(a, true)) list.push([a, true]);
  // the nearest first: where markers crowd, hers is the distance shown
  list.sort(function(p, q){ return Math.hypot(p[0].x-player.x, p[0].y-player.y) - Math.hypot(q[0].x-player.x, q[0].y-player.y); });
  const used = [];
  for(const it of list){
    const e = it[0], ally = it[1];
    const img = IMGS[e.img], half = img ? Math.max(img.width, img.height)*e.sc*0.5 : 20;
    if(camSees(e.x, e.y, half)) continue;
    // from the middle of the field towards her, to where it leaves it
    const dx = w2sX(e.x) - FIELD_CX, dy = w2sY(e.y) - FIELD_CY;
    let t = Infinity, dir = 0;
    if(dx > 0 && (x1-FIELD_CX)/dx < t){ t = (x1-FIELD_CX)/dx; dir = 0; }
    if(dx < 0 && (x0-FIELD_CX)/dx < t){ t = (x0-FIELD_CX)/dx; dir = 1; }
    if(dy > 0 && (y1-FIELD_CY)/dy < t){ t = (y1-FIELD_CY)/dy; dir = 2; }
    if(dy < 0 && (y0-FIELD_CY)/dy < t){ t = (y0-FIELD_CY)/dy; dir = 3; }
    if(!isFinite(t)) continue;
    const px = FIELD_CX + dx*t, py = FIELD_CY + dy*t;
    // the gap grows with the size of the ship, as in FS
    const g = Math.max(2, Math.min(12, half*CAM.z*0.02 + 2));
    const ahead = ((e.x - player.x)*nx + (e.y - player.y)*ny) >= 0;
    const col = offColour(e, ally);
    ctx.fillStyle = col; ctx.strokeStyle = col;
    // the two triangles, the point outwards; u: out of the picture,
    // v: along the edge
    const u = [[1,0],[-1,0],[0,1],[0,-1]][dir], v = [-u[1], u[0]];
    for(const sg of [-1, 1]){
      const c = g + OFF_TRI_B/2;
      const ax = px + v[0]*sg*c, ay = py + v[1]*sg*c;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - u[0]*OFF_TRI_H + v[0]*OFF_TRI_B/2, ay - u[1]*OFF_TRI_H + v[1]*OFF_TRI_B/2);
      ctx.lineTo(ax - u[0]*OFF_TRI_H - v[0]*OFF_TRI_B/2, ay - u[1]*OFF_TRI_H - v[1]*OFF_TRI_B/2);
      ctx.closePath();
      if(ahead) ctx.fill(); else ctx.stroke();
    }
    // her distance in metres, inside the picture next to the triangles
    const m = Math.round(Math.hypot(e.x - player.x, e.y - player.y)/SIZE_UPM);
    const txt = m + 'm';
    ctx.textAlign = dir===0 ? 'right' : (dir===1 ? 'left' : 'center');
    ctx.textBaseline = dir===2 ? 'bottom' : (dir===3 ? 'top' : 'middle');
    const tx = px - u[0]*(OFF_TRI_H + 4), ty = py - u[1]*(OFF_TRI_H + 4);
    const tw = ctx.measureText(txt).width;
    const rx = ctx.textAlign==='right' ? tx - tw : (ctx.textAlign==='center' ? tx - tw/2 : tx);
    const ry = ctx.textBaseline==='bottom' ? ty - 11 : (ctx.textBaseline==='top' ? ty : ty - 6);
    if(used.some(function(r){ return rx < r[0]+r[2]+4 && rx+tw+4 > r[0] && ry < r[1]+12 && ry+12 > r[1]; })) continue;
    used.push([rx, ry, tw]);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(txt, tx, ty);
    ctx.fillText(txt, tx, ty); ctx.lineWidth = 1;
  }
  ctx.restore();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
}
function drawFleeWarning(){
  if(GS!=='playing') return;
  const list=fleeingEnemies();
  const tmr=missionTimerLeft();
  if(!list.length && tmr<0) return;
  ctx.save();
  ctx.font=thValue(12, true);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  let row=0;
  // The mission's own clock (v169) sits on top, in the cool colour of our
  // side; the enemy jump-outs follow below it.
  if(tmr>=0){
    const sec=Math.ceil(tmr/TICK_HZ);
    const txt=missionTimer.label+'  '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    const tw=ctx.measureText(txt).width;
    const bw=(tw+28)|0, bx=(W-8-bw)|0, by=HUD_H+6;
    thPlate(bx, by, bw, 20, thRGBA('panelBack', 0.72), 5);
    ctx.fillStyle=(sec<=10 && fc%40>=28) ? '#ffffff' : '#7fd6ff';
    ctx.fillText(txt, bx+bw/2, by+11);
    row++;
  }
  for(const flr of list){
    if(row>=FLEE_ROWS) break;
    const sec=Math.ceil(flr.fleeT/TICK_HZ);
    const urgent=sec<=10;
    const by=HUD_H+6+row*23;
    row++;
    if(row>FLEE_ROWS) break;
    if(urgent && fc%40>=28) continue;      // blink once it gets tight
    const txt=(flr.label ? flr.label.toUpperCase() : shipName(flr.img, flr.type||'capital ship'))+
              (flr.disarmed?' WITHDRAWING IN ':' JUMPING OUT IN ')+sec+'s';
    const tw=ctx.measureText(txt).width;
    const bw=(tw+28)|0, bx=(W-8-bw)|0;
    thPlate(bx, by, bw, 20, thRGBA('panelBack', 0.72), 5);
    ctx.fillStyle=urgent?'#ff7733':'#ffcc44';
    ctx.fillText(txt, bx+bw/2, by+11);
  }
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}

// A gear, drawn rather than an image, so it needs no asset and scales.
// A speaker, with waves while the sound is on and a cross when it is off.
function drawMuteButton(x, y, w, h, key){
  const hv = hovering(x, y, w, h);
  const st = btnState(true, false, hv);
  thButton(x, y, w, h, st);
  // Muted is a setting, not a locked button: the icon says it (crossed out).
  const col = btnText(st);
  // With its key (the bar, v186) the icon moves up and the letter sits at
  // the foot, like on every other button there.
  const cx = x + w/2 - 3, cy = key ? y + (h-11)/2 + 5.5 : y + h/2, s = Math.min(w, key ? 22 : h)/22;
  if(key){
    ctx.save(); ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.font=thLabel(8); ctx.fillStyle=col; ctx.fillText(key, x+w/2, y+h-4); ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx-6*s, cy-2.5*s); ctx.lineTo(cx-3*s, cy-2.5*s); ctx.lineTo(cx+1*s, cy-6*s);
  ctx.lineTo(cx+1*s, cy+6*s); ctx.lineTo(cx-3*s, cy+2.5*s); ctx.lineTo(cx-6*s, cy+2.5*s);
  ctx.closePath(); ctx.fill();
  if(SND.on){
    ctx.beginPath(); ctx.arc(cx+2*s, cy, 4*s, -0.8, 0.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx+2*s, cy, 7*s, -0.8, 0.8); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx+4*s, cy-3.5*s); ctx.lineTo(cx+10*s, cy+3.5*s);
    ctx.moveTo(cx+10*s, cy-3.5*s); ctx.lineTo(cx+4*s, cy+3.5*s); ctx.stroke();
  }
  ctx.restore();
  window._muteRect = {x:x, y:y, w:w, h:h, gs:GS};
}
// A tap on it switches the sound and does nothing else (no shot, no start).
function muteHit(p){
  const r = window._muteRect;
  if(!r || r.gs !== GS || (GS!=='title' && GS!=='playing')) return false;
  if(GS==='playing' && (settingsOpen || callMenu || shipMenu)) return false;
  return p.x>=r.x && p.x<=r.x+r.w && p.y>=r.y && p.y<=r.y+r.h;
}
function drawGear(cx, cy, r, col){
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1.6;
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a)*r*0.62, Math.sin(a)*r*0.62);
    ctx.lineTo(Math.cos(a)*r*1.25, Math.sin(a)*r*1.25);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0,0,r*0.68,0,Math.PI*2); ctx.stroke();
  ctx.restore();
}

// ── SETTINGS PANEL ─────────────────────────────────────────
// Only one entry today. It exists as a panel because the alternative is
// to hang each new option off its own button in a bar that is already
// full.
let settingsOpen=false;
let settingsPage=0;          // 0 = Spiel, 1 = Sparmodus
// Wird vom Packer aus dem Dateinamen der Logikdatei gesetzt, damit die
// Nummer nicht von Hand gepflegt werden muss und nicht driften kann.
const GAME_VERSION='dev';
let showFps=false;
let fpsVal=0, fpsFrames=0, fpsLast=0;
function tickFps(){
  fpsFrames++;
  const now = (typeof performance!=='undefined' && performance.now) ? performance.now() : Date.now();
  if(!fpsLast){ fpsLast=now; return; }
  if(now-fpsLast >= 500){
    fpsVal = Math.round(fpsFrames*1000/(now-fpsLast));
    fpsFrames=0; fpsLast=now;
  }
}
// Oben rechts unter der Leiste, wo nichts anderes liegt. Courier ist eine
// Festbreitenschrift, ein Zeichen ist 0.6 mal die Schriftgroesse breit -
// bei 11 px also 6.6 px. 'FPS 120' sind sieben Zeichen und damit 46.2 px,
// der Kasten ist 54 breit.
// A small plate from the kit, right aligned under the bar.
function drawReadout(txt, row, col){
  ctx.save();
  ctx.font = thValue(11, true);
  const tw = ctx.measureText(txt).width;
  const pw = Math.round(tw+16), ph = 16;
  // Below the jump-out countdowns, which share the right edge.
  const fr = (GS==='playing') ? Math.min(FLEE_ROWS, fleeingEnemies().length) : 0;
  const px = W-6-pw, py = HUD_H+6+fr*23+row*20;
  thPlate(px, py, pw, ph, thRGBA('panelBack', 0.66), 4);
  ctx.fillStyle = col; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText(txt, px+8, py+ph/2+1);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}
function drawFps(){
  if(!showFps) return;
  drawReadout('FPS '+(fpsVal||'--'), 0, fpsVal && fpsVal<40 ? '#ff9900' : TH('textBright'));
}
// Object counter. Three numbers instead of a sum: a sum says that it
// grows, three say which list grows.
let showObj=false;
function drawObjCount(){
  if(!showObj) return;
  const ships = enemies.length + allies.length;
  const shots = pBullets.length + eBullets.length;
  const junk  = debris.length + PARTS.length;
  drawReadout('OBJ '+ships+'/'+shots+'/'+junk, showFps ? 1 : 0, TH('text'));
}

// No need to remember the previous pause any more: closing the panel
// simply drops this panel's own reason to pause, and syncPause() works
// out whether anything else still wants the game held.
function setSettings(v){
  v=!!v;
  settingsOpen=v;
  syncPause();
  if(!v){ settingsPage=0; plogOpen=false; }   // beim naechsten Oeffnen wieder Seite 1
  window._setRects=[];
}

// Eine Zeile des Fensters. Alle Zeilen sehen gleich aus, damit eine neue
// Option nichts weiter braucht als einen Eintrag in der Liste unten.
function setRow(bx, by, bw, bh, label, hint, value, on, act, enabled){
  uiCell(bx, by, bw, bh, {state: enabled ? (on?'ready':null) : 'off',
                          fill: enabled?'#00160c':'#0a0a0a',
                          stroke: enabled?'#4499ff':'#333'});
  ctx.textAlign='left';
  ctx.fillStyle = enabled ? UI('textBright','#7fc4ff') : UI('textDim','#555');
  ctx.font = uiValue(13, true, 'bold 12px Courier New');
  ctx.fillText(label, bx+12, by+7);
  ctx.fillStyle = enabled ? UI('textDim','#007733') : UI('edgeLight','#3a3a3a');
  ctx.font = uiValue(10, false, '9px Courier New');
  ctx.fillText(hint, bx+12, by+24);
  ctx.textAlign='right';
  ctx.fillStyle = on ? UI('accent','#00ee55') : UI('textDim','#666');
  ctx.font = uiValue(13, true, 'bold 12px Courier New');
  ctx.fillText(value, bx+bw-12, by+14);
  if(enabled) window._setRects.push({x:bx,y:by,w:bw,h:bh,act:act});
}

// Zwei Seiten zu vier Zeilen. Acht Zeilen am Stueck waeren 460 von 500
// Bildpunkten Hoehe gewesen.
const SETTINGS_PAGES = 6;   // v210: TARGETING
const SETTINGS_TITLES = ['SETTINGS', 'ECONOMY', 'APPEARANCE', 'SOUND', 'CONTROLS'];
const SETTINGS_TABS = ['GENERAL', 'ECONOMY', 'APPEARANCE', 'SOUND', 'CONTROLS', 'TARGETING'];
const SETTINGS_CONTROLS = 4;   // the page that shows CONTROLS instead of rows
const SETTINGS_TARGETING = 5;  // v210: the targeting keys, laid out like CONTROLS
function settingsKeysPage(){ return settingsPage===SETTINGS_CONTROLS || settingsPage===SETTINGS_TARGETING; }

// ── CONTROLS (v207) ──────────────────────────────────────────
// Every input the game reads, in one table. The title screen, the CONTROLS
// tab, the letters on the bar's buttons and the key handlers all read it,
// so what is shown is always what works. Silvio: in flight the keys of
// FreeSpace 2 (FSO's defaults, controlsconfigcommon.cpp), every key the
// player's own choice, and one key never does two things in one area.
// ctx: 'flight' (the field) or 'game' (anywhere) - the two share keys
// with nothing; 'menu' rows are the keys inside an open window and are
// fixed. mouse: the button that does it as well (fixed). keys: the
// default, as KeyboardEvent.code with an optional 'Shift+'.
const BINDS = [
  {id:'fly',      ctx:'flight', label:'steer and aim',                 mouse:'MOUSE',    fixed:'ARROW KEYS'},
  {id:'firePri',  ctx:'flight', label:'fire primary weapons',          mouse:'L-BUTTON', key:['ControlLeft','']},
  {id:'fireSec',  ctx:'flight', label:'fire secondary weapon',         mouse:'R-BUTTON', key:['Space','']},
  {id:'burner',   ctx:'flight', label:'afterburner (hold)',            mouse:'',         key:['Tab','']},
  {id:'decoy',    ctx:'flight', label:'launch countermeasure',         mouse:'',         key:['KeyX','']},
  {id:'priNext',  ctx:'flight', label:'next primary bank',mouse:'WHEEL UP', key:['Period','']},
  {id:'priPrev',  ctx:'flight', label:'previous primary bank',         mouse:'',         key:['Comma','']},
  {id:'secNext',  ctx:'flight', label:'next secondary bank',           mouse:'WHEEL DN', key:['Slash','']},
  {id:'subsys',   ctx:'flight', label:'show subsystems on / off',      mouse:'M-BUTTON', key:['','']},
  {id:'overview', ctx:'flight', label:'overview on / off',             mouse:'',         key:['KeyZ','']},
  {id:'call',     ctx:'flight', label:'call support ships',   mouse:'',         key:['KeyC','']},
  {id:'rearm',    ctx:'flight', label:'rearm / swap weapons',   mouse:'',         key:['Shift+KeyR','']},
  {id:'ship',     ctx:'flight', label:'change ship (hangar)',   mouse:'',         key:['F2','']},
  // v210: targeting, the FreeSpace 2 keys (own tab, TARGETING)
  {id:'tgtNext',      ctx:'target', label:'next ship',                  mouse:'', key:['KeyT','']},
  {id:'tgtPrev',      ctx:'target', label:'previous ship',              mouse:'', key:['Shift+KeyT','']},
  {id:'tgtHostNext',  ctx:'target', label:'next closest hostile',       mouse:'', key:['KeyH','']},
  {id:'tgtHostPrev',  ctx:'target', label:'previous closest hostile',   mouse:'', key:['Shift+KeyH','']},
  {id:'tgtFriendNext',ctx:'target', label:'next closest friendly',      mouse:'', key:['KeyF','']},
  {id:'tgtFriendPrev',ctx:'target', label:'previous closest friendly',  mouse:'', key:['Shift+KeyF','']},
  {id:'tgtReticle',   ctx:'target', label:'ship in the reticle',        mouse:'', key:['KeyY','']},
  {id:'tgtAttacker',  ctx:'target', label:'closest ship attacking you', mouse:'', key:['KeyR','']},
  {id:'tgtBombNext',  ctx:'target', label:'next bomb',                  mouse:'', key:['KeyB','']},
  {id:'tgtBombPrev',  ctx:'target', label:'previous bomb',              mouse:'', key:['Shift+KeyB','']},
  {id:'subNext',      ctx:'target', label:'next subsystem',             mouse:'', key:['KeyS','']},
  {id:'subPrev',      ctx:'target', label:'previous subsystem',         mouse:'', key:['Shift+KeyS','']},
  {id:'subReticle',   ctx:'target', label:'subsystem in the reticle',   mouse:'', key:['KeyV','']},
  {id:'settings', ctx:'game',   label:'settings window',               mouse:'',         key:['F4','']},
  {id:'pause',    ctx:'game',   label:'pause / resume',                mouse:'',         key:['KeyP','Pause']},
  {id:'sound',    ctx:'game',   label:'sound on / off',                mouse:'',         key:['KeyM','']},
  {id:'full',     ctx:'game',   label:'full screen on / off',          mouse:'',         key:['F8','']},
  {id:'mPick',    ctx:'menu',   label:'pick an entry',                 fixed:'1 - 6, Q - T, G'},
  {id:'mTab',     ctx:'menu',   label:'switch fleet tab',              fixed:'TAB, ARROWS'},
  {id:'mFit',     ctx:'menu',   label:'equip weapon (rearm)',fixed:'ENTER'},
  {id:'mClose',   ctx:'menu',   label:'close the window',              fixed:'ITS KEY AGAIN, DONE'}
];
const BIND_SLOTS = 2;
// Keys a page must leave to the browser (Silvio: ESC always leaves full
// screen) and keys the menus use while they are open.
const BIND_BANNED = ['Escape','F1','F3','F5','F6','F7','F10','F11','F12','MetaLeft','MetaRight',
  'AltLeft','AltRight','ContextMenu','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const BIND_AREA = {flight:['flight','game','target'], game:['flight','game','target'], target:['flight','game','target']};   // v210: target
// Keys the windows read while they are open (fixed): an 'anywhere' key or a
// window's own key there would be taken by the window instead.
const WINDOW_KEYS = {
  call:  /^(Digit\d|Numpad\d|KeyQ|KeyW|KeyE|KeyR|KeyT|KeyG|Tab|Arrow)/,
  rearm: /^(Digit\d|Numpad\d|Enter|NumpadEnter|Arrow)/,
  ship:  /^(Digit\d|Numpad\d|Tab|Arrow)/};
// w: one window, or any of them
function menuKey(k, w){
  const c = k.replace('Shift+', '');
  if(w) return WINDOW_KEYS[w].test(c);
  for(const x in WINDOW_KEYS) if(WINDOW_KEYS[x].test(c)) return true;
  return false;
}
let BIND = {};                 // id -> [slot 1, slot 2]
function bindDefaults(){
  BIND = {};
  for(const b of BINDS) if(b.key) BIND[b.id] = b.key.slice();
}
function bindLoad(){
  bindDefaults();
  try{
    const o = JSON.parse(localStorage.getItem('fs3_keys') || 'null');
    if(o && o.v === 2) for(const id in o.k)
      if(BIND[id] && Array.isArray(o.k[id])) BIND[id] = [0, 1].map(function(i){ return typeof o.k[id][i] === 'string' ? o.k[id][i] : ''; });
  }catch(ex){}
}
function bindSave(){
  const o = {v:2, k:{}};
  for(const b of BINDS) if(b.key && BIND[b.id].join('|') !== b.key.join('|')) o.k[b.id] = BIND[b.id];
  try{ localStorage.setItem('fs3_keys', JSON.stringify(o)); }catch(ex){}
}
bindLoad();
// The key an event stands for, as the table writes it. Extra mouse
// buttons are 'Mouse4' and 'Mouse5'.
function evKey(ev){
  if(ev.type && ev.type.indexOf('mouse') === 0 || ev.type === 'pointerdown') return 'Mouse' + (ev.button + 1);
  const c = ev.code || '';
  if(/^(Shift|Control|Alt|Meta)/.test(c)) return c;
  return (ev.shiftKey ? 'Shift+' : '') + c;
}
// Does this key press (or extra mouse button) mean that action?
function bindIs(id, ev){
  const ks = BIND[id];
  if(!ks) return false;
  if(ev.altKey || ev.metaKey) return false;
  const k = evKey(ev);
  if(ev.ctrlKey && k.indexOf('Control') !== 0) return false;
  return ks.indexOf(k) >= 0 && k !== '';
}
// Is one of its keys held? (K[] holds codes and 'Mouse4'/'Mouse5')
function bindHeld(id){
  const ks = BIND[id] || [];
  for(const k of ks) if(k && k.indexOf('Shift+') !== 0 && K[k]) return true;
  return false;
}
// A key as the player reads it. The browser's own layout names where it
// tells them (Chrome: the slash key of a German board is '-').
let BIND_LAYOUT = null;
try{ if(navigator.keyboard && navigator.keyboard.getLayoutMap)
  navigator.keyboard.getLayoutMap().then(function(m){ BIND_LAYOUT = m; }, function(){}); }catch(ex){}
const KEY_NAMES = {ControlLeft:'L-CTRL', ControlRight:'R-CTRL', ShiftLeft:'L-SHIFT', ShiftRight:'R-SHIFT',
  Space:'SPACE', Enter:'ENTER', Backspace:'BACKSPACE', Insert:'INSERT', Delete:'DELETE', Home:'HOME', End:'END',
  PageUp:'PAGE UP', PageDown:'PAGE DOWN', Pause:'PAUSE', Mouse4:'MOUSE 4', Mouse5:'MOUSE 5',
  Period:'.', Comma:',', Slash:'/', Backslash:'\\', Semicolon:';', Quote:"'", BracketLeft:'[', BracketRight:']',
  Minus:'-', Equal:'=', Backquote:'`', IntlBackslash:'<'};
function keyName(k){
  if(!k) return '';
  const sh = k.indexOf('Shift+') === 0, c = sh ? k.slice(6) : k;
  let n = KEY_NAMES[c];
  // signs follow the player's own keyboard where the browser says so
  if(BIND_LAYOUT && BIND_LAYOUT.get && BIND_LAYOUT.get(c) && (!n || n.length === 1)) n = String(BIND_LAYOUT.get(c)).toUpperCase();
  if(!n){
    if(c.indexOf('Key') === 0) n = c.slice(3);
    else if(c.indexOf('Digit') === 0) n = c.slice(5);
    else if(c.indexOf('Numpad') === 0) n = 'NUM ' + c.slice(6).toUpperCase();
    else n = c.toUpperCase();
  }
  // a lone sign is easy to miss: it goes in brackets
  if(n.length === 1 && !/[A-Z0-9]/.test(n)) n = '[ ' + n + ' ]';
  return (sh ? 'SHIFT+' : '') + n;
}
// What a row shows: the fixed button and the keys in use.
function bindText(b){
  if(b.fixed) return (b.mouse ? b.mouse + ', ' : '') + b.fixed;
  const ks = (BIND[b.id] || []).filter(function(k){ return k; }).map(keyName);
  return [b.mouse].concat(ks).filter(function(x){ return x; }).join(', ') || '-';
}
// The first key of an action, for the bar's buttons and the hints.
function bindKey(id){
  const ks = (BIND[id] || []).filter(function(k){ return k; });
  return ks.length ? keyName(ks[0]) : '';
}
// The same, short, for the small letters on the bar's buttons.
function bindKeyShort(id){ return bindKey(id).replace('SHIFT+', '⇧').replace('[ ', '').replace(' ]', ''); }
// Rows for the title and the CONTROLS tab: [keys, what it does, row].
function ctlRows(ctx){
  return BINDS.filter(function(b){ return !ctx || b.ctx === ctx; }).map(function(b){
    return [bindText(b), b.label, b];
  });
}
// Kept for older callers and tests.
const CONTROLS = { get length(){ return BINDS.length; } };
function controlsList(){ return ctlRows().map(function(r){ return [r[0], r[1]]; }); }
// Changing a key (the CONTROLS tab): one slot waits for a key or an extra
// mouse button; one that is taken in the same area is offered as a swap
// first; BACKSPACE empties the slot.
let ctlEdit = null, ctlMsg = '', ctlMsgT = 0, ctlSwap = null;   // ctlEdit: {id, slot}
function bindClash(id, k){
  const me = BINDS.find(function(b){ return b.id === id; });
  for(const b of BINDS){
    if(!b.key || b.id === id) continue;
    const i = BIND[b.id].indexOf(k);
    if(i >= 0 && BIND_AREA[me.ctx] && BIND_AREA[me.ctx].indexOf(b.ctx) >= 0) return {b:b, slot:i};
  }
  return null;
}
function ctlLabel(id){ return BINDS.find(function(b){ return b.id === id; }).label; }
// A key press or mouse button while a slot waits. True when it was used.
function ctlKey(ev){
  if(!ctlEdit) return false;
  if(ev.preventDefault) ev.preventDefault();
  const k = evKey(ev), c = ev.code || '';
  if(/^Mouse[123]$/.test(k)){ ctlMsg = 'the left, right and middle mouse buttons stay as they are'; ctlMsgT = 240; return true; }
  if(/^(ShiftLeft|ShiftRight)$/.test(c)) return true;          // wait for the key with it
  const E = ctlEdit, cur = BIND[E.id];
  if(c === 'Backspace' && !ev.shiftKey){
    cur[E.slot] = ''; bindSave(); ctlMsg = ctlLabel(E.id) + ': key ' + (E.slot+1) + ' emptied'; ctlMsgT = 240;
    ctlEdit = null; ctlSwap = null; return true;
  }
  if(BIND_BANNED.indexOf(c) >= 0 || ev.altKey || ev.metaKey || (ev.ctrlKey && c.indexOf('Control') !== 0)){
    ctlMsg = keyName(k) + ' belongs to the browser'; ctlMsgT = 240; return true;
  }
  const meB = BINDS.find(function(b){ return b.id === E.id; });
  if((meB.ctx === 'game' && menuKey(k)) || (WINDOW_KEYS[E.id] && menuKey(k, E.id))){
    ctlMsg = keyName(k) + ' is used inside the windows'; ctlMsgT = 240; return true;
  }
  if(cur.indexOf(k) >= 0 && cur.indexOf(k) !== E.slot){ ctlMsg = keyName(k) + ' is this action\'s other key already'; ctlMsgT = 240; return true; }
  const other = bindClash(E.id, k);
  if(other && !(ctlSwap && ctlSwap.k === k && ctlSwap.id === E.id && ctlSwap.slot === E.slot)){
    ctlSwap = {id:E.id, slot:E.slot, k:k};
    ctlMsg = keyName(k) + ' is "' + other.b.label + '" - press it again to swap'; ctlMsgT = 400; return true;
  }
  if(other) BIND[other.b.id][other.slot] = cur[E.slot];
  cur[E.slot] = k; bindSave();
  ctlMsg = keyName(k) + ': ' + ctlLabel(E.id); ctlMsgT = 240;
  ctlEdit = null; ctlSwap = null;
  return true;
}
function bindReset(){
  bindDefaults(); bindSave(); ctlEdit = null; ctlSwap = null;
  ctlMsg = 'all keys back to the FreeSpace 2 defaults'; ctlMsgT = 240;
}
// The rows as a list (title): keys in the accent, what it does beside.
function drawCtlRows(rows, x, y, w, rowH, keyW){
  for(let i=0;i<rows.length;i++){
    const ry = y + i*rowH;
    ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillStyle = TH('accentWarm'); ctx.font = thLabel(10);
    ctx.fillText(thFit(rows[i][0], keyW-6), x, ry+rowH/2);
    ctx.fillStyle = TH('text'); ctx.font = thValue(11, false);
    ctx.fillText(thFit(rows[i][1], w-keyW), x+keyW, ry+rowH/2);
  }
}
// The CONTROLS tab: what it does, the fixed mouse button, then two key
// slots as buttons - click one, press the new key.
function drawCtlColumn(title, rows, x, y, w, rowH){
  const sw = 74, mw = 62, lw = w - mw - 2*sw - 8;
  ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillStyle = TH('textDim'); ctx.font = thLabel(9);
  ctx.fillText(title, x, y+7);
  if(rows.length && !rows[0][2].fixed){
    ctx.fillText('MOUSE', x+lw+4, y+7); ctx.fillText('KEY 1', x+lw+mw+6, y+7); ctx.fillText('KEY 2', x+lw+mw+sw+8, y+7);
  }
  y += 16;
  for(let i=0;i<rows.length;i++){
    const b = rows[i][2], ry = y + i*rowH;
    ctx.textAlign='left'; ctx.fillStyle = TH('text'); ctx.font = thValue(10, false);
    ctx.fillText(thFit(b.label, (b.fixed && !b.key && b.ctx==='menu') ? lw+mw : lw), x, ry+rowH/2);
    if(!b.key){
      ctx.fillStyle = TH('textDim'); ctx.font = thLabel(9);
      if(b.ctx === 'menu') ctx.fillText(thFit(b.fixed, 2*sw+4), x+lw+mw+6, ry+rowH/2);
      else { ctx.fillText(thFit(b.mouse, mw-4), x+lw+4, ry+rowH/2); ctx.fillText(thFit(b.fixed, 2*sw+4), x+lw+mw+6, ry+rowH/2); }
      continue;
    }
    ctx.fillStyle = TH('textDim'); ctx.font = thLabel(9);
    ctx.fillText(thFit(b.mouse || '-', mw-4), x+lw+4, ry+rowH/2);
    for(let sl=0; sl<BIND_SLOTS; sl++){
      const kx = x + lw + mw + 4 + sl*(sw+2);
      const edit = ctlEdit && ctlEdit.id === b.id && ctlEdit.slot === sl, hv = hovering(kx, ry+1, sw, rowH-2);
      uiCell(kx, ry+1, sw, rowH-2, {state: edit ? 'on' : (hv ? 'ready' : null)});
      const k = BIND[b.id][sl];
      ctx.fillStyle = edit ? TH('accentWarm') : (k ? (hv ? TH('textBright') : TH('accentWarm')) : TH('textDim'));
      ctx.font = thLabel(9); ctx.textAlign='center';
      ctx.fillText(thFit(edit ? 'PRESS ...' : (k ? keyName(k) : '-'), sw-6), kx+sw/2, ry+rowH/2+1);
      ctx.textAlign='left';
      window._setRects.push({x:kx, y:ry+1, w:sw, h:rowH-2, act:'key:'+b.id+':'+sl});
    }
  }
  return y + rows.length*rowH;
}
const CTL_ROW = 18;
// F241: the room the longest key column takes, its heading and the line for
// messages under it included. Both key pages use it, so the window neither
// cuts a row off nor changes its height between them.
function ctlRoom(){ return 16 + ctlRows('flight').length*CTL_ROW + 8 + 24; }
function drawControlsTab(mx, my, mw, top, bottom, tgt){
  const gap = 12, cw = (mw - 3*gap)/2, rowH = CTL_ROW;
  if(tgt){
    // v210: the targeting keys - ships on the left, bombs and subsystems right
    const rows = ctlRows('target');
    drawCtlColumn('TARGET SHIPS', rows.filter(r => /^tgt(Next|Prev|Host|Friend|Reticle|Attacker)/.test(r[2].id)), mx+gap, top, cw, rowH);
    const y2 = drawCtlColumn('TARGET BOMBS', rows.filter(r => /^tgtBomb/.test(r[2].id)), mx+2*gap+cw, top, cw, rowH);
    drawCtlColumn('TARGET SUBSYSTEMS', rows.filter(r => /^sub/.test(r[2].id)), mx+2*gap+cw, y2+8, cw, rowH);
  } else {
  drawCtlColumn('IN FLIGHT', ctlRows('flight'), mx+gap, top, cw, rowH);
  const y2 = drawCtlColumn('ANYWHERE', ctlRows('game'), mx+2*gap+cw, top, cw, rowH);
  drawCtlColumn('IN A WINDOW', ctlRows('menu'), mx+2*gap+cw, y2+8, cw, rowH);
  }
  // the line for messages, and the way back to the defaults
  const by = bottom - 24, bw = 150, bx = mx + mw - gap - bw;
  const hv = hovering(bx, by, bw, 20);
  uiCell(bx, by, bw, 20, {state: hv ? 'ready' : null});
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle = hv ? TH('textBright') : TH('text'); ctx.font = thLabel(9);
  ctx.fillText('FREESPACE 2 DEFAULTS', bx+bw/2, by+11);
  window._setRects.push({x:bx, y:by, w:bw, h:20, act:'keyreset'});
  ctx.textAlign='left';
  ctx.fillStyle = ctlMsgT > 0 ? TH('accentWarm') : TH('textDim'); ctx.font = thValue(10, false);
  const msg = ctlMsgT > 0 ? ctlMsg : (ctlEdit ? 'press the new key or extra mouse button - BACKSPACE empties the slot'
                                               : 'click a key to change it - one key never does two things in one area');
  ctx.fillText(thFit(msg, mw - bw - 3*gap), mx+gap, by+11);
  if(ctlMsgT > 0) ctlMsgT--;
}
const SETTINGS_ROWS_MAX = 5;   // the panel keeps one height for every tab
function settingsRows(){
  if(settingsKeysPage()) return [];
  if(settingsPage===3) return [
    {label:'SOUND', hint:'all sound on or off - also M or the speaker',
     value:SND.on?'ON':'OFF', on:SND.on, act:'sndon', enabled:true},
    {label:'EFFECTS VOLUME', hint:'tap to step through 100 / 75 / 60 / 50 / 25 %',
     value:Math.round(SND.vol*100)+' %', on:SND.on, act:'sndvol', enabled:true},
    {label:'MUSIC VOLUME', hint:'tap to step through 100 / 75 / 50 / 25 % / off',
     value:SND.mus>0 ? Math.round(SND.mus*100)+' %' : 'OFF', on:SND.on && SND.mus>0, act:'musvol', enabled:true}
  ];
  if(settingsPage===2) return [
    {label:'COLOUR SCHEME', hint:'the two schemes of the forum theme',
     value:ECO.scheme==='void'?'VOID':'FIRE', on:true,
     act:'scheme', enabled:true}
  ];
  if(settingsPage===1) return [
    {label:'RESOLUTION', hint:'canvas scale, lower is cooler but softer',
     value:ECO.res+'x', on:ECO.res!==3, act:'res', enabled:true},
    {label:'BEAM GLOW', hint:'blur around beams, priciest canvas op',
     value:ECO.blur?'OFF':'ON', on:!ECO.blur, act:'blur', enabled:true}
  ];
  const avail = fullscreenAvailable();
  return [
    {label:'FULLSCREEN',
     hint:avail?'removes the browser bars and the black edges'
               :'not supported by this browser',
     value:isFullscreen()?'ON':'OFF', on:isFullscreen(),
     act:'fullscreen', enabled:avail},
    {label:'PRACTICE MODE',
     hint:'a death costs no points',
     value:practiceMode?'ON':'OFF', on:practiceMode,
     act:'practice', enabled:true},
    {label:'PRACTICE LOG', hint:'every wave of this run - copy it for balancing',
     value:'OPEN', on:false, act:'plog', enabled:true},
    {label:'FRAME RATE', hint:'shows the frame rate below the top bar',
     value:showFps?'ON':'OFF', on:showFps, act:'fps', enabled:true},
    {label:'OBJECT COUNT', hint:'ships / shots / debris, below the rate',
     value:showObj?'ON':'OFF', on:showObj, act:'obj', enabled:true}
  ];
}

function drawSettings(){
  if(!settingsOpen) return;
  if(plogOpen){ drawPlog(); return; }
  window._setRects=[];
  // 380 wide since v185: five tabs (CONTROLS added) need the room.
  // v207: the CONTROLS tab is wider - two columns of keys to click.
  const bw=settingsKeysPage()?740:380, bh=40, gap=8;
  // The height follows the page, so a shorter page leaves no hole.
  const rows=Math.max(1, settingsRows().length);
  const hintH=22;   // room for the closing hint, which used to land inside
                    // the option box because it was not accounted for
  const verH=16;    // eigene Zeile fuer die Versionsnummer, aus demselben
                    // Grund getrennt gerechnet statt in den Hinweis gequetscht
  const tabH=22;    // the row of tabs under the title
  const doneH=DONE_H+gap;   // v208: DONE on every tab, as in the other windows
  const rowsH=Math.max(rows, SETTINGS_ROWS_MAX);
  let room=bh*rowsH+gap*(rowsH-1);
  if(settingsKeysPage()) room=Math.max(room, ctlRoom()-gap);
  const mw=bw+gap*2, mh=room+gap*2+30+tabH+doneH+hintH+verH;
  const mx=(W-mw)/2, my=Math.max((H-mh)/2, Math.min(HUD_H+4, H-mh-4));
  uiDialog(mx, my, mw, mh, 'rgba(0,14,6,0.96)', '#00aa44');
  ctx.fillStyle=UI('textBright','#00ee55');
  ctx.font=uiLabel(13, 'bold 13px Courier New');
  ctx.textAlign='center'; ctx.textBaseline='top';
  ctx.fillText('SETTINGS', mx+mw/2, my+9);

  const bx=mx+gap;
  // Tabs: one per page, the open one lit. Each as wide as its name
  // needs, sharing out what is left, so APPEARANCE is not cut short.
  ctx.font = thLabel(10);
  const tws=SETTINGS_TABS.map(n => ctx.measureText(n).width + 8);
  const tsum=tws.reduce((a,b)=>a+b, 0), tfree=bw-(SETTINGS_TABS.length-1)*4;
  let tx=bx;
  for(let t=0;t<SETTINGS_TABS.length;t++){
    const tw=tws[t]*tfree/tsum, ty=my+28;
    const on=(t===settingsPage), hv=hovering(tx, ty, tw, tabH);
    uiCell(tx, ty, tw, tabH, {state:on?'on':(hv?'ready':null)});
    ctx.fillStyle = on ? TH('accentWarm') : (hv ? TH('textBright') : TH('text'));
    ctx.font = thLabel(10); ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(thFit(SETTINGS_TABS[t], tw-6), tx+tw/2, ty+tabH/2+1);
    window._setRects.push({x:tx, y:ty, w:tw, h:tabH, act:'tab'+t});
    tx+=tw+4;
  }
  ctx.textAlign='center'; ctx.textBaseline='top';
  if(settingsPage===SETTINGS_CONTROLS){
    // The keys in the room the rows would take (v207).
    const top=my+30+tabH+gap;
    drawControlsTab(mx, my, mw, top, top+room+gap);
  }
  if(settingsPage===SETTINGS_TARGETING){
    const top=my+30+tabH+gap;
    drawControlsTab(mx, my, mw, top, top+room+gap, true);
  }
  const list=settingsRows();
  for(let i=0;i<list.length;i++){
    const r=list[i];
    setRow(bx, my+30+tabH+gap+i*(bh+gap), bw, bh,
           r.label, r.hint, r.value, r.on, r.act, r.enabled);
  }

  // v208 (Silvio): DONE, as the hangar, support and rearm windows have it
  drawDoneButton(mx+((mw-DONE_W)/2|0), my+mh-hintH-verH-DONE_H-2, DONE_W, 'CHANGES ARE SAVED', null);
  window._setRects.push({x:mx+((mw-DONE_W)/2|0), y:my+mh-hintH-verH-DONE_H-2, w:DONE_W, h:DONE_H, act:'done'});
  ctx.textAlign='center'; ctx.textBaseline='top';
  ctx.fillStyle=UI('edgeLight','#005522'); ctx.font=uiValue(10, false, '9px Courier New');
  ctx.fillText('FS3  '+GAME_VERSION, mx+mw/2, my+mh-hintH-verH+4);
  ctx.fillStyle=UI('textDim','#007733'); ctx.font=uiValue(10, false, '9px Courier New');
  ctx.fillText('tap outside or press '+bindKey('settings')+' to close', mx+mw/2, my+mh-hintH+6);
  ctx.textAlign='left'; ctx.textBaseline='top';
}

// Returns true when the tap was consumed by the panel.
function settingsClick(mx,my){
  if(!settingsOpen) return false;
  if(plogOpen) return plogClick(mx, my);
  const rs=window._setRects||[];
  for(const r of rs){
    if(mx>=r.x&&mx<=r.x+r.w&&my>=r.y&&my<=r.y+r.h){
      if(r.act==='done'){ setSettings(false); return true; }
      if(r.act==='fullscreen') toggleFullscreen();
      else if(r.act==='fps'){ showFps=!showFps; fpsFrames=0; fpsLast=0; }
      else if(r.act==='obj'){ showObj=!showObj; }
      else if(r.act==='practice'){ practiceMode=!practiceMode; practiceTickets(); }
      else if(r.act==='plog'){ plogOpen=true; plogSel=-1; plogTop=Math.max(0, plogRows().length-PLOG_ROWS); }
      else if(r.act==='pagenext'){ settingsPage=(settingsPage+1)%SETTINGS_PAGES; }
      else if(r.act==='pageprev'){ settingsPage=(settingsPage+SETTINGS_PAGES-1)%SETTINGS_PAGES; }
      else if(r.act==='scheme'){ ECO.scheme=(ECO.scheme==='void')?'fire':'void'; ecoSave(); }
      else if(r.act==='res'){
        const _i=ECO_RES_STEPS.indexOf(ECO.res);
        ecoSetRes(ECO_RES_STEPS[(_i+1)%ECO_RES_STEPS.length]);
      }
      else if(r.act==='blur'){ ECO.blur=!ECO.blur; ecoSave(); }
      else if(r.act==='sndon'){ sndToggleMute(); }
      else if(r.act==='sndvol'){ SND.vol=sndStep(SND_VOL_STEPS, SND.vol); sndApplyVolume(); sndSave(); }
      else if(r.act==='musvol'){ SND.mus=sndStep(MUS_VOL_STEPS, SND.mus); sndApplyVolume(); sndSave(); }
      else if(r.act.indexOf('tab')===0){ settingsPage=+r.act.slice(3); ctlEdit=null; ctlSwap=null; }
      else if(r.act.indexOf('key:')===0){
        const q = r.act.split(':'), e2 = {id:q[1], slot:+q[2]};
        ctlEdit = (ctlEdit && ctlEdit.id===e2.id && ctlEdit.slot===e2.slot) ? null : e2; ctlSwap=null; ctlMsgT=0; }
      else if(r.act==='keyreset'){ bindReset(); }
      return true;
    }
  }
  setSettings(false);
  return true;
}

// Symbole statt Text in der Leiste, gezeichnet wie drawGear() und in
// derselben Palette. Keine Emojis: die kaemen in der Systemschrift und
// wuerden neben Courier und den Schiffssymbolen sofort auffallen.
function drawPauseIcon(cx, cy, col, running){
  ctx.fillStyle=col;
  if(running){                      // laeuft -> zwei Balken zum Anhalten
    ctx.fillRect((cx-5)|0,(cy-7)|0,4,14);
    ctx.fillRect((cx+1)|0,(cy-7)|0,4,14);
  } else {                          // steht -> Dreieck zum Weitermachen
    ctx.beginPath();
    ctx.moveTo(cx-4,cy-7); ctx.lineTo(cx+7,cy); ctx.lineTo(cx-4,cy+7);
    ctx.closePath(); ctx.fill();
  }
}

// Schlank, mit Spitze und drei Finnen.
function drawMissileIcon(cx, cy, col){
  ctx.save(); ctx.translate(cx,cy); ctx.fillStyle=col;
  ctx.beginPath();
  ctx.moveTo(9,0); ctx.lineTo(3,-3); ctx.lineTo(-7,-3);
  ctx.lineTo(-7,3); ctx.lineTo(3,3);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3,-3); ctx.lineTo(-6,-7); ctx.lineTo(-9,-7); ctx.lineTo(-7,-3);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3,3); ctx.lineTo(-6,7); ctx.lineTo(-9,7); ctx.lineTo(-7,3);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Gedrungen, stumpfe Nase, breites Leitwerk. Auf 34 px Breite muss der
// Unterschied zur Rakete auf einen Blick sitzen, deshalb der dicke Bauch.
function drawBombIcon(cx, cy, col){
  ctx.save(); ctx.translate(cx,cy); ctx.fillStyle=col;
  ctx.beginPath();
  ctx.ellipse(1,0,7.5,5,0,0,Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4,-5); ctx.lineTo(-10,-8); ctx.lineTo(-10,8); ctx.lineTo(-4,5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ── BAR PULSE ────────────────────────────────────────────────
// Something in the bar calls attention to itself: soft pulses of the
// kit's glow ring, n of them over t steps. weak: the same, dimmed.
// Keys: 'hull', 'swap', 'rearm',
// 'ticket:<kind>'. Game steps, so a pause holds them.
const BAR_PULSE_T = 150, BAR_PULSE_N = 3;
const BAR_CALL_T  = 240, BAR_CALL_N  = 4;      // a button that can now be used
const BAR_WEAK    = 0.4;
let BAR_PULSE = {};
function barPulse(key, weak, t, n){
  BAR_PULSE[key] = {t0:fc, weak:!!weak, t:t||BAR_PULSE_T, n:n||BAR_PULSE_N};
}
function barPulseLevel(key){
  const p = BAR_PULSE[key];
  if(!p) return 0;
  const age = fc - p.t0;
  if(age >= p.t){ delete BAR_PULSE[key]; return 0; }
  const v = 0.5 - 0.5*Math.cos(age/p.t*Math.PI*2*p.n);
  return v * (p.weak ? BAR_WEAK : 1);
}
// A button becoming usable is news once, when it happens - not every
// step it stays usable.
let barSwapWas = false, barRearmWas = false;
function tickBarAttention(){
  if(GS!=='playing' || FS1_MODE){ barSwapWas = false; barRearmWas = false; return; }
  const s = shipSwapReady(), r = rearmReady();
  if(s && !barSwapWas)  barPulse('swap',  false, BAR_CALL_T, BAR_CALL_N);
  if(r && !barRearmWas) barPulse('rearm', false, BAR_CALL_T, BAR_CALL_N);
  barSwapWas = s; barRearmWas = r;
}
function drawHUD(){
  if(GS!=='playing') return;
  drawHUDHLP();
}

// ── F148: THE ORDERS AS BUTTONS IN THE BAR (Silvio, 25.11.2026) ──
// "Also wuerde ich vorschlagen, jeden Befehl zu einem Button mit
// entsprechender Optik zu machen, den der Spieler sogar anklicken kann und
// dann automatisch das betreffende Ziel und ggf. Subsystem anvisiert."
// The words are read once in the briefing; here they stay in view for the
// whole mission, with a tally where a group is meant and a colour once the
// order is settled. Nothing of this touches the field.
const OBJ_BAR_H = 13;        // the strip the squeezed columns give up
const OBJ_BAR_MAX = 4;       // more than four are not read at a glance
const OBJ_BAR_BLINK = 220;   // steps an order blinks after it is settled
// F149 (Silvio, 26.11.2026): "wenn Ziele erfuellt sind, sollten sie nicht
// ewig in der oberen Leiste bleiben, sonst haben wir irgendwann mal zehn
// kleine Knoepfchen da oben". A settled order blinks in its colour and then
// leaves the strip; the pause screen keeps every one of them.
const OBJ_BAR_KEEP = OBJ_BAR_BLINK + 80;
function objBarList(){
  return MLOG.objs.filter(function(o){
    // F164: the clock button stands only while the clock runs - stopped or
    // run out, there is nothing left for it to count down.
    if(o.side === 'uhr')
      return typeof missionTimerLeft === 'function' && missionTimerLeft() >= 0;
    return o.st === 'open' || (fc - (o.stT||0)) < OBJ_BAR_KEEP;
  }).slice(0, OBJ_BAR_MAX);
}
function objBarLabel(o){
  let t = o.kurz || o.txt;
  const c = objTally(o);
  if(c) t += ' (' + c.n + '/' + c.soll + ')';
  // F163 (Silvio, 1.12.2026): "Bestenfalls sollte im Button oben eine
  // Entfernungsanzeige stehen, die immer die aktuelle Entfernung zum
  // Sprungknoten zeigt." Read fresh every frame, in the same metres the
  // target panel uses (72_target.js), so the two never read differently.
  // F164 (Silvio, 2.12.2026): "Der Timer sollte oben rot leuchtend in der
  // Leiste als Button stehen." Read fresh every frame, from the same clock
  // the pause screen reads, so the two can never show different times.
  if(o.side === 'uhr' && typeof missionTimerLeft === 'function'){
    const _l = missionTimerLeft();
    if(_l >= 0) t += ' ' + mlogClock(_l + TICK_HZ - 1);
  }
  if(o.knoten && typeof jnById === 'function'){
    const n = jnById(o.knoten);
    if(n) t += ' ' + Math.round(Math.hypot(n.x*FIELD_K - player.x,
                                           n.y*FIELD_K - player.y)/SIZE_UPM) + 'm';
  }
  return t.toUpperCase();
}
// The ship a button jumps to: the nearest one of its id that may be held.
function objBarTarget(o){
  if(!o || !o.zu || typeof byId !== 'function') return null;
  let best = null;
  // F149: '*' is the nearest enemy worth shooting at, for a hint button in
  // a mission where no own id is the target. An invulnerable hull (the
  // Lucifer) is skipped - sending the player at her would be a lie.
  if(String(o.zu) === '*'){
    if(typeof enemies === 'undefined') return null;
    for(const u of enemies){
      if(u.invuln || !tgtCan(u)) continue;
      if(!best || tgtDist(u) < tgtDist(best)) best = u;
    }
    return best;
  }
  for(const id of String(o.zu).split('+'))
    for(const u of byId(id)){
      if(!tgtCan(u)) continue;
      if(!best || tgtDist(u) < tgtDist(best)) best = u;
    }
  return best;
}
// F151 (Silvio, 26.11.2026): "Protection-Orders haben einen blauen Rahmen um
// die zu beschuetzenden Schiffe. Disabling-Orders einen gelben.
// Destruction-Orders einen roten. Vielleicht sollten wir die Buttons genauso
// zeichnen?" The colour is read from the very place the brackets read theirs
// (missionMark / MARK_COL), so the two can never drift apart. A target with
// no mark of its own takes the colour of the job it plainly is: an enemy is
// there to be destroyed.
function objBarColour(o){
  if(!o) return null;
  // A scan is none of the three jobs - its ring on the ship says it, and a
  // red button would read as "destroy" (F89: a scan target wears no frame).
  if(o.col === 'none') return null;
  // F154: an order may name its own job where the hull cannot say it. The
  // Mauler is marked DESTROY, and killing her engines is an order of its
  // own beside that - two orders on one hull, so one of them states its
  // colour. The words and their colours are still MARK_COL's, never a
  // second list.
  if(o.col && typeof MARK_COL !== 'undefined' && MARK_COL[String(o.col).toUpperCase()])
    return MARK_COL[String(o.col).toUpperCase()];
  // F149 round 6: a hint button is no objective, so it has no job colour of
  // its own to read off a target - but it may state one (M26: the Shivan
  // hunters are there to be shot at). Without col it stays plain, as the
  // support hint and "Hold out!" do.
  if(o.side === 'ruf' || o.side === 'tipp' || o.side === 'uhr') return null;
  const t = objBarTarget(o);
  if(!t) return null;
  if(typeof missionMark === 'function'){
    const word = missionMark(t);
    if(word && typeof MARK_COL !== 'undefined' && MARK_COL[word]) return MARK_COL[word];
  }
  if(typeof MARK_COL === 'undefined') return null;
  return (t.side === 'ally') ? MARK_COL.PROTECT : MARK_COL.DESTROY;
}
// '#rrggbb' with an alpha, for the mark colours, which are hex and not
// theme roles (thRGBA takes a role).
function objBarRGBA(hex, a){
  const h = String(hex).replace('#','');
  const n = parseInt(h.length===3 ? h.replace(/./g, c=>c+c) : h, 16);
  return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
}
// F151: how much of the job colour is washed over the plate. Silvio saw
// three steps and took this one - the ring alone was too faint, a full
// colour field too loud.
var OBJ_COL_WASH = 0.10;
// thGlowPath in the colour of the job instead of the theme's own glow, with
// the job's colour washed over the plate so the button reads as red, yellow
// or blue at a glance and not only at its edge.
function objBarGlow(x, y, w, h, c, k, col){
  ctx.save();
  if(OBJ_COL_WASH > 0){
    thChamferPath(x+0.5, y+0.5, w-1, h-1, c);
    ctx.fillStyle = objBarRGBA(col, OBJ_COL_WASH); ctx.fill();
  }
  ctx.lineWidth = 1.6;
  ctx.shadowColor = objBarRGBA(col, 0.35*k); ctx.shadowBlur = 7;
  ctx.strokeStyle = objBarRGBA(col, 0.72 + 0.20*k);
  thChamferPath(x+0.8, y+0.8, w-1.6, h-1.6, c); ctx.stroke();
  ctx.restore();
}
function objBarSub(u, name){
  if(!u || !name || !u.subs) return null;
  for(const s of u.subs) if(s.id === name && !s.dead) return s;
  return null;
}
function drawBarObjectives(x0, y0, w, h){
  window._objBtns = [];
  const list = objBarList();
  if(!list.length) return;
  const gap = 4, bh = h - 2, pad = 14;
  ctx.textBaseline = 'middle';
  // Silvio, 26.11.2026: each button only as wide as its own words need, not
  // stretched over the whole strip. If they do not all fit, they share what
  // there is in proportion to their length and thFit cuts what is over.
  const labs = list.map(objBarLabel);
  ctx.font = thValue(8, true);
  const want = labs.map(t => Math.ceil(ctx.measureText(t).width) + pad);
  const room = w - gap*(list.length-1);
  let sum = want.reduce((a, b) => a + b, 0);
  const wide = sum > room ? want.map(v => v*room/sum) : want;
  let bx = x0;
  for(let i = 0; i < list.length; i++){
    const o = list[i], bw = wide[i];
    const rr = {x:bx, y:y0, w:bw, h:bh, o:o};
    // F149: the support hint has no ship to jump to; it opens the call menu.
    const can = (o.side === 'ruf') || !!objBarTarget(o);
    const hov = can && hovering(bx, y0, bw, bh);
    thButton(bx, y0, bw, bh, hov ? 'ready' : null);
    // A slow swell on the ring, so an order is not overlooked in a fight
    // (Silvio: "ein deutlich sichtbarer, leicht wabernder Glow").
    // F151: in the colour of the job, the same one its brackets wear.
    const swell = 0.55 + 0.45*Math.sin(fc*0.045 + i*0.9);
    const jobCol = objBarColour(o);
    if(jobCol) objBarGlow(bx, y0, bw, bh, 4, swell, jobCol);
    else thGlowPath(bx, y0, bw, bh, 4, swell);
    // Blinking belongs to the moment an order is settled, not to its
    // whole life - a bar that never stops moving is the clutter again.
    let a = 1;
    const age = fc - (o.stT||0);
    if(o.st !== 'open' && age < OBJ_BAR_BLINK) a = 0.4 + 0.6*Math.abs(Math.sin(age*0.16));
    ctx.globalAlpha = a;
    ctx.fillStyle = MLOG_COL[o.st] || TH('text');
    ctx.font = thValue(8, true);
    ctx.textAlign = 'center';
    ctx.fillText(thFit(labs[i], bw-6), bx + bw/2, y0 + bh/2 + 0.5);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
    window._objBtns.push(rr);
    bx += bw + gap;
  }
}
function objBarClick(p){
  for(const rr of (window._objBtns||[])){
    if(p.x < rr.x || p.x > rr.x+rr.w || p.y < rr.y || p.y > rr.y+rr.h) continue;
    if(rr.o.side === 'ruf'){ setCallMenu(true); return true; }
    const t = objBarTarget(rr.o);
    if(t) tgtSet(t, objBarSub(t, rr.o.sub));
    return true;        // the strip swallows the click either way
  }
  return false;
}

// THE HLP BAR
// Same geometry as the old bar down to the pixel, so every pointer rectangle
// and everything that reads them keeps working. What changed is the surface:
// one palette, a bevel at rest, a glow ring for emphasis, and colour kept
// for meaning - green and amber for the hull, blue for the shield, the
// accent for anything that can be pressed.
function drawHUDHLP(){
  // The bar since v186 (variant A, Silvio): 54 high as before, everything
  // the player needs in one line - score, the three stores, the
  // banks, support, tickets and the five buttons. Nothing on the field.
  var H2=HUD_H, mid=(H2/2)|0;
  // F148 (Silvio, 25.11.2026, with his edited screenshot of the bar): the
  // stores and the two bank panels give up the foot of the bar,
  // and the strip that frees carries the mission's orders as buttons. The
  // bar does not grow; only these columns are squeezed. Everything right
  // of them - support, radar, target view, buttons - keeps the full height.
  var OBJ_H=OBJ_BAR_H, HB=H2-OBJ_H, midB=(HB/2)|0;

  thPanel(0, 0, W, H2, TH('barTop'), TH('panelBack'));
  ctx.fillStyle=TH('panelBack'); ctx.fillRect(0, H-8, W, 8);
  ctx.strokeStyle=TH('edgeLight'); ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(0, H2-0.5); ctx.lineTo(W, H2-0.5); ctx.stroke();
  ctx.textBaseline='middle'; ctx.textAlign='left';
  function lab(t, x, y){ ctx.fillStyle=TH('textDim'); ctx.font=thLabel(7); ctx.fillText(t, x, y); }

  // 1  SCORE, WAVE, TIME - one narrow column
  lab('SCORE', 6, 9);
  ctx.fillStyle=TH('textBright'); ctx.font=thValue(13, true);
  ctx.fillText(String(score).padStart(7,'0'), 6, 21);
  lab('WAVE', 6, H2-20);
  ctx.fillStyle=TH('textBright'); ctx.font=thValue(11, true);
  ctx.fillText(String(wave).padStart(3,'0'), 34, H2-20);
  lab('TIME', 6, H2-8);
  ctx.fillStyle=callMenu?TH('textDim'):TH('text'); ctx.font=thValue(10, false);
  ctx.fillText(fmtTime(runTime), 34, H2-8);
  var x=72; thDivider(x, 4, H2-4); x+=6;

  // 2  HULL, SHIELD, ENERGY - three bars, the share at the end (v210:
  // narrower, and PRIMARY, SECONDARY, SUPPORT too: room for the radar)
  var objX0=x;                                   // F148: the strip starts here
  var bw=50, bh=Math.max(4, (HB-13)/3-5), gap=(HB-6)/3, bx=x+34;
  var hR=Math.max(0, player.hp/player.maxHp);
  var sR=player.maxSh ? Math.max(0, player.sh/player.maxSh) : 0;
  var eR=player.enMax ? Math.max(0, player.en/player.enMax) : 0;
  var rows=[['HULL', hR], ['SHIELD', sR], ['ENERGY', eR]];
  for(var i=0;i<3;i++){
    var y=4+i*gap;
    lab(rows[i][0], x, y+3);
    ctx.fillStyle=TH('edgeDark'); ctx.fillRect(bx, y, bw, bh);
    if(i===0){
      ctx.globalAlpha=(hR<=HULL_CRIT)?(0.55+0.45*Math.sin(fc*0.22)):1;
      ctx.fillStyle=hullCol(hR);
    } else if(i===1) ctx.fillStyle=sR>.5?'#0099ff':'#0055cc';
    else ctx.fillStyle=(player.enEmptyT>0 && fc%8<4) ? '#ff5a44' : '#ffc23a';
    ctx.fillRect(bx, y, (bw*rows[i][1])|0, bh);
    ctx.globalAlpha=1;
    thBevel(bx, y, bw, bh);
    if(i===0){
      var hPl=barPulseLevel('hull');
      if(hPl>0){ ctx.fillStyle='rgba(77,255,136,'+(0.35*hPl).toFixed(3)+')'; ctx.fillRect(bx, y, bw, bh);
                 thGlowPath(bx-3, y-3, bw+6, bh+6, 3, hPl); }
    }
    if(i===1 && player.shDelay===0 && player.sh<player.maxSh && fc%30<15){
      ctx.fillStyle='rgba(0,100,200,0.2)'; ctx.fillRect(bx, y, bw, bh);
    }
    ctx.fillStyle=TH('text'); ctx.font=thValue(8, false); ctx.textAlign='right';
    ctx.fillText(Math.round(rows[i][1]*100)+'%', bx+bw+23, y+bh/2+0.5); ctx.textAlign='left';
  }
  if(player.enEmptyT>0) player.enEmptyT--;
  x=bx+bw+27; thDivider(x, 4, HB-4); x+=6;

  // 3  free: the lives stood here until F234. The place is kept for the
  // afterburner and the countermeasures (Silvio, 23.12.2026).
  abBar(x, HB, lab);                             // F240
  x+=40; thDivider(x, 4, HB-4); x+=6;

  // 4  PRIMARY: one row per bank, the firing ones lit, linked ones joined
  // by a bracket. A tap on the panel steps the mode, like the wheel.
  var pb=player.pb||[], fire=firingBanks(), prow=(HB-12)/Math.max(2, pb.length);
  var px0=x;
  lab('PRIMARY', x, 6);
  var nM=primaryCount(player.ship);
  for(var pi=0;pi<pb.length;pi++){
    var py=12+pi*prow+prow/2, on=fire.indexOf(pb[pi])>=0;
    var pw=priDefP(pb[pi].key), poor=player.en<pw.en;
    ctx.fillStyle=on?TH('accent'):TH('textDim'); ctx.font=thLabel(7);
    ctx.fillText(String(pi+1), x, py);
    ctx.fillStyle=on?(poor?'#ff5a44':TH('textBright')):TH('textDim'); ctx.font=thValue(8, on);
    // F89 (Silvio, 23.10.2026): names a size smaller and the panel narrower,
    // so the target view grows; the longest name still fits whole
    ctx.fillText(thFit(weaponName(pw).toUpperCase(), 64), x+9, py);
    var g=(pb.length>=2 && nM>=2) ? Math.ceil((nM-pi)/2) : Math.max(1, nM);
    ctx.fillStyle=TH('textDim'); ctx.font=thValue(8, false); ctx.textAlign='right';
    ctx.fillText(g+'×', x+86, py); ctx.textAlign='left';
  }
  if(fire.length>1){
    ctx.strokeStyle=TH('accent'); ctx.lineWidth=1.2;
    var y0=12+prow*0.5-4, y1=12+prow*(pb.length-0.5)+4;
    ctx.beginPath(); ctx.moveTo(x+91,y0); ctx.lineTo(x+94,y0); ctx.lineTo(x+94,y1); ctx.lineTo(x+91,y1); ctx.stroke();
    ctx.fillStyle=TH('accent'); ctx.font=thLabel(6);
    ctx.save(); ctx.translate(x+100,(y0+y1)/2); ctx.rotate(-Math.PI/2); ctx.textAlign='center'; ctx.fillText('LINK',0,0); ctx.restore();
  }
  window._priRect=(pb.length>=2)?{x:px0-3, y:3, w:106, h:HB-5}:null;
  if(window._priRect && hovering(px0-3, 3, 106, HB-5)) thGlowPath(px0-3, 3, 104, HB-5, 4, 0.35);
  x+=106; thDivider(x, 4, HB-4); x+=6;

  // 5  SECONDARY: one row per bank with its own rack, the chosen one lit.
  // A tap on another row chooses it, on the chosen one it fires (touch).
  var sb=player.sb||[], srow=(HB-12)/Math.max(3, sb.length);
  lab('SECONDARY', x, 6);
  window._secRows=[]; window._secBtnRect=null;
  for(var si=0;si<sb.length;si++){
    var sy=12+si*srow+srow/2, son=(si===player.sSel), sw=secDefP(sb[si].key);
    var rr={x:x-2, y:sy-srow/2+1, w:94, h:srow-2, i:si};
    if(son){
      // The theme's own glow, not a fixed orange (it read red on Void).
      ctx.fillStyle='rgba('+TH('glow')+',0.30)'; ctx.fillRect(rr.x, rr.y, rr.w, rr.h);
      window._secBtnRect=rr;
    } else if(hovering(rr.x, rr.y, rr.w, rr.h)){ ctx.fillStyle='rgba(255,255,255,0.05)'; ctx.fillRect(rr.x, rr.y, rr.w, rr.h); }
    // F243: every bank reloads on its own clock, the ones not chosen too
    if(sb[si].t>0 && sb[si].cd){
      ctx.fillStyle=son?TH('accent'):TH('textDim');
      ctx.fillRect(rr.x, rr.y+rr.h-2, (rr.w*(1-sb[si].t/sb[si].cd))|0, 2);
    }
    ctx.fillStyle=son?TH('accent'):TH('textDim'); ctx.font=thLabel(7); ctx.fillText(String(si+1), x, sy);
    ctx.fillStyle=son?TH('textBright'):(sb[si].ammo?TH('text'):TH('textDim')); ctx.font=thValue(8, son);
    ctx.fillText(thFit(weaponName(sw).toUpperCase(), 57), x+9, sy);
    ctx.fillStyle=sb[si].ammo?(son?TH('textBright'):TH('text')):'#ff5a44'; ctx.font=thValue(9, true); ctx.textAlign='right';
    ctx.fillText(String(sb[si].ammo).padStart(2,'0'), x+88, sy); ctx.textAlign='left';
    window._secRows.push(rr);
  }
  x+=96;
  drawBarObjectives(objX0, HB, x-objX0, OBJ_H);     // F148
  thDivider(x, 4, H2-4); x+=5;

  // 6  SUPPORT - a narrow button
  var alX=x, alBW=50, alBH=H2-10, alBY=5;
  var alRdy=allyReady(), alCan=alRdy && anyTicket();
  thButton(alX, alBY, alBW, alBH, btnState(alCan, callMenu, hovering(alX, alBY, alBW, alBH)));
  lab('SUPPORT', alX+4, alBY+7);
  ctx.fillStyle=alCan?TH('accent'):TH('textDim'); ctx.font=thValue(9, true);
  ctx.fillText(thFit(alRdy?(anyTicket()?'READY':'NO PTS'):(allies.length?'DEPLOYED':'STANDBY'), alBW-8), alX+4, mid+1);
  lab('['+bindKey('call')+']', alX+4, alBY+alBH-7);
  window._allyBtnRect={x:alX, y:alBY, w:alBW, h:alBH};
  x+=alBW+5;

  // 7  (v202: the support tickets are gone - support is paid in points)
  ctx.textBaseline='middle';

  // 8  The buttons, each with its key at the foot (Silvio, v186: the ones
  // without a letter stood lower than the others). F89 (Silvio,
  // 23.10.2026): ship and weapon swap sit next to SUPPORT; right of the
  // radar only the system buttons remain (sound, settings, pause), and the
  // target view grows by the width that freed.
  var bW=22, bG=3, bY=4, bH=H2-8, bX0=W-3*bW-2*bG-4;
  function keyHint(bx, key, c){
    ctx.save(); ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.font=thLabel(8); ctx.fillStyle=c; ctx.fillText(key, bx+bW/2, bY+bH-4); ctx.restore();
  }
  var icy=bY+(bH-11)/2+5.5;    // the middle of what the letter leaves
  var hideSwap=FS1_MODE;
  // V
  var swX=x;
  if(!hideSwap){
    var swSt=btnState(shipSwapReady()||shipMenu, shipMenu, hovering(swX, bY, bW, bH));
    thButton(swX, bY, bW, bH, swSt);
    var swPl=barPulseLevel('swap'); if(swPl>0) thGlowPath(swX-3, bY-2, bW+6, bH+4, 5, swPl);
    var swC=btnText(swSt); drawShipsIcon(swX+bW/2, icy, swC); keyHint(swX, bindKeyShort('ship'), swC);
    window._shipBtnRect={x:swX, y:bY, w:bW, h:bH};
  } else window._shipBtnRect=null;
  // R
  var rmX=swX+bW+bG;
  if(!hideSwap){
    var rmSt=btnState(rearmReady()||rearmMenu, rearmMenu, hovering(rmX, bY, bW, bH));
    thButton(rmX, bY, bW, bH, rmSt);
    var rmPl=barPulseLevel('rearm'); if(rmPl>0) thGlowPath(rmX-3, bY-2, bW+6, bH+4, 5, rmPl);
    var rmC=btnText(rmSt); drawMissilesIcon(rmX+bW/2, icy, rmC); keyHint(rmX, bindKeyShort('rearm'), rmC);
    window._rearmBtnRect={x:rmX, y:bY, w:bW, h:bH};
    x=rmX+bW+5;
  } else window._rearmBtnRect=null;
  // v210: radar and target view in one window (72_target.js), from here to
  // the system buttons
  if(typeof drawBarScope==='function') drawBarScope(x, bX0);
  ctx.textBaseline='middle';
  // M
  drawMuteButton(bX0, bY, bW, bH, bindKeyShort('sound'));
  // S
  var stbX=bX0+(bW+bG);
  var stbSt=btnState(true, settingsOpen, hovering(stbX, bY, bW, bH));
  thButton(stbX, bY, bW, bH, stbSt);
  var stbC=btnText(stbSt); drawGearSolid(stbX+bW/2, icy, 5.6, stbC); keyHint(stbX, bindKeyShort('settings'), stbC);
  window._settingsBtnRect={x:stbX, y:bY, w:bW, h:bH};
  // P
  var pbX=bX0+2*(bW+bG);
  var pbSt=btnState(true, paused, hovering(pbX, bY, bW, bH));
  thButton(pbX, bY, bW, bH, pbSt);
  var pbC=btnText(pbSt); drawPauseIcon(pbX+bW/2, icy, pbC, !paused); keyHint(pbX, bindKeyShort('pause'), pbC);
  window._pauseBtnRect={x:pbX, y:bY, w:bW, h:bH};

  ctx.textAlign='left'; ctx.textBaseline='top';
}
// The icons of the bar (v186, Silvio: variant 3 and gear B).
// Two fighters seen from above, the upper one filled, the lower in outline.
const ICO_SHIP = [[7,0],[2,-1.4],[-1,-5],[-3.5,-5],[-2.5,-1.6],[-6,-1.6],[-7,-3],[-8,-3],[-7.2,0],[-8,3],[-7,3],[-6,1.6],[-2.5,1.6],[-3.5,5],[-1,5],[2,1.4]];
const ICO_MISSILE = [[7.5,0],[4.5,-1.6],[-4.5,-1.6],[-7,-4],[-7.5,-4],[-6.5,-1.6],[-6.5,1.6],[-7.5,4],[-7,4],[-4.5,1.6],[4.5,1.6]];
function icoShape(P, cx, cy, s, col, fill){
  ctx.beginPath();
  for(let i=0;i<P.length;i++){ const x=cx+P[i][0]*s, y=cy+P[i][1]*s; if(i) ctx.lineTo(x,y); else ctx.moveTo(x,y); }
  ctx.closePath();
  if(fill){ ctx.fillStyle=col; ctx.fill(); } else { ctx.strokeStyle=col; ctx.lineWidth=1.1; ctx.stroke(); }
}
function drawShipsIcon(cx, cy, col){
  icoShape(ICO_SHIP, cx, cy-3.5, 0.55, col, true);
  icoShape(ICO_SHIP, cx, cy+3.5, 0.55, col, false);
}
// Two missiles in the same way.
function drawMissilesIcon(cx, cy, col){
  icoShape(ICO_MISSILE, cx, cy-3.5, 0.7, col, true);
  icoShape(ICO_MISSILE, cx, cy+3.5, 0.7, col, false);
}
// A solid gear with eight teeth and a hole: the thin one read as a sun.
function drawGearSolid(cx, cy, r, col){
  const n=8, ro=r*1.2, ri=r*0.86, hole=r*0.38, tw=Math.PI/n*0.55;
  ctx.beginPath();
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n;
    const pts=[[a-tw*1.25,ri],[a-tw*0.8,ro],[a+tw*0.8,ro],[a+tw*1.25,ri]];
    for(let j=0;j<4;j++){ const x=cx+Math.cos(pts[j][0])*pts[j][1], y=cy+Math.sin(pts[j][0])*pts[j][1]; if(i||j) ctx.lineTo(x,y); else ctx.moveTo(x,y); }
    ctx.arc(cx, cy, ri, a+tw*1.25, (i+1)*2*Math.PI/n-tw*1.25);
  }
  ctx.closePath();
  ctx.moveTo(cx+hole, cy); ctx.arc(cx, cy, hole, 0, Math.PI*2, true);
  ctx.fillStyle=col; ctx.fill('evenodd');
}


// Where the mouse is sitting, in game coordinates, whether or not it is
// allowed to steer. MOUSE deliberately stops updating over the bar so the
// ship does not follow a hand reaching for a button; this one keeps
// looking, because the bar needs to know what is being pointed at.
// Off the canvas entirely it goes to -1, which is inside nothing.
const HOVER = {x:-1, y:-1};
function hovering(x, y, w, h){
  return HOVER.x>=x && HOVER.x<=x+w && HOVER.y>=y && HOVER.y<=y+h;
}
// The pointer belongs over the bar and not over the field, where the ship
// is the pointer. It also stays visible whenever the game is not running:
// a panel, a held pause, a manual one, the title, the end of a run.
function syncCursor(){
  const hide = GS==='playing' && !paused && !panelOpen() && (HOVER.y>=HUD_H || FILM);
  if(hide) document.body.classList.add('nocursor');
  else     document.body.classList.remove('nocursor');
}
// ── CALL MENU ──────────────────────────────────────────────────
// The game pauses while the menu is open, otherwise
// picking on a tablet would be a blind guess mid-fight.
// ── SHIP SWITCH ──────────────────────────────────────────────
// Stats for any hull. Hulls outside PLAYER_SHIPS (the FS1 roster) get the
// old fighter or bomber defaults.
function isBomberHull(key){ return hullClass(key)==='bo'; }
// Faction of a capital hull, read from the key and not from a unit's faction
// field: a defector carries 'hol' or 'renegade' there while still flying the
// hull it always had, and the hull is what has a hangar.
const HULL_FAC = {
  detyphon:'vasudan', dehatshepsut:'vasudan',
  deorionleft:'terran', deorionright:'terran', dehecate:'terran',
  ntfdeorion:'terran', ntfdehecate:'terran',
  sdcolossus:'gtva'
};
function hullFac(key){ return HULL_FAC[key] || ''; }
function shipFac(key){
  for(const s of PLAYER_SHIPS) if(s.key===key) return s.fac || '';
  return '';
}
// A hangar hands out hulls of its own faction. The Colossus is a joint yard
// and serves both.
function hangarServes(hangarFac, shipFac_){
  return hangarFac==='gtva' || (!!hangarFac && hangarFac===shipFac_);
}
// The Colossus counts as a hangar although her class is sd, no other sd hull
// does, and she is the only one that can be on the allied side anyway.
function isHangarShip(a){
  if(!a || a.small || a.dead || a.warpOut) return false;
  return hullClass(a.img)==='de' || a.img==='sdcolossus';
}
// Every friendly hangar out there right now. Two destroyers of different
// factions both count and their lists add up, rather than one winning.
function hangarFacs(){
  const out=[];
  for(const a of allies){
    if(!isHangarShip(a)) continue;
    const f=hullFac(a.img);
    if(f && out.indexOf(f)<0) out.push(f);
  }
  return out;
}
function colossusOnField(){
  for(const a of allies) if(a.colossus && !a.dead && !a.warpOut) return true;
  return false;
}
// Is this hull on offer from anything currently on the field?
function shipOffered(key){
  const sf=shipFac(key);
  const hf=hangarFacs();
  for(let i=0;i<hf.length;i++) if(hangarServes(hf[i], sf)) return true;
  return false;
}
// Hulls a mission can put the player into that no roster offers.
const EXTRA_SHIPS = {
  fipegasus: {key:'fipegasus', name:'GTF Pegasus', fac:'terran', spd:4.08,   // v211: FS 90 m/s
              turn:0.17,
              hp:76, sh:85, sec:20},
  // Vasudan stealth fighter, lent for the reactor scan (M71, v170).
  fiptah:    {key:'fiptah', name:'GVF Ptah', fac:'vasudan', spd:4.08,   // v211: FS 90 m/s
              turn:0.17,
              hp:76, sh:85, sec:20},
  // A captured Shivan fighter, for the flight beyond the second portal
  // (M78, v177). Flown by a Terran pilot it is FreeSpace's "SF Mara
  // (terrans)": 475/700 in the table, far tougher than the AI's (v185).
  // F27 (v250): the FS1 strand flies the original's Alpha 1 hull; the
  // Valkyrie is not in the roster, so she is lent like these.
  fivalyrie: {key:'fivalyrie', name:'GTF Valkyrie', fac:'terran', spd:85*3.4/75,   // FS 85 m/s
              turn:0.17,
              hp:69, sh:51, sec:13},
  // F174 (STR round 2): the Zeus of str07 and the Loki of str09, lent the
  // way the Valkyrie is. Hull and shield from SMALL_TBL, speed from the FS
  // table (Zeus 55 m/s, Loki 75 m/s).
  bozeus:    {key:'bozeus', name:'GTB Zeus', fac:'terran', spd:55*3.4/75,
              turn:0.12,
              hp:69, sh:115, sec:10},
  filoki:    {key:'filoki', name:'GTF Loki', fac:'terran', spd:75*3.4/75,
              turn:0.17,
              hp:86, sh:103, sec:20},
  fimara:    {key:'fimara', name:'SF Mara', fac:'shivan', spd:3.4,   // v211: FS 75 m/s (terrans)
              turn:0.18,
              hp:164, sh:179, sec:20},
  // The Dragon taken in M21, flown by a Terran pilot (M22, v329). FS1's
  // "SF Dragon#Terrans" keeps the Dragon's own hull and shields (100/700
  // in ships.tbl) and only loses her reverse and slide, so the numbers
  // are the AI Dragon's: a glass hull behind the strongest shield of any
  // fighter. 75 m/s, pitch rotation 2.5 s.
  fidragon:  {key:'fidragon', name:'SF Dragon', fac:'shivan', spd:3.4,
              turn:0.17,
              hp:34, sh:179, sec:20}
};
// The player's own hull while a mission lends another, or ''.
let forcedPrev = '';
// sec: the secondary that goes with the hull for this mission.
let forcedSecPrev = '';
// sec: a weapon the mission needs, into the first secondary bank (v186).
function forceShip(key, sec){
  if(!forcedPrev){ forcedPrev = player.ship; }
  applyShip(key);
  if(sec) missionSec(arsenalKey(sec), false);
  // F27: the FS1 strand assigns the original's hull silently (no extra
  // overlays in that strand).
  if(typeof currentEra === 'undefined' || (currentEra !== 'fs1' && currentEra !== 'str')) notice(shipStats(key).name.toUpperCase()+' ASSIGNED', 'info');
}
// The next wave hands the player's own hull back, refitted with its own
// banks.
function releaseShip(){
  if(!forcedPrev) return;
  const k = forcedPrev; forcedPrev = '';
  forcedSecPrev = '';
  applyShip(k);
}
function shipStats(key){
  for(const s of PLAYER_SHIPS) if(s.key===key) return s;
  if(EXTRA_SHIPS[key]) return EXTRA_SHIPS[key];
  const b = isBomberHull(key);
  const v = SMALL_TBL[key] || [100,100];
  const fsv = (typeof SMALL_VEL !== 'undefined') ? SMALL_VEL[key] : 0;   // v211: FS speed
  return {key:key, name:key, spd:fsv ? fsv*SMALL_SPD_ANCHOR : (b?PLAYER_SPD_BOMBER:PLAYER_SPD_FIGHTER), turn:PLAYER_TURN,
          hp:v[0], sh:v[1], sec:b?10:20};
}
// Puts the player into a hull. Without keep everything is refilled. With
// keep - fractions of the old hull, shields and ammo - the state carries
// over in proportion, so a half wrecked fighter stays half wrecked on a
// tougher hull instead of gaining or losing absolute points.
function applyShip(key, keep){
  const s = shipStats(key);
  player.ship   = key;
  player._sheetKey = null;          // sheetPlayer() puts the sheet values on next step
  // v211: the hull's FS speed (smallSpd, TEMPO_K included), else as before
  player.spd    = s.spd*TEMPO_K;     // v211: s.spd is the FS speed (rosters, SMALL_VEL)
  player.mvx = 0; player.mvy = 0;     // a new hull starts at rest
  player.turn   = s.turn;
  player.baseHp = s.hp;
  player.maxHp  = Math.round(s.hp*(player.hullMult||1));
  player.hp     = player.maxHp;
  player.maxSh  = s.sh;
  resetPlayerShield();
  // The banks of the hull (v186): its own store, its own racks.
  const enF = (keep && player.enMax) ? player.en/player.enMax : 1;
  player.en = null;
  applyLoadout(keep ? keep.sec : null);
  if(keep){
    player.hp      = Math.max(1, Math.round(player.maxHp*keep.hp));
    player.sh      = Math.min(player.maxSh, Math.round(player.maxSh*keep.sh));
    player.en      = player.enMax*enF;
  }
  // v202: a new hull is no damage taken - the practice log starts counting
  // from her (it read the change as damage from 'other', M62)
  try{ if(PL){ PL._hp = player.hp; PL._sh = player.sh; } }catch(ePL){}
}
// Unlocks follow the score within a run. Several thresholds can fall in
// one step, e.g. after a big bonus, so this loops.
function tickShipUnlocks(){
  if(GS!=='playing' || FS1_MODE) return;
  // Counted from the start of the cycle: every cycle opens its own roster.
  if(cycleTabs()){
    // Two fleets, each opening down its own list.
    for(const f of FLEET_TABS){
      const list = facShips(f);
      while((shipUnlockedFac[f]||0) < list.length &&
            score-cycleBase >= PLAYER_SHIPS[list[shipUnlockedFac[f]]].unlock){
        const s = PLAYER_SHIPS[list[shipUnlockedFac[f]]];
        shipUnlockedFac[f] = (shipUnlockedFac[f]||0) + 1;
        notice(s.name.toUpperCase()+' AVAILABLE', 'unlock');
      }
    }
    shipUnlocked = (shipUnlockedFac.terran||0) + (shipUnlockedFac.vasudan||0);
    return;
  }
  while(shipUnlocked < PLAYER_SHIPS.length && score-cycleBase >= PLAYER_SHIPS[shipUnlocked].unlock){
    const s = PLAYER_SHIPS[shipUnlocked++];
    notice(s.name.toUpperCase()+' AVAILABLE', 'unlock');
  }
}
// The switch lands from an allied destroyer's hangar, so one has to be on
// the field. The campaign mode assigns its hulls itself.
function shipSwapReady(){
  if(GS!=='playing' || FS1_MODE || inJump()) return false;
  if(forcedPrev) return false;      // this mission's hull is not negotiable
  if(shipUnlocked<2) return false;
  // One switch per wave, except while the Colossus is on station: her yard
  // stays open, and only the first switch of a wave refits.
  if(shipSwapWave===wave && !colossusOnField()) return false;
  // Something other than the active hull has to be unlocked AND on offer
  // from a hangar that is actually on the field.
  for(let i=0;i<PLAYER_SHIPS.length;i++){
    if(!shipIsOpen(i)) continue;
    const s=PLAYER_SHIPS[i];
    if(s.key!==player.ship && shipOffered(s.key)) return true;
  }
  return false;
}
function setShipMenu(open){
  if(!open && shipMenu) holdResume();
  shipMenu = open;
  if(open) hgShow = null;
  // Two panels at once meant closing one took the pause the other still
  // needed, so opening one closes the other.
  if(open) callMenu = false;
  syncPause();
  if(!open && GS==='playing'){ mouseHold(); }
  syncCursor();
}
function toggleShipMenu(){
  if(shipMenu){ setShipMenu(false); return; }
  if(!shipSwapReady()) return;
  if(callMenu) setCallMenu(false);
  // The tab of the hull being flown, if its hangar is here; otherwise
  // the first fleet that has one.
  if(cycleTabs()) hangarTab = pickTab(hangarTabOpen, shipFac(player.ship));
  setShipMenu(true);
}
function swapShip(key){
  if(!shipMenu || key===player.ship) return;
  const i = PLAYER_SHIPS.findIndex(function(s){return s.key===key;});
  if(i<0 || !shipIsOpen(i)) return;
  if(!shipOffered(key)) return;
  // The first switch of a wave arrives fresh. A further one is only reachable
  // at the Colossus and carries the current state over in proportion, so the
  // open yard cannot be used as a repair bay.
  const again = (shipSwapWave===wave);
  const keep  = again ? {hp:  player.maxHp>0  ? player.hp/player.maxHp       : 1,
                         sh:  player.maxSh>0  ? player.sh/player.maxSh       : 0,
                         sec: player.secMax>0 ? player.secAmmo/player.secMax : 0} : null;
  setShipMenu(false);
  applyShip(key, keep);
  shipSwapWave = wave;
  notice(PLAYER_SHIPS[i].name.toUpperCase()+(again?' - NO REFIT':''), 'good');
}
// ── FLEET TABS (v163) ───────────────────────────────────────
// From the Shivan cycle on both fleets serve, each on its own tab, in the
// hangar and in the support menu (Silvio). Hangar: a tab is open while an
// allied destroyer of that fleet is on the field; the Colossus serves both,
// and with no hangar there is no switch at all. Support: the same rule, but
// with no allied destroyer on the field both tabs are open.
const FLEET_TABS = ['terran','vasudan'];
const FLEET_TAB_LABEL = {terran:'TERRAN', vasudan:'VASUDAN'};
const FLEET_TAB_H = 22;
let hangarTab = 'terran', callTab = 'terran';
function hangarTabOpen(fac){
  const hf = hangarFacs();
  return hf.indexOf(fac) >= 0 || hf.indexOf('gtva') >= 0;
}
function callTabOpen(fac){
  if(!allyFacOn(fac)) return false;
  if(!cycleTabs()) return true;
  return !hangarFacs().length || hangarTabOpen(fac);
}
// The preferred tab if it is open, else the first open one.
function pickTab(openFn, prefer){
  if(prefer && openFn(prefer)) return prefer;
  for(const f of FLEET_TABS) if(openFn(f)) return f;
  return prefer || FLEET_TABS[0];
}
// The other tab, if it is open. Tab and the arrow keys come through here.
function nextTab(cur, openFn){
  for(const f of FLEET_TABS) if(f!==cur && openFn(f)) return f;
  return cur;
}
// Two tabs across the panel. A shut one is drawn dark and takes no tap.
function drawFleetTabs(x, y, w, cur, openFn, rects){
  const gap = 4, tw = (w - gap)/2;
  for(let i=0;i<FLEET_TABS.length;i++){
    const f = FLEET_TABS[i], tx = x + i*(tw+gap);
    const open = openFn(f), on = open && f===cur;
    const hv = open && !on && hovering(tx, y, tw, FLEET_TAB_H);
    uiCell(tx, y, tw, FLEET_TAB_H, {state: on ? 'on' : (!open ? 'off' : (hv ? 'ready' : null))});
    ctx.fillStyle = on ? TH('accentWarm') : (open ? (hv ? TH('textBright') : TH('text')) : TH('textDim'));
    ctx.font = thLabel(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(FLEET_TAB_LABEL[f], tx+tw/2, y+FLEET_TAB_H/2+1);
    if(open) rects.push({x:tx, y:y, w:tw, h:FLEET_TAB_H, tab:f});
  }
  ctx.textAlign = 'left';
}
// Two arrows passing each other.
function drawSwapIcon(cx, cy, col){
  ctx.save();
  ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(cx-6,cy-3); ctx.lineTo(cx+3,cy-3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx+7,cy-3); ctx.lineTo(cx+2,cy-6.5); ctx.lineTo(cx+2,cy+0.5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx+6,cy+3); ctx.lineTo(cx-3,cy+3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx-7,cy+3); ctx.lineTo(cx-2,cy-0.5); ctx.lineTo(cx-2,cy+6.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// Filled pips for a value against its steps, so players compare hulls
// without reading raw numbers.
function statPips(x, y, v, steps, lit){
  // Restores the fill colour it found. Without this the next text drawn
  // inherited the colour of the last pip, which is why the AGI label was
  // bright behind a full speed bar and dark behind an empty one.
  const prevFill = ctx.fillStyle;
  let n = 0; for(const s of steps) if(v>=s-1e-9) n++;
  for(let i=0;i<steps.length;i++){
    ctx.fillStyle = i<n ? lit : '#1c2a22';
    ctx.fillRect(x+i*7, y, 5, 5);
  }
  ctx.fillStyle = prevFill;
}
// Faint hull behind a menu cell, clipped to it, so a row shows the ship it
// offers instead of its name alone. Drawn before the text and at low alpha
// so the labels stay readable. Fitted whole rather than cropped: a long
// destroyer ends up flat and wide, which is what it looks like. Right
// aligned, away from the label column, and always facing right regardless
// of which way the sprite was drawn. A sprite that has not loaded leaves
// the cell untouched.
const MENU_BG_ALPHA     = 0.26;   // unlocked, or affordable
const MENU_BG_ALPHA_OFF = 0.11;   // locked, or out of tickets
const MENU_BG_PAD       = 3;
function drawHullBg(key, x, y, w, h, lit){
  const img = IMGS[key];
  if(!img || !img.width || !img.height) return;
  const p  = MENU_BG_PAD;
  const sc = Math.min((w-p*2)/img.width, (h-p*2)/img.height);
  if(!(sc > 0)) return;
  const dw = img.width*sc, dh = img.height*sc;
  ctx.save();
  ctx.beginPath(); ctx.rect(x+1, y+1, w-2, h-2); ctx.clip();
  ctx.globalAlpha = lit ? MENU_BG_ALPHA : MENU_BG_ALPHA_OFF;
  ctx.translate(x+w-p-dw/2, y+h/2);
  if(spriteFacing(key)==='left') ctx.scale(-1,1);
  ctx.drawImage(img, -dw/2, -dh/2, dw, dh);
  ctx.restore();
}
// How many primary barrels a hull really fires with. Read from the mount
// data the packer injects, not from PLAYER_SHIPS, so this number and the one
// pShoot() uses cannot drift apart. Zero means no mount data: pShoot() then
// uses its two fallback muzzles, which carry no damage figure of their own.
function primaryCount(key){
  const m = mountsFor(key);
  return (m && m.primary && m.primary.length) ? m.primary.length : 0;
}
// volleyDmg() is the damage of a single barrel, which is why more barrels do
// not simply multiply. This is what a whole volley lands.
function volleyTotal(n){ if(!n || n < 1) n = 1; return volleyDmg(n)*n; }
// ── WEAPONS ──────────────────────────────────────────────────
// A weapon is data. Everything that differs between two of them lives in
// these tables, so the next one is a line here rather than a branch inside
// the firing routine.
//
// dmg and rate are factors on the values the game fired with before this
// existed, and the Prometheus carries 1.0 for both. That is what makes the
// standard fit provably unchanged: the numbers are not retyped anywhere.
//
// range is how far a bolt travels before it gives out, in points. 0 means it
// runs to the edge of the field, the way every bolt used to.
const PLAYER_FR_BASE = 28;   // steps between shots at rate 1.0
// Since v186 the player flies the FS2 arsenal (ARSENAL_P / ARSENAL_S in
// 56_banks.js). What stays here are the game's own guns, which the AI flies
// too: the Sidhe and the Dante. wait: steps between volleys, en: energy per
// volley (Silvio: on the scale of the Prometheus S and the Kayser).
const PRIMARIES = [
  // pellets and spread turn one trigger pull into a cone. dmg is the
  // damage of the WHOLE volley, shared out, so a single pellet is slight
  // and a face full of them is not.
  // Named after the primary of Blue Planet: War in Heaven.
  {key:'scatter', name:'Sidhe', unlock:14000,
   dmg:2.60, rate:1.85, spd:8, range:300, pellets:7, spread:0.30, wait:52, en:1.0,
   col:'#ffd08a', glow:'rgba(255,170,70,0.30)',
   note:'a cone of pellets - murder in a crowd, nothing at range'},
  // fuse is the distance at which it bursts of its own accord. That is
  // what makes it more than a round with a bonus: held on the trigger it
  // lays shrapnel across a fixed range and an attack run has to come
  // through it.
  {key:'dante', name:'Dante', unlock:0, fromWave:59,
   dmg:1.10, rate:1.40, spd:7.5, range:420, fuse:300, wait:39, en:1.2,
   shards:9, shardDmg:0.38, shardSpd:3.4, shardRange:70,
   col:'#ffb066', glow:'rgba(255,140,50,0.34)',
   note:'bursts on impact and by itself at range - shrapnel, star shaped'}
];
// The player's secondaries are the FS2 ones; the AI keeps AI_SECONDARIES.
const SECONDARIES = ARSENAL_S;
// Shrapnel, star shaped from a point. Three weapons make it - the Dante on
// impact, the Dante on its fuse, and the Infyrno when it is burst - so it
// is written once and they all call it. The shards are ordinary bolts and
// travel the ordinary way, which is what keeps them cheap.
// ally: shrapnel of an escort's round (no score for the player).
// How the pieces of one burst fly. A perfect star read as drawn with a
// ruler (Silvio, v159), so every burst is a little different: one piece
// more or less now and then, each off its slot in the circle, each with
// its own speed, reach and size. mul keeps the burst's total damage where
// it was whatever the count comes out as.
function shardSpread(n, spd, range){
  const r = Math.random();
  const m = Math.max(3, n + (r < 0.25 ? -1 : (r > 0.75 ? 1 : 0)));
  const off = Math.random()*Math.PI*2, gap = Math.PI*2/m;
  const out = [];
  for(let i=0;i<m;i++){
    const a  = off + i*gap + (Math.random()-0.5)*gap*0.9;
    // v209: speed and reach are given in v207 units; both times TEMPO_K,
    // so a burst lasts as long as before and looks the same on the screen
    // v212: no slower than the ships (PROJ_MIN), still uneven above that
    const s  = (Math.max(spd*0.72, PROJ_MIN) + spd*Math.random()*0.56) * TEMPO_K;
    const rg = range * TEMPO_K * (0.65 + Math.random()*0.7);
    const big = Math.random();
    out.push({a:a, spd:s, life:Math.max(1, Math.round(rg/s)),
              w:(5 + big*6)|0, h:big > 0.6 ? 4 : (big > 0.25 ? 3 : 2),
              mul:n/m});
  }
  return out;
}
function shardBurst(x, y, n, dmg, spd, range, col, glow, ally){
  for(const q of shardSpread(n, spd, range)){
    pBullets.push({x:x, y:y, vx:Math.cos(q.a)*q.spd, vy:Math.sin(q.a)*q.spd,
                   w:q.w, h:q.h, dmg:dmg*q.mul, col:col, glow:glow, pLife:q.life,
                   shard:true, ally:!!ally});
  }
  // The fireball sits a touch off the point of burst and varies in size.
  spawnFireball(x + (Math.random()-0.5)*8, y + (Math.random()-0.5)*8,
                18 + Math.random()*10, 14 + Math.random()*8);
  spawnDebris(x, y, 8 + (Math.random()*5|0), 255,190,90, 255,110,0, true);
}
// A warhead that goes for the innards. subHit only touches whatever
// happens to lie under the impact; this looks for the nearest living
// subsystem and puts the whole warhead into that, which is the entire
// point of carrying one.
// What a subsystem warhead puts into the system it finds. At 1 a
// Stiletto took five or six bombs per cruiser system, more than an
// Ursa carries for a single ship. The hull only gets the usual bleed
// of the plain warhead, so this is no way to kill a ship faster.
const SUB_WARHEAD_MUL = 5.5;
function subStrike(e, dmg, hx, hy){
  if(!e.subs || !e.subs.length) return dmg;
  return subStrikeRaw(e, dmg*SUB_WARHEAD_MUL, hx, hy) / SUB_WARHEAD_MUL;
}
function subStrikeRaw(e, dmg, hx, hy){
  if(!e.subs || !e.subs.length) return dmg;   // F248: a container has none
  let best = null, bd = Infinity;
  for(const s of e.subs){
    if(s.dead) continue;
    const p = subPos(e, s);
    const d = Math.hypot(p.x-hx, p.y-hy);
    if(d < bd){ bd = d; best = s; }
  }
  if(!best) return dmg;
  const p = subPos(e, best);
  return subHit(e, dmg, p.x, p.y);
}
function priDef(key){
  for(const w of ARSENAL_P) if(w.key===key) return w;
  for(const w of PRIMARIES) if(w.key===key) return w;
  // Guns only the AI flies (the Shivan lasers, the old player guns).
  if(typeof AI_PRIMARIES!=='undefined' && AI_PRIMARIES[key]) return AI_PRIMARIES[key];
  return ARSENAL_P[0];
}
// The AI's secondaries first: its rounds carry the old keys, and three of
// them share a name with a FS2 weapon. The player's rounds carry their
// definition along (b.wd) and do not come through here.
function secDef(key){
  for(const w of AI_SECONDARIES) if(w.key===key) return w;
  for(const w of ARSENAL_S) if(w.key===key) return w;
  return AI_SECONDARIES[0];
}
function curPri(){ return priDef(player.pri); }
function curSec(){ return secDefP(player.sec); }
function hullSecCls(key){ return isBomberHull(key) ? 'bomb' : 'missile'; }
// A weapon's name can depend on who is flying it.
function weaponName(w){
  if(w.nameTer && shipFac(player.ship)==='terran') return w.nameTer;
  return w.name;
}
// Unlocks follow the score within a run, the same way the hulls do.
function weaponOpen(w){
  // v240 (F21): each strand its own arsenal. In the FS1 strand an FS1
  // weapon is out from the mission its original first offered it in;
  // everywhere else the FS1 weapons do not exist.
  // F173: armsHas - the STR strand flies the FS1 guns and its own.
  if(fs1Arms()) return armsHas(w) && (UI_WEAPONS || fs1Out(w.key, 'p'));
  if(w.era==='fs1') return false;
  if(FS1_MODE || UI_WEAPONS) return true;
  // fromWave: a weapon handed out with a mission rather than earned with
  // points - the Dante opens with the Shivan cycle (Silvio), and not before
  // it, whatever the score.
  if(w.fromWave) return waveReached(w);
  return Math.max(score, scoreTop) >= (w.unlock||0);   // F234: a death does not lock it again
}
function waveReached(w){ return !w.fromWave || wave >= w.fromWave; }
// The one place that puts a fit onto the ship (v186): the banks of the
// hull, as the player set them up this run or as the table has them.
function applyLoadout(keepSec){
  setBanks(player.ship, fitFor(player.ship), keepSec);
}
// A refit fills every rack. This is what makes the panel a rearm rather
// than a swap, and it is the whole reason a corvette on the field is worth
// keeping. The weapon store keeps its charge (v191, Silvio): a refit in the
// middle of a fight was a free recharge.
function rearmFull(){
  applyLoadout();
  AB.cm = AB.cmMax;               // F240: the decoys come aboard with the rounds
}
// Rounds of every rack of a hull's default fit, for the hangar.
function secRounds(key){
  const b = shipBanks(key);
  let n = 0;
  for(let i=0;i<Math.min(3, b.s.length);i++) n += bankAmmoMax(key, i, b.s[i]);
  return n;
}
// Newly reached weapons are announced like newly reached hulls, so a
// threshold is something you notice rather than something you find.
const WPN_SEEN = {};
function tickWeaponUnlocks(){
  if(GS!=='playing' || FS1_MODE) return;
  for(const w of ARSENAL_P.concat(PRIMARIES, ARSENAL_S)){
    // v240: an FS1 weapon from a later mission is announced when it is out.
    const gated = w.unlock || w.fromWave || (w.fs1 && w.fs1.p > 1);
    if(!gated || WPN_SEEN[w.key] || !weaponOpen(w)) continue;
    WPN_SEEN[w.key] = true;
    notice(weaponName(w).toUpperCase()+' AVAILABLE', 'unlock');
  }
}
// v240 (F22, Silvio 14.10.2026): a rearm comes only off the mission's own
// home ship - the ship the player launched from in the original mission
// (Galatea, Bastion, Aquitaine). She stands in the field only in missions
// where she is at the fight in the original too; everywhere else there is
// no rearm. Until v239 any allied corvette did it, and FS1 has none.
// She has to be on the field and finished warping in.
function homeShipOnField(){
  for(const a of allies)
    if(a.home && !a.dead && !a.warpOut && !(a.warp>0)) return true;
  return false;
}
function rearmReady(){
  if(GS!=='playing' || inJump()) return false;
  return homeShipOnField();
}
let rearmMenu = false;
function setRearmMenu(open){
  if(!open && rearmMenu) holdResume();
  rearmMenu = open;
  if(open){ shipMenu = false; callMenu = false; rmBank = 'p0'; rmShow = null; }
  syncPause();
  if(!open && GS==='playing'){ mouseHold(); }
  syncCursor();
}
function toggleRearmMenu(){
  if(rearmMenu){ setRearmMenu(false); return; }
  if(!rearmReady()) return;
  setRearmMenu(true);
}
// The rearm window (v190): pick a bank, then the weapon for it. slot:
// 'p0', 'p1', 's0'..'s2'. key: the weapon to fit; without one the bank
// steps to the next weapon open to it (the old interim list, v186). The
// weapon already in the bank fills it again - a corvette is where you
// reload (Silvio). Every pick fills every rack.
function fitWeapon(slot, key){
  if(!rearmMenu || !slot) return;
  const pri = slot[0]==='p', i = +slot.slice(1);
  const fit = {p:(player.pb||[]).map(function(b){ return b.key; }),
               s:(player.sb||[]).map(function(b){ return b.key; })};
  const list = pri ? fit.p : fit.s;
  if(i >= list.length) return;
  let nk = key;
  if(nk === undefined) nk = nextChoice(player.ship, pri, list[i]);
  else {
    const w = bankChoices(player.ship, pri).find(function(q){ return q.key===nk; });
    if(!w || !weaponOpenFor(w, player.ship)) return;
  }
  const same = (nk === list[i]);
  if(same && key === undefined) return;
  list[i] = nk;
  FITS[fitKey(player.ship)] = fit;
  rearmFull();
  plogRearm();
  notice(same ? 'REARMED'
              : weaponName(pri ? priDefP(nk) : secDefP(nk)).toUpperCase()+' FITTED', 'good');
}

// ── HANGAR LAYOUT ────────────────────────────────────────────
// The hangar is a comparison table, not a wall of tiles. One row per hull
// over the full width, fighters and bombers in groups of their own, and every
// figure in a fixed column so hull sits under hull and two hulls can be read
// against each other at a glance. A locked hull collapses to a thin line:
// something you cannot take should not weigh as much as something you can.
//
// Everything visible here comes out of the SURFACE KIT. No shape is invented
// for this panel.
const HG_W        = 780;    // panel width, of 800 logical points (v192: list + card)
const HG_LIST_W   = 452;    // the list on the left, the info card beside it
const HG_MIN_H    = 420;    // the card needs the room even with two hulls open
let hgShow = null;          // the hull the card is about
const HG_PAD      = 12;     // inner margin, also the left edge of every row
const HG_ROW      = 38;     // a hull that can be taken
const HG_ROW_LOCK = 20;     // a hull that cannot
const HG_ROW_TIGHT = 32;    // a hull that can, when the list is at its longest (v194)
const HG_GAP      = 4;
const HG_HEAD     = 24;     // group heading, its scale and the column titles
const HG_TITLE    = 34;     // header line of the panel
const HG_FOOT     = 18;
const HG_GROUPGAP = 14;     // the air that separates fighters from bombers
const HG_NUM      = 8;      // the keyboard digit, measured from the row's left
const HG_NUM_W    = 16;
const HG_PIC      = 30;     // picture cell
const HG_PIC_W    = 52;
const HG_NAME     = 92;
const HG_PIC_ALPHA     = 0.95;   // it is a portrait now, not a watermark
const HG_PIC_ALPHA_OFF = 0.35;
// Column starts, measured from the row's left edge. The row is
// HG_W - 2*HG_PAD wide, so the last column has to end inside 636.
// v192: guns, volley and racks moved into the card.
const HG_COLS = [
  {k:'hull',   x:232, label:'HULL'},
  {k:'shield', x:282, label:'SHIELD'},
  {k:'spd',    x:336, label:'SPD'},
  {k:'agi',    x:396, label:'AGI'}
];
// Which hull belongs in which group. Read from the hull key, the same way the
// rest of the file decides what a bomber is, so a new hull lands in the right
// group without a second list to keep in step.
function hangarGroups(){
  const fi=[], bo=[];
  for(let i=0;i<PLAYER_SHIPS.length;i++){
    // With tabs only the open tab's fleet is listed.
    if(cycleTabs() && PLAYER_SHIPS[i].fac!==hangarTab) continue;
    (isBomberHull(PLAYER_SHIPS[i].key) ? bo : fi).push(i);
  }
  return [{head:'FIGHTERS', idx:fi}, {head:'BOMBERS', idx:bo}];
}
// Where everything sits, worked out before anything is drawn: the panel grows
// and shrinks with the number of hulls that are open, and both the drawing and
// the tap rectangles read the same plan rather than repeating the arithmetic.
// The order the rows appear in, as roster indices. The groups reorder the
// list, and the keyboard has to agree with what is on screen, so both read
// this and nothing counts rows on its own.
function hangarOrder(){
  const out = [];
  for(const g of hangarGroups()) for(const i of g.idx) out.push(i);
  return out;
}
function hangarLayout(tight){
  // Nine open hulls (the Terran roster since the Perseus, v159) no longer fit
  // the field with the full gaps; then the gaps between rows close up.
  // v194: with the DONE button that is still too tall, so a second step
  // (tight 2) also makes the open rows a little lower.
  tight = tight|0;
  const gap = tight ? 2 : HG_GAP, ggap = tight ? 8 : HG_GROUPGAP;
  const rowH = tight >= 2 ? HG_ROW_TIGHT : HG_ROW;
  const groups = hangarGroups();
  const plan = [];
  let h = HG_TITLE;
  // Room for the fleet tabs under the header.
  const tabY = h;
  if(cycleTabs()) h += FLEET_TAB_H + 8;
  for(const g of groups){
    if(!g.idx.length) continue;
    plan.push({head:g.head, y:h});
    h += HG_HEAD;
    for(const i of g.idx){
      const s = PLAYER_SHIPS[i];
      const cur    = s.key===player.ship;
      const locked = !shipIsOpen(i);
      // Unlocked, but no hangar of its faction on the field: it keeps a full
      // row, because it is yours and its figures still have to be readable.
      const off    = !locked && !cur && !shipOffered(s.key);
      const rh     = locked ? HG_ROW_LOCK : rowH;
      plan.push({i:i, y:h, h:rh, cur:cur, locked:locked, off:off});
      h += rh + gap;
    }
    h += ggap;
  }
  h += DONE_ROOM + HG_FOOT;
  if(tight < 2 && h > H-8) return hangarLayout(tight+1);
  h = Math.max(h, HG_MIN_H);
  return {mx:((W-HG_W)/2)|0, my:((H-h)/2)|0, mw:HG_W, mh:h, plan:plan, tabY:tabY};
}
// The sprite in its own cell, fitted whole and always facing right. Every hull
// is fitted to the same cell rather than to its real length, so the column
// stays a column. A sprite that has not loaded leaves the cell empty instead
// of throwing.
function drawHullCell(key, x, y, w, h, lit){
  const p  = 3;
  // F103 stage 4 (v310): the picture comes from the model. It is already
  // fitted to the cell and faces starboard, bow to the right, so it is
  // drawn as it is - no scaling and no mirroring by spriteFacing. Only
  // while a model is missing or still loading does the old sprite step in.
  const still = (typeof m3dStill === 'function') ? m3dStill(key, w - p*2, h - p*2) : null;
  if(still){
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.globalAlpha = lit ? HG_PIC_ALPHA : HG_PIC_ALPHA_OFF;
    ctx.drawImage(still, x + p, y + p, w - p*2, h - p*2);
    ctx.restore();
    return;
  }
  const img = IMGS[key];
  if(!img || !img.width || !img.height) return;
  const sc = Math.min((w-p*2)/img.width, (h-p*2)/img.height);
  if(!(sc > 0)) return;
  const dw = img.width*sc, dh = img.height*sc;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.globalAlpha = lit ? HG_PIC_ALPHA : HG_PIC_ALPHA_OFF;
  ctx.translate(x+w/2, y+h/2);
  if(spriteFacing(key)==='left') ctx.scale(-1,1);
  ctx.drawImage(img, -dw/2, -dh/2, dw, dh);
  ctx.restore();
}
// The digit that takes this hull from the keyboard, in a chip of its own. It
// is the shortcut, not decoration, and it counts down the panel as shown:
// fighters 1 to 5, bombers 6 to 8. The key handler reads the same order.
function drawKeyChip(d, x, y, w, h, lit){
  thPlate(x, y, w, h, TH('back'), 3);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle = lit ? TH('text') : TH('textDim');
  ctx.font = thValue(10, true);
  ctx.fillText(String(d), x+w/2, y+h/2+0.5);
  ctx.textAlign='left';
}
// A long name is set smaller rather than cut off (v192: Hercules Mk II).
function hgName(t, x, y){
  const room = HG_COLS[0].x - HG_NAME - 8;
  let sz = 15;
  ctx.font = thValue(sz, true);
  while(sz > 11 && ctx.measureText(t).width > room){ sz--; ctx.font = thValue(sz, true); }
  ctx.fillText(thFit(t, room), x, y);
}
// DONE (v191 in rearm, v194 in hangar and support, Silvio): the windows
// have grown so large that little is left outside them to tap. The line
// under it says what closing means. The tap rectangle goes into the
// window's own list with close:true.
// What closes a window from the keyboard (v194): its own key always; ESC
// only outside full screen, where the browser takes ESC to leave full
// screen and the game never sees it (Silvio).
// v207: ESC is left to the browser altogether (Silvio); a window closes
// with its own key, as the table has it.
function closeKeys(id, small){
  const t = (bindKey(id) || id)+' closes';
  return small ? t : t.toUpperCase();
}
function drawDoneButton(x, y, w, sub, rects){
  const hot = hovering(x, y, w, DONE_H);
  ctx.save();
  ctx.textBaseline = 'middle';
  thButton(x, y, w, DONE_H, 'on');
  if(hot) thGlowPath(x, y, w, DONE_H, 4, 0.9);
  ctx.textAlign='center'; ctx.fillStyle=TH('textBright'); ctx.font=thValue(12, true);
  ctx.fillText('DONE', x+w/2, y+11);
  ctx.fillStyle=TH('accentWarm'); ctx.font=thLabel(7);
  ctx.fillText(sub, x+w/2, y+23);
  ctx.restore();
  if(rects) rects.push({x:x, y:y, w:w, h:DONE_H, close:true});
}
function drawShipMenu(){
  if(!shipMenu) return;
  const L  = hangarLayout();
  const mx = L.mx, my = L.my, rw = HG_LIST_W;
  ctx.save();
  thFrame(mx, my, L.mw, L.mh, HG_TITLE);
  window._shipPanelRect = {x:mx, y:my, w:L.mw, h:L.mh};

  // Header: what this is on the left, on what terms on the right.
  ctx.textBaseline='middle';
  ctx.textAlign='left';
  ctx.fillStyle=TH('textBright'); ctx.font=thLabel(14);
  ctx.fillText('SWITCH SHIP', mx+HG_PAD, my+16);
  ctx.textAlign='right';
  ctx.fillStyle=colossusOnField() ? TH('accentWarm') : TH('textDim');
  ctx.font=thValue(10, false);
  ctx.fillText(colossusOnField() ? 'COLOSSUS HANGAR OPEN  -  NO REFIT AFTER THE FIRST SWITCH'
                                 : 'ONE SWITCH PER WAVE', mx+L.mw-HG_PAD, my+16);

  const TICKS = HG_COLS.map(function(c){ return c.x; });
  const ORDER = hangarOrder();
  window._shipRects=[];
  if(cycleTabs())
    drawFleetTabs(mx+HG_PAD, my+L.tabY+2, L.mw-HG_PAD*2, hangarTab, hangarTabOpen, window._shipRects);
  for(const p of L.plan){
    const ry = my+p.y;
    // A group heading carries the column titles and the scale under them, so
    // the reading is set up twice on the way down instead of once at the top.
    if(p.head !== undefined){
      ctx.textAlign='left'; ctx.textBaseline='middle';
      ctx.fillStyle=TH('text'); ctx.font=thLabel(11);
      ctx.fillText(p.head, mx+HG_PAD, ry+8);
      ctx.fillStyle=TH('textDim'); ctx.font=thLabel(8);
      for(const c of HG_COLS) ctx.fillText(c.label, mx+HG_PAD+c.x, ry+9);
      thScale(mx+HG_PAD, ry+15, rw, TICKS, TH('edgeLight'));
      continue;
    }
    const s    = PLAYER_SHIPS[p.i];
    const rx   = mx+HG_PAD;
    const open = !p.locked && !p.off;
    if(hovering(rx, ry, rw, p.h)) hgShow = s.key;

    if(p.locked){
      // Locked: the dark plate every unavailable control carries (v179),
      // the name, and what it costs.
      thPlate(rx, ry, rw, p.h, TH('back'));
      ctx.textAlign='left'; ctx.textBaseline='middle';
      ctx.fillStyle=TH('textDim'); ctx.font=thValue(11, false);
      ctx.fillText(s.name, rx+HG_NAME, ry+p.h/2);
      ctx.fillText('unlocks at '+(cycleBase+s.unlock).toLocaleString('en-US')+' points',
                   rx+HG_COLS[0].x, ry+p.h/2);
      window._shipRects.push({x:rx, y:ry, w:rw, h:p.h, ship:s.key, key:null});
      continue;
    }

    thPlate(rx, ry, rw, p.h,
            p.cur ? TH('raised') : (open ? TH('panelFront') : TH('back')));
    // The pointer on a row that can be taken: half the ring, as on a tab.
    if(open && !p.cur && hovering(rx, ry, rw, p.h)) thGlowPath(rx, ry, rw, p.h, 6, 0.5);
    if(p.cur){
      // Three marks for the one row that is active, and they are the kit's,
      // not this panel's: the ring, the two angles, the bar on the edge.
      thGlowPath(rx, ry, rw, p.h, 6, 1);
      thBrackets(rx, ry, rw, p.h, TH('accentWarm'));
      ctx.fillStyle=TH('accentWarm');
      ctx.fillRect(rx, ry+6, 3, p.h-12);
    }
    drawKeyChip(ORDER.indexOf(p.i)+1, rx+HG_NUM, ry+(p.h-16)/2,
                HG_NUM_W, 16, open || p.cur);
    drawHullCell(s.key, rx+HG_PIC, ry+3, HG_PIC_W, p.h-6, open || p.cur);

    ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillStyle = p.cur ? TH('accentWarm') : (open ? TH('textBright') : TH('textDim'));
    ctx.font=thValue(15, true);
    if(p.off){
      // Two lines only where there is a reason to give: the name, and why the
      // row cannot be taken right now.
      hgName(s.name, rx+HG_NAME, ry+Math.round(p.h*0.34));
      ctx.fillStyle=TH('textDim'); ctx.font=thValue(9, false);
      // v194: short enough to end before the HULL column (v192 moved it left)
      ctx.fillText(thFit('NO '+(s.fac||'').toUpperCase()+' HANGAR HERE', HG_COLS[0].x-HG_NAME-8), rx+HG_NAME, ry+Math.round(p.h*0.71));
    } else {
      hgName(s.name, rx+HG_NAME, ry+p.h/2);
    }

    // The figures. Same column, same font, same baseline on every row.
    const vCol = open ? TH('textBright') : TH('textDim');
    const pCol = open ? TH('accentWarm')  : TH('textDim');
    const cy   = ry+p.h/2;
    ctx.font=thValue(15, false);
    ctx.fillStyle=vCol;
    ctx.fillText(String(s.hp), rx+HG_COLS[0].x, cy);
    ctx.fillText(String(s.sh), rx+HG_COLS[1].x, cy);
    statPips(rx+HG_COLS[2].x, cy-3, s.spd,  [2.2,2.5,2.9,3.2,3.5],      pCol);
    statPips(rx+HG_COLS[3].x, cy-3, s.turn, [0.08,0.10,0.12,0.14,0.17], pCol);

    // Every row swallows its own tap, so a row that cannot be taken cannot
    // close the panel by accident either.
    window._shipRects.push({x:rx, y:ry, w:rw, h:p.h, ship:s.key,
                            key:(open && !p.cur) ? s.key : null});
  }

  // The card: the hull under the pointer, else the one you fly (v192).
  if(!hgShow || !PLAYER_SHIPS.some(function(q){ return q.key === hgShow; })) hgShow = player.ship;
  const cx = mx+HG_PAD+HG_LIST_W+12, cy0 = my+HG_TITLE+(cycleTabs() ? FLEET_TAB_H+8 : 0)+4;
  drawInfoCard(cx, cy0, mx+L.mw-HG_PAD-cx, my+L.mh-26-cy0, hangarCard(hgShow));
  // DONE under the list, its foot on the card's foot (v194).
  drawDoneButton(mx+HG_PAD+((HG_LIST_W-DONE_W)/2|0), my+L.mh-26-DONE_H, DONE_W,
                 'YOUR SHIP IS KEPT', window._shipRects);

  ctx.textAlign='center'; ctx.fillStyle=TH('textDim');
  ctx.font=thValue(10, false);
  ctx.fillText('DIGIT OR CLICK SWITCHES  -  '+closeKeys('ship'), mx+L.mw/2, my+L.mh-11);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}

// A stopped field with nothing on it looks broken, so it says what it is
// waiting for. Quiet, and it pulses rather than blinks, because it is not
// urgent - the fight is not going anywhere.
function drawResumeHint(){
  if(!resumeHold || GS!=='playing' || panelOpen()) return;
  const k = 0.55 + 0.45*Math.sin(fc*0.06);
  ctx.save();
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.globalAlpha = k;
  ctx.fillStyle = TH('textBright'); ctx.font = thLabel(12);
  ctx.fillText('TAP OR PRESS ANY KEY TO RESUME', W/2, H-40);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}
// ── INFO CARD (v192) ─────────────────────────────────────────
// The fixed panel on the right of the hangar and the support window, the
// same build as the rearm info panel: the model (it turns while the pointer
// is on it, the wheel zooms), the name, facts in two fixed rows, bars
// against the best of the list with a white mark for what you have now,
// a few lines of what it means, the keys. Every area keeps its place, so
// nothing below jumps when you go down the list (Silvio).
function drawInfoCard(x, y, w, h, o){
  thPlate(x, y, w, h, TH('panelFront'));
  const px = x+6, pw = w-12, py = y+6;
  ctx.fillStyle = TH('back'); ctx.fillRect(px, py, pw, IC_PIC_H);
  window._infoPicRect = {x:px, y:py, w:pw, h:IC_PIC_H};
  const mk = M3D_ALIAS[o.model] || o.model, hot = hovering(px, py, pw, IC_PIC_H);
  let shown = false;
  if(typeof m3dDraw === 'function' && mk) shown = m3dDraw(mk, px, py, pw, IC_PIC_H, m3dView(mk, hot));
  if(shown){
    ctx.textAlign='right'; ctx.textBaseline='middle';
    ctx.fillStyle = hot ? TH('accent') : TH('textDim'); ctx.font = thLabel(7);
    ctx.fillText(hot ? 'WHEEL: ZOOM' : 'POINT TO TURN', px+pw-6, py+8);
  } else if(o.model) drawHullCell(o.model, px+10, py+6, pw-20, IC_PIC_H-12, true);
  let iy = py + IC_PIC_H + 16;
  ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillStyle = TH('textBright'); ctx.font = thValue(15, true);
  ctx.fillText(thFit(o.title||'', w-20), x+10, iy); iy += 16;
  ctx.fillStyle = o.subCol || TH('textDim'); ctx.font = thLabel(8);
  ctx.fillText(thFit(o.sub||'', w-20), x+10, iy); iy += 18;
  let fx = x+10, row = 0;
  ctx.font = thLabel(7);
  for(const t of (o.facts||[])){
    const tw = ctx.measureText(t).width+12;
    if(fx+tw > x+w-8){ fx = x+10; row++; }
    if(row >= IC_FACT_ROWS) break;
    ctx.strokeStyle=TH('edgeLight'); ctx.lineWidth=1; ctx.strokeRect(fx+0.5, iy+row*18-7.5, tw, 15);
    ctx.fillStyle=TH('textBright'); ctx.fillText(t, fx+6, iy+row*18); fx += tw+5;
  }
  iy += (IC_FACT_ROWS-1)*18 + 20;
  if(o.bars && o.bars.length){
    ctx.fillStyle=TH('textDim'); ctx.font=thLabel(8); ctx.fillText(o.barHead||'', x+10, iy); iy += 14;
    const bx = x+84, bw = w-140;
    for(const r of o.bars){
      ctx.fillStyle=TH('text'); ctx.font=thLabel(8); ctx.fillText(r.l, x+10, iy);
      ctx.fillStyle=TH('edgeDark'); ctx.fillRect(bx, iy-4, bw, 8);
      ctx.fillStyle=TH('accentWarm'); ctx.fillRect(bx, iy-4, Math.max(1, bw*r.v), 8);
      if(r.cur != null){ ctx.fillStyle=TH('textBright'); ctx.fillRect(bx+bw*r.cur-1, iy-6, 2, 12); }
      ctx.textAlign='right'; ctx.font=thValue(9, true);
      if(r.d != null){ ctx.fillStyle = r.d > 0 ? RM_GOOD : (r.d < 0 ? RM_BAD : TH('textDim'));
        ctx.fillText((r.d > 0 ? '+' : '')+r.d+'%', x+w-10, iy); }
      else if(r.txt){ ctx.fillStyle=TH('textBright'); ctx.fillText(r.txt, x+w-10, iy); }
      ctx.textAlign='left';
      iy += 15;
    }
    if(o.barNote){ ctx.fillStyle=TH('textDim'); ctx.font=thValue(8, false); ctx.fillText(thFit(o.barNote, w-20), x+10, iy); }
    iy += 18;
  }
  ctx.fillStyle=TH('textBright'); ctx.font=thValue(10, false);
  for(const t of (o.lines||[])){ if(iy > y+h-34) break; ctx.fillText(thFit(t, w-20), x+10, iy); iy += 15; }
  if(o.hint){
    const cy = y+h-16;
    ctx.fillStyle=TH('back'); ctx.fillRect(x+6, cy-10, w-12, 22);
    ctx.fillStyle=TH('accent'); ctx.font=thLabel(8);
    ctx.fillText(thFit(o.hint, w-24), x+12, cy);
  }
}

// What the hangar card says about a hull. Bars against the best hull of the
// list, the white mark is the one you fly.
function hangarCard(key){
  const s = shipStats(key), b = shipBanks(key), cur = shipStats(player.ship);
  const list = PLAYER_SHIPS.filter(function(q){ return !cycleTabs() || q.fac === s.fac; });
  const top = function(f){ let m = 0; for(const q of list) m = Math.max(m, f(q)); return m || 1; };
  const bar = function(l, f){ const t = top(f), a = f(s), c = f(cur);
    return {l:l, v:Math.min(1, a/t), cur:Math.min(1, c/t), d:(key !== player.ship && c > 0) ? Math.round((a/c-1)*100) : null}; };
  const gn = primaryCount(key), fit = fitFor(key);
  const facts = [isBomberHull(key) ? 'BOMBER' : 'FIGHTER'];
  if(gn) facts.push(gn+(gn === 1 ? ' GUN' : ' GUNS')+'  -  VOLLEY '+Math.round(volleyTotal(gn)));
  facts.push(b.p.length+(b.p.length === 1 ? ' GUN BANK' : ' GUN BANKS'));
  facts.push(b.s.length+(b.s.length === 1 ? ' MISSILE BANK' : ' MISSILE BANKS'));
  const i = PLAYER_SHIPS.findIndex(function(q){ return q.key === key; });
  let sub = (s.fac||'').toUpperCase(), subCol = null;
  if(key === player.ship){ sub = 'YOU FLY THIS ONE'; subCol = TH('accentWarm'); }
  else if(i >= 0 && !shipIsOpen(i)) sub = 'UNLOCKS AT '+(cycleBase+s.unlock).toLocaleString('en-US')+' POINTS';
  else if(!shipOffered(key)) sub = 'NO '+(s.fac||'').toUpperCase()+' HANGAR ON THE FIELD';
  const pri = fit.p.map(function(k){ return weaponName(priDefP(k)); }).join(' + ');
  const sec = fit.s.map(function(k, n){ return weaponName(secDefP(k))+' '+bankAmmoMax(key, n, k); }).join(', ');
  return {model:key, title:s.name, sub:sub, subCol:subCol, facts:facts,
          barHead:'AGAINST THE BEST HULL HERE', barNote:'white mark and % = your '+(cur.name||''),
          bars:[bar('HULL', function(q){ return q.hp; }), bar('SHIELDS', function(q){ return q.sh; }),
                bar('SPEED', function(q){ return q.spd; }), bar('AGILITY', function(q){ return q.turn; })],
          lines:['Guns: '+pri, 'Racks: '+sec],
          hint: colossusOnField() ? 'COLOSSUS HANGAR OPEN  -  NO REFIT AFTER THE FIRST SWITCH' : 'DIGIT OR CLICK TO SWITCH  -  ONE SWITCH PER WAVE'};
}

// What the support card says. Counts read from the mount data the ships
// fight with; facts, not a role.
function allyCard(id, keyLabel){
  const d = ALLY_DEFS[id], m = (typeof mountsFor === 'function' && mountsFor(d.spr)) || {};
  const beams = m.beams || [], heavy = beams.filter(function(b){ return b.large; }).length, light = beams.length - heavy;
  const guns = (m.primary||[]).length, mis = (m.secondary||[]).length;
  // The Colossus fights as a destroyer, but she is a juggernaut (Silvio).
  const facts = [d.colossus ? 'JUGGERNAUT' : d.cls.toUpperCase(), 'HULL '+allyHull(d)];
  if(light) facts.push(light+' ANTI-FIGHTER '+(light === 1 ? 'BEAM' : 'BEAMS'));
  facts.push(heavy ? heavy+' HEAVY '+(heavy === 1 ? 'BEAM' : 'BEAMS') : 'NO HEAVY BEAMS');
  if(guns) facts.push(guns+(guns === 1 ? ' TURRET' : ' TURRETS'));
  if(mis) facts.push(mis+' MISSILE '+(mis === 1 ? 'LAUNCHER' : 'LAUNCHERS'));
  // what she does for you
  const lines = [];
  if(d.colossus) lines.push(COLOSSUS_TIME+' s on station, then she jumps out');
  if(d.cls === 'destroyer') lines.push('Launches wings  -  her hangar lets you switch ship (V)');
  // v202: paid in points, what she has left comes back
  lines.push('Costs '+allyCost(id)+' points, her hull left is refunded');
  // v195: no hull bar. It repeated the HULL figure of the facts, and every
  // destroyer and the Colossus filled it to the end (Silvio).
  return {model:d.spr, title:allyLabel(d), sub:(CM_FAC_HEAD[d.fac]||'').toUpperCase(), facts:facts,
          bars:[], lines:lines, hint:'KEY '+keyLabel+' OR CLICK TO CALL'};
}

// ── REARM PANEL (v190) ───────────────────────────────────────
// Three columns: the ship and its banks, the weapons the chosen bank may
// carry, and a fixed info panel for the weapon under the pointer (Silvio:
// no tooltips, facts not verdicts, values for your own ship, compared with
// what the bank holds now). Everything is read from the tables the game
// fights with - ARSENAL_P/S, SHIP_BANKS, the energy store - never by hand.
const RM_W        = 700;
const RM_TITLE    = 34;
const RM_H        = 420;
const RM_PAD      = 16;
const RM_C1_W     = 200;    // ship and banks
const RM_C2_W     = 180;    // weapons of the chosen bank
const RM_GAP_COL  = 14;
const RM_PIC_H    = 92;
const RM_BANK_H   = 34;
const RM_ROW_H    = 26;
const RM_ROW_GAP  = 2;
const RM_GOOD     = '#7fe08a';
const RM_BAD      = '#ff7a66';
// DONE button size, and the room a window adds below its list for it (v194).
const DONE_W = 180, DONE_H = 30;
const DONE_ROOM = DONE_H + 14;
// The info card of the hangar and the support window (v192).
const IC_PIC_H   = 112;
const IC_FACT_ROWS = 2;
// Some hulls share a model with another key.
const M3D_ALIAS = {ntfcodeimos:'codeimos', ntfcrfenris:'crfenris', ntfcrleviathan:'crleviathan',
                   ntfcraeolus:'craeolus', deorion:'deorionright', deorionleft:'deorionright',
                   ntfdeorion:'deorionright', ntfdehecate:'dehecate'};
const RM_NOTE_LINES = 2, RM_NOTE_LH = 13, RM_FACT_ROWS = 2;
// Word wrap into at most n lines; the last one is cut with an ellipsis
// only if the text is longer than the space.
function rmWrap(text, maxW, n){
  const words = String(text).split(' '), out = [];
  let line = '';
  for(let i=0;i<words.length;i++){
    const t = line ? line+' '+words[i] : words[i];
    if(ctx.measureText(t).width <= maxW || !line){ line = t; continue; }
    out.push(line); line = words[i];
    if(out.length === n-1){ line = words.slice(i).join(' '); break; }
  }
  if(line) out.push(out.length === n-1 ? thFit(line, maxW) : line);
  return out.slice(0, n);
}
// The bank picked and the weapon the info panel is about.
let rmBank = 'p0', rmShow = null;
// The bars of the info panel, the armour factor each one reads.
const RM_BARS = [
  ['HULL', 'a'], ['SHIELDS', 's'], ['SUBSYSTEMS', 'u']
];

function rmPri(slot){ return slot[0]==='p'; }
function rmDef(key, pri){ return pri ? priDefP(key) : secDefP(key); }
function rmBankKey(slot){
  const i = +slot.slice(1), b = rmPri(slot) ? player.pb : player.sb;
  return (b && b[i]) ? b[i].key : null;
}
// Damage per second of a gun, or of a whole bank of rounds, against one
// kind of target. A bank compares fairly where a round would not: five
// Trebuchets against 160 Tempests (v189 draft).
function rmDps(w, k){
  const f = w.f || {a:1, s:1, u:1};
  return w.dmg*(w.pellets||1)*60/Math.max(1, w.wait||28)*f[k];
}
function rmBankDmg(w, k, slot){
  const f = w.f || {a:1, s:1, u:1};
  const round = w.children ? w.children*(w.childDmg||w.dmg) : w.dmg*(w.swarm||1);
  return round*f[k]*bankAmmoMax(player.ship, +slot.slice(1), w.key);
}
function rmValueOf(w, k, slot){ return rmPri(slot) ? rmDps(w, k) : rmBankDmg(w, k, slot); }
// How far a round gets, in screen widths: the game has no metres on show
// (Silvio, v189 draft).
function rmReach(w, pri){
  const px = (pri && w.range > 0) ? w.range : (w.spd||0)*(w.life||0);
  const s = px / W;
  if(s >= 3) return 'REACH '+Math.round(s)+' SCREENS';
  const r = Math.round(s*10)/10;
  return 'REACH '+r+(r > 1 ? ' SCREENS' : ' SCREEN');
}
// Facts, never verdicts.
function rmFacts(w, pri){
  const f = [], ff = w.f || {a:1, s:1, u:1};
  if(pri){
    f.push((Math.round(600/Math.max(4, w.wait||28))/10)+' SHOTS/S');
    f.push('ENERGY '+(Math.round((w.en||0)*10)/10)+' A SHOT');
    f.push(rmReach(w, true));
    if(w.pellets) f.push(w.pellets+' PELLETS A SHOT');
    if(w.shards) f.push('BURSTS INTO '+w.shards+' SHARDS');
    if(ff.a === 0) f.push('NO HULL DAMAGE');
    else if(ff.s < 0.5) f.push('WEAK ON SHIELDS');
  } else {
    f.push(w.homing==='heat' ? 'SEEKS NEAREST' : (w.homing==='aspect' ? 'LOCKS AT LAUNCH' : 'FLIES STRAIGHT'));
    f.push(rmReach(w, false));
    if((w.fs && w.fs.turn || 1) >= 2) f.push('TURNS SLOWLY');
    if(w.bigFirst) f.push('PREFERS CAPITAL SHIPS');
    if(w.swarm) f.push(w.swarm+' MISSILES A SHOT');
    if(w.children) f.push('PRESS AGAIN: '+w.children+' SEEKERS');
    if(w.subs) f.push('SUBSYSTEMS ONLY');
    if(w.emp) f.push('FIGHTERS NEAR IT STOP FIRING '+Math.round(EMP_T/60)+' S');
    if(w.tag) f.push('MARKS FOR OUR BEAMS');
    if(w.blast) f.push('ITS BLAST HITS YOU TOO');
  }
  return f;
}
// Bars against the strongest weapon this bank may carry; the mark and the
// per cent are the weapon in the bank now.
function rmBars(w, slot){
  const pri = rmPri(slot), cur = rmDef(rmBankKey(slot), pri);
  const all = bankChoices(player.ship, pri);
  return RM_BARS.map(function(r){
    const k = r[1];
    let top = 0;
    for(const q of all) top = Math.max(top, rmValueOf(q, k, slot));
    const a = rmValueOf(w, k, slot), b = rmValueOf(cur, k, slot);
    top = top || 1;
    return {l:r[0], v:Math.min(1, a/top), cur:Math.min(1, b/top),
            d:(b > 0 && w.key !== cur.key) ? Math.round((a/b-1)*100) : null};
  });
}
// What it means on the hull you fly.
function rmShipLines(w, slot){
  if(rmPri(slot)){
    const regen = (player.enRe||0)*60, drain = (w.en||0)*60/Math.max(1, w.wait||28);
    const last = function(d){ return d <= regen ? 'never runs dry' : 'store lasts '+Math.round((player.enMax||0)/(d-regen))+' s'; };
    const out = ['Alone: '+last(drain)];
    const i = +slot.slice(1), o = (player.pb||[])[1-i];
    if(o){ const ow = priDefP(o.key); out.push('Linked with '+weaponName(ow)+': '+last(drain + (ow.en||0)*60/Math.max(1, ow.wait||28))); }
    return out;
  }
  const n = bankAmmoMax(player.ship, +slot.slice(1), w.key);
  const round = w.children ? w.children*(w.childDmg||w.dmg) : w.dmg*(w.swarm||1);
  return [n+(n === 1 ? ' round fits' : ' rounds fit')+' in this bank',
          Math.round(round*(w.f ? w.f.a : 1))+' hull damage a round',
          'Reload '+(Math.round(w.cd/6)/10)+' s between rounds'];
}
function rmSelectBank(slot){
  if(!rmBankKey(slot)) return;
  rmBank = slot; rmShow = null;
}
// Up / down through the weapons of the bank, the way the pointer would.
function rmStep(d){
  const list = bankChoices(player.ship, rmPri(rmBank));
  if(!list.length) return;
  let i = list.findIndex(function(w){ return w.key === (rmShow || rmBankKey(rmBank)); });
  i = (i + d + list.length) % list.length;
  rmShow = list[i].key;
}
function rearmLayout(){
  const mx = ((W-RM_W)/2)|0, my = (HUD_H + (H-HUD_H-RM_H)/2)|0;
  const c1 = mx+RM_PAD, c2 = c1+RM_C1_W+RM_GAP_COL, c3 = c2+RM_C2_W+RM_GAP_COL;
  const banks = [];
  let y = my+180, n = 0;
  (player.pb||[]).forEach(function(b, i){ banks.push({slot:'p'+i, label:'PRIMARY '+(i+1), key:b.key, x:c1, y:y, w:RM_C1_W, h:RM_BANK_H, num:++n}); y += RM_BANK_H+4; });
  (player.sb||[]).forEach(function(b, i){ banks.push({slot:'s'+i, label:'SECONDARY '+(i+1), key:b.key, ammo:b.max, x:c1, y:y, w:RM_C1_W, h:RM_BANK_H, num:++n}); y += RM_BANK_H+4; });
  if(!rmBankKey(rmBank)) rmBank = banks.length ? banks[0].slot : 'p0';
  const pri = rmPri(rmBank), cur = rmBankKey(rmBank);
  const list = [], choices = bankChoices(player.ship, pri);
  // A longer list closes up its rows rather than running into the DONE
  // button (v191, Silvio): today's longest is 10 and still fits as it is.
  const step = Math.min(RM_ROW_H+RM_ROW_GAP, Math.floor((RM_H-58-8-60)/Math.max(1, choices.length)));
  y = my+60;
  for(const w of choices){
    list.push({key:w.key, w:w, open:weaponOpenFor(w, player.ship), cur:w.key===cur,
               x:c2, y:y, wd:RM_C2_W, h:step-RM_ROW_GAP});
    y += step;
  }
  return {mx:mx, my:my, mw:RM_W, mh:RM_H, c1:c1, c2:c2, c3:c3, c3w:mx+RM_W-RM_PAD-c3,
          banks:banks, list:list, pri:pri};
}
function drawRearmShip(x, y, w, h){
  const key = player.ship, img = IMGS[key];
  ctx.fillStyle = TH('back'); ctx.fillRect(x, y, w, h);
  window._rearmShipRect = {x:x, y:y, w:w, h:h};
  // The real model when it is there (v191): it turns while the pointer is
  // on it, the wheel zooms in and brings the finer model. The sprite
  // stands in while it loads and wherever WebGL is missing.
  const hot = hovering(x, y, w, h);
  if(typeof m3dDraw === 'function' && m3dDraw(key, x, y, w, h, m3dView(key, hot))){
    ctx.textAlign='right'; ctx.textBaseline='middle';
    ctx.fillStyle = hot ? TH('accent') : TH('textDim'); ctx.font = thLabel(7);
    ctx.fillText(hot ? 'WHEEL: ZOOM' : 'POINT TO TURN', x+w-6, y+8);
    ctx.textAlign='left';
    return;
  }
  if(!img || !img.width || !img.height) return;
  const sc = Math.min((w-20)/img.width, (h-12)/img.height);
  if(!(sc > 0)) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x+w/2, y+h/2);
  if(spriteFacing(key)==='left') ctx.scale(-1, 1);
  ctx.drawImage(img, -img.width*sc/2, -img.height*sc/2, img.width*sc, img.height*sc);
  ctx.restore();
}
function drawRearmMenu(){
  if(!rearmMenu) return;
  const L = rearmLayout(), mx = L.mx, my = L.my;
  ctx.save();
  thFrame(mx, my, L.mw, L.mh, RM_TITLE);
  window._rearmPanelRect = {x:mx, y:my, w:L.mw, h:L.mh};
  window._rearmRects = [];
  ctx.textBaseline='middle'; ctx.textAlign='left';
  ctx.fillStyle=TH('textBright'); ctx.font=thLabel(14);
  ctx.fillText('REARM', mx+RM_PAD, my+16);
  ctx.textAlign='right'; ctx.fillStyle=TH('accentWarm'); ctx.font=thValue(10, false);
  ctx.fillText('PICK A BANK, THEN A WEAPON  -  A REFIT FILLS EVERY RACK', mx+L.mw-RM_PAD, my+16);
  ctx.textAlign='left';
  const lab = function(t, x, y){ ctx.fillStyle=TH('textDim'); ctx.font=thLabel(8); ctx.fillText(t, x, y); };

  // ── the ship and its banks ──
  lab('YOUR SHIP', L.c1, my+50);
  drawRearmShip(L.c1, my+58, RM_C1_W, RM_PIC_H);
  ctx.fillStyle=TH('textBright'); ctx.font=thValue(12, true);
  ctx.fillText(thFit(shipStats(player.ship).name || player.ship, RM_C1_W), L.c1, my+164);
  for(const b of L.banks){
    const sel = b.slot===rmBank, w = rmDef(b.key, b.slot[0]==='p');
    thButton(b.x, b.y, b.w, b.h, sel ? 'on' : null);
    if(sel){ ctx.fillStyle='rgba('+TH('glow')+',0.30)'; ctx.fillRect(b.x+2, b.y+2, b.w-4, b.h-4); }
    else if(hovering(b.x, b.y, b.w, b.h)) thGlowPath(b.x, b.y, b.w, b.h, 4, 0.45);
    ctx.fillStyle = sel ? TH('accentWarm') : TH('textDim'); ctx.font=thLabel(7);
    ctx.fillText(b.num+'  '+b.label, b.x+8, b.y+10);
    ctx.fillStyle = sel ? TH('textBright') : TH('text'); ctx.font=thValue(11, true);
    ctx.fillText(thFit(weaponName(w), b.w-50), b.x+8, b.y+23);
    if(b.ammo != null){ ctx.textAlign='right'; ctx.fillStyle=TH('text'); ctx.font=thValue(10, true);
      ctx.fillText(String(b.ammo), b.x+b.w-8, b.y+23); ctx.textAlign='left'; }
    window._rearmRects.push({x:b.x, y:b.y, w:b.w, h:b.h, bank:b.slot});
  }

  // ── what this bank may carry ──
  lab((L.pri ? 'PRIMARY ' : 'SECONDARY ')+(+rmBank.slice(1)+1)+'  -  '+L.list.length+' WEAPONS FIT', L.c2, my+50);
  for(const r of L.list) if(hovering(r.x, r.y, r.wd, r.h)) rmShow = r.key;
  if(!rmShow || !L.list.some(function(r){ return r.key===rmShow; })) rmShow = rmBankKey(rmBank);
  for(const r of L.list){
    const show = r.key===rmShow, iy = r.y+r.h/2;
    if(show){ ctx.fillStyle='rgba(255,255,255,0.07)'; ctx.fillRect(r.x, r.y, r.wd, r.h); thGlowPath(r.x, r.y, r.wd, r.h, 3, 0.45); }
    if(r.cur){ ctx.fillStyle='rgba('+TH('glow')+',0.30)'; ctx.fillRect(r.x, r.y, r.wd, r.h); }
    ctx.fillStyle = r.open ? ((r.cur || show) ? TH('textBright') : TH('text')) : TH('textDim');
    ctx.font = thValue(11, r.cur);
    ctx.fillText(thFit(weaponName(r.w), r.wd-90), r.x+8, iy);
    // the info mark: what the panel on the right is about
    ctx.strokeStyle = show ? TH('accentWarm') : TH('textDim'); ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(r.x+r.wd-12, iy, 6, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = show ? TH('accentWarm') : TH('textDim'); ctx.font='bold 9px Georgia, serif';
    ctx.textAlign='center'; ctx.fillText('i', r.x+r.wd-12, iy+0.5);
    ctx.textAlign='right'; ctx.font=thLabel(7);
    if(!r.open){ ctx.fillStyle=TH('textDim');
      ctx.fillText(r.w.fromWave ? 'LATER' : (r.w.unlock||0).toLocaleString('en-US')+' PTS', r.x+r.wd-24, iy); }
    else if(r.cur){ ctx.fillStyle=TH('accentWarm'); ctx.fillText('IN BANK', r.x+r.wd-24, iy); }
    ctx.textAlign='left';
    window._rearmRects.push({x:r.x, y:r.y, w:r.wd, h:r.h, key:r.key, open:r.open});
  }

  // ── the info panel ──
  const w = rmDef(rmShow, L.pri), C3 = L.c3, C3W = L.c3w, top = my+44, ph = RM_H-60;
  thPlate(C3, top, C3W, ph, TH('panelFront'));
  // Fixed areas (v192, Silvio): the note wraps into two lines and the
  // facts into two rows, so nothing below moves while you go through the
  // list.
  let iy = top+16;
  ctx.fillStyle=TH('textBright'); ctx.font=thValue(15, true); ctx.fillText(thFit(weaponName(w), C3W-20), C3+10, iy); iy += 18;
  ctx.fillStyle=TH('text'); ctx.font=thValue(10, false);
  const nl = rmWrap(w.note||'', C3W-20, RM_NOTE_LINES);
  for(let i=0;i<nl.length;i++) ctx.fillText(nl[i], C3+10, iy + i*RM_NOTE_LH);
  iy += RM_NOTE_LINES*RM_NOTE_LH + 8;
  let fx = C3+10, row = 0;
  ctx.font=thLabel(7);
  for(const t of rmFacts(w, L.pri)){
    const tw = ctx.measureText(t).width+12;
    if(fx+tw > C3+C3W-8){ fx = C3+10; row++; }
    if(row >= RM_FACT_ROWS) break;
    ctx.strokeStyle=TH('edgeLight'); ctx.lineWidth=1; ctx.strokeRect(fx+0.5, iy+row*18-7.5, tw, 15);
    ctx.fillStyle=TH('textBright'); ctx.fillText(t, fx+6, iy+row*18); fx += tw+5;
  }
  iy += (RM_FACT_ROWS-1)*18 + 22;
  lab(L.pri ? 'DAMAGE PER SECOND AGAINST' : 'DAMAGE OF A FULL BANK AGAINST', C3+10, iy); iy += 14;
  const bx = C3+92, bw = C3W-150;
  for(const r of rmBars(w, rmBank)){
    ctx.fillStyle=TH('text'); ctx.font=thLabel(8); ctx.fillText(r.l, C3+10, iy);
    ctx.fillStyle=TH('edgeDark'); ctx.fillRect(bx, iy-4, bw, 8);
    // the skin's warm accent, so the white mark of the bank stands out
    // on Fire and on Void alike (Silvio, v189 draft)
    ctx.fillStyle=TH('accentWarm'); ctx.fillRect(bx, iy-4, Math.max(1, bw*r.v), 8);
    ctx.fillStyle=TH('textBright'); ctx.fillRect(bx+bw*r.cur-1, iy-6, 2, 12);
    if(r.d != null){
      ctx.textAlign='right'; ctx.fillStyle = r.d > 0 ? RM_GOOD : (r.d < 0 ? RM_BAD : TH('textDim')); ctx.font=thValue(9, true);
      ctx.fillText((r.d > 0 ? '+' : '')+r.d+'%', C3+C3W-10, iy); ctx.textAlign='left';
    }
    iy += 16;
  }
  ctx.fillStyle=TH('textDim'); ctx.font=thValue(8, false);
  ctx.fillText(thFit('white mark and % = against '+weaponName(rmDef(rmBankKey(rmBank), L.pri))+' in this bank', C3W-20), C3+10, iy); iy += 20;
  lab(thFit('ON YOUR '+(shipStats(player.ship).name || '').toUpperCase(), C3W-20), C3+10, iy); iy += 15;
  ctx.fillStyle=TH('textBright'); ctx.font=thValue(10, false);
  for(const t of rmShipLines(w, rmBank)){ ctx.fillText(thFit(t, C3W-20), C3+10, iy); iy += 15; }
  // the keys that matter in the fight
  const cy = top+ph-16;
  ctx.fillStyle=TH('back'); ctx.fillRect(C3+6, cy-10, C3W-12, 22);
  ctx.fillStyle=TH('accent'); ctx.font=thLabel(8);
  ctx.fillText(L.pri ? ((player.pb||[]).length > 1 ? 'WHEEL UP / Q  -  bank 1, bank 2, linked' : 'ONE PRIMARY BANK')
                     : 'WHEEL DOWN / E  -  next missile bank', C3+12, cy);

  // Close (v191, Silvio): every pick is fitted the moment it is made, so
  // the button says that closing keeps it.
  drawDoneButton(L.c2, my+RM_H-58, RM_C2_W, 'YOUR FIT IS KEPT', window._rearmRects);
  ctx.textAlign='center'; ctx.fillStyle=TH('textDim'); ctx.font=thValue(9, false);
  ctx.fillText('1-'+L.banks.length+' bank  -  UP / DOWN and ENTER weapon  -  every pick is fitted at once  -  '+closeKeys('rearm', true), mx+L.mw/2, my+L.mh-10);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}
// Three rounds stacked, the way a rack is loaded.
function drawRearmIcon(cx, cy, col){
  ctx.save();
  ctx.fillStyle=col; ctx.strokeStyle=col; ctx.lineWidth=1.2;
  for(let i=-1;i<=1;i++){
    const y = cy + i*4.5;
    ctx.beginPath();
    ctx.moveTo(cx-6, y-1.4);
    ctx.lineTo(cx+3, y-1.4);
    ctx.lineTo(cx+6, y);
    ctx.lineTo(cx+3, y+1.4);
    ctx.lineTo(cx-6, y+1.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ── SUPPORT MENU LAYOUT ──────────────────────────────────────
// Built like the hangar: a fixed panel width, one plate per ship, the figures
// in their places. The width is fixed on purpose. It used to follow the number
// of faction columns, which meant that with a single faction on call the panel
// became narrower than the Colossus line of text that had to sit inside it.
const CM_W        = 780;    // v192: list + card
const CM_LIST_W   = 452;
const CM_MIN_H    = 420;
let cmShow = null;          // the ship the card is about
const CM_PAD      = 12;
const CM_ROW      = 38;
const CM_GAP      = 4;
const CM_HEAD     = 22;
const CM_TITLE    = 34;
const CM_FOOT     = 18;
const CM_GROUPGAP = 12;
const CM_NUM      = 6;    // key chip, measured from the row's left edge
const CM_NUM_W    = 16;
const CM_PIC      = 28;   // picture cell
const CM_PIC_W    = 44;
const CM_NAME     = 78;
const CM_REFINE_W = 46;   // refining keeps its own ground on the right
const CM_TICKET_W = 56;   // and the price in points sits beside it (v202)
// Where everything sits, before anything is drawn. Both the drawing and the
// tap rectangles read this rather than working it out twice.
function callMenuLayout(){
  const COLS = callCols();
  const n    = Math.max(1, COLS.length);
  const colw = ((CM_LIST_W - CM_PAD*(n-1))/n)|0;
  let rows = 1;
  for(const c of COLS) rows = Math.max(rows, c.length);
  // v239: her row is drawn outside the columns, so it needs the era test of
  // its own - the column filter never saw her.
  const showCol = allyFacOn(ALLY_DEFS[ALLY_SPECIAL].fac) && eraAllows(ALLY_DEFS[ALLY_SPECIAL]);
  let y = CM_TITLE;
  // Room for the fleet tabs under the header.
  const tabs = cycleTabs(), tabY = y;
  if(tabs) y += FLEET_TAB_H + 8;
  const headY = y; y += CM_HEAD;
  const rowY  = y; y += rows*(CM_ROW+CM_GAP);
  let colHeadY = 0, colRowY = 0;
  if(showCol){
    y += CM_GROUPGAP;
    colHeadY = y; y += CM_HEAD;
    colRowY  = y; y += CM_ROW + CM_GAP;
  }
  y += DONE_ROOM + CM_FOOT;
  y = Math.max(y, CM_MIN_H);
  return {mx:((W-CM_W)/2)|0, my:((H-y)/2)|0, mw:CM_W, mh:y,
          COLS:COLS, colw:colw, showCol:showCol, tabs:tabs, tabY:tabY,
          headY:headY, rowY:rowY, colHeadY:colHeadY, colRowY:colRowY};
}
const CM_FAC_HEAD = {terran:'TERRAN FLEET', vasudan:'VASUDAN FLEET', gtva:'JOINT COMMAND'};
// One ship, on its own plate. Same parts and the same order as a hangar row,
// because they are the same kind of object: something you can take, with
// figures that let you decide whether to.
function drawAllyRow(x, y, w, id, d, keyLabel, hot){
  const ok  = allyAffordable(id);
  const rk  = allyTicket(id);
  const ref = canRefine(rk);
  thPlate(x, y, w, CM_ROW,
          (hot && ok) ? TH('raised') : (ok ? TH('panelFront') : TH('back')));
  // The Colossus is the rarest thing in the menu, so she is the one row that
  // carries the active marks.
  if(hot && ok){
    thGlowPath(x, y, w, CM_ROW, 6, 1);
    thBrackets(x, y, w, CM_ROW, TH('accentWarm'));
  } else if(ok && hovering(x, y, w, CM_ROW)) thGlowPath(x, y, w, CM_ROW, 6, 0.5);
  if(hovering(x, y, w, CM_ROW)) cmShow = id;
  drawKeyChip(keyLabel, x+CM_NUM, y+(CM_ROW-16)/2, CM_NUM_W, 16, ok);
  // A narrow column leaves the picture to the card (v192).
  const pic = w >= 300, nameX = pic ? CM_NAME : CM_NUM+CM_NUM_W+8;
  if(pic) drawHullCell(d.spr, x+CM_PIC, y+3, CM_PIC_W, CM_ROW-6, ok);

  // What is left for the name once the count and the refine button have had
  // their share. thFit gets told this number, so nothing can run past it.
  const rightKeep = CM_TICKET_W + (ref ? CM_REFINE_W + 4 : 0) + 8;
  const textW = w - nameX - rightKeep;

  ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillStyle = ok ? TH('textBright') : TH('textDim');
  ctx.font = thValue(13, true);
  ctx.fillText(thFit(allyLabel(d), textW), x+nameX, y+13);

  let sub;
  if(d.colossus)                sub = 'JUGGERNAUT  -  '+COLOSSUS_TIME+' S ON STATION';
  // The hull the ship will really have (v188: FS2 ratio within the class).
  else if(d.cls==='destroyer')  sub = 'DESTROYER  -  HULL '+allyHull(d)+'  -  WINGS';
  else                          sub = d.cls.toUpperCase()+'  -  HULL '+allyHull(d);
  ctx.fillStyle = TH('textDim'); ctx.font = thValue(9, false);
  ctx.fillText(thFit(sub, textW), x+nameX, y+27);

  // The price in points (v202), and whether the score covers it.
  ctx.textAlign='right';
  ctx.fillStyle = ok ? TH('accent') : TH('textDim');
  ctx.font = thValue(13, true);
  ctx.fillText(String(allyCost(id)), x+w-10, y+CM_ROW/2-4);
  ctx.fillStyle = TH('textDim'); ctx.font = thLabel(7);
  ctx.fillText('POINTS', x+w-10, y+CM_ROW/2+9);
  ctx.textAlign='left';

  // Refining sits on its own generous button. A narrow one against a call
  // button is how a destroyer gets spent by accident.
  if(ref){
    const rx = x+w-CM_REFINE_W-2, ry = y+2, rh = CM_ROW-4;
    thPlate(rx, ry, CM_REFINE_W, rh, TH('panelBack'), 4);
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle = TH('accentWarm'); ctx.font = thValue(13, true);
    ctx.fillText(REFINE_COST+'\u2192', rx+CM_REFINE_W/2, ry+rh/2-5);
    ctx.fillStyle = TH('textDim'); ctx.font = thLabel(7);
    ctx.fillText('REFINE', rx+CM_REFINE_W/2, ry+rh/2+8);
    ctx.textAlign='left';
    window._callRects.push({x:rx, y:ry, w:CM_REFINE_W, h:rh, refine:rk});
    if(ok) window._callRects.push({x:x, y:y, w:w-CM_REFINE_W-4, h:CM_ROW, id:id});
  } else if(ok){
    window._callRects.push({x:x, y:y, w:w, h:CM_ROW, id:id});
  }
}
function drawCallMenu(){
  if(!callMenu) return;
  const L  = callMenuLayout();
  const mx = L.mx, my = L.my;
  ctx.save();
  thFrame(mx, my, L.mw, L.mh, CM_TITLE);
  window._callPanelRect = {x:mx, y:my, w:L.mw, h:L.mh};

  ctx.textBaseline='middle'; ctx.textAlign='left';
  ctx.fillStyle=TH('textBright'); ctx.font=thLabel(14);
  ctx.fillText('REQUEST SUPPORT', mx+CM_PAD, my+16);
  ctx.textAlign='right';
  ctx.fillStyle=TH('textDim'); ctx.font=thValue(10, false);
  ctx.fillText('PAID IN POINTS  -  WHAT SURVIVES THE WAVE COMES BACK', mx+L.mw-CM_PAD, my+16);   // v202

  window._callRects=[];
  if(L.tabs)
    drawFleetTabs(mx+CM_PAD, my+L.tabY+2, L.mw-CM_PAD*2, callTab, callTabOpen, window._callRects);
  for(let ci=0;ci<L.COLS.length;ci++){
    const col = L.COLS[ci];
    const cx  = mx + CM_PAD + ci*(L.colw + CM_PAD);
    ctx.textAlign='left';
    ctx.fillStyle=TH('text'); ctx.font=thLabel(11);
    ctx.fillText(CM_FAC_HEAD[col[0].d.fac] || '', cx, my+L.headY+7);
    thScale(cx, my+L.headY+14, L.colw, [CM_PIC, CM_NAME], TH('edgeLight'));
    for(let ri=0;ri<col.length;ri++){
      drawAllyRow(cx, my+L.rowY+ri*(CM_ROW+CM_GAP), L.colw,
                  col[ri].id, col[ri].d, col[ri].key, false);
    }
  }

  if(L.showCol){
    const cd = ALLY_DEFS[ALLY_SPECIAL];
    if(!cmShow) cmShow = ALLY_SPECIAL;
    const cx = mx + CM_PAD, cw = CM_LIST_W;
    ctx.textAlign='left';
    ctx.fillStyle=TH('text'); ctx.font=thLabel(11);
    ctx.fillText(CM_FAC_HEAD.gtva, cx, my+L.colHeadY+7);
    thScale(cx, my+L.colHeadY+14, cw, [CM_PIC, CM_NAME], TH('edgeLight'));
    drawAllyRow(cx, my+L.colRowY, cw, ALLY_SPECIAL, cd, ALLY_SPECIAL_KEY, true);
  }

  // The card: the ship under the pointer, else the first in the list (v192).
  let keyOf = null;
  for(const col of L.COLS) for(const r of col){ if(!cmShow) cmShow = r.id; if(r.id === cmShow) keyOf = r.key; }
  if(cmShow === ALLY_SPECIAL) keyOf = ALLY_SPECIAL_KEY;
  if(cmShow && ALLY_DEFS[cmShow]){
    const cx = mx+CM_PAD+CM_LIST_W+12, cy0 = my+CM_TITLE+(L.tabs ? FLEET_TAB_H+8 : 0)+4;
    drawInfoCard(cx, cy0, mx+L.mw-CM_PAD-cx, my+L.mh-26-cy0, allyCard(cmShow, keyOf || '?'));
  }
  drawDoneButton(mx+CM_PAD+((CM_LIST_W-DONE_W)/2|0), my+L.mh-26-DONE_H, DONE_W,
                 'NOTHING IS CALLED', window._callRects);

  ctx.textAlign='center'; ctx.fillStyle=TH('textDim');
  ctx.font=thValue(10, false);
  ctx.fillText('KEY OR CLICK CALLS  -  '+closeKeys('call'), mx+L.mw/2, my+L.mh-11);
  ctx.restore();
  ctx.textAlign='left'; ctx.textBaseline='top';
}


function setCallMenu(open){
  if(!open && callMenu) holdResume();
  callMenu = open;
  if(open){ shipMenu = false; cmShow = null; }
  syncPause();
  if(!open && GS==='playing'){ mouseHold(); }
  syncCursor();
}

function toggleCallMenu(){
  if(callMenu){ setCallMenu(false); return; }
  if(empOut>0) return;              // the storm has the radio
  if(subspaceOn()) return;          // nothing answers in subspace (Silvio)
  if(waveNoSupport) return;         // nor beyond the second portal (v178)
  if(!allyReady()) return;
  if(cycleTabs()) callTab = pickTab(callTabOpen, callTab);
  setCallMenu(true);
}

// Shared handling for mouse and touch. Returns true when the
// pointer was handled and the caller should stop.
// A panel outline, as reported by whatever drew it last. Anything landing
// on it belongs to that panel, whether or not it hit something usable.
function insidePanel(r, p){
  return !!r && p.x>=r.x && p.x<=r.x+r.w && p.y>=r.y && p.y<=r.y+r.h;
}
function pointerConsumed(p){
  // The tap that puts you back in the fight is spent on that and nothing
  // else - it must not also fire, steer or open a panel.
  if(clearResumeHold()) return true;
  // F148: the briefing is left by its own ACCEPT button. Everywhere else
  // the tap is swallowed, as with every other window.
  if(briefOpen){
    const bb = window._briefBtnRect;
    if(bb && p.x>=bb.x && p.x<=bb.x+bb.w && p.y>=bb.y && p.y<=bb.y+bb.h) briefClose();
    return true;
  }
  if(GS!=='playing') return false;
  if(rearmMenu){
    for(const r of (window._rearmRects||[]))
      if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){
        if(r.close){ setRearmMenu(false); return true; }
        if(r.bank) rmSelectBank(r.bank);
        else if(r.key){ rmShow = r.key; if(r.open) fitWeapon(rmBank, r.key); }
        return true; }
    if(insidePanel(window._rearmPanelRect, p)) return true;
    setRearmMenu(false); return true;
  }
  if(shipMenu){
    for(const r of (window._shipRects||[]))
      if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){
        if(r.close){ setShipMenu(false); return true; }
        if(r.tab){ hangarTab = r.tab; return true; }
        if(r.key) swapShip(r.key); return true; }
    // Inside the panel but on no row: the header, a group heading, a gap
    // between rows or the footer. That is still the panel, so it swallows
    // the click. Only outside the outline does the panel close.
    if(insidePanel(window._shipPanelRect, p)) return true;
    setShipMenu(false); return true;
  }
  var rsw=window._shipBtnRect;
  if(rsw&&p.x>=rsw.x&&p.x<=rsw.x+rsw.w&&p.y>=rsw.y&&p.y<=rsw.y+rsw.h){ toggleShipMenu(); return true; }
  // The rearm button sits beside it and was drawn without ever being
  // asked about here, so it lit up and did nothing.
  var rrm=window._rearmBtnRect;
  if(rrm&&p.x>=rrm.x&&p.x<=rrm.x+rrm.w&&p.y>=rrm.y&&p.y<=rrm.y+rrm.h){ toggleRearmMenu(); return true; }
  if(callMenu){
    if(window._callRects){
      for(var ci=0;ci<window._callRects.length;ci++){
        var cr=window._callRects[ci];
        if(p.x>=cr.x&&p.x<=cr.x+cr.w&&p.y>=cr.y&&p.y<=cr.y+cr.h){
          // The menu stays open after refining, so several can be done in
          // a row without reopening it each time.
          if(cr.close){ setCallMenu(false); return true; }
          if(cr.refine){ refineTicket(cr.refine); return true; }
          if(cr.tab){ callTab = cr.tab; return true; }
          callAlly(cr.id); return true;
        }
      }
    }
    if(insidePanel(window._callPanelRect, p)) return true;
    setCallMenu(false); return true;
  }
  var ra=window._allyBtnRect;
  if(ra&&p.x>=ra.x&&p.x<=ra.x+ra.w&&p.y>=ra.y&&p.y<=ra.y+ra.h){ toggleCallMenu(); return true; }
  // The banks in the bar (v186): the primary panel steps the mode, a
  // secondary row that is not chosen gets chosen. The chosen row fires
  // (the old SEC button, _secBtnRect).
  // F148: the orders sit below those panels and are asked first, so a tap
  // on an order never steps the bank behind it.
  if(objBarClick(p)) return true;
  var rp=window._priRect;
  if(rp&&p.x>=rp.x&&p.x<=rp.x+rp.w&&p.y>=rp.y&&p.y<=rp.y+rp.h){ cyclePrimary(); return true; }
  for(const sr of (window._secRows||[])){
    if(sr.i!==player.sSel && p.x>=sr.x&&p.x<=sr.x+sr.w&&p.y>=sr.y&&p.y<=sr.y+sr.h){
      player.sSel=sr.i; syncLegacyWeapons(); return true; }
  }
  return false;
}





// From the title a run starts; from a finished run you go back to the
// title first. Reading your score and then being dropped into the next
// wave in the same breath left no moment to stop.
function toTitleOrLaunch(){
  NOTICES = [];
  if(GS==='gameover'){ restartMission(); return; }
  launchGame();
}
// A fresh sky every time the title comes up: another backdrop, another
// set of bodies.
function enterTitle(){
  GS='title'; sndAllOff();
  resumeHold=false; userPaused=false; paused=false; briefOpen=false; briefDef=null;
  nebCur = NEB_NAMES[(Math.random()*NEB_NAMES.length)|0];
  rollBodies();
  // After rollBodies(), not before it: shipsim reads this run of lines as
  // text and wants the two of them close together. The order makes no
  // difference to what happens - the picture is fetched either way.
  if(typeof nebLoad === 'function') nebLoad(nebCur);
}
// Full screen from the title. The settings panel has the same switch, but
// it only opens during a run, and on a PC the full screen is wanted
// before the first wave, not after it. Built from the kit like the
// buttons in the bar: lit while pointed at, nothing otherwise.
const TFS_W = 136, TFS_H = 26, TFS_PAD = 14;
function titleFsRect(){
  if(!fullscreenAvailable()) return null;
  return {x:W-TFS_W-TFS_PAD, y:TFS_PAD, w:TFS_W, h:TFS_H};
}
function drawTitleFullscreen(){
  const r = titleFsRect();
  window._titleFsRect = r;
  const ms = TFS_H;
  const mx = r ? r.x - 8 - ms : W - TFS_PAD - ms;
  drawMuteButton(mx, TFS_PAD, ms, ms);
  if(!r) return;
  const hv = hovering(r.x, r.y, r.w, r.h);
  const st = btnState(true, false, hv);
  thButton(r.x, r.y, r.w, r.h, st);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle = btnText(st);
  ctx.font = thLabel(11);
  ctx.fillText(thFit(isFullscreen() ? 'EXIT FULLSCREEN' : 'FULLSCREEN', r.w-16),
               r.x+r.w/2, r.y+r.h/2+1);
}
// A click on the button switches full screen and does nothing else - it
// must not also start the run the rest of the title starts.
function titleFsHit(p){
  if(GS!=='title') return false;
  const r = window._titleFsRect;
  return !!r && p.x>=r.x && p.x<=r.x+r.w && p.y>=r.y && p.y<=r.y+r.h;
}
let titleCtls = false;   // v354: the key list on the start screen, off until C
function drawTitle(){
  // The backdrop and the bodies are already on the canvas by the time this
  // runs. What used to happen here was a 78 percent black sheet over the lot,
  // which is why a whole sky looked like one flat picture. What is left is a
  // gradient that darkens the lower half just enough to read type over.
  const veil = ctx.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0.00, 'rgba(0,0,8,0.20)');
  veil.addColorStop(0.45, 'rgba(0,0,8,0.42)');
  veil.addColorStop(1.00, 'rgba(0,0,8,0.78)');
  ctx.fillStyle = veil; ctx.fillRect(0, 0, W, H);

  ctx.textAlign='center';

  // The title, set rather than pasted. FREESPACE in the forum's own face,
  // widely tracked; the 3 in the accent, on the same line and on the same
  // baseline instead of leaning against it.
  const ty = 128;
  const main = 'FREESPACE';
  ctx.textBaseline='alphabetic';
  ctx.font = thLabel(54);
  // Canvas has no tracking, so the letters are set one at a time. At this
  // size the air between them is most of the effect.
  const track = 10;
  let wMain = 0;
  for(const ch of main) wMain += ctx.measureText(ch).width + track;
  wMain -= track;
  ctx.font = thLabel(54);
  const w3 = ctx.measureText('3').width;
  const gap = 18;
  let cx = (W - (wMain + gap + w3))/2;

  ctx.save();
  ctx.shadowColor = 'rgba('+TH('glow')+',0.55)';
  ctx.shadowBlur = 26;
  ctx.textAlign='left';
  ctx.fillStyle = TH('textBright');
  ctx.font = thLabel(54);
  for(const ch of main){
    ctx.fillText(ch, cx, ty);
    cx += ctx.measureText(ch).width + track;
  }
  cx += gap - track;
  ctx.fillStyle = TH('accentWarm');
  ctx.fillText('3', cx, ty);
  ctx.restore();

  // One rule under the title, in the kit's two weights, stopping short on the
  // right the way every panel header does.
  const rw = wMain + gap + w3;
  const rx = (W - rw)/2;
  ctx.lineWidth = 2; ctx.strokeStyle = TH('accentWarm');
  ctx.beginPath(); ctx.moveTo(rx, ty+16); ctx.lineTo(rx+rw*0.34, ty+16); ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = TH('edgeLight');
  ctx.beginPath(); ctx.moveTo(rx+rw*0.34+10, ty+16.5); ctx.lineTo(rx+rw, ty+16.5); ctx.stroke();

  ctx.textAlign='center'; ctx.textBaseline='top';
  ctx.fillStyle = TH('textDim'); ctx.font = thValue(12, false);
  ctx.fillText('A Hard Light Productions Mini-Game', W/2, ty+30);

  // The controls, as a block of its own on a plate, so they read as reference
  // rather than as more title. The whole list, in two columns, and where to
  // find it again during a run (v185, Silvio). v207: from the key table,
  // so it always shows the keys as they are.
  // v354 (Silvio): the plate took too much of the screen, so it waits for C.
  if(titleCtls){
    const cL = ctlRows('flight'), cR = ctlRows('game').concat(ctlRows('menu').map(function(r){ return [r[0], 'window: '+r[1], r[2]]; }));
    const rowH = 14, nR = Math.max(cL.length, cR.length);
    const bw = 640, bh = nR*rowH + 46, bx = (W-bw)/2, by = H-62-bh;
    thPlate(bx, by, bw, bh, thRGBA('panelBack', 0.72));
    ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillStyle = TH('textDim'); ctx.font = thLabel(9);
    ctx.fillText('CONTROLS', bx+16, by+12);
    drawCtlRows(cL, bx+16, by+22, bw/2-24, rowH, 150);
    drawCtlRows(cR, bx+16+bw/2, by+22, bw/2-16, rowH, 126);
    ctx.textAlign='center';
    ctx.fillStyle = TH('textDim'); ctx.font = thValue(10, false);
    ctx.fillText('change them in the game: '+bindKey('settings')+' - SETTINGS - CONTROLS', W/2, by+bh-9);
    window._titleCards = [];
  } else {
    drawTitleCards();                      // F239: FreeSpace 1, Silent Threat, FreeSpace 2, endless
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle = TH('textDim'); ctx.font = thValue(11, false);
    ctx.fillText('C - CONTROLS', W/2, H-40);
  }

  drawTitleFullscreen();
  ctx.textAlign='left'; ctx.textBaseline='top';
}


// Shown at the end as well, since that is the number a ranking would use.
function drawGO(){
  // A panel like every other panel, and the figures read as a list: label on
  // the left, value on the right, a hairline between. The run is over, so
  // there is nothing to do here but read it and decide to go again.
  const PW = 380, PH = 252;
  const px = ((W-PW)/2)|0, py = ((H-PH)/2)|0;
  thFrame(px, py, PW, PH, 54);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.save();
  ctx.shadowColor = 'rgba('+TH('glow')+',0.60)'; ctx.shadowBlur = 20;
  ctx.fillStyle = TH('textBright'); ctx.font = thLabel(30);
  ctx.fillText('GAME OVER', px+PW/2, py+28);
  ctx.restore();

  const rows = [['SCORE', String(score).padStart(7,'0')],
                ['WAVE',  String(wave).padStart(3,'0')],
                ['TIME',  fmtTime(runTime)]];
  for(let i=0;i<rows.length;i++){
    const ry = py+82+i*38;
    ctx.textAlign='left';
    ctx.fillStyle = TH('textDim'); ctx.font = thLabel(9);
    ctx.fillText(rows[i][0], px+30, ry);
    ctx.textAlign='right';
    ctx.fillStyle = TH('textBright'); ctx.font = thValue(21, false);
    ctx.fillText(rows[i][1], px+PW-30, ry);
    if(i < rows.length-1){
      ctx.strokeStyle = TH('edgeDark'); ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px+30, ry+19.5); ctx.lineTo(px+PW-30, ry+19.5);
      ctx.stroke();
    }
  }

  // The one thing that can be done, as a button rather than a blinking line
  // of text. The ring is what pulses; the button itself stays put.
  const bw = 250, bh = 32;
  const bx = px+((PW-bw)/2|0), by = py+PH-50;
  thButton(bx, by, bw, bh, (fc%60<42) ? 'on' : 'ready');
  ctx.textAlign='center';
  ctx.fillStyle = TH('textBright'); ctx.font = thLabel(11);
  ctx.fillText('SPACE / ENTER  -  RESTART MISSION', bx+bw/2, by+bh/2+1);

  ctx.textAlign='left'; ctx.textBaseline='top';
}


// ── TOUCH & MAUS STEUERUNG ───────────────────────────────────
var isFiring = false;

function toGC(clientX, clientY) {
  var r = CVS.getBoundingClientRect();
  return { x:(clientX-r.left)*(W/r.width), y:(clientY-r.top)*(H/r.height) };
}


// Maus
CVS.addEventListener('mousedown',function(ev){
  if(FILM && GS==='playing'){ ev.preventDefault(); return; }   // v644: the bar is gone, so are its buttons
  // Middle button: subsystem marks on / off. preventDefault keeps the
  // browser from starting its scroll mode on the same press.
  if(ev.button===1){ ev.preventDefault(); toggleSubMarks(); return; }
  if(ev.button===0 && muteHit(toGC(ev.clientX,ev.clientY))){ sndToggleMute(); return; }
  if(ev.button===0 && titleFsHit(toGC(ev.clientX,ev.clientY))){ toggleFullscreen(); return; }
  if(ev.button===0&&GS==='playing'){
    var p=toGC(ev.clientX,ev.clientY);
    if(pointerConsumed(p)) return;
    // The settings panel eats the tap before anything else can react to it,
    // or opening it would also fire a weapon underneath.
    if(settingsOpen){ settingsClick(p.x,p.y); return; }
    if(window._settingsBtnRect){var rs=window._settingsBtnRect;if(p.x>=rs.x&&p.x<=rs.x+rs.w&&p.y>=rs.y&&p.y<=rs.y+rs.h){setSettings(true);return;}}
    if(window._pauseBtnRect){var r=window._pauseBtnRect;if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){userPaused=!userPaused;syncPause();return;}}
    if(window._secBtnRect){var r2=window._secBtnRect;if(p.x>=r2.x&&p.x<=r2.x+r2.w&&p.y>=r2.y&&p.y<=r2.y+r2.h){SEC_HOLD.btn=true;fireSecondary();return;}}
    if(p.y<HUD_H){ abBarPress(p); return; } // HUD area, no movement input
  }
  if(ev.button!==0&&ev.button!==2) return;
  var p=toGC(ev.clientX,ev.clientY);
  mouseAt(p);
  if(ev.button===0){
    isFiring=true; MOUSE.down=true;
    if(GS==='title' && typeof introOn==='function' && introOn()){ introSkip(); return; }
  if(GS==='title'){ titleClick(p); return; }           // F239: the cards
  if(GS==='arkend'){ arkClick(p); return; }
  if(GS==='gameover'){ if(performance.now()-gameOverAt>1500) toTitleOrLaunch(); }
  }
  if(ev.button===2&&GS==='playing'){ SEC_HOLD.rmb=true; fireSecondary(); }
});
// The wheel (v186, Silvio): up steps the primary banks (1, 2, linked),
// down the secondary bank. A trackpad sends a stream of small steps, so
// one change per 160 ms.
let wheelT = 0;
CVS.addEventListener('wheel',function(ev){
  if(GS==='arkend'){ ev.preventDefault(); arkWheel(ev.deltaY); return; }   // F239: pages of its objectives
  // F181: in the pause screen the wheel scrolls the objectives.
  if(typeof paused !== 'undefined' && paused && !settingsOpen && !briefOpen){
    ev.preventDefault();
    if(ev.deltaY) pauseScroll += ev.deltaY > 0 ? 1 : -1;
    return;
  }
  // Over the ship in the rearm window the wheel zooms the model (v191).
  if(GS==='playing' && rearmMenu){
    ev.preventDefault();
    const r = window._rearmShipRect, p = toGC(ev.clientX, ev.clientY);
    if(r && ev.deltaY && p.x>=r.x && p.x<=r.x+r.w && p.y>=r.y && p.y<=r.y+r.h && typeof m3dWheel === 'function') m3dWheel(ev.deltaY);
    return;
  }
  // Over the card of the hangar or the support window it zooms too (v192).
  if(GS==='playing' && (shipMenu || callMenu)){
    ev.preventDefault();
    const r = window._infoPicRect, p = toGC(ev.clientX, ev.clientY);
    if(r && ev.deltaY && p.x>=r.x && p.x<=r.x+r.w && p.y>=r.y && p.y<=r.y+r.h && typeof m3dWheel === 'function') m3dWheel(ev.deltaY);
    return;
  }
  if(GS!=='playing' || callMenu || shipMenu || rearmMenu || settingsOpen) return;
  ev.preventDefault();
  const now = performance.now();
  if(now - wheelT < 160 || !ev.deltaY) return;
  wheelT = now;
  if(ev.deltaY < 0) cyclePrimary(); else cycleSecondary();
},{passive:false});
// Linux pastes on a middle click; nothing to paste into here.
CVS.addEventListener('auxclick',function(ev){ if(ev.button===1) ev.preventDefault(); });
CVS.addEventListener('mouseup',function(ev){
  if(ev.button===0){isFiring=false;MOUSE.down=false;SEC_HOLD.btn=false;AB.btn=false;}
  if(ev.button===2) SEC_HOLD.rmb=false;
});
// A button let go outside the canvas never reports back here.
window.addEventListener('mouseup',function(ev){
  if(ev.button===0){ SEC_HOLD.btn=false; AB.btn=false; }
  if(ev.button===2) SEC_HOLD.rmb=false;
});
window.addEventListener('blur',function(){ SEC_HOLD.rmb=false; SEC_HOLD.btn=false; });
CVS.addEventListener('mousemove',function(ev){
  var p=toGC(ev.clientX,ev.clientY);
  // The bar always knows where the pointer is, even where the ship may not
  // follow it.
  HOVER.x=p.x; HOVER.y=p.y;
  syncCursor();
  // touchmove hatte diesen Schutz, mousemove nicht.
  if(p.y<HUD_H&&GS==='playing') return;   // Leiste: keine Steuereingabe
  mouseAt(p);
});
// Off the canvas: nothing is hovered, and the pointer is the browser's
// business again.
CVS.addEventListener('mouseleave',function(){
  HOVER.x=-1; HOVER.y=-1;
  document.body.classList.remove('nocursor');
});
CVS.addEventListener('contextmenu',function(ev){ev.preventDefault();});

// Touch
CVS.addEventListener('touchstart',function(ev){
  ev.preventDefault();
  if(!ev.touches.length) return;
  var t=ev.touches[0];
  var p=toGC(t.clientX,t.clientY);
  if(muteHit(p)){ sndToggleMute(); return; }
  if(titleFsHit(p)){ toggleFullscreen(); return; }
  if(pointerConsumed(p)) return;
  // HUD area: button check only, no movement input
  if(p.y<HUD_H&&GS==='playing'){
    // The settings panel eats the tap before anything else can react to it,
    // or opening it would also fire a weapon underneath.
    if(settingsOpen){ settingsClick(p.x,p.y); return; }
    if(window._settingsBtnRect){var rs=window._settingsBtnRect;if(p.x>=rs.x&&p.x<=rs.x+rs.w&&p.y>=rs.y&&p.y<=rs.y+rs.h){setSettings(true);return;}}
    if(window._pauseBtnRect){var r=window._pauseBtnRect;if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){userPaused=!userPaused;syncPause();return;}}
    if(window._secBtnRect){var r2=window._secBtnRect;if(p.x>=r2.x&&p.x<=r2.x+r2.w&&p.y>=r2.y&&p.y<=r2.y+r2.h){SEC_HOLD.btn=true;fireSecondary();return;}}
    abBarPress(p);                               // F240
    return; // sonstiger HUD-Touch → ignorieren
  }
  mouseAt(p);
  isFiring=true; MOUSE.down=true;
  if(GS==='title' && typeof introOn==='function' && introOn()){ introSkip(); return; }
  if(GS==='title'){ titleClick(p); return; }           // F239: the cards
  if(GS==='arkend'){ arkClick(p); return; }
  if(GS==='gameover'){ if(performance.now()-gameOverAt>1500) toTitleOrLaunch(); }
  // Pause-Button Tap
  if(GS==='playing'){
    // The settings panel eats the tap before anything else can react to it,
    // or opening it would also fire a weapon underneath.
    if(settingsOpen){ settingsClick(p.x,p.y); return; }
    if(window._settingsBtnRect){var rs=window._settingsBtnRect;if(p.x>=rs.x&&p.x<=rs.x+rs.w&&p.y>=rs.y&&p.y<=rs.y+rs.h){setSettings(true);return;}}
    if(window._pauseBtnRect){var r=window._pauseBtnRect;if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){userPaused=!userPaused;syncPause();return;}}
    if(window._secBtnRect){var r2=window._secBtnRect;if(p.x>=r2.x&&p.x<=r2.x+r2.w&&p.y>=r2.y&&p.y<=r2.y+r2.h){SEC_HOLD.btn=true;fireSecondary();return;}}
    // Tapping the field resumes, but only from a pause the player set;
    // a panel keeps its own hold.
    if(userPaused){ userPaused=false; syncPause(); }
  }
},{passive:false});

CVS.addEventListener('touchmove',function(ev){
  ev.preventDefault();
  if(!ev.touches.length) return;
  var t=ev.touches[0];
  var p=toGC(t.clientX,t.clientY);
  if(callMenu||shipMenu) return;
  if(p.y<HUD_H&&GS==='playing') return; // HUD area, no movement input
  mouseAt(p);
  isFiring=true; MOUSE.down=true;
},{passive:false});

CVS.addEventListener('touchend',function(ev){
  ev.preventDefault();
  isFiring=false; MOUSE.down=false;
  if(!ev.touches.length) AB.btn=false;           // F240
  // The SEC button stays held only while a finger is still on it.
  SEC_HOLD.btn=false;
  var r2=window._secBtnRect;
  if(r2) for(var i=0;i<ev.touches.length;i++){
    var q=toGC(ev.touches[i].clientX,ev.touches[i].clientY);
    if(q.x>=r2.x&&q.x<=r2.x+r2.w&&q.y>=r2.y&&q.y<=r2.y+r2.h){ SEC_HOLD.btn=true; break; }
  }
},{passive:false});

function secBtnDown(ev){if(ev)ev.preventDefault();if(GS==='playing'){SEC_HOLD.btn=true;fireSecondary();}}
function secBtnUp(ev){if(ev)ev.preventDefault();SEC_HOLD.btn=false;}
window.secBtnDown=secBtnDown; window.secBtnUp=secBtnUp;

function updateSecBtn(){
  var btn=document.getElementById('secBtn');
  if(btn) btn.style.display='none'; // now on canvas
  if(GS!=='playing') return;
  btn.style.alignItems='center'; btn.style.justifyContent='center';
  var bk=selSecBank(), rdy=!!bk&&!(bk.t>0)&&bk.ammo>0;
  btn.style.opacity=rdy?'1':'0.4';
  btn.style.background=rdy?(player.secType==='missile'?'rgba(180,60,0,0.9)':'rgba(120,0,0,0.9)'):'rgba(50,50,50,0.7)';
}

// Keyboard (v207): every key goes through the key table (BINDS). Order:
// a slot of the CONTROLS tab waiting for a key takes it; then the keys
// that work anywhere; then, in flight, an open window reads its own fixed
// keys and closes on its own key; otherwise the flight keys. ESC is left
// to the browser (Silvio: it always leaves full screen).
function windowOpen(){ return callMenu ? 'call' : (rearmMenu ? 'rearm' : (shipMenu ? 'ship' : '')); }
function closeWindow(w){
  if(w === 'call') setCallMenu(false); else if(w === 'rearm') setRearmMenu(false); else if(w === 'ship') setShipMenu(false);
}
// One press of a key or an extra mouse button. True when it did something.
function inputPress(ev){
  if(ctlKey(ev)) return true;
  if(FILM && filmKeyOff(ev)) return false;                             // v644
  if(bindIs('sound', ev)){ sndToggleMute(); return true; }
  if(bindIs('full', ev) && (GS==='playing'||GS==='title'||GS==='gameover'||GS==='arkend')){ toggleFullscreen(); return true; }
  if(GS==='arkend'){ if(ev.code==='Space'||ev.code==='Enter'){ arkKey(); return true; } return false; }
  if(GS==='title'||GS==='gameover'){
    if(GS==='title' && typeof introOn==='function' && introOn()){ introSkip(); return true; }
    // v354 (Silvio): the key list is a plate of its own now, shown on C
    if(GS==='title' && ev.code==='KeyC'){ titleCtls = !titleCtls; return true; }
    if(ev.code==='Space'||ev.code==='Enter'){ if(GS==='title'||performance.now()-gameOverAt>1500) toTitleOrLaunch(); return true; }
    return false;
  }
  if(GS!=='playing') return false;
  // F148: the ACCEPT button starts the mission; Enter and Space do the
  // same, so the hand need not leave the keyboard. No other key does.
  if(briefOpen){ if(ev.code==='Enter'||ev.code==='Space') briefClose(); return true; }
  if(bindIs('settings', ev) && !windowOpen()){ setSettings(!settingsOpen); return true; }
  if(bindIs('pause', ev)){ userPaused=!userPaused; syncPause(); return true; }
  if(settingsOpen) return false;
  if(resumeHold){ clearResumeHold(); return true; }
  const w = windowOpen();
  if(w){
    if(bindIs(w, ev)){ closeWindow(w); return true; }
    return windowKey(w, ev);
  }
  if(bindIs('ship', ev)){ toggleShipMenu(); return true; }
  if(bindIs('rearm', ev)){ toggleRearmMenu(); return true; }
  if(bindIs('call', ev)){ toggleCallMenu(); return true; }
  if(bindIs('priNext', ev)){ cyclePrimary(); return true; }
  if(bindIs('priPrev', ev)){ cyclePrimary(-1); return true; }
  if(bindIs('secNext', ev)){ cycleSecondary(); return true; }
  if(bindIs('subsys', ev)){ toggleSubMarks(); return true; }
  // v208: the overview, three times further out; a switch, not held
  if(bindIs('overview', ev)){ CAM.over = !CAM.over; return true; }
  if(bindIs('burner', ev)) return true;           // held: read in abTick
  if(bindIs('decoy', ev)){ cmPlayer(); return true; }
  if(bindIs('fireSec', ev)){ SEC_HOLD.key = true; fireSecondary(); return true; }
  if(typeof tgtKey === 'function' && tgtKey(ev)) return true;   // v210: targeting
  if(bindIs('firePri', ev)) return true;          // held: read in the update (bindHeld)
  return false;
}
// The fixed keys inside an open window.
function windowKey(w, ev){
  if(w === 'rearm'){
    var rd = ev.code.indexOf('Digit')===0 ? ev.code.slice(5)
           : (ev.code.indexOf('Numpad')===0 ? ev.code.slice(6) : '');
    var ri = parseInt(rd,10);
    // The digit beside a bank picks it; up and down walk its weapons and
    // Enter fits the one shown (v190).
    if(ri>=1){
      for(const q of rearmLayout().banks)
        if(q.num===ri){ rmSelectBank(q.slot); break; }
      return true;
    }
    if(ev.code==='ArrowUp'||ev.code==='ArrowDown'){ rmStep(ev.code==='ArrowUp' ? -1 : 1); return true; }
    if(ev.code==='Enter'||ev.code==='NumpadEnter'){ fitWeapon(rmBank, rmShow || rmBankKey(rmBank)); return true; }
    return false;
  }
  if(w === 'ship'){
    if(cycleTabs() && (ev.code==='Tab'||ev.code==='ArrowLeft'||ev.code==='ArrowRight')){
      hangarTab = nextTab(hangarTab, hangarTabOpen); return true; }
    var sd = ev.code.indexOf('Digit')===0 ? ev.code.slice(5) : (ev.code.indexOf('Numpad')===0 ? ev.code.slice(6) : '');
    var si = parseInt(sd,10);
    // The same order the panel shows, so the digit beside a hull is the
    // digit that takes it.
    var ord = hangarOrder();
    if(si>=1 && si<=ord.length){ swapShip(PLAYER_SHIPS[ord[si-1]].key); return true; }
    return false;
  }
  if(w === 'call'){
    if(cycleTabs() && (ev.code==='Tab'||ev.code==='ArrowLeft'||ev.code==='ArrowRight')){
      callTab = nextTab(callTab, callTabOpen); return true; }
    // Eleven entries no longer fit on the number row alone, so the second
    // column sits on the keys directly above it.
    var ch='';
    if(ev.code.indexOf('Digit')===0)  ch=ev.code.slice(5);
    else if(ev.code.indexOf('Numpad')===0) ch=ev.code.slice(6);
    else if(ev.code.indexOf('Key')===0)    ch=ev.code.slice(3);
    if(ch===ALLY_SPECIAL_KEY){ callAlly(ALLY_SPECIAL); return true; }
    const ki=ALLY_KEYS.indexOf(ch);
    if(ki>=0){ callAlly(ALLY_ORDER[ki]); return true; }
  }
  return false;
}
document.addEventListener('keydown',function(ev){
  K[ev.code]=true;
  // Tab would move the browser's focus away from the game
  if(GS==='playing' && ev.code==='Tab') ev.preventDefault();
  if(ev.repeat && !ctlEdit) return;
  if(inputPress(ev)) ev.preventDefault();
});
document.addEventListener('keyup',function(ev){
  K[ev.code]=false;
  if(!bindHeld('fireSec')) SEC_HOLD.key = false;
});
// Extra mouse buttons (4, 5): keys like any other. The browser would take
// them for back and forward, so they are stopped on the way.
function extraBtn(ev){ return ev.button >= 3; }
document.addEventListener('mousedown',function(ev){
  if(!extraBtn(ev)) return;
  ev.preventDefault();
  K['Mouse'+(ev.button+1)] = true;
  inputPress(ev);
}, true);
document.addEventListener('mouseup',function(ev){
  if(!extraBtn(ev)) return;
  ev.preventDefault();
  K['Mouse'+(ev.button+1)] = false;
  if(!bindHeld('fireSec')) SEC_HOLD.key = false;
}, true);
document.addEventListener('auxclick',function(ev){ if(extraBtn(ev)) ev.preventDefault(); }, true);
window.addEventListener('blur',function(){ for(const k in K) K[k]=false; SEC_HOLD.key=false; });


let lastErr='';

// ── FIXED TIME STEP ───────────────────────────────────────────
// update() counts in whole frames. Without a cap the game runs on a
// 144 Hz display runs 2.4x faster than on 60 Hz, so the simulation is
// pinned to a fixed step rate, while drawing still happens as often
// as the display allows.
// Game speed. Every velocity, fire rate and beam timing in the game
// count in whole simulation steps, so TICK_HZ is the single dial for
// overall pace. 100 tested best.
// build_game.py can override this value with --hz.
const TICK_HZ = 100;
const TICK_MS = 1000/TICK_HZ;
const MAX_CATCHUP = 6;     // catch up at most 6 steps per frame
let _acc = 0, _prev = 0;

function stepUpdate(){
  try{update();}
  catch(e){if(e.message!==lastErr){console.error('Update error:',e);lastErr=e.message;}}
}

let _drawMs = 0;                     // v638: what the last picture took (surfaceTick)
(function loop(now){
  requestAnimationFrame(loop);
  try{ musicTick(); }catch(ex){}
  if(typeof now !== 'number') now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let _rawDt = 0, _st = 0;
  const _t0 = (typeof perfNow === 'function') ? perfNow() : 0;
  if(!_prev){ _prev = now; stepUpdate(); }
  else {
    let dt = now - _prev;
    _rawDt = dt;                     // v214: for the lag log (perfFrame)
    _prev = now;
    // After a tab switch or sleep, do not catch up for minutes
    if(dt > 250) dt = TICK_MS;
    _acc += dt;
    let steps = 0;
    while(_acc >= TICK_MS && steps < MAX_CATCHUP){
      stepUpdate();
      _acc -= TICK_MS;
      steps++;
    }
    if(steps >= MAX_CATCHUP) _acc = 0;
    _st = steps;
  }
  const _t1 = (typeof perfNow === 'function') ? perfNow() : 0;
  try{ surfaceTick(_drawMs, now); }catch(e){}
  const _t2 = (typeof perfNow === 'function') ? perfNow() : 0;
  try{draw();}catch(e){if(e.message!==lastErr){console.error('Draw error:',e);lastErr=e.message;}}
  if(typeof perfNow === 'function') _drawMs = perfNow() - _t2;
  try{ if(typeof perfFrame === 'function') perfFrame(_rawDt, _t1 - _t0, perfNow() - _t1, _st); }catch(e){}
  try{drawCallMenu();}catch(e){}
  try{drawShipMenu();}catch(e){}
  try{drawRearmMenu();}catch(e){}
  try{ if(typeof m3dEndFrame === 'function') m3dEndFrame(); }catch(e){}
  try{drawResumeHint();}catch(e){}
  try{drawCtxNotice();}catch(e){}
})();

// ── PRACTICE LOG ─────────────────────────────────────────────
// One record per wave of the run: points won and lost, objectives, deaths
// and what caused them, tickets in and out, damage by source,
// kills, losses, weapons and a timeline. Recorded in every run, shown only
// in practice mode - at the end of each wave as a card, and as a table in
// the settings, from where it can be copied or saved for balancing.
let PLOG = [], PL = null;
let plogOpen = false, plogSel = -1, plogTop = 0, plogMsg = '', plogMsgT = 0;
const PLOG_ROWS = 10;
const PLOG_STAT_KEYS = ['shots','hits','killFighter','killBomber','killCruiser','killCorvette',
  'killDestroyer','killBoss','killSentry','killFreighter','killContainer','killAsteroid',
  'subsKilled','bombsShot','scans','escortsCalled'];

function plogTime(steps){
  const s = Math.floor((steps||0)/TICK_HZ);
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function plogName(e){
  if(!e) return '';
  if(e===player) return 'you';
  return String(e.label || (typeof shipName==='function' ? shipName(e.img, e.type||'') : e.type) || '').toUpperCase();
}
function plogEvent(txt, tone){
  if(!PL) return;
  PL.events.push({t:PL.t, txt:txt, tone:tone||'info'});
}
function plogSync(){
  if(!PL) return;
  PL._score = score;
  PL._tickets = Object.assign({}, tickets);
  PL._hp = player.hp; PL._sh = player.sh;
}
// A new wave: the previous one is closed first.
function plogStart(){
  plogEnd();
  const def = (!FS1_MODE && !TEST_MODE && SCRIPT_WAVES[wave]) ? SCRIPT_WAVES[wave] : null;
  PL = {wave:wave, name:def ? def.name : (waveTitle || 'random wave'), scripted:!!def,
        fac:currentFaction, ship:player.ship, t:0, tEnd:null,
        gain:0, loss:0, cards:[], deaths:[], tGot:{}, tUsed:{},
        hull:0, shield:0, dmgBy:{}, stats0:Object.assign({}, STATS), stats:{},
        secFired:0, rearms:0, bolts:0, hits:0, allyLost:0, capLost:[], saved:0, lost:0, escaped:0,
        calls:[], refined:[],
        events:[], src:null, who:''};
  PL._card = objCard;
  plogSync();
}
function plogEnd(){
  if(!PL) return;
  plogFinish(PL);
  PLOG.push(PL);
  PL = null;
}
// The numbers that are read off the game at the end rather than counted.
function plogFinish(r){
  for(const k of PLOG_STAT_KEYS) r.stats[k] = (STATS[k]||0) - (r.stats0[k]||0);
  r.saved = protSaved; r.lost = protLost;
  r.escaped = (escGone||0) + (fleeEscaped||0);
}
// Where the next damage to the player comes from.
function plogSrc(src, who){
  if(!PL) return;
  PL.src = src; PL.who = who ? plogName(who) : '';
}
function plogLoss(why, who){
  if(!PL) return;
  PL._lossWhy = why + (who ? ' - '+plogName(who) : '');
}
function plogKill(e){
  if(!PL || !e) return;
  if(e.type==='cruiser'||e.type==='corvette'||e.type==='destroyer'||e.type==='boss'||e.type==='station')
    plogEvent(plogName(e)+' destroyed (+'+Math.round(e.ptsGot||0)+')', 'good');
}
function plogAllyLost(a){
  if(!PL || !a) return;
  PL.allyLost++;
  if(!a.small){ PL.capLost.push(plogName(a)); plogEvent(plogName(a)+' lost', 'bad'); }
}
// A support call, with what it cost.
function plogCall(a, cost){
  if(!PL || !a) return;
  PL.calls.push(plogName(a));
  plogEvent('called '+plogName(a)+' (-'+cost+' points)', 'info');
  // what the call cost is not points lost in the fight
  PL._score = score;
}
// Tickets turned into a bigger one: neither used nor earned.
function plogRefine(kind, n, up){
  if(!PL) return;
  PL.refined.push(n+' '+kind+' -> 1 '+up);
  plogEvent('refined '+n+' '+kind+' -> 1 '+up, 'info');
  PL._tickets = Object.assign({}, tickets);
}
// v202: one hit per bolt at most, and a bolt that hits in the step it was
// fired is counted as fired too - the rate went over 100 % (M53, M78).
function plogHit(b){
  if(!PL || !b || b.ally || b.sec || b.shard || b._ph) return;
  b._ph = 1;
  if(!b._pl){ b._pl = 1; PL.bolts++; }
  PL.hits++;
}
function plogSec(){ if(PL) PL.secFired++; }
function plogRearm(){ if(PL){ PL.rearms++; plogEvent('rearmed', 'info'); } }
function plogDeath(){
  if(!PL) return;
  const dh = PL._hp - Math.max(0, player.hp);
  if(dh>0){ PL.hull += dh; const k = PL.src || 'other'; PL.dmgBy[k] = (PL.dmgBy[k]||0) + dh; }
  const cause = (PL.src || 'unknown') + (PL.who ? ' - '+PL.who : '');
  PL.deaths.push({t:PL.t, cause:cause});
  plogEvent('died: '+cause, 'bad');
  PL.src = null; PL.who = '';
}
// Every step while a wave is played: what changed since the last one.
function plogTick(){
  if(!PL || GS!=='playing') return;
  PL.t++;
  // What was flown, and for how long: hull, primary / secondary.
  // curPri()/curSec(): the fitted weapon, also while none was chosen yet.
  const fk = player.ship+' '+curPri().key+' / '+curSec().key;
  PL.fits = PL.fits || {};
  PL.fits[fk] = (PL.fits[fk]||0) + 1;
  // Bolts the player fired since the last step; secondaries and shards
  // are counted on their own.
  for(const b of pBullets) if(!b.ally && !b._pl){ b._pl = 1; if(!b.sec && !b.shard) PL.bolts++; }
  if(waveOver && PL.tEnd==null){ PL.tEnd = PL.t; plogEvent('wave clear', 'info'); }
  const ds = score - PL._score;
  if(ds>0) PL.gain += ds;
  else if(ds<0){
    PL.loss -= ds;
    plogEvent((PL._lossWhy || 'points lost')+' ('+ds+')', 'bad');
  }
  PL._lossWhy = '';
  for(const k of TICKET_ORDER){
    const d = (tickets[k]||0) - (PL._tickets[k]||0);
    if(d>0){ PL.tGot[k] = (PL.tGot[k]||0) + d; plogEvent('+'+d+' '+k+' ticket', 'good'); }
    else if(d<0){ PL.tUsed[k] = (PL.tUsed[k]||0) - d; plogEvent(d+' '+k+' ticket', 'info'); }
  }
  const dh = PL._hp - player.hp, dsh = PL._sh - player.sh;
  if(dh>0){ PL.hull += dh; const k = PL.src || 'other'; PL.dmgBy[k] = (PL.dmgBy[k]||0) + dh; }
  if(dsh>0) PL.shield += dsh;
  if(objCard && objCard !== PL._card){
    PL.cards.push({t:PL.t, head:objCard.head, txt:objCard.txt, tone:objCard.tone});
    plogEvent(objCard.head+': '+objCard.txt, objCard.tone==='fail' ? 'bad' : (objCard.tone==='done' ? 'good' : 'info'));
  }
  PL._card = objCard;
  PL.src = null; PL.who = '';
  plogSync();
}
function plogRows(){
  const rows = PLOG.slice();
  if(PL){ const c = Object.assign({}, PL, {stats:{}}); plogFinish(c); c.running = true; rows.push(c); }
  return rows;
}
function plogSum(o){ let n = 0; for(const k in o) n += o[k]; return n; }
function plogObj(r){
  let ok = 0, bad = 0;
  for(const c of r.cards){ if(c.tone==='done') ok++; else if(c.tone==='fail') bad++; }
  return {ok:ok, bad:bad};
}
function plogKills(r){
  const s = r.stats;
  return {small:(s.killFighter||0)+(s.killBomber||0),
          cap:(s.killCruiser||0)+(s.killCorvette||0)+(s.killDestroyer||0)+(s.killBoss||0)};
}

// The whole log as plain text, for copying out of the game.
function plogText(){
  const L = [];
  L.push('FS3 '+GAME_VERSION+' - practice log - '+new Date().toISOString().replace('T',' ').substr(0,16));
  L.push('run score '+score+', ship '+player.ship);
  for(const r of plogRows()){
    const o = plogObj(r), k = plogKills(r), s = r.stats;
    L.push('');
    L.push('WAVE '+r.wave+' - '+r.name+(r.scripted?'':' (random)')+' - '+r.fac+' - ship '+r.ship+
           (r.running ? ' - still running' : ''));
    L.push('  time '+plogTime(r.tEnd!=null ? r.tEnd : r.t)+(r.tEnd!=null && r.t>r.tEnd ? ' (+'+plogTime(r.t-r.tEnd)+' until the jump)' : ''));
    if(r.fits){
      const ft = Object.values(r.fits).reduce((a,b)=>a+b, 0) || 1;
      L.push('  flown: '+Object.entries(r.fits).sort((a,b)=>b[1]-a[1])
             .map(([k,v])=>k+' ('+Math.round(v*100/ft)+' %)').join(', '));
    }
    L.push('  score +'+r.gain+' / -'+r.loss);
    L.push('  objectives: '+o.ok+' complete, '+o.bad+' failed'+
           (r.cards.length ? '  ['+r.cards.map(c=>c.head+': '+c.txt).join(' | ')+']' : ''));
    L.push('  deaths '+r.deaths.length+(r.deaths.length ? '  ['+r.deaths.map(d=>plogTime(d.t)+' '+d.cause).join(' | ')+']' : ''));
    L.push('  support calls: '+(r.calls.length ? r.calls.join(', ') : '-'));
    L.push('  damage taken: hull '+Math.round(r.hull)+', shield '+Math.round(r.shield)+
           '  by source '+Object.keys(r.dmgBy).map(x=>x+' '+Math.round(r.dmgBy[x])).join(', '));
    L.push('  kills: fighters/bombers '+k.small+', capital ships '+k.cap+
           ' (cruiser '+(s.killCruiser||0)+', corvette '+(s.killCorvette||0)+', destroyer '+(s.killDestroyer||0)+
           '), sentries '+(s.killSentry||0)+', freighters '+(s.killFreighter||0)+', subsystems '+(s.subsKilled||0)+
           ', bombs shot down '+(s.bombsShot||0));
    L.push('  losses: allies '+r.allyLost+(r.capLost.length ? ' ['+r.capLost.join(', ')+']' : '')+
           ', protected lost '+r.lost+', protected through '+r.saved+', enemies escaped '+r.escaped);
    L.push('  weapons: bolts '+r.bolts+', hits '+r.hits+
           (r.bolts ? ' ('+Math.round(100*r.hits/r.bolts)+' %)' : '')+
           ', secondaries '+r.secFired+', rearms '+r.rearms+', support calls '+(s.escortsCalled||0));
    if(typeof perfLines === 'function') for(const pl of perfLines(r)) L.push(pl);   // v214
    L.push('  timeline:');
    for(const ev of r.events) L.push('    '+plogTime(ev.t)+'  '+ev.txt);
  }
  return L.join('\n');
}
function plogCopy(){
  const t = plogText();
  let ok = false;
  try{
    if(navigator.clipboard && window.isSecureContext){ navigator.clipboard.writeText(t); ok = true; }
    else {
      const ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }catch(e){ ok = false; }
  plogMsg = ok ? 'COPIED - PASTE IT INTO THE CHAT' : 'COPY NOT ALLOWED HERE - USE SAVE FILE';
  plogMsgT = 240;
}
function plogSave(){
  try{
    const blob = new Blob([plogText()], {type:'text/plain'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fs3_practice_log_'+GAME_VERSION+'_'+new Date().toISOString().substr(0,16).replace(/[:T]/g,'-')+'.txt';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
    plogMsg = 'SAVED';
  }catch(e){ plogMsg = 'SAVE FAILED'; }
  plogMsgT = 240;
}

// The card at the end of each wave, practice mode only.
function drawPlogCard(){
  if(!practiceMode || !PL || PL.tEnd==null || GS!=='playing') return;
  const r = Object.assign({}, PL, {stats:{}}); plogFinish(r);
  const o = plogObj(r), k = plogKills(r);
  const cw = 420, ch = 104, cx = ((W-cw)/2)|0, cy = H - ch - 14;
  ctx.save();
  thPlate(cx, cy, cw, ch, thRGBA('panelBack', 0.86), 8);
  thGlowPath(cx, cy, cw, ch, 8, 0.6);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = TH('accentWarm'); ctx.font = thLabel(11);
  ctx.fillText(thFit('WAVE '+r.wave+'  '+String(r.name).toUpperCase()+'  '+plogTime(r.tEnd), cw-24), cx+12, cy+9);
  ctx.font = thValue(11, false); ctx.fillStyle = TH('textBright');
  const col1 = cx+12, col2 = cx+cw/2+6;
  const line = function(x, y, a, b){ ctx.fillStyle = TH('text'); ctx.fillText(a, x, y);
    ctx.fillStyle = TH('textBright'); ctx.fillText(b, x+92, y); };
  line(col1, cy+30, 'SCORE', '+'+r.gain+'  / -'+r.loss);
  line(col1, cy+47, 'OBJECTIVES', o.ok+' done, '+o.bad+' failed');
  line(col1, cy+64, 'DEATHS', String(r.deaths.length));
  line(col1, cy+81, 'HULL LOST', String(Math.round(r.hull)));
  line(col2, cy+30, 'CALLS', String(r.calls.length));
  line(col2, cy+47, 'KILLS', k.small+' small, '+k.cap+' capital');
  line(col2, cy+64, 'LOSSES', r.allyLost+' allies, '+r.lost+' protected');
  ctx.restore();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
}

// The table, opened from the settings.
function drawPlog(){
  window._plogRects = [];
  const rows = plogRows();
  if(plogSel < 0 || plogSel >= rows.length) plogSel = rows.length-1;
  const px = 14, py = 14, pw = W-28, ph = H-28;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,8,0.55)'; ctx.fillRect(0, 0, W, H);
  thPlate(px, py, pw, ph, thRGBA('panelBack', 0.96), 10);
  thGlowPath(px, py, pw, ph, 10, 0.7);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = TH('accentWarm'); ctx.font = thLabel(13);
  ctx.fillText('PRACTICE LOG', px+14, py+10);
  ctx.fillStyle = TH('textDim'); ctx.font = thValue(10, false);
  ctx.fillText(rows.length+' waves this run  -  tap a row for its details', px+140, py+13);
  // Columns.
  const C = [['WAVE',0],['MISSION',38],['TIME',210],['+SCORE',254],['-SCORE',314],['OBJ',370],
             ['DEATHS',420],['CALLS',472],['KILLS',540],['HULL',600],['ESC',650],['LOST',700]];
  const tx = px+14, ty = py+34;
  ctx.fillStyle = TH('text'); ctx.font = thLabel(9);
  for(const c of C) ctx.fillText(c[0], tx+c[1], ty);
  if(plogTop > Math.max(0, rows.length-PLOG_ROWS)) plogTop = Math.max(0, rows.length-PLOG_ROWS);
  ctx.font = thValue(10, false);
  for(let i=0; i<PLOG_ROWS; i++){
    const n = plogTop + i; if(n >= rows.length) break;
    const r = rows[n], o = plogObj(r), k = plogKills(r);
    const y = ty + 16 + i*17;
    if(n===plogSel){ ctx.fillStyle = 'rgba(255,160,70,0.16)'; ctx.fillRect(tx-6, y-2, pw-16, 16); }
    const cells = [String(r.wave), thFit(String(r.name), 166)+(r.running?' *':''), plogTime(r.tEnd!=null?r.tEnd:r.t),
                   '+'+r.gain, '-'+r.loss, o.ok+' / '+o.bad, String(r.deaths.length),
                   String(r.calls.length), k.small+' / '+k.cap,
                   String(Math.round(r.hull)), String(r.escaped), String(r.allyLost+r.lost)];
    for(let c=0; c<C.length; c++){
      ctx.fillStyle = (c===5 && o.bad) || (c===6 && r.deaths.length) ? '#ff8866' : TH('textBright');
      ctx.fillText(cells[c], tx+C[c][1], y);
    }
    window._plogRects.push({x:tx-6, y:y-2, w:pw-16, h:16, act:'row', n:n});
  }
  // Scrolling, when there are more waves than rows.
  if(rows.length > PLOG_ROWS){
    const ax = px+pw-40, ayU = ty+14, ayD = ty+14+PLOG_ROWS*17-18;
    const canUp = plogTop > 0, canDn = plogTop < rows.length-PLOG_ROWS;
    const stU = btnState(canUp, false, hovering(ax, ayU, 26, 18));
    const stD = btnState(canDn, false, hovering(ax, ayD, 26, 18));
    thButton(ax, ayU, 26, 18, stU); thButton(ax, ayD, 26, 18, stD);
    ctx.textAlign = 'center';
    ctx.fillStyle = btnText(stU); ctx.fillText('^', ax+13, ty+17);
    ctx.fillStyle = btnText(stD); ctx.fillText('v', ax+13, ty+14+PLOG_ROWS*17-15);
    ctx.textAlign = 'left';
    if(canUp) window._plogRects.push({x:ax, y:ayU, w:26, h:18, act:'up'});
    if(canDn) window._plogRects.push({x:ax, y:ayD, w:26, h:18, act:'down'});
  }
  // The selected wave in detail: numbers on the left, timeline on the right.
  const dy = ty + 22 + PLOG_ROWS*17;
  ctx.fillStyle = 'rgba(255,160,70,0.45)'; ctx.fillRect(px+10, dy-4, pw-20, 1);
  const r = rows[plogSel];
  if(r){
    const s = r.stats, k = plogKills(r);
    const lines = [
      'WAVE '+r.wave+'  '+String(r.name).toUpperCase()+(r.running?'  (running)':''),
      'damage: hull '+Math.round(r.hull)+', shield '+Math.round(r.shield),
      '  '+(Object.keys(r.dmgBy).map(x=>x+' '+Math.round(r.dmgBy[x])).join(', ') || 'none'),
      'deaths: '+(r.deaths.map(d=>plogTime(d.t)+' '+d.cause).join(', ') || 'none'),
      'kills: '+k.small+' small, cruiser '+(s.killCruiser||0)+', corvette '+(s.killCorvette||0)+
        ', destroyer '+(s.killDestroyer||0)+', sentry '+(s.killSentry||0),
      'subsystems '+(s.subsKilled||0)+', bombs shot down '+(s.bombsShot||0)+', escaped '+r.escaped,
      'bolts '+r.bolts+', hits '+r.hits+(r.bolts?' ('+Math.round(100*r.hits/r.bolts)+' %)':'')+
        ', secondaries '+r.secFired+', rearms '+r.rearms,
      'calls '+(r.calls.join(', ')||'-'),
      'allies lost '+r.allyLost+', protected lost '+r.lost+' / through '+r.saved
    ];
    ctx.font = thValue(10, false);
    for(let i=0;i<lines.length;i++){
      ctx.fillStyle = i===0 ? TH('accentWarm') : TH('textBright');
      ctx.fillText(thFit(lines[i], 380), px+16, dy+4+i*15);
    }
    const ev = r.events.slice(-9);
    ctx.fillStyle = TH('text'); ctx.font = thLabel(9);
    ctx.fillText('TIMELINE (LAST '+ev.length+' OF '+r.events.length+')', px+410, dy+4);
    ctx.font = thValue(10, false);
    for(let i=0;i<ev.length;i++){
      ctx.fillStyle = ev[i].tone==='bad' ? '#ff8866' : (ev[i].tone==='good' ? '#7fe0a0' : TH('textBright'));
      ctx.fillText(thFit(plogTime(ev[i].t)+'  '+ev[i].txt, 340), px+410, dy+19+i*14);
    }
  }
  // Buttons.
  const by = py+ph-34, bw = 130;
  const btns = [['COPY AS TEXT','copy'],['SAVE FILE','save'],['CLOSE','close']];
  for(let i=0;i<btns.length;i++){
    const bx = px+14+i*(bw+10);
    const st = btnState(true, false, hovering(bx, by, bw, 24));
    thButton(bx, by, bw, 24, st);
    ctx.fillStyle = btnText(st); ctx.font = thLabel(11); ctx.textAlign = 'center';
    ctx.fillText(btns[i][0], bx+bw/2, by+6);
    ctx.textAlign = 'left';
    window._plogRects.push({x:bx, y:by, w:bw, h:24, act:btns[i][1]});
  }
  if(plogMsgT > 0){
    plogMsgT--;
    ctx.fillStyle = TH('accentWarm'); ctx.font = thLabel(10);
    ctx.fillText(plogMsg, px+14+3*(bw+10)+6, by+7);
  }
  ctx.restore();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
}
const PLOG_STEP = 3;      // rows moved per tap on an arrow
function plogClick(mx, my){
  const rs = window._plogRects || [];
  // Latest first: the scroll arrows are drawn over the rows and have to
  // win the tap, otherwise it opened the row underneath.
  for(let q=rs.length-1; q>=0; q--){
    const r = rs[q];
    if(mx>=r.x && mx<=r.x+r.w && my>=r.y && my<=r.y+r.h){
      if(r.act==='row') plogSel = r.n;
      else if(r.act==='up') plogTop = Math.max(0, plogTop-PLOG_STEP);
      else if(r.act==='down') plogTop = plogTop+PLOG_STEP;
      else if(r.act==='copy') plogCopy();
      else if(r.act==='save') plogSave();
      else if(r.act==='close') plogOpen = false;
      return true;
    }
  }
  return true;          // a tap on the panel does not close the settings
}

// The vortex of one ship. Drawn just before that ship, not in a pass
// before all of them: a small ship's vortex in front of a large one
// was hidden behind the large hull and the small one seemed to vanish
// into nothing (Silvio, the Elysium at the Iceni in M70).
function drawVortexOf(e){
  if(!(WARP_IMG&&WARP_IMG.complete&&WARP_IMG.naturalWidth>0)) return;
  drawOwnVortex(e);
  // Her arrival portal (FreeSpace style), still open or closing.
  try{ drawFsPortals(function(p){ return p.e===e; }); }catch(ep){ ctx.restore(); ctx.globalAlpha=1; }
}
// F68 (v258): the depth of a ship jumping out, kept for the last frames of
// her jump when her model may no longer be drawn.
function warpOutZ(e){
  const z = (typeof f3dMidZ === 'function') ? f3dMidZ(e) : 0;
  if(z) e._wz = z;
  return e._wz || 0;
}
function drawOwnVortex(e){
  if(e.warp>0 || e.warpOut>0){
    // FreeSpace style: the vortex stands across the flight path.
    const fg = fsWarp(e);
    // v202: docked to a larger ship in the same jump - her vortex only
    if(fg && fg.mem) return;
    if(fg){
      try{
        let WSf = 120; const fImg = IMGS[e.img];
        if(fImg) WSf = Math.max(100, fImg.height*e.sc*1.9, fImg.width*e.sc*0.62);
        // big enough for what is docked to her (v202)
        if(e._fsG && e._fsG.across && e._wMem) WSf = Math.max(WSf, e._fsG.across*2*1.6);
        // Coming in: the vortex is drawn by drawFsPortals() after this.
        if(!fg.out){ fsPortalOpen(e, fg, WSf); return; }
        // The vortex is ONE opening, and its mouth faces the ship: it spits
        // her out coming in, and swallows her going out. Coming in it stands
        // behind her and the mouth looks the way she flies; going out it
        // stands ahead of her, so the mouth has to look BACK at her, against
        // her nose. Both were drawn along her nose, which left the one she
        // leaves through 180 degrees round (Silvio, v216). fsWarpClip() has
        // known the difference all along: `const sg = g.out ? -1 : 1`.
        // A plain oval would not show it - the warp model does (v208, f3dWarp).
        const mx = -fg.fx, my = -fg.fy;      // going out: the mouth looks back at her
        // v208: the warp model in 3D, the old picture without 3D
        if(WARP_STYLE==='oval' && typeof f3dWarp === 'function' &&
           f3dWarp(fg.px, fg.py, mx, my, WSf, fg.wS, fg.wA, warpSeed(e), warpTurquoise(e), warpOutZ(e))) return;
        ctx.save();
        ctx.globalAlpha = fg.wA;
        ctx.translate(fg.px|0, fg.py|0);
        if(WARP_STYLE==='oval'){ ctx.rotate(Math.atan2(my, mx)); ctx.scale(WARP_OVAL*fg.wS, fg.wS); }
        else ctx.scale(fg.wS, fg.wS);
        drawWarpFrame(warpSeed(e), WSf, warpTurquoise(e));
        ctx.restore(); ctx.globalAlpha = 1;
      }catch(ef){ ctx.restore(); ctx.globalAlpha = 1; }
      return;
    }
    try{
      // The same duration that drives the ship's visibility.
      var mW=e.warpMax||100;
      var elapsed=e.warpOut>0 ? (mW-e.warpOut) : (mW-e.warp);
      var p1=mW*0.40,p2=mW*0.60;   // opening / open / closing
      var wS,wA;
      if(elapsed<p1){
        var t1=elapsed/p1; wS=0.05+0.95*t1; wA=t1;
      } else if(elapsed<p2){
        wS=1.0; wA=1.0;
      } else {
        var t3=(elapsed-p2)/(mW-p2); wS=1.0-t3; wA=Math.max(0,1.0-t3);
      }
      const wx2=(e.warpX||MW-20)|0,wy2=(e.warpY||e.y)|0;
      ctx.save();
      ctx.globalAlpha=wA;
      ctx.translate(wx2,wy2);
      ctx.scale(wS,wS);
      // The vortex has to match the ship coming through it.
      // These used to be fixed per class, matching the old,
      // kleineren Sprites gehoerten.
      var WS=120;
      var wImg=IMGS[e.img];
      if(wImg) WS=Math.max(100, wImg.height*e.sc*1.9, wImg.width*e.sc*0.62);
      var wF=Math.floor(elapsed/mW*WARP_FRAMES);
      if(wF<0) wF=0; if(wF>WARP_FRAMES-1) wF=WARP_FRAMES-1;
      drawWarpFrame(warpSeed(e), WS, warpTurquoise(e));
      ctx.restore();
      ctx.globalAlpha=1;
    }catch(ew){ctx.restore();ctx.globalAlpha=1;}
  }
}
