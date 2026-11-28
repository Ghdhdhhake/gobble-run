// Gobble Farm's handover program (Node 22, standard library only). The games themselves are
// this directory's game/ folder: plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library, no network request). This program hands
// them in: it copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// Two games share one farm, picked by game/src/boot.js. The default is Farm Roundup: a
// top-down roundup on a 60-second sunset — walk the farm, cast a net that catches every
// turkey inside it at once, drop corn bait to lure the flock, dash to close the distance,
// and bring 12 turkeys home before dark; chained catches build a combo, and a rare golden
// turkey pays triple. At ?mode=escape the original Gobble Run remains: a 2D canvas
// side-scrolling runner where Dinner the turkey auto-runs right across a farmyard —
// parallax sky, barn, fences and pumpkins — jumping ovens and knife-blocks, ducking under
// hanging cleavers and scooping up corn, while the farmer closes in from the left. Three
// hearts, a catch meter that fills on every stumble, and freedom at 1200 metres. Both
// games are drawn in chunky pixel art from hand-authored sprites.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
