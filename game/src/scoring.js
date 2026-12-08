// scoring.js -- the score economy. Every point on the table is base x the
// multiplier, and the multiplier is a streak you can LOSE: it steps up on
// GLACIER runs and S-K-Y sets, and it falls back to x1 when a ball drains.
// Popups are the points actually awarded, frozen mid-rise on the table.
export const MULTIPLIER_MIN = 1;
export const MULTIPLIER_MAX = 5;
export const MULTIPLIER_STEPS = [1, 2, 3, 4, 5];
export const COMBO_POINTS = 500;
export const SLINGSHOT_POINTS = 100;

export class Scoring {
  constructor() {
    this.score = 0;
    this.multiplier = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.popups = [];
    this.bonusBanked = 0;
    this.bonusMult = 1;
  }

  // Award base points at the current multiplier. Returns the awarded total.
  addScore(base, x, y, label) {
    const awarded = base * this.multiplier;
    this.score += awarded;
    this.combo += 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.popups.push({ x, y, text: `+${awarded.toLocaleString('en-US')}`, age: 0, label });
    return awarded;
  }

  // Award an exact amount (jackpots, bonuses, band rewards) without combo.
  addExact(amount, x, y, label) {
    this.score += amount;
    this.popups.push({ x, y, text: `+${amount.toLocaleString('en-US')}`, age: 0, label });
    return amount;
  }

  stepMultiplierUp() {
    if (this.multiplier < MULTIPLIER_MAX) this.multiplier += 1;
    return this.multiplier;
  }

  resetMultiplier() {
    this.multiplier = MULTIPLIER_MIN;
    this.combo = 0;
  }

  resetCombo() {
    this.combo = 0;
  }

  tick(dt) {
    for (const p of this.popups) p.age += dt;
    this.popups = this.popups.filter((p) => p.age < 1.1);
  }

  // The bonus a ball banks when it ends: base x the multiplier at the time.
  // Ball 1 ending at x4 banks 12,500 x 4 = 50,000 -- the proof screen's line.
  bonusFor(multiplier) {
    return 12500 * multiplier;
  }
}
