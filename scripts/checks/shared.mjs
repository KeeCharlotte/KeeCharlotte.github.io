import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readdirSync, readFileSync } from "node:fs";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const failures = [];

export function check(label, condition, detail = "") {
  if (condition) {
    console.log("[PASS] " + label);
  } else {
    const message = detail ? label + ": " + detail : label;
    failures.push(message);
    console.error("[FAIL] " + message);
  }
}

export function readText(path) {
  return readFileSync(resolve(root, path), "utf8");
}

export function walkFiles(directory) {
  return readdirSync(resolve(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name).replaceAll("\\", "/");
    return entry.isDirectory() ? walkFiles(path) : [path];
  });
}

export function localImports(source) {
  return [...source.matchAll(/^\s*import\s+(?:[^'"]*?\sfrom\s+)?["']([^"']+)["'];?\s*$/gm)].map(
    (match) => match[1],
  );
}

export function finish() {
  if (failures.length) {
    console.error("\n" + failures.length + " quality check(s) failed.");
    process.exitCode = 1;
  } else {
    console.log("\nAll quality checks passed.");
  }
}
