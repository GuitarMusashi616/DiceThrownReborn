// @ts-check
const readline = require("node:readline");
const createGame = require("../createGame");
const game = createGame();
const input = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
function show() {
  const state = game.read();
  console.log(state.history.slice(-3).join("\n"));
  for (const p of state.players) {
    console.log(
      p.name,
      p.health + " HP",
      p.cp + " CP",
      p.status,
      p.pending.total + " incoming",
      p.hand.map((c) => c.name + " (" + c.cost + ")").join(", "),
    );
  }
  console.log(
    state.phase,
    state.actor,
    state.dice,
    state.rolls + " rolls left",
  );
  state.actions.forEach((a, i) =>
    console.log(i, a.actor, a.type, a.value || "", a.label),
  );
  if (state.result) input.close();
  else input.prompt();
}
input.on("line", (line) => {
  if (line === "quit") return input.close();
  const action = game.read().actions[Number(line)];
  if (action && line.trim()) game.send(action);
  else console.log("Enter an action number or quit");
  show();
});
show();
