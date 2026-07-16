// UI + game flow for the Katsu puzzle. State transitions live here;
// rules predicates live in engine.js.

import { CARDS, IMG_PRIMARY, IMG_FALLBACK, XTARGETS, NAME_CHOICES, EQUIPMENT, KODACHI_IMG, HERO } from "./cards.js";
import { comboOk, comboBonus, effCost, hasGA, isLegal } from "./engine.js";
import { DEFAULT_SCENARIO, DEFAULT_HINT, loadScenario, localScenarios, saveLocalScenario, deleteLocalScenario } from "./scenario.js";
import { POOL } from "./data/pool.js";
import { icon, die, mountIcons } from "./icons.js";

let SCENARIO = structuredClone(DEFAULT_SCENARIO);
let S = null;
let HIST = [];
let FUT = []; // redo stack — cleared on any new play

/* ------------------------------------------------------------ state */
function newState() {
  const bud = {};
  for (const c in CARDS) bud[c] = isLegal(c, SCENARIO) ? SCENARIO.copiesPerCard : 0;
  for (const c of SCENARIO.hand) bud[c]--;
  if (SCENARIO.arsenal) bud[SCENARIO.arsenal]--;
  const gy = [...(SCENARIO.graveyard || [])];
  for (const c of gy) bud[c]--; // pre-stocked graveyard counts against copies
  const ban = [...(SCENARIO.banished || [])];
  for (const c of ban) bud[c]--; // pre-stocked banished (playable) also counts
  return {
    R: 0, ap: 1, dmg: 0, harmony: 0, last: null, link: 0,
    pendingDiscount: 0,
    tunicUsed: SCENARIO.chest !== "tunic",
    strapUsed: SCENARIO.chest !== "strap",
    headUsed: SCENARIO.head === "none",
    bootsGone: SCENARIO.legs !== "boots", boots: false,
    katsuUsed: false, firstHit: false,
    kod: SCENARIO.kodachis, low: 0,
    hand: [...SCENARIO.hand], ars: SCENARIO.arsenal || null,
    ban, banChain: [], banDead: [], pitchz: [], chainNames: [], bud, log: [], over: false,
    chainView: [], actions: 0,
    gy, chainCards: [], // graveyard + attack action cards on the OPEN chain
  };
}
function snap() {
  HIST.push(JSON.parse(JSON.stringify(S)));
  if (HIST.length > 300) HIST.shift();
  FUT = [];
}
function undo() { if (HIST.length) { FUT.push(JSON.parse(JSON.stringify(S))); S = HIST.pop(); render(); } }
function redo() { if (FUT.length) { HIST.push(JSON.parse(JSON.stringify(S))); S = FUT.pop(); render(); } }
function restart() {
  HIST.push(JSON.parse(JSON.stringify(S))); // restart itself is undoable
  FUT = []; S = newState(); render();
}
function log(m) { S.log.push(m); }
function budgetOpts(filter) {
  return Object.keys(CARDS).filter(c => S.bud[c] > 0 && filter(c)).map(c => ({ code: c }));
}

/* ------------------------------------------------------------ widgets */
const modalRoot = document.getElementById("modalRoot");
const $ = id => document.getElementById(id);

// Customizable deck cardback: a personal localStorage override wins, then the
// scenario's `cardBack`, else the default woven pattern. A value can be an
// image URL or one of the built-in preset keys.
const CARDBACKS = {
  fab:   { label: "Classic (woven)", cls: "cb-fab", text: "FaB" },
  ninja: { label: "Ninja (ink)", cls: "cb-ninja", text: "" },
  waves: { label: "Waves", cls: "cb-waves", text: "" },
};
function cardBackSetting() {
  return localStorage.getItem("dojo_cardback") || SCENARIO.cardBack || "fab";
}
function deckBackHTML() {
  const v = cardBackSetting();
  if (/^(https?:|data:|\.|\/)/.test(v))
    return `<div class="cardback img" style="background-image:url('${v.replace(/'/g, "%27")}')"></div>`;
  const p = CARDBACKS[v] || CARDBACKS.fab;
  return `<div class="cardback ${p.cls}">${p.text}</div>`;
}

export function cardEl(code, extra, extraClass) {
  const c = CARDS[code];
  const d = document.createElement("div");
  d.className = `card p${c.pitch ?? 0}` + (extraClass ? " " + extraClass : "");
  d.dataset.code = code;
  if (c.img) d.dataset.img = c.img;
  d.title = `${c.name} — cost ${c.cost}, pitch ${c.pitch}, power ${c.power ?? "—"}\n${c.text}` +
            (c.banned ? `\nBANNED: ${c.banned}` : "") + (c.unverified ? `\nUNVERIFIED: ${c.unverified}` : "");
  let inner = `<div class="fb">
      <div class="top"><span>${icon("resource")}${c.cost}</span><span>${icon("pitch")}${c.pitch ?? "-"}</span></div>
      <div class="name">${c.name}</div>
      <div class="text">${c.text}</div>
      <div class="pw">${c.power === null ? "—" : icon("power") + " " + c.power}</div>
    </div>`;
  if (c.img) {
    const fb = IMG_FALLBACK(c.img);
    inner += `<img src="${IMG_PRIMARY(c.img)}" loading="lazy"
      onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${fb}'}else{this.remove()}">`;
  }
  if (extra) inner += `<div class="badge">${extra}</div>`;
  else if (c.banned) inner += `<div class="badge warn">${icon("ban")} banned</div>`;
  else if (c.unverified) inner += `<div class="badge warn">${icon("warn")} unverified</div>`;
  d.innerHTML = inner;
  return d;
}

function modal(title, desc) {
  const bg = document.createElement("div"); bg.className = "modal-bg";
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<h3>${title}</h3>${desc ? `<p>${desc}</p>` : ""}`;
  bg.appendChild(m); modalRoot.appendChild(bg);
  return { bg, m };
}

// "Peek at the board": hide a pending-choice modal so the player can read
// the banished zone / hand / chain, then come back. The transparent backdrop
// keeps the board click-proof while the choice is pending.
function addPeek(bg, m) {
  const pk = document.createElement("button");
  pk.className = "iconbtn peekbtn"; pk.title = "Peek at the board";
  pk.innerHTML = icon("eye");
  pk.onclick = () => bg.classList.add("peeking");
  m.appendChild(pk);
  const pill = document.createElement("button");
  pill.className = "peekpill";
  pill.innerHTML = `${icon("undo")} Back to your choice`;
  pill.onclick = () => bg.classList.remove("peeking");
  bg.appendChild(pill);
}

function chooseCard(title, desc, opts, allowSkip, cb) {
  const { bg, m } = modal(title, desc);
  addPeek(bg, m);
  const cs = document.createElement("div"); cs.className = "cards";
  for (const o of opts) {
    const el = cardEl(o.code, o.label || null);
    el.onclick = () => { bg.remove(); cb(o); };
    cs.appendChild(el);
  }
  m.appendChild(cs);
  if (allowSkip) {
    const b = document.createElement("button"); b.textContent = "Skip";
    b.onclick = () => { bg.remove(); cb(null); };
    m.appendChild(b);
  }
}

function chooseName(title, desc, names, cb) {
  const { bg, m } = modal(title, desc);
  addPeek(bg, m);
  for (const n of names) {
    const b = document.createElement("button"); b.className = "namebtn"; b.textContent = n;
    b.onclick = () => { bg.remove(); cb(n); };
    m.appendChild(b);
  }
}

// Payment. Skipped entirely when the effective cost is 0 (incl. combo discounts).
function payModal(label, cost, isAttackAction, cb) {
  let eff = cost;
  let usedDiscount = false;
  if (isAttackAction && S.pendingDiscount > 0) {
    // Cross Strap discount is mandatory on the next attack action card
    eff = Math.max(0, cost - S.pendingDiscount);
    usedDiscount = true;
  }
  if (eff === 0) return cb({ ok: true, pitched: [], usedDiscount });
  // floating resources already cover it: pitching would be illegal anyway,
  // so there is no choice to make — pay silently, no modal
  if (S.R >= eff) return cb({ ok: true, pitched: [], usedDiscount });
  const { bg, m } = modal(`Pay for ${label}`, "");
  const pitched = [];
  const render = () => {
    const pv = pitched.reduce((a, i) => a + CARDS[S.hand[i]].pitch, 0);
    m.querySelector("h3").textContent = `Pay for ${label}`;
    m.querySelector("p")?.remove();
    // pitching is only legal while the cost still exceeds floating + selected
    const canAdd = S.R + pv < eff;
    const p = document.createElement("p");
    p.innerHTML = `Cost: <b>${cost}</b>${usedDiscount ? ` −${S.pendingDiscount} (Cross Strap) = <b>${eff}</b>` : ""} ·
      Resources: <b>${S.R}</b> · Selected pitch: <b>${pv}</b>${S.R + pv >= eff ? ` ${icon("check")} (excess floats` +
        `${S.hand.length > pitched.length ? " — cost covered, no further pitching" : ""})` : ""}`;
    m.insertBefore(p, m.children[1]);
    m.querySelector(".cards")?.remove();
    m.querySelectorAll("button").forEach(b => b.remove());
    const cs = document.createElement("div"); cs.className = "cards";
    S.hand.forEach((h, i) => {
      const sel = pitched.includes(i);
      const el = cardEl(h, sel ? `${icon("pitch")} PITCH` : null, sel ? "selected" : null);
      if (!sel && !canAdd) {
        el.classList.add("unplayable");
        el.title += "\nBLOCKED: floating resources already cover the cost — pitching another card is illegal";
      } else {
        el.onclick = () => {
          const k = pitched.indexOf(i);
          if (k >= 0) pitched.splice(k, 1); else pitched.push(i);
          render();
        };
      }
      cs.appendChild(el);
    });
    m.appendChild(cs);
    const ok = document.createElement("button"); ok.className = "primary";
    ok.textContent = "Confirm payment";
    ok.disabled = S.R + pv < eff;
    ok.onclick = () => { bg.remove(); cb({ ok: true, pitched: [...pitched], usedDiscount }); };
    const ca = document.createElement("button"); ca.textContent = "Cancel";
    ca.style.marginLeft = "8px";
    ca.onclick = () => { bg.remove(); cb({ ok: false }); };
    m.appendChild(ok); m.appendChild(ca);
  };
  render();
}

/* ------------------------------------------------------------ plays */
function endCheck() {
  if (S.ap <= 0 && !S.over) {
    S.over = true;
    log(`— END OF TURN — total damage: ${S.dmg}`);
    endModal();
  }
}

function resultText() {
  const rec = SCENARIO.record;
  return `The Floating Dojo — ${SCENARIO.name}\n` +
    `Damage: ${S.dmg}${rec ? ` / par ${rec}` : ""} in ${S.actions} actions` +
    (rec && S.dmg > rec ? " — NEW RECORD!" : rec && S.dmg === rec ? " — matched the par!" : "");
}

function endModal() {
  const rec = SCENARIO.record;
  const verdict =
    !rec ? "" :
    S.dmg > rec ? `${icon("trophy")} <b>You BEAT the optimizer's ${rec}!</b> Export the log and verify — this could be a new record.` :
    S.dmg === rec ? `${icon("trophy")} <b>You matched the par!</b> The optimizer found ${rec} too.` :
    S.dmg >= rec - 5 ? `So close — the par is <b>${rec}</b> (you're ${rec - S.dmg} away). Try another line!` :
    `The par is <b>${rec}</b>. Hint: the optimizer's line is in the menu, under <b>Solution</b>.`;
  const { bg, m } = modal("End of turn", "");
  m.innerHTML = `<h3>${icon("flag")} End of turn</h3>
    <div class="endscore"><span class="endnum">${S.dmg}</span> damage
      <span class="enddim">· ${S.actions} actions · chain reached link ${S.link}</span></div>
    <p>${verdict}</p>`;
  const row = document.createElement("div"); row.className = "row";
  const mk = (label, fn, primary) => {
    const b = document.createElement("button");
    if (primary) b.className = "primary";
    b.innerHTML = label; b.onclick = fn; row.appendChild(b);
  };
  mk(`${icon("restart")} Try again`, () => { bg.remove(); restart(); }, true);
  mk(`${icon("undo")} Undo last play`, () => { bg.remove(); undo(); });
  mk(`${icon("copy")} Copy result`, (e) => {
    navigator.clipboard?.writeText(resultText() + "\n\n" + S.log.join("\n"));
    e.currentTarget.innerHTML = `${icon("check")} copied`;
  });
  mk("Close", () => bg.remove());
  m.appendChild(row);
}

function applyPay(pay, cost) {
  let eff = cost;
  if (pay.usedDiscount) {
    eff = Math.max(0, cost - S.pendingDiscount);
    if (cost > 0) log(`   [Cross Strap] −${S.pendingDiscount} cost`);
    S.pendingDiscount = 0;
  }
  const codes = pay.pitched.map(i => S.hand[i]);
  pay.pitched.sort((a, b) => b - a).forEach(i => S.hand.splice(i, 1));
  for (const c of codes) {
    S.R += CARDS[c].pitch; S.pitchz.push(c);
    log(`   pitch: ${CARDS[c].name} (+${CARDS[c].pitch})`);
  }
  S.R -= eff;
}

function closeChain() {
  if (S.link > 0) S.chainView.push({ k: "close" });
  S.last = null; S.link = 0; S.chainNames = [];
  if (S.chainCards.length) {
    S.gy.push(...S.chainCards);
    log(`   chain closed: ${S.chainCards.map(c => CARDS[c].name).join(", ")} → graveyard`);
    S.chainCards = [];
  }
  if (S.banChain.length) {
    log(`   chain closed: ${S.banChain.map(c => CARDS[c].name).join(", ")} ` +
        `expire (Bonds fetches are playable "this combat chain" only)`);
    S.banChain = [];
  }
}

function playHarmony(idx) {
  snap();
  S.hand.splice(idx, 1);
  S.harmony++;
  S.actions++;
  closeChain(); // non-attack action closes the combat chain
  S.gy.push("H_b"); // non-attack action card goes to the graveyard on resolution
  S.chainView.push({ k: "action", name: `Harmony #${S.harmony}`, code: "H_b" });
  log(`Ancestral Harmony #${S.harmony}: attacks with combo get +1 this turn (chain closes)`);
  chooseCard("Harmony: banish the top of your deck",
    "You choose what's stacked on top. If it has combo, it's playable this turn (banished zone).",
    budgetOpts(c => CARDS[c].combo && CARDS[c].power !== null), true,
    (o) => {
      if (o) { S.bud[o.code]--; S.ban.push(o.code); log(`   banished top: ${CARDS[o.code].name} → playable`); }
      else log("   banished top: a non-combo card (nothing happens)");
      render();
    });
  render();
}

function activateStrap() {
  if (S.over || S.strapUsed || S.ap < 1) return;
  snap();
  S.strapUsed = true;
  S.pendingDiscount = 2;
  S.actions++;
  closeChain(); // it's an action — playing it closes the combat chain
  S.chainView.push({ k: "action", name: "Cross Strap −2" });
  log("Heartened Cross Strap destroyed: NEXT attack action card costs 2 less. Go again. (Chain closes.)");
  render();
}

function activateTunic() {
  if (S.over || S.tunicUsed) return;
  snap();
  S.tunicUsed = true;
  S.R += 1;
  log("Fyendal's Spring Tunic: remove 3 counters → gain 1 resource (instant).");
  render();
}

function hitTriggers(code, combo, done) {
  const steps = [];
  // Breeze Rider Boots: the PLAYER decides on each hit whether to destroy
  // them (the optimizer always destroys on the first hit — never worse, the
  // buff lasts the turn — but the choice is yours).
  if (!S.bootsGone && !S.boots)
    steps.push(next => {
      const { bg, m } = modal("Breeze Rider Boots (on hit)",
        "Destroy Breeze Rider Boots? Attack action cards with combo gain go again " +
        "this turn (including this attack). Or keep them for a later hit.");
      addPeek(bg, m);
      const yes = document.createElement("button"); yes.className = "primary";
      yes.textContent = "Destroy — combo attacks gain go again";
      yes.onclick = () => {
        S.boots = true;
        log("   [Breeze Rider Boots] destroyed: attack action cards with combo gain go again this turn");
        bg.remove(); next();
      };
      const no = document.createElement("button"); no.textContent = "Keep boots";
      no.style.marginLeft = "8px";
      no.onclick = () => { bg.remove(); next(); };
      m.appendChild(yes); m.appendChild(no);
    });
  // Katsu hero ability: first attack action hit of the turn
  if (!S.firstHit) {
    S.firstHit = true;
    const zeros = S.hand.filter(c => CARDS[c].cost === 0);
    if (zeros.length && !S.katsuUsed)
      steps.push(next => chooseCard("Katsu trigger (first attack action hit)",
        "Discard a 0-cost card → banish a combo card from your deck, playable this turn.",
        [...new Set(zeros)].map(c => ({ code: c, label: "discard" })), true,
        (o) => {
          if (o) {
            S.hand.splice(S.hand.indexOf(o.code), 1); S.katsuUsed = true;
            S.gy.push(o.code); // discarded → graveyard (spec 003)
            log(`   [Katsu] discards ${CARDS[o.code].name} → graveyard`);
            chooseCard("Katsu: search for a combo card", "Banished from deck, playable this turn.",
              budgetOpts(c => CARDS[c].combo && CARDS[c].power !== null), false,
              (p) => { S.bud[p.code]--; S.ban.push(p.code); log(`   [Katsu] banishes ${CARDS[p.code].name} → playable`); next(); });
          } else next();
        }));
  }
  // Head piece
  if (!S.headUsed) {
    if (SCENARIO.head === "mask" && S.link >= 3)
      steps.push(next => chooseCard("Mask of Momentum (3rd+ consecutive chain link to hit)",
        "Draw 1 — you choose the top (stacked deck).",
        budgetOpts(() => true), true,
        (o) => { if (o) { S.headUsed = true; S.bud[o.code]--; S.hand.push(o.code); log(`   [Mask] draws ${CARDS[o.code].name}`); } next(); }));
    if (SCENARIO.head === "lynx")
      // ask whether to destroy the Mask first (like Breeze Rider Boots);
      // keeping it leaves the trigger available on a later hit this turn
      steps.push(next => {
        const { bg, m } = modal("Mask of the Pouncing Lynx (on hit)",
          "Destroy the Mask to search your deck for an attack action card with " +
          "base power ≤2 (playable this turn)? Or keep it for a later hit.");
        addPeek(bg, m);
        const yes = document.createElement("button"); yes.className = "primary";
        yes.textContent = "Destroy — search ≤2-power attack";
        yes.onclick = () => {
          S.headUsed = true;
          log("   [Lynx] destroyed: search for a ≤2-power attack action card");
          bg.remove();
          chooseCard("Mask of the Pouncing Lynx: fetch",
            "Banished from your deck, playable this turn.",
            budgetOpts(c => CARDS[c].power !== null && CARDS[c].power <= 2), true,
            (o) => { if (o) { S.bud[o.code]--; S.ban.push(o.code); log(`   [Lynx] fetches ${CARDS[o.code].name} → playable`); } next(); });
        };
        const no = document.createElement("button"); no.textContent = "Keep mask";
        no.style.marginLeft = "8px";
        no.onclick = () => { bg.remove(); next(); };
        m.appendChild(yes); m.appendChild(no);
      });
  }
  // Whelming Gustwave combo draw
  if (CARDS[code].name === "Whelming Gustwave" && combo)
    steps.push(next => chooseCard("Whelming Gustwave: draw 1",
      "You choose the top (best case / stacked deck).",
      budgetOpts(() => true), true,
      (o) => { if (o) { S.bud[o.code]--; S.hand.push(o.code); log(`   [Whelming] draws ${CARDS[o.code].name}`); } next(); }));
  // Mugenshi: fetch all Lords
  if (CARDS[code].name === "Mugenshi: RELEASE" && combo)
    steps.push(next => {
      const n = S.bud["Lord_b"];
      if (n > 0) {
        S.bud["Lord_b"] = 0;
        for (let i = 0; i < n; i++) S.hand.push("Lord_b");
        log(`   [Mugenshi] searches ${n}x Lord of Wind → hand`);
      }
      next();
    });
  // Break Tide: banish top, playable
  if (CARDS[code].name === "Break Tide" && combo)
    steps.push(next => chooseCard("Break Tide: banish the top card",
      "Playable until the end of your NEXT turn (this turn too, if you still have action points).",
      budgetOpts(c => CARDS[c].power !== null), true,
      (o) => { if (o) { S.bud[o.code]--; S.ban.push(o.code); log(`   [Break Tide] banishes ${CARDS[o.code].name} → playable`); } next(); }));
  const run = i => i >= steps.length ? done() : steps[i](() => { render(); run(i + 1); });
  run(0);
}

function playAttack(code, zone, idx) {
  if (S.over || S.ap < 1) return;
  const combo = comboOk(code, S.last) && CARDS[code].combo;
  const nm = CARDS[code].name;
  const cost = effCost(code, combo);
  payModal(nm, cost, true, (pay) => {
    if (!pay.ok) return;
    snap();
    if (zone === "hand") S.hand.splice(idx, 1);
    else if (zone === "ars") S.ars = null;
    else if (zone === "banc") S.banChain.splice(idx, 1);
    else S.ban.splice(idx, 1);
    applyPay(pay, cost);
    S.ap--; S.link++;
    S.chainCards.push(code); // stays on the chain; goes to graveyard on close

    const finish = (bonusX, finalName) => {
      let p = CARDS[code].power + (combo ? comboBonus(code, S.link) : 0);
      if (nm === "Lord of Wind") p = CARDS[code].power + (bonusX || 0);
      if (CARDS[code].combo) p += S.harmony;
      if (CARDS[code].power <= 2 && SCENARIO.arms === "shuko") {
        if (S.low === 1) { p += 1; log("   [Tiger Stripe Shuko] +1 (2nd attack with base power ≤2)"); }
        S.low++;
      }
      S.dmg += p;
      S.last = finalName || nm;
      S.chainNames.push(S.last);
      S.actions++;
      const entry = { k: "atk", code, name: S.last, p, combo, link: S.link };
      S.chainView.push(entry);
      log(`> ${nm}${combo ? " (COMBO)" : ""}` +
          `${finalName && finalName !== nm ? ` → becomes "${finalName}"` : ""}` +
          `${nm === "Lord of Wind" && bonusX ? " X=" + bonusX : ""}: ${p} damage — total ${S.dmg}`);
      hitTriggers(code, combo, () => {
        const ga = hasGA(code, combo, S.boots, S.link);
        entry.ga = ga; // shown as a go-again die on the chain link
        if (ga) S.ap++;
        endCheck(); render();
      });
    };

    const preSteps = [];
    // Bonds search trigger — ONLY while the combo is active (it's part of the
    // combo grant). The banished card must actually be IN the graveyard;
    // the same-name copy is searched from the deck (budget). Spec 003.
    if (nm === "Bonds of Ancestry" && combo)
      preSteps.push((next) => {
        const opts = [...new Set(S.gy)]
          .filter(c => CARDS[c].combo && Object.keys(CARDS)
            .some(k => CARDS[k].name === CARDS[c].name && S.bud[k] > 0))
          .map(c => ({ code: c, label: "banish from GY + fetch" }));
        if (!opts.length) {
          log("   [Bonds] no combo card in the graveyard with a same-name copy left in deck — trigger fizzles");
          return next();
        }
        chooseCard("Bonds of Ancestry trigger (combo)",
          "Banish a combo card FROM YOUR GRAVEYARD → search your deck for a SAME-NAME copy, playable this combat chain.",
          opts, true,
          (o) => {
            if (o) {
              S.gy.splice(S.gy.indexOf(o.code), 1); // banished from the graveyard
              S.banDead.push(o.code); // → non-playable banished pile
              const best = Object.keys(CARDS)
                .filter(k => CARDS[k].name === CARDS[o.code].name && S.bud[k] > 0)
                .sort((a, b) => CARDS[b].power - CARDS[a].power)[0];
              S.bud[best]--; S.banChain.push(best);
              log(`   [Bonds] banishes ${CARDS[o.code].name} from GY → fetches copy (${best}) → playable THIS CHAIN`);
            }
            next();
          });
      });
    // Flood of Force reveal (combo)
    if (nm === "Flood of Force" && combo)
      preSteps.push((next) => chooseCard("Flood of Force: reveal the top card",
        "You choose the top. If it has combo: goes to your HAND (+3 and go again already counted).",
        budgetOpts(c => CARDS[c].combo && CARDS[c].power !== null), false,
        (o) => { S.bud[o.code]--; S.hand.push(o.code); log(`   [Flood] reveals ${CARDS[o.code].name} → hand`); next(); }));
    // Retrace the Past: name a card (combo)
    if (nm === "Retrace the Past" && combo)
      preSteps.push((next) => chooseName("Retrace the Past: name a card",
        "This card GETS the chosen name (matters for the next combos).",
        NAME_CHOICES, (n) => { log(`   [Retrace] names "${n}"`); next(undefined, n); }));
    // Become the Bottle: copy a name from the chain
    if (nm === "Become the Bottle")
      preSteps.push((next) => {
        const names = [...new Set(S.chainNames)];
        if (!names.length) return next();
        chooseName("Become the Bottle: copy a name", "Choose a card on the combat chain.",
          names, (n) => { log(`   [Become the Bottle] copies "${n}"`); next(undefined, n); });
      });
    // Lord of Wind: pay X (combo)
    if (nm === "Lord of Wind" && combo)
      preSteps.push((next) => {
        // X caps at S/W/Mug cards ACTUALLY in the graveyard (spec 003);
        // they shuffle back into the deck (budget) as part of the cost.
        const gyTargets = S.gy.filter(c => XTARGETS.includes(CARDS[c].name));
        const xt = gyTargets.length;
        const maxPitch = S.hand.reduce((a, c) => a + CARDS[c].pitch, 0);
        const maxX = Math.min(S.R + maxPitch, xt);
        const { bg, m } = modal("Lord of Wind: pay X",
          `X ≤ S/W/Mug cards in your graveyard (${xt}) and ≤ resources+pitch (${S.R}+${maxPitch}). ` +
          "Hand cards are pitched automatically if needed; shuffled cards return to the deck.");
        addPeek(bg, m);
        const inp = document.createElement("input");
        inp.type = "number"; inp.min = 0; inp.max = maxX; inp.value = maxX;
        m.appendChild(inp);
        const ok = document.createElement("button"); ok.className = "primary";
        ok.textContent = "Pay X"; ok.style.marginLeft = "10px";
        ok.onclick = () => {
          let x = Math.max(0, Math.min(maxX, parseInt(inp.value || "0", 10)));
          while (S.R < x && S.hand.length) {
            const c = S.hand.pop(); S.R += CARDS[c].pitch; S.pitchz.push(c);
            log(`   pitch for X: ${CARDS[c].name} (+${CARDS[c].pitch})`);
          }
          x = Math.min(x, S.R); S.R -= x;
          for (let k = 0; k < x; k++) {
            const c = S.gy.find(g => XTARGETS.includes(CARDS[g].name));
            S.gy.splice(S.gy.indexOf(c), 1);
            S.bud[c]++; // shuffled back into the deck
          }
          log(`   [Lord] X=${x}: shuffles ${x} S/W/Mug cards from graveyard into deck`);
          bg.remove(); next(x);
        };
        m.appendChild(ok);
      });

    let X, FN;
    const run = (i, x, fn) => {
      X = x !== undefined ? x : X; FN = fn !== undefined ? fn : FN;
      if (i >= preSteps.length) return finish(X, FN);
      preSteps[i]((xx, ff) => { render(); run(i + 1, xx, ff); });
    };
    run(0); render();
  });
}

function playKodachi() {
  if (S.over || S.ap < 1 || S.kod < 1) return;
  payModal("Harmonized Kodachi", 1, false, (pay) => {
    if (!pay.ok) return;
    snap();
    applyPay(pay, 1);
    S.ap--; S.kod--; S.link++;
    S.dmg += 1; S.last = "Kodachi"; S.chainNames.push("Kodachi");
    S.actions++;
    const ga = S.pitchz.some(c => CARDS[c].cost === 0);
    S.chainView.push({ k: "wpn", name: "Kodachi", img: KODACHI_IMG, p: 1, link: S.link, ga });
    log(`> Harmonized Kodachi: 1 damage — total ${S.dmg}${ga ? " (go again: 0-cost card in pitch)" : " (NO go again!)"}`);
    if (ga) S.ap++;
    endCheck(); render();
  });
}

/* ------------------------------------------------------------ render */
function render() {
  $("oppLife").textContent = `${Math.max(0, SCENARIO.opponentLife - S.dmg)} / ${SCENARIO.opponentLife}`;
  $("lifebarFill").style.width =
    `${Math.max(0, 100 * (SCENARIO.opponentLife - S.dmg) / SCENARIO.opponentLife)}%`;
  $("dmg").textContent = S.dmg;
  $("bestKnown").textContent = SCENARIO.record ? `${SCENARIO.record} damage` : "—";
  $("ap").textContent = S.ap;
  $("res").textContent = S.R;
  $("res").parentElement.classList.toggle("zero", S.R === 0);
  $("harm").textContent = "+" + S.harmony;
  $("last").textContent = S.last || "—";
  $("link").textContent = S.link;
  $("handCount").textContent = `${S.hand.length} cards`;
  $("scenarioName").textContent = SCENARIO.name;
  $("scenarioName").title = SCENARIO.description || "";
  $("scenarioHint").textContent = SCENARIO.hint || DEFAULT_HINT;
  $("btnSolution").style.display = SCENARIO.solution?.length ? "" : "none";
  $("btnUndo").disabled = !HIST.length;
  $("btnRedo").disabled = !FUT.length;

  const banner = $("banner");
  if (S.over) {
    banner.style.display = "block";
    const rec = SCENARIO.record;
    banner.innerHTML = `${icon("flag")} <b>End of turn!</b> Total damage: <b>${S.dmg}</b>` +
      (rec ? (S.dmg >= rec ? ` — ${icon("trophy")} you matched or beat the record!` :
              ` — scenario record: ${rec}. Try another line!`) : "");
  } else banner.style.display = "none";

  // equipment: compact paper-doll grid (head / weapon+chest+arms / legs).
  // Details live in the tooltip + hover peek; art carries the identity.
  const eq = $("equip"); eq.innerHTML = "";
  const slot = (slotName, info, used, onClick, sub, badge) => {
    const d = document.createElement("div");
    const active = onClick && !used && !S.over;
    d.className = "eqslot" + (used ? " used" : "") + (active ? " clickable" : "");
    d.dataset.slot = slotName.toLowerCase();
    d.innerHTML =
      `<div class="eqslotname">${slotName}</div>` +
      (info.img
        ? `<img src="${IMG_PRIMARY(info.img)}" loading="lazy"
             onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${IMG_FALLBACK(info.img)}'}else{this.remove()}">`
        : `<div class="eqempty">—</div>`) +
      (badge ? `<div class="eqbadge">${badge}</div>` : "");
    if (info.img) d.dataset.img = info.img;
    d.title = `${slotName}: ${info.name}${sub ? ` — ${sub}` : ""}` +
      (used ? " (used/destroyed)" : active ? " — CLICK to use" : "");
    if (active) d.onclick = onClick;
    eq.appendChild(d);
  };
  slot("Head", EQUIPMENT.head[SCENARIO.head], S.headUsed, null,
       SCENARIO.head === "lynx" ? "on hit: fetch ≤2-power attack" :
       SCENARIO.head === "mask" ? "3rd+ link hit: draw" : "");
  slot("Chest", EQUIPMENT.chest[SCENARIO.chest],
       SCENARIO.chest === "tunic" ? S.tunicUsed : SCENARIO.chest === "strap" ? S.strapUsed : false,
       SCENARIO.chest === "tunic" ? activateTunic : SCENARIO.chest === "strap" ? activateStrap : null,
       SCENARIO.chest === "tunic" ? "click — instant: +1 resource" :
       SCENARIO.chest === "strap" ? "click — action: next attack −2 (closes chain)" : "");
  slot("Arms", EQUIPMENT.arms[SCENARIO.arms], false, null,
       SCENARIO.arms === "shuko" ? "passive: 2nd ≤2-power attack +1" : "");
  slot("Legs", EQUIPMENT.legs[SCENARIO.legs], S.boots, null,
       SCENARIO.legs === "boots" ? "on any hit, your choice: destroy — combo cards get go again" : "");

  // hero card, center of the mat — weapons flank it (spec 004 v2)
  const heroEl = $("heroCard");
  heroEl.innerHTML =
    `<img src="${IMG_PRIMARY(HERO.img)}" loading="lazy"
       onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${IMG_FALLBACK(HERO.img)}'}else{this.remove()}">` +
    (S.harmony
      ? `<div class="herobuff" title="Each Ancestral Harmony gives your combo attacks +1 power this turn">` +
        `combo attacks +${S.harmony}${icon("power")}</div>`
      : "");
  heroEl.dataset.img = HERO.img;
  heroEl.title = `${HERO.name} — ${HERO.text}`;

  // Kodachis: one left, one right of the hero; each is its own
  // once-per-turn attack — left is spent first
  const totalKod = SCENARIO.kodachis;
  const spentKod = totalKod - S.kod;
  const weaponSlot = (el, exists, spent) => {
    el.innerHTML = "";
    el.className = "wslot";
    if (!exists) {
      el.innerHTML = `<div class="zoneghost">Weapon</div>`;
      return;
    }
    const canAttack = !spent && !S.over && S.kod > 0 && S.ap >= 1;
    el.className = "wslot armed" + (spent ? " used" : "") + (canAttack ? " clickable" : "");
    el.innerHTML =
      `<img src="${IMG_PRIMARY(KODACHI_IMG)}" loading="lazy"
         onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${IMG_FALLBACK(KODACHI_IMG)}'}else{this.remove()}">`;
    el.dataset.img = KODACHI_IMG;
    el.title = `Harmonized Kodachi — once per turn, 1 resource: attack for 1` +
      (spent ? " (already attacked)" : canAttack ? " — CLICK to attack" : "");
    if (canAttack) el.onclick = playKodachi;
  };
  weaponSlot($("weaponL"), totalKod >= 1, spentKod >= 1);
  weaponSlot($("weaponR"), totalKod >= 2, spentKod >= 2);

  // combat chain rail: every link this turn, closed segments dimmed
  const ch = $("chain"); ch.innerHTML = "";
  // groups split on close markers; the last group is the live chain
  const groups = [[]];
  for (const e of S.chainView) {
    if (e.k === "close") groups.push([]);
    else groups[groups.length - 1].push(e);
  }
  groups.forEach((g, gi) => {
    if (!g.length) return;
    const live = gi === groups.length - 1 && S.link > 0;
    const seg = document.createElement("div");
    seg.className = "railseg" + (live ? " live" : "");
    // dice only on the CURRENT attack (last attack of the live segment) —
    // earlier links keep their damage in the tooltip, not a covered die
    const lastAtk = live
      ? g.reduce((a, e, i) => (e.k === "action" ? a : i), -1)
      : -1;
    let stack = null; // consecutive Harmony cards collect into a vertical stack
    for (const [ei, e] of g.entries()) {
      const li = document.createElement("div");
      const aimg = e.k === "action" && e.code && CARDS[e.code]?.img;
      // a played non-attack action with art (Harmony): laid-down card, and
      // consecutive ones stack VERTICALLY into one slot
      if (aimg) {
        li.className = "raillink action-card";
        li.innerHTML =
          `<img src="${IMG_PRIMARY(aimg)}" loading="lazy"
             onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${IMG_FALLBACK(aimg)}'}else{this.remove()}">`;
        li.dataset.img = aimg;
        li.title = `${e.name} — non-attack action (closed the chain)`;
        if (!stack) { stack = document.createElement("div"); stack.className = "harmonystack"; seg.appendChild(stack); }
        stack.appendChild(li);
        continue;
      }
      stack = null; // any non-Harmony entry ends the current stack
      if (e.k === "action") {
        li.className = "raillink action";
        li.innerHTML = `${icon("action")}<div class="rname">${e.name}</div>`;
        li.title = `${e.name} — non-attack action (closed the chain)`;
      } else {
        li.className = "raillink" + (e.combo ? " combo" : "") + (e.k === "wpn" ? " weapon" : "");
        const img = e.img || (e.code && CARDS[e.code]?.img);
        li.innerHTML =
          (e.link ? `<div class="rlink">${e.link}</div>` : "") +
          (img ? `<img src="${IMG_PRIMARY(img)}" loading="lazy"
                   onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${IMG_FALLBACK(img)}'}else{this.remove()}">`
               : `<div class="rname">${e.name}</div>`) +
          (ei === lastAtk
            ? `<div class="rdice">` +
                (e.ga ? die("goagain", null, "mini", "go again") : "") +
                die("power", e.p, "mini", `${e.p} damage`) +
              `</div>`
            : "");
        li.title = `link ${e.link ?? "—"}: ${e.name}${e.combo ? " (COMBO)" : ""} — ${e.p} damage` +
          (e.ga ? " — go again" : "");
        if (img) li.dataset.img = img;
      }
      seg.appendChild(li);
    }
    ch.appendChild(seg);
  });
  if (!ch.childNodes.length)
    ch.innerHTML = '<span class="pill">— no attacks yet — chain closed —</span>';

  const zoneCards = (el, arr, zone, chainBadge) => {
    arr.forEach((c, i) => {
      if (c === null) return;
      const combo = comboOk(c, S.last) && CARDS[c].combo;
      // legality: explain WHY a card can't be played right now
      let reason = null;
      if (S.over) reason = "turn over";
      else if (S.ap < 1) reason = "no action points";
      else if (CARDS[c].power !== null) {
        let eff = effCost(c, combo);
        if (S.pendingDiscount > 0) eff = Math.max(0, eff - S.pendingDiscount);
        const pitchAvail = S.hand.reduce(
          (a, h, j) => (zone === "hand" && j === i) ? a : a + CARDS[h].pitch, 0);
        if (eff > S.R + pitchAvail)
          reason = `can't pay: needs ${eff}, have ${S.R}+${pitchAvail} pitch`;
      }
      const d = cardEl(c, combo ? `${icon("bolt")} Combo active` : (chainBadge ? `${icon("hourglass")} this chain` : null));
      if (combo) d.classList.add("comboOn");
      if (reason) {
        // disabled: just grey it out — the reason stays in the tooltip
        d.classList.add("unplayable");
        d.title += `\nBLOCKED: ${reason}`;
      } else if (CARDS[c].power === null) {
        d.onclick = () => playHarmony(i);
      } else {
        d.onclick = () => playAttack(c, zone, i);
      }
      el.appendChild(d);
    });
  };
  const renderZone = (id, arr, zone) => {
    const el = $(id); el.innerHTML = "";
    zoneCards(el, arr, zone, false);
    if (!el.childNodes.length) el.innerHTML = '<span class="pill">— empty —</span>';
  };
  renderZone("hand", S.hand, "hand");
  renderZone("arsenal", S.ars ? [S.ars] : [], "ars");
  // banished-but-playable: its own bottom tray, shown only when it has cards
  const bEl = $("banish"); bEl.innerHTML = "";
  zoneCards(bEl, S.ban, "ban", false);
  zoneCards(bEl, S.banChain, "banc", true);
  const banishN = bEl.childElementCount;
  $("banishTray").hidden = banishN === 0;
  $("banishCount").textContent = `${banishN} card${banishN === 1 ? "" : "s"}`;

  // piles: graveyard + pitch (face = last card in; click to browse)
  const pileFace = (el, arr) => {
    const top = arr.length ? CARDS[arr[arr.length - 1]] : null;
    el.innerHTML = top?.img
      ? `<img src="${IMG_PRIMARY(top.img)}" loading="lazy"
           onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${IMG_FALLBACK(top.img)}'}else{this.remove()}">`
      : `<div class="cardback empty">${top ? top.name : ""}</div>`;
  };
  pileFace($("gyFace"), S.gy);
  $("gyCount").textContent = S.gy.length;
  pileFace($("pitchFace"), S.pitchz);
  $("pitchCount").textContent = S.pitchz.length;
  // banished (out of the game) pile — shown only when something's there
  pileFace($("banDeadFace"), S.banDead);
  $("banDeadCount").textContent = S.banDead.length;
  $("banDeadPile").hidden = S.banDead.length === 0;
  // deck cardback — customizable (localStorage override → scenario → default)
  $("deckFace").innerHTML = deckBackHTML();

  $("log").textContent = S.log.join("\n");
  $("log").scrollTop = 1e9;
}

/* solution modal (spec 006) — deliberate click, spoiler-safe */
function solutionModal() {
  if (!SCENARIO.solution?.length) return;
  const { bg, m } = modal(
    `Optimizer's ${SCENARIO.record ? SCENARIO.record + "-damage " : ""}line`,
    "Spoiler — the strongest line found for this scenario.");
  const ol = document.createElement("ol"); ol.className = "solsteps";
  for (const step of SCENARIO.solution) {
    const li = document.createElement("li"); li.textContent = step; ol.appendChild(li);
  }
  m.appendChild(ol);
  const b = document.createElement("button"); b.textContent = "Close";
  b.onclick = () => bg.remove();
  m.appendChild(b);
}

/* ------------------------------------------------------------ scenario editor */
function scenarioEditor() {
  const { bg, m } = modal("Scenario editor", "Configure the starting state, then apply & restart.");
  const sc = structuredClone(SCENARIO);
  sc.graveyard = sc.graveyard || [];
  sc.banished = sc.banished || [];

  const row = (label, el) => {
    const r = document.createElement("div"); r.className = "row";
    const l = document.createElement("label"); l.textContent = label;
    r.appendChild(l); r.appendChild(el); m.appendChild(r);
    return el;
  };
  const select = (opts, val, onch) => {
    const s = document.createElement("select");
    for (const [v, t] of opts) { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); }
    s.value = val; s.onchange = () => onch(s.value);
    return s;
  };
  const num = (val, min, max, onch) => {
    const i = document.createElement("input"); i.type = "number"; i.min = min; i.max = max; i.value = val;
    i.onchange = () => onch(parseInt(i.value || "0", 10));
    return i;
  };
  const check = (val, onch) => {
    const i = document.createElement("input"); i.type = "checkbox"; i.checked = val;
    i.onchange = () => onch(i.checked);
    return i;
  };
  const text = (val, onch, placeholder) => {
    const i = document.createElement("input"); i.type = "text"; i.value = val || "";
    i.style.flex = "1"; i.style.minWidth = "260px";
    if (placeholder) i.placeholder = placeholder;
    i.onchange = () => onch(i.value.trim());
    return i;
  };

  const eqOpts = part => Object.entries(EQUIPMENT[part]).map(([v, e]) => [v, e.name]);
  row("Name", text(sc.name, v => sc.name = v, "scenario title (shown in the header)"));
  row("Description", text(sc.description, v => sc.description = v, "tooltip on the scenario name"));
  row("Hint", text(sc.hint, v => sc.hint = v, "one-liner next to the hand (defaults to the standard goal)"));
  row("Opponent life", num(sc.opponentLife, 1, 99, v => sc.opponentLife = v));
  row("Record target", num(sc.record ?? 0, 0, 999, v => sc.record = v || null));
  row("Head", select(eqOpts("head"), sc.head, v => sc.head = v));
  row("Chest", select(eqOpts("chest"), sc.chest, v => sc.chest = v));
  row("Arms", select(eqOpts("arms"), sc.arms, v => sc.arms = v));
  row("Legs", select(eqOpts("legs"), sc.legs, v => sc.legs = v));
  row("Kodachis", num(sc.kodachis, 0, 2, v => sc.kodachis = v));
  row("Copies per card", num(sc.copiesPerCard, 1, 3, v => sc.copiesPerCard = v));
  row("Enforce CC banlist", check(sc.enforceBanlist, v => sc.enforceBanlist = v));
  row("Allow unverified cards", check(sc.allowUnverified, v => sc.allowUnverified = v));

  // zone pickers, browsing the FULL Katsu pool (generated data).
  // Explicit add-target — no modifier-key clicking.
  const pickerInfo = document.createElement("p");
  m.appendChild(pickerInfo);

  let addTarget = "hand";
  const targetRow = document.createElement("div"); targetRow.className = "row";
  const tLabel = document.createElement("label"); tLabel.textContent = "Add cards to";
  targetRow.appendChild(tLabel);
  const tBtns = {};
  for (const [t, lab] of [["hand", "Hand"], ["arsenal", "Arsenal"], ["graveyard", "Graveyard"], ["banished", "Banished"]]) {
    const b = document.createElement("button");
    b.textContent = lab; b.className = "seg";
    b.onclick = () => {
      addTarget = t;
      for (const k in tBtns) tBtns[k].classList.toggle("active", k === addTarget);
    };
    tBtns[t] = b; targetRow.appendChild(b);
  }
  tBtns.hand.classList.add("active");
  m.appendChild(targetRow);

  const zoneLists = document.createElement("div"); zoneLists.className = "zonelists";
  m.appendChild(zoneLists);

  const controls = document.createElement("div"); controls.className = "row";
  const search = document.createElement("input");
  search.type = "text"; search.placeholder = "search the full pool…";
  const classSel = document.createElement("select");
  for (const [v, t] of [["all", "Ninja + Generic"], ["Ninja", "Ninja only"], ["Generic", "Generic only"]]) {
    const o = document.createElement("option"); o.value = v; o.textContent = t; classSel.appendChild(o);
  }
  const implLab = document.createElement("label");
  const implChk = document.createElement("input"); implChk.type = "checkbox"; implChk.checked = true;
  implLab.append(implChk, " playable only");
  const bannedLab = document.createElement("label");
  const bannedChk = document.createElement("input"); bannedChk.type = "checkbox"; bannedChk.checked = false;
  bannedLab.append(bannedChk, " banned cards");
  bannedLab.title = "CC-banned cards are hidden by default — toggle to browse them";
  const poolCount = document.createElement("span"); poolCount.className = "pill";
  controls.append(search, classSel, implLab, bannedLab, poolCount);
  m.appendChild(controls);
  const gallery = document.createElement("div"); gallery.className = "cards";
  m.appendChild(gallery);

  // card element for pool entries without encoded rules (browsable, not playable)
  const poolEl = (p) => {
    const d = document.createElement("div");
    d.className = `card p${p.pitch ?? 0} unplayable`;
    if (p.img) d.dataset.img = p.img;
    d.title = `${p.name} — ${p.typeText}\n${p.text}` +
      (p.ccBanned ? "\nBANNED in CC" : "") +
      "\nLOCKED: rules not encoded yet — not playable (contributions welcome!)";
    let inner = `<div class="fb">
        <div class="top"><span>${icon("resource")}${p.cost ?? "—"}</span><span>${icon("pitch")}${p.pitch ?? "—"}</span></div>
        <div class="name">${p.name}</div>
        <div class="text">${p.text.slice(0, 120)}</div>
        <div class="pw">${p.power === null ? "—" : icon("power") + " " + p.power}</div>
      </div>`;
    if (p.img) {
      const fb = IMG_FALLBACK(p.img);
      inner += `<img src="${IMG_PRIMARY(p.img)}" loading="lazy"
        onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${fb}'}else{this.remove()}">`;
    }
    inner += `<div class="badge">${p.ccBanned ? icon("ban") + " banned · " : ""}${icon("lock")} rules TBD</div>`;
    d.innerHTML = inner;
    return d;
  };

  const renderGallery = () => {
    const q = search.value.trim().toLowerCase();
    const cls = classSel.value;
    const list = POOL.filter(p =>
      (!q || p.name.toLowerCase().includes(q) || p.text.toLowerCase().includes(q)) &&
      (cls === "all" || p.types.includes(cls)) &&
      (!implChk.checked || p.code) &&
      // banned cards live in their own toggle, hidden from the normal pool
      (bannedChk.checked ? p.ccBanned : !p.ccBanned));
    poolCount.textContent = `${list.length} cards`;
    gallery.innerHTML = "";
    for (const p of list.slice(0, 72)) {
      let el;
      if (p.code) {
        el = cardEl(p.code);
        el.onclick = () => {
          if (addTarget === "arsenal") sc.arsenal = p.code;
          else if (addTarget === "graveyard") { if (sc.graveyard.length < 15) sc.graveyard.push(p.code); }
          else if (addTarget === "banished") { if (sc.banished.length < 15) sc.banished.push(p.code); }
          else if (sc.hand.length < 4) sc.hand.push(p.code);
          refresh();
        };
      } else el = poolEl(p);
      gallery.appendChild(el);
    }
    if (list.length > 72) {
      const more = document.createElement("span"); more.className = "pill";
      more.textContent = `… ${list.length - 72} more — refine the search`;
      gallery.appendChild(more);
    }
  };
  search.oninput = renderGallery;
  classSel.onchange = renderGallery;
  implChk.onchange = renderGallery;
  bannedChk.onchange = renderGallery;

  const refresh = () => {
    // copy-budget sanity: hand + arsenal + graveyard + banished share the limit
    const counts = {};
    for (const c of [...sc.hand, ...(sc.arsenal ? [sc.arsenal] : []), ...sc.graveyard, ...sc.banished])
      counts[c] = (counts[c] || 0) + 1;
    const over = Object.keys(counts).filter(c => counts[c] > (sc.copiesPerCard ?? 3));
    pickerInfo.innerHTML =
      `Pick a target zone, then click cards in the gallery to add them.
       Click an entry below to remove it. The graveyard is what Bonds of
       Ancestry / Lord of Wind can use — it counts against the copy budget.` +
      (over.length ? `<br><b class="warntext">${icon("warn")} over the ${sc.copiesPerCard ?? 3}-copy budget:
        ${over.map(c => CARDS[c].name).join(", ")}</b>` : "");
    zoneLists.innerHTML = "";
    const group = (label, items, removeAt) => {
      const wrap = document.createElement("div"); wrap.className = "zonegroup";
      const l = document.createElement("b"); l.textContent = label; wrap.appendChild(l);
      items.forEach((c, i) => {
        const b = document.createElement("button");
        b.innerHTML = `${CARDS[c].name} (${["", "r", "y", "b"][CARDS[c].pitch]}) ${icon("close")}`;
        b.title = "Click to remove";
        b.onclick = () => { removeAt(i); refresh(); };
        wrap.appendChild(b);
      });
      if (!items.length) {
        const e = document.createElement("span"); e.className = "pill";
        e.textContent = "empty"; wrap.appendChild(e);
      }
      zoneLists.appendChild(wrap);
    };
    group(`Hand ${sc.hand.length}/4`, sc.hand, i => sc.hand.splice(i, 1));
    group("Arsenal", sc.arsenal ? [sc.arsenal] : [], () => { sc.arsenal = null; });
    group(`Graveyard (${sc.graveyard.length})`, sc.graveyard, i => sc.graveyard.splice(i, 1));
    group(`Banished (${sc.banished.length})`, sc.banished, i => sc.banished.splice(i, 1));
    renderGallery();
  };
  refresh();

  // saved scenarios (localStorage — spec 006). Built-ins still load via
  // ?scenario=<name>; local saves via ?scenario=local:<name> or this picker.
  const savedRow = document.createElement("div"); savedRow.className = "row";
  const savedLabel = document.createElement("label"); savedLabel.textContent = "Saved scenarios";
  const savedSel = document.createElement("select");
  const refreshSaved = () => {
    savedSel.innerHTML = "";
    const names = Object.keys(localScenarios());
    if (!names.length) {
      const o = document.createElement("option");
      o.value = ""; o.textContent = "— none saved yet —"; savedSel.appendChild(o);
    }
    for (const n of names) {
      const o = document.createElement("option"); o.value = n; o.textContent = n;
      savedSel.appendChild(o);
    }
  };
  refreshSaved();
  const loadBtn = document.createElement("button"); loadBtn.textContent = "Load";
  loadBtn.onclick = () => {
    const saved = localScenarios()[savedSel.value];
    if (!saved) return;
    SCENARIO = structuredClone(saved);
    bg.remove(); HIST = []; FUT = []; S = newState(); render();
  };
  const delBtn = document.createElement("button"); delBtn.innerHTML = `${icon("close")} Delete`;
  delBtn.onclick = () => {
    if (!savedSel.value) return;
    deleteLocalScenario(savedSel.value); refreshSaved();
  };
  savedRow.append(savedLabel, savedSel, loadBtn, delBtn);
  m.appendChild(savedRow);

  // advanced JSON
  const det = document.createElement("details");
  det.innerHTML = "<summary>Advanced: raw JSON</summary>";
  const ta = document.createElement("textarea");
  ta.value = JSON.stringify(sc, null, 2);
  det.appendChild(ta);
  m.appendChild(det);

  const finalScenario = () => det.open ? JSON.parse(ta.value) : sc;
  const ok = document.createElement("button"); ok.className = "primary";
  ok.textContent = "Apply & restart"; ok.style.marginTop = "10px";
  ok.onclick = () => {
    try {
      SCENARIO = finalScenario(); bg.remove(); HIST = []; FUT = []; S = newState(); render();
    } catch (e) { alert("Invalid JSON: " + e.message); }
  };
  const save = document.createElement("button"); save.style.marginLeft = "8px";
  save.innerHTML = `${icon("check")} Save locally`;
  save.title = "Stores this scenario in your browser (localStorage), under its name";
  save.onclick = () => {
    try {
      const final = finalScenario();
      if (!final.name) { alert("Give the scenario a name first."); return; }
      saveLocalScenario(final); refreshSaved();
      save.innerHTML = `${icon("check")} Saved!`;
      setTimeout(() => { save.innerHTML = `${icon("check")} Save locally`; }, 1200);
    } catch (e) { alert("Invalid JSON: " + e.message); }
  };
  const ca = document.createElement("button"); ca.textContent = "Cancel"; ca.style.marginLeft = "8px";
  ca.onclick = () => bg.remove();
  m.appendChild(document.createElement("br"));
  m.appendChild(ok); m.appendChild(save); m.appendChild(ca);
}

/* ------------------------------------------------------------ piles */
function browsePile(title, arr, note) {
  const { bg, m } = modal(title, note);
  const cs = document.createElement("div"); cs.className = "cards";
  arr.forEach(c => cs.appendChild(cardEl(c)));
  if (!arr.length) {
    const p = document.createElement("p"); p.textContent = "— empty —";
    m.appendChild(p);
  }
  m.appendChild(cs);
  const b = document.createElement("button"); b.textContent = "Close";
  b.onclick = () => bg.remove();
  m.appendChild(b);
}

/* deck cardback chooser (saved per-browser in localStorage) */
function cardBackPicker() {
  const { bg, m } = modal("Deck cardback", "Pick a back for your deck — saved on this device.");
  const cur = cardBackSetting();
  const row = document.createElement("div"); row.className = "cards"; row.style.justifyContent = "flex-start";
  const pick = (val) => { localStorage.setItem("dojo_cardback", val); render(); bg.remove(); };
  for (const [key, p] of Object.entries(CARDBACKS)) {
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer";
    wrap.innerHTML = `<div class="cardback ${p.cls}" style="width:96px">${p.text}</div>` +
      `<span class="pill">${p.label}${key === cur ? " ✓" : ""}</span>`;
    wrap.onclick = () => pick(key);
    row.appendChild(wrap);
  }
  m.appendChild(row);
  const urlRow = document.createElement("div"); urlRow.className = "row";
  const lbl = document.createElement("label"); lbl.textContent = "Custom image URL";
  const inp = document.createElement("input"); inp.type = "text"; inp.style.flex = "1";
  inp.placeholder = "https://…/my-cardback.png";
  if (/^(https?:|data:|\.|\/)/.test(cur)) inp.value = cur;
  const use = document.createElement("button"); use.className = "primary"; use.textContent = "Use image";
  use.onclick = () => { if (inp.value.trim()) pick(inp.value.trim()); };
  urlRow.append(lbl, inp, use);
  m.appendChild(urlRow);
  const reset = document.createElement("button"); reset.textContent = "Reset to default";
  reset.onclick = () => { localStorage.removeItem("dojo_cardback"); render(); bg.remove(); };
  const close = document.createElement("button"); close.textContent = "Cancel"; close.style.marginLeft = "8px";
  close.onclick = () => bg.remove();
  m.appendChild(reset); m.appendChild(close);
}

/* ------------------------------------------------------------ onboarding */
function helpModal() {
  const { bg, m } = modal("How to play", "");
  m.innerHTML = `<h3>${icon("torii")} How to play</h3>
    <ul class="help">
      <li><b>Goal:</b> deal as much damage as possible in ONE turn. Beat the
          <b>par</b> — the best line the optimizer has found.</li>
      <li>All attacks hit, the opponent never blocks, and <b>you choose what's on
          top of your deck</b> (a stacked-deck assumption, justified by Rushing River).</li>
      <li><b>Click a card</b> to play it. Cards glowing <b>gold</b> have their
          combo active right now (it depends on the last attack's NAME).</li>
      <li><b>Greyed-out cards</b> can't be played right now (no action
          points, can't pay…). Hover a card for the reason and full rules text.</li>
      <li>Paying costs: pick cards to <b>pitch</b> in the payment dialog —
          excess resources float and stay available.</li>
      <li>Non-attack actions (Ancestral Harmony, Cross Strap) <b>close the
          combat chain</b> — combos and Bonds fetches don't survive that, and
          the chain's attack cards go to the <b>graveyard</b>.</li>
      <li>The <b>graveyard is real</b>: Bonds of Ancestry can only banish what
          is actually there (pre-stocked by the scenario, Katsu discards, or
          earlier closed chains). Cards on the OPEN chain aren't in it yet.</li>
      <li>The board reads like a playmat: equipment on the left (click Strap /
          Tunic / Kodachi to use them), the chain on the field, <b>deck /
          graveyard / pitch piles</b> on the right — click a pile to browse it
          (click the <b>deck</b> to change its cardback). Cards banished out of
          the game (e.g. Bonds' graveyard banish) form a <b>Banished</b> pile.
          When you have <b>banished cards you can play</b> (Harmony, Lynx,
          Bonds…), they appear in a tray beside your hand at the bottom.</li>
      <li><b>Undo/redo anything</b>: the arrow buttons, or Ctrl+Z / Ctrl+Y.
          Keyboard: <b>R</b> restart · <b>S</b> scenario editor · <b>L</b> log ·
          <b>?</b> this help. Everything else lives in the menu (top right):
          the optimizer's line (<b>Solution</b> — spoiler!), scenario editor,
          action log, theme, and this help.</li>
      <li>During a choice (Lynx, Harmony, Bonds…), use the <b>eye button</b>
          on the dialog to peek at the board, then come back to the choice.</li>
    </ul>`;
  const b = document.createElement("button"); b.className = "primary";
  b.textContent = "Got it — let's play";
  b.onclick = () => { localStorage.setItem("fpl_onboarded", "1"); bg.remove(); };
  m.appendChild(b);
}

/* ------------------------------------------------------------ boot */
function bindPeek() {
  const peek = $("peek");
  const img = peek.querySelector("img");
  img.onerror = () => {
    if (!img.dataset.fb && img.dataset.id) { img.dataset.fb = 1; img.src = IMG_FALLBACK(img.dataset.id); }
    else peek.style.display = "none";
  };
  document.addEventListener("mouseover", (e) => {
    const el = e.target.closest?.("[data-img]");
    if (!el) return;
    img.dataset.fb = ""; img.dataset.id = el.dataset.img;
    img.src = IMG_PRIMARY(el.dataset.img);
    peek.style.display = "block";
    // show on the side away from the cursor
    const left = e.clientX > innerWidth / 2;
    peek.style.left = left ? "16px" : "auto";
    peek.style.right = left ? "auto" : "16px";
  });
  document.addEventListener("mouseout", (e) => {
    if (e.target.closest?.("[data-img]")) $("peek").style.display = "none";
  });
}

export async function boot() {
  try {
    SCENARIO = await loadScenario();
  } catch (e) {
    console.error(e);
    alert(`Could not load the requested scenario (${e.message}) — using the default.`);
    SCENARIO = structuredClone(DEFAULT_SCENARIO);
  }
  mountIcons();
  $("btnReset").onclick = restart;
  $("btnUndo").onclick = undo;
  $("btnRedo").onclick = redo;
  $("btnScenario").onclick = scenarioEditor;
  $("btnHelp").onclick = helpModal;
  $("btnSolution").onclick = solutionModal;
  // hamburger menu: toggle on the button, close on item click / outside click
  const menu = $("menuDrop");
  $("btnMenu").onclick = (e) => { e.stopPropagation(); menu.classList.toggle("open"); };
  menu.querySelectorAll("button").forEach(b =>
    b.addEventListener("click", () => menu.classList.remove("open")));
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.(".menuwrap")) menu.classList.remove("open");
  });
  $("btnCopyLog").onclick = (e) => {
    navigator.clipboard?.writeText(S.log.join("\n"));
    const b = e.currentTarget;
    b.innerHTML = `${icon("check")} copied`;
    setTimeout(() => { b.innerHTML = `${icon("copy")} copy`; }, 1200);
  };
  // piles, log drawer, theme (specs 004/005)
  $("gyPile").onclick = () =>
    browsePile(`Graveyard (${S.gy.length})`, S.gy,
      "Bonds of Ancestry banishes combo cards from here; Lord of Wind shuffles S/W/Mug from here.");
  $("pitchPile").onclick = () =>
    browsePile(`Pitch zone (${S.pitchz.length})`, S.pitchz,
      "Pitched this turn (returns to the deck at end of turn — NOT the graveyard).");
  $("banDeadPile").onclick = () =>
    browsePile(`Banished (${S.banDead.length})`, S.banDead,
      "Banished out of the game (e.g. Bonds of Ancestry's graveyard banish) — not playable.");
  $("deckPile").onclick = cardBackPicker;
  $("btnLog").onclick = () => $("logDrawer").classList.toggle("open");
  $("btnCloseLog").onclick = () => $("logDrawer").classList.remove("open");
  document.body.dataset.theme =
    localStorage.getItem("fpl_theme") || SCENARIO.theme || "ninja";
  $("btnTheme").onclick = () => {
    const next = document.body.dataset.theme === "ninja" ? "base" : "ninja";
    document.body.dataset.theme = next;
    localStorage.setItem("fpl_theme", next);
  };
  document.addEventListener("keydown", (e) => {
    const t = e.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
    if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
    if ((e.ctrlKey && e.key.toLowerCase() === "y") ||
        (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "z")) { e.preventDefault(); redo(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const modalOpen = modalRoot.childElementCount > 0;
    if (e.key === "?") { e.preventDefault(); helpModal(); return; }
    if (modalOpen) return; // modals may be mandatory choices — never force-close
    if (e.key.toLowerCase() === "r") restart();
    if (e.key.toLowerCase() === "s") scenarioEditor();
    if (e.key.toLowerCase() === "l") $("logDrawer").classList.toggle("open");
  });
  bindPeek();
  S = newState();
  render();
  // ?nohelp=1 skips first-visit onboarding (screenshots / automated checks)
  if (!localStorage.getItem("fpl_onboarded") &&
      !new URLSearchParams(location.search).has("nohelp")) helpModal();
}
