import { fireEvent, render } from '@testing-library/react-native';

import { SearchField } from '@/components/ui/SearchField';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

describe('SearchField', () => {
  it('emits text changes and submits the current value', async () => {
    const onChangeText = jest.fn();
    const onSubmit = jest.fn();
    const { getByLabelText } = await render(
      <ThemeProvider initialTheme="dark">
        <SearchField
          value="jazz"
          onChangeText={onChangeText}
          onSubmit={onSubmit}
          accessibilityLabel="Search library"
        />
      </ThemeProvider>,
    );
    const input = getByLabelText('Search library');

    await fireEvent.changeText(input, 'jazz piano');
    await fireEvent(input, 'submitEditing');

    expect(onChangeText).toHaveBeenCalledWith('jazz piano');
    expect(onSubmit).toHaveBeenCalledWith('jazz');
  });

  it('shows a clear button when the field has text', async () => {
    const onChangeText = jest.fn();
    const { getByLabelText } = await render(
      <ThemeProvider initialTheme="light">
        <SearchField value="jazz" onChangeText={onChangeText} />
      </ThemeProvider>,
    );

    await fireEvent.press(getByLabelText('Clear search'));

    expect(onChangeText).toHaveBeenCalledWith('');
  });

  it('hides the clear button when empty', async () => {
    const { queryByLabelText } = await render(
      <ThemeProvider initialTheme="dark">
        <SearchField value="" onChangeText={jest.fn()} />
      </ThemeProvider>,
    );

    expect(queryByLabelText('Clear search')).toBeNull();
  });
});
