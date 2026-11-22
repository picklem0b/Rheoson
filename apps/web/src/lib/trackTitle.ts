import type { Track } from "@music/providers";

/**
 * Open catalogues carry their own upload metadata, not a release sheet. A track
 * can arrive as "Sally_Sossa_-_Star_Song_ft_Lil_Durk_Lyrics_Wave_Classic" — an
 * upload title, not a song title. These helpers read the song out of that
 * string so the interface, the lyrics lookup and the now-playing panel all show
 * the release the way the artist named it.
 */

/* Words that end up at the tail of an upload title and mean nothing about the
   song. Only trailing runs are removed, so "Classic Man" keeps its word. */
const TRAILING_NOISE = [
  "official music video",
  "official video",
  "official audio",
  "official visualizer",
  "music video",
  "lyric video",
  "lyrics video",
  "lyric",
  "lyrics",
  "visualizer",
  "audio",
  "video",
  "wave classic",
  "wave",
  "classic",
  "remastered version",
  "remastered",
  "remaster",
  "hd",
  "hq",
  "4k",
  "8k",
  "explicit",
  "clean version",
  "clean",
  "prod by",
  "produced by",
];

const BRACKETED_NOISE =
  /\s*[([{]\s*(?:official[^)\]}]*|lyrics?|lyric video|music video|audio|visualizer|hd|hq|4k|explicit|clean|remaster(?:ed)?)\s*[)\]}]/gi;

const FEATURING = /\s*[([{]?\s*\b(?:ft\.?|feat\.?|featuring)\s+([^)\]}]+?)\s*[)\]}?]?\s*$/i;

const ARTIST_SUFFIX = /\s*[-–—]\s*(?:topic|vevo|official(?: artist)?|music)\s*$/i;

function collapse(value: string): string {
  return value
    .replace(/[_\u00a0]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s*([,;])\s*/g, "$1 ")
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripTrailingNoise(value: string): string {
  let current = value.trim();
  let changed = true;

  while (changed) {
    changed = false;

    /* A dangling separator goes before the phrase it introduced. */
    current = current.replace(/[\s\-–—:·,|/]+$/g, "").trim();

    for (const phrase of TRAILING_NOISE) {
      const pattern = new RegExp(
        `(?:[\\s\\-–—:·,|/]+|\\b)${escapeRegExp(phrase)}[\\s)\\]}]*$`,
        "i",
      );
      const next = current.replace(pattern, "").trim();

      if (next !== current && next.length >= 3) {
        current = next;
        changed = true;
      }
    }
  }

  return current.replace(/[\s\-–—:·,|/]+$/g, "").trim();
}

/** Read the song title out of an upload title, keeping featured artists. */
export function cleanTitle(raw: string, artist = ""): string {
  if (!raw.trim()) {
    return raw.trim();
  }

  let value = collapse(raw);

  /* "Artist - Title" where the leading half is the artist we already know. */
  const split = value.split(/\s+[-–—]\s+/);

  if (split.length > 1 && artist.trim()) {
    const head = split[0]?.toLowerCase() ?? "";
    const wanted = artist.trim().toLowerCase();

    if (head && (wanted.includes(head) || head.includes(wanted) || head === wanted)) {
      value = split.slice(1).join(" - ");
    }
  }

  value = value.replace(BRACKETED_NOISE, " ").trim();

  /* "Star Song ft Lil Durk" is the release "Star Song (feat. Lil Durk)". */
  const featuring = value.match(FEATURING);

  if (featuring?.[1]) {
    const guest = stripTrailingNoise(collapse(featuring[1]))
      .replace(/[)\]}]+$/g, "")
      .trim();

    value = value.replace(FEATURING, "").trim();

    if (guest) {
      value = `${value} (feat. ${guest})`;
    }
  }

  value = stripTrailingNoise(value);

  /* A trailing "feat." with nothing after it is an upload artefact. */
  value = value.replace(/\s*[([{]?\s*\b(?:ft\.?|feat\.?|featuring)\s*$/i, "").trim();

  return collapse(value) || collapse(raw);
}

/** "Sally Sossa - Topic" is the artist Sally Sossa, not a different act. */
export function cleanArtistName(raw: string): string {
  if (!raw.trim()) {
    return raw.trim();
  }

  return collapse(raw.replace(ARTIST_SUFFIX, "").replace(/\s*&\s*/g, " & "));
}

/** A song is the same song whoever hosts it: case, punctuation and guests drop. */
export function songKey(title: string, artist: string): string {
  return `${title} ${artist}`
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/\b(?:ft|feat|featuring)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function displayTitle(track: Pick<Track, "title" | "artist">): string {
  return cleanTitle(track.title, track.artist);
}

export function displayArtist(track: Pick<Track, "artist">): string {
  return cleanArtistName(track.artist);
}

/** What the lyrics services should be asked for — never the upload title. */
export function lyricsQuery(track: Pick<Track, "title" | "artist">): {
  artist: string;
  title: string;
} {
  return { artist: displayArtist(track), title: displayTitle(track) };
}
