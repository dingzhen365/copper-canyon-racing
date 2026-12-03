import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../game/src/world.js';
import { Input } from '../game/src/input.js';
import { driveAI } from '../game/src/ai.js';

test('keyboard event handlers can drive a complete race with digital steering', () => {
  const oldWindow = globalThis.window;
  const events = new EventTarget();
  globalThis.window = events;
  try {
    const canvas = new EventTarget();
    const input = new Input(canvas, () => {});
    const world = new World(1);
    world.start();
    const held = new Set();
    function change(code, down) {
      const event = new Event(down ? 'keydown' : 'keyup');
      Object.defineProperty(event, 'code', { value: code });
      events.dispatchEvent(event);
    }
    for (let i = 0; i < 2500; i++) {
      const control = driveAI(world.cars[0], world, true);
      const desired = new Set();
      if (control.throttle > 0.5) desired.add('ArrowUp');
      if (control.brake > 0.5) desired.add('ArrowDown');
      if (control.steer > 0.07) desired.add('ArrowRight');
      if (control.steer < -0.07) desired.add('ArrowLeft');
      for (const code of held) if (!desired.has(code)) { change(code, false); held.delete(code); }
      for (const code of desired) if (!held.has(code)) { change(code, true); held.add(code); }
      for (let j = 0; j < 3; j++) world.step(1 / 60, input.read());
      if (world.cars.every(car => car.finished)) break;
    }
    assert.equal(world.mode, 'finished');
    assert.ok(world.cars.every(car => car.finished));
    assert.equal(world.cars[0].lapTimes.length, 3);
    console.log('Digital keyboard result:', world.result());
    change('Space', true);
    assert.equal(input.read().handbrake, true);
    events.dispatchEvent(new Event('blur'));
    assert.equal(input.read().throttle, 0);
    assert.equal(input.read().handbrake, false);
  } finally {
    globalThis.window = oldWindow;
  }
});
