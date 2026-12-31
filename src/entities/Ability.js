// @ts-check
/** @typedef {import('./Player')} Player */
/** @param {number[]} dice */
function count(dice) {
  const unique = [...new Set(dice)];
  return {
    a: dice.filter((n) => n <= 3).length,
    b: dice.filter((n) => n === 4 || n === 5).length,
    c: dice.filter((n) => n === 6).length,
    kind: Math.max(0, ...unique.map((n) => dice.filter((x) => x === n).length)),
    straight: Math.max(
      0,
      ...unique.map((n) => {
        let size = 1;
        while (unique.includes(n + size)) size++;
        return size;
      }),
    ),
  };
}
/** @typedef {ReturnType<typeof count>} Symbols */
/** @typedef {{test:(s:Symbols)=>boolean,apply:(u:Player,t:Player,s:Symbols,l:number)=>void, defense?:number,upgradedDefense?:number,ultimate?:boolean}} Rule */
class Ability {
  /** @param {string} name @param {Rule} rule @param {{text:string,dice:string}} info @param {number} level */
  constructor(name, rule, info, level) {
    this.name = name;
    this.rule = rule;
    this.text = info.text;
    this.dice = info.dice;
    this.level = level;
    this.defense = (level > 1 && rule.upgradedDefense) || rule.defense || 0;
    this.ultimate = !!rule.ultimate;
  }
  /** @param {number[]} dice */
  isPlayable(dice) {
    return (
      dice.length === (this.defense || 5) &&
      dice.every((n) => Number.isInteger(n) && n >= 1 && n <= 6) &&
      this.rule.test(count(dice))
    );
  }
  /** @param {Player} us @param {Player} them @param {number[]} dice */
  play(us, them, dice) {
    if (!this.isPlayable(dice)) throw Error("Invalid dice");
    this.rule.apply(us, them, count(dice), this.level);
  }
}
module.exports = { Ability, count };
