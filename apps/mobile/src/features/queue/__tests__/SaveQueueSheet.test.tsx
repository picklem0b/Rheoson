import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SaveQueueSheet } from '@/features/queue/SaveQueueSheet';
import { useSaveQueueAsPlaylist } from '@/hooks/library/usePlaylists';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { GeneratedTrack } from '@/types/library/library.types';

jest.mock('@/hooks/library/usePlaylists', () => ({
  useSaveQueueAsPlaylist: jest.fn(),
}));

const mockUseSaveQueueAsPlaylist = jest.mocked(useSaveQueueAsPlaylist);

const TRACK_A: GeneratedTrack = {
  name: 'One More Time',
  artist: 'Daft Punk',
  artworkUrl: 'https://example.com/one.jpg',
  url: 'https://www.youtube.com/watch?v=track000001',
  durationMs: 200000,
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

describe('SaveQueueSheet', () => {
  let mutateAsync: jest.Mock;

  beforeEach(() => {
    mutateAsync = jest.fn();
    mockUseSaveQueueAsPlaylist.mockReturnValue({
      isPending: false,
      mutateAsync,
    } as never);
  });

  it('saves the queue with a trimmed playlist name', async () => {
    mutateAsync.mockResolvedValue({ id: 1, title: 'Road trip', tracks: [] });
    const onClose = jest.fn();
    const onSaved = jest.fn();
    const { getByTestId } = await renderSheet(
      <SaveQueueSheet
        tracks={[TRACK_A, TRACK_B]}
        defaultName="One More Time Mix"
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    expect(getByTestId('queue.save.name').props.value).toBe('One More Time Mix');
    expect(getByTestId('queue.saveSheet')).toBeTruthy();

    await fireEvent.changeText(getByTestId('queue.save.name'), ' Road trip ');
    await fireEvent.press(getByTestId('queue.save.confirm'));

    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({
        title: 'Road trip',
        tracks: [TRACK_A, TRACK_B],
      }),
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Road trip'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('disables saving for a blank name and reports a failed save', async () => {
    mutateAsync.mockRejectedValue(new Error('disk full'));
    const onClose = jest.fn();
    const onSaved = jest.fn();
    const { getByTestId } = await renderSheet(
      <SaveQueueSheet
        tracks={[TRACK_A]}
        defaultName="Mix"
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    await fireEvent.changeText(getByTestId('queue.save.name'), '   ');
    expect(
      getByTestId('queue.save.confirm').props.accessibilityState.disabled,
    ).toBe(true);
    await fireEvent.press(getByTestId('queue.save.confirm'));
    expect(mutateAsync).not.toHaveBeenCalled();

    await fireEvent.changeText(getByTestId('queue.save.name'), 'Night drive');
    await fireEvent.press(getByTestId('queue.save.confirm'));
    await waitFor(() =>
      expect(getByTestId('queue.save.error').props.children).toBe(
        'Could not save the queue. Try again.',
      ),
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    await fireEvent.press(getByTestId('queue.save.cancel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
