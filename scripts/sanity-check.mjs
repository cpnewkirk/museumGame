import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PART_DEFS } from "../src/puzzleBuilder.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "public", "puzzles");

let names;
try {
  names = (await readdir(dir)).filter(name => /^\d{4}-\d{2}-\d{2}\.json$/.test(name));
} catch {
  console.error("No public/puzzles directory.");
  process.exit(1);
}

if (!names.length) {
  console.error("No published puzzles.");
  process.exit(1);
}

let failed = 0;
for (const name of names.sort()) {
  const day = JSON.parse(await readFile(path.join(dir, name), "utf8"));
  const issues = [];
  if (day.date !== name.slice(0, 10)) issues.push("filename does not match date");
  for (const [part, , complete] of PART_DEFS) {
    if (!complete(day.parts?.[part])) issues.push(`missing ${part}`);
  }
  if (day.reviewQueue?.length) issues.push(`${day.reviewQueue.length} review flag(s)`);
  if (issues.length) {
    failed += 1;
    console.error(`${name}: ${issues.join(", ")}`);
  } else {
    console.log(`${name}: ok`);
  }
}

if (failed) process.exit(1);
