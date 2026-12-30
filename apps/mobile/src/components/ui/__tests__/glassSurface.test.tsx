import { render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { GlassSurface } from '@/components/ui/GlassSurface';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import { glass } from '@/theme/tokens/glass.tokens';
import { withAlpha } from '@/theme/tokens/color.util';
import { themes } from '@/theme/tokens/colors.tokens';

jest.mock('expo-glass-effect', () => {
  const actual = jest.requireActual<Record<string, unknown>>('expo-glass-effect');
  return {
    ...actual,
    isLiquidGlassAvailable: () => false,
  };
});

describe('GlassSurface', () => {
  it('renders children on the solid fallback surface', async () => {
    const { getByTestId, getByText } = await render(
      <ThemeProvider initialTheme="dark">
        <GlassSurface testID="glass-card">
          <Text>Inside glass</Text>
        </GlassSurface>
      </ThemeProvider>,
    );
    const card = getByTestId('glass-card');
    const style = StyleSheet.flatten(card.props.style);

    expect(getByText('Inside glass')).toBeTruthy();
    expect(style.backgroundColor).toBe(
      withAlpha(themes.dark.surfaceContainerHighest, glass.fallbackAlpha),
    );
    expect(style.borderWidth).toBe(1);
  });

  it('uses the app radius token by default', async () => {
    const { getByTestId } = await render(
      <ThemeProvider initialTheme="light">
        <GlassSurface testID="glass-card">
          <Text>Card</Text>
        </GlassSurface>
      </ThemeProvider>,
    );
    const style = StyleSheet.flatten(getByTestId('glass-card').props.style);

    expect(style.borderRadius).toBe(24);
  });
});
