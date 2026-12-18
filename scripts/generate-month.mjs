import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDay, PART_DEFS } from "../src/puzzleBuilder.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const out = { publish: false, approved: null, target: null };
  for (const arg of argv) {
    if (arg === "--publish") out.publish = true;
    else if (arg.startsWith("--approved=")) out.approved = arg.slice("--approved=".length);
    else if (!arg.startsWith("--")) out.target = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return out;
}

function monthOf(target) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(target)) return target.slice(0, 7);
  if (/^\d{4}-\d{2}$/.test(target)) return target;
  throw new Error("Pass a month (YYYY-MM) or a date (YYYY-MM-DD).");
}

function datesFor(target) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(target)) return [target];
  const [year, month] = target.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: last }, (_, index) => `${target}-${String(index + 1).padStart(2, "0")}`);
}

function issuesFor(day) {
  const issues = [];
  for (const [name, , complete] of PART_DEFS) {
    if (!complete(day.parts?.[name])) issues.push(`missing ${name}`);
  }
  return issues;
}

async function generate(target) {
  const month = monthOf(target);
  const dates = datesFor(target);
  const dir = path.join(root, "review", month);
  await mkdir(dir, { recursive: true });
  const summary = [];

  for (const date of dates) {
    console.log(`Generating ${date}…`);
    const day = await buildDay(date);
    const issues = issuesFor(day);
    await writeFile(path.join(dir, `${date}.json`), `${JSON.stringify(day, null, 2)}\n`);
    summary.push({
      date,
      parts: Object.keys(day.parts || {}),
      errors: issues,
      reviewQueue: day.reviewQueue?.length || 0
    });
    const flag = day.reviewQueue?.length ? `, ${day.reviewQueue.length} review flag(s)` : "";
    console.log(`${date}: ${issues.length ? issues.join(", ") : "complete"}${flag}`);
  }

  const indexPath = path.join(dir, "index.json");
  let existing = [];
  try {
    const prior = JSON.parse(await readFile(indexPath, "utf8"));
    existing = Array.isArray(prior.days) ? prior.days : [];
  } catch {
    existing = [];
  }
  const byDate = new Map(existing.map(entry => [entry.date, entry]));
  for (const entry of summary) byDate.set(entry.date, entry);
  const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  await writeFile(indexPath, `${JSON.stringify({ month, days }, null, 2)}\n`);
}

async function publish(approvedPath) {
  const approved = JSON.parse(await readFile(path.resolve(approvedPath), "utf8"));
  if (!Array.isArray(approved.dates) || !approved.dates.length) {
    throw new Error("Approval file needs a dates array.");
  }
  const destDir = path.join(root, "public", "puzzles");
  await mkdir(destDir, { recursive: true });
  let published = 0;

  for (const date of approved.dates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Invalid date: ${date}`);
    const source = path.join(root, "review", date.slice(0, 7), `${date}.json`);
    const day = JSON.parse(await readFile(source, "utf8"));
    const issues = issuesFor(day);
    if (issues.length) {
      console.error(`Skipping ${date}: ${issues.join(", ")}`);
      continue;
    }
    if (day.reviewQueue?.length) {
      console.error(`Skipping ${date}: ${day.reviewQueue.length} review flag(s) still open.`);
      continue;
    }
    await writeFile(path.join(destDir, `${date}.json`), `${JSON.stringify(day)}\n`);
    console.log(`Published ${date}`);
    published += 1;
  }

  if (!published) process.exitCode = 1;
}

const args = parseArgs(process.argv.slice(2));
if (!args.target && !args.publish) {
  console.error("Usage: npm run generate:month -- YYYY-MM|YYYY-MM-DD [--publish --approved=review/YYYY-MM/approved.json]");
  process.exit(1);
}
if (args.target) await generate(args.target);
if (args.publish) {
  if (!args.approved) {
    console.error("Publishing requires --approved=path/to/approved.json");
    process.exit(1);
  }
  await publish(args.approved);
}
