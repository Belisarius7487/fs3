#!/usr/bin/env python3
"""Builds the data sheets (Datenblaetter) of ships, stations and weapons for
each strand (FS1, STR, FS2) from the original FreeSpace tables in the repo.

GRUNDREGELN.md sections 3 and 4: every ship and weapon has fixed global
values from the strand's own tables, converted with common factors so the
ratios stay. The factors are named below and nowhere else. Gaps are written
to the sheet ("Luecken") and never filled by guessing.

Usage: python3 tools/datenblaetter.py        (writes datenblaetter/)
Needs datenblaetter/zeichengroesse_v524.json (tools/zeichengroessen.js).
"""
import json, math, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
from tbl import parse, merge

R = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(R, 'datenblaetter')

# ---- Conversion factors (the only place they are set) -------------------
# Speed: the game flies the Myrmidon at 3.4 per step for 75 m/s at tempo 1
# (SMALL_SPD_ANCHOR, 30_waves.js) and tempo 1.6 (TEMPO_K, 10_core.js); the
# Ulysses (70 m/s) is the anchor Silvio agreed to on 15.12.2026. 100 steps a
# second, 3.75 game units a metre (SIZE_UPM).
SIZE_UPM = 3.75
STEPS_PER_S = 100
SPEED_K = (3.4 / 75) * 1.6 * STEPS_PER_S / SIZE_UPM       # game m/s per FS m/s
# Turn rate: the Myrmidon turns 3.2 rad/s in the game at 4.0 s a full circle
# (AI_TURN_ANCHOR, 30_waves.js).
TURN_K = 3.2 / (2 * math.pi / 4.0)                          # game rad/s per FS rad/s
# Hull, shield and weapon damage share ONE factor so that their ratios stay:
# Myrmidon hull 290 -> 100 (SMALL_TBL, 30_waves.js).
HP_K = 100 / 290
FIELD_W_M = 6827 / SIZE_UPM                                  # field width in metres

# Classes without shields (GRUNDREGELN 3) - the Lucifer is the only exception.
NO_SHIELD_CLASSES = {'Kreuzer', 'Korvette', 'Zerstörer', 'Überschwer', 'Station'}
SHIELD_EXCEPTION = {'sdlucifer'}
# Silvio 15.12.2026: the Lucifer's shield is the FS1 table's value in every
# strand (the FS2 table lists 0).
LUCIFER_SHIELD_FS1 = None

# Sources per strand. 'order' = tables whose values win from first to last;
# a ship found only in a later table is marked so Silvio can confirm it.
T = lambda *p: os.path.join(R, *p)
# The Phidias repair drone and its repair beam come from the Blue Planet
# development tables (common/tables), the same record in every strand.
COMMON_SHIPS = [T('common/tables/phidias-shp.tbm')]
COMMON_WEAPONS = [T('common/tables/phidias-wep.tbm')]
SH = {
    'fs1': dict(ships=[T('fs1/tables/tables/ships.tbl'), T('fs1/tables/fs1_additional-shp.tbm'),
                       T('fs1/tables/fs1_loadout-shp.tbm')] + COMMON_SHIPS),
    'fs2': dict(ships=[T('fs2/tables/ships.tbl')] + COMMON_SHIPS),
}
STR_SHIPS = [T('str/tables/str-hulks-shp.tbm'), T('str/tables/str-shivan-shp.tbm'),
             T('str/tables/str-invisible-shp.tbm'), T('str/tables/Abydos-shp.tbm')] + COMMON_SHIPS
WEAPONS = {
    'fs1': [T('fs1/tables/tables/weapons.tbl')] + COMMON_WEAPONS,
    'fs2': [T('fs2/tables/weapons_retail.tbl')] + COMMON_WEAPONS,
    'str': [T('str/tables/str-shivan-wep.tbm')] + COMMON_WEAPONS,
}

# Keys that are in HULL_LEN (40_world.js) but not in the mount file, with the
# strand they appear in and their table name where we know it.
EXTRA = {
    'fiangel':   dict(eras=['fs1', 'str'], names=['GTF Angel']),
    'inastbase': dict(eras=['fs2', 'str'], names=['NTF Boadicea', 'Terran Asteroid Base']),
    'incheops':  dict(eras=['str'], names=['Vasudan Asteroid Base']),
    # STR M37: the pirates' Cutlass freighters. The game draws them with the Chronos hull (Silvio, 3.12.2026).
    'framazon':  dict(eras=['str'], names=['GTDr Amazon Advanced']),
    'suphidias': dict(eras=['fs1', 'str', 'fs2'], names=['GTDr Phidias']),
}
# Mission classes found in the original mission files (checked 15.12.2026)
# for hulls the mount tags name differently.
MISSION_NAMES = {
    'inpharos': ['Terran NavBuoy'], 'inknossos45deg': ['Knossos'], 'inknossosfront': ['Knossos'],
    'incommnode': ['Shivan Comm Node'],
}
# Hulls the mount file lists for FS2 although no FS2 mission uses them
# (searched fs2/*.fs2 for their class names: Chronos 0, Karnak 0, Polaris is
# only a star system there).
STRAND_FIRST = {('inastbase', 'str'): ['Terran Asteroid Base']}   # STR missions use the Terran base, not the NTF Boadicea
NOT_IN_FS2 = {'frchronos', 'inkarnak', 'inpolaris', 'inpolarispylon', 'inabydos'}
NOT_IN_FS1 = {'inabydos'}           # the Abydos is our own station for STR M46
# Table names that differ from the mount tag.
NAME_FIX = {
    'fihercmk2': ['GTF Hercules Mark II'],
    'gmrahu': ['SSG Rahu'],
    'sgankh': ['GVSG Ankh', 'PVSG Ankh'],
    'epra': ['GVEP Ra', 'PVEP Ra'],
    # Silvio 15.12.2026: NTF capital ships take their GTVA counterparts' values.
    'ntfcodeimos': ['GTCv Deimos'], 'ntfcraeolus': ['GTC Aeolus'], 'ntfcrfenris': ['GTC Fenris'],
    'ntfcrleviathan': ['GTC Leviathan'], 'ntfdehecate': ['GTD Hecate'], 'ntfdeorion': ['GTD Orion'],
}


def names_for(key, tags):
    out = list(NAME_FIX.get(key, [])) + list(MISSION_NAMES.get(key, []))
    for t in tags:
        m = re.match(r'^(\S+) or (\S+) (.+)$', t)
        if m:
            out += [m.group(1) + ' ' + m.group(3), m.group(2) + ' ' + m.group(3)]
        else:
            out.append(t)
    return out


def num(s, d=None):
    try:
        return float(str(s).split(',')[0].split()[0])
    except Exception:
        return d


def triple(s):
    try:
        return [float(x) for x in s.replace(',', ' ').split()][:3]
    except Exception:
        return None


def klass(key, f):
    fl = set(re.findall(r'"([^"]+)"', f.get('$Flags', '')))
    if key.startswith('in'):
        return 'Station'
    if 'supercap' in fl:
        return 'Überschwer'
    if 'capital' in fl:
        return 'Zerstörer'
    if 'corvette' in fl:
        return 'Korvette'
    if 'cruiser' in fl or 'awacs' in fl or 'gas miner' in fl:   # Silvio 15.12.2026: radar and gas ships count as cruisers
        return 'Kreuzer'
    if 'repair_rearm' in fl:
        return 'Versorgungsschiff'
    if 'sentrygun' in fl:
        return 'Geschützturm'
    if 'escapepod' in fl:
        return 'Rettungskapsel'
    if 'navbuoy' in fl:
        return 'Boje'
    if 'cargo' in fl:
        return 'Fracht'
    if 'transport' in fl:
        return 'Transporter'
    if 'freighter' in fl:
        return 'Frachter'
    if 'bomber' in fl:
        return 'Bomber'
    if 'fighter' in fl:
        return 'Jäger'
    return 'Sonstiges'


CANON = {}     # lower-case weapon name -> spelling in the weapon table


def canon(n):
    return CANON.get(n.lower(), n)


def subsystems(rec):
    """Five general subsystems with their share of the hull (percent), plus
    the turret weapons the ship carries as standard."""
    gen, turrets = {}, {}
    for s in rec['subs']:
        parts = [p.strip() for p in s['raw'].split(',')]
        nm = parts[0].lower()
        hp = num(parts[1]) if len(parts) > 1 else None
        if nm in ('engines', 'weapons', 'sensors', 'navigation', 'communication'):
            gen[nm] = hp
        for w in s['pb'] + s['sb']:
            w = canon(w)
            turrets[w] = turrets.get(w, 0) + 1
    return gen, turrets


def display_name(n):
    """Silvio, 15.12.2026: the prefix is GTFr, GTCv, GTDr (lower-case last
    letter), never GTFR; only the Colossus has GTVA. The tables mix both."""
    parts = n.split(' ', 1)
    t = parts[0]
    if len(t) >= 4 and ((t[-1] == 'R' and t[-2] in 'FD') or (t[-1] == 'V' and t[-2] == 'C')):
        t = t[:-1] + t[-1].lower()
    return t + (' ' + parts[1] if len(parts) > 1 else '')


def build_ship(key, rec, src, size):
    f = dict(rec['f'])
    if key == 'sdlucifer' and LUCIFER_SHIELD_FS1 is not None:
        f['$Shields'] = str(LUCIFER_SHIELD_FS1)
    kl = klass(key, f)
    vmax = (triple(f.get('$Max Velocity', '')) or [0, 0, 0])[2]
    rot = triple(f.get('$Rotation time', '')) or [None] * 3
    hull = num(f.get('$Hitpoints'))
    sh = num(f.get('$Shields'), 0)
    shield_note = ''
    if kl in NO_SHIELD_CLASSES and key not in SHIELD_EXCEPTION:
        if sh:
            shield_note = 'Tabelle %d, Grundregel: Großkampfschiffe ohne Schilde' % sh
        sh_use = 0
    else:
        sh_use = sh
    gen, turrets = subsystems(rec)
    pb = [canon(x) for x in re.findall(r'"([^"]+)"', f.get('$Default PBanks', ''))]
    sb = [canon(x) for x in re.findall(r'"([^"]+)"', f.get('$Default SBanks', ''))]
    sbcap = [int(x) for x in re.findall(r'\d+', f.get('$SBank Capacity', ''))]
    d = {
        'key': key, 'name': display_name(rec['name']), 'klasse': kl, 'quelle': src,
        'zeichengroesse_m': round(size / SIZE_UPM, 1) if size else None,
        'zeichengroesse_einheiten': round(size, 1) if size else None,
        'original': {
            'laenge_m': num(f.get('+Length')),
            'huelle': hull, 'schild': sh,
            'tempo_m_s': vmax, 'tempo_rueck_m_s': num(f.get('$Rear Velocity')),
            'drehzeit_s': rot,
            'beschl': num(f.get('$Forward accel')), 'bremse': num(f.get('$Forward decel')),
            'daempfung': num(f.get('$Damp')), 'drehdaempfung': num(f.get('$Rotdamp')),
            'waffenenergie': num(f.get('$Max Weapon Eng')), 'energieleistung': num(f.get('$Power Output')),
            'nachbrenner_m_s': (triple(f.get('+Aburn Max Vel', '')) or [0, 0, None])[2] if f.get('$Afterburner', '').upper().startswith('Y') else None,
            # afterburner tank: capacity, burn and recovery per second; decoys aboard
            'nachbrenner_tank': [num(f.get('+Aburn Fuel')), num(f.get('+Aburn Burn Rate')), num(f.get('+Aburn Rec Rate'))]
                if f.get('$Afterburner', '').upper().startswith('Y') else None,
            'gegenmassnahmen': num(f.get('$Countermeasures')),
            'flags': re.findall(r'"([^"]+)"', f.get('$Flags', '')),
            'punkte': num(f.get('$Score')),
        },
        'spiel': {
            'huelle': round(hull * HP_K, 1) if hull else None,
            'schild': round(sh_use * HP_K, 1),
            'schild_hinweis': shield_note,
            'tempo_m_s': round(vmax * SPEED_K, 1),
            # Inertia: the tables call these damp factors (bigger = slower, see the
            # header of ships.tbl); no unit, so they are copied 1:1 and only their
            # ratios matter.
            'traegheit': {'beschleunigung': num(f.get('$Forward accel')), 'bremse': num(f.get('$Forward decel')),
                          'daempfung': num(f.get('$Damp')), 'drehdaempfung': num(f.get('$Rotdamp'))},
            'wendigkeit_rad_s': round(TURN_K * 2 * math.pi / rot[0], 3) if rot[0] and kl != 'Station' else None,   # stations stand still
        },
        'unterbereiche_prozent': gen,
        'standard_primaer': pb, 'standard_sekundaer': sb, 'sekundaer_vorrat': sbcap,
        'standard_tuerme': turrets,
    }
    return d


def conv_weapon(rec, src, mvrange):
    f = rec['f']
    flags = re.findall(r'"([^"]+)"', f.get('$Flags', ''))
    low = [x.lower() for x in flags]
    bt = num(f.get('+Type')) if '$BeamInfo' in f else None
    vel, life = num(f.get('$Velocity')), num(f.get('$Lifetime'))
    dmg = num(f.get('$Damage'))
    wait = num(f.get('$Fire Wait'))
    beam = '$BeamInfo' in f or 'beam' in low
    # Target kinds: proposal from the original flags, to be confirmed.
    if dmg == 0 and 'repair' in rec['name'].lower():
        ziele = 'eigene Schiffe (Reparatur)'
    elif beam and bt == 3 or 'flak' in low:
        ziele = 'Kleinschiffe'
    elif 'huge' in low:
        ziele = 'Großkampfschiffe, Stationen'
    # 'Big Ship' is not a target kind: FreeSpace's Big_only flag means only
    # big ships may arm the weapon (weapon_flags.h). Silvio, 15.12.2026:
    # correct it - such turrets take every target.
    elif 'bomber+' in low:
        ziele = 'Bomber und größer'
    else:
        ziele = 'alle'
    # A beam has no flight: its reach is the table's targeting range, if any.
    # Silvio 15.12.2026: missiles also fly at fighters and bombers.
    if not beam and f.get('$Homing', '').upper().startswith('Y') and 'bomb' not in low:
        ziele = 'alle'
    rng = (mvrange if beam else (vel * life if vel and life else None))
    d = {
        'name': rec['name'], 'quelle': src,
        'art': 'Strahl' if beam else ('Bombe' if 'bomb' in low else ('Rakete' if f.get('$Homing', '').upper().startswith('Y') else 'Geschoss')),
        'original': {
            'schaden': dmg, 'tempo_m_s': vel, 'lebensdauer_s': life, 'feuerpause_s': wait,
            'energie_je_schuss': num(f.get('$Energy Consumed')),
            'faktor_huelle': num(f.get('$Armor Factor')), 'faktor_schild': num(f.get('$Shield Factor')),
            'faktor_unterbereich': num(f.get('$Subsystem Factor')),
            'lenkung': f.get('$Homing'), 'drehzeit_s': num(f.get('+Turn Time')), 'strahl_typ': bt, 'strahl_dauer_s': num(f.get('+Life')) if beam else None,
            'reichweite_tabelle_m': mvrange, 'flags': flags,
            'start_klang': f.get('$LaunchSnd'), 'treffer_klang': f.get('$ImpactSnd'),
            'strahl_klang': f.get('+BeamSound'),
        },
        'spiel': {
            'schaden': round(dmg * HP_K, 1) if dmg is not None else None,
            'tempo_m_s': round(vel * SPEED_K, 1) if vel and not beam else None,
            'reichweite_m': round(rng * SPEED_K, 0) if rng else None,
        },
        'ziele_vorschlag': ziele,
    }
    return d


def main():
    sizes = json.load(open(os.path.join(OUT, 'zeichengroesse_v524.json')))['keys']
    mounts = json.load(open(os.path.join(R, 'hlp_mounts_final.json')))
    ships_t = {k: merge(*[parse(p) for p in v['ships']]) for k, v in SH.items()}
    # STR: its own tables on top of FS2, then FS1 only for ships FS2 lacks.
    ships_t['str'] = merge(parse(SH['fs2']['ships'][0]), *[parse(p) for p in STR_SHIPS])
    w_t = {}
    w_t['fs1'] = merge(*[parse(p) for p in WEAPONS['fs1']])
    w_t['fs2'] = merge(*[parse(p) for p in WEAPONS['fs2']])
    w_t['str'] = merge(parse(WEAPONS['fs2'][0]), *[parse(p) for p in WEAPONS['str']])
    for tb in w_t.values():
        for kk, r in tb.items():
            CANON.setdefault(kk, r['name'])
    mv = {r['name'].lower(): num(r['f'].get('+Weapon Range'))
          for r in parse(T('fs2/tables/mv_root-wep.tbm'))}

    global LUCIFER_SHIELD_FS1
    LUCIFER_SHIELD_FS1 = num(ships_t['fs1']['sd lucifer']['f'].get('$Shields'))
    keys = {k: dict(eras=v['eras'], names=names_for(k, v.get('tags', []))) for k, v in mounts.items()}
    for k, v in EXTRA.items():
        if k in keys:
            keys[k]['names'] += v['names']
            keys[k]['eras'] = sorted(set(keys[k]['eras']) | set(v['eras']))
        else:
            keys[k] = v

    for strand in ('fs1', 'str', 'fs2'):
        ships, gaps = [], []
        for key, v in sorted(keys.items()):
            if strand not in v['eras'] or (strand == 'fs2' and key in NOT_IN_FS2) \
                    or (strand == 'fs1' and key in NOT_IN_FS1):
                continue
            size = (sizes.get(key) or {}).get('draw')
            rec, src = None, None
            order = [strand] if strand != 'str' else ['str', 'fs1']

            def find(names, tables):
                for tb in tables:
                    tbl = ships_t[tb]
                    for n in names:
                        r = tbl.get(n.lower())
                        if r and (r['f'].get('$Hitpoints') is not None or r['f'].get('$Max Velocity')):
                            return r, tb.upper() + '-Tabelle' + ('' if tb == strand else ' (STR hat ihn nicht, Bestätigung offen)')
                return None, None
            # a name fixed for this strand wins over the general names
            if (key, strand) in STRAND_FIRST:
                rec, src = find(STRAND_FIRST[(key, strand)], order)
            if not rec:
                rec, src = find(v['names'], order)
            if not rec:
                gaps.append({'key': key, 'namen': v['names'], 'grund': 'nicht in den Tabellen gefunden'})
                continue
            d = build_ship(key, rec, src, size)
            if d['original']['huelle'] is None:
                gaps.append({'key': key, 'namen': [rec['name']], 'grund': 'Tabelle nennt keine Hülle'})
            ships.append(d)
        weapons = []
        wt = dict(w_t[strand])
        if strand == 'str':   # FS1 weapons STR flies that FS2 does not have
            for kk, r in w_t['fs1'].items():
                if kk not in wt:
                    wt[kk] = dict(r, _src='FS1-Tabelle (STR hat sie nicht, Bestätigung offen)')
        for kk, r in sorted(wt.items()):
            if kk.startswith('default') or r['f'].get('$Velocity') is None:
                continue
            weapons.append(conv_weapon(r, r.get('_src', strand.upper() + '-Tabelle'), mv.get(kk)))
        data = {
            'strang': strand,
            'faktoren': {'tempo_spiel_m_s_je_original_m_s': round(SPEED_K, 4),
                         'wendigkeit': round(TURN_K, 4), 'huelle_schild_schaden': round(HP_K, 4),
                         'spielfeld_breite_m': round(FIELD_W_M, 0), 'einheiten_je_meter': SIZE_UPM},
            'schiffe': ships, 'waffen': weapons, 'luecken': gaps,
        }
        json.dump(data, open(os.path.join(OUT, strand + '.json'), 'w'), ensure_ascii=False, indent=1)
        write_md(strand, data)
        print(strand, len(ships), 'Schiffe', len(weapons), 'Waffen', len(gaps), 'Lücken')


def write_md(strand, data):
    nm = {'fs1': 'FS1', 'str': 'Silent Threat: Reborn', 'fs2': 'FS2 (und freier Bereich)'}[strand]
    L = ['# Datenblätter %s' % nm, '',
         'Erzeugt von `tools/datenblaetter.py` aus den Originaltabellen im Repo. Von Silvio abgenommen am 15.12.2026.', '',
         'Zeichengröße in Metern = Breite, wie das Spiel das Schiff heute zeichnet (nicht maßstabsgetreu). Spielfeld: %d m breit.' % data['faktoren']['spielfeld_breite_m'], '',
         'Umrechnung: Tempo ×%.3f, Wendigkeit ×%.3f, Hülle, Schild und Schaden ×%.3f (ein gemeinsamer Faktor). Die Originalwerte stehen daneben.' % (
             data['faktoren']['tempo_spiel_m_s_je_original_m_s'], data['faktoren']['wendigkeit'], data['faktoren']['huelle_schild_schaden']), '',
         '## Schiffe und Stationen', '',
         '| Schlüssel | Schiff | Klasse | Zeichengröße m | Hülle (Orig.) | Schild | Tempo m/s (Orig.) | Wendigkeit rad/s | Waffenenergie | Standardbewaffnung |',
         '|---|---|---|---|---|---|---|---|---|---|']
    for s in sorted(data['schiffe'], key=lambda x: (x['klasse'], x['name'])):
        o, g = s['original'], s['spiel']
        bew = ', '.join(s['standard_primaer'] + s['standard_sekundaer'])
        if s['standard_tuerme']:
            bew = (bew + '; ' if bew else '') + 'Türme: ' + ', '.join('%s×%d' % (k, v) for k, v in sorted(s['standard_tuerme'].items()))
        sh = '%s%s' % (g['schild'], ' *' if g['schild_hinweis'] else '')
        L.append('| %s | %s | %s | %s | %s (%s) | %s | %s (%s) | %s | %s | %s |' % (
            s['key'], s['name'], s['klasse'], s['zeichengroesse_m'], g['huelle'], o['huelle'], sh,
            g['tempo_m_s'], o['tempo_m_s'], g['wendigkeit_rad_s'], o['waffenenergie'], bew))
    L += ['', '\\* Schild laut Tabelle vorhanden, nach Grundregel 3 aber 0 (Großkampfschiffe ohne Schilde, Lucifer ausgenommen).', '',
          '## Waffen', '',
          '| Waffe | Art | Schaden (Orig.) | Tempo m/s | Reichweite m | Feuerpause s | Energie | Zielarten (Vorschlag) |',
          '|---|---|---|---|---|---|---|---|']
    for w in data['waffen']:
        o, g = w['original'], w['spiel']
        L.append('| %s | %s | %s (%s) | %s | %s | %s | %s | %s |' % (
            w['name'], w['art'], g['schaden'], o['schaden'], g['tempo_m_s'], g['reichweite_m'], o['feuerpause_s'],
            o['energie_je_schuss'], w['ziele_vorschlag']))
    L += ['', '## Lücken (nicht in den Tabellen gefunden, Silvio fragen)', '']
    L += ['- `%s` (%s): %s' % (g['key'], ', '.join(g['namen']) or 'ohne Tabellenname', g['grund']) for g in data['luecken']] or ['- keine']
    open(os.path.join(OUT, strand + '.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')


if __name__ == '__main__':
    main()
