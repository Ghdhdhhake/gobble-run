// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of fixed steps, so the frame is what a real game
// looks like and the same seed always gives the same frame.
//
// The play scene is steered by a simple autopilot: it watches the nearest trial ahead,
// jumps the ground ones when they reach its jump window, and ducks while a cleaver passes
// overhead. The end scene is steered by nobody at all — a turkey that never jumps and never
// ducks meets an oven the way you would expect, and the farmer does the rest.
import { STEP, TURKEY } from './config.js';
import { KIND_CLEAVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 14;
const END_LIMIT_SECONDS = 240;

const IDLE = { jump: false, duck: false };

/** One step of autopilot: read the world, decide jump and duck for this step only. */
function pilot(state) {
  const t = state.turkey;
  const front = state.scrollPx + TURKEY.x + TURKEY.width;
  const back = state.scrollPx + TURKEY.x;
  let jump = false;
  let duck = false;
  for (const ob of state.obstacles) {
    if (!ob.active) continue;
    if (ob.x + ob.w < back - 30) continue;
    const dist = ob.x - front;
    if (ob.kind === KIND_CLEAVER) {
      // Start ducking as the blade arrives; stay down until its frame has passed.
      if (dist < 200 && ob.x + ob.w > back - 30) duck = true;
    } else if (dist >= -6 && dist < state.speedNow * 0.335 && t.grounded) {
      jump = true;
    }
  }
  return { jump, duck };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    const steps = Math.round(PLAY_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      world.step(STEP, pilot(world.state), false);
      if (world.state.outcome !== null) break;
    }
    const outcome = world.state.outcome;
    const screen = outcome === 'escaped' ? SCREEN_WIN : outcome === 'caught' ? SCREEN_OVER : SCREEN_PLAY;
    return { screen, best: world.state.score };
  }
  if (name === 'end') {
    const steps = Math.round(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      world.step(STEP, IDLE, false);
      if (world.state.outcome !== null) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  const steps = Math.round(START_SECONDS / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, IDLE, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
