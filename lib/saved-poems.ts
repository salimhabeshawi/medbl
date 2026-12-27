/**
 * Poems kept on this device for offline reading, by the installed mobile app.
 *
 * They live in localStorage: nothing is sent to Medbl, and signing out does not
 * remove them. All functions are safe without storage (private windows) and with
 * damaged data. No "@/" imports, so `node --test` can load this file.
 */
export type SavedPoem = {
  id: string;
  number: number | null;
  /** Missing on copies saved before addresses had slugs. */
  slug?: string;
  title: string;
  body: string;
  poetNameAm: string;
  attributionStatus: string | null;
  savedAt: string;
};

export type SaveResult = "saved" | "full";

export const SAVED_POEMS_KEY = "medbl:saved-poems:v1";
const CHANGE_EVENT = "medbl:saved-poems-change";
const NONE: SavedPoem[] = [];

export function parseSavedPoems(raw: string | null): SavedPoem[] {
  if (!raw) return NONE;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return NONE;
    return value.filter(
      (item): item is SavedPoem =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.body === "string",
    );
  } catch {
    return NONE;
  }
}

// useSyncExternalStore needs the same array back until the data changes.
let cachedRaw: string | null = null;
let cachedPoems: SavedPoem[] = NONE;

export function readSavedPoems(): SavedPoem[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(SAVED_POEMS_KEY);
  } catch {
    // Storage is blocked: nothing can be saved here.
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPoems = parseSavedPoems(raw);
  }
  return cachedPoems;
}

function write(poems: SavedPoem[]): SaveResult {
  try {
    window.localStorage.setItem(SAVED_POEMS_KEY, JSON.stringify(poems));
  } catch {
    return "full";
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return "saved";
}

/** Newest first. Saving again replaces the copy and keeps its place. */
export function savePoem(poem: Omit<SavedPoem, "savedAt">): SaveResult {
  const poems = readSavedPoems();
  const existing = poems.findIndex((saved) => saved.id === poem.id);
  if (existing === -1) {
    return write([{ ...poem, savedAt: new Date().toISOString() }, ...poems]);
  }
  return write(
    poems.map((saved, index) =>
      index === existing ? { ...poem, savedAt: saved.savedAt } : saved,
    ),
  );
}

export function removeSavedPoem(id: string): void {
  write(readSavedPoems().filter((poem) => poem.id !== id));
}

/**
 * Applies what Medbl publishes today to the saved copies: corrections are
 * copied, and poems that were taken down are removed. `checkedIds` are the ids
 * that were asked for, so a poem saved during the request is left alone.
 * Returns how many poems were removed.
 */
export function refreshSavedPoems(
  checkedIds: string[],
  published: Omit<SavedPoem, "savedAt">[],
): number {
  const checked = new Set(checkedIds);
  const current = new Map(published.map((poem) => [poem.id, poem]));
  const poems = readSavedPoems();
  const next = poems
    .filter((poem) => !checked.has(poem.id) || current.has(poem.id))
    .map((poem) => ({ ...poem, ...current.get(poem.id) }));
  if (JSON.stringify(next) !== JSON.stringify(poems)) write(next);
  return poems.length - next.length;
}

export function subscribeToSavedPoems(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const noSavedPoems = () => NONE;
