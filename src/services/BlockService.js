// @ts-check
class BlockCommand {
  /** @param {{id:string, actor:string, value?:string, option?:string}} data */
  constructor({ id, actor, value, option }) {
    this.id = id;
    this.actor = actor;
    this.value = value;
    this.option = option;
  }
}
class BlockService {
  /** @param {import('./MatchQueryService').Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {BlockCommand} command */
  handle({ id, actor, value, option }) {
    this.matches.get(id).perform({ type: "Block", actor, value, option });
  }
}
module.exports = { Command: BlockCommand, Service: BlockService };
