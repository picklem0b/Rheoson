import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FeedScreen } from '@/features/feed/FeedScreen';
import { ThemeProvider } from '@/theme/ThemeProvider';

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
    const { getByText } = await renderScreen(<FeedScreen />);

    expect(getByText('Feed')).toBeTruthy();
    expect(getByText('Your feed is warming up')).toBeTruthy();
  });
});
