import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Skeleton } from '@/components/ui/Skeleton';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import { themes } from '@/theme/tokens/colors.tokens';

describe('Skeleton', () => {
  it('renders a themed placeholder with custom size', async () => {
    const { getByTestId } = await render(
      <ThemeProvider initialTheme="dark">
        <Skeleton testID="skeleton" width={120} height={20} radius={8} />
      </ThemeProvider>,
    );
    const node = getByTestId('skeleton', { includeHiddenElements: true });
    const style = StyleSheet.flatten(node.props.style);

    expect(style.width).toBe(120);
    expect(style.height).toBe(20);
    expect(style.borderRadius).toBe(8);
    expect(style.backgroundColor).toBe(themes.dark.surfaceContainerHighest);
    expect(node.props.accessibilityElementsHidden).toBe(true);
  });
});
