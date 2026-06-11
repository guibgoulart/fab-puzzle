# -*- coding: utf-8 -*-
"""
Otimizador de turno ideal de Katsu, the Wanderer (Flesh and Blood, CC).
v3 — inclui The Hunted / Rosetta / Super Slam / Compendium of Rathe:
Retrace the Past, Become the Bottle, Fluster Fist, Gustwave of the Second Wind,
Tempest Palm Gustwave, Breeze Rider Boots (go again turn-wide p/ cartas com combo).

Modelo: 1 turno, oponente não defende, todos os ataques acertam; mão 4 + arsenal;
cemitério/deck pré-arranjados (Rushing River organiza o topo → reveals/compras
tratados como escolha); máx. 3 cópias por carta única (nome+pitch), orçamento
global compartilhado entre zonas. Recursos: pitch r=1/y=2/b=3, excesso flutua.
Action não-ataque fecha a corrente. Combo olha o ÚLTIMO ataque da corrente
(cartas que "ganham nome" — Retrace/Become — mudam esse nome).
Uso: python katsu_sim.py [deep [seed]] [wide]
"""

import sys
sys.setrecursionlimit(100000)

CARDS = {
    "S_r":    dict(cost=2, pitch=1, power=5, combo=False, ga=True,  name="Surging Strike"),
    "W_r":    dict(cost=0, pitch=1, power=3, combo=True,  ga=False, name="Whelming Gustwave"),
    "W_y":    dict(cost=0, pitch=2, power=2, combo=True,  ga=False, name="Whelming Gustwave"),
    "D_r":    dict(cost=1, pitch=1, power=3, combo=True,  ga=True,  name="Descendent Gustwave"),
    "D_y":    dict(cost=1, pitch=2, power=2, combo=True,  ga=True,  name="Descendent Gustwave"),
    "B_r":    dict(cost=2, pitch=1, power=4, combo=True,  ga=False, name="Bonds of Ancestry"),
    # Bonds of Ancestry yellow (OUT057) / blue (OUT058): BANNED in CC (2024-07-08)
    "Mug_y":  dict(cost=1, pitch=2, power=4, combo=True,  ga=False, name="Mugenshi: RELEASE"),
    "Lord_b": dict(cost=0, pitch=3, power=2, combo=True,  ga=False, name="Lord of Wind"),
    "Dish_b": dict(cost=0, pitch=3, power=2, combo=True,  ga=False, name="Dishonor"),
    "H_b":    dict(cost=0, pitch=3, power=None, combo=False, ga=True, name="Ancestral Harmony"),
    "T_r":    dict(cost=1, pitch=1, power=5, combo=False, ga=True,  name="Torrent of Tempo"),
    "RR_r":   dict(cost=0, pitch=1, power=3, combo=True,  ga=False, name="Rushing River"),
    "FF_y":   dict(cost=0, pitch=2, power=1, combo=True,  ga=False, name="Flood of Force"),
    "BT_y":   dict(cost=1, pitch=2, power=2, combo=True,  ga=False, name="Break Tide"),
    # --- novas ---
    # Retrace the Past (HNT249, majestic, só azul): combo (Gustwave foi o último
    # ataque): nomeia uma carta -> ESTA ganha esse nome, +2 e go again
    "RT_b":   dict(cost=0, pitch=3, power=2, combo=True,  ga=False, name="Retrace the Past"),
    # Become the Bottle (PEN, amarela): ao atacar, copia o NOME de uma carta na
    # corrente. Go again. (sem palavra-chave combo!)
    "BtB_y":  dict(cost=0, pitch=2, power=2, combo=False, ga=True,  name="Become the Bottle"),
    # Gustwave of the Second Wind (ROS245, majestic): combo (após Surging): go again
    "GSW_r":  dict(cost=0, pitch=1, power=4, combo=True,  ga=False, name="Gustwave of the Second Wind"),
    # Tempest Palm Gustwave (SUP246, majestic): combo (após Surging): +2;
    # se jogada no elo 3+ da corrente: go again
    "TPG_r":  dict(cost=0, pitch=1, power=3, combo=True,  ga=False, name="Tempest Palm Gustwave"),
    # Fluster Fist (WTR): combo (se "Open the Center" foi o último ataque):
    # +1 por ataque que já acertou nesta corrente
    "FFist_r": dict(cost=0, pitch=1, power=4, combo=True, ga=False, name="Fluster Fist"),
    "FFist_y": dict(cost=0, pitch=2, power=3, combo=True, ga=False, name="Fluster Fist"),
    "FFist_b": dict(cost=0, pitch=3, power=2, combo=True, ga=False, name="Fluster Fist"),
}
XTARGET_NAMES = {"Surging Strike", "Whelming Gustwave", "Mugenshi: RELEASE"}
NAME_CHOICES = ["Open the Center", "Surging Strike", "Rushing River",
                "Whelming Gustwave", "Mugenshi: RELEASE"]


def combo_ok(code, last):
    if not last:
        return False
    n = CARDS[code]["name"]
    if n in ("Whelming Gustwave", "Descendent Gustwave", "Gustwave of the Second Wind",
             "Tempest Palm Gustwave"):
        return last == "Surging Strike"
    if n in ("Bonds of Ancestry", "Retrace the Past"):
        return "Gustwave" in last
    if n == "Mugenshi: RELEASE":
        return last == "Whelming Gustwave"
    if n == "Lord of Wind":
        return last == "Mugenshi: RELEASE"
    if n == "Dishonor":
        return last == "Bonds of Ancestry"
    if n == "Rushing River":
        return last == "Torrent of Tempo"
    if n in ("Flood of Force", "Break Tide"):
        return last in ("Rushing River", "Flood of Force")
    if n == "Fluster Fist":
        return last == "Open the Center"
    return False


def combo_power_bonus(code, link):
    n = CARDS[code]["name"]
    if n in ("Whelming Gustwave", "Mugenshi: RELEASE", "Rushing River"):
        return 1
    if n in ("Descendent Gustwave", "Dishonor", "Retrace the Past", "Tempest Palm Gustwave"):
        return 2
    if n in ("Flood of Force", "Break Tide"):
        return 3
    if n == "Fluster Fist":
        return link - 1          # ataques que já acertaram (todos acertam)
    return 0


def effective_cost(code, combo):
    c = CARDS[code]["cost"]
    n = CARDS[code]["name"]
    if combo and n == "Bonds of Ancestry":
        c -= 2
    if combo and n == "Descendent Gustwave":
        c -= 1
    return max(0, c)


def has_ga(code, combo, boots, link):
    if CARDS[code]["ga"]:
        return True
    if boots and CARDS[code]["combo"]:       # Breeze Rider Boots destruída
        return True
    n = CARDS[code]["name"]
    if n == "Tempest Palm Gustwave" and link >= 3:
        return True
    return combo and n in ("Whelming Gustwave", "Bonds of Ancestry", "Mugenshi: RELEASE",
                           "Rushing River", "Flood of Force", "Retrace the Past",
                           "Gustwave of the Second Wind")


BEST = {"dmg": -1, "log": None}
NODES = [0]
SEEN = {}
HEADCFG = "mask"

DRAW_CANDIDATES = ["S_r", "W_r", "W_y", "B_r", "FFist_r", "FFist_y", "RT_b",
                   "FF_y", "Dish_b", "GSW_r"]
PICK_CHOICES = ["B_r", "W_r", "FF_y", "RT_b", "FFist_r", "GSW_r", "TPG_r", "Mug_y"]
TRIGGER_CHOICES = [("D_y", "D_r"), ("W_y", "W_r"), ("FFist_y", "FFist_r"),
                   ("Dish_b", "Dish_b"), ("RT_b", "RT_b"), ("GSW_r", "GSW_r"),
                   ("Mug_y", "Mug_y"), ("B_r", "B_r"), ("TPG_r", "TPG_r")]
FF_TUTOR = ["FF_y", "B_r", "FFist_r", "FFist_y", "RT_b", "W_r", "Mug_y", "Dish_b",
            "Lord_b", "GSW_r", "TPG_r"]
LYNX_CHOICES = ["RT_b", "FFist_b", "FF_y", "Dish_b", "Lord_b", "BT_y", "W_y"]
if "wide" in sys.argv:
    DRAW_CANDIDATES += ["FFist_y", "GSW_r", "TPG_r", "Mug_y", "Lord_b", "BT_y", "W_y", "D_r", "T_r", "RR_r"]


def key_of(s):
    return (s["R"], s["ap"], s["harmony"], s["last"], s["link"], s["mask"],
            s["faa"], s["kod"], s["low"], s["disc"], s["strap"], s["boots"],
            tuple(sorted(s["hand"])), s["ars"], tuple(sorted(s["ban"])),
            tuple(sorted(s["banc"])),
            any(CARDS[c]["cost"] == 0 for c in s["pitchz"]),
            tuple(sorted(s["seen"])), tuple(sorted(s["bud"].items())))


def ubound(s):
    """Limite otimista do dano restante: cada jogada futura como Fluster em elos
    crescentes (7 + elo) — generoso mas finito."""
    k = len(s["hand"]) + len(s["ban"]) + len(s["banc"]) + (1 if s["ars"] else 0) + s["kod"] + 7
    L = s["link"]
    return s["dmg"] + k * (L + 8) + k * (k + 1) // 2


def successors(s):
    succ = []

    def clone(**kw):
        n = {**s, "hand": list(s["hand"]), "ban": list(s["ban"]), "banc": list(s["banc"]),
             "pitchz": list(s["pitchz"]), "bud": dict(s["bud"]),
             "seen": set(s["seen"]), "log": list(s["log"])}
        n.update(kw)
        return n

    # Harmony primeiro (dominância)
    if "H_b" in s["hand"]:
        for pick in PICK_CHOICES + [None]:
            n = clone()
            n["hand"].remove("H_b")
            n["harmony"] += 1
            n["last"] = None
            n["link"] = 0
            n["seen"] = set()
            n["banc"] = []  # Bonds fetches expire (they were "this combat chain")
            if pick and n["bud"].get(pick, 0) >= 1:
                n["bud"][pick] -= 1
                n["ban"].append(pick)
                n["log"].append(f"  -- Harmony #{n['harmony']}; topo banido: {pick}")
            elif pick:
                continue
            else:
                n["log"].append(f"  -- Harmony #{n['harmony']}")
            succ.append(n)
        return succ

    def payments(base, cost):
        outs = []
        if base["R"] >= cost:
            outs.append((None, base["R"] - cost))
        sn = set()
        for c in base["hand"]:
            if c in sn or c == "H_b":
                continue
            sn.add(c)
            pv = CARDS[c]["pitch"]
            if base["R"] + pv >= cost:
                outs.append((c, base["R"] + pv - cost))
        return outs

    zones = [(c, "hand") for c in set(s["hand"])]
    if s["ars"]:
        zones.append((s["ars"], "ars"))
    zones += [(c, "ban") for c in set(s["ban"])]
    zones += [(c, "banc") for c in set(s["banc"])]

    for code, zone in zones:
        if CARDS[code]["power"] is None:
            continue
        combo = combo_ok(code, s["last"]) and CARDS[code]["combo"]
        nm = CARDS[code]["name"]
        basecost = effective_cost(code, combo)
        disc_opts = [min(2, basecost)] if s["disc"] else [0]  # desconto pendente é obrigatório
        base0 = clone()
        if zone == "hand":
            base0["hand"].remove(code)
        elif zone == "ars":
            base0["ars"] = None
        elif zone == "banc":
            base0["banc"].remove(code)
        else:
            base0["ban"].remove(code)
        for du in disc_opts:
          cost = basecost - du
          base = {**base0, "hand": list(base0["hand"]), "ban": list(base0["ban"]), "banc": list(base0["banc"]),
                  "pitchz": list(base0["pitchz"]), "bud": dict(base0["bud"]),
                  "seen": set(base0["seen"]), "log": list(base0["log"]),
                  "disc": 0 if du else s["disc"]}
          if du:
              base["log"].append(f"     [Cross Strap] -{du} em {code}")
          for pitched, newR in payments(base, cost):
            n = {**base, "hand": list(base["hand"]), "ban": list(base["ban"]), "banc": list(base["banc"]),
                 "pitchz": list(base["pitchz"]), "bud": dict(base["bud"]),
                 "seen": set(base["seen"]), "log": list(base["log"]),
                 "R": newR, "ap": s["ap"] - 1}
            if pitched:
                n["hand"].remove(pitched)
                n["pitchz"].append(pitched)
            n["link"] += 1
            variants = [n]
            # Flood of Force: revela topo -> carta com combo p/ mão
            if nm == "Flood of Force" and combo:
                vs = []
                for v in variants:
                    for t in FF_TUTOR:
                        if v["bud"].get(t, 0) >= 1:
                            v2 = {**v, "hand": list(v["hand"]) + [t], "ban": list(v["ban"]), "banc": list(v["banc"]),
                                  "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),
                                  "seen": set(v["seen"]), "log": list(v["log"])}
                            v2["bud"][t] -= 1
                            v2["log"].append(f"     [Flood] revela {t} -> mão")
                            vs.append(v2)
                if not vs:
                    continue
                variants = vs
            # Bonds: gatilho de busca (SÓ com o combo ativo — o gatilho é parte do combo!)
            if nm == "Bonds of Ancestry" and combo:
                vs = []
                for v in variants:
                    vs.append(v)
                    for gy, fe in TRIGGER_CHOICES:
                        need = 2 if fe == gy else 1
                        if v["bud"].get(gy, 0) >= 1 and v["bud"].get(fe, 0) >= need:
                            v2 = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]), "banc": list(v["banc"]) + [fe],
                                  "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),
                                  "seen": set(v["seen"]), "log": list(v["log"])}
                            v2["bud"][gy] -= 1
                            v2["bud"][fe] -= 1
                            v2["log"].append(f"     [Bonds] fardo {gy} -> busca {fe}")
                            vs.append(v2)
                variants = vs
            for v in variants:
                xval = 0
                if nm == "Lord of Wind" and combo:
                    extra = sum(CARDS[c]["pitch"] for c in v["hand"] if c != "H_b")
                    xres = sum(q for cc, q in v["bud"].items()
                               if CARDS[cc]["name"] in XTARGET_NAMES)
                    xval = min(v["R"] + extra, xres)
                    v = {**v, "hand": [c for c in v["hand"] if c == "H_b"],
                         "ban": list(v["ban"]), "banc": list(v["banc"]), "pitchz": list(v["pitchz"]),
                         "bud": dict(v["bud"]), "seen": set(v["seen"]),
                         "log": list(v["log"]), "R": v["R"] + extra - xval}
                p = CARDS[code]["power"] + (combo_power_bonus(code, v["link"]) if combo else 0)
                if nm == "Lord of Wind":
                    p = CARDS[code]["power"] + xval
                if CARDS[code]["combo"]:
                    p += v["harmony"]
                if CARDS[code]["power"] <= 2:
                    if v["low"] == 1:
                        p += 1  # Tiger Stripe Shuko
                    v = {**v, "low": v["low"] + 1}
                v = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]), "banc": list(v["banc"]),
                     "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),
                     "seen": set(v["seen"]), "log": list(v["log"])}
                v["dmg"] += p
                v["log"].append(
                    f"  {code}{' COMBO' if combo else ''}"
                    f"{' X=' + str(xval) if nm == 'Lord of Wind' and combo else ''}: {p} (tot {v['dmg']})")
                # nome final do ataque na corrente
                name_opts = [nm]
                if nm == "Retrace the Past" and combo:
                    name_opts = NAME_CHOICES
                if nm == "Become the Bottle":
                    name_opts = sorted(v["seen"]) or [nm]
                hits_all = []
                for fname in name_opts:
                    h0 = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]), "banc": list(v["banc"]),
                          "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),
                          "seen": set(v["seen"]), "log": list(v["log"]), "last": fname}
                    h0["seen"].add(fname)
                    if fname != nm:
                        h0["log"].append(f"     [{code}] ganha o nome \"{fname}\"")
                    hits_all.append(h0)
                expanded = []
                for h in hits_all:
                    # Breeze Rider Boots: destruída no 1º hit (go again turn-wide p/ combo)
                    if not h["boots"]:
                        h["boots"] = True
                        h["log"].append("     [Breeze Rider Boots] destruída: cartas com combo têm go again no turno")
                    # Katsu: 1º hit de attack action
                    hs = [h]
                    if not h["faa"]:
                        h["faa"] = True
                        zcs = {c for c in h["hand"] if CARDS[c]["cost"] == 0 and c != "H_b"}
                        for zc in zcs:
                            for pick in PICK_CHOICES:
                                if h["bud"].get(pick, 0) >= 1:
                                    h3 = {**h, "hand": list(h["hand"]), "ban": list(h["ban"]) + [pick], "banc": list(h["banc"]),
                                          "pitchz": list(h["pitchz"]), "bud": dict(h["bud"]),
                                          "seen": set(h["seen"]), "log": list(h["log"])}
                                    h3["hand"].remove(zc)
                                    h3["bud"][pick] -= 1
                                    h3["log"].append(f"     [Katsu] descarta {zc} -> bane {pick}")
                                    hs.append(h3)
                    expanded.extend(hs)
                hits = expanded
                # cabeça
                nx = []
                for h in hits:
                    nx.append(h)
                    if HEADCFG == "mask" and not h["mask"] and h["link"] >= 3:
                        for d in DRAW_CANDIDATES:
                            if h["bud"].get(d, 0) >= 1:
                                h2 = {**h, "hand": list(h["hand"]) + [d], "ban": list(h["ban"]), "banc": list(h["banc"]),
                                      "pitchz": list(h["pitchz"]), "bud": dict(h["bud"]),
                                      "seen": set(h["seen"]), "log": list(h["log"]), "mask": True}
                                h2["bud"][d] -= 1
                                h2["log"].append(f"     [Mask] compra {d}")
                                nx.append(h2)
                    elif HEADCFG == "lynx" and not h["mask"]:
                        for d in LYNX_CHOICES:
                            if h["bud"].get(d, 0) >= 1:
                                h2 = {**h, "hand": list(h["hand"]), "ban": list(h["ban"]) + [d], "banc": list(h["banc"]),
                                      "pitchz": list(h["pitchz"]), "bud": dict(h["bud"]),
                                      "seen": set(h["seen"]), "log": list(h["log"]), "mask": True}
                                h2["bud"][d] -= 1
                                h2["log"].append(f"     [Lynx] busca {d}")
                                nx.append(h2)
                hits = nx
                # compra do Whelming
                if nm == "Whelming Gustwave" and combo:
                    nx = []
                    for h in hits:
                        nx.append(h)
                        for d in DRAW_CANDIDATES:
                            if h["bud"].get(d, 0) >= 1:
                                h2 = {**h, "hand": list(h["hand"]) + [d], "ban": list(h["ban"]), "banc": list(h["banc"]),
                                      "pitchz": list(h["pitchz"]), "bud": dict(h["bud"]),
                                      "seen": set(h["seen"]), "log": list(h["log"])}
                                h2["bud"][d] -= 1
                                h2["log"].append(f"     [Whelming] compra {d}")
                                nx.append(h2)
                    hits = nx
                # Mugenshi: busca Lords
                if nm == "Mugenshi: RELEASE" and combo:
                    nx = []
                    for h in hits:
                        nL = h["bud"].get("Lord_b", 0)
                        if nL:
                            h2 = {**h, "hand": list(h["hand"]) + ["Lord_b"] * nL,
                                  "ban": list(h["ban"]), "banc": list(h["banc"]), "pitchz": list(h["pitchz"]),
                                  "bud": dict(h["bud"]), "seen": set(h["seen"]),
                                  "log": list(h["log"])}
                            h2["bud"]["Lord_b"] = 0
                            h2["log"].append(f"     [Mugenshi] busca {nL}x Lord_b")
                            nx.append(h2)
                        nx.append(h)
                    hits = nx
                for h in hits:
                    if has_ga(code, combo, True, h["link"]):  # boots já destruída no 1º hit
                        h["ap"] += 1
                    succ.append(h)

    # Heartened Cross Strap: action (fecha a corrente), go again, próximo attack action -2
    if s.get("strap"):
        n = clone(strap=0, disc=2, last=None, link=0, seen=set(), banc=[])
        n["log"].append("  -- Cross Strap destruída: próximo attack action -2 (corrente fecha)")
        succ.append(n)

    # Kodachi
    if s["kod"] > 0:
        base = clone()
        for pitched, newR in payments(base, 1):
            n = {**base, "hand": list(base["hand"]), "ban": list(base["ban"]), "banc": list(base["banc"]),
                 "pitchz": list(base["pitchz"]), "bud": dict(base["bud"]),
                 "seen": set(base["seen"]), "log": list(base["log"]),
                 "R": newR, "ap": s["ap"] - 1, "kod": s["kod"] - 1}
            if pitched:
                n["hand"].remove(pitched)
                n["pitchz"].append(pitched)
            n["link"] += 1
            n["dmg"] += 1
            n["last"] = "Kodachi"
            n["log"].append(f"  Kodachi: 1 (tot {n['dmg']})")
            if any(CARDS[c]["cost"] == 0 for c in n["pitchz"]):
                n["ap"] += 1
            succ.append(n)

    return succ


def dfs(s, budget_nodes):
    NODES[0] += 1
    if NODES[0] > budget_nodes:
        return
    if s["dmg"] > BEST["dmg"]:
        BEST["dmg"] = s["dmg"]
        BEST["log"] = list(s["log"])
    k = key_of(s)
    prev = SEEN.get(k)
    if prev is not None and prev >= s["dmg"]:
        return
    SEEN[k] = s["dmg"]
    if s["ap"] <= 0 or ubound(s) <= BEST["dmg"]:
        return
    succ = successors(s)
    succ.sort(key=lambda x: -(x["dmg"] + 3 * x["ap"]))
    for n in succ:
        dfs(n, budget_nodes)


def beam_score(s):
    # potencial: cartas/fontes restantes valem mais cedo; Flusters tardios valem o elo
    k = len(s["hand"]) + len(s["ban"]) + (1 if s["ars"] else 0)
    return s["dmg"] + 4 * k + 2 * s["link"] + 5 * s["ap"] + 2 * s["harmony"]


def beam(start, width):
    frontier = [start]
    while frontier:
        nxt = {}
        for s in frontier:
            if s["dmg"] > BEST["dmg"]:
                BEST["dmg"] = s["dmg"]
                BEST["log"] = list(s["log"])
            if s["ap"] <= 0:
                continue
            for n in successors(s):
                NODES[0] += 1
                if n["dmg"] > BEST["dmg"]:
                    BEST["dmg"] = n["dmg"]
                    BEST["log"] = list(n["log"])
                kk = key_of(n)
                old = nxt.get(kk)
                if old is None or old["dmg"] < n["dmg"]:
                    nxt[kk] = n
        lst = sorted(nxt.values(), key=lambda x: -beam_score(x))
        frontier = lst[:width]


TOP_STARTS = [
    ("lynx", "tunic", "S_r", "W_r"),
    ("lynx", "strap", "S_r", "W_r"),
    ("lynx", "tunic", "W_r", "S_r"),
    ("mask", "tunic", "S_r", "W_r"),
    ("lynx", "tunic", "S_r", "GSW_r"),
    ("mask", "strap", "S_r", "T_r"),
    ("lynx", "strap", "W_y", "GSW_r"),
    ("mask", "strap", "W_y", "S_r"),
]


def run_start(head, chest, f, a, per_start, mode="dfs", width=4000):
    global HEADCFG
    HEADCFG = head
    bud = {c: 3 for c in CARDS}
    hand = ["H_b", "H_b", "H_b", f]
    for c in hand:
        bud[c] -= 1
    bud[a] -= 1
    if min(bud.values()) < 0:
        return None
    s = dict(R=1 if chest == "tunic" else 0, disc=0, strap=1 if chest == "strap" else 0,
             ap=1, dmg=0, harmony=0, last=None, link=0, mask=False, boots=False,
             faa=False, kod=2, low=0, hand=hand, ars=a, ban=[], banc=[], pitchz=[],
             seen=set(), bud=bud,
             log=[f"Cabeça: {head} | Peito: {chest} | Mão: 3x H_b + {f} | Arsenal: {a}"])
    NODES[0] = 0
    SEEN.clear()
    if mode == "beam":
        beam(s, width)
    else:
        dfs(s, per_start)
    print(f"start {head}/{chest} flex={f:8s} ars={a:7s} nós={NODES[0]:>9,}  melhor={BEST['dmg']}",
          file=sys.stderr, flush=True)
    return NODES[0]


def main():
    if "beam" in sys.argv:
        idx = sys.argv.index("beam")
        width = int(sys.argv[idx + 1]) if len(sys.argv) > idx + 1 and sys.argv[idx + 1].isdigit() else 4000
        flex = ["W_y", "W_r", "S_r", "FFist_r", "RT_b"]
        arsenals = ["GSW_r", "S_r", "T_r", "W_r"]
        for head in ("lynx", "mask"):
            for chest in ("tunic", "strap"):
                for f in flex:
                    for a in arsenals:
                        run_start(head, chest, f, a, 0, mode="beam", width=width)
    elif "deep" in sys.argv:
        idx = sys.argv.index("deep")
        BEST["dmg"] = int(sys.argv[idx + 1]) if len(sys.argv) > idx + 1 and sys.argv[idx + 1].isdigit() else 0
        for head, chest, f, a in TOP_STARTS:
            run_start(head, chest, f, a, 4_000_000)
    else:
        flex = ["S_r", "RT_b", "FFist_r", "T_r", "Dish_b", "Lord_b", "W_r"]
        arsenals = ["T_r", "S_r", "D_r", "RT_b", "GSW_r", "FFist_r"]
        total = 0
        for head in ("mask", "lynx"):
            for chest in ("strap", "tunic"):
                for f in flex:
                    for a in arsenals:
                        n = run_start(head, chest, f, a, 50_000)
                        if n:
                            total += n
        print(f"\n[busca] nós totais: {total:,}", file=sys.stderr)
    print("=" * 72)
    print(f"MELHOR TURNO: {BEST['dmg']} de dano")
    print("=" * 72)
    for line in BEST["log"] or []:
        print(line)


if __name__ == "__main__":
    main()
