
import {
    mkdir,
    readFile,
    readdir,
    writeFile
} from "node:fs/promises";

import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    ".."
);

const rl = readline.createInterface({
    input: stdin,
    output: stdout
});

const ask = async (question) => {
    return (await rl.question(question)).trim();
};

function validateMonth(month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        throw new Error("Use a valid month in YYYY-MM format.");
    }
}

function dateFromFilename(filename) {
    return /^\d{4}-\d{2}-\d{2}\.json$/.test(filename);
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

function getHistoryEntry(item, decision, notes) {
    return {
        part: item.part,
        objectID: item.objectID,
        title: item.title,
        decision,
        notes,
        reviewedAt: new Date().toISOString()
    };
}

function printItem(item, index, total) {
    console.log("\n----------------------------------------");
    console.log(`REVIEW ITEM ${index + 1} OF ${total}`);
    console.log("----------------------------------------");

    console.log(`Game:       ${item.part}`);
    console.log(`Object:     ${item.title}`);
    console.log(`Met ID:     ${item.objectID}`);
    console.log(`Reason:     ${item.reason}`);

    if (item.status) {
        console.log(`Last decision: ${item.status}`);
    }

    if (item.reviewNotes) {
        console.log(`Previous notes: ${item.reviewNotes}`);
    }

    if (item.objectID) {
        console.log(
            `Met record: https://www.metmuseum.org/art/collection/search/${item.objectID}`
        );
    }
}

async function reviewItem(day, item, index, total) {
    printItem(item, index, total);

    console.log("\nChoose an action:");
    console.log("  1. Approve");
    console.log("  2. Needs revision");
    console.log("  3. Reject");
    console.log("  4. Skip");

    const choice = await ask("\nYour decision: ");

    if (!["1", "2", "3", "4"].includes(choice)) {
        console.log("Invalid selection. Skipping.");
        return false;
    }

    if (choice === "4") {
        console.log("Skipped.");
        return false;
    }

    const decisions = {
        "1": "approved",
        "2": "needs-revision",
        "3": "rejected"
    };

    const decision = decisions[choice];

    const notes = await ask(
        "Review notes (optional): "
    );

    const historyEntry = getHistoryEntry(
        item,
        decision,
        notes
    );

    if (!Array.isArray(day.reviewHistory)) {
        day.reviewHistory = [];
    }

    day.reviewHistory.push(historyEntry);

    if (decision === "approved") {
        // Remove the resolved flag from the pending queue.
        day.reviewQueue = day.reviewQueue.filter(
            entry => entry !== item
        );

        console.log("Approved. Review flag cleared.");

    } else {
        // Keep unresolved and rejected items blocked.
        item.status = decision;
        item.reviewNotes = notes;
        item.lastReviewedAt = historyEntry.reviewedAt;

        console.log(
            decision === "rejected"
                ? "Rejected. Puzzle remains blocked from publication."
                : "Revision requested. Puzzle remains in the review queue."
        );
    }

    return true;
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

    const summary = {
        date,
        parts: Object.keys(day.parts || {}),
        errors: [],
        reviewQueue: day.reviewQueue?.length || 0
    };

    const existingIndex = index.days.findIndex(
        entry => entry.date === date
    );

    if (existingIndex >= 0) {
        index.days[existingIndex] = {
            ...index.days[existingIndex],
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

async function reviewDay(month, date) {
    const file = path.join(
        root,
        "review",
        month,
        `${date}.json`
    );

    const day = await readJSON(file);

    if (!Array.isArray(day.reviewQueue)) {
        day.reviewQueue = [];
    }

    if (!day.reviewQueue.length) {
        return { reviewed: 0, pending: 0 };
    }

    console.log(`\n\nDATE: ${date}`);

    const total = day.reviewQueue.length;
    let reviewed = 0;

    // Work from a copy because approvals remove queue entries.
    const items = [...day.reviewQueue];

    for (let i = 0; i < items.length; i++) {
        const item = items[i];

        const changed = await reviewItem(
            day,
            item,
            i,
            total
        );

        if (changed) reviewed++;
    }

    await saveJSON(file, day);

    await updateMonthlyIndex(month, date, day);

    return {
        reviewed,
        pending: day.reviewQueue.length
    };
}

async function main() {
    const month = process.argv[2];

    if (!month) {
        throw new Error(
            "Usage: node scripts/review-puzzles.mjs YYYY-MM"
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
        .filter(dateFromFilename)
        .map(filename => filename.replace(".json", ""))
        .sort();

    if (!dates.length) {
        console.log("No generated daily puzzles found.");
        return;
    }

    console.log("\n========================================");
    console.log(`PUZZLE EDITORIAL REVIEW: ${month}`);
    console.log("========================================");
    console.log(`Generated puzzle files: ${dates.length}`);

    let totalFlags = 0;
    let totalReviewed = 0;
    let totalPending = 0;

    for (const date of dates) {
        const result = await reviewDay(month, date);

        totalFlags += result.reviewed + result.pending;
        totalReviewed += result.reviewed;
        totalPending += result.pending;
    }

    // Final monthly summary.
    console.log("\n\n========================================");
    console.log("REVIEW SESSION COMPLETE");
    console.log("========================================");

    console.log(`Dates scanned: ${dates.length}`);
    console.log(`Decisions recorded: ${totalReviewed}`);
    console.log(`Flags remaining: ${totalPending}`);

    if (totalPending === 0) {
        console.log("\nAll editorial review flags are resolved.");
    } else {
        console.log(
            "\nSome puzzles still need attention before publication."
        );
    }

    console.log(
        `\nReview folder: review/${month}/`
    );
}

main()
    .catch(error => {
        console.error("\nReview error:", error.message);
        process.exitCode = 1;
    })
    .finally(() => {
        rl.close();
    });
