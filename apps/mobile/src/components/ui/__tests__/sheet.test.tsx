import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Sheet } from '@/components/ui/Sheet';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSheet(onClose: () => void, visible = true) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">
        <Sheet visible={visible} onClose={onClose} title="Add to playlist">
          <Text>Sheet body</Text>
        </Sheet>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('Sheet', () => {
  it('renders its title and children when visible', async () => {
    const { getByText } = await renderSheet(jest.fn());

    expect(getByText('Add to playlist')).toBeTruthy();
    expect(getByText('Sheet body')).toBeTruthy();
  });

  it('closes from the header button and the scrim', async () => {
    const onClose = jest.fn();
    const { getByLabelText } = await renderSheet(onClose);

    await fireEvent.press(getByLabelText('Close sheet'));
    await fireEvent.press(
      getByLabelText('Dismiss sheet', { includeHiddenElements: true }),
    );

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
