import type { Track } from "@music/providers";

/**
 * Lock-screen, headphone and hardware media keys for the one audio element.
 * The browser reports what is playing; every action it can send is routed
 * straight back into the player store, so the on-screen controls and the
 * system ones never disagree.
 */
type MediaControls = {
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  seekBy: (seconds: number) => void;
  stop: () => void;
};

type MediaState = {
  track: Track | null;
  playingId: string | null;
};

let controls: MediaControls | null = null;
let handlersRegistered = false;
let metadataFor: string | null = null;

function session(): MediaSession | null {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return null;
  }

  return navigator.mediaSession;
}

/** Some actions are unsupported per browser and throw: one bad one must not stop the rest. */
function setHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null): void {
  const mediaSession = session();

  if (!mediaSession) {
    return;
  }

  try {
    mediaSession.setActionHandler(action, handler);
  } catch {
    // This browser does not know that action.
  }
}

function registerHandlers(): void {
  setHandler("play", () => controls?.play());
  setHandler("pause", () => controls?.pause());
  setHandler("stop", () => controls?.stop());
  setHandler("previoustrack", () => controls?.previous());
  setHandler("nexttrack", () => controls?.next());
  setHandler("seekbackward", (details) => controls?.seekBy(-(details.seekOffset ?? 10)));
  setHandler("seekforward", (details) => controls?.seekBy(details.seekOffset ?? 10));
  setHandler("seekto", (details) => {
    if (typeof details.seekTime === "number") {
      controls?.seek(details.seekTime);
    }
  });
}

export function applyMediaSession(state: MediaState, mediaControls: MediaControls): void {
  const mediaSession = session();

  if (!mediaSession) {
    return;
  }

  controls = mediaControls;

  if (!handlersRegistered) {
    registerHandlers();
    handlersRegistered = true;
  }

  const { track } = state;

  if (!track) {
    metadataFor = null;
    mediaSession.metadata = null;
    mediaSession.playbackState = "none";

    return;
  }

  /* Rebuilding metadata on every state change made lock screens flicker. */
  if (metadataFor !== track.id) {
    metadataFor = track.id;
    mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: track.artworkUrl
        ? [{ src: track.artworkUrl, sizes: "512x512", type: "image/jpeg" }]
        : [],
    });
  }

  mediaSession.playbackState = state.playingId ? "playing" : "paused";
}

/** The scrubber on a lock screen, kept in step with the element. */
export function applyMediaSessionPosition(position: number, duration: number, rate = 1): void {
  const mediaSession = session();

  if (!mediaSession?.setPositionState) {
    return;
  }

  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) {
    return;
  }

  try {
    mediaSession.setPositionState({
      duration,
      position: Math.min(Math.max(0, position), duration),
      playbackRate: Math.min(2, Math.max(0.5, rate)),
    });
  } catch {
    // A stale position during a source swap is not worth surfacing.
  }
}
