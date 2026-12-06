import { cp, readdir } from "node:fs/promises";
import path from "node:path";

const source = path.resolve("dist");
const target = path.resolve("..");

for (const entry of await readdir(source, { withFileTypes: true })) {
  await cp(path.join(source, entry.name), path.join(target, entry.name), {
    recursive: true,
    force: true,
  });
}

// Retain versioned bundles: cached HTML and open tabs may still reference them.

console.log("Published verified dist into the GitHub Pages repository root.");
