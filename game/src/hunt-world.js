// The Farm Roundup simulation: a farmer, a net, three handfuls of corn bait and a dozen
// turkeys in a fenced autumn farm, against a one-minute sunset. Pure rules like world.js —
// no drawing, no sound, no DOM: step(dt, controls) advances one fixed step and returns the
// events it raised as bit flags for the loop in hunt-main.js.
//
// controls is { moveX, moveY } for held movement (any magnitude; it is normalised),
// { target } for a clicked point to walk to, and the one-step presses castNet, dropBait
// and dash. The same seed deals the same farm: the same wander, the same golden visits.
import { HUNT } from './config.js';
import { randRange } from './random.js';

export const HUNT_EVENT_CATCH = 1;
export const HUNT_EVENT_GOLDEN = 2;
export const HUNT_EVENT_NET = 4;
export const HUNT_EVENT_BAIT = 8;
export const HUNT_EVENT_DASH = 16;
export const HUNT_EVENT_WIN = 32;
export const HUNT_EVENT_LOSE = 64;

/**
 * The farm's furniture, as plain rectangles: what the farmer and the turkeys cannot walk
 * through, and what hunt-render.js paints. The dirt paths are only paint; these are not.
 */
export const HUNT_OBSTACLES = [
  { kind: 'barn', x: 116, y: 92, w: 224, h: 148 },
  { kind: 'pond', x: 116, y: 452, w: 208, h: 128 },
  { kind: 'corn', x: 836, y: 108, w: 216, h: 116 },
  { kind: 'corn', x: 836, y: 436, w: 216, h: 116 },
  { kind: 'hay', x: 548, y: 300, w: 58, h: 42 },
  { kind: 'hay', x: 664, y: 512, w: 58, h: 42 },
];

const TURKEY_POOL = 18;

export function createHuntWorld(random) {
  const turkeys = [];
  for (let i = 0; i < TURKEY_POOL; i += 1) {
    turkeys.push({ active: false, x: 0, y: 0, heading: 0, turnTimer: 0, walkPhase: 0, golden: false, goldenLeft: 0 });
  }

  const state = {
    time: 0,
    timeLeft: HUNT.duration,
    caught: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    outcome: null,
    farmer: {
      x: HUNT.farmer.startX,
      y: HUNT.farmer.startY,
      faceX: 0,
      faceY: 1,
      dashTime: 0,
      dashCooldown: 0,
    },
    net: { phase: 'ready', timer: 0, cooldown: 0, x: 0, y: 0, showTimer: 0 },
    bait: { active: false, x: 0, y: 0, timer: 0 },
    baitCharges: HUNT.bait.charges,
    baitRefillTimer: HUNT.bait.refill,
    goldenTimer: HUNT.golden.firstAt,
    spawnTimer: 0,
    lastCatch: null,
    turkeys,
  };

  /** Keep a round actor (centre x/y, half-size `half`) inside the fence and out of the furniture. */
  function clampAndPush(p, half) {
    const b = HUNT.bounds;
    p.x = Math.min(b.x + b.w - half, Math.max(b.x + half, p.x));
    p.y = Math.min(b.y + b.h - half, Math.max(b.y + half, p.y));
    for (const ob of HUNT_OBSTACLES) {
      const overlap =
        p.x + half > ob.x && p.x - half < ob.x + ob.w && p.y + half > ob.y && p.y - half < ob.y + ob.h;
      if (!overlap) continue;
      const left = p.x + half - ob.x;
      const right = ob.x + ob.w - (p.x - half);
      const top = p.y + half - ob.y;
      const bottom = ob.y + ob.h - (p.y - half);
      const min = Math.min(left, right, top, bottom);
      if (min === left) p.x = ob.x - half;
      else if (min === right) p.x = ob.x + ob.w + half;
      else if (min === top) p.y = ob.y - half;
      else p.y = ob.y + ob.h + half;
    }
  }

  /** Move an actor by (dx, dy), one axis at a time so it slides along whatever it meets. */
  function slide(p, dx, dy, half) {
    p.x += dx;
    clampAndPush(p, half);
    p.y += dy;
    clampAndPush(p, half);
  }

  function spawnTurkey() {
    const slot = turkeys.find((tk) => !tk.active);
    if (slot === undefined) return;
    const b = HUNT.bounds;
    for (let tries = 0; tries < 16; tries += 1) {
      const x = randRange(random, b.x + 40, b.x + b.w - 40);
      const y = randRange(random, b.y + 40, b.y + b.h - 40);
      const probe = { x, y };
      clampAndPush(probe, HUNT.turkey.radius + 4);
      if (probe.x !== x || probe.y !== y) continue; // landed in the furniture: try again
      const away = Math.hypot(x - state.farmer.x, y - state.farmer.y);
      if (away < 180) continue;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.heading = randRange(random, 0, Math.PI * 2);
      slot.turnTimer = randRange(random, 0.4, 2);
      slot.walkPhase = randRange(random, 0, 6);
      slot.golden = false;
      slot.goldenLeft = 0;
      return;
    }
  }

  function reset() {
    state.time = 0;
    state.timeLeft = HUNT.duration;
    state.caught = 0;
    state.score = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.outcome = null;
    Object.assign(state.farmer, {
      x: HUNT.farmer.startX,
      y: HUNT.farmer.startY,
      faceX: 0,
      faceY: 1,
      dashTime: 0,
      dashCooldown: 0,
    });
    Object.assign(state.net, { phase: 'ready', timer: 0, cooldown: 0, x: 0, y: 0, showTimer: 0 });
    Object.assign(state.bait, { active: false, x: 0, y: 0, timer: 0 });
    state.baitCharges = HUNT.bait.charges;
    state.baitRefillTimer = HUNT.bait.refill;
    state.goldenTimer = HUNT.golden.firstAt;
    state.spawnTimer = 0;
    state.lastCatch = null;
    for (const tk of turkeys) tk.active = false;
    for (let i = 0; i < HUNT.turkey.field; i += 1) spawnTurkey();
  }

  function moveFarmer(dt, input) {
    const f = state.farmer;
    let mx = input.moveX ?? 0;
    let my = input.moveY ?? 0;
    if (mx === 0 && my === 0 && input.target) {
      const dx = input.target.x - f.x;
      const dy = input.target.y - f.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 9) {
        mx = dx / dist;
        my = dy / dist;
      }
    }
    if (mx === 0 && my === 0) return;
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;
    f.faceX = mx;
    f.faceY = my;
    const speed = HUNT.farmer.speed * (f.dashTime > 0 ? HUNT.dash.mult : 1);
    slide(f, mx * speed * dt, my * speed * dt, HUNT.farmer.radius);
  }

  function landNet() {
    const f = state.farmer;
    const net = state.net;
    const b = HUNT.bounds;
    net.x = Math.min(b.x + b.w - 20, Math.max(b.x + 20, f.x + f.faceX * HUNT.net.reach));
    net.y = Math.min(b.y + b.h - 20, Math.max(b.y + 20, f.y + f.faceY * HUNT.net.reach));
    net.phase = 'landed';
    net.showTimer = HUNT.net.showTime;
    let events = 0;
    let birds = 0;
    let base = 0;
    let goldenBird = false;
    for (const tk of turkeys) {
      if (!tk.active) continue;
      if (Math.hypot(tk.x - net.x, tk.y - net.y) > HUNT.net.radius) continue;
      tk.active = false;
      birds += 1;
      if (tk.golden) {
        goldenBird = true;
        base += HUNT.combo.base * HUNT.golden.mult;
      } else {
        base += HUNT.combo.base;
      }
    }
    if (birds === 0) return events;
    state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, HUNT.combo.max) : 1;
    state.comboTimer = HUNT.combo.window;
    const points = base * state.combo;
    state.score += points;
    state.caught += birds;
    state.lastCatch = { count: birds, points, x: net.x, y: net.y, at: state.time };
    events |= HUNT_EVENT_CATCH;
    if (goldenBird) events |= HUNT_EVENT_GOLDEN;
    if (state.caught >= HUNT.goal && state.outcome === null) {
      state.outcome = 'won';
      events |= HUNT_EVENT_WIN;
    }
    return events;
  }

  function steerTurkey(tk, dt) {
    const f = state.farmer;
    const dxF = tk.x - f.x;
    const dyF = tk.y - f.y;
    const distF = Math.hypot(dxF, dyF);
    let vx = 0;
    let vy = 0;
    let speed = 0;
    if (distF < HUNT.turkey.fleeRadius && distF > 0.001) {
      // Too close to the man with the net: run, in whatever direction is away.
      vx = dxF / distF;
      vy = dyF / distF;
      speed = HUNT.turkey.fleeSpeed;
    } else if (state.bait.active) {
      const dxB = state.bait.x - tk.x;
      const dyB = state.bait.y - tk.y;
      const distB = Math.hypot(dxB, dyB);
      if (distB < HUNT.bait.lureRadius && distB > 30) {
        vx = dxB / distB;
        vy = dyB / distB;
        speed = HUNT.turkey.baitSpeed;
      } else if (distB <= 30) {
        speed = 0; // at the pile, pecking: going nowhere until it is gone
      }
    }
    if (speed === 0 && !(state.bait.active && Math.hypot(state.bait.x - tk.x, state.bait.y - tk.y) <= 30)) {
      tk.turnTimer -= dt;
      if (tk.turnTimer <= 0) {
        tk.heading = randRange(random, 0, Math.PI * 2);
        tk.turnTimer = randRange(random, 1.1, 2.6);
      }
      vx = Math.cos(tk.heading);
      vy = Math.sin(tk.heading);
      speed = HUNT.turkey.wanderSpeed;
    }
    if (speed > 0) tk.heading = Math.atan2(vy, vx);
    slide(tk, vx * speed * dt, vy * speed * dt, HUNT.turkey.radius);
    tk.walkPhase += dt * (speed > 100 ? 13 : 8);
  }

  function step(dt, controls) {
    if (state.outcome !== null) {
      // Decided: only the clock moves, so the farm settles under the results.
      state.time += dt;
      return 0;
    }
    let events = 0;
    const input = controls ?? {};
    const f = state.farmer;
    const net = state.net;
    state.time += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);

    // Timers first, so a press this step acts on this step's numbers.
    f.dashTime = Math.max(0, f.dashTime - dt);
    f.dashCooldown = Math.max(0, f.dashCooldown - dt);
    net.cooldown = Math.max(0, net.cooldown - dt);
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) state.combo = 0;
    }
    if (state.bait.active) {
      state.bait.timer -= dt;
      if (state.bait.timer <= 0) state.bait.active = false;
    }
    if (state.baitCharges < HUNT.bait.charges) {
      state.baitRefillTimer -= dt;
      if (state.baitRefillTimer <= 0) {
        state.baitCharges += 1;
        state.baitRefillTimer = HUNT.bait.refill;
      }
    }

    // The golden visitor: now and then, one turkey turns gold for a few seconds.
    state.goldenTimer -= dt;
    if (state.goldenTimer <= 0) {
      state.goldenTimer = HUNT.golden.every;
      const plain = turkeys.filter((tk) => tk.active && !tk.golden);
      if (plain.length > 0) {
        const pick = plain[Math.floor(random() * plain.length)];
        pick.golden = true;
        pick.goldenLeft = HUNT.golden.duration;
      }
    }
    for (const tk of turkeys) {
      if (!tk.active || !tk.golden) continue;
      tk.goldenLeft -= dt;
      if (tk.goldenLeft <= 0) tk.golden = false;
    }

    // Presses: dash, bait, and the net's windup.
    if (input.dash && f.dashCooldown <= 0 && f.dashTime <= 0) {
      f.dashTime = HUNT.dash.time;
      f.dashCooldown = HUNT.dash.cooldown;
      events |= HUNT_EVENT_DASH;
    }
    if (input.dropBait && state.baitCharges > 0 && !state.bait.active) {
      state.bait.active = true;
      state.bait.x = f.x;
      state.bait.y = f.y;
      state.bait.timer = HUNT.bait.time;
      state.baitCharges -= 1;
      if (state.baitRefillTimer > HUNT.bait.refill) state.baitRefillTimer = HUNT.bait.refill;
      events |= HUNT_EVENT_BAIT;
    }
    if (input.castNet && net.phase === 'ready' && net.cooldown <= 0) {
      net.phase = 'windup';
      net.timer = HUNT.net.windup;
      net.cooldown = HUNT.net.windup + HUNT.net.cooldown;
      events |= HUNT_EVENT_NET;
    }

    moveFarmer(dt, input);

    if (net.phase === 'windup') {
      net.timer -= dt;
      if (net.timer <= 0) events |= landNet();
    } else if (net.phase === 'landed') {
      net.showTimer -= dt;
      if (net.showTimer <= 0) net.phase = 'ready';
    }

    for (const tk of turkeys) if (tk.active) steerTurkey(tk, dt);

    // The farm stays stocked: a caught turkey is replaced from the fence line.
    const active = turkeys.reduce((n, tk) => n + (tk.active ? 1 : 0), 0);
    if (active < HUNT.turkey.field) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnTurkey();
        state.spawnTimer = 0.8;
      }
    }

    if (state.timeLeft <= 0 && state.outcome === null) {
      state.outcome = 'lost';
      events |= HUNT_EVENT_LOSE;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
