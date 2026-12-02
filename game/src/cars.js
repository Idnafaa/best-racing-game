// Car physics and rival AI. A car is a point with a heading and a velocity that
// only partly follows the nose, so braking late, drifting with the handbrake and
// cutting onto the grass all behave the way a player expects.

import { CAR } from './config.js';

export class Car {
  constructor(track, startIndex, lateral, color, name, isPlayer) {
    const p = track.pointAt(startIndex);
    const ang = track.angleAt(startIndex);
    this.x = p[0] - Math.sin(ang) * lateral;
    this.y = p[1] + Math.cos(ang) * lateral;
    this.angle = ang;
    this.vx = 0;
    this.vy = 0;
    this.color = color;
    this.name = name;
    this.isPlayer = isPlayer;
    this.trackIndex = startIndex;
    this.progress = 0;        // samples of road covered, unwrapped
    this.lastIndex = startIndex;
    this.lap = 1;
    this.finished = false;
    this.finishTime = null;
    this.offTrack = false;
    this.slip = 0;            // visual drift amount, -1..1
    this.skill = 1;
    this.pace = 1;
    this.laneOffset = lateral;
  }

  get speed() { return Math.hypot(this.vx, this.vy); }
  get forwardSpeed() { return this.vx * Math.cos(this.angle) + this.vy * Math.sin(this.angle); }
  get speedKmh() { return Math.round(this.speed * 0.62); }

  step(dt, control, track, raceTime) {
    const near = track.nearest(this.x, this.y, this.trackIndex);
    this.trackIndex = near.index;
    this.offTrack = !track.isOnTrack(near.distance);

    // Unwrap progress around the loop.
    const n = track.points.length;
    let delta = near.index - this.lastIndex;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    if (Math.abs(delta) < 40) this.progress += delta;
    this.lastIndex = near.index;

    const fwd = this.forwardSpeed;
    const steerAuthority = Math.min(1, Math.abs(fwd) / 60) * (fwd < 0 ? -1 : 1);
    this.angle += control.steer * CAR.steerRate * steerAuthority * dt * (this.offTrack ? 0.8 : 1);

    const nx = Math.cos(this.angle);
    const ny = Math.sin(this.angle);
    let fx = this.vx * nx + this.vy * ny;
    let fy = -this.vx * ny + this.vy * nx; // lateral component in car space (y = sideways)
    let forward = fx;
    let side = fy;

    if (control.throttle) forward += CAR.accel * (this.isPlayer ? 1 : this.pace) * dt;
    if (control.brake) {
      if (forward > 12) forward -= CAR.brake * dt;
      else forward = Math.max(-CAR.maxReverse, forward - CAR.reverse * dt);
    }
    const grip = control.handbrake ? CAR.driftGrip : CAR.grip;
    side -= side * Math.min(1, grip * dt);
    this.slip = Math.max(-1, Math.min(1, side / 90));

    forward -= forward * CAR.drag * dt * 0.12;
    forward -= Math.sign(forward) * Math.min(Math.abs(forward), CAR.rollDrag * dt);
    const cap = this.offTrack ? CAR.offTrackMax : CAR.maxSpeed * (this.isPlayer ? 1 : this.pace);
    if (forward > cap) forward -= (forward - cap) * Math.min(1, (this.offTrack ? CAR.offTrackDrag : 0.6) * dt);
    if (this.offTrack) forward -= forward * 0.55 * dt;

    this.vx = nx * forward - ny * side;
    this.vy = ny * forward + nx * side;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.raceTime = raceTime;
  }
}

/** Simple, fair rival AI: aim at a point ahead on the racing line, brake for corners. */
export function rivalControls(car, track) {
  const lookAhead = 7 + Math.round(car.speed / 9);
  const targetIndex = car.trackIndex + lookAhead;
  const tp = track.pointAt(targetIndex);
  const ang = track.angleAt(targetIndex);
  const tx = tp[0] - Math.sin(ang) * car.laneOffset;
  const ty = tp[1] + Math.cos(ang) * car.laneOffset;
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Corner speed from the bend ahead, floored so the hairpin is taken slowly
  // but never braked to a standstill (braking at crawl speed reverses the car).
  const bend = Math.abs(angleDiff(track.angleAt(car.trackIndex + 26), track.angleAt(car.trackIndex + 4)));
  const cornerSpeed = Math.max(88, 300 - bend * 235) * car.skill;
  const throttle = car.forwardSpeed < cornerSpeed ? 1 : 0;
  const brake = car.forwardSpeed > cornerSpeed + 26 && car.forwardSpeed > 40 ? 1 : 0;
  return { throttle, brake, steer, handbrake: false };
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Soft car-to-car collision: overlapping cars push apart and trade a little speed. */
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 24;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const damp = 0.97;
        a.vx *= damp; a.vy *= damp;
        b.vx *= damp; b.vy *= damp;
      }
    }
  }
}
