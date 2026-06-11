# Architecture

## Modules

```
index.html          shell (zones layout, header, modal root)
styles.css          design tokens (type scale, colors) + components
src/cards.js        card pool data (stats, rules text, image IDs, ban flags)
src/engine.js       pure rules predicates (comboOk, comboBonus, effCost, hasGA, isLegal)
src/scenario.js     scenario shape + default scenario (incl. record + solution spoiler)
src/ui.js           game state, state transitions, modals, rendering, scenario editor
katsu_sim.py        optimizer: same rules, DFS w/ memo + beam search; computes records
```

## Game-state model (v0.2)

One object `S`:

- `R` resources, `ap` action points, `dmg`, `harmony` (Ancestral Harmony stacks)
- `last` — NAME of the last attack on the current chain (Retrace/Become can
  rewrite it), `link` — chain link count, `chainNames` — names seen this chain
- `hand`, `ars`, `ban` (banished, playable this TURN), `banChain` (Bonds
  fetches, playable this CHAIN — expire on chain close), `pitchz`
- `bud` — copy budget per card code (3 minus copies used anywhere); models
  deck+graveyard "wishfully": any reveal/draw/fetch picks from remaining budget.
  This is the v0.2 simplification — v0.3 will make deck/GY explicit zones.
- equipment flags: `pendingDiscount` (Cross Strap), `tunicUsed`, `headUsed`,
  `boots`/`bootsGone`, `katsuUsed`, `firstHit`, `kod`, `low` (Shuko counter)

## Flow

`playAttack` = pay (modal only if effective cost > 0) → remove from zone →
on-attack steps (Bonds fetch [combo-gated], Flood reveal, Retrace naming,
Become copy, Lord X) → damage → on-hit steps (Boots auto-destroy, Katsu first
hit, head piece, Whelming draw, Mugenshi fetch, Break Tide banish) → go again
→ end-of-turn check. Non-attack actions (Harmony, Cross Strap) close the chain.

Undo: full-state snapshots (`HIST`), Ctrl+Z.

## Invariants

1. Both engines (JS/Python) agree; golden lines 71/79/89 replay identically.
2. Copy budget never goes negative; banned/unverified cards never enter pools
   when the scenario forbids them.
3. "Player chooses the top of the deck" is the only luck abstraction.
