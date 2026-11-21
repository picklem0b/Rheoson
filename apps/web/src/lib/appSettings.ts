import {
  IconAdjustments,
  IconBell,
  IconBrush,
  IconCompass,
  IconDatabase,
  IconInfoCircle,
  IconKeyboard,
  IconPlug,
  IconVolume,
} from "@tabler/icons-react";

import type { TablerIcon } from "./icons";

export type SettingsGroup = "Look & sound" | "Listening" | "This device";

export type SettingsItem = {
  id: string;
  title: string;
  /** A one-line description shown under the title on the index. */
  summary: string;
  /** Only present when the title alone does not say what the row does. */
  hint?: string;
  icon: TablerIcon;
  group: SettingsGroup;
  href?: string;
};

export const settingsGroups: SettingsGroup[] = ["Look & sound", "Listening", "This device"];

/**
 * App settings only: every row here works on this device without an account.
 * Account settings (profile, privacy, devices) live in /profile.
 *
 * Hints are deliberately rare. "Appearance" or "Playback" already tell a user
 * what they are about, so a `?` there is noise; it is reserved for the rows
 * whose behaviour is not guessable from the name.
 */
export const appSettings: SettingsItem[] = [
  {
    id: "appearance",
    title: "Appearance",
    summary: "Stock, type, accent, corners and motion",
    icon: IconBrush,
    group: "Look & sound",
    href: "/settings/appearance",
  },
  {
    id: "sounds",
    title: "Sounds",
    summary: "Chimes and interface feedback",
    icon: IconBell,
    group: "Look & sound",
    href: "/settings/sounds",
  },
  {
    id: "playback",
    title: "Playback",
    summary: "Autoplay, preview length and the small engine rules",
    icon: IconVolume,
    group: "Listening",
    href: "/settings/playback",
  },
  {
    id: "discovery",
    title: "Discovery",
    summary: "How recommendations and the reels behave",
    icon: IconCompass,
    group: "Listening",
    href: "/settings/discovery",
  },
  {
    id: "storage",
    title: "Storage",
    summary: "Searches, recently played and what stays saved",
    icon: IconDatabase,
    group: "This device",
    href: "/settings/storage",
  },
  {
    id: "connections",
    title: "Connections",
    hint: "One catalogue runs at a time: switching it is a code change so a stray tap cannot burn a monthly free-tier budget.",
    summary: "The catalogue behind the sound",
    icon: IconPlug,
    group: "This device",
    href: "/settings/connections",
  },
  {
    id: "shortcuts",
    title: "Shortcuts",
    summary: "Keyboard transport and quick jumps",
    icon: IconKeyboard,
    group: "This device",
    href: "/settings/shortcuts",
  },
  {
    id: "advanced",
    title: "Advanced",
    hint: "Diagnostics only. Anything that would affect the free-tier limits is set in code, not on a settings screen.",
    summary: "Diagnostics and reset",
    icon: IconAdjustments,
    group: "This device",
    href: "/settings/advanced",
  },
  {
    id: "about",
    title: "About",
    summary: "Version, credits and the open catalogue",
    icon: IconInfoCircle,
    group: "This device",
    href: "/settings/about",
  },
];
