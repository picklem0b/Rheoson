import { act, fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SleepTimerSheet } from '@/features/player/SleepTimerSheet';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSheet(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('SleepTimerSheet', () => {
  beforeEach(() => {
    resetPlayerStoreForTests();
  });

  it('shows all preset options and starts a timer', async () => {
    const onClose = jest.fn();
    const { getByTestId, getByText, getAllByText } = await renderSheet(
      <SleepTimerSheet onClose={onClose} />,
    );

    expect(getByText('Sleep timer')).toBeTruthy();
    expect(getByTestId('sleepTimer.status').props.children).toBe('Off');
    expect(getByTestId('sleepTimer.option.off').props.accessibilityState).toMatchObject(
      { selected: true, checked: true },
    );
    for (const label of [
      'Off',
      '5 minutes',
      '10 minutes',
      '15 minutes',
      '30 minutes',
      '60 minutes',
    ]) {
      expect(getAllByText(label).length).toBeGreaterThan(0);
    }

    await fireEvent.press(getByTestId('sleepTimer.option.15'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(usePlayerStore.getState().sleepTimerMinutes).toBe(15);
    expect(usePlayerStore.getState().sleepTimerEndsAtMillis).not.toBeNull();
    expect(getByTestId('sleepTimer.status').props.children).toBe(
      'Pauses playback in 15 min',
    );
    expect(getByTestId('sleepTimer.option.15').props.accessibilityState).toMatchObject(
      { selected: true, checked: true },
    );
  });

  it('shows an active timer and turns it off', async () => {
    await act(async () => {
      usePlayerStore.getState().startSleepTimer(30);
    });
    const onClose = jest.fn();
    const { getByTestId } = await renderSheet(
      <SleepTimerSheet onClose={onClose} />,
    );

    expect(getByTestId('sleepTimer.status').props.children).toBe(
      'Pauses playback in 30 min',
    );
    expect(getByTestId('sleepTimer.option.30').props.accessibilityState).toMatchObject(
      { selected: true, checked: true },
    );
    expect(getByTestId('sleepTimer.option.off').props.accessibilityState).toMatchObject(
      { selected: false, checked: false },
    );

    await fireEvent.press(getByTestId('sleepTimer.option.off'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(usePlayerStore.getState().sleepTimerMinutes).toBeNull();
    expect(usePlayerStore.getState().sleepTimerEndsAtMillis).toBeNull();
    expect(getByTestId('sleepTimer.status').props.children).toBe('Off');
  });

  it('starts a 60 minute timer', async () => {
    const onClose = jest.fn();
    const { getByTestId } = await renderSheet(
      <SleepTimerSheet onClose={onClose} />,
    );
    await fireEvent.press(getByTestId('sleepTimer.option.60'));
    expect(usePlayerStore.getState().sleepTimerMinutes).toBe(60);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
