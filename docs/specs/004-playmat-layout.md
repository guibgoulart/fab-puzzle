# Spec 004 — Playmat layout (tabletop board)

- **Status:** v2 implemented (2026-06-12) — layout mirrors the OFFICIAL FaB
  playmat (see v2 section below; verified by headless screenshot at
  1680×860); chain-close animation and the touch pass remain open
- **Roadmap stage:** v0.3 → v0.4 (UI track)
- **Touches:** `index.html`, `styles.css`, `src/ui.js` (render only — no rules
  changes)

## Problem

The current UI is a dashboard (stat panels + card strips). Players think in
tabletop terms: a playmat with zones in their physical places, the combat
chain laid out as actual cards, equipment around the hero. Reference: Talishar
table view (screenshot, 2026-06-11): equipment column on one side
(Head/Chest/Arms/Legs), deck/banish/pitch/graveyard piles on the corners,
arsenal + active chain in the center field, hand along the bottom edge.

## Behavior

Board regions (CSS grid `grid-template-areas`, responsive):

```
┌─────────┬──────────────────────────────┬──────────┐
│ banish  │   COMBAT CHAIN (the field)   │ deck     │
│ pitch   │   cards laid left→right,     │ graveyard│
├─────────┤   full card art, link badges │──────────┤
│ head    ├──────────────────────────────┤ opponent │
│ chest   │   ARSENAL (face card)       │ life +   │
│ arms    │   + weapons (kodachis)       │ par bar  │
│ legs    ├──────────────────────────────┴──────────┤
│ (equip  │   HAND (fanned/row, bottom edge)        │
│  art)   │                                         │
└─────────┴─────────────────────────────────────────┘
```

- **Combat chain = the field**: every link is a real card (art, not a chip),
  slightly overlapping left→right like cards physically placed on a mat; link
  number + damage badge; combo links glow; closed segments slide into the
  graveyard pile (animated) when the chain closes.
- **Equipment slots** show real card art in fixed slots (greyed/rotated when
  used/destroyed); Kodachis next to arms as weapons.
- **Deck & graveyard as piles** with counters; clicking the graveyard opens a
  browser of its contents (needed for Bonds planning); pitch zone fans its
  cards on hover.
- **Hand at the bottom edge**, larger cards, slight fan; playable cards lift
  on hover; combo-active cards glow exactly as today.
- Stats (AP, resources, harmony, last attack) become a slim HUD strip, not
  panels. Log collapses into a drawer (toggle), full-height when open.
- The playmat background is themeable (see spec 005) with a subtle art
  backdrop behind the field, like a physical mat.
- Mobile: regions stack (chain → hand → equipment); piles become a top bar.

## v2 — official-playmat layout (2026-06-12 revision)

Reference: the official LSS playmat (and Talishar, which mirrors it). The
whole board becomes ONE mat surface with printed-style zone frames:

```
┌─────────────────────────────────────────────────────────────┐
│            C O M B A T   C H A I N  (links flow L→R)        │
├──────────────┬──────────────────────────────┬───────────────┤
│ HEAD         │                              │ GRAVEYARD     │
│ CHEST  ARMS  │  WEAPON │ HERO │ WEAPON      │ PITCH   DECK  │
│ LEGS         │        ARSENAL               │ BANISHED      │
├──────────────┴──────────────────────────────┴───────────────┤
│ HAND (sticky bar, table edge)                               │
└─────────────────────────────────────────────────────────────┘
```

- **Hero card front and center** (Katsu WTR076 by default; scenario `hero`
  override later), with a live harmony badge. **Weapons flank the hero** —
  Kodachi #1 left, Kodachi #2 right, each its own once-per-turn attack:
  clickable with glow, greyed + ✕ when spent, dashed empty frame when absent.
- **Right column = card-flow zones**: GRAVEYARD pile (click-browse), PITCH +
  DECK side by side, **BANISHED holds the playable banished cards** (Harmony/
  Katsu/Bonds/Lynx fetches live there, glowing — realism and utility in one
  zone).
- **Combat chain band across the top** of the mat, with a large faded
  "COMBAT CHAIN" lettering behind the links, like printed mats.
- **Personality pass**: leather/ink mat texture (pure CSS — vignette, grain,
  hairline gold zone frames), serif letterpress zone names (WEAPON, ARSENAL…)
  as watermarks in empty zones, themed via spec 005 tokens (ninja = ink +
  crimson; base = leather brown like the official mat). Playable, not
  gimmicky: interactions unchanged, no animation spam.
- Opponent + HUD collapse into one slim strip above the mat (life bar,
  damage, par + spoiler, AP/resources/harmony/link/last-attack).

## Non-goals

- No rules/engine changes — pure presentation; `ui.js` state transitions stay.
- No opponent board half (until scripted opponents, v0.4).
- No drag-and-drop (click/keyboard play stays; DnD is a later nicety).

## Implementation notes

- Restructure `index.html` into `<main class="board">` with named grid areas;
  keep all existing element IDs so `ui.js` render code changes are minimal
  (zones render into the same containers, repositioned by CSS).
- Card sizing via CSS vars (`--card-w`) per region; reuse `cardEl`.
- Chain rail logic from v0.3 carries over — same data (`S.chainView`), new
  presentation (full cards on the field instead of chips).
- Graveyard pile counter + click-to-browse modal reuses the existing modal kit.

## Acceptance

- [x] All zones visible in playmat positions (verified by headless screenshot
      at 1680×1500); stacked layout below 980px.
- [x] Chain shows played cards as card art (overlapping, link/damage badges,
      combo glow); closed segments dim — animated slide to the pile still TBD.
- [x] Equipment slots show art, used/destroyed state, stay clickable
      (Strap/Tunic/Kodachi).
- [x] Graveyard/pitch pile counters + click-to-browse modals.
- [ ] No regression in any interaction (payment, triggers, undo/redo,
      end-of-turn screen, editor) — needs a manual play-through; only static
      render was verified headlessly.
