const STORAGE_KEY = "rheoson-hidden-tracks";
const LIMIT = 200;

let snapshot: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export const emptyHiddenTracks: string[] = [];

export function getHiddenSnapshot(): string[] {
  if (!snapshot) {
    snapshot = read();
  }

  return snapshot;
}

export function subscribeToHidden(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function write(next: string[]): void {
  snapshot = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The in-memory list still hides for this session.
    }
  }

  for (const listener of listeners) {
    listener();
  }
}

export function hideTrack(trackId: string): void {
  const current = getHiddenSnapshot();

  if (current.includes(trackId)) {
    return;
  }

  write([trackId, ...current].slice(0, LIMIT));
}

export function unhideTrack(trackId: string): void {
  write(getHiddenSnapshot().filter((id) => id !== trackId));
}

export function clearHiddenTracks(): void {
  write([]);
}
