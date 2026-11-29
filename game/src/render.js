// Tumbleworks rendering — flat colours, a workshop backdrop, soft shadows.

export function drawWorld(ctx, world, effects, t) {
  const W = world.width, H = world.height;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#232a35');
  sky.addColorStop(0.75, '#2e3745');
  sky.addColorStop(1, '#39434f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Faint blueprint grid on the back wall.
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < W; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, world.groundY); }
  for (let y = 40; y < world.groundY; y += 40) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  // Ground slab.
  ctx.fillStyle = '#1d232c';
  ctx.fillRect(0, world.groundY, W, H - world.groundY);
  ctx.fillStyle = '#4a5563';
  ctx.fillRect(0, world.groundY, W, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 20; x < W; x += 64) ctx.fillRect(x, world.groundY + 14, 30, 4);

  for (const b of world.bodies) drawBody(ctx, b, t);

  // Blast flashes and other one-shot effects.
  for (const fx of effects) {
    const life = fx.age / fx.ttl;
    if (life >= 1) continue;
    const r = fx.r * (0.4 + life * 0.9);
    const grad = ctx.createRadialGradient(fx.x, fx.y, 0, fx.x, fx.y, r);
    grad.addColorStop(0, `rgba(255,214,120,${0.85 * (1 - life)})`);
    grad.addColorStop(0.55, `rgba(244,120,40,${0.5 * (1 - life)})`);
    grad.addColorStop(1, 'rgba(244,120,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBody(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  // Soft shadow on the ground plane is faked with a darker underlay.
  if (b.kind === 'box') {
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-b.w / 2 + 1, -b.h / 2 + 1, b.w - 2, b.h - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    if (b.w > 60 && b.h <= 22) {
      ctx.beginPath(); ctx.moveTo(-b.w / 2 + 6, 0); ctx.lineTo(b.w / 2 - 6, 0); ctx.stroke();
    } else if (b.w >= 40 && b.h >= 40) {
      ctx.beginPath();
      ctx.moveTo(-b.w / 2 + 5, -b.h / 2 + 5); ctx.lineTo(b.w / 2 - 5, b.h / 2 - 5);
      ctx.moveTo(b.w / 2 - 5, -b.h / 2 + 5); ctx.lineTo(-b.w / 2 + 5, b.h / 2 - 5);
      ctx.stroke();
    }
  } else {
    const grad = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.35, b.r * 0.2, 0, 0, b.r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.25, b.color);
    grad.addColorStop(1, shade(b.color));
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2; ctx.stroke();
    if (b.label === 'bomb') {
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -b.r); ctx.quadraticCurveTo(6, -b.r - 9, 11, -b.r - 7); ctx.stroke();
      const flicker = 0.6 + 0.4 * Math.sin(t * 31);
      ctx.fillStyle = `rgba(255,190,60,${flicker})`;
      ctx.beginPath(); ctx.arc(12, -b.r - 7, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, ((n >> 16) & 255) - 70), g = Math.max(0, ((n >> 8) & 255) - 70), b = Math.max(0, (n & 255) - 70);
  return `rgb(${r},${g},${b})`;
}
