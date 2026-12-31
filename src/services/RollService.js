// @ts-check
class RollCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class RollService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {RollCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "Roll", actor, value, option });
  }
}
module.exports = { Command: RollCommand, Service: RollService };
