import {
  fireEvent,
  renderRouter,
  screen,
  testRouter,
  waitFor,
} from 'expo-router/testing-library';

const mockLoad = jest.fn();
const mockSave = jest.fn();

jest.mock('@/stores/settings.storage', () => ({
  settingsStorage: {
    load: (...args: unknown[]) => mockLoad(...args),
    save: (...args: unknown[]) => mockSave(...args),
  },
}));

jest.mock('expo-network', () => ({
  useNetworkState: () => ({
    isConnected: true,
    isInternetReachable: true,
  }),
}));

describe('shell tab navigation', () => {
  beforeEach(() => {
    mockLoad.mockReset();
    mockSave.mockReset();
    mockSave.mockResolvedValue(undefined);
    mockLoad.mockResolvedValue({
      theme: 'dark',
      amoled: false,
      hapticsEnabled: true,
    });
  });

  it('keeps tab state across tab switches and back from a pushed screen', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    jest.useRealTimers();

    await waitFor(
      () => {
        expect(screen.getByTestId('feed.screen')).toBeTruthy();
      },
      { timeout: 3000 },
    );
    expect(
      screen.getByTestId('shell.playerOverlaySlot', {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Search' }));
    await waitFor(
      () => {
        expect(screen.getByTestId('search.screen')).toBeTruthy();
      },
      { timeout: 3000 },
    );
    await fireEvent.changeText(
      screen.getByLabelText('Search music'),
      'jazz',
    );
    expect(screen.getByText('Searching for "jazz"')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Library' }));
    await waitFor(
      () => {
        expect(screen.getByTestId('library.screen')).toBeTruthy();
      },
      { timeout: 3000 },
    );
    await fireEvent.press(screen.getByRole('tab', { name: 'Playlists' }));
    expect(screen.getByText('No playlists yet')).toBeTruthy();

    await testRouter.back('/search');
    await waitFor(
      () => {
        expect(screen.getByTestId('search.screen')).toBeTruthy();
      },
      { timeout: 3000 },
    );
    expect(screen.getByText('Searching for "jazz"')).toBeTruthy();

    await testRouter.push('/gallery');
    await waitFor(
      () => {
        expect(screen.getByTestId('gallery.screen')).toBeTruthy();
      },
      { timeout: 3000 },
    );

    await testRouter.back('/search');
    await waitFor(
      () => {
        expect(screen.getByTestId('search.screen')).toBeTruthy();
      },
      { timeout: 3000 },
    );
    expect(screen.getByText('Searching for "jazz"')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Feed' }));
    await waitFor(
      () => {
        expect(screen.getByTestId('feed.screen')).toBeTruthy();
      },
      { timeout: 3000 },
    );
    await fireEvent.press(screen.getByTestId('feed.appearanceButton'));
    await waitFor(
      () => {
        expect(screen.getByTestId('appearance.theme.blueCity')).toBeTruthy();
      },
      { timeout: 3000 },
    );
    await fireEvent.press(screen.getByTestId('appearance.theme.blueCity'));

    expect(mockSave).toHaveBeenLastCalledWith({
      theme: 'blueCity',
      amoled: false,
      hapticsEnabled: true,
    });
  }, 20000);
});
