# 006 — The Floating Dojo: rebrand + game-feel UI batch

**Status:** implemented (2026-06-12)
**Snapshot:** the pre-redesign UI is tagged `ui-snapshot-v0.2` — restore with
`git checkout ui-snapshot-v0.2 -- index.html styles.css src/`.

## Goal

Make the app read like a game, not a website, and fix a batch of UX issues
from the owner's wishlist. The product is now called **The Floating Dojo** (repo name
unchanged): training grounds where you drill damage lines against the
optimizer's par. Ninja theme stays the default.

## What shipped

1. **SVG icon system** (`src/icons.js`): every emoji replaced by inline SVG.
   - `icon(name)` returns a `currentColor` SVG string; `mountIcons()` fills
     static `<span data-icon="...">` placeholders in index.html.
   - Multi-color icons carry their own palette: the official-style
     **pitch/resource symbol** (silver ring, teal disc, red swirl — `res`)
     now represents floating resources in the HUD (the old "Res" label).
2. **Dice** (`die(type, value)` + `.die` CSS component): pseudo-3D faces.
   - `power` (yellow, power glyph + number): total damage in the HUD and
     per-link damage on the combat chain.
   - `goagain` (green): shown on chain links whose attack granted go again.
   - Faces/colors live in the `DICE` table in icons.js so future
     customization / 3D dice swap in there. 3D + a picker UI: future work.
3. **Combat chain**: links grew 66×92 → 98×137 and the band is taller.
   Kodachi links now show card art (bug: the chainView entry had no
   image reference — entries now carry `img`, render falls back to
   `e.img || CARDS[e.code].img`).
4. **Equipment paper-doll**: head/chest/legs stacked in the left column,
   arms alone in the right column's middle row.
5. **Uniform card size**: `--matcard-w` token — every card in every zone is
   the same width (hero, kodachis, equipment, hand, arsenal, banished,
   chain links, pile faces/backs, modal galleries), all at the real
   450/628 card aspect. Responsive breakpoints only override the token.
6. **Solution modal**: the topstrip `<details>` spoiler became an eye button
   in the header opening a modal ("Optimizer's N-damage line").
7. **Scenario-driven text + local scenarios**: header subtitle = scenario
   name (description as tooltip), hand-row hint = scenario `hint` (falls
   back to `DEFAULT_HINT`). Editor gained Name/Description/Hint fields and
   **Save locally / Load / Delete** against a `dojo_scenarios` localStorage
   map; `?scenario=local:<name>` loads a saved one.
8. **Game-feel pass**: slim header with icon-only buttons (tooltips keep the
   labels), HUD stats as beveled plaques, wordmark with a torii-gate glyph.
9. **v0.3.2 follow-ups** (owner feedback): final name **The Floating Dojo**;
   header collapsed to undo/redo/restart + a **hamburger menu** with labeled
   items (Solution = lightbulb, real cog for the editor); **peek-at-board**
   on choice modals (`addPeek` in ui.js — transparent backdrop keeps the
   board click-proof); **Breeze Rider Boots destroy is a per-hit player
   choice** (optimizer still auto-destroys on first hit — never worse);
   floating energy (swirl + count) lives **on the pitch pile card**, not in
   the HUD strip.

## Out of scope (roadmap)

- Playmat customization (custom `--mat-surface` image per theme/user).
- 3D dice + dice customization UI.
- Scenario share links / server-side scenario library.
