// The fighter state machine: idle, walk, jump, attack, block, hit, down,
// KO. Physics, hitboxes vs hurtboxes, corner push, meter and health.
//
// A fighter stands on the pier at (x, y) where y is the feet line.
// facing is +1 (looking right) or -1 (looking left).

const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', ATTACK: 'attack',
  BLOCK: 'block', HIT: 'hit', DOWN: 'down', KO: 'ko', WIN: 'win',
  DASH: 'dash',
};

class Fighter {
  constructor(player, fighterId, x, facing) {
    this.player = player;           // 'p1' | 'p2'
    this.id = fighterId;            // 'ash' | 'mara'
    this.def = FIGHTER_SIZE[fighterId];
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = STATE.IDLE;
    this.stateFrame = 0;            // frames spent in the current state
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.rounds = 0;
    this.attack = null;             // current move id
    this.attackHit = false;         // this swing already connected
    this.attackSpawned = false;     // projectile/super entity already spawned
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.dashCd = 0;
    this.hurtFlash = 0;             // white flash frames after a hit
    this.walkPhase = 0;
    this.isCPU = false;
    this.cpu = null;                // ai controller, when CPU-driven
  }

  get w() { return this.def.w; }
  get h() { return this.def.h; }
  get color() { return this.def.color; }

  // Hurtbox: the body rectangle.
  hurtbox() {
    const h = this.state === STATE.DOWN ? 46 : this.h;
    const crouch = this.crouching && this.onGround ? 26 : 0;
    return { x: this.x - this.w / 2, y: this.y - h + crouch, w: this.w, h: h - crouch };
  }

  // Hitbox of the current attack while it is in its active frames.
  attackHitbox() {
    if (this.state !== STATE.ATTACK || !this.attack) return null;
    const m = moveFor(this.attack, this.id);
    const f = this.stateFrame - m.startup;
    if (f < 0 || f >= m.active) return null;
    const band = moveBand(this.attack);
    const front = this.x + this.facing * (this.w / 2);
    const x0 = this.facing > 0 ? front : front - m.reach;
    return { x: x0, y: this.y - band.top, w: m.reach, h: band.top - band.bottom };
  }

  canAct() {
    return this.state === STATE.IDLE || this.state === STATE.WALK ||
           this.state === STATE.BLOCK;
  }

  startAttack(moveId) {
    const m = moveFor(moveId, this.id);
    if (this.meter < m.meterCost) return false;
    this.meter -= m.meterCost;
    this.state = STATE.ATTACK;
    this.stateFrame = 0;
    this.attack = moveId;
    this.attackHit = false;
    this.attackSpawned = false;
    this.vx = 0;
    return true;
  }

  startDash(dir) {
    if (this.dashCd > 0 || !this.onGround) return false;
    this.state = STATE.DASH;
    this.stateFrame = 0;
    this.vx = dir * this.def.dashV;
    this.dashCd = 26;
    return true;
  }

  takeHit(move, attacker, blocked) {
    const m = moveFor(move, attacker.id);
    let dmg = m.damage;
    if (blocked) {
      dmg = Math.max(1, Math.round(dmg * BLOCK_CHIP));
      this.meter = Math.min(MAX_METER, this.meter + METER_ON_BLOCK);
      this.state = STATE.BLOCK;
      this.stateFrame = 0;
      this.blocking = true;
    } else {
      this.meter = Math.min(MAX_METER, this.meter + METER_ON_TAKE_HIT);
      this.hurtFlash = 5;
      if (m.knockdown || this.health - dmg <= 0) {
        this.state = STATE.DOWN;
      } else if (m.launch) {
        this.state = STATE.HIT;
        this.vy = -11;
        this.onGround = false;
      } else {
        this.state = STATE.HIT;
      }
      this.stateFrame = 0;
      this.vx = attacker.facing * m.knockback / 60;
    }
    this.health = Math.max(0, this.health - dmg);
    return dmg;
  }

  // One fixed-timestep update. `foe` is the other fighter, used for
  // facing and corner push. Input is read here for human players.
  update(frame, foe, fx) {
    this.stateFrame++;
    if (this.dashCd > 0) this.dashCd--;
    if (this.hurtFlash > 0) this.hurtFlash--;

    // Face the opponent whenever free on the ground.
    if (this.onGround && this.canAct()) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case STATE.IDLE:
      case STATE.WALK: {
        const ctl = this.isCPU ? this.cpu.control(this, foe, frame) : humanControl(this, frame);
        this.crouching = !!ctl.down;
        this.blocking = !!ctl.down;
        if (ctl.attack) {
          if (this.startAttack(ctl.attack)) break;
        }
        if (ctl.dash) {
          if (this.startDash(ctl.dash)) break;
        }
        if (ctl.jump && this.onGround) {
          this.vy = this.def.jumpV;
          this.onGround = false;
          this.state = STATE.JUMP;
          this.stateFrame = 0;
          fx.whoosh();
          break;
        }
        if (ctl.move !== 0) {
          this.state = STATE.WALK;
          this.walkPhase += 0.22;
          this.vx = ctl.move * this.def.walk;
          // Never walk past the opponent: bodies push.
          const gap = (foe.x - this.x) * this.facing;
          if (gap < (this.w + foe.w) / 2 + 2 && Math.sign(ctl.move) === this.facing) {
            this.vx = 0;
          }
        } else {
          this.state = STATE.IDLE;
          this.vx = 0;
        }
        this.blocking = !!ctl.down && this.onGround;
        break;
      }
      case STATE.JUMP: {
        const ctl = this.isCPU ? this.cpu.control(this, foe, frame) : humanControl(this, frame);
        if (ctl.attack) this.startAttack(ctl.attack === 'heavy' ? 'uppercut' : ctl.attack);
        this.vx = (ctl.move || 0) * this.def.walk * 0.85;
        break;
      }
      case STATE.ATTACK: {
        const m = moveFor(this.attack, this.id);
        const total = m.startup + m.active + m.recovery;
        // A heavy swing carries the fighter a step forward.
        if (this.attack === 'heavy' && this.stateFrame < m.startup + m.active) {
          this.vx = this.facing * 1.1;
        } else if (this.attack === 'sweep' && this.stateFrame < m.startup + m.active) {
          this.vx = this.facing * 2.2;
        } else {
          this.vx = 0;
        }
        if (this.stateFrame >= total) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
          this.attack = null;
          // A buffered input comes out immediately.
          const buffered = takeBuffered(this.player, frame);
          if (buffered) this.startAttack(buffered);
        }
        break;
      }
      case STATE.BLOCK: {
        this.vx = 0;
        if (this.stateFrame >= 14) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
          this.blocking = false;
        }
        break;
      }
      case STATE.HIT: {
        if (this.onGround && this.stateFrame >= 12) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
        }
        break;
      }
      case STATE.DOWN: {
        this.vx *= 0.86;
        if (this.onGround && this.stateFrame >= 46) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
        }
        break;
      }
      case STATE.DASH: {
        if (this.stateFrame >= 9) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;
      }
      case STATE.KO:
      case STATE.WIN: {
        this.vx = 0;
        break;
      }
    }

    // Gravity and ground.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP || this.state === STATE.HIT) {
          this.state = this.state === STATE.HIT && this.health <= 0 ? STATE.DOWN : STATE.IDLE;
          this.stateFrame = 0;
        }
        fx.dust(this.x, GROUND_Y);
      }
    }

    this.x += this.vx;
    // Corner push: the pier ends, the fighter does not.
    this.x = Math.max(STAGE_LEFT + this.w / 2, Math.min(STAGE_RIGHT - this.w / 2, this.x));
    // Bodies never overlap.
    const overlap = (this.w + foe.w) / 2 - Math.abs(this.x - foe.x);
    if (overlap > 0 && this.y > GROUND_Y - 120 && foe.y > GROUND_Y - 120) {
      const push = overlap / 2;
      const dir = this.x < foe.x ? -1 : 1;
      this.x += dir * push;
      foe.x -= dir * push;
      this.x = Math.max(STAGE_LEFT + this.w / 2, Math.min(STAGE_RIGHT - this.w / 2, this.x));
      foe.x = Math.max(STAGE_LEFT + foe.w / 2, Math.min(STAGE_RIGHT - foe.w / 2, foe.x));
    }
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.attack = null;
    this.attackHit = false;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.dashCd = 0;
    this.hurtFlash = 0;
  }
}

// Human control: reads the keyboard for this fighter and buffers attacks.
function humanControl(f, frame) {
  const p = f.player;
  let move = 0;
  if (held(p, 'left')) move -= 1;
  if (held(p, 'right')) move += 1;
  // Walk direction is screen-relative; facing is handled by the fighter.
  const down = held(p, 'down');
  const jump = pressed(p, 'up');
  let attack = null;
  if (pressed(p, 'jab')) attack = down ? 'sweep' : 'jab';
  else if (pressed(p, 'heavy')) attack = held(p, 'up') ? 'uppercut' : (down ? 'sweep' : 'heavy');
  else if (pressed(p, 'special')) attack = f.meter >= SUPER_METER_COST ? 'super' : 'projectile';
  if (attack) {
    if (f.canAct()) {
      // handled by the caller via ctl.attack
    } else {
      bufferAttack(p, attack, frame);
      attack = null;
    }
  }
  let dash = 0;
  if (pressed(p, 'dash')) dash = move !== 0 ? move : f.facing;
  return { move, down, jump, attack, dash };
}
