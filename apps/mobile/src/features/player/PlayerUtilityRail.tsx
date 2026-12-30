/**
 * Utility rail with segmented shuffle, sleep timer, and repeat controls.
 * Active segments fill with the primary container and show a small dot.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import type { IconName } from '@/components/ui/icon.map';
import type { RepeatMode } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export interface PlayerUtilityRailProps {
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  sleepTimerMinutes: number | null;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onOpenSleepTimer: () => void;
}

interface RailButtonProps {
  testID: string;
  label: string;
  accessibilityLabel: string;
  icon: IconName;
  active: boolean;
  onPress: () => void;
  style: object;
  badge?: string;
  badgeTestID?: string;
}

function RailButton({
  testID,
  label,
  accessibilityLabel,
  icon,
  active,
  onPress,
  style,
  badge,
  badgeTestID,
}: RailButtonProps) {
  const theme = useTheme();
  const contentColor = active ? 'onPrimaryContainer' : 'onSecondaryContainer';
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      haptic="selection"
      style={[
        styles.button,
        {
          backgroundColor: active
            ? theme.colors.primaryContainer
            : theme.colors.secondaryContainer,
        },
        style,
      ]}
    >
      <View>
        <Icon name={icon} size={20} color={contentColor} />
        {badge ? (
          <View
            testID={badgeTestID}
            style={[
              styles.badge,
              {
                backgroundColor: theme.colors.primary,
                borderRadius: radii.pill,
              },
            ]}
          >
            <AppText variant="labelSmall" color="onPrimary">
              {badge}
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="labelSmall" color={contentColor} numberOfLines={1}>
        {label}
      </AppText>
      {active ? (
        <View
          style={[
            styles.activeDot,
            { backgroundColor: withAlpha(theme.colors.primary, 0.9) },
          ]}
        />
      ) : null}
    </PressableScale>
  );
}

function repeatLabel(mode: RepeatMode): string {
  if (mode === 'one') {
    return 'Repeat one';
  }
  if (mode === 'all') {
    return 'Repeat all';
  }
  return 'Repeat off';
}

export function PlayerUtilityRail({
  shuffleEnabled,
  repeatMode,
  sleepTimerMinutes,
  onToggleShuffle,
  onCycleRepeat,
  onOpenSleepTimer,
}: PlayerUtilityRailProps) {
  const theme = useTheme();
  return (
    <View
      testID="player.utilityRail"
      style={[
        styles.rail,
        {
          backgroundColor: theme.colors.surfaceContainerLow,
          borderRadius: radii.pill,
          padding: spacing[2],
          gap: 6,
        },
      ]}
    >
      <RailButton
        testID="player.shuffle"
        label="Shuffle"
        accessibilityLabel={`Shuffle ${shuffleEnabled ? 'on' : 'off'}`}
        icon="shuffle"
        active={shuffleEnabled}
        onPress={onToggleShuffle}
        style={styles.leftSegment}
      />
      <RailButton
        testID="player.sleepTimer"
        label={
          sleepTimerMinutes === null ? 'Sleep' : `${sleepTimerMinutes} min`
        }
        accessibilityLabel={
          sleepTimerMinutes === null
            ? 'Sleep timer'
            : `Sleep timer, ${sleepTimerMinutes} minutes`
        }
        icon="timer"
        active={sleepTimerMinutes !== null}
        onPress={onOpenSleepTimer}
        style={styles.middleSegment}
      />
      <RailButton
        testID="player.repeat"
        label="Repeat"
        accessibilityLabel={repeatLabel(repeatMode)}
        icon="repeat"
        active={repeatMode !== 'off'}
        onPress={onCycleRepeat}
        style={styles.rightSegment}
        badge={repeatMode === 'one' ? '1' : undefined}
        badgeTestID="player.repeatOneBadge"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  button: {
    flex: 1,
    minHeight: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
  },
  leftSegment: {
    borderTopLeftRadius: radii.pill,
    borderBottomLeftRadius: radii.pill,
    borderTopRightRadius: radii.extraSmall,
    borderBottomRightRadius: radii.extraSmall,
  },
  middleSegment: {
    borderRadius: radii.extraSmall,
  },
  rightSegment: {
    borderTopRightRadius: radii.pill,
    borderBottomRightRadius: radii.pill,
    borderTopLeftRadius: radii.extraSmall,
    borderBottomLeftRadius: radii.extraSmall,
  },
  badge: {
    position: 'absolute',
    right: -8,
    top: -5,
    minWidth: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  activeDot: {
    position: 'absolute',
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
