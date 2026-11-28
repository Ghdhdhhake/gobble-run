// The escape renderer, in chunky pixel art: the farmyard is built from hard-edged blocks
// and hand-authored sprites (sprites.js) stamped with smoothing off, so the whole scene
// reads like it was drawn on a grid. Like before, everything is a function of the world's
// state — no clock, no randomness of its own (decor comes from a hash of the ground
// segment) — so a staged screenshot scene paints the same frame every time. The turkey
// runs in place while the yard scrolls past in parallax: sky, hills and barn drift slowly,
// the fence and ground move at full speed, and the farmer walks in from the left.
import { ESCAPE_METERS, FIELD, FONT, HEARTS, PALETTE, TURKEY } from './config.js';
import { KIND_BLOCK, KIND_CLEAVER, KIND_OVEN } from './world.js';
import { SPRITES } from './sprites.js';
import { hash01 } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_WIN = 3;
export const SCREEN_OVER = 4;

const W = FIELD.width;
const H = FIELD.height;
const GY = FIELD.groundY;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1;
  let scale = 1;
  let ox = 0;
  let oy = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || window.innerWidth;
    const ch = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    scale = Math.min(cw / W, ch / H);
    ox = (cw - W * scale) / 2;
    oy = (ch - H * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function rect(x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function text(str, x, y, size, fill, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fill;
    ctx.fillText(str, x, y);
  }

  /** A blocky disc: rows of squares, the pixel-art answer to an ellipse. */
  function disc(cx, cy, r, fill) {
    ctx.fillStyle = fill;
    const step = Math.max(4, Math.round(r / 4));
    for (let y = -r; y < r; y += step) {
      const half = Math.sqrt(Math.max(0, r * r - y * y));
      ctx.fillRect(cx - half, cy + y, half * 2, step);
    }
  }

  // ---------------------------------------------------------------- the farmyard

  function sky(state) {
    // The gradient, quantised into hard bands.
    const bands = [PALETTE.skyTop, PALETTE.skyTop, PALETTE.skyMid, PALETTE.skyMid, PALETTE.skyLow, PALETTE.skyLow];
    const bandH = GY / bands.length;
    bands.forEach((fill, i) => rect(0, i * bandH, W, bandH + 1, fill));
    // The sun: three nested squares, high and unbothered.
    rect(1092 - 62, 108 - 62, 124, 124, 'rgba(255, 217, 77, 0.22)');
    rect(1092 - 44, 108 - 44, 88, 88, PALETTE.sun);
    rect(1092 - 30, 108 - 30, 60, 60, '#ffe37a');
    // Clouds: clusters of white blocks drifting at an eighth of the run's speed.
    const off = state.scrollPx * 0.12;
    const first = Math.floor(off / 430);
    for (let i = first - 1; i < first + 5; i += 1) {
      const cx = i * 430 - off + hash01(i * 7 + 1) * 130;
      const cy = 52 + hash01(i * 13 + 2) * 96;
      const s = 0.72 + hash01(i * 17 + 3) * 0.66;
      ctx.globalAlpha = 0.9;
      rect(cx - 52 * s, cy - 12 * s, 104 * s, 24 * s, PALETTE.cloud);
      rect(cx - 30 * s, cy - 22 * s, 52 * s, 12 * s, PALETTE.cloud);
      rect(cx + 8 * s, cy + 10 * s, 40 * s, 10 * s, PALETTE.cloud);
      ctx.globalAlpha = 1;
    }
  }

  function hills(state, factor, base, amp, fill) {
    const off = state.scrollPx * factor;
    ctx.beginPath();
    ctx.moveTo(-8, GY);
    for (let x = -8; x <= W + 32; x += 32) {
      const y = GY - base - Math.sin((x + off) * 0.0042) * amp - Math.sin((x + off) * 0.0013) * amp * 0.7;
      ctx.lineTo(x, Math.round(y / 8) * 8);
    }
    ctx.lineTo(W + 8, GY);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function barnLayer(state) {
    const off = state.scrollPx * 0.6;
    const period = 2500;
    const first = Math.floor(off / period);
    for (let i = first - 1; i < first + 2; i += 1) {
      const bx = i * period - off + 1620;
      if (bx < -520 || bx > W + 120) continue;
      // Silo behind the barn: a grey tower with a domed cap of squares.
      rect(bx + 316, GY - 268, 62, 268, PALETTE.silo);
      rect(bx + 322, GY - 282, 50, 16, PALETTE.silo);
      rect(bx + 332, GY - 292, 30, 12, PALETTE.silo);
      rect(bx + 316, GY - 268, 10, 268, 'rgba(0, 0, 0, 0.10)');
      // The barn itself: red walls, a dark stepped roof, a white-crossed door.
      rect(bx, GY - 178, 300, 178, PALETTE.barn);
      rect(bx + 12, GY - 178, 10, 178, 'rgba(0, 0, 0, 0.10)');
      rect(bx + 278, GY - 178, 10, 178, 'rgba(0, 0, 0, 0.10)');
      ctx.fillStyle = PALETTE.barnDark;
      ctx.beginPath();
      ctx.moveTo(bx - 18, GY - 178);
      ctx.lineTo(bx + 150, GY - 262);
      ctx.lineTo(bx + 318, GY - 178);
      ctx.closePath();
      ctx.fill();
      rect(bx + 118, GY - 96, 64, 96, PALETTE.barnTrim);
      ctx.strokeStyle = PALETTE.barnDark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(bx + 118, GY - 96);
      ctx.lineTo(bx + 182, GY);
      ctx.moveTo(bx + 182, GY - 96);
      ctx.lineTo(bx + 118, GY);
      ctx.stroke();
      rect(bx + 128, GY - 158, 44, 40, PALETTE.barnTrim);
      rect(bx + 136, GY - 150, 28, 24, '#5d7a94');
      // A windmill in front, its blades turning with the run's own clock.
      const hubX = bx - 128;
      const hubY = GY - 288;
      ctx.strokeStyle = PALETTE.fenceDark;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(hubX - 26, GY);
      ctx.lineTo(hubX, hubY);
      ctx.lineTo(hubX + 26, GY);
      ctx.stroke();
      ctx.save();
      ctx.translate(hubX, hubY);
      ctx.rotate(state.time * 0.9);
      ctx.fillStyle = PALETTE.steel;
      for (let b = 0; b < 4; b += 1) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-6, -58, 12, 46);
      }
      ctx.restore();
      disc(hubX, hubY, 9, PALETTE.steelDark);
    }
  }

  function ground(state) {
    rect(0, GY, W, H - GY, PALETTE.dirt);
    rect(0, GY, W, 16, PALETTE.grass);
    rect(0, GY + 16, W, 5, PALETTE.grassDark);
    // Dirt speckles and grass tufts, hashed by ground segment so they scroll truly.
    const seg = 53;
    const first = Math.floor(state.scrollPx / seg);
    for (let i = first; i < first + Math.ceil(W / seg) + 1; i += 1) {
      const sx = i * seg - state.scrollPx + hash01(i * 3 + 1) * 30;
      rect(sx, GY + 34 + hash01(i * 5 + 2) * 44, 11, 5, PALETTE.dirtDark);
      if (hash01(i * 7 + 3) < 0.55) {
        const tx = i * seg - state.scrollPx + 12;
        rect(tx, GY - 8, 4, 10, PALETTE.grassDark);
        rect(tx + 7, GY - 10, 4, 12, PALETTE.grassDark);
      }
    }
  }

  function fence(state) {
    rect(0, GY - 66, W, 8, PALETTE.fence);
    rect(0, GY - 36, W, 8, PALETTE.fence);
    const step = 90;
    const first = Math.floor(state.scrollPx / step);
    for (let i = first; i < first + Math.ceil(W / step) + 1; i += 1) {
      const sx = i * step - state.scrollPx;
      rect(sx, GY - 80, 12, 80, PALETTE.fence);
      rect(sx + 9, GY - 80, 3, 80, PALETTE.fenceDark);
    }
  }

  function signs(state) {
    const period = 1000; // one sign every 100 metres
    const first = Math.floor(state.scrollPx / period);
    for (let i = first; i < first + 3; i += 1) {
      if (i <= 0 || i * 100 > ESCAPE_METERS) continue;
      const sx = i * period - state.scrollPx;
      if (sx < -90 || sx > W + 90) continue;
      rect(sx - 4, GY - 66, 9, 66, PALETTE.fenceDark);
      rect(sx - 42, GY - 110, 84, 48, PALETTE.wood);
      rect(sx - 42, GY - 110, 84, 6, PALETTE.woodDark);
      rect(sx - 42, GY - 68, 84, 6, PALETTE.woodDark);
      text(`${i * 100} m`, sx, GY - 88, 21, PALETTE.text);
    }
  }

  function decor(state) {
    const seg = 260;
    const first = Math.floor(state.scrollPx / seg);
    for (let i = first; i < first + Math.ceil(W / seg) + 1; i += 1) {
      const kind = hash01(i * 11 + 1);
      const sx = i * seg - state.scrollPx + 30 + hash01(i * 3 + 5) * 120;
      if (kind < 0.38) {
        // A pumpkin patch: two or three pumpkins resting by the fence.
        const n = 2 + Math.floor(hash01(i * 19 + 4) * 2);
        for (let p = 0; p < n; p += 1) {
          ctx.drawImage(SPRITES.pumpkin, sx + p * 38 - 4, GY - 14 - (p % 2) * 5, 40, 32);
        }
      } else if (kind < 0.62) {
        // A hay bale, banded and round.
        ctx.drawImage(SPRITES.hay, sx - 4, GY - 30, 56, 42);
      }
    }
  }

  // ---------------------------------------------------------------- things in the way

  function drawCorn(state, corn) {
    const x = corn.x - state.scrollPx;
    const y = GY - corn.y + Math.sin(state.time * 3 + corn.phase) * 4;
    ctx.globalAlpha = 0.25;
    disc(x, y, 24, PALETTE.corn);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.drawImage(SPRITES.corn, -13, -24, 26, 48);
    ctx.restore();
  }

  function drawOven(state, ob) {
    const x = ob.x - state.scrollPx;
    // Chimney smoke: grey squares rising and thinning on the run's clock.
    for (let k = 0; k < 3; k += 1) {
      const rise = (state.time * 24 + k * 27 + ob.x * 0.7) % 82;
      ctx.globalAlpha = 0.32 * (1 - rise / 82);
      const s = 9 + rise * 0.14;
      rect(x + 50 + Math.sin(state.time * 2 + k * 2 + ob.x) * 4 - s / 2, GY - 128 - rise - s / 2, s, s, '#e8e4da');
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(SPRITES.oven, x, GY - 94, 64, 94);
    // The fire inside, flickering between two frames.
    const flame = Math.floor(state.time * 9 + ob.x) % 2 === 0 ? SPRITES.flameA : SPRITES.flameB;
    ctx.drawImage(flame, x + 20, GY - 62, 24, 18);
    text('HOT', x + 32, GY - 18, 12, PALETTE.steel);
  }

  function drawBlock(state, ob) {
    const x = ob.x - state.scrollPx;
    // Knives standing in the block, handles up, blades catching the light.
    for (let k = 0; k < 3; k += 1) {
      ctx.save();
      ctx.translate(x + 13 + k * 17, GY - 50);
      ctx.rotate((k - 1) * 0.13);
      ctx.drawImage(SPRITES.knife, -6, -38, 12, 38);
      ctx.restore();
    }
    ctx.drawImage(SPRITES.block, x, GY - 52, 58, 52);
  }

  function drawCleaver(state, ob) {
    const x = ob.x - state.scrollPx;
    // A gallows frame the blade hangs from, swaying a little as the world goes by.
    rect(x + ob.w + 8, GY - 216, 11, 216, PALETTE.woodDark);
    rect(x - 22, GY - 222, ob.w + 40, 11, PALETTE.woodDark);
    const pivotX = x + 16;
    const pivotY = GY - 212;
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(Math.sin(state.time * 2.2 + ob.x * 0.013) * 0.07);
    rect(-2, 0, 4, 66, PALETTE.woodDark);
    ctx.drawImage(SPRITES.cleaver, -8, 58, 56, 84);
    ctx.restore();
  }

  // ---------------------------------------------------------------- the runners

  function drawFarmer(state) {
    const cx = state.farmer.x;
    if (cx < -130) return;
    const frame = Math.floor(state.farmer.runPhase / Math.PI) % 2 === 0 ? SPRITES.farmerRunA : SPRITES.farmerRunB;
    ctx.drawImage(frame, cx - 50, GY - 124, 100, 124);
  }

  function drawTurkey(state) {
    const t = state.turkey;
    const ducking = t.ducking && t.grounded;
    const base = GY - t.y;
    const bx = TURKEY.x;
    // A turkey that was just hit blinks out of harm's way.
    if (t.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    if (!t.grounded) {
      ctx.drawImage(SPRITES.turkeyAir, bx - 12, base - 66, 100, 56);
    } else if (ducking) {
      ctx.drawImage(SPRITES.turkeyDuck, bx - 10, base - 52, 104, 52);
    } else {
      const frame = Math.floor(t.runPhase / Math.PI) % 2 === 0 ? SPRITES.turkeyRunA : SPRITES.turkeyRunB;
      ctx.drawImage(frame, bx - 10, base - 82, 92, 82);
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- the HUD

  function chip(x, y, w, h) {
    rect(x, y, w, h, 'rgba(24, 17, 10, 0.68)');
    ctx.strokeStyle = 'rgba(240, 195, 92, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  }

  function hud(state, best, muted) {
    // Score, top left, with the best tucked under it.
    chip(18, 16, 252, 74);
    text('SCORE', 36, 40, 15, PALETTE.muted, 'left', 800);
    text(String(state.score), 36, 68, 30, PALETTE.text, 'left', 800);
    text(`BEST ${Math.max(best, state.score)}`, 254, 40, 15, PALETTE.muted, 'right', 800);
    text(`CORN ×${state.cornCount}`, 254, 68, 20, PALETTE.corn, 'right', 800);

    // Distance, top centre, with the road to freedom under it.
    chip(W / 2 - 190, 16, 380, 74);
    text(`${Math.floor(state.distanceM)} m`, W / 2, 44, 30, PALETTE.text, 'center', 800);
    text(`of ${ESCAPE_METERS} m`, W / 2, 74, 14, PALETTE.muted, 'center', 700);
    rect(W / 2 - 150, 82, 300, 7, 'rgba(253,246,227,0.22)');
    rect(W / 2 - 150, 82, 300 * Math.min(1, state.distanceM / ESCAPE_METERS), 7, PALETTE.grass);

    // Hearts, top right.
    chip(W - 178, 16, 160, 74);
    for (let i = 0; i < HEARTS; i += 1) {
      const sprite = i < state.hearts ? SPRITES.heart : SPRITES.heartEmpty;
      ctx.drawImage(sprite, W - 66 - i * 44, 42, 28, 24);
    }

    // The catch meter, bottom left: how close dinner is to being dinner.
    chip(18, H - 64, 356, 48);
    text('FARMER', 34, H - 40, 15, PALETTE.muted, 'left', 800);
    rect(128, H - 48, 228, 16, PALETTE.meterBack);
    if (state.meter > 0.005) {
      const grad = ctx.createLinearGradient(128, 0, 356, 0);
      grad.addColorStop(0, '#e8c85a');
      grad.addColorStop(0.7, '#e07b24');
      grad.addColorStop(1, '#d8402e');
      ctx.fillStyle = grad;
      ctx.fillRect(128, H - 48, 228 * state.meter, 16);
    }
    if (state.meter > 0.72 && Math.floor(state.time * 5) % 2 === 0) {
      text('HE IS RIGHT BEHIND YOU', 374, H - 40, 16, '#ff7a5c', 'left', 800);
    }

    text(
      muted ? 'SOUND OFF (M)' : 'SPACE jump · S duck · P pause · M sound',
      W - 20,
      H - 26,
      15,
      'rgba(253, 246, 227, 0.75)',
      'right',
      600,
    );
  }

  // ---------------------------------------------------------------- the screens

  function dim(alpha) {
    ctx.fillStyle = `rgba(22, 13, 6, ${alpha})`;
    ctx.fillRect(0, 0, W, H);
  }

  function panel(w, h) {
    const x = W / 2 - w / 2;
    const y = H / 2 - h / 2;
    rect(x, y, w, h, 'rgba(30, 21, 12, 0.93)');
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(240, 195, 92, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  }

  function prompt(state, str, y) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 4);
    text(str, W / 2, y, 24, PALETTE.panelEdge, 'center', 800);
    ctx.globalAlpha = 1;
  }

  function titleScreen(state, best) {
    dim(0.34);
    ctx.save();
    ctx.shadowColor = 'rgba(20, 10, 0, 0.55)';
    ctx.shadowOffsetY = 6;
    text('GOBBLE RUN', W / 2, 158, 96, PALETTE.text, 'center', 800);
    ctx.restore();
    ctx.drawImage(SPRITES.turkeyRunA, 1004, 84, 148, 132);
    text('Thanksgiving is coming. The farmer is coming. RUN.', W / 2, 232, 27, PALETTE.panelEdge, 'center', 700);
    text('Dinner the turkey has other plans: 1200 metres of farmyard', W / 2, 292, 22, PALETTE.text, 'center', 600);
    text('stand between him and freedom — and the oven is already warm.', W / 2, 322, 22, PALETTE.text, 'center', 600);
    panel(560, 148);
    text('SPACE / W / ↑ / TAP — jump the ovens and knife-blocks', W / 2, H / 2 - 38, 21, PALETTE.text, 'center', 600);
    text('S / ↓ — duck under the hanging cleavers', W / 2, H / 2, 21, PALETTE.text, 'center', 600);
    text('Grab corn, keep running clean, and do not get caught.', W / 2, H / 2 + 38, 21, PALETTE.text, 'center', 600);
    prompt(state, 'PRESS SPACE OR TAP TO START', H - 148);
    if (best > 0) text(`BEST SCORE ${best}`, W / 2, H - 108, 19, PALETTE.muted, 'center', 700);
  }

  function pausedScreen() {
    dim(0.5);
    panel(430, 190);
    text('PAUSED', W / 2, H / 2 - 30, 44, PALETTE.text, 'center', 800);
    text('The farmer waits. He is good at waiting.', W / 2, H / 2 + 22, 19, PALETTE.muted, 'center', 600);
    text('Press P to keep running', W / 2, H / 2 + 58, 19, PALETTE.panelEdge, 'center', 700);
  }

  function endScreen(state, best, won) {
    dim(0.52);
    panel(620, 400);
    const cy = H / 2;
    text(won ? 'YOU ESCAPED!' : 'CAUGHT!', W / 2, cy - 148, 52, won ? '#9ed45f' : '#ff7a5c', 'center', 800);
    text(
      won
        ? 'Dinner outran the farmer and lived to gobble another day.'
        : 'The farmer finally got his Thanksgiving turkey…',
      W / 2,
      cy - 96,
      21,
      PALETTE.text,
      'center',
      600,
    );
    text(`SCORE  ${state.score}`, W / 2, cy - 34, 30, PALETTE.text, 'center', 800);
    text(
      `Distance ${Math.floor(state.distanceM)} m of ${ESCAPE_METERS} m · Corn ${state.cornCount} · Best ${Math.max(best, state.score)}`,
      W / 2,
      cy + 12,
      20,
      PALETTE.muted,
      'center',
      600,
    );
    prompt(state, 'PRESS R OR TAP TO RUN AGAIN', cy + 92);
    text('Tip: a clean run drains the catch meter. Stumbling feeds it.', W / 2, cy + 140, 17, PALETTE.muted, 'center', 600);
  }

  function draw(state, screen, best, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    ctx.imageSmoothingEnabled = false;

    sky(state);
    hills(state, 0.25, 128, 30, PALETTE.hillsFar);
    hills(state, 0.45, 74, 22, PALETTE.hillsNear);
    barnLayer(state);
    ground(state);
    fence(state);
    signs(state);
    decor(state);
    for (const corn of state.pickups) if (corn.active) drawCorn(state, corn);
    for (const ob of state.obstacles) {
      if (!ob.active) continue;
      if (ob.kind === KIND_OVEN) drawOven(state, ob);
      else if (ob.kind === KIND_BLOCK) drawBlock(state, ob);
      else drawCleaver(state, ob);
    }
    drawFarmer(state);
    drawTurkey(state);

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) hud(state, best, muted);
    if (screen === SCREEN_TITLE) titleScreen(state, best);
    else if (screen === SCREEN_PAUSED) pausedScreen();
    else if (screen === SCREEN_WIN) endScreen(state, best, true);
    else if (screen === SCREEN_OVER) endScreen(state, best, false);
  }

  return { draw };
}
