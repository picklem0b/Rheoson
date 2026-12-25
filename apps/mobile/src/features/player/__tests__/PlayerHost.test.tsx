import { act, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PlayerHost } from '@/features/player/PlayerHost';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { GeneratedTrack } from '@/types/library/library.types';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/',
}));

const TRACK: GeneratedTrack = {
  name: 'One More Time',
  artist: 'Daft Punk',
  url: 'https://www.youtube.com/watch?v=track000001',
  durationMs: 240000,
};

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('PlayerHost', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetPlayerStoreForTests();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the mini player when a queue starts and advances the stub clock', async () => {
    const { queryByTestId, unmount } = await render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ThemeProvider initialTheme="dark">
          <PlayerHost />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(queryByTestId('miniPlayer.root')).toBeNull();

    await act(async () => {
      usePlayerStore.getState().playQueue([TRACK], 0);
    });
    expect(queryByTestId('miniPlayer.root')).not.toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(usePlayerStore.getState().positionMs).toBe(1000);

    await unmount();
  });
});
