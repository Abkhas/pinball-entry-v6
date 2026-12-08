// spinner.js -- the BLIZZARD. A rotating bar mid-lower table. A ball crossing
// the bar spins it; every half-turn pays. The spin decays, so the spinner only
// pays while the ball keeps feeding it -- it is a skill shot, not a farm.
import { SPINNER } from './table.js';

export const SPINNER_POINTS = 100;
export const SPINNER_FRICTION = 0.92;

export class Spinner {
  constructor() {
    this.x = SPINNER.x;
    this.y = SPINNER.y;
    this.len = SPINNER.len;
    this.angle = 0.6;
    this.spin = 0;
    this.spins = 0;
    this.lastSide = 0;
  }

  // The bar's ends, for drawing.
  ends() {
    const dx = Math.cos(this.angle) * this.len / 2;
    const dy = Math.sin(this.angle) * this.len / 2;
    return { x1: this.x - dx, y1: this.y - dy, x2: this.x + dx, y2: this.y + dy };
  }

  // A ball crossing the bar's line spins it up; every half-turn pays.
  update(balls, dt) {
    this.spin *= Math.pow(SPINNER_FRICTION, dt * 60);
    this.angle += this.spin * dt;
    let earned = 0;
    for (const ball of balls) {
      if (!ball.alive || ball.ride) continue;
      const dx = ball.x - this.x;
      const dy = ball.y - this.y;
      if (Math.hypot(dx, dy) > this.len / 2 + ball.r) continue;
      // Side of the bar the ball is on, in bar-local coordinates.
      const side = Math.sign(
        dx * Math.sin(this.angle) - dy * Math.cos(this.angle),
      ) || 1;
      if (this.lastSide !== 0 && side !== this.lastSide) {
        const push = Math.min(14, Math.hypot(ball.vx, ball.vy) / 90);
        this.spin += (side > 0 ? 1 : -1) * push;
        this.spins += 1;
        earned += SPINNER_POINTS;
      }
      this.lastSide = side;
    }
    return earned;
  }
}
