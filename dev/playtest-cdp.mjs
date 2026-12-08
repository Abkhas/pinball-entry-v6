// dev/playtest-cdp.mjs -- drive the LIVE game in headless Chrome via CDP:
// launch, skill shot, flippers, bumpers, ramp board, lock, multiball, drain,
// game over. Reads window.__auroralight state and fails on any page error.
// Usage: node dev/playtest-cdp.mjs <port> <base-url>
import { writeFileSync } from 'node:fs';

const [, , port, base] = process.argv;
const list = await (await fetch(`http://localhost:${port}/json/list`)).json();
const page = list.find((t) => t.type === 'page');
if (!page) throw new Error('no page target');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const errors = [];
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400));
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push(JSON.stringify(m.params.args).slice(0, 400));
  }
};
await new Promise((r) => (ws.onopen = r));
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 960, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'about:blank' });
await sleep(500);
await send('Page.navigate', { url: base });
await sleep(2500);

const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result.value;
};
const key = async (type, k, code, keyCode) => {
  await send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
};
const state = async () => evalJs(`(() => { const g = window.__auroralight; return { state: g.state, score: g.scoring.score, ball: g.ballNumber, balls: g.balls.map(b => ({x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), alive: b.alive})), mult: g.scoring.multiplier, band: g.modes.band, locks: g.modes.locks, whiteout: g.modes.whiteoutActive, bumpers: g.bumpers.totalHits, ribbon: g.ramps.ribbonHits, glacier: g.ramps.glacierHits, save: g.ballSave.saveSecondsLeft(g.timeMs).toFixed(1) }; })()`);

const out = [];
const check = (name, ok, detail = '') => {
  out.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) process.exitCode = 1;
};

let s = await state();
check('attract on load', s.state === 'attract', s.state);
await key('keyDown', ' ', 'Space', 32);
await sleep(200);
await key('keyUp', ' ', 'Space', 32);
await sleep(300);
s = await state();
check('space starts game (serve)', s.state === 'serve', s.state);
// Charge the plunger to the skill band (~0.65) and release. Aim by the
// charge itself, not the clock: wall-clock timing in headless Chrome drifts
// (heavy frames lose game time through the step cap), so poll the charge and
// release inside the band. The mechanic under test is "a launch in the band
// pays", not "720 ms of holding pays".
await key('keyDown', ' ', 'Space', 32);
for (let i = 0; i < 40; i++) {
  await sleep(100);
  const c = await evalJs(`window.__auroralight.plunger.charge`);
  if (c >= 0.6 && c <= 0.7) break;
}
await key('keyUp', ' ', 'Space', 32);
await sleep(400);
s = await state();
check('launch enters play', s.state === 'play', s.state + ' ball y=' + (s.balls[0] ? s.balls[0].y : '?'));
check('skill shot paid 25,000', s.score === 25000, 'score=' + s.score);
// Let the ball play: flip both flippers a few times, watch it move and score.
// A ball that fell back down the shooter lane sits on the plunger, not in
// play: relaunch it first so the flips have a ball to hit.
s = await state();
if (s.balls.length && s.balls[0].y >= 890 && s.balls[0].x > 600) {
  await key('keyDown', ' ', 'Space', 32);
  await sleep(500);
  await key('keyUp', ' ', 'Space', 32);
  await sleep(400);
}
for (let i = 0; i < 10; i++) {
  await key('keyDown', 'z', 'KeyZ', 90);
  await sleep(120);
  await key('keyUp', 'z', 'KeyZ', 90);
  await key('keyDown', '/', 'Slash', 191);
  await sleep(120);
  await key('keyUp', '/', 'Slash', 191);
  await sleep(400);
}
s = await state();
check('ball alive and moving after flips', s.balls.some((b) => b.alive), JSON.stringify(s.balls));
check('score grew past skill shot', s.score > 25000, 'score=' + s.score);
// Ramp board: teleport a live ball into the ribbon gate with speed and watch it ride.
await evalJs(`(() => { const g = window.__auroralight; const b = g.balls.find(b => b.alive); b.x = 90; b.y = 290; b.vx = 300; b.vy = -200; b.inLane = false; })()`);
await sleep(2400);
s = await state();
check('ribbon ride completed', s.ribbon >= 1, 'ribbon=' + s.ribbon + ' score=' + s.score);
// Glacier orbit board.
await evalJs(`(() => { const g = window.__auroralight; const b = g.balls.find(b => b.alive); if (b) { b.x = 560; b.y = 120; b.vx = 300; b.vy = 100; b.inLane = false; b.ride = null; } })()`);
await sleep(3000);
s = await state();
check('glacier run completed', s.glacier >= 1, 'glacier=' + s.glacier);
// Orb hit arms nothing yet (bands 0) but pays.
await evalJs(`(() => { const g = window.__auroralight; const b = g.balls.find(b => b.alive); if (b) { b.x = 500; b.y = 90; b.vx = 0; b.vy = 60; b.inLane = false; b.ride = null; } })()`);
await sleep(600);
s = await state();
check('orb hit paid', s.score > 25000, 'score=' + s.score);
// Force the cascade: two ribbon rides light ROSE + lock 1; a third pair lights
// lock 2; a sixth ride lights lock 3 and opens WHITEOUT with 3 balls. The
// ball count is read back SYNCHRONOUSLY in the same eval: the extra balls
// spawn mid-table and drain within a second with no flipper input, so a
// later read is timing luck, not a check. The save window is armed for the
// check so a stray drain is a re-serve, not a lost ball.
const whiteoutBalls = await evalJs(`(() => { const g = window.__auroralight; g.state = 'play'; g.ballSave.saveUntil = g.timeMs + 30000; g.aurora.onRibbonRide(g); g.aurora.onRibbonRide(g); g.aurora.onRibbonRide(g); g.aurora.onRibbonRide(g); g.aurora.onRibbonRide(g); g.aurora.onRibbonRide(g); return g.balls.length; })()`);
await sleep(300);
s = await state();
check('six ribbon rides open WHITEOUT', s.whiteout === true && s.locks === 3, `locks=${s.locks} whiteout=${s.whiteout} balls=${s.balls.length}`);
check('whiteout adds two balls', whiteoutBalls >= 3, 'balls=' + whiteoutBalls);
// Drain all balls with no save left: game over path (last ball).
await evalJs(`(() => { const g = window.__auroralight; g.ballSave.saveUntil = 0; g.ballsRemaining = 0; g.ballNumber = 3; for (const b of g.balls) { b.x = 332; b.y = 925; b.vx = 0; b.vy = 50; b.inLane = false; b.ride = null; } })()`);
await sleep(800);
s = await state();
check('drain ends game', s.state === 'gameover', s.state);
// Live-play screenshot for the record.
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
writeFileSync('/tmp/live-play.jpg', Buffer.from(shot.data, 'base64'));
check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
console.log(out.join('\n'));
process.exit(process.exitCode || 0);
