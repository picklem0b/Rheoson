import { fireEvent, render } from '@testing-library/react-native';

import { Toast } from '@/components/ui/Toast';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

describe('Toast', () => {
  it('shows a message and handles its action', async () => {
    const onAction = jest.fn();
    const { getByText, getByRole } = await render(
      <ThemeProvider initialTheme="dark">
        <Toast
          visible
          message="Track removed"
          actionLabel="Undo"
          onAction={onAction}
        />
      </ThemeProvider>,
    );

    expect(getByText('Track removed')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Undo' }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('hides an invisible toast from accessibility', async () => {
    const { getByTestId } = await render(
      <ThemeProvider initialTheme="light">
        <Toast testID="toast" visible={false} message="Hidden" />
      </ThemeProvider>,
    );
    const toast = getByTestId('toast', { includeHiddenElements: true });

    expect(toast.props.accessibilityElementsHidden).toBe(true);
    expect(toast.props.pointerEvents).toBe('none');
  });
});
