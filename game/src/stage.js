// The stage: the end of the Lantern Pier at dusk.
// Sky gradient, sinking sun, black sea, worn planks, lantern strings,
// circling gulls, and the shore crowd — small lanterns and silhouettes
// that sway, never louder than the fight.

const GULLS = [
  { x: 180, y: 120, s: 1.0, ph: 0.0 },
  { x: 420, y: 90, s: 0.8, ph: 1.3 },
  { x: 760, y: 140, s: 1.1, ph: 2.1 },
  { x: 1010, y: 100, s: 0.9, ph: 3.4 },
  { x: 1180, y: 160, s: 0.7, ph: 4.2 },
];

// Lantern strings hang between posts along the pier.
const LANTERN_STRINGS = [
  { x0: 60, x1: 420, y: 150, n: 7, sag: 46 },
  { x0: 860, x1: 1220, y: 150, n: 7, sag: 46 },
];

// The great unlit lantern hangs over the middle of the pier.
const GREAT_LANTERN = { x: 640, y: 96, r: 34 };

function drawStage(ctx, frame, lit) {
  // Sky: deep blue above, orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0.0, '#1a2450');
  sky.addColorStop(0.45, '#4a3a6e');
  sky.addColorStop(0.72, '#c65a3c');
  sky.addColorStop(0.88, '#f08a3c');
  sky.addColorStop(1.0, '#f7b95c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CV_W, 560);

  // Sinking sun, half in the sea.
  const sunY = 500;
  const sun = ctx.createRadialGradient(1080, sunY, 8, 1080, sunY, 130);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.5, 'rgba(255, 150, 70, 0.55)');
  sun.addColorStop(1, 'rgba(255, 150, 70, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(1080, sunY, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(1080, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255, 190, 100, 0.5)';
  for (let i = 0; i < 7; i++) {
    const w = 60 + i * 26;
    const yy = 512 + i * 7;
    const flick = Math.sin(frame * 0.05 + i * 1.7) * 8;
    ctx.fillRect(1080 - w / 2 + flick * 0.4, yy, w, 2.5);
  }

  // The sea: black water under the horizon.
  const sea = ctx.createLinearGradient(0, 505, 0, 600);
  sea.addColorStop(0, '#1c2438');
  sea.addColorStop(1, '#0a0e1c');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 505, CV_W, 95);

  // The far shore: a dark headland with the town's lights.
  ctx.fillStyle = '#141a2e';
  ctx.beginPath();
  ctx.moveTo(0, 505);
  ctx.lineTo(0, 478);
  ctx.lineTo(120, 462);
  ctx.lineTo(260, 480);
  ctx.lineTo(330, 505);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const lx = 30 + i * 26;
    const tw = Math.sin(frame * 0.03 + i * 2.4) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(255, 200, 110, ${0.35 + tw * 0.45})`;
    ctx.fillRect(lx, 470 - (i % 3) * 4, 3, 3);
  }

  // Gulls circling.
  ctx.strokeStyle = 'rgba(20, 24, 40, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const g of GULLS) {
    const gx = g.x + Math.sin(frame * 0.008 + g.ph) * 60;
    const gy = g.y + Math.cos(frame * 0.011 + g.ph) * 14;
    const flap = Math.sin(frame * 0.18 + g.ph * 3) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 12 * g.s, gy - flap);
    ctx.quadraticCurveTo(gx - 4 * g.s, gy + 3 * g.s, gx, gy);
    ctx.quadraticCurveTo(gx + 4 * g.s, gy + 3 * g.s, gx + 12 * g.s, gy - flap);
    ctx.stroke();
  }

  // Lantern strings.
  for (const s of LANTERN_STRINGS) {
    ctx.strokeStyle = 'rgba(30, 20, 16, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y);
    ctx.quadraticCurveTo((s.x0 + s.x1) / 2, s.y + s.sag * 2, s.x1, s.y);
    ctx.stroke();
    for (let i = 0; i < s.n; i++) {
      const t = (i + 0.5) / s.n;
      const lx = s.x0 + (s.x1 - s.x0) * t;
      const ly = s.y + s.sag * 2 * (2 * t * (1 - t)) * 2 - s.sag * 0; // sag curve
      const ly2 = s.y + 4 * s.sag * t * (1 - t);
      drawSmallLantern(ctx, lx, ly2 + 10, 9, frame + i * 7, '#ff9a3c');
    }
  }

  // The great lantern, centre stage, unlit until someone wins.
  drawGreatLantern(ctx, GREAT_LANTERN.x, GREAT_LANTERN.y, GREAT_LANTERN.r, lit, frame);

  // The pier: worn planks, rope coils, crab pots, posts.
  drawPier(ctx, frame);

  // The shore crowd: tiny silhouettes and lanterns, swaying gently.
  drawCrowd(ctx, frame);
}

function drawSmallLantern(ctx, x, y, r, frame, color) {
  const glow = 0.55 + Math.sin(frame * 0.06 + x) * 0.25;
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 3.2);
  g.addColorStop(0, `rgba(255, 170, 80, ${glow})`);
  g.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.72, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a3c10';
  ctx.fillRect(x - r * 0.5, y - r - 3, r, 3);
  ctx.fillRect(x - r * 0.5, y + r, r, 3);
  ctx.strokeStyle = 'rgba(60, 30, 10, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * 0.4);
  ctx.lineTo(x + r * 0.4, y + r * 0.4);
  ctx.moveTo(x + r * 0.4, y - r * 0.4);
  ctx.lineTo(x - r * 0.4, y + r * 0.4);
  ctx.stroke();
}

function drawGreatLantern(ctx, x, y, r, lit, frame) {
  // Hanger rope and post.
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y - r - 8);
  ctx.stroke();
  if (lit) {
    const flick = 0.85 + Math.sin(frame * 0.09) * 0.08 + Math.sin(frame * 0.23) * 0.05;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r * 4.5);
    g.addColorStop(0, `rgba(255, 200, 110, ${0.85 * flick})`);
    g.addColorStop(0.4, `rgba(255, 150, 60, ${0.35 * flick})`);
    g.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffd98a' : '#3a2c22';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.85, r * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#8a5a1a' : '#1c130c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.85, r * 1.1, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = lit ? '#c07a20' : '#241a12';
  ctx.fillRect(x - r * 0.6, y - r * 1.1 - 8, r * 1.2, 8);
  ctx.fillRect(x - r * 0.6, y + r * 1.1, r * 1.2, 8);
}

function drawPier(ctx, frame) {
  // Plank deck.
  const deck = ctx.createLinearGradient(0, GROUND_Y, 0, CV_H);
  deck.addColorStop(0, '#6b4a2e');
  deck.addColorStop(0.12, '#5a3d24');
  deck.addColorStop(1, '#33220f');
  ctx.fillStyle = deck;
  ctx.fillRect(0, GROUND_Y, CV_W, CV_H - GROUND_Y);
  // Plank seams and wear.
  ctx.strokeStyle = 'rgba(20, 12, 6, 0.55)';
  ctx.lineWidth = 2;
  for (let x = 20; x < CV_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 14, CV_H);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20, 12, 6, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 34);
  ctx.lineTo(CV_W, GROUND_Y + 34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 78);
  ctx.lineTo(CV_W, GROUND_Y + 78);
  ctx.stroke();
  // Nails.
  ctx.fillStyle = 'rgba(15, 10, 5, 0.6)';
  for (let x = 34; x < CV_W; x += 64) {
    ctx.beginPath();
    ctx.arc(x, GROUND_Y + 12, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rope coils at the left edge.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(96, GROUND_Y + 96 - i * 2, 30 - i * 5, 9 - i * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Stacked crab pots at the right edge.
  ctx.fillStyle = '#4a3420';
  ctx.strokeStyle = '#2c1e10';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const px = 1150, py = GROUND_Y + 108 - i * 34;
    ctx.fillRect(px, py - 30, 56, 30);
    ctx.strokeRect(px, py - 30, 56, 30);
    ctx.beginPath();
    ctx.moveTo(px, py - 15); ctx.lineTo(px + 56, py - 15);
    ctx.moveTo(px + 14, py - 30); ctx.lineTo(px + 14, py);
    ctx.moveTo(px + 28, py - 30); ctx.lineTo(px + 28, py);
    ctx.moveTo(px + 42, py - 30); ctx.lineTo(px + 42, py);
    ctx.stroke();
  }
  // Pier posts at the far edge.
  ctx.fillStyle = '#3a2812';
  ctx.fillRect(40, GROUND_Y - 6, 14, 130);
  ctx.fillRect(1226, GROUND_Y - 6, 14, 130);
}

function drawCrowd(ctx, frame) {
  // A row of tiny watchers on the shore, behind the pier's far edge.
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 48 + (i % 3) * 9;
    const sway = Math.sin(frame * 0.04 + i * 1.9) * 2.5;
    const h = 16 + (i % 4) * 3;
    ctx.fillStyle = 'rgba(12, 14, 26, 0.9)';
    ctx.beginPath();
    ctx.arc(x + sway, 588 - h, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + sway - 4, 588 - h + 3, 8, h - 2);
    if (i % 4 === 0) {
      const glow = 0.5 + Math.sin(frame * 0.07 + i) * 0.3;
      ctx.fillStyle = `rgba(255, 180, 90, ${glow})`;
      ctx.beginPath();
      ctx.arc(x + sway + 10, 588 - h + 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
