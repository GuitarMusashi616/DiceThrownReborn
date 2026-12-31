// @ts-check
const createGame = require("./createGame");
const choose = require("./view/choose");
const game = createGame();
let state = game.read();
while (!state.result) {
  game.send(choose(state));
  state = game.read();
}
console.log(state.history.join("\n"));
