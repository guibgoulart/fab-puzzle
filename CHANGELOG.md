# Changelog

## v0.3.9-beta — 2026-07-16 — vector FaB symbols, pearl dice, tidier trays

- **RULES: pitching is only legal while the cost exceeds floating
  resources** (both engines). The optimizer no longer generates pitch
  options when R already covers the cost (this previously allowed "free"
  over-pitching, e.g. stocking a 0-cost card in the pitch zone for the
  Kodachi go-again check); the replay harness asserts the same rule per
  pitched card; the payment dialog blocks selecting further pitch cards
  once floating + selected covers the cost, and is **skipped entirely when
  floating resources already cover the cost** (nothing to decide — the
  attack just goes through). All golden replays still pass — the recorded
  104/96/13 lines were already legal.

- **Power symbol is the official coin**: `icon("power")` now renders
  Talishar's `symbol-attack.png` verbatim (black ring, yellow disc, black
  nib) — exactly how card text shows it. Three rounds of hand-drawn vector
  recreations (extracted nib, spearhead, traced mark) all read wrong at die
  size; the `tools/build-power-icon.ps1` extraction pipeline is deleted.
- **Resource swirl redrawn**: the pitch/energy symbol's three comma blades
  now wrap a ring like the official vortex instead of a detached fan; the
  floating-energy pip uses it too.
- **Chain cards stack like a real combat chain**: links overlap by ~42% of
  the card width (was 16px), newest on top; hover still lifts a covered
  card. Dice now render **only on the current attack** (last link of the
  live segment, bottom-right) — earlier links keep their damage in the
  tooltip instead of half-covered dice; closed segments show no dice.
- **GO AGAIN die text** nudged up 2px — it sat optically low.
- **Fix: giant power coin covering the hero card** — `.heroslot img
  { width: 100% }` also matched the buff badge's inline coin; the portrait
  rule is now direct-child only and the badge icon is sized 14px. (Latent
  since the playmat — the old washed-out raster made it invisible.)
- **Pitch pip colors inverted**: black disc with a red swirl inside a red
  ring (was red disc / black swirl).
- **Power coin is stamped into the die face**: on dice the coin blends via
  `mix-blend-mode: multiply` (+contrast and a hairline bottom highlight),
  so its disc takes the die's gold and the ring/nib read as engraved; the
  DMG plaque and card stats keep the bright official coin.
- **Banished (playable) tray only shows when it has cards** (reverts the
  always-visible behavior from v0.3.8 — the empty "— none —" tray was noise).
- Verified via headless-Edge screenshots (icon sheet + live board); golden
  replays still pass.

## v0.3.8-alpha — 2026-06-14 — chain/HUD polish, editable banished

- **Harmonies stack vertically**: consecutive laid-down Ancestral Harmonies
  overlap in a vertical pile (one rail slot) instead of spreading sideways;
  the Cross Strap marker no longer overlaps them (and is a compact chip).
- **Stylish damage counter**: the HUD total is now a crimson/gold "DMG DEALT"
  plaque instead of a die; dice power numbers sit tighter to the nib.
- **Clearer hero buff**: "combo +3" → "combo attacks +3 ⚔".
- **Scenario editor**: removed the icons from the Hand/Arsenal/Graveyard
  add-target buttons; added a **Banished** target.
- **Banished (playable) tray is always visible** (shows "— none —" when
  empty) and is now **customizable** — pre-stock it from a scenario's
  `banished` array (counts against the copy budget).

## v0.3.7-alpha — 2026-06-13 — banished pile, square dice, cardbacks

- **Non-playable Banished pile**: cards banished out of the game (e.g. the
  combo card Bonds of Ancestry banishes from your graveyard) now go to a
  Banished pile on the right (appears when non-empty, click to browse).
- **Played Ancestral Harmonies** are laid down in the chain — the full-size
  card rotated 90° to the right — overlapping each other ("used this turn"),
  card size kept constant.
- **Dice are perfect squares** (never rectangular) with the number beside
  the power nib (not under it); the square sizing holds even for the HUD
  total at 3 digits.
- **Customizable deck cardback**: click the deck to pick a built-in skin
  (Classic / Ninja / Waves) or paste an image URL; saved per-browser
  (`dojo_cardback`), with a scenario `cardBack` fallback.

## v0.3.6-alpha — 2026-06-13 — dice polish, chain harmonies, Lynx confirm

- **Dice**: bigger "GO AGAIN" text and a bigger power nib; the damage
  number now sits tight against the nib (smaller gap).
- **Used equipment / kodachis**: dropped the red ✕ overlay — they just dim
  and desaturate now.
- **Played Ancestral Harmonies** appear in the combat chain as their card
  art rotated 90° to the right ("used this turn"), stacked in the rail,
  instead of a dashed text marker.
- **"COMBO active"** badge is now **"Combo active"** (no all-caps).
- **Mask of the Pouncing Lynx** now asks Destroy / Keep on each hit (like
  Breeze Rider Boots) before the fetch, so you can save it for a later hit.

## v0.3.5-alpha — 2026-06-13 — banished play tray

- **Banished-but-playable cards** moved out of the right pile column into a
  sticky, hand-like tray at the bottom. It appears only when you have
  playable banished cards (Harmony/Lynx/Katsu/Bonds fetches) and sits to
  the right of the hand, pushing the centered hand left to fit both.

## v0.3.4-alpha — 2026-06-13 — disabled-card polish, banned-card toggle

- **Disabled cards** are now just greyed out (dim + desaturated) instead of
  stamping a red reason badge over the art; the reason stays in the tooltip.
- **Scenario editor**: CC-banned cards (e.g. Bonds of Ancestry yellow/blue)
  are hidden from the normal pool and live behind a new **"banned cards"**
  toggle next to "playable only".

## v0.3.3-alpha — 2026-06-12 — readable cards, official power icon, floating hand

- **Cards grew to 152px** (from 118px) everywhere — card text is readable
  in place; side mat columns now derive from `--matcard-w` via `calc()`.
- **Power icon** now uses the real LSS symbol: the nib is extracted from
  Talishar's `symbol-attack.png` and recolored white on transparent
  (`assets/symbol-power.png`, rebuilt by `tools/build-power-icon.ps1`).
  Hand-traced vectors never read cleanly, so we ship the official raster.
- **Dice bigger** (HUD 46px, chain 30px) and the go-again die now reads
  **"GO AGAIN"** stacked, like the real green die.
- **Hand bar centered + translucent**: still sticky, but only as wide as
  the cards, centered, with blur — it no longer blocks the view of the mat.
- Katana-framed mat shipped and was **reverted** same day (owner
  preference) — the frame SVG lives in git history (`7ef33f7`) if ever
  wanted again.

## v0.3.2-alpha — 2026-06-12 — menu, peekable choices, boots choice

- Name settled: **The Floating Dojo** (was briefly "The Dojo").
- **Hamburger menu**: header now shows only undo/redo/restart; Solution
  (lightbulb, labeled "spoiler!"), scenario editor, action log, theme and
  help moved into a labeled dropdown. The gear icon is a real cog now.
- **Peek at the board**: choice dialogs (Lynx, Harmony, Bonds, Katsu,
  Retrace, Lord of Wind X) get an eye button that hides the dialog so you
  can read the banished zone / hand / chain; a "Back to your choice" pill
  restores it. The board stays click-proof while a choice is pending.
- **Breeze Rider Boots are now a per-hit choice** (destroy or keep) instead
  of auto-destroying on the first hit; Lynx already offers on every hit and
  Katsu stays first-hit-only. UI-side freedom only: the optimizer still
  destroys on the first hit (never worse — the buff lasts the turn).
- **Floating energy moved onto the pitch pile**: the swirl icon + count now
  sits on the pitch card (dimmed at zero) instead of a HUD stat next to AP.

## v0.3.1-alpha — 2026-06-12 — The Floating Dojo (spec 006)

- **Rebrand**: the app is now **The Floating Dojo** (repo name unchanged). Slim
  game-style header: torii wordmark, icon-only buttons with tooltips.
  Pre-redesign UI tagged `ui-snapshot-v0.2` for rollback.
- **SVG icon system** (`src/icons.js`) — zero emojis left in the UI. The
  HUD's floating-resource counter ("Res") now uses an official-style
  **pitch swirl icon** (silver/teal/red) with a tooltip explaining it.
- **Dice**: damage is shown on yellow **power dice** (HUD total + per-link
  on the chain); links that granted **go again** get a green die. Faces
  configurable in `DICE` (3D dice: future).
- **Combat chain**: much taller band, bigger card chips, and the
  **kodachi links now show card art** (fixed missing image reference).
- **Equipment layout**: head/chest/legs stacked left, arms centered in a
  right column; **every card everywhere shares one size** (`--matcard-w`):
  hero, kodachis, equipment, hand, arsenal, banished, combat-chain links,
  graveyard/pitch/deck piles and modal galleries.
- **Solution spoiler** moved out of the HUD strip into an eye-button modal.
- **Scenario text is scenario-driven** (name in header, description as
  tooltip, per-scenario `hint` next to the hand) and the editor can now
  **save/load/delete local scenarios** (localStorage; also loadable via
  `?scenario=local:<name>`), plus edit name/description/hint.

## v0.3.0-alpha — 2026-06-12

### Playmat board (spec 004) + Ninja theme (spec 005) + editor revamp

- **Playmat layout**: the dashboard became a tabletop board — equipment
  column with real card art (clickable Strap/Tunic/Kodachi slots), the combat
  chain as overlapping cards on a mat-style field with HUD strip (AP,
  resources, harmony, link, last attack), deck/graveyard/pitch as piles with
  counters and click-to-browse modals, hand along the bottom edge, log in a
  slide-out drawer (L). Verified by headless-browser screenshot.
- **Theme system**: every color/effect now reads from CSS tokens under
  `body[data-theme]`. **Ninja theme** (ink-dark blues/charcoal, crimson
  accent, gold combo glow, mist-gradient mat) is the default for the Katsu
  scenario via the new scenario `theme` field; 🎨 toggles base/ninja and the
  choice persists. Adding a theme is CSS-only.
- **Scenario editor**: explicit "Add cards to: Hand / Arsenal / Graveyard"
  target selector replaces Shift/Alt-clicking; per-zone chip lists with
  one-click removal; warns when hand+arsenal+graveyard exceed the copy
  budget. `?nohelp=1` skips onboarding (for screenshots/automation).
- Equipment data: `EQUIPMENT` entries now carry printing IDs for art
  (WTR079/EVR037/WTR150/WTR152/UPR158/CRU053, Kodachi CRU048).
- Layout fix after first playtest feedback: equipment is a compact
  **paper-doll grid** (head / weapon+chest+arms / legs — 3 rows, details in
  tooltip + hover peek instead of giant labels; Kodachi count and used-✕ as
  overlays), and the **hand is a sticky bottom bar** — always visible, no
  scrolling, even in short windows (verified at 1680×780).
- **Official-playmat layout (spec 004 v2)**, from LSS mat references: the
  board is ONE textured mat (CSS-only leather/ink, vignette, hairline gold
  zone frames, serif letterpress zone names) with the **COMBAT CHAIN band
  across the top** behind faded mat lettering; **hero card (Katsu WTR076)
  front and center with one Kodachi on each side** — each its own
  once-per-turn attack, glowing when ready, ✕ when spent; equipment doll
  left (head / chest+arms / legs); **graveyard, pitch+deck, banished framed
  on the right** — banished holds the playable fetches, so realism and
  utility share the zone. HUD + opponent merged into one strip above the mat
  (par spoiler is a dropdown there). New `HERO` entry in cards.js.

### Explicit graveyard (spec 003) + playmat/theming specs

- **The graveyard is now a real zone** in both engines and the replay
  validator: scenarios pre-stock it (`"graveyard": [...]`, counts against the
  3-copy budget), Katsu discards go there, Harmony goes there on resolution,
  and the chain's attack action cards go there **when the chain closes** — so
  a Gustwave played on the open chain is NOT Bonds fodder yet.
- **Bonds of Ancestry** now banishes only combo cards actually in the
  graveyard (fetch still searches the deck for the same name). **Lord of
  Wind**'s X caps at S/W/Mug cards really in the graveyard and shuffles them
  back into the deck budget. The optimizer's hardcoded trigger list was
  replaced by graveyard-derived options (smaller AND correct).
- Default scenario pre-stocks `GSW_r, TPG_y, RT_b, RR_r, FFist_y` — chosen so
  the existing golden lines stay legal: **all goldens still pass** (96, 104).
- UI: graveyard panel with count, editor pre-stocks via Alt+click, onboarding
  explains the zone flow.
- New specs: **004 playmat layout** (tabletop board, Talishar-style zone
  positions, chain as real cards on the field) and **005 theme system**
  (class/archetype skins via CSS tokens, Ninja theme first) — implementation
  next.

- **Rules fixes** (found by checking every encoded card against the canonical
  DB via the new pipeline; all three were optimizer-side errors):
  - Tempest Palm Gustwave is YELLOW (pitch 2) — `TPG_r` → `TPG_y`.
  - Break Tide costs 0 (was 1 in the optimizer) — it's much better than the
    old searches assumed.
  - Cross Strap's −2 is consumed by the NEXT attack action card played, even
    a 0-cost one (the optimizer let it float past 0-cost attacks). This
    **invalidated the 89 line** (it discounted Surging Strike two attacks
    after activation).
- **Record arms race, resolved at 104**: under corrected rules the optimizer
  first reached only 90 — then **Guilherme played a 96 in the UI** (triple
  Bonds fetch chain into 3x Flood → Break Tide → Retrace finisher), exposing
  holes in the search: Break Tide's on-hit banish wasn't implemented at all,
  and Bonds couldn't fetch Rushing River. With those generators widened, the
  optimizer answered with **104** — Retrace renamed to "Surging Strike"
  re-arms a second Whelming combo, then the same Flood/Break Tide engine plus
  a Fluster Fist finisher. Both lines are goldens:
  `tests/replays/golden-96.json` (human), `golden-104.json` (record/par).
- **Replay harness**: `python katsu_sim.py replay [files]` steps golden-line
  JSONs (every choice explicit) through the rules and asserts the total —
  first real cross-engine validation (UI play ↔ Python rules).
- **UI/UX batch**: combat-chain rail (art chips, link numbers, damage, combo
  glow, dimmed closed segments), end-of-turn screen (verdict vs. par,
  copyable result+log), redo + undoable restart, why-unplayable badges,
  hover zoom, onboarding modal, keyboard shortcuts (R/S/?, Ctrl+Z/Y),
  log copy, Escape-proof mandatory choice modals.
- **Generated card pool**: `tools/build-cards.mjs` → `src/data/pool.js` —
  896 CC cards Katsu can run (311 Ninja, 585 Generic, banlist flags) from the
  local snapshot; scenario editor now has search/class/playable-only filters
  over the whole pool, with rules-not-encoded cards visible but gated.
- **Scenarios as JSON**: `/scenarios/*.json`, loadable via `?scenario=<name|url>`.
- Card-data workflow (docs/CARD-DATA.md): local snapshot `data/card-db.json`
  (gitignored, ~20 MB; committed metadata in `card-db.meta.json`) refreshed
  via `tools/fetch-cards.mjs`; offline lookup CLI `tools/card.mjs` for card
  text/printings/legality. Sources documented: the-fab-cube JSON (primary;
  no OMN yet), official CardVault API `api.cardvault.fabtcg.com` (secondary,
  for preview cards — works without auth; the HTML site blocks bots), LSS
  CDN + Talishar for images. fabdb.net dead, cards.fabtcg.com replaced.
- Roadmap revamp: v0.3 is now UI/UX-focused (combat-chain rail, action log,
  pitch UX, legality affordances, onboarding) + full Katsu CC pool including
  Omens of the Third Age (OMN) Ninja cards; v0.4 generalizes the engine into
  a hero-agnostic simulator core; after that the roadmap splits into Track S
  (simulator & optimizer, continuous) and Track P (puzzle product). v1.0 is
  framed as the open-source release.

## v0.2.1 — 2026-06-11

- Rules fix: **Bonds of Ancestry fetches are chain-scoped** ("you may play it
  this combat chain") — closing the chain (Harmony, Cross Strap) expires them.
  Both engines patched (`banChain` zone in UI, `banc` in optimizer).
- This invalidated the previous 90-damage line (it played a Bonds fetch after
  a mid-turn Cross Strap activation). Corrected scenario record: **89 damage**
  — and the optimal line now plays all three copies of Bonds of Ancestry.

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
