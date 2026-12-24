import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GalleryScreen } from '@/features/gallery/GalleryScreen';
import { ThemeProvider } from '@/theme/ThemeProvider';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderGallery(onBack = jest.fn()) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="light">
        <GalleryScreen onBack={onBack} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('GalleryScreen', () => {
  it('renders the design system sections', async () => {
    const { getByText } = await renderGallery();

    expect(getByText('Design system')).toBeTruthy();
    expect(getByText('Theme')).toBeTruthy();
    expect(getByText('Typography')).toBeTruthy();
    expect(getByText('Color tokens')).toBeTruthy();
    expect(getByText('Controls')).toBeTruthy();
    expect(getByText('Feedback states')).toBeTruthy();
  });

  it('switches themes from the chip row', async () => {
    const { getByRole, getByTestId } = await renderGallery();

    await fireEvent.press(
      getByRole('button', { name: 'Theme Dark Amber' }),
    );

    expect(getByTestId('gallery.activeTheme').props.children).toBe(
      'Dark Amber',
    );
  });

  it('updates the segmented filter and search value', async () => {
    const { getByRole, getByText, getByLabelText } = await renderGallery();

    await fireEvent.press(getByRole('tab', { name: 'Songs' }));
    expect(getByText('Selected filter: songs')).toBeTruthy();

    await fireEvent.changeText(
      getByLabelText('Search library'),
      'midnight city',
    );
    expect(getByLabelText('Search library').props.value).toBe('midnight city');
  });

  it('calls onBack from the header button', async () => {
    const onBack = jest.fn();
    const { getByLabelText } = await renderGallery(onBack);

    await fireEvent.press(getByLabelText('Back to shell'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
