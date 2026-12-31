// @ts-check
class EvadeCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class EvadeService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {EvadeCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "Evade", actor, value, option });
  }
}
module.exports = { Command: EvadeCommand, Service: EvadeService };
