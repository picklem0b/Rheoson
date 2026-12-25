/** Rounded button primitive for primary and secondary actions. */
import {
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import type { ThemeColors } from '@/theme/tokens/colors.tokens';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { PressableScale, type HapticKind } from './PressableScale';
import type { IconName } from './icon.map';

export type PillButtonVariant = 'primary' | 'tonal' | 'ghost';

export interface PillButtonProps {
  label: string;
  onPress: () => void;
  variant?: PillButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  haptic?: HapticKind;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function PillButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  haptic = 'light',
  accessibilityLabel,
  testID,
  style,
}: PillButtonProps) {
  const theme = useTheme();
  const variants: Record<
    PillButtonVariant,
    { background?: string; foreground: keyof ThemeColors }
  > = {
    primary: {
      background: theme.colors.primary,
      foreground: 'onPrimary',
    },
    tonal: {
      background: theme.colors.primaryContainer,
      foreground: 'onPrimaryContainer',
    },
    ghost: {
      foreground: 'primary',
    },
  };
  const palette = variants[variant];

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      haptic={haptic}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.button,
        { backgroundColor: palette.background },
        disabled ? styles.disabled : undefined,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={palette.foreground} /> : null}
      <AppText
        variant="labelLarge"
        color={palette.foreground}
        numberOfLines={1}
        style={styles.label}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing[6],
    gap: spacing[3],
    borderRadius: radii.pill,
  },
  disabled: {
    opacity: layout.disabledOpacity,
  },
  label: {
    textAlign: 'center',
  },
});
