import { render } from '@testing-library/react-native';

import { ShellScreen } from '@/features/shell/ShellScreen';

describe('ShellScreen', () => {
  it('renders the Rheoson shell', async () => {
    const { getByText } = await render(<ShellScreen />);

    expect(getByText('Rheoson')).toBeTruthy();
    expect(getByText('Mobile shell')).toBeTruthy();
  });
});
