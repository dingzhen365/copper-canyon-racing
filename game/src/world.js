import { COUNTDOWN, DRIVERS, LAPS, seededRandom } from './config.js';
import { createTrack } from './track.js';
import { createCar, stepCar, resolveCarContacts } from './car.js';
import { driveAI } from './ai.js';

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.track = createTrack();
    this.reset();
  }
  reset() {
    this.random = seededRandom(this.seed);
    this.cars = DRIVERS.map((driver, id) => createCar(driver, id, this.track));
    this.mode = 'title';
    this.countdown = COUNTDOWN;
    this.elapsed = 0;
    this.tick = 0;
    this.particles = [];
    this.skids = [];
    this.paused = false;
    this.message = '';
    this.messageTime = 0;
  }
  start() {
    this.reset();
    this.mode = 'countdown';
  }
  emit(car, type) {
    const r = this.random;
    this.particles.push({ x: car.x - Math.cos(car.angle) * 14, y: car.y - Math.sin(car.angle) * 14,
      vx: (r() - 0.5) * 28 - Math.cos(car.velocityAngle) * car.speed * 0.18,
      vy: (r() - 0.5) * 28 - Math.sin(car.velocityAngle) * car.speed * 0.18,
      age: 0, life: type === 'spark' ? 0.4 : 1.35, size: 3 + r() * 5, type });
  }
  step(dt, input = {}) {
    if (this.paused || this.mode === 'title') return;
    this.tick++;
    this.messageTime = Math.max(0, this.messageTime - dt);
    if (this.mode === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.mode = 'racing';
        this.message = 'GO!';
        this.messageTime = 1.4;
      }
      return;
    }
    this.elapsed += dt;
    for (const car of this.cars) {
      const controls = car.id === 0 && !car.finished ? input : driveAI(car, this);
      stepCar(car, controls, this.track, dt);
      if (car.progress >= this.track.length * (car.lapTimes.length + 1) && !car.finished) {
        car.lapTimes.push(this.elapsed - car.lapStart);
        car.lapStart = this.elapsed;
        car.lap = Math.min(LAPS, car.lapTimes.length + 1);
        if (car.lapTimes.length === LAPS) {
          car.finished = true;
          car.finishTime = this.elapsed;
          if (car.id === 0) this.mode = 'finished';
        } else if (car.id === 0) {
          this.message = car.lap === 3 ? 'FINAL LAP' : 'LAP 2 / 3';
          this.messageTime = 2;
        }
      }
      if ((car.drift > 0.3 || car.slip > 0.15) && car.speed > 55) {
        if (this.tick % 2 === 0) {
          this.skids.push({ x: car.x, y: car.y, angle: car.velocityAngle, age: 0 });
          this.emit(car, 'smoke');
          this.emit(car, 'smoke');
        }
      }
      if (car.scrape > 0 && this.tick % 2 === 0) this.emit(car, 'spark');
      if (car.offroad && car.speed > 40 && this.tick % 4 === 0) this.emit(car, 'dust');
    }
    resolveCarContacts(this.cars);
    this.order = [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.progress - a.progress;
    });
    this.order.forEach((car, index) => { car.rank = index + 1; });
    this.particles.forEach(p => { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; });
    this.particles = this.particles.filter(p => p.age < p.life).slice(-240);
    this.skids.forEach(p => { p.age += dt; });
    this.skids = this.skids.filter(p => p.age < 14).slice(-1100);
  }
  result() {
    const player = this.cars[0];
    return { position: player.rank, time: player.finishTime,
      bestLap: player.lapTimes.length ? Math.min(...player.lapTimes) : 0,
      laps: player.lapTimes.length,
      rivalsFinished: this.cars.filter(car => car.id && car.finished).length };
  }
}
