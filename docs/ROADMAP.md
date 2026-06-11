# Roadmap

Staged evolution from prototype to a publishable FaB puzzle platform.
Each stage ships something usable; specs in `docs/specs/` gate the work.

## v0.2 — Solid prototype (current)

- [x] Playable Katsu scenario with full new-card pool (The Hunted / Rosetta / Super Slam)
- [x] Real card art (LSS CDN + Talishar fallback)
- [x] English UI, consistent typography
- [x] No payment modal for effective-cost-0 plays
- [x] Clickable equipment (Cross Strap action w/ chain close, Tunic instant)
- [x] CC banlist awareness (Bonds y/b), unverified-card gating (Become the Bottle)
- [x] Scenario editor: loadout, hand/arsenal pickers, JSON import/export
- [x] Optimizer parity: same rules in `katsu_sim.py` and `src/engine.js`
- [x] Docs: README, roadmap, architecture, spec template, CLAUDE.md

## v0.3 — Correctness & puzzle depth

- [ ] Replace the hardcoded card pool with data generated from
      the-fab-cube JSON (script: `tools/build-cards.mjs`) + banlist fetch
- [ ] Deck/graveyard as explicit zones (finite stacked deck instead of
      "wishful budget"), with a "stack the deck" pre-game step
- [ ] Engine test suite (golden lines: 71/79/90 replays must pass) — JS + Python
- [ ] Scenario files as JSON in `/scenarios`, loadable via URL param
- [ ] Win conditions beyond max damage (e.g., "deal exactly N", "kill through X")

## v0.4 — Opponent & rules fidelity

- [ ] Defending opponent: scripted blocks (defense reactions, equipment blocks)
      configured per scenario — the core of the "chess puzzle" vision
- [ ] Proper chain-link resolution steps (attack → defend → reaction → hit)
- [ ] Arsenal facedown/faceup, pitch-zone ordering, second-cycle deck
- [ ] Reference Talishar's rules engine for edge cases

## v0.5 — Product

- [ ] Puzzle library UI: list, difficulty, par (optimizer record), user best
- [ ] Share links (scenario + result encoded in URL)
- [ ] Local persistence (records per puzzle); optional backend later
- [ ] Mobile layout pass; accessibility (keyboard play)
- [ ] Daily puzzle mode

## v1.0 — Publish

- [ ] Hosting (GitHub Pages → custom domain), analytics, feedback channel
- [ ] Legal review of card images/IP usage (LSS content policy) before launch
- [ ] More heroes (one new hero pool per release)
- [ ] Optimizer-as-a-service: submit a scenario, get the record (CI job)

## Anytime / stretch

- [ ] Beat-the-bot leaderboard
- [ ] Import opponent decks from Fabrary lists
- [ ] Localization (pt-BR first)
