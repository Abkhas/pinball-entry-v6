// shots.js -- the four staged screenshot states: one game, four frames, frozen.
// One consistent save state, 110,000 -> 320,000 -> 540,000 -> 1,050,000,
// ball 1 -> 2 -> 2 -> 3, multiplier x2 -> x3 -> x4 -> x5, band 1 -> 2 -> 3 -> 4.
// Shot 3 is the proof screen: every line is hits x value = total, and the
// lines sum to exactly 540,000. Verified by hand and by the run-gate script:
// 100,000 + 100,000 + 74,000 + 30,000 + 17,000 + 30,000 + 85,000 + 30,000
// + 25,000 + 2,000 + 3,000 + 8,000 + 36,000 = 540,000.
// The bonus line is the audited tally (bonus.js): ball 1 ended with 0 locks,
// 1 band, best chain 6, multiplier x4 -- 5,000 + 0 + 2,500 + 1,500 = 9,000,
// x4 = 36,000. The snap line is 3 hard flipper hits x 1,000.
import { makeBall } from './physics.js';

// Shot 3's proof accounting.
export const PROOF_SHOT3 = {
  ribbon: { hits: 4, value: 25000, total: 100000 },
  glacier: { hits: 10, value: 10000, total: 100000 },
  bumpers: { hits: 370, value: 200, total: 74000 },
  spinner: { hits: 300, value: 100, total: 30000 },
  targets: { hits: 17, value: 1000, total: 17000 },
  rollovers: { hits: 12, value: 2500, total: 30000 },
  bands: { label: '10,000 + 25,000 + 50,000', total: 85000 },
  locks: { hits: 2, value: 15000, total: 30000 },
  skill: { total: 25000 },
  slings: { hits: 20, value: 100, total: 2000 },
  snap: { hits: 3, value: 1000, total: 3000 },
  combo: { hits: 16, value: 500, total: 8000 },
  bonus: { base: 9000, mult: 4, total: 36000 },
  total: 540000,
};

// Staged flipper angles (radians): up ~ -25 deg, rest ~ +30 deg from horizontal.
export const FLIPPER_UP_LEFT = -0.44;
export const FLIPPER_REST_LEFT = 0.52;
export const FLIPPER_UP_RIGHT = Math.PI + 0.44;
export const FLIPPER_REST_RIGHT = Math.PI - 0.52;

export function loadShot(game, n) {
  game.staged = n;
  game.state = 'staged';
  game.balls = [];
  const S = game.scoring;
  const M = game.modes;
  const T = game.targets;
  const R = game.ramps;
  if (n === 1) {
    S.score = 110000; S.multiplier = 2; S.combo = 6; S.bestCombo = 6;
    game.ballNumber = 1; game.ballsRemaining = 2;
    M.band = 1; M.bandsDone = [true, false, false, false]; M.locks = 0;
    T.drops[0].down = true;
    T.rollovers[0].lit = true;
    R.ribbonHits = 1; R.glacierHits = 0; R.ribbonLit = true;
    game.bumpers.totalHits = 48;
    game.spinner.spins = 26;
    game.aurora.glacierRuns = 0;
    game.aurora.ribbonRides = 1;
    game.aurora.charge = 20;
    const ball = makeBall(312, 800, -180, -420);
    ball.trail = [{ x: 288, y: 872 }, { x: 298, y: 848 }, { x: 306, y: 824 }];
    game.balls = [ball];
    game.flippers.left.angle = FLIPPER_UP_LEFT;
    game.flippers.right.angle = FLIPPER_REST_RIGHT;
    game.bumpers.list[1].flash = 120;
    S.popups = [{ x: 400, y: 445, text: '+200', age: 0.4, label: 'bumper' }];
    // EMERALD's THAW: the save window is 8s + 5s = 13s.
    game.ballSave.saveUntil = game.timeMs + 13000;
    game.longestBallMs = 48000;
  }
  if (n === 2) {
    S.score = 320000; S.multiplier = 3; S.combo = 11; S.bestCombo = 11;
    game.ballNumber = 2; game.ballsRemaining = 1;
    M.band = 2; M.bandsDone = [true, true, false, false]; M.locks = 1;
    T.drops[0].down = true; T.drops[1].down = true; T.drops[2].down = true;
    T.rollovers[0].lit = true; T.rollovers[1].lit = true;
    R.ribbonHits = 2; R.glacierHits = 5; R.ribbonLit = true; R.glacierLit = true;
    game.bumpers.totalHits = 132;
    game.spinner.spins = 140;
    game.aurora.glacierRuns = 5;
    game.aurora.ribbonRides = 2;
    game.aurora.charge = 45;
    // Ball 1 banked its audited bonus before ball 2 served: 0 locks, 1 band,
    // best chain 6, multiplier x4 -- 9,000 x 4 = 36,000 (bonus.js).
    S.bonusBanked = 36000; S.bonusBase = 9000; S.lastBonus = 36000; S.lastBonusBase = 9000; S.bonusMult = 4;
    S.snapHits = 1;
    // Mid-snap: right flipper up, ball just leaving the tip toward the lit
    // GLACIER orbit entry -- the choice the shot is about (orbit vs ribbon).
    const ball = makeBall(352, 795, 200, -420);
    ball.trail = [{ x: 375, y: 860 }, { x: 365, y: 835 }, { x: 358, y: 815 }];
    game.balls = [ball];
    game.flippers.left.angle = FLIPPER_REST_LEFT;
    game.flippers.right.angle = FLIPPER_UP_RIGHT;
    game.flippers.right.pressed = true;
    game.plunger.charge = 0.68;
    S.popups = [{ x: 540, y: 150, text: '+10,000', age: 0.3, label: 'glacier' }];
    game.ballSave.saveUntil = game.timeMs + 7000;
    game.ballSave.nudges = 2;
    game.longestBallMs = 64000;
  }
  if (n === 3) {
    S.score = 540000; S.multiplier = 4; S.combo = 16; S.bestCombo = 16;
    game.ballNumber = 2; game.ballsRemaining = 1;
    M.band = 3; M.bandsDone = [true, true, true, false]; M.locks = 2;
    T.drops[0].down = true; T.drops[1].down = true; T.drops[2].down = true;
    T.drops[3].down = true; T.drops[4].down = true;
    T.bankCompletions = 2;
    T.rolloverCompletions = 4;
    R.ribbonHits = 4; R.glacierHits = 10; R.ribbonLit = true; R.glacierLit = true;
    game.bumpers.totalHits = 370;
    game.spinner.spins = 300;
    game.aurora.glacierRuns = 10;
    game.aurora.ribbonRides = 4;
    game.aurora.charge = 70;
    game.proof = PROOF_SHOT3;
    game.longestBallMs = 84000;
    game.ballSave.saves = 2;
    S.bonusBanked = 36000; S.bonusBase = 9000; S.lastBonus = 36000; S.lastBonusBase = 9000; S.bonusMult = 4;
    S.snapHits = 3;
    const ball = makeBall(272, 830, 0, 0);
    ball.trail = [{ x: 272, y: 830 }];
    game.balls = [ball];
    game.flippers.left.angle = FLIPPER_REST_LEFT;
    game.flippers.right.angle = FLIPPER_REST_RIGHT;
  }
  if (n === 4) {
    S.score = 1050000; S.multiplier = 5; S.combo = 19; S.bestCombo = 19;
    game.ballNumber = 3; game.ballsRemaining = 0;
    M.band = 4; M.bandsDone = [true, true, true, true]; M.locks = 3;
    M.whiteoutActive = true; M.jackpotArmed = true;
    for (const d of T.drops) d.down = false;
    T.bankCompletions = 3;
    T.rollovers.forEach((r) => { r.lit = true; });
    T.rolloverCompletions = 5;
    R.ribbonHits = 11; R.glacierHits = 14; R.ribbonLit = true; R.glacierLit = true;
    game.bumpers.totalHits = 402;
    game.spinner.spins = 340;
    game.aurora.glacierRuns = 14;
    game.aurora.ribbonRides = 11;
    game.aurora.charge = 90;
    // Ball 2 banked its audited bonus before ball 3 served: 2 locks, 3 bands,
    // best chain 16, multiplier x4 -- 21,500 x 4 = 86,000 (bonus.js). Banked
    // across both balls: 36,000 + 86,000 = 122,000.
    S.bonusBanked = 122000; S.bonusBase = 21500; S.lastBonus = 86000; S.lastBonusBase = 21500; S.bonusMult = 4;
    S.snapHits = 5;
    const ballA = makeBall(300, 420, 240, -380);
    ballA.trail = [{ x: 240, y: 540 }, { x: 268, y: 480 }, { x: 286, y: 448 }];
    const ballB = makeBall(330, 878, 60, 120);
    ballB.trail = [{ x: 318, y: 830 }, { x: 324, y: 856 }, { x: 328, y: 868 }];
    game.balls = [ballA, ballB];
    game.flippers.left.angle = FLIPPER_REST_LEFT;
    game.flippers.right.angle = FLIPPER_UP_RIGHT;
    game.ballSave.saveUntil = game.timeMs + 9000;
    game.ballSave.nudges = 1;
    game.longestBallMs = 96000;
    game.banner = 'WHITEOUT — MULTIBALL';
    game.bannerUntil = game.timeMs + 60000;
  }
}
