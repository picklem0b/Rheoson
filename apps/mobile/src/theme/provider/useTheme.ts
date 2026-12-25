/** Returns the active theme, or throws when called outside ThemeProvider. */
import { useContext } from 'react';

import { ThemeContext } from './theme.context';

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return value;
}
