// Scenario definitions. A scenario = starting game state + target record.
// Scenarios live as JSON in /scenarios; load one with ?scenario=<name>
// (a file in /scenarios) or ?scenario=<url>. DEFAULT_SCENARIO is the embedded
// fallback so the app still works without a fetch.

export async function loadScenario() {
  const p = new URLSearchParams(location.search).get("scenario");
  if (!p) return structuredClone(DEFAULT_SCENARIO);
  if (p.startsWith("local:")) {
    const sc = localScenarios()[p.slice(6)];
    if (!sc) throw new Error(`scenario "${p}": not in this browser's saved scenarios`);
    return structuredClone(sc);
  }
  const url = p.includes("/") || p.endsWith(".json") ? p : `scenarios/${p}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`scenario "${p}": HTTP ${res.status}`);
  const sc = await res.json();
  if (!Array.isArray(sc.hand)) throw new Error(`scenario "${p}": missing "hand" array`);
  return sc;
}

// Local scenario library (spec 006): a name → scenario map in localStorage.
// Good enough until scenarios get share links / a server.
const LS_SCENARIOS = "dojo_scenarios";

export function localScenarios() {
  try { return JSON.parse(localStorage.getItem(LS_SCENARIOS) || "{}"); }
  catch { return {}; }
}
export function saveLocalScenario(sc) {
  const all = localScenarios();
  all[sc.name] = sc;
  localStorage.setItem(LS_SCENARIOS, JSON.stringify(all));
}
export function deleteLocalScenario(name) {
  const all = localScenarios();
  delete all[name];
  localStorage.setItem(LS_SCENARIOS, JSON.stringify(all));
}

// Fallback hand-row hint when a scenario doesn't define its own `hint`.
export const DEFAULT_HINT =
  "find the maximum-damage line · all attacks hit · you choose the top of your deck";

export const DEFAULT_SCENARIO = {
  name: "Perfect hand vs. passive opponent",
  description: "Full Katsu pool through The Hunted / Rosetta / Super Slam. " +
    "All attacks hit, opponent never blocks, you choose what's on top of your deck " +
    "(justified in-game by Rushing River's stacking).",
  hint: "find the maximum-damage line · all attacks hit · you choose the top of your deck",
  opponentLife: 40,
  theme: "ninja", // visual theme (spec 005) — Katsu is a Ninja
  record: 104, // optimizer, 2026-06-11 — validated by tests/replays/golden-104.json
  hand: ["H_b", "H_b", "H_b", "S_r"],
  arsenal: "W_r",
  // Pre-stocked graveyard (counts against the 3-copy budget) — Bonds of
  // Ancestry / Lord of Wind can only use what is actually here. Spec 003.
  graveyard: ["GSW_r", "TPG_y", "RT_b", "RR_r", "FFist_y"],
  head: "lynx",       // mask | lynx | none
  chest: "strap",     // tunic | strap | none
  arms: "shuko",      // shuko | none
  legs: "boots",      // boots | none
  kodachis: 2,
  copiesPerCard: 3,
  enforceBanlist: true,     // Bonds of Ancestry yellow/blue are banned in CC
  allowUnverified: false,   // Become the Bottle (JP promo)
  solution: [
    "3x Ancestral Harmony — banish Bonds #1, #2 and #3 (all three!); combo attacks +3",
    "Activate Heartened Cross Strap: next attack action −2",
    "Surging Strike (hand, −2 via Strap → free): 5 — Boots destroyed on hit",
    "Whelming Gustwave (arsenal, COMBO): 7 — draws Whelming #2",
    "Bonds #1 (COMBO after Gustwave, 0c): 7 — trigger: GY GSW → fetch GSW #1 (this chain)",
    "GSW #1 (go again via Boots): 7 — Lynx fetches Retrace the Past",
    "Retrace (COMBO after Gustwave): 7 → names \"Surging Strike\" (!)",
    "Whelming #2 (COMBO again — last attack is named Surging Strike): 7 — draws Flood #1",
    "Bonds #2 (COMBO, 0c): 7 — trigger: GY Rushing River → fetch RR (this chain)",
    "Rushing River (no combo, go again via Boots): 6",
    "Flood of Force #1 (COMBO): 8 (Shuko) — reveals Flood #2 → hand",
    "Flood #2 (COMBO): 7 — reveals Flood #3 → hand",
    "Flood #3 (COMBO): 7 — reveals Break Tide → hand",
    "Break Tide (COMBO, 0c): 8 — on hit banishes GSW #2 → playable",
    "GSW #2: 7",
    "Bonds #3 (COMBO, 0c): 7 — trigger: GY Fluster(y) → fetch Fluster(r) (this chain)",
    "Fluster Fist (no combo): 7 — TOTAL 104",
  ],
};
