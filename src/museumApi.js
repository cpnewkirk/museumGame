import { dayNumber, prevKey, rngFor, shuffled, todayKey } from "./daily.js";

export { dayNumber, prevKey, rngFor, shuffled, todayKey };

const PARTS = ["hero", "sequence", "mystery", "oddity", "focus", "label"];

const PLAYABLE = {
  hero: value => !!value?.image,
  sequence: value => Array.isArray(value) && value.length === 4 && value.every(object => !!object?.id && !!object?.image && Number.isFinite(object.year)),
  mystery: value => !!value?.answer && !!value?.item?.image && Array.isArray(value.clues) && value.clues.length >= 3,
  oddity: value => Array.isArray(value?.items) && value.items.length === 4 && !!value.oddId && value.items.every(object => !!object.image),
  focus: value => !!value?.target?.image && Array.isArray(value.options) && value.options.length === 4,
  label: value => !!value?.target?.id && !!value?.field && !!value?.correct && Array.isArray(value.options) && value.options.length === 4
};

// Load the reviewed daily file. The browser does not call The Met.
export async function loadDaily(onPart, { force = false } = {}) {
  const key = todayKey();
  let day = null;

  try {
    const response = await fetch(`${import.meta.env.BASE_URL}/puzzles/${key}.json`, { cache: force ? "reload" : "default" });
    if (!response.ok) throw new Error(`Puzzle file returned ${response.status}`);
    day = await response.json();
  } catch (error) {
    console.error(`Could not load the published puzzle for ${key}:`, error);
  }

  for (const name of PARTS) {
    const value = day?.parts?.[name];
    onPart(name, value && PLAYABLE[name](value) ? value : null);
  }
}
