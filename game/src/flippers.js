// flippers.js -- the snap. A flipper is a rotating capsule with a real snap():
// fast up-stroke, slower return, hold-up to cradle, and angular velocity the
// ball inherits on contact (see physics.collideFlipper). Two of them, never one.
//
// The snap bonus: a ball the flipper THROWS -- struck while the flipper is
// snapping up, leaving fast and upward -- pays a flat 1,000. game.js awards
// it; this file only names the price, the speed that counts as a throw, and
// the flag that says a fresh snap is in flight.
import { FLIPPER_TORQUE, FLIPPER_HALF_WIDTH } from './physics.js';
import { FLIPPERS } from './table.js';

export const SNAP_TIME = 0.06;
export const RETURN_TIME = 0.16;
export const FLIPPER_REST_GAP_PX = 60;
export const SNAP_POINTS = 1000;
export const SNAP_MIN_SPEED = 700;

export class Flipper {
  constructor(side) {
    const def = FLIPPERS[side];
    this.side = side;
    this.pivotX = def.pivotX;
    this.pivotY = def.pivotY;
    this.len = def.len;
    this.rest = def.rest;
    this.up = def.up;
    this.angle = def.rest;
    this.angularVel = 0;
    this.pressed = false;
    this.halfWidth = FLIPPER_HALF_WIDTH;
    // A fresh snap is in flight: set by snap(), consumed by game.js when it
    // pays the snap bonus, cleared when the flipper comes back to rest.
    this.snapFlash = false;
  }

  // Snap the flipper up. Called on key/mouse down; holding keeps it raised
  // so the ball can be cradled on it. Returns true if this was a fresh snap.
  snap() {
    if (this.pressed) return false;
    this.pressed = true;
    this.snapFlash = true;
    return true;
  }

  release() {
    this.pressed = false;
  }

  // Animate toward the target angle. The up-stroke is ~3x the return so the
  // snap reads as a strike, not a float-lerp.
  update(dt) {
    const target = this.pressed ? this.up : this.rest;
    const rate = this.pressed ? (1 / SNAP_TIME) : (1 / RETURN_TIME);
    const span = Math.abs(this.up - this.rest);
    const prev = this.angle;
    const step = rate * dt * span;
    if (Math.abs(target - this.angle) <= step) {
      this.angle = target;
    } else {
      this.angle += Math.sign(target - this.angle) * step;
    }
    this.angularVel = (this.angle - prev) / Math.max(dt, 1e-6);
    // A resting flipper has no angular velocity to hand the ball.
    if (this.angle === target) this.angularVel *= 0.2;
    // A snap that threw nothing expires when the flipper comes back to rest:
    // a later soft touch on a raised flipper is not a snap.
    if (!this.pressed && this.angle === this.rest) this.snapFlash = false;
    void FLIPPER_TORQUE;
  }

  tip() {
    return {
      x: this.pivotX + Math.cos(this.angle) * this.len,
      y: this.pivotY + Math.sin(this.angle) * this.len,
    };
  }
}

export function makeFlippers() {
  return { left: new Flipper('left'), right: new Flipper('right') };
}
