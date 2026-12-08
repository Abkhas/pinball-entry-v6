// ramps.js -- the two named shots. RIBBON coils across the dome and feeds the
// POLARIS JACKPOT; GLACIER runs the outer orbit and builds the multiplier.
// Each is a drawn path AND a guided ride: a ball that enters the gate with
// speed is carried along the rail and released at the exit. A label with no
// drawn path scores nothing, so the rails are drawn in render.js from the same
// path data that drives the ride.
import { RIBBON, GLACIER } from './table.js';

export const RIBBON_POINTS = 25000;
export const GLACIER_POINTS = 10000;
export const RIDE_SPEED = 620;

export class Ramps {
  constructor() {
    this.ribbonHits = 0;
    this.glacierHits = 0;
    this.ribbonLit = true;
    this.glacierLit = false;
  }

  // A ball entering a gate with real speed boards the ride. Returns the ride
  // kind started, or null. Slow balls bounce off the gate instead of boarding.
  tryBoard(ball) {
    if (!ball.alive || ball.ride) return null;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 200) return null;
    const re = RIBBON.entry;
    if (Math.hypot(ball.x - re.x, ball.y - re.y) < re.r + ball.r) {
      ball.ride = {
        kind: 'ribbon', path: RIBBON.path, dist: 0,
        speed: RIDE_SPEED, exitVelocity: RIBBON.exitVelocity,
      };
      return 'ribbon';
    }
    const ge = GLACIER.entry;
    if (Math.hypot(ball.x - ge.x, ball.y - ge.y) < ge.r + ball.r) {
      ball.ride = {
        kind: 'glacier', path: GLACIER.path, dist: 0,
        speed: RIDE_SPEED, exitVelocity: GLACIER.exitVelocity,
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
