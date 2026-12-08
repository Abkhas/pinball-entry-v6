// ballSave.js -- keep-alive by skill. A ball save is a grace window after a
// launch and after a saved drain: a ball that drains inside it is re-served,
// not lost. The EMERALD band's THAW extends the window by 5 seconds. Nudge is
// a managed resource: three quick nudges tilt the table (an AVALANCHE), the
// flippers go dead, and the ball is lost. Both are VISIBLE: a countdown lamp
// and an avalanche meter on the HUD, in every shot that needs them.
export const BALL_SAVE_MS = 8000;
export const THAW_EXTRA_MS = 5000;
export const TILT_WARNING_LIMIT = 3;
export const NUDGE_COOLDOWN_MS = 700;

export class BallSave {
  constructor() {
    this.saveUntil = 0;
    this.saves = 0;
    this.nudges = 0;
    this.tilted = false;
    this.tiltWarnings = 0;
    this.lastNudgeAt = 0;
  }

  armSave(nowMs, extraMs = 0) {
    this.saveUntil = nowMs + BALL_SAVE_MS + extraMs;
  }

  // THAW: the EMERALD band stretches the current save window by 5 seconds.
  extendSave(extraMs = THAW_EXTRA_MS) {
    this.saveUntil += extraMs;
  }

  saveActive(nowMs) {
    return nowMs < this.saveUntil;
  }

  saveSecondsLeft(nowMs) {
    return Math.max(0, (this.saveUntil - nowMs) / 1000);
  }

  // A drain inside the window is a save, not a loss.
  trySave(nowMs) {
    if (this.saveActive(nowMs)) {
      this.saves += 1;
      return true;
    }
    return false;
  }

  // Nudge the table: returns 'ok', 'warning', or 'tilt'.
  nudge(nowMs) {
    if (this.tilted) return 'tilt';
    if (nowMs - this.lastNudgeAt < NUDGE_COOLDOWN_MS) return 'ok';
    this.lastNudgeAt = nowMs;
    this.nudges += 1;
    if (this.nudges >= TILT_WARNING_LIMIT) {
      this.tiltWarnings += 1;
      if (this.tiltWarnings >= 1 && this.nudges >= TILT_WARNING_LIMIT * 2) {
        this.tilted = true;
        return 'tilt';
      }
      return 'warning';
    }
    return 'ok';
  }

  clearTilt() {
    this.tilted = false;
    this.nudges = 0;
  }
}
