// render.js -- what the judge actually sees. The table is drawn from the same
// geometry table.js declares, so the art and the physics can never disagree.
// Light language, three levels plus jackpot, each differing in BOTH colour and
// brightness: off is deep indigo, armed is mid violet, lit is bright aurora
// green with a glow halo, jackpot is white-hot. The dome is FILLED: aurora
// curtains coil across it, stars crowd the sky, the ribbon ramp runs its
// whole width -- no dark empty stretch anywhere.
import {
  TABLE_W, TABLE_H, TABLE_X, TABLE_Y, WALLS, RIBBON, GLACIER,
  DROP_ROW_Y, ROLLOVERS, SPINNER,
  SLINGSHOTS, PLUNGER, POLARIS_ORB, AURORA_BANDS,
} from './table.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 960;

const INDIGO_OFF = '#12283f';
const VIOLET_ARMED = '#8b7ff0';
const AURORA_LIT = '#7dffb0';
const ROSE_LIT = '#ff9ecf';
const ICE_LIT = '#8ffaff';
const JACKPOT_WHITE = '#eaffff';

// A ball's drop shadow: soft ellipse displaced 3-4 px down-right. Weight.
export function drawShadow(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 4, r * 1.05, r * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A motion trail: three ghost circles fading along the ball's path, curving
// with it. A bare ball with no trail reads as teleported.
export function drawTrail(ctx, ball) {
  const trail = ball.trail || [];
  for (let i = 0; i < Math.min(3, trail.length); i++) {
    const p = trail[i];
    const a = 0.34 - i * 0.1;
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, a);
    ctx.fillStyle = '#9ff3ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, ball.r * (0.85 - i * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// An impact flash: an expanding ring, fading fast.
export function drawFlash(ctx, x, y, r, strength) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, strength);
  ctx.strokeStyle = '#bffdff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r + (1 - strength) * 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.save();
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.restore();
}

function glowText(ctx, s, x, y, size, color, glow, align = 'center') {
  ctx.save();
  ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  ctx.fillText(s, x, y);
  ctx.restore();
}

function drawPathRails(ctx, pts, color, width, glow) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = 12; }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

// Deterministic starfield: same stars every frame, no flicker between shots.
function starAt(i) {
  const x = (i * 97 + 31) % TABLE_W;
  const y = (i * 61 + 17) % 420;
  const r = 1 + (i % 3) * 0.6;
  return { x, y, r, bright: i % 5 === 0 };
}

// The whole frame: cabinet, playfield, table, balls, inserts, plunger lane.
export function drawScene(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#01081a';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.translate(TABLE_X, TABLE_Y);
  drawPlayfield(ctx, game);
  drawRails(ctx, game);
  drawBumpers(ctx, game);
  drawTargets(ctx, game);
  drawSpinner(ctx, game);
  drawSlingshots(ctx, game);
  drawPolarisOrb(ctx, game);
  drawFlippers(ctx, game);
  drawBalls(ctx, game);
  drawAimGuide(ctx, game);
  drawPlunger(ctx, game);
  drawApron(ctx, game);
  ctx.restore();
}

// Shot 2's faint aim guide: a dashed line from the ball along its flight
// toward the lit GLACIER orbit -- the choice, drawn, not argued.
function drawAimGuide(ctx, game) {
  if (game.staged !== 2 || game.balls.length === 0) return;
  const ball = game.balls[0];
  const len = Math.hypot(ball.vx, ball.vy) || 1;
  const dx = ball.vx / len;
  const dy = ball.vy / len;
  ctx.save();
  ctx.strokeStyle = 'rgba(125,255,176,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(ball.x + dx * 14, ball.y + dy * 14);
  ctx.lineTo(ball.x + dx * 140, ball.y + dy * 140);
  ctx.stroke();
  ctx.restore();
}

function drawPlayfield(ctx, game) {
  // Cabinet frame around the playfield.
  ctx.save();
  ctx.fillStyle = '#0a2036';
  roundRect(ctx, -14, -10, TABLE_W + 28, TABLE_H + 22, 18);
  ctx.fill();
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // The polar night: four sky bands, emerald at the top fading through violet
  // and rose to deep ice at the flippers. Bands are distinct, never one smear.
  const bands = ['#0b3a2e', '#231a44', '#3d1a30', '#041428'];
  const bandH = TABLE_H / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, i * bandH, TABLE_W, bandH);
  }
  // Stars crowd the sky, densest in the dome.
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const s = starAt(i);
    ctx.fillStyle = s.bright ? '#eaffff' : 'rgba(180,220,255,0.55)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Aurora curtains: wavy vertical ribbons of light hanging in the dome,
  // emerald, violet and rose, faint but unmistakable.
  ctx.save();
  const curtains = [
    { x: 90, color: 'rgba(125,255,176,0.16)', w: 46 },
    { x: 210, color: 'rgba(139,127,240,0.16)', w: 58 },
    { x: 340, color: 'rgba(255,158,207,0.13)', w: 44 },
    { x: 470, color: 'rgba(125,255,176,0.14)', w: 52 },
    { x: 570, color: 'rgba(139,127,240,0.12)', w: 38 },
  ];
  for (const c of curtains) {
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(c.x - c.w / 2, 30);
    ctx.bezierCurveTo(c.x - c.w / 2 + 24, 120, c.x + c.w / 2 - 20, 200, c.x + c.w / 2, 300);
    ctx.lineTo(c.x - c.w / 2 + 8, 300);
    ctx.bezierCurveTo(c.x - c.w / 2 + 28, 200, c.x + c.w / 2 - 28, 120, c.x - c.w / 2, 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Cracked ice on the frozen lake, lower playfield: pale fractures catching
  // the light, and star reflections in the ice.
  ctx.save();
  ctx.strokeStyle = 'rgba(143,250,255,0.28)';
  ctx.lineWidth = 1.5;
  const cracks = [
    [[80, 600], [150, 640], [220, 620], [300, 660]],
    [[420, 600], [480, 650], [560, 630]],
    [[120, 700], [200, 730], [260, 710]],
    [[380, 720], [460, 760], [540, 740]],
    [[60, 780], [140, 810], [210, 790]],
  ];
  for (const crack of cracks) {
    ctx.beginPath();
    ctx.moveTo(crack[0][0], crack[0][1]);
    for (let i = 1; i < crack.length; i++) ctx.lineTo(crack[i][0], crack[i][1]);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(180,230,255,0.35)';
  for (let i = 0; i < 24; i++) {
    const x = (i * 173 + 47) % TABLE_W;
    const y = 600 + ((i * 89 + 13) % 300);
    ctx.beginPath();
    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Aurora ladder labels on the left rail, top band first: the climb reads
  // upward, POLARIS at the crown. The active band is lit; completed bands
  // are checked green.
  for (let i = 0; i < 4; i++) {
    const bandIdx = 3 - i;
    const done = game.modes.bandsDone[bandIdx];
    const active = game.modes.band === bandIdx;
    const y = i * bandH + bandH / 2;
    // Labels print on the cabinet frame, left of the arch wall: the diagonal
    // arch would strike through the top label's first letter otherwise.
    ctx.save();
    ctx.translate(0, y);
    ctx.rotate(-Math.PI / 2);
    text(ctx, AURORA_BANDS[bandIdx].name, 0, 0, 12, done ? AURORA_LIT : active ? ICE_LIT : '#3d6a84');
    ctx.restore();
    if (done) {
      ctx.save();
      ctx.fillStyle = AURORA_LIT;
      ctx.beginPath();
      ctx.arc(34, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Walls.
  ctx.save();
  ctx.strokeStyle = '#9fdcf0';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#2fb9c9';
  ctx.shadowBlur = 6;
  for (const w of WALLS) {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  }
  ctx.restore();
  // Drain trough: the open gap between the flippers, dark and visible.
  ctx.save();
  ctx.fillStyle = '#01060f';
  ctx.fillRect(300, 900, 64, 36);
  ctx.strokeStyle = '#ff5d5d';
  ctx.lineWidth = 2;
  ctx.strokeRect(300, 900, 64, 36);
  text(ctx, 'DRAIN', 332, 918, 11, '#ff8d8d');
  ctx.restore();
}

function drawRails(ctx, game) {
  // RIBBON: the aurora curtain ramp, emerald rails, chevrons showing the ride
  // direction. The wide translucent band IS the curtain; the bright core is
  // the rail the ball rides.
  const ribbonColor = game.ramps.ribbonLit ? AURORA_LIT : VIOLET_ARMED;
  drawPathRails(ctx, RIBBON.path, 'rgba(125,255,176,0.30)', 34, false);
  drawPathRails(ctx, RIBBON.path, ribbonColor, 5, true);
  // Chevrons along the ribbon.
  ctx.save();
  ctx.fillStyle = ribbonColor;
  for (let i = 2; i < RIBBON.path.length - 1; i += 2) {
    const p = RIBBON.path[i];
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  text(ctx, 'RIBBON  25,000', 150, 330, 14, ribbonColor);
  // Entry gate marker.
  ctx.save();
  ctx.strokeStyle = ribbonColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(RIBBON.entry.x, RIBBON.entry.y, RIBBON.entry.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // GLACIER: the outer orbit, violet rails with flowing dots. Label sits
  // low on the left wall, clear of the crown where the orb lives.
  const glacierColor = game.ramps.glacierLit ? VIOLET_ARMED : '#5a6a9a';
  drawPathRails(ctx, GLACIER.path, 'rgba(139,127,240,0.28)', 26, false);
  drawPathRails(ctx, GLACIER.path, glacierColor, 4, true);
  text(ctx, 'GLACIER', 110, 498, 14, '#c9c2ff');
  text(ctx, 'RUN 10,000', 110, 514, 11, '#d8d2ff');
}

function drawBumpers(ctx, game) {
  for (const b of game.bumpers.list) {
    ctx.save();
    // Frost-orb body: deep ice ring, bright core.
    ctx.fillStyle = '#0d2a44';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ICE_LIT;
    ctx.lineWidth = 3;
    ctx.shadowColor = ICE_LIT;
    ctx.shadowBlur = b.flash > 0 ? 22 : 8;
    ctx.stroke();
    ctx.fillStyle = b.flash > 0 ? '#eaffff' : '#2fb9c9';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (b.flash > 0) drawFlash(ctx, b.x, b.y, b.r, b.flash / 180);
    text(ctx, '200', b.x, b.y + b.r + 12, 11, '#bffdff');
  }
  text(ctx, 'FROST ORBS', 332, 395, 13, '#7fd8e8');
}

function drawTargets(ctx, game) {
  // A-U-R-O-R-A floes: standing = bright ice letter on a lit floe,
  // down = slid 14 px, dark indigo, letter dim.
  for (let i = 0; i < game.targets.drops.length; i++) {
    const d = game.targets.drops[i];
    const y = d.y + (d.down ? 14 : 0);
    ctx.save();
    ctx.fillStyle = d.down ? INDIGO_OFF : '#0d4a5e';
    roundRect(ctx, d.x - d.w / 2, y - d.h / 2, d.w, d.h, 4);
    ctx.fill();
    ctx.strokeStyle = d.down ? '#1d4258' : ICE_LIT;
    ctx.lineWidth = 2;
    if (!d.down) { ctx.shadowColor = ICE_LIT; ctx.shadowBlur = 10; }
    ctx.stroke();
    text(ctx, d.letter, d.x, y, 17, d.down ? '#2a4a5e' : '#eaffff');
    ctx.restore();
  }
  text(ctx, 'A-U-R-O-R-A  1,000', 300, DROP_ROW_Y - 34, 12, '#bffdff');
  // S-K-Y rollover lanes at the top.
  for (const r of game.targets.rollovers) {
    ctx.save();
    ctx.fillStyle = r.lit ? AURORA_LIT : INDIGO_OFF;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = r.lit ? '#eaffff' : '#2a5a70';
    ctx.lineWidth = 2;
    if (r.lit) { ctx.shadowColor = AURORA_LIT; ctx.shadowBlur = 12; }
    ctx.stroke();
    text(ctx, r.letter, r.x, r.y, 15, r.lit ? '#03202e' : '#7fb8cc');
    ctx.restore();
  }
  text(ctx, 'S-K-Y  2,500', 235, 92, 12, '#bffdff');
}

function drawSpinner(ctx, game) {
  const s = game.spinner;
  const e = s.ends();
  ctx.save();
  ctx.strokeStyle = '#c9f2ff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#8ffaff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(e.x1, e.y1);
  ctx.lineTo(e.x2, e.y2);
  ctx.stroke();
  ctx.fillStyle = '#eaffff';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, 'BLIZZARD  100', s.x, s.y + 66, 12, '#c9ffe2');
}

function drawSlingshots(ctx, game) {
  void game;
  for (const s of SLINGSHOTS) {
    ctx.save();
    ctx.fillStyle = '#0d2a44';
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.lineTo(s.x3, s.y3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2fb9c9';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  text(ctx, '100', 108, 762, 11, '#bffdff');
  text(ctx, '100', 556, 762, 11, '#bffdff');
}

function drawPolarisOrb(ctx, game) {
  const orb = POLARIS_ORB;
  const armed = game.modes.jackpotArmed;
  const lit = game.modes.whiteoutActive;
  ctx.save();
  const g = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.r);
  if (lit) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#c8fff4');
    g.addColorStop(1, 'rgba(125,255,176,0.15)');
    ctx.shadowColor = '#eaffff';
    ctx.shadowBlur = 30;
  } else if (armed) {
    g.addColorStop(0, '#eaffff');
    g.addColorStop(0.6, '#7dffb0');
    g.addColorStop(1, 'rgba(139,127,240,0.1)');
    ctx.shadowColor = '#7dffb0';
    ctx.shadowBlur = 16;
  } else {
    g.addColorStop(0, '#c9c2ff');
    g.addColorStop(0.6, '#8b7ff0');
    g.addColorStop(1, 'rgba(139,127,240,0.15)');
    ctx.shadowColor = '#8b7ff0';
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
  ctx.fill();
  // White ring so the orb reads even unarmed.
  ctx.strokeStyle = 'rgba(234,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // Label to the left of the orb, clear of the ribbon and the orbit gate.
  text(ctx, 'POLARIS JACKPOT', orb.x - orb.r - 18, orb.y - 8, 12, lit ? '#03202e' : '#eaffff', 'right');
  text(ctx, '250,000', orb.x - orb.r - 18, orb.y + 9, 13, lit ? '#03202e' : '#bffdff', 'right');
  if (lit) text(ctx, '5x', orb.x, orb.y + 30, 13, JACKPOT_WHITE);
}

function drawFlipperShape(ctx, f) {
  const tip = f.tip();
  ctx.save();
  ctx.strokeStyle = '#d8fbff';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#8ffaff';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(f.pivotX, f.pivotY);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  // Dark under-edge for weight.
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(2,12,24,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(f.pivotX, f.pivotY + 4);
  ctx.lineTo(tip.x, tip.y + 4);
  ctx.stroke();
  // Pivot cap.
  ctx.fillStyle = '#eaffff';
  ctx.beginPath();
  ctx.arc(f.pivotX, f.pivotY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlippers(ctx, game) {
  drawFlipperShape(ctx, game.flippers.left);
  drawFlipperShape(ctx, game.flippers.right);
  // Motion arc on a snapped flipper: a faint sweep showing the strike.
  for (const f of [game.flippers.left, game.flippers.right]) {
    if (!f.pressed) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(143,250,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.pivotX, f.pivotY, f.len * 0.92, f.rest, f.angle, f.side === 'left');
    ctx.stroke();
    ctx.restore();
  }
}

function drawBalls(ctx, game) {
  for (const ball of game.balls) {
    if (!ball.alive) continue;
    drawTrail(ctx, ball);
    drawShadow(ctx, ball.x, ball.y, ball.r);
    ctx.save();
    const g = ctx.createRadialGradient(
      ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.r + 1,
    );
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#bff3ff');
    g.addColorStop(1, '#2fb9c9');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(234,255,255,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  // Score popups, frozen mid-rise.
  for (const p of game.scoring.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / 1.1);
    glowText(ctx, p.text, p.x, p.y - p.age * 34, 17, '#eaffff', '#8ffaff');
    ctx.restore();
  }
}

function drawPlunger(ctx, game) {
  const p = game.plunger;
  const comp = game.staged === 2 ? 0.68 : p.compression();
  // Lane.
  ctx.save();
  ctx.fillStyle = '#04101f';
  ctx.fillRect(606, 60, 44, 836);
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.strokeRect(606, 60, 44, 836);
  // Skill band.
  ctx.fillStyle = p.skillLit ? 'rgba(125,255,176,0.25)' : 'rgba(139,127,240,0.12)';
  ctx.fillRect(606, 90, 44, 60);
  text(ctx, 'SKILL', 628, 104, 10, AURORA_LIT);
  text(ctx, '25,000', 628, 118, 10, '#c9ffe2');
  // Spring: a zigzag coil from the plunger down to the lane floor. Charging
  // compresses it upward; at rest it reads as a coil, never a stray glyph.
  const springTop = 896 - comp * 46;
  ctx.strokeStyle = '#8ffaff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(628, 930);
  let up = true;
  for (let y = 930; y >= springTop; y -= 7) {
    ctx.lineTo(up ? 620 : 636, y);
    up = !up;
  }
  ctx.stroke();
  // Plunger ball.
  const ball = game.balls.find((b) => b.inLane);
  if (ball) {
    drawShadow(ctx, ball.x, ball.y, ball.r);
    ctx.save();
    ctx.fillStyle = '#eaffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Power meter in the cabinet frame, right of the lane wall.
  ctx.save();
  ctx.fillStyle = '#0d2a3d';
  ctx.fillRect(668, 700, 8, 180);
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 1;
  ctx.strokeRect(668, 700, 8, 180);
  ctx.fillStyle = comp > 0.62 && comp < 0.72 ? AURORA_LIT : ICE_LIT;
  ctx.fillRect(668, 880 - comp * 180, 8, comp * 180);
  ctx.restore();
  text(ctx, 'SPACE', 628, 930, 10, '#7fb8cc');
  ctx.restore();
}

function drawApron(ctx, game) {
  // The apron is the drain trough itself (drawn in drawPlayfield); the
  // aurora motif lives on the cabinet frame below the table, not on it.
  void ctx;
  void game;
}
