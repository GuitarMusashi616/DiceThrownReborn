// @ts-check
class GiftCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class GiftService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {GiftCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "Gift", actor, value, option });
  }
}
module.exports = { Command: GiftCommand, Service: GiftService };
