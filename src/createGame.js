// @ts-check
const Player = require("./entities/Player");
const GameSession = require("./entities/GameSession");
const barbarian = require("./entities/barbarian/abilities");
const moonelf = require("./entities/moonelf/abilities");
const {
  MatchQuery,
  MatchQueryService,
} = require("./services/MatchQueryService");
const handlers = {
  Roll: require("./services/RollService"),
  Sell: require("./services/SellService"),
  PlayCard: require("./services/PlayCardService"),
  PlayAbility: require("./services/PlayAbilityService"),
  Gift: require("./services/GiftService"),
  Cleanse: require("./services/CleanseService"),
  Block: require("./services/BlockService"),
  Evade: require("./services/EvadeService"),
  Advance: require("./services/AdvanceService"),
};
/** @param {()=>number} [random] @param {boolean} [elfFirst] */
function createGame(random = Math.random, elfFirst = false) {
  /** @type {string[]} */
  const history = [];
  const heroes = elfFirst ? [moonelf, barbarian] : [barbarian, moonelf];
  const [first, second] = heroes.map(
    (h) => new Player(h, random, (m) => history.push(m)),
  );
  const session = new GameSession(first, second, history);
  const id = "local";
  const matches = {
    get(key) {
      if (key !== id) throw Error("Unknown match");
      return session;
    },
  };
  const reader = new MatchQueryService(matches);
  const services = Object.fromEntries(
    Object.entries(handlers).map(([type, h]) => [type, new h.Service(matches)]),
  );
  return {
    read: () => reader.handle(new MatchQuery(id)),
    /** @param {Omit<import('./entities/GameSession').Action,'label'>} action */
    send(action) {
      const handler = handlers[action.type];
      if (!Object.hasOwn(handlers, action.type)) throw Error("Unknown command");
      services[action.type].handle(new handler.Command({ ...action, id }));
    },
  };
}
module.exports = createGame;
