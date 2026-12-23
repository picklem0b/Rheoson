import { render } from '@testing-library/react-native';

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
});
