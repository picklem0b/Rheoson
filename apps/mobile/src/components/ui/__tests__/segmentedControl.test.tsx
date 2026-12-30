import { fireEvent, render } from '@testing-library/react-native';

import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

const OPTIONS = [
  { value: 'overview', label: 'Overview' },
  { value: 'songs', label: 'Songs' },
  { value: 'albums', label: 'Albums' },
] as const;

describe('SegmentedControl', () => {
  it('renders tabs and reports the selected option', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="dark">
        <SegmentedControl
          options={OPTIONS}
          value="overview"
          onChange={onChange}
          accessibilityLabel="Library filter"
        />
      </ThemeProvider>,
    );

    expect(getByRole('tab', { name: 'Overview' }).props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });

    await fireEvent.press(getByRole('tab', { name: 'Songs' }));

    expect(onChange).toHaveBeenCalledWith('songs');
  });

  it('updates the selected state when the value changes', async () => {
    const { getByRole, rerender } = await render(
      <ThemeProvider initialTheme="light">
        <SegmentedControl options={OPTIONS} value="overview" onChange={jest.fn()} />
      </ThemeProvider>,
    );

    await rerender(
      <ThemeProvider initialTheme="light">
        <SegmentedControl options={OPTIONS} value="albums" onChange={jest.fn()} />
      </ThemeProvider>,
    );

    expect(getByRole('tab', { name: 'Albums' }).props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
  });
});
