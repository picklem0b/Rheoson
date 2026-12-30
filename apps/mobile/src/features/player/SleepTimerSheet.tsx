/** Sleep timer sheet with preset durations and an off option. */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';

export interface SleepTimerSheetProps {
  visible?: boolean;
  onClose: () => void;
}

interface SleepOption {
  minutes: number | null;
  label: string;
  testID: string;
}

const SLEEP_OPTIONS: readonly SleepOption[] = [
  { minutes: null, label: 'Off', testID: 'sleepTimer.option.off' },
  { minutes: 5, label: '5 minutes', testID: 'sleepTimer.option.5' },
  { minutes: 10, label: '10 minutes', testID: 'sleepTimer.option.10' },
  { minutes: 15, label: '15 minutes', testID: 'sleepTimer.option.15' },
  { minutes: 30, label: '30 minutes', testID: 'sleepTimer.option.30' },
  { minutes: 60, label: '60 minutes', testID: 'sleepTimer.option.60' },
];

export function SleepTimerSheet({
  visible = true,
  onClose,
}: SleepTimerSheetProps) {
  const theme = useTheme();
  const sleepTimerMinutes = usePlayerStore(
    (state) => state.sleepTimerMinutes,
  );
  const startSleepTimer = usePlayerStore((state) => state.startSleepTimer);
  const clearSleepTimer = usePlayerStore((state) => state.clearSleepTimer);

  const selectOption = (minutes: number | null) => {
    if (minutes === null) {
      clearSleepTimer();
    } else {
      startSleepTimer(minutes);
    }
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Sleep timer"
      testID="sleepTimer.sheet"
    >
      <AppText
        testID="sleepTimer.status"
        variant="bodyMedium"
        color="onSurfaceVariant"
      >
        {sleepTimerMinutes === null
          ? 'Off'
          : `Pauses playback in ${sleepTimerMinutes} min`}
      </AppText>
      <View style={{ gap: spacing[2] }}>
        {SLEEP_OPTIONS.map((option) => {
          const selected =
            option.minutes === null
              ? sleepTimerMinutes === null
              : sleepTimerMinutes === option.minutes;
          return (
            <PressableScale
              key={option.testID}
              testID={option.testID}
              accessibilityLabel={option.label}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              onPress={() => selectOption(option.minutes)}
              haptic="selection"
              style={[
                styles.option,
                {
                  backgroundColor: selected
                    ? theme.colors.primaryContainer
                    : theme.colors.surfaceContainerLow,
                  borderRadius: theme.radii.medium,
                  gap: spacing[3],
                  paddingHorizontal: spacing[4],
                },
              ]}
            >
              <AppText
                variant="bodyLarge"
                color={selected ? 'onPrimaryContainer' : 'onSurface'}
                style={styles.label}
              >
                {option.label}
              </AppText>
              {selected ? (
                <Icon name="check" size={20} color="primary" />
              ) : null}
            </PressableScale>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    flex: 1,
  },
});
