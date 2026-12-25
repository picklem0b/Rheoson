import {
  DEFAULT_STREAM_USER_AGENT,
  audioStreamMeetsBitrateLimit,
  audioStreamMediaCacheKey,
  type AudioStream,
} from '@/types/music/music.types';

function stream(overrides: Partial<AudioStream> = {}): AudioStream {
  return {
    videoId: 'dQw4w9WgXcQ',
    url: 'https://rr.example.com/audio?itag=140',
    itag: 140,
    mimeType: 'audio/mp4',
    codec: 'mp4a.40.2',
    bitrate: 128000,
    isAdaptive: true,
    clientProfile: 'WEB_REMIX',
    authScope: 'anonymous',
    requestHeaders: {},
    userAgent: DEFAULT_STREAM_USER_AGENT,
    isDrc: false,
    ...overrides,
  };
}

describe('audio stream helpers', () => {
  it('builds a stable cache key', () => {
    expect(audioStreamMediaCacheKey(stream())).toBe(
      'youtube:dQw4w9WgXcQ:WEB_REMIX:140:anonymous:0',
    );
    expect(
      audioStreamMediaCacheKey(
        stream({ itag: null, expiresAtEpochMs: 123, clientProfile: 'IOS' }),
      ),
    ).toBe('youtube:dQw4w9WgXcQ:IOS:-1:anonymous:123');
  });

  it('checks the bitrate limit and rejects non-audio, HLS, and zero bitrate', () => {
    expect(audioStreamMeetsBitrateLimit(stream())).toBe(true);
    expect(audioStreamMeetsBitrateLimit(stream(), null)).toBe(true);
    expect(audioStreamMeetsBitrateLimit(stream(), 256000)).toBe(true);
    expect(audioStreamMeetsBitrateLimit(stream(), 128000)).toBe(true);
    expect(audioStreamMeetsBitrateLimit(stream(), 64000)).toBe(false);
    expect(audioStreamMeetsBitrateLimit(stream({ bitrate: 0 }), 256000)).toBe(false);
    expect(audioStreamMeetsBitrateLimit(stream({ mimeType: 'video/mp4' }), 256000)).toBe(false);
    expect(audioStreamMeetsBitrateLimit(stream({ mimeType: null }), 256000)).toBe(false);
    expect(audioStreamMeetsBitrateLimit(stream({ codec: 'HLS' }), 256000)).toBe(false);
    expect(
      audioStreamMeetsBitrateLimit(
        stream({ url: 'https://example.com/stream.m3u8?x=1' }),
        256000,
      ),
    ).toBe(false);
    expect(
      audioStreamMeetsBitrateLimit(stream({ url: 'no-query' }), 256000),
    ).toBe(true);
  });
});
