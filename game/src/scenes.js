// Tumbleworks scenes — preset constructions the player can drop in and
// knock down, plus the staged scenes the screenshots are taken from.
import { makeBox, makeCircle } from './physics.js';

export const WOOD = '#c98d4b';
export const WOOD_DARK = '#a96f35';
export const CRATE = '#d9a55c';
export const STEEL = '#d7dde6';
export const RUBBER = '#e4572e';
export const BOMB = '#33383f';

export function spawnCrate(world, x, y) {
  return world.add(makeBox(x, y, 46, 46, { color: CRATE, friction: 0.65 }));
}
export function spawnPlank(world, x, y, angle = 0) {
  return world.add(makeBox(x, y, 132, 18, { color: WOOD, angle, friction: 0.6 }));
}
export function spawnBeam(world, x, y, angle = 0) {
  return world.add(makeBox(x, y, 20, 118, { color: WOOD_DARK, angle, friction: 0.6 }));
}
export function spawnBall(world, x, y, big = false) {
  return world.add(makeCircle(x, y, big ? 27 : 16, {
    color: big ? STEEL : RUBBER, restitution: big ? 0.35 : 0.55, friction: 0.35, density: big ? 1.6 : 0.8,
  }));
}
export function spawnBomb(world, x, y) {
  const b = world.add(makeCircle(x, y, 15, { color: BOMB, restitution: 0.3, density: 1.4, label: 'bomb' }));
  return b;
}

export function buildTower(world, cx) {
  const gy = world.groundY;
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const y = gy - 23 - r * 47;
    spawnCrate(world, cx - 24, y);
    spawnCrate(world, cx + 24, y);
  }
  spawnPlank(world, cx, gy - rows * 47 - 12);
  spawnBall(world, cx, gy - rows * 47 - 42, true);
}

export function buildPyramid(world, cx) {
  const gy = world.groundY;
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    const y = gy - 23 - r * 47;
    for (let i = 0; i < n; i++) spawnCrate(world, cx + (i - (n - 1) / 2) * 48, y);
  }
  spawnBall(world, cx, gy - rows * 47 - 20, true);
}

export function buildBridge(world, cx) {
  const gy = world.groundY;
  for (const dx of [-150, 150]) {
    spawnCrate(world, cx + dx, gy - 23);
    spawnCrate(world, cx + dx, gy - 70);
    spawnCrate(world, cx + dx, gy - 117);
  }
  // One long deck beam across both piers (three loose planks end to end
  // just shove each other off — a single beam is how the yard builds it).
  world.add(makeBox(cx, gy - 148, 344, 16, { color: WOOD_DARK, friction: 0.6 }));
  spawnBall(world, cx, gy - 183, true);
}

// A little cart: a deck on two steel wheels with a crate for cargo.
export function buildCart(world, x) {
  const gy = world.groundY;
  world.add(makeCircle(x - 45, gy - 16, 16, { color: STEEL, friction: 0.3, restitution: 0.15 }));
  world.add(makeCircle(x + 45, gy - 16, 16, { color: STEEL, friction: 0.3, restitution: 0.15 }));
  world.add(makeBox(x, gy - 40, 150, 16, { color: WOOD, friction: 0.6 }));
  spawnCrate(world, x, gy - 71);
}

export function buildCastle(world, cx) {
  const gy = world.groundY;
  // Two five-crate towers (top edge at gy-234) with a buttress crate at
  // each base, one long roof beam across both towers, two crates and a
  // flag plank on top. (Free-standing thin beams on the towers tipped
  // and dragged the whole roof sideways — all-crate towers hold.)
  for (const dx of [-170, 170]) {
    for (let r = 0; r < 5; r++) spawnCrate(world, cx + dx, gy - 23 - r * 47);
    spawnCrate(world, cx + dx + (dx < 0 ? -47 : 47), gy - 23);
  }
  world.add(makeBox(cx, gy - 242, 384, 16, { color: WOOD_DARK, friction: 0.6 }));
  spawnCrate(world, cx - 40, gy - 273);
  spawnCrate(world, cx + 40, gy - 273);
  const flag = spawnPlank(world, cx, gy - 305);
  flag.color = '#e4572e';
  spawnBall(world, cx - 300, gy - 16);
  spawnBall(world, cx + 300, gy - 16);
}

export const PRESETS = {
  tower: buildTower,
  pyramid: buildPyramid,
  bridge: buildBridge,
  cart: buildCart,
  castle: buildCastle,
};
