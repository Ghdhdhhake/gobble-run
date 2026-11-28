// Farm Roundup rules, exercised headlessly: the simulation is DOM-free, so node can drive
// it step by step and check the numbers the player will feel — movement, the net, the
// combo, the bait, the dash, the golden visitor, and how a day is won and lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HUNT } from '../game/src/config.js';
import { createRandom } from '../game/src/random.js';
import { createHuntWorld, HUNT_OBSTACLES } from '../game/src/hunt-world.js';

const STEP = 1 / 60;
const IDLE = {};

function makeWorld(seed = 7) {
  return createHuntWorld(createRandom(seed));
}

/** Advance the world for `seconds` of game time under the same controls. */
function run(world, seconds, controls = IDLE) {
  const steps = Math.round(seconds / STEP);
  let events = 0;
  for (let i = 0; i < steps; i += 1) events |= world.step(STEP, controls);
  return events;
}

/** Empty the field, so a test arranges exactly the turkeys it means to. */
function clearField(world) {
  for (const tk of world.state.turkeys) tk.active = false;
}

/** Bring one turkey in at an exact spot (the state is plain data; tests may arrange it). */
function placeTurkey(world, x, y) {
  const tk = world.state.turkeys.find((t) => !t.active);
  assert.ok(tk, 'a spare turkey to place');
  tk.active = true;
  tk.x = x;
  tk.y = y;
  tk.golden = false;
  tk.goldenLeft = 0;
  tk.heading = 0;
  tk.turnTimer = 1;
  return tk;
}

function overlapsObstacle(x, y, half) {
  return HUNT_OBSTACLES.some(
    (ob) => x + half > ob.x && x - half < ob.x + ob.w && y + half > ob.y && y - half < ob.y + ob.h,
  );
}

test('diagonal movement is normalised: no faster than a straight line', () => {
  const world = makeWorld();
  clearField(world);
  const { farmer } = world.state;
  farmer.x = 300;
  farmer.y = 300; // open grass with a clear diagonal ahead
  run(world, 1, { moveX: 1, moveY: 1 });
  const dx = farmer.x - 300;
  const dy = farmer.y - 300;
  const dist = Math.hypot(dx, dy);
  assert.ok(Math.abs(dist - HUNT.farmer.speed) < 3, `moved ${dist}, expected ~${HUNT.farmer.speed}`);
  assert.ok(Math.abs(dx - dy) < 3, `diagonal split uneven: ${dx} vs ${dy}`);
});

test('the farmer is clamped to the fence line', () => {
  const world = makeWorld();
  const { farmer } = world.state;
  farmer.y = 414; // the dirt lane: a clear run to the west fence
  run(world, 6, { moveX: -1, moveY: 0 });
  const b = HUNT.bounds;
  assert.equal(farmer.x, b.x + HUNT.farmer.radius);
  run(world, 6, { moveX: 0, moveY: -1 });
  assert.equal(farmer.y, b.y + HUNT.farmer.radius);
});

test('the farmer cannot walk through the barn', () => {
  const world = makeWorld();
  const barn = HUNT_OBSTACLES.find((ob) => ob.kind === 'barn');
  const { farmer } = world.state;
  farmer.x = barn.x - 40;
  farmer.y = barn.y + barn.h / 2;
  run(world, 3, { moveX: 1, moveY: 0 });
  assert.ok(!overlapsObstacle(farmer.x, farmer.y, HUNT.farmer.radius), 'farmer ended inside the barn');
  assert.ok(farmer.x + HUNT.farmer.radius <= barn.x + 0.001, `farmer crossed the wall: ${farmer.x}`);
});

test('the net lands only after its windup, and catches what is inside', () => {
  const world = makeWorld();
  clearField(world);
  const { farmer, net } = world.state;
  farmer.faceX = 1;
  farmer.faceY = 0;
  const tk = placeTurkey(world, farmer.x + HUNT.net.reach, farmer.y);
  world.step(STEP, { castNet: true });
  run(world, HUNT.net.windup - 0.1);
  assert.equal(world.state.caught, 0, 'caught before the net landed');
  assert.equal(net.phase, 'windup');
  run(world, 0.2);
  assert.equal(world.state.caught, 1, 'the turkey in the ring was not caught');
  assert.equal(tk.active, false);
});

test('one net can catch several turkeys at once', () => {
  const world = makeWorld();
  clearField(world);
  const { farmer } = world.state;
  farmer.faceX = 0;
  farmer.faceY = 1;
  // Both start on the ring the net will fall on; they bolt straight away from the
  // farmer as it winds up, which keeps them inside its radius when it lands.
  placeTurkey(world, farmer.x, farmer.y + HUNT.net.reach);
  placeTurkey(world, farmer.x + 10, farmer.y + HUNT.net.reach);
  world.step(STEP, { castNet: true });
  run(world, HUNT.net.windup + 0.1);
  assert.equal(world.state.caught, 2);
  assert.equal(world.state.score, 2 * HUNT.combo.base, 'a first catch pays base per bird');
});

test('chained catches build the combo; a quiet spell lets it lapse', () => {
  const world = makeWorld();
  const { farmer } = world.state;
  farmer.faceX = 1;
  farmer.faceY = 0;
  const catchOne = () => {
    clearField(world);
    placeTurkey(world, farmer.x + HUNT.net.reach, farmer.y);
    world.step(STEP, { castNet: true });
    run(world, HUNT.net.windup + 0.05);
    // Wait out the net's cycle before the next throw.
    run(world, HUNT.net.cooldown + 0.1);
  };
  catchOne();
  assert.equal(world.state.score, HUNT.combo.base);
  assert.equal(world.state.combo, 1);
  catchOne();
  assert.equal(world.state.combo, 2);
  assert.equal(world.state.score, HUNT.combo.base + 2 * HUNT.combo.base);
  run(world, HUNT.combo.window + 0.2);
  assert.equal(world.state.combo, 0, 'combo should lapse when the window closes');
  catchOne();
  assert.equal(world.state.score, HUNT.combo.base + 2 * HUNT.combo.base + HUNT.combo.base);
});

test('bait costs a charge, lures a turkey in, and refills over time', () => {
  const world = makeWorld();
  clearField(world);
  const { farmer } = world.state;
  const tk = placeTurkey(world, farmer.x - 230, farmer.y);
  world.step(STEP, { dropBait: true });
  assert.equal(world.state.baitCharges, HUNT.bait.charges - 1);
  assert.equal(world.state.bait.active, true);
  // The farmer steps away; the turkey should close on the pile, not wander off.
  farmer.x = HUNT.bounds.x + 60;
  farmer.y = HUNT.bounds.y + HUNT.bounds.h - 60;
  const before = Math.hypot(tk.x - world.state.bait.x, tk.y - world.state.bait.y);
  run(world, 1.2);
  const after = Math.hypot(tk.x - world.state.bait.x, tk.y - world.state.bait.y);
  assert.ok(after < before - 40, `turkey did not come to the bait: ${before} -> ${after}`);
  run(world, HUNT.bait.refill + 0.2);
  assert.equal(world.state.baitCharges, HUNT.bait.charges, 'the spent charge did not refill');
});

test('the dash is a burst, and it cools down before it can burst again', () => {
  const world = makeWorld();
  clearField(world);
  const { farmer } = world.state;
  farmer.x = 300;
  farmer.y = 620;
  world.step(STEP, { dash: true, moveX: 1, moveY: 0 });
  const dashedFrom = farmer.x;
  run(world, 0.25, { moveX: 1, moveY: 0 });
  const dashGain = farmer.x - dashedFrom;
  assert.ok(dashGain > HUNT.farmer.speed * 0.25 * 1.5, `dash barely moved him: ${dashGain}`);
  // Straight back onto the button: still cooling, so this stretch is at walking pace.
  world.step(STEP, { dash: true, moveX: 1, moveY: 0 });
  const walkedFrom = farmer.x;
  run(world, 0.25, { moveX: 1, moveY: 0 });
  const walkGain = farmer.x - walkedFrom;
  assert.ok(walkGain < dashGain * 0.75, `second dash fired during cooldown: ${walkGain}`);
  run(world, HUNT.dash.cooldown);
  world.step(STEP, { dash: true, moveX: 1, moveY: 0 });
  assert.ok(world.state.farmer.dashTime > 0, 'dash did not fire again after its cooldown');
});

test('a golden turkey turns up on schedule and pays triple', () => {
  const world = makeWorld(3);
  let golden = null;
  for (let i = 0; i < Math.round(30 / STEP) && golden === null; i += 1) {
    world.step(STEP, IDLE);
    golden = world.state.turkeys.find((tk) => tk.active && tk.golden) ?? null;
  }
  assert.ok(golden !== null, 'no golden turkey appeared within 30 seconds');
  assert.ok(world.state.time >= HUNT.golden.firstAt - STEP, 'golden arrived before its time');
  // Catch it: park it in the net's ring and throw. It bolts as the net winds up, but
  // straight away from the farmer — not far enough to leave the ring.
  const { farmer } = world.state;
  farmer.faceX = 1;
  farmer.faceY = 0;
  golden.x = farmer.x + HUNT.net.reach;
  golden.y = farmer.y;
  const scoreBefore = world.state.score;
  world.step(STEP, { castNet: true });
  run(world, HUNT.net.windup + 0.1);
  assert.equal(world.state.score - scoreBefore, HUNT.combo.base * HUNT.golden.mult);
});

test('catching the twelfth turkey wins the day', () => {
  const world = makeWorld();
  const { farmer } = world.state;
  farmer.faceX = 1;
  farmer.faceY = 0;
  for (let n = 0; n < HUNT.goal; n += 1) {
    clearField(world);
    placeTurkey(world, farmer.x + HUNT.net.reach, farmer.y);
    world.step(STEP, { castNet: true });
    run(world, HUNT.net.windup + 0.05);
    run(world, HUNT.net.cooldown + 0.1);
  }
  assert.equal(world.state.caught, HUNT.goal);
  assert.equal(world.state.outcome, 'won');
  assert.ok(world.state.timeLeft > 0, 'won only after the bell');
});

test('an empty-handed sunset loses the day', () => {
  const world = makeWorld();
  run(world, HUNT.duration + 0.1);
  assert.equal(world.state.outcome, 'lost');
  assert.equal(world.state.timeLeft, 0);
});

test('reset deals a fresh farm', () => {
  const world = makeWorld();
  run(world, 5, { moveX: 1, moveY: 1 });
  world.step(STEP, { dropBait: true });
  world.reset();
  const s = world.state;
  assert.equal(s.caught, 0);
  assert.equal(s.score, 0);
  assert.equal(s.combo, 0);
  assert.equal(s.timeLeft, HUNT.duration);
  assert.equal(s.outcome, null);
  assert.equal(s.baitCharges, HUNT.bait.charges);
  assert.equal(s.bait.active, false);
  assert.equal(s.farmer.x, HUNT.farmer.startX);
  assert.equal(s.farmer.y, HUNT.farmer.startY);
  assert.equal(s.turkeys.filter((tk) => tk.active).length, HUNT.turkey.field);
});
