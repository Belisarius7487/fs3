# Muzzle points of the beam turrets, from the original POF models (F188).
# A turret's firing point (POF TGUN) is in the local space of her barrel
# submodel (the one that tips), so the muzzle in the model is the barrel's
# pivot plus that point, turned with the barrel. This writes the points,
# x turned like the pivots in webmodel.py (x = -x), in model units; the
# game divides them by the model head's ext.
#   python3 -I mkmuzzle.py <hull=pof> ... > muzzle.json
# also prints a plausibility check on stderr: how far the point lies along
# the barrel pivot against the reach of the barrel's own vertices.
import sys, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import pof

def main(args, gunsjs):
    import re
    src = open(gunsjs).read()
    out = {}
    for a in args:
        key, path = a.split('=', 1)
        m = pof.read_pof(path)
        mm = re.search(r'\n  ' + key + r':\{"beams":\[(.*?)\]\]', src)
        if not mm:
            print(key, 'no beams in F3D_GUNS', file=sys.stderr); continue
        tis = sorted(set(int(x) for x in re.findall(r',"[^"]+",(\d+)\]', mm.group(1) + ']')))
        res = {}
        for ti in tis:
            if ti >= len(m['turrets']): print(key, ti, 'NO TURRET', file=sys.stderr); continue
            t = m['turrets'][ti]; p = t['points'][0] if t['points'] else None
            if p is None: print(key, ti, 'NO POINT', file=sys.stderr); continue
            n = t['normal']; sub = m['subs'][t['phys']]
            reach = max(((v[0]**2 + v[1]**2 + v[2]**2) ** 0.5 for v in sub['verts']), default=0)
            along = (p[0]**2 + p[1]**2 + p[2]**2) ** 0.5
            res[ti] = [round(-p[0], 3), round(p[1], 3), round(p[2], 3)]
            flag = '' if 0.5*reach <= along <= 1.15*reach + 1 else '  <-- CHECK'
            print('%s ti %d  along %.1f  reach %.1f  pts %d%s' % (key, ti, along, reach, len(t['points']), flag), file=sys.stderr)
        out[key] = res
    json.dump(out, sys.stdout, separators=(',', ':'))

if __name__ == '__main__':
    main(sys.argv[2:], sys.argv[1])
