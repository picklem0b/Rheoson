/**
 * Feed shelf card with square or 16:9 artwork, one title line, and one info line.
 * Matches Android's ShelfSquareCard and ShelfWideCard sizing and text layout.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import type { IconName } from '@/components/ui/icon.map';
import { useTheme } from '@/theme/provider/useTheme';

import { Artwork } from './Artwork';

export interface ShelfCardProps {
  title: string;
  subtitle?: string | null;
  artworkUrl?: string | null;
  fallbackIcon?: IconName;
  width: number;
  coverHeight: number;
  textHeight: number;
  variant?: 'square' | 'wide';
  onPress?: () => void;
  testID?: string;
}

export function ShelfCard({
  title,
  subtitle,
  artworkUrl,
  fallbackIcon = 'music',
  width,
  coverHeight,
  textHeight,
  variant = 'square',
  onPress,
  testID,
}: ShelfCardProps) {
  const theme = useTheme();
  const info = subtitle?.trim() ?? '';
  const accessibilityLabel = info ? `${title}, ${info}` : title;

  const content = (
    <View style={[styles.root, { width }]}>
      <Artwork
        uri={artworkUrl}
        fallbackIcon={fallbackIcon}
        fallbackIconSize={Math.round(coverHeight * 0.42)}
        contentFit={variant === 'wide' ? 'contain' : 'cover'}
        style={{
          width,
          height: coverHeight,
          borderRadius: theme.radii.cardCover,
        }}
      />
      <View
        style={[
          styles.textArea,
          {
            height: textHeight,
            marginTop: theme.space[3],
            paddingHorizontal: theme.space[1],
          },
        ]}
      >
        <AppText
          variant="bodyMedium"
          color="onSurface"
          numberOfLines={1}
          style={styles.title}
        >
          {title}
        </AppText>
        {info ? (
          <AppText
            variant="bodySmall"
            color="onSurfaceVariant"
            numberOfLines={1}
            style={{ marginTop: theme.space[1] }}
          >
            {info}
          </AppText>
        ) : null}
      </View>
    </View>
  );

  if (!onPress) {
    return (
      <View testID={testID} style={styles.static}>
        {content}
      </View>
    );
  }

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      haptic="selection"
      accessibilityLabel={accessibilityLabel}
      style={styles.pressable}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  static: {
    alignSelf: 'flex-start',
  },
  pressable: {
    alignSelf: 'flex-start',
  },
  root: {
    flexShrink: 0,
  },
  textArea: {
    overflow: 'hidden',
  },
  title: {
    fontWeight: '500',
  },
});
