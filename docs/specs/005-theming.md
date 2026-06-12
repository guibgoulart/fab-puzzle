# Spec 005 — Theme system (class/archetype skins; Ninja first)

- **Status:** implemented (2026-06-12) — base + ninja themes, scenario `theme`
  field, 🎨 toggle with localStorage override
- **Roadmap stage:** v0.3 → v0.5 (UI track; Ninja theme ships with spec 004)
- **Touches:** `styles.css` (token layer), `index.html` (`data-theme`),
  `src/ui.js` (theme switch + persistence), future `themes/*.css`

## Problem

The UI should feel like the hero being played. Scenarios are hero-centric, so
the look should follow: a Ninja scenario gets a Ninja table. Today's palette
is hardcoded; we want hot-swappable themes per class/archetype, applied
automatically by the scenario's hero (Katsu → ninja) with manual override.

## Behavior

- A theme = a named set of design tokens + optional playmat art:
  `--bg`, `--panel`, `--accent`, `--combo-glow`, `--mat-image`,
  `--mat-overlay`, fonts for headers, glow/shadow intensities.
- `<body data-theme="ninja">` activates a theme; default falls back to the
  current dark look (`data-theme="base"`).
- Scenario JSON gains optional `"theme": "ninja"`; the loader applies it.
  A header toggle lets the player override; choice persists in localStorage.
- **Ninja theme (first)**: ink-dark blues/charcoal, crimson accent (Katsu's
  palette), gold combo glow kept (it's load-bearing UX), brushed/ink texture
  on panel edges, subtle mist motif on the playmat backdrop. Fast, sharp
  transitions (a ninja theme should feel *quick* — keep animations <150ms).
- Future themes by class (Warrior, Wizard…) or archetype; adding one must be
  CSS-only (new token block + optional mat image), no JS changes.
- Accessibility floor: all themes keep ≥4.5:1 contrast for text tokens and
  must not encode information in color alone (badges keep icons/text).

## Non-goals

- Per-card cosmetics, foils, animated mats.
- User-authored themes UI (a JSON/CSS drop-in is enough for contributors).
- Light mode (can be a theme later).

## Implementation notes

- Refactor `styles.css` so ALL colors/effects read from `:root` tokens;
  `[data-theme="ninja"]` overrides tokens only. Audit for hardcoded hex
  values outside the token block (there are several today).
- Mat art: local asset or none (CSS gradient fallback) — don't hotlink LSS
  art for the board itself (IP caution; see v1.0 legal review).
- Theme switch = one line (`document.body.dataset.theme`); persistence in
  localStorage `fpl_theme`; scenario `theme` applies unless overridden.

## Acceptance

- [ ] `data-theme` swap restyles the whole board with no layout shift.
- [ ] Ninja theme ships and is the default for the Katsu scenario.
- [ ] Combo glow, banned/unverified badges, why-unplayable hints remain
      legible in every theme (contrast checked).
- [ ] Adding a test theme requires zero JS edits.
