import { PALETTE as C, ROAD_WIDTH, LAPS, clamp, seededRandom } from './config.js';
import { renderPixelArt } from './core/PixelRenderer.js';
import { carPalette } from './sprites/palette.js';
import { CAR_SPRITES } from './sprites/cars.js';
import { SAND_TILES, CACTUS } from './sprites/tiles.js';

export function formatTime(value) {
  const minutes = Math.floor(value / 60);
  return `${String(minutes).padStart(2, '0')}:${(value % 60).toFixed(2).padStart(5, '0')}`;
}
export function ordinal(value) {
  return `${value}${['th', 'st', 'nd', 'rd'][value] || 'th'}`;
}

function text(ctx, value, x, y, size = 14, color = C.light, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Arial", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}
function panel(ctx, x, y, width, height, color = C.panel, radius = 9) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    canvas.width = 1280;
    canvas.height = 720;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.track = world.track;
    this.staticLayer = document.createElement('canvas');
    this.staticLayer.width = 1280;
    this.staticLayer.height = 720;
    this.sprites = CAR_SPRITES.map((rows, i) => {
      const sprite = document.createElement('canvas');
      sprite.width = 48;
      sprite.height = 28;
      renderPixelArt(sprite.getContext('2d'), rows, carPalette(world.cars[i].color), 2);
      return sprite;
    });
    this.paintLandscape(this.staticLayer.getContext('2d'));
  }
  roadPath(ctx) {
    ctx.beginPath();
    this.track.points.forEach((p, index) => index ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath();
  }
  paintMesa(ctx, x, y, width, height, seed) {
    const r = seededRandom(seed);
    const points = [];
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2;
      const radius = 0.85 + r() * 0.25;
      points.push([Math.cos(a) * width * radius, Math.sin(a) * height * radius]);
    }
    ctx.save();
    ctx.translate(x, y);
    polygon(ctx, points.map(([px, py]) => [px + 15, py + 15]), '#744a38');
    for (let i = 0; i < 5; i++) {
      const scale = 1 - i * 0.14;
      polygon(ctx, points.map(([px, py]) => [px * scale, py * scale - i * 1.8]),
        ['#824d36', '#a85d3c', '#ca8050', '#d7975e', '#e5ae72'][i]);
    }
    ctx.restore();
  }
  paintLandscape(ctx) {
    const gradient = ctx.createLinearGradient(0, 100, 1000, 660);
    gradient.addColorStop(0, '#dfaf75');
    gradient.addColorStop(0.5, '#bd7b4e');
    gradient.addColorStop(1, '#9c603f');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1280, 720);
    const r = seededRandom(917);
    // Three sparse pixel ground tiles, cached once with all static scenery.
    for (let y = 100; y < 640; y += 24) {
      for (let x = 0; x < 1072; x += 24) {
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = 0.19;
        renderPixelArt(ctx, SAND_TILES[Math.floor(r() * 3)], [null, '#6f483b'], 3);
        ctx.restore();
      }
    }
    // Wind-carved contour lines echo the circuit's folded silhouette.
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = i % 2 ? '#e1a46a44' : '#774a3b22';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(734, 246, 184 + i * 22, 90 + i * 13, -0.38, 0, Math.PI * 2);
      ctx.stroke();
    }
    this.paintMesa(ctx, 741, 193, 128, 54, 17);
    this.paintMesa(ctx, 74, 512, 68, 93, 32);
    this.paintMesa(ctx, 1034, 185, 86, 51, 46);
    this.paintMesa(ctx, 348, 346, 100, 56, 91);
    // A narrow mineral pool lies inside the canyon's climbing S.
    polygon(ctx, [[620, 437], [680, 421], [747, 438], [824, 410], [896, 388],
      [932, 406], [924, 467], [870, 491], [777, 489], [693, 501], [637, 480]], '#704e3d');
    polygon(ctx, [[635, 443], [684, 434], [749, 450], [827, 422], [894, 401],
      [917, 414], [911, 458], [862, 479], [776, 475], [694, 487], [647, 470]], '#366967');
    for (let i = 0; i < 34; i++) {
      const x = 650 + r() * 250;
      const y = 441 + r() * 30;
      line(ctx, x, y, x + 9 + r() * 15, y, '#82b49a55', 2);
    }
    // Sand run-off, outside barriers and alternating painted curbs.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.roadPath(ctx);
    ctx.strokeStyle = '#744a3a';
    ctx.lineWidth = ROAD_WIDTH + 38;
    ctx.stroke();
    this.roadPath(ctx);
    ctx.strokeStyle = '#c59b71';
    ctx.lineWidth = ROAD_WIDTH + 26;
    ctx.stroke();
    this.roadPath(ctx);
    ctx.strokeStyle = '#493f38';
    ctx.lineWidth = ROAD_WIDTH + 17;
    ctx.stroke();
    this.roadPath(ctx);
    ctx.strokeStyle = '#f2dfb5';
    ctx.lineWidth = ROAD_WIDTH + 12;
    ctx.stroke();
    ctx.setLineDash([12, 12]);
    this.roadPath(ctx);
    ctx.strokeStyle = '#d85e43';
    ctx.stroke();
    ctx.setLineDash([]);
    this.roadPath(ctx);
    ctx.strokeStyle = '#182a30';
    ctx.lineWidth = ROAD_WIDTH + 2;
    ctx.stroke();
    this.roadPath(ctx);
    ctx.strokeStyle = C.asphalt;
    ctx.lineWidth = ROAD_WIDTH - 2;
    ctx.stroke();
    // Fine aggregate, confined to the road; never sampled during a frame.
    for (let i = 0; i < 9000; i++) {
      const p = this.track.sample(r() * this.track.length, (r() - 0.5) * 74);
      ctx.fillStyle = i % 2 ? '#d3d0b810' : '#080e1719';
      ctx.fillRect(p.x, p.y, 1 + r(), 1);
    }
    this.roadPath(ctx);
    ctx.setLineDash([15, 25]);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#c6cdb438';
    ctx.stroke();
    ctx.setLineDash([]);
    // Wear and previous race rubber follows the racing line.
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let s = 0; s <= this.track.length; s += 5) {
        const p = this.track.sample(s, -10 + i * 9 + Math.sin(s / 90) * 3);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = '#08141a20';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    this.paintBoostStrip(ctx);
    this.paintFinishLine(ctx);
    this.paintBrakeMarkers(ctx);
    for (let i = 0; i < 70; i++) {
      const x = 35 + r() * 1005;
      const y = 125 + r() * 490;
      if (this.track.nearest(x, y).distance < 72) continue;
      ctx.save();
      ctx.translate(x, y);
      renderPixelArt(ctx, CACTUS, [null, '#3d5040', '#745244', '#718357'], 1.4 + r() * 0.7);
      ctx.restore();
    }
    this.paintGrandstand(ctx, 620, 638, 360);
    this.paintGrandstand(ctx, 300, 118, 190);
    // Infield race identity and turn names are part of the environment.
    ctx.save();
    ctx.translate(310, 298);
    ctx.rotate(-0.1);
    text(ctx, 'COPPER', 0, 0, 29, '#f9d59a', 900, 'center');
    text(ctx, 'CANYON', 0, 28, 29, '#f9d59a', 900, 'center');
    text(ctx, 'MOTOR CLUB  /  06', 0, 47, 10, '#593d32', 800, 'center');
    ctx.restore();
    text(ctx, '01  /  THE HOOK', 924, 226, 11, '#5d3f35', 800, 'center');
    text(ctx, '02  /  COPPER S', 635, 284, 10, '#f5cf92', 800, 'center');
    text(ctx, '03 / QUARRY', 275, 510, 11, '#f6ce91', 800, 'center');
    text(ctx, 'BRAKE  →  ROTATE  →  RELEASE', 767, 461, 11, '#a6c4aa', 800, 'center');
  }
  paintGrandstand(ctx, x, y, width) {
    ctx.fillStyle = '#443e38';
    ctx.fillRect(x - width / 2, y - 15, width, 30);
    for (let row = 0; row < 3; row++) {
      line(ctx, x - width / 2, y - 11 + row * 9, x + width / 2, y - 11 + row * 9, '#a4a68e', 2);
      for (let col = 0; col < width / 7; col++) {
        ctx.fillStyle = [C.orange, C.mint, C.light, '#7ba9ba'][(row + col) % 4];
        ctx.fillRect(x - width / 2 + 5 + col * 7, y - 10 + row * 9, 3, 4);
      }
    }
  }
  paintBoostStrip(ctx) {
    const track = this.track;
    for (let s = track.boost.start; s < track.boost.end; s += 9) {
      const p = track.sample(s);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = '#237a79';
      ctx.fillRect(-3, -34, 6, 68);
      ctx.fillStyle = s % 3 ? '#65f4d080' : '#d4f9a180';
      ctx.fillRect(-3, -34, 2, 68);
      ctx.restore();
    }
    for (let s = 125; s < 210; s += 30) {
      const p = track.sample(s);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.strokeStyle = '#9bffe4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-8, -17);
      ctx.lineTo(4, 0);
      ctx.lineTo(-8, 17);
      ctx.stroke();
      ctx.restore();
    }
    text(ctx, 'CHARGE STRIP >>>', 758, 627, 10, '#d8f4c7', 800, 'center');
  }
  paintFinishLine(ctx) {
    const p = this.track.sample(0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    for (let col = 0; col < 3; col++) {
      for (let row = 0; row < 12; row++) {
        ctx.fillStyle = (row + col) % 2 ? '#13242b' : '#fff2ce';
        ctx.fillRect(-9 + col * 6, -40 + row * 6.8, 6, 6.8);
      }
    }
    for (let id = 0; id < 6; id++) {
      const x = -34 - Math.floor(id / 2) * 44;
      const y = id % 2 ? 16 : -16;
      ctx.strokeStyle = '#f3dfaf88';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 18, y - 12, 36, 24);
    }
    // A finish gantry with a checkered board and solid posts, above the road.
    ctx.fillStyle = '#1d3038';
    ctx.fillRect(-12, -70, 24, 15);
    ctx.fillRect(-7, -57, 5, 12);
    ctx.fillRect(-7, 45, 5, 12);
    ctx.restore();
    panel(ctx, 540, 483, 120, 27, '#172a32', 3);
    text(ctx, 'START / FINISH', 600, 501, 11, C.light, 800, 'center');
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? C.light : C.ink;
      ctx.fillRect(542 + i * 19.5, 480, 19, 3);
    }
  }
  paintBrakeMarkers(ctx) {
    for (const [zone, distance] of [300, 1000, 1510, 1930].entries()) {
      for (let i = 0; i < 3; i++) {
        const p = this.track.sample(distance - i * 26, -54);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = C.light;
        ctx.fillRect(-8, -5, 16, 10);
        text(ctx, String(i + 1), 0, 3, 9, C.ink, 800, 'center');
        ctx.restore();
      }
      const p = this.track.sample(distance, -68);
      panel(ctx, p.x - 21, p.y - 9, 42, 17, '#763e32', 2);
      text(ctx, 'BRAKE', p.x, p.y + 3, 9, '#ffe6bc', 800, 'center');
    }
    for (let s = 300; s < this.track.length; s += 400) {
      const p = this.track.sample(s, 31);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      text(ctx, '› ›', 0, 4, 16, '#e9e1b270', 700, 'center');
      ctx.restore();
    }
  }
  drawEffects(ctx, world) {
    for (const mark of world.skids) {
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.angle);
      ctx.globalAlpha = 0.48 * (1 - mark.age / 14);
      ctx.fillStyle = '#0a131b';
      ctx.fillRect(-16, -9, 8, 3);
      ctx.fillRect(-16, 7, 8, 3);
      ctx.restore();
    }
    for (const p of world.particles) {
      const t = p.age / p.life;
      ctx.globalAlpha = (1 - t) * (p.type === 'smoke' ? 0.48 : 0.9);
      if (p.type === 'spark') {
        line(ctx, p.x, p.y, p.x - p.vx * 0.17, p.y - p.vy * 0.17, '#ffdd87', 2);
      } else {
        ctx.fillStyle = p.type === 'dust' ? '#eac189' : '#deeadc';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + t * 1.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  drawCar(ctx, car, world, labels = true) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Player halo, a sharp white roof stripe and four separated tyres stay readable.
    if (car.id === 0) {
      ctx.fillStyle = '#65f4d023';
      ctx.beginPath();
      ctx.ellipse(0, 0, 25, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#00000050';
    ctx.fillRect(-16, -7, 34, 20);
    if (car.boost > 0) {
      polygon(ctx, [[-16, -5], [-36 - Math.sin(world.tick) * 7, 0], [-16, 5]], '#67f5d3');
      polygon(ctx, [[-16, -2], [-26, 0], [-16, 2]], '#fff4c5');
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.sprites[car.model], -20, -12, 40, 24);
    ctx.restore();
    if (labels && car.id === 0) {
      panel(ctx, car.x - 19, car.y - 42, 38, 18, C.mint, 3);
      text(ctx, 'YOU', car.x, car.y - 29, 10, C.ink, 900, 'center');
      polygon(ctx, [[car.x - 4, car.y - 24], [car.x + 4, car.y - 24], [car.x, car.y - 20]], C.mint);
    }
  }
  drawMiniMap(ctx, world) {
    panel(ctx, 1090, 411, 170, 125, '#0d1b24');
    text(ctx, 'CIRCUIT / 2.28 KM', 1103, 433, 10, '#a6b7b7', 800);
    ctx.save();
    ctx.translate(1076, 421);
    ctx.scale(0.16, 0.16);
    ctx.translate(0, -20);
    this.roadPath(ctx);
    ctx.strokeStyle = '#567276';
    ctx.lineWidth = 16;
    ctx.stroke();
    for (const car of [...world.cars].reverse()) {
      ctx.fillStyle = car.color;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(car.x, car.y, car.id === 0 ? 24 : 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  drawApexCamera(ctx, world) {
    const player = world.cars[0];
    panel(ctx, 1090, 548, 170, 91, '#0a1820');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(1093, 551, 164, 85, 6);
    ctx.clip();
    ctx.translate(1175, 600);
    ctx.scale(2, 2);
    ctx.rotate(-player.velocityAngle);
    ctx.translate(-player.x, -player.y);
    ctx.drawImage(this.staticLayer, 0, 0);
    this.drawEffects(ctx, world);
    for (const car of world.cars) this.drawCar(ctx, car, world, false);
    ctx.restore();
    panel(ctx, 1097, 553, 98, 16, '#10252ed9', 2);
    text(ctx, 'LIVE / APEX CAM', 1103, 565, 9, C.mint, 800);
  }
  drawHUD(ctx, world) {
    const player = world.cars[0];
    // Separate timing strip and right rail keep the entire road clear.
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, 0, 1280, 104);
    ctx.fillRect(1072, 104, 208, 616);
    ctx.fillRect(0, 650, 1280, 70);
    ctx.fillStyle = C.orange;
    ctx.fillRect(26, 24, 5, 54);
    text(ctx, 'COPPER CANYON', 46, 49, 29, C.light, 900);
    text(ctx, 'CIRCUIT 06   /   DESERT SPRINT', 48, 75, 11, '#93a9aa', 700);
    line(ctx, 412, 25, 412, 80, '#3d5054');
    text(ctx, `LAP ${player.lap}/${LAPS}`, 440, 65, 32, C.light, 900);
    text(ctx, world.mode === 'finished' ? 'COMPLETE' : 'THREE LAPS. ONE WAY OUT.', 442, 85, 9, '#8fa5a8', 700);
    text(ctx, ordinal(player.rank), 700, 65, 40, C.mint, 900);
    text(ctx, '/ 6', 772, 65, 22, '#8fa5a8', 500);
    text(ctx, 'POSITION', 702, 85, 9, '#8fa5a8', 800);
    text(ctx, 'TOTAL TIME', 878, 35, 10, '#8fa5a8', 700);
    text(ctx, formatTime(player.finished ? player.finishTime : world.elapsed), 876, 68, 28, C.light, 700);
    panel(ctx, 1090, 26, 170, 52, '#24353f');
    text(ctx, world.paused ? 'PAUSED' : world.mode === 'countdown' ? 'FORMATION / 06' : 'RACE CONTROL', 1175, 47, 12, C.light, 800, 'center');
    text(ctx, 'P  PAUSE    R  RESTART', 1175, 66, 9, '#a1b5b6', 700, 'center');
    text(ctx, 'RUNNING ORDER', 1093, 141, 11, '#9ab0b1', 800);
    (world.order || world.cars).forEach((car, index) => {
      const y = 162 + index * 38;
      if (car.id === 0) panel(ctx, 1089, y - 3, 173, 33, '#23453f', 4);
      text(ctx, String(index + 1).padStart(2, '0'), 1099, y + 18, 16, car.id === 0 ? C.mint : '#7e999e', 800);
      ctx.save();
      ctx.translate(1140, y + 11);
      ctx.drawImage(this.sprites[car.model], -12, -7, 25, 15);
      ctx.restore();
      text(ctx, car.name, 1160, y + 12, 11, car.color, 800);
      const gap = Math.max(0, (world.order?.[0]?.progress || 0) - car.progress) / 150;
      text(ctx, car.finished ? 'FINISHED' : index === 0 ? 'LEADER' : `+${gap.toFixed(2)}`, 1160, y + 24, 9, '#8eaaac', 700);
    });
    this.drawMiniMap(ctx, world);
    this.drawApexCamera(ctx, world);
    const speed = Math.round(player.speed * 1.22);
    text(ctx, String(speed).padStart(3, '0'), 30, 700, 45, player.boost ? C.mint : C.light, 900);
    text(ctx, 'KM/H', 127, 698, 12, '#9aafb0', 800);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = i < speed / 16 ? (i > 15 ? C.orange : C.mint) : '#2c4049';
      ctx.fillRect(189 + i * 6, 677, 3, 23);
    }
    text(ctx, 'CHARGE STRIP', 335, 673, 9, '#8fa5a8', 800);
    panel(ctx, 335, 682, 146, 9, '#2f424a', 2);
    panel(ctx, 335, 682, Math.max(2, player.energy * 146), 9, C.mint, 2);
    text(ctx, player.boost ? 'BOOST ACTIVE' : 'HIT THE TEAL STRIP', 335, 707, 9, player.boost ? C.mint : '#8fa5a8', 800);
    text(ctx, 'CURRENT LAP', 537, 673, 9, '#8fa5a8', 800);
    text(ctx, formatTime(player.finished ? player.lapTimes.at(-1) : world.elapsed - player.lapStart), 535, 700, 23, C.light, 700);
    text(ctx, 'BEST LAP', 709, 673, 9, '#8fa5a8', 800);
    text(ctx, player.lapTimes.length ? formatTime(Math.min(...player.lapTimes)) : '— — : — —', 707, 700, 23, C.light, 700);
    text(ctx, '↑ / WASD  DRIVE     ↓ BRAKE', 887, 679, 10, '#a4b5b5', 700);
    text(ctx, 'SPACE  DRIFT     M  SOUND', 887, 701, 10, '#a4b5b5', 700);
    text(ctx, player.offroad ? 'OFF TRACK / SLOW' : player.drift > 0.4 ? 'ROTATING / DRIFT' : 'GRIP / READY', 1175, 687, 11,
      player.offroad ? C.orange : C.mint, 800, 'center');
  }
  drawCountdown(ctx, world) {
    const count = Math.min(3, Math.ceil(world.countdown / 2));
    panel(ctx, 675, 112, 270, 69, '#142630f2', 7);
    text(ctx, 'HOLD THE GRID', 810, 131, 10, '#9fb1af', 800, 'center');
    for (let i = 0; i < 3; i++) {
      const active = i >= count - 1;
      ctx.fillStyle = active ? '#ff634d' : '#3b494b';
      ctx.shadowColor = '#ff674f';
      ctx.shadowBlur = active ? 16 : 0;
      ctx.beginPath();
      ctx.arc(768 + i * 42, 154, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    panel(ctx, 655, 191, 310, 34, '#13252cdd', 5);
    text(ctx, `START IN ${count}   /   HOLD ↑ TO LAUNCH`, 810, 213, 13, C.light, 800, 'center');
  }
  drawTitle(ctx) {
    ctx.fillStyle = '#08151dc9';
    ctx.fillRect(0, 104, 1072, 546);
    panel(ctx, 330, 200, 620, 352, '#142630f5', 12);
    text(ctx, 'THE CANYON IS YOURS.', 640, 247, 12, C.mint, 800, 'center');
    text(ctx, 'COPPER', 640, 313, 68, C.light, 900, 'center');
    text(ctx, 'CANYON', 640, 378, 68, C.light, 900, 'center');
    text(ctx, 'SIX DRIVERS  /  THREE LAPS  /  NO EASY CORNERS', 640, 411, 12, '#97afae', 700, 'center');
    text(ctx, 'Brake before the bend. Rotate with SPACE. Chase the teal strip.', 640, 442, 12, C.light, 500, 'center');
    panel(ctx, 485, 470, 310, 48, C.mint, 5);
    text(ctx, 'ENTER THE GRID  →', 640, 501, 18, C.ink, 900, 'center');
    text(ctx, 'ENTER / CLICK TO RACE', 640, 538, 10, '#92a9aa', 700, 'center');
  }
  drawFinish(ctx, world) {
    const result = world.result();
    // Results float in the empty infield, leaving the actual finish line visible.
    panel(ctx, 608, 123, 423, 279, '#112630f5', 10);
    ctx.fillStyle = C.mint;
    ctx.fillRect(608, 123, 6, 279);
    text(ctx, 'CHEQUERED FLAG', 634, 154, 12, C.mint, 800);
    text(ctx, `${ordinal(result.position).toUpperCase()} / 6`, 632, 217, 53, C.light, 900);
    text(ctx, result.position === 1 ? 'CANYON CONQUERED.' : 'EVERY CORNER COUNTS.', 635, 243, 15, C.light, 800);
    line(ctx, 634, 258, 1007, 258, '#3f5c5d');
    text(ctx, 'TOTAL TIME', 635, 280, 10, '#95adad', 800);
    text(ctx, formatTime(result.time), 633, 313, 28, C.light, 800);
    text(ctx, 'FASTEST LAP', 824, 280, 10, '#95adad', 800);
    text(ctx, formatTime(result.bestLap), 822, 313, 28, C.light, 800);
    panel(ctx, 634, 338, 371, 42, C.mint, 4);
    text(ctx, 'RACE AGAIN   ↗   R', 820, 365, 15, C.ink, 900, 'center');
  }
  draw(world) {
    const ctx = this.ctx;
    const player = world.cars[0];
    ctx.clearRect(0, 0, 1280, 720);
    ctx.save();
    // Small speed-dependent framing preserves the recognisable whole circuit.
    const zoom = 1 + Math.min(0.018, player.speed * 0.00008);
    const shake = player.scrape > 0 ? Math.sin(world.tick * 8) * 1.3 : 0;
    ctx.translate(536 + shake, 365);
    ctx.scale(zoom, zoom);
    ctx.translate(-536 - (player.x - 536) * 0.008, -365 - (player.y - 365) * 0.008);
    ctx.drawImage(this.staticLayer, 0, 0);
    this.drawEffects(ctx, world);
    for (const car of [...world.cars].reverse()) this.drawCar(ctx, car, world);
    ctx.restore();
    if (player.speed > 105 && world.mode === 'racing') {
      for (let i = 0; i < 12; i++) {
        const phase = (world.tick * 13 + i * 83) % 1000;
        const y = 136 + (i * 47) % 490;
        line(ctx, 24 + phase, y, 44 + phase, y + 2, '#fff2cf35', 1);
      }
    }
    this.drawHUD(ctx, world);
    if (world.mode === 'countdown') this.drawCountdown(ctx, world);
    if (world.mode === 'title') this.drawTitle(ctx);
    if (world.mode === 'finished') this.drawFinish(ctx, world);
    if (world.messageTime > 0 && world.mode === 'racing') {
      panel(ctx, 449, 117, 205, 49, '#142630ee', 5);
      text(ctx, world.message, 551, 151, 27, C.mint, 900, 'center');
    }
    if (world.paused) {
      ctx.fillStyle = '#0b1c26aa';
      ctx.fillRect(0, 104, 1072, 546);
      panel(ctx, 386, 295, 300, 132, '#142630f5');
      text(ctx, 'PAUSED', 536, 349, 37, C.light, 900, 'center');
      text(ctx, 'P / CLICK TO RESUME', 536, 390, 12, C.mint, 800, 'center');
    }
  }
}
