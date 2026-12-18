
import {
    mkdir,
    readFile,
    writeFile
} from "node:fs/promises";

import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    ".."
);

const PUBLIC_DIR = path.join(ROOT, "public", "puzzles");
const OUTPUT_DIR = path.join(ROOT, "public", "puzzle-library");

const GAME_TYPES = [
    "hero",
    "sequence",
    "mystery",
    "oddity",
    "focus",
    "label"
];

// Stable seed: the same seed produces the same schedule.
const DEFAULT_SEED = "living-archive-labs-december-2026-v1";

function parseArgs() {
    const args = process.argv.slice(2);

    return {
        startDate: args[0] || "2027-01-01",
        days: Number(args[1] || 3650),
        seed: args[2] || DEFAULT_SEED
    };
}

function validDate(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(`${value}T12:00:00Z`));
}

function addDays(date, amount) {
    const result = new Date(`${date}T12:00:00Z`);
    result.setUTCDate(result.getUTCDate() + amount);
    return result.toISOString().slice(0, 10);
}

// Create a deterministic random number generator.
function hashString(value) {
    let hash = 2166136261;

    for (let i = 0; i < value.length; i++) {
        hash ^= value.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    return hash >>> 0;
}

function createRandom(seed) {
    let state = hashString(seed);

    return function random() {
        state += 0x6D2B79F5;

        let value = state;
        value = Math.imul(value ^ (value >>> 15), value | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

function shuffle(items, seed) {
    const result = [...items];
    const random = createRandom(seed);

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));

        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

// Load every published puzzle.
async function loadPuzzleBank() {
    const indexPath = path.join(PUBLIC_DIR, "index.json");

    const index = JSON.parse(
        await readFile(indexPath, "utf8")
    );

    if (!Array.isArray(index.dates) || !index.dates.length) {
        throw new Error("Published puzzle index is empty or invalid.");
    }

    const games = Object.fromEntries(
        GAME_TYPES.map(game => [game, []])
    );

    for (const date of index.dates) {
        const filePath = path.join(PUBLIC_DIR, `${date}.json`);

        let day;

        try {
            day = JSON.parse(await readFile(filePath, "utf8"));
        } catch (error) {
            throw new Error(
                `Could not read published puzzle ${date}: ${error.message}`
            );
        }

        const missing = GAME_TYPES.filter(
            game => !day.parts?.[game]
        );

        if (missing.length) {
            throw new Error(
                `${date} is incomplete. Missing: ${missing.join(", ")}`
            );
        }

        for (const game of GAME_TYPES) {
            const id = `${game}-${date}`;

            games[game].push({
                id,
                sourceDate: date,
                data: day.parts[game]
            });
        }

        console.log(`Loaded ${date}`);
    }

    return games;
}

// Shuffle each game independently in 21-day blocks.
// Every entry in a bank appears once per block.
function buildSchedule(games, startDate, days, seed) {
    const schedule = {};
    const bankSize = Math.min(
        ...GAME_TYPES.map(game => games[game].length)
    );

    if (bankSize < 2) {
        throw new Error("At least two puzzles per game are required.");
    }

    const orders = {};

    for (const game of GAME_TYPES) {
        orders[game] = [];
    }

    for (let day = 0; day < days; day++) {
        const date = addDays(startDate, day);
        const block = Math.floor(day / bankSize);
        const position = day % bankSize;

        const assignment = {};

        for (const game of GAME_TYPES) {
            if (!orders[game][block]) {
                let order = shuffle(
                    games[game].map(item => item.id),
                    `${seed}-${game}-${block}`
                );

                // Avoid repeating the same game at a block boundary.
                const previous = orders[game][block - 1];
                const previousLast = previous?.[previous.length - 1];

                if (previousLast && order[0] === previousLast) {
                    const swapIndex = order.findIndex(
                        id => id !== previousLast
                    );

                    if (swapIndex > 0) {
                        [order[0], order[swapIndex]] =
                            [order[swapIndex], order[0]];
                    }
                }

                orders[game][block] = order;
            }

            assignment[game] = orders[game][block][position];
        }

        schedule[date] = assignment;
    }

    return schedule;
}

async function main() {
    const { startDate, days, seed } = parseArgs();

    if (!validDate(startDate)) {
        throw new Error("Start date must use YYYY-MM-DD.");
    }

    if (!Number.isInteger(days) || days < 1) {
        throw new Error("Number of days must be a positive integer.");
    }

    console.log("\n=================================");
    console.log("BUILDING MUSEUM PUZZLE LIBRARY");
    console.log("=================================\n");

    console.log(`Start date: ${startDate}`);
    console.log(`Schedule length: ${days} days`);
    console.log(`Seed: ${seed}\n`);

    const games = await loadPuzzleBank();

    const puzzles = {};
    const gameIndex = {};

    for (const game of GAME_TYPES) {
        gameIndex[game] = [];

        for (const item of games[game]) {
            puzzles[item.id] = {
                game,
                sourceDate: item.sourceDate,
                data: item.data
            };

            gameIndex[game].push(item.id);
        }
    }

    const schedule = buildSchedule(
        games,
        startDate,
        days,
        seed
    );

    await mkdir(OUTPUT_DIR, { recursive: true });

    const library = {
        version: 1,
        generatedAt: new Date().toISOString(),
        source: "December 2026 published puzzle collection",
        seed,
        gameTypes: GAME_TYPES,
        games: gameIndex,
        puzzles
    };

    const scheduleFile = {
        version: 1,
        generatedAt: new Date().toISOString(),
        startDate,
        days,
        seed,
        blockSize: Math.min(
            ...GAME_TYPES.map(game => games[game].length)
        ),
        dates: schedule
    };

    await writeFile(
        path.join(OUTPUT_DIR, "library.json"),
        JSON.stringify(library, null, 2)
    );

    await writeFile(
        path.join(OUTPUT_DIR, "schedule.json"),
        JSON.stringify(scheduleFile, null, 2)
    );

    console.log("\n=================================");
    console.log("LIBRARY BUILD COMPLETE");
    console.log("=================================\n");

    for (const game of GAME_TYPES) {
        console.log(
            `${game}: ${gameIndex[game].length} puzzles`
        );
    }

    console.log(`\nTotal unique puzzles: ${Object.keys(puzzles).length}`);
    console.log(`Scheduled days: ${Object.keys(schedule).length}`);

    console.log(`\nLibrary: ${OUTPUT_DIR}`);
}

main().catch(error => {
    console.error("\nLIBRARY BUILD FAILED:");
    console.error(error);
    process.exit(1);
});
