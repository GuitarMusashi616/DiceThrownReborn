// @ts-check
class CleanseCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class CleanseService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {CleanseCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "Cleanse", actor, value, option });
  }
}
module.exports = { Command: CleanseCommand, Service: CleanseService };
