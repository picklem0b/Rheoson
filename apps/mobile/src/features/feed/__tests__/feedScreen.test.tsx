import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FeedScreen } from '@/features/feed/FeedScreen';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('@/stores/settings.storage', () => ({
  settingsStorage: {
    load: jest.fn(async () => null),
    save: jest.fn(async () => undefined),
  },
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('FeedScreen', () => {
  it('renders the Feed placeholder', async () => {
    const { getByText, getByTestId } = await renderScreen(<FeedScreen />);

    expect(getByText('Feed')).toBeTruthy();
    expect(getByText('Your feed is warming up')).toBeTruthy();
    expect(getByTestId('feed.appearanceButton')).toBeTruthy();
  });

  it('opens the appearance sheet and follows the gallery link', async () => {
    const onOpenGallery = jest.fn();
    const { getByTestId, getByText } = await renderScreen(
      <FeedScreen onOpenGallery={onOpenGallery} />,
    );

    await fireEvent.press(getByTestId('feed.appearanceButton'));
    expect(getByText('Appearance')).toBeTruthy();

    await fireEvent.press(getByTestId('appearance.galleryButton'));
    expect(onOpenGallery).toHaveBeenCalledTimes(1);
  });
});
