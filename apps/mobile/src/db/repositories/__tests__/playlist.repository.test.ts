import {
  LIKED_SONGS_MODE,
  LIKED_SONGS_TITLE,
  PlaylistRepository,
  type PlaylistRepository as PlaylistRepositoryType,
} from '@/db/repositories/playlist.repository';
import type { GeneratedTrack } from '@/types/library/library.types';

import { openTestDatabase, type TestDb } from '../../__tests__/sqliteTestDb';

function track(name: string, artist: string, url = ''): GeneratedTrack {
  return { name, artist, url };
}

describe('PlaylistRepository', () => {
  let testDb: TestDb;
  let repo: PlaylistRepositoryType;

  beforeEach(async () => {
    testDb = await openTestDatabase();
    repo = new PlaylistRepository(testDb.db);
  });

  afterEach(() => {
    testDb.close();
  });

  it('saves, lists newest first, and reads playlists back with their tracks', async () => {
    const first = await repo.savePlaylist({
      title: 'Road Trip',
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [track('Song A', 'Artist A', 'https://music.youtube.com/watch?v=aaaaaaaaaaa')],
    });
    const second = await repo.savePlaylist({
      title: 'Workout',
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [],
    });

    expect(second.id).toBeGreaterThan(first.id);
    const all = await repo.listPlaylists();
    expect(all.map((item) => item.title)).toEqual(['Workout', 'Road Trip']);
    expect(all[1]).toMatchObject({
      id: first.id,
      subtitle: 'Custom playlist',
      mode: 'custom',
      isPinned: false,
      tracks: [{ name: 'Song A', artist: 'Artist A' }],
    });
    expect(await repo.getPlaylist(first.id)).toEqual(all[1]);
    expect(await repo.getPlaylist(9999)).toBeNull();
  });

  it('returns an existing playlist for the same title and tracks, and suffixes different tracks', async () => {
    const first = await repo.savePlaylist({
      title: 'Mix',
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [track('One', 'Artist')],
    });
    const duplicate = await repo.savePlaylist({
      title: 'mix',
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [track('One', 'Artist')],
    });
    expect(duplicate.id).toBe(first.id);

    const second = await repo.savePlaylist({
      title: 'Mix',
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [track('Two', 'Artist')],
    });
    expect(second.title).toBe('Mix 2');
  });

  it('creates, renames, pins, and deletes custom playlists', async () => {
    const created = await repo.createCustomPlaylist('  Chill  ');
    expect(created.title).toBe('Chill');
    expect(await repo.createCustomPlaylist('chill')).toEqual(created);

    const renamed = await repo.renamePlaylist(created.id, '  Evening  ');
    expect(renamed?.title).toBe('Evening');
    expect((await repo.renamePlaylist(created.id, '   '))?.title).toBe('Evening');
    expect(await repo.renamePlaylist(12345, 'Nope')).toBeNull();

    const covered = await repo.setCustomCover(created.id, ' file:///cover.png ');
    expect(covered?.customCoverUri).toBe('file:///cover.png');
    expect((await repo.setCustomCover(created.id, null))?.customCoverUri).toBeNull();
    expect(await repo.setCustomCover(12345, 'x')).toBeNull();

    const pinned = await repo.setPinned(created.id, true);
    expect(pinned?.isPinned).toBe(true);
    expect(await repo.setPinned(created.id, true)).toEqual(pinned);
    expect(await repo.setPinned(12345, true)).toBeNull();

    await repo.deletePlaylist(created.id);
    expect(await repo.getPlaylist(created.id)).toBeNull();
  });

  it('adds tracks with duplicate rules and removes tracks', async () => {
    const custom = await repo.savePlaylist({
      title: 'Mix',
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [],
    });
    const song = track('Song', 'Artist', 'https://youtu.be/abcdefghijk');
    expect(await repo.addTrackToPlaylist(custom.id, song)).toBe(true);
    expect(await repo.addTrackToPlaylist(custom.id, { ...song })).toBe(false);
    expect(await repo.addTrackToPlaylist(custom.id, { ...song }, true)).toBe(true);
    expect(await repo.removeTrackFromPlaylist(custom.id, song)).toBe(true);
    expect(await repo.removeTrackFromPlaylist(custom.id, song)).toBe(true);
    expect(await repo.removeTrackFromPlaylist(custom.id, song)).toBe(false);
    expect(await repo.removeTrackFromPlaylist(9999, song)).toBe(false);
    expect(await repo.addTrackToPlaylist(9999, song)).toBe(false);

    const generated = await repo.savePlaylist({
      title: 'Album',
      subtitle: 'Album',
      mode: 'generated',
      tracks: [song],
    });
    expect(await repo.addTrackToPlaylist(generated.id, song)).toBe(false);
  });

  it('replaces tracks only when the existing tracks still match', async () => {
    const playlist = await repo.savePlaylist({
      title: 'Mix',
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [track('One', 'Artist')],
    });
    const replacement = [track('Two', 'Artist')];
    expect(
      await repo.replacePlaylistTracks(playlist.id, replacement, [track('Other', 'Artist')]),
    ).toBeNull();
    const updated = await repo.replacePlaylistTracks(playlist.id, replacement, playlist.tracks);
    expect(updated?.tracks).toEqual(replacement);
    expect(await repo.replacePlaylistTracks(9999, replacement)).toBeNull();
  });

  it('manages the built-in Liked Songs list, including like and unlike', async () => {
    const liked = await repo.ensureLikedSongs();
    expect(liked).toMatchObject({
      title: LIKED_SONGS_TITLE,
      mode: LIKED_SONGS_MODE,
      subtitle: 'Songs you like in Rheoson',
      isPinned: true,
    });
    expect(await repo.ensureLikedSongs()).toEqual(liked);
    expect(await repo.createCustomPlaylist('liked songs')).toEqual(liked);

    const song = track('Song', 'Artist', 'https://youtu.be/abcdefghijk');
    const afterLike = await repo.likeTrack(song);
    expect(afterLike.tracks).toHaveLength(1);
    expect(await repo.isTrackLiked(song)).toBe(true);
    expect((await repo.likeTrack(song)).tracks).toHaveLength(1);
    expect(await repo.unlikeTrack(song)).toBe(true);
    expect(await repo.unlikeTrack(song)).toBe(false);
    expect(await repo.isTrackLiked(song)).toBe(false);
    expect(await repo.getLikedSongs()).not.toBeNull();
  });

  it('renames a legacy liked list in place', async () => {
    const legacy = await repo.savePlaylist({
      title: 'Liked Local Song',
      subtitle: 'Old',
      mode: 'custom',
      tracks: [track('Old Favorite', 'Artist')],
    });
    const migrated = await repo.ensureLikedSongs();
    expect(migrated.id).toBe(legacy.id);
    expect(migrated).toMatchObject({
      title: LIKED_SONGS_TITLE,
      mode: LIKED_SONGS_MODE,
      isPinned: true,
      tracks: [{ name: 'Old Favorite' }],
    });
  });

  it('does not rename Liked Songs and tolerates a liked row with another title', async () => {
    const customNamed = await repo.savePlaylist({
      title: 'Renamed Liked',
      subtitle: 'Songs you like in Rheoson',
      mode: LIKED_SONGS_MODE,
      tracks: [],
    });
    expect((await repo.ensureLikedSongs()).title).toBe(LIKED_SONGS_TITLE);
    expect((await repo.getPlaylist(customNamed.id))?.title).toBe(LIKED_SONGS_TITLE);

    expect((await repo.renamePlaylist(customNamed.id, 'Anything'))?.title).toBe(
      LIKED_SONGS_TITLE,
    );
    const liked = await repo.ensureLikedSongs();
    expect((await repo.renamePlaylist(liked.id, 'Other'))?.title).toBe(LIKED_SONGS_TITLE);
  });

  it('trims only unpinned generated playlists and tolerates corrupt tracks JSON', async () => {
    for (let index = 0; index < 4; index += 1) {
      await repo.savePlaylist({
        title: `Generated ${index}`,
        subtitle: 'Mix',
        mode: 'generated',
        tracks: [],
      });
    }
    await repo.trimGeneratedToNewest(2);
    const remaining = await repo.listPlaylists();
    expect(remaining).toHaveLength(2);
    expect(remaining.map((item) => item.title).sort()).toEqual(['Generated 2', 'Generated 3']);

    const pinned = await repo.savePlaylist({
      title: 'Pinned generated',
      subtitle: 'Mix',
      mode: 'generated',
      tracks: [],
    });
    await repo.setPinned(pinned.id, true);
    await repo.trimGeneratedToNewest(1);
    expect(await repo.listPlaylists()).toHaveLength(2);

    await testDb.db.runAsync('UPDATE saved_playlists SET tracksJson = ? WHERE id = ?', [
      '{not json',
      pinned.id,
    ]);
    expect((await repo.getPlaylist(pinned.id))?.tracks).toEqual([]);
  });
});
