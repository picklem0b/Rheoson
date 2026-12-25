/** Tab navigator for Feed, Stats, Library, and Search with the custom glass tab bar. */
import { Tabs } from 'expo-router/js-tabs';

import { AppTabBar } from '@/components/layout/AppTabBar';
import { useTheme } from '@/theme/provider/useTheme';

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Feed' }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats' }} />
      <Tabs.Screen name="library" options={{ title: 'Library' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
    </Tabs>
  );
}
