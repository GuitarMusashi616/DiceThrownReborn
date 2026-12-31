// @ts-check
const PendingEffect = require("./common/PendingEffect");
const { Ability } = require("./Ability");
const shared = require("../data/shared.json");
/** @typedef {{name:string,dice:string,text:string}} Extra */
/** @typedef {{cost:number,kind:string,text:string,dice?:string,extra?:Extra,afterAttack?:boolean}} Card */
/** @typedef {{name:string,art:string,symbols:string[],board:Record<string,{dice:string,text:string}>,cards:Record<string,Card>,rules:Record<string,import('./Ability').Rule>}} Hero */
class Player {
  pending = new PendingEffect();
  maxHealth = 60;
  _health = 50;
  _cp = 2;
  /** @type {Record<string,number>} */
  status = {};
  /** @type {Map<string,InstanceType<typeof Ability>>} */
  abilities = new Map();
  /** @type {string[]} */
  hand = [];
  /** @type {string[]} */
  discard = [];
  /** @param {Hero} hero @param {()=>number} random @param {(message:string)=>void} log */
  constructor(hero, random, log) {
    this.hero = hero;
    this.name = hero.name;
    this.random = random;
    this.log = log;
    /** @type {Record<string,Card>} */
    this.cards = { ...hero.cards, ...shared };
    this.deck = Object.keys(this.cards);
    for (const [name, info] of Object.entries(hero.board))
      this.abilities.set(name, new Ability(name, hero.rules[name], info, 1));
    this.shuffle();
    this.draw(4);
  }
  get health() {
    return this._health;
  }
  set health(n) {
    this._health = Math.max(0, Math.min(this.maxHealth, n));
  }
  get cp() {
    return this._cp;
  }
  set cp(n) {
    this._cp = Math.max(0, Math.min(15, n));
  }
  shuffle() {
    for (let i = this.deck.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
    }
  }
  /** @param {number} n */
  draw(n) {
    while (n--) {
      if (!this.deck.length) {
        this.deck = this.discard.splice(0);
        this.shuffle();
      }
      const card = this.deck.pop();
      if (card) this.hand.push(card);
    }
  }
  /** @param {string} name */
  upgrade(name) {
    const base = name.replace(/ III?$/, "");
    const level = name.endsWith(" III") ? 3 : 2;
    const current = this.abilities.get(base);
    const discount =
      current && current.level === 2 && level === 3
        ? this.cards[base + " II"].cost
        : 0;
    return {
      base,
      level,
      cost: this.cards[name].cost - discount,
      allowed: !!current && current.level < level,
    };
  }
  /** @param {string} name @param {boolean} sell */
  spend(name, sell) {
    const i = this.hand.indexOf(name);
    if (i < 0) throw Error("Card not in hand");
    const card = this.cards[name],
      upgrade = !sell && card.kind === "Upgrade";
    const { base, level, cost, allowed } = this.upgrade(name);
    const price = sell ? -1 : upgrade ? cost : card.cost;
    if (price > this.cp || (upgrade && !allowed))
      throw Error("Unavailable card");
    this.hand.splice(i, 1);
    this.cp -= price;
    if (!upgrade) this.discard.push(name);
    else {
      this.abilities.set(
        base,
        new Ability(
          base,
          this.hero.rules[base],
          { dice: card.dice, text: card.text },
          level,
        ),
      );
      const extra = card.extra;
      if (extra)
        this.abilities.set(
          extra.name,
          new Ability(extra.name, this.hero.rules[extra.name], extra, 1),
        );
    }
  }
  /** @param {number} n */
  bonus(n) {
    const dice = Array.from(
      { length: n },
      () => Math.floor(this.random() * 6) + 1,
    );
    this.log(this.name + " rolled " + dice.join(" · "));
    return dice;
  }
  /** @param {string} token */
  gain(token) {
    this.status[token] = Math.min(
      token === "Evasive" ? 3 : 1,
      (this.status[token] || 0) + 1,
    );
  }
  /** @param {string} token */
  lose(token) {
    if (this.status[token] && !--this.status[token]) delete this.status[token];
  }
  /** @param {string[]} tokens */
  queue(...tokens) {
    this.pending.statuses.push(...tokens);
  }
  /** @param {number} damage @param {boolean} [pierce] */
  hit(damage, pierce = false) {
    const targeted =
      this.status.Targeted || this.pending.statuses.includes("Targeted");
    this.pending[pierce ? "undefendable" : "damage"] +=
      damage + (targeted ? 2 : 0);
  }
  resolvePending() {
    const p = this.pending;
    this.health += p.heal - p.total;
    this.cp -= p.cpLoss;
    p.statuses.forEach((t) => this.gain(t));
    this.pending = new PendingEffect();
  }
}
module.exports = Player;
