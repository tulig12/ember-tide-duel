// Ember & Tide — all tuning in one place.
// Health, damage, reach, speed, recovery, timer, meter gain.

const CV_W = 1280;
const CV_H = 720;
const GROUND_Y = 596;          // feet line of both fighters on the pier
const STAGE_LEFT = 64;         // pier edge, left
const STAGE_RIGHT = 1216;      // pier edge, right
const ROUND_TIME = 60;         // seconds per round
const MAX_HEALTH = 100;
const MAX_METER = 100;
const ROUNDS_TO_WIN = 2;

const GRAVITY = 0.85;
const HITSTOP_JAB = 3;         // frames the action freezes on a jab
const HITSTOP_HEAVY = 7;
const HITSTOP_SUPER = 12;
const BLOCK_CHIP = 0.12;       // fraction of damage that leaks through a block
const BUFFER_FRAMES = 6;       // input buffer: 100 ms at 60 Hz
const PROJECTILE_METER_COST = 25;
const SUPER_METER_COST = 100;

// Meter gained by the attacker on a hit, and by the defender when blocking.
const METER_ON_HIT = 7;
const METER_ON_BLOCK = 10;
const METER_ON_TAKE_HIT = 4;

// Fighter body sizes (hurtbox), in pixels.
const FIGHTER_SIZE = {
  ash:  { w: 78, h: 168, walk: 2.7, jumpV: -15.2, dashV: 11, color: '#ff5a2a', dark: '#a32e12', light: '#ffb347', skin: '#e8b48a', name: 'ASH KADE',    title: 'THE EMBER SMITH' },
  mara: { w: 58, h: 176, walk: 3.5, jumpV: -16.8, dashV: 13, color: '#19c8b8', dark: '#0a6e68', light: '#7ff5e6', skin: '#d9a06f', name: 'BRINE MARA',  title: 'THE TIDE FISHER' },
};

const WINNER_LINES = {
  ash:  'ASH LIGHTS THE LANTERN',
  mara: 'BRINE KEEPS THE PIER',
};
