import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SearchScreen } from '@/features/search/SearchScreen';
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

describe('SearchScreen', () => {
  it('updates the placeholder with the query', async () => {
    const { getByLabelText, getByText } = await renderScreen(<SearchScreen />);

    expect(getByText('Search Rheoson')).toBeTruthy();

    await fireEvent.changeText(getByLabelText('Search music'), 'jazz');

    expect(getByText('Searching for "jazz"')).toBeTruthy();
  });
});
