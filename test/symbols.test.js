const test = require("node:test");
const assert = require("node:assert/strict");
const { symbol, symbols } = require("../src/view/symbols");

test("singular dice and plural requirements share the same art", () => {
  for (const [face, cost] of [
    ["Sword", "Swords"],
    ["Heart", "Hearts"],
    ["Burst", "Bursts"],
    ["Arrow", "Arrows"],
    ["Foot", "Feet"],
    ["Moon", "Moons"],
  ]) {
    assert.match(symbol(face), /role="img"/);
    assert.equal(
      symbols("2 " + cost),
      "2 " + symbol(face).replaceAll(face, cost),
    );
  }
});

test("costs keep counts, alternatives and straight requirements", () => {
  assert.equal(symbols("3 / 4 / 5 Swords"), "3 / 4 / 5 " + symbol("Swords"));
  assert.equal(
    symbols("2 Swords + 2 Bursts"),
    "2 " + symbol("Swords") + " + 2 " + symbol("Bursts"),
  );
  assert.equal(symbols("Small Straight"), "Small Straight");
  assert.equal(symbols("Heal 2 × Heart."), "Heal 2 × " + symbol("Heart") + ".");
});
