import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../game/src/world.js';

test('shot scenes run the rules to countdown, racing drift and finish deterministically', async () => {
  let shots = {};
  try { shots = await import('../game/src/shots.js'); }
  catch (error) { if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error; }
  assert.equal(typeof shots.stageShot, 'function', 'reproducible shot staging must exist');
  for (const name of ['start', 'race', 'drift', 'finish']) {
    const a = new World(1);
    const b = new World(1);
    shots.stageShot(name, a);
    shots.stageShot(name, b);
    assert.deepEqual(a.cars, b.cars);
    if (name === 'start') {
      assert.equal(a.mode, 'countdown');
      assert.ok(a.countdown > 0 && a.countdown < 1.1);
    }
    if (name === 'race') {
      assert.equal(a.mode, 'racing');
      assert.ok(a.cars[0].lap >= 2);
      assert.ok(a.cars[0].speed > 90);
    }
    if (name === 'drift') {
      assert.ok(a.skids.length > 10);
      assert.ok(a.particles.some(p => p.type === 'smoke'));
      assert.ok(a.cars[0].drift > 0.5);
    }
    if (name === 'finish') {
      assert.equal(a.mode, 'finished');
      assert.equal(a.cars[0].lapTimes.length, 3);
    }
  }
});
