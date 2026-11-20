export type Shortcut = {
  keys: string[];
  action: string;
};

export type ShortcutGroup = {
  label: string;
  rows: Shortcut[];
};

/**
 * Every shortcut listed here is bound in `useGlobalShortcuts`, so the page is
 * a reference rather than a wish list. Anything that needs a player (space,
 * next/previous, seek) is deliberately absent until that engine exists.
 */
export const shortcutGroups: ShortcutGroup[] = [
  {
    label: "Navigation",
    rows: [
      { keys: ["Alt", "1"], action: "Home" },
      { keys: ["Alt", "2"], action: "Discover" },
      { keys: ["Alt", "3"], action: "Library" },
      { keys: ["Alt", "4"], action: "Chat" },
      { keys: ["Alt", "5"], action: "Profile" },
    ],
  },
  {
    label: "App",
    rows: [
      { keys: ["Ctrl", "K"], action: "Open search" },
      { keys: ["Ctrl", ","], action: "Open settings" },
      { keys: ["Ctrl", "Shift", "L"], action: "Cycle to the next theme" },
    ],
  },
];
