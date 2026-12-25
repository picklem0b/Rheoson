import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { fontWeightFor } from '@/theme/tokens/typography.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

export interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  onSubmit?: (value: string) => void;
  accessibilityLabel?: string;
  testID?: string;
  autoFocus?: boolean;
}

export function SearchField({
  value,
  onChangeText,
  placeholder = 'Search songs, artists, albums',
  onSubmit,
  accessibilityLabel = 'Search',
  testID,
  autoFocus = false,
}: SearchFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const token = theme.typography.scale.bodyLarge;
  const borderColor = focused
    ? theme.colors.primary
    : withAlpha(theme.colors.outlineVariant, 0.9);

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceContainerHigh,
          borderColor,
          borderRadius: radii.small,
          gap: spacing[2],
          minHeight: layout.androidTouchTarget,
          paddingStart: spacing[4],
          paddingEnd: spacing[1],
        },
      ]}
    >
      <Icon
        name="search"
        size={20}
        color={focused ? 'primary' : 'onSurfaceVariant'}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.onSurfaceVariant}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={() => onSubmit?.(value)}
        returnKeyType="search"
        autoFocus={autoFocus}
        accessibilityLabel={accessibilityLabel}
        selectionColor={theme.colors.primary}
        cursorColor={theme.colors.primary}
        underlineColorAndroid={withAlpha(theme.colors.primary, 0)}
        maxFontSizeMultiplier={theme.typography.maxFontScale}
        style={[
          styles.input,
          {
            color: theme.colors.onSurface,
            fontFamily: theme.fontsReady ? theme.typography.fontFamily : undefined,
            fontSize: token.fontSize,
            fontWeight: fontWeightFor(token.weight),
            lineHeight: token.lineHeight,
          },
        ]}
      />
      {value.length > 0 ? (
        <PressableScale
          onPress={() => onChangeText('')}
          haptic="selection"
          accessibilityLabel="Clear search"
          style={styles.clearButton}
        >
          <Icon name="close" size={20} color="onSurfaceVariant" />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    paddingVertical: 0,
  },
  clearButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
