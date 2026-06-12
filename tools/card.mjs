#!/usr/bin/env node
// Offline card lookup against the local snapshot (data/card-db.json).
// This is the ONLY way card text should be checked during development —
// no network, no re-downloading the 20MB database. See docs/CARD-DATA.md.
//
// Usage:
//   node tools/card.mjs <name substring>          fuzzy name search
//   node tools/card.mjs --id HNT054               exact printing id
//   node tools/card.mjs --set OMN [--class Ninja] list a set, optional class filter
//   node tools/card.mjs --class Ninja --cc        all CC-legal cards of a class
// Flags: --full (rules text untruncated), --json (raw card objects)

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dbPath = path.join(root, "data", "card-db.json");

let cards;
try {
  cards = JSON.parse(await readFile(dbPath, "utf8"));
} catch {
  console.error(`Missing or unreadable ${dbPath}`);
  console.error("Run `node tools/fetch-cards.mjs` once to create the snapshot.");
  process.exit(1);
}

const args = process.argv.slice(2);
const flags = {};
const words = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--id" || args[i] === "--set" || args[i] === "--class")
    flags[args[i].slice(2)] = args[++i];
  else if (args[i].startsWith("--")) flags[args[i].slice(2)] = true;
  else words.push(args[i]);
}
const query = words.join(" ").toLowerCase();

if (!query && !flags.id && !flags.set && !flags.class) {
  console.error("Give a name substring, --id <ID>, --set <CODE>, or --class <Class>.");
  process.exit(1);
}

let hits = cards.filter((c) => {
  if (flags.id) return (c.printings ?? []).some((p) => p.id === flags.id);
  if (query && !c.name.toLowerCase().includes(query)) return false;
  if (flags.set && !(c.printings ?? []).some((p) => p.set_id === flags.set)) return false;
  if (flags.class && !(c.types ?? []).includes(flags.class)) return false;
  if (flags.cc && c.cc_legal === false) return false;
  return true;
});

if (hits.length === 0) {
  console.log("No matches.");
  process.exit(0);
}

if (flags.json) {
  console.log(JSON.stringify(hits, null, 2));
  process.exit(0);
}

const stat = (c, k) => (c[k] !== undefined && c[k] !== null && c[k] !== "" ? `${k} ${c[k]}` : null);

for (const c of hits.slice(0, flags.set || flags.class ? 200 : 25)) {
  const stats = ["pitch", "cost", "power", "defense"].map((k) => stat(c, k)).filter(Boolean);
  const ids = (c.printings ?? []).map((p) => p.id).filter(Boolean);
  const legality = [
    c.cc_legal === false ? "NOT CC-legal" : null,
    c.cc_banned ? "CC-BANNED" : null,
    c.cc_suspended ? "CC-suspended" : null,
    c.cc_living_legend ? "CC-LL" : null,
  ].filter(Boolean);
  let text = (c.functional_text_plain || c.functional_text || "").replace(/\s+/g, " ").trim();
  if (!flags.full && text.length > 300) text = text.slice(0, 300) + " …(--full)";

  console.log(`\n=== ${c.name} ${stats.length ? `[${stats.join(", ")}]` : ""}`);
  console.log(`    ${c.type_text ?? (c.types ?? []).join(" ")}`);
  if (legality.length) console.log(`    !! ${legality.join(", ")}`);
  if (text) console.log(`    ${text}`);
  console.log(`    printings: ${ids.join(", ")}`);
}
if (hits.length > 25 && !flags.set && !flags.class)
  console.log(`\n(${hits.length} matches, showing 25 — narrow the query)`);
