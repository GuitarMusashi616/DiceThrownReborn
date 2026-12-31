const test = require("node:test");
const assert = require("node:assert/strict");
const createGame = require("../src/createGame");
const Player = require("../src/entities/Player");
const GameSession = require("../src/entities/GameSession");
const barbarian = require("../src/entities/barbarian/abilities");
const elf = require("../src/entities/moonelf/abilities");
const choose = require("../src/view/choose");
function seed(n) {
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}
function fixture(first = barbarian, face = 1) {
  const players = [first, first === elf ? barbarian : elf].map(
    (hero) =>
      new Player(
        hero,
        () => (face - 0.5) / 6,
        () => {},
      ),
  );
  for (const p of players) {
    p.hand = [];
    p.cp = 15;
  }
  const g = new GameSession(players[0], players[1], []);
  function act(type = "Advance", value, option) {
    const a = g
      .actions()
      .find(
        (a) =>
          a.type === type &&
          (!value || value === a.value) &&
          (!option || option === a.option),
      );
    assert.ok(a, [g.phase, type, value, option].join(" "));
    g.perform(a);
  }
  return { g, u: players[0], t: players[1], act };
}
test("snapshots are pure, detached and isolated, including rejected dice and commands", () => {
  const a = createGame(seed(42)),
    b = createGame(seed(42));
  const state = a.read();
  assert.deepEqual(state, b.read());
  state.players[0].hand.splice(0);
  state.players[0].pending.statuses.push("Blind");
  assert.deepEqual(a.read(), b.read());
  a.send(a.read().actions.find((x) => x.type === "Advance"));
  const before = a.read();
  for (const cmd of [
    { type: "Roll", actor: "Barbarian", value: "0,0" },
    { type: "Roll", actor: "Moon Elf", value: "0,1,2,3,4" },
    { type: "PlayAbility", actor: "Barbarian", value: "Smack" },
    { type: "Sell", actor: "Barbarian", value: "Bogus" },
  ]) {
    assert.throws(() => a.send(cmd));
    assert.deepEqual(a.read(), before);
  }
  a.send(before.actions.find((x) => x.type === "Roll"));
  assert.equal(b.read().phase, "Main I");
  assert.equal(a.read().dice.length, 5);
});
test("offense, selective rerolls, defense and simultaneous resolution", () => {
  const { g, u, t, act } = fixture();
  act();
  act("Roll");
  act("Roll", "1,3");
  act("Roll", "0");
  assert.ok(!g.actions().some((a) => a.type === "Roll"));
  act("PlayAbility", "Smack");
  assert.equal(t.pending.damage, 8);
  assert.equal(u.pending.damage, 0);
  assert.equal(t.health, 50);
  act();
  assert.equal(g.phase, "Defense");
  act("Roll");
  act();
  assert.equal(u.pending.damage, 2);
  assert.equal(u.health, 50);
  act();
  assert.deepEqual([t.health, u.health], [42, 48]);
  t.resolvePending();
  assert.equal(t.health, 42);
});
test("Reckless does not recoil after a successful evade", () => {
  const { g, u, t, act } = fixture();
  t.gain("Evasive");
  act();
  g.dice = [1, 2, 3, 4, 5];
  act("PlayAbility", "Reckless");
  act();
  act("Roll");
  act();
  act("Evade");
  act();
  assert.equal(t.health, 50);
  assert.equal(u.health, 48);
  assert.equal(t.status.Evasive, undefined);
});
test("Stun locks responses and grants another offense, lethal damage stops play", () => {
  const { g, u, t, act } = fixture(barbarian, 6);
  t.hand = ["Evade!", "Getting Paid!"];
  t.gain("Evasive");
  act();
  act("Roll");
  act("PlayAbility", "Rage!");
  assert.ok(g.actions().every((a) => a.actor === u.name));
  act();
  act();
  assert.equal(g.phase, "Offense");
  assert.equal(t.health, 35);
  assert.equal(t.status.Stun, undefined);
  t.health = 1;
  act("Roll");
  act("PlayAbility", "Crit Bash");
  act();
  act();
  assert.equal(g.result, "Barbarian wins");
  assert.deepEqual(g.actions(), []);
});
test("Lunar Eclipse stages its own bonus and statuses. Blind fails and Entangle expires", () => {
  const { g, u, t, act } = fixture(elf);
  act();
  g.dice = [6, 6, 6, 6, 6];
  act("PlayAbility", "Lunar Eclipse!");
  assert.equal(t.pending.total, 14);
  assert.deepEqual(t.status, {});
  act();
  act();
  assert.equal(u.status.Evasive, 1);
  if (g.phase === "After") act();
  act();
  act();
  assert.equal(g.rolls, 2);
  act("Roll");
  act("PlayAbility", "Smack");
  assert.equal(g.phase, "Main II");
  assert.deepEqual(t.status, { Targeted: 1 });
  assert.equal(u.pending.total, 0);
});
test("status caps, concussion income, sales, discard limit and health bounds", () => {
  const { g, u, t, act } = fixture();
  u.health = 100;
  assert.equal(u.health, 60);
  u.health = -5;
  assert.equal(u.health, 0);
  u.health = 50;
  u.cp = 1;
  u.hand = ["Concuss!"];
  act("PlayCard", "Concuss!");
  for (let i = 0; i < 5; i++) t.gain("Evasive");
  assert.equal(t.status.Evasive, 3);
  act();
  act("Roll");
  act();
  u.draw(7);
  assert.ok(!g.actions().some((a) => a.type === "Advance"));
  act("Sell");
  act();
  assert.equal(u.cp, 1);
  assert.equal(t.hand.length, 0);
  assert.equal(t.status.Concussion, undefined);
});
test("upgrade discounts, extra moves and rejected downgrades", () => {
  const { u, t, act } = fixture();
  u.hand = ["Smack II", "Smack III", "Overpower II"];
  act("PlayCard", "Smack II");
  act("PlayCard", "Smack III");
  assert.equal(u.cp, 12);
  u.abilities.get("Smack").play(u, t, [1, 1, 1, 1, 2]);
  assert.equal(t.pending.undefendable, 10);
  act("PlayCard", "Overpower II");
  assert.ok(u.abilities.has("War Cry"));
  u.hand.push("Smack II");
  assert.throws(() => u.spend("Smack II", false));
  assert.deepEqual(u.hand, ["Smack II"]);
});
test("all hero upgrades install and every ability has legal dice and rejects invalid input", () => {
  for (const hero of [barbarian, elf]) {
    const { u, t } = fixture(hero);
    assert.equal(Object.keys(u.cards).length, 32);
    assert.equal(u.abilities.size, 9);
    for (const name of Object.keys(hero.cards).sort()) {
      if (hero.cards[name].kind !== "Upgrade") continue;
      u.hand = [name];
      u.cp = 15;
      u.spend(name, false);
    }
    assert.equal(u.abilities.size, Object.keys(hero.rules).length);
    for (const a of u.abilities.values()) {
      assert.throws(() => a.play(u, t, []));
      let found = false;
      for (let n = 0; n < 6 ** 5; n++) {
        const dice = Array.from(
          { length: a.defense || 5 },
          (_, i) => 1 + (Math.floor(n / 6 ** i) % 6),
        );
        if (!a.isPlayable(dice)) continue;
        a.play(u, t, dice);
        found = true;
        break;
      }
      assert.ok(found, a.name);
      u.resolvePending();
      t.resolvePending();
    }
  }
});
test("all action cards can be played in their windows and are discarded", () => {
  for (const hero of [barbarian, elf]) {
    for (const [name, card] of Object.entries(fixture(hero).u.cards)) {
      if (card.kind === "Upgrade") continue;
      const { g, u, t, act } = fixture(hero);
      u.hand = [name];
      u.gain("Targeted");
      if (["Get Some!", "Volley!", "Take That!"].includes(name)) {
        g.phase = "Attack";
        t.hit(4);
      } else if (name === "Head Bash!") {
        g.phase = "After";
        g.dealt = 8;
      } else if (name === "Not This Time!") {
        g.phase = "Response";
        u.hit(10);
      } else if (name === "Better D!" || name === "Helping Hand!") {
        g.phase = "Defense";
        g.dice = [2, 3, 4];
      } else if (card.kind === "Roll" || name === "Tip It!") {
        g.phase = "Offense";
        g.dice = [1, 2, 3, 4, 5];
      }
      act("PlayCard", name);
      assert.equal(u.discard.at(-1), name);
    }
  }
});
test("seeded matches finish with either hero starting", () => {
  for (let i = 1; i <= 12; i++) {
    const game = createGame(seed(i), i % 2 === 0);
    let state = game.read();
    for (let n = 0; n < 600 && !state.result; n++) {
      game.send(choose(state));
      state = game.read();
    }
    assert.ok(state.result);
    assert.ok(state.players.some((p) => !p.health));
  }
});
test("Thick Skin II rolls four and prevents one incoming token only once", () => {
  const { g, u, t, act } = fixture(elf, 4);
  t.hand = ["Thick Skin II"];
  t.spend("Thick Skin II", false);
  act();
  g.dice = [6, 6, 6, 6, 1];
  act("PlayAbility", "Eclipse");
  act();
  act("Roll");
  assert.equal(g.dice.length, 4);
  act();
  assert.equal(t.pending.heal, 8);
  act("Block", "Blind");
  assert.ok(!g.actions().some((a) => a.type === "Block"));
  act();
  assert.equal(t.health, 49);
  assert.deepEqual(t.status, { Entangle: 1, Targeted: 1 });
});
test("Head Bash after a successful attack, then Concussion skips income", () => {
  const { g, u, t, act } = fixture();
  u.hand = ["Head Bash!"];
  act();
  act("Roll");
  act("PlayAbility", "Smack");
  act();
  act("Roll");
  act();
  act();
  assert.equal(g.phase, "After");
  act("PlayCard", "Head Bash!");
  act();
  act();
  assert.equal(g.active, t);
  assert.equal(t.hand.length, 0);
  assert.equal(t.status.Concussion, undefined);
});
test("Twice As Wild validates both targets before charging CP or changing dice", () => {
  const { g, u, act } = fixture();
  u.hand = ["Twice As Wild!"];
  act();
  act("Roll");
  const a = g.actions().find((a) => a.type === "PlayCard");
  assert.throws(() => g.perform({ ...a, option: "Die 1 → 6 · Die 1 → 7" }));
  assert.equal(u.cp, 15);
  assert.deepEqual(g.dice, [1, 1, 1, 1, 1]);
  act("PlayCard", "Twice As Wild!", "Die 2 → 6 · Die 5 → 6");
  assert.equal(u.cp, 12);
  assert.deepEqual(g.dice, [1, 6, 1, 1, 6]);
  assert.ok(g.actions().some((a) => a.value === "Overpower"));
});
test("Exploding Arrow III uses bonus faces, queues CP loss and both tokens", () => {
  const { u, t, act, g } = fixture(elf);
  u.hand = ["Exploding Arrow III"];
  act("PlayCard", "Exploding Arrow III");
  act();
  g.dice = [1, 6, 6, 6, 4];
  const rolls = [1, 4, 5, 6, 6];
  u.random = () => (rolls.shift() - 0.5) / 6;
  act("PlayAbility", "Exploding Arrow");
  assert.equal(t.pending.total, 8);
  assert.equal(t.cp, 15);
  act();
  act("Roll");
  act();
  act();
  assert.equal(t.cp, 13);
  assert.equal(t.health, 42);
  assert.deepEqual(t.status, { Blind: 1, Entangle: 1 });
});
