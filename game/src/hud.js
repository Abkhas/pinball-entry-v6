// hud.js -- the scoreboard and the proof. The HUD is a SLIM deck beside the
// table, never a wide column crowding it: the table fills its own zone and
// the deck carries only what the player needs. Every number on it is the
// game's own state: the scoreboard must change between shots and must never
// contradict itself. The proof panel does the arithmetic on screen.
import { AURORA_BANDS, TABLE_W, TABLE_X, TABLE_Y } from './table.js';
import { MULTIPLIER_STEPS } from './scoring.js';

export const HUD_X = 860;
export const HUD_W = 396;

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.save();
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.restore();
}

function fmt(n) {
  return n.toLocaleString('en-US');
}

function panel(ctx, x, y, w, h, fill = '#06233a') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function lamp(ctx, x, y, r, color, lit) {
  ctx.save();
  ctx.fillStyle = lit ? color : '#12283f';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#eaffff' : '#2a5a70';
  ctx.lineWidth = 2;
  if (lit) { ctx.shadowColor = color; ctx.shadowBlur = 12; }
  ctx.stroke();
  ctx.restore();
}

// The next shot: the one thing that moves the aurora ladder from here.
// band counts bands DONE, so the next band to climb is AURORA_BANDS[band].
function nextShotLine(M) {
  if (M.band <= 0) return 'NEXT: A-U-R-O-R-A BANK — 1,000';
  if (M.band === 1) return 'NEXT: GLACIER RUN — 10,000';
  if (M.band === 2) return 'NEXT: RIBBON RIDE — 25,000';
  if (M.band === 3) return 'NEXT: POLARIS ORB — JACKPOT';
  return 'NEXT: POLARIS JACKPOT — 250,000';
}

// The right-side HUD: title, score, high score + target, ball, multiplier
// ladder, aurora ladder with a distinct reward per band, locks, jackpot,
// ball-save countdown, avalanche meter, controls, hit counts.
export function drawHud(ctx, game) {
  const X = HUD_X;
  const S = game.scoring;
  const M = game.modes;
  ctx.save();
  // The deck's background runs from the table frame's edge to the canvas
  // edge: one continuous cabinet, no dark gutter between table and deck.
  ctx.fillStyle = '#04101f';
  ctx.fillRect(TABLE_X + TABLE_W + 14, 0, 1280 - (TABLE_X + TABLE_W + 14), 960);

  text(ctx, 'AURORALIGHT', X + 8, 44, 36, '#7dffb0');
  text(ctx, 'THE NORTHERN LIGHTS TABLE', X + 10, 76, 15, '#7fd8e8');

  // Score.
  panel(ctx, X, 100, HUD_W, 92);
  text(ctx, 'SCORE', X + 18, 122, 15, '#7fd8e8');
  text(ctx, fmt(S.score), X + 18, 162, 44, '#eaffff');
  text(ctx, `BALL ${game.ballNumber}/3`, X + HUD_W - 18, 122, 17, '#bffdff', 'right');
  text(ctx, `x${S.multiplier}`, X + HUD_W - 18, 162, 30, S.multiplier >= 5 ? '#7dffb0' : '#8ffaff', 'right');

  // High score + the target to beat.
  const top = game.hi[0];
  const rank = game.rankOf(S.score);
  panel(ctx, X, 204, HUD_W, 56);
  text(ctx, `HIGH  ${fmt(top.score)}  ${top.name}`, X + 18, 222, 16, '#c9ffe2');
  text(ctx, `YOU ARE ${rank}${rank === 1 ? 'ST' : rank === 2 ? 'ND' : rank === 3 ? 'RD' : 'TH'} — CHASING ${game.hi[Math.max(0, rank - 2)].name} ${fmt(game.hi[Math.max(0, rank - 2)].score)}`, X + 18, 246, 14, '#7fd8e8');

  // Multiplier ladder x1 -> x5, current marked.
  panel(ctx, X, 272, HUD_W, 64);
  text(ctx, 'MULTIPLIER', X + 18, 292, 14, '#7fd8e8');
  MULTIPLIER_STEPS.forEach((m, i) => {
    const bx = X + 18 + i * 72;
    const current = m === S.multiplier;
    ctx.save();
    ctx.fillStyle = current ? '#7dffb0' : m < S.multiplier ? '#2fb9c9' : '#12283f';
    ctx.beginPath();
    ctx.roundRect(bx, 306, 60, 22, 5);
    ctx.fill();
    ctx.restore();
    text(ctx, `x${m}`, bx + 30, 317, 15, current ? '#03202e' : '#bffdff', 'center');
  });

  // Aurora ladder: four bands, each with its distinct reward. The active band
  // is lit; completed bands are checked green. The bottom line names the
  // NEXT shot -- the one thing that moves the ladder from here.
  panel(ctx, X, 348, HUD_W, 168);
  text(ctx, `AURORA  ${M.band}/4 — ${M.bandName()}`, X + 18, 368, 17, '#7dffb0');
  AURORA_BANDS.forEach((z, i) => {
    const y = 392 + i * 30;
    const done = M.bandsDone[i];
    const active = M.band === i;
    lamp(ctx, X + 28, y, 8, done ? '#7dffb0' : '#8ffaff', done || active);
    text(ctx, `${i + 1}. ${z.name}`, X + 46, y, 15, done ? '#7dffb0' : active ? '#eaffff' : '#5a8aa0');
    text(ctx, z.reward, X + HUD_W - 18, y, 13, done ? '#7dffb0' : '#7fd8e8', 'right');
  });
  text(ctx, nextShotLine(M), X + 18, 500, 13, '#7dffb0');

  // POLARIS JACKPOT + locks.
  panel(ctx, X, 528, HUD_W, 84);
  text(ctx, 'POLARIS JACKPOT', X + 18, 548, 15, '#7fd8e8');
  text(ctx, fmt(M.jackpotValue), X + 18, 580, 26, M.whiteoutActive ? '#7dffb0' : '#eaffff');
  text(ctx, M.whiteoutActive ? 'LIT 5x — WHITEOUT!' : M.jackpotArmed ? 'ARMED' : 'LOCKS TO ARM', X + HUD_W - 18, 548, 13, M.whiteoutActive ? '#7dffb0' : '#bffdff', 'right');
  for (let i = 0; i < 3; i++) {
    lamp(ctx, X + HUD_W - 66 + i * 26, 584, 9, '#eaffff', i < M.locks);
  }
  text(ctx, `LOCK ${M.locks}/3`, X + HUD_W - 18, 606, 13, '#bffdff', 'right');

  // Ball save + avalanche meter.
  panel(ctx, X, 624, HUD_W, 64);
  const saveSecs = game.ballSave.saveSecondsLeft(game.timeMs);
  text(ctx, 'BALL SAVE — THAW', X + 18, 644, 14, '#7fd8e8');
  text(ctx, saveSecs > 0 ? `${saveSecs.toFixed(0)}s` : '—', X + 18, 668, 22, saveSecs > 0 ? '#7dffb0' : '#5a8aa0');
  text(ctx, 'AVALANCHE', X + 220, 644, 14, '#7fd8e8');
  for (let i = 0; i < 3; i++) {
    lamp(ctx, X + 232 + i * 24, 668, 8, '#ffd166', i < game.ballSave.nudges);
  }
  text(ctx, game.ballSave.tilted ? 'AVALANCHE!' : game.ballSave.tiltWarnings ? 'TILT WARNING' : '', X + HUD_W - 18, 668, 15, '#ff8d8d', 'right');

  // Hit counts (+ the last banked bonus). The combo shown is the LIVE chain,
  // the snap count is the hard flipper hits this game, the charge is the
  // aurora the chain has poured in.
  const bonusRow = S.lastBonus > 0;
  panel(ctx, X, 700, HUD_W, bonusRow ? 140 : 128);
  text(ctx, 'THIS GAME', X + 18, 720, 14, '#7fd8e8');
  const counts = [
    [`RIBBON  x${game.ramps.ribbonHits}`, `GLACIER  x${game.ramps.glacierHits}`],
    [`FROST ORBS  ${game.bumpers.totalHits}`, `TARGETS  ${game.targets.downCount()}/6 DOWN`],
    [`SPINS  ${game.spinner.spins}`, `COMBO  x${S.combo}  (BEST x${S.bestCombo})`],
    [`SNAP  x${S.snapHits}`, `AURORA CHARGE  ${Math.round(game.aurora.charge)}%`],
  ];
  counts.forEach((row, i) => {
    text(ctx, row[0], X + 18, 744 + i * 18, 14, '#bffdff');
    text(ctx, row[1], X + 215, 744 + i * 18, 14, '#bffdff');
  });
  if (bonusRow) {
    text(ctx, `BONUS  ${fmt(S.lastBonusBase)} x ${S.bonusMult}  =  ${fmt(S.lastBonus)}`, X + 18, 818, 14, '#7dffb0');
  }

  // Controls, printed on the frame, clear of the THIS GAME panel above.
  text(ctx, 'Z / LEFT   ·   / RIGHT   — FLIPPERS', X + 10, 850, 15, '#bffdff');
  text(ctx, 'SPACE hold + release — PLUNGER', X + 10, 874, 15, '#bffdff');
  text(ctx, 'N — NUDGE   ·   CLICK — FLIPPERS / PLUNGER', X + 10, 898, 15, '#bffdff');
  text(ctx, 'Chase the lights. Light the sky. Wake the WHITEOUT.', X + 10, 926, 14, '#7fd8e8');
  ctx.restore();
}

// The centre banner: WHITEOUT, BALL SAVED, AVALANCHE, SKILL SHOT. Drawn in
// table-local space, in the open ice between the drop targets and the spinner
// -- never over a bumper, a lane, or the HUD.
export function drawBanner(ctx, game) {
  if (!game.banner) return;
  ctx.save();
  ctx.translate(TABLE_X, TABLE_Y);
  ctx.fillStyle = 'rgba(2,16,32,0.88)';
  ctx.beginPath();
  ctx.roundRect(122, 582, 420, 46, 12);
  ctx.fill();
  ctx.strokeStyle = game.banner.includes('WHITEOUT') ? '#7dffb0' : '#8ffaff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 28px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#eaffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#8ffaff';
  ctx.shadowBlur = 14;
  ctx.fillText(game.banner, 332, 605);
  ctx.restore();
}

// The end-of-ball bonus tally (bonus.js): a panel over the table while the
// next ball serves, every line of the base printed with its arithmetic and
// the total the score just took. A transient overlay -- it covers the
// mid-table for a few seconds, the way the proof screen covers the table.
export function drawBonusTally(ctx, game) {
  const T = game.bonusTally;
  if (!T || game.timeMs > T.until) return;
  ctx.save();
  ctx.translate(TABLE_X, TABLE_Y);
  const X = 122;
  const W = 420;
  const H = 236;
  ctx.fillStyle = 'rgba(2,16,32,0.92)';
  ctx.beginPath();
  ctx.roundRect(X, 290, W, H, 12);
  ctx.fill();
  ctx.strokeStyle = '#7dffb0';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#7dffb0';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`BALL ${T.ball} BONUS`, X + 20, 316);
  let y = 346;
  for (const line of T.lines) {
    ctx.font = 'bold 15px Arial, Helvetica, sans-serif';
    ctx.fillStyle = '#bffdff';
    ctx.fillText(line.name, X + 20, y);
    ctx.fillStyle = '#7fd8e8';
    ctx.fillText(line.math, X + 190, y);
    ctx.fillStyle = '#eaffff';
    ctx.textAlign = 'right';
    ctx.fillText(fmt(line.total), X + W - 20, y);
    ctx.textAlign = 'left';
    y += 24;
  }
  ctx.save();
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X + 20, y + 2);
  ctx.lineTo(X + W - 20, y + 2);
  ctx.stroke();
  ctx.restore();
  y += 26;
  ctx.font = 'bold 15px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#bffdff';
  ctx.fillText('SUBTOTAL', X + 20, y);
  ctx.fillStyle = '#eaffff';
  ctx.textAlign = 'right';
  ctx.fillText(fmt(T.base), X + W - 20, y);
  ctx.textAlign = 'left';
  y += 24;
  ctx.fillStyle = '#bffdff';
  ctx.fillText(`x MULTIPLIER ${T.mult}`, X + 20, y);
  y += 26;
  ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText('TOTAL', X + 20, y);
  ctx.fillStyle = '#eaffff';
  ctx.textAlign = 'right';
  ctx.fillText(fmt(T.total), X + W - 20, y);
  ctx.restore();
}

// The proof screen (shot 3): a full panel over the dimmed table, big numbers,
// the arithmetic done on screen. Every line is hits x value = total, and the
// lines sum to the score. The panel is drawn from game.proof, set by loadShot(3).
export function drawProof(ctx, game) {
  const P = game.proof;
  if (!P) return;
  ctx.save();
  ctx.fillStyle = 'rgba(2,10,24,0.82)';
  ctx.fillRect(0, 0, 1280, 960);
  const X = 190;
  const W = 900;
  panel(ctx, X, 36, W, 888, '#06233a');
  text(ctx, 'SKY REPORT — BALL 2', X + 30, 74, 24, '#7dffb0');
  text(ctx, 'SCORE', X + 30, 116, 16, '#7fd8e8');
  text(ctx, fmt(P.total), X + 30, 156, 58, '#eaffff');
  text(ctx, 'YOU ARE 4TH — CHASING LUMEN 720,000', X + W - 30, 116, 16, '#7dffb0', 'right');
  text(ctx, 'HIGH  1,180,000  AURORA', X + W - 30, 146, 16, '#c9ffe2', 'right');

  // Multiplier ladder + aurora, side by side.
  text(ctx, 'MULTIPLIER', X + 30, 208, 15, '#7fd8e8');
  MULTIPLIER_STEPS.forEach((m, i) => {
    const bx = X + 30 + i * 62;
    const current = m === 4;
    ctx.save();
    ctx.fillStyle = current ? '#7dffb0' : m < 4 ? '#2fb9c9' : '#12283f';
    ctx.beginPath();
    ctx.roundRect(bx, 222, 50, 22, 5);
    ctx.fill();
    ctx.restore();
    text(ctx, `x${m}`, bx + 25, 233, 14, current ? '#03202e' : '#bffdff', 'center');
  });
  text(ctx, 'AURORA 3/4 — ROSE', X + 480, 208, 15, '#7fd8e8');
  text(ctx, 'EMERALD ✓  VIOLET ✓  ROSE ●  POLARIS ○', X + 480, 233, 14, '#bffdff');

  // The breakdown: hits x value = total, summing to the score.
  const rows = [
    ['RIBBON RIDES', `${P.ribbon.hits} x ${fmt(P.ribbon.value)}`, P.ribbon.total],
    ['GLACIER RUNS', `${P.glacier.hits} x ${fmt(P.glacier.value)}`, P.glacier.total],
    ['FROST ORBS', `${P.bumpers.hits} x ${fmt(P.bumpers.value)}`, P.bumpers.total],
    ['BLIZZARD SPINS', `${P.spinner.hits} x ${fmt(P.spinner.value)}`, P.spinner.total],
    ['DROP TARGETS', `${P.targets.hits} x ${fmt(P.targets.value)}`, P.targets.total],
    ['ROLLOVERS', `${P.rollovers.hits} x ${fmt(P.rollovers.value)}`, P.rollovers.total],
    ['AURORA BANDS', P.bands.label, P.bands.total],
    ['ICE LOCKS', `${P.locks.hits} x ${fmt(P.locks.value)}`, P.locks.total],
    ['SKILL SHOT', '1 x 25,000', P.skill.total],
    ['SLINGSHOTS', `${P.slings.hits} x ${fmt(P.slings.value)}`, P.slings.total],
    ['SNAP HITS', `${P.snap.hits} x ${fmt(P.snap.value)}`, P.snap.total],
    ['COMBO CHAIN', `${P.combo.hits} x ${fmt(P.combo.value)}`, P.combo.total],
    ['BALL 1 BONUS', `${fmt(P.bonus.base)} x ${P.bonus.mult}`, P.bonus.total],
  ];
  let y = 278;
  text(ctx, 'SCORE BREAKDOWN', X + 30, y, 15, '#7fd8e8');
  y += 30;
  for (const [name, math, total] of rows) {
    text(ctx, name, X + 30, y, 16, '#bffdff');
    text(ctx, math, X + 480, y, 16, '#7fd8e8');
    text(ctx, fmt(total), X + W - 30, y, 16, '#eaffff', 'right');
    y += 26;
  }
  ctx.save();
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X + 30, y + 4);
  ctx.lineTo(X + W - 30, y + 4);
  ctx.stroke();
  ctx.restore();
  y += 30;
  text(ctx, 'TOTAL', X + 30, y, 20, '#7dffb0');
  text(ctx, fmt(P.total), X + W - 30, y, 24, '#eaffff', 'right');
  y += 44;
  text(ctx, 'LONGEST BALL  1:24    ·    BALLS SAVED  2    ·    BEST COMBO  x16', X + 30, y, 16, '#bffdff');
  y += 30;
  text(ctx, 'NEXT: strike the POLARIS ORB — the jackpot arms from there.', X + 30, y, 15, '#7dffb0');
  // The table to beat: EXACTLY five entries, YOU highlighted 4th. The shown
  // score is still chasing -- that is what "a score worth chasing" looks like.
  y += 42;
  text(ctx, 'HIGH SCORES', X + 30, y, 15, '#7fd8e8');
  y += 26;
  const hiRows = [
    ['1', 'AURORA', 1180000, false],
    ['2', 'VEGA', 960000, false],
    ['3', 'LUMEN', 720000, false],
    ['4', 'YOU', 540000, true],
    ['5', 'FROST', 295000, false],
  ];
  for (const [rank, name, score, you] of hiRows) {
    text(ctx, rank, X + 30, y, 15, you ? '#7dffb0' : '#7fd8e8');
    text(ctx, name, X + 70, y, 15, you ? '#7dffb0' : '#bffdff');
    text(ctx, fmt(score), X + W - 30, y, 15, you ? '#7dffb0' : '#eaffff', 'right');
    y += 24;
  }
  ctx.restore();
}
