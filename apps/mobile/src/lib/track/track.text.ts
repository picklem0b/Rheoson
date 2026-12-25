/**
 * Text normalization for track titles and artist lines from YouTube Music.
 * Removes channel noise such as Topic and VEVO suffixes, detects stat text
 * (plays, subscribers, durations), splits featured artists safely, and builds
 * keys for scrobbling and discovery.
 */
const TOPIC_SUFFIX = /\s*-\s*topic$/i;
const VEVO_SUFFIX = /\s*vevo$/i;
const TITLE_SUFFIX =
  /\s*[\(\[](?:official\s*(?:music\s*)?video|official\s*audio|visualizer|audio|lyric\s*video|lyrics|hd|4k|remastered|hq)[\)\]]/i;
const EXTRA_TITLE_SUFFIX =
  /\s*[\(\[](?:feat\.?|ft\.?|featuring|with|explicit|clean|live|acoustic|version|edit|mix|remaster(?:ed)?|radio\s*edit|mono|stereo)[^\)\]]*[\)\]]/i;
const DASH_REMASTER_SUFFIX = /\s+-\s+(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?$/i;
const COLLAPSE_SPACES = /\s+/g;

const SEPARATOR_REGEX =
  /(?:\s*,\s*|\s*&\s*|\s*;\s*|\s*\/\s*|\s*\+\s*|\s+(?:ft\.?|feat\.?|featuring|with|and|x|X)\s+)/i;

const BAND_NAMES = [
  'Earth, Wind & Fire',
  'Earth, Wind and Fire',
  'Tyler, The Creator',
  'Crosby, Stills, Nash & Young',
  'Crosby, Stills & Nash',
  'Simon & Garfunkel',
  'Hall & Oates',
  'Florence + the Machine',
  'Mumford & Sons',
  'Kool & the Gang',
  'Sly & the Family Stone',
  'AC/DC',
  "Guns N' Roses",
  'Of Monsters and Men',
  'Brooks & Dunn',
  'Bob Marley & The Wailers',
  'Echo & the Bunnymen',
  'Huey Lewis and the News',
  'Hootie & the Blowfish',
  'Years & Years',
  'Coheed and Cambria',
];

const BAND_PATTERN = new RegExp(
  `(${BAND_NAMES.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'gi',
);
const BAND_PLACEHOLDER = /\u0000(\d+)\u0000/g;

const STAT_PATTERN =
  /^[\d.,\s]+(?:(?:mln|mil|mn|ml)|[kKmMbBtT])?\s*(?:monthly\s+)?(?:plays?|views?|streams?|listens?|listeners?|scrobbles?|tracks?|songs?|subscribers?|followers?|fans?)$/i;
const NUMBER_PREFIX = /^[\d.,\s]+(?:(?:mln|mil|mn|ml)|[kKmMbBtT])?$/;
const DURATION_PATTERN = /^\d{1,3}:\d{2}(?::\d{2})?$/;
const YEAR_PATTERN = /^(19|20)\d{2}$/;
const TRACK_LABEL_PATTERN =
  /^(?:side\s+[a-z\d]+\s*[•·\-–]?\s*)?(?:track|song|part|no\.?|n°|#)\s*\d+\s*$/i;

const LOCALIZED_STAT_WORDS = [
  'riproduzion',
  'visualizzazion',
  'ascoltator',
  'iscritt',
  'reproduccion',
  'visualizacion',
  'oyentes',
  'suscriptor',
  'seguidor',
  'reproduç',
  'reproduc',
  'visualizaç',
  'visualizac',
  'ouvintes',
  'inscritos',
  'wiedergabe',
  'aufruf',
  'hörer',
  'abonnent',
  'weergave',
  'keer bekeken',
  'abonnee',
  'luisteraar',
  'wyświetle',
  'wyswietle',
  'odsłon',
  'odslon',
  'słuchacz',
  'subskrybent',
  'просмотр',
  'прослушиван',
  'подписчик',
  'слушател',
  'görüntüle',
  'goruntule',
  'dinlenme',
  'abone',
  'takipçi',
  'pemutaran',
  'tayangan',
  'pendengar',
  'pelanggan',
  '回再生',
  '回視聴',
  '再生回数',
  '회 재생',
  '조회수',
  '次播放',
  '次观看',
  '播放次数',
  'बार सुना',
  'व्यूज़',
];

export function normalizeTrackText(value: string): string {
  return value.trim().replace(COLLAPSE_SPACES, ' ');
}

/** Detects localized play, view, listener, subscriber, duration, and year labels. */
export function isPlayCountOrStat(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) {
    return false;
  }
  const normalized = raw
    .trim()
    .replace(/\u00a0/g, ' ')
    .replace(/\u202f/g, ' ')
    .replace(/\u2009/g, ' ')
    .replace(COLLAPSE_SPACES, ' ')
    .trim()
    .replace(/^[•·\-–—,]+|[•·\-–—,]+$/g, '')
    .trim();
  if (!normalized) {
    return false;
  }
  if (STAT_PATTERN.test(normalized) || TRACK_LABEL_PATTERN.test(normalized)) {
    return true;
  }
  const lower = normalized.toLowerCase();
  const hasStatWord =
    lower.includes('play') ||
    lower.includes('view') ||
    lower.includes('stream') ||
    lower.includes('listen') ||
    lower.includes('scrobbl') ||
    lower.includes('subscrib') ||
    lower.includes('follow') ||
    lower.includes('monthly') ||
    lower.includes('lecture') ||
    lower.includes(' vue') ||
    lower.includes('écoute') ||
    lower.includes('abonné') ||
    lower.includes(' fan') ||
    lower === 'fans' ||
    lower.endsWith(' fans') ||
    lower.endsWith(' songs') ||
    lower.endsWith(' song') ||
    lower.endsWith(' tracks') ||
    lower.endsWith(' track');
  if (hasStatWord) {
    if (/^\d/.test(normalized)) {
      return true;
    }
    const withoutLastWord = normalized
      .slice(0, Math.max(0, normalized.lastIndexOf(' ')))
      .trim()
      .replace(/ly$/i, '')
      .trim();
    if (withoutLastWord) {
      const lowerWithout = lower;
      const prefixCandidate =
        lowerWithout.endsWith('listeners') ||
        lowerWithout.endsWith('listener') ||
        lowerWithout.endsWith('listens') ||
        lowerWithout.endsWith('listen')
          ? withoutLastWord.replace(/monthly$/i, '').trim()
          : withoutLastWord;
      if (NUMBER_PREFIX.test(prefixCandidate)) {
        return true;
      }
      if (
        /^\d/.test(prefixCandidate) &&
        prefixCandidate.split(/[ \u00a0]/).some((part) => /^\d/.test(part))
      ) {
        return true;
      }
    } else if (
      lower.includes('monthly') ||
      lower.includes('listen') ||
      lower.includes('subscrib') ||
      lower.includes('follow')
    ) {
      return true;
    }
  }
  if (/\d/.test(normalized) && LOCALIZED_STAT_WORDS.some((word) => lower.includes(word))) {
    return true;
  }
  if (DURATION_PATTERN.test(normalized) || YEAR_PATTERN.test(normalized)) {
    return true;
  }
  return false;
}

/** Splits featured artists while keeping known band names such as Earth, Wind & Fire intact. */
export function splitArtists(rawArtist: string | null | undefined): string[] {
  if (!rawArtist || !rawArtist.trim()) {
    return [];
  }
  if (isPlayCountOrStat(rawArtist)) {
    return [];
  }
  const trimmed = rawArtist.trim();
  const bands: string[] = [];
  const masked = trimmed.replace(BAND_PATTERN, (match) => {
    bands.push(match);
    return `\u0000${bands.length - 1}\u0000`;
  });
  const parts = masked
    .split(SEPARATOR_REGEX)
    .map((part) => part.trim().replace(/^[,&/;]+|[,&/;]+$/g, '').trim())
    .map((part) =>
      part.replace(BAND_PLACEHOLDER, (_match, index: string) => bands[Number(index)] ?? ''),
    )
    .filter((part) => part.length > 0 && !isPlayCountOrStat(part));
  const unique = Array.from(new Set(parts));
  return unique.length > 0 ? unique : [trimmed];
}

export function primaryArtist(rawArtist: string | null | undefined): string {
  return splitArtists(rawArtist)[0] ?? '';
}

/** Removes Topic/VEVO channel suffixes and video-title tags before scrobbling or storing. */
export function cleanScrobbleMetadata(title: string, artist: string): {
  title: string;
  artist: string;
} {
  let cleanArtist = artist.trim().replace(TOPIC_SUFFIX, '').replace(VEVO_SUFFIX, '').trim();
  if (isPlayCountOrStat(cleanArtist)) {
    cleanArtist = '';
  }
  const cleanTitle = title.trim().replace(TITLE_SUFFIX, '').trim();
  return {
    title: cleanTitle || title,
    artist: cleanArtist || artist,
  };
}

/** Builds a loose title|artist key for matching the same song across discovery sources. */
export function normalizedDiscoveryKey(title: string, artist: string): string {
  const cleaned = cleanScrobbleMetadata(title, artist);
  const stripped = cleaned.title
    .replace(EXTRA_TITLE_SUFFIX, '')
    .replace(DASH_REMASTER_SUFFIX, '')
    .trim();
  const titlePart = (stripped || cleaned.title).replace(COLLAPSE_SPACES, ' ').toLowerCase();
  const primary = primaryArtist(cleaned.artist) || cleaned.artist;
  const artistPart = primary.trim().replace(COLLAPSE_SPACES, ' ').toLowerCase();
  return `${titlePart}|${artistPart}`;
}

/** Builds a cleaned lowercase key for history and play statistics rows. */
export function listeningTrackKey(title: string, artist: string): string {
  const cleaned = cleanScrobbleMetadata(title, artist);
  return `${cleaned.title.trim()}|${cleaned.artist.trim()}`.toLowerCase();
}
