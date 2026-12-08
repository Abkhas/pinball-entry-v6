// physics.js -- the sim. Constants FIRST: they are the proof the table was
// tuned, not scripted. Fixed timestep, substeps, circle-vs-segment walls,
// circle bumpers, and a flipper that pushes the ball as a rotating capsule.
export const GRAVITY = 1500;
export const RESTITUTION = 0.45;
export const BUMPER_RESTITUTION = 1.18;
export const FRICTION = 0.995;
export const MAX_SPEED = 1500;
export const SUBSTEPS = 4;
export const FIXED_DT = 1 / 240;
export const FLIPPER_TORQUE = 26;
export const FLIPPER_HALF_WIDTH = 7;

// A ball: position, velocity, trail history for the motion trail, a drop shadow
// offset, and a ride when it is travelling a guided ramp or orbit path.
export function makeBall(x, y, vx = 0, vy = 0) {
  return {
    x, y, vx, vy, r: 9,
    trail: [],
    ride: null,
    alive: true,
    flash: 0,
  };
}

export function recordTrail(ball) {
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.pop();
}

// Closest point on segment (x1,y1)-(x2,y2) to (px,py); returns {x, y, t}.
export function closestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: x1 + t * dx, y: y1 + t * dy, t };
}

// Resolve a ball against one wall segment. Returns true on contact.
export function collideSegment(ball, seg, restitution = RESTITUTION) {
  const c = closestOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2);
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  let d = Math.hypot(dx, dy);
  if (d >= ball.r) return false;
  if (d < 0.001) { dx = 0; dy = -1; d = 1; }
  const nx = dx / d;
  const ny = dy / d;
  ball.x = c.x + nx * ball.r;
  ball.y = c.y + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    ball.vx *= FRICTION;
    ball.vy *= FRICTION;
  }
  return true;
}

// Resolve a ball against a round bumper. Kicks harder than it came in.
export function collideBumper(ball, b) {
  const dx = ball.x - b.x;
  const dy = ball.y - b.y;
  const d = Math.hypot(dx, dy);
  const min = ball.r + b.r;
  if (d >= min || d < 0.001) return false;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = b.x + nx * min;
  ball.y = b.y + ny * min;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + BUMPER_RESTITUTION) * vn * nx;
    ball.vy -= (1 + BUMPER_RESTITUTION) * vn * ny;
  } else {
    ball.vx += nx * 120;
    ball.vy += ny * 120;
  }
  return true;
}

// Flipper as a rotating capsule: the ball collides with the swept segment and
// inherits the contact point's angular velocity, so a snap THROWS the ball
// instead of teleporting it. flipper: {pivotX, pivotY, len, angle, angularVel}.
export function collideFlipper(ball, flipper) {
  const tipX = flipper.pivotX + Math.cos(flipper.angle) * flipper.len;
  const tipY = flipper.pivotY + Math.sin(flipper.angle) * flipper.len;
  const c = closestOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, tipX, tipY);
  const reach = ball.r + FLIPPER_HALF_WIDTH;
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  let d = Math.hypot(dx, dy);
  if (d >= reach) return false;
  if (d < 0.001) { dx = 0; dy = -1; d = 1; }
  const nx = dx / d;
  const ny = dy / d;
  ball.x = c.x + nx * reach;
  ball.y = c.y + ny * reach;
  // Contact-point velocity of the rotating flipper: v = omega x r.
  const rx = c.x - flipper.pivotX;
  const ry = c.y - flipper.pivotY;
  const pvx = -flipper.angularVel * ry;
  const pvy = flipper.angularVel * rx;
  const rvx = ball.vx - pvx;
  const rvy = ball.vy - pvy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    ball.vx -= 1.55 * vn * nx;
    ball.vy -= 1.55 * vn * ny;
    // Add a share of the flipper's own motion so the snap has weight.
    ball.vx += pvx * 0.45;
    ball.vy += pvy * 0.45;
  }
  return true;
}

// One fixed-timestep physics step for a free (non-riding) ball.
export function stepBall(ball, dt, walls) {
  ball.vy += GRAVITY * dt;
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > MAX_SPEED) {
    ball.vx *= MAX_SPEED / sp;
    ball.vy *= MAX_SPEED / sp;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  for (const w of walls) collideSegment(ball, w);
}

// Advance a ball riding a guided path (ramp or orbit). path is a polyline;
// the ball moves along it at ride.speed and exits with ride.exitVelocity.
export function stepRide(ball, dt) {
  const ride = ball.ride;
  ride.dist += ride.speed * dt;
  let remaining = ride.dist;
  const pts = ride.path;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (remaining <= segLen) {
      const t = segLen === 0 ? 0 : remaining / segLen;
      ball.x = a.x + (b.x - a.x) * t;
      ball.y = a.y + (b.y - a.y) * t;
      ball.vx = (b.x - a.x) / segLen * ride.speed;
      ball.vy = (b.y - a.y) / segLen * ride.speed;
      return false;
    }
    remaining -= segLen;
  }
  const last = pts[pts.length - 1];
  ball.x = last.x;
  ball.y = last.y;
  ball.vx = ride.exitVelocity.x;
  ball.vy = ride.exitVelocity.y;
  ball.ride = null;
  return true;
}
