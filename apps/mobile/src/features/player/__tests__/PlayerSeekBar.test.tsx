import { fireEvent, render } from '@testing-library/react-native';

import { PlayerSeekBar } from '@/features/player/PlayerSeekBar';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

function renderBar(
  props: Partial<{
    positionMs: number;
    durationMs: number;
    onSeek: jest.Mock;
  }> = {},
) {
  const onSeek = props.onSeek ?? jest.fn();
  return render(
    <ThemeProvider initialTheme="dark">
      <PlayerSeekBar
        positionMs={props.positionMs ?? 30000}
        durationMs={props.durationMs ?? 120000}
        onSeek={onSeek}
      />
    </ThemeProvider>,
  );
}

describe('PlayerSeekBar', () => {
  it('shows elapsed and total time with a proportional fill', async () => {
    const { getByTestId } = await renderBar();

    expect(getByTestId('player.seekBar.current').props.children).toBe('0:30');
    expect(getByTestId('player.seekBar.total').props.children).toBe('2:00');
    expect(getByTestId('player.seekBar.fill').props.style.width).toBe('25%');
    expect(getByTestId('player.seekBar').props.accessibilityValue).toEqual({
      min: 0,
      max: 120000,
      now: 30000,
    });
  });

  it('seeks on tap after layout and clamps to the bar edges', async () => {
    const onSeek = jest.fn();
    const { getByTestId } = await renderBar({ onSeek });
    const bar = getByTestId('player.seekBar');

    await fireEvent(bar, 'layout', {
      nativeEvent: { layout: { width: 200, height: 28 } },
    });
    expect(getByTestId('player.seekBar.thumb')).toBeTruthy();

    await fireEvent.press(bar, { nativeEvent: { locationX: 100 } });
    expect(onSeek).toHaveBeenLastCalledWith(60000);

    await fireEvent.press(bar, { nativeEvent: { locationX: 500 } });
    expect(onSeek).toHaveBeenLastCalledWith(120000);

    await fireEvent.press(bar, { nativeEvent: { locationX: -20 } });
    expect(onSeek).toHaveBeenLastCalledWith(0);
  });

  it('supports accessibility seek actions', async () => {
    const onSeek = jest.fn();
    const { getByTestId } = await renderBar({ onSeek });
    const bar = getByTestId('player.seekBar');

    await fireEvent(bar, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onSeek).toHaveBeenLastCalledWith(35000);
    await fireEvent(bar, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(onSeek).toHaveBeenLastCalledWith(25000);
    await fireEvent(bar, 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });
    expect(onSeek).toHaveBeenCalledTimes(2);
  });

  it('ignores taps before layout and when duration is unknown', async () => {
    const onSeek = jest.fn();
    const { getByTestId } = await renderBar({ onSeek });

    await fireEvent.press(getByTestId('player.seekBar'), {
      nativeEvent: { locationX: 10 },
    });
    expect(onSeek).not.toHaveBeenCalled();
  });

  it('toggles the right time label between total and remaining', async () => {
    const { getByTestId } = await renderBar();

    expect(getByTestId('player.seekBar.total').props.children).toBe('2:00');
    expect(
      getByTestId('player.seekBar.remainingToggle').props.accessibilityLabel,
    ).toBe('Total time, tap to show remaining');

    await fireEvent.press(getByTestId('player.seekBar.remainingToggle'));
    expect(getByTestId('player.seekBar.total').props.children).toBe(
      '\u22121:30',
    );
    expect(
      getByTestId('player.seekBar.remainingToggle').props.accessibilityLabel,
    ).toBe('Remaining time, tap to show total');

    await fireEvent.press(getByTestId('player.seekBar.remainingToggle'));
    expect(getByTestId('player.seekBar.total').props.children).toBe('2:00');
  });

  it('handles zero duration and clamps positions above duration', async () => {
    const onSeek = jest.fn();
    const zero = await renderBar({ onSeek, durationMs: 0, positionMs: 0 });
    expect(zero.getByTestId('player.seekBar.total').props.children).toBe('0:00');
    await fireEvent.press(zero.getByTestId('player.seekBar'), {
      nativeEvent: { locationX: 10 },
    });
    expect(onSeek).not.toHaveBeenCalled();

    const clamped = await renderBar({ positionMs: 200000, durationMs: 120000 });
    expect(clamped.getByTestId('player.seekBar.fill').props.style.width).toBe(
      '100%',
    );
  });
});
