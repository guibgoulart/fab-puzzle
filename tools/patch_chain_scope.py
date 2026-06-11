# One-shot patch: split banished pool into turn-scoped (ban) and chain-scoped
# (banc, Bonds fetches) in katsu_sim.py. Chain close expires banc.
import io

src = io.open('katsu_sim.py', encoding='utf-8').read()
n0 = src

REPL = [
    ('''            s["faa"], s["kod"], s["low"], s["disc"], s["strap"], s["boots"],
            tuple(sorted(s["hand"])), s["ars"], tuple(sorted(s["ban"])),''',
     '''            s["faa"], s["kod"], s["low"], s["disc"], s["strap"], s["boots"],
            tuple(sorted(s["hand"])), s["ars"], tuple(sorted(s["ban"])),
            tuple(sorted(s["banc"])),'''),

    ('''        n = {**s, "hand": list(s["hand"]), "ban": list(s["ban"]),
             "pitchz": list(s["pitchz"]), "bud": dict(s["bud"]),
             "seen": set(s["seen"]), "log": list(s["log"])}
        n.update(kw)
        return n''',
     '''        n = {**s, "hand": list(s["hand"]), "ban": list(s["ban"]), "banc": list(s["banc"]),
             "pitchz": list(s["pitchz"]), "bud": dict(s["bud"]),
             "seen": set(s["seen"]), "log": list(s["log"])}
        n.update(kw)
        return n'''),

    ('''            n["last"] = None
            n["link"] = 0
            n["seen"] = set()''',
     '''            n["last"] = None
            n["link"] = 0
            n["seen"] = set()
            n["banc"] = []  # Bonds fetches expire (they were "this combat chain")'''),

    ('''        n = clone(strap=0, disc=2, last=None, link=0, seen=set())''',
     '''        n = clone(strap=0, disc=2, last=None, link=0, seen=set(), banc=[])'''),

    ('''    zones += [(c, "ban") for c in set(s["ban"])]''',
     '''    zones += [(c, "ban") for c in set(s["ban"])]
    zones += [(c, "banc") for c in set(s["banc"])]'''),

    ('''        elif zone == "ars":
            base0["ars"] = None
        else:
            base0["ban"].remove(code)''',
     '''        elif zone == "ars":
            base0["ars"] = None
        elif zone == "banc":
            base0["banc"].remove(code)
        else:
            base0["ban"].remove(code)'''),

    ('"hand": list(base0["hand"]), "ban": list(base0["ban"]),',
     '"hand": list(base0["hand"]), "ban": list(base0["ban"]), "banc": list(base0["banc"]),'),
    ('"hand": list(base["hand"]), "ban": list(base["ban"]),',
     '"hand": list(base["hand"]), "ban": list(base["ban"]), "banc": list(base["banc"]),'),
    ('"hand": list(v["hand"]) + [t], "ban": list(v["ban"]),',
     '"hand": list(v["hand"]) + [t], "ban": list(v["ban"]), "banc": list(v["banc"]),'),
    ('"hand": list(v["hand"]), "ban": list(v["ban"]) + [fe],',
     '"hand": list(v["hand"]), "ban": list(v["ban"]), "banc": list(v["banc"]) + [fe],'),
    ('''                    v = {**v, "hand": [c for c in v["hand"] if c == "H_b"],
                         "ban": list(v["ban"]), "pitchz": list(v["pitchz"]),''',
     '''                    v = {**v, "hand": [c for c in v["hand"] if c == "H_b"],
                         "ban": list(v["ban"]), "banc": list(v["banc"]), "pitchz": list(v["pitchz"]),'''),
    ('''                v = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]),
                     "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),''',
     '''                v = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]), "banc": list(v["banc"]),
                     "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),'''),
    ('''                    h0 = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]),
                          "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),''',
     '''                    h0 = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]), "banc": list(v["banc"]),
                          "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),'''),
    ('"hand": list(h["hand"]), "ban": list(h["ban"]) + [pick],',
     '"hand": list(h["hand"]), "ban": list(h["ban"]) + [pick], "banc": list(h["banc"]),'),
    ('"hand": list(h["hand"]) + [d], "ban": list(h["ban"]),',
     '"hand": list(h["hand"]) + [d], "ban": list(h["ban"]), "banc": list(h["banc"]),'),
    ('"hand": list(h["hand"]), "ban": list(h["ban"]) + [d],',
     '"hand": list(h["hand"]), "ban": list(h["ban"]) + [d], "banc": list(h["banc"]),'),
    ('''                            h2 = {**h, "hand": list(h["hand"]) + ["Lord_b"] * nL,
                                  "ban": list(h["ban"]), "pitchz": list(h["pitchz"]),''',
     '''                            h2 = {**h, "hand": list(h["hand"]) + ["Lord_b"] * nL,
                                  "ban": list(h["ban"]), "banc": list(h["banc"]), "pitchz": list(h["pitchz"]),'''),
    ('''            n = {**base, "hand": list(base["hand"]), "ban": list(base["ban"]), "banc": list(base["banc"]),
                 "pitchz": list(base["pitchz"]), "bud": dict(base["bud"]),
                 "seen": set(base["seen"]), "log": list(base["log"]),
                 "R": newR, "ap": s["ap"] - 1, "kod": s["kod"] - 1}''',
     '''            n = {**base, "hand": list(base["hand"]), "ban": list(base["ban"]), "banc": list(base["banc"]),
                 "pitchz": list(base["pitchz"]), "bud": dict(base["bud"]),
                 "seen": set(base["seen"]), "log": list(base["log"]),
                 "R": newR, "ap": s["ap"] - 1, "kod": s["kod"] - 1}'''),
    ('k = len(s["hand"]) + len(s["ban"]) + (1 if s["ars"] else 0) + s["kod"] + 7',
     'k = len(s["hand"]) + len(s["ban"]) + len(s["banc"]) + (1 if s["ars"] else 0) + s["kod"] + 7'),
    ('plays_left = len(s["hand"]) + len(s["ban"]) + (1 if s["ars"] else 0) + s["kod"] + 5',
     'plays_left = len(s["hand"]) + len(s["ban"]) + len(s["banc"]) + (1 if s["ars"] else 0) + s["kod"] + 5'),
    ('faa=False, kod=2, low=0, hand=hand, ars=a, ban=[], pitchz=[],',
     'faa=False, kod=2, low=0, hand=hand, ars=a, ban=[], banc=[], pitchz=[],'),
]

missed = []
for old, new in REPL:
    if old not in src:
        missed.append(old[:60])
    src = src.replace(old, new)

io.open('katsu_sim.py', 'w', encoding='utf-8').write(src)
print("patched; missed:", len(missed))
for m in missed:
    print("  MISS:", m)
