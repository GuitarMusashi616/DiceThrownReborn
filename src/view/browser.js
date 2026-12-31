const createGame = require("../createGame");
const choose = require("./choose");
const main = document.querySelector("main"),
  dialog = document.querySelector("dialog");
const feedback = require("./feedback");
const { symbol, symbols } = require("./symbols");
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
function button(label, run, cls = "", title = "", pressed) {
  const id = events.push(run) - 1;
  return `<button class="${cls}" data-action="${id}" ${pressed === undefined ? "" : `aria-pressed="${pressed}"`} title="${title}" ${run ? "" : "disabled"}>${label}</button>`;
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (el && !el.disabled) events[el.dataset.action]?.();
});
function popup(content) {
  clearTimeout(timer);
  dialog.innerHTML =
    button("×", () => dialog.close(), "close", "Close") + content;
  dialog.returnValue = "";
  dialog.showModal();
}
dialog.onclose = () => {
  if (dialog.returnValue !== "submitted") render();
};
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
const menu = document.querySelector("#menu");
menu.onclick = () =>
  menu.setAttribute(
    "aria-expanded",
    String(menu.getAttribute("aria-expanded") !== "true"),
  );
document.querySelector("nav").addEventListener("click", (e) => {
  if (e.target.closest("#help, #new"))
    menu.setAttribute("aria-expanded", "false");
});
document.querySelector("#new").onclick = setup;
document.querySelector("#help").onclick = () =>
  popup(`<h2>How to play</h2>
<p>Bring your opponent to zero health. Use New match to switch heroes or play both seats locally. Tap a hero on the board to inspect their moves.</p>
${state.players.map((p) => `<p><b>${p.name}</b> · ${p.symbols.map((s) => symbol(s) + " " + s).join(" · ")}</p>`).join("")}
<p><b>Main I & II</b> · Tap a card to read, sell or play it. Buy upgrades with combat points (CP). Sell down to six before ending your turn. After the first turn, income adds one card and one CP.</p>
<p><b>Offense</b> · Roll up to three times. Tap a die to hold it. Tap again to release it. Only unheld dice reroll. Choose a glowing ability to attack. Straights need four or five consecutive numbers. Add attack modifiers before defense.</p>
<p><b>Defense</b> · Roll once if allowed. Apply the defense, then use prevention cards or Evasive before resolving. Ultimate attacks and Stun lock out responses once activated.</p>
<p>Use Pause CPU to play instant cards. The computer waits for your available roll reactions. In local play, switch hands to respond.</p>
${Object.entries(status)
  .map(([t, d]) => "<p><b>" + t + "</b> · " + d + "</p>")
  .join("")}`);
function send(action) {
  if (!action) return;
  clearTimeout(timer);
  if (dialog.open) dialog.close("submitted");
  const before = state;
  game.send(action);
  if (action.type !== "Roll" && action.type !== "PlayCard") held.clear();
  focus = hand = null;
  approved = false;
  render();
  feedback(action, before, state);
}
function icon(i) {
  return `<span class="icon" aria-hidden="true" style="background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></span>`;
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
    `<div class="portrait"><small>${!human ? "Local" : human === p.name ? "You" : "CPU"}</small></div>
 <div class="info"><strong>${p.name}</strong>
 <div class="bar"><div style="width:${p.health * 2}%"></div><b>♥ ${p.health} / 50</b></div>
 <div class="resources"><b class="gold">${p.cp} CP</b><span>${p.hand.length} cards</span></div>
 ${tokens}${incoming ? "<em>Pending " + incoming + "</em>" : ""}</div>`,
    () => {
      focus = p.name;
      render();
    },
    "stats " + p.art + (p === state.players[0] ? " active" : ""),
    "Inspect " + p.name,
  );
}
function board(p, actions) {
  const tiles = p.abilities.map((a, i) => {
    const action = actions.find(
      (x) =>
        x.type === "PlayAbility" && x.value === a.name && x.actor === p.name,
    );
    const title = a.name + ["", "", " II", " III"][a.level];
    const illustration = icon(
      (p.art === "moon" ? 8 : 0) + (i === 8 ? (p.art === "moon" ? 5 : 6) : i),
    );
    const show = () =>
      popup(
        `${illustration}<small>${p.name} · ${a.defense ? "Defense" : a.ultimate ? "Ultimate" : "Offense"}</small><h2>${title}</h2><b class="gold">${symbols(a.dice)}</b><p>${symbols(a.text)}</p>` +
          (action
            ? button("Activate " + title, () => send(action), "primary")
            : ""),
      );
    return button(
      `${illustration}<div><strong>${title}</strong><span>${a.defense ? "Roll " + a.defense + " dice" : symbols(a.dice)}</span></div>`,
      show,
      "tile t" + i + (action ? " ready" : "") + (a.defense ? " defense" : ""),
      a.text,
    );
  });
  return `<div class="board ${p.art}">${tiles.join("")}</div>`;
}
function cardArt(p, c) {
  const upgrade = p.abilities.findIndex((a) => c.name.startsWith(a.name));
  if (upgrade >= 0 && upgrade < 8)
    return icon(upgrade + (p.art === "moon" ? 8 : 0));
  const choices = {
    Main: [1, 2, 5, 10],
    Instant: [9, 10, 14],
    Roll: [8, 13, 15],
    Attack: [0, 4, 11],
  };
  const pool = choices[c.kind] || [7, 12];
  return icon(
    pool[
      [...c.name].reduce((sum, x) => sum + x.charCodeAt(0), 0) % pool.length
    ],
  );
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
  popup(`${cardArt(p, c)}<small>${c.kind} · ${c.cost} CP</small><h2>${c.name}</h2><b class="gold">${symbols(c.dice || "")}</b><p>${symbols(c.text)}</p>
 ${c.extra ? `<h3>${c.extra.name}</h3><b>${symbols(c.extra.dice)}</b><p>${symbols(c.extra.text)}</p>` : ""}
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
            ? rolls
              ? "Tap dice to hold or pick a glowing ability"
              : "Choose a glowing ability or pass"
            : phase === "Attack"
              ? "Play attack modifiers before continuing"
              : phase === "Response"
                ? "Check pending effects before resolving"
                : phase.startsWith("Main")
                  ? "Play, upgrade or sell cards"
                  : phase === "Defense"
                    ? "Roll and apply the defense"
                    : "";
  const heroes = [...players].sort((a, b) => a.art.localeCompare(b.art));
  main.innerHTML = `<section class="arena">
 ${stats(heroes[0])}
 <section class="moves"><div class="caption"><strong>${current.name} abilities</strong><span>${current.symbols.map((s, i) => ["1–3", "4–5", "6"][i] + " " + symbol(s)).join(" · ")}</span></div>
 ${board(current, allowed)}</section>
 ${stats(heroes[1])}</section>
 <div class="tray"><div class="row"><small>Turn ${state.turn} · ${players[0].name}</small><small>${roller ? rolls + (rolls === 1 ? " roll left" : " rolls left") : ""}</small></div>
 <div class="controls"><div><h2>${state.result || phase}</h2><span aria-live="polite">${hint}</span></div>
 <div class="dice">${
   dice
     .map((n, i) =>
       button(
         `<b>${n}</b>${symbol(roller.symbols[n <= 3 ? 0 : n <= 5 ? 1 : 2])}${held.has(i) ? '<i aria-hidden="true">✓</i>' : ""}`,
         !cpu && rolls
           ? () => {
               const keyboard =
                 document.activeElement === main.querySelectorAll(".die")[i] &&
                 document.activeElement.matches(":focus-visible");
               held.has(i) ? held.delete(i) : held.add(i);
               render();
               if (keyboard)
                 main
                   .querySelectorAll(".die")
                   [i].focus({ preventScroll: true });
             }
           : null,
         "die " + (held.has(i) ? "held" : ""),
         held.has(i) ? "Release" : "Hold",
         held.has(i),
       ),
     )
     .join("") || `<span class="last">${state.history.at(-1)}</span>`
 }</div>
 <div class="buttons">${state.result ? button("Play again", setup, "primary") : ""}
 ${!cpu && roller && rolls ? button(dice.length ? (held.size === dice.length ? "All held" : "Reroll " + (dice.length - held.size)) : "Roll dice", roll ? () => send(roll) : null, "primary") : ""}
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
 </div></div></div>
 <aside><div class="row handbar"><small>${human ? "Your" : owner.name + "’s"} hand · ${owner.hand.length}</small><span>${owner.deck} in deck</span>${button(owner.discard.length + " discarded", () => popup("<h2>Discard pile</h2>" + owner.discard.join("<br>")))}${button("Battle log", () => popup("<h2>Battle log</h2>" + [...state.history].reverse().join("<br>")))}${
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
 <div class="cards">${owner.hand.map((c) => button(`${cardArt(owner, c)}<b title="Combat points">${c.cost}</b><div><strong>${c.name}</strong><small>${c.kind}${mine.some((a) => a.type === "PlayCard" && a.value === c.name) ? " · Playable" : ""}</small></div>`, () => inspect(owner, c, mine), "card " + owner.art + (mine.some((a) => a.type === "PlayCard" && a.value === c.name) ? " playable" : ""), c.text)).join("") || "<p>Empty hand</p>"}</div>
</aside>`;
  if (!paused && !reaction && (cpu || auto))
    timer = setTimeout(() => send(auto || choose(state)), cpu ? 1250 : 650);
}
start("Barbarian");
