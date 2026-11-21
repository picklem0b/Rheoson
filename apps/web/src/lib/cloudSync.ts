import type { Track } from "@music/providers";
import { adoptPreferences, subscribeToPreferences } from "@/hooks/usePreferences";
import { getFollowSnapshot, parseFollows, replaceFollows, subscribeToFollows } from "./follows";
import {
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
  await fetch(path, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function readJson<T>(response: Response): Promise<T | null> {
  return (await response.json().catch(() => null)) as T | null;
}

export function startCloudSync(): () => void {
  let stopped = false;
  let ready = false;
  let timer: number | null = null;

  const push = async (): Promise<void> => {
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
      /* Offline: the next change or reload pushes again. */
    }
  };

  const schedule = (): void => {
    if (!ready || stopped) {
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

  void (async () => {
    try {
      const [libraryResponse, followsResponse, preferencesResponse] = await Promise.all([
        fetch("/api/sync/library", { cache: "no-store" }),
        fetch("/api/sync/follows", { cache: "no-store" }),
        fetch("/api/sync/preferences", { cache: "no-store" }),
      ]);

      if (stopped) {
        return;
      }

      if (libraryResponse.ok) {
        const payload = await readJson<{ library?: unknown }>(libraryResponse);

        replaceLibrary(mergeLibrary(parseLibrary(payload?.library), getLibrarySnapshot()));
      }

      if (followsResponse.ok) {
        const payload = await readJson<{ follows?: unknown }>(followsResponse);

        replaceFollows([...getFollowSnapshot(), ...parseFollows(payload?.follows)]);
      }

      if (preferencesResponse.ok) {
        const payload = await readJson<{ preferences?: unknown }>(preferencesResponse);

        if (payload?.preferences) {
          adoptPreferences(payload.preferences);
        }
      }

      ready = true;
      await push();
    } catch {
      ready = true;
    }
  })();

  return () => {
    stopped = true;

    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }

    for (const off of unsubscribers) {
      off();
    }
  };
}
