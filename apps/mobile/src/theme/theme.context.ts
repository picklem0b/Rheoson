import { createContext } from 'react';

import type { ThemeColors, ThemeName } from './colors.tokens';
import type { glass } from './glass.tokens';
import type { motion } from './motion.tokens';
import type { radii } from './radius.tokens';
import type { spacing } from './spacing.tokens';
import type { typography } from './typography.tokens';

export interface Theme {
  name: ThemeName;
  isDark: boolean;
  isAmoled: boolean;
  colors: ThemeColors;
  typography: typeof typography;
  space: typeof spacing;
  radii: typeof radii;
  motion: typeof motion;
  glass: typeof glass;
  fontsReady: boolean;
  hapticsEnabled: boolean;
  reduceMotion: boolean;
  glassCapable: boolean;
}

export interface ThemeContextValue extends Theme {
  themeNames: readonly ThemeName[];
  setTheme: (name: ThemeName) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);
