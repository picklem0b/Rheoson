import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { TabScaffold } from '@/components/layout/TabScaffold';
import { AppearanceSheet } from '@/features/settings/AppearanceSheet';
import { layout } from '@/theme/layout.tokens';
import { radii } from '@/theme/radius.tokens';
import { spacing } from '@/theme/spacing.tokens';
import { useTheme } from '@/theme/useTheme';

export interface FeedScreenProps {
  onOpenGallery?: () => void;
}

export function FeedScreen({ onOpenGallery }: FeedScreenProps) {
  const theme = useTheme();
  const [appearanceOpen, setAppearanceOpen] = useState(false);

  return (
    <>
      <TabScaffold
        title="Feed"
        subtitle="Your music, picked for you."
        testID="feed.screen"
        headerRight={
          <PressableScale
            testID="feed.appearanceButton"
            accessibilityLabel="Appearance settings"
            onPress={() => setAppearanceOpen(true)}
            haptic="light"
            style={[
              styles.appearanceButton,
              {
                backgroundColor: theme.colors.surfaceContainerHigh,
                borderRadius: radii.pill,
              },
            ]}
          >
            <Icon name="palette" size={22} color="onSurface" />
          </PressableScale>
        }
      >
        <GlassSurface style={{ padding: spacing[5] }}>
          <EmptyState
            icon="sparkles"
            title="Your feed is warming up"
            message="Shelves and picks will appear here."
          />
        </GlassSurface>
      </TabScaffold>
      <AppearanceSheet
        visible={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        onOpenGallery={onOpenGallery}
      />
    </>
  );
}

const styles = StyleSheet.create({
  appearanceButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
