import type { Track } from "@music/providers";
import { adoptPreferences, subscribeToPreferences } from "@/hooks/usePreferences";
import { getFollowSnapshot, parseFollows, replaceFollows, subscribeToFollows } from "./follows";
import {
  emptyLibrary,
  getLibrarySnapshot,
  type LibraryState,
  parseLibrary,
  replaceLibrary,
  subscribeToLibrary,
} from "./library";
import { readPreferences } from "./preferences";

/**
 * Cross-device sync for the things an account owns: the library, the artists
 * followed and the app settings. Recently played, stats and the queue stay on
 * the device they happened on.
 *
 * Sign-in merges instead of choosing a side: this browser's copy joins the
 * account's copy, the union is adopted locally and written back once.
 */
const DEBOUNCE_MS = 900;

function trackKey(track: Track): string {
  return `${track.provider}:${track.id}`;
}

function mergeTracks(first: Track[], second: Track[]): Track[] {
  const seen = new Set<string>();
  const merged: Track[] = [];

  for (const track of [...first, ...second]) {
    const key = trackKey(track);

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    merged.push(track);
  }

  return merged;
}

function mergeLibrary(remote: LibraryState, local: LibraryState): LibraryState {
  const playlists = new Map(local.playlists.map((playlist) => [playlist.id, playlist]));

  for (const remotePlaylist of remote.playlists) {
    const localPlaylist = playlists.get(remotePlaylist.id);

    playlists.set(
      remotePlaylist.id,
      localPlaylist
        ? { ...remotePlaylist, tracks: mergeTracks(localPlaylist.tracks, remotePlaylist.tracks) }
        : remotePlaylist,
    );
  }

  return {
    liked: mergeTracks(local.liked, remote.liked),
    playlists: [...playlists.values()],
  };
}

async function put(path: string, body: unknown): Promise<void> {
  const response = await fetch(path, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}`);
  }
}

async function readJson<T>(response: Response): Promise<T | null> {
  return (await response.json().catch(() => null)) as T | null;
}

const ACCOUNT_KEY = "rheoson-account";

/**
 * Set only after a successful pull, so it means "this browser holds an account
 * copy the server already has". A browser whose first sync never happened has
 * no flag and keeps its data when it signs out.
 */
function markSynced(): void {
  try {
    window.localStorage.setItem(ACCOUNT_KEY, "1");
  } catch {
    // No storage: clearing on sign-out is skipped, nothing else breaks.
  }
}

/**
 * Signing out drops the account's copy so the next person on this device does
 * not inherit someone else's library. A guest with no account data is untouched.
 */
export function clearSyncedData(): void {
  try {
    if (window.localStorage.getItem(ACCOUNT_KEY) === null) {
      return;
    }

    window.localStorage.removeItem(ACCOUNT_KEY);
  } catch {
    return;
  }

  replaceLibrary(emptyLibrary);
  replaceFollows([]);
}

export function startCloudSync(): () => void {
  let stopped = false;
  let hydrated = false;
  let hydrating: Promise<boolean> | null = null;
  let timer: number | null = null;

  /**
   * Pull the account's copy and fold this browser into it. Either every read
   * succeeds or nothing is adopted and nothing is written: a partial pull
   * followed by a push would replace the resource that did not load with this
   * device's stale copy. Failed attempts retry on the next change or reconnect.
   */
  const hydrate = (): Promise<boolean> => {
    if (!hydrating) {
      hydrating = (async (): Promise<boolean> => {
        try {
          const [libraryResponse, followsResponse, preferencesResponse] = await Promise.all([
            fetch("/api/sync/library", { cache: "no-store" }),
            fetch("/api/sync/follows", { cache: "no-store" }),
            fetch("/api/sync/preferences", { cache: "no-store" }),
          ]);

          if (stopped) {
            return false;
          }

          if (!libraryResponse.ok || !followsResponse.ok || !preferencesResponse.ok) {
            return false;
          }

          const library = await readJson<{ library?: unknown }>(libraryResponse);
          const follows = await readJson<{ follows?: unknown }>(followsResponse);
          const preferences = await readJson<{ preferences?: unknown }>(preferencesResponse);

          replaceLibrary(mergeLibrary(parseLibrary(library?.library), getLibrarySnapshot()));
          replaceFollows([...getFollowSnapshot(), ...parseFollows(follows?.follows)]);

          if (preferences?.preferences) {
            adoptPreferences(preferences.preferences);
          }

          hydrated = true;
          markSynced();

          return true;
        } catch {
          return false;
        } finally {
          hydrating = null;
        }
      })();
    }

    return hydrating;
  };

  const push = async (): Promise<void> => {
    if (stopped) {
      return;
    }

    if (!hydrated && !(await hydrate())) {
      return;
    }

    if (stopped) {
      return;
    }

    try {
      await Promise.all([
        put("/api/sync/library", { library: getLibrarySnapshot() }),
        put("/api/sync/follows", { follows: getFollowSnapshot() }),
        put("/api/sync/preferences", { preferences: readPreferences() }),
      ]);
    } catch {
      /* Offline or a failed write: the next change or reconnect tries again. */
    }
  };

  const schedule = (): void => {
    if (stopped) {
      return;
    }

    if (timer !== null) {
      window.clearTimeout(timer);
    }

    timer = window.setTimeout(() => {
      timer = null;
      void push();
    }, DEBOUNCE_MS);
  };

  const unsubscribers = [
    subscribeToLibrary(schedule),
    subscribeToFollows(schedule),
    subscribeToPreferences(schedule),
  ];

  const onOnline = () => schedule();

  window.addEventListener("online", onOnline);

  // The first push hydrates and then writes the union back, in that order.
  void push();

  return () => {
    stopped = true;

    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }

    window.removeEventListener("online", onOnline);

    for (const off of unsubscribers) {
      off();
    }
  };
}
