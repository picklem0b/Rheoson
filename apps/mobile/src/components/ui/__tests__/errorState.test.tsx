import { fireEvent, render } from '@testing-library/react-native';

import { ErrorState } from '@/components/ui/ErrorState';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

describe('ErrorState', () => {
  it('renders the message and calls onRetry', async () => {
    const onRetry = jest.fn();
    const { getByText, getByRole } = await render(
      <ThemeProvider initialTheme="dark">
        <ErrorState
          message="Check your connection and try again."
          onRetry={onRetry}
        />
      </ThemeProvider>,
    );

    expect(getByText('Something went wrong')).toBeTruthy();
    expect(getByText('Check your connection and try again.')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
