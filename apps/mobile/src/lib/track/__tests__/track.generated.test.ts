import {
  generatedTrackFromSearch,
  queueTrackId,
  trackDurationSeconds,
} from '@/lib/track/track.generated';
import type { GeneratedTrack } from '@/types/library/library.types';
import type { YouTubeMusicTrack } from '@/types/music/music.types';

const BASE: GeneratedTrack = {
  name: 'Song',
  artist: 'Artist',
  url: 'https://music.youtube.com/watch?v=dQw4w9WgXcQ',
};

describe('track.generated helpers', () => {
  it('converts a search result into a stored track with a watch URL', () => {
    const search: YouTubeMusicTrack = {
      videoId: 'dQw4w9WgXcQ',
      title: 'Harder, Better, Faster, Stronger',
      artist: 'Daft Punk',
      album: 'Discovery',
      artworkUrl: 'https://example.com/art.jpg',
      durationSeconds: 225,
    };

    expect(generatedTrackFromSearch(search)).toEqual({
      name: 'Harder, Better, Faster, Stronger',
      artist: 'Daft Punk',
      artworkUrl: 'https://example.com/art.jpg',
      url: 'https://music.youtube.com/watch?v=dQw4w9WgXcQ',
      album: 'Discovery',
      durationMs: 225000,
    });
  });

  it('handles missing search fields and zero durations', () => {
    const minimal: YouTubeMusicTrack = {
      videoId: '',
      title: 'No extras',
      artist: 'Nobody',
      durationSeconds: 0,
    };
    const converted = generatedTrackFromSearch(minimal);

    expect(converted.url).toBe('');
    expect(converted.artworkUrl).toBeNull();
    expect(converted.album).toBeNull();
    expect(converted.durationMs).toBeNull();
  });

  it('builds stable queue IDs from video ID, URL, or text', () => {
    expect(queueTrackId(BASE)).toBe('dQw4w9WgXcQ');
    expect(queueTrackId({ name: 'Song', artist: 'Artist', url: '/local/a.mp3' })).toBe(
      '/local/a.mp3',
    );
    expect(queueTrackId({ name: ' Song ', artist: ' Artist ', url: '' })).toBe(
      'song|artist',
    );
  });

  it('converts duration milliseconds to rounded seconds', () => {
    expect(trackDurationSeconds({ durationMs: 225000 })).toBe(225);
    expect(trackDurationSeconds({ durationMs: 0 })).toBeNull();
    expect(trackDurationSeconds({ durationMs: null })).toBeNull();
  });
});
