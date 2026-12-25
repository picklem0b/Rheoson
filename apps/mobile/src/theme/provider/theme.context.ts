/** Theme value shape and React context shared by ThemeProvider and useTheme. */
import { createContext } from 'react';

import type { ThemeColors, ThemeName } from '../tokens/colors.tokens';
import type { glass } from '../tokens/glass.tokens';
import type { motion } from '../tokens/motion.tokens';
import type { radii } from '../tokens/radius.tokens';
import type { spacing } from '../tokens/spacing.tokens';
import type { typography } from '../tokens/typography.tokens';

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
