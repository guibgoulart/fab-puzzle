# CLAUDE.md — AI collaborator guide

## What this is

The Floating Dojo (repo: fab-puzzle): chess-puzzle-style max-damage challenges for
Flesh and Blood TCG. Static ES-module front-end (no build step) + Python
optimizer that computes scenario records. Owner: Guilherme
(gui.bgoulart@gmail.com). UI rule: no emojis — SVG icons only (src/icons.js,
spec 006).

## Ground rules

- **Spec-driven, lightweight**: any non-trivial feature gets a spec in
  `docs/specs/NNN-name.md` (copy `000-template.md`) BEFORE implementation.
  Small fixes don't need specs. Update `docs/ROADMAP.md` checkboxes and
  `CHANGELOG.md` with every meaningful change.
- **All code, docs, commits in English.**
- **Rules parity is sacred**: `src/engine.js` and `katsu_sim.py` implement the
  same game rules. Any rules change must land in BOTH, and golden-line replays
  must still pass: `python katsu_sim.py replay` (steps `tests/replays/*.json`).
- **Verify card text against the canonical DB** before encoding it:
  the-fab-cube/flesh-and-blood-cards JSON. Do not trust memory or store pages.
  Known traps: Bonds of Ancestry's search trigger is combo-gated AND its fetch
  is playable "this combat chain" only (expires on chain close); Cross Strap
  is an action (closes the chain); cycle cards keep cost across pitch colors.
- **Banlist**: Bonds of Ancestry yellow (OUT057) / blue (OUT058) banned in CC
  since 2024-07-08. Become the Bottle (PEN037) is a JP promo, unverified —
  keep both behind scenario flags.

## Card data (see docs/CARD-DATA.md — read it before touching cards)

- **Local-first**: query the committed-workflow snapshot with
  `node tools/card.mjs <name|--id ID|--set CODE>` — never fetch card.json ad
  hoc and never read `data/card-db.json` (20 MB) into context.
- Refresh only on set release / banlist change: `node tools/fetch-cards.mjs`
  (commits `data/card-db.meta.json`; the DB itself is gitignored).
- Preview-season cards not yet in fab-cube (e.g. OMN): official CardVault API
  `api.cardvault.fabtcg.com/carddb/api/v1/advanced-search/?q=<query>` (the
  HTML site blocks bots, the API doesn't) — encode behind `unverified` flag.
- Images: `https://d2wlb52bya4y8z.cloudfront.net/media/cards/large/<PRINTING_ID>.webp`
  (official), `https://images.talishar.net/public/cardimages/english/<ID>.webp`
  (fallback). fabrary.net blocks bots; fabdb.net is dead.

## Layout

- `index.html`, `styles.css`, `src/{cards,engine,scenario,ui}.js` — front-end
- `katsu_sim.py` — optimizer (modes: default sweep / `deep <seed>` / `beam <width>` / `wide`)
- `docs/` — ROADMAP, ARCHITECTURE, specs/
- Serve locally with `python -m http.server` (ES modules don't run from file://).

## Current state (keep updated)

- Scenario record: **104 damage** (optimizer with widened generators, after a
  human 96 beat its first 90 — both validated in `tests/replays/`).
  Searches are capped (~4M nodes/start), so records are floors, not proofs.
- 2026-06-11 rules fixes (both engines): TPG is yellow (`TPG_y`), Break Tide
  costs 0, Cross Strap −2 is consumed by the next attack action even at
  cost 0 (this killed the old 89 line).
- 2026-07-16 rules fix (both engines): pitching is only legal while the
  cost exceeds floating resources — no over-pitching to stock the pitch
  zone (goldens were already legal; records unchanged).
- v0.3 mostly shipped: UI/UX batch, generated pool (`src/data/pool.js`, 896
  cards, regen via `node tools/build-cards.mjs`), `/scenarios` + URL param,
  Python replay harness, **explicit graveyard zone (spec 003)** — Bonds/Lord
  read the real GY; chain dumps to GY on close; scenarios pre-stock it.
  Playmat board (spec 004) + theme system w/ Ninja default (spec 005) +
  editor zone-target revamp shipped 2026-06-12 (static render verified via
  headless Edge screenshot — `?nohelp=1` skips onboarding for automation).
  Open: manual play-through QA of the playmat, chain-close animation, JS
  replayer (needs headless game-core extraction from ui.js — first step of
  v0.4); OMN ingestion; touch/keyboard play pass. See docs/ROADMAP.md.
