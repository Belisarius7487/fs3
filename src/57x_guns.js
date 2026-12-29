// ── GUNS BY THE DATA SHEET ───────────────────────────────────
// GRUNDREGELN.md 4 (F202 part 5): every turret fires by itself at a foe in
// reach, and only at the targets its weapon may take (sheet column z:
// A all, G and C capital ships and stations, K small craft). Damage, refire
// and bolt speed come from the weapon's sheet record. Capital ships and
// stations are big; everything else - fighters, bombers, freighters,
// transports, pods - is small (Silvio: big beams only at capital ships and
// stations, anti-fighter beams and flak at small craft).

const GUN_BIG_TYPES = {cruiser:1, corvette:1, destroyer:1, boss:1, station:1};
const GUN_BIG_CLS = {cr:1, cv:1, de:1, sj:1, st:1};
let GUN_SHEET_IX = null, GUN_SHEET_STRAND = '';

function gunSheet(name){
  if(!name) return null;
  const st = sheetStrand();
  if(GUN_SHEET_STRAND !== st){
    GUN_SHEET_IX = {}; GUN_SHEET_STRAND = st;
    const w = SHEETS[st].w;
    for(const k in w) GUN_SHEET_IX[k.toLowerCase()] = w[k];
  }
  return GUN_SHEET_IX[String(name).toLowerCase()] || null;
}
// The beam a hull carries by its sheet (its turret list): large mounts take
// a beam against big ships, small ones an anti fighter beam. null if none.
function hullBeamSheet(key, large){
  const rec = (typeof sheetOf === 'function') ? sheetOf(key) : null;
  if(!rec || !rec.t) return null;
  for(const n of Object.keys(rec.t)){
    const w = gunSheet(n);
    if(w && w.k === 'Strahl' && (large ? w.z === 'G' : w.z !== 'G')) return w;
  }
  return null;
}
function gunRec(g){ return g ? gunSheet(g.name) : null; }
// Allowed targets of a gun. A beam mount turned railgun (FS1, v237) keeps
// the targets of the large beam it stands for.
function gunZ(g){
  const s = gunRec(g);
  if(s) return s.z;
  if(g && g.wasBeam) return 'G';
  return 'A';
}
function gunIsBig(t){
  if(!t || t === player) return false;
  if(t.cls) return !!GUN_BIG_CLS[t.cls];
  return !!GUN_BIG_TYPES[t.type];
}
function gunAllows(z, t){
  if(z === 'A') return true;
  if(z === 'G' || z === 'C') return gunIsBig(t);
  if(z === 'K') return !gunIsBig(t);
  return false;
}
function gunRange(g){
  const s = gunRec(g);
  return (s && s.rng) ? s.rng*SHEET_UPM*MAP_K : Infinity;   // MAP_K: the mission's map scale (F210)
}
// Shot values from the sheet: damage the same for both sides, the bolt
// speed in the units capGunBolt expects (it multiplies by TEMPO_K).
function gunShot(g){
  if(!g) return g;
  if(g._sv !== undefined && g._svS === GUN_SHEET_STRAND) return g._sv || g;
  const s = gunRec(g);
  g._svS = GUN_SHEET_STRAND;
  if(!s){ g._sv = null; return g; }
  const v = s.v ? s.v*SHEET_UPM/TICK_HZ/TEMPO_K : g.spd;
  g._sv = Object.assign({}, g, {dmg: s.dmg, admg: s.dmg, spd: v, aspd: v, rate: s.rof || g.rate});
  return g._sv;
}
// Steps until the gun fires again: the sheet's refire, a little spread.
function gunWait(g, old){
  const s = gunRec(g);
  if(!s || !s.rof) return old;
  return Math.max(1, (s.rof*TICK_HZ*(0.85 + Math.random()*0.3))|0);
}
// The foe a gun of ship e at point p takes: the nearest in reach whose
// kind its weapon may hit.
function gunTarget(e, z, p, rng){
  const mine = e.side === 'ally';
  const fog = nebulaOn() ? CAP_NEBULA_SIGHT : Infinity;
  const reach = Math.min(rng, fog);
  let best = null, bd = reach;
  const consider = function(t){
    if(!t || t === e || t.dead || t.warp > 0 || t.warpOut > 0 || t.scenery || t.invuln) return;
    if(t.hidden || t.ignored || t.type === 'asteroid' || t.type === 'container') return;
    if(t.neutral || (typeof neutralLike === 'function' && t !== player && neutralLike(t))) return;
    if(typeof focusBlocks === 'function' && focusBlocks(e, t)) return;
    if(!gunAllows(z, t)) return;
    if(mine && gunsSpare(t)) return;
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if(d < bd || (d < rng && tagged(t) && !best)){ bd = d; best = t; }
  };
  if(e.gunFocus) for(const id of String(e.gunFocus).split('>')){   // F260
    for(const t of byId(id)) consider(t);
    if(best) return best;
  }
  if(mine){ for(const t of enemies) consider(t); }
  else {
    for(const a of allies) consider(a);
    if(!e.noPlayer && GS === 'playing' && playerSeen() && (canLockOn(player) || nebulaOn())) consider(player);
  }
  return best;
}

// Fighter and bomber guns (the player's banks and the AI's): damage per
// bolt, bolt speed (game units a step), life in steps and refire in steps
// from the weapon's sheet record. null: the weapon has none.
function priSheet(w){
  if(!w) return null;
  const s = gunSheet(w.name);
  if(!s || !s.dmg) return null;
  const spd = s.v ? s.v*SHEET_UPM/TICK_HZ : null;
  return {dmg: s.dmg, spd: spd,
          life: (spd && s.rng) ? Math.max(1, Math.round(s.rng*SHEET_UPM/spd)) : 0,
          wait: s.rof ? Math.max(1, Math.round(s.rof*TICK_HZ)) : null};
}
// The FreeSpace 2 factors on hull, shield and subsystems (armor, shield
// and subsystem factor) do not exist in the FS1 tables: there every round
// counts in full (F207, Silvio 16.12.2026: the ML-16 could not get through
// a fighter's shield). null = no factors.
// F238 (Silvio, 24.12.2026): the one exception is a warhead with factors of
// its own for the FS1 strand (fs1f) - the Harbinger, whose subsystem factor of
// 16 stands in the FS1 table too: one bomb takes one Lucifer reactor.
// F248 (Silvio, 27.12.2026) added the second one, the Stiletto: nothing but
// subsystems, hardly any hull.
function wpnF(w){ return !w ? null : (sheetStrand() !== 'fs1') ? (w.f || null) : (w.fs1f || null); }
// Missiles and bombs: damage per round from the weapon's sheet record, the
// same for both sides; without a record the weapon's own value.
function secDmg(w, fallback){
  const s = w ? gunSheet(w.name) : null;
  return (s && s.dmg) ? s.dmg : fallback;
}
