/** Error-state panel with message and retry action. */
import { StyleSheet, View } from 'react-native';

import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { PillButton } from './PillButton';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry: () => void;
  retryLabel?: string;
  testID?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  testID,
}: ErrorStateProps) {
  const theme = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        { gap: spacing[4], padding: spacing[7] },
      ]}
    >
      <View
        style={[
          styles.badge,
          {
            backgroundColor: theme.colors.errorContainer,
            borderRadius: radii.badge,
          },
        ]}
      >
        <Icon name="error" size={layout.emptyStateIcon} color="error" />
      </View>
      <View style={[styles.copy, { gap: spacing[2] }]}>
        <AppText variant="titleLarge" align="center">
          {title}
        </AppText>
        <AppText variant="bodyMedium" color="onSurfaceVariant" align="center">
          {message}
        </AppText>
      </View>
      <PillButton label={retryLabel} icon="refresh" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: layout.emptyStateBadge,
    height: layout.emptyStateBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    alignItems: 'center',
  },
});
