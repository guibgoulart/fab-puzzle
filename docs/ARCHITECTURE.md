# Architecture

## Modules

```
index.html          shell (zones layout, header, modal root)
styles.css          design tokens (type scale, colors) + components
src/cards.js        ENCODED cards (stats, rules text, image IDs, ban flags)
src/data/pool.js    GENERATED full Katsu pool (tools/build-cards.mjs) — entries
                    with a `code` map to cards.js; the rest are browse-only
src/engine.js       pure rules predicates (comboOk, comboBonus, effCost, hasGA, isLegal)
src/scenario.js     scenario shape, default scenario, loadScenario (?scenario=)
src/ui.js           game state, state transitions, modals, rendering, scenario editor
katsu_sim.py        optimizer (DFS w/ memo + beam) + replay validator (same rules)
scenarios/*.json    scenario files loadable via URL param
tests/replays/      golden lines: scenario + explicit-choice moves + expected total
tools/              fetch-cards / card lookup / build-cards (see docs/CARD-DATA.md)
```

## Game-state model (v0.2)

One object `S`:

- `R` resources, `ap` action points, `dmg`, `harmony` (Ancestral Harmony stacks)
- `last` — NAME of the last attack on the current chain (Retrace/Become can
  rewrite it), `link` — chain link count, `chainNames` — names seen this chain
- `hand`, `ars`, `ban` (banished, playable this TURN), `banChain` (Bonds
  fetches, playable this CHAIN — expire on chain close), `pitchz`
- `gy` — explicit graveyard (spec 003): pre-stocked by the scenario, fed by
  Katsu discards, Harmony on resolution, and chain-close dumps of
  `chainCards` (attack action cards on the OPEN chain). Bonds banishes from
  it; Lord of Wind's X reads it and shuffles back into the budget.
- `bud` — DECK copy budget per card code (3 minus copies in any zone): any
  reveal/draw/deck-search picks from remaining budget ("you choose the top").
  v0.4 replaces this with a finite stacked deck.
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

1. Both engines (JS/Python) agree; golden lines in `tests/replays/` replay to
   their exact totals (`python katsu_sim.py replay`).
2. Copy budget never goes negative; banned/unverified cards never enter pools
   when the scenario forbids them.
3. "Player chooses the top of the deck" is the only luck abstraction.
