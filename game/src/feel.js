// feel.js — particles, floating numbers, harvest bursts. Feedback on the
// same frame as the action (criterion 3): plant plip, water splash,
// harvest chime burst, pest squish, EMBER BLOOM eruption.
export function newFeel() {
  return { particles: [], floaters: [] };
}

export function burst(feel, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 90) * (0.4 + Math.random() * 0.8);
    feel.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 0.7 + Math.random() * 0.4, max: 1.1, color, r: 2 + Math.random() * 3,
    });
  }
}

export function bloomBurst(feel, x, y) {
  burst(feel, x, y, '#ffd94d', 26, 150);
  burst(feel, x, y, '#ff8c42', 14, 110);
  burst(feel, x, y, '#fff3c4', 10, 70);
}

export function floater(feel, x, y, text, color) {
  feel.floaters.push({ x, y, text, color: color || '#ffd94d', life: 1.4, max: 1.4 });
}

export function updateFeel(feel, dt) {
  for (const p of feel.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  feel.particles = feel.particles.filter((p) => p.life > 0);
  for (const f of feel.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  feel.floaters = feel.floaters.filter((f) => f.life > 0);
}

export function drawFeel(ctx, feel) {
  for (const p of feel.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of feel.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 0.7);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#241a10';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}
