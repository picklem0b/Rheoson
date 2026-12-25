import { fireEvent, render } from '@testing-library/react-native';

import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

function renderSwitch(value: boolean, onValueChange = jest.fn(), disabled = false) {
  return render(
    <ThemeProvider initialTheme="dark">
      <ToggleSwitch
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel="Test switch"
        disabled={disabled}
        testID="test.switch"
      />
    </ThemeProvider>,
  );
}

describe('ToggleSwitch', () => {
  it('exposes the switch role and checked state', async () => {
    const { getByRole } = await renderSwitch(true);

    const toggle = getByRole('switch', { name: 'Test switch' });
    expect(toggle.props.accessibilityState).toEqual({
      checked: true,
      disabled: false,
    });
  });

  it('requests the next value when pressed', async () => {
    const onValueChange = jest.fn();
    const { getByRole } = await renderSwitch(false, onValueChange);

    await fireEvent.press(getByRole('switch', { name: 'Test switch' }));

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('does not change when disabled', async () => {
    const onValueChange = jest.fn();
    const { getByRole } = await renderSwitch(false, onValueChange, true);
    const toggle = getByRole('switch', { name: 'Test switch' });

    await fireEvent.press(toggle);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(toggle.props.accessibilityState).toEqual({
      checked: false,
      disabled: true,
    });
  });
});
