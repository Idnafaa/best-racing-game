// Circuit geometry: a closed Catmull-Rom loop through the control points, sampled
// evenly so every car can measure its distance to the road, its progress around
// the lap and which checkpoint comes next.

import { TRACK, TRACK_POINTS } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export class Track {
  constructor() {
    const pts = TRACK_POINTS;
    const raw = [];
    for (let i = 0; i < pts.length; i += 1) {
      const p0 = pts[(i + pts.length - 1) % pts.length];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const p3 = pts[(i + 2) % pts.length];
      for (let s = 0; s < 24; s += 1) raw.push(catmullRom(p0, p1, p2, p3, s / 24));
    }
    // Resample evenly by arc length.
    this.points = [];
    const lengths = [0];
    for (let i = 1; i <= raw.length; i += 1) {
      const a = raw[i - 1];
      const b = raw[i % raw.length];
      lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.length = lengths[lengths.length - 1];
    let cursor = 0;
    for (let n = 0; n < TRACK.samples; n += 1) {
      const target = (n / TRACK.samples) * this.length;
      while (cursor < raw.length - 1 && lengths[cursor + 1] < target) cursor += 1;
      const a = raw[cursor % raw.length];
      const b = raw[(cursor + 1) % raw.length];
      const span = Math.max(1e-6, lengths[cursor + 1] - lengths[cursor]);
      const f = (target - lengths[cursor]) / span;
      this.points.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    this.segment = this.length / TRACK.samples;
  }

  pointAt(index) {
    const n = this.points.length;
    return this.points[((index % n) + n) % n];
  }

  /** Tangent angle of the road at a sample index. */
  angleAt(index) {
    const a = this.pointAt(index - 2);
    const b = this.pointAt(index + 2);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  }

  /** Nearest sample to (x, y): returns { index, distance, lateral } (lateral is signed). */
  nearest(x, y, hint = -1) {
    const n = this.points.length;
    let best = -1;
    let bestD2 = Infinity;
    const scan = (i) => {
      const p = this.points[i];
      const d2 = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    };
    if (hint >= 0) {
      for (let o = -30; o <= 30; o += 1) scan(((hint + o) % n + n) % n);
      if (bestD2 > 90 * 90) { best = -1; bestD2 = Infinity; for (let i = 0; i < n; i += 1) scan(i); }
    } else {
      for (let i = 0; i < n; i += 1) scan(i);
    }
    const p = this.points[best];
    const ang = this.angleAt(best);
    const lateral = -(x - p[0]) * Math.sin(ang) + (y - p[1]) * Math.cos(ang);
    return { index: best, distance: Math.sqrt(bestD2), lateral };
  }

  isOnTrack(distance) {
    return distance <= TRACK.halfWidth;
  }
}
