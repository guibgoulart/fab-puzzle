# Changelog

## v0.2 — 2026-06-11

- Real front-end: ES modules (`src/cards|engine|scenario|ui.js`), design tokens,
  consistent type scale, responsive layout. All UI text in English.
- Real card art from the official LSS CDN with Talishar fallback (all 24 cards).
- New pool encoded & verified vs the-fab-cube DB: Retrace the Past, Become the
  Bottle (unverified flag), Gustwave of the Second Wind, Tempest Palm Gustwave,
  Fluster Fist (r/y/b), Breeze Rider Boots, Bonds of Ancestry y/b (banned flag).
- Rules fixes: Bonds search trigger is combo-gated (invalidated old 98-damage
  lines); Cross Strap modeled as an action that closes the chain; mandatory
  −2 on next attack action; cost-0/combo-0 plays skip payment confirmation.
- Clickable equipment: Cross Strap (action) and Spring Tunic (instant).
- Scenario editor with loadout/hand/arsenal pickers, banlist & unverified
  toggles, advanced JSON. Damage bar, solution spoiler, Ctrl+Z undo.
- Scenario record (optimizer): **90 damage**.
- Docs: README (EN), ROADMAP, ARCHITECTURE, spec template + 001/002, CLAUDE.md.

## v0.1 — 2026-06-11

- Initial playable prototype (single HTML, pt-BR) + `katsu_sim.py` optimizer.
- Records: 71 (original pool), 79 (with CRU/EVR combo line), 90 (full new pool).
