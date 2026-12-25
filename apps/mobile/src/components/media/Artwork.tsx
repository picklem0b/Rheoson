/**
 * Artwork image with a theme fallback.
 * Shows the fallback icon behind the image, so missing or failed artwork
 * stays readable without extra loading state.
 */
import { Image, type ImageContentFit } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import type { IconName } from '@/components/ui/icon.map';
import { useTheme } from '@/theme/provider/useTheme';

export interface ArtworkProps {
  uri?: string | null;
  size?: number;
  radius?: number;
  fallbackIcon?: IconName;
  fallbackIconSize?: number;
  contentFit?: ImageContentFit;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

function resolveArtworkUri(uri: string | null | undefined): string | null {
  if (!uri) {
    return null;
  }
  const trimmed = uri.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
}

export function Artwork({
  uri,
  size,
  radius,
  fallbackIcon = 'music',
  fallbackIconSize,
  contentFit = 'cover',
  style,
  testID,
}: ArtworkProps) {
  const theme = useTheme();
  const sourceUri = resolveArtworkUri(uri);
  const iconSize =
    fallbackIconSize ?? Math.max(16, Math.round((size ?? 48) * 0.38));

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radius ?? theme.radii.artwork,
          backgroundColor: theme.colors.surfaceContainerHigh,
        },
        style,
      ]}
    >
      <View style={styles.fallback} pointerEvents="none">
        <Icon name={fallbackIcon} size={iconSize} color="onSurfaceVariant" />
      </View>
      {sourceUri ? (
        <Image
          testID={testID ? `${testID}.image` : undefined}
          source={{ uri: sourceUri }}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={300}
          cachePolicy="memory-disk"
          accessible={false}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  fallback: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
