// dev/physics-check-r5.mjs -- deterministic Node checks for the round-5
// physics: BALL_DRAG decay, the flipper capsule + SNAP_KICK, and the ramp
// capture window + tangent eject. No browser needed: the modules are pure.
import { makeBall, stepBall, BALL_DRAG } from '../game/src/physics.js';
import { Flipper, collideFlipper, SNAP_KICK } from '../game/src/flippers.js';
import { Ramps, CAPTURE_MIN, CAPTURE_MAX, EJECT_BOOST } from '../game/src/ramps.js';
import { RIBBON, GLACIER } from '../game/src/table.js';

let fails = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) fails += 1;
};

// 1. Drag: a free ball at 1,000 px/s loses ~1.1% of its x-speed over 0.25 s
// of substeps (e^(-0.045*0.25)). Short window so gravity never trips the
// MAX_SPEED clamp and scales vx down with it.
{
  const b = makeBall(300, 300, 1000, 0);
  for (let i = 0; i < 60; i++) stepBall(b, 1 / 240, []);
  const ratio = b.vx / 1000;
  check('drag bleeds speed', ratio > 0.985 && ratio < 0.992, `vx ratio=${ratio.toFixed(4)} (expect ~0.989)`);
}

// 2. Flipper capsule: a ball resting on a snapping flipper leaves faster
// than on a resting one, and the snap kick adds on top of the inherited spin.
{
  const mk = (snap) => {
    const f = new Flipper('left');
    f.angle = f.rest;
    f.angularVel = -20; // mid-snap, rad/s
    f.snapFlash = snap;
    // Ball resting ON the flipper: segment midpoint, offset 12 px to the
    // upper side (inside the 16 px capsule reach).
    const midX = f.pivotX + Math.cos(f.rest) * f.len * 0.5;
    const midY = f.pivotY + Math.sin(f.rest) * f.len * 0.5;
    const b = makeBall(midX + 0.497 * 12, midY - 0.868 * 12, 0, 0);
    const hit = collideFlipper(b, f);
    return { hit, speed: Math.hypot(b.vx, b.vy), vy: b.vy };
  };
  const rest = mk(false);
  const snap = mk(true);
  check('capsule hits', rest.hit && snap.hit);
  check('snap throws faster than rest', snap.speed > rest.speed + SNAP_KICK * 0.3,
    `rest=${rest.speed.toFixed(0)} snap=${snap.speed.toFixed(0)}`);
  check('snap throws upward', snap.vy < -100, `vy=${snap.vy.toFixed(0)}`);
}

// 3. Ramp capture window: too slow does not board, too fast deflects
// without boarding, in-window boards with a tangent eject.
{
  const r = new Ramps();
  const slow = makeBall(RIBBON.entry.x, RIBBON.entry.y, 100, 100);
  check('slow ball does not board', r.tryBoard(slow) === null && !slow.ride,
    `speed=${Math.hypot(100, 100).toFixed(0)} < ${CAPTURE_MIN}`);
  const fast = makeBall(RIBBON.entry.x, RIBBON.entry.y, 1200, 900);
  const fvx = fast.vx, fvy = fast.vy;
  check('fast ball deflected, not boarded', r.tryBoard(fast) === null && !fast.ride &&
    (fast.vx !== fvx || fast.vy !== fvy), `speed=${Math.hypot(1200, 900).toFixed(0)} > ${CAPTURE_MAX}`);
  const good = makeBall(RIBBON.entry.x, RIBBON.entry.y, 300, -200);
  const entrySpeed = Math.hypot(300, -200);
  check('in-window ball boards ribbon', r.tryBoard(good) === 'ribbon' && good.ride, `speed=${entrySpeed.toFixed(0)}`);
  const ev = good.ride.exitVelocity;
  const a = RIBBON.path[RIBBON.path.length - 2];
  const b = RIBBON.path[RIBBON.path.length - 1];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const tx = (b.x - a.x) / len, ty = (b.y - a.y) / len;
  const dot = (ev.x * tx + ev.y * ty) / Math.hypot(ev.x, ev.y);
  check('ribbon eject follows exit tangent', dot > 0.99, `dot=${dot.toFixed(4)}`);
  check('ribbon eject speed = entry + boost', Math.abs(Math.hypot(ev.x, ev.y) - (entrySpeed + EJECT_BOOST)) < 1,
    `|v|=${Math.hypot(ev.x, ev.y).toFixed(0)} expect ${(entrySpeed + EJECT_BOOST).toFixed(0)}`);
  const g = makeBall(GLACIER.entry.x, GLACIER.entry.y, 300, 100);
  check('in-window ball boards glacier', r.tryBoard(g) === 'glacier' && g.ride);
  const gev = g.ride.exitVelocity;
  check('glacier eject feeds upward, not the drain', gev.y < 100,
    `exit vy=${gev.y.toFixed(0)} (feeds a flipper, not the trough)`);
}
process.exit(fails ? 1 : 0);
