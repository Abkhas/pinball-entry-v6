// dev/soak-r5.mjs -- 120 s of random live play in headless Chrome via CDP:
// flips, relaunches, nudges; counts page errors, drains, max score, best combo.
// Usage: node dev/soak-r5.mjs <port> <base-url> [seconds]
import { writeFileSync } from 'node:fs';

const [, , port, base, secsArg] = process.argv;
const SECONDS = Number(secsArg || 120);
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
const state = async () => evalJs(`(() => { const g = window.__auroralight; return { state: g.state, score: g.scoring.score, ball: g.ballNumber, balls: g.balls.length, mult: g.scoring.multiplier, bestCombo: g.scoring.bestCombo, snap: g.scoring.snapHits, ribbon: g.ramps.ribbonHits, glacier: g.ramps.glacierHits }; })()`);

await key('keyDown', ' ', 'Space', 32);
await sleep(200);
await key('keyUp', ' ', 'Space', 32);
await sleep(300);
// Launch with a mid charge.
await key('keyDown', ' ', 'Space', 32);
for (let i = 0; i < 40; i++) {
  await sleep(100);
  const c = await evalJs(`window.__auroralight.plunger.charge`);
  if (c >= 0.6 && c <= 0.7) break;
}
await key('keyUp', ' ', 'Space', 32);
await sleep(400);

let maxScore = 0;
let restarts = 0;
let snapMax = 0;
const t0 = Date.now();
while (Date.now() - t0 < SECONDS * 1000) {
  const s = await state();
  if (s.state === 'gameover') {
    restarts += 1;
    await key('keyDown', ' ', 'Space', 32);
    await sleep(200);
    await key('keyUp', ' ', 'Space', 32);
    await sleep(300);
    continue;
  }
  maxScore = Math.max(maxScore, s.score);
  snapMax = Math.max(snapMax, s.snap);
  // Relaunch if the ball fell back onto the plunger.
  const onPlunger = await evalJs(`(() => { const g = window.__auroralight; const b = g.balls[0]; return b && b.inLane && b.y >= 890; })()`);
  if (onPlunger) {
    // Relaunch in the skill band, polling the charge (wall-clock holds
    // drift in headless Chrome; a fixed hold launches weak and the ball
    // falls straight back down the lane).
    await key('keyDown', ' ', 'Space', 32);
    for (let i = 0; i < 40; i++) {
      await sleep(100);
      const c = await evalJs(`window.__auroralight.plunger.charge`);
      if (c >= 0.6 && c <= 0.7) break;
    }
    await key('keyUp', ' ', 'Space', 32);
    await sleep(300);
    continue;
  }
  // Random flip: left, right, or both, sometimes a nudge.
  const r = Math.random();
  if (r < 0.4) {
    await key('keyDown', 'z', 'KeyZ', 90);
    await sleep(60 + Math.random() * 80);
    await key('keyUp', 'z', 'KeyZ', 90);
  } else if (r < 0.8) {
    await key('keyDown', '/', 'Slash', 191);
    await sleep(60 + Math.random() * 80);
    await key('keyUp', '/', 'Slash', 191);
  } else if (r < 0.9) {
    await key('keyDown', 'z', 'KeyZ', 90);
    await key('keyDown', '/', 'Slash', 191);
    await sleep(120);
    await key('keyUp', 'z', 'KeyZ', 90);
    await key('keyUp', '/', 'Slash', 191);
  } else {
    await key('keyDown', 'n', 'KeyN', 78);
    await key('keyUp', 'n', 'KeyN', 78);
  }
  await sleep(80 + Math.random() * 180);
}
const s = await state();
maxScore = Math.max(maxScore, s.score);
console.log(`SOAK ${SECONDS}s — max score ${maxScore}, best combo x${s.bestCombo}, snap hits ${snapMax}, ribbon ${s.ribbon}, glacier ${s.glacier}, restarts ${restarts}, final state ${s.state}, errors ${errors.length}${errors.length ? ' — ' + errors.join(' | ').slice(0, 300) : ''}`);
writeFileSync('/tmp/soak-r5.json', JSON.stringify({ seconds: SECONDS, maxScore, bestCombo: s.bestCombo, snapMax, ribbon: s.ribbon, glacier: s.glacier, restarts, errors }));
process.exit(errors.length ? 1 : 0);
