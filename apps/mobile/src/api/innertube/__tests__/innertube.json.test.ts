import {
  arrayField,
  asJsonObject,
  collectObjects,
  collectObjectsForKeys,
  findStringDeep,
  integerField,
  isJsonObject,
  isPlaylistBrowseEndpoint,
  isSuggestionItem,
  isSuggestionShelf,
  objectArray,
  objField,
  pageTypeToItemType,
  parsePageType,
  runsText,
  stringField,
} from '../innertube.json';

describe('innertube.json helpers', () => {
  it('guards plain objects', () => {
    expect(isJsonObject({})).toBe(true);
    expect(isJsonObject(null)).toBe(false);
    expect(isJsonObject([])).toBe(false);
    expect(isJsonObject('text')).toBe(false);
    expect(asJsonObject([1])).toBeNull();
    expect(asJsonObject({ a: 1 })).toEqual({ a: 1 });
  });

  it('reads fields safely', () => {
    const node = { nested: { id: 'abc' }, list: [1, 'x'], num: 42, flag: false, bad: {} };
    expect(objField(node, 'nested')).toEqual({ id: 'abc' });
    expect(objField(node, 'missing')).toBeNull();
    expect(objField(null, 'nested')).toBeNull();
    expect(arrayField(node, 'list')).toEqual([1, 'x']);
    expect(arrayField(node, 'nested')).toBeNull();
    expect(arrayField(null, 'list')).toBeNull();
    expect(stringField(node, 'num')).toBe('42');
    expect(stringField(node, 'flag')).toBe('false');
    expect(stringField(node, 'bad')).toBeNull();
    expect(stringField(null, 'num')).toBeNull();
    expect(integerField(node, 'num')).toBe(42);
    expect(integerField({ n: 'abc' }, 'n')).toBeNull();
    expect(integerField(null, 'n')).toBeNull();
  });

  it('filters arrays to objects', () => {
    expect(objectArray([{ a: 1 }, null, 'x', { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(objectArray('not an array')).toEqual([]);
  });

  it('collects nested objects by key', () => {
    const root = {
      a: { target: { id: 1 }, child: [{ target: { id: 2 } }] },
      b: { target: 'not an object', other: { target: { id: 3 } } },
    };
    expect(collectObjects(root, 'target')).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(collectObjects(null, 'target')).toEqual([]);
  });

  it('collects objects for several keys in key order', () => {
    const root = {
      second: { id: 's' },
      nested: { first: { id: 'f1' }, second: [{ id: 'skip' }] },
    };
    expect(collectObjectsForKeys(root, ['first', 'second'])).toEqual([{ id: 'f1' }, { id: 's' }]);
    expect(collectObjectsForKeys(null, ['first'])).toEqual([]);
  });

  it('finds the first deep string', () => {
    const root = { a: [{ b: { videoId: 'deep' } }], videoId: 'top' };
    expect(findStringDeep(root, 'videoId')).toBe('top');
    expect(findStringDeep({ a: [{ b: { videoId: 'deep' } }] }, 'videoId')).toBe('deep');
    expect(findStringDeep(null, 'videoId')).toBeNull();
    expect(findStringDeep([{ x: {} }], 'videoId')).toBeNull();
  });

  it('reads runs and simple text', () => {
    expect(runsText({ runs: [{ text: 'Hello ' }, { text: 'World' }] })).toBe('Hello World');
    expect(runsText({ simpleText: ' Simple ' })).toBe('Simple');
    expect(runsText({ runs: [{ text: '  ' }], simpleText: 'Fallback' })).toBe('Fallback');
    expect(runsText({ runs: [] })).toBeNull();
    expect(runsText(null)).toBeNull();
  });

  it('parses page types and item types', () => {
    const nav = {
      browseEndpoint: {
        browseEndpointContextSupportedConfigs: {
          browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_ALBUM' },
        },
      },
    };
    expect(parsePageType(nav)).toBe('MUSIC_PAGE_TYPE_ALBUM');
    expect(parsePageType(null)).toBeNull();
    expect(parsePageType({ watchEndpoint: {} })).toBeNull();
    expect(pageTypeToItemType('MUSIC_PAGE_TYPE_PLAYLIST')).toBe('playlist');
    expect(pageTypeToItemType('MUSIC_PAGE_TYPE_ALBUM')).toBe('album');
    expect(pageTypeToItemType('MUSIC_PAGE_TYPE_AUDIOBOOK')).toBe('album');
    expect(pageTypeToItemType('MUSIC_PAGE_TYPE_ARTIST')).toBe('artist');
    expect(pageTypeToItemType('MUSIC_PAGE_TYPE_PODCAST_SHOW_DETAIL_PAGE')).toBe('podcast');
    expect(pageTypeToItemType('MUSIC_PAGE_TYPE_NON_MUSIC_AUDIO_TRACK')).toBe('episode');
    expect(pageTypeToItemType('MUSIC_PAGE_TYPE_UNKNOWN')).toBeNull();
    expect(pageTypeToItemType(null)).toBeNull();
  });

  it('detects playlist browse endpoints', () => {
    const explicit = {
      browseId: 'MPREb_x',
      browseEndpointContextSupportedConfigs: {
        browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_PLAYLIST' },
      },
    };
    const notPlaylist = {
      browseId: 'VLPLx',
      browseEndpointContextSupportedConfigs: {
        browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_ALBUM' },
      },
    };
    expect(isPlaylistBrowseEndpoint(explicit)).toBe(true);
    expect(isPlaylistBrowseEndpoint(notPlaylist)).toBe(false);
    expect(isPlaylistBrowseEndpoint({ browseId: 'VLPLx' })).toBe(true);
    expect(isPlaylistBrowseEndpoint({ browseId: 'UCx' })).toBe(false);
    expect(isPlaylistBrowseEndpoint(null)).toBe(false);
  });

  it('detects suggestion items', () => {
    expect(
      isSuggestionItem({
        playlistEditEndpoint: { actions: [{ action: 'ACTION_ADD_VIDEO' }] },
      }),
    ).toBe(true);
    expect(
      isSuggestionItem({
        playlistEditEndpoint: {
          actions: [{ action: 'ACTION_ADD_VIDEO' }, { action: 'ACTION_REMOVE_VIDEO' }],
        },
      }),
    ).toBe(false);
    expect(
      isSuggestionItem({ playlistEditEndpoint: { actions: [{ action: 'ACTION_REMOVE_VIDEO' }] } }),
    ).toBe(false);
    expect(isSuggestionItem({})).toBe(false);
  });

  it('detects suggestion shelves', () => {
    expect(isSuggestionShelf({ targetId: 'Music_Suggestions_Feed' })).toBe(true);
    expect(isSuggestionShelf({ title: { runs: [{ text: 'Recommended for you' }] } })).toBe(true);
    expect(
      isSuggestionShelf({
        header: { musicShelfHeaderRenderer: { title: { simpleText: 'Suggestions' } } },
      }),
    ).toBe(true);
    expect(
      isSuggestionShelf({
        header: { musicHeaderRenderer: { title: { runs: [{ text: 'Empfehlungen' }] } } },
      }),
    ).toBe(true);
    expect(
      isSuggestionShelf({
        bottomEndpoint: { browseEndpoint: { browseId: 'Suggestion_Feed' } },
      }),
    ).toBe(true);
    expect(
      isSuggestionShelf({
        contents: [
          {
            musicResponsiveListItemRenderer: {
              playlistEditEndpoint: { actions: [{ action: 'ACTION_ADD_VIDEO' }] },
            },
          },
        ],
      }),
    ).toBe(true);
    expect(
      isSuggestionShelf({
        contents: [
          {
            playlistItemData: { videoId: 'real' },
            playlistEditEndpoint: { actions: [{ action: 'ACTION_ADD_VIDEO' }] },
          },
        ],
      }),
    ).toBe(true);
    expect(
      isSuggestionShelf({
        contents: [
          {
            musicResponsiveListItemRenderer: {
              playlistEditEndpoint: { actions: [{ action: 'ACTION_ADD_VIDEO' }] },
            },
          },
          { musicResponsiveListItemRenderer: { playlistItemData: { videoId: 'real' } } },
        ],
      }),
    ).toBe(false);
    expect(isSuggestionShelf({})).toBe(false);
  });
});
