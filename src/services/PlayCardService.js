// @ts-check
class PlayCardCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class PlayCardService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {PlayCardCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "PlayCard", actor, value, option });
  }
}
module.exports = { Command: PlayCardCommand, Service: PlayCardService };
