// Reads an original FreeSpace mission file (.fs2) into plain data for the
// comparison tool (tools/abgleich.js): ships, wings, events, goals, with every
// formula parsed into a tree [operator, arg, ...] (strings stay strings).
//   const m = require('./fs2lesen.js').read('fs1/sm1-05a.fs2');
const fs = require('fs');

function section(text, name){
  const i = text.search(new RegExp('^#' + name + '\\b', 'm'));
  if(i < 0) return '';
  const rest = text.slice(i + 1);
  const j = rest.search(/^#/m);
  return j < 0 ? rest : rest.slice(0, j);
}

// One s-expression from position i; returns [tree, next index].
function sexp(s, i){
  const out = [];
  while(i < s.length && /\s/.test(s[i])) i++;
  if(s[i] !== '(') throw new Error('sexp: ( expected at ' + i);
  i++;
  for(;;){
    while(i < s.length && /\s/.test(s[i])) i++;
    if(i >= s.length) return [out, i];
    const c = s[i];
    if(c === ')') return [out, i + 1];
    if(c === '('){ const [t, n] = sexp(s, i); out.push(t); i = n; continue; }
    if(c === '"'){ const e = s.indexOf('"', i + 1); out.push({s: s.slice(i + 1, e)}); i = e + 1; continue; }
    let e = i; while(e < s.length && !/[\s()]/.test(s[e])) e++;
    out.push(s.slice(i, e)); i = e;
  }
}
// The formula after a key such as '$Arrival Cue:' in a block.
function formula(block, key){
  const k = block.indexOf(key);
  if(k < 0) return null;
  const p = block.indexOf('(', k);
  if(p < 0) return null;
  return sexp(block, p)[0];
}
function field(block, key){
  const m = block.match(new RegExp('^\\' + key + '[ \\t]*(.*)$', 'm'));
  return m ? m[1].replace(/;!.*$/, '').trim() : null;
}
function flags(block){
  const m = block.match(/^\+Flags:\s*\((.*?)\)/ms);
  return m ? (m[1].match(/"([^"]+)"/g) || []).map(x => x.slice(1, -1)) : [];
}
// A goal list '( goals ( ai-chase "Orff" 89 ) ... )' as [{verb, args}].
function goals(block){
  const f = formula(block, '$AI Goals:');
  if(!f || f[0] !== 'goals') return [];
  return f.slice(1).map(g => ({verb: g[0], args: g.slice(1, -1).map(str), pri: Number(g[g.length - 1])}));
}
function str(x){ return x && typeof x === 'object' && !Array.isArray(x) ? x.s : x; }

function read(path){
  const text = fs.readFileSync(path, 'latin1').replace(/\r\n?/g, '\n');
  const blocks = (sec) => sec.split(/\n(?=\$Name:)/).filter(b => b.startsWith('$Name:'));
  const ships = {}, wings = {}, order = [];
  for(const b of blocks(section(text, 'Objects'))){
    const name = field(b, '$Name:');
    ships[name] = {name, cls: field(b, '$Class:'), team: field(b, '$Team:'),
      arrival: formula(b, '$Arrival Cue:'), delay: Number(field(b, '+Arrival delay:') || 0),
      arrLoc: field(b, '$Arrival Location:'), anchor: field(b, '$Arrival Anchor:'),
      departure: formula(b, '$Departure Cue:'), depLoc: field(b, '$Departure Location:'),
      goals: goals(b), flags: flags(b), hull: Number(field(b, '+Initial Hull:') || 100),
      kami: Number(field(b, '+Kamikaze Damage:') || 0), wing: null};
    order.push(name);
  }
  for(const b of blocks(section(text, 'Wings'))){
    const name = field(b, '$Name:');
    const sm = b.match(/\$Ships:\s*\((.*?)\)/s);
    const list = sm ? (sm[1].match(/"([^"]+)"/g) || []).map(x => x.slice(1, -1)) : [];
    wings[name] = {name, ships: list, waves: Number(field(b, '$Waves:') || 1),
      arrival: formula(b, '$Arrival Cue:'), delay: Number(field(b, '+Arrival delay:') || 0),
      arrLoc: field(b, '$Arrival Location:'), anchor: field(b, '$Arrival Anchor:'),
      departure: formula(b, '$Departure Cue:'), goals: goals(b), flags: flags(b)};
    for(const s of list) if(ships[s]) ships[s].wing = name;
  }
  const events = [];
  for(const b of section(text, 'Events').split(/\n(?=\$Formula:)/).filter(x => x.startsWith('$Formula:'))){
    const nm = (b.match(/^\+Name:\s*(.*)$/m) || [])[1];
    events.push({name: nm ? nm.trim() : '(event ' + events.length + ')', formula: formula(b, '$Formula:'),
      repeat: Number((b.match(/^\+Repeat Count:\s*(\S+)/m) || [])[1] || 1)});
  }
  const goalsL = [];
  for(const b of section(text, 'Goals').split(/\n(?=\$Type:)/).filter(x => x.startsWith('$Type:'))){
    goalsL.push({type: field(b, '$Type:'), name: (field(b, '+Name:') || ''), text: (b.match(/XSTR\("([^"]*)"/) || [])[1] || '',
      formula: formula(b, '$Formula:'), invalid: /^\+Invalid/m.test(b)});
  }
  return {ships, wings, events, goals: goalsL, order};
}

module.exports = {read, str};
if(require.main === module){
  const m = read(process.argv[2]);
  const S = t => Array.isArray(t) ? '(' + t.map(S).join(' ') + ')' : (typeof t === 'object' ? JSON.stringify(t.s) : t);
  for(const w of Object.values(m.wings)) console.log('WING', w.name, w.ships.length + 'x' + w.waves, 'arr', S(w.arrival), '+' + w.delay, 'goals', w.goals.map(g => g.verb + ' ' + g.args.join(',')).join('; '));
  for(const s of Object.values(m.ships)) if(!s.wing) console.log('SHIP', s.name, s.cls, s.team, 'arr', S(s.arrival), '+' + s.delay, 'dep', S(s.departure), 'goals', s.goals.map(g => g.verb + ' ' + g.args.join(',')).join('; '));
  console.log('TEAMS', [...new Set(Object.values(m.ships).map(s => s.team))].join(','));
  for(const g of m.goals) console.log('GOAL', g.type, g.name, g.invalid ? 'INVALID' : '', S(g.formula));
  for(const e of m.events) console.log('EVENT', e.name, S(e.formula).slice(0, 200));
}
