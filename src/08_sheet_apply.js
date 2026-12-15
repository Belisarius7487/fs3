// ── DATA SHEETS: APPLYING THEM ───────────────────────────────
// GRUNDREGELN.md 3: hull, shield, speed and turn rate of every ship come
// from the sheet of the strand being flown (FS1 ark: FS1, STR ark: STR,
// FS2 ark and the free area: FS2) and from nowhere else - no class value,
// no mission factor, no cycle growth. Ships are made on many paths (mkEnemy,
// mkAlly, spawnProtected, scriptUnit ...); rather than trust each of them,
// sheetTick() takes every ship on the field once, the step it first appears,
// and puts the sheet values on it. Damage it already carries (hurt:) is kept
// as a share of the hull.

const SHEET_UPM = 3.75;            // game units a metre (SIZE_UPM, datenblaetter.py)
const SHEET_MISSING = {};          // hull key -> true: hulls the strand's sheet lacks

function sheetStrand(){
  if(typeof currentEra === 'undefined') return 'fs2';
  return (currentEra === 'fs1' || currentEra === 'str') ? currentEra : 'fs2';
}
function sheetOf(key, strand){
  const t = SHEETS[strand || sheetStrand()];
  return (t && key) ? (t.s[key] || null) : null;
}
function sheetWeapon(name, strand){
  const t = SHEETS[strand || sheetStrand()];
  return (t && name) ? (t.w[name] || null) : null;
}
// Speed in game units per logic step, turn rate in radians per logic step.
function sheetStep(rec){ return rec.v * SHEET_UPM / TICK_HZ; }
function sheetTurn(rec){ return rec.w / TICK_HZ; }
function sheetIsSmall(rec){ return rec.c === 'fi' || rec.c === 'bo'; }
function sheetIsCapital(rec){
  return rec.c === 'cr' || rec.c === 'cv' || rec.c === 'de' || rec.c === 'sj' || rec.c === 'st';
}

function applySheet(o){
  if(!o || o._sheet !== undefined) return;
  const rec = sheetOf(o.img);
  o._sheet = rec;
  if(!rec){ if(o.img) SHEET_MISSING[o.img] = true; return; }
  const hf = (o.maxHp > 0 && o.hp != null) ? Math.max(0, Math.min(1, o.hp/o.maxHp)) : 1;
  o.maxHp = rec.h;
  o.hp = rec.h*hf;
  const sf = (o.maxSh > 0 && o.sh != null) ? Math.max(0, Math.min(1, o.sh/o.maxSh)) : 1;
  o.maxSh = rec.s || 0;
  o.sh = o.maxSh*sf;
  o.cls = rec.c;
  o.spd = sheetStep(rec);
  o.turn = sheetTurn(rec);
}

function sheetTick(){
  for(const e of enemies) applySheet(e);
  for(const a of allies) applySheet(a);
}

// The player's hull: hull, shield, top speed and turn rate from the sheet
// (Silvio, 15.12.2026: the player turns as the sheet says, like everyone).
function sheetPlayer(){
  if(typeof player === 'undefined' || !player || !player.ship) return;
  if(player._sheetKey === player.ship + '|' + sheetStrand()) return;
  const rec = sheetOf(player.ship);
  player._sheetKey = player.ship + '|' + sheetStrand();
  if(!rec){ SHEET_MISSING[player.ship] = true; return; }
  const hf = player.maxHp > 0 ? player.hp/player.maxHp : 1;
  const sf = player.maxSh > 0 ? player.sh/player.maxSh : 1;
  player.baseHp = rec.h;
  player.maxHp = rec.h;
  player.hp = Math.max(1, rec.h*hf);
  player.maxSh = rec.s || 0;
  player.sh = player.maxSh*sf;
  player.spd = sheetStep(rec);
  player.turn = sheetTurn(rec);
}
