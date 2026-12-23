import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { themes } from '@/theme/colors.tokens';
import { typeScale } from '@/theme/typography.tokens';

describe('AppText', () => {
  it('applies a typography preset and semantic color', async () => {
    const { getByText } = await render(
      <ThemeProvider initialTheme="light">
        <AppText variant="headlineMedium" color="primary">
          Good evening
        </AppText>
      </ThemeProvider>,
    );
    const style = StyleSheet.flatten(getByText('Good evening').props.style);
    const token = typeScale.headlineMedium;

    expect(style.fontSize).toBe(token.fontSize);
    expect(style.lineHeight).toBe(token.lineHeight);
    expect(style.letterSpacing).toBe(token.letterSpacing);
    expect(style.fontWeight).toBe('700');
    expect(style.fontFamily).toBe('Figtree');
    expect(style.color).toBe(themes.light.primary);
  });

  it('applies bold boost and tabular number features', async () => {
    const { getByText } = await render(
      <ThemeProvider initialTheme="dark">
        <AppText variant="labelLarge" bold tabular numberOfLines={1}>
          12,480
        </AppText>
      </ThemeProvider>,
    );
    const node = getByText('12,480');
    const style = StyleSheet.flatten(node.props.style);

    expect(style.fontWeight).toBe('700');
    expect(style.fontVariant).toEqual(['tabular-nums']);
    expect(style.fontFeatureSettings).toBe('"tnum"');
    expect(node.props.numberOfLines).toBe(1);
    expect(node.props.ellipsizeMode).toBe('tail');
    expect(node.props.maxFontSizeMultiplier).toBe(1.3);
  });

  it('uses the platform font when Figtree is not ready', async () => {
    const { getByText } = await render(
      <ThemeProvider initialTheme="dark" fontsReady={false}>
        <AppText>Fallback</AppText>
      </ThemeProvider>,
    );
    const style = StyleSheet.flatten(getByText('Fallback').props.style);

    expect(style.fontFamily).toBeUndefined();
  });
});
