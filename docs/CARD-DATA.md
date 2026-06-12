# Card data — sources & workflow

Single reference for where card text/JSON/images come from and how to query
them **without re-fetching anything**. Day-to-day card work (encoding a new
card, verifying rules text, finding printing IDs) must run against the local
snapshot — zero network calls, zero token churn on remote fetches.

## TL;DR workflow

```sh
# Look up card text / printings (offline, local snapshot):
node tools/card.mjs gustwave
node tools/card.mjs --id HNT054
node tools/card.mjs --set OMN --class Ninja
node tools/card.mjs --class Ninja --cc          # all CC-legal Ninja cards

# Refresh the snapshot (ONLY when a new set releases or banlist changes):
node tools/fetch-cards.mjs
```

The snapshot lives in `data/card-db.json` (~20 MB, **gitignored**).
`data/card-db.meta.json` (committed) records the source, fetch date, card
count, and set codes present — check it before assuming a set is available.

## Sources

### 1. the-fab-cube/flesh-and-blood-cards — PRIMARY

- Repo: <https://github.com/the-fab-cube/flesh-and-blood-cards>
- JSON used: `https://raw.githubusercontent.com/the-fab-cube/flesh-and-blood-cards/develop/json/english/card.json`
- Open-source (good for our v1.0 open-source goal), one file with every card:
  stats, plain rules text, keywords, per-format legality/banned flags, and all
  printings (the printing `id` like `HNT054` drives image URLs).
- **Lag warning**: cards land at/around official release, not during preview
  season. Snapshot of 2026-06-11 (90 sets, 4285 cards) does **not** include
  OMN (Omens of the Third Age) yet.

### 2. Official CardVault API — SECONDARY (previews & verification)

- Site: <https://cardvault.fabtcg.com> (the HTML site blocks bots; the API
  does not, verified 2026-06-11).
- Search: `GET https://api.cardvault.fabtcg.com/carddb/api/v1/advanced-search/?q=<query>&page_size=60&orderby=name`
  — returns `printed_rules_text`, `printed_pitch/cost/power/defense`,
  `printed_typebox`, `print_id`, `faces[].image`. No auth.
- Card detail: `GET https://api.cardvault.fabtcg.com/carddb/api/v1/card_id/<card_id>/`
  — all `card_prints` (languages, finishes, images) for one card.
- Use when a card isn't in the fab-cube snapshot yet (preview season — e.g.
  OMN today) or to double-check disputed wording against the official printed
  text. Cards encoded from CardVault before they exist in fab-cube get the
  `unverified` scenario flag (same pattern as Become the Bottle) until the
  snapshot catches up.

### 3. Images (no scraping needed)

- Official LSS CDN, complete: `https://d2wlb52bya4y8z.cloudfront.net/media/cards/large/<PRINTING_ID>.webp`
- Fallback (Talishar): `https://images.talishar.net/public/cardimages/english/<PRINTING_ID>.webp`
- CardVault `faces[].image` URLs work too (useful for preview cards that have
  no printing ID in fab-cube yet).

### Dead / blocked — do not use

- `cards.fabtcg.com` API — replaced by CardVault (above).
- `fabdb.net` — defunct.
- `fabrary.net` — blocks bots; fine as a human-browsing reference only.

## Rules for AI collaborators (token & correctness discipline)

1. **Never** download `card.json` ad hoc or read `data/card-db.json` directly
   into context (it's 20 MB). Query it: `node tools/card.mjs <name>`.
2. **Never** encode rules text from memory or store pages — print it with
   `tools/card.mjs` (or CardVault for preview cards) and encode what it says.
3. Refresh the snapshot only on set release / banlist update, then commit the
   new `card-db.meta.json` so the snapshot state is visible in git history.
4. If `card.mjs` finds nothing, check `card-db.meta.json` for the set code
   before concluding the card doesn't exist — it may just predate the
   snapshot (→ use CardVault, flag `unverified`).

## Later (Track S / v1.0)

If scenarios ever need server-side data (optimizer-as-a-service), wrap the
same snapshot in a tiny read-only endpoint rather than proxying third-party
APIs. The fab-cube repo also publishes versioned releases if we want pinned,
reproducible data instead of `develop`.
