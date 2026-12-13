// Moonlit Catch — submission handoff.
// Copies game/ and screenshots/ into the output directory, then asks the
// vendored kit helper to build dossier.json (source outline + screenshots)
// for the make.fun judges. Deterministic: same inputs, byte-identical output.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const dest = join(outDir, part);
  rmSync(dest, { recursive: true, force: true });
  cpSync(join(here, part), dest, { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 1_500_000,
  screenshots: { max: 8, max_bytes: 262_144 },
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Moonlit Catch: game + screenshots copied to ${outDir}, dossier.json ${dossier.length} bytes`);
