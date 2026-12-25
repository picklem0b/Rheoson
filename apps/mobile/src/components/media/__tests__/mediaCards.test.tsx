import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { Artwork } from '@/components/media/Artwork';
import { ShelfCard } from '@/components/media/ShelfCard';
import { TrackRow } from '@/components/media/TrackRow';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

function renderWithTheme(screen: ReactElement) {
  return render(<ThemeProvider initialTheme="dark">{screen}</ThemeProvider>);
}

describe('media components', () => {
  it('renders artwork fallback and normalizes protocol-relative image URLs', async () => {
    const { getByTestId, queryByTestId, rerender } = await renderWithTheme(
      <Artwork testID="art" uri="//example.com/art.jpg" size={48} />,
    );
    expect(getByTestId('art.image')).toBeTruthy();

    await rerender(
      <ThemeProvider initialTheme="dark">
        <Artwork testID="art" uri={null} size={48} fallbackIcon="queue" />
      </ThemeProvider>,
    );
    expect(queryByTestId('art.image')).toBeNull();
  });

  it('renders shelf cards with press support and without press support', async () => {
    const onPress = jest.fn();
    const { getByText, getByTestId, rerender } = await renderWithTheme(
      <ShelfCard
        testID="card"
        title="One More Time"
        subtitle="Daft Punk"
        width={149}
        coverHeight={149}
        textHeight={42}
        onPress={onPress}
      />,
    );
    expect(getByText('One More Time')).toBeTruthy();
    expect(getByText('Daft Punk')).toBeTruthy();
    await fireEvent.press(getByText('One More Time'));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(
      <ThemeProvider initialTheme="dark">
        <ShelfCard
          testID="static-card"
          title="Wide card"
          width={265}
          coverHeight={149}
          textHeight={42}
          variant="wide"
        />
      </ThemeProvider>,
    );
    expect(getByTestId('static-card')).toBeTruthy();
    expect(getByText('Wide card')).toBeTruthy();
  });

  it('renders track rows with subtitle and duration and handles press', async () => {
    const onPress = jest.fn();
    const { getByText, rerender, queryByText } = await renderWithTheme(
      <TrackRow
        title="Harder, Better, Faster, Stronger"
        artist="Daft Punk"
        subtitle="Discovery"
        durationSeconds={225}
        onPress={onPress}
      />,
    );
    expect(getByText('Daft Punk \u2022 Discovery')).toBeTruthy();
    expect(getByText('3:45')).toBeTruthy();
    await fireEvent.press(getByText('Harder, Better, Faster, Stronger'));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(
      <ThemeProvider initialTheme="dark">
        <TrackRow title="No Extras" artist="" durationSeconds={null} />
      </ThemeProvider>,
    );
    expect(queryByText('Daft Punk \u2022 Discovery')).toBeNull();
  });
});
