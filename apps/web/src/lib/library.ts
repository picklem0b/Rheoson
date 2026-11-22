import type { Track } from "@music/providers";

const STORAGE_KEY = "rheoson-library";

export type Playlist = {
  id: string;
  name: string;
  tracks: Track[];
  createdAt: number;
};

export type LibraryState = {
  liked: Track[];
  playlists: Playlist[];
};

export const emptyLibrary: LibraryState = { liked: [], playlists: [] };

let snapshot: LibraryState | null = null;
const listeners = new Set<() => void>();

function isTrack(value: unknown): value is Track {
  if (!value || typeof value !== "object") {
    return false;
  }

  const track = value as Partial<Track>;

  return (
    typeof track.id === "string" &&
    typeof track.title === "string" &&
    typeof track.artist === "string" &&
    typeof track.durationSeconds === "number" &&
    (track.provider === "audius" ||
      track.provider === "jamendo" ||
      track.provider === "deezer" ||
      track.provider === "itunes")
  );
}

function isPlaylist(value: unknown): value is Playlist {
  if (!value || typeof value !== "object") {
    return false;
  }

  const playlist = value as Partial<Playlist>;

  return (
    typeof playlist.id === "string" &&
    typeof playlist.name === "string" &&
    typeof playlist.createdAt === "number" &&
    Array.isArray(playlist.tracks) &&
    playlist.tracks.every(isTrack)
  );
}

/** Validates a stored or synced library; junk entries are dropped, not trusted. */
export function parseLibrary(value: unknown): LibraryState {
  if (!value || typeof value !== "object") {
    return emptyLibrary;
  }

  const parsed = value as Partial<LibraryState>;

  return {
    liked: Array.isArray(parsed.liked) ? parsed.liked.filter(isTrack) : [],
    playlists: Array.isArray(parsed.playlists) ? parsed.playlists.filter(isPlaylist) : [],
  };
}

function readLibrary(): LibraryState {
  if (typeof window === "undefined") {
    return emptyLibrary;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return emptyLibrary;
    }

    const parsed = JSON.parse(raw) as Partial<LibraryState>;
    const liked = Array.isArray(parsed.liked) ? parsed.liked.filter(isTrack) : [];
    const playlists = Array.isArray(parsed.playlists) ? parsed.playlists.filter(isPlaylist) : [];

    return { liked, playlists };
  } catch {
    return emptyLibrary;
  }
}

export function getLibrarySnapshot(): LibraryState {
  if (!snapshot) {
    snapshot = readLibrary();
  }

  return snapshot;
}

export function subscribeToLibrary(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function emit(next: LibraryState): LibraryState {
  snapshot = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable; the in-memory snapshot still works.
    }
  }

  for (const listener of listeners) {
    listener();
  }

  return next;
}

function createPlaylistId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function toggleLikedTrack(track: Track): Track[] {
  const current = getLibrarySnapshot();
  const exists = current.liked.some((item) => item.id === track.id);
  const liked = exists
    ? current.liked.filter((item) => item.id !== track.id)
    : [track, ...current.liked];

  emit({ ...current, liked });

  return liked;
}

/** Adopt a library from the account instead of overwriting it with this device's copy. */
export function replaceLibrary(next: LibraryState): LibraryState {
  return emit(parseLibrary(next));
}

export function isTrackLiked(track: Track): boolean {
  return getLibrarySnapshot().liked.some((item) => item.id === track.id);
}

export function createPlaylist(name: string, tracks: Track[] = []): Playlist {
  const current = getLibrarySnapshot();
  const playlist: Playlist = {
    id: createPlaylistId(),
    name: name.trim() || "New playlist",
    tracks,
    createdAt: Date.now(),
  };

  emit({ ...current, playlists: [playlist, ...current.playlists] });

  return playlist;
}

export function renamePlaylist(playlistId: string, name: string): void {
  const current = getLibrarySnapshot();
  const next = name.trim().slice(0, 48);

  if (next.length === 0) {
    return;
  }

  emit({
    ...current,
    playlists: current.playlists.map((playlist) =>
      playlist.id === playlistId ? { ...playlist, name: next } : playlist,
    ),
  });
}

export function addTrackToPlaylist(playlistId: string, track: Track): boolean {
  const current = getLibrarySnapshot();
  let added = false;

  const playlists = current.playlists.map((playlist) => {
    if (playlist.id !== playlistId || playlist.tracks.some((item) => item.id === track.id)) {
      return playlist;
    }

    added = true;

    return { ...playlist, tracks: [...playlist.tracks, track] };
  });

  emit({ ...current, playlists });

  return added;
}

export function removeTrackFromPlaylist(playlistId: string, trackId: string): void {
  const current = getLibrarySnapshot();
  const playlists = current.playlists.map((playlist) =>
    playlist.id === playlistId
      ? { ...playlist, tracks: playlist.tracks.filter((track) => track.id !== trackId) }
      : playlist,
  );

  emit({ ...current, playlists });
}

export function deletePlaylist(playlistId: string): void {
  const current = getLibrarySnapshot();

  emit({
    ...current,
    playlists: current.playlists.filter((playlist) => playlist.id !== playlistId),
  });
}

/** Another tab changed the library: adopt it instead of serving stale state. */
export function syncLibraryFromStorage(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY) {
    return;
  }

  snapshot = readLibrary();

  for (const listener of listeners) {
    listener();
  }
}

/** 00hr 00min, exactly as the playlist and blend cards print it. */
export function formatPlaylistDuration(totalSeconds: number): string {
  const totalMinutes = Math.round(Math.max(0, totalSeconds) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}hr ${String(minutes).padStart(2, "0")}min`;
}

/** The genre labels a playlist has earned, from the tracks inside it. */
export function playlistGenres(tracks: Track[]): string[] {
  const seen = new Set<string>();

  for (const track of tracks) {
    const genre = track.genre?.trim();

    if (genre) {
      seen.add(genre);
    }
  }

  return [...seen];
}

/** A stable id so deep links to a local playlist survive a reload. */
export function findPlaylist(id: string): Playlist | undefined {
  return getLibrarySnapshot().playlists.find((playlist) => playlist.id === id);
}
