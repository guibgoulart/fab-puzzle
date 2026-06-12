#!/usr/bin/env node
// Refresh the local card-database snapshot from the canonical source.
// Run ONLY when a new set releases or the banlist changes — day-to-day card
// work must use the local snapshot via `node tools/card.mjs` (see
// docs/CARD-DATA.md).
//
// Usage: node tools/fetch-cards.mjs

import { writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SOURCE =
  "https://raw.githubusercontent.com/the-fab-cube/flesh-and-blood-cards/develop/json/english/card.json";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");
const dbPath = path.join(dataDir, "card-db.json");
const metaPath = path.join(dataDir, "card-db.meta.json");

console.log(`Fetching ${SOURCE} ...`);
const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
const text = await res.text();
const cards = JSON.parse(text); // validate before writing

const setIds = new Set();
for (const card of cards)
  for (const p of card.printings ?? []) if (p.set_id) setIds.add(p.set_id);

await mkdir(dataDir, { recursive: true });
await writeFile(dbPath, text);
await writeFile(
  metaPath,
  JSON.stringify(
    {
      source: SOURCE,
      fetched_at: new Date().toISOString().slice(0, 10),
      card_count: cards.length,
      sets: [...setIds].sort(),
    },
    null,
    2,
  ) + "\n",
);

console.log(`Wrote ${dbPath} (${cards.length} cards, ${setIds.size} sets)`);
console.log(`Metadata in ${metaPath} — commit the metadata, not the DB.`);
