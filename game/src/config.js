// Tuning, palette and the circuit layout for Ember Circuit GP.
// The world is a fixed 1280x720 logical area; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const RACE = {
  laps: 3,
  rivals: 5,
  countdown: 3.2,
};

/** Car physics, in logical pixels and seconds. */
export const CAR = {
  length: 30,
  width: 15,
  accel: 265,
  brake: 420,
  reverse: 90,
  drag: 0.55,
  rollDrag: 1.4,
  maxSpeed: 305,
  maxReverse: 70,
  steerRate: 2.65,      // radians per second at full lock, scaled by speed
  grip: 9.5,            // how fast velocity aligns with the nose (higher = grippier)
  driftGrip: 4.2,       // grip while the handbrake is held
  offTrackDrag: 3.4,
  offTrackMax: 95,
};

/** Control points of the Ember Circuit: a lumpy, memorable loop with a hairpin. */
export const TRACK_POINTS = [
  [215, 545], [215, 380], [250, 235], [385, 150], [560, 128],
  [700, 175], [760, 265], [880, 250], [1010, 165], [1085, 235],
  [1065, 375], [930, 420], [905, 520], [985, 590], [880, 640],
  [640, 620], [470, 648], [330, 625],
];

export const TRACK = {
  halfWidth: 46,
  samples: 720,
  kerb: 7,
};

export const RIVAL_NAMES = ['Vex', 'Moss', 'Pico', 'Sable', 'Junip'];
export const RIVAL_COLORS = ['#39c2d7', '#9ccc3c', '#b388ff', '#ffb74d', '#f06292'];
export const PLAYER_COLOR = '#ffcf3f';

export const PALETTE = {
  grass: '#2e5d33',
  grassDark: '#274f2c',
  asphalt: '#3c4048',
  asphaltEdge: '#565b66',
  kerbRed: '#d84a3a',
  kerbWhite: '#f2ede2',
  line: '#f5f2e8',
  sand: '#c9a86a',
  text: '#f4f1e6',
  muted: '#b9bfae',
  panel: 'rgba(12,16,10,0.72)',
  accent: '#ffcf3f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
