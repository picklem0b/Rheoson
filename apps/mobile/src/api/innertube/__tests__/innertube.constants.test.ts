import {
  CLIENT_IDS,
  CONSENT_COOKIES,
  extractPlaylistId,
  FALLBACK_WEB_KEY,
  FALLBACK_WEB_VERSION,
  isValidVisitorData,
  MUSIC_API,
  playlistBrowseId,
  YOUTUBE_API,
  YOUTUBE_MUSIC_ORIGIN,
  YOUTUBE_ORIGIN,
  YOUTUBE_WEB_KEY,
  YOUTUBE_WEB_VERSION,
  YT_HOME_BROWSE_ID,
  YT_LIKED_BROWSE_ID,
} from '../innertube.constants';

describe('innertube constants and helpers', () => {
  it('exposes stable origins, keys and filters', () => {
    expect(MUSIC_API).toBe(`${YOUTUBE_MUSIC_ORIGIN}/youtubei/v1`);
    expect(YOUTUBE_API).toBe(`${YOUTUBE_ORIGIN}/youtubei/v1`);
    expect(CLIENT_IDS.WEB_REMIX).toBe('67');
    expect(CLIENT_IDS.WEB).toBe('1');
    expect(FALLBACK_WEB_KEY).toHaveLength(39);
    expect(FALLBACK_WEB_VERSION).toMatch(/^1\./);
    expect(YOUTUBE_WEB_KEY).toHaveLength(39);
    expect(YOUTUBE_WEB_VERSION).toMatch(/^2\./);
    expect(CONSENT_COOKIES).toContain('CONSENT=');
    expect(YT_HOME_BROWSE_ID).toBe('FEmusic_home');
    expect(YT_LIKED_BROWSE_ID).toBe('VLLM');
  });

  it('extracts playlist ids from urls and raw input', () => {
    expect(extractPlaylistId('https://music.youtube.com/playlist?list=PLabc123&si=xyz')).toBe(
      'PLabc123',
    );
    expect(extractPlaylistId('https://music.youtube.com/watch?v=abc&list=RDabc#frag')).toBe(
      'RDabc',
    );
    expect(extractPlaylistId('https://www.youtube.com/playlist/PLxyz789?si=1')).toBe('PLxyz789');
    expect(extractPlaylistId('  PLraw  ')).toBe('PLraw');
    expect(extractPlaylistId('https://example.com/?list=')).toBe('');
  });

  it('builds browse ids without double prefixes', () => {
    expect(playlistBrowseId('PLabc')).toBe('VLPLabc');
    expect(playlistBrowseId('VLPLabc')).toBe('VLPLabc');
    expect(playlistBrowseId('FEmusic_liked')).toBe('FEmusic_liked');
    expect(playlistBrowseId('MPREb_x')).toBe('MPREb_x');
    expect(playlistBrowseId('UCartist')).toBe('UCartist');
  });

  it('validates visitor data tokens', () => {
    expect(isValidVisitorData('CgtUT0tFTl92aXNpdG9y')).toBe(true);
    expect(isValidVisitorData('abc+/=_-%~abcdef')).toBe(true);
    expect(isValidVisitorData('short')).toBe(false);
    expect(isValidVisitorData('')).toBe(false);
    expect(isValidVisitorData('   ')).toBe(false);
    expect(isValidVisitorData(null)).toBe(false);
    expect(isValidVisitorData(undefined)).toBe(false);
    expect(isValidVisitorData('CgtUT0tFTl92aXNpdG9y!!')).toBe(false);
  });
});
