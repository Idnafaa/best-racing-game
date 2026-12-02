// Deterministic screenshot scenes behind ?shot=start|play|end. Each scene runs
// the real race forward with the rival AI also driving the player's car, so the
// frame is a genuine moment of a race and the same scene always looks the same.

import { STEP } from './config.js';
import { PHASE_FINISHED, PHASE_RACING } from './race.js';
import { rivalControls } from './cars.js';

export function stageShot(name, race) {
  race.startRace();
  race.countdownT = 0;
  race.phase = PHASE_RACING;
  if (name !== 'play' && name !== 'end') return race;
  const seconds = name === 'play' ? 16 : 150;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    race.step(STEP, rivalControls(race.player, race.track));
    if (name === 'end' && race.phase === PHASE_FINISHED) break;
  }
  return race;
}
