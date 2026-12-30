/** Route, label, and icon metadata for the four shell tabs. */
import type { IconName } from '@/components/ui/icon.map';

export interface ShellTabMeta {
  route: string;
  label: string;
  icon: IconName;
}

export const SHELL_TABS = [
  { route: 'index', label: 'Feed', icon: 'home' },
  { route: 'stats', label: 'Stats', icon: 'equalizer' },
  { route: 'library', label: 'Library', icon: 'queue' },
  { route: 'search', label: 'Search', icon: 'search' },
] as const satisfies readonly ShellTabMeta[];

export function getShellTabMeta(routeName: string): ShellTabMeta | undefined {
  return SHELL_TABS.find((tab) => tab.route === routeName);
}
