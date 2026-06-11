# Spec 001 — Rules engine (v0.2 model)

- **Status:** implemented
- **Roadmap stage:** v0.2
- **Touches:** src/engine.js, src/ui.js, katsu_sim.py

## Problem

A single-turn Katsu damage puzzle needs a faithful-but-bounded rules model
that a human can play and a search can optimize, with identical semantics.

## Behavior

- 1 action point per turn; **go again** refunds it on resolution. All attacks hit.
- Pitch from hand only (r=1/y=2/b=3); excess floats until end of turn.
- Non-attack actions (Ancestral Harmony, Heartened Cross Strap) **close the
  combat chain** (last attack resets, link count resets).
- **Combo** conditions check the NAME of the last attack on the current chain.
  Retrace the Past (combo) and Become the Bottle rewrite their own name.
- Bonds of Ancestry: cost −2, go again, and the graveyard-banish/deck-search
  trigger are ALL part of the combo grant (no Gustwave-before → none of it).
- Bonds fetches are playable **this combat chain** only: closing the chain
  (Harmony, Cross Strap) expires them. Harmony/Katsu/Lynx grants last the turn.
- Flood of Force: reveal is combo-gated; +3/go again only if the revealed card
  has combo (it then goes to hand).
- Fluster Fist combo: +1 per attack that has hit this chain = link − 1.
- Breeze Rider Boots: destroyed on first ninja attack-action hit (auto);
  attack actions **with combo** (keyword, not condition) gain go again for the turn.
- Tempest Palm Gustwave: go again clause (link ≥ 3) is independent of its combo.
- Equipment: Mask of Momentum (1/turn draw at 3rd+ consecutive hitting link),
  Pouncing Lynx (destroy on AA hit: fetch attack action with base power ≤ 2),
  Tiger Stripe Shuko (2nd ≤2-base-power attack action gets +1), Spring Tunic
  (instant, +1 once), Cross Strap (action: next attack action −2, mandatory).
- Copy limit: 3 per unique card (name+pitch), one shared budget across zones
  ("wishful" deck/GY — see ARCHITECTURE invariant 3).
- Banlist (CC): Bonds of Ancestry yellow/blue. Unverified: Become the Bottle.

## Non-goals

Defending opponent, explicit deck ordering, reaction windows (v0.3/v0.4).

## Acceptance

- [x] Golden lines replay to 71 / 79 / 89 in both engines
- [x] Bonds played without combo offers no search trigger
- [x] Cost-0 (or combo-reduced-to-0) plays require no payment confirmation
