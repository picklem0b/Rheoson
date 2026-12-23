import { isLiquidGlassAvailable } from 'expo-glass-effect';
import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform, useColorScheme } from 'react-native';

import { useAppReducedMotion } from '@/hooks/useAppReducedMotion';

import {
  getThemeColors,
  isDarkThemeName,
  resolveSystemThemeName,
  themeNames,
  type ThemeName,
} from './colors.tokens';
import { glass } from './glass.tokens';
import { motion } from './motion.tokens';
import { radii } from './radius.tokens';
import { spacing } from './spacing.tokens';
import { ThemeContext, type ThemeContextValue } from './theme.context';
import { typography } from './typography.tokens';

export interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeName;
  amoled?: boolean;
  fontsReady?: boolean;
  hapticsEnabled?: boolean;
}

export function ThemeProvider({
  children,
  initialTheme,
  amoled = false,
  fontsReady = true,
  hapticsEnabled = true,
}: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [themeOverride, setThemeOverride] = useState<ThemeName | null>(
    initialTheme ?? null,
  );
  const reduceMotion = useAppReducedMotion();
  const activeTheme = themeOverride ?? resolveSystemThemeName(systemScheme);
  const setTheme = useCallback((name: ThemeName) => {
    setThemeOverride(name);
  }, []);
  const glassCapable = Platform.OS === 'ios' && isLiquidGlassAvailable();

  const value = useMemo<ThemeContextValue>(() => {
    const isDark = isDarkThemeName(activeTheme);
    return {
      name: activeTheme,
      isDark,
      isAmoled: amoled && isDark,
      colors: getThemeColors(activeTheme, amoled),
      typography,
      space: spacing,
      radii,
      motion,
      glass,
      fontsReady,
      hapticsEnabled,
      reduceMotion,
      glassCapable,
      themeNames,
      setTheme,
    };
  }, [
    activeTheme,
    amoled,
    fontsReady,
    hapticsEnabled,
    reduceMotion,
    glassCapable,
    setTheme,
  ]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
