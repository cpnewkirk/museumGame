
/*
 * Museum API / Daily Puzzle Loader
 *
 * The application now loads from the permanent puzzle library.
 * No live Metropolitan Museum API requests are made during gameplay.
 */

const BASE_URL = import.meta.env?.BASE_URL || "/";

const LIBRARY_URL = `${BASE_URL}puzzle-library/library.json`;
const SCHEDULE_URL = `${BASE_URL}puzzle-library/schedule.json`;

const GAME_TYPES = [
  "hero",
  "sequence",
  "mystery",
  "oddity",
  "focus",
  "label"
];

const EPOCH = "2026-12-17";

// The library and schedule are loaded once per browser session.
let libraryPromise = null;

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

export function prevKey(key) {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() - 1);

  return todayKey(date);
}

export function shiftKey(key, offset) {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() + offset);

  return todayKey(date);
}

export function dayNumber(key = todayKey()) {
  return Math.floor(
    (Date.parse(`${key}T12:00:00Z`) -
      Date.parse(`${EPOCH}T12:00:00Z`)) / 86400000
  );
}

export function rngFor(seed) {
  let h = 2166136261;

  for (const c of String(seed)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }

  return () => {
    h += 0x6D2B79F5;

    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(items, rng = Math.random) {
  const out = [...items];

  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }

  return out;
}

async function fetchJSON(url, force = false) {
  const response = await fetch(url, {
    cache: force ? "reload" : "default"
  });

  if (!response.ok) {
    throw new Error(
      `Could not load puzzle library (${response.status}): ${url}`
    );
  }

  return response.json();
}

async function loadLibrary(force = false) {
  if (force) {
    libraryPromise = null;
  }

  if (!libraryPromise) {
    libraryPromise = Promise.all([
      fetchJSON(LIBRARY_URL, force),
      fetchJSON(SCHEDULE_URL, force)
    ]).then(([library, schedule]) => {
      if (!library.puzzles || !schedule.dates) {
        throw new Error("Puzzle library or schedule has an invalid format.");
      }

      return { library, schedule };
    }).catch(error => {
      libraryPromise = null;
      throw error;
    });
  }

  return libraryPromise;
}

/*
 * Maps the library's permanent game names to the names
 * expected by the existing React application.
 */
function resolveDailyPuzzles(library, schedule, date) {
  const assignment = schedule.dates[date];

  if (!assignment) {
    throw new Error(
      `No puzzle schedule exists for ${date}. Check the schedule start and end dates.`
    );
  }

  const resolved = {};

  for (const game of GAME_TYPES) {
    const puzzleId = assignment[game];
    const entry = puzzleId ? library.puzzles[puzzleId] : null;

    if (!entry?.data || entry.game !== game) {
      throw new Error(
        `Missing or invalid ${game} puzzle assignment for ${date}.`
      );
    }

    resolved[game] = entry.data;
  }

  return resolved;
}

/*
 * Existing App.jsx calls:
 *
 * loadDaily((name, value) => { ... }, { force })
 *
 * Keep this interface so the React application does not
 * need to be rewritten.
 */
export async function loadDaily(
  onPart,
  { force = false } = {}
) {
  const date = todayKey();

  try {
    const { library, schedule } = await loadLibrary(force);

    const puzzles = resolveDailyPuzzles(
      library,
      schedule,
      date
    );

    for (const game of GAME_TYPES) {
      onPart(game, puzzles[game]);
    }

    console.log(
      `[Puzzle Library] Loaded ${date}`,
      Object.fromEntries(
        GAME_TYPES.map(game => [
          game,
          schedule.dates[date][game]
        ])
      )
    );

  } catch (error) {
    console.error("[Puzzle Library] Loading failed:", error);

    for (const game of GAME_TYPES) {
      onPart(game, null);
    }
  }
}
