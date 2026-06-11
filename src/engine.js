// Pure rules predicates for the Katsu puzzle engine.
// Mirrors katsu_sim.py — keep both in sync (see docs/specs/001-rules-engine.md).

import { CARDS } from "./cards.js";

export function comboOk(code, last) {
  if (!last) return false;
  const n = CARDS[code].name;
  if (["Whelming Gustwave", "Descendent Gustwave", "Gustwave of the Second Wind",
       "Tempest Palm Gustwave"].includes(n)) return last === "Surging Strike";
  if (n === "Bonds of Ancestry" || n === "Retrace the Past") return last.includes("Gustwave");
  if (n === "Mugenshi: RELEASE") return last === "Whelming Gustwave";
  if (n === "Lord of Wind") return last === "Mugenshi: RELEASE";
  if (n === "Dishonor") return last === "Bonds of Ancestry";
  if (n === "Rushing River") return last === "Torrent of Tempo";
  if (n === "Flood of Force" || n === "Break Tide")
    return last === "Rushing River" || last === "Flood of Force";
  if (n === "Fluster Fist") return last === "Open the Center";
  return false;
}

export function comboBonus(code, link) {
  const n = CARDS[code].name;
  if (["Whelming Gustwave", "Mugenshi: RELEASE", "Rushing River"].includes(n)) return 1;
  if (["Descendent Gustwave", "Dishonor", "Retrace the Past", "Tempest Palm Gustwave"].includes(n)) return 2;
  if (n === "Flood of Force" || n === "Break Tide") return 3;
  if (n === "Fluster Fist") return link - 1; // attacks that already hit this chain
  return 0;
}

export function effCost(code, combo) {
  let c = CARDS[code].cost;
  if (combo && CARDS[code].name === "Bonds of Ancestry") c -= 2;
  if (combo && CARDS[code].name === "Descendent Gustwave") c -= 1;
  return Math.max(0, c);
}

export function hasGA(code, combo, boots, link) {
  const n = CARDS[code].name;
  if (CARDS[code].ga) return true;
  if (boots && CARDS[code].combo) return true; // Breeze Rider Boots (destroyed)
  if (n === "Tempest Palm Gustwave" && link >= 3) return true;
  return combo && ["Whelming Gustwave", "Bonds of Ancestry", "Mugenshi: RELEASE", "Rushing River",
                   "Flood of Force", "Retrace the Past", "Gustwave of the Second Wind"].includes(n);
}

// Cards legal in this scenario's pool.
export function isLegal(code, scenario) {
  const c = CARDS[code];
  if (scenario.enforceBanlist && c.banned) return false;
  if (!scenario.allowUnverified && c.unverified) return false;
  return true;
}
