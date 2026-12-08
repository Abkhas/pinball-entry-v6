// bonus.js -- the end-of-ball bonus, audited on screen. One job: turn the
// ball that just ended into a tally whose lines sum exactly to the total the
// game awards. No line is staged: every number comes from the game that just
// played, and the tally panel (hud.drawBonusTally) prints the same lines the
// score takes.
//
//   BASE          5,000                        -- every ball is worth this
//   ICE LOCKS     locks x 2,500                -- locks held when it drained
//   AURORA BANDS  bands done x 2,500          -- bands completed this game
//   BEST COMBO    best chain x 250            -- longest chain this game
//   SUBTOTAL      base                         -- the four lines above, summed
//   x MULTIPLIER  mult                         -- the multiplier at the drain
//   TOTAL         base x mult                  -- what the score takes
//
// Ball 1 of the staged run: 0 locks, 1 band, best chain 6, multiplier x4:
// 5,000 + 0 + 2,500 + 1,500 = 9,000, x4 = 36,000 -- the proof screen's line.
export const BONUS_BASE = 5000;
export const BONUS_PER_LOCK = 2500;
export const BONUS_PER_BAND = 2500;
export const BONUS_PER_COMBO = 250;

export function computeBonus(game) {
  const S = game.scoring;
  const M = game.modes;
  const locks = M.locks;
  const bands = M.bandsDone.filter(Boolean).length;
  const best = S.bestCombo;
  const mult = S.multiplier;
  const lines = [
    { name: 'BASE', math: '5,000', total: BONUS_BASE },
    { name: 'ICE LOCKS', math: `${locks} x 2,500`, total: BONUS_PER_LOCK * locks },
    { name: 'AURORA BANDS', math: `${bands} x 2,500`, total: BONUS_PER_BAND * bands },
    { name: 'BEST COMBO', math: `${best} x 250`, total: BONUS_PER_COMBO * best },
  ];
  const base = lines.reduce((sum, line) => sum + line.total, 0);
  return { lines, base, mult, total: base * mult };
}
