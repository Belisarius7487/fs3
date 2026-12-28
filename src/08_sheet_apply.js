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
// Balance (Silvio, 16.12.2026, F207): BAL_F sets how many seconds a GTC
// Fenris holds under the steady fire of an Apollo with two ML-16 (17 a
// second, FS1 sheet); a PVF Anubis always holds 3 s. Every other ship gets
// its own time from the same curve through its table value (hull + shield),
// so the order of the tables stays and only the spread shrinks. Hull,
// shield and shield recharge of a ship scale by the same factor; destroyers
// and bigger and the player's own ship are left alone.
const BAL_F = 20; // seconds a Fenris lasts vs. 2x ML-16 Apollo - chosen by Silvio 16.12.2026 after the m=88 runs
const BAL_REF_DPS = 17, BAL_T_ANUBIS = (55.2 + 69.0)/17, BAL_T_FENRIS = 2758.6/17;
function balFactor(rec){
  if(!(BAL_F > 0) || !rec) return 1;
  if(rec.c === 'de' || rec.c === 'sj' || rec.c === 'st') return 1;
  const t = ((rec.h || 0) + (rec.s || 0))/BAL_REF_DPS;
  if(!(t > 0)) return 1;
  const p = Math.log(BAL_F/3)/Math.log(BAL_T_FENRIS/BAL_T_ANUBIS);
  const T = 3*Math.pow(t/BAL_T_ANUBIS, p);
  return T/t;
}
// Silvio 16.12.2026 (card, F207): our side's fighters and bombers - the
// player's wingmen as the player himself - keep the table value, about
// three times what the same hull has on the enemy side. A deliberate
// exception to "the same values for a ship everywhere".
function balFactorFor(o, rec){
  if(o && (o.side === 'ally' || o === player) && rec && sheetIsSmall(rec)) return 1;
  return balFactor(rec);
}
// Silvio 16.12.2026 (card F210): the hostile side's bombs, capital guns and
// beams hit a ship bigger than a bomber in proportion to the hull the balance
// (BAL_F) left her, so a bomb takes the same share of her as in the original
// (the Plato no longer goes in one pass). Since F248 (card 27.12.2026) our
// side's bombs and missiles do the same (damageEnemy); our guns keep their full value.
function foeK(target, src){
  if(!target || target === player || target.small) return 1;
  // FS1 round 2 (M9, card 17.12.2026, pending): the lasers and missiles of
  // hostile fighters too - a Poseidon keeps a fifth of her original hull,
  // and full laser damage took the convoy in seconds
  const r = target._sheet;
  if(r && sheetIsSmall(r)) return 1;
  return (target._balK > 0) ? target._balK : 1;
}
// Silvio 17.12.2026 (card, M8: "Frachtergeschuetze ueberall schwaecher"): a
// hostile freighter's guns and flak hit the player and our fighters and
// bombers as if their hull had the balance the same ship would have on the
// hostile side - the same cut foeK gives our bigger ships.
function frtK(target){
  if(!target || !(target === player || target.side === 'ally')) return 1;
  const r = target === player ? sheetOf(player.ship) : (target._sheet !== undefined ? target._sheet : sheetOf(target.img));
  if(!r || !sheetIsSmall(r)) return 1;
  return balFactor(r);
}
// Map scale (Silvio 16.12.2026, card F210): a rebuilt mission draws the
// original's distances smaller by its factor (def.mass, tools/abbildung.py).
// Speeds and weapon reach take the same factor, so every ship needs as long
// for her way and reaches as far, in proportion, as in the original (the
// Taurus in M5 stays out of reach of the Plato). The ship's own values stay
// global; only the map differs. 1 outside the rebuilt missions.
let MAP_K = 1;
// Speed in game units per logic step, turn rate in radians per logic step.
// Silvio 16.12.2026: small craft (fighters, bombers - the player's too) keep
// their speed; only the bigger ships run at the map scale.
// Silvio 23.12.2026 ("wieso fliegen die Escape Pods so ultra lahmarschig"): an
// escape pod is as small as a fighter and keeps her speed as well.
function sheetStep(rec){ return rec.v * SHEET_UPM / TICK_HZ * (sheetIsSmall(rec) || rec.c === 'ep' ? 1 : MAP_K); }
function sheetTurn(rec){ return rec.w / TICK_HZ; }
function sheetIsSmall(rec){ return rec.c === 'fi' || rec.c === 'bo'; }
function sheetIsCapital(rec){
  return rec.c === 'cr' || rec.c === 'cv' || rec.c === 'de' || rec.c === 'sj' || rec.c === 'st';
}

let SHEET_AS = {};   // unit id -> data sheet key, where it is not the hull's own (field 'data')
function applySheet(o){
  if(!o || o._sheet !== undefined) return;
  const rec = sheetOf((o.uid && SHEET_AS[o.uid]) || o.img);
  o._sheet = rec;
  if(!rec){ if(o.img) SHEET_MISSING[o.img] = true; return; }
  const hf = (o.maxHp > 0 && o.hp != null) ? Math.max(0, Math.min(1, o.hp/o.maxHp)) : 1;
  const bk = balFactorFor(o, rec);
  o._balK = bk;
  o.maxHp = rec.h*bk;
  o.hp = o.maxHp*hf;
  const sf = (o.maxSh > 0 && o.sh != null) ? Math.max(0, Math.min(1, o.sh/o.maxSh)) : 1;
  if(typeof waveMod !== 'undefined' && waveMod === 'subspace') o.noShield = true;   // F238 (M32): no shield works in there
  o.maxSh = o.noShield ? 0 : (rec.s || 0)*bk;   // the original file marks her no-shields
  o.sh = o.maxSh*sf;
  if(bk !== 1 && o.maxSh > 0) o.shRe = (o.shRe || SMALL_SH_RE)*bk;
  o.cls = rec.c;
  sheetSubs(o, rec);
  o.spd = sheetStep(rec);
  o.turn = sheetTurn(rec);
}

// GRUNDREGELN 7: a subsystem's strength is its share of the hull from the
// sheet (FreeSpace's percentage); a system the sheet gives no share keeps
// the game's class share. Communication is only there when a job of the
// mission names it for this ship - it has no effect of its own.
const SHEET_SUB_CODE = {weapons:'we', engines:'en', sensors:'se', navigation:'na', communication:'co'};
function sheetCommNeeded(o){
  if(!o.uid || typeof EV === 'undefined') return false;
  const id = String(o.uid);
  return EV.some(function(ev){
    const sys = String(ev.b || '') + '+' + String(ev.sub || '');
    if(sys.indexOf('communication') < 0) return false;
    return String(ev.a || '').split('+').indexOf(id) >= 0 || String(ev.zu || '').split('+').indexOf(id) >= 0;
  });
}
function sheetSubs(o, rec){
  if(!o.subs || !o.subs.length || o.reactorOnly) return;
  if(!sheetCommNeeded(o)) o.subs = o.subs.filter(function(q){ return q.id !== 'communication'; });
  const cf = (typeof SUB_HP_FRAC !== 'undefined' && SUB_HP_FRAC[o.type]) || 0.10;
  for(const q of o.subs){
    const code = SHEET_SUB_CODE[q.id];
    if(!code) continue;
    const pct = rec.sub && rec.sub[code];
    const f = q.maxHp > 0 ? Math.max(0, Math.min(1, q.hp/q.maxHp)) : 1;
    q.maxHp = Math.max(1, rec.h*balFactorFor(o, rec)*(pct ? pct/100 : cf));
    q.hp = q.dead ? 0 : q.maxHp*f;
  }
}

function sheetTick(){
  for(const e of enemies) applySheet(e);
  for(const a of allies) applySheet(a);
}

// The player's hull: hull, shield, top speed and turn rate from the sheet
// (the turn rate: see the end - since 18.12.2026 his own, F216).
function sheetPlayer(){
  if(typeof player === 'undefined' || !player || !player.ship) return;
  // Read again every mission, so nothing else (the old cycle growth of
  // nextWave) can change his hull between missions.
  const key = player.ship + '|' + sheetStrand() + '|' + wave;
  if(player._sheetKey === key) return;
  const rec = sheetOf(player.ship);
  player._sheetKey = key;
  if(!rec){ SHEET_MISSING[player.ship] = true; return; }
  const hf = player.maxHp > 0 ? player.hp/player.maxHp : 1;
  const sf = player.maxSh > 0 ? player.sh/player.maxSh : 1;
  // The balance (F207) leaves the player's own ship as the table has it,
  // as it does his wingmen (balFactorFor).
  const bk = 1;
  player.baseHp = rec.h*bk;
  player.maxHp = rec.h*bk;
  player.hp = Math.max(1, player.maxHp*hf);
  player.maxSh = (typeof waveMod !== 'undefined' && waveMod === 'subspace') ? 0 : (rec.s || 0)*bk;   // F238 (M32)
  player.sh = player.maxSh*sf;
  if(player._shReBase == null && player.shRecharge != null) player._shReBase = player.shRecharge;
  if(player._shReBase != null) player.shRecharge = player._shReBase*bk;
  player.spd = sheetStep(rec);
  // F216 (Silvio 18.12.2026, card "Ja, wie vor dem Umbau"): the player's own
  // ship turns as she did before the rebuild (v524: Apollo/Valkyrie 974,
  // Herc/Athena 802 degrees a second) - an exception to the sheet, his ship
  // only; wingmen and enemies keep the sheet. "I can no longer turn on the
  // spot and nearly every small ship outmanoeuvres me."
  const _st = (typeof shipStats === 'function') ? shipStats(player.ship) : null;
  player.turn = (_st && _st.turn) || sheetTurn(rec);
}
