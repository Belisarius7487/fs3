// ── ASTEROIDEN ────────────────────────────────────────────────
// Vorher war jeder Brocken dasselbe fest verdrahtete Elfeck in einem
// flachen Braun, nur anders gedreht und skaliert. Jetzt werden beim Laden
// ein Dutzend Varianten in Offscreen-Canvases gebacken, mit ausgewuerfelter
// Silhouette, Kratern und Koernung. Jeder Brocken zieht eine davon und
// dreht sie, das ist ein drawImage. Das Licht kommt getrennt darueber und
// dreht nicht mit.
const AST_VARIANTS = 12;
const AST_BAKE_PX = 96;
const AST_RIM = 0.42;
const AST_TEX = [];

function buildAsteroids(){
  const S = AST_BAKE_PX, cx = S/2, cy = S/2, R = S*0.46;
  for(let v=0; v<AST_VARIANTS; v++){
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');
    const n = 9+((Math.random()*5)|0);
    const pts = [];
    for(let i=0;i<n;i++){
      const a = i/n*Math.PI*2 + (Math.random()-0.5)*0.18;
      const r = R*(0.62+Math.random()*0.38);
      pts.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]);
    }
    const path = function(gg){
      gg.beginPath();
      gg.moveTo(pts[0][0], pts[0][1]);
      for(let i=1;i<n;i++) gg.lineTo(pts[i][0], pts[i][1]);
      gg.closePath();
    };
    path(g);
    g.fillStyle = '#6b5a46';
    g.fill();
    g.save();
    path(g); g.clip();
    // Grossflaechige Tonwertunterschiede zuerst. Ohne die bleibt der
    // Brocken auch mit Kratern eine einfarbige Flaeche.
    for(let bl=0; bl<5; bl++){
      const a = Math.random()*Math.PI*2, dd = R*Math.sqrt(Math.random())*0.9;
      const br = R*(0.30+Math.random()*0.45);
      const bx = cx+Math.cos(a)*dd, by = cy+Math.sin(a)*dd;
      const gr = g.createRadialGradient(bx,by,0,bx,by,br);
      const up = Math.random()<0.5;
      gr.addColorStop(0, up ? 'rgba(140,122,96,0.30)' : 'rgba(52,42,31,0.30)');
      gr.addColorStop(1, up ? 'rgba(140,122,96,0)'    : 'rgba(52,42,31,0)');
      g.fillStyle = gr;
      g.fillRect(bx-br, by-br, br*2, br*2);
    }
    // Krater: dunkle Mulde mit hellerem Wall auf einer Seite.
    const nc = 3+((Math.random()*4)|0);
    for(let k=0;k<nc;k++){
      // sqrt, sonst haeufen sich die Krater in der Mitte: gleichmaessig
      // ueber den Radius ist nicht gleichmaessig ueber die Flaeche.
      const a = Math.random()*Math.PI*2, dd = R*Math.sqrt(Math.random())*0.72;
      const kx = cx+Math.cos(a)*dd, ky = cy+Math.sin(a)*dd;
      const kr = R*(0.10+Math.random()*0.17);
      g.fillStyle = 'rgba(56,45,33,0.72)';
      g.beginPath();
      g.ellipse(kx, ky, kr, kr*(0.68+Math.random()*0.32), Math.random()*Math.PI, 0, Math.PI*2);
      g.fill();
      g.strokeStyle = 'rgba(154,136,110,0.48)';
      g.lineWidth = Math.max(1, kr*0.16);
      g.beginPath(); g.arc(kx, ky, kr, -2.5, -0.5); g.stroke();
    }
    // Koernung. Ohne die bleibt auch ein Krater nur ein Fleck.
    for(let sp=0; sp<150; sp++){
      const a = Math.random()*Math.PI*2, dd = R*Math.sqrt(Math.random());
      g.fillStyle = (Math.random()<0.45) ? 'rgba(172,154,124,0.32)'
                                         : 'rgba(44,35,26,0.38)';
      const ss = 0.6+Math.random()*1.7;
      g.fillRect(cx+Math.cos(a)*dd, cy+Math.sin(a)*dd, ss, ss);
    }
    g.restore();
    g.strokeStyle = '#3a2e22';
    g.lineWidth = 1.4;
    path(g); g.stroke();
    AST_TEX.push({c:c, pts:pts, R:R, S:S});
  }
}
buildAsteroids();

// Randlicht in Bildschirmkoordinaten. Auf die gedrehte Silhouette
// beschnitten, damit der Bogen bei den Einbuchtungen nicht danebenliegt,
// aber selbst nicht mitgedreht - der Brocken taumelt, das Licht steht.
// F104 (v303): the clipped light cost the browser's graphics side about
// 73 us a rock and frame (measured; the clip to the outline is most of it).
// It is now baked once per rock shape and light direction - AST_LQ steps
// round the circle - and drawn as two pictures turned with the rock.
// F104 (v308): the 1152 small canvases (12 shapes x 48 directions x 2) are
// one sheet per shape now. Every one of them was a texture of its own for
// the graphics card - handed over one by one, 0.6 ms each on Silvio's PC
// (lag logs of v307: 0.7 s for all of them). A sheet is handed over once.
// The cells are the single canvases of before, copied side by side.
const AST_LQ = 48, AST_LPX = 64;
const AST_LCOLS = 8, AST_LCELL = AST_LPX + 2;     // a transparent pixel round every cell
const AST_LROWS = Math.ceil(AST_LQ/AST_LCOLS);
// one light picture of shape t from direction q, its top left at g's origin:
// kind 0 the shadow on the far side, kind 1 the rim towards the light
function rockLightPaint(g, t, q, kind){
  const b = AST_LPX/t.S, la = q/AST_LQ*Math.PI*2, c = t.S/2*b, R = t.R*b;
  g.save();
  g.beginPath(); g.moveTo(t.pts[0][0]*b, t.pts[0][1]*b);
  for(let i=1;i<t.pts.length;i++) g.lineTo(t.pts[i][0]*b, t.pts[i][1]*b);
  g.closePath(); g.clip();
  if(kind === 0){ g.strokeStyle = 'rgba(16,13,10,0.50)'; g.lineWidth = R*0.34;
                  g.beginPath(); g.arc(c, c, R*0.88, la-1.05, la+1.05); g.stroke(); }
  else          { g.strokeStyle = 'rgba(212,196,164,'+AST_RIM+')'; g.lineWidth = R*0.20;
                  g.beginPath(); g.arc(c, c, R*0.86, la+Math.PI-1.0, la+Math.PI+1.0); g.stroke(); }
  g.restore();
}
// where a picture lies on the sheet: the shadows in the upper half, the rims below
function rockLightCellX(q){ return (q % AST_LCOLS)*AST_LCELL + 1; }
function rockLightCellY(q, kind){ return (((q/AST_LCOLS)|0) + (kind ? AST_LROWS : 0))*AST_LCELL + 1; }
function rockLightSheet(t){
  if(t.sheet !== undefined) return t.sheet;
  let cv = null;
  try{
    if(typeof document !== 'undefined'){
      cv = document.createElement('canvas');
      cv.width = AST_LCOLS*AST_LCELL; cv.height = 2*AST_LROWS*AST_LCELL;
      // willReadFrequently: kept in main memory like the small canvases were
      const g = cv.getContext('2d', {willReadFrequently: true});
      // Each picture is painted on a canvas of its own size, as before, and
      // copied to its cell. Painted straight onto the sheet the same arc
      // comes out up to 4/255 different at an edge pixel, depending on the
      // cell (the painter snaps to 1/64 pixel) - copied it is the same bit
      // for bit.
      const one = document.createElement('canvas'); one.width = AST_LPX; one.height = AST_LPX;
      const og = one.getContext('2d');
      for(let q = 0; q < AST_LQ; q++) for(let kind = 0; kind < 2; kind++){
        og.clearRect(0, 0, AST_LPX, AST_LPX);
        rockLightPaint(og, t, q, kind);
        g.drawImage(one, rockLightCellX(q), rockLightCellY(q, kind));
      }
    }
  }catch(er){ cv = null; }
  t.sheet = cv;
  return cv;
}
// {s: the sheet, x, yd, ym: the two cells} or null (then drawn the old way)
function rockLightBake(t, q){
  if(!t.light) t.light = [];
  if(t.light[q] !== undefined) return t.light[q];
  const S = rockLightSheet(t);
  const L = S ? {s: S, x: rockLightCellX(q), yd: rockLightCellY(q, 0), ym: rockLightCellY(q, 1)} : null;
  t.light[q] = L;
  return L;
}
function drawRockLight(e, r){
  const t = AST_TEX[e.tex||0];
  if(!t) return;
  const la = lightAngleAt(e.x, e.y);
  // the rim's floor of 1.4 only bites on the smallest rocks: drawn as before
  if(r*0.20 >= 1.4){
    let q = Math.round((la - e.rot)/(Math.PI*2)*AST_LQ) % AST_LQ;
    if(q < 0) q += AST_LQ;
    const L = rockLightBake(t, q);
    if(L){
      const d = r/t.R*t.S;
      ctx.save();
      ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.drawImage(cardPic(L.s), L.x, L.yd, AST_LPX, AST_LPX, -d/2, -d/2, d, d);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(cardPic(L.s), L.x, L.ym, AST_LPX, AST_LPX, -d/2, -d/2, d, d);
      ctx.restore();
      return;
    }
  }
  const k = r/t.R;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rot);
  ctx.beginPath();
  ctx.moveTo((t.pts[0][0]-t.S/2)*k, (t.pts[0][1]-t.S/2)*k);
  for(let i=1;i<t.pts.length;i++) ctx.lineTo((t.pts[i][0]-t.S/2)*k, (t.pts[i][1]-t.S/2)*k);
  ctx.closePath();
  ctx.clip();
  ctx.rotate(-e.rot);
  ctx.translate(-e.x, -e.y);
  // Dunkler Terminator auf der Schattenseite.
  ctx.strokeStyle = 'rgba(16,13,10,0.50)';
  ctx.lineWidth = r*0.34;
  ctx.beginPath(); ctx.arc(e.x, e.y, r*0.88, la-1.05, la+1.05); ctx.stroke();
  // Heller Saum auf der Lichtseite.
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(212,196,164,'+AST_RIM+')';
  ctx.lineWidth = Math.max(1.4, r*0.20);
  ctx.beginPath(); ctx.arc(e.x, e.y, r*0.86, la+Math.PI-1.0, la+Math.PI+1.0); ctx.stroke();
  ctx.restore();
}

function debSpan(d){ return Math.max(d.sw, d.sh)*d.sc; }

// Wreckage and rammers hurt by a share of the hull they hit. Against a
// capital ship that share of thousands of points made every fighter shot
// down beside her a heavy blow: the defector Deimos of M35 lost more hull to
// the wrecks of her attackers than to their guns (v161 practice run), and
// enemy capital ships went down the same way. A capital ship now takes the
// share of IMPACT_CAP_HULL at most.
const IMPACT_CAP_HULL = 500;
function impactBase(t){
  if(!t) return 100;
  return ARMOR_BY_TYPE[t.type] ? Math.min(t.maxHp||100, IMPACT_CAP_HULL) : (t.maxHp||100);
}
function debRamDmg(d, maxHp){
  const t = Math.max(0, Math.min(1, (debSpan(d)-12)/48));
  return Math.max(1, Math.round((maxHp||100)*(DEB_PCT_MIN+(DEB_PCT_MAX-DEB_PCT_MIN)*t)));
}

// Rotation safe coarse box: a piece tumbles, so the long side is used on
// both axes. Same rule as everywhere else, the box may only be too big.
function debBox(d){
  const s = Math.max(d.sw, d.sh)*d.sc;
  return [d.x-s*0.5, d.y-s*0.5, s, s];
}

// Mask lookup restricted to one cut out. The parent mask is reused with
// the source rectangle folded into the mapping, so a piece keeps the
// exact silhouette it had while it was still part of the ship.
function onDebris(d, wx, wy){
  const img = IMGS[d.key];  if(!img) return true;
  const m = getMask(d.key); if(!m)   return true;
  const pw = d.sw*d.sc, ph = d.sh*d.sc;
  let ox = wx-d.x, oy = wy-d.y;
  if(d.ang){
    const ca=Math.cos(-d.ang), sa=Math.sin(-d.ang);
    const rx=ox*ca-oy*sa, ry=ox*sa+oy*ca; ox=rx; oy=ry;
  }
  const lx = ox/pw+0.5, ly = oy/ph+0.5;
  if(lx<0||lx>=1||ly<0||ly>=1) return false;
  // Outside the torn edge there is nothing to hit, whatever the parent
  // mask says: the clip path and the hit test have to agree.
  if(d.out && !inOutline(d.out, lx-0.5, ly-0.5)) return false;
  const mx = (((d.sx+lx*d.sw)/img.width)*m.w)|0;
  const my = (((d.sy+ly*d.sh)/img.height)*m.h)|0;
  if(mx<0||mx>=m.w||my<0||my>=m.h) return false;
  return m.bits[my*m.w+mx]===1;
}

function pushDebris(p){
  debris.push(p);
  if(debris.length>DEBRIS_MAX) debris.splice(0, debris.length-DEBRIS_MAX);
}

// A rectangular cut reads as a rectangle, which is the one thing a torn
// hull never looks like. Each piece therefore carries an irregular
// outline in its own normalised space, used both to clip the drawing and
// to answer collision, so what is seen and what is hit stay the same
// shape.
function tornOutline(){
  const n = 7+((Math.random()*4)|0);
  const pts = [];
  for(let i=0;i<n;i++){
    const a = (i/n)*Math.PI*2 + (Math.random()-0.5)*0.28;
    const r = 0.30+Math.random()*0.20;      // 0.30..0.50 of the cut box
    pts.push([Math.cos(a)*r, Math.sin(a)*r]);
  }
  return pts;
}

function inOutline(pts, nx, ny){
  let inside = false;
  for(let i=0, j=pts.length-1; i<pts.length; j=i++){
    const xi=pts[i][0], yi=pts[i][1], xj=pts[j][0], yj=pts[j][1];
    if(((yi>ny)!==(yj>ny)) && (nx < (xj-xi)*(ny-yi)/((yj-yi)||1e-9)+xi)) inside=!inside;
  }
  return inside;
}

const DEB_AMB_VX = -0.25;      // ambient drift once the blast has bled off
const DEB_DRAG   = 0.985;

// The biggest ships are the ones whose pieces looked wrong: a share of a
// 900 pixel hull is a slab. The cut is capped at a real on screen size
// instead, so a destroyer sheds many plates rather than a few doors.
const DEB_MAX_PX = 38;

// How much solid hull sits inside a candidate rectangle. A rectangle over
// a transparent corner of the sprite produced a piece that was nothing
// but a scorched outline around empty space, which is the bug this
// answers. Sampled rather than counted, because this runs on every death.
function cutCoverage(key, sx, sy, sw, sh){
  const m = getMask(key); if(!m) return 1;
  const img = IMGS[key];
  let hit=0;
  for(let i=0;i<64;i++){
    const fx=(sx+Math.random()*sw)/img.width, fy=(sy+Math.random()*sh)/img.height;
    const mx=(fx*m.w)|0, my=(fy*m.h)|0;
    if(mx>=0&&mx<m.w&&my>=0&&my<m.h&&m.bits[my*m.w+mx]===1) hit++;
  }
  return hit/64;
}

function cutPiece(key, sc, gen, wFrac, hFrac, hp){
  const img = IMGS[key]; if(!img) return null;
  let sw = Math.max(8, Math.round(img.width *wFrac));
  let sh = Math.max(8, Math.round(img.height*hFrac));
  // Cap the piece at a sensible size on screen, keeping its proportions.
  const span = Math.max(sw,sh)*sc;
  if(span > DEB_MAX_PX){
    const k = DEB_MAX_PX/span;
    sw = Math.max(8, Math.round(sw*k));
    sh = Math.max(8, Math.round(sh*k));
  }
  // Look for a cut that is mostly hull. Keep the best of a few tries
  // rather than insisting, so this always terminates.
  let bx=0, by=0, best=-1;
  for(let t=0;t<10;t++){
    const cx=Math.floor(Math.random()*Math.max(1,img.width -sw));
    const cy=Math.floor(Math.random()*Math.max(1,img.height-sh));
    const cov=cutCoverage(key,cx,cy,sw,sh);
    if(cov>best){ best=cov; bx=cx; by=cy; }
    if(cov>=0.62) break;
  }
  if(best < 0.30) return null;      // nothing solid here, no piece at all
  return {key:key, sc:sc, gen:gen, sw:sw, sh:sh, sx:bx, sy:by,
    hp:hp, maxHp:hp, ang:Math.random()*Math.PI*2,
    rotS:(Math.random()-0.5)*0.02, x:0, y:0, vx:0, vy:0,
    out:tornOutline(), heat:1, ember:0};
}

// Fed from triggerExpl, so every death path leaves a wreck without each
// call site having to remember to do it.
function spawnWreck(src, type, x, y){
  if(!src || !src.img || !IMGS[src.img]) return;
  const sc = src.sc || 0.3;
  let n = 2;
  if(type==='cruiser'||type==='corvette') n = 4;
  else if(type==='destroyer'||type==='boss') n = 6;
  for(let i=0;i<n;i++){
    const p = cutPiece(src.img, sc, 0, 0.18+Math.random()*0.17,
                       0.30+Math.random()*0.35, DEBRIS_HP);
    if(!p) continue;
    // Thrown by the blast, not released into a drift. Heavier pieces come
    // off slower, so a fighter scatters and a destroyer sheds slabs.
    const mass = Math.max(0, Math.min(1, (debSpan(p)-12)/48));
    const spd  = (2.4+Math.random()*3.0)*(1-0.5*mass);
    const a    = Math.random()*Math.PI*2;
    p.x = x+(Math.random()-0.5)*p.sw*sc;
    p.y = y+(Math.random()-0.5)*p.sh*sc;
    p.vx = Math.cos(a)*spd + DEB_AMB_VX; p.vy = Math.sin(a)*spd;
    p.rotS *= 3.5+Math.random()*2.5;
    pushDebris(p);
  }
}

// A field that was fought over before the player ever arrived.
function seedWreckField(n, keys, sc){
  for(let i=0;i<n;i++){
    const p = cutPiece(keys[(Math.random()*keys.length)|0], sc, 0,
                       0.16+Math.random()*0.18, 0.28+Math.random()*0.34, DEBRIS_HP);
    if(!p) continue;
    p.x = MW+40+Math.random()*MW;
    p.y = HUD_H+20+Math.random()*(MH-HUD_H-40);
    p.vx = -(0.5+Math.random()*0.9); p.vy = (Math.random()-0.5)*0.5;
    pushDebris(p);
  }
}

function breakDebris(i){
  const d = debris[i];
  spawnFireball(d.x, d.y, debSpan(d)*0.5+8, 22);
  spawnDebris(d.x, d.y, 8, 200,190,175, 110,95,80, false);
  debris.splice(i,1);
  // A large piece comes apart instead of vanishing. One generation only,
  // otherwise a dying destroyer fills the screen with confetti.
  if(d.gen===0 && debSpan(d)>DEB_SMALL_PX){
    const hp = Math.round(DEBRIS_HP*0.55);
    for(let k=0;k<2;k++){
      const a=Math.random()*Math.PI*2, spd=0.4+Math.random()*0.8;
      const nsx=d.sx+(k?Math.floor(d.sw/2):0);
      const nsw=Math.max(6,Math.floor(d.sw/2)), nsh=Math.max(6,Math.floor(d.sh*0.7));
      if(cutCoverage(d.key, nsx, d.sy, nsw, nsh) < 0.30) continue;
      pushDebris({key:d.key, sc:d.sc, gen:1,
        sx:nsx, sy:d.sy, sw:nsw, sh:nsh,
        hp:hp, maxHp:hp, ang:d.ang, rotS:(Math.random()-0.5)*0.08,
        x:d.x, y:d.y, vx:d.vx+Math.cos(a)*spd, vy:d.vy+Math.sin(a)*spd,
        out:tornOutline(), heat:Math.max(d.heat,0.75), ember:0});
    }
  }
}

function updateDebris(){
  for(let i=debris.length-1;i>=0;i--){
    const d = debris[i];
    // The blast component bleeds off toward the ambient drift, the spin
    // settles with it. Without this a piece keeps its ejection speed for
    // ever and leaves the field before it can matter.
    // Wreckage of a broken capital ship flies free: what it got from her
    // and the blast it keeps (v183).
    if(!d.inert){
      d.vx = (d.vx-DEB_AMB_VX)*DEB_DRAG + DEB_AMB_VX;
      d.vy *= DEB_DRAG;
      d.rotS *= 0.995;
    }
    d.x += d.vx; d.y += d.vy; d.ang += d.rotS;
    if(d.heat>0){
      d.heat -= 0.0022;                      // glowing to cold over ~7 s
      if(d.heat<0) d.heat = 0;
    }
    // Embers off the trailing edge while the metal is still hot.
    if(d.heat>0.08 && --d.ember<=0){
      d.ember = 2+((Math.random()*4)|0);
      const s0 = debSpan(d)*0.42;
      const a0 = Math.random()*Math.PI*2;
      const hot = d.heat;
      PARTS.push({x:d.x+Math.cos(a0)*s0, y:d.y+Math.sin(a0)*s0,
        vx:d.vx*0.35+(Math.random()-0.5)*0.5,
        vy:d.vy*0.35+(Math.random()-0.5)*0.5,
        life:(14+Math.random()*22)|0, ml:0, sz:0.8+Math.random()*1.4,
        clr: hot>0.6 ? '#ffd27f' : (hot>0.3 ? '#ff9a3c' : '#c4521e')});
    }
    // wreckage of a broken ship goes on breaking up (v183)
    if(d.fuse != null && fc >= d.fuse){ wreckSplit(i); continue; }
    const s = debSpan(d);
    if(d.x<WX0-80-s || d.x>WX1+260+s || d.y<WY0-134-s || d.y>WY1+80+s){ debris.splice(i,1); continue; }
    if(d.hp<=0){ breakDebris(i); continue; }

    const b = debBox(d);
    const probe = {x:d.x, y:d.y, w:s, h:s, vx:d.vx, vy:d.vy};
    let struck = false;

    if(GS==='playing' && player.hp>0){
      const pb = pBox();
      if(overlap(b[0],b[1],b[2],b[3],pb[0],pb[1],pb[2],pb[3]) && bulletOnPlayer(probe)){
        const dm = debRamDmg(d, player.maxHp);
        plogSrc('debris');
        if(player.sh>0){
          const abs=Math.min(player.sh,dm);
          player.sh-=abs; player.shDelay=90; player.shHit=SH_FLASH; shieldHit(d.x,d.y);
          if(dm>abs){ player.hp-=dm-abs; hullHit(d.x,d.y); }
        } else { player.hp-=dm; hullHit(d.x,d.y); }
        struck = true;
        if(player.hp<=0) playerDie();
      }
    }
    if(!struck) for(const t of allies){
      // F260: a ship nobody aims at (ignored, the Ratna in M38) is lost to
      // shots only - the wrecks of the fight beside her took her whole hull.
      if(t.dead||t.warp>0||t.warpOut>0||t.ignored) continue;
      const tb=eBox(t);
      if(overlap(b[0],b[1],b[2],b[3],tb[0],tb[1],tb[2],tb[3]) && bulletOnHull(t,probe)){
        t.hp -= debRamDmg(d,impactBase(t)); hullHit(d.x,d.y); struck=true; break;
      }
    }
    if(!struck) for(const t of enemies){
      if(t.dead||t.type==='asteroid'||t.warp>0) continue;
      const tb=eBox(t);
      if(overlap(b[0],b[1],b[2],b[3],tb[0],tb[1],tb[2],tb[3]) && bulletOnHull(t,probe)){
        damageEnemy(t, debRamDmg(d,impactBase(t)), d.x, d.y, false, 'bolt'); struck=true; break;
      }
    }
    if(struck) breakDebris(i);
  }
}

// Bolts from either side stop at wreckage. It is cover, and it is cover
// for whoever happens to be behind it.
function debrisEatsBolt(b){
  for(let i=debris.length-1;i>=0;i--){
    const d = debris[i];
    const bx = debBox(d);
    if(!overlap(b.x-b.w/2, b.y-b.h/2, b.w, b.h, bx[0],bx[1],bx[2],bx[3])) continue;
    if(!onDebris(d, b.x, b.y)) continue;
    d.hp -= (b.dmg||8);
    spawnFireball(b.x, b.y, 7, 10);
    if(d.hp<=0) breakDebris(i);
    return true;
  }
  return false;
}

// The nebula is drawn as a haze that thickens with distance from the
// player, using the same range the guns use. What you cannot see is
// exactly what cannot see you, so the picture and the rule are one thing.
// The storm garbles the instruments rather than switching them off. The
// already rendered strip is torn into slices and shifted, so what breaks
// up is the actual readout. The clock and the two buttons are left
// untouched: a pilot who cannot pause or reach the settings during a
// three second outage is being punished by the interface, not the storm.
// Everything on the strip is garbled except three things. The clock is
// spared because a pilot has to be able to read it, and the two buttons
// because losing pause and settings for three seconds is the interface
// punishing the player, not the storm. SCORE sits directly above TIME in
// the same column, so the protection is a row band, not a column: rows
// below TIME_Y keep their left edge, everything above is torn from x=4.
const EMP_RIGHT_KEEP = 82;         // measured back from the right edge
const EMP_TIME_Y     = 36;         // top of the clock row
const EMP_TIME_X     = 80;         // right edge of the clock readout
function drawEmpHudGlitch(){
  if(empOut<=0) return;
  const x1 = W-EMP_RIGHT_KEEP;
  ctx.save();
  ctx.beginPath(); ctx.rect(0,0,x1,HUD_H); ctx.clip();
  for(let y=0;y<HUD_H;y+=3){
    const x0 = (y+3>EMP_TIME_Y) ? EMP_TIME_X : 4;
    const gw = x1-x0;
    if(gw<=0) continue;
    const off = ((Math.sin(fc*0.33+y*0.62)*4.5) + (Math.random()-0.5)*5)|0;
    if(!off) continue;
    try{
      ctx.drawImage(SURF,
        Math.round(x0*RES_X), Math.round(y*RES_Y),
        Math.round(gw*RES_X), Math.round(3*RES_Y),
        x0+off, y, gw, 3);
    }catch(err){}
  }
  // Colour fringe and dropped rows on top of the tearing.
  ctx.globalCompositeOperation='lighter';
  ctx.fillStyle='rgba(0,120,150,0.10)';
  ctx.fillRect(2,0,x1-4,EMP_TIME_Y);
  ctx.fillRect(EMP_TIME_X,EMP_TIME_Y,x1-EMP_TIME_X,HUD_H-EMP_TIME_Y);
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='rgba(0,0,6,0.55)';
  for(let k=0;k<3;k++){
    const y=((fc*(3+k*4)+k*23)%HUD_H)|0;
    const x0=(y+2>EMP_TIME_Y)?EMP_TIME_X:4;
    ctx.fillRect(x0,y,x1-x0,2);
  }
  if(fc%40<14){
    ctx.fillStyle='#ffdd44'; ctx.font=thLabel(9);
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('SENSOR FAULT', (EMP_TIME_X+x1)/2, (HUD_H/2)|0);
    ctx.textAlign='left'; ctx.textBaseline='top';
  }
  ctx.restore();
}

// The player's own vortex, driven by the beat that is running. Same
// sheet, same frame indexing as every other warp in the game, so it is
// the animation the player already recognises and not a second effect.
// A capital ship coming apart moves the air, so to speak. The wave is a
// ring that expands once, shoves whatever small it passes through and
// scorches it lightly. Capitals are not moved and not hurt by it: they
// are too massive for the shove to read, and an escort already taking
// fire from three directions does not need a fourth.
const SHOCKS = [];
// Raised from 0.90. Total travel is impulse/(1-decay), so 0.93 turns the
// same impulse into roughly half again as much distance: the shove was
// technically there before and simply too small to read.
const SHOCK_DECAY = 0.93;

// Screen shake. The game had none at all, which is most of the reason a
// capital ship coming apart landed as quietly as it did.
let shakeT = 0, shakeMag = 0;
// Bildschirmwackeln abgeschaltet. Bei jeder Explosion zu wackeln ist auf
// Dauer eher stoerend als wirkungsvoll. Eine Zeile statt neun Aufrufen,
// damit es sich mit einem Schnitt zurueckholen laesst.
const SHAKE_ON = false;
// ── THE LUCIFER'S END (v170) ────────────────────────────────
// The last reactor takes her: a run of blasts across the hull, one great
// shockwave, a white-out, and the hull goes up.
const WHITEOUT_T = 90;
let whiteOut = 0;
let FINALE = [];
function luciFinale(e){
  const img = IMGS[e.img];
  const hw = img ? img.width*e.sc*0.5 : 200, hh = img ? img.height*e.sc*0.5 : 60;
  for(let k=0;k<14;k++)
    FINALE.push({t: k*9 + ((Math.random()*6)|0), x: e.x + (Math.random()*2-1)*hw*0.9,
                 y: e.y + (Math.random()*2-1)*hh*0.7, r: 30 + Math.random()*40});
  FINALE.push({t: 140, x: e.x, y: e.y, r: 0, big: true});
  addShake(8, 160);
}
function tickFinale(){
  if(whiteOut>0) whiteOut--;
  for(let i=FINALE.length-1;i>=0;i--){
    const f = FINALE[i];
    if(--f.t > 0) continue;
    FINALE.splice(i,1);
    if(f.big){
      spawnShock(f.x, f.y, 520, 3.0, 0.02);
      spawnFireball(f.x, f.y, 140, 90);
      whiteOut = WHITEOUT_T; addShake(14, 80);
      sndPlay('expl_big', f.x, 1, f.y);
    } else {
      spawnFireball(f.x, f.y, f.r, f.r*0.8);
      spawnDebris(f.x, f.y, 12, 255,210,120, 255,110,0, true);
      sndPlay('expl_secondary', f.x, 1, f.y);
    }
  }
}
function addShake(mag, dur){
  if(!SHAKE_ON) return;
  shakeMag = Math.max(shakeMag, mag);
  shakeT   = Math.max(shakeT, dur);
}

// Every bomb detonation, wherever it happens. This used to be written out
// inside the branch that hits an escort, so a bomb landing on the player
// or shot down in flight produced nothing at all, and that is the only
// kind of bomb detonation most of a run contains.
function bombBlast(x, y){
  sndPlay('sec_cyclops_hit', x);
  spawnFireball(x,y,52,44);
  spawnRing(x,y,86,36,4,255,225,170);
  spawnRing(x,y,52,52,2,255,255,215);
  spawnDebris(x,y,24,255,200,80,255,120,0,true);
  spawnSmoke(x,y,11);
  spawnShock(x,y,86,2.4,0.018);
  addShake(5,22);
}

// 46 Schritte waren 0.46 s. Zusammen mit einer Deckkraft von (1-t)^2 war
// die Welle schon halb durchsichtig, bevor der Ring ueberhaupt Groesse
// hatte - daher der weiche Eindruck. 66 Schritte und eine Kurve, die das
// erste Viertel auf voller Helligkeit haelt, geben ihr die Wucht.
const SHOCK_LIFE = 66;
const SHOCK_SPARK_PER = 12;   // ein Funke je 12 px Endradius

// ── DANGER ZONES (v170) ─────────────────────────────────────
// A big blast is a place small craft get out of, ours and theirs alike
// (Silvio): while a wave of 200 points or more is under way - or a big
// blast is about to go off - fighters and bombers inside it turn away and
// run for the edge of it.
let DANGER = [];
const DANGER_MARGIN = 40;
function addDanger(x, y, r, t){ DANGER.push({x:x, y:y, r:r+DANGER_MARGIN, t:t}); }
function tickDanger(){ for(let i=DANGER.length-1;i>=0;i--) if(--DANGER[i].t<=0) DANGER.splice(i,1); }
function dangerNear(e){
  for(const z of DANGER){
    const dx = e.x-z.x, dy = e.y-z.y;
    if(dx*dx + dy*dy < z.r*z.r) return z;
  }
  return null;
}
// Blast-wave shape: every wave gets its own irregular outline, drawn only.
// The push and damage rules above stay on the perfect circle. Low harmonics
// give lumps and a lopsided look, higher ones a ragged edge; a second set
// makes some stretches of the front brighter and thicker than others.
// &wavefx=0 brings the perfect circle back.
// &wavefx=3 (F194, the default since v506): the original FS shockwave
// animation (Shockwave01), each frame drawn where its outer ring meets the
// wave front. &wavefx=1 is the irregular drawn ring, 2 the shaded ball.
// &wavefx=2 (F194): the same wave as a lit ball - turbulent patches on a
// round shell, front side bright and back side dim, and a few tilted great
// circles turning on it.
const WAVEFXV = (typeof urlNum === 'function') ? urlNum('wavefx', 3, 0, 3) : 1;
const WAVEFX = WAVEFXV >= 1, WAVEFX3D = WAVEFXV === 2, WAVEFXS = WAVEFXV === 3;
let WAVE_BLOB = null;
function waveBlob(){
  if(WAVE_BLOB) return WAVE_BLOB;
  const c = stillCanvas(64, 64);
  const g = c.getContext('2d'), gr = g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,245,220,1)'); gr.addColorStop(0.35,'rgba(255,190,110,0.55)'); gr.addColorStop(1,'rgba(255,120,40,0)');
  g.fillStyle = gr; g.fillRect(0,0,64,64);
  return (WAVE_BLOB = c);
}
function waveShape(k){
  k = k || 1;
  const h = [];
  const ks = [2,3,4,5,7,9,13];
  for(let i=0;i<ks.length;i++){
    const hi = ks[i]>=7;
    h.push({k:ks[i], p:Math.random()*Math.PI*2,
            a:(hi ? 0.010+Math.random()*0.020 : 0.025+Math.random()*0.055)*k});
  }
  return {h:h, bk:2+((Math.random()*3)|0), bp:Math.random()*Math.PI*2,
          bk2:5+((Math.random()*4)|0), bp2:Math.random()*Math.PI*2,
          fl:0.35+Math.random()*0.45,
          psi:Math.random()*Math.PI, c:1-(0.15+Math.random()*0.5)*Math.min(1,k)};
}
// Radius factor at an angle. The outline starts nearly round and grows
// rougher as the wave spreads.
function waveR(sh, ang, t){
  if(!sh) return 1;
  let m = 0;
  for(let i=0;i<sh.h.length;i++) m += sh.h[i].a*Math.sin(sh.h[i].k*ang+sh.h[i].p);
  return 1 + m*(0.35+0.65*Math.min(1,t));
}
// Point of the ring at an angle and radius, with the ring tilted into the
// depth: squeezed to an ellipse across a random axis, as if seen at a slant.
function waveXY(sh, ang, rad){
  const lx=Math.cos(ang)*rad, ly=Math.sin(ang)*rad;
  if(!sh) return [lx, ly];
  const cp=Math.cos(sh.psi), sp=Math.sin(sh.psi);
  const u=lx*cp+ly*sp, v=(-lx*sp+ly*cp)*sh.c;
  return [u*cp-v*sp, u*sp+v*cp];
}
// Strength of the front at an angle, 0.4 .. 1.
function waveB(sh, ang){
  if(!sh) return 1;
  const v = 0.6*Math.sin(sh.bk*ang+sh.bp) + 0.4*Math.sin(sh.bk2*ang+sh.bp2);
  return 1 - sh.fl*0.5*(1-v);
}
// F194: a wave as a picture only (the FS animation): what the drawn rings of
// the blasts were. Nothing pushes and nothing is hurt.
function spawnShockVis(x, y, rMax, dur){
  // one picture at a time where a blast already has one going: the rings of a
  // capital ship's blast were four, and four of these on top of each other are mush
  for(const o of SHOCKS) if(o.rMax >= rMax*0.7 && o.r < o.rMax*0.5 && Math.hypot(o.x - x, o.y - y) < rMax*0.5) return;
  SHOCKS.push({x:x, y:y, r:0, rMax:rMax, force:0, pct:0, vis:true, sh:null, sparks:[], hit:[], spd:rMax/Math.max(8, dur), ball:null});
}
function spawnShock(x, y, rMax, force, pct){
  if(rMax >= 200) addDanger(x, y, rMax, SHOCK_LIFE + 10);
  // Die Funken werden einmal beim Entstehen ausgewuerfelt und reiten
  // dann auf der Front mit, statt jedes Bild neu gestreut zu werden.
  const n = Math.max(5, (rMax/SHOCK_SPARK_PER)|0) * (WAVEFX ? 2 : 1);
  const sparks = [];
  for(let i=0;i<n;i++){
    const z=WAVEFX ? Math.random()*2-1 : 0;
    sparks.push({a: Math.random()*Math.PI*2, z:z, q:Math.sqrt(1-z*z),
                 o: 0.86+Math.random()*0.26,      // Versatz zur Front
                 l: 5+Math.random()*13,           // Strichlaenge
                 w: 0.8+Math.random()*1.4});
  }
  let ball = null;
  if(WAVEFX3D){
    ball = {b:[], rg:[]};
    for(let i=0;i<26;i++){
      const zv = Math.random()*2-1;
      ball.b.push({a:Math.random()*Math.PI*2, zv:zv, q:Math.sqrt(1-zv*zv), sz:0.07+Math.random()*0.12, dw:(Math.random()-0.5)*0.9});
    }
    for(let i=0;i<3;i++) ball.rg.push({t0:Math.random()*Math.PI, dt:(Math.random()-0.5)*2.2, rot:Math.random()*Math.PI});
  }
  SHOCKS.push({x:x, y:y, r:0, rMax:rMax, force:force, pct:pct, ball:ball,
               spd:rMax/SHOCK_LIFE, hit:[], sparks:sparks,
               sh: WAVEFX ? waveShape(rMax>=200?1:0.8) : null});
  // a ball seen from the side is a round disc: no squeezed tilt
  if(ball && SHOCKS[SHOCKS.length-1].sh) SHOCKS[SHOCKS.length-1].sh.c = 0.94 + Math.random()*0.06;
}

function shockPush(o, s, mass){
  if(s.hit.indexOf(o)>=0) return;
  const dx=o.x-s.x, dy=o.y-s.y;
  const d=Math.hypot(dx,dy)||1;
  if(d>s.r || d<s.r-34) return;          // only the passing band
  s.hit.push(o);
  const fall = 1-Math.min(1, d/s.rMax);
  const p = s.force*fall/mass;
  o.pvx = (o.pvx||0)+dx/d*p;
  o.pvy = (o.pvy||0)+dy/d*p;
  return fall;
}

function updateShocks(){
  for(let i=SHOCKS.length-1;i>=0;i--){
    const s=SHOCKS[i];
    s.r += s.spd;
    if(s.vis){ if(s.r>=s.rMax) SHOCKS.splice(i,1); continue; }   // F194: a picture only, no push, no damage
    if(GS==='playing' && player.hp>0 && !inJump()){
      const f=shockPush(player, s, 1);
      if(f){ plogSrc('blast wave');
             player.hp -= Math.max(1, Math.round(player.maxHp*s.pct*f)); hullHit(player.x,player.y);
             if(player.hp<=0) playerDie(); }
    }
    for(const e of enemies){
      if(e.dead||e.warp>0) continue;
      if(e.type==='asteroid'){ shockPush(e, s, 1.6); continue; }
      if(e.type!=='fighter'&&e.type!=='bomber') continue;
      const f=shockPush(e, s, 1);
      if(f) damageEnemy(e, Math.max(1,Math.round(e.maxHp*s.pct*f)), e.x, e.y, false, 'bolt');
    }
    for(const a of allies){ if(a.small && !a.dead) shockPush(a, s, 1); }
    for(const d of debris) shockPush(d, s, 0.8);
    if(s.r>=s.rMax) SHOCKS.splice(i,1);
  }
}

// The shove itself: a decaying offset, so the push reads as being thrown
// and then recovering rather than as a teleport.
function applyPush(o){
  if(!o.pvx && !o.pvy) return;
  o.x += o.pvx; o.y += o.pvy;
  o.pvx *= SHOCK_DECAY; o.pvy *= SHOCK_DECAY;
  if(Math.abs(o.pvx)<0.02 && Math.abs(o.pvy)<0.02){ o.pvx=0; o.pvy=0; }
}
function updatePushes(){
  applyPush(player);
  for(const e of enemies) applyPush(e);
  for(const a of allies) if(a.small) applyPush(a);
  for(const d of debris) applyPush(d);
}

// The wave was only ever a rule before: it pushed things and did damage
// but drew nothing of its own, so the one visible trace was a particle
// ring that had already faded by the time the front arrived.
function drawShocks(){
  for(const s of SHOCKS){
    const t = Math.min(1, s.r/s.rMax);
    // Volle Helligkeit im ersten Viertel, danach zuegig weg.
    const a = t<0.25 ? 1 : Math.pow(1-(t-0.25)/0.75, 1.6);
    ctx.save();
    ctx.globalCompositeOperation='lighter';

    // Zentralblitz. Nur die ersten Schritte, dafuer hell.
    if(t<0.10 && !s.vis){
      const f=1-t/0.10;
      const fa=ctx.globalAlpha;
      ctx.globalAlpha=fa*f;
      radSpot(radSprite('blast', 0, [[0,'rgba(255,252,238,0.85)'],[0.45,'rgba(255,205,130,0.35)'],[1,'rgba(255,150,40,0)']]), s.x, s.y, s.rMax*0.42);
      ctx.globalAlpha=fa;
    }

    // Broad warm shimmer behind the front, then the hard thin edge. With a
    // shape the outline is drawn in short pieces, each with its own radius,
    // strength and thickness; without one it is the plain circle.
    const G=fxG();
    if(WAVEFXS && typeof fxReady === 'function' && fxReady() && FX_SHEET_META.shock && FX_IMG.shock){
      // F194: the FS animation; its ring is made to sit on the front, so the
      // picture is as large as the wave is wide (and the damage still is the circle)
      const M = FX_SHEET_META.shock, fp = Math.max(0, Math.min(M.n - 1.001, t*(M.n - 1))), fi = Math.floor(fp), ff = fp - fi;
      // between two frames the ring radius is blended too, so the picture grows smoothly
      const rr = M.rr[fi]*(1 - ff) + M.rr[fi + 1]*ff;
      const dd = Math.min(s.rMax*3.2, 2*s.r/Math.max(0.1, rr));
      if(s.rot == null) s.rot = Math.random()*Math.PI*2;
      const al = Math.min(1, (1 - t)*3);
      // two frames laid over each other in the share they are between: the
      // animation runs on at the draw rate instead of in steps
      ctx.globalAlpha = al*(1 - ff);
      fxFrame('shock', fi, s.x, s.y, dd, s.rot);
      ctx.globalAlpha = al*ff;
      fxFrame('shock', fi + 1, s.x, s.y, dd, s.rot);
      ctx.globalAlpha = 1;
    } else if(s.sh){
      // The same wave seen as a ball of light: a soft bubble whose rim is
      // brightest, so the ring reads as the edge of something round.
      const gs=ctx.createRadialGradient(s.x,s.y,s.r*0.35, s.x,s.y,s.r*1.04);
      gs.addColorStop(0,'rgba(255,170,90,0)');
      gs.addColorStop(0.8,'rgba(255,170,90,'+(a*0.07).toFixed(3)+')');
      gs.addColorStop(0.95,'rgba(255,215,160,'+(a*0.22).toFixed(3)+')');
      gs.addColorStop(1,'rgba(255,215,160,0)');
      ctx.fillStyle=gs;
      ctx.beginPath(); ctx.arc(s.x,s.y,s.r*1.04,0,Math.PI*2); ctx.fill();
      if(s.ball){
        // F194: the shell. Patches on it, bright where it faces us and dim on
        // the far side, and great circles turning round it.
        const bl=waveBlob();
        // a lit ball: bright highlight off-centre, deepening to a dark red rim
        ctx.globalCompositeOperation='source-over';
        const hx=s.x-s.r*0.33, hy=s.y-s.r*0.38;
        const gl=ctx.createRadialGradient(hx,hy,s.r*0.03, s.x,s.y,s.r);
        gl.addColorStop(0,'rgba(255,244,214,'+(a*0.70).toFixed(3)+')');
        gl.addColorStop(0.35,'rgba(255,170,80,'+(a*0.48).toFixed(3)+')');
        gl.addColorStop(0.8,'rgba(190,70,20,'+(a*0.36).toFixed(3)+')');
        gl.addColorStop(1,'rgba(90,25,8,0)');
        ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2); ctx.fill();
        ctx.globalCompositeOperation='lighter';
        const gb=ctx.createRadialGradient(s.x,s.y,s.r*0.2, s.x,s.y,s.r);
        gb.addColorStop(0,'rgba(255,190,120,'+(a*0.03).toFixed(3)+')');
        gb.addColorStop(0.75,'rgba(255,190,120,'+(a*0.08).toFixed(3)+')');
        gb.addColorStop(1,'rgba(255,225,180,'+(a*0.20).toFixed(3)+')');
        ctx.fillStyle=gb; ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2); ctx.fill();
        for(const o of s.ball.b){
          const ang=o.a+t*o.dw*3, front=o.zv>0;
          const rr=s.r*0.97*o.q*waveR(s.sh,ang,t);
          const P=waveXY(s.sh,ang,rr);
          const lit=(front ? 0.9 : 0.35)*(1-0.4*o.q*0);
          const sz=s.r*o.sz*(0.7+0.9*(1-t))*(front ? 1 : 0.8);
          ctx.globalAlpha=Math.min(1,a*1.0*lit);
          ctx.drawImage(cardPic(bl), s.x+P[0]-sz, s.y+P[1]-sz, sz*2, sz*2);
        }
        ctx.globalAlpha=1;
        for(const g of s.ball.rg){
          const tilt=g.t0+t*g.dt, ry=s.r*Math.abs(Math.sin(tilt));
          if(ry<2) continue;
          ctx.strokeStyle='rgba(255,215,160,'+(a*0.30).toFixed(3)+')';
          ctx.lineWidth=1.3*G;
          ctx.beginPath(); ctx.ellipse(s.x,s.y,s.r*0.985,ry,g.rot,0,Math.PI*2); ctx.stroke();
        }
      }
      const N=Math.max(48, Math.min(120, (s.r/3)|0));
      let px=0, py=0, qx=0, qy=0;
      for(let i=0;i<N;i++){
        const a0=i/N*Math.PI*2, a1=(i+1)/N*Math.PI*2, am=(a0+a1)/2;
        const b=waveB(s.sh, am), w=0.6+0.8*b;
        const P0=waveXY(s.sh,a0,Math.max(1,s.r-5)*waveR(s.sh,a0,t)), P1=waveXY(s.sh,a1,Math.max(1,s.r-5)*waveR(s.sh,a1,t));
        ctx.strokeStyle='rgba(255,'+((205-80*t)|0)+','+((140-105*t)|0)+','+(a*0.55*b).toFixed(3)+')';
        ctx.lineWidth=Math.max(2, 13*(1-t)*w)*G;
        ctx.beginPath(); ctx.moveTo(s.x+P0[0], s.y+P0[1]);
        ctx.lineTo(s.x+P1[0], s.y+P1[1]); ctx.stroke();
      }
      for(let i=0;i<N;i++){
        const a0=i/N*Math.PI*2, a1=(i+1)/N*Math.PI*2, am=(a0+a1)/2;
        const b=waveB(s.sh, am);
        const P0=waveXY(s.sh,a0,s.r*waveR(s.sh,a0,t)), P1=waveXY(s.sh,a1,s.r*waveR(s.sh,a1,t));
        ctx.strokeStyle='rgba(255,253,244,'+(a*0.95*(0.45+0.55*b)).toFixed(3)+')';
        ctx.lineWidth=(t<0.5?2.6:2.0)*(0.5+0.9*b)*G;
        ctx.beginPath(); ctx.moveTo(s.x+P0[0], s.y+P0[1]);
        ctx.lineTo(s.x+P1[0], s.y+P1[1]); ctx.stroke();
      }
    } else {
      ctx.strokeStyle='rgba(255,'+((205-80*t)|0)+','+((140-105*t)|0)+','+(a*0.55).toFixed(3)+')';
      ctx.lineWidth=Math.max(2, 13*(1-t))*G;     // v209
      ctx.beginPath(); ctx.arc(s.x,s.y,Math.max(1,s.r-5),0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle='rgba(255,253,244,'+(a*0.95).toFixed(3)+')';
      ctx.lineWidth=(t<0.5?2.6:2.0)*G;
      ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2); ctx.stroke();
    }

    // Sparks thrown off the wave. With a shape they fly in all directions of
    // space: those thrown across the field sit near the front, those thrown
    // at or away from us are foreshortened (short, inside the ring) and
    // brighter or dimmer with their depth.
    ctx.lineCap='round';
    for(const p of s.sparks){
      const q=s.sh ? p.q : 1, zz=s.sh ? p.z : 0;
      const rr=s.r*p.o*q*(s.sh?waveR(s.sh,p.a,t):1);
      if(rr<2) continue;
      const ca=Math.cos(p.a), sa=Math.sin(p.a);
      const len=p.l*(0.4+0.6*(1-t))*(s.sh ? (0.5+0.9*q) : 1);
      const lit=s.sh ? 0.8+0.3*zz : 1;
      ctx.strokeStyle='rgba(255,'+((240-60*t)|0)+','+((190-140*t)|0)+','+(a*0.8*lit).toFixed(3)+')';
      ctx.lineWidth=p.w*fxG()*(s.sh ? 0.8+0.5*zz : 1);
      ctx.beginPath();
      ctx.moveTo(s.x+ca*rr, s.y+sa*rr);
      ctx.lineTo(s.x+ca*(rr+len), s.y+sa*(rr+len));
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawJumpVortex(){
  if(!WARP_IMG || !WARP_IMG.complete || !WARP_IMG.naturalWidth) return;
  let t = -1;
  if(arriveT>0) t = 1-(arriveT/TRANS_IN);                 // opening, ship out
  else if(waveOver && waveCd>0 && waveCd<=TRANS_OUT) t = 1-(waveCd/TRANS_OUT);
  if(t<0) return;
  const pImg = IMGS[player.ship];
  let WS = 150;
  if(pImg) WS = Math.max(130, pImg.height*playerSc()*2.4);
  // Out: the vortex swells as the ship shrinks. In: it shuts behind him.
  const grow = (arriveT>0) ? (1-t) : t;
  const wS = 0.15+0.95*Math.min(1, grow*1.35);
  let wF = Math.floor(t*WARP_FRAMES);
  if(wF<0) wF=0; if(wF>WARP_FRAMES-1) wF=WARP_FRAMES-1;
  ctx.save();
  ctx.globalAlpha = Math.min(1, grow*2.2);
  ctx.translate(player.x|0, player.y|0);
  ctx.scale(wS, wS);
  drawWarpFrame(0, WS, false);
  ctx.restore();
  ctx.globalAlpha = 1;
  // One darkness, sitting exactly on the changeover. The outbound half
  // used waveCd directly, which runs from full down to zero, so the field
  // went dark at the *start* of the jump and again at the start of the
  // arrival: two events instead of one. Both halves now measure how close
  // they are to the boundary itself, so the darkness deepens into it and
  // lifts out of it as a single fade, with the background swap inside.
  const k = jumpDark();
  if(k>0){
    // On the SCREEN, not on the field. This darkens everything the player
    // can see while one mission changes over into the next, so it belongs
    // to the picture. Drawn under the camera - which the vortex above it is
    // rightly drawn under, since it sits at her place in the world - it came
    // out as a rectangle of W x (H-HUD_H) WORLD units instead: about
    // 800 x 446, moving with the view, dark where the field was bright.
    // That is the half-transparent rectangle Silvio had been reporting
    // since v216. Measured on his machine with &diag=2: a fill of 605x337
    // at transform scale 0.76 (his CAM.z 0.35 x RES 2.16), in
    // rgba(6,9,20,...) - this line and no other.
    ctx.save();
    if(typeof camScreen === 'function') camScreen();
    ctx.fillStyle='rgba(6,9,20,'+(k*0.92).toFixed(3)+')';
    ctx.fillRect(0,HUD_H,W,H-HUD_H);
    ctx.restore();
  }
}

function drawNebulaFog(){
  if(!nebulaOn()) return;
  const r = fireRange();
  if(transFog<=0.01) return;
  const T = nebTint;
  ctx.save();
  ctx.globalAlpha = transFog;
  ctx.beginPath(); ctx.rect(0,HUD_H,W,H-HUD_H); ctx.clip();
  // The clear pocket is deliberately tight: it is a hole you fly inside,
  // not a room you sit in.
  //
  // It is drawn on the SCREEN (the fillRect below is 0..W), so its centre
  // has to be the player's screen position and its radius the world range
  // through the camera's zoom. Until v235 it used player.x/player.y
  // straight, which was the same thing while the field was the screen; with
  // the world of v208 the player stands at world x of a few thousand and
  // the pocket slid off the picture (Silvio, F19: "Seit der Hochskalierung
  // verschiebt sich dieser Radius").
  const px = w2sX(player.x), py = w2sY(player.y), rs = r*CAM.z;
  const g = ctx.createRadialGradient(px,py,rs*0.25,
                                     px,py,rs*1.45);
  g.addColorStop(0,   'rgba('+T.core+',0)');
  g.addColorStop(0.50,'rgba('+T.core+',0.54)');
  g.addColorStop(1,   'rgba('+T.edge+',0.90)');
  ctx.fillStyle=g; ctx.fillRect(0,HUD_H,W,H-HUD_H);
  // Banks drifting across, so the haze is not just a disc glued to the ship.
  for(let i=0;i<5;i++){
    const px = W+220-((fc*0.28+i*300)%(W+440));
    const py = HUD_H+70+i*82;
    const rg = ctx.createRadialGradient(px,py,12,px,py,155);
    rg.addColorStop(0,'rgba('+T.bank+',0.17)');
    rg.addColorStop(1,'rgba('+T.bank+',0)');
    ctx.fillStyle=rg; ctx.fillRect(px-160,py-160,320,320);
  }
  ctx.restore();
}

// Ein Bogen. Die Richtung wird frei ueber den vollen Kreis gewuerfelt und
// dann als Irrfahrt fortgeschrieben, statt wie bisher immer nach rechts zu
// marschieren - das war der Grund, warum alle Blitze waagerecht lagen und
// nur leicht gewellt aussahen.
function makeEmpBolt(){
  const segs = 5+((Math.random()*5)|0);
  let ang = Math.random()*Math.PI*2;
  let x = Math.random()*W, y = HUD_H+Math.random()*(H-HUD_H);
  const pts = [{x:x,y:y}];
  for(let i=0;i<segs;i++){
    ang += (Math.random()-0.5)*1.1;
    const len = 12+Math.random()*26;
    x += Math.cos(ang)*len; y += Math.sin(ang)*len;
    pts.push({x:x,y:y});
  }
  // Ein bis zwei Abzweige an zufaelligen Knicken. Ohne die sieht ein
  // Blitz wie ein Kabel aus.
  const forks = [];
  const nf = 1+((Math.random()*2)|0);
  for(let f=0;f<nf;f++){
    const j = 1+((Math.random()*(pts.length-2))|0);
    let fa = Math.atan2(pts[j].y-pts[j-1].y, pts[j].x-pts[j-1].x)
           + (Math.random()<0.5?-1:1)*(0.5+Math.random()*0.6);
    let fx = pts[j].x, fy = pts[j].y;
    const fp = [{x:fx,y:fy}];
    const fs = 2+((Math.random()*3)|0);
    for(let i=0;i<fs;i++){
      fa += (Math.random()-0.5)*1.0;
      const len = 8+Math.random()*16;
      fx += Math.cos(fa)*len; fy += Math.sin(fa)*len;
      fp.push({x:fx,y:fy});
    }
    forks.push(fp);
  }
  return {pts:pts, forks:forks, life:2+((Math.random()*4)|0), max:5,
          warm: Math.random()<0.5};
}

function tickEmpBolts(){
  const p = 1-(empWarn/EMP_WARN);
  for(let i=empBolts.length-1;i>=0;i--){
    if(--empBolts[i].life<=0) empBolts.splice(i,1);
  }
  // Je naeher der Schlag, desto dichter die Entladungen.
  const want = 1+((p*4)|0);
  while(empBolts.length < want && Math.random()<0.55) empBolts.push(makeEmpBolt());
}

// Announcement. Yellow-orange discharges run through the haze for
// EMP_WARN steps and get busier as the strike closes, so the blackout can
// be prepared for instead of merely suffered. Deliberately warm: the
// storm itself flashes cold, and the contrast is what marks the moment.
function drawEmpWarn(){
  if(empWarn<=0) return;
  const p = 1-(empWarn/EMP_WARN);      // 0 beim ersten Bogen, 1 beim Schlag
  ctx.save();
  ctx.beginPath(); ctx.rect(0,HUD_H,W,H-HUD_H); ctx.clip();
  ctx.globalCompositeOperation='lighter';
  ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.fillStyle='rgba(150,80,10,'+(0.04+0.14*p).toFixed(3)+')';
  ctx.fillRect(0,HUD_H,W,H-HUD_H);
  for(const b of empBolts){
    // Frisch geborene Boegen sind am hellsten und verloeschen dann.
    const f = b.life/b.max;
    const warm = b.warm;
    const glow = (0.16+0.30*p)*f;
    const core = (0.45+0.50*p)*f;
    const line = function(pts){
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    };
    // Breiter Schimmer, darueber ein duenner heller Kern. Das ist der
    // Unterschied zwischen einem Strich und einem Blitz.
    ctx.strokeStyle = warm ? 'rgba(255,150,30,'+glow.toFixed(3)+')'
                           : 'rgba(255,110,15,'+glow.toFixed(3)+')';
    ctx.lineWidth = 5.5;
    line(b.pts);
    for(const fk of b.forks) line(fk);
    ctx.strokeStyle = warm ? 'rgba(255,225,140,'+core.toFixed(3)+')'
                           : 'rgba(255,195,90,'+core.toFixed(3)+')';
    ctx.lineWidth = 1.6;
    line(b.pts);
    ctx.lineWidth = 1.0;
    for(const fk of b.forks) line(fk);
  }
  ctx.restore();
}

// The storm is visible on the glass as well as in the instruments: a
// discharge, then interference until the sensors come back.
function drawEmpFX(){
  if(empOut<=0) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(0,HUD_H,W,H-HUD_H); ctx.clip();
  if(empOut>270){                       // the first thirty steps: the flash
    ctx.fillStyle='rgba(198,230,255,'+(((empOut-270)/30)*0.55).toFixed(3)+')';
    ctx.fillRect(0,HUD_H,W,H-HUD_H);
  }
  ctx.strokeStyle='rgba(96,158,196,0.09)'; ctx.lineWidth=1;
  for(let y=HUD_H+(fc%3); y<H; y+=3){
    ctx.beginPath(); ctx.moveTo(0,y+0.5); ctx.lineTo(W,y+0.5); ctx.stroke();
  }
  for(let k=0;k<5;k++){                 // rolling interference bands
    const y = HUD_H+((fc*(2+k*3)+k*131)%(H-HUD_H));
    ctx.fillStyle='rgba(150,215,255,0.055)';
    ctx.fillRect(0,y,W,3+k*2);
  }
  if(fc%9<3){                           // occasional whole field flicker
    ctx.fillStyle='rgba(150,200,240,0.05)';
    ctx.fillRect(0,HUD_H,W,H-HUD_H);
  }
  ctx.restore();
}

// A torn piece as a picture (F247, v646): cut out along its edge with the
// charred rim, beside it the hot line in its two colours. Cutting it out
// and stroking its turning outline again every frame was the dearest thing
// a battle drew in Firefox, about half a millisecond a stroke. Painted as
// sharp as the field is drawn right now, again only when the camera has
// come much nearer.
const DEB_PAD = 2;
function debBake(d, img, w, h){
  const k = Math.max(0.5, CAM.z*RES_X);
  if(d.bk && d.bk.k >= k*0.8) return d.bk;
  if(typeof document === 'undefined') return null;
  const bw = Math.ceil((w + DEB_PAD*2)*k), bh = Math.ceil((h + DEB_PAD*2)*k);
  const c = stillCanvas(bw*3, bh);
  const g = c.getContext('2d');
  const path = function(i){
    g.setTransform(k, 0, 0, k, bw*(i + 0.5), bh/2);
    g.beginPath();
    g.moveTo(d.out[0][0]*w, d.out[0][1]*h);
    for(let j=1;j<d.out.length;j++) g.lineTo(d.out[j][0]*w, d.out[j][1]*h);
    g.closePath();
  };
  path(0);
  g.save(); g.clip();
  try{ g.drawImage(img, d.sx, d.sy, d.sw, d.sh, -w/2, -h/2, w, h); }catch(err){}
  g.restore();
  // Charred rim, then a hot line on top of it while the piece is
  // still cooling. The tear is where the metal burned through.
  g.strokeStyle='rgba(18,12,8,0.85)'; g.lineWidth=2.2; g.stroke();
  g.strokeStyle='rgba(60,44,32,0.55)'; g.lineWidth=0.9; g.stroke();
  g.lineWidth = 1.1;
  path(1); g.strokeStyle = '#ff9a3c'; g.stroke();
  path(2); g.strokeStyle = '#a8431a'; g.stroke();
  return (d.bk = {c:c, k:k, w:bw, h:bh});
}
function drawDebris(){
  drawHulks();                     // the large sections of broken ships (v183)
  // (their 3D debris: in the ship loop since v204, 70_ui.js)
  for(const d of debris){
    const img = d.can || IMGS[d.key]; if(!img) continue;
    const w = d.sw*d.sc, h = d.sh*d.sc;
    ctx.save();
    ctx.translate(d.x|0, d.y|0);
    ctx.rotate(d.ang);
    if(d.flip) ctx.scale(-1, 1);
    if(d.can){
      // cut from a broken ship (v183): already torn, its broken edge cooling
      ctx.drawImage(cardPic(d.can), -w/2, -h/2, w, h);
      if(d.glow && d.heat > 0.02){
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, d.heat);
        ctx.drawImage(cardPic(d.glow), -w/2, -h/2, w, h);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    } else if(d.out){
      // F247 (v646): the piece and its rims are painted once (debBake)
      const B = debBake(d, img, w, h);
      if(B){
        const q = 1/B.k;
        ctx.drawImage(cardPic(B.c), 0, 0, B.w, B.h, -B.w*q/2, -B.h*q/2, B.w*q, B.h*q);
        if(d.heat>0.05){
          ctx.globalAlpha = Math.min(0.85, d.heat);
          ctx.drawImage(cardPic(B.c), d.heat>0.5 ? B.w : B.w*2, 0, B.w, B.h, -B.w*q/2, -B.h*q/2, B.w*q, B.h*q);
          ctx.globalAlpha = 1;
        }
      }
    } else {
      try{ ctx.drawImage(img, d.sx, d.sy, d.sw, d.sh, -w/2, -h/2, w, h); }catch(err){}
    }
    ctx.restore();
  }
}

// ── SHOOTING ─────────────────────────────────────────────────
function pShoot(){ return pShootBanks(); }
// One volley of one bank (v186). wp: the bank's weapon. ms: which share of
// the barrels this bank fires from ({bank, of}), or null for all of them.
// The volley carries the damage a full volley of this hull always carried,
// times the weapon's ratio to the Prometheus R; f: its FS2 factors against
// hull, shield and subsystems, relative to the same anchor.
function pShootWith(wp, ms){
  const flip=player.flip||false;
  const a=player.head||0;      // shots leave along the nose, not the draw angle
  const nx=Math.cos(a), ny=Math.sin(a);
  sndPlay(wp.snd || PRI_SND[wp.key] || 'wpn_prometheus', player.x);
  // A FS2 gun counts its life in steps; the game's own guns their reach.
  // F202 (GRUNDREGELN 4): damage per bolt, speed and reach from the sheet.
  const ws=priSheet(wp);
  const life=ws&&ws.life ? ws.life : (wp.life || (wp.range ? Math.max(1, Math.round(wp.range/wp.spd)) : 0));
  const all=mountList(player.ship,player.x,player.y,playerSc(),flip,'primary',player.ang||0);
  let pts=all;
  if(all && all.length>=2 && ms) pts=all.filter(function(p,i){ return i % ms.of === ms.bank; });
  // One bolt per barrel, unless the gun throws a cone - then the volley's
  // damage is shared out over the pellets and each barrel throws the lot.
  const n=wp.pellets||1;
  // A fast round is drawn longer, so its hit test spans what it flies.
  // v209: TEMPO_K - the bolt flies faster for the same time, so it is
  // longer in the world as well (the same length on the screen as in v207)
  const vs=(ws&&ws.spd) ? ws.spd : wp.spd*TEMPO_K, bw=Math.round(Math.max(14*TEMPO_K, vs*1.3));
  function throwFrom(px, py, d){
    for(let k=0;k<n;k++){
      const ja = (n===1) ? a : a + (k/(n-1) - 0.5)*wp.spread
                               + (Math.random()-0.5)*(wp.spread/n);
      pBullets.push({x:px, y:py, x0:px, y0:py, vx:Math.cos(ja)*vs, vy:Math.sin(ja)*vs,
                     w:n>1?8:bw, h:3, dmg:d/n, f:wpnF(wp),
                     col:wp.col, glow:wp.glow, pLife:life,
                     fuse:wp.fuse ? Math.max(1, Math.round(wp.fuse/wp.spd)) : 0,
                     wpn:wp.key});
    }
  }
  if(pts&&pts.length){
    const d=ws ? ws.dmg : volleyTotal(all.length)*wp.dmg/pts.length;   // F202: per bolt
    for(const p of pts) throwFrom(p.x, p.y, d);
    STATS.shots++;
    return;
  }
  // No mounts for this hull: two muzzles offset in sprite space, turned
  // with the ship so the fallback lines up with the nose as well.
  const {x,y}=player;
  throwFrom(x+30*nx+4*ny, y+30*ny-4*nx, volleyDmg(2)*wp.dmg);
  throwFrom(x+30*nx-4*ny, y+30*ny+4*nx, volleyDmg(2)*wp.dmg);
  STATS.shots++;}
// With no angle given this behaves as before, which is what capital ship
// turrets still rely on. Small ships pass a direction. scatter widens the
// spread and is what a ship with its sensors shot out fires like.
function eSmall(ex,ey,fac,ang,spd,dmg,scatter){
  const s=Math.max(spd||EBULLET_SPD, PROJ_MIN*TEMPO_K);   // v212: no slower than the ships
  const sc=scatter||1;
  if(ang==null){
    eBullets.push({x:ex,y:ey,vx:-s,vy:(Math.random()-.5)*1.8*sc*TEMPO_K,w:8,h:4,big:false,faction:fac||'ntf',dmg:dmg});
    return;
  }
  eBullets.push({x:ex,y:ey,vx:Math.cos(ang)*s,vy:Math.sin(ang)*s,w:8,h:4,big:false,faction:fac||'ntf',dmg:dmg});}
// The heavy round. With an angle it leaves towards the target like every
// other turret shot; without one it keeps the old slow drift to the left.
function eBig(ex,ey,fac,ang){
  if(ang==null){
    eBullets.push({x:ex,y:ey,vx:-pSpd(2.5)*TEMPO_K,vy:(Math.random()-.5)*1.2*TEMPO_K,w:12,h:12,big:true,faction:fac||'ntf'});
    return;
  }
  eBullets.push({x:ex,y:ey,vx:Math.cos(ang)*pSpd(2.5)*TEMPO_K,vy:Math.sin(ang)*pSpd(2.5)*TEMPO_K,w:12,h:12,big:true,faction:fac||'ntf'});}
function eSpread(ex,ey,fac){const base=Math.atan2(player.y-ey,player.x-ex);
  for(const da of[-0.35,-0.175,0,0.175,0.35]){const a=base+da;
    eBullets.push({x:ex,y:ey,vx:Math.cos(a)*pSpd(2.2)*TEMPO_K,vy:Math.sin(a)*pSpd(2.2)*TEMPO_K,w:6,h:6,big:false,
      faction:fac||'ntf'});}}


// ── SMALL SHIP FLIGHT ────────────────────────────────────────
// Fighters and bombers fly by heading: they turn towards where they want
// to go and always move along their nose. They no longer run off the left
// edge, so a wave now ends when it is destroyed, not when it has driven
// past. To stop the whole wave piling onto one point, only a few are ever
// cleared to run in. The rest hold their own preferred distance and shoot
// from there.
function isSmallEnemy(e){
  return (e.type==='fighter'||e.type==='bomber') && !e.dead && !(e.warp>0);
}
// Own side, used for separation and for handing out attack slots.
function sideOf(e){ return e.side==='ally' ? allies : enemies; }

// Nearest enemy ship of a different faction. Only asked while waveFeud is
// on, and it deliberately ignores non-combatants: a Shivan wing tearing
// into a Vasudan freighter instead of the Vasudan fighters would read as
// confusion rather than as a second war.
function nearestFoe(e){
  let best=null, bd=Infinity;
  for(const o of enemies){
    if(o===e || o.dead || o.warp>0 || o.warpOut>0) continue;
    if(o.type!=='fighter' && o.type!=='bomber' && !isLargeShip(o)) continue;
    if(!o.faction || o.faction===e.faction) continue;
    const d=(o.x-e.x)*(o.x-e.x)+(o.y-e.y)*(o.y-e.y);
    if(d<bd){ bd=d; best=o; }
  }
  return best;
}

function nearestOf(list, e, want){
  let best=null, bd=Infinity;
  // In disguise (M78) our wingmen hold fire, and nobody looks for them.
  if(coverHolds() && list===enemies && e.side==='ally') return null;
  for(const o of list){
    if(o.dead || o.warp>0 || o.warpOut>0 || o.type==='asteroid') continue;
    if(o.hidden) continue;                       // F173: nobody sees her
    // F174 (M40, Silvio: "Muss von allen Schiffen ignoriert werden"): the
    // Ratna is nobody's target - stray fire may still find her.
    if(o.ignored) continue;
    if(o.disguised && coverHolds()) continue;
    if(want==='large' && !isLargeShip(o)) continue;
    if(want==='small' && !isSmallShip(o)) continue;
    if(want==='bomber' && o.type!=='bomber') continue;
    if(list===enemies && playerOnly(o)) continue;
    // The same things nearestEnemy() leaves alone: scenery that cannot
    // be hurt, and ships that are only there to be scanned or taken.
    if(list===enemies && ((o.invuln && !o.shieldShow) || escortSpares(o))) continue;
    const d=(o.x-e.x)*(o.x-e.x)+(o.y-e.y)*(o.y-e.y);
    if(d<bd){bd=d;best=o;}
  }
  return best;
}

// How many small craft may work the same capital ship. Without this every
// bomber in the wave picks the one escort and stacks on it, which is what
// made a called cruiser evaporate. Applies to both sides, so an allied
// bomber wing spreads across enemy capitals in the same way.
const FOCUS_MAX = 2;
function focusCount(target, side, self){
  let n=0;
  const list = side==='ally' ? allies : enemies;
  for(const o of list){
    if(o===self || o.dead) continue;
    if(o.type!=='fighter' && o.type!=='bomber') continue;
    if(o.focusOn===target) n++;
  }
  return n;
}
// Picks target unless it is already crowded, in which case the next best
// from the same list is used.
function claimTarget(e, first, list, want){
  if(first && focusCount(first, e.side, e) < FOCUS_MAX){ e.focusOn=first; return first; }
  let best=null, bd=Infinity;
  for(const o of list){
    if(o===first || o.dead || o.warp>0 || o.warpOut>0 || o.type==='asteroid') continue;
    if(want==='large' && !isLargeShip(o)) continue;
    if(focusCount(o, e.side, e) >= FOCUS_MAX) continue;
    const d=(o.x-e.x)*(o.x-e.x)+(o.y-e.y)*(o.y-e.y);
    if(d<bd){bd=d;best=o;}
  }
  if(best){ e.focusOn=best; return best; }
  // Nothing free. Returning first anyway would defeat the whole limit, which
  // is exactly what happens when there is only one escort on the field, so
  // the caller sends this one somewhere else instead.
  e.focusOn=null; return null;
}

// Enemy bombers go for escorts, enemy fighters for the player. Escort
// bombers go for enemy capital ships, escort fighters for whatever is
// threatening the player, nearest first.
// ── PTAH (v170) ─────────────────────────────────────────────
// The Ptah is a stealth fighter: nothing holds her - not gunners, not
// beams, not fighters - except for a few seconds after she fires
// (Silvio). Enemy small craft that cannot see her patrol instead, and a
// patrol point is no target to shoot at.
const PTAH_HULL = 'fiptah';
const PTAH_SEEN = 300;          // steps she stays visible after a shot
function playerSeen(){
  // In disguise nobody looks for her - until her cover is blown (v177).
  if(waveDisguise && !disguiseBlown) return false;
  if(player.ship !== PTAH_HULL) return true;
  return fc - (player.lastShot||-1e9) < PTAH_SEEN;
}
function unseenTarget(e){
  if(playerSeen()) return player;
  const a = nearestOf(allies, e, 'any');
  if(a) return a;
  if(!e.wpt || Math.hypot(e.wpt.x-e.x, e.wpt.y-e.y) < 60 || --e.wptT <= 0){
    e.wpt = {x: MW*(0.35+Math.random()*0.55), y: HUD_H+50+Math.random()*(MH-HUD_H-100), pseudo:true};
    e.wptT = 500;
  }
  return e.wpt;
}
// F210 (Silvio 16.12.: "Sie sollen nicht drauf schießen"): whatever way a
// small craft of ours came by her target (order, guard, protect), a ship that
// is to be taken or that is spared is never it.
function smallTarget(e){
  const t = smallTarget0(e);
  if(e.side === 'ally' && t && t !== e && t !== player && t.side !== 'ally' && enemies.includes(t) && escortSpares(t)){
    // F240 (M4): on guard she falls back on her ship, not on the nearest foe anywhere
    if(e.bef && e.bef.t==='guard'){ const g = guardStay(e); if(g) return g; }
    return nearestOf(enemies, e, 'small') || nearestOf(enemies, e, 'any') || e;
  }
  return t;
}
const GUARD_STAY_R = 1.5;      // x fire range around the guarded ship
// A guarding fighter breaks off a foe who has drawn her away from her ship.
function guardNear(e, t){
  if(e.type==='bomber' || !e.bef || e.bef.t!=='guard') return true;
  const g = e._guard;
  if(!g || g === player || g.dead || g.side !== 'ally') return true;
  const R = GUARD_STAY_R*fireRange();
  return (t.x-g.x)*(t.x-g.x) + (t.y-g.y)*(t.y-g.y) <= R*R;
}
function guardStay(e){
  const g = e._guard;
  if(!g || g === player || g.dead || g.warpOut > 0 || g.side !== 'ally') return null;
  // FS1 round 6 (M27): two wings told to guard each other (Beta and Gamma of
  // the original) have no fixed point between them - each took its place
  // beside the other and the whole group drifted off the field. They fight
  // the nearest small foe and hold around the spot they are at.
  if(isSmallShip(g) && g.bef && g.bef.t === 'guard' && evIds(g.bef.z).indexOf(e.uid) >= 0){
    const f = nearestOf(enemies, e, 'small');
    if(f) return f;
    if(!e._gP) e._gP = {x: Math.max(0.1*MW, Math.min(0.9*MW, e.x)), y: Math.max(HUD_H + 0.1*MH, Math.min(0.9*MH, e.y))};
    if(e._gA == null) e._gA = Math.random()*Math.PI*2;
    return {x: e._gP.x + Math.cos(e._gA)*0.5*fireRange(), y: e._gP.y + Math.sin(e._gA)*0.5*fireRange(), pseudo:true};
  }
  const R = GUARD_STAY_R*fireRange();
  let best = null, bd = R*R;
  for(const o of enemies){
    if(o.dead || o.warp>0 || o.warpOut>0 || o.hidden || o.ignored || !isSmallShip(o)) continue;
    if(escortSpares(o) || playerOnly(o)) continue;
    const d = (o.x-g.x)*(o.x-g.x) + (o.y-g.y)*(o.y-g.y);
    if(d < bd){ bd = d; best = o; }
  }
  if(best) return best;
  if(e._gA == null) e._gA = Math.random()*Math.PI*2;
  const img = IMGS[g.img];
  const r = (img ? Math.max(img.width, img.height)*g.sc/2 : 100) + 0.5*fireRange();
  return {x: g.x + Math.cos(e._gA)*r, y: g.y + Math.sin(e._gA)*r, pseudo:true};
}
function smallTarget0(e){
  // F202: a 'chase' order names her target (GRUNDREGELN 6).
  if(e.bef && e.bef.t==='chase' && typeof ordTarget==='function'){ const _ot = ordTarget(e);
    // F238 (M32): her bombs go where her run goes - into the reactor she works at
    if(_ot && _ot.reactorOnly && e.side==='ally' && e.type==='bomber') e.focusOn = _ot;
    if(_ot) return _ot; }
  // F202 (GRUNDREGELN 6): our small craft protect the blue-marked ships.
  if(e.side==='ally' && typeof protTarget==='function' && !(e.bef && e.bef.t==='chase')){ const _pt = protTarget(e); if(_pt && guardNear(e, _pt)) return _pt; }
  // F210 (Silvio 16.12.2026, M5: "Da waere es besser, wenn sie in ihrer Naehe
  // bleiben"): a fighter guarding a ship of ours stays with her. Nobody on
  // her: the nearest small foe close to her, else a place at her side.
  if(e.side==='ally' && e.type!=='bomber' && e.bef && e.bef.t==='guard'){
    const _g = guardStay(e);
    if(_g) return _g;
  }
  if(e.side==='ally'){
    // F163: nothing left to fight and the node is open - they make for it.
    const _nq = (typeof nodeRunPoint === 'function') ? nodeRunPoint() : null;
    if(_nq && !e.drone) return _nq;
    if(e.type==='bomber'){
      // FS1 round 6 (M27, M28): a bomber guarding a ship of ours stays with
      // her like a fighter does. She used to leave her for the nearest large
      // foe and with nobody to go for she flew straight out of the field.
      if(e.bef && e.bef.t==='guard'){ const _g = guardStay(e); if(_g) return _g; }
      const big = nearestOf(enemies, e, 'large');
      if(big){
        // A boss takes every bomber we have (the Lucifer's reactors, M75).
        if(big.type==='boss'){ e.focusOn = big; return big; }
        const got = claimTarget(e, big, enemies, 'large');
        if(got) return got;
      }
      e.focusOn=null;
      return nearestOf(enemies, e, 'small') || e;
    }
    // A scrambled screen goes for the bombers it was scrambled against,
    // otherwise it latches onto the nearest fighter and the bombers get
    // their run in unopposed.
    if(e.intercept){
      const bmb = nearestOf(enemies, e, 'bomber');
      if(bmb) return bmb;
    }
    const _ns = nearestOf(enemies, e, 'small');
    if(_ns) return _ns;
    const _na = nearestOf(enemies, e, 'any');
    // FS1 round 6 (M27, Delta): on guard with nothing small left she does not
    // go and finish off a ship that is already crippled - she stays with the
    // player. To sink it is not her order.
    if(_na && e.bef && e.bef.t==='guard' && e._guard === player && !isSmallShip(_na) &&
       typeof hasSubsystems === 'function' && hasSubsystems(_na) && (!subOK(_na, 'engines') || !subOK(_na, 'weapons'))){
      if(e._gA == null) e._gA = Math.random()*Math.PI*2;
      return {x: player.x + Math.cos(e._gA)*0.6*fireRange(), y: player.y + Math.sin(e._gA)*0.6*fireRange(), pseudo:true};
    }
    return _na || e;
  }
  // Hostile factions at each other's throats. Out of the Dark, Into the
  // Night is the first of them: the unknowns cut into the Vasudans before
  // they ever look at the player. Off by default, so nothing changes in
  // the endless mode.
  if(waveFeud){
    const foe = nearestFoe(e);
    if(foe){ e.focusOn=null; return foe; }
  }
  // F185 (Silvio, 10.12.2026: "Viel zu tough" - the convoys of M46 and M47
  // got through untouched): a hunt naming several ships with '+' takes its
  // bombers too, each hunter on the nearest of them. Missions with one id
  // keep their bombers on our big ships, as before.
  if(e.hunter && waveHunt && waveHunt.indexOf('+') >= 0){
    const h = huntNearest(e);
    if(h){ e.focusOn=null; return h; }
  }
  if(e.type==='bomber' && allies.length){
    // F184 (M45, Silvio: the wingmen were shot down by bomber after bomber
    // while only two of them went for the Krios): a ship of ours marked
    // allBombers draws every enemy bomber, the way a boss draws ours.
    for(const o of allies) if(o.allBombers && !o.dead && !(o.warp>0) && o.rollT == null){ e.focusOn = o; return o; }
    const best = nearestOf(allies, e, 'large');
    if(best){
      const got = claimTarget(e, best, allies, 'large');
      if(got) return got;
      // Escort already has its two attackers: this one goes for the player
      // rather than joining the queue.
      e.focusOn=null;
      return unseenTarget(e);
    }
    const any = nearestOf(allies, e, 'any');
    if(any){ e.focusOn=null; return any; }
  }
  // Jaeger mit Auftrag gehen auf ihr Ziel, solange es lebt.
  if(waveHunt && e.hunter){
    const h = waveHunt.indexOf('+') < 0 ? byId(waveHunt)[0] : huntNearest(e);
    if(h){ e.focusOn=null; return h; }
  }
  // F184 (Silvio, 10.12.2026, card "Aufteilen"): about half of the enemy
  // fighters go for our wingmen and escorts instead of the player, as in
  // FreeSpace. Until then every enemy fighter went for the player, and
  // with our wingmen gone the player stood alone against every wave. Each
  // fighter chooses once; at most FOCUS_MAX on one of ours.
  if(e.type==='fighter' && playerSeen()){
    if(e.packAlly == null) e.packAlly = Math.random() < ALLY_SHARE_NOW;
    if(e.packAlly){
      const cur = e.focusOn;
      if(cur && cur.side==='ally' && allyTargetOk(cur) && allies.indexOf(cur) >= 0) return cur;
      let best=null, bd=Infinity;
      for(const o of allies){
        if(!allyTargetOk(o) || focusCount(o, e.side, e) >= FOCUS_MAX) continue;
        const d=(o.x-e.x)*(o.x-e.x)+(o.y-e.y)*(o.y-e.y);
        if(d<bd){bd=d;best=o;}
      }
      if(best){ e.focusOn=best; return best; }
    }
  }
  e.focusOn=null;
  return unseenTarget(e);
}
const ALLY_TARGET_SHARE = 0.5;
// A mission may raise it ('allyShare', M53: Silvio, 13.12.2026, "die anderen Gegner gehen zu aggressiv auf mich los").
let ALLY_SHARE_NOW = ALLY_TARGET_SHARE;
// F185: the nearest ship of a hunt list ('A+B+C') still in the field.
function huntNearest(e){
  let h = null, bd = Infinity;
  for(const id of waveHunt.split('+')) for(const o of byId(id)){
    if(o.dead || o.warp>0 || o.warpOut>0 || o.invuln || o.scenery) continue;
    const d=(o.x-e.x)*(o.x-e.x)+(o.y-e.y)*(o.y-e.y);
    if(d<bd){ bd=d; h=o; }
  }
  return h;
}
// One of ours an enemy fighter may pick (F184): in the field, out of her
// vortex, not scenery, not untouchable, not hidden or ignored.
function allyTargetOk(o){
  return !!o && !o.dead && !(o.warp>0) && !(o.warpOut>0) && o.type!=='asteroid' &&
         !o.hidden && !o.ignored && !o.invuln && !o.scenery && !o.noTarget && o.rollT == null;
}

// Hands out the attack slots. Whoever is closest to its target gets to go
// in, which keeps the runs coming from a sensible direction.
function assignAttackRoles(list){
  const smalls=[];
  for(const e of (list||enemies)) if(isSmallEnemy(e) && !e.drone) smalls.push(e);   // v275: drones do not attack
  let n=0;
  for(const e of smalls) if(e.role==='attack') n++;
  if(n>=ATTACK_QUOTA) return;
  const cand=[];
  for(const e of smalls){
    if(e.role==='attack') continue;
    const t=smallTarget(e);
    cand.push({e:e, d:(t.x-e.x)*(t.x-e.x)+(t.y-e.y)*(t.y-e.y)});
  }
  cand.sort(function(a,b){return a.d-b.d;});
  for(let i=0;i<cand.length && n<ATTACK_QUOTA;i++){
    cand[i].e.role='attack'; cand[i].e.passT=0; n++;
  }
}

// One step of flight for one small ship. Returns nothing, edits in place.
// Flight of fighters and bombers (v162: smoother, Silvio).
//   - the turn itself builds up and dies away (FLY_TURN_ACC), no snapping;
//   - speed changes gradually: slower in hard turns, full on an attack
//     run, a little more through the pass, cruising when holding station;
//   - a run goes in beside the target, not at its middle, and carries on
//     well past it, so ships come round in wide loops instead of piling up;
//   - wingmen hold a slot beside their leader while he is not on a run;
//   - a ship that is hit jinks sideways for a moment.
// v166 (Silvio: small craft more aggressive, turning on their target
// rather than wandering): turns build faster, passes are shorter.
const FLY_TURN_ACC = 0.35;       // share of the turn rate gained per step (0.22 in v162)
const FLY_ACC      = 0.022;      // share of full speed gained or lost per step
const FLY_CRUISE   = 0.82;       // speed while holding station
const FLY_PASS     = 1.08;       // speed through the pass
const FLY_SLIDE    = 0.03;       // v212: share of the wanted velocity taken per step (demo: 3/s)
const RUN_OFF_MIN = 26, RUN_OFF_MAX = 48;   // how far beside the target a run goes in
const RUN_SIDE_D = 150;          // inside this the run starts to slide beside the target (v166)
const JINK_T = [30, 55], JINK_CD = 130;     // evasion, in steps (45-80 / 110 before v166)
const JINK_P = {fighter:0.65, bomber:0.3};
const FORM_BACK = 30, FORM_SIDE = 28;      // slot behind and beside the leader
function wingLeader(e){
  if(!e.wing) return null;
  for(const o of sideOf(e)){
    if(o.wing!==e.wing || o.dead || o.warp>0 || o.warpOut>0 || !isSmallEnemy(o)) continue;
    return o===e ? null : o;
  }
  return null;
}
function wingSlot(e){
  let k=0;
  for(const o of sideOf(e)){
    if(o.wing!==e.wing || o.dead || !isSmallEnemy(o)) continue;
    if(o===e) return k;
    k++;
  }
  return k;
}
// ── STRAFING RUNS ON LARGE SHIPS (v179, Silvio) ──────────────
// Against a large hull a fighter or bomber no longer holds station and
// circles it, firing a single shot each time its nose swings past. It
// flies runs: in at a point on the hull picked for the run, guns going the
// whole way in, then on over and past it, a turn well clear, and the next
// run at another point. The guns fire in a stream (bigTarget in smallFire).
const BIG_RUN_U = 0.36;          // the run aims along the hull, +- this share of its length
const BIG_BREAK = 30;            // this close to the aim point the run is delivered
const BIG_PASS_FI = 55, BIG_PASS_BO = 80;   // steps straight on after a run
const BIG_TURN_WIDE = 0.55;      // share of its turn rate used coming round
// Clear of a hull: half its length and a margin, from its centre.
function bigClear(t){ const img = IMGS[t.img]; return (img ? img.width*t.sc*0.5 : 60) + 90; }
function bigTarget(t){
  return !!t && t!==player && !t.pseudo && !isSmallShip(t) && t.type!=='asteroid' && !!IMGS[t.img];
}
// F164 (v399, Silvio 2.12.2026: "Delta schiesst zwar auf die Lucifer, aber
// nicht auf die Reaktoren. [...] Delta muss die Reaktoren ins Ziel nehmen").
// On a hull where only a reactor can be hurt, the run goes AT a reactor and
// not at a random point along her side: a ship takes one and stays with it
// until it falls, so its guns and its bomb work the same one instead of
// spreading over five. Kept on the ship, so a wing of four spreads itself
// over the reactors rather than piling onto the same one.
function aimReactor(e, t){
  if(!t || !t.reactorOnly || !t.reactors) return null;
  if(e.aimReactor && !e.aimReactor.dead && t.reactors.indexOf(e.aimReactor) >= 0)
    return e.aimReactor;
  const live = t.reactors.filter(function(q){ return !q.dead; });
  if(!live.length){ e.aimReactor = null; return null; }
  // The one fewest of ours are already working, nearest first among those.
  let best = null, bn = Infinity, bd = Infinity;
  for(const q of live){
    let n = 0;
    for(const a of allies) if(a !== e && a.aimReactor === q) n++;
    const p = reactorPos(t, q);
    const d = (p.x-e.x)*(p.x-e.x) + (p.y-e.y)*(p.y-e.y);
    if(n < bn || (n === bn && d < bd)){ best = q; bn = n; bd = d; }
  }
  e.aimReactor = best;
  return best;
}
// Where a small ship aims on its target: a reactor where that is the only
// thing that can be hurt, the hull's middle everywhere else.
function aimPointOn(e, t){
  const r = aimReactor(e, t);
  if(r) return reactorPos(t, r);
  // F221 (M21, Gamma): a 'chase' order may name a subsystem (bef.sub) - the
  // craft aims at it as long as it works, then at the hull.
  if(e && e.bef && e.bef.t === 'chase' && e.bef.sub && t && t.subs && String(e.bef.z||'').split('+').indexOf(t.uid) >= 0){
    for(const s of t.subs) if(s.id === e.bef.sub && !s.dead){ const p = subPos(t, s); p.eng = true; return p; }
  }
  // F210 (Silvio: "Bei einem Disable-Auftrag koennen sie genauso versuchen es
  // zu disablen"): on a ship marked to disable ours aim at her engines.
  if(e && e.side === 'ally' && t && t.subs && objMark(t) === 'disable'){
    for(const s of t.subs) if(s.id === 'engines' && !s.dead){ const p = subPos(t, s); p.eng = true; return p; }
    const _dz = disarmOpen(t);     // F215: then an open order on her guns
    if(_dz) for(const s of t.subs) if(s.id === _dz && !s.dead){ const p = subPos(t, s); p.eng = true; return p; }
  }
  return t;
}
function runPoint(e, t){
  // A reactor is the run's own point - no offset along her side.
  const rr = aimReactor(e, t);
  if(rr) return reactorPos(t, rr);
  const img = IMGS[t.img], L = img.width*t.sc, a = t.ang || 0;
  const u = e.runU * L;
  return {x: t.x + Math.cos(a)*u, y: t.y + Math.sin(a)*u};
}
function flySmall(e){
  const t=smallTarget(e);
  e._tgt = t;                       // F202: who she is after (protAttackers)
  // v323 (M21): a small craft taken out of the fight (kulisse) stays where
  // she is. Scenery only stopped her firing, not her flying, so the
  // captured Dragon kept dogfighting and the Charon chased her about.
  if(e.scenery){ e.cs = 0; e.vx = 0; e.vy = 0; return t; }
  const big = bigTarget(t) && !ramsOnContact(e);
  // F246: a kamikaze never waits for an attack slot
  if(e.kami && e.role!=='attack' && bigTarget(t)){ e.role='attack'; e.passT=0; }
  if(big && e.role!=='attack'){ e.role='attack'; e.passT=0; e.runU=null; }
  if(big && e.runU==null) e.runU = (Math.random()*2-1)*BIG_RUN_U;
  const rp = big ? runPoint(e, t) : t;
  const dx=rp.x-e.x, dy=rp.y-e.y;
  const d=Math.sqrt(dx*dx+dy*dy)||0.001;
  let wx, wy;                       // where it wants to go, unnormalised
  let want = FLY_CRUISE;            // speed it wants, against its full speed
  let turnMul = 1;                  // below 1: a wider turn than it could fly
  // Evasion: hit, it throws itself sideways for a moment.
  if(e.jinkReq){
    e.jinkReq=false;
    if(!(e.jinkT>0) && !(e.jinkCd>0) && !ramsOnContact(e) && Math.random()<(JINK_P[e.type]||0.4)){
      e.jinkT=JINK_T[0]+((Math.random()*(JINK_T[1]-JINK_T[0]))|0);
      e.jinkS=Math.random()<0.5?-1:1;
    }
  }
  if(e.jinkCd>0) e.jinkCd--;
  const lead = (e.role!=='attack') ? wingLeader(e) : null;
  const _ms = ramsOnContact(e) ? null : abThreat(e);   // F240: a missile is about to reach her
  // Out of a blast zone before anything else (v170).
  const _dz = (DANGER.length && !ramsOnContact(e)) ? dangerNear(e) : null;
  if(_dz){
    wx = (e.x - _dz.x) || 1; wy = (e.y - _dz.y) || 0;
    want = FLY_PASS * 1.1;
  } else if(_ms){
    const q = abFlee(e, _ms); wx = q.x; wy = q.y; want = 1;
  } else if(lead && lead.role!=='attack' && !(e.jinkT>0)){
    // In formation: a slot behind and beside the leader, alternating sides.
    const k = wingSlot(e), row = 1 + ((k-1)>>1), side = (k%2) ? 1 : -1;
    const hx = Math.cos(lead.head||0), hy = Math.sin(lead.head||0);
    const px = lead.x - hx*FORM_BACK*row - hy*FORM_SIDE*row*side;
    const py = lead.y - hy*FORM_BACK*row + hx*FORM_SIDE*row*side;
    const fx = px-e.x, fy = py-e.y, fd = Math.hypot(fx, fy);
    if(fd < 10){ wx = hx; wy = hy; }
    else { wx = fx/fd + hx*0.5; wy = fy/fd + hy*0.5; }
    // Keeps up: faster when behind its slot, slower when ahead of it.
    const along = fx*hx + fy*hy;
    want = Math.max(0.55, Math.min(1.15, ((lead.cs||lead.spd*FLY_CRUISE)/(e.spd||1)) + along/90));
  } else if(e.role==='attack'){
    if(e.passT>0){
      // Flying through after a run. Braking on top of the target is what
      // made everything cluster, so it keeps going and comes back around.
      // Past a large hull it keeps going until it is well clear of it, so
      // the turn back happens out in the open, not over the ship.
      if(!(big && e.passT===1 && Math.hypot(t.x-e.x, t.y-e.y) < bigClear(t))) e.passT--;
      wx=Math.cos(e.head); wy=Math.sin(e.head);
      want=FLY_PASS;
      if(e.passT===0){ e.role = big ? 'attack' : 'stand'; e.runOff=0; e.runU=null; e.comeRound = big; }
    } else if(big){
      // A run at a large hull: straight at the point, through, and on.
      // Coming round for it, the turn is a wide one.
      if(e.comeRound){
        let ang = Math.atan2(dy, dx) - e.head;
        while(ang> Math.PI) ang-=Math.PI*2;
        while(ang<-Math.PI) ang+=Math.PI*2;
        if(Math.abs(ang) < 0.35) e.comeRound = false;
        else turnMul = BIG_TURN_WIDE;
      }
      if(d < BIG_BREAK){
        e.passT = (e.type==='fighter') ? BIG_PASS_FI : BIG_PASS_BO;
        wx=Math.cos(e.head); wy=Math.sin(e.head);
        want=FLY_PASS;
      } else {
        wx=dx/d; wy=dy/d;
        want=1;
      }
    } else if(d<ATTACK_BREAK && !ramsOnContact(e)){
      // Ein Rammkurs bricht nicht ab. Der Durchflug ist richtig fuer einen
      // Bomber, der seine Last los ist, und falsch fuer einen, dessen
      // ganzer Zweck der Aufprall ist: sowohl die Aufprallpruefung als auch
      // der gelbe Doppelwinkel verlangen passT gleich null, also verschwand
      // die Warnung genau in dem Augenblick, in dem er ueber dem Rumpf war.
      // Fighters break off short and turn straight back in; a bomber
      // clears out further before it comes round again.
      e.passT=(e.type==='fighter') ? ATTACK_PASS_FI : ATTACK_PASS;
      wx=Math.cos(e.head); wy=Math.sin(e.head);
      want=FLY_PASS;
    } else {
      // The run goes in beside the target, at a side picked once per run.
      // Rammers go straight for it.
      if(!e.runOff && !ramsOnContact(e))
        e.runOff=(Math.random()<0.5?-1:1)*(RUN_OFF_MIN+Math.random()*(RUN_OFF_MAX-RUN_OFF_MIN));
      // v166: nose straight on the target for the run in, so the attack
      // reads as one; only the last stretch slides beside it, so it passes
      // instead of ramming. Before, the whole approach aimed beside the
      // target and only the end straightened up - which looked aimless.
      const off = (d < RUN_SIDE_D && d > ATTACK_BREAK) ? (e.runOff||0)*(1 - (d-ATTACK_BREAK)/(RUN_SIDE_D-ATTACK_BREAK)) : 0;
      const ax = dx - dy/d*off, ay = dy + dx/d*off, ad = Math.hypot(ax, ay)||0.001;
      wx=ax/ad; wy=ay/ad;
      want=1;
    }
  } else {
    // Holding station: close in or back off until the preferred distance
    // is reached, and drift sideways around the target while there.
    const rx=dx/d, ry=dy/d;
    const k=Math.max(-1,Math.min(1,(d-e.prefD)/STAND_BAND));
    const tang=1-Math.abs(k)*0.6;
    wx=rx*k - ry*e.orbit*tang;
    wy=ry*k + rx*e.orbit*tang;
  }
  // Separation, so two ships with the same idea do not end up in the same
  // pixel. Same principle as separateCapitals, smaller radius.
  let spx=0, spy=0;
  for(const o of sideOf(e)){
    if(o===e || !isSmallEnemy(o)) continue;
    const sx=e.x-o.x, sy=e.y-o.y;
    const s2=sx*sx+sy*sy;
    if(s2>0.01 && s2<SEP_R*SEP_R){
      const sd=Math.sqrt(s2), f=(1-sd/SEP_R)*SEP_F;
      wx+=sx/sd*f; wy+=sy/sd*f;
      spx+=sx/sd*f; spy+=sy/sd*f;
    }
  }
  // Normalise first. Adding the edge to a wish of arbitrary length was
  // what let the two cancel out at the boundary.
  const wl=Math.sqrt(wx*wx+wy*wy);
  if(wl>0.0001){ wx/=wl; wy/=wl; } else { wx=0; wy=0; }
  // Edge pressure on a square ramp: gentle at the margin, overwhelming at
  // the boundary itself.
  if(e.x<WX0+EDGE_M){ const u=1-(e.x-WX0)/EDGE_M; wx += u*u*EDGE_F; }
  else if(e.x>WX1-EDGE_M){ const u=1-(WX1-e.x)/EDGE_M; wx -= u*u*EDGE_F; }
  if(e.y<WY0+EDGE_M){ const u=1-(e.y-WY0)/EDGE_M; wy += u*u*EDGE_F; }
  else if(e.y>WY1-EDGE_M){ const u=1-(WY1-e.y)/EDGE_M; wy -= u*u*EDGE_F; }
  // Nothing sensible left to want: head for the middle rather than freeze.
  if(wx*wx+wy*wy < 0.0004){ wx=MW*0.5-e.x; wy=(HUD_H+MH)*0.5-e.y; }
  // Jinking: most of the wish goes sideways for a moment.
  if(e.jinkT>0){
    e.jinkT--;
    const px=-Math.sin(e.head)*e.jinkS, py=Math.cos(e.head)*e.jinkS;
    wx=wx*0.35+px*0.9; wy=wy*0.35+py*0.9;
    want=Math.max(want, 1.05);
    if(e.jinkT===0) e.jinkCd=JINK_CD;
  }
  // Turn towards the wish, then move along the nose. The turn builds up
  // and dies away instead of snapping to full rate.
  let df=0;
  if(wx*wx+wy*wy > 0.0001){
    df=Math.atan2(wy,wx)-e.head;
    while(df> Math.PI) df-=Math.PI*2;
    while(df<-Math.PI) df+=Math.PI*2;
  }
  const tr=e.turn*turnMul;
  const tw=Math.max(-tr,Math.min(tr,df));
  e.tv=(e.tv||0);
  e.tv+=Math.max(-e.turn*FLY_TURN_ACC,Math.min(e.turn*FLY_TURN_ACC,tw-e.tv));
  e.head+=e.tv;
  if(e.head> Math.PI) e.head-=Math.PI*2;
  else if(e.head<-Math.PI) e.head+=Math.PI*2;
  // Speed: slower in a hard turn, and it never jumps.
  want*=1-0.3*Math.min(1, Math.abs(df)/1.2);
  if(e.cs==null) e.cs=e.spd*want;
  const abk=abAi(e, d, df, t);          // F240: 1, or her burner's speed
  if(abk>1) want=1;
  const ws=e.spd*want*abk, ca=e.spd*FLY_ACC*(e._abOn!=null ? (e._abEdge && e.cs>e.spd ? 10 : 3) : 1);
  e.cs+=Math.max(-ca,Math.min(ca,ws-e.cs));
  // v212 (Silvio, as the demo): the path follows the nose with a lag of
  // about a third of a second, so she slides through her turns instead of
  // snapping round
  if(e.vx==null || !isFinite(e.vx)){ e.vx=0; e.vy=0; }
  e.vx+=(Math.cos(e.head)*e.cs-e.vx)*FLY_SLIDE; e.vy+=(Math.sin(e.head)*e.cs-e.vy)*FLY_SLIDE;
  // Drop thrust that only pushes into the clamp. The component along the
  // boundary is kept, so a ship that arrives nose first slides clear
  // while its turn comes round instead of grinding against the glass.
  const bnd=shipBound(e);
  if(e.x<=WX0+bnd && e.vx<0) e.vx=0;
  else if(e.x>=WX1-bnd && e.vx>0) e.vx=0;
  if(e.y<=WY0+bnd && e.vy<0) e.vy=0;
  else if(e.y>=WY1-bnd && e.vy>0) e.vy=0;
  // Direct sidestep, capped. Two ships closing head on cover more ground
  // in one step than either can steer away, so steering alone lets them
  // pass straight through one another.
  const sl=Math.sqrt(spx*spx+spy*spy);
  if(sl>0.001){ const c=Math.min(SEP_PUSH,sl)/sl; e.x+=spx*c; e.y+=spy*c; }
  e.x+=e.vx; e.y+=e.vy;
  e.x=Math.max(WX0+bnd,Math.min(WX1-bnd,e.x));
  e.y=Math.max(WY0+bnd,Math.min(WY1-bnd,e.y));
  const pose=poseFor(e.head, e.flip);
  e.ang=pose.ang; e.flip=pose.flip;
  return t;
}

// Does the nose of a fighter or bomber point anywhere at a large hull? The
// hull is taken as an ellipse over the sprite, turned with the ship. Until
// v178 they only fired when the nose pointed at the centre, so bombers
// circled a destroyer and held fire most of the time (Silvio).
// Returns true when the line ahead meets the hull within range.
function noseOnHull(e, t, range){
  if(!t || t===player || isSmallShip(t) || t.type==='asteroid') return false;
  const img = IMGS[t.img]; if(!img) return false;
  const a = Math.max(8, img.width*t.sc*HULL_AIM_LEN), b = Math.max(8, img.height*t.sc*HULL_AIM_WID);
  const ta = t.ang || 0, ca = Math.cos(-ta), sa = Math.sin(-ta);
  const rx = e.x - t.x, ry = e.y - t.y;
  const px = rx*ca - ry*sa, py = rx*sa + ry*ca;
  const hx = Math.cos(e.head), hy = Math.sin(e.head);
  const dx = hx*ca - hy*sa, dy = hx*sa + hy*ca;
  // (px + dx s)^2/a^2 + (py + dy s)^2/b^2 = 1
  const A = dx*dx/(a*a) + dy*dy/(b*b);
  const B = 2*(px*dx/(a*a) + py*dy/(b*b));
  const C = px*px/(a*a) + py*py/(b*b) - 1;
  if(C <= 0) return true;                       // already over the hull
  const disc = B*B - 4*A*C;
  if(disc < 0) return false;
  const s = (-B - Math.sqrt(disc)) / (2*A);
  return s > 0 && s <= range;
}
const HULL_AIM_LEN = 0.45, HULL_AIM_WID = 0.38;   // share of the sprite's width / height
const HULL_BURST = 1/3;          // gun beat and damage per shot on a hull (v179)

// Guns only bear within a cone ahead, and the further out the target sits
// the wider the shot scatters. Against a large hull it is enough that the
// nose points at any part of it; then the guns fire straight ahead.
function smallFire(e, t){
  // Hit by an EMP: fire control is down for a while (v186).
  if(e.empT>0){ e.fT=12; return; }
  // No target: smallTarget() then hands back the ship itself, and a
  // lead angle onto its own position reads as dead ahead.
  if(!t || t===e || t.pseudo){ e.fT=12; return; }
  // F164: on a reactorOnly hull the guns hold on the same reactor the run
  // goes at - a bolt into her middle does nothing at all there.
  const ap = aimPointOn(e, t);
  const d=Math.hypot(ap.x-e.x, ap.y-e.y);
  if(d>fireRange()){ e.fT=12; return; }
  const onHull = (ap === t) && noseOnHull(e, t, fireRange());
  // On a large hull the guns fire a stream: three times as often, a third
  // of the damage each, the same weight of fire as before (v179).
  const rk = onHull ? HULL_BURST : 1;
  const aim = onHull ? e.head
            : ((ap === t) ? leadAngle(e.x, e.y, t, EBULLET_SPD)
                          : Math.atan2(ap.y-e.y, ap.x-e.x));
  if(!onHull){
    let off=aim-e.head;
    while(off> Math.PI) off-=Math.PI*2;
    while(off<-Math.PI) off+=Math.PI*2;
    // no bearing: looked at again soon - the trigger goes down as soon as
    // the target is in the cone (v202)
    if(Math.abs(off)>EFIRE_CONE){ e.fT=4; return; }
  }
  const spread=ESPREAD_NEAR+(ESPREAD_FAR-ESPREAD_NEAR)*Math.min(1,d/fireRange());
  // Escort bolts go into the player's list so they hit enemies, enemy
  // bolts into theirs. Otherwise the geometry is identical.
  // F164 (v400): the reactor this ship is holding travels with its bolts, so
  // the hit lands on that reactor and not where the bolt first touched a hull
  // two kilometres long - the same rule v253 gave a round sent at a subsystem.
  const aimR = (ap !== t && !ap.eng) ? e.aimReactor : null;
  const shot = e.side==='ally'
    ? function(x,y,a,d){ pBullets.push({x:x,y:y,vx:Math.cos(a)*EBULLET_SPD,vy:Math.sin(a)*EBULLET_SPD,
        w:11,h:4,dmg:d*2,ally:true,fac:e.faction,aimR:aimR}); }
    : function(x,y,a,d){
        // Ohne uebergebenen Winkel auf das naechste Ziel halten statt
        // stur nach links.
        if(a==null){
          const _t = (e.side==='ally') ? nearestEnemy(x,y) : capGunTarget(e);
          if(!_t) return;
          a = Math.atan2(_t.y-y, _t.x-x);
        }
        eSmall(x,y,e.faction,a,null,d);
        eBullets[eBullets.length-1].sm = true;   // a fighter's gun, see hullMul()
      };
  const pts=entMounts(e,'primary');
  // Hulls with a loadout fire its guns, each mount on its own beat.
  const lo=aiLoadout(e);
  if(lo && pts && pts.length){ e.fT=aiGunVolley(e, t, lo, pts, spread, onHull ? e.head : (ap.eng ? aim : null), 1); return; }
  if(pts&&pts.length){
    const dpb=eVolleyDmg(pts.length)*rk;
    for(const p of pts) shot(p.x,p.y, aim+(Math.random()*2-1)*spread, dpb);
  } else {
    const dpb=eVolleyDmg(e.type==='bomber'?2:1)*rk;
    shot(e.x,e.y, aim+(Math.random()*2-1)*spread, dpb);
    if(e.type==='bomber') shot(e.x,e.y, aim+(Math.random()*2-1)*spread, dpb);
  }
  sndAiShot(e.x, e.y);
  e.fT=Math.max(6, Math.round(e.fR*rk));
}

// ── TARGETING ────────────────────────────────────────────────
// Every ship belongs to a side. Until escorts exist,
// allies is empty and the player is the only unit on his side.
let allies = [];

// Transitional switch. true matches the design: a large turret
// holds fire when no capital ship is in range. Set to false
// it falls back to targeting the player, as it did before.
const LARGE_BEAM_HOLDS_FIRE = true;

function isSmallShip(o){
  return o.type==='fighter' || o.type==='bomber' || o.type==='sentry';
}
function isLargeShip(o){
  return o.type==='cruiser' || o.type==='corvette'
      || o.type==='destroyer' || o.type==='boss'
      // Eine Station ist ein Ziel fuer schwere Strahlen - unverwundbare
      // nehmen ohnehin keinen Schaden, aber beschossen werden sie.
      || o.type==='station';
}

// How large is the target for a beam hit test?
function targetRadius(o){
  if(o === player){
    const img=IMGS[player.ship];
    return img ? Math.max(14, img.height*playerSc()*0.38) : 18;
  }
  const img=IMGS[o.img];
  return img ? Math.max(16, img.height*o.sc*0.38) : 20;
}

// The Pegasus is a stealth fighter, so no targeting system can hold it.
// This covers everything that needs a lock: beam turrets, missiles and
// bombs. Ordinary bolts are aimed by eye and still hit, and guided rounds
// may still be launched in its direction, they simply fly straight after
// that. The hull is hard to pin down, not invulnerable.
const STEALTH_HULL = 'fipegasus';
function canLockOn(o){
  if(!o) return false;
  // F173 (M36, the Einstein): hidden from every sensor until revealed.
  if(o.hidden) return false;
  // Eine unverwundbare Station ist Kulisse. Auf sie zu halten sieht aus
  // wie ein Fehler und ist einer.
  if(o.invuln && !o.shieldShow) return false;
  // Neither side gets a lock in a nebula, and nobody gets one while the
  // storm has the sensors down. Guided rounds fall back to dumbfire.
  if(nebulaOn()) return false;
  if(empOut>0) return false;
  if(o === player) return player.ship !== STEALTH_HULL && playerSeen();
  // The NTF flies the Loki as a stealth fighter: nothing holds a lock on
  // one. Only on the enemy side - and only the lock. It stays in plain
  // sight; FreeSpace has no visual cloak and neither does this game.
  if(o.side==='enemy' && LOCKLESS_HULLS[o.img]) return false;
  return o.img !== STEALTH_HULL;
}
const LOCKLESS_HULLS = {filoki:true};

// All valid targets for one turret on ship e.
// ── AWACS (v165) ────────────────────────────────────────────
// In a nebula nothing holds a lock. A living AWACS of ours (the Charybdis)
// gives our anti-fighter beams the small craft inside her sensor circle,
// and only those (Silvio). The circle is drawn, faintly, so the player can
// see where the beams reach.
const AWACS_R = 300;
function awacsSees(o){
  if(!nebulaOn() || empOut>0) return false;
  for(const a of allies){
    if(!a.awacs || a.dead || a.warp>0 || a.warpOut>0) continue;
    if((o.x-a.x)*(o.x-a.x) + (o.y-a.y)*(o.y-a.y) <= AWACS_R*AWACS_R) return true;
  }
  return false;
}
function drawAwacsRings(){
  if(!nebulaOn()) return;
  for(const a of allies){
    if(!a.awacs || a.dead || a.warp>0) continue;
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.10*Math.sin(fc*0.05);
    ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 6]); ctx.lineDashOffset = -(fc*0.3);
    ctx.beginPath(); ctx.arc(a.x, a.y, AWACS_R, 0, Math.PI*2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}
// From mission 72 on Shivan beams find their targets in the nebula too
// (Silvio). A Ptah out of sight stays out of sight.
const SHIVAN_GAS_BEAMS = 70;   // FS1 round 3: missions after 32 moved down by two
function shivanGasSight(o, shooter){
  if(!nebulaOn() || empOut>0 || currentFaction!=='shivan') return false;
  // gasBeams: one ship that already sees in the gas (the Lucifer in 69).
  if(wave < SHIVAN_GAS_BEAMS && !(shooter && shooter.gasBeams)) return false;
  if(o === player) return player.ship !== STEALTH_HULL && playerSeen();
  return true;
}
// FS2 round 2 (Silvio, 14.12.2026): in a nebula no sensor holds a lock, but a
// capital ship is big enough for any other capital's heavy beams to find. Only
// the large beams: the anti-fighter beams stay blind. Hidden and untouchable
// ships stay out of it, as with a lock.
function gasLargeSight(o){
  if(!nebulaOn() || empOut>0 || !o || o.hidden || !isLargeShip(o)) return false;
  if(o.invuln && !o.shieldShow) return false;
  return true;
}
// ── TAG (v169) ──────────────────────────────────────────────
// A ship hit by a TAG missile can be held by our beams for TAG_TIME steps,
// nebula or not; a marked gas miner or freighter counts as a target for
// the heavy beams.
const TAG_TIME = 1200;
function tagged(o){ return o.tagT > 0; }
function drawTagMark(e){
  if(!tagged(e)) return;
  const img = IMGS[e.img]; if(!img) return;
  // v209: on the screen - the box round her outline, the margin and the
  // strokes in screen pixels
  const _b = markBox(e, 6, 12);                  // F247: round her as drawn
  const x0 = _b[0], y0 = _b[1], x1 = _b[2], y1 = _b[3];
  const L = 10, k = 0.6 + 0.4*Math.sin(fc*0.2);
  ctx.save();
  camScreen();
  ctx.globalAlpha = (e.tagT < 200 && fc%20 < 8) ? 0.25 : k;
  ctx.strokeStyle = '#ffb030'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0+L); ctx.lineTo(x0, y0); ctx.lineTo(x0+L, y0);
  ctx.moveTo(x1-L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0+L);
  ctx.moveTo(x1, y1-L); ctx.lineTo(x1, y1); ctx.lineTo(x1-L, y1);
  ctx.moveTo(x0+L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1-L);
  ctx.stroke();
  ctx.restore();
}
function beamTargets(e, wantLarge){
  const out=[];
  if(e.side === 'ally'){
    for(const o of enemies){
      if(o.dead || o.warp>0 || o.type==='asteroid' || escortSpares(o)) continue;
      // Untouchable ships are left alone - unless the player has tagged one
      // (v170: the Hecate answers a TAG on the Lucifer, on her shield).
      if(o.invuln && !tagged(o) && !o.shieldShow) continue;
      if(!canLockOn(o) && !(!wantLarge && awacsSees(o)) && !tagged(o) && !(wantLarge && gasLargeSight(o))) continue;
      // F202 (GRUNDREGELN 4): large beams at capital ships and stations,
      // anti-fighter beams at everything else (gunIsBig, 57x_guns.js).
      if(o.type==='container') continue;
      if(wantLarge ? gunIsBig(o) : !gunIsBig(o)) out.push(o);
    }
  } else {
    if(!wantLarge && !e.noPlayer && GS==='playing' && player.hp>0 && (canLockOn(player) || shivanGasSight(player, e))) out.push(player);
    for(const o of allies){
      if(o.dead || o.warp>0 || o.ignored) continue;     // F174: the Ratna (M40)
      if(!canLockOn(o) && !shivanGasSight(o, e) && !(wantLarge && gasLargeSight(o))) continue;
      if(o.type==='container') continue;
      if(wantLarge ? gunIsBig(o) : !gunIsBig(o)) out.push(o);   // F202
    }
  }
  return out;
}

// Nearest target to the turret position.
function pickBeamTarget(e, b){
  const list = beamTargets(e, !!b.large);
  if(!list.length) return null;
  // beamFocus: the ship her guns are here for, while it is there (M77).
  const mp = mountPos(e, b);
  // v257 (Tombaugh): an ordered list 'R1>H1>O1' - the first one still
  // there that this turret can reach.
  if(e.beamFocus){
    for(const id of String(e.beamFocus).split('>'))
      for(const f of byId(id))
        if(list.indexOf(f) >= 0 && beamCanAim(e, b, mp, f)) return f;
    // fireOnly (F142, M28): the focus list is all she shoots at. Nothing
    // on it in reach means she holds fire instead of taking the nearest.
    if(e.fireOnly) return null;
  }
  let best=null, bd=Infinity;
  for(const o of list){
    // v198: only what lies in front of the turret's face
    if(!beamCanAim(e, b, mp, o)) continue;
    const d=(o.x-mp.x)**2 + (o.y-mp.y)**2;
    if(d<bd){ bd=d; best=o; }
  }
  return best;
}

function beamCanAim(e, b, mp, o){
  return typeof mountCanAim !== 'function' || mountCanAim(e, b, mp.x, mp.y, o.x, o.y);
}
function targetAlive(e, o){
  if(!o) return false;
  if(o === player) return GS==='playing' && player.hp>0;
  if(o.dead) return false;
  // v202: taken while the turret charged - the charge is dropped (M38)
  if(e.side==='ally' && escortSpares(o)) return false;
  return (e.side==='ally' ? enemies : allies).indexOf(o) >= 0;
}

// Is a point close enough to the beam line?
const BEAM_REACH = 2400;
function beamHits(mx, my, ang, tx, ty, rad){
  const ux=Math.cos(ang), uy=Math.sin(ang);
  const proj=(tx-mx)*ux + (ty-my)*uy;
  // v208: the reach counts to her hull, not to her centre (a destroyer is
  // thousands of units long now), and grows with the mission area like
  // every distance of an old mission - so capital ships placed FIELD_K
  // times further apart still reach each other. Interim, until ranges
  // follow FS in their own build.
  if(proj < 0 || proj > BEAM_REACH*FIELD_K + rad) return false;
  const cx=mx+ux*proj, cy=my+uy*proj;
  return ((tx-cx)**2 + (ty-cy)**2) < rad*rad;
}

// ── SUBSYSTEMS ─────────────────────────────────────────────
// Five per capital ship, on both sides. Their positions are read off the
// sprite's alpha mask, which exists for hit detection anyway: a ray is
// cast out from the centre, the last solid pixel found, and the point set
// a little inside that edge. Every hull therefore gets sensible mountings
// without a single manual entry.
// A flat share does not work across a range from 1120 to 15000 hull: on a
// cruiser eight percent is 90 points, which is under half a second of
// fire. Smaller ships get a larger share so their systems are worth
// aiming at at all.
// boss stand auf 0.08. Bei 15000 Grundrumpf waren das 1200 Punkte, die
// man nebenbei wegschiesst, ohne es zu wollen - eine Sathanas ist breit
// genug, dass Streufeuer diesen Punkt zwangslaeufig irgendwann findet.
// Auf 0.20 ist es eine Entscheidung statt eines Nebenprodukts.
const SUB_HP_FRAC = {cruiser:0.22, corvette:0.16, destroyer:0.10, boss:0.20,
                     station:0.09, freighter:0.15};
// Rest, unter den ein Lahmlege-Ziel nicht fallen kann, solange der Auftrag
// laeuft. 15 % ist derselbe Wert wie HULL_CRIT: der Balken steht genau
// dort, wo er ohnehin schon pulsiert.
const DISABLE_HULL_FLOOR = 0.15;
// Grosse Schiffe brechen nicht in einem Bild. DEATH_ROLL war bis v182 die
// Dauer der Sekundaerexplosionen; seit v183 gilt deathRollLen() in
// 20_render.js, die beiden Werte hier sind nicht mehr in Gebrauch.
// Andocken. Der Frachter faehrt den Andockpunkt seines Ziels an; ist er
// nah genug, gilt es als angedockt. Danach haengt die Fracht an ihm:
// sie wird mitgezeichnet, mitgetroffen und stirbt mit ihm.
const DOCK_SPD = 0.55;           // Bildpunkte je Schritt
const DOCK_NEAR = 22;            // ab hier angedockt
const DEATH_ROLL = 110;          // 1,1 s
const DEATH_ROLL_GAP = 11;       // alle 0,11 s ein Treffer irgendwo im Rumpf
// Duennere Subsysteme nur beim Lahmlege-Ziel. Ohne das dauert es bei einer
// Trefferquote von 10 % auf einen 6-px-Punkt rund 17 s je Subsystem, und
// es sind zwei. Mit 0.12 sind es 8,5 s bei 20 % und 17 s bei 10 %.
const DISABLE_SUB_FRAC = 0.12;
const SUB_HULL_BLEED = 0.5;   // share of a subsystem hit that also hits the hull
// The hit radius has to follow the ship. A fixed twenty pixels is wider
// than the gap between two systems on a cruiser, which would make them
// impossible to tell apart by aim.
// Ohne eigenen Radius bleibt alles wie bisher: 8.5 % der Schiffsbreite,
// begrenzt auf 9 bis 24 Bildschirmpixel. Ein von Hand gesetzter Wert darf
// weiter gehen - ein Antriebsblock auf einer Sathanas ist ein groesseres
// Ziel als eine Funkanlage auf einem Fenris, und die alte Obergrenze von
// 24 px haette das eingeebnet.
function subRadius(e, s){
  const img = IMGS[e.img];
  if(!img) return 12;
  const w = img.width*e.sc;
  if(s && s.r) return Math.max(6, Math.min(40, w*s.r));
  return Math.max(9, Math.min(24, w*0.085));
}
// How near the reticle a bracket has to be, in SCREEN pixels, before its
// name is spelled out. Measured on the screen on purpose: a pixel is a pixel
// at every zoom and on every field size. The two values this replaces were
// world units (120) and a cone off the player's nose (0.55 rad) - see
// drawSubsystems() in 40_world.js for why both had to go.
const SUB_NAME_PX = 70;

// Angles in sprite space, 0 pointing forward along the hull.
const SUB_DEFS = [
  {id:'weapons',       label:'WEAPONS',       ang: 0.00},
  {id:'sensors',       label:'SENSORS',       ang:-1.00},
  {id:'navigation',    label:'NAVIGATION',    ang: 1.00},
  {id:'communication', label:'COMMUNICATION', ang:-2.40},
  {id:'engines',       label:'ENGINES',       ang: 2.40}
];
const SUB_POS = {};

// Centre of mass of the visible pixels. The middle of the bounding box is
// not necessarily on the ship at all: on a Hecate it falls in the gap
// between the upper and lower halves, and every ray then started outside
// the hull.
const MASK_MID = {};
function maskCentre(key){
  if(MASK_MID[key]) return MASK_MID[key];
  const m = getMask(key);
  if(!m) return null;
  let sx=0, sy=0, n=0;
  for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){
    if(m.bits[y*m.w+x]){ sx+=x; sy+=y; n++; }
  }
  const c = n ? {x:sx/n, y:sy/n} : {x:m.w/2, y:m.h/2};
  MASK_MID[key] = c;
  return c;
}

function maskSolid(m, x, y){
  const ix = Math.round(x), iy = Math.round(y);
  if(ix<0||iy<0||ix>=m.w||iy>=m.h) return false;
  return !!m.bits[iy*m.w+ix];
}

// Outermost solid pixel along a ray, then stepped back inwards until the
// point is provably on the hull. Accepting the stepped back point without
// checking is what put the Hecate's navigation below the ship.
function hullRay(key, ang){
  const m = getMask(key);
  if(!m) return null;
  const c = maskCentre(key);
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const maxR = Math.max(m.w, m.h);
  let last = 0;
  for(let r=1; r<maxR; r++){
    if(!maskSolid(m, c.x+ux*r, c.y+uy*r)){
      if(c.x+ux*r<0||c.y+uy*r<0||c.x+ux*r>=m.w||c.y+uy*r>=m.h) break;
      continue;
    }
    last = r;
  }
  if(last <= 0) return null;
  // Step back from the rim, then recover outwards. last is solid by
  // construction, walking inwards instead dragged every point towards the
  // centre of mass, where all five ended up on top of one another.
  let r = Math.max(1, last - Math.max(2, m.w*0.05));
  while(r < last && !maskSolid(m, c.x+ux*r, c.y+uy*r)) r += 1;
  if(!maskSolid(m, c.x+ux*r, c.y+uy*r)) return null;
  return {dx:(c.x+ux*r - m.w/2)/(m.w/2), dy:(c.y+uy*r - m.h/2)/(m.h/2)};
}

// Tries the wanted angle first, then a fan around it, so a hull with a notch
// exactly where a system belongs still gets a valid mounting. taken holds the
// points already placed: two systems within one hit radius of each other
// would be ambiguous to shoot at, and on a narrow hull the rays converge
// enough for that to happen.
// Five points on a narrow hull cannot always be held a fixed distance apart,
// so the requirement is relaxed in steps rather than abandoned: the first
// spacing that can actually be met is the one used.
const SUB_SEP_LEVELS = [0.20, 0.15, 0.11, 0.08, 0];
const SUB_FAN = 48;

// Ranks every point on the rim by how close it lies to the wanted direction,
// then takes the best one that keeps its distance from those already placed.
function hullRayNear(key, ang, taken){
  const m = getMask(key);
  if(!m) return null;
  const cands = [];
  for(let i=0;i<SUB_FAN;i++){
    const a = -Math.PI + 2*Math.PI*i/SUB_FAN;
    const p = hullRay(key, a);
    if(!p) continue;
    let dd = a - ang;
    while(dd >  Math.PI) dd -= Math.PI*2;
    while(dd < -Math.PI) dd += Math.PI*2;
    cands.push({d:Math.abs(dd), p:p});
  }
  if(!cands.length) return null;
  cands.sort(function(x,y){ return x.d-y.d; });
  for(const lvl of SUB_SEP_LEVELS){
    const minD = m.w*lvl;
    for(const c of cands){
      const px=(c.p.dx+1)*m.w/2, py=(c.p.dy+1)*m.h/2;
      let ok=true;
      for(const q of (taken||[])){
        const qx=(q.dx+1)*m.w/2, qy=(q.dy+1)*m.h/2;
        if((px-qx)*(px-qx)+(py-qy)*(py-qy) < minD*minD){ ok=false; break; }
      }
      if(ok) return c.p;
    }
  }
  return cands[0].p;
}

function subPositions(key){
  if(SUB_POS[key]) return SUB_POS[key];
  const m = mountsFor(key);
  // Von Hand gesetzte Positionen aus dem Mount-Editor haben Vorrang. Nur
  // wenn alle fuenf da sind - bei einem Teilsatz waere im Spiel nicht mehr
  // zu sehen, welcher Punkt gesetzt und welcher geraten ist.
  if(m && Array.isArray(m.subs) && m.subs.length === SUB_DEFS.length){
    const byId = {};
    for(const x of m.subs) byId[x.id] = x;
    if(SUB_DEFS.every(function(d){ return byId[d.id]; })){
      SUB_POS[key] = SUB_DEFS.map(function(d){
        const x = byId[d.id];
        return {id:d.id, label:d.label, dx:+x.dx, dy:+x.dy,
                r: x.r != null ? +x.r : null};
      });
      return SUB_POS[key];
    }
  }
  const out = [];
  const taken = [];
  for(const d of SUB_DEFS){
    let p = null;
    if(d.id==='engines' && m && m.thrusters && m.thrusters.length){
      // Engines belong at the drive plumes, not at some point on the rim.
      let sx=0, sy=0;
      for(const t of m.thrusters){ sx+=t.dx; sy+=t.dy; }
      const cand = {dx:sx/m.thrusters.length*0.82, dy:sy/m.thrusters.length*0.82};
      // Thruster mounts sit on the nozzle, which can be a spar sticking
      // out into nothing. Only keep it if it lands on solid hull.
      const mk = getMask(key);
      if(mk && maskSolid(mk, (cand.dx+1)*mk.w/2, (cand.dy+1)*mk.h/2)) p = cand;
      else p = hullRayNear(key, Math.atan2(cand.dy, cand.dx), taken);
    }
    if(!p) p = hullRayNear(key, d.ang, taken);
    if(!p) p = {dx:Math.cos(d.ang)*0.35, dy:Math.sin(d.ang)*0.35};
    out.push({id:d.id, label:d.label, dx:p.dx, dy:p.dy});
    taken.push(p);
  }
  SUB_POS[key] = out;
  return out;
}

function hasSubsystems(e){
  // An installation only when a mission arms it (subsOn).
  return e && (e.type==='cruiser'||e.type==='corvette'||e.type==='destroyer'||e.type==='boss'
               || ((e.type==='station' || e.type==='freighter') && !!e.subsOn));
}
function initSubsystems(e){
  if(!hasSubsystems(e)) return;
  const hp = Math.max(30, Math.round(e.maxHp*(SUB_HP_FRAC[e.type]||0.10)));
  e.subs = subPositions(e.img).map(function(p){
    return {id:p.id, label:p.label, dx:p.dx, dy:p.dy, r:p.r || null,
            hp:hp, maxHp:hp, dead:false};
  });
  // An installation neither moves nor jumps.
  if(e.type==='station')
    e.subs = e.subs.filter(function(s){ return s.id!=='engines' && s.id!=='navigation'; });
}
// True while the named system is still alive. Ships without subsystems
// answer true, so small craft are unaffected by any of this.
// Granted once, whether one or both are gone, and only on the guns. Two
// separate bonuses stacking would put a destroyer above a boss, and a
// beam battery at this rate would cut down an escort before it arrived.
const CORNERED_RATE = 0.667;     // multiplier on the reload, so half again as fast
function corneredMult(e){
  // F202 (GRUNDREGELN 7): losing navigation or communication has no effect
  // on her guns any more.
  return 1;
}

function subOK(e, id){
  if(!e || !e.subs) return true;
  for(const s of e.subs) if(s.id===id) return !s.dead;
  return true;
}

function subPos(e, s){
  const img = IMGS[e.img];
  if(!img) return {x:e.x, y:e.y};
  const hw = img.width*e.sc/2, hh = img.height*e.sc/2, sgn = e.flip ? -1 : 1;
  // v254 (F50, Silvio: the marks stayed where they were until her turn was
  // done): they swing round with the hull in a turn (turnC), as her guns
  // do (mountPos), and over her keel in a roll (rollC).
  const px = hw*s.dx*sgn*(e.turnC != null ? e.turnC : 1), py = hh*s.dy*(e.rollC != null ? e.rollC : 1);
  const a = e.ang || 0;
  if(!a) return {x:e.x+px, y:e.y+py};
  const ca=Math.cos(a), sa=Math.sin(a);
  return {x:e.x+px*ca-py*sa, y:e.y+px*sa+py*ca};
}

// Where two circles overlap, the hit goes to the subsystem whose centre is
// nearest, not to whichever comes first in the list (v188).
function subAt(e, hx, hy){
  if(!e.subs || hx==null) return null;
  let best = null, bd = Infinity;
  for(const s of e.subs){
    if(s.dead) continue;
    const p = subPos(e, s);
    const dx = hx-p.x, dy = hy-p.y;
    const rr = subRadius(e, s), d2 = dx*dx+dy*dy;
    if(d2 <= rr*rr && d2 < bd){ bd = d2; best = s; }
  }
  if(best || !HIT_DIR) return best;
  // F208 (Silvio 16.12.2026: the Isis engine could only be hit from below):
  // a bolt strikes the outline of the hull first, often beside a system
  // that sits inside it. A system the bolt would have gone on to reach -
  // ahead of the hit, within the hull's half depth, its circle across the
  // line of flight - takes the hit as well.
  const v = Math.hypot(HIT_DIR.vx || 0, HIT_DIR.vy || 0);
  const img = IMGS[e.img];
  if(!(v > 0) || !img) return null;
  const ux = HIT_DIR.vx/v, uy = HIT_DIR.vy/v;
  const deep = Math.min(img.width, img.height)*e.sc*0.6;
  let bt = Infinity;
  for(const s of e.subs){
    if(s.dead) continue;
    const p = subPos(e, s);
    const cx = p.x-hx, cy = p.y-hy;
    const t = cx*ux + cy*uy;
    if(!(t > 0) || t > deep) continue;
    const off = Math.abs(cx*uy - cy*ux), rr = subRadius(e, s);
    if(off <= rr && t < bt){ bt = t; best = s; }
  }
  return best;
}

// Applies a hit that may have landed on a subsystem. Returns the damage
// that should still go to the hull.
function subHit(e, dmg, hx, hy){
  if(e.unhurt) return 0;          // FS1 round 2 (M7): no subsystem of hers can be shot out either
  const s = subAt(e, hx, hy);
  if(!s) return dmg;
  s.hp -= dmg;
  if(s.hp <= 0){
    s.dead = true;
    dmgCrater(e, s);               // a lasting crater (v180)
    sndPlay('sub_destroyed', e.x, 1, e.y);
    if(e.side!=='ally') STATS.subsKilled++;
    const p = subPos(e, s);
    spawnFireball(p.x, p.y, 34, 28);
    spawnDebris(p.x, p.y, 10, 255,210,110, 255,120,0, true);
    SUB_MSGS.push({x:p.x, y:p.y, txt:s.label+' DESTROYED', life:300, ml:300,
                   ally:(e.side==='ally')});
  }
  return dmg*SUB_HULL_BLEED;
}
let SUB_MSGS = [];

// ── LUCIFER SHIELD ─────────────────────────────────────────
// A pool of its own that never recharges. While it stands the hull takes
// nothing at all, and what gets through is decided by weapon type: beams
// cut it, gunfire barely scratches it, ordnance sits in between. Shooting
// it down with bolts alone would take minutes under a boss's guns, which
// is the point: it is possible, but the reactors are the way in.
const LUCI_HULL = 'sdlucifer';
const LUCI_SHIELD = 6000;
// She carries only two beams, so once the shield is gone the second half
// of the fight was weaker than the first. Now the reverse.
// F202 (Silvio, 15.12.2026, "Ja, nur Datenblatt"): the special values of
// single hulls are gone - Lucifer beams 3x as long and 2.6x without her
// shield, Sathanas arm beams 2x, every Shivan beam static, anti-fighter
// beams charging and cooling faster. Every beam carries its sheet values.

// Effective beam damage. Kept as a function rather than baked in because
// the Lucifer's depends on whether her shield is still standing.
const BEAM_BLIND_SPREAD = 0.5;   // rad, the whole cone of a blind beam (F202)
function beamDmg(e, b){
  let d = b.dmg;
  // F202 (GRUNDREGELN 3): no mission factor on weapons - beamMul is gone.
  return d;
}
const LUCI_REACTORS = 5;
const LUCI_REACTOR_HP = 500;
// F164 (v400): in subspace the reactors are the whole fight (v170), and since
// M34 they are fought with real Harbingers. One carries 3200, so at the old
// 1500 a single bomb took a reactor and Delta's first salvo of four ended the
// mission in four seconds (measured). At 4000 a reactor takes two Harbingers:
// Delta's eight bombs are worth four reactors, the fifth is the player's own
// job - which is what an idle player reaching at most a partial success means.
const LUCI_REACTOR_HP_SUB = 4000;   // only where the sheet does not know her
const LUCI_REACTOR_SHARE = 0.01085;  // F238: share of her hull (ships.tbl, $Subsystem: reactor)
const LUCI_REACTOR_CUT = 0.20;      // share of the pool each one takes with it
const LUCI_REACTOR_R = 22;          // hit radius around a reactor, in screen px
// Which mount positions carry a reactor. Spread across the hull so they
// cannot all be worked from one approach.
const LUCI_REACTOR_MOUNTS = [0,2,3,4,6];
const SHIELD_MULT = {beam:1.0, sec:0.25, bolt:0.10};

function initLuciShield(e){
  if(e.img !== LUCI_HULL) return;
  e.bShield = LUCI_SHIELD;
  e.bShieldMax = LUCI_SHIELD;
  e.reactors = [];
  const m0 = mountsFor(e.img), m = (m0 && m0.raw) || m0;     // v199: her old gun mounts
  const list = (m && m.primary) ? m.primary : [];
  for(let i=0;i<LUCI_REACTOR_MOUNTS.length;i++){
    const p = list[LUCI_REACTOR_MOUNTS[i]];
    if(!p) continue;
    e.reactors.push({dx:p.dx, dy:p.dy, hp:LUCI_REACTOR_HP, maxHp:LUCI_REACTOR_HP, dead:false});
  }
  e.shieldFlares = [];
}

// World position of a reactor, following the hull the same way mounts do.
function reactorPos(e, r){
  const img = IMGS[e.img];
  if(!img) return {x:e.x, y:e.y};
  const hw = img.width*e.sc/2, hh = img.height*e.sc/2, s = e.flip ? -1 : 1;
  const px = hw*r.dx*s, py = hh*r.dy;
  const a = e.ang || 0;
  if(!a) return {x:e.x+px, y:e.y+py};
  const ca=Math.cos(a), sa=Math.sin(a);
  return {x:e.x+px*ca-py*sa, y:e.y+px*sa+py*ca};
}

// Returns the reactor an impact landed on, or null.
function reactorAt(e, hx, hy, reach){
  if(!e.reactors || hx==null) return null;
  const R = reach || LUCI_REACTOR_R;
  let best = null, bd = R*R;
  for(const r of e.reactors){
    if(r.dead) continue;
    const p = reactorPos(e, r);
    const dx = hx-p.x, dy = hy-p.y, d = dx*dx+dy*dy;
    if(d <= bd){ bd = d; best = r; }
  }
  return best;
}
// The live reactor nearest to a point - where a bomb aimed at her goes.
function nearestReactor(e, x, y){
  let best = null, bd = Infinity;
  for(const r of (e.reactors||[])){
    if(r.dead) continue;
    const p = reactorPos(e, r), d = (p.x-x)*(p.x-x) + (p.y-y)*(p.y-y);
    if(d < bd){ bd = d; best = r; }
  }
  return best;
}
const LUCI_REACTOR_R_SEC = 44;    // a bomb or missile bursts wider than a bolt

// ── BEAM IMPACTS ───────────────────────────────────────────
// A beam strikes the hull, passes through and exits on the
// far side as a flame jet. Entry and exit points
// come from the alpha masks already built for hit detection
// angelegt wurden.

const SCORCH_MAX = 14;     // scorch marks per ship
const SCORCH_LIFE = 110;   // Lebensdauer in Logikschritten

function hasMask(key){ return !!(MASKS[key] && MASKS[key] !== false); }

// Walks the beam and finds the first and last hull point.
function hullTrace(o, mx, my, ang){
  const img = IMGS[o.img];
  if(!img || !hasMask(o.img)) return null;
  const pw = img.width*o.sc, ph = img.height*o.sc;
  const R = Math.sqrt(pw*pw + ph*ph)/2;
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const proj = (o.x-mx)*ux + (o.y-my)*uy;
  const from = Math.max(0, proj-R), to = proj+R;
  const step = Math.max(2, R/55);
  let entry = null, exit = null;
  for(let t=from; t<=to; t+=step){
    const px = mx+ux*t, py = my+uy*t;
    if(onHull(o.img, o.x, o.y, o.sc, o.flip, px, py, o.ang || 0, o)){
      if(!entry) entry = {x:px, y:py};
      exit = {x:px, y:py};
    }
  }
  return entry ? {entry:entry, exit:exit} : null;
}

// Store the scorch in sprite coordinates so it sticks to the hull.
function addScorch(o, wx, wy){
  const img = IMGS[o.img]; if(!img) return;
  const pw = img.width*o.sc, ph = img.height*o.sc, s = o.flip ? -1 : 1;
  const a = o.ang || 0;
  let ox = wx-o.x, oy = wy-o.y;
  if(a){
    const ca = Math.cos(-a), sa = Math.sin(-a);
    const rx = ox*ca - oy*sa, ry = ox*sa + oy*ca;
    ox = rx; oy = ry;
  }
  const lx = (ox/(pw/2))*s, ly = oy/(ph/2);
  if(!o.scorch) o.scorch = [];
  for(const sc of o.scorch){
    if(Math.abs(sc.lx-lx)<0.035 && Math.abs(sc.ly-ly)<0.075){
      sc.life = SCORCH_LIFE;
      sc.r = Math.min(sc.r*1.05, 9);
      return;                       // adjacent hits merge
    }
  }
  o.scorch.push({lx:lx, ly:ly, r:2.5+Math.random()*2, life:SCORCH_LIFE, ml:SCORCH_LIFE});
  if(o.scorch.length > SCORCH_MAX) o.scorch.shift();
}

function tickScorch(list){
  for(const o of list){
    if(!o.scorch) continue;
    for(let i=o.scorch.length-1;i>=0;i--){
      if(--o.scorch[i].life <= 0) o.scorch.splice(i,1);
    }
  }
}

// Glowing metal cools down: white hot, then orange, then dark red.
// The colour deliberately does not depend on who fired.
function heatColor(t, a){
  // t = 1 freshly hit, 0 fully cooled
  let r, g, b;
  if(t > 0.75){                       // white hot
    const k = (t-0.75)/0.25;
    r = 255; g = 235 - 45*(1-k); b = 190 - 120*(1-k);
  } else if(t > 0.35){                // orange
    const k = (t-0.35)/0.40;
    r = 255; g = 90 + 100*k; b = 20 + 50*k;
  } else {                            // dark red
    const k = t/0.35;
    r = 120 + 135*k; g = 10 + 80*k; b = 8 + 12*k;
  }
  return 'rgba('+(r|0)+','+(g|0)+','+(b|0)+','+a+')';
}

function drawScorch(o){
  if(!o.scorch || !o.scorch.length) return;
  const img = IMGS[o.img]; if(!img) return;
  const pw = img.width*o.sc, ph = img.height*o.sc, s = o.flip ? -1 : 1;
  const a = o.ang || 0, ca = Math.cos(a), sa = Math.sin(a);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for(const sc of o.scorch){
    const t = sc.life/sc.ml;
    const mx0 = (pw/2)*sc.lx*s, my0 = (ph/2)*sc.ly;
    // v209: on her model, through the perspective
    const vp = hullPt(o, o.x + (a ? mx0*ca - my0*sa : mx0), o.y + (a ? mx0*sa + my0*ca : my0));
    const x = vp.x, y = vp.y;
    const r = sc.r*(0.7+0.3*t);
    // slight flicker so the ember feels alive
    const fl = 0.88 + 0.12*Math.sin(fc*0.4 + sc.lx*40);
    try{
      const g = ctx.createRadialGradient(x,y,0,x,y,r*2.4);
      g.addColorStop(0,    heatColor(Math.min(1,t+0.25), 0.90*t*fl));
      g.addColorStop(0.38, heatColor(t,                  0.62*t*fl));
      g.addColorStop(1,    'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x,y,r*2.4,0,Math.PI*2); ctx.fill();
    }catch(err){}
  }
  ctx.restore();
}

// Der sichtbare Einschlag: Blitz vorn, Flammenstrahl hinten.
// F63 (v258): where a beam from (mx,my) at ang first strikes ship o, kept
// in her own frame (her middle, her heading, her facing) so it moves and
// turns with her. Without a trace: her middle.
function beamAnchor(o, mx, my, ang){
  const tr = hullTrace(o, mx, my, ang);
  let dx = tr ? tr.entry.x - o.x : 0, dy = tr ? tr.entry.y - o.y : 0;
  const a = -(o.ang||0), c = Math.cos(a), s = Math.sin(a);
  return {o: o, lx: dx*c - dy*s, ly: dx*s + dy*c, flip: !!o.flip};
}
// The anchor now, as a point of her hull outline in the plane.
function beamAncPt(b){
  const A = b.anc, o = A.o;
  const lx = (!!o.flip === A.flip) ? A.lx : -A.lx;
  const a = o.ang||0, c = Math.cos(a), s = Math.sin(a);
  return {x: o.x + lx*c - A.ly*s, y: o.y + lx*s + A.ly*c};
}
function beamImpact(o, mx, my, ang, large, tr){
  if(tr===undefined) tr = hullTrace(o, mx, my, ang);
  // F190: where a flat beam is seen to meet her (f3dFlatSeen, 59_field3d.js)
  if(HITFX_NEW && !(tr && tr.seen) && typeof f3dFlatSeen === 'function'){
    const fs = f3dFlatSeen(o, mx, my, ang);
    if(fs){ tr = Object.assign({}, tr || {entry:{x:o.x, y:o.y}}); tr.flat = fs; }
  }
  beamImpactAt(o, ang, large, tr);
}
function beamImpactAt(o, ang, large, tr){
  const scale = large ? 1.0 : 0.55;

  // F63/F70 (v258): the fire of the hit stays on her hull as the view moves,
  // v260 (F77/F78): at the depth of the point on her surface when known
  let _hf = (typeof hullFxBegin === 'function') ? hullFxBegin(o, (tr && tr.vis) ? tr.vis.z : null) : null;
  try{
  // Entry
  const ex0 = tr ? tr.entry.x : o.x, ey0 = tr ? tr.entry.y : o.y;
  addScorch(o, ex0, ey0);
  // v209: the fire is drawn on her model, through the perspective
  // v259 (F76): or where a 3D beam really meets her surface (tr.vis)
  const vEn = (tr && tr.vis) ? tr.vis : hullPt(o, ex0, ey0), ex = vEn.x, ey = vEn.y;
  // v261 (F79): a 3D beam (tr.vis) has its entry drawn in 3D with it
  if(HITFX_NEW){
    // F190: below, at the outline
  } else if(fc%2===0 && !(tr && tr.vis)){
    spawnFireball(ex, ey, (large?15:9), (large?16:11));
    for(let i=0;i<(large?4:2);i++){
      const a = ang + Math.PI + (Math.random()-0.5)*2.2;
      const sp = 1.2+Math.random()*2.6;
      PARTS.push({x:ex, y:ey, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp,
        life:16+Math.random()*14, ml:0, sz:1+Math.random()*2*scale,
        clr: Math.random()<0.5 ? '#ffffff' : '#ffcc66'});
    }
  }

  } finally { if(_hf) hullFxEnd(_hf); _hf = null; }
  // Exit wound on the far side, with a flame jet along the beam
  if(tr && (tr.exit || tr.exitVis)){
    const dx = tr.exitVis && tr.vis ? tr.exitVis.x-tr.vis.x : tr.exit.x-tr.entry.x;
    const dy = tr.exitVis && tr.vis ? tr.exitVis.y-tr.vis.y : tr.exit.y-tr.entry.y;
    if(dx*dx+dy*dy > 100){          // only when the beam really passes through
      _hf = (typeof hullFxBegin === 'function') ? hullFxBegin(o, tr.exitVis ? tr.exitVis.z : null) : null;
      try{
      if(tr.exit) addScorch(o, tr.exit.x, tr.exit.y);
      // v260 (F78): where the 3D beam leaves her surface (tr.exitVis)
      const vEx = tr.exitVis || hullPt(o, tr.exit.x, tr.exit.y);     // v209
      // v261 (F79, F80): a 3D beam (tr.exitVis) has its exit drawn in 3D
      if(HITFX_NEW){
        // F190: below, at the outline
      } else if(fc%2===0 && !tr.exitVis){
        spawnFireball(vEx.x, vEx.y, (large?18:10), (large?20:12));
        for(let i=0;i<(large?7:3);i++){
          const a = ang + (Math.random()-0.5)*0.55;
          const sp = 2.2+Math.random()*4.5;
          PARTS.push({x:vEx.x, y:vEx.y,
            vx:Math.cos(a)*sp, vy:Math.sin(a)*sp,
            life:20+Math.random()*22, ml:0,
            sz:(2+Math.random()*3)*scale,
            clr:['#ffffff','#ffdd88','#ff8822','#ff5511'][(Math.random()*4)|0]});
        }
      }
      } finally { if(_hf) hullFxEnd(_hf); _hf = null; }
    }
  }
  // F190 (Silvio 11.12.2026, v480: "Die Position des Treffers macht keinen
  // Sinn"): the sparks sit where the beam is SEEN to meet her - where its
  // line crosses her drawn outline (tr.entry/tr.exit, on her model through
  // hullPt) - not at the 3D point it strikes (tr.vis), which often lies on
  // a face hidden behind her superstructure: the beam vanished at her edge
  // and the sparks burst in the middle of her side.
  if(HITFX_NEW){
    if(tr && tr.flat){
      // a flat beam: in the plane, where it is drawn
      beamHitNew(tr.flat.ent.x, tr.flat.ent.y, ang, large, false);
      if(tr.flat.exit) beamHitNew(tr.flat.exit.x, tr.flat.exit.y, ang, large, true);
    } else if(tr && tr.seen){
      // a 3D beam: where it is seen to go in and come out (f3dBeamSeen)
      const sE = tr.seen.ent, sX = tr.seen.exit;
      let h = hullFxBegin(o, sE.z);
      try{ beamHitNew(sE.x, sE.y, ang, large, false); } finally { if(h) hullFxEnd(h); }
      if(sX){ h = hullFxBegin(o, sX.z); try{ beamHitNew(sX.x, sX.y, ang, large, true); } finally { if(h) hullFxEnd(h); } }
    } else {
      const pass = tr && tr.exit && ((tr.exit.x-tr.entry.x)*(tr.exit.x-tr.entry.x)+(tr.exit.y-tr.entry.y)*(tr.exit.y-tr.entry.y) > 100);
      const h2 = (typeof hullFxBegin === 'function') ? hullFxBegin(o) : null;
      try{
        const pE = tr ? hullPt(o, tr.entry.x, tr.entry.y) : {x:o.x, y:o.y};
        beamHitNew(pE.x, pE.y, ang, large, false);
        if(pass){ const pX = hullPt(o, tr.exit.x, tr.exit.y); beamHitNew(pX.x, pX.y, ang, large, true); }
      } finally { if(h2) hullFxEnd(h2); }
    }
  }
}

// ── BEAM SYSTEM ───────────────────────────────────────────────

// Colours by faction and beam type
// STR round 3 (Silvio, 11.12.2026): the Hades is the first Terran ship with
// Shivan beams fitted to Terran technology - orange-white, not green-white
// and not the red-white of the Shivans. beamColE() asks the ship, beamCol()
// the faction.
function beamColE(e, large) {
  if(large && e && e.img === 'sdhades') return '#ff7a2a';
  return beamCol(e && e.faction, large);
}
function beamCol(faction, large) {
  // Weiss war der Rueckfall, weil die Tabelle den Hammer of Light nicht
  // kannte. Vasudanische Strahlen sind nie weiss, und HoL fliegt
  // vasudanische Ruempfe. Die Triebwerke bleiben orange: die tragen die
  // Feind-Freund-Kennung, die Strahlen nicht.
  if(faction==='hol') faction = 'vasudan';
  // The Colossus belongs to no side's column any more ('gtva'), but she
  // is a Terran-built ship and fires Terran beams.
  if(faction==='gtva') faction = 'terran';
  if(faction==='ntf' || faction==='terran') return large ? '#00ff55' : '#4499ff';
  if(faction==='shivan') return large ? '#ff2200' : '#ff4422';
  if(faction==='vasudan')return '#ffaa00';   // Silvio 13.12.2026: the big beams were too yellow - like the anti fighter ones
  return '#ffffff';
}

// Beam-Mount-Definitionen pro Klasse
// dx/dy = fraction of half the sprite extent from the centre
// type: 'static' | 'slash'
// large: true = main gun, false = anti fighter
// ── MOUNT SYSTEM ──────────────────────────────────────────────
// MOUNTS is injected by the packer (build_game.py) in place of SPR_DATA
// (F103 stage 4: the sprites that stood there are gone).
// Per ship: {facing, thrusters:[{dx,dy,len,w,dir}], primary:[{dx,dy}],
//                    secondary:[{dx,dy}], beams:[{dx,dy,large,type,...}]}
// dx/dy are fractions of half the sprite extent, measured in sprite space.

// The player used to be fixed at 0.28 scale. With the new, much
// larger sprites that produced a ship bigger than a destroyer.
// It is now normalised to a target width, the same way enemies are.
// ── BALANCE ───────────────────────────────────────────────────
// Every hull and shield value in one place. Tune here and
// you never have to hunt through the code.
// Nothing ever got tougher: a Hades in wave 10 and in wave 50 had the same
// twelve thousand. Only the number of attackers grew, and the player's
// ticket reserve grew faster than that.
const CYCLE_HULL_GROWTH = 0.25;   // je vollendetem Zyklus, Laenge siehe WAVE_CYCLE
function cycleMult(){
  return 1 + Math.floor((wave-1)/WAVE_CYCLE)*CYCLE_HULL_GROWTH;
}
// Small craft grow too since v185 (smallStats), as the player always did.
function capHull(v){ return Math.round(v*cycleMult()); }
// v188 (Silvio, way A): capital ships keep the hull ratio FreeSpace gives
// them within their class. The class value below stays the average, so a
// class as a whole is as tough as before; inside it a Fenris is a quarter
// of a Lilith, as in ships.tbl. Same for both sides. Hulls not listed here
// (the AWACS, the Iceni, platforms, the big ships) keep their own tuning.
const FS2_CAP_HULL = {
  cr: {aeolus:38000, aten:18000, cain:20000, fenris:10000, leviathan:35000, lilith:75000, mentu:60000, rakshasa:40000},
  co: {deimos:80000, sobek:80000, moloch:80000},
  de: {orion:100000, hecate:100000, ravana:100000, typhon:120000, hatshepsut:135000, demon:160000}
};
const CAP_HULL_F = (function(){
  const f = {};
  for(const c in FS2_CAP_HULL){
    const t = FS2_CAP_HULL[c], names = Object.keys(t);
    const mean = names.reduce(function(s, n){ return s + t[n]; }, 0) / names.length;
    for(const n of names) f[c + n] = t[n] / mean;
  }
  return f;
})();
// The factor for a sprite key: 'ntfcrfenris' and 'crfenris' are one hull,
// 'deorionleft' and 'deorionright' are the Orion.
// v189 (Silvio): never under three quarters of the class - at 0.27 a
// Fenris went down in nine seconds.
const CAP_HULL_MIN = 0.75;
function capHullF(img){
  if(!img) return 1;
  let k = img.indexOf('ntf') === 0 ? img.slice(3) : img;
  k = k.replace(/(left|right)$/, '');
  const f = CAP_HULL_F[k];
  return f ? Math.max(CAP_HULL_MIN, f) : 1;
}

const HULL = {
  fighter:   48,     // vorher 24
  bomber:   100,     // vorher 40
  cruiser: 1120,     // vorher 560
  corvette:2500,     // vorher 700
  destroyer:6500,    // vorher 1600
  boss_ntf:12000,    // vorher 2000
  boss_sh: 15000,    // vorher 2800
  station: 10400,    // Installation: 1,6 mal ein Zerstoerer
  asteroid:  40,
  // Non-combatants. A freighter is meant to be caught before it runs, not
  // to be a fight: 420 is a little under three seconds of player fire, so
  // catching it is a question of getting there rather than of damage.
  // A container dies to a stray shot, which is the point of missions that
  // ask for them to survive. A sentry gun has to be worth flying to.
  freighter: 420,
  container:  60,
  sentry:    260
};

// Shields for fighters and bombers only. Capital ships have none.
// re = recharge per step, delay = quiet time after a hit.
// Since v185 fighters and bombers take their values from SMALL_TBL
// (30_waves.js); these class values are only the fallback for a hull
// that is missing there.
const SHIELD = {
  fighter: {max:30, re:0.10, delay:120},
  bomber:  {max:55, re:0.08, delay:150}
};

// ── ENEMY ARMAMENT ────────────────────────────────────
// rate = reload time per individual turret in simulation steps, as a range.
// Capital ships fire each turret independently, fighters and bombers
// dagegen als Salve, weil ihre Laeufe fest gekoppelt sind.
// big = Wahrscheinlichkeit, dass ein Schuss ein schweres Geschoss ist.
const WPN = {
  fighter:   {rate:[85,150],  big:0,
              sec:{type:'missile', rate:[520,900], dmg:12, spd:2.9, turn:0.030}},
  bomber:    {rate:[110,180], big:0,
              sec:{type:'bomb',    rate:[520,860], dmg:26, spd:1.7, turn:0.013}},
  cruiser:   {rate:[110,190], big:0.22,
              sec:{type:'missile', rate:[460,760], dmg:14, spd:2.6, turn:0.026}},
  corvette:  {rate:[100,175], big:0.28,
              sec:{type:'missile', rate:[400,660], dmg:16, spd:2.6, turn:0.026}},
  destroyer: {rate:[95,165],  big:0.32,
              sec:{type:'missile', rate:[340,580], dmg:18, spd:2.7, turn:0.026}},
  // An armed installation: many mounts, so each one fires slowly.
  station:   {rate:[260,420], big:0.30,
              sec:{type:'missile', rate:[520,860], dmg:16, spd:2.6, turn:0.026}},
  boss:      {rate:[80,140],  big:0.38,
              sec:{type:'missile', rate:[280,470], dmg:20, spd:2.8, turn:0.028}},
  // v203 (Silvio): freighters, transports and gas miners fight with what
  // their model and table give them, as in FreeSpace - at a cruiser's beat
  freighter: {rate:[110,190], big:0,
              sec:{type:'missile', rate:[460,760], dmg:14, spd:2.6, turn:0.026}}
};
// Does a freighter carry any guns at all (model turrets or mount lists)?
// One without stays a target only the player may shoot (playerOnly).
function freighterArmed(e){
  // F173 (M39): a freighter the mission keeps neutral, guns or not - until
  // a scan unmasks her ('aufdecken' takes the flag off).
  if(e && e.unarmed) return false;
  // F33 (v250): until her model is drawn, mountsFor() hands back the
  // sprite's list, which can be empty - the Ma'at read unarmed for a second
  // after she warped in, then armed. The model's own gun table decides.
  const g = e && typeof F3D_GUNS !== 'undefined' ? F3D_GUNS[e.img] : null;
  if(g) return !!((g.primary && g.primary.length) || (g.beams && g.beams.length) ||
                  (g.flak && g.flak.length) || (g.secondary && g.secondary.length));
  const m = e && mountsFor(e.img);
  return !!(m && ((m.primary && m.primary.length) || (m.beams && m.beams.length) ||
                  (m.flak && m.flak.length) || (m.secondary && m.secondary.length)));
}

function rndR(r){ return (r[0] + Math.random()*(r[1]-r[0]))|0; }

// Gives every mount its own timer, randomly offset.
function initWeapons(e){
  const cfg = WPN[e.type]; if(!cfg) return;
  const m = mountsFor(e.img); if(!m) return;
  if(m.primary && m.primary.length)
    e.gunT = m.primary.map(function(q){ return (rndR(cfg.rate)*(q.g ? q.g.rate*Math.random() : 1))|0; });
  if(cfg.sec && m.secondary && m.secondary.length)
    e.secT = m.secondary.map(function(q){ return (rndR(cfg.sec.rate)*(q.sec ? q.sec.rate : 1)*Math.random())|0; });
  e.spreadT = 200 + (Math.random()*260|0);
}

// Sluggish but homing secondary weapon.
function eSecondary(x, y, fac, s, from){
  // FS1 round 6 (M26): a ship bound to her focus list (fireOnly) fires her
  // missiles at that list too. They went for the player and homed on
  // whatever was near - the Lucifer picked off the sentries of the Aquilae
  // Communications while she was meant to shoot at the installation only.
  // F242: a bomb needs a big ship, else she keeps it (false: not launched).
  const isBomb = (s.type === 'bomb');
  let foc = null;
  if(from && from.fireOnly){
    for(const id of String(from.beamFocus||'').split('>')) if(!foc) foc = byId(id).find(function(o){ return !o.dead && !(o.warp>0) && !(o.warpOut>0); }) || null;
    if(!foc) return;
    if(isBomb && !bombWorthy(foc)) return false;
  }
  else if(isBomb){ foc = aiBombTarget(from || {side:'enemy'}, x, y); if(!foc) return false; }
  else if(!playerSeen()) return;          // nothing to aim at: a Ptah out of sight (v170)
  const _at = foc || player;
  const ang = Math.atan2(_at.y-y, _at.x-x);
  sndAiSec(x, isBomb, y);
  const vs = pSpd(s.spd)*TEMPO_K;     // v212: pSpd
  eBullets.push({
    x:x, y:y,
    vx:Math.cos(ang)*vs, vy:Math.sin(ang)*vs,
    w:isBomb?15:11, h:isBomb?15:6,
    big:false, faction:fac||'ntf', tgt:foc||undefined,
    kind:s.type, dmg:s.dmg, hom:true, turn:s.turn, spd:vs,
    life:isBomb?560:440,
    hp:isBomb?1:0            // hp>0 means it can be shot down
  });
}

// Small craft carry the same load as the player: twenty missiles on a
// fighter, ten bombs on a bomber. Capital ships keep firing forever, they
// have magazines aboard. secAmmo of null means unlimited.
const SEC_AMMO_FIGHTER = 20, SEC_AMMO_BOMBER = 10;
function initSecAmmo(e){
  if(e.type==='fighter') e.secAmmo = SEC_AMMO_FIGHTER;
  else if(e.type==='bomber') e.secAmmo = SEC_AMMO_BOMBER;
  else e.secAmmo = null;
}

// F238: a bomber with the mission's own bombs, not (yet) on her attack order.
function bombsHeld(e){ return !!(e.secCfg && e.bef && (e.bef.t==='stay' || e.bef.t==='wp' || e.bef.t==='depart')); }

// Fire secondaries, each launcher on its own clock.
function fireSecondaries(e, cfg){
  if(!cfg || !cfg.sec || !e.secT) return;
  if(e.secAmmo!=null && e.secAmmo<=0) return;   // out of ordnance, guns only
  if(e.empT>0) return;                          // EMP: launchers dark too
  // F238 (M31, M32): a bomber that carries the mission's own bombs keeps them
  // for her attack order - standing by or on her way she fires guns only.
  if(bombsHeld(e)) return;
  const pts = entMounts(e,'secondary');
  if(!pts || !pts.length) return;
  if(e.bombRack){ tickBombLoad(e, pts, cfg.sec); return; }   // F254: the original's own bombs
  // An escort launches only when there is something to launch at.
  // Without this the load went out on the clock, straight to the right.
  // F235: a big ship's launchers take what her turrets may take (gunTarget),
  // within the reach of the round - never a ship that is only to be disabled.
  const _big = e.side==='ally' && !e.small && !ordSmall(e);
  const atg = _big ? gunTarget(e, 'A', e, pSpd(cfg.sec.spd)*TEMPO_K*ALLY_MSL_LIFE) :
              (e.side==='ally') ? nearestEnemy(e.x, e.y) : null;
  if(e.side==='ally' && !atg){
    for(let i=0;i<e.secT.length;i++) if(e.secT[i]<30) e.secT[i]=30;
    return;
  }
  const _sm = mountsFor(e.img), _sl = _sm && _sm.raw ? _sm.secondary : null;
  for(let i=0;i<pts.length && i<e.secT.length;i++){
    if(--e.secT[i] <= 0){
      // v199: a launcher of the model at its own FreeSpace rate and weight
      const _sq = _sl && _sl[i] && _sl[i].sec;
      e.secT[i] = (rndR(cfg.sec.rate) * (e.fireBoost||1) * (_sq ? _sq.rate : 1))|0;
      const _cs = (_sq && _sq.dmg !== 1) ? Object.assign({}, cfg.sec, {dmg: cfg.sec.dmg*_sq.dmg}) : cfg.sec;
      if(e.secAmmo!=null){
        if(e.secAmmo<=0) return;
        e.secAmmo--;
      }
      if(_big){ aSecondary(pts[i].x, pts[i].y, e.faction, Object.assign({}, _cs, {aDmg:_cs.dmg}), e, atg); continue; }
      const lo = aiLoadout(e);
      // F164 (v400): a loadout the mission handed this wing beats the one its
      // hull carries by default. Without this the Ursas of M34 fired the AI
      // table's Cyclops at 80 damage instead of the Harbinger their mission
      // gave them, and the round carried neither the warhead nor the reactor
      // its bomber was flying its run at - measured against her: 52 bombs
      // landed, the heaviest of them 53 damage against a reactor of 1500.
      if(lo && lo.s && !e.secCfg){
        // A launcher with nothing worth its load in sight waits.
        if(!aiSecondary(e, pts[i].x, pts[i].y, lo, _cs)){ e.secT[i] = 60; if(e.secAmmo!=null) e.secAmmo++; continue; }
        e.secT[i] = (e.secT[i]*(AI_SEC_RATE[lo.s]||1))|0;
      }
      else if((e.side==='ally' ? aSecondary : eSecondary)(pts[i].x, pts[i].y, e.faction, _cs, e) === false){
        e.secT[i] = 60; if(e.secAmmo!=null) e.secAmmo++;      // F242: nothing worth a bomb
      }
    }
  }
}

// The escort version. Same ordnance, but it goes into the player's bullet
// list and homes on enemies, otherwise an escort bomber would be carrying
// bombs it can never use against a capital ship.
// F164 (M34): the firing ship comes along now. The homing code has expected
// an escort's bomb to carry its capital ship since v189 ("an escort's bomb
// stays on its capital ship"), but nothing ever filled that in - so every
// bomb our bombers launched went after the nearest fighter instead of the
// hull they were flying their run on, and on the Lucifer it never reached a
// reactor at all. focusOn is what smallTarget already set on the bomber.
const ALLY_MSL_LIFE = 220;     // steps an escort's missile flies
// at: the target a big ship's launcher has picked (F235); her round does the
// same damage as a hostile launcher's (aDmg).
function aSecondary(x, y, fac, s, from, at){
  const isBomb = (s.type === 'bomb');
  let foc = at || ((from && from.focusOn && !from.focusOn.dead &&
               enemies.indexOf(from.focusOn) >= 0) ? from.focusOn : null);
  // F242: a bomb needs a big ship, else she keeps it (false: not launched).
  if(isBomb && !bombWorthy(foc)){ foc = aiBombTarget(from || {side:'ally'}, x, y); if(!foc) return false; }
  // F164 (v399): and the reactor its bomber is working, so the bomb does not
  // pick a different one on the way in.
  const far = (foc && from && from.aimReactor && !from.aimReactor.dead &&
               foc.reactors && foc.reactors.indexOf(from.aimReactor) >= 0)
            ? from.aimReactor : null;
  const tg = foc || nearestEnemy(x, y);
  const ang = tg ? Math.atan2(tg.y-y, tg.x-x) : 0;
  sndAiSec(x, isBomb, y);
  pBullets.push({
    x:x, y:y,
    vx:Math.cos(ang)*pSpd(s.spd)*TEMPO_K, vy:Math.sin(ang)*pSpd(s.spd)*TEMPO_K,
    w:isBomb?16:18, h:isBomb?16:6,
    sec:true, type:s.type, homing:true, life:isBomb?300:ALLY_MSL_LIFE,
    target:foc, aimR:far,
    // F164 (M34): a wing with a loadout of its own carries its own warhead
    // (aDmg, from the weapon's line in 56_banks.js - a Harbinger is 3200,
    // this generic round 80). Without aDmg nothing changes for any wing
    // that has no loadout named by its mission.
    ally:true, fac:fac, f:s.f || null, dmg:(s.aDmg != null) ? s.aDmg : (isBomb?80:35)
  });
}

// Capital ships: every turret reloads on its own clock.
// Worauf ein Grosskampfschiff haelt. Verbuendete Grosskampfschiffe zuerst:
// dafuer sind die Geschuetze gebaut. Sonst der Spieler.
// F142 (M28): a ship with fireOnly shoots at what stands in her beamFocus
// list and at nothing else - not her beams, not her guns, not her
// anti-fighter turrets. Silvio, 25.11.2026, after the Lucifer's turrets
// picked off two escape pods: "Als ich sagte sie soll sich nur auf die
// Station konzentrieren, meinte ich auch diese Laser."
function focusBlocks(o, t){
  if(!o || !o.fireOnly) return false;
  if(!t || !t.uid) return true;
  return String(o.beamFocus||'').split('>').indexOf(t.uid) < 0;
}
function capGunTarget(e){
  let best=null, bd=1e9;
  // In the gas the gunners see our ships no further than the player
  // (v169): a capital across the field is out of their sight.
  const fog = nebulaOn() ? CAP_NEBULA_SIGHT*CAP_NEBULA_SIGHT : Infinity;
  for(const a of allies){
    if(a.dead || a.small || a.hidden || a.ignored) continue;  // F173: hidden; F174: ignored
    if(focusBlocks(e, a)) continue;              // F142: not on her list
    const d=(a.x-e.x)*(a.x-e.x)+(a.y-e.y)*(a.y-e.y);
    if(d > fog && !tagged(a)) continue;
    if(d<bd){ bd=d; best=a; }
  }
  // F142: she is here for her list only - no falling back to the player.
  if(e.fireOnly || e.noPlayer) return best;     // F195: noPlayer - never the player either
  // A ship that cannot be locked (the Pegasus) is not a target for the
  // guns either; with nothing else in reach they hold fire.
  if(best || canLockOn(player)) return best || player;
  // In a nebula nobody holds a lock, but gunners still see a ship that
  // comes close enough - and fire wider. Beams stay blind.
  if(nebulaOn() && player.ship!==STEALTH_HULL && playerSeen() && GS==='playing' &&
     Math.hypot(player.x-e.x, player.y-e.y) < CAP_NEBULA_SIGHT) return player;
  return null;
}
const CAP_NEBULA_SIGHT = 460;   // how far a capital's gunners see in the gas

// -- CAPITAL FLAK ---------------------------------------------
// One flak gun on every capital from a cruiser up, firing off a primary mount
// the ship already carries. No new mount data, and a hull that grows a mount
// later grows a flak position with it.
const FLAK_TYPES       = {cruiser:1, corvette:1, destroyer:1, boss:1};
const FLAK_RATE        = [115, 205];  // steps between rounds, rolled each time
// v209: shell speed and the distances of the wall times TEMPO_K, the
// shrapnel is scaled in shardSpread()
const FLAK_SPD         = 6.0*TEMPO_K;
const FLAK_DIST        = 300*TEMPO_K; // how far out the wall stands
const FLAK_MIN         = 110*TEMPO_K; // and no nearer, or it bursts on itself
// A gun on the right must not build its wall off the left of the screen. The
// burst point is pulled back until it sits this far inside the field.
const FLAK_EDGE_KEEP   = 130;
const FLAK_SHARDS      = 8;
const FLAK_SHARD_DMG   = 3;
const FLAK_SHARD_SPD   = 2.6;
const FLAK_SHARD_RANGE = 62;
function flakHas(e){
  if(e.noFlak) return false;
  // v199: a hull with a model has flak where her model has flak turrets
  const m = (typeof mountsFor === 'function') ? mountsFor(e.img) : null;
  if(m && m.raw) return !!(m.flak && m.flak.length);
  return !!FLAK_TYPES[e.type];
}
// The shrapnel. An allied gun throws it into the player's list so it bites
// enemies; an enemy gun into the enemy list so it bites the player and the
// escorts. Same star shape either way.
function flakBurst(x, y, ally, fac, mul, frt){
  mul = mul || 1;
  const dw = priDef('dante');     // the flak is the Dante
  // Uneven like every other burst, see shardSpread().
  for(const q of shardSpread(FLAK_SHARDS, FLAK_SHARD_SPD, FLAK_SHARD_RANGE)){
    const vx = Math.cos(q.a)*q.spd, vy = Math.sin(q.a)*q.spd;
    if(ally) pBullets.push({x:x, y:y, vx:vx, vy:vy, w:q.w, h:q.h,
                            dmg:FLAK_SHARD_DMG*q.mul*mul, ally:true, fac:fac,
                            pLife:q.life, shard:true, col:dw.col, glow:dw.glow});
    else     eBullets.push({x:x, y:y, vx:vx, vy:vy, w:q.w, h:q.h,
                            dmg:FLAK_SHARD_DMG*q.mul*mul, faction:fac, big:false, frt:!!frt,
                            eLife:q.life, shard:true, col:dw.col, glow:dw.glow});
  }
  sndStart('burst_dante', x, 1, false, 'ai_sec', y);
  spawnFireball(x + (Math.random()-0.5)*8, y + (Math.random()-0.5)*8,
                16 + Math.random()*8, 13 + Math.random()*6);
}
// Where the wall stands: as far out as the target, inside the two limits, and
// pulled back again if that would put the burst off the far side.
function flakReach(px, py, ang, want){
  let d = Math.max(FLAK_MIN, Math.min(FLAK_DIST, want));
  const cx = Math.cos(ang), cy = Math.sin(ang);
  for(let k=0;k<12;k++){
    const bx = px + cx*d, by = py + cy*d;
    if(bx >= WX0+FLAK_EDGE_KEEP && bx <= WX1-FLAK_EDGE_KEEP && by >= WY0-HUD_H && by <= WY1) break;
    d -= 22;
    if(d <= FLAK_MIN){ d = FLAK_MIN; break; }
  }
  return d;
}
function flakFire(e, ally){
  if(!flakHas(e) || e.dead || e.warp>0 || e.warpOut>0) return;
  if(holdsFire(e) || !subOK(e,'weapons')) return;
  // F142 (M28): flak is thrown at small craft, and a ship bound to her
  // focus list has no business with them - the station is not a fighter.
  if(e.fireOnly) return;
  const _fm = (typeof mountsFor === "function") ? mountsFor(e.img) : null;
  if(_fm && _fm.raw){ flakTurrets(e, ally, _fm.flak); return; }
  if(e.flakT===undefined) e.flakT = rndR(FLAK_RATE)|0;
  if(--e.flakT > 0) return;
  // An anti fighter platform (Aten) fires its flak more often.
  const _tr = HULL_TRAITS[e.img];
  e.flakT = (rndR(FLAK_RATE) / ((_tr && _tr.flak) || 1))|0;
  const pts = entMounts(e,'primary');
  if(!pts || !pts.length) return;
  const p  = pts[(Math.random()*pts.length)|0];
  // F202: flak takes small craft only (GRUNDREGELN 4).
  const tg = gunTarget(e, 'K', p, Infinity);
  if(!tg) return;
  const ang  = Math.atan2(tg.y-p.y, tg.x-p.x);
  const want = Math.hypot(tg.x-p.x, tg.y-p.y);
  const d    = flakReach(p.x, p.y, ang, want);
  const fuse = Math.max(1, Math.round(d/FLAK_SPD));
  const vx = Math.cos(ang)*FLAK_SPD, vy = Math.sin(ang)*FLAK_SPD;
  // The flak of a capital ship is the Dante (Silvio): its shell, its
  // colours and its sound.
  const dw = priDef('dante');
  sndStart('wpn_dante', p.x, 1, false, 'ai_fire', p.y);
  if(ally) pBullets.push({x:p.x, y:p.y, vx:vx, vy:vy, w:11, h:5,
                          dmg:FLAK_SHARD_DMG, ally:true, fac:e.faction,
                          flak:true, fuse:fuse, col:dw.col, glow:dw.glow});
  else     eBullets.push({x:p.x, y:p.y, vx:vx, vy:vy, w:11, h:5,
                          dmg:FLAK_SHARD_DMG, faction:e.faction, big:false, frt:e.type==='freighter',
                          flak:true, fuse:fuse, col:dw.col, glow:dw.glow});
}

// v199: every flak turret of the model on its own beat, at the rate and
// weight of its FreeSpace flak against the Standard Flak the old single
// gun stood for.
function flakTurrets(e, ally, fl){
  if(!fl || !fl.length) return;
  const _tr = HULL_TRAITS[e.img], boost = (_tr && _tr.flak) || 1;
  if(!e.flakTs) e.flakTs = fl.map(function(q){ return (rndR(FLAK_RATE)*q.fk.rate*Math.random())|0; });
  const pts = entMounts(e,'flak');
  if(!pts) return;
  for(let i=0;i<pts.length && i<e.flakTs.length;i++){
    if(--e.flakTs[i] > 0) continue;
    e.flakTs[i] = (rndR(FLAK_RATE)*fl[i].fk.rate/boost)|0;
    const p0 = pts[i];
    const tg = gunTarget(e, 'K', p0, Infinity);   // F202: flak at small craft only
    if(!tg) continue;
    if(typeof mountCanAim === 'function' && !mountCanAim(e, fl[i], p0.x, p0.y, tg.x, tg.y)){ e.flakTs[i] = 15; continue; }
    // v263 (F82): the shell leaves from where the turret is seen, in the
    // play plane, aimed from there - no rise from her depth any more.
    const p = capSeenPt(e, p0.x, p0.y, fl[i]);
    const ang  = Math.atan2(tg.y-p.y, tg.x-p.x);
    const want = Math.hypot(tg.x-p.x, tg.y-p.y);
    const d    = flakReach(p.x, p.y, ang, want);
    const fuse = Math.max(1, Math.round(d/FLAK_SPD));
    const vx = Math.cos(ang)*FLAK_SPD, vy = Math.sin(ang)*FLAK_SPD;
    const dw = priDef('dante'), mul = fl[i].fk.dmg;
    if(typeof f3dAim === 'function') f3dAim(e, fl[i].ti, tg.x, tg.y);
    const hidE = (typeof mountHid === 'function' && mountHid(e, fl[i])) ? e : null;
    sndStart('wpn_dante', p.x, 1, false, 'ai_fire', p.y);
    const fz = 0;                       // v263 (F82): already in the plane (capSeenPt)
    if(ally) pBullets.push({x:p.x, y:p.y, vx:vx, vy:vy, w:11, h:5,
                            dmg:FLAK_SHARD_DMG*mul, ally:true, fac:e.faction,
                            flak:true, fuse:fuse, fmul:mul, col:dw.col, glow:dw.glow, hidE:hidE, hz0:fz});
    else     eBullets.push({x:p.x, y:p.y, vx:vx, vy:vy, w:11, h:5,
                            dmg:FLAK_SHARD_DMG*mul, faction:e.faction, big:false, frt:e.type==='freighter',
                            flak:true, fuse:fuse, fmul:mul, col:dw.col, glow:dw.glow, hidE:hidE, hz0:fz});
  }
}

// F174 (M44): a hostile ship standing hidden in the EMP field is silent
// until her stage is revealed ('aufdecken'). Ours keep their old rule.
function holdsFire(e){
  // F234 (M10): neutral in the original (silent), or playing dead until she is
  // provoked (holdFire). Asked only in ordEnemy() before, so a freighter that
  // flies the old way (dockTo without an order) went on firing: the Turtles.
  if(e && (e.silent || e.holdFire)) return true;
  // F259 (M41): nobody fires while the player's cover holds, the big guns of a
  // ship under orders included.
  if(e && typeof coverHolds === 'function' && coverHolds() && enemies.indexOf(e) >= 0) return true;
  // F221 (M23): the Lucifer over Vasuda Prime is scenery to the last turret
  // until a capital ship of ours is called in, not only with her beams.
  if(e && e.beamsWhenCalled && typeof CALLED_CAP !== 'undefined' && !CALLED_CAP) return true;
  return !!(e && (e.noFire || (e.hidden && e.side !== 'ally' && allies.indexOf(e) < 0)));
}
function capitalFire(e){
  hullTraitsOnce(e);
  if(holdsFire(e)) return;
  if(!subOK(e,'weapons')) return;          // guns are out
  const cfg = WPN[e.type] || WPN.cruiser;
  const pts = entMounts(e,'primary');
  const _mm = mountsFor(e.img), _mp = _mm ? _mm.primary : null;
  if(pts && pts.length && e.gunT){
    for(let i=0;i<pts.length && i<e.gunT.length;i++){
      if(--e.gunT[i] <= 0){
        // Each mount carries its own gun (57_turrets.js) at its own beat.
        const g0 = capGun(e, i);
        // F202 (GRUNDREGELN 4): refire, damage, reach and allowed targets
        // from the weapon's sheet record (57x_guns.js).
        const g = gunShot(g0), _gz = gunZ(g0);
        e.gunT[i] = gunWait(g0, (rndR(cfg.rate) * g.rate * (e.fireBoost||1) * corneredMult(e))|0);
        const eScat = subOK(e,'sensors') ? 1 : 4;   // blind gunnery sprays
        // A bomb on its way in comes first (point defence), for a gun that
        // may take small targets, then the nearest foe it may hit.
        const bomb = (_gz === 'A' || _gz === 'K') ? pdTarget(e, pts[i], false) : null;
        const gt = bomb || gunTarget(e, _gz, pts[i], gunRange(g0));
        if(!gt) continue;
        // v198: a turret facing away from the target holds its fire
        const _md = _mp && _mp[i];
        if(_md && _md.n3 && typeof mountCanAim === 'function' && !mountCanAim(e, _md, pts[i].x, pts[i].y, gt.x, gt.y)){
          e.gunT[i] = 12 + (Math.random()*18|0); continue;
        }
        // v263 (F82): from where the turret is seen, aimed from there.
        const _sp = capSeenPt(e, pts[i].x, pts[i].y, _md);
        const ga = (bomb ? leadAngle(_sp.x, _sp.y, bomb, pSpd(g.spd)*TEMPO_K)
                         : Math.atan2(gt.y-_sp.y, gt.x-_sp.x))
                 + (Math.random()-0.5)*0.10*eScat*g.scat;
        sndCapShot(pts[i].x, pts[i].y, g.snd, !!g.big);   // F42
        if(_md && typeof f3dAim === 'function') f3dAim(e, _md.ti, gt.x, gt.y);
        capGunShot(e, _sp.x, _sp.y, ga, g, false, !!bomb,
                   (_md && typeof mountHid === 'function' && mountHid(e, _md)) ? e : null, _md);
      }
    }
    // Bosses also throw out a spread pattern
    if(e.type==='boss' && --e.spreadT <= 0){
      e.spreadT = 260 + (Math.random()*280|0);
      const p = pts[(Math.random()*pts.length)|0];
      eSpread(p.x, p.y, e.faction);
    }
  } else if(--e.fT <= 0){
    // Fallback in case a ship has no primary mounts
    // Aimed as well, not straight to the left.
    e.pat++;
    const ft = capGunTarget(e);
    if(ft){
      const fa = (x,y) => Math.atan2(ft.y-y, ft.x-x) + (Math.random()-0.5)*0.10;
      if(e.pat%3===0) eBig(e.x,e.y,e.faction,fa(e.x,e.y));
      else { eSmall(e.x,e.y,e.faction,fa(e.x,e.y)); eSmall(e.x,e.y-20,e.faction,fa(e.x,e.y-20)); eSmall(e.x,e.y+20,e.faction,fa(e.x,e.y+20)); }
    }
    e.fT = e.fR;
  }
  fireSecondaries(e, cfg);
  flakFire(e, false);
}

// A turret of its own, as in FreeSpace (the dorsal gun of the Ursa and
// the Medusa, mount list 'turret'): it fires by itself at the nearest
// hostile in reach within the half circle above the hull, also when
// the player flies the ship - he has no say over it. Always a Subach,
// whatever the main guns are, and at half the weight of one Subach
// barrel and a slower beat, so it helps without taking over.
const TURRET_WPN = 'hl7', TURRET_CD = 30, TURRET_DMG = 0.5;
function turretTick(o, isPlayer){
  const key = isPlayer ? player.ship : o.img;
  const m = mountsFor(key);
  if(!m || !m.turret || !m.turret.length) return;
  if(o.turT > 0){ o.turT--; return; }
  const sc = isPlayer ? playerSc() : o.sc, a = o.ang || 0;
  const pts = mountList(key, o.x, o.y, sc, o.flip||false, 'turret', a);
  if(!pts || !pts.length) return;
  // Shivan hulls (Nephilim, Seraphim) carry a Shivan Light Laser up there.
  const shiv = !isPlayer && o.faction==='shivan';
  // v209: reach and bolt speed times TEMPO_K (same flight time)
  const wp = priDef(shiv ? 'shl' : TURRET_WPN), reach = (wp.range || 330)*TEMPO_K, vs = wp.spd*TEMPO_K;
  // Above the hull: the sprite's up, turned with the ship.
  const ux = Math.sin(a), uy = -Math.cos(a);
  const mine = isPlayer || o.side==='ally';
  const list = mine ? enemies : (o.noPlayer ? [] : [player]).concat(allies);
  let best = null, bd = reach;
  for(const t of list){
    if(!t || t===o || t.dead || t.warp>0 || t.warpOut>0 || t.scenery || t.invuln) continue;
    // F142 (M28): her anti-fighter turrets keep to her list as well - this
    // is what shot the escape pods out of the sky in v352.
    if(focusBlocks(o, t)) continue;
    if(t.type==='asteroid' || (mine && !isPlayer && gunsSpare(t))) continue;
    if(t===player && (GS!=='playing' || !playerSeen())) continue;
    const dx = t.x-pts[0].x, dy = t.y-pts[0].y, d = Math.hypot(dx, dy);
    if(d >= bd || dx*ux + dy*uy < 0) continue;
    bd = d; best = t;
  }
  if(!best){ o.turT = 10; return; }
  o.turT = TURRET_CD;
  for(const p of pts){
    const ang = leadAngle(p.x, p.y, best, vs) + (Math.random()-0.5)*0.06;
    if(mine){
      pBullets.push({x:p.x, y:p.y, vx:Math.cos(ang)*vs, vy:Math.sin(ang)*vs,
                     w:14, h:3, dmg:volleyDmg(1)*wp.dmg*TURRET_DMG,
                     col:wp.col, glow:wp.glow, pLife:Math.max(1, Math.round(reach/vs)),
                     ally:!isPlayer, fac:o.faction, turret:true});
    } else {
      eSmall(p.x, p.y, o.faction, ang, aiBoltSpd(wp), eVolleyDmg(1)*wp.dmg);
      const tb = eBullets[eBullets.length-1];
      tb.sm = true; tb.col = wp.col; tb.glow = wp.glow;
    }
  }
  if(isPlayer) sndPlay('wpn_subach', o.x, 0.6);
  else sndStart(shiv ? 'wpn_shivan_light' : 'wpn_subach', o.x, 1, false, 'ai_fire', o.y);
}

// Freighters that carry guns (the gas miners): their primary mounts fire
// like a slow cruiser battery, at allied capital ships first, else the
// player. No missiles and no flak - they are working ships.
// Until v202 only these three fired, from freighterGuns(); since v203 every
// armed freighter fires through capitalFire() (Silvio: as in FreeSpace).
const FREIGHTER_GUNS = {gmzephyrus:1, gmanuket:1, gmrahu:1};
const FREIGHTER_GUN_RATE = [150, 240];
function freighterGuns(e){
  if(e.dead || e.warp>0 || e.warpOut>0 || holdsFire(e)) return;
  if(!subOK(e,'weapons')) return;
  const m = mountsFor(e.img);
  if(!m || !m.primary || !m.primary.length) return;
  if(!e.gunT) e.gunT = m.primary.map(function(){ return (rndR(FREIGHTER_GUN_RATE)*Math.random())|0; });
  const pts = entMounts(e, 'primary');
  if(!pts) return;
  for(let i=0;i<pts.length && i<e.gunT.length;i++){
    if(--e.gunT[i] > 0) continue;
    e.gunT[i] = rndR(FREIGHTER_GUN_RATE)|0;
    // Aimed by eye: in the gas of M39 nobody holds a lock, but these
    // gunners still see the ship they are shooting at.
    const gt = capGunTarget(e) || (GS==='playing' && !e.noPlayer ? player : null);
    if(!gt) continue;
    sndAiShot(pts[i].x, pts[i].y);
    eSmall(pts[i].x, pts[i].y, e.faction, Math.atan2(gt.y-pts[i].y, gt.x-pts[i].x)+(Math.random()-0.5)*0.10);
  }
}

// Damage of one primary volley. A ship with four barrels should
// beat one with a single barrel, but not by a factor of four,
// otherwise mount count alone decides the game.
// Small craft use the same principle as the player: a hull with four
// barrels fires four bolts, but the volley is worth about one and a half
// single barrels rather than four. Without this the Ursa hit for twice
// what any other bomber did purely because of its mount count.
// Lowered from 8. With the old grace window only one bolt of a salvo ever
// reached the player, so the figure was never actually paid in full. Now
// it is, from every attacker at once, which turned five DPS into fifty.
const E_VOLLEY_BASE = 5;        // total volley damage at one barrel
const E_VOLLEY_PER_EXTRA = 0.18;
function eVolleyDmg(n){
  if(!n || n < 1) n = 1;
  return (E_VOLLEY_BASE * (1 + (n-1)*E_VOLLEY_PER_EXTRA)) / n;
}

const VOLLEY_BASE = 44;
const VOLLEY_PER_EXTRA = 0.15;
function volleyDmg(n){
  if(!n || n < 1) n = 1;
  return (VOLLEY_BASE * (1 + (n-1)*VOLLEY_PER_EXTRA)) / n;
}

const PLAYER_W_FIGHTER = 58;   // target width in pixels
const PLAYER_W_BOMBER  = 66;

// Player flight. Top speed is a hard cap in pixels per logic step, not a
// fraction of the remaining distance. That is what keeps a tap from
// reading as a teleport, and the resulting lag behind the finger is also
// what the nose aims along.
const PLAYER_SPD_FIGHTER = 3.2;   // 320 px per second, field crossed in ~2.5 s
const PLAYER_SPD_BOMBER  = 2.4;
const AIM_DEAD = 4*SCR_K;   // v210: SCR_K (TEMPO_K is 1 again)          // pointer distance in px below which the aim holds
const PLAYER_TURN = 0.14;    // max heading change per logic step, half turn in ~0.22 s
// Inside the hold radius the pointer only turns the ship. Past it speed
// ramps up across a band rather than switching on hard, so small
// corrections stay fine grained. The radius follows the hull size, since
// a fixed number would sit inside the sprite of a large bomber.
const HOLD_R_MULT = 1.2;     // multiple of the half sprite extent
// v209: the pointer is read on the screen, so its distances are v207's
// screen distances in the world (v210: SCR_K, the ring stays as in v209)
const HOLD_R_MIN  = 26*SCR_K;
const HOLD_BAND   = 45*SCR_K;     // px over which speed climbs from zero to full
// Inertia of the player's ship, by how nimble the hull is (its turn rate):
// the time it takes to reach full speed from a standstill, and to stop
// again. An interceptor (turn 0.18) takes about a fifth of a second, a heavy
// bomber (0.10) twice as long. Stopping takes a little longer than speeding
// up, so the ship glides.
const INERTIA_T_FAST = 0.20, INERTIA_T_SLOW = 0.42;   // seconds, turn 0.18 and 0.10
const INERTIA_BRAKE  = 1.25;                         // stopping time against speeding up
function playerInertia(){
  const tr = Math.max(0, Math.min(1, ((player.turn||0.14) - 0.10) / 0.08));
  const ta = INERTIA_T_SLOW + (INERTIA_T_FAST - INERTIA_T_SLOW)*tr;
  const spd = playerTop();             // F240: the same time to full speed on the burner
  return {acc: spd/(ta*TICK_HZ), brake: (player.spd || 3)/(ta*INERTIA_BRAKE*TICK_HZ)};
}
// How hard the drive burns: with the speed along the nose, for the flame.
function playerThrust(){
  if(AB.on) return 1.2;                // F240: full; the flame itself changes in f3dThDraw
  const a = player.head||0, spd = player.spd||3;
  const f = ((player.mvx||0)*Math.cos(a) + (player.mvy||0)*Math.sin(a)) / spd;
  return Math.max(0.45, Math.min(1.35, 0.85 + 0.5*f));
}

// Enemy small ship flight.
// v166: a little faster and noticeably tighter in the turn, so they come
// back round onto the target instead of drifting through wide loops.
// Fighters 2.2 / 0.050 and bombers 1.5 / 0.032 before.
const EFIGHTER_SPD = 2.4*TEMPO_K, EBOMBER_SPD = 1.6*TEMPO_K;      // player does 3.2, so he can disengage (v209: TEMPO_K)
const EFIGHTER_TURN = 0.066, EBOMBER_TURN = 0.038;
const ATTACK_QUOTA = 3;      // how many may run in at the same time
// Rammstoss. Ein Bomber traegt Bomben, deshalb reisst er ein Loch und
// stirbt dabei selbst. Der Wert ist ein Anteil des Ziels, nicht fest:
// sonst waere derselbe Stoss gegen einen Kreuzer toedlich und gegen einen
// Zerstoerer wirkungslos.
// Ein Kreuzer, der rammt, nimmt sein Ziel zu einem Drittel mit. Er ist
// kein Jaeger: das soll den Kampf entscheiden, nicht anknabbern.
// Kamikaze is the Hammer of Light's doctrine and nobody else's. Under the
// old rule every bomber on the field rammed, so once the cycle moved on the
// NTF and the Shivans inherited a tactic that was never theirs. rammer is
// the exception a mission hands out by name, for a wing briefed to do it.
// Both the contact test and the double chevron over the ship read this, so
// the warning and the behaviour cannot drift apart.
function ramsOnContact(e){
  // v240: the Vasudans of the FS1 strand are no Hammer of Light; their
  // bombers carry the faction tag 'hol' only for their hulls and colours.
  const holDoctrine = !(typeof missionOrig !== 'undefined' && missionOrig && (currentEra === 'fs1' || currentEra === 'str'));
  return !!e.rammer || !!e.kami || (e.type==='bomber' && e.faction==='hol' && holDoctrine);
}
// F246 (Silvio, 25.12.2026: "Ja, wie im Original"): a ship flagged kamikaze in
// the mission file carries its '+Kamikaze Damage' (kami, in table points). The
// blow is worth that, on the same scale as every hull and weapon of the sheets.
// 0 for a ship without the flag: the shares below stand.
function kamiDmg(e){
  if(!e || !e.kami) return 0;
  return Math.max(1, Math.round(e.kami * SHEETS[sheetStrand()].f.huelle_schild_schaden));
}
const RAM_PCT_CAPITAL = 0.34;
const RAM_PCT_BOMBER  = 0.04;
const RAM_PCT_FIGHTER = 0.02;
// Wie tief die Rumpfe ineinander stehen muessen, damit es als Treffer gilt
// und nicht als knapper Vorbeiflug.
const RAM_OVERLAP = 6;
// Wie tief ein rammendes Grosskampfschiff im Ziel stehen muss, gemessen an
// seiner eigenen halben Groesse. Eine Zahl zum Drehen: hoeher heisst, er
// faehrt weiter hinein, bevor es ihn zerreisst.
const CAP_RAM_BITE = 0.85;
// Wie viel zuegiger ein Rammkurs steigt und sinkt als er vorwaerts faehrt.
// Ohne das kriecht er die Hoehe hoch und ist laengst da, bevor er auf Hoehe
// ist.
const CAP_RAM_CLIMB = 3.4;
const ATTACK_BREAK = 45;     // distance at which a run counts as delivered (55 before v166)
const ATTACK_PASS  = 55;     // steps of flying straight through afterwards (95 in v162-v165)
const ATTACK_PASS_FI = 30;   // fighters (v166): short break, then straight back in
const STAND_BAND   = 30;     // tolerance around the preferred distance
// Separation has to start early: a fighter turns at 0.05 rad per step
// and moves at 2.2, so its turning circle is about 44 px. Reacting only
// at that range leaves no room to steer clear. The small direct nudge
// on top handles head on passes, which steering alone cannot.
const SEP_R = 100, SEP_F = 1.4;  // separation radius and strength
const SEP_PUSH = 0.35;           // max px per step of direct sidestep
// Wide enough to act in: a fighter at 2.2 px per step turning 0.05 rad per
// step needs about 44 px just to come round, so the old 55 left no room.
const EDGE_M = 90;           // margin inside which the field edge pushes back
// The edge has to be able to outweigh a target sitting straight behind it.
// At equal strength the two cancelled and the ship stopped steering.
const EDGE_F = 3.0;
// A rotating hull is as tall as it is wide when it stands on its nose, so
// a fixed margin cannot hold it. Same rule the player has had since v26:
// keep half of the larger sprite extent clear.
const BOUND_MIN = 14;
function shipBound(e){
  const img = IMGS[e.img];
  if(!img) return BOUND_MIN;
  return Math.max(BOUND_MIN, Math.max(img.width, img.height)*e.sc*0.5);
}
// v212 (Silvio, as the demo): only with the nose almost on the target
const EFIRE_CONE = 0.12;     // half angle in rad within which they will shoot (0.50 before v212)
const EFIRE_RANGE = 660*TEMPO_K;     // v212: as the demo, about half the screen
// v211 (Silvio, as in FS): the AI's bolts fly as fast as the same gun's
// on the player (aiBoltSpd: 9 = 450 m/s), not half of it any more
const EBULLET_SPD = 9*TEMPO_K*((typeof EKK !== 'undefined') ? EKK : 1);   // v212: &ekk test switch
// Fire from a distance has to be inaccurate, otherwise standing off is
// simply better than closing in and the player gets picked apart from
// behind with no counterplay.
const ESPREAD_NEAR = 0.02, ESPREAD_FAR = 0.17;

// A side view sprite rotated past the vertical ends up on its back:
// cockpit down, gear up. Mirroring instead keeps it readable, at the cost
// of a flip at the crossing. The heading is a full 360 degrees either way,
// this only decides how it is drawn. Set to false for true rotation.
const KEEP_UPRIGHT = true;
const FLIP_HYST = 0.12;      // dead band so a hull hovering near vertical cannot flicker

// Turns a heading into a draw angle and a mirror flag. curFlip is the
// ship's current flag, which is what gives the crossing its hysteresis.
function poseFor(h, curFlip){
  let a = h;
  while(a >  Math.PI) a -= Math.PI*2;
  while(a < -Math.PI) a += Math.PI*2;
  if(!KEEP_UPRIGHT) return {ang:a, flip:false};
  const c = Math.cos(a);
  const left = curFlip ? (c < FLIP_HYST) : (c < -FLIP_HYST);
  if(!left) return {ang:a, flip:false};
  // Mirrored first, then rotated by a-PI, the nose still points along h
  // and the hull stays the right way up.
  let b = a - Math.PI;
  while(b >  Math.PI) b -= Math.PI*2;
  while(b < -Math.PI) b += Math.PI*2;
  return {ang:b, flip:true};
}

// Where to shoot so a moving target and the bolt arrive together.
function leadAngle(ex, ey, t, bs){
  const d = Math.hypot(t.x-ex, t.y-ey);
  const tof = d / (bs || EBULLET_SPD);
  return Math.atan2(t.y + (t.vy||0)*tof - ey, t.x + (t.vx||0)*tof - ex);
}

function playerSc(key){
  const img = IMGS[key || player.ship];
  if(!img || !img.width) return 0.28;
  // v208: her real length, as every other hull (hullScale)
  const k = key || player.ship;
  if(HULL_LEN[k]) return hullScale(k, 0.28);
  const isBomber = isBomberHull(k);
  const target = isBomber ? PLAYER_W_BOMBER : PLAYER_W_FIGHTER;
  return Math.min(0.6, target/img.width);
}

// F103 stage 3: the mount offsets are shares of the frame (dy x half its
// height, a thruster's w as well). The frame now has the model's height, so
// they are scaled once by old height / new height - every point stays where
// it was on the field.
const F103_MNT = {};
function f103Mounts(key, m){
  const o = m && typeof f103Frame === 'function' ? f103Frame(key) : null;
  if(!o) return m;
  if(F103_MNT[key]) return F103_MNT[key];
  const k = o.sprite[1]/f103H(o, o.sprite[0]), c = {};
  for(const a in m){
    const v = m[a];
    c[a] = !Array.isArray(v) ? v : v.map(function(q){
      if(!q || typeof q !== 'object' || typeof q.dy !== 'number') return q;
      const n = Object.assign({}, q, {dy: q.dy*k});
      if(typeof q.w === 'number') n.w = q.w*k;
      return n;
    });
  }
  return (F103_MNT[key] = c);
}
function mountsFor(key){
  const m = f103Mounts(key, (typeof MOUNTS !== 'undefined' && key && MOUNTS[key]) ? MOUNTS[key] : null);
  // v198: hulls with a model have their guns on its turrets (59_field3d.js)
  return (m && typeof f3dMounts === 'function') ? f3dMounts(key, m) : m;
}
function spriteFacing(key){
  const m = mountsFor(key);
  return (m && m.facing === 'left') ? 'left' : 'right';
}
// Does the sprite need mirroring to face the direction we want?
// wantLeft = true for enemies, false for the player and escorts.
function needsFlip(key, wantLeft){
  if(!key) return false;
  return spriteFacing(key) !== (wantLeft ? 'left' : 'right');
}
// Returns world coordinates for every mount of one category.
function mountList(key, cx, cy, sc, flip, kind, ang){
  const m = mountsFor(key), img = IMGS[key];
  if(!m || !img || !m[kind] || !m[kind].length) return null;
  const hw = img.width*sc/2, hh = img.height*sc/2, s = flip ? -1 : 1;
  if(!ang) return m[kind].map(p => ({x: cx + hw*p.dx*s, y: cy + hh*p.dy}));
  const ca = Math.cos(ang), sa = Math.sin(ang);
  return m[kind].map(p => {
    const px = hw*p.dx*s, py = hh*p.dy;
    return {x: cx + px*ca - py*sa, y: cy + px*sa + py*ca};
  });
}
function entMounts(e, kind){
  return mountList(e.img, e.x, e.y, e.sc, e.flip, kind, e.ang || 0);
}
// Picks n points from a mount list, rotating across fire cycles.
function volley(pts, pat, n){
  const out = [];
  const c = Math.min(n, pts.length);
  for(let i=0;i<c;i++) out.push(pts[(pat*c+i) % pts.length]);
  return out;
}

// ── ENGINE PLUMES ──────────────────────────────────────────
// White at the core, faction colour outside.
function thrusterCol(faction){
  if(faction === 'vasudan') return '#ffbb22';
  if(faction === 'shivan')  return '#ff3322';
  // The NTF flies Terran hulls, and so do the escorts. Since escorts now
  // put fighters of their own into the fight, the two sides have to be
  // told apart in the middle of a dogfight. The drive plume is part of
  // the ship rather than a symbol pasted over it, and violet sits clear
  // of Terran blue, Vasudan amber and Shivan red.
  if(faction === 'ntf')     return '#a06bff';
  // Renegade Terrans fly standard Terran hulls, exactly as the GTI did in
  // Silent Threat and the Traitors wings do in Avenging Angels. There is
  // no separate paint scheme to give them, so the drive plume carries the
  // IFF: mint green sits clear of Terran blue, NTF violet, Vasudan amber
  // and Shivan red.
  if(faction === 'renegade') return '#48ffb0';
  // Hammer of Light: vasudanische Ruempfe, aber nicht die Gemeinschafts-
  // flotte. Tiefes Orange, klar getrennt vom Bernstein der verbuendeten
  // Vasudaner und vom Rot der Shivaner.
  if(faction === 'hol')      return '#ff7a1c';
  return '#4aa8ff';
}

// e: the ship, when its damage should show in the flames (v180).
function drawThrusters(key, cx, cy, sc, flip, faction, intensity, ang, e){
  // v208: a hull drawn from her model has her flames in 3D (f3dThDraw)
  if(typeof f3dDrawsThr === 'function' && f3dDrawsThr(key)) return;
  const m = mountsFor(key), img = IMGS[key];
  if(!m || !img || !m.thrusters || !m.thrusters.length) return;
  const hw = img.width*sc/2, hh = img.height*sc/2, s = flip ? -1 : 1;
  const col = thrusterCol(faction);
  const amp = (intensity == null ? 1 : intensity) * (0.84 + 0.16*Math.sin(fc*0.7 + cx*0.05));
  if(amp <= 0.02) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // The plumes are built along the sprite x axis. Instead of rotating
  // every gradient by hand the whole frame is rotated, so the mount
  // points below are local to the ship centre.
  ctx.translate(cx, cy);
  if(ang) ctx.rotate(ang);
  for(let ti=0; ti<m.thrusters.length; ti++){
    const t = m.thrusters[ti];
    const px = hw*t.dx*s, py = hh*t.dy;
    const dir = (t.dir || -1) * s;
    const len = Math.abs(t.len) * hw * amp * (e ? dmgThrust(e, t, ti) : 1);
    const th  = Math.abs(t.w) * hh;
    if(len < 0.6 || th < 0.6) continue;
    const tip = px + dir*len;
    try {
      const g = ctx.createLinearGradient(px, 0, tip, 0);
      g.addColorStop(0, col); g.addColorStop(0.45, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(px, py - th/2);
      ctx.lineTo(tip, py - th*0.08);
      ctx.lineTo(tip, py + th*0.08);
      ctx.lineTo(px, py + th/2);
      ctx.closePath(); ctx.fill();

      const gi = ctx.createLinearGradient(px, 0, px + dir*len*0.6, 0);
      gi.addColorStop(0, '#ffffff'); gi.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = gi;
      ctx.beginPath();
      ctx.moveTo(px, py - th*0.3);
      ctx.lineTo(px + dir*len*0.6, py);
      ctx.lineTo(px, py + th*0.3);
      ctx.closePath(); ctx.fill();
    } catch(ex) {}
  }
  ctx.restore();
}


function initBeams(e){
  // Nothing in FS1 carries a beam except the Lucifer, and she asks for it
  // with keepBeams. The ship is not left toothless: capitalFire() works
  // off the gun mounts and is untouched by this.
  // v237: keepBeams was read here and set nowhere, so the Lucifer would
  // have flown an FS1 wave without her beams. The rule for a whole era is
  // ERA_BEAM_KEEP (30_waves.js); the flag stays for a single ship.
  if(eraRule('noBeams') && !e.keepBeams && !eraKeepsBeams(e.img)) return;
  const m = mountsFor(e.img);
  const def = (m && m.beams && m.beams.length) ? m.beams : null;
  if(!def) return;
  e.beams = def.map((d,i) => {
    // jit stretches or compresses this beam's cycle permanently,
    // so two turrets do not stay locked in step forever
    const jit = 0.72 + Math.random()*0.62;
    return {
      ...d,
      state:'idle',
      jit: jit,
      // start point spread freely across the whole cycle
      timer: 20 + Math.random()*((d.chargeT||400) + (d.coolT||400)),
      angle:0, curAngle:0, sweepDir:1,
    };
  });
}

// F188: the muzzle of a barrelled beam turret as her model is drawn (set
// by f3dMuzzles each frame she is drawn); null when it is not current
function muzzleNow(e, beam){
  const q = beam.mz && e._mzf ? e._mzf[beam.ti] : null;
  return (q && typeof fc !== 'undefined' && fc - q.fc <= 2 && !(e.warp > 0)) ? q : null;
}
function mountPos(e, beam) {
  const mzN = muzzleNow(e, beam);
  if(mzN) return {x: mzN.x, y: mzN.y};
  const img=IMGS[e.img]; if(!img) return {x:e.x,y:e.y};
  const pw=img.width*e.sc, ph=img.height*e.sc;
  const s = e.flip ? -1 : 1;   // drawn mirrored, so flip dx
  const px = (pw/2)*beam.dx*s*(e.turnC != null ? e.turnC : 1), py = (ph/2)*beam.dy*(e.rollC != null ? e.rollC : 1);   // v214: turnC; v254: rollC (F51)
  const a = e.ang || 0;
  // v463: the muzzle of a barrelled beam turret, along the way she aims
  let mzx = 0, mzy = 0;
  if(beam.muz && (beam.state === 'firing' || beam.state === 'charging')){
    const ba = beam.type === 'slash' ? beam.curAngle : beam.angle, ml = beam.muz*pw/2;
    if(ba != null){ mzx = Math.cos(ba)*ml; mzy = Math.sin(ba)*ml; }
  }
  // Still coming out of her vortex: the guns are where the picture is
  // (a ship firing on her way out of the portal, M77 v179).
  let ox = 0, oy = 0;
  if(e.warp>0 && typeof fsWarp==='function'){ const g = fsWarp(e); if(g){ ox = g.dx||0; oy = g.dy||0; } }
  if(!a) return {x: e.x + ox + px + mzx, y: e.y + oy + py + mzy};
  const ca = Math.cos(a), sa = Math.sin(a);
  return {
    x: e.x + ox + px*ca - py*sa + mzx,
    y: e.y + oy + px*sa + py*ca + mzy
  };
}

// v209: where the beam turret is drawn - her mount moved through the
// perspective to the depth of the turret on her model (hullPt). The beam
// logic keeps mountPos().
function mountDepth(e, b){
  const img = IMGS[e.img];
  if(!img || b.mx == null || typeof f3dBow !== 'function') return 0;
  return -f3dBow(e)*(img.width*e.sc/2)*b.mx;
}
function mountPosV(e, b){
  const mzN = muzzleNow(e, b);
  if(mzN && typeof hullPt === 'function') return hullPt(e, mzN.x, mzN.y, mzN.d);
  // F189: a beam drawn in 3D from the top of her turret: its glow sits there too
  const sv = b._sv;
  if(sv && !b.mz && typeof fc !== 'undefined' && fc - sv.fc <= 2 && typeof hullPt === 'function') return hullPt(e, sv.x, sv.y, sv.d);
  const p = mountPos(e, b);
  return (typeof hullPt === 'function') ? hullPt(e, p.x, p.y, mountDepth(e, b)) : p;
}
// fireInWarp: once a third of her is out of the vortex she opens fire
// (the Sathanas in 77, v179) instead of first driving well into the field.
function warpFiring(e){
  return e.fireInWarp && e.warp>0 && (e.warpMax - e.warp) > e.warpMax*0.2;
}
function updateBeams(e) {
  if(!e.beams || (e.warp>0 && !warpFiring(e))) return;
  // M25 (Silvio, 21.11.2026): her main guns stay cold while nothing of our
  // own above fighter size is in the field. She only answers a capital
  // ship the player calls in.
  if(e.beamsWhenCalled && typeof CALLED_CAP !== 'undefined' && !CALLED_CAP) return;
  // Told not to fire: no beams either (v180, the Sathanas passing in 78
  // still lit their anti-fighter beams once the cover was blown).
  // A beam that was firing is put down, not left hanging (v183: a ship in
  // her death roll is told not to fire mid-shot).
  if(holdsFire(e)){
    for(const b of e.beams){
      if(b.state==='charging') sndBeam(e, b, 'abort');
      if(b.state!=='idle'){ b.state='idle'; b.timer=1e9; b.target=null; }
    }
    return;
  }
  if(!subOK(e,'weapons')){
    // Returning here left a beam that happened to be firing stuck in that
    // state forever, harmless but drawn across the screen until the ship
    // died. The battery has to be put down properly instead.
    for(const b of e.beams){
      if(b.state==='charging') sndBeam(e, b, 'abort');
      if(b.state!=='idle'){ b.state='idle'; b.timer=1e9; b.target=null; }
    }
    return;
  }

  for(const b of e.beams) {
    b.timer--;
    if(b.state==='idle') {
      // Gun platforms take turns: while another one is in the first
      // half of its charge, this one waits.
      if(b.timer<=0 && e.platform && platformCharging(e)) { b.timer = 60; continue; }
      if(b.timer<=0) {
        // Find a target first. With no target it will not charge, the
        // turret holds fire and retries shortly after.
        let tgt = pickBeamTarget(e,b);
        // fireOnly (F142): a large beam normally falls back to the player
        // when it finds nothing; a gun bound to its focus list does not.
        if(!tgt && b.large && !e.fireOnly && !LARGE_BEAM_HOLDS_FIRE && beamCanAim(e, b, mountPos(e, b), player)) tgt = player;
        if(!tgt){ b.timer = 45 + Math.random()*45; }
        else {
          b.tgt = tgt;
          b._aimA = null; b._lay = 0;      // F188: lays on her target anew
          b.state='charging';
          // As long as the charge sound runs up to the loop (see
          // BEAM_SND_CHARGE). The pauses keep their spread.
          b.chargeMax = beamChargeTicks(e, b);
          sndBeam(e, b, 'charge');
          b.timer = b.chargeMax;
        }
      }
    } else if(b.state==='charging') {
      // If the turret loses its target while charging, it aborts. So it
      // does when the target has left the half the turret faces (v198).
      if(!targetAlive(e,b.tgt) || !beamCanAim(e, b, mountPos(e, b), b.tgt)){
        const alt = pickBeamTarget(e,b);
        if(alt) b.tgt = alt;
        else { b.state='idle'; b.timer=45+Math.random()*45; sndBeam(e, b, 'abort'); continue; }
      }
      // F188 (Silvio, 11.12.2026): the barrel is laid on the target while
      // the beam charges; once it has come round it holds that heading
      // through the shot and the discharge (b._aimA, f3dAimPoints)
      if(b.mz && b._aimA == null && (b.chargeMax - b.timer) > 6){   // not before she has started to turn
        const q0 = muzzleNow(e, b);
        if(q0 && q0.ok && b.tgt){ const mp0 = mountPos(e, b); b._aimA = Math.atan2(b.tgt.y-mp0.y, b.tgt.x-mp0.x); b._aimD = Math.max(600, Math.hypot(b.tgt.x-mp0.x, b.tgt.y-mp0.y)); }
      }
      // a turret with a barrel fires only once laid (while she is drawn), at most 4 s late
      if(b.timer<=0 && b.mz){
        const q = muzzleNow(e, b);
        if(q && !q.ok && (b._lay = (b._lay||0) + 1) < 240) continue;
      }
      if(b.timer<=0) {
        b._lay = 0;
        b.state='firing'; b.timer=b.fireT;
        sndBeam(e, b, 'fire');
        const mp=mountPos(e,b);
        const tg=b.tgt;
        b.angle=Math.atan2(tg.y-mp.y, tg.x-mp.x);
        // F202 (GRUNDREGELN 7): sensors out - beams aim much worse too.
        if(!subOK(e,'sensors')) b.angle += (Math.random()-0.5)*BEAM_BLIND_SPREAD;
        if(b.mz){ if(b._aimA == null){ b._aimA = b.angle; b._aimD = Math.max(600, Math.hypot(tg.x-mp.x, tg.y-mp.y)); } b.angle = b._aimA; }   // F188: the beam leaves along the barrel
        if(b.type==='slash') {
          b.sweepDir=Math.random()<0.5?1:-1;
          const arc=b.sweepArc||0.6;
          b.curAngle=b.angle - b.sweepDir*arc*0.5;
          b._arc=arc;
        } else {
          b.curAngle=b.angle;
          // F63 (v258, Silvio: beam hits wandered with the viewpoint and
          // could slide off the hull while still doing damage): the beam
          // is fixed to one spot of her hull, where it first strikes her.
          // It is drawn to that spot and does its damage there, wherever
          // the camera is and however she or the shooter moves.
          // F188: not for a barrelled turret - her beam runs straight along her barrel
          b.anc = (tg && tg !== player && !b.mz) ? beamAnchor(tg, mp.x, mp.y, b.angle) : null;
        }
      }
    } else if(b.state==='firing') {
      if(b.type==='slash') {
        const arc=b._arc||0.6;
        b.curAngle += b.sweepDir * (arc/b.fireT);
      }
      // F63 (v258): an anchored beam holds its spot on her hull and hurts
      // her there, and only her; with her gone it stops.
      if(b.anc){
        const o = b.anc.o;
        if(!targetAlive(e, o)){ b.anc = null; b.state='cooldown'; b.timer=b.coolT*(b.jit||1); continue; }
        const mp = mountPos(e, b), q = beamAncPt(b);
        b.angle = b.curAngle = Math.atan2(q.y-mp.y, q.x-mp.x);
        damageEnemy(o, beamDmg(e, b)*((e.side !== 'ally' && o.side === 'ally') ? foeK(o, 'beam') : 1), q.x, q.y, false, 'beam');   // F210
        // v259 (F76): the fire where the 3D beam meets her surface (b.anc.vis)
        // v260 (F78): and where it comes out on the far side, with its jet
        const _g3 = b.anc._g3f != null && b.anc._g3f >= F3D_FRAME - 2;
        const _bt = hullTrace(o, mp.x, mp.y, b.angle);
        beamImpact(o, mp.x, mp.y, b.angle, !!b.large, {entry:q, exit:(_bt && _bt.exit) ? _bt.exit : null,
                   vis:(_g3 && b.anc.vis) ? b.anc.vis : null, exitVis:(_g3 && b.anc.exitVis) ? b.anc.exitVis : null,
                   seen:(_g3 && HITFX_NEW && typeof f3dBeamSeen === 'function') ? f3dBeamSeen(o, b.anc) : null});
        if(b.timer<=0) { b.state='cooldown'; b.timer=b.coolT*(b.jit||1); b.anc = null; }
        continue;
      }
      // Damage everything on the beam line that belongs to
      // this turret's target class.
      {
        const mp=mountPos(e,b);
        const ang = b.type==='slash' ? b.curAngle : b.angle;
        // The target the beam was locked onto stays in it until the beam
        // is done, even if the reason for the lock ran out meanwhile - a
        // TAG expiring mid-shot left a beam that cut nothing (Silvio, M67).
        const _bl = beamTargets(e, !!b.large);
        if(b.tgt && b.tgt!==player && targetAlive(e, b.tgt) && _bl.indexOf(b.tgt)<0) _bl.push(b.tgt);
        for(const o of _bl){
          if(!beamHits(mp.x, mp.y, ang, o.x, o.y, targetRadius(o))) continue;
          if(o === player){
            // Beams cut straight through shields, this is deliberate.
            // The damage lands on every step, exactly as it does on any
            // other hull the beam holds. Anti fighter beams are the only
            // ones that ever take the player as a target, large beams do
            // not carry him in their list at all.
            plogSrc('beam', e);
            player.hp -= beamDmg(e, b);
            hullHit(player.x, player.y);
            if(fc%2===0 && !HITFX_NEW) spawnFireball(player.x, player.y, 10, 12);
            if(player.hp<=0) playerDie();
          } else {
            // mp ist die Geschuetzposition des SCHUETZEN. Die ging bisher
            // auch an damageEnemy, und damit fragte subAt() ab, ob ein
            // Subsystem des Ziels innerhalb von hoechstens 24 Pixeln um
            // den Schuetzen liegt - der steht immer weit weg. Ergebnis:
            // Beams konnten ueberhaupt kein Subsystem und keinen Reaktor
            // der Lucifer treffen, und der Schildreflex erschien am
            // Schuetzen. Die Spur wird einmal gerechnet und an beide
            // Aufrufe gegeben, damit sie nicht doppelt anfaellt.
            const btr = hullTrace(o, mp.x, mp.y, ang);
            const hx = btr ? btr.entry.x : o.x;
            const hy = btr ? btr.entry.y : o.y;
            damageEnemy(o, beamDmg(e, b)*((e.side !== 'ally' && o.side === 'ally') ? foeK(o, 'beam') : 1), hx, hy, false, 'beam');   // F210
            beamImpact(o, mp.x, mp.y, ang, !!b.large, btr);
          }
        }
      }
      if(b.timer<=0) { b.state='cooldown'; b.timer=b.coolT*(b.jit||1); }
    } else if(b.state==='cooldown') {
      if(b.timer<=0) { b.state='idle'; b.timer=(50+Math.random()*260)*(b.jit||1); }
    }
  }
}

// Is another gun platform on this side early in its charge?
function platformCharging(self){
  for(const o of allies){
    if(o===self || !o.platform || o.dead || !o.beams) continue;
    for(const b of o.beams){
      if(b.state!=='charging') continue;
      const cm = b.chargeMax || b.chargeT;
      if(cm - b.timer < cm*0.5) return true;
    }
  }
  return false;
}

// The ray itself. Drawn before any hull, so every ship lies on top of
// it and a hit looks like the beam running through the target rather
// than being painted across it.
// own: only the stretch from the mount to the edge of the firing ship's
// own hull. That part is drawn again on top of her, so the beam leaves
// the ship that fires it instead of disappearing under her.
// F204 (Silvio, 15.12.2026: an anti-fighter beam on him was drawn behind
// the Colossus he flew over and hit him all the same): small ships are
// always in front of capital ships, so a beam on a small ship is drawn over
// all hulls (top = true, after the ships) - not under them, and not as the
// stretch over her own hull. A turret on her far flank still starts under
// her own hull: the ray begins where it leaves her outline.
function beamOnSmall(b){
  const t = b && b.tgt;
  if(!t) return false;
  return t === player || !(typeof gunIsBig === 'function' ? gunIsBig(t) : !t.small);
}
function drawBeamRays(e, own, top) {
  if(!e.beams || e.warpOut>0) return;
  for(const b of e.beams) {
    // v198: the far flank (Weg 3) - no stretch on top of the hull; the glow
    // goes under it with the ray and shows round its edge
    const hid = typeof mountHid === 'function' && mountHid(e, b);
    if(hid && own) continue;
    if(hid && b.state==='charging'){ drawBeamOrb(e, b); continue; }
    if(b.state!=='firing') continue;
    // v259 (F76): drawn in 3D with the hulls (f3dBeamPass) - not here
    if(typeof f3dBeam3D === 'function' && f3dBeam3D(e, b)){
      if(!own && !top){ F3D_BEAMS.push({e: e, b: b}); if(hid) drawBeamOrb(e, b); }
      continue;
    }
    if(!!top !== beamOnSmall(b)) continue;      // F204: in its own pass
    if(top && own) continue;
    const col=beamColE(e, b.large);
    let ang = b.type==='slash' ? b.curAngle : b.angle;
    const mpF=mountPosV(e,b);                  // v209: where it is drawn
    // F63 (v258): an anchored beam runs to her spot as the camera shows it
    let ancLen = 0;
    if(b.anc && !b.anc.o.dead){
      const q = beamAncPt(b), qd = hullPt(b.anc.o, q.x, q.y);
      ang = Math.atan2(qd.y - mpF.y, qd.x - mpF.x);
      ancLen = Math.hypot(qd.x - mpF.x, qd.y - mpF.y);
    }
    // v214: over her own hull only as far as her drawn outline reaches
    // (drawnHullRun), then fading out over the stretch under it - the two
    // pieces no longer lie on top of each other beside her hull, which was
    // the hard edge (Silvio)
    // v260 (F78): an anchored beam drawn flat runs on through her and
    // beyond, under her hull, as before - only its direction is the anchor's
    let len = own ? ownRunSmooth(e, b, mpF.x, mpF.y, ang) : Math.max(ancLen, 3500/CAM.z);   // F189: runs on past the picture
    const g = fxG();                           // v209: v207 widths on the screen
    if(len <= 0) continue;
    let sx = mpF.x, sy = mpF.y;
    if(top && hid){
      // F204: from the far flank - begins where it leaves her outline
      const run = Math.max(0, hullRunFine(e, mpF.x, mpF.y, ang));
      sx += Math.cos(ang)*run; sy += Math.sin(ang)*run; len -= run;
      if(len <= 0) continue;
    }
    const ex=sx+Math.cos(ang)*len, ey=sy+Math.sin(ang)*len;
    const flicker=0.92+0.08*Math.sin(fc*0.8);
    // v213 (Silvio: too plain, plainly 2D): a soft profile with light
    // running along it (drawBeamRay, 61_glow.js); a little wider while the
    // shot builds up and as it dies away
    const bw = (b.large?7.5:3.6)*g;
    const fade = own ? Math.max(10, bw*5) : 0;     // v215: a longer fade
    drawBeamRay(sx, sy, ang, own ? len + fade : len, bw*flicker, col, 0.95, fc, bw, fade);
    if(hid && !top) drawBeamOrb(e, b);
  }
}

// v214: how far a ray from (x,y) at angle a runs over ship e's hull as it
// is drawn - the last point on her outline (onHullAt, the same test the
// hits use) within her box, in steps of a few units.
function drawnHullRun(e, x, y, a){
  const box = ownHullRun(e, x, y, a);
  if(!(box > 0) || typeof onHullAt !== 'function') return box;
  const c = Math.cos(a), s = Math.sin(a), st = Math.max(3, box/120);
  let last = 0;
  for(let t = 0; t <= box; t += st) if(onHullAt(e, x + c*t, y + s*t)) last = t;
  return last;
}
// v215 (Silvio: beams still jumped, the ray apart from its turret): the
// first test stepped coarsely and gave 0 whenever the turret sat a hair
// outside the outline - then the ray seemed to start at the hull's edge,
// and the next frame it was back (measured on the Deimos: 0, 96, 153, 288).
// Now: fine steps, a gap of up to HULL_GAP units allowed (at the turret and
// between parts of the hull), the end of that first stretch of hull, and
// smoothed per beam from frame to frame.
const HULL_GAP = 16;
function hullRunFine(e, x, y, a){
  const box = ownHullRun(e, x, y, a);
  if(!(box > 0) || typeof onHullAt !== 'function') return box;
  const c = Math.cos(a), s = Math.sin(a), st = Math.max(2, box/400);
  let last = -1, miss = 0;
  for(let t = 0; t <= box; t += st){
    if(onHullAt(e, x + c*t, y + s*t)){ last = t; miss = 0; }
    else if(last >= 0 || t > HULL_GAP){ miss += st; if(miss > HULL_GAP) break; }
  }
  return Math.max(0, last);
}
function ownRunSmooth(e, b, x, y, a){
  const v = hullRunFine(e, x, y, a);
  if(b._ownFc == null || fc - b._ownFc > 6 || b._own == null){ b._own = v; }
  else b._own += (v - b._own)*0.2;
  b._ownFc = fc;
  return b._own;
}
// How far a ray from (x,y) at angle a runs before it leaves the box of
// ship e.
function ownHullRun(e, x, y, a){
  const img = IMGS[e.img];
  if(!img) return 0;
  const hw = img.width*e.sc/2, hh = img.height*e.sc/2;
  const c = Math.cos(a), s = Math.sin(a);
  let t = Infinity;
  if(c > 1e-6)  t = Math.min(t, (e.x+hw - x)/c);
  if(c < -1e-6) t = Math.min(t, (e.x-hw - x)/c);
  if(s > 1e-6)  t = Math.min(t, (e.y+hh - y)/s);
  if(s < -1e-6) t = Math.min(t, (e.y-hh - y)/s);
  return (t === Infinity) ? 0 : Math.max(0, t);
}

// Charge glow and muzzle orb, on top of the firing ship, together with
// the stretch of the ray across her own hull. The rest of the ray is
// drawn under all hulls by drawBeamRays(e) before the ships.
function drawBeams(e) {
  if(!e.beams || e.warpOut>0) return;
  drawBeamRays(e, true);
  for(const b of e.beams) {
    // v198: a turret on the far flank glows under the hull (drawBeamRays)
    if(typeof mountHid === 'function' && mountHid(e, b)) continue;
    // F208 (Silvio 16.12.2026): the ray runs under every hull, so the
    // charge and the muzzle orb do too - not drawn where another ship's
    // hull covers the turret.
    if((b.state === 'charging' || b.state === 'firing') && beamOrbCovered(e, b)) continue;
    drawBeamOrb(e, b);
  }
}
function beamOrbCovered(e, b){
  if(typeof onHullAt !== 'function') return false;
  const m = mountPosV(e, b);
  // only ships drawn in front of her: the smaller footprint comes later
  // (the order of SHIPS_ON_FIELD in draw())
  const foot = function(o){ const i = IMGS[o.img]; return i ? i.width*o.sc*i.height*o.sc : 0; };
  const fe = foot(e);
  const test = function(o){
    if(o === e || o.dead || o.warp > 0 || o.ghost || o.type === 'asteroid') return false;
    if(foot(o) >= fe) return false;
    return onHullAt(o, m.x, m.y);
  };
  for(const o of enemies) if(test(o)) return true;
  for(const o of allies) if(test(o)) return true;
  return false;
}
// v198 (Silvio: the Sathanas firing on her way through the Knossos had
// rays but no orbs): a ship still coming out of her vortex shows her charge
// glows and muzzle orbs too, cut at the vortex like her hull. mountPos()
// already follows the picture through the jump.
function warpBeamOrbs(e, g){
  if(!e.beams || !(e.warp>0) || !g) return;
  ctx.save();
  try{ fsWarpClip(g); drawBeams(e); }
  finally{ ctx.restore(); }
}
// The charge glow or the muzzle orb of one beam turret.
function drawBeamOrb(e, b) {
  {
    const g=fxG();                 // v209: v207 sizes on the screen
    const col=beamColE(e, b.large);
    const cMax=b.chargeMax||b.chargeT;
    const chargeProg=Math.max(0,Math.min(1,(cMax-b.timer)/cMax));

    if(b.state==='charging') {
      const mpC=mountPosV(e,b);       // v209: on the drawn turret
      // v213: the charge as a soft orb that swells (drawBeamGlowOrb), the
      // light round it drawn in ever faster (chargeSpawn, 61_glow.js)
      const pulse=0.85+0.15*Math.sin(fc*0.5);
      const cr=Math.max(1,(b.large?11:6.5)*chargeProg)*g;
      drawChargeParts(e, b);
      drawBeamGlowOrb(mpC.x, mpC.y, cr*pulse, col, 0.35 + 0.65*chargeProg, b.angle||0);
      if(!paused && chargeProg>0.05 && chargeProg<0.97){
        const n = b.large ? 2 : 1;
        for(let k=0;k<n;k++) if(Math.random() < 0.55) chargeSpawn(e, b, g, !!b.large);
      }
    } else if(b.state==='firing') {
      const ang = b.type==='slash' ? b.curAngle : b.angle;
      const mpF=mountPosV(e,b);       // v209: on the drawn turret
      const flicker=0.85+0.15*Math.sin(fc*0.8);
      ctx.save();
      // Muzzle orb, the same orb that built up while charging, held at
      // full size for the whole discharge (v213: soft, with its flare)
      const orbR = (b.large?11:6.5) * (1.0 + 0.08*Math.sin(fc*0.55)) * g;
      drawBeamGlowOrb(mpF.x, mpF.y, orbR*flicker, col, 1, ang);

      // Sparks thrown forward out of the muzzle. Not from a turret on the far
      // flank: the sparks are drawn over every hull and would show on the
      // near side (Silvio, 11.12.2026).
      if(fc%2===0 && !(typeof mountHid === 'function' && mountHid(e, b))){
        for(let s=0;s<(b.large?2:1);s++){
          const sa=ang+(Math.random()-0.5)*0.5;
          const sp=2+Math.random()*4;
          PARTS.push({x:mpF.x,y:mpF.y,vx:Math.cos(sa)*sp,vy:Math.sin(sa)*sp,
            life:(9+Math.random()*9)|0, ml:0,
            sz:(b.large?2:1.2)+Math.random(), clr:Math.random()<0.5?'#ffffff':col});
        }
      }
      ctx.restore();
    }
  }
}

