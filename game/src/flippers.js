// flippers.js -- the snap. A flipper is a rotating capsule with a real snap():
// fast up-stroke, slower return, hold-up to cradle, and angular velocity the
// ball inherits on contact (see physics.collideFlipper). Two of them, never one.
import { FLIPPER_TORQUE, FLIPPER_HALF_WIDTH } from './physics.js';
import { FLIPPERS } from './table.js';

export const SNAP_TIME = 0.06;
export const RETURN_TIME = 0.16;
export const FLIPPER_REST_GAP_PX = 60;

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
  }

  // Snap the flipper up. Called on key/mouse down; holding keeps it raised
  // so the ball can be cradled on it. Returns true if this was a fresh snap.
  snap() {
    if (this.pressed) return false;
    this.pressed = true;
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
