// The Farm Roundup renderer: the farm is painted once into an offscreen canvas — grass,
// dirt paths, the barn, the pond, the corn rows and the fences — and each frame stamps
// that picture, then the living things on top of it: bait, turkeys, the farmer, his net.
// Everything animates from the world's own clock, so a frame is a function of the state
// and nothing else. The page around the canvas (the HUD, the menus) is HTML's business.
import { FIELD, FONT, HUNT, PALETTE } from './config.js';
import { HUNT_OBSTACLES } from './hunt-world.js';
import { SPRITES } from './sprites.js';
import { hash01 } from './random.js';

const W = FIELD.width;
const H = FIELD.height;

export function createHuntRenderer(canvas) {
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

  function stamp(sprite, cx, cy, w, h, angle = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    if (angle !== 0) ctx.rotate(angle);
    ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // ---------------------------------------------------------------- the farm itself

  function paintBarn(g, ob) {
    // Walls, a dark shingled roof across the top, and the white-crossed door.
    g.fillStyle = PALETTE.barnDark;
    g.fillRect(ob.x - 8, ob.y - 14, ob.w + 16, 44);
    g.fillStyle = PALETTE.barn;
    g.fillRect(ob.x, ob.y + 22, ob.w, ob.h - 22);
    g.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let x = ob.x + 14; x < ob.x + ob.w - 8; x += 28) g.fillRect(x, ob.y + 22, 3, ob.h - 22);
    g.fillStyle = PALETTE.barnTrim;
    g.fillRect(ob.x + ob.w / 2 - 27, ob.y + ob.h - 62, 54, 62);
    g.strokeStyle = PALETTE.barnDark;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(ob.x + ob.w / 2 - 27, ob.y + ob.h - 62);
    g.lineTo(ob.x + ob.w / 2 + 27, ob.y + ob.h);
    g.moveTo(ob.x + ob.w / 2 + 27, ob.y + ob.h - 62);
    g.lineTo(ob.x + ob.w / 2 - 27, ob.y + ob.h);
    g.stroke();
    g.fillStyle = '#5d7a94';
    g.fillRect(ob.x + 26, ob.y + 44, 30, 26);
    g.fillStyle = PALETTE.barnTrim;
    g.fillRect(ob.x + 39, ob.y + 44, 4, 26);
    // The farm's name over the door, in case anyone forgets whose turkeys these are.
    g.font = `700 17px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = PALETTE.barnTrim;
    g.fillText('GOBBLE FARM', ob.x + ob.w / 2, ob.y + 46);
  }

  function paintPond(g, ob) {
    g.fillStyle = '#d9c08a';
    g.fillRect(ob.x - 7, ob.y - 7, ob.w + 14, ob.h + 14);
    g.fillStyle = '#5b8fd6';
    g.fillRect(ob.x, ob.y, ob.w, ob.h);
    g.fillStyle = '#79a9e2';
    g.fillRect(ob.x + 8, ob.y + 8, ob.w - 16, ob.h - 16);
    g.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let i = 0; i < 9; i += 1) {
      const sx = ob.x + 16 + hash01(i * 7 + 1) * (ob.w - 40);
      const sy = ob.y + 14 + hash01(i * 11 + 2) * (ob.h - 28);
      g.fillRect(sx, sy, 14, 3);
    }
    g.fillStyle = PALETTE.grassDark;
    g.fillRect(ob.x + 18, ob.y + ob.h - 20, 26, 8);
    g.fillRect(ob.x + ob.w - 52, ob.y + 12, 30, 8);
  }

  function paintCornRows(g, ob) {
    g.fillStyle = PALETTE.dirtDark;
    g.fillRect(ob.x, ob.y, ob.w, ob.h);
    g.fillStyle = PALETTE.dirt;
    g.fillRect(ob.x + 5, ob.y + 5, ob.w - 10, ob.h - 10);
    const cols = Math.floor(ob.w / 34);
    const rows = Math.floor(ob.h / 32);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const px = ob.x + 20 + c * 34 + (r % 2) * 8;
        const py = ob.y + 18 + r * 32;
        g.drawImage(SPRITES.cornPlant, px - 14, py - 14, 28, 28);
      }
    }
  }

  function paintScenery() {
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const g = off.getContext('2d');
    g.imageSmoothingEnabled = false;

    // Grass, mowed in stripes, with the odd bare patch hashed by tile.
    g.fillStyle = PALETTE.grass;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0, 0, 0, 0.05)';
    for (let x = 0; x < W; x += 128) g.fillRect(x, 0, 64, H);
    for (let ty = 0; ty < H / 46; ty += 1) {
      for (let tx = 0; tx < W / 46; tx += 1) {
        if (hash01(tx * 31 + ty * 57) < 0.16) {
          g.fillStyle = 'rgba(154, 107, 64, 0.25)';
          g.fillRect(tx * 46 + 8, ty * 46 + 10, 22, 12);
          g.fillStyle = 'rgba(0, 0, 0, 0.05)';
        }
      }
    }

    // The dirt cross: a horizontal lane and a vertical one, meeting at the farmyard.
    g.fillStyle = PALETTE.dirt;
    g.fillRect(0, 376, W, 76);
    g.fillRect(592, 0, 96, H);
    g.fillStyle = PALETTE.dirtDark;
    for (let i = 0; i < 260; i += 1) {
      const onLane = hash01(i * 3 + 1) < 0.5;
      const sx = hash01(i * 7 + 2) * W;
      const sy = onLane ? 384 + hash01(i * 11 + 3) * 60 : hash01(i * 13 + 4) * H;
      if (!onLane && !(sx > 600 && sx < 680)) continue;
      g.fillRect(sx, sy, 7, 3);
    }

    for (const ob of HUNT_OBSTACLES) {
      if (ob.kind === 'barn') paintBarn(g, ob);
      else if (ob.kind === 'pond') paintPond(g, ob);
      else if (ob.kind === 'corn') paintCornRows(g, ob);
      else if (ob.kind === 'hay') g.drawImage(SPRITES.hay, ob.x - 4, ob.y - 6, ob.w + 8, ob.h + 12);
    }

    // Pumpkins resting along the fence, hashed so the farm never changes its mind.
    for (let i = 0; i < 14; i += 1) {
      const along = hash01(i * 17 + 5);
      const top = hash01(i * 19 + 6) < 0.5;
      const px = 90 + along * (W - 200);
      const py = top ? HUNT.bounds.y + 16 : HUNT.bounds.y + HUNT.bounds.h - 34;
      g.drawImage(SPRITES.pumpkin, px, py, 30, 24);
    }

    // The fence itself: two rails and a post every stretch, all the way round.
    const b = HUNT.bounds;
    g.fillStyle = PALETTE.fence;
    g.fillRect(b.x - 6, b.y - 6, b.w + 12, 6);
    g.fillRect(b.x - 6, b.y + b.h, b.w + 12, 6);
    g.fillRect(b.x - 6, b.y - 6, 6, b.h + 12);
    g.fillRect(b.x + b.w, b.y - 6, 6, b.h + 12);
    g.fillStyle = PALETTE.fenceDark;
    for (let x = b.x; x <= b.x + b.w; x += 46) {
      g.fillRect(x - 4, b.y - 11, 8, 16);
      g.fillRect(x - 4, b.y + b.h - 5, 8, 16);
    }
    for (let y = b.y; y <= b.y + b.h; y += 46) {
      g.fillRect(b.x - 11, y - 4, 16, 8);
      g.fillRect(b.x + b.w - 5, y - 4, 16, 8);
    }
    return off;
  }

  const scenery = paintScenery();
  const TREES = [
    { x: 88, y: 128 },
    { x: 1204, y: 118 },
    { x: 1208, y: 648 },
    { x: 566, y: 92 },
  ];

  // ---------------------------------------------------------------- the living things

  function drawBait(state) {
    const bait = state.bait;
    if (!bait.active) return;
    const fade = Math.min(1, bait.timer / 1.2);
    ctx.globalAlpha = fade;
    const pulse = 14 + Math.sin(state.time * 5) * 3;
    ctx.strokeStyle = 'rgba(246, 201, 69, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bait.x, bait.y, pulse + 12, 0, Math.PI * 2);
    ctx.stroke();
    stamp(SPRITES.corn, bait.x - 9, bait.y + 3, 22, 30, -0.3);
    stamp(SPRITES.corn, bait.x + 10, bait.y + 5, 22, 30, 0.35);
    stamp(SPRITES.corn, bait.x, bait.y - 8, 22, 30, 0);
    ctx.globalAlpha = 1;
  }

  function drawTurkey(state, tk) {
    ctx.fillStyle = 'rgba(30, 40, 16, 0.25)';
    ctx.beginPath();
    ctx.ellipse(tk.x, tk.y + 13, 17, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = Math.sin(tk.walkPhase) * 1.6;
    stamp(tk.golden ? SPRITES.turkeyTopGold : SPRITES.turkeyTop, tk.x, tk.y + bob, 46, 40, tk.heading + Math.PI / 2);
    if (tk.golden) {
      // Sparkles, so nobody can say they did not see it.
      ctx.fillStyle = '#fff3c4';
      const tw = Math.sin(state.time * 7 + tk.x) * 3;
      ctx.fillRect(tk.x - 22, tk.y - 20 + tw, 4, 4);
      ctx.fillRect(tk.x + 18, tk.y - 8 - tw, 4, 4);
      ctx.fillRect(tk.x + 4, tk.y - 27, 3, 3);
    }
  }

  function drawFarmer(state) {
    const f = state.farmer;
    ctx.fillStyle = 'rgba(30, 40, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 15, 19, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const angle = Math.atan2(f.faceY, f.faceX) + Math.PI / 2;
    if (f.dashTime > 0) {
      ctx.globalAlpha = 0.3;
      stamp(SPRITES.farmerTop, f.x - f.faceX * 22, f.y - f.faceY * 22, 52, 44, angle);
      ctx.globalAlpha = 0.55;
      stamp(SPRITES.farmerTop, f.x - f.faceX * 11, f.y - f.faceY * 11, 52, 44, angle);
      ctx.globalAlpha = 1;
    }
    stamp(SPRITES.farmerTop, f.x, f.y, 52, 44, angle);

    const net = state.net;
    if (net.phase === 'windup') {
      // The throw is telegraphed: a ring where the net will fall, filling as he winds up.
      const tx = f.x + f.faceX * HUNT.net.reach;
      const ty = f.y + f.faceY * HUNT.net.reach;
      const grown = 1 - Math.max(0, net.timer) / HUNT.net.windup;
      ctx.strokeStyle = 'rgba(253, 246, 227, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      ctx.arc(tx, ty, HUNT.net.radius * (0.4 + 0.6 * grown), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (net.phase === 'landed') {
      // The net itself, flat on the grass for a breath: a pale disc with a rope edge.
      ctx.globalAlpha = Math.min(1, net.showTimer / (HUNT.net.showTime * 0.5));
      ctx.fillStyle = 'rgba(240, 238, 228, 0.4)';
      ctx.beginPath();
      ctx.arc(net.x, net.y, HUNT.net.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 96, 60, 0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120, 96, 60, 0.45)';
      ctx.lineWidth = 1.6;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(net.x + i * 20, net.y - HUNT.net.radius + 6);
        ctx.lineTo(net.x + i * 20, net.y + HUNT.net.radius - 6);
        ctx.moveTo(net.x - HUNT.net.radius + 6, net.y + i * 20);
        ctx.lineTo(net.x + HUNT.net.radius - 6, net.y + i * 20);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawCatchPopup(state) {
    const last = state.lastCatch;
    if (last === null) return;
    const age = state.time - last.at;
    if (age < 0 || age > 0.95) return;
    ctx.globalAlpha = 1 - age / 0.95;
    ctx.font = `800 27px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.panelEdge;
    const label = last.count > 1 ? `+${last.points}  ×${last.count} BIRDS` : `+${last.points}`;
    ctx.fillText(label, last.x, last.y - 44 - age * 30);
    ctx.globalAlpha = 1;
  }

  function draw(state) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2c2416';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    ctx.imageSmoothingEnabled = false;

    ctx.drawImage(scenery, 0, 0);
    drawBait(state);
    for (const tk of state.turkeys) if (tk.active) drawTurkey(state, tk);
    drawFarmer(state);
    for (const tree of TREES) stamp(SPRITES.treeTop, tree.x, tree.y, 92, 84, 0);
    drawCatchPopup(state);

    // Sunset: the light warms and the edges darken as the minute runs out.
    const gone = 1 - state.timeLeft / HUNT.duration;
    if (gone > 0) {
      ctx.fillStyle = `rgba(224, 110, 30, ${0.14 * gone})`;
      ctx.fillRect(0, 0, W, H);
      const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
      grad.addColorStop(0, 'rgba(40, 16, 0, 0)');
      grad.addColorStop(1, `rgba(40, 16, 0, ${0.3 * gone})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
    if (state.timeLeft <= 10 && state.outcome === null && Math.floor(state.time * 2.4) % 2 === 0) {
      ctx.strokeStyle = 'rgba(216, 64, 46, 0.35)';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
    }
  }

  return { draw };
}
