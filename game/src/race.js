// Race state: grid, countdown, lap counting from unwrapped progress, live
// positions, lap times and the final classification.

import { PLAYER_COLOR, RACE, RIVAL_COLORS, RIVAL_NAMES } from './config.js';
import { Car, collideCars, rivalControls } from './cars.js';

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

export class Race {
  constructor(track) {
    this.track = track;
    this.reset();
  }

  reset() {
    const start = 8; // a sample just past the start line sample 0
    this.cars = [];
    const lanes = [-22, 22];
    // Player on the front row, rivals behind in two columns.
    this.player = new Car(this.track, start, lanes[0], PLAYER_COLOR, 'You', true);
    this.cars.push(this.player);
    for (let i = 0; i < RACE.rivals; i += 1) {
      const row = Math.floor(i / 2) + 1;
      const car = new Car(this.track, start - row * 9, lanes[i % 2], RIVAL_COLORS[i], RIVAL_NAMES[i], false);
      car.skill = 0.9 + (i % 5) * 0.035;
      car.pace = 0.94 + (i % 5) * 0.022;
      car.laneOffset = [-19, 17, -6, 21, 3][i];
      this.cars.push(car);
    }
    this.phase = PHASE_TITLE;
    this.countdownT = 0;
    this.time = 0;
    this.lapStart = 0;
    this.currentLapTime = 0;
    this.lastLapTime = null;
    this.bestLapTime = null;
    this.lapTimes = [];
    this.playerLap = 1;
    this.message = '';
    this.messageT = 0;
  }

  startRace() {
    this.reset();
    this.phase = PHASE_COUNTDOWN;
    this.countdownT = RACE.countdown;
  }

  get countdownNumber() {
    if (this.phase !== PHASE_COUNTDOWN) return 0;
    return Math.max(1, Math.ceil(this.countdownT - 0.2));
  }

  /** Live running order, best first. */
  standings() {
    return [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  playerPosition() {
    return this.standings().indexOf(this.player) + 1;
  }

  step(dt, playerControls) {
    if (this.messageT > 0) this.messageT -= dt;
    if (this.phase === PHASE_COUNTDOWN) {
      this.countdownT -= dt;
      if (this.countdownT <= 0) {
        this.phase = PHASE_RACING;
        this.time = 0;
        this.lapStart = 0;
      }
      return;
    }
    if (this.phase !== PHASE_RACING) return;
    this.time += dt;
    this.currentLapTime = this.time - this.lapStart;

    for (const car of this.cars) {
      if (car.finished) {
        car.step(dt, rivalControls(car, this.track), this.track, this.time);
        continue;
      }
      const controls = car.isPlayer ? playerControls : rivalControls(car, this.track);
      const before = Math.floor(car.progress / this.track.points.length);
      car.step(dt, controls, this.track, this.time);
      const after = Math.floor(car.progress / this.track.points.length);
      if (after > before) {
        car.lap = after + 1;
        if (car.isPlayer) this.onPlayerLap();
        if (car.lap > RACE.laps) {
          car.finished = true;
          car.finishTime = this.time;
          if (car.isPlayer) this.phase = PHASE_FINISHED;
        }
      }
    }
    collideCars(this.cars);
  }

  onPlayerLap() {
    const t = this.currentLapTime;
    this.lapTimes.push(t);
    this.lastLapTime = t;
    if (this.bestLapTime === null || t < this.bestLapTime) this.bestLapTime = t;
    this.lapStart = this.time;
    this.playerLap = Math.min(RACE.laps, this.playerLap + 1);
    if (this.playerLap === RACE.laps) {
      this.message = 'Final lap!';
      this.messageT = 2.2;
    } else {
      this.message = `Lap ${this.playerLap}`;
      this.messageT = 1.6;
    }
  }
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '--:--.0';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
