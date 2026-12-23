import { StyleSheet, Text, View } from 'react-native';

import { fontWeightFor } from '@/theme/typography.tokens';
import { useTheme } from '@/theme/useTheme';

export function ShellScreen() {
  const theme = useTheme();
  const title = theme.typography.scale.headlineLarge;
  const body = theme.typography.scale.bodyLarge;

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: theme.colors.background,
          gap: theme.space[3],
          padding: theme.space[7],
        },
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          {
            color: theme.colors.onSurface,
            fontSize: title.fontSize,
            letterSpacing: title.letterSpacing,
            lineHeight: title.lineHeight,
            fontWeight: fontWeightFor(title.weight),
          },
        ]}
      >
        Rheoson
      </Text>
      <Text
        style={{
          color: theme.colors.onSurfaceVariant,
          fontSize: body.fontSize,
          lineHeight: body.lineHeight,
        }}
      >
        Mobile shell
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
});
