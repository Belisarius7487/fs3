# Turret mounts of a hull, from the original POF and the ship table (STR round 4,
# the PVI Karnak). Writes one F3D_GUNS line and the mount-data entry.
#   python3 mkguns.py <key> <pof> <ships.tbl> '<ship name in the table>' facing
# Coordinates as mkdocks.py: x along her length, y down, d across, all as a
# share of half her drawn length; normals like the dock normals.
import sys, re, json
import numpy as np
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import pof, webmodel
from mkdocks import hull_points

def table_banks(tbl, ship):
    txt = open(tbl, encoding='utf-8', errors='replace').read()
    i = txt.index('$Name: ' + ship)
    j = txt.find('\n$Name:', i + 10)
    blk = txt[i:j if j > 0 else None]
    out = {}
    for mm in re.finditer(r'\$Subsystem:\s*(turret\d+)[^\n]*\n\s*\$Default (P|S)Banks:\s*\(\s*"([^"]+)"', blk):
        out[mm.group(1).lower()] = (mm.group(2), mm.group(3))
    return out

def main():
    key, path, tbl, ship = sys.argv[1:5]
    facing = sys.argv[5] if len(sys.argv) > 5 else 'right'
    sg = -1 if facing == 'left' else 1
    m = pof.read_pof(path)
    P, lo, hi = hull_points(m)
    c = (lo + hi) / 2; half = (hi[2] - lo[2]) / 2
    banks = table_banks(tbl, ship)
    prim, sec = [], []
    for ti, t in enumerate(m['turrets']):
        nm = m['subs'][t['phys']]['name'].lower()
        if nm not in banks: nm = m['subs'][t['sub']]['name'].lower()
        if nm not in banks: print('no bank for', nm, file=sys.stderr); continue
        kind, wpn = banks[nm]
        ox, oy, oz = webmodel.chain_offset(m['subs'], t['phys'])
        p0 = t['points'][0] if t['points'] else (0, 0, 0)
        v = (-(ox + p0[0]), oy + p0[1], oz + p0[2])
        n = t['normal']
        q = [round(float(sg*(v[2]-c[2])/half), 3), round(float(-(v[1]-c[1])/half), 3), round(float((v[0]-c[0])/half), 3),
             round(float(sg*n[2]), 2), round(float(-n[1]), 2), round(float(-n[0]), 2), wpn, ti]
        (prim if kind == 'P' else sec).append(q)
    print('  %s:%s' % (key, json.dumps({'primary': prim, 'secondary': sec}, separators=(',', ':'))))
    print(json.dumps({'facing': facing, 'm3d': {'len': round(float(hi[2]-lo[2]), 2),
        'size': [round(float(hi[2]-lo[2]), 2), round(float(hi[1]-lo[1]), 2), round(float(hi[0]-lo[0]), 2)]}}), file=sys.stderr)
main()
