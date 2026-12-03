export const STEP = 1 / 60;
export const LAPS = 3;
export const ROAD_WIDTH = 82;
export const COUNTDOWN = 6;
export const PALETTE = {
  ink: '#111c27', panel: '#15242f', sand: '#bc794b', light: '#ffe7ba',
  asphalt: '#303c43', line: '#bbc7bd', mint: '#65f4d0', orange: '#ff8052',
  smoke: '#d7dfd4', shadow: '#593b32'
};
export const DRIVERS = [
  { name: 'YOU', color: '#65f4d0', model: 0, pace: 1, lane: -16 },
  { name: 'KITE', color: '#ffce65', model: 1, pace: 1.02, lane: 16 },
  { name: 'EMBER', color: '#ff725b', model: 2, pace: 1.045, lane: -15 },
  { name: 'IRIS', color: '#c6a3ff', model: 3, pace: 0.985, lane: 14 },
  { name: 'SALT', color: '#edf1d5', model: 4, pace: 1.01, lane: -14 },
  { name: 'COBALT', color: '#68b7ff', model: 5, pace: 0.97, lane: 16 }
];
export const PHYSICS = {
  acceleration: 99, braking: 215, drag: 0.38, maxSpeed: 205,
  boostSpeed: 267, turnRate: 3.35, grip: 10, driftGrip: 2.2,
  offroadDrag: 3.6, wallOffset: 61
};
export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
export function angleDelta(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
export function seededRandom(seed) {
  let value = (Number(seed) || 1) >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
