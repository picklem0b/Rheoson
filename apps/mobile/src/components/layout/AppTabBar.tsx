/** Floating glass tab dock with roving selection and tab-history back behavior. */
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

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
      pointerEvents="box-none"
      style={[
        styles.outer,
        {
          paddingBottom:
            insets.bottom + layout.tabBarDockMarginVertical,
          paddingHorizontal: layout.tabBarDockMarginHorizontal,
          paddingTop: layout.tabBarDockMarginVertical,
        },
      ]}
    >
      <GlassSurface
        testID="shell.tabBar"
        radius={layout.tabBarDockRadius}
        style={[
          styles.dock,
          {
            maxWidth: layout.maxContentWidth,
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[3],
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
          style={[styles.row, { gap: layout.tabBarDockGap }]}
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
                      ? theme.colors.primaryContainer
                      : undefined,
                    paddingHorizontal: focused ? spacing[6] : spacing[4],
                  },
                ]}
              >
                <Icon
                  name={icon}
                  size={24}
                  color={focused ? 'onPrimaryContainer' : 'onSurfaceVariant'}
                />
                {focused ? (
                  <Animated.View
                    entering={theme.reduceMotion ? undefined : FadeIn.duration(180)}
                    exiting={theme.reduceMotion ? undefined : FadeOut.duration(110)}
                    style={{ marginLeft: spacing[2] }}
                  >
                    <AppText
                      variant="labelLarge"
                      color="onPrimaryContainer"
                      numberOfLines={1}
                    >
                      {label}
                    </AppText>
                  </Animated.View>
                ) : null}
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
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    height: layout.tabBarItemHeight,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
