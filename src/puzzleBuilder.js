import {
  BLOCKED_IDS, BLOCKED_TERMS, ERAS, FOCUS_DEPTS, FOCUS_QUERIES,
  HERO_QUERIES, MYSTERIES, ODDITY_SETS, LABEL_QUERIES, REVIEW_TERMS
} from "./data.js";
import { dayNumber, rngFor, shuffled } from "./daily.js";

const SEARCH = "https://collectionapi.metmuseum.org/public/collection/v1.1/search";
const OBJECT = "https://collectionapi.metmuseum.org/public/collection/v1/objects";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Space all Met API requests out to avoid triggering bot protection.
let requestQueue = Promise.resolve();

function queueRequest(task) {
  const next = requestQueue.then(async () => {
    await sleep(750);
    return task();
  });

  requestQueue = next.catch(() => { });
  return next;
}

const blocked = item => {
  if (BLOCKED_IDS.some(id => String(id) === String(item.objectID))) return true;
  const haystack = [item.title, item.objectName, item.classification, item.medium, item.creditLine].filter(Boolean).join(" ").toLowerCase();
  return BLOCKED_TERMS.some(term => haystack.includes(term.toLowerCase()));
};
const normalize = item => ({
  id: String(item.objectID), title: item.title || item.objectName || "Untitled object",
  image: item.primaryImageSmall || item.primaryImage || "", imageLarge: item.primaryImage || item.primaryImageSmall || "",
  date: item.objectDate || "Date unknown", year: Number.isFinite(item.objectBeginDate) ? item.objectBeginDate : null,
  yearEnd: Number.isFinite(item.objectEndDate) ? item.objectEndDate : (Number.isFinite(item.objectBeginDate) ? item.objectBeginDate : null),
  medium: item.medium || item.classification || "", culture: item.culture || item.country || "",
  department: item.department || "", artist: item.artistDisplayName || "",
  url: item.objectURL || `https://www.metmuseum.org/art/collection/search/${item.objectID}`,
  credit: item.creditLine || "", isPublicDomain: item.isPublicDomain === true,
  accessionNumber: item.accessionNumber || "", dimensions: item.dimensions || "", objectName: item.objectName || "",
  classification: item.classification || "", departmentId: item.departmentId ?? null,
  era: null
});

async function fetchJSON(url, retries = 3) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await queueRequest(async () => {
        const response = await fetch(url, {
          headers: {
            Accept: "application/json",
            "User-Agent": "TheDailyCollection/1.0 (local puzzle generator)"
          }
        });

        if (response.status === 403) {
          throw new Error(
            "MET_API_BLOCKED: Met API returned 403. Generation paused."
          );
        }

        if (response.status === 429 || response.status >= 500) {
          throw new Error(`MET_API_RETRY: HTTP ${response.status}`);
        }

        if (!response.ok) {
          throw new Error(`Met API returned ${response.status}`);
        }

        return response.json();
      });
    } catch (error) {
      lastError = error;

      if (
        error.message.includes("MET_API_BLOCKED") ||
        (error.message.startsWith("Met API returned") &&
          !error.message.includes("MET_API_RETRY"))
      ) {
        throw error;
      }

      if (attempt < retries) {
        const delay = Math.min(30000, 2000 * (2 ** attempt));
        console.warn(`Met request failed. Retrying in ${delay / 1000}s.`);
        await sleep(delay);
      }
    }
  }

  throw lastError;
}
async function searchIDs({ q, departmentId, limit = 80 }) {
  const url = new URL(SEARCH);

  url.searchParams.set("q", q);
  url.searchParams.set("hasImages", "true");
  url.searchParams.set("isPublicDomain", "true");
  url.searchParams.set("limit", String(limit));

  if (departmentId) {
    url.searchParams.set("departmentId", String(departmentId));
  }

  const data = await fetchJSON(url.toString());

  return Array.isArray(data.objectIDs)
    ? data.objectIDs
    : [];
}
async function getObject(id) {
  const data = await fetchJSON(`${OBJECT}/${id}`);

  return normalize(data);
}
function hasWords(text, words) {
  const hay = String(text || "").toLowerCase();
  return words.some(word => new RegExp(`(^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i").test(hay));
}
async function candidates(
  query,
  { departmentId, limit = 36, accept = () => true } = {}
) {
  const ids = await searchIDs({ q: query, departmentId });

  const unique = [
    ...new Set(ids)
  ]
    .filter(id => !BLOCKED_IDS.some(
      blockedId => String(blockedId) === String(id)
    ))
    .slice(0, limit * 2);

  const found = [];

  for (let i = 0; i < unique.length && found.length < limit; i++) {
    const id = unique[i];

    try {
      const item = await getObject(id);

      if (
        item.image &&
        item.isPublicDomain &&
        !blocked(item) &&
        accept(item)
      ) {
        found.push(item);
      }
    } catch (error) {
      if (error.message.includes("MET_API_BLOCKED")) {
        throw error;
      }

      if (error.message.includes("404")) {
        console.warn(`Met object ${id} no longer available. Skipping.`);
        continue;
      }

      console.warn("Skipping Met record", id, error);
    }
  }

  return found;
}
function pick(items, seed) { return items.length ? items[Math.floor(rngFor(seed)() * items.length)] : null; }

async function buildSequence(key) {
  const selected = [];
  const eraOrder = shuffled(ERAS, rngFor(`${key}:era-order`));
  for (const era of eraOrder) {
    const items = await candidates(era.q, { limit: 14, accept: o => o.year !== null && o.yearEnd !== null && Math.abs(o.yearEnd - o.year) <= era.span && o.year >= era.from && o.yearEnd <= era.to });
    const item = pick(items.filter(o => !selected.some(s => s.id === o.id) && selected.every(s => (o.year >= s.year ? o.year - (s.yearEnd ?? s.year) : s.year - (o.yearEnd ?? o.year)) >= 100)), `${key}:${era.label}`);
    if (item) selected.push({ ...item, era: era.label });
    if (selected.length === 4) break;
  }
  return selected.length === 4 ? selected.sort((a, b) => a.year - b.year) : null;
}

async function buildMystery(key) {
  const mystery = MYSTERIES[Math.abs(dayNumber(key)) % MYSTERIES.length];
  const items = await candidates(mystery.query, { limit: 10, accept: o => hasWords(`${o.title} ${o.medium} ${o.department}`, mystery.match) });
  const item = pick(items, `${key}:mystery:${mystery.answer}`);
  if (!item) return null;
  return { answer: mystery.answer, clues: mystery.clues, detail: mystery.detail, choices: mystery.choices, item };
}

async function buildOddity(key) {
  const set = ODDITY_SETS[Math.abs(dayNumber(key)) % ODDITY_SETS.length];
  const [common, odd] = await Promise.all([
    candidates(set.common.q, { limit: 10, accept: o => hasWords(o.medium, [set.common.medium]) }),
    candidates(set.odd.q, { limit: 8, accept: o => hasWords(o.medium, [set.odd.medium]) })
  ]);
  const oddItem = pick(odd.filter(o => !common.some(c => c.id === o.id)), `${key}:odd`);
  const commonItems = shuffled(common.filter(o => o.id !== oddItem?.id), rngFor(`${key}:common`)).slice(0, 3);
  if (!oddItem || commonItems.length < 3) return null;
  const items = shuffled([...commonItems, oddItem], rngFor(`${key}:odd-order`));
  return { items, oddId: oddItem.id, commonLabel: set.common.label, oddLabel: set.odd.label };
}

async function buildFocus(key) {
  const query = FOCUS_QUERIES[Math.abs(dayNumber(key)) % FOCUS_QUERIES.length];
  const dept = FOCUS_DEPTS[Math.abs(dayNumber(key)) % FOCUS_DEPTS.length];
  const found = await candidates(query, { departmentId: dept, limit: 12, accept: o => !!o.title && !!o.image });
  if (found.length < 4) return null;
  const target = pick(found, `${key}:focus-target`);
  const distractors = shuffled(found.filter(o => o.id !== target.id && o.title !== target.title), rngFor(`${key}:focus-options`)).slice(0, 3);
  if (distractors.length < 3) return null;
  return { target, options: shuffled([target.title, ...distractors.map(o => o.title)], rngFor(`${key}:focus-choice`)), fx: 50, fy: 50 };
}


async function buildLabel(key) {
  const query = LABEL_QUERIES[Math.abs(dayNumber(key)) % LABEL_QUERIES.length];
  const found = await candidates(query, { limit: 28, accept: o => !!o.title && !!o.date && o.date !== "Date unknown" && !!o.medium && !!o.department });
  if (found.length < 4) return null;
  const target = pick(found, `${key}:label-target`);
  const fields = ["date", "medium", "department", "artist"];
  const usable = fields.filter(field => !!target[field] && (field !== "date" || target[field] !== "Date unknown") && found.filter(o => o.id !== target.id && !!o[field] && o[field] !== "Date unknown" && o[field] !== target[field]).length >= 3);
  if (!usable.length) return null;
  const field = pick(usable, `${key}:label-field`);
  const distractors = shuffled(found.filter(o => o.id !== target.id && o[field] && o[field] !== target[field]), rngFor(`${key}:label-options`))
    .map(o => o[field]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
  if (distractors.length < 3) return null;
  const labels = { date: "Date", medium: "Medium", department: "Department", artist: "Artist / maker" };
  return {
    target, field, fieldLabel: labels[field], correct: target[field], options: shuffled([target[field], ...distractors], rngFor(`${key}:label-choice`)),
    prompt: `Which ${labels[field].toLowerCase()} value matches the museum's record?`,
    explanation: `The Met record lists ${target[field]} for ${labels[field].toLowerCase()}.`
  };
}

async function buildHero(key) {
  const query = HERO_QUERIES[Math.abs(dayNumber(key)) % HERO_QUERIES.length];
  const items = await candidates(query, { limit: 10 });
  return pick(items, `${key}:hero`);
}


export const PART_DEFS = [
  ["hero", buildHero, v => !!v?.image],
  ["sequence", buildSequence, v => Array.isArray(v) && v.length === 4 && v.every(o => !!o?.id && !!o?.image && Number.isFinite(o.year))],
  ["mystery", buildMystery, v => !!v?.answer && !!v?.item?.image && Array.isArray(v.clues) && v.clues.length >= 3],
  ["oddity", buildOddity, v => Array.isArray(v?.items) && v.items.length === 4 && !!v.oddId && v.items.every(o => !!o.image)],
  ["focus", buildFocus, v => !!v?.target?.image && Array.isArray(v.options) && v.options.length === 4],
  ["label", buildLabel, v => !!v?.target?.id && !!v?.field && !!v?.correct && Array.isArray(v.options) && v.options.length === 4]
];

// Build one individual game instead of rebuilding the entire day.
export async function buildPart(key, partName) {
  const definition = PART_DEFS.find(([name]) => name === partName);

  if (!definition) {
    throw new Error(`Unknown puzzle part: ${partName}`);
  }

  const [, load, complete] = definition;

  // Try the original date first, followed by alternate date-based
  // selections to rotate through the existing curated queries.
  const offsets = [0, 1, -1, 2, -2, 3, -3, 7, -7];

  for (const offset of offsets) {
    const attemptDate = new Date(`${key}T12:00:00Z`);
    attemptDate.setUTCDate(attemptDate.getUTCDate() + offset);

    const attemptKey = attemptDate.toISOString().slice(0, 10);

    try {
      console.log(
        offset === 0
          ? `    Trying original ${partName} selection...`
          : `    Trying alternate ${partName} selection (${attemptKey})...`
      );

      const value = await load(attemptKey);

      if (complete(value)) {
        if (offset !== 0) {
          console.log(
            `    SUCCESS: ${partName} recovered using alternate selection ${attemptKey}`
          );
        }

        return value;
      }
    } catch (error) {
      // Do not continue hammering the Met API if access is blocked.
      if (
        error.message?.includes("MET_API_BLOCKED") ||
        error.message?.includes("403")
      ) {
        throw error;
      }

      console.error(
        `    ${partName} attempt ${attemptKey} failed: ${error.message}`
      );
    }
  }

  console.log(
    `    All selection strategies exhausted for ${partName}.`
  );

  return null;
}


// Generate contextual review flags for an individual game.
export function reviewFlagsForPart(partName, part) {
  const objects =
    partName === "sequence" ? part :
      partName === "oddity" ? part.items :
        partName === "mystery" ? [part.item] :
          partName === "focus" ? [part.target] :
            partName === "label" ? [part.target] :
              partName === "hero" ? [part] : [];

  const flags = [];

  for (const object of objects.filter(Boolean)) {
    const text = [
      object.title,
      object.medium,
      object.culture,
      object.classification,
      object.credit
    ].filter(Boolean).join(" ").toLowerCase();

    if (REVIEW_TERMS.some(term => text.includes(term))) {
      flags.push({
        part: partName,
        objectID: object.id,
        title: object.title,
        reason: "Cultural/contextual review term matched"
      });
    }

    if (
      partName === "mystery" &&
      ["SHABTI", "SCARAB", "STELA"].includes(part.answer)
    ) {
      flags.push({
        part: partName,
        objectID: object.id,
        title: object.title,
        reason: "Curated puzzle topic requires contextual review"
      });
    }
  }

  return flags;
}

export async function buildDay(key) {
  const parts = {};

  for (const [name, load, complete] of PART_DEFS) {
    const value = await load(key);

    if (complete(value)) {
      parts[name] = value;
    }
  }

  const reviewQueue = [];

  for (const [partName, part] of Object.entries(parts)) {
    reviewQueue.push(...reviewFlagsForPart(partName, part));
  }

  return {
    date: key,
    generatedAt: new Date().toISOString(),
    source: "The Metropolitan Museum of Art Open Access API",
    parts,
    reviewQueue
  };
}
