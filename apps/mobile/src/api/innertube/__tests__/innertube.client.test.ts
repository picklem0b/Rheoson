import homeContinuationFixture from '../__fixtures__/home-continuation.json';
import homeFixture from '../__fixtures__/home.json';
import playlistPage1Fixture from '../__fixtures__/playlist-page-1.json';
import playlistPage2Fixture from '../__fixtures__/playlist-page-2.json';
import searchEntitiesFixture from '../__fixtures__/search-entities.json';
import searchPlaylistsFixture from '../__fixtures__/search-playlists.json';
import searchSongsFixture from '../__fixtures__/search-songs.json';
import visitorIdFixture from '../__fixtures__/visitor-id.json';
import type { HttpRequest, HttpResponse, HttpTransport } from '../../http/http.transport';
import {
  ALBUM_SEARCH_FILTER,
  ARTIST_SEARCH_FILTER,
  FALLBACK_WEB_KEY,
  FALLBACK_WEB_VERSION,
  PLAYLIST_SEARCH_FILTER,
  SONG_SEARCH_FILTER,
  VIDEO_SEARCH_FILTER,
  YOUTUBE_WEB_KEY,
  YOUTUBE_WEB_VERSION,
} from '../innertube.constants';
import {
  findConfigValue,
  InnerTubeClient,
  InnerTubeHttpError,
  WEB_CONFIG_RETRY_COOLDOWN_MS,
} from '../innertube.client';
import { isJsonObject, type JsonObject } from '../innertube.json';

const CONFIG_HTML =
  '{"INNERTUBE_API_KEY":"TEST_KEY","INNERTUBE_CONTEXT_CLIENT_VERSION":"9.9.9","VISITOR_DATA":"CgtUT0tFTl92aXNpdG9y"}';
const NO_VISITOR_HTML =
  '{"INNERTUBE_API_KEY":"TEST_KEY","INNERTUBE_CONTEXT_CLIENT_VERSION":"9.9.9"}';
const VISITOR = 'CgtUT0tFTl92aXNpdG9y';

interface Call {
  url: string;
  request: HttpRequest;
}

type Handler = (
  url: string,
  request: HttpRequest,
  callIndex: number,
) => HttpResponse | Promise<HttpResponse>;

class FakeTransport implements HttpTransport {
  readonly calls: Call[] = [];

  constructor(private readonly handler: Handler) {}

  async request(url: string, request: HttpRequest): Promise<HttpResponse> {
    this.calls.push({ url, request });
    return this.handler(url, request, this.calls.length - 1);
  }
}

function jsonResponse(status: number, body: unknown): HttpResponse {
  return { status, body: typeof body === 'string' ? body : JSON.stringify(body) };
}

function parseBody(request: HttpRequest): JsonObject {
  const parsed: unknown = JSON.parse(request.body ?? '{}');
  if (!isJsonObject(parsed)) {
    throw new Error('Expected a JSON object body');
  }
  return parsed;
}

function contextClient(body: JsonObject): JsonObject {
  const context = body.context;
  if (!isJsonObject(context) || !isJsonObject(context.client)) {
    throw new Error('Expected client context');
  }
  return context.client;
}

function createClient(
  handler: Handler,
  options: { language?: { hl: string; gl: string }; now?: () => number } = {},
): { transport: FakeTransport; client: InnerTubeClient } {
  const transport = new FakeTransport((url, request, index) => {
    if (request.method === 'GET' && url === 'https://music.youtube.com/') {
      return jsonResponse(200, CONFIG_HTML);
    }
    return handler(url, request, index);
  });
  return { transport, client: new InnerTubeClient({ transport, ...options }) };
}

describe('innertube.client config', () => {
  it('reads config values with escapes', () => {
    expect(findConfigValue(CONFIG_HTML, 'INNERTUBE_API_KEY')).toBe('TEST_KEY');
    expect(findConfigValue('{"X":"a\\u003d\\u003d"}', 'X')).toBe('a==');
    expect(findConfigValue('{"X":"a\\x3d"}', 'X')).toBe('a=');
    expect(findConfigValue('{"X":"a\\/b"}', 'X')).toBe('a/b');
    expect(findConfigValue('', 'X')).toBeNull();
    expect(findConfigValue('{}', 'X')).toBeNull();
  });

  it('scrapes and caches the web config', async () => {
    const transport = new FakeTransport((url) =>
      url === 'https://music.youtube.com/'
        ? jsonResponse(200, CONFIG_HTML)
        : jsonResponse(404, '{}'),
    );
    const client = new InnerTubeClient({ transport });
    await expect(client.getWebConfig()).resolves.toEqual({
      apiKey: 'TEST_KEY',
      clientVersion: '9.9.9',
      visitorData: VISITOR,
    });
    await expect(client.getWebConfig()).resolves.toEqual({
      apiKey: 'TEST_KEY',
      clientVersion: '9.9.9',
      visitorData: VISITOR,
    });
    expect(transport.calls).toHaveLength(1);
    expect(transport.calls[0]?.request.method).toBe('GET');
    expect(transport.calls[0]?.request.headers?.['User-Agent']).toContain('Mozilla/5.0');
    expect(transport.calls[0]?.request.headers?.Cookie).toContain('CONSENT=');
    expect(transport.calls[0]?.request.timeoutMs).toBe(6000);
    expect(WEB_CONFIG_RETRY_COOLDOWN_MS).toBe(30000);
  });

  it('fetches fresh visitor data when the page has none', async () => {
    const transport = new FakeTransport((url) => {
      if (url === 'https://music.youtube.com/') return jsonResponse(200, NO_VISITOR_HTML);
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(200, visitorIdFixture);
      }
      return jsonResponse(404, '{}');
    });
    const client = new InnerTubeClient({ transport });
    await expect(client.getWebConfig()).resolves.toEqual({
      apiKey: 'TEST_KEY',
      clientVersion: '9.9.9',
      visitorData: VISITOR,
    });
    expect(transport.calls).toHaveLength(2);
    const visitorRequest = transport.calls[1];
    expect(visitorRequest?.request.method).toBe('POST');
    const body = parseBody(visitorRequest!.request);
    expect(contextClient(body)).toEqual({
      clientName: 'WEB_REMIX',
      clientVersion: '9.9.9',
      hl: 'en',
      gl: 'US',
    });
    expect(visitorRequest?.request.headers?.Origin).toBe('https://music.youtube.com');
    await client.getWebConfig();
    expect(transport.calls).toHaveLength(2);
  });

  it('falls back to sw.js_data for visitor data', async () => {
    const swToken = 'CgtTV19fdmlzaXRvcl9kYXRh';
    const transport = new FakeTransport((url) => {
      if (url === 'https://music.youtube.com/') return jsonResponse(200, NO_VISITOR_HTML);
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(500, '{}');
      }
      if (url === 'https://music.youtube.com/sw.js_data') {
        return jsonResponse(200, `self.__data = {"VISITOR_DATA":"${swToken}"};`);
      }
      return jsonResponse(404, '{}');
    });
    const client = new InnerTubeClient({ transport });
    const config = await client.getWebConfig();
    expect(config.visitorData).toBe(swToken);
    expect(transport.calls).toHaveLength(3);
  });

  it('falls back to the config scrape for visitor data last', async () => {
    let rootReads = 0;
    const transport = new FakeTransport((url) => {
      if (url === 'https://music.youtube.com/') {
        rootReads += 1;
        return jsonResponse(200, rootReads === 1 ? NO_VISITOR_HTML : CONFIG_HTML);
      }
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(500, '{}');
      }
      if (url === 'https://music.youtube.com/sw.js_data') {
        return jsonResponse(200, 'no token here');
      }
      return jsonResponse(404, '{}');
    });
    const client = new InnerTubeClient({ transport });
    const config = await client.getWebConfig();
    expect(config.visitorData).toBe(VISITOR);
    expect(transport.calls).toHaveLength(4);
  });

  it('uses fallback constants and a cooldown when scraping fails', async () => {
    let now = 1000;
    const transport = new FakeTransport(() => jsonResponse(500, '{}'));
    const client = new InnerTubeClient({ transport, now: () => now });
    await expect(client.getWebConfig()).resolves.toEqual({
      apiKey: FALLBACK_WEB_KEY,
      clientVersion: FALLBACK_WEB_VERSION,
      visitorData: null,
    });
    expect(transport.calls).toHaveLength(1);
    now += WEB_CONFIG_RETRY_COOLDOWN_MS - 1;
    await expect(client.getWebConfig()).resolves.toMatchObject({
      apiKey: FALLBACK_WEB_KEY,
      visitorData: null,
    });
    expect(transport.calls).toHaveLength(1);
    now += 2;
    await client.getWebConfig();
    expect(transport.calls).toHaveLength(2);
  });

  it('returns null visitor data when every visitor source fails', async () => {
    const transport = new FakeTransport((url) => {
      if (url === 'https://music.youtube.com/') return jsonResponse(200, NO_VISITOR_HTML);
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(500, '{}');
      }
      if (url === 'https://music.youtube.com/sw.js_data') {
        return jsonResponse(500, '{}');
      }
      return jsonResponse(404, '{}');
    });
    const client = new InnerTubeClient({ transport });
    await expect(client.getWebConfig()).resolves.toEqual({
      apiKey: 'TEST_KEY',
      clientVersion: '9.9.9',
      visitorData: null,
    });
    expect(transport.calls).toHaveLength(4);
  });
});

describe('innertube.client search', () => {
  it('searches songs with the WEB_REMIX contract', async () => {
    const { transport, client } = createClient((url) => {
      if (url.includes('/search?')) return jsonResponse(200, searchSongsFixture);
      return jsonResponse(500, '{}');
    });
    const tracks = await client.searchSongs('never gonna');
    expect(tracks.map((track) => track.videoId)).toEqual(['dQw4w9WgXcQ', 'aaaaaaaaaaa']);
    expect(tracks[0]).toEqual({
      videoId: 'dQw4w9WgXcQ',
      title: 'Never Gonna Give You Up',
      artist: 'Rick Astley',
      album: 'Whenever You Need Somebody',
      artworkUrl: 'https://lh3.googleusercontent.com/abc=w1200-h1200-l90-rj',
      durationSeconds: 213,
      albumBrowseId: 'MPREb_12345678901',
    });
    expect(transport.calls).toHaveLength(2);
    const searchCall = transport.calls[1]!;
    expect(searchCall.url).toBe(
      'https://music.youtube.com/youtubei/v1/search?key=TEST_KEY&prettyPrint=false',
    );
    expect(searchCall.request.method).toBe('POST');
    expect(searchCall.request.headers).toMatchObject({
      'Content-Type': 'application/json',
      Origin: 'https://music.youtube.com',
      'X-Origin': 'https://music.youtube.com',
      Referer: 'https://music.youtube.com/',
      'X-Goog-Api-Format-Version': '1',
      'X-YouTube-Client-Name': '67',
      'X-YouTube-Client-Version': '9.9.9',
      'Accept-Language': 'en-US,en;q=0.9,en;q=0.8',
    });
    expect(searchCall.request.headers?.Cookie).toContain('CONSENT=');
    expect(searchCall.request.timeoutMs).toBe(10000);
    const body = parseBody(searchCall.request);
    expect(body.query).toBe('never gonna');
    expect(body.params).toBe(SONG_SEARCH_FILTER);
    expect(contextClient(body)).toEqual({
      clientName: 'WEB_REMIX',
      clientVersion: '9.9.9',
      hl: 'en',
      gl: 'US',
      visitorData: VISITOR,
    });
    const limited = await client.searchSongs('never gonna', 1);
    expect(limited).toHaveLength(1);
    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.searchSongs('   ')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });

  it('retries a 400 with a clean client context', async () => {
    let searchAttempts = 0;
    const { transport, client } = createClient(
      (url, request) => {
        if (!url.includes('/search?')) return jsonResponse(500, '{}');
        searchAttempts += 1;
        if (searchAttempts === 1) return jsonResponse(400, '{}');
        expect(contextClient(parseBody(request)).visitorData).toBeUndefined();
        return jsonResponse(200, searchSongsFixture);
      },
      { language: { hl: 'fr', gl: 'CA' } },
    );
    const tracks = await client.searchSongs('clean retry');
    expect(tracks).toHaveLength(2);
    expect(transport.calls).toHaveLength(3);
    const first = transport.calls[1]!;
    const second = transport.calls[2]!;
    expect(contextClient(parseBody(first.request))).toMatchObject({
      hl: 'fr',
      gl: 'CA',
      visitorData: VISITOR,
    });
    expect(first.request.headers?.['Accept-Language']).toBe('fr-CA,fr;q=0.9,en;q=0.8');
    expect(contextClient(parseBody(second.request))).toEqual({
      clientName: 'WEB_REMIX',
      clientVersion: '9.9.9',
      hl: 'en',
      gl: 'US',
    });
    expect(second.request.headers?.['Accept-Language']).toBe('en-US,en;q=0.9,en;q=0.8');
  });

  it('falls back to an unfiltered search when the filtered search fails', async () => {
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/search?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.params) return jsonResponse(500, '{}');
      return jsonResponse(200, searchSongsFixture);
    });
    const tracks = await client.searchSongs('fallback');
    expect(tracks).toHaveLength(2);
    expect(transport.calls).toHaveLength(4);
    expect(parseBody(transport.calls[1]!.request).params).toBe(SONG_SEARCH_FILTER);
    expect(parseBody(transport.calls[2]!.request).params).toBe(SONG_SEARCH_FILTER);
    expect(parseBody(transport.calls[3]!.request).params).toBeUndefined();
  });

  it('falls back to YouTube WEB search after empty music results', async () => {
    const { transport, client } = createClient((url) => {
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(200, visitorIdFixture);
      }
      if (url.startsWith('https://music.youtube.com/youtubei/v1/search')) {
        return jsonResponse(200, {});
      }
      if (url.startsWith('https://www.youtube.com/youtubei/v1/search')) {
        return jsonResponse(200, searchSongsFixture);
      }
      return jsonResponse(500, '{}');
    });
    const tracks = await client.searchSongs('web fallback');
    expect(tracks).toHaveLength(2);
    expect(transport.calls).toHaveLength(7);
    expect(transport.calls[3]?.url).toBe('https://music.youtube.com/youtubei/v1/visitor_id');
    expect(transport.calls[4]?.url).toContain(FALLBACK_WEB_KEY);
    const webCall = transport.calls[6]!;
    expect(webCall.url).toBe(
      `https://www.youtube.com/youtubei/v1/search?key=${YOUTUBE_WEB_KEY}&prettyPrint=false`,
    );
    expect(webCall.request.headers).toMatchObject({
      Origin: 'https://www.youtube.com',
      'X-Origin': 'https://www.youtube.com',
      Referer: 'https://www.youtube.com/',
      'X-YouTube-Client-Name': '1',
      'X-YouTube-Client-Version': YOUTUBE_WEB_VERSION,
      'X-Goog-Api-Format-Version': '1',
    });
    const body = parseBody(webCall.request);
    expect(body.query).toBe('web fallback');
    expect(body.params).toBeUndefined();
    expect(contextClient(body)).toEqual({
      clientName: 'WEB',
      clientVersion: YOUTUBE_WEB_VERSION,
      hl: 'en',
      gl: 'US',
    });
  });

  it('searches mixed results with YouTube fallback', async () => {
    const success = createClient((url) =>
      url.includes('/search?') ? jsonResponse(200, searchSongsFixture) : jsonResponse(500, '{}'),
    );
    await expect(success.client.searchMixed('mix')).resolves.toHaveLength(2);
    expect(parseBody(success.transport.calls[1]!.request).params).toBeUndefined();
    expect(parseBody(success.transport.calls[1]!.request).query).toBe('mix');

    const fallback = createClient((url) => {
      if (url.startsWith('https://music.youtube.com/youtubei/v1/search')) {
        return jsonResponse(500, '{}');
      }
      if (url.startsWith('https://www.youtube.com/youtubei/v1/search')) {
        return jsonResponse(200, searchSongsFixture);
      }
      return jsonResponse(500, '{}');
    });
    await expect(fallback.client.searchMixed('mix')).resolves.toHaveLength(2);
    expect(fallback.transport.calls).toHaveLength(4);
    expect(fallback.transport.calls[3]?.url).toContain('www.youtube.com');
    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.searchMixed('  ')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });

  it('searches artists and falls back to YouTube WEB', async () => {
    const direct = createClient((url) =>
      url.includes('/search?') ? jsonResponse(200, searchEntitiesFixture) : jsonResponse(500, '{}'),
    );
    const artists = await direct.client.searchArtists('daft');
    expect(artists).toHaveLength(1);
    expect(artists[0]?.name).toBe('Daft Punk');
    const directBody = parseBody(direct.transport.calls[1]!.request);
    expect(directBody.params).toBe(ARTIST_SEARCH_FILTER);
    expect(directBody.query).toBe('daft');

    const fallback = createClient((url) => {
      if (url.startsWith('https://music.youtube.com/youtubei/v1/search')) {
        return jsonResponse(500, '{}');
      }
      if (url.startsWith('https://www.youtube.com/youtubei/v1/search')) {
        return jsonResponse(200, searchEntitiesFixture);
      }
      return jsonResponse(500, '{}');
    });
    await expect(fallback.client.searchArtists('daft')).resolves.toHaveLength(1);
    expect(fallback.transport.calls).toHaveLength(4);
    expect(parseBody(fallback.transport.calls[3]!.request).params).toBeUndefined();
    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.searchArtists('  ')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });

  it('searches entities fallback and handles errors', async () => {
    const { transport, client } = createClient((url) =>
      url.includes('/search?') ? jsonResponse(200, searchEntitiesFixture) : jsonResponse(500, '{}'),
    );
    await expect(client.searchEntitiesFallback('daft', 'artist', 1)).resolves.toHaveLength(1);
    expect(parseBody(transport.calls[1]!.request).params).toBeUndefined();
    const failing = createClient(() => jsonResponse(500, '{}'));
    await expect(failing.client.searchEntitiesFallback('daft', 'artist')).resolves.toEqual([]);
    expect(failing.transport.calls).toHaveLength(3);
    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.searchEntitiesFallback(' ', 'artist')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });

  it('searches albums with fallback query variants', async () => {
    const direct = createClient((url) =>
      url.includes('/search?') ? jsonResponse(200, searchEntitiesFixture) : jsonResponse(500, '{}'),
    );
    const albums = await direct.client.searchAlbums('discovery');
    expect(albums.map((album) => album.name)).toEqual(['Discovery', 'Album Playlist']);
    expect(parseBody(direct.transport.calls[1]!.request).params).toBe(ALBUM_SEARCH_FILTER);

    const fallback = createClient((url, request) => {
      if (!url.includes('/search?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.query === 'unknown album') return jsonResponse(200, searchEntitiesFixture);
      return jsonResponse(200, {});
    });
    const found = await fallback.client.searchAlbums('unknown');
    expect(found.map((album) => album.name)).toEqual(['Discovery', 'Album Playlist']);
    expect(fallback.transport.calls).toHaveLength(5);
    expect(parseBody(fallback.transport.calls[1]!.request).params).toBe(ALBUM_SEARCH_FILTER);
    expect(fallback.transport.calls[2]?.url).toContain('www.youtube.com');
    expect(parseBody(fallback.transport.calls[3]!.request).query).toBe('unknown');
    expect(parseBody(fallback.transport.calls[4]!.request).query).toBe('unknown album');
    expect(parseBody(fallback.transport.calls[4]!.request).params).toBeUndefined();

    const empty = createClient((url) =>
      url.includes('/search?') ? jsonResponse(200, {}) : jsonResponse(500, '{}'),
    );
    await expect(empty.client.searchAlbums('unknown album')).resolves.toEqual([]);
    expect(empty.transport.calls).toHaveLength(4);

    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.searchAlbums('  ')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });

  it('searches playlists with YouTube fallback', async () => {
    const direct = createClient((url) =>
      url.includes('/search?') ? jsonResponse(200, searchPlaylistsFixture) : jsonResponse(500, '{}'),
    );
    const playlists = await direct.client.searchPlaylists('mix');
    expect(playlists.map((playlist) => playlist.id)).toEqual([
      'PLmix001',
      'RDCLAK5uy_mix',
      'PLtworow',
    ]);
    const directBody = parseBody(direct.transport.calls[1]!.request);
    expect(directBody.params).toBe(PLAYLIST_SEARCH_FILTER);
    expect(directBody.query).toBe('mix');

    const fallback = createClient((url) => {
      if (url.startsWith('https://music.youtube.com/youtubei/v1/search')) {
        return jsonResponse(500, '{}');
      }
      if (url.startsWith('https://www.youtube.com/youtubei/v1/search')) {
        return jsonResponse(200, searchPlaylistsFixture);
      }
      return jsonResponse(500, '{}');
    });
    await expect(fallback.client.searchPlaylists('mix')).resolves.toHaveLength(3);
    expect(fallback.transport.calls).toHaveLength(4);
    expect(parseBody(fallback.transport.calls[3]!.request).params).toBe(PLAYLIST_SEARCH_FILTER);

    const failing = createClient((url) => {
      if (url.includes('/search?')) return jsonResponse(500, '{}');
      return jsonResponse(500, '{}');
    });
    await expect(failing.client.searchPlaylists('mix')).resolves.toEqual([]);
    expect(failing.transport.calls).toHaveLength(5);
    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.searchPlaylists('  ')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });

  it('searches videos and handles failures', async () => {
    const { transport, client } = createClient((url) =>
      url.includes('/search?') ? jsonResponse(200, searchSongsFixture) : jsonResponse(500, '{}'),
    );
    await expect(client.searchVideos('video', 1)).resolves.toHaveLength(1);
    expect(parseBody(transport.calls[1]!.request).params).toBe(VIDEO_SEARCH_FILTER);
    const failing = createClient((url) =>
      url.includes('/search?') ? jsonResponse(500, '{}') : jsonResponse(500, '{}'),
    );
    await expect(failing.client.searchVideos('video')).resolves.toEqual([]);
    expect(failing.transport.calls).toHaveLength(3);
    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.searchVideos('  ')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });
});

describe('innertube.client playlists', () => {
  it('fetches playlist pages with continuation and deduping', async () => {
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.browseId === 'VLPLabc123') return jsonResponse(200, playlistPage1Fixture);
      if (body.continuation === 'PAGE2_TOKEN') return jsonResponse(200, playlistPage2Fixture);
      return jsonResponse(500, '{}');
    });
    const result = await client.fetchPlaylist(
      'https://music.youtube.com/playlist?list=PLabc123',
    );
    expect(result).not.toBeNull();
    expect(result).toMatchObject({
      id: 'PLabc123',
      title: 'Road Trip',
      author: 'Mix Maker',
      artworkUrl: 'https://lh3.googleusercontent.com/playlist=w1200-h1200-l90-rj',
      trackCount: 5,
      isComplete: true,
    });
    expect(result?.tracks.map((track) => track.videoId)).toEqual([
      'ppppppppppp',
      'qqqqqqqqqqq',
      'rrrrrrrrrrr',
    ]);
    expect(result?.tracks[0]).toMatchObject({
      title: 'Playlist Song One',
      artist: 'Artist One',
      album: 'Album One',
      albumBrowseId: 'MPREb_one',
      durationSeconds: 213,
    });
    expect(transport.calls).toHaveLength(3);
    const browseCall = transport.calls[1]!;
    expect(browseCall.url).toBe(
      'https://music.youtube.com/youtubei/v1/browse?key=TEST_KEY&prettyPrint=false',
    );
    const browseBody = parseBody(browseCall.request);
    expect(browseBody.browseId).toBe('VLPLabc123');
    expect(contextClient(browseBody)).toMatchObject({
      clientName: 'WEB_REMIX',
      clientVersion: '9.9.9',
      visitorData: VISITOR,
    });
    const continuationCall = transport.calls[2]!;
    const continuationBody = parseBody(continuationCall.request);
    expect(continuationBody.continuation).toBe('PAGE2_TOKEN');
    expect(continuationBody.browseId).toBeUndefined();

    const snapshots: number[] = [];
    const progressive = await client.fetchPlaylist('PLabc123', {
      progressive: true,
      onPageLoaded: (tracks) => snapshots.push(tracks.length),
    });
    expect(progressive?.tracks).toHaveLength(3);
    expect(snapshots).toEqual([2, 3, 3]);
  });

  it('stops at maxTracks and marks the result incomplete', async () => {
    const onPageLoaded = jest.fn();
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.browseId === 'VLPLabc123') return jsonResponse(200, playlistPage1Fixture);
      return jsonResponse(500, '{}');
    });
    const result = await client.fetchPlaylist('PLabc123', { maxTracks: 2, onPageLoaded });
    expect(result?.tracks).toHaveLength(2);
    expect(result?.isComplete).toBe(true);
    expect(onPageLoaded).toHaveBeenCalledTimes(1);
    expect(onPageLoaded).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ videoId: 'ppppppppppp' })]));
    expect(transport.calls).toHaveLength(2);
  });

  it('falls back to the next endpoint for a failing liked playlist browse', async () => {
    const { transport, client } = createClient((url, request) => {
      if (url.includes('/browse?')) {
        const body = parseBody(request);
        if (body.browseId === 'VLLM') return jsonResponse(500, '{}');
        if (body.continuation === 'PAGE2_TOKEN') return jsonResponse(200, playlistPage2Fixture);
        return jsonResponse(500, '{}');
      }
      if (url.includes('/next?')) {
        const body = parseBody(request);
        if (body.playlistId === 'VLM') return jsonResponse(200, playlistPage1Fixture);
        return jsonResponse(500, '{}');
      }
      return jsonResponse(500, '{}');
    });
    const result = await client.fetchPlaylist('LM');
    expect(result).toMatchObject({ id: 'LM', title: 'Road Trip', author: 'Mix Maker' });
    expect(result?.tracks).toHaveLength(3);
    expect(transport.calls).toHaveLength(5);
    expect(transport.calls[1]?.url).toContain('/browse?');
    expect(parseBody(transport.calls[1]!.request).browseId).toBe('VLLM');
    expect(transport.calls[2]?.url).toContain('/browse?');
    const nextCall = transport.calls[3]!;
    expect(nextCall.url).toBe(
      'https://music.youtube.com/youtubei/v1/next?key=TEST_KEY&prettyPrint=false',
    );
    const nextBody = parseBody(nextCall.request);
    expect(nextBody.playlistId).toBe('VLM');
    expect(nextBody.isAudioOnly).toBe(true);
  });

  it('returns null for blank ids and unreachable playlists', async () => {
    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.fetchPlaylist('   ')).resolves.toBeNull();
    expect(blank.transport.calls).toHaveLength(0);

    const failing = createClient((url) =>
      url.includes('/browse?') ? jsonResponse(500, '{}') : jsonResponse(500, '{}'),
    );
    await expect(failing.client.fetchPlaylist('PLfail')).resolves.toBeNull();
    expect(failing.transport.calls).toHaveLength(3);
  });

  it('handles empty and short playlists from header metadata', async () => {
    const { client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      const count = body.browseId === 'VLPLempty' ? '0 songs' : '5 songs';
      return jsonResponse(200, {
        header: {
          musicResponsiveHeaderRenderer: {
            title: { runs: [{ text: 'Header Playlist' }] },
            subtitle: { runs: [{ text: 'Owner' }] },
            secondSubtitle: { runs: [{ text: count }] },
          },
        },
        contents: { placeholder: {} },
      });
    });
    const empty = await client.fetchPlaylist('PLempty');
    expect(empty).toEqual({
      id: 'PLempty',
      title: 'Header Playlist',
      author: 'Owner',
      artworkUrl: null,
      trackCount: 0,
      tracks: [],
      isComplete: true,
    });
    await expect(client.fetchPlaylist('PLmissing')).resolves.toBeNull();
  });

  it('treats a final unplayable page as complete', async () => {
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.browseId === 'VLPLabc123') return jsonResponse(200, playlistPage1Fixture);
      if (body.continuation === 'PAGE2_TOKEN') {
        return jsonResponse(200, {
          continuationContents: {
            musicPlaylistShelfContinuation: {
              contents: [
                {
                  playlistVideoRenderer: {
                    isPlayable: 'false',
                    unplayableText: { runs: [{ text: 'Gone' }] },
                  },
                },
              ],
            },
          },
        });
      }
      return jsonResponse(500, '{}');
    });
    const result = await client.fetchPlaylist('PLabc123');
    expect(result?.tracks).toHaveLength(2);
    expect(result?.isComplete).toBe(true);
    expect(transport.calls).toHaveLength(3);
  });

  it('skips empty continuation batches that still have a next token', async () => {
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.browseId === 'VLPLabc123') return jsonResponse(200, playlistPage1Fixture);
      if (body.continuation === 'PAGE2_TOKEN') {
        return jsonResponse(200, {
          continuationContents: {
            musicPlaylistShelfContinuation: {
              contents: [
                {
                  continuationItemRenderer: {
                    continuationEndpoint: {
                      continuationCommand: { token: 'PAGE3_TOKEN' },
                    },
                  },
                },
              ],
            },
          },
        });
      }
      if (body.continuation === 'PAGE3_TOKEN') return jsonResponse(200, playlistPage2Fixture);
      return jsonResponse(500, '{}');
    });
    const result = await client.fetchPlaylist('PLabc123');
    expect(result?.tracks.map((track) => track.videoId)).toEqual([
      'ppppppppppp',
      'qqqqqqqqqqq',
      'rrrrrrrrrrr',
    ]);
    expect(result?.isComplete).toBe(true);
    expect(transport.calls).toHaveLength(4);
    expect(parseBody(transport.calls[2]!.request).continuation).toBe('PAGE2_TOKEN');
    expect(parseBody(transport.calls[3]!.request).continuation).toBe('PAGE3_TOKEN');
  });

  it('marks a playlist incomplete when continuations keep failing', async () => {
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.browseId === 'VLPLabc123') return jsonResponse(200, playlistPage1Fixture);
      return jsonResponse(500, '{}');
    });
    const result = await client.fetchPlaylist('PLabc123');
    expect(result?.tracks).toHaveLength(2);
    expect(result?.isComplete).toBe(false);
    expect(transport.calls).toHaveLength(8);
  });
});

describe('innertube.client browse and home', () => {
  it('retries a browse with fresh visitor data when contents are empty', async () => {
    const transport = new FakeTransport((url, request) => {
      if (url === 'https://music.youtube.com/') return jsonResponse(200, CONFIG_HTML);
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(200, visitorIdFixture);
      }
      if (url.includes('/browse?')) {
        const body = parseBody(request);
        if (body.browseId === 'FEmusic_home') {
          const key = url.includes('key=TEST_KEY') ? 'first' : 'second';
          if (key === 'first') return jsonResponse(200, {});
          return jsonResponse(200, homeFixture);
        }
      }
      return jsonResponse(500, '{}');
    });
    const client = new InnerTubeClient({ transport });
    const root = await client.browseRoot('FEmusic_home');
    expect(root.contents).toBeDefined();
    expect(transport.calls).toHaveLength(4);
    expect(transport.calls[1]?.url).toContain('key=TEST_KEY');
    expect(transport.calls[2]?.url).toBe(
      'https://music.youtube.com/youtubei/v1/visitor_id',
    );
    expect(transport.calls[3]?.url).toContain(`key=${FALLBACK_WEB_KEY}`);
    expect(contextClient(parseBody(transport.calls[3]!.request))).toMatchObject({
      clientVersion: FALLBACK_WEB_VERSION,
      visitorData: VISITOR,
    });
  });

  it('refreshes visitor data after a 403 browse response', async () => {
    let browseAttempts = 0;
    const transport = new FakeTransport((url, request) => {
      if (url === 'https://music.youtube.com/') return jsonResponse(200, CONFIG_HTML);
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(200, visitorIdFixture);
      }
      if (url.includes('/browse?')) {
        browseAttempts += 1;
        if (browseAttempts <= 2) return jsonResponse(403, '{}');
        return jsonResponse(200, homeFixture);
      }
      return jsonResponse(500, '{}');
    });
    const client = new InnerTubeClient({ transport });
    const root = await client.browseRoot('FEmusic_home');
    expect(root.contents).toBeDefined();
    expect(transport.calls).toHaveLength(5);
    expect(transport.calls[1]?.url).toContain('key=TEST_KEY');
    expect(transport.calls[2]?.url).toContain('key=TEST_KEY');
    expect(transport.calls[3]?.url).toBe('https://music.youtube.com/youtubei/v1/visitor_id');
    expect(transport.calls[4]?.url).toContain(`key=${FALLBACK_WEB_KEY}`);
  });

  it('rethrows when a failing browse cannot refresh visitor data', async () => {
    const transport = new FakeTransport((url) => {
      if (url === 'https://music.youtube.com/') return jsonResponse(200, NO_VISITOR_HTML);
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(500, '{}');
      }
      if (url === 'https://music.youtube.com/sw.js_data') {
        return jsonResponse(500, '{}');
      }
      if (url.includes('/browse?')) return jsonResponse(403, '{}');
      return jsonResponse(500, '{}');
    });
    const client = new InnerTubeClient({ transport });
    await expect(client.browseRoot('FEmusic_home')).rejects.toBeInstanceOf(InnerTubeHttpError);
    await expect(client.browseRoot('FEmusic_home')).rejects.toMatchObject({ responseCode: 403 });
  });

  it('refreshes visitor data when a browse throws 403 and no visitor is cached', async () => {
    let browseAttempts = 0;
    const transport = new FakeTransport((url) => {
      if (url === 'https://music.youtube.com/') return jsonResponse(200, CONFIG_HTML);
      if (url === 'https://music.youtube.com/youtubei/v1/visitor_id') {
        return jsonResponse(200, visitorIdFixture);
      }
      if (url.includes('/browse?')) {
        browseAttempts += 1;
        if (browseAttempts === 1) return jsonResponse(403, '{}');
        return jsonResponse(200, homeFixture);
      }
      return jsonResponse(500, '{}');
    });
    const client = new InnerTubeClient({ transport });
    await expect(client.browseRoot('FEmusic_home')).resolves.toHaveProperty('contents');
  });

  it('fetches continuations directly', async () => {
    const { client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      expect(parseBody(request).continuation).toBe('HOME_CONT_1');
      expect(parseBody(request).browseId).toBeUndefined();
      return jsonResponse(200, homeContinuationFixture);
    });
    const root = await client.browseContinuation('HOME_CONT_1');
    expect(root.continuationContents).toBeDefined();
  });

  it('returns parsed home pages', async () => {
    const { transport, client } = createClient((url, request) => {
      if (url.includes('/browse?') && parseBody(request).browseId === 'FEmusic_home') {
        return jsonResponse(200, homeFixture);
      }
      return jsonResponse(500, '{}');
    });
    const page = await client.fetchHomePage();
    expect(page.shelves.map((shelf) => shelf.title)).toEqual([
      'Quick picks',
      'Mixed shelves',
      'Podcasts',
    ]);
    expect(page.chips).toHaveLength(1);
    expect(page.continuationToken).toBe('HOME_CONT_1');
    expect(page.backgroundUrl).toBe('https://example.com/bg.jpg');
    expect(transport.calls).toHaveLength(2);
  });

  it('returns an empty home page when browsing fails', async () => {
    const { transport, client } = createClient(() => jsonResponse(500, '{}'));
    await expect(client.fetchHomePage()).resolves.toEqual({
      shelves: [],
      chips: [],
      continuationToken: null,
      backgroundUrl: null,
    });
    expect(transport.calls).toHaveLength(3);
  });

  it('fetches home continuations and chips', async () => {
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.continuation === 'HOME_CONT_1') {
        return jsonResponse(200, homeContinuationFixture);
      }
      if (body.browseId === 'FEmusic_home' && body.params === 'chipParams1') {
        return jsonResponse(200, homeFixture);
      }
      if (body.browseId === 'FEmusic_home') return jsonResponse(200, homeFixture);
      return jsonResponse(500, '{}');
    });
    const continuation = await client.fetchHomeContinuation('HOME_CONT_1');
    expect(continuation.shelves).toHaveLength(1);
    expect(continuation.shelves[0]?.items[0]).toMatchObject({
      kind: 'track',
      track: { videoId: 'fffffffffff', title: 'Late Song' },
    });
    expect(continuation).toMatchObject({
      chips: [],
      continuationToken: 'HOME_CONT_2',
      backgroundUrl: null,
    });
    const chip = await client.fetchHomeChip({ browseId: 'FEmusic_home', params: 'chipParams1' });
    expect(chip.shelves).toHaveLength(3);
    expect(chip.chips).toEqual([]);
    expect(chip.continuationToken).toBe('HOME_CONT_1');
    expect(chip.backgroundUrl).toBe('https://example.com/bg.jpg');
    const chipBody = parseBody(transport.calls[2]!.request);
    expect(chipBody.params).toBe('chipParams1');

    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.fetchHomeContinuation('  ')).resolves.toEqual({
      shelves: [],
      chips: [],
      continuationToken: null,
      backgroundUrl: null,
    });
    expect(blank.transport.calls).toHaveLength(0);

    const defaultChip = await client.fetchHomeChip({});
    expect(defaultChip.shelves).toHaveLength(3);
    const defaultBody = parseBody(transport.calls[3]!.request);
    expect(defaultBody.browseId).toBe('FEmusic_home');
    expect(defaultBody.params).toBeUndefined();

    const failing = createClient(() => jsonResponse(500, '{}'));
    await expect(failing.client.fetchHomeChip({})).resolves.toEqual({
      shelves: [],
      chips: [],
      continuationToken: null,
      backgroundUrl: null,
    });
  });

  it('fetches home feed songs', async () => {
    const { client } = createClient((url, request) => {
      if (url.includes('/browse?') && parseBody(request).browseId === 'FEmusic_home') {
        return jsonResponse(200, homeFixture);
      }
      return jsonResponse(500, '{}');
    });
    const songs = await client.fetchHomeSongs();
    const ids = songs.map((song) => song.videoId);
    expect(ids).toEqual(expect.arrayContaining(['bbbbbbbbbbb', 'ddddddddddd']));
    const failing = createClient(() => jsonResponse(500, '{}'));
    await expect(failing.client.fetchHomeSongs()).resolves.toEqual([]);
  });

  it('browses song shelves with continuation and limits', async () => {
    const page1Rows = (
      playlistPage1Fixture as unknown as {
        contents: {
          singleColumnBrowseResultsRenderer: {
            tabs: { tabRenderer: { content: { sectionListRenderer: { contents: { musicPlaylistShelfRenderer: { contents: unknown[] } }[] } } } }[];
          };
        };
      }
    ).contents.singleColumnBrowseResultsRenderer.tabs[0]!.tabRenderer.content.sectionListRenderer
      .contents[0]!.musicPlaylistShelfRenderer.contents;
    const rootSongs = {
      contents: {
        singleColumnBrowseResultsRenderer: {
          tabs: [
            {
              tabRenderer: {
                content: {
                  sectionListRenderer: {
                    contents: [
                      {
                        musicShelfRenderer: {
                          title: { runs: [{ text: 'Songs' }] },
                          contents: page1Rows.slice(0, 2),
                          continuations: [
                            { nextContinuationData: { continuation: 'SHELF_TOKEN' } },
                          ],
                        },
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    };
    const { transport, client } = createClient((url, request) => {
      if (!url.includes('/browse?')) return jsonResponse(500, '{}');
      const body = parseBody(request);
      if (body.browseId === 'VLPLsongs') return jsonResponse(200, rootSongs);
      if (body.continuation === 'SHELF_TOKEN') return jsonResponse(200, playlistPage2Fixture);
      if (body.browseId === 'VLPLsearch') return jsonResponse(200, searchSongsFixture);
      return jsonResponse(500, '{}');
    });
    const songs = await client.browseSongs('VLPLsongs');
    expect(songs.map((song) => song.videoId)).toEqual([
      'ppppppppppp',
      'qqqqqqqqqqq',
      'rrrrrrrrrrr',
    ]);
    expect(transport.calls).toHaveLength(3);
    expect(parseBody(transport.calls[1]!.request).browseId).toBe('VLPLsongs');
    expect(parseBody(transport.calls[2]!.request).continuation).toBe('SHELF_TOKEN');

    const limitedClient = createClient((url) =>
      url.includes('/browse?') ? jsonResponse(200, rootSongs) : jsonResponse(500, '{}'),
    );
    await expect(limitedClient.client.browseSongs('VLPLsongs', null, 1)).resolves.toHaveLength(1);
    expect(limitedClient.transport.calls).toHaveLength(2);

    const fallbackShelf = await client.browseSongs('VLPLsearch', 'PARAMS');
    expect(fallbackShelf).toHaveLength(2);
    const paramsBody = parseBody(transport.calls[3]!.request);
    expect(paramsBody.params).toBe('PARAMS');
  });

  it('fetches search suggestions from the first or fallback host', async () => {
    const direct = createClient((url) =>
      url.startsWith('https://suggestqueries.google.com/')
        ? jsonResponse(200, ['daft', ['daft punk', ' daft punk ', 'daft punk playlist', '', 42]])
        : jsonResponse(500, '{}'),
    );
    await expect(direct.client.fetchSearchSuggestions(' daft ')).resolves.toEqual([
      'daft punk',
      'daft punk playlist',
    ]);
    expect(direct.transport.calls).toHaveLength(1);
    expect(direct.transport.calls[0]?.request.method).toBe('GET');
    expect(direct.transport.calls[0]?.url).toContain('q=daft');

    const fallback = createClient((url) =>
      url.includes('suggestqueries-clients6')
        ? jsonResponse(200, ['x', ['fallback one', 'fallback two']])
        : jsonResponse(500, '{}'),
    );
    await expect(fallback.client.fetchSearchSuggestions('x')).resolves.toEqual([
      'fallback one',
      'fallback two',
    ]);
    expect(fallback.transport.calls).toHaveLength(2);

    const empty = createClient(() => jsonResponse(200, ['x', []]));
    await expect(empty.client.fetchSearchSuggestions('x')).resolves.toEqual([]);
    expect(empty.transport.calls).toHaveLength(2);

    const invalid = createClient(() => jsonResponse(200, 'not json'));
    await expect(invalid.client.fetchSearchSuggestions('x')).resolves.toEqual([]);

    const blank = createClient(() => jsonResponse(500, '{}'));
    await expect(blank.client.fetchSearchSuggestions('   ')).resolves.toEqual([]);
    expect(blank.transport.calls).toHaveLength(0);
  });

  it('exposes http error metadata', () => {
    const error = new InnerTubeHttpError(429);
    expect(error.responseCode).toBe(429);
    expect(error.message).toBe('InnerTube HTTP 429');
    expect(error.name).toBe('InnerTubeHttpError');
  });
});
