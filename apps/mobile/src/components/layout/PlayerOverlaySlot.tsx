/** Touch-transparent absolute host above the navigator for the player UI. */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { layout } from '@/theme/tokens/layout.tokens';

export interface PlayerOverlaySlotProps {
  children?: ReactNode;
}

export function PlayerOverlaySlot({ children }: PlayerOverlaySlotProps) {
  const empty = children == null;

  return (
    <View
      testID="shell.playerOverlaySlot"
      pointerEvents="box-none"
      accessibilityElementsHidden={empty}
      importantForAccessibility={empty ? 'no-hide-descendants' : 'auto'}
      style={styles.slot}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: layout.playerOverlayZIndex,
  },
});
