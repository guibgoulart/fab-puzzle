# FaB Puzzle Lab

Chess-puzzle-style challenges for **Flesh and Blood TCG**: you get a configured
game state (hand, arsenal, equipment, stacked deck/graveyard) and must find the
**maximum-damage line** in a single turn.

First scenario: **Katsu, the Wanderer** with a perfect hand against a passive
opponent. Optimizer record: **90 damage** (starting life: 40).

## Run it

Static site, no build step. Because it uses ES modules, serve it over HTTP:

```bash
python -m http.server 8000   # then open http://localhost:8000
# or: npx serve .
```

Publishing: push to GitHub and enable **GitHub Pages** (root) — it works as-is.

## How to play

Click cards to play them. Every decision is a modal: payment/pitch, deck
reveals (you choose the top — justified in-game by Rushing River's stacking),
Katsu / Bonds / Lynx / Mask triggers, Retrace the Past naming, Lord of Wind's X.
Clickable equipment: **Heartened Cross Strap** (action: next attack action −2,
closes the chain) and **Fyendal's Spring Tunic** (instant: +1 resource).
Undo with `Ctrl+Z`. The scenario editor (⚙) configures loadout, hand, arsenal,
banlist enforcement, and the record target.

Model conventions (v0.2): all attacks hit; opponent never defends; max 3
copies per unique card (name + pitch) shared across all zones; CC banlist
enforced by default (Bonds of Ancestry yellow/blue banned 2024-07-08);
Become the Bottle is gated behind `allowUnverified` (JP promo, PEN037).

## Optimizer (`katsu_sim.py`)

Search (DFS with pruning/memoization + beam mode) over the same rules model,
used to compute each scenario's record:

```bash
python katsu_sim.py            # shallow sweep over hands/arsenals/equipment
python katsu_sim.py deep 89    # deep search on the best starts (seed = known floor)
python katsu_sim.py beam 4000  # beam search (width 4000)
```

Rule subtleties encoded (the ones that invalidate naive lines):

- **Bonds of Ancestry's search trigger is part of its combo** — it only fires
  if a *Gustwave* was the last attack this combat chain.
- Heartened Cross Strap is an **action**: activating it closes the combat chain.
- Flood of Force only gets +3/go again if the revealed card has combo.
- Fluster Fist's bonus counts attacks that have already hit (link − 1).

## Data & images

- Card data (canonical): [the-fab-cube/flesh-and-blood-cards](https://github.com/the-fab-cube/flesh-and-blood-cards)
- Images: official LSS CDN `https://d2wlb52bya4y8z.cloudfront.net/media/cards/large/<ID>.webp`,
  fallback [Talishar](https://github.com/Talishar/Talishar) CDN.

## Docs

- [Roadmap](docs/ROADMAP.md) — staged plan to a publishable product.
- [Architecture](docs/ARCHITECTURE.md) — modules and data flow.
- [Specs](docs/specs/) — one spec per feature (spec-driven, lightweight).
- [CLAUDE.md](CLAUDE.md) — instructions for AI collaborators.
- [CHANGELOG.md](CHANGELOG.md)
