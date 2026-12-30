/**
 * Pure parsers that convert raw InnerTube renderers into Rheoson models.
 * They mirror the Android standalone parser quirks (artwork upgrades, artist
 * lines, shelf cards, playlist headers, and continuation tokens) and are
 * covered by recorded fixtures.
 */
import { isPlayCountOrStat } from '@/lib/track/track.text';
import type {
  HomeCardData,
  HomeChip,
  HomePlayAllButton,
  HomeShelf,
  HomeShelfItem,
  YouTubeMusicEntity,
  YouTubeMusicEntityKind,
  YouTubeMusicTrack,
  YouTubePlaylistSummary,
} from '@/types/music/music.types';

import {
  arrayField,
  asJsonObject,
  collectObjects,
  collectObjectsForKeys,
  findStringDeep,
  integerField,
  isJsonObject,
  isSuggestionItem,
  isSuggestionShelf,
  objField,
  objectArray,
  pageTypeToItemType,
  parsePageType,
  runsText,
  stringField,
  type JsonObject,
} from './innertube.json';

const COLUMN_BREAK_RUN: JsonObject = { text: ' • ' };
const YEAR_PATTERN = /^(19|20)\d{2}$/;

function firstText(node: unknown, key: string): string | null {
  return stringField(objField(node, key), 'simpleText') ?? stringField(node, key);
}

/** Converts m:ss or h:mm:ss to total seconds; rejects malformed strings. */
export function parseDuration(value: string): number | null {
  const parts = value
    .trim()
    .split(':')
    .map((part) => Number.parseInt(part, 10))
    .filter((part) => !Number.isNaN(part));
  if (parts.length < 2 || parts.length > 3) {
    return null;
  }
  if (value.split(':').length !== parts.length) {
    return null;
  }
  return parts.reduce((total, part) => total * 60 + part, 0);
}

/** Normalizes protocol-relative URLs and upgrades Google artwork to a 1200 px square crop. */
export function highResolutionArtwork(value: string): string {
  const url = value.startsWith('//') ? `https:${value}` : value;
  if (
    (url.includes('googleusercontent.com') || url.includes('ggpht.com')) &&
    url.includes('=')
  ) {
    return `${url.slice(0, url.lastIndexOf('='))}=w1200-h1200-l90-rj`;
  }
  return url;
}

/** Walks thumbnail renderers and returns the best artwork URL at high resolution. */
export function extractThumbnailsUrl(renderer: unknown): string | null {
  const root = asJsonObject(renderer);
  const thumbnailNode =
    (root ? (objField(root, 'thumbnail') ?? objField(root, 'thumbnailRenderer')) : null) ??
    renderer;
  const foundArrays: unknown[][] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) {
        walk(item);
      }
      return;
    }
    if (!isJsonObject(node)) {
      return;
    }
    const thumbnails = arrayField(node, 'thumbnails');
    if (thumbnails && thumbnails.length > 0) {
      foundArrays.push(thumbnails);
    }
    for (const child of Object.values(node)) {
      walk(child);
    }
  };
  walk(thumbnailNode);
  const bestArray = foundArrays.find((array) => array.length > 0);
  if (!bestArray) {
    return null;
  }
  const objects = objectArray(bestArray);
  const bestUrl =
    stringField(objects[objects.length - 1], 'url') ??
    stringField(objects[0], 'url');
  if (!bestUrl) {
    return null;
  }
  return highResolutionArtwork(bestUrl);
}

function isUsefulDetail(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.length > 0 && !['•', '·', 'Song', 'Video'].includes(trimmed)
  );
}

export function isLikelyArtistDetail(value: string): boolean {
  const trimmed = value.trim();
  if (!isUsefulDetail(trimmed)) {
    return false;
  }
  if (['album', 'single', 'ep', 'playlist'].includes(trimmed.toLowerCase())) {
    return false;
  }
  if (parseDuration(trimmed) != null || YEAR_PATTERN.test(trimmed)) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  const words = [
    ' view',
    ' views',
    ' song',
    ' play',
    ' plays',
    ' stream',
    ' track',
    ' listen',
    ' subscrib',
    ' follow',
    ' monthly',
    ' fan',
  ];
  if (words.some((word) => lower.includes(word))) {
    return false;
  }
  if (isPlayCountOrStat(trimmed)) {
    return false;
  }
  if (
    /^\d/.test(trimmed) &&
    ['listen', 'subscrib', 'follow', 'monthly', 'play', 'view', 'stream', 'scrobbl'].some(
      (word) => lower.includes(word),
    )
  ) {
    return false;
  }
  return true;
}

function isArtistRun(run: JsonObject): boolean {
  return (
    stringField(objField(objField(run, 'navigationEndpoint'), 'browseEndpoint'), 'browseId')?.startsWith(
      'UC',
    ) ?? false
  );
}

function isBylineSeparator(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === '•' || trimmed === '·';
}

export function extractArtistLine(runs: JsonObject[]): string | null {
  if (runs.length === 0) {
    return null;
  }
  const segments: JsonObject[][] = [[]];
  for (const run of runs) {
    const text = stringField(run, 'text') ?? '';
    if (isBylineSeparator(text)) {
      segments.push([]);
    } else {
      segments[segments.length - 1]?.push(run);
    }
  }
  const joined = (segment: JsonObject[]): string =>
    segment
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .replace(/\s+/g, ' ')
      .trim();

  for (const segment of segments) {
    if (segment.some(isArtistRun)) {
      const first = segment.findIndex(isArtistRun);
      const last = segment.length - 1 - [...segment].reverse().findIndex(isArtistRun);
      const line = joined(segment.slice(first, last + 1));
      if (isLikelyArtistDetail(line)) {
        return line;
      }
      const firstTextValue = stringField(segment[first], 'text')?.trim();
      if (firstTextValue) {
        return firstTextValue;
      }
    }
  }
  for (const segment of segments) {
    const line = joined(segment);
    if (isLikelyArtistDetail(line)) {
      return line;
    }
  }
  return null;
}

function extractAlbumMeta(runs: JsonObject[]): [string | null, string | null] {
  for (const run of runs) {
    const browseId = stringField(objField(objField(run, 'navigationEndpoint'), 'browseEndpoint'), 'browseId');
    if (!browseId?.startsWith('MPRE')) {
      continue;
    }
    const text = stringField(run, 'text')?.trim();
    return [text || null, browseId];
  }
  return [null, null];
}

function bylineRuns(node: unknown): JsonObject[] {
  return objectArray(arrayField(node, 'runs'));
}

function detailText(runs: JsonObject[]): string[] {
  return runs
    .map((run) => stringField(run, 'text')?.trim())
    .filter((text): text is string => Boolean(text));
}

function firstDuration(runs: JsonObject[]): number | null {
  for (const run of runs) {
    const text = stringField(run, 'text');
    if (text == null) {
      continue;
    }
    const duration = parseDuration(text);
    if (duration != null) {
      return duration;
    }
  }
  return null;
}

/** Finds the playable video ID from a renderer's navigation endpoints. */
export function directWatchVideoId(renderer: JsonObject): string | null {
  const overlay = objField(renderer, 'overlay') ?? objField(renderer, 'thumbnailOverlay');
  const overlayContent = objField(
    objField(overlay, 'musicItemThumbnailOverlayRenderer'),
    'content',
  );
  const flexColumns = objectArray(arrayField(renderer, 'flexColumns'));
  const flexRuns = objectArray(
    arrayField(
      objField(
        objField(flexColumns[0], 'musicResponsiveListItemFlexColumnRenderer'),
        'text',
      ),
      'runs',
    ),
  );
  return (
    stringField(objField(renderer, 'playlistItemData'), 'videoId') ??
    stringField(objField(objField(renderer, 'navigationEndpoint'), 'watchEndpoint'), 'videoId') ??
    stringField(
      objField(
        objField(objField(overlayContent, 'musicPlayButtonRenderer'), 'playNavigationEndpoint'),
        'watchEndpoint',
      ),
      'videoId',
    ) ??
    stringField(objField(objField(renderer, 'onTap'), 'watchEndpoint'), 'videoId') ??
    stringField(objField(objField(flexRuns[0], 'navigationEndpoint'), 'watchEndpoint'), 'videoId') ??
    stringField(objField(objField(renderer, 'doubleTapCommand'), 'watchEndpoint'), 'videoId')
  );
}

export function parseCardShelfSong(renderer: JsonObject): YouTubeMusicTrack | null {
  const titleRuns = objectArray(arrayField(objField(renderer, 'title'), 'runs'));
  const videoId =
    directWatchVideoId(renderer) ??
    stringField(objField(objField(titleRuns[0], 'navigationEndpoint'), 'watchEndpoint'), 'videoId') ??
    stringField(objField(objField(renderer, 'onTap'), 'watchEndpoint'), 'videoId') ??
    findStringDeep(renderer, 'videoId');
  if (!videoId) {
    return null;
  }
  const title =
    titleRuns
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim() || firstText(renderer, 'title')?.trim();
  if (!title) {
    return null;
  }
  const subRuns = objectArray(arrayField(objField(renderer, 'subtitle'), 'runs'));
  const artist = extractArtistLine(subRuns) ?? 'Unknown artist';
  const [album, albumBrowseId] = extractAlbumMeta(subRuns);
  const duration = firstDuration(subRuns);
  return {
    videoId,
    title,
    artist,
    album,
    artworkUrl: extractThumbnailsUrl(renderer),
    durationSeconds: duration,
    albumBrowseId,
  };
}

export function parseVideoRenderer(renderer: JsonObject): YouTubeMusicTrack | null {
  const videoId = stringField(renderer, 'videoId');
  if (!videoId) {
    return null;
  }
  const title =
    objectArray(arrayField(objField(renderer, 'title'), 'runs'))
      .map((run) => stringField(run, 'text') ?? '')
      .join('') ||
    firstText(renderer, 'title');
  if (!title) {
    return null;
  }
  const artist =
    extractArtistLine(bylineRuns(objField(renderer, 'ownerText'))) ??
    extractArtistLine(bylineRuns(objField(renderer, 'shortBylineText'))) ??
    'Unknown artist';
  const duration =
    parseDuration(stringField(objField(renderer, 'lengthText'), 'simpleText') ?? '') ??
    integerField(renderer, 'lengthSeconds');
  const thumbnails = objectArray(arrayField(objField(renderer, 'thumbnail'), 'thumbnails'));
  const artworkRaw = stringField(thumbnails[thumbnails.length - 1], 'url');
  return {
    videoId,
    title,
    artist,
    album: null,
    artworkUrl: artworkRaw ? highResolutionArtwork(artworkRaw) : null,
    durationSeconds: duration,
  };
}

export function parseTwoRowSong(renderer: JsonObject): YouTubeMusicTrack | null {
  const titleNode = objField(renderer, 'title');
  const titleRuns = objectArray(arrayField(titleNode, 'runs'));
  const videoId =
    directWatchVideoId(renderer) ??
    stringField(objField(objField(titleRuns[0], 'navigationEndpoint'), 'watchEndpoint'), 'videoId');
  if (!videoId) {
    return null;
  }
  const title =
    titleRuns
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim() || runsText(titleNode)?.trim();
  if (!title) {
    return null;
  }
  const details = objectArray(arrayField(objField(renderer, 'subtitle'), 'runs'));
  const artist = extractArtistLine(details) ?? 'Unknown artist';
  const [album, albumBrowseId] = extractAlbumMeta(details);
  const duration = firstDuration(details);
  let artwork =
    extractThumbnailsUrl(renderer) ??
    extractThumbnailsUrl(
      objField(
        objField(objField(renderer, 'thumbnailRenderer'), 'musicThumbnailRenderer'),
        'thumbnail',
      ) ?? objField(renderer, 'thumbnail'),
    );
  if (!artwork) {
    const raw = stringField(
      objectArray(
        arrayField(
          objField(
            objField(objField(renderer, 'thumbnailRenderer'), 'musicThumbnailRenderer'),
            'thumbnail',
          ),
          'thumbnails',
        ),
      ).slice(-1)[0],
      'url',
    );
    if (raw) {
      artwork = highResolutionArtwork(raw);
    }
  }
  return {
    videoId,
    title,
    artist,
    album,
    artworkUrl: artwork,
    durationSeconds: duration,
    albumBrowseId,
  };
}

export function parsePlaylistVideoRenderer(renderer: JsonObject): YouTubeMusicTrack | null {
  const videoId = stringField(renderer, 'videoId');
  if (!videoId) {
    return null;
  }
  const title =
    objectArray(arrayField(objField(renderer, 'title'), 'runs'))
      .map((run) => stringField(run, 'text') ?? '')
      .join('') || firstText(renderer, 'title');
  if (!title) {
    return null;
  }
  const artist =
    extractArtistLine(bylineRuns(objField(renderer, 'shortBylineText'))) ?? 'Unknown artist';
  const duration = integerField(renderer, 'lengthSeconds');
  const thumbnailUrl = stringField(
    objectArray(arrayField(objField(renderer, 'thumbnail'), 'thumbnails')).slice(-1)[0],
    'url',
  );
  return {
    videoId,
    title,
    artist,
    album: null,
    artworkUrl: thumbnailUrl ? highResolutionArtwork(thumbnailUrl) : extractThumbnailsUrl(renderer),
    durationSeconds: duration,
  };
}

export function parsePlaylistPanelSong(renderer: JsonObject): YouTubeMusicTrack | null {
  if (objField(renderer, 'unplayableText')) {
    return null;
  }
  const videoId =
    stringField(renderer, 'videoId') ??
    stringField(objField(objField(renderer, 'navigationEndpoint'), 'watchEndpoint'), 'videoId');
  if (!videoId) {
    return null;
  }
  const title =
    objectArray(arrayField(objField(renderer, 'title'), 'runs'))
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim() || firstText(renderer, 'title')?.trim();
  if (!title) {
    return null;
  }
  const detailRuns = objectArray(
    arrayField(objField(renderer, 'longBylineText') ?? objField(renderer, 'shortBylineText'), 'runs'),
  );
  const artist = extractArtistLine(detailRuns) ?? 'Unknown artist';
  const [album, albumBrowseId] = extractAlbumMeta(detailRuns);
  const duration = firstDuration(
    objectArray(arrayField(objField(renderer, 'lengthText'), 'runs')),
  );
  return {
    videoId,
    title,
    artist,
    album,
    artworkUrl: extractThumbnailsUrl(renderer),
    durationSeconds: duration,
    albumBrowseId,
  };
}

export function parseSong(renderer: JsonObject): YouTubeMusicTrack | null {
  if (isSuggestionItem(renderer)) {
    return null;
  }
  const videoId = directWatchVideoId(renderer) ?? findStringDeep(renderer, 'videoId');
  if (!videoId) {
    return null;
  }
  const columns = objectArray(arrayField(renderer, 'flexColumns'));
  const firstColumnText = objField(
    objField(columns[0], 'musicResponsiveListItemFlexColumnRenderer'),
    'text',
  );
  const titleRuns = objectArray(arrayField(firstColumnText, 'runs'));
  const title =
    titleRuns
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim() ||
    stringField(firstColumnText, 'simpleText')?.trim() ||
    objectArray(arrayField(objField(renderer, 'title'), 'runs'))
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim() ||
    firstText(renderer, 'title')?.trim();
  if (!title) {
    return null;
  }

  const detailRuns: JsonObject[] = [];
  for (let index = 1; index < columns.length; index += 1) {
    const column = objField(
      objField(columns[index], 'musicResponsiveListItemFlexColumnRenderer'),
      'text',
    );
    const runs = objectArray(arrayField(column, 'runs'));
    if (runs.length > 0) {
      detailRuns.push(...runs, COLUMN_BREAK_RUN);
    }
  }
  const fixedRuns = objectArray(arrayField(renderer, 'fixedColumns')).flatMap((column) =>
    objectArray(
      arrayField(
        objField(column, 'musicResponsiveListItemFixedColumnRenderer'),
        'text',
      ),
    ),
  );
  const allDetailRuns = [
    ...detailRuns,
    ...fixedRuns,
    ...objectArray(arrayField(objField(renderer, 'subtitle'), 'runs')),
  ];
  const artist = extractArtistLine(allDetailRuns) ?? 'Unknown artist';
  const [album, albumBrowseId] = extractAlbumMeta(allDetailRuns);
  const duration =
    firstDuration(allDetailRuns) ?? integerField(renderer, 'lengthSeconds');
  return {
    videoId,
    title,
    artist,
    album,
    artworkUrl: extractThumbnailsUrl(renderer),
    durationSeconds: duration,
    albumBrowseId,
  };
}

export function parseSongRenderers(root: unknown): YouTubeMusicTrack[] {
  const songs: YouTubeMusicTrack[] = [];
  for (const renderer of collectObjects(root, 'musicCardShelfRenderer')) {
    const song = parseCardShelfSong(renderer);
    if (song) {
      songs.push(song);
    }
  }
  for (const renderer of collectObjects(root, 'musicResponsiveListItemRenderer')) {
    if (isSuggestionItem(renderer)) {
      continue;
    }
    const song = parseSong(renderer);
    if (song) {
      songs.push(song);
    }
  }
  const twins = new Set<JsonObject>();
  for (const counterpart of collectObjects(root, 'counterpartRenderer')) {
    const twin = objField(counterpart, 'playlistPanelVideoRenderer');
    if (twin) {
      twins.add(twin);
    }
  }
  for (const renderer of collectObjects(root, 'playlistPanelVideoRenderer')) {
    if (twins.has(renderer)) {
      continue;
    }
    const song = parsePlaylistPanelSong(renderer);
    if (song) {
      songs.push(song);
    }
  }
  for (const renderer of collectObjects(root, 'playlistVideoRenderer')) {
    const song = parsePlaylistVideoRenderer(renderer);
    if (song) {
      songs.push(song);
    }
  }
  if (songs.length === 0) {
    const videos = [
      ...collectObjects(root, 'videoRenderer'),
      ...collectObjects(root, 'compactVideoRenderer'),
    ];
    for (const renderer of videos) {
      const song = parseVideoRenderer(renderer);
      if (song) {
        songs.push(song);
      }
    }
  }
  const seen = new Set<string>();
  const out: YouTubeMusicTrack[] = [];
  for (const song of songs) {
    if (!song.videoId || seen.has(song.videoId)) {
      continue;
    }
    seen.add(song.videoId);
    out.push(song);
  }
  return out;
}

export function parseHomeFeedSongs(root: unknown): YouTubeMusicTrack[] {
  const songs: YouTubeMusicTrack[] = [];
  for (const row of collectObjects(root, 'musicResponsiveListItemRenderer')) {
    if (directWatchVideoId(row) == null) {
      continue;
    }
    const song = parseSong(row);
    if (song) {
      songs.push(song);
    }
  }
  for (const renderer of collectObjects(root, 'musicTwoRowItemRenderer')) {
    const song = parseTwoRowSong(renderer);
    if (song) {
      songs.push(song);
    }
  }
  const seen = new Set<string>();
  return songs.filter((song) => {
    if (!song.videoId || seen.has(song.videoId)) {
      return false;
    }
    seen.add(song.videoId);
    return true;
  });
}

export function parseEntity(
  renderer: JsonObject,
  kind: YouTubeMusicEntityKind,
): YouTubeMusicEntity | null {
  const navigation = objField(objField(renderer, 'navigationEndpoint'), 'browseEndpoint');
  if (!navigation) {
    return null;
  }
  const browseId = stringField(navigation, 'browseId');
  if (!browseId) {
    return null;
  }
  if (kind === 'artist' && !browseId.startsWith('UC')) {
    return null;
  }
  if (
    kind === 'album' &&
    !['MPRE', 'VL', 'OLAK', 'PL'].some((prefix) => browseId.startsWith(prefix))
  ) {
    return null;
  }
  const columns = objectArray(arrayField(renderer, 'flexColumns'));
  const name = objectArray(
    arrayField(
      objField(objField(columns[0], 'musicResponsiveListItemFlexColumnRenderer'), 'text'),
      'runs',
    ),
  )
    .map((run) => stringField(run, 'text') ?? '')
    .join('')
    .trim();
  if (!name) {
    return null;
  }
  const details = objectArray(
    arrayField(
      objField(objField(columns[1], 'musicResponsiveListItemFlexColumnRenderer'), 'text'),
      'runs',
    ),
  );
  if (kind === 'album' && !browseId.startsWith('MPRE')) {
    const subtitleLower = detailText(details).join(' ').toLowerCase();
    const nameLower = name.toLowerCase();
    const isRelease =
      subtitleLower.includes('album') ||
      subtitleLower.includes('single') ||
      subtitleLower.includes('ep') ||
      subtitleLower.includes('disc') ||
      (subtitleLower.includes('playlist') &&
        (nameLower.includes('album') || nameLower.includes('ep')));
    if (!isRelease) {
      return null;
    }
  }
  const artist = kind === 'album' ? extractArtistLine(details) : null;
  const subtitle =
    detailText(details)
      .filter(
        (text) => !['•', '·', 'Artist', 'Album', 'EP', 'Single'].includes(text),
      )
      .join(' • ')
      .trim() || null;
  const thumbnailUrl = stringField(
    objectArray(
      arrayField(
        objField(objField(objField(renderer, 'thumbnail'), 'musicThumbnailRenderer'), 'thumbnail'),
        'thumbnails',
      ),
    ).slice(-1)[0],
    'url',
  );
  const artwork = thumbnailUrl
    ? highResolutionArtwork(thumbnailUrl.startsWith('//') ? `https:${thumbnailUrl}` : thumbnailUrl)
    : null;
  return {
    kind,
    name,
    artist,
    subtitle,
    browseId,
    playlistId: findStringDeep(renderer, 'playlistId'),
    artworkUrl: artwork,
  };
}

export function parseTwoRowEntity(
  renderer: JsonObject,
  kind: YouTubeMusicEntityKind,
): YouTubeMusicEntity | null {
  const titleRuns = objectArray(arrayField(objField(renderer, 'title'), 'runs'));
  const navigation =
    objField(objField(renderer, 'navigationEndpoint'), 'browseEndpoint') ??
    objField(objField(titleRuns[0], 'navigationEndpoint'), 'browseEndpoint');
  const browseId = stringField(navigation, 'browseId');
  if (!navigation || !browseId) {
    return null;
  }
  if (kind === 'artist' && !browseId.startsWith('UC')) {
    return null;
  }
  if (
    kind === 'album' &&
    !['MPRE', 'VL', 'OLAK', 'PL'].some((prefix) => browseId.startsWith(prefix))
  ) {
    return null;
  }
  const name =
    titleRuns
      .map((run) => stringField(run, 'text') ?? '')
      .join('') || runsText(objField(renderer, 'title')) || '';
  if (!name.trim()) {
    return null;
  }
  const subtitleRuns = objectArray(arrayField(objField(renderer, 'subtitle'), 'runs'));
  if (kind === 'album' && !browseId.startsWith('MPRE')) {
    const subtitleLower = detailText(subtitleRuns).join(' ').toLowerCase();
    const nameLower = name.toLowerCase();
    const isRelease =
      subtitleLower.includes('album') ||
      subtitleLower.includes('single') ||
      subtitleLower.includes('ep') ||
      subtitleLower.includes('disc') ||
      (subtitleLower.includes('playlist') &&
        (nameLower.includes('album') || nameLower.includes('ep')));
    if (!isRelease) {
      return null;
    }
  }
  const artist = kind === 'album' ? extractArtistLine(subtitleRuns) : null;
  const subtitle =
    detailText(subtitleRuns)
      .filter((text) => !['•', '·', 'Artist', 'Album', 'EP', 'Single'].includes(text))
      .join(' • ')
      .trim() || null;
  const thumbnailNode =
    objField(objField(objField(renderer, 'thumbnailRenderer'), 'musicThumbnailRenderer'), 'thumbnail') ??
    objField(renderer, 'thumbnail');
  const thumbs = objectArray(arrayField(thumbnailNode, 'thumbnails'));
  const rawUrl = stringField(thumbs[thumbs.length - 1], 'url');
  return {
    kind,
    name: name.trim(),
    artist: artist?.trim() ?? null,
    subtitle,
    browseId,
    playlistId: findStringDeep(renderer, 'playlistId'),
    artworkUrl: rawUrl
      ? highResolutionArtwork(rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl)
      : null,
  };
}

export function parseEntityRenderers(
  root: unknown,
  kind: YouTubeMusicEntityKind,
): YouTubeMusicEntity[] {
  const fromList = collectObjects(root, 'musicResponsiveListItemRenderer')
    .map((renderer) => parseEntity(renderer, kind))
    .filter((entity): entity is YouTubeMusicEntity => entity != null);
  const fromTwoRow = collectObjects(root, 'musicTwoRowItemRenderer')
    .map((renderer) => parseTwoRowEntity(renderer, kind))
    .filter((entity): entity is YouTubeMusicEntity => entity != null);
  const seen = new Set<string>();
  return [...fromList, ...fromTwoRow].filter((entity) => {
    if (seen.has(entity.browseId)) {
      return false;
    }
    seen.add(entity.browseId);
    return true;
  });
}

export function parsePlaylistRenderers(root: unknown): YouTubePlaylistSummary[] {
  const renderers = [
    ...collectObjects(root, 'musicResponsiveListItemRenderer'),
    ...collectObjects(root, 'musicTwoRowItemRenderer'),
    ...collectObjects(root, 'gridPlaylistRenderer'),
    ...collectObjects(root, 'musicGridItemRenderer'),
    ...collectObjects(root, 'playlistRenderer'),
  ];
  const out: YouTubePlaylistSummary[] = [];
  const seen = new Set<string>();
  for (const renderer of renderers) {
    const titleRuns = objectArray(arrayField(objField(renderer, 'title'), 'runs'));
    const overlayNav = objField(
      objField(
        objField(objField(renderer, 'thumbnailOverlay'), 'musicItemThumbnailOverlayRenderer'), 'content'),
        'musicPlayButtonRenderer',
      );
    const nav =
      objField(objField(renderer, 'navigationEndpoint'), 'browseEndpoint') ??
      objField(objField(titleRuns[0], 'navigationEndpoint'), 'browseEndpoint') ??
      objField(objField(overlayNav, 'playNavigationEndpoint'), 'watchEndpoint') ??
      objField(objField(renderer, 'onTap'), 'browseEndpoint');
    const rawBrowseId = stringField(nav, 'browseId') ?? stringField(nav, 'playlistId');
    if (!rawBrowseId) {
      continue;
    }
    const playlistId = rawBrowseId.startsWith('VL') ? rawBrowseId.slice(2) : rawBrowseId;
    if (!playlistId.startsWith('PL') && !playlistId.startsWith('RD')) {
      continue;
    }
    const title =
      objectArray(
        arrayField(
          objField(
            objField(objectArray(arrayField(renderer, 'flexColumns'))[0], 'musicResponsiveListItemFlexColumnRenderer'),
            'text',
          ),
          'runs',
        ),
      )
        .map((run) => stringField(run, 'text') ?? '')
        .join('') ||
      titleRuns.map((run) => stringField(run, 'text') ?? '').join('') ||
      firstText(renderer, 'title') ||
      '';
    if (!title) {
      continue;
    }
    const subtitleRuns = objectArray(
      arrayField(
        objField(
          objField(objectArray(arrayField(renderer, 'flexColumns'))[1], 'musicResponsiveListItemFlexColumnRenderer'),
          'text',
        ),
        'runs',
      ),
    );
    const fallbackSubtitleRuns =
      subtitleRuns.length > 0
        ? subtitleRuns
        : objectArray(arrayField(objField(renderer, 'subtitle'), 'runs'));
    let author: string | null = null;
    for (const run of fallbackSubtitleRuns) {
      const id = stringField(objField(objField(run, 'navigationEndpoint'), 'browseEndpoint'), 'browseId');
      if (id?.startsWith('UC')) {
        author = stringField(run, 'text');
        break;
      }
    }
    if (!author) {
      const firstTextRun = stringField(fallbackSubtitleRuns[0], 'text');
      author =
        firstTextRun && firstTextRun.toLowerCase() !== 'playlist' ? firstTextRun : null;
    }
    let trackCountText: string | null = null;
    for (const run of [...fallbackSubtitleRuns].reverse()) {
      const text = stringField(run, 'text');
      if (text && (text.toLowerCase().includes('song') || text.toLowerCase().includes('track'))) {
        trackCountText = text;
        break;
      }
    }
    if (seen.has(playlistId)) {
      continue;
    }
    seen.add(playlistId);
    out.push({
      id: playlistId,
      title: title.trim(),
      author: author?.trim() ?? null,
      trackCountText,
      artworkUrl: extractThumbnailsUrl(renderer),
    });
  }
  return out;
}

function parseItemCaption(item: JsonObject): string | null {
  const cardCaption =
    runsText(objField(item, 'subtitleDescription')) ?? runsText(objField(item, 'headline'));
  if (cardCaption?.trim()) {
    return cardCaption.trim();
  }
  const caption =
    runsText(objField(item, 'caption')) ?? runsText(objField(item, 'overline'));
  return caption?.trim() || null;
}

function collectThumbNodes(element: unknown, out: JsonObject[]): void {
  if (Array.isArray(element)) {
    for (const item of element) {
      collectThumbNodes(item, out);
    }
    return;
  }
  if (!isJsonObject(element)) {
    return;
  }
  if (arrayField(element, 'thumbnails') != null) {
    out.push(element);
  }
  for (const value of Object.values(element)) {
    collectThumbNodes(value, out);
  }
}

function parseCollageCovers(item: JsonObject, max: number = 4): string[] {
  const collage = objField(item, 'thumbnailCollageRenderer') ?? objField(item, 'collageRenderer');
  if (!collage) {
    return [];
  }
  const out: string[] = [];
  const nodes: JsonObject[] = [];
  collectThumbNodes(collage, nodes);
  for (const node of nodes) {
    const url = stringField(
      objectArray(arrayField(node, 'thumbnails')).slice(-1)[0],
      'url',
    );
    if (url) {
      out.push(url.startsWith('//') ? `https:${url}` : url);
      if (out.length >= max) {
        break;
      }
    }
  }
  return out;
}

function parsePreviewSongs(item: JsonObject, max: number = 3): YouTubeMusicTrack[] {
  let rows: JsonObject[] = [];
  for (const key of ['contents', 'items', 'songs', 'previewTracks']) {
    const array = arrayField(item, key);
    if (!array) {
      continue;
    }
    for (const entry of array) {
      const object = asJsonObject(entry);
      if (!object) {
        continue;
      }
      const row =
        objField(object, 'musicResponsiveListItemRenderer') ??
        objField(object, 'musicTwoRowItemRenderer');
      if (row) {
        rows.push(row);
      }
      if (rows.length >= max) {
        break;
      }
    }
    if (rows.length > 0) {
      break;
    }
  }
  return rows
    .map(parseSong)
    .filter((song): song is YouTubeMusicTrack => song != null)
    .slice(0, max);
}

export function parseHomeCardData(item: JsonObject): HomeCardData {
  const nav = objField(item, 'navigationEndpoint');
  const runs = objectArray(arrayField(objField(item, 'subtitle'), 'runs'));
  const authorNav = objField(runs[0], 'navigationEndpoint');
  const thumbs = objectArray(
    arrayField(
      objField(objField(objField(item, 'thumbnailRenderer'), 'musicThumbnailRenderer'), 'thumbnail'),
      'thumbnails',
    ) ??
      arrayField(
        objField(
          objField(objField(item, 'thumbnail'), 'musicThumbnailRenderer'),
          'thumbnail',
        ),
        'thumbnails',
      ) ??
      arrayField(objField(item, 'thumbnail'), 'thumbnails'),
  );
  const runTexts = runs
    .map((run) => stringField(run, 'text')?.trim())
    .filter((text): text is string => Boolean(text));
  let bestThumb = thumbs.find((thumb) => stringField(thumb, 'width') === '544');
  if (!bestThumb) {
    bestThumb = thumbs.reduce<JsonObject | undefined>((best, thumb) => {
      const width = integerField(thumb, 'width') ?? 0;
      const bestWidth = integerField(best, 'width') ?? 0;
      return width > bestWidth ? thumb : best;
    }, undefined);
  }
  return {
    isTwoRow: true,
    browseId: stringField(objField(nav, 'browseEndpoint'), 'browseId'),
    pageType: parsePageType(nav),
    firstSubtitleBrowseId: stringField(objField(authorNav, 'browseEndpoint'), 'browseId'),
    firstSubtitlePageType: parsePageType(authorNav),
    watchVideoId: stringField(objField(nav, 'watchEndpoint'), 'videoId'),
    viewsText: runTexts.find((text) => text.endsWith(' views')) ?? null,
    playsText: runTexts.find((text) => text.endsWith(' plays')) ?? null,
    largeArtworkUrl: stringField(bestThumb, 'url'),
  };
}

export function parseHomePlayAllButton(shelf: JsonObject): HomePlayAllButton | null {
  const button = objField(
    objField(
      objField(objField(shelf, 'header'), 'musicCarouselShelfBasicHeaderRenderer'),
      'moreContentButton',
    ),
    'buttonRenderer',
  );
  if (!button) {
    return null;
  }
  return {
    text: runsText(objField(button, 'text')),
    watchVideoId: stringField(objField(objField(button, 'navigationEndpoint'), 'watchEndpoint'), 'videoId'),
  };
}

function parseCarouselShelfHeaderFull(
  carouselRenderer: JsonObject,
): { title: string; subtitle: string | null; moreBrowseId: string | null } | null {
  const header =
    objField(objField(carouselRenderer, 'header'), 'musicCarouselShelfBasicHeaderRenderer') ??
    objField(objField(carouselRenderer, 'header'), 'musicShelfHeaderRenderer');
  if (!header) {
    return null;
  }
  const title = runsText(objField(header, 'title'));
  if (!title) {
    return null;
  }
  const subtitleNode = objField(header, 'strapline') ?? objField(header, 'subtitle');
  const subtitle = runsText(subtitleNode);
  const moreBrowseId = stringField(
    objField(
      objField(
        objField(objField(header, 'moreContentButton'), 'buttonRenderer'),
        'navigationEndpoint',
      ),
      'browseEndpoint',
    ),
    'browseId',
  )?.trim();
  return {
    title,
    subtitle,
    moreBrowseId: moreBrowseId || null,
  };
}


function parseMultiRowEpisodeItem(renderer: JsonObject): HomeShelfItem | null {
  const titleNode = objField(renderer, 'title');
  const titleRuns = objectArray(arrayField(titleNode, 'runs'));
  const videoId =
    directWatchVideoId(renderer) ??
    stringField(objField(objField(renderer, 'onTap'), 'watchEndpoint'), 'videoId') ??
    stringField(objField(objField(renderer, 'navigationEndpoint'), 'watchEndpoint'), 'videoId') ??
    stringField(
      objField(objField(objField(titleRuns[0], 'navigationEndpoint'), 'watchEndpoint'), 'videoId'),
      'videoId',
    ) ??
    findStringDeep(renderer, 'videoId');
  if (!videoId) {
    return null;
  }
  const title =
    titleRuns
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim() || runsText(titleNode)?.trim();
  if (!title) {
    return null;
  }
  const secondTitleRuns = objectArray(arrayField(objField(renderer, 'secondTitle'), 'runs'));
  const showName =
    secondTitleRuns
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim() || null;
  let showBrowseId: string | null = null;
  for (const run of secondTitleRuns) {
    const id = stringField(objField(objField(run, 'navigationEndpoint'), 'browseEndpoint'), 'browseId');
    if (id) {
      showBrowseId = id;
      break;
    }
  }
  if (!showBrowseId) {
    showBrowseId =
      stringField(objField(objField(renderer, 'navigationEndpoint'), 'browseEndpoint'), 'browseId') ??
      null;
  }
  const subtitleRuns = objectArray(arrayField(objField(renderer, 'subtitle'), 'runs'));
  const subtitle =
    subtitleRuns
      .map((run) => stringField(run, 'text'))
      .filter((text): text is string => typeof text === 'string' && text.trim() !== '•')
      .join(' • ')
      .trim() || null;
  const progressRenderer = objField(objField(renderer, 'playbackProgress'), 'musicPlaybackProgressRenderer');
  const progressText = (node: JsonObject | null): string | null => {
    const text = objectArray(arrayField(node, 'runs'))
      .map((run) => stringField(run, 'text'))
      .filter((value): value is string => typeof value === 'string' && value.trim() !== '•')
      .join(' ')
      .trim();
    return text || null;
  };
  const durationText =
    progressText(objField(progressRenderer, 'durationText')) ??
    progressText(objField(progressRenderer, 'playbackProgressText'));
  const pctRaw = stringField(progressRenderer, 'playbackProgressPercentage');
  const pct = pctRaw == null ? null : Number.parseFloat(pctRaw);
  let progressFraction: number | null = null;
  if (pct != null && !Number.isNaN(pct) && pct > 0) {
    progressFraction = pct > 1 ? Math.min(1, Math.max(0, pct / 100)) : Math.min(1, pct);
  }
  const thumbList = objectArray(
    arrayField(
      objField(
        objField(objField(renderer, 'thumbnail'), 'musicThumbnailRenderer'),
        'thumbnail',
      ),
      'thumbnails',
    ),
  )
    .map((thumb) => stringField(thumb, 'url'))
    .filter((url): url is string => Boolean(url));
  const allThumbs =
    thumbList.length > 0
      ? thumbList
      : collectObjects(renderer, 'thumbnails').flatMap((node) =>
          objectArray(arrayField(node, 'thumbnails'))
            .map((thumb) => stringField(thumb, 'url'))
            .filter((url): url is string => Boolean(url)),
        );
  const artworkUrl = allThumbs.slice(-1)[0] ?? extractThumbnailsUrl(renderer);
  return {
    kind: 'podcastEpisode',
    videoId,
    title,
    showName,
    showBrowseId,
    subtitle,
    durationText,
    progressFraction,
    artworkUrl,
    thumbnailUrls: allThumbs,
    aspectRatio: 'MUSIC_TWO_ROW_ITEM_THUMBNAIL_ASPECT_RATIO_RECTANGLE_16_9',
    itemType: 'podcast_episode',
    caption: null,
    cardData: null,
  };
}

export function parseCarouselShelf(carouselRenderer: JsonObject): HomeShelf | null {
  const header = parseCarouselShelfHeaderFull(carouselRenderer);
  if (!header) {
    return null;
  }
  const contents = arrayField(carouselRenderer, 'contents');
  if (!contents) {
    return null;
  }
  const items: HomeShelfItem[] = [];
  for (const contentElement of contents) {
    const contentObj = asJsonObject(contentElement);
    if (!contentObj) {
      continue;
    }
    const twoRow = objField(contentObj, 'musicTwoRowItemRenderer');
    if (twoRow) {
      const nav = objField(twoRow, 'navigationEndpoint');
      const aspectRatio = stringField(twoRow, 'aspectRatio');
      const pageType = parsePageType(nav);
      const extras = {
        aspectRatio,
        itemType: pageTypeToItemType(pageType),
        caption: parseItemCaption(twoRow),
        collageArtworkUrls: parseCollageCovers(twoRow),
        previewSongs: parsePreviewSongs(twoRow),
      };
      const cardData = parseHomeCardData(twoRow);
      const song = parseTwoRowSong(twoRow);
      if (song && song.videoId.trim()) {
        items.push({
          kind: 'track',
          track: song,
          aspectRatio: extras.aspectRatio,
          itemType: extras.itemType,
          caption: extras.caption,
          cardData,
        });
        continue;
      }
      const titleFirstRun = objectArray(arrayField(objField(twoRow, 'title'), 'runs'))[0];
      const navBrowse =
        objField(nav, 'browseEndpoint') ??
        objField(objField(titleFirstRun, 'navigationEndpoint'), 'browseEndpoint') ??
        objField(
          objField(
            objField(
              objField(
                objField(twoRow, 'thumbnailOverlay'),
                'musicItemThumbnailOverlayRenderer',
              ),
              'content',
            ),
            'musicPlayButtonRenderer',
          ),
          'playNavigationEndpoint',
        ) ??
        objField(objField(twoRow, 'onTap'), 'browseEndpoint');
      const browseId = stringField(navBrowse, 'browseId') ?? stringField(navBrowse, 'playlistId');
      if (!browseId || browseId.startsWith('UC')) {
        continue;
      }
      const itemTitle = runsText(objField(twoRow, 'title'));
      if (!itemTitle) {
        continue;
      }
      const subtitleRuns = objectArray(arrayField(objField(twoRow, 'subtitle'), 'runs'));
      let author: string | null = null;
      for (const run of subtitleRuns) {
        const id = stringField(objField(objField(run, 'navigationEndpoint'), 'browseEndpoint'), 'browseId');
        if (id?.startsWith('UC')) {
          author = stringField(run, 'text');
          break;
        }
      }
      if (!author) {
        const first = stringField(subtitleRuns[0], 'text');
        author = first && first.toLowerCase() !== 'playlist' ? first : null;
      }
      const artwork = extractThumbnailsUrl(twoRow);
      const browsePageType = stringField(
        objField(
          objField(objField(nav, 'browseEndpoint'), 'browseEndpointContextSupportedConfigs'),
          'browseEndpointContextMusicConfig',
        ),
        'pageType',
      );
      const isPodcastShow =
        browseId.startsWith('MPSP') ||
        browsePageType === 'MUSIC_PAGE_TYPE_PODCAST_SHOW_DETAIL_PAGE';
      if (isPodcastShow) {
        items.push({
          kind: 'podcastShow',
          browseId,
          title: itemTitle,
          author: author?.trim() ?? null,
          artworkUrl: artwork,
          aspectRatio: extras.aspectRatio ?? 'MUSIC_TWO_ROW_ITEM_THUMBNAIL_ASPECT_RATIO_SQUARE',
          itemType: 'podcast_show',
          caption: extras.caption,
          cardData,
        });
        continue;
      }
      const playlistId = browseId.startsWith('VL') ? browseId.slice(2) : browseId;
      let trackCountText: string | null = null;
      for (const run of subtitleRuns) {
        const text = stringField(run, 'text');
        if (text && (text.toLowerCase().includes('song') || text.toLowerCase().includes('track'))) {
          trackCountText = text;
        }
      }
      items.push({
        kind: 'playlist',
        playlist: {
          id: playlistId,
          title: itemTitle,
          author: author?.trim() ?? null,
          trackCountText,
          artworkUrl: artwork,
        },
        aspectRatio: extras.aspectRatio,
        itemType: extras.itemType ?? 'playlist',
        caption: extras.caption,
        collageArtworkUrls: extras.collageArtworkUrls,
        previewSongs: extras.previewSongs,
        cardData,
      });
      continue;
    }

    const multiRow = objField(contentObj, 'musicMultiRowListItemRenderer');
    if (multiRow) {
      const episode = parseMultiRowEpisodeItem(multiRow);
      if (episode) {
        items.push(episode);
        continue;
      }
    }

    const responsive = objField(contentObj, 'musicResponsiveListItemRenderer');
    if (responsive) {
      const song = parseSong(responsive);
      if (song && song.videoId.trim()) {
        items.push({ kind: 'track', track: song });
        continue;
      }
      const firstColRuns = objectArray(
        arrayField(
          objField(
            objField(
              objectArray(arrayField(responsive, 'flexColumns'))[0],
              'musicResponsiveListItemFlexColumnRenderer',
            ),
            'text',
          ),
          'runs',
        ),
      );
      const nav =
        objField(objField(firstColRuns[0], 'navigationEndpoint'), 'browseEndpoint') ??
        objField(objField(responsive, 'navigationEndpoint'), 'browseEndpoint');
      const browseId = stringField(nav, 'browseId') ?? stringField(nav, 'playlistId');
      if (!browseId || browseId.startsWith('UC')) {
        continue;
      }
      const playlistId = browseId.startsWith('VL') ? browseId.slice(2) : browseId;
      const itemTitle = firstColRuns
        .map((run) => stringField(run, 'text') ?? '')
        .join('')
        .trim();
      if (!itemTitle) {
        continue;
      }
      const subtitleRuns = objectArray(
        arrayField(
          objField(
            objField(
              objectArray(arrayField(responsive, 'flexColumns'))[1],
              'musicResponsiveListItemFlexColumnRenderer',
            ),
            'text',
          ),
          'runs',
        ),
      );
      let author: string | null = null;
      for (const run of subtitleRuns) {
        const id = stringField(objField(objField(run, 'navigationEndpoint'), 'browseEndpoint'), 'browseId');
        if (id?.startsWith('UC')) {
          author = stringField(run, 'text');
          break;
        }
      }
      if (!author) {
        author = stringField(subtitleRuns[0], 'text');
      }
      items.push({
        kind: 'playlist',
        playlist: {
          id: playlistId,
          title: itemTitle,
          author: author?.trim() ?? null,
          trackCountText: null,
          artworkUrl: extractThumbnailsUrl(responsive),
        },
        itemType: 'playlist',
        collageArtworkUrls: [],
        previewSongs: [],
        cardData: null,
      });
    }
  }
  if (items.length === 0) {
    return null;
  }
  return {
    title: header.title,
    subtitle: header.subtitle,
    items,
    strapline: header.subtitle,
    moreBrowseId: header.moreBrowseId,
    playAllButton: parseHomePlayAllButton(carouselRenderer),
    sourceItemCount: contents.length,
  };
}


export function parseHomeShelves(root: unknown): HomeShelf[] {
  const rootObj = asJsonObject(root);
  if (!rootObj) {
    return [];
  }
  const singleColumn = objField(
    objField(rootObj, 'contents'),
    'singleColumnBrowseResultsRenderer',
  );
  const tab = objectArray(arrayField(singleColumn, 'tabs'))[0];
  const sectionContents = arrayField(
    objField(objField(objField(tab, 'tabRenderer'), 'content'), 'sectionListRenderer'),
    'contents',
  );
  const carousels = sectionContents
    ? sectionContents
        .map((item) => objField(asJsonObject(item), 'musicCarouselShelfRenderer'))
        .filter((item): item is JsonObject => item != null)
    : collectObjects(root, 'musicCarouselShelfRenderer');
  return carousels
    .map(parseCarouselShelf)
    .filter((shelf): shelf is HomeShelf => shelf != null);
}

export function parseHomeContinuationShelves(root: unknown): HomeShelf[] {
  const rootObj = asJsonObject(root);
  if (!rootObj) {
    return [];
  }
  const continuationContents = objField(
    objField(rootObj, 'continuationContents'),
    'sectionListContinuation',
  );
  const contents = arrayField(continuationContents, 'contents');
  const carousels = contents
    ? contents
        .map((item) => objField(asJsonObject(item), 'musicCarouselShelfRenderer'))
        .filter((item): item is JsonObject => item != null)
    : collectObjects(root, 'musicCarouselShelfRenderer');
  return carousels
    .map(parseCarouselShelf)
    .filter((shelf): shelf is HomeShelf => shelf != null);
}

export function parseHomeChips(root: unknown): HomeChip[] {
  const rootObj = asJsonObject(root);
  if (!rootObj) {
    return [];
  }
  const singleColumn = objField(
    objField(rootObj, 'contents'),
    'singleColumnBrowseResultsRenderer',
  );
  const tab = objectArray(arrayField(singleColumn, 'tabs'))[0];
  const sectionList = objField(
    objField(objField(tab, 'tabRenderer'), 'content'),
    'sectionListRenderer',
  );
  const chipCloud =
    objField(objField(sectionList, 'header'), 'chipCloudRenderer') ??
    collectObjects(root, 'chipCloudRenderer')[0];
  const chips = arrayField(chipCloud, 'chips');
  if (!chips) {
    return [];
  }
  const out: HomeChip[] = [];
  for (const element of chips) {
    const renderer = objField(asJsonObject(element), 'chipCloudChipRenderer');
    if (!renderer) {
      continue;
    }
    const title = runsText(objField(renderer, 'text'));
    if (!title) {
      continue;
    }
    const endpoint = objField(objField(renderer, 'navigationEndpoint'), 'browseEndpoint');
    const params = stringField(endpoint, 'params')?.trim();
    if (!params) {
      continue;
    }
    out.push({
      title,
      params,
      browseId: stringField(endpoint, 'browseId')?.trim() || null,
    });
  }
  return out;
}

export function parseHomeContinuationToken(root: unknown): string | null {
  const rootObj = asJsonObject(root);
  if (!rootObj) {
    return null;
  }
  const singleColumn = objField(
    objField(rootObj, 'contents'),
    'singleColumnBrowseResultsRenderer',
  );
  const tab = objectArray(arrayField(singleColumn, 'tabs'))[0];
  const sectionList = objField(
    objField(objField(tab, 'tabRenderer'), 'content'),
    'sectionListRenderer',
  );
  for (const item of objectArray(arrayField(sectionList, 'continuations'))) {
    const token = stringField(objField(item, 'nextContinuationData'), 'continuation')?.trim();
    if (token) {
      return token;
    }
  }
  const sectionContinuation = objField(
    objField(rootObj, 'continuationContents'),
    'sectionListContinuation',
  );
  for (const item of objectArray(arrayField(sectionContinuation, 'continuations'))) {
    const token = stringField(objField(item, 'nextContinuationData'), 'continuation')?.trim();
    if (token) {
      return token;
    }
  }
  return genericContinuationToken(root);
}

export function parseBackgroundHeroUrl(root: unknown): string | null {
  const rootObj = asJsonObject(root);
  if (!rootObj) {
    return null;
  }
  const thumbnails = objectArray(
    arrayField(
      objField(
        objField(objField(rootObj, 'background'), 'musicThumbnailRenderer'),
        'thumbnail',
      ),
      'thumbnails',
    ),
  );
  for (let i = thumbnails.length - 1; i >= 0; i -= 1) {
    const url = stringField(thumbnails[i], 'url');
    if (url && url.trim() && !url.includes('REDACTED')) {
      return url;
    }
  }
  return null;
}

export function playlistHeader(root: unknown): JsonObject | null {
  const rootObj = asJsonObject(root);
  if (!rootObj) {
    return findFirstHeaderRenderer(root);
  }
  const header = objField(rootObj, 'header');
  const found =
    objField(header, 'musicDetailHeaderRenderer') ??
    objField(header, 'musicResponsiveHeaderRenderer') ??
    objField(objField(objField(header, 'musicEditablePlaylistDetailHeaderRenderer'), 'header'), 'musicResponsiveHeaderRenderer') ??
    objField(objField(objField(header, 'musicEditablePlaylistDetailHeaderRenderer'), 'header'), 'musicDetailHeaderRenderer') ??
    objField(header, 'musicEditablePlaylistDetailHeaderRenderer') ??
    objField(header, 'musicVisualHeaderRenderer') ??
    objField(header, 'musicHeaderRenderer') ??
    objField(header, 'playlistHeaderRenderer');
  return found ?? findFirstHeaderRenderer(root);
}

function findFirstHeaderRenderer(root: unknown): JsonObject | null {
  for (const key of [
    'musicResponsiveHeaderRenderer',
    'musicDetailHeaderRenderer',
    'musicEditablePlaylistDetailHeaderRenderer',
    'musicVisualHeaderRenderer',
    'musicHeaderRenderer',
  ]) {
    const found = collectObjects(root, key)[0];
    if (found) {
      return found;
    }
  }
  return null;
}

export function extractTitleFromHeader(header: JsonObject | null, root: unknown): string | null {
  if (header) {
    const direct = runsText(objField(header, 'title'))?.trim();
    if (direct) {
      return direct;
    }
    const nested =
      objField(objField(header, 'header'), 'musicResponsiveHeaderRenderer') ??
      objField(objField(header, 'header'), 'musicDetailHeaderRenderer') ??
      objField(header, 'header');
    if (nested) {
      const nestedTitle = runsText(objField(nested, 'title'))?.trim();
      if (nestedTitle) {
        return nestedTitle;
      }
    }
    const simple =
      stringField(objField(header, 'title'), 'simpleText')?.trim() ?? stringField(header, 'title')?.trim();
    if (simple) {
      return simple;
    }
  }
  for (const h of collectObjects(root, 'musicResponsiveHeaderRenderer')) {
    const title = runsText(objField(h, 'title'))?.trim();
    if (title) {
      return title;
    }
  }
  return null;
}

export function extractPlaylistAuthor(header: JsonObject | null): string | null {
  if (!header) {
    return null;
  }
  return (
    stringField(objectArray(arrayField(objField(header, 'subtitle'), 'runs'))[0], 'text') ??
    stringField(
      objectArray(arrayField(objField(header, 'straplineTextOne'), 'runs'))[0],
      'text',
    ) ??
    stringField(
      objectArray(arrayField(objField(header, 'secondSubtitle'), 'runs'))[0],
      'text',
    ) ??
    null
  );
}

export function extractArtworkFromHeader(
  header: JsonObject | null,
  root: unknown,
): string | null {
  if (header) {
    const artwork = extractThumbnailsUrl(header);
    if (artwork) {
      return artwork;
    }
  }
  const thumbObjects = [
    ...collectObjects(root, 'musicResponsiveHeaderRenderer'),
    ...collectObjects(root, 'musicDetailHeaderRenderer'),
    ...collectObjects(root, 'musicEditablePlaylistDetailHeaderRenderer'),
    ...collectObjects(root, 'musicVisualHeaderRenderer'),
    ...collectObjects(root, 'musicThumbnailRenderer'),
  ];
  for (const object of thumbObjects) {
    const artwork = extractThumbnailsUrl(object);
    if (artwork) {
      return artwork;
    }
  }
  return null;
}

export function trackCountFromHeader(header: JsonObject | null): number | null {
  const runs = objectArray(arrayField(objField(header, 'secondSubtitle'), 'runs'));
  let text: string | null = null;
  for (const run of runs) {
    const value = stringField(run, 'text');
    if (value && (value.toLowerCase().includes('song') || value.toLowerCase().includes('track'))) {
      text = value;
      break;
    }
  }
  if (!text) {
    return null;
  }
  const match = /(\d[\d.,]*)/.exec(text);
  if (!match?.[1]) {
    return null;
  }
  const parsed = Number.parseInt(match[1].replace(/[.,]/g, ''), 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function playlistTrackContainers(root: unknown): unknown[] {
  const shelves = collectObjectsForKeys(root, [
    'musicPlaylistShelfRenderer',
    'musicPlaylistShelfContinuation',
    'playlistVideoListRenderer',
    'playlistVideoListContinuation',
  ]);
  const validShelves = shelves.filter((shelf) => !isSuggestionShelf(shelf));
  if (validShelves.length > 0) {
    return validShelves;
  }
  const validMusicShelves = collectObjects(root, 'musicShelfRenderer')
    .filter((shelf) => !isSuggestionShelf(shelf))
    .filter((shelf) => parseSongRenderers(shelf).length > 0);
  if (validMusicShelves.length > 0) {
    return validMusicShelves;
  }
  const continuations = objField(asJsonObject(root), 'continuationContents');
  const musicShelfContinuation = objField(continuations, 'musicShelfContinuation');
  if (musicShelfContinuation && !isSuggestionShelf(musicShelfContinuation)) {
    return [musicShelfContinuation];
  }
  const out: unknown[] = [];
  for (const key of ['onResponseReceivedActions', 'onResponseReceivedEndpoints', 'onResponseReceivedCommands']) {
    const array = arrayField(asJsonObject(root), key) ?? [];
    for (const action of array) {
      const actionObj = asJsonObject(action);
      const continuationAction =
        objField(actionObj, 'appendContinuationItemsAction') ??
        objField(actionObj, 'reloadContinuationItemsCommand');
      if (!continuationAction) {
        continue;
      }
      const targetId = stringField(continuationAction, 'targetId') ?? '';
      if (targetId.toLowerCase().includes('suggestion')) {
        continue;
      }
      const continuationItems = arrayField(continuationAction, 'continuationItems');
      if (!continuationItems) {
        continue;
      }
      const renderers = collectObjects(continuationItems, 'musicResponsiveListItemRenderer');
      if (renderers.length > 0 && renderers.every(isSuggestionItem)) {
        continue;
      }
      out.push(continuationItems);
    }
  }
  return out;
}


function continuationFromCommands(node: unknown): string | null {
  for (const command of collectObjects(node, 'continuationCommand')) {
    const token = stringField(command, 'token')?.trim();
    if (token) {
      return token;
    }
  }
  for (const data of collectObjects(node, 'nextContinuationData')) {
    const token = stringField(data, 'continuation')?.trim();
    if (token) {
      return token;
    }
  }
  return null;
}

export function playlistTrackContinuationToken(container: unknown): string | null {
  const contents = Array.isArray(container)
    ? container
    : arrayField(asJsonObject(container), 'contents');
  if (contents) {
    for (let i = contents.length - 1; i >= 0; i -= 1) {
      const item = asJsonObject(contents[i]);
      const continuationItem = objField(item, 'continuationItemRenderer');
      if (!continuationItem) {
        continue;
      }
      const token = continuationFromCommands(continuationItem);
      if (token) {
        return token;
      }
    }
  }
  return continuationFromCommands(container);
}

export function genericContinuationToken(root: unknown): string | null {
  for (const command of collectObjects(root, 'continuationCommand')) {
    const token = stringField(command, 'token')?.trim();
    if (token) {
      return token;
    }
  }
  for (const data of collectObjects(root, 'nextContinuationData')) {
    const token = stringField(data, 'continuation')?.trim();
    if (token) {
      return token;
    }
  }
  return null;
}
