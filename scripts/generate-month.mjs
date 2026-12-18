
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDay, PART_DEFS } from "../src/puzzleBuilder.js";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

function parseArgs(argv) {
  const out = { publish: false, approved: null, target: null };

  for (const arg of argv) {
    if (arg === "--publish") {
      out.publish = true;
    } else if (arg.startsWith("--approved=")) {
      out.approved = arg.slice("--approved=".length);
    } else if (!arg.startsWith("--")) {
      out.target = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return out;
}

function monthOf(target) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(target)) {
    return target.slice(0, 7);
  }

  if (/^\d{4}-\d{2}$/.test(target)) {
    return target;
  }

  throw new Error("Pass a month (YYYY-MM) or a date (YYYY-MM-DD).");
}

function datesFor(target) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(target)) {
    return [target];
  }

  const [year, month] = target.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return Array.from(
    { length: last },
    (_, index) =>
      `${target}-${String(index + 1).padStart(2, "0")}`
  );
}

function issuesFor(day) {
  const issues = [];

  for (const [name, , complete] of PART_DEFS) {
    if (!complete(day.parts?.[name])) {
      issues.push(`missing ${name}`);
    }
  }

  return issues;
}

// --------------------------------------------------
// GENERATE: Calls the Met API and creates review files.
// --------------------------------------------------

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

    await writeFile(
      path.join(dir, `${date}.json`),
      `${JSON.stringify(day, null, 2)}\n`
    );

    summary.push({
      date,
      parts: Object.keys(day.parts || {}),
      errors: issues,
      reviewQueue: day.reviewQueue?.length || 0
    });

    const flag = day.reviewQueue?.length
      ? `, ${day.reviewQueue.length} review flag(s)`
      : "";

    console.log(
      `${date}: ${issues.length ? issues.join(", ") : "complete"
      }${flag}`
    );
  }

  // Preserve existing monthly index entries.
  const indexPath = path.join(dir, "index.json");

  let existing = [];

  try {
    const prior = JSON.parse(
      await readFile(indexPath, "utf8")
    );

    existing = Array.isArray(prior.days)
      ? prior.days
      : [];
  } catch {
    existing = [];
  }

  const byDate = new Map(
    existing.map(entry => [entry.date, entry])
  );

  for (const entry of summary) {
    byDate.set(entry.date, entry);
  }

  const days = [...byDate.values()].sort(
    (a, b) => a.date.localeCompare(b.date)
  );

  await writeFile(
    indexPath,
    `${JSON.stringify({ month, days }, null, 2)}\n`
  );

  console.log(`\nGeneration complete: ${month}`);
  console.log(`Updated review index: ${indexPath}`);
}

// --------------------------------------------------
// PUBLISH: Reads existing review files.
// IMPORTANT: No API calls or puzzle generation.
// --------------------------------------------------

async function publish(approvedPath) {
  const approvalFile = path.resolve(approvedPath);

  console.log(`Reading approvals: ${approvalFile}`);

  const approved = JSON.parse(
    await readFile(approvalFile, "utf8")
  );

  if (!Array.isArray(approved.dates) || !approved.dates.length) {
    throw new Error("Approval file needs a non-empty dates array.");
  }

  const destDir = path.join(root, "public", "puzzles");

  await mkdir(destDir, { recursive: true });

  let published = 0;
  let skipped = 0;

  const publishedDates = [];

  for (const date of approved.dates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error(`Invalid date: ${date}`);
    }

    const source = path.join(
      root,
      "review",
      date.slice(0, 7),
      `${date}.json`
    );

    // Read the already-generated puzzle.
    const day = JSON.parse(
      await readFile(source, "utf8")
    );

    // Validate completeness.
    const issues = issuesFor(day);

    if (issues.length) {
      console.error(
        `Skipping ${date}: ${issues.join(", ")}`
      );
      skipped++;
      continue;
    }

    // Do not publish puzzles with unresolved review flags.
    if (day.reviewQueue?.length) {
      console.error(
        `Skipping ${date}: ${day.reviewQueue.length} review flag(s) still open.`
      );
      skipped++;
      continue;
    }

    // Copy the existing puzzle into the public directory.
    await writeFile(
      path.join(destDir, `${date}.json`),
      `${JSON.stringify(day)}\n`
    );

    console.log(`Published ${date}`);

    publishedDates.push(date);
    published++;
  }

  // Update the public puzzle catalog.
  const indexPath = path.join(destDir, "index.json");

  let existingDates = [];

  try {
    const prior = JSON.parse(
      await readFile(indexPath, "utf8")
    );

    existingDates = Array.isArray(prior.dates)
      ? prior.dates
      : [];
  } catch {
    existingDates = [];
  }

  const allDates = [
    ...new Set([...existingDates, ...publishedDates])
  ].sort();

  await writeFile(
    indexPath,
    `${JSON.stringify({ dates: allDates }, null, 2)}\n`
  );

  console.log("\n------------------------------");
  console.log("PUBLISHING COMPLETE");
  console.log("------------------------------");
  console.log(`Published: ${published}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Total cataloged: ${allDates.length}`);
  console.log(`Public directory: ${destDir}`);
  console.log(`Updated index: ${indexPath}`);

  if (!published) {
    process.exitCode = 1;
  }
}

// --------------------------------------------------
// MAIN: Generation and publishing are mutually exclusive.
// --------------------------------------------------

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.publish) {
    // Publishing takes priority. Never call generate().
    if (args.target) {
      throw new Error(
        "Do not provide a target month when publishing. Use --approved instead."
      );
    }

    if (!args.approved) {
      throw new Error(
        "Publishing requires --approved=path/to/approved.json"
      );
    }

    await publish(args.approved);
    return;
  }

  if (args.target) {
    await generate(args.target);
    return;
  }

  console.error(
    "Usage:\n" +
    "  npm run generate:month -- YYYY-MM\n" +
    "  npm run generate:month -- YYYY-MM-DD\n" +
    "  npm run generate:month -- --publish --approved=review/YYYY-MM/approved.json"
  );

  process.exitCode = 1;
}

main().catch(error => {
  console.error("\nError:", error.message);
  process.exitCode = 1;
});
