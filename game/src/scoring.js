// scoring.js -- the score economy. Every point on the table is base x the
// multiplier, and the multiplier is a streak you can LOSE: it steps up on
// GLACIER runs and S-K-Y sets, and it falls back to x1 when a ball drains.
// Popups are the points actually awarded, frozen mid-rise on the table.
//
// The combo chain: consecutive aimed hits inside a 2.5 s window build one
// chain. The chain is visible (live count on the HUD, feeding the aurora
// charge in game.js), and it BANKS when the window lapses or the ball drains:
// chain length x 500, one audited popup. A chain of 16 banks 8,000 -- the
// proof screen's COMBO CHAIN line.
export const MULTIPLIER_MIN = 1;
export const MULTIPLIER_MAX = 5;
export const MULTIPLIER_STEPS = [1, 2, 3, 4, 5];
export const COMBO_POINTS = 500;
export const COMBO_WINDOW_S = 2.5;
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
    this.bonusBase = 0;
    this.lastBonus = 0;
    this.lastBonusBase = 0;
    this.snapHits = 0;
    this.chainTimer = 0;
  }

  // Award base points at the current multiplier. Returns the awarded total.
  // Each hit extends the combo chain; a hit after the window lapsed starts a
  // fresh chain of one.
  addScore(base, x, y, label) {
    const awarded = base * this.multiplier;
    this.score += awarded;
    if (this.chainTimer > 0) {
      this.combo += 1;
    } else {
      this.combo = 1;
    }
    this.chainTimer = COMBO_WINDOW_S;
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

  // Bank the open combo chain: chain length x 500, one popup at the given
  // spot. A chain of one is not a chain -- it banks nothing. Returns the
  // banked total (0 when there is nothing to bank).
  bankChain(x, y) {
    if (this.combo < 2) {
      this.combo = 0;
      this.chainTimer = 0;
      return 0;
    }
    const total = this.combo * COMBO_POINTS;
    this.score += total;
    this.popups.push({ x, y, text: `CHAIN x${this.combo} +${total.toLocaleString('en-US')}`, age: 0, label: 'combo' });
    this.combo = 0;
    this.chainTimer = 0;
    return total;
  }

  stepMultiplierUp() {
    if (this.multiplier < MULTIPLIER_MAX) this.multiplier += 1;
    return this.multiplier;
  }

  resetMultiplier() {
    this.multiplier = MULTIPLIER_MIN;
    this.combo = 0;
    this.chainTimer = 0;
  }

  resetCombo() {
    this.combo = 0;
    this.chainTimer = 0;
  }

  tick(dt) {
    for (const p of this.popups) p.age += dt;
    this.popups = this.popups.filter((p) => p.age < 1.1);
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) {
        this.chainTimer = 0;
        // The window lapsed with no hit: the chain banks itself, at the open
        // ice between the drop bank and the spinner.
        this.bankChain(332, 620);
      }
    }
  }

  // The end-of-ball bonus lives in bonus.js (computeBonus): base x the
  // multiplier at the time, every line of the base audited on screen.
  // Ball 1 ending at x4 banks 9,000 x 4 = 36,000 -- the proof screen's line.
}
