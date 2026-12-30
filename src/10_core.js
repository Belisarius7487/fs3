// F103 stage 4 (v313): the 121 ship sprites are gone (13.8 of 31 MB). This
// stays as the packer's anchor only: build_game.py replaces this line with
// MOUNTS and OUTLINES, both made from the models. Nothing reads SPR_DATA.
const SPR_DATA={};

// v229: the backgrounds are fetched from the server, not built into the
// page. They used to be @@FS3_ASSET@@ tokens, which the packer replaced with
// the file itself - nine pictures of 900x450 at about 15 KB each, which is
// 0.038 bytes a pixel and visibly mushy before any scaling happened at all.
// At the size they want to be (3000x1500, the most the game can ever show:
// H x the highest ECO_RES_STEPS is 1500 px) they would be several megabytes
// each and game.html is already 28.8 MB, so they are served as files now, as
// the music and the 3D models already are. build.sh copies the folder.
//
// Nothing else changes: the loading loop below does img.src = src either
// way, and neither cares whether that is a data URI or an address.
const NEB_DATA={
  'Aldebaran':'nebulae/neb_Aldebaran.png',
  'AlphaCentauri':'nebulae/neb_AlphaCentauri.png',
  'Antares':'nebulae/neb_Antares.png',
  'BeAquilae':'nebulae/neb_BeAquilae.png',
  'darkspace':'nebulae/neb_darkspace.png',
  'Deneb':'nebulae/neb_Deneb.png',
  'DSerpentis':'nebulae/neb_DSerpentis.png',
  'Fomalhaut':'nebulae/neb_Fomalhaut.png',
  'R128':'nebulae/neb_R128.png',
  'Sirius':'nebulae/neb_Sirius.png',
  'Vasuda':'nebulae/neb_Vasuda.png',
  'Vega':'nebulae/neb_Vega.png',
  'EDR_Antares':'nebulae/neb_EDR_Antares.png',
  'EDR_Capella':'nebulae/neb_EDR_Capella.png',
  'EDR_EPegasi':'nebulae/neb_EDR_EPegasi.png',
  'EDR_GDraconis':'nebulae/neb_EDR_GDraconis.png',
  'EDR_GMensae':'nebulae/neb_EDR_GMensae.png',
  'EDR_GVelorum':'nebulae/neb_EDR_GVelorum.png',
  'EDR_Ikeya':'nebulae/neb_EDR_Ikeya.png',
  'EDR_Ribos':'nebulae/neb_EDR_Ribos.png',
  'EDR_Sol':'nebulae/neb_EDR_Sol.png',
};

// LORE: Die SD Hades stammt aus Silent Threat: Reborn und ist kanonisch
// KEIN NTF-Schiff. Sie steht in ntf_super, weil die NTF sonst kein Schiff
// haette, das als Boss taugt - eine bewusste Freiheit des Autors, keine
// Verwechslung. Bitte nicht umsortieren.
// Der Kommentar steht ausserhalb von ROLES, weil referenced_keys() im
// Packer jeden Ausdruck in Anfuehrungszeichen innerhalb des Blocks als
// Schiffsschluessel liest.
const ROLES={"player_fighters": ["fiares", "fierinyes", "fiherc", "fihercmk2", "fimyrmidon", "fipegasus", "fiperseus"], "player_bombers": ["boartemis", "boartemisdh", "boboanerges", "bomedusa", "boursa"], "ntf_fighters": ["fiherc", "fihercmk2", "fimyrmidon", "filoki", "fiulysses", "fiperseus"], "ntf_bombers": ["boartemis", "boboanerges", "bomedusa", "boursa", "bozeus"], "ntf_cruisers": ["ntfcraeolus", "ntfcrleviathan", "ntfcrfenris"], "ntf_corvette": ["ntfcodeimos"], "ntf_destroyers": ["ntfdeorion", "ntfdehecate"], "ntf_super": ["sdhades"], "shivan_fighters": ["fiaeshma", "fiastaroth", "fibasilisk", "fidragon", "fimanticore", "fimara"], "shivan_bombers": ["bonahema", "bonephilim", "boseraphim", "botaurvi"], "shivan_cruisers": ["crcain", "crlilith", "crrakshasa"], "shivan_corvette": ["comoloch"], "shivan_destroyers": ["dedemon", "deravana"], "shivan_super": ["sdlucifer", "sdsathanas"], "ally_ter_fighters": ["fiares", "fierinyes", "fiherc", "fihercmk2", "fimyrmidon", "fipegasus", "fiperseus"], "ally_ter_bombers": ["boartemis", "boartemisdh", "boboanerges", "bomedusa", "boursa"], "ally_ter_cruisers": ["craeolus", "crleviathan", "crfenris"], "ally_ter_corvette": ["codeimos"], "ally_ter_destroyers": ["deorionright"], "ally_vas_fighters": ["fihorus", "fiptah", "fiserapis", "fiseth", "fitauret", "fitoth"], "ally_vas_bombers": ["bobakha", "boosiris", "bosekhmet"], "ally_vas_cruisers": ["craten", "crmentu"], "ally_vas_corvette": ["cosobek"], "ally_vas_destroyers": ["detyphon", "dehatshepsut"], "bonus_ally": ["sdcolossus"], "bonus_enemy": ["coiceni"]};

const NEB_NAMES=["Aldebaran", "AlphaCentauri", "Antares", "BeAquilae", "darkspace", "Deneb", "DSerpentis", "Fomalhaut", "R128", "Sirius", "Vasuda", "Vega", "EDR_Antares", "EDR_Capella", "EDR_EPegasi", "EDR_GDraconis", "EDR_GMensae", "EDR_GVelorum", "EDR_Ikeya", "EDR_Ribos", "EDR_Sol"];


const CVS=document.getElementById('c');
// let, not const: uiMemo() (20_render.js) points it at a small canvas for a
// moment to bake a piece of the interface once (F104, v303)
let ctx=CVS.getContext('2d');
// The canvas the picture is drawn on. CVS stays the one that takes the mouse
// and gives the size; freshSurface() (20_render.js) may lay a new one over it.
let SURF=CVS;
const W=800,H=500,HUD_H=54;

// ── WORLD AND CAMERA (v208) ──────────────────────────────────
// The field is no longer the screen. Ships have their real length
// (SIZE_UPM units a metre, a Myrmidon of 16 m is 60 units as before), and
// the screen is a camera over a world large enough for every ship of the
// mission and everything that can be called in (the Colossus).
//   Mission area  where a mission puts things: the old 800 x 500 field
//                 scaled by FIELD_K, x 0..MW, y HUD_H..MH. FIELD_K follows
//                 the largest ship of the mission, so a layout keeps its
//                 proportions to the hulls in it (Silvio: missions are
//                 scaled roughly in v208, redesigned later).
//   World bounds  WX0..WX1, WY0..WY1: the area that can actually be flown
//                 and that the camera may not leave. Never smaller than
//                 WORLD_W0 x WORLD_H0, the same in every mission (v234).
//                 What flies or is clamped is clamped to these.
//   Screen        W x H as before; the field is the part below the bar.
// Camera: CAM.x/CAM.y is the world point at the centre of the field on the
// screen, CAM.z the zoom (1 normal, 1/3 overview on Z).
const SIZE_UPM = 3.75;
let FIELD_K = 1, MW = W, MH = H;
let WX0 = 0, WX1 = W, WY0 = HUD_H, WY1 = H;
const FIELD_CX = W/2, FIELD_CY = (HUD_H+H)/2;
// v209: the normal view is further out (like the 2.5D demo, Silvio)
const CAM_BASE_Z = 0.35;
// v209 made small craft and every round fly 1/CAM_BASE_Z faster. v210
// (Silvio): back to the v208 pace and reach - at that speed the player
// missed too easily. Kept as a factor of 1, so the v209 lines that use it
// stay as they are. What is read on the screen (the hold ring, the pointer,
// the size of shots and sparks) keeps 1/CAM_BASE_Z (SCR_K).
// v211 doubled it, which together with AI changes was far too much.
// v212 (Silvio): the pace of the 2.5D demo (08.10.), measured on the screen:
// a Myrmidon crosses it in ~4.2 s, a Prometheus bolt in ~1.5 s. That is
// 1.6. Test switches in the address (Silvio tunes without a new build):
// &tempo=1.2 scales the whole pace, &ekk=0.7 the speed of enemy rounds.
const URLQ = (typeof location !== 'undefined' && location.search && typeof URLSearchParams !== 'undefined') ? new URLSearchParams(location.search) : null;
function urlNum(k, d, lo, hi){
  const v = URLQ ? parseFloat(URLQ.get(k)) : NaN;
  return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
}
const TEMPO_K = 1.6*urlNum('tempo', 1, 0.3, 3);
const EKK = urlNum('ekk', 1, 0.2, 3);
// The floor for the speed of rounds (PROJ_MIN, pSpd) is in 56_banks.js.
const SCR_K = 1/CAM_BASE_Z;
const CAM = {x: FIELD_CX, y: FIELD_CY, z: CAM_BASE_Z, zt: CAM_BASE_Z, over: false};
const CAM_OVER_Z = CAM_BASE_Z/3;             // overview: three times further out
// Rest zone: the camera only follows once the player leaves the middle of
// the field, as a fraction of the half field on the screen.
const CAM_REST_X = 0.40, CAM_REST_Y = 0.40;
function w2sX(x){ return FIELD_CX + (x - CAM.x)*CAM.z; }
function w2sY(y){ return FIELD_CY + (y - CAM.y)*CAM.z; }
function s2wX(x){ return CAM.x + (x - FIELD_CX)/CAM.z; }
function s2wY(y){ return CAM.y + (y - FIELD_CY)/CAM.z; }
// Puts the camera on the context (after the screen's own scale).
// v209: small 2D things - shots, sparks, trails, beams, marks - are drawn
// this many times their world size: at CAM_BASE_Z that is exactly their
// v207 size on the screen, and in the overview never less than
// FX_MIN_SCR of it. Hit tests do not use it.
const FX_MIN_SCR = 0.5;
function fxG(){ return Math.max(SCR_K, FX_MIN_SCR/CAM.z); }   // v210: SCR_K
// Missiles and bombs at half of that: at their full v207 size they would
// be larger than the fighters that carry them.
const ORD_G = 0.5;
function ordG(){ return Math.max(1, ORD_G*fxG()); }
// A world length that is at least px pixels on the screen.
function minPx(s, px){ return Math.max(s, px/CAM.z); }
function camApply(){
  ctx.translate(FIELD_CX, FIELD_CY);
  ctx.scale(CAM.z, CAM.z);
  ctx.translate(-CAM.x, -CAM.y);
}
// Half the field the camera sees, in world units.
function camHalfW(){ return (W/2)/CAM.z; }
function camHalfH(){ return ((H-HUD_H)/2)/CAM.z; }
// Is a world point (with a margin r around it) inside the picture?
function camSees(x, y, r){
  r = r || 0;
  return Math.abs(x - CAM.x) <= camHalfW() + r && Math.abs(y - CAM.y) <= camHalfH() + r;
}
function camClamp(){
  const hw = camHalfW(), hh = camHalfH();
  CAM.x = (WX1 - WX0 <= 2*hw) ? (WX0 + WX1)/2 : Math.max(WX0 + hw, Math.min(WX1 - hw, CAM.x));
  CAM.y = (WY1 - WY0 <= 2*hh) ? (WY0 + WY1)/2 : Math.max(WY0 + hh, Math.min(WY1 - hh, CAM.y));
}
// Follows a world point (the player) with a rest zone around the middle.
function camFollow(px, py){
  CAM.zt = CAM.over ? CAM_OVER_Z : CAM_BASE_Z;
  if(Math.abs(CAM.z - CAM.zt) > 1e-4){
    // zoom about the point that is followed, so it stays where it is
    const sx = w2sX(px), sy = w2sY(py);
    CAM.z += (CAM.zt - CAM.z)*0.18;
    CAM.x = px - (sx - FIELD_CX)/CAM.z; CAM.y = py - (sy - FIELD_CY)/CAM.z;
  } else CAM.z = CAM.zt;
  const rx = camHalfW()*CAM_REST_X, ry = camHalfH()*CAM_REST_Y;
  if(px - CAM.x >  rx) CAM.x = px - rx;
  if(px - CAM.x < -rx) CAM.x = px + rx;
  if(py - CAM.y >  ry) CAM.y = py - ry;
  if(py - CAM.y < -ry) CAM.y = py + ry;
  camClamp();
}
// The shake of the frame, in screen units, and the screen transform with it.
let CAM_SHX = 0, CAM_SHY = 0;
function camScreen(){ ctx.setTransform(RES_X, 0, 0, RES_Y, CAM_SHX*RES_X, CAM_SHY*RES_Y); }
function camOn(){ camScreen(); camApply(); }
// The pointer (v208): kept on the screen, where it is, and turned into a
// place in the world each step - so a pointer held near the edge keeps the
// ship flying on while the camera follows.
function mouseAt(p){
  MOUSE.sx = p.x; MOUSE.sy = p.y; MOUSE.scr = true;
  MOUSE.x = s2wX(p.x); MOUSE.y = s2wY(p.y);
}
function mouseHold(){
  MOUSE.x = player.x; MOUSE.y = player.y; MOUSE.scr = false;
}
function mouseTick(){
  if(MOUSE.scr){ MOUSE.x = s2wX(MOUSE.sx); MOUSE.y = s2wY(MOUSE.sy); }
}
function camSnap(px, py){
  CAM.z = CAM.zt = CAM.over ? CAM_OVER_Z : CAM_BASE_Z;
  CAM.x = px; CAM.y = py;
  camClamp();
}
// The world is never smaller than this, in any mission (Silvio, v234:
// "Jede Mission braucht exakt die gleich grosse Spielflaeche"). Up to v232
// it was in fact 7118 x 3968 in nearly every mission, but by accident: the
// room reserved for a Colossus on call - her full 4745 units and half again
// - was the largest term in the formula below and so decided the result.
// v233 drew her no wider than the field (his own proposal, F15) and the
// world shrank with her, down to 1151 x 679 in M12 and 2888 x 1784 in M31,
// which left the camera 602 units of travel where it had 4831. The size is
// written down here instead, so that no ship's size decides it any more.
const WORLD_W0 = 7118, WORLD_H0 = WORLD_W0*(H - HUD_H)/W;    // 3968
// Sets mission area and world for a scale k (mission) and the length in
// world units of the largest ship that may join (need).
function worldSet(k, need){
  FIELD_K = Math.max(1, k || 1);
  MW = W*FIELD_K; MH = H*FIELD_K;
  const cx = MW/2, cy = (HUD_H + MH)/2;
  // Room for the floor above, for the mission area, and for the largest
  // ship lying across the middle with the margin round the mission area to
  // each side of her. The last is a safety net: nothing is drawn longer
  // than the field is wide (hullWidthIn, 40_world.js).
  const ww = Math.max(MW, WORLD_W0, (need || 0) + 300*FIELD_K),
        wh = Math.max(MH - HUD_H, WORLD_H0, ww*(H-HUD_H)/W);
  // a margin round the mission area: missions place ships just outside
  // the old field (x -80, the far edge) to come in from there
  WX0 = Math.min(-150*FIELD_K, cx - ww/2); WX1 = Math.max(MW + 150*FIELD_K, cx + ww/2);
  WY0 = Math.min(HUD_H - 100*FIELD_K, cy - wh/2); WY1 = Math.max(MH + 100*FIELD_K, cy + wh/2);
}

// The canvas holds a fixed 800x500 coordinate space, but CSS stretches it
// across the whole viewport. Without a matching backing store every pixel
// gets upscaled, which is why text used to look smeared. We size the
// backing store to real device pixels and scale the context instead, so
// all game code keeps working in the original 800x500 units.
// ECO: vier einzeln schaltbare Posten gegen die Ueberhitzung des
// Testgeraets. Bewusst KEIN Sammelschalter - ein Sammelschalter sagt
// hinterher nur, dass es besser wurde, nicht welcher Posten es war.
//   res    Zeichenflaeche. Auf einem 1280x800-Tablet mit
//          Geraetepixelverhaeltnis 2 ergibt 3 eine Flaeche von 2400x1500,
//          also 3,6 Millionen Bildpunkte je Bild. 1.5 sind 0,9 Millionen.
//   blur   shadowBlur im Strahlenzeichner, je Strahl je Bild.
// F103 stage 4 (v313): rim light and metal glint are gone with the
// sprites they were made from, and so are their two switches.
// Der Stand wird gemerkt, damit nach einem Schwarzwerden nicht alles neu
// gestellt werden muss. Uebungsmodus und Anzeigen bewusst nicht.
const ECO_RES_STEPS = [3, 2, 1.5];
// Voreinstellung sparsam. Auf einem 1280x800-Tablet mit
// Geraetepixelverhaeltnis 2 kostet res 3 eine Flaeche von 3,6 Millionen
// Bildpunkten je Bild und macht das Geraet nach laengeren Sitzungen heiss;
// bei 1.5 sind es 0,9 Millionen. true heisst hier AUS.
// Wer schon einmal gespielt hat, behaelt seine eigene Wahl - der
// gespeicherte Stand ueberschreibt diese Zeile weiter unten.
let ECO = {res:1.5, blur:true, scheme:'fire'};
try{
  const _es = localStorage.getItem('fs3_eco');
  if(_es){
    const _eo = JSON.parse(_es);
    if(_eo && typeof _eo === 'object'){
      if(ECO_RES_STEPS.indexOf(_eo.res) >= 0) ECO.res = _eo.res;
      ECO.blur = !!_eo.blur;
      if(_eo.scheme==='fire' || _eo.scheme==='void') ECO.scheme = _eo.scheme;
    }
  }
}catch(ex){}
function ecoSave(){
  try{ localStorage.setItem('fs3_eco', JSON.stringify(ECO)); }catch(ex){}
}

// HLP THEME TOKENS
// The two colour schemes of the HLP forum theme, copied from the theme's own
// CSS: index.css :root for Fire, void.css html.hlp-void for Void. The names
// are the roles the forum gives them, not the places the game draws, so a
// colour is looked up here instead of being typed at a draw call.
const THEMES = {
  fire: {
    back:'rgb(19,19,19)',         // body_bg
    panelBack:'rgb(37,18,18)',    // window_bg_2
    panelFront:'rgb(43,22,23)',   // window_bg_1
    raised:'rgb(52,26,26)',       // main_bg
    barTop:'rgb(72,36,36)',       // between main_bg and top_section
    edgeLight:'rgb(75,35,35)',    // main_border_cool_light
    edgeDark:'rgb(12,5,5)',       // main_border_cool_dark
    glow:'160,58,35',             // glow-rgb
    text:'rgb(185,170,153)',      // body_text
    textBright:'rgb(225,205,182)',// white
    textDim:'rgb(122,101,88)',
    accent:'rgb(156,214,255)',    // link
    // The colour of the board links on the forum index, not link_hover:
    // that one is pale and turns to ochre on a dark surface.
    // PROVISIONAL - measured off a screenshot, to be replaced with the
    // exact value from the theme's index.css.
    accentWarm:'rgb(208,128,66)'
  },
  void: {
    back:'rgb(14,10,24)',
    panelBack:'rgb(22,10,44)',
    panelFront:'rgb(28,13,54)',
    raised:'rgb(32,14,62)',
    barTop:'rgb(46,20,86)',
    edgeLight:'rgb(72,28,112)',
    edgeDark:'rgb(8,3,18)',
    glow:'155,48,225',
    text:'rgb(185,170,220)',
    textBright:'rgb(225,205,255)',
    textDim:'rgb(120,104,150)',
    accent:'rgb(180,145,255)',
    accentWarm:'rgb(195,95,255)'
  }
};
function TH(role){ return (THEMES[ECO.scheme] || THEMES.fire)[role]; }
// Type follows the forum as well: Tahoma for labels and headings, Segoe UI
// for values and running text. Both are system faces, so nothing has to
// finish loading before the first frame can be drawn.
function thLabel(px){ return 'bold '+px+'px Tahoma, "Segoe UI", sans-serif'; }
function thValue(px, bold){ return (bold?'bold ':'')+px+'px "Segoe UI", Tahoma, sans-serif'; }
// The resting edge. Once a bevel in the forum's manner, now the kit's
// outline: chamfered, one dark line all round, one bright line on top.
// Kept under its old name because the bar still calls it for the gauges,
// and it disappears when the bar is rebuilt.
function thBevel(x, y, w, h){
  ctx.lineWidth = 1;
  ctx.strokeStyle = TH('edgeDark');
  thChamferPath(x+0.5, y+0.5, w-1, h-1, 4);
  ctx.stroke();
  ctx.strokeStyle = TH('edgeLight');
  ctx.beginPath();
  ctx.moveTo(x+4.5, y+0.5); ctx.lineTo(x+w-0.5, y+0.5);
  ctx.stroke();
  thCutGlint(x, y, w, h, 4);
}
// What the forum emphasises with: a 1 px ring plus two blurred ones at
// falling opacity. Canvas has no box-shadow, so the blur comes from
// shadowBlur on a stroke. k scales the whole ring down for a weaker state.
function thGlow(x, y, w, h, k){
  const g = TH('glow'), s = (k===undefined) ? 1 : k;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.shadowColor = 'rgba('+g+','+(0.40*s)+')'; ctx.shadowBlur = 6;
  ctx.strokeStyle = 'rgba('+g+','+(0.65*s)+')';
  ctx.strokeRect(x+0.5, y+0.5, w-1, h-1);
  ctx.shadowColor = 'rgba('+g+','+(0.20*s)+')'; ctx.shadowBlur = 14;
  ctx.strokeRect(x+0.5, y+0.5, w-1, h-1);
  ctx.restore();
}
// Every surface in the theme carries a vertical gradient, lighter at the top.
function thPanel(x, y, w, h, top, bottom){
  const gr = ctx.createLinearGradient(0, y, 0, y+h);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
}
// A hairline divider, bevelled like everything else.
function thDivider(x, y0, y1){
  ctx.lineWidth = 1;
  ctx.strokeStyle = TH('edgeDark');
  ctx.beginPath(); ctx.moveTo(x+0.5, y0); ctx.lineTo(x+0.5, y1); ctx.stroke();
  ctx.strokeStyle = TH('edgeLight');
  ctx.beginPath(); ctx.moveTo(x+1.5, y0); ctx.lineTo(x+1.5, y1); ctx.stroke();
}
// One button, drawn the theme's way: quiet at rest, ringed when it wants
// attention. The caller owns whatever goes inside it.
// There is one look now. These four are what is left of the switch that
// used to choose between two: callers still pass a trailing CLASSIC
// argument, which is ignored here and disappears from each screen as that
// screen is rebuilt.
function UI(role){ return TH(role); }
function uiHLP(){ return true; }
function uiLabel(px){ return thLabel(px); }
function uiValue(px, bold){ return thValue(px, bold); }
// A cell or a row. state: 'on' for the active one, 'ready' for available,
// 'off' for locked or unaffordable.
function uiCell(x, y, w, h, o){
  o = o || {};
  thPlate(x, y, w, h,
          o.state==='on'  ? TH('raised') :
          o.state==='off' ? TH('back')   : TH('panelFront'));
  // Emphasis belongs to one thing at a time: the ring and the angles are
  // the active state only. What is merely available is the normal case and
  // gets nothing.
  if(o.state==='on'){
    thGlowPath(x, y, w, h, 6, 1);
    thBrackets(x, y, w, h, TH('accentWarm'));
  }
}
// A panel over the playfield. One frame for all of them now, so the call
// menu, the settings panel and the pause panel are the same object as the
// hangar. Their contents have not moved; only what they are drawn on has.
function uiDialog(x, y, w, h){
  thFrame(x, y, w, h, 0);
}
// ── ONE RULE FOR EVERY CONTROL (v179, Silvio) ──────────────
// Every button, tab and row says the same four things the same way:
//   'off'   cannot be used now: the dark plate, dim text, no hover
//   null    can be used: the normal plate and text
//   'ready' the pointer is on it: half the ring
//   'on'    it is the active one (open panel, chosen tab): the full ring
// btnState() turns availability, activity and hover into that state, and
// btnText() gives the text or icon colour that goes with it.
function btnState(avail, active, hover){
  if(!avail) return 'off';
  if(active) return 'on';
  return hover ? 'ready' : null;
}
function btnText(state){
  if(state==='off')   return TH('textDim');
  if(state==='on')    return TH('accentWarm');
  if(state==='ready') return TH('textBright');
  return TH('text');
}
function thButton(x, y, w, h, state){
  thPlate(x, y, w, h, state==='off' ? TH('back') : TH('raised'), 4);
  if(state==='on')           thGlowPath(x, y, w, h, 4, 1);
  else if(state==='ready')   thGlowPath(x, y, w, h, 4, 0.5);
}