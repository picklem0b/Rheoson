import {
  decodeStoredTracks,
  distinctSongs,
  encodeStoredTracks,
  fromStoredTrack,
  generatedTrackKey,
  isLocalAudioPath,
  isLocalFile,
  makeDownloadKey,
  parseYouTubeVideoId,
  sameSongAs,
  toStoredTrack,
  youtubeVideoIdFromTrack,
} from '@/lib/track/track.identity';
import type { GeneratedTrack } from '@/types/library/library.types';

function track(name: string, artist: string, url = ''): GeneratedTrack {
  return { name, artist, url };
}

describe('track identity helpers', () => {
  it('parses YouTube video IDs from every URL form', () => {
    expect(parseYouTubeVideoId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(parseYouTubeVideoId('https://music.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(parseYouTubeVideoId('https://youtube.com/embed/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(parseYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(parseYouTubeVideoId('https://youtube.com/live/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(parseYouTubeVideoId('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parseYouTubeVideoId('https://youtu.be/short')).toBeNull();
    expect(parseYouTubeVideoId('not a url')).toBeNull();
    expect(parseYouTubeVideoId('')).toBeNull();
    expect(youtubeVideoIdFromTrack({ url: 'https://youtu.be/dQw4w9WgXcQ' })).toBe(
      'dQw4w9WgXcQ',
    );
    expect(youtubeVideoIdFromTrack({ url: '' })).toBeNull();
  });

  it('detects local files and download keys', () => {
    expect(isLocalAudioPath('/storage/music/song.mp3')).toBe(true);
    expect(isLocalAudioPath('content://media/1')).toBe(true);
    expect(isLocalAudioPath('file:///song.flac')).toBe(true);
    expect(isLocalAudioPath('https://example.com/song.mp3')).toBe(false);
    expect(isLocalAudioPath(null)).toBe(false);
    expect(isLocalFile({ url: '/song.mp3' })).toBe(true);
    expect(makeDownloadKey(' Song ', ' Artist ')).toBe('artist_song');
  });

  it('matches songs by video ID, normalized key, or trimmed name and artist', () => {
    const byVideo = track('A', 'X', 'https://youtu.be/dQw4w9WgXcQ');
    expect(sameSongAs(byVideo, track('Different', 'Y', 'dQw4w9WgXcQ'))).toBe(true);
    expect(sameSongAs(track('Song  Name', 'Artist'), track('song name', 'ARTIST'))).toBe(true);
    expect(sameSongAs(track('Song', 'Artist'), track('Other', 'Artist'))).toBe(false);
    expect(sameSongAs(track(' ', ''), track(' ', ''))).toBe(false);
    expect(generatedTrackKey(track(' Song  Name ', ' Artist '))).toBe('song name|artist');
  });

  it('deduplicates songs while keeping the first occurrence', () => {
    const songs = [
      track('Song', 'Artist', 'https://youtu.be/aaaaaaaaaaa'),
      track('Other title', 'Other', 'aaaaaaaaaaa'),
      track('Song', 'Artist'),
      track('Second', 'Artist'),
      track('Second', 'Artist'),
      track(' ', 'Artist'),
      track(' ', 'Artist'),
    ];
    expect(distinctSongs(songs).map((item) => item.name)).toEqual([
      'Song',
      'Second',
      ' ',
      ' ',
    ]);
    const single = [track('Only', 'One')];
    expect(distinctSongs(single)).toEqual(single);
    expect(distinctSongs(single)).not.toBe(single);
  });

  it('round-trips stored tracks and tolerates bad JSON', () => {
    const source: GeneratedTrack = {
      name: 'Song',
      artist: 'Artist',
      artworkUrl: 'https://example.com/a.jpg',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      album: 'Album',
      trackNumber: 3,
      discNumber: 1,
      albumArtist: 'Various',
      durationMs: 210000,
      lrcUri: 'file:///lyrics.lrc',
    };
    expect(fromStoredTrack(toStoredTrack(source))).toEqual(source);
    expect(fromStoredTrack({})).toEqual({
      name: '',
      artist: '',
      artworkUrl: null,
      url: '',
      album: null,
      trackNumber: null,
      discNumber: null,
      albumArtist: null,
      durationMs: null,
      lrcUri: null,
    });
    expect(decodeStoredTracks(encodeStoredTracks([source]))).toEqual([source]);
    expect(decodeStoredTracks('{"not":"array"}')).toEqual([]);
    expect(decodeStoredTracks('[null, 5, {"name":"A","artist":"B","url":"u"}]')).toEqual([
      {
        name: 'A',
        artist: 'B',
        url: 'u',
        artworkUrl: null,
        album: null,
        trackNumber: null,
        discNumber: null,
        albumArtist: null,
        durationMs: null,
        lrcUri: null,
      },
    ]);
    expect(() => decodeStoredTracks('{bad')).toThrow();
  });
});
