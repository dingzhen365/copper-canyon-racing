import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const profile = mkdtempSync(join(tmpdir(), 'copper-canyon-qa-'));
const chromium = spawn('/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
  '--remote-debugging-port=9333', '--remote-allow-origins=*',
  `--user-data-dir=${profile}`, '--window-size=1280,720',
  '--force-device-scale-factor=1', 'about:blank'
], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
try {
  let pages;
  for (let i = 0; i < 80; i++) {
    try { pages = await (await fetch('http://127.0.0.1:9333/json/list')).json(); break; }
    catch { await sleep(100); }
  }
  assert.ok(pages, 'Chromium debugging endpoint started');
  socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const exceptions = [];
  const requests = [];
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const callback = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) callback.reject(new Error(JSON.stringify(message.error)));
      else callback.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
  });
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }
  async function navigate(query = '') {
    await send('Page.navigate', { url: `http://localhost:8080/${query}` });
    for (let i = 0; i < 100; i++) {
      await sleep(30);
      if (await evaluate('typeof window.render_game_to_text === "function"')) return;
    }
    throw new Error('game did not become ready');
  }
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const key = (code, down) => send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code,
    key: code === 'Space' ? ' ' : code.replace('Key', ''), windowsVirtualKeyCode: {
      ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Space: 32, Enter: 13,
      KeyP: 80, KeyR: 82
    }[code] || 0 });

  await navigate();
  assert.equal(JSON.parse(await evaluate('render_game_to_text()')).mode, 'title');
  // The start button must work with the actual pointer path.
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 493, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 493, button: 'left', clickCount: 1 });
  assert.equal(JSON.parse(await evaluate('render_game_to_text()')).mode, 'countdown');
  await evaluate('advanceTime(6100)');
  await key('KeyP', true);
  await key('KeyP', false);
  const pausedTime = await evaluate('__GAME__.elapsed');
  await evaluate('advanceTime(1000)');
  assert.equal(await evaluate('__GAME__.elapsed'), pausedTime);
  await key('KeyP', true);
  await key('KeyP', false);
  await evaluate('import("./src/ai.js").then(module => { window.qaPilot = module.driveAI; return true; })');
  const held = new Set();
  let sawLap2 = false;
  for (let i = 0; i < 2200; i++) {
    const control = await evaluate('qaPilot(__GAME__.cars[0], __GAME__, true)');
    const desired = new Set();
    if (control.throttle > 0.5) desired.add('ArrowUp');
    if (control.brake > 0.5) desired.add('ArrowDown');
    if (control.steer > 0.07) desired.add('ArrowRight');
    if (control.steer < -0.07) desired.add('ArrowLeft');
    for (const code of held) if (!desired.has(code)) { await key(code, false); held.delete(code); }
    for (const code of desired) if (!held.has(code)) { await key(code, true); held.add(code); }
    await evaluate('advanceTime(50)');
    const state = JSON.parse(await evaluate('render_game_to_text()'));
    sawLap2 ||= state.player.lap >= 2;
    if (state.mode === 'finished') break;
  }
  assert.ok(sawLap2, 'native keyboard steering completed a lap');
  assert.equal(await evaluate('__GAME__.mode'), 'finished');
  await evaluate('advanceTime(15000)');
  assert.equal(await evaluate('__GAME__.cars.filter(c => c.finished).length'), 6);
  const result = await evaluate('__GAME__.result()');
  console.log('Keyboard race result:', JSON.stringify(result));
  for (const code of held) await key(code, false);
  await key('KeyR', true);
  await key('KeyR', false);
  assert.equal(await evaluate('__GAME__.mode'), 'countdown');

  mkdirSync('screenshots', { recursive: true });
  for (const [index, name] of ['start', 'race', 'drift', 'finish'].entries()) {
    await navigate(`?shot=${name}&seed=1`);
    await sleep(100);
    assert.equal(await evaluate('document.querySelector("canvas").width'), 1280);
    const screenshot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90, fromSurface: true });
    const bytes = Buffer.from(screenshot.data, 'base64');
    assert.ok(bytes.length <= 262144);
    writeFileSync(`screenshots/${index + 1}-${name}.jpg`, bytes);
    console.log('Screenshot:', name, bytes.length, 'bytes', await evaluate('render_game_to_text()'));
  }
  assert.deepEqual(exceptions, [], 'zero browser exceptions');
  assert.ok(requests.every(url => url.startsWith('http://localhost:8080/') || url.startsWith('data:')), 'no external requests');
  mkdirSync('artifacts', { recursive: true });
  writeFileSync('artifacts/browser-results.json', JSON.stringify({ result, exceptions, externalRequests: [], requests: [...new Set(requests)] }, null, 2));
  console.log('PASS — pointer, pause, native keyboard full race, restart, deterministic scenes, zero errors and external requests.');
} finally {
  socket?.close();
  chromium.kill('SIGTERM');
  await sleep(250);
  rmSync(profile, { recursive: true, force: true });
}
