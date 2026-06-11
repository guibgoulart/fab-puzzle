// Scenario definitions. A scenario = starting game state + target record.

export const DEFAULT_SCENARIO = {
  name: "Perfect hand vs. passive opponent",
  description: "Full Katsu pool through The Hunted / Rosetta / Super Slam. " +
    "All attacks hit, opponent never blocks, you choose what's on top of your deck " +
    "(justified in-game by Rushing River's stacking).",
  opponentLife: 40,
  record: 89, // best line found by katsu_sim.py (search floor — beat it!)
  hand: ["H_b", "H_b", "H_b", "S_r"],
  arsenal: "W_r",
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
    "Activate Heartened Cross Strap (pre-chain): next attack action −2",
    "Whelming Gustwave (arsenal, no combo): 6 — Boots destroyed on hit",
    "Bonds #1 (COMBO after Gustwave, 0c): 7 — trigger: GY Whelming(y) → fetch Whelming(r) #2 (this chain)",
    "Surging Strike (hand, −2 via Strap → free): 5",
    "Whelming #2 (COMBO): 7 — draws Retrace the Past",
    "Retrace (COMBO after Gustwave): 7 → names \"Rushing River\"; Lynx fetches Flood #1",
    "Flood of Force #1 (COMBO): 8 (Shuko) — reveals Flood #2 → hand",
    "Flood #2 (COMBO): 7 — reveals Flood #3 → hand",
    "Flood #3 (COMBO): 7 — reveals Gustwave of the Second Wind #1 → hand",
    "GSW #1 (no combo, go again via Boots): 7",
    "Bonds #2 (COMBO, 0c): 7 — trigger: GY GSW → fetch GSW #3",
    "GSW #3: 7",
    "Bonds #3 (COMBO, 0c): 7 — trigger: GY Fluster(y) → fetch Fluster Fist(r)",
    "Fluster Fist (no combo): 7 — TOTAL 89",
  ],
};
