import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

describe('PressableScale', () => {
  it('fires onPress and uses the button role', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="dark">
        <PressableScale accessibilityLabel="Play track" onPress={onPress}>
          <Text>Play</Text>
        </PressableScale>
      </ThemeProvider>,
    );

    await fireEvent.press(getByRole('button', { name: 'Play track' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('marks disabled buttons as disabled', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="dark">
        <PressableScale accessibilityLabel="Disabled action" disabled onPress={onPress}>
          <Text>Disabled</Text>
        </PressableScale>
      </ThemeProvider>,
    );
    const button = getByRole('button', { name: 'Disabled action' });

    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button.props.accessibilityState).toEqual({ disabled: true });
  });
});
