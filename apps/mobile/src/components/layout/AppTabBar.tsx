/** Floating glass tab bar with roving selection and tab-history back behavior. */
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { getShellTabMeta } from './tabMeta.map';

export function AppTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: theme.colors.background,
          paddingBottom: insets.bottom + spacing[3],
          paddingHorizontal: spacing[5],
          paddingTop: spacing[2],
        },
      ]}
    >
      <GlassSurface
        testID="shell.tabBar"
        radius={radii.pill}
        style={[
          styles.dock,
          {
            maxWidth: layout.maxContentWidth,
            padding: spacing[2],
            shadowColor: theme.colors.scrim,
            shadowOffset: { width: 0, height: layout.tabBarDockShadowOffsetY },
            shadowOpacity: layout.tabBarDockShadowOpacity,
            shadowRadius: layout.tabBarDockShadowRadius,
            elevation: layout.tabBarDockElevation,
          },
        ]}
      >
        <View
          accessibilityRole="tablist"
          style={[styles.row, { gap: spacing[1] }]}
        >
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const options = descriptors[route.key].options;
            const meta = getShellTabMeta(route.name);
            const label = meta?.label ?? options.title ?? route.name;
            const icon = meta?.icon ?? 'music';

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <PressableScale
                key={route.key}
                testID={options.tabBarButtonTestID ?? `tab.${route.name}`}
                accessibilityRole="tab"
                accessibilityLabel={
                  options.tabBarAccessibilityLabel ?? label
                }
                accessibilityState={{ selected: focused }}
                onPress={onPress}
                onLongPress={onLongPress}
                haptic="selection"
                style={[
                  styles.item,
                  {
                    backgroundColor: focused
                      ? withAlpha(theme.colors.primary, 0.16)
                      : undefined,
                    borderRadius: radii.pill,
                    gap: spacing[1],
                    paddingHorizontal: spacing[2],
                    paddingVertical: spacing[2],
                  },
                ]}
              >
                <Icon
                  name={icon}
                  size={22}
                  color={focused ? 'primary' : 'onSurfaceVariant'}
                />
                <AppText
                  variant="labelSmall"
                  color={focused ? 'primary' : 'onSurfaceVariant'}
                  numberOfLines={1}
                  align="center"
                >
                  {label}
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
  },
  dock: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  item: {
    flex: 1,
    minHeight: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
