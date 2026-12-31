// @ts-check
class PlayAbilityCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class PlayAbilityService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {PlayAbilityCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "PlayAbility", actor, value, option });
  }
}
module.exports = { Command: PlayAbilityCommand, Service: PlayAbilityService };
