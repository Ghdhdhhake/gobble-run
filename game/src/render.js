// The renderer: everything is drawn from the world's state and nothing else — no clock, no
// randomness of its own (decor comes from a hash of the ground segment) — so a staged scene
// paints the same frame every time. The farmyard scrolls in parallax layers behind a turkey
// that runs in place: sky, hills and barn drift slowly, the fence and ground move at full
// speed, and the farmer walks in from the left as the catch meter fills.
import { CORN, ESCAPE_METERS, FIELD, FONT, HEARTS, PALETTE, TURKEY } from './config.js';
import { KIND_BLOCK, KIND_CLEAVER, KIND_OVEN } from './world.js';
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

  /** A rounded-rectangle path (the current path; fill or stroke it yourself). */
  function rr(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function text(str, x, y, size, fill, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fill;
    ctx.fillText(str, x, y);
  }

  // ---------------------------------------------------------------- the farmyard

  function sky(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.62, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);
    // The sun, high and unbothered.
    ellipse(1092, 108, 62, 62, 'rgba(255, 217, 77, 0.25)');
    ellipse(1092, 108, 44, 44, PALETTE.sun);
    // Clouds: segments of sky drifting at an eighth of the run's speed.
    const off = state.scrollPx * 0.12;
    const first = Math.floor(off / 430);
    for (let i = first - 1; i < first + 5; i += 1) {
      const cx = i * 430 - off + hash01(i * 7 + 1) * 130;
      const cy = 52 + hash01(i * 13 + 2) * 96;
      const s = 0.72 + hash01(i * 17 + 3) * 0.66;
      ctx.globalAlpha = 0.85;
      ellipse(cx, cy, 52 * s, 20 * s, PALETTE.cloud);
      ellipse(cx - 34 * s, cy + 6 * s, 34 * s, 15 * s, PALETTE.cloud);
      ellipse(cx + 36 * s, cy + 5 * s, 38 * s, 16 * s, PALETTE.cloud);
      ctx.globalAlpha = 1;
    }
  }

  function hills(state, factor, base, amp, fill) {
    const off = state.scrollPx * factor;
    ctx.beginPath();
    ctx.moveTo(-4, GY);
    for (let x = -4; x <= W + 40; x += 40) {
      const y = GY - base - Math.sin((x + off) * 0.0042) * amp - Math.sin((x + off) * 0.0013) * amp * 0.7;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 4, GY);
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
      // Silo behind the barn.
      ctx.fillStyle = PALETTE.silo;
      ctx.fillRect(bx + 316, GY - 268, 62, 268);
      ctx.beginPath();
      ctx.arc(bx + 347, GY - 268, 31, Math.PI, 0);
      ctx.fill();
      // The barn itself: red walls, a dark roof, a white-crossed door.
      ctx.fillStyle = PALETTE.barn;
      ctx.fillRect(bx, GY - 178, 300, 178);
      ctx.fillStyle = PALETTE.barnDark;
      ctx.beginPath();
      ctx.moveTo(bx - 18, GY - 178);
      ctx.lineTo(bx + 150, GY - 262);
      ctx.lineTo(bx + 318, GY - 178);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.barnTrim;
      ctx.fillRect(bx + 118, GY - 96, 64, 96);
      ctx.strokeStyle = PALETTE.barnDark;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bx + 118, GY - 96);
      ctx.lineTo(bx + 182, GY);
      ctx.moveTo(bx + 182, GY - 96);
      ctx.lineTo(bx + 118, GY);
      ctx.stroke();
      rr(bx + 128, GY - 158, 44, 40, 3);
      ctx.fillStyle = PALETTE.barnTrim;
      ctx.fill();
      // A windmill in front, its blades turning with the run's own clock.
      const hubX = bx - 128;
      const hubY = GY - 288;
      ctx.strokeStyle = PALETTE.fenceDark;
      ctx.lineWidth = 7;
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
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(10, -14);
        ctx.lineTo(4, -58);
        ctx.lineTo(-6, -58);
        ctx.lineTo(-8, -12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ellipse(hubX, hubY, 8, 8, PALETTE.steelDark);
    }
  }

  function ground(state) {
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, GY, W, 15);
    ctx.fillStyle = PALETTE.grassDark;
    ctx.fillRect(0, GY + 15, W, 4);
    // Dirt speckles and grass tufts, hashed by ground segment so they scroll truly.
    const seg = 53;
    const first = Math.floor(state.scrollPx / seg);
    for (let i = first; i < first + Math.ceil(W / seg) + 1; i += 1) {
      const sx = i * seg - state.scrollPx + hash01(i * 3 + 1) * 30;
      ellipse(sx, GY + 34 + hash01(i * 5 + 2) * 44, 5, 2.6, PALETTE.dirtDark);
      if (hash01(i * 7 + 3) < 0.55) {
        const tx = i * seg - state.scrollPx + 12;
        ctx.strokeStyle = PALETTE.grassDark;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(tx, GY + 2);
        ctx.lineTo(tx - 4, GY - 8);
        ctx.moveTo(tx + 4, GY + 2);
        ctx.lineTo(tx + 5, GY - 9);
        ctx.stroke();
      }
    }
  }

  function fence(state) {
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(0, GY - 66, W, 7);
    ctx.fillRect(0, GY - 36, W, 7);
    const step = 90;
    const first = Math.floor(state.scrollPx / step);
    for (let i = first; i < first + Math.ceil(W / step) + 1; i += 1) {
      const sx = i * step - state.scrollPx;
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(sx, GY - 80, 11, 80);
      ctx.fillStyle = PALETTE.fenceDark;
      ctx.fillRect(sx + 8, GY - 80, 3, 80);
    }
  }

  function signs(state) {
    const period = 1000; // one sign every 100 metres
    const first = Math.floor(state.scrollPx / period);
    for (let i = first; i < first + 3; i += 1) {
      if (i <= 0 || i * 100 > ESCAPE_METERS) continue;
      const sx = i * period - state.scrollPx;
      if (sx < -90 || sx > W + 90) continue;
      ctx.fillStyle = PALETTE.fenceDark;
      ctx.fillRect(sx - 4, GY - 66, 8, 66);
      rr(sx - 40, GY - 108, 80, 44, 5);
      ctx.fillStyle = PALETTE.wood;
      ctx.fill();
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 3;
      ctx.stroke();
      text(`${i * 100} m`, sx, GY - 86, 21, PALETTE.text);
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
          const px = sx + p * 36;
          const py = GY + 8 - (p % 2) * 5;
          ellipse(px, py, 21, 15, PALETTE.pumpkin);
          ctx.strokeStyle = PALETTE.pumpkinDark;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py, 10, 14, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = PALETTE.grassDark;
          ctx.fillRect(px - 2.5, py - 19, 5, 7);
        }
      } else if (kind < 0.62) {
        // A hay bale, banded and round.
        ellipse(sx + 22, GY + 4, 25, 25, PALETTE.hay);
        ctx.strokeStyle = PALETTE.cornDark;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(sx + 22, GY + 4, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx + 22, GY + 4, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // ---------------------------------------------------------------- things in the way

  function drawCorn(state, corn) {
    const x = corn.x - state.scrollPx;
    const y = GY - corn.y + Math.sin(state.time * 3 + corn.phase) * 4;
    ctx.globalAlpha = 0.28;
    ellipse(x, y, 24, 24, PALETTE.corn);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    rr(-10, -18, 20, 36, 9);
    ctx.fillStyle = PALETTE.corn;
    ctx.fill();
    ctx.fillStyle = PALETTE.cornDark;
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        ctx.beginPath();
        ctx.arc(-6 + col * 6, -12 + row * 8, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Husk leaves at the base.
    ctx.strokeStyle = PALETTE.husk;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 3, y + 14);
    ctx.quadraticCurveTo(x - 14, y + 8, x - 15, y - 4);
    ctx.moveTo(x + 3, y + 14);
    ctx.quadraticCurveTo(x + 14, y + 8, x + 15, y - 4);
    ctx.stroke();
  }

  function drawOven(state, ob) {
    const x = ob.x - state.scrollPx;
    // Chimney smoke, rising on the run's clock.
    for (let k = 0; k < 3; k += 1) {
      const rise = (state.time * 24 + k * 27 + ob.x * 0.7) % 82;
      ctx.globalAlpha = 0.35 * (1 - rise / 82);
      ellipse(x + 50 + Math.sin(state.time * 2 + k * 2 + ob.x) * 4, GY - 128 - rise, 7 + rise * 0.12, 6 + rise * 0.1, '#e8e4da');
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.ovenDark;
    ctx.fillRect(x + 6, GY - 6, 10, 6);
    ctx.fillRect(x + 48, GY - 6, 10, 6);
    ctx.fillRect(x + 44, GY - 120, 12, 30);
    rr(x, GY - 92, 64, 92, 7);
    ctx.fillStyle = PALETTE.ovenBody;
    ctx.fill();
    rr(x + 9, GY - 66, 46, 52, 5);
    ctx.fillStyle = PALETTE.ovenDark;
    ctx.fill();
    const flicker = 0.72 + 0.28 * Math.sin(state.time * 13 + ob.x * 0.31);
    ctx.globalAlpha = flicker;
    rr(x + 16, GY - 58, 32, 30, 4);
    ctx.fillStyle = PALETTE.fire;
    ctx.fill();
    ctx.globalAlpha = 1;
    ellipse(x + 32, GY - 80, 3.4, 3.4, PALETTE.steel);
    text('HOT', x + 32, GY - 20, 12, PALETTE.steel);
  }

  function drawBlock(state, ob) {
    const x = ob.x - state.scrollPx;
    // Knives standing in the block, handles up, blades catching the light.
    for (let k = 0; k < 3; k += 1) {
      const kx = x + 11 + k * 17;
      const tilt = (k - 1) * 0.13;
      ctx.save();
      ctx.translate(kx, GY - 50);
      ctx.rotate(tilt);
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath();
      ctx.moveTo(-3.4, 0);
      ctx.lineTo(3.4, 0);
      ctx.lineTo(1.2, -17);
      ctx.lineTo(-2.2, -17);
      ctx.closePath();
      ctx.fill();
      rr(-4, -36, 8, 20, 3.4);
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fill();
      ctx.restore();
    }
    rr(x, GY - 52, 58, 52, 6);
    ctx.fillStyle = PALETTE.wood;
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 7, GY - 30);
    ctx.lineTo(x + 51, GY - 34);
    ctx.moveTo(x + 7, GY - 14);
    ctx.lineTo(x + 51, GY - 10);
    ctx.stroke();
  }

  function drawCleaver(state, ob) {
    const x = ob.x - state.scrollPx;
    // A gallows frame the blade hangs from, swaying a little as the world goes by.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x + ob.w + 8, GY - 216, 10, 216);
    ctx.fillRect(x - 22, GY - 222, ob.w + 40, 10);
    const pivotX = x + 16;
    const pivotY = GY - 212;
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(Math.sin(state.time * 2.2 + ob.x * 0.013) * 0.07);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 66);
    ctx.stroke();
    // The cleaver: a broad steel blade with a dark edge and a short handle on top.
    rr(-6, 60, 12, 14, 4);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, 72);
    ctx.lineTo(38, 72);
    ctx.quadraticCurveTo(50, 72, 48, 96);
    ctx.lineTo(44, 138);
    ctx.quadraticCurveTo(43, 146, 34, 146);
    ctx.lineTo(-4, 146);
    ctx.closePath();
    ctx.fillStyle = PALETTE.steel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.steelDark;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(44, 100);
    ctx.quadraticCurveTo(46, 122, 43, 142);
    ctx.stroke();
    ellipse(4, 82, 3.4, 3.4, PALETTE.steelDark);
    ctx.restore();
  }

  // ---------------------------------------------------------------- the runners

  function drawFarmer(state) {
    const cx = state.farmer.x;
    if (cx < -130) return;
    const phase = state.farmer.runPhase;
    const swing = Math.sin(phase) * 17;
    // Legs and boots, mid-stride.
    ctx.strokeStyle = PALETTE.farmerDenim;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 2, GY - 56);
    ctx.lineTo(cx - 8 + swing, GY - 4 - Math.max(0, swing) * 0.35);
    ctx.moveTo(cx - 2, GY - 56);
    ctx.lineTo(cx - 8 - swing, GY - 4 - Math.max(0, -swing) * 0.35);
    ctx.stroke();
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(cx - 16 + swing, GY - 8 - Math.max(0, swing) * 0.35, 17, 7);
    ctx.fillRect(cx - 16 - swing, GY - 8 - Math.max(0, -swing) * 0.35, 17, 7);
    // Overalls over a red shirt.
    rr(cx - 25, GY - 106, 50, 56, 8);
    ctx.fillStyle = PALETTE.farmerDenim;
    ctx.fill();
    rr(cx - 25, GY - 122, 50, 24, 8);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ellipse(cx - 10, GY - 88, 3.4, 3.4, '#ffd94d');
    ellipse(cx + 12, GY - 88, 3.4, 3.4, '#ffd94d');
    // Arms reaching for dinner.
    const reach = Math.sin(phase * 0.5) * 5;
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(cx + 12, GY - 112);
    ctx.lineTo(cx + 42 + reach, GY - 92 + Math.sin(phase) * 5);
    ctx.moveTo(cx + 8, GY - 106);
    ctx.lineTo(cx + 38 + reach, GY - 74 - Math.sin(phase) * 5);
    ctx.stroke();
    ellipse(cx + 45 + reach, GY - 92 + Math.sin(phase) * 5, 7, 7, PALETTE.farmerSkin);
    ellipse(cx + 41 + reach, GY - 74 - Math.sin(phase) * 5, 7, 7, PALETTE.farmerSkin);
    // Head and straw hat, set on catching up.
    ellipse(cx + 4, GY - 136, 15.5, 15.5, PALETTE.farmerSkin);
    ellipse(cx + 4, GY - 147, 27, 6.5, PALETTE.farmerHat);
    ctx.beginPath();
    ctx.arc(cx + 4, GY - 148, 13, Math.PI, 0);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fill();
    ellipse(cx + 9, GY - 137, 2.2, 2.8, '#2a1c10');
    ctx.strokeStyle = '#2a1c10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 10, GY - 126, 5, Math.PI * 1.15, Math.PI * 1.7);
    ctx.stroke();
  }

  function drawTurkey(state) {
    const t = state.turkey;
    const ducking = t.ducking && t.grounded;
    const base = GY - t.y;
    const bx = TURKEY.x;
    // A turkey that was just hit blinks out of harm's way.
    if (t.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;

    // The tail fan, behind everything, spread wider in the air.
    const fanX = bx + 8;
    const fanY = base - (ducking ? 24 : 42);
    const spread = t.grounded ? 0 : Math.sin(t.wingPhase) * 5;
    for (let i = 0; i < 5; i += 1) {
      const ang = ((-102 - (i - 2) * 16 + (i - 2) * spread * 0.4) * Math.PI) / 180;
      const len = (t.grounded ? 46 : 56) - Math.abs(i - 2) * 4;
      const fx = fanX + Math.cos(ang) * len;
      const fy = fanY + Math.sin(ang) * len;
      ctx.strokeStyle = PALETTE.tail[i];
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fanX, fanY);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ellipse(fx, fy, 5.4, 5.4, PALETTE.tail[(i + 2) % PALETTE.tail.length]);
    }

    // Legs: a two-beat run on the ground, trailing in the air, tucked in a slide.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (!t.grounded) {
      ctx.moveTo(bx + 30, base - 20);
      ctx.lineTo(bx + 14, base - 5);
      ctx.moveTo(bx + 38, base - 20);
      ctx.lineTo(bx + 24, base - 1);
    } else if (ducking) {
      ctx.moveTo(bx + 34, base - 10);
      ctx.lineTo(bx + 30, base - 1);
      ctx.moveTo(bx + 48, base - 10);
      ctx.lineTo(bx + 50, base - 1);
    } else {
      for (let leg = 0; leg < 2; leg += 1) {
        const ph = t.runPhase + leg * Math.PI;
        const fx = bx + 34 + Math.cos(ph) * 15;
        const fy = base - Math.max(0, Math.sin(ph)) * 11;
        ctx.moveTo(bx + 34, base - 24);
        ctx.lineTo(fx, fy);
        ctx.lineTo(fx + 6, fy);
      }
    }
    ctx.stroke();

    // Body: low and long in a slide, round and proud at a run.
    const bodyX = ducking ? bx + 42 : bx + 34;
    const bodyY = ducking ? base - 23 : base - 42;
    const bodyRX = ducking ? 43 : 34;
    const bodyRY = ducking ? 17 : 26;
    ctx.save();
    ctx.translate(bodyX, bodyY);
    ctx.rotate(ducking ? 0.04 : -0.07);
    ellipse(0, 0, bodyRX, bodyRY, PALETTE.turkeyBody);
    ellipse(-6, 5, bodyRX * 0.66, bodyRY * 0.6, PALETTE.turkeyDark);
    ctx.restore();

    // The wing: tucked and jogging on the ground, flapping for all it is worth in the air.
    const flap = t.grounded ? Math.sin(t.runPhase) * 0.14 : Math.sin(t.wingPhase) * 0.8 - 0.25;
    ctx.save();
    ctx.translate(bodyX - 4, bodyY - 2);
    ctx.rotate(flap);
    ellipse(0, 3, 21, 12, PALETTE.wing);
    ctx.strokeStyle = PALETTE.turkeyDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(12, 9);
    ctx.moveTo(-12, 0);
    ctx.lineTo(14, 3);
    ctx.stroke();
    ctx.restore();

    // Neck and head: stretched low in a slide, up and looking ahead otherwise.
    const headX = ducking ? bx + 82 : bx + 66;
    const headY = ducking ? base - 34 : base - 74;
    ctx.strokeStyle = PALETTE.turkeyDark;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(bodyX + bodyRX * 0.62, bodyY + 2);
    ctx.quadraticCurveTo((bodyX + headX) / 2 + 6, (bodyY + headY) / 2, headX - 6, headY + 6);
    ctx.stroke();
    ellipse(headX, headY, 13.5, 13.5, PALETTE.head);
    // Snood and wattle, the full Thanksgiving regalia.
    ctx.strokeStyle = PALETTE.wattle;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(headX + 8, headY - 9);
    ctx.quadraticCurveTo(headX + 15, headY - 2, headX + 12, headY + 5);
    ctx.stroke();
    ellipse(headX + 10, headY + 11, 5.4, 8, PALETTE.wattle);
    // Beak and a wide, determined eye.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 3);
    ctx.lineTo(headX + 24, headY + 1);
    ctx.lineTo(headX + 10, headY + 5);
    ctx.closePath();
    ctx.fill();
    ellipse(headX + 4, headY - 3, 2.6, 2.6, '#241a10');
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- the HUD

  function chip(x, y, w, h) {
    rr(x, y, w, h, 12);
    ctx.fillStyle = 'rgba(24, 17, 10, 0.66)';
    ctx.fill();
  }

  function heart(x, y, s, filled) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.92);
    ctx.bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 0.62, y - s * 0.95, x, y - s * 0.28);
    ctx.bezierCurveTo(x + s * 0.62, y - s * 0.95, x + s * 1.25, y + s * 0.1, x, y + s * 0.92);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = PALETTE.heart;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(253, 246, 227, 0.5)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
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
    rr(W / 2 - 150, 82, 300, 7, 3.5);
    ctx.fillStyle = 'rgba(253,246,227,0.22)';
    ctx.fill();
    rr(W / 2 - 150, 82, 300 * Math.min(1, state.distanceM / ESCAPE_METERS), 7, 3.5);
    ctx.fillStyle = PALETTE.grass;
    ctx.fill();

    // Hearts, top right.
    chip(W - 178, 16, 160, 74);
    for (let i = 0; i < HEARTS; i += 1) heart(W - 52 - i * 44, 56, 17, i < state.hearts);

    // The catch meter, bottom left: how close dinner is to being dinner.
    chip(18, H - 64, 356, 48);
    text('FARMER', 34, H - 40, 15, PALETTE.muted, 'left', 800);
    rr(128, H - 48, 228, 16, 8);
    ctx.fillStyle = PALETTE.meterBack;
    ctx.fill();
    if (state.meter > 0.005) {
      const grad = ctx.createLinearGradient(128, 0, 356, 0);
      grad.addColorStop(0, '#e8c85a');
      grad.addColorStop(0.7, '#e07b24');
      grad.addColorStop(1, '#d8402e');
      rr(128, H - 48, 228 * state.meter, 16, 8);
      ctx.fillStyle = grad;
      ctx.fill();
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
    rr(W / 2 - w / 2, H / 2 - h / 2, w, h, 22);
    ctx.fillStyle = 'rgba(30, 21, 12, 0.93)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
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
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 6;
    text('GOBBLE RUN', W / 2, 158, 96, PALETTE.text, 'center', 800);
    ctx.restore();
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
