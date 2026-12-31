// The same silhouettes appear on the dice, ability costs, and upgrade cards.
const faces = {
  Sword: [
    "#c2e7ff",
    "M26 2 24 10 13 21 9 17 20 6Z M6 13 19 26 16 28 11 23 6 28 3 25 8 20 4 16Z",
  ],
  Heart: [
    "#ff5868",
    "M16 28C13 25 2 18 2 10C2 2 12 0 16 7C20 0 30 2 30 10C30 18 19 25 16 28Z",
  ],
  Burst: [
    "#ffbc30",
    "M16 1 20 10 29 5 24 15 31 19 22 21 23 30 16 24 9 30 10 21 1 19 8 15 3 5 12 10Z",
  ],
  Arrow: [
    "#8af5de",
    "M30 2 25 17 22 12 11 23 11 28 2 30 4 21 9 21 20 10 15 7Z",
  ],
  Foot: [
    "#a7ed86",
    "M9 11C13 8 22 9 23 14C24 19 18 19 19 25C20 32 10 32 10 26C10 21 3 16 9 11Z M6 2a3.6 4 0 1 0 .1 0 M14 1a2.5 3 0 1 0 .1 0 M21 3a2.3 2.6 0 1 0 .1 0 M26 8a2 2.3 0 1 0 .1 0",
  ],
  Moon: ["#d8acff", "M21 2A14 14 0 1 0 30 22A13 13 0 0 1 21 2Z"],
};
function symbol(label) {
  const name = label === "Feet" ? "Foot" : label.replace(/s$/, "");
  const face = faces[name];
  if (!face) return label;
  return `<svg class="face" role="img" aria-label="${label}" viewBox="0 0 32 32" fill="${face[0]}" stroke="#271713" stroke-width="1.5" stroke-linejoin="round"><title>${label}</title><path d="${face[1]}"/></svg>`;
}
function symbols(text = "") {
  return text.replace(
    /\b(?:Swords?|Hearts?|Bursts?|Arrows?|Foot|Feet|Moons?)\b/g,
    symbol,
  );
}
module.exports = { symbol, symbols };
