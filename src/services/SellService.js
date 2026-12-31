// @ts-check
class SellCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class SellService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {SellCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "Sell", actor, value, option });
  }
}
module.exports = { Command: SellCommand, Service: SellService };
