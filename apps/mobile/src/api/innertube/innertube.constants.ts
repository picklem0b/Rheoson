/**
 * Static InnerTube endpoints, public web keys, client versions, browse IDs,
 * search filters, limits, and small ID helpers.
 * Public web keys are used first; fallbacks keep requests working when the
 * web config cannot be scraped.
 */
export const YOUTUBE_MUSIC_ORIGIN = 'https://music.youtube.com';
export const SUGGEST_API_URLS = [
  'https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=',
  'https://suggestqueries-clients6.youtube.com/complete/search?client=firefox&ds=yt&q=',
] as const;
export const YOUTUBE_ORIGIN = 'https://www.youtube.com';
export const MUSIC_API = `${YOUTUBE_MUSIC_ORIGIN}/youtubei/v1`;
export const YOUTUBE_API = `${YOUTUBE_ORIGIN}/youtubei/v1`;

export const WEB_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0';
export const FALLBACK_WEB_KEY = 'AIzaSyC9XL3ZjWddXya6X74dJoCTL-WEYFDNX30';
export const FALLBACK_WEB_VERSION = '1.20260707.12.00';
export const YOUTUBE_WEB_KEY = 'AIzaSyAO_FJ2SlqAz8GlBg1fA54p0wDE7Xk80mU';
export const YOUTUBE_WEB_VERSION = '2.20261011.05.00';

export const SONG_SEARCH_FILTER = 'EgWKAQIIAWoKEAkQBRAKEAMQBA==';
export const VIDEO_SEARCH_FILTER = 'EgWKAQIQAWoKEAkQBRAKEAMQBA==';
export const ARTIST_SEARCH_FILTER = 'EgWKAQIgAWoKEAkQBRAKEAMQBA==';
export const ALBUM_SEARCH_FILTER = 'EgWKAQIYAWoKEAkQBRAKEAMQBA==';
export const PLAYLIST_SEARCH_FILTER = 'Eg-KAQwIABAAGAAgACgB';

export const YT_HOME_BROWSE_ID = 'FEmusic_home';
export const YT_LIKED_BROWSE_ID = 'VLLM';
export const YT_HISTORY_BROWSE_ID = 'FEmusic_history';
export const LIBRARY_PLAYLISTS_BROWSE_ID = 'FEmusic_liked_playlists';
export const YT_CHARTS_BROWSE_ID = 'FEmusic_charts';
export const YT_LIKED_VIDEOS_BROWSE_ID = 'FEmusic_liked_videos';
export const MAX_CONTINUATION_PAGES = 600;
export const SEARCH_REQUEST_TIMEOUT_MS = 10_000;
export const CONFIG_REQUEST_TIMEOUT_MS = 6_000;
export const RELATED_REQUEST_TIMEOUT_MS = 8_000;

export const CONSENT_COOKIES =
  'CONSENT=YES+cb.20210328-17-p0.en+FX+100; SOCS=CAISEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg';

export const CLIENT_IDS: Record<string, string> = {
  WEB: '1',
  MWEB: '2',
  ANDROID: '3',
  IOS: '5',
  TVHTML5: '7',
  ANDROID_CREATOR: '14',
  IOS_CREATOR: '15',
  ANDROID_KIDS: '18',
  ANDROID_MUSIC: '21',
  IOS_MUSIC: '26',
  ANDROID_VR: '28',
  ANDROID_TESTSUITE: '30',
  WEB_EMBEDDED_PLAYER: '56',
  WEB_CREATOR: '62',
  WEB_REMIX: '67',
  TVHTML5_SIMPLY: '75',
  WEB_KIDS: '76',
  TVHTML5_SIMPLY_EMBEDDED_PLAYER: '85',
  IOS_PRODUCER: '92',
  VISIONOS: '101',
};

/** Extracts a playlist ID from a URL or raw value. */
export function extractPlaylistId(input: string): string {
  const clean = input.trim();
  if (clean.includes('list=')) {
    return clean.split('list=')[1]?.split('&')[0]?.split('#')[0] ?? '';
  }
  if (clean.includes('playlist/')) {
    return clean.split('playlist/')[1]?.split('?')[0]?.split('/')[0] ?? '';
  }
  return clean;
}

/** Adds the VL playlist prefix once; already-prefixed IDs pass through. */
export function playlistBrowseId(rawId: string): string {
  if (
    rawId.startsWith('VL') ||
    rawId.startsWith('FE') ||
    rawId.startsWith('MPRE') ||
    rawId.startsWith('UC')
  ) {
    return rawId;
  }
  return `VL${rawId}`;
}

/** Checks that a visitor data token is long enough and uses only allowed URL-safe characters. */
export function isValidVisitorData(token: string | null | undefined): token is string {
  if (!token || !token.trim()) {
    return false;
  }
  if (token.length < 15) {
    return false;
  }
  return /^[A-Za-z0-9+/=\-_%~]+$/.test(token);
}
