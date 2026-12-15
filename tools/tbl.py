"""Minimal reader for FreeSpace .tbl/.tbm table files (ships, weapons).

Each record starts at "$Name:". Fields are kept as raw strings, first
occurrence wins. Turret subsystems keep their own default weapon banks
(indented "$Default PBanks" lines after a "$Subsystem" line).
"""
import re


def strip_comment(line):
    out = []
    q = False
    for ch in line:
        if ch == '"':
            q = not q
        if ch == ';' and not q:
            break
        out.append(ch)
    return ''.join(out)


def parse(path):
    recs = []
    cur = None
    txt = open(path, encoding='latin-1').read().replace('\r', '')
    for raw in txt.split('\n'):
        l = strip_comment(raw).strip()
        if not l:
            continue
        m = re.match(r'^([$+@][^:]+):\s*(.*)$', l)
        if not m:
            continue
        k, v = m.group(1).strip(), m.group(2).strip()
        if k == '$Name':
            cur = {'name': v.lstrip('@').strip(), 'f': {}, 'subs': []}
            recs.append(cur)
            continue
        if cur is None:
            continue
        if k == '$Subsystem':
            cur['subs'].append({'raw': v, 'pb': [], 'sb': []})
            continue
        # after the first $Subsystem line, default banks belong to that turret
        # (FS2 indents them, FS1 does not)
        if k in ('$Default PBanks', '$Default SBanks') and cur['subs']:
            cur['subs'][-1]['pb' if 'P' in k else 'sb'] = re.findall(r'"([^"]+)"', v)
            continue
        cur['f'].setdefault(k, v)
    return recs


def merge(base, *overlays):
    """Overlay later tables onto earlier ones by ship/weapon name (case
    insensitive); a field in an overlay replaces the base value."""
    out = {}
    for r in base:
        out[r['name'].lower()] = r      # a later record of the same name wins
    for ov in overlays:
        for r in ov:
            key = r['name'].lower()
            if key in out:
                out[key]['f'].update(r['f'])
                if r['subs'] and not out[key]['subs']:
                    out[key]['subs'] = r['subs']
            else:
                out[key] = r
    return out
