import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? path.resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

const gameSrc = path.join(repoDir, "game");
const shotsSrc = path.join(repoDir, "screenshots");
const gameOut = path.join(outputDir, "game");
const shotsOut = path.join(outputDir, "screenshots");

fs.mkdirSync(outputDir, { recursive: true });
fs.cpSync(gameSrc, gameOut, { recursive: true });
fs.cpSync(shotsSrc, shotsOut, { recursive: true });

let dossier: unknown;
dossier = await buildDossier(outputDir, { text_max_bytes: 163840 });

const dossierPath = path.join(outputDir, "dossier.json");
if (typeof dossier === "string") {
  fs.writeFileSync(dossierPath, dossier);
} else if (dossier instanceof Uint8Array) {
  fs.writeFileSync(dossierPath, dossier);
} else {
  fs.writeFileSync(dossierPath, JSON.stringify(dossier, null, 2));
}

console.log("Wrote game, screenshots and dossier.json to " + outputDir);
