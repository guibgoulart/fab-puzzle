# Spec 003 — Explicit graveyard zone

- **Status:** implemented (2026-06-12)
- **Roadmap stage:** v0.3 (pulled forward from the v0.4 zone work — it gates
  record realism)
- **Touches:** `src/ui.js`, `src/scenario.js`, `index.html`, `katsu_sim.py`
  (search + replay), `scenarios/*.json`, `tests/replays/*.json`, editor

## Problem

The v0.2 model treats deck **and graveyard** as one "wishful budget": any
fetch/banish picks from the remaining copy count, so Bonds of Ancestry can
"banish from graveyard" a card that was never in the graveyard. That made the
96/104 record lines unrealistic. The graveyard becomes a real zone: scenarios
pre-stock it, the turn populates it correctly, and graveyard-reading effects
(Bonds, Lord of Wind) only see what is actually there. The deck stays
budget-based ("you choose the top") until v0.4's stacked deck.

## Behavior

Canonical texts that drive this (verified via `tools/card.mjs`):

- **Bonds of Ancestry** (combo grant): *"When this attacks, you may **banish a
  card with combo from your graveyard**. If you do, search your **deck** for a
  card with the same name, banish it, then shuffle. You may play it this
  combat chain."* → the banished card must be IN `gy`; the fetched copy comes
  from the deck (budget) and must share its name.
- **Katsu, the Wanderer**: *"...you may **discard** a card with cost 0..."* →
  the discarded card goes to `gy`.
- **Lord of Wind** (combo): *"...shuffle that many target cards named Surging
  Strike, Whelming Gustwave and/or Mugenshi: RELEASE **from your graveyard**
  into your deck..."* → X is capped by matching cards actually in `gy`;
  shuffled cards leave `gy` and return to the deck budget.

Zone flow during the turn:

1. **Attack action cards stay on the combat chain** while it is open; when the
   chain closes (Harmony, Cross Strap, or any non-attack action) they all move
   to `gy`. A Gustwave played this chain is therefore NOT Bonds fodder until
   the chain closes.
2. **Non-attack action cards** (Ancestral Harmony) go to `gy` on resolution.
3. **Katsu-effect discards** go to `gy` immediately.
4. **Pitched cards do NOT go to `gy`** — they sit in the pitch zone (and
   return to the bottom of the deck at end of turn, irrelevant in one-turn
   scenarios). Weapon attacks (Kodachi) never enter `gy`.
5. Cards banished from `gy` (Bonds cost) leave the game.

Scenario format gains `"graveyard": ["<code>", ...]` — pre-stocked cards,
counted against the 3-copy budget like hand/arsenal. The editor can add/remove
graveyard cards (Alt+click in the pool gallery). The UI shows the graveyard as
its own zone.

## Non-goals

- Stacked/finite deck (v0.4) — draws, reveals and deck-searches stay
  budget-based with player-chosen tops.
- Second-cycle deck, pitch-zone ordering (v0.4).
- Opponent graveyard.

## Implementation notes

- State: `gy` (array) + `chainCards` (attack action cards on the open chain).
  `closeChain()` appends `chainCards` to `gy`. Same in `katsu_sim.py`
  (`gy`/`chain` in the state dict, both in `key_of`).
- Optimizer: replace the static `TRIGGER_CHOICES` pair list with options
  derived from `set(gy)` × same-name deck budget — smaller, *correct*
  branching. Lord of Wind's X caps at matching `gy` cards and moves them back
  to budget.
- Replay format: `bonds.banish` must be present in `gy` at that point;
  validator asserts it.
- Golden lines 96/104 survive **unchanged** if the default scenario pre-stocks
  `["GSW_r", "TPG_y", "RT_b", "RR_r", "FFist_y"]` (verified by hand: budget
  math still closes). Records must be re-searched after the model change.

## Acceptance

- [x] Bonds with an empty graveyard has no trigger choices.
- [x] Bonds cannot banish a card played earlier on the SAME open chain.
- [x] Katsu discard appears in the graveyard zone immediately.
- [x] Closing the chain moves the chain's attack action cards to the graveyard.
- [x] Scenario editor can pre-stock the graveyard; budget respects it.
- [x] All golden replays pass in the new model (`python katsu_sim.py replay`).
- [x] Optimizer re-run; scenario record/solution updated if changed.
