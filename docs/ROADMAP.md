# Roadmap

The Floating Dojo grows along **two tracks that share one core**:

- **Track P — Puzzle game**: the playable product. UI/UX, scenarios, puzzle
  library, scripted opponents. Katsu-first: every interaction we build is
  driven by what Katsu actually needs, but implemented against generic engine
  interfaces so other heroes slot in later.
- **Track S — Simulator & optimizer**: a continuously optimized search engine
  that, given any scenario, finds the best line it can. Its records become the
  **par** for each puzzle — the product loop is "try to beat the optimizer",
  because finding the line is a heuristics + game-knowledge problem.

Shared core: one rules model (parity between `src/engine.js` and
`katsu_sim.py` is sacred), one card-data pipeline, one scenario JSON format.
Everything in this repo — code, docs, commits, UI — is in **English**, and
every milestone moves us closer to a clean open-source release (v1.0).

Each stage ships something usable; non-trivial features get a spec in
`docs/specs/` before implementation.

---

## v0.2 — Solid prototype ✅

- [x] Playable Katsu scenario with full new-card pool (The Hunted / Rosetta / Super Slam)
- [x] Real card art (LSS CDN + Talishar fallback)
- [x] English UI, consistent typography
- [x] No payment modal for effective-cost-0 plays
- [x] Clickable equipment (Cross Strap action w/ chain close, Tunic instant)
- [x] CC banlist awareness (Bonds y/b), unverified-card gating (Become the Bottle)
- [x] Scenario editor: loadout, hand/arsenal pickers, JSON import/export
- [x] Optimizer parity: same rules in `katsu_sim.py` and `src/engine.js`
- [x] Docs: README, roadmap, architecture, spec template, CLAUDE.md

## v0.3 — Play experience & the full Katsu pool

The make-it-feel-like-a-game release. Mostly UI/UX, plus the card-data
pipeline that unlocks everything after it.

### Card pool (data pipeline)

Sources, refresh policy, and offline lookup tooling: **docs/CARD-DATA.md**.
Done already: local snapshot (`data/card-db.json` via `tools/fetch-cards.mjs`)
+ offline lookup CLI (`tools/card.mjs`) — card work never re-fetches remote
data.

- [x] Replace the hardcoded card pool with data generated from the local
      fab-cube snapshot (`tools/build-cards.mjs` → `src/data/pool.js`,
      896 cards: 311 Ninja + 585 Generic, banlist flags from the same data).
      Cards without encoded rules are browsable in the editor but gated from
      play (the generated `code` field doubles as `rulesImplemented`).
- [ ] Ingest the new Ninja cards from **Omens of the Third Age (OMN)** —
      fab-cube doesn't have OMN yet (preview season); source them from the
      CardVault API flagged `unverified` (see docs/CARD-DATA.md), or wait for
      the snapshot to catch up at release.
- [ ] Rules-encode the OMN Ninja cards that matter for combo lines (verify
      text via `tools/card.mjs`, never memory), in both engines.

### UI/UX (the bulk of this release)

- [x] **Combat-chain rail**: every link this turn as art chips with link
      number, damage and combo glow; closed segments dimmed.
- [x] **Action log**: human-readable, scrollback, one-click copy (full log is
      also attached to the copyable end-of-turn result).
- [x] **Pitch/payment UX**: payment dialog with live cost/resource/pitch math
      and "excess floats" indicator; cost-0 plays skip the dialog.
- [x] **Legality affordances**: unplayable cards explain *why* (turn over, no
      action points, can't pay — with the exact numbers) as badge + tooltip.
- [x] **Card inspection**: hover zoom with smart side placement (desktop);
      touch long-press preview still TBD.
- [x] **Undo/redo as first-class UI**: ↩/↪ buttons + Ctrl+Z/Ctrl+Y, restart
      is itself undoable. (History scrubber: later, nice-to-have.)
- [x] **End-of-turn screen**: damage vs. par with verdict, actions/links
      summary, copyable result + log, try-again / undo-last-play.
- [x] **Onboarding**: first-visit "how to play" (rules model, combo glow,
      keyboard map); reopen anytime via ？ or <kbd>?</kbd>.
- [ ] Mobile layout pass + keyboard play (accessibility baseline) — partial:
      responsive tweaks + shortcuts (R/S/?, Ctrl+Z/Y) shipped; playing cards
      by keyboard and a real touch pass still open.
- [x] **Playmat layout** (spec 004, first pass): tabletop board — equipment
      column with card art, chain as overlapping cards on the field, HUD
      strip, deck/graveyard/pitch piles with click-to-browse, hand along the
      bottom, log drawer (L). Open: chain-close animation, touch pass.
- [x] **Theme system** (spec 005): all colors/effects as CSS tokens under
      `data-theme`; **Ninja theme** (ink-dark + crimson, gold combo glow)
      ships as the Katsu default via scenario `theme`; 🎨 toggles, override
      persists. New themes are CSS-only.
- [x] **Scenario editor v1.5**: explicit add-target (Hand / Arsenal /
      Graveyard — no modifier keys), per-zone chip lists with one-click
      remove, copy-budget overflow warning.
- [x] **The Floating Dojo redesign** (spec 006): rebrand, SVG icon system (no emojis),
      official-style pitch icon for floating resources, power/go-again dice,
      taller combat chain w/ kodachi art, uniform mat-card size, new
      equipment paper-doll layout, solution modal, scenario-driven
      header/hint text, local scenario save/load in the editor.
- [ ] **Playmat customization**: user/theme-supplied mat art (custom
      `--mat-surface` image via theme or localStorage) — the token system
      from spec 005 is the hook.
- [ ] **3D / customizable dice**: the `DICE` table in `src/icons.js` +
      `.die` CSS component are the swap-in point (CSS 3D or canvas).

### Foundations (small but blocking)

- [x] **Explicit graveyard zone** (spec 003): scenarios pre-stock it; Bonds of
      Ancestry banishes only what's really there; Katsu discards and
      chain-close dumps populate it; Lord of Wind's X reads it. Deck stays
      budget-based until v0.4's stacked deck.
- [x] Scenario files as JSON in `/scenarios`, loadable via `?scenario=<name|url>`.
- [x] Golden-line replay harness (Python): `python katsu_sim.py replay` steps
      `tests/replays/*.json` (every choice explicit) and asserts the total —
      current goldens: basic-combo-13, golden-96.
- [ ] JS replayer consuming the same replay JSONs (needs the headless
      game-core extraction from ui.js — first step of v0.4).

## v0.4 — Generic simulator core

Refactor the Katsu-shaped engine into a hero-agnostic **FaB simulator** that
Katsu is merely the first user of. This is the fork point for the two tracks.

- [ ] Hero-agnostic state model: zones (deck, hand, arsenal, graveyard,
      banished, pitch) as explicit first-class zones — finite stacked deck
      with a "stack the deck" pre-game step replaces the v0.2 copy-budget
      abstraction.
- [ ] Card effects as data/declarative hooks (on-play, on-hit, on-chain-close…)
      instead of hardcoded branches, so new cards are data + small handlers.
- [ ] Proper chain-link resolution steps (attack → defend → reaction → hit).
- [ ] Scenario format v2: hero, loadout, all zones, win condition, opponent
      script — one JSON consumed identically by UI and optimizer.
- [ ] Win conditions beyond max damage ("deal exactly N", "kill through X").
- [ ] Parity harness in CI: every scenario in `/scenarios` replays its golden
      line in both engines; divergence fails the build.
- [ ] Reference Talishar's rules engine for edge cases.

---

## After v0.4 the roadmap splits into two parallel tracks.

## Track S — Simulator & optimizer (continuous)

Goal: given **any** scenario, find the best outcome — and keep getting better
at it. Records are floors, not proofs; this track keeps raising the floors.

- [ ] **Solver CLI**: `solve <scenario.json>` → best line found + score,
      writable back into the scenario as its par. Works for any scenario, not
      just the default one.
- [ ] Search optimization, iteratively: better state hashing/transpositions,
      dominance pruning, smarter move ordering (heuristics from known Katsu
      lines), parallel beam search. Track nodes/sec and record-vs-budget in a
      benchmark file so optimization work is measurable.
- [ ] Anytime mode: emit the best-so-far line continuously, so long runs can
      be interrupted and still produce pars.
- [ ] Opponent-aware search: solve against scripted blocks/reactions (needs
      v0.4 chain steps) — "best line *through this defense*".
- [ ] Optimizer-as-a-service: CI job (later: small API) — submit a scenario,
      get the record; new scenarios in `/scenarios` get pars automatically.
- [ ] Stretch: port hot search loop to Rust/WASM (shared between web worker
      and CLI); explore MCTS / learned move-ordering for deeper lines.

## Track P — Puzzle game (product)

Goal: turn solved scenarios into puzzles — "find the best solution" — with
the optimizer's par as the score to beat.

- [ ] **Scripted defending opponent**: per-scenario block/reaction scripts
      (defense reactions, equipment blocks) — the core of the chess-puzzle
      vision.
- [ ] **Puzzle library UI**: list, difficulty, par (optimizer record), user
      best, solved/unsolved state.
- [ ] Share links (scenario + result encoded in URL) and local persistence
      (records per puzzle); optional backend later.
- [ ] Daily puzzle mode.
- [ ] Scenario editor v2: full-zone setup (stacked deck, graveyard), opponent
      script editor, "send to solver" button to generate the par.
- [ ] Hint system powered by Track S: "first move of the best known line",
      graded scoring (% of par).

## v1.0 — Open-source release & publish

The repo becomes a public project, not just a published page.

- [ ] License (card rules text/images stay external: legal review of LSS
      content policy before launch).
- [ ] CONTRIBUTING.md, code of conduct, issue templates, good-first-issue
      backlog (card encodings are ideal first contributions).
- [ ] CI: tests + parity harness + lint on PRs; zero-build-step front-end
      stays a goal (easy `git clone && serve` onboarding).
- [ ] Hosting (GitHub Pages → custom domain), analytics, feedback channel.
- [ ] More heroes (one new hero pool per release) — proof the simulator core
      is actually generic.

## Anytime / stretch

- [ ] Beat-the-bot leaderboard
- [ ] Import opponent decks from Fabrary lists
- [ ] Localization (pt-BR first — UI strings only; repo stays English)
