// plunger.js -- the launch. Hold to charge, release to fire. A launch in the
// skill band (55-75% power) drops the ball through the lit skill lane for
// 25,000. Launch is control, not random: the same charge always lands the same.
import { PLUNGER } from './table.js';

export const SKILL_SHOT_POINTS = 25000;
export const PLUNGER_MAX_SPEED = 1650;
export const SKILL_SHOT_WINDOW = 1.4;
// The lane is a guided channel: less gravity inside it, so a charged launch
// clears the 835 px lane and a weak one falls back to the plunger. At full
// gravity no launch could ever exit (v^2 < 2*g*835 at any charge).
export const LANE_GRAVITY = 400;

export class Plunger {
  constructor() {
    this.x = PLUNGER.x;
    this.y = PLUNGER.serveY;
    this.charge = 0;
    this.charging = false;
    this.skillLit = true;
  }

  startCharge() {
    this.charging = true;
    this.charge = 0;
  }

  // Charge oscillates 0..1 so holding too long overshoots the skill band.
  update(dt) {
    if (!this.charging) return;
    this.charge += dt * 0.9;
    if (this.charge > 1) this.charge = 2 - this.charge;
    if (this.charge < 0) this.charge = 0;
  }

  release() {
    if (!this.charging) return null;
    this.charging = false;
    const power = this.charge;
    this.charge = 0;
    const skill =
      this.skillLit && power >= PLUNGER.skillLow && power <= PLUNGER.skillHigh;
    return { power, speed: power * PLUNGER_MAX_SPEED, skill };
  }

  // Compression for the staged shot: 0 = at rest, 1 = fully pulled.
  compression() {
    return this.charging ? this.charge : 0;
  }
}
