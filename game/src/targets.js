// targets.js -- the two banks you aim at. A-U-R-O-R-A drop targets: six ice
// floes, each one knocked down by a hit, the bank resetting when all six fall
// and paying the band. S-K-Y rollover lanes at the top: completing all three
// lights a multiplier step. Both banks show PARTIAL progress in every shot --
// a bank all standing or all fallen proves nothing was ever aimed at.
import { DROP_TARGETS, DROP_ROW_Y, DROP_X, DROP_W, DROP_H, ROLLOVERS } from './table.js';

export const DROP_TARGET_POINTS = 1000;
export const ROLLOVER_POINTS = 2500;
export const BANK_COMPLETE_POINTS = 25000;

export class Targets {
  constructor() {
    this.drops = DROP_TARGETS.map((letter, i) => ({
      letter, x: DROP_X[i], y: DROP_ROW_Y, w: DROP_W, h: DROP_H, down: false,
    }));
    this.rollovers = ROLLOVERS.map((r) => ({ ...r, lit: false }));
    this.bankCompletions = 0;
    this.rolloverCompletions = 0;
  }

  downCount() {
    return this.drops.filter((d) => d.down).length;
  }

  litRolloverCount() {
    return this.rollovers.filter((r) => r.lit).length;
  }

  // A ball hitting a standing floe drops it. Returns points or 0.
  hitDrops(ball) {
    for (const d of this.drops) {
      if (d.down) continue;
      if (
        ball.x + ball.r > d.x - d.w / 2 && ball.x - ball.r < d.x + d.w / 2 &&
        ball.y + ball.r > d.y - d.h / 2 && ball.y - ball.r < d.y + d.h / 2
      ) {
        d.down = true;
        // Knock the ball back a little so the hit reads as a hit.
        ball.vy = -Math.abs(ball.vy) * 0.6 - 60;
        ball.vx *= 0.9;
        if (this.downCount() === this.drops.length) {
          this.bankCompletions += 1;
          for (const t of this.drops) t.down = false;
          return { points: DROP_TARGET_POINTS + BANK_COMPLETE_POINTS, bankComplete: true };
        }
        return { points: DROP_TARGET_POINTS, bankComplete: false };
      }
    }
    return null;
  }

  // A ball passing through an unlit rollover lane lights its letter.
  hitRollovers(ball) {
    for (const r of this.rollovers) {
      if (r.lit) continue;
      if (Math.hypot(ball.x - r.x, ball.y - r.y) < 26) {
        r.lit = true;
        if (this.litRolloverCount() === this.rollovers.length) {
          this.rolloverCompletions += 1;
          for (const q of this.rollovers) q.lit = false;
          return { points: ROLLOVER_POINTS, setComplete: true };
        }
        return { points: ROLLOVER_POINTS, setComplete: false };
      }
    }
    return null;
  }
}
