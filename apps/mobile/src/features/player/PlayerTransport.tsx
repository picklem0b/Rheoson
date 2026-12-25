/**
 * Main transport row: previous and next in glass circles, and a morphing
 * play/pause pill with its label.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';

export interface PlayerTransportProps {
  isPlaying: boolean;
  onPrevious: () => void;
  onPlayPause: () => void;
  onNext: () => void;
  canSkip?: boolean;
}

export function PlayerTransport({
  isPlaying,
  onPrevious,
  onPlayPause,
  onNext,
  canSkip = true,
}: PlayerTransportProps) {
  const theme = useTheme();

  return (
    <View style={[styles.row, { gap: spacing[5] }]}>
      <PressableScale
        testID="player.previous"
        accessibilityLabel="Previous track"
        onPress={onPrevious}
        disabled={!canSkip}
        haptic="selection"
        scaleTo={0.88}
        style={[
          styles.sideButton,
          {
            backgroundColor: theme.colors.surfaceContainerHigh,
            borderRadius: radii.pill,
            opacity: canSkip ? 1 : layout.disabledOpacity,
          },
        ]}
      >
        <Icon name="previous" size={28} color="onSurface" />
      </PressableScale>
      <PressableScale
        testID="player.playPause"
        accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        accessibilityState={{ selected: isPlaying }}
        onPress={onPlayPause}
        haptic="selection"
        scaleTo={0.94}
        style={[
          styles.playPill,
          {
            backgroundColor: theme.colors.primary,
            borderRadius: isPlaying ? 18 : 30,
          },
        ]}
      >
        <AnimatedPlayPauseIcon
          isPlaying={isPlaying}
          size={26}
          color="onPrimary"
        />
        <AppText variant="titleMedium" color="onPrimary" bold>
          {isPlaying ? 'Pause' : 'Play'}
        </AppText>
      </PressableScale>
      <PressableScale
        testID="player.next"
        accessibilityLabel="Next track"
        onPress={onNext}
        disabled={!canSkip}
        haptic="selection"
        scaleTo={0.88}
        style={[
          styles.sideButton,
          {
            backgroundColor: theme.colors.surfaceContainerHigh,
            borderRadius: radii.pill,
            opacity: canSkip ? 1 : layout.disabledOpacity,
          },
        ]}
      >
        <Icon name="next" size={28} color="onSurface" />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  sideButton: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPill: {
    flex: 1,
    minWidth: 112,
    maxWidth: 188,
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
});
