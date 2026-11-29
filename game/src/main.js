// The fixed-timestep (60 Hz) loop and the mode machine:
// title -> fight -> round end -> winner. Wires input, combat, projectiles,
// hitstop, screen shake, KO slow-mo and the round timer together.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const Game = {
  mode: 'title',            // title | howto | fight | roundEnd | matchEnd
  frame: 0,
  round: 1,
  timerFrames: ROUND_TIME * 60,
  timerSeconds: ROUND_TIME,
  timerLow: false,
  p1: null,
  p2: null,
  attract1: null,
  attract2: null,
  projectiles: [],
  hitstop: 0,
  shake: 0,
  slowmo: 0,
  intro: 0,                 // round-intro countdown frames
  introText: '',
  endTimer: 0,              // frames left in roundEnd / matchEnd staging
  banner: null,             // { text, sub, until }
  winner: null,
  paused: false,
  cpuMode: 'off',           // off | easy | hard
  shot: null,               // active screenshot staging, or null
  shotFreeze: false,
  menuBtns: null,
  howtoBtns: null,
  rematchBtn: { x: 490, y: 560, w: 300, h: 56 },
  lit: false,               // the great lantern burns once a winner is named

  cpuLabel() {
    return this.cpuMode === 'off' ? 'OFF' : this.cpuMode.toUpperCase();
  },

  onKeyDown(code) {
    AudioSys.ensure();
    if (code === 'KeyM') { AudioSys.toggleMute(); return; }
    if (code === 'KeyP' && (this.mode === 'fight' || this.mode === 'roundEnd')) {
      this.paused = !this.paused;
      return;
    }
    if (code === 'Enter') {
      if (this.mode === 'title' || this.mode === 'howto') this.startMatch();
      else if (this.mode === 'matchEnd') this.startMatch();
      return;
    }
    if (code === 'KeyR' && (this.mode === 'fight' || this.mode === 'matchEnd' || this.mode === 'roundEnd')) {
      this.startMatch();
    }
  },

  onClick(x, y) {
    AudioSys.ensure();
    if (this.mode === 'title' && this.menuBtns) {
      if (insideRect(x, y, this.menuBtns.fight)) { this.startMatch(); return; }
      if (insideRect(x, y, this.menuBtns.howto)) { this.mode = 'howto'; return; }
      if (insideRect(x, y, this.menuBtns.cpu)) {
        this.cpuMode = this.cpuMode === 'off' ? 'easy' : this.cpuMode === 'easy' ? 'hard' : 'off';
        this.applyCpuMode();
        return;
      }
    }
    if (this.mode === 'howto' && this.howtoBtns) {
      if (insideRect(x, y, this.howtoBtns.back)) this.mode = 'title';
    }
    if (this.mode === 'matchEnd') {
      if (insideRect(x, y, this.rematchBtn)) this.startMatch();
    }
  },

  applyCpuMode() {
    if (!this.p2) return;
    if (this.cpuMode === 'off') {
      this.p2.isCPU = false;
      this.p2.cpu = null;
    } else {
      this.p2.isCPU = true;
      this.p2.cpu = new CPU(this.cpuMode);
    }
  },

  newFighters() {
    this.p1 = new Fighter('p1', 'ash', 430, 1);
    this.p2 = new Fighter('p2', 'mara', 850, -1);
    this.applyCpuMode();
  },

  startMatch() {
    rng.seed(20261129);
    this.newFighters();
    this.p1.rounds = 0;
    this.p2.rounds = 0;
    this.round = 1;
    this.lit = false;
    this.winner = null;
    this.projectiles = [];
    particles.length = 0;
    floaters.length = 0;
    this.startRound();
  },

  startRound() {
    this.p1.reset(430, 1);
    this.p2.reset(850, -1);
    this.projectiles = [];
    this.timerFrames = ROUND_TIME * 60;
    this.timerSeconds = ROUND_TIME;
    this.timerLow = false;
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.mode = 'fight';
    this.intro = 78;
    this.introText = 'ROUND ' + this.round;
    rng.seed(20261129 + this.round * 7919);
    AudioSys.bell();
  },

  // One 60 Hz step of the fight.
  stepFight() {
    // Round intro: fighters stand, banner counts in.
    if (this.intro > 0) {
      this.intro--;
      if (this.intro === 30) {
        this.introText = 'FIGHT!';
        AudioSys.bell();
      }
      if (this.intro === 0) this.introText = '';
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }

    // Timer.
    this.timerFrames--;
    this.timerSeconds = Math.max(0, Math.ceil(this.timerFrames / 60));
    this.timerLow = this.timerSeconds <= 10;
    if (this.timerFrames <= 0) {
      this.timeUp();
      return;
    }

    const fx = {
      whoosh: () => AudioSys.whoosh(),
      dust: (x, y) => spawnDust(x, y),
    };
    this.p1.update(this.frame, this.p2, fx);
    this.p2.update(this.frame, this.p1, fx);

    this.spawnAttacks();
    this.resolveHits();
    this.updateProjectiles();
    updateFx();

    // KO check.
    if (this.p1.health <= 0 || this.p2.health <= 0) {
      const koWinner = this.p1.health <= 0 ? this.p2 : this.p1;
      const loser = this.p1.health <= 0 ? this.p1 : this.p2;
      this.knockout(koWinner, loser);
    }
  },

  // Spawn projectile / super entities when an attack reaches its active frames.
  spawnAttacks() {
    for (const f of [this.p1, this.p2]) {
      if (f.state !== STATE.ATTACK || !f.attack || f.attackSpawned) continue;
      const m = moveFor(f.attack, f.id);
      if (f.stateFrame < m.startup) continue;
      f.attackSpawned = true;
      if (f.attack === 'projectile') {
        if (f.id === 'ash') {
          this.projectiles.push({
            kind: 'ember', owner: f, dir: f.facing,
            x: f.x + f.facing * 60, y: f.y - 130, vx: f.facing * 5.2, vy: -3.4,
            damage: m.damage, life: 200, hits: 1, hitDone: false,
          });
        } else {
          this.projectiles.push({
            kind: 'wave', owner: f, dir: f.facing,
            x: f.x + f.facing * 60, y: f.y - 120, vx: f.facing * 9.5, vy: 0,
            damage: m.damage, life: 200, hits: 1, hitDone: false,
          });
        }
        AudioSys.whoosh();
      } else if (f.attack === 'super') {
        if (f.id === 'ash') {
          this.projectiles.push({
            kind: 'shock', owner: f, dir: f.facing,
            x: f.x + f.facing * 70, y: GROUND_Y, vx: f.facing * 7, vy: 0,
            damage: m.damage, life: 90, hits: 1, hitDone: false,
          });
          spawnRing(f.x + f.facing * 70, GROUND_Y, '#ff8a2a');
          this.shake = Math.max(this.shake, 12);
          AudioSys.boom();
        } else {
          this.projectiles.push({
            kind: 'surge', owner: f, dir: f.facing,
            x: f.x + f.facing * 70, y: GROUND_Y, vx: f.facing * 5, vy: 0,
            damage: 6, life: 150, hits: 3, hitDone: false, lastHit: -999,
          });
          AudioSys.whoosh();
        }
      }
    }
  },

  // Melee hit resolution: active hitbox vs the opponent's hurtbox.
  resolveHits() {
    for (const [atk, def] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (atk.state !== STATE.ATTACK || atk.attackHit) continue;
      const hb = atk.attackHitbox();
      if (!hb) continue;
      if (def.state === STATE.KO || def.state === STATE.DOWN) continue;
      if (!rectsOverlap(hb, def.hurtbox())) continue;
      atk.attackHit = true;
      const band = moveBand(atk.attack);
      const hx = def.x - def.facing * 10;
      const hy = def.y - (band.top + band.bottom) / 2;
      this.applyHit(atk, def, atk.attack, hx, hy);
    }
  },

  applyHit(atk, def, moveId, hx, hy) {
    const blocked = def.blocking && def.onGround &&
      (def.state === STATE.IDLE || def.state === STATE.WALK || def.state === STATE.BLOCK) &&
      def.facing === -atk.facing;
    const dmg = def.takeHit(moveId, atk, blocked);
    const m = moveFor(moveId, atk.id);
    atk.meter = Math.min(MAX_METER, atk.meter + METER_ON_HIT);
    if (blocked) {
      spawnSparks(hx, hy, '#9fd8ff', 6, 0.7);
      AudioSys.tick();
      addFloater(def.x, def.y - def.h - 14, 'BLOCK', '#9fd8ff', false);
      this.hitstop = 2;
    } else {
      spawnSparks(hx, hy, atk.color, 14, m.damage >= 10 ? 1.6 : 1);
      if (atk.id === 'ash') spawnEmbers(hx, hy, 5);
      if (def.id === 'mara') spawnWave(hx, hy, '#19c8b8');
      addFloater(def.x, def.y - def.h - 14, '-' + dmg, atk.id === 'ash' ? '#ffb347' : '#7ff5e6', m.damage >= 10);
      AudioSys.thump(m.damage >= 10);
      this.hitstop = m.hitstop;
      this.shake = Math.max(this.shake, m.damage >= 10 ? 9 : 4);
    }
  },

  updateProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life--;
      pr.x += pr.vx;
      if (pr.kind === 'ember') {
        pr.vy += 0.28;
        pr.y += pr.vy;
        if (rng.next() < 0.4) spawnEmbers(pr.x, pr.y, 1);
      }
      if (pr.kind === 'surge' && rng.next() < 0.6) spawnWave(pr.x, pr.y - 60, '#19c8b8');
      if (pr.kind === 'shock' && this.frame % 3 === 0) spawnDust(pr.x, GROUND_Y);
      if (pr.life <= 0 || pr.x < STAGE_LEFT - 40 || pr.x > STAGE_RIGHT + 40 || pr.y > GROUND_Y + 20) {
        this.projectiles.splice(i, 1);
        continue;
      }
      const def = pr.owner === this.p1 ? this.p2 : this.p1;
      if (pr.hitDone || def.state === STATE.KO || def.state === STATE.DOWN) continue;
      const pw = pr.kind === 'surge' ? 46 : pr.kind === 'shock' ? 46 : 18;
      const ph = pr.kind === 'surge' ? 150 : pr.kind === 'shock' ? 40 : 20;
      const py = pr.kind === 'shock' ? GROUND_Y - 20 : pr.y - ph / 2;
      const box = { x: pr.x - pw / 2, y: py, w: pw, h: ph };
      if (!rectsOverlap(box, def.hurtbox())) continue;
      // Surge hits up to three times, with a gap between ticks.
      if (pr.kind === 'surge') {
        if (this.frame - pr.lastHit < 24) continue;
        pr.lastHit = this.frame;
        pr.hits--;
        if (pr.hits <= 0) pr.hitDone = true;
      } else {
        pr.hitDone = true;
        this.projectiles.splice(i, 1);
      }
      const moveId = pr.kind === 'shock' || pr.kind === 'surge' ? 'super' : 'projectile';
      this.applyHit(pr.owner, def, moveId, pr.x, pr.y - 60);
      if (pr.kind === 'shock' || pr.kind === 'surge') this.shake = Math.max(this.shake, 12);
    }
  },

  timeUp() {
    const p1h = this.p1.health, p2h = this.p2.health;
    this.mode = 'roundEnd';
    this.endTimer = 110;
    AudioSys.bell();
    if (p1h === p2h) {
      this.banner = { text: 'DRAW', sub: 'The round is fought again', until: this.frame + 110 };
      this.roundWinner = null;
    } else {
      const w = p1h > p2h ? this.p1 : this.p2;
      const l = p1h > p2h ? this.p2 : this.p1;
      w.rounds++;
      l.state = STATE.IDLE;
      this.banner = { text: 'TIME UP', sub: w.def.name + ' TAKES THE ROUND', until: this.frame + 110 };
      this.roundWinner = w;
    }
  },

  knockout(winner, loser) {
    loser.state = STATE.KO;
    loser.stateFrame = 0;
    loser.vx = 0;
    winner.state = STATE.WIN;
    winner.stateFrame = 0;
    winner.rounds++;
    this.mode = 'roundEnd';
    this.endTimer = 130;
    this.slowmo = 46;
    this.shake = 14;
    this.banner = { text: 'K.O.!', sub: winner.def.name + ' TAKES ROUND ' + this.round, until: this.frame + 130 };
    this.roundWinner = winner;
    AudioSys.boom();
    spawnSparks(loser.x, loser.y - 90, winner.color, 26, 1.8);
    spawnRing(loser.x, GROUND_Y, winner.color);
  },

  // After a round ends: next round, or the match winner.
  finishRound() {
    this.banner = null;
    if (this.roundWinner === null) {
      this.startRound(); // a true draw replays the round
      return;
    }
    if (this.p1.rounds >= ROUNDS_TO_WIN || this.p2.rounds >= ROUNDS_TO_WIN) {
      this.endMatch(this.p1.rounds >= ROUNDS_TO_WIN ? this.p1 : this.p2);
    } else {
      this.round++;
      this.startRound();
    }
  },

  endMatch(winner) {
    this.winner = winner;
    this.mode = 'matchEnd';
    this.lit = true;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = STATE.KO;
    loser.stateFrame = 0;
    winner.state = STATE.WIN;
    winner.stateFrame = 0;
    AudioSys.bell();
  },

  // Attract mode: two CPUs fight behind the title.
  stepAttract() {
    if (!this.attract1) {
      this.attract1 = makeAttractFighter('p1', 'ash', 470, 1);
      this.attract2 = makeAttractFighter('p2', 'mara', 810, -1);
    }
    const fx = { whoosh: () => {}, dust: (x, y) => spawnDust(x, y) };
    this.attract1.update(this.frame, this.attract2, fx);
    this.attract2.update(this.frame, this.attract1, fx);
    // Attract melee hits: simple, no meters, no banners.
    for (const [atk, def] of [[this.attract1, this.attract2], [this.attract2, this.attract1]]) {
      if (atk.state !== STATE.ATTACK || atk.attackHit) continue;
      const hb = atk.attackHitbox();
      if (!hb || !rectsOverlap(hb, def.hurtbox())) continue;
      atk.attackHit = true;
      def.takeHit(atk.attack, atk, false);
      spawnSparks(def.x, def.y - 100, atk.color, 10, 1);
    }
    updateFx();
    if (this.attract1.health <= 0 || this.attract2.health <= 0) {
      this.attract1.reset(470, 1);
      this.attract2.reset(810, -1);
    }
  },

  step() {
    this.frame++;
    if (this.slowmo > 0) {
      this.slowmo--;
      // Slow motion: step the fight every third frame.
      if (this.slowmo % 3 !== 0 && this.mode === 'roundEnd') return;
    }
    if (this.mode === 'fight') {
      this.stepFight();
    } else if (this.mode === 'roundEnd') {
      this.endTimer--;
      updateFx();
      if (this.endTimer <= 0) this.finishRound();
    } else if (this.mode === 'title') {
      this.stepAttract();
    } else if (this.mode === 'matchEnd') {
      updateFx();
    }
    if (this.shake > 0) this.shake *= 0.88;
  },

  render() {
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate(rng.range(-this.shake, this.shake) * 0.5, rng.range(-this.shake, this.shake) * 0.5);
    }
    drawStage(ctx, this.frame, this.lit);

    if (this.mode === 'title' || this.mode === 'howto') {
      if (this.attract1) {
        drawFighter(ctx, this.attract1, this.frame);
        drawFighter(ctx, this.attract2, this.frame);
      }
      drawFx(ctx);
      if (this.mode === 'title') this.menuBtns = drawMenu(ctx, this, this.frame);
      else this.howtoBtns = drawHowTo(ctx, this);
      ctx.restore();
      return;
    }

    for (const pr of this.projectiles) drawProjectile(ctx, pr);
    drawFighter(ctx, this.p1, this.frame);
    drawFighter(ctx, this.p2, this.frame);
    drawFx(ctx);
    drawHUD(ctx, this);

    if (this.introText) {
      bannerText(ctx, this.introText, 320, this.introText === 'FIGHT!' ? 84 : 64,
        this.introText === 'FIGHT!' ? '#ffd94a' : '#fff2dd');
    }
    if (this.banner && this.frame < this.banner.until && this.mode !== 'matchEnd') {
      bannerText(ctx, this.banner.text, 300, 96, '#ff4a3c');
      ctx.font = '800 26px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff2dd';
      ctx.fillText(this.banner.sub, CV_W / 2, 348);
      ctx.textAlign = 'left';
    }
    if (this.mode === 'matchEnd' && this.winner) {
      ctx.fillStyle = 'rgba(8, 10, 24, 0.35)';
      ctx.fillRect(0, 0, CV_W, CV_H);
      // The K.O. banner sits above the winner line, never on top of it.
      if (this.banner && this.banner.text === 'K.O.!' && this.frame < this.banner.until) {
        bannerText(ctx, 'K.O.!', 175, 84, '#ff4a3c');
      }
      bannerText(ctx, WINNER_LINES[this.winner.id], 250, 56, '#ffd94a');
      ctx.font = '400 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff2dd';
      ctx.fillText(this.winner.def.name + ' wins the duel, ' + this.p1.rounds + ' — ' + this.p2.rounds + '.', CV_W / 2, 292);
      ctx.fillText('The great lantern burns over Marrowgate tonight.', CV_W / 2, 322);
      ctx.textAlign = 'left';
      drawButton(ctx, this.rematchBtn, 'REMATCH  (R)', insideRect(mouse.x, mouse.y, this.rematchBtn), '#ff5a2a');
    }
    if (this.paused) {
      ctx.fillStyle = 'rgba(8, 10, 24, 0.6)';
      ctx.fillRect(0, 0, CV_W, CV_H);
      bannerText(ctx, 'PAUSED', 360, 72, '#fff2dd');
    }
    ctx.restore();
  },
};

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Fixed-timestep loop: the game steps at exactly 60 Hz.
let lastTime = 0;
let accumulator = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (!lastTime) lastTime = now;
  let dt = now - lastTime;
  lastTime = now;
  if (dt > 250) dt = 250; // tab was hidden; never spiral
  accumulator += dt;
  const STEP = 1000 / 60;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    accumulator -= STEP;
    steps++;
    if (!Game.paused && !Game.shotFreeze) Game.step();
    keysPressed.clear();
  }
  if (steps === 5) accumulator = 0;
  Game.render();
}

// Boot.
installInput(canvas);
Game.newFighters();
Game.attract1 = makeAttractFighter('p1', 'ash', 470, 1);
Game.attract2 = makeAttractFighter('p2', 'mara', 810, -1);
applyShotFromUrl();
window.Game = Game;
window.__shotReady = !!Game.shot;
requestAnimationFrame(loop);
