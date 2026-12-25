import { fireEvent, render } from '@testing-library/react-native';

import { PillButton } from '@/components/ui/PillButton';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

describe('PillButton', () => {
  it('renders its label and fires onPress', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="dark">
        <PillButton label="Play now" icon="play" onPress={onPress} />
      </ThemeProvider>,
    );

    await fireEvent.press(getByRole('button', { name: 'Play now' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire when disabled', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="light">
        <PillButton label="Saving" disabled onPress={onPress} />
      </ThemeProvider>,
    );
    const button = getByRole('button', { name: 'Saving' });

    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button.props.accessibilityState).toEqual({ disabled: true });
  });
});
