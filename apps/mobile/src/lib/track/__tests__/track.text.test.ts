import { sha256Hex } from '@/lib/crypto/sha256';
import {
  cleanScrobbleMetadata,
  isPlayCountOrStat,
  listeningTrackKey,
  normalizeTrackText,
  normalizedDiscoveryKey,
  primaryArtist,
  splitArtists,
} from '@/lib/track/track.text';

describe('sha256Hex', () => {
  it('matches known SHA-256 vectors', () => {
    expect(sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(sha256Hex('The quick brown fox jumps over the lazy dog')).toBe(
      'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592',
    );
  });

  it('hashes unicode and long input', () => {
    expect(sha256Hex('héllo 🎵')).toHaveLength(64);
    expect(sha256Hex('a'.repeat(1000))).not.toBe(sha256Hex('a'.repeat(999)));
  });
});

describe('track text helpers', () => {
  it('normalizes whitespace', () => {
    expect(normalizeTrackText('  Song\t Name   ')).toBe('Song Name');
    expect(normalizeTrackText('Song Name')).toBe('Song Name');
  });

  it('recognizes play counts, stats, durations, and years', () => {
    expect(isPlayCountOrStat('973 plays')).toBe(true);
    expect(isPlayCountOrStat('3.4K views')).toBe(true);
    expect(isPlayCountOrStat('2.3M monthly listeners')).toBe(true);
    expect(isPlayCountOrStat('15 ml listens')).toBe(true);
    expect(isPlayCountOrStat('Track 16')).toBe(true);
    expect(isPlayCountOrStat('7,2 Mln riproduzioni')).toBe(true);
    expect(isPlayCountOrStat('1,2\u4e07\u56de\u518d\u751f')).toBe(true);
    expect(isPlayCountOrStat('3:45')).toBe(true);
    expect(isPlayCountOrStat('2024')).toBe(true);
    expect(isPlayCountOrStat('15M monthly')).toBe(true);
    expect(isPlayCountOrStat('')).toBe(false);
    expect(isPlayCountOrStat('  ')).toBe(false);
    expect(isPlayCountOrStat('21 Savage')).toBe(false);
    expect(isPlayCountOrStat('Blink-182')).toBe(false);
    expect(isPlayCountOrStat('The Weeknd')).toBe(false);
    expect(isPlayCountOrStat(null)).toBe(false);
  });

  it('splits composite artists and keeps band names intact', () => {
    expect(splitArtists('Arijit Singh, Badshah')).toEqual(['Arijit Singh', 'Badshah']);
    expect(splitArtists('Alan Walker feat. Au/Ra')).toEqual(['Alan Walker', 'Au', 'Ra']);
    expect(splitArtists('Earth, Wind & Fire')).toEqual(['Earth, Wind & Fire']);
    expect(splitArtists('Tyler, The Creator')).toEqual(['Tyler, The Creator']);
    expect(splitArtists('973 plays')).toEqual([]);
    expect(splitArtists('')).toEqual([]);
    expect(splitArtists(null)).toEqual([]);
    expect(splitArtists('Drake & 21 Savage')).toEqual(['Drake', '21 Savage']);
    expect(primaryArtist('Drake & 21 Savage')).toBe('Drake');
    expect(primaryArtist(null)).toBe('');
  });

  it('cleans scrobble metadata', () => {
    expect(cleanScrobbleMetadata('Song (Official Video)', 'Artist - Topic')).toEqual({
      title: 'Song',
      artist: 'Artist',
    });
    expect(cleanScrobbleMetadata('Song (Official Audio)', 'ArtistVEVO')).toEqual({
      title: 'Song',
      artist: 'Artist',
    });
    expect(cleanScrobbleMetadata('Untouched', '973 plays')).toEqual({
      title: 'Untouched',
      artist: '973 plays',
    });
  });

  it('builds normalized discovery keys and listening keys', () => {
    expect(normalizedDiscoveryKey('Song (Remastered 2020)', 'Artist & Other')).toBe(
      'song|artist',
    );
    expect(normalizedDiscoveryKey('Song (Live)', 'Artist')).toBe('song|artist');
    expect(listeningTrackKey('Song - Topic', 'Artist - Topic')).toBe('song - topic|artist');
    expect(listeningTrackKey('  Song  ', ' Artist ')).toBe('song|artist');
  });
});
