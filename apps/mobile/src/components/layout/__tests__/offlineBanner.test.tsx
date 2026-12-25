import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

const mockUseNetworkState = jest.fn();

jest.mock('expo-network', () => ({
  useNetworkState: () => mockUseNetworkState(),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderBanner(element: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="light">{element}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('OfflineBanner', () => {
  beforeEach(() => {
    mockUseNetworkState.mockReset();
  });

  it('stays hidden while connected or unknown', async () => {
    mockUseNetworkState.mockReturnValue({});
    const { queryByTestId, rerender } = await renderBanner(<OfflineBanner />);

    expect(queryByTestId('shell.offlineBanner')).toBeNull();

    mockUseNetworkState.mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
    });
    await rerender(<OfflineBanner />);

    expect(queryByTestId('shell.offlineBanner')).toBeNull();
  });

  it('shows an alert when disconnected', async () => {
    mockUseNetworkState.mockReturnValue({ isConnected: false });
    const { getByTestId, getByText } = await renderBanner(<OfflineBanner />);

    const banner = getByTestId('shell.offlineBanner', {
      includeHiddenElements: true,
    });
    expect(banner.props.accessibilityRole).toBe('alert');
    expect(banner.props.accessible).toBe(true);
    expect(
      getByText("You're offline. Showing saved content.", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
  });

  it('shows when connected but the internet is unreachable', async () => {
    mockUseNetworkState.mockReturnValue({
      isConnected: true,
      isInternetReachable: false,
    });
    const { getByTestId } = await renderBanner(<OfflineBanner />);

    expect(
      getByTestId('shell.offlineBanner', { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it('hides again when the connection returns', async () => {
    mockUseNetworkState.mockReturnValue({ isConnected: false });
    const { queryByTestId, rerender } = await renderBanner(<OfflineBanner />);

    expect(
      queryByTestId('shell.offlineBanner', { includeHiddenElements: true }),
    ).toBeTruthy();

    mockUseNetworkState.mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
    });
    await rerender(<OfflineBanner />);

    expect(queryByTestId('shell.offlineBanner')).toBeNull();
  });
});
