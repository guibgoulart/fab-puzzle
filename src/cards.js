// Card database for the Katsu puzzle pool.
// Data validated against the-fab-cube/flesh-and-blood-cards (canonical).
// Images: official LSS Card Vault CDN, with Talishar CDN as fallback.

export const IMG_PRIMARY = id => `https://d2wlb52bya4y8z.cloudfront.net/media/cards/large/${id}.webp`;
export const IMG_FALLBACK = id => `https://images.talishar.net/public/cardimages/english/${id}.webp`;

export const CARDS = {
  S_r:   {name:"Surging Strike", cost:2, pitch:1, power:5, combo:false, ga:true, img:"WTR107",
          text:"Go again."},
  W_r:   {name:"Whelming Gustwave", cost:0, pitch:1, power:3, combo:true, ga:false, img:"WTR110",
          text:"Combo (after Surging Strike): +1, go again, on hit draw a card."},
  W_y:   {name:"Whelming Gustwave", cost:0, pitch:2, power:2, combo:true, ga:false, img:"WTR111",
          text:"Combo (after Surging Strike): +1, go again, on hit draw a card."},
  D_r:   {name:"Descendent Gustwave", cost:1, pitch:1, power:3, combo:true, ga:true, img:"OUT074",
          text:"Go again. Combo (after Surging Strike): costs 1 less, +2."},
  D_y:   {name:"Descendent Gustwave", cost:1, pitch:2, power:2, combo:true, ga:true, img:"OUT075",
          text:"Go again. Combo (after Surging Strike): costs 1 less, +2."},
  B_r:   {name:"Bonds of Ancestry", cost:2, pitch:1, power:4, combo:true, ga:false, img:"OUT056",
          text:"Combo (after a *Gustwave*): costs 2 less, go again; when this attacks, banish a combo card from your graveyard → search your deck for a card with the same name, playable this combat chain."},
  B_y:   {name:"Bonds of Ancestry", cost:2, pitch:2, power:3, combo:true, ga:false, img:"OUT057",
          banned:"Banned in CC (2024-07-08)",
          text:"Combo (after a *Gustwave*): costs 2 less, go again; search trigger (same as red)."},
  B_b:   {name:"Bonds of Ancestry", cost:2, pitch:3, power:2, combo:true, ga:false, img:"OUT058",
          banned:"Banned in CC (2024-07-08)",
          text:"Combo (after a *Gustwave*): costs 2 less, go again; search trigger (same as red)."},
  Mug_y: {name:"Mugenshi: RELEASE", cost:1, pitch:2, power:4, combo:true, ga:false, img:"WTR083",
          text:"Combo (after Whelming Gustwave): +1, go again, on hit search your deck for every Lord of Wind → hand."},
  Lord_b:{name:"Lord of Wind", cost:0, pitch:3, power:2, combo:true, ga:false, img:"WTR081",
          text:"Combo (after Mugenshi: RELEASE): pay X → shuffle X cards named Surging Strike / Whelming Gustwave / Mugenshi from your graveyard into your deck; +X."},
  Dish_b:{name:"Dishonor", cost:0, pitch:3, power:2, combo:true, ga:false, img:"OUT051",
          text:"Combo (after Bonds of Ancestry): +2."},
  H_b:   {name:"Ancestral Harmony", cost:0, pitch:3, power:null, combo:false, ga:true, img:"HVY247",
          text:"Your attacks with combo get +1 this turn. Banish the top card of your deck; if it has combo, you may play it this turn. Go again."},
  T_r:   {name:"Torrent of Tempo", cost:1, pitch:1, power:5, combo:false, ga:true, img:"CRU069",
          text:"If this hits, it gains go again."},
  RR_r:  {name:"Rushing River", cost:0, pitch:1, power:3, combo:true, ga:false, img:"CRU060",
          text:"Combo (after Torrent of Tempo): +1, go again, on hit draw X and put X back on top in any order (stacks your deck)."},
  FF_y:  {name:"Flood of Force", cost:0, pitch:2, power:1, combo:true, ga:false, img:"CRU055",
          text:"Combo (after Rushing River or Flood of Force): reveal the top card; if it has combo → your hand, +3 and go again."},
  BT_y:  {name:"Break Tide", cost:0, pitch:2, power:2, combo:true, ga:false, img:"EVR038",
          text:"Combo (after Rushing River or Flood of Force): +3, dominate; on hit banish the top card, playable until the end of your next turn."},
  RT_b:  {name:"Retrace the Past", cost:0, pitch:3, power:2, combo:true, ga:false, img:"HNT249",
          text:"Combo (after a *Gustwave*): name a card → THIS gets that name, +2 and go again."},
  BtB_y: {name:"Become the Bottle", cost:0, pitch:2, power:2, combo:false, ga:true, img:"PEN037",
          unverified:"JP promo — CC legality unverified",
          text:"When this attacks, choose a card on the combat chain. This gets the chosen card's name. Go again."},
  GSW_r: {name:"Gustwave of the Second Wind", cost:0, pitch:1, power:4, combo:true, ga:false, img:"ROS245",
          text:"Combo (after Surging Strike): gains go again. (It IS a *Gustwave*.)"},
  TPG_y: {name:"Tempest Palm Gustwave", cost:0, pitch:2, power:3, combo:true, ga:false, img:"SUP246",
          text:"Combo (after Surging Strike): +2. If played at chain link 3 or higher: go again. (It IS a *Gustwave*.)"},
  FFist_r:{name:"Fluster Fist", cost:0, pitch:1, power:4, combo:true, ga:false, img:"WTR086",
          text:"Combo (if Open the Center was the last attack): +1 for each attack that has hit this combat chain."},
  FFist_y:{name:"Fluster Fist", cost:0, pitch:2, power:3, combo:true, ga:false, img:"WTR087",
          text:"Combo (if Open the Center was the last attack): +1 for each attack that has hit this combat chain."},
  FFist_b:{name:"Fluster Fist", cost:0, pitch:3, power:2, combo:true, ga:false, img:"WTR088",
          text:"Combo (if Open the Center was the last attack): +1 for each attack that has hit this combat chain."},
};

export const XTARGETS = ["Surging Strike", "Whelming Gustwave", "Mugenshi: RELEASE"];
export const NAME_CHOICES = ["Open the Center", "Surging Strike", "Rushing River",
                             "Whelming Gustwave", "Mugenshi: RELEASE", "Torrent of Tempo"];

export const EQUIPMENT = {
  head:  {mask:  {name: "Mask of Momentum", img: "WTR079"},
          lynx:  {name: "Mask of the Pouncing Lynx", img: "EVR037"},
          none:  {name: "—"}},
  chest: {tunic: {name: "Fyendal's Spring Tunic", img: "WTR150"},
          strap: {name: "Heartened Cross Strap", img: "WTR152"},
          none:  {name: "—"}},
  arms:  {shuko: {name: "Tiger Stripe Shuko", img: "UPR158"},
          none:  {name: "—"}},
  legs:  {boots: {name: "Breeze Rider Boots", img: "CRU053"},
          none:  {name: "—"}},
};

export const KODACHI_IMG = "CRU048";

export const HERO = {
  name: "Katsu, the Wanderer", img: "WTR076",
  text: "The first time an attack action card you control hits each turn, you may discard a 0-cost card: search your deck for a combo card, banish it — playable this turn.",
};
