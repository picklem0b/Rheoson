import { fireEvent, render } from '@testing-library/react-native';

import { ShellScreen } from '@/features/shell/ShellScreen';
import { ThemeProvider } from '@/theme/ThemeProvider';

describe('ShellScreen', () => {
  it('renders the Rheoson shell', async () => {
    const { getByText } = await render(
      <ThemeProvider initialTheme="dark">
        <ShellScreen />
      </ThemeProvider>,
    );

    expect(getByText('Rheoson')).toBeTruthy();
    expect(getByText('Mobile shell')).toBeTruthy();
  });

  it('opens the UI gallery from the action button', async () => {
    const onOpenGallery = jest.fn();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="light">
        <ShellScreen onOpenGallery={onOpenGallery} />
      </ThemeProvider>,
    );

    await fireEvent.press(
      getByRole('button', { name: 'Open UI gallery' }),
    );

    expect(onOpenGallery).toHaveBeenCalledTimes(1);
  });
});
