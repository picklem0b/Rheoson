import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PillButton } from '@/components/ui/PillButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { SearchField } from '@/components/ui/SearchField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { Toast } from '@/components/ui/Toast';
import {
  themeLabels,
  themeShortLabels,
  type ThemeName,
} from '@/theme/colors.tokens';
import { withAlpha } from '@/theme/color.util';
import { layout } from '@/theme/layout.tokens';
import { radii } from '@/theme/radius.tokens';
import { spacing } from '@/theme/spacing.tokens';
import { useTheme } from '@/theme/useTheme';

import { ColorSwatches } from './ColorSwatches';
import { GallerySection } from './GallerySection';
import { TypographySpecimen } from './TypographySpecimen';

export interface GalleryScreenProps {
  onBack?: () => void;
}

type LibraryFilter = 'overview' | 'songs' | 'albums';

const FILTER_OPTIONS = [
  { value: 'overview', label: 'Overview' },
  { value: 'songs', label: 'Songs' },
  { value: 'albums', label: 'Albums' },
] as const satisfies readonly { value: LibraryFilter; label: string }[];

const PLAYLIST_CHOICES = ['Night drive', 'Focus', 'Saved for later'] as const;

function themeIcon(name: ThemeName) {
  if (name === 'dark' || name === 'darkAmber') return 'moon' as const;
  if (name === 'blueCity') return 'sparkles' as const;
  return 'sun' as const;
}

export function GalleryScreen({ onBack }: GalleryScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<LibraryFilter>('overview');
  const [query, setQuery] = useState('');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('Saved to your library');

  const showToast = (message: string) => {
    setToastMessage(message);
    setToastVisible(true);
  };

  return (
    <View testID="gallery.screen" style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + spacing[5],
          paddingBottom: insets.bottom + spacing[9],
          paddingHorizontal: spacing[5],
        }}
      >
        <View style={[styles.content, { gap: spacing[8] }]}>
          <View style={[styles.headerRow, { gap: spacing[4] }]}>
            {onBack ? (
              <PressableScale
                onPress={onBack}
                haptic="light"
                accessibilityLabel="Back to shell"
                style={[
                  styles.backButton,
                  {
                    width: layout.minTouchTarget,
                    height: layout.minTouchTarget,
                    borderRadius: radii.pill,
                    backgroundColor: theme.colors.surfaceContainerHigh,
                  },
                ]}
              >
                <Icon name="back" size={24} color="onSurface" />
              </PressableScale>
            ) : null}
            <View style={[styles.headerCopy, { gap: spacing[1] }]}>
              <AppText variant="labelMedium" color="primary">
                PHASE 1 · DESIGN SYSTEM
              </AppText>
              <AppText variant="headlineLarge" accessibilityRole="header">
                Design system
              </AppText>
              <AppText variant="bodyMedium" color="onSurfaceVariant">
                Tokens and primitives preview.
              </AppText>
            </View>
          </View>

          <GallerySection
            title="Theme"
            subtitle="Starts from the OS light or dark scheme, then switches manually."
            testID="gallery.themeSection"
          >
            <View style={{ gap: spacing[4] }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.chipRow, { gap: spacing[2] }]}
              >
                {theme.themeNames.map((name) => (
                  <Chip
                    key={name}
                    label={themeShortLabels[name]}
                    icon={themeIcon(name)}
                    selected={theme.name === name}
                    onPress={() => theme.setTheme(name)}
                    accessibilityLabel={`Theme ${themeLabels[name]}`}
                  />
                ))}
              </ScrollView>
              <LinearGradient
                colors={[
                  withAlpha(theme.colors.primary, 0.4),
                  withAlpha(theme.colors.tertiary, 0.22),
                ] as const}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  borderRadius: radii.large,
                  padding: spacing[4],
                }}
              >
                <GlassSurface
                  variant="header"
                  testID="gallery.themeCard"
                  style={{ padding: spacing[5], gap: spacing[2] }}
                >
                  <View style={[styles.row, { gap: spacing[3] }]}>
                    <Icon
                      name={themeIcon(theme.name)}
                      size={20}
                      color="primary"
                    />
                    <AppText variant="titleMedium" testID="gallery.activeTheme">
                      {themeLabels[theme.name]}
                    </AppText>
                  </View>
                  <AppText variant="bodySmall" color="onSurfaceVariant">
                    {`isDark: ${String(theme.isDark)} · AMOLED: ${String(theme.isAmoled)}`}
                  </AppText>
                  <AppText variant="bodySmall" color="onSurfaceVariant">
                    {theme.glassCapable
                      ? 'Native liquid glass'
                      : 'Tinted glass fallback'}
                  </AppText>
                </GlassSurface>
              </LinearGradient>
            </View>
          </GallerySection>

          <GallerySection
            title="Typography"
            subtitle="Figtree variable font, 15 roles, 11dp minimum."
            testID="gallery.typographySection"
          >
            <TypographySpecimen />
          </GallerySection>

          <GallerySection
            title="Color tokens"
            subtitle="Semantic surfaces, accents, and status colors."
            testID="gallery.colorSection"
          >
            <ColorSwatches />
          </GallerySection>

          <GallerySection
            title="Controls"
            subtitle="Segmented tabs, chips, search, and buttons."
            testID="gallery.controlsSection"
          >
            <View style={{ gap: spacing[4] }}>
              <SegmentedControl
                options={FILTER_OPTIONS}
                value={filter}
                onChange={setFilter}
                accessibilityLabel="Library filter"
              />
              <AppText variant="bodySmall" color="onSurfaceVariant">
                {`Selected filter: ${filter}`}
              </AppText>
              <SearchField
                value={query}
                onChangeText={setQuery}
                onSubmit={(value) =>
                  showToast(
                    value.trim()
                      ? `Searching for “${value.trim()}”`
                      : 'Type something to search',
                  )
                }
                accessibilityLabel="Search library"
              />
              <View style={[styles.wrapRow, { gap: spacing[3] }]}>
                <PillButton
                  label="Play now"
                  icon="play"
                  onPress={() => showToast('Play pressed')}
                />
                <PillButton
                  label="Add to queue"
                  icon="queue"
                  variant="tonal"
                  onPress={() => showToast('Added to queue')}
                />
                <PillButton
                  label="Ghost action"
                  variant="ghost"
                  onPress={() => showToast('Ghost pressed')}
                />
              </View>
            </View>
          </GallerySection>

          <GallerySection
            title="Feedback states"
            subtitle="Skeletons, empty, error, sheet, and toast."
            testID="gallery.feedbackSection"
          >
            <View style={{ gap: spacing[5] }}>
              <View style={[styles.row, { gap: spacing[4] }]}>
                <Skeleton width={64} height={64} radius={radii.artwork} />
                <View style={[styles.skeletonCopy, { gap: spacing[2] }]}>
                  <Skeleton height={16} width="70%" />
                  <Skeleton height={12} width="45%" />
                </View>
              </View>
              <View style={[styles.wrapRow, { gap: spacing[3] }]}>
                <PillButton
                  label="Show sheet"
                  icon="playlistAdd"
                  variant="tonal"
                  onPress={() => setSheetVisible(true)}
                />
                <PillButton
                  label="Show toast"
                  icon="sparkles"
                  variant="ghost"
                  onPress={() => showToast('Saved to your library')}
                />
              </View>
              <EmptyState
                icon="inbox"
                title="No downloads yet"
                message="Downloaded tracks will appear here."
                actionLabel="Browse music"
                onAction={() => showToast('Browsing music')}
              />
              <ErrorState
                message="Check your connection and try again."
                onRetry={() => showToast('Retry requested')}
              />
            </View>
          </GallerySection>
        </View>
      </ScrollView>

      <Sheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title="Add to playlist"
      >
        <AppText variant="bodyMedium" color="onSurfaceVariant">
          Choose a playlist for “Midnight City”.
        </AppText>
        <View style={{ gap: spacing[2] }}>
          {PLAYLIST_CHOICES.map((name) => (
            <PressableScale
              key={name}
              haptic="light"
              onPress={() => {
                setSheetVisible(false);
                showToast(`Added to ${name}`);
              }}
              style={[
                styles.sheetRow,
                {
                  backgroundColor: withAlpha(
                    theme.colors.surfaceContainerHighest,
                    0.7,
                  ),
                  borderRadius: radii.trackRow,
                  paddingHorizontal: spacing[4],
                },
              ]}
            >
              <AppText variant="titleMedium">{name}</AppText>
              <Icon name="plus" size={20} color="onSurfaceVariant" />
            </PressableScale>
          ))}
        </View>
      </Sheet>

      <View
        pointerEvents="box-none"
        style={[
          styles.toastLayer,
          {
            bottom: insets.bottom + spacing[5],
            paddingHorizontal: spacing[5],
          },
        ]}
      >
        <Toast
          visible={toastVisible}
          message={toastMessage}
          actionLabel="Dismiss"
          onAction={() => setToastVisible(false)}
          testID="gallery.toast"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerCopy: {
    flex: 1,
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  chipRow: {
    alignItems: 'center',
  },
  skeletonCopy: {
    flex: 1,
  },
  sheetRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toastLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
