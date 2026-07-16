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
Uso: python katsu_sim.py [deep [seed]] [wide] [beam [width]]
     python katsu_sim.py replay [tests/replays/*.json]   # valida golden lines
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
    # canonical EVR038 cost is 0 — was wrongly encoded as 1
    "BT_y":   dict(cost=0, pitch=2, power=2, combo=True,  ga=False, name="Break Tide"),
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
    # canonical SUP246 is YELLOW (pitch 2) — was wrongly encoded as red pitch 1
    "TPG_y":  dict(cost=0, pitch=2, power=3, combo=True,  ga=False, name="Tempest Palm Gustwave"),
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
                   "FF_y", "Dish_b", "GSW_r", "RR_r", "BT_y"]
PICK_CHOICES = ["B_r", "W_r", "FF_y", "RT_b", "FFist_r", "GSW_r", "TPG_y", "Mug_y"]
# Cemitério pré-montado do cenário default (spec 003) — consome o budget de 3
DEFAULT_GY = ["GSW_r", "TPG_y", "RT_b", "RR_r", "FFist_y"]
FF_TUTOR = ["FF_y", "B_r", "FFist_r", "FFist_y", "RT_b", "W_r", "Mug_y", "Dish_b",
            "Lord_b", "GSW_r", "TPG_y", "BT_y", "RR_r"]
LYNX_CHOICES = ["RT_b", "FFist_b", "FF_y", "Dish_b", "Lord_b", "BT_y", "W_y"]
# Break Tide on-hit: cartas que vale a pena banir do topo (jogáveis no turno)
BT_CHOICES = ["GSW_r", "B_r", "FF_y", "FFist_r", "RT_b", "W_r", "TPG_y"]
if "wide" in sys.argv:
    DRAW_CANDIDATES += ["FFist_y", "Mug_y", "Lord_b", "W_y", "D_r", "T_r"]


def key_of(s):
    return (s["R"], s["ap"], s["harmony"], s["last"], s["link"], s["mask"],
            s["faa"], s["kod"], s["low"], s["disc"], s["strap"], s["boots"],
            tuple(sorted(s["hand"])), s["ars"], tuple(sorted(s["ban"])),
            tuple(sorted(s["banc"])),
            tuple(sorted(s["gy"])), tuple(sorted(s["chain"])),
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
             "gy": list(s["gy"]), "chain": list(s["chain"]),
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
            n["gy"] = n["gy"] + n["chain"] + ["H_b"]  # corrente fechada + a própria Harmony
            n["chain"] = []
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
        # Pitching is only legal while the cost EXCEEDS floating resources —
        # with R >= cost you must pay from the float and may not pitch more
        # (so no "free" over-pitch to stock the pitch zone, e.g. for the
        # Kodachi go-again check).
        if base["R"] >= cost:
            return [(None, base["R"] - cost)]
        outs = []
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
        # Cross Strap: aplica no PRÓXIMO attack action card jogado, mesmo que
        # o desconto seja desperdiçado numa carta de custo 0 (texto canônico)
        disc_opts = [min(2, basecost)] if s["disc"] else [0]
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
                  "disc": 0}  # consumido por este attack action, mesmo com du=0
          if du:
              base["log"].append(f"     [Cross Strap] -{du} em {code}")
          elif s["disc"]:
              base["log"].append(f"     [Cross Strap] desconto desperdiçado em {code} (custo 0)")
          for pitched, newR in payments(base, cost):
            n = {**base, "hand": list(base["hand"]), "ban": list(base["ban"]), "banc": list(base["banc"]),
                 "pitchz": list(base["pitchz"]), "bud": dict(base["bud"]),
                 "seen": set(base["seen"]), "log": list(base["log"]),
                 "R": newR, "ap": s["ap"] - 1,
                 "chain": base["chain"] + [code]}  # fica na corrente até fechar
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
            # Bonds: gatilho de busca (SÓ com o combo ativo — o gatilho é parte
            # do combo!). Spec 003: bane uma carta COM COMBO que esteja DE FATO
            # no cemitério; a cópia de mesmo nome vem do deck (budget).
            if nm == "Bonds of Ancestry" and combo:
                vs = []
                for v in variants:
                    vs.append(v)
                    for gy_code in set(v["gy"]):
                        if not CARDS[gy_code]["combo"]:
                            continue
                        gname = CARDS[gy_code]["name"]
                        for fe in CARDS:
                            if CARDS[fe]["name"] != gname or v["bud"].get(fe, 0) < 1:
                                continue
                            v2 = {**v, "hand": list(v["hand"]), "ban": list(v["ban"]),
                                  "banc": list(v["banc"]) + [fe],
                                  "pitchz": list(v["pitchz"]), "bud": dict(v["bud"]),
                                  "gy": list(v["gy"]),
                                  "seen": set(v["seen"]), "log": list(v["log"])}
                            v2["gy"].remove(gy_code)
                            v2["bud"][fe] -= 1
                            v2["log"].append(f"     [Bonds] bane {gy_code} do cemitério -> busca {fe}")
                            vs.append(v2)
                variants = vs
            for v in variants:
                xval = 0
                if nm == "Lord of Wind" and combo:
                    extra = sum(CARDS[c]["pitch"] for c in v["hand"] if c != "H_b")
                    # spec 003: X limitado às cartas S/W/Mug DE FATO no cemitério;
                    # as embaralhadas voltam para o deck (budget)
                    gy_targets = [c for c in v["gy"] if CARDS[c]["name"] in XTARGET_NAMES]
                    xval = min(v["R"] + extra, len(gy_targets))
                    v = {**v, "hand": [c for c in v["hand"] if c == "H_b"],
                         "ban": list(v["ban"]), "banc": list(v["banc"]), "pitchz": list(v["pitchz"]),
                         "bud": dict(v["bud"]), "gy": list(v["gy"]), "seen": set(v["seen"]),
                         "log": list(v["log"]), "R": v["R"] + extra - xval}
                    for c in gy_targets[:xval]:
                        v["gy"].remove(c)
                        v["bud"][c] += 1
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
                                          "gy": list(h["gy"]) + [zc],  # descarte vai ao cemitério (spec 003)
                                          "seen": set(h["seen"]), "log": list(h["log"])}
                                    h3["hand"].remove(zc)
                                    h3["bud"][pick] -= 1
                                    h3["log"].append(f"     [Katsu] descarta {zc} (GY) -> bane {pick}")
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
                # Break Tide (combo, on-hit): bane o topo -> jogável no turno
                if nm == "Break Tide" and combo:
                    nx = []
                    for h in hits:
                        nx.append(h)
                        for d in BT_CHOICES:
                            if h["bud"].get(d, 0) >= 1:
                                h2 = {**h, "hand": list(h["hand"]), "ban": list(h["ban"]) + [d], "banc": list(h["banc"]),
                                      "pitchz": list(h["pitchz"]), "bud": dict(h["bud"]),
                                      "seen": set(h["seen"]), "log": list(h["log"])}
                                h2["bud"][d] -= 1
                                h2["log"].append(f"     [Break Tide] bane {d} -> jogável")
                                nx.append(h2)
                    hits = nx
                for h in hits:
                    if has_ga(code, combo, True, h["link"]):  # boots já destruída no 1º hit
                        h["ap"] += 1
                    succ.append(h)

    # Heartened Cross Strap: action (fecha a corrente), go again, próximo attack action -2
    if s.get("strap"):
        n = clone(strap=0, disc=2, last=None, link=0, seen=set(), banc=[],
                  gy=s["gy"] + s["chain"], chain=[])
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


def replay(path):
    """Step a golden-line replay JSON through the rules and check the total.

    Replay format (tests/replays/*.json): scenario + ordered moves with every
    choice explicit. Mirrors the UI's state transitions; shares combo_ok /
    effective_cost / combo_power_bonus / has_ga with the search above.
    """
    import json
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    sc = data["scenario"]
    bud = {c: sc.get("copiesPerCard", 3) for c in CARDS}
    if sc.get("enforceBanlist", True):
        for c in ("B_y", "B_b"):
            bud[c] = 0
    if not sc.get("allowUnverified", False):
        bud["BtB_y"] = 0
    hand = list(sc["hand"])
    ars = sc.get("arsenal")
    gy = list(sc.get("graveyard", []))
    for c in hand:
        bud[c] -= 1
    if ars:
        bud[ars] -= 1
    for c in gy:
        bud[c] -= 1
    assert min(bud.values()) >= 0, "scenario uses more copies than allowed"
    S = dict(R=0, ap=1, dmg=0, harmony=0, last=None, link=0, disc=0,
             strap=(sc.get("chest") == "strap"), tunic=(sc.get("chest") == "tunic"),
             head=sc.get("head", "none"), head_used=(sc.get("head", "none") == "none"),
             arms=sc.get("arms", "none"),
             boots_avail=(sc.get("legs") == "boots"), boots=False,
             first_hit=False, kod=sc.get("kodachis", 2), low=0,
             hand=hand, ars=ars, ban=[], banc=[], pitchz=[], bud=bud,
             gy=gy, chain=[])
    log = []

    def take(code, why):
        assert S["bud"].get(code, 0) > 0, f"{why}: no copies of {code} left"
        S["bud"][code] -= 1

    def pitch_cards(codes, cost):
        # each pitch must happen while the cost still exceeds floating R
        for c in codes:
            assert S["R"] < cost, \
                f"illegal pitch: {c} with R={S['R']} already covering cost {cost}"
            S["hand"].remove(c)
            S["R"] += CARDS[c]["pitch"]
            S["pitchz"].append(c)

    def close_chain():
        S["last"] = None
        S["link"] = 0
        S["banc"] = []
        S["gy"] += S["chain"]  # attack action cards on the chain hit the GY
        S["chain"] = []

    for i, mv in enumerate(data["moves"]):
        t = mv["t"]
        where = f"move {i + 1} ({t})"
        if t == "tunic":
            assert S["tunic"], where
            S["tunic"] = False
            S["R"] += 1
            continue
        assert S["ap"] >= 1, f"{where}: no action points"
        if t == "harmony":
            S["hand"].remove("H_b")
            S["harmony"] += 1
            close_chain()
            S["gy"].append("H_b")  # non-attack action card -> GY on resolution
            if mv.get("banish"):
                take(mv["banish"], where)
                S["ban"].append(mv["banish"])
            log.append(f"Harmony #{S['harmony']}" +
                       (f" — banish {mv.get('banish')}" if mv.get("banish") else ""))
        elif t == "strap":
            assert S["strap"], where
            S["strap"] = False
            S["disc"] = 2
            close_chain()
            log.append("Cross Strap: next attack action −2")
        elif t == "kodachi":
            pitch_cards(mv.get("pitch", []), 1)
            assert S["kod"] > 0 and S["R"] >= 1, where
            S["R"] -= 1
            S["ap"] -= 1
            S["kod"] -= 1
            S["link"] += 1
            S["dmg"] += 1
            S["last"] = "Kodachi"
            if any(CARDS[c]["cost"] == 0 for c in S["pitchz"]):
                S["ap"] += 1
            log.append(f"Kodachi: 1 (tot {S['dmg']})")
        elif t == "attack":
            code, zone = mv["code"], mv.get("zone", "hand")
            nm = CARDS[code]["name"]
            combo = combo_ok(code, S["last"]) and CARDS[code]["combo"]
            cost = effective_cost(code, combo)
            du = min(2, cost) if S["disc"] else 0
            S["disc"] = 0  # consumed by this attack action even if du == 0
            if zone == "hand":
                S["hand"].remove(code)
            elif zone == "ars":
                assert S["ars"] == code, where
                S["ars"] = None
            elif zone == "banc":
                S["banc"].remove(code)
            else:
                S["ban"].remove(code)
            pitch_cards(mv.get("pitch", []), cost - du)
            assert S["R"] >= cost - du, f"{where}: can't pay {cost - du} with R={S['R']}"
            S["R"] -= cost - du
            S["ap"] -= 1
            S["link"] += 1
            S["chain"].append(code)  # stays on the chain until it closes
            if nm == "Bonds of Ancestry" and combo and mv.get("bonds"):
                gyc, fe = mv["bonds"]["banish"], mv["bonds"]["fetch"]
                assert gyc in S["gy"], f"{where}: {gyc} is not in the graveyard"
                assert CARDS[gyc]["combo"], f"{where}: Bonds banish must have combo"
                assert CARDS[gyc]["name"] == CARDS[fe]["name"], f"{where}: fetch must be same name"
                S["gy"].remove(gyc)
                take(fe, where)
                S["banc"].append(fe)
            if nm == "Flood of Force" and combo:
                take(mv["reveal"], where)
                S["hand"].append(mv["reveal"])
            final_name = nm
            if (nm == "Retrace the Past" and combo and mv.get("name")) or \
               (nm == "Become the Bottle" and mv.get("name")):
                final_name = mv["name"]
            xval = 0
            if nm == "Lord of Wind" and combo:
                xval = mv.get("x", 0)
                gy_targets = [c for c in S["gy"] if CARDS[c]["name"] in XTARGET_NAMES]
                assert xval <= len(gy_targets) and S["R"] >= xval, f"{where}: bad X={xval}"
                S["R"] -= xval
                for c in gy_targets[:xval]:
                    S["gy"].remove(c)
                    S["bud"][c] += 1  # shuffled back into the deck
            p = CARDS[code]["power"] + (combo_power_bonus(code, S["link"]) if combo else 0)
            if nm == "Lord of Wind":
                p = CARDS[code]["power"] + xval
            if CARDS[code]["combo"]:
                p += S["harmony"]
            if CARDS[code]["power"] <= 2 and S["arms"] == "shuko":
                if S["low"] == 1:
                    p += 1
                S["low"] += 1
            S["dmg"] += p
            S["last"] = final_name
            # on-hit triggers (all attacks hit in this model)
            if S["boots_avail"] and not S["boots"]:
                S["boots"] = True
            if not S["first_hit"]:
                S["first_hit"] = True
                if mv.get("katsu"):
                    d, fe = mv["katsu"]["discard"], mv["katsu"]["fetch"]
                    assert CARDS[d]["cost"] == 0, f"{where}: Katsu discard must be 0-cost"
                    S["hand"].remove(d)
                    S["gy"].append(d)  # discarded -> graveyard
                    take(fe, where)
                    S["ban"].append(fe)
            if not S["head_used"]:
                if S["head"] == "lynx" and mv.get("lynx"):
                    fe = mv["lynx"]
                    assert CARDS[fe]["power"] is not None and CARDS[fe]["power"] <= 2, where
                    take(fe, where)
                    S["ban"].append(fe)
                    S["head_used"] = True
                elif S["head"] == "mask" and S["link"] >= 3 and mv.get("mask"):
                    take(mv["mask"], where)
                    S["hand"].append(mv["mask"])
                    S["head_used"] = True
            if nm == "Whelming Gustwave" and combo and mv.get("draw"):
                take(mv["draw"], where)
                S["hand"].append(mv["draw"])
            if nm == "Mugenshi: RELEASE" and combo:
                nL = S["bud"]["Lord_b"]
                S["bud"]["Lord_b"] = 0
                S["hand"] += ["Lord_b"] * nL
            if nm == "Break Tide" and combo and mv.get("banish"):
                take(mv["banish"], where)
                S["ban"].append(mv["banish"])
            if has_ga(code, combo, S["boots"], S["link"]):
                S["ap"] += 1
            log.append(f"{code}{' COMBO' if combo else ''}"
                       f"{' -> ' + final_name if final_name != nm else ''}: {p} (tot {S['dmg']})")
        else:
            raise AssertionError(f"{where}: unknown move type")

    expected = data["expected"]
    status = "PASS" if S["dmg"] == expected else "FAIL"
    print(f"[{status}] {data.get('name', path)}: {S['dmg']} damage (expected {expected})")
    if S["dmg"] != expected:
        for line in log:
            print("  " + line)
        sys.exit(1)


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
    gy = list(DEFAULT_GY)
    for c in gy:
        bud[c] -= 1
    if min(bud.values()) < 0:
        return None
    s = dict(R=1 if chest == "tunic" else 0, disc=0, strap=1 if chest == "strap" else 0,
             ap=1, dmg=0, harmony=0, last=None, link=0, mask=False, boots=False,
             faa=False, kod=2, low=0, hand=hand, ars=a, ban=[], banc=[], pitchz=[],
             gy=gy, chain=[],
             seen=set(), bud=bud,
             log=[f"Cabeça: {head} | Peito: {chest} | Mão: 3x H_b + {f} | "
                  f"Arsenal: {a} | GY: {','.join(gy)}"])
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
    if "replay" in sys.argv:
        idx = sys.argv.index("replay")
        files = sys.argv[idx + 1:]
        if not files:
            import glob
            files = sorted(glob.glob("tests/replays/*.json"))
        assert files, "no replay files given/found (tests/replays/*.json)"
        for f in files:
            replay(f)
        return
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
