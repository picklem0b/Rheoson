import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { radii } from '@/theme/radius.tokens';
import { spacing } from '@/theme/spacing.tokens';
import { useTheme } from '@/theme/useTheme';

export interface GallerySectionProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  testID?: string;
}

export function GallerySection({
  title,
  subtitle,
  children,
  testID,
}: GallerySectionProps) {
  const theme = useTheme();

  return (
    <View testID={testID} style={{ gap: spacing[4] }}>
      <View style={{ gap: spacing[1] }}>
        <AppText variant="titleLarge" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodySmall" color="onSurfaceVariant">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View
        style={{
          backgroundColor: theme.colors.surfaceContainer,
          borderRadius: radii.listContainer,
          gap: spacing[5],
          padding: spacing[5],
        }}
      >
        {children}
      </View>
    </View>
  );
}
