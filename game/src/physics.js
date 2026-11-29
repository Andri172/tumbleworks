// Tumbleworks physics — a small original 2D rigid-body engine.
// Bodies are circles and rotated boxes. Gravity, impulse contacts with
// friction and restitution, a few solver iterations per step: enough for
// towers that stack, wobble and come down with a satisfying clatter.

let nextId = 1;

export function makeCircle(x, y, r, opts = {}) {
  const density = opts.density ?? 1;
  const mass = density * Math.PI * r * r * 0.01;
  return {
    id: nextId++, kind: 'circle', x, y, r,
    vx: opts.vx ?? 0, vy: opts.vy ?? 0, angle: opts.angle ?? 0, va: opts.va ?? 0,
    invMass: opts.static ? 0 : 1 / mass,
    invInertia: opts.static ? 0 : 1 / (0.5 * mass * r * r),
    restitution: opts.restitution ?? 0.25, friction: opts.friction ?? 0.45,
    color: opts.color ?? '#d7dde6', label: opts.label ?? '',
  };
}

export function makeBox(x, y, w, h, opts = {}) {
  const density = opts.density ?? 1;
  const mass = density * w * h * 0.01;
  return {
    id: nextId++, kind: 'box', x, y, w, h,
    vx: opts.vx ?? 0, vy: opts.vy ?? 0, angle: opts.angle ?? 0, va: opts.va ?? 0,
    invMass: opts.static ? 0 : 1 / mass,
    invInertia: opts.static ? 0 : 12 / (mass * (w * w + h * h)),
    restitution: opts.restitution ?? 0.12, friction: opts.friction ?? 0.6,
    color: opts.color ?? '#c98d4b', label: opts.label ?? '',
  };
}

function corners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  const pts = [];
  for (const [lx, ly] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) {
    pts.push([b.x + lx * c - ly * s, b.y + lx * s + ly * c]);
  }
  return pts;
}

function axesOf(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [[c, s], [-s, c]];
}

// Contact: {a, b, nx, ny, depth, px, py} with the normal pointing from a to b.
function collideCircleCircle(a, b, out) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const rr = a.r + b.r, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return;
  const d = Math.sqrt(d2) || 0.0001;
  const nx = dx / d, ny = dy / d, depth = rr - d;
  out.push({ a, b, nx, ny, depth, px: a.x + nx * (a.r - depth / 2), py: a.y + ny * (a.r - depth / 2) });
}

function collideCircleBox(circle, box, flip, out) {
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  const dx = circle.x - box.x, dy = circle.y - box.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const hw = box.w / 2, hh = box.h / 2;
  const qx = Math.max(-hw, Math.min(hw, lx)), qy = Math.max(-hh, Math.min(hh, ly));
  let nx, ny, depth, px, py;
  if (qx === lx && qy === ly) {
    // Circle centre is inside the box: push out along the smallest escape.
    const ex = hw - Math.abs(lx), ey = hh - Math.abs(ly);
    let lnx = 0, lny = 0, esc;
    if (ex < ey) { lnx = lx >= 0 ? 1 : -1; esc = ex; } else { lny = ly >= 0 ? 1 : -1; esc = ey; }
    const bc = Math.cos(box.angle), bs = Math.sin(box.angle);
    nx = lnx * bc - lny * bs; ny = lnx * bs + lny * bc;
    depth = esc + circle.r; px = circle.x; py = circle.y;
  } else {
    const ddx = lx - qx, ddy = ly - qy;
    const d2 = ddx * ddx + ddy * ddy;
    if (d2 >= circle.r * circle.r) return;
    const d = Math.sqrt(d2) || 0.0001;
    const bc = Math.cos(box.angle), bs = Math.sin(box.angle);
    const lnx = ddx / d, lny = ddy / d;
    nx = lnx * bc - lny * bs; ny = lnx * bs + lny * bc;
    depth = circle.r - d;
    px = box.x + qx * bc - qy * bs; py = box.y + qx * bs + qy * bc;
  }
  // (nx, ny) above points from the box toward the circle; the contact
  // convention is a-to-b, so the plain case (a = circle) negates it and the
  // flipped case (a = box) keeps it.
  if (flip) { out.push({ a: box, b: circle, nx, ny, depth, px, py }); }
  else out.push({ a: circle, b: box, nx: -nx, ny: -ny, depth, px, py });
}

function collideBoxBox(a, b, out) {
  const pa = corners(a), pb = corners(b);
  let best = null;
  for (const [ax, ay] of [...axesOf(a), ...axesOf(b)]) {
    let mnA = Infinity, mxA = -Infinity, mnB = Infinity, mxB = -Infinity;
    for (const [x, y] of pa) { const p = x * ax + y * ay; if (p < mnA) mnA = p; if (p > mxA) mxA = p; }
    for (const [x, y] of pb) { const p = x * ax + y * ay; if (p < mnB) mnB = p; if (p > mxB) mxB = p; }
    const overlap = Math.min(mxA, mxB) - Math.max(mnA, mnB);
    if (overlap <= 0) return;
    if (!best || overlap < best.depth) {
      const dir = (b.x - a.x) * ax + (b.y - a.y) * ay >= 0 ? 1 : -1;
      best = { nx: ax * dir, ny: ay * dir, depth: overlap };
    }
  }
  if (!best) return;
  // Contact points: vertices of either box inside the other, plus the
  // midpoint fallback so a face resting on a face still gets a point.
  const inside = (p, box) => {
    const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
    const dx = p[0] - box.x, dy = p[1] - box.y;
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    return Math.abs(lx) <= box.w / 2 + 0.5 && Math.abs(ly) <= box.h / 2 + 0.5;
  };
  const pts = [];
  for (const p of pa) if (inside(p, b)) pts.push(p);
  for (const p of pb) if (inside(p, a)) pts.push(p);
  if (pts.length === 0) {
    pts.push([(a.x + b.x) / 2 - best.nx * best.depth / 2, (a.y + b.y) / 2 - best.ny * best.depth / 2]);
  }
  for (const [px, py] of pts.slice(0, 2)) out.push({ a, b, nx: best.nx, ny: best.ny, depth: best.depth, px, py });
}

function solveContact(ct, dt) {
  const { a, b, nx, ny } = ct;
  const rax = ct.px - a.x, ray = ct.py - a.y;
  const rbx = ct.px - b.x, rby = ct.py - b.y;
  const rvx = (b.vx + -b.va * rby) - (a.vx + -a.va * ray);
  const rvy = (b.vy + b.va * rbx) - (a.vy + a.va * rax);
  const velAlongNormal = rvx * nx + rvy * ny;
  const raCn = rax * ny - ray * nx, rbCn = rbx * ny - rby * nx;
  const massNormal = a.invMass + b.invMass + a.invInertia * raCn * raCn + b.invInertia * rbCn * rbCn;
  if (massNormal <= 0) return;
  const rest = velAlongNormal < -60 ? Math.max(a.restitution, b.restitution) : 0;
  // Baumgarte bias: a contact already sunk past the slop asks for a little
  // separating velocity, so tall stacks hold their height instead of
  // slowly compressing like a spring.
  const bias = Math.min(Math.max(ct.depth - 0.5, 0) * 0.22 / dt, 240);
  let jimp = (-(1 + rest) * velAlongNormal + bias) / massNormal;
  if (jimp < 0) jimp = 0;
  applyImpulse(a, b, nx * jimp, ny * jimp, rax, ray, rbx, rby);
  // Friction, from the post-bounce relative velocity.
  const rvx2 = (b.vx + -b.va * rby) - (a.vx + -a.va * ray);
  const rvy2 = (b.vy + b.va * rbx) - (a.vy + a.va * rax);
  const tx = -ny, ty = nx;
  const velAlongTangent = rvx2 * tx + rvy2 * ty;
  const raCt = rax * ty - ray * tx, rbCt = rbx * ty - rby * tx;
  const massTangent = a.invMass + b.invMass + a.invInertia * raCt * raCt + b.invInertia * rbCt * rbCt;
  if (massTangent <= 0) return;
  let jt = -velAlongTangent / massTangent;
  const mu = Math.sqrt(a.friction * b.friction);
  jt = Math.max(-jimp * mu, Math.min(jimp * mu, jt));
  applyImpulse(a, b, tx * jt, ty * jt, rax, ray, rbx, rby);
}

function applyImpulse(a, b, ix, iy, rax, ray, rbx, rby) {
  a.vx -= ix * a.invMass; a.vy -= iy * a.invMass;
  a.va -= a.invInertia * (rax * iy - ray * ix);
  b.vx += ix * b.invMass; b.vy += iy * b.invMass;
  b.va += b.invInertia * (rbx * iy - rby * ix);
}

export class World {
  constructor(width, height) {
    this.width = width; this.height = height;
    this.gravity = 1500;
    this.bodies = [];
    const gy = height - 30;
    this.groundY = gy;
    const ground = makeBox(width / 2, gy + 25, width + 400, 50, { static: true, color: '#2c3440', friction: 0.9 });
    const left = makeBox(-25, height / 2, 50, height * 2, { static: true, color: '#2c3440' });
    const right = makeBox(width + 25, height / 2, 50, height * 2, { static: true, color: '#2c3440' });
    this.statics = [ground, left, right];
  }
  add(body) { this.bodies.push(body); return body; }
  clear() { this.bodies = []; }
  dynamicCount() { return this.bodies.length; }

  step(dt) {
    const sub = 3, sdt = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (const b of this.bodies) {
        b.vy += this.gravity * sdt;
        b.vx *= 0.999; b.vy *= 0.999; b.va *= 0.995;
        b.x += b.vx * sdt; b.y += b.vy * sdt; b.angle += b.va * sdt;
      }
      const contacts = [];
      const all = [...this.bodies, ...this.statics];
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          const a = all[i], b = all[j];
          if (a.invMass === 0 && b.invMass === 0) continue;
          if (a.kind === 'circle' && b.kind === 'circle') collideCircleCircle(a, b, contacts);
          else if (a.kind === 'circle') collideCircleBox(a, b, false, contacts);
          else if (b.kind === 'circle') collideCircleBox(b, a, true, contacts);
          else collideBoxBox(a, b, contacts);
        }
      }
      for (let it = 0; it < 8; it++) for (const ct of contacts) solveContact(ct, sdt);
      // Positional correction: push overlapping bodies apart, gently.
      for (const ct of contacts) {
        const total = ct.a.invMass + ct.b.invMass;
        if (total === 0) continue;
        const corr = Math.max(ct.depth - 0.5, 0) * 0.55 / total;
        ct.a.x -= ct.nx * corr * ct.a.invMass; ct.a.y -= ct.ny * corr * ct.a.invMass;
        ct.b.x += ct.nx * corr * ct.b.invMass; ct.b.y += ct.ny * corr * ct.b.invMass;
      }
      // Settle sleepy bodies so stacks come to rest instead of jittering.
      for (const b of this.bodies) {
        const sp2 = b.vx * b.vx + b.vy * b.vy;
        if (sp2 < 60 && Math.abs(b.va) < 0.25) { b.vx *= 0.9; b.vy *= 0.9; b.va *= 0.85; }
      }
    }
    // Drop anything that escaped the world.
    this.bodies = this.bodies.filter((b) => b.y < this.height + 300 && b.x > -300 && b.x < this.width + 300);
  }

  blast(x, y, radius, power) {
    for (const b of this.bodies) {
      const dx = b.x - x, dy = b.y - y;
      const d = Math.hypot(dx, dy);
      if (d > radius || d < 0.001) continue;
      // Lighter parts fly further: the kick scales against the body's mass
      // (a crate is ~21 units), clamped so nothing teleports.
      const mass = 1 / b.invMass;
      const scale = Math.max(0.25, Math.min(2.2, 14 / mass));
      const kick = Math.min((1 - d / radius) * power * scale, 2600);
      b.vx += (dx / d) * kick;
      b.vy += (dy / d) * kick - 260;
      b.va += (Math.random() - 0.5) * 9;
    }
  }

  shake(power) {
    for (const b of this.bodies) {
      b.vx += (Math.random() - 0.5) * power;
      b.vy -= Math.random() * power * 0.55;
      b.va += (Math.random() - 0.5) * 4;
    }
  }
}
