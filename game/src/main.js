import { STEP } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { EngineAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector('#race');
const world = new World(Number(params.get('seed')) || 1);
const renderer = new Renderer(canvas, world);
const audio = new EngineAudio();
const shot = params.get('shot');
let manualClock = !!shot;
let accumulator = 0;
let previousTime = performance.now();

function restartRace() {
  manualClock = false;
  world.start();
  audio.unlock();
}
const input = new Input(canvas, (action, point) => {
  if (action === 'KeyM') {
    audio.muted = !audio.muted;
    return;
  }
  if (action === 'KeyR') return restartRace();
  if (action === 'KeyP' || action === 'Escape') {
    if (world.mode !== 'title' && world.mode !== 'finished') world.paused = !world.paused;
    return;
  }
  if (action === 'Enter' && (world.mode === 'title' || world.mode === 'finished')) return restartRace();
  if (action === 'Pointer') {
    if (world.paused) world.paused = false;
    else if (world.mode === 'title' && point.x > 485 && point.x < 795 && point.y > 470 && point.y < 518) restartRace();
    else if (world.mode === 'finished' && point.x > 634 && point.x < 1005 && point.y > 338 && point.y < 380) restartRace();
    else if (point.x > 1090 && point.y < 85 && world.mode !== 'title') world.paused = !world.paused;
  }
});
if (shot) stageShot(shot, world);

function frame(time) {
  const elapsed = Math.min(0.1, (time - previousTime) / 1000);
  previousTime = time;
  if (!manualClock) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      world.step(STEP, input.read());
      accumulator -= STEP;
    }
  }
  renderer.draw(world);
  audio.update(world);
  requestAnimationFrame(frame);
}

// Human-readable state and a fixed-step clock also support reproducible QA.
window.__GAME__ = world;
window.__GAME_STATE__ = world;
window.render_game_to_text = () => JSON.stringify({
  coords: 'origin top-left; x right; y down; units are metres scaled for the circuit',
  mode: world.mode, paused: world.paused, elapsed: Number(world.elapsed.toFixed(2)),
  countdown: Number(world.countdown.toFixed(2)),
  player: {
    x: Math.round(world.cars[0].x), y: Math.round(world.cars[0].y),
    angle: Number(world.cars[0].angle.toFixed(2)),
    speed: Math.round(world.cars[0].speed * 1.22), lap: world.cars[0].lap,
    position: world.cars[0].rank, drifting: world.cars[0].drift > 0.4,
    offroad: world.cars[0].offroad, finished: world.cars[0].finished
  },
  rivals: world.cars.slice(1).map(car => ({ name: car.name, x: Math.round(car.x), y: Math.round(car.y),
    lap: car.lap, finished: car.finished })),
  effects: { skids: world.skids.length, particles: world.particles.length }
});
window.advanceTime = ms => {
  manualClock = true;
  for (let i = 0; i < Math.round(ms / (STEP * 1000)); i++) world.step(STEP, input.read());
  renderer.draw(world);
};
renderer.draw(world);
requestAnimationFrame(frame);
