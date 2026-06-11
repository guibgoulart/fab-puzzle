// Scenario definitions. A scenario = starting game state + target record.

export const DEFAULT_SCENARIO = {
  name: "Perfect hand vs. passive opponent",
  description: "Full Katsu pool through The Hunted / Rosetta / Super Slam. " +
    "All attacks hit, opponent never blocks, you choose what's on top of your deck " +
    "(justified in-game by Rushing River's stacking).",
  opponentLife: 40,
  record: 90, // best line found by katsu_sim.py (search floor — beat it!)
  hand: ["H_b", "H_b", "H_b", "W_y"],
  arsenal: "GSW_r",
  head: "lynx",       // mask | lynx | none
  chest: "strap",     // tunic | strap | none
  arms: "shuko",      // shuko | none
  legs: "boots",      // boots | none
  kodachis: 2,
  copiesPerCard: 3,
  enforceBanlist: true,     // Bonds of Ancestry yellow/blue are banned in CC
  allowUnverified: false,   // Become the Bottle (JP promo)
  solution: [
    "3x Ancestral Harmony — banish Bonds(r) #1, Bonds(r) #2, Whelming(r) #1; combo attacks +3",
    "Gustwave of the Second Wind (arsenal, 0c): 7 — Boots destroyed; Katsu: discard Whelming(y) → banish Whelming(r) #2",
    "Bonds #1 (COMBO, 0c): 7 — trigger: GY GSW → fetch GSW #3",
    "GSW #3 (0c, go again via Boots): 7 — Lynx: fetch Retrace the Past #1",
    "Retrace #1 (COMBO after Gustwave): 7 → names \"Surging Strike\"",
    "Whelming(r) #1 (COMBO): 7 — draws Surging Strike(r)",
    "Bonds #2 (COMBO, 0c): 7 — trigger: GY Retrace → fetch Retrace #3",
    "Activate Heartened Cross Strap, then Surging Strike (0c): 5",
    "Whelming(r) #2 (COMBO): 7 — draws Flood of Force #1",
    "Retrace #3 (COMBO): 8 (Shuko) → names \"Rushing River\"",
    "Flood of Force #1 (COMBO): 7 — reveals Flood #2 → hand",
    "Flood #2 (COMBO): 7 — reveals Flood #3 → hand",
    "Flood #3 (COMBO): 7 — reveals Fluster Fist(r) → hand",
    "Fluster Fist (no combo, go again via Boots... but nothing left): 7 — TOTAL 90",
  ],
};
