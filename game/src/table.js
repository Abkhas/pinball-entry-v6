// table.js -- the AURORALIGHT table: a frozen lake under the northern lights.
// 664 x 936 local units, the polar night at the top darkening to deep ice at
// the flippers. All positions are playfield-local; the renderer offsets them
// onto the 1280 x 960 canvas. Nothing here is copied from any other table.
export const TABLE_W = 664;
export const TABLE_H = 936;
// The table sits centred in its own zone (0..848), the slim HUD deck
// (860..1256) beside it -- the table fills its frame instead of being
// crowded to one side by a wide scoreboard column.
export const TABLE_X = 92;
export const TABLE_Y = 12;
export const BALL_RADIUS = 9;
export const DRAIN_Y = 920;

// The four aurora bands, bottom to top of the climb: each names the shot that
// earns it and the concrete reward it pays. The ladder only counts as depth
// if the bands pay differently -- so each band names its reward.
export const AURORA_BANDS = [
  { name: 'EMERALD', reward: 'THAW BALL SAVE +5s', rewardPoints: 10000, need: 'AURORA BANK' },
  { name: 'VIOLET', reward: 'MULTIPLIER +1', rewardPoints: 25000, need: '3 GLACIER RUNS' },
  { name: 'ROSE', reward: 'ICE LOCK LIT', rewardPoints: 50000, need: '2 RIBBON RIDES' },
  { name: 'POLARIS', reward: 'JACKPOT ARMED', rewardPoints: 100000, need: 'HIT THE ORB' },
];

// Walls as line segments {x1,y1,x2,y2}. The top is an arch, the sides are straight,
// the plunger lane is a walled channel on the right. Restitution is applied by physics.
export const WALLS = [
  // left wall, top to bottom
  { x1: 8, y1: 150, x2: 8, y2: 700 },
  // left arch over the top
  { x1: 8, y1: 150, x2: 60, y2: 70 },
  { x1: 60, y1: 70, x2: 160, y2: 26 },
  { x1: 160, y1: 26, x2: 320, y2: 10 },
  { x1: 320, y1: 10, x2: 470, y2: 22 },
  { x1: 470, y1: 22, x2: 560, y2: 55 },
  // plunger lane divider, top to bottom (lane is x 604..652). It ends at
  // y=150: above that the lane opens left into the arch, so a launched ball
  // can leave the lane. A divider running to the top would trap every launch.
  { x1: 600, y1: 150, x2: 600, y2: 850 },
  // right wall of the lane
  { x1: 656, y1: 40, x2: 656, y2: 880 },
  // top of the lane, one-way gate arc into the arch (ends short of the exit
  // path so a launched ball clearing the divider never clips its corner)
  { x1: 560, y1: 55, x2: 578, y2: 42 },
  // orbit return: a ledge jutting from the left wall that kicks a ball
  // coming down the wall rightward toward the bumpers. Without it the ball
  // hugs the wall straight into the left outlane and drains on every orbit.
  { x1: 8, y1: 430, x2: 120, y2: 480 },
  // slingshot backs
  { x1: 60, y1: 740, x2: 170, y2: 800 },
  { x1: 604, y1: 740, x2: 494, y2: 800 },
  // outlane guides
  { x1: 64, y1: 700, x2: 64, y2: 830 },
  { x1: 540, y1: 700, x2: 540, y2: 830 },
  // inlane guides feeding the flippers
  { x1: 64, y1: 830, x2: 150, y2: 872 },
  { x1: 540, y1: 830, x2: 454, y2: 872 },
];

// RIBBON ramp: the aurora curtain itself, coiling across the whole top dome
// like a real curtain of light. Entry low on the left, three coils across the
// dome, exit at the centre dropping onto the frost orbs. Points are the rail
// centreline; the renderer draws the wide glowing curtain from the same path.
// The last segment dives down-left on purpose: the eject leaves along the
// rail's own exit tangent (ramps.js), so the ball drops onto the orbs.
export const RIBBON = {
  name: 'RIBBON',
  jackpot: 250000,
  rampPoints: 25000,
  entry: { x: 90, y: 290, r: 30 },
  path: [
    { x: 90, y: 290 }, { x: 120, y: 200 }, { x: 200, y: 130 }, { x: 330, y: 105 },
    { x: 460, y: 120 }, { x: 540, y: 180 }, { x: 520, y: 260 }, { x: 450, y: 300 },
    { x: 380, y: 280 }, { x: 350, y: 230 }, { x: 320, y: 270 },
  ],
  exit: { x: 320, y: 270 },
};

// GLACIER RUN: the outer orbit hugging the walls. Entry top-right, rides
// counter-clockwise around the table, exits feeding the flippers. The last
// segment runs level into the left flipper's sky: the eject leaves along the
// rail's own exit tangent (ramps.js), up and over the flipper, never down
// the drain.
export const GLACIER = {
  name: 'GLACIER',
  orbitPoints: 10000,
  entry: { x: 560, y: 120, r: 30 },
  path: [
    { x: 560, y: 120 }, { x: 520, y: 55 }, { x: 320, y: 28 }, { x: 110, y: 60 },
    { x: 60, y: 160 }, { x: 48, y: 400 }, { x: 75, y: 650 }, { x: 120, y: 790 },
    { x: 230, y: 780 },
  ],
  exit: { x: 230, y: 780 },
};

// Frost-orb pop bumpers: three, in a triangle mid-table, below the ribbon.
export const BUMPERS = [
  { x: 200, y: 470, r: 26 },
  { x: 332, y: 430, r: 26 },
  { x: 464, y: 470, r: 26 },
];

// Drop-target bank spelling A-U-R-O-R-A, one row, mid-table.
export const DROP_TARGETS = ['A', 'U', 'R', 'O', 'R', 'A'];
export const DROP_ROW_Y = 545;
export const DROP_X = [120, 192, 264, 336, 408, 480];
export const DROP_W = 52;
// Tall enough to carry the letter AND its value: every floe shows what it
// pays, standing or down.
export const DROP_H = 36;

// Top rollover lanes spelling S-K-Y. Completing all three lights a multiplier step.
export const ROLLOVERS = [
  { letter: 'S', x: 140, y: 66 },
  { letter: 'K', x: 240, y: 58 },
  { letter: 'Y', x: 330, y: 66 },
];

// Blizzard spinner: a rotating bar mid-lower table.
export const SPINNER = { x: 332, y: 665, len: 96 };

// Slingshots above the flippers: triangles that kick the ball away.
export const SLINGSHOTS = [
  { x1: 70, y1: 740, x2: 170, y2: 792, x3: 70, y3: 812, side: 'left' },
  { x1: 594, y1: 740, x2: 494, y2: 792, x3: 594, y3: 812, side: 'right' },
];

// Flippers: pivots, length, rest and up angles (radians, 0 = pointing right,
// positive = clockwise, y grows down). Left rest points down toward the drain.
export const FLIPPERS = {
  left: { pivotX: 238, pivotY: 848, len: 74, rest: 0.52, up: -0.44 },
  right: { pivotX: 426, pivotY: 848, len: 74, rest: Math.PI - 0.52, up: Math.PI + 0.44 },
};

// Outlanes: left x 8..64, right x 540..600, both y 700..830. A ball there drains.
export const OUTLANES = [
  { x1: 8, x2: 64, y1: 700, y2: 830, side: 'left' },
  { x1: 540, x2: 600, y1: 700, y2: 830, side: 'right' },
];

// Plunger lane: x 604..652, ball served at the bottom, skill band near the top.
export const PLUNGER = { x: 628, serveY: 895, topY: 60, skillLow: 0.55, skillHigh: 0.75 };

// The POLARIS ORB sits at the crown of the dome, the brightest thing on the
// table. Hit it once the first three bands are done to arm the jackpot.
export const POLARIS_ORB = { x: 500, y: 58, r: 30 };

export function inOutlane(x, y) {
  for (const o of OUTLANES) {
    if (x >= o.x1 && x <= o.x2 && y >= o.y1 && y <= o.y2) return o.side;
  }
  return null;
}

export function inDrain(x, y) {
  return y >= DRAIN_Y && x > 300 && x < 364;
}
