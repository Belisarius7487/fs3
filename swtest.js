// Mission data test. Rebuilt in v102 from the handoff description, the
// original file was lost. Reads SCRIPT_WAVES and the known triggers,
// effects and categories straight out of the logic file, so it can never
// drift from what the game actually accepts.
// Usage: node swtest.js hlp_shooter_v102_logic.html
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'hlp_shooter_v102_logic.html', 'utf8');
const src = html.match(/<script[^>]*>([\s\S]*)<\/script>/)[1];

// Brace matching that skips strings and comments.
function blockEnd(from){
  let i = src.indexOf('{', from), d = 0;
  for(; i < src.length; i++){
    const ch = src[i], nx = src[i+1];
    if(ch === '/' && nx === '/'){ i = src.indexOf('\n', i); continue; }
    if(ch === '/' && nx === '*'){ i = src.indexOf('*/', i) + 1; continue; }
    if(ch === '"' || ch === "'" || ch === '`'){
      const q = ch; i++;
      while(src[i] !== q){ if(src[i] === '\\') i++; i++; }
      continue;
    }
    if(ch === '{') d++;
    else if(ch === '}'){ d--; if(d === 0) return i + 1; }
  }
  throw new Error('unbalanced at ' + from);
}
function body(head){
  const at = src.indexOf(head);
  if(at < 0) throw new Error('missing: ' + head);
  return src.slice(at, blockEnd(at));
}
const casesOf = txt => new Set([...txt.matchAll(/case\s+'(\w+)'/g)].map(m => m[1]));

const TRIGGERS = casesOf(body('function evTrig('));
const EFFECTS  = casesOf(body('function evFire('));
// v253: the words a mission mark may carry, from the game's own table
const MARKS = new Set(Object.keys(eval('(' + (src.match(/const MARK_WORDS = (\{[^}]*\})/)||[0,'{}'])[1] + ')')));
const CAT_FIX  = eval('(' + body('const CAT_FIX =').replace(/^const CAT_FIX =\s*/, '') + ')');
const CAT_FAC  = eval('(' + body('const CAT_FAC =').replace(/^const CAT_FAC =\s*/, '') + ')');
const W = 800, H = 500, HUD_H = 44, TICK_HZ = 100;
// Every hull a mission names has to exist. A misspelt key spawns nothing,
// or a ship of the wrong size, and says nothing about it.
const HULL_KEYS = new Set(Object.keys(eval('(' + src.match(/const HULL_LEN = (\{[^}]*\})/)[1] + ')')));
// Which faction each block of missions is fought against. The boundaries
// are read out of CYCLES in the source instead of written down here: every
// new FS1 mission pushes the NTF cycle one wave further (v388: it began at
// 31 until Black Omega took mission 31), and a copied number goes stale.
const CYCLES_SRC = src.match(/const CYCLES = \[[\s\S]*?\n\];/)[0];
const cycFirst = (roster) => {
  const m = CYCLES_SRC.match(new RegExp('\\{first:\\s*(\\d+)[^{}]*roster:\\s*' + roster));
  return m ? +m[1] : Infinity;
};
const NTF_FIRST    = cycFirst('ROSTER_NTF,');
const SHIVAN_FIRST = cycFirst('ROSTER_NTF\\.concat');
const CYCLE_FAC = n => n < NTF_FIRST ? 'hol' : n < SHIVAN_FIRST ? 'ntf' : 'shivan';
// F175: the era flags of every hull (Silvio set them by hand).
const MOUNTS = (function(){ try { return JSON.parse(fs.readFileSync(require('path').join(__dirname, 'hlp_mounts_final.json'), 'utf8')); } catch(e){ return {}; } })();
const SCRIPT_WAVES = eval('(' + body('const SCRIPT_WAVES =').replace(/^const SCRIPT_WAVES =\s*/, '') + ')');

// Triggers without a unit as target, and effects whose argument is a unit.
// gerettet / verloren count protected ships, they name no unit.
// 'gemerkt' names a note the mission wrote to itself with 'merken', not a
// ship (F149, v372).
const TRIG_NO_ID  = new Set(['sek', 'zeit', 'feldFrei', 'erfuellt', 'gerettet', 'verloren', 'entkommen', 'aufgeflogen', 'gemerkt', 'spielerUeber']);
const EFFECT_UNIT = new Set(['einwarpen', 'seite', 'raus', 'heilen', 'kapern', 'freigeben', 'kulisse', 'ruf', 'opfer', 'aufdecken', 'absetzen']);

let errors = 0, missions = 0;
const groups = [];
for(const key of Object.keys(SCRIPT_WAVES).sort((a, b) => a - b)){
  const m = SCRIPT_WAVES[key], units = m.u || [], evs = m.ev || [];
  const tag = 'M' + String(key).padStart(3, '0');
  // An id stands for a GROUP, not for one ship: byId() returns every unit
  // carrying it, and a trigger may even name several with '+'. M78 gives its
  // three devices one id so that one scan trigger covers all three. So a
  // repeated id is the design, not a mistake - what is checked below is that
  // the group as a whole can do what an event asks of it.
  const ids = new Map();
  const bad = [];
  missions++;

  for(const u of units){
    if(!u.id) bad.push('unit without id (' + u.c + ')');
    // F266 (M12, GTD Myrmidon): a ship that comes later must jump in. noWarp is
    // for ships already there at the start; only one that comes out from
    // behind a hull or out of a hangar may do without the vortex.
    if(u.wait && u.noWarp && !u.behind && !u.from) bad.push(u.id + ' (' + (u.label||u.c) + ') comes later (wait) but noWarp: she pops up without a vortex');
    if(u.id){ if(!ids.has(u.id)) ids.set(u.id, []); ids.get(u.id).push(u); }
    // sd: a super destroyer by name (v169).
    if(!CAT_FAC[u.c] && !CAT_FIX[u.c] && u.c!=='sd')
      bad.push(u.id + ': unknown category "' + u.c + '" - would never spawn');
  }
  for(const u of units)
    if(u.mark && !MARKS.has(u.mark)) bad.push(u.id + ': unknown mark "' + u.mark + '"');
  for(const u of units)
    if(u.spr && !HULL_KEYS.has(u.spr)) bad.push(u.id + ': unknown hull "' + u.spr + '"');
  // F175 (Silvio, 4.12.2026: "Wofuer habe ich den Objekten vor MONATEN schon
  // Aera-Flags gegeben, wenn du sie einfach ueberall wo es nur geht
  // ignorierst?"): a hull named in a mission must carry the mission's era in
  // hlp_mounts_final.json. Proposed after F124 (v324) and never built.
  // Only the strands that carry an era of their own (fs1, str): the old
  // FS2 waves without one are placeholders that will be replaced, and seven
  // of them use FS1/STR hulls (Cerberus, Lucifer) - reported to Silvio,
  // not judged here.
  const era = m.era;
  if(era) for(const u of units){
    const md = u.spr && MOUNTS[u.spr];
    if(md && Array.isArray(md.eras) && md.eras.indexOf(era) < 0)
      bad.push(u.id + ': hull "' + u.spr + '" is ' + md.eras.join('/') + ' only, the mission is ' + era);
  }
  // F163: a jump node named by a unit or an event has to exist in the
  // mission's own nodes list - a misspelt id steers nobody and says nothing.
  const nodeIds = new Set((m.nodes || []).map(n => n.id));
  for(const u of units)
    if(u.toNode && !nodeIds.has(u.toNode))
      bad.push(u.id + ': toNode "' + u.toNode + '" is not a node of this mission');
  for(const e of evs){
    if(e.knoten && !nodeIds.has(e.knoten))
      bad.push('event ' + e.w + ': knoten "' + e.knoten + '" is not a node of this mission');
    // The effect's own argument is a2 (it becomes wa before a wave runs).
    const warg = (e.a2 !== undefined) ? e.a2 : (e.wa !== undefined ? e.wa : e.a);
    if(e.w === 'absprung' && !nodeIds.has(String(warg)))
      bad.push('absprung names "' + warg + '", which is not a node of this mission');
  }
  if(m.fac !== CYCLE_FAC(+key)) bad.push('faction ' + m.fac + ', but this wave belongs to the ' + CYCLE_FAC(+key) + ' cycle');
  for(const u of units){
    if(u.dockTo && !ids.has(u.dockTo)) bad.push(u.id + ': dockTo points at missing id ' + u.dockTo);
    if(u.at && u.at !== 'player' && !ids.has(u.at)) bad.push(u.id + ': at points at missing id ' + u.at);
  }

  // FS1 round 2 (M7): 'umbenennen' (a2 'K1+K2>R') hands out the ids R1, R2 ...
  // to as many ships as the list names; 'at' may name the player
  for(const e of evs) if(e.w === 'umbenennen' && e.a2){
    const pr = String(e.a2).split('>'), n = pr[0].split('+').length;
    for(let k = 1; k <= n; k++) if(!ids.has(pr[1] + k)) ids.set(pr[1] + k, []);
  }
  const warpedIn = new Set();
  let reinfOn = false, reinfOff = false;
  evs.forEach((e, i) => {
    const where = 'event ' + (i + 1) + ' (' + e.t + ' -> ' + e.w + ')';
    const arg = (e.a2 !== undefined) ? e.a2 : e.a;
    if(!TRIGGERS.has(e.t)) bad.push(where + ': unknown trigger "' + e.t + '"');
    if(!EFFECTS.has(e.w))  bad.push(where + ': unknown effect "' + e.w + '"');
    // A trigger may name several ids joined with '+'.
    if(TRIGGERS.has(e.t) && !TRIG_NO_ID.has(e.t))
      for(const id of String(e.a).split('+'))
        if(!ids.has(id)) bad.push(where + ': trigger points at missing id ' + id);
    if(e.t === 'angedockt' && ids.has(e.a) && !ids.get(e.a).some(u => u.dockTo))
      bad.push(where + ': ' + e.a + ' has no dockTo, it can never dock');
    if(EFFECT_UNIT.has(e.w) && !ids.has(arg))
      bad.push(where + ': effect points at missing id ' + arg);
    // F185: several ids with '+', each hunter takes the nearest of them
    if(e.w === 'jagd' && arg && arg.split('+').some(function(x){ return !ids.has(x); }))
      bad.push(where + ': hunt target is a missing id ' + arg);
    if(e.w === 'einwarpen'){
      warpedIn.add(arg);
      if(ids.has(arg) && !ids.get(arg).some(u => u.wait))
        bad.push(where + ': ' + arg + ' is not waiting - warping it in does nothing');
    }
    // v253: wenn, a second condition on the same event.
    if(e.wenn){
      // v323: one condition or a list of them
      for(const w of [].concat(e.wenn)){
      if(!TRIGGERS.has(w.t)) bad.push(where + ': unknown trigger in wenn "' + w.t + '"');
      else if(!TRIG_NO_ID.has(w.t))
        for(const id of String(w.a).split('+')) if(!ids.has(id)) bad.push(where + ': wenn points at missing id ' + id);
      }
    }
    // F108 (v309): solange, a condition that must not hold - checked like wenn.
    if(e.solange){
      for(const w of [].concat(e.solange)){
      if(!TRIGGERS.has(w.t)) bad.push(where + ': unknown trigger in solange "' + w.t + '"');
      else if(!TRIG_NO_ID.has(w.t))
        for(const id of String(w.a).split('+')) if(!ids.has(id)) bad.push(where + ': solange points at missing id ' + id);
      }
    }
    // v253: ships told to run, several with '+'.
    if(e.w === 'fliehen')
      for(const id of String(arg).split('+')) if(!ids.has(id)) bad.push(where + ': fliehen points at missing id ' + id);
    // v253: a mission mark names a ship and a word ('id:protect').
    if(e.w === 'markieren'){
      const mk = String(arg).split(':');
      if(!ids.has(mk[0])) bad.push(where + ': mark points at missing id ' + mk[0]);
      if(mk.length !== 2 || (mk[1] && !MARKS.has(mk[1]))) bad.push(where + ': mark "' + arg + '" is not id:disable|destroy|protect');
    }
    if(e.w === 'nachschub'){ if(arg === 'aus') reinfOff = true; else reinfOn = true; }
    if(e.w === 'ende' || e.w === 'abzug') reinfOff = true;
  });
  for(const u of units)
    if(u.wait && !warpedIn.has(u.id)) bad.push(u.id + ': waits, but no event ever warps it in');
  if(reinfOn && !reinfOff) bad.push('reinforcements switched on, never switched off');
  if(m.hunt && m.hunt.split('+').some(function(x){ return !ids.has(x); })) bad.push('hunt points at missing id ' + m.hunt);

  const grouped = [...ids].filter(([, g]) => g.length > 1).map(([id, g]) => id + ' x' + g.length);
  if(grouped.length) groups.push(tag + ': ' + grouped.join(', '));

  if(bad.length){ errors += bad.length; console.log(tag + ' ' + (m.name || '')); bad.forEach(b => console.log('   ' + b)); }
}
console.log('\n' + missions + ' missions checked, ' + errors + ' problems');
if(groups.length) console.log('ids standing for a group: ' + groups.join(' | '));
console.log('known triggers: ' + [...TRIGGERS].join(' '));
console.log('known effects:  ' + [...EFFECTS].join(' '));
process.exit(errors ? 1 : 0);
