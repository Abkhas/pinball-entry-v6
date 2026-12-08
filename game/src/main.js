// main.js -- boot, game loop, wiring only. The game lives in game.js and the
// modules it wires; this file only starts it, steps it on a fixed timestep,
// and draws it. Nothing gameplay-related is decided here.
import { FIXED_DT } from './physics.js';
import { Game } from './game.js';
import { drawScene, CANVAS_W, CANVAS_H } from './render.js';
import { drawHud, drawBanner, drawProof, drawBonusTally } from './hud.js';
import { Audio } from './audio.js';
import { Input } from './input.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const game = new Game();
const audio = new Audio();
const input = new Input(game, canvas, audio);
void input;

// Staged screenshots: ?shot=1..4 loads a frozen frame of one game, so a
// re-capture is byte-identical. Live play ignores the parameter.
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  game.loadShot(shot);
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!game.staged) {
    acc += dt;
    let steps = 0;
    while (acc >= FIXED_DT && steps < 8) {
      game.update(FIXED_DT);
      acc -= FIXED_DT;
      steps += 1;
    }
    if (steps === 8) acc = 0;
  }
  drawScene(ctx, game);
  if (game.staged === 3) {
    drawProof(ctx, game);
  } else {
    drawHud(ctx, game);
    drawBanner(ctx, game);
    drawBonusTally(ctx, game);
  }
  if (game.state === 'attract') {
    ctx.save();
    ctx.fillStyle = 'rgba(2,10,24,0.72)';
    ctx.fillRect(0, 380, 1280, 200);
    ctx.font = 'bold 54px Arial, Helvetica, sans-serif';
    ctx.fillStyle = '#7dffb0';
    ctx.textAlign = 'center';
    ctx.fillText('AURORALIGHT', 640, 450);
    ctx.font = 'bold 24px Arial, Helvetica, sans-serif';
    ctx.fillStyle = '#eaffff';
    ctx.fillText('THE NORTHERN LIGHTS TABLE — PRESS SPACE TO SKATE', 640, 500);
    ctx.font = '18px Arial, Helvetica, sans-serif';
    ctx.fillStyle = '#7fd8e8';
    ctx.fillText('Z / LEFT FLIPPER    ·    / RIGHT FLIPPER    ·    SPACE PLUNGER    ·    N NUDGE', 640, 540);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// For the playtest: the game is reachable from the console.
window.__auroralight = game;
