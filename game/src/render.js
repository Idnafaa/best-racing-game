// Rendering: the whole Ember Circuit from above — grass, sand traps, kerbs, the
// chequered start line — plus the cars, the HUD (speed, lap, position, times)
// and the title, countdown and results screens.

import { FIELD, PALETTE, RACE, TRACK } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACING, PHASE_TITLE, formatTime } from './race.js';

export function drawTrack(ctx, track) {
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Mown stripes and a few trees / tyre stacks for character.
  ctx.fillStyle = PALETTE.grassDark;
  for (let x = 0; x < FIELD.width; x += 128) ctx.fillRect(x, 0, 64, FIELD.height);
  drawSand(ctx, track, 300);
  drawSand(ctx, track, 90);
  strokePath(ctx, track, TRACK.halfWidth + TRACK.kerb, PALETTE.kerbWhite);
  strokePath(ctx, track, TRACK.halfWidth + 3, PALETTE.kerbRed);
  strokePath(ctx, track, TRACK.halfWidth, PALETTE.asphalt);
  // Centre dashes.
  ctx.strokeStyle = 'rgba(245,242,232,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 26]);
  pathOf(ctx, track);
  ctx.stroke();
  ctx.setLineDash([]);
  // Start / finish line: chequered band across the road at sample 0.
  const p = track.pointAt(0);
  const ang = track.angleAt(0);
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate(ang);
  const rows = 6;
  const cell = (TRACK.halfWidth * 2) / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#f5f2e8';
      ctx.fillRect(-cell + c * cell, -TRACK.halfWidth + r * cell, cell, cell);
    }
  }
  ctx.restore();
  drawTrees(ctx);
}

function pathOf(ctx, track) {
  ctx.beginPath();
  track.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
}

function strokePath(ctx, track, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 2;
  ctx.lineJoin = 'round';
  pathOf(ctx, track);
  ctx.stroke();
}

function drawSand(ctx, track, index) {
  const p = track.pointAt(index);
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(p[0], p[1], 74, 46, track.angleAt(index), 0, Math.PI * 2);
  ctx.fill();
}

const TREES = [[90, 90], [640, 330], [420, 430], [1150, 470], [180, 130], [760, 560], [1120, 90], [520, 90]];
function drawTrees(ctx) {
  for (const [x, y] of TREES) {
    ctx.fillStyle = '#1d4023';
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#35703d';
    ctx.beginPath(); ctx.arc(x - 4, y - 4, 11, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawCar(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  if (car.slip > 0.25 || car.slip < -0.25) {
    ctx.fillStyle = 'rgba(230,225,210,0.35)';
    ctx.beginPath(); ctx.arc(-14, 6, 7, 0, Math.PI * 2); ctx.arc(-14, -6, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, -14, -6, 30, 15, 5); ctx.fill();
  ctx.fillStyle = car.color;
  roundRect(ctx, -15, -7.5, 30, 15, 5); ctx.fill();
  ctx.fillStyle = '#20242c';
  roundRect(ctx, -3, -5.5, 10, 11, 3); ctx.fill();
  ctx.fillStyle = '#e8f4ff';
  roundRect(ctx, 8, -5, 4, 10, 2); ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.fillRect(-13, -9, 7, 3); ctx.fillRect(-13, 6, 7, 3);
  ctx.fillRect(7, -9, 7, 3); ctx.fillRect(7, 6, 7, 3);
  if (isPlayer) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(5, -10); ctx.lineTo(-5, -10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawScene(ctx, race, track) {
  drawTrack(ctx, track);
  const ordered = [...race.cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  for (const car of ordered) drawCar(ctx, car, car.isPlayer);
  drawHud(ctx, race);
  if (race.phase === PHASE_TITLE) drawTitle(ctx);
  if (race.phase === PHASE_COUNTDOWN) drawCountdown(ctx, race);
  if (race.phase === PHASE_FINISHED) drawResults(ctx, race);
  if (race.phase === PHASE_RACING && race.messageT > 0) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '700 40px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(race.message, FIELD.width / 2, 96);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
}

function drawHud(ctx, race) {
  const player = race.player;
  ctx.textAlign = 'left';
  panel(ctx, 16, 14, 252, 96);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, RACE.laps)}/${RACE.laps}`, 30, 52);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(`POS ${race.playerPosition()} / ${race.cars.length}`, 30, 82);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillText(player.offTrack ? 'OFF TRACK — slow!' : 'Ember Circuit', 132, 82);

  panel(ctx, FIELD.width - 268, 14, 252, 96);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText(`${player.speedKmh} km/h`, FIELD.width - 30, 54);
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`time ${formatTime(race.time)}  lap ${formatTime(race.currentLapTime)}`, FIELD.width - 30, 82);
  if (race.bestLapTime !== null) ctx.fillText(`best ${formatTime(race.bestLapTime)}`, FIELD.width - 30, 100 - 0);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244,241,230,0.85)';
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillText('Arrows / WASD drive · Space handbrake · R restart', 16, FIELD.height - 14);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8,10,6,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('EMBER CIRCUIT GP', FIELD.width / 2, 268);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText('Three laps. Five rivals. One hairpin that bites.', FIELD.width / 2, 308);
  ctx.fillText('Brake early for the corners, feather the grass, drift with Space.', FIELD.width / 2, 340);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER to race', FIELD.width / 2, 402);
}

function drawCountdown(ctx, race) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 110px system-ui, sans-serif';
  ctx.fillText(race.countdownT > 0.2 ? String(race.countdownNumber) : 'GO!', FIELD.width / 2, 200);
}

function drawResults(ctx, race) {
  panel(ctx, FIELD.width / 2 - 250, 150, 500, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.fillText('FINISH', FIELD.width / 2, 205);
  ctx.font = '600 20px system-ui, sans-serif';
  race.standings().forEach((car, i) => {
    ctx.fillStyle = car.isPlayer ? PALETTE.accent : PALETTE.text;
    const label = car.finishTime !== null ? formatTime(car.finishTime) : '—';
    ctx.fillText(`${i + 1}.  ${car.name}   ${label}`, FIELD.width / 2, 252 + i * 34);
  });
  ctx.fillStyle = PALETTE.text;
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText(`Your best lap: ${formatTime(race.bestLapTime)}`, FIELD.width / 2, 252 + 6 * 34 + 12);
  ctx.fillText('Press R or ENTER to race again', FIELD.width / 2, 252 + 6 * 34 + 42);
}
