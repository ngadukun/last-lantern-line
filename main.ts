// main.ts — hand-in program for The Last Lantern Line.
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// dossier.json with buildDossier from the kit's vendor/makefun-game.ts.
// Node 22 standard library only; deterministic: two runs, same bytes.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), {
    recursive: true,
    force: true,
    dereference: false,
  });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree("game");
  copyTree("screenshots");
  // The dossier text is capped at 160 KiB, as the bounty rules state.
  const dossier = buildDossier(repoRoot, { text_max_bytes: 163840 });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log("The Last Lantern Line handed in: game/, screenshots/, dossier.json -> " + outputDir);
}

main();
