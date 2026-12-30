import { render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { PlayerOverlaySlot } from '@/components/layout/PlayerOverlaySlot';

describe('PlayerOverlaySlot', () => {
  it('covers the screen without blocking touches and renders children', async () => {
    const { getByTestId, getByText } = await render(
      <PlayerOverlaySlot>
        <Text>Mini player</Text>
      </PlayerOverlaySlot>,
    );

    const slot = getByTestId('shell.playerOverlaySlot');
    const style = StyleSheet.flatten(slot.props.style);

    expect(slot.props.pointerEvents).toBe('box-none');
    expect(style.top).toBe(0);
    expect(style.right).toBe(0);
    expect(style.bottom).toBe(0);
    expect(style.left).toBe(0);
    expect(getByText('Mini player')).toBeTruthy();
  });

  it('hides accessibility descendants when empty', async () => {
    const { getByTestId } = await render(<PlayerOverlaySlot />);

    expect(
      getByTestId('shell.playerOverlaySlot', {
        includeHiddenElements: true,
      }).props.accessibilityElementsHidden,
    ).toBe(true);
  });
});
