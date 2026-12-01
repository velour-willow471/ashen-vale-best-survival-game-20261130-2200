// Ashen Vale — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces (see the kit's RULES.txt, "The gate").
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) cpSync(from, to);
    else throw new Error(`refusing to copy non-file entry: ${from}`);
  }
}

function describeTree(root: string, label: string): string[] {
  const lines: string[] = [];
  let files = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      const shown = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(p, shown);
      else if (entry.isFile()) {
        files += 1;
        bytes += statSync(p).size;
        if (label === 'screenshots') lines.push(`  ${shown}: ${statSync(p).size} bytes`);
      } else {
        lines.push(`  ${shown}: NOT a plain file (${label} holds plain files only)`);
      }
    }
  };
  if (!existsSync(root)) {
    lines.push(`  ${label}/ is missing`);
    return lines;
  }
  walk(root, '');
  lines.unshift(`  ${label}/: ${files} files, ${bytes} bytes in all`);
  return lines;
}

copyTree(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) copyTree(join(here, 'screenshots'), join(out, 'screenshots'));

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  console.error('game/ tree:');
  for (const line of describeTree(join(out, 'game'), 'game')) console.error(line);
  console.error('screenshots/ tree:');
  for (const line of describeTree(join(out, 'screenshots'), 'screenshots')) console.error(line);
  console.error(`lstat check: game/index.html is ${lstatSync(join(out, 'game', 'index.html')).isFile() ? 'a file' : 'NOT a file'}`);
  process.exitCode = 1;
}
