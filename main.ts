// LUMENFALL hand-in (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html plus its ES
// modules, no library, no network request). This program copies game/ and
// screenshots/ from next to this file into the output directory and writes
// /output/dossier.json with the vendored make.fun library — the summary the
// judge reads.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry() {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier() {
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(outDir, caps));
  const bytes = statSync(dossierPath).size;
  console.log(`dossier written to ${dossierPath} (${bytes} bytes)`);
}

// Sanity-check the hand-in before declaring success: the dossier must
// parse back, game/index.html must have landed, and the screenshots must
// be within the scorer's caps. A silent bad copy is worse than a loud one.
function verifyEntry() {
  const dossier = JSON.parse(readFileSync(join(outDir, 'dossier.json'), 'utf-8'));
  if (typeof dossier !== 'object' || dossier === null) {
    throw new Error('dossier.json did not parse to an object');
  }
  if (!existsSync(join(outDir, 'game', 'index.html'))) {
    throw new Error('game/index.html missing from output');
  }
  const shotsDir = join(outDir, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir) : [];
  if (shots.length > caps.screenshots.max) {
    throw new Error(`too many screenshots: ${shots.length} > ${caps.screenshots.max}`);
  }
  for (const shot of shots) {
    const size = statSync(join(shotsDir, shot)).size;
    if (size > caps.screenshots.max_bytes) {
      throw new Error(`screenshot ${shot} is ${size} bytes, over the ${caps.screenshots.max_bytes} cap`);
    }
  }
  console.log(`verified: game/ copied, ${shots.length} screenshot(s) within caps`);
}

copyEntry();

try {
  writeDossier();
  verifyEntry();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
