/** Empty-state panel with icon, title, message, and optional action. */
import { StyleSheet, View } from 'react-native';

import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { PillButton } from './PillButton';
import type { IconName } from './icon.map';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

export function EmptyState({
  icon = 'music',
  title,
  message,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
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
            backgroundColor: theme.colors.surfaceContainerHigh,
            borderRadius: radii.badge,
          },
        ]}
      >
        <Icon
          name={icon}
          size={layout.emptyStateIcon}
          color="onSurfaceVariant"
        />
      </View>
      <View style={[styles.copy, { gap: spacing[2] }]}>
        <AppText variant="titleLarge" align="center">
          {title}
        </AppText>
        <AppText variant="bodyMedium" color="onSurfaceVariant" align="center">
          {message}
        </AppText>
      </View>
      {actionLabel && onAction ? (
        <PillButton label={actionLabel} onPress={onAction} />
      ) : null}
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
