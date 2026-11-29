// Ember & Tide — the hand-in program.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node standard library only. Deterministic: two runs write byte-identical
// output (sorted file order, no timestamps anywhere in the output).
import { cp, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

async function copyTree(src, dest) {
  const entries = await readdir(src, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  await mkdir(dest, { recursive: true });
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyTree(from, to);
    } else if (entry.isFile()) {
      await cp(from, to);
    }
    // Anything else (symlinks, devices) is left out: the gate wants plain files.
  }
}

async function main() {
  // Create the output directory only when missing; never delete it or its parent.
  await mkdir(outDir, { recursive: true });

  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  const gameStat = await stat(gameDir);
  if (!gameStat.isDirectory()) throw new Error('game/ is missing');
  await copyTree(gameDir, join(outDir, 'game'));

  try {
    const shotsStat = await stat(shotsDir);
    if (shotsStat.isDirectory()) await copyTree(shotsDir, join(outDir, 'screenshots'));
  } catch {
    // screenshots/ is optional at build time; the gate counts what is there.
  }

  // buildDossier returns the dossier bytes; write them to dossier.json.
  const dossier = await buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  await writeFile(join(outDir, 'dossier.json'), dossier);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
