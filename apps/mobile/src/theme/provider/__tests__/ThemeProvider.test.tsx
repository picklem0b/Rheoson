import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { ThemeName } from '@/theme/tokens/colors.tokens';
import { useTheme } from '@/theme/provider/useTheme';

function ThemeProbe() {
  const theme = useTheme();

  return (
    <>
      <Text testID="theme-name">{theme.name}</Text>
      <Text testID="theme-dark">{theme.isDark ? 'dark' : 'light'}</Text>
      <Pressable testID="choose-amber" onPress={() => theme.setTheme('darkAmber')}>
        <Text>Choose amber</Text>
      </Pressable>
    </>
  );
}

describe('ThemeProvider', () => {
  it('uses the theme passed at startup', async () => {
    const { getByTestId } = await render(
      <ThemeProvider initialTheme="blueCity">
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(getByTestId('theme-name').props.children).toBe('blueCity');
    expect(getByTestId('theme-dark').props.children).toBe('light');
  });

  it('switches themes through the context setter', async () => {
    const { getByTestId } = await render(
      <ThemeProvider initialTheme="light">
        <ThemeProbe />
      </ThemeProvider>,
    );

    await fireEvent.press(getByTestId('choose-amber'));

    expect(getByTestId('theme-name').props.children).toBe('darkAmber');
    expect(getByTestId('theme-dark').props.children).toBe('dark');
  });

  it('supports a controlled theme override', async () => {
    function ControlledHost() {
      const [theme, setTheme] = useState<ThemeName | null>('blueCity');
      return (
        <ThemeProvider themeOverride={theme} onThemeChange={setTheme}>
          <ThemeProbe />
        </ThemeProvider>
      );
    }

    const { getByTestId } = await render(<ControlledHost />);

    expect(getByTestId('theme-name').props.children).toBe('blueCity');

    await fireEvent.press(getByTestId('choose-amber'));

    expect(getByTestId('theme-name').props.children).toBe('darkAmber');
  });

  it('throws when useTheme is used outside the provider', async () => {
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    await expect(render(<ThemeProbe />)).rejects.toThrow(
      'useTheme must be used inside ThemeProvider',
    );

    consoleError.mockRestore();
  });
});
