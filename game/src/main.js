// Tumbleworks — build it, then knock it down.
// A physics sandbox: spawn crates, planks, beams and balls, stack them into
// towers, bridges, carts and castles, then blast and shake them apart.
import { World } from './physics.js';
import { drawWorld } from './render.js';
import { PRESETS, spawnBall, spawnCrate, spawnPlank } from './scenes.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const world = new World(W, H);
const effects = [];
let tool = 'drag';
let running = true;
let pointer = { x: -99, y: -99, down: false };
let grabbed = null;
let elapsed = 0;

const countEl = document.getElementById('count');
const stateEl = document.getElementById('state');

function setTool(next) {
  tool = next;
  document.querySelectorAll('[data-tool]').forEach((el) => {
    el.classList.toggle('active', el.dataset.tool === next);
  });
  canvas.style.cursor = next === 'drag' ? 'grab' : 'crosshair';
}

document.querySelectorAll('[data-tool]').forEach((el) => {
  el.addEventListener('click', () => setTool(el.dataset.tool));
});
document.querySelectorAll('[data-preset]').forEach((el) => {
  el.addEventListener('click', () => {
    const build = PRESETS[el.dataset.preset];
    if (build) build(world, 300 + Math.random() * (W - 600));
  });
});
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-shake').addEventListener('click', () => world.shake(420));
document.getElementById('btn-clear').addEventListener('click', () => world.clear());

function togglePause() {
  running = !running;
  document.getElementById('btn-pause').textContent = running ? '⏸ Pause' : '▶ Run';
  stateEl.textContent = running ? 'running' : 'paused';
}

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (canvas.width / rect.width),
    y: (evt.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointerdown', (evt) => {
  const p = canvasPos(evt);
  pointer = { ...p, down: true };
  if (tool === 'crate') spawnCrate(world, p.x, p.y);
  else if (tool === 'plank') spawnPlank(world, p.x, p.y, Math.random() * 0.2 - 0.1);
  else if (tool === 'ball') spawnBall(world, p.x, p.y, Math.random() < 0.35);
  else if (tool === 'bomb') {
    world.blast(p.x, p.y, 210, 1500);
    effects.push({ x: p.x, y: p.y, r: 210, age: 0, ttl: 0.45 });
  } else {
    // Drag: grab the topmost body under the pointer.
    grabbed = null;
    for (let i = world.bodies.length - 1; i >= 0; i--) {
      const b = world.bodies[i];
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      const reach = b.kind === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
      if (d < reach + 6) { grabbed = b; break; }
    }
    if (grabbed) canvas.style.cursor = 'grabbing';
  }
});
canvas.addEventListener('pointermove', (evt) => { pointer = { ...canvasPos(evt), down: pointer.down }; });
canvas.addEventListener('pointerup', () => { pointer.down = false; grabbed = null; canvas.style.cursor = tool === 'drag' ? 'grab' : 'crosshair'; });
canvas.addEventListener('pointerleave', () => { pointer.down = false; grabbed = null; });

window.addEventListener('keydown', (evt) => {
  if (evt.key === ' ') { evt.preventDefault(); togglePause(); }
  else if (evt.key === '1') setTool('drag');
  else if (evt.key === '2') setTool('crate');
  else if (evt.key === '3') setTool('plank');
  else if (evt.key === '4') setTool('ball');
  else if (evt.key === '5') setTool('bomb');
  else if (evt.key.toLowerCase() === 's') world.shake(420);
  else if (evt.key.toLowerCase() === 'c') world.clear();
});

const MAX_BODIES = 260;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = 1 / 60;
  if (running) {
    if (grabbed) {
      // A stiff spring pulls the grabbed body toward the pointer.
      grabbed.vx += (pointer.x - grabbed.x) * 22 * dt * 8;
      grabbed.vy += (pointer.y - grabbed.y) * 22 * dt * 8;
      grabbed.vx *= 0.86; grabbed.vy *= 0.86; grabbed.va *= 0.8;
    }
    world.step(dt);
    elapsed += dt;
    if (world.bodies.length > MAX_BODIES) world.bodies.splice(0, world.bodies.length - MAX_BODIES);
  }
  for (const fx of effects) fx.age += dt;
  drawWorld(ctx, world, effects.filter((fx) => fx.age < fx.ttl), elapsed);
  drawGhost();
  countEl.textContent = `${world.bodies.length} parts`;
}

function drawGhost() {
  if (tool === 'drag' || tool === 'bomb' || pointer.x < 0) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  if (tool === 'crate') {
    ctx.fillStyle = '#d9a55c';
    ctx.fillRect(pointer.x - 23, pointer.y - 23, 46, 46);
    ctx.strokeRect(pointer.x - 23, pointer.y - 23, 46, 46);
  } else if (tool === 'plank') {
    ctx.fillStyle = '#c98d4b';
    ctx.fillRect(pointer.x - 66, pointer.y - 9, 132, 18);
    ctx.strokeRect(pointer.x - 66, pointer.y - 9, 132, 18);
  } else if (tool === 'ball') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// ---- deterministic screenshot scenes (?shot=<name>) -----------------------
function seedRandom(seed) {
  let s = seed >>> 0;
  Math.random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function runSteps(n) { for (let i = 0; i < n; i++) world.step(1 / 60); }

const SHOTS = {
  motion() {
    PRESETS.pyramid(world, 400);
    PRESETS.tower(world, 930);
    runSteps(50);
    for (let i = 0; i < 7; i++) spawnBall(world, 180 + i * 130, 60 + (i % 3) * 40, i % 3 === 0);
    runSteps(16);
  },
  collapse() {
    PRESETS.tower(world, 640);
    runSteps(55);
    world.blast(600, world.groundY - 30, 230, 1700);
    effects.push({ x: 600, y: world.groundY - 30, r: 230, age: 0.08, ttl: 0.6 });
    runSteps(22);
  },
  toolbar() {
    PRESETS.bridge(world, 560);
    PRESETS.cart(world, 1010);
    runSteps(48);
    setTool('plank');
    pointer = { x: 300, y: 210, down: false };
  },
  castle() {
    PRESETS.castle(world, 640);
    runSteps(110);
  },
};

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot && SHOTS[shot]) {
  seedRandom(1234);
  running = false;
  SHOTS[shot]();
  drawWorld(ctx, world, effects, 1.5);
  drawGhost();
  countEl.textContent = `${world.bodies.length} parts`;
  window.__shotReady = true;
} else {
  PRESETS.tower(world, 400);
  PRESETS.pyramid(world, 900);
  requestAnimationFrame(frame);
}

// Hooks for the headless smoke test.
window.__tumble = { world, runSteps, PRESETS };
