const { test } = require("node:test");
const assert = require("node:assert/strict");
const { count } = require("../src/entities/Ability");

test("straights ignore duplicates but cannot bridge gaps or change roll order", () => {
  const dice = [4, 3, 6, 5, 5];
  assert.equal(count(dice).straight, 4);
  assert.deepEqual(dice, [4, 3, 6, 5, 5]);
  assert.equal(count([1, 2, 4, 5, 6]).straight, 3);
  assert.equal(count([5, 2, 4, 3, 1]).straight, 5);
});
