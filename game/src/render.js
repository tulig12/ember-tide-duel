// Drawing the fighters, sparks, floating numbers, HUD, banners and menu.
// All art is original vector art drawn in code — no images.

// ---- particles & floating numbers ---------------------------------------

const particles = [];
const floaters = [];

function spawnSparks(x, y, color, n, power) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2);
    const sp = rng.range(2, 5) * (power || 1);
    particles.push({
      kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
      life: 14 + Math.floor(rng.next() * 10), maxLife: 24, color, size: rng.range(2, 4.5),
    });
  }
}

function spawnDust(x, y) {
  for (let i = 0; i < 6; i++) {
    particles.push({
      kind: 'dust', x: x + rng.range(-14, 14), y: y - 2,
      vx: rng.range(-1.6, 1.6), vy: rng.range(-1.8, -0.3),
      life: 18, maxLife: 18, color: '#b99a6a', size: rng.range(3, 6),
    });
  }
}

function spawnEmbers(x, y, n) {
  for (let i = 0; i < n; i++) {
    particles.push({
      kind: 'ember', x: x + rng.range(-10, 10), y: y + rng.range(-6, 6),
      vx: rng.range(-0.4, 0.4), vy: rng.range(-1.6, -0.6),
      life: 30 + Math.floor(rng.next() * 20), maxLife: 50, color: '#ff7a2a', size: rng.range(1.5, 3),
    });
  }
}

function spawnWave(x, y, color) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      kind: 'wave', x: x + rng.range(-8, 8), y: y + rng.range(-30, 10),
      vx: rng.range(1, 4), vy: rng.range(-2, 0.5),
      life: 20, maxLife: 20, color, size: rng.range(3, 7),
    });
  }
}

function spawnRing(x, y, color) {
  particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 22, maxLife: 22, color, size: 6 });
}

function addFloater(x, y, text, color, big) {
  floaters.push({ x, y, text, color, life: big ? 42 : 30, maxLife: big ? 42 : 30, big: !!big });
}

function updateFx() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life--;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'spark') p.vy += 0.25;
    if (p.kind === 'dust') { p.vx *= 0.94; p.vy *= 0.94; }
    if (p.kind === 'ember') p.vy -= 0.02;
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life--;
    f.y -= 1.1;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}

function drawFx(ctx) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = p.size * 0.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
      ctx.stroke();
    } else if (p.kind === 'ring') {
      const t = 1 - a;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 10 + t * 150, 6 + t * 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.85;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = a;
    ctx.font = f.big ? '900 34px Arial, sans-serif' : '800 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10, 8, 4, 0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// ---- fighter drawing -----------------------------------------------------

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w + 2; // limbs read as solid at screenshot size
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFighter(ctx, f, frame) {
  const x = f.x, y = f.y, dir = f.facing;
  const d = f.def;
  const bob = f.state === STATE.IDLE ? Math.sin(frame * 0.09 + (f.player === 'p1' ? 0 : 2)) * 2 : 0;
  const flash = f.hurtFlash > 0;

  ctx.save();
  ctx.translate(x, y + bob * 0.4);

  if (f.state === STATE.DOWN || f.state === STATE.KO) {
    drawDownFighter(ctx, f, dir);
    ctx.restore();
    return;
  }

  const H = f.h;
  const hipY = -H * 0.5;
  const shoulderY = -H * 0.78;
  const headY = -H * 0.92;
  const lean = f.state === STATE.HIT ? -0.22 * dir : f.state === STATE.ATTACK && f.attack === 'heavy' ? 0.14 * dir : 0;
  const crouch = f.crouching ? 14 : 0;

  // Mara's scarf streams behind her, always moving.
  if (f.id === 'mara') {
    const wave = Math.sin(frame * 0.16) * 6;
    const wave2 = Math.sin(frame * 0.16 + 1.2) * 8;
    ctx.strokeStyle = '#0e8f84';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * 6, shoulderY + 6 + crouch);
    ctx.quadraticCurveTo(-dir * 46, shoulderY + 2 + wave, -dir * 84, shoulderY + 16 + wave2);
    ctx.stroke();
    ctx.strokeStyle = '#19c8b8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-dir * 6, shoulderY + 6 + crouch);
    ctx.quadraticCurveTo(-dir * 46, shoulderY + 2 + wave, -dir * 84, shoulderY + 16 + wave2);
    ctx.stroke();
  }

  // Legs.
  const step = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 16 : 0;
  const air = !f.onGround;
  const legColor = f.id === 'ash' ? '#3a2a1c' : '#123a3c';
  const frontFootX = dir * (10 + step);
  const backFootX = dir * (-12 - step);
  if (air) {
    limb(ctx, 0, hipY + crouch, dir * 16, hipY + 46, 13, legColor);
    limb(ctx, 0, hipY + crouch, dir * -8, hipY + 40, 13, legColor);
  } else if (f.state === STATE.ATTACK && f.attack === 'sweep') {
    limb(ctx, 0, hipY + crouch, dir * 52, -6, 13, legColor);
    limb(ctx, 0, hipY + crouch, dir * -18, 0, 13, legColor);
  } else {
    limb(ctx, 0, hipY + crouch, frontFootX, -2, 13, legColor);
    limb(ctx, 0, hipY + crouch, backFootX, -2, 13, legColor);
  }

  // Torso: a broad coat for Ash, a lean tunic for Mara.
  const torsoW = f.id === 'ash' ? 50 : 38;
  ctx.fillStyle = f.id === 'ash' ? '#5a3a22' : '#0f5f5a';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2 + lean * 30, shoulderY + crouch);
  ctx.lineTo(torsoW / 2 + lean * 40, shoulderY + crouch);
  ctx.lineTo(torsoW / 2 - 4 + lean * 10, hipY + crouch);
  ctx.lineTo(-torsoW / 2 + 4 + lean * 10, hipY + crouch);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ash's leather apron; Mara's sash.
  if (f.id === 'ash') {
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.moveTo(-14 + lean * 20, shoulderY + 8 + crouch);
    ctx.lineTo(16 + lean * 24, shoulderY + 8 + crouch);
    ctx.lineTo(12 + lean * 8, hipY + 2 + crouch);
    ctx.lineTo(-10 + lean * 8, hipY + 2 + crouch);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffcf5c';
    ctx.fillRect(-torsoW / 2 + lean * 20, shoulderY + 26 + crouch, torsoW + 2, 7);
  }

  // Head.
  const hx = lean * 44;
  const hy = headY + crouch;
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(hx, hy, f.id === 'ash' ? 15 : 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Hair.
  if (f.id === 'ash') {
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.moveTo(hx - 15, hy - 4);
    ctx.lineTo(hx - 12, hy - 20);
    ctx.lineTo(hx - 4, hy - 12);
    ctx.lineTo(hx + 2, hy - 22);
    ctx.lineTo(hx + 8, hy - 12);
    ctx.lineTo(hx + 15, hy - 18);
    ctx.lineTo(hx + 15, hy - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#12262e';
    ctx.beginPath();
    ctx.arc(hx - 2, hy - 6, 12, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(hx - 14, hy - 8, 7, 26); // tied-back hair
  }
  // Eye, always looking toward the opponent.
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(hx + dir * 6, hy - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms — pose depends on state and move.
  drawArms(ctx, f, dir, shoulderY + crouch, hipY + crouch, frame, flash);

  ctx.restore();
}

function drawArms(ctx, f, dir, shoulderY, hipY, frame, flash) {
  const d = f.def;
  const armColor = f.id === 'ash' ? '#c98a5a' : '#c99a6a';
  const sleeve = f.id === 'ash' ? '#4a2e1a' : '#0f5f5a';
  const sx = 0, sy = shoulderY + 4;
  const fist = flash ? '#ffffff' : d.color;

  const punch = (reach, height, w) => {
    limb(ctx, sx, sy, dir * reach * 0.6, sy + height * 0.5, 12, sleeve);
    limb(ctx, dir * reach * 0.6, sy + height * 0.5, dir * reach, sy + height, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath();
    ctx.arc(dir * reach, sy + height, w, 0, Math.PI * 2);
    ctx.fill();
  };
  const guard = () => {
    limb(ctx, sx, sy, dir * 16, sy + 14, 12, sleeve);
    limb(ctx, dir * 16, sy + 14, dir * 26, sy - 2, 11, armColor);
    limb(ctx, sx, sy, dir * 12, sy + 22, 12, sleeve);
    limb(ctx, dir * 12, sy + 22, dir * 24, sy + 12, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath();
    ctx.arc(dir * 26, sy - 2, 8, 0, Math.PI * 2);
    ctx.arc(dir * 24, sy + 12, 8, 0, Math.PI * 2);
    ctx.fill();
  };

  if (f.state === STATE.ATTACK && f.attack) {
    const m = moveFor(f.attack, f.id);
    const t = f.stateFrame;
    const windup = t < m.startup ? t / m.startup : 1;
    if (f.attack === 'jab') {
      punch(14 + windup * 56, -4, 9);
      limb(ctx, sx, sy, dir * 8, sy + 20, 11, sleeve);
    } else if (f.attack === 'heavy') {
      const swing = t < m.startup ? -30 + windup * 20 : 60 - (t - m.startup) * 6;
      limb(ctx, sx, sy, dir * 10, sy - 34, 13, sleeve);
      limb(ctx, dir * 10, sy - 34, dir * (10 + swing), sy - 10, 12, armColor);
      ctx.fillStyle = fist;
      ctx.beginPath();
      ctx.arc(dir * (10 + swing), sy - 10, 14, 0, Math.PI * 2);
      ctx.fill();
      // Ember cracks on Ash's fist, glowing.
      if (f.id === 'ash') {
        ctx.fillStyle = '#ffcf5c';
        ctx.beginPath();
        ctx.arc(dir * (10 + swing) - 4, sy - 14, 2.5, 0, Math.PI * 2);
        ctx.arc(dir * (10 + swing) + 5, sy - 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.attack === 'sweep') {
      limb(ctx, sx, sy, dir * 6, sy + 26, 12, sleeve);
      limb(ctx, dir * 6, sy + 26, dir * 30, sy + 30, 11, armColor);
    } else if (f.attack === 'uppercut') {
      const rise = t < m.startup ? windup * 10 : 46;
      punch(18, -rise, 11);
      limb(ctx, sx, sy, dir * 8, sy + 20, 11, sleeve);
    } else if (f.attack === 'projectile') {
      punch(20 + windup * 30, 2, 9);
      if (t >= m.startup) {
        ctx.fillStyle = f.id === 'ash' ? '#ff8a2a' : '#4de8d8';
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(dir * 62, sy + 2, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (f.attack === 'super') {
      if (f.id === 'ash') {
        limb(ctx, sx, sy, dir * 6, sy - 40, 13, sleeve);
        limb(ctx, dir * 6, sy - 40, dir * 14, sy - 62, 12, armColor);
        limb(ctx, sx, sy, dir * -8, sy - 34, 13, sleeve);
      } else {
        limb(ctx, sx, sy, dir * 22, sy - 30, 12, sleeve);
        limb(ctx, sx, sy, dir * 4, sy - 40, 12, sleeve);
        limb(ctx, dir * 22, sy - 30, dir * 34, sy - 44, 11, armColor);
        limb(ctx, dir * 4, sy - 40, dir * 8, sy - 58, 11, armColor);
      }
    }
    return;
  }

  if (f.state === STATE.BLOCK || f.blocking) {
    limb(ctx, sx, sy, dir * 18, sy + 2, 13, sleeve);
    limb(ctx, dir * 18, sy + 2, dir * 30, sy - 6, 12, armColor);
    limb(ctx, sx, sy, dir * 16, sy + 18, 13, sleeve);
    limb(ctx, dir * 16, sy + 18, dir * 28, sy + 12, 12, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath();
    ctx.arc(dir * 30, sy - 6, 8, 0, Math.PI * 2);
    ctx.arc(dir * 28, sy + 12, 8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (f.state === STATE.HIT) {
    limb(ctx, sx, sy, -dir * 14, sy - 18, 12, sleeve);
    limb(ctx, sx, sy, -dir * 8, sy + 18, 12, sleeve);
    return;
  }

  if (f.state === STATE.WIN) {
    limb(ctx, sx, sy, dir * 6, sy - 46, 12, sleeve);
    limb(ctx, dir * 6, sy - 46, dir * 10, sy - 66, 11, armColor);
    ctx.fillStyle = fist;
    ctx.beginPath();
    ctx.arc(dir * 10, sy - 66, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, sx, sy, dir * 14, sy + 18, 11, sleeve);
    return;
  }

  if (!f.onGround) {
    limb(ctx, sx, sy, dir * 10, sy - 30, 12, sleeve);
    limb(ctx, sx, sy, -dir * 10, sy - 24, 12, sleeve);
    return;
  }

  // Idle / walk guard, arms swaying with the walk.
  const sway = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 5 : 0;
  limb(ctx, sx, sy, dir * 16, sy + 14 + sway, 12, sleeve);
  limb(ctx, dir * 16, sy + 14 + sway, dir * 26, sy - 2, 11, armColor);
  limb(ctx, sx, sy, dir * 12, sy + 22 - sway, 12, sleeve);
  limb(ctx, dir * 12, sy + 22 - sway, dir * 24, sy + 12, 11, armColor);
  ctx.fillStyle = fist;
  ctx.beginPath();
  ctx.arc(dir * 26, sy - 2, 8, 0, Math.PI * 2);
  ctx.arc(dir * 24, sy + 12, 8, 0, Math.PI * 2);
  ctx.fill();
  // Ash's fists always carry a faint ember glow.
  if (f.id === 'ash') {
    ctx.fillStyle = 'rgba(255, 180, 80, 0.9)';
    ctx.beginPath();
    ctx.arc(dir * 26, sy - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(dir * 24, sy + 12, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDownFighter(ctx, f, dir) {
  const d = f.def;
  const lying = f.state === STATE.KO;
  ctx.fillStyle = '#14100c';
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(0, 4, 70, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Body lying flat.
  ctx.fillStyle = f.id === 'ash' ? '#5a3a22' : '#0f5f5a';
  ctx.beginPath();
  ctx.ellipse(-dir * 10, -16, 52, 15, dir * 0.06, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(-dir * 62, -18, 13, 0, Math.PI * 2);
  ctx.fill();
  // Legs sprawled.
  ctx.strokeStyle = f.id === 'ash' ? '#3a2a1c' : '#123a3c';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dir * 38, -14);
  ctx.lineTo(dir * 66, -4);
  ctx.moveTo(dir * 38, -20);
  ctx.lineTo(dir * 60, -26);
  ctx.stroke();
  // One arm flung out.
  ctx.strokeStyle = d.skin;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-dir * 44, -20);
  ctx.lineTo(-dir * 74, -34);
  ctx.stroke();
  if (lying) {
    // A few stars circling a knocked-out head.
    ctx.fillStyle = '#ffd94a';
    for (let i = 0; i < 3; i++) {
      const a = 0; // fixed for the KO shot; the main loop animates via frame
      const sx = -dir * 62 + Math.cos(a + i * 2.1) * 22;
      const sy = -30 + Math.sin(a + i * 2.1) * 8;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- projectiles ---------------------------------------------------------

function drawProjectile(ctx, pr) {
  if (pr.kind === 'ember') {
    const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 26);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    g.addColorStop(0.5, 'rgba(255, 110, 30, 0.7)');
    g.addColorStop(1, 'rgba(255, 110, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (pr.kind === 'wave') {
    ctx.fillStyle = 'rgba(77, 232, 216, 0.85)';
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y, 26, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 255, 250, 0.9)';
    ctx.beginPath();
    ctx.ellipse(pr.x + 6 * pr.dir, pr.y - 3, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pr.kind === 'surge') {
    // Mara's Storm Surge: a tall wall of water.
    const g = ctx.createLinearGradient(pr.x - 30, 0, pr.x + 30, 0);
    g.addColorStop(0, 'rgba(25, 200, 184, 0)');
    g.addColorStop(0.5, 'rgba(25, 200, 184, 0.85)');
    g.addColorStop(1, 'rgba(25, 200, 184, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y - 70, 34, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 255, 250, 0.8)';
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y - 130, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pr.kind === 'shock') {
    // Ash's Forge Eruption: a cracking shockwave along the pier.
    ctx.strokeStyle = '#ff8a2a';
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y, 46, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 150, 50, 0.8)';
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y - 8, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---- HUD -----------------------------------------------------------------

function drawHUD(ctx, game) {
  const p1 = game.p1, p2 = game.p2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Health bars.
  drawHealthBar(ctx, 60, 26, 470, 22, p1.health, p1.def.color, false);
  drawHealthBar(ctx, 750, 26, 470, 22, p2.health, p2.def.color, true);

  // Names.
  ctx.font = '900 20px Arial, sans-serif';
  ctx.fillStyle = '#fff2dd';
  ctx.fillText('P1 · ASH KADE', 60, 74);
  ctx.textAlign = 'right';
  ctx.fillText('BRINE MARA · P2', 1220, 74);
  ctx.textAlign = 'left';

  // Round pips.
  drawPips(ctx, 60, 84, p1.rounds, '#ff5a2a');
  drawPips(ctx, 1220, 84, p2.rounds, '#19c8b8');

  // Timer.
  ctx.fillStyle = '#0d1122';
  ctx.strokeStyle = '#ffcf5c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 40, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = game.timerLow ? '#ff4a3c' : '#fff2dd';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(game.timerSeconds), 640, 51);
  ctx.textAlign = 'left';

  // Meters.
  drawMeter(ctx, 60, 100, 470, 10, p1.meter, p1.def.color, false);
  drawMeter(ctx, 750, 100, 470, 10, p2.meter, p2.def.color, true);
  ctx.font = '800 12px Arial, sans-serif';
  ctx.fillStyle = p1.meter >= MAX_METER ? '#ffd94a' : '#cbb98f';
  ctx.fillText(p1.meter >= MAX_METER ? 'SUPER READY — H' : 'METER', 60, 126);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.meter >= MAX_METER ? '#ffd94a' : '#cbb98f';
  ctx.fillText(p2.meter >= MAX_METER ? 'SUPER READY — /' : 'METER', 1220, 126);
  ctx.textAlign = 'left';

  // Round label.
  ctx.font = '800 13px Arial, sans-serif';
  ctx.fillStyle = '#cbb98f';
  ctx.textAlign = 'center';
  ctx.fillText('ROUND ' + game.round + '  ·  FIRST TO ' + ROUNDS_TO_WIN, 640, 96);
  ctx.textAlign = 'left';
}

function drawHealthBar(ctx, x, y, w, h, health, color, flip) {
  ctx.fillStyle = 'rgba(8, 10, 22, 0.85)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a0d08';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, health / MAX_HEALTH);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) {
    g.addColorStop(0, color);
    g.addColorStop(1, '#ffd94a');
  } else {
    g.addColorStop(0, '#ffd94a');
    g.addColorStop(1, color);
  }
  ctx.fillStyle = g;
  const bw = Math.round(w * frac);
  if (flip) ctx.fillRect(x + w - bw, y, bw, h);
  else ctx.fillRect(x, y, bw, h);
  ctx.strokeStyle = '#fff2dd';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

function drawMeter(ctx, x, y, w, h, meter, color, flip) {
  ctx.fillStyle = 'rgba(8, 10, 22, 0.85)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const frac = Math.max(0, meter / MAX_METER);
  ctx.fillStyle = meter >= MAX_METER ? '#ffd94a' : color;
  const bw = Math.round(w * frac);
  if (flip) ctx.fillRect(x + w - bw, y, bw, h);
  else ctx.fillRect(x, y, bw, h);
}

function drawPips(ctx, x, y, won, color) {
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    ctx.beginPath();
    ctx.arc(x + (i * 22) + (x > 640 ? -i * 44 : 0), y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255, 242, 221, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#fff2dd';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

// ---- banners, menu, how-to ------------------------------------------------

function bannerText(ctx, text, y, size, color, outline) {
  ctx.font = '900 ' + size + 'px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = outline || 'rgba(10, 8, 4, 0.9)';
  ctx.strokeText(text, CV_W / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, CV_W / 2, y);
  ctx.textAlign = 'left';
}

function drawButton(ctx, rect, label, hover, accent) {
  ctx.fillStyle = hover ? (accent || '#ff5a2a') : 'rgba(13, 17, 34, 0.92)';
  ctx.strokeStyle = accent || '#ffcf5c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#14100c' : '#fff2dd';
  ctx.font = '900 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 8);
  ctx.textAlign = 'left';
}

// Menu buttons, shared by the draw and the click handler.
function menuButtons(cpuLabel) {
  return {
    fight: { x: 490, y: 470, w: 300, h: 56 },
    howto: { x: 490, y: 540, w: 300, h: 48 },
    cpu: { x: 490, y: 600, w: 300, h: 48 },
    cpuLabel,
  };
}

function drawMenu(ctx, game, frame) {
  // Dim the attract fight behind the title.
  ctx.fillStyle = 'rgba(8, 10, 24, 0.45)';
  ctx.fillRect(0, 0, CV_W, CV_H);

  ctx.textAlign = 'center';
  ctx.font = '900 92px Arial, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10, 8, 4, 0.9)';
  ctx.strokeText('EMBER & TIDE', CV_W / 2, 190);
  const titleGrad = ctx.createLinearGradient(0, 110, 0, 190);
  titleGrad.addColorStop(0, '#ffb347');
  titleGrad.addColorStop(0.5, '#ff5a2a');
  titleGrad.addColorStop(0.55, '#7ff5e6');
  titleGrad.addColorStop(1, '#19c8b8');
  ctx.fillStyle = titleGrad;
  ctx.fillText('EMBER & TIDE', CV_W / 2, 190);
  ctx.font = '800 24px Arial, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('— DUEL ON THE LANTERN PIER —', CV_W / 2, 228);
  ctx.font = '400 17px Arial, sans-serif';
  ctx.fillStyle = '#d8c9a8';
  ctx.fillText('Two fighters. One pier. The winner lights the great lantern.', CV_W / 2, 258);
  ctx.textAlign = 'left';

  // Move list, readable at a glance.
  const moves = [
    ['ASH KADE — P1', 'A/D walk · W jump · S block · F jab · G heavy · H special'],
    ['', 'S+G sweep · W+G uppercut · Shift dash · full meter: H = Forge Eruption'],
    ['BRINE MARA — P2', '←/→ walk · ↑ jump · ↓ block · , jab · . heavy · / special'],
    ['', '↓+. sweep · ↑+. uppercut · Right Shift dash · full meter: / = Storm Surge'],
  ];
  ctx.font = '700 16px Arial, sans-serif';
  let my = 300;
  for (const [who, line] of moves) {
    if (who) {
      ctx.fillStyle = who.startsWith('ASH') ? '#ff8a5c' : '#4de8d8';
      ctx.fillText(who, 330, my);
    }
    ctx.fillStyle = '#fff2dd';
    ctx.font = '400 16px Arial, sans-serif';
    ctx.fillText(line, 330 + (who ? 170 : 170), my);
    ctx.font = '700 16px Arial, sans-serif';
    my += 26;
  }

  const btns = menuButtons(game.cpuLabel());
  const hover = (r) => insideRect(mouse.x, mouse.y, r);
  drawButton(ctx, btns.fight, '⚔  FIGHT', hover(btns.fight), '#ff5a2a');
  drawButton(ctx, btns.howto, 'HOW TO PLAY', hover(btns.howto), '#19c8b8');
  drawButton(ctx, btns.cpu, 'CPU: ' + game.cpuLabel(), hover(btns.cpu), '#ffcf5c');

  ctx.font = '400 14px Arial, sans-serif';
  ctx.fillStyle = '#bfae8a';
  ctx.textAlign = 'center';
  ctx.fillText('Enter starts · R rematch · P pause · M mute · Best of 3 rounds, 60 seconds', CV_W / 2, 676);
  ctx.textAlign = 'left';
  return btns;
}

function drawHowTo(ctx, game) {
  ctx.fillStyle = 'rgba(8, 10, 24, 0.88)';
  ctx.fillRect(0, 0, CV_W, CV_H);
  ctx.textAlign = 'center';
  bannerText(ctx, 'HOW TO PLAY', 120, 54, '#ffd94a');
  const lines = [
    ['The duel', 'Best of 3 rounds, 60 seconds a round. KO your rival, or hold more health when the bell rings.'],
    ['Read, then punish', 'Jab is fast and short. Heavy is slow, long and huge — whiff it and you are open.'],
    ['Sweep & uppercut', 'Down + Heavy trips a standing blocker. Up + Heavy catches a jumper clean out of the sky.'],
    ['Zoning', 'Special throws a projectile for 25 meter. Ash lobs a slow arcing ember; Mara fires a fast wave.'],
    ['The super', 'At full meter, Special becomes the super: Ash cracks the pier, Mara calls the Storm Surge.'],
    ['Block & dash', 'Hold Down to block — a well-timed block builds meter fast. Shift dashes in or out.'],
    ['Inputs', 'Every press is buffered for a tenth of a second, so a move pressed just before recovery still comes out.'],
  ];
  ctx.textAlign = 'left';
  let y = 180;
  for (const [head, body] of lines) {
    ctx.font = '900 19px Arial, sans-serif';
    ctx.fillStyle = '#ff8a5c';
    ctx.fillText(head, 220, y);
    ctx.font = '400 17px Arial, sans-serif';
    ctx.fillStyle = '#fff2dd';
    ctx.fillText(body, 220, y + 24);
    y += 56;
  }
  const back = { x: 490, y: 600, w: 300, h: 48 };
  drawButton(ctx, back, '← BACK', insideRect(mouse.x, mouse.y, back), '#ffcf5c');
  ctx.textAlign = 'left';
  return { back };
}
