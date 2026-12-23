import { StyleSheet, Text, useColorScheme, View } from 'react-native';

import { colors } from '@/theme/colors.tokens';

export function ShellScreen() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = colors[scheme];

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: palette.text }]}
      >
        Rheoson
      </Text>
      <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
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
    gap: 8,
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
  },
});
