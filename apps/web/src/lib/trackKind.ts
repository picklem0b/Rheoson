import type { Track } from "@music/providers";

export type TrackKind =
  | "song"
  | "beat"
  | "instrumental"
  | "interlude"
  | "mix"
  | "live"
  | "remix"
  | "acapella";

export type TrackFormat = {
  id: TrackKind;
  /** The word shown on the chip. */
  label: string;
  /** Why it earned the label, for the chip's title attribute. */
  reason: string;
};

const shapes: Record<TrackKind, { label: string; reason: string }> = {
  song: { label: "Song", reason: "A song with vocals" },
  beat: { label: "Beats", reason: "An instrumental beat" },
  instrumental: { label: "Instrumental", reason: "No vocal line: a loop, bed or sketch" },
  interlude: { label: "Interlude", reason: "A short linking piece" },
  mix: { label: "Mix", reason: "Continuous mix or DJ set" },
  live: { label: "Live", reason: "Recorded in front of an audience" },
  remix: { label: "Remix", reason: "Another artist's version of the track" },
  acapella: { label: "Acapella", reason: "Vocals on their own, no beat" },
};

/* Only a deliberate marker earns a label. A word that merely contains "beat"
   ("Heartbeat", "Beatles") is not a beat, a hip-hop genre is not a beat, and a
   plain listing is a song until its own title says otherwise. */
const MIX =
  /\b(megamix|dj\s?set|continuous mix|mixtape|live set|radio show|essential mix|mix(?:es)?)\b/;
/* "Original Mix", "Extended Mix" and friends are versions of a song, not a
   DJ set, so they are removed before the mix test. */
const VERSION_MIX =
  /\b(original|extended|club|dub|vocal|radio|instrumental|acoustic|bonus)\s+mix(?:es)?\b/g;
const INTERLUDE = /\b(interlude|skit|intro|outro|prologue|epilogue)\b/;
const ACAPELLA = /\b(acapella|a cappella|a capella|vocals only|vocal only|instrumental removed)\b/;
const REMIX = /\b(remix|remixed|bootleg|rework|vip mix|flip)\b/;
const LIVE = /\b(live at|live from|live in|unplugged|live version)\b|\(live\)|\[live\]/;
const BEAT =
  /\b(type beats?|beat tape|beats|beat|instrumental beats?)\b(?!\w)|\bprod\.?\b|\bproduced by\b/;
const INSTRUMENTAL =
  /\b(instrumental|ambient|drone|noise|soundscape|sound design|field recording|loop|stems?|karaoke|backing track)\b/;
const BEAT_GENRES = /\b(beats?|instrumentals?)\b/;
const INSTRUMENTAL_GENRES =
  /(ambient|experimental|noise|drone|soundtrack|classical|field recording)/;

/**
 * A catalogue this open carries songs, beats, voice notes and straight-up
 * noise under the same shape. Each listing is read from its own title, genre
 * and length and given the word that fits, so an instrumental is never sold as
 * a song and a song is never filed under beats.
 */
export function trackKind(track: Track): TrackFormat {
  const title = track.title.toLowerCase();
  const genre = (track.genre ?? "").toLowerCase();
  const words = `${title} ${genre}`;

  if (MIX.test(words.replace(VERSION_MIX, ""))) {
    return { id: "mix", ...shapes.mix };
  }

  if (INTERLUDE.test(title)) {
    return { id: "interlude", ...shapes.interlude };
  }

  if (ACAPELLA.test(words)) {
    return { id: "acapella", ...shapes.acapella };
  }

  if (REMIX.test(words)) {
    return { id: "remix", ...shapes.remix };
  }

  if (LIVE.test(words)) {
    return { id: "live", ...shapes.live };
  }

  if (BEAT.test(title) || BEAT_GENRES.test(genre)) {
    return { id: "beat", ...shapes.beat };
  }

  if (INSTRUMENTAL.test(words) || INSTRUMENTAL_GENRES.test(genre)) {
    return { id: "instrumental", ...shapes.instrumental };
  }

  if (track.durationSeconds > 0 && track.durationSeconds < 40) {
    return { id: "interlude", ...shapes.interlude };
  }

  return { id: "song", ...shapes.song };
}
