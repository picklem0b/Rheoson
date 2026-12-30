import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppearanceSheet } from '@/features/settings/AppearanceSheet';
import { useSettingsStore } from '@/stores/settings/settings.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

const mockSave = jest.fn();

jest.mock('@/stores/settings/settings.storage', () => ({
  settingsStorage: {
    load: jest.fn(async () => null),
    save: (...args: unknown[]) => mockSave(...args),
  },
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

interface HarnessProps {
  visible?: boolean;
  onClose?: () => void;
}

function AppearanceHarness({ visible = true, onClose = jest.fn() }: HarnessProps) {
  const themeOverride = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const amoled = useSettingsStore((state) => state.amoled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);

  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider
        themeOverride={themeOverride}
        onThemeChange={setTheme}
        amoled={amoled}
        hapticsEnabled={hapticsEnabled}
      >
        <AppearanceSheet visible={visible} onClose={onClose} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

describe('AppearanceSheet', () => {
  beforeEach(() => {
    mockSave.mockReset();
    mockSave.mockResolvedValue(undefined);
    useSettingsStore.setState({
      theme: 'light',
      amoled: false,
      hapticsEnabled: true,
      hydrated: true,
      storageError: false,
    });
  });

  it('shows the four themes without a system option and saves a pick', async () => {
    const { getByTestId, getByText, queryByText } = await render(
      <AppearanceHarness />,
    );

    expect(getByText('Signature Light')).toBeTruthy();
    expect(getByText('Signature Dark')).toBeTruthy();
    expect(getByText('Blue City')).toBeTruthy();
    expect(getByText('Dark Amber')).toBeTruthy();
    expect(queryByText('System')).toBeNull();

    await fireEvent.press(getByTestId('appearance.theme.blueCity'));

    expect(useSettingsStore.getState().theme).toBe('blueCity');
    expect(mockSave).toHaveBeenLastCalledWith({
      theme: 'blueCity',
      amoled: false,
      hapticsEnabled: true,
    });
    expect(
      getByTestId('appearance.theme.blueCity').props.accessibilityState.selected,
    ).toBe(true);
  });

  it('shows the AMOLED toggle only on dark themes and saves it', async () => {
    const { getByTestId, queryByTestId } = await render(
      <AppearanceHarness />,
    );

    expect(queryByTestId('appearance.amoledSwitch')).toBeNull();

    await fireEvent.press(getByTestId('appearance.theme.dark'));
    expect(getByTestId('appearance.amoledSwitch')).toBeTruthy();

    await fireEvent.press(getByTestId('appearance.amoledSwitch'));

    expect(useSettingsStore.getState().amoled).toBe(true);
    expect(mockSave).toHaveBeenLastCalledWith({
      theme: 'dark',
      amoled: true,
      hapticsEnabled: true,
    });

    await fireEvent.press(getByTestId('appearance.theme.light'));
    expect(queryByTestId('appearance.amoledSwitch')).toBeNull();
  });

  it('toggles haptics as a switch and saves the change', async () => {
    const { getByTestId } = await render(<AppearanceHarness />);

    await fireEvent.press(getByTestId('appearance.hapticsSwitch'));
    expect(useSettingsStore.getState().hapticsEnabled).toBe(false);
    expect(mockSave).toHaveBeenLastCalledWith({
      theme: 'light',
      amoled: false,
      hapticsEnabled: false,
    });
    expect(
      getByTestId('appearance.hapticsSwitch').props.accessibilityState.checked,
    ).toBe(false);
  });
});
