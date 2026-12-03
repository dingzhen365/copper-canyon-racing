import { PHYSICS as P, ROAD_WIDTH, clamp, angleDelta } from './config.js';

export function createCar(driver, id, track) {
  const progress = -34 - Math.floor(id / 2) * 44;
  const p = track.sample(progress, driver.lane);
  return { ...driver, id, x: p.x, y: p.y, angle: p.angle, velocityAngle: p.angle,
    speed: 0, progress, lastS: p.s, lap: 1, lapTimes: [], lapStart: 0,
    energy: 0, boost: 0, drift: 0, slip: 0, offroad: false, scrape: 0,
    finished: false, finishTime: 0, rank: id + 1, distance: 0 };
}

export function stepCar(car, controls, track, dt) {
  const near = track.nearest(car.x, car.y);
  const throttle = clamp(controls.throttle || 0, 0, 1);
  const brake = clamp(controls.brake || 0, 0, 1);
  const steer = clamp(controls.steer || 0, -1, 1);
  car.offroad = near.distance > ROAD_WIDTH / 2;
  car.scrape = Math.max(0, car.scrape - dt);
  const onBoost = near.s > track.boost.start && near.s < track.boost.end && !car.offroad;
  car.boost = Math.max(0, car.boost - dt);
  if (onBoost) {
    car.boost = 0.75;
    car.energy = Math.min(1, car.energy + dt * 2);
  } else car.energy = Math.max(0, car.energy - dt * 0.25);
  const drift = !!controls.handbrake && car.speed > 60;
  car.drift += ((drift ? 1 : 0) - car.drift) * Math.min(1, dt * 9);
  const limit = car.boost > 0 ? P.boostSpeed : P.maxSpeed;
  car.speed += (throttle * P.acceleration + (car.boost > 0 ? 95 : 0) - brake * P.braking
    - car.speed * P.drag - (car.offroad ? car.speed * P.offroadDrag : 0)
    - (drift ? 24 : 0)) * dt;
  car.speed = clamp(car.speed, 0, limit);
  const turning = P.turnRate / (1 + (car.speed / 135) ** 1.6);
  car.angle += steer * turning * clamp(car.speed / 48, 0, 1) * (drift ? 1.65 : 1) * dt;
  const grip = drift ? P.driftGrip : P.grip;
  car.velocityAngle += angleDelta(car.angle, car.velocityAngle) * Math.min(1, dt * grip);
  car.slip = Math.abs(angleDelta(car.angle, car.velocityAngle));
  car.x += Math.cos(car.velocityAngle) * car.speed * dt;
  car.y += Math.sin(car.velocityAngle) * car.speed * dt;
  car.distance += car.speed * dt;
  if (near.distance > P.wallOffset) {
    const side = Math.sign(near.offset) || 1;
    car.x = near.x - Math.sin(near.angle) * P.wallOffset * side;
    car.y = near.y + Math.cos(near.angle) * P.wallOffset * side;
    car.speed *= 0.77;
    car.scrape = 0.25;
    car.velocityAngle += angleDelta(near.angle, car.velocityAngle) * 0.2;
  }
  const after = track.nearest(car.x, car.y);
  let delta = after.s - car.lastS;
  if (delta < -track.length / 2) delta += track.length;
  if (delta > track.length / 2) delta -= track.length;
  // Teleports or shortcuts cannot award circuit progress.
  if (Math.abs(delta) < 18) car.progress += delta;
  car.lastS = after.s;
}

export function resolveCarContacts(cars) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 23 && d > 0.01) {
        const push = (23 - d) * 0.5;
        a.x -= dx / d * push;
        a.y -= dy / d * push;
        b.x += dx / d * push;
        b.y += dy / d * push;
        if (Math.abs(a.speed - b.speed) > 12) {
          a.speed *= 0.985;
          b.speed *= 0.985;
          a.scrape = b.scrape = 0.13;
        }
      }
    }
  }
}
