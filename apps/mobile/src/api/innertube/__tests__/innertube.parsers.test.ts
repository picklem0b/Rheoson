import homeContinuationFixture from '../__fixtures__/home-continuation.json';
import homeFixture from '../__fixtures__/home.json';
import playlistPage1Fixture from '../__fixtures__/playlist-page-1.json';
import playlistPage2Fixture from '../__fixtures__/playlist-page-2.json';
import searchEntitiesFixture from '../__fixtures__/search-entities.json';
import searchPlaylistsFixture from '../__fixtures__/search-playlists.json';
import searchSongsFixture from '../__fixtures__/search-songs.json';
import { isJsonObject, type JsonObject } from '../innertube.json';
import {
  directWatchVideoId,
  extractArtistLine,
  extractArtworkFromHeader,
  extractPlaylistAuthor,
  extractThumbnailsUrl,
  extractTitleFromHeader,
  genericContinuationToken,
  highResolutionArtwork,
  isLikelyArtistDetail,
  parseBackgroundHeroUrl,
  parseCardShelfSong,
  parseCarouselShelf,
  parseDuration,
  parseEntity,
  parseEntityRenderers,
  parseHomeCardData,
  parseHomeChips,
  parseHomeContinuationShelves,
  parseHomeContinuationToken,
  parseHomeFeedSongs,
  parseHomePlayAllButton,
  parseHomeShelves,
  parsePlaylistPanelSong,
  parsePlaylistRenderers,
  parsePlaylistVideoRenderer,
  parseSong,
  parseSongRenderers,
  parseTwoRowEntity,
  parseTwoRowSong,
  parseVideoRenderer,
  playlistHeader,
  playlistTrackContainers,
  playlistTrackContinuationToken,
  trackCountFromHeader,
} from '../innertube.parsers';

function object(value: unknown): JsonObject {
  if (!isJsonObject(value)) {
    throw new Error('Expected fixture object');
  }
  return value;
}

function at(root: unknown, ...keys: (string | number)[]): unknown {
  let current: unknown = root;
  for (const key of keys) {
    if (typeof key === 'number') {
      current = Array.isArray(current) ? current[key] : undefined;
    } else {
      current = isJsonObject(current) ? current[key] : undefined;
    }
  }
  return current;
}

function ucRun(text: string, id: string): JsonObject {
  return { text, navigationEndpoint: { browseEndpoint: { browseId: id } } };
}

function run(text: string, browseId?: string): JsonObject {
  return browseId ? ucRun(text, browseId) : { text };
}

function homeSection(): JsonObject {
  return object(
    at(
      homeFixture,
      'contents',
      'singleColumnBrowseResultsRenderer',
      'tabs',
      0,
      'tabRenderer',
      'content',
      'sectionListRenderer',
    ),
  );
}

function searchSongsRows(): unknown[] {
  return at(
    searchSongsFixture,
    'contents',
    'sectionListRenderer',
    'contents',
    0,
    'musicShelfRenderer',
    'contents',
  ) as unknown[];
}

describe('innertube.parsers basics', () => {
  it('parses duration strings', () => {
    expect(parseDuration('3:33')).toBe(213);
    expect(parseDuration(' 1:02:03 ')).toBe(3723);
    expect(parseDuration('0:00')).toBe(0);
    expect(parseDuration('12')).toBeNull();
    expect(parseDuration('1:2:3:4')).toBeNull();
    expect(parseDuration('1::2')).toBeNull();
    expect(parseDuration('abc')).toBeNull();
    expect(parseDuration('')).toBeNull();
  });

  it('upgrades remote artwork urls', () => {
    expect(highResolutionArtwork('https://lh3.googleusercontent.com/abc=w60-h60')).toBe(
      'https://lh3.googleusercontent.com/abc=w1200-h1200-l90-rj',
    );
    expect(highResolutionArtwork('//yt3.ggpht.com/abc=s90')).toBe(
      'https://yt3.ggpht.com/abc=w1200-h1200-l90-rj',
    );
    expect(highResolutionArtwork('https://i.ytimg.com/vi/abc/hq.jpg')).toBe(
      'https://i.ytimg.com/vi/abc/hq.jpg',
    );
    expect(highResolutionArtwork('https://lh3.googleusercontent.com/plain')).toBe(
      'https://lh3.googleusercontent.com/plain',
    );
  });

  it('extracts artwork from different thumbnail shapes', () => {
    expect(extractThumbnailsUrl(null)).toBeNull();
    expect(extractThumbnailsUrl({})).toBeNull();
    expect(
      extractThumbnailsUrl({
        thumbnailRenderer: {
          musicThumbnailRenderer: {
            thumbnail: { thumbnails: [{ url: 'https://lh3.googleusercontent.com/a=w60' }] },
          },
        },
      }),
    ).toContain('=w1200-h1200-l90-rj');
    expect(
      extractThumbnailsUrl({
        thumbnails: [{ url: 'https://example.com/small.jpg' }, { url: 'https://example.com/large.jpg' }],
      }),
    ).toBe('https://example.com/large.jpg');
    expect(extractThumbnailsUrl({ thumbnails: [{ url: '' }] })).toBeNull();
    expect(extractThumbnailsUrl({ thumbnail: { thumbnails: [] } })).toBeNull();
  });

  it('classifies artist detail strings', () => {
    expect(isLikelyArtistDetail('Artist Name')).toBe(true);
    expect(isLikelyArtistDetail('Song')).toBe(false);
    expect(isLikelyArtistDetail('Video')).toBe(false);
    expect(isLikelyArtistDetail('Album')).toBe(false);
    expect(isLikelyArtistDetail('EP')).toBe(false);
    expect(isLikelyArtistDetail('3:33')).toBe(false);
    expect(isLikelyArtistDetail('2020')).toBe(false);
    expect(isLikelyArtistDetail('1.2M views')).toBe(false);
    expect(isLikelyArtistDetail('100 monthly listeners')).toBe(false);
    expect(isLikelyArtistDetail('2 plays')).toBe(false);
    expect(isLikelyArtistDetail('  ')).toBe(false);
    expect(isLikelyArtistDetail('•')).toBe(false);
  });

  it('extracts the artist line from byline runs', () => {
    expect(extractArtistLine([])).toBeNull();
    expect(extractArtistLine([ucRun('Artist A', 'UC1')])).toBe('Artist A');
    expect(
      extractArtistLine([ucRun('Artist A', 'UC1'), run(' • '), run('Some Album')]),
    ).toBe('Artist A');
    expect(extractArtistLine([run('Plain Artist'), run(' • '), run('3:44')])).toBe('Plain Artist');
    expect(extractArtistLine([run('2019')])).toBeNull();
    expect(extractArtistLine([ucRun('2M monthly listeners', 'UC1')])).toBe('2M monthly listeners');
  });

  it('finds direct watch video ids in priority order', () => {
    const cases: [JsonObject, string][] = [
      [{ playlistItemData: { videoId: 'a' }, navigationEndpoint: { watchEndpoint: { videoId: 'b' } } }, 'a'],
      [{ navigationEndpoint: { watchEndpoint: { videoId: 'b' } } }, 'b'],
      [
        {
          overlay: {
            musicItemThumbnailOverlayRenderer: {
              content: { musicPlayButtonRenderer: { playNavigationEndpoint: { watchEndpoint: { videoId: 'c' } } } },
            },
          },
        },
        'c',
      ],
      [{ onTap: { watchEndpoint: { videoId: 'd' } } }, 'd'],
      [
        {
          flexColumns: [
            { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ navigationEndpoint: { watchEndpoint: { videoId: 'e' } } }] } } },
          ],
        },
        'e',
      ],
      [{ doubleTapCommand: { watchEndpoint: { videoId: 'f' } } }, 'f'],
    ];
    for (const [renderer, id] of cases) {
      expect(directWatchVideoId(renderer)).toBe(id);
    }
    expect(directWatchVideoId({})).toBeNull();
  });
});

describe('innertube.parsers renderers', () => {
  it('parses card shelf songs', () => {
    const card: JsonObject = {
      title: { runs: [run('Card Song')] },
      onTap: { watchEndpoint: { videoId: 'card1' } },
      subtitle: {
        runs: [
          ucRun('Card Artist', 'UCcard'),
          run(' • '),
          run('Card Album', 'MPREb_card'),
          run(' • '),
          run('3:00'),
        ],
      },
      thumbnailRenderer: {
        musicThumbnailRenderer: {
          thumbnail: { thumbnails: [{ url: 'https://lh3.googleusercontent.com/card=w60' }] },
        },
      },
    };
    expect(parseCardShelfSong(card)).toMatchObject({
      videoId: 'card1',
      title: 'Card Song',
      artist: 'Card Artist',
      album: 'Card Album',
      albumBrowseId: 'MPREb_card',
      durationSeconds: 180,
    });
    expect(parseCardShelfSong(card)?.artworkUrl).toContain('=w1200-h1200-l90-rj');
    expect(parseCardShelfSong({ title: { runs: [run('No Id')] } })).toBeNull();
    expect(parseCardShelfSong({ onTap: { watchEndpoint: { videoId: 'x' } } })).toBeNull();
    expect(
      parseCardShelfSong({ title: 'Simple Card', navigationEndpoint: { watchEndpoint: { videoId: 'c2' } } }),
    ).toMatchObject({ videoId: 'c2', title: 'Simple Card', artist: 'Unknown artist' });
  });

  it('parses video renderers', () => {
    expect(
      parseVideoRenderer({
        videoId: 'v1',
        title: { runs: [run('Video One')] },
        ownerText: { runs: [ucRun('Owner', 'UCowner')] },
        lengthText: { simpleText: '4:05' },
        thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/v1/hq.jpg' }] },
      }),
    ).toEqual({
      videoId: 'v1',
      title: 'Video One',
      artist: 'Owner',
      album: null,
      artworkUrl: 'https://i.ytimg.com/vi/v1/hq.jpg',
      durationSeconds: 245,
    });
    expect(
      parseVideoRenderer({
        videoId: 'v2',
        title: { simpleText: 'Two' },
        shortBylineText: { runs: [run('Byline')] },
        lengthSeconds: '300',
      }),
    ).toEqual({
      videoId: 'v2',
      title: 'Two',
      artist: 'Byline',
      album: null,
      artworkUrl: null,
      durationSeconds: 300,
    });
    expect(parseVideoRenderer({ videoId: 'v3' })).toBeNull();
    expect(parseVideoRenderer({ title: { simpleText: 'No id' } })).toBeNull();
    expect(parseVideoRenderer({ videoId: 'v4', title: { simpleText: 'No artist' } })?.artist).toBe(
      'Unknown artist',
    );
  });

  it('parses two row songs from fixtures', () => {
    const twoRow = object(at(homeSection(), 'contents', 0, 'musicCarouselShelfRenderer', 'contents', 0));
    const song = parseTwoRowSong(object(at(twoRow, 'musicTwoRowItemRenderer')));
    expect(song).toMatchObject({
      videoId: 'bbbbbbbbbbb',
      title: 'Made Up Song',
      artist: 'Fake Artist',
      album: 'Fake Album',
      albumBrowseId: 'MPREb_fakealbum',
      durationSeconds: 170,
    });
    expect(song?.artworkUrl).toContain('=w1200-h1200-l90-rj');
    expect(parseTwoRowSong({ title: { runs: [run('No id')] } })).toBeNull();
    expect(parseTwoRowSong({ navigationEndpoint: { watchEndpoint: { videoId: 'x' } } })).toBeNull();
    const titleViaRun = parseTwoRowSong({
      title: { runs: [{ text: 'Run Nav', navigationEndpoint: { watchEndpoint: { videoId: 'run1' } } }] },
    });
    expect(titleViaRun).toMatchObject({ videoId: 'run1', title: 'Run Nav', artist: 'Unknown artist' });
  });

  it('parses playlist video renderers', () => {
    expect(
      parsePlaylistVideoRenderer({
        videoId: 'pv1',
        title: { runs: [run('PV')] },
        shortBylineText: { runs: [run('PV Artist')] },
        lengthSeconds: '123',
        thumbnail: { thumbnails: [{ url: 'https://lh3.googleusercontent.com/x=w60' }] },
      }),
    ).toMatchObject({
      videoId: 'pv1',
      title: 'PV',
      artist: 'PV Artist',
      album: null,
      durationSeconds: 123,
    });
    expect(
      parsePlaylistVideoRenderer({ videoId: 'pv2', title: { simpleText: 'Simple' } }),
    ).toMatchObject({ videoId: 'pv2', title: 'Simple', artist: 'Unknown artist', artworkUrl: null });
    expect(parsePlaylistVideoRenderer({ title: { simpleText: 'No id' } })).toBeNull();
    expect(parsePlaylistVideoRenderer({ videoId: 'pv3' })).toBeNull();
  });

  it('parses playlist panel songs', () => {
    expect(parsePlaylistPanelSong({ videoId: 'p1', title: { simpleText: 'x' }, unplayableText: {} })).toBeNull();
    expect(parsePlaylistPanelSong({ title: { simpleText: 'No id' } })).toBeNull();
    expect(parsePlaylistPanelSong({ videoId: 'p1' })).toBeNull();
    expect(
      parsePlaylistPanelSong({
        videoId: 'pp1',
        title: { runs: [run('Panel Song')] },
        longBylineText: {
          runs: [ucRun('Panel Artist', 'UCp'), run(' • '), run('Panel Album', 'MPREb_panel')],
        },
        lengthText: { runs: [run('2:05')] },
        thumbnail: { thumbnails: [{ url: 'https://lh3.googleusercontent.com/p=w60' }] },
      }),
    ).toMatchObject({
      videoId: 'pp1',
      title: 'Panel Song',
      artist: 'Panel Artist',
      album: 'Panel Album',
      albumBrowseId: 'MPREb_panel',
      durationSeconds: 125,
    });
    expect(
      parsePlaylistPanelSong({
        navigationEndpoint: { watchEndpoint: { videoId: 'pp2' } },
        title: { simpleText: 'Panel Two' },
        shortBylineText: { runs: [run('Byline')] },
      }),
    ).toMatchObject({ videoId: 'pp2', title: 'Panel Two', artist: 'Byline', album: null });
  });

  it('parses responsive song rows', () => {
    const rows = searchSongsRows();
    const first = object(at(rows[0], 'musicResponsiveListItemRenderer'));
    expect(parseSong(first)).toEqual({
      videoId: 'dQw4w9WgXcQ',
      title: 'Never Gonna Give You Up',
      artist: 'Rick Astley',
      album: 'Whenever You Need Somebody',
      artworkUrl: 'https://lh3.googleusercontent.com/abc=w1200-h1200-l90-rj',
      durationSeconds: 213,
      albumBrowseId: 'MPREb_12345678901',
    });
    expect(parseSong(object(at(rows[1], 'musicResponsiveListItemRenderer')))).toBeNull();
    expect(parseSong({ title: { simpleText: 'No id' } })).toBeNull();
    expect(parseSong({ playlistItemData: { videoId: 'noid' } })).toBeNull();
    expect(
      parseSong({
        navigationEndpoint: { watchEndpoint: { videoId: 'fx1' } },
        title: { simpleText: 'Fixed Song' },
        subtitle: { runs: [ucRun('Fixed Artist', 'UCfx'), run(' • '), run('3:00')] },
        lengthSeconds: '150',
      }),
    ).toMatchObject({
      videoId: 'fx1',
      title: 'Fixed Song',
      artist: 'Fixed Artist',
      durationSeconds: 180,
    });
    expect(
      parseSong({
        playlistItemData: { videoId: 'fx2' },
        flexColumns: [
          { musicResponsiveListItemFlexColumnRenderer: { text: { simpleText: 'Flex Simple' } } },
          {
            musicResponsiveListItemFlexColumnRenderer: {
              text: { runs: [ucRun('Flex Artist', 'UCflex'), run(' • '), run('4:05')] },
            },
          },
        ],
      }),
    ).toMatchObject({
      videoId: 'fx2',
      title: 'Flex Simple',
      artist: 'Flex Artist',
      durationSeconds: 245,
    });
  });

  it('collects songs from all renderer shapes and dedupes them', () => {
    expect(parseSongRenderers(null)).toEqual([]);
    expect(parseSongRenderers(searchSongsFixture).map((song) => song.videoId)).toEqual([
      'dQw4w9WgXcQ',
      'aaaaaaaaaaa',
    ]);
    const mixed: JsonObject = {
      musicCardShelfRenderer: {
        title: { runs: [run('Card Song')] },
        onTap: { watchEndpoint: { videoId: 'card1' } },
        subtitle: { runs: [ucRun('Card Artist', 'UCcard')] },
      },
      counterpartRenderer: {
        playlistPanelVideoRenderer: {
          videoId: 'twin1',
          title: { runs: [run('Twin')] },
        },
      },
      items: [
        {
          playlistPanelVideoRenderer: {
            videoId: 'panel1',
            title: { runs: [run('Panel')] },
            longBylineText: { runs: [run('Panel Artist')] },
          },
        },
        {
          playlistVideoRenderer: {
            videoId: 'pv1',
            title: { runs: [run('Playlist Video')] },
            shortBylineText: { runs: [run('PV Artist')] },
          },
        },
        {
          playlistVideoRenderer: {
            videoId: 'card1',
            title: { runs: [run('Duplicate Card')] },
          },
        },
        {
          playlistPanelVideoRenderer: {
            videoId: 'panel1',
            title: { runs: [run('Duplicate Panel')] },
          },
        },
      ],
    };
    expect(parseSongRenderers(mixed).map((song) => song.videoId)).toEqual([
      'card1',
      'panel1',
      'pv1',
    ]);
    const videoOnly = {
      videoRenderer: {
        videoId: 'v1',
        title: { runs: [run('Video One')] },
        ownerText: { runs: [ucRun('Owner', 'UCowner')] },
        lengthText: { simpleText: '3:00' },
      },
    };
    expect(parseSongRenderers(videoOnly).map((song) => song.videoId)).toEqual(['v1']);
  });

  it('parses songs from the home feed', () => {
    const songs = parseHomeFeedSongs(homeFixture);
    const ids = songs.map((song) => song.videoId);
    expect(ids).toEqual(expect.arrayContaining(['bbbbbbbbbbb', 'ddddddddddd']));
    expect(new Set(ids).size).toBe(ids.length);
    expect(parseHomeFeedSongs({})).toEqual([]);
  });
});

describe('innertube.parsers entities and playlists', () => {
  it('parses artist and album entities', () => {
    expect(parseEntity({}, 'artist')).toBeNull();
    expect(parseEntity({ navigationEndpoint: {} }, 'artist')).toBeNull();
    expect(parseEntity({ navigationEndpoint: { browseEndpoint: { browseId: 'UCx' } } }, 'artist')).toBeNull();
    expect(
      parseEntity(
        object(at(searchEntitiesFixture, 'contents', 'sectionListRenderer', 'contents', 0, 'musicShelfRenderer', 'contents', 2, 'musicResponsiveListItemRenderer')),
        'artist',
      ),
    ).toBeNull();
    expect(
      parseEntity(
        object(at(searchEntitiesFixture, 'contents', 'sectionListRenderer', 'contents', 0, 'musicShelfRenderer', 'contents', 4, 'musicResponsiveListItemRenderer')),
        'artist',
      ),
    ).toBeNull();
    expect(
      parseEntity(
        object(at(searchEntitiesFixture, 'contents', 'sectionListRenderer', 'contents', 0, 'musicShelfRenderer', 'contents', 2, 'musicResponsiveListItemRenderer')),
        'album',
      ),
    ).toBeNull();
    const artists = parseEntityRenderers(searchEntitiesFixture, 'artist');
    expect(artists).toEqual([
      {
        kind: 'artist',
        name: 'Daft Punk',
        artist: null,
        subtitle: '2M monthly listeners',
        browseId: 'UCartist001',
        playlistId: null,
        artworkUrl: 'https://lh3.googleusercontent.com/entity=w1200-h1200-l90-rj',
      },
    ]);
    const albums = parseEntityRenderers(searchEntitiesFixture, 'album');
    expect(albums.map((album) => album.name)).toEqual(['Discovery', 'Album Playlist']);
    expect(albums[0]).toMatchObject({
      kind: 'album',
      artist: 'Daft Punk',
      subtitle: 'Daft Punk • 2001',
      browseId: 'MPREb_album001',
    });
    expect(
      parseEntity(
        {
          navigationEndpoint: { browseEndpoint: { browseId: 'MPREb_bad' } },
          flexColumns: [
            { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('No Details')] } } },
            { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('Artist')] } } },
          ],
          some: { playlistId: 'PLdeep' },
        },
        'album',
      ),
    ).toMatchObject({ kind: 'album', name: 'No Details', subtitle: null, playlistId: 'PLdeep', artworkUrl: null });
  });

  it('parses two row entities', () => {
    expect(parseTwoRowEntity({}, 'artist')).toBeNull();
    expect(
      parseTwoRowEntity(
        { title: { runs: [run('No Browse')] }, navigationEndpoint: { browseEndpoint: {} } },
        'artist',
      ),
    ).toBeNull();
    expect(
      parseTwoRowEntity(
        {
          title: { runs: [run('Album Named')] },
          navigationEndpoint: { browseEndpoint: { browseId: 'MPREb_two' } },
          subtitle: { runs: [ucRun('Two Artist', 'UCtwo'), run(' • '), run('Album'), run(' • '), run('2022')] },
          thumbnailRenderer: { musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: '//lh3.googleusercontent.com/two=w60' }] } } },
        },
        'album',
      ),
    ).toMatchObject({
      kind: 'album',
      name: 'Album Named',
      artist: 'Two Artist',
      subtitle: 'Two Artist • 2022',
      browseId: 'MPREb_two',
      artworkUrl: 'https://lh3.googleusercontent.com/two=w1200-h1200-l90-rj',
    });
    expect(
      parseTwoRowEntity(
        {
          title: { simpleText: 'Artist Single' },
          navigationEndpoint: { browseEndpoint: { browseId: 'UCtwo' } },
        },
        'artist',
      ),
    ).toMatchObject({ kind: 'artist', name: 'Artist Single', artist: null, artworkUrl: null });
    expect(
      parseTwoRowEntity(
        {
          title: { runs: [run('UC Artist')] },
          navigationEndpoint: { browseEndpoint: { browseId: 'MPREb_two' } },
        },
        'artist',
      ),
    ).toBeNull();
    expect(
      parseTwoRowEntity(
        { title: { runs: [run('Bad Prefix')] }, navigationEndpoint: { browseEndpoint: { browseId: 'UCbad' } } },
        'album',
      ),
    ).toBeNull();
    expect(
      parseTwoRowEntity(
        {
          title: { runs: [run('Playlist Only')] },
          navigationEndpoint: { browseEndpoint: { browseId: 'VLPLbad' } },
          subtitle: { runs: [run('Playlist')] },
        },
        'album',
      ),
    ).toBeNull();
    expect(
      parseTwoRowEntity(
        {
          title: { runs: [run('Album Playlist')] },
          navigationEndpoint: { browseEndpoint: { browseId: 'VLPLgood' } },
          subtitle: { runs: [run('Playlist')] },
          thumbnail: { thumbnails: [{ url: 'https://example.com/two.jpg' }] },
        },
        'album',
      ),
    ).toMatchObject({ kind: 'album', name: 'Album Playlist', browseId: 'VLPLgood', artworkUrl: 'https://example.com/two.jpg' });
    expect(
      parseTwoRowEntity(
        { title: { simpleText: 'No Name' }, navigationEndpoint: { browseEndpoint: { browseId: 'UCnone' } } },
        'artist',
      ),
    ).toMatchObject({ name: 'No Name' });
    expect(
      parseTwoRowEntity(
        { title: { simpleText: '' }, navigationEndpoint: { browseEndpoint: { browseId: 'UCnone' } } },
        'artist',
      ),
    ).toBeNull();
    expect(parseEntityRenderers({}, 'artist')).toEqual([]);
  });

  it('parses playlist summaries from fixture', () => {
    const playlists = parsePlaylistRenderers(searchPlaylistsFixture);
    expect(playlists).toEqual([
      {
        id: 'PLmix001',
        title: 'Chill Mix',
        author: 'Author A',
        trackCountText: '25 songs',
        artworkUrl: 'https://lh3.googleusercontent.com/mix=w1200-h1200-l90-rj',
      },
      {
        id: 'RDCLAK5uy_mix',
        title: 'Radio Mix',
        author: 'YouTube Music',
        trackCountText: '50 tracks',
        artworkUrl: 'https://lh3.googleusercontent.com/radio=w1200-h1200-l90-rj',
      },
      {
        id: 'PLtworow',
        title: 'Two Row Playlist',
        author: 'Creator',
        trackCountText: '10 songs',
        artworkUrl: 'https://lh3.googleusercontent.com/tworow=w1200-h1200-l90-rj',
      },
    ]);
    const grid: JsonObject = {
      playlistRenderer: {
        navigationEndpoint: { browseEndpoint: { browseId: 'VLPLgrid' } },
        title: { simpleText: 'Grid List' },
        subtitle: { runs: [run('Grid Author'), run(' • '), run('4 tracks')] },
        thumbnail: { thumbnails: [{ url: 'https://example.com/grid.jpg' }] },
      },
    };
    expect(parsePlaylistRenderers(grid)).toEqual([
      {
        id: 'PLgrid',
        title: 'Grid List',
        author: 'Grid Author',
        trackCountText: '4 tracks',
        artworkUrl: 'https://example.com/grid.jpg',
      },
    ]);
    expect(
      parsePlaylistRenderers({
        contents: [
          {
            musicResponsiveListItemRenderer: {
              onTap: { browseEndpoint: { browseId: 'VLPLonTap' } },
              flexColumns: [
                { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('On Tap')] } } },
                { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('Playlist')] } } },
              ],
            },
          },
          {
            musicResponsiveListItemRenderer: {
              onTap: { browseEndpoint: { browseId: 'VLPLonTap' } },
              flexColumns: [
                { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('Duplicate')] } } },
              ],
            },
          },
          {
            musicResponsiveListItemRenderer: {
              onTap: { browseEndpoint: { browseId: 'MPREb_skip' } },
              flexColumns: [
                { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('Not Playlist')] } } },
              ],
            },
          },
          {
            musicResponsiveListItemRenderer: {
              flexColumns: [
                { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('No Nav')] } } },
              ],
            },
          },
          {
            musicResponsiveListItemRenderer: {
              onTap: { browseEndpoint: { browseId: 'VLPLnoTitle' } },
            },
          },
        ],
      }),
    ).toEqual([
      {
        id: 'PLonTap',
        title: 'On Tap',
        author: null,
        trackCountText: null,
        artworkUrl: null,
      },
    ]);
  });
});

describe('innertube.parsers home', () => {
  it('parses full home shelves, chips, token and background', () => {
    const shelves = parseHomeShelves(homeFixture);
    expect(shelves).toHaveLength(3);
    const [quick, mixed, podcasts] = shelves;
    expect(quick).toMatchObject({
      title: 'Quick picks',
      subtitle: 'Because you liked X',
      strapline: 'Because you liked X',
      moreBrowseId: null,
      playAllButton: { text: 'Play all', watchVideoId: 'bbbbbbbbbbb' },
      sourceItemCount: 3,
    });
    expect(quick.items.map((item) => item.kind)).toEqual(['track', 'playlist', 'podcastShow']);
    const track = quick.items[0];
    if (track.kind !== 'track') throw new Error('Expected track');
    expect(track.track).toMatchObject({ videoId: 'bbbbbbbbbbb', title: 'Made Up Song' });
    expect(track.caption).toBe('Because you liked X');
    expect(track.cardData).toMatchObject({
      isTwoRow: true,
      watchVideoId: 'bbbbbbbbbbb',
      firstSubtitleBrowseId: 'UCfakeartist',
      largeArtworkUrl: 'https://lh3.googleusercontent.com/fake=w544-h544',
    });
    const playlist = quick.items[1];
    if (playlist.kind !== 'playlist') throw new Error('Expected playlist');
    expect(playlist.playlist).toMatchObject({
      id: 'PLcommunity',
      title: 'Community Mix',
      author: 'Mix Creator',
      trackCountText: '20 songs',
    });
    expect(playlist.collageArtworkUrls).toEqual([
      'https://example.com/c1.jpg',
      'https://example.com/c2.jpg',
    ]);
    expect(playlist.previewSongs.map((song) => song.videoId)).toEqual(['ccccccccccc']);
    expect(playlist.itemType).toBe('playlist');
    expect(playlist.cardData).toMatchObject({
      browseId: 'VLPLcommunity',
      pageType: 'MUSIC_PAGE_TYPE_PLAYLIST',
      firstSubtitleBrowseId: 'UCmixcreator',
    });
    const show = quick.items[2];
    if (show.kind !== 'podcastShow') throw new Error('Expected podcast show');
    expect(show).toMatchObject({
      browseId: 'MPSP123',
      title: 'Fake Podcast',
      author: 'Podcast Host',
      itemType: 'podcast_show',
    });

    expect(mixed.items.map((item) => item.kind)).toEqual(['track', 'playlist']);
    const responsive = mixed.items[1];
    if (responsive.kind !== 'playlist') throw new Error('Expected responsive playlist');
    expect(responsive.playlist).toMatchObject({
      id: 'PLshelf',
      title: 'Shelf Playlist',
      author: 'Shelf Author',
      artworkUrl: 'https://lh3.googleusercontent.com/shelf=w1200-h1200-l90-rj',
    });
    expect(mixed.playAllButton).toBeNull();

    expect(podcasts.items).toHaveLength(1);
    const episode = podcasts.items[0];
    if (episode.kind !== 'podcastEpisode') throw new Error('Expected podcast episode');
    expect(episode).toMatchObject({
      videoId: 'eeeeeeeeeee',
      title: 'Episode One',
      showName: 'Podcast Show',
      showBrowseId: 'MPSPshow1',
      subtitle: 'Yesterday • 30 min',
      durationText: '32 min',
      progressFraction: 0.5,
      artworkUrl: 'https://example.com/ep1.jpg',
      thumbnailUrls: ['https://example.com/ep1.jpg'],
      aspectRatio: 'MUSIC_TWO_ROW_ITEM_THUMBNAIL_ASPECT_RATIO_RECTANGLE_16_9',
      itemType: 'podcast_episode',
    });

    expect(parseHomeChips(homeFixture)).toEqual([
      { title: 'Workout', params: 'chipParams1', browseId: 'FEmusic_home' },
    ]);
    expect(parseHomeContinuationToken(homeFixture)).toBe('HOME_CONT_1');
    expect(parseBackgroundHeroUrl(homeFixture)).toBe('https://example.com/bg.jpg');
  });

  it('parses home continuation shelves', () => {
    const shelves = parseHomeContinuationShelves(homeContinuationFixture);
    expect(shelves).toHaveLength(1);
    expect(shelves[0]).toMatchObject({ title: 'More picks' });
    expect(shelves[0].items[0]).toMatchObject({
      kind: 'track',
      track: { videoId: 'fffffffffff', title: 'Late Song' },
    });
    expect(parseHomeContinuationToken(homeContinuationFixture)).toBe('HOME_CONT_2');
  });

  it('parses home card data and play-all buttons', () => {
    const quickItem = object(at(homeSection(), 'contents', 0, 'musicCarouselShelfRenderer', 'contents', 0, 'musicTwoRowItemRenderer'));
    expect(parseHomeCardData(quickItem)).toMatchObject({
      isTwoRow: true,
      pageType: null,
      watchVideoId: 'bbbbbbbbbbb',
      firstSubtitleBrowseId: 'UCfakeartist',
      firstSubtitlePageType: null,
      viewsText: null,
      playsText: null,
      largeArtworkUrl: 'https://lh3.googleusercontent.com/fake=w544-h544',
    });
    const card = parseHomeCardData({
      navigationEndpoint: {
        browseEndpoint: {
          browseId: 'VLPLcard',
          browseEndpointContextSupportedConfigs: {
            browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_PLAYLIST' },
          },
        },
      },
      subtitle: {
        runs: [
          {
            text: 'Author',
            navigationEndpoint: {
              browseEndpoint: {
                browseId: 'UCauthor',
                browseEndpointContextSupportedConfigs: {
                  browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_ARTIST' },
                },
              },
            },
          },
          run(' • '),
          run('1.2M views'),
          run(' • '),
          run('5K plays'),
        ],
      },
      thumbnailRenderer: {
        musicThumbnailRenderer: {
          thumbnail: {
            thumbnails: [
              { url: 'https://example.com/small', width: '120' },
              { url: 'https://example.com/large', width: '720' },
            ],
          },
        },
      },
    });
    expect(card).toMatchObject({
      browseId: 'VLPLcard',
      pageType: 'MUSIC_PAGE_TYPE_PLAYLIST',
      firstSubtitleBrowseId: 'UCauthor',
      firstSubtitlePageType: 'MUSIC_PAGE_TYPE_ARTIST',
      viewsText: '1.2M views',
      playsText: '5K plays',
      largeArtworkUrl: 'https://example.com/large',
    });
    const thumbFallback = parseHomeCardData({
      thumbnail: { thumbnails: [{ url: 'https://example.com/direct', width: '240' }] },
    });
    expect(thumbFallback.largeArtworkUrl).toBe('https://example.com/direct');
    expect(parseHomePlayAllButton({})).toBeNull();
  });

  it('handles empty and loose carousel shapes', () => {
    expect(parseCarouselShelf({})).toBeNull();
    expect(
      parseCarouselShelf({ header: { musicCarouselShelfBasicHeaderRenderer: {} }, contents: [] }),
    ).toBeNull();
    expect(
      parseCarouselShelf({
        header: { musicCarouselShelfBasicHeaderRenderer: { title: { runs: [run('No Contents')] } } },
      }),
    ).toBeNull();
    const manual: JsonObject = {
      header: { musicShelfHeaderRenderer: { title: { runs: [run('Manual Shelf')] } } },
      contents: [
        null,
        {
          musicTwoRowItemRenderer: {
            title: { runs: [run('Artist Card')] },
            navigationEndpoint: { browseEndpoint: { browseId: 'UCx' } },
          },
        },
        {
          musicTwoRowItemRenderer: {
            navigationEndpoint: { browseEndpoint: { browseId: 'VLPLnotitle' } },
          },
        },
        { musicMultiRowListItemRenderer: { title: { runs: [run('No Video')] } } },
        {
          musicResponsiveListItemRenderer: {
            navigationEndpoint: { browseEndpoint: { browseId: 'VLPLnoTitle' } },
          },
        },
        {
          musicResponsiveListItemRenderer: {
            navigationEndpoint: { browseEndpoint: { browseId: 'VLPLmanual' } },
            flexColumns: [
              { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('Manual Playlist')] } } },
              { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('First Author')] } } },
            ],
          },
        },
        {
          musicResponsiveListItemRenderer: {
            playlistItemData: { videoId: 'manualTrack' },
            flexColumns: [
              { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [run('Manual Track')] } } },
              {
                musicResponsiveListItemFlexColumnRenderer: {
                  text: { runs: [ucRun('Manual Artist', 'UCm'), run(' • '), run('2:00')] },
                },
              },
            ],
          },
        },
      ],
    };
    const parsed = parseCarouselShelf(manual);
    expect(parsed).not.toBeNull();
    expect(parsed?.title).toBe('Manual Shelf');
    expect(parsed?.items.map((item) => item.kind)).toEqual(['playlist', 'track']);
    expect(parsed?.sourceItemCount).toBe(7);
    expect(parsed?.playAllButton).toBeNull();
    expect(parsed?.moreBrowseId).toBeNull();
    expect(parseHomeShelves(null)).toEqual([]);
    expect(parseHomeShelves({ musicCarouselShelfRenderer: manual })).toHaveLength(1);
    expect(parseHomeContinuationShelves(null)).toEqual([]);
    expect(parseHomeContinuationShelves({ musicCarouselShelfRenderer: manual })).toHaveLength(1);
  });

  it('parses home chips fallbacks and rejects empty data', () => {
    expect(parseHomeChips(null)).toEqual([]);
    expect(parseHomeChips({})).toEqual([]);
    expect(
      parseHomeChips({
        chipCloudRenderer: {
          chips: [
            null,
            { chipCloudChipRenderer: { text: { runs: [run('No Params')] }, navigationEndpoint: { browseEndpoint: { browseId: 'FEmusic_home' } } } },
            { chipCloudChipRenderer: { navigationEndpoint: { browseEndpoint: { params: 'orphan' } } } },
            {
              chipCloudChipRenderer: {
                text: { runs: [run('Valid')] },
                navigationEndpoint: { browseEndpoint: { params: 'p1' } },
              },
            },
          ],
        },
      }),
    ).toEqual([{ title: 'Valid', params: 'p1', browseId: null }]);
    expect(parseHomeContinuationToken(null)).toBeNull();
    expect(parseHomeContinuationToken({})).toBeNull();
    expect(
      parseHomeContinuationToken({
        onResponseReceivedEndpoints: [{ continuationCommand: { token: 'GENERIC' } }],
      }),
    ).toBe('GENERIC');
    expect(parseBackgroundHeroUrl(null)).toBeNull();
    expect(parseBackgroundHeroUrl({})).toBeNull();
    expect(
      parseBackgroundHeroUrl({
        background: {
          musicThumbnailRenderer: {
            thumbnail: {
              thumbnails: [
                { url: 'https://example.com/first.jpg' },
                { url: 'https://example.com/REDACTED' },
                { url: '  ' },
              ],
            },
          },
        },
      }),
    ).toBe('https://example.com/first.jpg');
  });
});

describe('innertube.parsers playlist pages', () => {
  it('parses header metadata from the playlist fixture', () => {
    const header = playlistHeader(playlistPage1Fixture);
    expect(header).not.toBeNull();
    expect(extractTitleFromHeader(header, playlistPage1Fixture)).toBe('Road Trip');
    expect(extractPlaylistAuthor(header)).toBe('Mix Maker');
    expect(extractArtworkFromHeader(header, playlistPage1Fixture)).toBe(
      'https://lh3.googleusercontent.com/playlist=w1200-h1200-l90-rj',
    );
    expect(trackCountFromHeader(header)).toBe(5);
  });

  it('handles header shapes and fallbacks', () => {
    expect(playlistHeader(null)).toBeNull();
    expect(playlistHeader('not json')).toBeNull();
    expect(extractTitleFromHeader(null, {})).toBeNull();
    expect(extractTitleFromHeader(null, {
      musicResponsiveHeaderRenderer: { title: { runs: [run('Collected Title')] } },
    })).toBe('Collected Title');
    expect(
      extractTitleFromHeader({ header: { musicDetailHeaderRenderer: { title: { runs: [run('Nested')] } } } }, {}),
    ).toBe('Nested');
    expect(extractTitleFromHeader({ title: { simpleText: 'Simple Title' } }, {})).toBe('Simple Title');
    expect(
      playlistHeader({ header: { musicDetailHeaderRenderer: { title: { runs: [run('Detail')] } } } }),
    ).not.toBeNull();
    expect(
      playlistHeader({
        header: {
          musicEditablePlaylistDetailHeaderRenderer: {
            header: { musicResponsiveHeaderRenderer: { title: { runs: [run('Editable')] } } },
          },
        },
      }),
    ).not.toBeNull();
    expect(
      playlistHeader({ some: { musicResponsiveHeaderRenderer: { title: { runs: [run('Deep')] } } } }),
    ).not.toBeNull();
    expect(extractPlaylistAuthor(null)).toBeNull();
    expect(extractPlaylistAuthor({ straplineTextOne: { runs: [run('Strap')] } })).toBe('Strap');
    expect(extractPlaylistAuthor({ secondSubtitle: { runs: [run('Second')] } })).toBe('Second');
    expect(extractPlaylistAuthor({})).toBeNull();
    expect(extractArtworkFromHeader(null, {})).toBeNull();
    expect(
      extractArtworkFromHeader(null, {
        musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: 'https://example.com/art.jpg' }] } },
      }),
    ).toBe('https://example.com/art.jpg');
    expect(trackCountFromHeader(null)).toBeNull();
    expect(trackCountFromHeader({ secondSubtitle: { runs: [run('Playlist')] } })).toBeNull();
    expect(trackCountFromHeader({ secondSubtitle: { runs: [run('Songs')] } })).toBeNull();
    expect(trackCountFromHeader({ secondSubtitle: { runs: [run('Tracks')] } })).toBeNull();
    expect(
      trackCountFromHeader({ secondSubtitle: { runs: [run('1,234 songs')] } }),
    ).toBe(1234);
  });

  it('collects playlist track containers from many shapes', () => {
    expect(playlistTrackContainers(playlistPage1Fixture)).toHaveLength(1);
    expect(playlistTrackContainers(playlistPage2Fixture)).toHaveLength(1);
    expect(playlistTrackContainers(null)).toEqual([]);
    expect(
      playlistTrackContainers({
        musicPlaylistShelfRenderer: { targetId: 'Suggestions', contents: [] },
      }),
    ).toEqual([]);
    expect(playlistTrackContainers(searchSongsFixture)).toHaveLength(1);
    expect(
      playlistTrackContainers({
        continuationContents: {
          musicShelfContinuation: { contents: [] },
        },
      }),
    ).toHaveLength(1);
    const appendedItems = [
      { musicResponsiveListItemRenderer: { playlistItemData: { videoId: 'appended' } } },
    ];
    const fromActions = playlistTrackContainers({
      onResponseReceivedActions: [
        {
          appendContinuationItemsAction: {
            targetId: 'Suggestion_feed',
            continuationItems: appendedItems,
          },
        },
        {
          reloadContinuationItemsCommand: {
            targetId: 'playlist',
            continuationItems: appendedItems,
          },
        },
      ],
    });
    expect(fromActions).toEqual([appendedItems]);
    expect(
      playlistTrackContainers({
        onResponseReceivedActions: [
          {
            appendContinuationItemsAction: {
              targetId: 'playlist',
              continuationItems: [
                {
                  musicResponsiveListItemRenderer: {
                    playlistEditEndpoint: { actions: [{ action: 'ACTION_ADD_VIDEO' }] },
                  },
                },
              ],
            },
          },
        ],
      }),
    ).toEqual([]);
    expect(
      playlistTrackContainers({
        onResponseReceivedCommands: [{ noopCommand: {} }],
      }),
    ).toEqual([]);
  });

  it('extracts continuation tokens', () => {
    const container = playlistTrackContainers(playlistPage1Fixture)[0];
    expect(playlistTrackContinuationToken(container)).toBe('PAGE2_TOKEN');
    expect(
      playlistTrackContinuationToken([
        { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 'ARR' } } } },
      ]),
    ).toBe('ARR');
    expect(
      playlistTrackContinuationToken({
        continuationEndpoint: { continuationCommand: { token: 'DIRECT' } },
      }),
    ).toBe('DIRECT');
    expect(playlistTrackContinuationToken({})).toBeNull();
    expect(
      playlistTrackContinuationToken({
        contents: [{ continuationItemRenderer: { continuationEndpoint: {} } }],
      }),
    ).toBeNull();
    expect(
      playlistTrackContinuationToken({
        continuations: [{ nextContinuationData: { continuation: 'NEXT' } }],
      }),
    ).toBe('NEXT');
    expect(genericContinuationToken({ continuationCommand: { token: 'CMD' } })).toBe('CMD');
    expect(genericContinuationToken({ x: { nextContinuationData: { continuation: 'NCD' } } })).toBe(
      'NCD',
    );
    expect(genericContinuationToken({})).toBeNull();
  });
});
