// Top bar simulation. Pulls the REAL bar functions and the theme tokens out
// of the logic file and draws both variants against a recording canvas.
// What matters most: the pointer rectangles must be identical between the
// old bar and the new one, or every tap moves.
// Usage: node hudsim.js <logic.html>
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.match(/<script[^>]*>([\s\S]*)<\/script>/)[1];

function blockEnd(s, i){
  let j = s.indexOf('{', i), depth = 0;
  for(; j < s.length; j++){
    const c = s[j];
    if(c === '{') depth++;
    else if(c === '}'){ depth--; if(!depth) return j + 1; }
    else if(c === "'" || c === '"' || c === '`'){ const q = c; j++; while(j < s.length && s[j] !== q) j += (s[j] === '\\') ? 2 : 1; }
    else if(s.startsWith('//', j)) j = s.indexOf('\n', j);
    else if(s.startsWith('/*', j)) j = s.indexOf('*/', j) + 1;
  }
  throw new Error('unbalanced');
}
function fn(name){
  const i = src.indexOf('\nfunction ' + name + '(');
  if(i < 0) throw new Error('missing function ' + name);
  return src.slice(i + 1, blockEnd(src, i));
}
function decl(re){
  const m = src.match(re);
  if(!m) throw new Error('missing declaration ' + re);
  return m[0];
}

const themes = decl(/const THEMES = \{[\s\S]*?\n\};/);
// The weapon tables and the rearm panel's measurements.
const wpnDecl  = decl(/const PLAYER_FR_BASE[\s\S]*?\n\];/);
// v186: the FS2 arsenal and the banks (56_banks.js), the AI's old tables.
const wpnDecl2 = (function(){
  const a = src.indexOf('// ── WEAPON BANKS (v186)');
  const b = src.indexOf('\nfunction empBurst(');
  const ai = src.match(/const AI_SECONDARIES = \[[\s\S]*?\n\];/)[0];
  const aip = src.match(/const AI_PRIMARIES = \{[\s\S]*?\n\};/)[0];
  return src.slice(a, b) + '\n' + ai + '\n' + aip + '\nconst SECONDARIES = ARSENAL_S;\n';
})();
const rmDecl   = decl(/const RM_W[\s\S]*?const RM_BARS = \[[\s\S]*?\n\];/);
// The bar asks rearmReady(), which asks inJump(), which reads the jump
// clock. None of that is what this file tests, so it gets a resting value.
// pointerConsumed reaches for the title on a finished run. Starting a run
// is not what these files test, so it is a stub.
const wpnState = 'let rearmMenu = false; let resumeHold = false;'
  // The bar asks where the pointer is sitting; nothing hovers in a test.
  + ' const HOVER = {x:-1, y:-1};'
  // syncCursor talks to the page. A set stands in for the class list, so
  // the test can read back what it decided.
  + ' const NOCUR = new Set();'
  + ' const document = {body:{classList:{'
  + '   add:function(c){NOCUR.add(c);}, remove:function(c){NOCUR.delete(c);},'
  + '   contains:function(c){return NOCUR.has(c);}}}}; const AB_MIN_FUEL=10; let AB={on:false,btn:false,fuel:200,tank:200,cm:20,cmMax:20,cmT:0}; function abRec(){ return [150,200,40,10]; } function toTitleOrLaunch(){}; const WPN_SEEN = {}; const UI_WEAPONS = false; let arriveT = 0; let waveOver = false; let waveCd = 0; const TRANS_OUT = 30;';

const names = [
  'syncCursor','hovering','abBar','abcmOn',
  'panelOpen','holdResume','clearResumeHold','drawResumeHint',
  'applyLoadout','rearmFull','curPri','curSec','priDef','secDef','hullSecCls',
  'weaponName','weaponOpen','waveReached','secRounds','homeShipOnField',
  'inJump','setRearmMenu','toggleRearmMenu','fitWeapon','rearmLayout',
  'drawRearmMenu','drawRearmIcon','rmPri','rmDef','rmBankKey','rmDps','rmBankDmg','rmValueOf','rmReach','rmFacts','rmBars','rmShipLines','rmSelectBank','rmStep','drawRearmShip','rmWrap','hgName','drawDoneButton','closeKeys','drawInfoCard','hangarCard','allyCard','allyLabel','tickWeaponUnlocks',
  'thFit',
  'insidePanel',
  'thChamferPath','thPlate','thGlowPath','thBrackets','thScale','thFrame','thRGBA','thGloss','thCutGlint','drawHUD', 'drawHUDHLP', 'TH', 'thLabel', 'thValue',
               'firingBanks','priDefP','secDefP',
               'thBevel', 'thGlow', 'thPanel', 'thDivider', 'thButton','btnState','btnText',
               // F148: the orders strip in the bar
               'drawBarObjectives','objBarList','objBarLabel','objBarTarget','objTally',
               'objBarColour','objBarGlow','objBarRGBA',
               'objEndState','mlogCloseOpen'];

const CALLS = [];
const ctxStub = new Proxy({}, {
  get:(t,k)=> k in t ? t[k] : function(){
    CALLS.push({fn:String(k), args:[].slice.call(arguments)});
    // createLinearGradient has to hand back something with addColorStop.
    if(k === 'createLinearGradient') return {addColorStop:function(){}};
    // thFit measures before it cuts, so the stub has to answer with a width.
    // Roughly 0.55 of the set point size per character is close enough for the
    // layout decisions being checked here.
    if(k === 'measureText'){
      const px = parseFloat(String(t.font||'10px').replace(/^bold\s+/,'')) || 10;
      return {width: String(arguments[0]||'').length * px * 0.55};
    }
  },
  set:(t,k,v)=>{ CALLS.push({fn:'set '+String(k), args:[v]}); t[k]=v; return true; }
});
const CLR = ()=>{ CALLS.length = 0; };
const fonts = ()=> CALLS.filter(c=>c.fn==='set font').map(c=>String(c.args[0]));

const world = `
  function bindKey(id){ return {ship:'F2',rearm:'SHIFT+R',call:'C',settings:'F4',pause:'P',sound:'M',full:'F8'}[id]||''; }
  function bindKeyShort(id){ return bindKey(id).replace('SHIFT+','\u21e7'); }

  // The bar's attention pulses are the field simulation's business.
  let BAR_PULSE={}; function barPulseLevel(){ return 0; } function barPulse(){}

  const W=800, H=500, HUD_H=54, FILM=false;
  const OBJ_BAR_H=13, OBJ_BAR_MAX=4, OBJ_BAR_BLINK=220;   // F148
  // F148: two open orders in the bar, one of them a counted group
  const MLOG_COL = {open:null, done:'#4dff88', fail:'#ff5533', part:'#ffcc44'};
  let protSaved=1, escGone=0, briefOpen=false, briefDef=null;
  let MLOG = {objs:[{txt:'HOLD THE AQUILAE COMMUNICATIONS', st:'open', kurz:'Protect Aquilae Comm', zu:'AC', sub:'', soll:0, zaehl:'', stT:0},
                    {txt:'GET THE ESCAPE PODS ABOARD THE HOPE', st:'open', side:'neben', kurz:'Protect Escape Pods', zu:'EP', sub:'', soll:4, zaehl:'gerettet', stT:0}],
              log:[], t:0};
  function byId(){ return []; }
  function tgtCan(){ return false; }
  function tgtDist(){ return 0; }
  const MW=W, MH=H, FIELD_K=1, TEMPO_K=1, CAM_BASE_Z=1, WX0=0, WX1=W, WY0=54, WY1=H, SIZE_UPM=3.75, FIELD_CX=W/2, FIELD_CY=(54+H)/2; const CAM={x:W/2, y:(54+H)/2, z:1, zt:1, over:false}; function camSees(){ return true; } function camHalfW(){ return W/2; } function camHalfH(){ return (H-54)/2; } function w2sX(x){ return x; } function w2sY(y){ return y; } function s2wX(x){ return x; } function s2wY(y){ return y; } function camFollow(){} function camSnap(){} function mouseTick(){} function worldSet(){} function worldForWave(){} function mouseAt(p){ if(typeof MOUSE!=="undefined"){ MOUSE.x=p.x; MOUSE.y=p.y; } } function mouseHold(){ if(typeof MOUSE!=='undefined' && typeof player!=='undefined'){ MOUSE.x=player.x; MOUSE.y=player.y; } }  // v208: the world is the old field in the sims; v209: tempo and zoom 1
  const ctx=CTX; const window={};
  let GS='playing', score=29910, wave=10, runTime=361, fc=7;
  let callMenu=false, shipMenu=false, settingsOpen=false, paused=false;
  let FS1_MODE=false, allies=[], ticketFlash=0, ticketFlashKind='';
  let player={hp:64, maxHp:100, sh:100, maxSh:100, shDelay:0,
              secType:'missile', secAmmo:20, ship:'fimyrmidon',
              // v186: banks and the weapon store
              pb:[{key:'promr',t:0},{key:'subach',t:0}], pMode:2,
              sb:[{key:'rockeye',ammo:5,max:5,t:0},{key:'tornado',ammo:0,max:16,t:0},{key:'tempest',ammo:160,max:160,t:0}],
              sSel:0, en:6.8, enMax:10, enRe:0.02};
  let tickets={cruiser:6, corvette:2, destroyer:1, colossus:0};
  const TICKET_ORDER=['cruiser','corvette','destroyer','colossus'];
  const TICKET_ICON={cruiser:'c1', corvette:'c2', destroyer:'c3', colossus:'c4'};
  const TICKET_ABBR={cruiser:'CR', corvette:'CO', destroyer:'DE', colossus:'SD'};
  const ICONS={};
  const HULL_CRIT=0.25;
  let ECO={res:1.5, blur:true, rim:true, glint:true, hud:'hlp', scheme:'fire'};
  function fmtTime(t){ return '06:01'; }
  function hullCol(r){ return r>0.5 ? '#00ee55' : '#ffaa00'; }
  function isBomberHull(){ return false; }
  function allyReady(){ return true; }
  function anyTicket(){ return true; }
  function shipSwapReady(){ return true; }
  function drawSwapIcon(){}
  function drawGear(){}
  function drawShipsIcon(){} function drawMissilesIcon(){} function drawGearSolid(){}
  function primaryCount(){ return 3; }
  function rearmReady(){ return true; }

  // The speaker reports its rectangle like the real one does.
  function drawMuteButton(x, y, w, h){ window._muteRect={x:x, y:y, w:w, h:h}; }
  function drawPauseIcon(){}
  function drawMissileIcon(){}
  function drawBombIcon(){}
  ${themes}
  ${wpnDecl}
  ${wpnDecl2}
  ${rmDecl}
  ${wpnState}
  ${names.map(fn).join('\n')}
  return {get:(k)=>eval(k), set:(k,v)=>eval(k+'=v'), run:(code)=>eval(code)};`;

const W = new Function('CTX', world)(ctxStub);
let fails = 0;
function ok(label, cond){ console.log((cond ? '  ok    ' : '  FAIL  ') + label); if(!cond) fails++; }

const RECTS = ['_secBtnRect', '_allyBtnRect', '_shipBtnRect', '_settingsBtnRect', '_pauseBtnRect'];
function rects(){
  const out = {};
  for(const r of RECTS) out[r] = W.run('window.' + r);
  return out;
}

console.log('The bar draws');
CLR(); W.run('drawHUD()');
const hlpRects = rects(), hlpCalls = CALLS.length;
ok('the bar draws', hlpCalls > 50);
ok('there is only one bar left', !/function drawHUDClassic/.test(src));
ok('and nothing chooses between two', !/ECO\.hud/.test(src));

console.log('\nEvery tap has a rectangle');
for(const r of RECTS){
  const a = hlpRects[r];
  ok(r.replace('_','').replace('Rect','') + ' is reported',
     !!a && a.w > 0 && a.h > 0 && a.x >= 0 && a.y >= 0 && a.x + a.w <= 800);
}

console.log('\nThe bar of v186 (variant A)');
{
  CLR(); W.run('drawHUD()');
  const g = (k)=>W.run('window.'+k);
  const btn = [g('_shipBtnRect'), g('_rearmBtnRect'), g('_muteRect'), g('_settingsBtnRect'), g('_pauseBtnRect')];
  ok('five buttons: ship, rearm, sound, settings, pause', btn.every(b=>!!b));
  ok('all of one size and on one line', btn.every(b=>b.w===btn[0].w && b.h===btn[0].h && b.y===btn[0].y));
  ok('left to right, without overlap', btn.every((b,i)=>!i || b.x >= btn[i-1].x+btn[i-1].w));
  // v207: the letters come from the key table (F2, shift R, F4, P)
  ok('every one carries its key letter',
     ['F2','\u21e7R','F4','P'].every(k=>CALLS.some(c=>c.fn==='fillText' && c.args[0]===k)));
  ok('the last ends inside the canvas', btn[4].x+btn[4].w <= 800);
  const al = g('_allyBtnRect');
  // F89 (Silvio, 23.10.2026): ship and weapon swap sit right after SUPPORT,
  // the target view follows, and right of it only sound, settings, pause.
  ok('ship and weapon swap sit right after support', btn[0].x === al.x+al.w+5 && btn[1].x === btn[0].x+btn[0].w+3);
  const rows = g('_secRows');
  ok('one row per secondary bank', rows.length===3);
  ok('the chosen one is the fire button', g('_secBtnRect') && g('_secBtnRect').i===0);
  ok('the rows stop short of support', rows.every(r=>r.x+r.w < al.x));
  ok('the primary panel is a tap target (two banks)', !!g('_priRect'));
  ok('linked: the LINK bracket is drawn', CALLS.some(c=>c.fn==='fillText' && c.args[0]==='LINK'));
  ok('an empty rack reads in red', CALLS.some(c=>c.fn==='set fillStyle' && c.args[0]==='#ff5a44'));
  ok('the store is a bar of its own', CALLS.some(c=>c.fn==='fillText' && c.args[0]==='ENERGY'));
  ok('nothing reaches below the bar', CALLS.filter(c=>c.fn==='fillRect').every(c=>c.args[1] < 54 || c.args[1] >= 492));
}

console.log('\nType comes from the theme, not from Courier');
CLR(); W.run('drawHUD()');
ok('no Courier anywhere in the bar', fonts().every(f=>f.indexOf('Courier')<0));
ok('Tahoma leads the label font stack', fonts().some(f=>/bold \d+px Tahoma/.test(f)));
ok('Segoe UI is used for values', fonts().some(f=>f.indexOf('Segoe UI')>=0));

console.log('\nThe pointer, and what it is pointing at');
{
  // Over the field the ship is the pointer, so the pointer itself goes away.
  // Over the bar there are four buttons to hit, so it has to be there.
  const cls = ()=>W.run("NOCUR.has('nocursor')");
  W.run("GS='playing'; paused=false; HOVER.x=400; HOVER.y=300; syncCursor()");
  ok('hidden over the field', cls()===true);
  W.run("HOVER.y=10; syncCursor()");
  ok('shown over the bar', cls()===false);
  W.run("HOVER.y=300; syncCursor()");
  ok('and hidden again on the way back', cls()===true);
  W.run("paused=true; syncCursor()");
  ok('shown whenever the game is not running', cls()===false);
  W.run("paused=false; GS='title'; syncCursor()");
  ok('and on the title screen', cls()===false);
  W.run("GS='playing'; syncCursor()");
}
{
  // Hover is a lookup on the rectangles the bar already reports.
  ok('a point inside a button counts', W.run("HOVER.x=700; HOVER.y=12; hovering(695,4,22,46)")===true);
  ok('one beside it does not',        W.run("hovering(600,4,22,46)")===false);
  ok('and off the canvas nothing is hovered',
     W.run("HOVER.x=-1; HOVER.y=-1; hovering(0,0,800,500)")===false);
}

console.log('\nBoth schemes resolve');
W.run("ECO.scheme='fire'");
ok('Fire glow is the forum red', W.run("TH('glow')")==='160,58,35');
W.run("ECO.scheme='void'");
ok('Void glow is the forum violet', W.run("TH('glow')")==='155,48,225');
CLR(); W.run('drawHUD()');
ok('the bar draws in Void as well', CALLS.length > 50);
ok('and its taps did not move', (()=>{
  const v = rects();
  return RECTS.every(r=>{ const a=hlpRects[r], b=v[r];
    return !!a && !!b && a.x===b.x && a.y===b.y && a.w===b.w && a.h===b.h; });
})());
W.run("ECO.scheme='fire'");
W.run("ECO.scheme='nonsense'");
ok('an unknown scheme falls back to Fire instead of breaking',
   W.run("TH('glow')")==='160,58,35');
W.run("ECO.scheme='fire'");

console.log('\nThe glow ring is the emphasis device');
CLR(); W.run("settingsOpen=false; paused=false; drawHUD()");
const calmBlur = CALLS.filter(c=>c.fn==='set shadowBlur').length;
CLR(); W.run("settingsOpen=true; paused=true; drawHUD()");
const loudBlur = CALLS.filter(c=>c.fn==='set shadowBlur').length;
ok('opening a panel adds glow rings rather than changing a border', loudBlur > calmBlur);
ok('every ring is drawn inside save/restore so its blur cannot leak', (()=>{
  let d=0, okAll=true;
  for(const c of CALLS){
    if(c.fn==='save') d++;
    else if(c.fn==='restore'){ d--; if(d<0) okAll=false; }
    else if(c.fn==='set shadowBlur' && d<1) okAll=false;
  }
  return okAll && d===0;
})());
W.run("settingsOpen=false; paused=false");

console.log('\nState colours are kept for state');
CLR(); W.run("player.hp=90; drawHUD()");
const healthy = CALLS.filter(c=>c.fn==='set fillStyle').map(c=>String(c.args[0]));
CLR(); W.run("player.hp=15; drawHUD()");
const hurt = CALLS.filter(c=>c.fn==='set fillStyle').map(c=>String(c.args[0]));
ok('a healthy hull and a critical one are not the same colour',
   healthy.indexOf('#00ee55')>=0 && hurt.indexOf('#ffaa00')>=0);
ok('the shield keeps its blue', hurt.indexOf('#0099ff')>=0);
W.run('player.hp=64');

console.log('\nNo hull icon loaded');
W.run("ECO.hud='hlp'"); CLR(); W.run('drawHUD()');
ok('the fallback life symbol is drawn instead of crashing', CALLS.length > 50);

console.log('\n' + (fails ? fails + ' FAILED' : 'all passed'));
process.exit(fails ? 1 : 0);
