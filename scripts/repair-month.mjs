
import {
    readFile,
    writeFile,
    readdir
} from "node:fs/promises";

import path from "node:path";
import { fileURLToPath } from "node:url";

import {
    buildPart,
    reviewFlagsForPart,
    PART_DEFS
} from "../src/puzzleBuilder.js";

const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    ".."
);

function validateMonth(month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        throw new Error("Pass a valid month in YYYY-MM format.");
    }
}

async function readJSON(file) {
    return JSON.parse(await readFile(file, "utf8"));
}

async function saveJSON(file, data) {
    await writeFile(
        file,
        `${JSON.stringify(data, null, 2)}\n`
    );
}

function isComplete(day, name, complete) {
    return complete(day.parts?.[name]);
}

function addUniqueReviewFlags(day, flags) {
    if (!Array.isArray(day.reviewQueue)) {
        day.reviewQueue = [];
    }

    for (const flag of flags) {
        const exists = day.reviewQueue.some(existing =>
            existing.part === flag.part &&
            String(existing.objectID) === String(flag.objectID) &&
            existing.reason === flag.reason
        );

        if (!exists) {
            day.reviewQueue.push(flag);
        }
    }
}

async function updateMonthlyIndex(month, date, day) {
    const indexPath = path.join(
        root,
        "review",
        month,
        "index.json"
    );

    let index;

    try {
        index = await readJSON(indexPath);
    } catch {
        index = { month, days: [] };
    }

    if (!Array.isArray(index.days)) {
        index.days = [];
    }

    const errors = PART_DEFS
        .filter(([name, , complete]) => !isComplete(day, name, complete))
        .map(([name]) => `missing ${name}`);

    const summary = {
        date,
        parts: Object.keys(day.parts || {}),
        errors,
        reviewQueue: day.reviewQueue?.length || 0
    };

    const existing = index.days.findIndex(
        entry => entry.date === date
    );

    if (existing >= 0) {
        index.days[existing] = {
            ...index.days[existing],
            ...summary
        };
    } else {
        index.days.push(summary);
    }

    index.days.sort(
        (a, b) => a.date.localeCompare(b.date)
    );

    await saveJSON(indexPath, index);
}

async function repairDay(month, date) {
    const file = path.join(
        root,
        "review",
        month,
        `${date}.json`
    );

    const day = await readJSON(file);

    day.parts ||= {};
    day.reviewQueue ||= [];

    const missing = PART_DEFS.filter(
        ([name, , complete]) => !isComplete(day, name, complete)
    );

    if (!missing.length) {
        console.log(`${date}: Already complete. Skipping.`);
        return {
            attempted: 0,
            repaired: 0,
            failed: 0
        };
    }

    console.log(`\nRepairing ${date}`);

    let repaired = 0;
    let failed = 0;

    for (const [name] of missing) {
        console.log(`  Building ${name}...`);

        try {
            // Only this individual game is generated.
            const value = await buildPart(date, name);

            if (!value) {
                console.log(`  FAILED: ${name} could not be completed.`);
                failed++;
                continue;
            }

            // Preserve every other existing game.
            day.parts[name] = value;

            // Add contextual review flags without deleting old decisions.
            const flags = reviewFlagsForPart(name, value);
            addUniqueReviewFlags(day, flags);

            console.log(
                `  SUCCESS: ${name}` +
                (flags.length ? ` (${flags.length} review flag(s))` : "")
            );

            repaired++;
        } catch (error) {
            console.error(`  ERROR rebuilding ${name}:`, error.message);
            failed++;
        }
    }

    day.repairedAt = new Date().toISOString();

    day.repairHistory ||= [];
    day.repairHistory.push({
        repairedAt: day.repairedAt,
        attempted: missing.map(([name]) => name),
        repaired,
        failed
    });

    await saveJSON(file, day);
    await updateMonthlyIndex(month, date, day);

    return {
        attempted: missing.length,
        repaired,
        failed
    };
}

async function main() {
    const month = process.argv[2];

    if (!month) {
        throw new Error(
            "Usage: node scripts/repair-month.mjs YYYY-MM"
        );
    }

    validateMonth(month);

    const reviewDir = path.join(
        root,
        "review",
        month
    );

    const files = await readdir(reviewDir);

    const dates = files
        .filter(file => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
        .map(file => file.replace(".json", ""))
        .sort();

    if (!dates.length) {
        console.log("No generated puzzles found.");
        return;
    }

    console.log("\n=================================");
    console.log(`PUZZLE REPAIR: ${month}`);
    console.log("=================================");
    console.log(`Dates found: ${dates.length}`);
    console.log("Only missing or incomplete games will be rebuilt.");

    let attempted = 0;
    let repaired = 0;
    let failed = 0;

    for (const date of dates) {
        const result = await repairDay(month, date);

        attempted += result.attempted;
        repaired += result.repaired;
        failed += result.failed;
    }

    console.log("\n=================================");
    console.log("REPAIR SUMMARY");
    console.log("=================================");
    console.log(`Game components attempted: ${attempted}`);
    console.log(`Successfully repaired: ${repaired}`);
    console.log(`Still incomplete: ${failed}`);

    console.log(
        `\nMonthly index updated: review/${month}/index.json`
    );

    console.log(
        "\nNo complete game components were regenerated."
    );
}

main().catch(error => {
    console.error("\nRepair failed:", error.message);
    process.exitCode = 1;
});
