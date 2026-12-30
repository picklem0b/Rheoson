import {
  act,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { QueuePanel } from '@/features/queue/QueuePanel';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import {
  useAddTrackToPlaylist,
  useCreatePlaylist,
  useSaveQueueAsPlaylist,
  useSavedPlaylists,
} from '@/hooks/library/usePlaylists';
import { useSetTrackLiked } from '@/hooks/library/useSetTrackLiked';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { GeneratedTrack } from '@/types/library/library.types';

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(async () => true),
}));
jest.mock('@/hooks/library/useLikedSongs', () => ({
  useLikedSongs: jest.fn(),
}));
jest.mock('@/hooks/library/useSetTrackLiked', () => ({
  useSetTrackLiked: jest.fn(),
}));
jest.mock('@/hooks/library/usePlaylists', () => ({
  useSavedPlaylists: jest.fn(),
  useAddTrackToPlaylist: jest.fn(),
  useCreatePlaylist: jest.fn(),
  useSaveQueueAsPlaylist: jest.fn(),
}));

const mockUseLikedSongs = jest.mocked(useLikedSongs);
const mockUseSetTrackLiked = jest.mocked(useSetTrackLiked);
const mockUseSavedPlaylists = jest.mocked(useSavedPlaylists);
const mockUseAddTrackToPlaylist = jest.mocked(useAddTrackToPlaylist);
const mockUseCreatePlaylist = jest.mocked(useCreatePlaylist);
const mockUseSaveQueueAsPlaylist = jest.mocked(useSaveQueueAsPlaylist);

function track(name: string, durationMs: number): GeneratedTrack {
  return {
    name,
    artist: `${name} artist`,
    artworkUrl: `https://example.com/${name}.jpg`,
    url: `https://www.youtube.com/watch?v=${name}`,
    durationMs,
  };
}

const TRACK_A = track('track-a', 200000);
const TRACK_B = track('track-b', 210000);
const TRACK_C = track('track-c', 220000);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderPanel(screen: ReactElement = <QueuePanel />) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('QueuePanel', () => {
  let saveMutateAsync: jest.Mock;

  beforeEach(() => {
    resetPlayerStoreForTests();
    saveMutateAsync = jest.fn().mockResolvedValue({ id: 1, title: 'Mix' });
    mockUseLikedSongs.mockReturnValue({ data: [] } as never);
    mockUseSetTrackLiked.mockReturnValue({ mutate: jest.fn() } as never);
    mockUseSavedPlaylists.mockReturnValue({
      isPending: false,
      isError: false,
      data: [],
      refetch: jest.fn(),
    } as never);
    mockUseAddTrackToPlaylist.mockReturnValue({
      isPending: false,
      mutateAsync: jest.fn(),
    } as never);
    mockUseCreatePlaylist.mockReturnValue({
      isPending: false,
      mutateAsync: jest.fn(),
    } as never);
    mockUseSaveQueueAsPlaylist.mockReturnValue({
      isPending: false,
      mutateAsync: saveMutateAsync,
    } as never);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows an empty state and singular count for an empty queue', async () => {
    const { getByTestId, getByText, queryByTestId } = await renderPanel();

    expect(getByText('Up next')).toBeTruthy();
    expect(getByTestId('queue.count').props.children).toBe('0 songs');
    expect(getByTestId('queue.empty')).toBeTruthy();
    expect(getByText('Queue is empty')).toBeTruthy();
    expect(queryByTestId('queue.playing')).toBeNull();
    expect(
      getByTestId('queue.saveButton').props.accessibilityState.disabled,
    ).toBe(true);
    expect(
      getByTestId('queue.clearButton').props.accessibilityState.disabled,
    ).toBe(true);
    expect(getByTestId('queue.lockButton').props.accessibilityLabel).toBe(
      'Lock queue',
    );

    await fireEvent.press(getByTestId('queue.saveButton'));
    expect(queryByTestId('queue.saveSheet')).toBeNull();
  });

  it('lists tracks, marks the current track, and selects a row', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const { getByTestId, queryByTestId, getByText } = await renderPanel();

    expect(getByTestId('queue.count').props.children).toBe('3 songs');
    expect(getByTestId('queue.playing').props.children).toBe('· 2 playing');
    expect(getByTestId('queue.list')).toBeTruthy();
    expect(getByText('track-b artist')).toBeTruthy();
    expect(queryByTestId('queue.current.0')).toBeNull();
    expect(getByTestId('queue.current.1')).toBeTruthy();
    expect(queryByTestId('queue.current.2')).toBeNull();
    expect(
      getByTestId('queue.row.1.main').props.accessibilityState.selected,
    ).toBe(true);
    expect(
      getByTestId('queue.row.0.main').props.accessibilityState.selected,
    ).toBe(false);

    await fireEvent.press(getByTestId('queue.row.0.main'));
    expect(usePlayerStore.getState()).toMatchObject({
      currentIndex: 0,
      isPlaying: true,
      positionMs: 0,
      durationMs: 200000,
    });
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-a',
      'track-b',
      'track-c',
    ]);
  });

  it('clears upcoming songs after confirmation and keeps the current track', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const { getByTestId } = await renderPanel();

    await fireEvent.press(getByTestId('queue.clearButton'));
    expect(alertSpy).toHaveBeenCalledWith(
      'Clear queue?',
      'This removes every song except the one currently playing.',
      expect.any(Array),
    );
    const buttons = alertSpy.mock.calls[0]?.[2] as
      | { text?: string; onPress?: () => void }[]
      | undefined;
    const deleteButton = buttons?.find((button) => button.text === 'Delete');
    expect(deleteButton).toBeTruthy();
    await act(async () => {
      deleteButton?.onPress?.();
    });
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-b',
    ]);
    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it('removes through the row menu and restores the track with Undo', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const { getByTestId, getByText, getByLabelText } = await renderPanel();

    await fireEvent.press(getByTestId('queue.menu.1'));
    expect(getByTestId('trackMenu.sheet')).toBeTruthy();
    await fireEvent.press(getByTestId('trackMenu.removeFromQueue'));
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-a',
      'track-c',
    ]);
    expect(getByText('"track-b" removed')).toBeTruthy();

    await fireEvent.press(getByLabelText('Undo'));
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-a',
      'track-b',
      'track-c',
    ]);
    expect(
      usePlayerStore.getState().queue[usePlayerStore.getState().currentIndex]
        .name,
    ).toBe('track-c');
  });

  it('reorders with drag-handle accessibility actions', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const { getByTestId } = await renderPanel();

    await fireEvent(getByTestId('queue.drag.0'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-b',
      'track-a',
      'track-c',
    ]);
    expect(usePlayerStore.getState().currentIndex).toBe(0);

    await fireEvent(getByTestId('queue.drag.1'), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-a',
      'track-b',
      'track-c',
    ]);
    expect(usePlayerStore.getState().currentIndex).toBe(1);

    await fireEvent(getByTestId('queue.drag.0'), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    await fireEvent(getByTestId('queue.drag.2'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-a',
      'track-b',
      'track-c',
    ]);
  });

  it('locks rows and hides destructive queue actions', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 0);
    const { getByTestId, getByLabelText, queryByTestId } =
      await renderPanel();

    await fireEvent.press(getByTestId('queue.lockButton'));
    expect(usePlayerStore.getState().queueLocked).toBe(true);
    expect(getByTestId('queue.lockButton').props.accessibilityLabel).toBe(
      'Unlock queue',
    );
    expect(
      getByTestId('queue.lockButton').props.accessibilityState.selected,
    ).toBe(true);
    expect(
      getByTestId('queue.clearButton').props.accessibilityState.disabled,
    ).toBe(true);
    expect(queryByTestId('queue.drag.0')).toBeNull();

    await fireEvent.press(getByTestId('queue.menu.0'));
    expect(getByTestId('trackMenu.sheet')).toBeTruthy();
    expect(queryByTestId('trackMenu.removeFromQueue')).toBeNull();

    await fireEvent.press(getByLabelText('Close sheet'));
    expect(queryByTestId('trackMenu.sheet')).toBeNull();
    await fireEvent.press(getByTestId('queue.lockButton'));
    expect(usePlayerStore.getState().queueLocked).toBe(false);
    expect(getByTestId('queue.drag.0')).toBeTruthy();
  });

  it('opens the add-to-playlist picker from a row menu', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 0);
    const { getByTestId } = await renderPanel();

    await fireEvent.press(getByTestId('queue.menu.0'));
    await fireEvent.press(getByTestId('trackMenu.addToPlaylist'));
    expect(getByTestId('addToPlaylist.sheet')).toBeTruthy();
    expect(getByTestId('addToPlaylist.empty')).toBeTruthy();
  });

  it('saves the queue as a playlist and shows a saved notice', async () => {
    saveMutateAsync.mockResolvedValue({ id: 1, title: 'Night Drive' });
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const { getByTestId, getByText, queryByTestId } = await renderPanel();

    await fireEvent.press(getByTestId('queue.saveButton'));
    expect(getByTestId('queue.saveSheet')).toBeTruthy();
    expect(getByTestId('queue.save.name').props.value).toBe('track-b Mix');

    await fireEvent.changeText(getByTestId('queue.save.name'), 'Night Drive');
    await fireEvent.press(getByTestId('queue.save.confirm'));
    await waitFor(() =>
      expect(saveMutateAsync).toHaveBeenCalledWith({
        title: 'Night Drive',
        tracks: [TRACK_A, TRACK_B, TRACK_C],
      }),
    );
    await waitFor(() => expect(queryByTestId('queue.saveSheet')).toBeNull());
    expect(getByText('Saved to Night Drive')).toBeTruthy();
  });

  it('uses a singular count for one queued track', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await renderPanel();
    expect(getByTestId('queue.count').props.children).toBe('1 song');
  });
});
