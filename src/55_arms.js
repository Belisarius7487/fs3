
// ── ARMS OF THE OTHER SHIPS ──────────────────────────────────
// Fighters and bombers of every side but the Shivans carry the weapons of
// the game, chosen by what the hull is for (the notes in the mount data,
// agreed with Silvio). The Vasudans call the Subach the Mekhu. The Shivans
// keep their own guns and missiles.
// v203 (Silvio: the AI with its FS2 arsenal): the primaries are the default
// banks of the hull in the FS2 ships.tbl (FS1 for the FSPort hulls, their
// FS1 guns mapped as for the player, 56_banks.js), every bank at once; the
// fighters' missile is their first secondary bank, on the AI's own
// launchers. Bombers keep their bomb: the table's defaults give most of
// them none, the missions hand them one (genailo.py).
//
// An AI weapon keeps the character of the player's version - beat, speed,
// reach, spread, shrapnel, guidance - on the AI's own, lower damage scale:
// the damage of a shot is the volley damage the ship always had, times the
// weapon's weight (Prometheus 1).
//
// p: primary, or one per mount (the Myrmidon mixes a Sidhe with two
// Subachs); s: secondary; pair: two bombs at once (heavy bombers).
const LOADOUT = {
  // Terran and Vasudan fighters.
  fiperseus:{p:['subach', 'promr'], s:'mx64'}, fiserapis:{p:['promr', 'akheton'], s:'mx64'},
  fivalyrie:{p:['subach', 'proms'], s:'mx64'}, fianubis:{p:'subach', s:'mx64'},
  fihorus:{p:['mekhu', 'morningstar'], s:'mx64'}, fipegasus:{p:'subach', s:'mx64'},
  fiptah:{p:'mekhu', s:'mx64'}, filoki:{p:['subach', 'promr'], s:'mx64'},
  fimyrmidon:{p:['promr', 'subach'], s:'mx64'}, fiulysses:{p:['subach', 'promr'], s:'mx64'},
  fiapollo:{p:['promr', 'subach'], s:'mx64'}, fitoth:{p:'promr', s:'mx64'},
  fiherc:{p:['subach', 'promr'], s:'mx64'}, fihercmk2:{p:['subach', 'promr'], s:'mx64'},
  fiseth:{p:'mekhu', s:'mx64'}, fiares:{p:['subach', 'promr'], s:'mx64'},
  fierinyes:{p:['subach', 'promr'], s:'mx64'}, fitauret:{p:'mekhu', s:'mx64'},
  // Terran and Vasudan bombers; the heavy ones drop two bombs at once.
  boathena:{p:['promr', 'morningstar'], s:'stiletto'}, bozeus:{p:'promr', s:'stiletto'},
  boartemisdh:{p:'subach', s:'cyclops'}, boartemis:{p:'subach', s:'cyclops'},
  bomedusa:{p:'promr', s:'cyclops'}, bobakha:{p:'mekhu', s:'stiletto'},
  boursa:{p:'promr', s:'cyclops', pair:true}, boboanerges:{p:'promr', s:'cyclops', pair:true},
  boosiris:{p:'mekhu', s:'stiletto', pair:true}, bosekhmet:{p:'promr', s:'cyclops', pair:true},
  boamun:{p:['kayser', 'promr'], s:'cyclops', pair:true},
  // Shivans: their own lasers, the same missiles and bombs as everyone else, in Shivan red.
  fiaeshma:{p:['shm', 'shh'], s:'mx64'}, fiscorpion:{p:['shl', 'shh'], s:'mx64'},
  fiastaroth:{p:'shm', s:'mx64'}, fidragon:{p:'shh', s:'mx64'},
  fibasilisk:{p:['shm', 'shh'], s:'mx64'}, fimara:{p:['shm', 'shh'], s:'mx64'},
  fimanticore:{p:'shm', s:'mx64'}, boshaitan:{p:['shl', 'shh'], s:'stiletto'},
  bonahema:{p:['shl', 'shh'], s:'cyclops'}, botaurvi:{p:['shl', 'shh'], s:'cyclops'},
  bonephilim:{p:'shl', s:'cyclops', pair:true}, boseraphim:{p:'shl', s:'cyclops', pair:true}
};
// The lasers of Shivan fighters and bombers (wiki data from Silvio), on the
// scale of the player's guns: the Heavy Laser is the Prometheus. The Light
// Laser fires twice as often at half the punch, the Mega Laser twice the
// punch at two thirds of the beat, over a short reach. All red, as in
// FreeSpace. Only the AI flies them; priDef() finds them here.
const AI_PRIMARIES = {
  // The old player guns, flown by the AI until its own step (v186).
  prometheus:{key:'prometheus', name:'Prometheus', dmg:1.00, rate:1.00, spd:9, range:0,
       col:'#ccff88', glow:'rgba(180,255,80,0.30)'},
  hl7:{key:'hl7', name:'Mekhu HL-7', nameTer:'Subach HL-7', dmg:0.62, rate:0.60, spd:10.5, range:330,
       col:'#bfe9ff', glow:'rgba(120,200,255,0.30)'},
  // v203: FS2's weapons.tbl values, on the player's scale (56_banks.js):
  // damage against the Prometheus R's 18, fire wait, speed and energy as
  // they are
  shl:{key:'shl', name:'Shivan Light Laser', dmg:8/18, wait:18, rate:18/28, spd:9, en:0.30, range:0,
       col:'#ff7a5a', glow:'rgba(255,70,40,0.34)'},
  shh:{key:'shh', name:'Shivan Heavy Laser', dmg:15/18, wait:30, rate:30/28, spd:9.5, en:0.40, range:0,
       col:'#ff4a30', glow:'rgba(255,40,20,0.38)'},
  shm:{key:'shm', name:'Shivan Mega Laser',  dmg:30/18, wait:45, rate:45/28, spd:8, en:0.90, range:420,
       col:'#ff2a14', glow:'rgba(255,30,10,0.46)', heavy:true}
};
function aiLoadout(e){
  if(!e) return null;
  // v240 (F21): in the FS1 strand the FS1 weapons, by the computer's dates.
  if(e._lo === undefined) e._lo = fs1Arms() ? fs1AiLoadout(e.img, LOADOUT[e.img] || null)
                                            : (LOADOUT[e.img] || null);
  return e._lo;
}
// The old secondaries, flown by the AI until its own step (v186). The
// player has the FS2 arsenal (56_banks.js); secDef() looks here first.
// v211 (Silvio, as in FS): speed and life of the FS2 round each stands
// for (weapons.tbl, $Velocity x 0.02, $Lifetime x 60): MX-64 = Harpoon
// 250 m/s 5 s, Cyclops 95 / 25, Infyrno 120 / 7, Tornado 230 / 7, TAG-C
// 205 / 13, Stiletto = Stiletto II 220 / 25 - the same as the player's.
// v212: none slower than PROJ_MIN (4.5); a raised one keeps its FS reach
// (shorter life): Cyclops, Infyrno, TAG-C, Stiletto
const AI_SECONDARIES = [
  {key:'mx64', name:'MX-64', cls:'missile', ammoMul:1.0, dmg:35, cd:45, spd:5.0, life:300, homing:true},
  {key:'cyclops', name:'Cyclops', cls:'bomb', ammoMul:1.0, dmg:80, cd:90, spd:4.5, life:633, homing:true},
  {key:'infyrno', name:'Infyrno', cls:'missile', ammoMul:0.7, dmg:40, cd:55, spd:4.5, life:224, homing:false,
   burst:true, shards:12, shardDmg:30, shardSpd:3.0, shardRange:90},
  {key:'tornado', name:'Tornado', cls:'missile', ammoMul:0.5, dmg:14, cd:60, spd:4.6, life:420, homing:true,
   swarm:4, fan:0.9},
  {key:'tag', name:'TAG-C', cls:'missile', snd:'mx64', ammoMul:0.6, dmg:6, cd:40, spd:4.5, life:711, homing:true, tag:true},
  {key:'stiletto', name:'Stiletto', cls:'bomb', ammoMul:1.0, dmg:70, cd:95, spd:4.5, life:1467, homing:true, subs:true},
  // F254: the Shivan bombs of the originals, only for a wing whose mission
  // hands them out (bombLoad). Damage and fire wait come from the data sheet
  // by name; cargo size from weapons.tbl.
  {key:'unkbomb', name:'Unknown Bomb', cls:'bomb', ammoMul:1.0, dmg:80, cd:90, spd:4.5, life:633, homing:true, cargo:15},
  {key:'unkmega', name:'Unknown Megabomb', cls:'bomb', ammoMul:1.0, dmg:170, cd:90, spd:4.5, life:633, homing:true, cargo:40}
];
// F254: a hostile bomber armed like her original (bombLoad: one weapon per
// bank). Rounds per bank = bank capacity / cargo size, as FreeSpace loads it.
const BOMB_BANK_CAP = 40;       // $SBank Capacity of the Shaitan and Nephilim, each bank
function giveBombLoad(e, keys){
  e.bombRack = [];
  for(const k of keys){ const w = secDef(k); e.bombRack.push({k:k, n:Math.max(1, Math.round(BOMB_BANK_CAP/(w.cargo||BOMB_BANK_CAP)))}); }
  // The heaviest bomb goes first: these wings are sent at destroyers.
  e.bombRack.sort(function(a, b){ return secDef(b.k).dmg - secDef(a.k).dmg; });
  e.bombT = Math.round((1 + Math.random()*2)*TICK_HZ);   // no wing drops in one beat
}
// One bomb at a time, bank after bank: the fire wait of the bomb just
// dropped, from its sheet. Empty racks: guns only. The lock time is left out,
// as for every other hull the computer flies: measured in M35 a bomber lives
// three to seven seconds and with it not one bomb was ever dropped.
function tickBombLoad(e, pts, sec){
  if(--e.bombT > 0) return;
  const b = e.bombRack.find(function(r){ return r.n > 0; });
  if(!b) return;
  const p = pts[(e.bombN||0) % pts.length];
  // At the ship her order names, not at whichever lies nearest: two destroyers
  // side by side had every bomb of M35 go into the one. Once that ship is
  // gone, the nearest big one (aiBombTarget).
  const o = (e.bef && e.bef.t === 'chase' && typeof ordTarget === 'function') ? ordTarget(e) : null;
  if(o && bombWorthy(o)) e.focusOn = o;
  if(!aiSecondary(e, p.x, p.y, {s:b.k}, sec)){ e.bombT = 60; return; }
  e.bombN = (e.bombN||0) + 1; b.n--;
  const s = gunSheet(secDef(b.k).name);
  e.bombT = Math.round(((s && s.rof) || 20)*TICK_HZ);
}
// A secondary fires less often the more it carries in one go.
const AI_SEC_RATE = {mx64:1, cyclops:1, stiletto:1.1, infyrno:1.3, tornado:1.6};
// The AI's bolt speed: its own base speed, scaled like the player's gun.
function aiBoltSpd(w){ return Math.max(EBULLET_SPD * (w.spd || 9) / 9, PROJ_MIN*TEMPO_K); }

// The primaries, fired like the player fires them (v202, Silvio): while the
// target sits in the cone ahead the trigger stays down. Every gun on the
// hull fires - one bank per kind of gun, each at its own FS2 fire wait -
// and every shot of a bank is paid from a weapon energy store, filled and
// recharged per hull from ships.tbl like the player's (56_banks.js). An
// empty store waits for its recharge. Both sides, fighters and bombers.
// The damage a second while firing stays what the old volleys did on
// their beat (AI_REF_BEAT), until the balancing round sets it anew.
// Returns the steps until the next shot is due.
// ahead: fire straight ahead instead of leading the target (the nose is on
// a large hull, v178). rk: no longer used (the stream on a hull, v179, is
// what every gun does now).
const AI_REF_BEAT = {fighter:115, bomber:14};      // the old mean volley beat
function aiWait(w){ return w.wait || Math.max(4, Math.round((w.rate || 1) * FR_BASE_STEPS)); }
function aiEnCost(w){ return (w.en != null) ? w.en : 0.6 * (w.rate || 1); }
// The store: filled at the first shot, recharged by the steps gone since.
function aiEnergy(e){
  if(e.enMax == null){
    const b = (typeof SHIP_BANKS !== 'undefined' && SHIP_BANKS[e.img]) || BANKS_FALLBACK;
    e.enMax = Math.max(1, (b.eng || 150) * EN_STORE_K);
    e.enRe = (b.pow || 2.4) * EN_REGEN_K / 60;
    e.en = e.enMax; e.enT = fc;
  } else if(fc > e.enT){
    e.en = Math.min(e.enMax, e.en + (fc - e.enT) * e.enRe); e.enT = fc;
  }
}
function aiGunVolley(e, t, lo, pts, spread, ahead, rk){
  const n = pts.length, dpb = eVolleyDmg(n);
  const ref = AI_REF_BEAT[e.type === 'bomber' ? 'bomber' : 'fighter'];
  if(!e.mT || Array.isArray(e.mT)) e.mT = {};
  aiEnergy(e);
  // the guns by kind: one bank each
  const banks = {};
  for(let i=0;i<n;i++){
    const k = Array.isArray(lo.p) ? lo.p[i % lo.p.length] : lo.p;
    (banks[k] || (banks[k] = [])).push(i);
  }
  let next = Infinity;
  for(const k in banks){
    const w0 = priDef(k), ws = priSheet(w0);
    // F202 (GRUNDREGELN 4): the same sheet values the player's guns use.
    const w = ws ? Object.assign({}, w0, {_sh:true}) : w0, wait = (ws && ws.wait) ? ws.wait : aiWait(w);
    if(e.mT[k] && e.mT[k] > fc){ next = Math.min(next, e.mT[k] - fc); continue; }
    const cost = aiEnCost(w);
    if(e.en < cost){ next = Math.min(next, Math.max(1, Math.ceil((cost - e.en) / e.enRe))); continue; }
    e.en -= cost;
    e.mT[k] = fc + wait; next = Math.min(next, wait);
    const spd = (ws && ws.spd) ? ws.spd : aiBoltSpd(w);      // v209: already times TEMPO_K (EBULLET_SPD)
    const life = (ws && ws.life) ? ws.life : (w.range ? Math.max(1, Math.round(w.range*TEMPO_K/spd)) : 0);
    const pk = w.pellets || 1;
    const d = ws ? ws.dmg : dpb * (w.dmg || 1) * wait / (ref * (w.rate || 1));
    for(const i of banks[k]){
      const aim = (ahead!=null) ? ahead : leadAngle(pts[i].x, pts[i].y, t, spd);
      for(let j=0;j<pk;j++){
        const a = (pk===1 ? aim : aim + (j/(pk-1) - 0.5)*w.spread + (Math.random()-0.5)*(w.spread/pk))
                + (Math.random()*2 - 1)*spread;
        aiBolt(e, pts[i].x, pts[i].y, a, spd, d/pk, life, w);
      }
    }
    const p0 = pts[banks[k][0]];
    sndStart(PRI_SND[w.key] || w.snd || 'wpn_prometheus', p0.x, 1, false, 'ai_fire', p0.y);
  }
  return next === Infinity ? 6 : Math.max(1, next);
}
// One bolt. Allied bolts go into the player's list, enemy bolts into theirs.
function aiBolt(e, x, y, a, spd, d, life, w){
  const vx = Math.cos(a)*spd, vy = Math.sin(a)*spd;
  const fuse = w.fuse ? Math.max(1, Math.round(w.fuse*TEMPO_K/spd)) : 0;   // v209: TEMPO_K
  if(e.side === 'ally'){
    pBullets.push({x:x, y:y, vx:vx, vy:vy, w:w.pellets ? 8 : 11, h:4, dmg:w._sh ? d : d*2, ally:true, fac:e.faction,   // F202: sheet damage is the same for both sides
                   pLife:life, fuse:fuse, wpn:fuse ? w.key : undefined,
                   col:w.col, glow:w.glow});
  } else {
    const b = {x:x, y:y, vx:vx, vy:vy, w:w.shards ? 11 : (w.pellets ? 6 : (w.heavy ? 12 : 8)), h:w.heavy ? 5 : 4,
               big:false, faction:e.faction, dmg:d, eLife:life, sm:true,
               col:w.col, glow:w.glow};     // the weapon's colours, not the side's
    // A Dante bursts on its own at range, and where it strikes.
    if(w.shards){ b.dfuse = fuse; b.sh = {n:w.shards, dmg:d*w.shardDmg, spd:w.shardSpd*(spd/TEMPO_K)/w.spd, range:w.shardRange}; }   // sh in v207 units, see shardSpread()
    eBullets.push(b);
  }
}
// Enemy shrapnel: a star of short lived bolts (Dante, Infyrno).
function eShards(x, y, sh, fac){
  // Uneven like the player's bursts, see shardSpread().
  for(const q of shardSpread(sh.n, sh.spd, sh.range)){
    eBullets.push({x:x, y:y, vx:Math.cos(q.a)*q.spd, vy:Math.sin(q.a)*q.spd, w:q.w, h:q.h,
                   dmg:sh.dmg*q.mul, faction:fac, big:false, eLife:q.life, shard:true});
  }
  spawnFireball(x + (Math.random()-0.5)*8, y + (Math.random()-0.5)*8,
                18 + Math.random()*10, 14 + Math.random()*8);
}

// The capital ship a bomb is meant for: the nearest one of the other side.
// F210 (Silvio 16.12.2026, M5: "Die Taurus wird gar nicht von den Shivanern
// angegriffen"): in a fight between two hostile factions a hunter's ordnance
// goes at the ship her order names.
function aiOrderFoe(e){
  if(e.side === 'ally' || !waveFeud || !e.bef || e.bef.t !== 'chase' || typeof ordTarget !== 'function') return null;
  const t = ordTarget(e);
  return (t && !t.dead && t.side !== 'ally' && t !== player && t.faction && t.faction !== e.faction) ? t : null;
}
function aiCapTarget(e, x, y){
  const _of = aiOrderFoe(e);
  if(_of && !isSmallShip(_of)) return _of;
  let best = null, bd = Infinity;
  const list = (e.side === 'ally') ? enemies : allies;
  for(const o of list){
    if(o.dead || o.warp>0 || o.warpOut>0 || o.small || o.invuln || o.scenery) continue;
    if(!(o.type==='cruiser' || o.type==='corvette' || o.type==='destroyer' || o.type==='boss' ||
         o.type==='station' || o.type==='freighter')) continue;
    if(e.side === 'ally' && (playerOnly(o) || escortSpares(o))) continue;
    const d = (o.x-x)**2 + (o.y-y)**2;
    if(d < bd){ bd = d; best = o; }
  }
  return best;
}
// The nearest target of the other side for a missile.
// F242 (Silvio, 24.12.2026): "Bomber ihre Bomben wirklich nur auf Großschiffe,
// also alles größer als Jäger und Bomber abfeuern". The computer's bombs go at
// nothing else, whoever launches them; the player may still bomb a fighter.
const BOMB_NOT_CLS = {fi:1, bo:1, ep:1, sg:1};   // small hulls, whatever type they play
function bombWorthy(o){
  return !!o && o !== player && !o.dead && !(o.warp>0) && !(o.warpOut>0) && !o.small && !o.invuln && !o.scenery &&
         !isSmallShip(o) && !BOMB_NOT_CLS[hullClass(o.img)] && o.img !== 'suphidias';
}
function aiBombTarget(e, x, y){
  const _of = aiOrderFoe(e);
  if(bombWorthy(_of)) return _of;
  const f = e.focusOn;
  if(bombWorthy(f) && (e.side === 'ally' ? enemies : allies).indexOf(f) >= 0) return f;
  const c = aiCapTarget(e, x, y);
  if(bombWorthy(c)) return c;
  // no ship: a container of ours is bigger than any fighter too
  let best = null, bd = Infinity;
  if(e.side !== 'ally') for(const o of allies){
    if(!bombWorthy(o)) continue;
    const d = (o.x-x)**2 + (o.y-y)**2;
    if(d < bd){ bd = d; best = o; }
  }
  return best;
}
function aiSmallTarget(e, x, y){
  if(e.side === 'ally') return nearestEnemy(x, y);
  const _of = aiOrderFoe(e);
  if(_of && isSmallShip(_of)) return _of;
  // A Ptah out of sight is not a target (v170).
  let best = (GS==='playing' && playerSeen()) ? player : null;
  let bd = best ? (player.x-x)**2 + (player.y-y)**2 : Infinity;
  for(const a of allies){
    if(a.dead || a.warp>0 || a.warpOut>0 || a.ignored) continue;   // F255: protect-ship holds for missiles too (M35)
    const d = (a.x-x)**2 + (a.y-y)**2;
    if(d < bd){ bd = d; best = a; }
  }
  return best;
}

// One launch of the secondary. false: nothing worth it in sight (a
// Stiletto without a capital ship), the launcher waits and tries again.
function aiSecondary(e, x, y, lo, sec){
  const key = lo.s, w = secDef(key), ally = (e.side === 'ally');
  let tgt;
  if(key==='stiletto' || key==='stiletto1'){ tgt = aiCapTarget(e, x, y); if(!bombWorthy(tgt)) tgt = null; }
  else if(key==='cyclops' || w.cls==='bomb') tgt = aiBombTarget(e, x, y);   // F242
  else tgt = aiSmallTarget(e, x, y);
  if(!tgt) return false;
  const bomb = (w.cls === 'bomb');
  // FS1 round 6 (M27): sent to knock out a subsystem (bef.sub) she drops no
  // bombs on that ship - the order is to disarm her, not to sink her. Eight
  // of ours had the Zenith down in eight seconds before she was disarmed.
  // F259: a warhead made for subsystems (Stiletto) is what that order is for;
  // it flies at the one named and spares the hull.
  const _on = !!(e.bef && e.bef.t === 'chase' && e.bef.sub && tgt.uid && evIds(e.bef.z).indexOf(tgt.uid) >= 0);
  const aimSub = _on && w.subs && tgt.subs ? tgt.subs.find(function(q){ return q.id === e.bef.sub && !q.dead; }) : null;
  if(_on && w.subs && !aimSub) return false;
  if(bomb && !aimSub && e.bef && e.bef.t === 'chase' && e.bef.sub && tgt.uid && evIds(e.bef.z).indexOf(tgt.uid) >= 0) return false;
  // And on guard she leaves a ship alone that holds its fire or has lost its
  // guns: it is no threat to her ward, and to sink it is not her order.
  if(bomb && ally && e.bef && e.bef.t === 'guard' &&
     (tgt.holdFire || (typeof hasSubsystems === 'function' && hasSubsystems(tgt) && !subOK(tgt, 'weapons')))) return false;
  // The FS1 rounds have no sound of their own for the AI (v240): the MX-64's
  // and the Cyclops' stand in.
  sndStart((typeof SND_BUF === 'undefined' || SND_BUF['sec_'+key]) ? 'sec_'+key : (w.cls==='bomb' ? 'sec_cyclops' : 'sec_mx64'), x, 1, false, 'ai_sec', y);
  const n = w.swarm || (lo.pair && bomb ? 2 : 1);
  const base = Math.atan2(tgt.y-y, tgt.x-x);
  const salvo = w.swarm ? ++swarmSalvo : 0;   // a swarm shares its targets out
  for(let k=0;k<n;k++){
    // A pair drops side by side; a swarm leaves in a fan.
    const off = n===1 ? 0 : (k/(n-1) - 0.5);
    const a = base + (w.swarm ? off*w.fan : 0);
    // F171 (v410): a swarm leaves side by side and each round starts at its
    // own point of the weave, so the four read as four (60_effects.js).
    const st = w.swarm ? swarmSeat(k, n, base) : null;
    const px = x + (lo.pair && bomb ? -Math.sin(base)*off*16 : 0) + (st ? st.dx : 0);
    const py = y + (lo.pair && bomb ?  Math.cos(base)*off*16 : 0) + (st ? st.dy : 0);
    if(ally){
      pBullets.push({x:px, y:py, vx:Math.cos(a)*w.spd*TEMPO_K, vy:Math.sin(a)*w.spd*TEMPO_K,
        w:bomb?16:(w.swarm?12:18), h:bomb?16:(w.swarm?4:6), sec:true, type:bomb?'bomb':'missile',
        homing:!!w.homing, life:w.life, target:tgt, swarm:!!w.swarm, ally:true, fac:e.faction, sub:aimSub || undefined,
        wv:(st ? st.wv : undefined), wvR:(st ? st.wvR : undefined),
        f:w.subs && w.fs1f ? wpnF(w) || undefined : undefined,   // F248: the wingmen's Stiletto spares the hull as well
        dmg:secDmg(w, w.dmg), wpn:key, burst:!!w.burst, auto:!!w.burst, salvo:salvo});   // F202: sheet damage
    } else {
      // The enemy's own scale: its old launcher damage, weighted like the
      // player's version against the MX-64.
      // F202 (GRUNDREGELN 4): the sheet's damage, the same as ours.
      // F255: weak: the wing carries the '#Weak#Shivan' missiles of her original (M35, Brahma)
      const _wk = e.weakArms ? gunSheet(w.name + '#Weak#Shivan') : null;
      const d = (_wk && _wk.dmg) || secDmg(w, sec.dmg * (key==='tornado' ? 0.4 : (bomb ? (key==='stiletto' ? 1.0 : 1.2) : (key==='infyrno' ? 0.8 : 1))));
      const spd = (bomb ? Math.min(sec.spd, w.spd) : sec.spd * (key==='infyrno' ? 1.3 : 1))*TEMPO_K;   // v209
      const b = {x:px, y:py, vx:Math.cos(a)*spd, vy:Math.sin(a)*spd,
        w:bomb?15:(w.swarm?8:11), h:bomb?15:(w.swarm?4:6), big:false, faction:e.faction||'ntf',
        kind:bomb?'bomb':'missile', dmg:d, hom:!!w.homing, turn:sec.turn*(w.swarm?1.4:1), spd:spd,
        life:bomb?560:440, hp:bomb?1:0, tgt:tgt, wpn:key, subs:!!w.subs,
        wv:(st ? st.wv : undefined), wvR:(st ? st.wvR : undefined)};
      if(w.burst){
        b.hom = false; b.bst = {n:w.shards, dmg:sec.dmg*0.5, spd:w.shardSpd, range:w.shardRange};
        // Straight, with lead onto the target.
        const la = leadAngle(px, py, tgt, spd);
        b.vx = Math.cos(la)*spd; b.vy = Math.sin(la)*spd;
      }
      eBullets.push(b);
    }
  }
  return true;
}
// An AI Infyrno sets itself off: in shrapnel reach of its target, or the
// moment it passes it and the distance grows again. true: it burst.
const AI_BURST_REACH = 0.8;
function aiBurstCheck(b, x, y, range){
  const t = b.tgt || b.target;
  if(!t || t.dead) return false;
  const d = Math.hypot(t.x-x, t.y-y);
  range *= TEMPO_K;                 // v209: shrapnel reach in v207 units
  const go = d < range*AI_BURST_REACH || (b._bd != null && d > b._bd + 0.3 && b._bd < range*2.5);
  b._bd = d;
  return go;
}

// ── HULLS: armour and traits of the capital ships ────────────
// Capital ships used to take every hit in full, so a fighter's guns took
// a destroyer apart in twenty seconds (practice run v159). Now the plating
// soaks up part of what fighters' guns put into the hull, after the notes
// in the mount data (weak / medium / strong / ultra strong hull). Missiles,
// bombs, beams and the guns of other capital ships go through in full.
// Shrapnel spreads its force over the plating and loses more. Subsystems
// are not armoured: disabling a ship takes as long as it did.
const ARMOR = {weak:0.85, medium:0.7, strong:0.55, ultra:0.4};
// Shrapnel keeps this share of the gun factor. 0.6 in v160 still let the
// Dante take capital ships apart; 0.3 since v161 (Silvio).
const ARMOR_SHARD = 0.3;
const HULL_ARMOR = {
  // weak hull / light armour / poorly armed support hulls
  cacharybdis:'weak', casetekh:'weak', mehippocrates:'weak', scfaustus:'weak', crcain:'weak',
  // cruisers
  craeolus:'medium', ntfcraeolus:'medium', crfenris:'medium', ntfcrfenris:'medium',
  crleviathan:'medium', ntfcrleviathan:'medium', craten:'medium', crmentu:'medium',
  crrakshasa:'medium', crlilith:'strong', coiceni:'medium',
  // corvettes
  codeimos:'strong', ntfcodeimos:'strong', comoloch:'strong', cosobek:'medium',
  // destroyers; the Hecate is the soft one of the class
  deorionleft:'strong', deorionright:'strong', ntfdeorion:'strong',
  dehecate:'medium', ntfdehecate:'medium',
  dedemon:'strong', deravana:'strong', detyphon:'strong', dehatshepsut:'strong',
  inarcadia:'strong',
  // superdestroyers and the Colossus
  sdhades:'ultra', sdlucifer:'ultra', sdsathanas:'ultra', sdcolossus:'ultra'
};
// A hull without an entry gets the plating of its class.
const ARMOR_BY_TYPE = {cruiser:'medium', corvette:'strong', destroyer:'strong', boss:'ultra', station:'strong'};
// What the notes say beyond the plating.
//   beam  more damage from beams ("prone to beam fire")
//   bomb  more damage from bombs ("prone to bombs")
//   flak  flak gun fires this much more often ("anti fighter platform")
//   agile drifts this much faster ("agile cruiser")
const HULL_TRAITS = {
  crfenris:{beam:1.5}, ntfcrfenris:{beam:1.5}, crleviathan:{beam:1.5}, ntfcrleviathan:{beam:1.5},
  dehecate:{bomb:1.5}, ntfdehecate:{bomb:1.5},
  craten:{flak:2}, crmentu:{agile:1.8}
};
function armorClass(e){
  const t = ARMOR_BY_TYPE[e.type];
  return t ? (HULL_ARMOR[e.img] || t) : null;
}
// The share of a hit that reaches the hull. src: 'gun' (a fighter's or
// bomber's primary), 'shard', 'bomb', 'missile', 'beam', 'capgun' (the guns
// of a capital ship); anything else goes through in full.
function hullMul(e, src){
  const tr = HULL_TRAITS[e.img];
  if(src==='beam') return (tr && tr.beam) || 1;
  if(src==='bomb') return (tr && tr.bomb) || 1;
  if(src!=='gun' && src!=='shard') return 1;
  const c = armorClass(e);
  if(!c) return 1;
  return src==='shard' ? ARMOR[c]*ARMOR_SHARD : ARMOR[c];
}
// Where an enemy round came from, for hullMul().
function eSrc(b){
  if(b.kind==='bomb') return 'bomb';
  if(b.kind==='missile') return 'missile';
  if(b.shard) return 'shard';
  return b.sm ? 'gun' : 'capgun';
}
// Traits that change how a ship moves, applied once.
function hullTraitsOnce(e){
  if(e._tr) return;
  e._tr = 1;
  const tr = HULL_TRAITS[e.img];
  if(tr && tr.agile){ if(e.vy) e.vy *= tr.agile; if(e._dv) e._dv *= tr.agile; }
}
