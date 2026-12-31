// @ts-check
const { count } = require("./Ability");
/** Return legal choices with deferred effects. No dice are rolled while inspecting a hand.
 * @param {import('./GameSession')} game @param {import('./Player')} us @param {string} name */
function choices(game, us, name) {
  const { phase, dice, active, other, roller } = game;
  const them = us === active ? other : active;
  const card = us.cards[name],
    main = game.main && us === active,
    own = roller === us;
  /** @type {{label:string,apply:()=>void}[]} */
  const options = [];
  /** @param {()=>void} apply @param {string} [label] */
  const add = (apply, label = "Play") => options.push({ label, apply });
  if (game.finished || (game.locked && us === other) || !us.hand.includes(name))
    return options;
  if (card.kind === "Upgrade") {
    const upgrade = us.upgrade(name);
    if (main && upgrade.allowed && upgrade.cost <= us.cp) add(() => {});
    return options;
  }
  if (
    card.cost > us.cp ||
    (card.kind === "Main" && !main) ||
    (card.kind === "Roll" && !game.rolling)
  )
    return options;
  const targets = [us, them];
  const attack = phase === "Attack" && active === us && them.pending.total > 0;
  const faces = [1, 2, 3, 4, 5, 6];
  switch (name) {
    case "Getting Paid!":
      add(() => (us.cp += 2));
      break;
    case "Double Up!":
      add(() => us.draw(2));
      break;
    case "Triple Up!":
      add(() => us.draw(3));
      break;
    case "Vegas Baby!":
      add(() => (us.cp += Math.ceil(us.bonus(1)[0] / 2)));
      break;
    case "Feelin’ Good!":
      add(() => (us.health += 1 + 2 * count(us.bonus(3)).b));
      break;
    case "Concuss!":
      add(() => them.gain("Concussion"));
      break;
    case "Head Bash!":
      if (phase === "After" && active === us && game.dealt >= 8)
        add(() => them.gain("Concussion"));
      break;
    case "Evade!":
      targets.forEach((p) => add(() => p.gain("Evasive"), p.name));
      break;
    case "Moon Magic!":
      add(() => {
        us.gain("Evasive");
        ["Blind", "Entangle", "Targeted"].forEach((t) => them.gain(t));
      });
      break;
    case "Get Some!":
    case "Volley!":
      if (attack)
        add(() => {
          them.pending[them.pending.damage ? "damage" : "undefendable"] +=
            count(us.bonus(5)).a;
          them.queue(name === "Volley!" ? "Entangle" : "Concussion");
        });
      break;
    case "Take That!":
      if (attack)
        add(() => {
          const s = count(us.bonus(1));
          if (s.a)
            them.pending[them.pending.damage ? "damage" : "undefendable"] += 2;
          else them.queue(s.b ? "Entangle" : "Blind");
        });
      break;
    case "Buh, Bye!":
    case "Get That Outta Here!":
    case "Transference!":
      for (const p of targets)
        for (const t of Object.keys(p.status))
          add(
            () => {
              p.lose(t);
              if (name === "Transference!") (p === us ? them : us).gain(t);
            },
            p.name + " · " + t,
          );
      break;
    case "What Status Effects?":
      for (const p of targets)
        if (Object.keys(p.status).length)
          add(() => {
            for (const t of Object.keys(p.status))
              while (p.status[t]) p.lose(t);
          }, p.name);
      break;
    case "Not This Time!":
      if (phase === "Response")
        for (const p of targets)
          if (p.pending.total) add(() => p.pending.prevent(6), p.name);
      break;
    case "One More Time!":
      if (phase === "Offense") add(() => game.rolls++);
      break;
    case "Better D!":
      if (phase === "Defense") add(() => game.rolls++);
      break;
    default:
      if (!roller) return options;
      dice.forEach((die, i) => {
        const label = "Die " + (i + 1);
        if (name === "Helping Hand!" && !own)
          add(() => (dice[i] = us.bonus(1)[0]), label);
        if (name === "Try, Try Again!" && own) {
          add(() => (dice[i] = us.bonus(1)[0]), label);
          dice.forEach((_, j) => {
            if (j >= i)
              add(
                () => {
                  dice[i] = us.bonus(1)[0];
                  dice[j] = us.bonus(1)[0];
                },
                label + " + " + (j + 1),
              );
          });
        }
        for (const value of faces) {
          const change = label + " → " + value;
          if (name === "Twice As Wild!") {
            dice.forEach((_, j) => {
              if (j > i)
                for (const second of faces)
                  add(
                    () => {
                      dice[i] = value;
                      dice[j] = second;
                    },
                    change + " · Die " + (j + 1) + " → " + second,
                  );
            });
          } else if (
            name === "So Wild!" ||
            (name === "Tip It!" && Math.abs(value - die) === 1) ||
            (own &&
              ((name === "Six-It!" && value === 6) ||
                (name === "Samesies!" &&
                  dice.some((v, j) => j !== i && value === v))))
          ) {
            add(() => (dice[i] = value), change);
          }
        }
      });
  }
  return options;
}
module.exports = choices;
