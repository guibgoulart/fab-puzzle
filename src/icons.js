// SVG icon system (spec 006). No emojis anywhere in the UI — every glyph is
// an inline SVG so it scales crisply and follows the theme via currentColor.
// Multi-color icons (the FaB pitch/resource symbol, dice faces) carry their
// own palette.

// stroke-style chrome icon (inherits color from text)
const stroke = body =>
  `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
  `stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
// fill-style icon
const fill = body =>
  `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;

// The FaB resource swirl: three comma blades wrapping a ring, so it reads
// as a vortex (like the official symbol) instead of a detached fan.
const SWIRL_BLADE =
  "M21.3 12 A9.3 9.3 0 0 1 14.9 20.8 A11.5 11.5 0 0 0 16.4 14.6 " +
  "A4.6 4.6 0 0 0 12 9.5 A2.6 2.6 0 0 1 14.5 6.2 A9.3 9.3 0 0 1 21.3 12 Z";
const swirl = (color) =>
  `<g fill="${color}">` +
  `<path d="${SWIRL_BLADE}"/>` +
  `<path d="${SWIRL_BLADE}" transform="rotate(120 12 12)"/>` +
  `<path d="${SWIRL_BLADE}" transform="rotate(240 12 12)"/>` +
  `</g>`;

// The FaB power (attack) symbol, traced from the official mark: a hollow
// spearhead, tip up-left, with a barbed shoulder and a short straight tail
// sweeping down-right; the triangular window is punched out via fill-rule.
const NIB_PATH =
  "M4.5 1 L17.1 9.9 L13.5 14.3 L19.4 20.7 L16.9 23 " +
  "C15.5 20.9 14 19 12 17.7 C10.2 16.6 8.2 16 6.5 15.6 " +
  "C5.5 10.8 4.8 5.8 4.5 1 Z " +
  "M6.1 3.2 L14.6 11 L8.1 12.5 Z";
const nib =
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">` +
  `<path fill="currentColor" fill-rule="evenodd" d="${NIB_PATH}"/>` +
  `</svg>`;

const ICONS = {
  // chrome / controls
  undo: stroke(`<path d="M7 4 3 8l4 4"/><path d="M3 8h11a6 6 0 0 1 0 12h-5"/>`),
  redo: stroke(`<path d="M17 4l4 4-4 4"/><path d="M21 8H10a6 6 0 0 0 0 12h5"/>`),
  restart: stroke(`<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 3v4.3h-4.3"/>`),
  gear: stroke(`<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/><circle cx="12" cy="12" r="3"/>`),
  menu: stroke(`<path d="M4 6.5h16M4 12h16M4 17.5h16"/>`),
  bulb: stroke(`<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.2c.65.6 1 1.4 1 2.3V16h6v-.5c0-.9.35-1.7 1-2.3A6 6 0 0 0 12 3z"/>`),
  scroll: stroke(`<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>`),
  theme: stroke(`<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none"/>`),
  help: stroke(`<circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.6 2.6 0 1 1 3.6 2.4c-.8.34-1 .9-1 1.9"/><circle cx="12" cy="16.8" r=".6" fill="currentColor" stroke="none"/>`),
  eye: stroke(`<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>`),
  copy: stroke(`<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>`),
  check: stroke(`<path d="M4 12.5l5 5L20 6.5"/>`),
  close: stroke(`<path d="M5 5l14 14M19 5 5 19"/>`),
  search: stroke(`<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>`),
  // stats / game concepts
  bolt: fill(`<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/>`),
  lotus: fill(`<path d="M12 3c2.3 2.9 2.3 6.4 0 9.4C9.7 9.4 9.7 5.9 12 3z"/><path d="M4 8.5c3.2.5 5.6 2.6 6.6 5.8-3.3.4-5.9-1.6-6.6-5.8z"/><path d="M20 8.5c-.7 4.2-3.3 6.2-6.6 5.8 1-3.2 3.4-5.3 6.6-5.8z"/><path d="M4.5 15.5c2.4 2.6 5.1 3.6 7.5 3.6s5.1-1 7.5-3.6c-1.2 3.8-4.1 5.9-7.5 5.9s-6.3-2.1-7.5-5.9z"/>`),
  chain: stroke(`<path d="M9.5 14.5l5-5"/><path d="M11 6.5 12.6 5a3.9 3.9 0 0 1 5.5 5.5L16.4 12"/><path d="M13 17.5 11.4 19a3.9 3.9 0 0 1-5.5-5.5L7.6 12"/>`),
  sword: stroke(`<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/>`),
  trophy: stroke(`<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.7V17c0 .6-.5 1-1 1.2-1.2.5-2 2-2 3.8"/><path d="M14 14.7V17c0 .6.5 1 1 1.2 1.2.5 2 2 2 3.8"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>`),
  flag: stroke(`<path d="M5 22V4"/><path d="M5 4c4-2 8 2 14 0v9c-6 2-10-2-14 0"/>`),
  target: stroke(`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor" stroke="none"/>`),
  grave: stroke(`<path d="M6 21v-9a6 6 0 0 1 12 0v9"/><path d="M3.5 21h17"/><path d="M10 11.5h4M12 9.5v6"/>`),
  cards: stroke(`<rect x="8.5" y="5" width="8" height="12" rx="1"/><rect x="8.5" y="5" width="8" height="12" rx="1" transform="rotate(14 12.5 16)"/><rect x="8.5" y="5" width="8" height="12" rx="1" transform="rotate(-14 12.5 16)"/>`),
  hourglass: stroke(`<path d="M7 3h10M7 21h10M8 3v3.5l4 4.5 4-4.5V3M8 21v-3.5l4-4.5 4 4.5V21"/>`),
  ban: stroke(`<circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/>`),
  warn: stroke(`<path d="M12 3 2.5 19.5h19L12 3z"/><path d="M12 9.5v4.5"/><circle cx="12" cy="16.8" r=".5" fill="currentColor" stroke="none"/>`),
  lock: stroke(`<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>`),
  // non-attack action marker on the chain (closes it)
  action: stroke(`<path d="M4 19.5h16M12 19.5v-13"/><path d="M8 6.5h8"/>`),
  // FaB symbols
  power: nib,
  goagain: stroke(`<path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7"/><path d="M16.5 2.5l.8 3.8-3.8.8"/>`),
  pitch: stroke(`<path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7"/><path d="M16.5 2.5l.8 3.8-3.8.8"/>`),
  resource: fill(swirl("currentColor")),
  // the official pitch/resource pip: red disc with a black whirl through it
  // (no other colors — see the enamel pin / card cost pips)
  res:
    `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">` +
    `<circle cx="12" cy="12" r="11.5" fill="#171114"/>` +
    `<circle cx="12" cy="12" r="10.2" fill="#d8232f"/>` +
    `<g transform="translate(12 12) scale(.88) translate(-12 -12)">${swirl("#171114")}</g>` +
    `</svg>`,
  // wordmark: a torii gate for The Floating Dojo
  torii: stroke(`<path d="M2.5 5.5C8.5 3.5 15.5 3.5 21.5 5.5l-.7 2.5H3.2z"/><path d="M5.5 8v13M18.5 8v13M4 12.5h16M12 8v4.5"/>`),
};

export function icon(name, cls) {
  const svg = ICONS[name];
  if (!svg) return "";
  return cls ? svg.replace('class="ic"', `class="ic ${cls}"`) : svg;
}

// Dice (spec 006). Faces/colors live here so future customization (themes,
// 3D dice) only touches this table + the .die CSS component.
export const DICE = {
  power: { cls: "die--power", glyph: "power", title: "damage" },
  goagain: { cls: "die--goagain", glyph: "goagain", title: "go again" },
};

export function die(type, value, extraCls = "", title = "") {
  const d = DICE[type];
  // the go-again die says "GO AGAIN", like the real green die
  const inner = type === "goagain"
    ? `<span class="gatext">GO<br>AGAIN</span>`
    : icon(d.glyph) +
      (value !== undefined && value !== null ? `<b>${value}</b>` : "");
  return `<span class="die ${d.cls}${extraCls ? " " + extraCls : ""}"` +
    `${title ? ` title="${title}"` : ""}>${inner}</span>`;
}

// Replace every <span data-icon="name"> in static HTML with its SVG.
export function mountIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach(el => {
    el.innerHTML = icon(el.dataset.icon);
  });
}
