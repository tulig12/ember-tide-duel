// The CPU opponent and the attract-mode driver.
//
// The CPU never reads inputs: it reads distance, health, meter and the
// opponent's state, and picks a move after a human-like reaction delay.
// EASY reacts slower and picks worse; HARD reacts faster and punishes
// whiffs.

class CPU {
  constructor(difficulty) {
    this.difficulty = difficulty; // 'easy' | 'hard'
    this.thinkAt = 0;             // frame the next decision is due
    this.plan = { move: 0, down: false, jump: false, attack: null, dash: 0 };
    this.reaction = difficulty === 'hard' ? 14 : 26;
  }

  control(me, foe, frame) {
    if (frame >= this.thinkAt) {
      this.think(me, foe, frame);
      this.thinkAt = frame + this.reaction + Math.floor(rng.next() * 12);
    }
    const p = this.plan;
    // One-shot actions are consumed here so they fire exactly once.
    const out = { move: p.move, down: p.down, jump: p.jump, attack: p.attack, dash: p.dash };
    p.jump = false;
    p.attack = null;
    p.dash = 0;
    return out;
  }

  think(me, foe, frame) {
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 1 : -1;
    const hard = this.difficulty === 'hard';
    const r = () => rng.next();
    const p = this.plan;
    p.move = 0; p.down = false;

    // Punish a whiffed heavy: walk in and sweep, if we are close enough.
    const foeOpen = foe.state === STATE.ATTACK && foe.stateFrame > moveFor(foe.attack || 'jab', foe.id).startup + 2;
    if (foeOpen && dist < 260 && r() < (hard ? 0.85 : 0.5)) {
      p.move = toward;
      p.attack = dist < 110 ? 'sweep' : null;
      return;
    }

    // The opponent is jumping in: meet them with an uppercut.
    if (!foe.onGround && dist < 170 && r() < (hard ? 0.8 : 0.45)) {
      p.attack = 'uppercut';
      return;
    }

    // Full meter: let the super rip when the opponent is in range.
    if (me.meter >= SUPER_METER_COST && dist < 320 && r() < (hard ? 0.7 : 0.4)) {
      p.attack = 'super';
      return;
    }

    if (dist > 340) {
      // Far away: close the gap, or zone with a projectile.
      if (me.meter >= PROJECTILE_METER_COST && r() < 0.35) {
        p.attack = 'projectile';
      } else if (r() < 0.12) {
        p.dash = toward;
      } else {
        p.move = toward;
      }
      return;
    }

    if (dist > 130) {
      // Mid range: poke, or step in.
      const pick = r();
      if (pick < 0.3) p.attack = 'jab';
      else if (pick < 0.45) p.attack = 'heavy';
      else if (pick < 0.55 && me.meter >= PROJECTILE_METER_COST) p.attack = 'projectile';
      else p.move = toward;
      return;
    }

    // Close range: a real mix-up.
    const pick = r();
    if (pick < 0.3) p.attack = 'jab';
    else if (pick < 0.45) p.attack = 'heavy';
    else if (pick < 0.6) p.attack = 'sweep';
    else if (pick < 0.7) p.down = true;            // block for a beat
    else if (pick < 0.78) p.jump = true;           // hop over them
    else if (pick < 0.86) p.dash = -toward;        // step back out
    else p.move = toward;
  }
}

// Attract mode: two CPUs fight behind the title screen.
function makeAttractFighter(player, fighterId, x, facing) {
  const f = new Fighter(player, fighterId, x, facing);
  f.isCPU = true;
  f.cpu = new CPU('easy');
  return f;
}
