import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LibraryScreen } from '@/features/library/LibraryScreen';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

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

describe('LibraryScreen', () => {
  it('switches empty copy with the filter', async () => {
    const { getByRole, getByText } = await renderScreen(<LibraryScreen />);

    expect(getByText('Your library is empty')).toBeTruthy();

    await fireEvent.press(getByRole('tab', { name: 'Playlists' }));
    expect(getByText('No playlists yet')).toBeTruthy();

    await fireEvent.press(getByRole('tab', { name: 'Liked' }));
    expect(getByText('No liked songs yet')).toBeTruthy();
  });
});
