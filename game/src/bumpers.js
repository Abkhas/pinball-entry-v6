// bumpers.js -- the three FROST ORBS. Round pop bumpers that flash on hit,
// kick the ball, and pay. A bumper is the one thing you can hit blind, so it
// pays the least on the table: the aimed shots must always be worth more.
import { BUMPERS } from './table.js';
import { collideBumper } from './physics.js';

export const POP_BUMPER_HITS = 200;
export const BUMPER_FLASH_MS = 180;

export class Bumpers {
  constructor() {
    this.list = BUMPERS.map((b) => ({ ...b, flash: 0, hits: 0 }));
    this.totalHits = 0;
  }

  // Check every ball against every orb. Returns points earned (before mult).
  update(balls, addScore) {
    let earned = 0;
    for (const ball of balls) {
      if (!ball.alive || ball.ride) continue;
      for (const b of this.list) {
        if (collideBumper(ball, b)) {
          b.flash = BUMPER_FLASH_MS;
          b.hits += 1;
          this.totalHits += 1;
          earned += POP_BUMPER_HITS;
          if (addScore) addScore(POP_BUMPER_HITS, ball.x, ball.y, 'bumper');
        }
      }
    }
    return earned;
  }

  tick(dt) {
    for (const b of this.list) b.flash = Math.max(0, b.flash - dt * 1000);
  }
}
