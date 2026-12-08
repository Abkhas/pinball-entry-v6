// game.js -- the game itself: state, flow, and the end. Three balls, a bonus
// countdown at each ball's end, game over into a high-score table with a target
// to beat. onDrain, ballsRemaining, endGame and highscore all live here, where
// the C1 outline expects them. The four staged screenshot states live in
// shots.js: one consistent save state, 110,000 -> 320,000 -> 540,000 ->
// 1,050,000, ball 1 -> 2 -> 2 -> 3, multiplier x2 -> x3 -> x4 -> x5,
// band 1 -> 2 -> 3 -> 4.
import { WALLS, PLUNGER, inDrain, inOutlane } from './table.js';
import { makeBall, stepBall, stepRide, recordTrail, SUBSTEPS, FIXED_DT, SLING_RESTITUTION } from './physics.js';
import { makeFlippers, collideFlipper, SNAP_POINTS, SNAP_MIN_SPEED } from './flippers.js';
import { computeBonus } from './bonus.js';
import { Bumpers } from './bumpers.js';
import { Ramps } from './ramps.js';
import { Targets } from './targets.js';
import { Spinner } from './spinner.js';
import { Scoring, SLINGSHOT_POINTS } from './scoring.js';
import { Modes } from './modes.js';
import { Aurora } from './aurora.js';
import { BallSave } from './ballSave.js';
import { Plunger, LANE_GRAVITY } from './plunger.js';
import { loadShot } from './shots.js';

export const SAVE_KEY = 'auroralight.save.v1';
export const HI_KEY = 'auroralight.hi';
export const BALLS_PER_GAME = 3;

// The high-score table: EXACTLY five entries spanning 88,000 to 1,180,000
// (a 13x range). The staged run's 540,000 sits 4th, chasing LUMEN at 720,000.
export const DEFAULT_HI = [
  { name: 'AURORA', score: 1180000 },
  { name: 'VEGA', score: 960000 },
  { name: 'LUMEN', score: 720000 },
  { name: 'FROST', score: 295000 },
  { name: 'SKY', score: 88000 },
];

export class Game {
  constructor() {
    this.scoring = new Scoring();
    this.modes = new Modes();
    this.aurora = new Aurora();
    this.flippers = makeFlippers();
    this.bumpers = new Bumpers();
    this.ramps = new Ramps();
    this.targets = new Targets();
    this.spinner = new Spinner();
    this.ballSave = new BallSave();
    this.plunger = new Plunger();
    this.balls = [];
    this.ballNumber = 1;
    this.ballsRemaining = BALLS_PER_GAME - 1;
    this.state = 'attract';
    this.timeMs = 0;
    this.longestBallMs = 0;
    this.ballStartMs = 0;
    this.bonusTally = null;
    this.banner = null;
    this.bannerUntil = 0;
    this.staged = 0;
    this.proof = null;
    this.hi = this.loadScores();
    this.nudgeDx = 0;
    this.nudgeDy = 0;
    this._lastCombo = 0;
    this._lastComboMilestone = 0;
  }

  loadScores() {
    try {
      const raw = localStorage.getItem(HI_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* offline or fresh: defaults stand */ }
    return DEFAULT_HI.map((h) => ({ ...h }));
  }

  saveScores() {
    try { localStorage.setItem(HI_KEY, JSON.stringify(this.hi)); } catch { /* ignore */ }
  }

  rankOf(score) {
    let rank = 1;
    for (const h of this.hi) if (score < h.score) rank += 1;
    return rank;
  }

  newGame() {
    this.scoring = new Scoring();
    this.modes = new Modes();
    this.aurora = new Aurora();
    this.bumpers = new Bumpers();
    this.ramps = new Ramps();
    this.targets = new Targets();
    this.spinner = new Spinner();
    this.ballSave = new BallSave();
    this.balls = [];
    this.ballNumber = 1;
    this.ballsRemaining = BALLS_PER_GAME - 1;
    this.state = 'serve';
    this.longestBallMs = 0;
    this.staged = 0;
    this.proof = null;
    this.bonusTally = null;
    this._lastCombo = 0;
    this._lastComboMilestone = 0;
    this.serveBall();
  }

  serveBall() {
    const ball = makeBall(PLUNGER.x, PLUNGER.serveY);
    ball.inLane = true;
    this.balls = [ball];
    this.ballStartMs = this.timeMs;
    this.ballSave.armSave(this.timeMs);
    this.state = 'serve';
  }

  // WHITEOUT multiball: two extra balls join the one in play.
  startWhiteout() {
    if (this.state !== 'play') return;
    const extra = [
      makeBall(300, 500, -160, -320),
      makeBall(364, 520, 160, -300),
    ];
    this.balls.push(...extra);
  }

  launch() {
    const res = this.plunger.release();
    if (!res) return;
    const ball = this.balls[0];
    if (!ball) return;
    ball.vy = -res.speed;
    ball.inLane = true;
    this.state = 'play';
    if (res.skill) {
      this.scoring.addExact(25000, ball.x, ball.y, 'skill');
      this.showBanner('SKILL SHOT 25,000');
    }
  }

  showBanner(text, ms = 2200) {
    this.banner = text;
    this.bannerUntil = this.timeMs + ms;
  }

  // A ball that reaches the drain. Ball save re-serves it; otherwise the ball
  // is lost, the bonus counts down, and the next ball serves -- or the game ends.
  onDrain(ball) {
    ball.alive = false;
    this.balls = this.balls.filter((b) => b.alive);
    if (this.balls.length > 0) return 'kept';
    if (this.ballSave.trySave(this.timeMs)) {
      this.showBanner('BALL SAVED');
      this.serveBall();
      return 'save';
    }
    const ballTime = this.timeMs - this.ballStartMs;
    if (ballTime > this.longestBallMs) this.longestBallMs = ballTime;
    // The open chain banks before the bonus is tallied: the banked chain is
    // part of this ball's score, and the bonus counts the best chain it built.
    this.scoring.bankChain(332, 620);
    // The end-of-ball bonus, audited: bonus.js turns this ball into a tally
    // whose lines sum exactly to the total the score takes. The tally panel
    // shows for a few seconds while the next ball serves.
    const tally = computeBonus(this);
    this.bonusTally = { ...tally, ball: this.ballNumber, until: this.timeMs + 3200 };
    this.scoring.bonusBase = tally.base;
    this.scoring.bonusMult = tally.mult;
    this.scoring.lastBonus = tally.total;
    this.scoring.lastBonusBase = tally.base;
    this.scoring.bonusBanked += tally.total;
    this.scoring.addExact(tally.total, 332, 500, 'bonus');
    this.scoring.resetMultiplier();
    this.ballSave.clearTilt();
    this.modes.endWhiteout();
    if (this.ballsRemaining > 0) {
      this.ballsRemaining -= 1;
      this.ballNumber += 1;
      this.serveBall();
      return 'lost';
    }
    this.endGame();
    return 'gameover';
  }

  // A flipper just threw the ball: fresh snap in flight, the ball leaving
  // fast and upward off it. One snap pays once -- the flag is consumed here.
  checkSnap(ball, flipper) {
    if (!flipper.snapFlash) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < SNAP_MIN_SPEED || ball.vy >= -100) return;
    flipper.snapFlash = false;
    this.scoring.snapHits += 1;
    this.scoring.addExact(SNAP_POINTS, ball.x, ball.y, 'snap');
  }

  // The combo chain feeds the rest of the game, once per frame: every
  // chained hit pours aurora charge, every fifth chained hit steps the
  // multiplier, and a full charge surges the multiplier once and resets.
  feedChain() {
    const c = this.scoring.combo;
    if (c < this._lastCombo) {
      this._lastComboMilestone = Math.floor(c / 5);
    } else if (c > this._lastCombo) {
      this.aurora.charge = Math.min(100, this.aurora.charge + 3 * (c - this._lastCombo));
      const m = Math.floor(c / 5);
      if (m > this._lastComboMilestone) {
        this._lastComboMilestone = m;
        this.scoring.stepMultiplierUp();
        this.showBanner(`COMBO x${c} — MULTIPLIER +1`);
      }
    }
    this._lastCombo = c;
    if (this.aurora.charge >= 100) {
      this.aurora.charge = 0;
      this.scoring.stepMultiplierUp();
      this.showBanner('AURORA SURGE — MULTIPLIER +1');
    }
  }

  endGame() {
    this.state = 'gameover';
    this.showBanner('GAME OVER', 60000);
  }

  submitScore(name) {
    this.hi.push({ name: (name || 'YOU').toUpperCase().slice(0, 8), score: this.scoring.score });
    this.hi.sort((a, b) => b.score - a.score);
    this.hi = this.hi.slice(0, 5);
    this.saveScores();
  }

  nudge(dx, dy) {
    const res = this.ballSave.nudge(this.timeMs);
    if (res === 'tilt') {
      this.showBanner('AVALANCHE!');
      for (const b of this.balls) { b.vx *= 0.4; b.vy *= 0.4; }
      return;
    }
    if (res === 'warning') this.showBanner('TILT WARNING');
    for (const b of this.balls) {
      b.vx += dx * 90;
      b.vy += dy * 40;
    }
  }

  update(dt) {
    this.timeMs += dt * 1000;
    this.scoring.tick(dt);
    this.bumpers.tick(dt);
    if (this.staged) return;
    if (this.state === 'serve') this.plunger.update(dt);
    this.flippers.left.update(dt);
    this.flippers.right.update(dt);
    const live = this.balls.filter((b) => b.alive);
    for (const ball of live) {
      if (ball.inLane) {
        ball.vy += LANE_GRAVITY * dt;
        ball.y += ball.vy * dt;
        if (ball.y < 200 && ball.vy < 0) {
          // Snap left at the bend: a gradual steer drifts the ball onto the
          // gate-arc corner and bounces it back down the lane. The snap clears
          // the divider top (y=150) with room to spare.
          if (ball.vx > -300) ball.vx = -350;
          ball.vx += (-380 - ball.vx) * Math.min(1, dt * 8);
          ball.x += ball.vx * dt;
        } else {
          ball.x = PLUNGER.x;
        }
        if (ball.y >= PLUNGER.serveY) { ball.y = PLUNGER.serveY; ball.vy = 0; ball.vx = 0; }
        if (ball.y < 100) ball.inLane = false;
        continue;
      }
      if (ball.ride) {
        const done = stepRide(ball, dt);
        if (done) {
          const kind = ball.rideKind || 'ribbon';
          const res = this.ramps.onRideComplete(kind);
          this.scoring.addScore(res.points, ball.x, ball.y, kind);
          if (kind === 'glacier') this.aurora.onGlacierRun(this);
          if (kind === 'ribbon') this.aurora.onRibbonRide(this);
        }
        recordTrail(ball);
        continue;
      }
      // Fixed-timestep substeps: a fast ball moves ~6 px per substep, never
      // far enough to tunnel through a flipper or a wall.
      for (let s = 0; s < SUBSTEPS; s++) {
        stepBall(ball, FIXED_DT, WALLS);
        if (collideFlipper(ball, this.flippers.left)) this.checkSnap(ball, this.flippers.left);
        if (collideFlipper(ball, this.flippers.right)) this.checkSnap(ball, this.flippers.right);
      }
      recordTrail(ball);
      this.bumpers.update([ball], (pts, x, y) => this.scoring.addScore(pts, x, y, 'bumper'));
      const boarded = this.ramps.tryBoard(ball);
      if (boarded) ball.rideKind = boarded;
      const drop = this.targets.hitDrops(ball);
      if (drop) {
        this.scoring.addScore(drop.points, ball.x, ball.y, 'target');
        if (drop.bankComplete) this.aurora.onBankComplete(this);
      }
      const roll = this.targets.hitRollovers(ball);
      if (roll) {
        this.scoring.addScore(roll.points, ball.x, ball.y, 'rollover');
        if (roll.setComplete) this.scoring.stepMultiplierUp();
      }
      if (this.aurora.nearOrb(ball)) this.aurora.onOrbHit(this, ball);
      this.checkSlingshots(ball);
      // A ball that falls back down the shooter lane lands on the plunger,
      // it does not drain: re-serve it. (A weak launch, or an orbit that
      // came back down the lane, ends here -- on the plunger, not the drain.)
      if (!ball.inLane && ball.x > 604 && ball.x < 652 && ball.y >= PLUNGER.serveY) {
        ball.inLane = true;
        ball.x = PLUNGER.x;
        ball.y = PLUNGER.serveY;
        ball.vx = 0;
        ball.vy = 0;
        if (this.state === 'play') this.state = 'serve';
        continue;
      }
      if (inDrain(ball.x, ball.y) || inOutlane(ball.x, ball.y) || ball.y >= 930) {
        this.onDrain(ball);
      }
    }
    // The blizzard spins once per frame for all balls, not once per ball.
    const spin = this.spinner.update(live, dt);
    if (spin) {
      const b = live[0];
      if (b) this.scoring.addScore(spin, b.x, b.y, 'spinner');
    }
    // The combo chain feeds the aurora charge and the multiplier, once the
    // frame's hits have all landed.
    this.feedChain();
    if (this.banner && this.timeMs > this.bannerUntil) this.banner = null;
  }

  // A slingshot fires when the ball touches its inner edge (a segment, not a
  // point -- a point check fires for balls in the plunger lane next door).
  // The kick is a reflection off the face with SLING_RESTITUTION (lively,
  // above 1) plus the sling's fixed shove. A short cooldown stops one touch
  // paying every frame the ball overlaps.
  checkSlingshots(ball) {
    if (!this.slingCooldown) this.slingCooldown = { left: 0, right: 0 };
    const SLINGS = [
      { x1: 70, y1: 740, x2: 170, y2: 792, kickX: 260, kickY: -260, side: 'left' },
      { x1: 594, y1: 740, x2: 494, y2: 792, kickX: -260, kickY: -260, side: 'right' },
    ];
    for (const s of SLINGS) {
      if (this.slingCooldown[s.side] > this.timeMs) continue;
      const dx = s.x2 - s.x1;
      const dy = s.y2 - s.y1;
      const len2 = dx * dx + dy * dy;
      let t = len2 === 0 ? 0 : ((ball.x - s.x1) * dx + (ball.y - s.y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = s.x1 + t * dx;
      const cy = s.y1 + t * dy;
      if (Math.hypot(ball.x - cx, ball.y - cy) < ball.r + 6) {
        // Reflect the incoming velocity off the sling face with restitution,
        // then add the sling's own shove: the kick answers the ball's speed.
        // The face normal points up into the playfield, where the ball comes
        // from -- the two slings are mirrors, so take the normal that faces up.
        const segLen = Math.hypot(dx, dy) || 1;
        let nx = dy / segLen;
        let ny = -dx / segLen;
        if (ny > 0) { nx = -nx; ny = -ny; }
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          ball.vx -= (1 + SLING_RESTITUTION) * vn * nx;
          ball.vy -= (1 + SLING_RESTITUTION) * vn * ny;
        }
        ball.vx += s.kickX;
        ball.vy += s.kickY;
        this.slingCooldown[s.side] = this.timeMs + 180;
        this.scoring.addScore(SLINGSHOT_POINTS, ball.x, ball.y, 'sling');
      }
    }
  }

  // ---- staged screenshot states: one game, four frames, frozen ----
  loadShot(n) {
    loadShot(this, n);
  }
}
