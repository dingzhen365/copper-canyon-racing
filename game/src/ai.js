import { clamp, angleDelta } from './config.js';

export function driveAI(car, world, playerPilot = false) {
  const track = world.track;
  const near = track.nearest(car.x, car.y);
  const lane = car.lane * 0.54 + Math.sin(car.progress / 135 + car.id) * 3;
  const target = track.sample(near.s + 27 + car.speed * 0.22, lane);
  const wantedAngle = Math.atan2(target.y - car.y, target.x - car.x);
  const error = angleDelta(wantedAngle, car.angle);
  const bend = Math.max(track.curvature(near.s, 75), track.curvature(near.s + 35, 70));
  const rubber = playerPilot ? 1 : clamp(1 + (world.cars[0].progress - car.progress) / 2500, 0.94, 1.075);
  const targetSpeed = clamp(216 - bend * 89, 78, 211) * car.pace * rubber;
  return { throttle: car.speed < targetSpeed ? 1 : 0.12,
    brake: car.speed > targetSpeed + 7 ? 0.75 : 0,
    steer: clamp(error * 3.9, -1, 1), handbrake: false };
}
