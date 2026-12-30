/**
 * Resolves the active theme from a controlled override, saved choice, or OS
 * scheme, applies AMOLED and platform glass flags, and provides theme values.
 */
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform, useColorScheme } from 'react-native';

import { useAppReducedMotion } from '@/hooks/ui/useAppReducedMotion';

import {
  getThemeColors,
  isDarkThemeName,
  resolveSystemThemeName,
  themeNames,
  type ThemeName,
} from '../tokens/colors.tokens';
import { glass } from '../tokens/glass.tokens';
import { motion } from '../tokens/motion.tokens';
import { radii } from '../tokens/radius.tokens';
import { spacing } from '../tokens/spacing.tokens';
import { ThemeContext, type ThemeContextValue } from './theme.context';
import { typography } from '../tokens/typography.tokens';

export interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeName;
  /** Controlled theme override. `null` follows the OS light or dark scheme. */
  themeOverride?: ThemeName | null;
  onThemeChange?: (name: ThemeName) => void;
  amoled?: boolean;
  fontsReady?: boolean;
  hapticsEnabled?: boolean;
}

export function ThemeProvider({
  children,
  initialTheme,
  themeOverride,
  onThemeChange,
  amoled = false,
  fontsReady = true,
  hapticsEnabled = true,
}: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const isControlled = themeOverride !== undefined;
  const [localTheme, setLocalTheme] = useState<ThemeName | null>(
    initialTheme ?? null,
  );
  const reduceMotion = useAppReducedMotion();
  const activeOverride = isControlled ? themeOverride : localTheme;
  const activeTheme = activeOverride ?? resolveSystemThemeName(systemScheme);
  const setTheme = useCallback(
    (name: ThemeName) => {
      if (isControlled) {
        onThemeChange?.(name);
        return;
      }
      setLocalTheme(name);
    },
    [isControlled, onThemeChange],
  );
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
