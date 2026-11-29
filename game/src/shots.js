// Deterministic screenshot staging: ?shot=cover|menu|super|ko puts the
// game in the exact state for each screenshot (fixed seed, fixed positions,
// fixed health), so the shots are reproducible. The staged frame is frozen
// so the screenshot never depends on timing.

function applyShotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return;
  applyShot(shot);
}

function applyShot(name) {
  Game.shot = name;
  Game.shotFreeze = true;
  Game.paused = false;
  rng.seed(20261129);
  particles.length = 0;
  floaters.length = 0;

  if (name === 'menu') {
    Game.mode = 'title';
    Game.lit = false;
    // A living fight behind the title: Ash mid-swing, Mara blocking.
    Game.attract1 = makeAttractFighter('p1', 'ash', 480, 1);
    Game.attract2 = makeAttractFighter('p2', 'mara', 640, -1);
    Game.attract1.state = STATE.ATTACK;
    Game.attract1.attack = 'heavy';
    Game.attract1.stateFrame = 15;
    Game.attract2.state = STATE.BLOCK;
    Game.attract2.blocking = true;
    spawnSparks(600, 470, '#ff5a2a', 12, 1.2);
    Game.frame = 240;
    return;
  }

  Game.newFighters();

  if (name === 'cover') {
    Game.mode = 'fight';
    Game.round = 2;
    Game.p1.rounds = 1;
    Game.p2.rounds = 0;
    Game.p1.health = 68;
    Game.p2.health = 61;
    Game.p1.meter = 55;
    Game.p2.meter = 80;
    Game.timerFrames = 42 * 60;
    Game.timerSeconds = 42;
    Game.intro = 0;
    Game.introText = '';
    // Both fighters attacking at once, close in.
    Game.p1.x = 545; Game.p1.y = GROUND_Y; Game.p1.facing = 1;
    Game.p1.state = STATE.ATTACK; Game.p1.attack = 'heavy'; Game.p1.stateFrame = 16;
    Game.p2.x = 690; Game.p2.y = GROUND_Y; Game.p2.facing = -1;
    Game.p2.state = STATE.ATTACK; Game.p2.attack = 'jab'; Game.p2.stateFrame = 6;
    spawnSparks(620, 470, '#ff5a2a', 16, 1.4);
    spawnSparks(620, 470, '#19c8b8', 12, 1.2);
    spawnEmbers(620, 460, 6);
    Game.frame = 240;
    return;
  }

  if (name === 'super') {
    Game.mode = 'fight';
    Game.round = 2;
    Game.p1.rounds = 1;
    Game.p2.rounds = 1;
    Game.p1.health = 34;
    Game.p2.health = 72;
    Game.p1.meter = 20;
    Game.p2.meter = 0;
    Game.timerFrames = 31 * 60;
    Game.timerSeconds = 31;
    Game.intro = 0;
    Game.introText = '';
    // Mara's Storm Surge connecting: the wave is on Ash, Ash reeling.
    Game.p2.x = 470; Game.p2.y = GROUND_Y; Game.p2.facing = 1;
    Game.p2.state = STATE.ATTACK; Game.p2.attack = 'super'; Game.p2.stateFrame = 24;
    Game.p1.x = 760; Game.p1.y = GROUND_Y; Game.p1.facing = -1;
    Game.p1.state = STATE.HIT; Game.p1.stateFrame = 3; Game.p1.hurtFlash = 4;
    Game.projectiles = [{
      kind: 'surge', owner: Game.p2, dir: 1,
      x: 700, y: GROUND_Y, vx: 5, vy: 0, damage: 6, life: 150,
      hits: 3, hitDone: false, lastHit: -999,
    }];
    spawnWave(700, 500, '#19c8b8');
    spawnWave(680, 540, '#4de8d8');
    spawnSparks(740, 480, '#19c8b8', 14, 1.4);
    addFloater(760, 380, '-16', '#7ff5e6', true);
    addFloater(700, 430, '-6', '#7ff5e6', false);
    Game.frame = 240;
    return;
  }

  if (name === 'ko') {
    Game.mode = 'matchEnd';
    Game.round = 3;
    Game.p1.rounds = 2;
    Game.p2.rounds = 1;
    Game.p1.health = 41;
    Game.p2.health = 0;
    Game.p1.meter = 35;
    Game.p2.meter = 60;
    Game.timerFrames = 18 * 60;
    Game.timerSeconds = 18;
    Game.intro = 0;
    Game.introText = '';
    Game.lit = true;
    Game.winner = Game.p1;
    Game.p1.x = 400; Game.p1.y = GROUND_Y; Game.p1.facing = 1;
    Game.p1.state = STATE.WIN; Game.p1.stateFrame = 10;
    Game.p2.x = 980; Game.p2.y = GROUND_Y; Game.p2.facing = -1;
    Game.p2.state = STATE.KO; Game.p2.stateFrame = 10;
    Game.banner = { text: 'K.O.!', sub: 'ASH KADE TAKES ROUND 3', until: 999999 };
    spawnSparks(980, 520, '#ff5a2a', 10, 1);
    spawnRing(980, GROUND_Y, '#ff5a2a');
    Game.frame = 240;
    return;
  }
}
