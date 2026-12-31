// @ts-check
/** @typedef {{get:(id:string)=>import('../entities/GameSession')}} Matches */
class MatchQuery {
  /** @param {string} id */
  constructor(id) {
    this.id = id;
  }
}
class MatchQueryService {
  /** @param {Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }
  /** @param {MatchQuery} query */
  handle(query) {
    const game = this.matches.get(query.id);
    const { turn, phase, dice, rolls, result, history } = game;
    const players = [game.active, game.other].map((p) => ({
      name: p.name,
      art: p.hero.art,
      symbols: p.hero.symbols,
      health: p.health,
      cp: p.cp,
      status: p.status,
      pending: { ...p.pending, total: p.pending.total },
      deck: p.deck.length,
      discard: p.discard,
      hand: p.hand.map((name) => {
        const card = p.cards[name];
        return {
          name,
          ...card,
          cost: card.kind === "Upgrade" ? p.upgrade(name).cost : card.cost,
        };
      }),
      abilities: [...p.abilities.values()].map(({ rule, ...a }) => a),
    }));
    return structuredClone({
      turn,
      phase,
      dice,
      rolls,
      result,
      history,
      players,
      actor: game.actor.name,
      roller: game.roller?.name,
      actions: game.actions(),
    });
  }
}
module.exports = { MatchQuery, MatchQueryService };
