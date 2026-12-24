#!/usr/bin/env python3
"""Writes src/06_sheets.js from the approved data sheets (datenblaetter/*.json).

GRUNDREGELN.md sections 3 to 5: every ship's values come from the sheet of the
strand being flown, never from a mission. The game reads only what this script
writes; run it again whenever the sheets change:

    python3 tools/sheets_js.py
"""
import json, os

R = os.path.join(os.path.dirname(__file__), '..')
CLS = {'Jäger': 'fi', 'Bomber': 'bo', 'Kreuzer': 'cr', 'Korvette': 'cv', 'Zerstörer': 'de',
       'Überschwer': 'sj', 'Station': 'st', 'Frachter': 'fr', 'Transporter': 'tr', 'Fracht': 'cg',
       'Rettungskapsel': 'ep', 'Versorgungsschiff': 'sp', 'Geschützturm': 'tu'}
# Allowed targets of a weapon (sheet column ziele_vorschlag, approved 15.12.2026).
TGT = {'alle': 'A', 'Großkampfschiffe, Stationen': 'G', 'Kleinschiffe': 'K',
       'Kreuzer und größer': 'C', 'eigene Schiffe (Reparatur)': 'R'}
SUB = {'engine': 'en', 'engines': 'en', 'navigation': 'na', 'weapons': 'we', 'sensors': 'se',
       'communication': 'co'}


def r(v, n=4):
    return None if v is None else round(v, n)


def strand(name):
    d = json.load(open(os.path.join(R, 'datenblaetter', name + '.json'), encoding='utf-8'))
    ships, weps = {}, {}
    for s in d['schiffe']:
        g, o = s['spiel'], s['original']
        t = g.get('traegheit') or {}
        ships[s['key']] = {
            'n': s['name'], 'c': CLS[s['klasse']], 'L': r(s.get('zeichengroesse_einheiten'), 1), 'h': r(g['huelle'], 1), 's': r(g['schild'], 1),
            'v': r(g['tempo_m_s'], 2), 'w': r(g['wendigkeit_rad_s'], 4),
            'a': t.get('beschleunigung'), 'b': t.get('bremse'), 'd': t.get('daempfung'),
            'dr': t.get('drehdaempfung'), 'e': o.get('waffenenergie'), 'er': o.get('energieleistung'),
            'p': s.get('standard_primaer') or [], 'q': s.get('standard_sekundaer') or [],
            'qv': s.get('sekundaer_vorrat') or [], 't': s.get('standard_tuerme') or {},
            'ab': ([r(o['nachbrenner_m_s']*d['faktoren']['tempo_spiel_m_s_je_original_m_s'], 2)] + o['nachbrenner_tank'])
                  if o.get('nachbrenner_m_s') and o.get('nachbrenner_tank') and None not in o['nachbrenner_tank'] else None,
            'cm': o.get('gegenmassnahmen') or 0,
            'sub': {SUB.get(k, k): v for k, v in (s.get('unterbereiche_prozent') or {}).items()},
        }
    for w in d['waffen']:
        o, g = w['original'], w['spiel']
        weps[w['name']] = {
            'k': w['art'], 'z': TGT.get(w.get('ziele_vorschlag'), 'A'), 'dmg': g.get('schaden'),
            'v': g.get('tempo_m_s'), 'rng': g.get('reichweite_m'), 'rof': o.get('feuerpause_s'),
            'snd': [o.get('start_klang'), o.get('treffer_klang'), o.get('strahl_klang')],
            'bd': o.get('strahl_dauer_s'), 'tt': o.get('drehzeit_s'),
        }
    return {'f': d['faktoren'], 's': ships, 'w': weps}


def main():
    data = {k: strand(k) for k in ('fs1', 'str', 'fs2')}
    js = ('// ── DATA SHEETS ──────────────────────────────────────────────\n'
          '// Written by tools/sheets_js.py from datenblaetter/*.json - do not edit\n'
          '// by hand. Ship records: n name, c class, L drawn length in game units, h hull, s shield, v speed in\n'
          '// game m/s, w turn rate in rad/s, a/b/d/dr inertia (acceleration, brake,\n'
          '// damping, turn damping; FS table factors, bigger = more sluggish),\n'
          '// e/er weapon energy and its regeneration, p/q/qv default primaries,\n'
          '// secondaries and their stock, t default turrets, sub subsystem shares,\n'
          '// ab afterburner (m/s, tank, burn and recovery a second), cm decoys aboard.\n'
          '// Weapon records: k kind, z allowed targets (A all, G capital ships and\n'
          '// stations, C cruisers and up, K small craft, R own ships - repair),\n'
          '// dmg (a beam: per 170 ms as in FreeSpace), v speed, rng range in m, rof\n'
          '// refire in s, snd sounds, bd beam duration in s, tt turn time in s (table).\n'
          'const SHEETS = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(R, 'src', '06_sheets.js'), 'w', encoding='utf-8').write(js)
    print('src/06_sheets.js: %d bytes, %s' % (len(js), ', '.join(
        '%s %d ships %d weapons' % (k, len(v['s']), len(v['w'])) for k, v in data.items())))


main()
