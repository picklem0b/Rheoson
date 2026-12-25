import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AddToPlaylistSheet } from '@/features/playlists/AddToPlaylistSheet';
import {
  useAddTrackToPlaylist,
  useCreatePlaylist,
  useSavedPlaylists,
} from '@/hooks/library/usePlaylists';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type {
  GeneratedTrack,
  SavedPlaylist,
} from '@/types/library/library.types';

jest.mock('@/hooks/library/usePlaylists', () => ({
  useSavedPlaylists: jest.fn(),
  useAddTrackToPlaylist: jest.fn(),
  useCreatePlaylist: jest.fn(),
}));

const mockUseSavedPlaylists = jest.mocked(useSavedPlaylists);
const mockUseAddTrackToPlaylist = jest.mocked(useAddTrackToPlaylist);
const mockUseCreatePlaylist = jest.mocked(useCreatePlaylist);

const TRACK: GeneratedTrack = {
  name: 'One More Time',
  artist: 'Daft Punk',
  artworkUrl: 'https://example.com/one.jpg',
  url: 'https://www.youtube.com/watch?v=track000001',
  album: 'Discovery',
  durationMs: 320000,
};

const PLAYLIST: SavedPlaylist = {
  id: 1,
  title: 'Road trip',
  subtitle: '1 song',
  mode: 'CUSTOM',
  tracks: [TRACK],
  createdAtMillis: 1000,
  isPinned: false,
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

describe('AddToPlaylistSheet', () => {
  let addMutate: jest.Mock;
  let createMutate: jest.Mock;
  let onClose: jest.Mock;

  beforeEach(() => {
    addMutate = jest.fn(async () => ({ added: true, playlistTitle: 'Road trip' }));
    createMutate = jest.fn(async () => ({
      ...PLAYLIST,
      id: 2,
      title: 'New mix',
      tracks: [],
    }));
    onClose = jest.fn();
    mockUseSavedPlaylists.mockReturnValue({
      data: [PLAYLIST],
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    } as never);
    mockUseAddTrackToPlaylist.mockReturnValue({
      mutateAsync: addMutate,
      isPending: false,
    } as never);
    mockUseCreatePlaylist.mockReturnValue({
      mutateAsync: createMutate,
      isPending: false,
    } as never);
  });

  it('lists playlists and adds the track to the selected one', async () => {
    const { getByText, getByTestId } = await renderSheet(
      <AddToPlaylistSheet track={TRACK} onClose={onClose} />,
    );

    expect(getByText('Add to playlist')).toBeTruthy();
    expect(getByText('Road trip')).toBeTruthy();
    expect(getByText('1 song')).toBeTruthy();

    await fireEvent.press(getByTestId('addToPlaylist.item.1'));
    await waitFor(() =>
      expect(getByTestId('addToPlaylist.status').props.children).toBe(
        'Added to Road trip',
      ),
    );
    expect(addMutate).toHaveBeenCalledWith({
      playlistId: 1,
      track: TRACK,
    });
  });

  it('reports duplicates and failures while adding', async () => {
    addMutate.mockResolvedValueOnce({ added: false, playlistTitle: 'Road trip' });
    const { getByTestId } = await renderSheet(
      <AddToPlaylistSheet track={TRACK} onClose={onClose} />,
    );

    await fireEvent.press(getByTestId('addToPlaylist.item.1'));
    await waitFor(() =>
      expect(getByTestId('addToPlaylist.status').props.children).toBe(
        'Already in Road trip',
      ),
    );

    addMutate.mockRejectedValueOnce(new Error('disk full'));
    await fireEvent.press(getByTestId('addToPlaylist.item.1'));
    await waitFor(() =>
      expect(getByTestId('addToPlaylist.status').props.children).toBe(
        'Could not add to playlist. Try again.',
      ),
    );
  });

  it('creates a new playlist and adds the track to it', async () => {
    const { getByTestId } = await renderSheet(
      <AddToPlaylistSheet track={TRACK} onClose={onClose} />,
    );

    await fireEvent.changeText(getByTestId('addToPlaylist.name'), '  New mix ');
    await fireEvent.press(getByTestId('addToPlaylist.create'));

    await waitFor(() => expect(createMutate).toHaveBeenCalledWith('New mix'));
    expect(addMutate).toHaveBeenCalledWith({ playlistId: 2, track: TRACK });
    await waitFor(() =>
      expect(getByTestId('addToPlaylist.status').props.children).toBe(
        'Added to Road trip',
      ),
    );
    expect(getByTestId('addToPlaylist.name').props.value).toBe('');
  });

  it('reports a failed playlist creation', async () => {
    createMutate.mockRejectedValueOnce(new Error('full'));
    const { getByTestId } = await renderSheet(
      <AddToPlaylistSheet track={TRACK} onClose={onClose} />,
    );

    await fireEvent.changeText(getByTestId('addToPlaylist.name'), 'New mix');
    await fireEvent.press(getByTestId('addToPlaylist.create'));

    await waitFor(() =>
      expect(getByTestId('addToPlaylist.status').props.children).toBe(
        'Could not create the playlist. Try again.',
      ),
    );
  });

  it('shows loading, error with retry, and empty states', async () => {
    const refetch = jest.fn();
    mockUseSavedPlaylists.mockReturnValueOnce({
      data: undefined,
      isPending: true,
      isError: false,
      refetch,
    } as never);
    const { getByTestId, getByText, rerender } = await renderSheet(
      <AddToPlaylistSheet track={TRACK} onClose={onClose} />,
    );
    expect(getByTestId('addToPlaylist.loading')).toBeTruthy();

    mockUseSavedPlaylists.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch,
    } as never);
    await rerender(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ThemeProvider initialTheme="dark">
          <AddToPlaylistSheet track={TRACK} onClose={onClose} />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(getByTestId('addToPlaylist.error')).toBeTruthy();
    await fireEvent.press(getByText('Try again'));
    expect(refetch).toHaveBeenCalledTimes(1);

    mockUseSavedPlaylists.mockReturnValue({
      data: [],
      isPending: false,
      isError: false,
      refetch,
    } as never);
    await rerender(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ThemeProvider initialTheme="dark">
          <AddToPlaylistSheet track={TRACK} onClose={onClose} />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(getByTestId('addToPlaylist.empty')).toBeTruthy();
  });
});
