const createGame = require("../createGame");
const choose = require("./choose");
const main = document.querySelector("main"),
  dialog = document.querySelector("dialog");
const files = {
  barb: "539cc0778967--barb-3e74f2.jpg",
  moon: "539cc0778967--moonelf-f8b709.jpg",
};
const status = {
  Stun: "No responses. Attacker takes another offense.",
  Concussion: "Skip next income.",
  Targeted: "+2 incoming attack damage.",
  Entangle: "One fewer offensive roll next time.",
  Evasive: "Spend to avoid damage on 1–2.",
  Blind: "Offense fails on 1–2.",
};
let game,
  state,
  human,
  focus,
  hand,
  held = new Set(),
  timer,
  paused = false,
  approved = false;
let events = [];
function button(label, run, cls = "", title = "") {
  const id = events.push(run) - 1;
  return `<button class="${cls}" data-action="${id}" title="${title}" ${run ? "" : "disabled"}>${label}</button>`;
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (el && !el.disabled) events[el.dataset.action]?.();
});
function popup(content) {
  clearTimeout(timer);
  dialog.innerHTML =
    button("×", () => dialog.close(), "close", "Close") + content;
  dialog.showModal();
}
dialog.onclose = () => render();
function start(seat) {
  clearTimeout(timer);
  human = seat;
  game = createGame(Math.random, seat === "Moon Elf");
  held.clear();
  focus = hand = null;
  paused = approved = false;
  dialog.close();
  render();
}
function setup() {
  popup(
    "<small>Choose your seat</small><h2>New match</h2><p>Start a fresh duel at 50 health. Your hero goes first.</p>" +
      ["Barbarian", "Moon Elf", "Local two-player"]
        .map((n, i) =>
          button(
            i === 2 ? n : "Play as " + n,
            () => start(i === 2 ? null : n),
            "choice",
          ),
        )
        .join(""),
  );
}
document.querySelector("#new").onclick = setup;
document.querySelector("#help").onclick = () =>
  popup(`<h2>How to play</h2>
<p>Bring your opponent to zero health. Use New match to switch heroes or play both seats locally. Click a hero above the board to inspect their moves.</p>
<p><b>Main I & II</b> · Click a card to read, sell or play it. Buy upgrades with combat points (CP). Sell down to six before ending your turn. After the first turn, income adds one card and one CP.</p>
<p><b>Offense</b> · Roll up to three times. Click dice to hold them between rolls. Choose a glowing ability to attack. Straights need four or five consecutive numbers. Add attack modifiers before defense.</p>
<p><b>Defense</b> · Roll once if allowed. Apply the defense, then use prevention cards or Evasive before resolving. Ultimate attacks and Stun lock out responses once activated.</p>
<p>Use Pause CPU to play instant cards. The computer waits for your available roll reactions. In local play, switch hands to respond.</p>
${Object.entries(status)
  .map(([t, d]) => "<p><b>" + t + "</b> · " + d + "</p>")
  .join("")}`);
function send(action) {
  if (!action) return;
  clearTimeout(timer);
  if (dialog.open) dialog.close();
  game.send(action);
  if (action.type !== "Roll" && action.type !== "PlayCard") held.clear();
  focus = hand = null;
  approved = false;
  render();
}
function art(p, x, y, w, h) {
  // The reference photos use a 600 × 450 coordinate grid.
  return `<span class="art" aria-hidden="true" style="background-image:url(src/assets/images/${files[p.art]});background-size:${60000 / w}% ${45000 / h}%;background-position:${(100 * x) / (600 - w)}% ${(100 * y) / (450 - h)}%"></span>`;
}
function stats(p) {
  const tokens = Object.entries(p.status)
    .map(([t, n]) => `<em title="${status[t]}">${t} ×${n}</em>`)
    .join("");
  const q = p.pending;
  const incoming = [
    q.total && "−" + q.total + " HP",
    q.heal && "+" + q.heal + " HP",
    q.cpLoss && "−" + q.cpLoss + " CP",
    ...q.statuses,
  ]
    .filter(Boolean)
    .join(" · ");
  return button(
    `<div class="portrait">${art(p, 340, 78, 77, 78)}</div><div class="info"><div class="row"><strong>${p.name}</strong><small>${!human ? "Local" : human === p.name ? "You" : "CPU"}</small></div>
 <div class="row"><b>♥ ${p.health}</b><b class="gold">${p.cp} CP</b><span>▤ ${p.hand.length}</span></div>
 <div class="bar"><div style="width:${Math.min(100, p.health * 2)}%"></div></div>
 ${tokens}${incoming ? "<em>Pending " + incoming + "</em>" : ""}</div>`,
    () => {
      focus = p.name;
      render();
    },
    "stats " + p.art + (p === state.players[0] ? " active" : ""),
    "Inspect " + p.name,
  );
}
const crops = [
  [186, 151],
  [248, 151],
  [186, 251],
  [248, 251],
  [449, 149],
  [511, 149],
  [451, 250],
  [515, 250],
];
function board(p, actions) {
  const tiles = p.abilities.map((a, i) => {
    const action = actions.find(
      (x) =>
        x.type === "PlayAbility" && x.value === a.name && x.actor === p.name,
    );
    const title = a.name + ["", "", " II", " III"][a.level];
    const show = () =>
      popup(
        `<small>${p.name} · ${a.defense ? "Defense" : a.ultimate ? "Ultimate" : "Offense"}</small><h2>${title}</h2><b class="gold">${a.dice}</b><p>${a.text}</p>` +
          (action
            ? button("Activate " + title, () => send(action), "primary")
            : ""),
      );
    return button(
      `${crops[i] ? art(p, ...crops[i], 53, 42) : ""}<div><strong>${title}</strong><span>${a.dice}</span><small>${a.text}</small></div>`,
      show,
      "tile t" + i + (action ? " ready" : "") + (a.defense ? " defense" : ""),
      a.text,
    );
  });
  return `<div class="board ${p.art}"><div class="hero">${art(p, 307, 65, 139, 158)}</div>${tiles.join("")}</div>`;
}
function inspect(p, c, actions) {
  const plays = actions.filter(
    (a) => a.type === "PlayCard" && a.value === c.name,
  );
  // Group multi-die choices by the first die to keep each picker manageable.
  const groups = new Map();
  for (const play of plays) {
    const [first, second] = play.label.split(" · Die ");
    if (!groups.has(first)) groups.set(first, []);
    groups.get(first).push({ play, label: second ? "Die " + second : first });
  }
  const options = (labels) =>
    labels.map((label, i) => `<option value="${i}">${label}</option>`).join("");
  const group = () =>
    [...groups.values()][Number(dialog.querySelector("select")?.value || 0)];
  const selected = () =>
    group()[Number(dialog.querySelector("#second")?.value || 0)].play;
  const sell = actions.find((a) => a.type === "Sell" && a.value === c.name);
  popup(`<small>${c.kind} · ${c.cost} CP</small><h2>${c.name}</h2><b class="gold">${c.dice || ""}</b><p>${c.text}</p>
 ${c.extra ? `<h3>${c.extra.name}</h3><b>${c.extra.dice}</b><p>${c.extra.text}</p>` : ""}
 ${plays.length > 1 ? '<select aria-label="Choose target">' + options([...groups.keys()]) + "</select>" : ""}
 ${groups.size < plays.length ? '<select id="second" aria-label="Second die"></select>' : ""}
 ${button("Play" + (plays.length === 1 && plays[0].label !== "Play" ? " · " + plays[0].label : ""), plays.length ? () => send(selected()) : null, "primary")}
 ${sell ? button(sell.label, () => send(sell)) : ""}${!plays.length ? "<p>Unavailable with the current phase, target, upgrade or CP.</p>" : ""}`);
  const second = dialog.querySelector("#second");
  if (second) {
    const refresh = () =>
      (second.innerHTML = options(group().map((x) => x.label)));
    dialog.querySelector("select").onchange = refresh;
    refresh();
  }
}
function render() {
  clearTimeout(timer);
  if (dialog.open) return;
  state = game.read();
  events = [];
  const { players, actor, actions, dice, phase, rolls } = state;
  const cpu = human && actor !== human && !state.result;
  const allowed = actions.filter((a) => !human || a.actor === human);
  const current = players.find((p) => p.name === (focus || actor));
  const owner = players.find((p) => p.name === (human || hand || actor));
  const mine = allowed.filter((a) => a.actor === owner.name);
  const roller = players.find((p) => p.name === state.roller);
  const mask = dice.flatMap((_, i) => (held.has(i) ? [] : [i])).join(",");
  const roll = allowed.find(
    (a) => a.type === "Roll" && (!dice.length || a.value === mask),
  );
  const reaction =
    cpu &&
    !approved &&
    (!roller || dice.length > 0) &&
    allowed.some(
      (a) =>
        a.type === "Evade" ||
        (a.type === "PlayCard" &&
          owner.hand.some(
            (c) =>
              c.name === a.value &&
              (c.kind === "Roll" || (c.name === "Tip It!" && dice.length)),
          )),
    );
  const extras = allowed.filter(
    (a) => !["PlayCard", "Sell", "Roll", "PlayAbility"].includes(a.type),
  );
  const bot = human && players.find((p) => p.name !== human);
  const auto = bot && !cpu && phase === "Response" && choose(state, bot.name);
  const hint = state.result
    ? "Match complete"
    : reaction
      ? "Play a response or continue"
      : cpu
        ? actor + (paused ? " · paused" : " is thinking…")
        : phase === "Main II" && players[0].hand.length > 6
          ? "Sell down to six cards"
          : phase === "Offense" && dice.length
            ? "Hold dice or choose a glowing ability"
            : phase === "Attack"
              ? "Play attack modifiers before continuing"
              : phase === "Response"
                ? "Check pending effects before resolving"
                : phase.startsWith("Main")
                  ? "Play, upgrade or sell cards"
                  : phase === "Defense"
                    ? "Roll and apply the defense"
                    : "";
  main.innerHTML = `<section class="scores">${[...players]
    .sort((a, b) => a.art.localeCompare(b.art))
    .map(stats)
    .join("")}</section>
 <div class="layout"><section><div class="row caption"><small>${current.name} · Ability board</small><span>${current.symbols.map((s, i) => ["1–3", "4–5", "6"][i] + " " + s).join("　")}</span></div>
 ${board(current, allowed)}
 <div class="tray"><div class="row"><small>Turn ${state.turn} · ${players[0].name}</small><small>${roller ? rolls + " rolls left" : ""}</small></div>
 <div class="controls"><div><h2>${state.result || phase}</h2><span aria-live="polite">${hint}</span></div>
 <div class="dice">${dice
   .map((n, i) =>
     button(
       "<b>" +
         n +
         "</b><span>" +
         roller.symbols[n <= 3 ? 0 : n <= 5 ? 1 : 2] +
         "</span>",
       !cpu && rolls
         ? () => {
             held.has(i) ? held.delete(i) : held.add(i);
             render();
           }
         : null,
       "die " + (held.has(i) ? "held" : ""),
       held.has(i) ? "Release" : "Hold",
     ),
   )
   .join("")}</div>
 <div class="buttons">${state.result ? button("Play again", setup, "primary") : ""}
 ${!cpu && roller && rolls ? button(dice.length ? "Reroll " + (dice.length - held.size) : "Roll dice", roll ? () => send(roll) : null, "primary") : ""}
 ${extras.map((a) => button(a.label, () => send(a), a.type === "Advance" && roll ? "" : "primary")).join("")}
 ${
   reaction
     ? button(
         "Continue",
         () => {
           approved = true;
           paused = false;
           render();
         },
         "primary",
       )
     : ""
 }
 </div></div></div></section>
 <aside><div class="row"><small>${human ? "Your" : owner.name + "’s"} hand · ${owner.hand.length}</small>${
   human
     ? button(paused ? "Resume CPU" : "Pause CPU", () => {
         paused = !paused;
         render();
       })
     : button("Switch hand", () => {
         hand = players.find((p) => p !== owner).name;
         render();
       })
 }</div>
 <div class="cards">${owner.hand.map((c) => button(`<b>${c.cost}</b><div><strong>${c.name}</strong><small>${c.kind}${mine.some((a) => a.type === "PlayCard" && a.value === c.name) ? " · Playable" : ""}</small></div>`, () => inspect(owner, c, mine), "card " + owner.art + (mine.some((a) => a.type === "PlayCard" && a.value === c.name) ? " playable" : ""), c.text)).join("") || "<p>Empty hand</p>"}</div>
 <div class="row piles"><span>${owner.deck} in deck</span>${button(owner.discard.length + " discarded", () => popup("<h2>Discard pile</h2>" + owner.discard.join("<br>")))}</div>
 <div class="row"><small>Battle log</small>${button("Full log", () => popup("<h2>Battle log</h2>" + [...state.history].reverse().join("<br>")))}</div>
 <div class="log">${state.history
   .slice(-7)
   .reverse()
   .map((s) => "<div>" + s + "</div>")
   .join("")}</div></aside></div>`;
  if (!paused && !reaction && (cpu || auto))
    timer = setTimeout(() => send(auto || choose(state)), cpu ? 800 : 350);
}
start("Barbarian");
