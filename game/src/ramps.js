// ramps.js -- the two named shots. RIBBON coils across the dome and feeds the
// POLARIS JACKPOT; GLACIER runs the outer orbit and builds the multiplier.
// Each is a drawn path AND a guided ride -- but the gate is a gate, not a
// magnet: a ball boards only inside a capture speed window, too fast a ball
// is deflected off the gate, and the eject is the path's own exit tangent at
// the ball's carried speed, not a canned number. A label with no drawn path
// scores nothing, so the rails are drawn in render.js from the same path
// data that drives the ride.
import { RIBBON, GLACIER } from './table.js';

export const RIBBON_POINTS = 25000;
export const GLACIER_POINTS = 10000;
export const RIDE_SPEED = 620;
// CAPTURE_MIN / CAPTURE_MAX: the gate's speed window (px/s). Below the floor
// the ball has no business on the rail and bounces off; above the ceiling it
// is moving too fast to be caught and is deflected away. 260--1100: a
// plunger launch (~900) boards, a lazy flipper tap (~180) does not, and a
// full-tilt orbit (~1,300) skips off the gate instead of being swallowed.
export const CAPTURE_MIN = 260;
export const CAPTURE_MAX = 1100;
// EJECT_BOOST: extra speed the rail's exit adds on top of the ball's carried
// speed (px/s), so a fast entry leaves fast. The eject direction is the
// exit tangent of the path itself.
export const EJECT_BOOST = 140;

export class Ramps {
  constructor() {
    this.ribbonHits = 0;
    this.glacierHits = 0;
    this.ribbonLit = true;
    this.glacierLit = false;
  }

  // The eject velocity for a ride: the last path segment's direction, at the
  // ball's carried entry speed plus the rail's exit boost. A fast entry
  // leaves fast; the direction is the rail's own, never a canned vector.
  ejectVelocity(path, entrySpeed) {
    const a = path[path.length - 2];
    const b = path[path.length - 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const speed = Math.min(entrySpeed, CAPTURE_MAX) + EJECT_BOOST;
    return { x: ((b.x - a.x) / len) * speed, y: ((b.y - a.y) / len) * speed };
  }

  // A ball too fast for the gate is deflected, not swallowed: reflect its
  // velocity off the gate's face and bleed a little speed, so the miss reads
  // on the table instead of vanishing into a ride.
  deflect(ball, entry) {
    let dx = ball.x - entry.x;
    let dy = ball.y - entry.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const vn = ball.vx * dx + ball.vy * dy;
    if (vn < 0) {
      ball.vx -= 1.6 * vn * dx;
      ball.vy -= 1.6 * vn * dy;
    }
    ball.vx *= 0.9;
    ball.vy *= 0.9;
  }

  // A ball entering a gate with real speed boards the ride. Returns the ride
  // kind started, or null. Slow balls bounce off the gate instead of boarding;
  // too-fast balls are deflected off it.
  tryBoard(ball) {
    if (!ball.alive || ball.ride) return null;
    const speed = Math.hypot(ball.vx, ball.vy);
    const re = RIBBON.entry;
    if (Math.hypot(ball.x - re.x, ball.y - re.y) < re.r + ball.r) {
      if (speed < CAPTURE_MIN) return null;
      if (speed > CAPTURE_MAX) { this.deflect(ball, re); return null; }
      ball.ride = {
        kind: 'ribbon', path: RIBBON.path, dist: 0,
        speed: RIDE_SPEED, exitVelocity: this.ejectVelocity(RIBBON.path, speed),
      };
      return 'ribbon';
    }
    const ge = GLACIER.entry;
    if (Math.hypot(ball.x - ge.x, ball.y - ge.y) < ge.r + ball.r) {
      if (speed < CAPTURE_MIN) return null;
      if (speed > CAPTURE_MAX) { this.deflect(ball, ge); return null; }
      ball.ride = {
        kind: 'glacier', path: GLACIER.path, dist: 0,
        speed: RIDE_SPEED, exitVelocity: this.ejectVelocity(GLACIER.path, speed),
      };
      return 'glacier';
    }
    return null;
  }

  // Called when a ride finishes. Pays the shot and reports what happened so
  // scoring/aurora can react (locks, multiplier steps, bands).
  onRideComplete(kind) {
    if (kind === 'ribbon') {
      this.ribbonHits += 1;
      return { kind, points: RIBBON_POINTS };
    }
    this.glacierHits += 1;
    return { kind, points: GLACIER_POINTS };
  }
}
