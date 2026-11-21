export const APP_NAME = "Rheoson";
export const APP_TAGLINE = "A free player for the open catalogue.";
export const APP_VERSION = "0.1.0";
export const APP_DESCRIPTION =
  "Rheoson is a free player for the open music catalogue: no account, no ads, no paywall, with a reels-style Discover feed.";

/** Formats seconds as m:ss, or h:mm:ss for anything over an hour. */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "0:00";
  }

  const seconds = Math.floor(totalSeconds % 60);
  const minutes = Math.floor((totalSeconds / 60) % 60);
  const hours = Math.floor(totalSeconds / 3600);
  const paddedSeconds = seconds.toString().padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${paddedSeconds}`;
  }

  return `${minutes}:${paddedSeconds}`;
}

/** Joins class names, skipping falsy values. */
export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
