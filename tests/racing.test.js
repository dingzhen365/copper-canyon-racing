import test from 'node:test';
import assert from 'node:assert/strict';

// Missing lap detection, braking grip, or race progression must break these tests.
const load = async () => {
  try { return await import('../game/src/world.js'); }
  catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND') return {};
    throw error;
  }
};

test('a fresh race has six entrants and a countdown before motion', async () => {
  const { World } = await load();
  assert.equal(typeof World, 'function', 'race simulation must exist');
  const world = new World(1);
  world.start();
  const x = world.cars[0].x;
  world.step(1 / 60, { throttle: 1 });
  assert.equal(world.cars.length, 6);
  assert.equal(world.mode, 'countdown');
  assert.equal(world.cars[0].x, x);
});

test('driver inputs accelerate, brake and lose speed outside the asphalt', async () => {
  const { World } = await load();
  assert.equal(typeof World, 'function', 'race simulation must exist');
  const world = new World(1);
  world.start();
  for (let i = 0; i < 361; i++) world.step(1 / 60, {});
  for (let i = 0; i < 60; i++) world.step(1 / 60, { throttle: 1 });
  const speed = world.cars[0].speed;
  assert.ok(speed > 45, `acceleration ${speed}`);
  for (let i = 0; i < 20; i++) world.step(1 / 60, { brake: 1 });
  assert.ok(world.cars[0].speed < speed - 15);
  world.cars[0].x = 30;
  world.cars[0].y = 30;
  world.cars[0].speed = 160;
  for (let i = 0; i < 30; i++) world.step(1 / 60, { throttle: 1 });
  assert.ok(world.cars[0].speed < 100);
});

test('real steering autopilot completes three checked laps and all rivals finish', async () => {
  const { World } = await load();
  assert.equal(typeof World, 'function', 'race simulation must exist');
  const { driveAI } = await import('../game/src/ai.js');
  const world = new World(1);
  world.start();
  let sawSecondLap = false;
  for (let i = 0; i < 24000; i++) {
    world.step(1 / 60, driveAI(world.cars[0], world, true));
    sawSecondLap ||= world.cars[0].lap >= 2;
    if (world.cars.every(car => car.finished)) break;
  }
  assert.ok(sawSecondLap);
  assert.equal(world.mode, 'finished');
  assert.ok(world.cars.every(car => car.finished));
  assert.equal(world.cars[0].lapTimes.length, 3);
  assert.ok(world.elapsed > 30 && world.elapsed < 240);
  console.log('race result', world.result());
});
