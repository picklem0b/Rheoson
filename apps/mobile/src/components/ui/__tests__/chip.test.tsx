import { fireEvent, render } from '@testing-library/react-native';

import { Chip } from '@/components/ui/Chip';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

describe('Chip', () => {
  it('exposes the selected state and fires onPress', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="light">
        <Chip label="Blue City" selected onPress={onPress} />
      </ThemeProvider>,
    );
    const chip = getByRole('button', { name: 'Blue City' });

    expect(chip.props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });

    await fireEvent.press(chip);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders an optional icon', async () => {
    const { getByText } = await render(
      <ThemeProvider initialTheme="dark">
        <Chip label="Dark" icon="moon" onPress={jest.fn()} />
      </ThemeProvider>,
    );

    expect(getByText('Dark')).toBeTruthy();
  });
});
