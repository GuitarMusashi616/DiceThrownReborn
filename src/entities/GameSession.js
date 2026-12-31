// @ts-check
const choices = require("./Card");
/** @typedef {import('./Player')} Player */
/** @typedef {{type:string,actor:string,label:string,value?:string,option?:string}} Action */
class GameSession {
  phase = "Main I";
  turn = 1;
  rolls = 0;
  dealt = 0;
  locked = false;
  stunned = false;
  result = "";
  /** @type {number[]} */
  dice = [];
  /** @param {Player} first @param {Player} second @param {string[]} history */
  constructor(first, second, history) {
    this.active = first;
    this.other = second;
    this.history = history;
    this.log(first.name + " starts");
  }
  /** @param {string} message */
  log(message) {
    this.history.push(message);
  }
  get finished() {
    return this.phase === "Finished";
  }
  get main() {
    return this.phase === "Main I" || this.phase === "Main II";
  }
  get rolling() {
    return !this.main && !this.finished;
  }
  get roller() {
    return this.phase === "Offense"
      ? this.active
      : this.phase === "Defense"
        ? this.other
        : null;
  }
  get actor() {
    return this.phase === "Defense" ||
      (this.phase === "Response" && !this.locked)
      ? this.other
      : this.active;
  }
  get defense() {
    return [...this.other.abilities.values()].find((a) => a.defense);
  }
  offense() {
    this.phase = "Offense";
    this.rolls = this.active.status.Entangle ? 2 : 3;
    this.dice = [];
    this.dealt = 0;
    this.locked = false;
  }
  endTurn() {
    [this.active, this.other] = [this.other, this.active];
    this.turn++;
    this.phase = "Main I";
    this.dealt = 0;
    const u = this.active;
    this.log("Turn " + this.turn + " · " + u.name);
    if (u.status.Concussion) {
      u.lose("Concussion");
      this.log("Concussion · skipped income");
    } else {
      u.cp++;
      u.draw(1);
    }
  }
  /** @param {string} selection */
  roll(selection) {
    const indices = selection.split(",").map(Number);
    const values = this.roller.bonus(indices.length);
    indices.forEach((i, j) => (this.dice[i] = values[j]));
    this.rolls--;
  }
  /** @param {string} name */
  attack(name) {
    const u = this.active,
      t = this.other;
    u.lose("Entangle");
    const blind = u.status.Blind;
    u.lose("Blind");
    const ability = u.abilities.get(name);
    const dice = this.dice;
    this.dice = [];
    this.rolls = 0;
    if ((blind && u.bonus(1)[0] <= 2) || !ability) {
      this.log(ability ? "Blind · attack failed" : "Offense passed");
      this.phase = "Main II";
      return;
    }
    this.log(u.name + " used " + name);
    ability.play(u, t, dice);
    this.stunned = t.pending.statuses.includes("Stun");
    this.locked = this.stunned || ability.ultimate;
    this.phase = "Attack";
  }
  respond() {
    const { active: u, other: t } = this;
    if (this.phase === "Defense") {
      this.defense.play(t, u, this.dice);
      this.log(t.name + " used " + this.defense.name);
    }
    this.dice = [];
    this.rolls = 0;
    this.phase = "Response";
  }
  resolve() {
    const { active: u, other: t } = this;
    this.dealt = t.pending.total;
    if (this.dealt) u.pending.damage += u.pending.recoil;
    for (const p of [u, t]) {
      const { total, heal, statuses, cpLoss } = p.pending;
      if (total || heal || statuses.length || cpLoss)
        this.log(
          p.name +
            " · " +
            [
              total && total + " damage",
              heal && heal + " healing",
              ...statuses,
              cpLoss && "−" + cpLoss + " CP",
            ]
              .filter(Boolean)
              .join(", "),
        );
      p.resolvePending();
    }
    if (!u.health || !t.health) {
      this.locked = false;
      this.phase = "Finished";
      this.result =
        !u.health && !t.health ? "Draw" : (u.health ? u : t).name + " wins";
      this.log(this.result);
    } else if (
      this.dealt >= 8 &&
      u.hand.some((name) => u.cards[name].afterAttack)
    ) {
      this.phase = "After";
    } else this.finishAttack();
  }
  finishAttack() {
    this.locked = false;
    const t = this.other;
    if (this.stunned) {
      t.lose("Stun");
      this.stunned = false;
      this.log("Stun · extra offense");
      this.offense();
    } else this.phase = "Main II";
  }
  /** @returns {Action[]} */
  actions() {
    if (this.finished) return [];
    const { active: u, other: t, phase, dice } = this;
    /** @type {Action[]} */
    const list = [];
    /** @param {string} type @param {Player} p @param {string} label @param {string} [value] @param {string} [option] */
    const add = (type, p, label, value, option) =>
      list.push({ type, actor: p.name, label, value, option });
    for (const p of [u, t]) {
      for (const name of p.hand) {
        if (this.main && p === u) add("Sell", p, "Sell +1 CP", name);
        for (const choice of choices(this, p, name))
          add("PlayCard", p, choice.label, name, choice.label);
      }
      if (
        phase === "Response" &&
        (!this.locked || p === u) &&
        p.pending.total &&
        p.status.Evasive
      )
        add("Evade", p, "Spend Evasive");
    }
    if (this.roller && this.rolls) {
      const size = this.roller === u ? 5 : this.defense.defense;
      for (
        let mask = dice.length ? 1 : (1 << size) - 1;
        mask < 1 << size;
        mask++
      ) {
        const selected = Array.from({ length: size }, (_, i) => i).filter(
          (i) => mask & (1 << i),
        );
        add(
          "Roll",
          this.roller,
          dice.length ? "Reroll" : "Roll dice",
          selected.join(","),
        );
      }
    }
    if (phase === "Offense") {
      for (const a of u.abilities.values())
        if (!a.defense && a.isPlayable(dice))
          add("PlayAbility", u, a.name, a.name);
      if (dice.length) add("Advance", u, "Pass offense");
    }
    if (phase === "Main I") add("Advance", u, "Start offense");
    if (phase === "Main II" && u.hand.length <= 6)
      add("Advance", u, "End turn");
    if (phase === "Attack") {
      if (u.pending.gift)
        for (const p of [u, t])
          add("Gift", u, "Give Evasive to " + p.name, p.name);
      else
        add(
          "Advance",
          u,
          t.pending.damage && !this.locked ? "Start defense" : "Continue",
        );
      if (u.pending.cleanse)
        for (const token of Object.keys(u.status))
          add("Cleanse", u, "Remove " + token, token);
    }
    if (phase === "Defense" && dice.length) add("Advance", t, "Apply defense");
    if (phase === "Response") {
      if (t.pending.block)
        for (const token of new Set(t.pending.statuses))
          add("Block", t, "Prevent " + token, token);
      add("Advance", this.actor, "Resolve");
    }
    if (phase === "After") add("Advance", u, "Finish attack");
    return list;
  }
  /** @param {Omit<Action,'label'>} request */
  perform(request) {
    const { type, actor, value, option } = request;
    if (
      !this.actions().some(
        (a) =>
          a.type === type &&
          a.actor === actor &&
          a.value === value &&
          a.option === option,
      )
    )
      throw Error("Illegal action");
    const { active: u, other: t } = this,
      p = actor === u.name ? u : t;
    switch (type) {
      case "PlayCard": {
        const choice = choices(this, p, value).find((c) => c.label === option);
        this.log(
          actor + " played " + value + " " + (option === "Play" ? "" : option),
        );
        const entangled = !!u.status.Entangle;
        p.spend(value, false);
        choice.apply();
        if (this.phase === "Offense" && entangled !== !!u.status.Entangle) {
          this.rolls = Math.max(0, this.rolls + (entangled ? 1 : -1));
        }
        break;
      }
      case "Sell":
        p.spend(value, true);
        this.log(actor + " sold " + value);
        break;
      case "Roll":
        this.roll(value);
        break;
      case "PlayAbility":
        this.attack(value);
        break;
      case "Gift":
        (value === u.name ? u : t).queue("Evasive");
        u.pending.gift = false;
        break;
      case "Cleanse":
        u.lose(value);
        u.pending.cleanse = false;
        break;
      case "Block":
        t.pending.statuses.splice(t.pending.statuses.indexOf(value), 1);
        t.pending.block = false;
        break;
      case "Evade":
        p.lose("Evasive");
        if (p.bonus(1)[0] <= 2) {
          p.pending.prevent(p.pending.total);
          this.log(actor + " evaded");
        }
        break;
      case "Advance":
        switch (this.phase) {
          case "Main I":
            this.offense();
            break;
          case "Offense":
            this.attack("");
            break;
          case "Attack":
            if (t.pending.damage && !this.locked) {
              this.phase = "Defense";
              this.rolls = 1;
            } else this.respond();
            break;
          case "Defense":
            this.respond();
            break;
          case "Response":
            this.resolve();
            break;
          case "After":
            this.finishAttack();
            break;
          case "Main II":
            this.endTurn();
            break;
        }
    }
  }
}
module.exports = GameSession;
