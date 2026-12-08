// flippers.js -- the snap. A flipper is a rotating capsule with its own
// collision, bounce and snap-kick, all in this file: the ball meets the
// swept segment from pivot to tip, inherits the contact point's spin, and a
// fresh snap kicks it harder than a resting flipper ever could. Two of them,
// never one. Snap up fast, return slower, hold up to cradle.
//
// The snap bonus: a ball the flipper THROWS -- struck while the flipper is
// snapping up, leaving fast and upward -- pays a flat 1,000. game.js awards
// it; this file only names the price, the speed that counts as a throw, and
// the flag that says a fresh snap is in flight.
import { FLIPPER_TORQUE, FLIPPER_HALF_WIDTH } from './physics.js';
import { closestOnSegment } from './physics.js';
import { FLIPPERS } from './table.js';

export const SNAP_TIME = 0.06;
export const RETURN_TIME = 0.16;
export const FLIPPER_REST_GAP_PX = 60;
export const SNAP_POINTS = 1000;
export const SNAP_MIN_SPEED = 700;
// FLIPPER_BOUNCE: the flipper face's own restitution. 0.55, livelier than a
// wall (0.45) but softer than a frost orb (1.18): a dead ball dropped on a
// resting flipper hops a little, it does not rocket off.
export const FLIPPER_BOUNCE = 0.55;
// SNAP_KICK: extra speed a fresh snap adds along the flipper's swing, in
// px/s. The snap's angular velocity already throws the ball; the kick is the
// strike's follow-through, so a ball caught near the tip leaves faster than
// one caught at the pivot. 260 px/s on top of the inherited spin.
export const SNAP_KICK = 260;
// FLIPPER_ANGULAR_MAX: the snap's angular velocity is capped here (rad/s).
// Above it the tip outruns the ball and the collision goes mushy.
export const FLIPPER_ANGULAR_MAX = 34;
// FLIPPER_SWING_SHARE: how much of the contact point's own velocity the
// ball keeps after the bounce. 0.45: the snap has weight without pinning the
// ball to the flipper's motion.
export const FLIPPER_SWING_SHARE = 0.45;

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
    // Cap the spin: a capped snap still throws, an uncapped one tunnels.
    if (this.angularVel > FLIPPER_ANGULAR_MAX) this.angularVel = FLIPPER_ANGULAR_MAX;
    if (this.angularVel < -FLIPPER_ANGULAR_MAX) this.angularVel = -FLIPPER_ANGULAR_MAX;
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

// The flipper as a rotating capsule: the ball collides with the swept segment
// from pivot to tip, and the contact point's velocity is v = omega x r, so a
// snap THROWS the ball instead of teleporting it. flipper is a Flipper (or
// any {pivotX, pivotY, len, angle, angularVel, snapFlash}).
// Returns true on contact.
export function collideFlipper(ball, flipper) {
  const tip = {
    x: flipper.pivotX + Math.cos(flipper.angle) * flipper.len,
    y: flipper.pivotY + Math.sin(flipper.angle) * flipper.len,
  };
  const c = closestOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, tip.x, tip.y);
  const reach = ball.r + FLIPPER_HALF_WIDTH;
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  let d = Math.hypot(dx, dy);
  if (d >= reach) return false;
  if (d < 0.001) { dx = 0; dy = -1; d = 1; }
  const nx = dx / d;
  const ny = dy / d;
  ball.x = c.x + nx * reach;
  ball.y = c.y + ny * reach;
  // Contact-point velocity of the rotating flipper: v = omega x r.
  const rx = c.x - flipper.pivotX;
  const ry = c.y - flipper.pivotY;
  const pvx = -flipper.angularVel * ry;
  const pvy = flipper.angularVel * rx;
  const rvx = ball.vx - pvx;
  const rvy = ball.vy - pvy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    // Bounce off the moving face with the flipper's own restitution, then
    // keep a share of the flipper's swing so the snap has weight.
    ball.vx -= (1 + FLIPPER_BOUNCE) * vn * nx;
    ball.vy -= (1 + FLIPPER_BOUNCE) * vn * ny;
    ball.vx += pvx * FLIPPER_SWING_SHARE;
    ball.vy += pvy * FLIPPER_SWING_SHARE;
    // A fresh snap kicks on top of the inherited spin: the strike's
    // follow-through, along the swing's tangent, scaled by how far out on
    // the flipper the ball was caught (tip hits throw hardest). The left
    // flipper snaps toward smaller angles, the right toward larger ones,
    // so the tangent runs opposite ways on the two sides.
    if (flipper.snapFlash) {
      const along = Math.hypot(rx, ry) / Math.max(flipper.len, 1);
      const tx = -Math.sin(flipper.angle);
      const ty = Math.cos(flipper.angle);
      const snapSign = flipper.side === 'left' ? -1 : 1;
      ball.vx += tx * SNAP_KICK * along * snapSign;
      ball.vy += ty * SNAP_KICK * along * snapSign;
    }
  }
  return true;
}
