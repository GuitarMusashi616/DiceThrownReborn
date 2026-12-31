// @ts-check
/** @typedef {ReturnType<ReturnType<typeof import('../createGame')>['read']>} State */
/** @param {State} state @param {string} [name] */
function choose(state, name = state.actor) {
  const me = state.players.find((p) => p.name === name);
  const actions = state.actions.filter((a) => a.actor === name);
  const find = (type) => actions.find((a) => a.type === type);
  const play = (card) =>
    actions.find((a) => a.type === "PlayCard" && a.value === card);
  const next = find("Advance");
  const heal = me.health < 42 && play("Feelin’ Good!");
  if (heal) return heal;
  if (find("Block")) return find("Block");
  if (find("Evade")) return find("Evade");
  if (me.pending.total >= 3 && play("Not This Time!"))
    return play("Not This Time!");
  if (name !== state.actor) return;
  if (play("Getting Paid!")) return play("Getting Paid!");
  if (state.phase.startsWith("Main")) {
    const card = me.hand.find(
      (c) =>
        ["Main", "Upgrade"].includes(c.kind) &&
        play(c.name) &&
        !c.name.includes("Transference") &&
        (!/Status|Outta/.test(c.name) || Object.keys(me.status).length),
    );
    if (card) return play(card.name);
    if (me.hand.length > 5) return find("Sell");
  }
  if (state.phase === "Attack")
    return (
      find("Gift") ||
      find("Cleanse") ||
      play("Volley!") ||
      play("Take That!") ||
      play("Get Some!") ||
      next
    );
  if (state.phase === "After") return play("Head Bash!") || next;
  if (state.phase === "Offense") {
    const moves = me.abilities.filter((a) =>
      actions.some((x) => x.type === "PlayAbility" && x.value === a.name),
    );
    // Prefer a damaging attack over support when both are available.
    const rank = (a) =>
      a.ultimate
        ? 100
        : a.text.includes("dmg")
          ? a.dice.includes("Straight") || a.dice.startsWith("4 ")
            ? 30
            : a.dice.includes("+")
              ? 20
              : 10
          : 1;
    const best = moves.sort((a, b) => rank(b) - rank(a))[0];
    const select = actions.find(
      (a) => a.type === "PlayAbility" && a.value === best?.name,
    );
    if (
      best &&
      (best.ultimate ||
        best.dice.includes("Straight") ||
        best.dice.includes("+") ||
        best.dice.startsWith("4 "))
    )
      return select;
    const reroll = state.dice.flatMap((d, i) => (d > 3 ? [i] : [])).join(",");
    return (
      actions.find((a) => a.type === "Roll" && a.value === reroll) ||
      select ||
      find("Roll") ||
      next
    );
  }
  return find("Roll") || next;
}
module.exports = choose;
