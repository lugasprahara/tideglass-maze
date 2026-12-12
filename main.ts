// Tideglass Maze — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (index.html plus plain ES modules, no library,
// no network, everything drawn in canvas code). This program copies game/ and screenshots/
// beside this file into the output directory (/output in the grader, or $MAKEFUN_OUTPUT_DIR
// locally) and writes dossier.json there with the vendored make.fun library, which is the
// summary the judge reads.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open the printed address in a browser.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB each, a bounded game tree, and a cap on
// the dossier text. Passing them here means a local run refuses exactly what the scorer would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

function screenshotNames(): string[] {
  const dir = join(here, 'screenshots');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => /\.(jpe?g|png)$/i.test(name))
    .sort();
}

function writeDossier(): void {
  try {
    const dossier = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    const shots = screenshotNames();
    console.log(
      `Tideglass Maze: game/, ${shots.length} screenshot(s) [${shots.join(', ')}] ` +
        `and dossier.json (${dossier.length} bytes) written to ${outDir}`,
    );
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Tideglass Maze: dossier refused — ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

copyEntry();
writeDossier();
