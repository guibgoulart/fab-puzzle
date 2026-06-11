# Spec 002 — Scenario editor & loadout

- **Status:** implemented
- **Roadmap stage:** v0.2
- **Touches:** src/ui.js (scenarioEditor), src/scenario.js, src/cards.js

## Problem

Users must be able to define their own puzzle: starting hand, arsenal,
equipment loadout, opponent life, legality flags and a record target —
without editing JSON by hand (JSON stays as an advanced escape hatch).

## Behavior

- ⚙ Scenario opens a form: opponent life, record target, head (Momentum /
  Lynx / none), chest (Tunic / Strap / none), arms (Shuko / none), legs
  (Boots / none), kodachi count (0–2), copies per card (1–3),
  "Enforce CC banlist" and "Allow unverified cards" toggles.
- Card gallery: click adds to hand (max 4), Shift+click sets arsenal,
  list buttons remove. Banned/unverified cards show badges and are excluded
  from in-game pools when the respective toggle forbids them.
- Advanced `<details>` shows the raw JSON (two-way: applied if open).
- Apply & restart rebuilds the state; record + solution spoiler update.

## Non-goals

Scenario persistence/sharing (v0.3: files + URL params), opponent config (v0.4).

## Acceptance

- [x] Default scenario reproduces the optimizer's 90-damage setup
- [x] Banlist toggle removes Bonds y/b from every pool (reveals, draws, triggers)
- [x] Scenario JSON round-trips through the advanced editor
