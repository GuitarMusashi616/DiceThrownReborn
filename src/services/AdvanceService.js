// @ts-check
class AdvanceCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class AdvanceService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {AdvanceCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "Advance", actor, value, option });
  }
}
module.exports = { Command: AdvanceCommand, Service: AdvanceService };
