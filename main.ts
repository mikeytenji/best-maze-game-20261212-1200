// Coral Circuit — entry point for the make.fun grader.
//
// The grader runs this file with Node 22 and expects a self-contained
// output folder: the playable game, its screenshots, and a dossier.json
// describing the bundle. Everything the game needs is static and lives
// in this repo, so the job here is a careful copy plus the dossier call.

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// Where this script sits is the repo root; game/ and screenshots/ are
// its siblings. Deriving the root from import.meta.url keeps the copy
// correct no matter which working directory the grader launches from.
const here = path.dirname(fileURLToPath(import.meta.url));

// The grader may redirect output through MAKEFUN_OUTPUT_DIR (useful for
// local simulation); otherwise the contract location is /output.
const envTarget = process.env.MAKEFUN_OUTPUT_DIR;
const destination = envTarget ? path.resolve(envTarget) : "/output";

// Fail loudly before copying anything if the payload is incomplete.
// A half-copied bundle would only surface later as a confusing grader
// error, while these checks name the missing piece directly.
function requirePresent(absolutePath: string, label: string): void {
  if (!fs.existsSync(absolutePath)) {
    throw new Error("Coral Circuit bundle is missing " + label + ": " + absolutePath);
  }
}

const gameSource = path.join(here, "game");
const shotsSource = path.join(here, "screenshots");

requirePresent(gameSource, "the game folder");
requirePresent(path.join(gameSource, "index.html"), "game/index.html");
requirePresent(shotsSource, "the screenshots folder");

const shotNames = fs
  .readdirSync(shotsSource)
  .filter((name) => name.toLowerCase().endsWith(".png"));
if (shotNames.length === 0) {
  throw new Error("Coral Circuit bundle has no PNG screenshots in " + shotsSource);
}

// Mirror both folders into the destination, creating it on first use.
fs.mkdirSync(destination, { recursive: true });
fs.cpSync(gameSource, path.join(destination, "game"), { recursive: true });
fs.cpSync(shotsSource, path.join(destination, "screenshots"), { recursive: true });

// The vendor helper walks the copied tree and returns the dossier.
// Its return type has varied across revisions (text, bytes, or a plain
// object), so normalize each shape before writing dossier.json.
const dossier = await buildDossier(destination, { text_max_bytes: 163840 });

const dossierFile = path.join(destination, "dossier.json");
if (typeof dossier === "string") {
  fs.writeFileSync(dossierFile, dossier);
} else if (dossier instanceof Uint8Array) {
  fs.writeFileSync(dossierFile, dossier);
} else {
  fs.writeFileSync(dossierFile, JSON.stringify(dossier, null, 2));
}

// A zero-byte dossier means the vendor call silently produced nothing;
// treat that as a build failure instead of shipping an empty manifest.
const dossierBytes = fs.statSync(dossierFile).size;
if (dossierBytes === 0) {
  throw new Error("Coral Circuit dossier.json was written empty: " + dossierFile);
}

console.log(
  "Coral Circuit ready in " +
    destination +
    " (game/, " +
    shotNames.length +
    " screenshots, dossier.json " +
    dossierBytes +
    " bytes)",
);
