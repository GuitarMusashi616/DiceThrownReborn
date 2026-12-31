// @ts-check
const data = require("../../../data/barbarian.json");
/** @type {Record<string,import('../../Ability').Rule>} */
const rules = {
  Smack: {
    test: (s) => s.a >= 3,
    apply(u, t, s, l) {
      t.hit(2 * s.a - 2 + l - 1, l > 1 && s.kind >= 4);
    },
  },
  "Sturdy Blow": {
    test: (s) => s.a >= 2 && s.c >= 2,
    apply(u, t, s, l) {
      t.hit(3 + l, true);
    },
  },
  Fortitude: {
    test: (s) => s.b >= 3,
    apply(u, t, s, l) {
      u.pending.heal = s.b + l;
      u.pending.cleanse = l > 1 && s.kind >= 3;
    },
  },
  Overpower: {
    test: (s) => s.a >= 3 && s.c >= 2,
    apply(u, t, s, l) {
      const sum = u.bonus(3).reduce((a, b) => a + b, 0);
      t.hit(sum);
      if (sum >= (l === 1 ? 14 : 10)) t.queue("Concussion");
    },
  },
  "War Cry": {
    test: (s) => s.a >= 2 && s.b >= 2,
    apply(u, t) {
      u.pending.heal = 2;
      t.hit(2, true);
    },
  },
  "Mighty Blow": {
    test: (s) => s.straight >= 4,
    apply(u, t, s, l) {
      t.hit(10 - l, l === 2);
    },
  },
  "Crit Bash": {
    test: (s) => s.c >= 4,
    apply(u, t, s, l) {
      t.queue("Stun");
      t.hit(3 + 2 * l, true);
    },
  },
  "Crit Smash": {
    test: (s) => s.c >= 3,
    apply(u, t) {
      t.queue("Concussion");
      t.hit(2, true);
    },
  },
  Reckless: {
    test: (s) => s.straight >= 5,
    apply(u, t, s, l) {
      t.hit(10 + 5 * l);
      u.pending.recoil = 3 + l;
    },
  },
  "Thick Skin": {
    defense: 3,
    upgradedDefense: 4,
    test: () => true,
    apply(u, t, s, l) {
      u.pending.heal = 2 * s.b;
      u.pending.block = l === 2 && s.b >= 2;
    },
  },
  "Rage!": {
    ultimate: true,
    test: (s) => s.c === 5,
    apply(u, t) {
      t.queue("Stun");
      t.hit(15, true);
    },
  },
};
module.exports = {
  ...data,
  rules,
  name: "Barbarian",
  symbols: ["Sword", "Heart", "Burst"],
  art: "barb",
};
