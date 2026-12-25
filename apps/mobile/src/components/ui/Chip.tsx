/** Selectable pill chip for filters and option groups. */
import { StyleSheet, View } from 'react-native';

import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import type { IconName } from './icon.map';

export interface ChipProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  icon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

export function Chip({
  label,
  onPress,
  selected = false,
  icon,
  disabled = false,
  accessibilityLabel,
  testID,
}: ChipProps) {
  const theme = useTheme();
  const foreground = selected ? 'primary' : 'onSurfaceVariant';
  const background = selected
    ? withAlpha(theme.colors.primary, 0.22)
    : theme.colors.surfaceContainerHighest;
  const borderColor = selected
    ? withAlpha(theme.colors.primary, 0.48)
    : theme.colors.outlineVariant;

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      haptic="selection"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      style={styles.touch}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: background,
            borderColor,
            borderWidth: 1,
            borderRadius: radii.pill,
            gap: spacing[2],
            paddingHorizontal: spacing[4],
          },
          disabled ? styles.disabled : undefined,
        ]}
      >
        {icon ? <Icon name={icon} size={16} color={foreground} /> : null}
        <AppText variant="labelLarge" color={foreground} numberOfLines={1}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  touch: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  pill: {
    minHeight: layout.chipHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: layout.disabledOpacity,
  },
});
