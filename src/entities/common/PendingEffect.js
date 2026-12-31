// @ts-check
class PendingEffect {
  damage = 0;
  undefendable = 0;
  heal = 0;
  recoil = 0;
  cpLoss = 0;
  cleanse = false;
  block = false;
  gift = false;
  /** @type {string[]} */
  statuses = [];
  get total() {
    return this.damage + this.undefendable;
  }
  /** @param {number} amount */
  prevent(amount) {
    const blocked = Math.min(this.damage, amount);
    this.damage -= blocked;
    this.undefendable = Math.max(0, this.undefendable - amount + blocked);
  }
}
module.exports = PendingEffect;
