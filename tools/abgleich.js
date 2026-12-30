// Abgleich und Nachbau-Pruefung einer neu gebauten Mission (Silvio 16.12.2026:
// "Werkzeug muss gruendlich sein, Abweichungen wird es immer geben").
//
//   node tools/abgleich.js <logic.html> <mission> [nur=abgleich|pruefung] [sek=300]
//
// Teil 1, ABGLEICH: legt die Mission neben ihre Originaldatei (.fs2) und meldet
// jede Abweichung bei Befehlen (AI Goals, add-goal), Ankunfts- und Abflugketten,
// Zielen (#Goals), Fraktionen/Fraktionskampf und Eigenschaften (no-shields,
// Anfangshuelle). Jede Meldung traegt einen Schluessel in eckigen Klammern.
// Eine bewusste Abweichung wird einmal in der Mission markiert und danach nicht
// mehr gemeldet:
//   abgleich:{namen:{W1:'Alpha 2', SC2:'Scorpio#2'},     // Zuordnung, wo die
//                                                        // Automatik nicht reicht
//             gewollt:{'ankunft:PI:-Zeit':'Grund', 'befehl:V:*':'Grund'}}
// Ein Schluessel mit * am Ende deckt alle Meldungen ab, die so beginnen.
// Namen: Schiff ('Alpha 2'), Staffel ('Aries'), Welle ('Scorpio#2'), mehrere mit
// '+', der Spieler 'player', '-' = gehoert zu keinem Original-Schiff.
//
// Teil 2, NACHBAU-PRUEFUNG (ohne Silvio, im Spiel ohne Grafik): zwei Laeufe,
// ein Spieler, der die Auftraege abarbeitet (Jaeger abschiessen, scannen,
// ueberfliegen, zerstoeren, lahmlegen), und ein untaetiger Spieler. Geprueft:
//   - jeder Knopf ist in mindestens einem Lauf gruen geworden
//   - jedes befehl-Ereignis erreicht seine Schiffe und die tragen danach den Befehl
//   - jedes Schiff mit Jagdbefehl zielt auf sein Befehlsziel
//   - Schutz-Jaeger bleiben bei ihrem Schutzschiff
//   - eigene Jaeger zielen nicht auf lahmgelegte oder zu kapernde Schiffe
//   - die Ereigniskopie des Spiels (buildScripted) uebernimmt jedes Feld
//   - die Mission endet in beiden Laeufen
const fs = require('fs'), path = require('path'), os = require('os');
const fs2 = require('./fs2lesen.js');
const ROOT = path.join(__dirname, '..');
const [logic, mission, ...rest] = process.argv.slice(2);
const OPT = Object.fromEntries(rest.map(a => a.split('=')));
const MAXS = Number(OPT.sek || 300);
// Four fixed players (Silvio 18.12.2026: "die Auslieferung muss auf festem Grund
// stehen"). Every mission has to end with each of them within MAXS seconds.
//   auftrag   strong: a fighter down every 3 s, does every button
//   schwach   weak: a fighter down every 8 s, does every button
//   kaempfer  fights like the strong one (also destroys and disables) but never
//             scans or flies over - M7 hung exactly so
//   untaetig  does nothing
//   zerstoerer  (F227, Silvio 22.12.2026: "ein Test, der sowas vorher aufzeigt") fights
//             like the strong one but shoots every scan target to pieces before
//             anyone can scan it; only played for missions with a scan order.
//             The mission must still end or really go on - never hang.
//   verlust   (Silvio 22.12.2026, the same request) plays like the strong one, but
//             loses one key ship of ours two seconds after it is there: one run
//             for every ship of ours that is no fighter, bomber or sentry gun
//             and can be shot down. The mission must end without it as well.
const SPIELER = (OPT.spieler ? OPT.spieler.split(',') : ['auftrag', 'schwach', 'kaempfer', 'untaetig', 'zerstoerer', 'verlust']);

// ── Original file of a mission ────────────────────────────────────────────
function origFile(def){
  if(def.abgleich && def.abgleich.ohne) return null;   // a mission with no original file (M8 Shieldbreaker)
  if(def.abgleich && def.abgleich.datei) return path.join(ROOT, def.abgleich.datei);
  const arcs = {fs1: ['fs1', 'freespace.fc2'], str: ['str', 'SilentThreatReborn.fc2'], fs2: ['fs2', 'FreeSpace2.fc2']};
  const a = arcs[def.era]; if(!a || !def.orig) return null;
  const fc = fs.readFileSync(path.join(ROOT, a[0], a[1]), 'latin1');
  const order = [...fc.matchAll(/\$Mission:\s*(\S+)/g)].map(m => m[1]);
  const have = Object.fromEntries(fs.readdirSync(path.join(ROOT, a[0])).map(f => [f.toLowerCase(), f]));
  const n = order.filter(x => have[x.toLowerCase()])[def.orig - 1];
  return n ? path.join(ROOT, a[0], have[n.toLowerCase()]) : null;
}

// ── Static part: mapping and comparison ───────────────────────────────────
function abgleich(def, O){
  const out = [], info = [];
  const AB = def.abgleich || {}, NAMEN = AB.namen || {}, GEW = AB.gewollt || {};
  const used = new Set();
  const gewollt = k => { for(const g of Object.keys(GEW)){ if(g === k || (g.endsWith('*') && k.startsWith(g.slice(0, -1)))){ used.add(g); return true; } } return false; };
  const melde = (k, txt) => { if(!gewollt(k)) out.push('[' + k + '] ' + txt); };
  const S = fs2.str;
  const ships = O.ships, wings = O.wings;
  const playerShip = Object.values(ships).find(s => s.flags.includes('player-start'));
  const PL = playerShip ? playerShip.name : 'Alpha 1';
  // the FS3 ids in the order of the mission, with their units
  const ids = [], U = {};
  for(const u of def.u || []){ if(!u.id) continue; if(!U[u.id]){ U[u.id] = []; ids.push(u.id); } U[u.id].push(u); }
  const count = id => U[id].reduce((s, u) => s + (u.n || 1), 0);
  // expand an original name ('Aries', 'Aries 3', 'Scorpio#2', 'player')
  const expand = nm => {
    const r = [];
    for(const p of String(nm).split('+')){
      const q = p.trim(); if(!q || q === '-') continue;
      if(q === 'player'){ r.push(PL); continue; }
      const w = q.split('#')[0];
      if(wings[w]) r.push(...wings[w].ships); else if(ships[q]) r.push(q); else r.push('?' + q);
    }
    return r;
  };
  const letters = s => s.toUpperCase().replace(/[^A-Z]/g, '');
  const subseq = (a, b) => { if(!a || a[0] !== b[0]) return false; let i = 0; for(const c of b){ if(c === a[i]) i++; if(i === a.length) return true; } return false; };
  const MAP = {}, how = {};
  for(const id of ids){
    if(NAMEN[id] !== undefined){ MAP[id] = expand(NAMEN[id]); how[id] = 'namen'; continue; }
    const lab = (U[id].find(u => u.label) || {}).label;
    if(lab){
      const l2 = lab.split(' ').slice(1).join(' ');
      if(ships[lab]){ MAP[id] = [lab]; how[id] = 'label'; continue; }
      if(l2 && ships[l2]){ MAP[id] = [l2]; how[id] = 'label'; continue; }
      const byCls = Object.values(ships).filter(s => s.cls === lab || s.cls === l2);
      if(byCls.length === 1){ MAP[id] = [byCls[0].name]; how[id] = 'klasse'; continue; }
    }
    const L = letters(id.replace(/\d+$/, '')), D = (id.match(/(\d+)$/) || [])[1];
    const bases = new Set([...Object.keys(wings), ...Object.values(ships).filter(s => !s.wing).map(s => s.name.replace(/\s+\d+$/, ''))]);
    let cand = [...bases].filter(b => subseq(L, letters(b)));
    if(cand.length > 1){ const pre = cand.filter(b => letters(b).startsWith(L)); if(pre.length) cand = pre; }
    if(cand.length === 1){
      const b = cand[0];
      if(wings[b]){
        if(D && count(id) === 1 && ships[b + ' ' + D]) MAP[id] = [b + ' ' + D];
        else MAP[id] = wings[b].ships.slice();
      } else MAP[id] = D && ships[b + ' ' + D] ? [b + ' ' + D] : Object.values(ships).filter(s => !s.wing && s.name.replace(/\s+\d+$/, '') === b).map(s => s.name);
      how[id] = 'kuerzel'; continue;
    }
    MAP[id] = null; how[id] = cand.length ? 'mehrdeutig: ' + cand.join('/') : 'kein Treffer';
  }
  // a ship covered by an id that names it directly wins over a whole wing
  const shipIds = {};
  for(const id of ids) for(const s of MAP[id] || []) (shipIds[s] = shipIds[s] || []).push(id);
  for(const s of Object.keys(shipIds)){
    const direct = shipIds[s].filter(id => (MAP[id] || []).length === 1);
    if(direct.length) shipIds[s] = direct;
  }
  const idsOfName = nm => {
    if(nm === PL) return ['player'];
    if(wings[nm]){
      const r = new Set(); let miss = false;
      for(const s of wings[nm].ships){ if(s === PL){ r.add('player'); continue; } if(shipIds[s]) shipIds[s].forEach(x => r.add(x)); else miss = true; }
      if(!r.size) return ['?' + nm];
      return [...r];
    }
    if(ships[nm]) return shipIds[nm] ? shipIds[nm].slice() : ['?' + (ships[nm].wing || nm)];
    return [];
  };
  info.push('Originaldatei: ' + path.relative(ROOT, O.path));
  info.push('Zuordnung: ' + ids.map(id => id + '=' + (MAP[id] ? summar(MAP[id], wings) : '?') + (how[id] === 'namen' ? '' : ' (' + how[id] + ')')).join(', '));
  for(const id of ids) if(!MAP[id]) melde('zuordnung:' + id, id + ' ist keinem Original-Schiff zugeordnet (' + how[id] + '). In abgleich.namen eintragen.');

  // references of a formula: names (as FS3 ids), time, events, difficulty
  const evByName = Object.fromEntries(O.events.map(e => [e.name, e]));
  const refs = (f, seen = new Set()) => {
    const r = {ids: new Set(), zeit: false, schwer: false, ereignis: []};
    const walk = t => {
      if(!Array.isArray(t)) return;
      const op = t[0];
      if(op === 'has-time-elapsed' || op === 'mission-time') r.zeit = true;
      if(op === 'skill-level-at-least') r.schwer = true;
      if(/^is-event-(true|false)/.test(op) || op === 'is-event-incomplete'){
        const en = S(t[1]); r.ereignis.push(en);
        const ev = evByName[en];
        if(ev && !seen.has(en) && Array.isArray(ev.formula)){ seen.add(en); const c = refs(ev.formula[0] === 'when' ? ev.formula[1] : ev.formula, seen); c.ids.forEach(x => r.ids.add(x)); r.zeit = r.zeit || c.zeit; r.schwer = r.schwer || c.schwer; }
        return;
      }
      for(const a of t.slice(1)){
        if(Array.isArray(a)) walk(a);
        else { const s = S(a); if(typeof a === 'object' && (ships[s] || wings[s])) idsOfName(s).forEach(x => r.ids.add(x)); }
      }
    };
    walk(f);
    return r;
  };
  const isFalse = f => Array.isArray(f) && f.length === 1 && f[0] === 'false';
  const isTrue = f => Array.isArray(f) && f.length === 1 && f[0] === 'true';
  // FS3 side: trigger references of an event (a, wenn, solange)
  const evRefs = ev => {
    const r = {ids: new Set(), zeit: false};
    const one = c => { if(!c) return; if(Array.isArray(c)) return c.forEach(one);
      if(c.t === 'sek') r.zeit = true; else if(/^spieler/.test(c.t || '')) r.ids.add('player'); else if(c.a !== undefined && typeof c.a === 'string') c.a.split('+').forEach(x => x && r.ids.add(x)); else if(typeof c.a === 'number') r.zeit = true; };
    one({t: ev.t, a: ev.a}); one(ev.wenn); one(ev.solange);
    return r;
  };
  const EVS = def.ev || [];
  const hitsId = (ev, id) => String(ev.wa !== undefined ? ev.wa : (ev.a2 !== undefined ? ev.a2 : ev.a)).split('+').includes(id);
  const cmpSets = (key, what, o, f, selfIds) => {
    const oi = [...o.ids].filter(x => !selfIds.includes(x)), fi = [...f.ids].filter(x => !selfIds.includes(x));
    for(const x of oi) if(!fi.includes(x)) melde(key + ':-' + x, what + ': im Original haengt es an ' + x + ', bei uns nicht');
    for(const x of fi) if(!oi.includes(x)) melde(key + ':+' + x, what + ': bei uns haengt es an ' + x + ', im Original nicht');
    if(o.zeit && !f.zeit) melde(key + ':-Zeit', what + ': im Original auch nach Zeit, bei uns nicht');
    if(f.zeit && !o.zeit) melde(key + ':+Zeit', what + ': bei uns nach Zeit, im Original nicht');
  };
  // holder of the arrival: the wing (waves share it) or the lone ship
  const holder = id => {
    const m = MAP[id]; if(!m || !m.length) return null;
    const nm = String(NAMEN[id] || '');
    const wv = Number((nm.match(/#(\d+)/) || [])[1] || 1);
    const w = ships[m[0]] && ships[m[0]].wing;
    if(w && m.every(s => ships[s] && ships[s].wing === w)) return {name: w, o: wings[w], wave: wv};
    if(m.length === 1 && ships[m[0]]) return {name: m[0], o: ships[m[0]], wave: 1};
    return null;
  };

  const sameHolder = id => { const h = holder(id); return h ? ids.filter(x => { const g = holder(x); return g && g.name === h.name; }) : [id]; };
  // ── 1. Arrival chains ──
  const doneHold = new Set();
  for(const id of ids){
    const h = holder(id); if(!h || h.name === PL || (wings[h.name] && wings[h.name].ships.includes(PL))) continue;
    const k = 'ankunft:' + id, what = 'Ankunft ' + id + ' (' + h.name + (h.wave > 1 ? ' Welle ' + h.wave : '') + ')';
    const fStart = U[id].some(u => !u.wait);
    const fEv = EVS.filter(e => e.w === 'einwarpen' && hitsId(e, id));
    if(h.wave > (h.o.waves || 1)) melde(k + ':welle', what + ': das Original hat nur ' + (h.o.waves || 1) + ' Welle(n)');
    if(h.wave > 1){ if(fStart) melde(k + ':start', what + ': Welle ' + h.wave + ' steht bei uns von Beginn an'); continue; }
    const oStart = isTrue(h.o.arrival) && (h.o.delay || 0) <= 5;
    const oNever = isFalse(h.o.arrival);
    if(oNever && !fStart && !fEv.length) continue;
    if(oNever) { melde(k + ':nie', what + ': kommt im Original nie (Ankunft false), bei uns ' + (fStart ? 'von Beginn an' : 'per Ereignis')); continue; }
    if(oStart && !fStart) melde(k + ':start', what + ': im Original von Beginn an da, bei uns wartet es');
    if(!oStart && fStart) melde(k + ':start', what + ': im Original kommt es spaeter, bei uns von Beginn an da');
    if(!fStart && !fEv.length) melde(k + ':fehlt', what + ': wartet, aber kein einwarpen-Ereignis holt es');
    if(!oStart && !fStart){
      const o = refs(h.o.arrival); if(h.o.delay) o.zeit = o.zeit || false;
      const f = {ids: new Set(), zeit: false};
      for(const e of fEv){ const r = evRefs(e); r.ids.forEach(x => f.ids.add(x)); if(r.zeit) f.zeit = true; }
      if(o.schwer) info.push(what + ': im Original haengt die Ankunft an der Schwierigkeitsstufe');
      cmpSets(k, what, o, f, sameHolder(id));
    }
    if(h.o.anchor && !doneHold.has(h.name)) info.push(what + ': Original kommt bei ' + h.o.anchor + ' an (Abstand ' + (h.o.arrLoc || '') + ')');
    doneHold.add(h.name);
  }
  // originals that arrive and have no FS3 id at all
  const covered = new Set(Object.values(MAP).flat().filter(Boolean));
  const seenW = new Set();
  for(const s of Object.values(ships)){
    if(covered.has(s.name) || s.name === PL || /NavBuoy|Nav Buoy/i.test(s.cls)) continue;
    const ent = s.wing || s.name; if(seenW.has(ent)) continue; seenW.add(ent);
    const arr = s.wing ? wings[s.wing].arrival : s.arrival;
    if(isFalse(arr)) continue;
    if(s.wing && wings[s.wing].ships.some(x => covered.has(x))) { melde('fehlt:' + s.name, s.name + ' (' + s.cls + ', ' + s.team + ') hat bei uns kein Gegenstueck'); seenW.delete(ent); continue; }
    melde('fehlt:' + ent, ent + ' (' + s.cls + ', ' + s.team + (s.wing ? ', ' + wings[s.wing].ships.length + ' Schiffe' : '') + ') hat bei uns kein Gegenstueck');
  }

  // ── 2. Departures ──
  for(const id of ids){
    const h = holder(id); if(!h || h.wave > 1) continue;
    const k = 'abflug:' + id, what = 'Abflug ' + id + ' (' + h.name + ')';
    const oDep = !isFalse(h.o.departure) && h.o.departure;
    const fRaus = EVS.filter(e => e.w === 'raus' && hitsId(e, id));
    const befs = U[id].map(u => u.bef).concat(EVS.filter(e => e.w === 'befehl' && hitsId(e, id)).map(e => e.bef)).filter(Boolean);
    const fDep = fRaus.length || befs.some(b => b.t === 'depart' || (b.t === 'wp' && b.dep != null)) || U[id].some(u => u.jumpIfEmpty || u.escape || u.dockHold || u.cross || u.toNode || u.land);
    const oWarp = O.events.some(e => JSON.stringify(e.formula).includes('"ai-warp-out"') && JSON.stringify(e.formula).includes(JSON.stringify({s: h.name})));
    if(oDep && !fDep) melde(k + ':fehlt', what + ': im Original fliegt es ab (' + sx(h.o.departure) + '), bei uns nicht');
    if(!oDep && !oWarp && fRaus.length) melde(k + ':extra', what + ': bei uns springt es per raus ab, im Original nicht (Abflug false)');
    if(oDep && fRaus.length){ const o = refs(h.o.departure), f = {ids: new Set(), zeit: false}; for(const e of fRaus){ const r = evRefs(e); r.ids.forEach(x => f.ids.add(x)); if(r.zeit) f.zeit = true; } cmpSets(k, what, o, f, sameHolder(id)); }
  }

  // ── 3. Orders ──
  const VERB = {'ai-chase': 'chase', 'ai-chase-wing': 'chase', 'ai-chase-any': 'chase*', 'ai-guard': 'guard', 'ai-guard-wing': 'guard',
    'ai-waypoints': 'wp', 'ai-waypoints-once': 'wp', 'ai-dock': 'dock', 'ai-undock': 'undock', 'ai-disable-ship': 'disable', 'ai-disarm-ship': 'disarm',
    'ai-destroy-subsystem': 'chase', 'ai-ignore': 'ignore', 'ai-play-dead': 'playdead', 'ai-stay-still': 'stay', 'ai-warp-out': 'depart', 'ai-warp': 'depart',
    'ai-evade-ship': 'evade', 'ai-keep-safe-distance': 'evade', 'ai-stay-near-ship': 'guard', 'ai-fly-to-ship': 'wp'};
  const oOrders = {};   // id -> [{verb, z:Set, when:refs|null, src}]
  const addO = (nm, g, when, src) => {
    const v = VERB[g.verb] || g.verb; const z = new Set();
    if(['chase', 'guard', 'dock', 'disable', 'disarm', 'evade', 'ignore'].includes(v) && g.args[0]) idsOfName(g.args[0]).forEach(x => z.add(x));
    for(const id of idsOfName(nm)) if(id !== 'player' && !id.startsWith('?')){
      const L = oOrders[id] = oOrders[id] || [];
      // F246: every ship of a wing names the same order; counted once, or the
      // copies stay without a partner and bury the order that is really missing
      if(!when && L.some(o => !o.when && o.verb === v && o.z.size === z.size && [...z].every(x => o.z.has(x)))) continue;
      L.push({verb: v, z, when, src});
    }
  };
  for(const w of Object.values(wings)) for(const g of w.goals) addO(w.name, g, null, 'Staffel');
  for(const s of Object.values(ships)) for(const g of s.goals) addO(s.name, g, null, 'Schiff');
  const clears = {};
  for(const e of O.events){
    const f = e.formula; if(!Array.isArray(f) || f[0] !== 'when') continue;
    const when = refs(f[1]);
    for(const act of f.slice(2)){
      if(!Array.isArray(act)) continue;
      if(act[0] === 'add-goal' && Array.isArray(act[2])) addO(S(act[1]), {verb: act[2][0], args: act[2].slice(1, -1).map(S)}, when, 'Ereignis "' + e.name + '"');
      if(act[0] === 'clear-goals') for(const a of act.slice(1)) for(const id of idsOfName(S(a))) (clears[id] = clears[id] || []).push(e.name);
    }
  }
  const fOrders = {};
  const fz = z => new Set(String(z || '').split('+').filter(Boolean));
  const addF = (id, b, ev) => { if(!b) return; (fOrders[id] = fOrders[id] || []).push({verb: b.t === 'stay' ? 'stay' : b.t, z: fz(b.z), when: ev ? evRefs(ev) : null, b}); };
  for(const id of ids){ const seen = new Set(); for(const u of U[id]){ const j = JSON.stringify(u.bef || null); if(!seen.has(j)){ seen.add(j); addF(id, u.bef, null); } if(u.dockTo) addF(id, {t: 'dock', z: u.dockTo}, null); } }
  for(const e of EVS) if(e.w === 'befehl' && e.wa) for(const id of String(e.wa).split('+')) addF(id, e.bef, e);
  const compat = (ov, fv, f) => {
    if(ov === fv) return true;
    if(ov === 'chase' && fv === 'ram') return true;         // a kamikaze capital ship (Mauler, M17)
    if(ov === 'chase*') return fv === 'chase' || fv === 'none' || fv === 'guard';
    if(ov === 'playdead') return fv === 'stay';
    if(ov === 'depart') return fv === 'depart';
    if(ov === 'wp') return fv === 'depart' && !!f.b.node;   // a path to the node
    if(ov === 'ignore') return fv === 'none';
    return false;
  };
  const MISSING_IN_GAME = {disable: 'lahmlegen', disarm: 'entwaffnen', ignore: 'ignorieren', evade: 'ausweichen', undock: 'abdocken'};
  const wtxt = w => !w ? 'von Beginn' : ([...w.ids].join('+') || '') + (w.zeit ? (w.ids.size ? '+' : '') + 'Zeit' : '');
  for(const id of ids){
    const oL = oOrders[id] || [], fL = (fOrders[id] || []).filter(x => x.verb !== 'none' || oL.length);
    const usedF = new Set(), pairOf = new Map(), pairs = [];
    oL.forEach((o, oi) => fL.forEach((f, i) => { if(!compat(o.verb, f.verb, f)) return; let s = 1 + (o.verb === f.verb ? 1 : 0); for(const z of o.z) if(f.z.has(z)) s++; if(!!o.when === !!f.when) s += 2;
      if(o.when && f.when) for(const z of o.when.ids) if(f.when.ids.has(z)) s += 0.5; pairs.push([s, oi, i]); }));
    pairs.sort((a, b) => b[0] - a[0]);
    for(const [, oi, i] of pairs) if(!pairOf.has(oi) && !usedF.has(i)){ pairOf.set(oi, i); usedF.add(i); }
    oL.forEach((o, oi) => {
      const best = pairOf.has(oi) ? pairOf.get(oi) : -1;
      const tag = o.verb + (o.z.size ? '>' + [...o.z].join('+') : '');
      if(best < 0){
        if(MISSING_IN_GAME[o.verb] && !fL.length) melde('befehl:' + id + ':' + tag, id + ': Original-Befehl ' + o.verb + ' ' + [...o.z].join('+') + ' (' + o.src + ', Ausloeser ' + wtxt(o.when) + ') fehlt; ' + MISSING_IN_GAME[o.verb] + ' gibt es im Spiel nicht');
        else melde('befehl:' + id + ':' + tag, id + ': Original-Befehl ' + o.verb + ' ' + [...o.z].join('+') + ' (' + o.src + ', Ausloeser ' + wtxt(o.when) + ') hat bei uns kein Gegenstueck');
        return;
      }
      const f = fL[best];
      if(o.verb !== 'chase*' && o.z.size){
        for(const z of o.z) if(!f.z.has(z)) melde('befehl:' + id + ':' + tag + ':-' + z, id + ': ' + o.verb + ' im Original auch auf ' + z + ', bei uns nicht (' + [...f.z].join('+') + ')');
        for(const z of f.z) if(!o.z.has(z)) melde('befehl:' + id + ':' + tag + ':+' + z, id + ': ' + o.verb + ' bei uns auch auf ' + z + ', im Original nicht (' + [...o.z].join('+') + ')');
      }
      if(!!o.when !== !!f.when) melde('befehl:' + id + ':' + tag + ':wann', id + ': ' + o.verb + ' im Original ' + (o.when ? 'per Ereignis (' + wtxt(o.when) + ')' : 'von Beginn') + ', bei uns ' + (f.when ? 'per Ereignis (' + wtxt(f.when) + ')' : 'von Beginn'));
      else if(o.when && f.when){ cmpSets('befehl:' + id + ':' + tag + ':wann', id + ' Befehl ' + o.verb + ' Ausloeser', o.when, f.when, sameHolder(id)); }
    });
    fL.forEach((f, i) => {
      if(usedF.has(i) || f.verb === 'none' || f.verb === 'stay' && !oL.length) return;
      if(f.verb === 'dock' || f.verb === 'depart' || (f.verb === 'wp' && oL.some(o => o.verb === 'wp'))) return;
      melde('befehl:' + id + ':+' + f.verb + (f.z.size ? '>' + [...f.z].join('+') : ''), id + ': bei uns Befehl ' + f.verb + ' ' + [...f.z].join('+') + ' (' + wtxt(f.when) + '), im Original nicht');
    });
  }

  // ── 4. Goals and buttons ──
  const btn = [];
  if(def.ziel) btn.push({art: 'Haupt', zu: fz(def.zielZu), txt: def.zielKurz || def.ziel, lang: def.ziel, col: null});
  for(const e of EVS){
    const art = e.w === 'ziel' ? 'Haupt' : e.w === 'nebenziel' ? 'Neben' : e.w === 'bonus' ? 'Bonus' : null;
    if(art) btn.push({art, zu: fz(e.zu), txt: e.kurz || e.a2, lang: e.a2, col: e.col || null});
  }
  const usedB = new Set(), ART = {Primary: 'Haupt', Secondary: 'Neben', Bonus: 'Bonus'};
  const direct = f => { const r = {ids: new Set()}; const w = t => { if(!Array.isArray(t)) return; for(const a of t.slice(1)){ if(Array.isArray(a)) w(a); else if(typeof a === 'object' && (ships[S(a)] || wings[S(a)])) idsOfName(S(a)).forEach(x => r.ids.add(x)); } }; w(f); return r; };
  const words = t => new Set(String(t || '').toLowerCase().split(/[^a-z]+/).filter(x => x.length > 3));
  // what a goal is about: the ships of its main clause (scan, disable, dock,
  // protect = not destroyed / departed, destroy); the rest are conditions
  const goalObj = f => {
    const by = {scan: new Set(), disable: new Set(), dock: new Set(), protect: new Set(), destroy: new Set()};
    const add = (k, t) => { for(const a of t.slice(1)) if(!Array.isArray(a) && typeof a === 'object' && (ships[S(a)] || wings[S(a)])) idsOfName(S(a)).forEach(x => by[k].add(x)); };
    const w = (t, neg) => { if(!Array.isArray(t)) return; const op = t[0];
      if(op === 'not'){ t.slice(1).forEach(a => w(a, !neg)); return; }
      if(op === 'is-cargo-known') add('scan', t);
      else if(/^is-disabled|^is-disarmed/.test(op)) add('disable', t);
      else if(/^has-docked/.test(op) && !neg) add('dock', t);
      else if(/^is-destroyed|^destroyed-or-departed|percent-ships-destroyed/.test(op)) add(neg ? 'protect' : 'destroy', t);
      else if(/^has-departed/.test(op) && !neg) add('protect', t);
      else t.slice(1).forEach(a => w(a, neg)); };
    w(f, false);
    for(const k of ['scan', 'disable', 'dock', 'protect', 'destroy']) if(by[k].size) return {verb: k, ids: by[k]};
    return null;
  };
  for(const g of O.goals){
    const go = goalObj(g.formula);
    let r = go ? {ids: go.ids} : refs(g.formula);
    const verb = go ? go.verb : 'Ereignis';
    let best = -1, bs = 0;
    const gw0 = words(g.name + ' ' + g.text);
    btn.forEach((b, i) => { let s = 0; for(const x of r.ids) if(b.zu.has(x)) s++; if(!s) return; s = 2*s/new Set([...r.ids, ...b.zu]).size; if(ART[g.type] === b.art) s += 0.5; for(const x of words(b.txt + ' ' + b.lang)) if(gw0.has(x)) s += 0.3; if(s > bs){ bs = s; best = i; } });
    let byText = false;
    if(best < 0){ const gw = words(g.name + ' ' + g.text); btn.forEach((b, i) => { let s = 0; for(const x of words(b.txt + ' ' + b.lang)) if(gw.has(x)) s++; if(s > bs){ bs = s; best = i; byText = true; } }); }
    const k = 'ziel:' + g.name.replace(/\s+/g, '_');
    const what = 'Ziel "' + g.name + '" (' + g.type + (g.invalid ? ', erst spaeter gueltig' : '') + ', ' + verb + ' ' + [...r.ids].join('+') + ')';
    if(best < 0){ melde(k, what + ': kein Knopf bei uns'); continue; }
    usedB.add(best); const b = btn[best];
    if(ART[g.type] !== b.art) melde(k + ':art', what + ': bei uns ' + b.art + '-Knopf "' + b.txt + '"');
    if((byText && !b.zu.size) || !go) continue;   // a goal read through events: its ships are only conditions
    for(const x of r.ids) if(!b.zu.has(x)) melde(k + ':-' + x, what + ': ' + x + ' fehlt im Knopf "' + b.txt + '" (' + [...b.zu].join('+') + ')');
    for(const x of b.zu) if(!r.ids.has(x)) melde(k + ':+' + x, what + ': Knopf "' + b.txt + '" hat zusaetzlich ' + x);
  }
  btn.forEach((b, i) => { if(!usedB.has(i)) melde('knopf:' + String(b.txt).replace(/\s+/g, '_'), b.art + '-Knopf "' + b.txt + '" (' + [...b.zu].join('+') + ') hat kein Ziel im Original'); });

  // ── 5. Sides and faction fight ──
  // FreeSpace teams: Friendly, Hostile, Neutral, Unknown, Traitor; every
  // team but Friendly fights the others (Hostile and Neutral attack each
  // other). Two such teams with fighting ships in one mission: they fight.
  const CARGO = /^(T|V|S)A?C \d|Buoy|Cargo/i;
  const foeTeams = {};
  for(const s of Object.values(ships)){ if(s.team === 'Friendly' || CARGO.test(s.cls)) continue; const arr = s.wing ? wings[s.wing].arrival : s.arrival; if(!isFalse(arr) || covered.has(s.name)) (foeTeams[s.team] = foeTeams[s.team] || []).push(s.wing || s.name); }
  const ft = Object.keys(foeTeams);
  if(ft.length > 1 && !def.feud) melde('fraktion:feud', 'Im Original kaempfen ' + ft.map(t => t + ' (' + [...new Set(foeTeams[t])].slice(0, 4).join(', ') + ')').join(' und ') + ' gegeneinander, die Mission hat kein feud:true');
  if(def.feud && ft.length < 2) melde('fraktion:feud+', 'Mission hat feud:true, im Original gibt es nur eine Gegnerseite');
  for(const id of ids){
    const m = MAP[id]; if(!m || !m.length || !ships[m[0]]) continue;
    const team = ships[m[0]].team, u = U[id][0];
    const side = u.side === 'ally' ? 'ally' : 'enemy';
    const want = team === 'Friendly' ? 'ally' : CARGO.test(ships[m[0]].cls) ? null : 'enemy';
    if(want && want !== side) melde('seite:' + id, id + ': im Original Team ' + team + ', bei uns ' + (side === 'ally' ? 'eigene Seite' : 'Gegner'));
    const shiv = /^S[A-Z]{0,2} /.test(ships[m[0]].cls) && !CARGO.test(ships[m[0]].cls);
    if(shiv && u.fac !== 'shivan' && def.era !== 'fs2') melde('seite:' + id + ':fac', id + ': im Original ein Shivaner (' + ships[m[0]].cls + '), bei uns ohne fac:shivan');
    if(!shiv && u.fac === 'shivan') melde('seite:' + id + ':fac', id + ': bei uns fac:shivan, im Original ' + ships[m[0]].cls);
  }
  for(const e of O.events){
    const j = JSON.stringify(e.formula || []);
    if(!j.includes('"change-iff"')) continue;
    const f = e.formula; for(const act of f.slice(2)) if(Array.isArray(act) && act[0] === 'change-iff'){
      for(const a of act.slice(2)) for(const id of idsOfName(S(a))){
        const has = EVS.some(x => ['kapern', 'freigeben', 'seite', 'auffliegen'].includes(x.w) && hitsId(x, id));
        if(!has) melde('seite:' + id + ':wechsel', id + ': im Original wechselt es die Seite zu ' + S(act[1]) + ' (Ereignis "' + e.name + '"), bei uns nicht');
      }
    }
  }

  // ── 6. Properties ──
  for(const id of ids){
    const m = MAP[id]; if(!m || !m.length) continue;
    const os_ = m.map(n => ships[n]).filter(Boolean); if(!os_.length) continue;
    const noSh = os_.every(s => s.flags.includes('no-shields')), u = U[id];
    if(noSh && u.some(x => !x.noShield) && def.era === 'fs1') melde('eigenschaft:' + id + ':noShield', id + ': im Original ohne Schild (no-shields), bei uns noShield fehlt');
    if(!noSh && u.some(x => x.noShield) && os_.every(s => !s.flags.includes('no-shields'))) melde('eigenschaft:' + id + ':noShield+', id + ': bei uns noShield, im Original mit Schild');
    if(os_.some(s => s.flags.includes('invulnerable')) && !u.some(x => x.invuln)) melde('eigenschaft:' + id + ':invuln', id + ': im Original unverwundbar, bei uns nicht');
    // F246: the kamikaze flag and its damage (M17 lost it in the rebuild)
    const kami = Math.max(...os_.map(s => s.flags.includes('kamikaze') ? s.kami : 0));
    if(u.some(x => (x.kami || 0) !== kami)) melde('eigenschaft:' + id + ':kami', id + ': im Original Kamikaze-Schaden ' + kami + ', bei uns ' + u.map(x => x.kami || 0).join('/'));
    const hull = Math.min(...os_.map(s => s.hull));
    if(hull < 100 && !u.some(x => x.hurt)) melde('eigenschaft:' + id + ':huelle', id + ': im Original Anfangshuelle ' + hull + ' %, bei uns voll');
  }
  for(const g of Object.keys(GEW)) if(!used.has(g) && !g.startsWith('pruefung:')) info.push('Markierung ohne Meldung (veraltet?): ' + g);
  return {out: merge(out, ids), info, MAP, gewollt, used};
}
// messages that differ only in the FS3 id are shown once with all ids
function merge(out, ids){
  const groups = new Map();
  for(const m of out){
    const k = m.match(/^\[([^\]]*)\]/)[1], id = k.split(':')[1];
    let tpl = m;
    if(ids.includes(id)) tpl = m.split(new RegExp('\\b' + id.replace(/[^\w]/g, '\\$&') + '\\b')).join('\u0001');
    if(!groups.has(tpl)) groups.set(tpl, {m, ids: []});
    const g = groups.get(tpl); if(ids.includes(id) && !g.ids.includes(id)) g.ids.push(id);
  }
  return [...groups.values()].map(g => g.ids.length > 1 ? g.m + '  (ebenso ' + g.ids.slice(1).join(', ') + ')' : g.m);
}
function summar(list, wings){
  for(const w of Object.values(wings)) if(w.ships.length === list.length && w.ships.every(s => list.includes(s))) return w.name;
  return list.length > 3 ? list.slice(0, 3).join('+') + '+...' : list.join('+');
}
function sx(t){ return Array.isArray(t) ? '(' + t.map(sx).join(' ') + ')' : (typeof t === 'object' ? '"' + t.s + '"' : t); }

// ── Dynamic part: in the game ─────────────────────────────────────────────
async function pruefung(page, url, MAXS, D, N){
  const runs = [];
  const hasScan = (D.u || []).some(u => u.scan || u.scanSubs);
  // the key ships of the 'verlust' runs, one run each
  const KEYS = [...new Set((D.u || []).filter(u => u.side === 'ally' && u.id && !['fi', 'bo', 'sg', 'ast'].includes(u.c) && !u.invuln && !u.noKill).map(u => u.id))];
  const plan = [];
  for(const mode of SPIELER){
    if(mode === 'verlust'){ for(const id of KEYS) plan.push({mode, saat: 1, weg: id}); continue; }
    if(mode === 'zerstoerer'){ if(hasScan) plan.push({mode, saat: 1}); continue; }   // one run is enough: it is the same every time
    for(let saat = 1; saat <= N; saat++) plan.push({mode, saat});
  }
  for(const {mode, saat, weg} of plan){
    await page.goto(url + '&saat=' + saat); await page.waitForTimeout(300);
    await page.evaluate(HELPERS + '\nFS.fakeImages(); launchGame();'); await page.waitForTimeout(200);
    const r = await page.evaluate(runInPage, {MAXS, mode, weg: weg || '', D: JSON.parse(JSON.stringify(D)), STOER: OPT.stoer || ''});
    r.mode = mode + ' ' + (weg || saat); r.art = mode;
    runs.push(r);
  }
  return runs;
}
// runs inside the page
function runInPage({MAXS, mode, weg, D, STOER}){
  // self-test of this tool (stoer=jagd): enemy small craft ignore their orders
  if(STOER === 'jagd'){ const _st = smallTarget; smallTarget = function(e){ return enemies.includes(e) ? player : _st.apply(this, arguments); }; }
  const R = {mode, befehl: [], copy: [], aim: {}, guard: {}, disabled: [], passBy: {}, objs: [], endT: -1, errs: [], seen: {}, alive: {}, losses: [], fired: {}};
  const def = D;
  const wantWa = d => d.wa !== undefined ? d.wa : (d.a2 !== undefined ? d.a2 : d.a);
  // the event copy of buildScripted: every field of the mission must arrive
  if(typeof EV !== 'undefined' && def && def.ev){
    if(EV.length !== def.ev.length) R.copy.push('Ereignisliste: Mission ' + def.ev.length + ', Spiel ' + EV.length + ' Eintraege');
    else def.ev.forEach((d, i) => { for(const k of Object.keys(d)){
      if(k === 'a2') continue;
      if(k === 'wa') continue;
      if(JSON.stringify(EV[i][k]) !== JSON.stringify(d[k])) R.copy.push('Ereignis ' + i + ' (' + d.t + ' ' + d.a + ' > ' + d.w + '): Feld ' + k + ' = ' + JSON.stringify(d[k]) + ' kommt im Spiel als ' + JSON.stringify(EV[i][k]) + ' an');
    }
    if(EV[i].wa !== wantWa(d)) R.copy.push('Ereignis ' + i + ' (' + d.t + ' ' + d.a + ' > ' + d.w + '): Wirkung soll ' + JSON.stringify(wantWa(d)) + ' treffen, im Spiel ' + JSON.stringify(EV[i].wa));
    });
  }
  const pend = [];
  const _ef = evFire;
  evFire = function(ev){
    { const i = EV.indexOf(ev); if(i >= 0) R.fired[i] = 1; }
    if(ev.w === 'befehl'){
      const i = EV.indexOf(ev), d = def.ev[i] || {};
      const want = wantWa(d);
      const wids = String(want).split('+');   // befehl takes '+' since v588
      const live = wids.reduce((n, id) => n + byId(id).length, 0), held = wids.reduce((n, id) => n + (typeof EV_HELD !== 'undefined' && EV_HELD[id] ? EV_HELD[id].length : 0) + spawnQ.filter(q => q.uid === id).length, 0);
      R.befehl.push({i, wa: want, got: ev.wa !== undefined ? ev.wa : ev.a, n: live, held, t: +(spawnT/TICK_HZ).toFixed(1)});
      if(live) pend.push({i, wa: want, bef: d.bef, at: spawnT + TICK_HZ});
    }
    return _ef.apply(this, arguments);
  };
  const tset = z => String(z || '').split('+').filter(Boolean);
  const inSet = (t, z) => { if(!t) return false; for(const id of tset(z)){ if(id === 'player' ? t === player : t.uid === id) return true; } return false; };
  const metres = u => (typeof SHEET_UPM !== 'undefined' ? u/SHEET_UPM : u);
  const markOf = o => { if(!o) return null; try { return (typeof objMark === 'function' ? objMark(o) : o.mark) || o.mark; } catch(e){ return o.mark; } };
  let cyc = 0;
  // what a button asks for: its own colour, else the verb of its text, else the ship's mark
  const verbOf = (ob, u) => {
    if(ob.col) return ob.col;
    const t = String(ob.txt || '');
    if(/\b(SCAN|IDENTIFY|FIND|INSPECT)\b/i.test(t)) return 'none';
    if(/\bDISABLE\b/i.test(t)) return 'disable';
    if(/\b(PROTECT|COVER|ESCORT|DEFEND|KEEP)\b/i.test(t)) return 'protect';
    if(/\b(DESTROY|SHOOT|KILL|ELIMINATE)\b/i.test(t)) return 'destroy';
    return markOf(u) || (enemies.includes(u) ? 'destroy' : 'protect');
  };
  const protIds = () => { const r = new Set(); for(const ob of (MLOG.objs || [])) if(ob.st === 'open' && ob.zu && verbOf(ob, null) === 'protect') tset(ob.zu).forEach(x => r.add(x)); return r; };
  for(let s = 0; s < MAXS; s++){
    for(let i = 0; i < 100; i++){
      if(typeof briefOpen !== 'undefined' && briefOpen) briefClose();
      player.x = 60; player.y = HUD_H + 60; player.hp = player.maxHp; player.sh = player.maxSh;
      // the order-player visits the targets of open buttons (fly-overs count)
      if((mode === 'auftrag' || mode === 'schwach') && R._visit){ const v = R._visit.find(q => !q.dead); if(v){ player.x = v.x + 30; player.y = v.y; } }
      // F238 (M31): a node opened for the player ('absprung') is flown to by everyone
      // but the idle one, eight seconds after it opens
      if(mode !== 'untaetig' && typeof playerJumpNode !== 'undefined' && playerJumpNode){
        if(R._node == null) R._node = spawnT;
        const n = jnById(playerJumpNode);
        if(n && spawnT - R._node > 8*TICK_HZ){ player.x = n.x*FIELD_K; player.y = n.y*FIELD_K; }
      }
      try { update(); } catch(e){ R.errs.push(String(e.message)); break; }
      // the game registers a new main objective (event 'ziel') only while it draws the bar
      // (drawFieldBanner); without it a mid-mission objective never got its button here,
      // as fieldsim draws every 25 steps (F217, M8 'Disable the Asmodeus 1')
      if(i % 25 === 0){ try { if(typeof drawFieldBanner === 'function') drawFieldBanner(); } catch(e){} }
      // orders that arrived: their ships carry them a second later
      for(let k = pend.length - 1; k >= 0; k--){ const p = pend[k]; if(spawnT < p.at) continue; pend.splice(k, 1);
        const us = [].concat(...String(p.wa).split('+').map(id => byId(id))); const ob = u => u.bef || ORD_DEFS[u.uid] || {t:'none'};   // F262: still in her vortex or hangar, she reads her order when she first flies
        const bad = us.filter(u => ob(u).t !== p.bef.t || (p.bef.z || '') !== (ob(u).z || ''));
        const later = R.befehl.some(b => b.wa === p.wa && b.i !== p.i && b.t > (p.at - TICK_HZ)/TICK_HZ - 0.01 && b.t <= p.at/TICK_HZ);
        if(bad.length && !later) R.befehl.push({i: p.i, wa: p.wa, wrong: bad.length + '/' + us.length + ' tragen ' + JSON.stringify(ob(bad[0])).slice(0, 60)});
      }
    }
    if(R.errs.length) break;
    for(const o of enemies.concat(allies)) if(o.uid){ R.seen[o.uid] = 1; R.alive[o.uid] = (R.alive[o.uid] || 0); }
    // F229 (Silvio 23.12.2026: "In M26 war die Installation ein Aten Kreuzer"): the hull
    // that is really in the field must be the one the mission names; a hull missing
    // from ALLY_ID used to fall back to an Aten without a word
    for(const o of enemies.concat(allies)) if(o.uid && o.img && !o._rumpfOk){
      o._rumpfOk = 1;
      const norm = x => String(x).replace(/^deorionleft$/, 'deorionright'), us = (D.u || []).filter(u => u.id === o.uid && u.spr);
      if(us.length && !us.some(u => norm(u.spr) === norm(o.img))) (R.rumpf = R.rumpf || {})[o.uid] = us[0].spr + ' > ' + o.img;
    }
    // F233 (Silvio 23.12.2026, M29: "nochmal eine Drehung bevor sie herauswarpen"): past her
    // last waypoint a ship that is to jump flies on straight until she does
    for(const o of enemies.concat(allies)) if(o.uid && !o.dead && o.bef && o.bef.t === 'wp' && o.bef.dep != null && o.bef.p && o.wpI >= o.bef.p.length && o.head != null){
      if(o._depH == null) o._depH = o.head;
      const w = Math.abs(Math.atan2(Math.sin(o.head - o._depH), Math.cos(o.head - o._depH)))*57.3;
      if(w > 25) (R.depTurn = R.depTurn || {})[o.uid] = Math.max((R.depTurn || {})[o.uid] || 0, Math.round(w));
    }
    // F231 (Silvio 23.12.2026: "Die Rettungskapseln starten nicht von der Fighterbay der
    // Arcadia sondern von ihrem unteren Ausleger"): a ship that launches or takes in
    // craft needs her model's bay paths, else they use a made-up spot under her belly
    for(const u of D.u || []) for(const h of [u.from, u.land]) if(h){
      const t = byId(h)[0];
      if(t && !podPaths(t)) (R.startdeck = R.startdeck || {})[h] = t.img;
    }
    { const now = {}; for(const o of enemies.concat(allies)) if(o.uid && !o.dead) now[o.uid] = (now[o.uid] || 0) + 1;
      for(const k of Object.keys(R.last || {})) if((now[k] || 0) < R.last[k]) R.losses.push(s + ' s ' + k + ' -' + (R.last[k] - (now[k] || 0)));
      R.last = now; }
    // samples twice a second are enough: once a second here
    const all = enemies.concat(allies);
    for(const o of all){
      if(o.dead || o.warp > 0 || o.warpOut > 0 || !o.uid || !o.bef) continue;
      const small = o.type === 'fighter' || o.type === 'bomber';
      if(o.bef.t === 'chase'){
        const tg = typeof ordTarget === 'function' ? ordTarget(o) : null;
        if(!tg) continue;
        if(o.side === 'ally' && typeof escortSpares === 'function' && escortSpares(tg)) continue;
        const a = R.aim[o.uid] = R.aim[o.uid] || {n: 0, ok: 0, z: o.bef.z, other: {}};
        a.z = o.bef.z;
        if(small){
          let t = null; try { t = smallTarget(o); } catch(e){}
          a.n++; if(inSet(t, o.bef.z)) a.ok++; else { const k = t ? (t === player ? 'player' : (t.uid || t.type) + (t.pseudo ? '(Punkt)' : '')) : 'nichts'; a.other[k] = (a.other[k] || 0) + 1; }
        } else {
          const d = Math.hypot(tg.x - o.x, tg.y - o.y);
          const reach = (typeof ordHalfLen === 'function' ? ordHalfLen(o) + ordHalfLen(tg) : 100) + (typeof ORD_STANDOFF_M !== 'undefined' ? ORD_STANDOFF_M*SHEET_UPM : 1000)*1.5;
          a.n++; if(d <= reach || (o._lastD != null && d < o._lastD - 0.5)) a.ok++; else a.other['entfernt sich/steht'] = (a.other['entfernt sich/steht'] || 0) + 1;
          o._lastD = d;
        }
      }
      // a disable mark that stays on a ship whose engines are already out (F211, M4 Rasputin)
      { let mk = null; try { mk = objMark(o); } catch(e){}
        if(mk === 'disable' && typeof hasSubsystems === 'function' && hasSubsystems(o) && !subOK(o, 'engines') && !disarmOpen(o)){   // F262 (M46): her guns are still an open order
          R.markStay = R.markStay || {}; R.markStay[o.uid] = (R.markStay[o.uid] || 0) + 1; } }
      if(o.bef.t === 'guard' && o.side === 'ally' && o.type === 'fighter' && o.bef.z && o.bef.z !== 'player'){
        const g = byId(o.bef.z).find(q => !(q.warpOut > 0) && !(q.warp > 0));
        if(!g) continue;
        const d = Math.hypot(g.x - o.x, g.y - o.y) - (typeof ordHalfLen === 'function' ? ordHalfLen(g) : 0);
        const lim = 2*fireRange();
        const r = R.guard[o.uid + '>' + o.bef.z] = R.guard[o.uid + '>' + o.bef.z] || {n: 0, out: 0, max: 0, born: s};
        if(s - r.born < 6) continue;   // time to reach her after the warp-in
        r.n++; if(d > lim){ r.out++; r.max = Math.max(r.max, Math.round(metres(d))); }
      }
      // F230 (M28): a ship on waypoints must reach her last one, not pass it by
      if(!small && o.bef.t === 'wp' && !o.bef.loop && o.bef.p && o.bef.p.length && (o.wpI || 0) === o.bef.p.length - 1 && !(o.warp > 0) && !(o.warpOut > 0) && o.rollT == null){
        const q = o.bef.p[o.bef.p.length - 1], d = metres(Math.hypot(q[0]*FIELD_K - o.x, q[1]*FIELD_K - o.y));
        const key = o.uid + '@' + q.join('/'), r = R.passBy[key] = R.passBy[key] || {min: d, over: 0};
        r.min = Math.min(r.min, d); r.over = Math.max(r.over, d - r.min);
      }
      if(o.side === 'ally' && small){
        let t = null; try { t = smallTarget(o); } catch(e){}
        if(t && t !== o && t.uid && enemies.includes(t)){
          const mk = markOf(t);
          let eng = true; try { eng = !(hasSubsystems(t) && !subOK(t, 'engines')); } catch(e){}
          // a ship whose engines are out is done with, unless she is to be destroyed
          if((!eng && mk !== 'destroy' && !disarmOpen(t)) || mk === 'protect'){ const k = o.uid + '>' + t.uid; if(!R.disabled.some(x => x.startsWith(k + ' '))) R.disabled.push(k + ' (ab ' + s + ' s, ' + (mk || 'ohne Auftrag') + (eng ? '' : ', Triebwerk aus') + ')'); }
        }
      }
    }
    // the players
    const killEvery = mode === 'schwach' ? 8 : 3;
    if((mode === 'auftrag' || mode === 'schwach' || mode === 'kaempfer' || mode === 'zerstoerer' || mode === 'verlust') && s % killEvery === killEvery - 1){
      // a player who does his job: the small craft closest to a ship he has
      // to protect goes first, else the one closest to him
      const pI = protIds();
      const prot = allies.concat(enemies).filter(a => !a.dead && !(a.warp > 0) && (markOf(a) === 'protect' && allies.includes(a) || pI.has(a.uid)));
      let best = null, bd = 1e18;
      for(const e of enemies) if((e.type === 'fighter' || e.type === 'bomber') && !(e.warp > 0) && !e.invuln && !e.dead){
        let d = (e.x - 60)**2 + (e.y - HUD_H - 60)**2;
        for(const a of prot) d = Math.min(d, ((e.x - a.x)**2 + (e.y - a.y)**2)/100);
        if(d < bd){ bd = d; best = e; } }
      // real fire cannot destroy a ship that is to be taken: the game holds her
      // hull at the floor (damageEnemy, captureLock), so the player model does too
      if(best) best.hp = (best.captureLock && !PREY_HIT) ? Math.min(best.hp, best.maxHp * DISABLE_HULL_FLOOR) : 0;
    }
    if(mode === 'verlust'){
      // the key ship of this run is lost two seconds after it has come out of
      // its vortex or its hangar; a ship that cannot be hurt yet falls later
      for(const o of byId(weg)) if(!o.dead && !(o.warp > 0) && !(o.warpOut > 0) && !o.invuln && !o.unhurt && !o.keepAlive){
        o._wegT = (o._wegT || 0) + 1; if(o._wegT > 2) o.hp = 0;
      }
    }
    if(mode === 'zerstoerer'){
      // F227: every scan target goes up the moment it exists, before any scan.
      // Only what the player can really shoot: his fire never harms a ship of
      // our own side (the sentries of M17), and a hull nothing can hurt (the
      // Lucifer of M20) is still there to be scanned, so he scans that one.
      for(const o of enemies) if((o.scan || o.scanSubs) && !o.dead && !o.scanned && !(o.warp > 0)){
        if(!o.invuln) damageEnemy(o, 1e9, o.x, o.y, true, 'laser', null);
        else { o.scanned = true; if(o.subs) for(const x of o.subs) x.scanned = true; }
      }
      for(const o of allies) if((o.scan || o.scanSubs) && !o.dead && !(o.warp > 0)) o.scanned = true;
    }
    // F238 (M32): the Lucifer in subspace can only be hurt at a reactor. From second
    // ten on the player keeps his guns on one: a Hercules with two Prometheus and a
    // Banshee puts out 68 a second (data sheet), the strong player lands 45 of them,
    // the weak one 20.
    if(mode !== 'untaetig' && s >= 10) for(const o of enemies) if(o.reactorOnly && !o.dead && o.reactors){
      const q = o.reactors.find(r => !r.dead);
      if(q){ const p = reactorPos(o, q); damageEnemy(o, mode === 'schwach' ? 20 : 45, p.x, p.y, true, 'laser', null); }
    }
    if((mode === 'auftrag' || mode === 'schwach' || mode === 'kaempfer' || mode === 'zerstoerer' || mode === 'verlust') && s % 3 === 2){
      // the open buttons: scan, fly over, destroy, disable
      const vis = [];
      for(const ob of (MLOG.objs || [])){
        if(ob.st !== 'open' || !ob.zu) continue;
        const us = [].concat(...tset(ob.zu).map(id => byId(id))).filter(u => !(u.warp > 0) && !u.dead);
        for(const u of us){
          const col = verbOf(ob, u);
          // a scan target (scan/scanSubs) is scanned; any other is flown over
          // F262 (M47): a wreck of ours under a blue button that wants a scan - one every nine seconds
          if(u.scan && !u.scanned && allies.includes(u) && col === 'protect'){ if(mode !== 'kaempfer' && s - (R._scanT || -9) >= 9){ R._scanT = s; u.scanned = true; noteScanned(u.uid); } continue; }
          if(col === 'none' && (mode === 'kaempfer' || mode === 'zerstoerer')) continue;   // he never scans or flies over
          if(col === 'none'){ if(u.scan || u.scanSubs){ u.scanned = true; if(u.subs) for(const x of u.subs) x.scanned = true; } vis.push(u); }
          else if(col === 'destroy' && enemies.includes(u) && !(u.type === 'fighter' || u.type === 'bomber')) damageEnemy(u, 1e6, u.x, u.y, true, 'laser', null);
          else if(col === 'disable' && u.subs){ const want = String(ob.sub || 'engines').split('+'); for(const x of u.subs) if(want.indexOf(x.id) >= 0){ x.dead = true; x.hp = 0; } }   // F215: 'engines+weapons'
        }
      }
      // ships to be captured: engines out
      for(const e of enemies) if(e.capture && e.subs && !e.dead && !(e.warp > 0)) for(const x of e.subs) if(x.id === 'engines'){ x.dead = true; x.hp = 0; }
      R._visit = vis.length ? [vis[cyc++ % vis.length]] : null;
    }
    if(waveOver){ R.endT = s + 1; break; }
  }
  R.objs = (MLOG.objs || []).map(o => ({txt: o.txt, side: o.side || 'main', st: o.st, kurz: o.kurz}));
  R.open = (typeof EV !== 'undefined' ? EV.filter(e => !e.done && ['ziel', 'nebenziel', 'bonus', 'einwarpen', 'befehl'].includes(e.w)).map(e => e.t + ' ' + e.a + ' > ' + e.w + ' ' + (e.wa || e.a2 || '')) : []);
  R.mlog = (MLOG.log || []).map(l => l.txt).slice(-10);
  R.openAll = (typeof EV !== 'undefined' ? EV.filter(e => !e.done).map(e => e.t + ' ' + e.a + ' > ' + e.w + ' ' + (e.wa || e.a2 || '')) : []).slice(0, 12);
  delete R._visit; delete R._scanT; delete R.last; delete R.alive;
  return R;
}

// The missions as written (the game renames a2 to wa when it loads them, so
// the page copy can no longer show what the mission says).
function rawWaves(html){
  const vm = require('vm');
  const i = html.indexOf('const SCRIPT_WAVES = {'), j = html.indexOf('\n};', i);
  const txt = html.slice(i + 'const SCRIPT_WAVES = '.length, j + 2);
  const sb = new Proxy({}, {has: () => true, get: (t, k) => k === Symbol.unscopables ? undefined : (k in globalThis ? globalThis[k] : undefined)});
  return vm.runInNewContext('with(sb){(' + txt + ')}', {sb});
}
const wantWa = d => d.wa !== undefined ? d.wa : (d.a2 !== undefined ? d.a2 : d.a);

const HELPERS = (() => { const fsrc = fs.readFileSync(path.join(ROOT, 'fieldsim.js'), 'utf8'); return fsrc.slice(fsrc.indexOf('const HELPERS = `') + 17, fsrc.indexOf('};`;', fsrc.indexOf('const HELPERS')) + 2); })();

(async () => {
  if(!logic || !mission){ console.log('node tools/abgleich.js <logic.html> <mission> [nur=abgleich|pruefung] [sek=300]'); process.exit(1); }
  const { chromium } = require('playwright');
  let html = fs.readFileSync(logic, 'utf8');
  const rd = f => JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  html = html.replace(/<script([^>]*)>/, '<script$1>\nconst MOUNTS=' + rd('hlp_mounts_final.json') + ';\n');
  html = html.replace(/<script([^>]*)>/, '<script$1>\nconst OUTLINES=' + rd('hlp_outlines.json') + ';\n');
  const tmp = path.join(os.tmpdir(), 'abgleich_' + process.pid + '.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
  // the same run every time: Math.random from a seed (saat=N in the address)
  await page.addInitScript(() => { const q = new URLSearchParams(location.search).get('saat'); if(!q) return; let a = Number(q) * 2654435761 >>> 0;
    Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  const url = 'file://' + tmp + '?m=' + mission;
  await page.goto(url);
  await page.waitForTimeout(300);
  const def = rawWaves(html)[Number(mission)];
  // an older build without the markings: borrow them (namen=<newer logic.html>)
  if(def && OPT.namen){ const nd = rawWaves(fs.readFileSync(OPT.namen, 'utf8'))[Number(mission)]; if(nd && nd.abgleich) def.abgleich = nd.abgleich; }
  if(!def){ console.log('Mission ' + mission + ' gibt es nicht'); await browser.close(); process.exit(1); }
  console.log('== M' + mission + ' "' + def.name + '" (' + path.basename(logic) + ')');
  let bad = 0;
  if(OPT.nur !== 'pruefung'){
    const f = origFile(def);
    if(!f) console.log('ABGLEICH: keine Originaldatei (era/orig oder abgleich.datei fehlt)');
    else {
      const O = fs2.read(f); O.path = f;
      const r = abgleich(def, O);
      console.log(r.info.map(x => '  ' + x).join('\n'));
      console.log('ABGLEICH: ' + (r.out.length ? r.out.length + ' Abweichung(en)\n  ' + r.out.join('\n  ') : 'keine offenen Abweichungen'));
      bad += r.out.length;
    }
  }
  if(OPT.nur !== 'abgleich'){
    const runs = await pruefung(page, url, MAXS, def, Number(OPT.laeufe || 3));
    const P = [], GEW = (def.abgleich && def.abgleich.gewollt) || {};
    const isGew = k => Object.keys(GEW).some(g => g === k || (g.endsWith('*') && k.startsWith(g.slice(0, -1))));
    const pp = (k, txt) => { k = 'pruefung:' + k; if(!isGew(k)) P.push('[' + k + '] ' + txt); };
    if(runs.length && runs[0].copy.length) pp('kopie', 'Ereigniskopie: ' + runs[0].copy.length + ' Feld(er) kommen nicht an:\n    ' + runs[0].copy.slice(0, 12).join('\n    '));
    { const rf = Object.assign({}, ...runs.map(r => r.rumpf || {}));
      for(const [k, v] of Object.entries(rf)) pp('rumpf:' + k, 'Falscher Rumpf im Feld: ' + k + ' (Mission > Spiel) ' + v); }
    // buttons: green in at least one run
    const st = {};
    // a run that takes a key ship away on purpose may add a red result line that no
    // normal player ever sees ('The Ramses is lost'): it can never turn green, so
    // it is only judged here if one of the normal players has that button as well
    const normal = new Set([].concat(...runs.filter(r => r.art !== 'verlust').map(r => r.objs.map(o => o.side + ': ' + o.txt))));
    // the clock button (uhrKnopf) is a display and never turns: it is not judged
    for(const r of runs) for(const o of r.objs) if(o.side !== 'uhr') if(r.art !== 'verlust' || normal.has(o.side + ': ' + o.txt)){ const k = o.side + ': ' + o.txt; (st[k] = st[k] || {}); st[k][r.mode] = o.st; }
    const stS = v => { const c = {}; for(const x of Object.values(v)) c[x] = (c[x] || 0) + 1; return Object.entries(c).map(([a, b]) => b + 'x ' + a).join(' '); };
    for(const [k, v] of Object.entries(st)) if(!Object.values(v).includes('done')) pp('knopf:' + k.replace(/^\w+: /, ''), 'Knopf nie gruen: ' + k + ' (' + stS(v) + ' in ' + runs.length + ' Laeufen)');
    (def.ev || []).forEach((e, i) => { if(['nebenziel', 'bonus', 'ziel'].includes(e.w) && !runs.some(r => r.fired[i])) pp('knopf:' + String(e.a2 || '').toUpperCase(), 'Knopf erscheint in keinem Lauf: ' + e.w + ' "' + e.a2 + '" (Ausloeser ' + e.t + ' ' + e.a + ')'); });
    // orders
    const seenB = new Set();
    for(const r of runs) for(const b of r.befehl){
      const k = b.i + (b.wrong ? 'w' : '');
      if(seenB.has(k)) continue;
      if(b.wrong){ seenB.add(k); pp('befehl:' + b.i, 'Befehl ' + b.i + ' an ' + b.wa + ': kommt nicht an, ' + b.wrong); continue; }
      if(b.got !== b.wa){ seenB.add(k); pp('befehl:' + b.i, 'Befehl ' + b.i + ' an ' + b.wa + ' geht im Spiel an ' + b.got + ' (' + b.t + ' s)'); continue; }
      if(!b.n && !b.held && !String(b.wa).split('+').some(id => r.seen[id])){ seenB.add(k); pp('befehl:' + b.i, 'Befehl ' + b.i + ' an ' + b.wa + ' (' + b.t + ' s, ' + r.mode + '): kein Schiff dieser Kennung ist je im Feld'); }
    }
    const fired = new Set(runs.flatMap(r => r.befehl.map(b => b.i)));
    (def.ev || []).forEach((e, i) => { if(e.w === 'befehl' && !fired.has(i)) pp('befehl:' + i, 'Befehl ' + i + ' an ' + e.wa + ' (' + e.t + ' ' + e.a + ') loest in keinem Lauf aus'); });
    // chase orders
    const aim = {};
    for(const r of runs) for(const [u, a] of Object.entries(r.aim)){ const x = aim[u] = aim[u] || {n: 0, ok: 0, z: a.z, other: {}}; x.n += a.n; x.ok += a.ok; for(const [k, v] of Object.entries(a.other)) x.other[k] = (x.other[k] || 0) + v; }
    for(const [u, a] of Object.entries(aim)) if(a.n >= 5 && a.ok/a.n < 0.6) pp('jagd:' + u, 'Jagdbefehl ' + u + ' > ' + a.z + ': nur ' + Math.round(100*a.ok/a.n) + ' % der Zeit auf dem Ziel (sonst ' + Object.entries(a.other).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, v]) => k + ' ' + v + 'x').join(', ') + ')');
    // guards
    for(const r of runs) for(const [k, n] of Object.entries(r.markStay || {})) if(n > 3 && !P.some(x => x.includes('[pruefung:marke:' + k + ']'))) pp('marke:' + k, 'Marke ' + k + ' (' + r.mode + '): noch ' + n + ' s gelb markiert, obwohl das Triebwerk schon aus ist');
    for(const r of runs) for(const [k, g] of Object.entries(r.guard)) if(g.n >= 10 && g.out/g.n > 0.25 && !P.some(x => x.includes('[pruefung:schutz:' + k + ']'))) pp('schutz:' + k, 'Schutz ' + k + ' (' + r.mode + '): ' + Math.round(100*g.out/g.n) + ' % der Zeit weit weg vom Schutzschiff (bis ' + g.max + ' m)');
    const dis = new Set(runs.flatMap(r => r.disabled));
    const past = new Set(runs.flatMap(r => Object.keys(r.passBy).filter(k => r.passBy[k].over > 40).map(k => k.split("@")[0] + " (" + Math.round(r.passBy[k].over) + " m)")));
    { const dt = Object.assign({}, ...runs.map(r => r.depTurn || {}));
      for(const [k, v] of Object.entries(dt)) pp('drehung:' + k, 'Schiff dreht nach dem letzten Wegpunkt noch um ' + v + ' Grad, bevor es abspringt: ' + k); }
    { const sd = Object.assign({}, ...runs.map(r => r.startdeck || {}));
      for(const [k, v] of Object.entries(sd)) pp('startdeck:' + k, 'Keine Fighterbay-Daten im Modell: ' + k + ' (' + v + '), Kapseln starten oder landen am Bauch'); }
    if(past.size) pp('vorbei', 'Schiff fliegt an seinem letzten Wegpunkt vorbei: ' + [...past].slice(0, 6).join('; '));
    if(dis.size) pp('schonen', 'Eigene Jaeger zielen auf lahmgelegte/zu schonende Schiffe: ' + [...dis].slice(0, 6).join('; '));
    for(const art of SPIELER){
      const rs = runs.filter(r => r.art === art), hang = rs.filter(r => r.endT < 0), er = rs.filter(r => r.errs.length);
      if(hang.length) pp('ende:' + art, 'Spieler ' + art + ': Mission endet in ' + hang.length + ' von ' + rs.length + ' Laeufen nicht (' + MAXS + ' s, Lauf ' + hang[0].mode + ' offen: ' + hang[0].open.slice(0, 8).join(' | ') + ')');
      if(er.length) pp('fehler:' + art, 'Spieler ' + art + ': Fehler im Spiel: ' + er[0].errs[0]);
    }
    console.log('NACHBAU (' + runs.length + ' Laeufe): Ende ' + runs.map(r => r.mode + ' ' + (r.endT < 0 ? 'nie' : r.endT + ' s')).join(', ') + '\n  Knoepfe: ' + Object.entries(st).map(([k, v]) => k.replace(/^(\w+): /, '$1 ') + ' ' + stS(v)).join(' | '));
    if(OPT.verluste) for(const r of runs) console.log('VERLUSTE ' + r.mode + ': ' + r.losses.join(', ') + '\n  Protokoll: ' + r.mlog.join(' / ') + '\n  offen: ' + r.openAll.join(' | '));
    console.log('PRUEFUNG: ' + (P.length ? P.length + ' Fund(e)\n  ' + P.join('\n  ') : 'nichts gefunden'));
    bad += P.length;
  }
  if(errs.length) console.log('Seitenfehler: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); fs.unlinkSync(tmp);
  process.exitCode = bad ? 2 : 0;
})();
