import { STEP } from './config.js';
import { driveAI } from './ai.js';

// Every scene is a real deterministic race advanced through the same controls.
export function stageShot(name, world) {
  world.start();
  if (name === 'start') {
    for (let i = 0; i < 5 / STEP; i++) world.step(STEP);
    return;
  }
  const limit = name === 'finish' ? 120 : name === 'race' ? 25 : 45;
  let driftTicks = 0;
  let drifting = false;
  for (let i = 0; i < limit / STEP; i++) {
    const player = world.cars[0];
    const controls = driveAI(player, world, true);
    if (name === 'drift' && world.mode === 'racing' && world.elapsed > 6
      && world.track.curvature(player.lastS, 55) > 0.5 && player.speed > 105) drifting = true;
    if (drifting) {
      controls.handbrake = true;
      controls.throttle = 1;
      controls.brake = 0;
      driftTicks++;
    }
    world.step(STEP, controls);
    if (driftTicks >= 27 || world.mode === 'finished') break;
  }
}
