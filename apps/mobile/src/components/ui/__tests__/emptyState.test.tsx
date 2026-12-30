import { fireEvent, render } from '@testing-library/react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';

describe('EmptyState', () => {
  it('renders copy and fires the optional action', async () => {
    const onAction = jest.fn();
    const { getByText, getByRole } = await render(
      <ThemeProvider initialTheme="light">
        <EmptyState
          icon="inbox"
          title="No downloads yet"
          message="Downloaded tracks will appear here."
          actionLabel="Browse music"
          onAction={onAction}
        />
      </ThemeProvider>,
    );

    expect(getByText('No downloads yet')).toBeTruthy();
    expect(getByText('Downloaded tracks will appear here.')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Browse music' }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('hides the action when no handler is provided', async () => {
    const { queryByRole } = await render(
      <ThemeProvider initialTheme="dark">
        <EmptyState
          title="Nothing here"
          message="Try another search."
          actionLabel="Browse music"
        />
      </ThemeProvider>,
    );

    expect(queryByRole('button', { name: 'Browse music' })).toBeNull();
  });
});
