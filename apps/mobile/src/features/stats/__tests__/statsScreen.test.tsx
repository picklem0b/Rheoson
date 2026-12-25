import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StatsScreen } from '@/features/stats/StatsScreen';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="light">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('StatsScreen', () => {
  it('renders the Stats placeholder', async () => {
    const { getByText } = await renderScreen(<StatsScreen />);

    expect(getByText('Stats')).toBeTruthy();
    expect(getByText('No stats yet')).toBeTruthy();
  });
});
