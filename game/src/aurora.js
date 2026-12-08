// aurora.js -- the rules that climb the aurora ladder. Each band is earned by
// a DIFFERENT aimed shot, never by a force the player cannot steer: the
// A-U-R-O-R-A bank lights EMERALD, three GLACIER runs light VIOLET, two
// RIBBON rides light ROSE, and a hit on the POLARIS ORB -- once the first
// three bands are done -- lights POLARIS. Systems feed each other: ribbon
// rides light ice locks, locks feed WHITEOUT multiball, multiball jackpots
// re-light the ladder. Every shot's output is another system's input.
import { POLARIS_ORB } from './table.js';

export const GLACIER_RUNS_FOR_VIOLET = 3;
export const RIBBON_RIDES_FOR_ROSE = 2;
// A lock lights on every second ribbon ride: rides 2, 4 and 6. Ride 2 also
// completes ROSE, so one aimed shot pays twice -- band and lock together.
export const RIBBON_RIDES_PER_LOCK = 2;
export const ORB_POINTS = 5000;
export const ORB_COOLDOWN_MS = 500;

export class Aurora {
  constructor() {
    this.glacierRuns = 0;
    this.ribbonRides = 0;
    this.orbHits = 0;
    this.lastOrbHitAt = -10000;
    this.charge = 0;
  }

  // The A-U-R-O-R-A bank just completed: EMERALD lights, THAW stretches the
  // ball-save window. Returns the band completed, or null.
  onBankComplete(game) {
    if (game.modes.band !== 0) return null;
    const band = game.modes.completeBand();
    if (band) {
      game.ballSave.extendSave();
      game.scoring.addExact(band.rewardPoints, 332, 500, 'band');
      game.showBanner('EMERALD — THAW +5s');
    }
    return band;
  }

  // A GLACIER run just finished: the third lights VIOLET and steps the
  // multiplier. Every glacier run steps the multiplier on its own too.
  onGlacierRun(game) {
    this.glacierRuns += 1;
    this.charge = Math.min(100, this.charge + 12);
    game.scoring.stepMultiplierUp();
    if (this.glacierRuns === GLACIER_RUNS_FOR_VIOLET && game.modes.band === 1) {
      const band = game.modes.completeBand();
      if (band) {
        game.scoring.addExact(band.rewardPoints, 332, 500, 'band');
        game.showBanner('VIOLET — MULTIPLIER +1');
      }
      return band;
    }
    return null;
  }

  // A RIBBON ride just finished: the second lights ROSE, and every second
  // ride lights an ICE lock. The third lock opens WHITEOUT.
  onRibbonRide(game) {
    this.ribbonRides += 1;
    this.charge = Math.min(100, this.charge + 20);
    let band = null;
    if (this.ribbonRides === RIBBON_RIDES_FOR_ROSE && game.modes.band === 2) {
      band = game.modes.completeBand();
      if (band) {
        game.scoring.addExact(band.rewardPoints, 332, 500, 'band');
        game.showBanner('ROSE — ICE LOCK LIT');
      }
    }
    if (this.ribbonRides % RIBBON_RIDES_PER_LOCK === 0) {
      const res = game.modes.addLock();
      if (res === 'whiteout') {
        game.showBanner('WHITEOUT — MULTIBALL');
        game.scoring.addExact(game.modes.jackpotAward(game.scoring.multiplier), 332, 300, 'jackpot');
        game.startWhiteout();
      } else if (res === 'lock') {
        game.showBanner('ICE LOCK LIT');
      }
    }
    return band;
  }

  // A ball struck the POLARIS ORB. It always pays; once EMERALD, VIOLET and
  // ROSE are done it lights POLARIS and arms the jackpot.
  onOrbHit(game, ball) {
    const now = game.timeMs;
    if (now - this.lastOrbHitAt < ORB_COOLDOWN_MS) return null;
    this.lastOrbHitAt = now;
    this.orbHits += 1;
    this.charge = Math.min(100, this.charge + 8);
    ball.vy = -Math.abs(ball.vy) * 0.5 - 80;
    ball.vx *= 0.9;
    game.scoring.addScore(ORB_POINTS, ball.x, ball.y, 'orb');
    if (game.modes.band === 3) {
      const band = game.modes.completeBand();
      if (band) {
        game.scoring.addExact(band.rewardPoints, POLARIS_ORB.x, POLARIS_ORB.y, 'band');
        game.showBanner('POLARIS — JACKPOT ARMED');
      }
      return band;
    }
    return null;
  }

  // The ball is near the orb: close enough to strike it.
  nearOrb(ball) {
    return Math.hypot(ball.x - POLARIS_ORB.x, ball.y - POLARIS_ORB.y) < POLARIS_ORB.r + ball.r;
  }
}
