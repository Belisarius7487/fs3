#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Maps the ships of an original .fs2 mission onto the FS3 field
(GRUNDREGELN.md section 2) and draws a schematic situation map (Lageplan).

    python3 tools/abbildung.py <strang> <mission.fs2> <out-prefix> [Seite=...]

Rule: left/right = the line from the player to the enemy side, up/down = the
height of the original, the cross direction is dropped, one common factor
for all distances (never enlarged), ship sizes stay as in the data sheet.
Prints a table (metres from the field's top left corner) and reports every
pair of hulls that touch. Nothing is guessed: ships whose side is unclear
are listed as 'neutral' and left out of the axis."""
import re, sys, json, math, os
from PIL import Image, ImageDraw, ImageFont

FIELD_W, FIELD_H = 1821.0, 1015.0          # metres (datenblaetter: Spielfeld 1821 m breit; 800x446 units)
MARGIN = 80.0

def load(path):
    return open(path, encoding='latin-1').read().replace('\r\n', '\n')

def sq(s): return re.sub(r'\s+', ' ', s).strip()

def parse(path):
    t = load(path)
    def sec(n):
        m = re.search(r'^#' + n + r'[^\n]*\n(.*?)(?=^#)', t, re.M | re.S)
        return m.group(1) if m else ''
    wings = {}
    for b in re.split(r'\n(?=\$Name:)', sec('Wings')):
        n = re.search(r'\$Name:\s*(.*)', b)
        if not n: continue
        cue = sq(re.search(r'\$Arrival Cue:(.*?)\$Departure Location', b, re.S).group(1))
        for s in re.findall(r'"([^"]+)"', re.search(r'\$Ships:\s*\((.*?)\n\)', b, re.S).group(1)):
            wings[s] = (n.group(1), cue)
    ships = []
    for b in re.split(r'\n(?=\$Name:)', sec('Objects')):
        g = lambda k: (re.search(r'\$' + k + r':\s*(.*)', b) or [0, ''])[1].strip()
        if not g('Class'): continue
        nm = g('Name').split('\t')[0].strip()
        pos = [float(v) for v in g('Location').split(',')]
        ori = re.search(r'\$Orientation:\s*(.*)\n\s*(.*)\n\s*(.*)', b)
        fwd = [float(v) for v in ori.group(3).split(',')] if ori else [0, 0, 1]
        ac = re.search(r'\$Arrival Cue:(.*?)\$Departure Location', b, re.S)
        ships.append(dict(name=nm, cls=g('Class').split('#')[0].strip(), team=g('Team'), pos=pos, fwd=fwd,
                          wing=wings.get(nm, ('', ''))[0],
                          cue=wings[nm][1] if nm in wings else (sq(ac.group(1)) if ac else '')))
    way = {}
    wsec = sec('Waypoints')
    for b in re.split(r'\n(?=\$Name:)', wsec):
        n = re.search(r'\$Name:\s*(.*)', b)
        if n and '$List' in b:
            way[n.group(1).strip()] = [[float(v) for v in m.split(',')] for m in re.findall(r'\(\s*(-?[\d.]+,\s*-?[\d.]+,\s*-?[\d.]+)\s*\)', b)]
    nodes = [dict(name=(re.search(r'\$Jump Node Name:\s*(.*)', b) or [0, 'node'])[1].strip(), pos=[float(v) for v in re.search(r'\$Jump Node:\s*(.*)', b).group(1).split(',')])
             for b in re.split(r'\n(?=\$Jump Node:)', wsec) if b.startswith('$Jump Node:')]
    return ships, way, nodes

def side_of(s, override):
    if s['name'] in override: return override[s['name']]
    if s['wing'] in override: return override[s['wing']]
    c = s['cls']
    if s['team'] == 'Friendly' or c.startswith(('GTF', 'GTB')): return 'friend'
    if c.startswith(('PVF ', 'PVB', 'SF', 'SB', 'PVC', 'PVD', 'SC', 'SD')) and not c.startswith('PVFr'): return 'foe'
    if s['team'] == 'Hostile': return 'foe'
    return 'neutral'

def main():
    strang, path, outp = sys.argv[1:4]
    clamp = '--begrenzen' in sys.argv      # Silvio 15.12.2026 (M5): factor from the along-axis range only, height clamped at the field edge
    override = dict(a.split('=') for a in sys.argv[4:] if '=' in a)
    sheets = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'datenblaetter', strang + '.json')))
    size = {}
    for x in sheets['schiffe']: size.setdefault(x['name'], x['zeichengroesse_m'])
    ships, way, nodes = parse(path)
    P = next(s for s in ships if s['name'] == 'Alpha 1')
    foes = [s for s in ships if side_of(s, override) == 'foe']
    ex = sum(s['pos'][0] for s in foes) / len(foes) - P['pos'][0]
    ez = sum(s['pos'][2] for s in foes) / len(foes) - P['pos'][2]
    L = math.hypot(ex, ez); ax, az = ex / L, ez / L
    for s in ships:
        s['p'] = (s['pos'][0] - P['pos'][0]) * ax + (s['pos'][2] - P['pos'][2]) * az
        s['h'] = s['pos'][1]
        s['side'] = side_of(s, override)
        s['L'] = size.get(s['cls'])
    def pp(q): return (q[0] - P['pos'][0]) * ax + (q[2] - P['pos'][2]) * az
    pts = [q for l in way.values() for q in l] + [n['pos'] for n in nodes]
    allp = [s['p'] for s in ships] + [pp(q) for q in pts]
    allh = [s['h'] for s in ships] + [q[1] for q in pts]
    pmin, pmax = min(allp), max(allp)
    hmin, hmax = min(allh), max(allh)
    kx = (FIELD_W - 2 * MARGIN) / max(pmax - pmin, 1)
    ky = (FIELD_H - 2 * MARGIN) / max(hmax - hmin, 1)
    k = min(1.0, kx) if clamp else min(1.0, kx, ky)
    hm = P['h'] if clamp else (hmin + hmax) / 2
    for s in ships:
        s['X'] = MARGIN + (s['p'] - pmin) * k if k == kx or k == 1.0 and False else (FIELD_W - (pmax - pmin) * k) / 2 + (s['p'] - pmin) * k
        s['Y'] = FIELD_H / 2 - (s['h'] - hm) * k
        s['clamped'] = clamp and not (40 <= s['Y'] <= FIELD_H - 40)
        if clamp: s['Y'] = min(max(s['Y'], 40), FIELD_H - 40)
        nx = s['fwd'][0] * ax + s['fwd'][2] * az; ny = -s['fwd'][1]
        s['nose'] = math.atan2(ny, nx)
    def mp(q):
        X = (FIELD_W - (pmax - pmin) * k) / 2 + (pp(q) - pmin) * k
        Y = FIELD_H / 2 - (q[1] - hm) * k
        return X, (min(max(Y, 40), FIELD_H - 40) if clamp else Y)
    wmap = {n: [mp(q) for q in l] for n, l in way.items()}
    nmap = [(n['name'],) + mp(n['pos']) for n in nodes]
    print(f"axis {ax:.2f},{az:.2f}  range along {pmax-pmin:.0f} m, height {hmax-hmin:.0f} m, factor {k:.3f} (x-limit {kx:.3f}, height-limit {ky:.3f})")
    for s in ships:
        print(f"{s['name']:<22}{s['cls']:<14}{s['side']:<8} X {s['X']:7.0f} Y {s['Y']:6.0f}  L {s['L']}  {s['wing']}")
    for n, l in wmap.items(): print('WEG', n, ' '.join(f'({x:.0f},{y:.0f})' for x, y in l))
    for n, x, y in nmap: print('KNOTEN', n, f'({x:.0f},{y:.0f})')
    # touching hulls
    for i, a in enumerate(ships):
        for b in ships[i + 1:]:
            if a['L'] and b['L'] and math.hypot(a['X'] - b['X'], a['Y'] - b['Y']) < (a['L'] + b['L']) / 2 and a['L'] > 30 and b['L'] > 30:
                print('TOUCH', a['name'], b['name'])
    # picture
    sc = 0.7; W, H = int(FIELD_W * sc) + 40, int(FIELD_H * sc) + 40
    im = Image.new('RGB', (W, H), '#0b0f17'); d = ImageDraw.Draw(im)
    d.rectangle([20, 20, 20 + FIELD_W * sc, 20 + FIELD_H * sc], outline='#5a6478')
    col = {'friend': '#4fd27a', 'foe': '#ff5a5a', 'neutral': '#d8c24a'}
    for n, l in wmap.items():
        pts2 = [(20 + x * sc, 20 + y * sc) for x, y in l]
        d.line(pts2, fill='#6a7aa8', width=1)
        for (x, y), i in zip(pts2, range(1, 99)): d.ellipse([x - 3, y - 3, x + 3, y + 3], outline='#6a7aa8'); d.text((x + 4, y - 12), f'{n[:12]} {i}', fill='#6a7aa8')
    for n, x, y in nmap:
        d.ellipse([20 + x * sc - 25, 20 + y * sc - 25, 20 + x * sc + 25, 20 + y * sc + 25], outline='#00ff00'); d.text((20 + x * sc - 20, 20 + y * sc - 40), n, fill='#7fff7f')
    for s in sorted(ships, key=lambda s: -(s['L'] or 10)):
        r = max((s['L'] or 14) / 2, 5) * sc
        cx, cy = 20 + s['X'] * sc, 20 + s['Y'] * sc
        late = s['cue'] not in ('( true )', '( false )') and s['name'] != 'Alpha 1'
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col[s['side']], width=2 if not late else 1)
        d.line([cx, cy, cx + math.cos(s['nose']) * (r + 8), cy + math.sin(s['nose']) * (r + 8)], fill=col[s['side']], width=2)
        if s['name'] == 'Alpha 1': d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill='white')
        d.text((cx + r + 3, cy - 6), s['name'] + (' *' if late else '') + (' ^' if s.get('clamped') else ''), fill='#c8d0e0')
    d.text((20, H - 16), f"{os.path.basename(path)}  field {FIELD_W:.0f} x {FIELD_H:.0f} m, factor {k:.3f}   (* = comes later by jump)", fill='#c8d0e0')
    im.save(outp + '.png')
    json.dump([{k: v for k, v in s.items() if k in ('name', 'cls', 'side', 'X', 'Y', 'nose', 'L', 'wing', 'cue')} for s in ships],
              open(outp + '.json', 'w'), indent=1)

main()
