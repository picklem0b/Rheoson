import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TrackMenuSheet } from '@/features/player/TrackMenuSheet';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import { useSetTrackLiked } from '@/hooks/library/useSetTrackLiked';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { GeneratedTrack } from '@/types/library/library.types';

jest.mock('@/hooks/library/useLikedSongs', () => ({
  useLikedSongs: jest.fn(),
}));
jest.mock('@/hooks/library/useSetTrackLiked', () => ({
  useSetTrackLiked: jest.fn(),
}));

const mockUseLikedSongs = jest.mocked(useLikedSongs);
const mockUseSetTrackLiked = jest.mocked(useSetTrackLiked);

const TRACK_A: GeneratedTrack = {
  name: 'One More Time',
  artist: 'Daft Punk',
  url: 'https://www.youtube.com/watch?v=track000001',
  album: 'Discovery',
  durationMs: 320000,
};
const TRACK_B: GeneratedTrack = {
  name: 'Aerodynamic',
  artist: 'Daft Punk',
  url: 'https://www.youtube.com/watch?v=track000002',
  durationMs: 213000,
};

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSheet(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('TrackMenuSheet', () => {
  let mutate: jest.Mock;
  let onClose: jest.Mock;
  let onAddToPlaylist: jest.Mock;

  beforeEach(() => {
    resetPlayerStoreForTests();
    mutate = jest.fn();
    onClose = jest.fn();
    onAddToPlaylist = jest.fn();
    mockUseLikedSongs.mockReturnValue({ data: [] } as never);
    mockUseSetTrackLiked.mockReturnValue({ mutate } as never);
  });

  it('shows track info and plays a track now', async () => {
    const { getByText, getByTestId } = await renderSheet(
      <TrackMenuSheet
        track={TRACK_A}
        onClose={onClose}
        onAddToPlaylist={onAddToPlaylist}
      />,
    );

    expect(getByText('Track options')).toBeTruthy();
    expect(getByText('One More Time')).toBeTruthy();
    expect(getByText('Daft Punk')).toBeTruthy();

    await fireEvent.press(getByTestId('trackMenu.playNow'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A]);
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it('inserts after the current track and appends to the queue', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await renderSheet(
      <TrackMenuSheet
        track={TRACK_B}
        onClose={onClose}
        onAddToPlaylist={onAddToPlaylist}
      />,
    );

    await fireEvent.press(getByTestId('trackMenu.playNext'));
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A, TRACK_B]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('adds a track to the end of the queue', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await renderSheet(
      <TrackMenuSheet
        track={TRACK_B}
        onClose={onClose}
        onAddToPlaylist={onAddToPlaylist}
      />,
    );

    await fireEvent.press(getByTestId('trackMenu.addToQueue'));
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A, TRACK_B]);
  });

  it('shows Like and calls the liked mutation with the new state', async () => {
    const { getByText, getByTestId } = await renderSheet(
      <TrackMenuSheet
        track={TRACK_A}
        onClose={onClose}
        onAddToPlaylist={onAddToPlaylist}
      />,
    );

    expect(getByText('Like')).toBeTruthy();
    await fireEvent.press(getByTestId('trackMenu.like'));
    expect(mutate).toHaveBeenCalledWith({ track: TRACK_A, liked: true });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows Unlike when the track is already liked', async () => {
    mockUseLikedSongs.mockReturnValue({ data: [TRACK_A] } as never);
    const { getByText, getByTestId } = await renderSheet(
      <TrackMenuSheet
        track={TRACK_A}
        onClose={onClose}
        onAddToPlaylist={onAddToPlaylist}
      />,
    );

    expect(getByText('Unlike')).toBeTruthy();
    await fireEvent.press(getByTestId('trackMenu.like'));
    expect(mutate).toHaveBeenCalledWith({ track: TRACK_A, liked: false });
  });

  it('hands off to the add-to-playlist sheet', async () => {
    const { getByTestId } = await renderSheet(
      <TrackMenuSheet
        track={TRACK_B}
        onClose={onClose}
        onAddToPlaylist={onAddToPlaylist}
      />,
    );

    await fireEvent.press(getByTestId('trackMenu.addToPlaylist'));
    expect(onAddToPlaylist).toHaveBeenCalledWith(TRACK_B);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
