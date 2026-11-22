import type { Track } from "@music/providers";

import { readPreferences } from "./preferences";

/**
 * A share always lands inside Rheoson. Handing someone an Audius page for a
 * track they were listening to here loses the player, the queue and the app, so
 * the link opens the catalogue search for that song instead.
 */
export function trackShareUrl(track: Track): string {
  const origin = typeof window === "undefined" ? "https://rheoson.app" : window.location.origin;

  return `${origin}/search?q=${encodeURIComponent(`${track.title} ${track.artist}`)}`;
}

/** Open the OS share sheet, or copy the link when there is none. */
export async function shareTrack(track: Track): Promise<"shared" | "copied"> {
  const url = trackShareUrl(track);
  /* Quiet links carry no title, so the sheet cannot announce what is playing. */
  const payload = readPreferences().quietShareLinks
    ? { url }
    : { title: track.title, text: `${track.title} by ${track.artist} on Rheoson`, url };

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share(payload);

      return "shared";
    } catch {
      // A dismissed sheet is not a failure worth reporting; fall through to copy.
    }
  }

  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // Clipboard permissions can be denied; the caller shows nothing rather than lying.
  }

  return "copied";
}
