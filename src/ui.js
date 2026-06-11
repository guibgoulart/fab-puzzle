// UI + game flow for the Katsu puzzle. State transitions live here;
// rules predicates live in engine.js.

import { CARDS, IMG_PRIMARY, IMG_FALLBACK, XTARGETS, NAME_CHOICES, EQUIPMENT } from "./cards.js";
import { comboOk, comboBonus, effCost, hasGA, isLegal } from "./engine.js";
import { DEFAULT_SCENARIO } from "./scenario.js";

let SCENARIO = structuredClone(DEFAULT_SCENARIO);
let S = null;
let HIST = [];

/* ------------------------------------------------------------ state */
function newState() {
  const bud = {};
  for (const c in CARDS) bud[c] = isLegal(c, SCENARIO) ? SCENARIO.copiesPerCard : 0;
  for (const c of SCENARIO.hand) bud[c]--;
  if (SCENARIO.arsenal) bud[SCENARIO.arsenal]--;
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
    ban: [], banChain: [], pitchz: [], chainNames: [], bud, log: [], over: false,
  };
}
function snap() { HIST.push(JSON.parse(JSON.stringify(S))); if (HIST.length > 300) HIST.shift(); }
function log(m) { S.log.push(m); }
function budgetOpts(filter) {
  return Object.keys(CARDS).filter(c => S.bud[c] > 0 && filter(c)).map(c => ({ code: c }));
}

/* ------------------------------------------------------------ widgets */
const modalRoot = document.getElementById("modalRoot");
const $ = id => document.getElementById(id);

export function cardEl(code, extra, extraClass) {
  const c = CARDS[code];
  const d = document.createElement("div");
  d.className = `card p${c.pitch ?? 0}` + (extraClass ? " " + extraClass : "");
  d.title = `${c.name} — cost ${c.cost}, pitch ${c.pitch}, power ${c.power ?? "—"}\n${c.text}` +
            (c.banned ? `\n⛔ ${c.banned}` : "") + (c.unverified ? `\n⚠ ${c.unverified}` : "");
  let inner = `<div class="stripe"></div>
    <div class="fb">
      <div class="top"><span>⛁${c.cost}</span><span>↺${c.pitch ?? "-"}</span></div>
      <div class="name">${c.name}</div>
      <div class="text">${c.text}</div>
      <div class="pw">${c.power === null ? "—" : "⚔ " + c.power}</div>
    </div>`;
  if (c.img) {
    const fb = IMG_FALLBACK(c.img);
    inner += `<img src="${IMG_PRIMARY(c.img)}" loading="lazy"
      onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${fb}'}else{this.remove()}">`;
  }
  if (extra) inner += `<div class="badge">${extra}</div>`;
  else if (c.banned) inner += `<div class="badge warn">⛔ banned</div>`;
  else if (c.unverified) inner += `<div class="badge warn">⚠ unverified</div>`;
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

function chooseCard(title, desc, opts, allowSkip, cb) {
  const { bg, m } = modal(title, desc);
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
  const { bg, m } = modal(`Pay for ${label}`, "");
  const pitched = [];
  const render = () => {
    const pv = pitched.reduce((a, i) => a + CARDS[S.hand[i]].pitch, 0);
    m.querySelector("h3").textContent = `Pay for ${label}`;
    m.querySelector("p")?.remove();
    const p = document.createElement("p");
    p.innerHTML = `Cost: <b>${cost}</b>${usedDiscount ? ` −${S.pendingDiscount} (Cross Strap) = <b>${eff}</b>` : ""} ·
      Resources: <b>${S.R}</b> · Selected pitch: <b>${pv}</b>${S.R + pv >= eff ? " ✓ (excess floats)" : ""}`;
    m.insertBefore(p, m.children[1]);
    m.querySelector(".cards")?.remove();
    m.querySelectorAll("button").forEach(b => b.remove());
    const cs = document.createElement("div"); cs.className = "cards";
    S.hand.forEach((h, i) => {
      const el = cardEl(h, pitched.includes(i) ? "↺ PITCH" : null,
                        pitched.includes(i) ? "selected" : null);
      el.onclick = () => {
        const k = pitched.indexOf(i);
        if (k >= 0) pitched.splice(k, 1); else pitched.push(i);
        render();
      };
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
  }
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
  S.last = null; S.link = 0; S.chainNames = [];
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
  closeChain(); // non-attack action closes the combat chain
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
  closeChain(); // it's an action — playing it closes the combat chain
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
  if (!S.bootsGone && !S.boots) {
    S.boots = true;
    log("   [Breeze Rider Boots] destroyed: attack action cards with combo gain go again this turn");
  }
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
            log(`   [Katsu] discards ${CARDS[o.code].name}`);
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
      steps.push(next => chooseCard("Mask of the Pouncing Lynx",
        "Destroy to search for an attack action card with base power ≤2, playable this turn.",
        budgetOpts(c => CARDS[c].power !== null && CARDS[c].power <= 2), true,
        (o) => { if (o) { S.headUsed = true; S.bud[o.code]--; S.ban.push(o.code); log(`   [Lynx] fetches ${CARDS[o.code].name} → playable`); } next(); }));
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
      log(`▶ ${nm}${combo ? " (COMBO)" : ""}` +
          `${finalName && finalName !== nm ? ` → becomes "${finalName}"` : ""}` +
          `${nm === "Lord of Wind" && bonusX ? " X=" + bonusX : ""}: ${p} damage — total ${S.dmg}`);
      hitTriggers(code, combo, () => {
        if (hasGA(code, combo, S.boots, S.link)) S.ap++;
        endCheck(); render();
      });
    };

    const preSteps = [];
    // Bonds search trigger — ONLY while the combo is active (it's part of the combo grant)
    if (nm === "Bonds of Ancestry" && combo)
      preSteps.push((next) => chooseCard("Bonds of Ancestry trigger (combo)",
        "Banish a combo card from your graveyard → search your deck for a SAME-NAME copy, playable this combat chain. (Consumes 2 copies of the budget.)",
        budgetOpts(c => CARDS[c].combo && CARDS[c].power !== null).filter(o => {
          const sameName = Object.keys(CARDS).filter(k => CARDS[k].name === CARDS[o.code].name && S.bud[k] > 0)
            .reduce((a, k) => a + S.bud[k], 0);
          return sameName >= 2;
        }).map(o => ({ code: o.code, label: "banish + fetch" })), true,
        (o) => {
          if (o) {
            S.bud[o.code]--;
            const best = Object.keys(CARDS)
              .filter(k => CARDS[k].name === CARDS[o.code].name && S.bud[k] > 0)
              .sort((a, b) => CARDS[b].power - CARDS[a].power)[0];
            S.bud[best]--; S.banChain.push(best);
            log(`   [Bonds] graveyard ${CARDS[o.code].name} → fetches copy (${best}) → playable THIS CHAIN`);
          }
          next();
        }));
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
        const xt = Object.keys(CARDS).filter(k => XTARGETS.includes(CARDS[k].name))
          .reduce((a, k) => a + S.bud[k], 0);
        const maxPitch = S.hand.reduce((a, c) => a + CARDS[c].pitch, 0);
        const maxX = Math.min(S.R + maxPitch, xt);
        const { bg, m } = modal("Lord of Wind: pay X",
          `X ≤ S/W/Mug targets in graveyard (${xt}) and ≤ resources+pitch (${S.R}+${maxPitch}). ` +
          "Hand cards are pitched automatically if needed.");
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
    const ga = S.pitchz.some(c => CARDS[c].cost === 0);
    log(`▶ Harmonized Kodachi: 1 damage — total ${S.dmg}${ga ? " (go again: 0-cost card in pitch)" : " (NO go again!)"}`);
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
  $("harm").textContent = "+" + S.harmony;
  $("last").textContent = S.last || "—";
  $("link").textContent = S.link;
  $("handCount").textContent = `${S.hand.length} cards`;
  $("scenarioName").textContent = SCENARIO.name;

  const banner = $("banner");
  if (S.over) {
    banner.style.display = "block";
    const rec = SCENARIO.record;
    banner.innerHTML = `🏁 <b>End of turn!</b> Total damage: <b>${S.dmg}</b>` +
      (rec ? (S.dmg >= rec ? " — 🏆 you matched or beat the record!" :
              ` — scenario record: ${rec}. Try another line!`) : "");
  } else banner.style.display = "none";

  // equipment
  const eq = $("equip"); eq.innerHTML = "";
  const add = (label, used, onClick) => {
    const d = document.createElement("div");
    d.className = "eq" + (used ? " used" : "") + (onClick && !used && !S.over ? " clickable" : "");
    d.textContent = label;
    if (onClick && !used && !S.over) d.onclick = onClick;
    eq.appendChild(d);
  };
  if (SCENARIO.head !== "none")
    add(EQUIPMENT.head[SCENARIO.head], S.headUsed, null);
  if (SCENARIO.chest === "tunic")
    add("Fyendal's Spring Tunic — click: +1 resource (instant)", S.tunicUsed, activateTunic);
  if (SCENARIO.chest === "strap")
    add("Heartened Cross Strap — click: next attack action −2 (action, closes chain)",
        S.strapUsed, activateStrap);
  if (SCENARIO.arms === "shuko") add("Tiger Stripe Shuko (passive)", false, null);
  if (SCENARIO.legs === "boots") add("Breeze Rider Boots (auto on 1st hit)", S.boots, null);
  add(`Harmonized Kodachi ×${S.kod}`, S.kod === 0, null);
  const kbtn = document.createElement("button");
  kbtn.textContent = "⚔ Attack with Kodachi (1 resource)";
  kbtn.disabled = S.over || S.kod < 1 || S.ap < 1;
  kbtn.onclick = playKodachi;
  eq.appendChild(kbtn);

  // chain
  const ch = $("chain"); ch.innerHTML = "";
  if (S.link === 0) ch.innerHTML = '<span class="pill">— chain closed —</span>';
  for (const l of S.log) {
    if (l.startsWith("▶")) {
      const d = document.createElement("div");
      d.className = "chip" + (l.includes("Kodachi") ? " weapon" : "");
      d.innerHTML = l.replace("▶ ", "").replace(/ — total \d+/, "")
                     .replace(/: (\d+) damage/, ": <b>$1</b>");
      ch.appendChild(d);
    }
  }

  const zoneCards = (el, arr, zone, chainBadge) => {
    arr.forEach((c, i) => {
      if (c === null) return;
      const combo = comboOk(c, S.last) && CARDS[c].combo;
      const playable = !S.over && S.ap >= 1 && CARDS[c].power !== null;
      const d = cardEl(c, combo ? "⚡ COMBO active" : (chainBadge ? "⏳ this chain" : null));
      if (combo) d.classList.add("comboOn");
      if (CARDS[c].power === null) {
        if (S.over || S.ap < 1) d.classList.add("unplayable");
        else d.onclick = () => playHarmony(i);
      } else if (playable) d.onclick = () => playAttack(c, zone, i);
      else d.classList.add("unplayable");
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
  const bEl = $("banish"); bEl.innerHTML = "";
  zoneCards(bEl, S.ban, "ban", false);
  zoneCards(bEl, S.banChain, "banc", true);
  if (!bEl.childNodes.length) bEl.innerHTML = '<span class="pill">— empty —</span>';

  const pz = $("pitch"); pz.innerHTML = "";
  S.pitchz.forEach(c => pz.appendChild(cardEl(c)));
  if (!S.pitchz.length) pz.innerHTML = '<span class="pill">— empty —</span>';

  $("log").textContent = S.log.join("\n");
  $("log").scrollTop = 1e9;

  // solution spoiler
  const sol = $("solution");
  sol.innerHTML = "";
  if (SCENARIO.solution?.length) {
    const det = document.createElement("details");
    det.innerHTML = `<summary>🧩 Spoiler: optimizer's ${SCENARIO.record}-damage line</summary>`;
    const ol = document.createElement("ol");
    for (const step of SCENARIO.solution) {
      const li = document.createElement("li"); li.textContent = step; ol.appendChild(li);
    }
    det.appendChild(ol); sol.appendChild(det);
  }
}

/* ------------------------------------------------------------ scenario editor */
function scenarioEditor() {
  const { bg, m } = modal("Scenario editor", "Configure the starting state, then apply & restart.");
  const sc = structuredClone(SCENARIO);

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

  row("Opponent life", num(sc.opponentLife, 1, 99, v => sc.opponentLife = v));
  row("Record target", num(sc.record ?? 0, 0, 999, v => sc.record = v || null));
  row("Head", select(Object.entries(EQUIPMENT.head), sc.head, v => sc.head = v));
  row("Chest", select(Object.entries(EQUIPMENT.chest), sc.chest, v => sc.chest = v));
  row("Arms", select(Object.entries(EQUIPMENT.arms), sc.arms, v => sc.arms = v));
  row("Legs", select(Object.entries(EQUIPMENT.legs), sc.legs, v => sc.legs = v));
  row("Kodachis", num(sc.kodachis, 0, 2, v => sc.kodachis = v));
  row("Copies per card", num(sc.copiesPerCard, 1, 3, v => sc.copiesPerCard = v));
  row("Enforce CC banlist", check(sc.enforceBanlist, v => sc.enforceBanlist = v));
  row("Allow unverified cards", check(sc.allowUnverified, v => sc.allowUnverified = v));

  // hand & arsenal pickers
  const pickerInfo = document.createElement("p");
  m.appendChild(pickerInfo);
  const gallery = document.createElement("div"); gallery.className = "cards";
  const refresh = () => {
    pickerInfo.innerHTML = `<b>Hand (${sc.hand.length}/4):</b> ${sc.hand.map(c => CARDS[c].name).join(", ") || "—"}
      · <b>Arsenal:</b> ${sc.arsenal ? CARDS[sc.arsenal].name : "—"}
      <br>Click a card to add to hand; Shift+click sets the arsenal; click hand entry below to remove.`;
    gallery.innerHTML = "";
    for (const code of Object.keys(CARDS)) {
      const el = cardEl(code);
      el.onclick = (ev) => {
        if (ev.shiftKey) sc.arsenal = code;
        else if (sc.hand.length < 4) sc.hand.push(code);
        refresh();
      };
      gallery.appendChild(el);
    }
    handList.innerHTML = "";
    sc.hand.forEach((c, i) => {
      const b = document.createElement("button");
      b.textContent = `✕ ${CARDS[c].name} (${["", "r", "y", "b"][CARDS[c].pitch]})`;
      b.onclick = () => { sc.hand.splice(i, 1); refresh(); };
      handList.appendChild(b);
    });
    const clearArs = document.createElement("button");
    clearArs.textContent = "✕ clear arsenal";
    clearArs.onclick = () => { sc.arsenal = null; refresh(); };
    handList.appendChild(clearArs);
  };
  const handList = document.createElement("div"); handList.className = "row";
  m.appendChild(handList);
  m.appendChild(gallery);
  refresh();

  // advanced JSON
  const det = document.createElement("details");
  det.innerHTML = "<summary>Advanced: raw JSON</summary>";
  const ta = document.createElement("textarea");
  ta.value = JSON.stringify(sc, null, 2);
  det.appendChild(ta);
  m.appendChild(det);

  const ok = document.createElement("button"); ok.className = "primary";
  ok.textContent = "Apply & restart"; ok.style.marginTop = "10px";
  ok.onclick = () => {
    try {
      const final = det.open ? JSON.parse(ta.value) : sc;
      SCENARIO = final; bg.remove(); HIST = []; S = newState(); render();
    } catch (e) { alert("Invalid JSON: " + e.message); }
  };
  const ca = document.createElement("button"); ca.textContent = "Cancel"; ca.style.marginLeft = "8px";
  ca.onclick = () => bg.remove();
  m.appendChild(document.createElement("br"));
  m.appendChild(ok); m.appendChild(ca);
}

/* ------------------------------------------------------------ boot */
export function boot() {
  $("btnReset").onclick = () => { HIST = []; S = newState(); render(); };
  $("btnUndo").onclick = () => { if (HIST.length) { S = HIST.pop(); render(); } };
  $("btnScenario").onclick = scenarioEditor;
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key === "z") { e.preventDefault(); $("btnUndo").click(); }
  });
  S = newState();
  render();
}
