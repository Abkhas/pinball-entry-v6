// modes.js -- the aurora ladder state and WHITEOUT multiball. Four bands,
// each with a DISTINCT lit reward (not just a taller bar): EMERALD pays ball
// save time, VIOLET pays a multiplier step, ROSE lights an ICE lock, POLARIS
// arms the jackpot. Three ICE locks open WHITEOUT: two extra balls, jackpot
// live at 5x. The rules that complete each band live in aurora.js; this file
// only holds the state they advance.
import { AURORA_BANDS } from './table.js';

export const LOCKS_NEEDED = 3;
export const WHITEOUT_BALLS = 2;
export const JACKPOT_BASE = 50000;

export class Modes {
  constructor() {
    this.band = 0;
    this.locks = 0;
    this.whiteoutActive = false;
    this.jackpotArmed = false;
    this.jackpotValue = 250000;
    this.bandsDone = [false, false, false, false];
  }

  // The deepest band COMPLETED (the one the score story names): band counts
  // bands done, so the name is the band at index band-1. Band 0 is the
  // starting band, EMERALD.
  bandName() {
    return AURORA_BANDS[Math.max(0, Math.min(this.band, AURORA_BANDS.length) - 1)].name;
  }

  bandReward() {
    return AURORA_BANDS[Math.max(0, Math.min(this.band, AURORA_BANDS.length) - 1)].reward;
  }

  // Advance one band. Returns the band completed, or null at the top.
  completeBand() {
    if (this.band >= AURORA_BANDS.length) return null;
    const band = AURORA_BANDS[this.band];
    this.bandsDone[this.band] = true;
    this.band += 1;
    if (this.band >= AURORA_BANDS.length) this.jackpotArmed = true;
    return band;
  }

  // An ICE lock. The third lock opens WHITEOUT and arms the jackpot at 5x.
  addLock() {
    if (this.locks >= LOCKS_NEEDED) return null;
    this.locks += 1;
    if (this.locks === LOCKS_NEEDED) {
      this.whiteoutActive = true;
      this.jackpotArmed = true;
      return 'whiteout';
    }
    return 'lock';
  }

  // The jackpot: base x the multiplier, capped at the advertised 250,000.
  jackpotAward(multiplier) {
    return Math.min(JACKPOT_BASE * multiplier, this.jackpotValue);
  }

  endWhiteout() {
    this.whiteoutActive = false;
  }
}
