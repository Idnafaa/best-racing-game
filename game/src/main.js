// Entry point: canvas setup, the fixed-step race loop, keyboard handling for
// starting and restarting, and the ?shot= staging used for screenshots.

import { FIELD, STEP } from './config.js';
import { Input } from './input.js';
import { Race, PHASE_FINISHED, PHASE_TITLE } from './race.js';
import { rivalControls } from './cars.js';
import { Track } from './track.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', fitCanvas);
fitCanvas();

const track = new Track();
const race = new Race(track);
const input = new Input();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot, race);
window.__emberRace = race;

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    if (race.phase === PHASE_TITLE && (input.pressed('Enter') || input.pressed('Space'))) race.startRace();
    else if (race.phase === PHASE_FINISHED && (input.pressed('KeyR') || input.pressed('Enter'))) race.startRace();
    else if (input.pressed('KeyR') && race.phase !== PHASE_TITLE) race.startRace();
    race.step(STEP, shot ? rivalControls(race.player, track) : input.controls());
  }
  input.endFrame();

  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.width / FIELD.width, 0, 0);
  // Keep the 1280x720 field fully visible: scale by width and centre vertically if needed.
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  drawScene(ctx, race, track);
  status.textContent = `Lap ${race.player.lap} of 3, position ${race.playerPosition()}, ${race.player.speedKmh} kilometres per hour`;
}
requestAnimationFrame(frame);
