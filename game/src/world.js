// The simulation: a turkey auto-running right across a farmyard that scrolls past it, a
// farmer closing in from the left, and everything that can happen between them. Pure rules,
// no drawing and no sound: step(dt, controls, demo) advances one fixed step and returns the
// events it raised as bit flags, which the loop in main.js turns into sound and announcements.
//
// controls is { jump, duck }: jump is a press (this step only), duck is held. With demo set,
// the world steers itself with a simple pilot, takes no damage and keeps no score: that is
// the title screen's backdrop, the turkey running its farmyard forever.
import {
  CORN,
  ESCAPE_METERS,
  FIELD,
  HEARTS,
  OBSTACLE,
  POOL,
  PX_PER_METER,
  RUN,
  TURKEY,
} from './config.js';
import { randRange } from './random.js';

export const EVENT_JUMP = 1;
export const EVENT_PICKUP = 2;
export const EVENT_HIT = 4;
export const EVENT_WIN = 8;
export const EVENT_OVER = 16;

export const KIND_OVEN = 'oven';
export const KIND_BLOCK = 'block';
export const KIND_CLEAVER = 'cleaver';

/** How much an AABB may overlap before it counts: hitboxes are a little kinder than the art. */
const FORGIVE = 6;

export function createWorld(random) {
  const obstacles = [];
  for (let i = 0; i < POOL.obstacles; i += 1) {
    obstacles.push({ active: false, kind: KIND_OVEN, x: 0, w: 0, y0: 0, y1: 0 });
  }
  const pickups = [];
  for (let i = 0; i < POOL.pickups; i += 1) {
    pickups.push({ active: false, x: 0, y: 0, phase: 0 });
  }

  const state = {
    time: 0,
    scrollPx: 0,
    distanceM: 0,
    score: 0,
    cornCount: 0,
    hearts: HEARTS,
    meter: 0,
    outcome: null,
    speedNow: RUN.startSpeed,
    slowTimer: 0,
    lastHitAt: -Infinity,
    turkey: {
      y: 0,
      vy: 0,
      grounded: true,
      ducking: false,
      invuln: 0,
      coyote: 0,
      buffer: 0,
      runPhase: 0,
      wingPhase: 0,
    },
    farmer: { x: -280, runPhase: 0 },
    obstacles,
    pickups,
    nextObstacleAt: 0,
    nextCornAt: 0,
  };

  function reset() {
    state.time = 0;
    state.scrollPx = 0;
    state.distanceM = 0;
    state.score = 0;
    state.cornCount = 0;
    state.hearts = HEARTS;
    state.meter = 0;
    state.outcome = null;
    state.speedNow = RUN.startSpeed;
    state.slowTimer = 0;
    state.lastHitAt = -Infinity;
    Object.assign(state.turkey, {
      y: 0,
      vy: 0,
      grounded: true,
      ducking: false,
      invuln: 0,
      coyote: 0,
      buffer: 0,
      runPhase: 0,
      wingPhase: 0,
    });
    state.farmer.x = -280;
    state.farmer.runPhase = 0;
    for (const ob of obstacles) ob.active = false;
    for (const corn of pickups) corn.active = false;
    // Breathing room at the start: the first trial and the first corn come a little late.
    state.nextObstacleAt = 1500;
    state.nextCornAt = 850;
  }

  function difficulty() {
    return Math.min(1, state.distanceM / ESCAPE_METERS);
  }

  function spawnObstacle(at) {
    const slot = obstacles.find((ob) => !ob.active);
    if (slot === undefined) return;
    const roll = random();
    // Cleavers join in once the run is under way; ovens are the staple throughout.
    const kind =
      roll < 0.38 ? KIND_OVEN : roll < 0.68 ? KIND_BLOCK : state.distanceM < 40 ? KIND_BLOCK : KIND_CLEAVER;
    const spec = OBSTACLE[kind];
    slot.active = true;
    slot.kind = kind;
    slot.x = at;
    slot.w = spec.w;
    slot.y0 = spec.y0;
    slot.y1 = spec.y1;
  }

  function spawnCornRow(at) {
    const arc = random() < 0.55;
    const count = 3 + Math.floor(random() * 3);
    for (let i = 0; i < count; i += 1) {
      const slot = pickups.find((corn) => !corn.active);
      if (slot === undefined) return;
      // A low line along the ground, or an arc that follows a jump's rise and fall.
      const lift = arc && count > 1 ? Math.sin((Math.PI * i) / (count - 1)) * 118 : 0;
      slot.active = true;
      slot.x = at + i * CORN.spacing;
      slot.y = 34 + lift;
      slot.phase = random() * Math.PI * 2;
    }
  }

  function spawnAhead() {
    const horizon = state.scrollPx + FIELD.width + 260;
    while (state.nextObstacleAt < horizon) {
      spawnObstacle(state.nextObstacleAt);
      const gap =
        randRange(random, 500, 880) * (1 - 0.25 * difficulty()) + state.speedNow * 0.35;
      state.nextObstacleAt += gap;
    }
    while (state.nextCornAt < horizon) {
      spawnCornRow(state.nextCornAt);
      state.nextCornAt += randRange(random, 760, 1500);
    }
  }

  /** The turkey's collision box in world terms: left edge, width, and heights off the ground. */
  function turkeyBox() {
    const t = state.turkey;
    const ducking = t.ducking && t.grounded;
    return {
      x: state.scrollPx + TURKEY.x,
      w: ducking ? TURKEY.duckWidth : TURKEY.width,
      y0: t.y,
      y1: t.y + (ducking ? TURKEY.duckHeight : TURKEY.height),
    };
  }

  /** The title screen's pilot: jump the ground trials, duck the cleavers, never think ahead. */
  function demoControls() {
    const t = state.turkey;
    const front = state.scrollPx + TURKEY.x + TURKEY.width;
    let jump = false;
    let duck = false;
    for (const ob of obstacles) {
      if (!ob.active) continue;
      if (ob.x + ob.w < state.scrollPx + TURKEY.x - 24) continue;
      const dist = ob.x - front;
      if (ob.kind === KIND_CLEAVER) {
        if (dist < 210 && ob.x + ob.w > state.scrollPx + TURKEY.x - 24) duck = true;
      } else if (dist >= 0 && dist < state.speedNow * 0.33 && t.grounded) {
        jump = true;
      }
    }
    return { jump, duck };
  }

  function step(dt, controls, demo) {
    if (state.outcome !== null) {
      // The run is decided; only the clock and a idle wing keep moving, for the end screens.
      state.time += dt;
      state.turkey.wingPhase += dt * 2;
      return 0;
    }
    let events = 0;
    const input = demo ? demoControls() : controls;
    const t = state.turkey;
    state.time += dt;

    // Speed, and the world scrolling past a turkey that stays at TURKEY.x on screen.
    const target = RUN.startSpeed + (RUN.maxSpeed - RUN.startSpeed) * difficulty();
    state.slowTimer = Math.max(0, state.slowTimer - dt);
    state.speedNow = target * (state.slowTimer > 0 ? RUN.hitSlow : 1);
    state.scrollPx += state.speedNow * dt;
    if (!demo) state.distanceM = state.scrollPx / PX_PER_METER;

    // Jumping: a buffered press, a coyote's grace, gravity, and a duck that slams back down.
    if (input.jump) t.buffer = TURKEY.jumpBuffer;
    else t.buffer = Math.max(0, t.buffer - dt);
    if (t.grounded) t.coyote = TURKEY.coyote;
    else t.coyote = Math.max(0, t.coyote - dt);
    if (t.buffer > 0 && t.coyote > 0) {
      t.vy = TURKEY.jumpVelocity;
      t.grounded = false;
      t.buffer = 0;
      t.coyote = 0;
      events |= EVENT_JUMP;
    }
    t.ducking = input.duck;
    if (!t.grounded) {
      t.vy -= TURKEY.gravity * dt;
      if (input.duck) t.vy -= TURKEY.fastFall * dt;
      t.y += t.vy * dt;
      if (t.y <= 0) {
        t.y = 0;
        t.vy = 0;
        t.grounded = true;
      }
    }
    t.invuln = Math.max(0, t.invuln - dt);
    t.runPhase += dt * (state.speedNow / 44);
    t.wingPhase += dt * (t.grounded ? 2.5 : 11);

    spawnAhead();
    const box = turkeyBox();

    // Obstacles: retire what is behind, and judge what the turkey has run into.
    for (const ob of obstacles) {
      if (!ob.active) continue;
      if (ob.x + ob.w < state.scrollPx - 90) {
        ob.active = false;
        continue;
      }
      if (demo || t.invuln > 0) continue;
      const hit =
        ob.x < box.x + box.w - FORGIVE &&
        ob.x + ob.w > box.x + FORGIVE &&
        ob.y0 < box.y1 - FORGIVE &&
        ob.y1 > box.y0 + FORGIVE;
      if (!hit) continue;
      ob.active = false;
      state.hearts -= 1;
      state.meter = Math.min(1, state.meter + RUN.hitMeter);
      state.lastHitAt = state.time;
      state.slowTimer = RUN.hitSlowTime;
      t.invuln = TURKEY.invulnerable;
      events |= EVENT_HIT;
      if (state.hearts <= 0) {
        state.outcome = 'caught';
        events |= EVENT_OVER;
      }
    }

    // Corn: a cob is taken when its centre comes within reach of the turkey's box.
    for (const corn of pickups) {
      if (!corn.active) continue;
      if (corn.x < state.scrollPx - 60) {
        corn.active = false;
        continue;
      }
      if (demo) continue;
      const cx = box.x + box.w / 2;
      const cy = (box.y0 + box.y1) / 2;
      if (Math.abs(corn.x - cx) < box.w / 2 + CORN.radius && Math.abs(corn.y - cy) < (box.y1 - box.y0) / 2 + CORN.radius) {
        corn.active = false;
        state.cornCount += 1;
        events |= EVENT_PICKUP;
      }
    }

    // The farmer: the meter fills as he closes in over time and jumps at every stumble;
    // it drains while the turkey runs clean. He walks the left edge in from off-screen.
    if (!demo) {
      const fill = RUN.meterFillStart + (RUN.meterFillEnd - RUN.meterFillStart) * difficulty();
      state.meter += fill * dt;
      if (state.time - state.lastHitAt > RUN.drainDelay) state.meter -= RUN.meterDrain * dt;
      state.meter = Math.min(1, Math.max(0, state.meter));
      if (state.meter >= 1 && state.outcome === null) {
        state.outcome = 'caught';
        state.farmer.x = Math.max(state.farmer.x, TURKEY.x - 118);
        events |= EVENT_OVER;
      }
      state.score = state.cornCount * CORN.points + Math.floor(state.distanceM) * 2;
      if (state.distanceM >= ESCAPE_METERS && state.outcome === null) {
        state.outcome = 'escaped';
        events |= EVENT_WIN;
      }
    }
    const farmerTarget = -230 + state.meter * (TURKEY.x + 150);
    state.farmer.x += (farmerTarget - state.farmer.x) * Math.min(1, dt * 2.6);
    state.farmer.runPhase += dt * 11;

    return events;
  }

  reset();
  return { state, reset, step };
}
