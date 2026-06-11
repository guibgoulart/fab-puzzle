# CLAUDE.md — AI collaborator guide

## What this is

FaB Puzzle Lab: chess-puzzle-style max-damage challenges for Flesh and Blood
TCG. Static ES-module front-end (no build step) + Python optimizer that
computes scenario records. Owner: Guilherme (gui.bgoulart@gmail.com).

## Ground rules

- **Spec-driven, lightweight**: any non-trivial feature gets a spec in
  `docs/specs/NNN-name.md` (copy `000-template.md`) BEFORE implementation.
  Small fixes don't need specs. Update `docs/ROADMAP.md` checkboxes and
  `CHANGELOG.md` with every meaningful change.
- **All code, docs, commits in English.**
- **Rules parity is sacred**: `src/engine.js` and `katsu_sim.py` implement the
  same game rules. Any rules change must land in BOTH, and golden-line replays
  (71/79/89) must still validate.
- **Verify card text against the canonical DB** before encoding it:
  the-fab-cube/flesh-and-blood-cards JSON. Do not trust memory or store pages.
  Known traps: Bonds of Ancestry's search trigger is combo-gated AND its fetch
  is playable "this combat chain" only (expires on chain close); Cross Strap
  is an action (closes the chain); cycle cards keep cost across pitch colors.
- **Banlist**: Bonds of Ancestry yellow (OUT057) / blue (OUT058) banned in CC
  since 2024-07-08. Become the Bottle (PEN037) is a JP promo, unverified —
  keep both behind scenario flags.

## Data sources (verified, stable)

- Card data: `https://raw.githubusercontent.com/the-fab-cube/flesh-and-blood-cards/develop/json/english/card.json`
- Images (official LSS CDN, complete): `https://d2wlb52bya4y8z.cloudfront.net/media/cards/large/<PRINTING_ID>.webp`
- Images (fallback): `https://images.talishar.net/public/cardimages/english/<ID>.webp`
- fabrary.net and cardvault.fabtcg.com block bots — don't fetch them directly.

## Layout

- `index.html`, `styles.css`, `src/{cards,engine,scenario,ui}.js` — front-end
- `katsu_sim.py` — optimizer (modes: default sweep / `deep <seed>` / `beam <width>` / `wide`)
- `docs/` — ROADMAP, ARCHITECTURE, specs/
- Serve locally with `python -m http.server` (ES modules don't run from file://).

## Current state (keep updated)

- Scenario record: **89 damage** (line in `src/scenario.js` solution field).
  Searches are capped (~4M nodes/start), so records are floors, not proofs.
- v0.2 done; next up: v0.3 (data-generated card pool, explicit deck zones,
  golden-line tests). See docs/ROADMAP.md.
