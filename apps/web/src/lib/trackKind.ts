import type { Track } from "@music/providers";

export type TrackKind = "song" | "beat" | "instrumental" | "interlude" | "mix";

export type TrackFormat = {
  id: TrackKind;
  /** The word shown on the chip. */
  label: string;
  /** Why it earned the label, for the chip's title attribute. */
  reason: string;
};

const shapes: Record<TrackKind, { label: string; reason: string }> = {
  song: { label: "Song", reason: "Written song with vocals" },
  beat: { label: "Beat", reason: "Instrumental beat, the kind made to rap over" },
  instrumental: { label: "Instrumental", reason: "No vocal line: a loop, bed or sketch" },
  interlude: { label: "Interlude", reason: "A short linking piece" },
  mix: { label: "Mix", reason: "Continuous mix or DJ set" },
};

const MIX = /\b(megamix|dj\s?set|continuous mix|mixed set|mixtape|live set)\b/;
const INTERLUDE = /\b(interlude|skit|freestyle|intro|outro|epilogue|prologue)\b/;
const BEAT = /\b(type beat|beats?|prod\.|prod by|produced by|beat tape)\b/;
const INSTRUMENTAL =
  /\b(instrumental|ambient|drone|noise|soundscape|sound design|field recording|loop|stems?|patch|texture)\b/;
const QUIET_GENRES = /(ambient|experimental|noise|drone|soundtrack|spoken|field recording)/;

/**
 * A catalogue this open carries songs, beats, voice notes and straight-up
 * noise under the same shape. Rather than pretend they are all songs, each one
 * is read from its own title, genre and length and given the word that fits.
 */
export function trackKind(track: Track): TrackFormat {
  const words = `${track.title} ${track.genre ?? ""}`.toLowerCase();

  if (MIX.test(words)) {
    return { id: "mix", ...shapes.mix };
  }

  if (INTERLUDE.test(words) || track.durationSeconds < 50) {
    return { id: "interlude", ...shapes.interlude };
  }

  if (BEAT.test(words)) {
    return { id: "beat", ...shapes.beat };
  }

  if (INSTRUMENTAL.test(words) || QUIET_GENRES.test((track.genre ?? "").toLowerCase())) {
    return { id: "instrumental", ...shapes.instrumental };
  }

  return { id: "song", ...shapes.song };
}
