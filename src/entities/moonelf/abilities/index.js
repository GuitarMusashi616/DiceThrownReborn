// @ts-check
const { count } = require("../../Ability");
const data = require("../../../data/moonelf.json");
const curse = ["Blind", "Entangle", "Targeted"];
/** @type {Record<string,import('../../Ability').Rule>} */
const rules = {
  Longbow: {
    test: (s) => s.a >= 3,
    apply(u, t, s, l) {
      t.hit(
        [
          [4, 5, 7],
          [4, 6, 8],
          [5, 7, 9],
        ][l - 1][s.a - 3],
      );
      if (l > 1 && s.kind >= 6 - l) t.queue("Entangle");
    },
  },
  "Demising Shot": {
    test: (s) => s.a >= 3 && s.c >= 2,
    apply(u, t, s, l) {
      t.queue("Targeted");
      t.hit(2 + 2 * l);
    },
  },
  Focus: {
    test: (s) => s.a >= 2 && s.c >= 1,
    apply(u, t) {
      t.queue("Targeted", "Entangle");
    },
  },
  "Covered Shot": {
    test: (s) => s.a >= 2 && s.b >= 3,
    apply(u, t, s, l) {
      u.queue("Evasive");
      t.hit(5 + 2 * l);
    },
  },
  "Evasive Action": {
    test: (s) => s.b >= 3,
    apply(u, t) {
      u.pending.gift = true;
      t.hit(2, true);
    },
  },
  "Exploding Arrow": {
    test: (s) => s.a >= 1 && s.c >= 3,
    apply(u, t, s, l) {
      const { a, b, c } = count(u.bonus(5));
      t.hit(3 + a + b * Math.min(l, 2));
      t.pending.cpLoss = c;
      t.queue("Blind");
      if (l === 3) t.queue("Entangle");
    },
  },
  "Entangling Shot": {
    test: (s) => s.straight >= 4,
    apply(u, t, s, l) {
      t.queue("Entangle");
      t.hit(5 + 2 * l);
    },
  },
  Eclipse: {
    test: (s) => s.c >= 4,
    apply(u, t, s, l) {
      t.queue(...curse);
      t.hit(5 + 2 * l);
    },
  },
  "Moon Shadow": {
    test: (s) => s.c >= 3,
    apply(u, t) {
      u.queue("Evasive");
      t.queue(...curse);
    },
  },
  "Blinding Shot": {
    test: (s) => s.straight >= 5,
    apply(u, t, s, l) {
      t.queue("Blind");
      u.queue("Evasive");
      t.hit(6 + 2 * l);
    },
  },
  "Lunar Blessing": {
    test: (s) => s.a >= 1 && s.b >= 2 && s.c >= 1,
    apply(u, t) {
      u.queue("Evasive", "Evasive", "Evasive");
      t.queue("Entangle");
    },
  },
  "Missed Me": {
    defense: 5,
    test: () => true,
    apply(u, t, s, l) {
      if (s.b >= 2) u.pending.prevent(Math.ceil(u.pending.total / 2));
      t.pending.damage += Math.floor(s.a / (3 - l));
    },
  },
  "Lunar Eclipse!": {
    ultimate: true,
    test: (s) => s.c === 5,
    apply(u, t) {
      u.queue("Evasive");
      t.queue(...curse);
      t.hit(12, true);
    },
  },
};
module.exports = {
  ...data,
  rules,
  name: "Moon Elf",
  symbols: ["Arrow", "Foot", "Moon"],
  art: "moon",
};
